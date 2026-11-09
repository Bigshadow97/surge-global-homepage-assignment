import { createHmac } from 'node:crypto';
import { cmsUrl } from '@/lib/strapi';
import { normalizeEmail, validEmail } from '@/lib/email';

const reply = (status: number, code?: string) => Response.json(
  { ok: status === 200, ...(code ? { code } : {}) },
  { status, headers: { 'Cache-Control': 'no-store', ...(status === 429 ? { 'Retry-After': '900' } : {}) } },
);

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  let allowed: string;
  try { allowed = new URL(process.env.PUBLIC_SITE_URL || request.url).origin; }
  catch { return reply(503, 'unavailable'); }
  if (!origin || origin !== allowed) return reply(403, 'forbidden');
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, 'invalid');
  let input: Record<string, unknown>;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400, 'invalid');
    const chunks: Uint8Array[] = []; let length = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 2048) { await reader.cancel(); return reply(413, 'invalid'); }
      chunks.push(value);
    }
    input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reply(400, 'invalid');
  } catch { return reply(400, 'invalid'); }
  if (input.website) return reply(200); // Honeypot: no storage or upstream request.
  const email = normalizeEmail(typeof input.email === 'string' ? input.email : '');
  if (!validEmail(email) || typeof input.idempotencyKey !== 'string' || !/^[0-9a-f-]{36}$/i.test(input.idempotencyKey)) return reply(400, 'invalid');
  const secret = process.env.NOTIFICATION_API_SECRET;
  if (!secret || secret.length < 32) return reply(503, 'unavailable');
  // The deployment's trusted edge must overwrite forwarded client-IP headers.
  const address = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local';
  const clientHash = createHmac('sha256', secret).update(address).digest('hex');
  try {
    const response = await fetch(cmsUrl('/api/notification-submissions'), {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secret}` },
      body: JSON.stringify({ email, idempotencyKey: input.idempotencyKey, clientHash }),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) return reply(429, 'rate-limited');
    if (response.status === 400) return reply(400, 'invalid');
    return response.ok ? reply(200) : reply(503, 'unavailable');
  } catch { return reply(503, 'unavailable'); }
}
