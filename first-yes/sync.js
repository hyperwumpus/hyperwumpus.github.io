// Optional sync between devices. The code is made here and never sent: the server only sees a
// scrambled copy and an ID worked out from the code, so it can't read anyone's plan.
const Sync = (() => {
  const KEY = 'firstyes.sync', ABC = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
  let on = false, code = '', busy = null, again = false, timer, state = '', tell = () => {};
  const te = new TextEncoder();
  const say = s => { state = s; tell(); };
  const tidy = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const good = c => c.length === 24 && [...c].every(x => ABC.includes(x));
  function make() { // 24 letters from 30 choices, thrown evenly
    let s = '';
    while (s.length < 24) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 240 && s.length < 24) s += ABC[b % 30];
    return s;
  }
  async function keys(c) {
    const base = await crypto.subtle.importKey('raw', te.encode(c), 'HKDF', false, ['deriveBits', 'deriveKey']);
    const h = info => ({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('first-yes'), info: te.encode(info) });
    const id = [...new Uint8Array(await crypto.subtle.deriveBits(h('id'), base, 256))].map(b => b.toString(16).padStart(2, '0')).join('');
    return { id, key: await crypto.subtle.deriveKey(h('lock'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
  }
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function lock(key, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o)))), out = new Uint8Array(12 + d.length); out.set(iv); out.set(d, 12); return b64(out); }
  async function unlock(key, s) { const u = un64(s); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)))); }
  async function call(id, body, method) {
    const r = await fetch('/api/box/' + id, { method: method || (body ? 'PUT' : 'GET'), cache: 'no-store', headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) });
    if (r.status === 401) throw Error('Your access ended. Reload the page and enter the access code.');
    if (r.status === 413) throw Error('Your plan is too big to sync. Download a backup and shorten your longest notes.');
    if (!r.ok && r.status !== 409) throw Error('Sync didn’t work. It will try again.');
    return { conflict: r.status === 409, ...(await r.json()) };
  }
  async function once() {
    const { id, key } = await keys(code);
    let far = await call(id);
    for (let n = 0; n < 5; n++) {
      const theirs = far.data ? Store.clean(await unlock(key, far.data)) : {};
      Store.absorb(theirs);
      if (far.data && Store.same(Store.all(), theirs)) return;
      far = await call(id, { base: far.v, data: await lock(key, Store.all()) });
      if (!far.conflict) return;
    }
    throw Error('Another device is saving at the same time. It will try again.');
  }
  async function run() {
    if (!on || !code) return;
    if (busy) { again = true; return busy; }
    busy = (async () => {
      say('Syncing…');
      try { do { again = false; await once(); } while (again); say('Synced at ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })); }
      catch (e) { say(navigator.onLine === false ? 'You’re offline. It will sync when you’re back.' : e.name === 'TypeError' ? 'Couldn’t reach the server. It will try again.' : e.message); clearTimeout(timer); timer = setTimeout(run, 30000); }
      finally { busy = null; }
    })();
    return busy;
  }
  const keep = c => { code = c; try { c ? localStorage.setItem(KEY, c) : localStorage.removeItem(KEY); } catch {} };
  return {
    async start(f) {
      tell = f;
      try { code = localStorage.getItem(KEY) || ''; } catch {}
      if (!/^https?:$/.test(location.protocol)) return;
      navigator.serviceWorker?.register('sw.js').catch(() => {});
      if (location.hostname.endsWith('github.io')) return; // no server there, so no sync
      try { const r = await fetch('/api/status', { cache: 'no-store' }); on = r.ok && (await r.json()).app === 'first-yes'; } catch {}
      if (!on && !(code && navigator.onLine === false)) return tell();
      on = true;
      Store.on(why => { if (why === 'edit' && code) { clearTimeout(timer); timer = setTimeout(run, 2500); } });
      addEventListener('online', run);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
      tell(); run();
    },
    create() { keep(make()); return run(); },
    async join(c) {
      c = tidy(c);
      if (!good(c)) return 'That code doesn’t look right. It has 24 letters and numbers.';
      try { const { id } = await keys(c); if (!(await call(id)).data) return 'Nothing is saved under that code. Check each letter.'; } catch (e) { return e.message; }
      keep(c); await run(); return '';
    },
    stop() { keep(''); clearTimeout(timer); say(''); },
    async wipe() { const { id } = await keys(code); await call(id, null, 'DELETE'); this.stop(); },
    run,
    get on() { return on; }, get state() { return state; }, get code() { return code ? code.match(/.{4}/g).join('-') : ''; }
  };
})();
