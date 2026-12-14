<#
.SYNOPSIS
    Builds the backend, runs its unit tests, checks ffmpeg's filters, then runs the frontend unit tests.
.EXAMPLE
    .\scripts\verify-spoof-changes.ps1
.EXAMPLE
    .\scripts\verify-spoof-changes.ps1 -SkipFrontend
.NOTES
    Builds the Release configuration, so it works while the backend is running (dotnet run locks the Debug build).
    Double-click verify-spoof-changes.cmd to run it and keep the output in logs\verify-latest.log.
#>
[CmdletBinding()]
param(
    [switch]$SkipFrontend
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

Write-Host "=== 1/4 dotnet build (backend) ===" -ForegroundColor Cyan
dotnet build backend\backend.slnx --nologo -c Release
if ($LASTEXITCODE -ne 0) { throw "Build failed. The 'error' lines are above (and in logs\verify-latest.log)." }

Write-Host "=== 2/4 dotnet test (all unit tests, including the new script-timing tests) ===" -ForegroundColor Cyan
dotnet test tests\AnimStudio.Application.Tests --nologo -c Release
if ($LASTEXITCODE -ne 0) { throw "Tests failed. The failed test names and messages are above (and in logs\verify-latest.log)." }

Write-Host "=== 3/4 ffmpeg filters used by the render ===" -ForegroundColor Cyan
$ff = Get-Command ffmpeg -ErrorAction SilentlyContinue
if (-not $ff) {
    Write-Host "[SKIP] ffmpeg not found on PATH." -ForegroundColor Yellow
}
else {
    ffmpeg -hide_banner -loglevel error -y -f lavfi -i "sine=f=440:d=2" -af "alimiter=limit=0.9:attack=5:release=80:level=disabled" -f null -
    if ($LASTEXITCODE -ne 0) { throw "This ffmpeg build rejected the alimiter filter." }
    ffmpeg -hide_banner -loglevel error -y -f lavfi -i "color=c=blue:s=320x180:d=1:r=24" -c:v libx264 -preset fast -crf 18 -tune animation -profile:v high -pix_fmt yuv420p -f null -
    if ($LASTEXITCODE -ne 0) { throw "This ffmpeg build rejected the new x264 settings." }
    Write-Host "[OK] ffmpeg accepts the limiter and the new encoder settings." -ForegroundColor Green
}

Write-Host "=== 4/4 frontend unit tests ===" -ForegroundColor Cyan
if ($SkipFrontend) {
    Write-Host "[SKIP] -SkipFrontend was given." -ForegroundColor Yellow
}
else {
    Push-Location (Join-Path $repoRoot "frontend")
    $env:NG_CLI_ANALYTICS = "false"
    try {
        npx ng test --watch=false
        if ($LASTEXITCODE -ne 0) { throw "Frontend tests failed. The failed test names and messages are above (and in logs\verify-latest.log)." }
    }
    finally {
        Pop-Location
    }
}

Write-Host "All checks passed." -ForegroundColor Green
