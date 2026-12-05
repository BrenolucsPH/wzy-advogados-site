# Etapa 1: build das páginas (precisa das dependências de desenvolvimento, ex.: fontes)
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
ARG NODE_ENV=production
ENV NODE_ENV=$NODE_ENV
# Dados públicos do escritório e SITE_URL entram como build args (ver README)
ARG SITE_URL FIRM_NAME FIRM_LEGAL_NAME FIRM_CNPJ FIRM_OAB_REGISTRATION FIRM_ADDRESS FIRM_PHONE FIRM_WHATSAPP FIRM_EMAIL FIRM_HOURS DPO_NAME PRIVACY_EMAIL LEAD_RETENTION_DAYS
RUN node src/site/build.js

# Etapa 2: imagem final só com o necessário para rodar
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY src/server ./src/server
COPY src/site/content/legal-version.js ./src/site/content/legal-version.js
COPY scripts/backup.js scripts/backup-lib.js scripts/restore.js ./scripts/
COPY --from=build /app/dist ./dist
RUN mkdir -p /data && chown node:node /data
USER node
ENV DATABASE_PATH=/data/wzy.sqlite
EXPOSE 3000
HEALTHCHECK CMD wget -qO- http://127.0.0.1:${PORT:-3000}/healthz || exit 1
CMD ["node", "src/server/index.js"]
