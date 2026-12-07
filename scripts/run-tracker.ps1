<#
  Starts the people tracker for Video -> Cartoon on this computer (http://127.0.0.1:5190).
  First run: makes services/people-tracker/.venv, installs the pinned packages and fetches the
  models (about 63 MB, checksums verified). Later runs start straight away.

    npm run tracker            (from the repo root)
    powershell -ExecutionPolicy Bypass -File scripts\run-tracker.ps1 [-Gpu]

  With services/people-tracker/.env (TRACKER_JWT_SIGNING_KEY set) it checks family SSO tokens.
  Without one it runs in local development mode: no token, and only callers on this computer.
#>
param([switch]$Gpu)

$ErrorActionPreference = 'Stop'
$service = Join-Path $PSScriptRoot '..\services\people-tracker' | Resolve-Path
Set-Location $service

$python = Join-Path $service '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) {
    Write-Host '[tracker] Creating the Python environment (first run)...' -ForegroundColor Cyan
    $py = Get-Command py -ErrorAction SilentlyContinue
    if (-not $py) { $py = Get-Command python -ErrorAction SilentlyContinue }
    if (-not $py) { throw 'Python 3.11 or newer is needed: https://www.python.org/downloads/' }
    & $py.Source -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw 'Could not create .venv.' }
}

$requirements = if ($Gpu) { 'requirements-gpu.txt' } else { 'requirements.txt' }
$stamp = Join-Path $service ".venv\.installed-$requirements"
if (-not (Test-Path $stamp) -or (Get-Item $stamp).LastWriteTime -lt (Get-Item $requirements).LastWriteTime) {
    Write-Host "[tracker] Installing $requirements..." -ForegroundColor Cyan
    & $python -m pip install --disable-pip-version-check -q -r $requirements
    if ($LASTEXITCODE -ne 0) { throw 'pip install failed.' }
    New-Item -ItemType File -Force $stamp | Out-Null
}

& $python scripts\fetch_models.py models
if ($LASTEXITCODE -ne 0) { throw 'Fetching the models failed.' }

$hasKey = (Test-Path .env) -and (Select-String -Path .env -Pattern '^\s*TRACKER_JWT_SIGNING_KEY\s*=\s*[^<\s]' -Quiet)
if (-not $hasKey -and -not $env:TRACKER_JWT_SIGNING_KEY) {
    Write-Host '[tracker] No signing key in .env: local development mode (no token, this computer only).' -ForegroundColor Yellow
    $env:TRACKER_AUTH_MODE = 'local'
    $env:TRACKER_ENV = 'development'
}

Write-Host '[tracker] People tracker on http://127.0.0.1:5190 - Video to Cartoon uses it automatically. Ctrl+C stops it.' -ForegroundColor Green
& $python -m app
