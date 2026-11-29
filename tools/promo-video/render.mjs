// Rendu image par image de index.html → MP4 (via ffmpeg), ou stills PNG de contrôle.
// node render.mjs <buildDir> <out.mp4>            → vidéo complète
// node render.mjs <buildDir> <outDir> stills 0.5,2.1  → PNG aux instants donnés
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [buildDir, out, mode, list] = process.argv.slice(2);
const TL = JSON.parse(fs.readFileSync(path.join(buildDir, 'timeline.json'), 'utf8'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: TL.width, height: TL.height }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('PAGEERR', e.message));
await page.addInitScript((tl) => { window.TIMELINE = tl; }, TL);
await page.goto('file://' + path.resolve(buildDir, 'index.html'));
await page.evaluate(() => window.ready);

if (mode === 'stills') {
  fs.mkdirSync(out, { recursive: true });
  for (const t of list.split(',').map(Number)) {
    await page.evaluate((t) => window.renderFrame(t), t);
    await page.screenshot({ path: path.join(out, `t${t.toFixed(3)}.png`) });
  }
} else {
  const N = Math.round(TL.duration * TL.fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(TL.fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await page.evaluate((t) => window.renderFrame(t), i / TL.fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 120 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
}
await browser.close();
