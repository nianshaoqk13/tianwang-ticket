# 天网工单系统 - 经验教训文档 (jyjx.md)

> 写给下一个接手的 agent：这份文档记录了项目开发过程中的坑和经验，希望能帮你少走弯路。

---

## 🔧 服务器操作经验

### SSH 连接
- **不要用 sshpass**（服务器上不可用），**不要用 pexpect**（会损坏文件）
- **用 Python paramiko**，服务器已预装：`python3 -c "import paramiko"` 即可
- SFTP 写文件比 heredoc 更可靠，避免转义和 EOF 冲突

### 文件修改原则
- **直接在服务器上改**，不要来回传文件
- **TypeScript 正则替换极易损坏文件**——建议重写整个文件而非部分替换
- 每次修改后：`cd server && ./node_modules/.bin/tsc` 编译 → `pm2 restart tianwang-api` → 测试

### 编译注意事项
- 后端入口在 `server/src/` 根目录，import 路径是 `./common/xxx` 不是 `../common/xxx`
- 编译成功无输出（静默），有错误才显示
- 前端 `cd web-admin && npm run build`，产物在 `web-admin/dist/`

---

## 🐛 已踩过的坑（按严重程度排序）

### 1. WXML 标签平衡（最高频坑）
微信开发者工具的编译错误**不显示文件名和行号**。排查方法：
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

### 2. Windows 换行符 (CRLF)
所有 `.wxml/.wxss/.js/.json` 文件必须是 LF：
```bash
find . -name '*.wxml' -exec sed -i 's/$//' {} +
find . -name '*.wxss' -exec sed -i 's/$//' {} +
find . -name '*.js' -exec sed -i 's/$//' {} +
find . -name '*.json' -exec sed -i 's/$//' {} +
```

### 3. switch-case 作用域冲突
同一个作用域内不能有两个 `const` 声明。用 `{}` 包裹每个 case：
```javascript
switch (step) {
  case 1: {
    const x = 1;
    break;
  }
  case 2: {
    const x = 2;  // 不加 {} 会报错
    break;
  }
}
```

### 4. 小程序打包与缓存
- 服务器目录：`/opt/tianwang-ticket/mini-app/`
- 打包：`cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-时间戳.tar.gz mini-app/`
- 下载链接：`http://yxtx.setbug.cn/uploads/mini-app-时间戳.tar.gz`（**HTTP不是HTTPS**）
- 每次必须换时间戳，防止浏览器缓存！
- 用户应"导入项目"而非覆盖目录

### 5. CORS 与 WebSocket
- 生产环境 CORS 应指定白名单，不要用 `origin: true`
- WebSocket 需要在 nginx 配置 `Upgrade` 和 `Connection` 头

### 6. Prisma 注意事项
- schema 中非可选字段 create 时必须传值
- `@map("column_name")` 映射数据库列名
- 修改 schema 后：`npx prisma generate`（不需要 migrate dev 因为用了 db push）
- `npx prisma db push` 同步 schema 到数据库

### 7. 工单流程状态机
```
PENDING → 指派 → ASSIGNED → 开始 → IN_PROGRESS → 提交 → PENDING_REVIEW → 关闭 → CLOSED
                                                                   ↑
                                                          REOPENED ←┘
```
- **NEW_BUILD 类型**有额外4步流程：基础→放线→立杆→安装调试
- 建设工单完成后也是 PENDING_REVIEW，不能直接通过 complete 接口跳过步骤
- 04-19 修复：之前建设工单可以绕过步骤直接 complete，现已封堵

### 8. JWT 和安全
- JWT_SECRET 在 `.env` 中配置，当前值较弱，建议更换
- CORS 白名单：`https://yxtx.setbug.cn`，`http://localhost:8080`，`http://localhost:5173`
- token 过期 7 天，前端 401 自动跳登录

---

## 📁 关键文件路径

| 文件 | 用途 |
|------|------|
| `server/src/app.module.ts` | 根模块，注册所有 controller 和 provider |
| `server/src/tickets/tickets.service.ts` | 工单核心逻辑（400+行） |
| `server/src/tickets/tickets.controller.ts` | 工单路由 |
| `server/src/devices/devices.service.ts` | 设备逻辑（含 CSV 导入） |
| `server/prisma/schema.prisma` | 数据库模型定义 |
| `server/.env` | 环境变量（数据库URL、JWT密钥等） |
| `web-admin/src/views/tickets/` | 前端工单页面 |
| `mini-app/pages/ticket-*/` | 小程序工单页面 |
| `mini-app/app.js` | 小程序入口，API_BASE 在此配置 |

---

## ⚡ 快速操作参考

```bash
# 查后端日志
pm2 logs tianwang-api --lines 50

# 编译后端
cd server && ./node_modules/.bin/tsc && pm2 restart tianwang-api

# 编译前端
cd web-admin && npm run build

# 检查 JS 语法
node -c file.js

# 数据库操作
sudo -u postgres psql -d tianwang

# Nginx 重载
nginx -t && nginx -s reload

# 小程序打包
cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-0419.tar.gz mini-app/
```

---

## 📋 待完善功能

1. **JWT_SECRET 更换** — 当前值较弱，建议用 `openssl rand -hex 32` 生成
2. **登录限速** — 无 rate limiting，存在暴力破解风险
3. **数据库备份** — 无自动备份策略
4. **微信模板消息** — WX_APPID/WX_SECRET 未配置
5. **工单报表导出** — CSV 导出已实现，可考虑 Excel
6. **代码分割** — 前端 bundle 较大（1MB+），可优化加载速度
7. **操作日志页面** — API 已有，前端页面待开发

---

*最后更新: 2026-04-19 by agent session*
*项目地址: /opt/tianwang-ticket/*
*在线地址: https://yxtx.setbug.cn*


### 坑 8：小程序 Canvas type="2d" API（04-19新增）
**症状：** 拍照后水印不显示，wx.createCanvas2D 返回 null
**根因：** 旧版 `canvas-id` 属性不兼容新版 `wx.createCanvas2D()` API
**修复：** WXML 改为 `<canvas type="2d" id="watermark-canvas">`，JS 用 `createSelectorQuery` 获取节点
**注意事项：** canvas 元素不能放在 `wx:if` 条件块内，否则条件变化后 canvas 消失

### 坑 9：小程序相机权限（04-19新增）
**症状：** wx.chooseMedia sourceType:['camera'] 调用失败或无反应
**根因：** app.json 缺少相机权限声明
**修复：** 在 app.json 中添加 `permission.scope.camera`


### 坑 10：小程序 Canvas type="2d" 水印渲染（04-19新增）
**症状：** drawWatermark() 写了两遍但从未被调用，拍照后无水印
**根因：** takePhoto() 直接上传原图，未经过水印处理；WXML 中 canvas 元素不存在
**修复：**
1. WXML 添加 `<canvas type="2d" id="wm-canvas" style="position:fixed;left:-9999px">`
2. addWatermark() 方法：createSelectorQuery 获取 canvas node → createImage 加载原图 → 绘制水印条 → canvasToTempFilePath 导出
3. takePhoto() 拍照后逐张调用 addWatermark()，再用替换后的临时文件上传
**注意：** Canvas 2D API 需要 type="2d"，不能用旧的 canvas-id

### 坑 11：ticket-detail submitComment 数据格式错误（04-19新增）
**症状：** 评论提交后后端报错或创建异常数据
**根因：** submitComment 的 data 对象错误地包含了 `userInfo: getApp().globalData.userInfo` 整个用户对象
**修复：** data 改为只发 `{ content: this.data.commentText }`

### 坑 12：ticket-detail 建设步骤按钮不显示（04-19新增）
**症状：** 建设工单详情页看不到「继续处理步骤」按钮
**根因：** WXML 中用 `ticket.assigneeId == userInfo.id` 判断，但 data 中变量名是 `myId` 不是 `userInfo.id`
**修复：** 改为 `ticket.assigneeId == myId`

### 坑 13：Sharp composite 传入浮点数崩溃（04-19新增）
**症状：** 服务端上传时 watermark 报错 "Expected integer for top but received xxx.x of type number"
**根因：** sharp 的 composite.top 要求整数，但 Math.round 在某些边界情况下仍可能产生浮点中间值
**修复：** 确保 w/h/fontSize/barHeight/topPos 全部 Math.round，topPos 额外 Math.max(0, ...) 保护

### 坑 14：ticket-create picker 显示始终为第一项（04-19新增）
**症状：** 工单类型和优先级选择器选了非第一项后，显示文字仍为默认值
**根因：** WXML 显示 text 写死用 `typeOptions[0].label` 而非动态索引
**修复：** 添加 typeIndex/priorityIndex 状态，WXML 改为 `typeOptions[typeIndex].label`


### 坑 15：Canvas 2D 大图 OOM 静默失败（04-19新增）
**症状：** 拍照后水印不显示，无报错、无日志，仿佛什么都没发生
**根因：** 手机照片 4032x3024 像素，直接设置 `canvas.width=4032, canvas.height=3024` 创建约 48MB Canvas 缓冲区。低端设备或 WeChat 版本不支持此尺寸，`canvasToTempFilePath` 静默失败
**修复：** 限制最大尺寸 `MAX_SIZE=1280`，大图等比缩放后再绘制水印
**教训：** Canvas 2D 操作必须限制输入尺寸，不能直接用手机原图尺寸；所有失败路径必须加 console.log 日志

### 坑 16：Canvas 2D 静默失败无日志（04-19新增）
**症状：** 水印功能看起来写了但不生效，开发者也无法调试
**根因：** addWatermark 函数在 canvas node 获取失败、图片加载失败、绘制异常时全部 `resolve(filePath)` 静默返回原图，无任何日志输出
**修复：** 所有失败路径添加 console.warn/console.error，成功路径添加 console.log
**教训：** 小程序 Canvas 2D 的 createImage()、canvasToTempFilePath 等 API 在部分设备上会静默失败，必须加日志；resolve 原图是正确的降级策略，但必须同时 log

### 坑 17：小程序首次相机权限未请求（04-19新增）
**症状：** 首次使用拍照功能时 chooseMedia 无反应或返回空
**根因：** app.json 声明了 scope.camera 权限，但未在页面中调用 wx.getSetting + wx.openSetting 检测/引导授权
**修复：** 页面 onLoad 添加 _requestCameraAuth()，检测到未授权时弹窗引导用户去设置页开启
**教训：** app.json 的 permission 声明仅是元数据，不会自动触发授权请求。必须在使用前主动检测并引导

### 坑 18：CSV 导入 GBK 编码问题（04-19新增）
**症状：** 用户上传 CSV 导入设备报错，提示"CSV 必须包含: 设备编号/编码、设备名称、经度/longitude、纬度/latitude"
**根因：** controller 中 `file.buffer.toString('utf-8')` 硬编码 UTF-8，Windows Excel 导出的 CSV 通常为 GBK 编码，中文乱码导致表头匹配失败
**修复：** 引入 iconv-lite，检测 UTF-8 BOM 或 U+FFFD 替换字符后回退 GBK 解码
**教训：** 处理中文 CSV 文件永远不能假设编码，必须自动检测

### 坑 19：CSV 引号内换行符解析（04-19新增）
**症状：** 导入部分数据后大量行错位，字段内容完全错乱
**根因：** `csvContent.split('\n')` 朴素拆行，遇到字段内引号包裹的换行符会误拆
**修复：** 实现标准 CSV 解析器（逐字符解析，跟踪 inQuotes 状态），支持引号内换行和 `""` 转义
**教训：** CSV 解析绝不能用 split(',') 或 split('\n')，必须用标准解析器处理引号和转义

### 坑 20：CSV 数据质量问题排查（04-19新增）
**症状：** 导入成功 N 条但有几条失败，报"缺少编号"或"经纬度无效"
**根因：** CSV 原始数据不完整——设备编号为空行（逗号开头）或经纬度为空（连续逗号）
**排查方法：** 查看导入返回的 errors 数组，按行号找到原始数据检查
**教训：** 导入前让用户检查数据完整性；后端可考虑增加更详细的错误提示


---


### 坑 21：工单 complete 直接设 CLOSED 跳过审核（04-19新增）
**症状：** 技术员提交完工单后直接变成已关闭，管理员在 Web 端看不到待审核工单
**根因：** tickets.service.ts complete() 方法直接设 `status: 'CLOSED'`，跳过了 PENDING_REVIEW 状态
**修复：** complete() 改为 `status: 'PENDING_REVIEW'`；管理员通过 `/tickets/:id/close` 审批关闭
**教训：** 工单状态机必须严格走完每一步，不能为了"简化"跳过审核环节

### 坑 22：小程序 getter 属性在 wxml 中不可访问（04-19新增）
**症状：** inventory-return 页面中 `selectedItems` getter 和 `isSelected()` 方法在 wxml 模板中无法正确工作
**根因：** 微信小程序 wxml 不支持 ES6 getter 语法，也不支持调用实例方法（只能调用 Page 注册的方法）
**修复：** 改用 data 属性（`selectedMap: {}`），模板中直接绑定 `{{selectedMap[item.id]}}`
**教训：** 小程序 wxml 只能访问 data 中的属性和 Page 注册的方法，不能访问 getter/class 方法

### 坑 23：异常过滤器 HttpException 响应格式（04-19新增）
**症状：** 登录失败返回的 401 错误格式异常，包含整个 NestJS HttpException 对象而非干净的错误信息
**根因：** exception.filter.ts 中 `getResponse()` 可能返回对象 `{statusCode, message, error}` 而非字符串，直接 JSON 序列化导致格式混乱
**修复：** 判断 `getResponse()` 返回类型，对象时提取 `message` 或 `error` 字段
**教训：** NestJS HttpException.getResponse() 返回类型不确定（string | object），必须做类型判断

### 坑 24：Web 管理端 API 参数未传递（04-19新增）
**症状：** 地图页面选择状态筛选后，地图数据不变（始终显示全部设备）
**根因：** `deviceApi.mapDevices()` 方法签名只有 keyword 参数，前端调用时没传 status
**修复：** API 方法新增 status 参数 `mapDevices(keyword?, status?)`，前端调用时传 `filterStatus`
**教训：** 后端加了新参数后，前端 API 层和调用方都必须同步更新，否则参数传不出去

### 坑 25：小程序 wxml 中对象方法调用方式（04-19新增）
**症状：** `{{getSelectedCount()}}` 在 wxml 中调用报错或不更新
**根因：** 小程序 wxml 中调用方法需要在 Page 的 methods 中注册，且返回值不是响应式的（需要通过 setData 更新）
**修复：** 计算结果存入 data（如 `stats: { diff: 0 }`），在 setData 时同步更新
**教训：** 小程序的响应式只对 data 中的属性生效，方法返回值不是响应式的，必须用 setData

### 坑 26：Web-admin el-col span 引号错误（04-19新增）
**症状：** `el-col :span":6"` 语法错误，Vue 模板解析失败
**根因：** 手写模板时引号位置写错，应该是 `:span="6"` 而非 `:span":6"`
**修复：** 修正为 `<el-col :span="6">`
**教训：** Vue 模板属性绑定语法是 `:attr="value"`，注意等号和引号位置

### 坑 27：tr 命令删除 CRLF 会损坏 UTF-8 多字节字符（04-19新增）
**症状：** tr -d \r 后 JS 文件中中文字符和部分英文字符被损坏（Promise→Pomise 等）
**根因：** tr 按字节操作，UTF-8 中文多字节序列中可能包含 0x0D（）字节，被误删
**修复：** 使用 dos2unix 或 perl -pi -e 's/\r\n/\n/' 安全处理
**教训：** 永远不要用 tr 处理可能含多字节字符的文件，用 dos2unix 或 perl

### 坑 28：wxml 中引用未注入 page data 的变量（04-19新增）
**症状：**  条件永远为 false
**根因：** WXML 中  必须存在于 Page data 中（通过 setData 注入），不能直接访问 app.globalData
**修复：** 在 onLoad/onShow 中 
**教训：** 小程序 WXML 只能访问 Page data 中的属性，不能访问全局变量

### 坑 29：inventory-check wxml 中 wx:if 逐项过滤性能问题（04-19新增）
**症状：** 物料列表超过 100 项时搜索/筛选卡顿
**根因：**  每次渲染都遍历全部 items 判断 wx:if
**修复：** JS 中预过滤为 filteredItems 数组，wxml 直接 
**教训：** 大列表过滤应在 JS 层完成，不要在 wxml 中用 wx:if 逐项判断

### 坑 27：tr 命令删除 CRLF 会损坏 UTF-8 多字节字符（04-19新增）
**症状：** tr -d \r 后 JS 文件中中文字符和部分英文字符被损坏（Promise→Pomise，return→etun 等）
**根因：** tr 按字节操作，UTF-8 中文多字节序列中可能包含 0x0D（\r）字节，被误删
**修复：** 使用 dos2unix 或 perl -pi -e 's/\r\n/\n/' 安全处理
**教训：** 永远不要用 tr 处理可能含多字节字符的文件，用 dos2unix 或 perl

### 坑 28：wxml 中引用未注入 page data 的变量（04-19新增）
**症状：** wx:if="{{userInfo.role === 'ADMIN'}}" 条件永远为 false
**根因：** WXML 中 userInfo 必须存在于 Page data 中（通过 setData 注入），不能直接访问 app.globalData
**修复：** 在 onLoad/onShow 中 this.setData({ userInfo: app.globalData.userInfo })
**教训：** 小程序 WXML 只能访问 Page data 中的属性，不能访问全局变量

### 坑 29：inventory-check wxml 中 wx:if 逐项过滤性能问题（04-19新增）
**症状：** 物料列表超过 100 项时搜索/筛选卡顿
**根因：** wx:for="{{items}}" wx:if="{{!keyword || ...}}" 每次渲染都遍历全部 items 判断 wx:if
**修复：** JS 中预过滤为 filteredItems 数组，wxml 直接 wx:for="{{filteredItems}}"
**教训：** 大列表过滤应在 JS 层完成，不要在 wxml 中用 wx:if 逐项判断

### 坑 31：Shell 传递 bcrypt 哈希时 $ 符号被截断（04-20新增）
**症状：** 通过 SSH exec_command 插入用户后，登录返回 401 用户名或密码错误
**根因：** bcrypt 哈希格式为 `$2a$10$xxxx...`，通过 shell 执行 SQL 时 `$2a`、`$10` 被解释为 shell 变量（为空），导致哈希值截断只剩 32 字符（正常应 60 字符）
**修复：** 通过 SFTP 将哈希值和 SQL 写入服务器文件，再用 `psql -f file.sql` 执行，完全绕过 shell 解析
**教训：** 包含 `$`、`'`、`"`、`\` 等特殊字符的数据绝不能直接拼入 shell 命令，必须通过文件传递

### 坑 30：微信后台 WeUI 反爬弹窗无法自动化操作（04-19新增）
**症状：** 自动化工具（Playwright/Puppeteer）无法点击微信后台的确认弹窗按钮
**根因：** 弹窗使用 z-index: 2147483647 的 SVG 反爬层覆盖，内容不在标准 DOM 树中，elementFromPoint 检测不到，window.confirm 覆盖无效
**修复：** 无自动化解决方案，需用户在真实浏览器中手动操作
**教训：** 微信公众平台有反爬保护，关键操作需用户手动确认



### 坑 32：Service 方法名必须与 Controller 调用匹配（04-21新增）
**症状：** 编译报 `Property 'xxx' does not exist on type 'ServiceClass'`
**根因：** 重写 service 时方法名用了 `findAll`/`findOne`/`remove`，但 controller 调用的是 `list`/`detail`/`delete`
**修复：** 检查 controller 中所有 `this.xxxService.yyy()` 调用，确保 service 中方法名完全一致
**教训：** 重写 service 文件前，必须先读 controller 确认所有调用的方法名

### 坑 33：Prisma create/update data 类型严格匹配（04-21新增）
**症状：** 编译报 `Type '{...}' is not assignable to type 'UserUncheckedCreateInput'`，提示 `Type 'string' is not assignable to type 'UserRole'`
**根因：** Prisma schema 中 role 是 enum 类型 UserRole，TypeScript 要求精确类型，直接传 `{...data}` 时 role 字段类型为 string
**修复：** create 时显式传值并做类型断言 `(data.role as any)`，update 时逐字段赋值而非传整个对象
**教训：** Prisma 的 create/update data 必须精确匹配 schema 类型，enum 字段需要类型断言

### 坑 34：Service 层应该抛 HttpException 而非 throw new Error（04-21新增）
**症状：** 错误响应格式不统一，controller 中需要手动包装 `new HttpException(e.message, statusCode)` 导致状态码硬编码
**根因：** service 层用 `throw new Error('xxx')`，controller 需要 catch 后重新包装，容易丢失原始意图
**修复：** service 直接抛 NestJS 异常（UnauthorizedException/ConflictException/NotFoundException/BadRequestException），controller 移除 try-catch 让异常穿透
**教训：** NestJS 项目中，service 层应使用标准 HttpException 子类，controller 层不包装异常



### 坑 35：Leaflet + Vite/Webpack 默认图标路径损坏（04-21新增）
**症状：** 地图页面蓝屏空白或无标记点，控制台无明显报错
**根因：** Leaflet 默认 marker 图标（marker-icon.png等）使用相对路径引用，Vite 打包后路径失效
**修复：** 地图初始化前调用：
```js
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});
```
**更好的方案：** 使用 `L.divIcon` 自定义内联 SVG marker，完全不依赖图片文件
**教训：** Leaflet + 任何打包工具都必须修复图标路径，这是最常见的坑

### 坑 36：Vue ref 模板绑定与 L.map 字符串选择器不匹配（04-21新增）
**症状：** `Error: Map container not found` 控制台报错
**根因：** 模板 `<div ref="mapEl" class="map-container">` 没有 id，但 JS 中 `L.map('map-container')` 用字符串查找 id
**修复：** `L.map(mapEl.value)` 直接用 Vue ref 的 DOM 元素，不要用字符串选择器
**教训：** Vue 3 组件中使用 Leaflet 时，用 ref 获取 DOM 元素而非 document.getElementById

### 坑 37：Element Plus el-radio-group 在 Leaflet 地图容器内报 $el.closest（04-21新增）
**症状：** 控制台报 `Uncaught TypeError: this.$el.closest is not a function`
**根因：** el-radio-button 组件在 Leaflet 地图的 z-index 层级内无法正确获取 DOM 元素
**修复：** 用纯 div + click 事件实现筛选按钮，替换 el-radio-group
**教训：** 地图工具栏内避免使用 Element Plus 的表单组件，用原生 HTML 元素更稳定

### 坑 38：腾讯地图瓦片 API 反爬（04-21新增）
**症状：** 所有瓦片请求返回 HTTP 200 但内容完全相同（1712 bytes 纯色图），地图显示蓝色/灰色背景
**根因：** 腾讯地图检测请求来源，非授权域名返回假瓦片占位图
**排查方法：** `md5sum` 对比不同 z/x/y 的瓦片文件，hash 一致就是假瓦片
**修复：** 换用高德瓦片 `webrd0{1-4}.is.autonavi.com/appmaptile`
**教训：** 国内地图瓦片需要合法接入，腾讯/高德都有反爬；调试时必须用 MD5 验证瓦片真实性

### 坑 39：main.ts 全局 CSS import vs 组件内 import（04-21新增）
**症状：** CSS 文件在组件内 import 了但样式不生效
**根因：** Vite 对组件内 import 的 CSS 处理方式与全局 import 不同，某些 CSS（如 Leaflet）需要在 main.ts 中全局导入
**修复：** `import 'leaflet/dist/leaflet.css'` 放到 main.ts 中
**教训：** 第三方库的 CSS 文件应该在 main.ts 全局导入，不要在单个组件中导入


### 坑 40：小程序版本号显示位置（04-21新增）
**症状：** project.config.json 版本号改了，但用户看到的版本号还是旧的
**根因：** 版本号在 profile.wxml 中硬编码（`<text>天网运维系统 v1.8.0</text>`），与 project.config.json 无关
**修复：** 两处都要改：project.config.json + profile.wxml（或 profile.js 中动态读取）
**教训：** 小程序的用户可见版本号必须与打包版本号同步更新

### 坑 41：upload-miniapp.sh 传参时不更新版本号（04-21新增）
**症状：** `bash upload-miniapp.sh 1.9.0 "描述"` 上传成功但 project.config.json 仍是旧版本
**根因：** 脚本逻辑：有参数时跳过 `sed -i` 更新 project.config.json 的步骤
**修复：** 上传前手动 `sed -i 's/"version": "旧"/"version": "新"/' mini-app/project.config.json`
**教训：** 传版本号参数时也要确保 project.config.json 同步更新

### 坑 42：小程序体验版缓存（04-21新增）
**症状：** 重新上传体验版后扫码，看到的还是旧版本
**根因：** 微信客户端会缓存小程序代码，即使服务端更新了也不会立即刷新
**修复：** 删除小程序重新扫码打开；或在开发者工具中「清缓存」
**教训：** 告诉用户测试新版本时先删小程序再扫码，不要直接扫码覆盖

### 坑 43：app.js 无 upload 方法（04-23新增）
**症状：** device-detail.js 调用 app.upload() 报错 is not a function
**根因：** app.js 只封装了 request 方法，没有 upload 方法。其他页面（ticket-steps/ticket-detail）都用 wx.uploadFile 直接调
**修复：** 用 wx.uploadFile + app.globalData.API_BASE + 手动拼 Authorization header
**教训：** 小程序上传文件统一用 wx.uploadFile，不要假设 app.js 有封装

### 坑 44：技术员筛选看不到未指派工单（04-23新增）
**症状：** 技术员选"待处理"筛选，列表为空（实际有28条PENDING工单）
**根因**：后端 TECHNICIAN 查询逻辑：有状态筛选时 OR = [creatorId=me, assigneeId=me]，不包含 assigneeId=null。28条PENDING全是admin创建未指派
**修复：** 技术员 OR 条件始终包含 { assigneeId: null }，不限状态
**教训：** 未指派工单应该对所有技术员可见，这是"可接单"的基础

### 坑 45：Prisma schema 双重写入（04-23新增）
**症状：** tsc 报错 TS1117: An object literal cannot have multiple properties with the same name
**根因：** 用字符串替换添加字段时，两次 replace 都在 create data 中添加了同一字段
**修复：** 检查替换结果，确保没有重复字段
**教训：** 用字符串替换修改代码时，先 grep 确认没有重复

### 坑 46：设备坐标异常检测（04-23新增）
**症状：** 2台设备经度为160.x（太平洋），实际应为106.x（四川广安）
**根因：** 原始Excel数据录入错误，前导1多打
**修复：** 手动修正为106.x
**教训：** 批量导入时应自动检测坐标异常（经度>130或<95，纬度>45或<20），导入后跑一次异常检查脚本

### 坑 47：微信地图原生组件遮挡（2026-04-23）
**症状：** 普通view放在地图上方用z-index无效，搜索栏/筛选栏点不了
**根因：** 微信`<map>`是原生组件，渲染层级高于所有web view
**cover-view方案：** 可以浮在地图上但CSS支持极差（无flex/圆角/阴影），改了全乱
**修复：** 地图不全屏(50vh)，其他元素放在地图外面用普通view
**教训：** 需要浮在地图上的简单文字用cover-view，复杂UI必须放地图外面

### 坑 48：WeChat dataset传复杂对象丢失（2026-04-23）
**症状：** `data-device="{item}"` 后 dataset.device 为undefined或字符串
**根因：** 部分微信版本不支持dataset传复杂对象
**修复：** 改传索引 `data-idx="{index}"`，JS中从数组取
**教训：** WeChat dataset只传简单类型（string/number），不传对象

### 坑 49：Prisma db push 会删除不在schema中的列（2026-04-23）
**症状：** prisma db push 提示 "drop column step3_remark, step4_remark"
**根因：** 这两个列在数据库中存在但不在schema.prisma中定义
**修复：** 这些列本来就没用（service中未使用），允许删除
**教训：** prisma db push --accept-data-loss 前检查warning，确认要删的列是否真的没用

### 坑 50：地图全屏时元素遮挡的最佳实践（2026-04-23）
**方案对比：**
1. 全屏地图 + z-index → ❌ 原生组件遮挡
2. 全屏地图 + cover-view → ❌ 样式支持差
3. 地图50vh + 普通view上下排列 → ✅ 最终方案
**教训：** 微信小程序中涉及地图的页面，优先考虑流式布局而非全屏覆盖

### 坑 51：env(safe-area-inset-top)不可靠（2026-04-23）
**症状：** padding-top: calc(env(safe-area-inset-top) + 24rpx) 在部分机型返回0
**根因：** 微信小程序对env()支持不一致，部分版本/机型返回0
**修复：** 改用 wx.getSystemInfoSync().statusBarHeight 动态计算，通过style绑定
**教训：** 不要依赖env()做关键布局，用getSystemInfoSync获取系统参数更可靠

### 坑 52：WXML绑定事件但JS未定义方法（2026-04-23）
**症状：** 点击拍照按钮完全没反应，无报错
**根因：** WXML写了bindtap="takePhoto"但JS中没有takePhoto方法，编译不检查
**修复：** 补全所有绑定的方法
**教训：** 微信小程序编译不检查事件绑定和JS方法的对应关系，需要手动核对

### 坑 53：地图全屏方案对比（2026-04-23）
**方案1：** 全屏地图 + z-index → ❌ 原生组件遮挡
**方案2：** 全屏地图 + cover-view → ❌ CSS支持极差
**方案3：** 地图50vh + 普通view → ❌ 用户反馈UI丑
**方案4：** 全屏地图 + 动态定位绝对浮层 → ✅ 最终方案
**关键：** 用 getSystemInfoSync().statusBarHeight 设置浮层位置

### 坑 54：npm run build 生成文件权限问题（2026-04-23）
**症状**：logo.svg 返回 403 Forbidden，nginx 无法读取
**根因**：Vite 打包生成文件权限可能是 600（-rw-------），nginx worker 无权读取
**修复**：`chmod -R 644 dist/` + package.json build 脚本自动修复
**教训**：前端编译后必须确保文件权限为 644

### 坑 55：WXML 方法调用不响应式（2026-04-23）
**症状**：`{{getSelectedCount()}}` 数据变化后不更新
**根因**：小程序 WXML 只对 data 属性响应式
**修复**：改为 data 属性，在 setData 时同步更新
**教训**：WXML 中不要调用方法，用 data 属性

### 坑 56：品牌修改必须确认用户意图（2026-04-23）
**症状**：Agent 改了品牌名，用户不满
**教训**：涉及品牌/名称/Logo 修改，必须先确认

### 坑 57：审批权限应基于 permission 而非 role 硬编码（2026-04-23）
**症状**：只有 ADMIN/MANAGER 能审批，无法扩展
**修复**：改为检查 permission 配置项，通过权限组管理控制
**教训**：权限控制用 permission 配置，不用 role 硬编码

### 坑 35：微信临时账号应删除而非禁用（2026-04-24 新增）
**症状：** 员工列表中不断出现「微信用户」，禁用后仍然占位，越积越多
**根因：** bindWxAccount 绑定成功后，将临时 wx_ 账号设为 isActive=false（禁用），而非删除。这些账号没有关联业务数据（无工单/库存/报销），禁用毫无意义
**修复：** 
1. bindWxAccount 改为 prisma.user.delete() 直接删除临时 wx_ 账号
2. wxLogin 新增检查：如果有同 openid 的禁用账号，复用而非新建
3. 定期清理：DELETE FROM users WHERE username LIKE 'wx_%' AND is_active = false
**教训：** 临时/自动生成的账号，如果没有业务数据关联，绑定到真实账号后应该直接删除，不要「以防万一」留着

### 坑 36：Node.js 日期时区陷阱（2026-04-24 新增）
**症状：** 日报凌晨跑时查的是明天的数据，今日完结工单 sheet 全是空的
**根因：** 服务器是 GMT+8，但 Node.js 的 `new Date().toISOString()` 返回 UTC 日期。凌晨 00:57 GMT+8 = 16:57 UTC（前一天），`toISOString().slice(0,10)` 返回的是前一天的 UTC 日期，但 `new Date(year, month, date)` 用的是本地时间。两者混用导致日期错位一天
**修复：** 
```js
function today() {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const local = new Date(utcMs + 8 * 3600000);
  // 不能用 local.toISOString() — 那会再转回 UTC！
  const y = local.getFullYear(), m = local.getMonth(), d = local.getDate();
  return y + '-' + String(m+1).padStart(2,'0') + '-' + String(d).padStart(2,'0');
}
```
**教训：** 在 GMT+8 服务器上处理日期，永远不要用 `toISOString()` 取日期部分。用 `getFullYear/getMonth/getDate` 取本地日期

### 坑 35：window.open 不带 Authorization header（2026-05-02 新增）
**症状：** 前端点"导出"按钮没反应，浏览器控制台无报错
**根因：** `window.open('/api/xxx/export')` 打开新标签页，不会带 HTTP 请求头中的 Authorization。后端 JwtAuthGuard 拦截返回 401，但浏览器显示空白页
**修复：** 改用 `fetch()` + blob 下载模式：fetch(url, {headers: {Authorization}}) → response.blob() → createObjectURL → <a>.click()

### 坑 36：微信小程序 localStorage 跨版本持久化（2026-05-02 新增）
**症状：** 更新日志弹窗只在第一次打开时显示，之后再也不弹
**根因：** 体验版"重新进入"不清除 wx.setStorageSync 的数据。旧代码从 updateNotes 对象的 key 排序取最新版本号做判断，但 key 排序是字典序（'3.1.12' < '3.1.7'），且 lastSeenVersion 被旧版本设过后不会被清除
**修复：** 在 app.js 顶部定义 `CURRENT_VERSION = 'x.y.z'` 常量，直接与 lastSeenVersion 比较。上传脚本自动同步此常量

### 坑 37：Object.keys().sort() 是字典序不是自然序（2026-05-02 新增）
**症状：** 版本号排序结果异常：['3.1.12', '3.1.7'] 而不是 ['3.1.7', '3.1.12']
**根因：** JavaScript 的 `sort()` 默认按 UTF-16 码点排序，是字典序。'1' (0x31) < '7' (0x37)，所以 '3.1.12' 排在 '3.1.7' 前面
**修复：** 自定义比较函数 `(a,b) => { const pa=a.split('.').map(Number); const pb=b.split('.').map(Number); return (pa[0]-pb[0])||(pa[1]-pb[1])||(pa[2]-pb[2]); }` 或直接不用排序，用实际版本号做比较

### 坑 38：微信小程序地图拖动时不要 setData 更新 markers（2026-05-02 新增）
**症状：** 地图拖动时 markers 一晃一晃的，有时候一下跑很远，感觉 markers 在"追"地图
**根因：** 每次 `bindregionchange` end 事件触发后立即 `setData({ markers: newMarkers })`，导致 markers 被销毁重建，位置跳变
**修复：** 拖动开始（begin + causedBy=gesture）设 `_isDragging=true`，拖动中不 setData，停止 800ms 后才刷新 markers

### 坑 39：微信小程序 joinCluster 不适合大量 marker（2026-05-02 新增）
**症状：** 1800+ 个 marker 设置 `joinCluster: true` 后，地图反而更卡更乱
**根因：** joinCluster 让微信原生渲染层处理聚合，但 1800+ 个 marker 的初始化和聚合计算本身就很大，原生层不一定比服务端聚合更高效
**修复：** 改回服务端聚合（zoom 自适应网格），服务端最多返回 200 个 marker（已聚合），前端加请求缓存+拖动防抖

### 坑 58：WXML self-closing 标签与检查脚本（2026-05-03 新增）
**症状：** WXML 标签平衡检查报错 "canvas 1 opens vs 0 closes"
**根因：** `<canvas type="2d" id="wm-canvas" ... />` 是合法的 self-closing 写法，但正则 `/<canvas[\s>]/` 匹配到了开始标签，`/<\/canvas>/` 找不到结束标签
**修复：** 检查脚本应排除 self-closing 标签（以 `/>` 结尾），或只检查需要闭合的标签（view/block/scroll-view 等）

### 坑 59：JS 文件方法插入不能用 rfind（2026-05-03 新增）
**症状：** 往 JS 文件末尾插入方法后语法报错 "Unexpected identifier"
**根因：** `rfind('});')` 找到的可能是嵌套的 `});`（如 Page({}) 的闭合），而非最后一个方法的闭合。插入位置错误导致方法被插入到函数体内部而非对象属性层
**修复：** 用 brace counting 找到目标方法的精确结束位置，或找到前一个方法名后用正则定位

### 坑 60：跨页面回调机制注意事项（2026-05-03 新增）
**症状：** 标注页面保存后，上一页照片没有替换
**根因：** 回调函数没有正确注册，或闭包中 `this` 指向错误
**修复：** 用 `const self = this` 保存页面实例引用，回调中用 `self.setData()` 更新。回调用 `app.globalData._annotateCallback` 传递，用完后置 null 防止重复触发

### 坑 61：更新弹窗需要覆盖所有触发场景（2026-05-03 新增）
**症状：** 更新后弹窗显示"本次更新包含性能优化和bug修复"，不是实际内容
**根因：** app.js 中 `onShow` 的 `updateManager.onUpdateReady` 弹窗写死了通用文案，没有读 updateNotes
**修复：** 所有更新弹窗（`_checkUpdateNotes` + `onShow` 的 `onUpdateReady`）都改为读 `updateNotes[CURRENT_VERSION]`，fallback 也要有意义

### 坑 62：upload-miniapp.sh 必须同步 updateNotes 的 key（2026-05-03 新增）
**症状：** 每次发版更新弹窗都显示 fallback 文案，不是实际更新内容
**根因：** upload-miniapp.sh 自动更新 `CURRENT_VERSION` 常量（sed 替换版本号），但 `updateNotes` 对象里的 key 还是旧版本号。`this.updateNotes['3.2.30']` 返回 undefined，走了 fallback `'本次更新包含功能优化'`
**修复：** upload-miniapp.sh 新增步骤：grep 找到 updateNotes 的第一个 key → sed 替换为新版本号。注意 grep -oP 的 \K 在某些 Linux 上不可用，改用 `grep -A1 | grep -oP | tr -d | head -1` 链式管道
**教训：** 凡是代码中有「版本号常量」和「版本号 key」两处引用的，上传脚本必须同步更新两处