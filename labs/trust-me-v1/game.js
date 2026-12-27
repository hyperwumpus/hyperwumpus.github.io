import { W, H, FLOOR, PW, PH, ROOMS, load, step } from './sim.js';
const cv = document.getElementById('c'), g = cv.getContext('2d'), TOP = 3.4;
const GREEN = '#0b5d43', WHITE = '#f7f5ec', YEL = '#ffc917', INK = '#17201d', RED = '#d8301f';
const WALLS = ['#17805d', '#17805d', '#1c6f94', '#1c6f94', '#5b4b9a', '#5b4b9a', '#b0532a', '#b0532a', '#17805d', '#8d3a5e', '#8d3a5e', '#2b3a57', '#17805d'];
const QUIP = { fall: ['Mind the gap.', 'Long way down!', 'I heard a splat.', 'That one is on you.'], spike: ['Ooh. Pointy.', 'They looked soft from here.', 'You did great, up to a point.'], crush: ['Cozy!', 'Watch your head.'], door: ['Red means go. Somewhere.', 'Okay, that was funny.'] };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let save = { n: 0, deaths: 0, signs: {} };
try { save = { ...save, ...JSON.parse(localStorage.trustme || '{}') }; } catch (e) { }
const keep = () => { try { localStorage.trustme = JSON.stringify(save); } catch (e) { } };
let S = load(0), mode = 'title', T = 0, dead = 0, wipe = 0, next = -1, shake = 0, bits = [], quip = '', squash = 0, winT = 0, typed = 0, acc = 0, prev = 0;

/* sound */
let ac, out, buf, muted = false;
const CUT = { land: [.853, .3], hit: [2.668, .12], pop: [2.868, .19], crack: [3.621, .116], slam: [4.7, .4], jump: [4.014, .2], hurt: [3.141, .4], gem: [3.817, .117] };
function audio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
  fetch('sfx.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf = b; }).catch(() => { });
}
function sfx(k, vol = 1, rate = 1) { if (!ac || !buf) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; v.gain.value = vol; s.connect(v); v.connect(out); s.start(0, ...CUT[k]); }
function mumble() { // Doug's voice, one soft syllable per few letters
  if (!ac) return; const o = ac.createOscillator(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime, p = 150 + Math.random() * 70;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * (.85 + Math.random() * .3), t + .07);
  f.type = 'bandpass'; f.Q.value = 3; f.frequency.value = 500 + Math.random() * 900; v.gain.setValueAtTime(.16, t); v.gain.exponentialRampToValueAtTime(.001, t + .08);
  o.connect(f); f.connect(v); v.connect(out); o.start(t); o.stop(t + .09);
}

/* flow */
function enter(n) { S = load(n); save.n = Math.min(n, 11); keep(); dead = 0; quip = ''; typed = 0; bits = []; }
function go(n) { next = n; wipe = .001; }
function kill() {
  const p = S.p, why = S.end.why, l = QUIP[why]; quip = l[Math.random() * l.length | 0]; typed = 0; dead = .001; shake = reduce ? 0 : .3; save.deaths++;
  const list = save.signs[S.n] ||= [], x = Math.max(1.2, Math.min(W - 1.2, p.x)), near = list.find(s => Math.abs(s.x - x) < 1.5 && s.w === why);
  if (near) near.c++; else if (list.length < 7) list.push({ x, w: why, c: 1 }); keep();
  const y = Math.min(p.y, H - .4); for (let i = 0; i < 7; i++) bits.push({ i, x: p.x, y: y - PH * Math.random(), vx: (Math.random() - .5) * 13, vy: -6 - Math.random() * 11, r: Math.random() * 6, vr: (Math.random() - .5) * 20 });
  sfx('hurt', .8); setTimeout(() => sfx('hit', .7, .8), 90);
}
const keys = new Set(), touch = new Map();
const held = k => [...touch.values()].includes(k);
function input() { const l = keys.has('arrowleft') || keys.has('a') || held('l'), r = keys.has('arrowright') || keys.has('d') || held('r'); return { dir: (r ? 1 : 0) - (l ? 1 : 0), jump: keys.has(' ') || keys.has('arrowup') || keys.has('w') || held('j') ? 1 : 0 }; }
function tick() {
  if (mode !== 'play') return;
  if (wipe) { wipe += 1 / 60 / .5; if (wipe > .5 && next >= 0) { enter(next); next = -1; } if (wipe >= 1) wipe = 0; if (wipe && wipe < .5) return; }
  if (dead) { dead += 1 / 60; for (const b of bits) { b.vy += 48 / 60; b.x += b.vx / 60; b.y += b.vy / 60; b.r += b.vr / 60; if (b.y > FLOOR && b.vy > 0 && b.y < FLOOR + .6) { b.vy *= -.4; b.vx *= .6; b.y = FLOOR; } } if (dead > .95) enter(S.n); return; }
  if (S.end) return;
  step(S, input());
  for (const e of S.ev) { if (e === 'jump') { sfx('jump', .35, 1.5); squash = -.2; } if (e === 'land') { sfx('land', .3, 1.5); squash = .25; } if (e === 'crack') sfx('crack', .9); if (e === 'slam') { sfx('slam', 1); shake = reduce ? 0 : .25; } if (e === 'spike') sfx('pop', .8, 1.3); if (e === 'hop') sfx('gem', 1, .7); if (e === 'say') typed = 0; if (e === 'door') sfx('gem', 1); }
  squash *= .8;
  if (S.end) { if (S.end.why) kill(); else if (S.end.win) { mode = 'win'; winT = 0; typed = 0; } else go(ROOMS[S.n].pit ? 12 : ROOMS[S.n].loop ? 11 : S.n + 1); }
}

/* drawing: everything is a safety sign */
const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function txt(s, x, y, size, col = WHITE, font = 'Say', al = 'left') { g.font = `${font === 'Sign' ? 900 : 600} ${size}px ${font}, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); }
function wrap(s, w, size) { g.font = `600 ${size}px Say, sans-serif`; const o = []; let l = ''; for (const k of s.split(' ')) { if (l && g.measureText(l + ' ' + k).width > w) { o.push(l); l = k; } else l += (l ? ' ' : '') + k; } o.push(l); return o; }
function runner(x, y, col, p, scale = 1) { // the person from the exit sign
  g.save(); g.translate(x, y); g.scale(p.face * scale * (1 + squash * .5), scale * (1 - squash * .5)); g.strokeStyle = g.fillStyle = col; g.lineCap = g.lineJoin = 'round';
  const mv = Math.abs(p.vx) > .6, a = p.run * 2.3, air = !p.ground, s = air ? .9 : mv ? Math.sin(a) : 0, c = air ? -.4 : mv ? Math.cos(a) : 0, lean = mv ? .13 : 0;
  dot(.04 + lean * 1.3, -PH + .2, .185);
  g.lineWidth = .27; g.beginPath(); g.moveTo(lean, -.93); g.lineTo(0, -.6); g.stroke();
  g.lineWidth = .17; const leg = (q, k) => { g.beginPath(); g.moveTo(0, -.56); g.lineTo(q * .27 + (mv ? .07 : 0), -.31); g.lineTo(q * .36 - Math.max(0, k) * .22, -.085 - Math.max(0, k) * .13); g.stroke(); }; leg(mv || air ? s : .25, c); leg(mv || air ? -s : -.25, -c);
  g.lineWidth = .13; const arm = q => { g.beginPath(); g.moveTo(lean, -.95); g.lineTo(lean + q * .27, -.74); g.lineTo(lean + q * .27 + .15, -.68 - (mv || air ? .15 : -.1)); g.stroke(); }; arm(mv || air ? -s : .5); arm(mv || air ? s : -.6);
  g.restore();
}
function spikes(k) {
  const n = Math.round(k.w / .4), w = k.w / n, h = .62 * k.up, s = k.down ? 1 : -1; if (h < .03) return; g.fillStyle = WHITE; g.beginPath();
  for (let i = 0; i < n; i++) { g.moveTo(k.x + i * w, k.y); g.lineTo(k.x + (i + .5) * w, k.y + s * h); g.lineTo(k.x + (i + 1) * w, k.y); } g.fill();
}
function warn(s) { // every death bolts up a warning sign for the next try
  const y = FLOOR - 2.9 - (s.x * 7 % 3) * .35; g.fillStyle = '#0003'; g.fillRect(s.x - .05, y + .5, .1, FLOOR - y - .5);
  g.lineJoin = 'round'; g.beginPath(); g.moveTo(s.x, y - .55); g.lineTo(s.x + .72, y + .62); g.lineTo(s.x - .72, y + .62); g.closePath(); g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = .13; g.fill(); g.stroke();
  g.fillStyle = g.strokeStyle = INK; g.lineCap = 'round'; const m = s.x, b = y + .45;
  if (s.w === 'fall') { dot(m + .12, y - .02, .1); g.lineWidth = .1; g.beginPath(); g.moveTo(m, y + .1); g.lineTo(m - .13, y + .28); g.moveTo(m, y + .1); g.lineTo(m + .2, y + .2); g.stroke(); g.fillRect(m - .45, b - .04, .28, .1); }
  else if (s.w === 'spike') { g.beginPath(); for (let i = -1; i < 2; i++) { g.moveTo(m + i * .24 - .12, b); g.lineTo(m + i * .24, y + .05); g.lineTo(m + i * .24 + .12, b); } g.fill(); }
  else if (s.w === 'crush') { g.fillRect(m - .24, y - .02, .48, .2); g.fillRect(m - .3, b - .08, .6, .1); }
  else { g.fillRect(m - .14, y + .02, .28, .43); }
  if (s.c > 1) { g.fillStyle = RED; dot(m + .62, y - .3, .3); txt(s.c, m + .62, y - .28, .4, WHITE, 'Sign', 'center'); }
}
function door(x, col, open = 0) {
  g.fillStyle = col; rr(x - .75, FLOOR - 2.2, 1.5, 2.2, .1); g.fill(); g.strokeStyle = WHITE; g.lineWidth = .12; g.stroke(); g.fillStyle = WHITE; dot(x + .45, FLOOR - 1, .1);
  rr(x - .7, FLOOR - 3, 1.4, .58, .08); g.fillStyle = col; g.fill(); g.stroke(); txt('EXIT', x, FLOOR - 2.7, .5, WHITE, 'Sign', 'center');
}
function doug(x, y, r, tw, sad) {
  g.save(); g.translate(x, y); g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = r * .1; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  const blink = T % 3.7 < .1, jit = tw ? (Math.sin(T * 38) > 0 ? 1 : .15) : 1, lx = (S.p.x / W - .5) * r * .16;
  const eye = (q, o) => { g.fillStyle = WHITE; g.beginPath(); g.ellipse(q * r * .36, -r * .2, r * .22, r * .28 * o + .001, 0, 0, 7); g.fill(); g.lineWidth = r * .06; g.stroke(); if (o > .3) { g.fillStyle = INK; dot(q * r * .36 + lx, -r * .14, r * .11); } };
  eye(-1, blink ? .06 : 1); eye(1, blink ? .06 : jit); g.lineWidth = r * .09; g.beginPath(); if (sad) g.arc(0, r * .62, r * .3, Math.PI * 1.2, Math.PI * 1.8); else g.arc(0, r * .12, r * .45, .3, Math.PI - .3); g.stroke(); g.restore();
}
function world() {
  const r = ROOMS[S.n], loop = r.loop;
  g.save(); rr(0, 0, V.vw, H, .5); g.clip(); g.fillStyle = WALLS[S.n]; g.fillRect(0, 0, W, H);
  const want = Math.max(0, Math.min(W - V.vw, S.p.x + S.p.face * 1.2 - V.vw / 2)); cam = S.t < .05 ? want : cam + (want - cam) * .12; g.translate(-cam, 0);
  g.fillStyle = '#0000001f'; g.fillRect(0, FLOOR - 1.5, W, 1.5); g.fillStyle = '#ffffff2e'; g.fillRect(0, FLOOR - 1.58, W, .1);
  for (let i = 0; i < 4; i++) { const x = 3 + i * 6; g.fillStyle = '#ffffff10'; g.beginPath(); g.moveTo(x - .9, .55); g.lineTo(x + .9, .55); g.lineTo(x + 2.6, FLOOR); g.lineTo(x - 2.6, FLOOR); g.fill(); g.fillStyle = WHITE; rr(x - .9, .2, 1.8, .35, .12); g.fill(); }
  if (!r.loop) for (let i = 0; i < 6; i++) { const x = 1.6 + i * 4, y = FLOOR - .75, d = r.rev ? -1 : 1; g.fillStyle = '#ffffff24'; g.beginPath(); g.moveTo(x + d * .5, y); g.lineTo(x - d * .1, y - .4); g.lineTo(x - d * .1, y - .15); g.lineTo(x - d * .6, y - .15); g.lineTo(x - d * .6, y + .15); g.lineTo(x - d * .1, y + .15); g.lineTo(x - d * .1, y + .4); g.fill(); }
  txt(loop ? 1 : S.n + 1, W / 2, 5.4, 9.5, '#ffffff14', 'Sign', 'center');
  if (r.pit) { const q = g.createLinearGradient(0, FLOOR, 0, H); q.addColorStop(0, '#0d1524'); q.addColorStop(1, '#5b6f8f'); g.fillStyle = q; g.fillRect(12, FLOOR, 4, 3); }
  (save.signs[S.n] || []).forEach(warn);
  if (S.n === 10) { const b = S.blocks.find(b => b.k === 'crush'); g.fillStyle = '#ffe9a033'; g.beginPath(); g.moveTo(b.x + .6, b.y + b.h); g.lineTo(b.x + 2, b.y + b.h); g.lineTo(b.x + 3.2, FLOOR); g.lineTo(b.x - .6, FLOOR); g.fill(); }
  if (r.red) door(r.red, RED); door(S.door, '#0c8f5f');
  S.spikes.forEach(spikes);
  for (const b of S.blocks) {
    if (b.k === 'ghost') { if (b.seen) { g.setLineDash([.3, .2]); g.strokeStyle = WHITE; g.lineWidth = .1; g.beginPath(); g.moveTo(b.x, b.y + .05); g.lineTo(b.x + b.w, b.y + .05); g.stroke(); g.setLineDash([]); } continue; }
    const j = b.k === 'fall' && b.on && !b.vy ? Math.sin(T * 90) * .05 : 0; g.fillStyle = INK; g.fillRect(b.x + j, b.y, b.w + .01, b.h + .01);
    if (b.k === 'crush') { g.save(); g.beginPath(); g.rect(b.x, b.y + b.h - .5, b.w, .5); g.clip(); g.fillStyle = YEL; for (let i = -1; i < 6; i++) { g.beginPath(); g.moveTo(b.x + i * .7, b.y + b.h); g.lineTo(b.x + i * .7 + .35, b.y + b.h); g.lineTo(b.x + i * .7 + .75, b.y + b.h - .5); g.lineTo(b.x + i * .7 + .4, b.y + b.h - .5); g.fill(); } g.restore(); }
    else { g.fillStyle = WHITE; g.fillRect(b.x + j, b.y, b.w + .01, .13); }
  }
  if (!dead && !(S.end && S.end.win)) runner(S.p.x, S.p.y, WHITE, S.p);
  g.strokeStyle = g.fillStyle = WHITE; g.lineCap = 'round'; for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.r); if (!b.i) dot(0, 0, .19); else { g.lineWidth = b.i < 2 ? .27 : .15; g.beginPath(); g.moveTo(-.16, 0); g.lineTo(.16, 0); g.stroke(); } g.restore(); }
  if (r.rev) txt('LEFT = RIGHT', W / 2, 9.1, .8, '#ffffff66', 'Sign', 'center');
  g.restore(); g.strokeStyle = WHITE; g.lineWidth = .16; rr(.08, .08, V.vw - .16, H - .16, .5); g.stroke();
}
function speech(line, tw, sad) {
  doug(1.75, TOP / 2 - .1, 1.45, tw, sad); g.fillStyle = WHITE; rr(3.8, .1, V.vw - 3.95, TOP - .45, .35); g.fill(); g.beginPath(); g.moveTo(3.9, 1.1); g.lineTo(3.3, 1.6); g.lineTo(3.9, 2); g.fill();
  const before = Math.floor(typed); typed = Math.min(line.length, typed + .75); if (mode !== 'title' && Math.floor(typed / 4) > Math.floor(before / 4)) mumble();
  const z = V.tall ? .8 : 1.02, L = wrap(line, V.vw - 5, z); let n = Math.floor(typed); L.forEach((l, i) => { txt(l.slice(0, Math.max(0, n)), 4.3, TOP / 2 - .1 + (i - (L.length - 1) / 2) * z * 1.12, z, INK); n -= l.length + 1; });
}
let V = { vw: W }, dpr = 1, cam = 0;
function layout() {
  dpr = Math.min(2, devicePixelRatio || 1); const w = innerWidth, h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; const tall = h > w * 1.05, vw = tall ? 15 : W, k = Math.min((w - 12) / vw, (h - (tall ? 210 : 44)) / (H + TOP));
  V = { w, h, tall, k, vw, x: (w - vw * k) / 2, y: tall ? Math.max(40, (h - 170 - (H + TOP) * k) / 2) : 32 + (h - 32 - (H + TOP) * k) / 2 };
  const r = tall ? Math.min(52, w / 8) : Math.min(44, h / 8), by = tall ? Math.min(h - r - 26, V.y + (H + TOP) * k + r + 50) : h - r - 14;
  V.b = { l: [r + 14, by, r], r: [r * 3 + 26, by, r], j: [w - r * 1.25 - 14, by, r * 1.2] };
}
addEventListener('resize', layout); layout();
const canTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
function screen(title, lines, btn) {
  g.fillStyle = GREEN; g.fillRect(0, 0, V.w, V.h); const u = Math.min(V.w / 11, V.h / (V.tall ? 17 : 11)), cx = V.w / 2; let y = V.h / 2 - u * (V.tall ? 5 : 4.2);
  return { u, cx, y, btn };
}
let BTN = null;
function button(label, cx, y, u) { const w = u * 5.4, h = u * 1.7; g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = u * .12; rr(cx - w / 2, y - h / 2, w, h, u * .22); g.fill(); g.stroke(); txt(label, cx, y + u * .06, u * 1.05, INK, 'Sign', 'center'); BTN = [cx - w / 2, y - h / 2, w, h]; }
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); BTN = null;
  if (mode === 'title') {
    const { u, cx, y } = screen(); txt('TRUST ME', cx, y + u * .2, u * 3.1, WHITE, 'Sign', 'center'); doug(cx, y + u * 4, u * 1.75, T % 5 > 3.4);
    ['Doug will help you find the exit.', 'Sometimes he lies. Watch his face.'].forEach((s, i) => txt(s, cx, y + u * (6.7 + i * .85), u * .58, WHITE, 'Say', 'center'));
    button(save.n ? `Room ${save.n + 1}` : 'Start', cx, y + u * 9.3, u); if (save.n && V.tall) txt('Start over', cx, y + u * 11.2, u * .6, WHITE, 'Say', 'center'); V.over = [cx - u * 2, y + u * 10.6, u * 4, u * 1.2];
    if (!canTouch) txt('Arrow keys to run, Space to jump', cx, V.h - 24, 16, '#ffffffaa', 'Say', 'center'); return;
  }
  if (mode === 'win') {
    const q = Math.min(1, winT / 1.4), { u, cx, y } = screen(); const s = g.createLinearGradient(0, 0, 0, V.h); s.addColorStop(0, '#8fd3ee'); s.addColorStop(1, '#f7e7b0'); g.fillStyle = s; g.fillRect(0, 0, V.w, V.h); g.fillStyle = '#4fae5c'; g.beginPath(); g.ellipse(cx, V.h + u * 2, V.w, u * 5, 0, 0, 7); g.fill();
    const gy = V.h - u * 2.9, py = -u * 2 + (gy + u * 2) * Math.min(1, q * q * 1.1); g.save(); g.translate(cx - u * 1.6, py); g.scale(u * 1.15, u * 1.15); runner(0, 0, INK, { face: 1, vx: 0, run: 0, ground: q >= .95 }); g.restore();
    const d = Math.max(0, Math.min(1, winT - 2.4)); if (d) { g.fillStyle = INK; g.fillRect(cx + u * 3.35, gy - u * 2 * d, u * .14, u * 2 * d); doug(cx + u * 3.42, gy - u * 2.8 * d, u * 1.05, 0); }
    if (winT > 1.4) txt('OUTSIDE', cx, u * 1.7, u * 2.4, INK, 'Sign', 'center'); if (winT > 3.6) { txt('"You brought me with you."', cx, u * 3.5, u * .6, INK, 'Say', 'center'); txt(`Signs put up along the way: ${save.deaths}`, cx, u * 4.4, u * .48, INK, 'Say', 'center'); button('Play again', cx, V.h - u * 1.2, u * .9); } return;
  }
  g.fillStyle = GREEN; g.fillRect(0, 0, V.w, V.h); g.save(); const sh = shake * shake * 60; g.translate(V.x + Math.sin(T * 71) * sh, V.y + Math.sin(T * 93) * sh); g.scale(V.k, V.k);
  const done = quip && dead, l = S.line; speech(done ? quip : l.t, !done && l.tw, ROOMS[S.n].pit && S.said > 0); g.translate(0, TOP); world(); g.restore();
  if (wipe) { const q = wipe < .5 ? wipe * 2 : 2 - wipe * 2; g.fillStyle = YEL; const x = wipe < .5 ? 0 : V.w * (1 - q); g.fillRect(x, 0, V.w * q, V.h); }
  const small = Math.max(13, V.k * .7), ty = V.tall ? 22 : 17; if (1) { txt(`Deaths ${save.deaths}`, V.x + 4, ty, small, WHITE); } txt(muted ? 'Sound off' : 'Sound on', V.w - 12, ty, small, WHITE, 'Say', 'right');
  if (canTouch) for (const [k, [x, y, r]] of Object.entries(V.b)) { g.globalAlpha = held(k) ? 1 : V.tall ? .9 : .5; g.fillStyle = held(k) ? YEL : '#ffffff22'; g.strokeStyle = WHITE; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = held(k) ? INK : WHITE; if (k === 'j') txt('JUMP', x, y + 2, r * .72, held(k) ? INK : WHITE, 'Sign', 'center'); else { const s = k === 'l' ? -1 : 1; g.beginPath(); g.moveTo(x + s * r * .45, y); g.lineTo(x - s * r * .28, y - r * .42); g.lineTo(x - s * r * .28, y + r * .42); g.fill(); } g.globalAlpha = 1; }
}
const inb = (b, x, y) => b && x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3];
function begin(n) { if (!n) { save = { n: 0, deaths: 0, signs: {} }; } enter(n); mode = 'play'; }
const which = (x, y) => y < V.h * .4 ? null : x > V.w * .55 ? 'j' : x < (V.b.l[0] + V.b.r[0]) / 2 ? 'l' : 'r';
const mute = () => { muted = !muted; if (out) out.gain.value = muted ? 0 : .5; };
addEventListener('pointerdown', e => { e.preventDefault(); audio(); const x = e.clientX, y = e.clientY; if (mode !== 'play') { if (inb(BTN, x, y)) begin(mode === 'win' ? 0 : save.n); else if (mode === 'title' && save.n && inb(V.over, x, y)) begin(0); return; } if (y < 40 && x > V.w - 110) return mute(); if (e.pointerType !== 'mouse' || canTouch) touch.set(e.pointerId, which(x, y)); });
addEventListener('pointermove', e => { if (touch.has(e.pointerId) && touch.get(e.pointerId) !== 'j') { const k = which(e.clientX, Math.max(e.clientY, V.h * .5)); if (k !== 'j') touch.set(e.pointerId, k); } });
for (const v of ['pointerup', 'pointercancel']) addEventListener(v, e => touch.delete(e.pointerId));
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); audio(); if (e.repeat) return; if (k === 'm') return mute(); if (mode !== 'play') { if ((k === ' ' || k === 'enter') && BTN) begin(mode === 'win' ? 0 : save.n); return; } if (k === 'r' && !dead) return enter(S.n); keys.add(k); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('contextmenu', e => e.preventDefault());
const letgo = () => { keys.clear(); touch.clear(); }; addEventListener('blur', letgo); document.addEventListener('visibilitychange', () => { letgo(); prev = 0; if (ac) document.hidden ? ac.suspend() : ac.resume(); });
function frame(ms) { const dt = prev ? Math.min(.1, (ms - prev) / 1000) : 0; prev = ms; T += dt; acc += dt; shake = Math.max(0, shake - dt); if (mode === 'win') winT += dt; while (acc >= 1 / 60) { acc -= 1 / 60; tick(); } draw(); requestAnimationFrame(frame); }
window.tm = { get S() { return S; }, get mode() { return mode; }, begin, enter, save, win() { mode = 'win'; winT = 5; } };
document.fonts.load('900 20px Sign'); document.fonts.load('600 20px Say'); requestAnimationFrame(frame);
