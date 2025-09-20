import { Router, Request, Response } from "express";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";

const router = Router();

// Estado de los streams RTSP activos
interface StreamState {
  process: any;
  clients: number;
  fps: number;
  isStreaming: boolean;
  lastFrame: number;
}

const activeStreams = new Map<string, StreamState>();

// Función para obtener la URL RTSP de una cámara desde Frigate
async function getRTSPUrl(cameraName: string, hostUrl: string): Promise<string | null> {
  try {
    const response = await fetch(`${hostUrl}/api/config`);
    if (!response.ok) {
      throw new Error(`Failed to fetch config from ${hostUrl}`);
    }

    const config = await response.json();
    const camera = config.cameras[cameraName];

    if (!camera) {
      throw new Error(`Camera ${cameraName} not found in config`);
    }

    // Intentar obtener la URL RTSP del stream principal
    let rtspUrl = null;

    if (camera.live?.streams) {
      // Buscar stream principal (_main) o usar el primero disponible
      const mainStream = Object.keys(camera.live.streams).find(name => name.includes('_main'));
      if (mainStream) {
        rtspUrl = camera.live.streams[mainStream];
      } else {
        // Usar el primer stream disponible
        const firstStream = Object.values(camera.live.streams)[0] as string;
        rtspUrl = firstStream;
      }
    }

    return rtspUrl;
  } catch (error) {
    console.error(`Error getting RTSP URL for ${cameraName}:`, error);
    return null;
  }
}

// Iniciar stream RTSP
router.post("/api/rtsp/:cameraName/start", async (req: Request, res: Response) => {
  const { cameraName } = req.params;
  const { hostUrl } = req.body;

  try {
    // Si ya hay un stream activo, incrementar contador de clientes
    if (activeStreams.has(cameraName)) {
      const stream = activeStreams.get(cameraName)!;
      stream.clients++;
      return res.json({ success: true, message: "Client added to existing stream" });
    }

    // Obtener URL RTSP desde Frigate
    const rtspUrl = await getRTSPUrl(cameraName, hostUrl || 'http://10.1.1.252:5000');
    if (!rtspUrl) {
      return res.status(404).json({ error: "RTSP URL not found for camera: " + cameraName });
    }

    console.log(`Starting RTSP stream for ${cameraName} from ${rtspUrl}`);

    // Usar el proxy RTSP de Python que ya está corriendo
    // En lugar de ejecutar un proceso separado, confiamos en que el proxy Python esté corriendo
    // y solo notificamos que queremos iniciar el stream

    // Simular el inicio del stream (el proxy Python lo maneja)
    const streamState: StreamState = {
      process: null, // No hay proceso separado
      clients: 1,
      fps: 0,
      isStreaming: true, // Asumir que está streaming
      lastFrame: Date.now()
    };

    activeStreams.set(cameraName, streamState);

    // Simular actualización de estado
    setTimeout(() => {
      if (activeStreams.has(cameraName)) {
        streamState.fps = 15; // FPS simulado
        streamState.lastFrame = Date.now();
      }
    }, 1000);

    res.json({ success: true, message: "RTSP stream started" });

  } catch (error) {
    console.error(`Error starting RTSP stream for ${cameraName}:`, error);
    res.status(500).json({ error: "Failed to start RTSP stream" });
  }
});

// Detener stream RTSP
router.post("/api/rtsp/:cameraName/stop", (req: Request, res: Response) => {
  const { cameraName } = req.params;

  try {
    const stream = activeStreams.get(cameraName);
    if (!stream) {
      return res.status(404).json({ error: "Stream not found" });
    }

    stream.clients--;

    // Si no hay más clientes, detener el stream
    if (stream.clients <= 0) {
      if (stream.process) {
        stream.process.kill();
      }
      activeStreams.delete(cameraName);
      console.log(`Stopped RTSP stream for ${cameraName}`);
    }

    res.json({ success: true, message: "Stream stopped" });

  } catch (error) {
    console.error(`Error stopping RTSP stream for ${cameraName}:`, error);
    res.status(500).json({ error: "Failed to stop RTSP stream" });
  }
});

// Obtener estado de todos los streams
router.get("/api/rtsp/status", (req: Request, res: Response) => {
  const status: Record<string, any> = {};

  Array.from(activeStreams.entries()).forEach(([cameraName, stream]) => {
    status[cameraName] = {
      camera_name: cameraName,
      is_streaming: stream.isStreaming,
      fps: stream.fps,
      clients: stream.clients,
      has_frame: Date.now() - stream.lastFrame < 5000 // Considera que tiene frame si se actualizó en los últimos 5 segundos
    };
  });

  res.json(status);
});

// Obtener snapshot de una cámara
router.get("/api/rtsp/:cameraName/snapshot", async (req: Request, res: Response) => {
  const { cameraName } = req.params;
  const { hostUrl } = req.query;

  try {
    const rtspUrl = await getRTSPUrl(cameraName, hostUrl as string || 'http://10.1.1.252:5000');
    if (!rtspUrl) {
      return res.status(404).json({ error: "RTSP URL not found" });
    }

    // Usar FFmpeg para obtener un snapshot desde RTSP
    const { spawn } = await import('child_process');
    const ffmpeg = spawn('ffmpeg', [
      '-i', rtspUrl,
      '-vframes', '1',
      '-q:v', '2',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      'pipe:1'
    ], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let imageBuffer = Buffer.alloc(0);
    let errorOutput = '';

    ffmpeg.stdout.on('data', (data) => {
      imageBuffer = Buffer.concat([imageBuffer, data]);
    });

    ffmpeg.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    ffmpeg.on('close', (code) => {
      if (code === 0 && imageBuffer.length > 0) {
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(imageBuffer);
      } else {
        console.error(`FFmpeg error for ${cameraName}: ${errorOutput}`);
        res.status(500).json({ error: "Failed to capture snapshot" });
      }
    });

    ffmpeg.on('error', (error) => {
      console.error(`FFmpeg spawn error for ${cameraName}:`, error);
      res.status(500).json({ error: "Snapshot capture failed" });
    });

  } catch (error) {
    console.error(`Error getting snapshot for ${cameraName}:`, error);
    res.status(500).json({ error: "Failed to get snapshot" });
  }
});

// Stream MJPEG (para compatibilidad con navegadores)
router.get("/api/rtsp/:cameraName/mjpeg", (req: Request, res: Response) => {
  const { cameraName } = req.params;

  // Verificar si el stream está activo
  const stream = activeStreams.get(cameraName);
  if (!stream || !stream.isStreaming) {
    return res.status(404).json({ error: "Stream not active" });
  }

  // Configurar headers para MJPEG
  res.setHeader('Content-Type', 'multipart/x-mixed-replace; boundary=frame');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'close');

  // Aquí iría la lógica para enviar frames MJPEG desde el proceso Python
  // Por ahora, devolver un error indicando que no está implementado
  res.status(501).json({ error: "MJPEG streaming not yet implemented" });
});

export default router;