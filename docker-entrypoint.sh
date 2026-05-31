#!/bin/sh
set -e

# Generate config.json if it doesn't exist
if [ ! -f /app/config.json ]; then
  cat > /app/config.json <<EOF
{
  "openrouter": {
    "apiKey": "${OPENROUTER_API_KEY}",
    "baseUrl": "https://openrouter.ai/api/v1",
    "model": "openrouter/owl-alpha",
    "referer": "http://localhost:3001"
  },
  "searxng": {
    "url": "${SEARXNG_URL:-http://searxng:8080}",
    "format": "json"
  },
  "server": {
    "port": 3001
  }
}
EOF
  echo "[entrypoint] config.json generated"
fi

exec "$@"
