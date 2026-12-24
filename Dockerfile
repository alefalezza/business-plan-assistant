# Interfaccia: Vite prepara i file in dist
FROM node:24-alpine AS interfaccia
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
COPY --from=interfaccia /app/dist ./dist
RUN mkdir /dati && chown node:node /dati
# Dentro il contenitore si ascolta ovunque: a limitare l'accesso è la porta pubblicata in compose.yaml
ENV CARTELLA_DATI=/dati PORT=8080 INDIRIZZO=0.0.0.0
VOLUME /dati
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1:8080/api/stato || exit 1
CMD ["node", "src/server/index.ts"]
