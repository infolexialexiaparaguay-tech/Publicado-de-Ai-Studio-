import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.resolve(__dirname, '..', 'migrations');

export interface MigrationResult {
  applied: string[];
  skipped: string[];
  reverted: string[];
}

function listMigrationFiles(direction: 'up' | 'down'): Array<{ version: string; filePath: string }> {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    return [];
  }
  const suffix = `.${direction}.sql`;
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(suffix))
    .sort()
    .map((fileName) => ({
      version: fileName.slice(0, -suffix.length),
      filePath: path.join(MIGRATIONS_DIR, fileName),
    }));
}

export async function runMigrations(
  direction: 'up' | 'down' = 'up',
  databaseUrl?: string
): Promise<MigrationResult> {
  const connStr = (databaseUrl || process.env.DATABASE_URL || '').trim();
  if (!connStr) {
    throw new Error('DATABASE_URL no está configurada para ejecutar migraciones PostgreSQL.');
  }

  const pool = new Pool({
    connectionString: connStr,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });

  const result: MigrationResult = { applied: [], skipped: [], reverted: [] };
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const appliedRows = await client.query<{ version: string }>(
      'SELECT version FROM schema_migrations ORDER BY version ASC'
    );
    const appliedSet = new Set(appliedRows.rows.map((r) => r.version));

    if (direction === 'up') {
      const files = listMigrationFiles('up');
      for (const mig of files) {
        if (appliedSet.has(mig.version)) {
          result.skipped.push(mig.version);
          continue;
        }
        const sql = fs.readFileSync(mig.filePath, 'utf8');
        await client.query('BEGIN');
        try {
          await client.query(sql);
          await client.query(
            'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
            [mig.version]
          );
          await client.query('COMMIT');
          result.applied.push(mig.version);
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        }
      }
    } else {
      const files = listMigrationFiles('down').reverse();
      for (const mig of files) {
        if (!appliedSet.has(mig.version)) {
          result.skipped.push(mig.version);
          continue;
        }
        const sql = fs.readFileSync(mig.filePath, 'utf8');
        await client.query('BEGIN');
        try {
          await client.query(sql);
          await client.query('DELETE FROM schema_migrations WHERE version = $1', [mig.version]);
          await client.query('COMMIT');
          result.reverted.push(mig.version);
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        }
      }
    }
  } finally {
    client.release();
    await pool.end();
  }

  return result;
}

const isCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.basename(process.argv[1]).startsWith('migrate');

if (isCli) {
  const dirArg = process.argv[2] === 'down' ? 'down' : 'up';
  runMigrations(dirArg)
    .then((res) => {
      console.log(JSON.stringify({ ok: true, direction: dirArg, ...res }, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Error ejecutando migraciones SQL:', err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
