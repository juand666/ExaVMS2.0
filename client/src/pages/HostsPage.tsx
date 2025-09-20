import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Camera } from "lucide-react";
import HostCard from "@/components/HostCard";
import AddHostDialog from "@/components/AddHostDialog";
import { Hosts, Views } from "@/lib/api";
import { useI18n } from "@/contexts/I18nContext";

interface Host {
  id: string;
  name: string;
  baseUrl: string;
  enabled: boolean;
  createdAt: string;
}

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

interface HostWithCameras extends Host {
  cameras: Camera[];
  cameraCount: number;
}

interface HostsPageProps {
  onDataChange?: () => void;
}

export default function HostsPage({ onDataChange }: HostsPageProps) {
  const { t } = useI18n();
  const [hosts, setHosts] = useState<HostWithCameras[]>([]);
  const [showAddHostDialog, setShowAddHostDialog] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHosts();
  }, []);

  const loadHosts = async () => {
    try {
      // Load views first to determine which cameras are in grids
      const viewsResponse = await Views.list();
      const views = viewsResponse.data || [];
      
      // Extract camera IDs that are currently in active views
      const camerasInViews = new Set<string>();
      views.forEach((view: any) => {
        try {
          const layout = JSON.parse(view.layoutJson || '[]');
          layout.forEach((item: any) => {
            if (item.cameraId) {
              camerasInViews.add(item.cameraId);
            }
          });
        } catch (error) {
          console.error(`Error parsing layout for view ${view.id}:`, error);
        }
      });

      const response = await Hosts.list();
      const hostList = response.data || [];
      
      // Load cameras for each host
      const hostsWithCameras: HostWithCameras[] = await Promise.all(
        hostList.map(async (host: Host) => {
          try {
            const camerasResponse = await Hosts.getCameras(host.id);
            const cameras = (camerasResponse.data || []).map((camera: Camera) => ({
              ...camera,
              isInGrid: camerasInViews.has(camera.id),
            }));
            return {
              ...host,
              cameras,
              cameraCount: cameras.length,
            };
          } catch (error) {
            console.error(`Failed to load cameras for host ${host.name}:`, error);
            return {
              ...host,
              cameras: [],
              cameraCount: 0,
            };
          }
        })
      );
      
      setHosts(hostsWithCameras);
      onDataChange?.();
    } catch (error) {
      console.error('Failed to load hosts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddHost = async (data: { name: string; baseUrl: string; headers?: string }) => {
    try {
      const headers = data.headers ? JSON.parse(data.headers) : undefined;
      await Hosts.create({ name: data.name, baseUrl: data.baseUrl, headers });
      loadHosts();
      onDataChange?.();
      setShowAddHostDialog(false);
    } catch (error) {
      console.error('Failed to add host:', error);
    }
  };

  const handleEditHost = (id: string) => {
    // TODO: Implement edit
    console.log('Edit host:', id);
  };

  const handleDeleteHost = async (id: string) => {
    try {
      await Hosts.delete(id);
      loadHosts();
      onDataChange?.();
    } catch (error) {
      console.error('Failed to delete host:', error);
    }
  };

  const getCameraStatus = (camera: Camera) => {
    // TODO: Check if camera is in any active view/grid
    // For now, just return the camera status from Frigate
    return camera.status;
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('servers.title')}</h1>
        <Button onClick={() => setShowAddHostDialog(true)} data-testid="button-add-host">
          <Plus className="w-4 h-4 mr-2" />
          {t('servers.addServer')}
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hosts.map((host) => (
          <HostCard
            key={host.id}
            id={host.id}
            name={host.name}
            baseUrl={host.baseUrl}
            status={host.enabled ? 'online' : 'offline'}
            cameraCount={host.cameraCount}
            cameras={host.cameras}
            onEdit={handleEditHost}
            onDelete={handleDeleteHost}
          />
        ))}
      </div>

      <AddHostDialog
        open={showAddHostDialog}
        onOpenChange={setShowAddHostDialog}
        onSubmit={handleAddHost}
      />
    </div>
  );
}