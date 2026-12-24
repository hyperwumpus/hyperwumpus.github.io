// Talk instead of type. Works on any page: add <textarea id="a"> and a button with class "mic", then call
// Voice.toggle('a', button, showMessage). The browser turns speech into text, for free. No audio is kept.
const Voice = (() => {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, box = null, base = '', wanted = false, note = () => {};
  const android = /Android/i.test(navigator.userAgent); // Android repeats itself in continuous mode, so it listens one phrase at a time
  const put = t => { const s = base + (base && t && !/\s$/.test(base) ? ' ' : '') + t; box.value = box.maxLength > 0 ? s.slice(0, box.maxLength) : s; box.dispatchEvent(new Event('input', { bubbles: true })); box.scrollTop = box.scrollHeight; };
  function listen() {
    rec = new R(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = !android;
    const mine = rec;
    rec.onresult = e => { if (mine !== rec || !box?.isConnected) return stop(); let t = ''; for (const r of e.results) t += r[0].transcript; put(t.trim()); };
    rec.onerror = e => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      wanted = false; note(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Allow it in your browser, or use the microphone on your keyboard.' : 'Voice isn’t working right now. Try the microphone on your keyboard.');
    };
    rec.onend = () => { if (mine !== rec) return; if (wanted && box?.isConnected) { base = box.value; try { return listen(); } catch {} } finish(); };
    rec.start();
  }
  function finish() { rec = null; wanted = false; const b = box; box = null; document.querySelectorAll('.mic.on').forEach(m => { m.classList.remove('on'); m.setAttribute('aria-label', 'Speak your answer'); }); return b; }
  function stop() { wanted = false; const r = rec; if (r) try { r.stop(); } catch {} if (!r) finish(); }
  return {
    can: !!R,
    toggle(id, btn, say) {
      if (rec) { const same = box?.id === id; stop(); if (same) return; const r = rec; rec = null; try { r?.abort(); } catch {} finish(); }
      box = document.getElementById(id); base = box.value; note = say; wanted = true;
      try { listen(); btn.classList.add('on'); btn.setAttribute('aria-label', 'Stop listening'); } catch { finish(); say('Voice isn’t working right now. Try the microphone on your keyboard.'); }
    },
    stop
  };
})();
