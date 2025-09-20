import { db } from './db';
import { users, hosts } from '@shared/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import Database from 'better-sqlite3';

// Function to create tables if they don't exist
export async function createTables() {
  const sqlite = new Database('./DB/exavms.db');

  // Create users table
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_admin INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      last_login TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // Create sessions table
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      session_id TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Create hosts table
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS hosts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      base_url TEXT NOT NULL,
      headers_json TEXT,
      enabled INTEGER DEFAULT 1,
      created_at TEXT NOT NULL
    )
  `);

  // Create views table
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS views (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      description TEXT,
      is_public INTEGER DEFAULT 0,
      tags TEXT,
      layout_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Create shares table
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS shares (
      id TEXT PRIMARY KEY,
      view_id TEXT NOT NULL,
      grantee_type TEXT NOT NULL,
      grantee TEXT NOT NULL,
      perm TEXT NOT NULL,
      expires_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (view_id) REFERENCES views(id) ON DELETE CASCADE
    )
  `);

  sqlite.close();
}

export async function initializeDatabase() {
  try {
    // Check if admin user exists
    const adminUser = await db.select().from(users).where(eq(users.username, 'admin')).limit(1);

    if (adminUser.length === 0) {
      // Create default admin user
      const adminPasswordHash = await bcrypt.hash('admin123', 10);
      await db.insert(users).values({
        id: 'admin-user',
        username: 'admin',
        passwordHash: adminPasswordHash,
        isAdmin: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      console.log('Created default admin user');
    }

    // Check if regular user exists
    const regularUser = await db.select().from(users).where(eq(users.username, 'usuario')).limit(1);

    if (regularUser.length === 0) {
      // Create default regular user
      const userPasswordHash = await bcrypt.hash('usuario123', 10);
      await db.insert(users).values({
        id: 'regular-user',
        username: 'usuario',
        passwordHash: userPasswordHash,
        isAdmin: false,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      console.log('Created default regular user');
    }

    // Check if default server exists
    const defaultServer = await db.select().from(hosts).where(eq(hosts.name, 'server-test')).limit(1);

    if (defaultServer.length === 0) {
      // Create default test server - Update this URL to match your Frigate server
      await db.insert(hosts).values({
        id: 'default-server',
        name: 'Frigate Server',
        baseUrl: 'http://10.1.1.252:5000', // Update this to your Frigate server URL
        headersJson: null,
        enabled: true,
        createdAt: new Date().toISOString(),
      });
      console.log('Created default Frigate server');
    }

  } catch (error) {
    console.error('Error initializing database:', error);
  }
}