#!/usr/bin/env node
/**
 * 天网工单系统 - XLSX + Word 报表生成 + 企业微信发送
 */
const { PrismaClient } = require(require('path').join(__dirname, '..', 'server', 'node_modules', '@prisma', 'client'));
const ExcelJS = require(require('path').join(__dirname, '..', 'server', 'node_modules', 'exceljs'));
const docx = require(require('path').join(__dirname, '..', 'server', 'node_modules', 'docx'));
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const WEBHOOK_KEY = '39a2ef54-d637-4000-80c1-34f31afeb8ad';
const WEBHOOK_URL = `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=${WEBHOOK_KEY}`;
const UPLOAD_URL = `https://qyapi.weixin.qq.com/cgi-bin/webhook/upload_media?key=${WEBHOOK_KEY}&type=file`;
const UPLOAD_DIR = '/opt/tianwang-ticket/server/uploads';

const STATUS_MAP = { PENDING:'待处理', ASSIGNED:'已指派', IN_PROGRESS:'处理中', PENDING_REVIEW:'待审核', CLOSED:'已关闭', COMPLETED:'已完成', REOPENED:'已重开' };
const PRI_MAP = { URGENT:'紧急', HIGH:'高', NORMAL:'普通', LOW:'低' };
const TYPE_MAP = { FAULT_REPAIR:'故障维修', REGULAR_MAINT:'定期维护', EMERGENCY:'紧急抢修', INSPECTION:'巡检', UPGRADE:'升级改造', NEW_BUILD:'新建建设', OTHER:'其他' };

function today() { return new Date().toISOString().slice(0, 10); }
function todayRange() { const n = new Date(); const s = new Date(n.getFullYear(), n.getMonth(), n.getDate()); return { start: s, end: new Date(s.getTime() + 86400000) }; }

// Upload file to enterprise WeChat
function uploadFile(filePath) {
  return new Promise((resolve, reject) => {
    const boundary = '----FormBoundary' + Math.random().toString(36).slice(2);
    const fileName = path.basename(filePath);
    const fileData = fs.readFileSync(filePath);
    
    let body = '';
    body += `--${boundary}\r\n`;
    body += `Content-Disposition: form-data; name="media"; filename="${fileName}"\r\n`;
    body += `Content-Type: application/octet-stream\r\n\r\n`;
    const header = Buffer.from(body, 'utf8');
    const footer = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
    const fullBody = Buffer.concat([header, fileData, footer]);
    
    const url = new URL(UPLOAD_URL);
    const options = {
      hostname: url.hostname, path: url.pathname + url.search, method: 'POST',
      headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}`, 'Content-Length': fullBody.length }
    };
    
    const req = https.request(options, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch(e) { reject(new Error(data)); }
      });
    });
    req.on('error', reject);
    req.write(fullBody);
    req.end();
  });
}

// Send file message
function sendFile(mediaId) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ msgtype: 'file', file: { media_id: mediaId } });
    const url = new URL(WEBHOOK_URL);
    const req = https.request({ hostname: url.hostname, path: url.pathname + url.search, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, res => {
      let body = ''; res.on('data', c => body += c); res.on('end', () => resolve(JSON.parse(body)));
    });
    req.on('error', reject); req.write(data); req.end();
  });
}

// Send markdown
function sendMd(content) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ msgtype: 'markdown', markdown: { content } });
    const url = new URL(WEBHOOK_URL);
    const req = https.request({ hostname: url.hostname, path: url.pathname + url.search, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, res => {
      let body = ''; res.on('data', c => body += c); res.on('end', () => resolve(JSON.parse(body)));
    });
    req.on('error', reject); req.write(data); req.end();
  });
}

async function generateXlsx(data) {
  const wb = new ExcelJS.Workbook();
  wb.creator = '天网工单系统';
  wb.created = new Date();

  const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1890FF' } };
  const headerFont = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  const borderThin = { top: { style: 'thin', color: { argb: 'FFE0E0E0' } }, left: { style: 'thin', color: { argb: 'FFE0E0E0' } }, bottom: { style: 'thin', color: { argb: 'FFE0E0E0' } }, right: { style: 'thin', color: { argb: 'FFE0E0E0' } } };
  const centerAlign = { vertical: 'middle', horizontal: 'center' };

  function styleHeader(ws, cols) {
    const row = ws.getRow(1);
    row.height = 28;
    row.eachCell(c => { c.fill = headerFill; c.font = headerFont; c.alignment = centerAlign; c.border = borderThin; });
    ws.columns = cols.map(c => ({ header: c.label, key: c.key, width: c.width || 15 }));
    ws.autoFilter = { from: 'A1', to: String.fromCharCode(64 + cols.length) + '1' };
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  }

  // Sheet 1: 今日工单
  const ws1 = wb.addWorksheet('今日工单', { properties: { tabColor: { argb: '1890FF' } } });
  const cols1 = [
    { label: '工单号', key: 'ticketNo', width: 18 }, { label: '标题', key: 'title', width: 30 },
    { label: '类型', key: 'type', width: 12 }, { label: '优先级', key: 'priority', width: 10 },
    { label: '状态', key: 'status', width: 10 }, { label: '设备编号', key: 'deviceCode', width: 14 },
    { label: '设备位置', key: 'deviceLocation', width: 20 }, { label: '区域', key: 'region', width: 10 },
    { label: '创建人', key: 'creator', width: 10 }, { label: '指派人', key: 'assignee', width: 10 },
    { label: '协助人', key: 'helpers', width: 14 }, { label: '创建时间', key: 'createdAt', width: 18 },
    { label: '完成时间', key: 'closedAt', width: 18 }, { label: '处理方案', key: 'solution', width: 30 },
  ];
  styleHeader(ws1, cols1);
  data.tickets.forEach(t => {
    ws1.addRow({
      ticketNo: t.ticketNo, title: t.title, type: TYPE_MAP[t.type] || t.type,
      priority: PRI_MAP[t.priority] || t.priority, status: STATUS_MAP[t.status] || t.status,
      deviceCode: t.device?.code || '', deviceLocation: t.device?.location || '',
      region: t.device?.location || '', creator: t.creator?.realName || '',
      assignee: t.assignee?.realName || '', helpers: t.helperIds || '',
      createdAt: t.createdAt ? new Date(t.createdAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
      closedAt: t.closedAt ? new Date(t.closedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
      solution: t.solution || '',
    });
  });
  // Color priority cells
  ws1.eachRow((row, i) => { if (i === 1) return; const pri = row.getCell('priority').value; if (pri === '紧急') row.getCell('priority').font = { color: { argb: 'FFFF4D4F' }, bold: true }; else if (pri === '高') row.getCell('priority').font = { color: { argb: 'FFFA8C16' } }; });

  // Sheet 2: 各项目在线率
  const ws2 = wb.addWorksheet('各项目在线率', { properties: { tabColor: { argb: '52C41A' } } });
  const cols2 = [
    { label: '项目', key: 'name', width: 25 }, { label: '在线', key: 'online', width: 10 },
    { label: '故障', key: 'fault', width: 10 }, { label: '离线', key: 'offline', width: 10 },
    { label: '总数', key: 'total', width: 10 }, { label: '在线率', key: 'rate', width: 12 },
  ];
  styleHeader(ws2, cols2);
  data.projectRates.forEach(p => {
    const r = ws2.addRow({ name: p.name, online: p.online, fault: p.fault, offline: p.offline, total: p.total, rate: p.onlineRate + '%' });
    if (p.onlineRate >= 95) r.getCell('rate').font = { color: { argb: 'FF52C41A' }, bold: true };
    else if (p.onlineRate >= 80) r.getCell('rate').font = { color: { argb: 'FFFAAD14' } };
    else r.getCell('rate').font = { color: { argb: 'FFFF4D4F' }, bold: true };
  });

  // Sheet 3: 技术员工作量
  const ws3 = wb.addWorksheet('技术员工作量', { properties: { tabColor: { argb: '722ED1' } } });
  const cols3 = [
    { label: '姓名', key: 'name', width: 12 }, { label: '角色', key: 'role', width: 10 },
    { label: '新增工单', key: 'created', width: 10 }, { label: '分配工单', key: 'assigned', width: 10 },
    { label: '协助工单', key: 'helped', width: 10 }, { label: '已完成', key: 'completed', width: 10 },
    { label: '处理中', key: 'inProgress', width: 10 }, { label: '完成率', key: 'rate', width: 10 },
  ];
  styleHeader(ws3, cols3);
  data.techStats.forEach(t => {
    ws3.addRow({ name: t.realName, role: t.role || '技术员', created: t.totalCreated || 0, assigned: t.totalAssigned || 0, helped: t.helpedCount || 0, completed: t.completed || 0, inProgress: t.inProgress || 0, rate: (t.completionRate || 0) + '%' });
  });

  // Sheet 4: 超时工单
  if (data.overdueTickets.length > 0) {
    const ws4 = wb.addWorksheet('超时工单', { properties: { tabColor: { argb: 'FF4D4F' } } });
    const cols4 = [
      { label: '工单号', key: 'ticketNo', width: 18 }, { label: '标题', key: 'title', width: 30 },
      { label: '指派人', key: 'assignee', width: 12 }, { label: '创建时间', key: 'createdAt', width: 18 },
      { label: '耗时(小时)', key: 'hours', width: 12 },
    ];
    styleHeader(ws4, cols4);
    data.overdueTickets.forEach(t => {
      const h = Math.round((Date.now() - new Date(t.createdAt).getTime()) / 3600000);
      const r = ws4.addRow({ ticketNo: t.ticketNo, title: t.title, assignee: t.assignee?.realName || '-', createdAt: new Date(t.createdAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }), hours: h });
      if (h > 72) r.eachCell(c => { c.font = { color: { argb: 'FFFF4D4F' } }; });
    });
  }

  // Sheet 5: 链路问题明细
  if (data.linkIssues.length > 0) {
    const ws5 = wb.addWorksheet('链路问题明细', { properties: { tabColor: { argb: 'FF722ED1' } } });
    const cols5 = [
      { label: '工单号', key: 'ticketNo', width: 18 }, { label: '标题', key: 'title', width: 30 },
      { label: '处理方案', key: 'solution', width: 30 }, { label: '设备编号', key: 'deviceCode', width: 14 },
      { label: '设备位置', key: 'deviceLocation', width: 20 },
      { label: '指派人', key: 'assignee', width: 10 }, { label: '创建人', key: 'creator', width: 10 },
      { label: '创建时间', key: 'createdAt', width: 18 }, { label: '完成时间', key: 'closedAt', width: 18 },
    ];
    styleHeader(ws5, cols5);
    data.linkIssues.forEach(t => {
      ws5.addRow({
        ticketNo: t.ticketNo, title: t.title, solution: t.solution || '',
        deviceCode: t.device?.code || '', deviceLocation: t.device?.location || '',
        assignee: t.assignee?.realName || '', creator: t.creator?.realName || '',
        createdAt: t.createdAt ? new Date(t.createdAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
        closedAt: t.closedAt ? new Date(t.closedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
      });
    });
  }

  const filePath = path.join(UPLOAD_DIR, `天网日报_${today()}.xlsx`);
  await wb.xlsx.writeFile(filePath);
  console.log('XLSX:', filePath);
  return filePath;
}

async function generateWord(data) {
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, HeadingLevel, BorderStyle, ShadingType } = docx;

  const children = [];

  // Title
  children.push(new Paragraph({ children: [new TextRun({ text: `天网运维日报 — ${today()}`, bold: true, size: 36, color: '1890FF' })], spacing: { after: 200 } }));
  children.push(new Paragraph({ children: [new TextRun({ text: `生成时间：${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`, size: 20, color: '8C8C8C' })], spacing: { after: 400 } }));

  // Overview
  children.push(new Paragraph({ children: [new TextRun({ text: '一、今日概览', bold: true, size: 28 })], spacing: { before: 200, after: 200 } }));
  const overviewData = [
    ['新增工单', String(data.newCount), '完成工单', String(data.closedCount)],
    ['活跃工单', String(data.active), '紧急工单', String(data.urgent)],
    ['需要协助', String(data.helpNeeded), '超时工单', String(data.overdueCount)],
    ['设备在线率', data.onlineRate + '%', '设备总数', String(data.effectiveTotal)],
  ];
  overviewData.forEach(row => {
    children.push(new Paragraph({ children: [
      new TextRun({ text: row[0] + '：', size: 22 }), new TextRun({ text: row[1], bold: true, size: 24, color: '1890FF' }),
      new TextRun({ text: '    ' + row[2] + '：', size: 22 }), new TextRun({ text: row[3], bold: true, size: 24, color: '1890FF' }),
    ], spacing: { after: 100 } }));
  });

  // Project rates
  if (data.projectRates.length > 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: '二、各项目在线率', bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));
    const rows = [new TableRow({ children: ['项目', '在线', '总数', '在线率'].map(h => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 20 })], alignment: AlignmentType.CENTER })], shading: { type: ShadingType.SOLID, color: '1890FF' }, width: { size: 25, type: WidthType.PERCENTAGE } })) })];
    data.projectRates.forEach(p => {
      const rateColor = p.onlineRate >= 95 ? '52C41A' : p.onlineRate >= 80 ? 'FAAD14' : 'FF4D4F';
      rows.push(new TableRow({ children: [p.name, String(p.online), String(p.total), p.onlineRate + '%'].map((v, i) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: v, size: 20, color: i === 3 ? rateColor : '1A1A2E', bold: i === 3 })], alignment: i > 0 ? AlignmentType.CENTER : AlignmentType.LEFT })], width: { size: [40, 20, 20, 20][i], type: WidthType.PERCENTAGE } })) }));
    });
    children.push(new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }));
  }

  // Issue summary
  children.push(new Paragraph({ children: [new TextRun({ text: '三、工单问题总结', bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));

  // By type
  const typeCount = {};
  data.tickets.forEach(t => { const k = TYPE_MAP[t.type] || t.type; typeCount[k] = (typeCount[k] || 0) + 1; });
  Object.entries(typeCount).sort((a, b) => b[1] - a[1]).forEach(([type, count]) => {
    children.push(new Paragraph({ children: [new TextRun({ text: `• ${type}：${count} 单`, size: 22 })], spacing: { after: 80 } }));
  });

  // Top assignees
  children.push(new Paragraph({ children: [new TextRun({ text: '四、技术员工作量', bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));
  data.techStats.slice(0, 8).forEach(t => {
    children.push(new Paragraph({ children: [
      new TextRun({ text: `• ${t.realName}`, bold: true, size: 22 }),
      new TextRun({ text: `：分配 ${t.totalAssigned || 0}，完成 ${t.completed || 0}，协助 ${t.helpedCount || 0}，完成率 ${t.completionRate || 0}%`, size: 22 }),
    ], spacing: { after: 80 } }));
  });

  // Overdue warning
  if (data.overdueCount > 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: `⚠️ 超时工单 ${data.overdueCount} 个（超过48小时未关闭）`, bold: true, size: 24, color: 'FF4D4F' })], spacing: { before: 400, after: 200 } }));
    data.overdueTickets.slice(0, 10).forEach(t => {
      const h = Math.round((Date.now() - new Date(t.createdAt).getTime()) / 3600000);
      children.push(new Paragraph({ children: [new TextRun({ text: `• ${t.ticketNo} ${t.title} — ${t.assignee?.realName || '?'} (${h}h)`, size: 20, color: h > 72 ? 'FF4D4F' : '595959' })], spacing: { after: 60 } }));
    });
  }

  // 链路问题明细
  if (data.linkIssues.length > 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: `五、链路问题明细（${data.linkIssues.length} 单）`, bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));
    data.linkIssues.forEach(t => {
      children.push(new Paragraph({ children: [
        new TextRun({ text: `• ${t.ticketNo}`, bold: true, size: 20, color: '722ED1' }),
        new TextRun({ text: ` ${t.title}`, size: 20 }),
        new TextRun({ text: ` → ${t.solution}`, size: 20, color: '52C41A' }),
        new TextRun({ text: ` (${t.assignee?.realName || '?'})`, size: 20, color: '8C8C8C' }),
      ], spacing: { after: 60 } }));
    });
  }

  const doc = new Document({ sections: [{ children }] });
  const filePath = path.join(UPLOAD_DIR, `天网日报总结_${today()}.docx`);
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(filePath, buffer);
  console.log('Word:', filePath);
  return filePath;
}

async function main() {
  const { start, end } = todayRange();
  const dateStr = today();
  const isAM = new Date().getHours() < 12;
  const icon = isAM ? '☀️' : '🌙';
  const tag = isAM ? '早报' : '晚报';

  console.log('Fetching data...');
  const [newTk, closedTk, sc, urgent, helpNeeded, overdueTk, devTotal, devOnline, techRaw] = await Promise.all([
    prisma.ticket.findMany({ where: { createdAt: { gte: start, lt: end } }, include: { assignee: { select: { realName: true } }, creator: { select: { realName: true } }, device: { select: { code: true, name: true, location: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.ticket.findMany({ where: { closedAt: { gte: start, lt: end } }, include: { assignee: { select: { realName: true } } } }),
    prisma.ticket.groupBy({ by: ['status'], _count: true }),
    prisma.ticket.count({ where: { priority: 'URGENT', status: { notIn: ['CLOSED', 'COMPLETED'] }, type: { not: 'NEW_BUILD' } } }),
    prisma.ticket.count({ where: { helpNeeded: true, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } } }),
    prisma.ticket.findMany({ where: { status: { in: ['ASSIGNED', 'IN_PROGRESS'] }, createdAt: { lt: new Date(Date.now() - 48*3600000) } }, include: { assignee: { select: { realName: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.device.count({ where: { category: { name: { notIn: ['2025天网新建', '天网新建2026'] } } } }),
    prisma.device.count({ where: { status: 'ONLINE', category: { name: { notIn: ['2025天网新建', '天网新建2026'] } } } }),
    prisma.user.findMany({ where: { role: { in: ['TECHNICIAN', 'MANAGER'] }, isActive: true }, select: { id: true, realName: true, role: true, assignedTickets: { where: { createdAt: { gte: start, lt: end } }, select: { id: true, status: true } }, createdTickets: { where: { createdAt: { gte: start, lt: end } }, select: { id: true } } } }),
  ]);

  const sm = {}; sc.forEach(x => sm[x.status] = x._count);
  const active = (sm['PENDING']||0)+(sm['ASSIGNED']||0)+(sm['IN_PROGRESS']||0)+(sm['PENDING_REVIEW']||0);
  const onlineRate = devTotal > 0 ? Math.round(devOnline/devTotal*100) : 0;

  // 链路问题工单（处理方案以"链路"开头的已关闭工单）
  const linkIssues = await prisma.ticket.findMany({
    where: { solution: { startsWith: '链路' }, status: 'CLOSED', closedAt: { gte: start, lt: end } },
    include: { assignee: { select: { realName: true } }, creator: { select: { realName: true } }, device: { select: { code: true, name: true, location: true } } },
    orderBy: { closedAt: 'asc' },
  });

  // Project rates
  const allDevices = await prisma.device.findMany({ select: { status: true, category: { select: { name: true, parent: { select: { name: true } } } } } });
  const eff = allDevices.filter(d => !['2025天网新建','天网新建2026'].some(bn => (d.category?.name||'').includes(bn)));
  const pMap = {};
  eff.forEach(d => {
    const region = d.category?.parent?.name || '';
    const project = d.category?.name || '未分类';
    const key = region ? region+'-'+project : project;
    if (!pMap[key]) pMap[key] = { total: 0, online: 0, fault: 0, offline: 0 };
    pMap[key].total++;
    if (d.status === 'ONLINE') pMap[key].online++;
    else if (d.status === 'FAULT') pMap[key].fault++;
    else if (d.status === 'OFFLINE') pMap[key].offline++;
  });
  const projectRates = Object.entries(pMap).map(([name, s]) => ({ name, ...s, onlineRate: s.total > 0 ? Math.round(s.online/s.total*100) : 0 })).sort((a,b) => b.total - a.total);

  // Helper counts for tech stats
  const helperTk = await prisma.ticket.findMany({ where: { createdAt: { gte: start, lt: end }, helperIds: { not: null } }, select: { helperIds: true, status: true } });
  const techStats = techRaw.map(emp => {
    const assigned = emp.assignedTickets.length;
    const completed = emp.assignedTickets.filter(t => ['COMPLETED','CLOSED'].includes(t.status)).length;
    const inProgress = emp.assignedTickets.filter(t => t.status === 'IN_PROGRESS').length;
    const helped = helperTk.filter(t => (t.helperIds||'').split(',').includes(emp.id)).length;
    return { realName: emp.realName, role: emp.role, totalAssigned: assigned, totalCreated: emp.createdTickets.length, helpedCount: helped, completed, inProgress, completionRate: assigned > 0 ? Math.round(completed/assigned*100) : 0 };
  }).sort((a, b) => b.totalAssigned - a.totalAssigned);

  const data = { tickets: newTk, projectRates, techStats, overdueTickets: overdueTk, linkIssues, newCount: newTk.length, closedCount: closedTk.length, active, urgent, helpNeeded, overdueCount: overdueTk.length, onlineRate, effectiveTotal: eff.length };

  console.log('Generating XLSX...');
  const xlsxPath = await generateXlsx(data);
  console.log('Generating Word...');
  const wordPath = await generateWord(data);

  console.log('Uploading XLSX...');
  const xlsxUpload = await uploadFile(xlsxPath);
  console.log('XLSX upload:', JSON.stringify(xlsxUpload));

  console.log('Uploading Word...');
  const wordUpload = await uploadFile(wordPath);
  console.log('Word upload:', JSON.stringify(wordUpload));

  // Send markdown summary
  let md = `${icon} **天网运维${tag}** ${dateStr}\n\n`;
  md += `新增 **${data.newCount}** | 完成 **${data.closedCount}** | 活跃 **${data.active}** | 在线率 **${data.onlineRate}%**\n\n`;
  md += `**📊 各项目在线率**\n`;
  projectRates.forEach(p => { md += `> ${p.name}　${p.online}/${p.total}　${p.onlineRate}%\n`; });
  md += `\n`;
  if (data.linkIssues.length > 0) {
    md += `🔗 链路问题 **${data.linkIssues.length}** 单已完工单\n`;
    data.linkIssues.slice(0, 5).forEach(t => { md += `> ${t.ticketNo} ${t.title} → ${t.solution}\n`; });
    if (data.linkIssues.length > 5) md += `> ...等共 ${data.linkIssues.length} 单\n`;
    md += `\n`;
  }
  md += `📎 已发送 **XLSX报表** 和 **Word总结**，请查看文件`;

  console.log('Sending markdown...');
  const mdResult = await sendMd(md);
  console.log('MD result:', JSON.stringify(mdResult));

  if (xlsxUpload.media_id) {
    console.log('Sending XLSX...');
    const xlsxResult = await sendFile(xlsxUpload.media_id);
    console.log('XLSX result:', JSON.stringify(xlsxResult));
  }

  if (wordUpload.media_id) {
    console.log('Sending Word...');
    const wordResult = await sendFile(wordUpload.media_id);
    console.log('Word result:', JSON.stringify(wordResult));
  }

  console.log('Done!');
  await prisma.$disconnect();
}

main().catch(e => { console.error('Error:', e.message); prisma.$disconnect(); });
