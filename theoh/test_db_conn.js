const { Client } = require('pg');

const pw = process.env.SUPABASE_DB_PASSWORD;
const ref = process.env.SUPABASE_PROJECT_REF || (process.env.NEXT_PUBLIC_SUPABASE_URL ? process.env.NEXT_PUBLIC_SUPABASE_URL.replace('https://', '').split('.')[0] : '');

if (!pw || !ref) {
  console.error("Missing SUPABASE_DB_PASSWORD or SUPABASE_PROJECT_REF / NEXT_PUBLIC_SUPABASE_URL");
  process.exit(1);
}

async function tryConnect() {
  const client = new Client({
    host: `db.${ref}.supabase.co`,
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: pw,
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log(`Connecting to db.${ref}.supabase.co...`);
    await client.connect();
    console.log(`SUCCESS! Connected successfully.`);
    
    // Let's try creating the table!
    console.log('Creating table user_details...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_details (
          phone VARCHAR(50) PRIMARY KEY,
          customer_name VARCHAR(255) DEFAULT 'User',
          delivery_address TEXT DEFAULT 'Sutton Place Hotel, Suite 1402',
          favorites JSONB DEFAULT '[]'::jsonb,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    console.log('Table user_details created successfully!');
    
    // Insert default user
    await client.query(`
      INSERT INTO user_details (phone, customer_name, delivery_address, favorites)
      VALUES ('9876543210', 'User', 'Sutton Place Hotel, Suite 1402', '[1, 3]')
      ON CONFLICT (phone) DO NOTHING;
    `);
    console.log('Seeded user_details successfully!');

    await client.end();
  } catch (e) {
    console.log(`Connection failed: ${e.message}`);
  }
}

tryConnect();
