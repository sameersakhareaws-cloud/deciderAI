#!/bin/bash
# DeciderAI build script
# No backend build step needed — tsx runs TypeScript directly in production.
# Just rebuild the frontend.

set -e

echo "=== Building frontend ==="
cd ~/Desktop/Projects/deciderAI/frontend
npx vite build

echo "=== Build complete ==="
echo "Backend: tsx src/server.ts (no build step needed)"
echo "Frontend: dist/ (served by Express on port 3001)"
echo ""
echo "To restart: pm2 restart deciderai"
