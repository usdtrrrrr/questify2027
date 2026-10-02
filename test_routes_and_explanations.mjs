import http from 'http';

async function testEndpoint(path) {
  return new Promise((resolve) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          path,
          status: res.statusCode,
          contentType: res.headers['content-type'],
          length: data.length
        });
      });
    }).on('error', (err) => {
      resolve({ path, error: err.message });
    });
  });
}

(async () => {
  const routes = [
    '/about',
    '/privacy',
    '/terms',
    '/contact',
    '/sitemap.xml',
    '/robots.txt'
  ];

  console.log('Testing Informational & SEO Routes:');
  for (const r of routes) {
    const res = await testEndpoint(r);
    console.log(JSON.stringify(res));
  }
})();
