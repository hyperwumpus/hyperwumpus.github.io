// The six operators: look only. Ability rules live in sim.js.
import { rbox, ball, dome, caps, cyl, cone, ring, lathe, blade, plate } from '../../shared/arena/figure.js';
const SUIT = 0x23262e, STEEL = 0x6d7683;
// Undersuit and plates everyone shares, then each operator adds a silhouette of their own
function armour(k, o = {}) {
  const { add, both, TEAM, z } = k, A = o.a, B = o.b, w = o.wide ?? 1, S = o.suit ?? SUIT;
  add('hips', rbox(.27 * w, .17, .2, .06), S, { p: [0, .01, 0] }); add('hips', rbox(.3 * w, .06, .23, .02), B, { p: [0, .06, 0] }); add('hips', rbox(.09, .11, .06, .02), A, { p: [0, -.01, .1] });
  add('spine', rbox(.24 * w, .12, .2, .05), B, { p: [0, .1, 0] }); add('spine', caps(.125 * w, .08), S, { p: [0, .07, 0], s: [1, 1, .85] });
  add('chest', rbox(.38 * w, .33, .29, .09, { taper: 1.16, taperZ: 1.08 }), A, { p: [0, .13, 0] });
  add('chest', rbox(.27 * w, .15, .07, .03, { taper: 1.15 }), TEAM, { p: [0, .19, .148], r: [-8, 0, 0] });
  add('chest', rbox(.17 * w, .035, .03, .01), o.g, { p: [0, .085, .15], glow: 1.6 });
  add('chest', rbox(.24 * w, .22, .1, .03), B, { p: [0, .15, -.14] });
  add('chest', caps(.062, .06), S, { p: [0, .32, 0] });
  both('sh', caps(.058, .18, .05), S, { p: [0, -.13, 0] });
  both('sh', rbox(.15, .14, .17, .05, { taper: .8 }), A, { p: [.035, .02, 0], r: [0, 0, -10] }); both('sh', rbox(.03, .09, .12, .012), TEAM, { p: [.115, .015, 0], r: [0, 0, -14] });
  both('el', ball(.052), B, {}); both('el', rbox(.115, .22, .125, .035, { taper: 1.12 }), A, { p: [0, -.12, 0] }); both('el', rbox(.03, .13, .06, .01), B, { p: [.05, -.12, 0] });
  both('ha', rbox(.07, .09, .085, .025), S, { p: [0, -.045, .005] }); both('ha', rbox(.03, .05, .035, .012), S, { p: [-.035, -.03, .035] });
  both('th', caps(.082, .24, .062), S, { p: [0, -.19, 0] }); both('th', rbox(.155, .28, .18, .055, { taper: 1.14 }), A, { p: [.018, -.18, .008] });
  both('kn', ball(.066), B, { p: [0, 0, .012] }); both('kn', rbox(.075, .1, .05, .02), TEAM, { p: [0, .005, .07] });
  both('kn', rbox(.135, .29, .16, .045, { taper: 1.14 }), A, { p: [0, -.2, 0] }); both('kn', rbox(.05, .18, .05, .015), B, { p: [0, -.2, .078] });
  both('ft', rbox(.14, .1, .28, .035, { taper: .85, taperZ: .7, shear: -.03 }), B, { p: [0, .005, .045] }); both('ft', rbox(.145, .03, .295, .012), S, { p: [0, -.035, .045] });
}
const visor = (k, g, w = .19, h = .07, y = .1, zz = .105) => { k.add('head', rbox(w, h, .08, .03), 0x0b0d12, { p: [0, y, zz], metal: 1 }); k.add('head', rbox(w * .86, h * .42, .02, .008), g, { p: [0, y + .004, zz + .037], glow: 2.4 }); };

export const CAST = {
  dart: { name: 'Dart', accent: 0xff7a3c, scale: 1.02, size: { sw: .22 }, build(k) {
    const g = 0xffb454; armour(k, { a: 0xd8d3c8, b: 0x3a3d47, g, wide: .92 }); const { add, both, mirror, TEAM } = k;
    add('head', rbox(.2, .24, .25, .09, { taper: .82, taperZ: .86 }), 0xd8d3c8, { p: [0, .1, 0] }); visor(k, g, .17, .06, .1, .1); add('head', rbox(.12, .07, .1, .03), 0x3a3d47, { p: [0, .015, .085] });
    add('head', plate([[0, 0], [.2, .1], [.34, .3], [.1, .17]], .02), TEAM, { p: [0, .14, .04], r: [0, 90, 0] }); // swept crest
    mirror('head', plate([[0, 0], [.12, .03], [.24, .14], [.05, .08]], .016), 0x3a3d47, { p: [.1, .08, .02], r: [0, 90, 0] });
    both('kn', plate([[0, 0], [.1, .05], [.2, .2], [.04, .14]], .02), TEAM, { p: [0, -.12, -.05], r: [0, 90, 0] }); mirror('chest', cyl(.035, .045, .2, 10), STEEL, { p: [.08, .12, -.21], r: [14, 0, 0], metal: 1 }); mirror('chest', cyl(.028, .02, .03, 10), g, { p: [.08, .01, -.237], r: [14, 0, 0], glow: 3 });
  } },
  anvil: { name: 'Anvil', accent: 0x4aa3ff, scale: 1.1, size: { sw: .29, hw: .13 }, build(k) {
    const g = 0x67d5ff; armour(k, { a: 0x6d7a55, b: 0x2c3029, g, wide: 1.22 }); const { add, both, TEAM } = k;
    add('head', rbox(.23, .2, .25, .06, { taper: .9 }), 0x6d7a55, { p: [0, .07, 0] }); visor(k, g, .2, .045, .075, .1); add('head', rbox(.25, .05, .2, .02), 0x2c3029, { p: [0, .15, -.01] }); add('chest', rbox(.44, .13, .3, .05), 0x2c3029, { p: [0, .3, -.03] });
    both('sh', rbox(.27, .27, .33, .07, { taper: .78 }), 0x6d7a55, { p: [.09, .06, 0], r: [0, 0, -12] }); both('sh', rbox(.05, .17, .24, .02), TEAM, { p: [.225, .05, 0], r: [0, 0, -18] }); both('sh', rbox(.03, .05, .2, .01), g, { p: [.215, -.06, 0], r: [0, 0, -12], glow: 1.6 });
    both('el', rbox(.15, .21, .17, .04, { taper: .88 }), 0x2c3029, { p: [.01, -.13, 0] }); both('kn', rbox(.17, .29, .19, .05, { taper: 1.0 }), 0x6d7a55, { p: [0, -.2, .005] });
  } },
  gale: { name: 'Gale', accent: 0x5ff0c8, scale: 1.0, size: { sw: .22, thigh: .46, hip: .95 }, build(k) {
    const g = 0x7dfff0; armour(k, { a: 0xbfd0d6, b: 0x2d4a5a, g, wide: .9 }); const { add, both, mirror, TEAM } = k;
    add('head', ball(.125, 16, 12), 0xbfd0d6, { p: [0, .1, -.01], s: [.95, 1.08, 1.1] }); visor(k, g, .2, .095, .1, .085); mirror('head', cyl(.05, .05, .03, 14), 0x2d4a5a, { p: [.118, .09, 0], r: [0, 0, 90] });
    // jet pack with two big fins
    add('chest', rbox(.2, .3, .15, .05), 0x2d4a5a, { p: [0, .13, -.21] }); mirror('chest', cyl(.075, .06, .34, 14), 0xbfd0d6, { p: [.14, .1, -.24], r: [6, 0, -8] }); mirror('chest', dome(.075), TEAM, { p: [.162, .27, -.222], r: [6, 0, -8] }); mirror('chest', cyl(.05, .062, .05, 14), 0x14181d, { p: [.118, -.085, -.258], r: [6, 0, -8], metal: 1 }); mirror('chest', cyl(.036, .044, .02, 12), g, { p: [.115, -.108, -.26], r: [6, 0, -8], glow: 3 });
    mirror('chest', plate([[0, 0], [.3, .2], [.46, .5], [.34, .42], [.02, .2]], .022), TEAM, { p: [.17, .08, -.25], r: [0, 18, 0] });
  } },
  hush: { name: 'Hush', accent: 0xb78cff, scale: 1.03, size: { sw: .205, thigh: .46, hip: .95 }, build(k) {
    const g = 0xd6a8ff; armour(k, { a: 0x37334a, b: 0x1b1926, g, wide: .84, suit: 0x14131c }); const { add, both, chain, TEAM } = k;
    add('head', rbox(.17, .23, .19, .08, { taper: .9 }), 0x14131c, { p: [0, .09, .01] }); add('head', plate([[-.075, -.03], [0, -.09], [.075, -.03], [.085, .1], [0, .15], [-.085, .1]], .02), 0xe9e4f2, { p: [0, .07, .115], r: [-4, 0, 0] });
    add('head', rbox(.05, .014, .01, .004), g, { p: [.036, .095, .134], r: [0, 0, 14], glow: 3 }); add('head', rbox(.05, .014, .01, .004), g, { p: [-.036, .095, .134], r: [0, 0, -14], glow: 3 });
    add('head', lathe([[.0, .3], [.07, .27], [.13, .18], [.155, .05], [.16, -.06]], 18), 0x37334a, { p: [0, -.02, -.035], s: [1, 1, 1.12], r: [-10, 0, 0] }); // hood
    add('chest', lathe([[.1, .1], [.2, .02], [.27, -.1]], 18), 0x37334a, { p: [0, .24, -.01], s: [1.05, 1, .8] }); add('chest', rbox(.12, .035, .02, .01), TEAM, { p: [0, .22, .16] });
    chain('cape', 'chest', [0, .2, -.15], 4, .2, { stiff: .6 }); for (let i = 0; i < 4; i++) add('cape' + i, rbox(.4 - i * .035, .24, .022, .01, { taper: 1.06 }), i % 2 ? 0x322e44 : 0x37334a, { p: [0, -.1, 0] }); add('cape3', rbox(.27, .03, .03, .01), TEAM, { p: [0, -.2, 0] });
  } },
  mortar: { name: 'Mortar', accent: 0xffd23f, scale: .97, size: { sw: .255, hw: .12, thigh: .4, shin: .4, hip: .86 }, build(k) {
    const g = 0xff8a3a; armour(k, { a: 0xb9772e, b: 0x33302c, g, wide: 1.14 }); const { add, both, mirror, TEAM } = k;
    add('head', ball(.15, 18, 14), 0xb9772e, { p: [0, .09, 0], s: [1, 1.02, 1] }); add('head', ring(.095, .022), 0x33302c, { p: [0, .085, .122], metal: 1 }); add('head', cyl(.09, .09, .02, 20), 0x100d0a, { p: [0, .085, .126], r: [90, 0, 0], metal: 1 }); for (const a of [-1, 0, 1]) add('head', rbox(.02, .11, .012, .004), g, { p: [a * .042, .085, .139], glow: 2.6 });
    mirror('head', cyl(.035, .035, .05, 12), 0x33302c, { p: [.14, .02, .05], r: [0, 0, 90] }); add('head', cyl(.012, .012, .2), STEEL, { p: [-.12, .24, -.05], metal: 1 });
    add('chest', rbox(.34, .32, .2, .06), 0x33302c, { p: [0, .14, -.24] }); for (const x of [-.11, 0, .11]) { add('chest', cyl(.05, .05, .3, 14), TEAM, { p: [x, .26, -.27] }); add('chest', dome(.05), g, { p: [x, .41, -.27], glow: .7 }); }
    both('el', rbox(.14, .16, .16, .04), TEAM, { p: [0, -.15, 0] }); both('ft', rbox(.15, .11, .29, .04, { taper: .85, taperZ: .75 }), 0x33302c, { p: [0, .01, .045] });
  } },
  tether: { name: 'Tether', accent: 0xff5fa2, scale: 1.02, size: { sw: .22 }, build(k) {
    const g = 0xff8fd0; armour(k, { a: 0x2f3f7a, b: 0xd9c27a, g, wide: .94 }); const { add, both, mirror, chain, TEAM } = k;
    add('head', ball(.13, 18, 14), 0x10142b, { p: [0, .1, 0], metal: 1 }); add('head', ball(.055, 12, 10), g, { p: [0, .1, .085], glow: 1.5, s: [1, 1, .6] }); add('head', dome(.142, .42), 0x2f3f7a, { p: [0, .1, -.01], r: [-24, 0, 0] }); add('head', cyl(.11, .125, .06, 16), 0xd9c27a, { p: [0, 0, -.005], metal: .6 });
    add('chest', ring(.34, .022, 40), 0xd9c27a, { p: [0, .2, -.2], r: [0, 0, 0], metal: .8 }); add('chest', ring(.3, .009, 40), g, { p: [0, .2, -.2], glow: 2 }); for (let i = 0; i < 4; i++) add('chest', rbox(.07, .07, .05, .015), TEAM, { p: [Math.cos(i * Math.PI / 2 + .78) * .34, .2 + Math.sin(i * Math.PI / 2 + .78) * .34, -.2], r: [0, 0, i * 90 + 45] }); add('chest', cyl(.05, .06, .12, 12), 0x10142b, { p: [0, .2, -.17], r: [90, 0, 0], metal: 1 });
    chain('sk', 'hips', [0, .02, -.1], 3, .17, { stiff: .8 }); for (let i = 0; i < 3; i++) add('sk' + i, rbox(.3 + i * .04, .2, .02, .008), i == 2 ? TEAM : 0x2f3f7a, { p: [0, -.08, 0] });
  } },
};
export const ORDER = ['dart', 'gale', 'hush', 'anvil', 'mortar', 'tether'];
