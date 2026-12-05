# Start API (expects embedded Postgres already running via start-db.ps1)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$nodeDir = Join-Path $root "tools\node-v22.16.0-win-x64"
$env:Path = "$nodeDir;$env:Path"
Set-Location (Join-Path $root "backend")
npm start
