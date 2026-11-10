import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../public/motion/', import.meta.url);
const frames = await Promise.all(Array.from({ length: 75 }, (_, index) => readFile(new URL(`hero/${String(index).padStart(3, '0')}.webp`, root))));
const header = Buffer.alloc(8 + frames.length * 8);
header.write('NOTA'); header.writeUInt16LE(frames.length, 4); header.writeUInt16LE(1, 6);
let offset = header.length;
frames.forEach((frame, index) => { header.writeUInt32LE(offset, 8 + index * 8); header.writeUInt32LE(frame.length, 12 + index * 8); offset += frame.length; });
const output = Buffer.concat([header, ...frames]);
if (output.length > 2 * 1024 * 1024) throw new Error('Motion bundle exceeds encoded memory budget');
const destination = new URL('hero.frames.bin', root);
let existing;
try { existing = await readFile(destination); } catch { /* Initial bundle. */ }
if (!existing?.equals(output)) await writeFile(destination, output);
console.log(`Verified motion bundle: 75 original WebP frames, ${output.length} bytes.`);
