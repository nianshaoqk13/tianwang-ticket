# MEMORY.md - 永久记忆

> 这些是血的教训。每次写代码前必须先查这个文件。

## 数据库 Schema（已确认，不要猜）

### order_photos 表
- 列名：`id`, `order_id`, `user_id`, `photo_url`, `watermark_info`, `created_at`
- ⚠️ **是 `order_id` 不是 `work_order_id`！** 2026-04-15 已犯此错

### work_orders 表
- 列名：`id`, `title`, `description`, `type`, `status`, `priority`, `assignee_id`, `creator_id`, `deadline`, `device_id`, `install_stage`, `address`, `lat`, `lng`, `remark`, `created_at`, `updated_at`, `completed_at`

### devices 表
- 列名：`id`, `name`, `device_type`, `status`, `area`, `address`, `lat`, `lng`, `location_photo`, `created_at`, `updated_at`
- `status` 值：`normal`, `fault`, `repairing`
- `area` 值：固定3个 `广安区`, `岳池县`, `经开区`

### users 表
- 列名：`id`, `name`, `phone`, `password`, `role`, `status`, `last_lat`, `last_lng`, `last_location_time`, `created_at`
- `role` 值：`admin`, `employee`

## 编码规范（违反必崩）

1. **永远不要用 PowerShell 处理含中文/特殊字符的文件** — 用 `write` 工具写文件或 Node.js 脚本
2. **不要把复杂 JS 放在 PowerShell `-e "..."` 里** — 写 `.js` 文件再执行
3. **每次修改 JS 后必须 `node -c` 验证语法**
4. **微信小程序 WXSS 不支持 `vh`/`vw`/`position:sticky`** — 用 `%` 或 `rpx`
5. **微信小程序 Canvas 2D API 兼容性差** — 优先用旧版 `canvas-id` + `wx.createCanvasContext`
6. **腾讯地图 MultiMarker 的 `content` 字段不支持 HTML 渲染** — 用 `styleId` + `MarkerStyle`

## 微信小程序经验

1. `wx:elif` 在某些版本可能不安全 → 用嵌套 `wx:if` 代替
2. WXML 标签必须平衡（view open = close），每次改完检查
3. `chooseImage` 是旧 API 但兼容性最好
4. canvas 画水印后 `ctx.draw()` 需要回调才能导出，加 500ms delay 更稳
5. `[Babel] Cannot find module 'fs'` 通常是开发者工具缓存损坏 → 清除缓存或重启工具

## 腾讯地图（Web端 JS API）

1. `MultiMarker` 不能用 HTML 做 content → 显示为纯文本
2. 用 `styleId` + `MarkerStyle` 定义多种颜色标记（normal/fault/repairing）
3. 筛选时必须 `mapMarkerLayer.setMap(null)` 销毁旧层再建新层，`setMarkers([])` 无效
4. `TMap.InfoWindow` 用于点击标记弹出信息窗口

## API 字段对应关系（前后端必须一致）

| 后端返回 | 前端模板引用 | 备注 |
|---------|------------|------|
| `online_users` | 不要写 `online_employees` | 2026-04-15 已犯此错 |
| `data` 数组直接返回 | 不要假设有 `warning_parts`/`stock_warnings` | 用 `\|\| []` 防御 |
| `order_id` | 不要写 `work_order_id` | order_photos 表 |

## 服务管理

- 当前服务 session: 记得重启后更新
- 重启流程：kill 旧进程 → 启动新进程 → 验证 API → 通知用户
- **改了 server.js 必须重启服务**
- LAN IP: `192.168.1.2`（手机真机用）
- 腾讯地图 Key: `W7LBZ-M2UWJ-3NZFP-XIIYA-2ZNV6-KUBDK`

## 工作纪律

1. **改代码前先查这个文件** — 避免重复犯错
2. **改一个修一个** — 不要一次改太多导致互相影响
3. **改完必须验证** — 语法检查 + API 测试 + 重启服务
4. **不确定的字段名/列名 → 先查数据库** — `PRAGMA table_info(表名)`
5. **不要猜测，要确认** — 宁可多花30秒查，不要花10分钟修
6. **改了A端也要改B端** — 小程序改了设备类型→项目名称，web端也必须同步改！不能只改一半
7. **新增功能要确认实际生效** — 不能只写代码不验证结果，比如写入了 renderProjectManager 但没加按钮去调用它
8. **Python 脚本用 SFTP 写服务器文件时，避免 heredoc 嵌套** — SFTP `open()` + `write()` 更可靠，heredoc 中的引号转义极易出错
9. **Paramiko SFTP socket 断裂** — 频繁 `open_sftp`/写多个文件会导致 `Socket is closed`，尽量用单条 SSH heredoc 命令完成所有操作，或每次操作重新 `connect()`

## Paramiko/SSH 操作经验（2026-04-21 血泪总结）

### SFTP vs SSH heredoc
- `sftp.file()` 写文件可行，但连续多次操作后 socket 易断
- **推荐：纯 SSH `exec_command` + heredoc**，把 Python 脚本内容通过 heredoc 传给服务器
- heredoc 中用 `'PYEOF'`（加引号）防止本地变量展开
- heredoc 中避免嵌套单/双引号 → 用字符串拼接或 SFTP 写 `.py` 文件

### Python heredoc 嵌套引号问题
- PowerShell 中 f-string 的单引号嵌套极易报 SyntaxError
- **解决方案：用 `sftp.file()` 写 `.py` 到 `/tmp/`，再用 `run('python3 /tmp/xxx.py')` 执行**
- 每个独立脚本重新 `connect()` 避免 socket 问题

### 微信小程序 API（2026-04-21）
- `submit_audit` 用 JSON 格式 `{"version": "2.0.1"}`，Content-Type: application/json
- 返回 `47001 data format error` → 可能是小程序通过**第三方平台管理**，普通 API 不可用
- 返回 `86000 should be called only from third party` → 确认是第三方平台小程序
- 第三方平台的小程序必须通过第三方平台后台或 mp.weixin.qq.com 手动提交审核
- `requiredPrivateInfos` 合法值：`getLocation`, `chooseLocation`, `onLocationChange` 等，**不含 `openLocation`**
- `getcategory` 和 `getqrcode` 在第三方平台小程序上返回 `40066 invalid url`
- **AppSecret**: `f8c4b3e4617937fccb94fc2ac676f82e`（2026-04-21 用户确认）

## 微信小程序发布流程（2026-04-21 总结）

### miniprogram-ci 上传
- 命令：`NODE_PATH=/usr/local/lib/node_modules node upload.js`（服务器上）
- 上传前：`sed -i 's/"urlCheck": false/"urlCheck": true/' project.config.json`
- 上传后：`sed -i 's/"urlCheck": true/"urlCheck": false/' project.config.json`
- 私钥：`/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key`
- AppID: `wx7dfb1f347ecbb518`
- **小程序 .js 文件不能包含 TypeScript 语法**（`: type` 注解、`<T>` 泛型、`as` 断言）→ miniprogram-ci 的 Babel 编译器会拒绝

### 提交审核
- 该小程序是**第三方平台管理**，API 提交审核不可用（返回 47001/86000）
- 必须通过 mp.weixin.qq.com 手动提交，或第三方平台后台提交
- 位置权限申请也需要在 mp.weixin.qq.com 后台操作

### app.json 注意事项
- `__usePrivacyCheck__: true` → 启用隐私协议弹窗
- `requiredPrivateInfos` → 声明需要的隐私接口，**必须是合法值**
- `permission` → `scope.userLocation` 和 `scope.camera` 需要描述文字
- **永远不要用 sed 修改 JSON** → 用 `python3 json.load/dump` 或直接 SFTP 重写整个文件
- sed 改 JSON 容易导致尾逗号、重复键、引号损坏等不可逆问题

## WXML/JS 对齐检查清单

每次改 WXML 或 JS 时必须确认：
- WXML 引用的变量 (`{{xxx}}`) 在 JS data 中有定义
- WXML 的 `bindinput/bindchange` 对应的函数在 JS 中存在
- picker 的 `range` 数组格式和 `range-key`（如果用了）与数据结构匹配
- 状态值用中文 map 显示（如 `statusMap: {normal:'正常'}`）
- WXSS 中每个 class 都有定义，不要遗漏

## 小程序页面对齐事故记录

### devices.wxml + devices.js（2026-04-15）
- WXML 用 `{{form.name}}` + `onInput`，JS 没有 form 对象和 onInput → 输入无效
- WXML 用 `range-key="label"`，JS 是字符串数组无 .label → 显示 undefined
- WXML 引用 `statusMap`、`typeMap`，JS data 中未定义 → 状态显示英文
- CSS 缺少 `.device-tags`、`.area-tag`、`.filter-bar2`、`.map-btn` → 排版重叠
- JS 缺少 `onAreaChange`、`goMap` → 区域筛选和地图按钮无效

## Vue3 前端经验（天网运维管理系统）

### ⚠️ Vite 默认 style.css 会破坏 UI 框架（2026-04-17）
- ite create 生成的 style.css 包含深色主题、居中布局、限宽 1280px
- **立即删除或替换** Vite 默认 CSS，否则 Element Plus / Ant Design 全部样式失效
- 修复：#app { max-width: none; text-align: left; margin: 0; padding: 0; } + ody { background: #f0f2f5; }

### 前端文件命名约定
- Vite + Vue Router 在 Windows 上不区分大小写，但 Linux 是区分的
- 路由 import('../views/Devices.vue') 在服务器上找不到 devices.vue（小写）
- **统一用大写 PascalCase**：Devices.vue、OrderDetail.vue、DeviceMap.vue

### 腾讯地图 Web JS API
- SDK URL: https://map.qq.com/api/gljs?v=2.exp&key=W7LBZ-M2UWJ-3NZFP-XIIYA-2ZNV6-KUBDK
- 中心点: TMap.LatLng(30.45, 106.63)（广安）
- Marker 不能用 HTML content — 需要用纯文本/简单 div
- InfoWindow 弹窗需先 create 再 open，或用 TMap.InfoWindow({ map, position, content })

### 前后端字段映射
- 后端返回 deviceType，前端期望 device_type → 后端 service 做 mapDevice()
- 状态值映射：NORMAL→normal、FAULT→fault、REPAIRING→repairing（后端存大写，返回小写）
- 工单状态：pending/in_progress/completed/assigned/cancelled（小写英文）
- 设备区域值：广安区/岳池县/经开区（中文）
