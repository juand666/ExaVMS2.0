import { Router } from "express";
import { db } from "../db";
import { views, shares } from "@shared/schema";
import { eq } from "drizzle-orm";
import { insertViewSchema, updateViewSchema, insertShareSchema } from "@shared/schema";
import { requireAuth } from "../middleware";

const router = Router();

// Apply authentication middleware to all routes
router.use(requireAuth);

// GET /api/views - List views
router.get("/", async (req, res) => {
  try {
    const allViews = await db.select().from(views);
    res.json({ data: allViews });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch views" });
  }
});

// POST /api/views - Create new view
router.post("/", async (req, res) => {
  try {
    const { name, layout, tags, description, isPublic } = insertViewSchema.parse(req.body);
    const newView = await db.insert(views).values({
      id: crypto.randomUUID(),
      name,
      ownerId: (req.user as any).id, // Get owner from authenticated user
      description,
      isPublic: isPublic || false,
      tags: tags ? JSON.stringify(tags) : null,
      layoutJson: JSON.stringify(layout),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }).returning();

    res.status(201).json({ data: newView[0] });
  } catch (error) {
    if (error instanceof Error && 'name' in error && error.name === 'ZodError') {
      res.status(400).json({ error: (error as any).errors });
    } else {
      res.status(500).json({ error: "Failed to create view" });
    }
  }
});

// GET /api/views/:id - Get view by id
router.get("/:id", async (req, res) => {
  try {
    const view = await db.select().from(views).where(eq(views.id, req.params.id));
    if (view.length === 0) {
      return res.status(404).json({ error: "View not found" });
    }
    const v = view[0];
    res.json({
      data: {
        ...v,
        layout: JSON.parse(v.layoutJson),
        tags: v.tags ? JSON.parse(v.tags) : [],
      }
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch view" });
  }
});

// PATCH /api/views/:id - Update view
router.patch("/:id", async (req, res) => {
  try {
    const updates = updateViewSchema.parse(req.body);
    const updateData: any = {};
    if (updates.name) updateData.name = updates.name;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.isPublic !== undefined) updateData.isPublic = updates.isPublic;
    if (updates.tags) updateData.tags = JSON.stringify(updates.tags);
    if (updates.layout) updateData.layoutJson = JSON.stringify(updates.layout);
    updateData.updatedAt = new Date();

    const updatedView = await db.update(views)
      .set(updateData)
      .where(eq(views.id, req.params.id))
      .returning();

    if (updatedView.length === 0) {
      return res.status(404).json({ error: "View not found" });
    }
    const v = updatedView[0];
    res.json({
      data: {
        ...v,
        layout: JSON.parse(v.layoutJson),
        tags: v.tags ? JSON.parse(v.tags) : [],
      }
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      res.status(400).json({ error: (error as any).errors });
    } else {
      res.status(500).json({ error: "Failed to update view" });
    }
  }
});

// DELETE /api/views/:id - Delete view
router.delete("/:id", async (req, res) => {
  try {
    const deletedView = await db.delete(views).where(eq(views.id, req.params.id)).returning();
    if (deletedView.length === 0) {
      return res.status(404).json({ error: "View not found" });
    }
    res.json({ data: deletedView[0] });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete view" });
  }
});

// POST /api/views/:id/share - Share view
router.post("/:id/share", async (req, res) => {
  try {
    const shareData = insertShareSchema.parse(req.body);
    const { granteeType, grantee, perm, expiresAt } = shareData;
    const newShare = await db.insert(shares).values({
      id: crypto.randomUUID(),
      viewId: req.params.id,
      granteeType,
      grantee,
      perm,
      expiresAt,
      createdAt: new Date().toISOString(),
    }).returning();

    res.status(201).json({ data: newShare[0] });
  } catch (error) {
    if (error instanceof Error && 'name' in error && error.name === 'ZodError') {
      res.status(400).json({ error: (error as any).errors });
    } else {
      res.status(500).json({ error: "Failed to share view" });
    }
  }
});

export default router;