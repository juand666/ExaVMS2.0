import { useState, useEffect } from 'react';
import { Hosts } from '@/lib/api';

export interface Host {
  id: string;
  name: string;
  baseUrl: string;
  enabled: boolean;
  createdAt: string;
}

export function useHosts() {
  const [hosts, setHosts] = useState<Host[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHosts = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await Hosts.list();
      setHosts(response.data || []);
    } catch (err) {
      console.error('Failed to fetch hosts:', err);
      setError('Failed to load hosts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHosts();
  }, []);

  return {
    hosts,
    loading,
    error,
    refetch: fetchHosts,
  };
}