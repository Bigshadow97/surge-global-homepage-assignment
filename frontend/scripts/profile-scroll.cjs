/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node/Chrome profiling CLI. */
// Chrome trace + rAF/Long Task metrics. No forms, credentials or CMS writes.
// Supply an existing Playwright installation; this script installs nothing.
const fs = require('node:fs');
const path = require('node:path');
const flags = Object.fromEntries(process.argv.slice(2).map((s, i, all) => s.startsWith('--') ? [s.slice(2), all[i + 1]?.startsWith('--') ? true : all[i + 1] || true] : null).filter(Boolean));
const { chromium } = require(flags.playwright || 'playwright');
const url = new URL(flags.url || 'http://localhost:3005');
if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw Error('Use an HTTP(S) URL without credentials.');
const output = path.resolve(flags.out || path.join(__dirname, '../.qa/performance'));
fs.mkdirSync(output, { recursive: true });
const mobile = flags.mobile === true;
const cpu = Number(flags.cpu || 1), repeats = Number(flags.repeats || 3);
const percentile = (array, q) => array.slice().sort((a, b) => a - b)[Math.min(array.length - 1, Math.floor(array.length * q))] || 0;
const clean = value => typeof value === 'string' && /^https?:\/\//.test(value) ? (() => { try { const u = new URL(value); return u.origin + u.pathname; } catch { return '[URL]'; } })()
  : Array.isArray(value) ? value.map(clean) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, /authorization|cookie/i.test(k) ? '[redacted]' : clean(v)])) : value;

(async () => {
  const browser = await chromium.launch({ executablePath: flags.chrome, headless: true });
  const results = [];
  try {
    for (let repeat = 0; repeat < repeats; repeat++) {
      const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'no-preference' });
      const page = await context.newPage();
      await page.addInitScript(() => {
        const stats = window.__scrollProfile = { active: false, raf: [], long: [], draws: 0, drawMs: 0, decodes: 0, decodeMs: 0, workerDecodes: 0, workerDecodeMs: 0, decodeActive: 0, peakDecodes: 0, bitmaps: 0, peakBitmaps: 0, rects: 0, canvasWrites: 0, selectionMutations: 0 };
        let previous;
        function sample(t) { if (stats.active && previous !== undefined) stats.raf.push(t - previous); previous = stats.active ? t : undefined; requestAnimationFrame(sample); }
        requestAnimationFrame(sample);
        new PerformanceObserver(list => { if (stats.active) for (const e of list.getEntries()) stats.long.push(e.duration); }).observe({ type: 'longtask', buffered: false });
        const draw = CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage = function (...args) { const t = performance.now(); const result = draw.apply(this, args); if (stats.active) { stats.draws++; stats.drawMs += performance.now() - t; } return result; };
        const rect = Element.prototype.getBoundingClientRect;
        Element.prototype.getBoundingClientRect = function () { if (stats.active) stats.rects++; return rect.call(this); };
        for (const name of ['width', 'height']) { const desc = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, name); Object.defineProperty(HTMLCanvasElement.prototype, name, { ...desc, set(value) { if (stats.active) stats.canvasWrites++; desc.set.call(this, value); } }); }
        if (window.createImageBitmap) {
          const decode = window.createImageBitmap;
          window.createImageBitmap = async (...args) => {
            const measured = stats.active, t = performance.now();
            if (measured) { stats.decodes++; stats.decodeActive++; stats.peakDecodes = Math.max(stats.peakDecodes, stats.decodeActive); }
            try { const image = await decode(...args); stats.bitmaps++; if (stats.active) stats.peakBitmaps = Math.max(stats.peakBitmaps, stats.bitmaps); return image; }
            finally { if (measured) { stats.decodeMs += performance.now() - t; stats.decodeActive--; } }
          };
          const close = ImageBitmap.prototype.close;
          ImageBitmap.prototype.close = function () { stats.bitmaps--; return close.call(this); };
        }
        const NativeWorker = window.Worker;
        window.Worker = class extends NativeWorker {
          constructor(...args) {
            super(...args);
            this.addEventListener('message', ({ data }) => {
              if (!data?.bitmap) return;
              stats.bitmaps++;
              if (stats.active) { stats.workerDecodes++; stats.workerDecodeMs += data.decodeMs || 0; stats.peakBitmaps = Math.max(stats.peakBitmaps, stats.bitmaps); }
            });
          }
        };
        new MutationObserver(records => { if (stats.active) stats.selectionMutations += records.length; }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-active'] });
      });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Performance.enable');
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
      await page.goto(url.href, { waitUntil: ['localhost', '127.0.0.1'].includes(url.hostname) ? 'networkidle' : 'domcontentloaded', timeout: 60000 });
      await page.locator('section[aria-labelledby="hero-title"]').waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(700);
      const geometry = await page.evaluate(() => ({ hero: document.querySelector('section[aria-labelledby="hero-title"]').getBoundingClientRect().height - innerHeight, page: document.documentElement.scrollHeight - innerHeight }));
      for (const scenario of ['hero', 'chapters']) {
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(150);
        const before = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
        const events = [];
        const collect = event => events.push(...event.value);
        cdp.on('Tracing.dataCollected', collect);
        await cdp.send('Tracing.start', { categories: 'devtools.timeline,v8,disabled-by-default-devtools.timeline.frame,toplevel,cc,gpu', options: 'record-as-much-as-possible' });
        await page.evaluate(() => { const s = window.__scrollProfile; for (const key of ['draws','drawMs','decodes','decodeMs','workerDecodes','workerDecodeMs','peakDecodes','peakBitmaps','rects','canvasWrites','selectionMutations']) s[key] = 0; s.raf = []; s.long = []; s.active = true; });
        const distance = scenario === 'hero' ? Math.max(300, geometry.hero * .78) : geometry.page;
        const speed = scenario === 'hero' ? (mobile ? 420 : 600) : (mobile ? 2500 : 4500);
        const start = performance.now();
        let reached = 0;
        // Wheel input is reliable in headless Chrome for both responsive viewports.
        for (const direction of [-1, 1]) {
          await cdp.send('Input.synthesizeScrollGesture', { x: mobile ? 190 : 720, y: mobile ? 650 : 700, yDistance: distance * direction, speed, gestureSourceType: 'mouse', preventFling: true });
          reached = Math.max(reached, await page.evaluate(() => scrollY));
        }
        if (reached < Math.min(distance, geometry.page) * .8) throw Error('Scroll gesture did not traverse its target; discard this run.');
        const elapsedMs = performance.now() - start;
        const stats = await page.evaluate(() => { window.__scrollProfile.active = false; return window.__scrollProfile; });
        const after = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
        const completed = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
        await cdp.send('Tracing.end'); await completed;
        cdp.off('Tracing.dataCollected', collect);
        fs.writeFileSync(path.join(output, `${repeat}-${scenario}.trace.json`), JSON.stringify(clean({ traceEvents: events })));
        const totals = {};
        for (const event of events) if (event.ph === 'X' && event.dur && ['Layout','UpdateLayoutTree','Paint','RasterTask','Decode Image','ImageDecodeTask','MinorGC','MajorGC','RunTask'].includes(event.name)) {
          const metric = totals[event.name] ||= { count: 0, totalMs: 0, maxMs: 0 }; metric.count++; metric.totalMs += event.dur / 1000; metric.maxMs = Math.max(metric.maxMs, event.dur / 1000);
        }
        const result = { repeat, scenario, mobile, cpu, elapsedMs, rafFps: stats.raf.length / (stats.raf.reduce((a,b)=>a+b,0) / 1000), medianMs: percentile(stats.raf,.5), p95Ms: percentile(stats.raf,.95), p99Ms: percentile(stats.raf,.99), over33ms: stats.raf.filter(x=>x>33.5).length, longTasks: stats.long.length, longTaskMs: stats.long.reduce((a,b)=>a+b,0), draws: stats.draws, drawMs: stats.drawMs, decodes: stats.decodes, decodeWallMs: stats.decodeMs, workerDecodes: stats.workerDecodes, workerDecodeWallMs: stats.workerDecodeMs, peakConcurrentDecodes: stats.peakDecodes, peakBitmaps: stats.peakBitmaps, rectReads: stats.rects, canvasSizeWrites: stats.canvasWrites, selectionMutations: stats.selectionMutations, scriptMs: (after.ScriptDuration-before.ScriptDuration)*1000, layoutMs: (after.LayoutDuration-before.LayoutDuration)*1000, styleMs: (after.RecalcStyleDuration-before.RecalcStyleDuration)*1000, heapMiB: after.JSHeapUsedSize/1048576, trace: totals };
        results.push(result); fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2));
        console.log(JSON.stringify(result));
      }
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
