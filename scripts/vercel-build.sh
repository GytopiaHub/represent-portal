#!/usr/bin/env bash
# Vercel's build command (vercel.json). Migrates the production database before
# building, so new code never goes live ahead of its tables (SRS NFR-7).
# Previews only build: they share the development branch, which is migrated by hand.
set -euo pipefail

case "${VERCEL_ENV:-}" in
  production) npm run db:migrate ;;
  preview) echo "Preview build: skipping migrations." ;;
  *)
    echo "VERCEL_ENV is '${VERCEL_ENV:-}', expected production or preview." >&2
    echo "Turn on access to System Environment Variables in the Vercel project settings." >&2
    exit 1
    ;;
esac

npm run build
