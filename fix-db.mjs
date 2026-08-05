import pg from 'pg';
const { Client } = pg;

const url = "postgresql://neondb_owner:npg_dxIZJbWg6k5U@ep-aged-sea-afw2aq20.c-2.us-west-2.aws.neon.tech/neondb?sslmode=require";
const client = new Client({ connectionString: url });

async function run() {
  await client.connect();
  const sql = `
  CREATE TABLE IF NOT EXISTS public.app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role app_role NOT NULL DEFAULT 'receptionist',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  `;
  await client.query(sql);
  await client.end();
  console.log("app_users table created successfully!");
}

run().catch(console.error);
