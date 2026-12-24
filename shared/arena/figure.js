// Jointed characters built from code. One draw call each. Used by Overhand and Edgebreakers.
import * as THREE from 'three';
export const TEAM = 'team';
const D = Math.PI / 180;

// ---------- shapes ----------
// Box with rounded edges. taper scales the top face (x, z).
export function rbox(w, h, d, r = 0.03, o = {}) {
  const seg = o.seg ?? 2, n = seg * 2 + 1; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal;
  const co = (v, half) => { const i = Math.round((v + .5) * n); return i <= seg ? -half + r * i / seg : half - r * (n - i) / seg; };
  const p = new THREE.Vector3(), c = new THREE.Vector3(), tx = o.taper ?? 1, tz = o.taperZ ?? tx, sh = o.shear ?? 0;
  for (let i = 0; i < P.count; i++) {
    p.set(co(P.getX(i), w / 2), co(P.getY(i), h / 2), co(P.getZ(i), d / 2));
    c.set(THREE.MathUtils.clamp(p.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(p.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(p.z, -d / 2 + r, d / 2 - r));
    p.sub(c); if (p.lengthSq() < 1e-12) p.set(N.getX(i), N.getY(i), N.getZ(i)); p.normalize(); N.setXYZ(i, p.x, p.y, p.z);
    p.multiplyScalar(r).add(c); const t = p.y / h + .5; P.setXYZ(i, p.x * (1 + (tx - 1) * t), p.y, p.z * (1 + (tz - 1) * t) + sh * t);
  }
  return g;
}
export const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
export const dome = (r, cut = .5, a = 16, b = 8) => new THREE.SphereGeometry(r, a, b, 0, Math.PI * 2, 0, Math.PI * cut);
export const caps = (r, l, r2 = r) => { // rounded limb, can narrow toward the bottom
  const pts = []; for (let i = 0; i <= 5; i++) { const a = -90 * D + i * 18 * D; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r2), -l / 2 + Math.sin(a) * r2)); }
  for (let i = 0; i <= 5; i++) { const a = i * 18 * D; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r), l / 2 + Math.sin(a) * r)); }
  return new THREE.LatheGeometry(pts, 12);
};
export const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 12) => new THREE.ConeGeometry(r, h, n);
export const ring = (r, t, a = 22, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 7, a, arc);
export const lathe = (pts, n = 16) => { const v = pts.map(p => new THREE.Vector2(p[0], p[1])); if (v[0].y > v[v.length - 1].y) v.reverse(); return new THREE.LatheGeometry(v, n); };
export function blade(len, w, t, tip = .2) { // flat double-edged blade along +Y from origin
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, len * (1 - tip)); s.lineTo(0, len); s.lineTo(-w / 2, len * (1 - tip)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t * .2, bevelEnabled: true, bevelThickness: t * .4, bevelSize: w * .28, bevelOffset: -w * .28, bevelSegments: 1 }); g.translate(0, 0, -t * .1); return g;
}
export function plate(points, depth, bevel = .01) { // extruded outline in the XY plane, centred on Z
  const s = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return g;
}

// ---------- builder ----------
export class Bake { // merges coloured, bone-tagged shapes
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.m = []; this.i = []; }
  add(geo, col, { p = [0, 0, 0], r = [0, 0, 0], s = 1, glow = 0, metal = 0, bone = 0, flip = false } = {}) {
    const S = Array.isArray(s) ? s : [s, s, s];
    const M = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D)), new THREE.Vector3(...S));
    if (flip) M.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    const NM = new THREE.Matrix3().getNormalMatrix(M), P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3, v = new THREE.Vector3();
    const team = col === TEAM, C = new THREE.Color(team ? 0xffffff : col), det = M.determinant() < 0;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(C.r, C.g, C.b); this.b.push(bone); this.m.push(glow, metal, team ? 1 : 0);
    }
    const I = geo.index ? geo.index.array : Array.from({ length: P.count }, (_, k) => k);
    for (let i = 0; i < I.length; i += 3) det ? this.i.push(base + I[i], base + I[i + 2], base + I[i + 1]) : this.i.push(base + I[i], base + I[i + 1], base + I[i + 2]);
    return this;
  }
  geometry(skinned) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aM', f(this.m, 3)); g.setIndex(this.i);
    if (skinned) { const n = this.b.length, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = this.b[i]; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
    return g;
  }
}
// Material shared by figures, guns and props: vertex colour + glow + metal + team tint + rim + flash + cloak
let ramp; const toonRamp = () => { if (!ramp) { ramp = new THREE.DataTexture(new Uint8Array([88, 88, 176, 255, 255, 255]), 6, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; } return ramp; };
export function figMat({ team = 0xffffff, rim = 0xbfd8ff, rimPow = .5, rough = .52, toon = false } = {}) {
  const m = toon ? new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0 });
  const u = m.userData.u = { uTeam: { value: new THREE.Color(team) }, uRim: { value: new THREE.Color(rim).multiplyScalar(rimPow) }, uFlash: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: 1 }, uCloak: { value: 0 }, uTime: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM;varying vec3 vM;varying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vOP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;varying vec3 vOP;uniform vec3 uTeam,uRim,uFlash;uniform float uGlow,uCloak,uTime;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),uTeam,vM.z);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.28,vM.y);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.y*.85;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vM.x*uGlow;')
      .replace('#include <opaque_fragment>', `float rimF=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);
       outgoingLight+=uRim*rimF+uFlash*(.45+rimF);
       if(uCloak>0.){float sh=.5+.5*sin(vOP.y*42.+uTime*9.);outgoingLight=mix(outgoingLight,uRim*(.35+rimF*2.2)+sh*.03,min(1.,uCloak*1.3));diffuseColor.a=mix(1.,.05+rimF*.32,uCloak);}
       #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fig' + toon;
  return m;
}

const BASE = { hip: .93, spine: .17, chest: .3, neck: .1, sw: .235, sy: .2, up: .29, fore: .27, hw: .11, thigh: .44, shin: .43 };
export const BONES = ['hips', 'spine', 'chest', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR'];
// Ink line: the same body, pushed outward and drawn inside out
export function inkMat(color = 0x15121f, w = .016) { const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed+=normalize(normal)*${w.toFixed(4)};`); }; m.customProgramCacheKey = () => 'ink' + w; return m; }
export class Figure {
  // def: {size:{}, scale, build(kit)}; kit.add(bone, geo, colour, opts), kit.both('sh', geo, colour, opts), kit.chain(name, parent, pos, count, len)
  constructor(def, opt = {}) {
    const z = this.z = { ...BASE, ...def.size }; this.def = def;
    const root = this.root = new THREE.Group(), B = this.b = {}; const list = this.list = []; this.chains = [];
    const mk = (name, parent, x, y, zz) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, zz); b.userData.rest = b.position.clone(); (parent ? B[parent] : root).add(b); B[name] = b; b.userData.i = list.length; list.push(b); return b; };
    mk('hips', null, 0, z.hip, 0); mk('spine', 'hips', 0, .06, 0); mk('chest', 'spine', 0, z.spine, 0); mk('head', 'chest', 0, z.chest + z.neck * .5, 0);
    for (const [s, k] of [['L', 1], ['R', -1]]) { mk('sh' + s, 'chest', k * z.sw, z.sy, 0); mk('el' + s, 'sh' + s, 0, -z.up, 0); mk('ha' + s, 'el' + s, 0, -z.fore, 0); }
    for (const [s, k] of [['L', 1], ['R', -1]]) { mk('th' + s, 'hips', k * z.hw, 0, 0); mk('kn' + s, 'th' + s, 0, -z.thigh, 0); mk('ft' + s, 'kn' + s, 0, -z.shin, 0); }
    const bake = new Bake(), W = {}; root.updateMatrixWorld(true);
    const wpos = n => W[n] ||= new THREE.Vector3().setFromMatrixPosition(B[n].matrixWorld);
    const add = (bone, geo, col, o = {}) => { const w = wpos(bone), p = o.p || [0, 0, 0]; bake.add(geo, col, { ...o, bone: B[bone].userData.i, p: [p[0] + w.x, p[1] + w.y, p[2] + w.z] }); };
    const kit = {
      z, add, TEAM,
      both(b, geo, col, o = {}) { add(b + 'L', geo, col, o); const w = wpos(b + 'L'), p = o.p || [0, 0, 0]; bake.add(geo, col, { ...o, bone: B[b + 'R'].userData.i, p: [p[0] + w.x, p[1] + w.y, p[2] + w.z], flip: true }); },
      mirror(b, geo, col, o = {}) { add(b, geo, col, o); const w = wpos(b), p = o.p || [0, 0, 0]; bake.add(geo, col, { ...o, bone: B[b].userData.i, p: [p[0] + w.x, p[1] + w.y, p[2] + w.z], flip: true }); },
      chain: (name, parent, p, n, len, { dir = [0, -1, 0], stiff = 1, sway = 1 } = {}) => {
        const bones = []; let par = parent; for (let i = 0; i < n; i++) { const nm = name + i; mk(nm, par, ...(i ? dir.map(d => d * len) : p)); par = nm; bones.push(B[nm]); } root.updateMatrixWorld(true);
        this.chains.push({ bones, dir, stiff, sway, a: bones.map(() => [0, 0]), v: bones.map(() => [0, 0]) });
      },
    };
    def.build(kit);
    this.mat = figMat({ team: opt.team ?? def.accent ?? 0xffffff, ...opt.mat }); this.u = this.mat.userData.u;
    const mesh = this.mesh = new THREE.SkinnedMesh(bake.geometry(true), this.mat); mesh.frustumCulled = false; mesh.castShadow = opt.shadow ?? true; mesh.receiveShadow = opt.receive ?? false;
    root.add(mesh); const sk = new THREE.Skeleton(list); mesh.bind(sk); if (opt.ink) { const o = this.ink = new THREE.SkinnedMesh(mesh.geometry, inkMat(0x15121f, opt.ink)); o.frustumCulled = false; root.add(o); o.bind(sk); } if (def.head) B.head.scale.setScalar(def.head); root.scale.setScalar(def.scale || 1);
    this.pose = {}; for (const b of list) this.pose[b.name] = [0, 0, 0]; this.off = [0, 0, 0]; this.lastP = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.t = Math.random() * 9;
  }
  // Blend toward a pose in degrees. rate: how fast (0 = snap)
  to(pose, dt, rate = 18) {
    const k = rate ? 1 - Math.exp(-rate * dt) : 1;
    for (const n of BONES) { const c = this.pose[n], t = pose[n] || Z; for (let i = 0; i < 3; i++) c[i] += ((t[i] || 0) - c[i]) * k; this.b[n].rotation.set(c[0] * D, c[1] * D, c[2] * D); }
    const o = pose.off || Z; for (let i = 0; i < 3; i++) this.off[i] += (o[i] - this.off[i]) * k;
    const h = this.b.hips, r = h.userData.rest; h.position.set(r.x + this.off[0], r.y + this.off[1], r.z + this.off[2]);
  }
  // Scarves, hair, coat tails. Call once a frame with the figure's world velocity in its own facing frame.
  sway(dt, vx = 0, vy = 0, vz = 0) {
    this.t += dt; dt = Math.min(dt, .033);
    for (const c of this.chains) c.bones.forEach((b, i) => {
      const w = Math.sin(this.t * 5 - i * .9) * .05 * c.sway * (1 + Math.min(3, Math.hypot(vx, vy, vz) * .25));
      const down = c.dir[1] < -.5, tx = THREE.MathUtils.clamp((down ? vz * .07 : -vy * .05), -.9, .9) * (i ? .6 : 1) + w, tz = THREE.MathUtils.clamp(down ? -vx * .07 : 0, -.8, .8) + w * .6, ty = down ? 0 : w * 2;
      const a = c.a[i], v = c.v[i], K = 90 * c.stiff / (1 + i * .5), Dm = 11; v[0] += ((tx - a[0]) * K - v[0] * Dm) * dt; v[1] += ((tz - a[1]) * K - v[1] * Dm) * dt; a[0] += v[0] * dt; a[1] += v[1] * dt;
      b.rotation.set(a[0], ty, a[1]);
    });
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.root.removeFromParent(); }
}
const Z = [0, 0, 0];

// ---------- shared body language ----------
const mix = (a, b, t) => a + (b - a) * t;
export function blend(A, B, t) { const o = {}; for (const n of BONES) { const a = A[n] || Z, b = B[n] || Z; o[n] = [mix(a[0] || 0, b[0] || 0, t), mix(a[1] || 0, b[1] || 0, t), mix(a[2] || 0, b[2] || 0, t)]; } const a = A.off || Z, b = B.off || Z; o.off = [0, 1, 2].map(i => mix(a[i], b[i], t)); return o; }
export function runPose(ph, amp = 1, { lean = 10, back = 1, arms = 1 } = {}) {
  const s = Math.sin(ph) * back, c = Math.cos(ph) * back, k = v => Math.max(0, v), A = amp;
  return {
    off: [0, -.05 * A + Math.abs(Math.cos(ph)) * .055 * A, 0], hips: [lean * .4 * A, s * 7 * A, 0], spine: [lean * .3 * A, -s * 7 * A, 0], chest: [lean * .3 * A, -s * 7 * A, 0], head: [-lean * .7 * A, s * 6 * A, 0],
    thL: [(-s * 46 - 10) * A, 0, 0], knL: [(18 + k(c) * 78) * A, 0, 0], ftL: [(-k(-c) * 14 + k(c) * 24) * A, 0, 0], thR: [(s * 46 - 10) * A, 0, 0], knR: [(18 + k(-c) * 78) * A, 0, 0], ftR: [(-k(c) * 14 + k(-c) * 24) * A, 0, 0],
    shL: [s * 42 * A * arms, 0, 8], elL: [-60 * A * arms - 8, 0, 0], shR: [-s * 42 * A * arms, 0, -8], elR: [-60 * A * arms - 8, 0, 0],
  };
}
