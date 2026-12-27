import { ROOMS, DEAD } from './rooms.js?v=2';
export { ROOMS, DEAD };
export const W = 18, H = 12, PW = .56, PH = .78, DT = 1 / 60; const G = 54, V0 = 18.2, RUN = 6.6;
const fresh = R => R.t.map((d, i) => { const e = { i }; for (const k in d) if (k !== 'act') e[k] = d[k]; return e; });
// a dead can comes to rest: on a counter, or on the tips of the forks
export function body(n, x, y, pw, by) {
  if (x < 1.7 || x > 17.3) return null; const R = ROOMS[n]; let b = 99;
  for (const q of [...R.s, ...R.t.filter(e => e.soft).map(e => [e.x, e.y, e.w, e.h])]) if (x > q[0] && x < q[0] + q[2] && q[1] > y - .5) b = Math.min(b, q[1]);
  for (const [a, f, w] of R.up || []) if (x > a && x < a + w && f > y - 1) b = Math.min(b, f - .4); if (b > 20) return null;
  for (const q of R.s) if (q[1] < b - .1 && q[1] + q[3] > b - .8 && x + .5 > q[0] && x - .5 < q[0] + q[2]) x = x < q[0] + q[2] / 2 ? q[0] - .5 : q[0] + q[2] + .5;
  return { n, x, y: b, pw, by };
}
function build(R, left) { const E = fresh(R); for (const b of left) if (b.pw === 'blast') for (const e of E) if (e.i === b.by || ((e.k === 'pop' || e.k === 'pan' || e.k === 'knife' || e.soft) && Math.max(e.x - b.x, b.x - e.x - e.w) < 1.6 && Math.abs(b.y - e.y) < 3)) { if (e.k !== 'block' || e.soft) e.gone = 1; } return E; }
export function load(n, bodies = []) { const R = ROOMS[n], left = bodies.filter(b => b.n === n).map(b => ({ ...b })); return { left, n, R, t: 0, idle: 0, still: 0, sx: .6, drop: null, on: '', ev: [], end: null, rain: 0, e: build(R, left), p: { wall: 0, wd: 0, lock: 0, x: .6, y: R.in, vx: 0, vy: 0, ground: 1, coy: 0, buf: 0, held: 1, cut: 0, face: 1, run: 0 } }; }
export const clone = s => ({ ...s, drop: s.drop && { ...s.drop }, ev: [], left: s.left.map(b => ({ ...b })), p: { ...s.p }, e: s.e.map(e => ({ ...e })) });
const over = (p, b) => p.x + PW / 2 > b.x && p.x - PW / 2 < b.x + b.w && p.y > b.y && p.y - PH < b.y + b.h;
export function step(S, inp) {
  const { p, R } = S; S.ev.length = 0; if (S.end) return S; S.t += DT; S.idle = R.safe && p.ground && p.x < R.safe + PW / 2 && S.e.some(e => e.on) ? S.idle + DT : 0; if (S.idle > 1.2) { S.e = build(R, S.left); S.idle = 0; S.ev.push('click'); } const E = {}; for (const e of S.e) if (e.id) E[e.id] = e;
  const die = (why, by) => { if (!S.end) { S.end = { why, by }; S.ev.push('die'); } };
  for (const e of S.e) { if (e.gone) continue; const x = e.x, y = e.y; R.t[e.i].act(e, S, p, E); if (S.end) return S;
    if (e.look === 'lid') for (const b of S.left) if (b.pw === 'step') { b.prop = 0; if (b.x > e.x && b.x < e.x + e.w && e.y + e.h > b.y - .82) { e.y = b.y - .82 - e.h; b.prop = 1; } } // a dead can holds the ceiling up
    const dx = e.x - x, dy = e.y - y; if (e.solid && !e.gone) { if (S.on === e.id && p.ground) { p.x += dx; p.y = e.y; } else if ((dx || dy) && over(p, e)) { if (Math.abs(dx) > Math.abs(dy)) p.x = dx > 0 ? e.x + e.w + PW / 2 : e.x - PW / 2; else if (dy > 0) { p.y = e.y + e.h + PH; if (p.ground || R.s.some(r => over(p, { x: r[0], y: r[1], w: r[2], h: r[3] }))) die('flat'); } else p.y = e.y; } } }
  const solids = R.s.map(r => ({ x: r[0], y: r[1], w: r[2], h: r[3] })); for (const e of S.e) if (!e.gone && (e.solid || (e.k === 'ghost' && e.seen))) solids.push(e); S.left.forEach((b, i) => { if (b.pw === 'step' && !b.prop) solids.push({ x: b.x - .5, y: b.y - .8, w: 1, h: .8, id: 'dead' + i }); });
  p.lock -= DT; p.wall -= DT; const a = (p.ground ? 90 : p.lock > 0 ? 10 : 60) * DT, v = inp.dir * RUN; p.vx += Math.max(-a, Math.min(a, v - p.vx)); if (inp.dir) p.face = inp.dir; p.run += Math.abs(p.vx) * DT;
  if (inp.jump && !p.held) p.buf = .12; p.coy = p.ground ? .09 : p.coy - DT; p.buf -= DT; if (p.buf > 0 && p.coy > 0) { p.vy = -V0; p.buf = p.coy = 0; p.ground = 0; p.cut = 0; S.ev.push('jump'); }
  else if (p.buf > 0 && p.wall > 0 && !p.ground) { p.vy = -16.6; p.vx = -p.wd * 6.4; p.lock = .13; p.buf = p.wall = 0; p.cut = 0; S.ev.push('jump'); }
  if (!inp.jump && p.vy < 0 && !p.cut) { p.vy *= .45; p.cut = 1; } p.held = inp.jump; p.vy = Math.min(p.wall > .06 ? 3 : 19, p.vy + G * (p.vy > 0 ? 1.45 : Math.abs(p.vy) < 5 && inp.jump ? .6 : 1) * DT);
  p.x = Math.max(PW / 2, p.x + p.vx * DT); const goo = S.left.some(b => b.pw === 'sticky' && Math.abs(b.x - p.x) < 3.4 && Math.abs(b.y - p.y) < 6);
  for (const b of solids) if (over(p, b)) { if (goo && b.h > 1) { p.wall = .1; p.wd = p.x < b.x + b.w / 2 ? 1 : -1; } p.x = p.x < b.x + b.w / 2 ? b.x - PW / 2 : b.x + b.w + PW / 2; p.vx = 0; }
  const was = p.ground, fell = p.vy; p.y += p.vy * DT; p.ground = 0; S.on = '';
  for (const e of S.e) if (e.k === 'ghost' && !e.seen && p.vy < 0 && over(p, e) && p.y - PH > e.y + e.h - .5) { e.seen = 1; p.y = e.y + e.h + PH; p.vy = 3; S.ev.push('bonk'); }
  for (const b of solids) if (over(p, b)) { if (p.vy > 0) { p.y = b.y; p.ground = 1; p.vy = 0; S.on = b.id || ''; } else { const l = p.x + PW / 2 - b.x, q = b.x + b.w - p.x + PW / 2; if (l < .25) p.x -= l; else if (q < .25) p.x += q; else { p.y = b.y + b.h + PH; p.vy = 0; } } }
  for (const b of S.left) if (b.pw === 'bounce' && fell > 2 && Math.abs(p.x - b.x) < .75 && p.y > b.y - .75 && p.y < b.y + .3) { p.y = Math.min(p.y, b.y - .5); p.vy = -24.5; p.cut = 1; p.ground = 0; p.coy = 0; b.hit = S.t; S.on = 'dead' + S.left.indexOf(b); S.ev.push('boing'); }
  if (p.ground && !was && fell > 7) S.ev.push('land');
  const x0 = p.x - .17, x1 = p.x + .17, y0 = p.y - PH + .12, stab = (x, w) => x1 > x + .1 && x0 < x + w - .1;
  for (const [x, y, w] of R.up || []) if (stab(x, w) && p.y > y - .4 && y0 < y) die('fork'); for (const [x, y, w] of R.down || []) if (stab(x, w) && y0 < y + .45 && p.y > y) die('fork');
  for (const e of S.e) { if (e.gone) continue; if (e.k === 'pop' && e.up > .55) { const b = R.t[e.i]; if (stab(e.x, e.w) && p.y > e.y - .5 && y0 < e.y) { die('fork', e.i); } } else if (e.kill && x1 > e.x + .12 && x0 < e.x + e.w - .12 && p.y - .08 > e.y + .06 && y0 < e.y + e.h - .06) die(e.k, e.i); }
  // stand still anywhere and a pan finds you
  if (Math.abs(p.x - S.sx) > .7) { S.sx = p.x; S.still = 0; } else S.still += DT;
  if (S.still > 2.6 && !S.drop) { S.drop = { x: p.x - 1, y: p.y - 7, vy: 0, t: 0 }; S.ev.push('crack'); }
  if (S.drop) { const d = S.drop; d.t += DT; if (d.t > .3) { d.vy += 1; d.y += d.vy / 60; if (x1 > d.x + .1 && x0 < d.x + 1.9 && y0 < d.y + .9 && p.y > d.y) die('pan'); if (d.y > H) { S.drop = null; S.still = 1; } } }
  if (p.y > H + 1) die('fall'); if (!S.end && p.x > W + .1) { S.end = { next: 1 }; S.ev.push('door'); } return S;
}
