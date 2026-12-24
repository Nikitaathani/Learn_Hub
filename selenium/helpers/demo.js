// Visible, human-paced Selenium helpers for the LearnHub demo.
//
// Design note (important):
//   selenium-webdriver returns a WebElementPromise from findElement(), and the
//   tests rely on chaining such as d.findElement(...).sendKeys(...) /
//   d.findElement(...).getText(). WebElementPromise extends WebElement and does
//   NOT override click / sendKeys / clear, so we must NOT wrap the driver or
//   driver.findElement. Instead we patch WebElement.prototype methods in place;
//   the original method (and its return value) is preserved, so chaining and
//   awaits behave exactly as before.
//
//   Pacing added: before the real click / sendKeys / clear runs, the element is
//   scrolled into view and highlighted with a coloured outline for ~500 ms, then
//   there is a ~700 ms pause. sendKeys types the text one character at a time.
//   An on-screen banner shows the current step and a PASS / FAIL banner is shown
//   after each check.
//
// Set DEMO_SPEED=fast to disable every pause and the typing delay.
'use strict';

const { Builder, WebElement } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const fs = require('fs');
const os = require('os');
const path = require('path');

const FAST = (process.env.DEMO_SPEED || 'slow').toLowerCase() === 'fast';

const PAUSE_MS = FAST ? 0 : 700;      // pause before a click / typed field
const KEY_MS = FAST ? 0 : 60;         // pause between typed characters
const HIGHLIGHT_MS = FAST ? 0 : 500;  // how long the outline stays on screen
const RESULT_MS = FAST ? 0 : 1500;    // how long the PASS/FAIL banner stays

const STEP_COLOR = '#1d4ed8';
const PASS_COLOR = '#15803d';
const FAIL_COLOR = '#b91c1c';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Launch a visible, maximized Chrome with a throwaway profile.
function buildDriver() {
  const opts = new chrome.Options();
  opts.addArguments(
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--start-maximized',
    `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'learnhub-sel-'))}`,
    '--window-size=1440,900'
  );
  return new Builder().forBrowser('chrome').setChromeOptions(opts).build();
}

async function maximize(d) {
  try {
    await d.manage().window().maximize();
  } catch (e) {
    try { await d.manage().window().setRect({ width: 1440, height: 900 }); } catch (e2) { /* ignore */ }
  }
}

// ----- on-screen banner ------------------------------------------------------

// Injected banner. Re-creates the element if a full navigation removed it.
const BANNER_SCRIPT = [
  "var el = document.getElementById('learnhub-demo-banner');",
  'if (!el) {',
  "  el = document.createElement('div');",
  "  el.id = 'learnhub-demo-banner';",
  "  el.style.position = 'fixed';",
  "  el.style.top = '0';",
  "  el.style.left = '0';",
  "  el.style.right = '0';",
  "  el.style.zIndex = '2147483647';",
  "  el.style.padding = '10px 14px';",
  "  el.style.font = 'bold 16px/1.4 Segoe UI, Arial, sans-serif';",
  "  el.style.color = '#ffffff';",
  "  el.style.textAlign = 'center';",
  "  el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.3)';",
  "  el.style.pointerEvents = 'none';",
  '  document.body.appendChild(el);',
  '}',
  'el.textContent = arguments[0];',
  'el.style.background = arguments[1];'
].join('\n');

let currentStep = '';

// Never throws: a failed banner must never fail a test.
async function showBanner(driver, text, color) {
  if (FAST) return;
  try {
    await driver.executeScript(BANNER_SCRIPT, text, color);
  } catch (e) { /* page not ready yet; ignore */ }
}

async function step(driver, label) {
  currentStep = label;
  await showBanner(driver, label, STEP_COLOR);
}

async function result(driver, passed, label) {
  await showBanner(driver, (passed ? 'PASS  ' : 'FAIL  ') + label, passed ? PASS_COLOR : FAIL_COLOR);
  if (RESULT_MS) await sleep(RESULT_MS);
}

// ----- highlight + pacing ----------------------------------------------------

const HIGHLIGHT_SCRIPT = [
  'var el = arguments[0];',
  "el.scrollIntoView({ block: 'center', inline: 'center' });",
  "el.style.outline = '3px solid #ff3b30';",
  "el.style.outlineOffset = '2px';"
].join('\n');

const UNHIGHLIGHT_SCRIPT = [
  'var el = arguments[0];',
  "el.style.outline = '';",
  "el.style.outlineOffset = '';"
].join('\n');

// Scroll the element into view, draw a coloured outline for a moment, remove it.
// Never throws: the real method will report the true error if the element is bad.
async function highlightElement(el) {
  if (FAST) return;
  let driver = null;
  try { driver = el.getDriver(); } catch (e) { return; }
  if (!driver) return;
  try {
    await driver.executeScript(HIGHLIGHT_SCRIPT, el);
    await sleep(HIGHLIGHT_MS);
  } catch (e) { /* element missing / stale; ignore */ }
  try {
    await driver.executeScript(UNHIGHLIGHT_SCRIPT, el);
  } catch (e) { /* ignore */ }
}

async function paceElement(el) {
  if (FAST) return;
  await highlightElement(el);
  if (PAUSE_MS) await sleep(PAUSE_MS);
}

// Patch WebElement.prototype once. WebElementPromise inherits these methods, so
// chained calls such as d.findElement(...).sendKeys(...) are paced too, and the
// original method's return value is preserved.
let elementMethodsPatched = false;

function patchWebElementMethods() {
  if (elementMethodsPatched) return;
  elementMethodsPatched = true;

  const originalClick = WebElement.prototype.click;
  const originalClear = WebElement.prototype.clear;
  const originalSendKeys = WebElement.prototype.sendKeys;

  WebElement.prototype.click = function (...args) {
    const el = this;
    return paceElement(el).then(() => originalClick.apply(el, args));
  };

  WebElement.prototype.clear = function (...args) {
    const el = this;
    return paceElement(el).then(() => originalClear.apply(el, args));
  };

  WebElement.prototype.sendKeys = function (...args) {
    const el = this;
    return paceElement(el).then(async () => {
      if (FAST) return originalSendKeys.apply(el, args);
      let last;
      for (const arg of args) {
        if (typeof arg === 'string' && arg.length > 1) {
          for (const ch of arg) {
            last = await originalSendKeys.call(el, ch);
            if (KEY_MS) await sleep(KEY_MS);
          }
        } else {
          last = await originalSendKeys.call(el, arg);
        }
      }
      return last;
    });
  };
}

// Install the demo behaviour on a driver without replacing it or its
// findElement / findElements: patch the element methods, and patch driver.get so
// the current-step banner is re-injected after every navigation.
function decorate(driver) {
  patchWebElementMethods();

  if (!driver.__demoGetPatched) {
    driver.__demoGetPatched = true;
    const originalGet = driver.get.bind(driver);
    driver.get = function (...args) {
      return originalGet(...args).then(async (out) => {
        if (currentStep) await showBanner(driver, currentStep, STEP_COLOR);
        return out;
      });
    };
  }

  return driver;
}

module.exports = {
  FAST,
  buildDriver,
  maximize,
  decorate,
  step,
  result,
  sleep,
  showBanner
};
