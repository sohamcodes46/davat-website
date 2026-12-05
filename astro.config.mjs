import { defineConfig } from 'astro/config';

// BASE_PATH lets the same site run at a domain root (Cloudflare, production)
// or inside a sub-folder (GitHub Pages preview: /davat-website/).
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site: process.env.SITE_URL || 'https://www.davatbeverages.com',
  base,
  build: { inlineStylesheets: 'auto' },
  vite: { build: { chunkSizeWarningLimit: 900 } },
});
