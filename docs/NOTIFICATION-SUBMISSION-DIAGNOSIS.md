# Production notification submission diagnosis

**11 November 2026 — root cause CONFIRMED: missing frontend Railway configuration. Fix not applied.**

Branch `codex/complete-homepage-assignment`; both active application deployments were verified read-only at commit `4ac72c3dee507b2e50c5a98c172a7cfe481eae48`.

## Evidence

- Existing Railway frontend HTTP logs show `POST /api/notifications` returning **403** at `2026-11-10T18:22:20.690885416Z`, `18:24:17.376510694Z` and `18:25:33.038311059Z`. No new production POST was made.
- Read-only service-variable inspection confirms frontend **`PUBLIC_SITE_URL` and `NOTIFICATION_API_SECRET` are absent**. A separate name/`isSealed` metadata query confirmed they are not merely hidden sealed variables; the complete frontend metadata page has no further results.
- The CMS **does** have a submission secret meeting the minimum length. Its value was compared only in memory and never printed or saved. The frontend cannot match it while its own variable is absent.
- Frontend `STRAPI_URL` is configured as the supplied public CMS origin and passes the application's URL validation. `STRAPI_API_TOKEN` is present. Those are separate from the missing submission secret. The observed `NEXT_PUBLIC_STRAPI_URL` name is not consumed by this server-side submission path.
- Frontend `/api/health`: **200**; CMS `/api/health`: **200** (includes `SELECT 1`); CMS `/_health`: **204**; CMS `/admin`: **200**. Frontend GET `/api/notifications`: **405** and CMS GET `/api/notification-submissions`: **404**, consistent with POST-only routes, not evidence of a broken POST endpoint.

Production request bodies/Origin headers and response JSON from the old requests were not captured. The existing 403s, absent configuration and local reproduction establish the configuration failure; downstream production persistence is still **NOT VERIFIED**. Healthy startup/SELECT 1 does not demonstrate a saved registration.

[Sanitized read-only production and local-test evidence](qa/notifications/diagnosis.json) records statuses/presence checks only, with no variable values or credentials.

## Request trace and local reproduction

1. `frontend/src/components/homepage/NotificationForm.tsx` normalizes/checks email and sends same-origin JSON to `/api/notifications`. Any non-2xx response displays the CMS error message. Client timeout: 12 seconds.
2. `frontend/src/app/api/notifications/route.ts:13` reads `PUBLIC_SITE_URL`, falling back to `request.url`. Behind a reverse proxy, that URL can be an internal HTTP listener rather than the browser's public HTTPS origin. A mismatched Origin returns **403 before the CMS is contacted**. The test reproduces this with an internal listener URL and a public Origin while the variable is unset.
3. With the correct public origin alone, line 35 still finds the submission secret absent and returns **503**, again without a CMS call. Adding only `PUBLIC_SITE_URL` is therefore insufficient.
4. With both correctly configured, the route sends a server-side POST to `/api/notification-submissions`, using `Authorization: Bearer <submission-secret>`, email, idempotency key and HMAC client identity. Upstream timeout: 8 seconds. `STRAPI_API_TOKEN` is for Homepage reads and must not replace this secret.
5. CMS `routes/notification-submission.ts` deliberately uses its `server-only` policy, not public create permissions. The policy compares the dedicated secret in constant time. A mismatch gives CMS **403**, mapped by Next.js to generic **503**. No policy or permission should be relaxed to repair configuration.
6. The CMS controller validates again, checks duplicates, applies PostgreSQL-backed quotas and creates the submission. `cms/src/utils/submission-limit.ts` uses `DATABASE_SCHEMA` consistently with `cms/config/database.ts`; local real-DB checks passed. No production SQL/table/permission failure has been demonstrated.

Browser → Next.js is same-origin, and Next.js → CMS is a server-side request without a browser Origin header. **CORS is not the demonstrated failure**. No CORS, PostgreSQL, S3, private-network listener or timeout change is indicated by this evidence. No relevant frontend startup error is expected: the 403/503 branches return normal responses without throwing/logging startup exceptions.

## Exact owner action in Railway (not executed)

1. Open the existing project → **production** environment → **surge-global-frontend** service → **Variables** → **New Variable**.
2. Add **`PUBLIC_SITE_URL`**, set to the exact public HTTPS frontend origin supplied for this assignment, with no path or surrounding quotes. This is the frontend origin, not the CMS origin.
3. Add **`NOTIFICATION_API_SECRET`** as a reference to the existing **surge-global-homepage-assignment** service's **`NOTIFICATION_API_SECRET`**. Use Railway's reference autocomplete so both services use the exact same existing value. Do not generate a different value, use the Homepage API token, paste secrets into chat, or rename it to a `NEXT_PUBLIC_` variable.
4. Review and apply/deploy **only the frontend variable changes**. Variables are staged until deployed; simply saving the fields does not update the running process. No new application commit, CMS redeploy, database migration or seed is required for this configuration repair. [Railway variable/reference/staged-change documentation](https://docs.railway.com/variables).
5. **Only with explicit approval for a production test**, submit once using an address you control. Confirm frontend **200**, CMS **200**, and the matching saved row in Strapi. Retry and confirm one row. Check invalid input and success/error UI. This agent has not performed that test.

If it still fails, capture the new `/api/notifications` HTTP status + response `code`, UTC timestamp and matching CMS route/status/error category. Share no email/body, Authorization header, token, password or connection string. Interpretation: frontend 403 → origin; 503 with CMS 403 → submission secret mismatch; 503 with no CMS request → frontend config/network/timeout; CMS 400 → payload validation; 429 → quota; CMS 500/503 → inspect DB/runtime error privately. Do not treat these mappings as proof of an unobserved new failure.

## Local verification / changes

- New `frontend/scripts/notifications-config.test.mjs`: **5/5 PASS**, exercising the actual compiled route, URL helper, validators and CMS policy in an isolated test runtime: missing-origin 403, missing-secret 503, valid forwarding 200, invalid input/foreign Origin, mismatched secrets, upstream failures/timeouts and 429 handling.
- `node tests/homepage-media.cjs`: **PASS**, real local Strapi/PostgreSQL HTTP validation, authorization, concurrent duplicate prevention and persistence in a new disposable localhost schema. Original Homepage/users/tokens/submissions unchanged; temporary schema removed.
- Frontend TypeScript, ESLint, production build and **15/15 motion tests**: **PASS**. CMS TypeScript/production build: **PASS**.
- No application code defect was found that requires changing the authentication/origin/storage logic. **Application functionality is unchanged.** Added only regression tests and documentation/evidence. No production submission, database/configuration write, deployment, commit or push occurred; no `.env`/credentials were changed. Animations/media integration are untouched.

**Next action:** the owner adds the two frontend variables and applies that frontend configuration deployment. Production persistence cannot be marked PASS until the separately approved save/duplicate check succeeds.
