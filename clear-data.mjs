import pg from 'pg';
const { Client } = pg;

const url = "postgresql://neondb_owner:npg_dxIZJbWg6k5U@ep-aged-sea-afw2aq20.c-2.us-west-2.aws.neon.tech/neondb?sslmode=require";
const client = new Client({ connectionString: url });

async function run() {
  await client.connect();

  console.log("Clearing all test data...");

  // Delete in correct order to respect FK constraints
  await client.query("DELETE FROM public.payments");
  console.log("✓ Payments cleared");

  await client.query("DELETE FROM public.receipt_items");
  console.log("✓ Receipt items cleared");

  await client.query("DELETE FROM public.receipts");
  console.log("✓ Receipts cleared");

  await client.query("DELETE FROM public.patients");
  console.log("✓ Patients cleared");

  await client.query("DELETE FROM public.doctors");
  console.log("✓ Doctors cleared");

  console.log("\nAll test data removed successfully!");
  await client.end();
}

run().catch(err => {
  console.error("Error:", err.message);
  process.exit(1);
});
