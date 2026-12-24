// Arenas. Solids are boxes and ramps; everything is mirrored by a half turn so both sides are fair.
// box: [cx, y0, cz, w, h, d, material]   ramp: {x0,x1,z0,z1,y0,y1,ax:'x'|'z',up:1|-1,t:thickness}
const M = { stone: 0, dark: 1, metal: 2, trim: 3, glow: 4, glass: 5 };
function build(def) {
  const boxes = [], ramps = [], items = [], spawns = [], hills = def.hills, props = [];
  const B = (cx, y, cz, w, h, d, m = 0) => { boxes.push({ x0: cx - w / 2, x1: cx + w / 2, y0: y, y1: y + h, z0: cz - d / 2, z1: cz + d / 2, m }); };
  const both = { B(cx, y, cz, w, h, d, m) { B(cx, y, cz, w, h, d, m); B(-cx, y, -cz, w, h, d, m); },
    R(x0, x1, z0, z1, y0, y1, ax, up, t = 0, m = 0) { ramps.push({ x0, x1, z0, z1, y0, y1, ax, up, t, m }); ramps.push({ x0: -x1, x1: -x0, z0: -z1, z1: -z0, y0, y1, ax, up: -up, t, m }); },
    I(x, y, z, k, t) { items.push({ x, y, z, k, t }); items.push({ x: -x, y, z: -z, k, t }); }, S(x, y, z, yaw) { spawns.push({ x, y, z, yaw, side: 0 }); spawns.push({ x: -x, y, z: -z, yaw: yaw + Math.PI, side: 1 }); },
    P(o) { props.push(o); props.push({ ...o, x: -o.x, z: -o.z, ry: (o.ry || 0) + Math.PI, twin: 1 }); } };
  def.make({ B, both, I: (x, y, z, k, t) => items.push({ x, y, z, k, t }), P: o => props.push(o), M });
  for (const o of props) if (o.k === 'crate') boxes.push({ x0: o.x - .65, x1: o.x + .65, y0: 0, y1: 1.15, z0: o.z - .65, z1: o.z + .65, m: 2 });
  return { ...def, boxes, ramps, items, spawns, props };
}

export const MAPS = {
  // A cliff-top waterworks. Tall core in the middle, a long open sightline on one side, tight halls on the other.
  highwater: build({
    name: 'Highwater', sky: 'dawn', bounds: { x: 42, z: 30, y0: -14, y1: 30 }, kill: -9, blurb: 'Big and open. Own the tower, mind the long side.',
    hills: [{ x: 0, y: 5, z: 0, r: 4.6 }, { x: 0, y: 0, z: 19.5, r: 4.6 }, { x: 0, y: 0, z: -19.5, r: 4.6 }, { x: 0, y: 0, z: 0, r: 4.4 }],
    make({ B, both, I, P, M }) {
      const b = both;
      // floor: two ends plus the middle, with real gaps you can fall into
      B(0, -2, 0, 26, 2, 40, M.stone); b.B(-26, -2, 0, 22, 2, 46, M.stone); b.B(-14, -2, 15, 2.02, 2, 10, M.stone); b.B(-14, -2, -14, 2.02, 2, 12, M.stone); b.B(-14, -2, 0, 2.02, 2, 6, M.metal);
      B(0, -1.6, 21.5, 12, 1.6, 3.2, M.metal); B(0, -1.6, -21.5, 12, 1.6, 3.2, M.metal);
      // core tower: four thick legs, a ring at y 5, hollow centre
      for (const [x, z] of [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]]) { B(x, 0, z, 2.2, 4.4, 2.2, M.dark); B(x, 0, z, 2.5, .3, 2.5, M.trim); }
      B(0, 4.4, -4.6, 13, .6, 3.4, M.stone); B(0, 4.4, 4.6, 13, .6, 3.4, M.stone); B(-4.85, 4.4, 0, 3.3, .6, 5.82, M.stone); B(4.85, 4.4, 0, 3.3, .6, 5.82, M.stone);
      B(0, 4.7, 0, 6.42, .3, 5.82, M.glass);
      b.B(-5.4, 5, -5.7, 2.2, 1.05, .5, M.trim); b.B(-6.2, 5, -3.6, .5, 1.05, 2.2, M.trim); b.B(5.4, 5, -5.7, 2.2, 1.05, .5, M.trim); b.B(6.2, 5, -4, .5, 1.05, 1.6, M.trim);
      B(0, 0, 0, 2.2, .5, 2.2, M.trim);
      // ramps up to the tower from each side, plus bridges from the bases
      b.R(-3.4, -.2, 6.3, 14.5, 0, 5, 'z', -1, .5, M.metal);
      b.B(-11.2, 4.5, 0, 9.4, .5, 3, M.metal); b.B(-11.2, 5, 1.4, 9.4, .22, .18, M.trim); b.B(-11.2, 5, -1.4, 9.4, .22, .18, M.trim);
      // base: a two-storey block at each end
      b.B(-21, 4.5, 0, 10.2, .5, 14, M.stone); b.B(-25.8, 0, -6.6, .6, 4.5, 1.6, M.dark); b.B(-25.8, 0, 6.6, .6, 4.5, 1.6, M.dark); b.B(-16.6, 0, -6.3, 1.2, 4.5, 1.2, M.dark); b.B(-16.6, 0, 6.3, 1.2, 4.5, 1.2, M.dark); b.B(-21, 0, -6.7, 4, 4.5, .6, M.dark); b.B(-21, 0, 6.7, 4, 4.5, .6, M.dark);
      b.B(-16.2, 5, -4.6, .5, 1.1, 4.8, M.trim); b.B(-16.2, 5, 4.6, .5, 1.1, 4.8, M.trim); b.B(-21, 5, 6.8, 5, 1.1, .4, M.trim);
      b.R(-34.4, -26.1, -4.6, -1.4, 0, 5, 'x', 1, 0, M.metal); b.R(-34.4, -26.1, 1.4, 4.6, 0, 5, 'x', 1, 0, M.metal);
      b.B(-21.5, 0, 0, 2.4, 1.3, 2.4, M.metal); b.B(-22, 5, -2.4, 2, 1.25, 1, M.metal);
      // back walls and sheltering cliffs
      b.B(-37.6, 0, 0, 1.2, 7, 46, M.dark); b.B(-29, 0, -23.4, 17, 5.5, 1.2, M.dark); b.B(-29, 0, 23.4, 17, 5.5, 1.2, M.dark); b.B(-34.6, 0, -14, 5, 3, 1, M.stone); b.B(-34.6, 0, 14, 5, 3, 1, M.stone);
      // long side (z>0): low cover only. tight side (z<0) is its half-turn twin, so give each lane halls near one base
      b.B(-20.5, 0, 14.6, 1, 2.6, 5, M.stone); b.B(-26, 0, 17.6, 3, 1.25, 1.2, M.metal); b.B(-9.5, 0, 14.4, 1.2, 1.25, 4, M.stone); b.B(-6, 0, 18.6, 3, 1.25, 1, M.metal); b.B(4.6, 0, 16.4, 1.1, 2.4, 3.2, M.dark); b.B(9.6, 0, 12.2, 3.2, 1.25, 1.2, M.metal);
      // covered hall along each outer edge near the enemy base
      b.B(19.5, 0, 19.8, 11, 3.6, .7, M.dark); b.B(19.5, 3.6, 17.2, 11, .5, 6, M.stone); b.B(14.6, 0, 14.7, 1.1, 3.6, 1.1, M.dark); b.B(24.4, 0, 14.7, 1.1, 3.6, 1.1, M.dark); b.B(19.5, 0, 14.5, 3.4, 1.2, .8, M.trim);
      b.R(26.2, 29.2, 12, 20.2, 0, 4.1, 'z', 1, 0, M.metal); b.B(27, 3.6, 18.9, 4.6, .5, 2.6, M.stone);
      b.B(-11.6, 0, 6.2, 1.4, 1.25, 1.4, M.metal); b.B(-11, 0, -8.4, 1.2, 2.6, 2.6, M.stone);
      // signature shapes
      P({ k: 'spire', x: 0, y: 5, z: 0 }); b.P({ k: 'falls', x: -37, y: 7, z: -10 }); b.P({ k: 'falls', x: -37, y: 7, z: 10 }); b.P({ k: 'banner', x: -21, y: 4.4, z: 7.05, ry: 0 }); b.P({ k: 'lamp', x: -16.6, y: 5, z: 7.2 }); b.P({ k: 'lamp', x: -30, y: 0, z: 20 }); b.P({ k: 'tree', x: -33.6, y: 0, z: 19.5 }); b.P({ k: 'tree', x: -34, y: 0, z: -19 }); b.P({ k: 'crate', x: -29, y: 0, z: -12 });
      // things worth fighting over
      I(0, 5, 0, 'rocket', 75); I(0, .5, 0, 'blade', 80); b.I(2.4, 0, 21.3, 'sniper', 70); b.I(19.5, 0, 17.6, 'shotgun', 35); b.I(-21, 5, 0, 'marksman', 18); b.I(-9.5, 0, 17.4, 'marksman', 25); b.I(27.4, 4.1, 18.8, 'cell', 10); b.I(-11.6, 5, 0, 'cell', 10); b.I(-30, 0, 10, 'gren', 18); b.I(-7.5, 0, 9.6, 'gren', 18); b.I(8.4, 0, 18.8, 'health', 20); b.I(-24.4, 5, 5, 'health', 20);
      for (const [x, z, y] of [[-34.5, -9, 1.57], [-34.5, 9, 1.57], [-31, 0, 1.57], [-31.5, -18, 1.2], [-31.5, 18, 1.9], [-23, -10, 1.57], [-23, 10, 1.57], [-35, 0, 1.57]]) b.S(x, 0, z, y);
    },
  }),
  // A freight rooftop at night. Small, round and loud.
  switchyard: build({
    name: 'Switchyard', sky: 'night', bounds: { x: 25.5, z: 25.5, y0: -20, y1: 26 }, kill: -12, blurb: 'Small and close. Nobody is safe for long.',
    hills: [{ x: 0, y: 1.2, z: 0, r: 4 }, { x: -15.5, y: 3.6, z: 0, r: 3.4 }, { x: 15.5, y: 3.6, z: 0, r: 3.4 }],
    make({ B, both, I, P, M }) {
      const b = both;
      B(0, -2, 0, 46, 2, 30, M.dark); b.B(0, -2, 19, 30, 2, 8.02, M.dark);
      B(0, 0, 0, 9, 1.2, 9, M.metal); for (const s of [1, -1]) { b.R(-1.8 * s - 1.8, -1.8 * s + 1.8, 4.5, 8, 0, 1.2, 'z', -1, 0, M.metal); } b.R(4.5, 8, -1.8, 1.8, 0, 1.2, 'x', -1, 0, M.metal);
      b.B(-4, 1.2, -4, .9, 2.4, .9, M.trim); b.B(-4, 1.2, 4, .9, 2.4, .9, M.trim);
      // side towers and the walkways that join them
      b.B(-15.5, 3.1, 0, 7, .5, 9, M.metal); b.B(-18.6, 0, -4, .8, 3.1, .8, M.dark); b.B(-18.6, 0, 4, .8, 3.1, .8, M.dark); b.B(-12.4, 0, -4, .8, 3.1, .8, M.dark); b.B(-12.4, 0, 4, .8, 3.1, .8, M.dark); b.B(-18.8, 3.6, 0, .3, 1.1, 9, M.trim); b.B(-15.5, 0, 0, 2.6, .5, 2.6, M.stone);
      b.R(-17.4, -14.6, 4.5, 11, 0, 3.6, 'z', -1, 0, M.metal); b.R(-17.4, -14.6, -11, -4.5, 0, 3.6, 'z', 1, 0, M.metal);
      b.B(-12.1, 3.6, 3.4, .3, 1.1, 2.2, M.trim); b.B(-12.1, 3.6, -3.4, .3, 1.1, 2.2, M.trim);
      // containers
      b.B(-7, 0, 13.4, 6.4, 2.6, 2.6, M.stone); b.B(-7, 2.6, 13.4, 6.4, .1, 2.6, M.trim); b.B(5.4, 0, 16.6, 2.6, 2.6, 6, M.metal); b.B(11.6, 0, 9.6, 2.4, 1.25, 2.4, M.stone); b.B(-1, 0, 19.6, 4, 1.25, 1.4, M.metal); b.B(1.6, 0, 11, 1.2, 2.4, 1.2, M.trim); b.B(19.8, 0, 9.4, 4.4, 2.6, 2.4, M.stone); b.B(-9.6, 0, 7.4, 1.3, 1.25, 1.3, M.metal);
      b.B(-22.8, 0, 0, .5, 2.2, 16, M.dark); b.B(0, 0, 22.9, 12, 1.1, .4, M.trim);
      b.P({ k: 'lamp', x: -12.4, y: 3.6, z: 4.6 }); b.P({ k: 'lamp', x: 13.6, y: 0, z: 21 }); b.P({ k: 'sign', x: -7, y: 2.7, z: 13.4, ry: 0 }); b.P({ k: 'crate', x: 9, y: 0, z: 13 }); P({ k: 'beacon', x: 0, y: 1.2, z: 0 });
      I(0, 1.2, 0, 'blade', 60); b.I(-15.5, 3.6, 0, 'rocket', 90); b.I(-7, 2.7, 13.4, 'sniper', 80); b.I(9.6, 0, 17.6, 'shotgun', 25); b.I(-19.6, 0, 11, 'marksman', 20); b.I(0, 0, 14.4, 'cell', 10); b.I(-15.5, .5, 0, 'cell', 10); b.I(8.4, 0, 6.2, 'gren', 16); b.I(20.8, 0, 3, 'health', 18);
      for (const [x, z, y] of [[-20.5, 13, 2.2], [-12, 18, 2.6], [-20.6, 7, 1.57], [12.8, 18.6, 3.6], [-3, 17, 3.14], [21, 13, 4]]) b.S(x, 0, z, y);
    },
  }),
};
