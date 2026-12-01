# Defaults use the internal Nexus (the CI runner has no internet). For public sources:
#   --build-arg NODE_IMAGE=node:22-alpine --build-arg NGINX_IMAGE=nginxinc/nginx-unprivileged:alpine
#   --build-arg NPM_REGISTRY=https://registry.npmjs.org
ARG NODE_IMAGE=nexus.npd-co.com/docker/node:22-alpine
ARG NGINX_IMAGE=nexus.npd-co.com/docker/nginxinc/nginx-unprivileged:alpine

FROM ${NODE_IMAGE} AS build

WORKDIR /app

# corepack fetches pnpm, and pnpm fetches packages, from this registry.
# pnpm 11+ ignores npm_config_*; it reads pnpm_config_* (or .npmrc).
ARG NPM_REGISTRY=https://nexus.npd-co.com/repository/npm
ENV COREPACK_NPM_REGISTRY=${NPM_REGISTRY} \
    pnpm_config_registry=${NPM_REGISTRY}/

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./

ENV HUSKY=0

RUN pnpm install --frozen-lockfile
COPY . .

ARG API_UPSTREAM=
ENV VITE_API_BASE_URL=/api

RUN test -n "$API_UPSTREAM" || (echo 'API_UPSTREAM is required; pass --build-arg API_UPSTREAM=https://your-backend/api' >&2; exit 1)
RUN pnpm run build

FROM ${NGINX_IMAGE} AS runtime

ARG API_UPSTREAM=
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN test -n "$API_UPSTREAM" && \
    sed -i "s|__API_UPSTREAM__|${API_UPSTREAM%/}|g" /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
