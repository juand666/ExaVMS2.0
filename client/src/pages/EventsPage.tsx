import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Search, Calendar, Camera } from 'lucide-react';
import { useEvents } from '@/hooks/useEvents';
import { useHosts } from '@/hooks/useHosts';
import { useI18n } from '@/contexts/I18nContext';

interface Host {
  id: string;
  name: string;
  baseUrl: string;
  enabled: boolean;
  createdAt: string;
}

export default function EventsPage() {
  const { t } = useI18n();
  const { hosts } = useHosts();
  const [selectedHost, setSelectedHost] = useState<string>('');
  const [selectedCamera, setSelectedCamera] = useState<string>('');
  const [selectedLabel, setSelectedLabel] = useState<string>('');
  const [limit, setLimit] = useState<string>('50');

  const params: Record<string, string> = {};
  if (selectedCamera) params.camera = selectedCamera;
  if (selectedLabel) params.label = selectedLabel;
  if (limit) params.limit = limit;

  const { events, loading, error, refetch } = useEvents(selectedHost || undefined, params);

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-500';
    if (confidence >= 0.6) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Detection Events</h1>
        <Button onClick={refetch} disabled={loading}>
          <Search className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Server</label>
            <Select value={selectedHost} onValueChange={setSelectedHost}>
              <SelectTrigger>
                <SelectValue placeholder="All servers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All servers</SelectItem>
                {hosts.map((host) => (
                  <SelectItem key={host.id} value={host.id}>
                    {host.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Camera</label>
            <Input
              placeholder="Filter by camera"
              value={selectedCamera}
              onChange={(e) => setSelectedCamera(e.target.value)}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Object Type</label>
            <Input
              placeholder="e.g., person, car"
              value={selectedLabel}
              onChange={(e) => setSelectedLabel(e.target.value)}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Limit</label>
            <Select value={limit} onValueChange={setLimit}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="25">25 events</SelectItem>
                <SelectItem value="50">50 events</SelectItem>
                <SelectItem value="100">100 events</SelectItem>
                <SelectItem value="500">500 events</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Events List */}
      {loading ? (
        <Card className="p-6">
          <div className="text-center">Loading events...</div>
        </Card>
      ) : error ? (
        <Card className="p-6">
          <div className="text-center text-red-500">Error loading events: {error}</div>
        </Card>
      ) : events.length === 0 ? (
        <Card className="p-6">
          <div className="text-center text-muted-foreground">
            No events found matching the current filters.
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {events.map((event) => (
            <Card key={event.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4">
                  <div className={`w-3 h-3 rounded-full mt-2 ${getConfidenceColor(event.confidence)}`} />
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <Badge variant="outline">{event.label}</Badge>
                      <Badge variant="secondary">{event.camera}</Badge>
                      <span className="text-sm text-muted-foreground">
                        {Math.round(event.confidence * 100)}% confidence
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-4 h-4" />
                        <span>{formatTimestamp(event.start_time)}</span>
                      </div>
                      {event.zones && event.zones.length > 0 && (
                        <div className="flex items-center space-x-1">
                          <AlertTriangle className="w-4 h-4" />
                          <span>Zone: {event.zones[0]}</span>
                        </div>
                      )}
                    </div>
                    {event.has_snapshot && (
                      <div className="mt-2">
                        <img
                          src={`/api/hosts/${selectedHost || 'all'}/events/${event.id}/snapshot`}
                          alt="Event snapshot"
                          className="w-32 h-24 object-cover rounded border"
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex space-x-2">
                  {event.has_clip && (
                    <Button size="sm" variant="outline">
                      <Camera className="w-4 h-4 mr-1" />
                      View Clip
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}