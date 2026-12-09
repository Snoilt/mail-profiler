import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { Database } from 'bun:sqlite'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import * as schema from '../db/schema'

export { and, asc, count, desc, eq, ne } from 'drizzle-orm'
export { schema }

function open(): Database {
  mkdirSync(dirname(config.databasePath), { recursive: true })
  const sqlite = new Database(config.databasePath, { create: true })
  // Wait for a lock instead of failing right away.
  sqlite.exec('PRAGMA busy_timeout = 5000;')
  sqlite.exec('PRAGMA journal_mode = WAL;')
  sqlite.exec('PRAGMA foreign_keys = ON;')
  return sqlite
}

// The dev server reloads server code without restarting the process; reuse
// one connection instead of opening a new one (and locking the file) each time.
const globalStore = globalThis as unknown as { __mailProfilerDb?: Database }
const sqlite = globalStore.__mailProfilerDb ??= open()

export const db = drizzle(sqlite, { schema })
