import { ROOMS } from './rooms.js';
export { ROOMS };
export const W = 18, H = 12, PW = .56, PH = .78, DT = 1 / 60; const G = 54, V0 = 18.2, RUN = 6.6;
export function load(n) { const R = ROOMS[n]; return { n, R, t: 0, on: '', ev: [], end: null, rain: 0, e: R.t.map((d, i) => { const e = { i }; for (const k in d) if (k !== 'act') e[k] = d[k]; return e; }), p: { x: .6, y: R.in, vx: 0, vy: 0, ground: 1, coy: 0, buf: 0, held: 1, cut: 0, face: 1, run: 0 } }; }
export const clone = s => ({ ...s, ev: [], p: { ...s.p }, e: s.e.map(e => ({ ...e })) });
const over = (p, b) => p.x + PW / 2 > b.x && p.x - PW / 2 < b.x + b.w && p.y > b.y && p.y - PH < b.y + b.h;
export function step(S, inp) {
  const { p, R } = S; S.ev.length = 0; if (S.end) return S; S.t += DT; const E = {}; for (const e of S.e) if (e.id) E[e.id] = e;
  const die = why => { if (!S.end) { S.end = { why }; S.ev.push('die'); } };
  for (const e of S.e) { if (e.gone) continue; const x = e.x, y = e.y; R.t[e.i].act(e, S, p, E); if (S.end) return S; const dx = e.x - x, dy = e.y - y; if (e.solid && !e.gone) { if (S.on === e.id && p.ground) { p.x += dx; p.y = e.y; } else if ((dx || dy) && over(p, e)) { if (Math.abs(dx) > Math.abs(dy)) p.x = dx > 0 ? e.x + e.w + PW / 2 : e.x - PW / 2; else if (dy > 0) { p.y = e.y + e.h + PH; if (p.ground || R.s.some(r => over(p, { x: r[0], y: r[1], w: r[2], h: r[3] }))) die('flat'); } else p.y = e.y; } } }
  const solids = R.s.map(r => ({ x: r[0], y: r[1], w: r[2], h: r[3] })); for (const e of S.e) if (!e.gone && (e.solid || (e.k === 'ghost' && e.seen))) solids.push(e);
  const a = (p.ground ? 90 : 60) * DT, v = inp.dir * RUN; p.vx += Math.max(-a, Math.min(a, v - p.vx)); if (inp.dir) p.face = inp.dir; p.run += Math.abs(p.vx) * DT;
  if (inp.jump && !p.held) p.buf = .12; p.coy = p.ground ? .09 : p.coy - DT; p.buf -= DT; if (p.buf > 0 && p.coy > 0) { p.vy = -V0; p.buf = p.coy = 0; p.ground = 0; p.cut = 0; S.ev.push('jump'); }
  if (!inp.jump && p.vy < 0 && !p.cut) { p.vy *= .45; p.cut = 1; } p.held = inp.jump; p.vy = Math.min(19, p.vy + G * (p.vy > 0 ? 1.45 : Math.abs(p.vy) < 5 && inp.jump ? .6 : 1) * DT);
  p.x = Math.max(PW / 2, p.x + p.vx * DT); for (const b of solids) if (over(p, b)) { p.x = p.x < b.x + b.w / 2 ? b.x - PW / 2 : b.x + b.w + PW / 2; p.vx = 0; }
  const was = p.ground, fell = p.vy; p.y += p.vy * DT; p.ground = 0; S.on = '';
  for (const e of S.e) if (e.k === 'ghost' && !e.seen && p.vy < 0 && over(p, e) && p.y - PH > e.y + e.h - .5) { e.seen = 1; p.y = e.y + e.h + PH; p.vy = 3; S.ev.push('bonk'); }
  for (const b of solids) if (over(p, b)) { if (p.vy > 0) { p.y = b.y; p.ground = 1; p.vy = 0; S.on = b.id || ''; } else { const l = p.x + PW / 2 - b.x, q = b.x + b.w - p.x + PW / 2; if (l < .25) p.x -= l; else if (q < .25) p.x += q; else { p.y = b.y + b.h + PH; p.vy = 0; } } }
  if (p.ground && !was && fell > 7) S.ev.push('land');
  const x0 = p.x - .17, x1 = p.x + .17, y0 = p.y - PH + .12, stab = (x, w) => x1 > x + .1 && x0 < x + w - .1;
  for (const [x, y, w] of R.up || []) if (stab(x, w) && p.y > y - .4 && y0 < y) die('fork'); for (const [x, y, w] of R.down || []) if (stab(x, w) && y0 < y + .45 && p.y > y) die('fork');
  for (const e of S.e) { if (e.gone) continue; if (e.k === 'pop' && e.up > .55) { const b = R.t[e.i]; if (stab(e.x, e.w) && p.y > e.y - .5 && y0 < e.y) { die('fork'); } } else if (e.kill && x1 > e.x + .12 && x0 < e.x + e.w - .12 && p.y - .08 > e.y + .06 && y0 < e.y + e.h - .06) die(e.k); }
  if (p.y > H + 1) die('fall'); if (!S.end && p.x > W + .1) { S.end = { next: 1 }; S.ev.push('door'); } return S;
}
