# syntax=docker/dockerfile:1

# Stage 1: Build React (Vite) frontend
FROM node:20-alpine AS client-builder
WORKDIR /app

COPY client/package.json client/package-lock.json ./client/
RUN npm ci --prefix client

COPY client/ ./client/
RUN npm run build --prefix client

# Stage 2: Production Node.js + Express server (serves API + built client/dist)
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5050

COPY server/package.json server/package-lock.json ./server/
RUN npm ci --omit=dev --prefix server && npm cache clean --force

COPY server/src ./server/src
COPY seed ./seed
COPY --from=client-builder /app/client/dist ./client/dist

RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
  && chown -R appuser:appgroup /app

USER appuser

EXPOSE 5050

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:5050/api/health || exit 1

CMD ["node", "server/src/index.js"]
