// Game rules only: no drawing, so levels can be play-tested by a script.
(function(root){
"use strict";
const W=360,H=640,PULL=115,POWER=8.4,HOME={x:180,y:540},R=19,SLOTS=[165,220,275,330,385];
const rnd=S=>{ S.seed=(S.seed*1664525+1013904223)>>>0; return S.seed/4294967296; };
function make(L,i){
  const S={L,seed:(i+1)*7919,time:0,ferries:[],toSpawn:L.n,left:L.n*L.seats+L.spare,seatsLeft:L.n*L.seats,misses:0,streak:0,best:0,flying:null,cur:null,next:null,state:"play",ev:[],lastCi:-1};
  for(let k=0;k<L.on;k++) spawn(S);
  S.cur=pick(S); S.next=pick(S,S.cur); return S;
}
function spawn(S){
  if(S.toSpawn<=0) return; S.toSpawn--;
  const used=S.ferries.filter(f=>!f.leaving), free=SLOTS.filter(y=>!used.some(f=>Math.abs(f.y-y)<54)), cols=[0,1,2,3,4,5,6].filter(c=>c!==S.lastCi&&!used.some(f=>f.ci===c));
  const y=free[Math.floor(rnd(S)*free.length)], ci=cols[Math.floor(rnd(S)*cols.length)], dir=rnd(S)<.5?-1:1; S.lastCi=ci;
  S.ferries.push({ci,y,v:dir*S.L.speed*(.85+rnd(S)*.3),x:dir>0?-60:W+60,w:S.L.w,seats:0,leaving:false,bump:0,ph:rnd(S)*6});
}
const needs=S=>S.ferries.filter(f=>!f.leaving).flatMap(f=>Array(S.L.seats-f.seats).fill(f.ci));
function pick(S,without){ const n=needs(S); if(without!=null){ const k=n.indexOf(without); if(k>=0) n.splice(k,1); const other=n.filter(c=>c!==without); if(other.length) return other[Math.floor(rnd(S)*other.length)]; } return n.length?n[Math.floor(rnd(S)*n.length)]:null; }
const wind=(S,t=S.time)=>S.L.wind+(S.L.gust?S.L.gust*Math.sin(t*.8):0);
const rocks=(S,t=S.time)=>S.L.rocks.map(([y,a,s,r])=>({x:W/2+Math.sin(t*s)*a,y,r}));
const pads=(S,t=S.time)=>S.L.pads.map(([x,y,w,a,s])=>({x:x+Math.sin(t*s)*a,y,w}));
function shoot(S,vx,vy){ if(S.state!=="play"||S.flying||S.left<=0||S.cur==null) return false; S.flying={x:HOME.x,y:HOME.y,vx,vy,ci:S.cur,trick:0,pads:0,bumps:0,warp:0,life:0}; S.left--; S.ev.push(["shoot"]); return true; }
function swap(S){ if(S.flying||S.next==null||S.state!=="play") return; [S.cur,S.next]=[S.next,S.cur]; S.ev.push(["swap"]); }
function end(S,landed){
  const b=S.flying; S.flying=null;
  if(landed){ S.streak++; if(b.trick&&S.seatsLeft>0){ S.left++; S.ev.push(["trick"]); } S.best=Math.max(S.best,S.streak); if(S.streak%3===0&&S.seatsLeft>0){ S.left++; S.ev.push(["bonus"]); } }
  else { S.streak=0; S.misses++; S.ev.push(["splash",b.x]); }
  if(S.seatsLeft===0){ S.state="won"; S.ev.push(["won"]); return; }
  if(S.left<=0){ S.state="lost"; S.ev.push(["lost"]); return; }
  if(landed){ S.cur=S.next!=null?S.next:pick(S); S.next=pick(S,S.cur); }
}
function step(S,dt){
  S.time+=dt; const L=S.L;
  for(const f of S.ferries){
    f.bump=Math.max(0,f.bump-dt*4);
    if(f.leaving){ f.x+=Math.sign(f.v)*260*dt; continue; }
    f.x+=f.v*dt*(L.stop?Math.max(0,Math.min(1.5,Math.sin(S.time*1.3+f.ph)*2+.6)):1);
    if(f.x>W-f.w/2-4&&f.v>0) f.v=-f.v; if(f.x<f.w/2+4&&f.v<0) f.v=-f.v;
  }
  S.ferries=S.ferries.filter(f=>!(f.leaving&&(f.x<-90||f.x>W+90)));
  const b=S.flying; if(!b) return;
  const py=b.y; b.life+=dt; b.warp-=dt; b.vy+=L.G*dt; b.vx+=wind(S)*dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
  if(b.x<R||b.x>W-R){ b.x=b.x<R?R:W-R; b.vx*=-.85; b.trick++; S.ev.push(["wall"]); }
  for(const k of rocks(S)){ const dx=b.x-k.x,dy=b.y-k.y,d=Math.hypot(dx,dy)||1,m=k.r+R*.8; if(d<m){ const nx=dx/d,ny=dy/d,dot=b.vx*nx+b.vy*ny; if(dot<0){ b.vx=(b.vx-2*dot*nx)*.65; b.vy=(b.vy-2*dot*ny)*.65; S.ev.push(["rock"]); b.trick++; } b.x=k.x+nx*m; b.y=k.y+ny*m; } }
  if(L.portals&&b.warp<=0){ const [x1,y1,x2,y2]=L.portals; for(const [a,c,p,q] of [[x1,y1,x2,y2],[x2,y2,x1,y1]]) if(Math.hypot(b.x-a,b.y-c)<25){ b.x=p; b.y=q; b.warp=.6; b.trick++; S.ev.push(["warp",p,q]); return; } }
  if(b.vy>0){
    for(const p of pads(S)) if(b.pads<3&&py<=p.y-R*.7&&b.y>=p.y-R*.7&&Math.abs(b.x-p.x)<p.w/2+4){ b.pads++; b.trick++; b.y=p.y-R*.7; b.vy=-Math.sqrt(2*L.G*300); S.ev.push(["pad",p.x,p.y]); return; }
    for(const f of S.ferries){ const deck=f.y-R*.6;
      if(!f.leaving&&py<=deck&&b.y>=deck&&Math.abs(b.x-f.x)<f.w/2+4){
        if(b.ci===f.ci){ const mid=Math.abs(b.x-f.x)<9; f.seats++; f.bump=1; S.seatsLeft--; S.ev.push(["land",b.x,deck,b.ci,mid]);
          if(f.seats===L.seats){ f.leaving=true; S.ev.push(["away"]); spawn(S); }
          end(S,true); return; }
        if(b.bumps<2){ b.bumps++; b.vy=-260; b.vx*=.5; b.y=deck; S.ev.push(["wrong"]); return; }
      } }
  }
  if((b.y>HOME.y+50&&b.vy>0)||b.life>9) end(S,false);
}
const stars=S=>S.misses<=1?3:S.misses<=4?2:1;
root.BlobCore={W,H,PULL,POWER,HOME,R,make,step,shoot,swap,wind,rocks,pads,stars};
})(typeof window==="undefined"?globalThis:window);
