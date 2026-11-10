import type { Media } from './homepage-types';

export const FRAME_COUNT = 75;
export const MAX_BUNDLE_BYTES = 2 * 1024 * 1024;
export const HEADER_BYTES = 8 + FRAME_COUNT * 8;

/** Media Library selection order is not a frame order: require unambiguous numbered files. */
export function orderedHeroFrames(media?: Media[] | null): Media[] | null {
  if (!Array.isArray(media) || media.length !== FRAME_COUNT) return null;
  const result = new Array<Media>(FRAME_COUNT);
  for (const file of media) {
    const match = /^(\d{3})\.webp$/i.exec(file.name || '');
    if (!match || (file.mime && file.mime !== 'image/webp')) return null;
    const index = Number(match[1]);
    if (index >= FRAME_COUNT || result[index] || !file.url) return null;
    result[index] = file;
  }
  return result.every(Boolean) ? result : null;
}

/** Legacy footage follows the known poster identity, never its title or array position. */
export function legacyBodyVideo(image?: Media | null): boolean {
  return !!image && (/^nota-reference-body(?:-[a-f0-9]{16})?\./i.test(image.name || '') ||
    /(?:^|[/_])scene_6_1440_card_5(?:[_.]|$)/i.test(image.url));
}

export function bundleFrame(buffer: ArrayBuffer, index: number): Blob {
  const view = new DataView(buffer);
  if (!Number.isInteger(index) || index < 0 || index >= FRAME_COUNT || buffer.byteLength < HEADER_BYTES || buffer.byteLength > MAX_BUNDLE_BYTES ||
    view.getUint32(0) !== 0x4e4f5441 || view.getUint16(4, true) !== FRAME_COUNT || view.getUint16(6, true) !== 1) throw new Error('Invalid motion bundle');
  const offset = view.getUint32(8 + index * 8, true), length = view.getUint32(12 + index * 8, true);
  if (offset < HEADER_BYTES || !length || offset + length > buffer.byteLength) throw new Error('Invalid motion frame');
  return new Blob([new Uint8Array(buffer, offset, length)], { type: 'image/webp' });
}

export function packFrames(frames: Uint8Array[]): Uint8Array<ArrayBuffer> {
  if (frames.length !== FRAME_COUNT) throw new Error('Exactly 75 frames required');
  const size = HEADER_BYTES + frames.reduce((total, frame) => total + frame.length, 0);
  if (size > MAX_BUNDLE_BYTES) throw new Error('Motion transfer budget exceeded');
  const output = new Uint8Array(size), view = new DataView(output.buffer);
  view.setUint32(0, 0x4e4f5441); view.setUint16(4, FRAME_COUNT, true); view.setUint16(6, 1, true);
  let offset = HEADER_BYTES;
  frames.forEach((frame, index) => {
    if (frame.length < 12 || String.fromCharCode(...frame.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...frame.subarray(8, 12)) !== 'WEBP') throw new Error('WebP frames required');
    view.setUint32(8 + index * 8, offset, true); view.setUint32(12 + index * 8, frame.length, true);
    output.set(frame, offset); offset += frame.length;
  });
  return output;
}
