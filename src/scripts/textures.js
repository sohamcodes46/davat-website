// Canvas-drawn textures: an HD redraw of the Changer can label and small prop sprites.
import * as THREE from 'three';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

/* ---------- Changer label (wraps the full circumference) ---------- */
export async function changerLabel(renderer) {
  try { await document.fonts.load('800 200px "Mukta"'); await document.fonts.load('500 40px "Mukta"'); } catch (e) {}
  const W = 2048, H = 1400;
  const [c, x] = canvas(W, H);

  // Base
  x.fillStyle = '#2493c4';
  x.fillRect(0, 0, W, H);

  // Zig-zag "charge" bands, as on the pack
  const cols = ['#1d6f99', '#39b7e4', '#2f4a5e', '#63c9ec', '#1a85b6', '#4aa3c6', '#26394a', '#7fd8f3'];
  x.save();
  x.translate(W / 2, H / 2);
  x.rotate(-0.5);
  const tooth = 170, rise = 78, band = 150;
  let k = 0;
  for (let y = -H * 1.4; y < H * 1.4; y += band) {
    x.beginPath();
    const x0 = -W * 1.2, x1 = W * 1.2;
    x.moveTo(x0, y + band + 40);
    for (let xx = x0; xx <= x1; xx += tooth) {
      x.lineTo(xx, y);
      x.lineTo(xx + tooth * 0.62, y - rise);
      x.lineTo(xx + tooth * 0.62, y);
    }
    x.lineTo(x1, y + band + 40);
    x.closePath();
    x.fillStyle = cols[k++ % cols.length];
    x.fill();
  }
  x.restore();

  // Soft vertical shading so it reads as printed aluminium
  const sh = x.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'rgba(255,255,255,.06)');
  sh.addColorStop(.5, 'rgba(255,255,255,0)');
  sh.addColorStop(1, 'rgba(0,20,40,.12)');
  x.fillStyle = sh; x.fillRect(0, 0, W, H);

  // Top line
  x.fillStyle = '#ffffff';
  x.font = '500 40px "Mukta", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = '10px';
  x.fillText('ENERGY DRINK', W / 2, 92);
  if ('letterSpacing' in x) x.letterSpacing = '0px';

  // Wordmark, diagonal, centred on the front of the can (u = 0.5)
  x.save();
  x.translate(W / 2 + 10, H * 0.56);
  x.rotate(-1.1);
  x.transform(1, 0, -0.16, 1, 0, 0);

  // Lightning bolt behind the letters
  x.beginPath();
  x.moveTo(-560, 70);  x.lineTo(-40, 6);  x.lineTo(-70, -36);
  x.lineTo(600, -118); x.lineTo(80, -40); x.lineTo(110, 4);
  x.closePath();
  x.lineJoin = 'round';
  x.lineWidth = 22; x.strokeStyle = '#163246'; x.stroke();
  x.fillStyle = '#d6ec2a'; x.fill();

  x.font = '800 236px "Mukta", sans-serif';
  if ('letterSpacing' in x) x.letterSpacing = '-6px';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.lineWidth = 30; x.strokeStyle = '#163246';
  x.strokeText('CHANGER', 0, 10);
  x.fillStyle = '#ffffff';
  x.fillText('CHANGER', 0, 10);

  x.font = '600 38px "Mukta", sans-serif';
  if ('letterSpacing' in x) x.letterSpacing = '6px';
  x.fillStyle = '#ffffff';
  x.fillText('ENERGY DRINK', 210, 150);
  x.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.needsUpdate = true;
  return tex;
}

/* ---------- Apple slice sprite ---------- */
export function appleSlice() {
  const [c, x] = canvas(256, 256);
  x.translate(128, 128);
  x.rotate(-0.4);
  // wedge
  x.beginPath();
  x.moveTo(0, 60);
  x.arc(0, 60, 150, -Math.PI * 0.78, -Math.PI * 0.22);
  x.closePath();
  x.fillStyle = '#c71f2a'; x.fill();
  x.beginPath();
  x.moveTo(0, 60);
  x.arc(0, 60, 138, -Math.PI * 0.77, -Math.PI * 0.23);
  x.closePath();
  const g = x.createRadialGradient(0, 40, 10, 0, 60, 140);
  g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#f6e7bf');
  x.fillStyle = g; x.fill();
  // core + seeds
  x.strokeStyle = 'rgba(190,160,90,.5)'; x.lineWidth = 3;
  x.beginPath(); x.arc(0, 60, 62, -Math.PI * 0.74, -Math.PI * 0.26); x.stroke();
  x.fillStyle = '#4a2a14';
  [[-16, -12], [16, -12]].forEach(([sx, sy]) => { x.beginPath(); x.ellipse(sx, sy, 7, 12, sx < 0 ? 0.4 : -0.4, 0, Math.PI * 2); x.fill(); });
  return spriteTex(c);
}

/* ---------- Leaf sprite ---------- */
export function leaf(color = '#3f8f3a') {
  const [c, x] = canvas(256, 256);
  x.translate(128, 128); x.rotate(0.6);
  x.beginPath();
  x.moveTo(-100, 0);
  x.quadraticCurveTo(0, -70, 100, 0);
  x.quadraticCurveTo(0, 70, -100, 0);
  const g = x.createLinearGradient(0, -60, 0, 60);
  g.addColorStop(0, color); g.addColorStop(1, '#1f5d26');
  x.fillStyle = g; x.fill();
  x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(-96, 0); x.quadraticCurveTo(0, -6, 96, 0); x.stroke();
  return spriteTex(c);
}

/* ---------- Soft contact shadow ---------- */
export function shadowTex() {
  const [c, x] = canvas(256, 64);
  x.scale(1, .25);
  const g = x.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, 'rgba(31,26,23,.42)');
  g.addColorStop(1, 'rgba(31,26,23,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return spriteTex(c);
}

function spriteTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
