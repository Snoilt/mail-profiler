import { resolve } from 'node:path'
import process from 'node:process'
import { migrate } from 'drizzle-orm/bun-sqlite/migrator'

export default defineNitroPlugin(() => {
  const migrationsFolder = process.env.MIGRATIONS_PATH ?? resolve('server/db/migrations')
  migrate(db, { migrationsFolder })
})
