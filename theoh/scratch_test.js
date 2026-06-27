const { Client } = require('pg');

const passwords = [
  'sb_secret_3IilT6rOTPOKSYDlenKX1A_rYuGXNPX',
  'sb_publishable_bcWuWvGyBOfjLiN0lqq_8Q_xXVxqf3v',
  'your_razorpay_secret',
  'postgres',
  'admin',
  'password',
  'xyooeardwkcheydfxwcr'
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
      await client.end();
      return;
    } catch (e) {
      console.log(`Failed for ${pw}: ${e.message}`);
    }
  }
}

tryConnect();
