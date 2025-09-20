import { sql } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";
import { z } from "zod";

// Users table - simplified for authentication
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  isAdmin: integer("is_admin", { mode: "boolean" }).default(false).notNull(),
  isActive: integer("is_active", { mode: "boolean" }).default(true).notNull(),
  lastLogin: text("last_login"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Sessions table for authentication
export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionId: text("session_id").notNull().unique(),
  expiresAt: text("expires_at").notNull(),
  createdAt: text("created_at").notNull(),
});

// Hosts table
export const hosts = sqliteTable("hosts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  baseUrl: text("base_url").notNull(),
  headersJson: text("headers_json"), // JSON string for headers
  enabled: integer("enabled", { mode: "boolean" }).default(true).notNull(),
  createdAt: text("created_at").notNull(),
});

// Views table
export const views = sqliteTable("views", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  description: text("description"),
  isPublic: integer("is_public", { mode: "boolean" }).default(false).notNull(),
  tags: text("tags"), // JSON array as string
  layoutJson: text("layout_json").notNull(), // JSON string for layout
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Shares table
export const shares = sqliteTable("shares", {
  id: text("id").primaryKey(),
  viewId: text("view_id").notNull().references(() => views.id, { onDelete: "cascade" }),
  granteeType: text("grantee_type").notNull(), // user|email|role
  grantee: text("grantee").notNull(),
  perm: text("perm").notNull(), // view|edit|admin
  expiresAt: text("expires_at"),
  createdAt: text("created_at").notNull(),
});

// Define relations
export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const hostsRelations = relations(hosts, ({ many }) => ({
  // Add relations if needed
}));

export const viewsRelations = relations(views, ({ one, many }) => ({
  owner: one(users, {
    fields: [views.ownerId],
    references: [users.id],
  }),
  shares: many(shares),
}));

export const sharesRelations = relations(shares, ({ one }) => ({
  view: one(views, {
    fields: [shares.viewId],
    references: [views.id],
  }),
}));

// Zod schemas for validation
// Public user schemas (excludes admin fields)
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  password: z.string().min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Admin user schemas (includes admin fields)
export const adminInsertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  password: z.string().min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const updateUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
}).partial();

export const adminUpdateUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const insertHostSchema = createInsertSchema(hosts).omit({
  id: true,
  createdAt: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  baseUrl: z.string().url("Must be a valid URL"),
  headers: z.record(z.string()).optional(),
});

export const updateHostSchema = insertHostSchema.partial();

export const insertViewSchema = createInsertSchema(views).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  layout: z.object({
    grid: z.object({ cols: z.number(), rowHeight: z.number() }),
    tiles: z.array(z.object({
      id: z.string(),
      kind: z.enum(['live_hls', 'live_jpeg', 'event_hls', 'stat', 'mosaic']),
      source: z.object({ hostId: z.string(), camera: z.string(), eventId: z.string().optional() }),
      x: z.number(), y: z.number(), w: z.number(), h: z.number(),
      opts: z.object({ lowLatency: z.boolean().optional(), osd: z.boolean().optional(), fit: z.enum(['cover', 'contain']).optional() }).optional(),
    })),
  }),
  tags: z.array(z.string()).optional(),
});

export const updateViewSchema = insertViewSchema.partial();

export const insertShareSchema = createInsertSchema(shares).omit({
  id: true,
  createdAt: true,
}).extend({
  granteeType: z.enum(['user', 'email', 'role']),
  perm: z.enum(['view', 'edit', 'admin']),
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

// Session schema
export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type AdminInsertUser = z.infer<typeof adminInsertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
export type AdminUpdateUser = z.infer<typeof adminUpdateUserSchema>;
export type ChangePassword = z.infer<typeof changePasswordSchema>;

export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;

export type Host = typeof hosts.$inferSelect;
export type InsertHost = z.infer<typeof insertHostSchema>;
export type UpdateHost = z.infer<typeof updateHostSchema>;

export type View = typeof views.$inferSelect;
export type InsertView = z.infer<typeof insertViewSchema>;
export type UpdateView = z.infer<typeof updateViewSchema>;

export type Share = typeof shares.$inferSelect;
export type InsertShare = z.infer<typeof insertShareSchema>;

export type Login = z.infer<typeof loginSchema>;
