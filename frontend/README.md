# NŌTA frontend fidelity pass

Latest scroll optimization measurements, bottlenecks, limits and reproduction commands: [PERFORMANCE.md](PERFORMANCE.md). The 75-frame artwork is unchanged; production builds now generate its encoded transfer bundle automatically.

Historical frontend reconstruction notes below are preserved. The subsequent final fixes add optional Strapi media fields and a server-side binary delivery route; current scope/validation is documented in the [root README](../README.md#cms-animation-media-and-final-fixes). Existing dynamic reads, forms, noindex, Railway configuration and environment files are preserved. No deployment, commit or push was performed.

## Reference inspection and motion assets

Headless Chrome inspected the full reference scroll at 1440×900 and 390×844, plus the currently deployed homepage as a baseline. The desktop reference measured approximately 24,306px high; mobile approximately 12,888px. Screenshots sampled the hero, specifications, black block transition, audience section, product video, smart-paper chapters, box, product details, colour gallery and footer. Local QA captures are ignored under `.qa/`; the original `docs/reference/` images are unchanged.

The hero is **a pre-rendered 3D image sequence**, not an inspected live WebGL/Three.js model. Its 75 embedded WebP images were extracted as image assets from [the reference animation asset](https://nota.uprock.pro/f/0_refinedcover_03_09.json). No reference HTML, CSS, JavaScript, Lottie renderer or animation expressions were copied. `public/motion/hero/000.webp` through `074.webp` total 1,311,656 compressed bytes. The original metal reflections, perspective and changing geometry are scrubbed with scroll on a native canvas; there is no CSS rotation substitute and no 3D/animation dependency.

Reference footage is reused as decorative motion:

- `public/motion/nib.mp4` (3,057,902 bytes): [original nib clip](https://nota.uprock.pro/f/25824d842058045cd73c3feba327dd09_1920.mp4), audience section, plays on visibility.
- `public/motion/body.mp4` (3,275,760 bytes): [original body clip](https://nota.uprock.pro/f/7b66fa812d04f9c7075f91ef42d4dd53_1920.mp4), product detail, loops with an accessible pause control.

These assets ship as backward-compatible fallbacks. The final fixes add CMS-selected `hero.animationFrames` and reusable product-video fields; editors can replace active media after publishing without a frontend code deployment. The same binary format/worker/cache limits remain. Nothing automatically uploads these assets to Strapi/S3 or edits existing production content. Existing reference image reuse remains limited to this interview assignment.

## Behaviour and performance

- Desktop hero: sticky viewport, actual frame sequence, staggered white block exit and pinned navigation within the hero chapter. A lazy worker permits two decode jobs; the decoded cache is bounded by ten frames and 32/64MiB, with a separate 2MiB encoded cache. Canvas resolution is capped at 1.5× DPR and the native 1920px source width. The generated bundle avoids many latency-sensitive requests without changing image bytes. One shared scroll coordinator caches geometry, and unchanged frames are not redrawn. Bitmaps and requests are disposed on unmount; decoded offscreen frames are released. See the measured results in PERFORMANCE.md.
- Desktop specifications: pinned typography/product, rising specification panels and the black stepped transition. Smart-paper/colour chapters scrub with scroll and retain manual navigation; slides crossfade without removing accessible controls.
- Mobile: original CMS still hero, unpinned specifications, stacked layouts, touch navigation, responsive thumbnails, existing full-screen navigation/order dialog.
- Reduced motion disables pinning/scroll transitions and frame/video loading (apart from the static cover). Save-Data disables frame decoding and decorative videos. Videos load only on entering the viewport and pause when offscreen or the document is hidden. CMS stills remain as fallbacks when playback is unavailable.
- Carousel keyboard arrows, labelled progress/thumbnail buttons and inactive-slide `inert`/`aria-hidden` states are retained. The order form retains its existing validation and server integration. No public form submissions were sent during this pass.

## Verification

From the repository root:

```powershell
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run test:motion
npm --prefix frontend run build
```

Native `<picture>`/`<img>` is intentional for signed CMS URLs and art direction; that single Next lint recommendation is disabled. Other Next/TypeScript lint rules remain active.

Typecheck, lint, the motion test suite and the production build passed. The production dependency audit reports zero findings. The pinned Next ESLint tooling currently reports seven moderate development-only findings through its transitive `minimatch` dependency; ordinary `npm audit fix` does not resolve them within the compatible tree. No forced major dependency overrides were applied.

The final build also started locally in production mode: packaged first/last frames returned HTTP 200, MP4 byte ranges returned 206, noindex remained present, the unavailable-CMS page rendered, and both temporary QA route names returned 404. Known local frontend server secrets were absent from all 11 public JavaScript files. Temporary development/production servers started for this pass were stopped afterward.

Browser QA used a temporary, removed frontend fixture of the existing committed seed content because local Strapi was unavailable. Its media requests were intercepted only in the test browser; no environment variable, CMS service or production data was changed. Actual production content was not replaced with fixtures in the application. Tests passed for frame advancement, modal open/Escape, mobile navigation/anchor closing, feature controls, gallery thumbnails/keyboard controls, email validation without sending submissions, video lazy loading/offscreen pausing, reduced-motion network behaviour and no horizontal overflow at 320/390/768/1440px. No browser runtime errors occurred. The unavailable-CMS fallback was also observed on the ordinary local homepage.

Remaining differences: exact original scroll durations, stagger/character-reveal timing, image crops and every intermediate responsive state are not pixel-perfect or exhaustively verified. The available CMS mobile images differ from some reference-specific portrait feature assets. No 3D mesh was found/required for the observed hero: the supplied raster animation is the fidelity source. The [final audit](../docs/FINAL-COMPLIANCE-AUDIT.md) verifies the live homepage, image delivery and forward/reverse scroll poses read-only; it does not verify production CMS writes, the Railway deployment SHA or physical-device frame rates.

## Animation debugging follow-up

Verified against the working CMS-backed `http://localhost:3000` preview, without the earlier fixture. The normal sequence worked, but injecting one failed WebP request reproduced a permanent freeze: the old code updated its requested-frame diagnostic despite leaving the canvas pixels unchanged. The loader now retries individual frames, isolates persistent failures, reloads evicted frames on reverse scroll, closes stale resources and reports only the actual painted frame in `data-frame` (`data-requested-frame` tracks the target). Image.decode provides a fallback when ImageBitmap is absent; resizing without bitmap resize-option support is also handled. Reduced-motion/Save-Data changes cancel queued work and restore a non-pinned static hero.

Pinned scenes and carousels now refresh after document/element resizing, font loading and page restoration, using the actual CSS stage height. Offscreen carousel scroll events no longer reset manual selections. Reveal observers handle later-mounted content and live reduced-motion changes without leaving headings invisible. The missing box stripe reveal is now implemented with a scroll-controlled mask, disabled on mobile and reduced motion. The hero has a longer scroll range and the observed six-column white exit. These are original implementations; exact reference timings remain approximate.

Video play failures now expose a gesture-driven Play control rather than silently hiding playback. Expected AbortError events from pausing/unmounting are ignored, and stale preference/load events cannot reactivate video after reduction. Mobile keeps the reference's static hero and unpinned chapters; mobile reveals, controls and swipes remain functional.

Checks passed: TypeScript, ESLint, six motion/asset tests, production build, and automated Chrome checks for all 75 **painted** frames, reverse/LRU loading, injected transient/persistent asset failures, ImageBitmap absence, autoplay blocking/recovery, late-mounted reveal targets, layout-change refresh, mobile swipe/controls, box stripe progress, and live reduced-motion toggles. No unexpected motion HTTP failures or browser runtime errors were observed; injected 503/404 responses and development Strict Mode request cancellations were intentional. Reference desktop/mobile screenshots were refreshed for the hero, white wipe, pinned specifications and black wipe. No API tokens were logged and no form, CMS or production writes were performed. Physical Safari/iOS/Android devices and exact frame-for-frame reference timing remain unverified. `test:motion` uses Node 24's built-in type stripping for the dependency-free loader tests; its experimental API warning is non-fatal.
