import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Grid, Plus, Save, Share, X } from "lucide-react";
import CameraTile from "./CameraTile";
import { cn } from "@/lib/utils";
import { useI18n } from "@/contexts/I18nContext";

interface Camera {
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
  fullscreenStreamUrl?: string;
  fullscreenHlsUrl?: string;
  hasMultipleStreams?: boolean;
  autoPlay?: boolean; // Nueva propiedad para recordar estado de reproducción
}

interface GridSlot {
  id: string;
  camera?: Camera;
  autoPlay?: boolean; // Estado de reproducción para esta posición
}

interface DragDropGridProps {
  cameras: Camera[];
  title?: string;
  editable?: boolean;
  isEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  onSave?: () => void;
  onShare?: () => void;
  onAddCamera?: () => void;
  onCameraPlay?: (camera: Camera) => void;
  onCameraMaximize?: (camera: Camera) => void;
  onFullscreen?: () => void;
  isFullscreen?: boolean;
  onCameraRemove?: (cameraId: string) => void;
}

type GridLayout = "1x1" | "2x2" | "3x3" | "4x4";

export default function DragDropGrid({
  cameras,
  title = "Camera View",
  editable = false,
  isEditing: externalIsEditing,
  onEditingChange,
  onSave,
  onShare,
  onAddCamera,
  onCameraPlay,
  onCameraMaximize,
  onFullscreen,
  isFullscreen = false,
}: DragDropGridProps) {
  const { t } = useI18n();
  const [layout, setLayout] = useState<GridLayout>("2x2");
  const [internalIsEditing, setInternalIsEditing] = useState(false);
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);
  const [internalIsFullscreen, setInternalIsFullscreen] = useState(false);
  
  const gridTitle = title || t('cameras.title');
  
  // Use external editing state if provided, otherwise use internal
  const isEditing = externalIsEditing !== undefined ? externalIsEditing : internalIsEditing;
  const setIsEditing = onEditingChange || setInternalIsEditing;
  
  // Use external fullscreen state if provided, otherwise use internal
  const currentIsFullscreen = isFullscreen !== undefined ? isFullscreen : internalIsFullscreen;
  const setCurrentIsFullscreen = onFullscreen || (() => setInternalIsFullscreen(!internalIsFullscreen));

  // Initialize grid slots based on layout
  const getGridSize = (layout: GridLayout): number => {
    switch (layout) {
      case "1x1": return 1;
      case "2x2": return 4;
      case "3x3": return 9;
      case "4x4": return 16;
      default: return 4;
    }
  };

  const [gridSlots, setGridSlots] = useState<GridSlot[]>(() => {
    const size = getGridSize(layout);
    
    // Intentar cargar estado guardado
    const savedState = localStorage.getItem(`view-${title}`);
    if (savedState) {
      try {
        const viewState = JSON.parse(savedState);
        const savedSlots = viewState.gridSlots || [];
        
        const slots: GridSlot[] = [];
        for (let i = 0; i < size; i++) {
          const savedSlot = savedSlots.find((s: any) => s.id === `slot-${i}`);
          const camera = savedSlot?.cameraId && savedSlot?.hostId 
            ? cameras.find(c => c.id === savedSlot.cameraId && c.hostId === savedSlot.hostId)
            : cameras[i];
            
          slots.push({
            id: `slot-${i}`,
            camera: camera || undefined,
            autoPlay: savedSlot?.autoPlay ?? (camera ? true : undefined),
          });
        }
        return slots;
      } catch (error) {
        console.warn('Error loading saved view state:', error);
      }
    }
    
    // Inicialización por defecto
    const slots: GridSlot[] = [];
    for (let i = 0; i < size; i++) {
      slots.push({
        id: `slot-${i}`,
        camera: cameras[i] || undefined,
        autoPlay: cameras[i] ? true : undefined,
      });
    }
    
    return slots;
  });

  const getGridCols = useCallback((layout: GridLayout) => {
    switch (layout) {
      case "1x1": return "grid-cols-1";
      case "2x2": return "grid-cols-2";
      case "3x3": return "grid-cols-3";
      case "4x4": return "grid-cols-4";
      default: return "grid-cols-2";
    }
  }, []);

  const handleLayoutChange = (newLayout: GridLayout) => {
    setLayout(newLayout);
    const newSize = getGridSize(newLayout);
    const newSlots: GridSlot[] = [];
    
    for (let i = 0; i < newSize; i++) {
      newSlots.push({
        id: `slot-${i}`,
        camera: gridSlots[i]?.camera || undefined,
        autoPlay: gridSlots[i]?.autoPlay,
      });
    }
    
    setGridSlots(newSlots);
  };

  const handleDrop = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    setDragOverSlot(null);
    
    try {
      const data = JSON.parse(e.dataTransfer.getData('text/plain'));
      
      if (data.type === 'camera') {
        // Only allow drops in editing mode
        if (!isEditing) {
          console.log('Drop ignored: not in editing mode');
          return;
        }
        
        // Find the camera from the available cameras list
        const camera = cameras.find(c => c.id === data.cameraId && c.hostId === data.hostId);
        
        if (camera) {
          setGridSlots(prev => {
            // Remove camera from any existing slot (deduplication)
            const clearedSlots = prev.map(slot => 
              slot.camera?.id === camera.id && slot.camera?.hostId === camera.hostId
                ? { ...slot, camera: undefined }
                : slot
            );
            
            // Add camera to target slot
            return clearedSlots.map(slot => 
              slot.id === slotId 
                ? { ...slot, camera, autoPlay: true }
                : slot
            );
          });
          
          console.log('Camera dropped to slot:', slotId, camera);
        } else {
          console.error('Camera not found:', data.cameraId, data.hostId);
        }
      } else if (data.type === 'reorder') {
        // Only allow reordering in editing mode
        if (!isEditing) {
          console.log('Reorder ignored: not in editing mode');
          return;
        }
        
        // Handle reordering within grid
        const sourceSlotId = data.slotId;
        const sourceSlot = gridSlots.find(s => s.id === sourceSlotId);
        const targetSlot = gridSlots.find(s => s.id === slotId);
        
        if (sourceSlot && targetSlot) {
          setGridSlots(prev => prev.map(slot => {
            if (slot.id === sourceSlotId) {
              return { ...slot, camera: targetSlot.camera };
            }
            if (slot.id === slotId) {
              return { ...slot, camera: sourceSlot.camera };
            }
            return slot;
          }));
          
          console.log('Cameras reordered:', sourceSlotId, '->', slotId);
        }
      }
    } catch (error) {
      console.error('Error handling drop:', error);
    }
  };

  const handleDragOver = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    setDragOverSlot(slotId);
  };

  const handleDragLeave = () => {
    setDragOverSlot(null);
  };

  const handleSlotDragStart = (e: React.DragEvent, slotId: string) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ slotId, type: 'reorder' }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleRemoveCamera = (slotId: string) => {
    setGridSlots(prev => prev.map(slot => 
      slot.id === slotId 
        ? { ...slot, camera: undefined }
        : slot
    ));
  };

  const handleSave = () => {
    // Guardar el estado de autoPlay de cada slot
    const viewState = {
      title,
      layout,
      gridSlots: gridSlots.map(slot => ({
        id: slot.id,
        cameraId: slot.camera?.id,
        hostId: slot.camera?.hostId,
        autoPlay: slot.autoPlay
      }))
    };
    
    localStorage.setItem(`view-${title}`, JSON.stringify(viewState));
    console.log('View saved:', viewState);
    
    onSave?.();
    setIsEditing(false);
  };

  const handleCameraPlay = (cameraData: any) => {
    // Find the camera from available cameras
    const camera = cameras.find(c => c.id === cameraData.id);
    if (!camera) return;

    // Check if camera is already in grid
    const existingSlot = gridSlots.find(slot => 
      slot.camera?.id === camera.id && slot.camera?.hostId === camera.hostId
    );

    if (existingSlot) {
      // Camera is already in grid, just call the play callback
      onCameraPlay?.(camera);
      return;
    }

    // Find first empty slot
    const emptySlot = gridSlots.find(slot => !slot.camera);
    if (emptySlot) {
      // Add camera to empty slot
      setGridSlots(prev => prev.map(slot => 
        slot.id === emptySlot.id 
          ? { ...slot, camera }
          : slot
      ));
    }

    // Call the play callback
    onCameraPlay?.(camera);
  };

  const handleCameraMaximize = (cameraData: any) => {
    const camera = cameras.find(c => c.id === cameraData.id);
    if (camera) {
      onCameraMaximize?.(camera);
    }
  };

  // Handle ESC key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && currentIsFullscreen) {
        setCurrentIsFullscreen();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [currentIsFullscreen, setCurrentIsFullscreen]);

  const handleFullscreenToggle = () => {
    setCurrentIsFullscreen();
  };

  const layoutOptions: GridLayout[] = ["1x1", "2x2", "3x3", "4x4"];
  const activeCameras = gridSlots.filter(slot => slot.camera).length;

  return (
    <div className="space-y-4" data-testid="drag-drop-grid">
      {/* Fullscreen overlay */}
      {currentIsFullscreen && (
        <div className="fixed inset-0 z-50 bg-black">
          <div className="absolute top-4 right-4">
            <Button
              size="lg"
              variant="secondary"
              onClick={handleFullscreenToggle}
              className="bg-black/50 hover:bg-black/70 text-white border-white/20"
            >
              <X className="w-6 h-6 mr-2" />
              Exit Fullscreen
            </Button>
          </div>
          
          <div className="h-full p-8">
            <div 
              className={cn(
                "grid gap-4 h-full",
                getGridCols(layout)
              )}
            >
              {gridSlots.map((slot) => (
                <div
                  key={slot.id}
                  className={cn(
                    "relative aspect-video border-2 border-dashed border-gray-600 rounded-lg",
                    "transition-colors duration-200",
                    dragOverSlot === slot.id && "border-primary bg-primary/10",
                    !slot.camera && "flex items-center justify-center"
                  )}
                  onDrop={(e) => handleDrop(e, slot.id)}
                  onDragOver={(e) => handleDragOver(e, slot.id)}
                  onDragLeave={handleDragLeave}
                >
                  {slot.camera ? (
                    <div className="relative w-full h-full group">
                      <div
                        draggable={isEditing}
                        onDragStart={(e) => handleSlotDragStart(e, slot.id)}
                        className={cn(
                          "w-full h-full",
                          isEditing && "cursor-move"
                        )}
                      >
                        <CameraTile 
                          {...slot.camera} 
                          autoPlay={slot.autoPlay}
                          onPlay={handleCameraPlay}
                          onMaximize={handleCameraMaximize}
                          isInGrid={true}
                        />
                      </div>
                      
                      {isEditing && (
                        <Button
                          size="icon"
                          variant="destructive"
                          className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleRemoveCamera(slot.id)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="text-center text-gray-400 p-4">
                      <Grid className="w-8 h-8 mx-auto mb-2" />
                      <p className="text-sm">{t('cameras.dropHere')}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Normal view */}
      {!currentIsFullscreen && (
        <>
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-semibold">{title}</h2>
              <Badge variant="outline">{activeCameras}/{gridSlots.length} {t('cameras.slots')}</Badge>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Layout selector */}
              <div className="flex items-center gap-1 p-1 border rounded-md">
                {layoutOptions.map((option) => (
                  <Button
                    key={option}
                    size="sm"
                    variant={layout === option ? "default" : "ghost"}
                    onClick={() => handleLayoutChange(option)}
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
                    onClick={onAddCamera}
                    data-testid="button-add-camera"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    {t('cameras.addCamera')}
                  </Button>
                  
                  {isEditing ? (
                    <Button
                      size="sm"
                      onClick={handleSave}
                      data-testid="button-save-view"
                    >
                      <Save className="w-4 h-4 mr-1" />
                      {t('actions.save')}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsEditing(true)}
                      data-testid="button-edit-view"
                    >
                      {t('actions.edit')}
                    </Button>
                  )}
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onShare}
                    data-testid="button-share-view"
                  >
                    <Share className="w-4 h-4 mr-1" />
                    {t('actions.share')}
                  </Button>
                </>
              )}
              
              {/* Fullscreen button */}
              <Button
                size="sm"
                variant="outline"
                onClick={handleFullscreenToggle}
                data-testid="button-toggle-fullscreen"
              >
                {currentIsFullscreen ? (
                  <X className="w-4 h-4 mr-1" />
                ) : (
                  <Grid className="w-4 h-4 mr-1" />
                )}
                {currentIsFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              </Button>
            </div>
          </div>
          
          {/* Camera Grid */}
          <div 
            className={cn(
              "grid gap-4",
              getGridCols(layout)
            )}
          >
            {gridSlots.map((slot) => (
              <div
                key={slot.id}
                className={cn(
                  "relative aspect-video border-2 border-dashed border-muted rounded-lg",
                  "transition-colors duration-200",
                  dragOverSlot === slot.id && "border-primary bg-primary/10",
                  !slot.camera && "flex items-center justify-center"
                )}
                onDrop={(e) => handleDrop(e, slot.id)}
                onDragOver={(e) => handleDragOver(e, slot.id)}
                onDragLeave={handleDragLeave}
                data-testid={`grid-slot-${slot.id}`}
              >
                {slot.camera ? (
                  <div className="relative w-full h-full group">
                    <div
                      draggable={isEditing}
                      onDragStart={(e) => handleSlotDragStart(e, slot.id)}
                      className={cn(
                        "w-full h-full",
                        isEditing && "cursor-move"
                      )}
                    >
                      <CameraTile 
                        {...slot.camera} 
                        autoPlay={slot.autoPlay}
                        onPlay={handleCameraPlay}
                        onMaximize={handleCameraMaximize}
                        isInGrid={true}
                      />
                    </div>
                    
                    {isEditing && (
                      <Button
                        size="icon"
                        variant="destructive"
                        className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleRemoveCamera(slot.id)}
                        data-testid={`button-remove-${slot.id}`}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground p-4">
                    <Grid className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm">{t('cameras.dropHere')}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}