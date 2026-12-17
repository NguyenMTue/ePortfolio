#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "[entrypoint] Syncing PostgreSQL schema..."
  if [ -d "prisma/migrations" ] && [ "$(ls -A prisma/migrations 2>/dev/null)" ]; then
    prisma migrate deploy
  else
    prisma db push --skip-generate
  fi

  if [ -f "prisma/triggers.sql" ]; then
    echo "[entrypoint] Applying PostgreSQL anti-tamper triggers..."
    prisma db execute --file prisma/triggers.sql --schema prisma/schema.prisma
  fi

  if [ -f "prisma/seed.ts" ]; then
    echo "[entrypoint] Running idempotent seed..."
    tsx prisma/seed.ts
  fi
fi

echo "[entrypoint] Starting Next.js server..."
exec node server.js
