import * as THREE from 'three'
import { C, CAST, TYPES, DOORS, UPGRADES } from './config.js'
import { newShift, step, score, mobBonus, rng } from './sim.js'
import { View } from './render.js'
import { ATLAS } from './atlas.js'
import { play, wake, setMuted, isMuted } from './audio.js'
import { board, saveScore, lastName } from './board.js'

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), film = Q.has('step')
let S, V, mode = 'home', tm = 0, acc = 0, prev = 0, run = { level: 1, up: {}, cash: 0 }, tut = 0, shown = {}, sheet
const input = { x: 0, z: 0 }, keys = {}

async function boot() {
  try {
    const [tex] = await Promise.all([new THREE.TextureLoader().loadAsync('art/cast.webp'), document.fonts.load('62px Caprasimo'), document.fonts.load('700 38px Figtree')].map(p => p.catch ? p : Promise.resolve(p)))
    sheet = tex.image; V = new View($('c'), tex)
  } catch (e) { console.error(e); $('err').style.display = 'grid'; return }
  V.size(); addEventListener('resize', () => V.size()); lobby(); muteUi()
  if (film) window.game = { advance: (s, draw = true) => { const n = Math.max(1, Math.round(s * 60)); for (let i = 0; i < n; i++) tick(1 / 60, draw && i === n - 1) }, get S() { return S }, input, start, V, setMode: m => mode = m, finish }
  else requestAnimationFrame(loop)
}
// home screen: the cast hanging around in the lobby
function lobby() {
  S = newShift({ seed: 5 }); mode = 'home'; V.setMap(S); document.body.classList.remove('on'); $('home').classList.add('s'); $('res').classList.remove('s'); $('mob').style.display = 'none'
  const spots = [[-2.35, 8.5], [-1.95, 6.7], [.1, 8.1], [-.75, 7.0], [.85, 6.9], [-1.5, 10.2], [2.25, 6.8], [2.0, 9.3]]
  S.guests = TYPES.map((t, i) => ({ id: i, type: t, x: spots[i][0], z: spots[i][1], vx: 0, vz: 0, st: 'wait', pat: 1, ph: i, vip: 0, b: 0 })); S.me.x = 0; S.me.z = 10.6; V.look.set(0, 0, 8.5); V.zoom = .84
}
function start(opt = {}) {
  wake(); S = newShift({ seed: opt.seed ?? (Math.random() * 1e9 | 0), level: run.level, up: run.up }); S.ev.length = 0; V.setMap(S); V.zoom = 1; mode = 'play'; acc = 0; shown = {}; tut = run.level === 1 ? 1 : 99
  document.body.classList.add('on'); $('home').classList.remove('s'); $('res').classList.remove('s'); hud(true)
  if (run.level > 1) big('Shift ' + run.level, 'More guests, and the rival comes sooner')
}
let sayT; function say(t, s = 3.4) { $('say').textContent = t; $('say').classList.add('s'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('s'), s * 1000) }
function big(t, sub = '') { const b = $('big'); b.classList.remove('s'); b.textContent = t; if (sub) { const q = document.createElement('small'); q.textContent = sub; b.append(q) } void b.offsetWidth; b.classList.add('s') }
let fls = 0; function float(t, x, y, z, bad) { if (fls > 9) return; const [a, b, ok] = V.toScreen(x, y, z); if (!ok) return; const e = document.createElement('div'); e.className = 'fl' + (bad ? ' r' : ''); e.textContent = t; e.style.transform = `translate(${a}px,${b}px) translate(-50%,-50%)`; document.body.append(e); fls++; setTimeout(() => { e.remove(); fls-- }, 950) }
let hc = -1, ht = -1, hs = -1
function hud(force) {
  if (S.cash !== hc || force) { if (S.cash > hc && hc >= 0) { $('cash').classList.remove('pop'); void $('cash').offsetWidth; $('cash').classList.add('pop') } hc = S.cash; $('cash').textContent = '$' + Math.round(hc).toLocaleString('en-US') }
  const l = Math.max(0, Math.ceil(C.shift - S.t)); if (l !== ht || force) { ht = l; $('time').textContent = (l / 60 | 0) + ':' + String(l % 60).padStart(2, '0'); $('time').classList.toggle('low', l <= 20) }
  const st = Math.round(S.stars * 20) / 20; if (st !== hs || force) { hs = st; $('stars').style.width = st * 20 + '%' }
}
function events() {
  for (const e of S.ev) {
    if (e.e === 'join') { e.g.b = 1; play('join', e.n) }
    else if (e.e === 'bus') { V.busGo(); play('bell'); if (S.t > 5) say(e.n + ' more guests just arrived') }
    else if (e.e === 'doors') V.drawGates(S)
    else if (e.e === 'gate') { big(DOORS[e.k].name, DOORS[e.k].get); play('gate') }
    else if (e.e === 'pop' || e.e === 'vip') { e.g.b = 1; V.puff(e.g.x, .9, e.g.z, e.e === 'vip' ? '#ffcb58' : '#ffb39e', 5); play('room', e.g.id, 60) }
    else if (e.e === 'hired') V.puff(e.g.x, .9, e.g.z, '#c5a8ff', 8)
    else if (e.e === 'mult' && e.m > 1) big('Big mob: pay x' + e.m)
    else if (e.e === 'full') say('This room is full')
    else if (e.e === 'room') { e.g.b = 1; play('room', e.r.guests.length) }
    else if (e.e === 'filled') { float('Room full!', e.r.door.x, 1.6, e.r.door.z); play('gate') }
    else if (e.e === 'cash') { play('cash'); float('+$' + e.v, e.far ? e.r.pile.x : S.me.x, 1.8, e.far ? e.r.pile.z : S.me.z); V.puff(e.r.pile.x, .5, e.r.pile.z, '#a6e08c', 7) }
    else if (e.e === 'break') { V.shatter(e.p, e.vx, e.vz); play('break'); if (e.cost) float('-$' + e.cost, e.p.x, 1.2, e.p.z, 1); if (!shown.br) { shown.br = 1; say('Your line is swinging. Broken furniture costs you.') } }
    else if (e.e === 'moveon') { V.moveOn(e.g); if (!shown.mo) { shown.mo = 1; say('Rested guests move on, and their room opens up again') } }
    else if (e.e === 'lost') { V.puff(e.g.x, 1, e.g.z, '#ff8f7a', 6); play('bad', 0, 300); if (!shown.lo) { shown.lo = 1; say('A guest got tired of waiting. Your rating dropped.') } }
    else if (e.e === 'peel') { if (!shown.pe) { shown.pe = 1; say('Some guests got stuck. Walk back past them.') } }
    else if (e.e === 'rival') { big('Rival concierge!', 'Computer player. Swing through their line to steal it'); play('warn') }
    else if (e.e === 'warn') { play('warn'); if (!shown.wa) { shown.wa = 1; say('They are about to cut your line. Move!') } }
    else if (e.e === 'stolen') { big('They took ' + e.n + '!', 'Cut their line to get them back'); play('bad'); V.shake = .2 }
    else if (e.e === 'block') { big('Blocked!', 'Your knight held the line'); play('break') }
    else if (e.e === 'cut') { big('Stole ' + e.n + (e.n === 1 ? ' guest!' : ' guests!')); play('cut'); V.shake = .22; V.puff(e.x, .8, e.z, '#ffcb58', 14, 3) }
    else if (e.e === 'end') finish()
  }
  S.ev.length = 0
}
// one tip at a time, only until the player has done it once
function teach() {
  const me = S.me
  if (tut === 1 && S.t > .3) { say(matchMedia('(pointer:coarse)').matches ? 'Drag anywhere to walk' : 'Drag, or use WASD, to walk', 30); tut = 2 }
  else if (tut === 2 && Math.hypot(me.vx, me.vz) > 3) { say('Touch guests and they follow you', 30); tut = 3 }
  else if (tut === 3 && me.g.length >= 5) { say('Head up through one of the two doors. Each has a catch.', 30); tut = 4 }
  else if (tut === 4 && me.z < S.map.gateZ && me.g.length) { say('Lead them into any room', 30); tut = 5 }
  else if (tut === 5 && S.stat.housed > 2) { say('Pick up the cash by the door', 30); tut = 6 }
  else if (tut === 6 && S.stat.earned > 0) { say('Bigger mobs pay more: 10, 25 or 50 guests', 5); tut = 7; shown.t7 = S.t }
  else if (tut === 7 && S.t - shown.t7 > 9) { say('Turn hard to swing the end of your line. It picks up guests too.', 5); tut = 99 }
}
function tick(dt, draw = true) {
  tm += dt
  if (mode === 'play') {
    let x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), z = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); if (!x && !z) { x = input.x; z = input.z }
    S.input = { x, z }; acc += dt; let n = 0; while (acc >= C.step - 1e-9 && n++ < 5 && mode === 'play') { step(S); acc -= C.step; events() } if (n > 5) acc = 0
    if (mode === 'play') { teach(); hud(); if (S.me.fast > 3) play('whoosh', 0, 420) }
  }
  if (draw) {
    V.frame(S, dt, tm, mode === 'home' ? { x: 0, z: 8.5, zoom: .84, home: 1 } : {})
    const m = $('mob'), n = S.me.g.length; if (mode === 'play' && n) { const [x, y] = V.toScreen(S.me.x, 2.75, S.me.z - .5), b = mobBonus(n); m.style.display = 'block'; m.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; const t = n + '|' + b; if (m.dataset.t !== t) { m.dataset.t = t; m.textContent = n; if (b > 1) { const q = document.createElement('b'); q.textContent = 'x' + b; m.append(q) } } } else m.style.display = 'none'
  }
}
let slow = 0, seen = 0
function loop(t) { requestAnimationFrame(loop); const raw = (t - prev) / 1000, dt = Math.min(.05, raw); prev = t; if (document.hidden || mode === 'pause') return; if (mode === 'play' && !V.low && seen++ > 60) { slow = slow * .97 + (raw > .024 ? .03 : 0); if (slow > .6) { V.low = true; V.size() } } tick(dt) }

function face(type, size) { const c = document.createElement('canvas'), a = ATLAS[type], d = Math.min(2, devicePixelRatio || 1); c.width = c.height = size * d; c.style.width = c.style.height = size + 'px'; const s = Math.min(c.width / a[2], c.height / a[3]); c.getContext('2d').drawImage(sheet, a[0], a[1], a[2], a[3], (c.width - a[2] * s) / 2, c.height - a[3] * s, a[2] * s, a[3] * s); return c }
const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e }
const btn = (cls, txt, f) => { const b = el('button', cls, txt); b.onclick = f; return b }
function panel(...n) { const b = $('resBox'); b.replaceChildren(...n); $('res').classList.add('s'); $('res').scrollTop = 0 }
function finish() {
  mode = 'done'; play('end'); document.body.classList.remove('on'); $('big').classList.remove('s'); $('say').classList.remove('s'); $('stick').style.display = 'none'; input.x = input.z = 0; hud(true); const sc = score(S), st = S.stat; run.cash += sc
  const rows = [['Guests housed', st.housed], ['Biggest mob', st.max], ['Things broken', st.broke], ['Best steal from the rival', st.cut], ['Guests lost', st.lost]]
  const g = el('div', 'st'); for (const [a, b] of rows) g.append(el('span', '', a), el('b', '', b))
  const out = [el('h2', '', S.why === 'stars' ? 'Shift ended early' : 'Shift over'), el('div', 'num sc', '$' + sc.toLocaleString('en-US')), el('p', 'sub', S.why === 'stars' ? 'Your rating hit zero, so you kept half your cash.' : `$${Math.round(S.cash)} plus a bonus for ${S.stars.toFixed(1)} stars`), g]
  const pick = [], used = new Set(), r = rng(S.seed); for (let i = 0; i < 40 && pick.length < 3 && S.notes.length; i++) { const n = S.notes[r() * S.notes.length | 0]; if (!used.has(n[0])) { used.add(n[0]); pick.push(n) } }
  if (pick.length) { out.push(el('h3', '', 'Moved on today')); for (const [t, x] of pick) { const n = el('div', 'note'); const d = el('div'); d.append(el('b', '', CAST[t].name), el('div', '', x)); n.append(face(t, 54), d); out.push(n) } }
  const left = Object.keys(UPGRADES).filter(k => !run.up[k]), ch = []; while (ch.length < 3 && left.length) ch.push(left.splice(r() * left.length | 0, 1)[0])
  const next = k => { if (k) run.up[k] = true; run.level++; start() }
  out.push(el('h3', '', ch.length ? 'Pick one change for the next shift' : 'Keep going'))
  for (const k of ch) { const u = UPGRADES[k], b = btn('up', undefined, () => next(k)); b.append(el('b', '', u.name), el('span', '', u.get), el('em', '', u.cost)); out.push(b) }
  if (!ch.length) out.push(btn('go', 'Next shift', () => next()))
  const lb = el('div'); const showLb = id => { lb.replaceChildren(el('h3', '', 'Best shifts on this phone'), list(id)) }
  if (sc > 0) { const f = el('div', 'nm'), i = el('input'); i.maxLength = 14; i.placeholder = 'Your name'; i.value = lastName(); i.setAttribute('aria-label', 'Your name'); f.append(i, btn('', 'Save', () => showLb(saveScore(i.value.trim() || 'Concierge', sc, S.level)))); lb.append(el('h3', '', 'Save this shift'), f) }
  out.push(lb, btn('lnk', 'Back to the start', () => { run = { level: 1, up: {}, cash: 0 }; lobby() })); panel(...out)
}
function list(id) { const b = board(), u = el('ol', 'lb'); if (!b.length) u.append(el('li', '', 'No shifts saved yet')); b.forEach((s, i) => { const l = el('li', s.id === id ? 'me' : ''); l.append(el('span', '', i + 1), el('span', '', `${s.name}, shift ${s.level}`), el('b', '', '$' + s.score.toLocaleString('en-US'))); u.append(l) }); return u }
const back = () => btn('go', 'Back', () => $('res').classList.remove('s'))
$('bLb').onclick = () => panel(el('h2', '', 'Best shifts'), el('p', 'sub', 'Saved on this phone'), list(), el('br'), back())
$('bWho').onclick = () => panel(el('h2', '', 'Meet the guests'), el('p', 'sub', 'Each one changes how your line behaves'), ...TYPES.map(t => { const w = el('div', 'who'), d = el('div'); d.append(el('b', '', CAST[t].name), el('span', '', CAST[t].does)); w.append(face(t, 78), d); return w }), el('br'), back())
$('play').onclick = () => { run = { level: 1, up: {}, cash: 0 }; start() }
$('pause').onclick = pause; function pause() { if (mode !== 'play') return; mode = 'pause'; panel(el('h2', '', 'Paused'), el('br'), btn('go', 'Keep going', resume), el('br'), btn('lnk', 'Quit this shift', () => { run = { level: 1, up: {}, cash: 0 }; lobby() })) }
function resume() { $('res').classList.remove('s'); mode = 'play'; prev = performance.now() }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
const ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>', OFF = ON.replace('<path d="M17 9a4 4 0 0 1 0 6"/>', '<path d="m17 9 5 6m0-6-5 6"/>')
function muteUi() { $('mute').innerHTML = isMuted() ? OFF : ON; $('mute2').textContent = isMuted() ? 'Sound off' : 'Sound on' }
$('mute').onclick = $('mute2').onclick = () => { wake(); setMuted(!isMuted()); muteUi() }
// one finger, anywhere
let pid = null, ox = 0, oy = 0; const st = $('stick'), R = 52
$('c').addEventListener('pointerdown', e => { if (mode !== 'play' || pid !== null) return; wake(); pid = e.pointerId; ox = e.clientX; oy = e.clientY; try { $('c').setPointerCapture(pid) } catch {} st.style.display = 'block'; st.style.left = ox + 'px'; st.style.top = oy + 'px'; st.firstElementChild.style.transform = '' })
addEventListener('pointermove', e => { if (e.pointerId !== pid) return; let dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy); if (d > R * 1.5) { const k = (d - R * 1.5) / d; ox += dx * k; oy += dy * k; dx = e.clientX - ox; dy = e.clientY - oy; d = Math.hypot(dx, dy); st.style.left = ox + 'px'; st.style.top = oy + 'px' } const m = d < 7 ? 0 : Math.min(1, d / R); input.x = d ? dx / d * m : 0; input.z = d ? dy / d * m : 0; const c = Math.min(d, R); st.firstElementChild.style.transform = `translate(${d ? dx / d * c : 0}px,${d ? dy / d * c : 0}px)` })
const up = e => { if (e.pointerId !== pid) return; pid = null; input.x = input.z = 0; st.style.display = 'none' }; addEventListener('pointerup', up); addEventListener('pointercancel', up)
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); keys[k] = true; if (k.startsWith('arrow') || k === ' ' && mode === 'play') e.preventDefault(); if (k === 'escape') mode === 'pause' ? resume() : pause() }); addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false }); addEventListener('blur', () => { for (const k in keys) keys[k] = false })
document.addEventListener('gesturestart', e => e.preventDefault())
boot()
