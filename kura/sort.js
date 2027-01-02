/* Kura sorting. Runs on the device. Uses Kura Capture Context Engine v0.3 (engine.js)
   for clean-up and thought types, then matches repeats against everything already saved. */
(function(){
const K=window.KuraCaptureEngine;
const STOP=new Set('the and for that with this then from have has about into just also but you your are was were will would could should can need want get got make sure some more really like okay yeah well gonna going gotta still very much them they their there here what when where how why who which been being had did does doing done now one thing things stuff maybe please remember remind forget dont its let lets try work asap today tomorrow tonight day time new que para con los las una por del'.split(' '));
const SAME=[[/\b(work ?outs?|working out|exercis\w*|push[- ]?ups?|gym|get shredded|lift weights|lifting|go for a run|cardio)\b/g,'workout'],[/\b(food ?stamps?|snap benefits|ebt)\b/g,'foodstamps'],[/\b(doctor|dr\.?|doc|medicines?|medications?|meds|blood ?work|bloo+d ?work)\b/g,'doctor medicine'],[/\b(reset|wipe|factory reset)\b/g,'reset'],[/\b(iphone|phones?|cell)\b/g,'phone'],[/\b(mac ?book|laptop)\b/g,'macbook'],[/\b(mother|mama|mami)\b/g,'mom'],[/\b(groceries|grocery|food shopping)\b/g,'groceries'],[/\b(bishop|endorsement|ecclesiastical)\b/g,'endorsement bishop'],[/\b(regist\w+|sign up|enroll\w*) (for )?(\w+ )?(classes|class|semester|school)\b/g,'register classes semester'],[/\b(u\.?g\.?c)\b/g,'ugc'],[/\b(lead ?wolf|leadflow)\b/g,'leadwolf'],[/\b(vids?|videos?|reels?|shorts?|tiktoks?)\b/g,'video'],[/\b(clean|tidy|organi[sz]e) (up )?(my )?(room|bedroom|apartment)\b/g,'clean room'],[/\b(texas|tx)\b/g,'texas'],[/\b(passwords?)\b/g,'password'],[/\b(ab?l?bliterat\w*|albriterat\w*|slbriterat\w*)\b/g,'abliterated models']];
const stem=w=>w.length>4?w.replace(/(ing|ies|ed|es|s)$/,''):w;
function toks(s){s=' '+s.toLowerCase().replace(/[’']/g,'')+' ';for(const[a,b]of SAME)s=s.replace(a,b);return[...new Set(s.replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(w=>w.length>2&&!STOP.has(w)).map(stem))]}
const TERMS={
 'Money':'money pay paid rent bill budget loan job jobs hire doordash fiverr ugc sell selling income invoice client freelance backstage outlier foodstamps debt cash side hustle',
 'School':'school class classes semester tuition fafsa grant scholarship homework assignment professor advisor register degree campus endorsement exam',
 'Health':'doctor medicine workout sleep vitamin vitamins magnesium therapy dentist diet weight clinic health sick pharmacy',
 'Family':'mom dad brother sister uncle aunt family grandma cousin gift birthday',
 'Home and food':'buy groceries clean laundry dishes cook eggs milk cereal chicken burger hotdogs shampoo soap toilet paper toothbrush deodorant fridge kitchen room trash car walmart costco target food dinner lunch',
 'Phone and computers':'phone macbook pc computer password backup drive ssd hdd update download model models repo repos wifi printer storage screenshot files monitor',
 'Videos':'video skit edit film filming anime amv vlog episode trend essay thumbnail footage script hook',
 'My channels':'channel youtube instagram facebook followers subscribers subs post posting niche bio username stream streaming twitch socials account content',
 'Business':'business llc leadwolf startup customer customers company pitch sponsor sponsorship investor network linkedin meeting proposal bucked brand website scouter automation',
 'Games and apps':'game games unity app apps kura publish playtest genji overwatch smash minecraft beta squish vault level mario',
 'Learning':'learn learning read book course watch practice study guitar piano spanish acting tutorial atomic habits',
 'Faith and me':'pray prayer church temple scripture scriptures faith god jesus bless journal feel feeling grateful goal goals purpose habit habits meditate discipline',
 'People':'message text reply friend friends roommate hang invite apologize apology thank girlfriend date dating',
 'Fun and watchlist':'pokemon card cards pack binder yugioh magic movie movies show season naruto dbz dragon ball jojo jjk demon slayer chainsaw stranger netflix hulu playlist song listen cosplay manga'};
const T=Object.fromEntries(Object.entries(TERMS).map(([g,s])=>[g,new Set(s.split(' ').map(stem))]));
function split(raw){const out=[];for(let l of raw.split(/\n+/)){l=l.trim().replace(/^[-•*☐☑○]+\s*|^\d+[.)]\s+/,'').replace(/^\[[ x]\]\s*/i,'');if(!l||!/[\p{L}\p{N}]/u.test(l))continue;
  const p=l.length<34?[l]:l.split(/(?<=[.!?])\s+(?=\S)|\s*;\s*|,?\s+(?:oh and|and then(?! (?:it|he|she|they|we|you|the|a|there|that|this|his|her|their)\b)|and also|then also|also,?|plus,?|y también|además)\s+|,?\s+and\s+(?=(?:i\s+(?:need|have|want|should|gotta|got)|call|text|buy|email|message|ask|finish|remember|apply|make|film|clean|pay|get)\b)/i);
  for(let x of p){x=x.trim().replace(/[.,]+$/,'');if(x.length>1)out.push(x)}}return out}
function title(s){let t=K.applyCorrections(s).text.replace(/^((ok(ay)?|so|um+|uh+|and|oh|yeah|also|then|like|well|alright|hey)[, ]+)+/i,'').replace(/^(i\s+)?(really\s+)?(?:(need|have|want|got)\s+to|gotta|should|must)\s+(?!i\b)|^(remember|remind me|don'?t let me forget|don'?t forget|make sure)\s+(to\s+|i\s+)?/i,'').replace(/^i need (?!to\b)/i,'Get ').trim()||s;
  t=t[0].toUpperCase()+t.slice(1);return t.length>90?t.slice(0,87).replace(/\s\S*$/,'')+'...':t}
const DAYS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'],MON='jan feb mar apr may jun jul aug sep oct nov dec'.split(' '),pad=n=>String(n).padStart(2,'0');
function when(s){const n=s.toLowerCase(),d=new Date();let hit=false,m;d.setHours(12,0,0,0);
 if(m=n.match(/\bin (\d+|a|two|three) (day|week|month)s?\b/)){const q={a:1,two:2,three:3}[m[1]]||+m[1];if(m[2]==='month')d.setMonth(d.getMonth()+q);else d.setDate(d.getDate()+q*(m[2]==='week'?7:1));hit=true}
 else if(/\b(tomorrow|mañana)\b/.test(n)){d.setDate(d.getDate()+1);hit=true}else if(/\b(today|tonight|this (morning|afternoon|evening)|hoy)\b/.test(n))hit=true;
 else if(/\bnext week\b/.test(n)){d.setDate(d.getDate()+7);hit=true}
 else if(m=n.match(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/)){d.setDate(d.getDate()+((DAYS.indexOf(m[1])-d.getDay()+7)%7||7));hit=true}
 else if(m=n.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})\b/)){const now=new Date(d);d.setMonth(MON.indexOf(m[1]),+m[2]);if(d<now)d.setFullYear(d.getFullYear()+1);hit=true}
 let t='';if(m=n.match(/\b(?:at |@ ?)(\d{1,2})(?::(\d\d))? ?(am|pm|a\.m\.|p\.m\.)?|\b(\d{1,2})(?::(\d\d))? ?(am|pm|a\.m\.|p\.m\.)/)){let h=+(m[1]||m[4]);const a=m[3]||m[6]||'';if(h<24){if(/p/.test(a)&&h<12||!a&&h<8&&h>0)h+=12;if(/a/.test(a)&&h===12)h=0;t=pad(h)+':'+(m[2]||m[5]||'00')}}
 else if(/\btonight\b/.test(n))t='19:00';
 return hit||t?{d:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),t}:null}
function kind(s,g){const n=s.toLowerCase();if(/\bremind(er)?\b|\bappointment\b|\b(don'?t|do not) let me forget\b/.test(n)||when(s)&&/\bat \d|\d ?(am|pm)\b|\b(meeting|class|shift|interview|due)\b/.test(n))return'remind';
  if(/\b(business|startup|app|product|side hustle|saas) idea\b|^idea for an? (app|business|product)/.test(n))return'biz';if(/^https?:\/\/\S+$/.test(n))return'keep';if(/\b(video|skit|film|amv|vlog|episode)\b.*\b(idea|about|where|of)\b|^(make|do) (a )?(video|skit)|video idea/.test(n))return'video';
  if(/\?\s*$|^(should i|do i|can i|what if|whether|how do i)\b|^(?:so )?i(?:'m| am| was)? wonder(?:ing)?\b/.test(n))return'decide';if(/^(buy|pick up|order)\b|\bneed (some|more)\b/.test(n))return'buy';
  const t=/^\W*i (should|need|have to|gotta|must)\b/.test(n)?'Task':K.detectType(s);if(t==='Task')return/\b(maybe|someday|would be cool|idea)\b/.test(n)?'idea':'do';if(t==='Decision')return'decide';if(t==='Idea'||t==='Goal')return g==='Business'?'biz':g==='Videos'?'video':'idea';if(t==='Worry')return'keep';
  if(g==='Videos')return'video';if(g==='Home and food'&&toks(s).length<4)return'buy';return toks(s).length<9&&g!=='Check by hand'&&g!=='Faith and me'?'do':'keep'}
function soon(s,k){const n=s.toLowerCase();if(k==='idea'||k==='keep'||k==='video'||k==='biz')return 0;if(/\b(asap|urgent|today|tonight|deadline|due|right now|emergency)\b/.test(n))return 3;if(/\b(tomorrow|this week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|before)\b/.test(n))return 2;return 1}
const step=(s,k)=>k!=='do'?'':/\b(call|phone)\b/i.test(s)&&/^\W*(i\s\w+\s\w+\s)?call/i.test(s)?'Find the number and tap call.':/^\W*(\w+\s){0,3}(text|message|email|ask)\b/i.test(s)?'Write one sentence and send it.':'';
// A video about a chore is not the chore.
const about=s=>/\b(video|skit|film|vlog|episode)\b.*\babout\b/i.test(s);
// Dictation ends a "sentence" at every pause. Only keep the break when the next part starts a new thought.
const STARTS=/^(?:(?:and|also|then|oh|plus|okay|ok|so)[, ]+)*(?:i (?:also )?(?:need|have|gotta|got|should|must|want) |i'(?:ve|m) got |call|text|buy|email|message|ask|finish|remember|remind|don'?t forget|apply|make|film|clean|pay|get|pick up|order|send|book|schedule|fix|wash|video idea|business idea|app idea|idea)\b/i,
 HANGS=/\b(?:and|or|but|because|so|that|like|if|when|where|what|how|who|why|to|the|a|an|my|is|was|are|for|with|about|of|in|on|wondering|wonder|think|thinking|mean|guess|maybe|know|whether)[.,]?$/i;
window.KuraJoin=parts=>parts.map(x=>x.trim()).filter(Boolean).reduce((a,x)=>{if(!a)return x;const keep=/[?!]$/.test(a)||STARTS.test(x)&&!HANGS.test(a);a=a.replace(/[.,]+$/,'');return keep?a+(/[?!]$/.test(a)?' ':'. ')+x:a+' '+(/^(?:I\b|[A-Z]{2})/.test(x)?x:x[0].toLowerCase()+x.slice(1))},'');
window.KuraSort=function(raw,items,groups,whole){
 const docs=[],df={},cap=new Map();const add=(ref,s)=>{const t=toks(s);if(!t.length||(cap.get(ref)||0)>=14)return;cap.set(ref,(cap.get(ref)||0)+1);docs.push({ref,t:new Set(t),v:about(s)});t.forEach(w=>df[w]=(df[w]||0)+1)};
 for(const i of items){add(i,i.t);for(const o of i.o||[])for(const p of split(o))add(i,p)}
 const idf=w=>Math.log(1+(docs.length+8)/((df[w]||0)+.6));const res=new Map(),fresh=[];
 for(const s of whole?[raw.replace(/\s*\n+\s*/g,' ').replace(/[.]+\s+(\S)/g,(m,c)=>' '+c.toLowerCase()).replace(/\bi\b/g,'I').trim().replace(/[.,]+$/,'')]:split(raw)){const q=toks(s),Q=q.reduce((a,w)=>a+idf(w),0);let best=null,bs=0;
  if(q.length)for(const d of docs){let sh=0,D=0;for(const w of d.t){const v=idf(w);D+=v;if(q.includes(w))sh+=v}if(!sh||d.v!==about(s)||q.length>2&&d.t.size<2)continue;const v=2*sh/(Q+D)+(sh/Q>.99&&q.length>1?.15:0);if(v>bs){bs=v;best=d.ref}}
  if(best&&bs>=.58){const r=res.get(best)||{ref:best,o:[],u:0};r.o.push(s);r.u=Math.max(r.u,best.k==='do'||best.fresh?soon(s,best.k):0);res.set(best,r);if(best.fresh)best.u=Math.max(best.u,r.u);if(bs>.8)add(best,s);continue}
  let g='Check by hand',gs=0;for(const n of groups){const v=q.filter(w=>T[n]?.has(w)).length+(n==='Videos'&&q.includes('video')?1:0);if(v>gs){gs=v;g=n}}
  const k=kind(s,g),it={fresh:true,t:title(s),g,k,u:soon(s,k),step:step(s,k),w:when(s),o:[]};res.set(it,{ref:it,o:[s],u:it.u});fresh.push(it);add(it,s)}
 return[...res.values()].map(r=>r.ref.fresh?{t:r.ref.t,g:r.ref.g,k:r.ref.k,u:r.ref.u,step:r.ref.step,w:r.ref.w,o:r.o}:{id:r.ref.id,o:r.o,u:r.u})};
})();
