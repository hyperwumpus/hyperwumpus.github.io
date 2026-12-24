// Runs one match: asks people, bots or a friend's browser what they want to do, and tells everyone what happened.
import { think, answer } from './ai.js?v=3';
import { CARDS } from './cards.js?v=3';
const wait = ms => new Promise(r => setTimeout(r, ms));
// what seat i is allowed to know
export function mask(v, i) { const P = v.P.map((p, j) => j === i ? p : { ...p, hand: p.hand.map(c => ({ uid: c.uid })), traps: p.traps.map(t => t.seen ? { uid: t.uid, id: t.id, seen: 1 } : { uid: t.uid }) }); P[i] = { ...P[i], traps: P[i].traps }; return { ...v, P }; }
const hide = (e, i) => { const o = { ...e, s: mask(e.s, i) }; if (e.k === 'peek' && e.by !== i) delete o.id; return o; };
export class Table {
  constructor({ G, seats, timed }) { this.G = G; this.seats = seats; this.timed = timed; this.busy = true; this.dead = false; G.live = true; }
  flush() { const ev = this.G.ev.splice(0); if (ev.length) this.seats.forEach((s, i) => s.feed && s.feed(ev.map(e => hide(e, i)))); }
  idle() { return Promise.all(this.seats.map(s => s.idle ? s.idle() : 0)); }
  async ask(q) { const s = this.seats[q.who], G = this.G; if (s.ai) { await this.idle(); if (this.dead) return null; if (q.ask !== 'pick') await wait(500 + Math.random() * 900); return s.script && s.script.answer ? s.script.answer(G, q) : answer(G, q, s.ai); } if (q.ask === 'bluff') { if (this.timed) await wait(500 + Math.random() * 1300); return null; } this.seats.forEach((o, j) => j !== q.who && o.waiting && o.waiting(true)); const a = await Promise.race([s.ask({ ...q, time: this.timed && q.ask === 'spring' ? 14 : 0 }), ...(this.timed ? [wait(q.ask === 'pick' ? 30000 : 17500).then(() => null)] : [])]); this.seats.forEach((o, j) => j !== q.who && o.waiting && o.waiting(false)); return a; }
  async run(it) { let r = it.next(); this.flush(); while (!r.done) { const a = await this.ask(r.value); if (this.dead) return; r = it.next(a); this.flush(); } return r.value; }
  async start() { await this.run(this.G.start()); this.busy = false; this.next(); }
  async submit(i, a) { if (this.busy || this.dead || this.G.turn !== i || this.G.over || !this.G.legal(a)) return false; this.busy = true; clearTimeout(this.clock); await this.run(this.G.act(a)); if (this.dead) return; this.busy = false; this.next(); return true; }
  async next() { const G = this.G; if (this.dead) return; if (G.over) { await this.idle(); if (!this.dead) this.seats.forEach(s => s.over && s.over(G.over.win, { turns: G.n, sprung: G.P.map(p => p.sprung) })); return; } const i = G.turn, s = this.seats[i]; if (this.timed) { if (this.tn !== G.n) { this.tn = G.n; this.until = Date.now() + 80000; } this.clock = setTimeout(() => this.submit(i, { t: 'end' }), Math.max(0, this.until - Date.now())); } if (s.ai) { this.busy = true; await this.idle(); await wait(450); if (this.dead) return; let a = s.script && s.script.move ? s.script.move(G) : null; a ||= think(G, s.ai); this.busy = false; if (!G.legal(a)) a = { t: 'end' }; this.submit(i, a); } else s.go && s.go(); }
  stop() { this.dead = true; clearTimeout(this.clock); }
}
// ---- questions the screen can ask about a (masked) view
export const guards = p => p.board.filter(u => u.kw.guard && !u.kw.shade);
export const foes = (v, me) => { const e = v.P[1 - me], g = guards(e); return g.length ? g.map(u => ({ u: u.uid })) : [{ p: 1 - me }, ...e.board.filter(u => !u.kw.shade).map(u => ({ u: u.uid }))]; };
export const targets = (v, me, t) => { const b = v.P[me].board.map(u => ({ u: u.uid })), e = v.P[1 - me].board.filter(u => !u.kw.shade).map(u => ({ u: u.uid })), q = t.replace('?', ''); return q === 'ally' ? b : q === 'foe' ? e : q === 'unit' ? [...e, ...b] : [{ p: 1 - me }, ...e, ...b, { p: me }]; };
export function playable(v, me, c) { // '' if you can play it now, else the reason
  const d = CARDS[c.id], p = v.P[me]; if (v.turn !== me) return 'It’s not your turn.'; if (d.k === 'trap') return p.traps.length >= 3 ? 'Your three face-down spots are full.' : p.sets < 1 ? 'You already set a card this turn.' : ''; if (c.cost > p.mana) { if (d.kw.includes('titan') && p.board.some(u => c.cost - CARDS[u.id].c <= p.mana)) return ''; return `That costs ${c.cost}. You have ${p.mana}.`; } if (d.k === 'unit' && p.board.length >= 5) return 'Your side of the table is full.'; if (c.ok === false) return 'You haven’t sprung a trap yet.'; if (d.t && !d.t.endsWith('?') && !targets(v, me, d.t).length) return 'There’s nothing to aim it at.'; return '';
}
export const canSet = (v, me, c) => v.turn === me && c.id !== 'spare' && v.P[me].sets > 0 && v.P[me].traps.length < 3;
export const canPower = (v, me) => { const p = v.P[me]; if (v.turn !== me || p.used || p.mana < 2) return false; if (p.k === 'warden') return p.board.length < 5; if (p.k === 'trapper') return p.traps.length < 3 && p.deck > 0; if (p.k === 'tide') return p.board.length > 0; return true; };
