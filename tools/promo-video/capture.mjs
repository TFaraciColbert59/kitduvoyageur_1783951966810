// Capture des VRAIS écrans LKDV, pilotée par une spec (shots.mjs).
// Pour chaque plan : PNG iPhone 430×932 @dsf + <nom>.rects.json (rectangles DOM
// exacts des cartes/boutons/images avec leur border-radius → découpes propres),
// et, si demandé, une séquence d'images (rotation réelle de la carte ou du sac 3D).
//
//   LKDV_SESSION=session.json node capture.mjs <outDir> [filtre-regex]
import { chromium } from 'playwright';
import fs from 'node:fs';
import { SHOTS } from './shots.mjs';

const BASE = process.env.LKDV_BASE ?? 'http://127.0.0.1:4000';
const [outDir = 'shots', filter] = process.argv.slice(2);
const only = filter ? new RegExp(filter) : null;
fs.mkdirSync(outDir, { recursive: true });

const HIDE_CSS = 'nextjs-portal,.lkdv-discover-island-host{display:none!important}*{caret-color:transparent!important}';

/** Rectangles des blocs visibles (cartes à fond + rayon, boutons, images, canvas). */
function collectRects() {
  const out = [];
  const vw = innerWidth, vh = innerHeight;
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 18 || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) continue;
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const bg = cs.backgroundColor;
    const filled = !(bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') || cs.backgroundImage !== 'none' || (cs.backdropFilter && cs.backdropFilter !== 'none');
    const tag = el.tagName;
    if (!(filled && rad >= 6) && !['IMG', 'CANVAS', 'BUTTON', 'A', 'svg'].includes(tag)) continue;
    const txt = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('alt') || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    out.push({ x: r.left, y: r.top, w: r.width, h: r.height, r: rad, tag, txt });
  }
  return out;
}

const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-webgl'] });
const results = {};
for (const s of SHOTS) {
  if (only && !only.test(s.name)) continue;
  const dsf = s.dsf ?? 3;
  const ctx = await browser.newContext({
    viewport: { width: 430, height: 932 }, deviceScaleFactor: dsf, isMobile: true, hasTouch: true,
    locale: 'fr-FR', timezoneId: 'Europe/Paris',
    geolocation: { latitude: 45.9237, longitude: 6.8694 }, permissions: ['geolocation'],
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
  if (process.env.LKDV_SESSION && s.auth !== false) {
    const cookies = JSON.parse(fs.readFileSync(process.env.LKDV_SESSION, 'utf8'));
    await ctx.addCookies(cookies.flatMap((c) => [c, { ...c, domain: 'localhost' }]));
  }
  await ctx.addInitScript((css) => {
    try { localStorage.setItem('lkdv_cookie_consent', JSON.stringify({ necessary: true, analytics: false, marketing: false, version: '1' })); } catch {}
    addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); });
  }, HIDE_CSS);
  const page = await ctx.newPage();
  try {
    await page.goto(BASE + s.route, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {});
    await page.waitForTimeout(s.wait ?? 6000);
    if (s.before) { await s.before(page); await page.waitForTimeout(s.settle ?? 2500); }
    const shoot = async (file) => {
      await page.screenshot({ path: `${outDir}/${file}.png`, timeout: 120000 });
      fs.writeFileSync(`${outDir}/${file}.rects.json`, JSON.stringify({ dsf, rects: await page.evaluate(collectRects) }));
    };
    await shoot(s.name);
    if (s.seq) {
      for (let i = 0; i < s.seq.n; i++) {
        await s.seq.step(page, i);
        await page.waitForTimeout(s.seq.settle ?? 900);
        await page.screenshot({ path: `${outDir}/${s.name}_${String(i).padStart(2, '0')}.png`, timeout: 120000 });
      }
    }
    results[s.name] = page.url();
    console.log('OK  ', s.name.padEnd(16), page.url().replace(BASE, ''));
  } catch (e) {
    console.log('FAIL', s.name, String(e).split('\n')[0].slice(0, 180));
  }
  await ctx.close();
}
await browser.close();
