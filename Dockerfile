
FROM node:22-alpine AS build

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./

ENV HUSKY=0

RUN pnpm install --frozen-lockfile
COPY . .

ARG API_UPSTREAM=
ENV VITE_API_BASE_URL=/api

RUN test -n "$API_UPSTREAM" || (echo 'API_UPSTREAM is required; pass --build-arg API_UPSTREAM=https://your-backend/api' >&2; exit 1)
RUN pnpm run build

FROM nginxinc/nginx-unprivileged:alpine AS runtime

ARG API_UPSTREAM=
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN test -n "$API_UPSTREAM" && \
    sed -i "s|__API_UPSTREAM__|${API_UPSTREAM%/}|g" /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
