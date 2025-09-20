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
  RotateCcw
} from "lucide-react";
import { useState } from "react";
import StatusIndicator from "./StatusIndicator";
import { cn } from "@/lib/utils";
import { useI18n } from "@/contexts/I18nContext";

interface CameraTileProps {
  id: string;
  hostId: string;
  hostName: string;
  cameraName: string;
  streamUrl?: string;
  thumbnailUrl?: string;
  status: "online" | "offline" | "loading" | "error";
  kind: "live_hls" | "live_jpeg" | "event_hls" | "mosaic";
  muted?: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onMaximize?: () => void;
  onSettings?: () => void;
  onRemove?: () => void;
}

export default function CameraTile({
  id,
  hostId,
  hostName,
  cameraName,
  streamUrl,
  thumbnailUrl,
  status,
  kind,
  muted = true,
  onPlay,
  onPause,
  onMaximize,
  onSettings,
  onRemove,
}: CameraTileProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);
  const [showControls, setShowControls] = useState(false);
  const { t } = useI18n();

  const handlePlay = () => {
    console.log('Play camera:', cameraName);
    setIsPlaying(!isPlaying);
    if (isPlaying) {
      onPause?.();
    } else {
      onPlay?.();
    }
  };

  const handleMute = () => {
    console.log('Toggle mute:', cameraName);
    setIsMuted(!isMuted);
  };

  const handleMaximize = () => {
    console.log('Maximize camera:', cameraName);
    onMaximize?.();
  };

  const handleSettings = () => {
    console.log('Settings for camera:', cameraName);
    onSettings?.();
  };

  const handleRetry = () => {
    console.log('Retry camera:', cameraName);
    // Simulate retry
  };

  return (
    <Card 
      className={cn(
        "relative aspect-video overflow-hidden group",
        "hover-elevate transition-all duration-200"
      )}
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
            <p className="text-sm">{t('cameraType.offline')}</p>
          </div>
        )}
        
        {status === "online" && (
          <>
            {/* Placeholder for actual video/image */}
            <div className="w-full h-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center">
              <div className="text-white text-center">
                <p className="text-sm opacity-75">{t('cameraType.live')}</p>
                <p className="text-xs opacity-50">{kind}</p>
              </div>
            </div>
            
            {/* Stream overlay info */}
            <div className="absolute top-2 left-2">
              <Badge variant="default" className="text-xs">
                {t('cameraType.liveShort').toUpperCase()}
              </Badge>
            </div>
          </>
        )}
      </div>
      
      {/* Status indicator */}
      <div className="absolute top-2 right-2">
        <StatusIndicator 
          status={status === "online" ? "online" : status === "loading" ? "warning" : "error"} 
        />
      </div>
      
      {/* Camera info */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
        <div className="text-white">
          <p className="text-sm font-medium truncate">{cameraName}</p>
          <p className="text-xs opacity-75">{hostName}</p>
        </div>
      </div>
      
      {/* Controls overlay */}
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
    </Card>
  );
}