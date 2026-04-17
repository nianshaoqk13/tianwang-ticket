#!/bin/bash
# 天网工单系统 - 一键启动脚本
set -e

echo "=========================================="
echo "  天网维护工单系统 - 启动脚本"
echo "=========================================="

cd "$(dirname "$0")"

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 请先安装 Node.js >= 18"; exit 1
fi
echo "✅ Node.js $(node -v)"

# 1. 后端依赖
echo ""
echo "📦 [1/3] 后端依赖..."
cd server
[ ! -d "node_modules" ] && npm install || echo "   已存在"
[ ! -f ".env" ] && cp .env.example .env && echo "   ⚠️  已创建 .env，请配置 PostgreSQL 连接"

echo "   生成 Prisma Client..."
npx prisma generate --silent 2>/dev/null || true

echo "   数据库迁移..."
npx prisma migrate dev --name init 2>/dev/null || echo "   ⚠️  迁移失败，请检查 PostgreSQL"

echo "   导入种子数据..."
npx ts-node prisma/seed.ts 2>/dev/null || echo "   ⚠️  种子数据失败"

# 2. 前端依赖
echo ""
echo "📦 [2/3] Web 后台依赖..."
cd ../web-admin
[ ! -d "node_modules" ] && npm install || echo "   已存在"

# 3. 生成证书（可选）
echo ""
echo "📦 [3/3] SSL 证书..."
if [ ! -f "../certs/server.crt" ]; then
    echo "   生成自签证书..."
    bash ../deploy/gen-cert.sh 2>/dev/null || echo "   ⚠️  跳过（需安装 openssl）"
else
    echo "   证书已存在"
fi

echo ""
echo "=========================================="
echo "  ✅ 初始化完成！"
echo "=========================================="
echo ""
echo "  启动后端:  cd server && npm run start:dev"
echo "  启动前端:  cd web-admin && npm run dev"
echo ""
echo "  HTTP:  http://localhost:3000/api"
echo "  HTTPS: https://localhost:3443/api (需证书)"
echo "  Web:   http://localhost:8080"
echo "  文档:  http://localhost:3000/api/docs"
echo ""
echo "  账号: admin/admin123 | manager/manager123 | tech01/tech123"
echo ""

# 询问是否启动
read -p "是否现在启动服务？(y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🚀 启动后端..."
    cd ../server && npm run start:dev &
    BACKEND_PID=$!

    echo "🚀 启动前端..."
    cd ../web-admin && npm run dev &
    FRONTEND_PID=$!

    echo ""
    echo "服务已启动，Ctrl+C 停止"
    trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" SIGINT SIGTERM
    wait
fi
