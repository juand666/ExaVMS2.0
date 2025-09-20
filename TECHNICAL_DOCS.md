# Documentación Técnica de ExaVMS v2 - Frontend Unificado para Múltiples Servidores Frigate

## Introducción

ExaVMS v2 es un **frontend unificado** para múltiples servidores Frigate, proporcionando una interfaz centralizada para gestionar cámaras, visualizar streams en vivo, buscar eventos de detección y acceder a grabaciones desde diferentes instalaciones de Frigate. El sistema actúa como un **orquestador** que se comunica con las APIs REST de Frigate para proporcionar una experiencia unificada al usuario.

## Arquitectura General

El sistema sigue una arquitectura **cliente-servidor** donde ExaVMS actúa como intermediario entre los usuarios finales y múltiples servidores Frigate:

- **Cliente Web**: Interfaz React que consume la API de ExaVMS
- **Servidor ExaVMS**: API REST en Node.js que orquesta las comunicaciones con Frigate
- **Servidores Frigate**: Sistemas NVR que manejan la detección, grabación y streaming real

```
Usuario → ExaVMS Web → ExaVMS API → Múltiples Servidores Frigate
                                      ↓
                               Base de datos SQLite
```

## Componentes del Sistema

### Servidor de API (Backend)

**Tecnologías**: Node.js, Express.js, Drizzle ORM, SQLite

**Funciones principales**:
- **Gestión de Servidores Frigate**: CRUD operations para registrar/desregistrar servidores
- **Proxy de API**: Reenvío de solicitudes a las APIs de Frigate con autenticación
- **Autenticación de Usuarios**: Sistema de sesiones para acceso seguro
- **Gestión de Vistas**: Almacenamiento de layouts personalizados de cámaras

### Cliente Web (Frontend)

**Tecnologías**: React, TypeScript, Tailwind CSS, shadcn/ui

**Funciones principales**:
- **Dashboard Unificado**: Vista centralizada de todas las cámaras conectadas
- **Visualización en Vivo**: Streams JPEG en tiempo real desde Frigate
- **Búsqueda de Eventos**: Interfaz para buscar detecciones por servidor, cámara o tipo
- **Reproducción de Grabaciones**: Acceso a archivos de video grabados
- **Gestión de Vistas**: Creación de layouts personalizados con drag-and-drop

### Integración con Frigate

ExaVMS se integra con Frigate v0.13+ a través de su API REST:

#### Endpoints Utilizados:
- `/api/config`: Obtener configuración de cámaras
- `/api/events`: Listar eventos de detección
- `/api/recordings`: Acceder a grabaciones
- `/api/{camera}/latest.jpg`: Stream JPEG en vivo
- `/api/{camera}/hls`: Stream HLS (futuro)

#### Comunicación:
- **Autenticación**: Headers personalizados configurables por servidor
- **Proxy**: El backend reenvía requests con credenciales apropiadas
- **Cache**: Optimización de requests para reducir carga en servidores Frigate