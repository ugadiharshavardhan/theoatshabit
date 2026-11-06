const dns = require('dns');

const ref = process.env.SUPABASE_PROJECT_REF || (process.env.NEXT_PUBLIC_SUPABASE_URL ? process.env.NEXT_PUBLIC_SUPABASE_URL.replace('https://', '').split('.')[0] : '');
if (!ref) {
  console.error("Missing SUPABASE_PROJECT_REF or NEXT_PUBLIC_SUPABASE_URL");
  process.exit(1);
}

const hostname = `${ref}.supabase.co`;

dns.resolve4(hostname, (err, addrs) => {
  if (err) {
    console.error(err);
  } else {
    console.log(`IPv4 addresses for ${hostname}:`, addrs);
    // Let's do reverse lookups
    for (const addr of addrs) {
      dns.reverse(addr, (err, hostnames) => {
        console.log(`Reverse lookup for ${addr}:`, hostnames || err.message);
      });
    }
  }
});
