@echo off
cd /d "%~dp0backend"
start "Gestao Backend" cmd /k npm run dev
timeout /t 3 /nobreak > nul
start "" "http://localhost:3001"
