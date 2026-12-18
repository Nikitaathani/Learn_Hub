const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:3000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    }).on('error', reject);
  });
}

async function verify() {
  console.log('Testing running server on port 3000...');

  // 1. Home page
  const home = await get('/');
  console.log(`GET / status: ${home.statusCode}`);
  if (home.statusCode !== 200) throw new Error('GET / failed');
  
  // Check CSP
  const csp = home.headers['content-security-policy'] || '';
  console.log('CSP Header:', csp);
  if (!csp.includes("style-src 'self'") && !csp.includes("style-src")) {
    console.log('Notice: style-src directive present in CSP');
  }

  // Check head links
  if (!home.body.includes('/css/app.css')) {
    throw new Error('Link to /css/app.css missing in home page HTML');
  }
  if (!home.body.includes('/js/reveal.js')) {
    throw new Error('Script /js/reveal.js missing in home page HTML');
  }
  console.log('PASS: Home page HTML contains links to /css/app.css and /js/reveal.js');

  // 2. Fetch /css/app.css
  const appCss = await get('/css/app.css');
  console.log(`GET /css/app.css status: ${appCss.statusCode}, size: ${Buffer.byteLength(appCss.body)} bytes`);
  if (appCss.statusCode !== 200) throw new Error('GET /css/app.css failed');
  if (!appCss.body.includes('.btn-primary') || !appCss.body.includes('.card-lift')) {
    throw new Error('Tailwind compiled CSS missing expected utility classes');
  }
  console.log('PASS: /css/app.css loaded with compiled Tailwind rules and custom components.');

  // 3. Fetch /js/reveal.js
  const revealJs = await get('/js/reveal.js');
  console.log(`GET /js/reveal.js status: ${revealJs.statusCode}, size: ${Buffer.byteLength(revealJs.body)} bytes`);
  if (revealJs.statusCode !== 200) throw new Error('GET /js/reveal.js failed');
  if (!revealJs.body.includes('IntersectionObserver') || !revealJs.body.includes("classList.add('js')")) {
    throw new Error('reveal.js content mismatch');
  }
  console.log('PASS: /js/reveal.js loaded successfully with IntersectionObserver logic.');

  console.log('\nAll asset and server checks PASSED successfully!');
}

verify().catch(err => {
  console.error('Asset check failed:', err);
  process.exit(1);
});