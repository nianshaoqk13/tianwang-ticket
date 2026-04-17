# 天网维护工单系统

> 天网视频监控设备维护工单管理平台 — 微信小程序 + Web 管理后台

## 架构

```
┌──────────────────────────────────────────────────┐
│  微信小程序 (原生)    │  Web 后台 (Vue3 + Element Plus) │
├──────────────────────┴────────────────────────────┤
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
| 小程序 | 原生微信小程序 |
| 进程管理 | **PM2** |
| 日志 | **Winston** (按日轮转) |
| HTTPS | Nginx 反向代理 + SSL |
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
│       ├── map/            # 设备地图 (wx.map)
│       └── profile/        # 个人中心
├── deploy/                 # 部署配置
│   ├── deploy.sh           # 自动部署脚本
│   ├── nginx.conf          # Nginx 配置
│   └── gen-cert.sh         # 生成自签证书
└── .gitignore
```

## 快速开始

### 环境要求

- Node.js >= 18
- PostgreSQL >= 14 (绑定 localhost)
- 微信开发者工具

### 1. 数据库准备

```bash
# 创建数据库和用户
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

### 5. HTTPS 配置

```bash
# 生成自签证书
bash deploy/gen-cert.sh

# 重启后端，自动加载 HTTPS
npm run start:dev
```

生产环境用 Nginx: `bash deploy/deploy.sh`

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
- [x] JWT 认证 + 角色权限
- [x] 工单全生命周期（创建→指派→处理→完成→关闭→重开）
- [x] 设备管理 + 经纬度
- [x] 用户管理
- [x] 数据看板
- [x] **设备地图** (Web: Leaflet / 小程序: wx.map)
- [x] **设备名联想搜索** + 地图定位
- [x] **Winston 日志** (按日轮转, 30 天保留)
- [x] **PM2 进程管理** + 健康检查
- [x] **HTTPS** (自动加载证书 + Nginx 配置)
- [x] **自动部署脚本** (deploy.sh)
- [x] **Git 版本管理**
- [x] Swagger API 文档
- [x] WebSocket 实时通知
- [x] 小程序位置打卡

### 待扩展
- [ ] 工单报表导出
- [ ] 设备在线监控告警
- [ ] 微信模板消息推送
- [ ] PM2 集群模式

## API 文档

启动后访问 `http://localhost:3000/api/docs` 查看 Swagger 文档。

## 部署

```bash
# 自动部署（拉代码 + 构建 + 重启）
bash deploy/deploy.sh git@github.com:your-org/tianwang-ticket.git main

# 生成 SSL 证书
bash deploy/gen-cert.sh

# PM2 管理
pm2 start ecosystem.config.js
pm2 monit
pm2 logs tianwang-api
```
