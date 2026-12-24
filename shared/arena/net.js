// Friend rooms with a 4-letter code. Players connect straight to the host (WebRTC). If a network blocks that, messages go through the relay instead.
// Test mode: add ?net=local to use same-browser tabs for the handshake.
const URL_ = 'https://zveibnwvhsuuaoilbtss.supabase.co', KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2ZWlibnd2aHN1dWFvaWxidHNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMzE1MDksImV4cCI6MjExMjcwNzUwOX0.1CIjU-8gAFBPuA3cTzrTg98Z9I3c8tRmUs195Dv2FoI'; // public anon key
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }], qs = new URLSearchParams(location.search), local = qs.get('net') === 'local', forceRelay = qs.get('relay') === '1';
const rid = () => Math.random().toString(36).slice(2, 9), mkCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join('');
export const invite = code => location.origin + location.pathname + '?room=' + code + (local ? '&net=local' : '');
let lib; const loadLib = () => lib ||= new Promise((ok, no) => { if (window.supabase) return ok(); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('offline')); }; document.head.appendChild(s); });
async function signal(name, onmsg) { // the shared noticeboard both sides can write on
  if (local) { const b = new BroadcastChannel(name); b.onmessage = e => onmsg(e.data); return { send: m => b.postMessage(m), close: () => b.close() }; }
  await loadLib(); const c = window.supabase.createClient(URL_, KEY, { realtime: { params: { eventsPerSecond: 30 } }, auth: { persistSession: false } }), ch = c.channel(name, { config: { broadcast: { self: false } } }); ch.on('broadcast', { event: 'm' }, p => onmsg(p.payload));
  await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('offline')), 9000); ch.subscribe(s => { if (s === 'SUBSCRIBED') { clearTimeout(t); ok(); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { clearTimeout(t); no(new Error('offline')); } }); });
  return { send: m => ch.send({ type: 'broadcast', event: 'm', payload: m }), close: () => { try { c.removeChannel(ch); } catch (e) { } } };
}
const gathered = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });

export class Net {
  // on: {join(peer), leave(peer), msg(from, data), closed(why)}
  constructor(o) { Object.assign(this, { id: rid(), peers: new Map(), on: {}, host: false, code: '', dead: false, rtt: 0 }, o); }
  static async host({ game, name, max = 8, on }) { const n = new Net({ game, name, max, on, host: true, code: mkCode() }); await n.up(); return n; }
  static async join({ game, name, code, on }) { const n = new Net({ game, name, on, code: code.toUpperCase().trim() }); await n.up(); const hi = () => n.sig.send({ t: 'hi', id: n.id, name }); let tries = 0; hi(); await new Promise((ok, no) => { n._ok = ok; n._no = no; n._iv = setInterval(() => { if (n.ready) return; if (++tries > 7 && !n.heard) { clearInterval(n._iv); n.close(true); no(new Error('noroom')); } else hi(); }, 1300); }); clearInterval(n._iv); return n; }
  async up() { this.sig = await signal('arena-' + this.game + '-' + this.code, m => this.onSig(m)); this.tick = setInterval(() => this.beat(), 1000); this.bye = () => this.close(); addEventListener('pagehide', this.bye); }
  peer(id, name) { let p = this.peers.get(id); if (!p) { p = { id, name, seen: performance.now(), open: false, relay: false, rtt: 0, rx: 0 }; this.peers.set(id, p); } return p; }
  async onSig(m) {
    if (this.dead || !m) return; if (this.host) {
      if (m.t === 'hi') { let p = this.peers.get(m.id); if (p) { p.seen = performance.now(); if (p.open || performance.now() - p.t0 < 6500) return; } else { if (this.peers.size + 1 >= this.max || this.locked) { this.sig.send({ t: 'no', to: m.id, why: this.locked ? 'locked' : 'full' }); return; } p = this.peer(m.id, String(m.name || 'Player').slice(0, 14)); } p.t0 = performance.now(); if (p.tries = (p.tries || 0) + 1, p.tries > 1 || forceRelay || !window.RTCPeerConnection) { p.relay = true; this.sig.send({ t: 'relay', to: p.id, from: this.id }); this.opened(p); return; } this.sig.send({ t: 'wait', to: p.id }); try { await this.offer(p); } catch (e) { p.t0 = -9e9; } }
      if (m.t === 'ans' && m.to === this.id) { const p = this.peers.get(m.id); if (p && p.pc && !p.pc.currentRemoteDescription) p.pc.setRemoteDescription(m.sdp).catch(() => { }); }
    } else if (m.to === this.id) {
      if (m.t === 'no') { clearInterval(this._iv); this.close(true); this._no && this._no(new Error(m.why)); } if (m.t === 'wait') this.heard = true;
      if (m.t === 'offer') { this.heard = true; const p = this.peer(m.id, m.name); try { const pc = p.pc = new RTCPeerConnection({ iceServers: local ? [] : ICE }); pc.ondatachannel = e => this.wire(p, e.channel); await pc.setRemoteDescription(m.sdp); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); this.sig.send({ t: 'ans', id: this.id, to: m.id, sdp: pc.localDescription.toJSON() }); } catch (e) { } }
      if (m.t === 'relay') { this.heard = true; const p = this.peer(m.from, 'Host'); p.relay = true; this.opened(p); }
    }
    if (m.t === 'd' && m.to === this.id) { const p = this.peers.get(m.f); if (p) for (const x of m.m) this.recv(p, x); }
  }
  async offer(p) { const pc = p.pc = new RTCPeerConnection({ iceServers: local ? [] : ICE }); this.wire(p, pc.createDataChannel('r')); this.wire(p, pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); this.sig.send({ t: 'offer', id: this.id, to: p.id, name: this.name, sdp: pc.localDescription.toJSON() }); }
  wire(p, ch) { p[ch.label] = ch; ch.onopen = () => { if (p.r && p.u && p.r.readyState === 'open' && p.u.readyState === 'open') this.opened(p); }; ch.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } this.recv(p, m); }; ch.onclose = () => { if (p.open && !p.relay) this.drop(p); }; }
  opened(p) { if (p.open) return; p.open = true; p.seen = performance.now(); this.ready = true; if (this._ok) { this._ok(); this._ok = null; } this.on.join && this.on.join(p); }
  recv(p, m) { p.seen = performance.now(); if (m && m.$p) { if (m.$p === 1) this.raw(p, { $p: 2, t: m.t }, false); else { p.rtt = p.rtt ? p.rtt * .7 + (performance.now() - m.t) * .3 : performance.now() - m.t; this.rtt = p.rtt; } return; } if (m && m.$bye) { this.drop(p); return; } this.on.msg && this.on.msg(p, m); }
  raw(p, m, rel = true) { if (p.relay) { (p.q ||= []).push(m); if (rel || p.q.length > 6 || performance.now() - (p.lf || 0) > 55) this.flush(p); else p.ft ||= setTimeout(() => this.flush(p), 60); return; } const c = rel ? p.r : p.u; if (c && c.readyState === 'open' && (rel || c.bufferedAmount < 60000)) try { c.send(JSON.stringify(m)); } catch (e) { } }
  flush(p) { clearTimeout(p.ft); p.ft = 0; p.lf = performance.now(); if (p.q && p.q.length) { this.sig && this.sig.send({ t: 'd', f: this.id, to: p.id, m: p.q }); p.q = []; } }
  send(m, { to, rel = true, except } = {}) { for (const p of this.peers.values()) if (p.open && (!to || p.id === to) && p.id !== except) this.raw(p, m, rel); }
  get slow() { for (const p of this.peers.values()) if (p.relay) return true; return false; }
  beat() { const t = performance.now(); for (const p of [...this.peers.values()]) { if (p.open) { this.raw(p, { $p: 1, t }, false); if (t - p.seen > 12000) this.drop(p); } else if (this.host && t - p.seen > 16000) this.peers.delete(p.id); } }
  drop(p) { if (!this.peers.has(p.id)) return; this.peers.delete(p.id); try { p.pc && p.pc.close(); } catch (e) { } this.on.leave && this.on.leave(p); if (!this.host && !this.dead) { this.close(true); this.on.closed && this.on.closed('host'); } }
  close(quiet) { if (this.dead) return; if (!quiet) for (const p of this.peers.values()) { if (p.open) { this.raw(p, { $bye: 1 }); } } this.dead = true; clearInterval(this.tick); clearInterval(this._iv); removeEventListener('pagehide', this.bye); setTimeout(() => { for (const p of this.peers.values()) try { p.pc && p.pc.close(); } catch (e) { } this.sig && this.sig.close(); }, 120); }
}
export const netError = e => ({ noroom: "Can't find that room. Check the 4 letters and make sure your friend still has it open.", full: 'That room is full.', locked: 'That match already started. Ask your friend to go back to the lobby.', offline: "Can't reach the room service. Check your internet and try again." }[e && e.message] || 'Something went wrong connecting. Try again.');
