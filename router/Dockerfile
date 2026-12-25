# The model router behind Aether: OmniRoute, run as a Render free web service.
# Provider keys live encrypted inside seed/storage.sqlite and are unlocked by the STORAGE_ENCRYPTION_KEY secret.
# seed/ is never committed to the public repo; it is kept only in the private aether-router repo.
FROM node:22-slim
RUN npm install -g omniroute@3.8.52 && npm cache clean --force
USER node
ENV DATA_DIR=/home/node/data OMNIROUTE_SERVER_HOST=0.0.0.0 OMNIROUTE_HEADLESS=1 REQUIRE_API_KEY=true OMNIROUTE_MEMORY_MB=448 OMNIROUTE_PRESSURE_PSI_DISABLED=1 OMNIROUTE_CHAT_ADMISSION_HEAP_SHED_RATIO=0.97 OMNIROUTE_PRESSURE_SELF_RESTART=1 OMNIROUTE_DISABLE_BACKGROUND_SERVICES=true MODELS_DEV_SYNC_ENABLED=false PRICING_SYNC_ENABLED=false DISABLE_SQLITE_AUTO_BACKUP=true CREDENTIAL_HEALTH_CHECK_INTERVAL=86400000 NODE_OPTIONS=--max-old-space-size=320 NEXT_TELEMETRY_DISABLED=1
COPY --chown=node:node seed/ /home/node/seed/
EXPOSE 7860
# Start the server itself: the omniroute launcher stays resident and takes about 110 MB of the 512 MB.
WORKDIR /usr/local/lib/node_modules/omniroute/dist
CMD mkdir -p "$DATA_DIR" && { [ -f "$DATA_DIR/storage.sqlite" ] || cp /home/node/seed/storage.sqlite "$DATA_DIR/"; } && export NODE_ENV=production HOSTNAME=0.0.0.0 PORT=7860 OMNIROUTE_PORT=7860 DASHBOARD_PORT=7860 API_PORT=7860 && exec node --env-file-if-exists=../.env server-ws.mjs
