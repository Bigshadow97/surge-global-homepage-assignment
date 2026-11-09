# Surge Global homepage assignment

An original, CMS-driven reconstruction of the [NŌTA homepage](https://nota.uprock.pro/), limited to the interview assignment. The design and reference imagery belong to their original creators. The site is deliberately **noindex/nofollow** and must be taken down when the interview round closes.

**Current status:** implementation and local verification complete; Railway configuration and submission material prepared. Private GitHub repository: [Bigshadow97/surge-global-homepage-assignment](https://github.com/Bigshadow97/surge-global-homepage-assignment), branch `codex/complete-homepage-assignment`. No live deployment is claimed. External storage credentials, Railway account access, billing approval and production verification remain manual.

## Progress

- [x] Phases 1–3: requirements/reference audit, PostgreSQL/Strapi setup, 19 reusable components and dynamic homepage preserved.
- [x] Notification form, server validation/storage, duplicate protection and abuse controls.
- [x] Accessible order dialog, mobile navigation, carousels/thumbnails, anchor navigation, hover and scroll effects.
- [x] Screenshot comparison and responsive checks; original fonts and permitted media imported.
- [x] Local TypeScript/build, API and browser verification.
- [x] Separate Railway service configurations, S3-compatible media integration and production environment drafts.
- [x] README, recording script and submission checklist prepared.
- [x] Private GitHub repository created; source prepared for publication.
- [ ] Railway provisioning/deployment and live persistence verification.
- [ ] Reviewer accounts, actual recording and final URLs delivered.

Original findings are preserved in [Phase 1–3 notes](docs/phase-1-to-3-notes.md); the unchanged reference screenshots remain in [docs/reference](docs/reference/). `assignment.pdf` is the primary requirements source.

Local visual QA evidence: [desktop](docs/qa/desktop.png), [mobile](docs/qa/mobile.png), [order modal](docs/qa/order-modal.png), [mobile menu](docs/qa/mobile-menu.png).

## Architecture and framework choice

Next.js App Router renders published Strapi data on the server, including SEO. Small Client Components handle menus, dialogs, carousels, motion and form state. TypeScript, CSS Modules and global CSS keep the implementation explicit without a UI framework or animation dependency. React 19 in the frontend and React 18 in Strapi's admin have separate dependency trees and lockfiles.

The browser reads the Next.js homepage and posts to its same-origin notification route. Next.js talks privately to Strapi using separate read and submission credentials. Strapi stores content/submissions in PostgreSQL and production images in S3-compatible storage. Visitors read media through a public bucket/CDN origin; storage write credentials never reach the browser.

| Directory | Responsibility |
| --- | --- |
| `frontend/src/app` | Dynamic homepage/metadata, health and notification routes |
| `frontend/src/components/homepage` | Original responsive layout and interaction islands |
| `frontend/src/lib` | Server-only data access, types, URL safety and email validation |
| `cms/src/api`, `cms/src/components` | Content schemas, published read controller, restricted submissions |
| `cms/src/utils` | Explicit media population and database-backed throttling/unique indexes |
| `cms/scripts`, `cms/data` | Safe initial content/media setup and private environment preparation |
| `tests/notifications.cjs` | Real local submission/security integration checks with cleanup |

Verified versions: Node **24.14.0**, npm **11.9.0**, Next.js **16.4.5**, Strapi **5.61.0**, TypeScript **5.9.3**, PostgreSQL **17.11** locally. Dependencies are pinned; the only new production integration package is the matching Strapi AWS S3 upload provider **5.61.0**.

## Local setup

The current working copy already has a running PostgreSQL database named `surge_strapi`, local content and private environment files. **Do not recreate it or overwrite those files.** For a fresh checkout, install Node 24/npm 11 and PostgreSQL 17, create a database/user you control, then run from the project root:

```powershell
npm --prefix frontend ci
npm --prefix cms ci
Copy-Item frontend/.env.example frontend/.env.local
npm --prefix cms run setup:env
```

Set the actual database values in `cms/.env` locally. The setup script generates stable application secrets once and preserves an existing `.env`. Use `DATABASE_NAME=surge_strapi` for this existing local database; the example's fresh-database name can be changed. Do not paste passwords into chat or commit environment files.

```powershell
npm --prefix cms run configure:notifications
npm --prefix cms run seed:homepage -- --configure-frontend
```

The notification command securely puts the same random server-to-server secret in both local env files. The seed creates a draft **only if no homepage exists**, reuses named images and preserves existing content/tokens. `--configure-frontend` creates a homepage-find-only Content API token if the local token is empty; it never prints the key. It is a **local repository option**, not a production-container command.

Start each app in a separate terminal:

```powershell
npm --prefix cms run develop
```

```powershell
npm --prefix frontend run dev
```

Frontend: `http://localhost:3000`. CMS admin: `http://localhost:1337/admin`. Create the first local admin privately if needed. Both services expose `/api/health` with **HTTP 200**; the CMS check also queries PostgreSQL. Strapi's built-in `/_health` returns 204 and is not the configured Railway check.

For an existing homepage with empty image fields, `npm --prefix cms run complete:media` assigns the recovered permitted assets without replacing custom media/copy. It preserves pending drafts separately from published content. The current local content has already been completed and published.

## Content model and editing

Homepage is a Draft & Publish single type. Its sections include brand/navigation, product/price, hero, specifications, statement, audiences, smart-paper features, box contents, product details, colour gallery, notification copy, footer and SEO.

| Components | Editable content |
| --- | --- |
| Shared (4) | Link, responsive image/alt text, brand, SEO |
| Content (6) | Text item, specification group, card/secondary image, feature, gallery item, product/price |
| Layout (2) | Navigation and footer, including repeatable links/credits |
| Sections (7) | Hero, specifications, audiences, features, box, gallery, notification form copy |

Cards, specification rows, audiences, navigation, feature panels and gallery images are repeatable. All reference copy, links, labels, form messages, prices and image assignments come from Strapi; no large rich-text blob or hardcoded frontend marketing copy is used. Generic unavailable/loading states and presentation rules are application behaviour.

In **Content Manager → Homepage**, edit structured fields/media, save a draft and **Publish**. Public `/api/homepage` always reads published content with an explicit population allowlist, even if a caller asks for drafts. Next.js uses `cache: 'no-store'`; React memoization only deduplicates reads within one request. Published changes appear on the next full-page request without a code deployment. Already-open tabs require refresh. Missing/unpublished content has a safe unavailable state. Draft preview is intentionally not exposed.

Notification Submission is a private collection with email, fixed source, idempotency key and timestamps. Administrators can inspect entries. It has no list/read/update/delete Content API routes. The create endpoint requires the separate server secret; the homepage read token cannot create submissions. Database indexes enforce normalized-email/idempotency uniqueness under concurrency. Limits are **5 new submissions/client/15 minutes and 100 globally/hour**, shared through PostgreSQL, with no raw IP storage. Duplicate retries return generic success. The public gateway also checks Origin, JSON type, a 2KB body limit and a honeypot.

Menus/dialogs use native dialog focus management, Escape/Close/backdrop dismissal and focus return. Carousels provide bounded previous/next, thumbnails, progress controls and keyboard arrows. Desktop feature/gallery scenes also advance with scroll; mobile/reduced-motion modes retain direct controls without pinned scrolling. Unverified autoplay/wraparound/swipe behaviour was not invented. Scroll and hover motion respect reduced-motion preferences.

## Environment variables

Safe templates: `frontend/.env.example`, `cms/.env.example` and each application's `.env.production.example`. Actual local and production-draft env files are ignored.

| Service | Variables |
| --- | --- |
| Frontend | `STRAPI_URL` (server/private origin), `STRAPI_API_TOKEN` (Homepage find only), `STRAPI_PUBLIC_URL` (browser-accessible CMS origin), `MEDIA_ORIGIN` (public bucket/CDN origin), `PUBLIC_SITE_URL` (exact public frontend origin), `NOTIFICATION_API_SECRET` |
| CMS/core | `HOST`, `PORT`, `PUBLIC_URL`, `APP_KEYS` (two comma-separated keys), `ADMIN_JWT_SECRET`, `API_TOKEN_SALT`, `TRANSFER_TOKEN_SALT`, `ENCRYPTION_KEY`, `JWT_SECRET`, `NOTIFICATION_API_SECRET`, `CORS_ORIGINS` |
| PostgreSQL | `DATABASE_URL` takes precedence; alternatively host/port/name/username/password. Schema, pool, timeout and verified TLS options are configurable |
| Media | `UPLOAD_PROVIDER=aws-s3`, `UPLOAD_BASE_URL`, `UPLOAD_ROOT_PATH`, `AWS_ACCESS_KEY_ID`, `AWS_ACCESS_SECRET`, `AWS_REGION`, optional `AWS_ENDPOINT`, `AWS_FORCE_PATH_STYLE`, optional `AWS_ACL` |

Never use `NEXT_PUBLIC_` for credentials. Read and submission credentials are distinct. Railway private traffic may use HTTP internally; public frontend/admin/media origins must use HTTPS. Railway's edge supplies `X-Real-IP`; a different reverse proxy must overwrite trusted client-IP headers too. No indexable page or permissive storage-origin wildcard is needed.

`npm --prefix cms run prepare:production-env` creates **ignored** `cms/.env.railway` and `frontend/.env.railway` with new production application keys and a matching submission secret. It refuses to overwrite existing drafts. Those files are already prepared here, do not affect local app loading, and still need real URLs, database references, storage credentials and the production read token. Open/edit them locally; do not print or share them publicly.

## Railway deployment — exact manual steps

No authenticated Railway/storage session or live deployment is available in this workspace. Complete these actions with your own accounts; no passwords, account credentials or deployment URLs have been invented.

1. **Use the private repository** linked above and select branch `codex/complete-homepage-assignment` for Railway. Grant the Railway GitHub integration access to this repository. Reviewer sharing remains manual. Do not add `.env*` files other than examples, uploads, database dumps or build outputs.
2. **Create persistent media storage first.** Use a dedicated S3-compatible bucket with publicly readable media through an HTTPS bucket/CDN origin (for example, Cloudflare R2 with public access/custom domain, or S3 with a public-read bucket/CDN policy). Give the CMS a bucket-scoped read/write/delete key. Keep the credential private. R2: use its actual S3 endpoint, region `auto`, `AWS_FORCE_PATH_STYLE=true`, and leave `AWS_ACL` blank. Blank ACL explicitly omits unsupported ACL headers; public access is controlled by the bucket/CDN policy. Set `UPLOAD_BASE_URL` to the public origin, not the authenticated S3 API endpoint. Railway buckets are private by default and require a separate signed-URL/proxy solution; this implementation uses public media delivery instead.
3. **Create Railway infrastructure.** Sign in with GitHub, approve any required billing, create one project and add the PostgreSQL template named `postgres`. Use PostgreSQL 17 to match local validation, ensure its persistent volume is attached and keep the template's storage defaults. Use its private `DATABASE_URL`; do not expose the database publicly just for app connectivity.
4. **Add two services from the same repository** named `cms` and `frontend`, with these settings:

| Setting | CMS | Frontend |
| --- | --- | --- |
| Root directory | `/cms` | `/frontend` |
| Railway config file path | `/cms/railway.json` | `/frontend/railway.json` |
| Install | Railpack detects npm lockfile (`npm ci`) | Same |
| Build | `npm run build` | `npm run build` |
| Start | `npm start` | `npm start` |
| Health | `/api/health`, 240s timeout | `/api/health`, 180s timeout |
| Watch path | `/cms/**` | `/frontend/**` |

The config path is repository-absolute even with a service root. Node 24 is pinned by engine constraints/version files. No Dockerfile is required. See [Railway monorepo configuration](https://docs.railway.com/deployments/monorepo) and [config-as-code](https://docs.railway.com/config-as-code/reference).

5. **Generate public domains** for CMS and frontend in service Networking settings. Fill/upload the corresponding `.env.railway` values through each service's Variables UI. Keep values hidden in recordings. Use actual generated domains; these Railway references avoid hardcoding them:

```text
cms DATABASE_URL = ${{postgres.DATABASE_URL}}
cms PUBLIC_URL = https://${{RAILWAY_PUBLIC_DOMAIN}}
cms CORS_ORIGINS = https://${{RAILWAY_PUBLIC_DOMAIN}}
cms HOST = ::
cms PORT = 1337
frontend PUBLIC_SITE_URL = https://${{RAILWAY_PUBLIC_DOMAIN}}
frontend STRAPI_URL = http://${{cms.RAILWAY_PRIVATE_DOMAIN}}:1337
frontend STRAPI_PUBLIC_URL = https://${{cms.RAILWAY_PUBLIC_DOMAIN}}
```

CMS `HOST=::` supports private IPv6 and public IPv4 ingress. Set `DATABASE_SSL=false` for the template's private connection; if using a TLS-required database, enable TLS and configure its trusted CA without casually disabling certificate verification. Set CMS `UPLOAD_PROVIDER=aws-s3` and all real bucket values. Frontend `MEDIA_ORIGIN` must match the public origin in CMS `UPLOAD_BASE_URL`. Copy the **same** production notification secret to both services. Set `PUBLIC_URL` before the CMS admin build. Railway production refuses startup with local/ephemeral uploads or missing required storage/submission settings.

6. **Deploy CMS first.** Check the real deployment logs and `/api/health` (200), then open `/admin` and privately create the production owner account. No account has been created by this implementation.
7. **Load initial content with storage already configured.** With the Railway CLI authenticated/linked to this project, open `railway ssh --service cms`, then run `npm run seed:homepage` inside the container. Do **not** use `--configure-frontend` in the isolated production CMS service. Alternatively, create/upload the structured content through Strapi admin. Review and Publish Homepage. The seed never replaces an existing homepage. Local editor changes are database content, not automatically Git changes; transfer/reproduce any later edits deliberately instead of resetting production data.
8. **Create the production read token** in Strapi Settings → API Tokens: Custom Content API token, **Homepage → find only**. Copy it privately into frontend `STRAPI_API_TOKEN`. Deploy/restart frontend with all real origins set. Changing environment variables needs a restart; ordinary content publishing does not.
9. **Verify the real deployment.** Check both public health URLs, homepage/admin access, all image requests, noindex meta/header, mobile menu/dialog/carousels, a real valid registration in Strapi and duplicate handling. Save a draft edit and confirm it stays private; Publish and refresh the frontend without deploying code. Upload/assign a new image and confirm its public URL works. Redeploy CMS and frontend and confirm the image/content/submission still exist. These cloud checks have not run locally and are mandatory before claiming deployment success.
10. **Create reviewer access and record the walkthrough** as below, then submit actual verified URLs. Keep the site live until the round closes and take it down afterward.

## Reviewer accounts and submission

In Strapi **Settings → Administration Panel → Users**, create separate administrator-panel accounts for:

- `kavinda.kobbekaduwe@surge.global`
- `kavisha@surge.global`
- `samith@surge.global`

Assign Editor/reviewer permissions sufficient to read/edit/publish Homepage, manage Media Library and inspect test submissions. Verify those permissions with the actual accounts; do not confuse admin accounts with Users & Permissions end users. Use invitation/activation links or a secure credential-sharing channel, never passwords in Git/README. SMTP invitation delivery is not configured or claimed; use the available registration link workflow or configure an actual mail provider. No emails/invitations have been sent by the agent.

[Railway recording script](docs/railway-walkthrough.md): planned duration **8 minutes 30 seconds**, to be recorded against the actual deployed project.

Final checklist:

- [x] Original homepage code, CMS structure, forms, noindex and local QA.
- [x] Environment examples, separate service manifests, deployment instructions and recording script.
- [ ] Actual live frontend URL verified.
- [ ] Actual Strapi admin URL and all three reviewer logins verified and shared securely.
- [ ] GitHub repository URL published/shared with the three reviewers.
- [ ] New uploaded media and PostgreSQL records survive real redeploys.
- [ ] Screen recording captured, shorter than 10 minutes, and its actual URL supplied.
- [ ] Latest intended commit and deployment identified; final submission sent through the original email thread.
- [ ] Round closure/takedown responsibility recorded.

The PDF deadline is **16 September 2026, 9:00 AM Sri Lanka time**. Work continued on 10 November 2026; revised acceptance/deadline must be confirmed with the assignment owner. No original-deadline compliance is claimed.

## Verification and limits

Run from the project root:

```powershell
npm --prefix frontend run typecheck
npm --prefix cms run typecheck
npm --prefix frontend run build
npm --prefix cms run build
```

Production commands (one terminal/service each, after build): `npm --prefix frontend start`, `npm --prefix cms start`, with `NODE_ENV=production`. Use environment variables for ports/origins; both have tested local startup commands.

With local services running, test the real form boundary:

```powershell
$env:TEST_FRONTEND_URL = 'http://127.0.0.1:3000'
node tests/notifications.cjs
```

Use the same origin in frontend `PUBLIC_SITE_URL` if it is explicitly set. The test is restricted to local targets, creates reserved-domain test registrations, checks persistence/security/concurrency/rate limits, then removes only its generated submissions/client throttle rows. It requires the existing private local env files and PostgreSQL.

Verified locally: both TypeScript checks/builds and production start commands (CMS on test port 1338, frontend on 3001 and final build on 3002); CMS readiness/admin HTTP 200; real PostgreSQL connectivity; draft isolation and publish-without-frontend-rebuild; empty/unpublished fallback; read-only token boundaries; form validation, origin/type/body checks, honeypot, real storage, concurrent duplicate prevention and 429 responses; browser form success/error recovery; dialog Escape/focus return; mobile menu/anchor/order flow; feature/gallery controls and thumbnails; no horizontal overflow at 320/390/768/1440 widths; reduced motion; no browser page errors; noindex retained. Both Railway manifests validate against Railway's current JSON schema. S3 configuration/ACL omission and the production local-storage rejection guard were checked without claiming a live bucket operation. Long private values were absent from **325 frontend/admin public JavaScript files**; environment files/backups/uploads are ignored. Test data was cleaned up.

Not verified: actual Railway/Linux deployment, bucket upload/delete/redeploy persistence with real credentials, logged-in admin UI editing/reviewer accounts, invitation delivery or a completed screen recording. UI publishing was verified through Strapi Document Service plus live HTTP, not automated admin login.

## Trade-offs, improvements and AI usage

- Explicit uncached reads favour predictable publishing over caching complexity; higher traffic could use authenticated invalidation/webhooks and measured cache lifetimes.
- Database uniqueness/throttling handle retries and replicas without Redis. The intentionally small assignment quota is not a newsletter platform; larger deployments should add operational monitoring and tune retention/rate policy.
- Original lightweight CSS/IntersectionObserver motion approximates the observed pen framing, block wipes and reveals. Exact original 3D/frame-by-frame timing and every uninspected responsive state are not claimed as pixel-perfect. No unverified carousel autoplay/wraparound was added.
- The public media provider requires a correctly configured bucket/CDN. Local uploads are development-only; no production persistence success is claimed before a real redeploy test.
- Same-major security overrides update pinned **Zod 4.4.3 → 4.6.7** and **Nodemailer 10.0.9 → 10.4.0**. Type/build/runtime and integration checks cover this combination. The CMS audit decreased from 37 findings/23 high to **29 findings (2 low, 22 moderate, 5 high)**. Remaining findings include legacy Zod 3 consumers and upstream dependencies requiring incompatible major changes; those were not forced. Review/resolve residual advisories before production acceptance. Frontend's previous audit had zero findings.
- Further work with more time: measured animation/fidelity refinement, broader accessibility/browser testing, live storage/backup restoration tests, editor field-layout polish, monitoring and dependency remediation.

**AI:** OpenAI Codex assisted requirements analysis, original implementation, content modelling, configuration, test design/debugging and documentation. Existing Playwright/Chrome supported screenshot comparison and browser checks; pypdf/Poppler read/verified the assignment. Reference images were reused only as permitted; Inter and Instrument Serif include their SIL Open Font Licenses in `frontend/public/fonts`. No site-cloning/export tools or copied reference HTML/CSS/JavaScript were used. The submitter remains responsible for explaining all submitted code.
