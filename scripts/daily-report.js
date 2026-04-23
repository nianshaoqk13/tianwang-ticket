#!/usr/bin/env node
const { PrismaClient } = require(require('path').join(__dirname, '..', 'server', 'node_modules', '@prisma', 'client'));
const https = require('https');
const prisma = new PrismaClient();
const WEBHOOK = 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=39a2ef54-d637-4000-80c1-34f31afeb8ad';

function send(content) {
  return new Promise((resolve, reject) => {
    const d = JSON.stringify({ msgtype: 'markdown', markdown: { content } });
    const u = new URL(WEBHOOK);
    const r = https.request({ hostname: u.hostname, path: u.pathname + u.search, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(d) } }, res => { let b = ''; res.on('data', c => b += c); res.on('end', () => resolve(JSON.parse(b))); });
    r.on('error', reject); r.write(d); r.end();
  });
}

async function report() {
  const n = new Date(); const s = new Date(n.getFullYear(), n.getMonth(), n.getDate()); const e = new Date(s.getTime() + 86400000);
  const dateStr = s.toISOString().slice(0, 10);
  const isAM = n.getHours() < 12;
  const icon = isAM ? '☀️' : '🌙';
  const tag = isAM ? '早报' : '晚报';

  const [newTk, closedTk, sc, urgent, help, overdue, devTotal, devOnline] = await Promise.all([
    prisma.ticket.findMany({ where: { createdAt: { gte: s, lt: e } }, include: { assignee: { select: { realName: true } }, device: { select: { location: true, code: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.ticket.findMany({ where: { closedAt: { gte: s, lt: e } }, include: { assignee: { select: { realName: true } } } }),
    prisma.ticket.groupBy({ by: ['status'], _count: true }),
    prisma.ticket.count({ where: { priority: 'URGENT', status: { notIn: ['CLOSED', 'COMPLETED'] } } }),
    prisma.ticket.count({ where: { helpNeeded: true, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } } }),
    prisma.ticket.count({ where: { status: { in: ['ASSIGNED', 'IN_PROGRESS'] }, createdAt: { lt: new Date(Date.now() - 48*3600000) } } }),
    prisma.device.count(), prisma.device.count({ where: { status: 'ONLINE', category: { name: { notIn: ['2025天网新建', '天网新建2026'] } } } }),
  ]);

  const sm = {}; sc.forEach(x => sm[x.status] = x._count);
  const active = (sm['PENDING']||0)+(sm['ASSIGNED']||0)+(sm['IN_PROGRESS']||0)+(sm['PENDING_REVIEW']||0);
  const rate = devTotal > 0 ? Math.round(devOnline/devTotal*100) : 0;

  // Per-project online rates
  const allDevices = await prisma.device.findMany({
    select: { status: true, category: { select: { name: true, parent: { select: { name: true } } } } },
  });
  const buildNames = ['2025天网新建', '天网新建2026'];
  const eff = allDevices.filter(d => !buildNames.some(bn => (d.category?.name || '').includes(bn)));
  const pMap = {};
  eff.forEach(d => {
    const region = d.category?.parent?.name || '';
    const project = d.category?.name || '未分类';
    const key = region ? region + '-' + project : project;
    if (!pMap[key]) pMap[key] = { t: 0, o: 0 };
    pMap[key].t++;
    if (d.status === 'ONLINE') pMap[key].o++;
  });
  const projRates = Object.entries(pMap).map(([n, s]) => ({ n, t: s.t, o: s.o, r: s.t > 0 ? Math.round(s.o/s.t*100) : 0 })).sort((a, b) => b.t - a.t);

  const TYPE = { FAULT_REPAIR:'故障维修', REGULAR_MAINT:'定期维护', EMERGENCY:'紧急抢修', INSPECTION:'巡检', NEW_BUILD:'新建建设', UPGRADE:'升级', OTHER:'其他' };
  const PRI = { URGENT:'🔴紧急', HIGH:'🟡高', NORMAL:'普通', LOW:'低' };

  let md = `${icon} **天网运维${tag}** ${dateStr}\n\n`;

  // 概览表格
  md += `| 指标 | 数值 | 指标 | 数值 |\n|---|---|---|---|\n`;
  md += `| 🆕新增 | **${newTk.length}** | ✅完成 | **${closedTk.length}** |\n`;
  md += `| 📋活跃 | **${active}** | 🔴紧急 | **${urgent}** |\n`;
  md += `| 🆘协助 | **${help}** | ⏰超时 | **${overdue}** |\n`;
  md += `| 🖥️在线率 | **${rate}%** | 设备总数 | ${devTotal} |\n\n`;

  // 各项目在线率
  if (projRates.length > 1) {
    md += '**📊 各项目在线率**\n| 项目 | 在线 | 总数 | 在线率 |\n|---|---|---|---|\n';
    projRates.forEach(p => { md += '| ' + p.n + ' | ' + p.o + ' | ' + p.t + ' | ' + p.r + '% |\n'; });
    md += '\n';
  }

  // 新增工单表格
  if (newTk.length > 0) {
    const show = newTk.slice(0, 10);
    md += `**🆕 今日新增工单 (${newTk.length}条)**\n`;
    md += `| 工单号 | 标题 | 类型 | 优先级 | 指派人 | 区域 |\n|---|---|---|---|---|---|\n`;
    show.forEach(t => {
      const no = t.ticketNo.slice(-6);
      const title = t.title.length > 16 ? t.title.slice(0,16)+'...' : t.title;
      md += `| ${no} | ${title} | ${TYPE[t.type]||t.type} | ${PRI[t.priority]||t.priority} | ${t.assignee?.realName||'-'} | ${t.device?.location||'-'} |\n`;
    });
    if (newTk.length > 10) md += `| ... | 共${newTk.length}条 | | | | |\n`;
    md += `\n`;
  }

  // 完成工单表格
  if (closedTk.length > 0) {
    const show = closedTk.slice(0, 8);
    md += `**✅ 今日完成工单 (${closedTk.length}条)**\n`;
    md += `| 工单号 | 标题 | 指派人 |\n|---|---|---|\n`;
    show.forEach(t => {
      const no = t.ticketNo.slice(-6);
      const title = t.title.length > 20 ? t.title.slice(0,20)+'...' : t.title;
      md += `| ${no} | ${title} | ${t.assignee?.realName||'-'} |\n`;
    });
    if (closedTk.length > 8) md += `| ... | 共${closedTk.length}条 | |\n`;
    md += `\n`;
  }

  // 技术员工作量表格
  const tw = {};
  newTk.forEach(t => { const n = t.assignee?.realName||'?'; if(!tw[n])tw[n]={a:0,c:0}; tw[n].a++; });
  closedTk.forEach(t => { const n = t.assignee?.realName||'?'; if(!tw[n])tw[n]={a:0,c:0}; tw[n].c++; });
  const techs = Object.entries(tw).sort((a,b)=>(b[1].a+b[1].c)-(a[1].a+a[1].c)).slice(0,6);
  if (techs.length) {
    md += `**👷 技术员工作量**\n| 姓名 | 新增 | 完成 | 合计 |\n|---|---|---|---|\n`;
    techs.forEach(([name, w]) => { md += `| ${name} | ${w.a} | ${w.c} | ${w.a+w.c} |\n`; });
    md += `\n`;
  }

  // 超时工单
  if (overdue > 0) {
    const ot = await prisma.ticket.findMany({ where: { status: { in: ['ASSIGNED', 'IN_PROGRESS'] }, createdAt: { lt: new Date(Date.now()-48*3600000) } }, select: { ticketNo:true, title:true, assignee:{select:{realName:true}}, createdAt:true }, orderBy:{createdAt:'asc'}, take:5 });
    if (ot.length) {
      md += `**⏰ 超时工单 >48h (前5条)**\n| 工单号 | 标题 | 指派人 | 耗时 |\n|---|---|---|---|\n`;
      ot.forEach(t => { const h = Math.round((Date.now()-new Date(t.createdAt).getTime())/3600000); const title = t.title.length > 16 ? t.title.slice(0,16)+'...' : t.title; md += `| ${t.ticketNo.slice(-6)} | ${title} | ${t.assignee?.realName||'-'} | ${h}h |\n`; });
      md += `\n> 共 ${overdue} 个超时工单\n\n`;
    }
  }

  md += `> 📱 天网工单系统自动报表`;
  if (Buffer.byteLength(md, 'utf8') > 4000) md = md.slice(0, 1900) + '\n\n> ...(已截断)';
  return md;
}

report().then(md => {
  console.log('LEN:', Buffer.byteLength(md, 'utf8'));
  return send(md);
}).then(r => { console.log(JSON.stringify(r)); prisma.$disconnect(); }).catch(e => { console.error(e.message); prisma.$disconnect(); });
