# Railway infrastructure recording — 8:30 target

Record only after the real services are deployed and verified. Replace descriptions with what is actually shown; do not present planned infrastructure as live. Keep variable **values** hidden. Do not show passwords, API keys, connection strings or invitation links.

| Time | Screen and narration |
| --- | --- |
| 0:00–0:40 | Project canvas. “This assignment rebuilds only the NŌTA homepage. Railway runs separate Next.js and Strapi services, with persistent PostgreSQL and external S3-compatible media. The public site has noindex and will be removed when the round closes.” |
| 0:40–1:40 | Frontend service settings/deployment. Show `/frontend`, `/frontend/railway.json`, Node 24, build/start commands and successful health check. “Next.js renders published CMS content on the server; only interaction islands run in the browser. Publishing does not require a frontend build.” |
| 1:40–2:40 | CMS service settings/deployment. Show `/cms`, `/cms/railway.json`, admin URL and healthy logs. “Strapi is self-hosted, with 19 reusable components, a draft-enabled Homepage single type and a private notification collection. Its health endpoint checks PostgreSQL.” |
| 2:40–3:30 | PostgreSQL service and volume, without revealing variables. “Schemas, publication state and submissions live in this persistent database. Both applications use private service connections where applicable. The database volume is separate from the disposable application containers.” |
| 3:30–4:30 | Variables **names only** and Networking. Explain `DATABASE_URL`, private `STRAPI_URL`, public CMS/media origins, scoped read token and separate submission secret. Show generated public domains. “Public access uses HTTPS; credentials stay server-side. CMS binds on the platform port/dual stack.” |
| 4:30–5:30 | Storage configuration and Strapi Media Library. Upload/assign a safe test image. “Objects are written through Strapi's S3-compatible provider and delivered from the public bucket/CDN. Uploads do not depend on the CMS container filesystem.” Show a redeploy-persistence check only if it has actually completed. |
| 5:30–6:35 | CMS Homepage editor beside public site. Save a harmless draft change; refresh and demonstrate it remains private. Publish, refresh and show it immediately, with the frontend deployment timestamp unchanged. Restore the intended content. Explain SEO fields and enforced noindex. |
| 6:35–7:30 | Public order modal and CMS submissions. Demonstrate invalid input, then a valid registration using an address you control. Show the saved row and retry without a duplicate. “The frontend checks Origin and body limits; the private CMS endpoint validates again, with database uniqueness and shared rate limits. Submission listing is not public.” Avoid exposing unrelated real registrations. |
| 7:30–8:10 | Service health/deployment history and logs. Summarise build/start commands, restart policy, backup/volume responsibility and what was checked after redeployment. State any remaining unverified item accurately. |
| 8:10–8:30 | Final project canvas/public homepage. Confirm that the live frontend, CMS admin, repository and reviewer access are the actual submitted resources. “The README documents local setup, content model, environment variables, trade-offs and AI usage.” |

Before submitting: check duration <10 minutes, audio clarity, visible successful deployments and working links. Share the actual recording URL through the requested submission channel; a script alone does not satisfy the recording requirement.
