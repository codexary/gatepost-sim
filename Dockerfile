FROM node:26.12.1-bookworm-slim@sha256:88e480776c6149ff1d098cd304f44bf18057fb5d284a3329b78162d29821e28c AS build
WORKDIR /app
RUN npm install -g pnpm@10.20.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY bridge/package.json bridge/package.json
COPY web/package.json web/package.json
RUN pnpm install --frozen-lockfile
COPY bridge bridge
COPY web web
RUN pnpm build
FROM node:26.12.1-bookworm-slim@sha256:88e480776c6149ff1d098cd304f44bf18057fb5d284a3329b78162d29821e28c
LABEL org.opencontainers.image.title="Gatepost entrance simulator" org.opencontainers.image.licenses="MIT"
ENV NODE_ENV=production PORT=8080 DEVICE_PORT=7600 WEB_ROOT=/app/web/dist
WORKDIR /app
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
