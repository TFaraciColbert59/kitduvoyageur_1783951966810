#!/usr/bin/env node
/**
 * LKDV Tier-2 Mobile Benchmark Harness (Galaxy A55 / Redmi Note 13 Profile)
 *
 * Usage:
 *   node scripts/perf/benchmark-tier2.mjs --base=http://localhost:3001 --routes=/hub,/communaute,/messagerie,/compte
 *   node scripts/perf/benchmark-tier2.mjs --tier=1 --no-auth --routes=/connexion,/manifeste
 *
 * Profiles:
 *   --tier=2 (default, PASS/FAIL gate): 390x844 DPR 3, CPU 4x, 4G (9 Mbps down / 1.5 Mbps up / 70 ms RTT)
 *   --tier=1 (flagship):                390x844 DPR 3, CPU 1x, 5G/Wi-Fi (30 Mbps / 20 ms RTT)
 *   --tier=3 (trail low-end):           360x800 DPR 2, CPU 6x, Slow 4G (1.6 Mbps / 150 ms RTT)
 */
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const clean = arg.replace(/^--/, '');
    const eq = clean.indexOf('=');
    return eq === -1 ? [clean, 'true'] : [clean.slice(0, eq), clean.slice(eq + 1)];
  }),
);

const BASE_URL = (args.base || 'http://localhost:3001').replace(/\/$/, '');
const TIER = Number(args.tier || 2);
const ROUTES = (args.routes || '/hub,/communaute,/messagerie,/compte,/explorer')
  .split(',')
  .map((r) => r.trim())
  .filter(Boolean);
const USE_AUTH = args['no-auth'] !== 'true';
const AS_JSON = args.json === 'true';

const PROFILES = {
  1: { name: 'Tier 1 (Flagship)', width: 390, height: 844, dpr: 3, cpuRate: 1, downKbps: 30000, upKbps: 10000, rttMs: 20 },
  2: { name: 'Tier 2 (Galaxy A55 / Redmi Note 13)', width: 390, height: 844, dpr: 3, cpuRate: 4, downKbps: 9000, upKbps: 1500, rttMs: 70 },
  3: { name: 'Tier 3 (Galaxy A15 / Trail)', width: 360, height: 800, dpr: 2, cpuRate: 6, downKbps: 1600, upKbps: 750, rttMs: 150 },
};

const profile = PROFILES[TIER] || PROFILES[2];

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: profile.width, height: profile.height },
    deviceScaleFactor: profile.dpr,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; SM-A556B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  });

  if (USE_AUTH) {
    const authPage = await context.newPage();
    const res = await authPage.request.post(`${BASE_URL}/api/auth/demo`, { data: {} });
    if (!res.ok()) {
      console.error(`[benchmark-tier2] Demo auth failed (${res.status()})`);
    }
    await authPage.close();
  }

  const results = [];

  for (const route of ROUTES) {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    if (profile.cpuRate > 1) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
    }
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: profile.rttMs,
      downloadThroughput: (profile.downKbps * 1024) / 8,
      uploadThroughput: (profile.upKbps * 1024) / 8,
    });

    await page.addInitScript(() => {
      window.__LKDV_BENCH__ = { lcp: 0, cls: 0, fcp: 0, longTasks: 0, tbt: 0 };
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (e.startTime > window.__LKDV_BENCH__.lcp) window.__LKDV_BENCH__.lcp = e.startTime;
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (!e.hadRecentInput) window.__LKDV_BENCH__.cls += e.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (e.name === 'first-contentful-paint') window.__LKDV_BENCH__.fcp = e.startTime;
          }
        }).observe({ type: 'paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            window.__LKDV_BENCH__.longTasks += 1;
            if (e.duration > 50) window.__LKDV_BENCH__.tbt += e.duration - 50;
          }
        }).observe({ type: 'longtask', buffered: true });
      } catch {
        // Ignore unsupported observers
      }
    });

    const reqCounts = new Map();
    const failedReqs = [];
    const consoleErrors = [];
    let jsBytes = 0;
    let cssBytes = 0;
    let imgBytes = 0;

    page.on('request', (req) => {
      const key = `${req.method()} ${req.url()}`;
      reqCounts.set(key, (reqCounts.get(key) || 0) + 1);
    });
    page.on('response', async (res) => {
      const ct = res.headers()['content-type'] || '';
      const cl = Number(res.headers()['content-length'] || 0);
      if (ct.includes('javascript')) jsBytes += cl;
      else if (ct.includes('css')) cssBytes += cl;
      else if (ct.includes('image')) imgBytes += cl;
      if (res.status() >= 400) failedReqs.push(`${res.status()} ${res.url()}`);
    });
    page.on('requestfailed', (req) => {
      failedReqs.push(`FAIL ${req.url()} (${req.failure()?.errorText || 'aborted'})`);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const t0 = Date.now();
    try {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
      await page.waitForTimeout(2500);
    } catch (err) {
      failedReqs.push(`GOTO_TIMEOUT ${String(err.message || err).slice(0, 120)}`);
    }
    const wallMs = Date.now() - t0;

    const evalMetrics = () =>
      page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const ttfb = nav ? Math.round(nav.responseStart - nav.requestStart) : -1;
        const domNodes = document.querySelectorAll('*').length;
        const headings = document.querySelectorAll('h1').length;
        let visibleBlurs = 0;
        for (const el of document.querySelectorAll('*')) {
          const st = getComputedStyle(el);
          const bf = st.backdropFilter || st.webkitBackdropFilter;
          if (bf && bf !== 'none' && st.display !== 'none' && st.visibility !== 'hidden') {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
              visibleBlurs += 1;
            }
          }
        }
        let smallTargets = 0;
        for (const el of document.querySelectorAll('a,button,[role="button"],input,select')) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
            if (r.width < 44 || r.height < 44) smallTargets += 1;
          }
        }
        const imgs = [...document.querySelectorAll('img')];
        const missingAlt = imgs.filter((i) => !i.hasAttribute('alt')).length;
        const b = window.__LKDV_BENCH__ || { lcp: 0, cls: 0, fcp: 0, longTasks: 0, tbt: 0 };
        return {
          ttfb,
          fcp: Math.round(b.fcp),
          lcp: Math.round(b.lcp),
          cls: Number(b.cls.toFixed(3)),
          tbt: Math.round(b.tbt),
          domNodes,
          visibleBlurs,
          headings,
          smallTargets,
          missingAlt,
        };
      });

    let metrics;
    try {
      metrics = await evalMetrics();
    } catch {
      await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(1000);
      metrics = await evalMetrics();
    }

    let axeCritSer = -1;
    try {
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
      axeCritSer = axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').length;
    } catch {
      axeCritSer = -1;
    }

    const dupes = [...reqCounts.entries()].filter(([k, n]) => n > 1 && !k.includes('data:')).length;

    results.push({
      route,
      wallMs,
      ...metrics,
      jsKb: Math.round(jsBytes / 1024),
      cssKb: Math.round(cssBytes / 1024),
      imgKb: Math.round(imgBytes / 1024),
      dupes,
      failed: failedReqs.length,
      consoleErrors: consoleErrors.length,
      axeCritSer,
    });

    await page.close();
  }

  await browser.close();

  if (AS_JSON) {
    console.log(JSON.stringify({ profile, results }, null, 2));
    return;
  }

  console.log(`\n=== LKDV BENCHMARK — ${profile.name} (${BASE_URL}) ===`);
  console.log(
    'route              | TTFB  | FCP   | LCP   | CLS   | TBT   | DOM  | Blurs | <44px | H1 | Dupes | Err | Axe',
  );
  for (const r of results) {
    console.log(
      `${r.route.padEnd(18)} | ${String(r.ttfb).padStart(5)} | ${String(r.fcp).padStart(5)} | ${String(r.lcp).padStart(5)} | ${String(r.cls).padStart(5)} | ${String(r.tbt).padStart(5)} | ${String(r.domNodes).padStart(4)} | ${String(r.visibleBlurs).padStart(5)} | ${String(r.smallTargets).padStart(5)} | ${String(r.headings).padStart(2)} | ${String(r.dupes).padStart(5)} | ${String(r.consoleErrors + r.failed).padStart(3)} | ${String(r.axeCritSer).padStart(3)}`,
    );
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
