'use strict';
/* AIRGRUNT · AGnet.js — multiplayer: host autorevole nel browser via PeerJS, un canale affidabile con messaggi {t:tipo,...}.
   REGOLA: la grafica è SEMPRE locale. In rete passano solo i dati che servono a tenere tutti sincronizzati:
   - la mappa NON viaggia: ogni client la rigenera dal seed (e dai parametri della partita);
   - snapshot a 15/s: giocatori (pochi numeri) + solo le unità nemiche CAMBIATE dall'ultimo invio (delta), più uno snapshot completo ogni 1,5 s e per chi entra;
   - riga di un giocatore: [0 id, 1 x, 2 y, 3 vx, 4 vy, 5 scafo, 6 testa, 7 Air, 8 mira, 9 arma, 10 vita, 11 colore, 12 nome, 13 ricariche decise dall'host (ABIL_HOST: scudi, rianimazione),
  14 rialzata in corso, 15 kill, 16 modello del mech, 17 stealth, 18 veicolo guidato, 19 sua vita, 20 passeggero sì/no];
   - unità: flag con bit 131072 + immagine<<18 (mezzo del traffico attivato a terra, u.vc) e 8388608 + tipo<<24 (macchina volante attivata, u.vs);
   - colpi: una sola riga [arma, x, y, angolo, durata, tiratore, ...] per proiettile; ogni client lo anima da sé (proiettili, fiamme, esplosioni, particelle e suoni sono locali);
   - ostacoli: solo [id, vita] di quelli colpiti; missione e punteggi: pochi numeri nello snapshot.
   Chi entra a partita in corso riceve seed + parametri + ostacoli danneggiati + uno snapshot completo, e da lì è sincronizzato. */
const Handlers={};
NET.sq=[];NET.cq=[];NET.rm=[];NET.cv=[];NET.a1=0;NET.a2=0;NET.a3=0;NET.fk=0;
const NET_HOST_TIMEOUT=20000;   // 20 s senza segnali dall'host → il client torna al menu principale (con il battito in background un host attivo non resta mai muto così a lungo)
const NET_PEER_TIMEOUT=20000;   // 20 s senza messaggi da un client (nemmeno il battito) → l'host lo considera uscito

// Disconnessione pulita: distrugge il Peer, pulisce gli altri player, torna in lobby con un avviso.
// Sicura da chiamare più volte: non fa nulla se non siamo client connessi.
function hostLost(msg){
 if(!NET.on||NET.host)return;
 NET.on=false;NET.host=false;NET.lastHost=0;G.started=false;G.baking=0;
 try{if(NET.peer)NET.peer.destroy()}catch(_){}
 svStop();NET.peer=null;NET.hostConn=null;
 for(const k in others)delete others[k];
 if(typeof showLobby==='function')showLobby(msg||'Connessione con l’host persa');
}
const send=(c,m)=>{try{if(c&&c.open)c.send(m)}catch(e){}};
const bcast=(m,ex)=>{for(const id in NET.conns){const c=NET.conns[id];if(c!==ex)send(c,m)}};
const onMsg=(m,c)=>{if(!m||!Handlers[m.t])return;
 if(NET.host&&c&&c.pid!=null&&others[c.pid])others[c.pid].lastMsg=performance.now();   // qualunque messaggio di un client conta come segno di vita
 if(!NET.host)NET.lastHost=performance.now();   // heartbeat: qualunque messaggio dall'host rinnova il timer
 try{Handlers[m.t](m,c)}catch(e){console.error('Rete: errore in',m.t,e);
  if(m.t=='hello')send(c,{t:'err',e:'errore dell’host'});else if(m.t=='welcome'){NET.on=false;G.started=false;showLobby('Errore: '+e.message)}}
 if(!NET.host&&NET.on&&m.t!='ld')NET.lastHost=performance.now()};   // dopo handler lunghi (welcome/init = generazione mappa) il timer riparte da qui; 'ld' imposta una tolleranza sua
const q1=v=>Math.round(v*10)/10,q2=v=>Math.round(v*100)/100;
const bPack=b=>{const a=[b.w,Math.round(b.x),Math.round(b.y),Math.round(Math.atan2(b.vy,b.vx)*1000)/1000,Math.round(b.life*1000)/1000,b.o,b.fly,b.tz,b.sm,b.pierce||0,b.dmg,b.ex,b.fuse||0];if(b.tg>=0)a.push(b.tg);return a};   // [13] = bersaglio del missile guidato (solo se c'è)
function newPlayer(id,ci,name){const[x,y]=spawnAt(id);
 return{id,pl:1,ci,mi:0,name:String(name||'Pilota').slice(0,12),x,y,tx:x,ty:y,vx:0,vy:0,h:0,mh:0,fa:0,air:false,z:0,w:0,hp:100,hpMax:100,fl:0,drG:0,drA:0,rgA:false,rgG:1,kills:0,vid:-1,vk:-1}}   // vid = veicolo guidato (-1 = a piedi), vk = suo tipo (VEH_T)
const applyObs=(id,hp)=>{const o=M&&M.obs[id];if(!o||o.dead)return;o.hp=hp;if(hp<=0){o.dead=1;wreckFx(o)}};

// ===== host: snapshot =====
function sendSnap(){
 // Pulisce i player "zombie": la cui connessione PeerJS è chiusa (!c.open)
 // o che non inviano 'st' da più di 8 secondi (rete caduta senza close: succede spesso).
 // Senza questa pulizia un client disconnesso resterebbe in others per decine di secondi,
 // verrebbe incluso in ogni snapshot, contato da plist() e bloccherebbe extractTick.
 const now=performance.now();
 for(const id in others){
  const q=others[id],c=NET.conns[id];
  const stale=!G.baking&&!q.ldg&&q.lastMsg&&now-q.lastMsg>NET_PEER_TIMEOUT;   // zombie solo se host e client sono entrambi "pronti" (q.ldg = client in caricamento)
  if(!c||!c.open||stale){
   delete others[id];delete NET.conns[id];
   try{if(c)c.close()}catch(_){}
  }
 }
 const full=NET.fk<=0;if(full)NET.fk=1.5;
 const msg={t:'snap',n:++NET.n,f:full?1:0,lg:G.baking?1:0,p:[P,...Object.values(others)].map(q=>[q.id,Math.round(q.x),Math.round(q.y),Math.round(q.vx),Math.round(q.vy),q2(q.h),q2(q.mh),q.air?1:0,q2(q.fa),q.w,Math.ceil(q.hp),q.ci,q.name,abPack(q),q.rv?Math.round(q.rv*100)/100:0,q.kills|0,q.mi|0,q.stl|0,
   q.vid>=0?q.vid:-1,q.vid>=0&&VHC.list[q.vid]?Math.ceil(VHC.list[q.vid].hp):0,q.vid>=0&&q.pas?1:0,q.mnt|0,q.tm|0,q.out|0]),ac:G.aiCi,al:G.alCi,ct:q2(CIV.t),e:[],x:NET.rm,ms:G.mode==1?0:msPack()};
 NET.rm=[];
 for(const u of units){const f=(u.shs&&u.shs.some(v=>v<=0)?1:0)|(u.dis>0?2:0)|(u.k>=UK_HUM&&u.st==2?4:0)|(u.sec?8:0)|(u.plWingman&&u.ci!=null?(16|(u.ci<<5)):0)|(u.nav?512:0)|(u.plWingman&&u.z?1024:0)|(u.mi!=null?(2048|((u.mi&7)<<12)|(u.mi&8?65536:0)|(u.ace==2?32768:0)):0)|(u.vc!=null?(131072|((u.vc&31)<<18)):0)|(u.vs!=null?(8388608|((u.vs&7)<<24)):0),x=Math.round(u.x),y=Math.round(u.y),h=q2(u.h),hp=Math.ceil(u.hp);
  const thr=hasTur(u.k)?q2(u.thr!=null?u.thr:u.h):null;
  const isBlimp=has3(u.k);   // dirigibile e nave da guerra: 3 torrette
  const thr2=isBlimp?q2(u.thr2!=null?u.thr2:u.h):null, thr3=isBlimp?q2(u.thr3!=null?u.thr3:u.h):null;
  if(full){
   const row=[u.id,u.k,x,y,h,hp,u.mhp,u.ar||0,f,u.name||0,thr!=null?thr:h];
   if(isBlimp){row.push(thr2,thr3);u.sthr=q2(u.thr);u.sthr2=thr2;u.sthr3=thr3}
   else if(hasTur(u.k))u.sthr=thr;
   msg.e.push(row)}
  else if(u.sx!==x||u.sy!==y||u.sH!==h||u.shp!==hp||u.sf!==f
   ||(isBlimp&&(u.sthr2!==thr2||u.sthr3!==thr3||u.sthr!==q2(u.thr)))
   ||(!isBlimp&&hasTur(u.k)&&u.sthr!==thr)){
   const d=[u.id,x,y,h,hp,f];
   if(isBlimp){d.push(thr,thr2,thr3);u.sthr=q2(u.thr);u.sthr2=thr2;u.sthr3=thr3}
   else if(hasTur(u.k)){d.push(thr);u.sthr=thr}
   msg.e.push(d)}
  u.sx=x;u.sy=y;u.sH=h;u.shp=hp;u.sf=f}   // sH = direzione inviata (NON u.sh: è il flag "scudo attivo" usato da unitBody)
 if(G.mode==1)msg.dm=dmPack();
 if(G.vs){msg.vs=VS.l;msg.vw=Math.round(VS.wt)}   // versus: rinascite rimaste delle due squadre · secondi alla prossima ondata di bot
 if(full)msg.vh=vehPack();   // veicoli: posizione dei mezzi parcheggiati, vita, chi li guida (pochi numeri, solo negli snapshot completi)
 bcast(msg);return msg}
function netTick(dt){
 if(!NET.on)return;
 const tn=performance.now();
 if(NET.tk&&tn-NET.tk>2000){   // questo dispositivo era fermo (background, blocco lungo): il silenzio altrui non conta
  if(NET.host){for(const id in others)others[id].lastMsg=tn}
  else if(NET.lastHost)NET.lastHost=tn}
 NET.tk=tn;
 NET.fk-=dt;
 if(NET.host){NET.a1+=dt;if(NET.a1>=1/15){NET.a1=0;sendSnap()}
  if(NET.sq.length){bcast({t:'b',l:NET.sq.map(bPack)});NET.sq.length=0}
  if(NET.cv.length){bcast({t:'cv',l:NET.cv});NET.cv=[]}      // civili uccisi: [id, x, y]
  if(NET.pz&&NET.pz.length){bcast({t:'pz',l:NET.pz});NET.pz=[]}   // panico della folla: [x, y, raggio, istante, armati] (dopo i civili uccisi: stesso ordine dell'host)
  NET.a3+=dt;if(dirtyObs.size&&NET.a3>=.1){NET.a3=0;bcast({t:'o',l:[...dirtyObs].map(i=>[i,Math.max(0,Math.ceil(M.obs[i].hp))])});dirtyObs.clear()}}
 else{
  // Rilevamento caduta host: nessun messaggio ricevuto per NET_HOST_TIMEOUT ms → back al menu con avviso.
  // (copre anche i casi in cui il browser dell'host viene killato e PeerJS non emette 'close')
  if(G.baking||NET.hl)NET.lastHost=tn;   // uno dei due sta caricando: si aspetta senza limiti
  else if(NET.lastHost&&tn-NET.lastHost>NET_HOST_TIMEOUT){hostLost();return}
  NET.a2+=dt;if(NET.a2>=.05){NET.a2=0;send(NET.hostConn,{t:'st',x:P.x,y:P.y,vx:P.vx,vy:P.vy,h:P.h,mh:P.mh,air:P.air?1:0,fa:P.fa,w:P.w,mn:P.mnt|0})}
  if(NET.cq.length){send(NET.hostConn,{t:'fire',l:NET.cq.map(bPack)});NET.cq.length=0}}}

// ===== connessione =====
// Prima scelta: il server di gioco sul PC dell'host (agserver.js, WebSocket sulla stessa origine della pagina): niente server esterni.
// Ripiego: PeerJS (server di collegamento, STUN, TURN) come prima. L'host tiene aperte entrambe le strade: chi ha aperto il gioco dal PC dell'host
// entra dal server locale, gli altri con il codice tramite PeerJS. Il resto della rete non vede differenze (stessa interfaccia: send, on data/open/close/error).
const SV_PATH='/agws',SV_WAIT=3000;   // percorso del WebSocket di agserver.js · attesa massima prima di passare a PeerJS
const svURL=q=>(location.protocol==='https:'?'wss://':'ws://')+location.host+SV_PATH+'?'+q;
const svOk=()=>/^https?:$/.test(location.protocol)&&typeof WebSocket!=='undefined';
let svLm=null,svLs='';const svJ=m=>{if(m!==svLm){svLm=m;svLs=JSON.stringify(m);queueMicrotask(()=>{svLm=null})}return svLs};   // lo stesso messaggio a più client: trasformato in testo una volta sola
function svConn(sendFn){const h={},c={open:true,via:'ws',on(e,f){(h[e]=h[e]||[]).push(f);return c},_emit(e,a){for(const f of h[e]||[])try{f(a)}catch(err){console.error(err)}},send:sendFn};return c}
function svStop(){const w=NET.sv;NET.sv=null;if(w){w.onclose=w.onmessage=w.onerror=null;try{w.close()}catch(_){}}}
// host: si registra sul server locale · ok() se c'è, ko() se non risponde entro SV_WAIT (pagina non servita da agserver.js, server spento…)
function svHost(code,ok,ko){if(!svOk()){ko();return}let ws,done=false;const C={};
 const end=r=>{if(done)return;done=true;clearTimeout(tm);r()},tm=setTimeout(()=>{end(ko);svStop()},SV_WAIT);
 try{ws=new WebSocket(svURL('role=host&code='+code))}catch(_){end(ko);return}NET.sv=ws;
 ws.onmessage=e=>{const s=e.data,i=s.indexOf('\n');if(i<0)return;const id=s.slice(0,i),p=s.slice(i+1);
  if(p==='"_ok"'){end(ok);return}
  if(p==='"_o"'){const c=C[id]=svConn(m=>{if(ws.readyState===1)ws.send(id+'\n'+svJ(m))});hostConn(c);return}
  const c=C[id];if(!c)return;
  if(p==='"_c"'){c.open=false;delete C[id];c._emit('close');return}
  let m;try{m=JSON.parse(p)}catch(_){return}c._emit('data',m)};
 ws.onclose=()=>{for(const id in C){C[id].open=false;C[id]._emit('close')}if(NET.sv===ws)NET.sv=null;end(ko)};
 ws.onerror=()=>{}}
// client: si collega all'host attraverso il server locale · ok(c) con la connessione pronta, ko() se non c'è (nessun host, codice diverso, nessun server)
function svJoin(code,ok,ko){if(!svOk()){ko();return}let ws,done=false,c=null;
 const end=r=>{if(done)return;done=true;clearTimeout(tm);r()},tm=setTimeout(()=>{end(ko);svStop()},SV_WAIT);
 try{ws=new WebSocket(svURL('role=join&code='+code))}catch(_){end(ko);return}NET.sv=ws;
 ws.onmessage=e=>{if(!c){if(e.data==='"_ok"'){c=svConn(m=>{if(ws.readyState===1)ws.send(JSON.stringify(m))});end(()=>ok(c))}return}
  let m;try{m=JSON.parse(e.data)}catch(_){return}c._emit('data',m)};
 ws.onclose=()=>{if(NET.sv===ws)NET.sv=null;if(c){c.open=false;c._emit('close')}end(ko)};
 ws.onerror=()=>{}}
// connessione di un client verso l'host (server locale o PeerJS): stessi gestori
function hostConn(c){c.on('data',m=>onMsg(m,c));c.on('close',()=>{if(c.pid!=null&&NET.conns[c.pid]===c){delete others[c.pid];delete NET.conns[c.pid]}})}
function hostGame(cb,noSv){
 const code=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
 // Distruggi l'eventuale Peer precedente per liberare le connessioni WebRTC residue
 if(NET.peer){try{NET.peer.destroy()}catch(_){}NET.peer=null}
 if(!noSv)svStop();NET.pj=0;
 let fired=false;const ready=()=>{if(fired)return;fired=true;NET.on=true;NET.host=true;NET.id=0;NET.code=code;cb(null)};
 const peerStart=()=>{if(typeof Peer==='undefined'){if(!fired)cb('peerjs.min.js non trovato');return}
  const pe=new Peer(PEER_PREFIX+code,PEER_OPTS);NET.peer=pe;
  pe.on('disconnected',()=>peerRelink(pe));   // perso solo il server di collegamento (le partite in corso restano su): ci si ricollega, così altri possono ancora entrare
  let opened=false;
  pe.on('open',()=>{if(opened)return;opened=true;NET.pj=1;ready()});   // 'open' torna anche dopo un riaggancio al server: la partita è già avviata
  pe.on('error',e=>{if(opened||fired){console.warn('PeerJS (host):',e.type);return}if(e.type=='unavailable-id')hostGame(cb,1);else cb(e.type)});   // a partita avviata (o già aperta sul server locale) un errore di PeerJS non chiude niente
  pe.on('connection',hostConn)};
 if(noSv){peerStart();return}
 svHost(code,()=>{ready();peerStart();svInfo(()=>{const l=svLink();if(l)say('Link per gli amici: '+l+'  (tocca il codice in alto a destra per copiarlo)')})},peerStart)}   // server locale pronto: si parte subito, PeerJS si aggiunge per chi entra da fuori
function joinGame(code,cb,st){   // st(testo): aggiorna lo stato mostrato nella lobby · prima il server dell'host (se la pagina viene da lì), poi PeerJS
 st=st||(()=>{});if(NET.peer){try{NET.peer.destroy()}catch(_){}NET.peer=null}svStop();
 if(!svOk()){peerJoin(code,cb,st);return}
 st('Cerco il server dell’host…');
 svJoin(code.toUpperCase(),c=>{let dead=false,ok=false,tm=0;
  const fail=e=>{if(dead||ok)return;dead=true;clearTimeout(tm);NET.on=false;svStop();cb(e)};
  NET.hostConn=c;
  c.on('data',m=>{if(m&&m.t=='welcome')ok=true;if(m&&m.t=='err')dead=true;if(m&&(m.t=='welcome'||m.t=='err'))clearTimeout(tm);onMsg(m,c)});
  c.on('close',()=>{if(ok){hostLost()}else fail('connessione chiusa dall’host')});
  NET.on=true;NET.host=false;NET.code=code.toUpperCase();NET.lastHost=performance.now();send(c,helloMsg());st('Connesso al server dell’host, aspetto l’host…');
  tm=setTimeout(()=>fail('l’host non risponde'),15000);cb(null)},
  ()=>peerJoin(code,cb,st))}
// upgrade dichiarati da un client ('hello' e 'ldt'): i tetti vengono dai valori in UPGRADES × NET_COPIE (AGconf.js), quindi seguono da soli eventuali ritocchi
function netUp(q,m){const U=id=>UPGRADES.find(u=>u.id===id),K=NET_COPIE,rg=m.rg||[];
 q.rgG=clamp(+rg[1]||1,1,1+(U('ubercore').rgG-1)*K);q.mlm=clamp(+m.ml||1,1,1+(U('plasma').mel-1)*K);
 q.dmx=clamp(+m.dm||0,0,U('pierce').dmx*K);q.prc=clamp(+m.prc||0,0,U('pierce').prc*K);q.radar=clamp(+m.rad||0,0,U('radar').rad*K)}
const helloMsg=()=>({t:'hello',v:PROTO,ci:P.ci,mi:myMi,name:P.name,dr:[P.drG,P.drA],rg:[P.rgA?1:0,P.rgG],dm:P.dmx,ml:P.mlm,prc:P.prc,rad:P.radar,ab:abCounts(P),ag:P.gag|0,tm:P.tm?1:0});
function peerJoin(code,cb,st){let dead=false,ok=false,tm=0;
 const fail=e=>{if(dead||ok)return;dead=true;clearTimeout(tm);NET.on=false;try{pe.destroy()}catch(_){}cb(e)};
 const wait=(ms,e)=>{clearTimeout(tm);tm=setTimeout(()=>fail(e),ms)};
 // Distruggi l'eventuale Peer precedente (da un tentativo fallito o da una connessione caduta):
 // altrimenti la vecchia connessione WebRTC resta "appesa" e l'host non riceve mai il close.
 if(NET.peer){try{NET.peer.destroy()}catch(_){}NET.peer=null}
 const pe=new Peer(PEER_OPTS);NET.peer=pe;
 pe.on('disconnected',()=>peerRelink(pe));
 st('Contatto il server…');wait(12000,'server di collegamento non raggiungibile');
 let opened=false;
 pe.on('open',()=>{if(opened)return;opened=true;   // 'open' torna anche dopo un riaggancio al server: una sola connessione all'host
  st('Cerco la partita…');wait(25000,'impossibile collegarsi all’host (rete o firewall)');
  const c=pe.connect(PEER_PREFIX+code.toUpperCase(),{reliable:true});NET.hostConn=c;
  c.on('open',()=>{NET.on=true;NET.host=false;NET.code=code.toUpperCase();NET.lastHost=performance.now();send(c,helloMsg());st('Connesso, aspetto l’host…');wait(15000,'l’host non risponde');cb(null)});
  c.on('data',m=>{if(m&&m.t=='welcome')ok=true;if(m&&m.t=='err')dead=true;if(m&&(m.t=='welcome'||m.t=='err'))clearTimeout(tm);onMsg(m,c)});
  c.on('close',()=>{if(ok){hostLost()}else fail('connessione chiusa dall’host')});
  c.on('error',()=>fail('connessione'))});
 pe.on('error',e=>fail(e.type))}

// ===== gestori lato host =====
Handlers.hello=(m,c)=>{if(m.v!==PROTO){send(c,{t:'err',e:'versione diversa'});return}
  // Prevenzione: se una vecchia connessione dello stesso client non è stata chiusa, rimuovila
  // prima di creare il nuovo player, così non restano duplicati in others.
  for(const id in others){const cc=NET.conns[id];if(!cc||!cc.open){delete others[id];delete NET.conns[id]}}
  const id=NET.nextId++,ci=COLS[m.ci]?m.ci:0;c.pid=id;NET.conns[id]=c;const q=others[id]=newPlayer(id,ci,m.name);
  q.mi=clamp(+m.mi||0,0,GRUNT_MODELS.length-1);
  q.lastMsg=performance.now();
  q.ldg=1;   // in caricamento finché non manda 'rdy'
  const dr=m.dr||[],rg=m.rg||[];q.drG=Math.max(0,+dr[0]||0);q.drA=Math.max(0,+dr[1]||0);q.rgA=!!rg[0];netUp(q,m);
 abSetCounts(q,m.ab);   // copie delle abilità (tabella ABIL): l'host le usa per scudi, rianimazione e per controllare torrette e wingman
 q.stl=0;q.stlT=0;q.gag=m.ag?1:0;q.tm=m.tm?1:0;q.out=0;q.inv=0;   // tm: squadra nel versus (0 attacco, 1 difesa)   // stealth: effetto spento · gag: Agilità Grunt (stealth in acqua calcolato dall'host)
  if(G.mode==1)dmEnsure('p'+id,q.name);
  q.ci0=ci;   // colore scelto nella lobby (nel versus il giocatore prende quello della squadra)
  if(G.vs)vsColors();   // versus: i colori delle squadre si rifanno con il nuovo arrivato
  else if(G.mode!=1 && !CAMP.on && ci===G.aiCi)G.aiCi=pickAiCi();   // chi entra ha il colore dell'AI nemica: l'AI ne prende un altro (in campagna il colore resta quello della campagna)
  send(c,{t:'welcome',vn:G.vs?[0,1].map(t=>[P,...Object.values(others)].filter(x=>x&&x!==q&&pSide(x)===t).length):0,id,ci,seed:G.seed,mis:G.sel,diff:G.diff,mode:G.mode,vs:G.vs|0,duel:G.duel,prof:G.profile,th:G.th,ac:G.aiCi,al:G.alCi,wx:WX.rain?1:WX.snow?2:WX.sand?3:WX.day?4:0,o:M.obs.filter(o=>o.hp<o.m&&!o.ind).map(o=>[o.id,Math.max(0,o.hp)]),vh:vehPack(),over:G.over,om:G.overMsg,cv:civDeadPack(),pz:civPzPack(),sk:skyDeadPack(),bl:blmDeadPack(),bw:blmWkPack(),bx:BOX.l,sc:scPack(),camp:campPack(),mh:G.mh,ch:G.ch});
 if(G.vs&&q.tm&&G.started){const s=vsPoint(q);q.x=q.tx=s[0];q.y=q.ty=s[1];send(c,{t:'rs',x:s[0],y:s[1]})}   // versus: chi entra in difesa parte dai punti della difesa
 NET.fk=0};                                                     // il prossimo snapshot sarà completo
Handlers.st=(m,c)=>{const q=others[c.pid];if(!q)return;
 q.lastMsg=performance.now();   // heartbeat: se smette di arrivare per >8s il player è considerato zombie
 q.tx=m.x;q.ty=m.y;q.vx=m.vx;q.vy=m.vy;q.h=m.h;q.mh=m.mh;if(q.air!==!!m.air)sfxAt(m.air?SFX_LIST.toAir:SFX_LIST.toGrunt,.55,q.x,q.y,80);q.air=!!m.air;q.z=m.air?1:0;q.fa=m.fa;q.w=m.w;mntSet(q,m.mn)};   // mn: animale cavalcato (AGnature.js)
Handlers.fire=(m,c)=>{const q=others[c.pid];if(!q||q.hp<=0)return;
 for(const e of m.l){const W=WEAPONS[e[0]];if(!W||W.flame||e[0]===W_NONE)continue;
  if(W.veh&&!(q.vid>=0&&!q.pas&&VEH_T[q.vk].w.includes(e[0])))continue;   // arma di un veicolo: solo se il client guida davvero quel mezzo (i passeggeri sparano con le armi del Grunt)
  const b=mkBullet(e[0],e[1],e[2],e[3],Math.min(+e[4],W.range*plRng(q)/W.speed),c.pid,e[6],e[7]);   // durata massima: gittata del client, con il suo Radar eyes
  if(e[9])b.pierce=e[9];
  if(e[11]!=null)b.ex=e[11];
  if(W.hom&&e[13]!=null)b.tg=+e[13];   // missile guidato: bersaglio scelto da chi spara
  b.dmg=W.dmg+dmxB(q.dmx,W);addBullet(b,true);   // il danno lo calcola l'host dall'arma e dal dmx del client (prima e[10], che conteneva già il bonus, + di nuovo dmxB = bonus doppio)
  q.fl=.04;if(W.sfx)sfxAt(W.sfx,W.vol,e[1],e[2],40)}};   // il tiratore ignora il rimbalzo del proprio colpo (vedi Handlers.b)
Handlers.melee=(m,c)=>{const q=others[c.pid];if(!q||q.hp<=0)return;
 let x=+m.x,y=+m.y;if(!(Math.hypot(x-q.tx,y-q.ty)<200)){x=q.x;y=q.y}   // posizione reale del client, solo se plausibile
 const sc=Math.min(+m.sc||1,1.5);   // scala del fendente (escavatore 1,35): con un tetto
 const VT=q.vid>=0&&!q.pas?VEH_T[q.vk]:null;if(q.vid>=0&&!(VT&&VT.mel))return;   // a bordo: solo la pala dell'escavatore
 const pb=q.mlm>1&&!VT?1:0;   // l'host conosce la Plasmablade del client (hello / ldt)
 slashes.push({id:c.pid,a:+m.a,t:0,life:.22,hit:new Set(),n:0,x,y,sc,pb});sfxAt(SFX_LIST.melee,.8,q.x,q.y,100);bcast({t:'sl',id:c.pid,a:+m.a,sc,pb},c)};
Handlers.fl=(m,c)=>{const W0=WEAPONS[W_FLM],sh=others[NET.host?c.pid:m.id],W=sh?{...W0,range:W0.range*plRng(sh)}:W0;   // fiamma lunga quanto quella di chi spara (Radar eyes)
 if(NET.host){const q=others[c.pid];if(!q||q.hp<=0)return;flameHit(+m.x,+m.y,+m.a,m.z?1:0,{...W,dmg:W.dmg+dmxB(q.dmx,W)},c.pid);flameFx(+m.x,+m.y,+m.a,W,gruntMuzzle(q));sfxAt(W.sfx,W.vol,+m.x,+m.y,W.sg||0);bcast({t:'fl',id:c.pid,x:+m.x,y:+m.y,a:+m.a},c)}
 else if(m.id!==NET.id){const u=sh?null:units.find(v=>v.id===m.id);flameFx(+m.x,+m.y,+m.a,W,sh?gruntMuzzle(sh):u?UT[u.k].r+4:null);sfxAt(W.sfx,W.vol,+m.x,+m.y,W.sg||0);flameHit(+m.x,+m.y,+m.a,0,W,m.id,true)}};   // dry: marca il burn locale per la fiamma di un altro (host, client o unità AI) · m.id = tiratore: non prende fuoco da solo
// ===== gestori lato client =====
Handlers.welcome=m=>{NET.id=m.id;P.id=m.id;P.ci=m.ci;G.diff=m.diff;G.sel=m.mis;G.mode=m.mode;G.vs=m.vs|0;G.duel=m.duel!=null?m.duel:-1;G.profile=(m.prof|0);G.th=m.th|0;G.aiCi=m.ac;G.alCi=m.al!=null?m.al:null;campUnpack(m.camp);
 {const wx=m.wx|0;WX.rain=wx===1?1:0;WX.snow=wx===2?1:0;WX.sand=wx===3?1:0;WX.day=wx===4?1:0}   // ← meteo dall'host (0 sereno / 1 pioggia / 2 neve / 3 sabbia / 4 giorno): DEVE essere prima di startGame
  // Il client ha ricevuto un nuovo id: eventuali player nel vecchio others sono "fantasmi" della
  // connessione precedente. Vanno rimossi PRIMA di startGame (che li resettarebbe a hp=100 invece
  // di eliminarli). Il primo snapshot (completo) ricostruirà gli altri player correttamente.
  for(const k in others)delete others[k];
  startGame(m.seed,true);netCheck(m);BOX.l=(m.bx||[]).slice();for(const e of m.sc||[])scUnpack(e);for(const[id,hp]of m.o)applyObs(id,hp);if(m.vh)vehUnpack(m.vh);for(const e of m.cv||[]){if(e[4]){if(!CIV.d[e[0]])CIV.d[e[0]]=2}else civKill(e[0],null,2,e[1],e[2])}civPzUnpack(m.pz);skyUnpack(m.sk);blmUnpack(m.bl);blmWkUnpack(m.bw);G.over=m.over||0;G.overMsg=m.om||'';G.started=true;hideLobby()};
{const w0=Handlers.welcome;Handlers.welcome=m=>{w0(m);if(m.vs&&!NET.host)vsTeamPick(m.vn||[0,0])}}   // versus: chi entra sceglie la squadra mentre carica
// versus: il client ha scelto la squadra · l'host la registra, rifà i colori e, a partita iniziata, lo manda ai punti di rinascita della squadra
Handlers.tm=(m,c)=>{if(!NET.host||!G.vs)return;const q=others[c.pid];if(!q)return;q.tm=m.v?1:0;vsColors();
 if(G.started&&!G.over){const s=vsPoint(q);q.x=q.tx=s[0];q.y=q.ty=s[1];q.vx=q.vy=0;send(c,{t:'rs',x:s[0],y:s[1]})}};
Handlers.snap=m=>{NET.hl=m.lg|0;if(m.n<=NET.lastN)return;NET.lastN=m.n;if(m.ac!==undefined)G.aiCi=m.ac;if(m.al!==undefined)G.alCi=m.al;const ids=new Set();
 if(m.vh)vehUnpack(m.vh);
 for(const e of m.p){ids.add(e[0]);if(e[0]==NET.id){P.hp=e[10];abUnpack(P,e[13]);P.rv=e[14]||0;P.kills=e[15]|0;P.out=e[23]|0;   // ricariche: solo scudi e rianimazione (le altre le tiene questo dispositivo)
   vehSnap(P,e[18],e[19],e[20]);   // l'host decide chi guida cosa (e chi è passeggero): se un evento è andato perso, qui si riallinea
   continue}
  const q=others[e[0]]||(others[e[0]]=newPlayer(e[0],e[11],e[12]));
  q.tx=e[1];q.ty=e[2];q.vx=e[3];q.vy=e[4];q.h=e[5];q.mh=e[6];if(q.air!==!!e[7])sfxAt(e[7]?SFX_LIST.toAir:SFX_LIST.toGrunt,.55,q.x,q.y,80);q.air=!!e[7];q.z=e[7]?1:0;q.fa=e[8];q.w=e[9];q.hp=e[10];q.ci=e[11];q.name=e[12];abUnpack(q,e[13]);q.rv=e[14]||0;q.kills=e[15]|0;
  if(e[16]!=null)q.mi=e[16]|0;q.stl=e[17]|0;vehSnap(q,e[18],e[19],e[20]);mntSet(q,e[21]);q.tm=e[22]|0;q.out=e[23]|0}   // e[22], e[23]: squadra e 'fuori' nel versus · e[21]: animale cavalcato (AGnature.js)
 for(const id in others)if(!ids.has(+id))delete others[id];
 for(const id of m.x){const i=units.findIndex(u=>u.id===id);if(i>=0){blastFx(units[i]);deathMark(units[i]);units[i].dead=1;units.splice(i,1)}}   // dead: chi la tiene in memoria (missili guidati) sa che non c'è più   // esplosione e macchia (sangue, o olio + sangue) anche sui client
 if(m.f){const keep=new Set();
  for(const e of m.e){keep.add(e[0]);let u=units.find(z=>z.id===e[0]);if(!u){
    u={id:e[0],k:e[1],x:e[2],y:e[3],h:e[4],fl:0};
    if(u.k==UK_TANK)u.tv=(G.duel>=0&&DUEL_UNITS[G.duel]&&DUEL_UNITS[G.duel].k===UK_TANK)?DUEL_UNITS[G.duel].tv:(hs(u.id,7,M.seed)<.5?0:1);
    units.push(u);if(u.k===UK_SHIP)shipLink(u);else if(u.k===UK_TUR&&(e[8]&512))towLink(u)}   // nave: si aggancia al suo scafo
   u.k=e[1];u.tx=e[2];u.ty=e[3];u.th=e[4];u.hp=e[5];u.mhp=e[6];u.ar=e[7];u.sh=e[8]&1?1:0;u.dis=e[8]&2?1:0;u.wp=e[8]&4?1:0;u.sec=e[8]&8?1:0;if(e[8]&16){u.ci=(e[8]>>5)&15;u.plWingman=1}u.nav=e[8]&512?1:0;u.z=UT[e[1]].fly||e[8]&1024?1:0;if(e[9])u.name=e[9];if(e[8]&2048){u.mi=((e[8]>>12)&7)|(e[8]&65536?8:0);u.ace=e[8]&32768?2:1}if(e[8]&131072)u.vc=(e[8]>>18)&31;if(e[8]&8388608)u.vs=(e[8]>>24)&7;   // mezzi del traffico attivati: disegno del mezzo (vc a terra, vs volante)   // missione Asso: modello del mech (skin dei giocatori) e chi è l'asso
   if(has3(u.k)){u.thrT=(e.length>10)?e[10]:e[4];u.thr2T=(e.length>11)?e[11]:e[4];u.thr3T=(e.length>12)?e[12]:e[4]}
   else if(hasTur(u.k))u.thrT=(e.length>10)?e[10]:e[4]}
  units=units.filter(u=>keep.has(u.id)||(u.dead=1,false))}
 else for(const e of m.e){const u=units.find(z=>z.id===e[0]);if(u){u.tx=e[1];u.ty=e[2];u.th=e[3];u.hp=e[4];u.sh=e[5]&1?1:0;u.dis=e[5]&2?1:0;u.wp=e[5]&4?1:0;u.nav=e[5]&512?1:0;if(u.plWingman)u.z=e[5]&1024?1:0;
  if(has3(u.k)&&e.length>8){u.thrT=e[6];u.thr2T=e[7];u.thr3T=e[8]}
  else if(hasTur(u.k)&&e.length>6)u.thrT=e[6]}}
 if(m.ct!=null)civSync(m.ct);if(m.ms)msUnpack(m.ms);if(m.dm)dmUnpack(m.dm);if(m.vs)VS.l=m.vs;if(m.vw!=null)VS.wt=m.vw};
Handlers.o=m=>{for(const[id,hp]of m.l)applyObs(id,hp)};
// panico della folla deciso dall'host: ogni evento si applica con la stessa formula (civPzApply in AGsim.js), niente posizioni in rete
Handlers.pz=m=>{if(NET.host||!CIV.n||!CIV.ph)return;for(const e of m.l)civPzApply(+e[0],+e[1],+e[2],+e[3],e[4]||null,false,e[5]!=null?e[5]|0:-1,e[6]|0)};   // e[5], e[6]: un solo civile e la sua reazione (interrogatorio)
// interrogatorio della missione Le talpe: il client ha tenuto la mira su un omino, decide l'host (tlpIq in AGmis.js)
Handlers.iq=(m,c)=>{if(NET.host&&typeof tlpIq==='function'&&Mi().civKill)tlpIq(m.i|0,c.pid)};
// controllo: mappa e civili di questo client devono essere identici a quelli dell'host (impronte mh e ch in 'welcome' e 'init')
// se non lo sono (file diversi fra i due PC, o una nuova fonte di differenze fra browser) lo dice subito, invece di lasciar giocare una partita sfasata
function netCheck(m){if(m.mh==null)return;const mh=G.mh,ch=G.ch;if(mh===m.mh&&ch===m.ch)return;
 console.warn('AIRGRUNT: dati diversi da quelli dell\u2019host',{mappa:[m.mh,mh],civili:[m.ch,ch],seed:m.seed,tema:G.th,missione:G.mt,ostacoli:M.obs.length,civiliN:CIV.n,browser:navigator.userAgent});
 G.msg=mh!==m.mh?'ATTENZIONE: la mappa di questo PC è diversa da quella dell\u2019host (file del gioco diversi?)':'ATTENZIONE: i civili di questo PC sono diversi da quelli dell\u2019host (file del gioco diversi?)';G.msgT=12}
Handlers.cv=m=>{if(NET.host)return;for(const e of m.l){const i=e[0]|0,was=CIV.d[i];civKill(i,null,1,e[1],e[2]);
 if(e[3]&&!was&&CIV.d[i]){if(civScream(i))screamAt(CIV.X[i],CIV.Y[i],1);burnRem(CIV.X[i],CIV.Y[i],(CIV.k[i]?CIV_VR[CIV.c[i]]:CIV_RP)*.8,CIV.k[i]?8:6)}}};   // civili uccisi dall'host · e[3]: ucciso dal fuoco → resti in fiamme
// colpi creati dall'host (nemici, wingman, torrette, altri giocatori): i colpi propri sono già locali; l'esplosivo (fuse) no: lo crea solo l'host, quindi va mostrato anche a chi l'ha lanciato
Handlers.b=m=>{for(const e of m.l){if(e[5]===NET.id&&!e[12])continue;
  const b=mkBullet(e[0],e[1],e[2],e[3],e[4],e[5],e[6],e[7],e[8]);
  if(e[9])b.pierce=e[9];
  if(e[10]!=null)b.dmg=e[10];
  if(e[11]!=null)b.ex=e[11];
  if(e[12]){b.fuse=e[12];b.detect=0}     // esplosivo: sincronizza l'innesco a tempo
  if(e[13]!=null)b.tg=+e[13];            // missile guidato: stesso bersaglio su tutti i client
  bullets.push(b);
  const W=WEAPONS[e[0]],s=e[5]<1000?(e[5]===0?P0():others[e[5]]):units.find(u=>u.id===e[5]);if(s)s.fl=.04;if(e[12])sfxAt(SND_PLASMA,GREN_VOL,e[1],e[2],40);   // granata dell'AI, Esplosivo
  else sfxAt(e[5]<1000?W.sfx:e[0]==W_MG?SFX_LIST.enemy:W.sfx,e[5]<1000?W.vol:.35,e[1],e[2],40)}};
const P0=()=>NET.host?P:others[0];                               // il giocatore host ha id 0
Handlers.init=m=>{campUnpack(m.camp);G.diff=m.diff;G.sel=m.mis;G.mode=m.mode;G.vs=m.vs|0;G.duel=m.duel!=null?m.duel:-1;G.profile=(m.prof|0);G.th=m.th|0;const wx=m.wx|0;WX.rain=wx===1?1:0;WX.snow=wx===2?1:0;WX.sand=wx===3?1:0;WX.day=wx===4?1:0;startGame(m.seed,true);netCheck(m)};
Handlers.over=m=>{G.over=m.v;G.overMsg=m.m||'';if(m.c)campUnpack(m.c);rainLoopStop();windLoopStop()};
Handlers.csel=m=>{if(NET.host)return;CAMP.sel=m.i|0;campRedraw()};   // campagna: l'host ha evidenziato un'altra carta del prossimo capitolo
Handlers.say=m=>say(m.m);
Handlers.rs=m=>{P.x=m.x;P.y=m.y;P.vx=P.vy=0};
// casse bonus (AGgame.js): nuova cassa · cassa tolta · il client chiede di aprirla (host) · bonus proposti (client)
Handlers.bxa=m=>{if(!NET.host&&m.b&&!BOX.l.some(b=>b.id===m.b.id))BOX.l.push(m.b)};
Handlers.bxr=m=>{if(!NET.host)BOX.l=BOX.l.filter(b=>b.id!==m.id)};
Handlers.bxo=(m,c)=>{if(NET.host&&c&&c.pid!=null)boxClaim(m.id,c.pid)};
Handlers.bxc=m=>{if(!NET.host)boxShow(m.c,m.k)};
Handlers.prf=()=>{if(!NET.host)plasmaRefund(P.lastSl,false)};   // l'host ha visto il mio fendente Plasmablade parare un colpo
Handlers.rc=m=>{if(!NET.host)radioAt(+m.x,+m.y,0)};   // radio criptata dei nemici (solo suono, AGsim.js)
Handlers.sl=m=>{if(m.id===NET.id)return;slashes.push({id:m.id,a:m.a,t:0,life:m.al!=null?.26:.22,sc:m.sc||1,pb:m.pb?1:0,al:m.al});const q=m.id>=1000?units.find(u=>u.id===m.id):m.id===0?P0():others[m.id];if(q)sfxAt(SFX_LIST.melee,.8,q.x,q.y,100)};
Handlers.err=m=>showLobby('Errore: '+m.e);
Handlers.bye=()=>{if(!NET.host)hostLost('L’host è tornato al menu principale')};   // l'host ha lasciato la partita dal menu di fine missione
Handlers.ld=()=>{if(!NET.host)NET.hl=1};   // l'host inizia a generare la mappa: si aspetta finché uno snapshot non dice lg:0
Handlers.rdy=(m,c)=>{const q=others[c.pid];if(q&&m.s===G.seed){q.ldg=0;q.lastMsg=performance.now();if(DEC.L.length||DEC.P.length)send(c,{t:'dk',q:1,l:decPack()})}};   // il client è "pronto a giocare" (seed: ignora un 'rdy' vecchio)

// Ricezione del cambio configurazione in corsa
Handlers.ldt = (m, c) => {
 // Identifica chi ha mandato il messaggio
 const pid = NET.host ? c.pid : m.id;
 const q = NET.host ? others[pid] : (m.id === 0 ? (NET.host ? P : others[0]) : others[m.id]);
 if (!q) return;

 // Applica le nuove statistiche e il colore
 if (COLS[m.ci]) q.ci = m.ci;
 if (m.mi != null) q.mi = clamp(+m.mi|0, 0, GRUNT_MODELS.length-1);
 const dr = m.dr || [], rg = m.rg || [];
 q.drG = Math.max(0, +dr[0] || 0);
 q.drA = Math.max(0, +dr[1] || 0);
 q.rgA = !!rg[0];
 netUp(q,m);
 q.gag = m.ag ? 1 : 0;               // Agilità Grunt: l'host ne ricava lo stealth in acqua
 abSetCounts(q, m.ab);               // copie delle abilità (tabella ABIL): ricariche in corso mantenute · l'effetto attivo dello stealth (q.stl) lo gestisce Handlers.stl

 // Se l'host riceve questo messaggio da un client, lo rimbalza a tutti gli altri
 if (NET.host) {
  m.id = pid;
  bcast(m, c);
  abTrimUnits(pid, q);   // ha tolto la casella del wingman o della torretta: i suoi in eccesso spariscono
 }
};
// unità tolte senza distruzione (wingman e torrette di un upgrade rimosso): spariscono con un lampo, niente esplosione né rottami
Handlers.gone=m=>{if(NET.host||!Array.isArray(m.l))return;const S=new Set(m.l);for(const u of units)if(S.has(u.id)){u.dead=1;fxSpawn(u.x,u.y,'#ffd23f',12,true,30*US)}units=units.filter(u=>!S.has(u.id))};

// Wingman: il client chiede, l'host crea, gli altri client ricevono l'evento e creano con l'id dell'host
Handlers.pwmg=(m,c)=>{
 if(NET.host&&c.pid!=null){
  const q=others[c.pid];if(!q)return;
  const myWings=units.filter(u=>u.plWingman&&u.owner===c.pid&&!u.dead&&!u.pri);   // i prigionieri liberati non contano
  const maxW=Math.max(1,q.wmg|0);
  if(myWings.length>=maxW)return;   // protezione anti-spam lato host
  const w=spawnWingman(c.pid,m.x,m.y,m.a||0);
  bcast({t:'pwmg',id:c.pid,uid:w.id,x:m.x,y:m.y,a:m.a||0});
 }else if(!NET.host&&m.uid!=null&&m.id!=null){
  const w=spawnWingmanFromNet(m.uid,m.id,m.x,m.y,m.a||0);if(m.pr)w.pri=1;   // anche il proprio: l'host lo crea e lo rimanda a tutti, compreso chi l'ha chiesto · pr = prigioniero liberato
 }
};
// Torretta alleata del giocatore: host crea, bcast agli altri
Handlers.ptur=(m,c)=>{
 if(NET.host&&c.pid!=null){
  const q=others[c.pid];if(!q)return;
  const t=spawnPlayerTurret(c.pid,m.x,m.y,m.a||0);
  bcast({t:'ptur',id:c.pid,uid:t.id,x:m.x,y:m.y,a:m.a||0});   // uid: i client la creano con lo stesso id dell'host
 } else if(!NET.host&&m.id!=null&&m.uid!=null){   // client (anche per la propria torretta): stesso id dell'host, niente doppioni con lo snapshot
  const e=units.find(u=>u.id===m.uid);
  if(e){e.sec=vsSec(m.id);e.plTurret=1;e.owner=m.id}   // già arrivata con uno snapshot completo
  else{const t=spawnPlayerTurret(m.id,m.x,m.y,m.a||0);t.id=m.uid;t.tx=t.x;t.ty=t.y}
 }
};

// Granata del giocatore: creiamo il "bullet" autoritativo lato host
Handlers.grn=(m,c)=>{
 if(NET.host&&c.pid!=null){
  const q=others[c.pid];if(!q)return;
  spawnGrenade(c.pid,q.x,q.y,m.x,m.y);
 }
};
// Fumogeno: host crea e bcast a tutti (incluso il mittente)
Handlers.smk=(m,c)=>{
 if(NET.host&&c.pid!=null){
  spawnSmoke(m.x,m.y);
  bcast({t:'smk',id:c.pid,x:m.x,y:m.y});
 } else if(m.id!=null){
  spawnSmoke(m.x,m.y);
 }
};
// Attacco nucleare: host crea e bcast a tutti (incluso il mittente)
Handlers.nuk=(m,c)=>{
 if(NET.host&&c.pid!=null){
  NUKES.push({x:m.x,y:m.y,t:0,owner:c.pid,flash:-1});
  bcast({t:'nuk',id:c.pid,x:m.x,y:m.y});
  nukeSnd(m.x,m.y);
 } else if(m.id!=null){
  NUKES.push({x:m.x,y:m.y,t:0,owner:m.id,flash:-1});nukeSnd(m.x,m.y);
 }
};

// Slow motion: il client chiede, l'host decide e rimbalza a tutti (mittente incluso) così l'ordine degli eventi è uguale per tutti
Handlers.slw=(m,c)=>{
 if(NET.host&&c.pid!=null){slowStart(c.pid);bcast({t:'slw',id:c.pid})}
 else if(m.id!=null)slowStart(m.id);
};
// Stealth: il client lo attiva da sé (disegno locale) e lo comunica; l'host avvia il suo timer (serve all'AI) e lo propaga con lo snapshot (campo 23)
Handlers.stl=(m,c)=>{
 if(!NET.host||c.pid==null)return;
 const q=others[c.pid];if(!q||q.hp<=0)return;
 stlOn(q);
};

// ===== partita in rete con la finestra in background (ridotta a icona, coperta, altra scheda) =====
// Il browser ferma requestAnimationFrame e rallenta i timer della pagina (fino a uno al minuto dopo qualche minuto): senza contromisure
// l'host smetteva di mandare gli snapshot e il client, dopo NET_HOST_TIMEOUT, tornava al menu ("Connessione con l'host persa").
// Un piccolo Worker fa da orologio (i suoi timer non vengono rallentati come quelli della pagina) e, solo mentre il ciclo normale è fermo:
// - host: manda avanti la partita senza disegnarla (update o, durante il caricamento, solo la rete), quindi snapshot, AI e missione continuano per tutti;
// - client: manda un battito leggero ('pg') una volta al secondo.
// Mentre la finestra è in primo piano il Worker non fa nulla (G.rafT è recente). Nessun dato in più in rete.
const BG_HZ=20;let bgW=null,bgLast=0,bgOn=false,bgPg=0;
function bgTick(){const now=performance.now();
 if(!NET.on||now-(G.rafT||0)<300){bgOn=false;bgLast=now;return}   // ciclo normale attivo (o non in rete): niente da fare
 if(!bgOn){bgOn=true;bgLast=now;for(const k in K)K[k]=0;for(const a in KB)KB[a]=0;md=false;if(typeof walkSnd==='function')walkSnd(false)}   // appena fermo: niente tasti "incollati"
 const dt=Math.min(.05,Math.max(0,(now-bgLast)/1000));bgLast=now;
 if(NET.host){if(!G.started||!dt)return;try{if(G.baking)netTick(dt);else update(dt)}catch(e){console.error('Partita in background',e)}}
 else if(now-bgPg>=1000){bgPg=now;send(NET.hostConn,{t:'pg'})}}
(function(){try{const u=URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},'+Math.round(1000/BG_HZ)+')'],{type:'text/javascript'}));bgW=new Worker(u);bgW.onmessage=bgTick}
 catch(_){bgW=null;setInterval(bgTick,1000/BG_HZ)}})();   // senza Worker (raro): timer normale, comunque almeno un battito al secondo
Handlers.pg=(m,c)=>{const q=others[c.pid];if(q)q.lastMsg=performance.now()};
// server di collegamento (PeerJS) perso: si riprova dopo 1 s, poi ogni 5 s, finché il Peer è quello in uso
function peerRelink(pe){setTimeout(function again(){if(NET.peer!==pe||pe.destroyed||!pe.disconnected)return;try{pe.reconnect()}catch(_){}setTimeout(()=>{if(NET.peer===pe&&!pe.destroyed&&pe.disconnected)again()},5000)},1000)}

// ===== codice della partita: sempre visibile in alto a destra, accanto al pulsante del volume (anche durante il caricamento della mappa) · solo HTML locale =====
let _ncB=null;
setInterval(()=>{const on=!!(NET.on&&NET.code&&G.started);
 if(!_ncB){if(!on)return;const st=document.createElement('style');
  st.textContent='#netCode{position:fixed;top:calc(55px + env(safe-area-inset-top,0px));right:52px;z-index:8;height:36px;box-sizing:border-box;padding:0 10px;border-radius:8px;border:1px solid #36d6ff;background:rgba(6,12,24,.75);color:#ffb43c;font:bold 15px/34px system-ui,sans-serif;letter-spacing:.12em;pointer-events:none;display:none}'
   +'@media (pointer:coarse){#netCode{top:calc(60px + env(safe-area-inset-top,0px));right:60px;height:44px;line-height:42px}}';
  document.head.appendChild(st);_ncB=document.createElement('div');_ncB.id='netCode';document.body.appendChild(_ncB)}
 const lk=on&&NET.host?svLink():'',tx=NET.code+(lk?' ⧉':'');
 if(!_ncB._ck){_ncB._ck=1;const cp=e=>{e.stopPropagation();e.preventDefault();const l=NET.host?svLink():'';if(l)copyTxt(l)};_ncB.addEventListener('pointerdown',cp);_ncB.addEventListener('touchstart',cp,{passive:false})}
 _ncB.style.pointerEvents=lk?'auto':'none';_ncB.style.cursor=lk?'pointer':'';_ncB.title=lk?'Copia il link per gli amici':'';   // host con il server locale: toccando il codice si copia il link d'invito
 _ncB.style.display=on?'block':'none';if(on&&_ncB.textContent!==tx)_ncB.textContent=tx},500);

// ===== quale collegamento sta funzionando (riga "Rete" nel pannello Info) =====
// PeerJS: ogni 3 s si legge dalla connessione WebRTC la coppia di indirizzi in uso; se uno dei due è un relay la partita passa dal server TURN
function pjRelay(c){const pc=c&&c.peerConnection;if(!pc||!pc.getStats||c._rq)return;c._rq=1;
 pc.getStats().then(r=>{let pid=null,pair=null;r.forEach(s=>{if(s.type==='transport'&&s.selectedCandidatePairId)pid=s.selectedCandidatePairId});
  if(pid)pair=r.get(pid);if(!pair)r.forEach(s=>{if(!pair&&s.type==='candidate-pair'&&s.state==='succeeded'&&(s.nominated||s.selected))pair=s});
  if(pair){const l=r.get(pair.localCandidateId),m=r.get(pair.remoteCandidateId);c._rl=(l&&l.candidateType==='relay')||(m&&m.candidateType==='relay')?1:0}}).catch(()=>{}).finally(()=>{c._rq=0})}
setInterval(()=>{if(!NET.on)return;if(NET.host){for(const id in NET.conns){const c=NET.conns[id];if(c&&c.via!=='ws')pjRelay(c)}}else if(NET.hostConn&&NET.hostConn.via!=='ws')pjRelay(NET.hostConn)},3000);
const pjTxt=c=>c._rl==null?'PeerJS':c._rl?'PeerJS via TURN':'PeerJS diretto';
function netVia(){if(!NET.on)return'';
 if(!NET.host){const c=NET.hostConn;return!c?'—':c.via==='ws'?'server dell’host (diretto, senza server esterni)':pjTxt(c)}
 let ws=0,pd=0,pt=0,pu=0;for(const id in NET.conns){const c=NET.conns[id];if(!c||!c.open)continue;if(c.via==='ws')ws++;else if(c._rl==null)pu++;else if(c._rl)pt++;else pd++}
 const a=[];if(ws)a.push(ws+' server locale');if(pd)a.push(pd+' PeerJS diretto');if(pt)a.push(pt+' PeerJS via TURN');if(pu)a.push(pu+' PeerJS');
 return'host · '+(NET.sv?'server locale attivo':'server locale assente')+(NET.pj?' + PeerJS':'')+(a.length?' · client: '+a.join(', '):'')}

// ===== ingresso con un clic dal server dell'host (agserver.js) =====
// /agstate dice se c'è una partita aperta, con il suo codice e il link d'invito (nome DuckDNS). Chi apre il link con ?entra entra da solo;
// chi apre il gioco dal server dell'host senza ?entra trova in lobby il pulsante "Entra nella partita aperta". Niente codice da scrivere.
NET.svi=null;
function svInfo(cb){if(!svOk())return;fetch('/agstate',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&typeof j.host==='boolean'){NET.svi=j;if(cb)cb(j)}}).catch(()=>{})}
const svLink=()=>(NET.svi&&NET.svi.link)||(NET.sv&&NET.host?location.origin+'/?entra':'');   // senza DuckDNS: l'indirizzo con cui l'host ha aperto il gioco
function copyTxt(t){const ok=()=>say('Link copiato: '+t),fb=()=>{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.appendChild(a);a.select();let r=false;try{r=document.execCommand('copy')}catch(_){}a.remove();if(r)ok();else say('Link per gli amici: '+t)};
 try{if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(ok,fb);return}}catch(_){}fb()}
function svJoinNow(j){const ci=document.getElementById('lobCode'),bj=document.getElementById('bJoin');if(!ci||!bj)return false;ci.value=j.code;bj.click();return true}
function svLobby(){svInfo(j=>{const lb=document.getElementById('lobby');let w=document.getElementById('svJoinRow');
 if(NET.on||!lb||lb.style.display==='none'||!j.host){if(w)w.style.display='none';return}
 if(/[?&]entra\b/.test(location.search)&&!svLobby.auto){svLobby.auto=1;if(svJoinNow(j))return}   // link d'invito: si entra subito (una volta sola: tornati alla lobby si sceglie col pulsante)
 if(!w){const st=document.getElementById('lobSt');if(!st)return;w=document.createElement('div');w.id='svJoinRow';w.className='row';const b=document.createElement('button');b.textContent='▶ ENTRA NELLA PARTITA APERTA';
  b.onclick=()=>svInfo(k=>{if(!k.host||!svJoinNow(k))document.getElementById('lobSt').textContent='Nessuna partita aperta in questo momento'});w.appendChild(b);st.parentNode.insertBefore(w,st)}
 w.style.display=''})}
window.addEventListener('load',()=>setTimeout(svLobby,700));setInterval(()=>{if(!NET.on&&svOk())svLobby()},4000);

// righe del sotto-menu Rete (pannello Info): ruolo, collegamento in uso, server locale, PeerJS, client per tipo di collegamento, link d'invito
function netInfo(){if(!NET.on)return[];const L=[];
 if(!NET.host){const c=NET.hostConn;L.push('Client · partita '+(NET.code||'—'));
  L.push('Collegamento: '+(!c?'—':c.via==='ws'?'server dell’host':pjTxt(c)));
  L.push(c&&c.via==='ws'?'Diretto con il PC dell’host, senza server esterni':c&&c._rl?'Il traffico passa dal server TURN (consuma quota)':c&&c._rl===0?'Diretto tra dispositivi (server esterni solo per collegarsi)':'Verifica del percorso in corso…');
  return L}
 let ws=0,pd=0,pt=0,pu=0;for(const id in NET.conns){const c=NET.conns[id];if(!c||!c.open)continue;if(c.via==='ws')ws++;else if(c._rl==null)pu++;else if(c._rl)pt++;else pd++}
 L.push('Host · partita '+(NET.code||'—'));
 L.push('Server locale: '+(NET.sv?'attivo':'non attivo (gioco non aperto da AIRGRUNT.bat)'));
 L.push('PeerJS: '+(NET.pj?'attivo (per chi entra con il codice)':'non attivo'));
 const a=[];if(ws)a.push(ws+' server locale');if(pd)a.push(pd+' PeerJS diretto');if(pt)a.push(pt+' PeerJS via TURN');if(pu)a.push(pu+' PeerJS');
 L.push('Client: '+(a.length?a.join(' · '):'nessuno'));
 const lk=svLink();if(lk)L.push('Link: '+lk,'(tocca il codice in alto a destra per copiarlo)');
 return L}
