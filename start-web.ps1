# Start Next.js frontend
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$nodeDir = Join-Path $root "tools\node-v22.16.0-win-x64"
$env:Path = "$nodeDir;$env:Path"
Set-Location (Join-Path $root "frontend")
npm run dev
