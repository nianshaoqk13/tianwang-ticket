# 天网工单系统 - Agent 交接文档

> 📅 更新时间：2026-05-02 09:44
> 🔧 本次 session：08:54 ~ 09:44 GMT+8

---

## 本次 session 修复内容

### 1. 数据看板修复
- **todaySteps 三处缺失**：API 方法 + ref 定义 + 数据加载（JS 报错 `Cannot read properties of undefined`）
- **时区修复**：Prisma 读 `timestamp without time zone` 当 UTC，`dayjs().startOf('day')` 产生 8 小时偏差。改用 raw SQL `step1_at::date = CURRENT_DATE`
- **Dashboard UI 重写**：598→260 行，建设进度同时显示今日/累计

### 2. 工单数据核查（对照岳池2025电信天网进度.xlsx）
- 删除 19 条重复工单（同名+同坐标）
- 删除 1 条洪州大道（Excel 没有）
- 修正 3 条指派人 + 74 条指派人还原
- step3/step4 工单全部回退到 step2
- 导入测量数据 402 条（支臂/法兰/箱子方向）

### 3. 小程序 v3.0.0 上传

### 涉及文件
| 文件 | 改动 |
|------|------|
| server/src/dashboard/dashboard.service.ts | todayStepStats raw SQL |
| web-admin/src/api/index.ts | 新增 todaySteps |
| web-admin/src/views/dashboard/Index.vue | 完全重写 |

---

## 定时任务
| 任务 | 时间 |
|------|------|
| 天网早报 | 每天 10:00 |
| 天网晚报 | 每天 18:00 |
| 天网月报 | 每月 28-31 日 18:30 |
| 数据库备份 | 每天 03:00 |

## Git HEAD
`736d0a4`

## 小程序版本
v3.0.0 — 二维码：http://yxtx.setbug.cn/uploads/mini-app-trial-3.0.0.png

## 数据状态
- NEW_BUILD 工单：404 条
- 设备总数：1855 台
- 有测量数据：402 条
- 建设进度：step1=402, step2=25, step3=0, step4=0
