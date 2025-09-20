import { useState, useEffect } from 'react';
import { Hosts } from '@/lib/api';

export interface FrigateRecording {
  camera: string;
  start_time: number;
  end_time: number;
  duration: number;
  events: number;
  motion: number;
  objects: string[];
  path: string;
}

export function useRecordings(hostId?: string, params?: Record<string, string>) {
  const [recordings, setRecordings] = useState<FrigateRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecordings = async () => {
    try {
      setLoading(true);
      setError(null);

      if (hostId) {
        // Get recordings from specific host
        const response = await Hosts.getRecordings(hostId, params);
        setRecordings(response.data || []);
      } else {
        // Get recordings from all hosts
        const hostsResponse = await Hosts.list();
        const hosts = hostsResponse.data || [];

        const allRecordings: FrigateRecording[] = [];
        for (const host of hosts) {
          if (!host.enabled) continue;

          try {
            const recordingsResponse = await Hosts.getRecordings(host.id, params);
            const hostRecordings = recordingsResponse.data || [];
            allRecordings.push(...hostRecordings);
          } catch (hostError) {
            console.error(`Failed to fetch recordings from host ${host.name}:`, hostError);
          }
        }

        // Sort by start_time descending (most recent first)
        allRecordings.sort((a, b) => b.start_time - a.start_time);
        setRecordings(allRecordings);
      }
    } catch (err) {
      console.error('Failed to fetch recordings:', err);
      setError('Failed to load recordings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecordings();
  }, [hostId, JSON.stringify(params)]);

  return {
    recordings,
    loading,
    error,
    refetch: fetchRecordings,
  };
}