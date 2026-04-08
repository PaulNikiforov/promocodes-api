# ─── Promo Code API — one-command setup (Windows PowerShell) ───
# Prerequisites: Docker Desktop must be installed and running.
# Usage: powershell -ExecutionPolicy Bypass -File setup.ps1

$ErrorActionPreference = "Stop"

function Info($msg)  { Write-Host "[OK] $msg" -ForegroundColor Green }
function Warn($msg)  { Write-Host "[!]  $msg" -ForegroundColor Yellow }
function Fail($msg)  { Write-Host "[X]  $msg" -ForegroundColor Red; exit 1 }

# ── 1. Check Docker ──
try {
    $null = Get-Command docker -ErrorAction Stop
} catch {
    Fail "Docker not found. Install Docker Desktop: https://www.docker.com/products/docker-desktop"
}
$dockerInfo = docker info 2>&1
if ($LASTEXITCODE -ne 0) {
    Fail "Docker is not running. Start Docker Desktop and try again."
}
Info "Docker is running"

# ── 2. Create .env if missing ──
if (Test-Path ".env") {
    Warn ".env already exists — skipping creation (delete it and re-run to regenerate)"
} else {
    Copy-Item ".env.example" ".env"

    function Generate-Key {
        # Use Node.js (most likely available since this is a Node project)
        try {
            $key = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" 2>$null
            if ($key) { return $key.Trim() }
        } catch {}
        # Fallback to .NET
        $bytes = New-Object byte[] 32
        [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
        return ($bytes | ForEach-Object { $_.ToString("x2") }) -join ""
    }

    $apiKey      = Generate-Key
    $adminApiKey = Generate-Key
    $dbPassword  = (Generate-Key).Substring(0, 32)

    $content = Get-Content ".env" -Raw
    $content = $content -replace "replace-with-a-random-client-key", $apiKey
    $content = $content -replace "replace-with-a-random-admin-key", $adminApiKey
    $content = $content -replace "replace-with-strong-password", $dbPassword
    Set-Content ".env" $content -NoNewline

    Info "Created .env with generated API keys and DB password"
}

# ── 3. Build and start ──
Info "Starting containers (this may take 1-2 minutes on first run)..."
docker compose up --build -d
if ($LASTEXITCODE -ne 0) {
    Fail "docker compose up failed. Check the output above."
}

# ── 4. Wait for the app to be healthy ──
Write-Host -NoNewline "Waiting for API to become ready"
$ready = $false
for ($i = 1; $i -le 30; $i++) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000/api/promocodes" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
        if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) {
            Write-Host ""
            Info "API is ready!"
            $ready = $true
            break
        }
    } catch {}
    Write-Host -NoNewline "."
    Start-Sleep -Seconds 1
}
if (-not $ready) {
    Write-Host ""
    Warn "API did not respond in 30 seconds. Check logs: docker compose logs app"
}

# ── 5. Print summary ──
Write-Host ""
Write-Host "=============================================="
Write-Host "  Promo Code API is running"
Write-Host "=============================================="
Write-Host ""
Write-Host "  API:         http://localhost:3000/api/promocodes"
Write-Host "  Swagger UI:  http://localhost:3000/docs"
Write-Host ""
Write-Host "  Your API keys are stored in .env"
Write-Host ""
Write-Host "  Useful commands:"
Write-Host "    docker compose logs -f app    — view app logs"
Write-Host "    docker compose down           — stop everything"
Write-Host "    docker compose up -d          — start again"
Write-Host ""

# ── 6. Open browser ──
Start-Process "http://localhost:3000/docs"
