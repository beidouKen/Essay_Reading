import Database from 'better-sqlite3'
import { readdirSync, readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'

function getMigrationsDir(): string {
  const fromApp = join(app.getAppPath(), 'app', 'main', 'db', 'migrations')
  if (existsSync(fromApp)) return fromApp
  return join(__dirname, 'migrations')
}

export function getDbPath(): string {
  return join(app.getPath('userData'), 'app.db')
}

let db: ReturnType<typeof Database> | null = null

export function getDb(): Database.Database {
  if (!db) {
    const path = getDbPath()
    db = new Database(path)
    runMigrations(db)
  }
  return db
}

function runMigrations(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );
  `)
  const migrationsDir = getMigrationsDir()
  const applied = new Set(
    database.prepare('SELECT name FROM schema_migrations').all().map((r: { name: string }) => r.name)
  )
  const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
  for (const file of files) {
    const name = file
    if (applied.has(name)) continue
    const sql = readFileSync(join(migrationsDir, file), 'utf-8')
    database.exec(sql)
    database.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(name, Date.now())
  }
}

export function closeDb(): void {
  if (db) {
    db.close()
    db = null
  }
}
