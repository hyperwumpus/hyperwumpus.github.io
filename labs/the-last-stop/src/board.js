// Best shifts. Saved on this phone for now. To go online, replace load/store with calls
// to a server table and check scores there, because anyone can edit numbers in a browser.
const K = 'tls-board', N = 'tls-name'; let mem = []
const load = () => { try { const v = JSON.parse(localStorage.getItem(K)); if (Array.isArray(v)) return v } catch {} return mem }
export const board = () => load().slice(0, 10)
export const lastName = () => { try { return localStorage.getItem(N) || '' } catch { return '' } }
export function saveScore(name, score, level) { const id = Date.now(), b = load().concat({ id, name: String(name).slice(0, 14), score, level }).sort((a, b) => b.score - a.score).slice(0, 10); mem = b; try { localStorage.setItem(K, JSON.stringify(b)); localStorage.setItem(N, name) } catch {} return id }
