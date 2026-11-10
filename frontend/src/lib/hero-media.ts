import 'server-only';
import { createHash } from 'node:crypto';
import type { Media, ProductVideoContent } from './homepage-types';
import { orderedHeroFrames } from './motion-media';
import { mediaUrl } from './urls';

export function heroMediaSource(media?: Media[]) {
  const frames = orderedHeroFrames(media);
  if (!frames) return null;
  const urls = frames.map(frame => mediaUrl(frame));
  if (urls.some(url => !url)) return null;
  // Signed query strings expire; object identity + update time define a content version.
  const version = createHash('sha256').update(JSON.stringify(frames.map(frame => [frame.id, frame.hash, frame.updatedAt, new URL(mediaUrl(frame)!).pathname]))).digest('hex').slice(0, 24);
  return { version, urls: urls as string[], bundleUrl: `/api/motion/hero?v=${version}` };
}

export function productVideoSource(content?: ProductVideoContent | null, legacy?: 'nib' | 'body') {
  if (content) {
    const src = content.enabled === false ? undefined : mediaUrl(content.file);
    return { src, loop: !!content.loop, playLabel: content.playLabel, pauseLabel: content.pauseLabel };
  }
  return { src: legacy ? `/motion/${legacy}.mp4` : undefined, loop: legacy === 'body' };
}
