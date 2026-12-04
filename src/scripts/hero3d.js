// Davat homepage hero — real-time 3D stage (Three.js) choreographed by scroll (GSAP).
// Love Apple → Mozzy → Changer. Bottles are the client's pack photos placed in depth;
// Changer is a modelled aluminium can with a redrawn HD label.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { changerLabel, appleSlice, leaf, shadowTex } from './textures.js';

gsap.registerPlugin(ScrollTrigger);

const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);

export async function initHero({ lenis } = {}) {
  const root = document.querySelector('[data-hero]');
  const cvs = root?.querySelector('[data-hero-canvas]');
  if (!root || !cvs) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  const isSmall = () => innerWidth < 1024;
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall() ? 1.6 : 1.9));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  // Lights (env does most of the work; these shape the can)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf3e6d8, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(4, 2, -3); scene.add(rim);

  const stage = new THREE.Group(); scene.add(stage);
  const loader = new THREE.TextureLoader();
  const loadTex = (url) => new Promise((res) => loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); res(t); }));

  const SHADOW = shadowTex();
  const BASE_H = 3.2;               // product height in world units before responsive scale
  const small = isSmall();
  const propCount = small ? 0.6 : 1;

  /* ---------- Products ---------- */
  function photoBottle(tex) {
    const img = tex.image;
    const h = BASE_H, w = h * (img.width / img.height);
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, toneMapped: false, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    g.add(mesh);
    g.userData.mats = [mat];
    return g;
  }

  async function changerCan() {
    const g = new THREE.Group();
    const r = 0.5, h = BASE_H * 0.94;
    const bodyTop = h / 2 - 0.2, bodyBot = -h / 2 + 0.14;
    const label = await changerLabel(renderer);
    const bodyMat = new THREE.MeshPhysicalMaterial({ map: label, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, bodyTop - bodyBot, 128, 1, true, -Math.PI, Math.PI * 2), bodyMat);
    body.position.y = (bodyTop + bodyBot) / 2;
    g.add(body);

    const metal = new THREE.MeshStandardMaterial({ color: 0xd2d7db, metalness: 1, roughness: 0.22, transparent: true });
    const topPts = [
      [r, bodyTop], [r * 0.985, bodyTop + 0.05], [r * 0.9, bodyTop + 0.15], [r * 0.86, bodyTop + 0.19],
      [r * 0.88, bodyTop + 0.205], [r * 0.86, bodyTop + 0.215], [r * 0.8, bodyTop + 0.2], [r * 0.78, bodyTop + 0.17], [0, bodyTop + 0.17],
    ].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
    g.add(new THREE.Mesh(new THREE.LatheGeometry(topPts, 96), metal));
    const botPts = [
      [0, bodyBot - 0.06], [r * 0.72, bodyBot - 0.12], [r * 0.82, bodyBot - 0.14], [r * 0.92, bodyBot - 0.1], [r, bodyBot - 0.02], [r, bodyBot],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(botPts, 96), metal));
    // Ring-pull hint
    const tab = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 10, 40), metal);
    tab.rotation.x = Math.PI / 2; tab.position.set(0.08, bodyTop + 0.18, 0.05); tab.scale.set(1.3, 0.8, 1);
    g.add(tab);

    g.userData.mats = [bodyMat, metal];
    g.userData.isCan = true;
    return g;
  }

  const [appleTex, mangoTex] = await Promise.all([loadTex('/img/loveapple.webp'), loadTex('/img/mozzy.webp')]);
  const products = [photoBottle(appleTex), photoBottle(mangoTex), await changerCan()];

  /* ---------- Props per flavour (real 3D where it pays off) ---------- */
  const SLICE = appleSlice(), LEAF = leaf(), LEAF2 = leaf('#6a9a2c');

  function sprite(tex, size) {
    const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(m); s.scale.set(size, size, 1); s.userData.mat = m; return s;
  }
  const mangoMat = new THREE.MeshPhysicalMaterial({ color: 0xf7a21b, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color(0xffd27a), transparent: true });
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: 0.06, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.55, envMapIntensity: 1.6 });
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xd6ec2a, emissive: 0x7f9400, emissiveIntensity: 0.25, roughness: 0.32, metalness: 0.15, transparent: true });

  const boltShape = new THREE.Shape();
  [[0.05, 1], [0.5, 1], [0.18, 0.22], [0.58, 0.22], [-0.28, -1], [0.0, -0.12], [-0.38, -0.12]].forEach(([x, y], i) => (i ? boltShape.lineTo(x, y) : boltShape.moveTo(x, y)));
  const boltGeo = new THREE.ExtrudeGeometry(boltShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 });
  boltGeo.center();
  const cubeGeo = new RoundedBoxGeometry(0.3, 0.3, 0.3, 4, 0.07);
  const iceGeo = new RoundedBoxGeometry(0.42, 0.42, 0.42, 4, 0.08);

  function ring(n, make) {
    const items = [];
    for (let i = 0; i < Math.round(n * propCount); i++) {
      const o = make(i);
      const a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3);
      const rx = rand(1.2, 1.85), ry = rand(1.0, 1.8);
      const z = rand(-1.8, 2.0);
      let bx = Math.cos(a) * rx;
      if (z > 0 && Math.abs(bx) < 1.25) bx = Math.sign(bx || 1) * rand(1.25, 1.6); // keep the label clear
      o.userData.base = new THREE.Vector3(bx, Math.sin(a) * ry, bx < -0.4 ? Math.min(z, 0.4) : z);
      o.userData.spin = new THREE.Vector3(rand(-.6, .6), rand(-.6, .6), rand(-.4, .4));
      o.userData.phase = rand(0, Math.PI * 2);
      o.userData.rot0 = new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6));
      items.push(o);
    }
    return items;
  }

  const props = [
    ring(8, (i) => (i % 4 === 3 ? sprite(i % 2 ? LEAF : LEAF2, 0.42) : sprite(SLICE, rand(0.45, 0.62)))),
    ring(10, (i) => (i % 5 === 4 ? sprite(LEAF, 0.6) : new THREE.Mesh(cubeGeo, mangoMat))),
    ring(10, (i) => (i % 2 ? new THREE.Mesh(boltGeo, boltMat) : new THREE.Mesh(iceGeo, iceMat))),
  ];
  props[2].forEach((o) => { if (o.geometry === boltGeo) o.scale.setScalar(rand(0.28, 0.42)); });

  // Packs: product + shadow + props in one group
  const packs = products.map((p, i) => {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, depthWrite: false }));
    sh.position.set(0, -BASE_H / 2 - 0.12, -0.3); sh.rotation.x = -0.2;
    g.add(sh, p);
    props[i].forEach((o) => g.add(o));
    stage.add(g);
    g.visible = i === 0;
    return { g, product: p, shadow: sh, props: props[i], state: { in: i === 0 ? 0 : 0, out: 0, spin: 0 } };
  });

  /* ---------- Fizz: instanced rising bubbles ---------- */
  const BUB = small ? 40 : 80;
  const bubGeo = new THREE.SphereGeometry(1, 16, 12);
  const bubMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.38, envMapIntensity: 2 });
  const bubbles = new THREE.InstancedMesh(bubGeo, bubMat, BUB);
  const bubData = Array.from({ length: BUB }, () => ({ x: rand(-3.2, 3.2), y: rand(-4, 4), z: rand(-2, 2.5), s: rand(0.02, 0.07), v: rand(0.25, 0.8), w: rand(0, 6) }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  stage.add(bubbles);

  /* ---------- Layout ---------- */
  const view = { w: 1, h: 1, scale: 1, x: 0, y: 0 };
  function resize() {
    const w = cvs.clientWidth, h = cvs.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    view.h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    view.w = view.h * camera.aspect;
    const mobile = w < 1024;
    const portrait = h > w;
    view.scale = (view.h * (mobile ? (portrait ? 0.34 : 0.5) : 0.64)) / BASE_H;
    view.x = mobile ? (portrait ? 0 : view.w * 0.12) : view.w * 0.04;
    view.y = mobile ? (portrait ? -view.h * 0.085 : -view.h * 0.02) : -view.h * 0.01;
    stage.position.set(view.x, view.y, 0);
    stage.scale.setScalar(view.scale);
  }
  resize();
  addEventListener('resize', resize);

  /* ---------- Pointer parallax ---------- */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  /* ---------- Choreography ---------- */
  const ghosts = [...root.querySelectorAll('[data-ghost]')].map((el) => el.querySelectorAll('span'));
  const copies = root.querySelectorAll('[data-pack-copy]');
  const nows = root.querySelectorAll('[data-now]');
  const bgs = root.querySelectorAll('[data-bg]');
  const fills = root.querySelectorAll('.hero-dot-fill');
  const dots = root.querySelectorAll('[data-dot]');

  // Intro (plays once on load)
  const intro = gsap.timeline({ delay: 0.15 });
  intro
    .from(root.querySelectorAll('.hero-title .split-line > span'), { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.09 }, 0)
    .from(root.querySelectorAll('.hero-eyebrow, .hero-sub, [data-pack-copy="0"], .hero-foot'), { autoAlpha: 0, y: 18, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.3)
    .to(ghosts[0], { yPercent: 0, y: 0, opacity: 1, duration: 1.2, ease: 'power4.out', stagger: 0.05 }, 0.1)
    .fromTo(packs[0].state, { in: 0 }, { in: 1, duration: 1.6, ease: 'elastic.out(1, 0.75)' }, 0.25);
  ghosts[0].forEach((s) => gsap.set(s, { yPercent: 110, opacity: 0 }));
  gsap.set(ghosts[0], { yPercent: 110, opacity: 0 });

  // Scroll timeline (pinned via CSS sticky; scrubbed by section progress)
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const T = [0, 3.2, 6.6, 10]; // segment boundaries

  function swap(from, to, at) {
    tl.to(packs[from].state, { out: 1, duration: 1.0, ease: 'power2.in' }, at)
      .fromTo(packs[to].state, { in: 0 }, { in: 1, duration: 1.1, ease: 'back.out(1.7)' }, at + 0.6)
      .fromTo(bgs[to], { clipPath: 'circle(0% at 60% 110%)' }, { clipPath: 'circle(150% at 60% 110%)', duration: 1.3, ease: 'power2.inOut' }, at + 0.2)
      .to(ghosts[from], { yPercent: -110, opacity: 0, duration: 0.7, stagger: 0.03, ease: 'power2.in' }, at)
      .fromTo(ghosts[to], { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.04, ease: 'power3.out' }, at + 0.7)
      .to(copies[from], { autoAlpha: 0, y: -24, duration: 0.5 }, at)
      .fromTo(copies[to], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, at + 0.9)
      .to(nows[from], { opacity: 0, y: -10, duration: 0.4 }, at)
      .fromTo(nows[to], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, at + 0.9);
  }
  ghosts.forEach((g, i) => i && gsap.set(g, { yPercent: 110, opacity: 0 }));

  tl.fromTo(fills[0], { scaleX: 0 }, { scaleX: 1, duration: T[1] }, 0)
    .fromTo(fills[1], { scaleX: 0 }, { scaleX: 1, duration: T[2] - T[1] }, T[1])
    .fromTo(fills[2], { scaleX: 0 }, { scaleX: 1, duration: T[3] - T[2] }, T[2]);
  swap(0, 1, T[1] - 0.6);
  swap(1, 2, T[2] - 0.6);
  tl.fromTo(packs[2].state, { spin: 0 }, { spin: 1, duration: T[3] - T[2] - 0.4, ease: 'power1.inOut' }, T[2] + 0.4);

  const st = ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    animation: tl, scrub: reduced ? true : 0.9,
  });

  dots.forEach((d, i) => d.addEventListener('click', () => {
    const f = [0.02, (T[1] + 0.6) / T[3], (T[2] + 0.9) / T[3]][i];
    const y = st.start + (st.end - st.start) * f;
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
  }));

  /* ---------- Render loop (only while the hero is on screen) ---------- */
  let visible = true, raf = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) loop(); }, { rootMargin: '100px' }).observe(root);
  const timer = new THREE.Timer();

  function applyPack(p, i, t) {
    const { in: vin, out, spin } = p.state;
    const shown = vin > 0.001 && out < 0.999;
    p.g.visible = shown;
    if (!shown) return;
    const prod = p.product;
    const fl = Math.sin(t * 1.1 + i) * 0.06;

    // Product: rise & pop in, tilt and fly out up-left
    prod.position.set(-out * 2.6, lerp(-5.5, 0, vin) + out * 4.2 + fl, lerp(-1.5, 0, vin) - out * 1.5);
    const s = Math.max(0.001, (0.55 + 0.45 * vin) * (1 - out * 0.35));
    prod.scale.setScalar(s);
    const lean = (1 - vin) * 0.35 + out * 0.55;
    if (prod.userData.isCan) {
      prod.rotation.set(ptr.y * 0.12 + 0.04, spin * Math.PI * 2 + ptr.x * 0.5 + Math.sin(t * 0.6) * 0.12, -0.12 - lean + Math.sin(t * 0.8) * 0.02);
    } else {
      prod.rotation.set(ptr.y * 0.06, ptr.x * 0.18 + out * 0.4, -0.08 - lean + Math.sin(t * 0.9 + i) * 0.025);
    }
    p.shadow.material.opacity = vin * (1 - out) * (0.9 - fl * 2);
    p.shadow.scale.setScalar(1 - fl * 1.5);

    // Props orbit outwards with the pop, scatter on exit
    const spread = (0.35 + 0.65 * vin) * (1 + out * 1.4);
    p.props.forEach((o, k) => {
      const b = o.userData.base, ph = o.userData.phase;
      o.position.set(
        b.x * spread + Math.sin(t * 0.7 + ph) * 0.1 - ptr.x * b.z * 0.08,
        b.y * spread + Math.cos(t * 0.9 + ph) * 0.12 + out * (2 + b.z) + ptr.y * b.z * 0.06,
        b.z
      );
      const sc2 = Math.min(vin, 1) * (1 - out);
      if (o.isSprite) {
        o.userData.mat.opacity = sc2;
        o.userData.mat.rotation = o.userData.rot0.z + t * o.userData.spin.z;
      } else {
        o.material.opacity = (o.material === iceMat ? 0.55 : 1) * Math.min(1, sc2 * 1.4);
        o.rotation.set(o.userData.rot0.x + t * o.userData.spin.x, o.userData.rot0.y + t * o.userData.spin.y, o.userData.rot0.z);
        const base = o.geometry === boltGeo ? o.userData.bs || (o.userData.bs = o.scale.x) : 1;
        o.scale.setScalar(base * Math.max(0.001, 0.4 + 0.6 * sc2));
      }
    });
    (prod.userData.mats || []).forEach((m) => { m.opacity = Math.min(1, vin * 3) * (1 - Math.max(0, out - 0.6) / 0.4); });
  }

  function loop() {
    if (!visible) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
    timer.update(); const dt = Math.min(timer.getDelta(), 0.05), t = timer.getElapsed();
    ptr.x = lerp(ptr.x, ptr.tx, 0.05); ptr.y = lerp(ptr.y, ptr.ty, 0.05);
    camera.position.x = ptr.x * 0.25; camera.position.y = -ptr.y * 0.15;
    camera.lookAt(view.x * 0.4, view.y, 0);

    packs.forEach((p, i) => applyPack(p, i, t));

    const vel = lenis ? Math.min(Math.abs(lenis.velocity) / 40, 1.5) : 0;
    for (let i = 0; i < BUB; i++) {
      const b = bubData[i];
      b.y += dt * b.v * (1 + vel * 2);
      if (b.y > 4.2) { b.y = -4.2; b.x = rand(-3.2, 3.2); }
      v3.set(b.x + Math.sin(t * 1.4 + b.w) * 0.08, b.y, b.z);
      sc.setScalar(b.s); m4.compose(v3, q, sc); bubbles.setMatrixAt(i, m4);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  loop();
  return { st };
}
