// Rollback online play: guess what your friend is pressing, show it now, and quietly redo the last few frames if the guess was wrong.
import { save, hash } from './sim.js';
import { brain } from './ai.js';
const DELAY = 2, MAXR = 10;
export class Roll {
  // sim, me: my slot, seats: how many people, send(msg, reliable), host
  constructor({ sim, me, people, host, send, relay }) { Object.assign(this, { sim, me, people, host, send, relay }); this.f = 0; this.inp = people.map(() => ({})); this.have = people.map(() => DELAY); this.used = {}; this.states = {}; this.redo = -1; this.seen = new Set(); this.ahead = 0; this.stall = 0; this.sched = {}; this.gone = new Set(); for (const p of people) for (let i = 0; i <= DELAY; i++) this.inp[p.k][i] = 0; this.rolls = 0; this.sent = 0; }
  get(k, f) { const m = this.inp[k]; if (f in m) return m[f]; const h = this.have[k]; return (m[h] | 0) & ~(16 | 32 | 64 | 256 | 512); }
  got(k, f0, arr) { const m = this.inp[k]; for (let i = 0; i < arr.length; i++) { const f = f0 + i; if (f in m) continue; m[f] = arr[i]; if (f < this.f && this.used[f] && this.used[f][k] !== arr[i]) this.redo = this.redo < 0 ? f : Math.min(this.redo, f); } while ((this.have[k] + 1) in m) this.have[k]++; }
  confirmed() { let c = 1e9; for (const p of this.people) if (!this.gone.has(p.k)) c = Math.min(c, this.have[p.k]); return c; }
  one() { const f = this.f, S = this.sim; this.states[f] = save(S.W); delete this.states[f - 40]; const u = this.used[f] = this.people.map(p => this.gone.has(p.k) && this.gone[p.k] <= f ? 0 : this.get(p.k, f)); delete this.used[f - 40]; if (this.sched[f]) for (const fn of this.sched[f]) fn(S.W); const n0 = S.W.ev.length; const all = S.F.map(q => q.cpu ? brain(S, q) : 0); for (const p of this.people) if (!S.F[p.slot].cpu) all[p.slot] = u[p.k]; S.step(all); const ev = S.W.ev; for (let i = n0; i < ev.length; i++) { const e = ev[i], key = e.f + e.k + e.a + (typeof e.b === 'string' ? e.b : ''); if (this.seen.has(key)) { ev.splice(i--, 1); } else this.seen.add(key); } this.f++; }
  // my buttons for this frame. Returns true if the match moved forward.
  tick(bits) {
    const c = this.confirmed(); if (this.f - c > MAXR) { this.stall++; if (this.stall % 6 === 0) this.share(); return false; } this.stall = 0; if (this.ahead > 2.5 && this.f % 5 === 0) { this.ahead -= 1; this.share(); return false; }
    const g = this.f + DELAY; if (!(g in this.inp[this.me])) { this.inp[this.me][g] = bits; this.have[this.me] = g; } if (this.redo >= 0 && this.states[this.redo]) { const to = this.f, ev = this.sim.W.ev; this.f = this.redo; this.redo = -1; this.rolls++; this.sim.load(this.states[this.f]); this.sim.W.ev = ev; while (this.f < to) this.one(); } this.redo = -1; this.one(); if (!this.relay || this.f % 3 === 0) this.share(); if (this.host && this.f % 60 === 0) this.check(); if (this.seen.size > 3000) this.seen = new Set([...this.seen].slice(-1200)); return true;
  }
  share() { const pack = k => { const h = this.have[k], a = Math.max(0, h - 13), arr = []; for (let i = a; i <= h; i++) arr.push(this.inp[k][i] | 0); for (const x in this.inp[k]) if (x < h - 60) delete this.inp[k][x]; return [k, a, arr]; }; this.send({ t: 'i', f: this.f, p: this.host ? this.people.filter(p => !this.gone.has(p.k)).map(p => pack(p.k)) : [pack(this.me)] }, false); }
  recv(m, from, rtt) { for (const [k, a, arr] of m.p) if (k !== this.me && this.people[k] && (from === null || k === from)) this.got(k, a, arr); const theirs = m.f + rtt / 2 / 16.67; this.ahead = this.ahead * .92 + (this.f - theirs) * .08; }
  check() { const c = Math.min(this.confirmed(), this.f - 1), f = c - 2; if (this.states[f]) this.send({ t: 'h', f, h: hash(this.states[f]) }, true); }
  verify(m) { if (this.states[m.f] && this.confirmed() >= m.f && hash(this.states[m.f]) !== m.h) { this.send({ t: 'fix', f: m.f }, true); this.bad = (this.bad || 0) + 1; } }
  full() { return { t: 'full', f: this.f, W: save(this.sim.W), inp: this.inp.map((m, k) => { const o = {}; for (let i = this.f - 12; i <= this.have[k]; i++) if (i in m) o[i] = m[i]; return o; }), have: this.have, gone: [...this.gone] }; }
  adopt(m) { const ev = this.sim.W.ev; this.sim.load(m.W); this.sim.W.ev = ev; const mine = this.inp[this.me]; m.inp.forEach((o, k) => { if (k !== this.me) this.inp[k] = { ...o }; else this.inp[k] = { ...mine, ...o }; }); m.have.forEach((h, k) => { this.have[k] = h; while ((this.have[k] + 1) in this.inp[k]) this.have[k]++; }); this.f = m.f; this.states = {}; this.used = {}; this.redo = -1; }
  quit(k, at) { this.gone.add(k); this.gone[k] = at; const slot = this.people[k].slot; const fn = W => { W.F[slot].cpu = 2; W.F[slot].ai.lv = 2; }; (this.sched[at] ||= []).push(fn); if (at < this.f && this.states[at]) this.redo = this.redo < 0 ? at : Math.min(this.redo, at); }
}
