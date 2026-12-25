const {g,rnd,pick,cl,lerp,circ,$}=K,INK='#17181c',RED='#c4202b',PAPER='#e6e4dc',BLUE='#27507f';
let W=1000,H=620,S,mode='title',P,B=[],E=[],fx=[],spawnQ=[],room=0,time=0,slow=0,shake=0,flash=0,stats,sv=K.load('hw-sib',{best:0,room:0,wins:0});
let mouseSeen=false,paperCv;
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mouseSeen=true});
const U={
wide:['Wide Guard','Your guard reaches 30% further','Recharges 20% slower',p=>{p.reach*=1.3;p.cd*=1.2}],
quick:['Quick Wrists','Guard recharges 35% faster','Reaches 12% less',p=>{p.cd*=.65;p.reach*=.88}],
split:['Splinter','Returned shots split into three','Each does 40% less damage',p=>{p.split=1;p.dmg*=.6}],
heavy:['Heavy Hands','Returned shots do double damage','They fly 25% slower',p=>{p.dmg*=2;p.ret*=.75}],
seek:['Hungry Arrows','Returned shots chase enemies','They fly 10% slower',p=>{p.seek=1;p.ret*=.9}],
heart:['Thick Skin','Two more hearts, healed now','Enemies shoot 12% faster',p=>{p.max+=2;p.hp+=2;p.rate*=.88}],
step:['Sword Step','Your dash also returns shots','Dash recharges 40% slower',p=>{p.dashRet=1;p.dcd*=1.4}],
bounce:['Wild Echo','Returned shots bounce off walls three times','After a bounce they can hit you',p=>{p.bounce=3}],
clap:['Thunderclap','A perfect return stuns everyone near you','The perfect moment is 25% shorter',p=>{p.clap=1;p.perf*=.75}],
leech:['Red Ledger','Every 4 perfect returns heal a heart','One less maximum heart',p=>{p.leech=1;p.max=Math.max(2,p.max-1);p.hp=Math.min(p.hp,p.max)}],
again:['Second Breath','A returned shot recharges your dash','You move 8% slower',p=>{p.breath=1;p.spd*=.92}]};
const ROOMS=[['arrow','arrow'],['arrow','arrow','lunge'],['fan','arrow','lunge','arrow'],['sniper','arrow','lunge','arrow','lunge'],['ABBOT'],['fan','fan','lunge','lunge','arrow','sniper'],['orb','arrow','sniper','lunge','lunge','fan'],['sniper','sniper','fan','lunge','orb','lunge','arrow'],['orb','fan','sniper','lunge','lunge','arrow','fan','orb'],['MIRROR']];
const T={arrow:{hp:2,r:19,cd:1.6},fan:{hp:4,r:23,cd:2.1},lunge:{hp:3,r:21,cd:1.8},sniper:{hp:2,r:18,cd:2.6},orb:{hp:6,r:25,cd:3.2},ABBOT:{hp:62,r:44,cd:1.35,boss:'The Abbot'},MIRROR:{hp:88,r:27,cd:1.05,boss:'Your Teacher'}};
K.onresize=()=>{const port=K.h>K.w;if(mode==='title'||!P){W=port?620:1000;H=port?940:620}const mt=54,mb=K.touch&&port?70:12;S=Math.min((K.w-16)/W,(K.h-mt-mb)/H);K.ox=(K.w-W*S)/2;K.oy=mt+(K.h-mt-mb-H*S)/2;paper()};
function paper(){const q=paperCv=document.createElement('canvas');q.width=W;q.height=H;const p=q.getContext('2d');p.fillStyle='#efede5';p.fillRect(0,0,W,H);
 p.fillStyle='#e9b7a4';p.globalAlpha=.75;p.beginPath();p.arc(W*.76,H*.24,Math.min(W,H)*.15,0,7);p.fill();
 let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
 for(let k=0;k<3;k++){p.globalAlpha=.07+.05*k;p.fillStyle=INK;p.beginPath();const y=H*(.3+.13*k);p.moveTo(0,H);p.lineTo(0,y);let yy=y;for(let x=0;x<=W;x+=W/9){yy=y+(R()-.5)*H*.16;p.lineTo(x,yy)}p.lineTo(W,H*(.5+k*.12));p.lineTo(0,H*(.62+k*.12));p.fill()}
 p.globalAlpha=.05;for(let i=0;i<900;i++){p.fillRect(R()*W,R()*H,R()*22,1)}
 p.globalAlpha=.8;p.strokeStyle=INK;p.lineWidth=7;p.lineCap='round';for(let i=0;i<3;i++){p.lineWidth=7-i*2.3;p.beginPath();p.moveTo(8+R()*8,8+i*3);p.lineTo(W-8-R()*8,8+R()*4);p.lineTo(W-8,H-8-R()*5);p.lineTo(8+R()*4,H-8);p.closePath();p.stroke()}}
function start(){mode='play';P=null;K.onresize();P={x:W/2,y:H*.72,vx:0,vy:0,hp:4,max:4,spd:255,reach:66,cd:.62,perf:.11,dmg:1,ret:1.55,rate:1,dcd:1.05,g:-1,gcd:0,d:0,dt:0,dx:0,dy:0,inv:0,trail:[],face:0,n:0};stats={ret:0,perf:0,combo:0,maxc:0,t:0};room=0;next()}
function next(){room++;B=[];E=[];spawnQ=ROOMS[room-1].map((k,i)=>({k,t:.7+i*.55+(i>3?3.5:0)}));mode='play';K.show(null);P.gcd=0;P.x=W/2;P.y=H*.74;banner=[ROOMS[room-1][0].length>5?T[ROOMS[room-1][0]].boss:'Room '+room,1.5];tip=room===1?(K.touch?'Tap the right side just before a shot lands':'Click just before a shot lands'):room===2?'Return a lunging swordsman to throw him':room===5?'Rally the red orb until he misses':''}
let banner=['',0],tip='';
function mk(k){const t=T[k];let x,y,n=0;do{x=rnd(60,W-60);y=rnd(60,H*.55);n++}while(n<30&&(Math.hypot(x-P.x,y-P.y)<220||E.some(e=>Math.hypot(e.x-x,e.y-y)<90)));if(t.boss){x=W/2;y=H*.24}
 const hp=t.boss?t.hp:t.hp*(1+room*.09);E.push({k,x,y,r:t.r,hp,mhp:hp,cd:rnd(.7,1.4),st:'move',a:Math.random()*6.28,t:0,stun:0,hit:0,boss:t.boss,w:Math.random()*9,n:0});ink(x,y,14);K.noise(.2,300,.3)}
const ink=(x,y,n,c=INK)=>{for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(40,330);fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:rnd(2,8),t:rnd(.25,.6),m:.6,c})}};
function shot(e,a,v,o={}){B.push(Object.assign({x:e.x+Math.cos(a)*e.r,y:e.y+Math.sin(a)*e.r,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:7,own:0,dmg:1,t:0,k:'dart',b:0,hitS:null},o));}
function aimAng(){if(!K.touch&&mouseSeen){return Math.atan2((K.mouse.y-K.oy)/S-P.y,(K.mouse.x-K.ox)/S-P.x)}let b=null,bd=1e9;for(const e of E){const d=Math.hypot(e.x-P.x,e.y-P.y)-(e.boss?60:0);if(d<bd){bd=d;b=e}}return b?Math.atan2(b.y-P.y,b.x-P.x):P.face}
function guard(){if(mode!=='play'||P.gcd>0||P.dt>0)return;P.g=0;P.gcd=P.cd;P.caught=0;K.noise(.09,2600,.35,2)}
function dash(x,y){if(mode!=='play'||P.d>0)return;const m=Math.hypot(x,y);if(m<.1){x=Math.cos(P.face);y=Math.sin(P.face)}else{x/=m;y/=m}P.dx=x;P.dy=y;P.dt=.17;P.d=P.dcd;P.inv=Math.max(P.inv,.24);K.noise(.14,700,.35)}
function mv(){const k=K.keys;let x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),y=(k.KeyS||k.ArrowDown?1:0)-(k.KeyW||k.ArrowUp?1:0);const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}if(lp){const s=K.stick(lp);x=s.x;y=s.y}if(K.bot){x=K.bot.x;y=K.bot.y}return{x,y}}
let lp=null;
K.ondown=q=>{if(mode!=='play')return;if(q.type==='mouse'){guard();return}if(q.x<K.w*.5&&!lp){lp=q}else{q.act=1;guard()}};
K.onmove=q=>{if(q.act&&!q.dashed&&Math.hypot(q.x-q.sx,q.y-q.sy)>34){q.dashed=1;dash(q.x-q.sx,q.y-q.sy)}};
K.onup=q=>{if(q===lp)lp=null};
K.onkey=c=>{if(c==='Space'||c==='KeyJ')guard();if(c==='ShiftLeft'||c==='ShiftRight'||c==='KeyK'){const m=mv();dash(m.x,m.y)}if(c==='Escape')pause()};
function pause(){if(mode==='play'){mode='pause';K.show('pause')}else if(mode==='pause'){mode='play';K.show(null)}}K.onblur=()=>{lp=null;if(mode==='play'&&!K.bot)pause()};
function hurt(){if(P.inv>0||mode!=='play')return;P.hp--;P.inv=1.1;stats.combo=0;shake=14;flash=.25;ink(P.x,P.y,16,RED);K.tone(150,.35,'sawtooth',.5,50);K.buzz(60);if(P.hp<=0){mode='dead';slow=1;setTimeout(()=>finish(false),K.manual?0:900)}}
function dmg(e,d,a){e.hp-=d;e.hit=.12;e.x+=Math.cos(a)*6;e.y+=Math.sin(a)*6;ink(e.x,e.y,5+d*2);K.noise(.08,500,.5);K.tone(220+Math.random()*60,.09,'triangle',.4,90);if(e.hp<=0&&!e.dead){e.dead=1;ink(e.x,e.y,e.boss?70:26);shake=Math.max(shake,e.boss?22:8);if(e.boss){slow=1.1;B=B.filter(b=>b.own)}K.tone(90,.3,'sine',.7,40)}}
function sendBack(b,perfect,ang){b.own=1;b.t=0;b.hitS=null;const v0=Math.hypot(b.vx,b.vy),v=cl(v0*P.ret*(perfect?1.3:1),330,b.k==='orb'?720:1050);b.dmg=(b.k==='orb'?3:1)*P.dmg*(perfect?2:1);b.pierce=perfect;b.b=P.bounce||0;b.vx=Math.cos(ang)*v;b.vy=Math.sin(ang)*v;b.x=P.x+Math.cos(ang)*22;b.y=P.y+Math.sin(ang)*22;b.perfect=perfect;
 if(P.split&&b.k!=='orb')for(const s of[-.24,.24])B.push(Object.assign({},b,{vx:Math.cos(ang+s)*v,vy:Math.sin(ang+s)*v}));
 stats.ret++;stats.combo++;stats.maxc=Math.max(stats.maxc,stats.combo);if(P.breath)P.d=0;P.gcd=Math.min(P.gcd,.1);
 const f=perfect?660:440;K.tone(f*Math.pow(1.06,Math.min(12,stats.combo)),.16,'triangle',.6);K.tone(f*2.01,.09,'square',.12);
 if(perfect){stats.perf++;P.n++;slow=Math.max(slow,.16);shake=Math.max(shake,5);fx.push({ring:1,x:P.x,y:P.y,r:P.reach,t:.35,m:.35,c:RED});K.buzz(12);if(P.leech&&P.n%4===0&&P.hp<P.max){P.hp++;fx.push({txt:'+1',x:P.x,y:P.y-40,t:.8,m:.8,c:RED})}if(P.clap)for(const e of E)if(Math.hypot(e.x-P.x,e.y-P.y)<210)e.stun=Math.max(e.stun,e.boss?.35:1.3)}}
function step(dt){if(mode==='pause'||mode==='up'||mode==='end')return;for(const f of fx){f.t-=dt;if(f.vx!==undefined){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=.9;f.vy*=.9}}fx=fx.filter(f=>f.t>0);shake*=.86;flash-=dt;if(!P||mode==='title')return;
 if(slow>0){slow-=dt;dt*=.25}stats.t+=dt;time+=dt;banner[1]-=dt;
 for(const s of spawnQ)s.t-=dt;for(const s of spawnQ.filter(s=>s.t<=0))mk(s.k);spawnQ=spawnQ.filter(s=>s.t>0);
 if(mode==='play'){const m=mv();P.gcd-=dt;P.d-=dt;P.inv-=dt;
  if(P.dt>0){P.dt-=dt;P.x+=P.dx*900*dt;P.y+=P.dy*900*dt}else{P.vx=lerp(P.vx,m.x*P.spd,.3);P.vy=lerp(P.vy,m.y*P.spd,.3);P.x+=P.vx*dt;P.y+=P.vy*dt}
  P.x=cl(P.x,28,W-28);P.y=cl(P.y,28,H-28);P.face=aimAng();P.trail.unshift({x:P.x,y:P.y});if(P.trail.length>13)P.trail.pop();if(P.g>=0){P.g+=dt;if(P.g>.24)P.g=-1}}
 const guarding=P.g>=0||(P.dashRet&&P.dt>0),perfect=P.g>=0&&P.g<=P.perf;
 for(const b of B){b.t+=dt;if(b.own&&P.seek||b.home){let tg=null,bd=1e9;if(b.own)for(const e of E){const d=Math.hypot(e.x-b.x,e.y-b.y);if(d<bd&&e!==b.hitS){bd=d;tg=e}}else tg=P;if(tg){const v=Math.hypot(b.vx,b.vy),a=Math.atan2(b.vy,b.vx),t=Math.atan2(tg.y-b.y,tg.x-b.x);let d=Math.atan2(Math.sin(t-a),Math.cos(t-a));const na=a+cl(d,-1,1)*(b.own?5:b.home)*dt;b.vx=Math.cos(na)*v;b.vy=Math.sin(na)*v}}
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.x<14||b.x>W-14||b.y<14||b.y>H-14){if(b.own&&b.b>0){b.b--;b.wild=1;if(b.x<14||b.x>W-14)b.vx*=-1;if(b.y<14||b.y>H-14)b.vy*=-1;b.x=cl(b.x,15,W-15);b.y=cl(b.y,15,H-15);b.hitS=null}else{b.dead=1;ink(cl(b.x,8,W-8),cl(b.y,8,H-8),3)}}
  if(mode==='play'&&!b.dead&&(!b.own||(b.wild&&b.t>.25))){const d=Math.hypot(b.x-P.x,b.y-P.y);if(guarding&&d<P.reach+b.r){sendBack(b,perfect,P.face)}else if(d<13+b.r&&P.inv<=0){b.dead=1;hurt()}}
  if(b.own&&!b.dead)for(const e of E){if(e.dead||b.hitS===e||Math.hypot(b.x-e.x,b.y-e.y)>e.r+b.r)continue;
   // orbs and the teacher's guard turn a return into a rally
   const parry=(b.k==='orb'&&e.boss&&e.stun<=0&&b.rally<(e.k==='MIRROR'?3+(e.hp<e.mhp*.5?1:0):2))||(e.k==='MIRROR'&&b.k!=='orb'&&!b.perfect&&e.stun<=0);
   if(parry){b.own=0;b.rally=(b.rally||0)+1;b.wild=0;const v=cl(Math.hypot(b.vx,b.vy)*(b.k==='orb'?1.0:.7),260,b.k==='orb'?640:460),a=Math.atan2(P.y-e.y,P.x-e.x);b.x=e.x+Math.cos(a)*(e.r+b.r+3);b.y=e.y+Math.sin(a)*(e.r+b.r+3);b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.t=0;e.swing=.2;K.tone(330,.14,'square',.2);fx.push({ring:1,x:e.x,y:e.y,r:e.r+20,t:.25,m:.25,c:INK});break}
   const big=b.k==='orb'&&e.boss;dmg(e,b.dmg+(big?4:0),Math.atan2(b.vy,b.vx));if(big){e.stun=2;shake=14;slow=.3;fx.push({txt:'Open!',x:e.x,y:e.y-e.r-24,t:1.2,m:1.2,c:RED})}b.hitS=e;if(!b.pierce||b.k==='orb'){b.dead=1;break}}}
 B=B.filter(b=>!b.dead);
 for(const e of E)think(e,dt,guarding,perfect);
 E=E.filter(e=>!e.dead);
 if(mode==='play'&&!E.length&&!spawnQ.length){B.forEach(b=>ink(b.x,b.y,2));if(room>=ROOMS.length)finish(true);else{mode='wait';setTimeout(()=>mode==='wait'&&lessons(),K.manual?0:750)}}}
function think(e,dt,guarding,perfect){e.hit-=dt;e.swing=(e.swing||0)-dt;if(e.thrown){e.x+=e.tx*dt;e.y+=e.ty*dt;for(const o of E)if(o!==e&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<o.r+e.r){dmg(o,3*P.dmg,Math.atan2(e.ty,e.tx));dmg(e,99,0)}if(e.x<e.r||e.x>W-e.r||e.y<e.r||e.y>H-e.r)dmg(e,99,0);return}
 if(e.stun>0){e.stun-=dt;return}const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);e.cd-=dt;e.w+=dt;const rate=P.rate*(1-room*.012);
 const go=(x,y,v)=>{e.x=cl(e.x+x*v*dt,e.r+12,W-e.r-12);e.y=cl(e.y+y*v*dt,e.r+12,H-e.r-12)};
 for(const o of E)if(o!==e){const q=Math.hypot(e.x-o.x,e.y-o.y)||1;if(q<e.r+o.r+14)go((e.x-o.x)/q,(e.y-o.y)/q,70)}
 if(e.st==='move'){const want=e.k==='lunge'?170:e.k==='sniper'?420:270,s=d>want+30?1:d<want-40?-1:0,o=Math.sin(e.w*.7);go(dx/d*s-dy/d*o*.7,dy/d*s+dx/d*o*.7,e.boss?70:e.k==='lunge'?120:78);if(e.cd<=0&&mode==='play'){e.st='wind';e.act=e.k==='ABBOT'?['fan','ring','orb'][e.n%3]:e.k==='MIRROR'?['orb','lunge','fan','orb','volley'][e.n%5]:e.k;e.n++;e.t={arrow:.5,fan:.65,lunge:.55,sniper:1,orb:.8,ring:.7,volley:.55}[e.act]*(e.k==='MIRROR'?.85:1);e.a=a;K.tone(e.act==='lunge'?520:380,.06,'sine',.14)}}
 else if(e.st==='wind'){e.t-=dt;if(e.act!=='lunge'&&!(e.act==='sniper'&&e.t<.28))e.a=a;if(e.t<=0){e.st='move';e.cd=T[e.k].cd*rate*(e.boss&&e.hp<e.mhp*.5?.72:1)*rnd(.85,1.15);const v=285+room*13;K.noise(.07,1500,.25);
   if(e.act==='arrow')shot(e,e.a,v);if(e.act==='sniper')shot(e,e.a,760,{k:'needle',r:6});if(e.act==='fan')for(const s of e.boss?[-.5,-.25,0,.25,.5]:[-.28,0,.28])shot(e,e.a+s,v*.92);
   if(e.act==='ring')for(let i=0;i<14;i++)shot(e,e.a+i*6.283/14+.1,190);if(e.act==='orb')shot(e,e.a,235,{k:'orb',r:17,home:.9,rally:0});if(e.act==='volley'){e.st='volley';e.t=.7;e.v=0}
   if(e.act==='lunge'){e.st='lunge';e.t=.36}}}
 else if(e.st==='volley'){e.t-=dt;e.v-=dt;if(e.v<=0){e.v=.14;shot(e,a+rnd(-.07,.07),340)}if(e.t<=0)e.st='move'}
 else if(e.st==='lunge'){e.t-=dt;e.x=cl(e.x+Math.cos(e.a)*690*dt,e.r,W-e.r);e.y=cl(e.y+Math.sin(e.a)*690*dt,e.r,H-e.r);const q=Math.hypot(P.x-e.x,P.y-e.y);if(guarding&&q<P.reach+e.r&&mode==='play'){stats.ret++;stats.combo++;P.gcd=Math.min(P.gcd,.1);K.tone(520,.18,'triangle',.6,260);shake=9;slow=Math.max(slow,.12);if(e.boss){e.st='move';e.stun=1.5;dmg(e,3*P.dmg,P.face)}else{e.thrown=1;let f=P.face;if(!mouseSeen||K.touch){const o=E.find(o=>o!==e);f=o?Math.atan2(o.y-e.y,o.x-e.x):a+Math.PI}e.tx=Math.cos(f)*880;e.ty=Math.sin(f)*880}return}if(q<e.r+12)hurt();if(e.t<=0)e.st='move'}}
function lessons(){mode='up';const own=P.own||(P.own=[]),ks=K.shuffle(Object.keys(U).filter(k=>!own.includes(k))).slice(0,3);if(P.hp<P.max&&(room===5||room%3===0)){P.hp++;$('uptext').textContent='You caught your breath. One heart back.'}else $('uptext').textContent='Room '+(room+1)+' of '+ROOMS.length+' is next.';$('picks').innerHTML='';ks.forEach(k=>{const u=U[k],b=document.createElement('button');b.innerHTML=`<b>${u[0]}</b><span class="plus">${u[1]}</span><span class="minus">${u[2]}</span>`;b.onclick=()=>{own.push(k);u[3](P);K.tone(520,.2,'triangle',.4,780);next()};$('picks').append(b)});K.show('up')}
function finish(win){mode='end';sv.room=Math.max(sv.room,room);if(win){sv.wins++;if(!sv.best||stats.t<sv.best)sv.best=stats.t}K.save('hw-sib',sv);const pc=stats.ret?Math.round(stats.perf/stats.ret*100):0;$('et').textContent=win?'You sent it all back':'Room '+room+' got you';$('ep').textContent=(win?'Finished in '+clock(stats.t)+'. ':'')+`${stats.ret} returned, ${pc}% perfect, longest streak ${stats.maxc}.`;$('again').textContent=win?'Run it again':'Go again';K.show('end')}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// ---------- drawing
function robe(x,y,r,a,col,o={}){g.save();g.translate(x,y);g.fillStyle='#17181c22';g.beginPath();g.ellipse(0,r*.95,r*1.1,r*.36,0,0,7);g.fill();const l=Math.cos(a)*r*.18;g.fillStyle=col;g.beginPath();g.moveTo(-r*.45+l,-r*.55);g.quadraticCurveTo(-r*1.05,r*.3,-r*.98,r);g.quadraticCurveTo(0,r*1.18,r*.98,r);g.quadraticCurveTo(r*1.05,r*.3,r*.45+l,-r*.55);g.fill();
 g.fillStyle=o.head||PAPER;circ(l*1.3,-r*.78,r*.5);g.fill();g.fillStyle=col;if(o.hat){g.beginPath();g.moveTo(l-r*1.05,-r*.8);g.quadraticCurveTo(l,-r*2,l+r*1.05,-r*.8);g.quadraticCurveTo(l,-r*1.02,l-r*1.05,-r*.8);g.fill()}else if(o.hood){g.beginPath();g.arc(l*1.3,-r*.8,r*.56,Math.PI*.95,Math.PI*2.05);g.fill();g.fillRect(l*1.3-r*.55,-r*.72,r*1.1,r*.42)}else if(o.bald){g.strokeStyle=col;g.lineWidth=2.5;circ(l*1.3,-r*.78,r*.5);g.stroke()}else{g.beginPath();g.arc(l*1.3,-r*.86,r*.52,Math.PI*.9,Math.PI*2.1);g.fill();circ(l*1.3,-r*1.42,r*.2);g.fill()}
 const ex=l*1.3+Math.cos(a)*r*.2;g.fillStyle=o.eye||INK;g.fillRect(ex-r*.22,-r*.84,r*.13,r*.11);g.fillRect(ex+r*.1,-r*.84,r*.13,r*.11);if(o.sash){g.fillStyle=o.sash;g.fillRect(-r*.8,r*.1,r*1.6,r*.2)}g.restore()}
function draw(){const d=K.dpr;g.setTransform(d,0,0,d,0,0);g.fillStyle=PAPER;g.fillRect(0,0,K.w,K.h);const sx=rnd(-1,1)*shake*.5,sy=rnd(-1,1)*shake*.5;g.setTransform(d*S,0,0,d*S,d*(K.ox+sx),d*(K.oy+sy));g.drawImage(paperCv,0,0);
 if(P&&mode!=='title'){for(const e of E)if(e.st==='wind'){const p=1-e.t;g.save();g.translate(e.x,e.y);g.rotate(e.a);if(e.act==='sniper'){g.strokeStyle=RED;g.globalAlpha=e.t<.28?.95:.35;g.lineWidth=e.t<.28?3:1.5;g.beginPath();g.moveTo(e.r,0);g.lineTo(1400,0);g.stroke()}else if(e.act==='lunge'){g.fillStyle=RED;g.globalAlpha=.2;g.fillRect(0,-e.r*.7,250,e.r*1.4);g.globalAlpha=.32;g.fillRect(0,-e.r*.7,250*cl(1-e.t/.55,0,1),e.r*1.4)}g.restore();g.strokeStyle=RED;g.lineWidth=4;g.beginPath();g.arc(e.x,e.y,e.r+12,-1.57,-1.57+6.28*cl(1-e.t/.9,0,1));g.stroke()}
 // guard range
 g.globalAlpha=P.gcd>0&&P.g<0?.1:.26;g.strokeStyle=INK;g.lineWidth=1.5;g.setLineDash([5,8]);circ(P.x,P.y,P.reach);g.stroke();g.setLineDash([]);g.globalAlpha=1;
 const all=[...E,{pl:1,y:P.y}].sort((a,b)=>a.y-b.y);for(const e of all){if(e.pl){drawP();continue}const c=e.hit>0?RED:e.stun>0?'#777a80':({arrow:'#2c2e35',fan:'#3a3440',lunge:'#6d4a38',sniper:'#3b4a45',orb:'#4b2d33',ABBOT:'#22232a',MIRROR:'#6b6d72'})[e.k];const a=e.thrown?time*20:Math.atan2(P.y-e.y,P.x-e.x);
  if(e.thrown){g.save();g.translate(e.x,e.y);g.rotate(time*22);robe(0,0,e.r,0,INK);g.restore();continue}
  robe(e.x,e.y,e.r,a,c,{hat:e.k==='arrow'||e.k==='fan',hood:e.k==='sniper'||e.k==='lunge'||e.k==='MIRROR',bald:e.k==='orb'||e.k==='ABBOT',sash:e.k==='fan'||e.k==='orb'||e.boss?RED:null});
  const aa=e.st==='wind'||e.st==='lunge'?e.a:a;g.save();g.translate(e.x,e.y);g.rotate(aa);g.strokeStyle=INK;g.lineCap='round';g.lineWidth=3;if(e.k==='lunge'||e.k==='MIRROR'){const s=e.st==='wind'?-.9:e.swing>0?1:.2;g.rotate(s);g.lineWidth=4;g.beginPath();g.moveTo(e.r*.6,0);g.lineTo(e.r*2.2,0);g.stroke()}else if(e.k==='arrow'||e.k==='sniper'){g.beginPath();g.arc(e.r*.5,0,e.r*.85,-1.1,1.1);g.stroke()}else if(e.k==='fan'){g.fillStyle=RED;g.beginPath();g.moveTo(e.r*.6,0);g.arc(e.r*.6,0,e.r*.8,-.7,.7);g.fill()}else{g.lineWidth=5;g.beginPath();g.moveTo(e.r*.7,-e.r);g.lineTo(e.r*.7,e.r);g.stroke()}g.restore();
  if(e.stun>0){g.font='700 20px GG';g.fillStyle=RED;g.textAlign='center';for(let i=0;i<3;i++)circ(e.x+Math.cos(time*5+i*2.1)*e.r,e.y-e.r*1.9+Math.sin(time*5+i*2.1)*5,3,RED)}
  if(!e.boss&&e.hp<e.mhp){g.fillStyle='#17181c33';g.fillRect(e.x-18,e.y+e.r*1.35,36,4);g.fillStyle=RED;g.fillRect(e.x-18,e.y+e.r*1.35,36*e.hp/e.mhp,4)}}
 for(const b of B){const a=Math.atan2(b.vy,b.vx),c=b.own?BLUE:RED;g.save();g.translate(b.x,b.y);if(b.k==='orb'){g.globalAlpha=.22;circ(0,0,b.r*1.8,c);g.globalAlpha=1;circ(0,0,b.r,c);g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.arc(0,0,b.r*.55,time*8,time*8+4);g.stroke()}else{g.rotate(a);const L=b.k==='needle'?44:26;g.fillStyle=c;g.beginPath();g.moveTo(b.r+4,0);g.quadraticCurveTo(0,-b.r,-L*(b.perfect?1.9:1),0);g.quadraticCurveTo(0,b.r,b.r+4,0);g.fill();circ(1,0,2.6,'#fff')}g.restore()}}
 for(const f of fx){const p=f.t/f.m;g.globalAlpha=cl(p*1.4,0,1);if(f.ring){g.strokeStyle=f.c;g.lineWidth=7*p;circ(f.x,f.y,f.r+(1-p)*50);g.stroke()}else if(f.txt){g.fillStyle=f.c;g.font='700 32px GG';g.textAlign='center';g.fillText(f.txt,f.x,f.y-(1-p)*26)}else circ(f.x,f.y,f.r*p,f.c)}g.globalAlpha=1;
 if(flash>0){g.globalAlpha=flash;g.fillStyle=RED;g.fillRect(0,0,W,H);g.globalAlpha=1}
 if(P&&mode!=='title'&&mode!=='end'){const b=E.find(e=>e.boss);if(b){g.fillStyle='#17181c22';g.fillRect(W*.2,H-34,W*.6,9);g.fillStyle=RED;g.fillRect(W*.2,H-34,W*.6*cl(b.hp/b.mhp,0,1),9);g.fillStyle=INK;g.font='700 25px GG';g.textAlign='center';g.fillText(b.boss,W/2,H-42)}
  if(banner[1]>0){g.globalAlpha=cl(banner[1]*2,0,1);g.fillStyle=INK;g.textAlign='center';g.font='700 72px GG';g.fillText(banner[0],W/2,H*.45);g.globalAlpha=1}if(tip&&(banner[1]>-4)){g.fillStyle=INK;g.textAlign='center';g.font='500 24px AS';g.fillText(tip,W/2,H*.45+(banner[1]>0?44:0))}}
 g.setTransform(d,0,0,d,0,0);if(P&&mode!=='title'){for(let i=0;i<P.max;i++){const x=22+i*25,y=27;g.fillStyle=i<P.hp?RED:'#17181c2e';g.beginPath();g.moveTo(x,y+9);g.bezierCurveTo(x-16,y-3,x-8,y-13,x,y-5);g.bezierCurveTo(x+8,y-13,x+16,y-3,x,y+9);g.fill()}if(stats.combo>2){g.fillStyle=INK;g.font='700 24px GG';g.textAlign='left';g.fillText(stats.combo+' in a row',14,62)}}
 if(lp)K.drawStick(lp,INK)}
function drawP(){if(P.inv>0&&mode==='play'&&P.dt<=0&&Math.floor(time*18)%2)return;g.strokeStyle=RED;g.lineCap='round';for(let i=1;i<P.trail.length;i++){g.lineWidth=9*(1-i/P.trail.length)+1;g.globalAlpha=1;g.beginPath();const w=Math.sin(time*9-i*.7)*i*.5;g.moveTo(P.trail[i-1].x-(i-1)*1.4,P.trail[i-1].y-12+w);g.lineTo(P.trail[i].x-i*1.4,P.trail[i].y-12+w);g.stroke()}
 if(P.dt>0){g.globalAlpha=.3;for(let i=2;i<10;i+=3)P.trail[i]&&robe(P.trail[i].x,P.trail[i].y,18,P.face,INK);g.globalAlpha=1}robe(P.x,P.y,18,P.face,mode==='dead'?RED:INK,{hood:1,head:'#f6f4ee',eye:RED});
 g.save();g.translate(P.x,P.y);const s=P.g>=0?lerp(-2.1,2.1,cl(P.g/.12,0,1)):.75;g.rotate(P.face+s);g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.moveTo(12,0);g.lineTo(46,0);g.stroke();g.strokeStyle=INK;g.lineWidth=3.5;g.stroke();g.restore();
 if(P.g>=0){const t=P.g/.24;g.save();g.translate(P.x,P.y);g.rotate(P.face);g.globalAlpha=1-t;g.fillStyle=P.g<=P.perf?RED:INK;g.beginPath();g.arc(0,0,P.reach,-1.9,1.9);g.arc(14,0,P.reach*.86,1.7,-1.7,true);g.fill();g.restore();g.globalAlpha=1}}
$('how').innerHTML=K.touch?'<div><b>Left thumb</b><span>Move</span></div><div><b>Tap right</b><span>Guard. Aims at the nearest enemy</span></div><div><b>Swipe right</b><span>Dash through danger</span></div>':'<div><b>WASD</b><span>Move</span></div><div><b>Click</b><span>Guard. Shots go where you point</span></div><div><b>Shift</b><span>Dash through danger</span></div><div><b>Esc</b><span>Pause</span></div>';
$('best').textContent=sv.wins?'Best finish: '+clock(sv.best):sv.room?'Furthest so far: room '+sv.room:'';
$('start').onclick=$('again').onclick=$('quit').onclick=start;$('resume').onclick=pause;
K.show('title');document.fonts.ready.then(paper);K.run(step,draw);
K.t={get P(){return P},get B(){return B},get E(){return E},get mode(){return mode},get room(){return room},get stats(){return stats},guard,dash,start,U,sz:()=>[W,H],jump:n=>{room=n-1;next()}};
