# Imagen Node.js 22 autogestionable para LexIAParaguay (con Tesseract OCR SPA + Poppler PDF)
FROM node:22-slim AS builder

WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app

# Dependencias del sistema gratuitas para OCR local en español y rasterización de PDF escaneados
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-spa \
    poppler-utils \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV PORT=8080
ENV PRIVATE_STORAGE_DIR=/app/storage/private_docs
ENV OCR_LANGS=spa

RUN mkdir -p /app/storage/private_docs

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.js ./server.js
COPY --from=builder /app/migrations ./migrations
COPY --from=builder /app/scripts ./scripts

EXPOSE 8080

CMD ["node", "server.js"]
