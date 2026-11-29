// Capture des VRAIS écrans LKDV (serveur local) en portrait iPhone, DSF 3.
// Usage : node capture.mjs <outDir> <dsf> [nom=route ...]
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.LKDV_BASE ?? 'http://127.0.0.1:4000';
const [outDir = 'shots', dsfArg = '1', ...pairs] = process.argv.slice(2);
const dsf = Number(dsfArg);
fs.mkdirSync(outDir, { recursive: true });

const targets = pairs.map((p) => {
  const [name, route, wait = '6000', scroll = '0'] = p.split('=');
  return { name, route, wait: Number(wait), scroll: Number(scroll) };
});

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({
  viewport: { width: 430, height: 932 },
  deviceScaleFactor: dsf,
  isMobile: true,
  hasTouch: true,
  locale: 'fr-FR',
  geolocation: { latitude: 45.9237, longitude: 6.8694 },
  permissions: ['geolocation'],
  timezoneId: 'Europe/Paris',
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});
if (process.env.LKDV_SESSION) {
  const cookies = JSON.parse(fs.readFileSync(process.env.LKDV_SESSION, 'utf8'));
  await ctx.addCookies(cookies.flatMap((c) => [c, { ...c, domain: 'localhost' }]));
}
await ctx.addInitScript(() => {
  try {
    localStorage.setItem('lkdv_cookie_consent', JSON.stringify({ necessary: true, analytics: false, marketing: false, version: '1' }));
  } catch {}
});

for (const t of targets) {
  const page = await ctx.newPage();
  try {
    await page.goto(BASE + t.route, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(t.wait);
    if (t.scroll) { await page.mouse.wheel(0, t.scroll); await page.waitForTimeout(2500); }
    // masque l'overlay d'erreurs dev de Next s'il apparaît
    await page.addStyleTag({ content: 'nextjs-portal,.lkdv-discover-island-host{display:none!important}' }).catch(() => {});
    await page.screenshot({ path: `${outDir}/${t.name}.png` });
    console.log('OK', t.name, page.url());
  } catch (e) {
    console.log('FAIL', t.name, String(e).slice(0, 160));
  }
  await page.close();
}
await browser.close();
