@echo off
setlocal
set "LAVAUTOS_DEMO_DIR=%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  node "%~dp0servidor.mjs"
  pause
  exit /b
)
powershell -NoProfile -Command "$pkg = Get-AppxPackage OpenAI.CodexPrimaryRuntime | Sort-Object Version -Descending | Select-Object -First 1; if (!$pkg) { Write-Error 'Se requiere Node.js para iniciar la demo.'; exit 1 }; $bin = Join-Path $pkg.InstallLocation 'dependencies/node/bin/node.exe'; & $bin (Join-Path $env:LAVAUTOS_DEMO_DIR 'servidor.mjs')"
pause
