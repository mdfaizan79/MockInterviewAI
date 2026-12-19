# syntax=docker/dockerfile:1
FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=5001 \
    TZ=UTC

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# Run as the unprivileged node user. Uploads stay in memory, so no writable
# app directories are needed at runtime.
USER node

EXPOSE 5001
CMD ["node", "server.js"]
