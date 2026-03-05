@echo off
chcp 65001 >nul
title Meu Super Pro - Instalação
cls

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║                                                              ║
echo ║           🏪 MEU SUPER PRO - Instalação                      ║
echo ║                                                              ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

REM Verificar Node.js
echo 📋 Verificando Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js não está instalado!
    echo.
    echo Por favor, instale o Node.js primeiro:
    echo https://nodejs.org/ ^(versão LTS recomendada^)
    echo.
    start https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js encontrado
echo.

REM Verificar npm
echo 📋 Verificando npm...
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ npm não encontrado!
    pause
    exit /b 1
)
echo ✅ npm encontrado
echo.

REM Instalar dependências
echo 📦 A instalar dependências...
echo Isto pode demorar alguns minutos...
echo.

call npm install

if errorlevel 1 (
    echo.
    echo ❌ Erro ao instalar dependências
    echo.
    echo Tente executar manualmente:
    echo   npm install
    echo.
    pause
    exit /b 1
)

echo.
echo ✅ Dependências instaladas com sucesso!
echo.

REM Criar diretórios necessários
echo 📁 A criar diretórios...
if not exist "config" mkdir config
if not exist "certificados" mkdir certificados
echo ✅ Diretórios criados
echo.

REM Perguntar sobre configuração da base de dados
echo 🗄️  Deseja configurar a base de dados agora? (S/N)
set /p resposta=

if /i "%resposta%"=="S" (
    echo.
    node scripts/setup-database.js
)

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║                                                              ║
echo ║              ✅ INSTALAÇÃO CONCLUÍDA!                        ║
echo ║                                                              ║
echo ╠══════════════════════════════════════════════════════════════╣
echo ║                                                              ║
echo ║  Para iniciar a aplicação:                                   ║
echo ║     - Execute: Iniciar-MeuSuperPro.bat                       ║
echo ║     - Ou: npm run server                                     ║
echo ║                                                              ║
echo ║  Aceda a: http://localhost:3001                              ║
echo ║                                                              ║
echo ║  Login padrão:                                               ║
echo ║     Utilizador: Admin                                        ║
echo ║     Password: admin123                                       ║
echo ║                                                              ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

set /p iniciar="Deseja iniciar a aplicação agora? (S/N): "

if /i "%iniciar%"=="S" (
    call Iniciar-MeuSuperPro.bat
) else (
    pause
)
