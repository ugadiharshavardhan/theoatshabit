const dns = require('dns');

dns.reverse('2406:da12:1f1:f802:131e:be57:a579:a352', (err, hostnames) => {
  if (err) {
    console.error('Error:', err.message);
  } else {
    console.log('Hostnames:', hostnames);
  }
});
