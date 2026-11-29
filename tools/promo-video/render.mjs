// Rendu de index.html image par image (Chromium headless) → ffmpeg.
//   node render.mjs <build> cues <cues.json>            exporte les cues sonores déclarés par la composition
//   node render.mjs <build> stills <outDir> 1.5,9.2     images de contrôle
//   node render.mjs <build> video <out.mp4> [k/n]       vidéo (ou le k-ième de n segments, pour paralléliser)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [buildDir, mode, out, arg] = process.argv.slice(2);
const FPS = 60;
const read = (f, d) => (fs.existsSync(path.join(buildDir, f)) ? JSON.parse(fs.readFileSync(path.join(buildDir, f), 'utf8')) : d);
const CROPS = read('crops.json', {}), SEQ = read('seq.json', {});
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('PAGEERR', e.message));
await page.addInitScript(([c, s]) => { window.CROPS = c; window.SEQ = s; }, [CROPS, SEQ]);
await page.goto('file://' + path.resolve(buildDir, 'index.html'));
await page.evaluate(() => window.ready);
const DURATION = await page.evaluate(() => window.DURATION);

if (mode === 'cues') {
  const data = await page.evaluate(() => ({ bpm: window.BPM, duration: window.DURATION, cues: window.CUES }));
  data.cues.sort((a, b) => a.t - b.t);
  fs.writeFileSync(out, JSON.stringify(data, null, 1));
  console.log(`${data.cues.length} cues → ${out}`);
} else if (mode === 'stills') {
  fs.mkdirSync(out, { recursive: true });
  for (const t of arg.split(',').map(Number)) {
    await page.evaluate((t) => window.renderFrame(t), t);
    await page.screenshot({ path: path.join(out, `t${t.toFixed(2).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 85 });
  }
} else {
  const N = Math.round(DURATION * FPS);
  // « k/n » = k-ième de n segments égaux ; « a-b » = plage d'images explicite
  let f0, f1, k = 0, n = 1;
  if (/^\d+-\d+$/.test(arg || '')) [f0, f1] = arg.split('-').map(Number);
  else { [k, n] = (arg || '0/1').split('/').map(Number); f0 = Math.floor((N * k) / n); f1 = Math.floor((N * (k + 1)) / n); }
  f1 = Math.min(f1, N);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = f0; i < f1; i++) {
    await page.evaluate((t) => window.renderFrame(t), i / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((i - f0) % 300 === 0) console.log(`[${k}/${n}] ${i - f0}/${f1 - f0}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
}
await browser.close();
