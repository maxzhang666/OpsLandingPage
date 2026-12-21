# Build stage
FROM node:22-alpine AS build
RUN corepack enable && corepack prepare pnpm@10.33.3 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm nuxt build

# Runtime stage
FROM node:22-alpine AS runtime
RUN corepack enable && corepack prepare pnpm@10.33.3 --activate
WORKDIR /app
COPY --from=build /app/.output .output
COPY --from=build /app/package.json ./
COPY --from=build /app/pnpm-lock.yaml ./
COPY --from=build /app/pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile
RUN mkdir -p /app/data
EXPOSE 3000
ENV HOST=0.0.0.0 PORT=3000 NUXT_DB_PATH=/app/data/app.db
VOLUME ["/app/data"]
CMD ["node", ".output/server/index.mjs"]
