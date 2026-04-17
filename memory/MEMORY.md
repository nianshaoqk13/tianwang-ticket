# MEMORY.md - 长期记忆

## 天网维护工单系统

用户有一个天网视频监控设备维护工单管理系统，部署在腾讯云服务器上。

### 服务器
- IP: 119.91.254.218（TencentOS Server 4.4）
- 项目路径: `/opt/tianwang-ticket/`
- 后端编译用 `./node_modules/.bin/tsc`（`nest` CLI 不在 PATH 中）
- 密码登录方式（首次连接需手动开启 sshd 密码认证）

### 技术栈
- 后端: NestJS + TypeScript + Prisma + PostgreSQL
- 前端管理: Vue3 + Element Plus + ECharts + Leaflet
- 小程序: 微信小程序原生
- 部署: PM2 + nginx + HTTPS

### 项目结构
```
/opt/tianwang-ticket/
├── server/          # NestJS 后端（PM2 管理，端口 3000）
├── web-admin/       # Vue3 管理后台（nginx 托管）
├── mini-app/        # 微信小程序
├── deploy/          # 部署配置
├── certs/           # SSL 证书
└── logs/            # PM2 日志
```

### 已完成功能
- 报表中心（工单报表 + 员工报表 + CSV 导出）
- 设备管理改造（状态自动联动、CSV导入、分类选择）
- 建设工单4步流程（基础→放线→立杆→安装调试，每步拍照水印）
- 工单创建设备联想搜索
