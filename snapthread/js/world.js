// The islands: where you can walk, what stands on them, and how they look.
import { THREE, V, rand, clamp, scene, solid, glow, Kit, box, cyl, ball, ring, time, touch } from './engine.js';

// ---- walkable areas. 'circ' and 'rect' are flat, 'stair' climbs from y (south) to y2 (north)
export const AREAS = [
  { id: 'a0', t: 'circ', x: 0, z: 0, r: 8, y: 0 },
  { id: 'a1', t: 'circ', x: 0, z: -23, r: 9.5, y: 0 },
  { id: 'b1', t: 'rect', x0: -1.9, x1: 1.9, z0: -36, z1: -31.5, y: 0, bridge: 1 },
  { id: 'a2', t: 'rect', x0: -11, x1: 11, z0: -50, z1: -35, y: 0 },
  { id: 'i0', t: 'circ', x: 18, z: -43, r: 2.4, y: 0 },
  { id: 's1', t: 'stair', x0: -2.4, x1: 2.4, z0: -58.5, z1: -49.6, y: 0, y2: 3 },
  { id: 'a3', t: 'circ', x: 0, z: -69.5, r: 12, y: 3 },
  { id: 'i1', t: 'circ', x: -7, z: -90, r: 2.8, y: 3.5 },
  { id: 'i2', t: 'circ', x: 6, z: -100, r: 2.8, y: 4.5 },
  { id: 'a5', t: 'circ', x: 0, z: -118, r: 12, y: 5 },
  { id: 'i3', t: 'circ', x: -16.5, z: -118, r: 2.3, y: 5 },
  { id: 'i4', t: 'circ', x: 16.5, z: -118, r: 2.3, y: 5 },
  { id: 'b2', t: 'rect', x0: -1.9, x1: 1.9, z0: -137, z1: -129.4, y: 5, bridge: 1, off: true },
  { id: 'a6', t: 'circ', x: 0, z: -149, r: 12.5, y: 5 },
  { id: 's2', t: 'stair', x0: -2.6, x1: 2.6, z0: -169.5, z1: -160.8, y: 5, y2: 8 },
  { id: 'a7', t: 'circ', x: 0, z: -183.5, r: 15, y: 8 },
  { id: 'e0', t: 'circ', x: 170, z: -60, r: 15, y: 0 }
];
export const area = id => AREAS.find(a => a.id === id);
export function heightAt(x, z) {
  let h = null;
  for (const a of AREAS) {
    if (a.off) continue;
    if (a.t === 'circ') { if ((x - a.x) ** 2 + (z - a.z) ** 2 <= a.r * a.r && (h === null || a.y > h)) h = a.y; }
    else if (x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1) {
      const y = a.t === 'stair' ? a.y + (a.y2 - a.y) * clamp((a.z1 - z) / (a.z1 - a.z0), 0, 1) : a.y;
      if (h === null || y > h) h = y;
    }
  }
  return h;
}

const STONE = 0xb7a99c, STONE2 = 0x8f8492, DARK = 0x574a5e, WOOD = 0x6b4438, GRASS = 0x9c8f4c;

// ---- island shape: flat top, ragged stone tapering into the clouds
function outline(a, n = 44) {
  const pts = [], cx = a.x ?? (a.x0 + a.x1) / 2, cz = a.z ?? (a.z0 + a.z1) / 2;
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    let r;
    if (a.t === 'circ') r = a.r; else { const hx = (a.x1 - a.x0) / 2, hz = (a.z1 - a.z0) / 2; r = Math.min(hx / Math.max(1e-4, Math.abs(c)), hz / Math.max(1e-4, Math.abs(s))); }
    r += 0.35 + rand(0.5); pts.push([cx + c * r, cz + s * r]);
  }
  return { pts, cx, cz };
}
function island(kit, a) {
  const { pts, cx, cz } = outline(a), n = pts.length, R = a.r ?? (a.x1 - a.x0) / 2;
  const layers = [[1, 0, GRASS], [1.02, -0.5, STONE], [0.93, -1.6, STONE2], [0.8, -3.6 - R * 0.12, DARK], [0.5, -5 - R * 0.55, DARK], [0.14, -7 - R * 0.95, 0x3b3048]];
  const rows = layers.map(([k, dy], li) => pts.map(([x, z]) => {
    const j = li < 2 ? 0 : rand(-0.09, 0.09); return V(cx + (x - cx) * (k + j), a.y + dy + (li > 1 ? rand(-0.7, 0.7) : 0), cz + (z - cz) * (k + j)); }));
  const pos = [], col = [], c = new THREE.Color();
  const tri = (p, q, r, hex, v = 0.16) => { c.set(hex).multiplyScalar(1 + rand(-v, v)); for (const o of [p, q, r]) { pos.push(o.x, o.y, o.z); col.push(c.r, c.g, c.b); } };
  // top: rings of ground so colour varies from worn path to grass
  const L = a.r && a.r < 4 ? 5 : 11, top = Array.from({ length: L + 1 }, (_, l) => pts.map(([x, z], i) => { const k = l / L, w = l && l < L ? 0.35 / L : 0, q = k + rand(-w, w); return V(cx + (x - cx) * q, a.y, cz + (z - cz) * q); }));
  const PATH = new THREE.Color(0xb9a080), GR = new THREE.Color(0xa8893f), GR2 = new THREE.Color(0x7f7a3e), mix = new THREE.Color();
  const shade = o => { const wide = Math.sin(o.x * 0.45 + 1.3) * Math.cos(o.z * 0.38) + Math.sin(o.x * 0.9 - o.z * 0.7) * 0.45, path = clamp(1.5 - Math.abs(o.x - cx + Math.sin(o.z * 0.35) * 0.7) * 0.62 + wide * 0.35, 0, 1), e = Math.hypot(o.x - cx, o.z - cz) / R; return mix.copy(GR).lerp(GR2, clamp(0.45 + wide * 0.5 + (e - 0.7) * 0.6, 0, 1)).lerp(PATH, path * 0.85); };
  const flatTri = (p, q, w) => { const v = 1 + rand(-0.035, 0.035); for (const o of [p, q, w]) { shade(o); pos.push(o.x, o.y, o.z); col.push(mix.r * v, mix.g * v, mix.b * v); } };
  for (let l = 0; l < L; l++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (l) flatTri(top[l][i], top[l][j], top[l + 1][i]); flatTri(top[l][j], top[l + 1][j], top[l + 1][i]); }
  for (let l = 0; l < rows.length - 1; l++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; tri(rows[l][i], rows[l][j], rows[l + 1][i], layers[l + 1][2]); tri(rows[l][j], rows[l + 1][j], rows[l + 1][i], layers[l + 1][2]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  // winding differs between top and sides on some outlines, so render both faces
  kit.raw(g);
}

function rock(kit, x, y, z, s) { kit.add(ball(1, 1), rand() < 0.5 ? STONE : STONE2, { p: [x, y, z], r: [rand(3), rand(3), rand(3)], s: [s * rand(0.8, 1.3), s * rand(0.6, 1), s], vary: 0.2 }); }

function ginkgo(kit, leaves, x, y, z, s) {
  let px = x, py = y, pz = z; const lean = rand(-0.3, 0.3);
  for (let i = 0; i < 4; i++) {
    const h = 1.1 * s; kit.add(cyl(0.2 * s * (1 - i * 0.17), 0.27 * s * (1 - i * 0.17), h * 1.12, 6), 0x4d3540, { p: [px + lean * h * 0.4, py + h / 2, pz], r: [0, 0, -lean * 0.8], vary: 0.15 });
    px += lean * h * 0.8; py += h; }
  for (let c = 0; c < 6; c++) {
    const a = c / 6 * 6.28 + rand(), rr = c ? 1.15 * s : 0, cx = px + Math.cos(a) * rr, cz = pz + Math.sin(a) * rr, cy = py + rand(-0.5, 0.8) * s;
    for (let i = 0; i < (touch ? 90 : 150); i++) { const d = V(rand(-1, 1), rand(-0.75, 0.9), rand(-1, 1)).normalize().multiplyScalar(Math.pow(rand(), 0.45) * 1.35 * s);
      leaves.push([cx + d.x, cy + d.y, cz + d.z, rand(0.13, 0.23) * s]); } }
}

function gateway(kit, x, y, z, w = 3, h = 4.4) {
  for (const s of [-1, 1]) { kit.add(cyl(0.26, 0.36, h, 8), STONE, { p: [x + s * w, y + h / 2, z], vary: 0.12 }); kit.add(box(1, 0.4, 1), STONE2, { p: [x + s * w, y + 0.2, z] }); }
  kit.add(box(w * 2 + 2.2, 0.36, 0.5), STONE, { p: [x, y + h, z], vary: 0.1 }); kit.add(box(w * 2 + 3, 0.22, 0.72), DARK, { p: [x, y + h + 0.3, z] });
  kit.add(box(w * 2, 0.22, 0.3), STONE2, { p: [x, y + h - 0.8, z] });
}

export const solids = []; // things you bump into: {x,z,r}
const treesAt = [[-6, 1.5, 1.2], [6.2, -1, 1], [5, 5, 0.8], [-8, -26, 1.1], [7.6, -28, 0.9], [-9.5, -36.8, 1], [9.6, -48, 1.1], [-10, -74, 1.2], [9.8, -76, 1], [10.4, -64, 0.8], [-10, -112, 1.1], [9.6, -125.5, 1.2],
  [-10.8, -154, 1.2], [10.8, -153, 1], [158, -52, 1.2], [182.5, -67, 1.1], [160, -71, 0.9]];

export function buildWorld() {
  const kit = new Kit(), leaves = [], late = new Kit();
  for (const a of AREAS) {
    const k = a.off ? late : kit;
    if (a.bridge) { for (let z = a.z1 - 0.25; z > a.z0; z -= 0.52) k.add(box(3.7, 0.16, 0.46), WOOD, { p: [rand(-0.05, 0.05), a.y - 0.045, z], r: [0, rand(-0.03, 0.03), 0], vary: 0.3 });
      for (const s of [-1.9, 1.9]) { k.add(box(0.12, 0.12, a.z1 - a.z0), 0x8a2f35, { p: [s, a.y + 0.75, (a.z0 + a.z1) / 2] }); for (let z = a.z1; z >= a.z0; z -= 1.4) k.add(box(0.16, 0.95, 0.16), WOOD, { p: [s, a.y + 0.35, z] }); } }
    else if (a.t === 'stair') { const n = 14; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = a.y + (a.y2 - a.y) * t; k.add(box(a.x1 - a.x0 + 0.5, 1.2, (a.z1 - a.z0) / n + 0.06), i % 2 ? STONE : STONE2, { p: [0, y - 0.62, a.z1 - (a.z1 - a.z0) * t], vary: 0.12 }); }
      for (const s of [a.x0 - 0.4, a.x1 + 0.4]) for (const e of [0, 1]) { const z = e ? a.z0 : a.z1, y = e ? a.y2 : a.y; k.add(box(0.7, 1.7, 0.7), STONE, { p: [s, y + 0.4, z], vary: 0.1 }); k.add(ball(0.42), STONE2, { p: [s, y + 1.45, z] }); } }
    else island(k, a);
    // loose rocks around the rims
    if (a.t === 'circ' && a.r > 6) for (let i = 0; i < 11; i++) { const t = rand(6.28); if (Math.abs(Math.cos(t)) < 0.3) continue; rock(k, a.x + Math.cos(t) * (a.r + 0.1), a.y + 0.1, a.z + Math.sin(t) * (a.r + 0.1), rand(0.3, 0.85)); }
  }
  for (const [x, z, s] of treesAt) { const y = heightAt(x, z) ?? 0; ginkgo(kit, leaves, x, y, z, s); solids.push({ x, z, r: 0.45 * s }); }
  gateway(kit, 0, 0, -31.2); gateway(kit, 0, 3, -58.6, 3.2, 5); gateway(kit, 0, 5, -160.6, 3.4, 5.2);
  // giant broken loom that frames the last fight
  for (const s of [-1, 1]) { kit.add(cyl(1.3, 2, 40, 9), DARK, { p: [s * 21, 12, -214], r: [0, 0, s * -0.05], vary: 0.15 }); for (let i = 0; i < 5; i++) kit.add(cyl(1.75, 1.75, 0.6, 9), STONE2, { p: [s * 21, 0 + i * 7, -214] }); }
  kit.add(box(50, 2, 2.4), DARK, { p: [0, 31, -214], vary: 0.1 }); kit.add(box(34, 1.1, 1.6), STONE2, { p: [-3, 25, -214], r: [0, 0, 0.09] });
  // drifting ruins far off
  for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * rand(32, 120), z = rand(-300, 25), y = rand(-14, 16), s = rand(2, 8);
    kit.add(new THREE.ConeGeometry(s, s * 2.4, 8, 3), DARK, { p: [x, y - s * 1.2, z], r: [Math.PI, rand(3), 0], vary: 0.3 }); kit.add(cyl(s, s * 1.02, 0.5, 8), GRASS, { p: [x, y + 0.1, z], vary: 0.2 });
    if (i % 3 === 0) kit.add(cyl(s * 0.1, s * 0.14, s * 1.6, 6), STONE, { p: [x, y + s * 0.8, z], r: [rand(-0.15, 0.15), 0, rand(-0.15, 0.15)] }); }
  const stat = kit.mesh(solid({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })); scene.add(stat);
  const bridge = late.mesh(solid()); bridge.visible = false; scene.add(bridge);

  // threads the world still hangs from
  const tk = glow(0xc00a28, 0.8);
  for (const [x, z, lx, lz] of [[-9, -5, -40, -60], [11, -20, 60, -90], [-12, -44, -30, 10], [13, -70, 40, -140], [-14, -120, -60, -190], [14, -150, 30, -220], [-16, -186, -8, -230], [17, -180, 40, -240], [184, -60, 210, -100], [156, -64, 140, -120]]) {
    const a = V(x, -2, z), b = V(lx, 90, lz), m = new THREE.Mesh(cyl(0.05, 0.05, a.distanceTo(b), 4), tk); m.position.lerpVectors(a, b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); scene.add(m); }

  // leaves on trees
  const leafGeo = new THREE.BufferGeometry(); leafGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.7, 0, 0.6, 0.1, 0.12, 0, 0.6, 0, 0, 0.6, 0, -0.6, 0.1, 0.12, 0, -0.7, 0], 3)); leafGeo.computeVertexNormals();
  const wind = (m, amt) => { m.onBeforeCompile = s => { s.uniforms.t = time; s.uniforms.hero = heroPos; s.vertexShader = 'uniform float t;uniform vec3 hero;\n' + s.vertexShader.replace('#include <project_vertex>',
    `vec4 wp=instanceMatrix*vec4(transformed,1.);float bend=${amt};
     float g=sin(wp.x*.35+wp.z*.22+t*1.7)*.5+sin(wp.x*1.3-t*3.1+wp.z)*.22;wp.x+=g*bend;wp.z+=g*bend*.4;
     vec2 away=wp.xz-hero.xz;float near=max(0.,1.2-length(away))*step(abs(wp.y-hero.y),1.5);wp.xz+=normalize(away+.001)*near*bend*1.4;
     vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`); }; return m; };
  const lm = wind(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, emissive: 0x6b2c05, emissiveIntensity: 0.5 }), '.12');
  const li = new THREE.InstancedMesh(leafGeo, lm, leaves.length), o = new THREE.Object3D(), c = new THREE.Color();
  leaves.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.set(rand(6), rand(6), rand(6)); o.scale.setScalar(s); o.updateMatrix(); li.setMatrixAt(i, o.matrix); li.setColorAt(i, c.setHSL(rand(0.09, 0.135), 0.85, rand(0.42, 0.6))); });
  li.castShadow = true; li.frustumCulled = false; scene.add(li);

  // silver grass
  const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.022, 0, 0, 0.022, 0, 0, 0.016, 0.55, 0.05, -0.022, 0, 0, 0.016, 0.55, 0.05, -0.016, 0.55, 0.05, -0.016, 0.55, 0.05, 0.016, 0.55, 0.05, 0, 1, 0.2], 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array(9).fill([0, 1, 0]).flat(), 3));
  const spots = []; const dens = touch ? 5 : 9;
  for (const a of AREAS) { if (a.t === 'stair' || a.bridge) continue; const R = a.r ?? 11, n = Math.floor(R * R * dens), cx = a.x ?? 0, cz = a.z ?? (a.z0 + a.z1) / 2;
    for (let i = 0; i < n; i++) { const t = rand(6.28), q = Math.pow(rand(), 0.33) * R, x = cx + Math.cos(t) * q, z = cz + Math.sin(t) * q;
      if (heightAt(x, z) === null || Math.sin(x * 0.7 + z * 0.3) + Math.cos(z * 0.6 - x * 0.2) < rand(-0.6, 1) - (q / R) * 1.1 + 0.4 || (Math.abs(x - cx) < 1.7 && a.r > 5 && a.id !== 'e0')) continue; for (let k = 0; k < (touch ? 4 : 7); k++) { const gx = x + rand(-0.4, 0.4), gz = z + rand(-0.4, 0.4); if (heightAt(gx, gz) === a.y) spots.push([gx, a.y, gz]); } } }
  const gm = wind(new THREE.MeshStandardMaterial({ side: THREE.FrontSide, roughness: 1, emissive: 0x3a2614, emissiveIntensity: 0.5 }), 'transformed.y*transformed.y*.34');
  const gi = new THREE.InstancedMesh(blade, gm, spots.length);
  spots.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.rotation.set(0, rand(6.28), 0); o.scale.set(1, rand(0.25, 0.85), 1); o.updateMatrix(); gi.setMatrixAt(i, o.matrix); gi.setColorAt(i, c.setHSL(rand(0.09, 0.14), rand(0.4, 0.62), rand(0.4, 0.68))); });
  gi.receiveShadow = true; gi.frustumCulled = false; scene.add(gi);
  return { bridge };
}
export const heroPos = { value: V() };

// ---- props that can be threaded
export function postModel() {
  const g = new THREE.Group(), k = new Kit();
  k.add(cyl(0.5, 0.62, 0.3, 8), STONE2, { p: [0, 0.15, 0] }).add(cyl(0.2, 0.3, 1.7, 8), STONE, { p: [0, 1.1, 0], vary: 0.15 }).add(box(0.62, 0.2, 0.62), STONE2, { p: [0, 2, 0], r: [0, 0.78, 0] });
  g.add(k.mesh()); const r = new THREE.Mesh(ring(0.34, 0.075), glow(0xff0d2c, 1.5)); r.position.y = 2.5; g.add(r); g.userData.ring = r; return g;
}
export function brazierModel() {
  const g = new THREE.Group(), k = new Kit();
  k.add(cyl(0.16, 0.42, 1, 6), DARK, { p: [0, 0.5, 0] }).add(cyl(0.72, 0.34, 0.5, 10), 0x7c5a48, { p: [0, 1.2, 0], vary: 0.15 }).add(ring(0.7, 0.07), 0xc98b4a, { p: [0, 1.45, 0], r: [Math.PI / 2, 0, 0] });
  g.add(k.mesh()); const f = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.42 - i * 0.12, 1.2 - i * 0.24, 6), glow([0xff5a1c, 0xff9a2e, 0xffe08a][i], 1.7 + i * 0.5, { transparent: true, opacity: 0.85 })); m.position.y = 1.95 - i * 0.12; f.add(m); }
  f.visible = false; g.add(f); g.userData.flame = f; return g;
}
export function potModel() {
  const g = new THREE.Group(), k = new Kit();
  k.add(new THREE.SphereGeometry(0.5, 10, 8), 0x4b3a52, { p: [0, 0.5, 0], s: [1, 0.95, 1], vary: 0.15 }).add(cyl(0.24, 0.3, 0.26, 8), 0x7c5a48, { p: [0, 1, 0] }).add(ring(0.5, 0.05), 0xc98b4a, { p: [0, 0.55, 0], r: [Math.PI / 2, 0, 0] });
  g.add(k.mesh()); const f = new THREE.Mesh(ball(0.13), glow(0xffa030, 3)); f.position.y = 1.2; g.add(f); g.userData.fuse = f; return g;
}
export function crateModel() {
  const g = new THREE.Group(), k = new Kit(); k.add(box(1, 1, 1), 0x8a5f43, { p: [0, 0.5, 0], vary: 0.15 });
  for (const x of [-0.46, 0.46]) for (const z of [-0.46, 0.46]) k.add(box(0.18, 1.08, 0.18), 0x5b3a30, { p: [x, 0.5, z] });
  for (const y of [0.08, 0.94]) for (const s of [-0.48, 0.48]) { k.add(box(1.08, 0.16, 0.12), 0x5b3a30, { p: [0, y, s] }); k.add(box(0.12, 0.16, 1.08), 0x5b3a30, { p: [s, y, 0] }); }
  g.add(k.mesh()); return g;
}
export function plateModel() {
  const g = new THREE.Group(), k = new Kit(); k.add(cyl(1.35, 1.5, 0.24, 8), STONE2, { p: [0, 0.12, 0] }); g.add(k.mesh());
  const r = new THREE.Mesh(ring(0.95, 0.07, 32).rotateX(Math.PI / 2), glow(0x5fd8d0, 1.8)); r.position.y = 0.3; g.add(r); g.userData.ring = r; return g;
}
export function shrineModel() {
  const g = new THREE.Group(), k = new Kit(); k.add(cyl(0.7, 0.9, 0.35, 8), STONE2, { p: [0, 0.17, 0] }).add(cyl(0.12, 0.12, 1.5, 6), WOOD, { p: [0, 1, 0] });
  for (const y of [0.55, 1.6]) k.add(cyl(0.62, 0.62, 0.14, 12), 0x8a5f43, { p: [0, y, 0] }); g.add(k.mesh());
  const s = new THREE.Mesh(cyl(0.42, 0.42, 0.85, 12), glow(0xc8203a, 0.35)); s.position.y = 1.08; g.add(s); g.userData.spool = s; return g;
}
export function barrierModel(w, h = 3.4) {
  const g = new THREE.Group(), m = glow(0x5fd8d0, 1.5, { transparent: true, opacity: 0.8 });
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(cyl(0.025, 0.025, h * 1.15, 4), m); s.position.set(-w + i / 8 * w * 2, h / 2, 0); s.rotation.z = i % 2 ? 0.28 : -0.28; g.add(s); }
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(cyl(0.025, 0.025, w * 2.1, 4), m); s.position.set(0, 0.5 + i * 0.85, 0); s.rotation.z = Math.PI / 2 + (i % 2 ? 0.05 : -0.05); g.add(s); }
  g.userData.mat = m; return g;
}
