(() => {
"use strict";
const C=BlobCore,LV=BLOB_LEVELS,{W,H,PULL,POWER,HOME,R}=C;
const cv=document.getElementById("c"),g=cv.getContext("2d");
const WORLDS=[["Sprout Island","sprout","#062a30","#2d8f8c"],["Ember Island","ember","#33140c","#a4552f"],["Moon Island","moon","#15123a","#4a4a94"]];
const art=WORLDS.map(w=>{ const i=new Image(); i.src="art/"+w[1]+".webp"; return i; });
const COL=["#ff4d6d","#ff9f1c","#ffd93d","#8ce03f","#2ec27e","#2bd9d9","#4aa8ff"];
let save={stars:[],mute:false}; try{ save=Object.assign(save,JSON.parse(localStorage.getItem("blob-launch-v1")||"{}")); }catch(e){}
const store=()=>{ try{ localStorage.setItem("blob-launch-v1",JSON.stringify(save)); }catch(e){} };
const open=i=>i===0||save.stars[i-1]>0;
let screen="map",world=0,lv=0,S=null,drag=null,fx=[],msg="",msgT=0,clock=0,shake=0,endT=0,trail=[],actx,hits=[];
{ let i=0; while(i<LV.length-1&&save.stars[i]>0) i++; world=LV[i].world; }
function tone(f1,f2,d,type="sine",vol=.05,delay=0){ if(save.mute) return; try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); const t=actx.currentTime+delay,o=actx.createOscillator(),a=actx.createGain(); o.type=type; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+d); a.gain.setValueAtTime(vol,t); a.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(a).connect(actx.destination); o.start(t); o.stop(t+d); }catch(e){} }
const buzz=m=>{ try{ navigator.vibrate&&navigator.vibrate(m); }catch(e){} };
const say=(t,s=1.5)=>{ msg=t; msgT=s; };
function start(i){ lv=i; S=C.make(LV[i],i); screen="play"; drag=null; fx=[]; trail=[]; endT=0; say(LV[i].tip||"Go!",LV[i].tip?5:1.2); }
function pop(x,y,c,n=12){ for(let i=0;i<n;i++) fx.push({x,y,vx:(Math.random()-.5)*220,vy:-Math.random()*260,l:.8,c,s:2+Math.random()*3}); }
function events(){
  for(const [k,a,b,c,mid] of S.ev){
    if(k==="shoot"){ SquishCritters.call(S.flying?S.flying.ci:0,"hop",tone); buzz(10); }
    if(k==="swap") tone(400,600,.08,"triangle",.04);
    if(k==="land"){ pop(a,b,COL[c],mid?26:12); SquishCritters.call(c,"home",tone); buzz(25); say(mid?"Bullseye!":S.streak>1?S.streak+" in a row!":"Nice!"); if(mid) shake=.25; }
    if(k==="bonus") { say("3 in a row! +1 blob",2); tone(500,1000,.25,"triangle",.05,.15); }
    if(k==="away") tone(220,330,.4,"triangle",.04,.2);
    if(k==="splash"){ pop(a,HOME.y+50,"#e8fbff",16); tone(320,70,.25,"triangle",.05); say("Splash!"); }
    if(k==="rock"){ tone(180,90,.12,"square",.03); buzz(15); shake=.15; }
    if(k==="pad"){ tone(200,620,.2,"sine",.06); pop(a,b,"#b8f28a",8); }
    if(k==="warp"){ tone(700,250,.2,"sine",.05); pop(a,b,"#d9b8ff",12); }
    if(k==="wrong"){ say("Wrong color!"); tone(150,80,.2,"sawtooth",.03); buzz([20,30,20]); }
    if(k==="won"){ const n=C.stars(S); if(n>(save.stars[lv]||0)) save.stars[lv]=n; store(); [523,659,784,1046].forEach((f,i)=>tone(f,f,.3,"triangle",.05,.2+i*.12)); for(let i=0;i<5;i++) pop(60+i*60,200,COL[i],14); }
    if(k==="lost") tone(300,90,.6,"triangle",.05);
  }
  S.ev.length=0;
}
function vel(){ let dx=drag.sx-drag.x,dy=drag.sy-drag.y; const d=Math.hypot(dx,dy); if(d>PULL){dx*=PULL/d;dy*=PULL/d;} const p=POWER*Math.sqrt(S.L.G/900); return {vx:dx*p,vy:dy*p,d:Math.min(d,PULL),dx,dy}; }
function box(x,y,w,h,r,fill){ g.fillStyle=fill; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill(); }
function text(t,x,y,s,c="#fff9e7",a="center"){ g.fillStyle=c; g.font="900 "+s+"px ui-rounded,'Trebuchet MS',system-ui,sans-serif"; g.textAlign=a; g.textBaseline="middle"; g.fillText(t,x,y); }
function button(t,x,y,w,h,fn,fill="#245f4e",c="#fff9e7",s=18){ box(x-w/2,y-h/2,w,h,Math.min(22,h/2),fill); text(t,x,y+1,s,c); hits.push([x-w/2,y-h/2,w,h,fn]); }
function star(x,y,r,on){ g.fillStyle=on?"#ffce3d":"#00000033"; g.beginPath(); for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.48:r; g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q); } g.closePath(); g.fill(); }
function backdrop(w){
  g.fillStyle=WORLDS[w][3]; g.fillRect(0,0,W,H); const a=art[w];
  if(a.complete&&a.naturalWidth){ const s=Math.max(W/a.naturalWidth,H/a.naturalHeight),x=a.naturalWidth*s,y=a.naturalHeight*s; g.drawImage(a,(W-x)/2,(H-y)/2,x,y); }
  const d=WORLDS[w][2],q=g.createLinearGradient(0,0,0,H); q.addColorStop(0,d+"aa"); q.addColorStop(.3,d+"33"); q.addColorStop(1,d+"aa"); g.fillStyle=q; g.fillRect(0,0,W,H);
}
function soundButton(x,y){ button("♪",x,y,38,34,()=>{ save.mute=!save.mute; store(); if(!save.mute) tone(500,700,.1); },WORLDS[world][2]+"cc",save.mute?"#ffffff66":"#fff9e7",18); if(save.mute){ g.strokeStyle="#ff8a8a"; g.lineWidth=3; g.beginPath(); g.moveTo(x-9,y+9); g.lineTo(x+9,y-9); g.stroke(); } }
function drawMap(){
  backdrop(world); const deep=WORLDS[world][2];
  soundButton(334,31);
  text("Blob Launch",180,82,38);
  [0,3,5,2].forEach((c,i)=>SquishCritters.draw(g,105+i*50,138+Math.sin(clock*2+i)*4,19,c,1,clock,{}));
  box(30,176,300,320,24,deep+"b8");
  text(WORLDS[world][0],180,206,21);
  if(world>0) button("‹",56,206,40,40,()=>world--,"#ffffff22","#fff",26);
  if(world<2) button("›",304,206,40,40,()=>world++,"#ffffff22","#fff",26);
  for(let k=0;k<10;k++){ const i=world*10+k,x=66+(k%5)*57,y=275+Math.floor(k/5)*96,ok=open(i),n=save.stars[i]||0;
    box(x-24,y-24,48,48,15,ok?(n?"#fff4cf":"#ffce3d"):"#ffffff1c"); text(ok?String(i+1):"🔒",x,y+1,ok?20:15,"#3a2a10");
    for(let s=0;s<3;s++) star(x-15+s*15,y+36,6.5,s<n);
    if(ok) hits.push([x-26,y-26,52,70,()=>start(i)]); }
  const tot=save.stars.reduce((a,b)=>a+(b||0),0); star(150,470,9,true); text(tot+" / 90",168,471,17,"#fff9e7","left");
  let i=0; while(i<LV.length-1&&save.stars[i]>0) i++;
  button(tot?"Play level "+(i+1):"Play",180,545,210,56,()=>start(i),"#ffce3d","#3a2a10",22);
}
function drawPlay(){
  const w=LV[lv].world,deep=WORLDS[w][2]; g.save(); if(shake>0) g.translate((Math.random()-.5)*shake*26,(Math.random()-.5)*shake*26);
  backdrop(w);
  if(S.L.portals){ const p=S.L.portals; for(const [x,y] of [[p[0],p[1]],[p[2],p[3]]]){ g.fillStyle="#7b4dffaa"; g.beginPath(); g.arc(x,y,22,0,7); g.fill(); g.strokeStyle="#e5d2ff"; g.lineWidth=4; g.setLineDash([12,7]); g.lineDashOffset=-clock*30; g.beginPath(); g.arc(x,y,25,0,7); g.stroke(); g.setLineDash([]); } }
  for(const p of C.pads(S)){ box(p.x-p.w/2,p.y-5,p.w,13,7,"#3f8f3a"); box(p.x-p.w/2+4,p.y-5,p.w-8,5,3,"#b8f28a"); }
  const seats=S.L.seats;
  for(const f of S.ferries){ const y=f.y+f.bump*5;
    g.fillStyle="#7a4a2e"; g.beginPath(); g.moveTo(f.x-f.w/2-6,y); g.lineTo(f.x+f.w/2+6,y); g.lineTo(f.x+f.w/2-10,y+22); g.lineTo(f.x-f.w/2+10,y+22); g.closePath(); g.fill();
    box(f.x-f.w/2,y-4,f.w,9,4,COL[f.ci]);
    const gap=Math.min(42,(f.w-26)/(seats-1));
    for(let i=0;i<seats;i++){ const sx=f.x+(i-(seats-1)/2)*gap; if(i<f.seats) SquishCritters.draw(g,sx,y-17,15,f.ci,2,clock,{}); else { g.strokeStyle=COL[f.ci]; g.lineWidth=2.5; g.setLineDash([4,4]); g.beginPath(); g.arc(sx,y-16,12,0,7); g.stroke(); g.setLineDash([]); } }
    text(SquishCritters.names[f.ci],f.x,y+13,10); }
  for(const k of C.rocks(S)){ g.fillStyle="#5d6b73"; g.beginPath(); g.arc(k.x,k.y,k.r,0,7); g.fill(); g.strokeStyle="#2b353b"; g.lineWidth=2; g.stroke(); g.fillStyle="#ffffff33"; g.beginPath(); g.arc(k.x-6,k.y-6,6,0,7); g.fill(); }
  box(HOME.x-64,HOME.y+18,128,24,12,"#d9b77c");
  if(S.state==="play"&&!S.flying&&S.cur!=null){
    let x=HOME.x,y=HOME.y;
    if(drag){ const v=vel(); x-=v.dx*.35; y-=v.dy*.35;
      let px=HOME.x,py=HOME.y,vx=v.vx,vy=v.vy; g.fillStyle="#fff";
      for(let i=1;i<=33;i++){ const d=1/60; vy+=S.L.G*d; vx+=C.wind(S,S.time+i*d)*d; px+=vx*d; py+=vy*d; if(px<R||px>W-R) break; if(i%3===0){ g.globalAlpha=1-i/37; g.beginPath(); g.arc(px,py,3,0,7); g.fill(); } } g.globalAlpha=1;
      g.strokeStyle="#fff9e7"; g.lineWidth=3; g.beginPath(); g.moveTo(HOME.x-28,HOME.y+18); g.lineTo(x,y+8); g.lineTo(HOME.x+28,HOME.y+18); g.stroke(); }
    SquishCritters.draw(g,x,y,R+3,S.cur,drag?2:1,clock,{sq:drag?vel().d/PULL*.6:0});
  }
  if(S.next!=null&&S.next!==S.cur&&S.state==="play"){ box(272,524,66,66,20,deep+"cc"); SquishCritters.draw(g,305,550,15,S.next,1,clock,{}); text("swap",305,579,11); }
  const b=S.flying;
  if(b){ trail.push([b.x,b.y]); if(trail.length>14) trail.shift(); trail.forEach(([x,y],i)=>{ g.globalAlpha=i/40; g.fillStyle=COL[b.ci]; g.beginPath(); g.arc(x,y,R*i/14,0,7); g.fill(); }); g.globalAlpha=1;
    SquishCritters.draw(g,b.x,b.y,R,b.ci,2,clock,{sq:Math.max(-.5,Math.min(.5,-Math.abs(b.vy)/1600))}); if(b.y<-10){ g.fillStyle=COL[b.ci]; g.beginPath(); g.moveTo(b.x,56); g.lineTo(b.x-8,68); g.lineTo(b.x+8,68); g.fill(); } } else trail=[];
  for(const p of fx){ g.globalAlpha=Math.min(1,p.l*2); g.fillStyle=p.c; g.beginPath(); g.arc(p.x,p.y,p.s,0,7); g.fill(); } g.globalAlpha=1;
  g.restore();
  button("☰",28,31,38,34,()=>{ screen="map"; world=w; },deep+"cc");
  box(54,14,90,34,17,deep+"cc"); text("Blobs "+S.left,99,32,15); text(String(lv+1),180,32,20); box(216,14,90,34,17,deep+"cc"); text("Seats "+S.seatsLeft,261,32,15);
  soundButton(334,31);
  const wi=C.wind(S); if(S.L.wind||S.L.gust){ const n=Math.min(3,Math.ceil(Math.abs(wi)/55)); text("Wind "+(wi>0?"→":"←").repeat(n),180,66,15); }
  if(msgT>0&&S.state==="play") text(msg,180,616,Math.min(17,560/msg.length+4));
  if(S.state!=="play"&&endT>.6){
    const won=S.state==="won"; g.fillStyle="#0007"; g.fillRect(0,0,W,H); box(35,180,290,270,26,"#fffcf0");
    text(won?(lv===29?"You did it!":"All aboard!"):"Out of blobs",180,222,29,"#243f3b");
    if(won){ const n=C.stars(S); for(let s=0;s<3;s++) star(125+s*55,276,s===1?28:24,s<n); text(n===3?"Perfect run":"Miss "+(n===2?"once or less":"4 or fewer")+" for "+(n+1)+" stars",180,322,13,"#586b61"); }
    else text(S.seatsLeft+(S.seatsLeft===1?" seat":" seats")+" left empty",180,275,17,"#586b61");
    if(won&&lv<29) button("Next level",180,364,220,48,()=>start(lv+1),"#ffce3d","#3a2a10",20); else button(won?"All levels":"Try again",180,364,220,48,()=>won?(screen="map"):start(lv),"#ffce3d","#3a2a10",20);
    button("Replay",125,418,104,36,()=>start(lv),"#245f4e","#fff9e7",15); button("Levels",235,418,104,36,()=>{ screen="map"; world=w; },"#245f4e","#fff9e7",15);
  }
}
function draw(){ hits=[]; if(screen==="map") drawMap(); else drawPlay(); }
function fit(){ const s=Math.min(innerWidth/W,innerHeight/H),d=Math.min(3,devicePixelRatio||1); cv.style.width=W*s+"px"; cv.style.height=H*s+"px"; cv.width=Math.round(W*s*d); cv.height=Math.round(H*s*d); g.setTransform(cv.width/W,0,0,cv.height/H,0,0); }
function at(e){ const r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}; }
cv.addEventListener("pointerdown",e=>{ const p=at(e); for(const [x,y,w,h,fn] of hits.slice().reverse()) if(p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h){ tone(420,560,.06,"triangle",.03); fn(); return; }
  if(screen!=="play"||S.state!=="play"||S.flying) return; if(S.next!=null&&p.x>272&&p.x<338&&p.y>524&&p.y<590){ C.swap(S); return; }
  drag={sx:p.x,sy:p.y,x:p.x,y:p.y}; try{cv.setPointerCapture(e.pointerId);}catch(_){} SquishCritters.call(S.cur,"pick",tone); });
cv.addEventListener("pointermove",e=>{ if(drag) Object.assign(drag,at(e)); });
cv.addEventListener("pointerup",()=>{ if(!drag) return; const v=vel(); drag=null; if(v.d>25&&v.vy<0) C.shoot(S,v.vx,v.vy); });
cv.addEventListener("pointercancel",()=>drag=null);
addEventListener("resize",fit);
let last=performance.now();
function tick(now){ let dt=Math.min(.05,(now-last)/1000); last=now; clock+=dt; msgT-=dt; shake=Math.max(0,shake-dt);
  if(screen==="play"){ let t=dt; while(t>1e-6){ const h=Math.min(t,1/120); C.step(S,h); t-=h; } events(); if(S.state!=="play") endT+=dt; }
  for(const p of fx){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=600*dt; p.l-=dt; } fx=fx.filter(p=>p.l>0);
  draw(); requestAnimationFrame(tick); }
fit(); requestAnimationFrame(tick);
window.BL={start,get s(){return S},get save(){return save},map(w){screen="map";world=w;}};
})();
