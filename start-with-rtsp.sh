#!/bin/bash

# Script para iniciar la aplicación completa con RTSP proxy
echo "🚀 Iniciando ExaVMS 2.0 con RTSP Proxy..."

# Verificar que Python esté disponible
if ! command -v python &> /dev/null; then
    echo "❌ Python no está instalado o no está en el PATH"
    exit 1
fi

# Verificar que Node.js esté disponible
if ! command -v node &> /dev/null; then
    echo "❌ Node.js no está instalado o no está en el PATH"
    exit 1
fi

# Instalar dependencias de Python si no existen
echo "📦 Verificando dependencias de Python..."
pip install flask flask-cors flask-socketio opencv-python numpy requests

# Instalar dependencias de Node.js
echo "📦 Verificando dependencias de Node.js..."
npm install

# Función para manejar señales de interrupción
cleanup() {
    echo ""
    echo "🛑 Deteniendo servicios..."
    kill 0
    exit 0
}

trap cleanup SIGINT SIGTERM

# Iniciar proxy RTSP en background
echo "🎥 Iniciando RTSP Proxy Server..."
python server/rtsp_proxy.py --host 0.0.0.0 --port 5001 &
RTSP_PID=$!

# Esperar un poco para que el proxy se inicie
sleep 3

# Verificar que el proxy esté corriendo
if ! kill -0 $RTSP_PID 2>/dev/null; then
    echo "❌ Error: RTSP Proxy no pudo iniciarse"
    exit 1
fi

echo "✅ RTSP Proxy iniciado (PID: $RTSP_PID)"

# Iniciar servidor principal
echo "🌐 Iniciando servidor principal..."
npm run dev &
SERVER_PID=$!

# Esperar un poco para que el servidor se inicie
sleep 5

# Verificar que el servidor esté corriendo
if ! kill -0 $SERVER_PID 2>/dev/null; then
    echo "❌ Error: Servidor principal no pudo iniciarse"
    kill $RTSP_PID 2>/dev/null
    exit 1
fi

echo "✅ Servidor principal iniciado (PID: $SERVER_PID)"
echo ""
echo "🎉 ¡Aplicación completa iniciada exitosamente!"
echo "   📺 RTSP Proxy: http://localhost:5001"
echo "   🌐 Aplicación: http://localhost:5000"
echo ""
echo "Presiona Ctrl+C para detener todos los servicios"

# Mantener el script corriendo
wait