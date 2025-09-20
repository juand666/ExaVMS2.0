@echo off
echo ExaVMS - Frigate RTSP Viewer
echo ================================
echo.

REM Verificar si Python está instalado
python --version >nul 2>&1
if errorlevel 1 (
    echo Error: Python no está instalado o no está en el PATH
    echo Por favor instala Python 3.8+ desde https://python.org
    pause
    exit /b 1
)

REM Instalar dependencias si no existen
if not exist "venv" (
    echo Creando entorno virtual...
    python -m venv venv
    if errorlevel 1 (
        echo Error creando entorno virtual
        pause
        exit /b 1
    )
)

REM Activar entorno virtual
echo Activando entorno virtual...
call venv\Scripts\activate.bat

REM Instalar dependencias
echo Instalando dependencias...
pip install -r requirements.txt
if errorlevel 1 (
    echo Error instalando dependencias
    pause
    exit /b 1
)

echo.
echo Selecciona el backend de video:
echo [1] OpenCV (recomendado - más fácil instalación)
echo [2] GStreamer (requiere instalación adicional)
echo [3] Auto-detectar
echo.

set /p choice="Elige una opción (1-3): "

if "%choice%"=="1" (
    set BACKEND=opencv
) else if "%choice%"=="2" (
    set BACKEND=gstreamer
) else if "%choice%"=="3" (
    set BACKEND=auto
) else (
    echo Opción inválida, usando auto-detectar...
    set BACKEND=auto
)

echo.
echo Iniciando visor de cámaras con backend: %BACKEND%
echo.
echo Controles (OpenCV):
echo   - Click en cámara: maximizar/minimizar
echo   - 'q' o ESC: salir
echo   - 'i': mostrar/ocultar información
echo   - '+' / '-': cambiar tamaño de grilla
echo.
echo Controles (GStreamer):
echo   - Botón Play/Stop en cada cámara
echo   - Cerrar ventana para salir
echo.

REM Ejecutar la aplicación
python main.py %BACKEND% %*

REM Desactivar entorno virtual
deactivate

pause