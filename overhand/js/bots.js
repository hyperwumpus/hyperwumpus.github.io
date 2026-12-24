// Bot brains. They see, aim, get surprised and use abilities through the same buttons a player has.
import { GUNS, BOTS, ABIL, START } from './data.js';
import { clamp, hyp, wrap, dirOf } from './physics.js';
const R = Math.random, dist = (a, b) => hyp(a.x - b.x, a.y - b.y, a.z - b.z);
const WANT = { rocket: 9, blade: 5, sniper: 6, shotgun: 4, marksman: 5 }, IDEAL = { rifle: 13, pistol: 17, marksman: 26, shotgun: 3.5, sniper: 34, rocket: 13, blade: 1 };

export function think(M, a, dt) {
  const S = BOTS[a.level] || BOTS.regular, i = a.in; const b = a.ai ||= { path: null, pi: 0, re: 0, look: a.yaw, lp: 0, vy: 0, vp: 0, foe: null, seen: 0, lost: 9, last: null, strafe: 1, st: 0, hop: 0, err: [0, 0], et: 0, goal: null, gt: 0, tr: 0, stuck: 0, lx: a.p.x, lz: a.p.z, think: R() * .2, burst: 0, use: 1 + R() * 2, nade: 2 + R() * 3 };
  i.fire = i.jump = i.gren = i.melee = i.toss = i.reload = i.swap = 0; if (!ABIL[a.char].hold) i.ability = 0; i.zoom = 0; i.crouch = 0;
  const eye = M.eye(a); b.use -= dt; b.nade -= dt; b.st -= dt; b.et -= dt; b.gt -= dt; b.hop -= dt; b.sw = (b.sw || 0) - dt;
  // ---- perception, a few times a second
  if ((b.think -= dt) <= 0) {
    b.think = .11 + R() * .06; let best = null, bs = 1e9; const f = dirOf(a.yaw, a.pitch);
    for (const o of M.list) { if (o.dead || !M.foes(a, o)) continue; const c = { x: o.p.x, y: o.p.y + o.h * .7, z: o.p.z }, d = dist(eye, c), hid = (o.cloak > 0 || o.veil) && d > 3.2; if (hid || (a.veil && d > 6)) continue; const dot = ((c.x - eye.x) * f.x + (c.y - eye.y) * f.y + (c.z - eye.z) * f.z) / d; if (d > 62 || (dot < .25 && d > 7 && b.foe !== o.id && a.hurtT > .5)) continue; if (!M.sp.clear(eye, c)) continue; if (blockedByDome(M, eye, c) && d > 6) continue; const sc = d * (o.sh < 25 ? .65 : 1) * (b.foe === o.id ? .7 : 1) * (o.lock ? 2.5 : 1); if (sc < bs) { bs = sc; best = o; } }
    for (const g of M.ghost || []) if (g.team !== a.team || !M.mode.teams) { const d = dist(eye, g.p); if (g.by !== a.id && d < 30 && d < bs * .8 && a.level !== 'veteran' && M.sp.clear(eye, { x: g.p.x, y: g.p.y + 1, z: g.p.z })) { b.fake = g; } }
    if (best) { if (b.foe !== best.id) { b.foe = best.id; b.seen = 0; } b.last = { ...best.p, t: M.t }; b.vis = true; } else b.vis = false;
    if (a.hurtT < .3 && !b.vis && a.lastBy) { const o = M.A.get(a.lastBy.id); if (o && !o.dead) { b.last = { ...o.p, t: M.t }; b.turnTo = { ...o.p }; } }
  }
  if (b.fake && b.fake.t <= 0) b.fake = null;
  const foe = b.vis ? M.A.get(b.foe) : null; if (foe && !foe.dead) { b.seen += dt; b.lost = 0; } else { b.lost += dt; b.seen = Math.max(0, b.seen - dt); } const w = a.w[a.cur], G = GUNS[w.k], d = foe ? dist(a.p, foe.p) : 99, weak = a.sh < 18;
  // ---- weapon choice
  if (b.sw <= 0 && a.w[1]) { const o = a.w[1 - a.cur], val = q => (q.mag + q.res <= 0 ? -99 : 0) - Math.abs(IDEAL[q.k] - (foe ? d : 18)) * (q.k === 'shotgun' || q.k === 'blade' ? 1.6 : .6) + (WANT[q.k] || 0) + (q.k === 'pistol' ? (foe && foe.sh < 10 ? 6 : -4) : 0) - (q.mag <= 0 ? 6 : 0); if (val(o) > val(w) + 3) { i.swap = 1; b.sw = 1.4; } }
  if (!foe && w.mag < G.mag * .45 && w.res > 0 && a.rel <= 0 && !i.swap) i.reload = 1;
  // ---- where to go
  if (b.gt <= 0 || (b.goal && dist(a.p, b.goal) < 1.5) || (!b.path && b.re <= 0)) { b.goal = pickGoal(M, a, b, foe, weak); b.gt = 3.5 + R() * 3; b.path = null; b.re = 0; }
  b.re -= dt; if (!b.path && b.re <= 0 && b.goal) { b.re = .5 + R() * .4; b.path = M.nav.path(a.p, b.goal, n => { let c = 0; for (const v of M.dev) if (v.k === 'mortar' && v.team === a.team === false && dist(v.p, n) < 3 && a.level === 'veteran') c += 8; return c; }); b.pi = 1; }
  let gx = 0, gz = 0, jump = 0; if (b.path && b.pi < b.path.length) { let n = b.path[b.pi]; if (hyp(n.x - a.p.x, n.z - a.p.z) < .85 && Math.abs(n.y - a.p.y) < 1.5) { b.pi++; n = b.path[b.pi] || n; } gx = n.x - a.p.x; gz = n.z - a.p.z; const l = hyp(gx, gz) || 1; gx /= l; gz /= l; if (n.y > a.p.y + .62 && l < 2.4) jump = 1; const prv = b.path[b.pi - 1]; if (prv && hyp(n.x - prv.x, n.z - prv.z) > 2.4 && a.g && M.sp.floor(a.p.x + gx * .9, a.p.y + .5, a.p.z + gz * .9) < a.p.y - 1) jump = 1; } else if (b.path) { b.path = null; b.gt = 0; }
  if (hyp(a.p.x - b.lx, a.p.z - b.lz) > .5) { b.lx = a.p.x; b.lz = a.p.z; b.stuck = 0; } else if ((b.stuck += dt) > .7) { jump = 1; b.stuck = 0; b.path = null; b.re = 0; if (R() < .4) b.gt = 0; b.strafe *= -1; }
  // ---- fighting footwork
  if (foe && !weak && !(b.goal && b.goal.must)) { const ideal = IDEAL[w.k], tx = (foe.p.x - a.p.x) / (d || 1), tz = (foe.p.z - a.p.z) / (d || 1); if (b.st <= 0) { b.strafe = R() < .5 ? -1 : 1; b.st = .45 + R() * .9; if (R() < .16 && a.g && d > 4) jump = 1; } const fw = clamp((d - ideal) / 6, -1, 1); if (Math.abs(foe.p.y - a.p.y) < 2 || w.k !== 'blade') { let sx = tx * fw + tz * b.strafe * .9, sz = tz * fw - tx * b.strafe * .9; const l = hyp(sx, sz) || 1; sx /= l; sz /= l; if (M.sp.floor(a.p.x + sx * 1.3, a.p.y + .6, a.p.z + sz * 1.3) > a.p.y - 1.8) { gx = sx; gz = sz; } else b.strafe *= -1; } }
  const s = Math.sin(a.yaw), c = Math.cos(a.yaw); i.mz = gx * s + gz * c; i.mx = -gx * c + gz * s; if (jump) i.jump = a.prev.jump ? 0 : 1;
  // ---- looking and shooting
  let tx, ty, tz; if (foe) { if (b.et <= 0) { const e = S.err * (1 + clamp(1.2 - b.seen, 0, 1.2)) * Math.PI / 180, th = R() * 6.28, r = Math.sqrt(R()) * e; if (R() < .3) b.headEye = R() < (a.level === 'veteran' ? .75 : a.level === 'regular' ? .3 : .08); b.err = [Math.cos(th) * r, Math.sin(th) * r * .7]; b.et = .16 + R() * .22; } const lead = G.proj ? d / G.proj.v * S.lead : 0, headY = foe.sh <= 0 && G.head && b.headEye ? foe.h - .17 : G.proj ? .15 : foe.h * .62; tx = foe.p.x + foe.v.x * lead; ty = foe.p.y + headY; tz = foe.p.z + foe.v.z * lead; }
  else if (b.fake && b.lost > .2) { tx = b.fake.p.x; ty = b.fake.p.y + 1.2; tz = b.fake.p.z; } else if (b.turnTo && b.lost < 2.5 && a.hurtT < 1.2) { tx = b.turnTo.x; ty = b.turnTo.y + 1.3; tz = b.turnTo.z; } else if (b.last && b.lost < 2) { tx = b.last.x; ty = b.last.y + 1.3; tz = b.last.z; }
  let wy, wp; if (tx !== undefined) { const ex = tx - eye.x, ey = ty - eye.y, ez = tz - eye.z; wy = Math.atan2(ex, ez); wp = Math.atan2(ey, hyp(ex, ez)); if (foe) { wy += b.err[0]; wp += b.err[1]; } } else { wy = hyp(gx, gz) > .1 ? Math.atan2(gx, gz) + Math.sin(M.t * .9 + a.p.x) * .35 : a.yaw; wp = 0; const q = b.path && b.path[Math.min(b.pi + 3, b.path.length - 1)]; if (q) wp = clamp((q.y - a.p.y) * .12, -.35, .4); }
  const tn = S.turn * (foe ? 1 : .8), dy = wrap(wy - a.yaw), dp = wp - a.pitch; i.yaw = a.yaw + clamp(dy * Math.min(1, dt * tn * 1.6), -tn * dt * 1.3, tn * dt * 1.3); i.pitch = a.pitch + clamp(dp * Math.min(1, dt * tn * 1.6), -tn * dt, tn * dt);
  const off = hyp(dy * Math.cos(a.pitch), dp), tight = Math.max(.055, .5 / Math.max(3, d));
  if (foe && b.seen > S.react) {
    if (G.melee) { if (d < G.range && off < .4) i.fire = 1; } else if (d < 2.7 && off < .6 && R() < dt * 9) i.melee = 1; else if (off < tight * (w.k === 'shotgun' ? 1.8 : 1) && !(w.k === 'rocket' && d < 4) && !(w.k === 'shotgun' && d > 13)) { b.burst -= dt; if (G.auto) { if (b.burst < -.35 - R() * .3) b.burst = d > 18 ? .35 : .9; i.fire = b.burst > 0 || d < 9 ? 1 : 0; } else i.fire = a.bloom < (d > 20 ? .5 : 1.3) && !a.prev.fire ? 1 : 0; }
    if (G.zoom >= 3 && d > 16) i.zoom = 1; if (b.nade <= 0 && a.gren > 0 && d > 7 && d < 21 && R() < S.gren) { i.gren = 1; i.pitch += clamp(d * .011, .02, .3); b.nade = 6 + R() * 7; } else if (b.nade <= 0) b.nade = 2;
  } else if (b.last && b.lost > .4 && b.lost < 1.6 && b.nade <= 0 && a.gren > 1 && dist(a.p, b.last) < 18 && dist(a.p, b.last) > 6 && R() < S.gren * .6) { i.gren = 1; i.pitch = a.pitch + .15; b.nade = 8 + R() * 6; }
  powers(M, a, b, S, foe, d, weak, dt);
}
function blockedByDome(M, o, t) { for (const v of M.dev) if (v.k === 'anvil' && v.arm <= 0 && (dist(o, v.p) < v.r) !== (dist(t, v.p) < v.r)) return true; return false; }
function pickGoal(M, a, b, foe, weak) {
  const opt = []; for (const it of M.items) { if (!it.on && it.wait > 6) continue; const d = dist(a.p, it); let v = 0; if (WANT[it.k]) { if (a.w.some(w => w.k === it.k && w.mag + w.res > 2)) continue; v = WANT[it.k] * 3.4 * (a.w.some(w => WANT[w.k]) ? .35 : 1); } else if (it.k === 'cell') v = a.gone > 6 ? 24 : 0; else if (it.k === 'gren') v = a.gren < 1 ? 14 : 0; else if (it.k === 'health') v = a.hp < 30 ? 26 : 0; if (v) opt.push([v - d * .55 + R() * 6, it]); }
  if (M.mode.hill) { const h = M.map.hills[M.hill], r = h.r * .6, an = R() * 6.28; opt.push([weak ? 14 : 30 + R() * 6, { x: h.x + Math.cos(an) * r, y: h.y, z: h.z + Math.sin(an) * r, must: dist(a.p, h) > h.r }]); }
  if (weak && (foe || b.lost < 3)) { const from = foe ? foe.p : b.last || a.p; let best = null, bs = -1e9; for (let k = 0; k < 14; k++) { const n = M.nav.nodes[R() * M.nav.nodes.length | 0]; if (!M.nav.main.has(n.i)) continue; const d = dist(n, a.p); if (d > 20 || d < 4) continue; const hid = !M.sp.clear({ x: n.x, y: n.y + 1.5, z: n.z }, { x: from.x, y: from.y + 1.6, z: from.z }); const sc = (hid ? 20 : 0) - d + dist(n, from) * .4; if (sc > bs) { bs = sc; best = n; } } if (best) return { x: best.x, y: best.y, z: best.z, must: true }; }
  if (b.last && b.lost < 7) opt.push([24 - b.lost * 1.5, b.last]); if (M.mode.teams) { const mates = M.list.filter(o => !o.dead && o !== a && o.team === a.team); if (mates.length) { const m = mates[R() * mates.length | 0]; opt.push([8 + R() * 6, m.p]); } }
  const foes = M.list.filter(o => !o.dead && M.foes(a, o)); if (foes.length) { const f = foes[R() * foes.length | 0]; opt.push([12 + R() * 8, { x: f.p.x + (R() - .5) * 12, y: f.p.y, z: f.p.z + (R() - .5) * 12 }]); }
  opt.sort((x, y) => y[0] - x[0]); const g = opt[0] ? opt[0][1] : M.map.spawns[0]; return { x: g.x, y: g.y, z: g.z, must: g.must };
}
function powers(M, a, b, S, foe, d, weak, dt) { // when to keep it, when to throw it
  const i = a.in, k = a.char; if (a.gone > 0) { i.ability = 0; return; } const smart = R() < S.ab, near = M.list.filter(o => !o.dead && M.foes(a, o) && dist(o.p, a.p) < 7).length, mates = M.list.filter(o => !o.dead && o !== a && !M.foes(a, o) && dist(o.p, a.p) < 7).length;
  if (k === 'anvil') { if (b.lockT > 0) { b.lockT -= dt; i.ability = 1; return; } i.ability = 0; if (b.use <= 0 && a.e > .8 && foe) { b.use = 1; if (smart && a.sh < 34 && near) { b.lockT = 1.4 + R() * 1.4; b.use = 6; } else if (smart && (mates > 0 || M.mode.hill) && d > 8 && a.sh < 62) { i.toss = 1; i.pitch = -.5; a.pitch = -.5; b.use = 9; } } return; }
  if (k === 'gale') { if (b.flyT > 0) { b.flyT -= dt; i.ability = 1; return; } i.ability = 0; if (b.use <= 0 && a.e > .7) { b.use = .8; const up = b.goal && b.goal.y > a.p.y + 2.2 && dist(a.p, b.goal) < 14; if (smart && up && R() < .3) { i.toss = 1; a.pitch = i.pitch = -.35; b.use = 10; } else if (smart && (up || (foe && d < 24 && R() < .4))) { b.flyT = .7 + R() * .8; b.use = 5; } } return; }
  if (b.use > 0 || a.e < 1) return; b.use = .5;
  if (k === 'dart') { if (smart && foe && (weak || d > 16 || a.w[a.cur].k === 'shotgun' || a.w[a.cur].k === 'blade')) { i.ability = 1; b.use = 4; } else if (smart && !foe && b.path && b.path.length - b.pi > 12) { if (R() < .1) { i.toss = 1; a.pitch = i.pitch = -.5; b.use = 12; } else if (R() < .4) i.ability = 1; } }
  else if (k === 'hush') { if (smart && foe && weak) { if (mates && R() < .4) { i.toss = 1; a.pitch = i.pitch = -.7; } else i.ability = 1; b.use = 8; } else if (smart && !foe && b.lost < 5 && b.lost > 1) { i.ability = 1; b.use = 8; } }
  else if (k === 'mortar') { if (smart && near && d < 5) { i.ability = 1; b.use = 5; } else if (smart && !foe && R() < .14 && b.last) { i.toss = 1; a.pitch = i.pitch = -.6; b.use = 14; } }
  else if (k === 'tether') { if (smart && foe && d > 6 && d < 22 && Math.abs(wrap(Math.atan2(foe.p.x - a.p.x, foe.p.z - a.p.z) - a.yaw)) < .2) { const pack = M.list.filter(o => !o.dead && M.foes(a, o) && dist(o.p, foe.p) < 7).length; if (pack > 1 && d < 17) { i.toss = 1; i.pitch += .02 * d; b.use = 8; } else { i.ability = 1; b.use = 5; } } }
}
