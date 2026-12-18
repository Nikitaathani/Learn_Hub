const http = require('http');
const app = require('../src/app');

const server = app.listen(3001, async () => {
  console.log('Test server started on port 3001.');

  function request(path) {
    return new Promise((resolve, reject) => {
      http.get(`http://localhost:3001${path}`, (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          resolve({ status: res.statusCode, headers: res.headers, body });
        });
      }).on('error', reject);
    });
  }

  try {
    // 1. Home page
    const home = await request('/');
    console.log(`GET / status: ${home.status}`);
    if (home.status !== 200) throw new Error('Home did not return 200');
    if (!home.body.includes('Find, share and download study notes')) {
      throw new Error('Home hero text missing');
    }
    if (!home.body.includes('/favicon/favicon.svg')) {
      throw new Error('Favicon link missing in head');
    }

    // 2. Privacy Policy
    const privacy = await request('/privacy-policy');
    console.log(`GET /privacy-policy status: ${privacy.status}`);
    if (privacy.status !== 200) throw new Error('Privacy Policy did not return 200');
    if (!privacy.body.includes('privacy@learnhub.edu')) {
      throw new Error('Privacy contact email missing');
    }
    if (!privacy.body.includes('Personal Data We Collect')) {
      throw new Error('Privacy sections missing');
    }

    // 3. Terms
    const terms = await request('/terms');
    console.log(`GET /terms status: ${terms.status}`);
    if (terms.status !== 200) throw new Error('Terms did not return 200');
    if (!terms.body.includes('terms@learnhub.edu')) {
      throw new Error('Terms contact email missing');
    }
    if (!terms.body.includes('Upload Rules and Intellectual Property')) {
      throw new Error('Terms sections missing');
    }

    // 4. 404 page
    const notFound = await request('/some-random-missing-route');
    console.log(`GET /some-random-missing-route status: ${notFound.status}`);
    if (notFound.status !== 404) throw new Error('Missing page did not return 404');
    if (!notFound.body.includes('Page Not Found')) {
      throw new Error('404 template missing expected text');
    }

    // 5. Favicon static files
    const faviconSvg = await request('/favicon/favicon.svg');
    console.log(`GET /favicon/favicon.svg status: ${faviconSvg.status}`);
    if (faviconSvg.status !== 200) throw new Error('Favicon SVG did not return 200');

    const faviconPng = await request('/favicon/favicon-32x32.png');
    console.log(`GET /favicon/favicon-32x32.png status: ${faviconPng.status}`);
    if (faviconPng.status !== 200) throw new Error('Favicon PNG did not return 200');

    console.log('All Phase 1 HTTP route and asset checks PASSED successfully.');
  } catch (err) {
    console.error('Test verification failed:', err);
    process.exitCode = 1;
  } finally {
    server.close(() => {
      console.log('Test server closed.');
      process.exit(process.exitCode || 0);
    });
  }
});
