# 部署指南

## 问题说明

部署到生产环境时，Supabase 无法正常工作的主要原因是：

**Next.js 的 `NEXT_PUBLIC_*` 环境变量必须在构建时存在**。这些变量会在构建时被硬编码到客户端 JavaScript 代码中，运行时设置已经太晚了。

## 解决方案

### 方案一：使用 Docker Compose（推荐）

1. **创建 `.env` 文件**（不要提交到 Git）：

```bash
# .env 文件
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id
```

2. **构建和启动**：

```bash
# 构建镜像（会自动读取 .env 文件）
docker-compose build

# 启动容器
docker-compose up -d

# 查看日志
docker-compose logs -f
```

### 方案二：直接使用 Docker 命令

1. **构建镜像时传入环境变量**：

```bash
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co" \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  --build-arg NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID="your-project-id" \
  -t blog-fe:latest .
```

2. **运行容器**：

```bash
docker run -d \
  -p 3000:3000 \
  --name blog-fe \
  blog-fe:latest
```

### 方案三：使用 CI/CD（如 GitHub Actions）

在你的 CI/CD 配置中，从密钥管理系统读取环境变量并传入构建：

```yaml
# .github/workflows/deploy.yml 示例
- name: Build Docker image
  run: |
    docker build \
      --build-arg NEXT_PUBLIC_SUPABASE_URL="${{ secrets.SUPABASE_URL }}" \
      --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="${{ secrets.SUPABASE_ANON_KEY }}" \
      -t blog-fe:latest .
```

### 方案四：在服务器上使用环境变量文件

如果你在服务器上手动部署：

1. **在服务器上创建 `.env` 文件**：

```bash
cd /path/to/blog-fe
nano .env  # 或使用 vim
```

2. **添加环境变量**：

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id
```

3. **使用 docker-compose 部署**：

```bash
docker-compose build
docker-compose up -d
```

## 验证部署

### 1. 检查环境变量是否生效

访问你的网站，打开浏览器开发者工具（F12），在 Console 中输入：

```javascript
console.log(process.env.NEXT_PUBLIC_SUPABASE_URL)
```

如果显示你的 Supabase URL，说明环境变量配置成功。

### 2. 检查网络请求

在开发者工具的 Network 标签中，查看是否有发往 Supabase 的请求（通常是 `supabase.co` 域名）。

### 3. 查看容器日志

```bash
# 使用 docker-compose
docker-compose logs -f blog-fe

# 或直接使用 docker
docker logs -f blog-fe
```

查看是否有错误信息。

## 常见问题

### Q1: 修改环境变量后没有生效

**A**: 记住要重新构建镜像！

```bash
# 删除旧镜像和容器
docker-compose down
docker rmi blog-fe

# 重新构建
docker-compose build --no-cache
docker-compose up -d
```

### Q2: 在浏览器中看不到 Supabase URL

**A**: 确保：
1. 构建时传入了正确的环境变量
2. 环境变量名称是 `NEXT_PUBLIC_SUPABASE_URL`（必须有 `NEXT_PUBLIC_` 前缀）
3. 重新构建了镜像

### Q3: 本地开发环境正常，生产环境不行

**A**: 这是最常见的问题。本地开发时 Next.js 会自动读取 `.env.local`，但 Docker 构建时需要显式传入。

### Q4: 使用 Nginx 反向代理需要注意什么？

**A**: 确保 Nginx 配置正确转发请求：

```nginx
server {
    listen 80;
    server_name blog.wcsjfmsl.cn;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 安全建议

1. **不要把 `.env` 文件提交到 Git**：
   - 已添加到 `.gitignore`
   - 使用 `.env.example` 作为模板

2. **定期轮换密钥**：
   - 定期在 Supabase 控制台更新 API 密钥
   - 更新后重新构建和部署

3. **使用密钥管理服务**：
   - 在生产环境中使用 AWS Secrets Manager、Azure Key Vault 等
   - 或使用环境变量注入系统（如 Kubernetes Secrets）

## 获取 Supabase 凭据

1. 登录 [Supabase 控制台](https://supabase.com/dashboard)
2. 选择你的项目
3. 进入 Settings > API
4. 复制：
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon/public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 需要帮助？

如果遇到问题，请检查：
1. ✅ 环境变量拼写正确
2. ✅ 环境变量有 `NEXT_PUBLIC_` 前缀
3. ✅ 重新构建了 Docker 镜像
4. ✅ 查看了容器日志
5. ✅ 在浏览器开发者工具中验证了环境变量

