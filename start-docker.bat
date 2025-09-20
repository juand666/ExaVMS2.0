@echo off
REM Script para iniciar ExaVMS 2.0 con Docker Compose

echo 🚀 Iniciando ExaVMS 2.0 con Docker Compose...

REM Verificar que Docker esté instalado
docker --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker no está instalado o no está en el PATH
    echo Por favor instala Docker Desktop desde: https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)

REM Verificar que Docker Compose esté disponible
docker compose version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker Compose no está disponible
    echo Asegúrate de tener Docker Desktop instalado
    pause
    exit /b 1
)

echo ✅ Docker y Docker Compose están disponibles

REM Construir e iniciar los servicios
echo 🏗️ Construyendo e iniciando servicios...
docker compose up --build

pause