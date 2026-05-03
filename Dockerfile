# Stage 1: Build stage - install deps and generate Prisma client
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files and install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy Prisma schema and config, then generate the client
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" npx prisma generate

# Copy all remaining source files
COPY . .

# Stage 2: Production stage - only copy what the app needs to run
FROM node:20-alpine AS runner

WORKDIR /app

# Create a non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copy runtime files from the builder stage
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/generated ./generated
COPY --from=builder /app/package.json ./
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./
COPY --from=builder /app/src ./src
COPY --from=builder /app/public ./public
COPY --from=builder /app/tsconfig.json ./
COPY --from=builder /app/start.sh ./

# Create directories for uploaded and processed files
RUN mkdir -p uploads processed && chown -R appuser:appgroup /app

# Switch to the non-root user
USER appuser

EXPOSE 3000

# Run the startup script
CMD ["sh", "start.sh"]