const dns = require('dns');

dns.resolve4('xyooeardwkcheydfxwcr.supabase.co', (err, addrs) => {
  if (err) {
    console.error(err);
  } else {
    console.log('IPv4 addresses:', addrs);
    // Let's do reverse lookups
    for (const addr of addrs) {
      dns.reverse(addr, (err, hostnames) => {
        console.log(`Reverse lookup for ${addr}:`, hostnames || err.message);
      });
    }
  }
});
