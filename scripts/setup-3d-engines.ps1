[CmdletBinding()]
param(
    [switch]$InstallGodot,
    [switch]$InstallUnityHub
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot

Write-Host "=== AnimStudio AI Windows 3D Engines Check ===" -ForegroundColor Cyan

if ($InstallGodot) {
    Write-Host "Installing Godot Engine (Mono / .NET) via winget..." -ForegroundColor Yellow
    winget install --exact --id GodotEngine.GodotEngine.Mono --accept-source-agreements --accept-package-agreements
}

if ($InstallUnityHub) {
    Write-Host "Installing Unity Hub via winget (sign in & install Unity Editor with Universal RP)..." -ForegroundColor Yellow
    winget install --exact --id Unity.UnityHub --accept-source-agreements --accept-package-agreements
}

# 1. Godot 4 .NET Check & Build
$pkgRoot = Join-Path $env:LOCALAPPDATA "Microsoft\WinGet\Packages"
$godotExe = Get-ChildItem -Path $pkgRoot -Filter "*console*.exe" -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match "GodotEngine\.GodotEngine\.Mono" } |
    Select-Object -First 1 -ExpandProperty FullName
if (-not $godotExe) {
    $cmd = Get-Command godot_console, godot -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($cmd) { $godotExe = $cmd.Source }
}

if ($godotExe) {
    Write-Host "[OK] Godot 4 .NET found: $godotExe" -ForegroundColor Green
    $godotDir = Split-Path -Parent $godotExe
    $nupkgs = Join-Path $godotDir "GodotSharp\Tools\nupkgs"
    $csproj = Join-Path $repoRoot "engines\godot-3d-studio\AnimStudioGodot3D.csproj"
    if (Test-Path $csproj) {
        if (Test-Path $nupkgs) {
            dotnet build $csproj -p:RestoreAdditionalProjectSources=$nupkgs
        } else {
            dotnet build $csproj
        }
    }
} else {
    Write-Host "[MISSING] Godot 4 .NET not found. Run: .\scripts\setup-3d-engines.ps1 -InstallGodot" -ForegroundColor Yellow
}

# 2. Unity Editor Check
$unityPaths = @(
    "${env:ProgramFiles}\Unity\Hub\Editor\*\Editor\Unity.exe",
    "${env:LOCALAPPDATA}\Programs\Unity\Hub\Editor\*\Editor\Unity.exe",
    "D:\Unity\Hub\Editor\*\Editor\Unity.exe"
)
$unityExe = $unityPaths | ForEach-Object { Get-Item $_ -ErrorAction SilentlyContinue } |
    Sort-Object FullName -Descending |
    Select-Object -First 1 -ExpandProperty FullName
if ($unityExe) {
    Write-Host "[OK] Unity Editor found: $unityExe" -ForegroundColor Green
    Write-Host "     Unity project path: $(Join-Path $repoRoot 'engines\experimental\unity-3d-studio')" -ForegroundColor Gray
} else {
    Write-Host "[INFO] Unity Editor not installed. Run: .\scripts\setup-3d-engines.ps1 -InstallUnityHub (or install Unity 2022/6000 via Hub)" -ForegroundColor Yellow
}

# 3. Node + Edge/Chrome WebGL Check
$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
    Write-Host "[OK] Node.js found: $($node.Source)" -ForegroundColor Green
} else {
    Write-Host "[MISSING] Node.js not found on PATH." -ForegroundColor Yellow
}
