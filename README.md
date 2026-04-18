# 天网维护工单系统

> 天网视频监控设备维护工单管理平台 — 微信小程序 + Web 管理后台

## 架构

```
┌──────────────────────────────────────────────────┐
│  微信小程序 (原生)    │  Web 后台 (Vue3 + Element Plus) │
├──────────────┴────────────────────────────┤
│           REST API + WebSocket (HTTPS)             │
│          NestJS + TypeScript + Prisma              │
├───────────────────────────────────────────────────┤
│          PostgreSQL (localhost:5432)               │
├───────────────────────────────────────────────────┤
│    PM2 进程管理 │ Winston 日志 │ Nginx + SSL       │
└───────────────────────────────────────────────────┘
```

## 技术选型

| 组件 | 选型 |
|------|------|
| 后端 | **NestJS** + TypeScript |
| ORM | **Prisma** + PostgreSQL |
| 前端 | **Vue 3** + **Element Plus** |
| 小程序 | 原生微信小程序 (appid: wx7dfb1f347ecbb518) |
| 进程管理 | **PM2** |
| 日志 | **Winston** (按日轮转) |
| HTTPS | Nginx 反向代理 + 自签证书 (10年有效期) |
| 部署 | 自动部署脚本 + Git |

## 项目结构

```
tianwang-ticket/
├── server/                 # NestJS 后端
│   ├── prisma/schema.prisma
│   ├── src/
│   │   ├── main.ts         # 入口（HTTP + HTTPS 双端口）
│   │   ├── app.module.ts   # 根模块
│   │   ├── auth/           # 认证模块
│   │   ├── tickets/        # 工单模块
│   │   ├── devices/        # 设备模块（含地图 API）
│   │   ├── users/          # 用户模块
│   │   ├── dashboard/      # 仪表盘模块
│   │   └── common/         # 公共（Prisma, 守卫, 日志, WebSocket）
│   ├── uploads/            # 上传文件 & 临时下载
│   └── ecosystem.config.js # PM2 配置
├── web-admin/              # Vue3 + Element Plus
│   └── src/views/
│       ├── dashboard/      # 数据看板
│       ├── tickets/        # 工单 CRUD
│       ├── devices/        # 设备管理
│       ├── users/          # 用户管理
│       └── map/            # 设备地图 (Leaflet)
├── mini-app/               # 微信小程序
│   └── pages/
│       ├── index/          # 首页
│       ├── ticket-*/       # 工单相关
│       ├── device-*/       # 设备相关
│       ├── map/            # 设备地图 (wx.map)
│       └── profile/        # 个人中心
├── certs/                  # SSL 证书
│   ├── server.crt          # 自签证书 (CN=119.91.254.218)
│   └── server.key
├── memory/                 # 项目记忆文件
│   ├── MEMORY.md           # 长期记忆
│   ├── YYYY-MM-DD.md       # 每日记录
│   └── HANDOVER.md         # Agent 交接说明
├── deploy/                 # 部署配置
│   ├── deploy.sh           # 自动部署脚本
│   ├── nginx.conf          # Nginx 配置
│   └── gen-cert.sh         # 生成自签证书
├── logs/                   # PM2 日志
└── .gitignore
```

## 快速开始

### 环境要求

- Node.js >= 18
- PostgreSQL >= 14 (绑定 localhost)
- 微信开发者工具

### 1. 数据库准备

```bash
sudo -u postgres psql
CREATE USER tianwang WITH PASSWORD 'tianwang123';
CREATE DATABASE tianwang_ticket OWNER tianwang;
\q
```

### 2. 后端

```bash
cd server
npm install
cp .env.example .env  # 编辑配置
npx prisma migrate dev --name init
npx prisma generate
npm run db:seed
npm run start:dev
```

API: `http://localhost:3000/api`
文档: `http://localhost:3000/api/docs`

### 3. Web 后台

```bash
cd web-admin
npm install
npm run dev
```

访问: `http://localhost:8080`

### 4. 微信小程序

用微信开发者工具导入 `mini-app/` 目录。

⚠️ **API 地址**: `app.js` 中 `API_BASE` 已配置为 `https://119.91.254.218/api`

⚠️ **真机调试**: 需要在手机上安装自签证书 (`certs/server.crt`)，详见下方 SSL 配置章节。

### 5. HTTPS / SSL 配置

服务器使用自签证书 (10年有效期)，位于 `certs/` 目录。

**Nginx 配置** (`/etc/nginx/conf.d/tianwang.conf`):
- 80 端口: `/api/` 和 `/socket.io/` 直接代理到后端 (3000)，其他请求 301 跳转 HTTPS
- 443 端口: HTTPS 全功能，代理 API + 静态文件

**手机安装证书 (iOS)**:
1. 浏览器下载 `http://119.91.254.218/uploads/tianwang.crt`
2. 设置 → 已下载的描述文件 → 安装
3. 设置 → 通用 → 关于本机 → 证书信任设置 → 开启完全信任

**手机安装证书 (Android)**:
1. 下载 `.crt` 文件
2. 设置 → 安全 → 加密与凭据 → 安装证书 → CA 证书

**已知限制**:
- Let's Encrypt 无法申请 — 腾讯云安全组拦截了 LE 验证服务器
- 如需正规证书，需绑定域名 + DNS-01 挑战或购买商业证书
- 微信后台不接受 HTTP 或纯 IP 地址作为合法域名

## 默认账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123 |
| 主管 | manager | manager123 |
| 技术员 | tech01 | tech123 |

## 功能清单

### ✅ 已完成
- [x] NestJS 模块化架构
- [x] Prisma + PostgreSQL
- [x] JWT 认证 + 角色权限 (ADMIN/MANAGER/TECHNICIAN/VIEWER)
- [x] 工单全生命周期（创建→指派→处理→完成→关闭→重开）
- [x] 建设工单 4 步流程（基础→放线→立杆→安装调试）
- [x] 设备管理 + 经纬度 + 设备状态自动联动
- [x] 用户管理
- [x] 数据看板
- [x] **设备地图** (Web: Leaflet / 小程序: wx.map)
- [x] **设备名联想搜索** + 地图定位
- [x] **Winston 日志** (按日轮转, 30 天保留)
- [x] **PM2 进程管理** + 健康检查
- [x] **HTTPS** (自签证书 + Nginx 反代)
- [x] **自动部署脚本** (deploy.sh)
- [x] **Git 版本管理**
- [x] Swagger API 文档
- [x] WebSocket 实时通知
- [x] 小程序位置打卡 + 拍照水印
- [x] 小程序设备管理 (列表/详情/创建)
- [x] 小程序工单"我的"快捷筛选

### 待扩展
- [ ] 正规 SSL 证书 (需域名)
- [ ] 工单报表导出 (PDF/Excel)
- [ ] 设备在线监控告警
- [ ] 微信模板消息推送
- [ ] PM2 集群模式
- [ ] 数据库备份策略
- [ ] 操作审计日志增强
- [ ] 多租户支持

## 常用命令

```bash
# 查看后端状态和日志
pm2 status
pm2 logs tianwang-api --lines 50

# 编译后端
cd server && ./node_modules/.bin/tsc && pm2 restart tianwang-api

# 编译前端
cd web-admin && npm run build

# 数据库操作
sudo -u postgres psql -d tianwang

# Nginx
nginx -t && nginx -s reload

# 给小程序开发者打包下载
cd /opt/tianwang-ticket
cp -r mini-app 用户目录名
tar czf server/uploads/mini-app-时间戳.tar.gz 用户目录名/
rm -rf 用户目录名
# 下载链接: http://119.91.254.218/uploads/mini-app-时间戳.tar.gz
```

## API 文档

启动后访问 `http://localhost:3000/api/docs` 查看 Swagger 文档。

## 部署

```bash
# 自动部署（拉代码 + 构建 + 重启）
bash deploy/deploy.sh git@github.com:your-org/tianwang-ticket.git main

# PM2 管理
pm2 start ecosystem.config.js
pm2 monit
pm2 logs tianwang-api
```

## 开发注意事项

1. **小程序 WXML**: 不支持复杂三元表达式，必须在 JS 中预处理
2. **文件编码**: 服务器上有 Windows 换行符风险，用 `dos2unix` 处理
3. **路由顺序**: `@Get(':id')` 必须放在具体路由后面
4. **Prisma 必填字段**: schema 中非可选字段在 create 时必须传值
5. **地图瓦片**: 使用后端代理，不直接请求高德/OSM
6. **打包给用户**: 确认用户本地目录名，URL 加时间戳防缓存
7. **SSH 操作**: 用 Python SSH_ASKPASS，不用 pexpect (会损坏文件)
8. **文件修改**: 在服务器上写脚本修改，不要来回传内容
