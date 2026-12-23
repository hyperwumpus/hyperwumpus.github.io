// Climb rules only (no drawing). y grows downward; higher up is more negative.
(function(root){
"use strict";
const W=360,H=640,R=17,EDGE=12,PULL=115,POWER=7.1,M=10;
const rnd=S=>{ S.seed=(S.seed*1664525+1013904223)>>>0; return S.seed/4294967296; };
const grav=S=>S.b.y<-9000?640:900;
function make(seed){
  const S={seed:seed>>>0,t:0,plats:[],stars:[],thorns:[],bubbles:[],id:0,topY:0,topX:180,water:170,cam:-430,hi:0,started:false,best:0,score:0,got:0,shield:0,tricks:0,streak:0,state:"play",ev:[],
    b:{x:180,y:-R,vx:0,vy:0,on:0,air:1,walls:0,from:0,stun:0}};
  S.plats.push({id:0,x:180,y:0,w:336,k:"isle",v:0,dead:0}); grow(S); return S;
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
    S.topY=y; S.topX=x;
  }
  const low=S.water+80; for(const key of ["plats","stars","thorns","bubbles"]) S[key]=S[key].filter(o=>o.y<low);
}
const thornX=(S,o)=>o.x+Math.sin(S.t*1.4+o.p)*o.a;
function fling(S,vx,vy){ const b=S.b; if(S.state!=="play"||b.stun>0) return false; if(b.on==null){ if(b.air<=0) return false; b.air--; S.ev.push(["air",b.x,b.y]); } else { b.walls=0; b.from=b.on; S.ev.push(["fling"]); } b.on=null; b.vx=vx; b.vy=vy; S.started=true; return true; }
function step(S,dt){
  if(S.state!=="play") return; const b=S.b; S.t+=dt; b.stun=Math.max(0,b.stun-dt);
  for(const p of S.plats){ if(p.v){ p.x+=p.v*dt; if(p.x>W-EDGE-p.w/2&&p.v>0||p.x<EDGE+p.w/2&&p.v<0) p.v=-p.v; } if(p.k==="crumble"&&p.dead>0){ p.dead+=dt; if(p.dead>1.5) p.gone=1; } }
  if(S.plats.some(p=>p.gone)){ S.plats=S.plats.filter(p=>!p.gone); if(b.on!=null&&!S.plats.some(p=>p.id===b.on)){ b.on=null; b.vx=0; b.vy=0; S.ev.push(["crumbled",b.x,b.y]); } }
  if(b.on!=null){ const p=S.plats.find(p=>p.id===b.on); if(p){ b.x+=p.v*dt; b.y=p.y-R; } else b.on=null; }
  else {
    const py=b.y; b.vy+=grav(S)*dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(b.x<EDGE+R&&b.vx<0||b.x>W-EDGE-R&&b.vx>0){ b.x=b.x<180?EDGE+R:W-EDGE-R; b.vx*=-.88; b.vy=b.vy<0?b.vy*1.06-30:b.vy*.7; b.walls++; S.ev.push(["wall",b.x<180?EDGE:W-EDGE,b.y,b.walls]); }
    for(const o of S.thorns) if(Math.hypot(b.x-thornX(S,o),b.y-o.y)<R+13&&b.stun<=0){ b.vx=(b.x<thornX(S,o)?-1:1)*170; b.vy=Math.max(60,b.vy*.2); b.stun=.45; b.walls=0; S.streak=0; S.ev.push(["ouch",b.x,b.y]); }
    if(b.vy>0) for(const p of S.plats) if(py+R<=p.y+1&&b.y+R>=p.y&&Math.abs(b.x-p.x)<p.w/2+8){
      if(p.k==="leaf"){ b.y=p.y-R; b.vy=-Math.sqrt(2*grav(S)*330); b.air=1; b.walls=0; S.ev.push(["leaf",p.x,p.y,p.id]); break; }
      b.y=p.y-R; b.on=p.id; b.vx=b.vy=0; b.air=1; const up=p.id-b.from; let bonus=0;
      if(up>0){ S.streak++; if(b.walls){ bonus+=1+b.walls; S.tricks++; } if(up>=4) bonus+=2; } else S.streak=0;
      S.got+=bonus; if(p.k==="crumble"&&!p.dead) p.dead=.001; S.ev.push(["land",b.x,p.y,up,b.walls,bonus,p.id]); break;
    }
  }
  S.stars=S.stars.filter(o=>{ if(Math.hypot(b.x-o.x,b.y-o.y)<R+15){ S.got++; b.air=1; S.ev.push(["star",o.x,o.y]); return false; } return true; });
  S.bubbles=S.bubbles.filter(o=>{ if(Math.hypot(b.x-o.x,b.y-o.y)<R+17){ S.shield=1; S.ev.push(["bubble",o.x,o.y]); return false; } return true; });
  const m=Math.max(0,Math.floor((-b.y-R)/M)); if(m>S.score) S.score=m;
  S.cam+=(Math.min(-430,b.y-380)-S.cam)*Math.min(1,dt*7); S.hi=Math.min(S.hi,b.y);
  if(S.started) S.water-=(26+Math.min(62,S.score*.11))*dt; S.water=Math.min(S.water,S.hi+820);
  if(b.y+R*.3>S.water){ if(S.shield){ S.shield=0; b.on=null; b.y=S.water-R; b.vy=-Math.sqrt(2*grav(S)*430); b.vx=(180-b.x)*.7; b.air=1; b.walls=0; S.ev.push(["saved",b.x,S.water]); } else { S.state="over"; S.ev.push(["over",b.x,S.water]); } }
  grow(S);
}
root.BlobClimb={W,H,R,EDGE,PULL,POWER,M,make,step,fling,grav,thornX};
})(typeof window==="undefined"?globalThis:window);
