import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async index(ctx: { status: number; body: unknown; set: (key: string, value: string) => void }) {
    ctx.set('Cache-Control', 'no-store');
    ctx.set('X-Robots-Tag', 'noindex');
    try { await strapi.db.connection.raw('SELECT 1'); ctx.body = { status: 'ok' }; }
    catch { ctx.status = 503; ctx.body = { status: 'unavailable' }; }
  },
});
