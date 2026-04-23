#!/usr/bin/env node
/**
 * 天网工单系统 - 综合报表生成 + 企业微信发送
 * 支持：日报 / 月报 / 区域项目筛选
 * 用法：
 *   node daily-report.js           # 日报（今日）
 *   node daily-report.js monthly   # 月报（本月）
 */
const { PrismaClient } = require(require('path').join(__dirname, '..', 'server', 'node_modules', '@prisma', 'client'));
const ExcelJS = require(require('path').join(__dirname, '..', 'server', 'node_modules', 'exceljs'));
const docx = require(require('path').join(__dirname, '..', 'server', 'node_modules', 'docx'));
const https = require('https');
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

const isMonthly = process.argv[2] === 'monthly';
function today() {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const local = new Date(utcMs + 8 * 3600000);
  const y = local.getFullYear(), m = local.getMonth(), d = local.getDate();
  return y + '-' + String(m+1).padStart(2,'0') + '-' + String(d).padStart(2,'0');
}

function dateRange() {
  // Use explicit GMT+8 local time (server is Asia/Shanghai)
  const now = new Date();
  // Get current time in GMT+8
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const local = new Date(utcMs + 8 * 3600000);
  const y = local.getFullYear(), m = local.getMonth(), d = local.getDate();

  if (isMonthly) {
    const start = new Date(Date.UTC(y, m, 1) - 8 * 3600000);
    const end = new Date(Date.UTC(y, m + 1, 1) - 8 * 3600000);
    return { start, end, label: `${y}年${m+1}月` };
  }
  // Day boundaries in GMT+8, expressed as UTC
  const start = new Date(Date.UTC(y, m, d) - 8 * 3600000);
  const end = new Date(Date.UTC(y, m, d + 1) - 8 * 3600000);
  const label = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  return { start, end, label };
}

function fmt(dt) { return dt ? new Date(dt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : ''; }
function hoursBetween(a, b) { return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 3600000 * 10) / 10; }

// === 企业微信发送 ===
function uploadFile(filePath) {
  return new Promise((resolve, reject) => {
    const boundary = '----FormBoundary' + Math.random().toString(36).slice(2);
    const fileName = path.basename(filePath);
    const fileData = fs.readFileSync(filePath);
    const header = Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="media"; filename="${fileName}"\r\nContent-Type: application/octet-stream\r\n\r\n`, 'utf8');
    const footer = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
    const fullBody = Buffer.concat([header, fileData, footer]);
    const url = new URL(UPLOAD_URL);
    const req = https.request({ hostname: url.hostname, path: url.pathname + url.search, method: 'POST', headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}`, 'Content-Length': fullBody.length } }, res => {
      let data = ''; res.on('data', c => data += c); res.on('end', () => { try { resolve(JSON.parse(data)); } catch(e) { reject(new Error(data)); } });
    });
    req.on('error', reject); req.write(fullBody); req.end();
  });
}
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

// === XLSX 生成 ===
async function generateXlsx(data) {
  const wb = new ExcelJS.Workbook();
  wb.creator = '天网工单系统';
  wb.created = new Date();
  const tag = isMonthly ? '月报' : '日报';

  const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1890FF' } };
  const headerFont = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  const borderThin = { top: { style: 'thin', color: { argb: 'FFE0E0E0' } }, left: { style: 'thin', color: { argb: 'FFE0E0E0' } }, bottom: { style: 'thin', color: { argb: 'FFE0E0E0' } }, right: { style: 'thin', color: { argb: 'FFE0E0E0' } } };
  const centerAlign = { vertical: 'middle', horizontal: 'center' };

  function styleHeader(ws, cols) {
    const row = ws.getRow(1); row.height = 28;
    row.eachCell(c => { c.fill = headerFill; c.font = headerFont; c.alignment = centerAlign; c.border = borderThin; });
    ws.columns = cols.map(c => ({ header: c.label, key: c.key, width: c.width || 15 }));
    ws.autoFilter = { from: 'A1', to: String.fromCharCode(64 + cols.length) + '1' };
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  }

  // Sheet 0: 今日完结工单（所有关闭工单+处理方案，方便发运营商）
  const ws0 = wb.addWorksheet('今日完结工单', { properties: { tabColor: { argb: 'FF52C41A' } } });
  const cols0 = [
    { label: '工单号', key: 'ticketNo', width: 18 }, { label: '标题', key: 'title', width: 30 },
    { label: '类型', key: 'type', width: 12 }, { label: '处理方案', key: 'solution', width: 35 },
    { label: '区域', key: 'region', width: 10 }, { label: '项目', key: 'project', width: 14 },
    { label: '设备编号', key: 'deviceCode', width: 14 }, { label: '设备位置', key: 'deviceLocation', width: 22 },
    { label: '设备IP', key: 'deviceIp', width: 15 },
    { label: '指派人', key: 'assignee', width: 10 }, { label: '创建人', key: 'creator', width: 10 },
    { label: '创建时间', key: 'createdAt', width: 18 }, { label: '完成时间', key: 'closedAt', width: 18 },
    { label: '耗时(h)', key: 'hours', width: 10 },
  ];
  styleHeader(ws0, cols0);
  data.closedTickets.forEach(t => {
    const region = t.device?.category?.parent?.name || '';
    const project = t.device?.category?.name || '';
    const h = hoursBetween(t.createdAt, t.closedAt);
    const isLink = (t.solution || '').startsWith('链路');
    const r = ws0.addRow({
      ticketNo: t.ticketNo, title: t.title, type: TYPE_MAP[t.type] || t.type,
      solution: t.solution || '（未填）',
      region, project,
      deviceCode: t.device?.code || '', deviceLocation: t.device?.location || '', deviceIp: t.device?.ipAddress || '',
      assignee: t.assignee?.realName || '', creator: t.creator?.realName || '',
      createdAt: fmt(t.createdAt), closedAt: fmt(t.closedAt), hours: h,
    });
    // 链路问题行高亮紫色
    if (isLink) {
      r.getCell('solution').font = { color: { argb: 'FF722ED1' }, bold: true };
      r.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9F0FF' } }; });
    }
  });

  // Sheet 1: 工单明细（全部工单）
  const ws1 = wb.addWorksheet('工单明细', { properties: { tabColor: { argb: '1890FF' } } });
  const cols1 = [
    { label: '工单号', key: 'ticketNo', width: 18 }, { label: '标题', key: 'title', width: 30 },
    { label: '类型', key: 'type', width: 12 }, { label: '优先级', key: 'priority', width: 10 },
    { label: '状态', key: 'status', width: 10 },
    { label: '区域', key: 'region', width: 10 }, { label: '项目', key: 'project', width: 14 },
    { label: '设备编号', key: 'deviceCode', width: 14 }, { label: '设备位置', key: 'deviceLocation', width: 22 },
    { label: '设备IP', key: 'deviceIp', width: 15 },
    { label: '创建人', key: 'creator', width: 10 }, { label: '指派人', key: 'assignee', width: 10 },
    { label: '协助人', key: 'helpers', width: 14 },
    { label: '创建时间', key: 'createdAt', width: 18 }, { label: '完成时间', key: 'closedAt', width: 18 },
    { label: '耗时(h)', key: 'hours', width: 10 },
    { label: '处理方案', key: 'solution', width: 30 }, { label: '是否超时', key: 'overdue', width: 10 },
  ];
  styleHeader(ws1, cols1);
  data.allTickets.forEach(t => {
    const region = t.device?.category?.parent?.name || '';
    const project = t.device?.category?.name || '';
    const h = t.closedAt ? hoursBetween(t.createdAt, t.closedAt) : hoursBetween(t.createdAt, new Date());
    const overdue = (t.status !== 'CLOSED' && t.status !== 'COMPLETED' && h > 48) ? '超时' : '';
    const r = ws1.addRow({
      ticketNo: t.ticketNo, title: t.title, type: TYPE_MAP[t.type] || t.type,
      priority: PRI_MAP[t.priority] || t.priority, status: STATUS_MAP[t.status] || t.status,
      region, project,
      deviceCode: t.device?.code || '', deviceLocation: t.device?.location || '', deviceIp: t.device?.ipAddress || '',
      creator: t.creator?.realName || '', assignee: t.assignee?.realName || '', helpers: t.helperIds || '',
      createdAt: fmt(t.createdAt), closedAt: fmt(t.closedAt), hours: h,
      solution: t.solution || '', overdue,
    });
    if (overdue) r.getCell('overdue').font = { color: { argb: 'FFFF4D4F' }, bold: true };
    if (t.priority === 'URGENT') r.getCell('priority').font = { color: { argb: 'FFFF4D4F' }, bold: true };
  });

  // Sheet 2: 各项目在线率
  const ws2 = wb.addWorksheet('各项目在线率', { properties: { tabColor: { argb: '52C41A' } } });
  const cols2 = [
    { label: '区域', key: 'region', width: 12 }, { label: '项目', key: 'project', width: 20 },
    { label: '在线', key: 'online', width: 8 }, { label: '故障', key: 'fault', width: 8 },
    { label: '离线', key: 'offline', width: 8 }, { label: '维护中', key: 'maintenance', width: 8 },
    { label: '总数', key: 'total', width: 8 }, { label: '在线率', key: 'rate', width: 10 },
    { label: '有效设备', key: 'effective', width: 10 },
  ];
  styleHeader(ws2, cols2);
  data.projectRates.forEach(p => {
    const r = ws2.addRow({ region: p.region || '', project: p.name, online: p.online, fault: p.fault, offline: p.offline, maintenance: p.maintenance || 0, total: p.total, rate: p.onlineRate + '%', effective: p.total });
    if (p.onlineRate >= 95) r.getCell('rate').font = { color: { argb: 'FF52C41A' }, bold: true };
    else if (p.onlineRate >= 80) r.getCell('rate').font = { color: { argb: 'FFFAAD14' } };
    else r.getCell('rate').font = { color: { argb: 'FFFF4D4F' }, bold: true };
  });

  // Sheet 3: 技术员工作量
  const ws3 = wb.addWorksheet('技术员工作量', { properties: { tabColor: { argb: '722ED1' } } });
  const cols3 = [
    { label: '姓名', key: 'name', width: 12 }, { label: '角色', key: 'role', width: 10 },
    { label: '新增工单', key: 'created', width: 10 }, { label: '分配工单', key: 'assigned', width: 10 },
    { label: '协助工单', key: 'helped', width: 10 },
    { label: '已完成', key: 'completed', width: 10 }, { label: '处理中', key: 'inProgress', width: 10 },
    { label: '待审核', key: 'pendingReview', width: 10 },
    { label: '完成率', key: 'rate', width: 10 }, { label: '平均耗时(h)', key: 'avgHours', width: 12 },
  ];
  styleHeader(ws3, cols3);
  data.techStats.forEach(t => {
    ws3.addRow({ name: t.realName, role: t.role || '技术员', created: t.totalCreated || 0, assigned: t.totalAssigned || 0, helped: t.helpedCount || 0, completed: t.completed || 0, inProgress: t.inProgress || 0, pendingReview: t.pendingReview || 0, rate: (t.completionRate || 0) + '%', avgHours: t.avgHours || '-' });
  });

  // Sheet 4: 超时工单明细
  if (data.overdueTickets.length > 0) {
    const ws4 = wb.addWorksheet('超时工单', { properties: { tabColor: { argb: 'FF4D4F' } } });
    const cols4 = [
      { label: '工单号', key: 'ticketNo', width: 18 }, { label: '标题', key: 'title', width: 30 },
      { label: '类型', key: 'type', width: 12 }, { label: '优先级', key: 'priority', width: 10 },
      { label: '区域', key: 'region', width: 10 }, { label: '项目', key: 'project', width: 14 },
      { label: '设备编号', key: 'deviceCode', width: 14 }, { label: '设备位置', key: 'deviceLocation', width: 22 },
      { label: '指派人', key: 'assignee', width: 12 },
      { label: '创建时间', key: 'createdAt', width: 18 }, { label: '耗时(h)', key: 'hours', width: 12 },
    ];
    styleHeader(ws4, cols4);
    data.overdueTickets.forEach(t => {
      const h = hoursBetween(t.createdAt, new Date());
      const r = ws4.addRow({
        ticketNo: t.ticketNo, title: t.title, type: TYPE_MAP[t.type] || t.type,
        priority: PRI_MAP[t.priority] || t.priority,
        region: t.device?.category?.parent?.name || '', project: t.device?.category?.name || '',
        deviceCode: t.device?.code || '', deviceLocation: t.device?.location || '',
        assignee: t.assignee?.realName || '-', createdAt: fmt(t.createdAt), hours: h,
      });
      if (h > 72) r.eachCell(c => { c.font = { color: { argb: 'FFFF4D4F' } }; });
    });
  }

  // Sheet 5: 链路问题明细
  if (data.linkIssues.length > 0) {
    const ws5 = wb.addWorksheet('链路问题明细', { properties: { tabColor: { argb: 'FF722ED1' } } });
    const cols5 = [
      { label: '工单号', key: 'ticketNo', width: 18 }, { label: '标题', key: 'title', width: 30 },
      { label: '处理方案', key: 'solution', width: 30 },
      { label: '区域', key: 'region', width: 10 }, { label: '项目', key: 'project', width: 14 },
      { label: '设备编号', key: 'deviceCode', width: 14 }, { label: '设备位置', key: 'deviceLocation', width: 22 },
      { label: '设备IP', key: 'deviceIp', width: 15 },
      { label: '指派人', key: 'assignee', width: 10 }, { label: '创建人', key: 'creator', width: 10 },
      { label: '创建时间', key: 'createdAt', width: 18 }, { label: '完成时间', key: 'closedAt', width: 18 },
      { label: '耗时(h)', key: 'hours', width: 10 },
    ];
    styleHeader(ws5, cols5);
    data.linkIssues.forEach(t => {
      ws5.addRow({
        ticketNo: t.ticketNo, title: t.title, solution: t.solution || '',
        region: t.device?.category?.parent?.name || '', project: t.device?.category?.name || '',
        deviceCode: t.device?.code || '', deviceLocation: t.device?.location || '', deviceIp: t.device?.ipAddress || '',
        assignee: t.assignee?.realName || '', creator: t.creator?.realName || '',
        createdAt: fmt(t.createdAt), closedAt: fmt(t.closedAt),
        hours: t.closedAt ? hoursBetween(t.createdAt, t.closedAt) : '',
      });
    });
  }

  // Sheet 6: 协助工单明细
  if (data.helpTickets.length > 0) {
    const ws6 = wb.addWorksheet('协助工单', { properties: { tabColor: { argb: 'FFFA8C16' } } });
    const cols6 = [
      { label: '工单号', key: 'ticketNo', width: 18 }, { label: '标题', key: 'title', width: 30 },
      { label: '协助原因', key: 'helpReason', width: 25 },
      { label: '区域', key: 'region', width: 10 }, { label: '项目', key: 'project', width: 14 },
      { label: '指派人', key: 'assignee', width: 10 }, { label: '协助人', key: 'helpers', width: 14 },
      { label: '状态', key: 'status', width: 10 },
      { label: '创建时间', key: 'createdAt', width: 18 },
    ];
    styleHeader(ws6, cols6);
    data.helpTickets.forEach(t => {
      ws6.addRow({
        ticketNo: t.ticketNo, title: t.title, helpReason: t.helpReason || '',
        region: t.device?.category?.parent?.name || '', project: t.device?.category?.name || '',
        assignee: t.assignee?.realName || '', helpers: t.helperIds || '',
        status: STATUS_MAP[t.status] || t.status, createdAt: fmt(t.createdAt),
      });
    });
  }

  // Sheet 7: 设备状态明细
  const ws7 = wb.addWorksheet('设备状态明细', { properties: { tabColor: { argb: '13C2C2' } } });
  const cols7 = [
    { label: '区域', key: 'region', width: 10 }, { label: '项目', key: 'project', width: 14 },
    { label: '设备编号', key: 'code', width: 14 }, { label: '设备名称', key: 'name', width: 25 },
    { label: '位置', key: 'location', width: 25 }, { label: '状态', key: 'status', width: 10 },
    { label: '类型', key: 'type', width: 12 }, { label: 'IP地址', key: 'ip', width: 15 },
    { label: '品牌', key: 'brand', width: 12 }, { label: '型号', key: 'model', width: 14 },
    { label: '负责人', key: 'contact', width: 10 },
  ];
  styleHeader(ws7, cols7);
  data.devices.forEach(d => {
    const r = ws7.addRow({
      region: d.category?.parent?.name || '', project: d.category?.name || '',
      code: d.code, name: d.name, location: d.location || '',
      status: { ONLINE:'在线', OFFLINE:'离线', FAULT:'故障', MAINTENANCE:'维护中', DECOMMISSIONED:'已停用' }[d.status] || d.status,
      type: d.type || '', ip: d.ipAddress || '', brand: d.manufacturer || '', model: d.model || '',
      contact: d.contactName || '',
    });
    const statusColor = { ONLINE:'52C41A', OFFLINE:'909399', FAULT:'FF4D4F', MAINTENANCE:'FA8C16' }[d.status];
    if (statusColor) r.getCell('status').font = { color: { argb: statusColor }, bold: true };
  });

  // Sheet 8: 月度工单统计（仅月报）
  if (isMonthly && data.monthlyStats) {
    const ws8 = wb.addWorksheet('月度统计', { properties: { tabColor: { argb: '1890FF' } } });
    const cols8 = [
      { label: '区域', key: 'region', width: 10 }, { label: '项目', key: 'project', width: 14 },
      { label: '新建', key: 'created', width: 8 }, { label: '完成', key: 'closed', width: 8 },
      { label: '超时', key: 'overdue', width: 8 }, { label: '协助', key: 'help', width: 8 },
      { label: '链路问题', key: 'link', width: 10 }, { label: '平均耗时(h)', key: 'avgHours', width: 12 },
      { label: '完成率', key: 'rate', width: 10 },
    ];
    styleHeader(ws8, cols8);
    data.monthlyStats.forEach(s => {
      ws8.addRow(s);
    });
  }

  const tag2 = isMonthly ? '月报' : '日报';
  const filePath = path.join(UPLOAD_DIR, `天网运维${tag2}_${today()}.xlsx`);
  await wb.xlsx.writeFile(filePath);
  console.log('XLSX:', filePath);
  return filePath;
}

// === Word 生成 ===
async function generateWord(data) {
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, HeadingLevel, BorderStyle, ShadingType } = docx;
  const children = [];
  const tag = isMonthly ? '月报' : '日报';
  const { label } = dateRange();

  // Title
  children.push(new Paragraph({ children: [new TextRun({ text: `天网运维${tag} — ${label}`, bold: true, size: 36, color: '1890FF' })], spacing: { after: 200 } }));
  children.push(new Paragraph({ children: [new TextRun({ text: `生成时间：${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`, size: 20, color: '8C8C8C' })], spacing: { after: 400 } }));

  // 一、概览
  children.push(new Paragraph({ children: [new TextRun({ text: '一、概览', bold: true, size: 28 })], spacing: { before: 200, after: 200 } }));
  const overview = [
    ['新增工单', String(data.newCount), '完成工单', String(data.closedCount)],
    ['活跃工单', String(data.active), '紧急工单', String(data.urgent)],
    ['需要协助', String(data.helpNeeded), '超时工单', String(data.overdueCount)],
    ['设备在线率', data.onlineRate + '%', '设备总数', String(data.effectiveTotal)],
    ['链路问题', String(data.linkIssues.length), '平均耗时', data.avgResolveHours + 'h'],
  ];
  overview.forEach(row => {
    children.push(new Paragraph({ children: [
      new TextRun({ text: row[0] + '：', size: 22 }), new TextRun({ text: row[1], bold: true, size: 24, color: '1890FF' }),
      new TextRun({ text: '    ' + row[2] + '：', size: 22 }), new TextRun({ text: row[3], bold: true, size: 24, color: '1890FF' }),
    ], spacing: { after: 100 } }));
  });

  // 今日完结工单
  if (data.closedTickets.length > 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: `完结工单（${data.closedTickets.length} 单）`, bold: true, size: 28 })], spacing: { before: 200, after: 200 } }));
    // Group by solution prefix
    const byType = {};
    data.closedTickets.forEach(t => {
      const sol = t.solution || '未填';
      const prefix = sol.split('-')[0].split('—')[0].trim();
      if (!byType[prefix]) byType[prefix] = [];
      byType[prefix].push(t);
    });
    Object.entries(byType).sort((a,b) => b[1].length - a[1].length).forEach(([prefix, tickets]) => {
      children.push(new Paragraph({ children: [
        new TextRun({ text: `▎${prefix}`, bold: true, size: 22, color: prefix === '链路问题' ? '722ED1' : '1890FF' }),
        new TextRun({ text: `（${tickets.length}单）`, size: 22, color: '8C8C8C' }),
      ], spacing: { before: 160, after: 80 } }));
      tickets.slice(0, 10).forEach(t => {
        children.push(new Paragraph({ children: [
          new TextRun({ text: `• ${t.ticketNo}`, bold: true, size: 20 }),
          new TextRun({ text: ` ${t.title}`, size: 20 }),
          new TextRun({ text: ` → ${t.solution || '未填'}`, size: 20, color: (t.solution||'').startsWith('链路') ? '722ED1' : '52C41A' }),
          new TextRun({ text: ` (${t.assignee?.realName || '?'})`, size: 20, color: '8C8C8C' }),
        ], spacing: { after: 40 } }));
      });
      if (tickets.length > 10) children.push(new Paragraph({ children: [new TextRun({ text: `  ...共 ${tickets.length} 单`, size: 20, color: 'BFBFBF' })], spacing: { after: 40 } }));
    });
  }

  // 二、各项目在线率
  if (data.projectRates.length > 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: '二、各项目在线率', bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));
    const rows = [new TableRow({ children: ['区域', '项目', '在线', '总数', '在线率'].map(h => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 20 })], alignment: AlignmentType.CENTER })], shading: { type: ShadingType.SOLID, color: '1890FF' }, width: { size: 20, type: WidthType.PERCENTAGE } })) })];
    data.projectRates.forEach(p => {
      const rc = p.onlineRate >= 95 ? '52C41A' : p.onlineRate >= 80 ? 'FAAD14' : 'FF4D4F';
      rows.push(new TableRow({ children: [p.region || '', p.name, String(p.online), String(p.total), p.onlineRate + '%'].map((v, i) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: v, size: 20, color: i === 4 ? rc : '1A1A2E', bold: i === 4 })], alignment: i > 1 ? AlignmentType.CENTER : AlignmentType.LEFT })], width: { size: [15, 25, 15, 15, 15][i], type: WidthType.PERCENTAGE } })) }));
    });
    children.push(new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }));
  }

  // 三、工单问题总结
  children.push(new Paragraph({ children: [new TextRun({ text: '三、工单问题总结', bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));
  const typeCount = {};
  data.allTickets.forEach(t => { const k = TYPE_MAP[t.type] || t.type; typeCount[k] = (typeCount[k] || 0) + 1; });
  Object.entries(typeCount).sort((a, b) => b[1] - a[1]).forEach(([type, count]) => {
    children.push(new Paragraph({ children: [new TextRun({ text: `• ${type}：${count} 单`, size: 22 })], spacing: { after: 80 } }));
  });

  // 四、技术员工作量
  children.push(new Paragraph({ children: [new TextRun({ text: '四、技术员工作量', bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));
  data.techStats.slice(0, 10).forEach(t => {
    children.push(new Paragraph({ children: [
      new TextRun({ text: `• ${t.realName}`, bold: true, size: 22 }),
      new TextRun({ text: `：分配 ${t.totalAssigned || 0}，完成 ${t.completed || 0}，协助 ${t.helpedCount || 0}，完成率 ${t.completionRate || 0}%`, size: 22 }),
    ], spacing: { after: 80 } }));
  });

  // 五、超时工单
  if (data.overdueCount > 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: `五、超时工单（${data.overdueCount} 个）`, bold: true, size: 28, color: 'FF4D4F' })], spacing: { before: 400, after: 200 } }));
    data.overdueTickets.slice(0, 15).forEach(t => {
      const h = hoursBetween(t.createdAt, new Date());
      children.push(new Paragraph({ children: [
        new TextRun({ text: `• ${t.ticketNo}`, bold: true, size: 20, color: '722ED1' }),
        new TextRun({ text: ` ${t.title}`, size: 20 }),
        new TextRun({ text: ` (${t.assignee?.realName || '?'}, ${h}h)`, size: 20, color: h > 72 ? 'FF4D4F' : '8C8C8C' }),
      ], spacing: { after: 60 } }));
    });
  }

  // 六、链路问题明细
  if (data.linkIssues.length > 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: `六、链路问题明细（${data.linkIssues.length} 单）`, bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));
    data.linkIssues.forEach(t => {
      children.push(new Paragraph({ children: [
        new TextRun({ text: `• ${t.ticketNo}`, bold: true, size: 20, color: '722ED1' }),
        new TextRun({ text: ` ${t.title}`, size: 20 }),
        new TextRun({ text: ` → ${t.solution}`, size: 20, color: '52C41A' }),
        new TextRun({ text: ` (${t.assignee?.realName || '?'})`, size: 20, color: '8C8C8C' }),
      ], spacing: { after: 60 } }));
    });
  }

  // 七、协助工单
  if (data.helpTickets.length > 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: `七、协助工单（${data.helpTickets.length} 单）`, bold: true, size: 28 })], spacing: { before: 400, after: 200 } }));
    data.helpTickets.forEach(t => {
      children.push(new Paragraph({ children: [
        new TextRun({ text: `• ${t.ticketNo}`, bold: true, size: 20 }),
        new TextRun({ text: ` ${t.title} — ${t.helpReason || '未说明'}`, size: 20 }),
      ], spacing: { after: 60 } }));
    });
  }

  const doc = new Document({ sections: [{ children }] });
  const filePath = path.join(UPLOAD_DIR, `天网运维${tag}_总结_${today()}.docx`);
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(filePath, buffer);
  console.log('Word:', filePath);
  return filePath;
}

// === 主逻辑 ===
async function main() {
  const { start, end, label } = dateRange();
  const tag = isMonthly ? '月报' : '日报';
  const icon = isMonthly ? '📊' : (new Date().getHours() < 12 ? '☀️' : '🌙');
  console.log(`Generating ${tag} for ${label}...`);

  // 查询所有工单（含设备分类关联）
  const ticketInclude = {
    assignee: { select: { id: true, realName: true } },
    creator: { select: { id: true, realName: true } },
    device: { select: { id: true, code: true, name: true, location: true, ipAddress: true, status: true, type: true, manufacturer: true, model: true, contactName: true, category: { select: { name: true, parent: { select: { name: true } } } } } },
  };

  const [allTk, sc, urgent, helpNeeded, overdueTk, devAll, techRaw] = await Promise.all([
    prisma.ticket.findMany({ where: { createdAt: { gte: start, lt: end } }, include: ticketInclude, orderBy: { createdAt: 'asc' } }),
    prisma.ticket.groupBy({ by: ['status'], _count: true }),
    prisma.ticket.count({ where: { priority: 'URGENT', status: { notIn: ['CLOSED', 'COMPLETED'] }, type: { not: 'NEW_BUILD' } } }),
    prisma.ticket.count({ where: { helpNeeded: true, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } } }),
    prisma.ticket.findMany({ where: { status: { in: ['ASSIGNED', 'IN_PROGRESS'] }, createdAt: { lt: new Date(Date.now() - 48*3600000) } }, include: ticketInclude, orderBy: { createdAt: 'asc' } }),
    prisma.device.findMany({ select: { id: true, code: true, name: true, location: true, ipAddress: true, status: true, type: true, manufacturer: true, model: true, contactName: true, category: { select: { name: true, parent: { select: { name: true } } } } } }),
    prisma.user.findMany({ where: { role: { in: ['TECHNICIAN', 'MANAGER'] }, isActive: true }, select: { id: true, realName: true, role: true, assignedTickets: { where: { createdAt: { gte: start, lt: end } }, select: { id: true, status: true, createdAt: true, closedAt: true } }, createdTickets: { where: { createdAt: { gte: start, lt: end } }, select: { id: true } } } }),
  ]);

  // 已完成工单（当期关闭的）
  const closedTk = await prisma.ticket.findMany({ where: { closedAt: { gte: start, lt: end } }, include: ticketInclude });

  // 链路问题（处理方案以"链路"开头）
  const linkIssues = closedTk.filter(t => (t.solution || '').startsWith('链路'));

  // 协助工单
  const helpTickets = allTk.filter(t => t.helpNeeded);

  // 在线率统计（排除建设类设备）
  const eff = devAll.filter(d => !['2025天网新建','天网新建2026'].some(bn => (d.category?.name||'').includes(bn)));
  const pMap = {};
  eff.forEach(d => {
    const region = d.category?.parent?.name || '';
    const project = d.category?.name || '未分类';
    const key = region ? region+'-'+project : project;
    if (!pMap[key]) pMap[key] = { region, name: project, total: 0, online: 0, fault: 0, offline: 0, maintenance: 0 };
    pMap[key].total++;
    if (d.status === 'ONLINE') pMap[key].online++;
    else if (d.status === 'FAULT') pMap[key].fault++;
    else if (d.status === 'OFFLINE') pMap[key].offline++;
    else if (d.status === 'MAINTENANCE') pMap[key].maintenance++;
  });
  const projectRates = Object.values(pMap).map(s => ({ ...s, onlineRate: s.total > 0 ? Math.round(s.online/s.total*100) : 0 })).sort((a,b) => b.total - a.total);
  const devOnline = eff.filter(d => d.status === 'ONLINE').length;
  const onlineRate = eff.length > 0 ? Math.round(devOnline/eff.length*100) : 0;

  // 技术员统计
  const helperTk = await prisma.ticket.findMany({ where: { createdAt: { gte: start, lt: end }, helperIds: { not: null } }, select: { helperIds: true, status: true } });
  const techStats = techRaw.map(emp => {
    const assigned = emp.assignedTickets.length;
    const completed = emp.assignedTickets.filter(t => ['COMPLETED','CLOSED'].includes(t.status)).length;
    const inProgress = emp.assignedTickets.filter(t => t.status === 'IN_PROGRESS').length;
    const pendingReview = emp.assignedTickets.filter(t => t.status === 'PENDING_REVIEW').length;
    const helped = helperTk.filter(t => (t.helperIds||'').split(',').includes(emp.id)).length;
    const closedTickets = emp.assignedTickets.filter(t => t.closedAt);
    const avgHours = closedTickets.length > 0 ? Math.round(closedTickets.reduce((s, t) => s + hoursBetween(t.createdAt, t.closedAt), 0) / closedTickets.length * 10) / 10 : 0;
    return { realName: emp.realName, role: emp.role, totalAssigned: assigned, totalCreated: emp.createdTickets.length, helpedCount: helped, completed, inProgress, pendingReview, completionRate: assigned > 0 ? Math.round(completed/assigned*100) : 0, avgHours };
  }).sort((a, b) => b.totalAssigned - a.totalAssigned);

  // 概览统计
  const sm = {}; sc.forEach(x => sm[x.status] = x._count);
  const active = (sm['PENDING']||0)+(sm['ASSIGNED']||0)+(sm['IN_PROGRESS']||0)+(sm['PENDING_REVIEW']||0);
  const newCount = allTk.length;
  const closedCount = closedTk.length;
  const avgResolveHours = closedTk.length > 0 ? Math.round(closedTk.reduce((s, t) => s + hoursBetween(t.createdAt, t.closedAt), 0) / closedTk.length * 10) / 10 : 0;

  // 月度统计（仅月报）
  let monthlyStats = null;
  if (isMonthly) {
    const regionProject = {};
    allTk.forEach(t => {
      const region = t.device?.category?.parent?.name || '未分类';
      const project = t.device?.category?.name || '未分类';
      const key = region+'-'+project;
      if (!regionProject[key]) regionProject[key] = { region, project, created: 0, closed: 0, overdue: 0, help: 0, link: 0, totalHours: 0, closedCount: 0 };
      regionProject[key].created++;
    });
    closedTk.forEach(t => {
      const region = t.device?.category?.parent?.name || '未分类';
      const project = t.device?.category?.name || '未分类';
      const key = region+'-'+project;
      if (!regionProject[key]) regionProject[key] = { region, project, created: 0, closed: 0, overdue: 0, help: 0, link: 0, totalHours: 0, closedCount: 0 };
      regionProject[key].closed++;
      const h = hoursBetween(t.createdAt, t.closedAt);
      regionProject[key].totalHours += h;
      regionProject[key].closedCount++;
      if (h > 48) regionProject[key].overdue++;
      if ((t.solution||'').startsWith('链路')) regionProject[key].link++;
    });
    helpTickets.forEach(t => {
      const region = t.device?.category?.parent?.name || '未分类';
      const project = t.device?.category?.name || '未分类';
      const key = region+'-'+project;
      if (regionProject[key]) regionProject[key].help++;
    });
    monthlyStats = Object.values(regionProject).map(s => ({
      ...s,
      avgHours: s.closedCount > 0 ? Math.round(s.totalHours / s.closedCount * 10) / 10 : '-',
      rate: s.created > 0 ? Math.round(s.closed / s.created * 100) + '%' : '-',
    })).sort((a, b) => b.created - a.created);
  }

  const data = {
    closedTickets: closedTk,
    allTickets: allTk, projectRates, techStats, overdueTickets: overdueTk,
    linkIssues, helpTickets, devices: eff, monthlyStats,
    newCount, closedCount, active, urgent, helpNeeded, overdueCount: overdueTk.length,
    onlineRate, effectiveTotal: eff.length, avgResolveHours,
  };

  console.log('Generating XLSX...');
  const xlsxPath = await generateXlsx(data);
  console.log('Generating Word...');
  const wordPath = await generateWord(data);

  console.log('Uploading...');
  const xlsxUpload = await uploadFile(xlsxPath);
  const wordUpload = await uploadFile(wordPath);

  // Markdown 摘要
  let md = `${icon} **天网运维${tag}** ${label}\n\n`;
  md += `新增 **${newCount}** | 完成 **${closedCount}** | 活跃 **${active}** | 在线率 **${onlineRate}%** | 平均耗时 **${avgResolveHours}h**\n\n`;
  md += `**📊 各项目在线率**\n`;
  projectRates.forEach(p => { md += `> ${p.region ? p.region+'-' : ''}${p.name}　${p.online}/${p.total}　${p.onlineRate}%\n`; });
  if (linkIssues.length > 0) {
    md += `\n🔗 **链路问题 ${linkIssues.length} 单**\n`;
    linkIssues.slice(0, 5).forEach(t => { md += `> ${t.ticketNo} ${t.title} → ${t.solution}\n`; });
    if (linkIssues.length > 5) md += `> ...共 ${linkIssues.length} 单\n`;
  }
  if (helpTickets.length > 0) {
    md += `\n🆘 **协助工单 ${helpTickets.length} 单**\n`;
    helpTickets.slice(0, 3).forEach(t => { md += `> ${t.ticketNo} ${t.title}\n`; });
  }
  if (data.overdueCount > 0) {
    md += `\n⚠️ **超时工单 ${data.overdueCount} 单**\n`;
  }
  md += `\n📎 已发送 **XLSX** + **Word**，请查看文件`;

  console.log('Sending...');
  await sendMd(md);
  if (xlsxUpload.media_id) await sendFile(xlsxUpload.media_id);
  if (wordUpload.media_id) await sendFile(wordUpload.media_id);

  console.log('Done!');
  await prisma.$disconnect();
}

main().catch(e => { console.error('Error:', e.message); prisma.$disconnect(); });
