param(
  [string]$RepoUrl = "",
  [string]$CommitMessage = "",
  [string]$GitUserName = "",
  [string]$GitUserEmail = "",
  [switch]$SkipBuild,
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"

$driveDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$gitDir = Join-Path $env:LOCALAPPDATA "LernAtlas-git"
$env:PATH = "C:\Program Files\Git\cmd;C:\Program Files\nodejs;" + $env:PATH

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  throw "Git wurde nicht gefunden. Bitte Git for Windows installieren."
}

if (-not $SkipBuild) {
  Write-Output "1/3: Production-Build wird ausgefuehrt..."
  $buildScript = Join-Path $driveDir "Build-Lerncockpit.ps1"
  & powershell -ExecutionPolicy Bypass -File $buildScript
  if ($LASTEXITCODE -ne 0) {
    throw "Build fehlgeschlagen (Exit-Code $LASTEXITCODE)."
  }
}

Write-Output "2/3: Spiegele Projektdateien in lokales Git-Arbeitsverzeichnis ($gitDir)..."
New-Item -ItemType Directory -Force -Path $gitDir | Out-Null
robocopy $driveDir $gitDir /MIR /XD node_modules dist .git /XF .env .env.local *.local /NFL /NDL /NJH /NJS | Out-Null
if ($LASTEXITCODE -ge 8) {
  throw "Robocopy fehlgeschlagen (Exit-Code $LASTEXITCODE)."
}

Push-Location $gitDir
try {
  if (-not (Test-Path (Join-Path $gitDir ".git"))) {
    Write-Output "Initialisiere neues lokales Git-Repository (Branch: main)..."
    git init -b main
    if ($LASTEXITCODE -ne 0) { throw "git init fehlgeschlagen." }
  }

  $currentName = (git config user.name 2>$null)
  if (-not $currentName) { $currentName = (git config --global user.name 2>$null) }
  if ($GitUserName) {
    git config user.name $GitUserName
  } elseif (-not $currentName -and -not $DryRun) {
    $inputName = Read-Host "Git user.name (z.B. Samuel)"
    if ($inputName) { git config user.name $inputName }
  }

  $currentEmail = (git config user.email 2>$null)
  if (-not $currentEmail) { $currentEmail = (git config --global user.email 2>$null) }
  if ($GitUserEmail) {
    git config user.email $GitUserEmail
  } elseif (-not $currentEmail -and -not $DryRun) {
    $inputEmail = Read-Host "Git user.email (deine GitHub-E-Mail)"
    if ($inputEmail) { git config user.email $inputEmail }
  }

  $remotes = @(git remote)
  $existingRemote = ""
  if ($remotes -contains "origin") {
    $existingRemote = (git remote get-url origin)
  }
  if ($RepoUrl) {
    if ($existingRemote) {
      git remote set-url origin $RepoUrl
    } else {
      git remote add origin $RepoUrl
    }
    $existingRemote = $RepoUrl
  } elseif (-not $existingRemote -and -not $DryRun) {
    $inputRemote = Read-Host "GitHub Repo-URL (z.B. https://github.com/DEIN-NAME/lernatlas.git)"
    if (-not $inputRemote) {
      throw "Keine GitHub Repo-URL angegeben. Abbruch."
    }
    git remote add origin $inputRemote
    $existingRemote = $inputRemote
  }

  if ($DryRun) {
    Write-Output "3/3: DryRun abgeschlossen. Aktueller Git-Status in $gitDir :"
    git status --short
    exit 0
  }

  Write-Output "3/3: Committe und pushe auf origin/main..."
  git add -A
  $changes = git status --porcelain
  if ($changes) {
    if (-not $CommitMessage) {
      $CommitMessage = "Update LernAtlas $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
    }
    git commit -m $CommitMessage
    if ($LASTEXITCODE -ne 0) { throw "git commit fehlgeschlagen." }
  } else {
    Write-Output "Keine neuen Aenderungen fuer einen Commit gefunden."
  }

  if ($env:GIT_SSL_CAINFO) {
    git -c http.sslbackend=openssl push -u origin main
  } else {
    git push -u origin main
  }
  if ($LASTEXITCODE -ne 0) { throw "git push fehlgeschlagen." }

  Write-Output ""
  Write-Output "Erfolgreich zu GitHub gepusht!"
  if ($existingRemote -match "github\.com[:/]([^/]+)/([^/.]+)") {
    $owner = $Matches[1]
    $repo = $Matches[2]
    Write-Output "Erwartete GitHub-Pages-URL: https://$owner.github.io/$repo/"
    Write-Output "Falls noch nicht aktiv: Auf GitHub unter Settings -> Pages -> Source 'GitHub Actions' waehlen."
  }
} finally {
  Pop-Location
}
