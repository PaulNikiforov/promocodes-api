# Promo Code API

REST API for managing promotional codes and their activations. Built with Node.js, Express, TypeORM, and PostgreSQL.

---

## Quick Start (one command)

> **Prerequisite:** Docker Desktop must be installed and running. If not installed yet, see [installation instructions below](#1-install-docker-desktop).

**Windows** (PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File setup.ps1
```

**macOS / Linux** (Terminal):

```bash
bash setup.sh
```

The script will:
1. Check that Docker is running
2. Create `.env` with auto-generated API keys and DB password
3. Build and start the containers
4. Wait for the API to become ready
5. Open Swagger UI in the browser

When it finishes, **http://localhost:3000/docs** opens automatically — Swagger UI with all endpoints ready to try.

To stop: `docker compose down`. To start again: `docker compose up -d`.

> **Windows users:** if you use Git Bash instead of PowerShell, run `bash setup.sh` — it works there too.

**If you don't want to use the script**, follow the manual instructions below.

---

## Manual Setup (Docker)

### 1. Install Docker Desktop

Docker Desktop is an application that runs containers (isolated environments with the database and the app). Download and install the version for your OS:

| OS | Download link | Notes |
|---|---|---|
| **Windows** | [Docker Desktop for Windows](https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe) | Requires Windows 10/11. The installer will offer to enable WSL 2 — accept it. A reboot may be required after installation. |
| **macOS (Apple Silicon)** | [Docker Desktop for Mac (Apple chip)](https://desktop.docker.com/mac/main/arm64/Docker.dmg) | For Macs with M1/M2/M3/M4 chips. |
| **macOS (Intel)** | [Docker Desktop for Mac (Intel)](https://desktop.docker.com/mac/main/amd64/Docker.dmg) | For Macs with Intel processors. To check your chip: Apple menu → "About This Mac". |

After installation, launch Docker Desktop. Wait until the whale icon in the system tray (Windows) or menu bar (macOS) stops animating — that means Docker is ready.

> **How to verify:** open a terminal and run `docker --version`. If you see a version number, everything is installed correctly.

**Where to type commands:**

| OS | Terminal |
|---|---|
| **Windows** | PowerShell (search "PowerShell" in the Start menu) or [Git Bash](https://gitforwindows.org/) |
| **macOS** | Terminal (Applications → Utilities → Terminal) |

### 2. Create the configuration file

Copy the template:

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Open `.env` in any text editor (Notepad, VS Code, etc.) and replace the placeholder values:

| Variable | What to put |
|---|---|
| `DB_PASSWORD` | Any password (e.g. `mysecretpassword`) |
| `API_KEY` | Any long random string — this is the client API key |
| `ADMIN_API_KEY` | Another long random string — this is the admin API key |

You can generate random strings by running (works on any OS where Node.js is installed):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Or in PowerShell without Node.js:

```powershell
-join ((1..32) | ForEach-Object { '{0:x2}' -f (Get-Random -Max 256) })
```

All other values have sensible defaults and can be left as-is.

### 3. Start the project

```bash
docker compose up --build
```

Wait until you see log output from the `promocodes-app` container. The database migrations run automatically on startup.

### 4. Verify it works

Open http://localhost:3000/docs in your browser. You should see the Swagger UI with all API endpoints.

### 5. Stop the project

Press `Ctrl+C` in the terminal (both Windows and macOS), or run in a separate terminal:

```bash
docker compose down
```

---

## Using the API

### Authentication

All endpoints require the `X-API-Key` header:

- **Admin key** (`ADMIN_API_KEY`) — for creating, listing, and deactivating promo codes, and viewing activations
- **Client key** (`API_KEY`) — for activating promo codes

In the Swagger UI (http://localhost:3000/docs), authentication is pre-filled automatically in development mode.

### Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/promocodes` | admin | Create a promo code |
| `GET` | `/api/promocodes` | admin | List promo codes (paginated) |
| `GET` | `/api/promocodes/:id` | admin | Get a promo code by ID |
| `DELETE` | `/api/promocodes/:id` | admin | Deactivate a promo code |
| `POST` | `/api/promocodes/:id/activations` | client | Activate a promo code |
| `GET` | `/api/promocodes/:id/activations` | admin | List activations for a code |

### curl examples

```bash
# Set your keys (from .env)
export API_KEY="<your-client-key>"
export ADMIN_API_KEY="<your-admin-key>"

# Create a promo code
curl -X POST http://localhost:3000/api/promocodes \
  -H "X-API-Key: $ADMIN_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "SUMMER2025",
    "discount": 15,
    "maxActivations": 100,
    "expiresAt": "2026-09-01T00:00:00.000Z"
  }'

# List all promo codes
curl -H "X-API-Key: $ADMIN_API_KEY" \
  "http://localhost:3000/api/promocodes?page=1&limit=20"

# Activate a promo code (replace <id> with actual ID from create response)
curl -X POST http://localhost:3000/api/promocodes/<id>/activations \
  -H "X-API-Key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'
```

---

## Error Response Format

All errors return a unified JSON structure:

```json
{
  "statusCode": 409,
  "message": "Promo code 'SUMMER2025' already exists",
  "error": "Conflict"
}
```

---

## Development Setup (without Docker)

For contributors who want to run the project locally without Docker.

### Prerequisites

- Node.js 20 LTS
- PostgreSQL 16

### Steps

1. Install dependencies:

```bash
npm install
```

2. Create and configure `.env` (same as [step 2 above](#2-create-the-configuration-file)).

3. Create the database:

```bash
psql -U postgres -c "CREATE DATABASE promocodes;"
```

4. Apply migrations:

```bash
npm run migration:run
```

5. Start in development mode (with hot reload):

```bash
npm run dev
```

Mock promo codes are seeded automatically from `seed-data/mock_promocodes.csv` when `NODE_ENV` is not `production`.

### Production-style local run

```bash
npm run build
npm run migration:run:js
npm start
```

### Run tests

```bash
npm test
```

---

## Environment Variables

Full reference for `.env`:

| Variable | Required | Default | Description |
|---|---|---|---|
| `DB_USERNAME` | yes | — | PostgreSQL username |
| `DB_PASSWORD` | yes | — | PostgreSQL password |
| `API_KEY` | yes | — | Client-role API key |
| `ADMIN_API_KEY` | yes | — | Admin-role API key (must differ from `API_KEY`) |
| `DB_HOST` | no | `localhost` | PostgreSQL host |
| `DB_PORT` | no | `5432` | PostgreSQL port |
| `DB_NAME` | no | `promocodes` | PostgreSQL database name |
| `APP_PORT` | no | `3000` | HTTP listen port |
| `NODE_ENV` | no | — | Set to `production` to disable Swagger dev auth and seed data |
| `CORS_ORIGIN` | no | — | Comma-separated allowed origins (`*` to allow all) |
| `JSON_BODY_LIMIT` | no | `16kb` | Max request body size |
| `ACTIVATION_RATE_LIMIT_WINDOW_MS` | no | `60000` | Rate limit window (ms) |
| `ACTIVATION_RATE_LIMIT_MAX` | no | `5` | Max activation requests per window per IP per code |
