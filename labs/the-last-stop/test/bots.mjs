// Robots play whole shifts and check the rules. Run: node test/bots.mjs 200
import { newShift, step, rng, score } from '../src/sim.js'
import { C, UPGRADES } from '../src/config.js'
import { route, inRoom } from '../src/map.js'
const n = +process.argv[2] || 100
function bot(S, B) {
  const me = S.me, f = S.guests.filter(g => (g.st === 'wait' || g.st === 'stray') && !g.arrive), free = S.map.rooms.filter(r => !r.closed && r.guests.length < r.cap)
  let t = null
  if (B.busy && (!me.g.length || !free.length)) B.busy = false
  if (!B.busy && me.g.length >= B.want || (me.g.length && !f.length)) B.busy = true
  if (B.busy) { if (!B.room || B.room.guests.length >= B.room.cap || B.room.closed) B.room = free.sort((a, b) => B.big ? (b.cap - b.guests.length) - (a.cap - a.guests.length) : Math.hypot(a.door.x - me.x, a.door.z - me.z) - Math.hypot(b.door.x - me.x, b.door.z - me.z))[0]; if (B.room) t = { x: (B.room.x0 + B.room.x1) / 2, z: B.room.door.z - (B.room.side ? 0 : 3) } }
  else { const c = S.map.rooms.find(r => r.cash > 5); let g = f.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; t = c && Math.hypot(c.pile.x - me.x, c.pile.z - me.z) < 9 ? c.pile : g || (c && c.pile) || { x: 0, z: 6 } }
  if (!t) return S.input = { x: 0, z: 0 }
  if (B.door !== undefined && me.z > 2 && t.z < 2) { const gx = B.door ? 2.3 : -2.3; t = Math.abs(me.x - gx) > .8 ? { x: gx, z: 3.4 } : { x: gx, z: .6 } } else t = route(S.map, me.x, me.z, t.x, t.z)
  const dx = t.x - me.x, dz = t.z - me.z, d = Math.hypot(dx, dz) || 1, w = B.wig ? Math.sin(S.t * 5) * .5 : 0
  S.input = { x: dx / d - dz / d * w, z: dz / d + dx / d * w }
}
const fail = [], agg = {}, add = (k, S) => { const a = agg[k] ||= { n: 0, score: 0, housed: 0, max: 0, broke: 0, lost: 0, stolen: 0, cut: 0, stars: 0, early: 0, swing: 0 }; a.n++; a.score += score(S); a.stars += S.stars; a.early += S.why === 'stars'; for (const q of ['housed', 'max', 'broke', 'lost', 'stolen', 'cut', 'swing']) a[q] += S.stat[q] }
let topTail = 0, ms = 0
for (let i = 0; i < n; i++) {
  const r = rng(i + 77), uk = Object.keys(UPGRADES), u = i % 3 ? uk[i % uk.length] : null, up = u ? { [u]: true } : {}
  const B = { want: [6, 14, 28, 45][i % 4], big: i % 2, wig: i % 5 === 0 }, S = newShift({ seed: i * 7919 + 3, level: 1 + (Math.floor(i / 4) % 4), up }); const t0 = performance.now()
  let gates = {}, stuck = 0
  while (!S.over) {
    bot(S, B); step(S)
    for (const e of S.ev) { if (e.e === 'gate') gates[e.k] = (gates[e.k] || 0) + 1 } S.ev.length = 0
    const x = S.stat, alive = S.guests.filter(g => g.st !== 'gone'), out = x.spawned + x.dup - x.merged - x.hired - x.lost
    if (Math.round(S.t * 60) % 30 === 0) {
      const moved = x.housed - alive.filter(g => g.st === 'room').length
      if (alive.length + moved !== out) { fail.push(`seed ${i} t ${S.t.toFixed(1)} guests don't add up ${alive.length}+${moved} vs ${out}`); break }
      for (const g of alive) if (!Number.isFinite(g.x + g.z) || (!g.arrive && (Math.abs(g.x) > 12 || g.z < -30 || g.z > 18) && g.type !== 'astronaut')) { fail.push(`seed ${i} guest out of the map ${g.type} ${g.x} ${g.z} ${g.st}`); break }
      for (const L of [S.me, S.rv]) if (L) L.g.forEach(g => { if (g.line !== L || g.st !== 'line') fail.push('line mismatch') })
      if (Math.hypot(S.me.vx, S.me.vz) < .2 && Math.hypot(S.input.x, S.input.z) > .5) stuck++
    }
    for (const g of S.me.g) topTail = Math.max(topTail, Math.hypot(g.vx, g.vz))
    if (fail.length > 5) break
  }
  ms += performance.now() - t0
  add('mob ' + B.want, S); add('up ' + (u || 'none'), S); add('level ' + S.level, S); const g = Object.entries(gates).sort((a, b) => b[1] - a[1])[0]; if (g) add('door ' + g[0], S)
  if (stuck > 40) console.log('robot stuck a lot, seed', i, stuck)
}
for (const k of Object.keys(agg).sort()) { const a = agg[k]; console.log(k.padEnd(12), 'n', String(a.n).padEnd(4), Object.entries(a).filter(e => e[0] !== 'n').map(([q, v]) => q + ' ' + (v / a.n).toFixed(q === 'stars' || q === 'early' ? 2 : 0)).join('  ')) }
console.log('fastest tail', topTail.toFixed(1), 'm/s. ms per shift', (ms / n).toFixed(0)); console.log(fail.length ? 'FAILED\n' + fail.slice(0, 8).join('\n') : 'All rule checks passed')
process.exit(fail.length ? 1 : 0)
