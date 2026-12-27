// Pass the Kazoo v2: walk the house, win over your siblings, lead a kazoo parade.
'use strict';
// Jingle Bells chorus (1857, public domain): [midi, beats]
const A = [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],
  [77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5]];
const SONG1 = A.concat([[76,1],[74,1],[74,1],[76,1],[74,2],[79,2]]);
const SONG2 = A.concat([[79,1],[79,1],[77,1],[74,1],[72,4]]);
const SONG = SONG1.concat(SONG2, SONG1, SONG2);
const BEATS = SONG.reduce((s, n) => s + n[1], 0);


let muted = false;
let ac, osc, osc2, amp, master;
function audio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  ac = new C();
  master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination);
  amp = ac.createGain(); amp.gain.value = 0;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.1;
  osc = ac.createOscillator(); osc.type = 'sawtooth'; osc2 = ac.createOscillator(); osc2.type = 'square';
  const g2 = ac.createGain(); g2.gain.value = .25;
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 6.5; lg.gain.value = 14;
  lfo.connect(lg); lg.connect(osc.detune); lg.connect(osc2.detune);
  osc.connect(bp); osc2.connect(g2); g2.connect(bp); bp.connect(amp); amp.connect(master);
  osc.start(); osc2.start(); lfo.start();
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function blip(f1, f2, dur, type = 'square', vol = .12) {
  if (!ac) return;
  const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + dur);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(a); a.connect(master); o.start(t); o.stop(t + dur + .02);
}
function noteAt(beat) {
  let s = 0;
  for (const [m, d] of SONG) { if (beat < s + d) return { m, gap: s + d - beat < .12 }; s += d; }
  return { m: 72, gap: false };
}
function sound(on) {
  if (!ac) return;
  const t = ac.currentTime;
  if (on) {
    const n = noteAt(S.mel % BEATS);
    osc.frequency.setTargetAtTime(hz(n.m - 12), t, .015); osc2.frequency.setTargetAtTime(hz(n.m - 12) * 1.005, t, .015);
    amp.gain.setTargetAtTime(n.gap ? .05 : .55, t, .012);
  } else amp.gain.setTargetAtTime(0, t, .03);
}

/* ---------- drawing ---------- */
function rr(x, y, w, h, r, fill, stroke, lw = 4) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function circ(x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); }
function text(s, x, y, size, color = '#fff', align = 'center', weight = 800) {
  g.font = `${weight} ${size}px ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
}
const INK = '#2a1a2e';
function person(o) {
  const { x, y, h, shirt, hair, skin = '#f2c29b', style, dir = 1, step = 0, adult, face, hop = 0 } = o;
  const s = h / 110;
  g.save(); g.translate(x, y - Math.sin(hop / .3 * Math.PI) * 16); g.scale(s, s);
  g.fillStyle = '#0003'; g.beginPath(); g.ellipse(0, 0, 28, 6, 0, 0, 7); g.fill();
  const sw = Math.sin(step) * 7;
  g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 13;
  g.beginPath(); g.moveTo(-9, -26); g.lineTo(-10 + sw, -5); g.moveTo(9, -26); g.lineTo(10 - sw, -5); g.stroke();
  rr(-22, -62, 44, 40, 14, shirt, INK, 4);
  g.lineWidth = 9; g.beginPath(); g.moveTo(-19, -52); g.lineTo(-28, face === 'mad' ? -68 : -36); g.moveTo(19, -52); g.lineTo(28, face === 'mad' ? -68 : -36); g.stroke();
  const hy = -84;
  if (style === 'long' || adult === 'Mom') rr(-30, hy - 24, 60, 62, 26, hair, INK, 4);
  if (style === 'buns') { circ(-24, hy - 20, 13, hair); circ(24, hy - 20, 13, hair); }
  circ(0, hy, 27, INK); circ(0, hy, 24, skin);
  g.fillStyle = hair; g.beginPath(); g.arc(0, hy - 2, 25, Math.PI * 1.03, Math.PI * 1.97); g.quadraticCurveTo(0, hy - 8, -24, hy - 4); g.fill();
  if (style === 'spike') for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 9 - 7, hy - 20); g.lineTo(i * 10, hy - 36); g.lineTo(i * 9 + 7, hy - 20); g.fill(); }
  if (style === 'cowlick') { g.strokeStyle = hair; g.lineWidth = 6; g.beginPath(); g.moveTo(0, hy - 24); g.quadraticCurveTo(3, hy - 42, 15, hy - 36); g.stroke(); }
  if (style === 'flop') { g.beginPath(); g.ellipse(10, hy - 18, 18, 10, .3, 0, 7); g.fill(); }
  const ex = dir * 3;
  circ(-9 + ex, hy, 3.6, INK); circ(9 + ex, hy, 3.6, INK);
  circ(-15 + ex, hy + 8, 4, '#ff8a8a66'); circ(15 + ex, hy + 8, 4, '#ff8a8a66');
  g.strokeStyle = INK; g.lineWidth = 3;
  if (face === 'mad') { g.beginPath(); g.moveTo(-15 + ex, hy - 10); g.lineTo(-4 + ex, hy - 5); g.moveTo(15 + ex, hy - 10); g.lineTo(4 + ex, hy - 5); g.stroke(); g.beginPath(); g.moveTo(-6 + ex, hy + 13); g.lineTo(6 + ex, hy + 13); g.stroke(); }
  else if (face === 'buzz') circ(ex, hy + 12, 5, INK);
  else { g.beginPath(); g.arc(ex, hy + 7, 7, .25, Math.PI - .25); g.stroke(); }
  if (adult === 'Dad') { g.fillStyle = hair; g.beginPath(); g.arc(ex, hy + 10, 15, 0, Math.PI); g.fill(); rr(ex - 7, hy + 12, 14, 4, 2, INK); }
  g.restore();
}
function kazoo(x, y, s = 1, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  rr(-20, -7, 40, 14, 7, '#ffd23f', INK, 3); circ(4, -9, 7, INK); circ(4, -9, 4.5, '#ff5a5a');
  g.restore();
}

/* ---------- the house ---------- */
const cv = document.getElementById('c'), g = cv.getContext('2d');
const W = 720, H = 1280, T = 60, COLS = 24, ROWS = 28;
const solid = Array.from({ length: ROWS }, () => Array(COLS).fill(0)); // 1 wall, 2 furniture
const fill = (x, y, w, h, v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[j][i] = v; };
fill(0, 0, COLS, 1, 1); fill(0, ROWS - 1, COLS, 1, 1); fill(0, 0, 1, ROWS, 1); fill(COLS - 1, 0, 1, ROWS, 1);
fill(8, 1, 1, 8, 1); fill(16, 1, 1, 8, 1);                 // upstairs-side room walls
fill(1, 9, 22, 1, 1); fill(3, 9, 3, 1, 0); fill(11, 9, 3, 1, 0); fill(18, 9, 3, 1, 0); // room doors
fill(1, 13, 22, 1, 1); fill(5, 13, 4, 1, 0); fill(17, 13, 3, 1, 0);  // hallway to living and kitchen
fill(14, 14, 1, 13, 1); fill(14, 17, 1, 3, 0); fill(14, 23, 1, 2, 0); // living | kitchen

const ROOMS = [
  { n: "MOM & DAD'S ROOM", x: 1, y: 1, w: 7, h: 8, c: '#7d6aa8' }, { n: "DAD'S OFFICE", x: 9, y: 1, w: 7, h: 8, c: '#5f7d8c' },
  { n: "KIDS' ROOM", x: 17, y: 1, w: 6, h: 8, c: '#6f86c9' }, { n: 'HALLWAY', x: 1, y: 10, w: 22, h: 3, c: '#a9795a' },
  { n: 'LIVING ROOM', x: 1, y: 14, w: 13, h: 13, c: '#b8655a' }, { n: 'KITCHEN', x: 15, y: 14, w: 8, h: 13, c: '#d9ab62' },
];
// furniture: tile rectangle, kind
const STUFF = [
  [1, 1, 3, 4, 'bed'], [6, 1, 2, 1, 'dresser'], [11, 3, 3, 2, 'desk'], [9, 1, 2, 1, 'shelf'], [17, 1, 2, 3, 'bunk'], [21, 1, 2, 3, 'bunk'],
  [4, 18, 5, 2, 'couch'], [1, 14, 2, 2, 'tree'], [10, 24, 3, 2, 'table'], [1, 25, 3, 2, 'stable'],
  [18, 19, 3, 3, 'island'], [21, 14, 2, 2, 'fridge'], [15, 26, 8, 1, 'counter'], [1, 10, 2, 1, 'coats'],
];
for (const [x, y, w, h] of STUFF) fill(x, y, w, h, 2);
const px = t => t * T + T / 2;
const blocked = (x, y) => { const i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 || j < 0 || i >= COLS || j >= ROWS || solid[j][i] > 0; };
const walls = (x, y) => (solid[Math.floor(y / T)] || [])[Math.floor(x / T)] === 1;
function canSee(a, b) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 20);
  for (let i = 1; i < n; i++) if (walls(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
  return true;
}
function move(a, dx, dy) {
  const r = 17, hit = (x, y) => blocked(x - r, y - r) || blocked(x + r, y - r) || blocked(x - r, y + r) || blocked(x + r, y + r);
  if (!hit(a.x + dx, a.y)) a.x += dx;
  if (!hit(a.x, a.y + dy)) a.y += dy;
}
function path(from, to) { // breadth-first over tiles
  const s = [Math.floor(from.x / T), Math.floor(from.y / T)];
  let t = [Math.floor(to.x / T), Math.floor(to.y / T)];
  const key = (i, j) => j * COLS + i, prev = new Map([[key(...s), null]]), q = [s];
  let best = s, bd = 1e9;
  while (q.length) {
    const [i, j] = q.shift(), d = Math.hypot(i - t[0], j - t[1]);
    if (d < bd) { bd = d; best = [i, j]; if (!d) break; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + a, y = j + b;
      if (solid[y]?.[x] === 0 && !prev.has(key(x, y))) { prev.set(key(x, y), [i, j]); q.push([x, y]); }
    }
  }
  const out = [];
  for (let c = best; c; c = prev.get(key(...c))) out.unshift({ x: px(c[0]), y: px(c[1]) });
  if (out.length > 1) out.shift();
  return out;
}

/* ---------- people and things ---------- */
const at = (i, j) => ({ x: px(i), y: px(j) });
const KIDS = [
  { id: 'theo', name: 'Theo', ...at(4, 11), shirt: '#2f9e8f', hair: '#2b1d16', style: 'flop', h: 96, ask: 'Buzz Dad WHILE he\'s on his call.', thanks: 'LEGEND. I\'m in.' },
  { id: 'finn', name: 'Finn', ...at(21, 24), shirt: '#e2703a', hair: '#c9822e', style: 'spike', h: 86, ask: 'Get me a cookie. Don\'t let Mom see.', thanks: 'Mmf. I\'m in.' },
  { id: 'maya', name: 'Maya', ...at(3, 23), shirt: '#8a5cd6', hair: '#5a3220', style: 'long', h: 104, ask: 'The nativity needs Dad\'s bathrobe.', thanks: 'A shepherd! Okay, I\'m in.' },
  { id: 'posy', name: 'Posy', ...at(19, 6), shirt: '#e6568f', hair: '#7a4a24', style: 'buns', h: 78, ask: 'Hide this kazoo in the present pile.', thanks: 'Hee hee. I\'m in.' },
];
const ITEMS = {
  cookie: { ...at(19, 25), icon: '🍪', name: 'cookie', to: 'finn' },
  robe: { ...at(5, 2), icon: '🥋', name: 'bathrobe', to: 'maya' },
  spare: { ...at(20, 6), icon: '🎁', name: 'secret kazoo', to: 'pile' },
};
const PILE = at(9, 25), TREE = at(3, 16), FRIDGE = at(20, 15), DESK = at(12, 5);
const GRUMBLE = ['I heard that.', 'Hand it over.', 'WHO bought these?', 'It is BEDTIME.', 'My ears, child.'];

let S, buzzing = false, last = 0;
const keys = new Set(), stick = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 }, buzzIds = new Set();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function reset(mode = 'title') {
  S = {
    mode, t: 0, mel: 0, noise: 0, kazoo: true, carry: null, done: {}, crew: [], trail: [], bubbles: [], notes: [], endT: 0, busts: 0, hint: '', hintT: 0, sleigh: 0,
    me: { ...at(7, 22), dir: 1, step: 0 },
    kids: KIDS.map(k => ({ ...k, step: 0, said: 0 })),
    items: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, { ...v, home: { x: v.x, y: v.y }, gone: false }])),
    parents: [
      { name: 'Mom', ...at(17, 17), shirt: '#c2443d', hair: '#3b231a', route: [at(17, 23), at(11, 21), at(17, 17), at(19, 24)], r: 0, state: 'walk', wait: 2, path: [], seen: 0, step: 0, dir: 1, call: false, clock: 0 },
      { name: 'Dad', ...DESK, shirt: '#3d6b45', hair: '#4a3627', route: [at(11, 11), at(8, 22), at(4, 5)], r: 0, state: 'call', wait: 0, path: [], seen: 0, step: 0, dir: 1, call: true, clock: 14 },
    ],
  };
}
reset();

function say(who, text, t = 2.2) { S.bubbles = S.bubbles.filter(b => b.who !== who); S.bubbles.push({ who, text, t }); }
function hint(text, t = 3) { S.hint = text; S.hintT = t; }
function join(k) {
  S.done[k.id] = true; S.crew.push(k.id); say(k, k.thanks, 2.6); S.sleigh++;
  blip(660, 1320, .3, 'triangle', .18);
  hint(S.crew.length === 4 ? 'Everyone is in! PARADE to the tree and buzz!' : `${k.name} joined your parade!`, 4);
}
// what the GRAB button would do right now
function action() {
  if (!S.kazoo && dist(S.me, FRIDGE) < 110) return { label: 'CLIMB', run() { S.kazoo = true; hint('Kazoo rescued!'); blip(400, 1000, .25, 'triangle', .18); } };
  if (S.carry) {
    const it = S.items[S.carry];
    if (it.to === 'pile' && dist(S.me, PILE) < 120) return { label: 'HIDE IT', run() { it.gone = true; S.carry = null; join(S.kids.find(k => k.id === 'posy')); } };
    const k = S.kids.find(k => k.id === it.to);
    if (k && dist(S.me, k) < 100) return { label: 'GIVE', run() { it.gone = true; S.carry = null; join(k); } };
    return null;
  }
  for (const [id, it] of Object.entries(S.items))
    if (!it.gone && dist(S.me, it) < 85) return { label: 'GRAB', run() { S.carry = id; blip(500, 800, .12, 'triangle', .15); hint(it.to === 'pile' ? 'Take it to the present pile.' : `Take the ${it.name} to ${S.kids.find(k => k.id === it.to).name}.`, 4); } };
  return null;
}
function grab() { if (S.mode !== 'play') return; const a = action(); if (a) a.run(); }

// the next thing to do, so it is never unclear
function goal() {
  const dad = S.parents[1];
  if (!S.kazoo) return { text: 'Get your kazoo off the FRIDGE', p: FRIDGE };
  if (S.carry) { const it = S.items[S.carry]; return { text: it.to === 'pile' ? 'Hide it in the PRESENT PILE' : `Bring it to ${S.kids.find(k => k.id === it.to).name.toUpperCase()}`, p: it.to === 'pile' ? PILE : S.kids.find(k => k.id === it.to) }; }
  const k = S.kids.find(k => !S.done[k.id]);
  if (!k) return { text: 'PARADE to the tree and BUZZ', p: TREE };
  const order = S.kids.filter(k => !S.done[k.id]).sort((a, b) => dist(S.me, a) - dist(S.me, b));
  const n = order.find(k => k.said) || order[0];
  if (!n.said) return { text: `Go see ${n.name.toUpperCase()}`, p: n };
  if (n.id === 'theo') return { text: dad.call ? 'Buzz by DAD, he\'s on his call!' : 'Wait for Dad\'s call to start', p: dad };
  const it = Object.values(S.items).find(i => i.to === (n.id === 'posy' ? 'pile' : n.id));
  return { text: `Find the ${it.name.toUpperCase()}`, p: it };
}

/* ---------- parents ---------- */
function follow(p, speed, dt) {
  const n = p.path[0]; if (!n) return true;
  const d = dist(p, n), m = speed * dt;
  if (d <= m) { p.x = n.x; p.y = n.y; p.path.shift(); }
  else { p.dir = Math.sign(n.x - p.x) || p.dir; p.x += (n.x - p.x) / d * m; p.y += (n.y - p.y) / d * m; }
  p.step += dt * 9; return !p.path.length;
}
function goTo(p, state, where) { p.state = state; p.path = path(p, where); }
function caught(p) {
  S.busts++; S.noise = 0; buzzing = false; buzzIds.clear(); keys.delete(' '); sound(false);
  if (S.carry) { const it = S.items[S.carry]; it.x = it.home.x; it.y = it.home.y; S.carry = null; say(p, `And the ${it.name} goes back.`, 2.5); }
  else say(p, 'TOP. OF. THE FRIDGE.', 2.5);
  if (S.kazoo) { S.kazoo = false; hint('Kazoo confiscated! Sneak to the fridge.', 4); }
  blip(500, 90, .6, 'sawtooth', .2);
  p.seen = 0; p.wait = 3; p.state = 'wait'; p.path = [];
}
function parent(p, dt) {
  const sees = dist(p, S.me) < 340 && canSee(p, S.me);
  const naughty = S.noise > 0 || S.carry;
  if (p.name === 'Dad') {
    p.clock -= dt;
    if (p.state === 'call') {
      if (S.noise > 0 && dist(p, S.me) < 190 && canSee(p, S.me) && !S.done.theo && S.kids[0].said) {
        join(S.kids[0]); say(p, 'Sorry, that was... a goose?!', 2.4); p.call = false; p.state = 'wait'; p.wait = 1.6; p.clock = 14; return;
      }
      if (p.clock <= 0) { p.call = false; p.clock = 14; p.state = 'walk'; p.path = path(p, p.route[p.r]); }
      return;
    }
    if (p.clock <= 0 && p.state === 'walk') { p.state = 'tocall'; p.path = path(p, DESK); }
    if (p.state === 'tocall' && follow(p, 130, dt)) { p.state = 'call'; p.call = true; p.clock = 14; say(p, 'Hi, yes, I can hear you.', 2); return; }
  }
  if (p.state !== 'chase' && p.state !== 'wait' && sees && naughty) {
    p.state = 'chase'; p.seen = 0; p.re = 0; p.call = false; say(p, GRUMBLE[Math.floor(Math.random() * GRUMBLE.length)], 1.6); blip(600, 1100, .12, 'square', .08);
  }
  if (p.state === 'chase') {
    p.seen = sees ? 0 : p.seen + dt;
    if ((p.re -= dt) <= 0) { p.re = .25; if (p.seen < .8) p.path = path(p, S.me); }
    const near = dist(p, S.me);
    if (near < 80 && sees) { p.x += (S.me.x - p.x) / near * 185 * dt; p.y += (S.me.y - p.y) / near * 185 * dt; p.step += dt * 9; }
    else follow(p, 185, dt);
    if (dist(p, S.me) < 38) return caught(p);
    if (p.seen > 2.2) { p.state = 'wait'; p.wait = 1.5; say(p, 'Where did you go...', 1.5); }
    return;
  }
  if (p.state === 'wait') { if ((p.wait -= dt) <= 0) { p.state = 'walk'; p.path = path(p, p.route[p.r]); } return; }
  if (p.state === 'check') { if (follow(p, 140, dt)) { p.state = 'wait'; p.wait = 1.5; } return; }
  if (p.state === 'walk') {
    if (!p.path.length) p.path = path(p, p.route[p.r]);
    if (follow(p, 95, dt)) { p.r = (p.r + 1) % p.route.length; p.state = 'wait'; p.wait = 2.5; }
  }
}
function honkHeard() { // a buzz carries: parents come to look, which also lets you lure them away
  for (const p of S.parents) if ((p.state === 'walk' || p.state === 'wait') && dist(p, S.me) < 520) { goTo(p, 'check', { x: S.me.x, y: S.me.y }); say(p, '?', 1); }
}

let honkT = 0;
function update(dt) {
  S.bubbles.forEach(b => b.t -= dt); S.bubbles = S.bubbles.filter(b => b.t > 0); S.hintT -= dt;
  S.notes.forEach(n => { n.t += dt; n.x += n.vx * dt; n.y -= 70 * dt; }); S.notes = S.notes.filter(n => n.t < 1.2);
  if (S.mode === 'win') { S.endT += dt; return; }
  if (S.mode !== 'play') return;
  S.t += dt; S.noise = Math.max(0, S.noise - dt); honkT -= dt;
  let dx = stick.dx + (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let dy = stick.dy + (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const m = Math.hypot(dx, dy);
  if (m > .1) {
    const k = 235 * Math.min(1, m) / m * dt;
    move(S.me, dx * k, dy * k); S.me.dir = Math.sign(Math.round(dx)) || S.me.dir; S.me.step += dt * 11;
  }
  const last = S.trail[0];
  if (!last || dist(last, S.me) > 6) { S.trail.unshift({ x: S.me.x, y: S.me.y }); S.trail.length = Math.min(S.trail.length, 80); }
  S.crew.forEach((id, i) => {
    const k = S.kids.find(k => k.id === id), want = S.trail[Math.min(S.trail.length - 1, (i + 1) * 9)];
    if (!want) return;
    const d = dist(k, want);
    if (d > 500) { k.x = want.x; k.y = want.y; }
    else if (d > 30) { const v = Math.min(d, 260 * dt); const q = d > 90 ? path(k, want)[0] || want : want, e = dist(k, q) || 1; k.x += (q.x - k.x) / e * v; k.y += (q.y - k.y) / e * v; k.step += dt * 11; }
  });
  for (const k of S.kids) if (!S.done[k.id] && !k.said && dist(S.me, k) < 120) { k.said = 1; say(k, k.ask, 4); hint(`${k.name}: ${k.ask}`, 5); }

  const playing = buzzing && S.kazoo;
  sound(playing);
  if (playing) {
    S.noise = .6; S.mel += 2.4 * dt;
    if (honkT <= 0) { honkT = .8; honkHeard(); }
    if (Math.random() < dt * (8 + S.crew.length * 6)) S.notes.push({ x: S.me.x + Math.random() * 40 - 10, y: S.me.y - 60, vx: Math.random() * 60 - 20, t: 0 });
    if (S.crew.length === 4 && dist(S.me, TREE) < 190) { S.mode = 'win'; S.endT = 0; S.sleigh = 5; sound(false); S.bubbles = []; fanfare(); return; }
  }
  for (const p of S.parents) parent(p, dt);
}
function fanfare() { [72, 76, 79, 84].forEach((m, i) => setTimeout(() => blip(hz(m), hz(m), .4, 'sawtooth', .1), i * 130)); }

/* ---------- screen ---------- */
const INK2 = INK;
let cam = { x: 0, y: 0 };
const Z = .82, VW = W / Z, VH = H / Z;
function emoji(e, x, y, s) { text(e, x, y, s); }
function drawHouse(t) {
  g.fillStyle = '#1b1430'; g.fillRect(0, 0, COLS * T, ROWS * T);
  for (const r of ROOMS) {
    g.fillStyle = r.c; g.fillRect(r.x * T, r.y * T, r.w * T, r.h * T);
    g.fillStyle = '#ffffff10';
    for (let j = 0; j < r.h; j++) for (let i = j % 2; i < r.w; i += 2) g.fillRect((r.x + i) * T, (r.y + j) * T, T, T);
    text(r.n, (r.x + r.w / 2) * T, (r.y + r.h) * T - 24, 22, '#ffffff66');
  }
  // door floors
  for (let j = 1; j < ROWS - 1; j++) for (let i = 1; i < COLS - 1; i++) if (!solid[j][i] && !ROOMS.some(r => i >= r.x && i < r.x + r.w && j >= r.y && j < r.y + r.h)) { g.fillStyle = '#8a6248'; g.fillRect(i * T, j * T, T, T); }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (solid[j][i] === 1) {
    g.fillStyle = '#3a2a44'; g.fillRect(i * T, j * T, T, T);
    if (j === 0 || solid[j - 1][i] !== 1) { g.fillStyle = '#f3e2c4'; g.fillRect(i * T, j * T, T, 12); }
  }
  // decorations: rugs, windows, lights, pictures
  const rug = (x, y, w, h, c) => { rr(x * T, y * T, w * T, h * T, 30, c, '#ffffff55', 6); };
  rug(2, 5.6, 5, 2.4, '#5b4a86'); rug(10, 5.6, 5, 2.4, '#44606e'); rug(18, 5, 4, 3, '#e6568f88'); rug(2, 10.6, 20, 1.8, '#7b2f3e88'); rug(16.5, 18, 5.5, 5.4, '#c68f4a');
  for (const x of [4.6, 12.6, 19.8]) { rr(x * T - 40, 12, 80, 62, 6, '#1a2a5c', '#f4e3c8', 6); g.fillStyle = '#f4e3c8'; g.fillRect(x * T - 3, 12, 6, 62); for (let i = 0; i < 9; i++) circ(x * T - 32 + (i * 29) % 64, 18 + (i * 17 + t * 22) % 50, 2, '#fff'); }
  for (const x of [3, 11, 20]) { rr(x * T - 24, 9 * T + 16, 48, 36, 4, '#f4e3c8', INK, 3); text(x === 11 ? '🏔️' : '🖼️', x * T, 9 * T + 34, 22); }
  for (let x = T; x < 23 * T; x += 34) { const c = ['#ff5a5a', '#ffd23f', '#58d68d', '#5ab4ff'][(x / 34 | 0) % 4], y = 13 * T + 20 + Math.sin(x / 34) * 6; if (walls(x, 13 * T + 5)) { g.globalAlpha = .6 + .4 * Math.sin(t * 3 + x); circ(x, y, 7, c); g.globalAlpha = 1; } }
  for (const [e, x, y] of [['🪴', 13, 15], ['🧸', 17.5, 7.6], ['🎈', 22, 7.6], ['🧦', 4, 14.4], ['🧦', 5.2, 14.4], ['🔥', 4.6, 15.3], ['🪑', 17, 16], ['🪑', 18.4, 16], ['🥛', 16, 26.4], ['🍎', 22, 26.4], ['📚', 15, 2], ['🛏️', 6.5, 7.6]]) text(e, x * T, y * T, 44);
  // rug and present pile
  g.fillStyle = '#7b2f3e'; g.beginPath(); g.ellipse(px(6), px(22), 190, 100, 0, 0, 7); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.stroke();
  [['#d9485f', -40, 6, 52], ['#3f8f7a', 14, 12, 46], ['#3f6fd0', -8, -28, 40]].forEach(([c, x, y, s]) => { rr(PILE.x + x, PILE.y + y - s / 2, s, s, 6, c, INK, 3); g.fillStyle = '#ffd23f'; g.fillRect(PILE.x + x + s / 2 - 4, PILE.y + y - s / 2, 8, s); });
  for (const [x, y, w, h, kind] of STUFF) {
    const X = x * T + 4, Y = y * T + 4, Wd = w * T - 8, Ht = h * T - 8, cx = X + Wd / 2, cy = Y + Ht / 2;
    const box = (c, r = 14) => rr(X, Y, Wd, Ht, r, c, INK, 4);
    if (kind === 'bed' || kind === 'bunk') { box('#8c5a3c'); rr(X + 8, Y + 8, Wd - 16, 44, 10, '#fff', INK, 3); rr(X + 8, Y + 60, Wd - 16, Ht - 68, 10, kind === 'bed' ? '#d9485f' : '#3f6fd0', INK, 3); }
    else if (kind === 'desk') { box('#a9764f'); rr(cx - 34, Y + 14, 68, 44, 6, '#9fd8ff', INK, 4); emoji('☕', X + 26, cy + 14, 28); }
    else if (kind === 'couch') { box('#357866', 26); rr(X + 16, Y + 34, Wd - 32, Ht - 42, 16, '#4aa58d', INK, 3); }
    else if (kind === 'tree') { emoji('🎄', cx, cy - 14, 140); }
    else if (kind === 'table') { box('#a9764f', 40); emoji('🚢', cx - 30, cy, 30); emoji('⚓', cx + 34, cy, 30); }
    else if (kind === 'stable') { box('#c99a5b'); emoji('🌟', cx, Y + 22, 34); emoji('👶', cx, cy + 16, 34); emoji('🐑', X + 30, cy + 20, 30); }
    else if (kind === 'island' || kind === 'counter') { box('#e8e2d6'); if (kind === 'island') { emoji('🥣', cx - 30, cy - 24, 40); emoji('🧁', cx + 30, cy + 24, 40); } }
    else if (kind === 'fridge') { box('#eef3f7'); g.fillStyle = INK; g.fillRect(X, cy, Wd, 4); rr(X + 12, cy + 14, 8, 30, 4, '#8b98a8'); if (!S.kazoo) kazoo(cx, Y + 22 + Math.sin(t * 6) * 4, 1.6, -.2); }
    else { box('#8c5a3c'); if (kind === 'coats') emoji('🧥🧣', cx, cy, 30); }
  }
}
function who(o, extra) { person({ x: o.x, y: o.y + 16, h: o.h, shirt: o.shirt, hair: o.hair, skin: o.skin, style: o.style, dir: o.dir || 1, step: o.step, ...extra }); }
function drawWorld(t) {
  drawHouse(t);
  for (const it of Object.values(S.items)) if (!it.gone && S.carry !== Object.keys(S.items).find(k => S.items[k] === it)) {
    g.fillStyle = '#fff27a55'; g.beginPath(); g.arc(it.x, it.y, 30 + Math.sin(t * 5) * 5, 0, 7); g.fill(); emoji(it.icon, it.x, it.y, 40);
  }
  const all = [
    ...S.kids.map(k => ({ y: k.y, d() { who(k, { face: S.crew.includes(k.id) && buzzing ? 'buzz' : null }); text(k.name, k.x, k.y + 30, 18, '#fff'); if (S.crew.includes(k.id) && buzzing) kazoo(k.x + 4, k.y + 16 - k.h * .62, .6); if (!S.done[k.id]) { circ(k.x, k.y - k.h - 4, 17, '#ffd23f'); text('!', k.x, k.y - k.h - 3, 24, INK); } } })),
    ...S.parents.map(p => ({ y: p.y, d() {
      person({ x: p.x, y: p.y + 16, h: 132, shirt: p.shirt, hair: p.hair, adult: p.name, dir: p.dir, step: p.path.length ? p.step : 0, face: p.state === 'chase' ? 'mad' : null });
      text(p.name, p.x, p.y + 30, 18, '#ffd7d0');
      if (p.state === 'chase') { circ(p.x, p.y - 132, 19, '#ff5a5a'); text('!', p.x, p.y - 131, 28); }
      if (p.call) emoji('📱', p.x + 34, p.y - 66, 34);
    } })),
    { y: S.me.y, d() {
      g.strokeStyle = '#fff27a'; g.lineWidth = 5; g.beginPath(); g.ellipse(S.me.x, S.me.y + 16, 34, 11, 0, 0, 7); g.stroke();
      who({ ...S.me, h: 80, shirt: '#3f7ee8', hair: '#e0b04a', skin: '#f9d7b5', style: 'cowlick', step: stick.id !== null || keys.size ? S.me.step : 0 }, { face: buzzing && S.kazoo ? 'buzz' : null });
      if (S.kazoo) kazoo(S.me.x + (buzzing ? 4 : 22), S.me.y + 16 - (buzzing ? 50 : 28), .6, buzzing ? Math.sin(t * 40) * .1 : -.4);
      if (S.carry) emoji(S.items[S.carry].icon, S.me.x, S.me.y - 82, 38);
    } },
  ];
  all.sort((a, b) => a.y - b.y).forEach(o => o.d());
  for (const n of S.notes) { g.globalAlpha = 1 - n.t / 1.2; text('♪', n.x, n.y, 34, '#fff27a'); g.globalAlpha = 1; }
  for (const b of S.bubbles) {
    const w = b.who; g.font = '800 21px ui-rounded, system-ui, sans-serif';
    const tw = g.measureText(b.text).width + 26, bx = clamp(w.x - tw / 2, cam.x + 8, cam.x + VW - tw - 8), y = w.y - (w.h || 132) - 34;
    rr(bx, y - 20, tw, 40, 14, '#fff', INK, 3); text(b.text, bx + tw / 2, y + 1, 21, INK);
  }
}
const BUZZ = { x: 610, y: 1150, r: 92 }, GRAB = { x: 428, y: 1186, r: 66 };
function hud(t) {
  const q = goal(), dx = (q.p.x - cam.x) * Z, dy = (q.p.y - cam.y) * Z;
  if (dx < 30 || dx > W - 30 || dy < 180 || dy > H - 250) {
    const a = Math.atan2(dy - 640, dx - 360), x = 360 + Math.cos(a) * 280, y = 640 + Math.sin(a) * 390;
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(34, 0); g.lineTo(-18, -26); g.lineTo(-18, 26); g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.restore();
  } else text('▼', dx, dy - 108 + Math.sin(t * 6) * 8, 40, '#ffd23f');
  rr(16, 14, 688, 104, 20, '#141b42ee', '#5a6ac0', 3);
  text('NEXT', 40, 45, 20, '#9fb4ff', 'left'); text(q.text, 360, 82, 31, '#fff');
  for (let i = 0; i < 4; i++) circ(270 + i * 34, 45, 11, i < S.crew.length ? '#58d68d' : '#3a4270');
  text(`${S.crew.length}/4 kids`, 420, 45, 20, '#c9d3ff', 'left');
  rr(628, 22, 66, 40, 10, '#2c3a78', '#8fa0e8', 2); text(muted ? '🔇' : '🔊', 661, 43, 24);
  if (S.hintT > 0) { g.font = '800 23px ui-rounded, system-ui, sans-serif'; const tw = Math.min(690, g.measureText(S.hint).width + 36); rr(360 - tw / 2, 128, tw, 46, 14, '#fff', INK, 3); text(S.hint, 360, 152, 23, INK); }
  if (stick.id !== null) { g.globalAlpha = .7; circ(stick.ox, stick.oy, 80, '#ffffff33'); circ(stick.ox + stick.dx * 55, stick.oy + stick.dy * 55, 34, '#fff'); g.globalAlpha = 1; }
  else if (S.t < 6) text('👆 drag anywhere to walk', 210, 1090, 28);
  circ(BUZZ.x, BUZZ.y, BUZZ.r, INK); circ(BUZZ.x, BUZZ.y, BUZZ.r - 7, !S.kazoo ? '#3a4270' : buzzing ? '#ffb000' : '#ffd23f');
  text(!S.kazoo ? 'NO KAZOO' : 'KAZOO', BUZZ.x, BUZZ.y, !S.kazoo ? 25 : 38, !S.kazoo ? '#aeb6e0' : INK);
  const a = action();
  if (a) { circ(GRAB.x, GRAB.y, GRAB.r, INK); circ(GRAB.x, GRAB.y, GRAB.r - 6, '#58d68d'); text(a.label, GRAB.x, GRAB.y, 26, INK); }
}
function draw(t) {
  cam.x = clamp(S.me.x - VW / 2, 0, COLS * T - VW); cam.y = clamp(S.me.y - VH / 2, -170, ROWS * T - VH + 270);
  g.fillStyle = '#0d1330'; g.fillRect(0, 0, W, H);
  g.save(); g.scale(Z, Z); g.translate(-cam.x, -cam.y); drawWorld(t); g.restore();
  if (S.mode === 'play') hud(t);
  if (S.mode === 'title') {
    g.fillStyle = '#080b22ee'; g.fillRect(0, 0, W, H);
    text('PASS THE', 360, 210, 76); text('KAZOO', 360, 310, 128, '#ffd23f'); kazoo(360, 420, 3.6, Math.sin(t * 2) * .12);
    text('It\'s Christmas Eve. You have a kazoo.', 360, 520, 30, '#c9d3ff');
    text('Win over all 4 siblings,', 360, 610, 34); text('then lead a kazoo parade to the tree.', 360, 660, 34);
    text('Drag to walk. Mom and Dad take kazoos.', 360, 750, 28, '#fff27a');
    rr(160, 850, 400, 120, 34, '#ffd23f', INK, 6); text('PLAY', 360, 912, 56, INK);
    text('Keys: arrows/WASD · Space kazoo · E grab · M mute', 360, 1040, 21, '#8b97c9');
  }
  if (S.mode === 'win') {
    g.fillStyle = '#080b22e6'; g.fillRect(0, 0, W, H);
    text('THE PARADE!', 360, 200, 80, '#ffd23f'); text('Even Mom and Dad joined in.', 360, 290, 32);
    const cast = [...S.kids, { h: 80, shirt: '#3f7ee8', hair: '#e0b04a', skin: '#f9d7b5', style: 'cowlick' }];
    cast.forEach((k, i) => { const x = 110 + i * 125, y = 560 - Math.abs(Math.sin(t * 5 + i)) * 24; person({ x, y, h: k.h + 50, shirt: k.shirt, hair: k.hair, skin: k.skin, style: k.style, face: 'buzz' }); kazoo(x + 4, y - (k.h + 50) * .64, 1); });
    S.parents.forEach((p, i) => { const x = 250 + i * 220, y = 790 - Math.abs(Math.sin(t * 5 + i)) * 14; person({ x, y, h: 190, shirt: p.shirt, hair: p.hair, adult: p.name, face: 'buzz' }); kazoo(x + 4, y - 190 * .64, 1.3); });
    text('🛷🎅', (t * 180) % 900 - 90, 370, 60);
    text('Later, on your drive home...', 360, 860, 30, '#c9d3ff'); text('there\'s a kazoo in your coat pocket.', 360, 905, 30, '#c9d3ff');
    text(`${Math.floor(S.t / 60)}:${String(Math.floor(S.t % 60)).padStart(2, '0')}  ·  Caught ${S.busts} times`, 360, 975, 26, '#8b97c9');
    if (S.endT > 1) { rr(160, 1030, 400, 105, 32, '#ffd23f', INK, 6); text('PLAY AGAIN', 360, 1084, 44, INK); }
  }
}

/* ---------- input ---------- */
function toLogical(e) {
  const r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H);
  return { x: (e.clientX - r.left - (r.width - W * s) / 2) / s, y: (e.clientY - r.top - (r.height - H * s) / 2) / s };
}
const refresh = () => { buzzing = S.mode === 'play' && (keys.has(' ') || buzzIds.size > 0); if (!buzzing) sound(false); };
function letGo() { keys.clear(); buzzIds.clear(); stick.id = null; stick.dx = stick.dy = 0; refresh(); }
function start() { reset('play'); letGo(); hint('Find the kids with a yellow !', 4); }
function mute() { muted = !muted; if (master) master.gain.value = muted ? 0 : .5; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  const p = toLogical(e);
  if (S.mode === 'title') { if (p.x > 160 && p.x < 560 && p.y > 830 && p.y < 990) start(); return; }
  if (S.mode === 'win') { if (S.endT > 1 && p.y > 1010 && p.y < 1150) start(); return; }
  if (p.x > 620 && p.y < 70) return mute();
  if (dist(p, BUZZ) < BUZZ.r + 10) { buzzIds.add(e.pointerId); return refresh(); }
  if (action() && dist(p, GRAB) < GRAB.r + 10) return grab();
  if (stick.id === null) Object.assign(stick, { id: e.pointerId, ox: p.x, oy: p.y, dx: 0, dy: 0 });
});
window.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return;
  const p = toLogical(e); let dx = (p.x - stick.ox) / 70, dy = (p.y - stick.oy) / 70; const m = Math.hypot(dx, dy);
  if (m > 1) { dx /= m; dy /= m; }
  stick.dx = dx; stick.dy = dy;
});
for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, e => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; } buzzIds.delete(e.pointerId); refresh(); });
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); audio();
  if (k === ' ' || k.startsWith('arrow') || k === 'enter') e.preventDefault();
  if (k === 'm' && !e.repeat) return mute();
  if (S.mode !== 'play') { if (!e.repeat && (k === ' ' || k === 'enter') && (S.mode === 'title' || S.endT > 1)) start(); return; }
  if ((k === 'e' || k === 'enter') && !e.repeat) return grab();
  keys.add(k); refresh();
});
window.addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); refresh(); });
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('blur', letGo);
let prevMs = 0;
document.addEventListener('visibilitychange', () => { letGo(); prevMs = 0; if (ac) document.hidden ? ac.suspend() : ac.resume(); });
function frame(ms) {
  const dt = prevMs ? Math.min(.05, (ms - prevMs) / 1000) : 0; prevMs = ms;
  update(dt); draw(ms / 1000); requestAnimationFrame(frame);
}
window.kazooTest = { get S() { return S; }, start, grab, update, draw, goal, action, path, dist, keys, stick, buzz(v) { buzzing = v; } };
requestAnimationFrame(frame);
