// Math that gives the exact same answer on every device, so online matches stay in step.
export const PI = 3.141592653589793;
export function sin(x) { x = x / (2 * PI); x = (x - Math.floor(x)) * 2 * PI; if (x > PI) x -= 2 * PI; if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110))))); }
export const cos = x => sin(x + PI / 2), len = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => v < a ? a : v > b ? b : v, sign = v => v > 0 ? 1 : v < 0 ? -1 : 0, abs = Math.abs;
export function copy(o) { if (o === null || typeof o !== 'object') return o; if (Array.isArray(o)) { const n = o.length, r = new Array(n); for (let i = 0; i < n; i++) r[i] = copy(o[i]); return r; } const r = {}; for (const k in o) { const v = o[k]; r[k] = v === null || typeof v !== 'object' ? v : copy(v); } return r; }
