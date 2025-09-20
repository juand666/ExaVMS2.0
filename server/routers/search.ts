import { Router } from "express";
import { db } from "../db";
import { hosts } from "@shared/schema";
import { eq } from "drizzle-orm";

const router = Router();

// GET /api/search/events - Fan-out search to all enabled hosts
router.get("/events", async (req, res) => {
  try {
    const queryString = req.url.split('?')[1] || '';
    const enabledHosts = await db.select().from(hosts).where(eq(hosts.enabled, true));

    const fetchFromHost = async (host: typeof enabledHosts[0]) => {
      const url = `${host.baseUrl}/api/events/search?${queryString}`;
      const headers: Record<string, string> = { Accept: 'application/json' };

      if (host.headersJson) {
        const hostHeaders = JSON.parse(host.headersJson);
        Object.assign(headers, hostHeaders);
      }

      try {
        const response = await fetch(url, { headers });
        if (!response.ok) return [];
        const events = await response.json();
        return events.map((event: any) => ({
          ...event,
          _hostId: host.id,
          _hostName: host.name,
        }));
      } catch (error) {
        console.error(`Failed to fetch from ${host.name}:`, error);
        return [];
      }
    };

    const results = await Promise.allSettled(enabledHosts.map(fetchFromHost));
    const mergedEvents = results
      .filter(result => result.status === 'fulfilled')
      .flatMap(result => (result as PromiseFulfilledResult<any[]>).value)
      .sort((a, b) => (b.start_time || 0) - (a.start_time || 0));

    res.json({ data: mergedEvents });
  } catch (error) {
    res.status(500).json({ error: "Failed to search events" });
  }
});

export default router;