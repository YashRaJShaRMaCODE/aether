# The model router behind Aether: OmniRoute, run as a private Hugging Face Space (Docker SDK, free CPU tier).
# Provider keys live encrypted inside seed/storage.sqlite and are unlocked by the STORAGE_ENCRYPTION_KEY secret.
# seed/ is never committed to the public repo; it is uploaded straight to the private Space.
FROM node:22-slim
RUN npm install -g omniroute@3.8.52 && npm cache clean --force
USER node
ENV DATA_DIR=/home/node/data OMNIROUTE_SERVER_HOST=0.0.0.0 OMNIROUTE_HEADLESS=1 OMNIROUTE_MEMORY_MB=4096
COPY --chown=node:node seed/ /home/node/seed/
EXPOSE 7860
CMD mkdir -p "$DATA_DIR" && { [ -f "$DATA_DIR/storage.sqlite" ] || cp /home/node/seed/storage.sqlite "$DATA_DIR/"; } && exec omniroute serve --no-open --port 7860
