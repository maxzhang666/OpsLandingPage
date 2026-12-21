# CSM Landing Page

AI 工具展示站：3D 星图 + 工具清单 + 管理后台。

## 技术栈

- **Nuxt 3** (SSR + SSG 双模式)
- **SQLite** (better-sqlite3 + Drizzle ORM)
- **Three.js** (星图渲染)
- **Docker** 部署 / **Vercel** 静态部署

## 开发

```bash
pnpm install
pnpm dev
```

访问 http://localhost:3000

管理后台： http://localhost:3000/admin
- 开发模式默认免密（`import.meta.dev` 放行）
- 生产环境需要 `NUXT_ADMIN_PASSWORD` 环境变量

## 静态部署（Vercel）

站点支持纯静态生成，不依赖数据库，适合 Vercel / GitHub Pages 托管。

### 工作流

1. 在后台（Docker 本地运行）编辑数据
2. 概览页点击 **「导出 universe.json」** 下载数据文件
3. 将文件放入仓库 `data/universe.json`
4. `git push` → GitHub Actions 自动构建并推送到 `deploy` 分支
5. Vercel 监听 `deploy` 分支 → 自动发布

### Vercel 配置

- **Framework Preset**: Other
- **Build Command**: 留空（产物已由 CI 生成）
- **Output Directory**: 留空
- **监听分支**: `deploy`

### 本地验证

```bash
# 先在 data/universe.json 放入数据文件
NUXT_STATIC_DATA=1 pnpm generate
# 产物在 .output/public/
npx serve .output/public
```

## 数据库

SQLite 文件默认在 `data/app.db`（已 gitignore）。

```bash
# 查看/修改数据库
sqlite3 data/app.db
```

## 环境变量

| 变量 | 说明 | 默认 |
|------|------|------|
| `NUXT_ADMIN_PASSWORD` | 管理后台密码 | 无（dev 免密） |
| `NUXT_ADMIN_SESSION_SECRET` | Session 签名密钥 | 用密码派生 |
| `NUXT_DB_PATH` | SQLite 文件路径 | `./data/app.db` |
| `NUXT_ADMIN_AUTH_DISABLED` | 关闭后台认证 | 仅 dev |

## Docker

### 使用 GHCR 镜像

```bash
docker pull ghcr.io/maxzhang666/ops-landing-page:latest
docker run -d -p 3000:3000 \
  -e NUXT_ADMIN_PASSWORD=YOUR_SECRET \
  -v csm-data:/app/data \
  ghcr.io/maxzhang666/ops-landing-page:latest
```

### 本地构建

```bash
docker build -f docker/Dockerfile -t ops-landing-page .
docker run -d -p 3000:3000 \
  -e NUXT_ADMIN_PASSWORD=YOUR_SECRET \
  -v csm-data:/app/data \
  ops-landing-page
```

### Docker Compose

```bash
cd docker
NUXT_ADMIN_PASSWORD=YOUR_SECRET docker compose up -d
```
模板：`docker/compose.yml`（本地构建可切换为 `build` 模式）。

### GitHub Actions CI

推送到 `master` 分支（或手动触发 `workflow_dispatch`）时自动构建并推送到 GitHub Container Registry，只发布 `latest` 标签。

- 工作流：`.github/workflows/docker-build.yml`
- 镜像：`ghcr.io/<owner>/ops-landing-page:latest`
- 无需额外 Secrets，使用内置 `GITHUB_TOKEN`
- 首次推送后需在仓库 Packages 中把该镜像设为 public，否则匿名 `docker pull` 会 401

## 管理后台功能

- **星区** CRUD：名称、英文、颜色、排序
- **星球** CRUD：名称、描述、链接、图标、状态、外观（类型/大小/行星环）
- **站点设置**：标题、描述、品牌、联系邮箱、Hero 文案、CTA

## API

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/universe` | GET | 公开数据（sectors + planets + settings） |
| `/api/admin/auth/login` | POST | 登录 |
| `/api/admin/auth/logout` | POST | 登出 |
| `/api/admin/auth/status` | GET | 登录状态 |
| `/api/admin/sectors` | GET/POST | 星区列表/创建 |
| `/api/admin/sectors/:id` | GET/PUT/DELETE | 星区详情/更新/删除 |
| `/api/admin/planets` | GET/POST | 星球列表/创建 |
| `/api/admin/planets/:id` | GET/PUT/DELETE | 星球详情/更新/删除 |
| `/api/admin/settings` | GET/PUT | 站点设置 |
