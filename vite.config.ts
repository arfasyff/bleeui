import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const isCloudPreview = Boolean(
  process.env.K_SERVICE || process.env.APP_URL?.includes('run.app')
);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
    ...(!isCloudPreview
      ? {
          proxy: {
            '/api': {
              target: 'http://127.0.0.1:8788',
              changeOrigin: true,
            },
            '/media': {
              target: 'http://127.0.0.1:8788',
              changeOrigin: true,
            },
          },
        }
      : {}),
  },
});
