# Start embedded PostgreSQL (keep this window open)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$nodeDir = Join-Path $root "tools\node-v22.16.0-win-x64"
$env:Path = "$nodeDir;$env:Path"
Set-Location (Join-Path $root "backend")
node scripts/start-embedded-pg.js
