import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from "@shared/schema";

// Create DB directory if it doesn't exist
import { mkdirSync } from 'fs';
import { dirname } from 'path';

const dbPath = './DB/exavms.db';
const dbDir = dirname(dbPath);

try {
  mkdirSync(dbDir, { recursive: true });
} catch (error) {
  // Directory might already exist
}

const sqlite = new Database(dbPath);
export const db = drizzle({ client: sqlite, schema });
