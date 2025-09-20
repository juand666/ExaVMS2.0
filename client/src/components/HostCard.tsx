import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, Trash2, Server, Camera, ChevronDown, ChevronUp, Plus } from "lucide-react";
import StatusIndicator from "./StatusIndicator";
import { useI18n } from "@/contexts/I18nContext";
import { useState } from "react";

interface Camera {
  id: string;
  hostId: string;
  hostName: string;
  cameraName: string;
  streamUrl?: string;
  thumbnailUrl?: string;
  status: "online" | "offline" | "loading" | "error";
  kind: "live_hls" | "live_jpeg" | "event_hls" | "mosaic";
  isInGrid?: boolean;
}

interface HostCardProps {
  id: string;
  name: string;
  baseUrl: string;
  status: "online" | "offline" | "warning" | "error";
  cameraCount: number;
  cameras?: Camera[];
  lastSeen?: string;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onAddCamera?: (hostId: string) => void;
}

export default function HostCard({
  id,
  name,
  baseUrl,
  status,
  cameraCount,
  cameras = [],
  lastSeen,
  onEdit,
  onDelete,
  onAddCamera,
}: HostCardProps) {
  const { t } = useI18n();
  const [isExpanded, setIsExpanded] = useState(false);
  
  const handleEdit = () => {
    console.log('Edit host:', id);
    onEdit?.(id);
  };

  const handleDelete = () => {
    console.log('Delete host:', id);
    onDelete?.(id);
  };

  const handleAddCamera = () => {
    onAddCamera?.(id);
  };

  const getCameraStatusColor = (cameraStatus: string, isInGrid: boolean = false) => {
    if (cameraStatus === 'online' && isInGrid) return 'bg-blue-500';
    if (cameraStatus === 'online') return 'bg-green-500';
    return 'bg-red-500';
  };

  const getCameraStatusText = (cameraStatus: string, isInGrid: boolean = false) => {
    if (cameraStatus === 'online' && isInGrid) return 'In Grid';
    if (cameraStatus === 'online') return 'Online';
    return 'Offline';
  };

  return (
    <Card className="p-4 hover-elevate transition-all duration-200">
      {/* Header with server info */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3 flex-1">
          <Server className="w-5 h-5 text-muted-foreground" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-card-foreground">{name}</h3>
              <StatusIndicator status={status} />
            </div>
            <p className="text-sm text-muted-foreground font-mono">{baseUrl}</p>
          </div>
        </div>
        
        <div className="flex gap-1">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={handleEdit}
            data-testid={`button-edit-host-${id}`}
          >
            <Settings className="w-4 h-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={handleDelete}
            data-testid={`button-delete-host-${id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Camera count and controls */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {cameraCount} {cameraCount === 1 ? t('servers.camera') : t('servers.cameras')}
          </span>
        </div>
        
        <div className="flex gap-1">
          {cameraCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs h-7 px-2"
            >
              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {isExpanded ? t('servers.hideCameras') : t('servers.showCameras')}
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleAddCamera}
            className="text-xs h-7 px-2"
          >
            <Plus className="w-3 h-3 mr-1" />
            Add Camera
          </Button>
        </div>
      </div>

      {/* Expandable camera list */}
      {isExpanded && cameras.length > 0 && (
        <div className="border-t pt-3 space-y-2">
          {cameras.map((camera) => (
            <div 
              key={camera.id} 
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', JSON.stringify({
                  type: 'camera',
                  cameraId: camera.id,
                  hostId: camera.hostId,
                  cameraName: camera.cameraName,
                  hostName: name
                }));
                e.dataTransfer.effectAllowed = 'copy';
              }}
              className={`flex items-center justify-between p-2 bg-muted/30 rounded-md hover:bg-muted/50 transition-colors cursor-grab active:cursor-grabbing ${camera.isInGrid ? 'font-bold' : 'font-normal'}`}
            >
              <div className="flex items-center gap-2 flex-1">
                <Camera className="w-3 h-3 text-muted-foreground" />
                <span className="text-sm">{camera.cameraName}</span>
              </div>
              
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${getCameraStatusColor(camera.status, camera.isInGrid)}`} />
                <Badge 
                  variant="outline" 
                  className={`text-xs ${
                    camera.status === 'online' && camera.isInGrid 
                      ? 'border-blue-500 text-blue-700' 
                      : camera.status === 'online' 
                      ? 'border-green-500 text-green-700' 
                      : 'border-red-500 text-red-700'
                  }`}
                >
                  {getCameraStatusText(camera.status, camera.isInGrid)}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}