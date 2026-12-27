// Rules only, no drawing. Units are tiles and seconds, 60 steps a second. Feet are at (x, y), y points down.
import { LEVELS, FLOOR } from './levels.js';
export { LEVELS, FLOOR };
export const H = 13, PW = .56, PH = 1.35, DT = 1 / 60;
const G = 52, V0 = 18.8, RUN = 7.6;
export function load(n, att = 0, cp = 0) {
  const L = LEVELS[n], at = v => Array.isArray(v) ? v[att % v.length] : v, t = L.t.map((o, i) => { const e = { i }; for (const k in o) e[k] = at(o[k]); return e; });
  const cut = L.gaps.map(q => [...q]); for (const e of t) if (e.k === 'fall') cut.push([e.x, e.w]); cut.sort((a, b) => a[0] - b[0]);
  const B = []; let x = -9; for (const [a, w] of cut) { B.push({ k: 'floor', x, y: FLOOR, w: a - x, h: 6 }); x = a + w; } B.push({ k: 'floor', x, y: FLOOR, w: L.w + 9 - x, h: 6 });
  for (const [a, b, w, h] of [...(L.solid || []), [-2, -40, 2, 60], [L.w, -40, 2, 60]]) B.push({ k: 'solid', x: a, y: b, w, h });
  for (const [f, a, b] of L.slabs || []) { let x = a; for (const c of t.filter(e => e.k === 'hole' && e.f === f).sort((p, q) => p.x - q.x)) { B.push({ k: 'solid', slab: 1, x, y: f, w: c.x - x, h: 1 }); x = c.x + c.w; } B.push({ k: 'solid', slab: 1, x, y: f, w: b - x, h: 1 }); }
  if (L.gate) B.push({ k: 'gate', x: L.gate[0], y: L.gate[1], w: L.gate[2], h: L.gate[3], open: 0 });
  const E = [];
  for (const e of t) {
    const f = e.f ??= FLOOR; if (e.k === 'hole') { B.push({ ...e, y: f, h: 1, on: 0, vy: 0, wait: .05 }); continue; }
    if (e.k === 'fall') B.push({ ...e, y: FLOOR, h: 3, on: 0, vy: 0, wait: .05 }); else if (e.k === 'step') B.push({ ...e, h: .5, on: 0, vy: 0, wait: .45 });
    else if (e.k === 'kaizo') B.push({ ...e, h: .7, seen: 0 }); else if (e.k === 'glass') B.push({ ...e, y: FLOOR, h: .4, seen: 0 });
    else if (e.k === 'crush') { const up = L.slabs && f > -11, y = up ? f - 7 : f - 11; B.push({ ...e, y, y0: y, h: up ? 2 : 3, on: 0, vy: 0, down: 0 }); } else if (e.k === 'push') B.push({ ...e, on: 0 });
    else if (e.k === 'spike') E.push({ y: f, ...e, up: e.on ? 1 : 0, want: e.on ? 1 : 0 }); else if (e.k === 'saw') E.push({ ...e, y0: e.y }); else E.push({ ...e, on: 0 });
  }
  const flags = E.filter(e => e.k === 'flag' && !e.fake), c = cp ? flags[cp - 1] : { x: 2, f: FLOOR }, start = c.x;
  flags.forEach((f, i) => { f.no = i + 1; if (i < cp) f.on = 1; }); const d = E.find(e => e.k === 'doug'); if (d && cp) d.x = start - 9;
  return { n, L, t: 0, B, E, door: L.door[0], hop: 0, key: 0, warp: 0, cp, start, ev: [], end: null, coins: 0, boost: 1, ride: 0, p: { x: start, y: c.f, vx: 0, vy: 0, ground: 1, face: 1, coy: 0, buf: 0, held: 0, run: 0, wall: 0, wc: 0, wd: 0, lock: 0, cut: 0 } };
}
export function clone(s) { return { ...s, p: { ...s.p }, B: s.B.map(b => b.k === 'floor' || b.k === 'solid' ? b : { ...b }), E: s.E.map(e => ({ ...e })), ev: [] }; }
const hit = (p, b) => p.x + PW / 2 > b.x && p.x - PW / 2 < b.x + b.w && p.y > b.y && p.y - PH < b.y + b.h;
const live = b => !(b.k === 'kaizo' && !b.seen) && !b.open;
function die(s, why, e) { if (!s.end) { s.end = { why }; s.ev.push('die'); } }
export function step(s, inp) {
  const { L, p, B, E } = s; s.ev.length = 0; if (s.end) return s; s.t += DT;
  const fire = (e, o) => e === 'hop' ? s.hop > 0 : e === 'key' ? s.key : Math.abs(p.y - (o.f ?? FLOOR) + 2.6) < 3.5 && (o.l ? p.x < e && p.x > e - 7 : p.x > e && p.x < e + 7), rev = L.rev && p.x > L.rev[0] && p.x < L.rev[1];
  // moving walls first, so they can shove you
  for (const b of B) if (b.k === 'push') { if (!b.on && fire(b.trig, b)) { b.on = 1; s.ev.push('slam'); } if (b.on && b.x > b.to) { b.x -= b.sp * DT; if (hit(p, b)) { p.x = b.x - PW / 2; p.vx = Math.min(p.vx, -b.sp); for (const c of B) if (c !== b && live(c) && hit(p, c)) die(s, 'crush'); } } }
  const dir = (rev ? -1 : 1) * inp.dir; p.lock -= DT; const acc = (p.ground ? 95 : p.lock > 0 ? 12 : 62) * DT; p.vx += Math.max(-acc, Math.min(acc, dir * RUN - p.vx)); if (dir && p.lock <= 0) p.face = dir; p.run += Math.abs(p.vx) * DT;
  if (inp.jump && !p.held) p.buf = .13; p.coy = p.ground ? .1 : p.coy - DT; p.buf -= DT; p.wc -= DT;
  if (p.buf > 0 && p.coy > 0) { p.vy = -V0 * s.boost; p.buf = p.coy = 0; p.ground = 0; p.cut = 0; s.ev.push('jump'); }
  else if (p.buf > 0 && p.wc > 0) { p.vy = -17.4; p.vx = -p.wd * 8.4; p.face = -p.wd; p.lock = .15; p.buf = p.wc = 0; p.cut = 0; s.ev.push('jump'); }
  if (!inp.jump && p.vy < 0 && !p.cut) { p.vy *= .5; p.cut = 1; } p.held = inp.jump;
  p.vy = Math.min(p.wall && dir === p.wd && p.vy > 0 ? 4.5 : 20, p.vy + G * (p.vy > 0 ? 1.55 : Math.abs(p.vy) < 5 && inp.jump ? .6 : 1) * DT);
  p.x = Math.max(-.5, Math.min(L.w + .5, p.x + p.vx * DT)); p.wall = 0;
  for (const b of B) if (live(b) && hit(p, b)) { const d = p.x < b.x + b.w / 2 ? 1 : -1; p.x = d > 0 ? b.x - PW / 2 : b.x + b.w + PW / 2; p.vx = 0; p.wall = b.h > 1.2 || b.k === 'floor' ? 1 : 0; p.wd = d; }
  if (p.wall && !p.ground && p.y < FLOOR + .5) p.wc = .1; if (p.y > FLOOR + .5) p.wall = 0;
  const was = p.ground, fell = p.vy; p.y += p.vy * DT; p.ground = 0;
  for (const b of B) {
    if (b.k === 'kaizo' && !b.seen) { if (p.vy < 0 && hit(p, b) && p.y - PH > b.y + b.h - .5) { b.seen = 1; p.y = b.y + b.h + PH; p.vy = 2; s.ev.push('bonk'); } continue; }
    if (b.open || !hit(p, b)) continue; if (b.k === 'crush' && b.vy > 0) { die(s, 'crush'); return s; }
    if (p.vy > 0) { p.y = b.y; p.ground = 1; p.vy = 0; if (b.k === 'glass') b.seen = 1; if (b.wait && !b.on) { b.on = DT; s.ev.push('crack'); } }
    else { const l = p.x + PW / 2 - b.x, q = b.x + b.w - (p.x - PW / 2); if (l < .3) p.x -= l; else if (q < .3) p.x += q; else { p.y = b.y + b.h + PH; p.vy = 0; } }
  }
  if (p.ground && !was && fell > 6) s.ev.push('land');
  for (const b of B) {
    if (b.wait && b.on) { b.on += DT; if (b.on > b.wait) { b.vy += 60 * DT; b.y += b.vy * DT; } }
    if (b.k === 'crush') {
      if (!b.on && fire(b.trig, b)) { b.on = DT; s.ev.push('crack'); }
      if (b.on && !b.down) { b.on += DT; if (b.on > .2) { b.vy += 95 * DT; b.y += b.vy * DT; if (hit(p, b)) die(s, 'crush'); if (b.y + b.h >= b.f) { b.y = b.f - b.h; b.vy = 0; b.down = DT; s.ev.push('slam'); } } }
      else if (b.down) { b.down += DT; if (b.down > .9 && b.y > b.y0) b.y = Math.max(b.y0, b.y - 6 * DT); }
    }
  }
  const near = (x, w, y, h) => Math.abs(p.x - x) < w && p.y > y && p.y - PH < y + h, round = (x, y, r) => { const cy = Math.max(p.y - PH + .15, Math.min(p.y - .1, y)); return Math.hypot(p.x - x, cy - y) < r + .12; };
  for (const e of E) {
    if (e.k === 'spike') {
      if (!e.want && fire(e.trig, e) && (!e.ymax || p.y < e.ymax)) { e.want = 1; s.ev.push('spike'); } e.up += Math.max(-DT * 9, Math.min(DT * 9, e.want - e.up));
      if (e.up > .6 && p.x + .17 > e.x + .12 && p.x - .17 < e.x + e.w - .12 && (e.down ? p.y - PH < e.y + .5 && p.y > e.y : p.y > e.y - .5 && p.y - PH < e.y)) die(s, 'spike');
    } else if (e.k === 'saw') { e.y = e.y0 + (e.y2 - e.y0) * (.5 - .5 * Math.cos(s.t * e.sp)); if (round(e.x, e.y, e.r)) die(s, 'saw'); }
    else if (e.k === 'roll') { if (!e.on && fire(e.trig, e)) { e.on = 1; s.ev.push('saw'); } if (e.on) { e.x += e.sp * DT; if (round(e.x, e.y, e.r)) die(s, 'saw'); } }
    else if (e.k === 'doug') { if (!e.on && p.x > e.trig) { e.on = 1; s.ev.push('slam'); } if (e.on && e.x < e.end - 2.4) { e.x += e.sp * DT; if (Math.abs(p.x - e.x) < 2.1) die(s, 'doug'); } }
    else if (e.k === 'flag' && !e.on && near(e.x, .45, e.f - 2, 2)) { e.on = 1; if (e.fake) { p.vy = -29; p.cut = 1; p.ground = 0; p.coy = 0; s.ev.push('boing'); } else { s.cp = e.no; s.ev.push('flag'); } }
    else if (e.k === 'coin' && !e.on && near(e.x, .5, e.f - 1.3, .6)) { e.on = 1; s.coins++; s.ev.push('coin'); }
    else if (e.k === 'shoes' && !e.on && near(e.x, .6, e.f - .8, .8)) { e.on = 1; s.boost = 1.3; s.ev.push('coin'); }
    else if (e.k === 'spring' && p.vy >= 0 && near(e.x, .6, e.f - .6, .6)) { p.vy = -e.v; p.cut = 1; p.ground = 0; p.coy = 0; e.hit = s.t; s.ev.push('boing'); }
    else if (e.k === 'key' && !e.on && near(e.x, .6, e.f - 1.6, 1)) { e.on = 1; s.key = 1; for (const b of B) if (b.k === 'gate') b.open = 1; s.ev.push('key'); }
    else if (e.k === 'warp' && Math.abs(p.x - e.x) < .5 && p.y > FLOOR - .9) { p.x = e.to; p.vx = 0; s.warp = e.ok ? 1 : -1; s.ev.push('warp'); break; }
  }
  if (p.y > H + 1.6) { if (L.pit && p.x > L.pit - .5) s.end = { win: 1 }; else die(s, 'fall'); }
  const df = L.door[1]; if (L.hop && s.hop < L.hop.length && Math.abs(p.x - s.door) < 2.1 && Math.abs(p.y - df + 1.5) < 2.5) { s.door = L.hop[s.hop++]; s.ev.push('hop'); }
  if (!s.end && Math.abs(p.x - s.door) < .55 && p.y > df - 1.2 && p.y <= df + .01) { s.end = { next: 1 }; s.ev.push('door'); }
  return s;
}
