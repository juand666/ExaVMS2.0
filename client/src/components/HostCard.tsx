import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, Trash2, Camera } from "lucide-react";
import StatusIndicator from "./StatusIndicator";
import { useI18n } from "@/contexts/I18nContext";

interface HostCardProps {
  id: string;
  name: string;
  baseUrl: string;
  status: "online" | "offline" | "warning" | "error";
  cameraCount: number;
  lastSeen?: string;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export default function HostCard({
  id,
  name,
  baseUrl,
  status,
  cameraCount,
  lastSeen,
  onEdit,
  onDelete,
}: HostCardProps) {
  const { t } = useI18n();
  
  const handleEdit = () => {
    console.log('Edit host:', id);
    onEdit?.(id);
  };

  const handleDelete = () => {
    console.log('Delete host:', id);
    onDelete?.(id);
  };

  return (
    <Card className="p-4 hover-elevate" data-testid={`host-card-${id}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <StatusIndicator status={status} />
          <div>
            <h3 className="font-semibold text-card-foreground">{name}</h3>
            <p className="text-sm text-muted-foreground font-mono">{baseUrl}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={handleEdit}
            data-testid={`button-edit-host-${id}`}
          >
            <Settings className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleDelete}
            data-testid={`button-delete-host-${id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {cameraCount} {cameraCount === 1 ? t('servers.camera') : t('servers.cameras')}
          </span>
        </div>
        
        <Badge variant={status === 'online' ? 'default' : 'secondary'}>
          {status === 'online' ? t('servers.active') : t('servers.inactive')}
        </Badge>
      </div>
      
      {lastSeen && status !== 'online' && (
        <p className="text-xs text-muted-foreground mt-2">
          {t('servers.lastSeen')}: {lastSeen}
        </p>
      )}
    </Card>
  );
}