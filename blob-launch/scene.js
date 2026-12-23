// Moving backdrops: sky that changes with height, drifting clouds, parallax islands, weather.
(() => {
"use strict";
const W=360,H=640;
const Z=[ // height in m, sky top, sky bottom, hills, name, weather
 [0,"#2f8f97","#a8dcc0","#2f7a6b","Sprout Shore","leaf"],
 [150,"#2a7fc0","#bfe8f2","#3f8fa6","Cloud Steps","puff"],
 [400,"#7c3a63","#ffb27a","#8a4560","Ember Sunset","ember"],
 [700,"#1c1c52","#7a5aa8","#3a3470","Firefly Night","fly"],
 [900,"#07071f","#2c1f5c","#241c4a","Outer Space","dust"]];
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), mix=(a,b,t)=>{ const p=hex(a),q=hex(b); return "rgb("+p.map((v,i)=>Math.round(v+(q[i]-v)*t))+")"; };
function zone(m){ let i=0; while(i<Z.length-1&&m>=Z[i+1][0]) i++; const n=Z[Math.min(i+1,Z.length-1)],t=i===Z.length-1?0:Math.max(0,Math.min(1,(m-(n[0]-60))/60)); return {i,t,a:Z[i],b:n}; }
const wrap=(v,n)=>((v%n)+n)%n, seed=i=>{ const x=Math.sin(i*127.1)*43758.5; return x-Math.floor(x); };
let base=null;
function baseArt(img){ if(base||!img.complete||!img.naturalWidth) return base; base=document.createElement("canvas"); base.width=W*2; base.height=H*2; const c=base.getContext("2d"),s=Math.max(W*2/img.naturalWidth,H*2/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s; c.drawImage(img,(W*2-w)/2,(H*2-h)/2,w,h); c.globalCompositeOperation="destination-out"; const q=c.createLinearGradient(0,0,0,H); q.addColorStop(0,"#000"); q.addColorStop(1,"#0000"); c.fillStyle=q; c.fillRect(0,0,W*2,H*2); return base; }
function cloud(g,x,y,s,a,col="#fff"){ g.globalAlpha=a; g.fillStyle=col; g.beginPath(); g.ellipse(x,y,46*s,13*s,0,0,7); g.ellipse(x-17*s,y-9*s,19*s,14*s,0,0,7); g.ellipse(x+13*s,y-13*s,23*s,18*s,0,0,7); g.fill(); g.globalAlpha=1; }
function weather(g,kind,t,scroll,n=22){
  for(let i=0;i<n;i++){ const a=seed(i),b=seed(i+50),c=seed(i+99); let x,y;
    if(kind==="ember"){ x=wrap(a*W+Math.sin(t+i)*14,W); y=wrap(b*H-t*(24+c*30)+scroll*.7,H); g.globalAlpha=.35+.4*Math.sin(t*3+i); g.fillStyle="#ffd08a"; g.beginPath(); g.arc(x,y,1.2+c*2,0,7); g.fill(); }
    else if(kind==="leaf"){ x=wrap(a*W+t*(10+c*16),W+30)-15; y=wrap(b*H+t*(9+c*13)+scroll*.7,H); g.globalAlpha=.55; g.fillStyle=c>.5?"#c9ef8e":"#8fd06a"; g.save(); g.translate(x,y); g.rotate(t*(1+c)+i); g.beginPath(); g.ellipse(0,0,5,2.2,0,0,7); g.fill(); g.restore(); }
    else if(kind==="fly"){ x=wrap(a*W+Math.sin(t*.7+i*2)*26,W); y=wrap(b*H+Math.cos(t*.5+i)*20+scroll*.6,H); g.globalAlpha=Math.max(0,Math.sin(t*1.6+i*1.7))*.85; g.fillStyle="#fff2a0"; g.beginPath(); g.arc(x,y,2.2,0,7); g.fill(); }
    else { x=wrap(a*W+t*(3+c*5),W); y=wrap(b*H+scroll*.5+t*4,H); g.globalAlpha=.3+.3*Math.sin(t*2+i); g.fillStyle="#fff"; g.beginPath(); g.arc(x,y,.8+c*1.3,0,7); g.fill(); }
  } g.globalAlpha=1;
}
function climb(g,cam,m,t,img){
  const z=zone(m),up=-cam-430,q=g.createLinearGradient(0,0,0,H); q.addColorStop(0,mix(z.a[1],z.b[1],z.t)); q.addColorStop(1,mix(z.a[2],z.b[2],z.t)); g.fillStyle=q; g.fillRect(-20,-20,W+40,H+40);
  const night=Math.max(0,Math.min(1,(m-560)/160)); if(night) for(let i=0;i<70;i++){ g.globalAlpha=night*(.4+.5*Math.sin(t*1.5+i*3)); if(g.globalAlpha<=0) continue; g.fillStyle="#fff"; const r=.6+seed(i+7)*1.3; g.fillRect(seed(i)*W,wrap(seed(i+31)*H+up*.05,H),r,r); } g.globalAlpha=1;
  // sun sinks, moon rises
  const sy=110+up*.05; if(m<760){ g.globalAlpha=.9; g.fillStyle=m>330?"#ffd9a0":"#fff6cf"; g.beginPath(); g.arc(275,sy,34,0,7); g.fill(); g.globalAlpha=.18; g.beginPath(); g.arc(275,sy,54+Math.sin(t)*3,0,7); g.fill(); g.globalAlpha=1; }
  if(night){ g.globalAlpha=night; g.fillStyle="#f4ecff"; g.beginPath(); g.arc(84,150,40,0,7); g.fill(); g.fillStyle="#d9ccf0"; for(const [x,y,r] of [[70,140,8],[96,164,11],[98,132,5]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); } g.globalAlpha=1; }
  // giant sleepy blobs watching from behind the clouds
  const gap=1500,k=Math.floor((up*.38)/gap); for(const j of [k,k+1]){ if(j<0) continue; const y=j===0?-9999:up*.38-j*gap+120,x=j%2?70:290; if(y>-170&&y<H+170){ g.globalAlpha=.42; SquishCritters.draw(g,x,y+Math.sin(t*.8)*6,104,(j*5+7)%12,1,t*.6,{look:j%2?1:-1}); g.globalAlpha=1; cloud(g,x-20,y+92,2.4,.75); cloud(g,x+60,y+104,1.8,.65); } }
  const tint=mix(z.a[3],z.b[3],z.t); // far floating islands
  for(let i=0;i<5;i++){ const y=wrap(seed(i+3)*900+up*.22,900)-120,x=seed(i+13)*W+Math.sin(t*.2+i)*8,s=.6+seed(i+23)*.7; g.globalAlpha=.4; g.fillStyle=tint; g.beginPath(); g.moveTo(x-52*s,y); g.quadraticCurveTo(x,y-26*s,x+52*s,y); g.quadraticCurveTo(x+18*s,y+44*s,x,y+58*s); g.quadraticCurveTo(x-20*s,y+38*s,x-52*s,y); g.fill(); } g.globalAlpha=1;
  const b=baseArt(img),oy=up*.55; if(b&&oy<H+20) g.drawImage(b,-8,oy,W+16,H+14);
  for(let i=0;i<7;i++){ const s=.7+seed(i+61)*.9; cloud(g,wrap(seed(i+71)*W+t*(4+i*1.6),W+160)-80,wrap(seed(i+81)*960+up*(.3+s*.14),960)-140,s,(m>560?.13:.34)*Math.min(1,.35+up/900),m>330&&m<700?"#ffe1cc":"#fff"); }
  weather(g,z.t>.5?z.b[5]:z.a[5],t,up);
}
function walls(g,cam,m,t){ // the cliffs you bounce off, scrolling at full speed
  const z=zone(m),c=mix(z.a[3],z.b[3],z.t); for(const side of [0,1]){ g.fillStyle=c; g.fillRect(side?W-12:0,-10,12,H+20); g.fillStyle="#00000026"; g.fillRect(side?W-12:9,-10,3,H+20);
    const off=wrap(-cam,96); for(let y=off-96;y<H+96;y+=48){ const i=Math.round((y+cam)/48),x=side?W-12:12,d=side?-1:1; if(seed(i+side*40)<.55){ g.fillStyle=m>560?"#8a7cf0":m>330?"#e88a5a":"#7fcf6a"; g.beginPath(); g.ellipse(x,y+Math.sin(t*2+i)*1.5,9,5,d*.5,0,7); g.ellipse(x,y+9+Math.sin(t*2+i)*1.5,7,4,-d*.4,0,7); g.fill(); } else { g.fillStyle="#ffffff1f"; g.fillRect(side?W-9:2,y,6,3); } } }
}
function water(g,y,t,m){ if(y>H+30) return; for(const [o,a,sp] of [[-7,.45,1.7],[0,.88,2.3]]){ g.globalAlpha=a; g.fillStyle=o?"#7fe3e0":"#127c93"; g.beginPath(); g.moveTo(-20,H+30); for(let x=-20;x<=W+20;x+=12) g.lineTo(x,y+o+Math.sin(x*.035+t*sp+o)*6); g.lineTo(W+20,H+30); g.fill(); } g.globalAlpha=1; }
function still(g,w,t,img){ // ferry levels: the same art, now alive
  const s=Math.max((W+36)/img.naturalWidth,(H+24)/img.naturalHeight)||1,iw=img.naturalWidth*s,ih=img.naturalHeight*s; if(img.naturalWidth) g.drawImage(img,(W-iw)/2+Math.sin(t*.25)*14,(H-ih)/2+Math.sin(t*.4)*5,iw,ih);
  for(let i=0;i<4;i++) cloud(g,wrap(seed(i+w*9)*W+t*(6+i*3),W+170)-85,70+i*42,.7+seed(i+4)*.6,w===2?.12:.26,w===1?"#ffd9bd":"#fff");
  g.strokeStyle="#ffffff55"; g.lineWidth=2; g.lineCap="round"; for(let i=0;i<13;i++){ const y=470+i*13,x=wrap(seed(i)*W+Math.sin(t*.7+i)*24+t*5*(i%2?1:-1),W+60)-30,l=12+seed(i+5)*22; g.globalAlpha=.25+.25*Math.sin(t*1.8+i); g.beginPath(); g.moveTo(x,y); g.lineTo(x+l,y); g.stroke(); } g.globalAlpha=1;
  weather(g,["leaf","ember","fly"][w],t,0,18);
}
window.BlobScene={climb,walls,water,still,zone};
})();
