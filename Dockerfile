FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies for native modules
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package*.json ./
COPY webview-ui/package*.json ./webview-ui/

# Install all dependencies (including dev)
RUN npm ci
RUN cd webview-ui && npm ci

# Copy source
COPY . .

# Build
RUN npm run build

# ── Production image ─────────────────
FROM node:20-alpine

WORKDIR /app

# Install runtime deps for better-sqlite3
RUN apk add --no-cache sqlite

# Copy built files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

# Install only production deps
RUN npm ci --omit=dev

# Persist data volume
VOLUME /root/.pixel-agents

EXPOSE 3456

CMD ["node", "dist/server.js"]
