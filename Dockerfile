# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY openapi.yaml ./
COPY seed-data ./seed-data
COPY src ./src

RUN npm run build

# Stage 2: Run
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/openapi.yaml ./openapi.yaml
COPY --from=builder /app/seed-data ./seed-data

EXPOSE 3000

USER node

CMD ["sh", "-c", "npm run migration:run:js && npm start"]
