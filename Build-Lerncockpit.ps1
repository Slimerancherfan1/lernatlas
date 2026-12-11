$driveDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$localDir = Join-Path $env:LOCALAPPDATA "LernAtlas-build"
New-Item -ItemType Directory -Force -Path $localDir | Out-Null

robocopy $driveDir $localDir /MIR /XD node_modules dist .git /NFL /NDL /NJH /NJS | Out-Null
if ($LASTEXITCODE -ge 8) {
  exit $LASTEXITCODE
}
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
Push-Location $localDir
if (-not (Test-Path "node_modules")) {
  npm install --no-audit --no-fund
}
npm run build
$buildExit = $LASTEXITCODE
if ($buildExit -eq 0) {
  robocopy (Join-Path $localDir "dist") (Join-Path $driveDir "dist") /MIR /NFL /NDL /NJH /NJS | Out-Null
  Write-Output "Build erfolgreich nach $driveDir\dist kopiert."
}
Pop-Location
exit $buildExit
