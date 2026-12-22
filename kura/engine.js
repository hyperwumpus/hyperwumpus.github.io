/* Kura Capture Context Engine v0.3
   Local heuristic prototype. The engine is intentionally separated from the UI
   so Kura AI / an LLM can replace the heuristics later without changing the
   capture -> organize -> workspace -> search flow.
*/
(function (global) {
  'use strict';

  const DOMAINS = [
    { id:'shopping', name:'Shopping', icon:'🛒', terms:['buy','shopping','grocery','groceries','order','store','walmart','costco','target','deodorant','shave cream','carrots','toilet paper','paper towels','detergent'] },
    { id:'education', name:'School & Learning', icon:'🎓', terms:['school','class','classes','semester','tuition','fafsa','financial aid','grant','loan','graduat','internship','credit','college','university','homework','assignment'] },
    { id:'work', name:'Career & Work', icon:'💼', terms:['job','work','shift','schedule','recruiter','application','apply','hiring','interview','linkedin','fedex','employer','resume'] },
    { id:'money', name:'Money', icon:'💰', terms:['money','budget','fund','funding','donation','donations','gofundme','tax','expense','income','payment','rent','bill','debt'] },
    { id:'creative', name:'Creative & Content', icon:'🎬', terms:['video','videos','edit','editing','footage','channel','youtube','tiktok','instagram','creator','content','branding','vlog','stream','twitch','discord','music'] },
    { id:'technology', name:'Tech & Projects', icon:'🧩', terms:['kura','cura','capture','module','connector','app','website','code','prototype','software','notion','api','ai','codex','github'] },
    { id:'health', name:'Health & Fitness', icon:'♡', terms:['doctor','health','workout','exercise','fitness','gym','sleep','meditation','meditate','diet','meal'] },
    { id:'home', name:'Home & Errands', icon:'⌂', terms:['clean','room','car','laundry','home','errand','appointment','ticket','sealant','organize','house'] },
    { id:'social', name:'People & Communication', icon:'◌', terms:['call','message','text','email','reply','respond','follow up','reach out','ask','thank','friend','family'] },
    { id:'reference', name:'Reference & Ideas', icon:'✦', terms:['idea','remember','reference','note','someday','eventually','maybe','could'] },
    { id:'general', name:'General', icon:'○', terms:[] }
  ];

  const KNOWN_CORRECTIONS = [
    [/\bcura capture\b/gi, 'Kura Capture'],
    [/\bcura\b/gi, 'Kura'],
    [/\bcurra\b/gi, 'Kura'],
    [/\bkura os\b/gi, 'Kura OS'],
    [/\bgo fund me\b/gi, 'GoFundMe'],
    [/\blinked in\b/gi, 'LinkedIn'],
    [/\bcostxo\b/gi, 'Costco'],
    [/\bwalmarts\b/gi, 'Walmart']
  ];

  const TASK_VERBS = ['call','ask','apply','fix','clean','edit','message','follow up','reach out','submit','download','organize','update','thank','check','verify','finish','work on','try','get','make','create','plan','import','cancel','renew','pay','contact','reply','respond','schedule','send','talk to','look up','search for','buy','pick up','order'];
  const IDEA_SIGNALS = ['idea','maybe','could','eventually','someday','feature','should have','should be able','make my own','incorporate','implement','built in','would be cool','future'];
  const WORRY_SIGNALS = ['stress','stressed','worried','afraid','overwhelmed','running out of time','concern','anxious','i don\'t know','dont know','not sure'];
  const DECISION_SIGNALS = ['whether','should i','if i should','decide','decision','feasible','which one','what should','do i need'];
  const GOAL_SIGNALS = ['goal','want to','trying to','finish','graduate','become','save up','build toward'];
  const URGENT_SIGNALS = [
    {re:/\btoday\b/i,w:6,label:'today'}, {re:/\btomorrow\b/i,w:5,label:'tomorrow'},
    {re:/\bnext week\b/i,w:5,label:'next week'}, {re:/\bdeadline\b|\bdue\b/i,w:7,label:'deadline'},
    {re:/\basap\b|\burgent\b/i,w:8,label:'urgent'}, {re:/\bbefore\b/i,w:2,label:'time constraint'},
    {re:/\bstarts? (this|next) week\b/i,w:5,label:'starting soon'}
  ];

  const STORE_RULES = {
    Walmart: {
      positive:['carrot','carrots','banana','bananas','apple','apples','milk','bread','eggs','deodorant','shave cream','shaving cream','toothpaste','soap','produce','vegetable','vegetables','fruit','small grocery','single'],
      negative:['bulk','case of','large pack','party size','wholesale']
    },
    Costco: {
      positive:['bulk','case of','large pack','wholesale','paper towels','toilet paper','detergent','protein powder','water bottles','trash bags','multipack','party'],
      negative:['carrot','carrots','deodorant','shave cream','single']
    }
  };

  function cleanWhitespace(text){ return String(text||'').replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim(); }
  function slug(s){ return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'general'; }
  function stableId(s){ let h=2166136261; const str=String(s||'').toLowerCase(); for(let i=0;i<str.length;i++){h^=str.charCodeAt(i); h=Math.imul(h,16777619);} return 'i_'+(h>>>0).toString(36); }
  function titleCase(s){ return String(s||'').replace(/\b\w/g,m=>m.toUpperCase()); }

  function applyCorrections(text){
    let corrected=String(text||''); const corrections=[];
    for(const [re,to] of KNOWN_CORRECTIONS){ corrected=corrected.replace(re,(m)=>{ if(m===to)return m; corrections.push({from:m,to,confidence:'high',reason:'Known term'}); return to; }); }
    return {text:corrected,corrections};
  }

  function segmentText(raw){
    const text=cleanWhitespace(raw); if(!text)return [];
    const lines=text.split(/\n+/).map(s=>s.trim()).filter(Boolean); const out=[];
    for(const line0 of lines){
      const line=line0.replace(/^[-•*]+\s*/,'').replace(/^\d+[.)]\s*/,'').trim(); if(!line)continue;
      // Speech often arrives as one long line. Split on sentence boundaries, but keep
      // very short continuations attached so context can be inherited.
      const parts=line.split(/(?<=[.!?])\s+(?=[A-Z0-9])|\s*;\s*/).map(s=>s.trim()).filter(s=>s.length>2);
      out.push(...(parts.length?parts:[line]));
    }
    return out;
  }

  function detectType(text){
    const n=text.toLowerCase();
    if(DECISION_SIGNALS.some(s=>n.includes(s))) return 'Decision';
    if(WORRY_SIGNALS.some(s=>n.includes(s))) return 'Worry';
    if(/\bneed to\b|\bhave to\b|\bremember to\b|\bdon't forget\b|\bdont forget\b|\bmust\b/i.test(text)) return 'Task';
    if(TASK_VERBS.some(v=>n.startsWith(v+' ')||n.includes(' '+v+' '))) return 'Task';
    if(GOAL_SIGNALS.some(s=>n.includes(s)) && !IDEA_SIGNALS.some(s=>n.includes(s))) return 'Goal';
    if(IDEA_SIGNALS.some(s=>n.includes(s))) return 'Idea';
    return 'Reference';
  }

  function inferDomain(text, ctx={}){
    const n=text.toLowerCase();
    const scored=DOMAINS.filter(d=>d.id!=='general').map(d=>{
      let score=0; for(const term of d.terms){ if(n.includes(term)) score+=term.includes(' ')?3:2; }
      return {domain:d,score};
    }).sort((a,b)=>b.score-a.score);
    let top=scored[0]; let inherited=false;
    const continuation=/^(and|also|then|but|so|they|them|it|this|that|after|before|okay|alright|all right)\b/i.test(text);
    if((!top||top.score===0)&&ctx.lastDomainId&&continuation){ top={domain:DOMAINS.find(d=>d.id===ctx.lastDomainId),score:1}; inherited=true; }
    const domain=top&&top.score>0?top.domain:DOMAINS.find(d=>d.id==='general');
    const confidence=top&&top.score>=5?'high':top&&top.score>=2?'medium':inherited?'context':'low';
    return {domain,confidence,inherited,scores:scored};
  }

  function inferProject(domain,text){
    const n=text.toLowerCase();
    if(domain.id==='shopping') return {id:'shopping',name:'Shopping'};
    if(domain.id==='technology' && /\bkura\b/i.test(text)) return {id:'kura',name:'Kura'};
    if(domain.id==='creative' && /youtube|video|content|creator|tiktok|stream|twitch/i.test(text)) return {id:'content',name:'Content & Creator'};
    if(domain.id==='education') return {id:'education',name:'School & Learning'};
    if(domain.id==='work') return {id:'career',name:'Career & Work'};
    if(domain.id==='money') return {id:'money',name:'Money & Funding'};
    if(domain.id==='health') return {id:'health',name:'Health & Fitness'};
    if(domain.id==='home') return {id:'home',name:'Home & Errands'};
    if(domain.id==='social') return {id:'people',name:'People & Follow-ups'};
    if(domain.id==='reference') return {id:'ideas',name:'Ideas & Reference'};
    return {id:'general',name:'General'};
  }

  function urgency(text,type,domainId){
    let score=0; const reasons=[];
    for(const s of URGENT_SIGNALS){ if(s.re.test(text)){score+=s.w;reasons.push(s.label);} }
    if(type==='Task')score+=3; if(type==='Decision')score+=2; if(type==='Worry')score+=1; if(type==='Idea')score-=4; if(type==='Reference')score-=2;
    if(domainId==='education'&&/tuition|financial aid|fafsa|grant|loan|semester|class|internship/i.test(text)){score+=3;reasons.push('school dependency');}
    if(domainId==='work'&&/interview|shift|schedule|application|recruiter|job/i.test(text)){score+=2;reasons.push('live work dependency');}
    if(domainId==='money'&&/payment|tuition|rent|fund|donation/i.test(text)){score+=2;reasons.push('money dependency');}
    return {score,reasons:[...new Set(reasons)]};
  }

  function words(text){ return new Set(String(text||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(w=>w.length>2&&!['the','and','for','that','with','this','then','from','have','about','into','just','also','but','you','your','are','was','were','need','thing','things'].includes(w))); }
  function similarity(a,b){ const A=words(a),B=words(b); if(!A.size||!B.size)return 0; let inter=0; A.forEach(w=>{if(B.has(w))inter++;}); return inter/Math.min(A.size,B.size); }

  function extractShopping(text,preferences={}){
    const n=text.toLowerCase(); const productSignal=/carrots?|deodorant|shav(?:e|ing) cream|paper towels?|toilet paper|detergent|milk|bread|eggs|produce|fruit|vegetables?|protein powder|trash bags/i.test(n); if(!/\bbuy\b|\bpick up\b|\bget\b|\border\b|\bshopping\b|\bgrocer/i.test(n) && !productSignal) return null;
    const explicitStore=/\b(walmart|costco|target)\b/i.exec(text); const explicit=explicitStore?titleCase(explicitStore[1]):null;
    const listAction=/\b(make|start|build|finish|place)\b[^.]{0,30}\b(walmart|costco|target)\b[^.]{0,20}\border\b/i.test(text)||/\b(walmart|costco|target) order\b/i.test(text);
    if(listAction) return {explicitStore:explicit,listAction:true,items:[]};
    let itemText='';
    const m=text.match(/\b(?:buy|pick up|get)\b\s+(.+)/i); if(m)itemText=m[1]; else { const need=text.match(/\bneed\s+(?!to\b)(?:some\s+)?(.+)/i); if(need)itemText=need[1]; }
    if(itemText){ itemText=itemText.replace(/\b(from|at)\s+(Walmart|Costco|Target)\b.*$/i,'').replace(/^(whatever|some|a|an)\s+/i,'').replace(/\b(too|also)\b[.!?]*$/i,'').trim(); }
    const rawItems=itemText?itemText.split(/\s*,\s*|\s+or\s+|\s+and\s+/i).map(x=>x.replace(/[.!?]+$/,'').trim()).filter(x=>x.length>1&&x.length<70):[];
    const items=rawItems.map(name=>routeShoppingItem(name,explicit,preferences));
    return {explicitStore:explicit,listAction,items};
  }

  function routeShoppingItem(name,explicitStore,preferences={}){
    const key=name.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();
    const learned=preferences.shoppingRoute&&preferences.shoppingRoute[key];
    if(explicitStore)return {name,store:explicitStore,confidence:'high',reason:'store named in capture'};
    if(learned)return {name,store:learned,confidence:'high',reason:'learned preference'};
    let best={store:'Shopping Inbox',score:0};
    for(const [store,rules] of Object.entries(STORE_RULES)){
      let score=0; for(const t of rules.positive)if(key.includes(t))score+=2; for(const t of rules.negative)if(key.includes(t))score-=2;
      if(score>best.score)best={store,score};
    }
    if(best.score>=2)return {name,store:best.store,confidence:best.score>=4?'high':'medium',reason:'shopping context'};
    return {name,store:'Shopping Inbox',confidence:'low',reason:'needs a store preference'};
  }

  function inferAction(text,type){
    if(type==='Task')return text;
    if(type==='Decision')return 'Open this workspace and identify the missing fact or choice.';
    if(type==='Worry')return 'Open this workspace and turn the worry into one concrete next step.';
    if(type==='Goal')return 'Open this workspace and break the goal into smaller steps.';
    return text;
  }

  function classifyThought(rawText,ctx={}){
    const corrected=applyCorrections(rawText); const text=corrected.text; const type=detectType(text);
    const d=inferDomain(text,ctx); const project=inferProject(d.domain,text); const urg=urgency(text,type,d.domain.id);
    const shopping=d.domain.id==='shopping'?extractShopping(text,ctx.preferences||{}):null;
    return {
      id:stableId(project.id+'|'+text), originalText:rawText, text, type,
      domainId:d.domain.id, domainName:d.domain.name, domainIcon:d.domain.icon,
      projectId:project.id, projectName:project.name, confidence:d.confidence, inheritedContext:d.inherited,
      urgencyScore:urg.score, urgencyReasons:urg.reasons,
      executionScore:urg.score+(type==='Task'?2:0)+(type==='Idea'?-3:0),
      corrections:corrected.corrections, shopping,
      sourceIds:ctx.sourceId?[ctx.sourceId]:[], createdAt:Date.now(), action:inferAction(text,type), repeats:1
    };
  }

  function dedupe(items){
    const merged=[];
    for(const item of items){
      const near=merged.find(m=>m.projectId===item.projectId&&(m.text.toLowerCase()===item.text.toLowerCase()||similarity(m.text,item.text)>=0.72));
      if(near){ near.repeats++; near.executionScore=Math.max(near.executionScore,item.executionScore); near.urgencyScore=Math.max(near.urgencyScore,item.urgencyScore); near.urgencyReasons=[...new Set([...near.urgencyReasons,...item.urgencyReasons,'repeated thought'])]; near.sourceIds=[...new Set([...near.sourceIds,...item.sourceIds])]; }
      else merged.push({...item});
    }
    return merged;
  }

  function organizeSources(sources,preferences={}){
    const all=[];
    for(const source of sources){
      let lastDomainId=null;
      for(const chunk of segmentText(source.text)){
        const item=classifyThought(chunk,{lastDomainId,sourceId:source.id,preferences});
        if(item.domainId!=='general'&&item.confidence!=='low')lastDomainId=item.domainId;
        all.push(item);
      }
    }
    return dedupe(all).sort((a,b)=>b.executionScore-a.executionScore);
  }

  function groupedByDomain(items){
    return DOMAINS.map(domain=>({domain,items:items.filter(i=>i.domainId===domain.id)})).filter(g=>g.items.length);
  }

  function buildWorkspaces(items){
    const map=new Map();
    for(const item of items){
      if(!map.has(item.projectId))map.set(item.projectId,{id:item.projectId,name:item.projectName,domainId:item.domainId,domainName:item.domainName,domainIcon:item.domainIcon,items:[],score:-99,lists:{}});
      const w=map.get(item.projectId); w.items.push(item); w.score=Math.max(w.score,item.executionScore)+(item.repeats>1?1:0);
      if(item.shopping){
        for(const s of item.shopping.items){ if(!w.lists[s.store])w.lists[s.store]=[]; if(!w.lists[s.store].some(x=>x.name.toLowerCase()===s.name.toLowerCase()))w.lists[s.store].push({...s,itemId:item.id}); }
      }
    }
    return [...map.values()].map(w=>{
      w.actionable=w.items.filter(i=>['Task','Decision','Goal','Worry'].includes(i.type));
      w.summary=workspaceSummary(w); return w;
    }).sort((a,b)=>b.score-a.score);
  }

  function workspaceSummary(w){
    if(w.id==='shopping'){
      const count=Object.values(w.lists).reduce((n,a)=>n+a.length,0); const stores=Object.keys(w.lists).filter(k=>w.lists[k].length);
      return count?`${count} shopping item${count===1?'':'s'} across ${stores.length||1} list${stores.length===1?'':'s'}.`:'Shopping captures and store/order reminders.';
    }
    const acts=w.items.filter(i=>['Task','Decision','Goal','Worry'].includes(i.type)).length; const ideas=w.items.filter(i=>i.type==='Idea').length;
    return `${w.items.length} capture${w.items.length===1?'':'s'} · ${acts} actionable${ideas?` · ${ideas} idea${ideas===1?'':'s'}`:''}`;
  }

  function focusWorkspaces(items,max=3){ return buildWorkspaces(items).filter(w=>w.actionable.length||w.id==='shopping').slice(0,max); }

  function suggestBreakdown(item){
    const t=item.text; const n=t.toLowerCase();
    if(item.shopping&&item.shopping.items.length)return item.shopping.items.map(x=>`Add ${x.name} to ${x.store}`);
    const clauses=t.split(/\s*,\s*|\s+and\s+|\s+then\s+/i).map(x=>x.trim()).filter(x=>x.length>3);
    if(clauses.length>=2&&clauses.length<=6)return clauses;
    if(/\b(call|contact|message|email|ask|follow up|reach out)\b/i.test(n))return ['Open the contact/context','Send the specific question or follow-up','Record the outcome and next dependency in Kura'];
    if(/\b(clean|organize|sort)\b/i.test(n))return ['Choose one small area or category','Do one short pass','Capture anything that becomes a separate task'];
    if(/\b(build|make|create|develop|prototype)\b/i.test(n))return ['Define the smallest usable outcome','Build only that slice','Test it once with real data','Capture what broke or felt wrong'];
    if(item.type==='Decision')return ['Write the decision in one sentence','List the missing facts','Get the first missing fact','Revisit the decision with the new information'];
    return ['Define what “done” means for this capture','Choose the smallest meaningful next step','Do that step','Capture the result or blocker'];
  }

  function reviewItems(items){
    const out=[];
    for(const i of items){
      if(i.confidence==='low'||i.confidence==='context'||(i.corrections&&i.corrections.length))out.push({kind:'classification',item:i});
      if(i.shopping){ for(const s of i.shopping.items) if(s.confidence==='low')out.push({kind:'shopping-route',item:i,shopping:s}); }
    }
    return out;
  }

  function searchIndex(items,query){
    const q=String(query||'').trim().toLowerCase(); if(!q)return [];
    const results=[];
    for(const i of items){ const hay=[i.text,i.type,i.domainName,i.projectName,i.action].join(' ').toLowerCase(); if(hay.includes(q))results.push({kind:'capture',score:hay.startsWith(q)?3:1,item:i,projectId:i.projectId});
      if(i.shopping)for(const s of i.shopping.items){const h=`${s.name} ${s.store} shopping ${i.text}`.toLowerCase(); if(h.includes(q))results.push({kind:'shopping',score:2,item:i,shopping:s,projectId:'shopping'});}
    }
    for(const w of buildWorkspaces(items)){const h=`${w.name} ${w.domainName} ${w.summary}`.toLowerCase(); if(h.includes(q))results.push({kind:'workspace',score:4,workspace:w,projectId:w.id});}
    return results.sort((a,b)=>b.score-a.score).slice(0,50);
  }

  global.KuraCaptureEngine={DOMAINS,applyCorrections,segmentText,detectType,inferDomain,classifyThought,organizeSources,groupedByDomain,buildWorkspaces,focusWorkspaces,suggestBreakdown,reviewItems,searchIndex,similarity,slug};
})(window);
