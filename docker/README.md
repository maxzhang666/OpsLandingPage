# Docker 部署

## 文件说明

- `Dockerfile` — 多阶段构建配置
- `compose.yml` — Docker Compose 模板（生产用）

## 快速开始

### 1. 拉取镜像 + Compose 运行（推荐生产）

```bash
cd docker
NUXT_ADMIN_PASSWORD=your-secret-here docker compose up -d
```

镜像从 GHCR 自动拉取，或在 `compose.yml` 中切换为本地构建。

### 2. 本地构建

```bash
docker build -f docker/Dockerfile -t ops-landing-page ..
docker run -d -p 3000:3000 \
  -e NUXT_ADMIN_PASSWORD=your-secret-here \
  -v csm-data:/app/data \
  ops-landing-page
```

### 3. 数据持久化

`compose.yml` 中使用 named volume `csm-data` 挂载 `/app/data`。

```bash
# 检查卷
docker volume ls | grep csm-data

# 备份数据库
docker run --rm -v csm-data:/app/data -v $(pwd):/backup \
  alpine cp /app/data/app.db /backup/app.db.bak
```

## 环境变量

| 变量 | 说明 | 必填 |
|------|------|------|
| `NUXT_ADMIN_PASSWORD` | 管理后台密码 | ✓ |
| `NUXT_ADMIN_SESSION_SECRET` | Session 签名密钥（可选，自动派生） | - |
| `NUXT_DB_PATH` | SQLite 路径（Compose 中固定） | - |

## 生产部署建议

1. **镜像更新**：`compose.yml` 中使用 `ghcr.io/maxzhang666/ops-landing-page:latest`
2. **密码管理**：使用 `.env` 文件或环境变量，不要硬编码
3. **备份**：定期备份 SQLite 数据库文件
4. **反向代理**：前置 nginx/traefik，处理 HTTPS 和负载均衡
5. **日志**：设置日志驱动（如 awslogs、splunk）

## Dockerfile 说明

**多阶段构建**：
- **build 阶段**：安装依赖、编译 Nuxt（不含 node_modules，仅输出 .output）
- **runtime 阶段**：Alpine 基础镜像，仅复制 .output 和必要文件

**体积优化**：
- 移除构建工具、源代码、缓存
- 只保留编译输出（服务器 binary + 静态资源）
- better-sqlite3  预编译二进制包含 Linux 支持

## 故障排除

### 镜像拉取失败

GHCR 私有镜像需要登录或设为 public：

```bash
# GitHub Packages 设为 public（仓库 → Packages 中操作）
# 或手动登录
echo $GITHUB_TOKEN | docker login ghcr.io -u <username> --password-stdin
```

### 容器启动失败

检查日志：

```bash
docker compose logs -f landing-page
# 或
docker logs ops-landing-page
```

常见原因：
- `NUXT_ADMIN_PASSWORD` 未设置
- 端口被占用（改用 `ports: ["3001:3000"]`）
- 数据卷权限问题（检查 `/app/data` 所有者）

### 数据库错误

确保卷挂载正确：

```bash
docker compose exec landing-page ls -la /app/data/
```
