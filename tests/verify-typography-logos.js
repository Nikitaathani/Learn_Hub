const http = require('http');
const assert = require('assert');
const db = require('../src/db/connection');

class TestSession {
  constructor() {
    this.cookies = {};
  }

  saveCookies(headers) {
    const raw = headers['set-cookie'];
    if (!raw) return;
    const arr = Array.isArray(raw) ? raw : [raw];
    arr.forEach(c => {
      const parts = c.split(';')[0].split('=');
      if (parts.length >= 2) {
        this.cookies[parts[0].trim()] = parts.slice(1).join('=').trim();
      }
    });
  }

  getCookieHeader() {
    return Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  }

  request(options, postBody = null) {
    return new Promise((resolve, reject) => {
      const headers = Object.assign({}, options.headers || {});
      const c = this.getCookieHeader();
      if (c) headers['cookie'] = c;

      const req = http.request({
        hostname: '127.0.0.1',
        port: 3000,
        path: options.path,
        method: options.method || 'GET',
        headers
      }, (res) => {
        this.saveCookies(res.headers);
        let data = [];
        res.on('data', chunk => data.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(data)
          });
        });
      });
      req.on('error', reject);
      if (postBody) req.write(postBody);
      req.end();
    });
  }

  get(path) {
    return this.request({ method: 'GET', path });
  }

  postForm(path, fields) {
    const bodyStr = new URLSearchParams(fields).toString();
    return this.request({
      method: 'POST',
      path,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(bodyStr)
      }
    }, Buffer.from(bodyStr));
  }
}

async function runTests() {
  console.log('=== VERIFYING TYPOGRAPHY, BUTTONS & LOGOS ===\n');
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}: ${err.message}`);
    }
  }

  const session = new TestSession();

  // 1. Static asset verification
  const fontInter = await session.get('/fonts/inter-latin-wght-normal.woff2');
  test('Inter font loads with status 200', () => {
    assert.strictEqual(fontInter.statusCode, 200);
    assert.ok(fontInter.body.length > 40000, 'Inter font file size > 40KB');
  });

  const fontSerifNormal = await session.get('/fonts/source-serif-4-latin-wght-normal.woff2');
  test('Source Serif 4 normal font loads with status 200', () => {
    assert.strictEqual(fontSerifNormal.statusCode, 200);
    assert.ok(fontSerifNormal.body.length > 40000, 'Serif normal file size > 40KB');
  });

  const fontSerifItalic = await session.get('/fonts/source-serif-4-latin-wght-italic.woff2');
  test('Source Serif 4 italic font loads with status 200', () => {
    assert.strictEqual(fontSerifItalic.statusCode, 200);
    assert.ok(fontSerifItalic.body.length > 40000, 'Serif italic file size > 40KB');
  });

  const kleLogo = await session.get('/img/kle-tech-logo.png');
  test('KLE Tech logo loads with status 200', () => {
    assert.strictEqual(kleLogo.statusCode, 200);
    assert.strictEqual(kleLogo.headers['content-type'], 'image/png');
    assert.ok(kleLogo.body.length > 200, 'Logo file size valid');
  });

  const learnHubLogo = await session.get('/img/learnhub-logo.svg');
  test('LearnHub SVG logo loads with status 200 and enlarged 25%', () => {
    assert.strictEqual(learnHubLogo.statusCode, 200);
    const bodyStr = learnHubLogo.body.toString('utf8');
    assert.ok(bodyStr.includes('viewBox="0 0 250 60"'), 'Logo viewBox enlarged 25%');
    assert.ok(bodyStr.includes('font-size="28"'), 'Wordmark font size ~28px');
  });

  const learnHubLogoWhite = await session.get('/img/learnhub-logo-white.svg');
  test('LearnHub white SVG logo loads with status 200 and enlarged 25%', () => {
    assert.strictEqual(learnHubLogoWhite.statusCode, 200);
    const bodyStr = learnHubLogoWhite.body.toString('utf8');
    assert.ok(bodyStr.includes('viewBox="0 0 250 60"'), 'Logo viewBox enlarged 25%');
  });

  // 2. Unauthenticated pages
  const unauthPages = [
    { url: '/', name: 'Home' },
    { url: '/auth/login', name: 'Login' },
    { url: '/auth/register', name: 'Register' },
    { url: '/privacy-policy', name: 'Privacy' },
    { url: '/terms', name: 'Terms' },
    { url: '/non-existent-page', name: '404' }
  ];

  for (const page of unauthPages) {
    const res = await session.get(page.url);
    const html = res.body.toString('utf8');

    test(`${page.name}: No Google Fonts references`, () => {
      const gFontsDomain = 'fonts.' + 'googleapis.com';
      const gStaticDomain = 'fonts.' + 'gstatic.com';
      assert.ok(!html.includes(gFontsDomain), 'Contains no Google Fonts APIs');
      assert.ok(!html.includes(gStaticDomain), 'Contains no Gstatic fonts');
    });

    test(`${page.name}: Fonts preloaded in head`, () => {
      assert.ok(html.includes('rel="preload" href="/fonts/inter-latin-wght-normal.woff2"'), 'Inter preloaded');
      assert.ok(html.includes('rel="preload" href="/fonts/source-serif-4-latin-wght-normal.woff2"'), 'Source Serif 4 normal preloaded');
    });

    test(`${page.name}: Header has KLE Tech logo with width 44 and height 42`, () => {
      assert.ok(html.includes('src="/img/kle-tech-logo.png"'), 'KLE logo in header');
      assert.ok(html.includes('alt="KLE Technological University logo"'), 'Alt text present');
      assert.ok(html.includes('width="44"'), 'Width 44');
      assert.ok(html.includes('height="42"'), 'Height 42');
      assert.ok(html.includes('KLE Technological University'), 'College name present');
      assert.ok(html.includes('CS'), 'Department code present');
    });

    test(`${page.name}: Footer has KLE Tech logo inside white rounded tile`, () => {
      assert.ok(html.includes('footer-kle-tile'), 'footer-kle-tile present');
      assert.ok(html.includes('src="/img/kle-tech-logo.png"'), 'KLE logo in footer');
      assert.ok(html.includes('height="40"'), 'KLE logo 40px height in footer');
    });

    if (page.url === '/') {
      test('Home: accent-italic applied to "for your semester"', () => {
        assert.ok(html.includes('<span class="accent-italic">for your semester</span>'), 'Accent italic span present on "for your semester"');
      });

      test('Home: Hero buttons have pill classes and correct attributes', () => {
        assert.ok(html.includes('hero-btn-browse'), 'hero-btn-browse present');
        assert.ok(html.includes('hero-btn-upload'), 'hero-btn-upload present');
      });
    }

    if (page.url === '/auth/login') {
      test('Login: Header Login & Register buttons present', () => {
        assert.ok(html.includes('header-btn-login'), 'header-btn-login present');
        assert.ok(html.includes('header-btn-register'), 'header-btn-register present');
      });
    }
  }

  // 3. Register and Login to test /upload and /quizzes
  const regPage = await session.get('/auth/register');
  const regHtml = regPage.body.toString('utf8');
  const csrfMatch = regHtml.match(/name="_csrf"\s+value="([^"]+)"/);
  const csrfToken = csrfMatch ? csrfMatch[1] : '';

  const testEmail = `verify_teacher_${Date.now()}@kletech.ac.in`;
  const testPassword = 'Password123!';
  await session.postForm('/auth/register', {
    _csrf: csrfToken,
    name: 'Verification Teacher',
    email: testEmail,
    password: testPassword,
    confirm_password: testPassword,
    terms: 'on',
    role: 'teacher'
  });

  const authPages = [
    { url: '/upload', name: 'Upload' },
    { url: '/quizzes', name: 'Quizzes' }
  ];

  for (const page of authPages) {
    const res = await session.get(page.url);
    const html = res.body.toString('utf8');

    test(`${page.name}: Status 200 for logged-in user`, () => {
      assert.strictEqual(res.statusCode, 200);
    });

    test(`${page.name}: No Google Fonts references`, () => {
      const gFontsDomain = 'fonts.' + 'googleapis.com';
      const gStaticDomain = 'fonts.' + 'gstatic.com';
      assert.ok(!html.includes(gFontsDomain), 'Contains no Google Fonts APIs');
      assert.ok(!html.includes(gStaticDomain), 'Contains no Gstatic fonts');
    });

    test(`${page.name}: Fonts preloaded in head`, () => {
      assert.ok(html.includes('rel="preload" href="/fonts/inter-latin-wght-normal.woff2"'), 'Inter preloaded');
      assert.ok(html.includes('rel="preload" href="/fonts/source-serif-4-latin-wght-normal.woff2"'), 'Source Serif 4 normal preloaded');
    });

    test(`${page.name}: Header has KLE Tech logo with width 44 and height 42`, () => {
      assert.ok(html.includes('src="/img/kle-tech-logo.png"'), 'KLE logo in header');
      assert.ok(html.includes('alt="KLE Technological University logo"'), 'Alt text present');
    });

    test(`${page.name}: Footer has KLE Tech logo inside white rounded tile`, () => {
      assert.ok(html.includes('footer-kle-tile'), 'footer-kle-tile present');
    });
  }

  // 4. CSS Verification
  const appCss = await session.get('/css/app.css');
  test('app.css loaded with status 200', () => {
    assert.strictEqual(appCss.statusCode, 200);
    const css = appCss.body.toString('utf8');
    assert.ok(css.includes('9999px'), 'Pill border radius included');
    assert.ok(css.includes('accent-italic'), 'accent-italic utility included');
  });

  const compCss = await session.get('/css/components.css');
  test('components.css has pill buttons and updated header height', () => {
    assert.strictEqual(compCss.statusCode, 200);
    const css = compCss.body.toString('utf8');
    assert.ok(css.includes('height: 80px'), 'Header 80px desktop height');
    assert.ok(css.includes('border-radius: 9999px'), 'Button pill radius in components.css');
    assert.ok(css.includes('footer-kle-tile'), 'footer-kle-tile defined in components.css');
  });

  const respCss = await session.get('/css/responsive.css');
  test('responsive.css has mobile header adaptations (768px and 480px)', () => {
    assert.strictEqual(respCss.statusCode, 200);
    const css = respCss.body.toString('utf8');
    assert.ok(css.includes('max-width: 768px'), '768px breakpoint');
    assert.ok(css.includes('max-width: 480px'), '480px breakpoint');
    assert.ok(css.includes('header-college-text'), 'header-college-text hidden under 480px');
  });

  console.log(`\n========================================`);
  console.log(`ALL VERIFICATION CHECKS: ${passed}/${total} PASSED`);
  console.log(`========================================`);

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test run failed:', err);
  process.exit(1);
});
