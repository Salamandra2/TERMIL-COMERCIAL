@echo off
title Mercadinho POS - Sistema Completo
color 0A

echo ========================================
echo   MERCADINHO POS - SISTEMA COMPLETO
echo   Angola - Kwanza (AOA)
echo ========================================
echo.

echo [1/3] Verificando ambiente...
cd /d "%~dp0"

echo.
echo [2/3] Iniciando BACKEND...
start "Backend" cmd /k "cd backend && call ..\venv\Scripts\activate.bat && uvicorn main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak >nul

echo.
echo [3/3] Iniciando FRONTEND...
start "Frontend" cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo   SISTEMA INICIADO COM SUCESSO!
echo ========================================
echo.
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:3000
echo   Docs API: http://localhost:8000/docs
echo.
echo   Credenciais:
echo   Usuario: admin
echo   Senha:   admin123
echo.
echo   Pressione qualquer tecla para fechar...
echo ========================================
pause >nul
