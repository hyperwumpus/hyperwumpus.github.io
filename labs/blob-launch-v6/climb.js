// Climb rules only (no drawing). y grows downward; higher up is more negative.
(function(root){
"use strict";
const W=360,H=640,R=17,EDGE=12,PULL=115,POWER=7.1,M=10;
const FULL=12, STEER=[0,5,8,10];
// Deals: every one gives something and takes something, for the rest of the climb. One pair waits at each fork.
const DEALS={ third:["Third Fling","+1 fling in the air","Every fling is 12% weaker"], arms:["Long Arms","Flings are 18% stronger","Water rises 30% faster"], spring:["Bouncy Boots","Every ledge bounces you","You can never stand still"], glass:["Glass Blob","Stars count triple","Thorns end the climb"], rider:["Wall Rider","Walls kick you up and refill a fling","Ledges are a third thinner"], tide:["Slow Tide","Water rises 35% slower","Your power button is gone"], feather:["Feather","You fall much slower","Boats move twice as fast"], magnet:["Everyone Loves You","Stars fly to you","So do thorns"], gamble:["Double Down","Doubles every star you hold","The water jumps right below you"], frost:["Cold Stars","Each star freezes the water 1.2 s","Stars don't charge your power"] };
const FORK=k=>70+k*110; // metres
const has=(S,d)=>S.deals.includes(d), str=S=>(has(S,"third")?.88:1)*(has(S,"arms")?1.18:1);
const rnd=S=>{ S.seed=(S.seed*1664525+1013904223)>>>0; return S.seed/4294967296; };
const grav=S=>S.b.y<-9000?640:900;
function make(seed,c=0,m0=0){ const y0=-m0*M;
  const S={seed:seed>>>0,t:0,plats:[],stars:[],thorns:[],bubbles:[],id:0,c:-1,pc:c,pw:null,ch:FULL,tx:null,uses:0,fid:1e6,m0,zaps:[],holes:[],ups:[],deals:[],forks:[],fk:0,inv:0,rocket:0,mag:0,frz:0,skin:0,fire:1,chain:0,bestChain:0,why:"",topY:y0,topX:180,water:y0+170,cam:y0-430,hi:y0,started:false,best:0,score:m0,got:0,shield:0,tricks:0,streak:0,state:"play",ev:[],
    b:{x:180,y:y0-R,vx:0,vy:0,on:0,air:1,walls:0,from:0,stun:0}};
  S.plats.push({id:0,x:180,y:y0,w:336,k:"isle",v:0,dead:0}); while(FORK(S.fk)<=m0+20) S.fk++; grow(S); return S;
}
function grow(S){
  while(S.topY>S.hi-1000){
    const fy=-FORK(S.fk)*M; if(S.topY-60<=fy){ const left=Object.keys(DEALS).filter(d=>!S.deals.includes(d)&&!S.forks.some(f=>f.o.includes(d))); if(left.length>1){ const a=left.splice(Math.floor(rnd(S)*left.length),1)[0], b=left[Math.floor(rnd(S)*left.length)], y=S.topY-78, id=++S.id; S.plats.push({id,x:180,y,w:336,k:"rest",v:0,dead:0}); S.forks.push({y,id,o:[a,b],on:false,done:false}); S.stars=S.stars.filter(o=>o.y>y-20||o.y<y-200); S.topY=y-190; S.topX=180; } S.fk++; continue; }
    const m=-S.topY/M, hard=Math.min(1,m/900), y=S.topY-(66+rnd(S)*34+hard*22), n=++S.id, w=(92-hard*30+rnd(S)*12)*(has(S,'rider')?.67:1);
    let x=S.topX+(rnd(S)<.5?-1:1)*(70+rnd(S)*110); if(x<60||x>W-60) x=60+rnd(S)*(W-120);
    let k="log",v=0; const q=rnd(S);
    if(n>4){ if(q<.13) k="leaf"; else if(q<.32+hard*.2){ k="boat"; v=(rnd(S)<.5?-1:1)*(35+hard*55+rnd(S)*20)*(has(S,'feather')?2:1); } else if(m>90&&q<.52+hard*.25) k="crumble"; }
    S.plats.push({id:n,x,y,w:k==="leaf"?74:w,k,v,dead:0});
    if(rnd(S)<.62){ const sx=30+rnd(S)*(W-60); S.stars.push({x:sx,y:y-34-rnd(S)*20}); if(rnd(S)<.3) S.stars.push({x:sx<180?sx+30:sx-30,y:y-58}); }
    if(m>70&&rnd(S)<.1+hard*.16) S.thorns.push({x:x<180?250+rnd(S)*60:50+rnd(S)*60,y:y-38,a:rnd(S)<.5?0:26,p:rnd(S)*6});
    if(n%38===20) S.bubbles.push({x:x<180?300:60,y:y-46});
    if(n%13===6){ let sx=x; for(let i=0;i<6;i++){ sx=Math.max(45,Math.min(W-45,sx+(rnd(S)<.5?-1:1)*(30+rnd(S)*45))); S.stars.push({x:sx,y:y-70-i*64}); } }
    if(m>220&&n%(m<500?16:10)===4) S.zaps.push({a:x<180?180:EDGE,b:x<180?W-EDGE:180,y:y-40,p:rnd(S)*3});
    if(m>650&&n%19===9) S.holes.push({x:x<180?285:75,y:y-48});
    if(n%17===8){ const k=["magnet","rocket","freeze"][Math.floor(rnd(S)*(m>400?3:m>150?2:1))]; S.ups.push({x:x<180?x+60:x-60,y:y-44,k}); }
    S.topY=y; S.topX=x;
  }
  const low=S.water+80; S.forks=S.forks.filter(f=>f.y<low); for(const key of ["plats","stars","thorns","bubbles","zaps","holes","ups"]) S[key]=S[key].filter(o=>o.y<low);
}
const zapOn=(S,z)=>(S.t+z.p)%3<1.1, zapWarn=(S,z)=>(S.t+z.p)%3>2.5;
const charge=S=>{ S.b.air=1+(has(S,'third')?1:0); };
function claim(S,f,i){ const d=f.o[i],b=S.b; f.done=true; f.pick=i; S.deals.push(d); if(d==="rider") for(const p of S.plats) if(p.k!=="rest"&&p.k!=="isle") p.w*=.67; if(d==="feather") for(const p of S.plats) p.v*=2; if(d==="gamble"){ S.got*=2; S.water=Math.min(S.water,b.y+360); } if(d==="tide"){ S.ch=0; } charge(S); S.inv=Math.max(S.inv,.8); S.ev.push(["deal",b.x,b.y,d]); }
const deciding=S=>S.forks.some(f=>f.on&&!f.done);
function hit(S,why){ const b=S.b; if(S.inv>0||S.state!=="play") return; if(S.shield||S.skin){ if(S.shield) S.shield=0; else S.skin=0; S.inv=1.3; b.on=null; b.vy=-420; charge(S); S.ev.push(["block",b.x,b.y]); return; } S.state="over"; S.why=why; S.ev.push(["over",b.x,b.y]); }
const juice=(S,n)=>{ if(!S.pw&&!has(S,'tide')) S.ch=Math.min(FULL,S.ch+n); };
function smash(S,rad){ const b=S.b, eat=(x,y)=>{ S.got++; S.ev.push(["burn",x,y]); return false; };
  S.thorns=S.thorns.filter(o=>Math.hypot(b.x-thornX(S,o),b.y-o.y)>rad+13||eat(thornX(S,o),o.y));
  S.holes=S.holes.filter(o=>Math.hypot(b.x-o.x,b.y-o.y)>rad+17||eat(o.x,o.y));
  S.zaps=S.zaps.filter(z=>Math.abs(b.y-z.y)>rad+4||b.x<z.a-rad||b.x>z.b+rad||eat(b.x,z.y)); }
function power(S){
  const b=S.b; if(S.state!=="play"||S.pw||S.ch<FULL||has(S,'tide')) return false; const k=S.pc; S.ch=0; S.uses++; S.started=true; b.stun=0; S.inv=Math.max(S.inv,1); S.tx=null; S.ev.push(["power",b.x,b.y,k]); charge(S);
  const go=vy=>{ b.on=null; b.vx=0; b.vy=vy; b.walls=0; };
  if(k===0){ go(-430); S.pw={k,t:3,T:3}; }
  if(k===1) S.pw={k,t:7,T:7,n:3,d:0};
  if(k===2){ for(const [key,f] of [["thorns",o=>[thornX(S,o),o.y]],["holes",o=>[o.x,o.y]],["zaps",o=>[(o.a+o.b)/2,o.y]]]) S[key]=S[key].filter(o=>{ const [x,y]=f(o); if(Math.abs(y-b.y)>560) return true; for(let i=0;i<3;i++) S.stars.push({x:Math.max(30,Math.min(W-30,x+(i-1)*30)),y}); return false; }); for(let i=0;i<10;i++) S.stars.push({x:b.x+Math.cos(i*.628)*120,y:b.y-160+Math.sin(i*.628)*120}); go(-780*Math.sqrt(grav(S)/900)); S.pw={k,t:2.2,T:2.2}; }
  if(k===3){ go(-340); b.vx=640; S.pw={k,t:3.4,T:3.4}; }
  if(k===4){ b.on=null; S.pw={k,t:4,T:4,n:4,h:0}; hook(S); }
  if(k===5){ go(-480); S.pw={k,t:2.7,T:2.7}; }
  if(k===6){ const x=Math.max(70,Math.min(W-70,b.x)); b.x=x; for(let i=0;i<9;i++) S.plats.push({id:S.fid++,x,y:b.y-50-i*125,w:84,k:"foam",v:0,dead:0}); go(-620*Math.sqrt(grav(S)/900)); S.pw={k,t:.5,T:.5}; }
  if(k===7) S.pw={k,t:3.2,T:3.2};
  if(k===8){ go(-760*Math.sqrt(grav(S)/900)); S.pw={k,t:5.5,T:5.5}; }
  if(k===9){ for(const p of S.plats) if(p.y<b.y+260&&p.y>b.y-1050&&p.k!=="isle"){ p.k="leaf"; p.v=0; p.w=Math.max(p.w,84); p.dead=0; S.stars.push({x:p.x,y:p.y-60},{x:p.x,y:p.y-110}); } go(-640*Math.sqrt(grav(S)/900)); S.pw={k,t:.5,T:.5}; }
  if(k===10){ go(-800); S.pw={k,t:1.6,T:1.6}; }
  if(k===11){ go(-900); S.pw={k,t:1.5,T:1.5}; }
  return true;
}
function hook(S){ const b=S.b,w=S.pw,c=S.plats.filter(p=>p.y<b.y-90&&p.y>b.y-370).sort((a,b)=>a.y-b.y)[0]; if(!c||w.n<=0){ w.t=0; return; } w.n--; w.id=c.id; w.x0=b.x; w.y0=b.y; w.h=0; S.ev.push(["hook",c.x,c.y]); }
function endPower(S){ const k=S.pw.k,b=S.b; S.pw=null; S.inv=Math.max(S.inv,.6); charge(S); if([0,3,5,10,11].includes(k)) b.vy=-430; if(k===3) b.vx*=.35; if(k===5) S.water=b.y+820; S.ev.push(["pend",b.x,b.y]); }
function pwMove(S,dt){ // true when the power is steering the blob
  const w=S.pw,b=S.b; if(!w) return false; w.t-=dt; if(w.t<=0){ endPower(S); return false; }
  const steer=v=>{ if(S.tx!=null) b.vx=Math.max(-520,Math.min(520,(S.tx-b.x)*9)); else b.vx*=.95; b.vy=v; b.x=Math.max(EDGE+R,Math.min(W-EDGE-R,b.x+b.vx*dt)); b.y+=b.vy*dt; };
  if(w.k!==1||w.d>0) S.inv=Math.max(S.inv,.2);
  if(w.k===0){ steer(-430); smash(S,R); return true; }
  if(w.k===5){ steer(-480); smash(S,R+10); S.water=b.y+24; return true; }
  if(w.k===10){ steer(-800); smash(S,46); return true; }
  if(w.k===11){ steer(-900+(1-w.t/w.T)*250); smash(S,90); return true; }
  if(w.k===3){ b.x+=b.vx*dt; b.y-=340*dt; b.vy=-340; if(b.x<EDGE+R&&b.vx<0||b.x>W-EDGE-R&&b.vx>0){ b.vx=-b.vx; S.got++; S.ev.push(["ping",b.x,b.y]); } smash(S,R+8); return true; }
  if(w.k===4){ const p=S.plats.find(p=>p.id===w.id); w.h+=dt/.26; if(!p||w.h>=1){ if(p){ b.x=p.x; b.y=p.y-R; S.ev.push(["land",b.x,p.y,1,0,0,p.id]); } if(w.n>0) hook(S); else { w.t=0; if(p){ b.on=p.id; b.from=p.id; } } return true; } const e=w.h*w.h; b.x=w.x0+(p.x-w.x0)*e; b.y=w.y0+(p.y-R-w.y0)*e; b.vy=-500; smash(S,R+8); return true; }
  if(w.k===1&&w.d>0){ w.d-=dt; b.x+=b.vx*dt; b.y+=b.vy*dt; if(b.x<EDGE+R&&b.vx<0||b.x>W-EDGE-R&&b.vx>0){ b.vx=-b.vx; S.ev.push(["wall",b.x,b.y,1]); } smash(S,R+16); if(w.d<=0){ b.vx*=.12; b.vy*=.12; if(w.n<=0) w.t=0; } return true; }
  if(w.k===7) charge(S);
  if(w.k===8){ smash(S,50); if(S.tx!=null) b.vx=Math.max(-420,Math.min(420,(S.tx-b.x)*7)); }
  return false;
}
const thornX=(S,o)=>o.x+Math.sin(S.t*1.4+o.p)*o.a;
function fling(S,vx,vy){ const b=S.b; if(S.state!=="play"||b.stun>0) return false;
  if(S.pw&&S.pw.k===1&&S.pw.n>0){ if(S.pw.d>0) return false; const q=Math.hypot(vx,vy)||1; b.on=null; b.vx=vx/q*1150; b.vy=vy/q*1150; S.pw.d=.27; S.pw.n--; S.started=true; S.ev.push(["dash",b.x,b.y]); return true; }
  if(S.pw&&S.pw.k!==1&&S.pw.k!==7) return false; if(b.on==null){ if(b.air<=0) return false; b.air--; S.ev.push(["air",b.x,b.y]); } else { b.walls=0; b.from=b.on; S.ev.push(["fling"]); } b.on=null; b.vx=vx; b.vy=vy; S.started=true; return true; }
function step(S,dt){
  if(S.state!=="play") return; const b=S.b, stop=S.pw&&S.pw.k===7; if(!stop) S.t+=dt; b.stun=Math.max(0,b.stun-dt); for(const k of ["inv","mag","frz"]) S[k]=Math.max(0,S[k]-dt); if(S.rocket>0){ S.rocket-=dt; b.on=null; b.vy=-880; b.vx*=.97; S.inv=Math.max(S.inv,.5); if(S.rocket<=0){ S.rocket=0; b.vy=-520; charge(S); } }
  if(!stop) for(const p of S.plats){ if(p.v){ p.x+=p.v*dt; if(p.x>W-EDGE-p.w/2&&p.v>0||p.x<EDGE+p.w/2&&p.v<0) p.v=-p.v; } if(p.k==="crumble"&&p.dead>0){ p.dead+=dt; if(p.dead>(S.c===4?4:1.5)) p.gone=1; } }
  if(S.plats.some(p=>p.gone)){ S.plats=S.plats.filter(p=>!p.gone); if(b.on!=null&&!S.plats.some(p=>p.id===b.on)){ b.on=null; b.vx=0; b.vy=0; S.ev.push(["crumbled",b.x,b.y]); } }
  if(pwMove(S,dt)){} else if(b.on!=null){ const p=S.plats.find(p=>p.id===b.on); if(p){ if(!stop) b.x+=p.v*dt; b.y=p.y-R; } else b.on=null; }
  else {
    const py=b.y; b.vy+=grav(S)*(has(S,'feather')&&b.vy>0?.5:1)*(stop?.45:S.pw&&S.pw.k===1?.18:1)*dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(b.x<EDGE+R&&b.vx<0||b.x>W-EDGE-R&&b.vx>0){ b.x=b.x<180?EDGE+R:W-EDGE-R; b.vx*=-.88; b.vy=b.vy<0?b.vy*1.06-(S.c===3?130:30):(S.c===3?-220:b.vy*.7); b.walls++; if(has(S,'rider')&&b.walls<4){ b.vy-=150; b.air=Math.max(b.air,1); } S.ev.push(["wall",b.x<180?EDGE:W-EDGE,b.y,b.walls]); }
    for(const o of S.thorns) if(!o.gone&&Math.hypot(b.x-thornX(S,o),b.y-o.y)<R+13&&b.stun<=0&&S.inv<=0){ if(has(S,'glass')){ hit(S,'Shattered!'); if(S.state!=='play') return; continue; } if(S.c===1&&S.fire){ S.fire=0; o.gone=1; S.got++; S.ev.push(["burn",o.x,o.y]); continue; } b.vx=(b.x<thornX(S,o)?-1:1)*170; b.vy=Math.max(60,b.vy*.2); b.stun=.45; b.walls=0; S.streak=0; S.chain=0; S.ev.push(["ouch",b.x,b.y]); }
    S.thorns=S.thorns.filter(o=>!o.gone);
    if(b.vy>0) for(const p of S.plats) if(py+R<=p.y+1&&b.y+R>=p.y&&Math.abs(b.x-p.x)<p.w/2+(S.c===4?22:8)){
      if(S.pw&&S.pw.k===8){ b.y=p.y-R; b.vy=-Math.sqrt(2*grav(S)*380); if(p.k!=="isle") p.gone=1; S.got++; S.ev.push(["stomp",p.x,p.y]); break; }
      if(has(S,"spring")&&p.k!=="rest"&&p.k!=="isle"&&p.k!=="leaf"&&p.k!=="foam"){ b.y=p.y-R; b.vy=-Math.sqrt(2*grav(S)*230); charge(S); b.walls=0; if(p.k==="crumble"&&!p.dead) p.dead=.001; S.ev.push(["leaf",p.x,p.y,p.id]); break; }
      if(p.k==="leaf"||p.k==="foam"){ b.y=p.y-R; b.vy=-Math.sqrt(2*grav(S)*330); charge(S); b.walls=0; S.ev.push(["leaf",p.x,p.y,p.id]); break; }
      b.y=p.y-R; b.on=p.id; b.vx=b.vy=0; charge(S); if(p.k==='rest'){ const f=S.forks.find(f=>f.id===p.id); if(f&&!f.on&&!f.done){ f.on=true; S.ev.push(['fork',b.x,p.y]); } } S.fire=1; S.chain=0; const up=p.id-b.from; let bonus=0;
      if(up>0){ S.streak++; if(b.walls){ juice(S,2); bonus+=1+b.walls; S.tricks++; } if(up>=4) bonus+=2; } else S.streak=0;
      if(S.c===8) bonus*=2; S.got+=bonus; if(p.k==="crumble"&&!p.dead) p.dead=.001; S.ev.push(["land",b.x,p.y,up,b.walls,bonus,p.id]); break;
    }
  }
  for(const z of S.zaps) if(zapOn(S,z)&&b.x>z.a-6&&b.x<z.b+6&&Math.abs(b.y-z.y)<R+2) hit(S,"Zapped!");
  for(const o of S.holes){ const dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy)||1; if(d<20) hit(S,"Sucked in!"); else if(d<105&&b.on==null&&S.inv<=0){ b.vx+=dx/d*(105-d)*14*dt; b.vy+=dy/d*(105-d)*14*dt; } }
  if(S.state!=="play") return;
  for(const f of S.forks){ if(f.done) continue; if(b.y<f.y-230){ f.done=true; f.pick=-1; if(f.on) S.ev.push(["nodeal",b.x,b.y]); continue; } if(f.on&&!S.pw&&b.on==null) for(const i of [0,1]){ const cx=i?267:93; if(Math.abs(b.x-cx)<76&&Math.abs(b.y-(f.y-118))<44+R*.5){ claim(S,f,i); break; } } }
  if(has(S,"magnet")) for(const o of S.thorns){ const x=thornX(S,o),dx=b.x-x,dy=b.y-o.y,d=Math.hypot(dx,dy)||1; if(d<150&&!stop){ o.x+=dx/d*34*dt; o.y+=dy/d*34*dt; } }
  S.ups=S.ups.filter(o=>{ if(Math.hypot(b.x-o.x,b.y-o.y)>R+18) return true; if(o.k==="magnet") S.mag=8; if(o.k==="freeze") S.frz=6; if(o.k==="rocket") S.rocket=1.15; S.ev.push(["up",o.x,o.y,o.k]); return false; });
  const pull=S.pw&&S.pw.k===2?520:has(S,'magnet')?150:S.mag>0?140:S.c===2?80:0; if(pull) for(const o of S.stars){ const dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy)||1; if(d<pull){ const v=(S.pw&&S.pw.k===2?1500:420)*dt; if(v>=d){ o.x=b.x; o.y=b.y; } else { o.x+=dx/d*v; o.y+=dy/d*v; } } }
  S.stars=S.stars.filter(o=>{ if(Math.hypot(b.x-o.x,b.y-o.y)<R+15+(S.pw&&S.pw.k===8?32:0)){ S.got+=has(S,'glass')?3:1; if(has(S,'frost')) S.frz=Math.max(S.frz,1.2); else juice(S,1); charge(S); if(b.on==null){ S.chain++; S.bestChain=Math.max(S.bestChain,S.chain); if(S.chain%5===0) S.got+=5; } S.ev.push(["star",o.x,o.y,S.chain]); return false; } return true; });
  S.bubbles=S.bubbles.filter(o=>{ if(Math.hypot(b.x-o.x,b.y-o.y)<R+17){ S.shield=1; S.ev.push(["bubble",o.x,o.y]); return false; } return true; });
  const m=Math.max(0,Math.floor((-b.y-R)/M)); if(m>S.score) S.score=m;
  S.cam+=(Math.min(-430,b.y-380)-S.cam)*Math.min(1,dt*7); S.hi=Math.min(S.hi,b.y);
  if(S.started&&S.frz<=0&&!S.pw&&!deciding(S)) S.water-=(has(S,'tide')?.65:1)*(has(S,'arms')?1.3:1)*(26+Math.min(62,S.score*.11))*dt; S.water=Math.min(S.water,S.hi+820);
  if(b.y+R*.3>S.water&&!(S.pw&&S.pw.k===5)){ if(S.shield){ S.shield=0; b.on=null; b.y=S.water-R; b.vy=-Math.sqrt(2*grav(S)*430); b.vx=(180-b.x)*.7; charge(S); b.walls=0; S.ev.push(["saved",b.x,S.water]); } else { S.state="over"; S.why="Splash!"; S.ev.push(["over",b.x,S.water]); } }
  grow(S);
}
root.BlobClimb={W,H,R,EDGE,PULL,POWER,M,make,step,fling,grav,thornX,zapOn,zapWarn,power,FULL,STEER,DEALS,FORK,has,str,deciding};
})(typeof window==="undefined"?globalThis:window);
