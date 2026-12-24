// All the rules. No drawing in here, so robots can play it in Node.
import { C, CAST, TYPES, DOORS, NOTES } from './config.js'
import { buildMap, inRoom, route, zoneOf } from './map.js'

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v

export function newShift({ seed = 1, level = 1, up = {} } = {}) {
  const map = buildMap(up)
  const S = {
    seed, level, up, map, R: rng(seed), t: 0, over: false, why: '', cash: 0, stars: 5, ev: [], guests: [], nid: 1, doors: null, bus: 0, hired: 0, brew: 0,
    me: mkLine(map.spawn.x, map.spawn.z + 1), rv: null, input: { x: 0, z: 0 },
    stat: { housed: 0, max: 0, broke: 0, lost: 0, cut: 0, stolen: 0, swing: 0, spawned: 0, dup: 0, merged: 0, hired: 0, earned: 0, repairs: 0 }, notes: [],
  }
  rollDoors(S)
  return S
}
function mkLine(x, z) { return { x, z, vx: 0, vz: 0, nodes: [], g: [], path: [{ x, z }], face: 1, gate: null, cool: 0, room: null, mult: 1 } }
function rollDoors(S) { const k = Object.keys(DOORS), a = k.splice(S.R() * k.length | 0, 1)[0], b = k[S.R() * k.length | 0]; S.doors = [a, b]; S.ev.push({ e: 'doors' }) }

function addGuest(S, type, x, z, st = 'wait') {
  const g = { id: S.nid++, type, x, z, vx: 0, vz: 0, st, line: null, pat: 1, pay: 1, vip: 0, gated: false, far: 0, ph: S.R() * 6.28, hx: x, hz: z, age: 0 }
  S.guests.push(g); return g
}
function busArrives(S, n) {
  n = Math.round(n * (1 + (S.level - 1) * 0.13) * (S.up.bus ? 1.5 : 1))
  n = Math.min(n, C.maxGuests - S.guests.length)
  for (let i = 0; i < n; i++) {
    // the first bus only brings three kinds, so there is less to learn at once
    const pool = S.level === 1 && S.bus === 0 ? ['viking', 'grandma', 'disco'] : TYPES
    const a = S.R() * 6.28, r = Math.sqrt(S.R()) * Math.min(5, 2 + n * .12)
    const g = addGuest(S, pool[S.R() * pool.length | 0], (S.R() - .5) * 3, 16.5 + S.R())
    g.hx = clamp(Math.cos(a) * r * 1.35, -8, 8); g.hz = clamp(8.6 + Math.sin(a) * r * .75, 4.4, 12.8); g.arrive = 1
    S.stat.spawned++
  }
  S.bus++; S.ev.push({ e: 'bus', n })
}
const mobBonus = n => C.bonus.find(b => n >= b[0])[1]
export { mobBonus }

function hitWalls(S, o, r, bounce = 0) {
  let hit = false
  for (const w of S.map.walls) {
    const cx = clamp(o.x, w.x0, w.x1), cz = clamp(o.z, w.z0, w.z1); let dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz
    if (d2 >= r * r) continue
    hit = true
    if (d2 < 1e-9) { // inside a wall: leave by the nearest side
      const s = [[o.x - w.x0, -1, 0], [w.x1 - o.x, 1, 0], [o.z - w.z0, 0, -1], [w.z1 - o.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]
      o.x += s[1] * (s[0] + r); o.z += s[2] * (s[0] + r); dx = s[1]; dz = s[2]
    } else { const d = Math.sqrt(d2); dx /= d; dz /= d; o.x = cx + dx * r; o.z = cz + dz * r }
    if (o.vx !== undefined) { const vn = o.vx * dx + o.vz * dz; if (vn < 0) { o.vx -= dx * vn * (1 + bounce); o.vz -= dz * vn * (1 + bounce) } }
  }
  return hit
}
function breakProp(S, p, g) {
  p.ok = false; const cost = p.cost * (S.up.carts ? 2 : 1), paid = Math.min(S.cash, cost)
  S.cash -= paid; S.stat.repairs += paid; S.stat.broke++; S.stars -= C.starBreak
  S.ev.push({ e: 'break', p, vx: g.vx, vz: g.vz, cost: paid })
}
function hitProps(S, o, r, breaks, g) {
  for (const p of S.map.props) if (p.ok) {
    const dx = o.x - p.x, dz = o.z - p.z, d = hyp(dx, dz), m = r + p.r
    if (d >= m) continue
    if (breaks) { breakProp(S, p, g); continue }
    const n = d || 1; o.x = p.x + dx / n * m; o.z = p.z + dz / n * m
    if (o.vx !== undefined) { const vn = (o.vx * dx + o.vz * dz) / n; if (vn < 0) { o.vx -= dx / n * vn; o.vz -= dz / n * vn } }
  }
}
function join(S, L, g) { g.st = 'line'; g.line = L; g.far = 0; g.arrive = 0; L.g.push(g); if (L === S.me) { S.ev.push({ e: 'join', g, n: L.g.length }); S.stat.max = Math.max(S.stat.max, L.g.length) } }
function drop(L, g) { const i = L.g.indexOf(g); if (i >= 0) L.g.splice(i, 1); g.line = null }
function remove(S, g) { if (g.line) drop(g.line, g); g.st = 'gone' }

function moveLeader(S, L, ix, iz, speed) {
  const slide = L === S.me && S.up.bumper, il = hyp(ix, iz); if (il > 1) { ix /= il; iz /= il }
  const a = C.leader.accel * (slide ? (il < .05 ? .22 : .7) : 1) * C.step
  const tx = ix * speed - L.vx, tz = iz * speed - L.vz, d = hyp(tx, tz), k = d > a ? a / d : 1
  L.vx += tx * k; L.vz += tz * k; L.x += L.vx * C.step; L.z += L.vz * C.step
  hitWalls(S, L, C.leader.r); if (L === S.me) { hitProps(S, L, C.leader.r, false, L); if (L.z > 13.4) L.z = 13.4 }
  if (Math.abs(L.vx) > .6) L.face = L.vx > 0 ? 1 : -1
  const p = L.path[0]; if (hyp(L.x - p.x, L.z - p.z) > .16) { L.path.unshift({ x: L.x, z: L.z }); if (L.path.length > 260) L.path.pop() }
}
function moveLine(S, L) {
  const n = L.g.length, lanes = n < 9 ? 2 : n < 34 ? 3 : 4, rows = Math.ceil(n / lanes), N = L.nodes, R = C.rope
  while (N.length > rows) N.pop()
  while (N.length < rows) { const p = N[N.length - 1] || L, q = L.path[Math.min(L.path.length - 1, 4)]; N.push({ x: p.x + (q.x - L.x) * .2 + .01, z: p.z + (q.z - L.z) * .2 + .01, px: p.x, pz: p.z }) }
  let disco = 0, opera = 0; for (const g of L.g) { if (g.type === 'disco') disco++; if (g.type === 'opera') opera++ }
  const drag = Math.min(R.drag + .02, R.drag + (S.up.carts && L === S.me ? .005 : 0) + Math.min(disco, 8) * .0012)
  const idle = hyp(L.vx, L.vz) < .6 ? .94 : 1, gap = R.gap * (1 + Math.min(.35, opera / Math.max(1, n)))
  for (let i = 0; i < N.length; i++) {
    const o = N[i], vx = (o.x - o.px) * drag * idle, vz = (o.z - o.pz) * drag * idle
    const vm = R.max * C.step, vv = hyp(vx, vz), q0 = vv > vm ? vm / vv : 1
    o.px = o.x; o.pz = o.z; o.x += vx * q0; o.z += vz * q0
    const q = L.path[Math.min(L.path.length - 1, Math.round((i + 1) * gap / .16))]
    o.x += (q.x - o.x) * R.path; o.z += (q.z - o.z) * R.path
  }
  for (let k = 0; k < R.iters; k++) for (let i = 0; i < N.length; i++) {
    const a = i ? N[i - 1] : L, b = N[i], dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || 1e-6
    if (d > gap) { const f = (d - gap) / d; if (i && R.back) { a.x += dx * f * R.back; a.z += dz * f * R.back; b.x -= dx * f * (1 - R.back); b.z -= dz * f * (1 - R.back) } else { b.x -= dx * f; b.z -= dz * f } }
    else if (d < gap * .55) { const f = (gap * .55 - d) / d; b.x += dx * f * .5; b.z += dz * f * .5 }
    if (k > R.iters - 4) hitWalls(S, b, .2)
  }
  let fast = 0
  for (let i = L.g.length - 1; i >= 0; i--) {
    const g = L.g[i], row = Math.floor(i / lanes), lane = (i % lanes) - (lanes - 1) / 2, o = N[row], a = row ? N[row - 1] : L
    let dx = a.x - o.x, dz = a.z - o.z; const d = hyp(dx, dz) || 1; dx /= d; dz /= d
    const wide = .56 * (g.type === 'opera' ? 1.25 : 1), tx = o.x - dz * lane * wide, tz = o.z + dx * lane * wide
    const ax = (tx - g.x) * C.guest.k - g.vx * C.guest.c, az = (tz - g.z) * C.guest.k - g.vz * C.guest.c
    g.vx += ax * C.step; g.vz += az * C.step
    const sp = hyp(g.vx, g.vz), cap = 17; if (sp > cap) { g.vx *= cap / sp; g.vz *= cap / sp }
    g.x += g.vx * C.step; g.z += g.vz * C.step; g.age += C.step
    const floats = g.type === 'astronaut'
    if (!floats) hitWalls(S, g, C.guest.r, S.up.bumper ? .8 : 0)
    if (L === S.me) { hitProps(S, g, C.guest.r, sp > (g.type === 'viking' ? 4.6 : C.hitSpeed), g); if (sp > C.hitSpeed) fast++ }
    if (!floats && hyp(tx - g.x, tz - g.z) > C.guest.peelDist) { g.far += C.step; if (g.far > C.guest.peelTime) { drop(L, g); g.st = 'stray'; g.hx = g.x; g.hz = g.z; S.ev.push({ e: 'peel', g }) } } else g.far = 0
  }
  L.fast = fast
}
function nearIdx(L, x, z, r) { for (let i = 0; i < L.g.length; i++) { const g = L.g[i]; if ((g.x - x) ** 2 + (g.z - z) ** 2 < r * r) return i } return -1 }
function transfer(S, from, to, k, cap = 999) {
  const part = from.g.splice(k, Math.min(cap, from.g.length - k)); for (const g of part) { g.line = null; join(S, to, g) } return part.length
}
function doRival(S) {
  const R = S.rv, me = S.me
  if (!R) { if (S.t > C.rivalAt - Math.min(40, (S.level - 1) * 12) && !S.rvDone) { S.rv = Object.assign(mkLine(0, 15.6), { mode: 'hunt', wait: 0, trips: 0 }); S.ev.push({ e: 'rival' }) } return }
  R.cool -= C.step; let tx = R.x, tz = R.z, sp = C.rivalSpeed
  if (R.mode === 'dizzy') { R.wait -= C.step; if (R.wait <= 0) R.mode = 'hunt'; sp = 0 }
  else if (R.mode === 'warn') { R.wait -= C.step; sp = 0; if (R.wait <= 0) { R.mode = 'lunge'; R.wait = .85; const g = me.g[Math.min(me.g.length - 1, Math.floor(me.g.length * .6))]; const d = g ? hyp(g.x - R.x, g.z - R.z) || 1 : 1; R.dx = g ? (g.x - R.x) / d : 0; R.dz = g ? (g.z - R.z) / d : 1 } }
  else if (R.mode === 'lunge') {
    R.wait -= C.step; sp = 10.5; tx = R.x + R.dx * 3; tz = R.z + R.dz * 3
    const k = nearIdx(me, R.x, R.z, .75)
    if (k >= 0) {
      if (me.g.slice(Math.max(0, k - 2), k + 3).some(g => g.type === 'knight')) { R.mode = 'dizzy'; R.wait = 2.6; S.ev.push({ e: 'block', x: R.x, z: R.z }) }
      else { const n = transfer(S, me, R, k, C.stealCap); S.stat.stolen += n; S.ev.push({ e: 'stolen', n, x: R.x, z: R.z }); R.mode = 'flee' }
    } else if (R.wait <= 0) { R.mode = 'hunt'; R.cool = 3 }
  } else {
    if (R.g.length > 9 || S.t > C.shift - 6) R.mode = 'flee'
    if (R.mode === 'flee') { tx = S.map.exit.x; tz = S.map.exit.z; if (R.z > 14.6) { for (const g of [...R.g]) { remove(S, g); S.stat.lost++; S.stars -= C.starStolen } S.ev.push({ e: 'rivalLeft' }); R.mode = 'hunt'; R.cool = 5; R.trips++; if (S.t > C.shift - 12) { S.rv = null; S.rvDone = true; return } } }
    else {
      let best = null, bd = 1e9; for (const g of S.guests) if ((g.st === 'wait' && !g.arrive || g.st === 'stray') && typeof zoneOf(S.map, g.x, g.z) === 'string') { const d = hyp(g.x - R.x, g.z - R.z); if (d < bd) { bd = d; best = g } }
      const mid = me.g[Math.floor(me.g.length * .6)]
      if (mid && me.g.length > 7 && R.cool <= 0 && hyp(mid.x - R.x, mid.z - R.z) < 5 && zoneOf(S.map, mid.x, mid.z) === zoneOf(S.map, R.x, R.z)) { R.mode = 'warn'; R.wait = C.lungeWarn; S.ev.push({ e: 'warn' }) }
      else if (best) { tx = best.x; tz = best.z } else if (mid && typeof zoneOf(S.map, mid.x, mid.z) === 'string') { tx = mid.x; tz = mid.z } else { tx = Math.sin(S.t * .7) * 5; tz = 7 }
    }
  }
  if (sp) { const w = R.mode === 'lunge' ? { x: tx, z: tz } : R.z < 14.5 && tz > 14 && R.z > 2.5 ? (Math.abs(R.x) > 2 ? { x: 0, z: 12.5 } : { x: 0, z: 16 }) : route(S.map, R.x, R.z, tx, tz); const dx = w.x - R.x, dz = w.z - R.z, d = hyp(dx, dz) || 1; moveLeader(S, R, dx / d * Math.min(1, d), dz / d * Math.min(1, d), sp) }
  else { R.vx *= .8; R.vz *= .8 }
  moveLine(S, R)
  for (const g of S.guests) if ((g.st === 'wait' || g.st === 'stray') && !g.arrive && hyp(g.x - R.x, g.z - R.z) < C.touch * .8) join(S, R, g)
  // you cut their line by walking or swinging through it
  if (R.g.length && !(me.cool > 0)) {
    let k = nearIdx(R, me.x, me.z, .6)
    for (const g of me.g) { if (hyp(g.vx, g.vz) < C.cutSpeed) continue; const j = nearIdx(R, g.x, g.z, .62); if (j >= 0 && (k < 0 || j < k)) k = j }
    if (k >= 0) { const n = transfer(S, R, me, k); me.cool = .8; S.stat.cut = Math.max(S.stat.cut, n); S.ev.push({ e: 'cut', n, x: me.x, z: me.z }); if (R.mode === 'flee' && R.g.length < 4) { R.mode = 'dizzy'; R.wait = 1.5 } }
  }
  me.cool -= C.step
}
function collect(S, r, share, far) {
  let v = Math.round(r.cash * share); r.cash = 0; if (!v) return
  S.cash += v; S.stat.earned += v; S.ev.push({ e: 'cash', v, r, far })
}
export function step(S) {
  if (S.over) return
  const me = S.me, dt = C.step; S.t += dt
  if (S.bus < C.buses.length && S.t >= C.buses[S.bus][0]) { busArrives(S, C.buses[S.bus][1]); if (S.bus > 1) rollDoors(S) }
  let slow = 0; const count = {}; for (const g of me.g) count[g.type] = (count[g.type] || 0) + 1
  slow = Math.min(.24, (count.knight || 0) * .022 + (count.grandma || 0) * .012)
  if (S.brew > 0) S.brew -= dt
  const z0 = me.z
  moveLeader(S, me, S.input.x, S.input.z, C.leader.speed * (1 - slow) * (S.brew > 0 ? 1.38 : 1))
  // doors: whichever one you walk through applies to everyone who follows
  if (z0 >= S.map.gateZ && me.z < S.map.gateZ) { me.gate = S.doors[me.x < 0 ? 0 : 1]; me.merge = []; me.hire = 0; if (me.g.length) S.ev.push({ e: 'gate', k: me.gate }); if (me.gate === 'brew' && me.g.length) S.brew = 14 }
  if (me.z > S.map.gateZ + .5) me.gate = me.g.some(g => !g.gated && g.z < S.map.gateZ) ? me.gate : null
  moveLine(S, me)
  if (me.gate) for (const g of [...me.g]) {
    if (g.gated || g.z > S.map.gateZ - .1 || me.z > S.map.gateZ) continue
    g.gated = true; const k = me.gate
    if (k === 'plus' && S.guests.length < C.maxGuests) { g.pay *= .5; const c = addGuest(S, g.type, g.x + .2, g.z, 'line'); c.gated = true; c.pay = g.pay; c.vip = g.vip; c.pat = g.pat; c.vx = g.vx; c.vz = g.vz; join(S, me, c); S.stat.dup++; S.ev.push({ e: 'pop', g: c }) }
    if (k === 'first' && !g.vip) { me.merge = me.merge.filter(q => q.line === me); me.merge.push(g); if (me.merge.length === 5) { const v = me.merge.reduce((a, q) => CAST[q.type].pay > CAST[a.type].pay ? q : a); v.pay = me.merge.reduce((s, q) => s + CAST[q.type].pay * q.pay, 0) / CAST[v.type].pay; v.vip = 1; v.pat = 1; for (const q of me.merge) if (q !== v) { remove(S, q); S.stat.merged++ } me.merge = []; S.ev.push({ e: 'vip', g: v }) } }
    if (k === 'hire' && me.hire < 4) { me.hire++; S.hired++; S.stat.hired++; remove(S, g); S.ev.push({ e: 'hired', g }) }
  }
  // rooms
  let here = null; for (const r of S.map.rooms) if (!r.closed && inRoom(r, me.x, me.z, .3)) here = r
  if (here !== me.room) { me.room = here; me.drop = .1; if (here && me.g.length) { me.mult = mobBonus(me.g.length); if (here.guests.length < here.cap) S.ev.push({ e: 'mult', m: me.mult, n: me.g.length }); else S.ev.push({ e: 'full', r: here }) } }
  if (here && me.g.length && here.guests.length < here.cap) {
    me.drop -= dt
    if (me.drop <= 0) {
      const g = me.g.find(q => inRoom(here, q.x, q.z, -1.2)); me.drop = .055
      if (g) {
        drop(me, g); g.st = 'room'; g.room = here; g.stay = C.stay + S.R() * 3; g.vx = g.vz = 0; const used = new Set(here.guests.map(q => q.seat)); g.seat = here.seats.findIndex((_, i) => !used.has(i)); here.guests.push(g)
        const v = C.basePay * CAST[g.type].pay * g.pay * me.mult; here.cash += v; S.stat.housed++; S.stars = Math.min(5, S.stars + C.starHoused); S.ev.push({ e: 'room', g, r: here, v })
        if (here.guests.length === here.cap) S.ev.push({ e: 'filled', r: here })
      }
    }
  }
  const pir = count.pirate || 0, reach = pir ? 4.6 : 1.7
  for (const r of S.map.rooms) if (r.cash >= .5) {
    if (hyp(me.x - r.pile.x, me.z - r.pile.z) < reach) collect(S, r, 1 - Math.min(.3, pir * .05), pir > 0)
    else if (S.up.night || S.hired) { r.auto = (r.auto || 0) + dt * (S.up.night ? 1 : Math.min(1.5, S.hired / 4)); if (r.auto > 4) { r.auto = 0; collect(S, r, S.up.night ? .8 : 1, true) } }
  }
  doRival(S)
  // everybody else
  const drain = dt / (C.patience * (S.up.bus ? .74 : 1)) * (S.brew > 0 ? 2 : 1), gr = me.g.filter(g => g.type === 'grandma'), call = me.g.some(g => g.type === 'opera') ? 1.5 : 1
  for (const g of S.guests) {
    if (g.st === 'room') {
      const s = g.room.seats[g.seat]; g.x += (s.x - g.x) * .09; g.z += (s.z - g.z) * .09; g.stay -= dt
      if (g.stay <= 0) { g.room.guests.splice(g.room.guests.indexOf(g), 1); g.st = 'gone'; const pool = NOTES[g.type]; if (S.notes.length < 60) S.notes.push([g.type, pool[g.id % pool.length]]); S.ev.push({ e: 'moveon', g }) }
      continue
    }
    if (g.st === 'gone' || g.line && g.line !== me) continue
    if (g.st === 'wait' || g.st === 'stray') {
      const dx = g.hx - g.x, dz = g.hz - g.z, d = hyp(dx, dz), sp = g.arrive ? 5.5 : 1.2
      if (d > .15) { const via = g.arrive && g.z > 13.7 ? { x: g.hx * .15 - g.x, z: 13 - g.z } : { x: dx, z: dz }, q = hyp(via.x, via.z) || 1; g.vx = via.x / q * sp; g.vz = via.z / q * sp } else { g.vx = g.vz = 0; if (g.arrive) g.arrive = 0; if (S.R() < .004) { g.hx = g.x + (S.R() - .5) * 1.4; g.hz = g.z + (S.R() - .5) * 1.4 } }
      g.x += g.vx * dt; g.z += g.vz * dt; if (!g.arrive) { if (hitWalls(S, g, C.guest.r)) { g.hx = g.x; g.hz = g.z } hitProps(S, g, C.guest.r, false, g); g.x = clamp(g.x, -9, 9); g.z = clamp(g.z, -26.6, 13.3) }
      if (!g.arrive) {
        let got = hyp(g.x - me.x, g.z - me.z) < C.touch * call
        if (!got) for (const q of me.g) if (q.vx * q.vx + q.vz * q.vz > 25 && (q.x - g.x) ** 2 + (q.z - g.z) ** 2 < .42) { got = true; S.stat.swing++; break }
        if (got) { join(S, me, g); continue }
      }
    }
    if (!g.arrive) {
      const calm = gr.some(q => q !== g && hyp(q.x - g.x, q.z - g.z) < 2.6)
      g.pat -= drain * (g.type === 'pharaoh' ? 1.8 : 1) * (calm ? .25 : 1) * (g.st === 'wait' ? .8 : 1)
      if (g.pat <= 0) { remove(S, g); S.stat.lost++; S.stars -= C.starLost; S.ev.push({ e: 'lost', g }) }
    }
  }
  if (S.t % 1 < dt) S.guests = S.guests.filter(g => g.st !== 'gone')
  if (S.stars <= 0) { S.stars = 0; end(S, 'stars') } else if (S.t >= C.shift) end(S, 'time')
}
function end(S, why) { for (const r of S.map.rooms) collect(S, r, 1, true); S.over = true; S.why = why; if (why === 'stars') S.cash = Math.floor(S.cash / 2); S.ev.push({ e: 'end', why }) }
export const score = S => Math.round(S.cash * (1 + Math.max(0, S.stars) * .1))
