// Boxes, ramps, rays and the walkable-spot graph bots use. No rendering.
import { MOVE } from './data.js';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const hyp = Math.hypot;
export const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
export const dirOf = (yaw, pitch) => { const c = Math.cos(pitch); return { x: Math.sin(yaw) * c, y: Math.sin(pitch), z: Math.cos(yaw) * c }; };

export class Space {
  constructor(map) {
    this.map = map; this.boxes = map.boxes;
    this.ramps = map.ramps.map(r => { const lo = r.up > 0 ? r.y0 : r.y1, hi = r.up > 0 ? r.y1 : r.y0, len = r.ax === 'x' ? r.x1 - r.x0 : r.z1 - r.z0, a0 = r.ax === 'x' ? r.x0 : r.z0; const k = (hi - lo) / len; return { ...r, k, c: lo - a0 * k }; });
  }
  top(r, x, z) { return r.k * clamp(r.ax === 'x' ? x : z, r.ax === 'x' ? r.x0 : r.z0, r.ax === 'x' ? r.x1 : r.z1) + r.c; }
  bot(r, s) { return r.t ? s - r.t : r.y0 - .01; }
  // does a standing body at (x,y,z) overlap something it can't step onto?
  blocked(x, y, z, h, r = MOVE.r, step = MOVE.step) {
    for (const b of this.boxes) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && b.y1 > y + step && b.y0 < y + h) return b;
    for (const q of this.ramps) if (x + r > q.x0 && x - r < q.x1 && z + r > q.z0 && z - r < q.z1) { const s = this.top(q, x, z); if (s > y + step && this.bot(q, s) < y + h) return q; }
    return null;
  }
  floor(x, y, z, r = MOVE.r * .8) { // highest surface at or below y
    let best = -1e9;
    for (const b of this.boxes) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && b.y1 <= y && b.y1 > best) best = b.y1;
    for (const q of this.ramps) if (x + r > q.x0 && x - r < q.x1 && z + r > q.z0 && z - r < q.z1) { const s = this.top(q, x, z); if (s <= y + .02 && s > best) best = s; }
    return best;
  }
  ceil(x, y, z, h, r = MOVE.r * .8) { let best = 1e9; for (const b of this.boxes) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && b.y0 >= y + h - .35 && b.y0 < best) best = b.y0; for (const q of this.ramps) if (q.t && x + r > q.x0 && x - r < q.x1 && z + r > q.z0 && z - r < q.z1) { const s = this.top(q, x, z) - q.t; if (s >= y + h - .35 && s < best) best = s; } return best; }
  // Move a body, sliding along walls. Mutates p and v. Returns true if standing.
  move(p, v, dt, h, grounded) {
    const n = Math.max(1, Math.ceil(hyp(v.x, v.y, v.z) * dt / .3)); dt /= n; let g = grounded;
    for (let i = 0; i < n; i++) {
      const st = g ? MOVE.step : .28;
      let nx = p.x + v.x * dt; if (!this.blocked(nx, p.y, p.z, h, MOVE.r, st)) p.x = nx; else v.x = 0;
      let nz = p.z + v.z * dt; if (!this.blocked(p.x, p.y, nz, h, MOVE.r, st)) p.z = nz; else v.z = 0;
      const f = this.floor(p.x, p.y + st, p.z); let ny = p.y + v.y * dt;
      if (v.y > 0) { const c = this.ceil(p.x, p.y, p.z, h); if (ny + h > c) { ny = c - h; v.y = 0; } p.y = Math.max(ny, f); g = false; }
      else if (ny <= f + (g ? .42 : 0)) { p.y = f; v.y = 0; g = true; } else { p.y = ny; g = false; }
    }
    return g;
  }
  ray(o, d, max = 200) { // nearest solid hit {t, n}
    let T = max, N = null; const eps = 1e-9;
    const slab = (a0, a1, oo, dd, st) => { if (Math.abs(dd) < eps) return oo >= a0 && oo <= a1; let t0 = (a0 - oo) / dd, t1 = (a1 - oo) / dd, s = -1; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; s = 1; } if (t0 > st.a) { st.a = t0; st.ax = st.cur; st.s = s; } if (t1 < st.b) st.b = t1; return st.a <= st.b; };
    const st = { a: 0, b: 0, ax: -1, s: 0, cur: 0 };
    for (const b of this.boxes) { st.a = 0; st.b = T; st.ax = -1; st.cur = 0; if (!slab(b.x0, b.x1, o.x, d.x, st)) continue; st.cur = 1; if (!slab(b.y0, b.y1, o.y, d.y, st)) continue; st.cur = 2; if (!slab(b.z0, b.z1, o.z, d.z, st)) continue; if (st.ax < 0) continue; if (st.a < T) { T = st.a; N = { x: st.ax === 0 ? st.s : 0, y: st.ax === 1 ? st.s : 0, z: st.ax === 2 ? st.s : 0 }; } }
    for (const q of this.ramps) {
      st.a = 0; st.b = T; st.ax = -1; st.cur = 0; if (!slab(q.x0, q.x1, o.x, d.x, st)) continue; st.cur = 2; if (!slab(q.z0, q.z1, o.z, d.z, st)) continue;
      const oa = q.ax === 'x' ? o.x : o.z, da = q.ax === 'x' ? d.x : d.z, f0 = o.y - q.k * oa - q.c, fd = d.y - q.k * da; let ok = true, nrm = null;
      const half = (g0, gd, nn) => { if (Math.abs(gd) < eps) { if (g0 > 0) ok = false; return; } const t = -g0 / gd; if (gd < 0) { if (t > st.a) { st.a = t; st.ax = 3; nrm = nn; } } else if (t < st.b) st.b = t; if (st.a > st.b) ok = false; };
      const l = Math.sqrt(1 + q.k * q.k), up = { x: q.ax === 'x' ? -q.k / l : 0, y: 1 / l, z: q.ax === 'z' ? -q.k / l : 0 };
      half(f0, fd, up); if (ok) q.t ? half(-f0 - q.t, -fd, { x: -up.x, y: -up.y, z: -up.z }) : half(q.y0 - o.y, -d.y, { x: 0, y: -1, z: 0 });
      if (ok && st.ax >= 0 && st.a < T) { T = st.a; N = st.ax === 3 ? nrm : { x: st.ax === 0 ? st.s : 0, y: 0, z: st.ax === 2 ? st.s : 0 }; }
    }
    return N ? { t: T, n: N } : null;
  }
  clear(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = hyp(dx, dy, dz) || 1e-6; const h = this.ray(a, { x: dx / l, y: dy / l, z: dz / l }, l); return !h; }
}
// Ray against a standing body. Returns {t, head} or null
export function rayBody(o, d, p, h, max) {
  let best = null; const head = { x: p.x, y: p.y + h - .16, z: p.z }, sph = (c, r) => { const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, b = x * d.x + y * d.y + z * d.z, q = x * x + y * y + z * z - r * r, D = b * b - q; if (D < 0) return -1; const t = -b - Math.sqrt(D); return t; };
  const th = sph(head, .235); if (th > 0 && th < max) best = { t: th, head: true };
  // body: vertical cylinder
  const y0 = p.y, y1 = p.y + h - .32, R = .42, x = o.x - p.x, z = o.z - p.z, a = d.x * d.x + d.z * d.z;
  if (a > 1e-9) { const b = x * d.x + z * d.z, c = x * x + z * z - R * R, D = b * b - a * c; if (D >= 0) { const t = (-b - Math.sqrt(D)) / a, y = o.y + d.y * t; if (t > 0 && t < max && y >= y0 && y <= y1 && (!best || t < best.t)) best = { t, head: false }; } }
  if (!best && d.y < -1e-6) { const t = (y1 - o.y) / d.y; if (t > 0 && t < max && hyp(o.x + d.x * t - p.x, o.z + d.z * t - p.z) < R) best = { t, head: false }; }
  return best;
}
// Seconds until a ray crosses a sphere's surface (either way), or null
export function raySphere(o, d, c, r, max) { const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, b = x * d.x + y * d.y + z * d.z, q = x * x + y * y + z * z - r * r, D = b * b - q; if (D < 0) return null; const s = Math.sqrt(D), t = q > 0 ? -b - s : -b + s; return t > 0 && t < max ? t : null; }

// ---------- walkable graph ----------
export class Nav {
  constructor(sp) {
    const S = this.S = 1.5, bd = sp.map.bounds, H = MOVE.h; this.nodes = []; this.cell = new Map(); this.bx = bd.x;
    for (let x = -bd.x; x <= bd.x; x += S) for (let z = -bd.z; z <= bd.z; z += S) {
      const ys = new Set(); for (const b of sp.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) ys.add(b.y1); for (const q of sp.ramps) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) ys.add(sp.top(q, x, z));
      for (const y of ys) { if (y < -1 || sp.blocked(x, y, z, H, MOVE.r + .08, .3)) continue; if (Math.abs(sp.floor(x, y + .3, z, .1) - y) > .31) continue; const n = { i: this.nodes.length, x, y, z, e: [] }; this.nodes.push(n); const k = this.key(x, z); (this.cell.get(k) || this.cell.set(k, []).get(k)).push(n); }
    }
    for (const n of this.nodes) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; for (const m of this.cell.get(this.key(n.x + i * S, n.z + j * S)) || []) this.link(sp, n, m, i && j ? S * 1.42 : S); }
    // bigger drops and gap jumps
    for (const n of this.nodes) if (n.e.length < 8) for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) for (const m of this.cell.get(this.key(n.x + i * S, n.z + j * S)) || []) if (m.y <= n.y + .9 && m.y > n.y - 6 && !n.e.some(e => e.n === m.i)) { const a = { x: n.x, y: Math.max(n.y, m.y) + 1.1, z: n.z }, b = { x: m.x, y: Math.max(n.y, m.y) + 1.1, z: m.z }; if (sp.clear(a, b) && sp.clear(b, { x: m.x, y: m.y + .3, z: m.z })) n.e.push({ n: m.i, c: S * 2 + 2.5, j: m.y > n.y - .6 }); }
    // keep only the main connected set
    const seen = new Uint8Array(this.nodes.length); let best = []; for (const n of this.nodes) if (!seen[n.i]) { const q = [n.i], g = []; seen[n.i] = 1; while (q.length) { const k = q.pop(); g.push(k); for (const e of this.nodes[k].e) if (!seen[e.n]) { seen[e.n] = 1; q.push(e.n); } } if (g.length > best.length) best = g; } this.main = new Set(best);
    this.g = new Float32Array(this.nodes.length); this.from = new Int32Array(this.nodes.length); this.mark = new Int32Array(this.nodes.length); this.run = 0;
  }
  key(x, z) { return Math.round((x + 100) / this.S) * 1000 + Math.round((z + 100) / this.S); }
  link(sp, a, b, len) {
    const dy = b.y - a.y; if (dy > 1.35 || dy < -6) return;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, top = Math.max(a.y, b.y);
    if (Math.abs(dy) <= .95) { const f = sp.floor(mx, top + .5, mz, .15); const walk = Math.abs(dy) <= .55 || Math.abs(f - (a.y + b.y) / 2) < .35; if (f < Math.min(a.y, b.y) - .6) return; if (sp.blocked(mx, Math.max(f, Math.min(a.y, b.y)), mz, MOVE.h, MOVE.r, .6)) return; a.e.push({ n: b.i, c: len + (walk ? 0 : 1.5), j: !walk && dy > 0 }); return; }
    const p = { x: a.x, y: top + .9, z: a.z }, q = { x: b.x, y: top + .9, z: b.z }; if (!sp.clear(p, q)) return; if (dy < 0 && !sp.clear(q, { x: b.x, y: b.y + .2, z: b.z })) return; a.e.push({ n: b.i, c: len + (dy > 0 ? 2.5 : 1), j: dy > 0 });
  }
  near(p) { let best = null, bd = 1e9; for (let r = 0; r <= 3 && !best; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; for (const n of this.cell.get(this.key(p.x + i * this.S, p.z + j * this.S)) || []) { if (!this.main.has(n.i)) continue; const d = hyp(n.x - p.x, (n.y - p.y) * 2.2, n.z - p.z); if (d < bd) { bd = d; best = n; } } } return best; }
  path(a, b, avoid) { // A* over nodes; avoid(node) returns extra cost
    const s = this.near(a), t = this.near(b); if (!s || !t) return null; const run = ++this.run, N = this.nodes, g = this.g, from = this.from, mk = this.mark, heap = [], h = n => hyp(n.x - t.x, n.y - t.y, n.z - t.z);
    const push = (i, f) => { heap.push([f, i]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let c = 0; for (;;) { let k = c * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[c][0] <= heap[k][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; c = k; } } return r; };
    g[s.i] = 0; mk[s.i] = run; from[s.i] = -1; push(s.i, h(s)); let guard = 0;
    while (heap.length && guard++ < 6000) { const [f, i] = pop(); if (i === t.i) { const out = []; let k = i; while (k >= 0) { out.push(N[k]); k = from[k]; } return out.reverse(); } if (f > g[i] + h(N[i]) + 1e-3) continue; for (const e of N[i].e) { const c = g[i] + e.c + (avoid ? avoid(N[e.n]) : 0); if (mk[e.n] !== run || c < g[e.n] - 1e-4) { mk[e.n] = run; g[e.n] = c; from[e.n] = i; push(e.n, c + h(N[e.n])); } } }
    return null;
  }
}
