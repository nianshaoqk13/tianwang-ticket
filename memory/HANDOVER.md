# 交接说明 - 给下一个Agent

## 项目概况
天网视频监控设备维护工单管理系统。三端: NestJS后端 + Vue3 Web管理 + 微信小程序原生。
服务器 119.91.254.218, 项目 /opt/tianwang-ticket/, 域名 yxtx.setbug.cn。
详见 MEMORY.md 获取完整上下文。

## 当前状态 (2026-04-18 02:24)
- 后端正常 (PM2)
- Web管理端正常 (nginx 443, Let's Encrypt证书, 自动续期)
- 小程序: 域名+HTTPS+水印+照片上传+WXML编译修复全部完成
- 微信后台: request和uploadFile域名已配置

## 已完成的功能
- SSL证书: Let's Encrypt, yxtx.setbug.cn
- 小程序照片上传: 拍照->水印->wx.uploadFile->服务器
- 创建工单拍照(所有类型, 必拍)
- 非建设工单完成: 详情页底部填写方案+拍照(都必填)
- 建设工单4步流程: 每步拍照+水印+上传
- Web管理端: 附件照片展示
- 只能拍照不能选图
- WXML编译错误修复 (标签平衡+换行符)

## 小程序打包方法
- 服务器目录: /opt/tianwang-ticket/mini-app/
- 用户本地目录名: 打包前先确认!
- 打包: cd /opt/tianwang-ticket && tar czf server/uploads/mini-app-时间戳.tar.gz mini-app/
- 下载: http://yxtx.setbug.cn/uploads/mini-app-时间戳.tar.gz (HTTP不是HTTPS)
- 每次必须换时间戳, 防浏览器缓存!
- 告诉用户"导入项目"而非覆盖

## SSH连接方式
本机没有sshpass，用Python paramiko:
```python
import paramiko
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('119.91.254.218', username='root', password='bE9=Nc{fX:3eBw,n')
stdin, stdout, stderr = ssh.exec_command('ls')
print(stdout.read().decode())
ssh.close()
```

## WXML编译错误排查 (必须掌握!)
微信开发者工具报"编译 .wxml 文件错误"但不说具体文件和行号。排查流程:
1. CRLF检查: `for f in $(find . -name '*.wxml'); do file "$f"; done`
2. 修复CRLF: `find . -name '*.wxml' -exec sed -i 's/\r$//' {} +`
3. 标签平衡检查: 用Python脚本统计每个文件的开闭view/text/block标签数量
4. 排除注释后再统计: `re.sub(r'<!--.*?-->', '', content, flags=re.DOTALL)`
5. 检查components/目录和usingComponents引用
6. 检查app.json和页面JSON配置

## 常用操作
- 查日志: pm2 logs tianwang-api --lines 50
- 编译后端: cd server && ./node_modules/.bin/tsc && pm2 restart tianwang-api
- 编译前端: cd web-admin && npm run build
- 检查JS语法: node -c file.js

## 关键坑 (完整列表见MEMORY.md)
1. WXML标签平衡必须用脚本检查
2. 所有文件必须LF换行符
3. 微信基础库3.15+必须后台配域名
4. 文件链接必须带时间戳防缓存
5. 建设工单步骤进度区域后不要多出 `</view>`
6. ticket-create照片区域必须在card内部
