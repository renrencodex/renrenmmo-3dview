import { defineConfig, normalizePath } from 'vite';
import { getMaterialRoot } from './server/material-paths.js';

export default defineConfig(async ({ mode }) => {
  process.env.MATERIAL_ROOT = getMaterialRoot(mode);
  const { materialApiPlugin } = await import('./server/material-api.js');
  const { cloudProxy } = await import('./server/cloud.js');
  const proxy = cloudProxy();
  const privateDirs = ['**/material-store/**', '**/material-store-extend/**', '**/material-store-lite/**', '**/material-store*.zip',
    '**/.material-work/**', normalizePath(process.env.MATERIAL_ROOT) + '/**'];

  return {
    plugins: [materialApiPlugin()],
    base: './',
    server: {
      proxy,
      watch: { ignored: privateDirs },
      host: '0.0.0.0',
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/generated/animations/**', '**/generated/game-preview/**', ...privateDirs],
      },
      port: 4173,
      strictPort: true,
      allowedHosts: ['4173-01m7samwgwe9dscwgrcwftf5v1.preview.renrencodex.com'],
    },
    preview: {
      proxy,
      host: '0.0.0.0',
      port: 4173,
      strictPort: true,
      allowedHosts: ['4173-01m7samwgwe9dscwgrcwftf5v1.preview.renrencodex.com'],
    },
  };
});
