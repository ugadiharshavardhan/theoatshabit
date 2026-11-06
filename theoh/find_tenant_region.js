const { Client } = require('pg');

const regions = [
  'ap-northeast-2',
  'ap-south-1',
  'us-east-1',
  'us-east-2',
  'us-west-1',
  'us-west-2',
  'ap-southeast-1',
  'ap-southeast-2',
  'ap-northeast-1',
  'eu-west-1',
  'eu-west-2',
  'eu-west-3',
  'eu-central-1',
  'sa-east-1',
  'ca-central-1'
];

async function findTenantRegion() {
  const ref = process.env.SUPABASE_PROJECT_REF || (process.env.NEXT_PUBLIC_SUPABASE_URL ? process.env.NEXT_PUBLIC_SUPABASE_URL.replace('https://', '').split('.')[0] : '');
  if (!ref) {
    console.error('Missing SUPABASE_PROJECT_REF or NEXT_PUBLIC_SUPABASE_URL');
    process.exit(1);
  }
  const user = `postgres.${ref}`;
  const pw = 'probe_dummy_pw'; // We just want to check if the tenant is found (which will give password authentication failed instead of tenant not found)
  
  for (const region of regions) {
    const host = `aws-0-${region}.pooler.supabase.com`;
    const client = new Client({
      host,
      port: 6543,
      database: 'postgres',
      user,
      password: pw,
      ssl: { rejectUnauthorized: false }
    });

    try {
      console.log(`Checking region ${region}...`);
      await client.connect();
    } catch (e) {
      console.log(`Region ${region}: ${e.message}`);
      if (e.message.includes('password authentication failed') || e.message.includes('Password authentication failed')) {
        console.log(`FOUND! Tenant exists in region: ${region}`);
        client.end();
        break;
      }
    }
  }
}

findTenantRegion();
