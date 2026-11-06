const dns = require('dns');

const ref = process.env.SUPABASE_PROJECT_REF || (process.env.NEXT_PUBLIC_SUPABASE_URL ? process.env.NEXT_PUBLIC_SUPABASE_URL.replace('https://', '').split('.')[0] : '');
if (!ref) {
  console.error("Missing SUPABASE_PROJECT_REF or NEXT_PUBLIC_SUPABASE_URL");
  process.exit(1);
}

const hostname = `db.${ref}.supabase.co`;

dns.resolve6(hostname, (err, addrs) => {
  if (err) {
    console.error(`AAAA resolution failed for ${hostname}:`, err.message);
  } else {
    console.log(`AAAA addresses for ${hostname}:`, addrs);
  }
});
