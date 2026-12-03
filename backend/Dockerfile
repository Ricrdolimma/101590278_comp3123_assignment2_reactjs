FROM node:24-bookworm-slim

WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --chown=node:node . .

RUN mkdir -p uploads logs \
    && chown -R node:node uploads logs

USER node

EXPOSE 8081

CMD ["node", "server.js"]