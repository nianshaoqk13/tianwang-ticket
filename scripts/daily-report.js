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

  const [newTk, closedTk, sc, urgent, help, overdue, devTotal, devOnline] = await Promise.all([
    prisma.ticket.findMany({ where: { createdAt: { gte: s, lt: e } }, include: { assignee: { select: { realName: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.ticket.findMany({ where: { closedAt: { gte: s, lt: e } }, include: { assignee: { select: { realName: true } } } }),
    prisma.ticket.groupBy({ by: ['status'], _count: true }),
    prisma.ticket.count({ where: { priority: 'URGENT', status: { notIn: ['CLOSED', 'COMPLETED'] } } }),
    prisma.ticket.count({ where: { helpNeeded: true, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } } }),
    prisma.ticket.count({ where: { status: { in: ['ASSIGNED', 'IN_PROGRESS'] }, createdAt: { lt: new Date(Date.now() - 48*3600000) } } }),
    prisma.device.count(), prisma.device.count({ where: { status: 'ONLINE' } }),
  ]);

  const sm = {}; sc.forEach(x => sm[x.status] = x._count);
  const active = (sm['PENDING']||0)+(sm['ASSIGNED']||0)+(sm['IN_PROGRESS']||0)+(sm['PENDING_REVIEW']||0);
  const rate = devTotal > 0 ? Math.round(devOnline/devTotal*100) : 0;
  const icon = isAM ? '☀️' : '🌙';
  const tag = isAM ? '早报' : '晚报';

  // Tech workload - top 5 only
  const tw = {};
  newTk.forEach(t => { const n = t.assignee?.realName||'?'; if(!tw[n])tw[n]={a:0,c:0}; tw[n].a++; });
  closedTk.forEach(t => { const n = t.assignee?.realName||'?'; if(!tw[n])tw[n]={a:0,c:0}; tw[n].c++; });
  const techTop = Object.entries(tw).sort((a,b)=>(b[1].a+b[1].c)-(a[1].a+a[1].c)).slice(0,5);
  const techMd = techTop.length ? '\n**👷 工作量**\n'+techTop.map(([name,w])=>`> ${name} +${w.a}/✅${w.c}`).join('\n')+'\n' : '';

  // New tickets - compact
  const newMd = newTk.length ? '\n**🆕 新增('+newTk.length+')**\n'+newTk.slice(0,8).map(t=>{
    const p = t.priority==='URGENT'?'🔴':t.priority==='HIGH'?'🟡':'';
    return `> ${p}${t.ticketNo} ${t.title.slice(0,15)} → ${t.assignee?.realName||'?'}`;
  }).join('\n')+(newTk.length>8?`\n> ...等${newTk.length}条`:'')+'\n' : '';

  // Closed - compact
  const closedMd = closedTk.length ? '\n**✅ 完成('+closedTk.length+')**\n'+closedTk.slice(0,5).map(t=>`> ${t.ticketNo} ${t.title.slice(0,15)}`).join('\n')+(closedTk.length>5?`\n> ...等${closedTk.length}条`:'')+'\n' : '';

  let md = `${icon} **天网运维${tag}** ${dateStr}\n\n`;
  md += `新增 **${newTk.length}** | 完成 **${closedTk.length}** | 活跃 **${active}** | 紧急 **${urgent}** | 协助 **${help}** | 超时 **${overdue}** | 在线率 **${rate}%**`;
  md += newMd + closedMd + techMd;
  if (urgent > 0) md += `\n🔴 **紧急工单 ${urgent} 个未关闭**`;
  if (overdue > 0) md += `\n⏰ **超时工单 ${overdue} 个(>48h)**`;
  md += `\n\n> 📱天网工单系统`;

  // Truncate if still too long
  if (Buffer.byteLength(md, 'utf8') > 4000) md = md.slice(0, 1900) + '\n\n> ...(已截断)';

  return md;
}

report().then(md => {
  console.log('LENGTH:', Buffer.byteLength(md, 'utf8'));
  console.log('---');
  console.log(md);
  console.log('---');
  return send(md);
}).then(r => { console.log('RESULT:', JSON.stringify(r)); prisma.$disconnect(); }).catch(e => { console.error('ERR:', e.message); prisma.$disconnect(); });
