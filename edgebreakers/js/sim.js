// The fight. Pure rules, 60 steps a second, no randomness outside W.seed, so two computers given the same buttons agree exactly.
import { ROSTER } from './roster.js';
import { sin, cos, len, clamp, sign, abs, copy, PI } from './fmath.js';
import { M } from './moves.js';
export const B = { L: 1, R: 2, U: 4, D: 8, A: 16, S: 32, J: 64, G: 128, Z: 256, C: 512, T: 1024 }; // arrows, attack, special, jump, guard, grab, smash (hard attack)
export const STAGES = {
  deck: { name: 'The Late Ferry', blurb: 'An airship deck. Three platforms.', x: 9.2, plats: [{ x: -5.1, y: 2.9, w: 1.9 }, { x: 5.1, y: 2.9, w: 1.9 }, { x: 0, y: 5.5, w: 1.9 }], blast: [18.5, 15, -9.5], spawn: [-5, 5, -1.8, 1.8] },
  glass: { name: 'Glasshouse', blurb: 'One platform that never sits still.', x: 9.8, plats: [{ x: 0, y: 3.3, w: 2.2, mv: [5.2, 0, 540] }], blast: [18.8, 14.6, -9.5], spawn: [-5.5, 5.5, -2, 2] },
  roof: { name: 'Laundry Night', blurb: 'Two clotheslines and a lot of open roof.', x: 10.2, plats: [{ x: -6.1, y: 3.1, w: 2.2 }, { x: 6.1, y: 3.1, w: 2.2 }], blast: [19.2, 14.6, -9.5], spawn: [-6, 6, -2, 2] },
};
const HARD = .3, BUF = 7;
const slot = (i, o) => ({ i, c: o.c, team: o.team ?? i, cpu: o.cpu || 0, x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, dir: 1, gr: 0, st: 'enter', t: 0, mv: '', mf: 0, ch: 0, hitIds: [], hitSomeone: 0, pc: 0, stocks: o.stocks, sh: 50, inv: 0, jumps: 0, freeze: 0, stun: 0, tum: 0, lag: 0, land: 0, noSide: 0, noUp: 0, ledge: 0, ledgeT: 0, ledgeN: 0, plat: -1, drop: 0, hold: -1, heldBy: -1, fast: 0, in: 0, pin: 0, sx: 0, sy: 0, buf: {}, flick: 0, meter: 0, zips: 0, lastBy: -1, lastT: 0, kos: 0, falls: 0, dealt: 0, out: 0, place: 0, x0: 0, y0: 0, ax: 0, ay: 0, ghost: 0, scale: o.scale || 1, dodge: 0, stale: [], ai: { t: 0, bits: 0, plan: '', n: 0, lv: o.cpu || 0 } });

export function newState({ stage = 'deck', players, stocks = 3, time = 420, seed = 7, train = 0 }) {
  const W = { f: 0, seed, stage, F: players.map((p, i) => slot(i, { ...p, stocks })), O: [], oid: 1, time: time * 60, over: 0, win: -1, go: 170, train, ev: [] }; const S = STAGES[stage]; W.F.forEach((f, i) => { f.x = S.spawn[i]; f.y = 0; f.dir = f.x > 0 ? -1 : 1; f.gr = 1; f.st = 'idle'; }); return W;
}
export const save = W => { const ev = W.ev; W.ev = []; const c = copy(W); W.ev = ev; return c; };
export const hash = W => { let h = 17; const m = v => { h = (h * 31 + Math.round(v * 4096)) | 0; }; m(W.seed & 65535); for (const f of W.F) { m(f.x); m(f.y); m(f.vx); m(f.pc); m(f.stocks); m(f.mf); } m(W.O.length); return h; };

export class Sim {
  constructor(W) { this.load(W); }
  load(W) { this.W = W; this.F = W.F; this.S = STAGES[W.stage]; }
  rnd() { const W = this.W; W.seed = (Math.imul(W.seed, 1664525) + 1013904223) >>> 0; return W.seed / 4294967296; }
  fx(k, x, y, a, b) { this.W.ev.push({ k, x, y, a, b, f: this.W.f }); }
  char(f) { return ROSTER[f.c]; }
  mvOf(f) { return f.mv ? this.char(f).mv[f.mv] : null; }
  press(f, k) { return f.buf[k] && this.W.f - f.buf[k] <= 1; }
  take(f, k) { if (f.buf[k] && this.W.f - f.buf[k] < BUF) { f.buf[k] = 0; return true; } return false; }
  stickY(f) { return f.sy; }
  foes(a, b) { return a.i !== b.i && a.team !== b.team; }
  mine(f, k) { return this.W.O.find(o => o.own === f.i && o.k === k); }
  // ---------- one frame ----------
  step(inputs) {
    const W = this.W; W.f++; if (W.go > 0) W.go--; if (W.over) W.over++;
    for (const f of this.F) { f.pin = f.in; f.in = W.go > 0 || W.over ? 0 : inputs[f.i] | 0; f.sx = (f.in & B.R ? 1 : 0) - (f.in & B.L ? 1 : 0); f.sy = (f.in & B.U ? 1 : 0) - (f.in & B.D ? 1 : 0); const e = f.in & ~f.pin; if (e & B.A) f.buf.a = W.f; if (e & B.S) f.buf.s = W.f; if (e & B.J) f.buf.j = W.f; if (e & B.Z) f.buf.z = W.f; if (e & B.C) f.buf.c = W.f; if (e & B.G) f.buf.g = W.f; if (e & (B.L | B.R | B.U | B.D) && !(f.in & B.T)) f.flick = W.f; if (e & B.D) f.buf.d = W.f; }
    for (const f of this.F) if (!f.out) this.fighter(f);
    this.objects(); this.combat(); for (const f of this.F) if (!f.out) this.bounds(f);
    if (!W.over && W.go <= 0 && !W.train) { W.time--; const alive = new Set(this.F.filter(f => !f.out).map(f => f.team)); if (alive.size <= 1 && this.F.length > 1) { W.over = 1; W.win = alive.size ? [...alive][0] : -1; this.fx('over', 0, 0, W.win); } else if (W.time <= 0) { const s = {}; for (const f of this.F) { const k = f.team; s[k] = (s[k] || 0) + (f.out ? 0 : f.stocks * 1000 - Math.min(999, f.pc)); } let b = -1, bs = -1; for (const k in s) if (s[k] > bs) { bs = s[k]; b = +k; } W.over = 1; W.win = b; this.fx('over', 0, 0, b); } }
  }
  st(f, st, t = 0) { f.st = st; f.t = t; f.mv = ''; f.mf = 0; f.ch = 0; }
  begin(f, name) { const m = this.char(f).mv[name]; f.st = 'move'; f.mv = name; f.mf = 0; f.t = 0; f.ch = 0; f.hitIds = []; f.hitSomeone = 0; f.zips = 0; if (m.up) f.noUp = 1; this.fx('mv', f.x, f.y, f.i, name); }
  free(f) { return f.st === 'idle' || f.st === 'run' || f.st === 'air'; }
  // ---------- states ----------
  fighter(f) {
    const W = this.W, C = this.char(f), s = C.st; if (f.freeze > 0) { f.freeze--; if (f.freeze === 0 && f.di) { f.di = 0; } return; }
    f.t++; if (f.inv > 0) f.inv--; if (f.drop > 0) f.drop--; if (f.ghost > 0) f.ghost--; if (f.lastT > 0) f.lastT--; if (f.dodge > 0) f.dodge--; if (f.st !== 'shield') f.sh = Math.min(50, f.sh + .09);
    if (f.c === 'jolt' && f.gr && abs(f.vx) > .16 && f.st !== 'stun') f.meter = Math.min(100, f.meter + .75);
    if (f.heldBy >= 0) { const h = this.F[f.heldBy]; if (!h || h.out || h.hold !== f.i) f.heldBy = -1; else { f.x = h.x + h.dir * .85 * h.scale; f.y = h.y + (h.mv === 'drive' ? .5 : .05); f.vx = f.vy = 0; f.gr = 0; f.dir = -h.dir; return; } }
    switch (f.st) {
      case 'idle': case 'run': this.ground(f, s); break; case 'air': this.airborne(f, s); break; case 'squat': f.vx *= .92; if (f.t >= 4) { f.gr = 0; f.vy = s.jump * (f.in & B.J ? 1 : .66); f.vx = clamp(f.vx + f.sx * .03, -s.run * .85, s.run * .85); this.st(f, 'air'); f.y += .02; this.fx('jump', f.x, f.y, f.i); } if (f.t < 4 && (this.take(f, 's') && f.sy > 0)) { f.buf.s = W.f; f.t = 9; } break;
      case 'land': f.vx *= .82; if (f.t >= f.lag) this.st(f, 'idle'); break; case 'move': this.move(f, s); break;
      case 'stun': { f.kx *= .955; f.ky *= .955; const kv = len(f.kx, f.ky); if (kv < .02) f.kx = f.ky = 0; f.vx += f.sx * .0022; if (kv < .12) f.vx = clamp(f.vx + f.sx * .004, -.1, .1); if (f.t >= f.stun) { f.vx += f.kx; f.vy += f.ky * .6; f.kx = f.ky = 0; this.st(f, f.gr ? 'idle' : 'air'); f.tum = 0; } break; }
      case 'down': f.vx *= .85; if (f.t > 10 && this.take(f, 'a')) { this.begin(f, 'getatk'); f.inv = 10; break; } if (f.t > 10 && f.sx) { f.dir = -f.sx; this.st(f, 'roll'); f.ax = f.sx; f.inv = 16; break; } if (f.t > 34 || (f.t > 10 && (f.sy > 0 || this.take(f, 'j')))) { this.st(f, 'idle'); f.inv = 10; } break;
      case 'shield': f.vx *= .8; f.sh -= .16; if (f.stun > 0) { f.stun--; break; } if (f.sh <= 0) { this.st(f, 'dizzy'); f.vy = .3; f.gr = 0; f.y += .02; f.sh = 25; this.fx('break', f.x, f.y + 1, f.i); break; } if (this.take(f, 'z') || this.take(f, 'a')) { this.begin2grab(f); break; } if (this.take(f, 'j')) { this.st(f, 'squat'); break; } if (f.flick === W.f || W.f - f.flick < 3) { if (f.sx) { f.ax = f.sx; f.dir = -f.sx; this.st(f, 'roll'); f.inv = 17; this.fx('dodge', f.x, f.y, f.i); break; } if (f.sy < 0) { const p = this.on(f); if (p >= 0) { this.fall(f); break; } this.st(f, 'spot'); f.inv = 17; break; } } if (!(f.in & B.G)) this.st(f, 'land'), f.lag = 5; break;
      case 'spot': f.vx *= .7; if (f.t >= 22) this.st(f, 'idle'); break; case 'roll': f.vx = f.t < 20 ? f.ax * .24 : f.vx * .6; if (f.t >= 27) { f.vx = 0; this.st(f, 'idle'); } break;
      case 'adodge': f.vx *= .93; f.vy *= .93; if (f.t >= 26) { this.st(f, 'air'); } break; case 'dizzy': f.vx *= .9; if (f.t > 150 - Math.min(60, f.pc * .3) || (f.t > 40 && (f.in & ~f.pin) && (f.t += 3) > 150)) this.st(f, f.gr ? 'idle' : 'air'); break;
      case 'reach': f.vx *= .86; if (f.t >= 5 && f.t <= 8) { for (const o of this.F) if (this.foes(f, o) && !o.out && o.inv <= 0 && o.heldBy < 0 && o.st !== 'ledge' && o.gr && abs(o.y - f.y) < 1 && (o.x - f.x) * f.dir > -.2 && (o.x - f.x) * f.dir < 1.75 * f.scale + .2) { this.seize(f, o); break; } } if (f.st === 'reach' && f.t >= 30) this.st(f, 'idle'); break;
      case 'grab': { f.vx *= .8; const o = this.F[f.hold]; if (!o || o.heldBy !== f.i) { f.hold = -1; this.st(f, 'idle'); break; } if (f.t > 5 && this.press(f, 'a') && !f.sx && !f.sy) { o.pc += 1.4; f.dealt += 1.4; this.fx('hit', o.x, o.y + 1.1, f.i, 2); f.buf.a = 0; } if (f.t > 7) { const n = f.sy > 0 ? 'uthrow' : f.sy < 0 ? 'dthrow' : f.sx && f.sx === -f.dir ? 'bthrow' : f.sx ? 'fthrow' : f.t > 46 + o.pc * .3 ? 'x' : ''; if (n === 'x') { this.release(f, o); } else if (n) this.begin(f, n); } break; }
      case 'ledge': this.onLedge(f, s); break; case 'climb': { const k = f.t / 14; f.x = f.x0 + (f.ax - f.x0) * k; f.y = f.y0 + (0 - f.y0) * Math.min(1, k * 1.5); f.vx = f.vy = 0; if (f.t >= 14) { f.y = 0; f.gr = 1; this.st(f, 'idle'); } return; }
      case 'enter': f.vx = 0; f.vy = 0; f.y = f.y0; if (f.t > 40 && (f.in || f.t > 200)) { this.st(f, 'air'); f.inv = 110; f.plat = -1; } return;
    }
    if (f.st === 'ledge' || f.st === 'climb') return; this.physics(f, s);
  }
  ground(f, s) {
    if (!f.gr) { this.st(f, 'air'); return; } if (this.act(f, s)) return; if (f.in & B.G) { f.stun = 0; this.st(f, 'shield'); this.fx('guard', f.x, f.y + 1, f.i); return; } if (this.take(f, 'd') && this.on(f) >= 0) { this.fall(f); return; }
    if (f.sx) { const boost = this.railed(f) ? 1.45 : 1; if (f.dir !== f.sx) { f.dir = f.sx; f.vx *= .5; } const top = s.run * boost; f.vx += clamp(f.sx * top - f.vx, -.034, .034); if (f.st !== 'run') this.st(f, 'run'); } else { f.vx *= .78; if (abs(f.vx) < .004) f.vx = 0; if (f.st !== 'idle') this.st(f, 'idle'); }
  }
  airborne(f, s) { if (f.gr) { this.landed(f); return; } if (this.act(f, s)) return; this.drift(f, s); if (this.take(f, 'g') && !f.dodge) { const l = len(f.sx, f.sy); f.vx = l ? f.sx / l * .3 : f.vx * .5; f.vy = l ? f.sy / l * .3 : f.vy * .4; this.st(f, 'adodge'); f.inv = 20; f.dodge = 60; this.fx('dodge', f.x, f.y, f.i); } }
  drift(f, s) { const mx = s.air; if (f.sx) { if (f.vx * f.sx < mx) f.vx = clamp(f.vx + f.sx * s.acc, -Math.max(mx, abs(f.vx)), Math.max(mx, abs(f.vx))); } else f.vx *= .985; if (f.sy < 0 && f.vy < .02 && this.W.f - f.flick < 4) f.fast = 1; }
  act(f, s) { // start something new if a button is waiting
    const W = this.W, a = !f.gr, up = f.sy > 0, dn = f.sy < 0, x = f.sx;
    if (this.take(f, 's')) { const n = up ? 'uB' : dn ? 'dB' : x ? 'sB' : 'nB'; if (n === 'uB' && a && f.noUp) return false; if (n === 'sB' && a && f.noSide) return false; if (n === 'dB' && f.place > W.f && !(f.c === 'cinder' && this.mine(f, 'charge'))) { this.fx('nope', f.x, f.y, f.i); return false; } if (x) f.dir = x; this.begin(f, n); return true; }
    if (!a && (this.take(f, 'z'))) { this.begin2grab(f); return true; }
    if (this.take(f, 'c')) { if (a) { this.begin(f, this.aerial(f)); return true; } if (x) f.dir = x; this.begin(f, up ? 'usmash' : dn ? 'dsmash' : 'fsmash'); return true; }
    if (this.take(f, 'a')) { if (a) { this.begin(f, this.aerial(f)); return true; } const fl = W.f - f.flick < 5; if (f.in & B.G) { this.begin2grab(f); return true; } if (x) f.dir = x; if (up) this.begin(f, fl ? 'usmash' : 'utilt'); else if (dn) this.begin(f, fl ? 'dsmash' : 'dtilt'); else if (x) this.begin(f, fl && abs(f.vx) < s.run * .7 ? 'fsmash' : abs(f.vx) > s.run * .7 ? 'dash' : 'ftilt'); else this.begin(f, 'jab'); return true; }
    if (this.take(f, 'j')) { if (!a) { this.st(f, 'squat'); return true; } if (f.jumps > 0) { f.jumps--; f.vy = s.dj; f.fast = 0; f.vx = clamp(f.vx + f.sx * .09, -s.air, s.air); if (f.sx && f.st === 'air' && s.jumps > 1) f.dir = f.sx; this.fx('djump', f.x, f.y, f.i); this.st(f, 'air'); f.t = 0; return true; } } return false;
  }
  aerial(f) { return f.sy > 0 ? 'uair' : f.sy < 0 ? 'dair' : f.sx ? (f.sx === f.dir ? 'fair' : 'bair') : 'nair'; }
  begin2grab(f) { this.st(f, 'reach'); this.fx('mv', f.x, f.y, f.i, 'reach'); }
  seize(f, o) { if (o.hold >= 0) this.release(o, this.F[o.hold]); f.hold = o.i; o.heldBy = f.i; this.st(o, 'held'); this.st(f, 'grab'); f.buf = {}; this.fx('grab', o.x, o.y + 1, f.i); }
  release(f, o) { f.hold = -1; if (o) { o.heldBy = -1; o.gr = f.gr; o.y = Math.max(o.y, f.y); o.vx = f.dir * .12; this.st(o, f.gr ? 'idle' : 'air'); } f.vx = -f.dir * .1; this.st(f, f.gr ? 'idle' : 'air'); }
  // ---------- attacks ----------
  move(f, s) {
    const m = this.mvOf(f), W = this.W; if (m.charge && f.mf === m.charge - 1 && (f.in & (B.A | B.C)) && f.ch < 55) { f.ch++; f.vx *= .8; if (f.ch % 9 === 1) this.fx('charge', f.x, f.y + 1, f.i, f.ch); return; }
    if (m.hold && f.mf === m.hold[0] && (f.in & B.S) && f.ch < m.hold[1]) { f.ch++; if (f.gr) f.vx *= .8; else { this.drift(f, s); f.vy = Math.max(f.vy, -.09); } if (f.c === 'grudge') f.meter = Math.min(100, f.meter + 1); if (f.ch % 9 === 1) this.fx('charge', f.x, f.y + 1, f.i, f.ch); return; }
    f.mf++; if (m.tick) m.tick(f, this); if (f.st !== 'move') return; if (m.inv) { if (Array.isArray(m.inv)) { if (f.mf >= m.inv[0] && f.mf <= m.inv[1]) f.inv = Math.max(f.inv, 1); } else if (f.mf <= m.inv) f.inv = Math.max(f.inv, 1); }
    if (m.dive && f.mf >= m.dive[2] && !f.gr) { f.vx = f.dir * m.dive[0]; f.vy = m.dive[1]; } if (m.th && f.mf === m.th.at) { const o = this.F[f.hold]; if (o && o.heldBy === f.i) { f.hold = -1; o.heldBy = -1; o.gr = 0; o.y = f.y + .15; o.x = clamp(f.x + f.dir * .8, -this.S.x - .5, this.S.x + .5); this.strike(f, o, { ...m.th }, f.dir, 1); } }
    if (f.gr) { if (m.slide && f.mf < m.f * .5) f.vx = f.dir * m.slide; else if (!m.tick || !['sB'].includes(f.mv)) f.vx *= m.tick ? .93 : .84; } else if (!m.tick || m.land) this.drift(f, s); if (m.next && f.mf >= m.at && this.take(f, 'a')) { this.begin(f, m.next); return; }
    if (f.hitSomeone && f.mf > 8 && !m.charge && !m.up && f.gr && f.buf.j && W.f - f.buf.j < BUF && ['jab', 'jab2', 'dtilt', 'utilt'].includes(f.mv)) { f.buf.j = 0; this.st(f, 'squat'); return; }
    if (f.mf >= m.f) { if (f.hold >= 0 && f.mv !== 'drive') { const o = this.F[f.hold]; if (o) this.release(f, o); f.hold = -1; } const g = f.lag; this.st(f, f.gr ? (g ? 'land' : 'idle') : 'air'); f.lag = g; if (f.gr) f.lag = g; }
  }
  power(f) { let k = 1; if (f.c === 'grudge') k += Math.min(.32, f.pc * .0022); return k * (f.scale > 1 ? 1.15 : 1); }
  shoot(f, o) { this.W.O.push({ ...o, k: 'shot', s: o.k, id: this.W.oid++, own: f.i, team: f.team, x: f.x + f.dir * o.x * f.scale, y: f.y + o.y * f.scale, vx: o.vx * f.dir, dir: f.dir, age: 0, hits: [] }); this.fx('shoot', f.x + f.dir * o.x, f.y + o.y, f.i, o.k); }
  place(f, o) { this.W.O = this.W.O.filter(q => !(q.own === f.i && q.k === o.k)); this.W.O.push({ id: this.W.oid++, own: f.i, team: f.team, age: 0, hits: [], used: {}, vx: 0, vy: 0, ...o }); if (!['cut', 'charge'].includes(o.k)) f.place = this.W.f + 300; this.fx('place', o.x, o.y, f.i, o.k); }
  blast(f, h) { for (const o of this.F) if (this.foes(f, o) && !o.out && len(o.x - f.x - h.x * f.dir, o.y + .9 - f.y - h.y) < h.r + .6) this.strike(f, o, h, sign(o.x - f.x) || f.dir); this.fx('boom', f.x + h.x * f.dir, f.y + h.y, f.i, h.r); }
  warp(f, dx, dy) { const S = this.S; let x = f.x + dx, y = f.y + dy; if (abs(x) < S.x + .3 && y < 0 && f.y >= -.5) y = 0; if (abs(x) < S.x && y < 0) { x = sign(x) * (S.x + .6); } f.x = x; f.y = y; f.gr = 0; f.plat = -1; }
  combat() {
    const W = this.W, L = this.F;
    for (const f of L) {
      if (f.out || f.st !== 'move' || f.freeze > 0) continue; const m = this.mvOf(f), clone = this.mine(f, 'clone'); for (const h of m.hits) { if (f.mf < h.s || f.mf > h.e) continue; const key = h.s; const src = [[f.x, f.y, f.dir, 0]]; if (clone && f.c === 'fable' && !f.mv.endsWith('B')) src.push([clone.x, clone.y, clone.dir, 1]);
        for (const [X, Y, dir, isC] of src) { const hx = X + dir * h.x * f.scale, hy = Y + h.y * f.scale, hr = h.r * f.scale;
          for (const o of L) { if (o.out || !this.foes(f, o) || o.inv > 0 || (o.heldBy >= 0)) continue; const id = o.i + ':' + key + ':' + isC; if (f.hitIds.includes(id) || !this.touch(o, hx, hy, hr)) continue; if (h.grab) { if (h.grab === 1 && !o.gr) continue; f.hitIds.push(id); this.seize(f, o); if (h.grab === 2) { f.hold = o.i; o.heldBy = f.i; f.st = 'move'; f.mv = 'drive'; f.mf = 0; f.noUp = 1; } break; }
            // several boxes can share a frame: the strongest one that touches wins
            let best = h; for (const g of m.hits) if (g !== h && g.s === h.s && g.d > best.d && this.touch(o, X + dir * g.x * f.scale, Y + g.y * f.scale, g.r * f.scale)) best = g; f.hitIds.push(id); f.hitSomeone = 1; const c = m.charge ? 1 + f.ch / 55 * .4 : 1; let d = best.d * c * (isC ? .6 : 1), q = best; if (best.rage) { d = 5 + f.meter * .22; q = { ...best, b: 34 + f.meter * .3, g: 74 }; } this.strike(f, o, { ...q, d }, dir, 0, isC); if (best.rage) f.meter = 0; if (f.st !== 'move') break; }
          for (const o of W.O) if (o.k === 'orb' && o.own === f.i && !o.hits.includes(f.mv + f.mf) && o.age > 14 && len(o.x - hx, o.y - hy) < hr + .5) { o.vx = dir * .3 * cos(h.a * PI / 180) * 1.1; o.vy = .3 * sin(h.a * PI / 180); o.hot = 40; o.hits.push(f.mv + f.mf); this.fx('hit', o.x, o.y, f.i, 6); } else if (o.k === 'clone' && this.foes(f, L[o.own]) && !o.hits.includes(f.i + f.mv) && this.box(o.x, o.y, .42, 1.8, hx, hy, hr)) { o.hits.push(f.i + f.mv); o.hp -= h.d; this.fx('hit', o.x, o.y + 1, f.i, h.d); if (o.hp <= 0) o.t = 0; }
        } if (f.st !== 'move') break; }
    }
  }
  box(x, y, r, h, hx, hy, hr) { const cx = clamp(hx, x - r, x + r), cy = clamp(hy, y + .05, y + h); return len(hx - cx, hy - cy) < hr; }
  touch(o, hx, hy, hr) { const s = this.char(o).st, low = o.st === 'down' || (o.st === 'move' && (o.mv === 'dtilt')) ? .55 : 1; return this.box(o.x, o.y, s.r * o.scale, s.h * o.scale * low, hx, hy, hr); }
  strike(f, o, h, dir, thrown, soft) { // f hits o
    const W = this.W, C = this.char(o), m = this.mvOf(o); if (o.inv > 0 && !thrown) return false; let d = h.d * this.power(f) * (W.train ? 1 : 1);
    if (m && m.counter && o.mf >= m.counter[0] && o.mf <= m.counter[1] && !thrown) { o.dir = sign(f.x - o.x) || o.dir; this.fx('parry', o.x, o.y + 1, o.i); o.freeze = 8; f.freeze = Math.max(f.freeze, 14); this.begin(o, 'riposte'); o.inv = 16; return false; }
    if (o.st === 'shield' && !thrown) { const per = o.t <= 5; if (per) { this.fx('parry', o.x, o.y + 1, o.i); o.freeze = 7; f.freeze = 16; o.stun = 0; o.sh = Math.min(50, o.sh + 4); o.t = 6; return false; } o.sh -= d * 1.15; o.stun = Math.round(d * .55 + 3); o.vx = dir * Math.min(.2, d * .011); this.fx('block', o.x + (f.x - o.x) * .3, o.y + 1, o.i, d); const fr = Math.round(3 + d * .3); f.freeze = o.freeze = fr; if (o.sh <= 0) { o.stun = 0; } return true; }
    const n = f.stale.filter(k => k === f.mv).length, st = 1 - n * .07; f.stale.push(f.mv); if (f.stale.length > 6) f.stale.shift(); d *= st; o.pc = Math.min(999, o.pc + d); f.dealt += d; if (f.i !== o.i) { o.lastBy = f.i; o.lastT = 420; }
    const arm = m && m.armor && o.mf >= m.armor[0] && o.mf <= m.armor[1] && d < 17; const fr = thrown ? 0 : Math.min(17, Math.round((4 + d * .55) * (h.zap ? 1.4 : 1))); if (!thrown && !soft) f.freeze = Math.max(f.freeze, fr); o.freeze = Math.max(o.freeze, fr);
    if (arm) { this.fx('armor', o.x, o.y + 1, o.i, d); return true; } if (o.hold >= 0) { const v = this.F[o.hold]; o.hold = -1; if (v) { v.heldBy = -1; this.st(v, 'air'); } } if (o.heldBy >= 0) { this.F[o.heldBy].hold = -1; o.heldBy = -1; }
    const p = o.pc, w = C.st.w * o.scale; let kb = (((p / 10 + p * d / 20) * (200 / (w + 100)) * 1.4 + 18) * h.g / 100 + h.b); if (h.pull) kb = h.b; let a = h.a; if (a > 200 && a < 340 && o.gr) { a = kb > 60 ? 70 : 40; kb *= .8; } let ax = cos(a * PI / 180) * dir, ay = sin(a * PI / 180);
    const di = o.sx * -ay + o.sy * ax; if (di) { const t = clamp(di, -1, 1) * .27, c = 1 - t * t / 2, s = t; const nx = ax * c - ay * s; ay = ax * s + ay * c; ax = nx; } const v = Math.min(kb * .0054, 1.6); f.fast = 0; o.kx = ax * v; o.ky = ay * v; o.vx = 0; o.vy = 0; o.fast = 0; o.stun = Math.max(6, Math.round(kb * .4)); o.tum = kb > 78 ? 1 : 0; o.noSide = 0; if (o.noUp && o.st !== 'ledge') o.noUp = 0; this.st(o, 'stun'); o.dir = -dir; if (ay > .02 || !o.gr) { o.gr = 0; o.plat = -1; if (ay > 0) o.y += .03; }
    this.fx(thrown ? 'throw' : 'hit', (h.hx ?? o.x - dir * .25), o.y + .95 * o.scale, f.i, d); if (kb > 78) this.fx('launch', o.x, o.y + 1, o.i, kb); if (this.koLine(o, v, ax, ay)) this.fx('finish', o.x, o.y + 1, o.i, kb); return true;
  }
  koLine(o, v, ax, ay) { const B_ = this.S.blast, d = v * 20; const x = o.x + ax * d, y = o.y + ay * d * .92 - 1.6; return abs(x) > B_[0] || y > B_[1]; }
  // ---------- body ----------
  railed(f) { return f.gr && this.W.O.some(o => o.k === 'rail' && o.gr && abs(o.y - f.y) < .3 && abs(o.x - f.x) < o.w); }
  platforms() { const W = this.W, L = this.S.plats.map((p, i) => ({ i, x: p.x + (p.mv ? sin(W.f / p.mv[2] * 2 * PI) * p.mv[0] : 0), y: p.y + (p.mv ? sin(W.f / p.mv[2] * 4 * PI) * p.mv[1] : 0), w: p.w, dx: p.mv ? (sin((W.f + 1) / p.mv[2] * 2 * PI) - sin(W.f / p.mv[2] * 2 * PI)) * p.mv[0] : 0 })); for (const o of W.O) if (o.k === 'pole') L.push({ i: 100 + o.id, x: o.x, y: o.y, w: o.w, dx: 0 }); return L; }
  on(f) { return f.gr ? f.plat : -1; }
  fall(f) { f.gr = 0; f.plat = -1; f.drop = 12; f.y -= .06; f.vy = -.05; this.st(f, 'air'); }
  physics(f, s) {
    const W = this.W, S = this.S, stun = f.st === 'stun', ft = f.fast && (f.st === 'air' || (f.st === 'move' && this.mvOf(f).land)); const P = this.platforms();
    if (f.gr) { if (f.plat >= 0) { const p = P.find(p => p.i === f.plat); if (!p || abs(f.x + f.vx - p.x) > p.w + .22) { f.gr = 0; f.plat = -1; f.coy = 1; if (f.st === 'idle' || f.st === 'run') this.st(f, 'air'); } else { f.x += p.dx; f.y = p.y; } } else if (abs(f.x + f.vx) > S.x) { const ed = ['shield', 'move', 'land', 'roll', 'spot', 'grab', 'reach', 'down'].includes(f.st) && !(f.st === 'move' && (this.mvOf(f).tick || f.mv === 'dash')); if (ed && abs(f.x) <= S.x) { f.x = sign(f.x) * S.x; f.vx = 0; } else { f.gr = 0; if (f.st !== 'move' && f.st !== 'squat') this.st(f, 'air'); } } }
    if (!f.gr) { const heavy = f.st === 'move' && ['uB', 'sB'].includes(f.mv) && this.mvOf(f).tick && f.mf < this.mvOf(f).f * .55 ? .35 : 1; f.vy -= s.g * heavy * (f.st === 'adodge' ? .2 : 1); const mx = ft ? s.fast : s.fall; if (f.vy < -mx && !(f.st === 'move' && (this.mvOf(f).dive || f.mv === 'dB' || f.mv === 'drive'))) f.vy = -mx; }
    let nx = f.x + f.vx + f.kx, ny = f.y + (f.gr ? 0 : f.vy + f.ky); const vy = ny - f.y;
    // stage block: solid from the sides and below
    if (!f.gr && ny < -.02 && abs(nx) < S.x + s.r * .7) { if (f.y >= -.02) { /* landing handled below */ } else if (abs(f.x) >= S.x + s.r * .7 - .001 || abs(f.x) > S.x - .4) { nx = sign(f.x) * (S.x + s.r * .7); if (stun && f.tum) { f.kx *= -.6; } f.vx = 0; } else { ny = Math.min(ny, -2.2 - s.h); f.vy = Math.min(0, f.vy); f.ky = Math.min(0, f.ky); } }
    if (!f.gr && vy <= 0) { let y = null, pl = -1; if (f.y >= -.02 && ny <= 0 && abs(nx) <= S.x + .25) { y = 0; nx = clamp(nx, -S.x, S.x); } if (f.drop <= 0 && !(f.sy < 0 && f.fast && f.st === 'air' && W.f - f.flick < 6) && !(f.st === 'move' && (f.mv === 'drive'))) for (const p of P) if (abs(nx - p.x) <= p.w + .2 && f.y >= p.y - .02 && ny <= p.y && (y === null || p.y > y)) { y = p.y; pl = p.i; } if (y !== null) { f.x = nx; f.y = y; f.gr = 1; f.plat = pl; this.touchdown(f, vy); return; } }
    f.x = nx; f.y = ny; if (!f.gr && !stun) this.tryLedge(f, s);
    // people take up space
    if (f.gr && f.heldBy < 0) for (const o of this.F) if (o.i !== f.i && !o.out && o.gr && o.heldBy !== f.i && f.hold !== o.i && abs(o.y - f.y) < .3) { const dx = f.x - o.x, m = (s.r + this.char(o).st.r) * .85; if (abs(dx) < m) f.x = clamp(f.x + (sign(dx) || (f.i < o.i ? -1 : 1)) * .035, -S.x, S.x); }
  }
  touchdown(f, vy) {
    f.jumps = this.char(f).st.jumps; f.noSide = f.noUp = f.fast = f.ledgeN = 0; f.vy = 0; if (f.st === 'stun') { if (f.tum) { if (abs(vy) > .42 && f.stun - f.t > 8) { f.ky = abs(f.ky) * .55; f.kx *= .8; f.gr = 0; f.y += .02; f.vy = 0; this.fx('land', f.x, f.y, f.i, 1); return; } if (this.press(f, 'g') || (f.buf.g && this.W.f - f.buf.g < 14)) { f.kx = f.ky = 0; f.vx = f.sx * .2; this.st(f, 'idle'); f.inv = 18; this.fx('tech', f.x, f.y, f.i); return; } f.vx = f.kx * .5; f.kx = f.ky = 0; f.tum = 0; this.st(f, 'down'); f.inv = 6; } else { f.vx = f.kx * .8; f.ky = 0; } this.fx('land', f.x, f.y, f.i, 1); return; }
    if (f.st === 'move') { const m = this.mvOf(f); if (m.land) { f.lag = m.land; this.st(f, 'land'); f.lag = m.land; this.fx('land', f.x, f.y, f.i); return; } if (m.up && f.mf > 10) { this.st(f, 'land'); f.lag = 14; this.fx('land', f.x, f.y, f.i); return; } return; }
    if (f.st === 'adodge') { this.st(f, 'land'); f.lag = 10; f.vx *= 1.1; return; } if (f.st === 'dizzy') return; this.landed(f);
  }
  landed(f) { f.gr = 1; f.jumps = this.char(f).st.jumps; this.st(f, 'land'); f.lag = 3; this.fx('land', f.x, f.y, f.i); }
  tryLedge(f, s) {
    if (f.vy > .1 || f.ledgeT > this.W.f || f.sy < 0 || f.heldBy >= 0 || f.hold >= 0 || !['air', 'move', 'adodge'].includes(f.st)) return; if (f.st === 'move' && !this.mvOf(f).up && f.mv !== 'sB') return; if (f.st === 'move' && f.mf < 14) return; const S = this.S, e = sign(f.x), d = abs(f.x) - S.x; if (d < -.1 || d > 1.05 || f.y > .35 || f.y < -2.15) return; const taken = this.F.find(o => o.i !== f.i && o.st === 'ledge' && o.ledge === e); if (taken) { taken.ledgeT = this.W.f + 30; taken.ledge = 0; taken.vy = .1; this.st(taken, 'air'); }
    f.ledge = e; f.x = e * (S.x + .42); f.y = -s.h * .92; f.vx = f.vy = 0; f.dir = -e; this.st(f, 'ledge'); f.inv = f.ledgeN++ ? 6 : 38; f.jumps = s.jumps; f.noUp = f.noSide = 0; f.fast = 0; f.buf = {}; this.fx('ledge', e * S.x, 0, f.i);
  }
  onLedge(f, s) { const e = f.ledge, go = () => { f.ledgeT = this.W.f + 26; f.ledge = 0; }; f.x = e * (this.S.x + .42); f.y = -s.h * .92; f.vx = f.vy = 0; if (f.t < 8) return; if (this.take(f, 'j')) { go(); f.vy = s.jump * 1.05; f.vx = -e * .08; f.y = -.6; f.x = e * (this.S.x + .5); this.st(f, 'air'); f.inv = 10; this.fx('jump', f.x, f.y, f.i); return; } if (this.take(f, 'a') || this.take(f, 'c')) { go(); f.x = e * (this.S.x - .3); f.y = 0; f.gr = 1; f.plat = -1; this.begin(f, 'ledgeatk'); return; } if (this.take(f, 's')) { go(); f.y = -.8; f.x = e * (this.S.x + .6); this.st(f, 'air'); f.buf.s = this.W.f; return; } if (this.take(f, 'g')) { go(); f.x0 = f.x; f.y0 = f.y; f.ax = e * (this.S.x - 3.4); this.st(f, 'climb'); f.inv = 20; return; } if (f.sy > 0 || f.sx === -e) { go(); f.x0 = f.x; f.y0 = f.y; f.ax = e * (this.S.x - .7); this.st(f, 'climb'); f.inv = 16; return; } if (f.sy < 0 || f.sx === e || f.t > 260) { go(); f.vy = -.05; f.x = e * (this.S.x + .6); this.st(f, 'air'); } }
  bounds(f) {
    if (f.st === 'enter') return; const Bk = this.S.blast, W = this.W; if (abs(f.x) < Bk[0] && f.y > Bk[2] && (f.y < Bk[1] || f.st !== 'stun')) return; if (f.hold >= 0) { const o = this.F[f.hold]; if (o) { o.heldBy = -1; this.st(o, 'air'); } f.hold = -1; } if (f.heldBy >= 0) { this.F[f.heldBy].hold = -1; f.heldBy = -1; }
    this.fx('ko', clamp(f.x, -Bk[0], Bk[0]), clamp(f.y, Bk[2], Bk[1]), f.i, f.lastT > 0 ? f.lastBy : -1); f.falls++; if (f.lastT > 0 && f.lastBy >= 0) { this.F[f.lastBy].kos++; } if (!W.train) f.stocks--; for (const o of W.O) if (o.own === f.i) o.t = Math.min(o.t, 1); f.pc = 0; f.vx = f.vy = f.kx = f.ky = 0; f.freeze = 0; f.tum = 0; f.noSide = f.noUp = 0; f.meter = 0; f.sh = 50; f.lastT = 0; f.place = 0; f.buf = {}; f.stale = []; f.ledge = 0; f.gr = 0; f.plat = -1; f.jumps = this.char(f).st.jumps;
    if (f.stocks <= 0) { f.out = 1; f.y = -99; return; } f.x = this.S.spawn[f.i] * .5; f.y = f.y0 = 7.2; f.dir = f.x > 0 ? -1 : 1; this.st(f, 'enter');
  }
  // ---------- things on the stage ----------
  objects() {
    const W = this.W, S = this.S, L = this.F; for (const o of W.O) {
      o.age++; o.t--; const own = L[o.own]; switch (o.k) {
        case 'shot': this.shot(o); break;
        case 'cut': if (o.t === 6) { this.fx('cut', o.x, o.y, o.own, o.w); for (const f of L) if (this.foes(own, f) && !f.out && abs(f.x - o.x) < o.w && abs(f.y + .9 - o.y) < 1.1) this.strike(own, f, { d: 6, a: 78, b: 44, g: 52 }, o.dir, 0, 1); } break;
        case 'vent': { const c = o.age % 110; o.on = c > 84 ? 1 : 0; if (c === 60) this.fx('hiss', o.x, o.y, o.own); if (c === 85) this.fx('steam', o.x, o.y, o.own); if (o.on) for (const f of L) if (!f.out && abs(f.x - o.x) < o.w && f.y - o.y < 2.6 && f.y - o.y > -.3 && (!o.used[f.i] || o.used[f.i] < W.f)) { o.used[f.i] = W.f + 50; if (this.foes(own, f)) this.strike(own, f, { d: 5, a: 88, b: 78, g: 26 }, 1, 0, 1); else { f.vy = .52; f.gr = 0; f.plat = -1; f.y += .03; f.noUp = 0; if (this.free(f)) this.st(f, 'air'); } } break; }
        case 'draft': for (const f of L) if (!f.out && f.heldBy < 0 && abs(f.x - o.x) < o.w && f.y >= o.y - .4 && f.y < o.y + o.h && !['ledge', 'enter', 'shield'].includes(f.st)) { if (f.gr && !(f.in & B.J) && f.st !== 'move') continue; if (f.st === 'stun') { f.vy += .012; } else if (!f.gr) f.vy = Math.min(f.vy + .036, .25); } break;
        case 'clone': { const P = this.platforms(); if (!o.gr) { o.vy -= .018; const ny = o.y + o.vy; let y = null; if (o.y >= -.02 && ny <= 0 && abs(o.x) <= S.x) y = 0; for (const p of P) if (abs(o.x - p.x) < p.w && o.y >= p.y - .02 && ny <= p.y) y = p.y; if (y !== null) { o.y = y; o.vy = 0; o.gr = 1; } else o.y = ny; } if (o.t <= 0) this.fx('poof', o.x, o.y + 1, o.own); if (o.y < -9) o.t = 0; break; }
        case 'orb': { o.vx *= .985; o.vy *= .985; o.x = clamp(o.x + o.vx, -13, 13); o.y = clamp(o.y + o.vy, .8, 9); if (o.hot > 0) { o.hot--; for (const f of L) if (this.foes(own, f) && !f.out && !o.hits.includes(f.i) && this.touch(f, o.x, o.y, .75)) { o.hits.push(f.i); this.strike(own, f, { d: 9, a: 55, b: 44, g: 74 }, sign(o.vx) || 1, 0, 1); } if (!o.hot) o.hits = []; } for (const f of L) if (!f.out && f.i !== o.own && f.heldBy < 0 && !['ledge', 'enter', 'climb'].includes(f.st)) { const dx = o.x - f.x, dy = o.y - f.y - .9, l = len(dx, dy); if (l < 5.2 && l > .35) { const k = .0062 * (1 - l / 5.6); f.vx += dx / l * k * (f.gr ? 1.8 : 1); if (!f.gr) f.vy += dy / l * k * 1.6; } } for (const q of W.O) if (q.k === 'shot' && q.s !== 'spear') { const dx = o.x - q.x, dy = o.y - q.y, l = len(dx, dy); if (l < 6 && l > .5) { const k = q.own === o.own ? .017 : .011; q.vx += dx / l * k; q.vy += dy / l * k; } } break; }
        case 'charge': { if (o.on >= 0) { const f = L[o.on]; if (!f || f.out || f.st === 'enter') o.t = Math.min(o.t, 1); else { o.x = f.x; o.y = f.y + 1; } } else if (!o.gr) { o.vy -= .014; const nx = o.x + o.vx, ny = o.y + o.vy; let y = null; if (o.y >= -.02 && ny <= .12 && abs(nx) <= S.x) y = .12; for (const p of this.platforms()) if (abs(nx - p.x) < p.w && o.y >= p.y && ny <= p.y + .12) y = p.y + .12; if (y !== null) { o.y = y; o.x = nx; o.gr = 1; } else { o.x = nx; o.y = ny; } } if (o.on < 0 && o.age > 6) for (const f of L) if (this.foes(own, f) && !f.out && f.inv <= 0 && this.touch(f, o.x, o.y, .34)) { o.on = f.i; this.fx('stick', o.x, o.y, o.own); break; } if (o.y < -9) o.t = 0; if (o.t === 0 && !own.out) { this.burst(o, 1.75, { d: 14, a: 66, b: 44, g: 84 }); o.dead = 1; } break; }
        case 'ropes': for (const f of L) if (!f.out && abs(f.x) > S.x - .55 && f.y > -.4 && f.y < 2.3 && f.heldBy < 0 && f.st !== 'climb' && f.st !== 'ledge') { const e = sign(f.x), v = f.vx + f.kx; if (v * e > .02 && (!o.used[f.i] || o.used[f.i] < W.f)) { o.used[f.i] = W.f + 12; if (f.st === 'stun') { f.kx = -f.kx * .95; f.vx = 0; } else { f.vx = -e * .34; f.vy = .13; f.gr = 0; f.y += .02; f.dir = -e; if (this.free(f)) this.st(f, 'air'); } this.fx('rope', e * S.x, f.y + 1, o.own); } } break;
        case 'puff': { if (!o.gr) { o.vy -= .014; const ny = o.y + o.vy, nx = o.x; let y = null; if (o.y >= -.02 && ny <= 0 && abs(nx) <= S.x) y = 0; for (const p of this.platforms()) if (abs(nx - p.x) < p.w && o.y >= p.y - .02 && ny <= p.y) y = p.y; if (y !== null) { o.y = y; o.gr = 1; } else o.y = ny; if (o.y < -9) o.t = 0; } else if (o.age > 70) for (const f of L) if (!f.out && f.heldBy < 0 && abs(f.x - o.x) < o.w + .2 && f.y - o.y < 1.05 && f.y - o.y > -.1 && ((f.vy + f.ky < -.02 && !f.gr) || (this.foes(own, f) && f.gr)) && (!o.used[f.i] || o.used[f.i] < W.f)) { o.used[f.i] = W.f + 24; f.gr = 0; f.plat = -1; f.y = o.y + 1.06; if (this.foes(own, f) && f.st !== 'stun') { this.strike(own, f, { d: 4, a: 86, b: 84, g: 20 }, 1, 0, 1); } else { f.vy = .56; f.ky = abs(f.ky); f.noUp = f.noSide = 0; f.jumps = this.char(f).st.jumps; if (this.free(f) || f.st === 'land') this.st(f, 'air'); } this.fx('boing', o.x, o.y + 1, o.own); } break; }
        case 'rail': if (!o.gr) { let y = null; if (abs(o.x) <= S.x + 2 && o.y > -.1 && o.y < 1.2) y = 0; for (const p of this.platforms()) if (p.i < 100 && abs(o.x - p.x) < p.w + .5 && abs(o.y - p.y) < .6) y = p.y; o.y = y ?? -50; o.gr = 1; } else if (o.age % 40 === 0) for (const f of L) if (this.foes(own, f) && !f.out && f.gr && abs(o.y - f.y) < .3 && abs(o.x - f.x) < o.w && f.st !== 'shield' && f.inv <= 0) this.strike(own, f, { d: 2, a: 80, b: 26, g: 6 }, own.dir, 0, 1); break;
        case 'pole': for (const f of L) if (this.foes(own, f) && !f.out && f.vy > .3 && 0) this.fx('x', 0, 0); break;
      }
    } W.O = W.O.filter(o => o.t > 0 && !o.dead);
  }
  burst(o, r, h) { const own = this.F[o.own]; this.fx('boom', o.x, o.y, o.own, r); for (const f of this.F) if (!f.out && (this.foes(own, f) || f.i === o.own) && len(f.x - o.x, f.y + .9 - o.y) < r + .5) { if (f.i === o.own) { if (o.k === 'charge' || o.s === 'bomb') { f.vy = .45; f.gr = 0; f.plat = -1; f.y += .03; f.pc += 1.5; if (this.free(f) || f.st === 'run') this.st(f, 'air'); } } else this.strike(own, f, h, sign(f.x - o.x) || o.dir || 1, 0, 1); } }
  shot(o) {
    const W = this.W, S = this.S, own = this.F[o.own]; if (o.stuck) return; if (o.g_) o.vy -= o.g_; if (o.home) { let b = null, bd = 9; for (const f of this.F) if (this.foes(own, f) && !f.out) { const d = len(f.x - o.x, f.y + .9 - o.y); if (d < bd) { bd = d; b = f; } } if (b) { const dx = b.x - o.x, dy = b.y + .9 - o.y, l = len(dx, dy) || 1; o.vx += dx / l * o.home; o.vy += dy / l * o.home; const v = len(o.vx, o.vy); if (v > .3) { o.vx *= .3 / v; o.vy *= .3 / v; } } } if (o.back && o.age > 16) { o.vx -= o.dir * .021; if (o.age === 30) o.hits = []; } o.x += o.vx; o.y += o.vy;
    for (const f of this.F) { if (f.out || !this.foes(own, f) || o.hits.includes(f.i) || f.inv > 0 || f.heldBy >= 0) continue; const m = this.mvOf(f); if (m && f.st === 'move' && ((m.counter && f.mf >= m.counter[0] && f.mf <= m.counter[1]) || (m.reflect && f.mf >= m.reflect[0] && f.mf <= m.reflect[1])) && this.touch(f, o.x, o.y, o.r + (m.reflect ? 1.1 : .5))) { o.own = f.i; o.team = f.team; o.vx = -o.vx * 1.35; o.vy = -o.vy * .6; o.dir = -o.dir; o.d *= 1.3; o.hits = []; o.t = Math.max(o.t, 40); o.home = 0; o.back = 0; this.fx('parry', o.x, o.y, f.i); return; }
      if (this.touch(f, o.x, o.y, o.r)) { o.hits.push(f.i); if (o.boom) { this.burst(o, o.boom, o); o.dead = 1; return; } this.strike(own, f, { ...o, k: 0 }, sign(o.vx) || o.dir, 0, 1); if (!o.back && !o.stick) { o.dead = 1; return; } if (o.stick) { o.vx *= -.18; o.vy = .1; o.d *= .5; } } }
    for (const c of W.O) if (c.k === 'clone' && this.foes(own, this.F[c.own]) && this.box(c.x, c.y, .42, 1.8, o.x, o.y, o.r)) { c.hp -= o.d; this.fx('hit', o.x, o.y, o.own, 2); o.dead = 1; if (c.hp <= 0) c.t = 0; return; }
    if (abs(o.x) < S.x && o.y < .05 && o.y > -2) { if (o.boom) { this.burst(o, o.boom, o); o.dead = 1; return; } if (o.stick) return this.plantSpear(o); if (o.g_ || o.s === 'card') { o.dead = 1; this.fx('puff', o.x, 0, o.own); return; } if (o.vy < 0) { o.y = .05; o.vy = 0; } } if (o.boom && o.t <= 1) { this.burst(o, o.boom, o); o.dead = 1; } if (o.stick && o.t <= 1) this.plantSpear(o); if (abs(o.x) > 21 || o.y < -10 || o.y > 18) o.dead = 1;
  }
  plantSpear(o) { const own = this.F[o.own]; o.dead = 1; const y = Math.max(o.y, .05); if (abs(o.x) > 13) return; this.place(own, { k: 'pole', x: o.x, y: y < 1.1 ? 1.7 : y, t: 360, w: .95, dir: o.dir }); }
}
