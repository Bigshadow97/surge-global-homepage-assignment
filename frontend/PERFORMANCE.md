# Scroll performance measurements

Measured 10 November 2026. Baseline: repository revision `31bc7a5`. After: the frontend working tree subsequently committed as `2f5b944`. These measurements were local; no Railway deployment was performed by the profiling workflow. The later read-only live checks are recorded in [the final audit](../docs/FINAL-COMPLIANCE-AUDIT.md) and are not a deployed before/after performance measurement.

The subsequent uncommitted CMS-media/contributor fixes preserve those worker/cache limits. Local functional tests verify all 75 painted poses forward and backward in both legacy and CMS-selected modes, plus one binary transfer/cache reuse. The optional CMS path adds bounded server-side assembly on its first request. The table below predates that path; it does not establish its cold-start latency, physical-device smoothness or production FPS. No new before/after performance measurement is claimed.

## Method and limits

Both local versions were built with `npm run build` and served with `npm start -- --port 3005`, using the same existing CMS configuration. Chrome 157.0.8103.39 ran headless through existing Playwright/CDP tooling on Windows. ANGLE reported AMD Radeon Graphics / Direct3D 11; other installed adapters were not selected. No profiling dependency was added to the application.

- Three independent browser contexts per condition, sequential runs, identical down/up gestures. Desktop: 1440×900, DPR 1. Responsive mobile: 390×844, DPR 2. CPU settings: native desktop and CDP 4× renderer throttling. Mobile uses wheel gestures in the emulated viewport; an initial touch-gesture attempt did not scroll and was discarded. The harness now rejects gestures that fail to traverse their target.
- Hero gesture: 78% of its sticky travel, 600px/s down then up (~5.7s). Full-page gesture: bottom and back at 4500px/s desktop (~10.1s), 2500px/s mobile (~9.1s). Fonts and initial page requests settled before sampling; remaining frames and below-fold images were not artificially preloaded by the profiler.
- Medians below are medians of the three per-run results. Frame intervals come from an independent requestAnimationFrame sampler; long tasks from PerformanceObserver. Script/style/layout time comes from CDP Performance metrics. Traces include paint, raster, GC and compositing events. Instrumentation is present on both versions; it adds overhead.
- **rAF FPS is not physical presented FPS or unique pen-pose FPS.** This headless environment has an approximately 300Hz frame clock. Source poses are the unchanged 75-frame sequence. CPU throttling models the renderer, not every worker/GPU/OS thread. These results demonstrate local responsiveness/headroom, not a hardware-independent 60 FPS guarantee. No physical phone/Safari or post-deployment after measurement was performed.

## Before / after

| Condition | rAF FPS | p95 interval | p99 interval | Long tasks across three runs |
| --- | ---: | ---: | ---: | --- |
| Desktop hero, native CPU | 273.3 → 297.5 | 6.7 → 3.4ms | 6.7 → 3.5ms | 0,0,0 → 0,0,0 |
| Desktop hero, 4× CPU | 45.7 → 238.3 | 43.2 → 6.7ms | 53.3 → 10.0ms | 0,0,0 → 0,0,0 |
| Desktop full page, 4× CPU | 215.0 → 248.7 | 6.8 → 6.7ms | 26.6 → 16.6ms | 0,0,0 → **1,0,0** |
| Mobile viewport full page, 4× CPU | 272.8 → 281.4 | 6.6 → 3.4ms | 10.0 → 10.1ms | 0,0,0 → 0,0,0 |

The one optimized full-page long task lasted **59ms**. Its trace shows `ProxyMain::BeginMainFrame` waiting approximately 50ms in `LayerTreeHost::WaitForCommitCompletion`. This is an observed compositor-commit wait, not proof that all GPU stalls have been eliminated. Long-task counts did not generally improve, and mobile p99 did not improve; no such claim is made.

| Work per matched gesture | Before | After |
| --- | ---: | ---: |
| Native desktop hero canvas draws | 1,534 | 148 |
| Native desktop hero geometry reads | 7,670 | 5 |
| Native desktop hero script / style time | 381.7 / 468.0ms | 187.2 / 0ms |
| 4× desktop hero geometry reads | 1,240 | 5 |
| 4× desktop hero main-thread / worker decodes | 137 / 0 | 0 / 138 |
| 4× desktop hero style recalculation | 399.3ms | 0ms |
| 4× full-page script / style / layout time | 1,402.8 / 497.0 / 43.5ms | 796.3 / 352.2 / 32.4ms |
| 4× full-page paint / aggregate raster-task time | 167.1 / 35.7ms | 155.0 / 33.5ms |
| 4× mobile full-page geometry reads | 12,385 | 85 |
| 4× mobile full-page script time | 1,324.5ms | 623.5ms |

Canvas dimension writes during measured gestures were **zero before and after**; resizing was not the measured baseline bottleneck. Carousel `data-active` mutation counts remained 28 in the desktop full-page runs: transitions were preserved rather than removed. The code now avoids redundant React setter calls, but production React commit counts were not instrumented, so no measured React-render percentage is claimed.

The native/4× full-page JavaScript heap stayed in roughly the same 4–5MiB range. Mobile post-run heap increased from roughly 4.0 to 5.2MiB, so no blanket memory-reduction claim is made. Native bitmap/GPU/video allocations are not represented by that number. Main-realm peak live transferred bitmaps remained 11 including transient arrivals. Explicit decoded-cache bounds are 10 frames and 64MiB (32MiB on devices reporting ≤4GiB RAM), plus at most two in-flight decodes. Encoded frames are capped at 2MiB. Total GPU resident memory was not directly measured.

## Bottlenecks and changes

1. **Redundant style invalidation and measurements.** Every scene previously read geometry and wrote mode/progress attributes on scroll. The hero propagated a changing CSS variable through its whole header/content subtree even while its exit wipe was inactive. One shared rAF coordinator now caches document geometry, refreshes it after actual layout changes, batches reads before writes, and updates only changed/visible scenes. Progress values are scoped to the relevant wipe/panel and frozen outside their changing ranges.
2. **Decode/resize and frame delivery.** The old path repeatedly fetched/decoded individual blobs on the main realm and waited for an exact target even while newer scroll positions arrived. A lazy worker now fetches/decodes/resizes asynchronously with two jobs maximum and transfers ImageBitmaps without copying pixel data. Direction-aware nearby preloading, obsolete-job cancellation and latest-target paint scheduling skip intermediate work during fast gestures. The closest completed pose may advance towards the target while its exact frame loads; it never overshoots and reverses. Repeated requests for the same painted frame do not redraw it.
3. **Production network observation.** A separate single 4×-throttled production observation recorded 147.6 rAF FPS but only 32 canvas draw calls during the hero gesture. This is not a controlled before/after comparison, and draw calls are not necessarily distinct poses. It shows why a high rAF clock alone does not prove smooth product motion. The first `networkidle` navigation timed out; the successful remote run used DOM readiness plus fonts/settling. No deployed-after improvement is claimed.
4. **Encoded asset bundle.** `pack-motion.mjs` creates a 1,312,264-byte bundle from the exact original WebP bytes; tests compare every embedded frame byte-for-byte. One transfer avoids 75 latency-sensitive round trips. Demand-loaded individual frames race the bundle for startup and remain a complete fallback. Encoded data is reused on reverse scroll. This increases early desktop transfer (~1.3MB) in exchange for predictable availability; mobile, reduced motion and Save-Data do not instantiate the worker or request the bundle. No frame quality or count was reduced.
5. **Paint/compositing.** White/black wipes now animate transforms rather than heights. The stripe reveal uses composited transform strips instead of repeatedly rasterizing a changing full-surface gradient mask. Layer hints apply only while scenes are visible. Moving specification-panel backdrop blur was replaced with a closely matching high-opacity tint, and small carousel-control blur was removed. Card shapes, copy, sequence, and transition effects remain. This is a minor translucency treatment change, not a claim of pixel-identical blur.
6. **Offscreen work.** Decoded hero images are released when the hero leaves view; encoded worker data remains bounded for reverse scrolling. Workers terminate when motion is disabled/unmounted. Existing videos still pause offscreen/when hidden, and mobile retains its original still hero, reveals, video and carousel interactions.

## Reproduce and inspect

Use an existing Playwright installation and Chrome binary; substitute their actual paths. Do not run multiple measurements in parallel.

```sh
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run test:motion
npm --prefix frontend run build
npm --prefix frontend start -- --port 3005
# Separate terminal, project root:
node frontend/scripts/profile-scroll.cjs --playwright /path/to/playwright --chrome /path/to/chrome --url http://localhost:3005 --cpu 4 --repeats 3 --out frontend/.qa/performance/recheck-desktop
node frontend/scripts/profile-scroll.cjs --playwright /path/to/playwright --chrome /path/to/chrome --url http://localhost:3005 --cpu 4 --repeats 3 --mobile --out frontend/.qa/performance/recheck-mobile
```

For native CPU use `--cpu 1`. Before measurements came from the separately built baseline revision, not a development server. Raw sanitized Chrome traces and JSON results are ignored under `.qa/performance/`; open `*.trace.json` in Chrome's Performance panel. Final report inputs are `before-desktop`, `before-desktop-4x`, `before-mobile-wheel-4x`, and `verified-desktop`, `verified-desktop-4x`, `verified-mobile-4x`. Earlier `after-*`/`final-*` folders are tuning experiments, not the final table. `summary.json` contains derived values. URL query strings/credentials are not retained in the trace output; do not publish arbitrary raw browser traces without reviewing them.

Validation: TypeScript, ESLint, 11 unit/asset tests and production build passed. Browser regression tests on the optimized production-mode local server passed all 75 exact poses, reverse scrolling, transform stripe reveal, gallery/keyboard controls, mobile layout/video pausing, reduced motion, Image.decode fallback, and bundle/frame failure recovery. No CMS integration, backend, database, S3, Railway or environment settings were changed. No forms were submitted. Physical-device and approved post-deployment measurements remain necessary.
