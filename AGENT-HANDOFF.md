# 天网工单系统 — Agent 交接文档

> 生成时间：2026-04-21 23:10 | 上一任 Agent：编程狗 | 项目状态：进行中

---

## 一、项目概览

**天网工单管理系统** — 用于管理广安市天网监控设备的安装、维护和巡检。

### 技术栈
| 层 | 技术 |
|---|------|
| 后端 | NestJS + Prisma + PostgreSQL |
| Web 管理端 | Vue3 + Element Plus + Vite |
| 小程序端 | 原生微信小程序 |
| 服务器 | CentOS, PM2 管理 |
| 域名 | `yxtx.setbug.cn`（HTTPS），下载 `http://yxtx.setbug.cn/uploads/` |

### 服务器信息
- **IP**: 119.91.254.218
- **用户**: root
- **密码**: bE9Nc{fX:3eBw,n
- **SSH 方式**: 仅用 Python paramiko（用户要求，不用 sshpass/pexpect）
- **项目路径**: `/opt/tianwang-ticket/`
- **数据库**: PostgreSQL `tianwang` / `tianwang123` @ localhost:5432
- **PM2**: `pm2 restart tianwang-api`

### 编译命令
- 后端: `cd /opt/tianwang-ticket/server && ./node_modules/.bin/tsc && pm2 restart tianwang-api`
- 前端: `cd /opt/tianwang-ticket/web-admin && npm run build`
- 小程序打包: `cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-$(date +%Y%m%d-%H%M).tar.gz mini-app/`

### 关键 ID
| 对象 | 值 |
|------|-----|
| 小程序 AppID | `wx7dfb1f347ecbb518` |
| 小程序 AppSecret | `f8c4b3e4617937fccb94fc2ac676f82e` |
| miniprogram-ci 私钥 | `/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key` |
| 腾讯地图 Key | `W7LBZ-M2UWJ-3NZFP-XIIYA-2ZNV6-KUBDK` |
| 林鹏 user_id | `434bdcdb-d1f4-4512-9203-00d42177a9d0` |
| 符浩(new) user_id | `aa62bac0-30e3-4e06-9881-340248455f4d` |
| 符浩(old/废弃) | `dc2c6fcb-808a-4131-871f-716a358c8ffa` |

---

## 二、当前系统状态

### 数据统计
- 设备总数: ~1452（1030 ONLINE, 420 OFFLINE, 1 FAULT, 1 MAINTENANCE）
- NEW_BUILD 工单: 424 条（林鹏 238, 符浩 186）
- 设备分类: `cat-yuechi-2025`（2025天网新建, 岳池县）
- 用户: admin + 林鹏 + 符浩(new)

### 工单步骤流程（NEW_BUILD 类型）
```
step1(立杆) → step2(接电) → step3(装设备) → step4(调试) → completed
```

### 小程序当前版本
- **已上传**: v2.0.1（含隐私协议页面 + 位置权限声明 + 隐私检查）
- **审核状态**: 未提交（该小程序是第三方平台管理，API 提交不可用，需用户手动在 mp.weixin.qq.com 提交）

---

## 三、已完成的工作（2026-04-15 ~ 2026-04-21）

### 2026-04-15 ~ 2026-04-20（前序 Agent 完成）
1. ✅ 导入 420 台岳池县 2025 新建设备
2. ✅ 创建 420 条 NEW_BUILD 工单
3. ✅ 修改 step3 立杆类型选项（立杆完成/抱杆/壁挂）
4. ✅ 添加抱杆周长/支臂长度字段
5. ✅ 修复 Web 用户创建 phone 空值
6. ✅ 创建林鹏用户账号
7. ✅ 回填 Excel 中的步骤进度数据（step3_remark 182条, step2_remark 15条, step3完成 3条）

### 2026-04-21（本轮完成）
1. ✅ Excel 负责人校验 — 对比 401 行 Excel 与数据库，修正 3 个错误
2. ✅ 空-负责人工单统一设为林鹏 — 84 条旧符浩(dc2c6fcb) + 1 条 null → 林鹏
3. ✅ 地图页性能优化（2轮）
   - Round 1: 轻量 API + 客户端网格聚合
   - Round 2: **服务端网格聚合**（devices > 150 时自动聚合为 ~500m 网格，返回 `_cluster: true` 对象）
4. ✅ 创建聚合标记图标（蓝/红/灰圆圈 PNG）
5. ✅ 修复小程序 .js 中的 TypeScript 语法（`const params: any` 等）
6. ✅ 小程序 v2.0.0 正式版上传
7. ✅ 创建隐私协议页面 + 修复 app.json（被 sed 损坏后用 SFTP 完全重写）
8. ✅ 小程序 v2.0.1 上传（隐私协议+位置权限）
9. ✅ 微信 API 提交审核尝试 → 确认是第三方平台小程序，API 不可用

### Git Commits（本轮）
| Commit | 说明 |
|--------|------|
| `11a96a5` | 地图页性能优化 |
| `b988cce` | 建设工单空负责人统一设为林鹏 |
| `bf4871b` | 地图服务端聚合+负责人修正 |
| `f111508` | 移除TypeScript语法+上传v2.0.0 |
| `152c4d8` | 添加隐私协议页面 |
| `4767d15` | requiredPrivateInfos修复 |
| `0e3d92d` | 重写app.json+上传v2.0.1 |
| `807690a` | 更新MEMORY.md+日志 |

---

## 四、待办事项（优先级排序）

### 🔴 高优先级

#### 1. Step1-only → Step2 工单状态更新
- **背景**: Excel 中有部分工单 step1 已完成但系统里 step 还是 1，需要批量更新
- **SQL 逻辑**: 根据 Excel 数据，将已完成 step1 的工单 `install_stage` 从 1 更新为 2
- **注意**: 之前因 SFTP socket 错误失败，需要重新执行
- **相关文件**: Excel `20260421-172456-b1121dac-95f-岳池2025电信天网进度.xlsx`

#### 2. 用户手动提交 v2.0.1 审核
- **需要用户操作**: 登录 mp.weixin.qq.com → 版本管理 → v2.0.1 → 提交审核
- **原因**: 第三方平台管理的小程序，API 提交审核返回 47001/86000
- **位置权限**: 如果审核提示需要申请 `wx.getLocation`，在开发管理 → 接口设置中申请

### 🟡 中优先级

#### 3. Web 端 Step3 表单新增字段
- 需要添加：**支臂长度**、**法兰角度**、**箱子方向** 字段
- 对应小程序端 step3 已有的字段
- 前后端都要改：后端 DTO、前端表单、数据库 schema（如果 Prisma schema 没有这些字段的话）

#### 4. 现场测量输入字段（等待用户截图）
- **阻塞**: 需要用户提供「现场测量」页面的截图
- 用途：确认实际有哪些输入字段，是否需要新增

### 🟢 低优先级

#### 5. 接电位置数据导入
- **阻塞**: 需要用户提供包含接电位置数据的 CSV 文件路径
- 数据量：Excel 中约 15 条 step2_remark 数据

#### 6. 其他可能的需求
- Web 用户创建 bug（之前测试 API 可用但前端可能有问题）
- 小程序包大小优化（当前 ~120KB，还行）

---

## 五、核心经验与踩坑（必读）

> ⚠️ **这是血和泪换来的，改代码前必须先看！**

### 服务器操作规范
1. **永远不要用 PowerShell 处理含中文/特殊字符的文件** → 用 `write` 工具写文件
2. **永远不要用 sed 修改 JSON 文件** → 用 `python3 json.load/dump` 或 SFTP 完全重写
3. **Paramiko SFTP 频繁操作会 socket 断裂** → 用单条 SSH heredoc 或每次 reconnect
4. **推荐做法**: 用 `sftp.file()` 写 `.py` 到 `/tmp/`，再用 `run('python3 /tmp/xxx.py')` 执行
5. **heredoc**: 用 `'PYEOF'`（加引号）防展开，避免嵌套引号

### 微信小程序
6. **小程序 .js 不能含 TypeScript 语法**（`: type` 注解、`<T>` 泛型、`as` 断言）→ miniprogram-ci 会拒绝
7. **`requiredPrivateInfos` 合法值不含 `openLocation`**，只有 `getLocation`、`chooseLocation` 等
8. **WXSS 不支持 `vh`/`vw`/`position:sticky`** → 用 `%` 或 `rpx`
9. **Canvas 2D API 兼容性差** → 优先用旧版 `canvas-id` + `wx.createCanvasContext`
10. **小程序打包前必须清 CRLF**: `find mini-app -name '*.xml' -exec sed -i 's/\r$//' {} +`

### 数据库与 API
11. **`order_photos` 表是 `order_id` 不是 `work_order_id`！**
12. **后端返回 `online_users`，前端不要写 `online_employees`**
13. **后端存大写状态（NORMAL/FAULT/REPAIRING），返回小写（normal/fault/repairing）**
14. **不确定的字段名 → 先查数据库**：`psql -U tianwang -d tianwang -c "\d 表名"` 或 Prisma schema

### 前端
15. **Vite 默认 style.css 会破坏 Element Plus 样式** → 立即删除或替换
16. **Vue 文件统一 PascalCase**（Devices.vue 不是 devices.vue）— Linux 区分大小写
17. **腾讯地图 MultiMarker 不支持 HTML content** → 用 `styleId` + `MarkerStyle`

### 通用工作纪律
18. **改一个修一个** — 不要一次改太多
19. **改完必须验证** — 语法检查 + API 测试 + 重启
20. **改了 A 端也要改 B 端** — 前后端/小程序 web 端必须同步
21. **每个改动都要 git commit**（中文 commit message）

---

## 六、关键文件索引

### 服务器上（/opt/tianwang-ticket/）
| 文件/目录 | 用途 |
|-----------|------|
| `server/` | NestJS 后端源码 |
| `web-admin/` | Vue3 前端源码 |
| `mini-app/` | 微信小程序源码 |
| `server/uploads/` | 上传文件（小程序包、图标等） |
| `certs/` | 证书（miniprogram-ci 私钥等） |
| `jyjx.md` | 踩坑记录（404 行） |
| `MEMORY.md` | 永久记忆 |
| `memory/` | 每日日志目录 |

### 本地工作区
| 文件 | 用途 |
|------|------|
| `MEMORY.md` | 永久记忆（已同步到服务器） |
| `jyjx.md` | 踩坑记录（404 条） |
| `memory/YYYY-MM-DD.md` | 每日日志 |

---

## 七、小程序发布 Checklist

```
□ 1. 确保代码无 TypeScript 语法（grep -r ':' *.js 检查）
□ 2. sed 切换 urlCheck: false → true
□ 3. NODE_PATH=/usr/local/lib/node_modules node upload.js
□ 4. 检查上传结果是否有 SUCCESS
□ 5. sed 切换 urlCheck: true → false
□ 6. 用户在 mp.weixin.qq.com 手动提交审核
□ 7. 审核通过后用户手动发布
□ 8. 打 tar 包: tar czf server/uploads/mini-app-日期.tar.gz mini-app/
□ 9. git commit
```

---

## 八、用户偏好

- **语言**: 中文
- **SSH 方式**: 仅 paramiko，不用 sshpass/pexpect
- **操作风格**: 不要问太多问题，直接做，做完验证并报告结果
- **改代码前查文件**: 避免 Memory.md 中记录的错误
- **Git**: 每个有意义的改动都要 commit（中文消息）
- **消息**: 不要发太多碎片消息，整合后一次性发

---

## 九、紧急联系

如果遇到无法解决的问题，可以直接问用户。用户偏好简短直接，不要过度解释。

---

_祝你好运，下一个 Agent。别犯 MEMORY.md 里记录的错误。_
