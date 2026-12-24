# syntax=docker/dockerfile:1
#
# LearnHub production image: builds the React client, installs the server's
# production dependencies, then serves the API + built client from one Node
# process (see server/src/app.js, which serves client/dist when NODE_ENV=production).

# ---- 1. Build the React (Vite) client ----
FROM node:22-bookworm-slim AS client-build
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---- 2. Install server production dependencies (native bcrypt needs build tools) ----
FROM node:22-bookworm-slim AS server-deps
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# ---- 3. Runtime ----
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=3000
WORKDIR /app

COPY --from=server-deps /app/server/node_modules ./server/node_modules
COPY server/ ./server/
COPY --from=client-build /app/client/dist ./client/dist
# Seed content for the optional one-off import (RUN_IMPORT=1): notes/ PDFs and
# quiz-data/ JSON. Kept out of the runtime path otherwise.
COPY notes/ ./notes/
COPY quiz-data/ ./quiz-data/
# Root package.json so a platform-supplied `npm start` at /app also resolves
# (its start script delegates to the server package).
COPY package.json ./package.json

# Private upload directory (mount a volume here so files survive restarts).
RUN mkdir -p /app/server/uploads

EXPOSE 3000
# Run the API from the server package: server/package.json's start script is
# `node src/server.js`. server/src/server.js binds config.port (PORT above) on
# 0.0.0.0 and creates any missing tables before it starts listening.
WORKDIR /app/server
CMD ["node", "src/server.js"]
