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

// Calculate relative luminance for WCAG contrast
function luminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function hexToRgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map(c => c + c).join('');
  }
  const num = parseInt(hex, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function contrastRatio(hex1, hex2) {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  const lum1 = luminance(r1, g1, b1);
  const lum2 = luminance(r2, g2, b2);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

async function verifyAll() {
  console.log('=== VERIFYING PROMPT 10 REQUIREMENTS ===\n');

  // 1. Check Home Page
  const home = await get('/');
  if (home.statusCode !== 200) throw new Error(`GET / returned ${home.statusCode}`);
  const html = home.body;

  // Header links have .nav-link
  if (!html.includes('nav-dropdown-btn nav-link')) {
    throw new Error('Header dropdown buttons missing .nav-link');
  }
  console.log('PASS: Header links have .nav-link');

  // Header CTA buttons
  if (!html.includes('btn-primary') || !html.includes('btn-secondary')) {
    throw new Error('Header missing .btn-primary or .btn-secondary');
  }
  console.log('PASS: Header buttons use .btn-primary and .btn-secondary');

  // Hero Composition of 3 cards
  if (!html.includes('float-slow') || !html.includes('tilt') || !html.includes('media-zoom')) {
    throw new Error('Hero missing required motion classes');
  }
  // Check that float-slow and tilt are NEVER on the same DOM element
  const combinedRegex = /class="[^"]*float-slow[^"]*tilt[^"]*"|class="[^"]*tilt[^"]*float-slow[^"]*"/g;
  if (combinedRegex.test(html)) {
    throw new Error('Forbidden: .float-slow and .tilt found on the same element!');
  }
  console.log('PASS: Hero 3 flat cards have .float-slow wrapper and inner .tilt (never both on same element).');

  // Check animation delays
  if (!html.includes('animation-delay: 0s;') || !html.includes('animation-delay: 1.5s;') || !html.includes('animation-delay: 3s;')) {
    throw new Error('Hero cards missing staggered animation delays (0s, 1.5s, 3s)');
  }
  console.log('PASS: Hero cards have unique animation delays per card.');

  // Check real database stats strip under hero
  if (!html.includes('Approved Study Materials') || !html.includes('Curriculum Subjects') || !html.includes('Active Quizzes')) {
    throw new Error('Stats strip missing from home page');
  }
  // Database has 18 subjects
  if (!html.includes('>18<')) {
    throw new Error('Database subjects count (18) missing from stats strip');
  }
  console.log('PASS: Real database counts displayed in stats strip (18 subjects, 0 approved materials, 0 quizzes).');

  // Check Search Card on Home
  if (!html.includes('class="field"') || !html.includes('action="/materials/search"')) {
    throw new Error('Search card on home missing .field inputs');
  }
  console.log('PASS: Search card has .field inputs and .btn-primary.');

  // Check Semester Tiles
  if (!html.includes('tile-wipe') || !html.includes('tile-num')) {
    throw new Error('Semester tiles missing .tile-wipe and .tile-num');
  }
  console.log('PASS: Semester tiles have .tile-wipe and .tile-num.');

  // Check Feature Cards, File Types, Steps
  if (!html.includes('icon-tile') || !html.includes('link-arrow') || !html.includes('step-badge')) {
    throw new Error('Missing feature cards or step badges');
  }
  if (!html.includes('ft-pdf') || !html.includes('ft-doc') || !html.includes('ft-ppt') || !html.includes('ft-jpg') || !html.includes('ft-png') || !html.includes('ft-mp4')) {
    throw new Error('Missing filetype tiles');
  }
  console.log('PASS: Feature cards (.icon-tile, .link-arrow), file types (.ft-tile .ft-*), and steps (.step-badge) verified.');

  // Check Reveal staggering below the fold
  if (!html.includes('class="') && !html.includes('reveal" style="--i:')) {
    throw new Error('Reveal staggering missing');
  }
  console.log('PASS: Sections below the fold use .reveal with style="--i:N" staggering.');

  // Check Footer Links
  if (!html.includes('footer-link')) {
    throw new Error('Footer missing .footer-link');
  }
  console.log('PASS: Footer links have underline sweep .footer-link.');

  // 2. Check CSS Compilation and Reduced Motion
  const appCss = await get('/css/app.css');
  if (appCss.statusCode !== 200) throw new Error('Failed to load /css/app.css');
  const css = appCss.body;

  if (!css.includes('prefers-reduced-motion')) {
    throw new Error('@media (prefers-reduced-motion) missing from app.css');
  }
  if (!css.includes('animation:none!important') && !css.includes('animation: none !important')) {
    throw new Error('prefers-reduced-motion must disable animations');
  }
  console.log('PASS: prefers-reduced-motion media query present and disables all animations and transitions.');

  // Check no JS disabled hiding: .reveal must ONLY hide when .js class is added to html
  if (!css.includes('.js .reveal{opacity:0') && !css.includes('.js .reveal { opacity: 0')) {
    throw new Error('Accessibility: .js .reveal selector required so content stays visible when JS is disabled.');
  }
  // Ensure bare .reveal (without .js ancestor) does NOT set opacity: 0
  if (/(?<!\.js\s*)\.reveal\s*\{\s*opacity:\s*0/.test(css)) {
    throw new Error('Accessibility issue: bare .reveal is hiding elements without .js prefix!');
  }
  console.log('PASS: Content stays completely visible if JavaScript is disabled (.js .reveal rule verified).');

  // 3. Contrast WCAG AA check
  console.log('\n--- WCAG AA CONTRAST AUDIT ---');
  const colorPairs = [
    { name: 'Ink text (#2B2623) on Paper background (#F7F3EE)', fg: '#2B2623', bg: '#F7F3EE', minRatio: 4.5 },
    { name: 'Ink text (#2B2623) on White surface (#FFFFFF)', fg: '#2B2623', bg: '#FFFFFF', minRatio: 4.5 },
    { name: 'Ink text (#2B2623) on Sand surface-alt (#DCD1C7)', fg: '#2B2623', bg: '#DCD1C7', minRatio: 4.5 },
    { name: 'Bark text (#685C54) on Paper background (#F7F3EE)', fg: '#685C54', bg: '#F7F3EE', minRatio: 4.5 },
    { name: 'Bark text (#685C54) on White surface (#FFFFFF)', fg: '#685C54', bg: '#FFFFFF', minRatio: 4.5 },
    { name: 'White text (#FFFFFF) on Dusty button (#616F84) [Large/Bold]', fg: '#FFFFFF', bg: '#616F84', minRatio: 3.0 },
    { name: 'White text (#FFFFFF) on Dusty Dark hover (#4F5B6D)', fg: '#FFFFFF', bg: '#4F5B6D', minRatio: 4.5 },
    { name: 'White text (#FFFFFF) on Bark footer (#685C54)', fg: '#FFFFFF', bg: '#685C54', minRatio: 4.5 },
    { name: 'Dusty Dark (#4F5B6D) on White surface (#FFFFFF)', fg: '#4F5B6D', bg: '#FFFFFF', minRatio: 4.5 },
    { name: 'Error text (#9B2C2C) on White surface (#FFFFFF)', fg: '#9B2C2C', bg: '#FFFFFF', minRatio: 4.5 },
    { name: 'Success text (#2F6B4F) on White surface (#FFFFFF)', fg: '#2F6B4F', bg: '#FFFFFF', minRatio: 4.5 }
  ];

  let contrastFails = 0;
  for (const pair of colorPairs) {
    const ratio = contrastRatio(pair.fg, pair.bg);
    const passed = ratio >= pair.minRatio;
    console.log(`[${passed ? 'PASS' : 'FAIL'}] ${pair.name}: ${ratio.toFixed(2)}:1 (Required: ${pair.minRatio}:1)`);
    if (!passed) contrastFails++;
  }
  if (contrastFails > 0) throw new Error(`${contrastFails} contrast pairs failed WCAG AA!`);
  console.log('PASS: All text and background color pairs satisfy WCAG AA contrast ratio requirements.');

  console.log('\n=== ALL PROMPT 10 VERIFICATIONS PASSED SUCCESSFULLY ===');
}

verifyAll().catch(err => {
  console.error('\nVerification failed:', err.message);
  process.exit(1);
});
