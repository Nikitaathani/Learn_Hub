const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const ignoreDirs = ['node_modules', '.git', 'uploads', 'dist', 'build'];
const emojiRegex = /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
const forbiddenPhrases = [
  'seamless',
  'unlock',
  'empower',
  'elevate',
  'revolutionize',
  'cutting-edge',
  'game-changing',
  'your journey',
  'made with ai'
];

let totalFilesChecked = 0;
let errors = [];

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!ignoreDirs.includes(entry.name)) {
        scanDir(fullPath);
      }
    } else {
      // Check file extensions
      const ext = path.extname(entry.name).toLowerCase();
      if (['.js', '.jsx', '.mjs', '.ejs', '.css', '.html', '.md', '.sql', '.json', '.env'].includes(ext) || entry.name.startsWith('.env')) {
        checkFile(fullPath);
      }
    }
  }
}

function checkFile(filePath) {
  totalFilesChecked++;
  const relPath = path.relative(rootDir, filePath);
  const content = fs.readFileSync(filePath, 'utf8');

  // 1. Check for em dashes and en dashes
  if (content.includes('\u2014') || content.includes('\u2013')) {
    errors.push(`[EM DASH FOUND] in ${relPath}`);
  }

  // 2. Check for gradient in CSS files (excluding comments and Tailwind internal variable declarations)
  if (filePath.endsWith('.css')) {
    const cleanContent = content
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/--tw-gradient-[^:;]+:[^;]*;/g, '');
    if (/gradient/i.test(cleanContent)) {
      errors.push(`[GRADIENT FOUND] in ${relPath}`);
    }
  }

  // 3. Check for Google Fonts (CSP blocks Google Fonts, self-hosted fonts required)
  if (/fonts\.(googleapis|gstatic)\.com/i.test(content) && !relPath.includes('check-forbidden.js') && !relPath.includes('verify-typography-logos.js')) {
    errors.push(`[GOOGLE FONTS FOUND] in ${relPath}`);
  }

  // 4. Check for emoji
  if (emojiRegex.test(content)) {
    errors.push(`[EMOJI FOUND] in ${relPath}`);
  }

  // 5. Check for forbidden AI marketing phrases
  const lowerContent = content.toLowerCase();
  for (const phrase of forbiddenPhrases) {
    if (lowerContent.includes(phrase) && !relPath.includes('check-forbidden.js')) {
      errors.push(`[FORBIDDEN PHRASE "${phrase}"] in ${relPath}`);
    }
  }
}

scanDir(rootDir);
console.log(`Scanned ${totalFilesChecked} files.`);

if (errors.length > 0) {
  console.error('Forbidden pattern checks failed:');
  errors.forEach(e => console.error(e));
  process.exit(1);
} else {
  console.log('Zero forbidden patterns found: No em dashes, no gradients, no emoji, no AI badges, no generic marketing copy!');
  process.exit(0);
}
