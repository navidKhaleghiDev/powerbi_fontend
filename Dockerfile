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
ARG SENTRY_RELEASE
ARG NPD_SOURCE_MAPS=false
RUN VITE_SENTRY_RELEASE="$SENTRY_RELEASE" pnpm run build
# Only the build stage can see the upload credential. Never publish map files.
RUN if [ "$NPD_SOURCE_MAPS" = true ]; then \
      npm install --prefix /tmp/npd-cli --registry=https://nexus.npd-co.com/repository/npm/ --ignore-scripts --no-audit --no-fund @sentry/cli-linux-x64@2.58.4 && \
      echo 'a4932b4315b192b3d037678a16eb2a5a8731609f671fc4008e643b85c3c74cb6  /tmp/npd-cli/node_modules/@sentry/cli-linux-x64/bin/sentry-cli' | sha256sum -c -; \
    fi
RUN --mount=type=secret,id=sentry_upload \
    if [ "$NPD_SOURCE_MAPS" = true ]; then \
      test -s /run/secrets/sentry_upload && \
      export SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_upload)" SENTRY_URL=https://sentry.npd-co.com/ SENTRY_ORG=sentry SENTRY_PROJECT=bi-ui SENTRY_DISABLE_UPDATE_CHECK=1 && \
      cli=/tmp/npd-cli/node_modules/@sentry/cli-linux-x64/bin/sentry-cli && \
      "$cli" releases new "bi-ui@$SENTRY_RELEASE" && \
      "$cli" sourcemaps inject dist && \
      "$cli" sourcemaps upload --release "bi-ui@$SENTRY_RELEASE" dist && \
      "$cli" releases finalize "bi-ui@$SENTRY_RELEASE"; \
    fi && find dist -name '*.map' -delete

FROM ${NGINX_IMAGE} AS runtime

ARG API_UPSTREAM=
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN test -n "$API_UPSTREAM" && \
    sed -i "s|__API_UPSTREAM__|${API_UPSTREAM%/}|g" /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
