// Davat homepage hero — scroll-scrubbed product films (Google Flow / Veo clips → WebP frame sequences).
// Love Apple → Mozzy → Changer. Each pack has its own canvas inside a colour layer that "pours" in.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const PACKS = [
  { id: 'loveapple', bg: '#F7DDD8', count: { d: 94, m: 63 } },
  { id: 'mozzy', bg: '#FCE6C5', count: { d: 94, m: 63 } },
  { id: 'changer', bg: '#DAE8F6', count: { d: 94, m: 63 } },
];
const pad = (n) => String(n).padStart(3, '0');

export function initHeroFrames({ lenis } = {}) {
  const root = document.querySelector('[data-hero]');
  if (!root) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 1024px) and (orientation: portrait)').matches;
  const set = mobile ? 'm' : 'd';

  const layers = [...root.querySelectorAll('[data-bg]')];
  const packs = PACKS.map((p, i) => {
    const cv = document.createElement('canvas');
    cv.className = 'hero-film';
    layers[i].style.background = p.bg;
    layers[i].append(cv);
    return { ...p, n: p.count[set], cv, ctx: cv.getContext('2d'), frames: [], progress: 0, drawn: -1 };
  });

  /* ---------- Loading: first frame of each pack, then pack by pack, coarse-to-fine ---------- */
  const load = (p, k) => new Promise((res) => {
    if (p.frames[k]) return res();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { p.frames[k] = img; if (k === nearest(p, Math.round(p.progress * (p.n - 1)))) draw(p, true); res(); };
    img.onerror = res;
    img.src = `/frames/${p.id}/${set}/${pad(k + 1)}.webp`;
  });
  const order = (n) => {
    const seen = new Set(), out = [];
    for (const step of [16, 8, 4, 2, 1]) for (let k = 0; k < n; k += step) if (!seen.has(k)) { seen.add(k); out.push(k); }
    if (!seen.has(n - 1)) out.push(n - 1);
    return out;
  };
  async function loadAll() {
    await Promise.all(packs.map((p) => load(p, 0)));
    for (const p of packs) {
      const ks = order(p.n);
      for (let i = 0; i < ks.length; i += 6) await Promise.all(ks.slice(i, i + 6).map((k) => load(p, k)));
    }
  }
  loadAll();

  function nearest(p, k) {
    for (let d = 0; d < p.n; d++) {
      if (p.frames[k - d]) return k - d;
      if (p.frames[k + d]) return k + d;
    }
    return -1;
  }

  /* ---------- Drawing ---------- */
  let W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = layers[0].clientWidth; H = layers[0].clientHeight;
    packs.forEach((p) => { p.cv.width = Math.round(W * dpr); p.cv.height = Math.round(H * dpr); p.drawn = -1; draw(p, true); });
  }

  function rect(img) {
    // Desktop: film sits a little right of centre, big enough to fill the stage.
    // Mobile portrait: square crop sits between the headline and the copy.
    if (mobile) {
      const s = Math.min(W * 1.12, H * 0.5);
      return { x: (W - s) / 2, y: H * 0.545 - s / 2, w: s, h: s };
    }
    const h = Math.min(H * 0.86, (W * 0.82) / (img.width / img.height));
    const w = h * (img.width / img.height);
    return { x: W * 0.525 - w / 2, y: H * 0.53 - h / 2, w, h };
  }

  function feather(ctx, r, bg) {
    const f = Math.min(r.w, r.h) * (mobile ? 0.16 : 0.09);
    const g = (x0, y0, x1, y1, fx, fy, fw, fh) => {
      const gr = ctx.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, bg); gr.addColorStop(1, bg + '00');
      ctx.fillStyle = gr; ctx.fillRect(fx, fy, fw, fh);
    };
    g(r.x, 0, r.x + f, 0, r.x - 1, r.y - 1, f + 1, r.h + 2);                      // left
    g(r.x + r.w, 0, r.x + r.w - f, 0, r.x + r.w - f, r.y - 1, f + 1, r.h + 2);   // right
    g(0, r.y, 0, r.y + f, r.x - 1, r.y - 1, r.w + 2, f + 1);                      // top
    g(0, r.y + r.h, 0, r.y + r.h - f * 1.4, r.x - 1, r.y + r.h - f * 1.4, r.w + 2, f * 1.4 + 1); // bottom
  }

  function draw(p, force = false) {
    const target = Math.round(p.progress * (p.n - 1));
    const k = nearest(p, target);
    if (k < 0 || (!force && k === p.drawn)) return;
    const img = p.frames[k];
    const { ctx } = p;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = p.bg; ctx.fillRect(0, 0, W, H);
    const r = rect(img);
    ctx.drawImage(img, r.x, r.y, r.w, r.h);
    feather(ctx, r, p.bg);
    p.drawn = k;
  }

  resize();
  addEventListener('resize', () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 120); });

  /* ---------- Choreography ---------- */
  const ghosts = [...root.querySelectorAll('[data-ghost]')].map((el) => el.querySelectorAll('span'));
  const copies = root.querySelectorAll('[data-pack-copy]');
  const nows = root.querySelectorAll('[data-now]');
  const fills = root.querySelectorAll('.hero-dot-fill');
  const dots = root.querySelectorAll('[data-dot]');
  const stageFilm = root.querySelector('.hero-bg');

  ghosts.forEach((g) => gsap.set(g, { yPercent: 110, opacity: 0 }));
  gsap.timeline({ delay: 0.15 })
    .from(root.querySelectorAll('.hero-title .split-line > span'), { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.09 }, 0)
    .from(root.querySelectorAll('.hero-eyebrow, .hero-sub, [data-pack-copy="0"], .hero-foot'), { autoAlpha: 0, y: 18, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.3)
    .fromTo(stageFilm, { scale: 1.08, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.6, ease: 'power3.out' }, 0)
    .to(ghosts[0], { yPercent: 0, opacity: 1, duration: 1.2, ease: 'power4.out', stagger: 0.05 }, 0.2);

  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const T = [0, 3.4, 6.8, 10];
  const play = (i, from, to) => tl.fromTo(packs[i], { progress: 0 }, { progress: 1, duration: to - from, onUpdate: () => draw(packs[i]) }, from);

  function swap(from, to, at) {
    tl.fromTo(layers[to], { clipPath: 'circle(0% at 55% 110%)' }, { clipPath: 'circle(150% at 55% 110%)', duration: 1.2, ease: 'power2.inOut' }, at)
      .to(ghosts[from], { yPercent: -110, opacity: 0, duration: 0.6, stagger: 0.03, ease: 'power2.in' }, at)
      .fromTo(ghosts[to], { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.04, ease: 'power3.out' }, at + 0.6)
      .to(copies[from], { autoAlpha: 0, y: -24, duration: 0.45 }, at)
      .fromTo(copies[to], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, at + 0.7)
      .to(nows[from], { opacity: 0, y: -10, duration: 0.4 }, at)
      .fromTo(nows[to], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, at + 0.7);
  }

  play(0, 0, T[1] - 0.5);
  swap(0, 1, T[1] - 0.4);
  play(1, T[1] + 0.8, T[2] - 0.5);
  swap(1, 2, T[2] - 0.4);
  play(2, T[2] + 0.8, T[3]);
  tl.fromTo(fills[0], { scaleX: 0 }, { scaleX: 1, duration: T[1] }, 0)
    .fromTo(fills[1], { scaleX: 0 }, { scaleX: 1, duration: T[2] - T[1] }, T[1])
    .fromTo(fills[2], { scaleX: 0 }, { scaleX: 1, duration: T[3] - T[2] }, T[2]);

  const st = ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', animation: tl, scrub: reduced ? true : 0.6 });

  dots.forEach((d, i) => d.addEventListener('click', () => {
    const f = [0.0, (T[1] + 0.8) / T[3], (T[2] + 0.8) / T[3]][i];
    const y = st.start + (st.end - st.start) * f + (i ? 2 : 0);
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
  }));

  // Gentle pointer parallax on the film (desktop)
  if (!mobile && !reduced) {
    const qx = gsap.quickTo(stageFilm, 'x', { duration: 1.2, ease: 'power3.out' });
    const qy = gsap.quickTo(stageFilm, 'y', { duration: 1.2, ease: 'power3.out' });
    addEventListener('pointermove', (e) => { qx((e.clientX / innerWidth - 0.5) * -14); qy((e.clientY / innerHeight - 0.5) * -10); }, { passive: true });
  }
  return { st };
}
