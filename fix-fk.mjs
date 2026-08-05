import pg from 'pg';
const { Client } = pg;

const url = "postgresql://neondb_owner:npg_dxIZJbWg6k5U@ep-aged-sea-afw2aq20.c-2.us-west-2.aws.neon.tech/neondb?sslmode=require";
const client = new Client({ connectionString: url });

async function run() {
  await client.connect();

  // Find ALL foreign key constraints that reference the old 'users' table (Supabase auth.users)
  const res = await client.query(`
    SELECT 
      tc.table_name,
      tc.constraint_name,
      kcu.column_name,
      ccu.table_name AS foreign_table_name
    FROM information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY' 
      AND ccu.table_name = 'users'
    ORDER BY tc.table_name
  `);
  
  console.log(`Found ${res.rows.length} FK constraints referencing 'users' table:`);
  
  for (const row of res.rows) {
    console.log(`  ${row.table_name}.${row.column_name} -> ${row.foreign_table_name} [${row.constraint_name}]`);
  }

  console.log("\nDropping all these constraints...");
  
  for (const row of res.rows) {
    await client.query(`ALTER TABLE public."${row.table_name}" DROP CONSTRAINT IF EXISTS "${row.constraint_name}"`);
    console.log(`  ✓ Dropped: ${row.constraint_name}`);
  }

  console.log("\nAll done! All stale FK constraints removed.");
  await client.end();
}

run().catch(err => {
  console.error("Error:", err.message);
  process.exit(1);
});
