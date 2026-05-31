FROM node:22-alpine

WORKDIR /app

# Copy backend source
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --only=production

# Copy backend source files
COPY backend/src ./backend/src/
COPY backend/tsconfig.json ./backend/

# Copy and build frontend
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm ci
COPY frontend/ ./frontend/
RUN cd frontend && npx vite build

# Copy root files
COPY ecosystem.config.js .

# Create data directory
RUN mkdir -p /app/data

# Generate config.json at runtime if not present
COPY docker-entrypoint.sh /
RUN chmod +x /docker-entrypoint.sh

EXPOSE 3001

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["npx", "tsx", "backend/src/server.ts"]
