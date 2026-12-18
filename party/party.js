"use strict";
const screen=document.querySelector("#screen"), notice=document.querySelector("#notice");
const query=new URLSearchParams(location.search), game="whodidit";
let room=null, secrets=null, openTurn="", draft="", lastPhase="", visited=new Set();
function node(tag,text,style){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(style)n.className=style;return n}
function button(text,action,style){const b=node("button",text,style);b.type="button";b.onclick=action;return b}
function field(label,input){const l=node("label",label);input.setAttribute("aria-label",label);l.append(input);return l}
function input(max,placeholder){const n=node("input");n.maxLength=max;n.placeholder=placeholder;n.autocomplete="off";return n}
function select(options,current,change){const n=node("select");for(const s of options)n.add(new Option(s,s));n.value=current;n.onchange=()=>change(n.value);return n}
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pick(items){return shuffle(items)[0]}
function clearView(){screen.replaceChildren();notice.textContent="";document.querySelector("#room").textContent=room?.G&&!room.G.offline?"ROOM "+room.G.code:""}
function pane(){const n=node("div",undefined,"pane");screen.append(n);return n}
function cover(){const n=node("div",undefined,"cover");const h=node("h1","Who Did It?");const faces=node("div",undefined,"faces");faces.ariaHidden="true";faces.append(node("i",undefined,"face"),node("i",undefined,"face"));n.append(h,node("p","A TRUE-STORY GUESSING GAME"),faces);screen.append(n)}
function lobbyScreen(){
  clearView();cover();const p=pane(),name=input(12,"Your first name"),code=input(4,"Room code");
  code.value=(query.get("room")||"").toUpperCase().slice(0,4);
  const named=fn=>()=>{if(!name.value.trim()){name.focus();notice.textContent="Enter your name first.";return}fn(name.value.trim())};
  const withCode=fn=>()=>{const c=code.value.trim().toUpperCase();if(!/^[A-Z]{4}$/.test(c)){code.focus();notice.textContent="Enter the four-letter room code.";return}fn(c)};
  p.append(node("p","Everyone writes a tiny true story. Read them aloud and guess who lived each one."),field("Your name",name));
  const choices=node("div",undefined,"choices");choices.append(button("Pass one phone",named(n=>host(n,true)),"primary"),button("Host a room",named(n=>host(n,false))));
  p.append(choices,field("Join a room",code));const joiners=node("div",undefined,"choices");
  joiners.append(button("Join as player",named(n=>withCode(c=>join(c,n,false))())),button("Watch on TV",withCode(c=>join(c,"",true))));p.append(joiners);
}
function host(name,offline){
  secrets={};room=Room.host({game,name,offline,persistState:false,
    newState:code=>({code,rev:0,phase:"lobby",pack:"Family",mode:"Who Did It?",players:[],roster:[],done:[]}),
    onChange:render,onAct:act,onFail:message=>notice.textContent=message+" One-phone play works offline.",
    onRemove:()=>{ /* Seated players keep their round identity. Host can advance past absences. */ }
  });
}
function join(code,name,tv){
  clearView();pane().append(node("p","Connecting to "+code+"…"),button("Back",exit));
  const handlers={game,code,name,onState:render,onFail:message=>{exit();notice.textContent=message},onClosed:()=>{exit();notice.textContent="The host ended the room."},onKick:()=>{exit();notice.textContent="You left the room."}};
  room=tv?Room.tv(handlers):Room.join(handlers);
}
function exit(){const old=room;room=null;if(old){if(old.role==="player")old.leave();else old.close()}secrets=null;draft="";openTurn="";lastPhase="";visited.clear();lobbyScreen()}
function start(){
  const g=room.G,players=room.active();if(players.length<3)return;
  g.roster=players.map(({id,name})=>({id,name,score:0}));g.round=Room.rid();g.phase="write";g.index=0;g.done=[];g.card=null;g.reveal=null;
  secrets={entries:new Map(),votes:new Map(),deck:[],author:null,odd:pick(g.roster).id};
  if(g.mode==="Who Did It?"){
    const pool=PartyPacks[g.pack],fresh=pool.filter(x=>!visited.has(x));if(!fresh.length)visited.clear();
    g.prompt=pick(fresh.length?fresh:pool);visited.add(g.prompt);g.questions={};
  }else{
    const pair=pick(OddPairs[g.pack]);g.prompt="Answer your private question.";
    g.questions=Object.fromEntries(g.roster.map(p=>[p.id,p.id===secrets.odd?pair[1]:pair[0]]));secrets.pair=pair;
  }
  room.update();
}
function startVote(){
  const g=room.G;g.phase="vote";g.done=[];secrets.votes.clear();
  if(g.mode==="Who Did It?"){secrets.author=secrets.deck[g.index];g.card=secrets.entries.get(secrets.author)}
  else g.answers=shuffle([...secrets.entries]).map(([id,text])=>({id,text}));
}
function act(id,action,data){
  const g=room.G;if(!g.roster.some(p=>p.id===id)||data?.round!==g.round||data?.index!==g.index||g.done.includes(id))return;
  if(g.phase==="write"&&action==="write"&&typeof data.value==="string"){
    const text=data.value.trim().slice(0,200);if(!text)return;secrets.entries.set(id,text);
  }else if(g.phase==="vote"&&action==="vote"&&id!==data.value&&g.roster.some(p=>p.id===data.value)){secrets.votes.set(id,data.value)}
  else return;
  g.done.push(id);
  if(g.done.length===g.roster.length){if(g.phase==="write"){secrets.deck=shuffle([...secrets.entries.keys()]);startVote()}else reveal()}
  room.update();
}
function reveal(){
  const g=room.G,odd=g.mode==="Odd One Out",author=odd?secrets.odd:secrets.author;
  let right=0,fooled=0;for(const [voter,guess] of secrets.votes){if(voter===author)continue;if(guess===author){right++;g.roster.find(p=>p.id===voter).score++}else fooled++}
  const person=g.roster.find(p=>p.id===author);person.score+=fooled;
  g.reveal={name:person.name,right,fooled,question:odd?secrets.pair[1]:"",common:odd?secrets.pair[0]:""};g.phase="reveal";
}
function advance(){
  const g=room.G;g.index++;g.card=null;g.reveal=null;
  if(g.mode==="Odd One Out"||g.index>=secrets.deck.length){g.phase="scores";g.answers=[];g.questions={};g.done=[];secrets={}}
  else startVote();room.update();
}
function panelLobby(p,g,hostView){
  p.append(node("small",g.offline?"ONE-PHONE GAME":"PARTY ROOM"),node("h2",g.offline?"Gather your players":"Come on in"));
  if(!g.offline){p.append(node("div",g.code,"code"),node("p","Friends can join from their phones with this code."));const invite=node("a","Room invite link");invite.href=Room.inviteUrl(g.code);p.append(invite)}
  const chips=node("div",undefined,"chips");for(const player of g.players)chips.append(node("span",player.name,"chip"));p.append(chips);
  if(!hostView){p.append(node("p","Waiting for the host to start."));return}
  if(g.offline){const n=input(12,"Player name");const add=()=>{if(!n.value.trim())return;if(!room.addLocal(n.value))notice.textContent="The room holds 12 players."};n.onkeydown=e=>{if(e.key==="Enter")add()};p.append(field("Add a player",n),button("Add player",add))}
  p.append(field("Game",select(["Who Did It?","Odd One Out"],g.mode,v=>{g.mode=v;room.update()})),field("Prompt pack",select(Object.keys(PartyPacks),g.pack,v=>{g.pack=v;room.update()})));
  if(g.pack==="Family")p.append(node("small","Keep it PG. Share only what you’re happy to read aloud."));
  const go=button("Start round",start,"primary");go.disabled=room.active().length<3;p.append(go,node("small","3–12 players · Stories disappear at the end of the round."));
}
function render(g){
  if(!room||!g)return;
  const oldInput=screen.querySelector("textarea");
  const editing=oldInput && document.activeElement===oldInput;
  const caret=editing?[oldInput.selectionStart,oldInput.selectionEnd]:null;
  if(oldInput)draft=oldInput.value;
  const previousTurn=lastPhase;
  clearView();const p=pane(),hostView=room.role==="host";
  if(g.phase==="lobby")panelLobby(p,g,hostView);
  else if(g.phase==="scores"){
    p.append(node("small","ROUND COMPLETE"),node("h2","The scores"));const list=node("ol",undefined,"scores");for(const person of [...g.roster].sort((a,b)=>b.score-a.score))list.append(node("li",person.name+" · "+person.score+" points"));p.append(list);
    if(hostView)p.append(button("Play another round",()=>{g.phase="lobby";g.roster=[];room.update()},"primary"));
  }else if(g.phase==="reveal"){
    p.append(node("small","THE REVEAL"),node("h2","It was "+g.reveal.name+"!"));
    if(g.reveal.question)p.append(node("p","Most players got “"+g.reveal.common+"”"),node("p",g.reveal.name+" got “"+g.reveal.question+"”"));
    p.append(node("p",g.reveal.right+" guessed correctly · "+g.reveal.fooled+" fooled"));
    if(hostView)p.append(button("Continue",advance,"primary"));
  }else{
    const person=g.offline?g.roster.find(x=>!g.done.includes(x.id)):g.roster.find(x=>x.id===room.me.id);
    const turn=[g.round,g.phase,g.index,person?.id].join("/");
    if(turn!==lastPhase){draft="";openTurn="";lastPhase=turn}
    p.append(node("small",g.mode+" · "+g.pack));
    const write=g.phase==="write",odd=g.mode==="Odd One Out";
    if(g.offline&&person&&openTurn!==turn){
      p.append(node("h2","Pass to "+person.name),node("p","Keep the screen to yourself for your turn."),button("I’m ready",()=>{openTurn=turn;render(g)},"primary"));
    }else{
      if(write){
        p.append(node("h2",odd?"Your question":"Story time"));
        if(!odd||person&&!g.done.includes(person.id))p.append(node("p",odd?g.questions[person.id]:g.prompt,"quote"));
      }else{
        p.append(node("h2",odd?"Who got the odd question?":"Who did it?"));
        if(odd){for(const entry of g.answers)p.append(node("p",g.roster.find(x=>x.id===entry.id).name+" · "+entry.text,"quote"))}
        else p.append(node("p",g.card,"quote"));
      }
      if(person&&!g.done.includes(person.id)){
        function send(action,value){room.act(action,{value,round:g.round,index:g.index},person.id)}
        if(write){const box=node("textarea");box.maxLength=200;box.value=draft;box.placeholder=odd?"A short answer":"A true story in 200 characters";p.append(field(odd?"Your answer":"Your anonymous story",box),button("Submit privately",()=>{if(box.value.trim())send("write",box.value);else box.focus()},"primary"))}
        else{p.append(node("small","Choose one player. Correct guesses earn a point."));for(const target of g.roster.filter(x=>x.id!==person.id))p.append(button(target.name,()=>send("vote",target.id)))}
      }else p.append(node("p",person?"You’re in. Waiting for the others.":"Watching this round."));
    }
    p.append(node("small",g.done.length+" / "+g.roster.length+(write?" entries":" votes")));
    if(hostView&&!write){p.append(button("Skip without scoring",advance));if(!g.offline&&g.done.length)p.append(button("Reveal with current votes",()=>{reveal();room.update()}))}
    if(hostView&&write&&!g.offline&&g.roster.some(x=>!room.active().some(y=>y.id===x.id)))p.append(button("Return to lobby",()=>{secrets={};g.questions={};g.done=[];g.phase="lobby";room.update()}));
  }
  p.append(button(hostView?"End room":"Leave room",exit));
  const replacement=screen.querySelector("textarea");
  if(editing && replacement && previousTurn===lastPhase){
    replacement.focus({preventScroll:true});replacement.setSelectionRange(...caret);
  }
}
lobbyScreen();
