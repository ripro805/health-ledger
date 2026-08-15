import { neon } from "@neondatabase/serverless";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("Missing DATABASE_URL. Set it and re-run the script.");
    process.exit(1);
  }

  const sql = neon(url);
  // Phones to delete (from your screenshots)
  const phones = ['4774','45556354','5646586'];

  try {
    console.log('Looking up patients to delete for phones:', phones.join(', '));
    const found = await sql.query(`SELECT id, patient_name, phone FROM public.patients WHERE phone = ANY($1::text[])`, [phones]);
    if (!found || found.length === 0) {
      console.log('No patients found for those phone numbers. Nothing to delete.');
      process.exit(0);
    }
    console.table(found.map(r => ({ id: r.id, patient_name: r.patient_name, phone: r.phone })));

    // Confirmed by user in chat; proceed with deletion
    const del = await sql.query(`DELETE FROM public.patients WHERE phone = ANY($1::text[]) RETURNING id, patient_name, phone`, [phones]);
    console.log(`Deleted ${del.length} patient(s):`);
    console.table(del.map(r => ({ id: r.id, patient_name: r.patient_name, phone: r.phone })));
    console.log('Note: receipts/payments linked to these patients will be removed by cascade (per DB schema).');
  } catch (e) {
    console.error('Error while deleting patients:', e);
    process.exit(1);
  }
}

main();
