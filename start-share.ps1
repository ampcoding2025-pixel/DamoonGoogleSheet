# Deploy on this machine for LAN sharing (UI on :3000, API on :3001)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$nodeDir = Join-Path $root "tools\node-v22.16.0-win-x64"
$env:Path = "$nodeDir;$env:Path"

function Get-LanIp {
  $wifi = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.InterfaceAlias -match "Wi-?Fi|WLAN" -and $_.IPAddress -notlike "127.*" } |
    Select-Object -First 1 -ExpandProperty IPAddress
  if ($wifi) { return $wifi }
  $any = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.PrefixOrigin -ne "WellKnown" } |
    Select-Object -First 1 -ExpandProperty IPAddress
  return $any
}

Write-Host "==> Opening Windows Firewall for ports 3000/3001 (may prompt for elevation)..."
$fwScript = @'
$ErrorActionPreference = "SilentlyContinue"
foreach ($port in 3000, 3001) {
  $name = "Damoon Alipoor $port"
  if (-not (Get-NetFirewallRule -DisplayName $name -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName $name -Direction Inbound -Protocol TCP -LocalPort $port -Action Allow -Profile Any | Out-Null
  }
}
'@
$fwPath = Join-Path $env:TEMP "damoon-fw.ps1"
Set-Content -Path $fwPath -Value $fwScript -Encoding UTF8
try {
  Start-Process powershell -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$fwPath`"" -Wait -ErrorAction Stop
  Write-Host "Firewall rules OK"
} catch {
  Write-Host "Could not elevate firewall (continue anyway). Add inbound TCP 3000 manually if needed."
}

# Stop previous listeners on our ports
foreach ($port in 3000, 3001) {
  Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object { if ($_ -and $_ -ne 0) { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue } }
}
Start-Sleep -Seconds 2

# Ensure Postgres is up
$pgUp = $false
try {
  $c = New-Object System.Net.Sockets.TcpClient
  $c.Connect("127.0.0.1", 5433)
  $c.Close()
  $pgUp = $true
} catch { $pgUp = $false }

if (-not $pgUp) {
  Write-Host "==> Starting embedded PostgreSQL..."
  Start-Process -FilePath "$nodeDir\node.exe" `
    -ArgumentList "scripts/start-embedded-pg.js" `
    -WorkingDirectory (Join-Path $root "backend") `
    -WindowStyle Minimized
  Start-Sleep -Seconds 10
}

Write-Host "==> Building frontend..."
Set-Location (Join-Path $root "frontend")
npm run build

Write-Host "==> Starting API (:3001)..."
Start-Process -FilePath "$nodeDir\node.exe" `
  -ArgumentList "src/index.js" `
  -WorkingDirectory (Join-Path $root "backend") `
  -WindowStyle Minimized

Start-Sleep -Seconds 2

Write-Host "==> Starting UI on 0.0.0.0:3000..."
$ip = Get-LanIp
Write-Host ""
Write-Host "========================================"
Write-Host " Share this URL on the same network:"
Write-Host "   http://${ip}:3000"
Write-Host " Local:"
Write-Host "   http://127.0.0.1:3000"
Write-Host "========================================"
Write-Host ""

Set-Location (Join-Path $root "frontend")
npm start
