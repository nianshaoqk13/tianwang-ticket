#!/bin/bash
# 天网工单小程序 - 微信 CI 上传
# 用法: bash scripts/upload-miniapp.sh [版本号] [描述]
# 前置: 将代码上传私钥放到 /opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key

set -e
MINI_APP="/opt/tianwang-ticket/mini-app"
PRIVATE_KEY="/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key"
APPID="wx7dfb1f347ecbb518"
VERSION="${1:-$(date +%Y%m%d.%H%M)}"
DESC="${2:-自动上传}"

if [ ! -f "$PRIVATE_KEY" ]; then
    echo "❌ 未找到代码上传私钥: $PRIVATE_KEY"
    echo ""
    echo "生成步骤："
    echo "1. 登录 https://mp.weixin.qq.com → 开发管理 → 开发设置"
    echo "2. 小程序代码上传 → 生成密钥 → 下载 .key 文件"
    echo "3. 上传到服务器: $PRIVATE_KEY"
    exit 1
fi

# 先执行本地检查+打包
bash /opt/tianwang-ticket/scripts/deploy-miniapp.sh "$VERSION"

echo ""
echo "📤 上传到微信开发版..."
miniprogram-ci upload \
    --pp "$MINI_APP" \
    --pkp "$PRIVATE_KEY" \
    --appid "$APPID" \
    --uv "$VERSION" \
    --desc "$DESC" \
    --enable-es6 true \
    --enable-autoprefixer true \
    --enable-minify true

echo ""
echo "✅ 已上传到微信开发版 (v${VERSION})"
echo "下一步: 公众平台 → 版本管理 → 设为体验版"
