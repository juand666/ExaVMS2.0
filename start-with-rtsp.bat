@echo off
REM Script para iniciar la aplicación completa con RTSP proxy en Windows
echo 🚀 Iniciando ExaVMS 2.0 con RTSP Proxy...

REM Verificar que Python esté disponible
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python no está instalado o no está en el PATH
    pause
    exit /b 1
)

REM Verificar que Node.js esté disponible
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js no está instalado o no está en el PATH
    pause
    exit /b 1
)

REM Instalar dependencias de Python si no existen
echo 📦 Verificando dependencias de Python...
pip install flask flask-cors flask-socketio opencv-python numpy requests

REM Instalar dependencias de Node.js
echo 📦 Verificando dependencias de Node.js...
npm install

REM Función para manejar señales de interrupción
setlocal enabledelayedexpansion

REM Iniciar proxy RTSP en background
echo 🎥 Iniciando RTSP Proxy Server...
start /B python server/rtsp_proxy.py --host 0.0.0.0 --port 5001
set RTSP_PID=%!

REM Esperar un poco para que el proxy se inicie
timeout /t 3 /nobreak >nul

REM Verificar que el proxy esté corriendo (simplificado)
tasklist /FI "IMAGENAME eq python.exe" /NH | findstr /C:"python.exe" >nul
if errorlevel 1 (
    echo ❌ Error: RTSP Proxy no pudo iniciarse
    pause
    exit /b 1
)

echo ✅ RTSP Proxy iniciado

REM Iniciar servidor principal
echo 🌐 Iniciando servidor principal...
start /B npm run dev
set SERVER_PID=%!

REM Esperar un poco para que el servidor se inicie
timeout /t 5 /nobreak >nul

REM Verificar que el servidor esté corriendo (simplificado)
tasklist /FI "IMAGENAME eq node.exe" /NH | findstr /C:"node.exe" >nul
if errorlevel 1 (
    echo ❌ Error: Servidor principal no pudo iniciarse
    taskkill /F /IM python.exe >nul 2>&1
    pause
    exit /b 1
)

echo ✅ Servidor principal iniciado
echo.
echo 🎉 ¡Aplicación completa iniciada exitosamente!
echo    📺 RTSP Proxy: http://localhost:5001
echo    🌐 Aplicación: http://localhost:5000
echo.
echo Presiona Ctrl+C para detener todos los servicios

REM Mantener el script corriendo
pause >nul