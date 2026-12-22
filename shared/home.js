// Small tab on the left edge of every game: back to the site, or send feedback.
(() => {
  const me = document.currentScript, game = me.dataset.game || "";
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;right:auto;bottom:auto;width:auto;height:auto;margin:0;padding:0;background:none;transform:none;left:0;top:42%;z-index:99999;display:flex;align-items:center;gap:6px;font:700 13px system-ui,sans-serif";
  const btn = document.createElement("button");
  btn.type = "button"; btn.textContent = "⌂"; btn.setAttribute("aria-label", "Menu: back to HyperWumpus or send feedback"); btn.setAttribute("aria-expanded", "false");
  btn.style.cssText = "width:14px;min-width:0;max-width:14px;flex:0 0 14px;margin:0;height:40px;min-height:0;padding:0;border:0;border-radius:0 8px 8px 0;background:#0b071466;color:#fff;font:11px system-ui;opacity:.4;cursor:pointer";
  const menu = document.createElement("div");
  menu.hidden = true; menu.style.cssText = "background:#0b0714f2;border-radius:12px;padding:6px";
  for (const [t, h] of [["← HyperWumpus", "../"], ["Send feedback", "../feedback/?game=" + encodeURIComponent(game)]]) {
    const a = document.createElement("a"); a.textContent = t; a.href = h;
    a.style.cssText = "display:block;padding:10px 12px;color:#fff;text-decoration:none"; menu.append(a);
  }
  btn.onclick = () => { menu.hidden = !menu.hidden; btn.setAttribute("aria-expanded", String(!menu.hidden)); };
  for (const n of ["pointerdown", "touchstart", "mousedown", "click", "keydown"]) box.addEventListener(n, e => e.stopPropagation());
  box.append(btn, menu); document.body.append(box);
})();
