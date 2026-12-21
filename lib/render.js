// Render slides to PNG with Playwright. Usage: renderSlides({ size, slides }, outDir, baseName) -> [paths]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const TEMPLATE = 'file://' + path.resolve(__dirname, '..', 'templates', 'post.html');
const EXEC = process.env.CHROMIUM_PATH || findChromium();

function findChromium() {
  const cands = ['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', '/opt/pw-browsers/chromium'];
  for (const c of cands) { try { if (fs.existsSync(c) && fs.statSync(c).isFile()) return c; } catch {} }
  return undefined; // let Playwright find its own
}

let browserP = null;
async function browser() {
  if (!browserP) browserP = chromium.launch({ executablePath: EXEC, args: ['--font-render-hinting=none', '--disable-lcd-text'] });
  return browserP;
}
async function close() { if (browserP) { const b = await browserP; await b.close(); browserP = null; } }

async function renderSlides(data, outDir, baseName) {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await browser();
  const page = await b.newPage({ viewport: { width: 1200, height: 2000 }, deviceScaleFactor: 1 });
  await page.goto(TEMPLATE);
  await page.evaluate(d => window.__render(d), data);
  await page.evaluate(() => document.fonts.ready);
  // wait for any cover image
  await page.evaluate(() => Promise.all([...document.images].map(i => i.complete ? null : new Promise(r => { i.onload = i.onerror = r; }))));
  await page.waitForTimeout(150);
  const slides = await page.$$('.slide');
  const out = [];
  for (let i = 0; i < slides.length; i++) {
    const file = path.join(outDir, `${baseName}-${String(i + 1).padStart(2, '0')}.png`);
    await slides[i].screenshot({ path: file, type: 'png' });
    out.push(file);
  }
  await page.close();
  return out;
}

module.exports = { renderSlides, close };
