import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";

interface CameraSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cameraName: string;
  hasMultipleStreams: boolean;
  currentStreamType: 'main' | 'sub' | 'single';
  onStreamTypeChange: (streamType: 'main' | 'sub') => void;
}

export default function CameraSettingsDialog({
  open,
  onOpenChange,
  cameraName,
  hasMultipleStreams,
  currentStreamType,
  onStreamTypeChange,
}: CameraSettingsDialogProps) {
  const [selectedStreamType, setSelectedStreamType] = useState<'main' | 'sub'>(currentStreamType === 'single' ? 'main' : currentStreamType);

  const handleSave = () => {
    onStreamTypeChange(selectedStreamType);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Configuración de Cámara</DialogTitle>
          <DialogDescription>
            Configura las opciones para {cameraName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Stream Quality Selection */}
          {hasMultipleStreams ? (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Calidad del Stream</Label>
              <RadioGroup
                value={selectedStreamType}
                onValueChange={(value) => setSelectedStreamType(value as 'main' | 'sub')}
                className="space-y-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="main" id="main-stream" />
                  <Label htmlFor="main-stream" className="flex-1 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <span>Stream Principal (Main)</span>
                      <Badge variant="secondary" className="text-xs">Alta calidad</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Mayor resolución y calidad de video
                    </p>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="sub" id="sub-stream" />
                  <Label htmlFor="sub-stream" className="flex-1 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <span>Stream Secundario (Sub)</span>
                      <Badge variant="outline" className="text-xs">Baja calidad</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Menor resolución, mejor rendimiento
                    </p>
                  </Label>
                </div>
              </RadioGroup>
            </div>
          ) : (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Calidad del Stream</Label>
              <div className="flex items-center space-x-2 p-3 border rounded-md bg-muted/50">
                <Badge variant="secondary" className="text-xs">Stream Único</Badge>
                <span className="text-sm text-muted-foreground">
                  Esta cámara solo tiene un stream disponible
                </span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={!hasMultipleStreams}>
              Guardar Cambios
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}