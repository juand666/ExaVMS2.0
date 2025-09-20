import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import hostsRouter from "./routers/hosts";
import viewsRouter from "./routers/views";
import authRouter from "./routers/auth";
import rtspProxyRouter from "./routers/rtsp-proxy";

export async function registerRoutes(app: Express): Promise<Server> {
  // put application routes here
  // prefix all routes with /api

  // Health check endpoint (no auth required)
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // use storage to perform CRUD operations on the storage interface
  // e.g. storage.insertUser(user) or storage.getUserByUsername(username)

  app.use("/api/auth", authRouter);
  app.use("/api/hosts", hostsRouter);
  app.use("/api/views", viewsRouter);
  app.use("/api", rtspProxyRouter); // RTSP proxy routes

  const httpServer = createServer(app);

  return httpServer;
}
