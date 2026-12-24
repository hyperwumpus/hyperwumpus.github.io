// Sends feedback to Misael's inbox: the Supabase table his site already uses.
const Feedback = (() => {
  // This key is meant to be public. The table only lets people add answers, never read them.
  const URL_ = 'https://zveibnwvhsuuaoilbtss.supabase.co/rest/v1/feedback';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2ZWlibnd2aHN1dWFvaWxidHNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMzE1MDksImV4cCI6MjExMjcwNzUwOX0.1CIjU-8gAFBPuA3cTzrTg98Z9I3c8tRmUs195Dv2FoI';
  let from = '';
  try { // ?from=sandbox on a shared link says where an answer came from
    const g = new URLSearchParams(location.search).get('from'); if (g && /^[\w-]{1,20}$/.test(g)) sessionStorage.setItem('fy.from', g);
    from = sessionStorage.getItem('fy.from') || '';
  } catch {}
  return {
    // answers: [label, text] pairs. Each is its own row, and long ones are split so nothing is cut off.
    async send(kind, answers, contact) {
      const id = Math.random().toString(36).slice(2, 6), rows = [];
      for (const [label, text] of answers) {
        const t = String(text || '').trim(); if (!t) continue;
        const head = `[First Yes ${kind} ${id}${from ? ', from ' + from : ''}] ${label}: `, room = 780 - head.length;
        for (let i = 0; i < t.length; i += room) rows.push({ game: 'other', version: 'first-yes', idea: head + (i ? '(more) ' : '') + t.slice(i, i + room), contact: String(contact || '').trim().slice(0, 80), device: navigator.userAgent.slice(0, 120) });
      }
      if (!rows.length) return false;
      const r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json', apikey: KEY, authorization: 'Bearer ' + KEY, prefer: 'return=minimal' }, body: JSON.stringify(rows) });
      if (!r.ok) throw Error('status ' + r.status);
      return true;
    }
  };
})();
