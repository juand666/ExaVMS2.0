import { useState, useEffect } from 'react';
import { Hosts } from '@/lib/api';

export interface FrigateEvent {
  id: string;
  camera: string;
  label: string;
  confidence: number;
  top_score: number;
  false_positive: boolean;
  start_time: number;
  end_time?: number;
  snapshot: {
    filename: string;
    frame_time: number;
  };
  thumbnail: string;
  has_clip: boolean;
  has_snapshot: boolean;
  zones: string[];
  data: {
    top_score: number;
    score: number;
    score_above: number;
    score_below: number;
  };
}

export function useEvents(hostId?: string, params?: Record<string, string>) {
  const [events, setEvents] = useState<FrigateEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError(null);

      if (hostId) {
        // Get events from specific host
        const response = await Hosts.getEvents(hostId, params);
        setEvents(response.data || []);
      } else {
        // Get events from all hosts
        const hostsResponse = await Hosts.list();
        const hosts = hostsResponse.data || [];

        const allEvents: FrigateEvent[] = [];
        for (const host of hosts) {
          if (!host.enabled) continue;

          try {
            const eventsResponse = await Hosts.getEvents(host.id, params);
            const hostEvents = eventsResponse.data || [];
            allEvents.push(...hostEvents);
          } catch (hostError) {
            console.error(`Failed to fetch events from host ${host.name}:`, hostError);
          }
        }

        // Sort by start_time descending (most recent first)
        allEvents.sort((a, b) => b.start_time - a.start_time);
        setEvents(allEvents);
      }
    } catch (err) {
      console.error('Failed to fetch events:', err);
      setError('Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [hostId, JSON.stringify(params)]);

  return {
    events,
    loading,
    error,
    refetch: fetchEvents,
  };
}