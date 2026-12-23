// Original characters, built from shapes and animated in code.
import { THREE, V, rand, lerp, damp, clamp, scene, solid, glow, Kit, Ribbon, box, cyl, ball, ring } from './engine.js';

const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ---- Ito, the last stitcher: wide hat, long scarf, a spool on her back, a needle for a sword
export class Hero {
  constructor() {
    this.g = new THREE.Group(); scene.add(this.g); const M = this.mat = solid();
    const INK = 0x2c2a44, INK2 = 0x413d63, BONE = 0xe9dcc4, RED = 0xc2203a, GOLD = 0xd19a4c;
    this.body = pivot(this.g, 0, 0.86, 0);
    const t = new Kit();
    t.add(cyl(0.2, 0.27, 0.56, 8), INK2, { p: [0, 0.3, 0] }).add(cyl(0.285, 0.3, 0.14, 8), RED, { p: [0, 0.04, 0] }).add(cyl(0.27, 0.46, 0.5, 9), INK, { p: [0, -0.24, 0], vary: 0.12 })
      .add(box(0.46, 0.16, 0.26), INK, { p: [0, 0.55, 0] }).add(box(0.1, 0.5, 0.05), BONE, { p: [0.05, 0.3, 0.235], r: [0, 0, 0.3] }).add(cyl(0.13, 0.17, 0.16, 8), RED, { p: [0, 0.66, 0] });
    this.body.add(t.mesh(M));
    this.head = pivot(this.body, 0, 0.82, 0);
    const h = new Kit();
    h.add(ball(0.19, 2), 0xe3b18f, {}).add(cyl(0.2, 0.17, 0.17, 10), INK, { p: [0, -0.07, 0.012] }).add(ball(0.215, 1), 0x211d33, { p: [0, 0.04, -0.05] })
      .add(new THREE.ConeGeometry(0.62, 0.3, 14), 0xcaa566, { p: [0, 0.22, 0], vary: 0.18 }).add(cyl(0.63, 0.63, 0.025, 14), GOLD, { p: [0, 0.075, 0] }).add(ball(0.05), RED, { p: [0, 0.38, 0] });
    this.head.add(h.mesh(M));
    const eyes = new THREE.Mesh(box(0.2, 0.028, 0.02), glow(0xffd9a0, 1.3)); eyes.position.set(0, 0.035, 0.185); this.head.add(eyes);
    // spool
    this.spool = pivot(this.body, 0, 0.3, -0.36); const s = new Kit();
    for (const x of [-0.3, 0.3]) s.add(cyl(0.26, 0.26, 0.07, 14), GOLD, { p: [x, 0, 0], r: [0, 0, Math.PI / 2] }).add(box(0.02, 0.42, 0.07), INK, { p: [x * 1.14, 0, 0] });
    s.add(cyl(0.19, 0.19, 0.54, 12), RED, { r: [0, 0, Math.PI / 2], vary: 0.25 }); this.spool.add(s.mesh(M));
    const limb = (len, r1, r2, c1, c2) => { const top = new THREE.Group(), k = new Kit(); k.add(cyl(r1, r2, len, 7), c1, { p: [0, -len / 2, 0] }); top.add(k.mesh(M)); const low = pivot(top, 0, -len, 0), k2 = new Kit(); k2.add(cyl(r2, r2 * 0.8, len, 7), c2, { p: [0, -len / 2, 0] }).add(ball(r2 * 1.05), c2, {}); low.add(k2.mesh(M)); return [top, low, k2]; };
    const arm = x => { const [a, b] = limb(0.31, 0.105, 0.085, INK2, BONE); a.position.set(x, 0.53, 0); this.body.add(a); return [a, b]; };
    const leg = x => { const [a, b] = limb(0.42, 0.13, 0.1, INK, INK2); a.position.set(x, 0.86, 0); this.g.add(a); const f = new Kit(); f.add(box(0.15, 0.09, 0.28), 0x211d33, { p: [0, -0.41, 0.06] }); b.add(f.mesh(M)); return [a, b]; };
    [this.aL, this.fL] = arm(0.31); [this.aR, this.fR] = arm(-0.31); [this.lL, this.sL] = leg(0.14); [this.lR, this.sR] = leg(-0.14);
    this.hand = pivot(this.fL, 0, -0.33, 0);
    // needle sword
    this.sword = pivot(this.fR, 0, -0.32, 0); const n = new Kit();
    n.add(new THREE.ConeGeometry(0.045, 1.5, 6), 0xdfe6f2, { p: [0, 0, 0.92], r: [Math.PI / 2, 0, 0] }).add(ring(0.09, 0.028, 12), 0xdfe6f2, { p: [0, 0, 0.1], r: [0, Math.PI / 2, 0] }).add(cyl(0.035, 0.035, 0.3, 6), RED, { p: [0, 0, -0.12], r: [Math.PI / 2, 0, 0] });
    this.sword.add(n.mesh(solid({ metalness: 0.55, roughness: 0.3 }))); this.tip = pivot(this.sword, 0, 0, 1.66); this.base = pivot(this.sword, 0, 0, 0.5);
    // cloth
    const cloth = () => { const m = new THREE.MeshStandardMaterial({ color: 0xd01c38, flatShading: true, roughness: 0.8, emissive: 0x7a0a1c, emissiveIntensity: 0.55 }); return new Ribbon(13, m); };
    this.scarves = [0, 1].map(i => ({ r: cloth(), off: V(i ? 0.09 : -0.09, 0.66, -0.16), p: Array.from({ length: 13 }, () => V()), v: Array.from({ length: 13 }, () => V()) }));
    this.trail = new Ribbon(12, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.3), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.tp = []; this.phase = 0; this.sw = 0; this.reset = true;
  }
  // s: {speed, st, stT, combo, holding}
  pose(dt, s, t) {
    const run = clamp(s.speed / 7, 0, 1); this.phase += dt * (5 + s.speed * 1.45); const p = this.phase, S = Math.sin(p), C = Math.cos(p), k = 1 - Math.exp(-22 * dt);
    let bx = run * 0.3, by = 0, bz = 0, aLx = -S * run * 0.9 + 0.1, aRx = S * run * 0.55 + 0.35, aLz = 0.2, aRz = -0.3, fL = -0.5 * run - 0.25, fR = -0.5, lL = S * run, lR = -S * run, sL = Math.max(0, -C) * run * 1.4, sR = Math.max(0, C) * run * 1.4, y = Math.abs(C) * run * 0.09 + Math.sin(t * 2.2) * 0.012, swx = 0.3, swy = 0;
    if (s.st === 'slash') { const q = clamp(s.stT / 0.2, 0, 1), e = 1 - (1 - q) ** 3, d = s.combo % 2 ? 1 : -1; by = lerp(-1.1, 1, e) * d; bx = 0.25; aRx = -1.5; aRz = d * lerp(-0.7, 0.7, e); fR = -0.12; swx = 1.35; swy = 0; if (s.combo === 2) { bx = lerp(-0.4, 0.7, e); by = 0; aRx = lerp(-3, -0.6, e); aRz = 0; } lL = 0.5; lR = -0.5; sR = 0.4; }
    else if (s.st === 'dash') { bx = 1; aLx = 1.2; aRx = 1.2; lL = 0.8; lR = -0.7; sR = 1; y = -0.18; }
    else if (s.st === 'zip') { bx = 1.15; aLx = -2.6; fL = 0; aRx = 1; lL = 0.5; lR = 0.9; sL = 0.5; sR = 0.3; y = 0.15; }
    else if (s.st === 'throw') { by = lerp(0.8, -0.4, clamp(s.stT / 0.14, 0, 1)); aLx = -1.6; fL = -0.05; bx = 0.15; }
    else if (s.st === 'ult') { bx = -0.25; aLx = -2.7; aRx = -2.7; aLz = 0.7; aRz = -0.7; fL = fR = -0.2; y = 0.5 + Math.sin(t * 9) * 0.04; lL = 0.25; sR = 0.7; }
    else if (s.st === 'hurt') { bx = -0.55; aLx = -0.9; aRx = -0.8; }
    else if (s.st === 'dead') { bx = 1.4; y = -0.55; lL = lR = 0.2; sL = sR = 1.6; aLx = aRx = -0.2; }
    else if (s.holding) { aLx = -1.25; fL = -0.35; by += 0.25; }
    const R = (o, x, yy, z) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (yy - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; };
    R(this.body, bx, by, bz); R(this.head, -bx * 0.75, -by * 0.6, 0); R(this.aL, aLx, 0, aLz); R(this.aR, aRx, 0, aRz); R(this.fL, fL, 0, 0); R(this.fR, fR, 0, 0); R(this.lL, lL, 0, 0); R(this.lR, lR, 0, 0); R(this.sL, sL, 0, 0); R(this.sR, sR, 0, 0); R(this.sword, swx, swy, 0);
    this.body.position.y += (0.86 + y - this.body.position.y) * k; const ly = 0.86 + Math.min(0, y) * 0.8; this.lL.position.y = this.lR.position.y = s.st === 'ult' ? ly + y : ly + Math.max(0, y);
    this.spool.rotation.x += dt * (s.holding ? 9 : s.st === 'zip' ? 26 : run * 1.5);
    this.g.updateMatrixWorld(true);
    // scarf: loose chain that trails movement and wind
    const back = V(-Math.sin(this.g.rotation.y), 0, -Math.cos(this.g.rotation.y));
    for (const c of this.scarves) {
      const a = this.body.localToWorld(c.off.clone()); if (this.reset || a.distanceTo(c.p[0]) > 6) c.p.forEach((q, i) => { q.copy(a).addScaledVector(back, i * 0.15); c.v[i].set(0, 0, 0); });
      c.p[0].copy(a);
      for (let i = 1; i < 13; i++) { const q = c.p[i], v = c.v[i], old = q.clone(); v.y -= 7 * dt; v.x += (Math.sin(t * 3 + i * 0.6 + c.off.x * 20) * 3.4 + 5.5) * dt; v.z += (1.4 + Math.cos(t * 2.3 + i * 0.5) * 2) * dt; v.multiplyScalar(Math.max(0, 1 - 3.4 * dt)); q.addScaledVector(v, dt);
        const d = q.clone().sub(c.p[i - 1]); d.setLength(0.16); q.copy(c.p[i - 1]).add(d); const f = this.g.position.y + 0.08; if (q.y < f) q.y = f; if (dt > 0) v.copy(q).sub(old).divideScalar(dt).clampLength(0, 24).lerp(v, 0.25); }
      c.r.set(c.p, u => lerp(0.06, 0.125, u) * (u > 0.96 ? 0.3 : 1)); }
    this.reset = false;
    // blade trail
    if (s.st === 'slash') { const m = this.tip.getWorldPosition(V()).lerp(this.base.getWorldPosition(V()), 0.35); this.tp.unshift(m); if (this.tp.length > 12) this.tp.pop(); } else if (this.tp.length) this.tp.pop();
    if (this.tp.length > 2) { const q = Array.from({ length: 12 }, (_, i) => this.tp[Math.min(i, this.tp.length - 1)]); this.trail.set(q, u => 0.42 * (1 - u)); } else this.trail.hide();
  }
}

// ---- the Frayed: cloth effigies held together by glowing seams
export function foe(type) {
  const g = new THREE.Group(), mat = solid(), b = pivot(g, 0, 0, 0), k = new Kit(), CL = 0x4f4675, CL2 = 0x77618a, MASK = 0xe6dccb, T = 0x5fe8dc, out = { g, b, mat };
  const eye = (w, x, y, z, hex = T) => { const e = new THREE.Mesh(box(w, 0.07, 0.05), glow(hex, 3)); e.position.set(x, y, z); b.add(e); return e; };
  if (type === 'husk') {
    k.add(new THREE.ConeGeometry(0.52, 1.25, 7), CL, { p: [0, 0.62, 0], vary: 0.25 }).add(cyl(0.2, 0.34, 0.5, 7), CL2, { p: [0, 1.12, 0], vary: 0.2 }).add(ball(0.27, 1), CL, { p: [0, 1.48, -0.04] }).add(box(0.34, 0.42, 0.12), MASK, { p: [0, 1.48, 0.2], r: [0.1, 0, 0] });
    for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.07, 0.4, 5), CL2, { p: [s * 0.18, 1.82, -0.02], r: [0, 0, s * -0.35] });
    for (const s of [-1, 1]) { const a = pivot(b, s * 0.32, 1.22, 0), q = new Kit(); q.add(cyl(0.06, 0.05, 0.55, 5), CL2, { p: [0, -0.25, 0] }).add(new THREE.ConeGeometry(0.075, 0.75, 4), 0xcfd3dd, { p: [0, -0.8, 0.05], r: [Math.PI, 0, 0] }); a.add(q.mesh(mat)); out[s > 0 ? 'aL' : 'aR'] = a; }
    eye(0.2, 0, 1.52, 0.28); eye(0.03, 0, 0.75, 0.42).scale.y = 7;
  } else if (type === 'lantern') {
    k.add(cyl(0.36, 0.36, 0.72, 8), 0xd98a4b, { p: [0, 1.75, 0], vary: 0.12 }); for (const y of [1.36, 2.14]) k.add(cyl(0.4, 0.4, 0.1, 8), CL, { p: [0, y, 0] }); k.add(new THREE.ConeGeometry(0.62, 0.3, 8), CL, { p: [0, 2.32, 0] });
    for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.07, 0.85, 4), CL2, { p: [Math.cos(i * 1.256) * 0.24, 0.92, Math.sin(i * 1.256) * 0.24], r: [Math.PI, 0, 0] });
    const c = new THREE.Mesh(cyl(0.29, 0.29, 0.5, 8), glow(0xff8a2a, 1.5)); c.position.y = 1.75; c.scale.setScalar(1.28); b.add(c); out.core = c; eye(0.14, -0.15, 1.8, 0.36, 0x241020); eye(0.14, 0.15, 1.8, 0.36, 0x241020);
  } else if (type === 'guard') {
    k.add(cyl(0.42, 0.62, 1.1, 8), CL, { p: [0, 0.75, 0], vary: 0.2 }).add(cyl(0.56, 0.42, 0.55, 8), 0x7b6a70, { p: [0, 1.5, 0], vary: 0.15 }).add(ball(0.32, 1), CL, { p: [0, 1.98, 0] }).add(box(0.42, 0.46, 0.14), MASK, { p: [0, 1.98, 0.24] });
    for (const s of [-1, 1]) k.add(ball(0.32, 1), 0x7b6a70, { p: [s * 0.62, 1.68, 0] }).add(cyl(0.2, 0.24, 0.35, 6), CL2, { p: [s * 0.24, 0.17, 0] });
    const a = pivot(b, -0.66, 1.55, 0), q = new Kit(); q.add(cyl(0.1, 0.09, 0.7, 6), CL2, { p: [0, -0.3, 0] }).add(cyl(0.05, 0.05, 1.9, 6), 0x6b4438, { p: [0, -0.62, 0.45], r: [Math.PI / 2, 0, 0] }).add(ball(0.26), 0xa7a2ad, { p: [0, -0.62, 1.4] }); a.add(q.mesh(mat)); out.aR = a;
    out.shield = shieldModel(); out.shield.position.set(0.14, 1.15, 0.72); b.add(out.shield); eye(0.26, 0, 2.02, 0.33);
  } else if (type === 'ram') {
    k.add(ball(0.95, 1), CL, { p: [0, 1.15, -0.25], s: [1, 0.95, 1.3], vary: 0.2 }).add(ball(0.55, 1), CL2, { p: [0, 1.02, 1.05] }).add(box(0.72, 0.6, 0.2), MASK, { p: [0, 1.05, 1.48], r: [0.15, 0, 0] });
    for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.17, 1.1, 6), 0xe9dcc4, { p: [s * 0.58, 1.42, 1.42], r: [1.2, 0, s * -0.3] }).add(new THREE.ConeGeometry(0.13, 0.55, 6), 0xe9dcc4, { p: [s * 0.74, 1.72, 1.98], r: [0.5, 0, s * 0.5] }); for (const z of [-0.95, 0.5]) k.add(cyl(0.2, 0.15, 0.75, 6), CL2, { p: [s * 0.5, 0.37, z] }); }
    for (let i = 0; i < 4; i++) k.add(box(0.12, 0.35, 0.3), 0x7b6a70, { p: [0, 2.02 - i * 0.07, 0.35 - i * 0.42], r: [-0.3, 0, 0] }); eye(0.12, -0.18, 1.12, 1.6); eye(0.12, 0.18, 1.12, 1.6);
  }
  const m = k.mesh(mat); b.add(m); scene.add(g); return out;
}
export function shieldModel() { const k = new Kit(); k.add(cyl(0.72, 0.72, 0.14, 8), 0x8b7c80, { r: [Math.PI / 2, 0, 0], vary: 0.15 }).add(cyl(0.3, 0.3, 0.24, 8), 0xc98b4a, { r: [Math.PI / 2, 0, 0] }).add(ring(0.7, 0.07, 16), 0xc98b4a); const m = k.mesh(); const g = new THREE.Group(); g.add(m); const r = new THREE.Mesh(ring(0.44, 0.045), glow(0xff0d2c, 1.5)); r.position.z = 0.12; g.add(r); return g; }

// ---- the Loomkeeper: a mask the size of a house and two hands
export function bossModel() {
  const g = new THREE.Group(), mat = solid(), k = new Kit(), BONE = 0xded2c0, ST = 0x8f8492, DK = 0x453a52;
  k.add(cyl(3.1, 2.1, 6.4, 7), BONE, { p: [0, 0, 0], s: [1, 1, 0.42], vary: 0.08 }).add(new THREE.ConeGeometry(2.1, 2.4, 7), BONE, { p: [0, -4.3, 0], r: [Math.PI, 0, 0], s: [1, 1, 0.42], vary: 0.08 })
    .add(box(5, 0.7, 1.4), ST, { p: [0, 2.2, 0.95], r: [0.2, 0, 0], vary: 0.12 }).add(new THREE.ConeGeometry(0.42, 2.4, 4), ST, { p: [0, 0, 1.5], r: [-0.12, 0, 0] });
  for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.6, 5, 6), DK, { p: [s * 3, 4.6, -0.3], r: [0, 0, s * -0.5], vary: 0.15 }).add(new THREE.ConeGeometry(0.4, 3.2, 6), DK, { p: [s * 1.3, 4.8, -0.3], r: [0, 0, s * -0.2] }).add(box(0.5, 2.6, 0.3), 0x9c2338, { p: [s * 1.75, -1.6, 1.1] }); }
  for (let i = -2; i <= 2; i++) k.add(box(0.34, 0.62, 0.3), 0xf4ead8, { p: [i * 0.46, -2.7, 0.95] });
  g.add(k.mesh(mat)); const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(box(1.25, 0.34, 0.3), glow(0x5fe8dc, 3.2)); e.position.set(s * 1.25, 0.95, 1.3); e.rotation.z = s * 0.22; g.add(e); eyes.push(e); }
  const core = new THREE.Mesh(ball(0.62, 1), glow(0xff0d2c, 1.8)); core.position.set(0, 3.5, 1.1); g.add(core); scene.add(g);
  const hand = side => { const h = new THREE.Group(), q = new Kit(), m = solid(); q.add(box(2.3, 0.9, 2.1), ST, { p: [0, 0.6, 0], vary: 0.12 }).add(cyl(0.8, 0.65, 1.2, 7), DK, { p: [0, 0.8, -1.5], r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) q.add(box(0.46, 0.6, 1.5), BONE, { p: [-0.85 + i * 0.57, 0.48, 1.6], r: [0.12, 0, 0], vary: 0.1 }).add(new THREE.ConeGeometry(0.2, 0.6, 5), DK, { p: [-0.85 + i * 0.57, 0.32, 2.55], r: [Math.PI / 2, 0, 0] });
    q.add(box(0.5, 0.55, 1.2), BONE, { p: [side * 1.4, 0.45, 0.5], r: [0, side * 0.6, 0] }); h.add(q.mesh(m)); const r = new THREE.Mesh(ring(0.62, 0.09).rotateX(Math.PI / 2), glow(0xff0d2c, 1.5)); r.position.y = 1.15; h.add(r); h.userData.ring = r; h.userData.mat = m; scene.add(h); return h; };
  return { g, mat, eyes, core, hands: [hand(-1), hand(1)] };
}
