import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Play, Share } from "lucide-react";
import ViewGrid from "@/components/ViewGrid/ViewGrid";
import { Views } from "@/lib/api";
import { useI18n } from "@/contexts/I18nContext";

interface ViewTile {
  id: string;
  kind: 'live_hls' | 'live_jpeg' | 'event_hls' | 'stat' | 'mosaic';
  source: { hostId: string; camera: string; eventId?: string };
  x: number;
  y: number;
  w: number;
  h: number;
  opts?: { lowLatency?: boolean; osd?: boolean; fit?: 'cover' | 'contain' };
}

interface ViewLayout {
  grid: { cols: number; rowHeight: number };
  tiles: ViewTile[];
}

export default function ViewEditorPage() {
  const { t } = useI18n();
  const [viewName, setViewName] = useState("");
  const [layout, setLayout] = useState<ViewLayout>({
    grid: { cols: 12, rowHeight: 100 },
    tiles: [],
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!viewName.trim()) return;

    setSaving(true);
    try {
      await Views.create({
        name: viewName,
        layout,
        tags: [],
      });
      // TODO: Show success message
    } catch (error) {
      console.error('Failed to save view:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Label htmlFor="view-name">View Name</Label>
          <Input
            id="view-name"
            value={viewName}
            onChange={(e) => setViewName(e.target.value)}
            placeholder="Enter view name"
            className="w-64"
          />
        </div>
        <div className="flex gap-2">
          <Button onClick={handleSave} disabled={saving}>
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button>
          <Button variant="outline">
            <Play className="w-4 h-4 mr-2" />
            Preview
          </Button>
          <Button variant="outline">
            <Share className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
      </div>

      <div className="border rounded-lg p-4 min-h-[600px]">
        <ViewGrid layout={layout} onChange={setLayout} editable={true} />
      </div>
    </div>
  );
}