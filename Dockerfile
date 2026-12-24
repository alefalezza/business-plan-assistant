FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY public ./public
RUN mkdir /dati && chown node:node /dati
ENV CARTELLA_DATI=/dati PORT=8080
VOLUME /dati
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1:8080/api/stato || exit 1
CMD ["node", "server/index.js"]
