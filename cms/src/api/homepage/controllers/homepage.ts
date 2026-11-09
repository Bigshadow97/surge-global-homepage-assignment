import { factories } from '@strapi/strapi';
import { homepagePopulate } from '../../../utils/homepage-populate';

export default factories.createCoreController('api::homepage.homepage', ({ strapi }) => ({
  async find(ctx) {
    // Public rendering cannot request drafts, even by changing query parameters.
    const entry = await strapi.documents('api::homepage.homepage').findFirst({
      status: 'published',
      populate: homepagePopulate,
    });
    if (!entry) return ctx.notFound('No published homepage.');
    const sanitized = await strapi.contentAPI.sanitize.output(
      entry, strapi.contentType('api::homepage.homepage'), { auth: ctx.state.auth },
    );
    ctx.set('Cache-Control', 'no-store');
    return { data: sanitized, meta: {} };
  },
}));
