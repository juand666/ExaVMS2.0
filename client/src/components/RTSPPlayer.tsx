import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Play,
  Pause,
  RotateCcw,
  Wifi,
  WifiOff,
  Settings,
  Maximize,
  ChevronDown
} from "lucide-react";
import StatusIndicator from "./StatusIndicator";
import { cn } from "@/lib/utils";
import { useI18n } from "@/contexts/I18nContext";

interface RTSPPlayerProps {
  cameraName: string;
  className?: string;
  autoPlay?: boolean; // Cambiar default a true
  showControls?: boolean;
  onMaximize?: () => void;
  onSettings?: () => void;
  isMaximized?: boolean;
  hasMultipleStreams?: boolean;
  streamUrl?: string; // URL específica del stream
  hlsUrl?: string; // URL específica del HLS
  onStreamTypeChange?: (streamType: 'main' | 'sub') => void;
}

interface StreamStatus {
  camera_name: string;
  is_streaming: boolean;
  fps: number;
  clients: number;
  has_frame: boolean;
}

export default function RTSPPlayer({
  cameraName,
  className,
  autoPlay = true, // Auto-play por defecto
  showControls = true,
  onMaximize,
  onSettings,
  isMaximized = false,
  hasMultipleStreams = false,
  streamUrl,
  hlsUrl,
  onStreamTypeChange
}: RTSPPlayerProps) {
  const { t } = useI18n();
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState<StreamStatus | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [currentStreamType, setCurrentStreamType] = useState<'main' | 'sub' | 'single'>('main');
  const [isVisible, setIsVisible] = useState(false);
  const [visibilityPriority, setVisibilityPriority] = useState(0); // 0 = no visible, 1 = parcialmente visible, 2 = completamente visible

  // URL del proxy RTSP
  const proxyBaseUrl = 'http://localhost:9701';
  const mjpegUrl = `${proxyBaseUrl}/api/rtsp/${cameraName}/mjpeg`;
  const snapshotUrl = `${proxyBaseUrl}/api/rtsp/${cameraName}/snapshot`;
  const statusUrl = `${proxyBaseUrl}/api/rtsp/status`;

  // Verificar estado del stream periódicamente
  const checkStreamStatus = useCallback(async () => {
    try {
      const response = await fetch(statusUrl);
      if (response.ok) {
        const statusData = await response.json();
        setStreamStatus(statusData[cameraName] || null);
      }
    } catch (err) {
      console.warn('Error checking stream status:', err);
    }
  }, [statusUrl, cameraName]);

  // Iniciar stream RTSP
  const startStream = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Usar el endpoint correcto del proxy RTSP
      const response = await fetch(`${proxyBaseUrl}/api/rtsp/${cameraName}/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hostUrl: 'http://10.1.1.252:5000' // URL correcta del servidor Frigate
        })
      });

      if (response.ok) {
        setIsPlaying(true);
        // Esperar un poco para que el stream se estabilice
        setTimeout(() => {
          if (imgRef.current) {
            imgRef.current.src = mjpegUrl;
          }
        }, 1000);
      } else {
        const errorData = await response.json();
        if (response.status === 429) {
          // Límite de streams alcanzado
          throw new Error(`Límite de streams alcanzado. Máximo: ${errorData.max_streams || 'desconocido'}`);
        } else {
          throw new Error(errorData.error || 'Failed to start stream');
        }
      }
    } catch (err) {
      console.error('Error starting RTSP stream:', err);
      setError(err instanceof Error ? err.message : 'Failed to start RTSP stream');
      // Fallback a snapshots
      setIsPlaying(true);
      if (imgRef.current) {
        imgRef.current.src = snapshotUrl;
      }
    } finally {
      setIsLoading(false);
    }
  }, [cameraName, mjpegUrl, snapshotUrl, proxyBaseUrl]);

  // Detener stream RTSP (pero mantener snapshots si está pausado)
  const stopStream = useCallback(async () => {
    try {
      await fetch(`${proxyBaseUrl}/api/rtsp/${cameraName}/stop`, {
        method: 'POST'
      });
      setIsPlaying(false);
      setError(null);
    } catch (err) {
      console.error('Error stopping RTSP stream:', err);
    }
  }, [cameraName, proxyBaseUrl]);

  // Toggle play/pause
  const togglePlay = useCallback(() => {
    if (isPlaying) {
      stopStream();
    } else {
      startStream();
    }
  }, [isPlaying, startStream, stopStream]);

  // Reintentar conexión
  const retry = useCallback(() => {
    setRetryCount(prev => prev + 1);
    setError(null);
    if (isPlaying) {
      stopStream().then(() => startStream());
    } else {
      startStream();
    }
  }, [isPlaying, startStream, stopStream]);

  // Cambiar tipo de stream
  const handleStreamTypeChange = useCallback((streamType: 'main' | 'sub' | 'single') => {
    setCurrentStreamType(streamType);
    // TODO: Implementar cambio de stream
  }, []);

  // Verificar estado del stream periódicamente (con throttling inteligente)
  useEffect(() => {
    // Ajustar frecuencia basada en prioridad de visibilidad
    let intervalMs = 10000; // Default: 10 segundos
    if (visibilityPriority === 2) {
      intervalMs = 3000; // Alta prioridad: 3 segundos
    } else if (visibilityPriority === 1) {
      intervalMs = 5000; // Media prioridad: 5 segundos
    } else if (!isVisible) {
      intervalMs = 30000; // No visible: 30 segundos
    }

    // Agregar delay aleatorio para distribuir las verificaciones
    const randomDelay = Math.random() * 1000;
    const interval = setInterval(checkStreamStatus, intervalMs + randomDelay);

    return () => clearInterval(interval);
  }, [checkStreamStatus, visibilityPriority, isVisible]);

  // Auto-refresh para snapshots cuando esté pausado o en fallback (con throttling)
  useEffect(() => {
    if ((!isPlaying || (isPlaying && !streamStatus?.is_streaming)) && imgRef.current) {
      // Ajustar frecuencia de snapshots basada en visibilidad
      let snapshotInterval = 5000; // Default: 5 segundos
      if (visibilityPriority === 2) {
        snapshotInterval = 1000; // Alta prioridad: 1 segundo
      } else if (visibilityPriority === 1) {
        snapshotInterval = 2000; // Media prioridad: 2 segundos
      } else if (!isVisible) {
        snapshotInterval = 15000; // No visible: 15 segundos
      }

      const interval = setInterval(() => {
        if (imgRef.current) {
          imgRef.current.src = `${snapshotUrl}?t=${Date.now()}`;
        }
      }, snapshotInterval);

      return () => clearInterval(interval);
    }
  }, [isPlaying, streamStatus?.is_streaming, snapshotUrl, visibilityPriority, isVisible]);

  // Auto-play inicial
  useEffect(() => {
    if (autoPlay) {
      startStream();
    }
    return () => {
      stopStream();
    };
  }, [autoPlay, startStream, stopStream]);

  // Manejar errores de imagen con mejor recuperación
  const handleImageError = useCallback(() => {
    if (isPlaying) {
      // En lugar de mostrar error, solo marcar como sin señal
      setError(null); // No mostrar mensaje de error
      // Intentar reconectar automáticamente con backoff exponencial
      const retryDelay = Math.min(2000 * Math.pow(2, retryCount), 30000); // Máximo 30 segundos
      setTimeout(() => {
        if (retryCount < 5) { // Aumentar límite de reintentos
          retry();
        }
      }, retryDelay);
    }
  }, [isPlaying, retry, retryCount]);

  const handleImageLoad = useCallback(() => {
    setError(null);
  }, []);

  // Cleanup agresivo al desmontar
  useEffect(() => {
    return () => {
      // Limpiar imagen inmediatamente
      if (imgRef.current) {
        imgRef.current.src = '';
        imgRef.current.onload = null;
        imgRef.current.onerror = null;
      }

      // Detener stream si está activo
      if (isPlaying) {
        stopStream();
      }
    };
  }, []); // Solo al desmontar

  // Pausar automáticamente cuando no está visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting && isPlaying && autoPlay) {
            // Pausar cuando no está visible
            stopStream();
          } else if (entry.isIntersecting && !isPlaying && autoPlay) {
            // Reanudar cuando vuelve a estar visible
            startStream();
          }
        });
      },
      { threshold: 0.1 } // Al menos 10% visible
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      if (containerRef.current) {
        observer.unobserve(containerRef.current);
      }
    };
  }, [isPlaying, autoPlay, startStream, stopStream]);

  // Intersection Observer para throttling inteligente
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const isIntersecting = entry.isIntersecting;
          const intersectionRatio = entry.intersectionRatio;

          setIsVisible(isIntersecting);

          // Calcular prioridad basada en cuánto está visible
          let priority = 0;
          if (isIntersecting) {
            if (intersectionRatio >= 0.8) {
              priority = 2; // Completamente visible
            } else if (intersectionRatio >= 0.3) {
              priority = 1; // Parcialmente visible
            }
          }
          setVisibilityPriority(priority);

          // Ajustar comportamiento basado en visibilidad
          if (!isIntersecting && isPlaying) {
            // Pausar automáticamente si no está visible
            console.log(`Camera ${cameraName} not visible, pausing stream`);
            stopStream();
          } else if (isIntersecting && !isPlaying && autoPlay) {
            // Reanudar si vuelve a estar visible
            console.log(`Camera ${cameraName} visible again, resuming stream`);
            setTimeout(() => startStream(), Math.random() * 2000); // Delay aleatorio para evitar sobrecarga
          }
        });
      },
      {
        root: null,
        rootMargin: '50px', // Margen para preload
        threshold: [0, 0.3, 0.8] // Múltiples thresholds para diferentes niveles de visibilidad
      }
    );

    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, [cameraName, isPlaying, autoPlay, startStream, stopStream]);

  return (
    <Card ref={containerRef} className={cn("relative aspect-video overflow-hidden group", className)}>
      {/* Video/Image Display */}
      <div className="w-full h-full bg-black relative">
        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <WifiOff className="w-8 h-8 mb-2 text-red-400" />
            <p className="text-sm mb-2">{error}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={retry}
              disabled={isLoading}
            >
              <RotateCcw className="w-4 h-4 mr-1" />
              {isLoading ? 'Connecting...' : 'Retry'}
            </Button>
          </div>
        ) : !streamStatus?.has_frame && isPlaying ? (
          // Mostrar ícono de pérdida de señal cuando no hay frame disponible
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-gray-400">
              <WifiOff className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Sin señal</p>
            </div>
          </div>
        ) : (
          <img
            ref={imgRef}
            className="w-full h-full object-cover"
            alt={`${cameraName} RTSP stream`}
            onError={handleImageError}
            onLoad={handleImageLoad}
          />
        )}

        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="text-white text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
              <p className="text-sm">Connecting to RTSP...</p>
            </div>
          </div>
        )}
      </div>

      {/* Status indicators */}
      <div className="absolute top-2 left-2 flex gap-1">
        <StatusIndicator
          status={streamStatus?.is_streaming ? "online" : "offline"}
        />
        {isPlaying && streamStatus?.is_streaming && streamStatus?.fps && streamStatus.fps > 0 && (
          <Badge variant="secondary" className="text-xs bg-green-500/80 text-white">
            {streamStatus.fps.toFixed(1)} FPS
          </Badge>
        )}
        {((isPlaying && !streamStatus?.is_streaming) || !isPlaying) && (
          <Badge variant="secondary" className="text-xs bg-yellow-500/80 text-black">
            SNAPSHOT{!isPlaying ? ' (PAUSED)' : ''}
          </Badge>
        )}
      </div>

      {/* Camera info */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
        <div className="text-white">
          <p className="text-sm font-medium truncate">{cameraName}</p>
          <p className="text-xs opacity-75">
            {streamStatus ? `${streamStatus.clients} viewers` : 'RTSP Stream'}
          </p>
        </div>
      </div>

      {/* Controls overlay */}
      {showControls && (
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {/* Center play/pause */}
          <div className="absolute inset-0 flex items-center justify-center">
            <Button
              size="icon"
              variant="secondary"
              onClick={togglePlay}
              className="h-12 w-12 rounded-full backdrop-blur-sm"
              disabled={isLoading}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6" />
              )}
            </Button>
          </div>

          {/* Top controls */}
          <div className="absolute top-2 right-2 flex gap-1">
            {hasMultipleStreams && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="h-8 w-8 backdrop-blur-sm bg-black/50 hover:bg-black/70"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-black/90 border-gray-700 text-white">
                  <DropdownMenuItem
                    onClick={() => {
                      setCurrentStreamType('main');
                      onStreamTypeChange?.('main');
                    }}
                    className={`cursor-pointer ${currentStreamType === 'main' ? 'bg-blue-600' : 'hover:bg-gray-700'}`}
                  >
                    Stream Principal (Main)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      setCurrentStreamType('sub');
                      onStreamTypeChange?.('sub');
                    }}
                    className={`cursor-pointer ${currentStreamType === 'sub' ? 'bg-blue-600' : 'hover:bg-gray-700'}`}
                  >
                    Stream Secundario (Sub)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {onMaximize && (
              <Button
                size="icon"
                variant="secondary"
                onClick={onMaximize}
                className="h-8 w-8 backdrop-blur-sm bg-black/50 hover:bg-black/70"
              >
                <Maximize className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}