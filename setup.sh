#!/usr/bin/env bash
set -euo pipefail

# ─── Promo Code API — one-command setup ───
# Prerequisites: Docker Desktop must be installed and running.
# Usage: bash setup.sh

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

info()  { echo -e "${GREEN}[✓]${NC} $*"; }
warn()  { echo -e "${YELLOW}[!]${NC} $*"; }
error() { echo -e "${RED}[✗]${NC} $*"; exit 1; }

# ── 1. Check Docker ──
if ! command -v docker &>/dev/null; then
  error "Docker not found. Install Docker Desktop: https://www.docker.com/products/docker-desktop"
fi
if ! docker info &>/dev/null 2>&1; then
  error "Docker is not running. Start Docker Desktop and try again."
fi
info "Docker is running"

# ── 2. Create .env if missing ──
if [ -f .env ]; then
  warn ".env already exists — skipping creation (delete it and re-run to regenerate)"
else
  cp .env.example .env

  generate_key() { openssl rand -hex 32 2>/dev/null || python3 -c "import secrets; print(secrets.token_hex(32))" 2>/dev/null || node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"; }

  API_KEY=$(generate_key)
  ADMIN_API_KEY=$(generate_key)
  DB_PASSWORD=$(generate_key | head -c 32)

  # Replace placeholders in .env
  if [[ "$OSTYPE" == "darwin"* ]]; then
    sed -i '' "s/replace-with-a-random-client-key/$API_KEY/" .env
    sed -i '' "s/replace-with-a-random-admin-key/$ADMIN_API_KEY/" .env
    sed -i '' "s/replace-with-strong-password/$DB_PASSWORD/" .env
  else
    sed -i "s/replace-with-a-random-client-key/$API_KEY/" .env
    sed -i "s/replace-with-a-random-admin-key/$ADMIN_API_KEY/" .env
    sed -i "s/replace-with-strong-password/$DB_PASSWORD/" .env
  fi

  info "Created .env with generated API keys and DB password"
fi

# ── 3. Build and start ──
info "Starting containers (this may take 1-2 minutes on first run)..."
docker compose up --build -d

# ── 4. Wait for the app to be healthy ──
echo -n "Waiting for API to become ready"
for i in $(seq 1 30); do
  if curl -s -o /dev/null -w '' http://localhost:3000/api/promocodes 2>/dev/null; then
    echo ""
    info "API is ready!"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo ""
    warn "API did not respond in 30 seconds. Check logs: docker compose logs app"
  fi
  echo -n "."
  sleep 1
done

# ── 5. Print summary ──
echo ""
echo "════════════════════════════════════════════════════════"
echo "  Promo Code API is running"
echo "════════════════════════════════════════════════════════"
echo ""
echo "  API:         http://localhost:3000/api/promocodes"
echo "  Swagger UI:  http://localhost:3000/docs"
echo ""
echo "  Your API keys are stored in .env"
echo ""
echo "  Useful commands:"
echo "    docker compose logs -f app    — view app logs"
echo "    docker compose down           — stop everything"
echo "    docker compose up -d          — start again"
echo ""

# ── 6. Open browser ──
if command -v open &>/dev/null; then
  open "http://localhost:3000/docs"
elif command -v xdg-open &>/dev/null; then
  xdg-open "http://localhost:3000/docs"
elif command -v start &>/dev/null; then
  start "http://localhost:3000/docs"
fi
