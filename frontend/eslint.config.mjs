import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  { rules: { '@next/next/no-img-element': 'off' } }, // Native CMS art direction / signed media URLs.
  globalIgnores(['.next/**', '.qa/**', 'next-env.d.ts']),
]);
