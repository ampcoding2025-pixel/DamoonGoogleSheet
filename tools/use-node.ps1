# Add portable Node to PATH for this session
$nodeDir = Join-Path $PSScriptRoot "node-v22.16.0-win-x64"
$env:Path = "$nodeDir;$env:Path"
Write-Host "Node:" ((& "$nodeDir\node.exe" -v))
