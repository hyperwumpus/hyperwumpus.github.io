"use strict";
const $=id=>document.getElementById(id);
const cv=$("c"), g=cv.getContext("2d"); const W=360; let H=480;
function fit(){ const r=cv.getBoundingClientRect(), d=Math.min(3,devicePixelRatio||1); if(!r.width||!r.height)return; H=W*r.height/r.width; cv.width=Math.round(r.width*d); cv.height=Math.round(r.height*d); g.setTransform(cv.width/W,0,0,cv.height/H,0,0); }
new ResizeObserver(()=>{fit(); if(jars.length && mode==="play") doLayout()}).observe(cv);

// ---------- Ads: OFF until we measure a no-ads baseline. Swap these two functions for AdMob calls in the app build. ----------
const ADS={ enabled:false, removed:false,
  showRewarded(){ return Promise.resolve(true); },
  showInterstitial(){ return Promise.resolve(); } };

// ---------- Save ----------
const dayKey=(d=new Date())=>d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
let S={level:1,coins:0,streak:0,lastDaily:"",dailyDone:"",snd:true,hap:false,cb:false,levelsSinceAd:0};
try{ Object.assign(S,JSON.parse(localStorage.getItem("squish_v1")||"{}")); }catch(e){}
const save=()=>{ try{ localStorage.setItem("squish_v1",JSON.stringify(S)); }catch(e){} };
ADS.removed=!!S.noAds;
S.trailNext=Math.max(1,Math.min(19,Number(S.trailNext)||1));
let selected=Math.min(18,S.trailNext), island=Math.floor((selected-1)/6), stageInfo=null;
const art=["sprout","ember","moon"];
const regionNames=SquishCampaign.regions;
function lockClosed(ts){
  const rule=stageInfo?.lock;
  return rule && !ts.some(t=>t.length===CAP && t.every(c=>c===rule.color));
}

// ---------- Audio ----------
let actx, mix, felt;
function ac(){
  try{
    if(!actx){
      actx=new (window.AudioContext||window.webkitAudioContext)();
      mix=actx.createGain(); mix.gain.value=S.snd ? .8 : 0; mix.connect(actx.destination);
      felt=actx.createBuffer(1,Math.ceil(actx.sampleRate*.32),actx.sampleRate);
      const samples=felt.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    }
    if(actx.state==="suspended") actx.resume().catch(()=>{});
    return actx;
  }catch{return null}
}
function envelope(a,start,duration,volume){
  const gain=a.createGain();
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(volume,start+Math.min(.025,duration*.2));
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  gain.connect(mix);return gain;
}
function tone(f1,f2,duration,type="sine",volume=.035,delay=0){
  if(!S.snd)return;
  const a=ac();if(!a)return;
  const start=a.currentTime+delay,voice=a.createOscillator();
  const gain=envelope(a,start,duration,volume);
  voice.type=type;voice.frequency.setValueAtTime(f1,start);
  voice.frequency.exponentialRampToValueAtTime(Math.max(40,f2),start+duration);
  voice.connect(gain);voice.start(start);voice.stop(start+duration+.01);
  voice.onended=()=>{voice.disconnect();gain.disconnect()};
}
// A short low-pass noise sweep supplies the soft contact underneath each pitched call.
function touchSound(landing){
  if(!S.snd)return;
  const a=ac();if(!a)return;
  const now=a.currentTime,duration=landing ? .14 : .20;
  const source=a.createBufferSource(),filter=a.createBiquadFilter();
  source.buffer=felt;filter.type="lowpass";filter.Q.value=.55;
  filter.frequency.setValueAtTime(landing?880:410,now);
  filter.frequency.exponentialRampToValueAtTime(landing?165:760,now+duration);
  const gain=envelope(a,now,duration,landing ? .066 : .047);
  source.connect(filter);filter.connect(gain);source.start(now);source.stop(now+duration);
  source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()};
}
const sfx={
  pick:()=>tone(260,285,.14,"sine",.025),
  plop:i=>tone(182+i*14,100+i*8,.15,"sine",.034),
  nope:()=>tone(140,128,.12,"sine",.017),
  jar:()=>tone(320,300,.24,"sine",.028),
  win:()=>[220,275,330].forEach((f,i)=>tone(f,f*.99,.38,"sine",.026,i*.14)),
  wake:()=>tone(310,355,.23,"sine",.022)
};
const buzz=ms=>{ if(S.hap&&navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} };

// ---------- Blobs ----------
const COLS=["#ff4d6d","#ff9f1c","#ffd93d","#8ce03f","#2ec27e","#2bd9d9","#4aa8ff","#5b5bff","#b46bff","#ff7ad9","#a8714a","#9aa4b8"];
const SYMS=["♥","▲","★","✚","●","◆","■","☾","♣","✿","☀","♪"];
const CAP=4;
function shade(hex,k){ const n=parseInt(hex.slice(1),16); let r=n>>16,gg=n>>8&255,b=n&255; const f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k))); return `rgb(${f(r)},${f(gg)},${f(b)})`; }

// ---------- Seeded RNG ----------
function rng(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const hashStr=s=>{ let h=2166136261; for(const c of s){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; };

// ---------- Solver (colors only) ----------
const uniform=t=>t.every(c=>c===t[0]);
const solved=ts=>ts.every(t=>t.length===0||(t.length===CAP&&uniform(t)));
function legal(ts,i,j,cap){ const a=ts[i],b=ts[j]; if((j===stageInfo?.lock?.index && lockClosed(ts)) || i===j||!a.length||b.length>=cap[j]) return 0; const top=a[a.length-1];
  if(b.length&&b[b.length-1]!==top) return 0; let run=1; while(run<a.length&&a[a.length-1-run]===top) run++;
  if(!b.length&&run===a.length) return 0; if(a.length===CAP&&run===CAP) return 0; return Math.min(run,cap[j]-b.length); }
function solve(ts0,cap,limit=40000,score=null){
  const seen=new Set(); let nodes=0; const path=[];
  const key=ts=>ts.map((t,i)=>(i===stageInfo?.lock?.index?"L":"")+t.join(",")).sort().join("|");
  function dfs(ts){ if(solved(ts)) return true; if(++nodes>limit) return false; const k=key(ts); if(seen.has(k)) return false; seen.add(k);
    const mv=[]; for(let i=0;i<ts.length;i++) for(let j=0;j<ts.length;j++){ const n=legal(ts,i,j,cap); if(n) mv.push([i,j,n,ts[j].length?0:1]); }
    mv.sort((a,b)=>a[3]-b[3]);
    for(const [i,j,n] of mv){
      const nt=ts.map(t=>t.slice()); for(let q=0;q<n;q++) nt[j].push(nt[i].pop()); if(score && nt[j].length===CAP && uniform(nt[j])){
        const completed=ts.filter(t=>t.length===CAP&&uniform(t)).length;
        if(nt[j][0]!==score[completed]) continue;
      }
      path.push([i,j]); if(dfs(nt)) return true; path.pop(); if(nodes>limit) return false; }
    return false; }
  return dfs(ts0.map(t=>t.slice()))?path:null; }

// ---------- Level generation ----------
function levelSpec(n){ const k=Math.min(11,2+Math.floor((n+1)/2)); return {k, sleepy:n>=6?Math.min(.35,.15+(n-6)*.015):0}; }
function makeLevel(seed,k,sleepy){
  for(let att=0;att<60;att++){ const R=rng(seed+att*7919); const pool=[]; for(let c=0;c<k;c++) for(let q=0;q<CAP;q++) pool.push(c);
    for(let i=pool.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }
    const ts=[]; for(let c=0;c<k;c++) ts.push(pool.slice(c*CAP,c*CAP+CAP)); ts.push([],[]);
    if(ts.some(t=>t.length===CAP&&uniform(t))) continue; const cap=ts.map(()=>CAP);
    if(!solve(ts,cap,25000)) continue;
    return ts.map(t=>t.map((c,i)=>({c,z:i<t.length-1&&R()<sleepy}))); }
  // fallback: easy level
  return makeLevel(seed+1,Math.max(2,k-1),sleepy); }

// ---------- Game state ----------
let mode="menu", jars=[], caps=[], sel=-1, hist=[], moves=0, undos=5, hintUsed=false, extraUsed=false, anim=[], party=[], daily=false, curLevel=1, hint=null, confetti=[], lockT=0, shakeJ=-1, shakeT=0;
let layout=[], baseN=0;
const songs=[
  {title:"Honey Hum", colors:[2,0,5], board:[[0,0,1,1],[1,1,2,2],[2,2,0,0]], melody:[0,4,7]},
  {title:"Puddle Waltz", colors:[6,3,9,1], board:[[0,0,1,2],[1,1,2,3],[2,2,3,0],[3,3,0,1]], melody:[2,5,9]},
  {title:"Midnight Matinee", colors:[8,5,2,9,6], board:[[0,1,2,3],[1,2,3,4],[2,3,4,0],[3,4,0,1],[4,0,1,2]], melody:[0,3,10]}
];
let song=null,voices=[],winTimer;
const inTune=()=>song && voices.every((color,i)=>song.colors[i]===color);
function sing(color,delay=0){
  const root=196*Math.pow(2,song.colors.indexOf(color)/6);
  song.melody.forEach((step,i)=>{
    const pitch=root*Math.pow(2,step/12);
    tone(pitch,pitch,.24,"sine",.035,delay+i*.14);
  });
}
function renderScore(){
  const active=!!song && mode==="play";
  $("score").classList.toggle("hide",!active);
  if(!active) return;
  $("cue").textContent=inTune()?"Finish jars in this order":"Freestyle · undo to recover the score";
  $("notes").replaceChildren(...song.colors.map((color,i)=>{
    const dot=document.createElement("span");
    dot.className="note "+(i<voices.length?"past":i===voices.length?"current":"");
    dot.style.background=COLS[color];
    dot.textContent=i<voices.length?(color===voices[i]?"✓":"×"):SYMS[color];
    return dot;
  }));
}
function openBook(){
  goMenu(); $("menu").classList.add("hide"); $("songbook").classList.remove("hide");
  $("tracks").replaceChildren(...songs.map((track,i)=>{
    const button=document.createElement("button");
    button.className="track";
    const result=S.choir?.[track.title];
    button.innerHTML='<span class="disc">♫</span><span><strong>'+track.title+'</strong><small>'+track.colors.length+' voices · '+(result===2?"In harmony":result===1?"Freestyle":"Unplayed")+'</small></span><span class="mark">'+(result===2?"★":"▷")+'</span>';
    button.onclick=()=>{ac();startLevel(0,false,track)};
    return button;
  }));
}
function startLevel(n,isDaily=false,track=null){
  clearTimeout(winTimer); song=track; voices=[];
  stageInfo=(!isDaily&&!track)?SquishCampaign.get(n):null; daily=isDaily; curLevel=n; const seed=isDaily?hashStr("squish-"+dayKey()):hashStr("lvl-"+n); const sp=isDaily?{k:8,sleepy:.3}:levelSpec(n);
  jars=song ? [...song.board,[],[]].map(t=>t.map(i=>({c:song.colors[i],z:false}))) : stageInfo?.jars ?? makeLevel(seed,sp.k,sp.sleepy); baseN=jars.length; caps=jars.map(()=>CAP); sel=-1; hist=[]; moves=0; undos=5; hintUsed=false; extraUsed=false; anim=[]; party=jars.map(()=>0); hint=null; confetti=[];
  mode="play"; show(); fit(); doLayout(); refreshBar();
  $("area").textContent=song?"Songbook":daily?"Daily tide":stageInfo.region;
  $("lvlLbl").textContent=song?"Blob Choir":daily?"Today’s puzzle":"Level "+n+" / 18";
  $("boardTitle").textContent=song?song.title:daily?"Tide pool":stageInfo.title;
  $("guidance").textContent=song?"Gather each voice.":daily?"Gather the families at your own pace.":stageInfo.guidance;
  document.querySelector(".boardHero").style.backgroundImage="url(art/"+art[stageInfo?.regionIndex??(song?2:0)]+".webp)";
}
function doLayout(){
  const count=jars.length, rows=count<=4?1:2, per=Math.ceil(count/rows);
  const space=rows===1?0:26;
  const width=Math.min(75,(W-24)/per-9,(H-38-space)/(rows*3.65));
  const r=width*.405, height=r*7.5+width*.32+9;
  const top=(H-rows*height-space)/2;
  layout=jars.map((_,i)=>{
    const row=Math.floor(i/per), amount=Math.min(per,count-row*per);
    return {x:(W-(amount*width+(amount-1)*9))/2+(i%per)*(width+9),y:top+row*(height+space),w:width,h:height,r};
  });
}
function blobPos(j,slot){ const L=layout[j]; return {x:L.x+L.w/2, y:L.y+L.h-8-L.r-slot*L.r*2*.9}; }
const snap=()=>({j:jars.map(t=>t.map(b=>({...b}))),c:caps.slice(),m:moves,voices:voices.slice()});

// ---------- Input ----------
function hitJar(px,py){ for(let i=0;i<layout.length;i++){ const L=layout[i]; if(px>L.x-6&&px<L.x+L.w+6&&py>L.y-10&&py<L.y+L.h+14) return i; } return -1; }
cv.addEventListener("pointerdown",e=>{ ac(); if(mode!=="play"||anim.length) return; const r=cv.getBoundingClientRect(); const px=(e.clientX-r.left)/r.width*W, py=(e.clientY-r.top)/r.height*H; const j=hitJar(px,py); if(j<0){ sel=-1; return; } tapJar(j); });
function tapJar(j){
  if(j===stageInfo?.lock?.index && lockClosed(jars.map(t=>t.map(b=>b.c)))){
    toast("Gather "+SquishCritters.names[stageInfo.lock.color]+" to open this jar"); return;
  }
  if(sel<0){ if(!jars[j].length) return; if(jars[j].length===CAP&&uniform(jars[j].map(b=>b.c))&&!jars[j].some(b=>b.z)) return; sel=j; touchSound(false); SquishCritters.call(jars[j].at(-1).c,"pick",tone); buzz(5); return; }
  if(j===sel){ sel=-1; return; }
  const cols=jars.map(t=>t.map(b=>b.c)); let n=legal(cols,sel,j,caps);
  if(!n){ // allow moving a full single-color run into an empty jar? no — just nope
    shakeJ=j; shakeT=.3; sfx.nope(); buzz([20,30,20]); sel=jars[j].length?j:-1; return; }
  move(sel,j,n); sel=-1; }
function move(a,b,n){
  hist.push(snap()); moves++; hint=null;
  const startSlot=jars[b].length;
  for(let q=0;q<n;q++){ const bl=jars[a].pop(); const from=blobPos(a,jars[a].length), to=blobPos(b,startSlot+q); bl.z=false; anim.push({bl,a,b,from,to,t:-q*.08,dur:.32,slot:startSlot+q}); }
  const top=jars[a][jars[a].length-1]; if(top&&top.z){ top.z=false; top.wake=1; setTimeout(()=>sfx.wake(),300); }
}

// ---------- Update ----------
let last=performance.now();
function tick(now){ const dt=Math.min(.05,(now-last)/1000); last=now; update(dt); draw(now/1000); requestAnimationFrame(tick); }
function update(dt){
  shakeT=Math.max(0,shakeT-dt);
  for(const m of anim){ m.t+=dt; if(m.t>=m.dur&&!m.done){ m.done=1; jars[m.b].push(m.bl); m.bl.land=1; sfx.plop(m.slot); if(m===anim[0]) touchSound(true); buzz(6); } else if(m.t>0&&!m.hopped){ m.hopped=1; if(!m.slot || m===anim[0]) SquishCritters.call(m.bl.c,"hop",tone); } }
  if(anim.length&&anim.every(m=>m.done)){ const b=anim[0].b; anim=[]; afterMove(b); }
  for(const t of jars) for(const bl of t){ if(bl.land) bl.land=Math.max(0,bl.land-dt*4); if(bl.wake) bl.wake=Math.max(0,bl.wake-dt*1.5); }
  for(let i=0;i<party.length;i++) party[i]=Math.max(0,party[i]-dt*.6);
  for(const c of confetti){ c.x+=c.vx*dt; c.y+=c.vy*dt; c.vy+=500*dt; c.r+=c.vr*dt; c.l-=dt; } confetti=confetti.filter(c=>c.l>0);
}
function afterMove(b){
  const t=jars[b]; if(t.length===CAP&&uniform(t.map(x=>x.c))){ if(song){voices.push(t[0].c);sing(t[0].c)} t.forEach(x=>x.z=false); party[b]=1; SquishCritters.call(t[0].c,"home",tone); buzz(25); const L=layout[b]; burst(L.x+L.w/2,L.y,COLS[t[0].c],18); }
  if(solved(jars.map(t=>t.map(x=>x.c)))&&jars.every(t=>!t.some(x=>x.z))) winTimer=setTimeout(winLevel,450);
  refreshBar(); }
function burst(x,y,c,n){ for(let i=0;i<n;i++) confetti.push({x,y,vx:(Math.random()-.5)*320,vy:-Math.random()*380-80,r:Math.random()*6,vr:(Math.random()-.5)*10,l:1.4,c:Math.random()<.5?c:COLS[Math.floor(Math.random()*COLS.length)],s:4+Math.random()*4}); }

// ---------- Win ----------
function winLevel(){
  if(mode!=="play" || !solved(jars.map(t=>t.map(b=>b.c)))) return; mode="won"; renderScore(); sfx.win(); buzz(12);
  let coins=10+Math.max(0,5-Math.floor(moves/10));
  if(song){
    const harmony=inTune();
    S.choir??={};
    S.choir[song.title]=Math.max(S.choir[song.title]||0,harmony?2:1);
    save();
    voices.forEach((color,i)=>sing(color,i*.42));
    $("winT").textContent=harmony?"IN HARMONY!":"FREESTYLE!";
    $("winS").textContent=song.title+" · "+moves+" moves";
    $("winC").textContent=harmony?"★ Harmony star":"Try the score order for a star";
    $("nextBtn").textContent="Back to songbook";
    $("win").classList.remove("hide");
    return;
  }
  if(daily){ coins=30; const k=dayKey(); if(S.dailyDone!==k){ const y=dayKey(new Date(Date.now()-864e5)); S.streak=(S.dailyDone===y)?S.streak+1:1; S.dailyDone=k; } }
  else {
    const firstClear=curLevel===S.trailNext;
    if(firstClear) S.trailNext++;
    else coins=0;
    S.bestMoves??={};
    S.bestMoves[curLevel]=Math.min(S.bestMoves[curLevel]||Infinity,moves);
  }
  S.coins+=coins; save();
  $("winT").textContent=daily?"Tide pool settled":curLevel===18?"Islands at rest":curLevel%6===0?"Island complete":"All settled";
  $("winS").textContent=daily?"Daily tide · "+moves+" moves":stageInfo.title+" · "+moves+" moves";
  $("winC").textContent=daily?S.streak+" day streak":curLevel%6===0?(curLevel===18?"Three islands explored":regionNames[stageInfo.regionIndex+1]+" is open"):"Personal best · "+S.bestMoves[curLevel]+" moves";
  $("nextBtn").textContent=daily||curLevel===18?"Island trail":"Play level "+(curLevel+1);
  $("win").classList.remove("hide"); }
function maybeInterstitial(){ if(ADS.enabled&&!ADS.removed&&S.level>8&&S.levelsSinceAd>=3){ S.levelsSinceAd=0; save(); return ADS.showInterstitial(); } return Promise.resolve(); }

// ---------- Helpers: undo / hint / extra jar ----------
function refreshBar(){
  renderScore();
  const groups=jars.filter(t=>t.length===CAP&&t.every(b=>b.c===t[0].c)).length;
  $("progress").textContent=groups+" / "+(baseN-2)+" families";
  $("undoN").textContent="Move"; $("undoBtn").disabled=!hist.length;
  $("hintN").textContent="Guide"; $("jarN").textContent=extraUsed?"Added":"Spare"; $("jarBtn").disabled=extraUsed;
  $("audioBtn").textContent=S.snd?"♫":"♩"; $("audioBtn").setAttribute("aria-label",S.snd?"Mute sound":"Enable sound");
  $("audioBtn").setAttribute("aria-pressed",String(S.snd));
}
function refreshTop(){
  const first=island*6+1,meta=SquishCampaign.get(selected);
  $("regionArt").src="art/"+art[island]+".webp"; $("regionTitle").textContent=regionNames[island];
  $("islandNum").textContent="Island 0"+(island+1)+" / 03"; $("prevRegion").disabled=island===0; $("nextRegion").disabled=island===2;
  $("trailCount").textContent=Math.min(6,Math.max(0,S.trailNext-first))+" / 6 settled";
  $("nodes").replaceChildren(...Array.from({length:6},(_,i)=>{
    const n=first+i,button=document.createElement("button");
    button.className="node"+(n===selected?" selected":"");button.disabled=n>S.trailNext;
    button.textContent=n<S.trailNext?"✓":String(n);
    button.setAttribute("aria-label","Level "+n+", "+SquishCampaign.get(n).title+(button.disabled?", locked":""));
    button.onclick=()=>{selected=n;refreshTop()};return button;
  }));
  $("stageNum").textContent="Level "+String(selected).padStart(2,"0");
  $("stageTitle").textContent=meta.title; $("stageDesc").textContent=selected>S.trailNext?"Settle level "+(first-1)+" to visit this island.":meta.guidance;
  $("playBtn").disabled=selected>S.trailNext;
  $("playBtn").textContent=selected>S.trailNext?"Island locked":selected<S.trailNext?"Revisit level  →":"Play level "+selected+"  →";
  $("dailyState").textContent=S.dailyDone===dayKey()?"Settled today":"Today’s puzzle";
}
function changeIsland(delta){island+=delta;selected=Math.min(island*6+6,Math.max(island*6+1,Math.min(S.trailNext,18)));refreshTop()}
$("prevRegion").onclick=()=>changeIsland(-1);$("nextRegion").onclick=()=>changeIsland(1);
function restore(state){
  jars=state.j; caps=state.c; moves=state.m; voices=state.voices; extraUsed=jars.length>baseN;
  party=jars.map(()=>0);sel=-1; hint=null; clearTimeout(winTimer);doLayout();refreshBar();
}
$("undoBtn").onclick=()=>{if(!anim.length&&hist.length)restore(hist.pop())};
$("resetBtn").onclick=()=>{if(!anim.length&&hist.length){const initial=hist[0];hist=[];restore(initial)}};
$("hintBtn").onclick=()=>{
  if(anim.length||mode!=="play")return;
  const path=solve(jars.map(t=>t.map(b=>b.c)),caps,60000,inTune()?song.colors:null);
  if(!path?.length){toast("Try undo or a spare jar");return}
  hint={a:path[0][0],b:path[0][1],t:0};
};
$("jarBtn").onclick=()=>{
  if(extraUsed||anim.length)return;hist.push(snap());jars.push([]);caps.push(CAP);party.push(0);extraUsed=true;
  doLayout();refreshBar();
};
let toastT=null; function toast(s){ const t=$("toast"); t.textContent=s; t.style.opacity=1; clearTimeout(toastT); toastT=setTimeout(()=>t.style.opacity=0,2200); }

// ---------- Draw ----------
function rr(x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }
function bg(t){
  const shades=[["#e6f3de","#b6dbcf"],["#faead7","#eccdb9"],["#ebebf6","#c7cadf"]];
  const colors=shades[stageInfo?.regionIndex??0];
  const wash=g.createLinearGradient(0,0,W,H);wash.addColorStop(0,colors[0]);wash.addColorStop(1,colors[1]);g.fillStyle=wash;g.fillRect(0,0,W,H);
  g.strokeStyle="#ffffff50";g.lineWidth=1.6;
  for(let i=0;i<15;i++){
    const x=(i*73)%W,y=(i*47+11)%H; const a=Math.sin(t*.45+i)*2;
    g.beginPath();g.ellipse(x,y,9+a,2,0,0,Math.PI);g.stroke();
  }
}
function drawBlob(x,y,r,col,mood,t,opt={}){
  SquishCritters.draw(g,x,y,r,opt.ci,mood,t,{...opt,symbol:S.cb||!!song});
}
function moodOf(t,i){ const b=t[i]; if(b.z) return 0; const below=t[i-1], above=t[i+1];
  const same=(!below||(below.c===b.c&&!below.z))&&(!above||(above.c===b.c&&!above.z)); if(t.length===CAP&&t.every(x=>x.c===b.c&&!x.z)) return 2; return same?1:0; }
function drawJar(i,t){
  const L=layout[i]; let ox=0; if(i===shakeJ&&shakeT>0) ox=Math.sin(shakeT*60)*4; const lift=i===sel?-7:0; const pj=party[i];
  const x=L.x+ox, y=L.y+lift;
  const closed=i===stageInfo?.lock?.index && lockClosed(jars.map(t=>t.map(b=>b.c)));
  g.fillStyle="#26483e29";g.beginPath();g.ellipse(x+L.w/2,y+L.h+3,L.w*.53,4,0,0,7);g.fill();
  const glass=g.createLinearGradient(x,y,x+L.w,y);
  glass.addColorStop(0,"#ffffff96");glass.addColorStop(.3,"#ffffff49");glass.addColorStop(.8,"#effff759");glass.addColorStop(1,"#80b8a875");
  g.fillStyle=glass;rr(x,y,L.w,L.h,L.w*.24);g.fill();
  g.strokeStyle=i===sel?"#32725a":song?"#c4d9c9":"#638c80";g.lineWidth=i===sel?3:1.8;g.stroke();
  g.fillStyle="#ffffffb0";rr(x+4,y+12,3,L.h-23,1.5);g.fill();
  g.fillStyle=closed?"#847890":"#e1f3e9";g.strokeStyle="#658c80";g.lineWidth=1.6;rr(x-2,y-3,L.w+4,7,3);g.fill();g.stroke();
  if(closed){
    g.fillStyle=COLS[stageInfo.lock.color];g.beginPath();g.arc(x+L.w/2,y+L.h*.5,L.w*.26,0,7);g.fill();
    g.strokeStyle="#494353";g.stroke();g.fillStyle="#253a38";g.textAlign="center";g.font="bold "+Math.round(L.w*.31)+"px system-ui";g.fillText(SYMS[stageInfo.lock.color],x+L.w/2,y+L.h*.5+L.w*.1);
  }
  const tt=performance.now()/1000;
  for(let s=0;s<t.length;s++){ const p=blobPos(i,s); const b=t[s]; const party_=pj>0?Math.abs(Math.sin(tt*12+s))*-8*pj:0;
    const wob=b.wake?Math.sin(b.wake*30)*.3:0;
    drawBlob(p.x+ox,p.y+lift+party_,L.r,COLS[b.c],moodOf(t,s),tt,{z:b.z,sq:(b.land||0)+wob,ci:b.c,look:i<layout.length/2?1:-1}); }
}
function drawChoirStage(){
  const sky=g.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,"#452039"); sky.addColorStop(.55,"#27253f"); sky.addColorStop(1,"#162e39");
  g.fillStyle=sky; g.fillRect(0,0,W,H);
  for(const [source,dest] of [[-20,95],[W+20,W-95]]){
    const beam=g.createLinearGradient(0,0,0,525);
    beam.addColorStop(0,"rgba(255,220,162,.15)"); beam.addColorStop(1,"rgba(255,220,162,0)");
    g.fillStyle=beam; g.beginPath(); g.moveTo(source,0); g.lineTo(dest-110,525); g.lineTo(dest+110,525); g.fill();
  }
  for(const row of new Set(layout.map(l=>l.y+l.h))){
    const floor=row+8;
    g.fillStyle="#3e3040"; rr(4,floor,W-8,12,5); g.fill();
    g.fillStyle="#d3a478"; rr(4,floor,W-8,2,1); g.fill();
    for(let x=16;x<W-8;x+=20){
      g.fillStyle="#f8c889"; g.beginPath(); g.arc(x,floor+7,1.6,0,Math.PI*2); g.fill();
    }
  }
}
function draw(T){
  if(mode==="menu")return; g.setTransform(cv.width/W,0,0,cv.height/H,0,0); if(song) drawChoirStage(); else bg(T);
  if(mode==="menu"){ for(let i=0;i<6;i++){ const x=55+i*50, y=330+Math.sin(T*3+i)*10; drawBlob(x,y,20,COLS[(i*2)%12],i%3===0?2:1,T,{ci:i}); } }
  else if(layout.length){
    for(let i=0;i<jars.length;i++) drawJar(i,jars[i]);
    for(const m of anim){ const k=Math.max(0,Math.min(1,m.t/m.dur)); if(m.t<0){ const p=m.from; drawBlob(p.x,p.y+(m.a===sel?0:0),layout[m.a].r,COLS[m.bl.c],0,T,{ci:m.bl.c}); continue; }
      const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; const peak=Math.min(m.from.y,m.to.y)-70; const x=m.from.x+(m.to.x-m.from.x)*e; const y=(1-k)*(1-k)*m.from.y+2*(1-k)*k*peak+k*k*m.to.y;
      drawBlob(x,y,layout[m.b].r,COLS[m.bl.c],2,T,{sq:-.4*Math.sin(k*Math.PI),ci:m.bl.c}); }
    if(hint){ hint.t+=1/60; const A=layout[hint.a], B=layout[hint.b]; const a=Math.abs(Math.sin(hint.t*5));
      g.strokeStyle=`rgba(49,108,84,${.4+a*.6})`; g.lineWidth=4; g.setLineDash([8,8]); g.beginPath(); g.moveTo(A.x+A.w/2,A.y-20); g.quadraticCurveTo((A.x+B.x)/2+A.w/2,Math.min(A.y,B.y)-90,B.x+B.w/2,B.y-14); g.stroke(); g.setLineDash([]);
      g.fillStyle="#ffe066"; g.beginPath(); g.arc(B.x+B.w/2,B.y-14,6,0,7); g.fill(); }
  }
  for(const c of confetti){ g.save(); g.translate(c.x,c.y); g.rotate(c.r); g.fillStyle=c.c; g.fillRect(-c.s/2,-c.s/4,c.s,c.s/2); g.restore(); }
}

// ---------- Screens ----------
function show(){
  const play=mode==="play"||mode==="won";
  document.body.classList.toggle("playing",play);
  $("board").classList.toggle("hide",!play); $("menu").classList.toggle("hide",play);
  for(const id of ["songbook","win","settings"]) $(id).classList.add("hide");
  renderScore(); if(!play) refreshTop();
}
function goMenu(){clearTimeout(winTimer);song=null;stageInfo=null;anim=[];mode="menu";layout=[];selected=Math.min(S.trailNext,18);island=Math.floor((selected-1)/6);show()}
$("choirBtn").onclick=openBook; $("bookBack").onclick=goMenu;
$("playBtn").onclick=()=>{ac();startLevel(selected)};
$("dailyBtn").onclick=()=>{ac();if(S.dailyDone===dayKey()){toast("Today’s tide pool is settled");return}startLevel(0,true)};
$("nextBtn").onclick=()=>{if(song)openBook();else if(daily||curLevel===18)goMenu();else startLevel(curLevel+1)};
$("winHome").onclick=goMenu; $("homeBtn").onclick=goMenu;
$("shareBtn").onclick=()=>{ const d=new Date(); const text=song?song.title+" · "+(inTune()?"★ In harmony":"Freestyle")+" in "+moves+" moves on Squish Sort!":daily?`Squish Sort Daily ${d.getMonth()+1}/${d.getDate()} 🫧 solved in ${moves} moves · 🔥${S.streak} streak`:`I squished Level ${curLevel} of Squish Sort in ${moves} moves 🫧 Can you beat it?`; const url=location.origin+location.pathname;
  if(navigator.share) navigator.share({title:"Squish Sort",text,url}).catch(()=>{}); else if(navigator.clipboard) navigator.clipboard.writeText(text+" "+url).then(()=>toast("Copied! Paste it to a friend.")); };
function setLbls(){
  $("sndBtn").textContent="Creature sounds · "+(S.snd?"On":"Off");
  $("hapBtn").textContent="Soft vibration · "+(S.hap?"On":"Off");
  $("cbBtn").textContent="Color symbols · "+(S.cb?"On":"Off");
}
function toggleSound(){S.snd=!S.snd;save();if(mix)mix.gain.setTargetAtTime(S.snd ? .8 : 0,actx.currentTime,.012);if(S.snd){ac();sfx.pick()}setLbls();refreshBar()}
$("audioBtn").onclick=toggleSound;
$("setBtn").onclick=()=>{setLbls();$("settings").classList.remove("hide")};
$("setBack").onclick=()=>$("settings").classList.add("hide");
$("sndBtn").onclick=toggleSound;
$("hapBtn").onclick=()=>{S.hap=!S.hap;save();setLbls()};
$("cbBtn").onclick=()=>{S.cb=!S.cb;save();setLbls()};
$("guideBtn").onclick=()=>window.openFieldGuide();

// test hook
window.__sq={ get jars(){return jars}, get mode(){return mode}, get S(){return S}, solve, startLevel, tapJar, get anim(){return anim}, get caps(){return caps} };
fit(); show(); requestAnimationFrame(tick);