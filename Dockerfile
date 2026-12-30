FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY client ./client
COPY server ./server
RUN npm run build && npm prune --omit=dev
ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["node","server/index.js"]
