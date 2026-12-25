# Interfaccia: Vite prepara i file in dist
FROM node:24-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.ts ./
COPY src ./src
RUN npm run build

# App: solo il server e le sue dipendenze. Node.js esegue TypeScript direttamente.
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src/server ./src/server
COPY src/shared ./src/shared
COPY --from=web /app/dist ./dist
RUN mkdir /data && chown node:node /data
# Dentro il contenitore si ascolta ovunque: a limitare l'accesso è la porta pubblicata in compose.yaml
ENV DATA_DIR=/data PORT=8080 BIND_ADDRESS=0.0.0.0
VOLUME /data
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1:8080/api/status || exit 1
CMD ["node", "src/server/index.ts"]
