// Move shorthand. A hit is [first frame, last frame, x, y, radius, damage, angle, base, growth, extra].
// x is forward, y is up from the feet. Angle 0 = straight ahead, 90 = up, 270 = spike.
export const M = (anim, f, hits, o = {}) => ({ anim, f, hits: hits.map(h => ({ s: h[0], e: h[1], x: h[2], y: h[3], r: h[4], d: h[5], a: h[6], b: h[7], g: h[8], ...(h[9] || {}) })), ...o });
// A sensible full set of normals. Each fighter bends it (R reach, P power, S slowness), then replaces what makes them special.
export function basics({ R = 1, P = 1, S = 1, H = 1 } = {}) {
  const t = v => Math.max(1, Math.round(v * S)), d = v => +(v * P).toFixed(1), x = v => v * R, y = v => v * H;
  return {
    jab: M('jab', t(18), [[t(4), t(6), x(.85), y(1.25), .42, d(3), 70, 18, 20]], { next: 'jab2', at: t(8) }), jab2: M('cross', t(24), [[t(4), t(7), x(1.0), y(1.25), .5, d(5), 42, 38, 70]]),
    ftilt: M('sidekick', t(30), [[t(8), t(11), x(1.2), y(1.05), .52, d(9), 38, 34, 88]]), utilt: M('uppercut', t(28), [[t(6), t(10), x(.55), y(1.75), .62, d(7), 92, 38, 92]]), dtilt: M('lowkick', t(22), [[t(5), t(8), x(1.1), y(.3), .46, d(6), 76, 34, 62]]),
    dash: M('shoulder', t(36), [[t(7), t(13), x(.8), y(.95), .6, d(9), 58, 52, 72]], { slide: .17 }),
    fsmash: M('haymaker', t(46), [[t(16), t(19), x(1.35), y(1.15), .66, d(16), 38, 32, 101]], { charge: t(9) }), usmash: M('axe', t(44), [[t(13), t(18), x(.3), y(2.15), .78, d(15), 89, 34, 97]], { charge: t(8) }), dsmash: M('splits', t(44), [[t(11), t(14), x(1.1), y(.35), .58, d(13), 28, 34, 92], [t(17), t(20), x(-1.1), y(.35), .58, d(13), 152, 34, 92]], { charge: t(7) }),
    nair: M('star', t(38), [[t(5), t(9), .1, y(.95), .88, d(9), 46, 28, 86], [t(10), t(22), .1, y(.95), .74, d(5), 46, 20, 70]], { land: 7 }), fair: M('axekick', t(40), [[t(9), t(13), x(.95), y(1.0), .62, d(11), 40, 28, 92]], { land: 11 }), bair: M('backkick', t(36), [[t(8), t(11), x(-1.05), y(1.0), .6, d(12), 142, 28, 97]], { land: 10 }), uair: M('flip', t(34), [[t(6), t(11), .1, y(1.95), .72, d(9), 84, 24, 90]], { land: 8 }), dair: M('stomp', t(44), [[t(14), t(18), .1, y(-.1), .58, d(13), 272, 26, 82]], { land: 16 }),
    fthrow: M('shove', 26, [], { th: { at: 10, d: d(8), a: 40, b: 50, g: 62 } }), bthrow: M('toss', 32, [], { th: { at: 14, d: d(9), a: 140, b: 46, g: 74 } }), uthrow: M('uppercut', 28, [], { th: { at: 10, d: d(7), a: 88, b: 58, g: 62 } }), dthrow: M('slam', 32, [], { th: { at: 16, d: d(6), a: 76, b: 48, g: 40 } }),
    ledgeatk: M('lowkick', 40, [[16, 22, .9, .45, .6, 8, 42, 48, 58]], { slide: .05, inv: 14 }), getatk: M('splits', 34, [[12, 16, 1, .35, .6, 6, 40, 52, 40], [16, 20, -1, .35, .6, 6, 140, 52, 40]], { inv: 10 }),
  };
}
