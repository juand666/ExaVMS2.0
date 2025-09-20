# 🚀 Guía de Inicio - ExaVMS 2.0

## Inicio Rápido y Estable

### Opción 1: Inicio Automático (Recomendado)
```bash
npm run start:services
```
Este comando inicia todos los servicios de manera automática y los mantiene monitoreados.

### Opción 2: Inicio Manual
```bash
# 1. Iniciar servicios Docker
docker compose up -d

# 2. Iniciar frontend
npm run dev:frontend

# 3. Verificar estado
npm run monitor
```

## 📊 Monitoreo de Servicios

### Verificar Estado de Servicios
```bash
npm run monitor
```
O ejecuta directamente:
```powershell
.\monitor-services.ps1
```

### Servicios y Puertos
- **Frontend**: http://localhost:8899
- **API Server**: http://localhost:9700
- **RTSP Proxy**: http://localhost:9701

## ⚡ Mejoras de Estabilidad Implementadas

### 1. **Límite de Streams RTSP**
- ✅ **Máximo 16 streams activos simultáneamente** (configurable)
- ✅ **Lazy loading**: Las cámaras se inician solo cuando se solicitan
- ✅ **Prevención de sobrecarga**: Sistema optimizado para múltiples vistas
- ✅ **Multi-navegador**: Cada navegador puede tener hasta 16 cámaras activas
- ✅ **Indicador visual**: Muestra streams activos/máximo en la UI

### 2. **Manejo de Errores Mejorado**
- ✅ **Sin mensajes de error intrusivos**: "Failed to fetch" reemplazado por ícono discreto
- ✅ **Ícono de pérdida de señal**: Muestra WifiOff cuando no hay señal disponible
- ✅ **Recuperación automática silenciosa**: Reintenta conexión sin molestar al usuario
- ✅ **Fallback inteligente**: Cambia automáticamente a snapshots cuando falla RTSP

### 3. **Monitoreo Automático**
- ✅ Verificación cada 10 segundos (antes 30)
- ✅ Mejor manejo de errores temporales
- ✅ No marca como offline inmediatamente
- ✅ Manejo especial para autenticación

### 4. **Recuperación Automática**
- ✅ Frontend se reinicia automáticamente si falla
- ✅ Backoff exponencial en reintentos de conexión
- ✅ Límite de reintentos para evitar bucles infinitos

### 5. **Configuración Optimizada**
- ✅ Timeout aumentado a 10 segundos en proxy
- ✅ Mejor configuración de Vite para estabilidad
- ✅ Scripts automatizados de inicio y monitoreo

## 🔧 Solución de Problemas

### Si el frontend se desconecta:
```bash
# Reiniciar solo el frontend
npm run dev:frontend
```

### Si los servicios Docker fallan:
```bash
# Reiniciar servicios Docker
docker compose down
docker compose up -d
```

### Si se alcanza el límite de streams:
- El indicador RTSP mostrará "LIMITED" en naranja
- Se mostrará: "X/16 streams" (activos/máximo)
- Espera a que se liberen slots o reduce el número de cámaras activas

### Verificar conectividad:
```bash
# Verificar que todos los servicios respondan
npm run monitor
```

## 📝 Notas Importantes

- Los servicios Docker deben estar ejecutándose antes de iniciar el frontend
- El sistema incluye recuperación automática de fallos temporales
- Los indicadores de estado (RTSP/VMS) ahora son más confiables
- El drag & drop de cámaras funciona correctamente con las URLs actualizadas
- **Máximo 16 streams RTSP simultáneos** para estabilidad óptima

## 🔍 Logs y Debugging

```bash
# Ver logs del API
docker compose logs api

# Ver logs del RTSP proxy
docker compose logs rtsp-proxy

# Verificar límites de streams
curl http://localhost:9701/api/rtsp/status | jq '._system'
```

## ⚙️ Configuración Avanzada

### Cambiar límite de streams RTSP:
```bash
# En docker-compose.yml, modificar el comando:
python rtsp_proxy.py --host 0.0.0.0 --port 9701 --max-streams 16  # Por defecto ahora 16
```

### Iniciar todos los streams (usar con precaución):
```bash
curl -X POST http://localhost:9701/api/rtsp/start_all
```

### Detener todos los streams:
```bash
curl -X POST http://localhost:9701/api/rtsp/stop_all
```