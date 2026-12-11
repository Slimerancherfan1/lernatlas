@echo off
title LernAtlas - Gamified Lerncockpit
cd /d "%~dp0"
echo Starte LernAtlas auf http://localhost:5173 ...
start "" "http://localhost:5173"
if exist "C:\Program Files\nodejs\node.exe" (
  "C:\Program Files\nodejs\node.exe" server.mjs
) else (
  node server.mjs
)
pause
