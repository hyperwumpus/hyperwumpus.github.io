// SNAPTHREAD: rules, controls, enemies, boss and HUD.
import { THREE, V, rand, clamp, lerp, damp, touch, canvas, scene, camera, time, glow, Ribbon, spark, shock, flash, fx, grade, draw, watchSpeed, sound, muted } from './engine.js';
import * as W from './world.js';
import { Hero, foe as foeModel, shieldModel, bossModel } from './actors.js';
const { heightAt, solids, area } = W;
const $ = id => document.getElementById(id);
const RANGE = 18, RED = 0xff0d2c, FIRE = 0xff8a2a, TEAL = 0x5fe8dc;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- saved progress
let save = { cp: null, best: 0, bestWave: 0, done: false, shake: !calm };
try { Object.assign(save, JSON.parse(localStorage.getItem('snapthread') || '{}')); } catch {}
const store = () => { try { localStorage.setItem('snapthread', JSON.stringify(save)); } catch {} };

// ---- state
const G = { mode: 'title', kind: 'story', t: 0, slow: 0, stop: 0, shake: 0, score: 0, mult: 1, multT: 0, uses: [], used: new Set(), ult: 0, deaths: 0, clock: 0, boons: new Set(), cine: null, wave: 0, hint: '' };
const world = W.buildWorld(), hero = new Hero();
const P = { pos: V(0, 0, 3), vel: V(), hp: 6, max: 6, st: 'idle', stT: 0, combo: 0, comboT: 0, face: Math.PI, inv: 0, dashCd: 0, zip: null, queue: 0, throwT: 9, r: 0.4, speed: 0 };
let foes = [], props = [], shots = [], links = [], lines = [], drops = [], timers = [], ghosts = [], held = null, heldT = 0, hover = null, boss = null;
const blockers = [];
const after = (t, f) => timers.push({ t, f });
const threadMat = (p = 2.6) => glow(RED, p * 0.62);
const heldRib = new Ribbon(24, threadMat());

// ---- props
function prop(type, x, z, o = {}) {
  const g = { post: W.postModel, braz: W.brazierModel, pot: W.potModel, crate: W.crateModel, plate: W.plateModel, shield: shieldModel }[type]();
  const y = o.y ?? heightAt(x, z) ?? 0, e = { k: 'prop', type, g, pos: V(x, y, z), home: V(x, y, z), vel: V(), alive: true, st: 'idle', fire: false, r: { post: 0.45, braz: 0.65, pot: 0.5, crate: 0.62, plate: 0.6, shield: 0.6 }[type], h: { post: 2.5, braz: 1.6, pot: 0.7, crate: 0.6, plate: 0.35, shield: 0.8 }[type], mass: ['pot', 'crate', 'shield'].includes(type) ? 'light' : 'fixed', ...o };
  g.position.copy(e.pos); scene.add(g); props.push(e);
  if (e.fire) light(e, true);
  if (e.mass === 'fixed' && type !== 'plate') { e.solid = { x, z, r: e.r }; solids.push(e.solid); }
  if (e.locked && g.userData.ring) g.userData.ring.material.color.setRGB(0.12, 0.05, 0.08);
  return e;
}
function unlock(e) { if (!e.locked) return; e.locked = false; e.g.userData.ring.material.color.set(RED).multiplyScalar(1.5); spark(aim(e), RED, { n: 20 }); }
function light(e, quiet) { e.fire = true; e.g.userData.flame.visible = true; if (!quiet) { sound.play('fire'); spark(aim(e), FIRE, { n: 36, sp: 5, up: 3 }); shock(e.pos, 3, FIRE); flash(e.pos, FIRE, 50); } }
const aim = e => V(e.pos.x, e.pos.y + (e.h || 1), e.pos.z);

function barrier(id, z, w, y) { const g = W.barrierModel(w); g.position.set(0, y, z); scene.add(g); const b = { id, g, on: true, x0: -w - 0.6, x1: w + 0.6, z0: z - 0.35, z1: z + 0.35, a: 1 }; blockers.push(b); return b; }
function openGate(id) { const b = blockers.find(q => q.id === id); if (b && b.on) { b.on = false; sound.play('gate'); G.shake = Math.max(G.shake, 0.25); for (let i = 0; i < 30; i++) spark(V(rand(b.x0, b.x1), b.g.position.y + rand(3), b.g.position.z), TEAL, { sp: 2, g: 2, l: 1 }); } }

const POSTS = [[0, -16.2], [-5, -24], [5.4, -21], [18, -43], [-7, -68], [7, -71], [0, -78], [-7, -90, 1], [6, -100, 1], [0, -108], [-6.2, -115.5], [6.2, -115.5], [-5, -124], [5, -124], [-7, -146], [7, -146], [-6.5, -155], [6.5, -155],
  [-9, -178.5], [9, -178.5], [-9, -189], [9, -189], [161, -65], [179, -65], [161, -54], [179, -54], [170, -70]];
const POTS = { a3: [[-4, -64], [5, -76], [3, -63]], a5: [[-8, -121], [8, -112]], a6: [[-3.5, -152], [4, -143], [0, -157]], a7: [[-5, -176], [5, -192]], e0: [[165, -53], [176, -58], [168, -68]] };
for (const [x, z, l] of POSTS) prop('post', x, z, { locked: !!l });
const fires = [prop('braz', -8, -40, { fire: true }), prop('braz', 5, -46), prop('braz', 18.9, -44.2)];
props.find(p => p.type === 'post' && p.pos.x === 18).alive = false; // the far brazier's islet needs no post
{ const p = props.find(q => !q.alive); scene.remove(p.g); solids.splice(solids.indexOf(p.solid), 1); }
prop('braz', -9, -148, { fire: true }); prop('braz', 170, -49, { fire: true });
const crate = prop('crate', -16.5, -118), plate = prop('plate', 16.5, -118);
crate.locked = true; plate.locked = true;
barrier('g1', -31.6, 2.6, 0); barrier('g2', -49.8, 2.4, 0); barrier('g3', -160.6, 3, 5); barrier('g5', -58.7, 2.8, 3).on = true;
function pots(id) { props = props.filter(p => { if (p.type === 'pot' && p.zone === id) { scene.remove(p.g); p.alive = false; return false; } return true; }); for (const [x, z] of POTS[id] || []) prop('pot', x, z, { zone: id }); }
Object.keys(POTS).forEach(pots);
const shrines = {};
const SPOTS = { a0: [0, 3], a1: [0, -15.4], a2: [0, -36.6], a3: [0, -60], a5: [0, -109.6], a6: [0, -139], a7: [0, -171.5] };
for (const id of ['a1', 'a2', 'a3', 'a5', 'a6', 'a7']) { const g = W.shrineModel(), [x, z] = SPOTS[id]; const sx = x + (id === 'a2' ? -3.2 : 3); g.position.set(sx, heightAt(sx, z) ?? 0, z); scene.add(g); shrines[id] = g; solids.push({ x: sx, z, r: 0.8 }); }

// ---- movement helpers
const blocked = (x, z) => blockers.some(b => b.on && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
const stand = (x, z, y) => { const h = heightAt(x, z); return h !== null && !blocked(x, z) && Math.abs(h - y) < 1.1; };
function walk(e, dx, dz) {
  const p = e.pos; let hit = false; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3)); dx /= n; dz /= n;
  for (let i = 0; i < n; i++) {
    if (stand(p.x + dx, p.z, p.y)) p.x += dx; else hit = true;
    if (stand(p.x, p.z + dz, p.y)) p.z += dz; else hit = true;
    for (const s of solids) { const ax = p.x - s.x, az = p.z - s.z, d = Math.hypot(ax, az), m = s.r + e.r; if (d < m && d > 1e-4) { if (!(e.slipT > G.t)) e.slip = ax * dz - az * dx >= 0 ? -1 : 1; e.slipT = G.t + 0.4; const slip = Math.hypot(dx, dz) * 0.9 * e.slip, nx = s.x + ax / d * m - az / d * slip, nz = s.z + az / d * m + ax / d * slip; if (stand(nx, nz, p.y)) { p.x = nx; p.z = nz; } hit = hit || 'solid'; } }
    const h = heightAt(p.x, p.z); if (h !== null) p.y = h;
  }
  return hit;
}
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const segDist = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); };

// ---- targeting
const can = e => e.alive && !e.locked && !['spawn', 'fall', 'dead'].includes(e.st) && (e.k !== 'hand' || ['rest', 'pinned'].includes(e.st)) && flat(e.pos, P.pos) < (e.k === 'mask' ? 34 : RANGE);
const targets = () => { const l = [...foes, ...props]; if (boss && boss.on) l.push(...boss.hands, boss.mask); return l.filter(can); };
const sp = V();
function screen(v) { sp.copy(v).project(camera); return { x: (sp.x * 0.5 + 0.5) * innerWidth, y: (-sp.y * 0.5 + 0.5) * innerHeight, z: sp.z }; }
function pick(x, y, rad) {
  let best = null, bd = rad;
  for (const e of targets()) { const a = screen(aim(e)), b = screen(V(e.pos.x, e.pos.y + e.h * 0.35, e.pos.z)); if (a.z > 1) continue; let d = Math.min(Math.hypot(a.x - x, a.y - y), Math.hypot(b.x - x, b.y - y)); if (e.k === 'mask') d -= 60; if (d < bd) { bd = d; best = e; } }
  return best;
}
function pickDir(ang, skip) {
  let best = null, bs = 1e9; for (const e of targets()) { if (e === skip) continue; const d = flat(e.pos, P.pos); let a = Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z) - ang; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a > 0.7) continue; const s = d + a * 14; if (s < bs) { bs = s; best = e; } } return best;
}

// ---- what a pairing will do (shown on the reticle, so players learn by looking)
const isFoe = e => e.k === 'foe';
function verb(a, b) {
  if (!a) { if (b.type === 'post') return 'Zip'; return ''; }
  if (a === b) return pullVerb(a);
  if (a.type === 'plate' || b.type === 'plate') return a.type === 'crate' || b.type === 'crate' ? 'Set in place' : 'Nothing';
  const hand = a.k === 'hand' ? a : b.k === 'hand' ? b : null, o = hand === a ? b : a;
  if (hand && o.mass === 'fixed' && o.k === 'prop') return 'Pin';
  if (a.type === 'pot' || b.type === 'pot') return 'Blast';
  if (a.mass === 'fixed' && b.mass === 'fixed') return a.type === 'braz' && b.type === 'braz' ? 'Carry fire' : a.fire || b.fire ? 'Fire line' : 'Tripwire';
  if (a.fire || b.fire) return 'Burn'; return 'Slam';
}
const pullVerb = e => e.type === 'guard' && e.shielded ? 'Strip shield' : e.mass === 'light' ? 'Yank' : e.k === 'mask' && !boss.exposed ? 'Too far' : 'Zip';

// ---- THE THREAD
function thread(e) {
  if (!['play'].includes(G.mode) || ['dead', 'ult', 'zip'].includes(P.st)) return;
  P.throwT = 0;
  if (!e) { sound.play('throw'); if (held) letGo(); return; }
  P.face = Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
  if (!held) { held = e; heldT = 0; sound.play('throw'); sound.play('attach', 1); spark(aim(e), RED, { n: 9, sp: 3 }); if (foes.length || boss?.on) G.slow = 0.8; did('hold'); return; }
  if (held === e) return pull();
  const a = held; held = null; G.slow = 0; sound.play('attach', 1.5); connect(a, e);
}
function letGo() { held = null; G.slow = 0; }
function pull(e = held || hover) {
  if (G.mode !== 'play' || !e || !can(e) || ['dead', 'ult', 'zip'].includes(P.st)) return;
  held = null; G.slow = 0; P.throwT = 0; P.face = Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
  if (e.k === 'mask' && !boss.exposed) return;
  if (e.type === 'guard' && e.shielded) { // the shield becomes a thing you can throw
    e.shielded = false; e.mass = 'light'; e.m.shield.visible = false; const s = prop('shield', e.pos.x, e.pos.z, { y: e.pos.y }); s.temp = 1; yank(s); stagger(e, 1.2); sound.play('clang'); style('Strip'); return; }
  if (e.mass === 'light') { yank(e); if (isFoe(e)) style('Yank'); did('yank'); return; }
  P.st = 'zip'; P.stT = 0; P.inv = Math.max(P.inv, 0.5); P.zip = { e, v: 10, from: P.pos.clone(), len: Math.max(1, flat(e.pos, P.pos)) }; sound.play('zip');
}
function yank(e) { release(e); links.push({ a: e, b: P, t: 0, v: 14, y0: e.pos.y, len: Math.max(1, flat(e.pos, P.pos)), rib: new Ribbon(12, threadMat()) }); e.st = 'linked'; sound.play('snap'); }
const release = e => { links = links.filter(l => { if (l.a === e || l.b === e) { l.rib.dispose(); return false; } return true; }); };
const movable = (e, o) => e !== P && (e.mass === 'light' || (e.mass === 'heavy' && e.k === 'foe' && o.mass !== 'light'));
function connect(a, b, echo = false) {
  if (!a.alive || !b.alive) return; const v = verb(a, b);
  if (v === 'Nothing' || a.k === 'mask' && b.mass === 'fixed' || b.k === 'mask' && a.mass === 'fixed') { sound.play('clang'); return; }
  sound.play('snap');
  if (v === 'Pin') return pin(a.k === 'hand' ? a : b, a.k === 'hand' ? b : a);
  if (a.fire || b.fire || (G.boons.has('ember') && (isFoe(a) || isFoe(b)))) for (const e of [a, b]) ignite(e);
  if (!movable(a, b) && !movable(b, a)) {
    if (a.mass !== 'fixed' || b.mass !== 'fixed') return;
    if (lines.length >= 3) lines.shift().rib.dispose(); lines.push({ a, b, t: 0, life: 10, fire: a.fire || b.fire, rib: new Ribbon(16, threadMat(a.fire || b.fire ? 1 : 2.6)) });
    if (a.fire || b.fire) lines.at(-1).rib.mesh.material.color.set(FIRE).multiplyScalar(3); shock(a.pos, 1.6, RED); shock(b.pos, 1.6, RED); did('line'); return; }
  for (const e of [a, b]) { release(e); if (movable(e, e === a ? b : a)) e.st = 'linked'; }
  links.push({ a, b, t: 0, v: 9, ya: a.pos.y, yb: b.pos.y, len: Math.max(1, flat(a.pos, b.pos)), echo, rib: new Ribbon(16, threadMat(3.2)) });
  if (G.boons.has('third') && !echo) { const m = a.pos.clone().lerp(b.pos, 0.5), o = foes.filter(f => f !== a && f !== b && can(f) && f.st !== 'linked').sort((p, q) => flat(p.pos, m) - flat(q.pos, m))[0]; if (o && flat(o.pos, m) < 10) connect(o, a.mass === 'fixed' ? a : b, true); }
}
function ignite(e) { if (e.type === 'braz' && !e.fire) light(e); else if (isFoe(e) && e.type !== 'lantern' && !e.burn) { e.burn = 2.6; sound.play('fire'); } }

function stepLinks(dt) {
  for (const l of [...links]) {
    if (!links.includes(l)) continue; const { a, b } = l; l.t += dt; l.v = Math.min(44, l.v + 95 * dt);
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1e-3, gap = b === P ? 1.5 + a.r : a.r + b.r + (b.k === 'mask' ? 0.6 : 0.1);
    const ma = movable(a, b), mb = b !== P && movable(b, a), q = clamp(1 - d / l.len, 0, 1), hop = Math.sin(q * Math.PI) * Math.min(1.8, l.len * 0.16), s = Math.min(l.v * dt, Math.max(0, d - gap + 0.05));
    const ba = b === P ? P.pos.y : l.yb;
    if (ma) { const k = mb ? 0.5 : 1; a.pos.x += dx / d * s * k; a.pos.z += dz / d * s * k; a.pos.y = lerp(b === P ? l.y0 : l.ya, b.k === 'mask' ? b.pos.y + 1.5 : ba, q) + hop; }
    if (mb) { const k = ma ? 0.5 : 1; b.pos.x -= dx / d * s * k; b.pos.z -= dz / d * s * k; b.pos.y = lerp(l.yb, l.ya, q) + hop; }
    strand(l.rib, b === P ? hero.hand.getWorldPosition(V()) : aim(b), aim(a), 0, 0.05);
    if (rand() < 0.6) spark(aim(ma ? a : b), RED, { sp: 1, l: 0.35, g: 1, s: 0.16 });
    if (d - s <= gap + 0.12 || l.t > 1.8) { l.rib.dispose(); links.splice(links.indexOf(l), 1); b === P ? caught(a) : impact(l); }
  }
}
function caught(e) { if (!e.alive) return; if (isFoe(e)) { e.st = 'launched'; e.vel.set(0, 2, 0); e.stun = 1.3; } else settle(e); G.shake = Math.max(G.shake, 0.12); }
function settle(e) { e.st = 'launched'; e.vel.set(0, 1, 0); }
function impact({ a, b, echo }) {
  const m = a.pos.clone().lerp(b.pos, a.mass === 'fixed' ? 0.15 : b.mass === 'fixed' ? 0.85 : 0.5); m.y = (a.pos.y + b.pos.y) / 2 + 0.7;
  if (a.type === 'plate' || b.type === 'plate') { const c = a.type === 'crate' ? a : b; c.pos.copy(plate.pos); c.pos.y += 0.25; c.st = 'idle'; c.locked = plate.locked = true; plate.solved = true; sound.play('gate'); shock(plate.pos, 4, TEAL); G.shake = 0.3; return; }
  G.stop = 0.075; G.shake = Math.max(G.shake, 0.42); sound.play('slam'); shock(V(m.x, Math.min(a.pos.y, b.pos.y), m.z), 3.6, 0xffb890); flash(m, 0xffb080, 55); spark(m, 0xffd0a0, { n: 26, sp: 11, l: 0.45 }); spark(m, RED, { n: 14, sp: 7 }); navigator.vibrate?.(25);
  const pot = a.type === 'pot' ? a : b.type === 'pot' ? b : null, sh = [a, b].find(e => e.type === 'shield'), burning = a.fire || b.fire || a.burn || b.burn;
  for (const [e, o] of [[a, b], [b, a]]) {
    if (isFoe(e)) { const dir = V(e.pos.x - o.pos.x, 0, e.pos.z - o.pos.z).normalize(); hurtFoe(e, (sh ? 5 : 3) * (e.st === 'down' ? 1.5 : 1), dir, sh ? 'Shieldbreaker' : burning ? 'Burn' : 'Slam'); if (e.alive) { e.st = 'launched'; e.vel.copy(dir).multiplyScalar(3.5); e.vel.y = 4.5; e.stun = 0.9; } }
    else if (e.k === 'mask') bossHurt(pot ? 7 : 4); else if (e.type === 'crate') settle(e); }
  if (sh) { kill(sh); spark(m, 0xc98b4a, { n: 20, sp: 9 }); }
  if (pot) boom(pot);
  for (const f of foes) if (f !== a && f !== b && f.alive && flat(f.pos, m) < 2.7) { hurtFoe(f, 1, V(f.pos.x - m.x, 0, f.pos.z - m.z).normalize(), 'Slam'); stagger(f, 0.7); }
  style(pot ? 'Blast' : sh ? 'Shieldbreaker' : burning ? 'Burn' : isFoe(a) && isFoe(b) ? 'Collide' : 'Slam'); did('slam');
  if (G.boons.has('double') && !echo && !pot && !sh) { after(0.42, () => { if (a.alive && b.alive && (isFoe(a) || isFoe(b)) && can(a) && can(b)) connect(a, b, true); }); for (const e of [a, b]) if (isFoe(e) && e.alive) e.vel.multiplyScalar(2.6); }
}
function boom(p, r = 4.2, dmg = 4) {
  if (p.alive === false) return; kill(p); sound.play('boom'); G.shake = Math.max(G.shake, 0.7); G.stop = 0.09; shock(p.pos, r * 1.3, FIRE, 0.5, 3); shock(p.pos, r * 0.7, 0xffe0a0, 0.3, 3); flash(p.pos, FIRE, 160); const c = aim(p); spark(c, FIRE, { n: 60, sp: 13, up: 3, s: 0.45, l: 0.7 }); spark(c, 0xffe0a0, { n: 24, sp: 6, s: 0.6, l: 0.4 });
  for (const f of [...foes]) if (f.alive && flat(f.pos, p.pos) < r + f.r) { const d = V(f.pos.x - p.pos.x, 0, f.pos.z - p.pos.z).normalize(); hurtFoe(f, dmg, d, 'Blast'); if (f.alive) { ignite(f); if (f.mass === 'light') { release(f); f.st = 'launched'; f.vel.copy(d).multiplyScalar(8); f.vel.y = 7; f.stun = 0.9; } } }
  for (const q of props) if (q !== p && q.type === 'pot' && q.alive && flat(q.pos, p.pos) < r) after(0.14, () => boom(q));
}
function kill(e) { e.alive = false; if (held === e) letGo(); release(e); if (e.g) scene.remove(e.g); if (e.k === 'prop') props = props.filter(p => p !== e); else foes = foes.filter(f => f !== e); }
const _d = V();
function strand(rib, a, b, sag = 0, w = 0.035, wob = 0) { const n = rib.n, pts = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), p = a.clone().lerp(b, u), c = 4 * u * (1 - u); p.y -= sag * c; if (wob) p.y += Math.sin(u * 19 + G.t * 60) * wob * c; pts.push(p); } rib.set(pts, w); }
function stepLines(dt) {
  for (const l of [...lines]) {
    l.t += dt; if (l.t > l.life) { l.rib.dispose(); lines.splice(lines.indexOf(l), 1); continue; }
    const a = V(l.a.pos.x, l.a.pos.y + 0.75, l.a.pos.z), b = V(l.b.pos.x, l.b.pos.y + 0.75, l.b.pos.z); strand(l.rib, a, b, 0, l.t > l.life - 2 && Math.sin(l.t * 24) > 0 ? 0.02 : 0.06, Math.max(0, 0.18 - l.t * 0.5) + (l.zing || 0)); l.zing = Math.max(0, (l.zing || 0) - dt);
    if (l.fire && rand() < 0.7) spark(a.clone().lerp(b, rand()), FIRE, { sp: 0.7, up: 1.6, g: -1, l: 0.6, s: 0.3 });
    for (const f of foes) if (f.alive && !['launched', 'linked', 'spawn', 'fall'].includes(f.st) && !(f.trip > 0) && f.type !== 'lantern' && segDist(f.pos, a, b) < 0.45 + f.r * 0.5) {
      f.trip = 1.4; l.zing = 0.3; sound.play('attach', 0.7); G.shake = Math.max(G.shake, 0.25); const was = f.st; hurtFoe(f, was === 'charge' ? 3 : 1, V(0, 0, 0), 'Trip'); if (l.fire) ignite(f); if (f.alive) { if (f.type === 'ram') { f.st = 'down'; f.t = 3.2; sound.play('slam'); } else stagger(f, 1.3); } if (was === 'charge') { style('Trip'); did('trip'); G.stop = 0.06; } }
  }
}

// ---- style: using the thread in different ways raises the multiplier
function style(u) { const fresh = !G.uses.includes(u); G.uses.unshift(u); G.uses.length = Math.min(4, G.uses.length); G.used.add(u); if (fresh) G.mult = Math.min(9, G.mult + 1); G.multT = 6.5; G.score += 100 * G.mult; G.ult = Math.min(100, G.ult + (fresh ? 7 : 4)); sound.play('style', G.mult);
  $('word').textContent = u; $('mult').textContent = '×' + G.mult; const s = $('style'); s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop', 'on'); }

// ---- enemies
const KIND = { husk: { hp: 3, r: 0.45, h: 1.3, mass: 'light', sp: 3.5 }, lantern: { hp: 2, r: 0.45, h: 1.75, mass: 'light', sp: 2.6, fire: true }, guard: { hp: 6, r: 0.65, h: 1.5, mass: 'heavy', sp: 2.1 }, ram: { hp: 9, r: 0.95, h: 1.2, mass: 'heavy', sp: 2.3 } };
function spawn(type, x, z) { const y = heightAt(x, z); if (y === null) return; const m = foeModel(type), e = { k: 'foe', type, m, g: m.g, pos: V(x, y, z), vel: V(), alive: true, st: 'spawn', t: 0.75, cd: rand(0.4, 1.6), face: 0, shielded: type === 'guard', trip: 0, burn: 0, fl: 0, ph: rand(9), stun: 0, ...KIND[type] }; e.max = e.hp; e.g.position.copy(e.pos); e.g.scale.setScalar(0.01); foes.push(e); shock(e.pos, 1.6, TEAL, 0.6); for (let i = 0; i < 12; i++) spark(V(x, y + rand(2), z), TEAL, { sp: 2, g: -2, l: 0.8 }); return e; }
function stagger(e, t) { if (e.type === 'ram' && e.st !== 'down') return; if (['launched', 'linked', 'down', 'spawn'].includes(e.st)) return; e.st = 'stagger'; e.t = t; }
function hurtFoe(e, d, dir, how) {
  if (!e.alive || e.st === 'spawn') return; if (e.st === 'down') d *= 2; e.hp -= d; e.fl = 1; spark(aim(e), 0xffe2c0, { n: 8, sp: 6 });
  if (e.hp <= 0) { kill(e); G.score += 50 * G.mult; G.ult = Math.min(100, G.ult + 3); spark(aim(e), TEAL, { n: 26, sp: 6, g: -3, l: 1.1, s: 0.24 }); spark(aim(e), 0x6a5880, { n: 18, sp: 7, l: 0.7, s: 0.4, pow: 0.8 }); if (P.hp < P.max && rand() < (P.hp <= 2 ? 0.4 : 0.16)) drops.push(petal(e.pos)); }
}
function petal(p) { const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), glow(0xffa7b8, 2)); g.position.copy(p); g.position.y = (heightAt(p.x, p.z) ?? P.pos.y) + 0.8; if (heightAt(p.x, p.z) === null) g.position.copy(P.pos).setY(P.pos.y + 0.8); scene.add(g); return { g, t: 0 }; }
const attackers = () => foes.filter(f => ['wind', 'strike', 'charge'].includes(f.st) && f.type !== 'lantern').length;
function stepFoe(e, dt) {
  const m = e.m, dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1e-3, want = Math.atan2(dx, dz), dead = P.st === 'dead'; e.t -= dt; e.trip -= dt; e.cd -= dt; e.ph += dt;
  const turn = k => { let a = want - e.face; a = Math.atan2(Math.sin(a), Math.cos(a)); e.face += clamp(a, -k * dt, k * dt); };
  if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) + dt; spark(aim(e), FIRE, { sp: 1.4, up: 2, g: -2, l: 0.5, s: 0.34, spread: 0.3 }); if (e.bt > 0.8) { e.bt = 0; hurtFoe(e, 1, V(), 'Burn'); if (!e.alive) return; } }
  let lean = 0, armA = Math.sin(e.ph * 4) * 0.2 - 0.3, bob = 0, sc = 1;
  if (e.st === 'spawn') { sc = clamp(1 - e.t / 0.75, 0.01, 1); if (e.t <= 0) e.st = 'move'; }
  else if (e.st === 'linked') { lean = 0.5; e.g.rotation.y += dt * 14; }
  else if (e.st === 'launched') { e.vel.y -= 26 * dt; e.pos.addScaledVector(e.vel, dt); const h = heightAt(e.pos.x, e.pos.z); if (h !== null && e.pos.y <= h && e.pos.y > h - 1.6 && e.vel.y < 0) { e.pos.y = h; e.vel.set(0, 0, 0); e.st = 'stagger'; e.t = e.stun || 0.6; spark(e.pos, 0xb09d7e, { n: 6, sp: 3, pow: 0.7 }); } else if (e.pos.y < (area('a0').y - 9) || (h === null && e.pos.y < P.pos.y - 5)) { kill(e); style('Void'); return; } lean = 0.9; }
  else if (e.st === 'stagger' || e.st === 'down') { lean = e.st === 'down' ? 0 : -0.35; if (e.st === 'down') { e.g.rotation.z = damp(e.g.rotation.z, 1.3, 10, dt); bob = 0.35; } if (e.t <= 0) e.st = 'move'; }
  else if (dead) { }
  else if (e.type === 'husk' || e.type === 'guard') {
    const reach = e.type === 'guard' ? 2.9 : 2, sp0 = e.sp * (e.type === 'guard' && !e.shielded ? 1.5 : 1);
    if (e.st === 'move') { turn(e.shielded ? 2.6 : 7); let mx = dx / d, mz = dz / d; if (d < reach + 1.4 && (e.cd > 0 || attackers() > 1)) { const s = e.ph % 6 > 3 ? 1 : -1; mx = -dz / d * s * 0.6 - dx / d * (d < reach + 0.6 ? 0.5 : 0); mz = dx / d * s * 0.6 - dz / d * (d < reach + 0.6 ? 0.5 : 0); }
      for (const o of foes) if (o !== e) { const ax = e.pos.x - o.pos.x, az = e.pos.z - o.pos.z, q = Math.hypot(ax, az); if (q < 1.5 && q > 0.01) { mx += ax / q * (1.5 - q); mz += az / q * (1.5 - q); } }
      walk(e, mx * sp0 * dt, mz * sp0 * dt); bob = Math.abs(Math.sin(e.ph * 8)) * 0.09; lean = 0.18; if (d < reach && e.cd <= 0 && attackers() < 2) { e.st = 'wind'; e.t = e.type === 'guard' ? 0.8 : 0.55; } }
    else if (e.st === 'wind') { turn(4); armA = lerp(-0.3, -2.9, 1 - Math.max(0, e.t) / 0.6); lean = -0.25; e.fl = Math.max(e.fl, 0.3 + Math.sin(e.t * 40) * 0.2); if (e.t <= 0) { e.st = 'strike'; e.t = 0.2; e.hit = false; sound.play('slash', e.type === 'guard' ? 0.4 : 0.7); } }
    else if (e.st === 'strike') { armA = 0.4; lean = 0.5; const v = e.type === 'guard' ? 4 : 8; walk(e, Math.sin(e.face) * v * dt, Math.cos(e.face) * v * dt); if (!e.hit && d < reach + 0.1 && Math.cos(want - e.face) > 0.3) { e.hit = true; hurtMe(1, e.pos); } if (e.t <= 0) { e.st = 'rec'; e.t = e.type === 'guard' ? 1 : 0.6; if (e.type === 'guard') { shock(V(e.pos.x + Math.sin(e.face) * 1.6, e.pos.y, e.pos.z + Math.cos(e.face) * 1.6), 2, TEAL); G.shake = Math.max(G.shake, 0.2); } } }
    else { armA = 0.3; if (e.t <= 0) { e.st = 'move'; e.cd = rand(0.8, 2); } }
  } else if (e.type === 'lantern') {
    turn(5); bob = 0.35 + Math.sin(e.ph * 2.2) * 0.2; m.core.material.color.set(FIRE).multiplyScalar(e.st === 'wind' ? 3.6 : 1.4);
    if (e.st === 'move') { const k = d < 6.5 ? -1 : d > 10 ? 1 : 0, s = e.ph % 8 > 4 ? 0.6 : -0.6; walk(e, (dx / d * k - dz / d * s) * e.sp * dt, (dz / d * k + dx / d * s) * e.sp * dt); if (e.cd <= 0 && d < 15) { e.st = 'wind'; e.t = 0.65; } }
    else if (e.st === 'wind' && e.t <= 0) { e.st = 'move'; e.cd = rand(2.2, 3.4); const g = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), glow(FIRE, 3)); g.position.copy(aim(e)); scene.add(g); const v = V(dx, P.pos.y + 0.9 - aim(e).y, dz).normalize().multiplyScalar(8); shots.push({ g, v, t: 0 }); sound.play('fire'); }
  } else if (e.type === 'ram') {
    if (e.g.rotation.z) e.g.rotation.z = Math.abs(e.g.rotation.z) < 0.02 ? 0 : damp(e.g.rotation.z, 0, 9, dt);
    if (e.st === 'move') { turn(3.4); if (d > 5) walk(e, Math.sin(e.face) * e.sp * dt, Math.cos(e.face) * e.sp * dt); bob = Math.abs(Math.sin(e.ph * 6)) * 0.07; if (e.cd <= 0 && Math.cos(want - e.face) > 0.95) { e.st = 'wind'; e.t = 1; } }
    else if (e.st === 'wind') { turn(2.4 * clamp(e.t, 0, 1)); lean = -0.14 + Math.sin(e.t * 30) * 0.03; e.fl = Math.max(e.fl, 0.35); spark(V(e.pos.x, e.pos.y + 0.1, e.pos.z), 0xb09d7e, { sp: 3, up: 1, pow: 0.6, s: 0.3 }); if (e.t <= 0) { e.st = 'charge'; e.t = 1.25; e.hit = false; sound.play('dash'); } }
    else if (e.st === 'charge') { lean = 0.16; bob = Math.abs(Math.sin(e.ph * 22)) * 0.15; const h = walk(e, Math.sin(e.face) * 16 * dt, Math.cos(e.face) * 16 * dt); spark(e.pos, 0xb09d7e, { sp: 2, up: 1.5, pow: 0.6, s: 0.4 }); for (const o of foes) if (o !== e && o.mass === 'light' && o.st !== 'launched' && flat(o.pos, e.pos) < 1.4) { o.st = 'launched'; o.vel.set(Math.sin(e.face) * 9, 6, Math.cos(e.face) * 9); o.stun = 0.8; hurtFoe(o, 1, V(), 'Ram'); }
      if (!e.hit && d < 1.6) { e.hit = true; hurtMe(1, e.pos); } if (h === 'solid') { e.st = 'down'; e.t = 2.4; hurtFoe(e, 1, V(), ''); G.shake = 0.5; sound.play('slam'); shock(e.pos, 3); } else if (h || e.t <= 0) { e.st = 'rec'; e.t = 1; } }
    else if (e.t <= 0) { e.st = 'move'; e.cd = rand(1, 2.2); }
  }
  if (!e.alive) return;
  e.fl = Math.max(0, e.fl - dt * 5); m.mat.emissive.setRGB(1, 0.62, 0.42).multiplyScalar(e.fl * 0.75); if (e.burn > 0) m.mat.emissive.setRGB(0.6, 0.16, 0.02);
  m.b.rotation.x = damp(m.b.rotation.x, lean, 14, dt); m.b.position.y = damp(m.b.position.y, bob, 14, dt); if (m.aR) m.aR.rotation.x = damp(m.aR.rotation.x, armA, 24, dt); if (m.aL) m.aL.rotation.x = damp(m.aL.rotation.x, armA * 0.7, 24, dt);
  e.g.position.copy(e.pos); if (e.st !== 'linked') e.g.rotation.y = e.face; e.g.scale.setScalar(sc);
}

// ---- player
function hurtMe(d, from) { if (P.inv > 0 || P.st === 'dead' || G.mode !== 'play' || G.cine) return; P.hp -= d; P.inv = 1.1; G.shake = 0.6; G.stop = 0.1; grade.uniforms.hurt.value = 0.75; sound.play('hurt'); navigator.vibrate?.(60); letGo(); G.mult = Math.max(1, G.mult - 2); hud();
  const v = V(P.pos.x - from.x, 0, P.pos.z - from.z).normalize(); P.vel.copy(v).multiplyScalar(9); P.st = 'hurt'; P.stT = 0; P.zip = null; if (P.hp <= 0) { P.st = 'dead'; P.stT = 0; G.deaths++; sound.mood = 0; after(1.5, () => { if (G.mode === 'play') { if (G.kind === 'endless') endlessOver(); else { show('dead'); G.mode = 'dead'; } } }); } }
function slash() { if (G.mode !== 'play' || ['dead', 'zip', 'ult', 'hurt'].includes(P.st)) return; if (P.st === 'slash' && P.stT < 0.2) { P.queue = 0.25; return; }
  P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0; P.comboT = 0.7; P.st = 'slash'; P.stT = 0; P.queue = 0; sound.play('slash', 1 + P.combo * 0.15); if (input.mouse) { const g = ground(); if (g) P.face = Math.atan2(g.x - P.pos.x, g.z - P.pos.z); } else if (input.mx || input.mz) P.face = Math.atan2(input.mx, input.mz);
  let n = null, nd = 3.9; for (const f of [...foes, ...(boss?.exposed ? [boss.mask] : [])]) { const q = flat(f.pos, P.pos) - (f.k === 'mask' ? 2 : 0); let a = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) - P.face; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (q < nd && (a < 1.1 || q < 1.8 || !input.mouse)) { nd = q; n = f; } } if (n) P.face = Math.atan2(n.pos.x - P.pos.x, n.pos.z - P.pos.z);
  const v = n ? clamp((nd - 1.3) * 7, 0, 15) : 5; P.vel.set(Math.sin(P.face) * v, 0, Math.cos(P.face) * v); after(0.05, cut); }
function cut() { if (P.st !== 'slash') return; const big = P.combo === 2, R = 2.75; let hit = false;
  for (const f of [...foes]) { const d = flat(f.pos, P.pos), a = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) - P.face; if (d > R + f.r || (Math.cos(a) < 0.15 && d > 1.2) || Math.abs(f.pos.y - P.pos.y) > 2.4) continue;
    if (f.shielded && f.st !== 'stagger' && Math.cos(Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z) - f.face) > 0.2) { sound.play('clang'); spark(aim(f), 0xffe0a0, { n: 12, sp: 8 }); P.vel.multiplyScalar(-0.6); tip('shield'); continue; }
    hit = true; const dir = V(f.pos.x - P.pos.x, 0, f.pos.z - P.pos.z).normalize(); hurtFoe(f, big ? 2 : 1, dir, 'Cut'); if (f.alive) { stagger(f, 0.4); if (big && f.mass === 'light' && f.st !== 'linked') { f.st = 'launched'; f.vel.copy(dir).multiplyScalar(7); f.vel.y = 4; f.stun = 0.6; } } }
  if (boss?.exposed && P.pos.z < boss.mask.pos.z + 5.4 && Math.abs(P.pos.x) < 4.6) { hit = true; bossHurt(big ? 2 : 1); spark(V(P.pos.x, P.pos.y + 1.6, boss.mask.pos.z + 2), 0xffe2c0, { n: 16, sp: 8 }); }
  for (const s of shots) if (s.g.position.distanceTo(P.pos) < 3.2) s.t = 99;
  if (G.boons.has('reel') && held && (isFoe(held) || held.k === 'mask')) { const e = held; hurtAlong(P.pos, aim(e)); if (isFoe(e)) hurtFoe(e, 2, V(), 'Cut'); else bossHurt(2); style('Long Cut'); hit = true; }
  if (hit) { sound.play('hit'); G.stop = big ? 0.07 : 0.035; G.shake = Math.max(G.shake, big ? 0.3 : 0.15); G.ult = Math.min(100, G.ult + 1); } }
function hurtAlong(a, b) { for (let i = 0; i < 24; i++) spark(a.clone().setY(a.y + 1).lerp(b, i / 23), 0xffe0c0, { sp: 1.5, l: 0.3, g: 0, s: 0.3 }); }
function dash() { if (G.mode !== 'play' || P.dashCd > 0 || ['dead', 'zip', 'ult'].includes(P.st)) return; const a = input.mx || input.mz ? Math.atan2(input.mx, input.mz) : P.face; P.face = a; P.st = 'dash'; P.stT = 0; P.inv = Math.max(P.inv, 0.32); P.dashCd = 0.55; P.vel.set(Math.sin(a) * 19, 0, Math.cos(a) * 19); sound.play('dash');
  if (G.boons.has('decoy')) { const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), glow(RED, 1.6)); g.position.copy(P.pos).setY(P.pos.y + 1); scene.add(g); const at = P.pos.clone(); ghosts.push(g); after(0.55, () => { scene.remove(g); boom({ alive: true, pos: at, h: 0.8, k: 'none' }, 3, 2); style('Bobbin'); }); } }
function ult() { if (G.mode !== 'play' || G.ult < 100 || ['dead', 'ult'].includes(P.st)) return; G.ult = 0; letGo(); P.st = 'ult'; P.stT = 0; P.inv = 2.4; P.zip = null; sound.play('ult'); $('cut').classList.add('on'); const front = V(P.pos.x + Math.sin(P.face) * 4, P.pos.y, P.pos.z + Math.cos(P.face) * 4); if (heightAt(front.x, front.z) === null) front.copy(P.pos);
  const list = foes.filter(f => f.alive && f.st !== 'spawn' && flat(f.pos, P.pos) < 20); const ribs = list.map(f => { release(f); f.st = 'linked'; return [f, new Ribbon(12, threadMat(3)), f.pos.clone()]; });
  P.knot = { front, ribs, hitBoss: !!boss?.on }; }
function knotStep(dt) { const k = P.knot, t = P.stT, q = clamp((t - 0.35) / 0.6, 0, 1), e = q * q; for (const [f, r, from] of k.ribs) { f.pos.lerpVectors(from, k.front, e * 0.96); f.pos.y = lerp(from.y, k.front.y + 1, e); strand(r, V(k.front.x, k.front.y + 2, k.front.z), aim(f), 0, 0.06, 0.05); }
  if (rand() < 0.8) spark(V(k.front.x, k.front.y + 1.6, k.front.z), RED, { n: 3, sp: 7, g: 0, l: 0.4, s: 0.3 });
  if (t > 1.02) { for (const [f, r] of k.ribs) { r.dispose(); if (f.alive) { f.st = 'launched'; const a = rand(6.28); f.vel.set(Math.cos(a) * 9, 8, Math.sin(a) * 9); f.stun = 1.4; hurtFoe(f, 9, V(), 'Great Knot'); } } if (k.hitBoss) bossHurt(8); P.knot = null; P.st = 'idle'; $('cut').classList.remove('on'); sound.play('boom'); G.shake = 1; G.stop = 0.14; flash(k.front, RED, 220); shock(k.front, 9, RED, 0.7, 4); shock(k.front, 5, 0xffe0c0, 0.4, 4); spark(aim({ pos: k.front, h: 1.4 }), RED, { n: 90, sp: 17, s: 0.4, l: 0.9 }); style('Great Knot'); } }

const land = V();
function stepPlayer(dt) {
  P.stT += dt; P.inv -= dt; P.dashCd -= dt; P.comboT -= dt; P.queue -= dt; P.throwT += dt; let mx = input.mx, mz = input.mz; if (G.cine || G.mode !== 'play') mx = mz = 0; const mag = Math.min(1, Math.hypot(mx, mz)); P.speed = 0;
  if (P.st === 'zip') { const z = P.zip, e = z.e; z.v = Math.min(46, z.v + 120 * dt); const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1e-3, stop = e.k === 'mask' ? 3.4 : e.r + 0.95, s = z.v * dt; P.face = Math.atan2(dx, dz); const q = clamp(1 - d / z.len, 0, 1);
    strand(heldRib, hero.hand.getWorldPosition(V()), aim(e), 0, 0.05); spark(V(P.pos.x, P.pos.y + 1, P.pos.z), RED, { sp: 1, l: 0.3, g: 0, s: 0.25 });
    if (!e.alive || d - s <= stop || P.stT > 1.6) { // land on whichever side of the anchor has ground
      const base = Math.atan2(-dx, -dz); let ok = false; for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.14]) { land.set(e.pos.x + Math.sin(base + o) * stop, 0, e.pos.z + Math.cos(base + o) * stop); const h = heightAt(land.x, land.z); if (h !== null && !blocked(land.x, land.z)) { P.pos.set(land.x, h, land.z); ok = true; break; } } if (!ok) P.pos.copy(z.from);
      P.st = 'idle'; P.zip = null; heldRib.hide(); shock(P.pos, 2.2, 0xffd0b0); G.shake = Math.max(G.shake, 0.2); did('zip'); style('Zip');
      if (isFoe(e) && e.alive) { hurtFoe(e, 2, V(), 'Zip'); stagger(e, 0.8); sound.play('hit'); }
      if (G.boons.has('comet')) { sound.play('boom'); shock(P.pos, 5, RED, 0.5, 3); flash(P.pos, RED, 90); for (const f of [...foes]) if (flat(f.pos, P.pos) < 4.6) { const v = V(f.pos.x - P.pos.x, 0, f.pos.z - P.pos.z).normalize(); hurtFoe(f, 2, v, 'Comet'); if (f.alive && f.mass === 'light') { f.st = 'launched'; f.vel.copy(v).multiplyScalar(8); f.vel.y = 6; f.stun = 0.8; } } style('Comet'); }
    } else { P.pos.x += dx / d * s; P.pos.z += dz / d * s; P.pos.y = lerp(z.from.y, e.pos.y, q) + Math.sin(q * Math.PI) * Math.min(2.4, z.len * 0.16); }
  } else if (P.st === 'ult') knotStep(dt);
  else {
    const drag = P.st === 'dash' ? 3.5 : 11; P.vel.multiplyScalar(Math.max(0, 1 - drag * dt)); walk(P, P.vel.x * dt, P.vel.z * dt);
    if (P.st === 'dash') { spark(V(P.pos.x, P.pos.y + 0.8, P.pos.z), RED, { sp: 0.6, l: 0.3, g: 0, s: 0.3 }); if (P.stT > 0.2) P.st = 'idle'; }
    if (P.st === 'slash' && P.stT > 0.26) { P.st = 'idle'; if (P.queue > 0) slash(); }
    if (P.st === 'hurt' && P.stT > 0.28) P.st = 'idle';
    if (P.st === 'idle' && mag > 0.08) { const v = 7.2 * mag; P.speed = v; walk(P, mx / Math.max(1, Math.hypot(mx, mz)) * 7.2 * dt, mz / Math.max(1, Math.hypot(mx, mz)) * 7.2 * dt); let a = Math.atan2(mx, mz) - P.face; a = Math.atan2(Math.sin(a), Math.cos(a)); P.face += a * (1 - Math.exp(-16 * dt)); did('move'); if (Math.sin(hero.phase * 2) > 0.95) spark(P.pos, 0xb09d7e, { sp: 1.4, up: 1, pow: 0.5, s: 0.22 }); }
  }
  hero.g.position.copy(P.pos); hero.g.rotation.y = P.face; hero.g.visible = !(P.inv > 0 && P.st !== 'dash' && P.st !== 'zip' && P.st !== 'ult' && P.hp > 0 && Math.sin(G.t * 45) > 0.55 && P.inv < 1.1 && P.stT < 1.1 && G.mode === 'play' && grade.uniforms.hurt.value > 0.02);
  hero.pose(dt, { speed: P.speed, st: P.st === 'idle' && P.throwT < 0.18 ? 'throw' : P.st, stT: P.throwT < 0.18 && P.st === 'idle' ? P.throwT : P.stT, combo: P.combo, holding: !!held }, G.t);
  W.heroPos.value.copy(P.pos);
  if (held) { heldT += dt; if (!can(held)) letGo(); else { const a = hero.hand.getWorldPosition(V()), b = aim(held); strand(heldRib, a, a.clone().lerp(b, clamp(heldT / 0.08, 0, 1)), Math.max(0, 0.4 - heldT * 2.5), 0.055, Math.max(0, 0.12 - heldT * 0.5)); } } else if (P.st !== 'zip') heldRib.hide();
  for (const d of [...drops]) { d.t += dt; d.g.rotation.y += dt * 3; const q = d.g.position.distanceTo(P.pos); if (q < 5) d.g.position.lerp(V(P.pos.x, P.pos.y + 0.9, P.pos.z), 1 - Math.exp(-7 * dt)); if (q < 1.4) { scene.remove(d.g); drops.splice(drops.indexOf(d), 1); P.hp = Math.min(P.max, P.hp + 1); sound.play('heal'); spark(P.pos, 0xffa7b8, { n: 16, up: 3, g: 0 }); hud(); } }
  for (const s of [...shots]) { s.t += dt; s.g.position.addScaledVector(s.v, dt); spark(s.g.position, FIRE, { sp: 0.4, g: -1, l: 0.35, s: 0.3 }); if (s.g.position.distanceTo(V(P.pos.x, P.pos.y + 0.9, P.pos.z)) < 0.75 && P.inv <= 0) { hurtMe(1, s.g.position); s.t = 99; } if (s.t > 4) { spark(s.g.position, FIRE, { n: 14 }); scene.remove(s.g); shots.splice(shots.indexOf(s), 1); } }
}

function stepProps(dt) {
  for (const e of [...props]) { const u = e.g.userData;
    if (e.st === 'launched') { e.vel.y -= 26 * dt; e.pos.addScaledVector(e.vel, dt); const h = heightAt(e.pos.x, e.pos.z); if (h !== null && e.pos.y <= h) { e.pos.y = h; e.st = 'idle'; } else if (h === null && e.pos.y < e.home.y - 7) { if (e.type === 'crate') { e.pos.copy(e.home); e.st = 'idle'; } else kill(e); } }
    if (e.type === 'shield' && e.st === 'idle' && e !== held && (e.age = (e.age || 0) + dt) > 10) { spark(aim(e), 0xc98b4a, { n: 14 }); kill(e); continue; }
    if (e.type === 'shield') { e.g.position.set(e.pos.x, e.pos.y + 0.75, e.pos.z); e.g.rotation.y += dt * 3; } else e.g.position.copy(e.pos);
    if (u.flame?.visible) { u.flame.children.forEach((c, i) => { c.scale.set(1 + Math.sin(G.t * 11 + i * 2) * 0.12, 1 + Math.sin(G.t * 14 + i * 3 + e.pos.x) * 0.2, 1); c.rotation.y += dt * (i + 1); }); if (rand() < 0.25) spark(aim(e), FIRE, { sp: 0.8, up: 2.4, g: -1.5, l: 1, s: 0.16, spread: 0.3 }); }
    if (u.ring) u.ring.rotation[e.type === 'plate' ? 'z' : 'y'] += dt * (e.type === 'plate' ? 0 : 1.2); if (u.fuse) u.fuse.scale.setScalar(1 + Math.sin(G.t * 7 + e.pos.x) * 0.25);
  }
  for (const b of blockers) if (!b.on && b.a > 0) { b.a -= dt * 1.2; b.g.userData.mat.opacity = Math.max(0, b.a) * 0.8; if (b.a <= 0) b.g.visible = false; } else if (b.on) b.g.userData.mat.opacity = 0.6 + Math.sin(G.t * 2.5) * 0.2;
}

// ---- boss
const BY = 8, BC = { x: 0, z: -183.5 };
function startBoss() {
  if (boss) endBossModel(); const m = bossModel(); boss = { m, on: false, hp: 60, max: 60, phase: 1, t: 2, pot: 5, add: 9, exposed: false, exT: 0, fl: 0, turn: 0, mask: { k: 'mask', mass: 'fixed', alive: true, pos: V(0, BY, -204), h: 5.5, r: 2.4, st: 'idle' },
    hands: m.hands.map((g, i) => ({ k: 'hand', i, side: i ? 1 : -1, g, mass: 'heavy', alive: true, st: 'hover', t: 0, pos: V((i ? 1 : -1) * 8, BY + 5, -199), r: 1.5, h: 1.2 })) };
  m.g.position.set(0, -14, -206); boss.y = -14; sound.mood = 0; G.cine = { t: 0, len: 4.6, f: t => { boss.y = lerp(-14, BY + 6.2, 1 - (1 - clamp(t / 2.6, 0, 1)) ** 3); if (t > 1 && !G.cine.r) { G.cine.r = 1; sound.play('roar'); G.shake = 1; title('The Loomkeeper', 'The one who pulled the thread'); } camera.position.lerpVectors(V(4, BY + 2.2, -174), V(-2, BY + 1.8, -178), t / 4.6); look.lerp(V(0, BY + 5.4, -204), 0.2); }, end: () => { boss.on = true; sound.mood = 2; $('boss').hidden = false; tip('boss'); } };
}
function endBossModel() { if (!boss) return; scene.remove(boss.m.g); boss.hands.forEach(h => { scene.remove(h.g); h.rib?.dispose(); }); boss = null; $('boss').hidden = true; }
function pin(h, post) { if (h.st === 'pinned') return; h.st = 'pinned'; h.t = 13; h.post = post; h.rib?.dispose(); h.rib = new Ribbon(12, threadMat(3)); G.stop = 0.08; G.shake = 0.6; sound.play('slam'); shock(post.pos, 4, RED); style('Pin'); did('pin'); }
function bossHurt(d) { if (!boss?.on) return; boss.hp -= d; boss.fl = 1; G.score += 20 * G.mult; $('bossbar').style.width = Math.max(0, boss.hp / boss.max * 100) + '%'; if (boss.hp <= 0) winBoss(); }
function stepBoss(dt) {
  const b = boss, m = b.m; b.fl = Math.max(0, b.fl - dt * 5); m.mat.emissive.setRGB(1, 0.4, 0.3).multiplyScalar(b.fl * 0.6); m.core.rotation.y += dt * 2; m.core.scale.setScalar(1 + Math.sin(G.t * 5) * 0.12);
  if (!b.exposed) { m.g.position.set(Math.sin(G.t * 0.7) * 0.8, damp(m.g.position.y, b.y, 4, dt) + Math.sin(G.t * 1.1) * 0.012, damp(m.g.position.z, -206, 3, dt)); m.g.rotation.x = damp(m.g.rotation.x, 0.12, 3, dt); m.g.rotation.y = damp(m.g.rotation.y, clamp((P.pos.x) * 0.02, -0.3, 0.3), 3, dt); b.mask.pos.set(0, BY, -204); b.mask.h = 5.5; }
  else { b.exT -= dt; m.g.position.lerp(V(0, BY + 3.1, -198.6), 1 - Math.exp(-7 * dt)); m.g.rotation.x = damp(m.g.rotation.x, 0.42, 7, dt); m.g.rotation.y = damp(m.g.rotation.y, 0, 7, dt); b.mask.pos.set(0, BY, -198.2); b.mask.h = 2.6; if (rand() < 0.5) spark(m.core.getWorldPosition(V()), RED, { n: 2, sp: 4 }); }
  for (const e of m.eyes) e.material.color.set(b.exposed ? 0x503040 : b.phase === 3 ? 0xff5030 : TEAL).multiplyScalar(b.exposed ? 0.5 : 3);
  if (!b.on) { for (const h of b.hands) h.g.position.set(h.side * 8, b.y - 1, -200); return; }
  if (b.exposed && b.exT <= 0) { b.exposed = false; b.phase = b.hp > 40 ? 1 : b.hp > 20 ? 2 : 3; for (const h of b.hands) { h.st = 'return'; h.t = 1; h.rib?.dispose(); h.rib = null; } sound.play('roar'); G.shake = 0.7; b.t = 1.5; const v = V(P.pos.x, 0, P.pos.z + 200).normalize(); P.vel.set(v.x * 6, 0, 14); }
  b.t -= dt; b.pot -= dt; b.add -= dt; const busy = b.hands.filter(h => ['aim', 'slam', 'sweepGo', 'sweep'].includes(h.st)).length, pace = [0, 1.5, 1.05, 0.75][b.phase];
  if (!b.exposed && b.t <= 0 && busy < (b.phase === 3 ? 2 : 1)) { const fr = b.hands.filter(h => h.st === 'hover'); if (fr.length) { const h = fr[b.turn++ % fr.length]; if (b.phase > 1 && rand() < 0.42) { h.st = 'sweepGo'; h.t = 1.1; h.z = clamp(P.pos.z, -193, -174); h.dir = -h.side; } else { h.st = 'aim'; h.t = b.phase === 3 ? 0.85 : 1.1; } } b.t = pace; }
  if (b.pot <= 0 && props.filter(p => p.type === 'pot' && p.zone === 'a7').length < 3) { b.pot = 8; const a = rand(6.28), q = rand(3, 9); const x = BC.x + Math.cos(a) * q, z = BC.z + Math.sin(a) * q; shock(V(x, BY, z), 1.6, FIRE, 0.9); after(0.7, () => { if (!boss) return; const p = prop('pot', x, z, { zone: 'a7' }); p.pos.y = BY + 9; p.st = 'launched'; }); }
  if (b.phase > 1 && b.add <= 0) { b.add = b.phase === 3 ? 13 : 16; if (foes.length < 3) { spawn('husk', -8, -186); spawn(b.phase === 3 ? 'lantern' : 'husk', 8, -186); } }
  for (const h of b.hands) stepHand(h, dt);
  if (!b.exposed && b.hands.every(h => h.st === 'pinned')) { b.exposed = true; b.exT = 7.5; b.hands.forEach(h => h.t = 99); sound.play('roar'); G.shake = 0.8; G.slow = 0.5; title('Mask exposed', 'Cut it down'); }
}
function stepHand(h, dt) {
  h.t -= dt; const p = h.pos, to = (x, y, z, k) => { p.x = damp(p.x, x, k, dt); p.y = damp(p.y, y, k, dt); p.z = damp(p.z, z, k, dt); }, idle = V(h.side * 8.5, BY + 5 + Math.sin(G.t * 1.4 + h.i * 2) * 0.5, -199);
  if (h.st === 'hover') to(idle.x, idle.y, idle.z, 3); else if (h.st === 'return') { to(idle.x, idle.y, idle.z, 4); if (h.t <= 0) h.st = 'hover'; }
  else if (h.st === 'aim') { if (h.t > 0.28) to(P.pos.x, BY + 6, P.pos.z, 9); if (!h.mk || G.t - h.mk > 0.3) { h.mk = G.t; shock(V(p.x, BY, p.z), 3.1, TEAL, 0.34, 1.6); } if (h.t <= 0) { h.st = 'slam'; h.t = 0.13; h.y0 = p.y; } }
  else if (h.st === 'slam') { p.y = lerp(BY, h.y0, clamp(h.t / 0.13, 0, 1)); if (h.t <= 0) { p.y = BY; p.x = clamp(p.x, -11, 11); h.st = 'rest'; h.t = boss.phase === 3 ? 2.7 : 3.4; G.shake = 0.75; sound.play('boom'); shock(p, 4.6, 0xffc090, 0.45, 3); spark(p, 0xb09d7e, { n: 40, sp: 10, up: 2, s: 0.5, pow: 0.7 }); if (flat(p, P.pos) < 3) hurtMe(1, p); for (const f of [...foes]) if (flat(p, f.pos) < 3) hurtFoe(f, 4, V(), 'Crush'); for (const q of [...props]) if (q.type === 'pot' && flat(p, q.pos) < 2.4) boom(q); tip('hand'); } }
  else if (h.st === 'rest') { if (h.t <= 0) { h.st = 'return'; h.t = 0.9; } }
  else if (h.st === 'sweepGo') { to(h.side * 14.5, BY + 0.1, h.z, 7); if (!h.mk || G.t - h.mk > 0.2) { h.mk = G.t; for (let x = -13; x < 14; x += 2) spark(V(x, BY + 0.2, h.z), TEAL, { sp: 0.3, g: -1, l: 0.4, s: 0.3 }); } if (h.t <= 0) { h.st = 'sweep'; sound.play('dash'); } }
  else if (h.st === 'sweep') { const x0 = p.x; p.x += h.dir * 17 * dt; spark(p, 0xb09d7e, { n: 2, sp: 4, up: 2, pow: 0.7, s: 0.4 }); if (Math.abs(p.x - P.pos.x) < 1.9 && Math.abs(p.z - P.pos.z) < 1.9) hurtMe(1, p); for (const l of lines) if (segDist(p, l.a.pos, l.b.pos) < 1.2 || ((l.a.pos.x - x0) * (l.a.pos.x - p.x) < 0 && Math.abs(l.a.pos.x - l.b.pos.x) < 2 && p.z > Math.min(l.a.pos.z, l.b.pos.z) && p.z < Math.max(l.a.pos.z, l.b.pos.z))) { h.st = 'rest'; h.t = 6; l.t = 99; G.shake = 0.7; sound.play('slam'); shock(p, 4, RED); style('Trip'); break; } if (Math.abs(p.x) > 15) { h.st = 'return'; h.t = 0.9; } }
  else if (h.st === 'pinned') { const q = h.post.pos; to(q.x - Math.sign(q.x) * 1.4, BY + Math.abs(Math.sin(G.t * 16)) * 0.12, q.z, 12); strand(h.rib, V(q.x, q.y + 2.3, q.z), V(p.x, p.y + 0.9, p.z), 0, 0.09, 0.02); if (h.t <= 0) { h.st = 'return'; h.t = 1; h.rib.dispose(); h.rib = null; } }
  h.g.position.copy(p); h.g.rotation.set(h.st === 'hover' || h.st === 'return' ? 0.5 : 0, h.st.startsWith('sweep') ? h.dir * 1.57 : 0, 0); h.g.userData.ring.visible = ['rest', 'pinned'].includes(h.st); h.g.userData.ring.scale.setScalar(1 + Math.sin(G.t * 9) * 0.14);
}
function winBoss() {
  boss.on = false; boss.hp = 0; held = null; [...foes].forEach(kill); sound.mood = 0; sound.play('roar'); $('boss').hidden = true; G.cine = { t: 0, len: 5.2, f: t => { G.slow = 0.1; if (!G.cine.n || t - G.cine.n > 0.22) { G.cine.n = t; const p = boss.m.g.position.clone().add(V(rand(-3, 3), rand(-3, 4), 2)); spark(p, RED, { n: 40, sp: 12, s: 0.5, l: 1 }); shock(p, 5, RED); sound.play(t > 3.2 ? 'boom' : 'hit'); G.shake = 0.5; } boss.m.g.position.y -= t * 0.03; boss.m.g.rotation.z += 0.0016 * t; camera.position.lerp(V(-5, BY + 3, -184), 0.02); look.lerp(boss.m.g.position, 0.1); }, end: () => { endBossModel(); save.done = true; save.cp = null; store(); endScreen(); } };
}

// ---- story flow
const ENC = {
  a1: { waves: [['husk', 'husk'], ['husk', 'husk', 'husk']], done: () => openGate('g1') },
  a3: { waves: [['husk', 'husk', 'lantern'], ['guard', 'husk', 'husk'], ['guard', 'guard', 'lantern']], done: () => boonPick(() => { props.filter(p => p.locked && p.type === 'post').forEach(unlock); say('The road north is gone. The old anchors still hold.'); }) },
  a5: { waves: [['ram'], ['ram', 'husk', 'husk', 'lantern']], done: () => { crate.locked = plate.locked = false; tip('crate'); } },
  a6: { waves: [['husk', 'husk', 'husk', 'lantern'], ['guard', 'ram', 'husk'], ['guard', 'guard', 'ram', 'lantern']], done: () => boonPick(() => openGate('g3')) } };
const AT = { a1: ['The Snapped Bridge', 'The Frayed were people once. Cut them loose.'], a2: ['The Cold Garden', 'Fire will follow a thread anywhere.'], a3: ['Shieldbearer Court', 'Their shields are only tied on.'], a5: ['The Ram Steps', 'They never look down.'], a6: ['The Unravelling', 'Everything you have learned, all at once.'], a7: ['', ''] };
let here = 'a0', enc = null;
const zone = () => { for (const a of ['a1', 'a2', 'a3', 'a5', 'a6', 'a7']) { const q = area(a); if (q.t === 'circ' ? flat(q, P.pos) < q.r - 0.6 : P.pos.z < q.z1 - 0.8 && P.pos.z > q.z0 + 0.5 && Math.abs(P.pos.x) < q.x1) return a; } return null; };
const order = ['a0', 'a1', 'a2', 'a3', 'a5', 'a6', 'a7'];
function enter(id) { here = id; if (order.indexOf(id) > order.indexOf(G.cp || 'a0')) { G.cp = id; if (id !== 'a1') P.hp = Math.min(P.max, P.hp + 3); save.cp = { id, boons: [...G.boons], score: G.score, deaths: G.deaths, clock: G.clock }; store(); if (id === 'a6') P.hp = P.max; if (id === 'a7') P.hp = P.max; hud(); sound.play('heal'); shrines[id].userData.spool.material.color.set(RED).multiplyScalar(1.1); if (AT[id][0]) title(...AT[id]); }
  if (ENC[id] && !G.cleared.has(id)) { enc = { id, w: -1, wait: 0.9 }; sound.mood = 1; } if (id === 'a7' && !boss) { pots('a7'); startBoss(); } if (id === 'a2') tip('fire'); }
function waveSpots(id, n) { const a = area(id), out = []; for (let i = 0; i < n; i++) { let p; for (let k = 0; k < 30; k++) { const t = rand(6.28), r = a.r * rand(0.35, 0.78); p = [a.x + Math.cos(t) * r, a.z + Math.sin(t) * r]; if (Math.hypot(p[0] - P.pos.x, p[1] - P.pos.z) > 5 && !solids.some(s => Math.hypot(p[0] - s.x, p[1] - s.z) < s.r + 1) && out.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 2)) break; } out.push(p); } return out; }
function stepStory(dt) {
  const z = zone(); if (z && z !== here && !G.cine) { if (!(enc && order.indexOf(z) < order.indexOf(enc.id))) enter(z); }
  if (enc) { if (!foes.length) { enc.wait -= dt; if (enc.wait <= 0) { enc.w++; const E = ENC[enc.id]; if (enc.w >= E.waves.length) { G.cleared.add(enc.id); const id = enc.id; enc = null; sound.mood = 0; sound.play('gate'); G.slow = 0.4; E.done(id); } else { const s = waveSpots(enc.id, E.waves[enc.w].length); E.waves[enc.w].forEach((t, i) => spawn(t, ...s[i])); enc.wait = 1; if (enc.id === 'a1') tip('slam'); if (enc.id === 'a3' && enc.w === 1) tip('shield'); if (enc.id === 'a3' && enc.w === 0) tip('pot'); if (enc.id === 'a5') tip('line'); } } } }
  if (!G.cleared.has('a2') && fires.every(f => f.fire)) { G.cleared.add('a2'); after(0.6, () => { openGate('g2'); openGate('g5'); }); }
  if (plate.solved && !G.cleared.has('br')) { G.cleared.add('br'); after(0.5, () => { area('b2').off = false; world.bridge.visible = true; world.bridge.position.y = -6; G.rise = 1; sound.play('gate'); G.shake = 0.5; }); }
  if (G.rise > 0) { G.rise -= dt; world.bridge.position.y = -6 * Math.max(0, G.rise) ** 2; }
}
function resetWorld(upto) {
  [...foes].forEach(kill); links.forEach(l => l.rib.dispose()); links = []; lines.forEach(l => l.rib.dispose()); lines = []; shots.forEach(s => scene.remove(s.g)); shots = []; drops.forEach(d => scene.remove(d.g)); drops = []; ghosts.forEach(g => scene.remove(g)); ghosts = []; timers = []; props.filter(p => p.temp).forEach(kill); endBossModel(); enc = null; held = null; G.cine = null; G.cleared = new Set(); $('cut').classList.remove('on'); P.knot = null; Object.keys(POTS).forEach(pots);
  const i = order.indexOf(upto), past = id => order.indexOf(id) < i; for (const id of ['a1', 'a2', 'a3', 'a5', 'a6']) if (past(id)) G.cleared.add(id);
  for (const b of blockers) { const open = { g1: past('a1'), g2: past('a2'), g5: past('a2'), g3: past('a6') }[b.id]; b.on = !open; b.a = open ? 0 : 1; b.g.visible = !open; }
  fires.forEach((f, k) => { const on = k === 0 || past('a2'); f.fire = on; f.g.userData.flame.visible = on; });
  props.filter(p => p.type === 'post' && [-90, -100].includes(p.pos.z)).forEach(p => { if (past('a3')) unlock(p); else { p.locked = true; p.g.userData.ring.material.color.setRGB(0.12, 0.05, 0.08); } });
  crate.pos.copy(crate.home); crate.st = 'idle'; crate.locked = plate.locked = true; plate.solved = false; area('b2').off = !past('a5'); world.bridge.visible = past('a5'); world.bridge.position.y = 0; if (past('a5')) G.cleared.add('br');
}
function place(id) { const [x, z] = id === 'e0' ? [170, -56] : SPOTS[id]; P.pos.set(x, heightAt(x, z), z); P.vel.set(0, 0, 0); P.st = 'idle'; P.stT = 0; P.hp = P.max; P.face = Math.PI; P.inv = 1; hero.reset = true; camSnap = true; }
let camSnap = true;
function begin(kind, cont) {
  sound.start(); G.kind = kind; Object.assign(G, { score: 0, mult: 1, uses: [], used: new Set(), ult: 0, deaths: 0, clock: 0, boons: new Set(), wave: 0, cp: 'a0', done: new Set() }); let id = 'a0';
  if (cont && save.cp) { id = save.cp.id; Object.assign(G, { score: save.cp.score || 0, deaths: save.cp.deaths || 0, clock: save.cp.clock || 0, boons: new Set(save.cp.boons), cp: id, done: new Set(['move', 'zip', 'slam']) }); }
  resetWorld(id); here = 'a0'; if (kind === 'endless') { place('e0'); G.done = new Set(['move']); G.next = 1.6; here = 'e0'; sound.mood = 1; title('The Endless Loom', 'Mix your moves. Survive.'); } else { place(id); sound.mood = 0; if (id === 'a0') { title('The world was one cloth', 'Someone pulled the thread.'); after(4.2, () => tip('move')); } }
  G.mode = 'play'; show(null); hud(); $('hud').hidden = false; boonIcons();
}
function retry() { if (G.kind === 'endless') return begin('endless'); const d = G.deaths; resetWorld(G.cp); here = 'a0'; place(G.cp); G.mult = 1; G.deaths = d; G.mode = 'play'; show(null); hud(); }

// ---- endless
function stepEndless(dt) { if (foes.length) return; G.next -= dt; if (G.next > 0) return; if (G.wave && G.wave % 2 === 0 && G.offer !== G.wave && G.boons.size < BOONS.length) { G.offer = G.wave; G.next = 1; boonPick(() => {}); return; }
  G.wave++; G.next = 1.4; pots('e0'); if (G.wave > 1) { P.hp = Math.min(P.max, P.hp + 1); } const w = G.wave, cost = { husk: 1, lantern: 2, guard: 3, ram: 4 }; let b = 2 + w * 1.6; const list = []; while (b >= 1 && list.length < 10) { const o = Object.keys(cost).filter(k => cost[k] <= b && (w > 1 || k === 'husk') && (w > 2 || k !== 'guard') && (w > 3 || k !== 'ram')); const k = o[Math.floor(rand(o.length))]; list.push(k); b -= cost[k]; }
  const s = waveSpots('e0', list.length); list.forEach((k, i) => { const e = spawn(k, ...s[i]); if (e && w > 6) e.hp = e.max = Math.ceil(e.hp * (1 + (w - 6) * 0.12)); }); title('Wave ' + w, ''); sound.mood = w % 5 === 0 ? 2 : 1; hud(); }
function endlessOver() { G.mode = 'end'; const nb = G.score > save.best; save.best = Math.max(save.best, G.score); save.bestWave = Math.max(save.bestWave, G.wave); store(); $('endh').textContent = 'Wave ' + G.wave; $('endp').textContent = nb ? 'New best score.' : 'Best score: ' + save.best.toLocaleString(); stats([['Score', G.score.toLocaleString()], ['Different moves', G.used.size], ['Upgrades', G.boons.size]]); $('again').textContent = 'Run it back'; show('end'); }
function endScreen() { G.mode = 'end'; sound.mood = 0; const m = Math.floor(G.clock / 60), s = String(Math.floor(G.clock % 60)).padStart(2, '0'); const pts = (G.clock < 720) + (G.deaths === 0) + (G.deaths < 4) + (G.used.size >= 9); $('endh').textContent = ['Frayed', 'Mended', 'Tightly woven', 'Silk', 'Unbreakable'][pts]; $('endp').textContent = 'The Loomkeeper falls, and the world holds together. For now, you are the thread.'; stats([['Time', m + ':' + s], ['Falls', G.deaths], ['Different moves', G.used.size], ['Score', G.score.toLocaleString()]]); $('again').textContent = 'Try the Endless Loom'; show('end'); }
const stats = l => $('stats').replaceChildren(...l.map(([a, b]) => { const d = document.createElement('div'), x = document.createElement('b'), y = document.createElement('span'); x.textContent = b; y.textContent = a; d.append(x, y); return d; }));

// ---- upgrades: every one changes what the thread does
const BOONS = [
  ['third', 'Third Strand', 'Every snap drags in the nearest extra enemy.', 'M8 40 32 24 56 40M32 24V8'], ['ember', 'Ember Spool', 'Your threads set enemies on fire.', 'M32 6c4 12 16 16 16 32a16 16 0 0 1-32 0c0-8 6-10 8-18 4 4 6 8 6 12 4-8 4-16 2-26z'], ['comet', 'Comet Landing', 'Zips land with a blast that throws enemies.', 'M10 10 40 40M20 8l22 22M8 20l22 22M44 44m-10 0a10 10 0 1 0 20 0 10 10 0 1 0-20 0'],
  ['reel', 'Long Cut', 'Slash while threaded to an enemy to cut them from any distance.', 'M6 54 54 6M40 6h14v14M14 34l16 16'], ['decoy', 'Loaded Bobbin', 'Dashing drops a bobbin that explodes.', 'M16 10h32M16 54h32M22 10v44M42 10v44M22 22h20M22 32h20M22 42h20'], ['double', 'Double Knot', 'Slammed pairs bounce apart and slam again.', 'M8 32h18M56 32H38M20 24l8 8-8 8M44 24l-8 8 8 8M32 12v40']];
const icon = p => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${p}"/></svg>`;
let boonThen = null;
function boonPick(then) { const l = BOONS.filter(b => !G.boons.has(b[0])).sort(() => rand() - 0.5).slice(0, 3); if (!l.length) return then(); after(0.8, () => { G.mode = 'boon'; boonThen = then; letGo(); $('cards').innerHTML = l.map((b, i) => `<button data-b="${b[0]}">${icon(b[3])}<b>${b[1]}</b><span>${b[2]}</span></button>`).join(''); show('boon'); }); }
$('cards').onclick = e => { const b = e.target.closest('button'); if (!b) return; G.boons.add(b.dataset.b); sound.play('gate'); boonIcons(); show(null); G.mode = 'play'; const f = boonThen; boonThen = null; f?.(); hud(); };
const boonIcons = () => $('boons').innerHTML = BOONS.filter(b => G.boons.has(b[0])).map(b => `<i title="${b[1]}">${icon(b[3])}</i>`).join('');

// ---- words on screen
const K = touch ? { thread: 'Tap', pull: 'Tap it again to pull', dash: 'Dash', move: 'Drag anywhere to move' } : { thread: 'Right-click', pull: 'E pulls', dash: 'Space', move: 'WASD to move' };
const TIPS = {
  move: ['move', K.move + '.'], zip: ['zip', touch ? 'Tap the glowing post, then tap it again to zip across.' : 'Aim at the glowing post and press E to zip across.'], slam: ['slam', `${K.thread} an enemy, then ${K.thread.toLowerCase()} a post or another enemy. They snap together.`],
  fire: ['a2', `${K.thread} the burning brazier, then a cold one. Fire travels down the thread. Light both.`], pot: ['potx', `Clay pots explode. ${K.thread} one, then ${K.thread.toLowerCase()} an enemy.`], shield: ['strip', touch ? 'Shields block your blade. Tap a shieldbearer twice to rip the shield off.' : 'Shields block your blade. Press E on a shieldbearer to rip the shield off.'],
  line: ['trip', `${K.thread} one post, then another, to string a tripwire. Rams fall over it.`], crate: ['br', `${K.thread} the crate in the west, then the stone plate in the east.`], boss: ['pin', 'Dodge the hands. When one lands, its ring glows.'], hand: ['pin', `${K.thread} the glowing hand, then a post, to pin it. Pin both.`] };
let tipT = 0; G.done = new Set();
function tip(k) { const [d, s] = TIPS[k]; if (G.done.has(d) || G.cleared?.has(d)) return; G.hint = d; tipT = 13; $('tip').textContent = s; $('tip').classList.add('on'); }
function did(d) { if (G.done.has(d)) return; G.done.add(d); if (d === 'move' && G.kind === 'story' && here === 'a0') after(1.2, () => tip('zip')); }
let ttT = 0; function title(a, b) { $('ta').textContent = a; $('tb').textContent = b; const t = $('ttl'); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); ttT = 4.4; }
const say = s => title('', s);
function hud() { $('hp').innerHTML = Array.from({ length: P.max }, (_, i) => `<i class="${i < P.hp ? '' : 'off'}"></i>`).join(''); $('hp').setAttribute('aria-label', `Health ${Math.max(0, P.hp)} of ${P.max}`); $('wave').textContent = G.kind === 'endless' && G.wave ? 'Wave ' + G.wave : ''; }
function show(id) { for (const s of document.querySelectorAll('.panel')) s.hidden = s.id !== id; document.body.classList.toggle('play', !id); if (id) { if (id === 'title') $('hud').hidden = true; if (!touch) document.querySelector(`#${id} button`)?.focus({ preventScroll: true }); } }

const rA = $('retA'), rB = $('retB');
function reticle(el, e, label, sub) { if (!e) { el.hidden = true; return; } const s = screen(aim(e)); if (s.z > 1) { el.hidden = true; return; } el.hidden = false; el.style.transform = `translate(${s.x}px,${s.y}px)`; el.children[1].textContent = label || ''; }
function frameHud(dt) {
  if (G.multT > 0) { G.multT -= dt; if (G.multT <= 0) { G.mult = 1; G.uses = []; $('style').classList.remove('on'); } }
  if (tipT > 0) { tipT -= dt; if (tipT <= 0 || G.done.has(G.hint) || G.cleared?.has(G.hint)) { tipT = 0; $('tip').classList.remove('on'); } } if (ttT > 0) { ttT -= dt; if (ttT <= 0) $('ttl').classList.remove('on'); }
  const live = G.mode === 'play' && !G.cine; reticle(rA, live && held, hover && hover !== held ? '' : pullVerb(held || {}) + (touch ? '' : ' (E)')); if (live && held && !pullVerb(held)) rA.hidden = true;
  const hv = live && hover && hover !== held && (!touch || input.pad) ? hover : null; reticle(rB, hv, hv ? (held ? verb(held, hv) : hv.type === 'post' ? 'Zip (E)' : hv.type === 'guard' && hv.shielded ? 'Strip shield (E)' : '') : '');
  $('score').textContent = G.score.toLocaleString(); $('ult').style.setProperty('--u', G.ult + '%'); $('ult').classList.toggle('full', G.ult >= 100);
}

// ---- input
const input = { mx: 0, mz: 0, x: innerWidth / 2, y: innerHeight / 2, mouse: false, keys: new Set(), pad: false };
const ray = new THREE.Raycaster(), pl = new THREE.Plane(V(0, 1, 0), 0), gp = V();
function ground() { ray.setFromCamera(new THREE.Vector2(input.x / innerWidth * 2 - 1, 1 - input.y / innerHeight * 2), camera); pl.constant = -P.pos.y - 0.6; return ray.ray.intersectPlane(pl, gp); }
addEventListener('contextmenu', e => e.preventDefault());
let stick = null;
const nub = $('stick');
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') { input.mouse = true; input.x = e.clientX; input.y = e.clientY; if (e.button === 0) slash(); else if (e.button === 2) { hover = pick(input.x, input.y, 95); thread(hover); } return; }
  input.mouse = false; const p = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; if (!stick) { stick = p; canvas.setPointerCapture?.(e.pointerId); } else tapAt(e.clientX, e.clientY); });
const tapAt = (x, y) => { const e = pick(x, y, 80); if (e || held) thread(e); };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { input.mouse = true; input.x = e.clientX; input.y = e.clientY; return; } if (stick && e.pointerId === stick.id) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy); if (d > 11) stick.moved = true; if (stick.moved) { const m = Math.min(1, d / 52); input.jx = dx / d * m; input.jz = dy / d * m; nub.hidden = false; nub.style.transform = `translate(${stick.x}px,${stick.y}px)`; nub.firstElementChild.style.transform = `translate(${dx / d * m * 44}px,${dy / d * m * 44}px)`; } } });
const lift = e => { if (stick && e.pointerId === stick.id) { if (!stick.moved && performance.now() - stick.t < 350 && e.type === 'pointerup') tapAt(e.clientX, e.clientY); stick = null; input.jx = input.jz = 0; nub.hidden = true; } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
const code = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', e => { if (code[e.code]) { input.keys.add(code[e.code]); if (G.mode === 'play') e.preventDefault(); } if (e.repeat) return;
  if (G.mode === 'play') { if (['Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) { e.preventDefault(); dash(); } else if (e.code === 'KeyE') pull(); else if (e.code === 'KeyF') thread(hover); else if (e.code === 'KeyJ') slash(); else if (e.code === 'KeyQ') ult(); }
  else if (G.mode === 'boon' && /Digit[123]/.test(e.code)) $('cards').children[e.code.slice(5) - 1]?.click();
  if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code === 'KeyM') { sound.mute(!muted); $('snd').textContent = muted ? 'Sound off' : 'Sound on'; } });
addEventListener('keyup', e => input.keys.delete(code[e.code]));
addEventListener('blur', () => { input.keys.clear(); if (G.mode === 'play' && !window.__snapTest) pause(); });
document.addEventListener('visibilitychange', () => sound.pause(document.hidden));
for (const [id, f] of [['bS', slash], ['bD', dash], ['bP', () => pull(held || pickDir(P.face))], ['ult', ult]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); });
let gpPrev = [];
function pads() { const p = navigator.getGamepads?.()[0]; if (!p) { input.pad = false; return null; } const dz = v => Math.abs(v) < 0.18 ? 0 : v, b = p.buttons.map(q => q.pressed), hit = i => b[i] && !gpPrev[i], out = { x: dz(p.axes[0]), z: dz(p.axes[1]), ax: dz(p.axes[2] || 0), az: dz(p.axes[3] || 0) }; if (out.x || out.z || b.some(Boolean)) { input.pad = true; input.mouse = false; }
  if (G.mode === 'play') { if (hit(2)) slash(); if (hit(0)) dash(); if (hit(3)) pull(); if (hit(1)) ult(); if (hit(7) || hit(5)) thread(hover); } if (hit(9)) pause(); gpPrev = b; return out; }
function readInput() { const g = pads(), k = input.keys; let x = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0) + (input.jx || 0) + (g?.x || 0), z = (k.has('d') ? 1 : 0) - (k.has('u') ? 1 : 0) + (input.jz || 0) + (g?.z || 0); const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } input.mx = x; input.mz = z;
  if (input.pad) hover = pickDir(g && (g.ax || g.az) ? Math.atan2(g.ax, g.az) : P.face, held); else if (input.mouse) hover = pick(input.x, input.y, 95); else hover = touch ? null : pickDir(P.face, held); }
function pause() { if (G.mode === 'play') { G.mode = 'pause'; show('pause'); } else if (G.mode === 'pause') { G.mode = 'play'; show(null); } }

// ---- camera
const look = V(0, 1.6, -6), camAt = V(), off = V();
function stepCamera(dt) {
  const tall = clamp(1.25 - camera.aspect, 0, 0.8), k = 1 + tall * 0.62;
  if (G.mode === 'title') { const t = G.t * 0.12; camera.position.set((tall ? 0.5 : -1.5) + Math.sin(t) * 0.3, 1.2 + Math.sin(t * 1.3) * 0.1 + tall * 0.3, 8 + tall * 1.2); look.set(tall ? 0.1 : -0.6, tall ? 1.1 : 2.3, -4); camera.lookAt(look); camera.fov = damp(camera.fov, tall ? 60 : 46, 4, dt); camera.updateProjectionMatrix(); return; }
  if (G.cine) { camera.fov = damp(camera.fov, 52, 4, dt); camera.updateProjectionMatrix(); camera.lookAt(look); return; }
  const big = boss?.on || here === 'e0', f = P.pos.clone(); if (foes.length && !boss) { const c = V(); let n = 0; for (const e of foes) if (flat(e.pos, P.pos) < 14) { c.add(e.pos); n++; } if (n) f.lerp(c.divideScalar(n), 0.2); } if (boss?.on) f.lerp(V(BC.x, BY, BC.z), 0.3); if (held) f.lerp(held.pos, 0.12);
  off.set(0, boss?.on ? 9.4 : big ? 11 : 9.2, boss?.on ? 16.5 : big ? 14 : 12.4).multiplyScalar(k); const s = camSnap ? 1 : 1 - Math.exp(-5.5 * dt); camAt.lerp(f, s); camera.position.lerp(V(camAt.x + off.x, camAt.y + off.y, camAt.z + off.z), camSnap ? 1 : 1 - Math.exp(-9 * dt)); look.lerp(V(camAt.x, camAt.y + (boss?.on ? 2.6 : 1), camAt.z - (boss?.on ? 4.5 : 2.6)), camSnap ? 1 : 1 - Math.exp(-9 * dt)); camSnap = false;
  camera.fov = damp(camera.fov, (tall ? 58 : 50) + (P.st === 'zip' || P.st === 'dash' ? 6 : 0) - (G.slow > 0 ? 3 : 0) - (P.st === 'ult' ? 8 : 0), 8, dt); camera.updateProjectionMatrix(); camera.lookAt(look);
  if (G.shake > 0.01 && save.shake) { const q = G.shake * G.shake * 0.55; camera.position.x += rand(-q, q); camera.position.y += rand(-q, q); camera.rotation.z += rand(-q, q) * 0.03; } }

// ---- frame
export function step(raw) {
  readInput(); G.t += raw; time.value = G.t; G.shake = Math.max(0, G.shake - raw * 2.2); const u = grade.uniforms; u.hurt.value = damp(u.hurt.value, G.mode === 'play' && P.hp <= 1 && P.hp > 0 ? 0.35 : 0, 5, raw); u.kick.value = damp(u.kick.value, G.stop > 0 ? 1 : 0, 14, raw); u.focus.value = damp(u.focus.value, G.slow > 0 || P.st === 'ult' ? 1 : 0, 9, raw);
  let dt = raw; if (G.stop > 0) { G.stop -= raw; dt = raw * 0.04; } else if (G.slow > 0) { G.slow -= raw; dt = raw * 0.38; } const run = G.mode === 'play' || G.mode === 'title' || G.mode === 'end' || G.mode === 'dead';
  if (run) { if (G.cine) { const c = G.cine; c.t += raw; c.f(c.t); if (c.t >= c.len) { G.cine = null; c.end(); } }
    stepPlayer(dt); if (G.mode === 'play') { G.clock += raw; for (const f of [...foes]) if (f.alive) stepFoe(f, dt); stepLinks(dt); stepLines(dt); if (!G.cine || boss) { for (const t of [...timers]) { t.t -= dt; if (t.t <= 0) { timers.splice(timers.indexOf(t), 1); t.f(); } } } if (P.st !== 'dead' && G.mode === 'play') G.kind === 'story' ? stepStory(dt) : stepEndless(dt); } if (boss) stepBoss(dt); stepProps(dt); fx(dt);
    if (rand() < 0.35) spark(V(camera.position.x + rand(-14, 14), P.pos.y + rand(3, 8), camera.position.z - rand(8, 28)), 0xe8a83a, { sp: 0.8, g: 0.7, l: 4, s: 0.13, d: 0.4, pow: 0.9 }); }
  stepCamera(raw); frameHud(raw); $('hud').classList.toggle('cine', !!G.cine);
}
let last = 0; function loop(t) { requestAnimationFrame(loop); if (window.__snapTest) return; const raw = (t - last) / 1000; last = t; watchSpeed(raw); step(clamp(raw, 0.001, 0.034)); draw(P.pos); }

// ---- menus
G.cleared = new Set(); $('go').onclick = () => begin('story', !!save.cp); $('new').onclick = () => { save.cp = null; store(); begin('story'); }; $('endless').onclick = () => begin('endless'); $('retry').onclick = retry; $('resume').onclick = pause;
const home = () => { resetWorld('a0'); place('a0'); G.mode = 'title'; G.kind = 'story'; menu(); show('title'); sound.mood = 0; }; for (const b of document.querySelectorAll('.home')) b.onclick = home;
$('again').onclick = () => begin('endless'); $('snd').onclick = () => { sound.mute(!muted); $('snd').textContent = muted ? 'Sound off' : 'Sound on'; }; $('shk').onclick = () => { save.shake = !save.shake; store(); $('shk').textContent = save.shake ? 'Shake on' : 'Shake off'; }; $('shk').textContent = save.shake ? 'Shake on' : 'Shake off'; $('pz').onclick = pause;
function menu() { $('go').textContent = save.cp ? 'Continue' : 'Begin'; $('new').hidden = !save.cp; $('besttxt').textContent = save.best ? `Best: wave ${save.bestWave}, ${save.best.toLocaleString()} points` : 'Open from the start. Fight wave after wave for a high score.'; }
document.body.classList.toggle('touch', touch); place('a0'); menu(); hud(); show('title'); $('load').remove();
window.__snap = { G, P, hero, input, step, draw: () => draw(P.pos), begin, thread, pull, slash, dash, ult, spawn, targets, screen, heightAt, get foes() { return foes; }, get props() { return props; }, get boss() { return boss; }, get lines() { return lines; }, get held() { return held; }, camera, scene, bossHurt, place, resetWorld };
requestAnimationFrame(t => { last = t; loop(t); });
