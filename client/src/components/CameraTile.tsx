import { useState, useRef, useEffect } from "react";
import Hls from 'hls.js';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Play,
  Pause,
  Maximize,
  Volume2,
  VolumeX,
  Settings,
  RotateCcw,
  Wifi,
  WifiOff
} from "lucide-react";
import StatusIndicator from "./StatusIndicator";
import RTSPPlayer from "./RTSPPlayer";
import { cn } from "@/lib/utils";
import { useI18n } from "@/contexts/I18nContext";

interface CameraTileProps {
  id: string;
  hostId: string;
  hostName: string;
  cameraName: string;
  streamUrl?: string;
  thumbnailUrl?: string;
  hlsUrl?: string;
  hostUrl?: string;
  status: "online" | "offline" | "loading" | "error";
  kind: "live_hls" | "live_jpeg" | "event_hls" | "mosaic";
  muted?: boolean;
  draggable?: boolean;
  onPlay?: (camera: CameraTileProps) => void;
  onPause?: (camera: CameraTileProps) => void;
  onMaximize?: (camera: CameraTileProps) => void;
  onSettings?: (camera: CameraTileProps) => void;
  onRemove?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  autoPlay?: boolean;
  isInGrid?: boolean;
  isMaximized?: boolean;
  fullscreenStreamUrl?: string;
  fullscreenHlsUrl?: string;
  hasMultipleStreams?: boolean;
  useRTSP?: boolean; // Nueva prop para habilitar RTSP
}

export default function CameraTile({
  id,
  hostId,
  hostName,
  cameraName,
  streamUrl,
  thumbnailUrl,
  hlsUrl,
  hostUrl,
  status,
  kind,
  muted = false,
  draggable = false,
  onPlay,
  onPause,
  onMaximize,
  onSettings,
  onRemove,
  onDragStart,
  autoPlay = false,
  isInGrid = false,
  isMaximized = false,
  fullscreenStreamUrl,
  fullscreenHlsUrl,
  hasMultipleStreams = false,
  useRTSP = true, // Por defecto usar RTSP
}: CameraTileProps) {
  const [currentStreamType, setCurrentStreamType] = useState<'main' | 'sub'>('sub');

  // Select appropriate streams based on maximization state and stream type
  const currentStreamUrl = isMaximized 
    ? (fullscreenStreamUrl || streamUrl)
    : (currentStreamType === 'main' && fullscreenStreamUrl ? fullscreenStreamUrl : streamUrl);
  const currentHlsUrl = isMaximized 
    ? (fullscreenHlsUrl || hlsUrl)
    : (currentStreamType === 'main' && fullscreenHlsUrl ? fullscreenHlsUrl : hlsUrl);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);
  const [showControls, setShowControls] = useState(false);
  const [isLoadingHls, setIsLoadingHls] = useState(false);
  const [hlsError, setHlsError] = useState(false);
  const [isSimulatedLive, setIsSimulatedLive] = useState(false);
  const [snapshotInterval, setSnapshotInterval] = useState<NodeJS.Timeout | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const { t } = useI18n();

  // Handle HLS streaming (fallback when RTSP is disabled)
  useEffect(() => {
    if (useRTSP) return; // Skip HLS setup if using RTSP

    const video = videoRef.current;
    if (!video || !isPlaying) {
      cleanupHls();
      return;
    }

    if (currentHlsUrl) {
      console.log('Setting up HLS for', cameraName, 'with URL:', currentHlsUrl);
      setHlsError(false);
      setIsSimulatedLive(false);
      setIsLoadingHls(true);
      setConnectionStatus('connecting');

      if (Hls.isSupported()) {
        console.log('Using hls.js for', cameraName);
        const hls = new Hls({
          debug: false,
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 90,
        });

        hls.loadSource(currentHlsUrl);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          console.log('HLS manifest parsed for', cameraName);
          setIsLoadingHls(false);
          setConnectionStatus('connected');
          video.play().catch(console.error);
        });

        hls.on(Hls.Events.ERROR, (event, data) => {
          console.error('HLS error for', cameraName, ':', data);
          if (data.fatal) {
            console.log('HLS failed for', cameraName, ', falling back to simulated live');
            setHlsError(true);
            setIsSimulatedLive(true);
            setIsLoadingHls(false);
            setConnectionStatus('disconnected');
            hls.destroy();
          }
        });

        hlsRef.current = hls;

        return () => {
          cleanupHls();
        };
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        console.log('Using native HLS for', cameraName);
        video.src = currentHlsUrl;
        video.addEventListener('loadedmetadata', () => {
          setIsLoadingHls(false);
          setConnectionStatus('connected');
          video.play().catch(console.error);
        });
        video.addEventListener('error', () => {
          console.error('Native HLS error for', cameraName, ', falling back to simulated live');
          setHlsError(true);
          setIsSimulatedLive(true);
          setIsLoadingHls(false);
          setConnectionStatus('disconnected');
        });
      } else {
        console.warn('HLS not supported, falling back to simulated live for', cameraName);
        setHlsError(true);
        setIsSimulatedLive(true);
        setIsLoadingHls(false);
        setConnectionStatus('disconnected');
      }
    }

    return () => {
      cleanupHls();
    };
  }, [isPlaying, currentHlsUrl, cameraName, useRTSP]);

  // Cleanup HLS resources
  const cleanupHls = () => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    const video = videoRef.current;
    if (video && video.src) {
      video.src = '';
    }
    setIsLoadingHls(false);
    setConnectionStatus('disconnected');
  };

  // Auto-refresh snapshots when not playing HLS or when in simulated mode (only for non-RTSP)
  useEffect(() => {
    if (useRTSP) return; // Skip snapshot refresh if using RTSP

    if ((isSimulatedLive || !isPlaying) && currentStreamUrl) {
      console.log('Starting snapshot refresh for', cameraName);
      const interval = setInterval(() => {
        const img = document.querySelector(`img[data-camera="${cameraName}"]`) as HTMLImageElement;
        if (img) {
          const separator = currentStreamUrl.includes('?') ? '&' : '?';
          img.src = `${currentStreamUrl}${separator}t=${Date.now()}`;
        }
      }, 1000); // Refresh every second

      setSnapshotInterval(interval);

      return () => {
        if (interval) {
          clearInterval(interval);
        }
      };
    } else {
      if (snapshotInterval) {
        clearInterval(snapshotInterval);
        setSnapshotInterval(null);
      }
    }

    return () => {
      if (snapshotInterval) {
        clearInterval(snapshotInterval);
      }
    };
  }, [isPlaying, currentStreamUrl, cameraName, isSimulatedLive, useRTSP]);

  // Auto-play logic for grid view
  useEffect(() => {
    if (autoPlay && status === "online" && isInGrid && !isMaximized) {
      handlePlay();
    }
  }, [autoPlay, status, isInGrid, isMaximized]);

  const handlePlay = () => {
    console.log('Play camera:', cameraName);
    const newPlayingState = !isPlaying;
    setIsPlaying(newPlayingState);

    // Reset error states when starting playback
    if (newPlayingState) {
      setHlsError(false);
      setIsSimulatedLive(false);
      setConnectionStatus('connecting');
    } else {
      cleanupHls();
    }

    onPlay?.({
      id,
      hostId,
      hostName,
      cameraName,
      streamUrl: currentStreamUrl,
      thumbnailUrl,
      hlsUrl: currentHlsUrl,
      hostUrl,
      status,
      kind,
      muted,
      draggable,
      onPlay,
      onPause,
      onMaximize,
      onSettings,
      onRemove,
      onDragStart
    });

    if (newPlayingState) {
      console.log(`Starting live stream for ${cameraName} from ${hostName}`);
    } else {
      console.log(`Pausing live stream for ${cameraName}`);
    }
  };

  const handleMute = () => {
    console.log('Toggle mute:', cameraName);
    setIsMuted(!isMuted);
  };

  const handleMaximize = () => {
    console.log('Maximize camera:', cameraName);
    onMaximize?.({
      id,
      hostId,
      hostName,
      cameraName,
      streamUrl: currentStreamUrl,
      thumbnailUrl,
      hlsUrl: currentHlsUrl,
      hostUrl,
      status,
      kind,
      muted,
      draggable,
      onPlay,
      onPause,
      onMaximize,
      onSettings,
      onRemove,
      onDragStart
    });
  };

  const handleSettings = () => {
    console.log('Settings for camera:', cameraName);
    onSettings?.({
      id,
      hostId,
      hostName,
      cameraName,
      streamUrl,
      thumbnailUrl,
      hlsUrl,
      hostUrl,
      status,
      kind,
      muted,
      draggable,
      onPlay,
      onPause,
      onMaximize,
      onSettings,
      onRemove,
      onDragStart
    });
  };

  const handleRetry = () => {
    console.log('Retry camera:', cameraName);
    setHlsError(false);
    setIsSimulatedLive(false);
    if (isPlaying) {
      handlePlay(); // Toggle off and on again
      setTimeout(() => handlePlay(), 100);
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    console.log('Drag start for camera:', cameraName);
    e.dataTransfer.setData('text/plain', JSON.stringify({
      type: 'camera',
      cameraId: id,
      hostId: hostId,
      cameraName,
      hostName
    }));
    e.dataTransfer.effectAllowed = 'copy';
    onDragStart?.(e);
  };

  // RTSP Player handlers
  const handleRTSPMaximize = () => {
    handleMaximize();
  };

  const handleRTSPSettings = () => {
    handleSettings();
  };

  const handleStreamTypeChange = (streamType: 'main' | 'sub') => {
    setCurrentStreamType(streamType);
    console.log('Stream type changed to:', streamType, 'for camera:', cameraName);
  };

  return (
    <Card
      className={cn(
        "relative aspect-video overflow-hidden group",
        "hover-elevate transition-all duration-200",
        draggable && "cursor-grab active:cursor-grabbing"
      )}
      draggable={draggable}
      onDragStart={handleDragStart}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
      data-testid={`camera-tile-${id}`}
    >
      {/* Camera Stream/Thumbnail */}
      <div className="w-full h-full bg-black relative">
        {status === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        )}

        {status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <WifiOff className="w-8 h-8 mb-2 text-red-400" />
            <p className="text-sm mb-2">{t('cameraType.error')}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRetry}
              data-testid={`button-retry-${id}`}
            >
              <RotateCcw className="w-4 h-4 mr-1" />
              {t('actions.retry')}
            </Button>
          </div>
        )}

        {status === "offline" && (
          <div className="absolute inset-0 flex items-center justify-center text-white">
            <WifiOff className="w-8 h-8 mb-2 text-gray-400" />
            <p className="text-sm">{t('cameraType.offline')}</p>
          </div>
        )}

        {status === "online" && (
          <>
            {/* RTSP Player (primary method) */}
            {useRTSP && (
              <RTSPPlayer
                cameraName={cameraName}
                className="w-full h-full"
                autoPlay={isMaximized ? true : autoPlay}
                showControls={showControls}
                onMaximize={handleRTSPMaximize}
                onSettings={handleRTSPSettings}
                isMaximized={isMaximized}
                hasMultipleStreams={hasMultipleStreams}
                streamUrl={currentStreamUrl}
                hlsUrl={currentHlsUrl}
                onStreamTypeChange={handleStreamTypeChange}
              />
            )}

            {/* Legacy HLS/JPEG Stream (fallback when RTSP is disabled) */}
            {!useRTSP && (
              <>
                {/* Live JPEG Stream (when not playing or in simulated mode) */}
                {(!isPlaying || isSimulatedLive) && currentStreamUrl && (
                  <img
                    src={currentStreamUrl}
                    alt={`${cameraName} live stream`}
                    className="w-full h-full object-cover"
                    onError={() => {
                      console.error(`Failed to load stream for ${cameraName}`);
                    }}
                    data-camera={cameraName}
                  />
                )}

                {/* HLS Video Stream (when playing and not in simulated mode) */}
                {isPlaying && !isSimulatedLive && (
                  <div className="w-full h-full relative">
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                      controls={false}
                      autoPlay
                      muted={isMuted}
                      loop={false}
                      playsInline
                      poster={currentStreamUrl}
                      onError={() => {
                        console.error(`Failed to load HLS stream for ${cameraName}`);
                        setIsPlaying(false);
                        setIsSimulatedLive(true);
                      }}
                    />
                    {isLoadingHls && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <div className="text-white text-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                          <p className="text-sm">Loading live stream...</p>
                          <p className="text-xs opacity-75">HLS: {currentHlsUrl}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Fallback for other types or when not streaming */}
                {!isPlaying && !currentStreamUrl && (
                  <div className="w-full h-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center">
                    <div className="text-white text-center">
                      <p className="text-sm opacity-75">{t('cameraType.live')}</p>
                      <p className="text-xs opacity-50">{kind}</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Status indicators */}
      <div className="absolute top-2 left-2 flex gap-1">
        <StatusIndicator
          status={status === "online" ? "online" : status === "loading" ? "warning" : "error"}
        />
        {!useRTSP && isSimulatedLive && (
          <Badge variant="secondary" className="text-xs bg-yellow-500/80 text-black">
            SIMULATED
          </Badge>
        )}
        {!useRTSP && connectionStatus === 'connected' && (
          <Badge variant="secondary" className="text-xs bg-green-500/80 text-white">
            <Wifi className="w-3 h-3 mr-1" />
            HLS LIVE
          </Badge>
        )}
      </div>

      {/* Camera info */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
        <div className="text-white">
          <p className="text-sm font-medium truncate">{cameraName}</p>
          <p className="text-xs opacity-75">{hostName}</p>
          {hasMultipleStreams && (
            <p className="text-xs opacity-50">Multi-stream</p>
          )}
        </div>
      </div>

      {/* Controls overlay (only for non-RTSP mode) */}
      {!useRTSP && (
        <div
          className={cn(
            "absolute inset-0 bg-black/20 transition-opacity duration-200",
            showControls ? "opacity-100" : "opacity-0"
          )}
        >
          {/* Center play/pause */}
          <div className="absolute inset-0 flex items-center justify-center">
            <Button
              size="icon"
              variant="secondary"
              onClick={handlePlay}
              className="h-12 w-12 rounded-full backdrop-blur-sm"
              data-testid={`button-play-${id}`}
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
            <Button
              size="icon"
              variant="secondary"
              onClick={handleSettings}
              className="h-8 w-8 backdrop-blur-sm"
              data-testid={`button-settings-${id}`}
            >
              <Settings className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              onClick={handleMaximize}
              className="h-8 w-8 backdrop-blur-sm"
              data-testid={`button-maximize-${id}`}
            >
              <Maximize className="w-4 h-4" />
            </Button>
          </div>

          {/* Bottom controls */}
          <div className="absolute bottom-2 right-2">
            <Button
              size="icon"
              variant="secondary"
              onClick={handleMute}
              className="h-8 w-8 backdrop-blur-sm"
              data-testid={`button-mute-${id}`}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}