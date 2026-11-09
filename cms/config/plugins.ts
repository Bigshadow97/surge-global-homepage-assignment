import type { Core } from '@strapi/strapi';

const allowedMediaTypes = [
  'image/*',
  'video/*',
  'audio/*',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.*',
  'text/plain',
  'text/csv',
];

const deniedTypes = [
  'image/svg+xml',
  'application/vnd.microsoft.portable-executable',
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-executable',
  'application/x-dosexec',
  'application/x-sh',
  'text/x-shellscript',
  'application/x-mach-binary',
];

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
  'users-permissions': {
    config: {
      jwtManagement: 'refresh',
      sessions: {
        httpOnly: true,
      },
    },
  },
  upload: {
    config: {
      security: {
        allowedTypes: allowedMediaTypes,
        deniedTypes,
      },
      sizeLimit: 20 * 1024 * 1024,
      ...(env('UPLOAD_PROVIDER', 'local') === 'aws-s3' ? {
        provider: 'aws-s3',
        providerOptions: {
          baseUrl: env('UPLOAD_BASE_URL') || undefined,
          rootPath: env('UPLOAD_ROOT_PATH', 'surge-assignment'),
          s3Options: {
            credentials: { accessKeyId: env('AWS_ACCESS_KEY_ID'), secretAccessKey: env('AWS_ACCESS_SECRET') },
            region: env('AWS_REGION', 'auto'),
            endpoint: env('AWS_ENDPOINT') || undefined,
            forcePathStyle: env.bool('AWS_FORCE_PATH_STYLE', false),
            requestChecksumCalculation: 'WHEN_REQUIRED',
            responseChecksumValidation: 'WHEN_REQUIRED',
            // 'private' enables Strapi signed URLs; blank omits ACL headers for public CDN storage.
            params: { Bucket: env('AWS_BUCKET'), ACL: env('AWS_ACL') || undefined },
          },
        },
        actionOptions: { upload: {}, uploadStream: {}, delete: {} },
      } : {}),
    },
  },
});

export default config;
