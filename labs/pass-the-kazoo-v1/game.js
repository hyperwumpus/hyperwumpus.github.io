// Pass the Kazoo: five kids, one kazoo, two tired parents, and Santa on the way.
'use strict';
const cv = document.getElementById('c'), g = cv.getContext('2d');
const W = 720, H = 1280, FLOOR = [1085, 815, 545], FH = 270;
const STAIRS = [{ a: 0, b: 1, x: 88 }, { a: 1, b: 2, x: 632 }];
const NIGHT = 120;
const GAIN = 1.4; // song progress per second of buzzing, before bonuses // seconds until Santa

// Jingle Bells chorus (1857, public domain): [midi, beats]
const A = [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],
  [77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5]];
const SONG1 = A.concat([[76,1],[74,1],[74,1],[76,1],[74,2],[79,2]]);
const SONG2 = A.concat([[79,1],[79,1],[77,1],[74,1],[72,4]]);
const SONG = SONG1.concat(SONG2, SONG1, SONG2);
const BEATS = SONG.reduce((s, n) => s + n[1], 0);

const KIDS = [
  { name: 'Maya', age: 'oldest', f: 1, x: 250, shirt: '#8a5cd6', hair: '#5a3220', skin: '#f2c29b', h: 112, style: 'long', trick: 'Story', cool: 11, about: 'Stalls a parent' },
  { name: 'Theo', age: 'big brother', f: 2, x: 185, shirt: '#2f9e8f', hair: '#2b1d16', skin: '#f2c29b', h: 108, style: 'flop', trick: null, about: 'Fast throws' },
  { name: 'Finn', age: 'middle', f: 0, x: 420, shirt: '#e2703a', hair: '#c9822e', skin: '#f6cfab', h: 96, style: 'spike', trick: 'Run!', cool: 7, about: 'Runs (and crashes)' },
  { name: 'Posy', age: 'little sister', f: 2, x: 455, shirt: '#e6568f', hair: '#7a4a24', skin: '#f6cfab', h: 86, style: 'buns', trick: 'Hide', cool: 9, about: 'Can hide' },
  { name: 'Gus', age: 'littlest', f: 1, x: 500, shirt: '#3f7ee8', hair: '#e0b04a', skin: '#f9d7b5', h: 76, style: 'cowlick', trick: null, about: 'Loud: 2x song' },
];
const ESCAPE = [{ f: 0, x: 240 }, { f: 0, x: 530 }, { f: 1, x: 150 }, { f: 1, x: 620 }, { f: 2, x: 320 }];
const GRUMBLE = ['I just sat down.', 'Who bought these?', 'Hand it over.', 'It is BEDTIME.', 'My ears, child.', 'Not the kazoo again.'];
const SANTA = [[.02, 'He left the North Pole!!'], [.2, "He's over Japan!"], [.38, "He's in India now!"], [.55, "He's over London!"], [.7, "He's in New York!"], [.84, "HE'S REALLY CLOSE!"], [.93, 'GUYS. GUYS!']];

let S, buzzing = false, keys = new Set(), buzzPointers = new Set(), muted = false, last = 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function reset(mode = 'title') {
  S = {
    mode, t: 0, beat: 0, mel: 0, holder: 0, fly: null, windup: null, caught: 0, stack: null, busts: 0,
    hint: 'Hold BUZZ to play. Tap a kid to pass.', hintT: 6, bubbles: [], notes: [], santaI: 0, shake: 0, endT: 0,
    kids: KIDS.map(k => ({ ...k, cd: 0, hide: 0, talk: 0, hop: 0, cur: { f: k.f, x: k.x }, run: null })),
    parents: [
      { name: 'Mom', f: 1, x: 660, y: FLOOR[1], shirt: '#c2443d', hair: '#3b231a', dir: -1, state: 'idle', goal: null, hear: 0, stun: 0, grab: 0, wait: 1.5, step: 0 },
      { name: 'Dad', f: 0, x: 660, y: FLOOR[0], shirt: '#3d6b45', hair: '#4a3627', dir: -1, state: 'idle', goal: null, hear: 0, stun: 0, grab: 0, wait: 3, step: 0 },
    ],
  };
}
reset();

/* ---------- sound: the kazoo only sounds while you hold ---------- */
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

/* ---------- rules ---------- */
const kidPos = k => ({ f: k.cur.f, x: k.cur.x, y: FLOOR[k.cur.f] });
const holder = () => S.kids[S.holder];
const near = (p, k, d) => p.f === k.cur.f && !p.climb && Math.abs(p.x - k.cur.x) < d;
function say(who, text, t = 1.8) {
  S.bubbles = S.bubbles.filter(b => b.who !== who);
  S.bubbles.push({ who, text, t });
}
function hint(text, t = 3) { S.hint = text; S.hintT = t; }

function pass(i) {
  if (S.mode !== 'play' || S.fly || S.windup || i === S.holder) return;
  const from = holder(), to = S.kids[i];
  if (from.hide > 0) return hint('Posy is hiding. Wait for her to pop out.');
  if (to.talk > 0) return hint('Maya is mid-story and can\'t catch.');
  if (to.run) return;
  if (S.holder === 1) S.windup = { to: i, t: .28 };
  else launch(i, .5);
}
function launch(i, dur) {
  S.fly = { from: S.holder, to: i, t: 0, dur }; blip(300, 900, .18, 'triangle', .1);
}
function trick() {
  if (S.mode !== 'play' || S.fly || S.windup) return;
  const k = holder();
  if (!k.trick || k.cd > 0 || k.talk > 0) return;
  k.cd = k.cool;
  if (k.name === 'Posy') { k.hide = 3; say(k, 'You see NOTHING.', 1.4); }
  else if (k.name === 'Maya') {
    const p = [...S.parents].sort((a, b) => dist(a, k) - dist(b, k))[0];
    p.stun = 4.5; p.grab = 0; k.talk = 4.5; say(k, 'So at school, right...', 4.2); say(p, 'Uh huh...', 4.2);
  } else {
    const spot = [...ESCAPE].sort((a, b) => safety(b) - safety(a))[0];
    k.run = { from: { ...k.cur }, to: { ...spot }, t: 0 };
    S.shake = .35; blip(180, 50, .35, 'sawtooth', .18); say(k, 'WASN\'T ME!', 1.2);
    for (const p of S.parents) if (p.f === k.cur.f) alert_(p, { f: k.cur.f, x: k.cur.x }, .4);
  }
}
const dist = (p, k) => Math.abs(p.f - k.cur.f) * 600 + Math.abs(p.x - k.cur.x);
const safety = s => Math.min(...S.parents.map(p => Math.abs(p.f - s.f) * 600 + Math.abs(p.x - s.x)));

function alert_(p, where, delay) {
  if (p.stun > 0) return;
  p.goal = where;
  if (p.state !== 'seek') {
    if (p.state !== 'alert') { p.state = 'alert'; p.hear = delay; blip(600, 1100, .12, 'square', .07); }
  }
}

function walk(p, dt, speed) {
  if (p.climb) { // on the stairs
    p.climb.t += dt * speed / 330;
    const c = p.climb, u = Math.min(1, c.t);
    p.y = FLOOR[c.from] + (FLOOR[c.to] - FLOOR[c.from]) * u;
    if (u >= 1) { p.f = c.to; p.climb = null; }
    p.step += dt * 9; return false;
  }
  const g_ = p.goal; if (!g_) return true;
  let tx = g_.x;
  const next = g_.f > p.f ? p.f + 1 : p.f - 1;
  if (g_.f !== p.f) tx = STAIRS[Math.min(p.f, next)].x;
  const d = tx - p.x, m = speed * dt;
  if (Math.abs(d) <= m) {
    p.x = tx;
    if (g_.f !== p.f) { p.climb = { from: p.f, to: next, t: 0 }; return false; }
    return true;
  }
  p.dir = Math.sign(d); p.x += p.dir * m; p.step += dt * 9; return false;
}

function confiscate(p) {
  S.mode = 'stack'; S.busts++; S.beat = Math.max(0, S.beat - BEATS * .15); S.caught = 0; buzzing = false; sound(false);
  S.stack = { n: 0, phase: 0, flash: 0, fall: 0 };
  blip(500, 90, .7, 'sawtooth', .2); S.shake = .4;
  S.bubbles = []; say(p, 'TOP. OF. THE FRIDGE.', 2.4); hint('You forgot part of the song! (-15%)', 4);
  p.state = 'idle'; p.goal = null;
}
function stackTap() {
  const s = S.stack; if (!s || s.fall > 0) return;
  const v = Math.sin(s.phase);
  if (Math.abs(v) < .3) {
    s.n++; s.flash = .25; blip(300 + s.n * 160, 420 + s.n * 200, .14, 'triangle', .16);
    if (s.n >= 3) {
      S.mode = 'play'; S.stack = null; S.holder = 2;
      const k = S.kids[2]; k.cur = { f: 0, x: 240 }; k.run = null;
      S.parents.forEach((p, i) => { p.climb = null; p.f = 2 - i; p.y = FLOOR[p.f]; p.x = i ? 130 : 600; p.state = 'idle'; p.goal = null; p.wait = 2.5; p.grab = 0; p.stun = 0; });
      S.kids.forEach(q => { q.hide = 0; q.talk = 0; });
      say(k, 'GOT IT!', 1.5); hint('Finn has it. Pass it somewhere safe.');
    }
  } else { s.fall = .9; s.n = 0; S.t += 4; S.shake = .45; blip(220, 45, .5, 'sawtooth', .2); }
}

function update(dt) {
  S.t += S.mode === 'play' || S.mode === 'stack' ? dt : 0;
  S.shake = Math.max(0, S.shake - dt); S.hintT -= dt;
  S.bubbles.forEach(b => b.t -= dt); S.bubbles = S.bubbles.filter(b => b.t > 0);
  S.notes.forEach(n => { n.t += dt; n.x += n.vx * dt; n.y -= 70 * dt; }); S.notes = S.notes.filter(n => n.t < 1.2);
  if (S.mode === 'win' || S.mode === 'lose') { S.endT += dt; return; }
  if (S.mode === 'title') return;

  const prog = S.beat / BEATS;
  if (S.santaI < SANTA.length && S.t / NIGHT >= SANTA[S.santaI][0]) {
    say(S.kids[4], SANTA[S.santaI][1], 2.4); S.santaI++;
    blip(1568, 1568, .25, 'sine', .1);
  }
  if (S.t >= NIGHT) { S.mode = 'lose'; S.endT = 0; sound(false); return; }

  if (S.mode === 'stack') {
    const s = S.stack;
    s.phase += dt * (3.1 + s.n * .9); s.flash -= dt; s.fall -= dt; return;
  }

  for (const k of S.kids) {
    k.cd = Math.max(0, k.cd - dt); k.hide = Math.max(0, k.hide - dt); k.talk = Math.max(0, k.talk - dt); k.hop = Math.max(0, k.hop - dt);
    if (k.run) {
      k.run.t += dt * 2.2;
      const u = Math.min(1, k.run.t), a = k.run.from, b = k.run.to;
      k.cur = { f: u < .5 ? a.f : b.f, x: a.x + (b.x - a.x) * u };
      if (u >= 1) { k.cur = { ...b }; k.run = null; }
    }
  }
  if (S.windup) { S.windup.t -= dt; if (S.windup.t <= 0) { launch(S.windup.to, .22); S.windup = null; } }
  if (S.fly) {
    S.fly.t += dt;
    if (S.fly.t >= S.fly.dur) { S.holder = S.fly.to; S.kids[S.holder].hop = .3; S.fly = null; blip(880, 660, .08, 'triangle', .12); }
  }

  const k = holder();
  const playing = buzzing && !S.fly && !S.windup && !k.run && k.talk <= 0;
  sound(playing);
  if (playing) {
    const close = S.parents.some(p => near(p, k, 190));
    S.mel += 2.4 * dt;
    const rate = GAIN * (k.name === 'Gus' ? 2 : 1) * (close ? 2 : 1) * (k.hide > 0 ? .5 : 1);
    S.beat = Math.min(BEATS, S.beat + rate * dt);
    if (Math.random() < dt * 9) S.notes.push({ x: k.cur.x + rnd(-12, 30), y: FLOOR[k.cur.f] - k.h + 10, vx: rnd(-20, 45), t: 0, big: close });
    // who hears it
    const order = [...S.parents].sort((a, b) => dist(a, k) - dist(b, k));
    const ears = k.name === 'Gus' || prog > .5 ? order : order.slice(0, 1);
    if (k.hide <= 0) ears.forEach(p => alert_(p, { f: k.cur.f, x: k.cur.x }, .9 - prog * .35));
    if (S.beat >= BEATS) { S.mode = 'win'; S.endT = 0; S.bubbles = []; sound(false); fanfare(); return; }
  }

  const speed = 135 + prog * 70;
  for (const p of S.parents) {
    if (p.stun > 0) { p.stun -= dt; p.state = 'idle'; p.goal = null; p.grab = 0; continue; }
    // Maya catches a parent walking past
    if (p.state === 'alert') { p.hear -= dt; if (p.climb) walk(p, dt, speed); if (p.hear <= 0) { p.state = 'seek'; if (Math.random() < .5) say(p, GRUMBLE[Math.floor(rnd(0, GRUMBLE.length))]); } }
    else if (p.state === 'seek') {
      if (walk(p, dt, speed)) { p.state = 'idle'; p.wait = rnd(.8, 1.6); p.goal = null; }
    } else {
      if (p.goal) { if (walk(p, dt, speed * .55)) { p.goal = null; p.wait = rnd(1, 2.5); } }
      else if ((p.wait -= dt) <= 0) p.goal = { f: Math.floor(rnd(0, 3)), x: rnd(130, 600) };
    }
    const reach = !S.fly && !k.run && k.hide <= 0 && near(p, k, 46);
    p.grab = reach ? p.grab + dt : 0;
    if (p.grab > .4) return confiscate(p);
  }
}

function fanfare() { [72, 76, 79, 84].forEach((m, i) => setTimeout(() => blip(hz(m), hz(m), .4, 'sawtooth', .1), i * 130)); }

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
function snow(x, y, w, h, n, t) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < n; i++) circ(x + ((i * 97.3 + Math.sin(t + i) * 8) % w + w) % w, y + (i * 53.7 + t * (14 + i % 5 * 4)) % h, 1.5 + i % 3 * .7, '#ffffffcc');
  g.restore();
}
function windowAt(x, y, t) {
  rr(x, y, 96, 82, 8, '#1a2a5c', '#f4e3c8', 8); snow(x, y, 96, 82, 16, t);
  g.fillStyle = '#f4e3c8'; g.fillRect(x + 45, y, 6, 82); g.fillRect(x, y + 38, 96, 6);
}
function bulbs(y, t) {
  g.strokeStyle = '#2f5d46'; g.lineWidth = 3; g.beginPath();
  for (let x = 40; x <= 680; x += 80) { g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + 20, x + 80, y); }
  g.stroke();
  const c = ['#ff5a5a', '#ffd23f', '#58d68d', '#5ab4ff'];
  for (let i = 0; i < 23; i++) {
    const x = 50 + i * 28, u = ((x - 40) % 80) / 80, yy = y + 40 * u * (1 - u) + 5;
    g.globalAlpha = .65 + .35 * Math.sin(t * 3 + i * 1.7); circ(x, yy, 9, c[i % 4] + '44'); circ(x, yy, 4.5, c[i % 4]); g.globalAlpha = 1;
  }
}
function house(t) {
  // roof and chimney
  rr(540, 196, 52, 90, 4, '#8a4a3e', INK, 4); rr(532, 188, 68, 18, 6, '#f4f7ff', INK, 3);
  g.beginPath(); g.moveTo(10, 275); g.lineTo(360, 185); g.lineTo(710, 275); g.closePath(); g.fillStyle = '#7b2f3e'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  g.beginPath(); g.moveTo(10, 275); g.lineTo(360, 185); g.lineTo(710, 275); g.lineTo(690, 262); g.lineTo(360, 200); g.lineTo(30, 262); g.fillStyle = '#f4f7ff'; g.fill();
  const walls = [['#e9b76a', '#dca557'], ['#c96a5c', '#bd5d50'], ['#6e7fc4', '#6172b8']];
  for (let f = 0; f < 3; f++) {
    const y = FLOOR[f] - FH + 6;
    rr(28, y, 664, FH - 6, 6, walls[f][0]);
    g.fillStyle = walls[f][1];
    for (let x = 44; x < 680; x += 46) g.fillRect(x, y, 16, FH - 6);
    rr(28, FLOOR[f], 664, 16, 3, '#6b432c', INK, 3);
    bulbs(y + 8, t + f);
  }
  // upstairs: beds
  windowAt(300, 322, t);
  rr(66, 493, 190, 34, 10, '#f4f7ff', INK); rr(66, 470, 46, 60, 10, '#8c5a3c', INK); rr(118, 482, 56, 22, 8, '#fff', INK, 3); rr(150, 500, 106, 30, 10, '#d9485f', INK, 3);
  rr(505, 468, 80, 74, 8, '#8c5a3c', INK); circ(545, 490, 5, '#ffd23f'); circ(545, 518, 5, '#ffd23f');
  // living room: tree, couch, stockings, Battleship
  windowAt(360, 590, t);
  rr(150, 748, 220, 62, 18, '#3f8f7a', INK); rr(166, 720, 188, 46, 16, '#4aa58d', INK); rr(140, 758, 30, 52, 10, '#357866', INK, 3); rr(350, 758, 30, 52, 10, '#357866', INK, 3);
  const tri = (y, w, h) => { g.beginPath(); g.moveTo(80, y - h); g.lineTo(80 - w, y); g.lineTo(80 + w, y); g.closePath(); g.fillStyle = '#2f7d4f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); };
  rr(70, 790, 20, 24, 3, '#6b432c'); tri(796, 50, 80); tri(748, 40, 70); tri(704, 30, 60);
  text('★', 80, 643, 34, '#ffd23f');
  [[64, 772], [100, 742], [72, 718], [92, 685], [58, 750]].forEach(([x, y], i) => circ(x, y, 6, ['#ff5a5a', '#ffd23f', '#5ab4ff'][i % 3]));
  rr(575, 772, 64, 40, 4, '#c9d3ea', INK, 3); text('⚓', 607, 793, 24, INK);
  // kitchen: fridge, counter, cookies
  windowAt(300, 862, t);
  rr(596, 920, 82, 165, 10, '#eef3f7', INK); g.fillStyle = INK; g.fillRect(596, 978, 82, 4); rr(606, 940, 7, 26, 3, '#8b98a8'); rr(606, 992, 7, 40, 3, '#8b98a8');
  rr(140, 1018, 150, 67, 6, '#a9764f', INK); rr(132, 1008, 166, 16, 5, '#e8e2d6', INK, 3);
  [165, 195, 225, 255].forEach((x, i) => { circ(x, 1001, 11, '#c58a4a'); circ(x - 3, 999, 2.5, INK); circ(x + 4, 1003, 2.5, i % 2 ? '#d33' : '#2f7d4f'); });
  // stairs
  for (const s of STAIRS) {
    const y0 = FLOOR[s.a], y1 = FLOOR[s.b];
    for (let i = 0; i < 9; i++) rr(s.x - 46 + i * (s.a ? -3 : 3), y0 - (i + 1) * (y0 - y1) / 9, 92, 8, 3, '#8c5a3ccc', INK, 2);
  }
}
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
function bubble(b) {
  const w = b.who, isKid = !!w.cur;
  const x = isKid ? w.cur.x : w.x, y = (isKid ? FLOOR[w.cur.f] - w.h : w.y - 140) - 42;
  g.font = '800 22px ui-rounded, system-ui, sans-serif';
  const tw = g.measureText(b.text).width + 26, bx = clamp(x - tw / 2, 34, W - 34 - tw);
  rr(bx, y - 22, tw, 40, 14, '#fff', INK, 3);
  g.beginPath(); g.moveTo(x - 8, y + 17); g.lineTo(x, y + 30); g.lineTo(x + 8, y + 17); g.fillStyle = '#fff'; g.fill();
  text(b.text, bx + tw / 2, y - 1, 22, INK);
}
function hud(t) {
  const u = clamp(S.t / NIGHT, 0, 1);
  rr(20, 16, 680, 84, 18, '#182554', '#4a5ba8', 3); snow(20, 16, 680, 84, 26, t);
  text('SANTA TRACKER', 40, 36, 18, '#9fb4ff', 'left');
  const left = Math.max(0, Math.ceil(NIGHT - S.t));
  text(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, 590, 37, 24, u > .75 ? '#ff7a7a' : '#fff', 'right');
  g.strokeStyle = '#ffffff55'; g.setLineDash([4, 9]); g.lineWidth = 4; g.beginPath(); g.moveTo(48, 74); g.lineTo(650, 74); g.stroke(); g.setLineDash([]);
  const sx = 50 + u * 580;
  text('🦌', sx + 26, 70, 26); text('🛷', sx - 4, 72, 28); text('🎅', sx - 4, 62, 22); text('🏠', 668, 70, 34);
  rr(20, 110, 680, 56, 16, '#1b1636', '#5d4a8a', 3);
  const p = S.beat / BEATS;
  rr(30, 119, 660, 38, 12, '#0d0b1f');
  if (p > 0) rr(30, 119, Math.max(24, 660 * p), 38, 12, '#ffd23f');
  text(`♪ Jingle Bells  ${Math.floor(p * 100)}%`, 360, 139, 22, p > .42 ? INK : '#fff');
  rr(620, 17, 68, 40, 10, '#2c3a78', '#8fa0e8', 2); text(muted ? '🔇' : '🔊', 654, 38, 24);
}
function controls(t) {
  g.fillStyle = '#0d1330'; g.fillRect(0, 1103, W, H - 1103);
  if (S.hintT > 0) text(S.hint, 360, 1122, 21, '#c9d3ff');
  else text(`${holder().name}: ${holder().about}`, 360, 1122, 21, '#c9d3ff');
  rr(24, 1140, 430, 118, 30, buzzing ? '#ffb000' : '#ffd23f', INK, 6);
  text(buzzing ? 'BZZZZZZ!' : 'HOLD TO BUZZ', 239, 1199, 38, INK);
  const k = holder(), ready = k.trick && k.cd <= 0;
  rr(474, 1140, 222, 118, 30, ready ? '#58d68d' : '#3a4270', INK, 6);
  if (k.trick) { text(k.trick.toUpperCase(), 585, ready ? 1199 : 1185, 34, ready ? INK : '#aeb6e0'); if (!ready) text(`${Math.ceil(k.cd)}s`, 585, 1222, 24, '#aeb6e0'); }
  else { text('NO TRICK', 585, 1185, 26, '#aeb6e0'); text(k.about, 585, 1220, 19, '#aeb6e0'); }
}
function draw(t) {
  g.save();
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0d1330'); bg.addColorStop(.4, '#243063'); bg.addColorStop(1, '#0d1330');
  g.fillStyle = bg; g.fillRect(0, 0, W, H); snow(0, 0, W, H, 90, t);
  if (S.shake > 0) g.translate(rnd(-7, 7), rnd(-5, 5));
  house(t);
  S.kids.forEach((k, i) => {
    const { x, y } = kidPos(k), holding = !S.fly && i === S.holder && S.mode === 'play';
    if (holding) { g.strokeStyle = '#fff27a'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y - 1, 46 + Math.sin(t * 6) * 3, 13, 0, 0, 7); g.stroke(); }
    if (k.hide > 0) { rr(x - 45, y - 66, 90, 66, 8, '#c99a5b', INK); text('👀', x, y - 40, 28); }
    else person({ x, y, h: k.h, shirt: k.shirt, hair: k.hair, skin: k.skin, style: k.style, hop: k.hop, step: k.run ? t * 25 : 0, face: holding && buzzing ? 'buzz' : null });
    if (holding && k.hide <= 0) kazoo(x + (buzzing ? 6 : 30), y - k.h * (buzzing ? .62 : .34), .75, buzzing ? Math.sin(t * 40) * .08 : -.4);
    text(`${i + 1} ${k.name}`, x, y + 8, 17, '#fff');
  });
  for (const p of S.parents) {
    person({ x: p.x, y: p.y, h: 140, shirt: p.shirt, hair: p.hair, adult: p.name, dir: p.dir, step: p.goal || p.climb ? p.step : 0, face: p.state === 'seek' ? 'mad' : null });
    text(p.name, p.x, p.y + 8, 17, '#ffd7d0');
    if (p.state === 'alert') { circ(p.x, p.y - 156, 19, '#ff5a5a'); text('!', p.x, p.y - 155, 28); }
    if (p.stun > 0) text('💬', p.x + 30, p.y - 140, 30);
    if (p.grab > 0) { g.strokeStyle = '#ff5a5a'; g.lineWidth = 7; g.beginPath(); g.arc(p.x, p.y - 156, 20, -1.57, -1.57 + p.grab / .4 * 6.28); g.stroke(); }
  }
  if (S.fly) {
    const a = S.kids[S.fly.from], b = S.kids[S.fly.to], u = S.fly.t / S.fly.dur;
    const x = a.cur.x + (b.cur.x - a.cur.x) * u, y0 = FLOOR[a.cur.f] - 60, y1 = FLOOR[b.cur.f] - 60;
    kazoo(x, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 110, 1.3, t * 18);
  }
  for (const n of S.notes) { g.globalAlpha = 1 - n.t / 1.2; text(n.big ? '♫' : '♪', n.x, n.y, n.big ? 42 : 28, n.big ? '#fff27a' : '#fff'); g.globalAlpha = 1; }
  if (S.mode === 'play' && buzzing && S.parents.some(p => near(p, holder(), 190))) text('DOUBLE!', holder().cur.x, FLOOR[holder().cur.f] - holder().h - 12, 30, '#fff27a');
  S.bubbles.forEach(bubble);
  g.restore();
  hud(t); controls(t);
  if (S.mode === 'title') title(t);
  if (S.mode === 'stack') stackView(t);
  if (S.mode === 'win' || S.mode === 'lose') ending(t);
}
function shade() { g.fillStyle = '#080b22e6'; g.fillRect(0, 0, W, H); }
function title(t) {
  shade(); snow(0, 0, W, H, 80, t);
  text('PASS THE', 360, 190, 76, '#fff'); text('KAZOO', 360, 290, 128, '#ffd23f');
  kazoo(360, 400, 3.6, Math.sin(t * 2) * .12);
  text('Finish Jingle Bells before Santa gets here.', 360, 490, 28, '#c9d3ff');
  [['🎵', 'HOLD BUZZ to play the song'], ['👆', 'TAP A KID to pass the kazoo'], ['✨', 'TRICK button: that kid\'s special move'], ['🧊', 'Get caught: it goes on the fridge']].forEach(([i, s], n) => {
    const y = 560 + n * 78; rr(70, y, 580, 62, 18, '#1d2759', '#4a5ba8', 2); text(i, 112, y + 32, 30); text(s, 150, y + 32, 26, '#fff', 'left');
  });
  text('Parents close by = DOUBLE points', 360, 900, 26, '#fff27a');
  rr(160, 960, 400, 110, 34, '#ffd23f', INK, 6); text('PLAY', 360, 1017, 54, INK);
  text('Keys: Space buzz · 1-5 pass · T trick · M mute', 360, 1120, 21, '#8b97c9');
}
function stackView(t) {
  shade(); const s = S.stack;
  text('KID TOWER!', 360, 150, 64, '#ffd23f');
  text(s.fall > 0 ? 'CRASH! Santa got closer.' : 'Tap when the dot is in the green', 360, 225, 30, s.fall > 0 ? '#ff7a7a' : '#fff');
  rr(440, 450, 180, 560, 18, '#eef3f7', INK, 6); g.fillStyle = INK; g.fillRect(440, 620, 180, 6); rr(460, 480, 12, 100, 6, '#8b98a8'); rr(460, 660, 12, 200, 6, '#8b98a8');
  kazoo(530, 425, 2.4, -.2);
  const order = [S.kids[0], S.kids[1], S.kids[2]];
  if (s.fall > 0) order.forEach((k, i) => { g.save(); g.translate(150 + i * 110, 1000); g.rotate(i - 1.1); person({ x: 0, y: 0, h: 150, ...pick(k) }); g.restore(); });
  else {
    person({ x: 300, y: 1010, h: 170, ...pick(order[0]) });
    for (let i = 1; i <= s.n; i++) person({ x: 300 + Math.sin(t * 5 + i) * 8, y: 1010 - i * 150, h: 165, ...pick(order[i] || S.kids[3]) });
  }
  rr(110, 1075, 500, 44, 22, '#3a2030', '#fff', 3); rr(285, 1079, 150, 36, 16, '#58d68d');
  circ(360 + Math.sin(s.phase) * 225, 1097, 24, s.flash > 0 ? '#fff' : '#ffd23f');
  text(`${s.n} / 3   ·   tap anywhere (or Space)`, 360, 1175, 28, '#c9d3ff');
}
const pick = k => ({ shirt: k.shirt, hair: k.hair, skin: k.skin, style: k.style });
function ending(t) {
  shade(); snow(0, 0, W, H, 120, t);
  const win = S.mode === 'win';
  text(win ? 'THE WHOLE SONG!' : "SANTA'S HERE!", 360, 170, 62, '#ffd23f');
  text(win ? 'Even Mom and Dad clapped.' : '"BED. NOW."  Everybody scatter!', 360, 250, 32);
  if (win) {
    S.kids.forEach((k, i) => { const x = 110 + i * 125; person({ x, y: 560 - Math.abs(Math.sin(t * 5 + i)) * 22, h: 80 + k.h * .5, ...pick(k), face: 'buzz' }); kazoo(x + 4, 560 - (80 + k.h * .5) * .66 - Math.abs(Math.sin(t * 5 + i)) * 22, 1.1); });
    person({ x: 250, y: 770, h: 190, shirt: '#c2443d', hair: '#3b231a', adult: 'Mom' }); person({ x: 470, y: 770, h: 200, shirt: '#3d6b45', hair: '#4a3627', adult: 'Dad' });
    text('🛷🎅', (t * 180) % 900 - 90, 345, 60);
    text('Later, on your drive home...', 360, 850, 30, '#c9d3ff'); text('you find a kazoo in your coat pocket.', 360, 895, 30, '#c9d3ff');
  } else {
    text('🎅', 360, 470, 200);
    text(`You got ${Math.floor(S.beat / BEATS * 100)}% of the song.`, 360, 700, 36);
    text('Tip: pass when you see the red !', 360, 780, 28, '#c9d3ff');
  }
  text(`Time: ${Math.round(Math.min(S.t, NIGHT))}s   ·   Trips to the fridge: ${S.busts}`, 360, 960, 26, '#8b97c9');
  if (S.endT > 1) { rr(160, 1020, 400, 105, 32, '#ffd23f', INK, 6); text('PLAY AGAIN', 360, 1074, 44, INK); }
}

/* ---------- input ---------- */
function toLogical(e) {
  const r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H);
  return { x: (e.clientX - r.left - (r.width - W * s) / 2) / s, y: (e.clientY - r.top - (r.height - H * s) / 2) / s };
}
const refreshBuzz = () => { buzzing = S.mode === 'play' && (keys.has(' ') || buzzPointers.size > 0); if (!buzzing) sound(false); };
function start() { reset('play'); buzzPointers.clear(); keys.clear(); refreshBuzz(); }
function mute() { muted = !muted; if (master) master.gain.value = muted ? 0 : .5; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  const { x, y } = toLogical(e);
  if (x > 610 && x < 698 && y < 66) return mute();
  if (S.mode === 'title') { if (x > 160 && x < 560 && y > 940 && y < 1090) start(); return; }
  if (S.mode === 'stack') return stackTap();
  if (S.mode === 'win' || S.mode === 'lose') { if (S.endT > 1 && y > 1000 && y < 1140) start(); return; }
  if (y > 1130) { if (x < 464) { buzzPointers.add(e.pointerId); refreshBuzz(); } else trick(); return; }
  let best = -1, bd = 1e9;
  S.kids.forEach((k, i) => {
    const p = kidPos(k), d = Math.hypot(x - p.x, y - (p.y - 55));
    if (Math.abs(x - p.x) < 75 && y > p.y - 165 && y < p.y + 25 && d < bd) { bd = d; best = i; }
  });
  if (best === S.holder) { buzzPointers.add(e.pointerId); refreshBuzz(); }
  else if (best >= 0) pass(best);
});
for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, e => { buzzPointers.delete(e.pointerId); refreshBuzz(); });
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); audio();
  if (k === ' ' || k === 'enter') e.preventDefault();
  if (e.repeat) return;
  if (k === 'm') return mute();
  if (S.mode === 'title') { if (k === ' ' || k === 'enter') start(); return; }
  if (S.mode === 'stack') { if (k === ' ' || k === 'enter') stackTap(); return; }
  if (S.mode === 'win' || S.mode === 'lose') { if (k === 'r' || (S.endT > 1 && (k === ' ' || k === 'enter'))) start(); return; }
  if (k === ' ') { keys.add(' '); refreshBuzz(); }
  else if (k >= '1' && k <= '5') pass(+k - 1);
  else if (k === 't' || k === 'enter') trick();
});
window.addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); refreshBuzz(); });
window.addEventListener('contextmenu', e => e.preventDefault());
const letGo = () => { keys.clear(); buzzPointers.clear(); refreshBuzz(); if (ac) sound(false); };
window.addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { letGo(); last = 0; if (ac) document.hidden ? ac.suspend() : ac.resume(); });

function frame(ms) {
  const dt = last ? Math.min(.05, (ms - last) / 1000) : 0; last = ms;
  update(dt); draw(ms / 1000); requestAnimationFrame(frame);
}
// hooks for the robot test
window.kazooTest = { get S() { return S; }, BEATS, NIGHT, start, pass, trick, stackTap, update, draw, hold(v) { buzzing = v; } };
requestAnimationFrame(frame);
