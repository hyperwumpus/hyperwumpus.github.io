// Climb rules only (no drawing). y grows downward; higher up is more negative.
(function(root){
"use strict";
const W=360,H=640,R=17,EDGE=12,PULL=115,POWER=7.1,M=10;
const rnd=S=>{ S.seed=(S.seed*1664525+1013904223)>>>0; return S.seed/4294967296; };
const grav=S=>S.b.y<-9000?640:900;
function make(seed,c=0,m0=0){ const y0=-m0*M;
  const S={seed:seed>>>0,t:0,plats:[],stars:[],thorns:[],bubbles:[],id:0,c,m0,zaps:[],holes:[],ups:[],inv:0,rocket:0,mag:0,frz:0,skin:c===10?1:0,fire:1,chain:0,bestChain:0,why:"",topY:y0,topX:180,water:y0+170,cam:y0-430,hi:y0,started:false,best:0,score:m0,got:0,shield:c===6?1:0,tricks:0,streak:0,state:"play",ev:[],
    b:{x:180,y:y0-R,vx:0,vy:0,on:0,air:c===5?2:1,walls:0,from:0,stun:0}};
  S.plats.push({id:0,x:180,y:y0,w:336,k:"isle",v:0,dead:0}); grow(S); return S;
}
function grow(S){
  while(S.topY>S.hi-1000){
    const m=-S.topY/M, hard=Math.min(1,m/900), y=S.topY-(66+rnd(S)*34+hard*22), n=++S.id, w=92-hard*30+rnd(S)*12;
    let x=S.topX+(rnd(S)<.5?-1:1)*(70+rnd(S)*110); if(x<60||x>W-60) x=60+rnd(S)*(W-120);
    let k="log",v=0; const q=rnd(S);
    if(n>4){ if(q<.13) k="leaf"; else if(q<.32+hard*.2){ k="boat"; v=(rnd(S)<.5?-1:1)*(35+hard*55+rnd(S)*20); } else if(m>90&&q<.52+hard*.25) k="crumble"; }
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
  const low=S.water+80; for(const key of ["plats","stars","thorns","bubbles","zaps","holes","ups"]) S[key]=S[key].filter(o=>o.y<low);
}
const zapOn=(S,z)=>(S.t+z.p)%3<1.1, zapWarn=(S,z)=>(S.t+z.p)%3>2.5;
const charge=S=>{ S.b.air=S.c===5?2:1; };
function hit(S,why){ const b=S.b; if(S.inv>0||S.state!=="play") return; if(S.shield||S.skin){ if(S.shield) S.shield=0; else S.skin=0; S.inv=1.3; b.on=null; b.vy=-420; charge(S); S.ev.push(["block",b.x,b.y]); return; } S.state="over"; S.why=why; S.ev.push(["over",b.x,b.y]); }
const thornX=(S,o)=>o.x+Math.sin(S.t*1.4+o.p)*o.a;
function fling(S,vx,vy){ const b=S.b; if(S.state!=="play"||b.stun>0) return false; if(b.on==null){ if(b.air<=0) return false; b.air--; S.ev.push(["air",b.x,b.y]); } else { b.walls=0; b.from=b.on; S.ev.push(["fling"]); } b.on=null; b.vx=vx; b.vy=vy; S.started=true; return true; }
function step(S,dt){
  if(S.state!=="play") return; const b=S.b; S.t+=dt; b.stun=Math.max(0,b.stun-dt); for(const k of ["inv","mag","frz"]) S[k]=Math.max(0,S[k]-dt); if(S.rocket>0){ S.rocket-=dt; b.on=null; b.vy=-880; b.vx*=.97; S.inv=Math.max(S.inv,.5); if(S.rocket<=0){ S.rocket=0; b.vy=-520; charge(S); } }
  for(const p of S.plats){ if(p.v){ p.x+=p.v*dt; if(p.x>W-EDGE-p.w/2&&p.v>0||p.x<EDGE+p.w/2&&p.v<0) p.v=-p.v; } if(p.k==="crumble"&&p.dead>0){ p.dead+=dt; if(p.dead>(S.c===4?4:1.5)) p.gone=1; } }
  if(S.plats.some(p=>p.gone)){ S.plats=S.plats.filter(p=>!p.gone); if(b.on!=null&&!S.plats.some(p=>p.id===b.on)){ b.on=null; b.vx=0; b.vy=0; S.ev.push(["crumbled",b.x,b.y]); } }
  if(b.on!=null){ const p=S.plats.find(p=>p.id===b.on); if(p){ b.x+=p.v*dt; b.y=p.y-R; } else b.on=null; }
  else {
    const py=b.y; b.vy+=grav(S)*(S.c===7&&b.vy>0?.5:1)*dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(b.x<EDGE+R&&b.vx<0||b.x>W-EDGE-R&&b.vx>0){ b.x=b.x<180?EDGE+R:W-EDGE-R; b.vx*=-.88; b.vy=b.vy<0?b.vy*1.06-(S.c===3?130:30):(S.c===3?-220:b.vy*.7); b.walls++; S.ev.push(["wall",b.x<180?EDGE:W-EDGE,b.y,b.walls]); }
    for(const o of S.thorns) if(!o.gone&&Math.hypot(b.x-thornX(S,o),b.y-o.y)<R+13&&b.stun<=0&&S.inv<=0){ if(S.c===1&&S.fire){ S.fire=0; o.gone=1; S.got++; S.ev.push(["burn",o.x,o.y]); continue; } b.vx=(b.x<thornX(S,o)?-1:1)*170; b.vy=Math.max(60,b.vy*.2); b.stun=.45; b.walls=0; S.streak=0; S.chain=0; S.ev.push(["ouch",b.x,b.y]); }
    S.thorns=S.thorns.filter(o=>!o.gone);
    if(b.vy>0) for(const p of S.plats) if(py+R<=p.y+1&&b.y+R>=p.y&&Math.abs(b.x-p.x)<p.w/2+(S.c===4?22:8)){
      if(p.k==="leaf"){ b.y=p.y-R; b.vy=-Math.sqrt(2*grav(S)*330); charge(S); b.walls=0; S.ev.push(["leaf",p.x,p.y,p.id]); break; }
      b.y=p.y-R; b.on=p.id; b.vx=b.vy=0; charge(S); S.fire=1; S.chain=0; const up=p.id-b.from; let bonus=0;
      if(up>0){ S.streak++; if(b.walls){ bonus+=1+b.walls; S.tricks++; } if(up>=4) bonus+=2; } else S.streak=0;
      if(S.c===8) bonus*=2; S.got+=bonus; if(p.k==="crumble"&&!p.dead) p.dead=.001; S.ev.push(["land",b.x,p.y,up,b.walls,bonus,p.id]); break;
    }
  }
  for(const z of S.zaps) if(zapOn(S,z)&&b.x>z.a-6&&b.x<z.b+6&&Math.abs(b.y-z.y)<R+2) hit(S,"Zapped!");
  for(const o of S.holes){ const dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy)||1; if(d<20) hit(S,"Sucked in!"); else if(d<105&&b.on==null&&S.inv<=0){ b.vx+=dx/d*(105-d)*14*dt; b.vy+=dy/d*(105-d)*14*dt; } }
  if(S.state!=="play") return;
  S.ups=S.ups.filter(o=>{ if(Math.hypot(b.x-o.x,b.y-o.y)>R+18) return true; if(o.k==="magnet") S.mag=8; if(o.k==="freeze") S.frz=6; if(o.k==="rocket") S.rocket=1.15; S.ev.push(["up",o.x,o.y,o.k]); return false; });
  const pull=S.mag>0?140:S.c===2?80:0; if(pull) for(const o of S.stars){ const dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy)||1; if(d<pull){ o.x+=dx/d*420*dt; o.y+=dy/d*420*dt; } }
  S.stars=S.stars.filter(o=>{ if(Math.hypot(b.x-o.x,b.y-o.y)<R+15){ S.got++; charge(S); if(b.on==null){ S.chain++; S.bestChain=Math.max(S.bestChain,S.chain); if(S.chain%5===0) S.got+=5; } S.ev.push(["star",o.x,o.y,S.chain]); return false; } return true; });
  S.bubbles=S.bubbles.filter(o=>{ if(Math.hypot(b.x-o.x,b.y-o.y)<R+17){ S.shield=1; S.ev.push(["bubble",o.x,o.y]); return false; } return true; });
  const m=Math.max(0,Math.floor((-b.y-R)/M)); if(m>S.score) S.score=m;
  S.cam+=(Math.min(-430,b.y-380)-S.cam)*Math.min(1,dt*7); S.hi=Math.min(S.hi,b.y);
  if(S.started&&S.frz<=0) S.water-=(S.c===11?.78:1)*(26+Math.min(62,S.score*.11))*dt; S.water=Math.min(S.water,S.hi+820);
  if(b.y+R*.3>S.water){ if(S.shield){ S.shield=0; b.on=null; b.y=S.water-R; b.vy=-Math.sqrt(2*grav(S)*430); b.vx=(180-b.x)*.7; charge(S); b.walls=0; S.ev.push(["saved",b.x,S.water]); } else { S.state="over"; S.why="Splash!"; S.ev.push(["over",b.x,S.water]); } }
  grow(S);
}
root.BlobClimb={W,H,R,EDGE,PULL,POWER,M,make,step,fling,grav,thornX,zapOn,zapWarn};
})(typeof window==="undefined"?globalThis:window);
