(() => {
"use strict";
const C=BlobCore,LV=BLOB_LEVELS,{W,H,PULL,POWER,HOME,R}=C;
const cv=document.getElementById("c"),g=cv.getContext("2d");
const WORLDS=[["Sprout Island","sprout","#062a30","#2d8f8c"],["Ember Island","ember","#33140c","#a4552f"],["Moon Island","moon","#15123a","#4a4a94"]];
const art=WORLDS.map(w=>{ const i=new Image(); i.src="art/"+w[1]+".webp"; return i; });
const COL=["#ff4d6d","#ff9f1c","#ffd93d","#8ce03f","#2ec27e","#2bd9d9","#4aa8ff"];
let save={stars:[],mute:false,best:0,bank:0,pick:0,tricks:0,runs:0,chain:0,rt:0,own:null,tried:[],from:0,daily:{d:"",b:0}}; try{ save=Object.assign(save,JSON.parse(localStorage.getItem("blob-launch-v6")||localStorage.getItem("blob-launch-v1")||"{}")); }catch(e){}
if(!Array.isArray(save.met)) save.met=[]; const store=()=>{ try{ localStorage.setItem("blob-launch-v6",JSON.stringify(save)); }catch(e){} };
const open=i=>i===0||save.stars[i-1]>0;
let screen="home",world=0,lv=0,S=null,drag=null,fx=[],msg="",msgT=0,clock=0,shake=0,endT=0,trail=[],actx,hits=[];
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
    if(k==="trick"){ say("Trick shot! +1 blob",2); tone(600,1200,.25,"triangle",.05,.1); }
    if(k==="wall") tone(260,340,.07,"triangle",.035);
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
  g.fillStyle=WORLDS[w][3]; g.fillRect(0,0,W,H); BlobScene.still(g,w,clock,art[w]);
  const d=WORLDS[w][2],q=g.createLinearGradient(0,0,0,H); q.addColorStop(0,d+"aa"); q.addColorStop(.3,d+"33"); q.addColorStop(1,d+"aa"); g.fillStyle=q; g.fillRect(0,0,W,H);
}
function soundButton(x,y){ button("♪",x,y,38,34,()=>{ save.mute=!save.mute; store(); if(!save.mute) tone(500,700,.1); },WORLDS[world][2]+"cc",save.mute?"#ffffff66":"#fff9e7",18); if(save.mute){ g.strokeStyle="#ff8a8a"; g.lineWidth=3; g.beginPath(); g.moveTo(x-9,y+9); g.lineTo(x+9,y-9); g.stroke(); } }
function drawMap(){
  backdrop(world); const deep=WORLDS[world][2];
  soundButton(334,31);
  text("Ferry levels",180,82,34); button("‹ Back",48,31,72,34,()=>{ screen="home"; },deep+"cc","#fff9e7",15);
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

// ---------- Climb mode ----------
const K=BlobClimb;
const PN=["Night Flight","Blaze Dash","Supernova","Pinball","Vine Hook","Tidal Wave","Foam Tower","Time Stop","Mega Blob","Big Bloom","Drill Rush","Whale Ride"];
const POWERS=["Grow wings and fly. Slide to steer","Three straight fire dashes. You aim","Blow up every hazard into stars","Ricochet up the walls at full speed","Yank yourself up four ledges","Surf the water, then drain it","Build a tower of trampolines","Freeze the world and fling freely","Turn giant and stomp upward","Every ledge becomes a trampoline","Drill straight through anything","A giant whale launches you"];
const GOALS=[null,["Climb 100 m",()=>save.best,100],["Collect 40 stars",()=>save.bank,40],["Land 10 trick shots",()=>save.tricks,10],["Climb 200 m",()=>save.best,200],["Chain 5 stars in one flight",()=>save.chain,5],["Collect 150 stars",()=>save.bank,150],["Climb 400 m",()=>save.best,400],["5 trick shots in one run",()=>save.rt,5],["Chain 10 stars in one flight",()=>save.chain,10],["Play 25 climbs",()=>save.runs,25],["Climb 700 m",()=>save.best,700]];
if(!Array.isArray(save.own)){ const old=[0,15,40,80,130,200,300,420,560,720,900,1100]; save.own=old.map((n,i)=>save.bank>=n?i:-1).filter(i=>i>=0); }
const met=c=>!GOALS[c]||GOALS[c][1]()>=GOALS[c][2];
function award(){ let got=-1; for(let c=1;c<12;c++) if(!save.own.includes(c)&&met(c)){ save.own.push(c); if(got<0) got=c; } return got; }
award(); store();
const ZS=[0,150,400,700], ZN=["Sprout Shore","Cloud Steps","Ember Sunset","Firefly Night"], today=()=>{ const d=new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); };
let cut=0,cutK=0,flash=0,steering=false,daily=false,best0=0,fresh=0;
let cl=null,bump={},rings=[],pops=[],newBest=false,lastZone=0,overT=0,cdrag=null,slowT=0,ctrail=[],unlocked=-1;
const ALL=/[?&]unlock/.test(location.search);
const owned=c=>ALL||c===0||save.own.includes(c);
function startClimb(){ if(save.best<save.from) save.from=0; if(daily&&save.daily.d!==today()) save.daily={d:today(),b:0}; best0=daily?save.daily.b:save.best; cl=K.make(daily?today():(Math.random()*4e9)>>>0,save.pick,daily?0:save.from); screen="climb"; bump={}; rings=[]; pops=[]; fx=[]; ctrail=[]; newBest=false; lastZone=BlobScene.zone(cl.score).i; overT=0; cdrag=null; unlocked=-1; cut=0; flash=0; steering=false; say(save.runs<3?"Pull back anywhere, then let go":daily?"Today's climb. Same for everyone":"Stars charge your power button",4); }
const word=(t,x,y,c="#fff",s=17)=>pops.push({t,x,y,c,s,l:1.1});
const wpop=(x,y,c,n)=>{ for(let i=0;i<n;i++) fx.push({x,y,vx:(Math.random()-.5)*240,vy:-Math.random()*240,l:.8,c,s:2+Math.random()*3}); };
function cvel(){ let dx=cdrag.sx-cdrag.x,dy=cdrag.sy-cdrag.y; const d=Math.hypot(dx,dy)||1; if(d>K.PULL){dx*=K.PULL/d;dy*=K.PULL/d;} const p=K.POWER*K.str(cl)*Math.sqrt(K.grav(cl)/900); return {vx:dx*p,vy:dy*p,d:Math.min(d,K.PULL),dx,dy}; }
function climbEvents(){
  for(const [k,x,y,a,b,c,d] of cl.ev){
    if(k==="fling"&&save.best<60&&cl.t<25) say("Pull again in the air for a second fling",3);
    if(k==="fork"){ say(save.met.length?"Pick a deal. Water is waiting":"Fling into one, or fly past both",6); [392,494,587].forEach((f,i)=>tone(f,f,.25,"triangle",.045,i*.08)); }
    if(k==="deal"){ const D=K.DEALS[a]; if(!save.met.includes(a)){ save.met.push(a); store(); } word(D[0]+"!",x,y-34,"#ffce3d",22); say(D[2],3); shake=.3; flash=.35; wpop(x,y,"#ffce3d",26); rings.push({x,y,l:.5,c:"#ffce3d"}); [330,440,660].forEach((f,i)=>tone(f,f*1.5,.3,"triangle",.05,i*.06)); buzz([20,30,40]); }
    if(k==="nodeal"){ word("No deal",x,y-24,"#fff",19); msgT=0; }
    if(k==="fling"){ SquishCritters.call(save.pick,"hop",tone); buzz(10); }
    if(k==="air"){ tone(350,1000,.18,"triangle",.05); rings.push({x,y,l:.5,c:"#fff"}); wpop(x,y,"#ffffff",10); buzz(15); }
    if(k==="wall"){ tone(240+a*90,330+a*130,.09,"triangle",.05); wpop(x,y,"#ffe08a",7); if(a>1&&!cl.pw) word("Bank x"+a,Math.max(60,Math.min(300,x)),y-20,"#ffe08a"); buzz(8); }
    if(k==="land"){ bump[d]=1; wpop(x,y,"#fff8",5); if(a>0){ tone(300*Math.pow(1.06,Math.min(18,cl.streak)),340*Math.pow(1.06,Math.min(18,cl.streak)),.12,"sine",.05); if(b){ word("Trick shot! +"+c+"★",x,y-44,"#ffce3d",20); shake=.18; wpop(x,y-20,"#ffce3d",16); tone(660,1320,.22,"triangle",.05,.06); } else if(c) word("Big air! +"+c+"★",x,y-44,"#9ff0ff",19); } }
    if(k==="leaf"){ bump[a]=1; tone(200,700,.22,"sine",.06); wpop(x,y,"#b8f28a",12); word("Boing!",x,y-26,"#d6ffb0"); }
    if(k==="star"){ const q=Math.pow(1.09,Math.min(14,a)); tone(700*q,1000*q,.11,"sine",.05); wpop(x,y,"#ffce3d",7); if(a>1) word(a%5===0?"Star surf x"+a+"! +5★":"x"+a,x,y-22,a%5===0?"#ffce3d":"#fff3b8",a%5===0?22:15); if(a%5===0&&a) shake=.15; }
    if(k==="power"){ cut=.62; cutK=a; flash=1; shake=.6; buzz([30,20,60]); [0,.08,.16].forEach((d,i)=>tone([220,330,440][i],[440,660,1320][i],.4,"sawtooth",.035,d)); rings.push({x,y,l:.5,c:"#ffce3d"}); }
    if(k==="dash"){ tone(900,200,.2,"sawtooth",.05); shake=.35; flash=.35; wpop(x,y,"#ff9f1c",18); buzz(30); }
    if(k==="hook"){ tone(300,900,.14,"square",.03); wpop(x,y,"#b8f28a",8); }
    if(k==="ping"){ tone(500+Math.random()*500,1200,.07,"square",.035); wpop(x,y,SquishCritters.colors[(Math.random()*12)|0],12); shake=.2; }
    if(k==="stomp"){ tone(130,50,.2,"square",.06); wpop(x,y,"#a98362",20); word("STOMP!",x,y-60,"#fff",20); shake=.5; buzz(35); }
    if(k==="pend"){ steering=false; tone(700,300,.2,"sine",.03); }
    if(k==="burn"){ word("Smash!",x,y-22,"#ffb27a",19); wpop(x,y,"#ff9f1c",18); tone(200,600,.18,"sawtooth",.03); }
    if(k==="block"){ word("Phew!",x,y-30,"#bff3ff",22); shake=.3; wpop(x,y,"#9feaff",24); tone(600,200,.25,"triangle",.05); buzz(40); }
    if(k==="up"){ word({magnet:"Star magnet!",rocket:"Rocket!",freeze:"Water frozen!"}[a],x,y-28,"#fff",20); wpop(x,y,"#fff",16); tone(400,1200,.3,a==="rocket"?"sawtooth":"triangle",.04); shake=a==="rocket"?.5:0; buzz(30); }
    if(k==="bubble"){ word("Bubble shield!",x,y-24,"#bff3ff",19); tone(500,900,.3,"sine",.06); }
    if(k==="ouch"){ word("Ouch!",x,y-24,"#ff9aa8",20); tone(170,80,.2,"sawtooth",.035); shake=.3; buzz([25,30,25]); }
    if(k==="crumbled"){ tone(120,60,.2,"square",.03); wpop(x,y+16,"#a98362",14); }
    if(k==="saved"){ word("Saved!",x,y-40,"#bff3ff",24); shake=.3; wpop(x,y,"#e8fbff",30); tone(300,1100,.35,"sine",.06); }
    if(k==="over"){ wpop(x,y,cl.why==="Splash!"?"#e8fbff":SquishCritters.colors[save.pick],34); shake=.5; tone(340,60,.5,"triangle",.06); buzz(60); newBest=cl.score>best0; if(daily) save.daily.b=Math.max(save.daily.b,cl.score); save.best=Math.max(save.best,cl.score); save.bank+=cl.got; save.tricks+=cl.tricks; save.runs++; save.chain=Math.max(save.chain,cl.bestChain); save.rt=Math.max(save.rt,cl.tricks); fresh=save.own.length; unlocked=award(); fresh=save.own.length-fresh; store(); cdrag=null; }
  }
  cl.ev.length=0; const z=BlobScene.zone(cl.score).i; if(z>lastZone){ lastZone=z; say(["","Cloud Steps","Ember Sunset","Firefly Night","Outer Space: low gravity"][z],3); [440,554,659].forEach((f,i)=>tone(f,f,.3,"sine",.04,i*.1)); }
}
function plat(p){ const b=bump[p.id]||0,y=p.y+Math.sin(b*3.1)*6,x=p.x,w=p.w; if(b) bump[p.id]=Math.max(0,b-.05);
  if(p.k==="isle"){ box(x-w/2,y,w,60,16,"#7b5236"); box(x-w/2,y-2,w,14,7,"#7ccf5e"); return; }
  if(p.k==="rest"){ box(x-w/2,y,w,18,9,"#5a4a86"); box(x-w/2,y-1,w,8,4,"#cbb8ff"); return; }
  if(K.has(cl,"spring")&&p.k!=="leaf"){ box(x-w/2,y,w,16,8,"#7a3f6b"); box(x-w/2,y-1,w,8,4,"#ff9ade"); g.strokeStyle="#ff9ade"; g.lineWidth=3; g.beginPath(); for(let q=-w/2+12;q<w/2-6;q+=16){ g.moveTo(x+q,y+16); g.lineTo(x+q+6,y+20); g.lineTo(x+q-2,y+24); } g.stroke(); return; }
  if(p.k==="foam"){ box(x-w/2,y,w,17,8,"#4aa8ff"); box(x-w/2+3,y-1,w-6,8,4,"#d9efff"); return; }
  if(p.k==="leaf"){ g.strokeStyle="#2f7a35"; g.lineWidth=4; g.beginPath(); g.moveTo(x,y+26); g.quadraticCurveTo(x+6,y+14,x,y+4); g.stroke(); g.fillStyle="#3f9a3f"; g.beginPath(); g.ellipse(x,y+6,w/2,10,0,0,7); g.fill(); g.fillStyle="#b8f28a"; g.beginPath(); g.ellipse(x,y+3,w/2-4,6,0,0,7); g.fill(); return; }
  if(p.k==="boat"){ g.fillStyle="#7a4a2e"; g.beginPath(); g.moveTo(x-w/2-5,y+2); g.lineTo(x+w/2+5,y+2); g.lineTo(x+w/2-10,y+21); g.lineTo(x-w/2+10,y+21); g.closePath(); g.fill(); box(x-w/2,y-1,w,8,4,"#ffce3d"); g.fillStyle="#fff9e7"; const d=Math.sign(p.v); g.beginPath(); g.moveTo(x+d*8,y+14); g.lineTo(x-d*4,y+9); g.lineTo(x-d*4,y+19); g.fill(); return; }
  if(p.k==="crumble"){ const j=p.dead?(Math.random()-.5)*3:0; box(x-w/2+j,y,w,15,5,p.dead?"#c08a66":"#a98362"); g.strokeStyle="#5b3d28"; g.lineWidth=2; g.beginPath(); for(const q of [-.25,.05,.3]){ g.moveTo(x+q*w+j,y+1); g.lineTo(x+q*w+5+j,y+7); g.lineTo(x+q*w-2+j,y+14); } g.stroke(); return; }
  box(x-w/2,y,w,16,8,"#8a5a38"); box(x-w/2,y-1,w,8,4,"#86d466"); g.fillStyle="#86d466"; for(let q=-w/2+10;q<w/2-6;q+=15) g.fillRect(x+q,y+5,5,5); }
function wrapText(t,x,y,s,c,mw,lh){ g.font="800 "+s+"px ui-rounded,'Trebuchet MS',system-ui,sans-serif"; const L=[]; let l=""; for(const w of t.split(" ")){ if(g.measureText(l+" "+w).width>mw&&l){ L.push(l); l=w; } else l=l?l+" "+w:w; } L.push(l); g.fillStyle=c; g.textAlign="center"; g.textBaseline="middle"; L.forEach((q,i)=>g.fillText(q,x,y+(i-(L.length-1)/2)*lh)); }
function dealCard(d,x,y,on){ const D=K.DEALS[d]; g.save(); g.globalAlpha=on?1:.55; box(x-79,y-55,158,112,18,"#1c1433"); box(x-76,y-52,152,106,15,"#fffcf0"); box(x-76,y-52,152,28,14,"#6a4fc0"); text(D[0],x,y-37,D[0].length>13?13:16,"#fff"); wrapText(D[1],x,y-7,12.5,"#1f7a3d",140,14); wrapText(D[2],x,y+31,12.5,"#c03a3a",140,14); g.restore(); }
function drawClimb(){
  const S=cl,cam=S.cam,b=S.b; g.save(); if(shake>0) g.translate((Math.random()-.5)*shake*26,(Math.random()-.5)*shake*26);
  const m=Math.max(0,(-cam-430)/K.M); BlobScene.climb(g,cam,m,clock,art[0]); BlobScene.walls(g,cam,m,clock);
  g.save(); g.translate(0,-cam);
  if(save.best>10){ const y=-save.best*K.M; if(y>cam-20&&y<cam+H){ g.strokeStyle="#ffce3d"; g.lineWidth=2; g.setLineDash([10,8]); g.beginPath(); g.moveTo(12,y); g.lineTo(W-12,y); g.stroke(); g.setLineDash([]); text("Your best",W-52,y-11,13,"#ffce3d"); } }
  for(const p of S.plats) if(p.y>cam-40&&p.y<cam+H+20) plat(p);
  for(const f of S.forks) if(f.y>cam-60&&f.y<cam+H+260) for(const i of [0,1]) if(!f.done||f.pick===i&&false) dealCard(f.o[i],i?267:93,f.y-118+Math.sin(clock*2+i*2)*3,f.on);
  S.stars.forEach((o,i)=>star(o.x,o.y+Math.sin(clock*3+o.x)*3,11+Math.sin(clock*4+o.y),true));
  for(const o of S.bubbles){ const y=o.y+Math.sin(clock*2)*4; g.strokeStyle="#dffaff"; g.lineWidth=3; g.fillStyle="#9feaff55"; g.beginPath(); g.arc(o.x,y,16,0,7); g.fill(); g.stroke(); g.fillStyle="#fff"; g.beginPath(); g.arc(o.x-5,y-6,3,0,7); g.fill(); }
  for(const o of S.thorns){ const x=K.thornX(S,o); g.fillStyle="#3a1538"; g.beginPath(); for(let i=0;i<20;i++){ const a=i*Math.PI/10+clock*.6,q=i%2?10:19; g.lineTo(x+Math.cos(a)*q,o.y+Math.sin(a)*q); } g.fill(); g.fillStyle="#d6336c"; g.beginPath(); g.arc(x,o.y,8,0,7); g.fill(); }
  for(const z of S.zaps){ if(z.y<cam-20||z.y>cam+H+20) continue; const on=K.zapOn(S,z),warn=K.zapWarn(S,z); for(const x of [z.a+7,z.b-7]){ g.fillStyle="#2a2450"; g.beginPath(); g.arc(x,z.y,10,0,7); g.fill(); g.fillStyle=on?"#fff":warn&&Math.sin(clock*40)>0?"#ffe066":"#6d64b8"; g.beginPath(); g.arc(x,z.y,5,0,7); g.fill(); }
    if(on||warn){ g.lineJoin="round"; for(const [wd,co] of on?[[9,"#ff3d6e88"],[3.5,"#fff"]]:[[1.5,"#ffe06699"]]){ g.strokeStyle=co; g.lineWidth=wd; g.beginPath(); g.moveTo(z.a+7,z.y); for(let x=z.a+20;x<z.b-12;x+=13) g.lineTo(x,z.y+(Math.random()-.5)*(on?13:4)); g.lineTo(z.b-7,z.y); g.stroke(); } } }
  for(const o of S.holes){ if(o.y<cam-90||o.y>cam+H+90) continue; for(let i=4;i>0;i--){ g.globalAlpha=.16; g.fillStyle="#a57bff"; g.beginPath(); g.ellipse(o.x,o.y,i*17+Math.sin(clock*3+i)*3,i*13,clock*1.5+i,0,7); g.fill(); } g.globalAlpha=1; g.fillStyle="#05020f"; g.beginPath(); g.arc(o.x,o.y,17,0,7); g.fill(); g.strokeStyle="#e5d2ff"; g.lineWidth=2; g.stroke(); }
  for(const o of S.ups){ const y=o.y+Math.sin(clock*2.5+o.x)*4; g.fillStyle="#fffcf0"; g.beginPath(); g.arc(o.x,y,17,0,7); g.fill(); g.strokeStyle="#ffce3d"; g.lineWidth=3; g.stroke(); g.save(); g.translate(o.x,y); if(o.k==="magnet"){ g.lineWidth=6; g.strokeStyle="#ff4d6d"; g.beginPath(); g.arc(0,1,7,0,Math.PI); g.stroke(); g.beginPath(); g.moveTo(-7,1); g.lineTo(-7,-5); g.moveTo(7,1); g.lineTo(7,-5); g.stroke(); g.fillStyle="#c9d2dc"; g.fillRect(-10,-9,6,4); g.fillRect(4,-9,6,4); } else if(o.k==="rocket"){ g.fillStyle="#ff7a3d"; g.beginPath(); g.moveTo(-4,6); g.lineTo(0,13); g.lineTo(4,6); g.fill(); g.fillStyle="#4aa8ff"; g.beginPath(); g.moveTo(0,-12); g.quadraticCurveTo(8,-3,5,7); g.lineTo(-5,7); g.quadraticCurveTo(-8,-3,0,-12); g.fill(); g.fillStyle="#fff"; g.beginPath(); g.arc(0,-2,2.6,0,7); g.fill(); } else { g.strokeStyle="#3aa7d8"; g.lineWidth=2.6; for(let i=0;i<3;i++){ g.rotate(Math.PI/3); g.beginPath(); g.moveTo(0,-10); g.lineTo(0,10); g.stroke(); } } g.restore(); }
  if(S.rocket>0) for(let i=0;i<3;i++) fx.push({x:b.x+(Math.random()-.5)*14,y:b.y+16,vx:(Math.random()-.5)*60,vy:200,l:.5,c:i?"#ff9f1c":"#ffe066",s:3+Math.random()*4});
  for(const q of rings){ g.globalAlpha=q.l*1.6; g.strokeStyle=q.c; g.lineWidth=4; g.beginPath(); g.arc(q.x,q.y,20+(.5-q.l)*90,0,7); g.stroke(); } g.globalAlpha=1;
  const col=SquishCritters.colors[save.pick]; ctrail.forEach(([x,y],i)=>{ g.globalAlpha=i/38; g.fillStyle=col; g.beginPath(); g.arc(x,y,K.R*i/16,0,7); g.fill(); }); g.globalAlpha=1;
  let sq=b.on==null?-Math.min(.6,Math.abs(b.vy)/1300):.35*(bump[b.on]||0),bx=b.x,by=b.y;
  if(cdrag){ const v=cvel(); if(v.d>14){ const can=v.vy<60||S.pw; let px=b.x,py=b.y,vx=v.vx,vy=v.vy; g.fillStyle=can?"#fff":"#ff9aa8"; for(let i=1;i<=48;i++){ const d=1/60; if(S.pw&&S.pw.k===1){ const q=Math.hypot(vx,vy); vx*=600/q; vy*=600/q; } else vy+=K.grav(S)*d; px+=vx*d; py+=vy*d; if(px<K.EDGE+K.R&&vx<0||px>W-K.EDGE-K.R&&vx>0) vx*=-.88; if(i%3===0){ g.globalAlpha=1-i/52; g.beginPath(); g.arc(px,py,3.2,0,7); g.fill(); } } g.globalAlpha=1; if(b.on!=null){ bx-=v.dx*.14; by-=Math.min(0,v.dy*.05); sq=v.d/K.PULL*.9; } } }
  const pw=S.pw, col2=SquishCritters.colors; let br=K.R+3;
  if(pw&&S.state==="play"){ const k=pw.k,T=clock;
    if(k===0) for(const d of [-1,1]){ const f=Math.sin(T*22)*.55; g.fillStyle="#5b2a86"; g.strokeStyle="#2a1140"; g.lineWidth=2; g.beginPath(); g.moveTo(bx+d*10,by); g.quadraticCurveTo(bx+d*38,by-38-f*30,bx+d*66,by-14-f*34); g.lineTo(bx+d*52,by-2-f*14); g.lineTo(bx+d*44,by+10-f*18); g.lineTo(bx+d*32,by+2); g.lineTo(bx+d*22,by+14); g.closePath(); g.fill(); g.stroke(); }
    if(k===1||k===10){ const a=k===1&&pw.d>0?Math.atan2(b.vy,b.vx):-Math.PI/2; if(k===10||pw.d>0) for(let i=9;i>0;i--){ g.globalAlpha=.55-i*.05; g.fillStyle=["#fff3b0","#ffce3d","#ff9f1c","#ff4d2d"][Math.min(3,i>>1)]; g.beginPath(); g.arc(bx-Math.cos(a)*i*13,by-Math.sin(a)*i*13+(Math.random()-.5)*8,26-i*1.7,0,7); g.fill(); } g.globalAlpha=1; if(k===1) for(let i=0;i<pw.n;i++){ g.fillStyle="#ff9f1c"; g.beginPath(); g.arc(bx+Math.cos(T*5+i*2.1)*34,by+Math.sin(T*5+i*2.1)*34,6,0,7); g.fill(); } }
    if(k===10){ g.fillStyle="#cfd6dd"; g.strokeStyle="#4a545c"; g.lineWidth=2; g.beginPath(); g.moveTo(bx-22,by-10); g.lineTo(bx,by-58); g.lineTo(bx+22,by-10); g.closePath(); g.fill(); g.stroke(); for(let i=0;i<4;i++){ const q=((T*6+i/4)%1); g.beginPath(); g.moveTo(bx-22*(1-q),by-10-48*q); g.lineTo(bx+22*(1-q),by-16-48*q); g.stroke(); } }
    if(k===2) for(let i=0;i<14;i++){ const a=i*.449+T*2,q=(1-pw.t/pw.T); g.globalAlpha=1-q; g.strokeStyle="#fff3b0"; g.lineWidth=7; g.beginPath(); g.moveTo(bx+Math.cos(a)*30,by+Math.sin(a)*30); g.lineTo(bx+Math.cos(a)*(90+q*500),by+Math.sin(a)*(90+q*500)); g.stroke(); g.globalAlpha=1; }
    if(k===3){ ctrail.forEach(([x,y],i)=>{ g.globalAlpha=i/30; g.fillStyle=col2[i%12]; g.beginPath(); g.arc(x,y,15,0,7); g.fill(); }); g.globalAlpha=1; }
    if(k===4){ const p=S.plats.find(p=>p.id===pw.id); if(p){ g.strokeStyle="#1f6b35"; g.lineWidth=8; g.lineCap="round"; g.beginPath(); g.moveTo(bx,by); g.quadraticCurveTo((bx+p.x)/2+Math.sin(T*30)*14,(by+p.y)/2,p.x,p.y); g.stroke(); g.strokeStyle="#7fdc7a"; g.lineWidth=3; g.stroke(); } }
    if(k===11){ g.save(); g.translate(bx,by+96); g.rotate(Math.sin(T*9)*.08); SquishCritters.draw(g,0,0,92,11,1,T,{}); g.restore(); for(let i=0;i<4;i++) fx.push({x:bx+(Math.random()-.5)*150,y:by+170,vx:(Math.random()-.5)*160,vy:120,l:.6,c:"#dff8ff",s:4+Math.random()*5}); }
    if(k===8) br=(K.R+3)*(2.7+Math.sin(T*10)*.06)*Math.min(1,(pw.T-pw.t)*5+.4)*Math.min(1,pw.t*3+.4);
    if(k===0||k===5) fx.push({x:bx+(Math.random()-.5)*30,y:by+18,vx:(Math.random()-.5)*50,vy:80,l:.5,c:k?"#dff8ff":"#c79bff",s:2+Math.random()*3});
  }
  if(S.state==="play"){ if(S.shield){ g.fillStyle="#9feaff44"; g.strokeStyle="#dffaff"; g.lineWidth=3; g.beginPath(); g.arc(bx,by,26,0,7); g.fill(); g.stroke(); } SquishCritters.draw(g,bx,by-(br-K.R-3)*.8,br,save.pick,b.stun>0||b.vy>350?2:1,clock,{sq,look:cdrag?Math.sign(cvel().dx):0}); if(S.inv>0&&S.rocket<=0&&!S.pw){ g.globalAlpha=.3+.3*Math.sin(clock*30); g.fillStyle="#fff"; g.beginPath(); g.arc(bx,by,24,0,7); g.fill(); g.globalAlpha=1; } if(b.on==null&&b.air>1){ g.strokeStyle="#2bd9d9"; g.lineWidth=2.5; g.beginPath(); g.arc(bx,by,31,0,7); g.stroke(); } if(b.on==null&&b.air>0){ g.strokeStyle="#fff"; g.globalAlpha=.65; g.lineWidth=2.5; g.beginPath(); g.arc(bx,by,25+Math.sin(clock*8)*2,0,7); g.stroke(); g.globalAlpha=1; } }
  for(const p of fx){ g.globalAlpha=Math.min(1,p.l*2); g.fillStyle=p.c; g.beginPath(); g.arc(p.x,p.y,p.s,0,7); g.fill(); } g.globalAlpha=1;
  g.restore(); if(pw&&pw.k===7){ g.fillStyle="#3b5bff2e"; g.fillRect(-20,-20,W+40,H+40); g.strokeStyle="#cfe0ff"; g.lineWidth=5; g.globalAlpha=.8; g.beginPath(); g.arc(bx,by-cam,40,-Math.PI/2,-Math.PI/2+Math.PI*2*pw.t/pw.T); g.stroke(); g.globalAlpha=1; } BlobScene.water(g,S.water-cam,clock,m);
  for(const p of pops){ g.globalAlpha=Math.min(1,p.l*2); g.lineWidth=5; g.strokeStyle="#0f2b33"; g.lineJoin="round"; const x=Math.max(86,Math.min(W-86,p.x)),y=p.y-cam-(1.1-p.l)*36; g.font="900 "+p.s+"px ui-rounded,'Trebuchet MS',system-ui,sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.strokeText(p.t,x,y); text(p.t,x,y,p.s,p.c); } g.globalAlpha=1; g.restore();
  if(cdrag&&b.on==null){ g.fillStyle="#0a1f3a30"; g.fillRect(0,0,W,H); }
  button("☰",30,31,38,34,()=>{ screen="home"; },"#0a2530cc"); box(118,12,124,40,20,"#0a2530cc"); text(S.score+" m",180,33,22); box(250,14,60,34,17,"#0a2530cc"); star(266,31,8,true); text(String(S.got),289,32,15); soundButton(335,31); { let x=30; for(const [n,c,t] of [["Magnet","#ff4d6d",S.mag/8],["Frozen","#3aa7d8",S.frz/6]]) if(t>0){ box(x,58,74,20,10,"#0a2530cc"); box(x+3,61,68*t,14,7,c); text(n,x+37,69,11); x+=80; } } if(S.deals.length&&S.state==="play"){ S.deals.forEach((d,i)=>{ const n=K.DEALS[d][0]; box(8,86+i*21,n.length*7+14,18,9,"#1c1433b0"); text(n,15,95.5+i*21,11,"#ffe9a8","left"); }); } if(S.chain>1&&S.state==="play") text("Star chain x"+S.chain,180,98,18+Math.min(8,S.chain),"#ffce3d");
  if(S.state==="play"&&!K.has(S,"tide")){ const x=314,y=524,f=S.pw?S.pw.t/S.pw.T:S.ch/K.FULL,ready=!S.pw&&S.ch>=K.FULL,c=col2[save.pick]; g.globalAlpha=ready||S.pw?1:.7; if(ready){ g.fillStyle="#ffce3d55"; g.beginPath(); g.arc(x,y,38+Math.sin(clock*7)*5,0,7); g.fill(); } g.fillStyle="#0a2530e6"; g.beginPath(); g.arc(x,y,31,0,7); g.fill(); g.strokeStyle="#ffffff2e"; g.lineWidth=6; g.beginPath(); g.arc(x,y,31,0,7); g.stroke(); g.strokeStyle=ready?"#ffce3d":c; g.beginPath(); g.arc(x,y,31,-Math.PI/2,-Math.PI/2+Math.PI*2*f); g.stroke(); SquishCritters.draw(g,x,y,18,save.pick,ready?2:1,clock,{}); g.globalAlpha=1; if(ready){ hits.push([x-36,y-36,72,72,firePower]); g.lineWidth=4; g.strokeStyle="#0a2530"; g.font="900 13px ui-rounded,'Trebuchet MS',system-ui,sans-serif"; g.textAlign="center"; g.strokeText("TAP!",x,y+44); text("TAP!",x,y+44,13,"#ffce3d"); }
    if(S.pw&&K.STEER.includes(S.pw.k)&&S.tx==null) text("Slide your finger to steer",180,130,17); if(S.pw&&S.pw.k===1&&S.pw.d<=0) text("Pull back to dash: "+S.pw.n+" left",180,130,17); if(S.pw&&S.pw.k===7) text("Fling as much as you want!",180,130,17); }
  if(flash>0){ g.fillStyle="rgba(255,255,255,"+Math.min(.75,flash*.75)+")"; g.fillRect(0,0,W,H); }
  if(cut>0){ const q=Math.min(1,(.62-cut)*9),o=Math.min(1,cut*8); g.globalAlpha=o; g.fillStyle="#0a0818aa"; g.fillRect(0,0,W,H); g.save(); g.translate(180,300); g.rotate(-.12); g.fillStyle="#fffdf2"; g.fillRect(-260,-74*q,520,148*q); g.fillStyle=col2[cutK]; g.fillRect(-260,-66*q,520,132*q); g.fillStyle="#ffffff55"; for(let i=0;i<12;i++) g.fillRect(((i*83+clock*1500)%560)-280,-60+i*10,90,3); SquishCritters.draw(g,-108+(1-q)*-200,0,60,cutK,2,clock,{}); g.lineWidth=9; g.lineJoin="round"; g.strokeStyle="#1b1230"; g.textAlign="center"; g.textBaseline="middle"; g.font="900 34px ui-rounded,'Trebuchet MS',system-ui,sans-serif"; PN[cutK].split(" ").forEach((t,i)=>{ const x=62+(1-q)*220,y=-19+i*38; g.strokeText(t,x,y); text(t,x,y,34); }); g.restore(); g.globalAlpha=1; }
  const gapm=Math.max(0,Math.round((S.water-b.y)/K.M)); if(S.started&&!S.pw&&!K.deciding(S)&&gapm<18&&S.state==="play") text("Water rising!",180,72,17,Math.sin(clock*12)>0?"#ff9aa8":"#fff");
  if(msgT>0&&S.state==="play"){ g.globalAlpha=Math.min(1,msgT*2); box(40,574,280,34,17,"#0a2530cc"); text(msg,180,592,15); g.globalAlpha=1; }
  if(S.state==="over"&&overT>.7){ g.fillStyle="#0008"; g.fillRect(0,0,W,H); box(35,150,290,330,26,"#fffcf0");
    text(newBest?"New best!":S.why,180,190,30,"#243f3b"); text(S.score+" m",180,240,46,"#1c7f8d"); text(newBest?"Your highest climb yet":(daily?"Today's best ":"Best ")+best0+" m",180,277,15,"#586b61");
    text("+"+S.got+" stars   "+S.tricks+(S.tricks===1?" trick shot":" trick shots"),180,302,15,"#586b61"); text(S.deals.length?S.deals.map(d=>K.DEALS[d][0]).slice(-3).join(", "):save.met.length+" of 10 deals found",180,318,11,"#8a5fbf");
    if(unlocked>=0){ SquishCritters.draw(g,96,342,19,unlocked,1,clock,{}); text(SquishCritters.names[unlocked]+(fresh>1?" +"+(fresh-1)+" more!":" unlocked!"),124,343,16,"#a0561b","left"); } else { let n=-1,f=-1; for(let c=1;c<12;c++) if(!owned(c)){ const q=Math.min(1,GOALS[c][1]()/GOALS[c][2]); if(q>f){ f=q; n=c; } } if(n>0){ text("Next: "+GOALS[n][0],180,335,13,"#586b61"); box(80,344,200,10,5,"#e5dfc9"); box(80,344,Math.max(10,200*f),10,5,"#ffce3d"); } }
    button("Climb again",180,395,220,50,()=>{ if(!owned(save.pick)) save.pick=0; startClimb(); },"#ffce3d","#3a2a10",21); button("Home",180,446,120,34,()=>{ screen="home"; },"#245f4e","#fff9e7",15); }
}
function drawHome(){
  const drift=-430-(Math.sin(clock*.12)*.5+.5)*260; BlobScene.climb(g,drift,20,clock,art[0]); BlobScene.water(g,600+Math.sin(clock)*4,clock,0);
  soundButton(334,31); g.lineWidth=12; g.lineJoin="round"; g.strokeStyle="#0f3b40"; g.font="900 46px ui-rounded,'Trebuchet MS',system-ui,sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.strokeText("Blob Launch",180,96); text("Blob Launch",180,96,46);
  const c=save.pick,hop=Math.abs(Math.sin(clock*2.4)),ok=owned(c); g.fillStyle="#0003"; g.beginPath(); g.ellipse(180,302,44-hop*12,8,0,0,7); g.fill(); g.globalAlpha=ok?1:.5; SquishCritters.draw(g,180,250-hop*34,50,c,hop>.8?2:1,clock,{sq:hop<.12?.6:-.1,z:!ok}); g.globalAlpha=1;
  const go=d=>{ save.pick=(save.pick+d+12)%12; store(); SquishCritters.call(save.pick,"pick",tone); }; button("‹",66,245,46,46,()=>go(-1),"#0a2530aa","#fff",28); button("›",294,245,46,46,()=>go(1),"#0a2530aa","#fff",28);
  box(36,314,288,66,20,"#0a2530cc"); text(SquishCritters.names[c]+": "+PN[c],180,335,17,"#ffce3d"); text(ok?POWERS[c]:POWERS[c],180,358,13,"#d6efe6");
  if(ok) button("Climb",180,416,230,58,()=>{ daily=false; startClimb(); },"#ffce3d","#3a2a10",28);
  else { const q=GOALS[c],v=Math.min(q[2],q[1]()); box(50,389,260,54,22,"#fffcf0"); text(q[0],180,406,15,"#3a2a10"); box(75,421,210,10,5,"#e5dfc9"); box(75,421,Math.max(10,210*v/q[2]),10,5,"#ffce3d"); if(!save.tried.includes(c)) button("Try it free once",180,470,230,38,()=>{ save.tried.push(c); store(); daily=false; startClimb(); },"#ffce3d","#3a2a10",17); }
  const zs=ZS.filter(z=>save.best>=z); if(ok&&zs.length>1) button("Start at: "+ZN[ZS.indexOf(save.from)]+"  ›",180,470,230,34,()=>{ save.from=zs[(zs.indexOf(save.from)+1)%zs.length]; store(); },"#0a2530cc","#fff",14);
  button("Daily climb",105,517,140,44,()=>{ if(owned(save.pick)){ daily=true; startClimb(); } },"#7b4dd6","#fff",17); button("Ferry levels",255,517,140,44,()=>{ screen="map"; },"#245f4e","#fff9e7",17);
  text(save.own.filter(x=>x>0).length+1+" of 12 blobs   ★ "+save.bank+"   "+save.met.length+" of 10 deals",180,560,14);
}
function draw(){ hits=[]; if(screen==="home") drawHome(); else if(screen==="climb") drawClimb(); else if(screen==="map") drawMap(); else drawPlay(); }
function fit(){ const s=Math.min(innerWidth/W,innerHeight/H),d=Math.min(3,devicePixelRatio||1); cv.style.width=W*s+"px"; cv.style.height=H*s+"px"; cv.width=Math.round(W*s*d); cv.height=Math.round(H*s*d); g.setTransform(cv.width/W,0,0,cv.height/H,0,0); }
function at(e){ const r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}; }
cv.addEventListener("pointerdown",e=>{ const p=at(e); for(const [x,y,w,h,fn] of hits.slice().reverse()) if(p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h){ tone(420,560,.06,"triangle",.03); fn(); return; }
  if(screen==="climb"&&cl.state==="play"&&cl.pw&&K.STEER.includes(cl.pw.k)){ steering=true; cl.tx=p.x; try{cv.setPointerCapture(e.pointerId);}catch(_){} return; }
  if(screen==="climb"&&cl.pw&&cl.pw.k!==1&&cl.pw.k!==7) return;
  if(screen==="climb"&&cl.state==="play"&&(cl.b.on!=null||cl.b.air>0)&&cl.b.stun<=0){ cdrag={sx:p.x,sy:p.y,x:p.x,y:p.y}; slowT=1.1; try{cv.setPointerCapture(e.pointerId);}catch(_){} return; }
  if(screen!=="play"||S.state!=="play"||S.flying) return; if(S.next!=null&&p.x>272&&p.x<338&&p.y>524&&p.y<590){ C.swap(S); return; }
  drag={sx:p.x,sy:p.y,x:p.x,y:p.y}; try{cv.setPointerCapture(e.pointerId);}catch(_){} SquishCritters.call(S.cur,"pick",tone); });
cv.addEventListener("pointermove",e=>{ if(screen==="climb"&&cl.pw&&(steering||e.pointerType==="mouse")) cl.tx=at(e).x; if(drag) Object.assign(drag,at(e)); if(cdrag) Object.assign(cdrag,at(e)); });
cv.addEventListener("pointerup",()=>{ if(cdrag){ const v=cvel(); cdrag=null; if(v.d>22&&(v.vy<60||cl.pw)&&cl.state==="play") K.fling(cl,v.vx,v.vy); return; } if(!drag) return; const v=vel(); drag=null; if(v.d>25&&v.vy<0) C.shoot(S,v.vx,v.vy); });
cv.addEventListener("pointercancel",()=>{ drag=null; cdrag=null; });
addEventListener("resize",fit); const firePower=()=>{ if(screen==="climb"&&K.power(cl)) cdrag=null; }; addEventListener("keydown",e=>{ if(e.code==="Space"){ e.preventDefault(); firePower(); } });
let last=performance.now();
function tick(now){ let dt=Math.min(.05,(now-last)/1000); last=now; clock+=dt; msgT-=dt; shake=Math.max(0,shake-dt);
  if(screen==="play"){ let t=dt; while(t>1e-6){ const h=Math.min(t,1/120); C.step(S,h); t-=h; } events(); if(S.state!=="play") endT+=dt; }
  flash=Math.max(0,flash-dt*2.5); if(screen==="climb"){ let sp=1; if(cut>0){ cut-=dt; sp=0; } if(cdrag&&cl.b.on==null){ slowT-=dt; sp=slowT>0?.18:1; } let t=dt*sp; while(t>1e-6){ const h=Math.min(t,1/120); K.step(cl,h); t-=h; } climbEvents(); if(cl.state==="over") overT+=dt; if(cdrag&&cl.b.stun>0) cdrag=null;
    if(cl.b.on==null&&cl.state==="play"){ ctrail.push([cl.b.x,cl.b.y]); if(ctrail.length>(cl.pw?26:16)) ctrail.shift(); } else ctrail.shift(); for(const q of rings) q.l-=dt; rings=rings.filter(q=>q.l>0); for(const q of pops) q.l-=dt; pops=pops.filter(q=>q.l>0); }
  for(const p of fx){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=600*dt; p.l-=dt; } fx=fx.filter(p=>p.l>0);
  draw(); requestAnimationFrame(tick); }
fit(); requestAnimationFrame(tick);
window.BL={start,get s(){return S},get save(){return save},map(w){screen="map";world=w;},startClimb,get cl(){return cl},go(x){screen=x;}};
})();
