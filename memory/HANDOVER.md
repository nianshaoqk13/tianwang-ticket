# 天网工单系统 - Agent 交接文档

> 📅 生成时间：2026-04-23 11:33
> 🔧 本次 session 覆盖时间：2026-04-23 10:44 ~ 11:33

---

## 本次 session 做了什么

### 1. 后端 Bug 修复（关键）

**工单完成后设备状态不同步** — 这是最严重的 bug：
- `tickets.service.ts` 的 `complete()` 方法漏了 `syncDeviceStatus()` 调用
- 导致工单完结后，设备永远卡在 MAINTENANCE 或 FAULT 状态
- `completeStep()` 建设工单同理，也漏了
- 同时修复了数据库中 5 台已卡住的设备（手动执行了 syncDeviceStatus 脚本）

**微信登录自动创建账号** — `auth.service.ts`：
- 首次微信登录自动创建 `wx_xxx` 临时账号（role=TECHNICIAN），不再返回 needsBinding
- 绑定已有账号时，允许从临时 wx_ 账号转移 openid 到正式账号
- 转移后自动禁用旧的 wx_ 账号（isActive=false）
- 增加了微信 API 错误详细日志（errcode + errmsg）

### 2. Web 前端修复

**地图页面** (`web-admin/src/views/map/Index.vue`)：
- 工具栏高度压缩：padding 10px→6px，搜索框宽度 220→180
- 数量显示加文字标签："在线 5"、"故障 3"、"离线 2"
- 状态筛选 class 绑定修复：`{{ }}` → `:class`（Vue3 语法，之前高亮不生效）
- 新增"查看工单"按钮：点击设备后如有活跃工单，显示绿色工单卡片可跳转

**工单列表** (`web-admin/src/views/tickets/List.vue`)：
- 去掉"待审核"状态筛选选项
- 新增类型筛选下拉（故障维修/定期维护/新建建设等）
- 修复模板结构（dialog 嵌在 table-column 里的严重 bug）
- 类型列加了 tag 样式，NEW_BUILD 用 warning 色

### 3. 小程序修复

**登录页** (`mini-app/pages/login/login.js + login.wxml`)：
- 微信登录后如果是临时账号，弹窗提醒绑定已有系统账号
- 绑定弹窗内可输入系统账号密码，绑定后跳转首页
- "稍后再说"可跳过绑定直接进入

**Profile 页** (`mini-app/pages/profile/profile.wxml + profile.wxss`)：
- 临时账号（wx_开头）显示橙色提示条："⚠️ 临时账号，点击绑定已有系统账号"
- 点击跳转绑定弹窗

**工单列表** (`mini-app/pages/ticket-list/ticket-list.js`)：
- 去掉"待审核"筛选
- 新增"🔧 新建"筛选（按 type=NEW_BUILD 筛选）

**拍照临时文件清理**（三个页面）：
- `ticket-create.js` / `ticket-steps.js` / `ticket-detail.js`
- 去掉 `wx.setStorageSync` 缓存照片路径
- 删除照片时 `wx.getFileSystemManager().unlink()` 清理临时文件
- 提交工单/步骤后清理所有临时文件
- 页面 onUnload 时清理残留临时文件

### 4. 数据库修复

- 修复了 5 台卡在 MAINTENANCE 状态的设备（已恢复 ONLINE）
- 脚本逻辑：找到所有没有活跃工单但状态不是 ONLINE 的设备，批量恢复

---

## 版本记录

| 版本 | 端 | 内容 |
|------|------|------|
| v2.5.2 | 小程序 | 工单筛选优化+微信登录修复+设备状态同步+地图UI修复 |
| v2.5.3 | 小程序 | 拍照临时文件自动清理 |
| - | Web | 已编译部署，无版本号 |
| - | 后端 | 已编译重启，无版本号 |

---

## 已知未完成的事项

1. **微信登录的 openid 隐私问题** — 当前 auto-create 时 openid 的前8位用作用户名的一部分，理论上可被管理员看到。如果需要更安全，可以改成纯随机用户名。
2. **工单详情的"提交完成"对话框** — 目前只有文字输入框，没有拍照和定位功能。如果需要和小程序一致的完成流程，需要增强。
3. **地图页面的设备详情面板** — 现在有了"查看工单"按钮，但工单卡片的样式还可以进一步优化（比如显示工单优先级、指派人等）。
4. **小程序的 profile 页面** — 绑定弹窗的 UX 还可以优化，比如绑定成功后刷新页面数据。

---

## 关键经验教训（踩坑记录）

### SSH 连接
- 服务器密码含特殊字符 `bE9=Nc{fX:3eBw,n`，直接用 ssh 命令会因 `{` 和 `:` 出问题
- **解决方案**：已配好 SSH key 免密登录，直接 `ssh root@119.91.254.218` 即可
- 如果 key 失效，用 pexpect 库交互式输入密码

### Vue3 语法
- Vue3 的 class 绑定不能用 `{{ }}`，必须用 `:class="['sf-item', condition ? 'active' : '']"`
- 这个 bug 导致地图页面的状态筛选高亮一直不生效

### tickets.service.ts 的 syncDeviceStatus
- 凡是改变工单状态的方法，**必须**在最后调用 `syncDeviceStatus(deviceId)`
- 已有的 `assign()`、`start()`、`close()`、`reopen()`、`claim()` 都有
- 但 `complete()` 和 `completeStep()` 之前漏了，这是设备状态卡住的根因
- **教训**：新增工单状态变更方法时，一定要同步调用 syncDeviceStatus

### 微信小程序临时文件
- `wx.chooseMedia` 返回的 tempFilePath 是临时文件，WeChat 会在会话结束后清理
- 但 `addWatermark` 通过 canvas 生成的新临时文件不会自动清理
- `wx.setStorageSync` 缓存照片路径会让临时文件一直保留
- **正确做法**：用 `wx.getFileSystemManager().unlink()` 主动清理

### miniprogram-ci
- 全局安装在 `/usr/local/bin/miniprogram-ci`
- 私钥路径：`/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key`
- 上传命令：`miniprogram-ci upload --project ./mini-app --private-key-path ./certs/private.wx7dfb1f347ecbb518.key --appid wx7dfb1f347ecbb518 --desc "描述" --version 版本号`
- preview 的二维码生成不太稳定，上传是可靠的

### Web 前端编译
- `cd /opt/tianwang-ticket/web-admin && npm run build`
- 产物在 `web-admin/dist/`，nginx 直接 serve
- 有 chunk size warning 但不影响功能

### 后端编译
- `cd /opt/tianwang-ticket/server && ./node_modules/.bin/tsc && pm2 restart tianwang-api`
- 编译无输出表示成功
- PM2 restart 后健康检查端点：`curl http://localhost:3000/api/health`

---

## 文件清单（本次修改的文件）

### 后端
- `/opt/tianwang-ticket/server/src/tickets/tickets.service.ts` — complete() 和 completeStep() 加了 syncDeviceStatus
- `/opt/tianwang-ticket/server/src/auth/auth.service.ts` — 微信登录自动创建+绑定转移+错误日志

### Web 前端
- `/opt/tianwang-ticket/web-admin/src/views/map/Index.vue` — 地图页面全面修复
- `/opt/tianwang-ticket/web-admin/src/views/tickets/List.vue` — 工单列表筛选优化+模板修复

### 小程序
- `/opt/tianwang-ticket/mini-app/pages/login/login.js` — 微信登录+绑定流程
- `/opt/tianwang-ticket/mini-app/pages/login/login.wxml` — 登录页模板
- `/opt/tianwang-ticket/mini-app/pages/profile/profile.wxml` — 临时账号提示条
- `/opt/tianwang-ticket/mini-app/pages/profile/profile.wxss` — 提示条样式
- `/opt/tianwang-ticket/mini-app/pages/ticket-list/ticket-list.js` — 筛选优化
- `/opt/tianwang-ticket/mini-app/pages/ticket-create/ticket-create.js` — 临时文件清理
- `/opt/tianwang-ticket/mini-app/pages/ticket-steps/ticket-steps.js` — 临时文件清理
- `/opt/tianwang-ticket/mini-app/pages/ticket-detail/ticket-detail.js` — 临时文件清理
- `/opt/tianwang-ticket/mini-app/project.config.json` — 版本号 2.5.3

---

## 给下一个 Agent 的建议

1. **读 MEMORY.md** — 项目架构、已知问题、SSH 方式全在里面
2. **SSH 已配好 key** — 直接 `ssh root@119.91.254.218` 即可，不需要密码
3. **改工单状态时一定要调 syncDeviceStatus** — 这是最容易漏的
4. **Vue3 模板用 `:class` 不用 `{{ }}`** — 踩过坑了
5. **小程序上传用 miniprogram-ci** — 全局已安装，私钥在 certs 目录
6. **用户会同时提多个 bug** — 用子 agent 并行处理
7. **拍照临时文件记得清理** — 用 unlink 主动删除
8. **编译后端用 tsc + pm2 restart** — 编译前端用 npm run build
