{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- dates and money ----------
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const sunday = () => plus((7 - new Date().getDay()) || 7);
const nice = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? '' : s === today() ? 'today' : s === plus(1) ? 'tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
const usd = n => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: Math.round(n * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 });
const num = v => { const n = Number(String(v ?? '').replace(/[$,\s]/g, '')); return Number.isFinite(n) ? n : 0; };
const many = (n, one, more) => `${n} ${n === 1 ? one : more || one + 's'}`;

// ---------- the idea being worked on ----------
const ideas = () => Store.list('v:');
const idea = () => ideas().filter(v => v.active).sort((a, b) => b.u - a.u)[0];
const step = (v, id) => Store.get(`s:${v}:${id}`) || {};
const people = v => Store.list('p:').filter(p => p.v === v);
const money = v => Store.list('m:').filter(m => m.v === v);
const settings = () => ({ tax: 25, goal: 10, ...Store.get('set') });
function activate(id) {
  for (const v of ideas()) if (v.active && v.id !== id) Store.put('v:' + v.id, { active: 0, review: v.review || sunday() });
  Store.put('v:' + id, { active: 1, review: '' });
}
const stages = v => STAGES.map(s => ({ ...s, lessons: s.byType ? s.byType[v.type] || [] : s.lessons }));
const lessons = v => stages(v).flatMap(s => s.lessons.map(l => ({ ...l, stage: s })));
const everyLesson = () => STAGES.flatMap(s => (s.byType ? Object.values(s.byType).flat() : s.lessons));
const current = v => { const a = lessons(v); return a.find(l => l.id === v.cur) || a.find(l => !step(v.id, l.id).done) || a[a.length - 1]; };

// Steps a person can be at. p.at remembers the day each one was reached.
const AT = ['To contact', 'Contacted', 'Replied', 'Talked', 'Asked to buy', 'Paid'];
const reached = p => Math.max(0, ...Object.keys(p.at || {}).map(Number));
const count = (v, k, since) => people(v).filter(p => p.at?.[k] && (!since || p.at[k] >= since)).length;
function setStage(id, k) {
  const p = Store.get('p:' + id), at = {};
  for (let i = 1; i <= k; i++) at[i] = p.at?.[i] || today();
  const gap = [0, 3, 1, 2, 2, 7][k];
  Store.put('p:' + id, { at, off: 0, f: 0, next: gap ? plus(gap) : '' });
}
function proof(v, stage) {
  const [have, need, what, page] = PROOF[stage]({
    type: v.type, reached: k => count(v.id, k), rung: r => (Store.get('l:' + v.id)?.[r] ? 1 : 0),
    wrote: id => ((step(v.id, id).out || '').trim() ? 1 : 0), did: id => (step(v.id, id).done ? 1 : 0)
  });
  return { ok: have >= need, have: Math.min(have, need), need, what, page };
}
const due = v => people(v.id).filter(p => !p.off && p.next && p.next <= today()).sort((a, b) => a.next.localeCompare(b.next) || reached(b) - reached(a)); // closest to paying comes first

// ---------- calculators ----------
const CALCS = [
  ['even', 'When do I break even?', [['fixed', 'Monthly costs ($)', 200], ['price', 'Price of one sale ($)', 50], ['cost', 'What one sale costs me ($)', 10]],
    v => v.price > v.cost ? [many(Math.ceil(v.fixed / (v.price - v.cost)), 'sale') + ' a month', `You keep ${usd(v.price - v.cost)} from each sale.`] : ['You lose money on every sale', 'Raise the price or lower the cost first.']],
  ['keep', 'What do I keep from a sale?', [['price', 'Price ($)', 30], ['make', 'Product and packaging ($)', 11], ['ship', 'Shipping ($)', 5]],
    v => { const fee = v.price ? v.price * .029 + .3 : 0, k = Math.round((v.price - v.make - v.ship - fee) * 100) / 100; return [`${usd(k)} a sale`, `After a ${usd(Math.round(fee * 100) / 100)} card fee (2.9% + 30¢). ${v.price ? Math.round(k / v.price * 100) : 0}% of the price, before ads and returns.`]; }],
  ['job', 'What did that job really pay?', [['price', 'Job price ($)', 200], ['stuff', 'Supplies and gas ($)', 60], ['hours', 'Hours, including driving', 5]],
    v => v.hours > 0 ? [`${usd(Math.round((v.price - v.stuff) / v.hours * 100) / 100)} an hour`, 'Before tax.'] : ['Add the hours', '']],
  ['reach', 'How many people should I contact?', [['goal', 'New customers I want', 1], ['reply', 'Of 100 contacted, how many reply', 10], ['talk', 'Of 100 replies, how many talk', 50], ['buy', 'Of 100 talks, how many buy', 20]],
    v => { const p = v.reply * v.talk * v.buy / 1e6; if (!(p > 0)) return ['Add your rates', '']; const n = Math.ceil(v.goal / p - 1e-9); return [`About ${n.toLocaleString('en-US')} people`, `That’s ${Math.ceil(n / 20)} each weekday for a month.`]; }]
];


const LOGO = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 512 512%22><rect width=%22512%22 height=%22512%22 fill=%22%23170f29%22/><path d=%22M0 256h512%22 stroke=%22%2342efcf%22 stroke-width=%2230%22/><circle cx=%22256%22 cy=%22256%22 r=%22118%22 fill=%22%2342efcf%22/><path d=%22M202 260l38 38 72-82%22 fill=%22none%22 stroke=%22%23170f29%22 stroke-width=%2232%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/></svg>'; // drawn inline so the single-file copy has it too
// ---------- frame ----------
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const PAGES = { today: 'Today', path: 'Path', people: 'People', money: 'Money', launch: 'Launch', ideas: 'Ideas', team: 'AI team', answers: 'Answers', plan: 'My plan', save: 'Backup' };
const TYPE_LINE = t => TYPES.find(x => x.id === t);
const page = () => { const h = location.hash.slice(1); return PAGES[h] || ['step', 'more', 'ask'].includes(h) ? h : 'today'; };
let from = 'today', starting = null, filter = 'open', role = 0, late = false, query = '', shown = '', screen = 0, tab = 'log', survey = null, openStage = '';
function go(p) { Voice.stop(); if (location.hash.slice(1) === p) { shown = ''; render(); } else location.hash = p; }
let toastTimer;
function toast(t, win) { $('toast').textContent = t; $('toast').className = win ? 'win' : ''; clearTimeout(toastTimer); toastTimer = setTimeout(() => ($('toast').textContent = ''), 3500); if (win) navigator.vibrate?.(30); }
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Copying was blocked. Select the text instead.'); } }
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
// A writing box with a microphone.
const talk = (id, value, hint, max) => `<div class="voice"><textarea id="${id}"${max ? ` maxlength="${max}"` : ''} placeholder="${hint || (Voice.can ? 'Type, or tap Speak' : '')}">${esc(value)}</textarea><button type="button" class="mic" data-mic="${id}" aria-label="Speak your answer">${ic('mic')}<span class="a">Speak</span><span class="b">Stop</span></button></div>`;
const ring = (n, of, color, label) => { const c = 2 * Math.PI * 34, f = Math.min(1, of ? n / of : 0); return `<svg class="ring" viewBox="0 0 82 82" role="img" aria-label="${label}"><circle class="t" cx="41" cy="41" r="34"/>${f ? `<circle class="p" cx="41" cy="41" r="34" stroke="${color}" stroke-dasharray="${c * f} ${c}"/>` : ''}<text x="41" y="42">${n}/${of}</text></svg>`; };
const face = (n, cls = '') => `<span class="face ${cls}">${n}</span>`;
const initial = s => esc([...String(s).trim()][0]?.toUpperCase() || '?');
const none = (icon, title, text, button) => `<div class="card none">${face(ic(icon))}<h2>${title}</h2><p>${text}</p>${button || ''}</div>`;

function render() {
  const v = idea(), p = page(), free = ['answers', 'save', 'ask'].includes(p), start = (!v || starting) && !free, bare = start || p === 'step' || p === 'ask' || !v;
  document.body.classList.toggle('bare', bare);
  const has = k => k !== 'launch' || v?.type === 'saas', on = p === 'step' ? 'path' : p, main = ['today', 'path', 'people', 'money'];
  const btn = (k, n, now, cls = '') => `<button data-go="${k}" class="${cls}"${now ? ' aria-current="page"' : ''}>${ic(k)}<span>${n}</span></button>`;
  $('side').innerHTML = `<div class="logo"><img src="${LOGO}" alt="">First Yes</div>${Object.keys(PAGES).filter(has).map(k => btn(k, PAGES[k], on === k)).join('')}<button class="push" data-act="feedback">${ic('chat')}<span>Give feedback</span></button>`;
  $('top').innerHTML = `<button class="switch" data-go="ideas"><img src="${LOGO}" alt=""><span>${esc(v?.name || 'First Yes')}</span></button><button class="round" data-act="feedback" aria-label="Give feedback">${ic('chat')}</button>`;
  $('bar').innerHTML = main.map(k => btn(k, PAGES[k], on === k)).join('') + btn('more', 'More', !main.includes(on));
  if (start) drawStart(v); else ({ today: drawToday, path: drawPath, step: drawStep, people: drawPeople, money: drawMoney, launch: drawLaunch, ideas: drawIdeas, team: drawTeam, answers: drawAnswers, plan: drawPlan, save: drawSave, more: drawMore, ask: drawAsk })[p](v);
  if (v?.demo && !bare) $('view').insertAdjacentHTML('afterbegin', '<div class="demo"><span>You’re looking at a made-up example</span><button class="btn" data-act="undemo">Start my own</button></div>');
  const key = p + bare + screen; if (shown !== key) { if (shown) scrollTo(0, 0); shown = key; }
}
// Changes from another device wait until the person stops typing.
function refresh() { const a = document.activeElement; if (a?.matches('input,textarea,select') || $('dlg').open) late = true; else render(); }

// ---------- first run ----------
const PLACES = [
  ['ideas', 'Just an idea, or no idea yet', 'Start from the beginning', () => 'pick-idea'],
  ['yes', 'I know the problem and the customer', 'Start with your offer and price', () => 'offer'],
  ['money', 'Someone has already paid me', 'Start building your kind of business', t => STAGES[2].byType[t][0].id],
  ['people', 'I have a few customers', 'Start with getting more of them', () => 'sales-math']
];
const segs = (n, of) => `<div class="segs" role="img" aria-label="Screen ${n} of ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
const back = (act, label = 'Back', icon = 'left') => `<button class="round" data-act="${act}" aria-label="${label}">${ic(icon)}</button>`;
function drawStart(v) {
  if (!starting) {
    $('view').innerHTML = `<div class="focus"><div class="hero" style="margin-top:4vh"><img src="${LOGO}" alt="" style="width:70px;height:70px;border-radius:21px;border:2px solid rgba(255,255,255,.25)"><h1>From an idea to your first paying customer</h1><p>One short step at a time. The app keeps track of the people you talk to, what they say, and the money.</p></div>
    <ul class="cells">${[['path', 'Follow a clear path', 'No more guessing what comes next'], ['people', 'Prove it with real people', 'Five talks, then one payment'], ['mic', 'Talk instead of typing', 'Say your answers out loud']].filter(x => x[0] !== 'mic' || Voice.can).map(([i, t, d]) => `<li><div class="cell">${face(ic(i))}<span class="mid"><b>${t}</b><small>${d}</small></span></div></li>`).join('')}</ul>
    <div class="foot"><button class="btn go big" data-act="begin">Start my path</button><button class="btn big" data-act="demo">${ic('eye')}Look around with an example</button><button class="quiet" data-go="ask">Just answer a few questions</button><button class="quiet" data-go="save">I have a backup</button></div></div>`;
    return;
  }
  const s = starting, at = s.type ? 3 : s.named ? 2 : 1, head = `<div class="head">${back('startback')}${segs(at, 3)}</div>`;
  if (at === 1) {
    $('view').innerHTML = `<form class="focus" id="nf">${head}<h1>What are you working on?</h1><p class="lead">Pick one. You can park the others and switch anytime.</p><label class="sr" for="sname">Name of your idea</label><input id="sname" maxlength="80" autocomplete="off" placeholder="Website help for contractors" value="${esc(s.name)}"><button type="button" class="quiet" data-act="noidea">I don’t have an idea yet</button><div class="foot"><button class="btn go big">Next</button></div></form>`;
    $('sname').oninput = e => (s.name = e.target.value); $('nf').onsubmit = e => { e.preventDefault(); if (!s.name.trim()) return toast('Give it any name. You can change it later'); s.named = true; render(); };
  } else $('view').innerHTML = `<div class="focus">${head}${at === 2 ? `<h1>What kind of business is it?</h1><div class="opts">${TYPES.map(t => `<button data-type="${t.id}">${face(ic(t.id))}<span><b>${t.name}</b><small>${t.line}</small></span></button>`).join('')}</div>` : `<h1>Where are you right now?</h1><div class="opts" style="grid-template-columns:1fr">${PLACES.map(([i, n, d], k) => `<button data-place="${k}">${face(ic(i))}<span><b>${n}</b><small>${d}</small></span></button>`).join('')}</div>`}</div>`;
}
function finishStart(i) {
  const { name, type, id } = starting, vid = id || newId();
  Store.put('v:' + vid, { name: name.trim() || 'My business', type, cur: PLACES[i][3](type) });
  activate(vid); starting = null; go('today'); render();
}
// A made-up business, so someone can see the app full before starting. Removed when they start their own.
function loadDemo() {
  const v = 'demo', day = n => plus(-n), at = (k, n) => Object.fromEntries(Array.from({ length: k }, (_, i) => [i + 1, day(Math.max(0, n - i))]));
  Store.put('v:' + v, { name: 'Billing check for drywallers', type: 'saas', demo: 1, active: 1, cur: 'saas-ladder', score: [2, 2, 2] });
  const say = { 'pick-idea': 'Checking monthly bills for drywall companies', 'one-customer': 'Drywall companies with 3 to 15 workers near Idaho Falls', 'where-complain': 'Trade groups and reviews of billing software', 'what-exists': 'Two big tools, both made for general contractors', 'talk-five': 'Five owners. Four had a bill sent back this year.', 'read-honestly': 'Bills get sent back over small mistakes, and pay comes a month late', offer: 'I check your monthly bill before it goes out, so it doesn’t get sent back.', price: '$300 a month. One late payment costs them far more.', ask: 'Asked three. One said yes.' };
  for (const [k, out] of Object.entries(say)) Store.put(`s:${v}:${k}`, { out, done: 1 });
  [['Dana', 'Drywall, 9 workers', 5, 6, 'It cost me two weeks last month', '', 1], ['Luis', 'Drywall, 5 workers', 4, 5, 'Send me the price in writing', today()], ['Kim', 'Painting, 12 workers', 3, 4, 'My sister does the bills at night', plus(1)], ['Bo', 'Drywall, 4 workers', 3, 4, 'I just call them until they pay', plus(2)], ['Ray', 'Framing, 8 workers', 3, 3, '', plus(3)], ['Sam', 'Drywall, 15 workers', 1, 2, '', plus(1)], ['Tess', 'Electrical, 6 workers', 0, 0, '', today()]].forEach(([name, where, k, n, said, next, paid], i) => Store.put('p:demo' + i, { v, name, where, at: at(k, n), said, next, paid: paid || 0 }));
  Store.put('m:demo1', { v, way: 'in', amount: 300, what: 'Payment from Dana', date: day(2) }); Store.put('m:demo2', { v, way: 'out', amount: 12, what: 'Web address', date: day(9) }); Store.put('l:' + v, { works: 1, live: 1 });
  go('today'); render();
}
function wipeIdea(id) { for (const k of Object.keys(Store.all())) if (k === 'v:' + id || k === 'l:' + id || k.startsWith(`s:${id}:`) || k.startsWith(`c:${id}:`) || (/^[pm]:/.test(k) && Store.get(k)?.v === id)) Store.del(k); }

// ---------- today ----------
function personCell(p) {
  const k = reached(p), when = p.next && !p.off ? (p.next < today() ? 'Was due ' : 'Next: ') + nice(p.next) : '';
  return `<li><button class="cell" data-person="${p.id}">${face(initial(p.name))}<span class="mid"><b>${esc(p.name)}</b><small class="${!p.off && p.next && p.next < today() ? 'late' : ''}">${when || esc(p.where)}</small></span><span class="pill s${p.off ? 0 : k}">${p.off ? 'Not now' : AT[k]}</span></button></li>`;
}
function drawToday(v) {
  const l = current(v), d = due(v), p = proof(v, l.stage.id), g = settings().goal, week = count(v.id, 1, plus(-6)), done = STAGES.filter(s => proof(v, s.id).ok).length;
  const first = d[0], sent = first?.at?.[1], review = ideas().filter(x => !x.active && x.review && x.review <= today());
  $('view').innerHTML = `<article class="hero">${first ? `<span class="tag">${ic('clock')}Do this first</span><h1>${sent ? 'Follow up with' : 'Message'} ${esc(first.name)}</h1><p>${first.said ? `They said: “${esc(first.said.slice(0, 140))}${first.said.length > 140 ? '…' : ''}”` : 'The words are ready. Copy, send, done.'}</p><div class="row"><button class="btn win" data-person="${first.id}">Open the message</button><button class="btn ghost" data-later="${first.id}">Tomorrow</button></div>`
    : `<span class="tag">${ic(l.stage.id === 'build' ? 'build' : STAGE_ICON[l.stage.id])}${l.stage.name}</span><h1>${l.t}</h1><p>${l.d[0]}</p><div class="row"><button class="btn win" data-open="${l.id}">${ic('play')}${step(v.id, l.id).out ? 'Keep going' : 'Start'}</button><span>${l.m} minutes</span></div>`}</article>
  <div class="quick">${[['addperson', 'people', 'Add person'], ['addmoney', 'money', 'Add money'], ['park', 'ideas', 'Park idea'], ['askq', 'chat', 'Ask us']].map(([a, i, n]) => `<button data-act="${a}"><span>${ic(i)}</span>${n}</button>`).join('')}</div>
  ${first ? `<ul class="cells"><li><button class="cell" data-open="${l.id}">${face(ic('play'), 'in')}<span class="mid"><b>${l.t}</b><small>Your next step, ${l.m} minutes</small></span>${ic('right')}</button></li></ul>` : ''}
  <div class="pair"><section class="card ringrow">${ring(week, g, 'var(--violet)', `${week} of ${g} people contacted this week`)}<div><h2>People this week</h2><p class="soft small">${week >= g ? 'Goal reached. Nice work.' : `${many(g - week, 'more person', 'more people')} to reach your goal`}</p></div></section>
  <section class="card ringrow">${ring(done, 7, 'var(--tedge)', `${done} of 7 stages proved`)}<div><h2>Stages proved</h2><p class="soft small">Now: ${p.have} of ${p.need} ${p.what}</p></div></section></div>
  ${d.length > 1 ? `<h2 class="gap">Also waiting</h2><ul class="cells">${d.slice(1, 5).map(personCell).join('')}</ul>${d.length > 5 ? '<button class="quiet" data-go="people">See everyone</button>' : ''}` : ''}
  ${review.length ? `<ul class="cells"><li><button class="cell" data-go="ideas">${face(ic('ideas'))}<span class="mid"><b>${many(review.length, 'parked idea')} to review</b><small>Keep it parked or let it go</small></span>${ic('right')}</button></li></ul>` : ''}`;
}

// ---------- path and steps ----------
const STAGE_ICON = { find: 'search', yes: 'yes', build: 'build', official: 'official', partner: 'people', customers: 'customers', run: 'run' };
function drawPath(v) {
  const now = current(v), xs = [0, 46, 70, 46, 0, -46, -70, -46];
  $('view').innerHTML = `<h1>Your path</h1><p class="lead">Finish steps to learn. A stage turns green only when something real happens.</p>${stages(v).map(s => {
    const p = proof(v, s.id), here = s.id === now.stage.id, n = s.lessons.filter(l => step(v.id, l.id).done).length;
    return `<details class="stage ${p.ok ? 'ok' : ''} ${here ? 'here' : ''}" data-stagebox="${s.id}"${(openStage ? openStage === s.id : here) ? ' open' : ''}><summary><span class="badge">${ic(p.ok ? 'check' : STAGE_ICON[s.id])}</span><span class="mid">${s.name}<small>${n} of ${s.lessons.length} steps${p.ok ? ', proved' : ''}</small></span>${ic('down')}</summary>
    <ol class="walk">${s.lessons.map((l, i) => { const d = step(v.id, l.id).done, c = l.id === now.id; return `<li class="${c ? 'now' : d ? 'done' : ''}" style="--x:${xs[i % 8]}"><button data-open="${l.id}"><i>${ic(c ? 'play' : d ? 'check' : 'star')}</i>${l.t}${d ? '<span class="sr"> (done)</span>' : ''}</button></li>`; }).join('')}</ol>
    <div class="proof"><div style="flex:1"><b>${p.ok ? 'Proved' : 'To prove it'}: ${p.have} of ${p.need} ${p.what}</b><div class="meter"><i style="width:${p.have / p.need * 100}%"></i></div></div>${!p.ok && p.page !== 'path' ? `<button class="btn" data-go="${p.page}">${PAGES[p.page]}</button>` : ''}</div></details>`;
  }).join('')}`;
}
function openStep(id) {
  const v = idea();
  if (!v) { starting = null; return go('today'); }
  if (!lessons(v).some(l => l.id === id)) { // belongs to another business type: show it without switching
    const l = everyLesson().find(x => x.id === id), x = EXTRAS[id] || {};
    return dialog(l.t, `<p class="why">${l.w}</p><p class="eg"><b>Example</b>${l.e}</p><ol>${l.d.map(d => `<li>${d}</li>`).join('')}</ol>${x.stuck ? `<p><b>Stuck?</b> ${x.stuck}</p>` : ''}`);
  }
  if (page() !== 'step') from = page();
  screen = 0; Store.put('v:' + v.id, { cur: id }); shown = ''; go('step');
}
function drawStep(v) {
  const l = current(v), x = EXTRAS[l.id] || {}, s = step(v.id, l.id), link = LINKS[l.id], ticks = s.ticks || [];
  const body = [
    () => `<h1>${l.t}</h1><p class="why">${l.w}</p><div class="eg"><b>Example</b>${l.e}</div>${l.s ? `<div class="src" style="margin-top:14px">${l.s.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div>` : ''}`,
    () => `<h1>Do this now</h1><ul class="checks">${l.d.map((d, i) => `<li><label><input type="checkbox" data-tick="${i}"${ticks[i] ? ' checked' : ''}>${d}</label></li>`).join('')}</ul>${link ? `<button class="btn" style="width:100%" data-go="${link[0]}">${ic(link[0])}${link[1]}</button>` : ''}
      ${x.say ? `<details><summary>Words you can use${ic('down')}</summary><div><pre>${esc(x.say)}</pre><button class="btn" data-copy="step">${ic('copy')}Copy</button></div></details>` : ''}${x.stuck ? `<details><summary>I’m stuck${ic('down')}</summary><div><p>${x.stuck}</p></div></details>` : ''}`,
    () => `<h1>${l.o}</h1><p class="lead">Rough is fine. You can change it later.</p><label class="sr" for="out">Your answer</label>${talk('out', s.out)}<p class="small soft" id="saved" role="status" style="margin-top:8px">${Store.saving ? 'Saves by itself' : 'This browser isn’t saving. Copy your answer before you leave.'}</p>`
  ][screen]();
  $('view').innerHTML = `<div class="focus"><div class="head">${back('leave', 'Close this step', 'x')}${segs(screen + 1, 3)}<button class="round" data-act="feedback" aria-label="Something confusing? Tell us">${ic('chat')}</button></div>${body}
  <div class="foot">${screen < 2 ? `<button class="btn go big" data-act="nextscreen">${screen ? 'Write my answer' : 'Got it, what do I do?'}</button>` : `<button class="btn win big" data-act="done">${ic('check')}Finish this step</button>`}${screen ? '<button class="quiet" data-act="prevscreen">Back</button>' : '<button class="quiet" data-act="skip">Skip this step</button>'}</div></div>`;
  if ($('out')) $('out').oninput = e => { Store.put(`s:${v.id}:${l.id}`, { out: e.target.value }); $('saved').textContent = Store.saving ? 'Saved' : 'Not saved in this browser. Copy it before you leave.'; };
}
function moveStep(mark) {
  Voice.stop();
  const v = idea(), a = lessons(v), l = current(v), i = a.findIndex(x => x.id === l.id), before = proof(v, l.stage.id).ok;
  if (mark) Store.put(`s:${v.id}:${l.id}`, { done: 1 });
  const won = !before && proof(v, l.stage.id).ok; screen = 0; openStage = '';
  const next = a[i + 1]; if (next) Store.put('v:' + v.id, { cur: next.id });
  go(mark ? 'path' : next ? 'step' : 'path');
  if (mark) { toast(won ? `Proved: ${l.stage.name}` : 'Step done', true); setTimeout(() => document.querySelector('.walk .now')?.scrollIntoView({ block: 'center' }), 60); }
}

// ---------- people ----------
const FILTERS = { open: ['Open', p => !p.off && reached(p) < 5], due: ['Due now', p => !p.off && p.next && p.next <= today()], paid: ['Paid', p => reached(p) === 5], off: ['Not now', p => p.off], all: ['Everyone', () => true] };
function funnel(v) {
  const c = [1, 2, 3, 4, 5].map(k => count(v.id, k)); if (!c[0]) return '';
  let drop = 0; for (let i = 1; i < 5; i++) if (c[i - 1] - c[i] > 0 && (!drop || c[i] / c[i - 1] < c[drop] / c[drop - 1])) drop = i;
  const tip = ['', 'Few people reply. Make the first line about them, and ask one easy question.', 'Replies aren’t turning into talks. Offer two exact times.', 'You’re talking but not asking. Say the price to the next person.', 'People hear the price and stop. Ask each one what would have made it a yes.'][drop];
  return `<section class="card gap"><h2>Where people stop</h2><div class="funnel">${c.map((n, i) => `<div class="${drop && i === drop ? 'drop' : ''}"><span>${['Contacted', 'Replied', 'Talked', 'Asked', 'Paid'][i]}</span><i style="width:${n / c[0] * 100}%"></i><b>${n}</b></div>`).join('')}</div><p>${tip}${c[0] < 30 ? ' It’s early, so wait for 30 contacts before you judge the idea.' : ''}</p></section>`;
}
function drawPeople(v) {
  const all = people(v.id), list = all.filter(FILTERS[filter][1]).sort((a, b) => (a.next || '9').localeCompare(b.next || '9') || reached(b) - reached(a));
  $('view').innerHTML = `<div class="row between"><h1>People</h1><button class="btn go" data-act="addperson">${ic('plus')}Add</button></div>${all.length ? `<div class="chips scroll" role="group" aria-label="Show" style="margin-top:16px">${Object.entries(FILTERS).map(([k, [n, f]]) => `<button data-filter="${k}" aria-pressed="${k === filter}">${n} ${all.filter(f).length}</button>`).join('')}</div>${list.length ? `<ul class="cells">${list.map(personCell).join('')}</ul>` : '<p class="lead" style="margin-top:18px">Nobody here right now.</p>'}${funnel(v)}`
    : `<div style="margin-top:18px">${none('people', 'Who could you help?', 'Start with ten people you could message this week. A first name is enough.', '<button class="btn go" data-act="addperson">Add the first one</button>')}</div>`}`;
}
function addPerson() {
  const v = idea();
  dialog('Add a person', `<form id="addp"><label class="f" for="pn">Name</label><input id="pn" required maxlength="80" autocomplete="off"><label class="f" for="pw">Business, or how you know them</label><input id="pw" maxlength="120" autocomplete="off"><button class="btn go big" style="margin-top:18px">Add</button><p class="small soft" id="added" role="status" style="margin-top:12px;text-align:center"></p></form>`);
  $('pn').focus(); let n = 0;
  $('addp').onsubmit = e => { e.preventDefault(); const name = $('pn').value.trim(); if (!name) return; Store.put('p:' + newId(), { v: v.id, name, where: $('pw').value.trim(), at: {}, said: '', next: today() }); filter = 'open'; $('pn').value = $('pw').value = ''; $('pn').focus(); $('added').textContent = `${name} added${++n > 1 ? `, ${n} so far` : ''}. Add another, or close this.`; };
}
// Picks the message that fits where this person is.
function message(v, p) {
  const k = reached(p), found = proof(v, 'find').ok;
  const [id, why] = k === 0 ? (found ? ['outreach', 'First message'] : ['talk-five', 'Ask to talk']) : k === 1 ? ['follow-up', 'Follow up'] : k === 2 ? ['svc-discovery', 'Questions for the talk'] : k === 3 ? ['ask', 'Ask for the sale'] : k === 4 ? ['follow-up', 'Check in after the price'] : ['referrals', 'Ask for an introduction'];
  let t = EXTRAS[id].say; if (id !== 'referrals') t = t.replaceAll('[name]', p.name.split(' ')[0]);
  return [why, t];
}
function openPerson(id) {
  const v = idea(), p = Store.get('p:' + id); if (!p) return;
  const k = reached(p), [why, text] = message(v, p);
  dialog(esc(p.name), `<p class="soft">${esc(p.where)}</p><div class="chips" style="margin-top:14px" role="group" aria-label="Where are they?">${AT.map((n, i) => `<button data-stage="${i}" aria-pressed="${!p.off && i === k}">${n}</button>`).join('')}<button data-stage="off" aria-pressed="${!!p.off}">Not now</button></div>
  ${k === 5 && !p.paid ? `<form id="paid" class="card" style="margin-top:16px"><label for="amt"><b>How much did they pay? ($)</b></label><div class="row" style="margin-top:8px"><input id="amt" inputmode="decimal" autocomplete="off" style="flex:1 1 130px;width:auto"><button class="btn win">Record it</button></div></form>` : ''}
  <h3 style="margin:22px 0 8px">${why}</h3><pre id="msg">${esc(text)}</pre><div class="row"><button class="btn go" data-copy="msg">${ic('copy')}Copy</button>${k === 0 ? '<button class="btn" data-stage="1">I sent it</button>' : k < 5 ? '<button class="btn" data-act="followed">I followed up</button>' : ''}</div>
  <label class="f" for="said">What they said, in their words</label>${talk('said', p.said)}
  <label class="f" for="next">Remind me</label><div class="chips">${[['Tomorrow', 1], ['3 days', 3], ['Next week', 7]].map(([n, d]) => `<button data-next="${d}" aria-pressed="${p.next === plus(d)}">${n}</button>`).join('')}</div><input type="date" id="next" value="${esc(p.next)}" style="margin-top:8px">
  <button class="quiet warn" data-delp="${id}" style="margin-top:16px">${ic('trash')}Delete this person</button>`);
  $('dlg').dataset.person = id;
  $('said').oninput = e => Store.put('p:' + id, { said: e.target.value });
  $('next').onchange = e => { Store.put('p:' + id, { next: e.target.value }); toast(e.target.value ? 'Reminder set' : 'Reminder removed'); };
  if ($('paid')) $('paid').onsubmit = e => {
    e.preventDefault(); const amount = num($('amt').value); if (amount <= 0) return toast('Enter an amount above zero');
    Store.put('m:' + newId(), { v: p.v, way: 'in', amount, what: 'Payment from ' + p.name, date: today() }); Store.put('p:' + id, { paid: 1 }); openPerson(id); toast('Added to Money', true);
  };
}

// ---------- money ----------
function sums(v) {
  const m = money(v), add = f => m.filter(f).reduce((n, x) => n + x.amount, 0), month = today().slice(0, 7);
  const monthsOf = x => { const [y, mo] = x.date.split('-').map(Number), [ty, tm] = today().split('-').map(Number); return Math.max(1, (ty - y) * 12 + tm - mo + 1); };
  return { in: add(x => x.way === 'in'), out: m.filter(x => x.way === 'out').reduce((n, x) => n + x.amount * (x.monthly ? monthsOf(x) : 1), 0), monthly: add(x => x.way === 'out' && x.monthly), thisMonth: add(x => x.way === 'in' && x.date.startsWith(month)) };
}
function drawMoney(v) {
  const s = sums(v.id), set = settings(), profit = s.in - s.out, list = money(v.id).sort((a, b) => (a.date < b.date ? 1 : -1)), c = [1, 2, 3, 5].map(k => count(v.id, k));
  $('view').innerHTML = `<div class="row between"><h1>Money</h1><button class="btn go" data-act="addmoney">${ic('plus')}Add</button></div><div class="chips" style="margin:16px 0"><button data-tab="log" aria-pressed="${tab === 'log'}">In and out</button><button data-tab="calc" aria-pressed="${tab === 'calc'}">Calculators</button></div>
  ${tab === 'log' ? `<section class="balance"><span>Profit so far</span><strong>${usd(profit)}</strong><dl><div><dt>Came in</dt><dd>${usd(s.in)}</dd></div><div><dt>Went out</dt><dd>${usd(s.out)}</dd></div><div><dt>Save for tax</dt><dd>${usd(Math.max(0, Math.round(profit * set.tax) / 100))}</dd></div></dl></section>
  ${list.length ? `<ul class="cells">${list.map(m => `<li><div class="cell">${face(ic(m.monthly ? 'repeat' : m.way === 'in' ? 'down_' : 'up_'), m.way === 'in' ? 'in' : '')}<span class="mid"><b>${esc(m.what)}</b><small>${m.monthly ? 'Every month since ' : ''}${nice(m.date)}</small></span><span class="amt">${m.way === 'in' ? '+' : '−'}${usd(m.amount)}</span><button class="round" data-delm="${m.id}" aria-label="Delete ${esc(m.what)}" style="border:0;background:none;color:var(--soft)">${ic('trash')}</button></div></li>`).join('')}</ul>
  <div class="card" style="margin-top:14px"><label class="row between" for="tax"><span>Tax to set aside <small class="soft">(a rule of thumb, not your real rate)</small></span><span class="row"><input id="tax" inputmode="decimal" value="${esc(set.tax)}" style="width:72px;text-align:center">%</span></label></div><button class="quiet" data-act="csv">Download as a spreadsheet</button>` : `<div style="margin-top:14px">${none('money', 'Nothing recorded yet', 'Add your first cost or sale. Even a $12 web address counts.', '<button class="btn go" data-act="addmoney">Add it</button>')}</div>`}`
    : `<p class="lead">These start with example numbers. Put yours in.</p><div class="calcs">${CALCS.map(([id, t, f]) => `<section class="card"><h2>${t}</h2>${f.map(([k, n, d]) => `<label for="${id}-${k}">${n}<input id="${id}-${k}" data-calc="${id}" data-key="${k}" type="number" inputmode="decimal" min="0" value="${esc(Store.get(`c:${v.id}:${id}`)?.[k] ?? d)}"></label>`).join('')}<output id="${id}-out"></output><small class="soft" id="${id}-note"></small>${id === 'reach' && c[0] >= 30 && c[3] ? '<br><button class="quiet" data-act="real">Use my real rates</button>' : id === 'even' && s.monthly ? '<br><button class="quiet" data-act="fixed">Use my monthly costs</button>' : ''}</section>`).join('')}</div>`}`;
  if (tab === 'calc') CALCS.forEach(x => runCalc(x[0]));
  if ($('tax')) $('tax').onchange = e => { Store.put('set', { tax: Math.min(60, Math.max(0, num(e.target.value))) }); render(); };
}
function addMoney() {
  let way = 'in'; const v = idea();
  dialog('Add money', `<form id="addm"><div class="chips" id="mw" role="group" aria-label="Type" style="margin-top:12px">${[['in', 'Came in'], ['out', 'Went out'], ['monthly', 'Every month']].map(([k, n]) => `<button type="button" data-way="${k}" aria-pressed="${k === 'in'}">${n}</button>`).join('')}</div><label class="f" for="ma">Amount ($)</label><input id="ma" required inputmode="decimal" autocomplete="off" style="font-size:26px;font-weight:700"><label class="f" for="mt">What was it?</label><input id="mt" required maxlength="120" autocomplete="off"><button class="btn go big" style="margin-top:18px">Add</button></form>`);
  $('mw').onclick = e => { const b = e.target.closest('[data-way]'); if (!b) return; way = b.dataset.way; for (const x of $('mw').children) x.setAttribute('aria-pressed', x === b); };
  $('addm').onsubmit = e => { e.preventDefault(); const amount = num($('ma').value); if (amount <= 0) return toast('Enter an amount above zero'); Store.put('m:' + newId(), { v: v.id, way: way === 'in' ? 'in' : 'out', monthly: way === 'monthly' ? 1 : 0, amount, what: $('mt').value.trim(), date: today() }); tab = 'log'; $('dlg').close(); toast('Added', way === 'in'); };
}
function runCalc(id) {
  const c = CALCS.find(x => x[0] === id), v = {};
  c[2].forEach(([k]) => { v[k] = Math.max(0, +$(`${id}-${k}`).value || 0); });
  const [a, n] = c[3](v); $(`${id}-out`).textContent = a; $(`${id}-note`).textContent = n;
}

// ---------- launch ladder ----------
function drawLaunch(v) {
  const l = Store.get('l:' + v.id) || {}, now = LADDER.findIndex(r => !l[r[0]]), n = LADDER.filter(r => l[r[0]]).length;
  $('view').innerHTML = `<h1>Demo to paid product</h1><section class="card ringrow" style="margin:16px 0">${ring(n, 7, 'var(--tedge)', `${n} of 7 done`)}<div><h2>${now < 0 ? 'It’s a real product' : `Next: ${LADDER[now][1]}`}</h2><p class="soft small">${now < 0 ? 'All seven are true. Go find the next customer.' : 'Tick only what’s true today, one at a time.'}</p></div></section>
  ${LADDER.map(([id, t, what, tools, check, ask], i) => `<div class="rung ${i === now ? 'now' : ''}"><input type="checkbox" id="r-${id}" data-rung="${id}"${l[id] ? ' checked' : ''} aria-label="${t}"><details${i === now ? ' open' : ''}><summary>${t}${ic('down')}</summary><div><p>${what}</p><p style="margin-top:10px"><b>Usually done with:</b> ${tools}.</p><p style="margin:10px 0 14px"><b>How to check:</b> ${check}</p><pre>${esc(ask)}</pre><button class="btn" data-copy="rung-${i}">${ic('copy')}Copy for my AI helper</button></div></details></div>`).join('')}`;
}

// ---------- ideas ----------
const ASKS = ['I can reach these people this week', 'They already spend money or hours on it', 'I could do a first version by hand'];
const points = v => (v.score || []).reduce((n, x) => n + (x || 0), 0);
let openIdea = '';
function drawIdeas() {
  const list = ideas().sort((a, b) => (b.active || 0) - (a.active || 0) || points(b) - points(a));
  $('view').innerHTML = `<div class="row between"><h1>Ideas</h1><button class="btn go" data-act="park">${ic('plus')}Park</button></div><p class="lead">One is active. The rest are parked, so they’re safe and quiet.</p>${list.map(v => `<details data-ideabox="${v.id}"${openIdea === v.id ? ' open' : ''}><summary>${face(ic(v.type || 'ideas'), v.active ? 'in' : '')}<span style="flex:1">${esc(v.name)}<br><small class="soft" style="font-weight:500">${v.active ? 'Working on this' : v.review ? 'Review ' + nice(v.review) : 'Parked'}</small></span><span class="pill">${points(v)}/6</span>${ic('down')}</summary><div>${v.note ? `<p class="soft">${esc(v.note)}</p>` : ''}${ASKS.map((q, i) => `<p style="margin:12px 0 7px">${q}</p><div class="chips" role="group" aria-label="${q}">${['No', 'Maybe', 'Yes'].map((n, s) => `<button data-score="${v.id},${i},${s}" aria-pressed="${v.score?.[i] === s}">${n}</button>`).join('')}</div>`).join('')}
  <div class="row" style="margin-top:18px">${v.active ? '' : `<button class="btn go" data-work="${v.id}">Work on this</button><button class="btn" data-keep="${v.id}">Park 2 more weeks</button>`}<button class="quiet" data-rename="${v.id}">Edit</button>${v.active ? '' : `<button class="quiet warn" data-delv="${v.id}">Delete</button>`}</div></div></details>`).join('')}`;
}
function park() {
  dialog('Park an idea', `<p class="soft">Get it out of your head. It waits until Sunday.</p><form id="pf"><label class="f" for="pname">The idea</label><input id="pname" required maxlength="80" autocomplete="off"><label class="f" for="pnote">Anything to remember (optional)</label>${talk('pnote', '')}<button class="btn go big" style="margin-top:16px">Park it</button></form>`);
  $('pname').focus();
  $('pf').onsubmit = e => { e.preventDefault(); const name = $('pname').value.trim(); if (!name) return; Store.put('v:' + newId(), { name, note: $('pnote').value.trim(), type: '', active: 0, review: sunday() }); $('dlg').close(); toast('Parked until Sunday'); };
}
function editIdea(id) {
  const v = Store.get('v:' + id);
  dialog('Edit idea', `<form id="ef"><label class="f" for="ename">Name</label><input id="ename" required maxlength="80" value="${esc(v.name)}"><label class="f" for="enote">Note</label>${talk('enote', v.note)}${v.type ? `<label class="f" for="etype">Kind of business</label><select id="etype">${TYPES.map(t => `<option value="${t.id}"${t.id === v.type ? ' selected' : ''}>${t.name}</option>`).join('')}</select><p class="small soft" style="margin-top:6px">Your answers stay if you change this.</p>` : ''}<button class="btn go big" style="margin-top:16px">Save changes</button></form>`);
  $('ef').onsubmit = e => { e.preventDefault(); Store.put('v:' + id, { name: $('ename').value.trim() || v.name, note: $('enote').value.trim(), ...($('etype') && { type: $('etype').value }) }); $('dlg').close(); toast('Saved'); };
}

// ---------- team, answers, plan ----------
const rolePrompt = v => { const w = id => (step(v.id, id).out || '').trim(); return `My business: ${w('stronger-offer') || w('offer') || v.name}\nMy customer: ${w('one-customer') || '[who it’s for]'}\n\n${ROLES[role][5]}\n\nAt the end, list anything you’re unsure about.`; };
function drawTeam(v) {
  const r = ROLES[role], li = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
  $('view').innerHTML = `<h1>Your AI team</h1><p class="lead">Pick the job you’ve been ignoring, then paste its instructions into any AI. Nothing runs by itself.</p><div class="chips">${ROLES.map((x, i) => `<button data-role="${i}" aria-pressed="${i === role}">${x[0]}</button>`).join('')}</div>
  <section class="card" style="margin-top:16px"><h2>${r[0]}</h2><p style="margin:6px 0 14px">${r[1]}</p><pre>${esc(rolePrompt(v))}</pre><button class="btn go" data-copy="role">${ic('copy')}Copy the instructions</button></section><div class="two"><div class="card"><h3>The job</h3>${li(r[2])}</div><div class="card"><h3>AI can help with</h3>${li(r[3])}</div><div class="card"><h3>Keep this yours</h3>${li(r[4])}</div></div>`;
}
function answerList() {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean), hit = ANSWERS.filter(a => words.every(w => a.slice(0, 3).join(' ').toLowerCase().includes(w)));
  $('alist').innerHTML = [...new Set(hit.map(a => a[0]))].map(g => `<h2 class="gap">${g}</h2>${hit.filter(a => a[0] === g).map(a => `<details${words.length ? ' open' : ''}><summary>${a[1]}${ic('down')}</summary><div><p>${a[2]}</p>${idea() ? `<button class="quiet" data-open="${a[3]}">Open the full step</button>` : ''}</div></details>`).join('')}`).join('') || `<div style="margin-top:18px">${none('search', 'No answer for that yet', 'Send us the question and we’ll add it.', '<button class="btn go" data-act="askq">Ask the question</button>')}</div>`;
}
function drawAnswers() {
  $('view').innerHTML = `${idea() ? '' : `<div class="head row" style="margin-bottom:16px"><button class="round" data-go="today" aria-label="Back">${ic('left')}</button></div>`}<h1>Answers</h1><p class="lead">Short answers to the questions that keep coming back.</p><input id="q" type="search" value="${esc(query)}" placeholder="Search: LLC, equity, hosting" aria-label="Search answers" autocomplete="off"><div id="alist"></div>
  <h2 class="gap">The best free teachers</h2><p class="soft small">Our lessons are in our own words, and these people shaped them.</p><ul class="cells">${LIBRARY.map(([g, t, by, u, n]) => `<li><div class="cell"><span class="mid"><a href="${u}" target="_blank" rel="noopener"><b>${t}</b></a><small>${by}</small>${n}</span></div></li>`).join('')}</ul>`;
  $('q').oninput = e => { query = e.target.value; answerList(); }; answerList();
}
const written = v => { const a = lessons(v); return [...a, ...everyLesson().filter(l => !a.some(x => x.id === l.id))].filter(l => (step(v.id, l.id).out || '').trim()); };
function planText(v) {
  const s = sums(v.id), c = k => count(v.id, k);
  return `# ${v.name}\n\n${TYPE_LINE(v.type).name}. ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}\n\n## Real numbers\nContacted ${c(1)}, replied ${c(2)}, talked ${c(3)}, asked ${c(4)}, paid ${c(5)}.\nCame in ${usd(s.in)}, went out ${usd(s.out)}.\n\n## Proved so far\n${stages(v).map(x => { const p = proof(v, x.id); return `- ${x.name}: ${p.ok ? 'yes' : 'not yet'} (${p.have} of ${p.need} ${p.what})`; }).join('\n')}\n\n## Plan\n\n${written(v).map(l => `### ${l.t}\n${step(v.id, l.id).out.trim()}`).join('\n\n')}\n`;
}
function drawPlan(v) {
  const w = written(v);
  $('view').innerHTML = `<h1>${esc(v.name)}</h1><p class="lead">Your plan, built from what you wrote and what really happened.</p><div class="row noprint"><button class="btn go" data-copy="plan">${ic('copy')}Copy for an AI or mentor</button><button class="btn" data-act="planfile">Download</button><button class="btn" data-act="print">Print</button></div>
  <ul class="cells">${stages(v).map(s => { const p = proof(v, s.id); return `<li><div class="cell">${face(ic(p.ok ? 'check' : STAGE_ICON[s.id]), p.ok ? 'in' : '')}<span class="mid"><b>${s.name}</b><small>${p.have} of ${p.need} ${p.what}</small></span><span class="pill ${p.ok ? 's5' : ''}">${p.ok ? 'Proved' : 'Not yet'}</span></div></li>`; }).join('')}</ul>
  <h2 class="gap" style="margin-bottom:12px">What you wrote</h2>${w.map(l => `<div class="card entry"><h3>${l.t}</h3><p>${esc(step(v.id, l.id).out)}</p>${lessons(v).some(x => x.id === l.id) ? `<button class="quiet noprint" data-open="${l.id}">Edit</button>` : ''}</div>`).join('') || none('plan', 'Nothing yet', 'Each step you answer shows up here.')}`;
}

// ---------- backup, sync, more ----------
function drawSave(v) {
  const c = Sync.code;
  $('view').innerHTML = `${v ? '' : `<div class="row" style="margin-bottom:16px"><button class="round" data-go="today" aria-label="Back">${ic('left')}</button></div>`}<h1>Backup</h1><p class="lead">${Sync.on ? 'Everything saves on this device. Turn on sync to use it on your phone and computers.' : 'Everything saves on this device only, and nobody else can see it. Download a backup to keep it safe or move it.'}</p>
  ${Sync.on ? `<section class="card"><h2>Sync between devices</h2>${c ? `<p style="margin-top:10px">On your other device, open this page and enter this code:</p><p class="code">${c}</p><p class="soft small">Treat it like a password. Anyone with it can read your plan, and nobody can recover it for you, so save it somewhere safe.</p><p role="status" style="margin:10px 0"><b>${esc(Sync.state)}</b></p><div class="row"><button class="btn go" data-copy="code">Copy the code</button><button class="btn" data-act="syncnow">Sync now</button><button class="quiet" data-act="syncstop">Stop on this device</button><button class="quiet warn" data-act="syncwipe">Delete the online copy</button></div>`
    : `<p style="margin:10px 0 14px">No email or password. You get a code, and your plan is scrambled before it leaves this device.</p><button class="btn go" data-act="syncnew">Turn on sync</button><form id="join" style="margin-top:20px"><label class="f" for="jc">Already have a code?</label><div class="row"><input id="jc" autocomplete="off" autocapitalize="characters" spellcheck="false" style="flex:1 1 220px;width:auto"><button class="btn">Connect this device</button></div><p id="jmsg" role="alert" style="margin-top:8px"></p></form>`}</section>` : ''}
  <section class="card" style="margin-top:14px"><h2>Backup file</h2><p class="soft small" style="margin:6px 0 14px">Adding a backup combines it with what’s here. The newest version of each thing is kept.</p><div class="row"><button class="btn" data-act="backup">Download a backup</button><label class="btn" style="cursor:pointer">Add a backup<input type="file" id="file" accept=".json,application/json" class="sr"></label></div></section>
  <section class="card" style="margin-top:14px"><label class="row between" for="goal"><b>People to contact each week</b><input id="goal" inputmode="numeric" value="${settings().goal}" style="width:84px;text-align:center"></label></section>
  <button class="quiet warn" data-act="erase" style="margin-top:18px">Erase everything on this device</button>`;
  $('goal').onchange = e => { Store.put('set', { goal: Math.min(500, Math.max(1, Math.round(num(e.target.value)) || 10)) }); render(); };
  $('file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const o = JSON.parse(await f.text()); if (o.app !== 'first-yes') throw 0; Store.absorb(o.data); starting = null; if (idea()) go('today'); render(); toast('Backup added'); } catch { toast('That isn’t a First Yes backup file'); }
  };
  if ($('join')) $('join').onsubmit = async e => { e.preventDefault(); $('jmsg').textContent = 'Checking…'; const err = await Sync.join($('jc').value); if (err) { if ($('jmsg')) $('jmsg').textContent = err; } else { starting = null; toast('Connected'); go('today'); } };
}
function drawMore(v) {
  const D = { launch: 'From demo to paid product', ideas: 'One active, the rest parked', team: 'Instructions for each company job', answers: 'Look up a word or question', plan: 'Everything you’ve written', save: 'Keep it safe or move it' };
  $('view').innerHTML = `<h1>More</h1><ul class="cells">${Object.keys(D).filter(k => k !== 'launch' || v.type === 'saas').map(k => `<li><button class="cell" data-go="${k}">${face(ic(k))}<span class="mid"><b>${PAGES[k]}</b><small>${D[k]}</small></span>${ic('right')}</button></li>`).join('')}</ul>
  <ul class="cells"><li><button class="cell" data-act="feedback">${face(ic('chat'), 'in')}<span class="mid"><b>Give feedback</b><small>What’s confusing or missing?</small></span>${ic('right')}</button></li><li><button class="cell" data-go="ask">${face(ic('mic'), 'in')}<span class="mid"><b>Tell us what you’re stuck on</b><small>Two minutes, talk or type</small></span>${ic('right')}</button></li><li><button class="cell" data-act="share">${face(ic('share'), 'in')}<span class="mid"><b>Share with a founder</b><small>Copies the link</small></span>${ic('right')}</button></li></ul>`;
}

// ---------- questionnaire and feedback ----------
const TOPICS = [['people', 'Finding customers'], ['customers', 'Marketing'], ['yes', 'Selling and pricing'], ['saas', 'Software and tools'], ['money', 'Money and taxes'], ['official', 'LLC and legal'], ['partner', 'Partners and team'], ['run', 'Focus and what’s next'], ['ideas', 'Choosing an idea'], ['more', 'Something else']];
const WHERE = [['ideas', 'I have an idea'], ['build', 'I’m building it'], ['yes', 'I have my first customers'], ['money', 'I have steady income'], ['chat', 'I teach or help founders']];
const PRIVATE = 'This goes to Misael, who’s building First Yes. Leave out private or customer details. He may use the themes, never your name.';
const SPEECH = 'If you speak, your browser turns it into text, sometimes using Google or Apple. We only get the text.';
const QUESTIONS = [
  s => `<h1>What’s hard about starting a business?</h1><p class="why">Your answers decide what gets built next. It takes about two minutes, with no account.</p><div class="eg">${PRIVATE}${Voice.can ? ` ${SPEECH}` : ''}</div>`,
  s => `<h1>Where are you right now?</h1><div class="opts" style="grid-template-columns:1fr">${WHERE.map(([i, n]) => `<button data-where="${n}" aria-pressed="${s.where === n}">${face(ic(i))}<b>${n}</b></button>`).join('')}</div>`,
  s => `<h1>What do you struggle with most?</h1><p class="lead">Pick as many as you like.</p><div class="opts">${TOPICS.map(([i, n]) => `<button data-topic="${n}" aria-pressed="${s.topics.includes(n)}">${face(ic(i === 'partner' ? 'people' : i))}<b>${n}</b></button>`).join('')}</div>`,
  s => `<h1>Tell me about the last time you got stuck${s.topics.length === 1 && s.topics[0] !== 'Something else' ? ' on that' : ''}</h1><p class="lead">What were you trying to do, and where did it stop?</p><label class="sr" for="sv">Your answer</label>${talk('sv', s.stuck, '', 3000)}`,
  s => `<h1>What did you try?</h1><p class="lead">Did you pay for anything, or spend a lot of hours on it? What helped?</p><label class="sr" for="sv">Your answer</label>${talk('sv', s.tried, '', 3000)}`,
  s => `<h1>What do you wish you’d known sooner?</h1><p class="lead">Any advice counts too.</p><label class="sr" for="sv">Your answer</label>${talk('sv', s.wish, '', 3000)}`,
  s => `<h1>Can I follow up?</h1><p class="lead">Optional. Leave this empty to stay anonymous.</p><label class="f" for="sc">Your name and email or phone</label><input id="sc" maxlength="80" autocomplete="off" value="${esc(s.contact)}"><div class="opts" style="grid-template-columns:1fr">${['You can ask me two more questions', 'Tell me when First Yes is for sale', 'I’d join a free group doing this together'].map(n => `<button data-ok="${n}" aria-pressed="${s.ok.includes(n)}"><b>${n}</b></button>`).join('')}</div>`
];
const FIELDS = { 3: 'stuck', 4: 'tried', 5: 'wish' };
function drawAsk() {
  const s = (survey ||= (() => { let o; try { o = JSON.parse(sessionStorage.getItem('fy.survey')); } catch {} return { at: 0, where: '', topics: [], stuck: '', tried: '', wish: '', contact: '', ok: [], ...o }; })()), last = QUESTIONS.length - 1;
  if (s.sent) { $('view').innerHTML = `<div class="focus"><div class="card none" style="margin-top:12vh">${face(ic('check'), 'in')}<h1>Thank you</h1><p>Your answers were sent. They help decide what gets built next.</p></div><div class="foot"><button class="btn go big" data-act="asked">${idea() ? 'Back to my path' : 'See the app'}</button><button class="quiet" data-act="share">Share this with another founder</button></div></div>`; return; }
  const hold = () => { try { sessionStorage.setItem('fy.survey', JSON.stringify(s)); } catch {} };
  $('view').innerHTML = `<div class="focus"><div class="head">${back(s.at ? 'askback' : 'askquit', s.at ? 'Back' : 'Close', s.at ? 'left' : 'x')}${segs(s.at, last)}</div>${QUESTIONS[s.at](s)}<div class="foot"><button class="btn ${s.at === last ? 'win' : 'go'} big" data-act="asknext">${s.at === last ? `${ic('send')}Send my answers` : s.at ? 'Next' : 'Start'}</button></div></div>`;
  if ($('sv')) $('sv').oninput = e => { s[FIELDS[s.at]] = e.target.value; hold(); };
  if ($('sc')) $('sc').oninput = e => { s.contact = e.target.value; hold(); };
  hold(); const k = 'ask' + s.at; if (drawAsk.k !== k) { drawAsk.k = k; scrollTo(0, 0); }
}
async function sendSurvey(b) {
  const s = survey; Voice.stop();
  if (!s.topics.length && !['stuck', 'tried', 'wish'].some(k => s[k].trim())) return toast('Answer at least one question first');
  if (s.ok.length && !s.contact.trim()) return toast('Add a way to reach you, or untick those');
  b.disabled = true;
  try { await Feedback.send('survey', [['Where they are', s.where], ['Struggles with', s.topics.join(', ')], ['Last time stuck', s.stuck], ['What they tried', s.tried], ['Wish they knew', s.wish], ['OK with', s.ok.join('; ')]], s.contact); survey = { sent: true }; try { sessionStorage.removeItem('fy.survey'); } catch {} render(); }
  catch { b.disabled = false; toast('It didn’t send. Your answers are still here, so try again'); }
}
function openFeedback(kind) {
  const v = idea(), p = page(), where = p === 'step' && v ? `Step: ${current(v).t}` : `Page: ${PAGES[p] || 'Start'}`;
  const K = [['confusing', 'Something’s confusing'], ['question', 'I have a question'], ['idea', 'I have an idea'], ['bug', 'Something broke']]; let pick = kind || 'confusing';
  dialog(kind === 'question' ? 'Ask a question' : 'Give feedback', `<form id="ff"><div class="chips" id="fk" role="group" aria-label="What is it?" style="margin:12px 0 14px">${K.map(([k, n]) => `<button type="button" data-kind="${k}" aria-pressed="${k === pick}">${n}</button>`).join('')}</div><label class="sr" for="ft">Your message</label>${talk('ft', '', '', 3000)}<label class="f" for="fc">Email or phone, if you want an answer (optional)</label><input id="fc" maxlength="80" autocomplete="off"><button class="btn go big" style="margin-top:18px">${ic('send')}Send</button><p class="small soft" style="margin-top:14px">${PRIVATE} ${Voice.can ? SPEECH : ''}</p></form>`);
  $('fk').onclick = e => { const b = e.target.closest('[data-kind]'); if (!b) return; pick = b.dataset.kind; for (const x of $('fk').children) x.setAttribute('aria-pressed', x === b); };
  $('ff').onsubmit = async e => {
    e.preventDefault(); Voice.stop(); const b = e.submitter, t = $('ft').value.trim(); if (!t) return toast('Say or type something first');
    b.disabled = true;
    try { await Feedback.send(pick, [[where, t]], $('fc').value); $('dlg').close(); toast('Sent. Thank you', true); } catch { b.disabled = false; toast('It didn’t send. Your message is still here, so try again'); }
  };
}

// ---------- pop-up and clicks ----------
function dialog(title, html) {
  Voice.stop(); const d = $('dlg'); delete d.dataset.person;
  d.innerHTML = `<div class="head"><h2 id="dlgh" style="font-size:24px">${title}</h2><button class="round" data-act="close" aria-label="Close">${ic('x')}</button></div>${html}`;
  if (!d.open) d.showModal(); d.scrollTop = 0;
}
function sure(text, label, run) { dialog(text, `<div class="row" style="margin-top:18px"><button class="btn" data-act="close">Keep it</button><button class="btn warn" id="yes">${label}</button></div>`); $('yes').onclick = () => { $('dlg').close(); run(); }; }
async function share() {
  const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : 'https://hyperwumpus.github.io/first-yes/';
  if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ title: 'First Yes', text: 'A free app for getting from an idea to a first paying customer', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  copy(url);
}

const ACTS = {
  park, share, addperson: addPerson, addmoney: addMoney, feedback: () => openFeedback(), askq: () => openFeedback('question'), demo: loadDemo, close: () => $('dlg').close(),
  undemo() { wipeIdea('demo'); starting = { name: '', type: '' }; go('today'); render(); },
  begin() { starting = { name: '', type: '' }; render(); }, noidea() { starting.name = 'My first idea'; starting.named = true; render(); },
  startback() { if (starting.type) starting.type = ''; else if (starting.named && !starting.id) starting.named = false; else starting = null; render(); },
  leave() { screen = 0; go(from === 'step' ? 'today' : from); }, nextscreen() { screen++; render(); }, prevscreen() { Voice.stop(); screen--; render(); },
  done: () => moveStep(true), skip: () => moveStep(false),
  asknext(b) { Voice.stop(); if (survey.at === QUESTIONS.length - 1) return sendSurvey(b); survey.at++; render(); }, askback() { Voice.stop(); survey.at--; render(); }, askquit: () => go('today'), asked() { survey = null; go('today'); },
  followed() { const id = $('dlg').dataset.person, p = Store.get('p:' + id), f = (p.f || 0) + 1; Store.put('p:' + id, f >= 2 ? { f, next: '' } : { f, next: plus(7) }); $('dlg').close(); toast(f >= 2 ? 'Two follow-ups is enough. No more reminders for them' : 'Next reminder: ' + nice(plus(7))); },
  real() { const v = idea(), c = [1, 2, 3, 5].map(k => count(v.id, k)), r = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0); Store.put(`c:${v.id}:reach`, { reply: r(c[1], c[0]), talk: r(c[2], c[1]), buy: r(c[3], c[2]) }); render(); },
  fixed() { const v = idea(); Store.put(`c:${v.id}:even`, { fixed: sums(v.id).monthly }); render(); },
  csv() { const v = idea(), q = s => `"${String(s).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`; download('money.csv', '\ufeffDate,Type,What,Amount\r\n' + money(v.id).sort((a, b) => (a.date < b.date ? -1 : 1)).map(m => [m.date, m.way === 'in' ? 'Came in' : m.monthly ? 'Every month' : 'Went out', q(m.what), m.amount].join(',')).join('\r\n'), 'text/csv'); },
  planfile: () => download('my-plan.md', planText(idea()), 'text/markdown'), print: () => print(),
  backup: () => { download(`first-yes-backup-${today()}.json`, JSON.stringify({ app: 'first-yes', saved: new Date().toISOString(), data: Store.all() }), 'application/json'); toast('Backup downloaded'); },
  syncnew: () => { Sync.create(); render(); }, syncnow: () => Sync.run(), syncstop: () => { Sync.stop(); render(); toast('Sync is off here. Your plan is still on this device'); },
  syncwipe: () => sure('Delete the online copy?', 'Delete it', async () => { try { await Sync.wipe(); toast('Online copy deleted'); } catch (e) { toast(e.message); } render(); }),
  erase: () => sure('Erase everything on this device? You can’t undo this.', 'Erase it', () => { Sync.stop(); Store.erase(); starting = null; go('today'); render(); })
};
const COPY = { step: () => EXTRAS[current(idea()).id].say, msg: () => $('msg').textContent, role: () => rolePrompt(idea()), plan: () => planText(idea()), code: () => Sync.code };
document.addEventListener('click', e => {
  const sum = e.target.closest('summary'); // remember which box is open when the page redraws
  if (sum) { const d = sum.parentElement; if (d.dataset.stagebox) openStage = d.open ? 'none' : d.dataset.stagebox; if (d.dataset.ideabox) openIdea = d.open ? '' : d.dataset.ideabox; return; }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.mic) Voice.toggle(d.mic, b, toast);
  else if (d.go) { if (d.go === 'today' && !idea()) starting = null; if (d.go === 'path') openStage = ''; go(d.go); }
  else if (d.act) ACTS[d.act]?.(b);
  else if (d.type) { starting.type = d.type; render(); }
  else if (d.place) finishStart(+d.place);
  else if (d.open) { if ($('dlg').open) $('dlg').close(); openStep(d.open); }
  else if (d.person) openPerson(d.person);
  else if (d.later) { Store.put('p:' + d.later, { next: plus(1) }); render(); toast('Moved to tomorrow'); }
  else if (d.filter) { filter = d.filter; render(); }
  else if (d.tab) { tab = d.tab; render(); }
  else if (d.where) { survey.where = survey.where === d.where ? '' : d.where; render(); }
  else if (d.topic || d.ok) { const a = d.topic ? survey.topics : survey.ok, x = d.topic || d.ok, i = a.indexOf(x); i < 0 ? a.push(x) : a.splice(i, 1); render(); }
  else if (d.stage) { const id = $('dlg').dataset.person, v = idea(), was = STAGES.filter(s => proof(v, s.id).ok).map(s => s.id);
    if (d.stage === 'off') Store.put('p:' + id, { off: 1, next: '' }); else setStage(id, +d.stage);
    const won = STAGES.find(s => !was.includes(s.id) && proof(idea(), s.id).ok), p = Store.get('p:' + id);
    openPerson(id); toast(won ? `Proved: ${won.name}` : p.next ? 'Next reminder: ' + nice(p.next) : 'Saved', won); }
  else if (d.next) { const id = $('dlg').dataset.person, n = plus(+d.next); Store.put('p:' + id, { next: n }); $('next').value = n; for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b); toast('Next reminder: ' + nice(n)); }
  else if (d.delp) sure('Delete this person and your notes about them?', 'Delete', () => { Store.del('p:' + d.delp); render(); });
  else if (d.delm) { const m = Store.get('m:' + d.delm); sure(`Delete “${esc(m.what)}”?`, 'Delete', () => { Store.del('m:' + d.delm); render(); }); }
  else if (d.score) { const [id, i, s] = d.score.split(','), a = [...(Store.get('v:' + id).score || [null, null, null])]; a[i] = a[i] === +s ? null : +s; Store.put('v:' + id, { score: a }); openIdea = id; render(); document.querySelector(`[data-score="${d.score}"]`)?.focus(); }
  else if (d.work) { const v = Store.get('v:' + d.work); if (v.type) { activate(d.work); go('today'); toast('Now working on ' + v.name); } else { starting = { id: d.work, name: v.name, named: true, type: '' }; render(); scrollTo(0, 0); } }
  else if (d.keep) { Store.put('v:' + d.keep, { review: plus(14) }); render(); toast('Parked until ' + nice(plus(14))); }
  else if (d.rename) editIdea(d.rename);
  else if (d.delv) sure('Delete this idea and everything saved under it?', 'Delete', () => { wipeIdea(d.delv); render(); });
  else if (d.role) { role = +d.role; render(); }
  else if (d.copy) copy(d.copy.startsWith('rung-') ? LADDER[d.copy.slice(5)][5] : COPY[d.copy]());
});
document.addEventListener('input', e => { const { calc, key } = e.target.dataset; if (calc) { Store.put(`c:${idea().id}:${calc}`, { [key]: e.target.value }); runCalc(calc); } });
document.addEventListener('change', e => {
  const { rung, tick } = e.target.dataset, v = idea();
  if (tick) { const l = current(v), t = [...(step(v.id, l.id).ticks || [])]; for (let i = 0; i < 3; i++) t[i] = t[i] ? 1 : 0; t[tick] = e.target.checked ? 1 : 0; Store.put(`s:${v.id}:${l.id}`, { ticks: t }); }
  if (!rung) return;
  Store.put('l:' + v.id, { [rung]: e.target.checked ? 1 : 0 }); render(); $('r-' + rung).focus(); const all = LADDER.every(x => Store.get('l:' + v.id)?.[x[0]]); toast(all ? 'All seven are true. It’s a real product.' : 'Saved', all);
});
document.addEventListener('focusout', () => setTimeout(() => { if (late && !$('dlg').open && !document.activeElement?.matches('input,textarea,select')) { late = false; render(); } }, 50));
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
$('dlg').addEventListener('close', () => { Voice.stop(); late = false; render(); });
addEventListener('hashchange', () => { Voice.stop(); if ($('dlg').open) $('dlg').close(); render(); });

if (!Voice.can) document.body.classList.add('novoice');
Store.start();
Store.on(why => { if (why === 'other') refresh(); });
render();
Sync.start(() => { if (page() === 'save') refresh(); });
}
