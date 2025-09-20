import { Router } from "express";
import { Readable } from "stream";
import { db } from "../db";
import { hosts } from "@shared/schema";
import { eq } from "drizzle-orm";
import { insertHostSchema, updateHostSchema } from "@shared/schema";
import { requireAuth, requireAdmin } from "../middleware";

const router = Router();

// Apply authentication middleware to all routes
router.use(requireAuth);

// GET /api/hosts - List all hosts
router.get("/", async (req, res) => {
  try {
    const allHosts = await db.select().from(hosts);
    res.json({ data: allHosts });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch hosts" });
  }
});

// POST /api/hosts - Create new host
router.post("/", async (req, res) => {
  try {
    const { name, baseUrl, headers } = insertHostSchema.parse(req.body);

    // Validate the host by checking /api/config endpoint
    const configUrl = new URL('/api/config', baseUrl).toString();
    const response = await fetch(configUrl, {
      headers: { Accept: 'application/json', ...(headers || {}) }
    });

    if (!response.ok) {
      return res.status(400).json({
        error: 'Host not reachable',
        details: `Failed to connect to ${configUrl}: ${response.status} ${response.statusText}`
      });
    }

    const config = await response.json();
    if (!config.cameras) {
      return res.status(400).json({
        error: 'Invalid Frigate server',
        details: 'Server does not appear to be a valid Frigate instance (no cameras found)'
      });
    }

    const newHost = await db.insert(hosts).values({
      id: crypto.randomUUID(),
      name,
      baseUrl,
      headersJson: headers ? JSON.stringify(headers) : null,
      enabled: true,
      createdAt: new Date().toISOString(),
    }).returning();

    res.status(201).json({ data: newHost[0] });
  } catch (error) {
    if (error instanceof Error && 'name' in error && error.name === 'ZodError') {
      res.status(400).json({ error: (error as any).errors });
    } else {
      res.status(500).json({
        error: "Failed to create host",
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
});

// GET /api/hosts/:id - Get host by id
router.get("/:id", async (req, res) => {
  try {
    const host = await db.select().from(hosts).where(eq(hosts.id, req.params.id));
    if (host.length === 0) {
      return res.status(404).json({ error: "Host not found" });
    }
    res.json({ data: host[0] });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch host" });
  }
});

// PATCH /api/hosts/:id - Update host
router.patch("/:id", async (req, res) => {
  try {
    const updates = updateHostSchema.parse(req.body);
    const updatedHost = await db.update(hosts)
      .set({
        ...updates,
        headersJson: updates.headers ? JSON.stringify(updates.headers) : undefined,
      })
      .where(eq(hosts.id, req.params.id))
      .returning();

    if (updatedHost.length === 0) {
      return res.status(404).json({ error: "Host not found" });
    }
    res.json({ data: updatedHost[0] });
  } catch (error) {
    if (error instanceof Error && 'name' in error && error.name === 'ZodError') {
      res.status(400).json({ error: (error as any).errors });
    } else {
      res.status(500).json({ error: "Failed to update host" });
    }
  }
});

// DELETE /api/hosts/:id - Delete host
router.delete("/:id", async (req, res) => {
  try {
    const deletedHost = await db.delete(hosts).where(eq(hosts.id, req.params.id)).returning();
    if (deletedHost.length === 0) {
      return res.status(404).json({ error: "Host not found" });
    }
    res.json({ data: deletedHost[0] });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete host" });
  }
});

// GET /api/hosts/:id/cameras - Get cameras from host with intelligent stream grouping
router.get("/:id/cameras", async (req, res) => {
  try {
    const host = await db.select().from(hosts).where(eq(hosts.id, req.params.id));
    if (host.length === 0) {
      return res.status(404).json({ error: "Host not found" });
    }

    const hostData = host[0];
    const configUrl = new URL('/api/config', hostData.baseUrl).toString();

    const response = await fetch(configUrl, {
      headers: {
        Accept: 'application/json',
        ...(hostData.headersJson ? JSON.parse(hostData.headersJson) : {})
      },
    });

    if (!response.ok) {
      return res.status(500).json({
        error: "Failed to fetch cameras from host",
        details: `${response.status} ${response.statusText}`
      });
    }

    const config = await response.json();
    const cameras = config.cameras || {};

    // Group cameras by base name (remove _sub/_main suffixes)
    const cameraGroups: { [baseName: string]: any[] } = {};

    Object.entries(cameras).forEach(([name, cameraConfig]: [string, any]) => {
      // Check if camera name ends with _sub or _main
      const subMatch = name.match(/^(.+)_sub$/);
      const mainMatch = name.match(/^(.+)_main$/);

      let baseName = name;
      if (subMatch) {
        baseName = subMatch[1];
      } else if (mainMatch) {
        baseName = mainMatch[1];
      }

      if (!cameraGroups[baseName]) {
        cameraGroups[baseName] = [];
      }

      cameraGroups[baseName].push({
        name,
        config: cameraConfig,
        type: subMatch ? 'sub' : mainMatch ? 'main' : 'single'
      });
    });

    // Transform grouped cameras to our format
    const cameraList = Object.entries(cameraGroups).map(([baseName, streams]) => {
      // Find sub and main streams
      const subStream = streams.find(s => s.type === 'sub');
      const mainStream = streams.find(s => s.type === 'main');
      const singleStream = streams.find(s => s.type === 'single');

      // Use sub stream for grid view (lower resolution), main for fullscreen
      const gridStream = subStream || mainStream || singleStream;
      const fullscreenStream = mainStream || subStream || singleStream;

      return {
        id: `${hostData.id}-${baseName}`,
        hostId: hostData.id,
        hostName: hostData.name,
        cameraName: baseName,
        config: gridStream.config,
        // Direct URLs to Frigate (no proxy for images)
        streamUrl: `${hostData.baseUrl}/api/${gridStream.name}/latest.jpg`,
        hlsUrl: `/api/hosts/${hostData.id}/cameras/${gridStream.name}/hls`,
        fullscreenStreamUrl: fullscreenStream ? `${hostData.baseUrl}/api/${fullscreenStream.name}/latest.jpg` : null,
        fullscreenHlsUrl: fullscreenStream ? `/api/hosts/${hostData.id}/cameras/${fullscreenStream.name}/hls` : null,
        hasMultipleStreams: streams.length > 1,
        kind: 'live_jpeg', // Default to JPEG stream
        status: 'online' // We'll implement status checking later
      };
    });

    res.json({ data: cameraList });
  } catch (error) {
    console.error('Error fetching cameras:', error);
    res.status(500).json({
      error: "Failed to fetch cameras",
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/hosts/:id/events - Get events from host
router.get("/:id/events", async (req, res) => {
  try {
    const host = await db.select().from(hosts).where(eq(hosts.id, req.params.id));
    if (host.length === 0) {
      return res.status(404).json({ error: "Host not found" });
    }

    const hostData = host[0];
    const eventsUrl = new URL('/api/events', hostData.baseUrl).toString();

    // Add query parameters for filtering
    const url = new URL(eventsUrl);
    if (req.query.limit) url.searchParams.set('limit', req.query.limit as string);
    if (req.query.before) url.searchParams.set('before', req.query.before as string);
    if (req.query.after) url.searchParams.set('after', req.query.after as string);
    if (req.query.camera) url.searchParams.set('camera', req.query.camera as string);
    if (req.query.label) url.searchParams.set('label', req.query.label as string);

    const response = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        ...(hostData.headersJson ? JSON.parse(hostData.headersJson) : {})
      },
    });

    if (!response.ok) {
      return res.status(500).json({ error: "Failed to fetch events from host" });
    }

    const events = await response.json();
    res.json({ data: events });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: "Failed to fetch events" });
  }
});

// GET /api/hosts/:id/recordings - Get recordings from host
router.get("/:id/recordings", async (req, res) => {
  try {
    const host = await db.select().from(hosts).where(eq(hosts.id, req.params.id));
    if (host.length === 0) {
      return res.status(404).json({ error: "Host not found" });
    }

    const hostData = host[0];
    const recordingsUrl = new URL('/api/recordings', hostData.baseUrl).toString();

    const url = new URL(recordingsUrl);
    if (req.query.camera) url.searchParams.set('camera', req.query.camera as string);
    if (req.query.day) url.searchParams.set('day', req.query.day as string);

    const response = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        ...(hostData.headersJson ? JSON.parse(hostData.headersJson) : {})
      },
    });

    if (!response.ok) {
      return res.status(500).json({ error: "Failed to fetch recordings from host" });
    }

    const recordings = await response.json();
    res.json({ data: recordings });
  } catch (error) {
    console.error('Error fetching recordings:', error);
    res.status(500).json({ error: "Failed to fetch recordings" });
  }
});

// GET /api/hosts/:id/cameras/:cameraName/hls - Proxy HLS stream from host
router.get("/:id/cameras/:cameraName/hls", async (req, res) => {
  try {
    const host = await db.select().from(hosts).where(eq(hosts.id, req.params.id));
    if (host.length === 0) {
      return res.status(404).json({ error: "Host not found" });
    }

    const hostData = host[0];
    const hlsUrl = `${hostData.baseUrl}/api/${req.params.cameraName}/hls`;

    console.log(`Proxying HLS request for ${req.params.cameraName} from ${hlsUrl}`);

    // Try to fetch HLS from Frigate
    const response = await fetch(hlsUrl, {
      headers: {
        Accept: 'application/vnd.apple.mpegurl,application/x-mpegURL,*/*',
        ...(hostData.headersJson ? JSON.parse(hostData.headersJson) : {})
      },
    });

    if (!response.ok) {
      console.log(`HLS not available for ${req.params.cameraName}: ${response.status}`);
      // Return specific error that client can handle for fallback
      return res.status(404).json({
        error: "HLS not available",
        message: "Camera supports JPEG snapshots only",
        fallback: "simulated_live"
      });
    }

    console.log(`HLS available for ${req.params.cameraName}, streaming...`);

    // Set appropriate headers for HLS
    res.setHeader('Content-Type', response.headers.get('content-type') || 'application/vnd.apple.mpegurl');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Range, Accept-Encoding, Accept, Authorization');

    // Convert ReadableStream to Node.js stream and pipe
    const reader = response.body?.getReader();
    if (!reader) {
      return res.status(500).json({ error: "Failed to read response stream" });
    }

    const stream = new Readable({
      async read() {
        try {
          const { done, value } = await reader.read();
          if (done) {
            this.push(null);
          } else {
            this.push(Buffer.from(value));
          }
        } catch (error) {
          this.destroy(error as Error);
        }
      }
    });

    stream.pipe(res);
  } catch (error) {
    console.error('Error proxying HLS:', error);
    // Return specific error for client to handle
    res.status(404).json({
      error: "HLS not available",
      message: "Camera supports JPEG snapshots only",
      fallback: "simulated_live"
    });
  }
});

// GET /api/hosts/:id/cameras/:cameraName/hls/:segmentPath(*) - Proxy HLS segments from host
router.get("/:id/cameras/:cameraName/hls/:segmentPath(*)", async (req, res) => {
  try {
    const host = await db.select().from(hosts).where(eq(hosts.id, req.params.id));
    if (host.length === 0) {
      return res.status(404).json({ error: "Host not found" });
    }

    const hostData = host[0];
    const segmentPath = req.params.segmentPath;
    const hlsUrl = `${hostData.baseUrl}/api/${req.params.cameraName}/hls/${segmentPath}`;

    // Proxy the HLS segment request to Frigate
    const response = await fetch(hlsUrl, {
      headers: {
        Accept: '*/*',
        ...(hostData.headersJson ? JSON.parse(hostData.headersJson) : {})
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: "Failed to fetch HLS segment" });
    }

    // Set appropriate headers for HLS segments
    res.setHeader('Content-Type', response.headers.get('content-type') || 'video/MP2T');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('Access-Control-Allow-Origin', '*');

    // Convert ReadableStream to Node.js stream and pipe
    const reader = response.body?.getReader();
    if (!reader) {
      return res.status(500).json({ error: "Failed to read response stream" });
    }

    const stream = new Readable({
      async read() {
        try {
          const { done, value } = await reader.read();
          if (done) {
            this.push(null);
          } else {
            this.push(Buffer.from(value));
          }
        } catch (error) {
          this.destroy(error as Error);
        }
      }
    });

    stream.pipe(res);
  } catch (error) {
    console.error('Error proxying HLS segment:', error);
    res.status(500).json({ error: "Failed to proxy HLS segment" });
  }
});

export default router;