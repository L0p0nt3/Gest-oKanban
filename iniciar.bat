@echo off
title Gestao - Iniciando...

echo.
echo [1/3] Liberando porta 3001 se em uso...
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":3001 "') do (
    taskkill /PID %%a /F 1>nul 2>nul
)
timeout /t 2 /nobreak >nul

echo [2/3] Iniciando servidor backend...
cd /d "%~dp0backend"
start "Gestao Backend" cmd /k npm run dev

echo [3/3] Aguardando servidor ficar pronto...
set TENTATIVAS=0

:LOOP
set /a TENTATIVAS+=1
if %TENTATIVAS% GTR 30 (
    echo.
    echo [ERRO] Servidor nao respondeu em 30 segundos.
    echo Verifique a janela "Gestao Backend" para detalhes.
    pause
    exit /b 1
)
timeout /t 1 /nobreak >nul
curl.exe -s --max-time 1 http://localhost:3001/api/health >nul 2>nul
if %ERRORLEVEL% NEQ 0 goto LOOP

echo.
echo Servidor pronto! Abrindo http://localhost:3001 no browser...
start "" "http://localhost:3001"
exit
