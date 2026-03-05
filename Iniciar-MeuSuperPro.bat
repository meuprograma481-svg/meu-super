@echo off
chcp 65001 >nul
title Meu Super Pro - Gestão de Faturas
cls

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║                                                              ║
echo ║           🏪 MEU SUPER PRO - Gestão de Faturas               ║
echo ║                                                              ║
echo ║     PostgreSQL Local + WebAuthn + Certificados Digitais      ║
echo ║                                                              ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

REM Verificar se Node.js está instalado
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js não está instalado!
    echo.
    echo Por favor, instale o Node.js primeiro:
    echo https://nodejs.org/ (versão LTS recomendada)
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js encontrado

REM Verificar se PostgreSQL está instalado
psql --version >nul 2>&1
if errorlevel 1 (
    echo ⚠️  PostgreSQL não encontrado no PATH
    echo    Certifique-se de que o PostgreSQL está instalado
    echo    e configurado corretamente.
    echo.
)

REM Verificar se node_modules existe
if not exist "node_modules" (
    echo.
    echo 📦 A instalar dependências... (pode demorar alguns minutos)
    echo.
    call npm install
    if errorlevel 1 (
        echo ❌ Erro ao instalar dependências
        pause
        exit /b 1
    )
    echo ✅ Dependências instaladas
) else (
    echo ✅ Dependências já instaladas
)

REM Verificar configuração do PostgreSQL
if not exist "config\database.json" (
    echo.
    echo 🗄️  CONFIGURAÇÃO DO POSTGRESQL
    echo.
    echo Parece que é a primeira vez que executa a aplicação.
    echo Vamos configurar a ligação à base de dados.
    echo.
    node scripts/setup-database.js
    if errorlevel 1 (
        echo ❌ Erro na configuração da base de dados
        pause
        exit /b 1
    )
)

echo.
echo 🚀 A iniciar aplicação...
echo.
echo ═══════════════════════════════════════════════════════════════
echo   A aplicação será aberta automaticamente no seu navegador
echo   ou na aplicação Electron (se configurado).
echo ═══════════════════════════════════════════════════════════════
echo.

REM Iniciar servidor
npm run server

if errorlevel 1 (
    echo.
    echo ❌ Erro ao iniciar o servidor
    echo.
    echo Possíveis causas:
    echo - PostgreSQL não está em execução
    echo - Configuração da base de dados incorreta
    echo - Porta 3001 já está em uso
    echo.
    echo Para reconfigurar a base de dados, apague o ficheiro:
    echo config\database.json
    echo.
    pause
    exit /b 1
)

echo.
echo 👋 Até breve!
timeout /t 2 >nul
