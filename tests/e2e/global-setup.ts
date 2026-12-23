import { resolve } from 'node:path';
import { build } from 'vite';

export const DETERMINISM_BUNDLE = resolve(import.meta.dirname, '../../test-results/.bundles/determinism.js');

export default async function globalSetup(): Promise<void> {
  await build({
    configFile: false,
    logLevel: 'warn',
    build: {
      outDir: resolve(import.meta.dirname, '../../test-results/.bundles'),
      emptyOutDir: true,
      minify: false,
      target: 'es2022',
      lib: { entry: resolve(import.meta.dirname, '../determinism/browserEntry.ts'), formats: ['iife'], name: 'hawkerDeterminismBundle', fileName: () => 'determinism.js' },
    },
  });
}
