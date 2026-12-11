$driveDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$localDir = Join-Path $env:LOCALAPPDATA "LernAtlas-build"
New-Item -ItemType Directory -Force -Path $localDir | Out-Null

robocopy $driveDir $localDir /E /XD node_modules dist .git /NFL /NDL /NJH /NJS | Out-Null
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
Push-Location $localDir
if (-not (Test-Path "node_modules")) {
  npm install --no-audit --no-fund
}
npm run build
if ($LASTEXITCODE -eq 0) {
  robocopy (Join-Path $localDir "dist") (Join-Path $driveDir "dist") /MIR /NFL /NDL /NJH /NJS | Out-Null
  Write-Output "Build erfolgreich nach $driveDir\dist kopiert."
}
Pop-Location
