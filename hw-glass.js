(() => {
  const P={search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',play:'M7 4v16l13-8z',game:'M7 8h10a5 5 0 0 1 4 8c-2 3-4 0-5-1H8c-1 1-3 4-5 1a5 5 0 0 1 4-8zM8 10v4M6 12h4M16 11h.01M18 13h.01',cam:'M3 7h12v10H3zM15 11l6-3v8l-6-3',tools:'M4 7h16v13H4zM9 7V4h6v3',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',mail:'M3 5h18v14H3zM3 6l9 7 9-7',flag:'M5 21V4h12l-2 4 2 4H5',link:'M10 14 20 4M14 4h6v6M18 14v6H4V6h6'};
  const icon=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
  document.querySelectorAll('[data-ico]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.ico)));
  // Games come from the cards on the page, front ones first. The rest only show up once you type.
  const games=[...document.querySelectorAll('.feature,.gc,#games .pc')].map((c,i)=>['Play',c.querySelector('h2,h3,h4').firstChild.textContent.trim(),(c.matches('a')?c:c.querySelector('a')).getAttribute('href'),i?'game':'play',c.matches('.pc')]);
  const items=[...games,
    ['Follow','Twitch','https://www.twitch.tv/hyperwumpus','link'],['Follow','YouTube','https://youtube.com/@HyperWumpus','link'],['Follow','Instagram','https://www.instagram.com/hyperwumpus/','link'],['Follow','TikTok','https://www.tiktok.com/@hyperwumpus','link'],
    ['Do something','Request a video','request/','cam'],['Do something','Send feedback or a bug','feedback/','flag'],['Do something','Become a beta tester','feedback/?kind=beta','user'],['Do something','Professional site','https://misaelpayan.web.app','tools'],
    ['On this page','Games','#games','game'],['On this page','Creator and streams','#creator','cam'],['On this page','Tools and concepts','#tools','tools'],['On this page','About me','#about','user'],['On this page','Contact','#contact','mail']];
  const d=document.createElement('dialog');d.className='hwq';d.setAttribute('aria-label','Quick actions');
  d.innerHTML='<input type="search" placeholder="Play, follow, request…" aria-label="Search games and actions"><div class="hwq-list"></div>';
  document.body.append(d);
  const input=d.querySelector('input'),list=d.querySelector('.hwq-list');let on=0;
  const mark=()=>list.querySelectorAll('a').forEach((a,i)=>{a.classList.toggle('on',i===on);if(i===on)a.scrollIntoView({block:'nearest'});});
  const draw=()=>{const q=input.value.trim().toLowerCase();let group='';on=0;
    list.innerHTML=items.filter(x=>q?(x[0]+' '+x[1]).toLowerCase().includes(q):!x[4]).map(([g,t,u,i])=>(g!==group?`<h4>${group=g}</h4>`:'')+`<a href="${u}">${icon(i)}${t}</a>`).join('')||'<p>Nothing matches. Try “play” or “video”.</p>';mark();};
  const open=()=>{if(d.open)return d.close();input.value='';draw();d.showModal();input.focus();};
  document.querySelectorAll('.hwq-open').forEach(b=>b.addEventListener('click',open));
  input.addEventListener('input',draw);
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('a'))d.close();});
  d.addEventListener('keydown',e=>{const a=list.querySelectorAll('a');if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();on=(on+(e.key==='ArrowDown'?1:-1)+a.length)%a.length;mark();}else if(e.key==='Enter'&&a[on]){e.preventDefault();a[on].click();}});
  addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();}});
  if(!/Mac|iPhone|iPad/.test(navigator.platform))document.querySelectorAll('.hwq-open kbd').forEach(k=>k.textContent='Ctrl K');
  document.querySelectorAll('a.go').forEach(a=>a.addEventListener('click',e=>{if(!matchMedia('(hover:none)').matches)return;e.preventDefault();a.classList.add('win');setTimeout(()=>location.href=a.href,520);}));
  addEventListener('pageshow',()=>document.querySelectorAll('a.go.win').forEach(a=>a.classList.remove('win')));
})();
