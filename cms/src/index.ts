import type { Core } from '@strapi/strapi';
import { prepareSubmissionLimits } from './utils/submission-limit';

export default {
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    if (process.env.NODE_ENV === 'production' && process.env.RAILWAY_ENVIRONMENT_ID) {
      if (process.env.UPLOAD_PROVIDER !== 'aws-s3') throw new Error('Railway production requires persistent S3-compatible media.');
      for (const key of ['AWS_BUCKET', 'AWS_ACCESS_KEY_ID', 'AWS_ACCESS_SECRET', 'UPLOAD_BASE_URL', 'NOTIFICATION_API_SECRET']) {
        if (!process.env[key]) throw new Error(`Missing production environment variable: ${key}`);
      }
      const publicMedia = new URL(process.env.UPLOAD_BASE_URL!);
      if (publicMedia.protocol !== 'https:' || publicMedia.username || publicMedia.password) throw new Error('Production media needs a public HTTPS URL without credentials.');
      if (process.env.NOTIFICATION_API_SECRET!.length < 32) throw new Error('Notification secret must have at least 32 characters.');
    }
    await prepareSubmissionLimits(strapi);
  },
};
