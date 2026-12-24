"use strict";
const $=id=>document.getElementById(id), qs=new URLSearchParams(location.search), ls=Room.ls;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const show=id=>{document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("hide",s.id!==id));const tv=id==="tv";$("soundToggle").classList.toggle("hide",tv);if(tv)$("musicPop").classList.add("hide");};
const HERE=/^https?:$/.test(location.protocol)?location.origin+location.pathname:"https://hyperwumpus.github.io/labs/hyper-vault-v2/";
let tT;const toast=m=>{const t=$("toast");t.textContent=m;t.classList.remove("hide");clearTimeout(tT);tT=setTimeout(()=>t.classList.add("hide"),2600);};

/* ---- dice faces (plain, classic) ---- */
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const dieHTML=n=>'<div class="die" role="img" aria-label="Die shows '+n+'">'+Array.from({length:9},(_,i)=>PIPS[n].includes(i)?'<i class="p"></i>':'<i></i>').join("")+"</div>";
const SK=[["",1],["gold",2],["ink",3],["red",4]];
function setSkin(k){if(!SK.some(([c])=>c===k))k="";$("heroDice").innerHTML=dieHTML(5)+dieHTML(3);document.body.className=k;ls.set("vd_skin",k);$("skins").innerHTML=SK.map(([c,n])=>`<button aria-label="${c||"Classic"} dice" aria-pressed="${c===k}" style="${c==="gold"?"--die:#f2d98c;--pip:#4a3500":c==="ink"?"--die:#23262f;--pip:#f3f3f3":c==="red"?"--die:#d63a45;--pip:#fff":""}" data-k="${c}" class="${c===k?"on":""}">${dieHTML(5)}</button>`).join("");}
$("skins").onclick=e=>{const b=e.target.closest("button");if(b){setSkin(b.dataset.k);initHeroDice();}};
setSkin(ls.get("vd_skin")||"");


/* ---- Hearthstone-style menu dice: drag around the table, fling/drop
   to roll (tumble to a random face), then spring back to the middle.
   Tap still rolls. Face swaps edit pips in place — the element and its
   listeners survive, so spam-tapping can't stack handlers. ---- */
let heroDiceState=[],heroRaf=0;
const setFace=(el,n)=>{el.innerHTML=Array.from({length:9},(_,i)=>PIPS[n].includes(i)?'<i class="p"></i>':'<i></i>').join("");el.setAttribute("aria-label","Die shows "+n);};
function tumble(d){/* face flickers mid-roll, settles random */
  [110,240].forEach(ms=>setTimeout(()=>setFace(d.el,1+(Math.random()*6|0)),ms));
  setTimeout(()=>setFace(d.el,1+(Math.random()*6|0)),380);}
function heroLoop(){
  let active=false;const now=performance.now();
  for(const d of heroDiceState){
    if(!d.drag){
      if(now<d.holdUntil){/* glide/tumble where it landed */
        d.vx*=.93;d.vy*=.93;d.vr*=.9;d.x+=d.vx;d.y+=d.vy;d.rot+=d.vr;
        if(Math.abs(d.x)>155){d.x=Math.sign(d.x)*155;d.vx*=-.5;if(Math.abs(d.vx)>2)snd("click");}
        if(d.y>195){d.y=195;d.vy*=-.5;if(Math.abs(d.vy)>2)snd("click");}
        if(d.y<-105){d.y=-105;d.vy*=-.5;}
        active=true;
      }else{/* spring home to the middle */
        d.vx+=(-d.x*.05);d.vy+=(-d.y*.05);d.vx*=.84;d.vy*=.84;d.vr*=.86;
        d.x+=d.vx;d.y+=d.vy;d.rot+=(d.baseRot-d.rot)*.12+d.vr;
        if(Math.abs(d.x)+Math.abs(d.y)+Math.abs(d.vx)+Math.abs(d.vy)>.4)active=true;
        else{d.x=d.y=d.vx=d.vy=d.vr=0;d.rot=d.baseRot;}
      }
    }
    d.el.style.transform="translate("+d.x+"px,"+d.y+"px) rotate("+d.rot+"deg)";
  }
  heroRaf=active||heroDiceState.some(d=>d.drag)?requestAnimationFrame(heroLoop):0;
}
function initHeroDice(){
  heroDiceState=[...$("heroDice").querySelectorAll(".die")].map((el,i)=>{
    const d={el,x:0,y:0,vx:0,vy:0,rot:i?12:-14,baseRot:i?12:-14,vr:0,drag:false,moved:0,lx:0,ly:0,lt:0,holdUntil:0};
    el.classList.add("hero-die");el.setAttribute("role","button");el.setAttribute("aria-label","Play with the die — tap or drag");
    el.addEventListener("pointerdown",e=>{
      e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch(err){}
      d.drag=true;d.moved=0;d.lx=e.clientX;d.ly=e.clientY;d.lt=performance.now();d.vx=d.vy=d.vr=0;
      el.classList.add("grabbed");snd("click");if(!heroRaf)heroRaf=requestAnimationFrame(heroLoop);
    });
    el.addEventListener("pointermove",e=>{
      if(!d.drag)return;const now=performance.now(),dt=Math.max(1,now-d.lt);
      const dx=e.clientX-d.lx,dy=e.clientY-d.ly;
      d.x=Math.max(-155,Math.min(155,d.x+dx));d.y=Math.max(-105,Math.min(195,d.y+dy));
      d.vx=Math.max(-22,Math.min(22,dx/dt*16));d.vy=Math.max(-22,Math.min(22,dy/dt*16));
      d.rot=d.baseRot+Math.max(-28,Math.min(28,dx*1.4));d.moved+=Math.abs(dx)+Math.abs(dy);
      d.lx=e.clientX;d.ly=e.clientY;d.lt=now;
      d.el.style.transform="translate("+d.x+"px,"+d.y+"px) rotate("+d.rot+"deg)";
    });
    const release=()=>{
      if(!d.drag)return;d.drag=false;el.classList.remove("grabbed");
      if(d.moved<8){/* tap = toss up, tumble, land, spring home */
        d.vy=-10;d.vx=(Math.random()-.5)*8;d.vr=(Math.random()-.5)*24;
        d.holdUntil=performance.now()+700;tumble(d);snd("roll");
      }else{/* drop/fling = roll on the table where it lands */
        d.vr=Math.max(-26,Math.min(26,d.vx*1.6+(Math.random()-.5)*10));
        d.holdUntil=performance.now()+900;tumble(d);
        snd(Math.hypot(d.vx,d.vy)>3?"roll":"click");
      }
      if(!heroRaf)heroRaf=requestAnimationFrame(heroLoop);
    };
    el.addEventListener("pointerup",release);el.addEventListener("pointercancel",release);
    return d;
  });
}

initHeroDice();
/* ---- sound effects (synthesized) + music tracks + confetti (win only) ---- */
document.title="Hyper Vault — Let It Ride";
const slogan=document.querySelector(".vault-brand .eyebrow");if(slogan)slogan.textContent="LET IT RIDE";
let aud=null,master=null,soundOn=ls.get("vd_sound")!==false,musicOn=ls.get("vd_music")!==false,musicVol=Math.min(1,Math.max(0,ls.get("vd_music_vol")??.7));
function ensureAud(){if(!aud){aud=new(window.AudioContext||window.webkitAudioContext)();master=aud.createGain();master.gain.value=.9;master.connect(aud.destination);/* SFX bus only — music has its own GainNode */try{const b=aud.createBuffer(1,1,aud.sampleRate),src=aud.createBufferSource();src.buffer=b;src.connect(master);src.start(0);}catch(e){}}if(aud.state==="suspended")aud.resume();return aud;}
function tone(f,t,d,type,g,slide){const o=aud.createOscillator(),gn=aud.createGain();o.type=type||"triangle";o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(g||.04,t+.012);gn.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gn);gn.connect(master);o.start(t);o.stop(t+d+.05);}
function noiseHit(t,d,freq,g){const len=Math.max(1,aud.sampleRate*d|0),buf=aud.createBuffer(1,len,aud.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*(1-i/len);const src=aud.createBufferSource();src.buffer=buf;const fl=aud.createBiquadFilter();fl.type="bandpass";fl.frequency.value=freq;fl.Q.value=.8;const gn=aud.createGain();gn.gain.setValueAtTime(g,t);gn.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(fl);fl.connect(gn);gn.connect(master);src.start(t);}
const sndLast={},SND_MIN={click:120,roll:520,bank:250,bust:400,good:250,win:500};
function snd(kind){if(!soundOn)return;
 /* Throttle: dice spam used to stack dozens of noise nodes and choke
    the shared context, interrupting music. SFX never touches the
    music element or its gain — worst case a click is skipped. */
 const now=performance.now();if(now-(sndLast[kind]||0)<(SND_MIN[kind]||200))return;sndLast[kind]=now;
 try{ensureAud();const t=aud.currentTime+.01;
 if(kind==="roll"){for(let i=0;i<7;i++)noiseHit(t+i*.075,.05,1400+Math.random()*1600,.05);noiseHit(t+.55,.09,900,.07);noiseHit(t+.63,.07,700,.05);}
 else if(kind==="bank"){tone(880,t,.14,"sine",.05);tone(1318,t+.07,.2,"sine",.05);tone(1760,t+.14,.28,"sine",.035);noiseHit(t,.05,5200,.02);}
 else if(kind==="bust"){tone(196,t,.5,"sawtooth",.045,65);noiseHit(t,.35,220,.09);tone(98,t+.08,.55,"triangle",.06,49);}
 else if(kind==="click"){noiseHit(t,.045,2400,.06);tone(520,t,.07,"triangle",.03);}
 else if(kind==="good"){tone(600,t,.1,"triangle",.04);tone(800,t+.08,.16,"triangle",.04);}
 else if(kind==="win"){[523,659,784,1046].forEach((f,i)=>tone(f,t+i*.11,.3,"triangle",.045));}
}catch(e){}}
/* Tracks: menu/intro/setup = Velvet Dice (loops from app open through
   lobby/prep). In-game (phase play only) = playlist of Five Aces and a
   Gin + Ace of the Floor alternating at each track end, quieter so
   people can talk. Settings: Playlist / Five Aces only / Ace only / Off
   (persisted). NO synthesized music fallback, ever: while a track is
   still loading, or if it fails, silence. Slider is master volume
   (default 70% menu); in-game plays at 55% of it (~38% at default).
   Autoplay: attempted as soon as Velvet is ready; browsers that block
   it (iOS) start it on the first tap/click/keypress ANYWHERE. */
let musicMode="menu";
const GAME_VOL=.55;
const GAME_PREFS=["playlist","five","ace","off"];
const GAME_PREF_LABEL={playlist:"Playlist",five:"Five Aces only",ace:"Ace of the Floor only",off:"Off"};
let gamePref=GAME_PREFS.includes(ls.get("vd_game_music"))?ls.get("vd_game_music"):"playlist";
let gameIdx=0; /* 0 = Five Aces, 1 = Ace of the Floor */
/* SINGLE audio element for every track. Overlap is structurally
   impossible: switching pauses + resets this one element and swaps its
   src — there is never a second element that could keep playing.
   (The old 3-element version could fuse tracks on iOS, where pause()
   does not cancel a pending play().) */
const TRACKS=[
 {id:"velvet",url:"../../dice/velvet-dice.b64.txt?v=20261219-7",blob:null,failed:false},
 {id:"five",url:"../../dice/five-aces-and-a-gin.b64.txt?v=20261219-7",blob:null,failed:false},
 {id:"ace",url:"../../dice/ace-of-the-floor.b64.txt?v=20261219-7",blob:null,failed:false}];
const trackById=id=>TRACKS.find(t=>t.id===id);
const player=new Audio();player.preload="auto";player.loop=true;
let curId=null,manualId=null,userHold=null,playGen=0;
/* Volume goes through a WebAudio GainNode: iOS Safari ignores
   HTMLAudioElement.volume, so the slider did nothing on iPhone.
   Routing is created on the first user gesture (context must start
   from one); before that, element.volume covers desktop autoplay. */
let musicGain=null,musicSrc=null;
function applyVol(){const v=effVol();try{player.volume=v;}catch(e){}
 if(musicGain)musicGain.gain.value=v;}
function ensureMusicGain(){try{ensureAud();
 if(!musicGain){musicGain=aud.createGain();musicSrc=aud.createMediaElementSource(player);
  musicSrc.connect(musicGain);musicGain.connect(aud.destination);}
 if(aud.state==="suspended")aud.resume();applyVol();}catch(e){}}
/* Tracks ship as base64 text (binary push route unavailable); decode to
   Blob URLs. Velvet loads first so the intro starts ASAP; the in-game
   tracks fetch after it settles (or immediately if a game starts). */
function loadB64(track){return fetch(track.url).then(r=>{if(!r.ok)throw 0;return r.text();})
 .then(t=>{const bin=atob(t.replace(/\s/g,"")),bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  track.blob=URL.createObjectURL(new Blob([bytes],{type:"audio/mpeg"}));updateMusic();})
 .catch(()=>{track.failed=true;updateMusic();});}
let gameTracksLoading=false;
function loadGameTracks(){if(gameTracksLoading)return;gameTracksLoading=true;
 loadB64(trackById("five"));loadB64(trackById("ace"));}
loadB64(trackById("velvet")).then(loadGameTracks,loadGameTracks);
const effVol=()=>musicVol*(musicMode==="game"?GAME_VOL:1);
function desiredId(){if(manualId)return manualId;
 if(musicMode!=="game")return "velvet";
 if(gamePref==="off")return null;
 return gamePref==="ace"?"ace":gamePref==="five"?"five":(gameIdx?"ace":"five");}
function setMusicMode(m){if(musicMode!==m){musicMode=m;manualId=null;
 if(m==="game")loadGameTracks();updateMusic();syncPlayerUI();}}
function wantMusic(){return soundOn&&musicOn&&!document.hidden&&!userHold&&desiredId()!==null;}
const SVG_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor"/></svg>';
const SVG_PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5.5" width="3.6" height="13" rx="1.2" fill="currentColor"/><rect x="13.9" y="5.5" width="3.6" height="13" rx="1.2" fill="currentColor"/></svg>';
const SVG_SPK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5H4z" fill="currentColor"/><path d="M16 9c1.2 1.7 1.2 4.3 0 6M18.5 6.8c2.3 3.1 2.3 7.3 0 10.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const SVG_MUTE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5H4z" fill="currentColor"/><path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
function syncPlayerUI(){const playing=!player.paused&&!player.ended;
 const b=$("muPlay");if(b){b.innerHTML=playing?SVG_PAUSE:SVG_PLAY;
  b.setAttribute("aria-label",playing?"Pause music":"Play music");}
 const m=$("muMute");if(m){m.innerHTML=soundOn?SVG_SPK:SVG_MUTE;
  m.setAttribute("aria-label",soundOn?"Mute music":"Unmute music");}
 const gr=$("muGameRow");if(gr)gr.classList.toggle("hide",musicMode!=="game");
 const pct=Math.round(musicVol*100),sl=$("muVol"),pc=$("muPct");
 if(sl&&document.activeElement!==sl)sl.value=pct;
 if(pc)pc.textContent=pct+"%";}
function updateMusic(){if(musicGain&&aud&&aud.state==="suspended")aud.resume().catch(()=>{});const want=desiredId(),track=want?trackById(want):null;
 if(track&&track.blob&&(curId!==want||!player.src)){
  /* pause + reset BEFORE swapping src: the old track cannot bleed
     into the new one, and any pending play() is invalidated. */
  playGen++;player.pause();try{player.currentTime=0;}catch(e){}
  curId=want;player.src=track.blob;
  player.loop=want==="velvet"&&!manualId||(musicMode==="game"&&gamePref!=="playlist"&&!manualId);
  player.load();}
 applyVol();
 if(!wantMusic()||!track||!track.blob){if(!player.paused)player.pause();syncPlayerUI();return;}
 if(player.paused){const g=++playGen;
  const pr=player.play();
  if(pr&&pr.then)pr.then(()=>{/* a pause/stop/switch during the pending
      play() must win (iOS may start playback anyway) */
    if(g!==playGen||!wantMusic())player.pause();syncPlayerUI();})
   .catch(()=>{syncPlayerUI();/* autoplay blocked: silent, retry on first tap anywhere */});}
 syncPlayerUI();}
player.addEventListener("playing",()=>{if(!wantMusic())player.pause();syncPlayerUI();});
player.addEventListener("pause",syncPlayerUI);
player.addEventListener("ended",()=>{if(player.loop)return;
 /* clean hand-off: advance, then updateMusic pauses/resets + swaps src */
 if(manualId)manualId=TRACKS[(TRACKS.findIndex(t=>t.id===manualId)+1)%TRACKS.length].id;
 else if(musicMode==="game"&&gamePref==="playlist")gameIdx=1-gameIdx;
 updateMusic();});
updateMusic(); /* autoplay attempt on load (fires again when Velvet is ready) */
function setMusicVol(v){musicVol=Math.min(1,Math.max(0,v));ls.set("vd_music_vol",musicVol);
 applyVol();syncPlayerUI();
 const s2=$("musicVol");if(s2&&document.activeElement!==s2)s2.value=Math.round(musicVol*100);}
/* ---- corner music button + tucked popover controls ----
   Menu: volume + mute only. In-game: pause + next track appear too. */
$("muPlay").onclick=()=>{ensureMusicGain();
 if(!player.paused&&!userHold){userHold="pause";playGen++;player.pause();}
 else{userHold=null;if(!soundOn){soundOn=true;ls.set("vd_sound",true);soundLabel();}
  if(!musicOn){musicOn=true;ls.set("vd_music",true);}
  if(musicMode==="game"&&gamePref==="off"&&!manualId)manualId="five";}
 updateMusic();};
$("muNext").onclick=()=>{ensureMusicGain();userHold=null;
 if(!soundOn){soundOn=true;ls.set("vd_sound",true);soundLabel();}
 if(!musicOn){musicOn=true;ls.set("vd_music",true);}
 /* in-game next swaps Five Aces <-> Ace of the Floor */
 const base=(curId==="five"||curId==="ace")?curId:(desiredId()==="ace"?"ace":"five");
 manualId=base==="five"?"ace":"five";
 loadGameTracks();updateMusic();};
$("muVol").addEventListener("input",e=>{ensureMusicGain();setMusicVol(e.target.value/100);});
$("muMute").onclick=()=>{soundOn=!soundOn;ls.set("vd_sound",soundOn);soundLabel();
 if(soundOn)ensureMusicGain();updateMusic();};
syncPlayerUI();
document.addEventListener("visibilitychange",updateMusic);
function soundLabel(){$("soundToggle").classList.toggle("off",!soundOn);syncPlayerUI();}
soundLabel();
$("soundToggle").onclick=e=>{e.stopPropagation();const pop=$("musicPop"),open=pop.classList.toggle("hide")===false;
 $("soundToggle").setAttribute("aria-expanded",open);syncPlayerUI();};
document.addEventListener("pointerdown",e=>{const pop=$("musicPop");
 if(!pop.classList.contains("hide")&&!pop.contains(e.target)&&e.target.closest("#soundToggle")===null){
  pop.classList.add("hide");$("soundToggle").setAttribute("aria-expanded","false");}},{passive:true});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$("musicPop").classList.add("hide");
 $("soundToggle").setAttribute("aria-expanded","false");}});
const cv=$("fx"),cx=cv.getContext("2d");let parts=[],raf=0;
function fit(){cv.width=innerWidth;cv.height=innerHeight;}addEventListener("resize",fit);fit();
function burst(n){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=3+Math.random()*8;parts.push({x:innerWidth/2,y:innerHeight/3,vx:Math.cos(a)*v,vy:Math.sin(a)*v-4,l:60+Math.random()*40,c:["#ffbf3c","#f6f5f1","#8b92a8"][i%3],s:4+Math.random()*5});}if(!raf)raf=requestAnimationFrame(tick);}
function tick(){cx.clearRect(0,0,cv.width,cv.height);parts=parts.filter(p=>p.l>0);for(const p of parts){p.x+=p.vx;p.y+=p.vy;p.vy+=.35;p.l--;cx.globalAlpha=Math.min(1,p.l/30);cx.fillStyle=p.c;cx.fillRect(p.x,p.y,p.s,p.s*1.4);}raf=parts.length?requestAnimationFrame(tick):0;if(!raf)cx.clearRect(0,0,cv.width,cv.height);}

/* ---- shared render ---- */
function setDice(el,g){
  if(g.rolling){el.classList.add("shk");if(!el._iv){const f=()=>{el.innerHTML=dieHTML(1+Math.random()*6|0)+dieHTML(1+Math.random()*6|0);};f();el._iv=setInterval(f,90);}return;}
  if(el._iv){clearInterval(el._iv);el._iv=null;}el.classList.remove("shk");
  el.innerHTML=dieHTML(g.dice[0])+dieHTML(g.dice[1]);
  if(el._rid!==g.rollId){el._rid=g.rollId;if(g.rollId>0){el.classList.remove("land");void el.offsetWidth;el.classList.add("land");}}
}
function setBank(el,g){const dead=g.roundOver&&g.endKind==="bust",v=dead?"0":String(g.bank);if(el.textContent!==v){el.textContent=v;el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop");}el.classList.toggle("dead",dead);}
const ranked=g=>[...g.players].sort((a,b)=>b.score-a.score);
const invite=code=>(/^https?:$/.test(location.protocol)&&location.hostname!=="localhost"?location.origin+location.pathname:"https://hyperwumpus.github.io/labs/hyper-vault-v2/")+"?room="+code+(qs.get("net")==="local"?"&net=local":"");
const MEDAL=["🥇","🥈","🥉"];
const SVG_CROWN='<svg class="crown" viewBox="0 0 24 24" aria-label="Host" role="img"><path d="M3 18h18M4 17l-1.2-8.2L8 12l4-6.5L16 12l5.2-3.2L20 17z" fill="currentColor"/></svg>';
function canBank(g,p){return g.phase==="play"&&!g.roundOver&&!g.rolling&&!g.paused&&!p.banked&&!p.sit&&!p.sittingOut&&p.on&&g.rollCount>=1;}
function scoreList(g,meId,hostView){
  let h="";const rk=ranked(g);
  // Host sees roll order (drag ☰ to rearrange); everyone else sees ranked scores.
  (hostView?g.players:rk).forEach(p=>{const i=rk.indexOf(p),isR=g.phase==="play"&&g.roller===p.id&&!g.roundOver&&!p.banked&&!p.sit;
   h+=`<li data-pid="${p.id}" class="${p.on?"":"off "}${isR?"roller":""}">`
   +(hostView?`<button class="grip" aria-label="Drag to reorder ${esc(p.name)}">☰</button>`:"")
   +`<span class="rk">${p.score>0&&i<3?MEDAL[i]:i+1}</span><span class="nm">${esc(p.name)}${(g.offline?(g.tableHostId||g.hostId)===p.id:p.host)?" "+SVG_CROWN:""}</span>`
   +(g.phase==="play"?(p.sittingOut?'<span class="badge">sitting out</span>':!p.on?'<span class="badge">away</span>':p.sit?'<span class="badge">next round</span>':p.banked?'<span class="badge ok">BANKED</span>':isR?'<span class="badge">rolling</span>':""):"")
   +(g.phase==="play"&&chasing(g,p)&&!p.banked&&!p.sit&&!p.sittingOut&&!g.roundOver?`<span class="badge chase${g.rollCount>=4?" hot":""}">${g.rollCount>=4?"1.5× NOW":"1.5× after roll 4"}</span>`:"")
   +`<span class="sc">${p.score}</span>`
   +(hostView&&(p.local||g.offline)&&canBank(g,p)?`<button class="x bk" aria-label="Bank for ${esc(p.name)}" data-b="${p.id}">BANK</button>`:"")
   +(hostView&&(p.id!==meId||g.offline)?`<button class="x" aria-label="Manage ${esc(p.name)}" data-k="${p.id}">•••</button>`:"")+`</li>`;});
  return h;
}
function roundPips(g){let h="";for(let i=1;i<=g.rounds;i++)h+=`<i class="${i<g.round?"d":i===g.round&&g.phase==="play"?"c":""}"></i>`;return h;}
let prev=null;
function fxFromState(g,meId){
  const p=prev;prev=JSON.parse(JSON.stringify(g));if(!p)return;
  if(g.rolling&&!p.rolling)snd("roll");
  if(!g.rolling&&p.rolling&&g.lastRoll){const t=g.lastRoll.txt;if(/SEVEN!/.test(t))snd("bust");else if(/DOUBLES|LUCKY/.test(t))snd("good");}
  if(g.bankEvt&&(!p.bankEvt||g.bankEvt.n!==p.bankEvt.n))snd("bank");
  if(g.phase==="over"&&p.phase!=="over"){snd("win");burst(110);}
}

/* ---- game rules (host only) ---- */
let R=null,G=null,ROLE=null,roundTimer=null,rollTimer=null,rollVersion=0,override=false,lastRoller=null,pickA=0,pickB=0,dragLi=null;
const newState=code=>({code,hostId:null,rev:0,phase:"lobby",mode:"real",rounds:10,round:1,rollCount:0,bank:0,dice:[1,1],rollId:0,rolling:false,roller:null,roundOver:false,endKind:null,msg:"",lastRoll:null,bankEvt:null,players:[],dropped:{},comeback:true,chase:[]});
const findP=id=>G.players.find(p=>p.id===id), act=()=>G.players.filter(p=>p.on&&!p.sittingOut);
/* Drop-out/rejoin: points are saved under the player's name in G.dropped
   (persisted with the host game in localStorage) and restored on rejoin. */
const nameKey=n=>String(n||"").trim().toLowerCase();
const nameTaken=(n,exceptId)=>!!G&&G.players.some(p=>p.id!==exceptId&&nameKey(p.name)===nameKey(n));
function newPlayer(p,g){p.score=0;g.dropped=g.dropped||{};const k=nameKey(p.name);
  const dup=g.players.some(x=>x.id!==p.id&&nameKey(x.name)===k);
  if(!dup&&g.dropped[k]>0){p.score=g.dropped[k];delete g.dropped[k];setTimeout(()=>toast(p.name+" rejoined — "+p.score+" pts restored"),0);}
  const mid=g.phase==="play"&&g.rollCount>0&&!g.roundOver;p.banked=mid;p.sit=mid;if(!g.roller)g.roller=p.id;}
function nextRoller(){const n=G.players.length;if(!n)return null;const cur=G.players.findIndex(p=>p.id===G.roller);for(let k=1;k<=n;k++){const p=G.players[(cur+k+n)%n];if(p.on&&!p.banked&&!p.sit&&!p.sittingOut)return p.id;}return null;}
function checkAll(){if(G.phase!=="play"||G.roundOver||G.rollCount<1)return;const a=act().filter(p=>!p.sit);if(a.every(p=>p.banked))endRound("all");}
/* Last 3 rounds: anyone at 60% of the leader or less can bank 1.5x, but only
   after surviving roll 4 (when a seven busts). Set at round start so banking
   order can't change who qualifies. Simulated: far-behind last place 9% -> 14%. */
const COME=1.5,lateRounds=g=>g.phase==="play"&&g.rounds-g.round<3;
const chasing=(g,p)=>!!(g.chase&&g.chase.includes(p.id));
const worth=(g,p)=>chasing(g,p)&&g.rollCount>=4?Math.round(g.bank*COME):g.bank;
function setChase(){const top=Math.max(0,...G.players.map(p=>p.score));G.chase=G.comeback!==false&&lateRounds(G)&&top>0?G.players.filter(p=>p.score<=top*.6).map(p=>p.id):[];}
function chaseLine(g){if(!lateRounds(g)||g.roundOver)return"";const rk=ranked(g).filter(p=>!p.sittingOut),a=rk[0],b=rk[1];if(!a||!b||a.score<=0)return"";const left=g.rounds-g.round+1,when=left===1?"FINAL ROUND":left+" ROUNDS LEFT";
  const inn=rk.filter(p=>p!==a&&!p.banked&&!p.sit&&p.score+worth(g,p)>a.score);if(inn.length)return when+" · "+inn.map(p=>p.name).join(" & ")+" can take the lead right now!";
  return when+" · "+b.name+" is "+(a.score-b.score)+" behind "+a.name;}
function resetRound(){G.history=[];G.paused=false;G.rollCount=0;G.bank=0;G.roundOver=false;G.endKind=null;G.lastRoll=null;G.rolling=false;G.players.forEach(p=>{p.banked=false;p.sit=!!(p.sittingOut||!p.on);});if(!G.players.some(p=>p.id===G.roller&&p.on&&!p.sit))G.roller=nextRoller();setChase();G.msg="Round "+G.round+": roll!";}
function startGame(){if(ROLE!=="host"||act().length<2){toast("Add at least two players to start.");return}clearTimeout(roundTimer);rollVersion++;G.history=[];G.dropped={};G.players.forEach(p=>p.score=0);G.phase="play";G.round=1;resetRound();const r=findP(G.roller);if(!r||!r.on)G.roller=nextRoller();R.update();}
function endRound(kind){if(!G||G.roundOver)return;G.roundOver=true;G.endKind=kind;G.msg=kind==="bust"?"SEVEN! Unbanked players lose the round":"Everyone banked!";clearTimeout(roundTimer);roundTimer=setTimeout(nextRound,6500);R.update();}
function nextRound(){clearTimeout(roundTimer);if(!G||G.phase!=="play"||!G.roundOver||G.paused)return;G.round++;if(G.round>G.rounds){G.phase="over";G.msg="Game over";R.update();return;}resetRound();R.update();}
function rememberRoll(){const copy=JSON.parse(JSON.stringify(G));delete copy.history;G.history=G.history||[];G.history.push(copy);if(G.history.length>12)G.history.shift();}
function doRoll(){if(G.phase!=="play"||G.roundOver||G.rolling||G.paused)return;const f=window.__force&&window.__force.length?window.__force.shift():null;
  const a=f?f[0]:1+(Math.random()*6|0),b=f?f[1]:1+(Math.random()*6|0);rememberRoll();const version=++rollVersion,code=G.code;G.rollId++;G.rolling=true;G.msg="Rolling…";R.update();clearTimeout(rollTimer);rollTimer=setTimeout(()=>{if(G&&G.code===code&&version===rollVersion)resolveRoll(a,b)},window.__fast?10:700);}
function resolveRoll(a,b){if(!G||G.phase!=="play"||G.roundOver)return;G.rolling=false;G.dice=[a,b];const s=a+b;G.rollCount++;let txt,bust=false;
  if(G.rollCount<=3){if(s===7){G.bank+=70;txt="LUCKY 7! +70";}else{G.bank+=s;txt="+"+s;}}
  else if(s===7){bust=true;txt="SEVEN!";}else if(a===b){G.bank*=2;txt="DOUBLES! Bank ×2";}else{G.bank+=s;txt="+"+s;}
  G.lastRoll={a,b,s,txt};G.msg=txt;if(bust){endRound("bust");return;}G.roller=nextRoller();checkAll();if(!G.roundOver)R.update();}
function bankPlayer(id){const p=findP(id);if(!p||!canBank(G,p))return;p.banked=true;const got=worth(G,p),boost=got>G.bank;p.score+=got;G.msg=p.name+(boost?" comeback bank! +":" banked ")+got;G.bankEvt={n:(G.bankEvt?G.bankEvt.n:0)+1,id,amt:got};if(G.roller===id)G.roller=nextRoller();checkAll();if(!G.roundOver)R.update();}
const face=n=>Number.isInteger(n)&&n>=1&&n<=6;
function onAct(id,a,d){
  if(!G||G.paused)return;
  if(d&&(d.round!==undefined&&d.round!==G.round||d.rollId!==undefined&&d.rollId!==G.rollId))return;
  if(a==="bank")bankPlayer(id);
  else if(a==="roll"){if(d&&(d.round!==undefined&&d.round!==G.round||d.rollId!==undefined&&d.rollId!==G.rollId))return;const rp=findP(id);if(G.roller!==id||!rp||!rp.on||rp.sittingOut||rp.banked||rp.sit||G.phase!=="play"||G.roundOver||G.rolling||G.paused)return;
    if(G.mode==="real"){const x=+(d&&d.a),y=+(d&&d.b);if(!face(x)||!face(y))return;rememberRoll();G.rollId++;resolveRoll(x,y);}else doRoll();}
}
function onPresence(){if(!G)return;if(G.phase==="play")G.players.forEach(p=>{if(!p.on&&!p.banked)p.sit=true});const r=findP(G.roller);if(!r||!r.on||r.banked||r.sit||r.sittingOut)G.roller=nextRoller();checkAll();}
function onRemove(p){if(p.score>0){G.dropped=G.dropped||{};G.dropped[nameKey(p.name)]=p.score;}if(G.roller===p.id)G.roller=nextRoller();checkAll();}

/* ---- start / join ---- */
function hostStart(name,o){o=o||{};clearTimeout(roundTimer);clearTimeout(rollTimer);rollVersion++;ROLE="host";prev=null;
  R=Room.host({game:"vd",name,offline:o.offline,saved:o.saved,keepPresence:o.keepPresence,newState,newPlayer,onAct,onPresence,onRemove,
    onChange:g=>{G=g;renderAll();},onResume:g=>{g.history=g.history||[];g.rolling=false;g.paused=false;g.players.forEach(p=>p.sittingOut=!!p.sittingOut);},onFail:toast,
    onDemote:newId=>{const code=G.code,meName=(findP(R.me.id)||{}).name||name,myId=R.me.id,newName=(findP(newId)||{}).name||"They";
      clearTimeout(roundTimer);clearTimeout(rollTimer);rollVersion++;
      R.demote();toast(newName+" is host now — you're a regular player.");
      playerStart(code,meName,{id:myId});},
    onTransferFail:()=>toast("Transfer didn't go through — you're still host. Make sure their phone has the game open.")});
  G=R.G;if(o.offline&&!o.saved)G.mode="virtual";$("lQrBox").replaceChildren();$("lQrBox").classList.add("hide");lastRoller=null;override=false;pickA=pickB=0;renderTV.q=0;
  if(o.saved){onPresence();if(G.roundOver)roundTimer=setTimeout(nextRound,6500);R.update();
    if(o.keepPresence){R.T.send({t:"hostack",id:R.me.id});
      setTimeout(()=>{if(ROLE==="host"&&R){R.T.send({t:"hostack",id:R.me.id});R.update();}},1500);}}
  show("game");}
function playerStart(code,name,o){o=o||{};ROLE="player";prev=null;if(!o.id)G=null;$("jMsg").textContent="Connecting…";
  R=Room.join({game:"vd",code,name,id:o.id,onState:g=>{G=g;if($("game").classList.contains("hide"))show("game");renderAll();},
    onHandoff:g=>{const myId=R.me.id,myName=(g.players.find(p=>p.id===myId)||{}).name||name;
      R.close();ls.set("vd_name",myName);
      hostStart(myName,{saved:{id:myId,G:g},keepPresence:true});
      toast("You're the host now");},
    onFail:m=>$("jMsg").textContent=m,onKick:()=>leaveLocal("You were removed."),onClosed:()=>leaveLocal("The host closed the room.")});}
function tvStart(code){ROLE="tv";prev=null;G=null;$("jMsg").textContent="Connecting…";
  R=Room.tv({game:"vd",code,onState:g=>{G=g;if($("tv").classList.contains("hide"))show("tv");renderAll();},onFail:m=>$("jMsg").textContent=m,onClosed:()=>leaveLocal("Room closed.")});}
function leaveLocal(msg){document.querySelectorAll(".dice").forEach(el=>{clearInterval(el._iv);el._iv=null});clearTimeout(roundTimer);clearTimeout(rollTimer);rollVersion++;if(R)R.close&&R.close();R=null;G=null;ROLE=null;prev=null;$("options").close();setMusicMode("menu");show("home");refreshResume();if(msg)toast(msg);}

function drawQr(element,url){
 try{const qr=qrcode(0,"M");qr.addData(url);qr.make();element.innerHTML=qr.createSvgTag(5);element.setAttribute("aria-label","Scan to join this table");}
 catch{element.textContent="Use the room code above to join."}
}
/* ---- render ---- */
function renderAll(){setMusicMode(G&&G.phase==="play"?"game":"menu");if(!G)return;fxFromState(G,R&&R.me.id);if(ROLE==="tv")renderTV();else renderGame();}
function buildPicks(){const f=(w)=>[1,2,3,4,5,6].map(n=>`<button aria-label="Die ${w==="a"?1:2}, ${n}" class="pk" data-w="${w}" data-n="${n}">${dieHTML(n)}</button>`).join("");$("eA").innerHTML=f("a");$("eB").innerHTML=f("b");}
buildPicks();
function paintPicks(){document.querySelectorAll(".pk").forEach(b=>b.classList.toggle("sel",+b.dataset.n===(b.dataset.w==="a"?pickA:pickB)));$("eOk").disabled=!(pickA&&pickB);}
function renderGame(){
  const g=G,me=g.players.find(p=>p.id===R.me.id);if(!me)return;const host=ROLE==="host",off=!!g.offline;
  $("gName").textContent=off?"Shared table":me.name;$("gScore").textContent=off?"":me.score+" pts";$("gScore").classList.toggle("hide",off);
  const lob=g.phase==="lobby",pl=g.phase==="play",ov=g.phase==="over";
  $("lobby").classList.toggle("hide",!lob);$("play").classList.toggle("hide",!pl);$("over").classList.toggle("hide",!ov);
  if(lob){$("lNet").classList.toggle("hide",off);$("lCode").textContent=g.code;$("lHost").classList.toggle("hide",!host);$("lWait").classList.toggle("hide",host);
    $("lTv").replaceChildren(document.createTextNode("Optional large screen · "));const display=document.createElement("a");display.href=HERE+"?tv="+g.code+(qs.get("net")==="local"?"&net=local":"");display.target="_blank";display.rel="noopener";display.textContent="Open scoreboard";$("lTv").append(display);
    document.querySelectorAll("#lRounds button").forEach(b=>b.classList.toggle("on",+b.dataset.r===g.rounds));
    document.querySelectorAll("#lCome button").forEach(b=>b.classList.toggle("on",(b.dataset.c==="1")===(g.comeback!==false)));
    document.querySelectorAll("#lMode button").forEach(b=>b.classList.toggle("on",b.dataset.m===g.mode));
    $("lModeNote").textContent=g.mode==="real"?"Use two physical dice. The current roller enters both faces here.":"Tap Roll on your turn. This screen supplies both dice.";
    $("lStart").disabled=g.players.filter(p=>p.on&&!p.sittingOut).length<2;}
  if(pl){
    if(g.roller!==lastRoller){lastRoller=g.roller;override=false;pickA=pickB=0;}
    const rp=g.players.find(p=>p.id===g.roller),real=g.mode==="real";
    $("pRound").textContent="ROUND "+g.round+" / "+g.rounds;$("pPips").innerHTML=roundPips(g);setBank($("pBank"),g);setDice($("pDice"),g);
    const m=$("pMsg");m.textContent=g.paused?"Table paused by host":g.msg;m.className="msg"+(g.roundOver&&g.endKind==="bust"?" bad":(g.lastRoll&&/DOUBLES|LUCKY/.test(g.lastRoll.txt))||g.roundOver?" good":"");
    const mine=rp&&(rp.id===me.id||(host&&(rp.local||override)));
    const myTurn=!!mine&&!rp.banked&&!rp.sit&&!g.roundOver&&!g.rolling&&!g.paused;
    $("pRoll").classList.toggle("hide",!(myTurn&&!real));$("pRoll").textContent=rp&&rp.id!==me.id?"ROLL for "+rp.name:"ROLL";
    $("pEntry").classList.toggle("hide",!(myTurn&&real));
    $("eWho").textContent=(rp?rp.name:"Player")+" · enter both dice";
    $("nextRoundBtn").classList.toggle("hide",!(host&&g.roundOver));
    const hint=$("rollHint"),danger=!g.paused&&!g.roundOver&&g.rollCount>=3;
    hint.className="rule-hint"+(danger?" danger":!g.paused&&!g.roundOver&&!g.rolling?" safe":"");
    if(g.paused)hint.textContent="The host can resume from Settings (⚙).";
    else if(g.roundOver)hint.textContent="The next round begins shortly.";
    else if(g.rollCount<3){const left=3-g.rollCount;hint.innerHTML='<span class="safe-pips" aria-hidden="true">'+[1,2,3].map(i=>'<i class="'+(i<=left?"on":"")+'"></i>').join("")+'</span><span class="hint-big">SAFE · '+left+' safe '+(left===1?"roll":"rolls")+' left</span><span class="hint-sub">A seven adds 70 — no bust yet</span>';}
    else hint.innerHTML='<span class="hint-big">⚠ LET IT RIDE?</span><span class="hint-sub">Roll '+(g.rollCount+1)+' — a SEVEN ends the round! Doubles double the pot.</span>';
    $("pBank").classList.toggle("danger",danger);
    {let cl=$("chaseLine");if(!cl){cl=document.createElement("div");cl.id="chaseLine";cl.className="chase-line";$("pMsg").before(cl);}const tx=chaseLine(g);cl.textContent=tx;cl.classList.toggle("hide",!tx);}
paintPicks();
    // BANK button: my own bank, unless the one phone is passed around (then BANK sits next to each name)
    const bb=$("pBankBtn");bb.classList.toggle("hide",off||me.banked||me.sit);const can=canBank(g,me);bb.disabled=!can;
    bb.textContent=me.sit?"JOINS NEXT ROUND":me.banked?"BANKED ✓":g.roundOver?"ROUND OVER":g.rollCount<1?"WAIT FOR 1ST ROLL":"BANK "+worth(g,me);
    $("pWait").textContent=!myTurn&&rp&&!rp.banked&&!rp.sit&&!g.roundOver&&!g.rolling?(real?"Waiting for "+rp.name+" to roll their dice":"Waiting for "+rp.name+" to roll"):"";
    $("hRoll").classList.toggle("hide",!(host&&rp&&!rp.banked&&!rp.sit&&rp.id!==me.id&&!rp.local&&!override&&!g.roundOver));$("hRoll").textContent="Enter roll for "+(rp?rp.name:"them");}
  if(ov){const rk=ranked(g),top=rk[0]?rk[0].score:0;$("oWin").textContent=rk.filter(p=>p.score===top).map(p=>p.name).join(" & ")+" · "+top;$("oAgain").classList.toggle("hide",!host);}
  $("scoreHint").textContent=host?"Roll order · drag ☰ to rearrange":off&&pl?"Tap Bank beside your name":"Saved points";if(!dragLi)$("gScores").innerHTML=scoreList(g,me.id,host);
  $("hostTools").classList.toggle("hide",!(host&&pl));
}
function renderTV(){const g=G;$("tRound").textContent=g.phase==="lobby"?"Lobby":g.phase==="over"?"Final":"Round "+g.round+" / "+g.rounds;
  $("tLobby").classList.toggle("hide",g.phase!=="lobby");$("tPlay").classList.toggle("hide",g.phase!=="play");$("tOver").classList.toggle("hide",g.phase!=="over");
  if(g.phase==="lobby"){$("tCode").textContent=g.code;$("tUrl").textContent=location.host+location.pathname;if(!renderTV.q){renderTV.q=1;drawQr($("tQr"),invite(g.code));}}
  if(g.phase==="play"){setBank($("tBank"),g);setDice($("tDice"),g);const m=$("tMsg"),danger=!g.paused&&!g.roundOver&&g.rollCount>=3;m.textContent=g.paused?"Table paused by host":danger?g.msg+" · ⚠ LET IT RIDE? A seven ends the round!":g.msg;m.className="msg"+(g.roundOver&&g.endKind==="bust"||danger?" bad":"");$("tBank").classList.toggle("danger",danger);}
  if(g.phase==="over"){const rk=ranked(g),top=rk[0]?rk[0].score:0;$("tWin").textContent=rk.filter(p=>p.score===top).map(p=>p.name).join(" & ")+" · "+top;}
  $("tScores").innerHTML=scoreList(g,null,false);}

/* Host controls keep scores while people step away. */
function sheet(title){
  $("sheetTitle").textContent=title;
  const body=$("optionsBody");body.replaceChildren();
  if(!$("options").open)$("options").showModal();
  return body;
}
function actionButton(body,label,fn,disabled=false,danger=false,cls=""){
 const button=document.createElement("button");button.className="btn"+(danger?" danger":"")+(cls?" "+cls:"");
 if(cls==="make-host")button.innerHTML=SVG_CROWN+"<span>"+esc(label)+"</span>";else button.textContent=label;
 button.disabled=disabled;button.onclick=fn;body.append(button);return button;
}
function help(body,text){const p=document.createElement("p");p.textContent=text;body.append(p);}
function undoRoll(){
 if(!G.history?.length||G.rolling)return;
 clearTimeout(roundTimer);clearTimeout(rollTimer);rollVersion++;
 const history=G.history,snapshot=history.pop(),current=G.players;
 snapshot.players=current.map(player=>{
   const before=snapshot.players.find(p=>p.id===player.id);
   return before?{...before,name:player.name,on:player.on,seen:player.seen,sittingOut:player.sittingOut,sit:!player.on||player.sittingOut||before.sit}:{...player,sit:true};
 });
 Object.assign(G,snapshot,{history,rolling:false,paused:false});
 onPresence();lastRoller=null;override=false;pickA=pickB=0;R.update();$("options").close();toast("Last roll undone, including banking since that roll.");
}
function openOptions(){
 const body=sheet("Settings");
 if(G&&!G.offline){
   const lbl=document.createElement("div");lbl.className="lbl";lbl.textContent="ROOM CODE — TV / FRIENDS";body.append(lbl);
   const code=document.createElement("div");code.className="bigcode settings-code";code.textContent=G.code;body.append(code);
   help(body,"Scan to join, or on the TV open hyperwumpus.github.io/dice → Display scores and enter this code. (Web pages can't AirPlay directly — the TV joins with the code/QR.) The game keeps running, no need to pause.");
   const qrs=document.createElement("div");qrs.className="settings-qrs";body.append(qrs);
   [["Scan to join",invite(G.code)],["TV scoreboard",HERE+"?tv="+G.code]].forEach(([label,url])=>{const w=document.createElement("div");w.className="settings-qr";const q=document.createElement("div");q.className="qr";drawQr(q,url);const c=document.createElement("div");c.className="lbl";c.textContent=label;w.append(q,c);qrs.append(w);});
   const row=document.createElement("div");row.className="row";body.append(row);
   const copyBtn=(label,text,ok)=>{const b=document.createElement("button");b.className="btn sm";b.textContent=label;b.onclick=async()=>{try{await navigator.clipboard.writeText(text);toast(ok);}catch(e){toast(text);}};row.append(b);};
   copyBtn("Copy code",G.code,"Code copied!");
   copyBtn("Copy TV link",HERE+"?tv="+G.code,"TV link copied!");
 }else if(G)help(body,"Shared-screen game — no room code or QR in this mode. To put the scoreboard on a TV or let friends join by phone, start a Connect-your-phones game from home; its Settings shows the code + QR mid-game.");
 actionButton(body,soundOn?"Sounds · On":"Sounds · Off",()=>{soundOn=!soundOn;ls.set("vd_sound",soundOn);soundLabel();if(soundOn)ensureAud();updateMusic();openOptions()});
 actionButton(body,musicOn?"Music · On":"Music · Off",()=>{musicOn=!musicOn;ls.set("vd_music",musicOn);if(musicOn&&soundOn)ensureAud();updateMusic();openOptions()});
 actionButton(body,"In-game music · "+GAME_PREF_LABEL[gamePref],()=>{gamePref=GAME_PREFS[(GAME_PREFS.indexOf(gamePref)+1)%GAME_PREFS.length];ls.set("vd_game_music",gamePref);if(soundOn&&musicOn)ensureAud();updateMusic();openOptions()});
 {const wrap=document.createElement("div");wrap.className="vol-row";
  const lab=document.createElement("label");lab.className="lbl";lab.htmlFor="musicVol";lab.textContent="MUSIC VOLUME";
  const pct=document.createElement("span");pct.className="vol-pct";pct.textContent=Math.round(musicVol*100)+"%";
  const slider=document.createElement("input");slider.type="range";slider.id="musicVol";slider.min=0;slider.max=100;slider.step=1;slider.value=Math.round(musicVol*100);slider.setAttribute("aria-label","Music volume");
  slider.oninput=()=>{ensureMusicGain();setMusicVol(slider.value/100);pct.textContent=slider.value+"%";updateMusic();};
  wrap.append(lab,slider,pct);body.append(wrap);help(body,"In-game playlist alternates Five Aces and a Gin with Ace of the Floor, quieter than the menu so you can talk over it.");}
 if(ROLE==="host"){
   if(G.phase==="play"){
    actionButton(body,G.paused?"Resume table":"Pause table",()=>{
      if(G.paused){G.paused=false;if(G.roundOver)roundTimer=setTimeout(nextRound,6500);}
      else{G.paused=true;clearTimeout(roundTimer);}
      R.update();$("options").close();
    },G.rolling);
    actionButton(body,"Undo last roll",undoRoll,!G.history?.length||G.rolling);
    help(body,"Undo also reverses points banked after that roll.");
    actionButton(body,"Start this game over",()=>{
      const confirmBody=sheet("Start over?");
      help(confirmBody,"Everyone stays at the table. Saved scores return to zero.");
      actionButton(confirmBody,"Start over",()=>{startGame();$("options").close()},act().length<2,true);
    });
   }
   help(body,"Use the ••• beside a player to make them host, sit them out, bring them back or remove them.");
   actionButton(body,"Save & return home",()=>{
     clearTimeout(roundTimer);clearTimeout(rollTimer);rollVersion++;
     G.rolling=false;G.paused=false;R.update();
     if(ROLE==="host"){R.T.send({t:"closed"});R.T.close();}
     const saved={t:Date.now(),id:R.me.id,G:JSON.parse(JSON.stringify(G))};
     R.close();ls.set("vd_host",saved);R=null;G=null;ROLE=null;prev=null;$("options").close();setMusicMode("menu");show("home");refreshResume();
   },G.rolling);
   actionButton(body,"End game & close room",()=>{
     const confirmBody=sheet("Close this table?");
     help(confirmBody,"This closes the room for everyone and clears its saved game.");
     actionButton(confirmBody,"Close table",()=>leaveLocal(),false,true);
   },false,true);
 }else actionButton(body,"Leave table",()=>{R.leave();leaveLocal()});
}
function openPlayer(id){
 const person=findP(id);if(!person)return;
 const body=sheet(person.name);
 help(body,person.on?"Connected to the table.":"Away. Their score is kept and their turn is skipped.");
 const isHost=G.offline?(G.tableHostId||G.hostId)===id:person.host;
 if(isHost)help(body,person.name+" is the host.");
 else if(G.offline)actionButton(body,"Make host",()=>{G.tableHostId=id;R.update();$("options").close();toast(person.name+" is host now");},false,false,"make-host");
 else if(person.local)help(body,person.name+" is playing on this screen (no phone of their own), so they can't take over as host.");
 else if(!person.on)help(body,"They need the game open on their phone to become host.");
 else actionButton(body,"Make host",()=>{
   const confirmBody=sheet("Make "+person.name+" host?");
   help(confirmBody,person.name+" gets all host controls (start, pause, reorder, remove) and this phone becomes a regular player. Scores and the current round carry over. Keep both phones on the game screen until it confirms — if it doesn't go through, you stay host.");
   actionButton(confirmBody,"Transfer host",()=>{
     if(R.transfer&&R.transfer(id)){$("options").close();toast("Passing host to "+person.name+"…");}
     else toast("Can't transfer right now — you're still host.");
   },false,false,"make-host");
 },false,false,"make-host");
 if(id!==R.me.id)actionButton(body,person.sittingOut?"Bring back next round":"Sit out & keep score",()=>{
    person.sittingOut=!person.sittingOut;
    person.sit=G.phase==="play";
    if(G.roller===id&&(person.sit||person.sittingOut))G.roller=nextRoller();
    checkAll();R.update();$("options").close();
 },false,false,"sit-out");
 if(!person.on&&id!==R.me.id)actionButton(body,"Use this screen for "+person.name,()=>{
   person.local=true;person.on=true;person.sittingOut=false;person.sit=G.phase==="play"&&G.rollCount>0;onPresence();R.update();$("options").close();
 });
 const rename=document.createElement("input");rename.className="inp";rename.value=person.name;rename.maxLength=12;rename.setAttribute("aria-label","Player name");body.append(rename);
 actionButton(body,"Save name",()=>{const name=rename.value.trim();if(!name)return;if(nameTaken(name,id)){toast(name+" is already at the table");return;}person.name=name;R.update();$("options").close()},false,false,"save-name");
 if(id!==R.me.id)actionButton(body,"Remove player",()=>{
    const confirmBody=sheet("Remove "+person.name+"?");
    help(confirmBody,"This removes their score from the current table. Sit out keeps it.");
    actionButton(confirmBody,"Remove player",()=>{R.kick(id);$("options").close()},false,true);
 },false,true);
}
$("closeOptions").onclick=()=>$("options").close();
$("tLeave").onclick=()=>leaveLocal();

/* ---- buttons ---- */
const send=(a,d,as)=>{if(a==="roll"||a==="bank")d={...d,round:G.round,rollId:G.rollId};return ROLE==="host"?R.act(a,d,as):R.act(a,d)};
$("pRoll").onclick=()=>{send("roll",{},G.roller);$("pRoll").classList.add("hide");};
$("eA").onclick=e=>{const b=e.target.closest(".pk");if(b){pickA=+b.dataset.n;paintPicks();}};
$("eB").onclick=e=>{const b=e.target.closest(".pk");if(b){pickB=+b.dataset.n;paintPicks();}};
$("eOk").onclick=()=>{if(!(pickA&&pickB))return;const a=pickA,b=pickB;pickA=pickB=0;send("roll",{a,b},G.roller);};
$("pBankBtn").onclick=()=>{if(!$("pBankBtn").disabled){send("bank",null,R.me.id);if(ROLE!=="host"){const me=G.players.find(p=>p.id===R.me.id);if(me){toast("Bank request sent.");}}}};
$("hRoll").onclick=()=>{override=true;renderGame();};
$("hAdd").onclick=()=>{const n=prompt("Name of the new player?");if(!n||!n.trim())return;if(nameTaken(n)){toast(n.trim()+" is already at the table");return;}R.addLocal(n);};
$("gMenu").textContent="⚙";$("gMenu").setAttribute("aria-label","Settings — room code, TV scoreboard, sounds");$("gMenu").onclick=openOptions;
$("nextRoundBtn").onclick=nextRound;
$("lStart").onclick=startGame;
$("oAgain").onclick=()=>{G.dropped={};G.players.forEach(p=>{p.score=0;p.banked=false;p.sit=false;});G.phase="lobby";G.round=1;G.paused=false;G.rollCount=0;G.bank=0;G.roundOver=false;R.update();};
$("lRounds").onclick=e=>{const b=e.target.closest("button");if(b){G.rounds=+b.dataset.r;R.update();}};
$("lCome").onclick=e=>{const b=e.target.closest("button");if(b){G.comeback=b.dataset.c==="1";R.update();}};
$("lMode").onclick=e=>{const b=e.target.closest("button");if(b){G.mode=b.dataset.m;R.update();}};
$("lAddBtn").onclick=()=>{const i=$("lAdd");if(nameTaken(i.value)){toast(i.value.trim()+" is already at the table");i.select();return;}if(R.addLocal(i.value))i.value="";i.focus();};
$("lAdd").onkeydown=e=>{if(e.key==="Enter")$("lAddBtn").onclick();};
$("gScores").onclick=e=>{const k=e.target.closest("[data-k]"),b=e.target.closest("[data-b]");if(ROLE!=="host")return;if(b)R.act("bank",null,b.dataset.b);else if(k)openPlayer(k.dataset.k);};
/* Drag ☰ to rearrange roll order (pointer events: touch + mouse). Current roller
   stays the roller; nextRoller() follows the new G.players order from there. */
$("gScores").addEventListener("pointerdown",e=>{
  const grip=e.target.closest(".grip");if(!grip||ROLE!=="host"||!G)return;
  const li=grip.closest("li[data-pid]");if(!li)return;
  e.preventDefault();dragLi=li;li.classList.add("dragging");
  try{grip.setPointerCapture(e.pointerId);}catch(err){}
});
$("gScores").addEventListener("pointermove",e=>{
  if(!dragLi)return;e.preventDefault();
  const list=$("gScores");
  for(const li of list.querySelectorAll("li[data-pid]")){
    if(li===dragLi)continue;
    const r=li.getBoundingClientRect();
    if(e.clientY<r.top+r.height/2){list.insertBefore(dragLi,li);return;}
  }
  list.appendChild(dragLi);
});
function endDrag(){
  if(!dragLi)return;dragLi.classList.remove("dragging");dragLi=null;
  if(ROLE!=="host"||!G)return;
  const ids=[...$("gScores").querySelectorAll("li[data-pid]")].map(li=>li.dataset.pid);
  const byId=Object.fromEntries(G.players.map(p=>[p.id,p]));
  if(ids.length===G.players.length&&ids.every(id=>byId[id])){
    const before=G.players.map(p=>p.id).join(",");
    G.players=ids.map(id=>byId[id]);
    if(G.players.map(p=>p.id).join(",")!==before){R.update();toast("Roll order updated");}
    else renderGame();
  }
}
$("gScores").addEventListener("pointerup",endDrag);
$("gScores").addEventListener("pointercancel",endDrag);
$("lShare").onclick=async()=>{const u=invite(G.code),t="Join my Hyper Vault dice game! Code "+G.code;try{if(navigator.share){await navigator.share({title:"Hyper Vault",text:t,url:u});return;}}catch(e){return;}try{await navigator.clipboard.writeText(t+" "+u);toast("Invite copied!");}catch(e){toast(u);}};
$("lQr").onclick=()=>{const b=$("lQrBox");b.classList.toggle("hide");if(!b.innerHTML)drawQr(b,invite(G.code));};
["pointerdown","touchend","click","keydown"].forEach(ev=>document.addEventListener(ev,()=>{try{if(soundOn&&player.paused&&!userHold){ensureMusicGain();updateMusic();}}catch(e){}},{passive:true}));

/* ---- 10-second teach: play one tiny round instead of reading rules ---- */
const TC={n:0,done:null};
function tcSay(m,cls){const e=$("tcMsg");e.innerHTML=m;e.className="tc-msg "+(cls||"");}
function tcBtns(list){$("tcBtns").replaceChildren(...list.map(([label,fn,cls])=>{const b=document.createElement("button");b.className="btn act "+(cls||"main");b.textContent=label;b.onclick=fn;return b;}));}
function tcRoll(a,b,pot,then){tcBtns([]);snd("roll");const d=$("tcDice");d.classList.add("shk");const iv=setInterval(()=>{d.innerHTML=dieHTML(1+Math.random()*6|0)+dieHTML(1+Math.random()*6|0);},90);
 setTimeout(()=>{clearInterval(iv);if(!$("teach").open)return;d.classList.remove("shk");d.innerHTML=dieHTML(a)+dieHTML(b);$("tcPot").textContent=pot;$("tcPot").classList.toggle("dead",pot===0);then();},520);}
function tcEnd(){ls.set("vd_taught",1);const f=TC.done;TC.done=null;$("teach").close();$("goTeach").classList.add("seen");if(f)f();}
function teach(done){TC.done=done||null;$("tcPot").textContent=0;$("tcPot").classList.remove("dead");$("tcDice").innerHTML=dieHTML(4)+dieHTML(2);$("tcStep").textContent="1 OF 3";tcSay("Everyone shares <b>one pot</b>. Grow it.");$("teach").showModal();
 tcBtns([["ROLL",()=>tcRoll(6,3,9,()=>{$("tcStep").textContent="2 OF 3";snd("good");tcSay("<b>+9.</b> The first three rolls are safe, and a seven is worth 70.");
  tcBtns([["ROLL",()=>tcRoll(3,4,79,()=>{$("tcStep").textContent="3 OF 3";snd("good");tcSay("<b>79 in the pot.</b> From roll four, a seven destroys it. Take it, or let it ride?","warn");
   const end=[["Got it, let's play",tcEnd]];
   tcBtns([["BANK 79",()=>{snd("bank");tcRoll(5,2,0,()=>{snd("bust");tcSay("<b>You kept 79.</b> Then a seven hit and everyone still in got nothing. Most points wins.","good");tcBtns(end);});},"bankb"],["LET IT RIDE",()=>tcRoll(4,4,158,()=>{snd("good");tcSay("<b>Doubles! The pot is 158.</b> Bank it now?","warn");
     tcBtns([["BANK 158",()=>{snd("bank");tcSay("<b>158 points.</b> Risky, and it paid off. Next time that could be a seven. Most points wins.","good");tcBtns(end);},"bankb"],["RIDE AGAIN",()=>tcRoll(6,1,0,()=>{snd("bust");tcSay("<b>SEVEN.</b> The pot is gone and you get nothing. That's the whole game: know when to stop.","bad");tcBtns(end);})]]);})]]);})]]);})]]);}
$("tcSkip").onclick=tcEnd;$("teach").addEventListener("cancel",e=>{e.preventDefault();tcEnd();});
$("goTeach").onclick=()=>teach();$("jTeach").onclick=()=>teach(()=>$("jName").focus());
const taughtThen=f=>()=>ls.get("vd_taught")||ls.get("vd_name")?f():teach(f);
if(ls.get("vd_taught"))$("goTeach").classList.add("seen");

/* ---- home / join ---- */
let jMode="join";
function openJoin(mode){jMode=mode;$("codeLabel").classList.toggle("hide",mode==="host"||mode==="solo");$("nameLabel").classList.toggle("hide",mode==="tv");show("join");$("jCode").classList.toggle("hide",mode==="host"||mode==="solo");$("jTeach").classList.toggle("hide",mode!=="join"||!!ls.get("vd_taught"));
  $("jSub").textContent=mode==="host"?"Host on this phone. Friends join with a code or an invite.":mode==="solo"?"Keep the screen in the middle. Add everyone’s name next.":mode==="tv"?"Enter the room code to show scores on this screen.":"Type the 4-letter code from your friend.";
  $("jName").classList.toggle("hide",mode==="tv");$("jGo").textContent=mode==="host"||mode==="solo"?"Create game":mode==="tv"?"Show scoreboard":"Join game";$("jName").value=ls.get("vd_name")||"";$("jMsg").textContent="";(mode==="host"||mode==="solo"?$("jName"):$("jCode")).focus();}
$("goHost").onclick=taughtThen(()=>openJoin("host"));$("goJoin").onclick=()=>openJoin("join");$("goSolo").onclick=taughtThen(()=>openJoin("solo"));$("goTv").onclick=()=>openJoin("tv");$("jBack").onclick=()=>show("home");
$("jCode").oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,"");};
$("jGo").onclick=()=>{const c=$("jCode").value.trim().toUpperCase(),n=$("jName").value.trim();
  if(jMode==="host"||jMode==="solo"){if(!n){$("jMsg").textContent="Type a name.";return;}ls.set("vd_name",n);ls.del("vd_host");hostStart(n,{offline:jMode==="solo"});return;}
  if(c.length!==4){$("jMsg").textContent="Code is 4 letters.";return;}
  if(jMode==="tv"){tvStart(c);return;}if(!n){$("jMsg").textContent="Type your name.";return;}ls.set("vd_name",n);playerStart(c,n);};
function refreshResume(){
 const saved=ls.get("vd_host"),b=$("goResume"),valid=saved&&Date.now()-saved.t<12*3600e3&&saved.G&&saved.G.phase!=="over";
 b.classList.toggle("hide",!valid);
 if(valid){b.textContent="Continue your table"+(saved.G.offline?"":" · "+saved.G.code);b.onclick=()=>hostStart(ls.get("vd_name")||"Host",{saved,offline:saved.G.offline});}
}
(function init(){
 refreshResume();
  const room=(qs.get("room")||"").toUpperCase().slice(0,4),tv=(qs.get("tv")||"").toUpperCase().slice(0,4);
  if(tv.length===4)tvStart(tv);
  else if(room){openJoin("join");$("jCode").value=room;const me=ls.get("vd_me");if(me&&me.code===room&&me.name&&!me.host)$("jName").value=me.name;$("jName").focus();}
  window.__vd={get G(){return G},get R(){return R}};
})();
