// The match: movement, weapons, abilities, scoring. The host runs all of it; guests run their own body and replay events.
import { MOVE, BODY, GUNS, START, GREN, MELEE, ABIL, BACK, MODES } from './data.js';
import { Space, Nav, rayBody, raySphere, dirOf, clamp, hyp, wrap } from './physics.js';
import { think } from './bots.js';
const R = Math.random, D2R = Math.PI / 180, V = (x = 0, y = 0, z = 0) => ({ x, y, z }), cp = a => ({ x: a.x, y: a.y, z: a.z });
const dist = (a, b) => hyp(a.x - b.x, a.y - b.y, a.z - b.z), rnd = v => Math.round(v * 100) / 100;
export const NOIN = () => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, jump: 0, crouch: 0, fire: 0, zoom: 0, reload: 0, swap: 0, gren: 0, melee: 0, ability: 0, toss: 0, use: 0 });

export class Match {
  constructor({ map, mode = 'slayer', host = true, level = 'regular', target, me = null }) {
    this.map = map; this.mode = MODES[mode]; this.modeId = mode; this.host = host; this.level = level; this.me = me;
    this.sp = new Space(map); this.nav = host ? new Nav(this.sp) : null; this.A = new Map(); this.list = [];
    this.t = 0; this.left = this.mode.time; this.score = [0, 0]; this.over = null; this.target = target || 0; this.dev = []; this.proj = []; this.ev = []; this.out = []; this.nid = 1; this.warm = 3.5; this.firstBlood = false;
    this.items = map.items.map((q, i) => ({ ...q, i, on: q.k !== 'rocket' && q.k !== 'blade', wait: q.k === 'rocket' ? 25 : q.k === 'blade' ? 30 : 0 })); this.hill = 0; this.hillT = 60; this.hillOwner = -1;
  }
  emit(k, d = {}, relay = true) { const e = { k, ...d }; this.ev.push(e); if (relay) this.out.push(e); return e; }
  add(o) {
    const a = { id: o.id, name: o.name, char: o.char, team: o.team, bot: !!o.bot, local: !!o.local, level: o.level || this.level, p: V(), v: V(), yaw: 0, pitch: 0, g: true, cr: 0, h: MOVE.h, hp: BODY.hp, sh: BODY.sh, hurtT: 9, dead: true, wait: 0, in: NOIN(), prev: NOIN(), w: [], cur: 0, cd: 0, rel: 0, swapT: 0, gren: 2, mcd: 0, lunge: null, bloom: 0, zoom: 0, e: 1, gone: 0, abOn: false, cloak: 0, veil: false, lock: false, k: 0, d: 0, as: 0, run: 0, multi: 0, multiT: 0, dmgBy: {}, coy: 0, jbuf: 0, lastDev: null, spawnT: 0, ph: 0 };
    this.A.set(a.id, a); this.list.push(a); return a;
  }
  remove(id) { this.A.delete(id); this.list = this.list.filter(a => a.id !== id); }
  foes(a, b) { return a.id !== b.id && (!this.mode.teams || a.team !== b.team); }
  eye(a) { return V(a.p.x, a.p.y + a.h - .2, a.p.z); }
  // ---------- spawning ----------
  pickSpawn(a) {
    let best = null, bs = -1e9; for (const s of this.map.spawns) {
      let sc = R() * 3; if (this.mode.teams) sc += (s.side === a.team ? 6 : 0) * (this.t < 5 ? 40 : 1);
      for (const o of this.list) if (!o.dead && o.id !== a.id) { const d = dist(o.p, s); if (this.foes(a, o)) { sc -= Math.max(0, 26 - d) * 1.6; if (d < 45 && this.sp.clear(V(s.x, s.y + 1.6, s.z), this.eye(o))) sc -= 14; } else sc += Math.max(0, 14 - Math.abs(d - 9)) * .4; if (d < 1.6) sc -= 60; }
      if (sc > bs) { bs = sc; best = s; }
    } return best;
  }
  spawn(a, s) {
    s = s || this.pickSpawn(a); Object.assign(a, { p: V(s.x, s.y, s.z), v: V(), yaw: s.yaw, pitch: 0, g: true, h: MOVE.h, cr: 0, hp: BODY.hp, sh: BODY.sh, hurtT: 9, dead: false, w: START.map(k => ({ k, mag: GUNS[k].mag, res: GUNS[k].res })), cur: 0, cd: 0, rel: 0, swapT: .25, gren: GREN.start, mcd: 0, lunge: null, bloom: 0, zoom: 0, e: 1, gone: 0, abOn: false, cloak: 0, veil: false, lock: false, dmgBy: {}, spawnT: 1.2, lastDev: null, nextChar: null, ai: null });
    a.in.yaw = s.yaw; a.in.pitch = 0;
  }
  // ---------- one frame ----------
  step(dt) {
    this.t += dt; if (this.over) { this.over.t += dt; } 
    if (this.warm > 0) { this.warm -= dt; if (this.warm <= 0) this.emit('go', {}, false); }
    for (const a of this.list) {
      if (a.dead) { if (this.host && !this.over && (a.wait -= dt) <= 0) { if (a.nextChar) a.char = a.nextChar; this.spawn(a); this.emit('spawn', { id: a.id, c: a.char, s: [a.p.x, a.p.y, a.p.z, a.yaw] }); } continue; }
      a.spawnT -= dt; a.multiT -= dt; if (a.multiT <= 0) a.multi = 0;
      if (a.bot && this.host) think(this, a, dt);
      if (a.local || (a.bot && this.host)) this.act(a, dt);
      if (this.host) this.heal(a, dt); a.veil = this.dev.some(d => d.k === 'hush' && d.arm <= 0 && dist(d.p, a.p) < 6.2);
    }
    this.devices(dt); this.projectiles(dt); if (this.host) this.rules(dt); else { for (const it of [...this.items]) if (it.on) this.reach(it); if (this.warm <= 0 && !this.over) this.left -= dt; }
  }
  frozen() { return this.warm > 0 || !!this.over; }
  // ---------- one body ----------
  act(a, dt) {
    const i = a.in, pr = a.prev, edge = k => i[k] && !pr[k], ab = ABIL[a.char], fz = this.frozen(); a.yaw = i.yaw; a.pitch = clamp(i.pitch, -1.5, 1.5);
    // stance
    const wantC = i.crouch && a.g, hT = wantC ? MOVE.hc : MOVE.h; if (hT > a.h) { if (!this.sp.blocked(a.p.x, a.p.y, a.p.z, hT, MOVE.r, MOVE.step)) a.h = Math.min(hT, a.h + dt * 5); } else a.h = Math.max(hT, a.h - dt * 5); a.cr = (MOVE.h - a.h) / (MOVE.h - MOVE.hc);
    // walking
    let mx = i.mx, mz = i.mz; const ml = hyp(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; } if (fz || a.lock) mx = mz = 0;
    const s = Math.sin(a.yaw), c = Math.cos(a.yaw), G = GUNS[a.w[a.cur].k], sp = (a.cr > .5 ? MOVE.crouch : mz < -.3 ? MOVE.back : MOVE.run) * (a.zoom > .5 && G.zoom > 2 ? .72 : 1) * (G.melee ? 1.1 : 1);
    const wx = (s * mz - c * mx) * sp, wz = (c * mz + s * mx) * sp;
    if (a.lunge) { a.lunge.t -= dt; const t = this.A.get(a.lunge.id); if (t && !t.dead && a.lunge.t > 0) { const dx = t.p.x - a.p.x, dy = t.p.y - a.p.y, dz = t.p.z - a.p.z, l = hyp(dx, dy, dz) || 1; if (l > 1.25) { const v = 19; a.v.x = dx / l * v; a.v.y = clamp(dy / l * v, -9, 9); a.v.z = dz / l * v; } else { a.v.x *= .3; a.v.z *= .3; this.connect(a, a.lunge); a.lunge = null; } } else a.lunge = null; }
    else if (a.dashT > 0) { a.dashT -= dt; if (a.dashT <= 0) { const k = 9 / Math.max(9, hyp(a.v.x, a.v.z)); a.v.x *= k; a.v.z *= k; } }
    else { const over = hyp(a.v.x, a.v.z) > sp * 1.15, ac = (a.g ? MOVE.accel : MOVE.air) * (over ? (a.g ? .45 : .25) : 1) * dt; const dx = wx - a.v.x, dz = wz - a.v.z, l = hyp(dx, dz); if (a.g || ml > .1) { const k = l > ac ? ac / l : 1; a.v.x += dx * k; a.v.z += dz * k; } }
    a.coy = a.g ? .1 : a.coy - dt; a.jbuf = edge('jump') ? .12 : a.jbuf - dt;
    if (a.jbuf > 0 && a.coy > 0 && !fz && !a.lock) { a.v.y = MOVE.jump; a.g = false; a.coy = a.jbuf = 0; this.emit('jump', { id: a.id }); }
    // ability
    a.gone = Math.max(0, a.gone - dt); if (a.gone <= 0 && a.goneWas) { a.goneWas = false; a.e = 1; this.emit('abback', { id: a.id }, false); }
    if (!fz) this.ability(a, ab, edge, dt); if (a.cloak > 0) a.cloak -= dt;
    // gravity and devices that push
    if (!(a.dashT > 0)) a.v.y -= MOVE.g * dt * (a.lunge ? 0 : 1); a.v.y = Math.max(a.v.y, -34); this.push(a, dt);
    const vy = a.v.y, was = a.g; a.g = this.sp.move(a.p, a.v, dt, a.h, a.g && a.v.y <= .01); if (a.g && !was && vy < -5) this.emit('land', { id: a.id, v: -vy }); if (a.g && a.dashT > 0 && a.v.y < 0) a.v.y = 0;
    if (a.p.y < this.map.kill) { if (this.host) this.kill(a, a.lastBy && this.t - a.lastBy.t < 6 ? a.lastBy.id : null, 'fall'); else if (!a.fell) { a.fell = 1; this.emit('fell', { id: a.id }); } } else a.fell = 0;
    this.weapons(a, G, edge, dt, fz); Object.assign(pr, i);
  }
  push(a, dt) { // everyone moves their own body through gates, pads and wells
    if (a.lock) return; for (const d of this.dev) {
      if (d.arm > 0) continue; const dd = hyp(d.p.x - a.p.x, d.p.z - a.p.z), dy = a.p.y - d.p.y;
      if (d.k === 'dart' && (!d.used[a.id] || d.used[a.id] < this.t)) { const f = V(Math.sin(d.yaw), 0, Math.cos(d.yaw)), rx = a.p.x - d.p.x, rz = a.p.z - d.p.z, al = rx * f.x + rz * f.z, si = Math.abs(rx * f.z - rz * f.x); if (Math.abs(al) < .7 && si < 1.6 && dy > -1.2 && dy < 2.4) { d.used[a.id] = this.t + .8; a.v.x = f.x * 23; a.v.z = f.z * 23; a.v.y = 5.6; a.g = false; a.dashT = 0; this.touch(a, d); } }
      if (d.k === 'gale' && dd < 1.5 && dy > -.3 && dy < .9 && (!d.used[a.id] || d.used[a.id] < this.t)) { d.used[a.id] = this.t + .6; a.v.y = 15.5; a.g = false; a.p.y += .06; this.touch(a, d); }
      if (d.k === 'tether') { const l = dist(d.p, V(a.p.x, a.p.y + .9, a.p.z)); if (l < 8.5 && l > .4) { const f = 46 * (1 - l / 10) * dt; a.v.x += (d.p.x - a.p.x) / l * f; a.v.z += (d.p.z - a.p.z) / l * f; a.v.y += clamp((d.p.y + .6 - a.p.y) / l, -.6, 1) * f * 1.1 + (l < 5 ? MOVE.g * dt * .5 : 0); if (l < 3) { a.v.x *= 1 - 3 * dt; a.v.z *= 1 - 3 * dt; } if (!a.inWell) { a.inWell = 1; this.touch(a, d); } } }
    } if (!this.dev.some(d => d.k === 'tether')) a.inWell = 0;
  }
  touch(a, d) { a.lastDev = { k: d.k, by: d.by, id: d.id, t: this.t }; this.emit('use', { id: a.id, d: d.id, dk: d.k }); }
  ability(a, ab, edge, dt) {
    const i = a.in, k = a.char; if (a.gone > 0) { a.abOn = a.lock = false; return; }
    if (i.toss && !a.prev.toss && a.e > .25 && !a.lock) { const d = dirOf(a.yaw, a.pitch + .12), o = this.eye(a); a.gone = BACK; a.goneWas = true; a.abOn = false; a.cloak = 0; this.launch(a, 'dev', o, V(d.x * 17 + a.v.x * .5, d.y * 17 + 2, d.z * 17 + a.v.z * .5), { ch: k, yaw: a.yaw }); return; }
    if (!a.abOn && !(ab.hold && i.ability && a.e > .12)) a.e = Math.min(1, a.e + dt / ab.cd);
    if (ab.hold) {
      const on = i.ability && a.e > (a.abOn ? 0 : .22); if (on && !a.abOn) { a.abOn = true; this.emit('ab', { id: a.id, c: k, on: 1 }); } if (!on && a.abOn) { a.abOn = false; this.emit('ab', { id: a.id, c: k, on: 0 }); if (k === 'anvil') { a.lock = false; this.emp(a); } }
      if (a.abOn) { a.e = Math.max(0, a.e - dt / ab.dur); if (k === 'gale') { a.v.y = Math.min(a.v.y + 33 * dt, 8.2); a.g = false; } else { a.lock = true; a.v.x *= 1 - 12 * dt; a.v.z *= 1 - 12 * dt; } }
      return;
    }
    if (!edge('ability') || a.e < 1) return; const d = dirOf(a.yaw, a.pitch), o = this.eye(a);
    if (k === 'dart') { let mx = i.mx, mz = i.mz; if (hyp(mx, mz) < .2) { mx = 0; mz = 1; } const l = hyp(mx, mz), s = Math.sin(a.yaw), c = Math.cos(a.yaw); a.v.x = (s * mz - c * mx) / l * 27; a.v.z = (c * mz + s * mx) / l * 27; a.v.y = a.g ? 1.5 : Math.max(0, a.v.y * .2); a.dashT = .22; a.lunge = null; }
    else if (k === 'hush') { a.cloak = ab.dur; this.emit('decoy', { id: a.id, p: cp(a.p), v: V(Math.sin(a.yaw) * MOVE.run, 0, Math.cos(a.yaw) * MOVE.run), yaw: a.yaw, c: k }); if (this.host) this.ghost = [...(this.ghost || []), { p: cp(a.p), v: V(Math.sin(a.yaw) * MOVE.run, 0, Math.cos(a.yaw) * MOVE.run), t: 4, by: a.id, team: a.team }]; }
    else if (k === 'mortar') { const f = 9; a.v.x += -d.x * f * .9; a.v.z += -d.z * f * .9; a.v.y = Math.max(a.v.y, 0) + 12.4; a.g = false; this.req('shove', { id: a.id, p: cp(a.p) }); }
    else if (k === 'tether') {
      let best = null, bs = .955; for (const b of this.list) if (!b.dead && this.foes(a, b) && !b.lock) { const q = V(b.p.x, b.p.y + b.h * .6, b.p.z), l = dist(o, q); if (l < 26) { const dt2 = ((q.x - o.x) * d.x + (q.y - o.y) * d.y + (q.z - o.z) * d.z) / l; if (dt2 > bs - (l < 8 ? .06 : 0) && this.sp.clear(o, q)) { bs = dt2; best = b; } } }
      if (best) this.req('yank', { id: a.id, to: best.id }); else { const h = this.sp.ray(o, d, 26); if (!h) { this.emit('nope', { id: a.id }, false); return; } const l = Math.max(3, h.t); a.v.x = d.x * Math.min(24, 9 + l); a.v.y = d.y * Math.min(20, 8 + l) + 5; a.v.z = d.z * Math.min(24, 9 + l); a.g = false; this.emit('beam', { id: a.id, p: V(o.x + d.x * h.t, o.y + d.y * h.t, o.z + d.z * h.t) }); }
    }
    a.e = 0; this.emit('ab', { id: a.id, c: k, on: 1 });
  }
  req(k, d) { if (this.host) this.serve(k, d); else this.emit(k, d); } // ask the host to do something that touches other players
  serve(k, d) {
    const a = this.A.get(d.id); if (!a) return;
    if (k === 'shove') { for (const b of this.list) if (!b.dead && this.foes(a, b)) { const l = dist(b.p, d.p); if (l < 5.5) { this.imp(b, V((b.p.x - d.p.x) / (l || 1) * 13, 7.5, (b.p.z - d.p.z) / (l || 1) * 13), a); this.hurt(b, 30 * (1 - l / 8), a, 'shove'); } } this.emit('boom', { p: d.p, r: 4, c: 'mortar' }); }
    if (k === 'yank') { const b = this.A.get(d.to); if (b && !b.dead && !b.lock) { const x = a.p.x - b.p.x, y = a.p.y - b.p.y, z = a.p.z - b.p.z, l = hyp(x, y, z) || 1, s = Math.min(24, l * 1.7); this.imp(b, V(x / l * s, 5 + Math.max(0, y * 1.1), z / l * s), a); this.emit('beam', { id: a.id, to: b.id }); this.hurt(b, 6, a, 'yank'); } }
    if (k === 'emp') { for (const b of this.list) if (!b.dead && this.foes(a, b) && dist(b.p, a.p) < 6) { const s = Math.min(b.sh, d.f * 70); if (s > 3) { this.hurt(b, s, a, 'emp'); } } this.emit('empfx', { p: cp(a.p), id: a.id }); }
    if (k === 'hit') { const b = this.A.get(d.to); if (b && !b.dead) this.hurt(b, Math.min(d.dmg, 200), a, d.w, d.hd); }
  }
  emp(a) { this.req('emp', { id: a.id, f: 1 - a.e * .6 }); }
  imp(b, v, by) { b.lastBy = { id: by.id, t: this.t }; if (b.local || b.bot) { b.v.x = v.x; b.v.y = v.y; b.v.z = v.z; b.g = false; b.dashT = 0; } else this.out.push({ k: 'imp', id: b.id, v }); }
  // ---------- weapons ----------
  weapons(a, G, edge, dt, fz) {
    const i = a.in, w = a.w[a.cur]; a.cd -= dt; a.mcd -= dt; a.swapT -= dt; a.bloom = Math.max(0, a.bloom - dt * (G.auto ? 5 : 3.2)); a.zoom += ((i.zoom && G.zoom > 1 && a.rel <= 0 ? 1 : 0) - a.zoom) * Math.min(1, dt * 16);
    if (a.rel > 0) { a.rel -= dt; if (a.rel <= 0) { const n = Math.min(G.mag - w.mag, w.res); w.mag += n; w.res -= n; } }
    if (fz || a.lock) return;
    if (edge('swap') && a.w.length > 1) { a.cur = 1 - a.cur; a.swapT = .38; a.rel = 0; a.bloom = 0; a.zoom = 0; this.emit('swap', { id: a.id }, false); return; }
    if (edge('reload') && a.rel <= 0 && w.mag < G.mag && w.res > 0) { a.rel = G.reload; this.emit('reload', { id: a.id, w: w.k }); }
    if (edge('gren') && a.gren > 0 && a.mcd <= 0) { a.gren--; a.mcd = .55; a.rel = 0; a.cloak = 0; const d = dirOf(a.yaw, a.pitch + .16), o = this.eye(a); this.launch(a, 'gren', V(o.x + d.x * .5, o.y + d.y * .5, o.z + d.z * .5), V(d.x * GREN.v + a.v.x * .6, d.y * GREN.v + 2.5 + Math.max(0, a.v.y * .4), d.z * GREN.v + a.v.z * .6)); return; }
    if (edge('melee') && a.mcd <= 0 && !G.melee) { a.mcd = MELEE.cd; a.rel = 0; a.cloak = 0; this.swing(a, MELEE.range + (a.g ? MELEE.lunge * .5 : MELEE.lunge * .35), MELEE.dmg, 'fist'); return; }
    if (!i.fire || a.cd > 0 || a.swapT > 0 || a.rel > 0 || (a.mcd > .3 && !G.melee)) return; if (!G.auto && !edge('fire') && a.semi) { return; }
    if (w.mag <= 0) { if (w.res > 0) { a.rel = G.reload; this.emit('reload', { id: a.id, w: w.k }); } else if (edge('fire')) { this.emit('dry', { id: a.id }, false); if (a.w[1 - a.cur] && a.w[1 - a.cur].mag + a.w[1 - a.cur].res > 0) { a.cur = 1 - a.cur; a.swapT = .38; } } return; }
    a.cd = 1 / G.rps; a.cloak = 0; w.mag--;
    if (G.melee) { this.swing(a, G.range, G.dmg, 'blade'); if (w.mag <= 0) { a.w.splice(a.cur, 1); a.cur = 0; } return; }
    const o = this.eye(a), d0 = dirOf(a.yaw, a.pitch);
    if (G.proj) { this.launch(a, 'rocket', V(o.x + d0.x * .7, o.y + d0.y * .7 - .1, o.z + d0.z * .7), V(d0.x * G.proj.v, d0.y * G.proj.v, d0.z * G.proj.v)); this.emit('fire', { id: a.id, w: w.k }); return; }
    const n = G.pel || 1, ends = [], acc = {}; const sp = (G.sp + a.bloom) * (a.cr > .5 ? .8 : 1) * (a.zoom > .5 ? .72 : 1) * (a.g ? 1 : 1.15) * D2R; a.bloom = Math.min(G.mx, a.bloom + G.bl);
    for (let q = 0; q < n; q++) { const r = Math.sqrt(R()) * sp, th = R() * 6.283, d = dirOf(a.yaw + Math.cos(th) * r / Math.max(.3, Math.cos(a.pitch)), a.pitch + Math.sin(th) * r), h = this.trace(a, o, d, 160); ends.push([rnd(o.x + d.x * h.t), rnd(o.y + d.y * h.t), rnd(o.z + d.z * h.t), h.b ? 1 : h.n ? 2 : 0]); if (h.b) { const f = clamp((h.t - G.fall[0]) / (G.fall[1] - G.fall[0]), 0, 1), dm = G.dmg * (1 + (G.fall[2] - 1) * f), x = acc[h.b.id] ||= { b: h.b, d: 0, h: 0 }; x.d += dm; if (h.head && G.head) x.h = 1; } }
    this.emit('fire', { id: a.id, w: w.k, e: ends }); for (const x of Object.values(acc)) this.hitReq(a, x.b, x.d, w.k, x.h);
  }
  hitReq(a, b, dmg, w, hd) { this.emit('hm', { id: a.id, hd }, false); this.req('hit', { id: a.id, to: b.id, dmg, w, hd }); }
  trace(a, o, d, max) { // first thing a bullet meets
    let t = max, n = null, b = null, head = false; const h = this.sp.ray(o, d, max); if (h) { t = h.t; n = h.n; }
    for (const v of this.dev) if (v.k === 'anvil' && v.arm <= 0) { const s = raySphere(o, d, v.p, v.r, t); if (s !== null) { t = s; n = V(0, 1, 0); if (a) this.emit('dome', { d: v.id, p: V(o.x + d.x * s, o.y + d.y * s, o.z + d.z * s) }); } }
    for (const c of this.list) if (!c.dead && (!a || this.foes(a, c))) { const q = rayBody(o, d, c.p, c.h, t); if (q) { t = q.t; b = c; head = q.head; n = null; } } return { t, n, b, head };
  }
  swing(a, range, dmg, w) {
    const o = this.eye(a), d = dirOf(a.yaw, a.pitch); let best = null, bs = 1e9; for (const b of this.list) if (!b.dead && this.foes(a, b)) { const q = V(b.p.x, b.p.y + b.h * .55, b.p.z), l = dist(V(a.p.x, a.p.y + a.h * .6, a.p.z), q); if (l > range) continue; const f = hyp(q.x - o.x, q.z - o.z) || 1, dot = ((q.x - o.x) * d.x + (q.z - o.z) * d.z) / f / Math.max(.2, hyp(d.x, d.z)); if (dot > (l < 1.6 ? .35 : .78) && l < bs && this.sp.clear(o, q)) { bs = l; best = b; } }
    this.emit('swing', { id: a.id, w }); if (best) { const L = { id: best.id, t: .34, dmg, w }; if (bs < 1.5) this.connect(a, L); else { a.lunge = L; a.dashT = 0; } }
  }
  connect(a, L) { const b = this.A.get(L.id); if (!b || b.dead) return; const f = V(Math.sin(b.yaw), 0, Math.cos(b.yaw)), dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, l = hyp(dx, dz) || 1, back = (dx * f.x + dz * f.z) / l > .55; this.hitReq(a, b, back ? 400 : L.dmg, back ? 'back' : L.w, 0); this.emit('thud', { id: a.id, to: b.id, w: L.w }); }
  // ---------- damage ----------
  hurt(b, dmg, a, w, head) {
    if (!this.host || b.dead || this.over) return; if (b.lock) { this.emit('ping', { id: b.id }); return; } if (b.spawnT > 0 && w !== 'fall') dmg *= .25;
    const G = GUNS[w]; b.hurtT = 0; let through = 0; const pre = b.sh;
    if (b.sh > 0) { const s = Math.min(b.sh, dmg); b.sh -= s; dmg -= s; if (b.sh <= 0) { b.sh = 0; this.emit('pop', { id: b.id }); if (G && G.head && !G.headUp) dmg = Math.min(dmg, 4); } else dmg = 0; if (G && G.headUp && head) dmg += 100; }
    else if (head && G && G.head) dmg *= 4; if (dmg > 0 && w !== 'emp') { b.hp -= dmg; }
    if (a && a.id !== b.id) { b.dmgBy[a.id] = this.t; b.lastBy = { id: a.id, t: this.t }; } this.emit('hurt', { id: b.id, by: a && a.id, s: pre > 0 ? 1 : 0 });
    if (b.hp <= 0) this.kill(b, a && a.id, w, head);
  }
  heal(a, dt) { if ((a.hurtT += dt) > BODY.shDelay && a.sh < BODY.sh) { if (!a.shUp) { a.shUp = 1; this.emit('shup', { id: a.id }); } a.sh = Math.min(BODY.sh, a.sh + BODY.shRate * dt); } else a.shUp = 0; if (a.hurtT > BODY.hpDelay && a.hp < BODY.hp) a.hp = Math.min(BODY.hp, a.hp + BODY.hpRate * dt); }
  kill(b, by, w, head) {
    if (b.dead || this.over) return; const a = by != null ? this.A.get(by) : null, self = !a || a.id === b.id; b.dead = true; b.d++; b.run = 0; b.wait = this.modeId === 'crown' ? 5 : 4; b.abOn = b.lock = false; b.cloak = 0;
    for (const [id, t] of Object.entries(b.dmgBy)) { const q = this.A.get(id); if (q && q !== a && this.t - t < 8 && this.foes(q, b)) { q.as++; this.emit('assist', { id }); } }
    const med = []; if (!self) { a.k++; a.run++; a.multi++; a.multiT = 4.5; if (!this.firstBlood) { this.firstBlood = true; med.push('First Down'); } if (a.multi === 2) med.push('Double'); else if (a.multi === 3) med.push('Triple'); else if (a.multi === 4) med.push('Unreasonable'); else if (a.multi > 4) med.push('Someone Stop Them'); if (a.run === 5) med.push('On a Tear'); if (a.run === 10) med.push('Weather Event'); if (w === 'back') med.push('From Behind'); if (head) med.push('Headshot'); if (w === 'fall') med.push('Long Way Down'); if (a.dead) med.push('Last Laugh'); if (w === 'gren') med.push('Special Delivery'); if (w === 'mine') med.push('Watch Your Step');
      if (a.lastDev && this.t - a.lastDev.t < 4 && a.lastDev.by !== a.id) { const o = this.A.get(a.lastDev.by); med.push(o && this.foes(a, o) ? 'Thanks For That' : 'Team Player'); } if (!a.g && !a.dead) med.push('Midair'); if (b.lastDev && b.lastDev.k === 'tether' && b.lastDev.by === a.id && this.t - b.lastDev.t < 4) med.push('Come Here'); if (this.modeId !== 'crown') this.mode.teams ? this.score[a.team]++ : 0; }
    else if (w !== 'fall' && this.mode.teams && this.modeId !== 'crown') this.score[b.team] = Math.max(0, this.score[b.team] - 1);
    this.emit('kill', { id: b.id, by: self ? null : a.id, w, hd: head ? 1 : 0, m: med, p: cp(b.p), v: cp(b.v), st: self ? null : [Math.ceil(a.sh), Math.ceil(a.hp)] }); const cur = b.w[b.cur]; if (cur && !START.includes(cur.k) && cur.mag + cur.res > 0 && w !== 'fall') this.drop(cur, b.p);
  }
  drop(w, p) { const W = GUNS[w.k]; if (w.mag + w.res < 3 && W.mag > 4) w = { k: w.k, mag: Math.ceil(W.mag / 2), res: Math.ceil(W.res / 4) }; const it = { i: 'd' + this.nid++, k: w.k, x: p.x, y: Math.max(p.y, this.sp.floor(p.x, p.y + .5, p.z)), z: p.z, on: true, wait: 0, drop: { mag: w.mag, res: w.res }, life: 18 }; if (it.y < -5) return; this.items.push(it); this.emit('drop', { it }); }
  // ---------- thrown things ----------
  launch(a, k, p, v, o = {}) { const q = { k, p: cp(p), v: cp(v), by: a.id, team: a.team, id: a.id + '_' + this.nid++, ...o }; this.emit('proj', { q }); this.addProj(q); }
  addProj(q) { this.proj.push({ ...q, p: cp(q.p), v: cp(q.v), t: 0, b: 0, fuse: 0 }); }
  projectiles(dt) {
    for (const q of this.proj) {
      q.t += dt; const wells = this.dev.filter(d => d.k === 'tether' && d.arm <= 0); for (const d of wells) { const l = dist(d.p, q.p); if (l < 9 && l > .3) { const f = (q.k === 'rocket' ? 60 : 70) * dt / l; q.v.x += (d.p.x - q.p.x) * f; q.v.y += (d.p.y + .5 - q.p.y) * f; q.v.z += (d.p.z - q.p.z) * f; } } if (q.k !== 'rocket') q.v.y -= 17 * dt;
      const s = hyp(q.v.x, q.v.y, q.v.z), L = s * dt; if (L < 1e-5) { q.fuse += dt; if (q.k === 'gren' && q.fuse > GREN.fuse) this.burst(q); continue; } const d = V(q.v.x / s, q.v.y / s, q.v.z / s); let h = this.sp.ray(q.p, d, L + .1); let t = h ? h.t : L, n = h && h.n;
      if (q.k !== 'dev') for (const v of this.dev) if (v.k === 'anvil' && v.arm <= 0) { const x = raySphere(q.p, d, v.p, v.r, t + .05); if (x !== null) { t = x; const hx = V(q.p.x + d.x * x, q.p.y + d.y * x, q.p.z + d.z * x), sg = dist(q.p, v.p) > v.r ? 1 : -1; n = V((hx.x - v.p.x) / v.r * sg, (hx.y - v.p.y) / v.r * sg, (hx.z - v.p.z) / v.r * sg); this.emit('dome', { d: v.id, p: hx }, false); } }
      if (q.k === 'rocket') { let hit = null; for (const b of this.list) if (!b.dead && b.id !== q.by) { const x = rayBody(q.p, d, b.p, b.h, t); if (x) { t = x.t; hit = b; } } if (hit || n || q.t > 6) { q.p.x += d.x * (t - .05); q.p.y += d.y * (t - .05); q.p.z += d.z * (t - .05); this.burst(q); continue; } }
      if (n) { t = Math.max(0, t - .06); q.p.x += d.x * t; q.p.y += d.y * t; q.p.z += d.z * t; const vn = q.v.x * n.x + q.v.y * n.y + q.v.z * n.z;
        if (q.k === 'dev') { const flat = n.y > .6; if (flat || q.ch === 'mortar' || q.t > 3) { q.gone = 1; if (this.host) this.deploy(q, n); continue; } q.v.x = (q.v.x - n.x * vn * 1.3) * .35; q.v.y = (q.v.y - n.y * vn * 1.3) * .35; q.v.z = (q.v.z - n.z * vn * 1.3) * .35; continue; }
        const e = 1.42; q.v.x = (q.v.x - n.x * vn * e) * .72; q.v.y = (q.v.y - n.y * vn * e) * .72; q.v.z = (q.v.z - n.z * vn * e) * .72; if (!q.b++) this.emit('clink', { p: cp(q.p) }, false); if (hyp(q.v.x, q.v.y, q.v.z) < .9) q.v = V(); }
      else { q.p.x += q.v.x * dt; q.p.y += q.v.y * dt; q.p.z += q.v.z * dt; }
      if (q.b) q.fuse += dt; if (q.k === 'gren' && (q.fuse > GREN.fuse || q.t > 4)) this.burst(q); if (q.p.y < this.map.kill - 6) { q.gone = 1; if (q.k === 'dev' && this.host) { const a = this.A.get(q.by); if (a && (a.bot || a.local)) a.gone = Math.min(a.gone, 3); } }
    } this.proj = this.proj.filter(q => !q.gone);
  }
  burst(q) { q.gone = 1; const r = q.k === 'rocket' ? GUNS.rocket.proj.rad : GREN.rad, dm = q.k === 'rocket' ? GUNS.rocket.dmg : GREN.dmg; this.emit('boom', { p: cp(q.p), r, c: q.k }, false); if (this.host) this.blast(q.p, r, dm, this.A.get(q.by), q.k); }
  blast(p, r, dm, a, w) { if (!a) return; for (const b of this.list) if (!b.dead) { const c = V(b.p.x, b.p.y + b.h * .5, b.p.z), l = Math.max(0, dist(c, p) - .5); if (l > r) continue; if (b.id !== a.id && !this.foes(a, b)) continue; if (!this.sp.clear(V(p.x, p.y + .15, p.z), c) && !this.sp.clear(V(p.x, p.y + .3, p.z), V(c.x, b.p.y + b.h - .1, c.z))) continue; if (this.dev.some(v => v.k === 'anvil' && v.arm <= 0 && (dist(v.p, p) < v.r) !== (dist(v.p, c) < v.r))) continue; const f = 1 - (l / r) * .85; if (!b.lock) { const m = Math.max(.6, dist(c, p)); b.lastBy = { id: a.id, t: this.t }; const v = V(b.v.x + (c.x - p.x) / m * 11 * f, b.v.y * .3 + 5.5 * f + (c.y - p.y) / m * 5 * f, b.v.z + (c.z - p.z) / m * 11 * f); this.imp(b, v, a); } this.hurt(b, dm * f * (b.id === a.id ? .6 : 1), a, w); } for (const v of [...this.dev]) if (v.k === 'mortar' && v.arm <= 0 && w !== 'mine' && dist(v.p, p) < r) this.mine(v); }
  deploy(q, n) { const d = { id: this.nid++, k: q.ch, p: V(q.p.x + n.x * .05, q.p.y + n.y * .05, q.p.z + n.z * .05), n, yaw: q.yaw, by: q.by, team: q.team, t: ABIL[q.ch].life, arm: q.ch === 'mortar' ? .8 : .28, r: q.ch === 'anvil' ? 4.3 : 0 }; for (const o of this.dev.filter(o => o.by === d.by)) this.undeploy(o); this.addDev(d); this.emit('dev', { d }); }
  addDev(d) { this.dev.push({ ...d, p: cp(d.p), used: {} }); }
  undeploy(d) { this.dev = this.dev.filter(o => o !== d && o.id !== d.id); this.emit('undev', { d: d.id }); }
  devices(dt) { for (const d of [...this.dev]) { d.arm -= dt; d.t -= dt; if (!this.host) continue; if (d.t <= 0) { if (d.k === 'tether') this.emit('boom', { p: d.p, r: 2, c: 'tether' }); this.undeploy(d); continue; } if (d.k === 'mortar' && d.arm <= 0) { const o = this.A.get(d.by); for (const b of this.list) if (!b.dead && b.id !== d.by && (!o || this.foes(o, b)) && dist(V(b.p.x, b.p.y + .6, b.p.z), d.p) < 2.5) { this.mine(d); break; } } } if (this.ghost) { for (const g of this.ghost) { g.t -= dt; g.p.x += g.v.x * dt; g.p.z += g.v.z * dt; } this.ghost = this.ghost.filter(g => g.t > 0); } }
  mine(d) { this.undeploy(d); this.emit('boom', { p: d.p, r: 5, c: 'mine' }); this.blast(d.p, 5, 140, this.A.get(d.by), 'mine'); }
  // ---------- pickups, hill, clock ----------
  rules(dt) {
    for (const it of [...this.items]) {
      if (it.life !== undefined && (it.life -= dt) <= 0) { this.items.splice(this.items.indexOf(it), 1); this.emit('take', { i: it.i, gone: 1 }); continue; } if (!it.on) { if ((it.wait -= dt) <= 0) { it.on = true; this.emit('item', { i: it.i }); } continue; }
      this.reach(it);
    }
    if (this.over || this.warm > 0) return; this.left -= dt;
    if (this.mode.hill) { const h = this.map.hills[this.hill]; if ((this.hillT -= dt) <= 0) { this.hill = (this.hill + 1) % this.map.hills.length; this.hillT = 60; this.emit('hill', { h: this.hill }); } const on = [0, 0]; for (const a of this.list) if (!a.dead && hyp(a.p.x - h.x, a.p.z - h.z) < h.r && a.p.y > h.y - 1 && a.p.y < h.y + 3.4) on[a.team]++; const o = on[0] && on[1] ? 2 : on[0] ? 0 : on[1] ? 1 : -1; if (o !== this.hillOwner) { this.hillOwner = o; this.emit('own', { o }); } if (o === 0 || o === 1) this.score[o] += dt; }
    const tg = this.target || this.mode.target(this.list.length); let win = null; if (this.mode.teams) { if (this.score[0] >= tg) win = 0; else if (this.score[1] >= tg) win = 1; else if (this.left <= 0) win = Math.floor(this.score[0]) === Math.floor(this.score[1]) ? -1 : this.score[0] > this.score[1] ? 0 : 1; } else { const s = [...this.list].sort((a, b) => b.k - a.k)[0]; if (s && (s.k >= tg || this.left <= 0)) win = s.id; }
    if (win !== null) { this.over = { win, t: 0 }; this.emit('over', { win }); }
  }
  reach(it) { for (const a of this.list) { if (a.dead || !(a.local || (a.bot && this.host)) || Math.abs(a.p.y - it.y) > 1.6 || hyp(a.p.x - it.x, a.p.z - it.z) > 1.35) continue; if (this.grab(a, it)) break; } }
  off(it) { if (it.drop) { const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1); } else { it.on = false; it.wait = it.t; } }
  grab(a, it) { // returns true if used up
    const W = GUNS[it.k]; if (W) { const have = a.w.find(w => w.k === it.k), full = it.drop || { mag: W.mag, res: W.res }; if (have) { if (have.mag >= W.mag && have.res >= W.res) return false; have.res = Math.min(W.res, have.res + full.mag + full.res); if (!W.res) have.mag = Math.min(W.mag, have.mag + full.mag); } else { if (a.lock) return false; const worst = a.w.length < 2 ? a.w.length : a.w.findIndex(w => START.includes(w.k)); if (worst < 0) { if (!a.in.use && !a.bot) { if (a.local) a.offer = { k: it.k, t: this.t }; return false; } } const slot = worst < 0 ? a.cur : worst; a.w[slot] = { k: it.k, ...full }; if (slot !== a.cur) { a.cur = slot; } a.swapT = .35; a.rel = 0; } }
    else if (it.k === 'cell') { if (a.gone <= 0 && a.e > .85) return false; a.gone = 0; a.goneWas = false; a.e = 1; } else if (it.k === 'gren') { if (a.gren >= GREN.max) return false; a.gren = GREN.max; } else if (it.k === 'health') { if (a.hp >= BODY.hp && a.sh >= BODY.sh * .6) return false; a.hp = BODY.hp; a.hurtT = Math.max(a.hurtT, BODY.shDelay); }
    this.off(it); this.emit(this.host ? 'take' : 'grab', { i: it.i, id: a.id, k: it.k }); return true;
  }
  // ---------- network ----------
  // Something happened on another computer. from: the sender's id when we are the host.
  remote(e, from) {
    if (this.host) {
      if (e.id !== from && !(e.k === 'proj' && e.q && e.q.by === from)) return; const a = this.A.get(from); if (!a) return;
      if (e.k === 'shove' || e.k === 'yank' || e.k === 'emp' || e.k === 'hit') { if (!a.dead || e.k === 'hit') this.serve(e.k, e); return; } if (e.k === 'fell') { this.kill(a, a.lastBy && this.t - a.lastBy.t < 6 ? a.lastBy.id : null, 'fall'); return; }
      if (e.k === 'grab') { const it = this.items.find(q => q.i === e.i); if (it && it.on) { if (it.k === 'health') { a.hp = BODY.hp; a.hurtT = BODY.shDelay; } this.off(it); this.emit('take', { i: e.i, id: from, k: e.k2 || it.k }); } return; }
      if (!['fire', 'jump', 'land', 'swing', 'reload', 'proj', 'ab', 'decoy', 'beam', 'use', 'thud', 'dome'].includes(e.k)) return; if (e.k === 'proj') this.addProj(e.q); if (e.k === 'use') a.lastDev = { k: e.dk, id: e.d, by: (this.dev.find(d => d.id === e.d) || {}).by, t: this.t }; if (e.k === 'decoy') this.ghost = [...(this.ghost || []), { p: cp(e.p), v: cp(e.v), t: 4, by: a.id, team: a.team }];
      this.ev.push(e); this.out.push({ ...e, $f: from }); return;
    }
    const a = e.id != null ? this.A.get(e.id) : null; switch (e.k) {
      case 'spawn': if (a) { a.char = e.c; this.spawn(a, { x: e.s[0], y: e.s[1], z: e.s[2], yaw: e.s[3] }); a.net = null; a.nyaw = e.s[3]; a.npitch = 0; } break; case 'kill': { if (!a) break; a.dead = true; a.d++; a.wait = this.modeId === 'crown' ? 5 : 4; a.lock = a.abOn = false; const b = this.A.get(e.by); if (b) b.k++; break; }
      case 'proj': this.addProj(e.q); break; case 'dev': this.addDev(e.d); break; case 'undev': this.dev = this.dev.filter(d => d.id !== e.d); break; case 'item': { const it = this.items.find(q => q.i === e.i); if (it) it.on = true; break; } case 'take': { const it = this.items.find(q => q.i === e.i); if (it) this.off(it); break; } case 'drop': this.items.push({ ...e.it }); break;
      case 'imp': if (a && a.local && !a.dead) { a.v = cp(e.v); a.g = false; a.dashT = 0; } return; case 'hill': this.hill = e.h; this.hillT = 60; break; case 'own': this.hillOwner = e.o; break; case 'over': this.over = { win: e.win, t: 0 }; break; case 'gone': this.remove(e.id); return; case 'plus': this.add(e.a); return;
    } this.ev.push(e);
  }
  full() { return { items: this.items.map(q => ({ ...q })), dev: this.dev.map(d => ({ ...d, used: undefined })), hill: this.hill, hillT: this.hillT, own: this.hillOwner, warm: this.warm, left: this.left, score: this.score, fb: this.firstBlood, who: this.list.map(a => ({ id: a.id, name: a.name, char: a.char, team: a.team, bot: a.bot, level: a.level, k: a.k, d: a.d, as: a.as, dead: a.dead })), s: this.snap() }; }
  adopt(f) { this.items = f.items; for (const d of f.dev) this.addDev(d); this.hill = f.hill; this.hillT = f.hillT; this.hillOwner = f.own; this.warm = f.warm; this.left = f.left; this.score = f.score; for (const w of f.who) { const a = this.add({ ...w, local: w.id === this.me }); a.k = w.k; a.d = w.d; a.as = w.as; if (!w.dead) { const m = f.s.a.find(q => q[0] === w.id); this.spawn(a, { x: m[1], y: m[2], z: m[3], yaw: m[7] }); } } this.sync(f.s); }
  sync(s) { this.left = s.l; this.score = s.s; if (Math.abs(this.warm - s.w) > .3) this.warm = s.w; for (const m of s.a) { const a = this.A.get(m[0]); if (a) this.unpack(a, m, true); } }
  snap() { return { t: rnd(this.t), l: Math.round(this.left), s: this.score.map(rnd), w: this.warm > 0 ? rnd(this.warm) : 0, a: this.list.map(a => this.pack(a)) }; }
  pack(a) { return [a.id, rnd(a.p.x), rnd(a.p.y), rnd(a.p.z), rnd(a.v.x), rnd(a.v.y), rnd(a.v.z), rnd(wrap(a.yaw)), rnd(a.pitch), (a.dead ? 1 : 0) | (a.g ? 2 : 0) | (a.lock ? 4 : 0) | (a.abOn ? 8 : 0) | (a.cloak > 0 ? 16 : 0) | (a.zoom > .5 ? 32 : 0), a.w[a.cur] ? a.w[a.cur].k : 'rifle', rnd(a.cr), Math.ceil(a.hp), Math.ceil(a.sh), a.k, a.d, a.as]; }
  unpack(a, m, hostSays) { // position from the owner, health and score from the host
    if (!a.local) { a.net = { x: m[1], y: m[2], z: m[3], t: 0 }; if (dist(a.p, a.net) > 6 || a.dead) { a.p = V(m[1], m[2], m[3]); } a.v = V(m[4], m[5], m[6]); a.nyaw = m[7]; a.npitch = m[8]; const f = m[9]; if (hostSays && !a.dead && (f & 1)) a.dead = true; a.g = !!(f & 2); a.lock = !!(f & 4); a.abOn = !!(f & 8); a.cloak = f & 16 ? 1 : 0; a.zoom = f & 32 ? 1 : 0; if (!a.w[0] || a.w[a.cur].k !== m[10]) { a.w = [{ k: m[10], mag: 1, res: 1 }]; a.cur = 0; } a.cr = m[11]; a.h = MOVE.h - a.cr * (MOVE.h - MOVE.hc); }
    if (hostSays) { a.hp = m[12]; a.sh = m[13]; a.k = m[14]; a.d = m[15]; a.as = m[16]; }
  }
  glide(dt) { for (const a of this.list) if (a.net && !a.local && !a.dead) { a.net.t += dt; const k = Math.min(a.net.t, .25), x = a.net.x + a.v.x * k, y = a.net.y + (a.g ? 0 : a.v.y * k - 7 * k * k), z = a.net.z + a.v.z * k, f = 1 - Math.exp(-dt * 16); a.p.x += (x - a.p.x) * f; a.p.y += (y - a.p.y) * f; a.p.z += (z - a.p.z) * f; a.yaw += wrap(a.nyaw - a.yaw) * f; a.pitch += (a.npitch - a.pitch) * f; } }
}
