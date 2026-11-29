# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# 1) Build do frontend (React + Vite)
# ---------------------------------------------------------------------------
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---------------------------------------------------------------------------
# 2) Dependências de produção do backend
# ---------------------------------------------------------------------------
FROM node:22-alpine AS backend-deps
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# ---------------------------------------------------------------------------
# 3) Imagem final: API + build estático na mesma origem
# ---------------------------------------------------------------------------
FROM node:22-alpine AS production
# postgresql-client permite gerar backups com `npm run backup`.
RUN apk add --no-cache postgresql-client
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3333 \
    SERVE_FRONTEND=true \
    FRONTEND_DIST=../frontend/dist \
    LOG_PRETTY=false

COPY --from=backend-deps /app/backend/node_modules ./backend/node_modules
COPY backend ./backend
COPY Banco_de_Dados ./Banco_de_Dados
COPY --from=frontend /app/frontend/dist ./frontend/dist

RUN mkdir -p /app/backend/var/emails /app/backend/var/backups \
 && chown -R node:node /app/backend/var

USER node
WORKDIR /app/backend
EXPOSE 3333

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3333)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
