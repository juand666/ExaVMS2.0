import { useState } from "react";
import RGL, { WidthProvider } from "react-grid-layout";
import TilePlayer from "./TilePlayer";

const Grid = WidthProvider(RGL);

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

interface ViewGridProps {
  layout: ViewLayout;
  onChange?: (layout: ViewLayout) => void;
  editable?: boolean;
}

export default function ViewGrid({ layout, onChange, editable = false }: ViewGridProps) {
  const [currentLayout, setCurrentLayout] = useState(layout);

  const handleLayoutChange = (newLayout: any[]) => {
    const updatedTiles = currentLayout.tiles.map(tile => {
      const gridItem = newLayout.find(item => item.i === tile.id);
      if (gridItem) {
        return { ...tile, x: gridItem.x, y: gridItem.y, w: gridItem.w, h: gridItem.h };
      }
      return tile;
    });

    const newLayoutData = { ...currentLayout, tiles: updatedTiles };
    setCurrentLayout(newLayoutData);
    onChange?.(newLayoutData);
  };

  return (
    <Grid
      className="layout"
      cols={currentLayout.grid.cols}
      rowHeight={currentLayout.grid.rowHeight}
      margin={[8, 8]}
      containerPadding={[0, 0]}
      onLayoutChange={handleLayoutChange}
      isDraggable={editable}
      isResizable={editable}
      compactType={null}
      preventCollision={false}
    >
      {currentLayout.tiles.map(tile => (
        <div
          key={tile.id}
          data-grid={{
            x: tile.x,
            y: tile.y,
            w: tile.w,
            h: tile.h,
            minW: 2,
            minH: 2,
          }}
          className="bg-slate-800 rounded-lg overflow-hidden border border-slate-700"
        >
          <TilePlayer tile={tile} />
        </div>
      ))}
    </Grid>
  );
}