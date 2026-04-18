# 天网工单系统 - 项目记忆

## 服务器信息
- IP: 119.91.254.218 (腾讯云, TencentOS 4.4)
- 项目路径: /opt/tianwang-ticket/
- SSH: root, 密码登录 (Python paramiko)
- 后端编译: cd server && ./node_modules/.bin/tsc && pm2 restart tianwang-api
- 前端编译: cd web-admin && npm run build
- 小程序: 微信小程序原生, appid: wx7dfb1f347ecbb518

## 技术栈
- 后端: NestJS + TypeScript + Prisma + PostgreSQL
- 前端: Vue3 + Element Plus + ECharts + Leaflet
- 小程序: 微信小程序原生
- 部署: PM2 + nginx + HTTPS (Let's Encrypt)
- 地图: Web端 Leaflet + 高德瓦片代理 / 小程序 wx.map

## 当前部署状态 (2026-04-18 02:24)
- 后端: PM2 online
- Web管理端: nginx 443, Let's Encrypt 证书 (yxtx.setbug.cn, 自动续期)
- 小程序: API_BASE = https://yxtx.setbug.cn/api
- 微信后台: request域名和uploadFile域名已配置 https://yxtx.setbug.cn
- 域名: yxtx.setbug.cn 已解析并有正规SSL证书

## 架构细节
- API全局前缀: /api
- JWT认证, 角色: ADMIN/MANAGER/TECHNICIAN/VIEWER
- WebSocket: EventsGateway 实时通知
- 数据库: PostgreSQL, 库名 tianwang
- 地图瓦片: 后端代理高德瓦片 (TilesController, 无需JWT)
- 文件上传: POST /api/upload (FilesInterceptor, JWT认证), 存到 server/uploads/
- TicketAttachment: 工单附件表, create和complete时都会保存照片

## 水印实现
- 使用 wx.createCanvas2D 创建离屏画布
- wxml中需要隐藏的 canvas canvas-id=watermark-canvas
- 流程: chooseMedia -> getImageInfo -> 画原图 -> 底部半透明黑条 -> 白色文字(系统名+时间+GPS)
- wx.getLocation 获取经纬度, 失败则跳过位置
- ticket-steps, ticket-detail, ticket-create 三个页面都有水印

## 小程序页面结构
- login: 登录页
- index: 首页(仪表盘)
- ticket-list: 工单列表
- ticket-create: 创建工单(所有类型都能拍照+水印)
- ticket-detail: 工单详情(含提交完成区域:方案+拍照)
- ticket-steps: 建设工单4步流程(基础->放线->立杆->安装调试)
- map: 地图
- profile: 个人中心
- device-list/device-detail/device-create: 设备管理

## 工单流程
- PENDING -> 指派 -> ASSIGNED -> 开始处理 -> IN_PROGRESS -> 提交完成 -> PENDING_REVIEW -> 关闭 -> CLOSED
- NEW_BUILD: 创建后 currentStep=1, 需要走4步流程
- 非建设工单: 在ticket-detail页底部直接填写方案+拍照提交

## 关键坑 (按重要性排序)
1. **WXML标签平衡**: 编译错误不会告诉你具体文件和行号，必须用脚本自动检查每个文件的开闭标签数量
2. **Windows换行符**: 所有.wxml/.wxss/.js/.json文件必须是LF，不能有CRLF。sed -i 's/\r$//' 批量修复
3. **微信基础库3.15+**: urlCheck:false不生效，必须后台配request和uploadFile域名
4. **浏览器缓存**: 发文件必须带时间戳 (?t=HHMM)
5. **打包目录名**: 服务器mini-app/, 用户本地目录名可能不同
6. **SSH**: 用 Python paramiko, 不用pexpect(不可用)
7. **文件修改**: 在服务器上做, 不来回传
8. **水印canvas**: 每个使用页面的wxml中都需要独立的canvas元素, canvas-id必须匹配
9. **switch case里的const**: 同一作用域会冲突, 要用{}包裹case块
10. **去除代码**: 注意不要留下孤立的逗号会导致语法错误
11. **ticket-create.wxml结构**: 照片区域必须在card view内部，不能在外面
12. **ticket-detail.wxml**: 建设工单步骤进度区域后不要多出多余</view>

## WXML编译错误排查流程 (重要!)
微信开发者工具的"编译 .wxml 文件错误"不会显示具体文件名和行号。排查步骤:
1. 检查所有wxml文件的换行符: `for f in $(find . -name '*.wxml'); do file "$f"; done`
2. 转换CRLF: `find . -name '*.wxml' -exec sed -i 's/\r$//' {} +`
3. 用Python检查标签平衡 (见下方脚本)
4. 检查JSON配置中的component引用是否存在
5. 检查components/目录是否为空或有残留

### 标签平衡检查脚本
```python
import re, glob
for f in sorted(glob.glob('pages/**/*.wxml', recursive=True)):
    content = open(f).read()
    clean = re.sub(r'<!--.*?-->', '', content, flags=re.DOTALL)
    opens = len(re.findall(r'<view[\s>]', clean))
    closes = len(re.findall(r'</view>', clean))
    if opens != closes:
        print(f'ISSUE: {f} - {opens} opens vs {closes} closes')
    # 同样检查text, block等标签
```

## 小程序打包方法
- 服务器目录: /opt/tianwang-ticket/mini-app/
- 用户本地目录名: 打包前先确认!
- 打包: cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-时间戳.tar.gz mini-app/
- 下载: http://yxtx.setbug.cn/uploads/mini-app-时间戳.tar.gz (HTTP不是HTTPS)
- 每次必须换时间戳, 防浏览器缓存!
- 用户应"导入项目"而非覆盖，避免旧缓存

## 常用操作
- 查日志: pm2 logs tianwang-api --lines 50
- 编译后端: cd server && ./node_modules/.bin/tsc && pm2 restart tianwang-api
- 编译前端: cd web-admin && npm run build
- 检查JS语法: node -c file.js
- SSH连接: python3 -c "import paramiko; ssh=paramiko.SSHClient(); ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy()); ssh.connect('119.91.254.218', username='root', password='...')"

## 待办/可优化
1. 小程序首页可加图表趋势
2. 工单详情可加操作日志展示
3. 可加微信模板消息推送
4. 小程序可加离线缓存
5. 设备创建可加拍照上传
