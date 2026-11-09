import { createHash, timingSafeEqual } from 'node:crypto';

export default function serverOnly(context: { request: { headers: Record<string, unknown> } }) {
  const secret = process.env.NOTIFICATION_API_SECRET;
  const header = context.request.headers.authorization;
  if (!secret || secret.length < 32 || typeof header !== 'string' || !header.startsWith('Bearer ')) return false;
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(header.slice(7)), hash(secret));
}
