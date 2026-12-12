@echo off
title POS Termil Comercial AO - Parar Sistema

echo ================================================
echo    POS TERMIL COMERCIAL AO - A PARAR O SISTEMA
echo ================================================
echo.

echo A parar o frontend (porta 3000)...
for /f "tokens=5" %%a in ('netstat -ano ^| find ":3000" ^| find "LISTENING"') do taskkill /PID %%a /T /F >nul 2>&1

echo A parar o backend (porta 8000)...
for /f "tokens=5" %%a in ('netstat -ano ^| find ":8000" ^| find "LISTENING"') do taskkill /PID %%a /T /F >nul 2>&1

echo.
echo Sistema parado.
pause
