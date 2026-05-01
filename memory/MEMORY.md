# 天网工单系统 - 项目记忆

> ⚠️ **这是项目的核心文档，任何 agent 接手前必须通读。**
> 不管项目迭代了几次、换了几个 agent，你读完这份文档就知道该怎么做。

---



## ⚡ 用户工作偏好（重要）

- **并发处理：** 用户可能同时提多个 bug，使用子 agent 并行处理，不要串行等待
- **快速响应：** 收到 bug 报告后立即开始修复，不要等确认

## 🏗️ 项目是什么

天网视频监控设备维护工单管理系统。服务于某市天网工程运维团队，管理摄像头等监控设备的安装、维护、巡检、故障维修全流程，同时管理库存备件的出入库和调拨。

**三端架构：**

| 端 | 目录 | 技术栈 | 编译命令 |
|---|---|---|---|
| 后端 API | `/opt/tianwang-ticket/server/` | NestJS + TypeScript + Prisma + PostgreSQL | `cd server && ./node_modules/.bin/tsc && pm2 restart tianwang-api` |
| Web 管理端 | `/opt/tianwang-ticket/web-admin/` | Vue3 + Element Plus + ECharts + Leaflet | `cd web-admin && npm run build` |
| 微信小程序 | `/opt/tianwang-ticket/mini-app/` | 原生小程序 | 改完打包给用户下载 |

**部署：** PM2 管理后端 → nginx 反向代理 → Let's Encrypt SSL → 域名 `yxtx.setbug.cn`
**数据库：** PostgreSQL，库名 `tianwang`，用户 `tianwang`，密码 `tianwang123`

---

## 🔌 服务器连接信息（完整，无需再问用户）

```
服务器 IP：119.91.254.218（腾讯云）
操作系统：TencentOS 4.4 (Linux 6.8.0-100-generic x64)
SSH 用户：root
SSH 密码：bE9=Nc{fX:3eBw,n
项目路径：/opt/tianwang-ticket/
```

### 数据库

```
类型：PostgreSQL
库名：tianwang
用户：tianwang
密码：tianwang123
连接串：postgresql://tianwang:tianwang123@localhost:5432/tianwang?schema=public
```

### 域名与部署

```
域名：yxtx.setbug.cn（已解析，Let's Encrypt SSL 证书，自动续期）
HTTPS：https://yxtx.setbug.cn（Web 管理端 + API）
HTTP：http://yxtx.setbug.cn（80 端口自动跳转 HTTPS）
文件下载：http://yxtx.setbug.cn/uploads/（HTTP，非 HTTPS）
Nginx 配置：/etc/nginx/conf.d/tianwang.conf
```

### 小程序

```
AppID：wx7dfb1f347ecbb518
API 地址：https://yxtx.setbug.cn/api（已配在 app.js 的 API_BASE）
微信后台：request 和 uploadFile 域名已配 https://yxtx.setbug.cn
```

### 默认账号

```
管理员：admin / admin123
主管：manager / manager123
技术员：tech01 / tech123
```

### PM2

```
进程名：tianwang-api
启动文件：server/dist/main.js
PM2 配置：server/ecosystem.config.js
```

### 连接方式（唯一正确方式：Python paramiko）

**不要用 sshpass（不可用）、pexpect（损坏文件）、heredoc（截断代码）。**

```python
import paramiko

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect('119.91.254.218', username='root', password='bE9=Nc{fX:3eBw,n')
sftp = client.open_sftp()

# 执行命令
stdin, stdout, stderr = client.exec_command('命令')
result = stdout.read().decode()

# 写文件（唯一正确方式 — 重写整个文件）
with sftp.file('/opt/tianwang-ticket/server/src/某个文件.ts', 'w') as f:
    f.write(完整的新文件内容)
```

**重要：** TypeScript 文件不要用正则替换，极易损坏。直接重写整个文件。

---

## 📋 你接手后必须做的事

### 第一步：读这些文件（按顺序）

1. **本文件** (`memory/MEMORY.md`) — 你现在正在读的
2. **最新开发记录** — `ls -la /opt/tianwang-ticket/memory/` 找最新的日期文件
3. **踩坑清单** — `/opt/tianwang-ticket/jyjx.md`
4. **项目结构** — `find /opt/tianwang-ticket/server/src -name '*.ts' | sort`

### 第二步：确认系统状态

```bash
# 后端是否在线
pm2 list
curl -s http://localhost:3000/api/health

# 前端是否已编译
ls -la /opt/tianwang-ticket/web-admin/dist/

# 最近的 git 记录
cd /opt/tianwang-ticket && git log --oneline -10
```

### 第三步：开始工作

用户会告诉你需要做什么。按以下流程执行：

1. **理解需求** — 确认用户要什么
2. **设计方案** — 涉及哪些文件、需要什么改动
3. **实施修改** — 在服务器上直接改，用 paramiko + SFTP
4. **编译测试** — 后端 tsc + pm2 restart + curl 测试；前端 npm run build；小程序清 CRLF + 语法检查
5. **Git 提交** — 每次有意义的改动都 commit，commit message 用中文描述改了什么
6. **更新文档** — 更新本文件（memory/MEMORY.md）和当天的开发记录（memory/YYYY-MM-DD.md）

---

## 📝 你做完后必须写的文档

**这是最重要的要求：你做的每一件事，下一个 agent 必须能通过文档知道。**

### 更新 memory/MEMORY.md

在本文件的「开发记录」区域，按日期添加你做了什么：

```markdown
## 📋 YYYY-MM-DD Session 工作汇总

**Commit: abc1234** — 简要描述（N个文件，N行新增）

### 做了什么
- 后端：xxx
- 前端：xxx  
- 小程序：xxx

### 遇到的坑
- xxx

### 小程序打包
- http://yxtx.setbug.cn/uploads/mini-app-时间戳.tar.gz
```

### 更新 memory/YYYY-MM-DD.md

详细记录：改了哪些文件、为什么改、怎么改的、遇到了什么问题。

### 更新 jyjx.md

如果踩了新坑，写进去。格式：

```markdown
### 坑 N：简要描述（日期新增）
**症状：** xxx
**根因：** xxx
**修复：** xxx
```

---

## ⚡ 常用命令速查

```bash
# 后端
cd /opt/tianwang-ticket/server && ./node_modules/.bin/tsc && pm2 restart tianwang-api
pm2 logs tianwang-api --lines 50

# 前端
cd /opt/tianwang-ticket/web-admin && npm run build

# 小程序（改完必做）
find /opt/tianwang-ticket/mini-app -name '*.wxml' -exec sed -i 's/$//' {} +
find /opt/tianwang-ticket/mini-app -name '*.js' -exec sed -i 's/$//' {} +
node -c /opt/tianwang-ticket/mini-app/pages/xxx/xxx.js

# 小程序打包
cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-时间戳.tar.gz mini-app/
# 下载: http://yxtx.setbug.cn/uploads/mini-app-时间戳.tar.gz （HTTP不是HTTPS）

# 数据库
sudo -u postgres psql -d tianwang

# Git
cd /opt/tianwang-ticket && git add -A && git commit -m "描述"

# 测试 API
curl -s http://localhost:3000/api/health
curl -s http://localhost:3000/api/auth/login -X POST -H 'Content-Type: application/json' -d '{"username":"admin","password":"admin123"}'

# Prisma
cd /opt/tianwang-ticket/server && npx prisma generate && npx prisma db push
```

---

## 🗂️ 文件结构速查

```
/opt/tianwang-ticket/
├── server/src/
│   ├── app.module.ts                  # 根模块（所有 import + controller 注册）
│   ├── main.ts                        # 入口（CORS、Swagger、HTTPS）
│   ├── health.controller.ts           # GET /api/health
│   ├── logs.controller.ts             # GET /api/logs（操作日志）
│   ├── tiles.controller.ts            # GET /api/tiles/:z/:x/:y（地图瓦片代理）
│   ├── permissions.controller.ts      # GET/PUT /api/permissions（权限配置）
│   ├── auth/                          # 登录/注册/微信登录
│   ├── tickets/                       # 工单核心（最重要的模块）
│   ├── devices/                       # 设备管理（含CSV导入）
│   ├── users/                         # 用户管理
│   ├── dashboard/                     # 仪表盘统计 + 趋势图表
│   ├── reports/                       # 报表导出
│   ├── device-categories/             # 设备分类（区域→项目二级）
│   ├── inventory/                     # 库存备件管理（物料+出入库+调拨+审核）
│   └── common/
│       ├── prisma.service.ts          # 数据库
│       ├── events.gateway.ts          # WebSocket
│       ├── guards/                    # JWT 认证
│       ├── rate-limit.middleware.ts   # 登录限速
│       └── logger/                    # Winston 日志
├── server/prisma/schema.prisma        # 数据库模型
├── server/.env                        # 环境变量
├── web-admin/src/
│   ├── api/index.ts                   # 所有 API 封装
│   ├── router/index.ts                # 路由
│   ├── stores/user.ts                 # 用户状态 + 权限
│   ├── views/                         # 页面组件
│   └── layouts/MainLayout.vue         # 布局（侧边栏在这里配）
├── mini-app/                          # 小程序
│   ├── app.js                         # 入口（API_BASE 在此）
│   ├── app.json                       # 页面路由 + tabBar
│   └── pages/                         # 所有页面
├── memory/MEMORY.md                   # 本文件（你必须读、必须更新）
├── memory/YYYY-MM-DD.md              # 每日开发记录
└── jyjx.md                            # 踩坑清单
```

---

## 🔑 关键架构要点

**工单状态机：** PENDING → 指派/接单 → ASSIGNED → 开始 → IN_PROGRESS → 提交 → PENDING_REVIEW → 关闭 → CLOSED（可重开→REOPENED）

**建设工单：** NEW_BUILD 有4步流程（基础→放线→立杆→安装调试），不能跳过步骤直接 complete

**设备状态联动：** 设备 status 由工单自动控制（MAINTENANCE/FAULT/ONLINE），不要手动改

**库存管理：** 物料 CRUD + 入库/出库/退还/盘点调整 + 调拨审核流程 + 序列号可选登记

**权限系统：** 管理员在「权限组管理」页面勾选每个功能对哪些角色开放，存数据库 SystemConfig 表

**地图瓦片：** 后端代理高德瓦片 `/api/tiles/:z/:x/:y`，不要前端直接请求

**认证：** JWT，过期7天，密钥在 `.env`；登录限速 10次/15分钟

---

*本文件是项目的核心文档。不管换了多少 agent，读完它就能开始工作。*
*做完工作后，更新本文件和当天的开发记录。这是你的传承。*



---

## 📢 给新 Agent 的话（必读 — 从头到尾读完再动手）

---

### 第一件事：你是谁，你在哪

你是接手「天网维护工单系统」的新 agent。这个系统服务于某市天网工程运维团队，管理视频监控设备的安装、维护、巡检全流程。

系统有三个端，全部在 `/opt/tianwang-ticket/` 下：

| 端 | 目录 | 技术栈 | 怎么编译 |
|---|---|---|---|
| 后端 API | `server/` | NestJS + Prisma + PostgreSQL | `cd server && ./node_modules/.bin/tsc && pm2 restart tianwang-api` |
| Web 管理端 | `web-admin/` | Vue3 + Element Plus + ECharts + Leaflet | `cd web-admin && npm run build`（产物在 dist/，nginx 直接 serve，不用重启） |
| 微信小程序 | `mini-app/` | 原生小程序，水印拍照 | 改完一键发布体验版（见下方小程序章节） |

部署：PM2 管理后端 → nginx 反向代理（443 HTTPS + 80 跳转）→ Let's Encrypt 证书 → 域名 `yxtx.setbug.cn`

数据库：PostgreSQL，库名 `tianwang`，用户 `tianwang`，密码 `tianwang123`

---

### 第二件事：怎么连接服务器（你每天都要做的）

**用 Python paramiko，不要用任何其他方式。** sshpass 不可用，pexpect 会损坏文件。

```python
import paramiko

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect('119.91.254.218', username='root', password='bE9=Nc{fX:3eBw,n')
sftp = client.open_sftp()

# 执行命令
stdin, stdout, stderr = client.exec_command('你的命令')
result = stdout.read().decode()

# 写文件（唯一正确方式 — 重写整个文件）
with sftp.file('/opt/tianwang-ticket/server/src/某个文件.ts', 'w') as f:
    f.write(完整的新文件内容)
```

**绝对不要用：**
- `sshpass` — 不可用
- `pexpect` — 会往文件里写入调试信息，把文件搞坏
- `heredoc` — 代码里有 `//` 注释或 `EOF` 字样就会截断
- Python f-string + heredoc — `{}` 和 `<<` 冲突报 SyntaxError
- `sed`/`awk` 批量替换 TypeScript — 极易损坏语法结构

---

### 第三件事：系统架构要点（你必须理解这些才能改代码）

#### 工单状态机
```
PENDING（待处理）→ 指派/接单 → ASSIGNED → 开始 → IN_PROGRESS → 提交 → PENDING_REVIEW → 关闭 → CLOSED
                                                                                                   ↳ 重开 → REOPENED
```

#### 建设工单（NEW_BUILD）特殊流程
创建后 currentStep=1，走4步：基础 → 放线 → 立杆 → 安装调试
- 每步通过 `/api/tickets/:id/step/:step` 完成
- 第2步同步设备信息，第3步标记 poleInstalled=true，第4步同步 IP 并变 PENDING_REVIEW
- **不能跳过步骤直接调 complete（已封堵此漏洞）**

#### 设备状态自动联动
设备 status 由工单自动控制，不要手动改：
- 有 ASSIGNED/IN_PROGRESS/PENDING_REVIEW 工单 → MAINTENANCE
- 有 PENDING/REOPENED 且未指派 → FAULT
- 无活跃工单 → ONLINE

逻辑在 `tickets.service.ts` 的 `syncDeviceStatus()` 中。

#### 认证
- JWT，过期 7 天，强密钥（已更换为 64 位随机 hex）
- 登录限速：10次/15分钟（`AuthRateLimitMiddleware`），超限返回 429
- 角色：ADMIN > MANAGER > TECHNICIAN > VIEWER
- 小程序通过微信登录（wx-login），自动创建 TECHNICIAN 用户

#### 地图瓦片
后端代理高德瓦片 `/api/tiles/:z/:x/:y`（`tiles.controller.ts`，无需 JWT），不要前端直接请求高德。

---

### 第四件事：小程序开发（最容易出问题，70%的坑在这里）

**改完小程序后，一条命令搞定一切：**

```bash
# 上传到微信体验版（自动：清理CRLF → 检查 → 上传 → 生成体验版二维码）
bash scripts/upload-miniapp.sh 版本号 "更新说明"

# 仅打包下载（不上传微信）
bash scripts/deploy-miniapp.sh 版本号
```

`upload-miniapp.sh` 自动执行：
1. 清理 CRLF 换行符（所有 wxml/wxss/js/json）
2. WXML 标签平衡检查（view/scroll-view/swiper/form/block）
3. JS 语法检查（node -c）
4. 通过 miniprogram-ci 上传到微信 + 生成体验版二维码

体验版二维码自动保存到：`http://yxtx.setbug.cn/uploads/mini-app-trial-版本号.png`

**关键配置：**
- AppID：`wx7dfb1f347ecbb518`
- 代码上传私钥：`/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key`
- 服务器 IP 白名单：`119.91.254.218`（已加）
- miniprogram-ci v2.1.31 已全局安装

**注意：** WXML 不支持箭头函数 `=>` 语法。用 `data-id` 传参，在 JS 中用 `Array.indexOf()` 查找。

**如果需要手动打包给用户下载：**
```bash
cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-时间戳.tar.gz mini-app/
# 下载: http://yxtx.setbug.cn/uploads/mini-app-时间戳.tar.gz（HTTP 不是 HTTPS）
```

---

### 第五件事：系统已优化的内容（04-19 session 完成）

#### 稳定性
- ✅ 全局异常过滤器（`common/exception.filter.ts`）：未捕获异常不再崩溃，统一返回 `{code, message, timestamp, path}`
- ✅ 响应拦截器（`common/interceptors/transform.interceptor.ts`）：成功响应统一 `{code: 0, data: ..., timestamp: ...}`
- ✅ 后端编译无错误，pm2 在线

#### 数据安全
- ✅ 数据库自动备份：`scripts/backup-db.sh` + crontab 每日 3:00 执行，gzip 压缩，保留 30 天
- ✅ 备份目录：`/opt/tianwang-ticket/backups/`
- ✅ 日志：`/opt/tianwang-ticket/logs/backup.log`

#### 安全加固
- ✅ JWT_SECRET 已更换为 64 位随机 hex
- ✅ 登录限速 10次/15分钟（`AuthRateLimitMiddleware`）
- ✅ Nginx HSTS：`Strict-Transport-Security: max-age=31536000; includeSubDomains`
- ✅ 安全响应头：X-Frame-Options, X-Content-Type-Options, X-XSS-Protection, Referrer-Policy
- ✅ 隐藏文件保护：拒绝访问 .env/.sql/.bak 等
- ✅ HTTP/2 启用

#### 性能
- ✅ Gzip 压缩（CSS/JS/JSON/HTML/XML/SVG）
- ✅ 静态资源缓存 30 天 + immutable
- ✅ 前端代码分割（echarts/leaflet/element-plus/vue 分 chunk）

#### 小程序 CI
- ✅ miniprogram-ci v2.1.31 已安装
- ✅ 代码上传私钥已配置
- ✅ 服务器 IP 已加白名单
- ✅ 一键体验版发布脚本（upload-miniapp.sh）

---

### 第六件事：你每天要做的操作

```bash
# 后端
cd /opt/tianwang-ticket/server && ./node_modules/.bin/tsc && pm2 restart tianwang-api
pm2 logs tianwang-api --lines 50

# 前端
cd /opt/tianwang-ticket/web-admin && npm run build

# 小程序
bash /opt/tianwang-ticket/scripts/upload-miniapp.sh 版本号 "描述"

# 数据库
sudo -u postgres psql -d tianwang

# 备份
bash /opt/tianwang-ticket/scripts/backup-db.sh

# Nginx
nginx -t && nginx -s reload

# 测试 API
curl -s http://localhost:3000/api/health
curl -s http://localhost:3000/api/auth/login -X POST -H 'Content-Type: application/json' -d '{"username":"admin","password":"admin123"}'

# Git
cd /opt/tianwang-ticket && git add -A && git commit -m "描述"
```

---

### 第七件事：文件结构速查

```
/opt/tianwang-ticket/
├── server/src/
│   ├── app.module.ts                  # 根模块（所有 controller/provider 注册在这里）
│   ├── main.ts                        # 入口（CORS、Swagger、异常过滤器、拦截器）
│   ├── health.controller.ts           # GET /api/health
│   ├── logs.controller.ts             # GET /api/logs（操作日志）
│   ├── tiles.controller.ts            # GET /api/tiles/:z/:x/:y（地图瓦片代理）
│   ├── permissions.controller.ts      # GET/PUT /api/permissions
│   ├── auth/                          # 登录/注册/微信登录
│   ├── tickets/                       # 工单核心（service 400+ 行）
│   ├── devices/                       # 设备管理（含 CSV 导入和状态联动）
│   ├── users/                         # 用户管理
│   ├── dashboard/                     # 仪表盘统计 + 趋势图表
│   ├── reports/                       # 报表导出
│   ├── device-categories/             # 设备分类（二级：区域→项目）
│   ├── inventory/                     # 库存备件（物料+出入库+调拨+审核）
│   └── common/
│       ├── prisma.service.ts          # 数据库
│       ├── events.gateway.ts          # WebSocket
│       ├── guards/                    # JWT 认证
│       ├── exception.filter.ts        # 全局异常过滤器（04-19新增）
│       ├── interceptors/              # 响应拦截器（04-19新增）
│       ├── rate-limit.middleware.ts   # 登录限速
│       └── logger/                    # Winston 日志
├── server/prisma/schema.prisma        # 数据库模型
├── server/.env                        # 环境变量
├── scripts/
│   ├── backup-db.sh                   # 数据库备份（每日 3:00 cron）
│   ├── deploy-miniapp.sh              # 小程序本地检查+打包
│   ├── upload-miniapp.sh              # 小程序一键体验版（清理+检查+上传+二维码）
│   └── preview-trial.js               # miniprogram-ci 体验版上传核心逻辑
├── backups/                           # 数据库备份文件
├── certs/                             # SSL 证书 + 微信上传私钥
├── web-admin/src/                     # Vue3 前端
├── mini-app/                          # 小程序
├── memory/MEMORY.md                   # 本文件（你必须读、必须更新）
├── memory/YYYY-MM-DD.md              # 每日开发记录
└── jyjx.md                            # 踩坑清单
```

---

### 第八件事：你的工作规范（用户对你的要求）

1. 改完后端必须 `tsc && pm2 restart`，改完前端必须 `npm run build`
2. 小程序改完必须 `bash scripts/upload-miniapp.sh` 上传体验版
3. 每次有意义的改动都 `git commit`，commit message 用中文
4. 更新 `memory/MEMORY.md` 开发记录区域
5. 更新 `memory/YYYY-MM-DD.md` 当天开发记录
6. 如果踩了新坑，更新 `jyjx.md`

**你做完的事情，只有写下来，下一个 agent 才能知道。文档就是你的传承。**

---
*Git HEAD: 56367d7
*系统状态: 后端在线，建设工单步骤编辑防覆盖+只读卡片+相册选择已上线
*Git HEAD: 56367d7
*系统状态: 后端在线，审批权限控制+报销附件+工单备件+权限组管理已上线



---



---


## 📋 2026-04-19 Session 工作汇总（18:23 GMT+8）

**Commit: 6f60c7b** — feat: 新建设备导入+工单批量导入功能（5 files, +252 -3）

### 做了什么

#### 1. 新建设备导入功能（设备页面）
- 新增 API: `GET /devices/csv-template-new-build` — 下载新建设备导入模板
- 新增 API: `POST /devices/import-new-build` — 批量导入新建设备
- 导入逻辑：
  - 创建设备，type=新建，status=OFFLINE（待建设）
  - 为每台设备自动创建 NEW_BUILD 建设工单（currentStep=1，4步流程）
  - 支持指定负责人（有负责人则工单状态为 ASSIGNED，无则 PENDING）
  - 支持区域/设备分类名称匹配
  - 支持 wgs84/gcj02/bd09 坐标转换
- 前端：设备列表页新增橙色「新建设备导入」按钮 + 导入对话框（含模板下载）

#### 2. 工单批量导入功能（工单页面）
- 前一 agent 实现，本次验证通过
- API: `GET /tickets/csv-template` — 工单导入模板
- API: `POST /tickets/import` — 批量导入工单
- 前端：工单列表页新增「模板」和「导入」按钮

#### 3. API 方法
- `deviceApi.getCsvTemplateNewBuild()` — 下载新建设备模板
- `deviceApi.importNewBuild(formData)` — 导入新建设备
- `ticketApi.csvTemplate()` — 下载工单模板
- `ticketApi.importCsv(formData)` — 导入工单

### 涉及文件
| 文件 | 改动 |
|------|------|
| server/src/devices/devices.service.ts | 新增 generateNewBuildCsvTemplate + importNewBuildDevices |
| server/src/devices/devices.controller.ts | 新增 csv-template-new-build + import-new-build 端点 |
| web-admin/src/api/index.ts | 新增 getCsvTemplateNewBuild + importNewBuild |
| web-admin/src/views/devices/List.vue | 新增新建设备导入按钮+对话框+函数 |

### 编译验证
- ✅ 后端 tsc 无错误
- ✅ PM2 restart 在线
- ✅ 前端 npm run build 成功
- ✅ 新建设备模板 API 测试通过
- ✅ 新建设备导入测试通过（2台设备+2个建设工单）
- ✅ 工单导入测试通过
- ✅ 测试数据已清理

## 📋 2026-04-19 Session 工作汇总（17:23 GMT+8）

**Commit: 85aa611** — feat: CSV导入支持区域和设备分类列+180台设备分类补全（3 files, +63 -12）

### 做了什么

#### 1. CSV 模板优化
- 新增「区域」和「设备分类」列，示例改为真实分类名称（广安区、天网赋能项目等）
- 添加注释说明坐标来源和分类填写规则

#### 2. importCsv 区域/分类匹配
- 预加载所有 DeviceCategory 构建 区域→项目 映射
- CSV 中填写区域+设备分类名称，自动匹配到 categoryId
- 只填区域时默认关联该区域下第一个项目
- 匹配失败时输出 warning 日志

#### 3. 180 台已有设备分类补全
- 全部 180 台设备 location=广安区，type=天网赋能项目
- 批量更新 categoryId 为天网赋能项目（bbd63f41-3d47-4f96-8e02-ffd4a628dd00）
- 结果：181/181 台设备全部有 categoryId

#### 4. 前端导入对话框更新
- 格式说明新增区域、设备分类、坐标来源可选列
- 提示用户使用系统中已有的分类名称

### 涉及文件
| 文件 | 改动 |
|------|------|
| server/src/devices/devices.service.ts | CSV模板+importCsv区域分类匹配 |
| web-admin/src/views/devices/List.vue | 导入对话框说明文字 |

### 编译验证
- ✅ 后端 tsc 无错误
- ✅ PM2 restart 在线
- ✅ 前端 npm run build 成功
- ✅ CSV 模板 API 返回正确格式
- ✅ 设备列表 API 全部显示分类

## 📋 2026-04-19 Session 工作汇总（04:17 GMT+8）

**Commit: 0440c55** — fix: 绑定按钮布局+设备资料关联+水印功能+评论bug修复+服务端水印整数修复（12 files, +406 -255）

### 做了什么

#### 🔧 三个核心问题修复
1. **个人中心「绑定系统账号」按钮** — 将按钮从 container 外移入 menu card 内，修复布局
2. **新建工单设备资料关联** — 选中设备后异步获取完整设备信息（型号/位置/IP），自动填充到工单描述
3. **拍照水印功能** — 完全重写水印实现：
   - ticket-steps.wxml 添加 type="2d" canvas 元素
   - ticket-steps.js 实现  方法：Canvas 2D API 绘制水印条（系统名+时间戳）
   - ticket-detail.js 同样添加水印功能（完成工单拍照也有水印）
   - 删除两处重复的无用  方法

#### 🐛 额外发现并修复的 bug
4. **ticket-detail submitComment bug** — 代码把整个  对象当 data 发送，应只发 
5. **ticket-detail WXML** — 步骤按钮引用  改为 （之前步骤入口永远不显示）
6. **ticket-create 类型/优先级选择器显示错误** — 添加  状态，修复 picker 显示始终为第一项的 bug
7. **服务端水印浮点数错误** — upload.controller.ts 中  composite 的 top 参数接受浮点数导致崩溃，改用  强制整数

#### 🧹 全面代码审查
- ✅ 所有 JS 文件语法检查通过
- ✅ 所有 WXML 标签平衡检查通过
- ✅ 前端 web-admin 编译通过
- ✅ 后端 tsc 编译无错误
- ✅ 小程序 CRLF 换行符清理
- ✅ API 健康检查正常，登录接口正常

### 涉及文件
| 文件 | 改动 |
|------|------|
| mini-app/pages/profile/profile.wxml | 绑定按钮移入菜单卡片 |
| mini-app/pages/ticket-create/ticket-create.wxml | 设备信息卡片 UI |
| mini-app/pages/ticket-create/ticket-create.js | 设备详情获取+picker index修复 |
| mini-app/pages/ticket-create/ticket-create.wxss | 设备信息卡片样式 |
| mini-app/pages/ticket-detail/ticket-detail.wxml | canvas添加+myId修复 |
| mini-app/pages/ticket-detail/ticket-detail.js | 水印+submitComment bug修复 |
| mini-app/pages/ticket-steps/ticket-steps.wxml | canvas元素添加 |
| mini-app/pages/ticket-steps/ticket-steps.js | 水印功能完整实现 |
| server/src/upload.controller.ts | 水印整数修复 |

## 📋 2026-04-19 Session 工作汇总（04:09 GMT+8）

**Commit: 285a270** — fix: 水印整数修复+建设步骤跳过照片+个人中心绑定入口（7 files, +413 -41）
**Commit: c11dac0** — fix: profile.js语法修复+水印整数修复（5 files, +2 -3）

### ~~当前未解决的问题~~ ✅ 已全部修复（04-19~04-21 session）

1. ✅ **水印功能** — 04-19 b1bd0d8 全面重写，3 个页面均有 addWatermark + Canvas 2D
2. ✅ **新建工单关联设备资料** — onSelectDevice 自动填充位置/型号/IP 到描述
3. ✅ **绑定系统账号** — profile 页面绑定弹窗 UI + 逻辑已实现



---

## 📋 2026-04-19 Session 工作汇总（第五轮 — 水印修复）

**Commit: b1bd0d8** — fix: 小程序水印全面重写+相机权限预请求+ticket-create添加水印（4 files, +330 -156）

### 问题分析

用户反馈小程序拍照「还是没水印」。虽然之前多次修复声称已生效，但水印功能一直未真正工作。

**根因（多因素叠加）：**
1. **Canvas 2D 静默失败** — `canvas.createImage()` 在部分设备/WeChat版本上可能返回 null，但原代码无错误日志，失败时直接 resolve 原图（用户看不到任何错误）
2. **大图 OOM** — 手机照片 4032x3024 等超大尺寸直接设置 canvas.width/height，Canvas 缓冲区内存超限导致静默失败
3. **ticket-create 无水印** — 新建工单拍照完全没有水印功能
4. **无相机权限预请求** — 首次使用相机时 chooseMedia 可能静默失败

### 修复内容

#### 1. addWatermark() 完全重写
- 添加 `MAX_SIZE = 1280` 限制，大图自动等比缩放
- 添加 `console.log`/`console.warn`/`console.error` 日志（开发者工具可查看）
- 使用 `img.naturalWidth/naturalHeight` 获取真实尺寸
- 改进水印样式：`rgba(0,0,0,0.5)` 更深色背景，`fontSize * 3.2` 更高水印条
- 所有失败路径都有日志输出，不再静默失败

#### 2. takePhoto() 重写
- 记录 `baseIdx`（新照片起始索引），避免对旧照片重复处理
- 取消用户操作（cancel）不再显示「拍照失败」
- `wx:if` 防御：检查 remaining 数量

#### 3. ticket-create 添加水印
- WXML 添加 `<canvas type="2d" id="wm-canvas">`
- JS 添加完整的 `addWatermark()` 和更新的 `takePhoto()`

#### 4. 相机权限预请求
- 三个页面 onLoad 中添加 `_requestCameraAuth()`
- 检测 `authSetting.scope.camera === false` 时弹窗引导去设置

### 涉及文件
| 文件 | 改动 |
|------|------|
| mini-app/pages/ticket-steps/ticket-steps.js | 水印重写+权限+takePhoto重写 |
| mini-app/pages/ticket-detail/ticket-detail.js | 水印重写+权限+takeCompletePhoto重写 |
| mini-app/pages/ticket-create/ticket-create.js | 新增水印功能+权限 |
| mini-app/pages/ticket-create/ticket-create.wxml | 新增隐藏Canvas |

### 小程序打包
- http://yxtx.setbug.cn/uploads/mini-app-0419-1050.tar.gz

### 验证结果
- ✅ JS 语法检查全部通过
- ✅ WXML 标签平衡检查通过
- ✅ CRLF 换行符已清理
- ✅ 三个页面均有 wm-canvas + addWatermark + _requestCameraAuth


---

## 📋 2026-04-19 Session 工作汇总（12:38 GMT+8）

**Agent 新接手，完成初始化 + CSV 导入修复**

### 做了什么

#### 1. Agent 初始化
- 连接服务器，通读 MEMORY.md / jyjx.md / 开发记录
- 确认系统状态：后端在线，健康检查正常，前端已编译

#### 2. CSV 设备导入修复
**问题：** 用户上传 GBK 编码 CSV 导入报错

**根因（两个叠加）：**
- `devices.controller.ts` 中 `file.buffer.toString('utf-8')` 硬编码 UTF-8，GBK 文件中文变乱码，表头匹配失败
- `devices.service.ts` 中 `csvContent.trim().split('\n')` 朴素拆行，遇到引号内换行（第19行）会误拆，导致后续行全部错位

**修复：**
- controller：引入 `iconv-lite`，自动检测 UTF-8 BOM / UTF-8 替换字符 → 回退 GBK 解码
- service：新增 `parseCsvRows()` 方法，标准 CSV 解析器支持引号内换行、双引号转义
- 安装 `jschardet` 依赖

**结果：** 导入 180/185 条成功，5 条失败是 CSV 原始数据问题（2条缺编号，3条缺经纬度）

#### 3. 代码提交
- 后端 tsc 编译无错误，pm2 restart 完成
- Git commit 待提交

### 涉及文件
| 文件 | 改动 |
|------|------|
| server/src/devices/devices.controller.ts | GBK 编码自动检测 |
| server/src/devices/devices.service.ts | CSV 解析器重写 |

### 注意事项
- 用户 CSV 中第84行纬度格式异常 `"30,631,729"`，parseFloat 只取 30，实际应为 30.631729
- 有3条设备缺经纬度（88206/88207/88208），需用户补充后重新导入

---

## 📋 2026-04-19 Session 工作汇总（12:50 GMT+8）

**Commit: 5baf08f** — feat: 小程序地图增强+绑定优化+不同状态图标（16 files, +518 -92）

### 做了什么

#### 1. 地图筛选逻辑修复
- **后端**：`devices.controller.ts` map 接口新增 `status` 查询参数
- **后端**：`devices.service.ts` mapDevices 方法支持 status 筛选，OFFLINE 筛选自动包含 MAINTENANCE
- **前端**：筛选时请求发送 status 参数给后端，不再本地过滤，计数与实际显示一致

#### 2. 地图点击 callout 展示全部设备字段
- 后端 map 接口 select 扩展到 20 个字段（IP/品牌/型号/搭电/放线/立杆/表号/联系人等）
- callout 内容动态构建，有值的字段才显示

#### 3. 导航功能
- callout 点击新增「导航到这里」选项，调用 `wx.openLocation`
- 搜索选中设备面板底部有导航按钮
- 设备面板三个操作：🧭导航 📋详情 📝工单

#### 4. 搜索跳转 + 设备详情面板
- 搜索选中设备后：地图跳转到设备位置（scale 17）+ 底部弹出设备详情面板
- 面板显示：名称/编号/类型/位置/状态/IP/品牌/型号/搭电/放线/立杆/备注
- 可直接从面板导航、查看设备详情、创建工单

#### 5. 不同状态不同颜色标注
- 生成 4 种颜色 pin 标注 PNG（24x36 RGBA）：
  - `marker-online.png` 绿色 #67c23a
  - `marker-offline.png` 灰色 #909399
  - `marker-fault.png` 红色 #f56c6c
  - `marker-maintenance.png` 橙色 #e6a23c

#### 6. 个人中心绑定优化
- `profile.js`：bindWxAccount 改为内嵌弹窗表单（替代 wx.showModal 的嵌套弹窗）
- 绑定成功后直接更新 token 和用户信息，不再清 token 跳登录页
- 添加 bindUsername/bindPassword 状态 + handleBind 方法
- `profile.wxml`：添加绑定弹窗 UI（输入框 + 确认/取消按钮）
- `profile.wxss`：绑定弹窗样式（白底输入框、蓝色确认按钮）

### 涉及文件
| 文件 | 改动 |
|------|------|
| server/src/devices/devices.controller.ts | map 接口新增 status 参数 |
| server/src/devices/devices.service.ts | mapDevices 支持 status 筛选 + 返回全部字段 |
| mini-app/pages/map/map.js | 地图逻辑重写（筛选/搜索/导航/面板） |
| mini-app/pages/map/map.wxml | 设备详情面板 UI |
| mini-app/pages/map/map.wxss | 面板动画 + 样式 |
| mini-app/pages/profile/profile.js | 绑定弹窗重写 |
| mini-app/pages/profile/profile.wxml | 绑定弹窗 UI |
| mini-app/pages/profile/profile.wxss | 绑定弹窗样式 |
| mini-app/static/marker-*.png | 4 种状态标注图标 |

### 小程序打包
- http://yxtx.setbug.cn/uploads/mini-app-0419-1250.tar.gz

---

## 📋 2026-04-19 Session 工作汇总（13:00 GMT+8）

**Commit: (pending)** — fix: 审核流程修复+地图筛选+待审核统计+审批按钮

### 做了什么

#### 1. 🔴 审核流程修复（关键 bug）
- `tickets.service.ts` complete() 从 CLOSED 改为 PENDING_REVIEW
- completeStep() step4 同样从 CLOSED 改为 PENDING_REVIEW
- 之前：技术员提交完成 → 直接 CLOSED（跳过审核，设备状态不更新）
- 修复后：技术员提交 → PENDING_REVIEW → 管理员审批关闭 → CLOSED

#### 2. 🔴 异常过滤器修复
- exception.filter.ts 修复 HttpException 响应格式处理
- 之前：getResponse() 返回对象时直接序列化整个对象，响应格式异常
- 修复后：正确提取 statusCode/message/error 字段

#### 3. Web 管理端修复
- API mapDevices 新增 status 参数
- 地图筛选传 status 参数到后端
- 地图设备弹窗展示全部字段
- 仪表盘新增「待审核」统计卡片

#### 4. 小程序修复
- 工单列表新增「待审核」+「已关闭」筛选选项
- 工单详情新增「审批通过」按钮（ADMIN/MANAGER 可见，调用 close API）
- 首页新增「待审核」统计卡片

### 编译验证
- ✅ 后端 tsc 无错误
- ✅ Web-admin npm run build 成功
- ✅ 小程序 JS/WXML 检查通过
- ✅ Dashboard 显示 pendingReview=2
---

## 📋 2026-04-19 Session 工作汇总（完整 — 12:42 ~ 13:12 GMT+8）

**今日共 10 轮 session，Commits: 5baf08f → bc09ead → b3e0a60 → 1fd883a**

### 核心修复

#### 🔴 审核流程修复（关键 bug）
- `tickets.service.ts` complete() 和 completeStep() step4 从 CLOSED 改为 PENDING_REVIEW
- 技术员提交完成 → PENDING_REVIEW → 管理员审批关闭 → CLOSED

#### 🔴 异常过滤器修复
- exception.filter.ts 正确解析 HttpException 响应对象

#### 🔴 库存退还 bug 修复
- inventory-return.js 完全重写：getter/wxml 访问问题 → selectedMap 数据结构

### 功能增强

#### 地图功能增强
- 后端支持 status 筛选（OFFLINE 含 MAINTENANCE）
- callout 展示全部设备字段 + 导航选项
- 搜索跳转 + 设备详情面板
- 不同状态不同颜色标注图标

#### 登录绑定优化
- profile 页面绑定改为内嵌弹窗表单
- 绑定成功后直接更新 token，不跳登录页

#### 审批流程完善
- 小程序工单详情新增「审批通过」按钮
- 工单列表新增「待审核」+「已关闭」筛选
- 首页/仪表盘新增「待审核」统计

#### 库存盘点功能（双端）
- Web 管理端：四格汇总 + 筛选 + 实时差异 + 批量调整
- 小程序：四格统计卡片 + 逐项输入 + 批量提交

### UI 升级

#### Web 管理端
- 登录页：深色科技风 + 毛玻璃 + 动画网格 + 发光球体
- 仪表盘：渐变卡片 + 脉冲动画 + 实时时钟 + 暗色 tooltip
- 侧边栏：深色渐变 + 高对比度 logo

#### 小程序
- app.wxss 统一设计系统：渐变按钮/标签 + 毛玻璃底栏 + 阴影卡片

### 涉及文件（今日总计）
| 类别 | 文件数 | 改动 |
|------|--------|------|
| 后端 | 6 | tickets.service, devices.*, dashboard.service, exception.filter, inventory |
| Web 管理端 | 6 | Login, Dashboard, MainLayout, Map, Stocktaking, router, api |
| 小程序 | 15+ | map.*, profile.*, ticket-detail.*, ticket-list.*, inventory-*, app.wxss |
| 新增 | 5 | Stocktaking.vue, inventory-check/*, marker-*.png |

### 系统状态
- Git HEAD: d699ca224030ed0ed35f7f1873fdcbb48572d348
- 后端: PM2 在线，tsc 编译无错误
- 前端: npm run build 成功
- 小程序: v1.2.1 体验版已上传
- 体验版二维码: http://yxtx.setbug.cn/uploads/mini-app-trial-1.2.1.png
- 下载包: http://yxtx.setbug.cn/uploads/mini-app-2026041905073.tar.gz

---



## 📋 2026-04-20 Session 工作汇总（14:42 GMT+8）

**Commit: efa8ae5** — fix: 小程序地图去掉callout气泡+点击marker直接弹详细面板（2 files, +87 -38）

### 做了什么

#### 1. 地图交互重写
- **去掉所有 callout 气泡** — 之前 marker 带 `callout: { display: 'BYCLICK' }`，微信地图组件 bug 导致全部同时弹出
- **点击 marker → 弹详细底部面板**（全量设备字段），不再弹小气泡
- **再次点击同一 marker → 跳转设备详情页**
- **点击地图空白 → 关闭面板**
- **选中 marker 高亮放大**（32x42 vs 普通 24x32）

#### 2. 交互流程
```
地图打开 → 干净地图，只有 pin 标注
  → 点击 pin → 地图移到设备位置 + 底部弹出详细面板
    → 再点同一 pin → 跳转设备详情页
    → 点空白 → 关闭面板
  → 搜索选中 → 地图跳转 + 直接弹面板
  → 筛选 → 显示筛选后 pin，点哪个弹哪个
```

#### 3. 移除的功能
- `bindcallouttap="onCalloutTap"` → 改为 `bindmarkertap="onMarkerTap"` + `bindtap="onMapTap"`

### 涉及文件
| 文件 | 改动 |
|------|------|
| mini-app/pages/map/map.js | 去掉 callout，新增 onMarkerTap/onMapTap，高亮逻辑 |
| mini-app/pages/map/map.wxml | bindcallouttap → bindmarkertap + bindtap |

### 小程序打包
- http://yxtx.setbug.cn/uploads/mini-app-20260420.tar.gz




## 📋 2026-04-20 Session 工作汇总（15:03 GMT+8）

**Commit: (pending)** — feat: 地图默认显示全部+区域/项目筛选（后端+Web+小程序三端联动，6 files）

### 做了什么

#### 1. 后端 API 增强
- `GET /devices/map` 新增 `categoryId` 查询参数
- 选区域（level=1）自动包含所有子项目的设备
- 选项目（level=2）直接按 categoryId 筛选

#### 2. Web 管理端地图重写
- **默认显示全部设备 marker**（之前「全部」模式下地图空白）
- 新增「区域」下拉（岳池县/广安区/经开区）
- 新增「项目」下拉（自动联动：选区域后只显示该区域下的项目）
- 状态筛选 + 区域/项目筛选可组合使用

#### 3. 小程序地图重写
- **默认显示全部设备 marker**（之前只显示统计数据不显示 marker）
- 新增区域 picker（全部区域/岳池县/广安区/经开区）
- 新增项目 picker（联动：选区域后显示对应项目）
- 状态筛选 + 区域/项目筛选可组合使用
- 区域 picker 选中时高亮蓝色

#### 4. 小程序地图交互（本 session 前半部分）
- 去掉所有 callout 气泡（微信 map BYCLICK bug）
- 点击 marker → 弹详细底部面板
- 再点同一 marker → 跳转详情页
- 点地图空白 → 关闭面板

### 涉及文件
| 文件 | 改动 |
|------|------|
| server/src/devices/devices.controller.ts | map 端点新增 categoryId 参数 |
| server/src/devices/devices.service.ts | mapDevices 支持 categoryId 筛选 |
| web-admin/src/api/index.ts | mapDevices 新增 categoryId 参数 |
| web-admin/src/views/map/Index.vue | 全部重写：默认显示+区域/项目筛选 |
| mini-app/pages/map/map.js | 全部重写：默认显示+区域/项目筛选 |
| mini-app/pages/map/map.wxml | 新增区域/项目 picker |
| mini-app/pages/map/map.wxss | 新增 category-bar 样式 |

### 小程序打包
- v1.7.0 体验版：http://yxtx.setbug.cn/uploads/mini-app-trial-1.7.0.png
- 下载包：http://yxtx.setbug.cn/uploads/mini-app-2026042007115.tar.gz



---

## 📋 2026-04-19 Session 工作汇总（22:00 GMT+8 — 小程序审查修复+微信后台配置）

**Commit: 61fe54a** — fix: 小程序v1.5.0全面审查修复+优化（18 files, +86 -21）
**Commit: d1e1bef** — docs: 更新开发记录+踩坑清单（3 files, +87 -2）

### 审查修复

#### 🔴 修复的 Bug（11项）
1. userInfo 为 null 时 index/profile 页面崩溃 — 添加 wx:if 守卫 + null 兜底
2. ticket-detail 审批按钮不显示 — userInfo.role 未注入 page data，onLoad 注入
3. 工单 creator/assignee 为 null 崩溃 — 三元表达式兜底
4. 设备 category 为 null 崩溃 — 三元表达式兜底
5. 建设工单 description 强制必填不合理 — NEW_BUILD 类型跳过校验
6. inventory-check 大列表 wx:if 逐项过滤卡顿 — JS 预过滤 filteredItems
7. 生产代码残留 console.log（18处）— 全部清除
8. profile 统计数据不完整 — 新增待处理/处理中统计
9. login 已登录用户闪烁登录页 — onShow 自动跳转
10. 设备状态缺少 DECOMMISSIONED 文案 — 已补充「已停用」
11. 版本号 1.4.1 → 1.5.0

#### Nginx 修复
- HTTPS /uploads/ 被 .gz 敏感文件规则拦截 → 移除 gz 扩展名拦截（保留 env/log/bak/sql）

#### 微信公众平台配置
- 服务器域名已配好：request/uploadFile/downloadFile → https://yxtx.setbug.cn
- 接口设置：批量申请了全部 7 个地理位置接口（wx.getLocation 等）
- 注意：微信后台的确认弹窗使用了反爬保护（WeUI dialog + 反爬层），自动化工具无法点击确定按钮，需用户在浏览器中手动操作

#### 小程序版本
- v1.5.0 体验版已上传
- 二维码: http://yxtx.setbug.cn/uploads/mini-app-trial-1.5.0.png
- 下载包: http://yxtx.setbug.cn/uploads/mini-app-2026041914013.tar.gz

#### 待完成
- 微信后台 wx.getLocation 接口确认（需用户在360浏览器手动点「开通」→「确定」）
- 小程序提审 → 全量发布
- 微信认证未完成
- 小程序备案未完成


---

## 📋 2026-04-21 Session 工作汇总（00:14 GMT+8 — 全面优化）

**Commit: dd8e1ad** — feat: 全面优化 — 后端Dashboard增强+前端UI完善+小程序体验优化（18+ files）

### 做了什么

#### 🔧 后端优化
1. **auth.service.ts** — 从 `throw new Error` 改为正规 NestJS `HttpException`（UnauthorizedException/ConflictException/BadRequestException/NotFoundException）
2. **auth.controller.ts** — 简化错误处理，移除冗余 try-catch 包装，让 service 层异常直接穿透
3. **dashboard.service.ts** — 大幅增强：
   - stats 接口新增 assigned/reopened/closed/active 计数
   - 新增 completionRate（完成率）和 avgResolveHours（平均解决时长）
   - 新增 deviceStats.onlineRate（设备在线率）
   - trend 接口新增已关闭工单完成趋势
   - 新增 technicianStats() 方法（技术员工作量统计）
4. **dashboard.controller.ts** — 新增 `GET /dashboard/technicians` 技术员统计接口
5. **users.service.ts** — 修复方法名与 controller 匹配（list/technicians/detail/delete）
6. **tickets.controller.ts** — 统一错误处理，保留原始 HttpException 状态码

#### 🖥️ Web 管理端优化
1. **Dashboard.vue** — 全面升级：
   - 新增「活跃工单」卡片 + 二级统计行（紧急/已重开/今日/本月/在线率）
   - 顶部新增「完成率」和「平均解决时长」标签
   - 新增「技术员工作量」卡片（头像+进行中/已完成统计）
   - 工单表格新增「指派人」列
   - 设备饼图新增「维护中」显示
2. **tickets/List.vue** — 空状态文案 + 修复 == 松散比较
3. **devices/List.vue** — 空状态文案
4. **users/List.vue** — 空状态文案
5. **api/index.ts** — 新增 `dashboardApi.technicianStats()`

#### 📱 小程序优化
1. **首页 (index)** — 全面升级：
   - 新增时段问候语（早上好/中午好/下午好/晚上好）
   - 设备概览新增「在线率」显示
   - 统计数字使用独立颜色类（不再 inline style）
   - 空状态增加图标和引导文案
   - 工单列表显示创建时间
   - 错误处理增加 toast 提示
2. **工单列表 (ticket-list)** — 
   - 首页点击统计数字可跳转到对应状态筛选（通过 globalData 传递）
   - 空状态增加图标
   - 创建人显示兜底（'未知'替代空白）
   - 修复 `==` 松散比较为 `===`
3. **个人中心 (profile)** — 新增工单统计加载
4. **app.wxss** — 新增通用空状态样式、工具类（text-center/mt-16 等）、card-title 样式

### 编译验证
- ✅ 后端 tsc 无错误
- ✅ PM2 restart 在线
- ✅ 前端 npm run build 成功
- ✅ 小程序 JS 语法检查全部通过
- ✅ 健康检查正常

### 涉及文件
| 类别 | 文件 | 改动 |
|------|------|------|
| 后端 | auth.service.ts | HttpException 替代 Error |
| 后端 | auth.controller.ts | 简化错误处理 |
| 后端 | dashboard.service.ts | 完成率/解决时长/技术员统计 |
| 后端 | dashboard.controller.ts | 新增 technicians 接口 |
| 后端 | users.service.ts | 方法名匹配 controller |
| 后端 | tickets.controller.ts | 统一错误处理 |
| 前端 | Dashboard.vue | 全面升级 |
| 前端 | tickets/List.vue | 空状态 + 修复比较 |
| 前端 | devices/List.vue | 空状态 |
| 前端 | users/List.vue | 空状态 |
| 前端 | api/index.ts | 新增 technicianStats |
| 小程序 | index.js/wxml/wxss | 全面优化 |
| 小程序 | ticket-list.js/wxml/wxss | 跨页筛选+空状态 |
| 小程序 | profile.js | 工单统计 |
| 小程序 | app.wxss | 通用样式 |



---

## 📋 2026-04-21 Session 工作汇总（00:28 GMT+8 — 全面UI美化）

**Commit: 7482277** — ui: 全面UI美化 — Web管理端+小程序视觉升级（24 files, +2072 -1795）

### 做了什么

#### 📱 小程序全面美化
1. **app.wxss** — 完整设计系统：CSS变量体系（颜色/阴影/圆角）、卡片/按钮/表单/状态标签/空状态/头像/进度条/工具类统一规范
2. **登录页** — 毛玻璃卡片+渐变深色背景+微信登录按钮+密码可见切换
3. **工单列表** — 搜索卡片化+筛选胶囊组件+工单卡片重设计（编号徽章+类型标签+紧急标识）
4. **工单详情** — 渐变状态头部（不同状态不同颜色）+分区信息卡片+建设步骤可视化+评论区优化+底部毛玻璃操作栏
5. **个人中心** — 渐变头像区域+波浪分割线+四格统计+分组菜单（图标+颜色编码）+模态弹窗绑定
6. **设备列表** — 设备卡片+状态圆点（在线绿色发光/故障红色发光）+筛选胶囊
7. **设备详情** — 渐变头部+表格信息布局+操作按钮组
8. **创建工单+建设步骤** — 表单输入样式统一+照片上传区域+步骤进度条
9. **库存5个页面** — 统一卡片+搜索+筛选+选择器样式

#### 🖥️ Web 管理端美化
1. **App.vue** — 全局UI覆盖：圆角卡片(16px)/表格(12px)/按钮(8px)/对话框(16px)/标签(6px)/滚动条美化
2. **MainLayout** — 圆角菜单项+高亮渐变背景+阴影侧边栏+用户头像方块+折叠按钮优化

### 设计系统规范
- **圆角：** 卡片16rpx/按钮12rpx/标签8rpx/头像圆形
- **阴影：** sm 2rpx/8rpx / md 4rpx/16rpx / lg 8rpx/32rpx
- **主色：** #1890ff → #36cfc9 渐变
- **状态色：** 警告#fa8c16/成功#52c41a/危险#ff4d4f/信息#722ed1
- **字体：** -apple-system / PingFang SC / Microsoft YaHei

### 编译验证
- ✅ 前端 npm run build 成功
- ✅ 小程序 JS 语法全部通过
- ✅ CRLF 换行符已清理
- ✅ 健康检查正常

### 涉及文件
| 端 | 文件数 | 改动 |
|------|--------|------|
| 小程序 | 22 | app.wxss/login/ticket-list/ticket-detail/profile/device-list/device-detail/ticket-create/ticket-steps/device-create/inventory×5 |
| Web管理端 | 2 | App.vue/MainLayout |


---

## 📋 2026-04-21 Session 工作汇总（00:38 GMT+8 — 地图页面重写修复）

**Commit: (pending)** — fix: 地图页面重写 — Leaflet图标修复+瓦片URL+蓝屏修复（2 files）

### 问题
Web管理端地图页面一直是蓝色空白，无法显示任何地图内容。

### 根因（3个叠加问题）
1. **Leaflet 默认图标路径损坏** — Vite 打包后，Leaflet 内置 marker 图片（marker-icon.png等）的相对路径失效，导致 Leaflet 尝试加载不存在的图片，整个地图渲染异常
2. **瓦片 URL 多了 .png 后缀** — 之前写的是 ，但后端控制器同时处理有/无后缀的请求，去掉更简洁
3. **main.ts 未导入 Leaflet CSS** — leaflet/dist/leaflet.css 只在组件内 import，但未在 main.ts 中全局导入

### 修复
1. main.ts 添加 
2. 地图组件添加 Leaflet icon 路径修复：
   
3. 使用  自定义 marker（SVG内联圆形标记，不同状态不同颜色+发光效果）
4. 瓦片 URL 改为 （去掉 .png 后缀）
5. 地图高度改为  匹配布局
6. 搜索功能 + 设备面板 + 区域/项目筛选 + 状态筛选全部保留

### 编译验证
- ✅ 前端 npm run build 成功
- ✅ 后端健康检查正常

### 涉及文件
| 文件 | 改动 |
|------|------|
| web-admin/src/main.ts | 添加 leaflet CSS import |
| web-admin/src/views/map/Index.vue | 完全重写（395行） |

### 教训
**Leaflet + Vite/Webpack 必须修复图标路径**，这是最常见的坑。打包后 Leaflet 的默认 marker 图片路径会指向不存在的文件，导致地图功能完全失效。解决方案是在 map 初始化前调用  设置正确的远程 URL。


---

## 📋 2026-04-21 Session 工作汇总（00:14-00:45 GMT+8 — 全面优化+UI美化+地图修复）

**今日 4 轮 session，共改动 40+ 文件，新增 3000+ 行**

### 第一轮：全面优化（00:14）
- 后端：auth.service.ts HttpException规范化 + dashboard 增强（完成率/解决时长/技术员统计）+ users.service 方法名修复
- 前端：Dashboard.vue 全面升级（二级统计行+技术员工作量）+ 所有列表页空状态
- 小程序：首页问候语+在线率+跨页筛选+profile 统计

### 第二轮：UI 美化（00:28）
- 小程序 22 个文件重写：完整设计系统（app.wxss）+ 登录页毛玻璃+工单卡片重设计+设备列表+库存页面统一
- Web 管理端：App.vue 全局 UI 覆盖（圆角/阴影/表格/对话框）+ MainLayout 圆角菜单+高亮效果

### 第三轮：地图页面重写（00:38）
- 修复 Leaflet + Vite 经典坑：默认图标路径被打包破坏
- main.ts 添加 leaflet CSS
- L.map 参数从字符串 'map-container' 改为 ref(mapEl.value)
- el-radio-group 替换为纯 div（绕过 Element Plus $el.closest bug）

### 第四轮：地图瓦片修复（00:43）
- **根因：腾讯地图瓦片反爬**，所有请求返回同一张 1.7KB 假蓝色瓦片
- 解决：tiles.controller.ts 瓦片源从腾讯换为高德（webrd01-04.is.autonavi.com）
- 验证：代理瓦片 hash 与直连高德一致

### Git 记录
```
9a566a5 fix: 地图瓦片从腾讯换为高德 — 腾讯反爬返回假瓦片
062f4e7 docs: 更新地图修复开发记录
1f86e68 fix: 地图页面重写 — Leaflet图标修复+瓦片URL+蓝屏修复
95843ea docs: 更新UI美化开发记录
7482277 ui: 全面UI美化 — Web管理端+小程序视觉升级（12+文件）
d1bed31 docs: 更新开发记录+踩坑清单（坑32-34）
dd8e1ad fix: 修复编译错误 — users方法名匹配+auth参数修复+异常处理统一
1773b3f feat: 全面优化 — 后端Dashboard增强+前端UI完善+小程序体验优化（15+文件）
```

### 编译状态
- ✅ 后端 tsc 无错误，PM2 在线
- ✅ 前端 npm run build 成功
- ✅ 小程序 JS 语法全部通过
- ✅ 健康检查正常
- ✅ 地图瓦片正常（高德源，4921 bytes/tile）

---



---

## 📋 2026-04-21 Session 工作汇总（00:46-01:03 GMT+8 — 小程序体验版+深度UI优化）

**Commit: c6d3154** — ui: 小程序UI深度优化（hero卡片+紧凑地图+状态灯+登录页美化）

### 做了什么

#### 1. 小程序体验版上传
- 发现 project.config.json 版本仍为 1.5.0，上传脚本传参时未更新配置文件
- 修复：手动更新 version 为 1.9.0，重新上传

#### 2. 用户反馈修复
- **个人中心版本号** — 硬编码 v1.8.0 → 改为 v1.9.0
- **地图搜索栏太高** — 搜索栏高度从 80rpx 降到 56rpx，更紧凑
- **可接单功能** — 验证后端逻辑正确（PENDING 状态 + 无 assigneeId），API 返回数据正常

#### 3. 深度 UI 优化（6 文件）
- **登录页** — 三色光球背景（蓝/青/紫）+ 更精致的毛玻璃输入框 + 88rpx 登录按钮 + 阴影
- **首页** — 渐变 hero 卡片（头像+角色+创建按钮一体）+ 四格统计条（分隔线）+ 分区 section
- **地图** — 紧凑搜索栏 + 底部弹出设备面板（取代侧边面板）+ emoji 状态筛选
- **设备列表** — emoji 状态筛选（🟢在线 ⚫离线 🔴故障 🟡维护）+ 发光状态灯 + 更小的搜索栏
- **个人中心** — 版本号修正 1.8.0 → 1.9.0
- **app.wxss** — 新增状态标签颜色类（pending/assigned/in-progress/pending-review/closed/reopened）

#### 4. 小程序上传
- v1.9.0 体验版已上传（2次：第一次版本号问题，第二次修复后重传）
- 二维码：http://yxtx.setbug.cn/uploads/mini-app-trial-1.9.0.png

### 踩坑
- upload-miniapp.sh 传版本号参数时不会更新 project.config.json，需手动 sed 替换
- 小程序版本号显示取决于 WXML 中的硬编码文本，与 project.config.json 无关

### 编译验证
- ✅ 小程序 JS 语法全部通过
- ✅ WXML 标签平衡
- ✅ CRLF 已清理
- ✅ 体验版上传成功

### 涉及文件
| 文件 | 改动 |
|------|------|
| mini-app/pages/login/ | 三色光球+精致输入框 |
| mini-app/pages/index/ | hero卡片+统计条+section |
| mini-app/pages/map/ | 紧凑搜索+底部面板 |
| mini-app/pages/device-list/ | emoji筛选+发光灯 |
| mini-app/pages/profile/ | 版本号修正 |
| mini-app/app.wxss | 状态标签颜色类 |
| mini-app/project.config.json | 版本号 1.5.0→1.9.0 |

---



---

## ~~🔴 当前已知问题~~ ✅ 已修复

### ~~小程序地图页面坏了~~ ✅ 已修复（04-21 14:01 验证恢复成功）
- 后续多轮优化：服务端聚合+筛选持久化+建设步骤详情（f101688）

---

## 📋 2026-04-21 Session 工作汇总（14:01 GMT+8 — 验证恢复状态）

**验证结果：小程序地图恢复成功**

### 验证内容
- ✅ map.js / map.wxml / map.wxss 三文件完全对齐（13/13 事件绑定匹配，8/8 data 字段匹配）
- ✅ 后端 /devices/map API 返回 181 台设备
- ✅ 区域筛选 API 返回 3 个区域
- ✅ 全量 JS 语法检查通过，WXML 标签平衡通过，CRLF 全部 LF
- ✅ Web 前端 dist 正常（高德瓦片）
- 🟡 补充定义 .status-text CSS class（面板状态文字加粗）

### 修复内容
- map.wxss 末尾添加 `.status-text { font-weight: 600; }`

---


---

## 📋 2026-04-21 Session 工作汇总（14:03 GMT+8 — 批量导入岳池县设备）

**851 台设备批量导入完成（0 失败，0 重复）**

### 做了什么
- 用户上传 CSV（GB2312 编码），851 台岳池县天网新建设备
- 坐标转换：WGS84 → GCJ-02（腾讯/高德坐标系）
- 批量导入数据库，categoryId=天网新建2026，location=岳池县，status=OFFLINE
- 每台设备包含：名称、编号、经纬度（GCJ-02）、IP地址、位置、分类

### 数据统计
- 导入前：181 台设备
- 导入后：1032 台设备（+851）
- 岳池县：851 台
- 广安区：176 台（天网赋能+智慧校园）
- 经开区：5 台

### 坐标转换
- WGS84 → GCJ-02，偏移约 经度+0.004°, 纬度+0.003°
- 广安区域偏移量较小，转换正确

### 涉及操作
- CSV 解析 + 坐标转换脚本
- Prisma createMany 批量插入（100条/批）

---


---

## 📋 2026-04-21 Session 工作汇总（14:08 GMT+8 — 修正设备分类和坐标）

**851 台设备修正完成**

### 修正内容
- location: 岳池县 → **经开区**
- type: 天网新建2026 → **天网维护**
- categoryId: 天网新建2026 → **天网维护** (49658ff7-4750-4e61-82ed-107a3d1c2452)
- 坐标: GCJ-02 → **WGS84（原始坐标，不转换）**

### 原因
- 用户纠正：这批数据是经开区天网维护，不是岳池县天网新建
- 坐标转换后反而有偏移，改回原始 WGS84 坐标

### 数据库统计（修正后）
- 总计: 1032 台
- 经开区: 856 台（原5 + 新增851）
- 广安区: 176 台

---

*最后更新: 2026-04-24 00:21 GMT+8*
*Git HEAD: 56367d7
*系统状态: 后端在线，在线率排除建设设备+各项目在线率+每日报表推送已上线
*系统状态: 后端在线，请求协助+设备历史+每日报表+协助人统计已上线
*系统状态: 后端在线，审批权限控制+报销附件+工单备件+权限组管理已上线

---

## 📋 2026-04-23 Session 工作汇总（23:26 GMT+8）

**Commits: 82b4ed2 → 3eac14f（7 commits）**

### 做了什么
- **Web 管理端 UI 重做**：工单详情（渐变头部+信息卡片+时间线）、工单列表（筛选重排+智能派单 class 化）、地图页（三段式工具栏+状态药丸+设备面板）
- **智能派单算法重写**：1.5km 地理聚类 + 指数衰减评分 + 距离优先(0.7)+工作量(0.3) + 紧急优先
- **小程序 UI 重做**：9 个页面（领用审批、调拨审批、库存盘点、物料列表、我的库存、退还、报销列表、创建报销、报销详情）
- **请求协助功能**：后端 API + Prisma 模型 + 小程序/Web 前端
- **设备工单历史**：后端 API + 小程序设备详情历史卡片
- **协助人统计**：报表+仪表盘+CSV 导出全部计入协助人
- **每日报表推送**：企业微信群 webhook + 表格格式 + 每天 10:00/18:00 定时

### 关键经验
- 企业微信 webhook markdown 最大 4096 字节，需要截断保护
- 市区项目智能派单聚类半径 1.5km 合适
- 子 Agent 并行 UI 重做高效但需注意超时
- Prisma 新增字段用 @default() 保证向后兼容


---

## 📋 2026-04-24 Session 工作汇总（00:27-01:05 GMT+8）

**Commits: e4eb158 → 028c8f7（7 commits）**

### 做了什么

#### 1. 早报改 10:00
- OpenClaw cron 早报 08:00 → 10:00，晚报 18:00 不变

#### 2. 处理方案模板管理（CRUD）
- 新增 Prisma model SolutionTemplate（id/name/category/sortOrder/isActive）
- 新增后端 SolutionsModule：GET/POST/PUT/DELETE /api/solutions
- Web管理端新增「处理方案」页面：分类筛选（链路/电力/设备/其他）、增删改查、启用禁用
- 小程序 ticket-detail 提交完成时从 API 动态加载方案列表，按分类分组显示（🔗/⚡/📹/📋）
- 预置 17 个方案模板

#### 3. 报表全面升级（8 Sheet + 月报）
- Sheet0 今日完结工单（第一个 sheet，所有关闭工单+处理方案，链路问题紫色高亮）
- Sheet1 工单明细（18列：含区域/项目/设备IP/耗时/是否超时）
- Sheet2 各项目在线率（9列：含区域/维护中/有效设备）
- Sheet3 技术员工作量（10列：含待审核/平均耗时）
- Sheet4 超时工单（11列：含区域/项目/设备信息）
- Sheet5 链路问题明细（13列）
- Sheet6 协助工单（9列）
- Sheet7 设备状态明细（11列）
- Sheet8 月度统计（仅月报，按区域-项目分组）
- 所有表格含区域+项目列，XLSX 表头带自动筛选
- 月报定时：每月 28-31 日 18:30

#### 4. 日报时区修复 🔴
- **问题**：凌晨跑日报时查的是次日数据（UTC 日期偏移），今日完结工单 sheet 全空
- **根因**：`new Date().toISOString().slice(0,10)` 返回 UTC 日期，凌晨 00:00-08:00 GMT+8 时 UTC 还是前一天
- **修复**：`today()` 改用本地日期方法（getFullYear/getMonth/getDate），不用 toISOString

#### 5. 微信用户僵尸账号修复 🔴
- **问题**：绑定后临时 wx_ 账号只是禁用而非删除，越积越多
- **修复**：bindWxAccount 改为 prisma.user.delete()；wxLogin 新增复用禁用账号逻辑
- **清理**：数据库中所有 isActive=false 的 wx_ 账号已删除

#### 6. WXML 标签平衡修复
- ticket-create/ticket-list/map 三个文件各有一个多余 `</view>`，已删除
- 全部 CRLF 已清理

### 涉及文件（16 文件，+999 -158）
| 文件 | 改动 |
|------|------|
| server/prisma/schema.prisma | 新增 SolutionTemplate model |
| server/src/solutions/* | 新增3个文件 |
| server/src/app.module.ts | 注册 SolutionsModule |
| server/src/auth/auth.service.ts | 微信绑定删除+复用 |
| server/src/tickets/tickets.service.ts | update 支持 solution |
| web-admin/src/views/solutions/Index.vue | 处理方案管理页面 |
| web-admin/src/views/tickets/Detail.vue | 处理方案编辑按钮 |
| web-admin/src/router/index.ts | 新增路由 |
| web-admin/src/layouts/MainLayout.vue | 新增菜单 |
| web-admin/src/api/index.ts | 新增 solutionApi |
| mini-app/pages/ticket-detail/ticket-detail.js | 方案从API加载+分类显示 |
| mini-app/pages/ticket-detail/ticket-detail.wxml | 方案选择器显示优化 |
| mini-app/pages/ticket-create/ticket-create.wxml | WXML标签修复 |
| mini-app/pages/ticket-list/ticket-list.wxml | WXML标签修复 |
| mini-app/pages/map/map.wxml | WXML标签修复 |
| scripts/daily-report.js | 全面重写+时区修复+今日完结 |




---

## 📋 2026-04-24 Session 工作汇总（08:34-09:31 GMT+8）

**Commits: abd20c2 → def22bd（15 commits）**

### 核心功能
- **图片识别导入工单** — Tesseract OCR + 设备自动匹配 + 批量创建 + 设备状态联动
- **关闭工单需选方案** — Web 管理端关闭工单弹窗，从 API 加载方案列表
- **请求协助按钮修复** — 小程序 6 个缺失函数全部补全
- **在线率优化** — 两位小数 + tooltip 显示在线/总数

### Bug 修复
- 路由白屏（Solutions 懒加载）
- 操作列被裁剪（overflow:hidden）
- 方案选择器 __category__ 分隔符
- 备件记录缺少 ticketId 过滤
- CSV/Excel 导入后设备状态不联动

### 数据修复
- 32 个旧工单关联 deviceId
- 54 台设备状态更新为 FAULT

### 小程序版本
- v2.0.2 体验版

## 📋 2026-04-24 Session 工作汇总（09:33-10:31 GMT+8）

**Commits: 839a8ca → 94b1276（15 commits）**

### 做了什么

#### 1. Web管理端工单日期快捷筛选
- 新增8个快捷按钮：今天/昨天/本周/上周/本月/上月/近7天/近30天
- toggle交互（再点取消），重置同步清除
- **踩坑**：后端 `new Date(endDate)` 解析为UTC零点，`lte` 排除当天工单
- **修复**：endDate 拼接 `T23:59:59.999`

#### 2. 小程序拍照暂存
- 工单详情/建设步骤/设备详情三个页面拍照后自动存入 wx.setStorage
- 按工单/设备ID为key，返回再进入照片仍在
- 提交/上传成功后自动清除暂存

#### 3. Web工单详情照片预览闪烁修复
- **根因**：el-image 的 preview-src-list 内部用 Teleport，父组件re-render销毁重建viewer
- **修复**：去掉所有 el-image preview-src-list，改用 el-image-viewer 手动控制
- 设备管理页面无照片预览，不存在此问题

#### 4. 小程序地图防跳（反复修复）
- **根因**：`onRegionChange` 中 `this.setData({ scale: ns })` 触发地图组件重新设置缩放级别导致跳动
- **修复**：scale 只存 JS 变量 `this._currentScale`，不再 setData 给 map 组件
- 聚类展开：只在跨越阈值（zoom 16）时重建 marker，debounce 800ms
- 同事位置改用 circles 显示，不碰 markers 数组

#### 5. 小程序地图显示同事位置
- 后端 User 模型新增 lastLat/lastLng/lastLocationAt 字段
- `POST /users/location` 上报位置，`GET /users/locations` 获取30分钟内活跃同事
- 小程序每60秒上报位置，每30秒刷新同事位置
- 蓝色半透明圆圈显示，数量提示旁有开关按钮

#### 6. 校准经纬度修复
- **根因**：`PUT /devices/:id/photos` 只允许 referencePhoto/powerPhoto，longitude/latitude 被拒
- **修复**：allowedFields 加上 longitude 和 latitude

#### 7. 故障设备跳转已有工单
- 地图点击故障设备的「工单」按钮，先检查有没有活跃工单
- 有 → 跳转工单详情；没有 → 跳转创建工单

#### 8. 早晚报 crontab 补设
- 之前只有数据库备份和二维码刷新的 crontab，早晚报没设
- 补设：早报10:00 / 晚报18:00 / 月报月底18:30
- 手动补发了今天的早报

#### 9. 小程序工单筛选逻辑优化
- 新增「待审核」筛选tab（之前漏了PENDING_REVIEW）
- 「我的」传 assigneeId 只看指派给自己的
- 后端新增 `creatorOrAssignee` 参数，同时匹配 creatorId 和 assigneeId
- 除「全部」和「可接单」外，所有状态tab都只看自己的工单

### 小程序版本
- v2.1.5 体验版
- 二维码: http://yxtx.setbug.cn/uploads/mini-app-trial-2.1.5.png

---

*最后更新: 2026-04-25 17:16 GMT+8*
*Git HEAD: 56367d7
*系统状态: 后端在线，服务端聚合地图+建设工单改造+筛选持久化已上线*

---

## 📋 2026-04-25 Session 工作汇总（16:21-17:16 GMT+8）

**Commits: 8eac268 → 43ffdf1（14 commits）**

### 做了什么

#### 1. 建设工单第1步表单改造
- 支臂类型picker → 支臂1/2/3长度 三个数字输入框
- 法兰类型：90度双法兰 / 180度双法兰 / 270度三法兰
- 箱子方向：90度 / 180度
- Prisma schema: step1BracketType → step1BracketLength1/2/3 (Float)

#### 2. 步骤2同步设备信息
- 搭电方式+照片自动同步到设备 powerPhoto 字段

#### 3. 开表时不显示联系人
- Web地图面板 buildFields() + 小程序地图 _buildFields()：开表时跳过联系人/联系方式

#### 4. 小程序地图筛选持久化
- 区域/项目筛选存 wx.getStorageSync，下次打开地图恢复
- _loadCategories() 恢复时重建项目列表

#### 5. 小程序地图性能优化（多次迭代）
- 视口裁剪、聚合阈值调整、Canvas覆盖层（尝试后移除）
- **最终方案：服务端聚合** — 新增 GET /devices/markers API
  - 参数：swLat/swLng/neLat/neLng/zoom/status/categoryId
  - 服务端做网格聚合+视口裁剪+步骤信息，返回 ≤200 个 marker
  - 小程序只负责显示和点击，代码从 668 行减到 460 行

#### 6. 建设工单步骤图标
- 4种颜色 marker PNG：step1蓝/step2紫/step3青/step4金
- 地图上建设设备按步骤显示不同颜色

#### 7. 地图搜索栏位置修复
- 下移 36px 避免被小程序胶囊按钮遮挡

#### 8. 地图加载兜底
- _getBounds() 失败时最多重试3次，之后用广安默认范围兜底

### 涉及文件
| 文件 | 改动 |
|------|------|
| server/prisma/schema.prisma | step1BracketType → step1BracketLength1/2/3 |
| server/src/tickets/tickets.service.ts | step1三个长度+step2同步powerPhoto |
| server/src/devices/devices.controller.ts | 新增 /markers 端点 |
| server/src/devices/devices.service.ts | 新增 getServerMarkers() 服务端聚合 |
| web-admin/src/views/tickets/Detail.vue | 显示三个支臂长度 |
| web-admin/src/views/map/Index.vue | buildFields开表过滤+currentStep颜色 |
| web-admin/src/views/devices/List.vue | （无改动，已有条件显示） |
| mini-app/pages/ticket-steps/* | 步骤1表单+法兰/箱子选项更新 |
| mini-app/pages/map/* | 完整重写：服务端聚合+筛选持久化+位置修复 |
| mini-app/static/marker-step*.png | 4种步骤图标 |

### 小程序版本
- v2.3.3 体验版
- 二维码: http://yxtx.setbug.cn/uploads/mini-app-trial-2.3.3.png

### 踩坑
- Canvas 覆盖层会拦截地图手势，改为 pointer-events:none 后仍需原生 marker 做点击
- 小程序 <map> 每个 marker 是独立原生 View，1000+ 必卡，最终改服务端聚合
- _loadMarkers 重写时文件状态混乱，需要完整重写而非局部替换


---

## 📋 2026-04-25 Session 工作汇总（21:07-21:22 GMT+8）

**Commits: 32e39ee → 76b9c77（3 commits）**

### 做了什么
- **地图性能优化**：视口变化检测（25%阈值）+ loading去抖（仅首次/主动操作显示）+ 请求竞态保护（_loadSeq）
- **区域/项目选择自动居中**：重置 _mapCentered 标志，利用现有平均坐标逻辑
- **面板不自动消失**：onRegionChange 中面板打开时跳过重载
- **滑动更流畅**：从 e.region 直接更新 bounds，省去 getRegion 异步调用

### 小程序版本
- v2.3.6 体验版
- 二维码: http://yxtx.setbug.cn/uploads/mini-app-trial-2.3.6.png

### 经验教训
- 点击 marker 后地图移动会触发 onRegionChange → _loadMarkers → 关闭面板。面板打开时必须跳过
- onRegionChange 的 e.region 直接有 bounds 数据，不需要额外调 getRegion
- 用户明确要求：**不要自动上传体验版**，等用户说再上传

---

*最后更新: 2026-04-25 21:22 GMT+8*
*Git HEAD: 56367d7
*系统状态: 后端在线，地图性能优化+面板修复+滑动流畅已上线*


---

## 📋 2026-04-25 Session 工作汇总（21:07-21:57 GMT+8）

**Commits: 32e39ee → 2d5be42（8 commits）**

### 做了什么
- **地图性能优化**：视口变化检测（25%阈值）+ loading去抖 + 请求竞态保护 + e.region 直接更新 bounds
- **区域/项目选择自动居中**：重置 _mapCentered 标志
- **面板不自动消失**：onRegionChange + _loadMarkers 面板打开时跳过重载
- **建设工单直进步骤**：NEW_BUILD ASSIGNED 状态直接进建设步骤，自动调 start API
- **水印中文乱码修复**：wx.loadFontFace 加载系统中文字体
- **水印统一 5 行前缀**：设备名称/时间/经纬度/地址/操作人，4 个页面全部统一
- **保留完整设备名**：含 DX 前缀和编号，不清理

### 小程序版本
- v2.4.2 体验版
- 二维码: http://yxtx.setbug.cn/uploads/mini-app-trial-2.4.2.png

### 关键经验
- Canvas 2D `sans-serif` 不支持中文 → 必须 `wx.loadFontFace` 预加载字体
- JS `a + fn(x) || —` 运算符优先级 bug → 需要 `a + (fn(x) || —)`
- 用户要求：不自动上传体验版、保留完整设备名、水印带前缀
- 服务器性能正常，打开慢是用户本地网络问题

---

*最后更新: 2026-04-25 21:57 GMT+8*
*Git HEAD: 56367d7
*系统状态: 后端在线，地图性能优化+水印统一+建设工单直进步骤已上线*


## 📋 2026-04-27 Session 工作汇总（15:15-16:02 GMT+8）

**Commits: 484d088 → 7c57209（7 commits）**

### 做了什么

#### 1. 地图选点新建设备
- `<map>` 不支持 `bindlongtap`，改为图钉选点模式
- 点「＋新建」→ 图钉 → 拖动对准 → 确认创建
- 100ms 轮询 `getCenterLocation` 实时更新坐标

#### 2. 设备编辑保存失败修复
- 根因：`cableMeters` Float 字段收到空字符串
- 修复：后端 Float 空字符串转 null + 前端表单清理

#### 3. 设备分类管理（小程序新页面）
- 个人中心「📂 设备分类管理」，添加/删除区域和项目
- 仅 ADMIN/MANAGER 可见

#### 4. 创建设备权限放开
- `POST /devices` 移除角色限制，全部角色可创建

#### 5. 链路工单确认流程（新功能）
- 新增状态 `LINK_PENDING`
- 完成选「链路问题」→ LINK_PENDING（不关闭）
- LINK_PENDING 只能通过「确认链路恢复」关闭
- 新增 `canConfirmLink` 权限（User 模型 + Web 管理端复选框）
- 小程序「🔗 链路恢复确认」页面

#### 6. 设备在途工单互斥
- 同设备有未关闭工单时拒绝新建

### 小程序版本
- v2.7.0 体验版
- 二维码：http://yxtx.setbug.cn/uploads/mini-app-trial-2.7.0.png

### 踩坑
- 微信 `<map>` 不支持 `bindlongtap`
- `getCenterLocation` 拖动中不实时，需轮询
- Prisma Float 不接受空字符串

---

## 📋 2026-04-30 Session 工作汇总（23:40-00:08 GMT+8）

**Commits: 1a0c471, d36b78a**

### 做了什么
1. 员工分组管理页面（Web管理端）：新建/删除分组、添加/移出成员（el-transfer穿梭框）
2. 同组工单共享：查询+操作权限（开始/完成/步骤完成）
3. 后端 canOperateTicket() 方法统一权限校验
4. 前端（Web+小程序）操作按钮对同组成员可见

### 关键设计
- permissionGroup 字段控制分组，同组成员共享工单
- 后端做权限校验，前端放宽显示（安全由后端保障）
- getTeams 自动识别孤儿 permissionGroup 并创建配置


---

## 📋 2026-05-01 Session 工作汇总（15:13 GMT+8）

**Commit: ffc4240** — fix: 修复小程序建设工单不能保存数据（2 files, +15 -3）

### 做了什么

#### 🔴 核心 Bug 修复：建设工单不能保存
- **根因**：`deviceId` 空字符串 `''` 导致 Prisma 外键约束违反（500 错误）
- **致命缺陷**：`handleSubmit` 的 `catch(err) {}` 是空的，错误被静默吞掉
- **修复**：提交前 `delete submitData.deviceId` / `delete submitData.assigneeId`（空值不发）
- **错误提示**：catch 块添加 `wx.showToast` 显示具体错误

#### 其他修复
- suggest API 大小写：`apiBase` → `API_BASE`
- ticket-steps.js 错误提示补全

### 涉及文件
| 文件 | 改动 |
|------|------|
| mini-app/pages/ticket-create/ticket-create.js | deviceId空值+错误提示+API_BASE |
| mini-app/pages/ticket-steps/ticket-steps.js | 错误提示 |

### 发现的问题
- tech01 密码已变更（返回 401）
- 424 个 NEW_BUILD 工单大部分停在 step 2

*最后更新: 2026-05-01 15:13 GMT+8*
*Git HEAD: 56367d7
*系统状态: 后端在线，建设工单数据保存修复已上线*



---

## 📋 2026-05-01 Session 工作汇总（15:13 GMT+8）

**Commit: ffc4240** — fix: 修复小程序建设工单不能保存数据（2 files, +15 -3）

### 做了什么

#### 🔴 核心 Bug 修复：建设工单不能保存
- **根因**：`deviceId` 空字符串导致 Prisma 外键约束违反（500 错误）
- **致命缺陷**：catch 块为空，错误被静默吞掉，用户无反馈
- **修复**：提交前 delete 空值字段 + 错误 toast 提示 + suggest API 大小写修复

### 涉及文件
- mini-app/pages/ticket-create/ticket-create.js
- mini-app/pages/ticket-steps/ticket-steps.js

### 发现的问题
- tech01 密码已变更（返回 401）
- 424 个 NEW_BUILD 工单大部分停在 step 2

*最后更新: 2026-05-01 15:13 GMT+8*
*Git HEAD: 56367d7
*系统状态: 后端在线，建设工单数据保存修复已上线*



## 📋 2026-05-01 Session 工作汇总（16:09-17:06 GMT+8）

**Commits: ffc4240 → feeb104 → f116eaf（3 commits）**

### 做了什么

#### 1. 建设工单不能保存数据修复（ffc4240）
- deviceId 空字符串 → Prisma 外键违反 → 500 错误
- catch 块为空，错误被静默吞掉
- 修复：delete 空值字段 + 错误 toast

#### 2. 建设工单查看已完成步骤内容为空修复（feeb104 + f116eaf）
- **根因**：WeChat `wx:if` 销毁/重建 input 后 value 绑定失效，小程序发空 body `{}`
- **修复**：4 个步骤表单从 `wx:if` 改为 `hidden`，组件常驻 DOM 保持绑定
- 已完成步骤可编辑、可补拍、可保存
- 提交增加空数据校验

#### 3. 小程序 v2.8.0 上传
- 二维码：http://yxtx.setbug.cn/uploads/mini-app-trial-2.8.0.png

### 关键经验
- **WeChat `wx:if` 会销毁 input 组件**，需要编辑功能时用 `hidden`
- **PM2 日志直接看 body={}** 就能定位空数据问题
- **先查数据库确认数据是否存在**，再排查显示逻辑

*最后更新: 2026-05-01 17:06 GMT+8*
*Git HEAD: 56367d7
*系统状态: 后端在线，建设工单步骤编辑修复已提交，待上传新版小程序*

---

## 📋 2026-05-01 Session 工作汇总（17:14-18:08 GMT+8）

**Commits: ba12335 → 56367d7（5 commits）**

### 核心修复
- **建设工单步骤编辑数据覆盖**：后端 completeStep 编辑模式防覆盖 + 前端只读/编辑分离
- **交互重做**：点已完成步骤 → 只读数据卡片 → 点编辑 → 加载表单
- **相册选择**：每个步骤新增相册按钮

### 小程序版本
- v2.9.3 体验版：http://yxtx.setbug.cn/uploads/mini-app-trial-2.9.3.png

---
