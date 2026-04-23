# 天网工单系统 - Agent 交接文档

> 📅 生成时间：2026-04-23 23:59
> 🔧 本次 session 覆盖时间：2026-04-23 23:26 ~ 23:59

---

## 本次 session 新增功能

### 1. 请求协助功能
- Prisma: `helpNeeded`, `helpReason`, `helperIds` 字段
- API: `POST /tickets/:id/request-help`, `cancel-help`, `add-helper`, `remove-helper`, `GET /tickets/help-needed/list`
- 小程序: 工单详情「请求协助」按钮 + 红色求助横幅 + 工单列表 🆘 标签
- Web: 工单详情请求/取消按钮 + 列表协助标签

### 2. 设备工单历史
- API: `GET /devices/:id/history`（设备信息 + 统计 + 工单列表）
- 小程序: 设备详情「工单历史」卡片 + 点击跳转
- Web: API 方法已加

### 3. 智能派单地理聚类
- 1.5km 聚类半径 + 指数衰减评分 + 距离优先(0.7) + 工作量(0.3)
- 紧急工单优先分配

### 4. 每日报表推送
- `scripts/daily-report.js` — 表格格式，企业微信群 webhook
- 定时任务: 每天 10:00 早报 + 18:00 晚报
- Webhook URL: `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=39a2ef54-d637-4000-80c1-34f31afeb8ad`

### 5. 协助人统计
- 报表: 员工报表+CSV 导出计入协助人
- 仪表盘: 技术员统计新增 helpedTickets

### 6. Web 管理端 UI 重做
- 工单详情: 渐变状态头部 + 信息卡片 + 时间线
- 工单列表: 筛选重排 + 智能派单 class 化
- 地图页: 三段式工具栏 + 状态药丸 + 设备面板

### 7. 小程序 UI 重做（9 页面）
- 领用审批、调拨审批: 胶囊 Tab + 卡片化
- 库存盘点、物料列表、我的库存、退还: 统计卡片 + 操作优化
- 报销列表、创建报销、报销详情: 表格化 + 渐变头部

---

## 给下一个 Agent 的建议

1. **请求协助**是新功能，前端已加但后端逻辑可能需要调整（如通知主管、协助人权限等）
2. **智能派单**算法已重写，1.5km 聚类半径可按实际效果调整
3. **每日报表**webhook 已配好，如需调整格式或内容修改 `scripts/daily-report.js`
4. **协助人统计**已加到报表和仪表盘，CSV 导出也有协助人列
5. **定时任务**在 OpenClaw cron 中配置（10:00 + 18:00）


### 8. 在线率优化
- 建设类设备（2025天网新建/天网新建2026）不计入在线率
- 各项目在线率分开统计（报表+仪表盘）
- Web 仪表盘新增「各项目在线率」进度条表格
- 排除后在线率 99.8%（之前 77%）

### 9. 每日报表
- `scripts/daily-report.js` — 表格格式，企业微信群 webhook
- 定时: 10:00 早报 + 18:00 晚报
- 包含各项目在线率表格


### 10. 每日报表（XLSX + Word）
- `scripts/daily-report.js`：生成 XLSX（exceljs）+ Word（docx），通过企业微信群 webhook 发文件
- XLSX 4 sheet：今日工单/各项目在线率/技术员工作量/超时工单（带筛选+冻结+颜色）
- Word：概览+项目在线率+工单问题总结+技术员工作量+超时警告
- 定时：10:00 早报 + 18:00 晚报
- 依赖：exceljs, docx（已安装在 server/node_modules）

### 关键经验汇总
- 企业微信 markdown 最大 4096 字节
- 企业微信发文件：upload_media → media_id → file 消息
- el-progress color 用函数绑定
- 新建工单排除超时/故障/离线统计
- 智能派单：1.5km 聚类 + 指数衰减 + 距离优先
- Prisma 新增字段用 @default()
