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
  ['vanoise-lac', '6.7600,45.3925', 14.4, 62, 55, 440, 432],
  ['vanoise-col', '6.7700,45.3900', 14.0, 62, 70, 440, 432],
  ['vanoise-bochor', '6.7500,45.3890', 14.1, 60, 40, 440, 432],
  ['ambient-vanoise', '6.7750,45.3800', 13.3, 72, 15, 860, 1860],
  ['ambient-lac', '6.7650,45.3850', 13.8, 70, 40, 860, 1860],
];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const only = process.argv.slice(2);
for (const [name, c, z, p, br, w, h] of SHOTS.filter((x) => !only.length || only.includes(x[0]))) {
  const page = await b.newPage({ viewport: { width: w / 2, height: h / 2 }, deviceScaleFactor: 2 });
  await page.goto(`${BASE}/tools/render.html?c=${c}&z=${z}&p=${p}&b=${br}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 90000 }).catch(() => console.warn('[imagery] délai dépassé', name));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80 });
  console.log('[imagery]', name);
  await page.close();
}
await b.close();
