/* Hyper room engine: room-code multiplayer for party games.
   The host phone owns the game state and rebroadcasts it. Friends join with a 4-letter code.
   Also supports: local (no-phone) players, one-phone offline mode, TV/spectator, kick, rejoin, 12-player cap.
   Test mode: add ?net=local to the URL to use BroadcastChannel (same-origin tabs, no internet).

   Usage (host):   const R=Room.host({game,name,newState(code),newPlayer(p,G),onAct(id,a,d),onChange(G),onPresence(G),onRemove(p,G),saved,offline})
   Usage (player): const R=Room.join({game,code,name,onState(G),onFail(msg),onKick(),onClosed()})
   Usage (TV):     const R=Room.tv({game,code,onState(G),onFail(msg),onClosed()})
   Host API: R.G R.me R.update() R.act(a,d,asId) R.addLocal(name) R.remove(id) R.kick(id) R.close() R.find(id) R.active()
             R.transfer(id) hands host to a connected player (o.onDemote(newId) fires on the old host
             once the new host confirms; o.onTransferFail() if it doesn't within 8s, old host stays).
   Player API: R.G R.me R.act(a,d) R.leave()  (o.onHandoff(G) fires when this player is made host) */
(function(){
"use strict";
var SB_URL="https://zveibnwvhsuuaoilbtss.supabase.co",
    SB_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2ZWlibnd2aHN1dWFvaWxidHNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMzE1MDksImV4cCI6MjExMjcwNzUwOX0.1CIjU-8gAFBPuA3cTzrTg98Z9I3c8tRmUs195Dv2FoI"; /* anon key: public by design */
var MAX=12, qs=new URLSearchParams(location.search);
function rid(){return Math.random().toString(36).slice(2,10);}
function genCode(){var s="";for(var i=0;i<4;i++)s+="ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.random()*24|0];return s;}
var ls={get:function(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},
        set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}},
        del:function(k){try{localStorage.removeItem(k);}catch(e){}}};
function loadJS(u){return new Promise(function(res,rej){var s=document.createElement("script");s.src=u;s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
function inviteUrl(code){return location.origin+location.pathname+"?room="+code+(qs.get("net")==="local"?"&net=local":"");}
function qr(el,url){loadJS("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js").then(function(){var q=qrcode(0,"M");q.addData(url);q.make();el.innerHTML=q.createSvgTag(5);}).catch(function(){});}

/* transport: returns {send,close} right away; it works once ready() fires */
function open(game,code,onmsg,ready,fail){
  var inner=null,T={send:function(m){inner&&inner.send(m);},close:function(){try{inner&&inner.close();}catch(e){} inner=null;}};
  var name=game+"-"+code;
  if(qs.get("net")==="local"){var bc=new BroadcastChannel(name);bc.onmessage=function(e){onmsg(e.data);};inner={send:function(m){bc.postMessage(m);},close:function(){bc.close();}};setTimeout(ready,30);return T;}
  (window.supabase?Promise.resolve():loadJS("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js")).then(function(){
    var cl=window.supabase.createClient(SB_URL,SB_KEY,{realtime:{params:{eventsPerSecond:20}}}),ch=cl.channel(name,{config:{broadcast:{self:false}}});
    ch.on("broadcast",{event:"m"},function(p){onmsg(p.payload);});
    ch.subscribe(function(st){
      if(st==="SUBSCRIBED"){inner={send:function(m){ch.send({type:"broadcast",event:"m",payload:m});},close:function(){try{cl.removeChannel(ch);}catch(e){}}};ready();}
      else if(st==="CHANNEL_ERROR"||st==="TIMED_OUT"){fail&&fail();}
    });
  }).catch(function(){fail&&fail();});
  return T;
}
var NOOP={send:function(){},close:function(){}};

/* ---------------- HOST ---------------- */
function host(o){
  var key=o.game+"_",saved=o.saved||null,old=ls.get(key+"me"),R={role:"host",game:o.game,offline:!!o.offline,T:NOOP},hostIv=null,pending=null,pendingT=null;
  R.find=function(id){return R.G.players.find(function(p){return p.id===id;});};
  R.active=function(){return R.G.players.filter(function(p){return p.on;});};
  function mk(p){p.score=p.score||0;if(o.newPlayer)o.newPlayer(p,R.G);return p;}
  if(saved){
    R.G=saved.G;R.me={id:saved.id,name:o.name,code:R.G.code,host:true};R.G.hostId=R.me.id;
    /* keepPresence = live host handoff: everyone stays "on", only the crown moves */
    R.G.players.forEach(function(p){p.host=p.id===R.me.id;
      if(p.id===R.me.id){p.on=true;p.seen=Date.now();}
      else if(!o.keepPresence&&!p.local){p.seen=0;p.on=false;}});
    if(o.onResume)o.onResume(R.G);
  }else{
    var code=genCode(),id=old&&old.id||rid();
    R.me={id:id,name:o.name,code:code,host:true};R.G=o.newState(code);R.G.offline=R.offline;R.G.hostId=id;
    R.G.players.push(mk({id:id,name:o.name,seen:Date.now(),on:true,host:true}));
  }
  ls.set(key+"me",R.me);
  R.update=function(){R.G.rev++;if(o.persistState!==false)ls.set(key+"host",{t:Date.now(),id:R.me.id,G:R.G});R.T.send({t:"st",G:R.G});o.onChange&&o.onChange(R.G);};
  R.addLocal=function(name){
    name=String(name||"").trim().slice(0,12);if(!name||R.G.players.length>=MAX)return null;
    var p=mk({id:rid(),name:name,seen:Date.now(),on:true,local:true});R.G.players.push(p);R.update();return p;};
  R.remove=function(id){
    var i=R.G.players.findIndex(function(p){return p.id===id;});if(i<0||id===R.me.id)return;
    var p=R.G.players.splice(i,1)[0];o.onRemove&&o.onRemove(p,R.G);R.update();};
  R.kick=function(id){R.T.send({t:"kick",id:id});R.remove(id);};
  R.act=function(a,d,as){o.onAct&&o.onAct(as||R.me.id,a,d,true);};
  R.close=function(){R.T.send({t:"closed"});clearInterval(hostIv);clearTimeout(pendingT);R.T.close();ls.del(key+"host");ls.del(key+"me");};
  /* Host transfer: crown moves in state, handoff (with full state) goes to the
     new host, and this phone STAYS host until the new host confirms (hostack,
     or its first state broadcast carrying the new hostId). No confirm in 8s =
     crown reverts here and nothing is lost. */
  R.transfer=function(id){
    var p=R.find(id);
    if(R.offline||pending||!p||id===R.me.id||p.local||!p.on)return false;
    pending=id;
    R.G.players.forEach(function(x){x.host=x.id===id;});R.G.hostId=id;
    R.update();R.T.send({t:"handoff",id:id,G:R.G});
    clearTimeout(pendingT);pendingT=setTimeout(function(){
      if(!pending)return;pending=null;
      R.G.players.forEach(function(x){x.host=x.id===R.me.id;});R.G.hostId=R.me.id;
      R.update();if(o.onTransferFail)o.onTransferFail();
    },8000);
    return true;};
  /* Step down without closing the room: stop hosting, drop the saved-host
     record (so Resume can't resurrect this phone as host), keep identity so
     the caller can rejoin as a regular player with the same id. */
  R.demote=function(){
    clearInterval(hostIv);clearTimeout(pendingT);pending=null;
    R.T.close();ls.del(key+"host");
    ls.set(key+"me",{id:R.me.id,name:R.me.name,code:R.G.code});};
  function presence(){o.onPresence&&o.onPresence(R.G);}
  function onmsg(m){
    if(!m)return;
    if(pending&&((m.t==="hostack"&&m.id===pending)||(m.t==="st"&&m.G&&m.G.hostId===pending))){
      var nid=pending;pending=null;clearTimeout(pendingT);
      if(o.onDemote)o.onDemote(nid);return;}
    if(m.t==="hello"){R.T.send({t:"st",G:R.G});return;}
    if(m.t==="join"){
      var p=R.find(m.id);
      if(!p){if(R.G.players.length>=MAX){R.T.send({t:"full",id:m.id});return;}p=mk({id:m.id,name:String(m.name||"Player").slice(0,12),seen:Date.now(),on:true});R.G.players.push(p);}
      else p.name=String(m.name||p.name).slice(0,12);
      p.seen=Date.now();p.on=true;R.update();return;}
    var q=R.find(m.id);if(!q)return;
    if(m.t==="ping"){q.seen=Date.now();if(!q.on){q.on=true;presence();R.update();}else if(m.v!==R.G.rev)R.T.send({t:"st",G:R.G});}
    else if(m.t==="act"){q.seen=Date.now();if(!q.on){q.on=true;presence();}o.onAct&&o.onAct(m.id,m.a,m.d,false);}
    else if(m.t==="leave")R.remove(m.id);
  }
  function tick(){
    var now=Date.now(),ch=false;R.find(R.me.id).seen=now;
    R.G.players.forEach(function(p){var on=p.local||p.id===R.me.id||now-p.seen<18000;if(on!==p.on){p.on=on;ch=true;}});
    if(ch){presence();R.update();}
  }
  if(!R.offline){R.T=open(o.game,R.G.code,onmsg,function(){R.update();},function(){o.onFail&&o.onFail("No connection. Check the internet.");});}
  hostIv=setInterval(tick,4000);
  setTimeout(R.update,0); /* after the caller has stored R */
  return R;
}

/* ---------------- PLAYER ---------------- */
function join(o){
  var key=o.game+"_",old=ls.get(key+"me"),id=o.id||(old&&old.code===o.code&&old.id&&!old.host?old.id:rid()),R={role:"player",game:o.game,G:null,me:{id:id,name:o.name,code:o.code}},pIv=null,helloT=null;
  ls.set(key+"me",R.me);
  function onmsg(m){
    if(!m)return;
    if(m.t==="st"){
      if(m.G.code!==R.me.code)return;R.G=m.G;
      if(!R.G.players.some(function(p){return p.id===id;})){R.T.send({t:"join",id:id,name:o.name});return;}
      o.onState&&o.onState(R.G);
    }else if(m.t==="handoff"&&m.id===id&&m.G&&m.G.code===R.me.code&&m.G.hostId===id){
      if(o.onHandoff)o.onHandoff(m.G);
    }else if(m.t==="kick"&&m.id===id){R.close();o.onKick&&o.onKick();}
    else if(m.t==="full"&&m.id===id){o.onFail&&o.onFail("Room is full (12 players).");}
    else if(m.t==="closed"){R.close();o.onClosed&&o.onClosed();}
  }
  R.T=open(o.game,o.code,onmsg,function(){
    R.T.send({t:"join",id:id,name:o.name});
    clearTimeout(helloT);helloT=setTimeout(function(){if(!R.G)o.onFail&&o.onFail("Can't find room "+o.code+". Check the code.");},5000);
  },function(){o.onFail&&o.onFail("No connection. Try again.");});
  pIv=setInterval(function(){if(!R.G)R.T.send({t:"join",id:id,name:o.name});else R.T.send({t:"ping",id:id,v:R.G.rev});},5000);
  R.act=function(a,d){R.T.send({t:"act",id:id,a:a,d:d});};
  R.close=function(){clearInterval(pIv);clearTimeout(helloT);R.T.close();ls.del(key+"me");};
  R.leave=function(){R.T.send({t:"leave",id:id});R.close();};
  return R;
}

/* ---------------- TV / spectator ---------------- */
function tv(o){
  var R={role:"tv",game:o.game,G:null,me:{id:"tv",code:o.code}},iv=null,t=null;
  R.T=open(o.game,o.code,function(m){
    if(!m)return;
    if(m.t==="st"&&m.G.code===o.code){R.G=m.G;o.onState&&o.onState(R.G);}
    else if(m.t==="closed"){R.close();o.onClosed&&o.onClosed();}
  },function(){R.T.send({t:"hello"});},function(){o.onFail&&o.onFail("No connection.");});
  iv=setInterval(function(){R.T.send({t:"hello"});},6000);
  t=setTimeout(function(){if(!R.G)o.onFail&&o.onFail("Can't find room "+o.code+".");},5000);
  R.close=function(){clearInterval(iv);clearTimeout(t);R.T.close();};
  return R;
}

window.Room={host:host,join:join,tv:tv,rid:rid,genCode:genCode,ls:ls,qr:qr,inviteUrl:inviteUrl,loadJS:loadJS,MAX:MAX};
})();
