import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Grid, List, Plus, Save, Share } from "lucide-react";
import CameraTile from "./CameraTile";
import { cn } from "@/lib/utils";

interface Camera {
  id: string;
  hostId: string;
  hostName: string;
  cameraName: string;
  streamUrl?: string;
  thumbnailUrl?: string;
  status: "online" | "offline" | "loading" | "error";
  kind: "live_hls" | "live_jpeg" | "event_hls" | "mosaic";
}

interface CameraGridProps {
  cameras: Camera[];
  title?: string;
  editable?: boolean;
  draggable?: boolean;
  onSave?: () => void;
  onShare?: () => void;
  onAddCamera?: () => void;
}

type GridLayout = "1x1" | "2x2" | "3x3" | "4x4" | "custom";

export default function CameraGrid({
  cameras,
  title = "Camera View",
  editable = false,
  draggable = false,
  onSave,
  onShare,
  onAddCamera,
}: CameraGridProps) {
  const [layout, setLayout] = useState<GridLayout>("2x2");
  const [isEditing, setIsEditing] = useState(false);
  const [visibleCameras, setVisibleCameras] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Configuración de lazy loading
  const LAZY_LOAD_THRESHOLD = 10; // Número de cámaras a renderizar inicialmente
  const INTERSECTION_MARGIN = "50px"; // Margen para Intersection Observer
  
  // Determinar qué cámaras renderizar inicialmente
  const initialCameras = useMemo(() => {
    return cameras.slice(0, LAZY_LOAD_THRESHOLD);
  }, [cameras]);
  
  // Cameras que se renderizan (iniciales + visibles por Intersection Observer)
  const camerasToRender = useMemo(() => {
    const visibleIds = Array.from(visibleCameras);
    const initialIds = initialCameras.map(c => c.id);
    const allIds = new Set([...initialIds, ...visibleIds]);
    return cameras.filter(c => allIds.has(c.id));
  }, [cameras, initialCameras, visibleCameras]);

  // Intersection Observer para lazy loading
  useEffect(() => {
    if (!containerRef.current || cameras.length <= LAZY_LOAD_THRESHOLD) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const cameraId = entry.target.getAttribute('data-camera-id');
            if (cameraId) {
              setVisibleCameras(prev => new Set([...Array.from(prev), cameraId]));
            }
          }
        });
      },
      {
        root: containerRef.current,
        rootMargin: INTERSECTION_MARGIN,
        threshold: 0.1
      }
    );

    // Observar placeholders de cámaras no renderizadas
    const placeholders = containerRef.current.querySelectorAll('[data-camera-placeholder]');
    placeholders.forEach(placeholder => observer.observe(placeholder));

    return () => observer.disconnect();
  }, [cameras, LAZY_LOAD_THRESHOLD]);

  const getGridCols = useCallback((layout: GridLayout) => {
    switch (layout) {
      case "1x1": return "grid-cols-1";
      case "2x2": return "grid-cols-2";
      case "3x3": return "grid-cols-3";
      case "4x4": return "grid-cols-4";
      default: return "grid-cols-2";
    }
  }, []);

  const handleSave = () => {
    console.log('Saving view:', title);
    onSave?.();
    setIsEditing(false);
  };

  const handleShare = () => {
    console.log('Sharing view:', title);
    onShare?.();
  };

  const handleAddCamera = () => {
    console.log('Adding camera to grid');
    onAddCamera?.();
  };

  const layoutOptions: GridLayout[] = ["1x1", "2x2", "3x3", "4x4"];

  return (
    <div className="space-y-4" data-testid="camera-grid">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">{title}</h2>
          <Badge variant="outline">{cameras.length} cameras</Badge>
          {camerasToRender.length < cameras.length && (
            <Badge variant="secondary">
              {camerasToRender.length} rendered
            </Badge>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {/* Layout selector */}
          <div className="flex items-center gap-1 p-1 border rounded-md">
            {layoutOptions.map((option) => (
              <Button
                key={option}
                size="sm"
                variant={layout === option ? "default" : "ghost"}
                onClick={() => setLayout(option)}
                className="h-8 px-2"
                data-testid={`button-layout-${option}`}
              >
                <Grid className="w-3 h-3 mr-1" />
                {option}
              </Button>
            ))}
          </div>
          
          {editable && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={handleAddCamera}
                data-testid="button-add-camera"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Camera
              </Button>
              
              {isEditing ? (
                <Button
                  size="sm"
                  onClick={handleSave}
                  data-testid="button-save-view"
                >
                  <Save className="w-4 h-4 mr-1" />
                  Save
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                  data-testid="button-edit-view"
                >
                  Edit
                </Button>
              )}
              
              <Button
                size="sm"
                variant="outline"
                onClick={handleShare}
                data-testid="button-share-view"
              >
                <Share className="w-4 h-4 mr-1" />
                Share
              </Button>
            </>
          )}
        </div>
      </div>
      
      {/* Camera Grid */}
      {cameras.length > 0 ? (
        <div 
          ref={containerRef}
          className={cn(
            "grid gap-4",
            getGridCols(layout)
          )}
        >
          {/* Renderizar cámaras visibles */}
          {camerasToRender.map((camera) => (
            <CameraTile
              key={camera.id}
              {...camera}
              draggable={draggable}
              useRTSP={true}
              autoPlay={true}
            />
          ))}
          
          {/* Placeholders para lazy loading */}
          {cameras.slice(camerasToRender.length).map((camera) => (
            <div
              key={`placeholder-${camera.id}`}
              data-camera-id={camera.id}
              data-camera-placeholder
              className="aspect-video bg-muted rounded-lg flex items-center justify-center"
              style={{ minHeight: '240px' }}
            >
              <div className="text-center text-muted-foreground">
                <Grid className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm">Loading camera...</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <div className="space-y-3">
            <Grid className="w-12 h-12 mx-auto text-muted-foreground" />
            <h3 className="text-lg font-medium">No Cameras Added</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Start by adding cameras from your connected Frigate servers to create your view.
            </p>
            {editable && (
              <Button onClick={handleAddCamera} data-testid="button-add-first-camera">
                <Plus className="w-4 h-4 mr-2" />
                Add First Camera
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}