import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";
import { z } from "zod";

// Users table (extended from existing)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  email: text("email").notNull().unique(), 
  firstName: text("first_name"),
  lastName: text("last_name"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Groups table
export const groups = pgTable("groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// User-Group junction table (many-to-many)
export const userGroups = pgTable("user_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  groupId: varchar("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Group-Camera permissions table
export const groupCameraPermissions = pgTable("group_camera_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
  hostId: text("host_id").notNull(), // Reference to Frigate server
  cameraId: text("camera_id").notNull(), // Camera identifier within the host
  canView: boolean("can_view").default(true).notNull(),
  canControl: boolean("can_control").default(false).notNull(), // PTZ controls, etc.
  canRecord: boolean("can_record").default(false).notNull(),
  canExport: boolean("can_export").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// User sessions table for auth management
export const userSessions = pgTable("user_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull().unique(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Define relations
export const usersRelations = relations(users, ({ many }) => ({
  userGroups: many(userGroups),
  sessions: many(userSessions),
}));

export const groupsRelations = relations(groups, ({ many }) => ({
  userGroups: many(userGroups),
  cameraPermissions: many(groupCameraPermissions),
}));

export const userGroupsRelations = relations(userGroups, ({ one }) => ({
  user: one(users, {
    fields: [userGroups.userId],
    references: [users.id],
  }),
  group: one(groups, {
    fields: [userGroups.groupId],
    references: [groups.id],
  }),
}));

export const groupCameraPermissionsRelations = relations(groupCameraPermissions, ({ one }) => ({
  group: one(groups, {
    fields: [groupCameraPermissions.groupId],
    references: [groups.id],
  }),
}));

export const userSessionsRelations = relations(userSessions, ({ one }) => ({
  user: one(users, {
    fields: [userSessions.userId],
    references: [users.id],
  }),
}));

// Zod schemas for validation
// Public user schemas (excludes admin fields)
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  passwordHash: true,
  isAdmin: true,
  isActive: true,
  lastLogin: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  password: z.string().min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string(),
  email: z.string().email("Please enter a valid email address"),
  username: z.string().min(3, "Username must be at least 3 characters")
    .max(50, "Username must be less than 50 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Admin user schemas (includes admin fields)
export const adminInsertUserSchema = createInsertSchema(users).omit({
  id: true,
  passwordHash: true,
  lastLogin: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  password: z.string().min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string(),
  email: z.string().email("Please enter a valid email address"),
  username: z.string().min(3, "Username must be at least 3 characters")
    .max(50, "Username must be less than 50 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const updateUserSchema = createInsertSchema(users).omit({
  id: true,
  passwordHash: true,
  isAdmin: true,
  isActive: true,
  lastLogin: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  email: z.string().email("Please enter a valid email address").optional(),
  username: z.string().min(3, "Username must be at least 3 characters")
    .max(50, "Username must be less than 50 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens")
    .optional(),
}).partial();

export const adminUpdateUserSchema = createInsertSchema(users).omit({
  id: true,
  passwordHash: true,
  lastLogin: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  email: z.string().email("Please enter a valid email address").optional(),
  username: z.string().min(3, "Username must be at least 3 characters")
    .max(50, "Username must be less than 50 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens")
    .optional(),
}).partial();

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const insertGroupSchema = createInsertSchema(groups).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Group name is required")
    .max(100, "Group name must be less than 100 characters")
    .regex(/^[a-zA-Z0-9\s_-]+$/, "Group name can only contain letters, numbers, spaces, underscores, and hyphens"),
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
});

export const updateGroupSchema = insertGroupSchema.partial();

export const insertUserGroupSchema = createInsertSchema(userGroups).omit({
  id: true,
  createdAt: true,
});

export const insertGroupCameraPermissionSchema = createInsertSchema(groupCameraPermissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  hostId: z.string().min(1, "Host ID is required"),
  cameraId: z.string().min(1, "Camera ID is required"),
});

export const updateGroupCameraPermissionSchema = insertGroupCameraPermissionSchema.partial();

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type AdminInsertUser = z.infer<typeof adminInsertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
export type AdminUpdateUser = z.infer<typeof adminUpdateUserSchema>;
export type ChangePassword = z.infer<typeof changePasswordSchema>;

export type Group = typeof groups.$inferSelect;
export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type UpdateGroup = z.infer<typeof updateGroupSchema>;

export type UserGroup = typeof userGroups.$inferSelect;
export type InsertUserGroup = z.infer<typeof insertUserGroupSchema>;

export type GroupCameraPermission = typeof groupCameraPermissions.$inferSelect;
export type InsertGroupCameraPermission = z.infer<typeof insertGroupCameraPermissionSchema>;
export type UpdateGroupCameraPermission = z.infer<typeof updateGroupCameraPermissionSchema>;

export type UserSession = typeof userSessions.$inferSelect;
export type Login = z.infer<typeof loginSchema>;

// Helper types for API responses
export type UserWithGroups = User & {
  userGroups: (UserGroup & {
    group: Group;
  })[];
};

export type GroupWithPermissions = Group & {
  cameraPermissions: GroupCameraPermission[];
};

export type GroupWithUsers = Group & {
  userGroups: (UserGroup & {
    user: Pick<User, 'id' | 'username' | 'email' | 'firstName' | 'lastName'>;
  })[];
};

// Database constraints and indexes
// Note: Unique constraints will be enforced at the application level for now
// due to Drizzle ORM limitations with composite unique constraints.
