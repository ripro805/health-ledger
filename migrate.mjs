import fs from 'fs';
import path from 'path';
import pg from 'pg';
const { Client } = pg;

const url = "postgresql://neondb_owner:npg_dxIZJbWg6k5U@ep-aged-sea-afw2aq20.c-2.us-west-2.aws.neon.tech/neondb?sslmode=require";
const client = new Client({ connectionString: url });

async function run() {
  await client.connect();
  console.log("Resetting public schema...");
  await client.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  
  const dir = path.join(process.cwd(), 'supabase', 'migrations');
  const files = fs.readdirSync(dir).sort();
  for (const file of files) {
    if (file.endsWith('.sql')) {
      console.log(`Running migration: ${file}`);
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      try {
        await client.query(content);
        console.log(`Success: ${file}`);
      } catch (err) {
        console.error(`Error in ${file}:`, err);
        await client.end();
        process.exit(1);
      }
    }
  }
  await client.end();
  console.log("All migrations applied successfully!");
}

run().catch(console.error);
