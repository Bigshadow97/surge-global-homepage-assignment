# Final compliance audit

**Audited 10 November 2026. Overall: PARTIAL — functional implementation, but submission blockers remain.** All three pages of [assignment.pdf](../assignment.pdf) were read before auditing. Its requirements take precedence over optional polish.

- Source: [Bigshadow97/surge-global-homepage-assignment](https://github.com/Bigshadow97/surge-global-homepage-assignment), `codex/complete-homepage-assignment`, local HEAD and remote branch both **`2f5b9448a1eb66d8ad0674ec120c33b04bebda69`**. Production SHA is user-reported; Railway deployment metadata was not available to independently bind the running deployment to that SHA.
- [Production homepage](https://surge-global-frontend-production.up.railway.app/): HTTP **200**, real content/images and working motion verified. [Reference](https://nota.uprock.pro/): inspected live at desktop/mobile sizes, with existing `docs/reference/` screenshots retained unchanged.
- **Original read-only audit:** no production forms submitted, CMS content changed, accounts/invitations created, seed executed, infrastructure changed or deployment performed. Browser POST requests were blocked during that inspection. Its documentation/evidence-only scope is historical; the subsequently authorized local implementation is recorded below. Nothing was committed, pushed or deployed.

`PASS` means the stated scope has evidence. `PARTIAL` means incomplete compliance or verification. `FAIL` means a demonstrated unmet requirement. `NOT VERIFIED` means no sufficient evidence; it does not assert that the item does not exist.

## Authorized local implementation follow-up — not deployed

The original **18 tracked modified files**, plus new implementation/test/evidence files, were reviewed on `codex/complete-homepage-assignment`. Local HEAD/production baseline remains `2f5b944`; the working-tree fixes below are **not** evidence that production has changed. The requirement matrix later in this document remains the baseline production assessment.

| Current source check | Result | Evidence / scope |
| --- | --- | --- |
| Contributor interaction | **PASS** | `frontend/src/components/homepage/ContributorPopover.tsx` and `HomepageView.tsx`: CMS names/links, optional CMS trigger/close labels with existing CMS-label fallbacks, native dialog focus containment, close/Escape/outside dismissal and focus return. Browser checks at 320/390/768/1440px passed. |
| CMS-selectable hero frames | **PASS locally** | Optional `hero.animationFrames`; explicit published population; server `hero-media.ts` / `/api/motion/hero` create a versioned binary from 75 numbered WebP files. The original binary format, worker and packaged fallbacks remain. Exact original bytes were verified by unit tests. No CMS/S3/environment settings changed. |
| CMS-selectable product videos | **PASS locally** | New `shared.product-video` component exposes file/enabled/loop/play/pause labels on audience/card content. `hero-media.ts` resolves configured media origins; `ProductVideo.tsx` preserves viewport/reduced-motion handling and poster fallback. Disabling/removing a source clears the prior ready state. |
| Existing published-content compatibility | **PASS locally** | All new fields are optional. Legacy payloads keep the packaged hero/audience footage; the known body poster identifies legacy body footage. No seed/backfill/data replacement is required. Real local Strapi save/publish/populate checks passed in a disposable schema; original Homepage/users/tokens/submissions were unchanged. |
| Video independent of array position | **PASS** | `legacyBodyVideo()` uses known media identity; explicit video belongs to its CMS card component. Browser fixture moved the body card to the first position and successfully assigned different CMS footage. No `index === 3` video selection remains in application code. |
| All 75 painted poses, forward/reverse | **PASS locally** | Browser suite verifies **150 stops per mode** (0–74 and 74–0), in both legacy and CMS-selected modes; CMS mode uses one binary transfer and reuses its bounded server cache. Bad CMS source and missing worker/bitmap fallbacks also pass. This is functional pose verification, **not a physical 60 FPS certificate**. |
| CMS media change without frontend restart/deploy | **PASS in local fixture** | Changing published fixture file identity/pixels produced a new binary version and image bytes without rebuilding/restarting Next.js; stale-version requests return 409. Actual production publish/upload is **NOT VERIFIED** and was not attempted. |
| Notification contrast / existing controls | **PASS for fixed cases** | Description/close/placeholder now `#666` on white (about 5.74:1); validation and red hover treatment darkened. Browser suite passes local validation/error recovery/success, mobile anchors, gallery keyboard/thumbnails and reduced-motion network checks. Full WCAG/physical-device review remains unverified. |
| Real local form persistence/security compatibility | **PASS** | `tests/homepage-media.cjs` verifies unauthorized POST 403, invalid email 400, two concurrent valid POSTs 200 with **one PostgreSQL row**, and no public GET list. All writes are confined to a newly created localhost-only test schema which is then removed. No production forms submitted. |
| Dependency security | **PARTIAL** | CMS remains 29 affected packages (5 high/22 moderate/2 low), frontend's last audit 0. No compatible low-risk remediation was identified; no dependency/lockfile edits or forced upgrades. Same-major koa-body/koa-session/deepmerge options and available Strapi patch dependency differences were reviewed. See README and retained audit evidence. |
| Secrets / production / infrastructure | **PASS within checked scope** | No `.env`, credentials, Railway/S3/provider configuration or production data was edited. Test process settings are ephemeral. Known-secret scan covers changed text/docs and built public JS; staging remains empty. No commit/push/deploy occurred. |

All requested commands passed (exit 0):

| Command | Result |
| --- | --- |
| `npm --prefix frontend run typecheck` | **PASS** |
| `npm --prefix frontend run lint` | **PASS**, zero-warning policy |
| `npm --prefix frontend run test:motion` | **PASS, 15/15** |
| `npm --prefix frontend run build` | **PASS** |
| `npm --prefix cms run typecheck` | **PASS** |
| `npm --prefix cms run build` | **PASS** |
| `node tests/storage-config.cjs` | **PASS**, no remote bucket calls |
| `node tests/homepage-seed.mjs` | **PASS**, no seed execution |
| `node tests/homepage-media.cjs` | **PASS**, real isolated local Strapi/PostgreSQL/HTTP checks |
| `node frontend/scripts/final-fixes-browser.cjs --playwright <existing module> --chrome <executable>` | **PASS**, local-only integration fixture, no browser page errors |

Local evidence: [browser checks](qa/final-fixes/verification.json), [desktop contributor panel](qa/final-fixes/contributors-1440.png), [mobile contributor panel](qa/final-fixes/contributors-390.png), [resumed command/security summary](qa/final-fixes/final-verification.json). [Exact relevant-file staging list](qa/final-fixes/commit-paths.txt) excludes unrelated `cors.json`, secrets and build outputs. Source files are grouped in that list; no files were staged automatically.

**Production compatibility assessment:** the source is backward-compatible in local tests. Deploy CMS first, then frontend through the existing services. Strapi's normal startup synchronization creates optional schema additions; no manual production data migration/seed is needed or was executed. Take the normal database backup before an approved release. Do not describe this as a zero-schema-change release or a verified production deployment. See [owner-controlled release steps](../README.md#owner-controlled-release-steps-not-executed).

**Remaining submission blockers:** approved release and production checks; actual CMS admin URL/three reviewer accounts; GitHub reviewer access; controlled production form/publishing/persistence verification; actual <10-minute recording; deadline acceptance and email delivery. The original visual differences and unresolved dependency findings remain. Optional frames/videos are not automatically uploaded/assigned in production.

## Baseline submission blockers and requirement matrix

PDF references below refer to its printed three-page document. Paths are repository-relative to `surge-global-homepage-assignment/`; source paths identify actual implementation, not proof of production writes.

| Requirement | Result | Evidence / remaining action |
| --- | --- | --- |
| **GitHub public or shared with all three reviewers** — p2 | **FAIL** | Repository is private. Read-only GitHub API returned **one collaborator, the owner; zero pending invitations**. Share with the three reviewers or make public after a final secret review. |
| **Valid production form submission saved in Strapi** — p1 | **NOT VERIFIED** | Write path exists, but no production POST/storage inspection was authorized. A success UI alone would not prove storage. Owner must perform one controlled registration and inspect its saved Strapi row. |
| **Actual Strapi admin URL and reviewer logins** — p2 | **NOT VERIFIED** | README has local admin URL/instructions, but no verified public production admin URL or authenticated production admin session was available to this audit. Supply the actual URL; do not infer a service domain. |
| Admin account: `kavinda.kobbekaduwe@surge.global` — p2 | **NOT VERIFIED** | README lists the required email; no account/login evidence. Owner must verify the administrator-panel account and securely deliver access. |
| Admin account: `kavisha@surge.global` — p2 | **NOT VERIFIED** | Same verification required; a Users & Permissions end-user account does not satisfy this. |
| Admin account: `samith@surge.global` — p2 | **NOT VERIFIED** | Same verification required; verify Homepage, Media Library and submission access. |
| **Screen recording under 10 minutes showing the actual Railway project/components** — p2 | **NOT VERIFIED** | `docs/railway-walkthrough.md` is an **8:30 script**, not a recording. No recording file or actual recording URL was found in project documentation. |
| **Original deadline: 16 September 2026, 09:00 Sri Lanka** — p1 | **FAIL** | Audited commit timestamp is 10 November 2026. Original-deadline compliance is impossible for this revision; revised acceptance/deadline needs written confirmation. |
| Submit through the original email thread — p2 | **NOT VERIFIED** | Email submission/delivery was not inspected or performed. Include actual frontend/admin/repository/recording links and secure access instructions. |
| Last commit and deployment before the accepted deadline — p2 | **NOT VERIFIED** | Remote source SHA verified; deployment SHA/time and revised deadline not verified. Under the original PDF deadline this revision fails. |
| Only reference homepage rebuilt — p1 | **PASS** | `frontend/src/app/page.tsx` renders the homepage. Health/submission routes are service APIs, not unrelated content pages. |
| Frontend framework of choice — p1 | **PASS** | `frontend/package.json`: Next.js App Router 16.4.5, React 19.3.0, TypeScript. Framework rationale in README. |
| Self-hosted Strapi implementation — p1 | **PASS** | `cms/package.json`: Strapi 5.61.0; `cms/config/`, content schemas and service manifest exist; CMS production build passed. Actual production admin/runtime access is separately unverified above. |
| Hosting on Railway — p1 | **PARTIAL** | Live frontend is reachable on its Railway domain. `frontend/railway.json` and `cms/railway.json` configure separate services. Backend/database project canvas and actual service settings were not inspected. |
| GitHub-linked Railway signup / $5 trial guidance — p1 | **NOT VERIFIED** | Account signup/billing history is outside repository evidence; no billing or account changes attempted. |
| Match reference closely at every screen size — p1 | **PARTIAL** | Live desktop/mobile screenshot and computed-style comparisons show close hero/modal styling but differences listed below. Overflow checks passed at nine widths; every device/browser/breakpoint cannot be claimed verified. |
| Recreate every reference interaction — p1 | **PARTIAL** | Hero, scene motion, menus, order dialog and carousel controls work. **Reference contributor popover is missing**: production prints contributor links inline. Original preloader and character/transition timing also differ. |
| Reference form present and validates — p1 | **PASS** | `frontend/src/components/homepage/NotificationForm.tsx`, `frontend/src/lib/email.ts`, `frontend/src/app/api/notifications/route.ts`, and CMS controller validate email. Pending/success/error copy comes from CMS. This is code verification, not a production submission test. |
| All headings, descriptions, navigation, links and prices editable — p2 | **PASS** | `frontend/src/components/homepage/HomepageView.tsx` reads these from `page`; price/currency/order label come from `page.product`. `cms/src/components/` models those fields. Live `$300` matches inspected reference. |
| All homepage images/media editorially controlled; nothing hardcoded — p2 | **PARTIAL** | CMS still images are dynamic, but product frame sequence and two videos are fixed frontend assets and can override CMS posters. See the hardcoding assessment below. Strict all-media compliance remains incomplete. |
| SEO editable through Strapi — p2 | **PASS** | `cms/src/components/shared/seo.json` and `frontend/src/app/page.tsx:9` cover title, description, canonical and social metadata/image. Required noindex overrides editorial choices. |
| Editor-friendly structured reusable components/repeatables; no one-field rich text — p2 | **PASS** | Homepage single type + **19 components**. Repeatable navigation, specifications, cards, feature/gallery items, credits/contributors. `cms/src/api/homepage/content-types/homepage/schema.json`; no giant rich-text field. Actual reviewer editing permissions remain unverified. |
| Published changes appear live without code redeployment — p2 | **PARTIAL** | `frontend/src/app/page.tsx:7` forces dynamic rendering; `frontend/src/lib/strapi.ts:40` uses `no-store`; `frontend/src/lib/homepage.ts` memoizes only within a request. CMS controller reads `status: 'published'`. Prior local publishing tests are documented; no production edit/publish/revert was performed in this audit. |
| Uploaded media survives redeployments — p2 | **PARTIAL** | S3 provider/production persistence guard configured; live CMS images loaded with signed bucket URLs. This proves delivery, not survival after redeployment. Actual S3/PostgreSQL persistence evidence is still required. |
| Working live frontend URL delivered — p2 | **PASS** | Production URL above returned 200 with homepage content on desktop/mobile. `/api/health` returned 200. |
| README: framework and rationale — p2 | **PASS** | `README.md` → “Architecture and framework choice.” |
| README: local setup/run commands — p2 | **PASS** | `README.md` → “Local setup,” separate frontend/CMS commands and environment examples. Builds rerun; a clean-machine install/start was not repeated. |
| README: Strapi content model — p2 | **PASS** | Root README content-model section, linked historical model notes, actual schema files agree on 19 components. Historical Phase 3 descriptions are explicitly historical. |
| README: key trade-offs — p2 | **PASS** | `README.md` → trade-offs; corrected stale motion description to the existing frame/worker implementation and documented the CMS-media limitation. |
| README: future improvements — p2 | **PASS** | Future work covers further visual/browser QA, security/operational improvements. Does not substitute for outstanding mandatory deliverables. |
| README: AI tools used and purposes — p1–2 | **PASS** | AI disclosure names OpenAI Codex and its analysis/implementation/modelling/debugging/documentation purposes; Playwright/Chrome and PDF tools also disclosed. |
| Own code; no copied reference HTML/CSS/JS or cloning/export tools — p2 | **PARTIAL** | Reviewed source is a distinct typed React/CSS Modules implementation; README discloses original implementation and permitted media reuse. No cloning/export tooling identified in manifests/scripts. Authorship and historical tool use cannot be independently proven by a current-tree audit. |
| Reference images may be reused — p2 | **PASS** | `cms/data/reference-media.json`, seed media manifest and local/reference motion assets preserve permitted reference media separately from application code. No reference HTML/CSS/JS copied during this audit. |
| Noindex; requested nofollow — p2 | **PASS** | **Live** meta `robots="noindex, nofollow"` AND HTTP `X-Robots-Tag: noindex, nofollow` on both viewports. `frontend/next.config.ts`, `frontend/src/app/layout.tsx`, `frontend/src/app/page.tsx`. `/robots.txt` is 404; that does not negate these directives or fail the PDF requirement. |
| Respect ownership / keep use within assignment — p2 | **PASS** | README states reference ownership and assignment-only use, and includes font licenses in `frontend/public/fonts/`. No unrelated product pages found. |
| Keep live until round closes, then take down — p2 | **NOT VERIFIED** | README records responsibility; future availability/takedown cannot be verified now. Assign an owner. |
| Explain/own submitted code; shortlisted 30-minute walkthrough — p1, p3 | **NOT VERIFIED** | README/architecture aid review; the candidate must be able to explain the implementation and trade-offs personally. The 30-minute review is separate from the <10-minute submission recording. |

## Design and interaction comparison

Live samples: desktop **1440×900**, mobile **390×844**. Production overflow checked at **320, 390, 600, 768, 900, 901, 1100, 1440 and 1920px**; none observed. These are Chromium/emulation checks, not physical-phone or Safari certification.

| Homepage area | Result | Verified comparison / difference |
| --- | --- | --- |
| Header, brand, navigation and ordering | **PARTIAL** | Correct overall arrangement, CMS links/price and mobile menu. Hero heading font is Instrument Serif **96.048px** on both desktop sites; Inter used for UI. Mobile background/spacing and header details differ slightly. |
| Hero product and exit transition | **PARTIAL** | Production painted poses **0 → 17 → 36 → 57 → 74 → 43 → 9 → 0**, with requested/painted poses matching sampled stops. Reference uses the same product framing family; exact intermediate scroll timing/wipe geometry not matched exhaustively. Reference percentage preloader is absent. Mobile uses a still hero, consistent with inspected reference framing. |
| Specifications | **PARTIAL** | Three groups/rows and product visual present; sticky scene/wipe implemented. Production title 100px vs reference 96.048px desktop; **64px vs 73.125px mobile**. Group headings 18.72px vs about 22px. |
| Handwriting statement and audience groups | **PARTIAL** | Statement, three groups and nib footage present. Paragraph/character reveal treatment, spacing and video framing differ; production uses simpler reveal behavior. Audience label 13px vs reference about 16px desktop/17px mobile. |
| “Works with smart paper” + four panels | **PARTIAL** | All four panels, images/copy and controls present. Production feature arrow advanced **3/4 → 4/4**; panels use pinned crossfades. Mobile art direction/crops differ from original portrait compositions. Production adds visible arrow/counter controls. |
| “Inside the box” + three items + statement | **PARTIAL** | All structural pieces present, including stripe reveal. Exact whitespace, item image composition and stripe timing differ. |
| Four product detail cards | **PARTIAL** | Cards/labels/rounded shapes and body footage present; badge placement, crops, grid proportions and typography differ. Video assignment depends on the fourth array position. |
| Five-colour gallery | **PARTIAL** | Desktop/mobile arrow navigation works. Thumbnail selected **5/5**, keyboard Left moved **4/5**. Caption layout, extra thumbnails/arrows/counter and transition timing differ from reference. |
| Footer and contributor interaction | **FAIL** | Live reference “Builded by NōtaTeam” opens a dismissible contributor panel. `HomepageView.tsx` renders `builtBy` as plain text and contributors as inline links; no equivalent opener/panel exists. Footer proportions/credit layout also differ. |
| Notification dialog | **PARTIAL** | Both live sites open the “Stay ahead.” email modal. Production focuses email, returns focus, closes on Escape/backdrop and uses CMS states. Small type/spacing/input-rule differences remain. Production success/error/persistence were not exercised. |
| Mobile menu / anchors | **PASS** | Production menu opens/closes by Escape; clicking Specifications closes it and moves to `#specifications`. No missing in-page anchor IDs found. Reference menu screenshot remains in `docs/reference/mobile-menu.png`; exact animation equivalence is not certified. |
| Reduced motion and hover effects | **PARTIAL** | Reduced motion stopped videos and removed extended hero pinning; source disables transitions/reveals and respects the preference. Link scramble/hover code exists. Every original hover/stagger, touch gesture and preference/browser combination was not exhaustively matched. |

Measured document heights differ: **24,306 reference / 23,532 production px** desktop; **12,888 / 12,195 px** mobile. This is evidence of differing scene lengths/spacing, not a pixel-difference score. Fractional-scroll screenshots are not semantically aligned section screenshots; do not interpret a different panel at the same fraction as a missing panel.

## CMS, forms, security and architecture

| Check | Result | Evidence and limits |
| --- | --- | --- |
| CMS stills and optional mobile images | **PASS** | `cms/src/components/shared/image.json`, `frontend/src/components/homepage/CmsImage.tsx` expose/use desktop/mobile media, alt text and decorative flags. All **25 rendered image elements** loaded during each production traversal. |
| Draft isolation / token boundary | **PASS** | `cms/src/api/homepage/controllers/homepage.ts:8` forces published reads; `cms/src/utils/homepage-populate.ts` explicitly populates; `frontend/src/lib/strapi.ts` is server-only and sends a scoped bearer token. Production role/token configuration was not inspected. |
| Failure/missing content handling | **PARTIAL** | `frontend/src/lib/homepage.ts` catches unavailable/empty responses; `page.tsx` renders generic fallback; form shows CMS error/success copy. Full nested data is not runtime-schema validated, so malformed optional component structures could still fail rendering. No live outages induced. |
| Form storage path / duplicate protection | **PASS** | `frontend/src/app/api/notifications/route.ts` → private CMS create route → `cms/src/api/notification-submission/controllers/notification-submission.ts`. Lowercased email/idempotency unique indexes in `cms/src/utils/submission-limit.ts`; server validates again. This is implementation evidence only. |
| Form endpoint protection | **PASS** | Origin check, JSON requirement, 2KiB body limit, honeypot, timeouts, generic failures, private bearer policy with timing-safe comparison, HMAC client identity and DB-backed limits. CMS has no public submission-list route. Live GET on frontend endpoint returned **405**; no production POST attempted. |
| Production secret/edge configuration | **NOT VERIFIED** | Runtime matching secrets, scoped read-token permissions, explicit public Origin and trusted IP-header overwriting need dashboard/controlled verification. Source deliberately assumes the edge overwrites forwarded-IP headers; Origin is not authentication or complete bot prevention. |
| Separate frontend/CMS build/start services | **PASS** | Both `railway.json` files use `npm run build`, `npm start`, `/api/health`, restart policy. Both builds passed. Actual Railway root directories/deployment variable settings remain unverified. |
| PostgreSQL configuration and durability | **PARTIAL** | `cms/config/database.ts` enforces PostgreSQL; CMS health controller runs `SELECT 1`. Actual production DB service, volume, backups and private connectivity not inspected. Frontend `/api/health` checks the frontend itself, not CMS/DB readiness. |
| Persistent private S3 provider | **PARTIAL** | `cms/config/plugins.ts:42`, `cms/src/index.ts:6` configure/require production S3. `UPLOAD_BASE_URL` is optional and must be unset for private signing; `AWS_ACL=private` supported; `AWS_FORCE_PATH_STYLE=false` is default. Bucket endpoint/region configured via environment. Live media used signed S3-compatible URLs with **900-second expiry**; bucket privacy, permissions and post-redeploy durability not independently tested. |
| Known secrets / generated content in source | **PASS** | 232 tracked files checked; eight available local private env values checked against tracked text and **325 public frontend/admin JavaScript files: zero matches**. New documentation/evidence also checked. No tracked real `.env`, local DB, dependency/build directories or uploaded media, except `.gitkeep`. Staging area empty. This is not a complete Git-history/unknown-secret forensic scan. Unrelated untracked `cors.json` left untouched. |
| Dependency security | **PARTIAL** | Fresh `npm audit --omit=dev`: frontend **0**; CMS **29 affected packages: 5 high, 22 moderate, 2 low; 0 critical**. These are package counts, not distinct vulnerabilities or demonstrated exploits. See below. No dependency changes made. |
| Accessibility basics | **PARTIAL** | Native dialogs, semantic controls, form labels/alert/status, keyboard gallery controls, inactive-slide `inert`, visible focus and reduced motion present. No unnamed production buttons or broken anchors detected. Form `#777` text on white is about **4.48:1**, slightly below 4.5:1 for normal text (`interactions.module.css`). Full contrast/screen-reader/touch-target audit not completed. |
| Performance | **PARTIAL** | Worker decoding, two concurrent jobs, decoded frame/memory caps, cached geometry/shared rAF, offscreen video pause and lazy images are implemented. Live forward/reverse frames and both playing videos verified; reduced-motion videos paused. Existing local before/after profiling is in `frontend/PERFORMANCE.md`; **no live before/after FPS improvement or physical 60 FPS claim** is made by this audit. |

**Hardcoding distinction:** frame count/decoder paths, CSS, fonts and transition geometry are presentation machinery. `cms/data/homepage.json` is seed content subsequently stored/edited in Strapi, not a frontend fallback with hardcoded marketing copy. Prices, normal copy, navigation, stills and SEO are fetched from CMS. However, `frontend/public/motion/hero/000.webp` through `074.webp`/`hero.frames.bin`, `nib.mp4` and `body.mp4` contain actual product imagery. `HeroMotion.tsx`, `ProductVideo.tsx:22` and `HomepageView.tsx:81,110` select it in code; the fourth detail item gets body footage irrespective of editor reordering. Changing a CMS poster cannot replace the active footage. Under the PDF's strict all-content wording this needs an approved CMS-selectable media solution or explicit acceptance of the limitation. Operational unavailable text and English play/pause accessible labels are also literals; they are distinct from marketing/editorial copy.

**Dependency finding:** nested `zod@3.25.76` remains in `koa-body` and `koa-session`; the existing override to `zod@4.6.7` does not affect those 3.x instances. npm flags them under the [high-severity constrained-collection advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). Exploitability through this application's routes was not demonstrated. Other reported dependencies include React Router and tooling; [React Router advisory](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6) and [Hono server advisory](https://github.com/advisories/GHSA-rmxm-3fg6-px4f) were checked. The [sanitized npm audit results](qa/final-audit/dependency-audit.json) preserve affected package paths. Some npm suggestions involve incompatible major changes/downgrades: do not apply `npm audit fix --force` blindly. Review compatible upstream fixes separately with approval.

## Automated checks performed in the baseline audit

| Check | Result |
| --- | --- |
| `npm --prefix frontend run typecheck` | **PASS**, exit 0 |
| `npm --prefix frontend run lint` | **PASS**, exit 0, zero-warning policy |
| `npm --prefix frontend run test:motion` | **PASS**, **11/11**, 0 failed |
| `npm --prefix frontend run build` | **PASS**, exit 0, motion bundle packing included |
| `npm --prefix cms run typecheck` | **PASS**, exit 0 |
| `npm --prefix cms run build` | **PASS**, exit 0, admin build completed |
| `node tests/storage-config.cjs` | **PASS**, no remote bucket calls |
| `node tests/homepage-seed.mjs` | **PASS**, schema/mapping/preservation/retry fixtures; **not** a production seed execution |
| `npm audit --omit=dev` for each application | Frontend **PASS** (0); CMS **PARTIAL**, findings above; not a build failure |
| Read-only production browser/HTTP | **PASS for sampled checks**: 200, noindex, loaded images, menus/dialog/gallery/frames/video/reduced motion, widths above; zero production page JavaScript errors and zero HTTP ≥400 resource responses in initial traversals |
| GitHub metadata/collaborators/invitations/branch | Read-only API succeeded; owner-only access failure confirmed; SHA matches local HEAD |
| Production form, publish/revert, upload/redeploy persistence, reviewer login | **NOT RUN** — production writes/authentication outside authorized audit scope |

Initial reference inspection encountered its analytics/React errors; mobile inspection was retried using body readiness because the reference's desktop H1 is hidden on mobile. Reference UI/screenshots and the order dialog were subsequently inspectable. Browser write blocking also blocked third-party/locally injected security telemetry; those failures are not application failures. Video `ERR_ABORTED` entries during rapid traversal were followed by successful visible playback (`readyState=4`, no video errors, durations about 5.07/5.2s). No reference success/error submission or CAPTCHA flow was invoked.

Evidence: [sanitized browser observations](qa/final-audit/browser-results.json), [frame/HTTP observations](qa/final-audit/detail-results.json), [media/video/paper-control observations](qa/final-audit/final-browser-details.json), [mobile anchor/thumbnail/keyboard/dismissal observations](qa/final-audit/interaction-results.json), [verification summary](qa/final-audit/verification-results.json). Visual comparisons below have **reference on the left, production on the right**: [desktop hero](qa/final-audit/desktop-top-comparison.jpg), [mobile hero](qa/final-audit/mobile-top-comparison.jpg), [order dialog](qa/final-audit/order-comparison.jpg), [desktop fractional-scroll samples](qa/final-audit/desktop-scroll-samples.jpg), [mobile fractional-scroll samples](qa/final-audit/mobile-scroll-samples.jpg). [Reference contributor popover](qa/final-audit/reference-contributors.png) documents the missing interaction. Existing `docs/reference/` files were not changed.

## README and submission readiness

All six required README subjects and AI disclosure are present. During the original baseline audit, stale deployment/motion descriptions were corrected. The authorized follow-up now additionally documents the implemented media/dialog fixes, validation and CMS-first release steps. Historical local validation remains distinguished from production observations. Actual admin/recording links and access evidence still need to be supplied. A script/instructions do not satisfy completed delivery.

**Priority P0 — delivery/verification:** private repository inaccessible to reviewers; production form persistence unverified; actual admin URL/three logins unverified; recording unavailable to audit; accepted deadline and email submission unverified.

**Priority P1 — baseline implementation/security:** contributor popover and CMS motion/video selection were missing in `2f5b944`; the authorized source fixes above are locally verified and await release. Dependency findings remain unresolved. Do not describe the uncommitted fixes as live or the dependency findings as remediated.

**Priority P2 — polish/extended QA:** remaining type scale, whitespace, crops, footer/gallery controls and reveal timing; marginal text contrast; physical mobile/Safari/assistive-technology/performance checks. Do not let optional polish displace P0 tasks.

## Exact remaining manual checklist, in order

1. **Confirm the revised acceptance/deadline** in the original email thread; the PDF's September deadline has passed. Verify the intended Railway deployment SHA/time matches `2f5b944` or the final approved revision.
2. **Fix GitHub reviewer access:** in repository Settings → Collaborators, invite the three required reviewers using their confirmed GitHub identities/emails, or deliberately make the repository public after reviewing secrets. Check acceptance/access; do not assume an invitation equals working access.
3. **Record the actual production CMS admin URL.** Sign in privately and verify/create the three specified administrator-panel accounts with Homepage editing/publishing, media and submission access. Verify each account and deliver activation/login details securely, never in Git or the recording.
4. **With the owner's explicit approval for production writes**, submit one registration using an address you control. Confirm a saved matching row in Strapi, retry without creating a duplicate, and demonstrate invalid input plus success/error behavior. Do not treat HTTP success alone as storage proof; disclose failures. Agent did not perform this step.
5. **With approved production writes after release**, save a harmless Homepage change as Draft and verify it stays private; publish and refresh the frontend with no frontend deployment; restore/publish the intended value. Record the unchanged frontend deployment timestamp. Check text, price/link, image and SEO editability; configure/check the optional CMS footage fields only with approval.
6. **Inspect Railway read-only**: actual frontend/CMS root folders, build/start/health settings, environment variable names, private service networking, PostgreSQL service/volume and S3 bucket/provider. Reuse existing redeploy-persistence evidence if available. If absent, obtain separate approval for a controlled test upload/database record and redeploy check; do not redeploy merely to complete this audit.
7. **Review/release the locally verified P1 fixes** through the CMS-first sequence in README; do not repeat/recreate the implementation. Verify the actual deployed behavior and disclose unresolved dependency findings. No production release was performed by the agent.
8. **Record/share the actual <10-minute walkthrough** using `docs/railway-walkthrough.md`. Show actual Railway components/networking/variable names and verified CMS/form behavior; hide values, passwords, API keys, invitation links and unrelated registrations. Check recording duration, audio and link access in a signed-out session.
9. **Submit through the original email thread**: live frontend URL, verified admin URL and secure access instructions, accessible GitHub link/branch/final SHA, recording URL and honest remaining limitations. Publish the documentation update through your normal reviewed process if needed; this audit was not committed/pushed. Keep services up until the round closes and assign takedown responsibility.

**Readiness assessment:** builds and sampled live behavior are ready for review. Mandatory access, production-write verification and recording delivery prevent an evidence-backed “fully compliant / ready to submit” conclusion today. No remaining blocker was silently marked PASS.
