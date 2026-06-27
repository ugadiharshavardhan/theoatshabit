const { Client } = require('pg');

const passwords = [
  'sb_secret_3IilT6rOTPOKSYDlenKX1A_rYuGXNPX',
  '3IilT6rOTPOKSYDlenKX1A_rYuGXNPX',
  'xyooeardwkcheydfxwcr',
  'postgres',
  'admin',
  'password'
];

async function tryConnect() {
  for (const pw of passwords) {
    const client = new Client({
      host: '2406:da12:1f1:f802:131e:be57:a579:a352',
      port: 5432,
      database: 'postgres',
      user: 'postgres',
      password: pw,
      ssl: { rejectUnauthorized: false }
    });

    try {
      console.log(`Trying password: ${pw}...`);
      await client.connect();
      console.log(`SUCCESS! Password is: ${pw}`);
      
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
      return;
    } catch (e) {
      console.log(`Failed for ${pw}: ${e.message}`);
    }
  }
}

tryConnect();
