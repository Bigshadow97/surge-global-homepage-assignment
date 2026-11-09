import type { Core } from '@strapi/strapi';

export default ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => {
  const media: string[] = [];
  if (env('UPLOAD_BASE_URL')) media.push(new URL(env('UPLOAD_BASE_URL')!).origin);
  else if (env('UPLOAD_PROVIDER') === 'aws-s3' && env('AWS_ENDPOINT')) {
    // Permit only configured S3 hosts, including SDK virtual-hosted bucket URLs.
    const endpoint = new URL(env('AWS_ENDPOINT')!);
    media.push(endpoint.origin);
    if (env('AWS_BUCKET')) {
      endpoint.hostname = `${env('AWS_BUCKET')}.${endpoint.hostname}`;
      media.push(endpoint.origin);
    }
  }
  return [
    'strapi::logger', 'strapi::errors', 'global::no-index',
    {
      name: 'strapi::security',
      config: { contentSecurityPolicy: { useDefaults: true, directives: {
        'img-src': ["'self'", 'data:', 'blob:', ...media],
        'media-src': ["'self'", 'data:', 'blob:', ...media],
      } } },
    },
    { name: 'strapi::cors', config: { origin: env.array('CORS_ORIGINS', [env('PUBLIC_URL', 'http://localhost:1337')]), credentials: true } },
    'strapi::poweredBy', 'strapi::query', 'strapi::body', 'strapi::session', 'strapi::favicon', 'strapi::public',
  ];
};
