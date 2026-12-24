// The Roadside Motel. x is left/right, z is down/up the screen (smaller z = further up).
const T = 0.16
export function buildMap(up = {}) {
  const N = up.wide ? 3.5 : 2.4, walls = [], rooms = []
  const wall = (x0, z0, x1, z1) => walls.push({ x0: Math.min(x0, x1) - T, x1: Math.max(x0, x1) + T, z0: Math.min(z0, z1) - T, z1: Math.max(z0, z1) + T })
  const room = (id, x0, z0, x1, z1, cap, side, closed) => {
    const zc = (z0 + z1) / 2, d = 1.45, x = side < 0 ? x1 : x0
    if (closed) wall(x, z0, x, z1)
    else { wall(x, z0, x, zc - d); wall(x, zc + d, x, z1) }
    rooms.push({ id, x0, z0, x1, z1, cap, closed, door: { x, z: zc }, side, cash: 0, pile: { x: x + side * 1.2, z: zc + 1.9 }, guests: [] })
  }
  const X = 9.4, H = 3.5
  // outside walls
  wall(-X, -27, X, -27); wall(-X, -27, -X, 14); wall(X, -27, X, 14)
  wall(-X, 14, -3, 14); wall(3, 14, X, 14)
  // lobby / hall divider with two doors
  wall(-X, 2, -4.1, 2); wall(-0.55, 2, 0.55, 2); wall(4.1, 2, X, 2)
  room(1, -X, -4.6, -H, 2, 6, -1, up.wide)
  room(2, H, -4.6, X, 2, 8, 1)
  room(3, -X, -12, -H, -4.6, 10, -1)
  room(4, H, -12, X, -4.6, 10, 1)
  room(5, -X, -20, -N, -12, 14, -1)
  room(6, N, -20, X, -12, 14, 1)
  for (const s of [-1, 1]) { wall(s * H, -4.6, s * X, -4.6); wall(s * H, -12, s * X, -12); if (N < H) wall(s * N, -12, s * H, -12) }
  // the suite at the end
  wall(-X, -20, -1.6, -20); wall(1.6, -20, X, -20)
  rooms.push({ id: 7, x0: -X, z0: -27, x1: X, z1: -20, cap: 24, door: { x: 0, z: -20 }, side: 0, cash: 0, pile: { x: 2.6, z: -21.6 }, guests: [] })
  for (const r of rooms) {
    r.seats = []
    const w = r.x1 - r.x0 - 1.6, h = r.z1 - r.z0 - 2, cols = Math.max(2, Math.round(Math.sqrt(r.cap * w / h))), rows = Math.ceil(r.cap / cols)
    for (let i = 0; i < r.cap; i++) r.seats.push({ x: r.x0 + 0.8 + w * ((i % cols) + 0.5) / cols, z: r.z0 + 1.35 + h * (Math.floor(i / cols) + 0.5) / rows })
  }
  const P = (k, x, z) => ({ k, x, z, r: { vase: .3, lamp: .28, table: .55, plant: .38, chair: .4, stack: .45 }[k], cost: { vase: 12, lamp: 10, table: 18, plant: 8, chair: 8, stack: 6 }[k], ok: true })
  const props = [
    P('plant', -8.5, 13), P('plant', 8.5, 13), P('table', -6.6, 6.4), P('chair', -7.8, 6.4), P('chair', -5.4, 6.4), P('vase', -6.6, 3.1), P('table', 6.6, 6.4),
    P('chair', 7.8, 6.4), P('chair', 5.4, 6.4), P('lamp', 8.6, 3), P('lamp', -8.6, 3), P('stack', 6.8, 11), P('stack', -6.8, 11),
    P('vase', -3, 0.8), P('vase', 3, 0.8), P('plant', -3, -5), P('plant', 3, -5), P('table', 0, -4.6), P('lamp', -3, -10.8), P('vase', 3, -10.8),
    P('vase', -N + .5, -19.2), P('vase', N - .5, -19.2), P('plant', -8.6, -26.2), P('plant', 8.6, -26.2), P('lamp', -4, -21), P('lamp', 5.5, -21), P('table', 0, -24.6),
  ]
  return { walls, rooms, props, gateZ: 2, X, H, N, spawn: { x: 0, z: 9.5 }, exit: { x: 0, z: 15.5 } }
}
export const inRoom = (r, x, z, m = 0) => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m
export function zoneOf(map, x, z) {
  if (z > map.gateZ) return 'lobby'
  for (const r of map.rooms) if (inRoom(r, x, z)) return r
  return 'hall'
}
// next point to walk to, used by the rival and by the test robots
export function route(map, ax, az, bx, bz) {
  const a = zoneOf(map, ax, az), b = zoneOf(map, bx, bz)
  if (a === b) return { x: bx, z: bz }
  const out = r => r.side ? { x: r.door.x - r.side * 1.1, z: r.door.z } : { x: 0, z: r.door.z + 1.3 }
  const into = r => r.side ? { x: r.door.x + r.side * 1.6, z: r.door.z } : { x: 0, z: r.door.z - 1.6 }
  const near = (p, d) => Math.hypot(ax - p.x, az - p.z) < d
  if (typeof a === 'object') return Math.abs(az - a.door.z) > 0.8 && a.side || (!a.side && Math.abs(ax) > .9) ? into(a) : out(a)
  if (a === 'lobby') { const gx = (bx || ax) < 0 ? -2.3 : 2.3; return Math.abs(ax - gx) > 0.9 ? { x: gx, z: map.gateZ + 1.3 } : { x: gx, z: map.gateZ - 1.4 } }
  if (b === 'lobby') { const gx = ax < 0 ? -2.3 : 2.3; return az < map.gateZ - 2.2 ? { x: gx * .8, z: map.gateZ - 1.6 } : Math.abs(ax - gx) > .9 ? { x: gx, z: map.gateZ - 1.4 } : { x: gx, z: map.gateZ + 1.4 } }
  if (typeof b === 'object') { const o = out(b); return near(o, 0.9) || (b.side && Math.abs(az - b.door.z) < .7) ? into(b) : o }
  return { x: bx, z: bz }
}
