import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://www.davatbeverages.com',
  build: { inlineStylesheets: 'auto' },
  vite: { build: { chunkSizeWarningLimit: 900 } },
});
