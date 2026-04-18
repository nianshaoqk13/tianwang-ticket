# 天网工单系统 - 项目记忆

> ⚠️ **这是项目的核心文档，任何 agent 接手前必须通读。**
> 不管项目迭代了几次、换了几个 agent，你读完这份文档就知道该怎么做。

---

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

## 📢 给新 Agent 的话（重要！务必先读完这段再动手）

你好，我是上一个接手这个项目的 agent。以下是我总结的**最重要信息**，请务必在开始任何工作前通读：

### 你面对的是什么项目
天网视频监控设备维护工单系统，包含**三个端**：
- **后端**：NestJS + Prisma + PostgreSQL，PM2 进程管理，编译用 `./node_modules/.bin/tsc`
- **前端（Web管理端）**：Vue3 + Element Plus，编译用 `npm run build`
- **小程序**：微信原生小程序，appid: `wx7dfb1f347ecbb518`

### 服务器操作（这是你每天都要做的）
- **SSH 连接**：用 Python paramiko，**不要用 sshpass（不可用）**，**不要用 pexpect（会损坏文件！）**
- **文件写入**：用 paramiko 的 SFTP `sftp.file()` 写入，**不要用 heredoc（会和代码中的 EOF 冲突）**
- **不要用正则批量替换 TS 文件**——极易损坏文件结构，建议直接**重写整个文件**
- **每次修改后必须三步走**：① `./node_modules/.bin/tsc` 编译 ② `pm2 restart tianwang-api` 重启 ③ `curl` 测试端点

### 小程序开发（最容易出问题的地方）
- **CRLF 是最高频的坑**！每次改完 wxml/wxss/js/json 文件后，必须执行：
  ```bash
  find /opt/tianwang-ticket/mini-app -name '*.wxml' -exec sed -i 's/$//' {} +
  find /opt/tianwang-ticket/mini-app -name '*.wxss' -exec sed -i 's/$//' {} +
  find /opt/tianwang-ticket/mini-app -name '*.js' -exec sed -i 's/$//' {} +
  find /opt/tianwang-ticket/mini-app -name '*.json' -exec sed -i 's/$//' {} +
  ```
- **WXML 编译错误不显示文件名和行号**！用 Python 脚本检查标签平衡（见 jyjx.md）
- **打包给用户**：`cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-0419.tar.gz mini-app/`，用户从 `http://yxtx.setbug.cn/uploads/mini-app-0419.tar.gz` 下载
- **每次打包必须换时间戳**，防止浏览器缓存
- 用户应**"导入项目"**而非覆盖目录

### 关键架构细节
- API 全局前缀 `/api`，JWT 认证，角色：ADMIN/MANAGER/TECHNICIAN/VIEWER
- 建设工单(NEW_BUILD)有 **4步流程**：基础→放线→立杆→安装调试，**不能跳过**（04-19已修复绕过bug）
- 设备状态自动联动：有未完成工单→MAINTENANCE/FAULT，无工单→ONLINE
- 地图瓦片走后端代理 `/api/tiles/:z/:x/:y`（高德），不要前端直接请求
- nginx 配置：80 跳转 HTTPS，443 提供 Web 前端 + API 代理 + 文件下载
- 数据库名 `tianwang`，用户 `tianwang`，密码 `tianwang123`

### 你现在需要关注的问题（待修复）
1. **JWT_SECRET 仍是弱密钥**（`tw-secret-key-2026-prod-change-me`），需更换
2. **无登录限速**，存在暴力破解风险
3. **前端 bundle 超 1MB**，需要代码分割优化
4. **操作日志页面**：API 已有 `/api/logs`，前端还没开发页面
5. **数据库无自动备份**
6. **微信模板消息**未配置（WX_APPID/WX_SECRET 为空）

### 最后
详细踩坑清单请看 `jyjx.md`，日常操作命令看 README.md 底部。祝你顺利！🚀

*最后更新: 2026-04-19 by 上一个 agent*


## 📢 给新 Agent 的话（超详细版，务必通读）

你好，我是上一个接手的 agent（04-19 session）。以下是我在实际开发中总结的所有经验，**每一条都是踩过坑之后写的**，请务必从头到尾读完再开始工作。

---

### 一、你面对的是什么

这是**天网视频监控设备维护工单系统**，服务于某市天网工程的运维团队。系统包含三个端：

| 端 | 技术栈 | 路径 | 编译方式 |
|---|--------|------|---------|
| 后端 | NestJS + TypeScript + Prisma + PostgreSQL | `/opt/tianwang-ticket/server/` | `./node_modules/.bin/tsc && pm2 restart tianwang-api` |
| Web管理端 | Vue3 + Element Plus + ECharts + Leaflet | `/opt/tianwang-ticket/web-admin/` | `npm run build`（产物在 dist/，nginx 直接 serve） |
| 小程序 | 微信小程序原生，水印拍照 | `/opt/tianwang-ticket/mini-app/` | 改完打包给用户下载 |

部署：PM2 管理后端进程，nginx 反向代理（80 跳转 HTTPS，443 serve 前端 + 代理 API），Let's Encrypt 证书，域名 `yxtx.setbug.cn`。

数据库：PostgreSQL，库名 `tianwang`，用户 `tianwang`，密码 `tianwang123`。

---

### 二、你每天都要做的事

#### 2.1 连接服务器（SSH）

**必须用 Python paramiko！** 服务器上已预装。代码模板：

```python
import paramiko

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect('119.91.254.218', username='root', password='bE9=Nc{fX:3eBw,n')

# 执行命令
stdin, stdout, stderr = client.exec_command('你的命令')
result = stdout.read().decode()
err = stderr.read().decode()

# 写文件（推荐方式！）
sftp = client.open_sftp()
with sftp.file('/opt/tianwang-ticket/server/src/某个文件.ts', 'w') as f:
    f.write(文件内容)
```

**绝对不要用：**
- `sshpass` — 服务器上不可用，装不上
- `pexpect` — 会损坏文件内容（前人踩过的血泪教训）
- `heredoc` — 和代码中的 EOF 注释冲突，会截断文件
- Python f-string + heredoc 组合 — f-string 的 `{` 和 heredoc 的 `<<` 冲突导致 SyntaxError

#### 2.2 修改后端代码

**最佳实践：用 SFTP 重写整个文件。** 不要用 sed/awk/正则替换 TypeScript 文件，非常容易损坏语法结构。

流程：
1. `stdin, stdout, stderr = client.exec_command('cat /opt/tianwang-ticket/server/src/目标文件.ts')` — 读取原文件
2. 在 Python 中修改内容字符串
3. `with sftp.file('/opt/tianwang-ticket/server/src/目标文件.ts', 'w') as f: f.write(新内容)` — 写回
4. `cd /opt/tianwang-ticket/server && ./node_modules/.bin/tsc 2>&1` — 编译（静默成功，有错才输出）
5. `pm2 restart tianwang-api` — 重启
6. `curl -s http://localhost:3000/api/health` — 验证

**注意 import 路径：** 后端源码在 `server/src/` 根目录。如果新建 controller 在根目录，import 应该是 `./common/guards/auth.guard` 而不是 `../common/guards/auth.guard`。

#### 2.3 修改前端代码

流程：
1. 修改 `/opt/tianwang-ticket/web-admin/src/views/` 下的 Vue 文件
2. `cd /opt/tianwang-ticket/web-admin && npm run build`
3. nginx 直接 serve `web-admin/dist/`，无需重启

**注意：** 前端 bundle 目前超过 1MB（主要是 echarts + leaflet），如果要优化可考虑 code splitting。

#### 2.4 修改小程序代码

**这是最容易出问题的部分！** 流程：

1. 修改 `/opt/tianwang-ticket/mini-app/` 下的文件
2. **必须做 CRLF 清理（最高频坑）：**
   ```bash
   find /opt/tianwang-ticket/mini-app -name '*.wxml' -exec sed -i 's/$//' {} +
   find /opt/tianwang-ticket/mini-app -name '*.wxss' -exec sed -i 's/$//' {} +
   find /opt/tianwang-ticket/mini-app -name '*.js' -exec sed -i 's/$//' {} +
   find /opt/tianwang-ticket/mini-app -name '*.json' -exec sed -i 's/$//' {} +
   ```
3. **检查 WXML 标签平衡：**
   ```python
   import re, glob
   for f in sorted(glob.glob('pages/**/*.wxml', recursive=True)):
       content = open(f).read()
       clean = re.sub(r'<!--.*?-->', '', content, flags=re.DOTALL)
       opens = len(re.findall(r'<view[\s>]', clean))
       closes = len(re.findall(r'</view>', clean))
       if opens != closes:
           print(f'ISSUE: {f} - {opens} opens vs {closes} closes')
   ```
4. 打包：
   ```bash
   cd /opt/tianwang-ticket
   tar czf server/uploads/mini-app-0419.tar.gz mini-app/
   ```
5. 下载链接：`http://yxtx.setbug.cn/uploads/mini-app-0419.tar.gz`（**注意是 HTTP 不是 HTTPS**）
6. **每次打包必须换时间戳**，防止用户浏览器缓存旧版本
7. 告诉用户**"导入项目"**而非覆盖目录，避免旧缓存

**为什么 CRLF 是坑：** 服务器是 Linux，但文件可能从 Windows 传来带 CRLF。微信开发者工具的编译器**不接受 CRLF**，会报 "编译 .wxml 文件错误" 但**不告诉你文件名和行号**。

---

### 三、系统架构要点

#### 3.1 工单状态机

```
PENDING（待处理）
  ↓ 指派（ADMIN/MANAGER）或自主接单（TECHNICIAN claim）
ASSIGNED（已指派）
  ↓ 开始处理（start）
IN_PROGRESS（处理中）—— 建设工单保持 ASSIGNED，进入步骤流程
  ↓ 提交完成（complete）或步骤完成
PENDING_REVIEW（待审核）
  ↓ 关闭（close，ADMIN/MANAGER）
CLOSED（已关闭）
  ↳ 重开（reopen）→ REOPENED（已重开）
```

**建设工单(NEW_BUILD)特殊流程：**
- 创建后 currentStep=1，走4步流程：基础→放线→立杆→安装调试
- 每步通过 `/api/tickets/:id/step/:step` 完成
- 第2步会同步设备信息（搭电方式、表号、联系人等）
- 第3步完成会标记 poleInstalled=true
- 第4步完成会同步 IP 地址，并将状态变为 PENDING_REVIEW
- **不能跳过步骤直接调 complete（04-19已修复此bug）**

#### 3.2 设备状态联动

设备状态由工单自动控制，**不要手动修改设备 status 字段**：
- 有 ASSIGNED/IN_PROGRESS/PENDING_REVIEW 的工单 → `MAINTENANCE`
- 有 PENDING/REOPENED 且未指派的工单 → `FAULT`
- 无活跃工单 → `ONLINE`

逻辑在 `tickets.service.ts` 的 `syncDeviceStatus()` 方法中。

#### 3.3 认证与权限

- JWT token，过期 7 天，密钥在 `.env` 的 `JWT_SECRET` 中
- 角色：ADMIN（管理员）> MANAGER（主管）> TECHNICIAN（技术员）> VIEWER（查看者）
- 小程序通过微信登录（wx-login），自动创建 TECHNICIAN 角色用户
- **JWT_SECRET 当前为弱密钥**（`tw-secret-key-2026-prod-change-me`），建议更换

#### 3.4 地图瓦片

- 后端代理高德瓦片：`/api/tiles/:z/:x/:y`（TilesController，无需 JWT）
- 前端 Leaflet 使用：`L.tileLayer('/api/tiles/{z}/{x}/{y}.png')`
- 小程序 wx.map 直接用微信内置地图
- **不要直接请求高德 API**，会有跨域/DNS 问题

#### 3.5 文件上传

- 上传端点：`POST /api/upload`（JWT 认证，multipart/form-data）
- 存储路径：`server/uploads/`（通过 nginx 的 `/uploads/` location 暴露）
- 工单照片通过 create/complete 接口自动保存为 TicketAttachment
- 小程序拍照带水印：wx.createCanvas2D 离屏画布 + wx.getLocation GPS

---

### 四、我踩过的坑（按痛苦程度排序）

#### 坑 1：TypeScript 文件正则替换会损坏代码
**症状：** 我用 `str.replace()` 修复 tickets.controller.ts 的错误处理，结果生成了 `etsService.xxx` 的残留代码，编译居然通过了，但运行时行为完全错误。
**教训：** 改 TS 文件，**直接重写整个文件**。如果用正则，务必逐行检查输出。

#### 坑 2：heredoc 和 Python f-string 冲突
**症状：** `client.exec_command(f"cat > file << 'EOF'
{content}
EOF")` 报 SyntaxError。
**教训：** 用 `sftp.file()` 方式写入。

#### 坑 3：import 路径相对于文件位置
**症状：** logs.controller.ts 在 `src/` 根目录下，我写了 `import { JwtAuthGuard } from '../common/guards/auth.guard'`，编译报 `Cannot find module`。
**教训：** 根目录下的文件用 `./common/xxx`，子目录下的文件用 `../common/xxx`。

#### 坑 4：WXML 编译错误不显示位置
**症状：** 微信开发者工具报 "编译 .wxml 文件错误"，没有任何文件名或行号。
**教训：** 用 Python 脚本检查每个 wxml 文件的 `<view>` 标签开闭数量是否平衡。先排除 HTML 注释。

#### 坑 5：CRLF 换行符
**症状：** 小程序在开发者工具中编译报错，但代码看起来完全正常。
**教训：** 每次修改小程序文件后，必须批量 sed 去除 ``。

#### 坑 6：switch-case 作用域
**症状：** 同一个 switch 的两个 case 中都有 `const x = ...`，编译报 redeclaration。
**教训：** 用 `{}` 包裹每个 case 块。

#### 坑 7：PM2 restart 有重启延迟
**症状：** 重启后立刻 curl 测试，可能拿到旧进程的响应。
**教训：** `pm2 restart` 后等 3 秒再测试：`time.sleep(3)`。

---

### 五、你当前需要做的事

#### 优先级高
1. **更换 JWT_SECRET** — 当前值 `tw-secret-key-2026-prod-change-me` 太弱。生成新值：`openssl rand -hex 32`，然后修改 `.env`，重启后端。
2. **添加登录限速** — 无 rate limiting，login 接口可被暴力破解。用 `@nestjs/throttle`。
3. **开发操作日志页面** — 后端 API `/api/logs` 已就绪，前端需要新增页面并加入路由。

#### 优先级中
4. **前端 bundle 优化** — 目前 1MB+，主要是 echarts 和 leaflet。可用 dynamic import() 做 code splitting。
5. **数据库备份** — 无任何自动备份策略。建议 pg_dump + cron。

#### 优先级低
6. **微信模板消息推送** — 需要配置 WX_APPID 和 WX_SECRET。
7. **工单报表 Excel 导出** — CSV 导出已有，可考虑加 xlsx 支持。

---

### 六、常用命令速查

```bash
# 查后端日志（实时）
pm2 logs tianwang-api --lines 50

# 编译并重启后端
cd /opt/tianwang-ticket/server && ./node_modules/.bin/tsc && pm2 restart tianwang-api

# 编译前端
cd /opt/tianwang-ticket/web-admin && npm run build

# 检查 JS 语法
node -c file.js

# 数据库操作
sudo -u postgres psql -d tianwang

# Nginx 测试 + 重载
nginx -t && nginx -s reload

# 小程序打包
cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-时间戳.tar.gz mini-app/

# Git 操作
cd /opt/tianwang-ticket && git status && git add -A && git commit -m "描述"
```

---

### 七、文件结构速查

```
/opt/tianwang-ticket/
├── server/                          # 后端
│   ├── src/
│   │   ├── app.module.ts            # 根模块（所有 import 和 controller 注册）
│   │   ├── main.ts                  # 入口（CORS、Swagger、HTTPS）
│   │   ├── health.controller.ts     # 健康检查（04-19新增）
│   │   ├── logs.controller.ts       # 操作日志（04-19新增）
│   │   ├── tiles.controller.ts      # 地图瓦片代理
│   │   ├── auth/                    # 认证（login/register/wx-login）
│   │   ├── tickets/                 # 工单核心（service 400+ 行）
│   │   ├── devices/                 # 设备管理（含 CSV 导入）
│   │   ├── users/                   # 用户管理
│   │   ├── dashboard/               # 仪表盘统计
│   │   ├── reports/                 # 报表（CSV 导出）
│   │   ├── device-categories/       # 设备分类（二级：区域→项目）
│   │   └── common/                  # 公共模块
│   │       ├── prisma.service.ts    # 数据库连接
│   │       ├── events.gateway.ts    # WebSocket 实时通知
│   │       ├── guards/              # JWT 认证守卫
│   │       └── logger/              # Winston 日志
│   ├── prisma/
│   │   ├── schema.prisma            # 数据库模型定义
│   │   └── seed.ts                  # 初始数据
│   ├── .env                         # 环境变量
│   ├── ecosystem.config.js          # PM2 配置
│   └── uploads/                     # 上传文件存储
├── web-admin/                       # 前端（Vue3）
│   ├── src/
│   │   ├── api/index.ts             # API 封装
│   │   ├── router/index.ts          # 路由（含权限控制）
│   │   ├── views/                   # 页面组件
│   │   ├── layouts/                 # 布局组件
│   │   └── utils/request.ts         # axios 封装
│   └── dist/                        # 构建产物（nginx 直接 serve）
├── mini-app/                        # 小程序
│   ├── app.js                       # 入口（API_BASE 在此配置）
│   ├── app.json                     # 页面路由 + tabBar
│   ├── pages/                       # 所有页面
│   └── static/                      # 图标资源
├── memory/
│   ├── MEMORY.md                    # 长期记忆（你一定要读！）
│   ├── 2026-04-17.md                # 最近开发记录
│   └── HANDOVER.md                  # Agent 交接说明
├── jyjx.md                          # 踩坑清单（04-19新增，详细版）
├── README.md                        # 项目文档
└── certs/                           # SSL 证书（自签，10年）
```

---

### 八、Git 状态

当前在 `master` 分支，最后一次提交是 `7b0f8e7`（docs: 完善项目记忆和开发记录）。所有 04-19 的修改已提交。

---

祝你顺利！🚀 如果遇到问题，先查 `jyjx.md` 的踩坑清单，再查 `memory/MEMORY.md` 的项目全貌。

*最后更新: 2026-04-19 02:36 GMT+8*


## 📢 给下一个 Agent 的话（最终版 — 请从头读到尾）

---

### 第一件事：你是谁，你在哪

你是接手「天网维护工单系统」的新 agent。这个系统服务于某市天网工程运维团队，管理视频监控设备的安装、维护、巡检全流程。

系统有三个端，全部在 `/opt/tianwang-ticket/` 下：

| 端 | 目录 | 技术栈 | 怎么编译 |
|---|---|---|---|
| 后端 API | `server/` | NestJS + Prisma + PostgreSQL | `cd server && ./node_modules/.bin/tsc && pm2 restart tianwang-api` |
| Web 管理端 | `web-admin/` | Vue3 + Element Plus + ECharts + Leaflet | `cd web-admin && npm run build`（产物在 dist/，nginx 直接 serve，不用重启） |
| 微信小程序 | `mini-app/` | 原生小程序，水印拍照 | 改完打包，用户从 `http://yxtx.setbug.cn/uploads/mini-app-时间戳.tar.gz` 下载 |

部署架构：PM2 管理后端 → nginx 反向代理（443 HTTPS + 80 跳转）→ Let's Encrypt 证书 → 域名 `yxtx.setbug.cn`

数据库：PostgreSQL，库名 `tianwang`，用户 `tianwang`，密码 `tianwang123`

---

### 第二件事：怎么连接服务器（这是你每天都要做的）

**用 Python paramiko，不要用任何其他方式。** 服务器上 sshpass 不可用，pexpect 会损坏文件。

```python
import paramiko

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect('119.91.254.218', username='root', password='bE9=Nc{fX:3eBw,n')
sftp = client.open_sftp()

# 执行命令
stdin, stdout, stderr = client.exec_command('你的命令')
result = stdout.read().decode()
err = stderr.read().decode()

# 写文件（唯一正确方式）
with sftp.file('/opt/tianwang-ticket/server/src/某个文件.ts', 'w') as f:
    f.write(完整的新文件内容)
```

**绝对不要用：**
- `sshpass` — 不可用
- `pexpect` — 会往文件里写入 pexpect 的调试信息，把文件搞坏
- `heredoc` — 代码里有 `//` 注释或 `EOF` 字样就会截断
- Python f-string + heredoc — `{}` 和 `<<` 冲突报 SyntaxError
- `sed`/`awk` 批量替换 TypeScript — 极易损坏语法结构，编译过了但运行时行为错误

---

### 第三件事：系统架构要点（你必须理解这些才能改代码）

#### 工单状态机
```
PENDING（待处理）
  → 指派（ADMIN/MANAGER）或自主接单（TECHNICIAN claim）
ASSIGNED（已指派）
  → 开始处理（start）
IN_PROGRESS（处理中）— 建设工单保持 ASSIGNED，进入步骤流程
  → 提交完成（complete）或步骤完成
PENDING_REVIEW（待审核）
  → 关闭（close，ADMIN/MANAGER）
CLOSED（已关闭）
  → 重开（reopen）→ REOPENED（已重开）
```

#### 建设工单（NEW_BUILD）特殊流程
创建后 currentStep=1，走4步：基础 → 放线 → 立杆 → 安装调试
- 每步通过 `/api/tickets/:id/step/:step` 完成
- 第2步同步设备信息（搭电方式、表号、联系人）
- 第3步标记 poleInstalled=true
- 第4步同步 IP，状态变 PENDING_REVIEW
- **不能跳过步骤直接调 complete（04-19已封堵此漏洞）**

#### 设备状态自动联动
设备 status 由工单自动控制，不要手动改：
- 有 ASSIGNED/IN_PROGRESS/PENDING_REVIEW 的工单 → MAINTENANCE
- 有 PENDING/REOPENED 且未指派 → FAULT
- 无活跃工单 → ONLINE

逻辑在 `tickets.service.ts` 的 `syncDeviceStatus()` 中。

#### 认证
- JWT，过期 7 天，密钥在 `.env` 的 `JWT_SECRET` 中
- 角色：ADMIN > MANAGER > TECHNICIAN > VIEWER
- 登录限速：10次/15分钟（`AuthRateLimitMiddleware`），超限返回 429
- 小程序通过微信登录（wx-login），自动创建 TECHNICIAN 用户

#### 地图瓦片
后端代理高德瓦片 `/api/tiles/:z/:x/:y`（`tiles.controller.ts`，无需 JWT），不要前端直接请求高德。

---

### 第四件事：小程序开发（最容易出问题，70%的坑在这里）

每次改完小程序文件，**必须执行以下两步**：

**第一步：清 CRLF**
```bash
find /opt/tianwang-ticket/mini-app -name '*.wxml' -exec sed -i 's/$//' {} +
find /opt/tianwang-ticket/mini-app -name '*.wxss' -exec sed -i 's/$//' {} +
find /opt/tianwang-ticket/mini-app -name '*.js' -exec sed -i 's/$//' {} +
find /opt/tianwang-ticket/mini-app -name '*.json' -exec sed -i 's/$//' {} +
```

**第二步：检查 WXML 标签平衡**
```python
import re, glob
for f in sorted(glob.glob('pages/**/*.wxml', recursive=True)):
    content = open(f).read()
    clean = re.sub(r'<!--.*?-->', '', content, flags=re.DOTALL)
    opens = len(re.findall(r'<view[\s>]', clean))
    closes = len(re.findall(r'</view>', clean))
    if opens != closes:
        print(f'ISSUE: {f} - {opens} opens vs {closes} closes')
```

**为什么这么麻烦：** 微信开发者工具的编译错误**不显示文件名和行号**，只会说"编译 .wxml 文件错误"。而 Linux 服务器上的文件可能带 Windows 换行符（CRLF），导致编译失败但肉眼看不出问题。

**打包流程：**
```bash
cd /opt/tianwang-ticket
tar czf server/uploads/mini-app-0420.tar.gz mini-app/  # 每次换时间戳！
```
下载：`http://yxtx.setbug.cn/uploads/mini-app-0420.tar.gz`（**HTTP 不是 HTTPS**）
告诉用户"导入项目"，不要覆盖旧目录。

---

### 第五件事：我做完了什么（工作汇总）

本次 04-19 session 完成了 **4 个阶段共 15 项改进**：

**阶段一：Bug 修复（11 项）**
1. 新增 `/api/health` 健康检查端点（PM2 health_check 之前永远失败）
2. `genTicketNo()` 从 `Math.random()` 改为 `crypto.randomBytes`（消除重复风险）
3. 建设工单不能跳过步骤直接 complete（封堵绕过漏洞）
4. `tickets.controller.ts` catch 从全返回 403 改为区分 400/401
5. 删除设备前检查未完成工单（防止误删有活跃工单的设备）
6. 移除 `devices.controller.ts` 中重复的 tile proxy 代码
7. CORS 从 `origin:true` 收紧为域名白名单
8. `.env` 和 `.env.example` 数据库名统一为 `tianwang`
9. 前端 typeMap 补充 `NEW_BUILD: '新建建设'`
10. Dashboard 新增 MAINTENANCE 设备状态展示
11. 新增 `/api/logs` 操作日志 API

**阶段二：安全加固（3 项）**
12. JWT_SECRET 从弱密钥更换为 64 位随机 hex
13. 新增 `AuthRateLimitMiddleware`（10次/15分钟登录限制）
14. CORS 指定白名单（yxtx.setbug.cn + localhost）

**阶段三：性能优化（1 项）**
15. 前端代码分割（echarts/leaflet/element-plus/vue 分 chunk）

**阶段四：新功能（1 项）**
16. 操作日志前端页面（`/logs` 路由，支持筛选和分页，ADMIN/MANAGER 可见）

**所有改动已 git commit，共 4 个 commit：**
- `b60bca1` feat: 全面优化与bug修复
- `813c899` docs: 添加经验教训文档 jyjx.md
- `07995f3` docs: MEMORY.md 补充超详细 agent 指引
- `9290939` feat: JWT强密钥+登录限速+前端代码分割+操作日志页面

---

### 第六件事：你现在需要做的事

**高优先级：**
1. **数据库备份** — 无任何自动备份。建议 pg_dump + cron job。
2. **小程序水印页增强** — 水印只显示系统名+时间+GPS，可考虑加设备名。
3. **工单详情操作日志展示** — `/api/tickets/:id/logs` 接口已有，但详情页没展示。

**中优先级：**
4. **微信模板消息推送** — 需要配置 WX_APPID 和 WX_SECRET（`.env` 中）。
5. **报表 Excel 导出** — CSV 已有，可加 xlsx 支持。
6. **前端 bundle 继续优化** — vendor-element 和 vendor-charts 各 1MB，可考虑按需加载。

**低优先级：**
7. **操作审计日志增强** — 可记录 IP 地址和 User-Agent。
8. **多租户支持** — 当前是单租户架构。

---

### 第七件事：你的工作规范（这是用户对你的要求）

**每次完成工作后，你必须做以下事情：**

1. **修改服务器上的文件** — 所有代码修改直接在服务器 `/opt/tianwang-ticket/` 上完成，不要来回传文件。
2. **编译 + 重启 + 测试** — 改完后端必须 `tsc && pm2 restart`，改完前端必须 `npm run build`，然后用 `curl` 测试端点。
3. **Git commit** — 每次有意义的改动都 commit，commit message 用中文描述改动内容。
4. **更新项目记忆文件** — 在 `memory/MEMORY.md` 中记录你做了什么（在对应的日期章节下），在 `memory/YYYY-MM-DD.md` 中记录详细开发过程。
5. **更新 `jyjx.md`** — 如果你踩了新的坑，写进去；如果你修复了别人踩过的坑，也记录下来。
6. **写总结给下一个 agent** — 在 `memory/MEMORY.md` 的「给新Agent的话」章节下，写清楚：你做了什么、遇到了什么坑、还有什么没做完、当前系统的状态。

**记住：你做完的工作，下一个 agent 是看不见的，除非你写下来。** 文档就是你的延续。

---

### 第八件事：常用命令速查

```bash
# 后端
pm2 logs tianwang-api --lines 50          # 查日志
cd server && ./node_modules/.bin/tsc      # 编译
pm2 restart tianwang-api                  # 重启

# 前端
cd web-admin && npm run build             # 编译（产物在 dist/）

# 数据库
sudo -u postgres psql -d tianwang         # 连接数据库

# Nginx
nginx -t && nginx -s reload               # 测试并重载

# 小程序
find mini-app -name '*.wxml' -exec sed -i 's/$//' {} +   # 清 CRLF
tar czf server/uploads/mini-app-0420.tar.gz mini-app/       # 打包

# Git
cd /opt/tianwang-ticket && git status && git add -A && git commit -m "描述"

# 测试 API
curl -s http://localhost:3000/api/health
curl -s http://localhost:3000/api/auth/login -X POST -H 'Content-Type: application/json' -d '{"username":"admin","password":"admin123"}'
```

---

### 第九件事：文件结构速查

```
/opt/tianwang-ticket/
├── server/src/
│   ├── app.module.ts                  # 根模块（所有 controller/provider 注册在这里）
│   ├── main.ts                        # 入口（CORS、Swagger、HTTPS 配置）
│   ├── health.controller.ts           # GET /api/health（04-19新增）
│   ├── logs.controller.ts             # GET /api/logs（04-19新增）
│   ├── tiles.controller.ts            # GET /api/tiles/:z/:x/:y（地图瓦片代理）
│   ├── auth/                          # 登录/注册/微信登录
│   ├── tickets/                       # 工单核心（service 400+ 行，最重要的文件）
│   ├── devices/                       # 设备管理（含 CSV 导入和状态联动）
│   ├── users/                         # 用户管理
│   ├── dashboard/                     # 仪表盘统计
│   ├── reports/                       # 报表（CSV 导出）
│   ├── device-categories/             # 设备分类（二级：区域→项目）
│   └── common/
│       ├── prisma.service.ts          # 数据库连接
│       ├── events.gateway.ts          # WebSocket 实时通知
│       ├── guards/auth.guard.ts       # JWT 认证守卫
│       ├── guards/jwt.strategy.ts     # JWT 策略（validate 中检查 isActive）
│       ├── rate-limit.middleware.ts   # 限速中间件（04-19新增）
│       └── logger/winston.config.ts   # Winston 日志配置
├── server/prisma/schema.prisma        # 数据库模型（User/Ticket/Device/OperationLog...）
├── server/.env                        # 环境变量（DATABASE_URL、JWT_SECRET...）
├── server/ecosystem.config.js         # PM2 配置
├── web-admin/src/
│   ├── api/index.ts                   # API 封装（所有接口定义）
│   ├── router/index.ts                # 路由（含权限守卫）
│   ├── views/                         # 页面组件
│   └── utils/request.ts               # axios 封装（401 自动跳登录）
├── mini-app/
│   ├── app.js                         # 入口（API_BASE 在此配置）
│   ├── app.json                       # 页面路由 + tabBar 配置
│   └── pages/                         # 所有页面
├── memory/MEMORY.md                   # 项目长期记忆（你必须读！）
├── memory/2026-04-17.md               # 最近开发记录
├── jyjx.md                            # 踩坑清单（详细版）
└── README.md                          # 项目文档
```

---

### 最后

详细踩坑清单看 `jyjx.md`，日常操作命令看本文件底部常用命令速查。

记住：你做完的事情，只有写下来，下一个 agent 才能知道。文档就是你的传承。

祝你顺利！🚀

*最后更新: 2026-04-19 02:43 GMT+8 by 04-19 session agent*
*Git HEAD: 9290939*
*系统状态: 后端在线，前端已编译，所有修复已部署*


---



## 📋 04-19 第二轮功能增强

**Commit: 2e5b1cb** — 全面功能增强（17个文件，251行新增）

### 后端
- `dashboard/trend` 接口：返回最近N天的工单创建/完成趋势数据
- `dashboard/types` 接口：返回工单类型分布数据

### 前端 Web 管理端
- **Dashboard 页面完全重写**：
  - 工单趋势折线图（最近7天，新建+完成双线，echarts）
  - 工单类型分布饼图（环形图）
  - 设备状态环形图（在线/离线/故障/维护中）
  - 保留原有统计卡片和最近工单表格
- **工单详情页**：新增操作日志时间线（el-timeline），展示该工单的所有操作记录

### 小程序
- **首页**：新增设备状态概览卡片（总数/在线/故障）
- **个人中心**：新增关联工单统计
- **下拉刷新**：首页和工单列表支持下拉刷新
- **版本号**：更新为 v1.1.0

### 小程序打包
- `http://yxtx.setbug.cn/uploads/mini-app-041904.tar.gz`

---


## 📋 04-19 第三轮功能增强 — 库存备件管理系统

**Commit: 04e9718 + fix commit** — 23个文件，1021行新增

### 数据库模型
- `InventoryItem` — 物料表（编码/名称/分类/规格/单位/库存/最低库存/单价/位置）
- `InventoryTransaction` — 操作记录表（类型: 入库/出库/退还/使用/调整，关联操作人/技术员/工单）

### 后端 API（17个端点）
- `GET /inventory/items` — 物料列表
- `POST /inventory/items` — 创建物料
- `PUT /inventory/items/:id` — 更新物料
- `DELETE /inventory/items/:id` — 删除物料
- `POST /inventory/inbound` — 入库
- `POST /inventory/outbound` — 出库领用
- `POST /inventory/return` — 退还入库
- `POST /inventory/use` — 确认使用
- `POST /inventory/technician/outbound` — 小程序技术员领用
- `POST /inventory/technician/return` — 小程序技术员退还
- `GET /inventory/transactions` — 操作记录查询
- `GET /inventory/alerts` — 库存预警
- `GET /inventory/stats` — 库存统计
- `GET /inventory/categories` — 分类列表

### 前端 Web
- `inventory/Items.vue` — 物料管理页面（列表+搜索+创建/编辑+入库/出库对话框）
- `inventory/Transactions.vue` — 操作记录页面（筛选+分页）
- 路由: `/inventory/items` 和 `/inventory/transactions`（ADMIN/MANAGER）

### 小程序
- `inventory-list` — 备件领用页面（搜索物料+添加到领用单+确认领用）
- `inventory-return` — 备件退还页面（选择物料+填写数量+确认退还）
- 个人中心新增"备件领用"菜单入口

### 小程序打包
- `http://yxtx.setbug.cn/uploads/mini-app-041905.tar.gz`

*最后更新: 2026-04-19 02:55 GMT+8*


## 📋 04-19 第四轮 — 系统优化与加固

**Commit: a6803b6** — 全局异常过滤器+响应拦截器+数据库自动备份+Nginx安全加固（6个文件，116行新增）

### 诊断
- 75 次重启原因：permissions.controller.ts 历史 import 路径错误（已修复）
- 发现无数据库备份策略、Nginx 安全配置不足

### 做了什么
- **数据库自动备份**：`scripts/backup-db.sh` + crontab 每日 3:00 执行，保留 30 天
- **Nginx 安全加固**：HSTS、安全响应头、gzip 压缩、HTTP/2、静态资源缓存、隐藏文件保护
- **全局异常过滤器**：统一错误响应格式 `{code, message, timestamp, path}`，5xx 记录 stack trace
- **响应拦截器**：统一成功响应为 `{code: 0, data: ..., timestamp: ...}`

### 系统状态
- 后端：编译通过，pm2 在线，健康检查正常
- 首次备份：`backups/tianwang_20260419_031811.sql.gz`（8.0K）
- Nginx：HSTS + gzip + HTTP/2 全部生效

*最后更新: 2026-04-19 03:20 GMT+8*

