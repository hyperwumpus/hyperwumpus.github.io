"use strict";
const $=id=>document.getElementById(id),cv=$("canvas"),g=cv.getContext("2d"),W=360,H=600,FLOOR=480,PH=54;
const titles=["First words","Over the hush","Mind your head","Long vowels","Two little hops","Quiet landing","Echo bridge","Low ceiling","Cross talk","Last breath"];
const hints=["A short sound hops. Hold it for height.","Keep your voice going across the gaps.","Short sounds help you stay below the beams.","Longer sounds carry you farther.","Go quiet between jumps to reset your voice.","Land, breathe, and time your next sound.","Watch for gaps between the platforms.","Keep your hops low under the beams.","Mix little hops with longer leaps.","One final route through the sound towers."];
const routes=[
[[400,"box",36,38],[770,"box",42,52],[1140,"box",40,62]],
[[400,"pit",95],[800,"pit",110],[1210,"box",45,60]],
[[390,"box",36,30],[750,"roof",200,100],[1200,"box",36,45]],
[[400,"pit",120],[860,"box",50,65],[1260,"pit",120]],
[[390,"box",35,45],[680,"box",35,45],[980,"box",40,60],[1300,"box",40,65]],
[[420,"roof",180,100],[850,"pit",100],[1240,"box",45,65]],
[[380,"pit",105],[760,"box",45,60],[1110,"pit",120],[1480,"box",40,70]],
[[400,"roof",200,90],[850,"box",38,42],[1150,"roof",210,95],[1530,"pit",100]],
[[380,"box",35,35],[680,"pit",110],[1040,"box",40,65],[1400,"roof",180,100]],
[[400,"pit",120],[810,"box",45,72],[1180,"roof",200,95],[1570,"pit",120],[1960,"box",45,70]]
];
const chickenRoutes=[
[[370,"box",38,40],[660,"pit",200],[1080,"box",42,65],[1400,"pit",230]],
[[360,"pit",220],[800,"box",45,60],[1120,"pit",270],[1610,"box",45,70]],
[[380,"box",40,65],[700,"pit",300],[1220,"roof",170,110],[1580,"pit",220]],
[[380,"pit",260],[880,"box",45,65],[1190,"pit",320],[1730,"box",45,75]],
[[380,"box",40,55],[690,"pit",290],[1200,"box",42,75],[1540,"pit",340]]
];
const chickenTitles=["First flap","Across the coop","Wing it","Feather weather","Flight school"];
const chickenHints=["Bock, pause, bock. Each new burst adds a flap.","Flap again in mid-air to cross the long gaps.","Stay low under beams. Flaps are limited until you land.","Save a flap for the far edge of the gap.","Chain your bursts. Landing restores your wings."];
const originalRoutes=routes.map(route=>route.map(o=>o.slice()));
routes.forEach((route,i)=>{
 const end=route.at(-1)[0]+route.at(-1)[2],offset=end+400;
 const section=originalRoutes[(i+3)%originalRoutes.length].slice(0,3);
 for(const [x,kind,w,h]of section)route.push([offset+x-350,kind,w,h]);
});
let save={character:"blob",chickenLevel:1,level:1,best:{},sound:true,threshold:4};
try{save={...save,...JSON.parse(localStorage.getItem("oof_voice_v1")||"{}")}}catch{}
save.best=save.best&&typeof save.best==="object"?save.best:{};save.threshold=Math.max(1,Math.min(20,Number(save.threshold)||4));
save.level=Math.max(1,Math.min(11,Number(save.level)||1));
save.chickenLevel=Math.max(1,Math.min(6,Number(save.chickenLevel)||1));save.character=save.character==="chicken"?"chicken":"blob";
const isChicken=()=>save.character==="chicken";
const levelTitles=()=>isChicken()?chickenTitles:titles;
const levelHints=()=>isChicken()?chickenHints:hints;
const levelLimit=()=>levelTitles().length;
const unlocked=()=>isChicken()?save.chickenLevel:save.level;
const persist=()=>{try{localStorage.setItem("oof_voice_v1",JSON.stringify(save))}catch{}};
const day=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
let controls=new Set(),lastWonLevel=0;
const controlLabel=()=>controls.size>1?"Mixed":input==="voice"?"Voice":"Touch";
let selected=Math.min(levelLimit(),unlocked()),daily=false,input="voice",state="menu",run=0,player={y:FLOOR-PH,vy:0,on:true},held=false,obstacles=[],length=1600,deaths=0,time=0,last=0,stream=null,analyser=null,samples=null,audio=null,source=null,volume=0,armed=false,quiet=0,levelPeak=0,micRequest=0,deadAt=0,finishTime=0,pauseFrom="play";
function audioContext(){audio=audio||new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});return audio}
function effect(kind){
 if(!save.sound||input==="voice"&&state==="play")return;
 try{const a=audioContext(),o=a.createOscillator(),gain=a.createGain(),t=a.currentTime;o.type="sine";o.frequency.setValueAtTime(kind==="win"?520:kind==="jump"?280:180,t);o.frequency.exponentialRampToValueAtTime(kind==="win"?790:kind==="jump"?450:90,t+.18);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.055,t+.015);gain.gain.exponentialRampToValueAtTime(.0001,t+.23);o.connect(gain);gain.connect(a.destination);o.start();o.stop(t+.24);o.onended=()=>{o.disconnect();gain.disconnect()}}catch{}
}
function stopMic(){micRequest++;if(stream)stream.getTracks().forEach(t=>t.stop());if(source)source.disconnect();stream=source=analyser=samples=null;volume=0;held=false}
async function microphone(){
 const token=++micRequest;
 if(!navigator.mediaDevices?.getUserMedia)throw Error("Microphone input needs a supported browser over HTTPS. Touch mode is available.");
 const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});
 if(token!==micRequest){media.getTracks().forEach(t=>t.stop());return false}
 stream=media;const a=audioContext();source=a.createMediaStreamSource(media);analyser=a.createAnalyser();analyser.fftSize=512;samples=new Float32Array(analyser.fftSize);source.connect(analyser);
 media.getAudioTracks()[0].onended=()=>{if(state==="play"||state==="setup"){$("message").textContent="Microphone disconnected. Enable it again or use touch.";pause()}};
 return true;
}
function hideScreens(){for(const id of ["home","setup","game","overlay"])$(id).classList.add("hide")}
function home(){
 stopMic();state="menu";document.body.classList.remove("play");hideScreens();$("home").classList.remove("hide");
 $("trail").classList.toggle("chicken-trail",isChicken());for(const [id,active]of [["blobChoice",!isChicken()],["chickenChoice",isChicken()]])$(id).setAttribute("aria-pressed",String(active));$("setupInstructions").textContent=isChicken()?"Make short sounds with quiet gaps. Each fresh burst flaps your wings. You have three extra flaps before landing.":"Make a short sound to jump. Keep it going for height. Go quiet before your next jump.";
 $("chapter").textContent="TRAIL "+String(selected).padStart(2,"0")+" / "+levelLimit();$("levelName").textContent=levelTitles()[selected-1];$("levelHint").textContent=levelHints()[selected-1];$("sound").textContent=save.sound?"♫":"♩";
 $("trail").replaceChildren(...levelTitles().map((title,i)=>{const b=document.createElement("button");b.className="node"+(selected===i+1?" active":"");b.textContent=i+1<unlocked()?"✓":String(i+1);b.disabled=i+1>unlocked();b.setAttribute("aria-label","Trail "+(i+1)+", "+title+(b.disabled?", locked":""));b.onclick=()=>{selected=i+1;daily=false;home()};return b}));
}
async function setup(isDaily=false){
 audioContext();
 stopMic();daily=isDaily;input="voice";state="setup";hideScreens();$("setup").classList.remove("hide");$("begin").disabled=true;$("micStatus").textContent="Allow microphone access, then test a comfortable sound.";
 try{if(await microphone()&&state==="setup"){$("begin").disabled=false;$("micStatus").textContent="Speak normally. Move the threshold if the meter barely moves or triggers in silence."}}
 catch(error){$("micStatus").textContent=error.name==="NotAllowedError"?"Microphone access was declined. Enable it in browser settings, or use touch from the menu.":error.message}
}
function buildRoute(){
 const book=isChicken()?chickenRoutes:routes;let index=selected-1;
 if(daily){let hash=0;for(const c of day())hash=(hash*31+c.charCodeAt(0))>>>0;index=hash%book.length}
 obstacles=book[index].map(([x,kind,w,h])=>({x,kind,w,h:h||0}));length=Math.max(1600,obstacles.at(-1).x+360);
}
function start(){
 controls=new Set([input]);
 if(input==="voice"&&!analyser){setup(daily);return}
 buildRoute();player={y:FLOOR-PH,vy:0,on:true,flaps:3,flapCooldown:0};run=0;time=0;held=false;armed=false;quiet=0;finishTime=0;state="play";levelPeak=0;
 hideScreens();$("game").classList.remove("hide");document.body.classList.add("play");$("runName").textContent=daily?"DAILY / "+day():"TRAIL "+selected+" / "+levelTitles()[selected-1];$("modeIcon").textContent=input==="voice"?"MIC":"TAP";$("inputHint").textContent=input==="voice"?"Sound → hop · Quiet → reset":"Hold → high hop";$("attempts").textContent=deaths+" OOF";updateControlHints();$("message").textContent="";
}
function jump(){
 if(state!=="play")return;
 if(isChicken()){
   if((player.flapCooldown||0)>0||(!player.on&&player.flaps<=0))return;
   const grounded=player.on;if(!grounded)player.flaps--;player.vy=grounded?-570:-470;player.flapCooldown=.14;player.wing=.28;
 }else{if(!player.on)return;player.vy=-570;}
 player.on=false;effect("jump");
}
function sampleVoice(dt){
 if(!analyser)return;
 analyser.getFloatTimeDomainData(samples);let sum=0;for(const v of samples)sum+=v*v;volume=Math.sqrt(sum/samples.length);
 const threshold=Number(save.threshold)/100;const pct=Math.min(100,volume*500);
 $("setupFill").style.width=pct+"%";$("liveFill").style.width=pct+"%";levelPeak=Math.max(levelPeak,volume);
 if(volume<threshold*.65){quiet+=dt;if(quiet>.12)armed=true;held=false}
 else{quiet=0;if(volume>threshold){if(armed){jump();armed=false}held=true}}
}
function result(won){
 if(state!=="play")return;
 state=won?"won":"dead";deadAt=performance.now();finishTime=time;
 if(won){lastWonLevel=selected;
  const key=save.character+"-v2-"+(daily?"daily-"+day():"trail-"+selected)+"-"+controlLabel().toLowerCase();
  save.best[key]=Math.min(save.best[key]||Infinity,time);if(!daily){if(isChicken())save.chickenLevel=Math.min(6,Math.max(save.chickenLevel,selected+1));else save.level=Math.min(11,Math.max(save.level,selected+1));}persist();
 }else deaths++;
 stopMic();effect(won?"win":"dead");
 $("switchInput").classList.add("hide");$("overlay").classList.remove("hide");$("resultLabel").textContent=won?"TRAIL COMPLETE":"OOF · "+deaths+" ATTEMPTS";
 $("resultTitle").textContent=won?"Soundly done.":"One more breath.";
 $("resultText").textContent=won?time.toFixed(1)+" seconds · "+controlLabel()+" control":Math.floor(run/length*100)+"% of the trail. "+levelHints()[selected-1];
 $("again").textContent=won&&!daily&&selected<levelLimit()?"Next trail →":"Run it again";$("share").classList.remove("hide");
}
function pause(){
 if(state!=="play"&&state!=="setup")return;
 pauseFrom=state;state="paused";$("switchInput").classList.remove("hide");$("switchInput").textContent=input==="voice"?"Switch to standard touch":"Switch to voice";stopMic();$("overlay").classList.remove("hide");$("resultLabel").textContent="TAKE A BREATH";$("resultTitle").textContent="Paused";
 $("resultText").textContent="Your microphone is off. Resume when you’re ready.";$("again").textContent="Resume";$("share").classList.add("hide");
}
function step(dt){
 if(state==="setup"||state==="play")sampleVoice(dt);
 if(state!=="play")return;
 time+=dt;run+=185*dt;player.wing=Math.max(0,(player.wing||0)-dt);player.flapCooldown=Math.max(0,(player.flapCooldown||0)-dt);player.vy+=1800*dt*(held&&player.vy<0&&!isChicken()?.58:1);player.y+=player.vy*dt;
 const wx=run+65,gap=obstacles.some(o=>o.kind==="pit"&&wx+25>o.x+4&&wx<o.x+o.w-4);
 if(player.y>=FLOOR-PH&&!gap){player.y=FLOOR-PH;player.vy=0;player.on=true;player.flaps=3}
 else if(gap&&player.y>=FLOOR-PH)player.on=false;
 for(const o of obstacles){
  if(o.kind==="box"&&wx+27>o.x+4&&wx<o.x+o.w-4&&player.y+PH-4>FLOOR-o.h+3&&player.y<FLOOR){result(false);return}
  if(o.kind==="roof"&&wx+27>o.x+3&&wx<o.x+o.w-3&&player.y<FLOOR-o.h-42){result(false);return}
 }
 if(player.y>H+25){result(false);return}if(run>=length)result(true);
 updateControlHints();$("distance").textContent=Math.min(100,Math.floor(run/length*100))+"%";$("progressFill").style.width=Math.min(100,run/length*100)+"%";
}
let mouth=0;
function inkLine(ctx,points,color="#292722",width=2){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
}
function creature(ctx,x,y,scale,open,running,clock){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 const stride=running?Math.sin(clock*17):.12;
 ctx.fillStyle="#26251e18";ctx.beginPath();ctx.ellipse(0,1,19,3,0,0,7);ctx.fill();
 inkLine(ctx,[[-7,-11],[-10+stride*8,-3],[-17+stride*10,1]],"#26251e",2.7);
 inkLine(ctx,[[7,-11],[12-stride*8,-3],[18-stride*10,0]],"#26251e",2.7);
 ctx.fillStyle="#ece8d9";ctx.strokeStyle="#292722";ctx.lineWidth=2.4;
 ctx.beginPath();ctx.moveTo(-15,-36);ctx.bezierCurveTo(-19,-20,-16,-10,0,-10);ctx.bezierCurveTo(20,-10,17,-29,16,-35);ctx.quadraticCurveTo(0,-30,-15,-36);ctx.fill();ctx.stroke();
 inkLine(ctx,[[-8,-28],[-9,-21],[-7,-18]],"#292722",1.6);
 ctx.fillStyle="#24231e";ctx.beginPath();ctx.ellipse(1,-35,15,4,0,0,7);ctx.fill();
 ctx.save();ctx.translate(-14,-36);ctx.rotate(-open*1.22);
 ctx.fillStyle="#f5f0e2";ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-5,-16,3,-28,16,-28);ctx.bezierCurveTo(29,-28,34,-14,31,-3);ctx.quadraticCurveTo(15,3,0,0);ctx.fill();ctx.stroke();
 ctx.fillStyle="#28251f";ctx.beginPath();ctx.ellipse(16,-2,14,3.5,-.06,0,7);ctx.fill();
 for(const [ex,ey,rad] of [[10,-13,5],[25,-20,4]]){
   ctx.fillStyle="#fffdf3";ctx.strokeStyle="#302c25";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(ex,ey,rad,0,7);ctx.fill();ctx.stroke();ctx.fillStyle="#292722";ctx.beginPath();ctx.arc(ex+1.4,ey-.7,1.7,0,7);ctx.fill();
 }
 ctx.restore();
 ctx.fillStyle="#f3eddd";ctx.strokeStyle="#292722";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(-14,-36,2.5,0,7);ctx.fill();ctx.stroke();
 if(open>.25){const k=open;inkLine(ctx,[[25,-45],[31+k*5,-50],[29,-40],[39+k*7,-44]],"#292722",1.6);inkLine(ctx,[[28,-32],[40+k*7,-32],[33,-28]],"#b75a3d",1.8)}
 ctx.restore();
}
function chicken(ctx,x,y,scale,open,running,clock,flap=0){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 const stride=running?Math.sin(clock*18)*8:0;
 inkLine(ctx,[[-5,-11],[-8+stride,-2],[-15+stride,1]],"#3a3025",2);
 inkLine(ctx,[[6,-11],[11-stride,-3],[17-stride,0]],"#3a3025",2);
 ctx.lineWidth=2;ctx.strokeStyle="#302a22";ctx.fillStyle="#f5efe0";
 ctx.beginPath();ctx.ellipse(0,-26,17,17,-.2,0,7);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.ellipse(9,-44,10,13,.2,0,7);ctx.fill();ctx.stroke();
 ctx.save();ctx.translate(-5,-29);ctx.rotate(.35-flap*1.7);
 ctx.fillStyle="#f5efe0";ctx.strokeStyle="#302a22";ctx.lineWidth=1.8;
 ctx.beginPath();ctx.moveTo(4,3);ctx.quadraticCurveTo(-8,8,-22,-3);ctx.lineTo(-26,-15);ctx.quadraticCurveTo(-22,-17,-17,-7);ctx.lineTo(-20,-22);ctx.quadraticCurveTo(-15,-25,-11,-9);ctx.lineTo(-11,-20);ctx.quadraticCurveTo(-5,-20,-5,-5);ctx.quadraticCurveTo(2,-7,4,3);ctx.fill();ctx.stroke();ctx.restore();
 ctx.fillStyle="#ad4b35";ctx.beginPath();ctx.moveTo(2,-54);ctx.lineTo(0,-61);ctx.lineTo(6,-59);ctx.lineTo(7,-65);ctx.lineTo(13,-57);ctx.lineTo(16,-56);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle="#d5a957";ctx.beginPath();ctx.moveTo(18,-47);ctx.lineTo(27,-43);ctx.lineTo(18,-40-open*5);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle="#fffdf3";ctx.beginPath();ctx.arc(11,-46,4.6,0,7);ctx.fill();ctx.stroke();ctx.fillStyle="#28251e";ctx.beginPath();ctx.arc(12,-46,1.9,0,7);ctx.fill();
 ctx.fillStyle="#ad4b35";ctx.beginPath();ctx.ellipse(17,-33,3,6,0,0,7);ctx.fill();
 inkLine(ctx,[[-4,-31],[8,-26],[-4,-20]],"#99866a",1);
 ctx.restore();
}
function updateControlHints(){
 $("inputHint").textContent=isChicken()?(input==="voice"?"Short bursts → flap":"Tap repeatedly → flap"):(input==="voice"?"Sound → hop · Quiet → reset":"Hold → high hop");
 $("attempts").textContent=isChicken()?(player.flaps??3)+" air flaps · "+deaths+" OOF":deaths+" OOF";
}
function characterSelect(character){
 save.character=character;selected=Math.min(levelLimit(),unlocked());persist();home();
}
$("blobChoice").onclick=()=>characterSelect("blob");
$("chickenChoice").onclick=()=>characterSelect("chicken");
function draw(){
 g.setTransform(3,0,0,3,0,0);
 const accent=selected<=3?"#bd6546":selected<=6?"#536d90":"#8c7755";
 g.fillStyle="#f3eddd";g.fillRect(0,0,W,H);
 // Fixed speckles supply quiet paper grain without flickering.
 g.fillStyle="#6e60400b";for(let i=0;i<330;i++){const x=(i*137.3)%W,y=(i*79.7)%H;g.fillRect(x,y,1,1)}
 g.fillStyle="#e4dcc7";g.beginPath();g.arc(290,112,31,0,7);g.fill();
 inkLine(g,[[0,354],[65,343],[112,351],[170,332],[221,347],[283,338],[360,349]],"#c4baa4",1);
 for(let i=-1;i<5;i++){const x=i*130-(run*.13)%130;inkLine(g,[[x,410],[x+20,391],[x+42,405],[x+62,379],[x+100,409]],"#d4c8b1",1.4)}
 g.fillStyle="#e5dbc5";g.fillRect(0,FLOOR+2,W,H-FLOOR);
 inkLine(g,[[0,FLOOR+1],[74,FLOOR-1],[144,FLOOR+1],[218,FLOOR],[289,FLOOR+1],[360,FLOOR]],"#292722",2.4);
 // A small waveform sits under the runner without changing the collision surface.
 if(state==="play"&&mouth>.15){const points=[];for(let i=0;i<=18;i++){const x=30+i*6;points.push([x,FLOOR+18+Math.sin(i*2.5+time*12)*mouth*7*Math.sin(i/18*Math.PI)])}inkLine(g,points,accent,1.6)}
 for(let i=-1;i<8;i++){const x=i*61-run%61;inkLine(g,[[x,FLOOR+41],[x+9,FLOOR+39],[x+18,FLOOR+41]],"#b8a88a",.8)}
 for(const o of obstacles){
  const x=o.x-run;if(x+o.w<0||x>W)continue;
  if(o.kind==="pit"){
   g.fillStyle="#f3eddd";g.fillRect(x,FLOOR-3,o.w,H-FLOOR+4);
   inkLine(g,[[x,FLOOR],[x+5,FLOOR+16],[x+1,H],[x+o.w-3,H],[x+o.w-5,FLOOR+18],[x+o.w,FLOOR]],"#373128",2);
   for(let j=0;j<5;j++)inkLine(g,[[x+2,FLOOR+25+j*17],[x+12,FLOOR+18+j*17]],"#9c8b70",1);
  }else if(o.kind==="roof"){
   const bottom=FLOOR-o.h-42;g.fillStyle="#d8cfba";g.beginPath();g.moveTo(x,0);g.lineTo(x,bottom-6);g.lineTo(x+o.w*.35,bottom);g.lineTo(x+o.w*.7,bottom-3);g.lineTo(x+o.w,bottom);g.lineTo(x+o.w,0);g.fill();g.strokeStyle="#342e25";g.lineWidth=2;g.stroke();
   for(let j=10;j<o.w;j+=16)inkLine(g,[[x+j,Math.max(20,bottom-45)],[x+j-9,bottom-9]],"#a8997d",1);
   g.fillStyle="#4e4637";g.font="bold 10px monospace";g.textAlign="center";g.fillText("MIND YOUR HEAD",x+o.w/2,bottom-55);
  }else{
   const top=FLOOR-o.h;g.fillStyle="#ded3b8";g.beginPath();g.moveTo(x-2,FLOOR);g.lineTo(x+4,top+12);g.lineTo(x+o.w*.55,top);g.lineTo(x+o.w-3,top+9);g.lineTo(x+o.w+2,FLOOR);g.closePath();g.fill();g.strokeStyle="#302b24";g.lineWidth=2.2;g.stroke();
   g.fillStyle=accent+"66";g.beginPath();g.moveTo(x+o.w*.55,top+4);g.lineTo(x+o.w-7,top+12);g.lineTo(x+o.w-3,FLOOR-5);g.lineTo(x+o.w*.6,FLOOR-7);g.fill();
   for(let j=0;j<4;j++)inkLine(g,[[x+3+j*3,FLOOR-7],[x+7+j*3,top+16]],"#8c806d",.8);
  }
 }
 const finish=length-run+65;inkLine(g,[[finish,FLOOR],[finish-1,FLOOR-114]],"#292722",2);g.fillStyle=accent;g.fillRect(finish,FLOOR-114,39,20);
 const target=state==="play"?(input==="voice"?Math.min(1,volume/Math.max(.01,save.threshold/100)):held?1:.08):.08;
 mouth+=(target-mouth)*.24;
 (isChicken()?chicken:creature)(g,80,player.y+PH,isChicken()?.83:1,mouth,player.on&&state==="play",time,Math.sin((player.wing||0)/.28*Math.PI));
 if(state==="play"&&run<220){g.fillStyle="#534a3b";g.font="italic 16px Georgia";g.textAlign="center";g.fillText(isChicken()?"Bock. Pause. Bock.":input==="voice"?"Go on. Make a noise.":"Hold a tap. Open wide.",180,210)}
 const portrait=$("portrait");if(portrait){const c=portrait.getContext("2d");c.setTransform(3,0,0,3,0,0);c.clearRect(0,0,150,140);(isChicken()?chicken:creature)(c,68,126,1.7,.65+Math.sin(performance.now()/700)*.2,false,0,.3+.2*Math.sin(performance.now()/220))}
}
let previous=performance.now();function tick(now){const dt=Math.min(.033,(now-previous)/1000);previous=now;step(dt);draw();requestAnimationFrame(tick)}
$("voice").onclick=()=>setup(false);$("touch").onclick=()=>{stopMic();input="touch";daily=false;start()};$("daily").onclick=()=>setup(true);
$("begin").onclick=start;$("cancelSetup").onclick=home;$("pause").onclick=pause;$("modeIcon").onclick=pause;
$("sensitivity").value=save.threshold;function thresholdUI(){save.threshold=+$("sensitivity").value;$("thresholdText").textContent=save.threshold+"%";$("thresholdMark").style.left=save.threshold*5+"%";persist()}$("sensitivity").oninput=thresholdUI;thresholdUI();
$("again").onclick=async()=>{
 const old=state;if(old==="won"&&!daily&&selected<levelLimit()&&selected===lastWonLevel)selected++;
 if(old==="paused"&&input==="touch"){if(pauseFrom==="setup"){start();return}state="play";$("overlay").classList.add("hide");held=false;return}
 if(input==="voice"){
  audioContext();$("again").disabled=true;
  try{if(await microphone()){if(old==="paused"&&pauseFrom==="play"){state="play";armed=false;quiet=0;held=false;$("overlay").classList.add("hide")}else start()}}
  catch{$("resultText").textContent="Allow microphone access or return to trails and choose touch."}
  finally{$("again").disabled=false}
 }else start();
};
$("switchInput").onclick=()=>{
 if(state!=="paused")return;
 input=input==="voice"?"touch":"voice";controls.add(input);
 $("modeIcon").textContent=input==="voice"?"MIC":"TAP";
 $("inputHint").textContent=input==="voice"?"Sound → hop · Quiet → reset":"Hold → high hop";
 $("again").click();
};
$("menu").onclick=home;
$("share").onclick=async()=>{const text="OOF Runner · "+(isChicken()?"Chicken":"Hinged head")+" · "+(daily?"Daily "+day():"Trail "+selected)+" · "+(state==="won"?"finished in "+finishTime.toFixed(1)+"s":Math.floor(run/length*100)+"%")+" · "+controlLabel()+" control";const url="https://hyperwumpus.github.io/oof-runner/";try{if(navigator.share)await navigator.share({title:"OOF Runner",text,url});else{await navigator.clipboard.writeText(text+" "+url);$("resultText").textContent="Result copied."}}catch{}};
$("sound").onclick=()=>{save.sound=!save.sound;persist();$("sound").textContent=save.sound?"♫":"♩"};
$("how").onclick=()=>{$("message").textContent="Make a short sound for a hop. Hold it for a higher jump, then go quiet to reset. Use a comfortable voice. Touch mode uses a held tap. Effects stay quiet during voice play."};
cv.addEventListener("pointerdown",e=>{if(input!=="touch"||state!=="play")return;e.preventDefault();cv.setPointerCapture(e.pointerId);held=true;jump()});
for(const event of ["pointerup","pointercancel","lostpointercapture"])cv.addEventListener(event,()=>held=false);
addEventListener("keydown",e=>{if(e.code==="Space"&&input==="touch"&&state==="play"){e.preventDefault();if(!e.repeat){held=true;jump()}}if(e.code==="Escape")pause()});addEventListener("keyup",e=>{if(e.code==="Space")held=false});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});addEventListener("blur",pause);addEventListener("pagehide",stopMic);
home();requestAnimationFrame(tick);
