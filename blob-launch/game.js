(() => {
"use strict";
const W=360,H=640,G=900,PULL=115,POWER=8.4,HOME={x:180,y:548},R=19;
const cv=document.getElementById("c"),g=cv.getContext("2d");
const art=new Image(); art.src="art/sprout.webp";
const ORDERS=[[4,250,55],[0,385,-45],[6,215,80],[2,330,-70]];   // color, deck height, speed
let ferries,queue,left,flying,drag,done,fx,state,time=0,next,seatsLeft,msg,msgT=0;
let actx;
function tone(f1,f2,d,type="sine",vol=.05,delay=0){ try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); const t=actx.currentTime+delay,o=actx.createOscillator(),a=actx.createGain(); o.type=type; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+d); a.gain.setValueAtTime(vol,t); a.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(a).connect(actx.destination); o.start(t); o.stop(t+d); }catch(e){} }
const buzz=m=>{ try{ navigator.vibrate&&navigator.vibrate(m); }catch(e){} };
function reset(){
  queue=ORDERS.slice(); ferries=[]; left=16; flying=null; drag=null; done=0; fx=[]; state="play"; seatsLeft=ORDERS.length*2; msg="Pull back and let go"; msgT=4;
  spawn(); spawn(); next=pick();
}
function spawn(){ const o=queue.shift(); if(!o) return; const [ci,y,v]=o; ferries.push({ci,y,v,x:v>0?-60:W+60,w:92,seats:[],leaving:false,bump:0}); }
function needs(){ return ferries.filter(f=>!f.leaving).flatMap(f=>Array(2-f.seats.length).fill(f.ci)); }
function pick(){ const n=needs(); return n.length?n[Math.floor(Math.random()*n.length)]:0; }
const wind=()=>done>=2?70:0;
const rock=()=>done>=1?{x:180+Math.sin(time*.9)*95,y:315,r:19}:null;
function say(t){ msg=t; msgT=1.6; }
function velocity(){ let dx=drag.sx-drag.x, dy=drag.sy-drag.y; const d=Math.hypot(dx,dy); if(d>PULL){dx*=PULL/d;dy*=PULL/d;} return {vx:dx*POWER,vy:dy*POWER,d:Math.min(d,PULL),dx,dy}; }
function shoot(vx,vy){ if(state!=="play"||flying||left<=0) return; flying={x:HOME.x,y:HOME.y,vx,vy,ci:next,bounced:0}; left--; SquishCritters.call(next,"hop",tone); buzz(10); }
function splash(x,y,c,n=14){ for(let i=0;i<n;i++) fx.push({x,y,vx:(Math.random()-.5)*220,vy:-Math.random()*260,l:.8,c,s:2+Math.random()*3}); }
function endShot(){ flying=null; if(state!=="play") return; if(left<needs().length+queue.length*2){ state="lost"; return; } next=pick(); }
function step(dt){
  time+=dt; msgT-=dt;
  for(const f of ferries){
    f.bump=Math.max(0,f.bump-dt*4);
    if(f.leaving){ f.x+=Math.sign(f.v)*260*dt; continue; }
    f.x+=f.v*dt;
    if(f.x>W-f.w/2-4&&f.v>0) f.v=-f.v;
    if(f.x<f.w/2+4&&f.v<0) f.v=-f.v;
  }
  ferries=ferries.filter(f=>!(f.leaving&&(f.x<-90||f.x>W+90)));
  const b=flying;
  if(b){
    const py=b.y;
    b.vy+=G*dt; b.vx+=wind()*dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(b.x<R){b.x=R;b.vx=Math.abs(b.vx)*.8;} if(b.x>W-R){b.x=W-R;b.vx=-Math.abs(b.vx)*.8;}
    const k=rock();
    if(k){ const dx=b.x-k.x,dy=b.y-k.y,d=Math.hypot(dx,dy); if(d<k.r+R*.8&&d>0){ const nx=dx/d,ny=dy/d,dot=b.vx*nx+b.vy*ny; if(dot<0){ b.vx=(b.vx-2*dot*nx)*.65; b.vy=(b.vy-2*dot*ny)*.65; tone(180,90,.12,"square",.03); buzz(15);} b.x=k.x+nx*(k.r+R*.8); b.y=k.y+ny*(k.r+R*.8);} }
    if(b.vy>0) for(const f of ferries){
      const deck=f.y-R*.6;
      if(!f.leaving&&py<=deck&&b.y>=deck&&Math.abs(b.x-f.x)<f.w/2){
        if(b.ci===f.ci){
          f.seats.push(b.ci); f.bump=1; seatsLeft--; splash(b.x,deck,SQ(b.ci),10); SquishCritters.call(b.ci,"home",tone); buzz(25);
          if(f.seats.length===2){ f.leaving=true; done++; say(done===1&&queue.length?"Watch the rock!":done===2&&queue.length?"Wind picking up!":"Ferry away!"); spawn(); if(seatsLeft===0) state="won"; }
          else say("One more!");
          endShot();
        } else { b.vy=-260; b.vx*=.5; b.y=deck; say("Wrong color!"); tone(150,80,.2,"sawtooth",.03); buzz([20,30,20]); }
        return;
      }
    }
    if(b.y>HOME.y+55&&b.vy>0){ splash(b.x,HOME.y+55,"#e8fbff"); tone(320,70,.25,"triangle",.05); say("Splash!"); endShot(); }
  }
  for(const p of fx){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=600*dt; p.l-=dt; }
  fx=fx.filter(p=>p.l>0);
}
const COL=["#ff4d6d","#ff9f1c","#ffd93d","#8ce03f","#2ec27e","#2bd9d9","#4aa8ff"];
const SQ=c=>COL[c];
function box(x,y,w,h,r,fill){ g.fillStyle=fill; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill(); }
function text(t,x,y,s,c="#fff9e7",a="center"){ g.fillStyle=c; g.font="900 "+s+"px ui-rounded,'Trebuchet MS',system-ui,sans-serif"; g.textAlign=a; g.textBaseline="middle"; g.fillText(t,x,y); }
function draw(){
  g.fillStyle="#2d8f8c"; g.fillRect(0,0,W,H);
  if(art.complete&&art.naturalWidth){ const s=Math.max(W/art.naturalWidth,H/art.naturalHeight),w=art.naturalWidth*s,h=art.naturalHeight*s; g.drawImage(art,(W-w)/2,(H-h)/2,w,h); }
  const shade=g.createLinearGradient(0,0,0,H); shade.addColorStop(0,"#062a30aa"); shade.addColorStop(.3,"#062a3022"); shade.addColorStop(1,"#062a3099"); g.fillStyle=shade; g.fillRect(0,0,W,H);
  for(const f of ferries){
    const y=f.y+f.bump*5;
    g.fillStyle="#7a4a2e"; g.beginPath(); g.moveTo(f.x-f.w/2-6,y); g.lineTo(f.x+f.w/2+6,y); g.lineTo(f.x+f.w/2-12,y+24); g.lineTo(f.x-f.w/2+12,y+24); g.closePath(); g.fill();
    box(f.x-f.w/2,y-4,f.w,9,4,SQ(f.ci));
    for(let i=0;i<2;i++){ const sx=f.x-22+i*44; if(f.seats[i]!==undefined) SquishCritters.draw(g,sx,y-17,15,f.ci,2,time,{}); else { g.strokeStyle=SQ(f.ci); g.lineWidth=2; g.setLineDash([4,4]); g.beginPath(); g.arc(sx,y-16,13,0,7); g.stroke(); g.setLineDash([]); } }
    text(SquishCritters.names[f.ci],f.x,y+14,10);
  }
  const k=rock(); if(k){ g.fillStyle="#5d6b73"; g.beginPath(); g.arc(k.x,k.y,k.r,0,7); g.fill(); g.fillStyle="#ffffff33"; g.beginPath(); g.arc(k.x-6,k.y-6,6,0,7); g.fill(); }
  box(HOME.x-70,HOME.y+18,140,26,13,"#d9b77c");
  if(state==="play"&&!flying){
    let x=HOME.x,y=HOME.y;
    if(drag){ const v=velocity(); x-=v.dx*.35; y-=v.dy*.35;
      let px=HOME.x,py=HOME.y,vx=v.vx,vy=v.vy; g.fillStyle="#fff";
      for(let i=1;i<=28;i++){ const d=1/60; vy+=G*d; vx+=wind()*d; px+=vx*d; py+=vy*d; if(i%3===0){ g.globalAlpha=1-i/32; g.beginPath(); g.arc(px,py,3,0,7); g.fill(); } } g.globalAlpha=1;
      g.strokeStyle="#fff9e7"; g.lineWidth=3; g.beginPath(); g.moveTo(HOME.x-28,HOME.y+18); g.lineTo(x,y+8); g.lineTo(HOME.x+28,HOME.y+18); g.stroke();
    }
    SquishCritters.draw(g,x,y,R+3,next,drag?2:1,time,{sq:drag?velocity().d/PULL*.6:0});
  }
  if(flying) SquishCritters.draw(g,flying.x,flying.y,R,flying.ci,2,time,{sq:Math.max(-.5,Math.min(.5,-Math.abs(flying.vy)/1600))});
  for(const p of fx){ g.globalAlpha=Math.min(1,p.l*2); g.fillStyle=p.c; g.beginPath(); g.arc(p.x,p.y,p.s,0,7); g.fill(); } g.globalAlpha=1;
  box(12,14,110,34,17,"#062a30cc"); text("Blobs "+left,67,32,17);
  box(W-122,14,110,34,17,"#062a30cc"); text("Seats "+seatsLeft,W-67,32,17);
  if(wind()) text("Wind  →→",180,70,15);
  if(msgT>0&&state==="play") text(msg,180,610,19);
  if(state!=="play"){
    box(40,220,280,190,24,"#fffcf0ee");
    const stars=left>=5?3:left>=2?2:1;
    text(state==="won"?"All aboard!":"Out of blobs",180,265,30,"#243f3b");
    text(state==="won"?"★".repeat(stars)+"☆".repeat(3-stars):seatsLeft+" seats left empty",180,315,state==="won"?40:18,state==="won"?"#d8962a":"#586b61");
    box(100,348,160,42,21,"#245f4e"); text("Play again",180,370,18);
  }
}
function fit(){ const s=Math.min(innerWidth/W,innerHeight/H),d=Math.min(3,devicePixelRatio||1); cv.style.width=W*s+"px"; cv.style.height=H*s+"px"; cv.width=Math.round(W*s*d); cv.height=Math.round(H*s*d); g.setTransform(cv.width/W,0,0,cv.height/H,0,0); }
function at(e){ const r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}; }
cv.addEventListener("pointerdown",e=>{ const p=at(e); if(state!=="play"){ reset(); return; } if(flying) return; drag={sx:p.x,sy:p.y,x:p.x,y:p.y}; try{cv.setPointerCapture(e.pointerId);}catch(_){} SquishCritters.call(next,"pick",tone); });
cv.addEventListener("pointermove",e=>{ if(drag) Object.assign(drag,at(e)); });
cv.addEventListener("pointerup",()=>{ if(!drag) return; const v=velocity(); drag=null; if(v.d>25&&v.vy<0) shoot(v.vx,v.vy); });
cv.addEventListener("pointercancel",()=>drag=null);
addEventListener("resize",fit);
let last=performance.now();
function tick(now){ let dt=Math.min(.05,(now-last)/1000); last=now; while(dt>0){ const h=Math.min(dt,1/120); step(h); dt-=h; } draw(); requestAnimationFrame(tick); }
fit(); reset(); requestAnimationFrame(tick);
window.BL={shoot,step,draw,reset,get s(){return {state,left,seatsLeft,done,flying,next,ferries,time,msg}}};
})();
