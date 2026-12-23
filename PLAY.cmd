@echo off
cd /d "%~dp0"
if not exist node_modules\vite\bin\vite.js call npm.cmd ci
if not exist dist\index.html call npm.cmd run build
start "PAW FRONT - Iskra" /min cmd /c "node node_modules\vite\bin\vite.js preview --host 127.0.0.1 --port 4186 --strictPort --open > preview.log 2>&1"
