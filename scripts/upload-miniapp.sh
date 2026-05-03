#!/bin/bash
# 天网工单小程序 - 一键发布体验版
# 用法: bash scripts/upload-miniapp.sh [版本号] [描述]
# 不传版本号: 自动从 project.config.json 读取并在末位 +1
# 示例: bash scripts/upload-miniapp.sh 1.3.2 "修复拍照水印"

set -e
MINI_APP="/opt/tianwang-ticket/mini-app"
UPLOADS="/opt/tianwang-ticket/server/uploads"

# Auto version: read from project.config.json version field + increment patch
if [ -z "$1" ]; then
    BASE_VER=$(grep '"version"' "$MINI_APP/project.config.json" | head -1 | sed 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/')
    if [ -z "$BASE_VER" ]; then BASE_VER="1.0.0"; fi
    MAJOR=$(echo "$BASE_VER" | cut -d. -f1)
    MINOR=$(echo "$BASE_VER" | cut -d. -f2)
    PATCH=$(echo "$BASE_VER" | cut -d. -f3)
    PATCH=$((PATCH + 1))
    VERSION="${MAJOR}.${MINOR}.${PATCH}"
    # Update project.config.json
    sed -i "s/\"version\": \"${BASE_VER}\"/\"version\": \"${VERSION}\"/" "$MINI_APP/project.config.json"
else
    VERSION="$1"
fi

# 同步更新个人中心页面的版本号显示
PROFILE_WXML="$MINI_APP/pages/profile/profile.wxml"
if [ -f "$PROFILE_WXML" ]; then
    sed -i "s/v[0-9]*\.[0-9]*\.[0-9]*/v${VERSION}/" "$PROFILE_WXML"
fi

# 同步更新 app.js 中的 CURRENT_VERSION 常量
APP_JS="$MINI_APP/app.js"
if [ -f "$APP_JS" ]; then
    sed -i "s/CURRENT_VERSION = '[0-9]*\.[0-9]*\.[0-9]*'/CURRENT_VERSION = '${VERSION}'/" "$APP_JS"
    # 同步更新 updateNotes 中最新版本的 key（第一个 key）
    OLD_KEY=$(grep -A1 'updateNotes' "$APP_JS" | grep -oP "'[0-9]+\.[0-9]+\.[0-9]+'" | tr -d "'" | head -1)
    if [ -n "$OLD_KEY" ] && [ "$OLD_KEY" != "$VERSION" ]; then
        sed -i "0,/'${OLD_KEY}':/s/'${OLD_KEY}':/'${VERSION}':/" "$APP_JS"
        echo "  ✅ updateNotes key: ${OLD_KEY} → ${VERSION}"
    fi
fi

DESC="${2:-自动发布体验版 v${VERSION}}"

echo "============================================"
echo "🚀 天网工单小程序 - 体验版 v${VERSION}"
echo "============================================"
echo ""

# Step 1: Clean CRLF
echo "📝 Step 1/3: 清理 CRLF..."
for ext in wxml wxss js json; do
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
if errors: sys.exit(1)
" && echo "  ✅ WXML 标签平衡"

JS_ERRORS=0
for js_file in $(find "$MINI_APP" -name "*.js" -not -path "*/node_modules/*"); do
    if ! node -c "$js_file" 2>/dev/null; then
        echo "  ❌ 语法错误: $js_file"
        JS_ERRORS=$((JS_ERRORS + 1))
    fi
done
[ $JS_ERRORS -eq 0 ] && echo "  ✅ JS 语法正确" || { echo "  ⚠️ $JS_ERRORS 个语法错误"; exit 1; }

# Step 3: Upload + trial QR code
echo "📤 Step 3/3: 上传体验版..."
node /opt/tianwang-ticket/scripts/preview-trial.js "$VERSION" "$DESC"
