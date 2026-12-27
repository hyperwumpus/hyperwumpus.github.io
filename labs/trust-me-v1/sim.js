// Trust Me: rules only, no drawing. Units are tiles and seconds, 60 steps a second. Feet are at (x, y), y points down.
export const W = 24, H = 13, FLOOR = 10, PW = .56, PH = 1.35;
const G = 52, V0 = 18.8, RUN = 7.6, DT = 1 / 60;

// tw = Doug's eye twitches. Up to room 9 a twitch means a lie. From room 10 it means the truth.
export const ROOMS = [
  { say: [{ t: "Welcome! I'm Doug. Walk to the door. Trust me." }], door: 21 },
  { say: [{ t: "There's a gap. Jump it. You've got this." }], gaps: [[10, 3]], door: 21 },
  { say: [{ t: 'Nice solid floor in here. Just run!', tw: 1 }], blocks: [{ x: 11, w: 3, k: 'fall' }], door: 21 },
  { say: [{ t: 'Spikes! Jump as high as you can.', tw: 1 }], spikes: [{ x: 11.2, y: 10, w: 1.2 }, { x: 9, y: 5.6, w: 6, down: 1, pop: 'high' }], blocks: [{ x: 9, y: 4.2, w: 6, h: 1.4 }], door: 21 },
  { say: [{ t: "There's an invisible bridge. Really. Just walk." }], gaps: [[7, 9]], blocks: [{ x: 7, w: 9, k: 'ghost' }], door: 21 },
  { say: [{ t: "There's the door. It definitely won't move.", tw: 1 }, { on: 'hop', t: 'Huh. It has never done that before.', tw: 1 }], hop: 2.4, blocks: [{ x: 10, w: 3, k: 'fall', arm: 'hop' }], door: 21 },
  { say: [{ t: 'Left is right and right is left in here. Sorry.' }], rev: 1, gaps: [[8, 2], [14, 3]], door: 21 },
  { say: [{ t: 'Low road has spikes. Take the high road!', tw: 1 }], blocks: [{ x: 5, y: 8, w: 2, h: 2 }, { x: 8, y: 6.6, w: 9, h: .6, k: 'fall' }], spikes: [{ x: 9, y: 10, w: 7, hide: 7.6 }], door: 21 },
  { say: [{ t: 'The green door is a trap. Take the red one.', tw: 1 }], door: 21, red: 13 },
  { say: [{ t: 'You noticed my eye. I had it fixed.', tw: 1 }, { at: 5, t: 'Now it only twitches when I tell the truth.', tw: 1 }, { at: 8.5, t: 'Jump! NOW!', tw: 1 }], spikes: [{ x: 11, y: 10, w: 2.4, pop: 10 }], door: 21 },
  { say: [{ t: 'Rest under this lamp. It is so cozy.' }, { at: 9.6, t: 'The next bit of floor is fake. Hop it.', tw: 1 }, { at: 15.5, t: 'All clear! Stroll on in.' }], blocks: [{ x: 6, y: 0, w: 2.6, h: 2.4, k: 'crush', trig: 6.4 }, { x: 11.5, w: 2.5, k: 'fall' }], spikes: [{ x: 17.6, y: 10, w: 1.6, pop: 16.6 }], door: 21.4 },
  { say: [{ t: 'The last door! Congratulations.' }, { at: 6, t: 'Okay. Truth. That door goes back to the start.', tw: 1 }, { at: 8.6, t: 'Everyone leaves, so I kept moving the exit. It is down there.', tw: 1 }, { at: 10.4, t: 'Jump in. Trust me.', tw: 1 }], gaps: [[12, 4]], pit: 1, door: 21 },
  { loop: 1, say: [{ t: 'Told you. Want to try trusting me?', tw: 1 }], door: 21 },
];

export function load(n) {
  const r = ROOMS[n], blocks = [], cut = [...(r.gaps || [])];
  for (const b of r.blocks || []) if (b.y === undefined && b.k !== 'ghost') cut.push([b.x, b.w]);
  cut.sort((a, b) => a[0] - b[0]); let x = -2;
  for (const [a, w] of cut) { blocks.push({ x, y: FLOOR, w: a - x, h: 5, k: 'solid', floor: 1 }); x = a + w; }
  blocks.push({ x, y: FLOOR, w: W + 2 - x, h: 5, k: 'solid', floor: 1 });
  for (const b of r.blocks || []) blocks.push({ y: FLOOR, h: b.k === 'ghost' ? .5 : 3, k: 'solid', vy: 0, ...b, on: 0, seen: 0, floor: b.y === undefined && b.k === 'fall' ? 1 : 0 });
  return {
    n, t: 0, blocks, spikes: (r.spikes || []).map(s => ({ ...s, up: s.pop === undefined ? 1 : 0, want: s.pop === undefined ? 1 : 0 })),
    door: r.door, hop: 0, said: 0, line: r.say[0], lineT: 0, end: null, ev: [],
    p: { x: 2, y: FLOOR, vx: 0, vy: 0, ground: 1, face: 1, coy: 0, buf: 0, held: 0, run: 0 },
  };
}
const hit = (p, b) => p.x + PW / 2 > b.x && p.x - PW / 2 < b.x + b.w && p.y > b.y && p.y - PH < b.y + b.h;
function die(s, why) { if (!s.end) { s.end = { why }; s.ev.push('die'); } }

export function step(s, inp) { // inp: {dir, jump}
  const r = ROOMS[s.n], p = s.p; s.ev.length = 0; if (s.end) return s;
  s.t += DT; s.lineT += DT;
  for (let i = s.said + 1; i < r.say.length; i++) { const l = r.say[i]; if ((l.at !== undefined && p.x > l.at) || (l.on === 'hop' && s.hop)) { s.said = i; s.line = l; s.lineT = 0; s.ev.push('say'); } }
  // run
  const dir = (r.rev ? -1 : 1) * inp.dir, tgt = dir * RUN, acc = (p.ground ? 95 : 62) * DT;
  p.vx += Math.max(-acc, Math.min(acc, tgt - p.vx)); if (dir) p.face = dir; p.run += Math.abs(p.vx) * DT;
  // jump: a little late or a little early still counts
  if (inp.jump && !p.held) p.buf = .12; p.coy = p.ground ? .1 : p.coy - DT; p.buf -= DT;
  if (p.buf > 0 && p.coy > 0) { p.vy = -V0; p.buf = p.coy = 0; p.ground = 0; p.cut = 0; s.ev.push('jump'); }
  if (!inp.jump && p.vy < 0 && !p.cut) { p.vy *= .5; p.cut = 1; }
  p.held = inp.jump;
  p.vy = Math.min(20, p.vy + G * (p.vy > 0 ? 1.55 : Math.abs(p.vy) < 5 && inp.jump ? .6 : 1) * DT);
  // move sideways, then up and down
  p.x += p.vx * DT; p.x = Math.max(PW / 2, Math.min(W - PW / 2, p.x));
  for (const b of s.blocks) if (hit(p, b)) { p.x = p.vx > 0 ? b.x - PW / 2 : b.x + b.w + PW / 2; p.vx = 0; }
  const was = p.ground, fell = p.vy; p.y += p.vy * DT; p.ground = 0;
  for (const b of s.blocks) if (hit(p, b)) {
    if (b.k === 'crush' && b.on && b.vy > 0) { die(s, 'crush'); return s; }
    if (p.vy > 0) { p.y = b.y; p.ground = 1; if (b.k === 'ghost') b.seen = 1; if (b.k === 'fall' && !b.on && (!b.arm || s.hop)) { b.on = 1; s.ev.push('crack'); } }
    else { // slide past a corner instead of bonking on it
      const l = p.x + PW / 2 - b.x, q = b.x + b.w - (p.x - PW / 2);
      if (l < .3) p.x -= l; else if (q < .3) p.x += q; else p.y = b.y + b.h + PH;
    }
    p.vy = p.vy > 0 || p.y - PH >= b.y + b.h - .01 ? 0 : p.vy;
  }
  if (p.ground && !was && fell > 6) s.ev.push('land');
  // traps
  for (const b of s.blocks) {
    if (b.k === 'fall' && b.on) { b.on += DT; if (b.on > 1.06) { b.vy += 60 * DT; b.y += b.vy * DT; } }
    if (b.k === 'crush') {
      if (!b.on && p.x > b.trig) { b.on = 1; s.ev.push('crack'); }
      if (b.on && !b.down) { b.on += DT; if (b.on > 1.22) { b.vy += 90 * DT; b.y += b.vy * DT; if (hit(p, b)) die(s, 'crush'); if (b.y + b.h >= FLOOR) { b.y = FLOOR - b.h; b.vy = 0; b.down = 1; s.ev.push('slam'); } } }
      else if (b.down) { b.down += DT; if (b.down > 1.5 && b.y > 0) b.y = Math.max(0, b.y - 5 * DT); }
    }
  }
  for (const k of s.spikes) {
    if (!k.want && k.pop !== undefined && (k.pop === 'high' ? p.y < 7.7 && p.x > k.x && p.x < k.x + k.w : p.x > k.pop)) { k.want = 1; s.ev.push('spike'); }
    if (k.want && k.hide && p.x > k.hide && p.y > 8.5) { k.want = 0; k.hide = 0; k.pop = undefined; s.ev.push('spike'); }
    k.up += Math.max(-DT * 9, Math.min(DT * 9, k.want - k.up));
    if (k.up > .6 && p.x + PW * .3 > k.x + .12 && p.x - PW * .3 < k.x + k.w - .12 && (k.down ? p.y - PH < k.y + .5 : p.y > k.y - .5 && p.y - PH < k.y)) die(s, 'spike');
  }
  if (p.y > H + 1.5) { if (r.pit && p.x > 11.5 && p.x < 16.5) { s.end = { win: 1 }; } else die(s, 'fall'); }
  const at = d => Math.abs(p.x - d) < .55 && p.y > FLOOR - 1.2 && p.y <= FLOOR + .01;
  if (r.red && at(r.red)) die(s, 'door');
  if (r.hop && !s.hop && p.x > s.door - 2.2) { s.hop = 1; s.door = r.hop; s.ev.push('hop'); }
  else if (r.hop && s.hop === 1 && p.x < s.door + 2.2 && p.ground) { s.hop = 2; }
  if (!s.end && at(s.door)) { s.end = { next: 1 }; s.ev.push('door'); }
  return s;
}
