import { defineConfig, loadEnv } from 'vite';

export default defineConfig(async ({ mode }) => {
  const materialRoot = loadEnv(mode, process.cwd(), 'MATERIAL_ROOT').MATERIAL_ROOT;
  if (materialRoot) process.env.MATERIAL_ROOT = materialRoot;
  const { materialApiPlugin } = await import('./server/material-api.js');

  return {
    plugins: [materialApiPlugin()],
    base: './',
    server: {
      watch: { ignored: ['**/material-store/**', '**/.material-work/**'] },
      host: '0.0.0.0',
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/generated/animations/**', '**/material-store/**', '**/.material-work/**'],
      },
      port: 4173,
      strictPort: true,
      allowedHosts: ['4173-01m7samwgwe9dscwgrcwftf5v1.preview.renrencodex.com'],
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
      strictPort: true,
      allowedHosts: ['4173-01m7samwgwe9dscwgrcwftf5v1.preview.renrencodex.com'],
    },
  };
});
