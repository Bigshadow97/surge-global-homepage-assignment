import type { Core } from '@strapi/strapi';
import { allowSubmission } from '../../../utils/submission-limit';

type Context = {
  request: { body?: Record<string, unknown> };
  status: number; body: unknown;
  set: (key: string, value: string) => void;
};

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async create(ctx: Context) {
    ctx.set('Cache-Control', 'no-store');
    const input = ctx.request.body || {};
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const key = typeof input.idempotencyKey === 'string' ? input.idempotencyKey : '';
    const identity = typeof input.clientHash === 'string' ? input.clientHash : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !/^[0-9a-f-]{36}$/i.test(key) || !/^[0-9a-f]{64}$/i.test(identity)) {
      ctx.status = 400; ctx.body = { ok: false, code: 'invalid' }; return;
    }
    const entries = strapi.db.query('api::notification-submission.notification-submission');
    const existing = () => entries.findOne({ where: { $or: [{ email }, { idempotencyKey: key }] }, select: ['id'] });
    if (await existing()) { ctx.body = { ok: true }; return; }
    if (!await allowSubmission(strapi, identity)) {
      ctx.status = 429; ctx.set('Retry-After', '900'); ctx.body = { ok: false, code: 'rate-limited' }; return;
    }
    try {
      await strapi.documents('api::notification-submission.notification-submission').create({
        data: { email, source: 'homepage-notification', idempotencyKey: key },
      });
    } catch (error) {
      // Unique email/idempotency constraints also resolve simultaneous retries.
      if (!await existing()) {
        const invalid = error instanceof Error && error.name === 'ValidationError';
        ctx.status = invalid ? 400 : 503; ctx.body = { ok: false, code: invalid ? 'invalid' : 'unavailable' }; return;
      }
    }
    ctx.body = { ok: true };
  },
});
