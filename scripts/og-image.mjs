// Renders public/og-image.png (1200×630), the picture shown when a page is shared: `npm run og-image`.
// It is the home page photograph, worked out by the same code (src/lib/bounce.mjs).
// Playwright is not a project dependency. The script uses an installed copy (`npx playwright install chromium`
// or a preinstalled one); set PLAYWRIGHT_MODULE / CHROMIUM_PATH to point at a specific install.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { photograph, frames, hero } from '../src/lib/bounce.mjs';
import { defs } from '../src/lib/draw.mjs';

const require = createRequire(import.meta.url);
const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean);
let chromium;
for (const name of candidates) { try { ({ chromium } = require(name)); break; } catch {} }
if (!chromium) throw new Error('Playwright not found. Install it (npx playwright install chromium) or set PLAYWRIGHT_MODULE.');
const executablePath = process.env.CHROMIUM_PATH ?? (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const font = fs.readFileSync(new URL('../public/fonts/archivo-latin.woff2', import.meta.url)).toString('base64');
const settings = Object.fromEntries(Object.entries(hero).map(([key, field]) => [key, field.value]));
const { width, height } = frames.wide;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font});font-weight:400 700;font-stretch:100% 118%}
  *{box-sizing:border-box;margin:0}
  body{position:relative;width:1200px;height:630px;overflow:hidden;background:#000;color:#fff;font-family:Archivo}
  svg.photo{position:absolute;left:0;bottom:0;width:1200px;height:600px}
  div{position:absolute;left:544px;top:54px}
  h1{font-size:67px;font-stretch:118%;font-weight:650;line-height:1;letter-spacing:-.02em;white-space:nowrap}
  p{margin-top:18px;font-size:32px;font-stretch:108%;font-weight:500;line-height:1.25}
</style></head><body><svg width="0" height="0" style="position:absolute">${defs}</svg>
<svg class="photo" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMinYMax slice">${photograph(settings, 'wide', true)}</svg>
<div><h1>The Physics Lab</h1><p>A free virtual physics lab<br>with interactive simulations</p></div>
</body></html>`;

const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL('../public/og-image.png', import.meta.url).pathname });
await browser.close();
console.log('Wrote public/og-image.png (1200×630).');
