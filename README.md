# Davat Beverages — Website 2.0 (Phase 1, static front end)

Homepage built to the **Davat Brand Design System** (Mukta + Libre Baskerville, Davat Red/Green, cream with blush/sage gradients).

## Run it
```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
```

## What's here
- `src/pages/index.astro` — homepage; `src/pages/404.astro` — "still pouring" page for links to pages not built yet
- `src/components/` — Header (mega menu + mobile menu), Hero, Story, Categories, Numbers, Quality, Reach (India map), Partner, News, Investors, Footer, Overlays (page transition, DPDP cookie notice, help assistant)
- `src/scripts/hero3d.js` — Three.js hero: Love Apple → Mozzy → Changer, scrubbed by scroll (GSAP ScrollTrigger + Lenis)
- `src/scripts/textures.js` — HD redraw of the Changer can label + prop sprites (drawn in code)
- `src/data/site.js` — all copy, contacts and figures in one place. Items marked `verify: true` show a "to verify" tag.

## Notes
- Content is taken from davatbeverages.com. "Since 1998" and "35+ drinks" still need Davat's confirmation.
- The Changer can is modelled in 3D because only a 94 px pack image exists.
- Respects `prefers-reduced-motion` (no pinning, static hero) and falls back to a still pack if WebGL is unavailable.
- India map: @svg-maps/india (CC BY 4.0).
