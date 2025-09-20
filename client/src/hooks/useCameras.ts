import { useState, useEffect } from 'react';
import { Hosts } from '@/lib/api';

export interface Camera {
  id: string;
  hostId: string;
  hostName: string;
  cameraName: string;
  streamUrl?: string;
  thumbnailUrl?: string;
  status: "online" | "offline" | "loading" | "error";
  kind: "live_hls" | "live_jpeg" | "event_hls" | "mosaic";
}

export function useCameras() {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCameras = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get all hosts
      const hostsResponse = await Hosts.list();
      const hosts = hostsResponse.data || [];

      // Get cameras from each host
      const allCameras: Camera[] = [];

      for (const host of hosts) {
        if (!host.enabled) continue;

        try {
          const camerasResponse = await Hosts.getCameras(host.id);
          const hostCameras = camerasResponse.data || [];

          // Transform cameras to our format
          const transformedCameras: Camera[] = hostCameras.map((camera: any) => ({
            id: camera.id,
            hostId: camera.hostId,
            hostName: camera.hostName,
            cameraName: camera.name,
            streamUrl: camera.streamUrl,
            thumbnailUrl: camera.streamUrl, // Use same URL for thumbnail
            status: camera.status,
            kind: 'live_jpeg' as const, // Default to JPEG for now
          }));

          allCameras.push(...transformedCameras);
        } catch (hostError) {
          console.error(`Failed to fetch cameras from host ${host.name}:`, hostError);
          // Continue with other hosts even if one fails
        }
      }

      setCameras(allCameras);
    } catch (err) {
      console.error('Failed to fetch cameras:', err);
      setError('Failed to load cameras');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCameras();
  }, []);

  return {
    cameras,
    loading,
    error,
    refetch: fetchCameras,
  };
}