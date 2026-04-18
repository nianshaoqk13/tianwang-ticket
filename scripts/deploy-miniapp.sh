#!/bin/bash
# 天网工单小程序 - 自动发布脚本
# 用法: bash scripts/deploy-miniapp.sh [version]
# 示例: bash scripts/deploy-miniapp.sh 1.2.0

set -e

MINI_APP="/opt/tianwang-ticket/mini-app"
UPLOADS="/opt/tianwang-ticket/server/uploads"
VERSION="${1:-$(date +%m%d.%H%M)}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
PACK_NAME="mini-app-${TIMESTAMP}.tar.gz"
ERRORS=0

echo "============================================"
echo "🚀 天网工单小程序 - 自动发布 v${VERSION}"
echo "============================================"
echo ""

# Step 1: Clean CRLF
echo "📝 Step 1/4: 清理 CRLF 换行符..."
for ext in wxml wxss js json; do
    count=$(find "$MINI_APP" -name "*.${ext}" -exec grep -Plc '\r\n' {} + 2>/dev/null | wc -l)
    find "$MINI_APP" -name "*.${ext}" -exec sed -i 's/\r$//' {} +
    if [ "$count" -gt 0 ]; then
        echo "  ✅ 清理了 ${count} 个 .${ext} 文件的 CRLF"
    fi
done
echo ""

# Step 2: WXML tag balance check
echo "🔍 Step 2/4: WXML 标签平衡检查..."
WXML_ERRORS=$(python3 -c "
import re, glob, sys
errors = 0
for f in sorted(glob.glob('${MINI_APP}/pages/**/*.wxml', recursive=True)):
    content = open(f).read()
    clean = re.sub(r'<!--.*?-->', '', content, flags=re.DOTALL)
    for tag in ['view', 'scroll-view', 'swiper', 'form', 'block']:
        opens = len(re.findall(r'<' + tag + r'[\s>]', clean))
        closes = len(re.findall(r'</' + tag + r'>', clean))
        if opens != closes:
            print(f'  ❌ {f}: <{tag}> 开={opens} 闭={closes}')
            errors += 1
sys.exit(errors)
" 2>&1)
WXML_EXIT=$?
if [ $WXML_EXIT -ne 0 ]; then
    echo "$WXML_ERRORS"
    echo "  ⚠️  WXML 标签不平衡，请修复后重试"
    ERRORS=$((ERRORS + 1))
else
    echo "  ✅ 所有 WXML 标签平衡正常"
fi
echo ""

# Step 3: JS syntax check
echo "🔍 Step 3/4: JS 语法检查..."
JS_ERRORS=0
for js_file in $(find "$MINI_APP" -name "*.js" -not -path "*/node_modules/*"); do
    if ! node -c "$js_file" 2>/dev/null; then
        echo "  ❌ 语法错误: $js_file"
        node -c "$js_file" 2>&1 | head -3
        JS_ERRORS=$((JS_ERRORS + 1))
    fi
done
if [ $JS_ERRORS -gt 0 ]; then
    echo "  ⚠️  共 ${JS_ERRORS} 个 JS 文件有语法错误"
    ERRORS=$((ERRORS + 1))
else
    echo "  ✅ 所有 JS 语法正确"
fi
echo ""

# Step 4: Package
echo "📦 Step 4/4: 打包..."
if [ $ERRORS -gt 0 ]; then
    echo "  ❌ 有 ${ERRORS} 个错误，跳过打包"
    echo ""
    echo "============================================"
    echo "❌ 发布失败，请修复上述错误后重试"
    echo "============================================"
    exit 1
fi

cd /opt/tianwang-ticket
tar czf "${UPLOADS}/${PACK_NAME}" mini-app/
PACK_SIZE=$(du -h "${UPLOADS}/${PACK_NAME}" | cut -f1)

echo ""
echo "============================================"
echo "✅ 小程序发布成功！"
echo "============================================"
echo "  版本:  v${VERSION}"
echo "  文件:  ${PACK_NAME}"
echo "  大小:  ${PACK_SIZE}"
echo "  下载:  http://yxtx.setbug.cn/uploads/${PACK_NAME}"
echo ""
echo "  用户操作：微信开发者工具 → 导入项目 → 选择解压目录"
echo "============================================"
