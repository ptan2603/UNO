FROM node:24-alpine
WORKDIR /srv/game
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY portal.js guard.js network.js engine.js server.js lobby-core.js Sac-Den-1.0.3.html ./
COPY pwa ./pwa
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node","server.js"]
