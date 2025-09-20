import { useEffect, useRef } from "react";
import Hls from "hls.js";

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

interface TilePlayerProps {
  tile: ViewTile;
}

export default function TilePlayer({ tile }: TilePlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (tile.kind === 'live_jpeg') {
      // For JPEG, we don't need HLS, just show the image
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    let hls: Hls | null = null;

    // TODO: Resolve host URL
    const hostUrl = `https://example.com`; // Placeholder

    let src: string;
    if (tile.kind === 'event_hls') {
      src = `${hostUrl}/vod/event/${tile.source.eventId}/master.m3u8`;
    } else {
      src = `${hostUrl}/live/${tile.source.camera}/master.m3u8`;
    }

    if (Hls.isSupported()) {
      hls = new Hls({
        lowLatencyMode: tile.opts?.lowLatency || false,
      });
      hls.loadSource(src);
      hls.attachMedia(video);
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS support (Safari)
      video.src = src;
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [tile]);

  if (tile.kind === 'live_jpeg') {
    // TODO: Resolve host URL
    const hostUrl = `https://example.com`; // Placeholder
    const src = `${hostUrl}/api/${tile.source.camera}/latest.jpg`;
    return (
      <img
        src={src}
        alt={tile.source.camera}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <video
      ref={videoRef}
      className="w-full h-full object-cover"
      playsInline
      autoPlay
      muted
      controls={false}
    />
  );
}