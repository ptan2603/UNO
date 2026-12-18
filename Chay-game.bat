@echo off
cd /d "%~dp0"
if not exist node_modules\ws\package.json (
  call npm install --omit=dev --ignore-scripts --no-fund --no-audit
  if errorlevel 1 goto end
)
node server.js
:end
pause
