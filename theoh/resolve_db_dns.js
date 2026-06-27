const dns = require('dns');

dns.resolve6('db.xyooeardwkcheydfxwcr.supabase.co', (err, addrs) => {
  if (err) {
    console.error('AAAA resolution failed:', err.message);
  } else {
    console.log('AAAA addresses:', addrs);
  }
});
