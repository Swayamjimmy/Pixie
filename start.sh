#!/bin/sh
# Run database migrations to ensure the schema is up to date
npx prisma migrate deploy
# Start the background worker process
npx tsx src/worker.ts &
# Start the Express server in the foreground
npx tsx src/server.ts