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
  addEventListener('hashchange', () => open(location.hash));
  open(location.hash);
})();
