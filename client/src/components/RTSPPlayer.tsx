import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Play,
  Pause,
  RotateCcw,
  Wifi,
  WifiOff,
  Settings,
  Maximize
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
  onSettings
}: RTSPPlayerProps) {
  const { t } = useI18n();
  const imgRef = useRef<HTMLImageElement>(null);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState<StreamStatus | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // URL del proxy RTSP
  const proxyBaseUrl = 'http://localhost:5001';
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
        throw new Error(errorData.error || 'Failed to start stream');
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

  // Auto-refresh para snapshots cuando esté pausado
  useEffect(() => {
    if (!isPlaying && imgRef.current) {
      const interval = setInterval(() => {
        if (imgRef.current) {
          imgRef.current.src = `${snapshotUrl}?t=${Date.now()}`;
        }
      }, 1000); // Actualizar cada segundo cuando esté pausado

      return () => clearInterval(interval);
    }
  }, [isPlaying, snapshotUrl]);

  // Verificar estado del stream periódicamente
  useEffect(() => {
    checkStreamStatus();
    const interval = setInterval(checkStreamStatus, 2000); // Cada 2 segundos
    return () => clearInterval(interval);
  }, [checkStreamStatus]);

  // Auto-play inicial
  useEffect(() => {
    if (autoPlay) {
      startStream();
    }
    return () => {
      stopStream();
    };
  }, [autoPlay, startStream, stopStream]);

  // Manejar errores de imagen
  const handleImageError = useCallback(() => {
    if (isPlaying) {
      setError('Stream connection lost');
      // Intentar reconectar automáticamente
      setTimeout(() => {
        if (retryCount < 3) {
          retry();
        }
      }, 2000);
    }
  }, [isPlaying, retry, retryCount]);

  const handleImageLoad = useCallback(() => {
    setError(null);
  }, []);

  return (
    <Card className={cn("relative aspect-video overflow-hidden group", className)}>
      {/* Video/Image Display */}
      <div className="w-full h-full bg-black relative">
        {error && (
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
        )}

        {!error && (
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
        {streamStatus?.fps && streamStatus.fps > 0 && (
          <Badge variant="secondary" className="text-xs">
            {streamStatus.fps.toFixed(1)} FPS
          </Badge>
        )}
        {isPlaying && streamStatus?.is_streaming && (
          <Badge variant="secondary" className="text-xs bg-green-500/80 text-white">
            <Wifi className="w-3 h-3 mr-1" />
            RTSP LIVE
          </Badge>
        )}
        {isPlaying && !streamStatus?.is_streaming && (
          <Badge variant="secondary" className="text-xs bg-yellow-500/80 text-black">
            SNAPSHOT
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
            {onSettings && (
              <Button
                size="icon"
                variant="secondary"
                onClick={onSettings}
                className="h-8 w-8 backdrop-blur-sm"
              >
                <Settings className="w-4 h-4" />
              </Button>
            )}
            {onMaximize && (
              <Button
                size="icon"
                variant="secondary"
                onClick={onMaximize}
                className="h-8 w-8 backdrop-blur-sm"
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