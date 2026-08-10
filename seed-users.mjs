import pg from 'pg';
const { Client } = pg;

const url = "postgresql://neondb_owner:npg_dxIZJbWg6k5U@ep-aged-sea-afw2aq20.c-2.us-west-2.aws.neon.tech/neondb?sslmode=require";
const client = new Client({ connectionString: url });

const enc = new TextEncoder();

function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const ITERATIONS = 100000;

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(bits)}`;
}

async function run() {
  await client.connect();

  const users = [
    {
      email: 'kantidiagnosticcenter336@gmail.com',
      password: 'kantikanti',
      name: 'Super Admin',
      role: 'super_admin'
    }
  ];

  for (const u of users) {
    const hash = await hashPassword(u.password);
    try {
      await client.query(
        `INSERT INTO app_users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role`,
        [u.email.toLowerCase(), hash, u.name, u.role]
      );
      console.log(`Created user: ${u.email}`);
    } catch (e) {
      console.error(`Failed to create ${u.email}:`, e);
    }
  }

  await client.end();
  console.log("Users seeded successfully!");
}

run().catch(console.error);
