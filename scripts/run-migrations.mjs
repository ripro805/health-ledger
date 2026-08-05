#!/usr/bin/env node
import fs from 'fs/promises';
import path from 'path';
import pg from 'pg';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase', 'migrations');
const DATABASE_URL = process.env.DATABASE_URL || process.env.PG_CONNECTION;

if (!DATABASE_URL) {
  console.error('Missing DATABASE_URL or PG_CONNECTION environment variable.');
  process.exit(1);
}

async function run() {
  const files = await fs.readdir(MIGRATIONS_DIR);
  const sqlFiles = files.filter((f) => f.endsWith('.sql')).sort();
  if (!sqlFiles.length) {
    console.log('No migration files found.');
    return;
  }

  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    for (const file of sqlFiles) {
      const p = path.join(MIGRATIONS_DIR, file);
      console.log('Applying', file);
      const sql = await fs.readFile(p, 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('COMMIT');
        console.log('Applied', file);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('Failed applying', file, err.message || err);
        throw err;
      }
    }
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
