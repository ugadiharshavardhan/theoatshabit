require('dotenv').config({ path: '.env.local' });

async function inspect() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apiKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/`, {
      headers: {
        'apikey': apiKey,
        'Authorization': `Bearer ${apiKey}`
      }
    });
    const schema = await res.json();
    console.log('Exposed Tables/Views:', Object.keys(schema.definitions || {}));
    console.log('Exposed Paths/RPCs:', Object.keys(schema.paths || {}).filter(p => p.startsWith('/rpc/')));
  } catch (err) {
    console.error('Error fetching schema:', err);
  }
}

inspect();
