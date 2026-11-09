# Historical Phase 1–3 analysis

Preserved implementation/reference findings. The root README contains current status and deployment instructions. Earlier blockers below describe past states.

## Phase 3 - Content modelling and homepage foundation

The current user-approved Phase 3 includes content modelling and integration originally proposed for Phase 4. The actual model below supersedes the provisional Phase 1 model; the reference findings/screenshots remain unchanged. No existing database was reset, no admin account replaced, and nothing deployed. An ignored local pre-schema backup was made at `tmp/backups/before-phase3.dump`.

### Implemented content structure

| Structure | Purpose |
| --- | --- |
| `api::homepage.homepage` single type | Draft & Publish; brand, navigation, product/price, hero, specifications, handwriting statement, audiences, features, box contents, details, gallery, notification copy, footer and SEO |
| `api::notification-submission.notification-submission` collection | Private registrations with unique email, fixed source, optional unique/private idempotency key and built-in timestamps; Draft & Publish disabled; email normalization lifecycle; **no Content API routes** |
| `shared.*` components (4) | Link, responsive image, brand and SEO |
| `content.*` components (6) | Text item, specification group, card, feature panel, gallery item and product/price |
| `layout.*` components (2) | Navigation and footer with repeatable links/credits |
| `sections.*` components (7) | Hero, specifications, audiences, features, box contents, gallery and notification/form copy |

Nineteen reusable components replace a large rich-text blob. Cards, specification groups/rows, navigation, feature panels and gallery items are repeatable. Responsive image components expose desktop/mobile uploads, contextual alt text and a decorative flag. SEO exposes title/description, canonical URL and social fields/image; noindex is enforced in code and cannot be disabled by an editor.

Product pricing is a component within this single homepage, shared by the header and ordering area; no extra product collection is necessary for one product. Notification form labels, validation messages and states are modelled, but form rendering/submission handling is deferred. The submission collection is available only through authenticated Strapi administration until a protected server-side creation flow is implemented.

### Data access and initial content

- `/api/homepage` exposes only `find`, requires authentication and uses an explicit nested-population allowlist. Its controller always selects **published** content, even if a caller supplies `status=draft`. Anonymous access remains disabled. There are no public homepage write routes.
- Next.js reads through server-only modules with a scoped token, `cache: 'no-store'`, a timeout and redirect rejection. Request-scoped React memoization shares the page/metadata read without caching between visitors. CMS errors or a missing/unpublished homepage produce a generic operational fallback; optional sections/images are omitted safely.
- All displayed reference copy, navigation, price, image URLs and SEO come from Strapi. Frontend literals are limited to operational unavailable states and presentation rules. Unsafe editorial link protocols and unapproved media origins are rejected.
- `cms/data/homepage.json` contains editable starter copy; `cms/data/reference-media.json` lists only explicitly permitted image assets. Eleven images were imported through Strapi's media upload service. Media is served from the local Strapi library, not hotlinked from the reference. No reference HTML/CSS/JavaScript was copied.
- Verified Inter and Instrument Serif fonts are hosted locally under `frontend/public/fonts/`; their SIL Open Font Licenses are included. Sources: [Inter](https://github.com/google/fonts/tree/main/ofl/inter), [Instrument Serif](https://github.com/google/fonts/tree/main/ofl/instrumentserif).

For a fresh configured database, from the project root:

```powershell
npm --prefix cms run seed:homepage -- --configure-frontend
```

The seed creates a **draft only when no homepage exists**, imports/reuses named reference images and never overwrites an existing homepage. With `--configure-frontend`, it creates a custom Content API token granting only `api::homepage.homepage.find` when the frontend token is empty, then writes it directly to ignored `frontend/.env.local` without printing it. Existing tokens are preserved. This is an explicit local command, not a startup/deployment hook. The script uses Strapi's CommonJS entry because the installed upstream ESM entry has a lodash named-export incompatibility.

The current local homepage has been published during verification and its original seeded title restored. Application secrets/database credentials were preserved. The new read token is stored locally and is not committed or included in client JavaScript.

### Editor steps and remaining scope

1. Open the running CMS admin at `http://localhost:1337/admin` and sign in with your existing administrator account.
2. In **Content Manager → Homepage**, expand the labelled components to edit copy, links, price, repeatable items, media and SEO. Upload/reselect images through Media Library and provide useful alt text.
3. Save changes as a draft, then **Publish** to update the public homepage. Refresh the frontend; no code build or deployment is required. Draft changes remain private.
4. Review the starter content and add the remaining original logo/mark, box-content and product-detail images through their existing media fields. These assets were not inferred from screenshots or replaced with fabricated images.
5. Keep Public-role permissions disabled. For manual token setup instead of the script, create a Custom Content API token with **Homepage → find** only and place it in `frontend/.env.local` as `STRAPI_API_TOKEN`; restart the frontend after changing environment variables.

The UI is a responsive **foundation**, not a completed visual/interaction replica. It uses the measured typography/palette, horizontal desktop/vertical mobile hero, desktop specification columns/mobile stacking, alternating feature sections and CMS-fed gallery/footer. The 900px layout breakpoint is an implementation choice, not a verified reference breakpoint. Native navigation/anchors are provided; reference animations, modal ordering, carousels, swipe and advanced menu behaviour are deliberately deferred. Gallery scenes currently render statically. Notification copy is present but there is no fake working form. Persistent production object storage remains Phase 4/6 work; local uploads are not a production persistence solution.

### Phase 3 verification

| Check | Actual result |
| --- | --- |
| Database/CMS | PostgreSQL 17.11, database `surge_strapi` reachable; CMS `/_health` 204 and `/admin` 200 |
| Schema/backend | Strapi typecheck and production build passed with both content types and 19 components registered |
| Frontend | Typecheck and production builds passed; dynamic homepage/metadata use real Strapi content |
| API boundaries | Anonymous homepage GET 403; authenticated unpublished GET 404; submission GET 404/POST 405; homepage write routes unavailable |
| Draft/publication | A new draft rendered the unavailable state; first publish rendered nested content/media; a saved draft edit remained hidden even with `status=draft`; publishing that edit appeared in the **same running production frontend without build/restart**; original seeded title restored and published |
| Seed safety | Rerun preserved existing content, document/publication timestamps, media and token configuration |
| Browser QA | Desktop 1440x900 and tablet 768x1024 loaded both fonts, with no broken loaded images/page errors. A 15px mobile overflow was found and fixed. Final desktop/tablet/mobile (390x844) checks passed at hero/specifications/features/order: no horizontal overflow, no page errors and noindex present |
| Token confidentiality | Read token absent from all 9 generated client JavaScript files; ignored local environment files remain untracked |
| Not exercised | Logged-in admin UI edit/publish clicks (publishing was verified through Strapi Document Service + real HTTP), actual form submissions, production storage/redeploy persistence and final reference interactions |

Existing Phase 2 CMS dependency-audit findings remain unresolved; no dependencies were added in Phase 3. AI used: Codex for schemas, original React/CSS, structured seed, integration/validation and documentation; existing Playwright/Chrome for local responsive QA. No cloning/export tools were used.

## Phase 2 setup - 9 November 2026

Scope: environment setup only. No homepage sections, homepage content types, forms, deployment or reviewer accounts have been implemented. Phase 1 findings and reference screenshots are preserved below.

### Installed versions and layout

- Runtime verified: Node.js 24.14.0, npm 11.9.0. `.node-version` files and application engine constraints select Node 24; direct dependency versions and separate npm lockfiles are pinned.
- `frontend/`: Next.js 16.4.5, React/React DOM 19.3.0, TypeScript 5.9.3; App Router, CSS Modules and global CSS. No Tailwind, external fonts or animation packages were added.
- `cms/`: Strapi 5.61.0, React/React DOM 18.3.1 for its admin panel, PostgreSQL driver `pg` 8.23.1, TypeScript 5.9.3. The applications have independent dependency trees, so their React versions do not conflict. SQLite and the optional Strapi Cloud plugin were removed from direct dependencies.
- The frontend homepage is temporarily a development-environment status page, not a reference homepage implementation. Its server-side probe calls Strapi's built-in `/_health` endpoint and handles unavailability. `/api/health` reports frontend process health independently of the CMS.
- `frontend/src/lib/strapi.ts` is marked server-only. The prepared content-fetch helper requires a server-held API token, forces `status=published`, uses `cache: 'no-store'`, rejects redirects, constrains resource names and sets a five-second timeout. No content endpoint/model is created in Phase 2. Published content integration and real publish verification belong to Phase 4.
- The setup page is dynamic and carries noindex/nofollow. With the uncached strategy, future published changes appear on the next frontend request/full refresh without a code deploy; already-open tabs are not pushed updates. Draft previews are not enabled.

### First local setup

Requirements: the Node/npm versions above and a supported PostgreSQL installation. Follow-up Windows checks found no PostgreSQL service/process, PATH tools, standard installation directory, uninstall entry or PostgreSQL installation registry key. Port 127.0.0.1:5432 refuses connections. No Docker is required or included.

For fresh installations, use the latest maintenance release of PostgreSQL 17 through the [official Windows download route (EDB installer)](https://www.postgresql.org/download/windows/). PostgreSQL 17 is the [Strapi-recommended database version](https://docs.strapi.io/cms/installation/cli). Select PostgreSQL Server and Command Line Tools, retain port 5432 and keep the administrator password private; pgAdmin is optional and StackBuilder is unnecessary for this project. No system software was installed by the agent. After installation, create the role/database using the commands below and set the role's password locally in `cms/.env`. Do not paste credentials into chat.

The earlier installation-discovery/connection blocker was resolved before Phase 3. Current verification confirms PostgreSQL 17.11 and the working Strapi dashboard on database `surge_strapi`; historical failed checks below describe the earlier setup state.

The current ignored `cms/.env` targets `127.0.0.1:5432`, database `surge_strapi`, with locally configured credentials. No password or credential-bearing URL is documented. Application secrets were preserved. The example commands below are for a fresh installation only; do not recreate or replace the existing database.

From the project root, using PowerShell:

```powershell
npm --prefix frontend ci
npm --prefix cms ci
Copy-Item frontend/.env.example frontend/.env.local
npm --prefix cms run setup:env
```

Copy the frontend example only on initial setup; preserve any existing local values. The CMS environment script creates `.env` with cryptographically random application secrets and refuses to overwrite an existing file. It does not create database credentials. Never regenerate application keys on each server start. Ignored local environment files already exist in this working copy; no secret values are documented or committed.

On an existing local PostgreSQL installation with an administrative `postgres` role, these commands create the application role/database (run once):

```powershell
createuser --host=127.0.0.1 --username=postgres --pwprompt surge
createdb --host=127.0.0.1 --username=postgres --owner=surge surge_homepage
```

Enter the new role's password interactively, then put that same value in `cms/.env` as `DATABASE_PASSWORD`. The database owner must be able to create tables in the public schema. If you already have a database, configure its actual credentials instead. These commands have not run here because the PostgreSQL tools/server are unavailable.

Start each application in a separate terminal, from the project root:

```powershell
npm --prefix cms run develop
```

```powershell
npm --prefix frontend run dev
```

Expected local endpoints after successful startup: frontend `http://localhost:3000`, CMS admin `http://localhost:1337/admin`, CMS readiness `http://localhost:1337/_health`. These are local development addresses, not deployed URLs. The admin registration screen is only available once the CMS can connect to PostgreSQL. No admin login has been created.

### Environment variables

The complete safe templates are `frontend/.env.example` and `cms/.env.example`.

| Application | Variables | Purpose |
| --- | --- | --- |
| Frontend | `STRAPI_URL` | Server-only CMS HTTP(S) origin, local or Railway private service origin |
| Frontend | `STRAPI_API_TOKEN` | Blank for the health probe; later a scoped read-only token for content. Never use `NEXT_PUBLIC_` for this secret |
| Frontend | `STRAPI_PUBLIC_URL`, `MEDIA_ORIGIN` | Optional public CMS origin for browser images and an exact allowed external storage origin; the public origin defaults to the fetch origin locally |
| CMS | `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `ENCRYPTION_KEY`, `JWT_SECRET` | Stable application secrets; generated locally by `setup:env`, supplied securely through service environment variables in production |
| CMS | `DATABASE_CLIENT` | Must be `postgres`; other database clients are explicitly rejected |
| CMS | `DATABASE_URL` | Optional connection string; takes precedence over host/port/name/user/password through the PostgreSQL driver |
| CMS | `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_SCHEMA` | Individual connection settings when no URL is supplied |
| CMS | `DATABASE_SSL`, `DATABASE_SSL_REJECT_UNAUTHORIZED`, `DATABASE_SSL_CA` | TLS options; certificate verification defaults to true. Enable TLS and configure a trusted CA when the connection requires it |
| CMS | `DATABASE_POOL_MIN`, `DATABASE_POOL_MAX`, `DATABASE_CONNECTION_TIMEOUT` | Small configurable connection pool and startup timeout |
| CMS | `HOST`, `PORT`, `PUBLIC_URL` | Bind address, runtime port and public CMS origin used by the admin build |
| CMS | `BROWSER`, `STRAPI_TELEMETRY_DISABLED` | Local/headless startup options |

### Checks and production commands

```powershell
npm --prefix frontend run typecheck
npm --prefix cms run typecheck
npm --prefix frontend run build
npm --prefix cms run build
```

After building, start each service in its own terminal with production environment variables:

```powershell
$env:NODE_ENV = "production"
npm --prefix cms start
```

```powershell
$env:NODE_ENV = "production"
npm --prefix frontend start
```

Railway preparation: select `/frontend` and `/cms` as separate service root directories, install with `npm ci`, build with `npm run build` and start with `npm start`. Both applications bind to `0.0.0.0` and respect the runtime `PORT`. Set each service's own environment variables; set CMS `PUBLIC_URL` to its eventual public HTTPS origin before its admin build, and frontend `STRAPI_URL` to its reachable CMS origin. Suggested later health checks are frontend `/api/health` (200) and CMS `/_health` (204 after successful boot). No Railway resources/configuration have been deployed. Production persistent media remains Phase 4/6 work; current local uploads are development-only and ignored by Git.

Actual verification results:

| Check | Result |
| --- | --- |
| Next.js installation and typecheck | Passed; typecheck generates Next route/environment types for clean checkouts |
| Next.js production build/start | Passed; dynamic setup route and health route built; production server started |
| Next.js development startup | Passed in follow-up verification using `npm --prefix frontend run dev -- --port 3000`; ready in 3.4 seconds, setup page and `/api/health` returned HTTP 200 with unavailable-CMS fallback |
| Frontend HTTP checks | Passed: health 200/no-store, setup page 200 with unavailable CMS fallback, noindex metadata |
| Uncached server-side connection | Passed against a temporary mock `/_health` returning 204; existing frontend changed to available on next request without rebuild. This was not a live Strapi connection |
| Strapi installation/typecheck | Passed after fixing PostgreSQL configuration typing |
| Strapi production build | Passed, including TypeScript compilation and admin panel bundle |
| PostgreSQL configuration smoke checks | Passed: compiled PostgreSQL-only config, URL precedence via `pg`, TLS certificate-verification default, rejection of SQLite |
| Actual PostgreSQL connection / Strapi production startup | Blocked: `ECONNREFUSED 127.0.0.1:5432`; Strapi exited. No database schema, working admin session or live frontend-to-Strapi integration verified |
| Follow-up CMS health/admin reachability | Both `/_health` and `/admin` on local port 1337 failed to connect. Startup remains blocked by absent PostgreSQL and unset database credentials; no repeated startup attempt was necessary |
| Post-installation discovery recheck | Installation reported by user, but not discoverable in this execution environment; CLI unavailable, port 5432 ECONNREFUSED. Awaiting installation path/service details. Local environment and secrets unchanged |
| Secret ignore rules | Passed: local env files, dependencies/build outputs ignored; both `.env.example` files remain trackable |
| Dependency audit | Frontend: 0 findings. CMS: 37 findings (2 low, 12 moderate, 23 high). Current Strapi dependency advisories need review before production; npm proposes incompatible framework changes for some findings, which were not forced |

Temporary mock/verification servers were stopped. Nothing was deployed. AI usage in this phase: Codex for package/configuration setup, server-side connection scaffolding, focused verification and documentation.

## Phase 1 analysis - 9 November 2026

No packages installed or implementation code written. `frontend/` and `cms/` are empty; the original README was empty. No AGENTS.md was found in the project file search. Follow-up visual inspection succeeded using the already-installed Playwright package with headless Chrome through the working shell fallback; the failing Windows browser runtime was not retried. Evidence is retained in `docs/reference/`.

### 1. Requirements checklist

The complete three-page `assignment.pdf` was extracted and each page visually inspected. The PDF takes precedence over this proposal.

- Rebuild only https://nota.uprock.pro/, matching all screen sizes and every interaction.
- Write original code. Reference images may be reused; reference HTML, CSS and JavaScript may not. No cloning or export tools.
- Validate and submit every reference form; save valid entries in Strapi.
- Manage all copy, images, links, pricing, navigation and SEO metadata in self-hosted Strapi. Use reusable components and repeatable items, not one large rich-text field.
- Publish CMS changes to the live frontend without a code deploy. Keep uploaded media across redeploys.
- Host on Railway, signing up using GitHub as requested by the PDF. The PDF mentions a $5 trial; availability and actual infrastructure costs remain unverified.
- Deliver a live frontend URL, Strapi admin URL and admin access for kavinda.kobbekaduwe@surge.global, kavisha@surge.global and samith@surge.global.
- Deliver a public GitHub repository or share it with those three reviewers.
- Supply a Railway infrastructure screen recording shorter than 10 minutes.
- Explain framework choice, local setup, content model, trade-offs, future improvements and AI tool usage in the README. Be prepared to explain every submitted line and walk through the build in a 30-minute interview.
- Add noindex. Keep the site live until the round closes, then take it down. Submit to the original email thread.
- The PDF deadline is Wednesday 16 September 2026, 9:00 AM Sri Lanka time. It is already past as of this analysis. Only the last commit and deployment before that deadline qualify under the stated PDF rule; a revised deadline needs confirmation from the assignment owner.

Additional user constraints: Next.js App Router and TypeScript; CSS Modules/global CSS; PostgreSQL; separate frontend/CMS Railway services; persistent Strapi-compatible object storage; secure server-side fetching; published/draft separation; accessible controls; graceful error/loading/missing states; duplicate/spam protection; environment-based secrets; health checks; no invented test or deployment results.

### 2. Homepage content inventory

Evidence: live text inventory plus viewport screenshots while scrolling at 1440x900 desktop and 390x844 mobile, and a 768x1024 tablet hero. The order below is visually verified at sampled scroll positions. Some screenshots capture transitions rather than settled states. No reference HTML, CSS or JS was saved or reused. A single full-page screenshot proved unreliable because much of the content appears during scrolling; use the viewport evidence instead.

| Area | Content recovered | Remaining inspection |
| --- | --- | --- |
| Header/navigation | White wordmark and four desktop links at upper left; white order panel with black symbol/button at upper right. Mobile/tablet: wordmark, central nine-dot menu icon and right-hand brand symbol, above a fine divider | Sticky behaviour; purpose of right-hand symbol |
| Hero/loading | Grey gradient; oversized horizontal silver pen pointing left on desktop; vertical downward pen on mobile/tablet. White, two-line serif heading bottom-left desktop and centred low on mobile. Percentage preloader reaches 100%. Scroll reveals the pen body with block-shaped wipes | Exact loading progress calculation, frame sequence and timing |
| Specifications | White section; centred two-line serif title, grey Nota pen over black Specifications. Three pale rounded cards over a vertical pen on desktop; single-column cards and horizontal pen artwork on mobile. Four ruled feature rows with right-hand dots per group | Exact transition timings |
| Handwriting statement | Black background; large white serif statement, then thin divider and audience section | Complete reveal sequence |
| Who it's for | Black; small muted uppercase section label; desktop introductory copy and three audience text groups aligned toward the right with large empty space left; large pen close-up below. Mobile stacks the copy | Exact animated positioning during scroll; audience cards/tabs were not observed |
| Smart-paper/system story | White centred Works with smart paper title, then dark image-led story. Closed notebook, open paper, AI notes and phone-sync content; headline top-left, large product image and rounded supporting cards on desktop. Mobile stacks image and cards. Four thin progress segments visible | Slide changes, autoplay, swipe and full transition order; text inventory contains all four features |
| Inside the box | White; centred grey/black two-line serif heading. Packaged notebook/pen set with introductory text; large centred serif product statement; further pen/adapter details from text inventory | Full desktop arrangement of all box items; whether any item is interactive |
| Product details | Black canvas with asymmetrical rounded/capsule image tiles and dark translucent label pills for cap, colours, nib/control button and aluminium body. Mobile stacks the image tiles | Hover/click behaviour of callouts |
| Pen gallery | Large colour-gradient product scenes. Desktop scroll samples advance from silver to orange; caption split around vertical pen. Mobile initially shows silver with caption across pen and five thin progress bars | Manual selection, swipe, autoplay, loop and intermediate colour states |
| Footer/credits | Black; brand paragraph left, Navigation and Year columns; muted credit row at bottom and Taptop badge below. Mobile stacks brand text above navigation/year and two-column credit rows | Contributor-name disclosure trigger |
| Order/notification overlay | Desktop Order opens a centred white Stay ahead modal over a dark scrim, with grey two-line description, underlined email input, full-width Notify me button and centred Close text. No product image visible in this desktop modal | Mobile modal could not be opened in the automated check; success state not exercised |

Typography verified from loaded browser font metadata: Instrument Serif regular (400) and Inter (400/500/600). Screenshots show Instrument Serif for major headings/editorial statements and Inter for navigation, cards, labels, forms and body copy. Font licensing remains to check before bundling.

Palette measured from screenshot pixels, not source styles: white #FFFFFF, black #000000, specification cards #FAFAFA, dark story background #111111, and active/error-form button #FF2200. These samples are evidence of rendered pixels, not a complete token palette. Hero gradients are steel-grey; gallery gradients include grey/lilac, blue and warm orange. Text uses white/black with muted greys.

Screenshot-derived geometry (approximate, not measured CSS): desktop outer gutter 40px, mobile 12-16px; desktop hero headline about 96px and mobile about 64px; desktop specification cards roughly 400px wide with 20px gaps and generous internal padding; mobile cards fill available width with approximately 20px vertical gaps. Desktop modal at 1440x900 is approximately 550x460px centred, with a 510px-wide, 60px-high button. Major sections use extensive whitespace and viewport-scale presentation. Do not flatten the scroll scenes into a short card grid.

Tablet at 768px uses the vertical hero and icon header, like mobile; desktop at 1440px uses horizontal artwork and text navigation. Thus the header/hero switch lies somewhere between these tested widths; the exact breakpoint is unverified. Only the tablet hero was inspected. Alternate media/copy should share one editorial model with optional responsive overrides rather than duplicate content entries.

### 3. Interaction inventory

Verified through browser actions/screenshots:

- Desktop Specifications click changes the URL hash and scrolls to its section. Other navigation entries have same-page anchor destinations; they were not all clicked. Hover/entry snapshots show letter-scramble transitions, but their exact timing is unmeasured.
- Mobile nine-dot menu opens a full-viewport white panel; icon becomes X. Four centred section links appear above a blue rounded product image/order card, with divided credits below. Escape did not dismiss this menu in the sampled check. Clicking its right-hand brand symbol had no visible effect.
- Desktop Order opens the notification modal. Escape dismisses it. The Close control is visually present; backdrop dismissal and focus behaviour remain untested.
- Clicking Notify me with an empty email showed a red email label, inline Something went wrong! Try again, and an orange-red button. All non-GET requests were blocked for that check, so this verifies the rendered error state only, not backend validation or successful submission. No valid entry was sent to the reference.
- Preloader percentage display, scroll-dependent pen framing, block wipes, text reveals, and changing gallery scenes are visible across captures. Exact easing, durations and pinning boundaries remain unmeasured.
- Four progress segments are visible on the paper story and five on the pen gallery. Earlier text-only counters (1 / 3 and 1 / 5) are not reliable evidence of active layout/slide count.

Remaining limits: mobile menu order-card clicks did not produce a visible modal in the sampled automated attempt; do not claim a verified mobile order flow. Touch swipe, gallery controls/thumbnail selection, autoplay/wraparound, reduced motion, keyboard focus trapping/return, sticky header, backdrop dismissal, valid/invalid email distinctions and success/retry/reset behaviours remain unverified. Retain accessible implementation requirements even where reference behaviour is uncertain.

### 4. Proposed Strapi content model

Use Strapi 5 with Draft & Publish on editorial content. This is a provisional model to refine after visual inspection, not a generated schema.

| Type/component | Fields and relationships |
| --- | --- |
| Homepage single type | SEO, header, hero, specifications, statement, audiences, paper/system story, box contents, product details, colour gallery, footer, notification form; relation to featured product |
| Product collection | Name, price as decimal, currency, price display formatting, product image, order action; one seeded Nota One entry |
| Shared link/action | Editor label, link URL or internal anchor, action enum, accessible label, new-tab option; validates allowed protocols |
| Shared responsive media | Strapi media, contextual alt text, optional tablet/mobile media, focal position/decorative flag |
| SEO component | Title, description, canonical URL, social title/description/image; noindex enforced by application policy regardless of editorial values |
| Header/footer components | Logo, repeatable navigation links, product action; footer statement, year/copyright, repeatable credits/contributors and links |
| Hero component | Heading, supporting label, media, specification action; optional editable loading label |
| Specification group | Heading and repeatable feature text; homepage repeats groups |
| Statement/audience components | Separate heading/paragraph fields and repeatable audience cards with title, description and optional media |
| Feature story | Introductory title; repeatable items with headline, subheading, body, responsive media, optional thumbnail and accessible control text |
| Box contents/product details | Introductory heading/copy; repeatable item names/descriptions/media and callout labels |
| Colour gallery | Repeatable captioned images, colour name, thumbnail and control labels |
| Notification form component | Heading, description, email label/placeholder, required/invalid messages, submit/pending labels, success/error messages, close label and product media |
| Notification submission collection | Normalised email, server-fixed form source, timestamps, idempotency key; no Draft & Publish; private to authorised admins and a narrowly scoped server creation endpoint |

Keep all visible copy, including button names, validation/status messages, counters' accessible text and credit labels, editable. Editorial labels do not control security rules or database validation. Avoid a generic arbitrary form builder or extra content types without demonstrated need. Add unique normalised email/source protection where appropriate and a database-backed idempotency constraint. No anonymous read/list/update/delete access to submissions.

### 5. Proposed architecture

- `frontend/`: Next.js App Router + TypeScript, CSS Modules and a small global stylesheet. Server Components fetch published Strapi content; Client Components handle only menus, carousels, motion and form state. `src/app/` owns the homepage, metadata, error/loading boundaries, server submission route and health route; `src/components/` owns reusable UI; `src/lib/` owns CMS access, validation and types.
- `cms/`: self-hosted Strapi 5 with structured schemas/components under `src/api/` and `src/components/`, PostgreSQL configuration, a restricted submission endpoint and an S3-compatible upload provider.
- Railway: separate frontend and CMS services built from their respective directories; PostgreSQL with persistent volume/private connection; external persistent S3-compatible bucket such as R2 or S3, selected when account access is available. No production media on ephemeral service filesystems.
- Browser -> Next.js -> Strapi -> PostgreSQL. Strapi uploads -> object storage; frontend images -> approved media origin. Admin access uses the public HTTPS CMS domain; server-to-server traffic uses Railway private networking where supported.
- Initial content reads use explicit uncached published-content requests, so the next page request sees a published change without redeploy. Already-open tabs need a refresh. Use the same content access layer for metadata. This avoids webhook/cache invalidation complexity initially. Never serve draft data from the public route. If draft preview is added, it must use an authenticated, uncached preview session and separate authorised fetch.
- Form submissions pass same-origin/content-type/body-size checks and frontend validation, then independent authoritative CMS validation. CMS permits only narrowly scoped creation with a server-held credential. Use rate limits, honeypot, normalisation, database duplicate protection and idempotency; disable repeated pending UI submits. Return generic success for an existing subscription and avoid exposing private entries. Do not add an extra cache/database service unless deployment topology requires distributed rate limiting.
- Keep API tokens and storage/database credentials server-only. Supply separate scoped read and submission credentials; no privileged token in NEXT_PUBLIC variables. Restrict CORS and media origins; validate CMS links; constrain uploads.
- Missing required CMS content produces a controlled unavailable state rather than hardcoded marketing copy; optional sections/media degrade safely. Form service errors preserve the user's input and allow retry. Deployment health checks must reflect process readiness; deeper dependency checks can remain private.
- Pin exact stable compatible package versions and one lockfile per app in Phase 2 after checking current support matrices. Proposal: Next.js 16 family, Strapi 5, a mutually supported Node LTS and PostgreSQL release. Do not choose an unsupported Node version merely because the local default exists.
- Use minimal dependencies: native fetch, React/CSS for interactions, PostgreSQL driver and official storage provider. Add a motion library only if reference fidelity justifies it.

Existing root structure is preserved: `frontend/`, `cms/`, `assignment.pdf`, `README.md`. Railway service configuration and environment examples will live with the relevant application. No secondary marketing pages or checkout/payment system are proposed.

### 6. Implementation sequence and acceptance checks

1. Phase 1 baseline visual audit is complete with the explicit limits above. Approval is required before setup. Resolve remaining mobile-order and motion/control details during targeted reference checks before implementing the affected interaction; screenshots cannot establish timing or server behaviour.
2. Phase 2: verify supported versions, initialise both applications in existing folders, connect local PostgreSQL, add environment examples and run both locally. Acceptance: frontend and CMS start and CMS reaches the database.
3. Phase 3: implement original reusable homepage sections and responsive interactions using the approved visual audit. Acceptance: desktop/tablet/mobile visual comparison and working accessible controls.
4. Phase 4: implement/seed structured content and permitted media, server-only published fetching, form storage and CMS editor access. Acceptance: edits publish without frontend code deployment; draft edits stay private; valid submissions persist and duplicates are handled; media survives redeploy.
5. Phase 5: focused validation of links, keyboard/focus behaviour, reduced motion, responsive overflow, form invalid/valid/failure/retry/duplicate cases, API permissions and production builds. Record actual results only.
6. Phase 6: provision Railway services, PostgreSQL, object storage, environment variables and readiness checks; verify public HTTPS URLs, private connectivity, production publishing/submissions and media persistence after redeploy. Document manual account/billing actions as needed.
7. Phase 7: replace this provisional analysis with final setup/architecture/content model/environment/infrastructure/trade-off documentation; create the three reviewer admin accounts through the real CMS admin process and share credentials securely outside Git; provide repository access and final checklist. Prepare an approximately 8-minute recording script covering service map, builds, variables, private networking, database, media, publishing, forms, health checks and noindex. A script does not replace the required screen recording.

### 7. Blockers, assumptions and verification limits

- The Windows browser runtime fails with `CreateProcessSecurityEnvironment failed (HRESULT = 0x8007000F)` and was not retried during this follow-up. Alternative existing Playwright + headless Chrome worked through the approved shell fallback; overall visual inspection is no longer blocked.
- Captures cover desktop/mobile scroll samples and tablet hero, not every intermediate width/state. Some animation frames contain temporary blanks, letter scrambling or incomplete wipes. Do not treat those transient frames as settled design requirements.
- Desktop Order confirms a launch-notification email flow. Mobile order opening remains unverified. Do not invent checkout, extra fields, consent boxes, FAQ, pricing tiers or secondary pages.
- Current deadline acceptance needs clarification because the PDF deadline is past. No messages have been sent to reviewers or the assignment contact.
- Railway, object-storage and deployment account access have not been established. No services, admin accounts, credentials, URLs, repository remote or deployments were created or claimed.
- Font identities and sampled visual treatments are now verified; exact breakpoints, complete scroll frame sequences, timing and font licensing remain open. Only reference images have explicit reuse permission; other assets require appropriate licensing or an original implementation.
- No manually supplied screenshots are needed for the baseline audit. If mobile Order cannot be verified later, the precise missing capture is a 390x844 screenshot immediately after tapping Order in the open mobile menu, plus the same modal with email focused and an invalid/empty submission state; omit any real personal email. A brief recording would be needed to establish swipe/scroll timing.
- AI used so far: Codex for requirement analysis, PDF extraction/visual review, reference text inventory, screenshot inspection and architecture proposal; existing Playwright/Chrome for permitted reference screenshots and limited interaction checks. No application implementation or application tests have run.

Technical references consulted: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [Strapi installation](https://docs.strapi.io/cms/installation), [Strapi media providers](https://docs.strapi.io/cms/configurations/media-library-providers). Exact production choices remain subject to Phase 2 compatibility checks.
