import pg from 'pg';
const { Client } = pg;

const url = "postgresql://neondb_owner:npg_dxIZJbWg6k5U@ep-aged-sea-afw2aq20.c-2.us-west-2.aws.neon.tech/neondb?sslmode=require";
const client = new Client({ connectionString: url });

const PATIENT_NAME = "Soumik";

async function run() {
  await client.connect();

  // Find the patient
  const { rows: patients } = await client.query(
    "SELECT id, patient_name FROM public.patients WHERE patient_name ILIKE $1",
    [PATIENT_NAME]
  );

  if (patients.length === 0) {
    console.log(`No patient found with name: ${PATIENT_NAME}`);
    await client.end();
    return;
  }

  console.log(`Found patient(s):`);
  patients.forEach(p => console.log(`  id=${p.id}, name=${p.patient_name}`));

  for (const patient of patients) {
    const patientId = patient.id;

    // Get all receipts for this patient
    const { rows: receipts } = await client.query(
      "SELECT id FROM public.receipts WHERE patient_id = $1",
      [patientId]
    );
    const receiptIds = receipts.map(r => r.id);

    if (receiptIds.length > 0) {
      // Delete payments linked to these receipts
      await client.query(
        "DELETE FROM public.payments WHERE receipt_id = ANY($1::uuid[])",
        [receiptIds]
      );
      console.log(`✓ Deleted payments for patient ${patient.patient_name}`);

      // Delete receipt items
      await client.query(
        "DELETE FROM public.receipt_items WHERE receipt_id = ANY($1::uuid[])",
        [receiptIds]
      );
      console.log(`✓ Deleted receipt items for patient ${patient.patient_name}`);

      // Delete receipts
      await client.query(
        "DELETE FROM public.receipts WHERE patient_id = $1",
        [patientId]
      );
      console.log(`✓ Deleted receipts for patient ${patient.patient_name}`);
    }

    // Delete the patient
    await client.query(
      "DELETE FROM public.patients WHERE id = $1",
      [patientId]
    );
    console.log(`✓ Deleted patient: ${patient.patient_name} (id=${patientId})`);
  }

  console.log("\nDone!");
  await client.end();
}

run().catch(err => {
  console.error("Error:", err.message);
  process.exit(1);
});
