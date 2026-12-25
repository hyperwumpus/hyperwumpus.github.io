// Small shared kit for the concept games: canvas, input, sound, saves, helpers.
(function(){
const K={};const c=K.c=document.getElementById('c'),g=K.g=c.getContext('2d');
K.resize=()=>{K.dpr=Math.min(2,window.devicePixelRatio||1);K.w=innerWidth;K.h=innerHeight;c.width=K.w*K.dpr;c.height=K.h*K.dpr;K.onresize&&K.onresize()};
addEventListener('resize',()=>K.resize());
K.touch=matchMedia('(pointer:coarse)').matches;
K.keys={};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&e.target.tagName!=='BUTTON')e.preventDefault();if(!e.repeat){K.keys[e.code]=1;K.onkey&&K.onkey(e.code)}});
addEventListener('keyup',e=>{K.keys[e.code]=0});
addEventListener('blur',()=>{K.keys={};K.ptr.clear();K.onblur&&K.onblur()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)K.onblur&&K.onblur()});
K.ptr=new Map();K.mouse={x:0,y:0};
const P=e=>({x:e.clientX,y:e.clientY});
c.addEventListener('pointerdown',e=>{e.preventDefault();const p=P(e);if(e.pointerType==='touch')K.touch=true;try{c.setPointerCapture(e.pointerId)}catch(_){}K.ptr.set(e.pointerId,{id:e.pointerId,sx:p.x,sy:p.y,x:p.x,y:p.y,t:performance.now(),type:e.pointerType,btn:e.button});K.mouse=p;K.ondown&&K.ondown(K.ptr.get(e.pointerId))});
addEventListener('pointermove',e=>{const p=P(e),q=K.ptr.get(e.pointerId);if(q){q.x=p.x;q.y=p.y;K.onmove&&K.onmove(q)}if(e.pointerType!=='touch')K.mouse=p});
const up=e=>{const q=K.ptr.get(e.pointerId);if(q){K.ptr.delete(e.pointerId);K.onup&&K.onup(q)}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
c.addEventListener('contextmenu',e=>e.preventDefault());
// a floating thumb stick: returns {x,y} from -1 to 1
K.stick=(q,r=46)=>{if(!q)return{x:0,y:0};let x=(q.x-q.sx)/r,y=(q.y-q.sy)/r;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m;q.sx=q.x-x*r;q.sy=q.y-y*r}return{x,y}};
K.drawStick=(q,col)=>{if(!q)return;const s=K.stick(q);g.save();g.globalAlpha=.35;g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.arc(q.sx,q.sy,46,0,7);g.stroke();g.globalAlpha=.6;g.fillStyle=col;g.beginPath();g.arc(q.sx+s.x*46,q.sy+s.y*46,19,0,7);g.fill();g.restore()};
let ac,master;K.muted=false;try{K.muted=localStorage.getItem('hw-concepts-mute')==='1'}catch(_){}
K.wake=()=>{if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.22;master.connect(ac.destination)}catch(_){return}}if(ac.state==='suspended')ac.resume()};
addEventListener('pointerdown',K.wake);addEventListener('keydown',K.wake);
K.tone=(f,d=.12,type='sine',v=.5,to=0,delay=0)=>{if(!ac||K.muted)return;const t=ac.currentTime+delay,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.006);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a);a.connect(master);o.start(t);o.stop(t+d+.02)};
let nb;K.noise=(d=.12,f=1200,v=.5,q=.8)=>{if(!ac||K.muted)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nb;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(a);a.connect(master);s.start(t,Math.random()*.5,d+.05)};
K.buzz=ms=>{if(!K.muted&&navigator.vibrate&&K.touch)navigator.vibrate(ms)};
const mb=document.getElementById('mute');if(mb){const s=()=>{mb.textContent=K.muted?'Sound off':'Sound on';mb.setAttribute('aria-pressed',K.muted)};s();mb.onclick=()=>{K.muted=!K.muted;try{localStorage.setItem('hw-concepts-mute',K.muted?'1':'0')}catch(_){}s();mb.blur()}}
K.load=(k,d)=>{try{return Object.assign({},d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(_){return Object.assign({},d)}};
K.save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
K.rnd=(a,b)=>a+Math.random()*(b-a);K.pick=a=>a[Math.random()*a.length|0];K.cl=(v,a,b)=>v<a?a:v>b?b:v;K.lerp=(a,b,t)=>a+(b-a)*t;
K.shuffle=a=>{a=a.slice();for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
K.rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
K.circ=(x,y,r,f)=>{g.beginPath();g.arc(x,y,Math.max(0,r),0,6.2832);if(f){g.fillStyle=f;g.fill()}};
K.$=id=>document.getElementById(id);
K.show=(id)=>{document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!==id);document.body.classList.toggle('menu',!!id);if(id){const b=K.$(id).querySelector('button');b&&!K.touch&&b.focus({preventScroll:true})}};
// fixed-step loop, step(1/60) then draw()
K.run=(step,draw)=>{let last=performance.now(),acc=0;K.step=step;K.draw=draw;const f=t=>{requestAnimationFrame(f);if(K.manual)return;acc+=Math.min(.1,(t-last)/1000);last=t;let n=0;while(acc>=1/60&&n<6){step(1/60);acc-=1/60;n++}if(n===6)acc=0;draw()};K.resize();requestAnimationFrame(f)};
window.K=K;
})();
