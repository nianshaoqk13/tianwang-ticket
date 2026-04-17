#!/bin/bash
# 自动部署脚本
set -e

APP_DIR="/opt/tianwang-ticket"
REPO_URL="${1:-git@github.com:your-org/tianwang-ticket.git}"
BRANCH="${2:-main}"

echo "🚀 天网工单系统 - 自动部署"
echo "================================"

# 检查依赖
for cmd in git node npm pm2 psql nginx; do
  if ! command -v $cmd &> /dev/null; then
    echo "❌ 缺少依赖: $cmd"
    exit 1
  fi
done

# 克隆或更新代码
if [ -d "$APP_DIR/.git" ]; then
  echo "📥 拉取最新代码..."
  cd "$APP_DIR"
  git fetch origin
  git checkout "$BRANCH"
  git pull origin "$BRANCH"
else
  echo "📥 克隆仓库..."
  sudo mkdir -p "$APP_DIR"
  sudo chown $(whoami) "$APP_DIR"
  git clone -b "$BRANCH" "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi

# 部署后端
echo ""
echo "📦 构建后端..."
cd "$APP_DIR/server"

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "⚠️  请编辑 $APP_DIR/server/.env 配置数据库"
fi

npm ci --production=false
npx prisma generate
npx prisma migrate deploy
npm run build

# 部署前端
echo ""
echo "📦 构建前端..."
cd "$APP_DIR/web-admin"
npm ci
npm run build

# 重启服务
echo ""
echo "🔄 重启服务..."
cd "$APP_DIR/server"
pm2 delete tianwang-api 2>/dev/null || true
pm2 start ecosystem.config.js
pm2 save

# Nginx 配置
if [ -f "$APP_DIR/deploy/nginx.conf" ]; then
  echo "🌐 更新 Nginx 配置..."
  sudo cp "$APP_DIR/deploy/nginx.conf" /etc/nginx/sites-available/tianwang
  sudo ln -sf /etc/nginx/sites-available/tianwang /etc/nginx/sites-enabled/
  sudo nginx -t && sudo systemctl reload nginx
fi

echo ""
echo "================================"
echo "✅ 部署完成！"
echo "   API: http://localhost:3000"
echo "   Web: https://your-domain.com"
pm2 status
