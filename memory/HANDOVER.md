# 天网工单系统 - Agent 交接文档

> 📅 更新时间：2026-04-24 01:05
> 🔧 本次 session：00:27 ~ 01:05 GMT+8

---

## 本次 session 新增功能

### 1. 处理方案模板管理
- 新增 `SolutionTemplate` 模型（id/name/category/sortOrder/isActive）
- API：`GET /solutions`、`POST /solutions`、`PUT /solutions/:id`、`DELETE /solutions/:id`
- Web 管理端：「处理方案」侧边栏菜单，支持 CRUD + 分类筛选 + 启用禁用
- 小程序：提交完成时从 API 加载方案列表，按分类分组显示
- 预置 17 个方案模板（链路×5/无电×4/设备×4/其他×4）

### 2. 报表全面升级
- **8 个 Sheet**：今日完结工单 / 工单明细 / 各项目在线率 / 技术员工作量 / 超时工单 / 链路问题明细 / 协助工单 / 设备状态明细
- **月报**：`node scripts/daily-report.js monthly`，每月 28-31 日 18:30 自动发送
- 所有表格含区域+项目列，XLSX 表头带自动筛选
- 今日完结工单 sheet 放第一个，处理方案一目了然

### 3. 时区修复
- `today()` 和 `dateRange()` 改用 GMT+8 本地日期
- 坑 36：`toISOString()` 返回 UTC 日期，凌晨 00:00-08:00 会偏移一天

### 4. 微信用户修复
- bindWxAccount 绑定后直接删除临时 wx_ 账号（不再禁用）
- wxLogin 复用同 openid 的禁用账号
- 坑 35：临时账号无业务数据，应删除而非禁用

### 5. WXML 标签修复
- ticket-create/ticket-list/map 各删除一个多余 `</view>`
- 全部 CRLF 已清理

---

## 定时任务
| 任务 | 时间 |
|------|------|
| 天网早报 | 每天 10:00 |
| 天网晚报 | 每天 18:00 |
| 天网月报 | 每月 28-31 日 18:30 |
| 数据库备份 | 每天 03:00 |

## Git HEAD
`028c8f7`
