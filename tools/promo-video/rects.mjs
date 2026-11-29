// Explore les rectangles DOM d'une capture : node rects.mjs <dir> <shot> [regex] [minW] [minH]
import fs from 'node:fs';
const [dir, shot, re = '.', minW = '60', minH = '30'] = process.argv.slice(2);
const { rects } = JSON.parse(fs.readFileSync(`${dir}/${shot}.rects.json`, 'utf8'));
const rx = new RegExp(re, 'i');
const seen = new Set();
for (const r of rects) {
  if (r.w < +minW || r.h < +minH || !rx.test(r.txt)) continue;
  const k = [r.x, r.y, r.w, r.h].map(Math.round).join(',');
  if (seen.has(k)) continue; seen.add(k);
  console.log(`${k.padEnd(20)} r${String(Math.round(r.r)).padEnd(3)} ${r.tag.padEnd(6)} ${r.txt.slice(0, 70)}`);
}
