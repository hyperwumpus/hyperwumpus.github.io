// Open whatever section a link points to.
(() => {
  const open = hash => {
    const t = hash && hash.length > 1 && document.getElementById(hash.slice(1));
    if (!t) return;
    const inner = t.querySelector(':scope > .wrap > details.fold');
    if (inner) inner.open = true;
    for (let e = t; e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true;
    requestAnimationFrame(() => t.scrollIntoView());
  };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) open(a.getAttribute('href')); });
  // Tap any empty spot in an open section (or its title) to close it.
  const busy = 'a,button,input,select,textarea,label,summary,form,video,audio,canvas,iframe,[role="button"],[tabindex]';
  document.querySelectorAll('details.fold').forEach(d => {
    const back = () => requestAnimationFrame(() => {
      const s = d.closest('section');
      if (s.getBoundingClientRect().top < 66) s.scrollIntoView();
    });
    d.querySelector(':scope > summary').addEventListener('click', () => { if (d.open) back(); });
    d.querySelector(':scope > .fold-body').addEventListener('click', e => {
      if (!e.target.isConnected || e.target.closest(busy) || getComputedStyle(e.target).cursor === 'pointer' || String(getSelection())) return;
      d.open = false;
      back();
    });
  });
  addEventListener('hashchange', () => open(location.hash));
  open(location.hash);
})();
