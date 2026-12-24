// How hard does the tail swing? Walk straight, then turn, and see how fast the end of the line gets.
import { newShift, step } from '../src/sim.js'
import { C } from '../src/config.js'
if (process.argv[2]) Object.assign(C.rope, JSON.parse(process.argv[2]))
const line = []
for (const n of [8, 20, 45, 90]) for (const mv of ['straight', 'corner', 'u-turn', 'circle', 'zigzag']) {
  const S = newShift({ seed: 4 }); S.map.walls.length = 0; S.map.props.length = 0; S.map.rooms.length = 0; S.rvDone = true; S.bus = 9; const types = ['viking', 'grandma', 'pharaoh', 'pirate']
  for (let i = 0; i < n; i++) { const g = { id: 9000 + i, type: types[i % 4], x: 0, z: 9.5 + i * .1, vx: 0, vz: 0, st: 'line', line: S.me, pat: 1, pay: 1, vip: 0, gated: true, far: 0, ph: 0, age: 0 }; S.guests.push(g); S.me.g.push(g) }
  let top = 0, hot = 0
  for (let i = 0; i < 60 * 6; i++) { const t = i / 60; S.stars = 5; for (const g of S.guests) g.pat = 1; let a = 0; if (t > 2) a = { straight: 0, corner: 1.57, 'u-turn': 3.14, circle: (t - 2) * 4, zigzag: Math.sin(t * 5) * 1.3 }[mv]; S.input = { x: Math.sin(a), z: -Math.cos(a) }; S.me.x = Math.max(-300, S.me.x); step(S); if (t > 1.5) { const q = S.me.g.slice(-4).map(g => Math.hypot(g.vx, g.vz)); const m = Math.max(...q); top = Math.max(top, m); hot += m > 7.6 } }
  if (process.argv[2]) line.push(mv[0] + n + ' ' + top.toFixed(1) + '/' + (hot / 60).toFixed(1)); else console.log(String(n).padStart(3), mv.padEnd(9), 'tail top', top.toFixed(1), 'm/s, dangerous for', (hot / 60).toFixed(2), 's')
}
if (line.length) console.log(process.argv[2], '\n  ', line.join('  '))
