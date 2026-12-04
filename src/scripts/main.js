import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const html = document.documentElement;
html.classList.remove('no-js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) html.classList.add('reduced');

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
window.__lenis = lenis;

/* ---------- Page transition (first load + internal links) ---------- */
const pt = document.querySelector('[data-pt]');
if (pt) {
  const fill = pt.querySelector('.pt-fill'), logo = pt.querySelector('.pt-logo');
  gsap.timeline({ onComplete: () => pt.classList.add('done') })
    .fromTo(logo, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: reduced ? 0 : 0.45, ease: 'power2.out' })
    .to(logo, { autoAlpha: 0, y: -10, duration: reduced ? 0 : 0.35, ease: 'power2.in' }, '+=0.15')
    .to(fill, { scaleY: 0, transformOrigin: 'top', duration: reduced ? 0 : 0.8, ease: 'power4.inOut' }, '-=0.1');

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-transition]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    pt.classList.remove('done');
    gsap.timeline({ onComplete: () => (location.href = url.href) })
      .fromTo(fill, { scaleY: 0, transformOrigin: 'bottom' }, { scaleY: 1, duration: reduced ? 0 : 0.7, ease: 'power4.inOut' })
      .fromTo(logo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, '-=0.2');
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { gsap.set(fill, { scaleY: 0 }); gsap.set(logo, { autoAlpha: 0 }); pt.classList.add('done'); } });
}

/* ---------- Header ---------- */
const hdr = document.querySelector('[data-hdr]');
if (hdr) {
  let lastY = 0;
  const megaBtn = hdr.querySelector('[data-mega-btn]');
  const mega = hdr.querySelector('[data-mega]');
  const burger = hdr.querySelector('[data-burger]');
  const mnav = hdr.querySelector('[data-mnav]');
  const onScroll = (y) => {
    hdr.classList.toggle('is-solid', y > 40);
    const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (!hdr.classList.contains('mega-open') && !hdr.classList.contains('mnav-open')) {
      if (goingDown && y > 400) hdr.classList.add('is-hidden');
      else if (goingUp) hdr.classList.remove('is-hidden');
    }
    lastY = y;
  };
  lenis ? lenis.on('scroll', ({ scroll }) => onScroll(scroll)) : addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  const setMega = (open) => {
    hdr.classList.toggle('mega-open', open);
    megaBtn?.setAttribute('aria-expanded', String(open));
    mega?.setAttribute('aria-hidden', String(!open));
  };
  let megaTimer;
  megaBtn?.addEventListener('click', () => setMega(!hdr.classList.contains('mega-open')));
  megaBtn?.parentElement.addEventListener('mouseenter', () => { clearTimeout(megaTimer); setMega(true); });
  hdr.addEventListener('mouseleave', () => { megaTimer = setTimeout(() => setMega(false), 180); });
  mega?.addEventListener('mouseenter', () => clearTimeout(megaTimer));
  hdr.querySelectorAll('.hdr-nav li:not(.has-mega)').forEach((li) => li.addEventListener('mouseenter', () => setMega(false)));

  const setMnav = (open) => {
    hdr.classList.toggle('mnav-open', open);
    burger?.setAttribute('aria-expanded', String(open));
    mnav?.setAttribute('aria-hidden', String(!open));
    open ? lenis?.stop() : lenis?.start();
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger?.addEventListener('click', () => setMnav(!hdr.classList.contains('mnav-open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMega(false); setMnav(false); } });
}

/* ---------- Split headings into words ---------- */
function splitWords(el) {
  const out = document.createDocumentFragment();
  el.childNodes.forEach((node) => {
    if (node.nodeType === 3) {
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { out.append(' '); return; }
        const w = document.createElement('span'); w.className = 'w';
        const i = document.createElement('span'); i.textContent = part;
        w.append(i); out.append(w);
      });
    } else if (node.nodeType === 1) {
      const clone = node.cloneNode(false);
      splitWords(node); // recurse into <em>
      while (node.firstChild) clone.append(node.firstChild);
      const w = document.createElement('span'); w.className = 'w';
      const i = document.createElement('span'); i.append(clone);
      w.append(i); out.append(w);
    }
  });
  el.textContent = '';
  el.append(out);
}
const style = document.createElement('style');
style.textContent = '.w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.1em;margin-bottom:-.1em}.w>span{display:inline-block}.w .w{overflow:visible}';
document.head.append(style);

document.querySelectorAll('[data-split]').forEach((el) => {
  splitWords(el);
  if (reduced) return;
  const words = el.querySelectorAll(':scope > .w > span');
  gsap.from(words, {
    yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.06,
    scrollTrigger: { trigger: el, start: 'top 85%', once: true },
  });
});

/* ---------- Generic reveals ---------- */
if (!reduced) {
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });
  gsap.utils.toArray('[data-cat]').forEach((el, i) => {
    gsap.from(el, { y: 80, opacity: 0, duration: 1.2, ease: 'power3.out', delay: (i % 4) * 0.1, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });
} else {
  gsap.set('[data-reveal]', { opacity: 1, y: 0 });
}

/* ---------- Counters ---------- */
document.querySelectorAll('[data-count]').forEach((el) => {
  const end = +el.dataset.count, plain = el.dataset.plain;
  const from = plain ? end - 26 : 0;
  const obj = { v: from };
  const fmt = (v) => (plain ? String(Math.round(v)) : Math.round(v).toLocaleString('en-IN'));
  el.textContent = fmt(reduced ? end : from);
  if (reduced) return;
  ScrollTrigger.create({
    trigger: el, start: 'top 85%', once: true,
    onEnter: () => gsap.to(obj, { v: end, duration: 2, ease: 'power3.out', onUpdate: () => (el.textContent = fmt(obj.v)) }),
  });
});

/* ---------- Marquee: speeds up with scroll, slows and previews the drink on hover ---------- */
const track = document.querySelector('[data-marquee]');
const mq = document.querySelector('[data-mq]');
if (track && !reduced) {
  const loop = gsap.to(track, { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });
  let hovering = false;
  lenis?.on('scroll', ({ velocity }) => { if (!hovering) gsap.to(loop, { timeScale: 1 + Math.min(Math.abs(velocity) / 6, 5) * Math.sign(velocity || 1), duration: 0.3, overwrite: true }); });

  const pv = mq.querySelector('[data-mq-preview]');
  const pvImg = pv.querySelector('img');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    const qx = gsap.quickTo(pv, 'x', { duration: 0.5, ease: 'power3.out' });
    const qy = gsap.quickTo(pv, 'y', { duration: 0.5, ease: 'power3.out' });
    let tilt = 0, lastX = 0;
    mq.addEventListener('pointermove', (e) => {
      qx(e.clientX); qy(e.clientY - 40);
      tilt = gsap.utils.clamp(-14, 14, (e.clientX - lastX) * 0.9); lastX = e.clientX;
      gsap.to(pv, { rotation: tilt, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
    });
    let current = null;
    mq.addEventListener('pointerover', (e) => {
      const n = e.target.closest('.mq-name'); if (!n || n === current) return;
      current?.classList.remove('on'); current = n; n.classList.add('on');
      hovering = true; mq.classList.add('is-hover');
      gsap.to(loop, { timeScale: 0.12, duration: 0.6, overwrite: true });
      pvImg.src = n.dataset.mqImg;
      pv.style.setProperty('--mq-shade', n.dataset.mqShade);
      gsap.fromTo(pvImg, { yPercent: 30, scale: 0.7, rotation: -18 }, { yPercent: 0, scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(1.8)' });
      gsap.to(pv, { scale: 1, xPercent: -50, yPercent: -50, duration: 0.5, ease: 'back.out(1.6)' });
    });
    mq.addEventListener('pointerleave', () => {
      current?.classList.remove('on'); current = null; hovering = false; mq.classList.remove('is-hover');
      gsap.to(pv, { scale: 0, duration: 0.35, ease: 'power2.in' });
      gsap.to(loop, { timeScale: 1, duration: 0.8, overwrite: true });
    });
    // Preload preview images
    mq.querySelectorAll('.mq-name').forEach((n) => { const i = new Image(); i.src = n.dataset.mqImg; });
  }
}

/* ---------- Story: packs fan out as the card scrolls in ---------- */
const fan = document.querySelector('[data-story-visual]');
if (fan && !reduced) {
  gsap.timeline({ scrollTrigger: { trigger: fan, start: 'top 85%', end: 'center 45%', scrub: 0.8 } })
    .fromTo(fan.querySelector('.fan-l'), { rotation: 0, xPercent: 0 }, { rotation: -14, xPercent: -52, ease: 'none' }, 0)
    .fromTo(fan.querySelector('.fan-r'), { rotation: 0, xPercent: 0 }, { rotation: 14, xPercent: 52, ease: 'none' }, 0)
    .fromTo(fan.querySelector('.fan-c'), { yPercent: 18 }, { yPercent: 0, ease: 'none' }, 0)
    .fromTo(fan.querySelector('.story-sun'), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, ease: 'none' }, 0);
  fan.addEventListener('pointermove', (e) => {
    const r = fan.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(fan.querySelector('.story-fan'), { x: x * 18, y: y * 10, duration: 0.8, ease: 'power3.out' });
  });
}

/* ---------- Small touches ---------- */
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (finePointer && !reduced) {
  // 3D tilt + light on cards
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    gsap.set(el, { transformPerspective: 900 });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      ry((x - 0.5) * 10); rx((0.5 - y) * 8);
      el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
  // Magnetic buttons
  document.querySelectorAll('.btn, .hc-cta, .ftr-top').forEach((b) => {
    const qx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' });
    const qy = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.22); qy((e.clientY - r.top - r.height / 2) * 0.3); });
    b.addEventListener('pointerleave', () => { qx(0); qy(0); });
  });
  // Investors: soft light follows the cursor
  const glow = document.querySelector('[data-glow]');
  glow?.addEventListener('pointermove', (e) => { const r = glow.getBoundingClientRect(); glow.style.setProperty('--gx', `${e.clientX - r.left}px`); glow.style.setProperty('--gy', `${e.clientY - r.top}px`); });
}
// Partner cards: sage fills in from wherever the pointer enters
document.querySelectorAll('[data-fill]').forEach((a) => a.addEventListener('pointerenter', (e) => {
  const r = a.getBoundingClientRect();
  a.style.setProperty('--fx', `${e.clientX - r.left}px`); a.style.setProperty('--fy', `${e.clientY - r.top}px`);
}));
// Footer sign-off: letters lift on hover
document.querySelectorAll('[data-wave]').forEach((el) => {
  const wrap = (node) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((word) => {
          if (!word) return;
          if (/^\s+$/.test(word)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.style.cssText = 'display:inline-block;white-space:nowrap';
          [...word].forEach((ch) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; w.append(s); });
          frag.append(w);
        });
        c.replaceWith(frag);
      } else wrap(c);
    });
  };
  wrap(el);
});
document.querySelector('[data-top]')?.addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 2 }) : scrollTo({ top: 0, behavior: 'smooth' })));

/* ---------- Bottling line in the quality film ---------- */
const line = document.querySelector('.qual-line');
if (line && !reduced) {
  gsap.fromTo(line, { xPercent: 0 }, { xPercent: -45, ease: 'none', scrollTrigger: { trigger: '[data-film]', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
}

/* ---------- Reach map ---------- */
const map = document.querySelector('[data-map]');
if (map) {
  const order = ['gj', 'rj', 'mp', 'mh'];
  const light = () => {
    order.forEach((id, i) => setTimeout(() => map.querySelector(`[data-state="${id}"]`)?.classList.add('lit'), reduced ? 0 : i * 260));
    if (!reduced) {
      gsap.to(map.querySelectorAll('.route'), { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', stagger: 0.25, delay: 0.4 });
      gsap.to(map.querySelectorAll('.pin'), { attr: { r: 5 }, duration: 0.6, ease: 'back.out(3)', stagger: 0.25, delay: 1.2 });
    } else {
      gsap.set(map.querySelectorAll('.route'), { strokeDashoffset: 0 });
      gsap.set(map.querySelectorAll('.pin'), { attr: { r: 5 } });
    }
  };
  ScrollTrigger.create({ trigger: map, start: 'top 75%', once: true, onEnter: light });

  const tip = map.querySelector('[data-map-tip]');
  const names = { gj: 'Gujarat', rj: 'Rajasthan', mp: 'Madhya Pradesh', mh: 'Maharashtra' };
  const hot = (id, on) => {
    map.querySelector(`[data-state="${id}"]`)?.classList.toggle('hot', on);
    document.querySelector(`[data-reach="${id}"]`)?.classList.toggle('hot', on);
    if (on) {
      const st = map.querySelector(`[data-state="${id}"]`).getBoundingClientRect(), m = map.getBoundingClientRect();
      tip.textContent = `${names[id]} · Davat is here`;
      tip.style.left = `${st.left - m.left + st.width / 2}px`; tip.style.top = `${st.top - m.top + st.height / 2}px`;
    }
    tip.classList.toggle('on', on);
  };
  Object.keys(names).forEach((id) => {
    map.querySelector(`[data-state="${id}"]`)?.addEventListener('pointerenter', () => hot(id, true));
    map.querySelector(`[data-state="${id}"]`)?.addEventListener('pointerleave', () => hot(id, false));
    document.querySelector(`[data-reach="${id}"]`)?.addEventListener('pointerenter', () => hot(id, true));
    document.querySelector(`[data-reach="${id}"]`)?.addEventListener('pointerleave', () => hot(id, false));
  });
}

/* ---------- Partner card ---------- */
if (!reduced) {
  gsap.fromTo('[data-partner]', { scale: 0.94, borderRadius: 64 }, { scale: 1, borderRadius: 36, ease: 'none', scrollTrigger: { trigger: '[data-partner]', start: 'top bottom', end: 'top 40%', scrub: 0.6 } });
}

/* ---------- Cookie consent (DPDP) ---------- */
const ck = document.querySelector('[data-cookie]');
if (ck) {
  const KEY = 'davat-consent';
  const show = () => { ck.hidden = false; html.classList.add('cookie-open'); if (!reduced) gsap.fromTo(ck, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', delay: 1.6 }); };
  const hide = () => { gsap.to(ck, { y: 30, autoAlpha: 0, duration: 0.4, onComplete: () => { ck.hidden = true; html.classList.remove('cookie-open'); } }); };
  if (!store.get(KEY)) show();
  const prefs = ck.querySelector('[data-cookie-prefs]');
  ck.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ck]'); if (!b) return;
    const a = b.dataset.ck;
    if (a === 'prefs') {
      if (prefs.hidden) { prefs.hidden = false; b.textContent = 'Save choices'; return; }
      store.set(KEY, ck.querySelector('[data-ck-analytics]').checked ? 'all' : 'essential'); hide(); return;
    }
    store.set(KEY, a); hide();
  });
  document.querySelectorAll('[data-cookie-open]').forEach((b) => b.addEventListener('click', () => { gsap.set(ck, { autoAlpha: 1, y: 0 }); ck.hidden = false; html.classList.add('cookie-open'); }));
}

/* ---------- Static help assistant ---------- */
const chat = document.querySelector('[data-chat]');
if (chat) {
  const c = window.__DAVAT_CONTACT__ || {};
  const panel = chat.querySelector('[data-chat-panel]');
  const log = chat.querySelector('[data-chat-log]');
  const answers = {
    distributor: ['Become a distributor', 'Wonderful! Share a few details on our <a href="/partner">partner page</a> and our sales team will call you back.'],
    export: ['Export enquiry', 'We’d love to talk. Use the export form on our <a href="/partner">partner page</a>; tell us your country, products of interest and volumes.'],
    buy: ['Where can I buy Davat?', 'Davat is available across Gujarat, Maharashtra, Madhya Pradesh and Rajasthan. A store finder is coming soon. Until then, our <a href="/reach">reach page</a> has details.'],
    care: ['Talk to customer care', `Call us on <a href="${c.careHref}">${c.care}</a> or write to <a href="mailto:${c.email}">${c.email}</a> (${c.hours}).`],
  };
  const toggle = (open) => {
    panel.hidden = !open;
    chat.querySelector('.chat-fab').setAttribute('aria-expanded', String(open));
    if (open && !reduced) gsap.fromTo(panel, { scale: 0.92, autoAlpha: 0, y: 10 }, { scale: 1, autoAlpha: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' });
  };
  chat.querySelectorAll('[data-chat-toggle]').forEach((b) => b.addEventListener('click', () => toggle(panel.hidden)));
  chat.querySelector('[data-chat-opts]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const [q, a] = answers[b.dataset.q];
    const me = document.createElement('p'); me.className = 'msg me'; me.textContent = q; log.append(me);
    setTimeout(() => { const bot = document.createElement('p'); bot.className = 'msg bot'; bot.innerHTML = a; log.append(bot); log.scrollTop = log.scrollHeight; }, 380);
    log.scrollTop = log.scrollHeight;
  });
}

/* ---------- 3D hero ---------- */
if (document.querySelector('[data-hero]')) {
  if (reduced) {
    html.classList.add('no-webgl');
  } else {
    import('./heroFrames.js').then(({ initHeroFrames }) => initHeroFrames({ lenis })).catch((err) => {
      console.error('[Davat] hero failed', err);
      html.classList.add('no-webgl');
    });
  }
}

addEventListener('load', () => ScrollTrigger.refresh());
