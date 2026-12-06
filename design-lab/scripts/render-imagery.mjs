/**
 * Produit design-lab/public/imagery/*.jpg (vignettes et fonds d'ambiance) à partir des VRAIES tuiles :
 * orthophotos IGN (Licence Ouverte 2.0), Sentinel-2 cloudless 2016 (EOX, CC BY 4.0), relief Terrarium (AWS Open Data).
 * Prérequis : serveur du lab lancé (npm run lab:dev). Usage : node design-lab/scripts/render-imagery.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const out = resolve(dirname(fileURLToPath(import.meta.url)), '../public/imagery');
mkdirSync(out, { recursive: true });
const BASE = process.env.LAB_URL ?? 'http://localhost:4300';
// name, centre, zoom, pitch, bearing, largeur, hauteur
const SHOTS = [
  ['vanoise-lac', '6.7748,45.3975', 15.3, 55, 20, 440, 432],
  ['vanoise-col', '6.7910,45.3925', 15.0, 55, 340, 440, 432],
  ['vanoise-bochor', '6.7420,45.3880', 14.6, 50, 10, 440, 432],
  ['ambient-vanoise', '6.7750,45.3800', 13.3, 72, 15, 860, 1860],
  ['ambient-lac', '6.7650,45.3850', 13.8, 70, 40, 860, 1860],
];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, c, z, p, br, w, h] of SHOTS) {
  const page = await b.newPage({ viewport: { width: w / 2, height: h / 2 }, deviceScaleFactor: 2 });
  await page.goto(`${BASE}/tools/render.html?c=${c}&z=${z}&p=${p}&b=${br}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 90000 }).catch(() => console.warn('[imagery] délai dépassé', name));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80 });
  console.log('[imagery]', name);
  await page.close();
}
await b.close();
