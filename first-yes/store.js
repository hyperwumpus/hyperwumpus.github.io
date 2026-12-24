// Everything the person saves is a small record with a time on it: { u: time, x: 1 if deleted, ...fields }.
// Two devices are combined record by record, and the newer one wins. That keeps syncing simple.
//   v:<id> idea   s:<idea>:<lesson> step   p:<id> person   m:<id> money   c:<idea>:<calc> calculator   l:<idea> launch ladder   set settings
const Store = (() => {
  const KEY = 'firstyes.v3', OLD = 'firstyes.v1';
  let recs = {}, saving = true;
  const subs = [];
  const valid = r => r && typeof r === 'object' && !Array.isArray(r);
  const clean = o => Object.fromEntries(Object.entries(valid(o) ? o : {}).filter(([k, r]) => /^([vspmcl]:[\w:-]{1,120}|set)$/.test(k) && valid(r) && Number.isFinite(r.u)));
  const sorted = r => JSON.stringify(r, (_, o) => valid(o) ? Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))) : o);
  const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return {}; } };
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(recs)); saving = true; } catch { saving = false; } };
  function merge(a, b) {
    const out = { ...a };
    for (const [k, r] of Object.entries(b)) if (!out[k] || r.u > out[k].u || (r.u === out[k].u && sorted(r) > sorted(out[k]))) out[k] = r;
    return out;
  }
  const same = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => b[x] && a[x].u === b[x].u && sorted(a[x]) === sorted(b[x])); };
  const tell = why => subs.forEach(f => f(why));
  const put = (id, patch) => { recs[id] = { ...(recs[id]?.x ? {} : recs[id]), ...patch, u: Math.max(Date.now(), (recs[id]?.u || 0) + 1) }; write(); tell('edit'); return recs[id]; };
  // Brings over answers from the earlier lesson-only version, once. The old copy is left alone.
  function migrate() {
    let o; try { o = JSON.parse(localStorage.getItem(OLD)); } catch { return; }
    if (!o?.type) return;
    const v = 'first';
    put('v:' + v, { name: 'My business', type: o.type, active: 1, cur: o.cur || '' });
    for (const id of new Set([...Object.keys(o.out || {}), ...Object.keys(o.done || {})])) put(`s:${v}:${id}`, { out: o.out?.[id] || '', done: o.done?.[id] ? 1 : 0 });
    for (const [c, f] of Object.entries(o.calc || {})) put(`c:${v}:${c}`, f);
  }
  return {
    start() {
      recs = read();
      if (!Object.keys(recs).length) migrate();
      addEventListener('storage', e => { if (e.key === KEY) { recs = merge(recs, read()); tell('other'); } });
    },
    on: f => subs.push(f),
    get: id => (recs[id] && !recs[id].x ? recs[id] : null),
    list: p => Object.entries(recs).filter(([k, r]) => k.startsWith(p) && !r.x).map(([k, r]) => ({ id: k.slice(p.length), ...r })),
    put,
    del: id => { recs[id] = { x: 1, u: Math.max(Date.now(), (recs[id]?.u || 0) + 1) }; write(); tell('edit'); },
    all: () => recs,
    absorb(o) { const n = merge(recs, clean(o)); if (same(n, recs)) return false; recs = n; write(); tell('other'); return true; },
    // Records come from files and other devices, so odd ones are dropped here.
    clean, merge, same,
    erase() { recs = {}; try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch {} tell('other'); },
    get saving() { return saving; }
  };
})();
if (typeof module !== 'undefined') module.exports = Store;
