// Kura to Notion. A tiny private helper: Kura sends new ideas here, and this puts each one on a card in Notion.
// Secrets live in Cloudflare, never in this file: NOTION_TOKEN and KURA_CODE.
const API = 'https://api.notion.com/v1/';
const KIND = { video: '🎬 Video or series', biz: '💡 Idea', idea: '💡 Idea', keep: '📎 Keep', decide: '❓ Question', do: '☑️ Task', remind: '☑️ Task', buy: '🛒 To buy' };
const AREA = { 'Videos': '🎬 Content', 'My channels': '🎬 Content', 'Money': '💵 Money', 'Business': '💼 Business', 'Games and apps': '🎮 Games', 'School': '🎓 School', 'Health': '❤️ Health', 'Family': '👪 Family', 'Home and food': '🏡 Home', 'Phone and computers': '💻 Devices', 'Learning': '📚 Learning', 'Faith and me': '🌱 Life', 'People': '🌱 Life', 'Fun and watchlist': '🌱 Life' };
export const area = i => /lead ?wolf|missed.?call/i.test(i.t) ? '🐺 LeadWolf' : i.g === 'Games and apps' && /\bapps?\b|kura/i.test(i.t) ? '📱 Apps' : AREA[i.g] || null;
const text = s => [{ type: 'text', text: { content: String(s ?? '').slice(0, 1900) } }];
const wait = ms => new Promise(r => setTimeout(r, ms));

async function notion(env, path, method, body) {
  for (let n = 0; ; n++) {
    const r = await fetch(API + path, { method, headers: { Authorization: 'Bearer ' + env.NOTION_TOKEN.trim(), 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.status === 429 && n < 2) { await wait(1000 * Math.min(Number(r.headers.get('retry-after')) || 1, 5)); continue; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.message || 'Notion error'); e.status = r.status; e.code = j.code; throw e; }
    return j;
  }
}
const same = async (a, b) => {
  const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return d === 0;
};

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.KURA_SITE, 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Vary': 'Origin' };
    const send = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return new Response('Kura helper is running. Copy this page address into Kura.', { headers: { 'Content-Type': 'text/plain' } });
    if (!env.NOTION_TOKEN || !env.KURA_CODE) return send({ error: 'setup' }, 500);
    const code = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
    if (!await same(code, encodeURIComponent(env.KURA_CODE.trim()))) return send({ error: 'code' }, 401);
    let items; try { items = (await req.json()).items; } catch { return send({ error: 'bad' }, 400); }
    if (!Array.isArray(items) || items.length > 10) return send({ error: 'bad' }, 400);
    items = items.filter(i => i && typeof i.id === 'string' && i.id.length < 60 && typeof i.t === 'string' && i.t);
    const db = env.NOTION_DATABASE, done = {};
    try {
      if (!items.length) { await notion(env, `databases/${db}/query`, 'POST', { page_size: 1 }); return send({ ok: true, done }); }
      const found = await notion(env, `databases/${db}/query`, 'POST', { page_size: 100, filter: { or: items.map(i => ({ property: 'Kura ID', rich_text: { equals: i.id } })) } });
      const page = {}; for (const p of found.results) page[(p.properties['Kura ID'].rich_text || []).map(x => x.plain_text).join('')] = p;
      for (const i of items) {
        const old = page[i.id], words = (Array.isArray(i.o) ? i.o : []).slice(-20), props = { 'Times written': { number: Number(i.n) || 1 } };
        if (i.s === 'done') props.Stage = { select: { name: '✅ Done' } };
        if (old) {
          const before = old.properties['Times written'].number || 0, extra = Math.max(0, props['Times written'].number - before);
          await notion(env, 'pages/' + old.id, 'PATCH', { properties: props });
          if (extra && before) await notion(env, `blocks/${old.id}/children`, 'PATCH', { children: words.slice(-extra).map(w => ({ object: 'block', type: 'quote', quote: { rich_text: text(w) } })) });
          done[i.id] = old.url; continue;
        }
        const a = area(i); if (a) props.Area = { select: { name: a } };
        props.Name = { title: text(i.t) }; props.Kind = { select: { name: KIND[i.k] || '📎 Keep' } };
        props.Stage ??= { select: { name: '💡 Idea' } }; props['Came from'] = { rich_text: text('Kura') }; props['Kura ID'] = { rich_text: text(i.id) };
        if (i.step) props['Next step'] = { rich_text: text(i.step) };
        const p = await notion(env, 'pages', 'POST', { parent: { database_id: db }, properties: props, children: [{ object: 'block', type: 'heading_3', heading_3: { rich_text: text('My original words') } }, ...words.map(w => ({ object: 'block', type: 'quote', quote: { rich_text: text(w) } }))] });
        done[i.id] = p.url;
      }
      return send({ ok: true, done });
    } catch (e) { return send({ error: e.status === 401 ? 'token' : e.status === 404 ? 'share' : 'notion', detail: e.message, done }, 502); }
  }
};
