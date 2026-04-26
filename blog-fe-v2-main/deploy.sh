#!/bin/bash

# 博客前端部署脚本
# 使用方法: ./deploy.sh

set -e

echo "🚀 开始部署博客前端..."

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查 .env 文件是否存在
if [ ! -f .env ]; then
    echo -e "${RED}❌ 错误: 找不到 .env 文件${NC}"
    echo ""
    echo "请先创建 .env 文件，包含以下内容："
    echo ""
    echo "NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co"
    echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key"
    echo "NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id"
    echo ""
    echo "参考 env.example.txt 文件创建"
    exit 1
fi

echo -e "${GREEN}✓ .env 文件存在${NC}"

# 停止并删除旧容器
echo ""
echo "📦 清理旧容器..."
docker-compose down 2>/dev/null || true

# 删除旧镜像（可选）
echo ""
read -p "是否删除旧镜像重新构建？(y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🗑️  删除旧镜像..."
    docker rmi blog-fe-blog-fe 2>/dev/null || true
    BUILD_FLAG="--no-cache"
else
    BUILD_FLAG=""
fi

# 构建新镜像
echo ""
echo "🔨 构建 Docker 镜像（.env 文件会被复制到镜像中）..."
docker-compose build $BUILD_FLAG

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ 构建失败${NC}"
    exit 1
fi

echo -e "${GREEN}✓ 构建成功${NC}"

# 启动容器
echo ""
echo "🚀 启动容器..."
docker-compose up -d

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ 启动失败${NC}"
    exit 1
fi

echo -e "${GREEN}✓ 启动成功${NC}"

# 等待服务启动
echo ""
echo "⏳ 等待服务启动..."
sleep 5

# 检查容器状态
echo ""
echo "📊 容器状态:"
docker-compose ps

# 显示日志
echo ""
echo "📋 最近的日志:"
docker-compose logs --tail=50

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✨ 部署完成！${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "🌐 应用访问地址: http://localhost:13000"
echo ""
echo "📝 常用命令:"
echo "  查看日志: docker-compose logs -f"
echo "  停止服务: docker-compose down"
echo "  重启服务: docker-compose restart"
echo "  查看状态: docker-compose ps"

