FROM node:26.13.1-bookworm-slim@sha256:0042e17d232a87a2cd485be1da7900fca4d10a4ad11b29e9285da1d2e54798c9 AS build
WORKDIR /app
RUN npm install -g pnpm@10.20.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY bridge/package.json bridge/package.json
COPY web/package.json web/package.json
RUN pnpm install --frozen-lockfile
COPY bridge bridge
COPY web web
RUN pnpm build
FROM node:26.13.1-bookworm-slim@sha256:0042e17d232a87a2cd485be1da7900fca4d10a4ad11b29e9285da1d2e54798c9
LABEL org.opencontainers.image.title="Gatepost entrance simulator" org.opencontainers.image.licenses="MIT"
ENV NODE_ENV=production PORT=8080 DEVICE_PORT=7600 WEB_ROOT=/app/web/dist
WORKDIR /app
# The bridge runs with node only; npm and npx are not needed at runtime.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
# Pick up Debian security updates released after the base image was built.
RUN apt-get update && apt-get upgrade -y && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/bridge/dist /app/bridge/dist
COPY --from=build /app/web/dist /app/web/dist
COPY --from=build /app/node_modules /app/node_modules
COPY --from=build /app/bridge/node_modules /app/bridge/node_modules
COPY --from=build /app/bridge/package.json /app/bridge/package.json
COPY scripts/bridge-entrypoint.sh /usr/local/bin/bridge-entrypoint
EXPOSE 8080 7600
HEALTHCHECK --interval=15s --timeout=3s CMD node -e "fetch('http://127.0.0.1:8080/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/usr/local/bin/bridge-entrypoint"]
CMD ["node","bridge/dist/server.js"]
