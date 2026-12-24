// Soft, short sounds. Never one per guest at once, and quiet by default.
let ac, out, muted = false, last = {}
try { muted = localStorage.getItem('tls-mute') === '1' } catch {}
export const isMuted = () => muted
export function setMuted(m) { muted = m; try { localStorage.setItem('tls-mute', m ? '1' : '0') } catch {} if (out) out.gain.value = m ? 0 : .32 }
export function wake() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .32; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; out.connect(lp).connect(ac.destination) } if (ac.state === 'suspended') ac.resume() }
function tone(f, d = .18, v = .3, type = 'sine', to = f, at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02) }
function noise(d, v, f, q = 1, to = f) { const t = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createBiquadFilter(); s.buffer = b; p.type = 'bandpass'; p.Q.value = q; p.frequency.setValueAtTime(f, t); p.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(p).connect(g).connect(out); s.start() }
const P = [262, 294, 330, 392, 440, 523, 587, 659, 784]
const S = {
  join: n => tone(P[Math.min(P.length - 1, n / 4 | 0)], .13, .16, 'triangle'),
  room: n => tone(P[n % P.length] * 1.5, .1, .12),
  cash: () => { tone(880, .12, .16); tone(1318, .2, .14, 'sine', 1318, .06) },
  break: () => { noise(.22, .5, 1800, .8, 500); tone(180, .12, .2, 'triangle', 90) },
  whoosh: () => noise(.3, .22, 300, 1.2, 1100),
  gate: () => [392, 523, 659].forEach((f, i) => tone(f, .25, .15, 'triangle', f, i * .07)),
  bell: () => { tone(1568, .7, .16); tone(2349, .5, .06) },
  bad: () => tone(220, .3, .2, 'triangle', 140),
  cut: () => { noise(.18, .4, 2600, 2, 900); [523, 659, 784, 1046].forEach((f, i) => tone(f, .18, .16, 'triangle', f, .05 + i * .05)) },
  warn: () => { tone(330, .14, .2, 'triangle'); tone(330, .14, .2, 'triangle', 330, .2) },
  end: () => [523, 440, 392, 523].forEach((f, i) => tone(f, .5, .15, 'triangle', f, i * .16)),
}
export function play(k, n = 0, gap = 45) { if (!ac || muted) return; const now = performance.now(); if (now - (last[k] || 0) < gap) return; last[k] = now; try { S[k](n) } catch {} }
