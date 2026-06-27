const https = require('https');

https.get('https://ip-ranges.amazonaws.com/ip-ranges.json', (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    const data = JSON.parse(body);
    const target = '2406:da12:1f1:f802:131e:be57:a579:a352';
    // Let's find which prefix matches. For simplicity, we can do substring matching since it is hierarchical, or standard subnet check.
    // Or we can just log all prefixes that start with '2406:da12'
    const matches = data.ipv6_prefixes.filter(p => p.ipv6_prefix.startsWith('2406:da12'));
    console.log('Matching IPv6 prefixes:');
    matches.forEach(m => console.log(m));
  });
});
