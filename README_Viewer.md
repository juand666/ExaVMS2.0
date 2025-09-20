# ExaVMS - Frigate RTSP Viewer

Aplicación Python con OpenCV para visualizar streams RTSP de Frigate en tiempo real usando go2rtc.

## ✅ Estado Actual

**¡FUNCIONANDO!** La aplicación se conecta exitosamente a las cámaras RTSP de Frigate.

### Resultados de Prueba:
- ✅ **10 cámaras detectadas** en Frigate
- ✅ **Conexiones RTSP exitosas** a: Portones, Ingreso, Cochera, Patio, Patio_Luz
- ✅ **Detección automática** de streams _sub/_main
- ✅ **Reconexión automática** cuando hay errores
- ✅ **Multi-threading** funcionando correctamente

### Cámaras Conectadas:
- Portones (rtsp://10.1.1.252:8554/Portones_sub)
- Ingreso (rtsp://10.1.1.252:8554/Ingreso_sub)
- Cochera (rtsp://10.1.1.252:8554/Cochera)
- Patio (rtsp://10.1.1.252:8554/Patio)
- Patio_Luz (rtsp://10.1.1.252:8554/Patio_Luz_main)

## 🚀 Características

- **Conexión directa RTSP**: Se conecta directamente a los streams RTSP de go2rtc (puerto 8554)
- **Vista de grilla**: Muestra múltiples cámaras en una grilla configurable
- **Vista maximizada**: Click en cualquier cámara para vista fullscreen
- **Indicadores en tiempo real**: FPS, estado de conexión, nombre de cámara
- **Manejo de errores**: Reconexión automática si se pierde la señal
- **Interfaz intuitiva**: Controles simples con mouse y teclado

## 📋 Requisitos

- **Python 3.8+**
- **Frigate** ejecutándose con go2rtc habilitado
- **Conexión RTSP** disponible (puerto 8554 por defecto)

## 🛠️ Instalación

### Opción 1: Script automático (Windows)

```bash
# Ejecutar el script de instalación y ejecución
run_viewer.bat
```

### Opción 2: Instalación manual

```bash
# Crear entorno virtual
python -m venv venv

# Activar entorno virtual
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Instalar dependencias
pip install -r requirements.txt
```

## 🎯 Uso

### Ejecución básica

```bash
# Desde el directorio del proyecto
python main.py opencv
```

### Configuración personalizada

```bash
# Especificar URL de Frigate diferente
python main.py opencv --frigate-url http://tu-servidor-frigate:5000

# Cambiar puerto RTSP
python main.py opencv --rtsp-port 8554
```

## 🎮 Controles

| Control | Acción |
|---------|--------|
| **Click izquierdo** | Maximizar/minimizar cámara |
| **q** o **ESC** | Salir de la aplicación |
| **i** | Mostrar/ocultar información |
| **+** / **-** | Cambiar tamaño de grilla |

## 🔧 Configuración de Frigate

Asegúrate de que tu configuración de Frigate tenga go2rtc habilitado:

```yaml
# docker-compose.yml o configuración de Frigate
services:
  frigate:
    image: ghcr.io/blakeblackshear/frigate:stable
    ports:
      - "5000:5000"    # API de Frigate
      - "8554:8554"    # RTSP de go2rtc
      - "8555:8555/tcp"  # WebRTC
      - "8555:8555/udp"  # WebRTC
```

## 📊 Información mostrada

Cada cámara muestra:
- **Nombre**: Nombre de la cámara
- **FPS**: Frames por segundo actuales
- **Estado**: "LIVE" (verde) o "OFFLINE" (rojo)

## 🔍 Solución de problemas

### No se conecta a las cámaras

1. **Verificar que Frigate esté ejecutándose**
2. **Comprobar puerto RTSP**: El puerto 8554 debe estar abierto
3. **Configuración de go2rtc**: Asegúrate de que esté habilitado en Frigate
4. **Firewall**: Verifica que no bloquee el puerto RTSP

### Error de conexión

```bash
# Probar conexión RTSP manualmente
ffplay rtsp://tu-servidor:8554/nombre_camara
```

### Rendimiento

- **Reducción de resolución**: Las cámaras se redimensionan automáticamente
- **Buffer mínimo**: Configurado para mínima latencia
- **Hilos separados**: Cada cámara corre en su propio hilo

## 🏗️ Arquitectura

```
Frigate (go2rtc) → RTSP Streams → OpenCV → Display Grid
       ↑                    ↑              ↑
    Puerto 8554        rtsp://host:8554   Multi-threading
```

## 📝 Notas técnicas

- **Multi-threading**: Cada stream RTSP corre en un hilo separado
- **Reconexión automática**: Si se pierde la conexión, intenta reconectar
- **Buffer optimizado**: Configurado para mínima latencia
- **OpenCV backend**: Usa FFMPEG para decodificación de video

## 🎯 Comparación con la versión Web

| Característica | Versión Web | Versión Python RTSP |
|---------------|-------------|-------------------|
| **Latencia** | Media (HLS) | Baja (RTSP directo) |
| **Calidad** | Limitada por HLS | Máxima calidad RTSP |
| **Conexiones** | HTTP/WS | RTSP directo |
| **Dependencias** | Navegador | Python + OpenCV |
| **Interfaz** | Compleja | Simple y ligera |
| **Rendimiento** | Medio | Alto |

## 🤝 Contribuir

Para mejoras o reportes de bugs, modifica el código y prueba con tu configuración de Frigate.