// Davat homepage hero — scroll-scrubbed product films (Google Flow / Veo clips → WebP frame sequences).
// Love Apple → Mozzy → Changer. Each pack has its own canvas inside a colour layer that "pours" in.
import { gsap } from 'gsap';
import { Observer } from 'gsap/Observer';

gsap.registerPlugin(Observer);

// `secs` = how long each film takes to play on screen. Love Apple's clip has much faster
// motion than the others, so it gets more time to feel the same pace.
const PACKS = [
  { id: 'loveapple', bg: '#F6DED8', count: { d: 78, m: 52 }, secs: 3.3 },
  { id: 'mozzy', bg: '#FCE6C5', count: { d: 94, m: 63 }, secs: 2.8 },
  { id: 'changer', bg: '#DAE8F6', count: { d: 94, m: 63 }, secs: 2.9 },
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
  const ready = [];
  async function loadAll() {
    await Promise.all(packs.map((p) => load(p, 0)));
    for (const [i, p] of packs.entries()) {
      const ks = order(p.n);
      for (let j = 0; j < ks.length; j += 6) await Promise.all(ks.slice(j, j + 6).map((k) => load(p, k)));
      ready[i]?.();
    }
  }
  const packReady = packs.map((_, i) => new Promise((res) => (ready[i] = res)));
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

  /* ---------- Choreography ----------
     The hero shows one drink at a time and plays each product film from start to end.
     • Autoplay: every 5 s the next drink pours in and its film plays (loops Changer → Love Apple).
     • Scroll / swipe / arrow keys while the hero is at the top: down = next drink, up = the
       current film plays backwards and the previous drink returns. After Changer, scrolling
       down releases the page. While a film plays, input waits — a film never stops halfway. */
  const ghosts = [...root.querySelectorAll('[data-ghost]')].map((el) => el.querySelectorAll('span'));
  const copies = [...root.querySelectorAll('[data-pack-copy]')];
  const rings = copies.map((c) => c.querySelector('[data-ring]'));
  const nows = [...root.querySelectorAll('[data-now]')];
  const fills = [...root.querySelectorAll('.hero-dot-fill')];
  const dots = [...root.querySelectorAll('[data-dot]')];
  const stageFilm = root.querySelector('.hero-bg');
  const dur = (i) => packs[i].secs * (mobile ? 0.92 : 1);
  const SLOT = 5;                       // seconds each drink is on stage during autoplay
  const STEPS = packs.length;

  // `played` = films run forward: 0 = Love Apple at its first frame, 1 = Love Apple played,
  // 2 = Mozzy played, 3 = Changer played.
  let played = 0, busy = true, engaged = false, releasing = false, heroVisible = true;
  const current = () => Math.max(played - 1, 0);
  const setProgress = (i, v) => { packs[i].progress = v; draw(packs[i]); };

  ghosts.forEach((g) => gsap.set(g, { yPercent: 110, opacity: 0 }));
  copies.forEach((c, i) => i && gsap.set(c, { autoAlpha: 0 }));
  nows.forEach((n, i) => i && gsap.set(n, { opacity: 0 }));
  layers.forEach((l, i) => gsap.set(l, { clipPath: i ? 'circle(0% at 55% 110%)' : 'circle(150% at 55% 110%)' }));
  fills.forEach((f) => gsap.set(f, { scaleX: 0, transformOrigin: 'left' }));
  rings.forEach((r) => r && gsap.set(r, { strokeDashoffset: 1 }));

  const film = (tl, i, at, fwd = true) => tl
    .fromTo(packs[i], { progress: fwd ? 0 : 1 }, { progress: fwd ? 1 : 0, duration: dur(i), ease: 'sine.inOut', onUpdate: () => draw(packs[i]) }, at)
    .fromTo(fills[i], { scaleX: fwd ? 0 : 1 }, { scaleX: fwd ? 1 : 0, duration: dur(i), ease: 'sine.inOut' }, at);

  function swapText(tl, from, to, at) {
    if (from === to) return;
    const fwd = to > from || (from === STEPS - 1 && to === 0);
    tl.to(ghosts[from], { yPercent: fwd ? -110 : 110, opacity: 0, duration: 0.55, stagger: 0.03, ease: 'power2.in' }, at)
      .fromTo(ghosts[to], { yPercent: fwd ? 110 : -110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.04, ease: 'power3.out' }, at + 0.55)
      .to(copies[from], { autoAlpha: 0, y: fwd ? -24 : 24, duration: 0.4 }, at)
      .fromTo(copies[to], { autoAlpha: 0, y: fwd ? 24 : -24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, at + 0.6)
      .to(nows[from], { opacity: 0, duration: 0.3 }, at)
      .to(nows[to], { opacity: 1, duration: 0.4 }, at + 0.6);
  }

  /* ---------- Autoplay timer (also drives the ring on the card) ---------- */
  let timer = null, ringTween = null;
  function schedule(delay = SLOT) {
    timer?.kill(); ringTween?.kill();
    const r = rings[current()];
    if (r) ringTween = gsap.fromTo(r, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: delay, ease: 'none' });
    timer = gsap.delayedCall(delay, auto);
  }
  function pauseAuto() { timer?.pause(); ringTween?.pause(); }
  function resumeAuto() { if (timer && !busy) { timer.resume(); ringTween?.resume(); } }
  function auto() {
    if (!heroVisible || document.hidden) { schedule(1.5); return; }
    if (busy) { schedule(1); return; }
    if (played < STEPS) step(1);
    else wrap();
  }

  function finish(elapsed = 0) {
    // short cool-down so trackpad momentum can't trigger another film by itself
    gsap.delayedCall(0.35, () => { busy = false; });
    schedule(Math.max(1.2, SLOT - elapsed));
  }

  // Intro: headline and Love Apple rise in, then autoplay begins.
  const intro = gsap.timeline({ delay: 0.15, onComplete: () => { busy = false; schedule(1.2); } });
  intro
    .from(root.querySelectorAll('.hero-title .split-line > span'), { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.09 }, 0)
    .from(root.querySelectorAll('.hero-eyebrow, .hero-sub, [data-pack-copy="0"], .hero-foot'), { autoAlpha: 0, y: 18, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.3)
    .fromTo(stageFilm, { scale: 1.06, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.4, ease: 'power3.out' }, 0)
    .to(ghosts[0], { yPercent: 0, opacity: 1, duration: 1.2, ease: 'power4.out', stagger: 0.05 }, 0.2);

  // One step forward (+1) or back (-1).
  function step(dir, done) {
    const to = played + dir;
    if (to < 0 || to > STEPS) return false;
    if (dir > 0 && !loaded[to - 1]) {
      busy = true;
      Promise.race([packReady[to - 1], new Promise((r) => setTimeout(r, 2500))]).then(() => { busy = false; loaded[to - 1] = true; step(dir, done); });
      return true;
    }
    busy = true; timer?.kill(); ringTween?.kill();
    const tl = gsap.timeline({ onComplete: () => (done ? done() : finish(tl.duration())) });
    if (dir > 0) {
      const i = to - 1;
      if (i > 0) {
        setProgress(i, 0);
        tl.to(layers[i], { clipPath: 'circle(150% at 55% 110%)', duration: 1.0, ease: 'power2.inOut' }, 0);
        swapText(tl, i - 1, i, 0);
        film(tl, i, 0.7, true);
      } else film(tl, 0, 0, true);
    } else {
      const i = played - 1;
      film(tl, i, 0, false);
      if (i > 0) {
        tl.to(layers[i], { clipPath: 'circle(0% at 55% 110%)', duration: 1.0, ease: 'power2.inOut' }, dur(i) - 0.15);
        swapText(tl, i, i - 1, dur(i) - 0.15);
      }
    }
    played = to;
    return true;
  }

  // Autoplay loop: from Changer back to Love Apple — the colours drain away, Love Apple plays.
  function wrap() {
    busy = true; timer?.kill(); ringTween?.kill();
    setProgress(0, 0);
    const tl = gsap.timeline({ onComplete: () => finish(tl.duration()) });
    for (let i = STEPS - 1; i > 0; i--) {
      tl.to(layers[i], { clipPath: 'circle(0% at 55% 110%)', duration: 1.0, ease: 'power2.inOut' }, 0)
        .to(fills[i], { scaleX: 0, duration: 0.6 }, 0);
    }
    swapText(tl, STEPS - 1, 0, 0);
    film(tl, 0, 0.8, true);
    played = 1;
  }

  // Walk step by step to a target (progress bars)
  function walkTo(target) {
    if (busy) return;
    const run = () => (played === target ? finish(0) : step(Math.sign(target - played), run));
    run();
  }

  const loaded = packs.map(() => false);
  packReady.forEach((pr, i) => pr.then(() => (loaded[i] = true)));

  /* ---------- Scroll hold / release ---------- */
  const heroBottom = () => root.offsetTop + root.offsetHeight;
  const obs = Observer.create({
    target: window, type: 'wheel,touch', wheelSpeed: -1, tolerance: 14, preventDefault: true,
    onUp: () => next(), onDown: () => prev(),
  });
  obs.disable();

  function engage() {
    if (engaged || reduced) return;
    engaged = true; releasing = false;
    if (lenis) { lenis.scrollTo(0, { immediate: true, force: true }); lenis.stop(); } else { scrollTo(0, 0); document.documentElement.style.overflow = 'hidden'; }
    obs.enable();
  }
  function release() {
    engaged = false; releasing = true;
    obs.disable();
    const y = heroBottom();
    const done = () => { releasing = false; };
    if (lenis) {
      lenis.start();
      lenis.scrollTo(y, { duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 3), onComplete: done });
    } else {
      document.documentElement.style.overflow = '';
      scrollTo({ top: y, behavior: 'smooth' });
    }
    setTimeout(done, 1500); // safety: if the glide is interrupted, scrolling back up must still re-engage
  }
  function next() {
    if (busy) return;
    if (played >= STEPS) return release();
    step(1);
  }
  function prev() {
    if (busy) return;
    if (played > 0) step(-1);
  }

  const atTop = () => (lenis ? lenis.scroll : scrollY) <= 2;
  if (atTop()) engage();
  const onScroll = () => {
    if (engaged || !atTop()) return;
    if (releasing && !(lenis && lenis.direction < 0)) return; // still gliding down
    engage();
  };
  lenis ? lenis.on('scroll', onScroll) : addEventListener('scroll', onScroll, { passive: true });

  new IntersectionObserver(([e]) => { heroVisible = e.intersectionRatio > 0.5; heroVisible ? resumeAuto() : pauseAuto(); }, { threshold: [0, 0.5, 1] }).observe(root);

  addEventListener('keydown', (e) => {
    if (!engaged) return;
    if (['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); next(); }
    if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
  });

  dots.forEach((d, i) => d.addEventListener('click', () => {
    if (!engaged) { lenis ? lenis.scrollTo(0, { duration: 1.2, onComplete: () => { engage(); walkTo(i + 1); } }) : (scrollTo(0, 0), engage(), walkTo(i + 1)); return; }
    walkTo(i + 1);
  }));

  // Pause the countdown while someone is reading the card
  copies.forEach((c) => {
    c.addEventListener('pointerenter', pauseAuto);
    c.addEventListener('pointerleave', resumeAuto);
  });

  // Gentle pointer parallax on the film (desktop)
  if (!mobile && !reduced) {
    const qx = gsap.quickTo(stageFilm, 'x', { duration: 1.2, ease: 'power3.out' });
    const qy = gsap.quickTo(stageFilm, 'y', { duration: 1.2, ease: 'power3.out' });
    addEventListener('pointermove', (e) => { qx((e.clientX / innerWidth - 0.5) * -14); qy((e.clientY / innerHeight - 0.5) * -10); }, { passive: true });
  }
  return { step };
}
