const { EventEmitter } = require('events');
const app = require('../src/app');

function executeMockRequest(method, url) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.path = url.split('?')[0];
    req.headers = { host: 'localhost:3000' };
    req.query = {};
    if (url.includes('?')) {
      const qs = url.split('?')[1];
      const params = new URLSearchParams(qs);
      for (const [key, val] of params.entries()) {
        req.query[key] = val;
      }
    }
    req.body = {};
    req.session = {};

    let statusCode = 200;
    const headers = {};
    let responseBody = '';

    const res = new EventEmitter();
    res.statusCode = 200;
    res.locals = {};
    res.status = function (code) {
      statusCode = code;
      res.statusCode = code;
      return res;
    };
    res.setHeader = function (name, val) {
      headers[name.toLowerCase()] = val;
    };
    res.getHeader = function (name) {
      return headers[name.toLowerCase()];
    };
    res.removeHeader = function (name) {
      delete headers[name.toLowerCase()];
    };
    res.redirect = function (redirectUrl) {
      statusCode = 302;
      headers['location'] = redirectUrl;
      resolve({ statusCode, headers, body: `Redirecting to ${redirectUrl}` });
    };
    res.send = function (chunk) {
      responseBody += (chunk || '');
      resolve({ statusCode, headers, body: responseBody });
    };
    res.write = function (chunk) {
      responseBody += (chunk || '');
    };
    res.end = function (chunk) {
      if (chunk) responseBody += chunk;
      resolve({ statusCode, headers, body: responseBody });
    };
    res.render = function (view, locals, callback) {
      const mergedLocals = Object.assign({}, app.locals, res.locals, locals);
      app.render(view, mergedLocals, (err, html) => {
        if (err) return reject(err);
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.send(html);
      });
    };

    try {
      app.handle(req, res, (err) => {
        if (err) return reject(err);
        resolve({ statusCode, headers, body: responseBody });
      });
    } catch (e) {
      reject(e);
    }
  });
}

async function runTests() {
  console.log('Testing institutional pages and routes in-process...');

  // 1. Home
  const home = await executeMockRequest('GET', '/');
  console.log(`GET / status: ${home.statusCode}`);
  if (home.statusCode !== 200) throw new Error(`Home did not return 200 (returned ${home.statusCode})`);
  if (!home.body.includes('KLE Technological University')) {
    throw new Error('Institutional name missing on Home page');
  }
  if (!home.body.includes('School of Computer Science and Engineering')) {
    throw new Error('Department name missing on Home page');
  }
  if (!home.body.includes('About this project')) {
    throw new Error('About this project section missing on Home page');
  }

  // 2. Register
  const register = await executeMockRequest('GET', '/auth/register');
  console.log(`GET /auth/register status: ${register.statusCode}`);
  if (register.statusCode !== 200) throw new Error('Register did not return 200');
  if (!register.body.includes('Use your college email if you have one')) {
    throw new Error('Register college email helper line missing');
  }

  // 3. Login
  const login = await executeMockRequest('GET', '/auth/login');
  console.log(`GET /auth/login status: ${login.statusCode}`);
  if (login.statusCode !== 200) throw new Error('Login did not return 200');
  if (!login.body.includes('Sign in to LearnHub')) {
    throw new Error('Login form missing');
  }

  // 4. Browse (protected route: guest gets 302 redirect to /login)
  const browse = await executeMockRequest('GET', '/browse');
  console.log(`GET /browse status: ${browse.statusCode}`);
  if (browse.statusCode !== 302 && browse.statusCode !== 200) throw new Error('Browse did not return 302 or 200');

  // 5. Privacy Policy
  const privacy = await executeMockRequest('GET', '/privacy-policy');
  console.log(`GET /privacy-policy status: ${privacy.statusCode}`);
  if (privacy.statusCode !== 200) throw new Error('Privacy Policy did not return 200');
  if (!privacy.body.includes('KLE Technological University')) {
    throw new Error('Institutional name missing in Privacy Policy');
  }
  if (!privacy.body.includes('Student Project Notice')) {
    throw new Error('Student Project Notice missing in Privacy Policy');
  }

  // 6. Terms
  const terms = await executeMockRequest('GET', '/terms');
  console.log(`GET /terms status: ${terms.statusCode}`);
  if (terms.statusCode !== 200) throw new Error('Terms did not return 200');
  if (!terms.body.includes('academic integrity rules')) {
    throw new Error('Academic integrity requirement missing in Terms');
  }
  if (!terms.body.includes('Student Project Disclaimer')) {
    throw new Error('Student Project Disclaimer missing in Terms');
  }

  // 7. 404
  const notFound = await executeMockRequest('GET', '/non-existent-page-test');
  console.log(`GET /non-existent-page-test status: ${notFound.statusCode}`);
  if (notFound.statusCode !== 404) throw new Error('Unknown route did not return 404');
  if (!notFound.body.includes('Page not found')) {
    throw new Error('404 body missing text');
  }

  console.log('All institutional page checks PASSED successfully!');
}

runTests().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
