#!/bin/bash
# 天网工单小程序 - 一键发布体验版
# 用法: bash scripts/upload-miniapp.sh [版本号] [描述]
# 示例: bash scripts/upload-miniapp.sh 1.2.1 "新增设备导入功能"

set -e
MINI_APP="/opt/tianwang-ticket/mini-app"
VERSION="${1:-$(date +%m%d.%H%M)}"
DESC="${2:-自动发布体验版}"

echo "============================================"
echo "🚀 天网工单小程序 - 体验版发布 v${VERSION}"
echo "============================================"
echo ""

# Step 1: Clean CRLF
echo "📝 Step 1/3: 清理 CRLF 换行符..."
for ext in wxml wxss js json; do
    count=$(find "$MINI_APP" -name "*.${ext}" -exec grep -Plc '\r\n' {} + 2>/dev/null | wc -l)
    find "$MINI_APP" -name "*.${ext}" -exec sed -i 's/\r$//' {} +
done
echo "  ✅ CRLF 清理完成"

# Step 2: WXML + JS check
echo "🔍 Step 2/3: 代码检查..."
python3 -c "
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
if errors:
    print(f'  ⚠️  {errors} 个标签不平衡')
    sys.exit(1)
" && echo "  ✅ WXML 标签平衡"

JS_ERRORS=0
for js_file in $(find "$MINI_APP" -name "*.js" -not -path "*/node_modules/*"); do
    if ! node -c "$js_file" 2>/dev/null; then
        echo "  ❌ 语法错误: $js_file"
        JS_ERRORS=$((JS_ERRORS + 1))
    fi
done
[ $JS_ERRORS -eq 0 ] && echo "  ✅ JS 语法正确" || { echo "  ⚠️  $JS_ERRORS 个JS语法错误"; exit 1; }

# Step 3: Upload + trial QR code
echo "📤 Step 3/3: 上传体验版..."
node /opt/tianwang-ticket/scripts/preview-trial.js "$VERSION" "$DESC"
