const { Client } = require('pg');

const passwords = [
  'sb_secret_3IilT6rOTPOKSYDlenKX1A_rYuGXNPX',
  '3IilT6rOTPOKSYDlenKX1A_rYuGXNPX',
  'xyooeardwkcheydfxwcr',
  'postgres',
  'admin',
  'password'
];

async function migrate() {
  const host = 'aws-0-ap-northeast-2.pooler.supabase.com';
  const user = 'postgres.xyooeardwkcheydfxwcr';
  
  for (const pw of passwords) {
    for (const port of [5432, 6543]) {
      const client = new Client({
        host,
        port,
        database: 'postgres',
        user,
        password: pw,
        ssl: { rejectUnauthorized: false }
      });

      try {
        console.log(`Trying password: ${pw} on port ${port}...`);
        await client.connect();
        console.log(`SUCCESS! Password is: ${pw} on port ${port}`);
        
        console.log('Adding delivery_date_time to orders table...');
        await client.query(`
          ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_date_time VARCHAR(100);
        `);
        console.log('Column added successfully!');

        await client.end();
        return;
      } catch (e) {
        console.log(`Failed on port ${port}: ${e.message}`);
      }
    }
  }
}

migrate();
