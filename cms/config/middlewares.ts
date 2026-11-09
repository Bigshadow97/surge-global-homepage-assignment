import type { Core } from '@strapi/strapi';

export default ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => {
  const media = env('UPLOAD_BASE_URL') ? new URL(env('UPLOAD_BASE_URL')!).origin : undefined;
  return [
    'strapi::logger', 'strapi::errors', 'global::no-index',
    {
      name: 'strapi::security',
      config: { contentSecurityPolicy: { useDefaults: true, directives: {
        'img-src': ["'self'", 'data:', 'blob:', ...(media ? [media] : [])],
        'media-src': ["'self'", 'data:', 'blob:', ...(media ? [media] : [])],
      } } },
    },
    { name: 'strapi::cors', config: { origin: env.array('CORS_ORIGINS', [env('PUBLIC_URL', 'http://localhost:1337')]), credentials: true } },
    'strapi::poweredBy', 'strapi::query', 'strapi::body', 'strapi::session', 'strapi::favicon', 'strapi::public',
  ];
};
