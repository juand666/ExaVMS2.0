import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Video, Search, Calendar, Download, Play } from 'lucide-react';
import { useRecordings } from '@/hooks/useRecordings';
import { useHosts } from '@/hooks/useHosts';

export default function RecordingsPage() {
  const { hosts } = useHosts();
  const [selectedHost, setSelectedHost] = useState<string>('');
  const [selectedCamera, setSelectedCamera] = useState<string>('');
  const [selectedDay, setSelectedDay] = useState<string>('');

  const params: Record<string, string> = {};
  if (selectedCamera) params.camera = selectedCamera;
  if (selectedDay) params.day = selectedDay;

  const { recordings, loading, error, refetch } = useRecordings(selectedHost || undefined, params);

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Video Recordings</h1>
        <Button onClick={refetch} disabled={loading}>
          <Search className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <label className="text-sm font-medium mb-2 block">Date (YYYY-MM-DD)</label>
            <Input
              type="date"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {/* Recordings List */}
      {loading ? (
        <Card className="p-6">
          <div className="text-center">Loading recordings...</div>
        </Card>
      ) : error ? (
        <Card className="p-6">
          <div className="text-center text-red-500">Error loading recordings: {error}</div>
        </Card>
      ) : recordings.length === 0 ? (
        <Card className="p-6">
          <div className="text-center text-muted-foreground">
            No recordings found matching the current filters.
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {recordings.map((recording, index) => (
            <Card key={`${recording.camera}-${recording.start_time}-${index}`} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Video className="w-8 h-8 text-blue-500" />
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <Badge variant="outline">{recording.camera}</Badge>
                      <span className="text-sm text-muted-foreground">
                        {recording.events} events, {recording.motion} motion areas
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-4 h-4" />
                        <span>{formatTimestamp(recording.start_time)}</span>
                      </div>
                      <span>Duration: {formatDuration(recording.duration)}</span>
                      {recording.objects && recording.objects.length > 0 && (
                        <div className="flex items-center space-x-1">
                          <span>Objects: {recording.objects.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline">
                    <Play className="w-4 h-4 mr-1" />
                    Play
                  </Button>
                  <Button size="sm" variant="outline">
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}