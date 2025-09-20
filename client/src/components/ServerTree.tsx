import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ChevronDown, 
  ChevronRight, 
  Server, 
  Camera, 
  Play,
  Settings
} from "lucide-react";
import StatusIndicator from "./StatusIndicator";
import { cn } from "@/lib/utils";

interface Camera {
  id: string;
  name: string;
  status: "online" | "offline" | "loading" | "error";
  kind: "live_hls" | "live_jpeg" | "event_hls" | "mosaic";
}

interface Host {
  id: string;
  name: string;
  status: "online" | "offline" | "warning" | "error";
  cameras: Camera[];
}

interface ServerTreeProps {
  hosts: Host[];
  onCameraSelect?: (hostId: string, cameraId: string) => void;
  onCameraDragStart?: (hostId: string, cameraId: string) => void;
  onHostDoubleClick?: (hostId: string) => void; // Nueva prop para doble click
  selectedCameras?: Set<string>;
}

export default function ServerTree({
  hosts,
  onCameraSelect,
  onCameraDragStart,
  onHostDoubleClick,
  selectedCameras = new Set(),
}: ServerTreeProps) {
  // Initialize with first host if available
  const [expandedHosts, setExpandedHosts] = useState<Set<string>>(
    () => new Set(hosts.length > 0 ? [hosts[0].id] : [])
  );

  const toggleHost = (hostId: string) => {
    const newExpanded = new Set(expandedHosts);
    if (newExpanded.has(hostId)) {
      newExpanded.delete(hostId);
    } else {
      newExpanded.add(hostId);
    }
    setExpandedHosts(newExpanded);
  };

  const handleCameraClick = (hostId: string, cameraId: string) => {
    console.log('Camera selected:', hostId, cameraId);
    onCameraSelect?.(hostId, cameraId);
  };

  const handleCameraDragStart = (e: React.DragEvent, hostId: string, cameraId: string) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ hostId, cameraId, type: 'camera' }));
    e.dataTransfer.effectAllowed = 'move';
    console.log('Camera drag started:', hostId, cameraId);
    onCameraDragStart?.(hostId, cameraId);
  };

  const handleHostDoubleClick = (hostId: string) => {
    console.log('Host double clicked:', hostId);
    onHostDoubleClick?.(hostId);
  };

  return (
    <div className="space-y-1" data-testid="server-tree">
      {hosts.map((host) => {
        const isExpanded = expandedHosts.has(host.id);
        const onlineCameras = host.cameras.filter(c => c.status === 'online').length;
        
        return (
          <div key={host.id} className="space-y-1">
            {/* Host Header */}
            <Button
              variant="ghost"
              className="w-full justify-start px-2 py-2 h-auto"
              onClick={() => toggleHost(host.id)}
              onDoubleClick={() => {
                console.log('Host double-clicked:', host.id);
                onHostDoubleClick?.(host.id);
              }}
              data-testid={`host-toggle-${host.id}`}
            >
              <div className="flex items-center gap-2 flex-1">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                )}
                <Server className="w-4 h-4" />
                <StatusIndicator status={host.status} size="sm" />
                <span className="text-sm font-medium truncate">{host.name}</span>
                <Badge variant="outline" className="text-xs ml-auto">
                  {onlineCameras}/{host.cameras.length}
                </Badge>
              </div>
            </Button>
            
            {/* Cameras List */}
            {isExpanded && (
              <div className="ml-6 space-y-1" data-testid={`cameras-list-${host.id}`}>
                {host.cameras.map((camera) => {
                  const isSelected = selectedCameras.has(`${host.id}-${camera.id}`);
                  
                  return (
                    <div
                      key={camera.id}
                      draggable
                      onDragStart={(e) => handleCameraDragStart(e, host.id, camera.id)}
                      className={cn(
                        "flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer",
                        "hover:bg-accent/50 transition-colors",
                        "group select-none",
                        isSelected && "bg-accent"
                      )}
                      onClick={() => handleCameraClick(host.id, camera.id)}
                      data-testid={`camera-item-${host.id}-${camera.id}`}
                    >
                      <Camera className="w-3.5 h-3.5 text-muted-foreground" />
                      <StatusIndicator status={camera.status} size="sm" />
                      <span className="text-sm truncate flex-1">{camera.name}</span>
                      
                      {/* Camera actions */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            console.log('Play camera:', camera.id);
                          }}
                          data-testid={`button-play-${camera.id}`}
                        >
                          <Play className="w-3 h-3" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            console.log('Camera settings:', camera.id);
                          }}
                          data-testid={`button-settings-${camera.id}`}
                        >
                          <Settings className="w-3 h-3" />
                        </Button>
                      </div>
                      
                      {/* Drag handle */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-2 h-4 flex flex-col gap-0.5">
                          <div className="w-full h-0.5 bg-muted-foreground rounded"></div>
                          <div className="w-full h-0.5 bg-muted-foreground rounded"></div>
                          <div className="w-full h-0.5 bg-muted-foreground rounded"></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}