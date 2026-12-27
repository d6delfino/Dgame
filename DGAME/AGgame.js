'use strict';
/* AIRGRUNT · AGgame.js — avvio partita, input, mech del giocatore, telecamera, ciclo principale e schermata iniziale.
   Il ciclo è limitato a 30 fps sui dispositivi touch (60 sugli altri) e, se i fotogrammi calano, abbassa da solo la qualità grafica. */
const K={};let md=false,mIn=false,sfxFl=0;G.laser=true;

// ===== Rimappatura tasti/mouse =====
// Ogni azione ha un binding {k:'KeyW'} (tastiera) oppure {m:0} (mouse button) oppure {} (vuoto).
// KEYBIND_DEF è il default; KEYBIND è la copia modificabile; KB è lo stato "premuto" derivato.
const KEYBIND_DEF={
 up:{k:'KeyW'}, down:{k:'KeyS'}, left:{k:'KeyA'}, right:{k:'KeyD'},
 dash:{k:'ShiftLeft'}, fire:{m:0}, melee:{m:2},
 mode:{k:'Space'}, reload:{k:'KeyR'},
 w1:{k:'Digit1'}, w2:{k:'Digit2'}, w3:{k:'Digit3'}, w4:{k:'Digit4'},
 w5:{k:'Digit5'}, w6:{k:'Digit6'}, w7:{k:'Digit7'},   // w7: settima casella (solo in campagna)
 cam:{k:'KeyF'}, thermal:{k:'KeyB'}, fullscreen:{k:'KeyO'},
 veh:{k:'KeyE'},   // sali / scendi da un veicolo
 dem:{k:'KeyX'},   // tenuto premuto TUR_DEM_T s: demolisce una torretta alleata piazzata da un giocatore
 sup:{k:'KeyG'}    // campagna: supporto orbitale (se l'effetto è attivo)
};
const KEYBIND={};for(const a in KEYBIND_DEF)KEYBIND[a]=JSON.parse(JSON.stringify(KEYBIND_DEF[a]));
const KB={};for(const a in KEYBIND_DEF)KB[a]=0;
// Modalità movimento Grunt: 0 = assoluto (WASD = direzioni mondo), 1 = relativo a p.aim (mouse)
let MOVE_MODE=0;
try{const m=localStorage.getItem('airgrunt_move_mode');if(m!=null)MOVE_MODE=clamp(+m||0,0,1)}catch(_){}
function setMoveMode(m){MOVE_MODE=clamp(+m||0,0,1);try{localStorage.setItem('airgrunt_move_mode',String(MOVE_MODE))}catch(_){}renderMoveMode()}
function renderMoveMode(){const b=document.getElementById('ctrlModeToggle');if(b)b.textContent='Movimento Grunt: '+(MOVE_MODE?'Relativo al mouse':'Assoluto')}
// Schema dei binding: incrementare quando cambiano i default di KEYBIND_DEF, ...
const KB_SCHEMA=4;
try{
 const s=localStorage.getItem('airgrunt_keybind');
 const v=+localStorage.getItem('airgrunt_keybind_schema')||0;
 if(s && v===KB_SCHEMA){const o=JSON.parse(s);for(const a in KEYBIND_DEF)if(o&&o[a])KEYBIND[a]=o[a]}
}catch(_){}
function saveKeybind(){try{localStorage.setItem('airgrunt_keybind',JSON.stringify(KEYBIND));localStorage.setItem('airgrunt_keybind_schema',String(KB_SCHEMA))}catch(_){}}
function kbDown(code){for(const a in KEYBIND)if(KEYBIND[a].k===code)KB[a]=1}
function kbUp(code){for(const a in KEYBIND)if(KEYBIND[a].k===code)KB[a]=0}
function kbMouseDown(btn){for(const a in KEYBIND)if(KEYBIND[a].m===btn)KB[a]=1}
function kbMouseUp(btn){for(const a in KEYBIND)if(KEYBIND[a].m===btn)KB[a]=0}
function kbLabel(b){if(!b||(b.k==null&&b.m==null))return'—';
 if(b.k){const c=b.k;
  if(c.startsWith('Key'))return c.slice(3);
  if(c.startsWith('Digit'))return c.slice(5);
  if(c.startsWith('Arrow'))return({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'})[c]||c;
  if(c==='Space')return'Spazio';
  if(c==='ShiftLeft')return'Shift Sx';if(c==='ShiftRight')return'Shift Dx';
  if(c==='ControlLeft')return'Ctrl Sx';if(c==='ControlRight')return'Ctrl Dx';
  if(c==='AltLeft')return'Alt Sx';if(c==='AltRight')return'Alt Dx';
  if(c==='Escape')return'Esc';if(c==='Tab')return'Tab';if(c==='Enter')return'Invio';
  if(c==='Backspace')return'Back';if(c==='CapsLock')return'Caps';
  return c.replace(/^Numpad/,'Num')}
 if(b.m!=null)return['Click Sx','Click Centrale','Click Dx','Mouse 4','Mouse 5'][b.m]||('Mouse '+b.m);
 return'—'}
 
// ===== LIMITE DI FPS: si cambia qui =====
const FPS_MAX=60;         // PC · es. 72, 120, 144 · un numero enorme (999) = nessun limite: si segue lo schermo
const FPS_MAX_TOUCH=30;   // tablet e telefoni
const MOBILE=typeof matchMedia=='function'&&matchMedia('(pointer:coarse)').matches,TARGET_FPS=MOBILE?FPS_MAX_TOUCH:FPS_MAX;
let myCi=Math.random()*COLS.length|0,myName='Pilota',   // colore del giocatore: a caso a ogni avvio del gioco
 loadout=['w0','w1',null,null,null,null,null];   // 7 caselle: la settima si usa solo in campagna (campSlots in AGmis.js), altrimenti resta vuota
let myMi=0;
try{const v=localStorage.getItem('airgrunt_model');if(v!=null)myMi=clamp(+v|0,0,GRUNT_MODELS.length-1)}catch(_){}   // tutti i modelli del catalogo (prima il limite fisso a 7 riportava i nuovi modelli all'ottavo)

// ===== GESTORE CONTROLLI TOUCH MOBILE =====
const TOUCH = {
  active: MOBILE,
  left: { id: null, x0: 0, y0: 0, x: 0, y: 0, active: false, vx: 0, vy: 0 },
  aim: { id: null, x: 0, y: 0, active: false },   // tap-to-aim (sostituisce il vecchio joystick destro)
  pinch: null,   // { ids:[id1,id2], d0, zoom0 } — zoom con due dita
  btns: [],
  auto: MOBILE&&(()=>{try{return localStorage.getItem('agAuto')!=='0'}catch(_){return true}})(),   // AUTO: mira e spara da solo al nemico visibile più vicino (se nessun dito sulla mira)
  lock: null,    // bersaglio agganciato (coordinate schermo), per il disegno
  af: false,     // il fuoco è acceso dalla modalità AUTO
  lt: null,      // bersaglio agganciato (unità o giocatore) · la: angolo attuale della mira automatica · lk: secondi da quando è agganciato (vedi AIM_* in AGconf.js)
  la: null,
  lk: 0
};

// ===== caselle dell'HUD toccabili (solo touch): arma da scegliere o abilità da attivare, come i tasti 1-6 (1-7) su PC =====
const SLOT_ACT={'u:turret':()=>throwTurret(),'u:wingman':()=>throwWingman(),'u:smoke':()=>throwSmoke(),'u:slowmo':()=>throwSlow(),'u:stealth':()=>throwStealth()};
const slotVArm=()=>P.vid>=0&&!P.pas&&VEH_T[P.vk].w.length>0;   // guidatore di un mezzo armato: le caselle scelgono le armi del mezzo
function slotActive(i){if(i>=campSlots())return false;if(slotVArm()&&i<P.eq.length)return true;const s=loadout[i];if(!s)return false;
 if(s[0]==='w')return !slotVArm();return !!SLOT_ACT[s]}
function touchSlot(i){if(G.over||P.hp<=0||misNoCtl()||!slotActive(i))return;
 if(slotVArm()&&i<P.eq.length){P.w=P.eq[i];return}
 const s=loadout[i];if(s[0]==='w'){P.w=+s.slice(1);return}SLOT_ACT[s]()}
function cycleWeapon(){
  if(G.over || !P.eq || P.eq.length <= 1) return;
  const idx = P.eq.indexOf(P.w);
  P.w = P.eq[(idx + 1) % P.eq.length];
}

function updateTouchButtons(){
  const bw = W, bh = H, s = clamp(Math.min(W,H)/430, .8, 1.25);   // scala sui pixel dello schermo
  const X = o => bw - o*s, Y = o => bh - o*s;                     // posizioni relative all'angolo in basso a destra
  const B = (id,x,y,r,label,col,action,on) => ({ id, x, y, r: r*s, label, col, action, on });
  // pulsanti della telecamera: se lo schermo è stretto e toccherebbero gli slot, scendono sotto (in rete anche sotto il codice della partita)
  const nb = (P&&P.bf ? SB_BUFF.filter(t=>P.bf[t]>0).length : 0)+BONUS.length, ls = HUD_SLOTS[HUD_SLOTS.length-1];   // nb: caselle dei potenziamenti a tempo
  const slotR = ls ? ls[2]+(nb?8+33*nb:0) : 0;   // bordo destro degli slot
  const topY = bw-222*s < slotR+6 ? (NET.on?110:54)+22*s : 30*s;
  TOUCH.btns = [
    B('dash',   X(70),  Y(70),  34, 'DASH', '#8b5cf6', dash),
    B('melee',  X(150), Y(62),  30, 'LAMA', '#e2e8f0', melee),
    ...(P&&(P.vid>=0||P.noJet) ? [] : [B('mode',   X(70),  Y(155), 30, P&&P.air?'GRUNT':'AIR', '#4aa3ff', toggleMode)]),   // a bordo di un veicolo niente cambio Grunt/Air
    ...(P&&P.vid>=0&&!P.pas&&(VEH_T[P.vk].hov||VEH_T[P.vk].hvb) ? [B('mode', X(150), Y(282), 28, P.air?'GIÙ':'SU', '#4aa3ff', toggleMode)] : []),   // dropship: sale in quota / torna a raso terra
    // niente RIC (il caricatore vuoto si ricarica da solo) né ARMA (l'arma si sceglie toccando la sua casella nell'HUD: touchSlot)
    ...(ARM.near||VHC.arm ? [B('arm', X(70), Y(228), 30, VHC.arm?'RIP':'ARM', '#3fd05a', VHC.arm?vehRepair:armOpen)] : []),   // solo vicino a un'armeria: a piedi la apre, a bordo ripara il veicolo
    ...(BOX.near&&!(P&&P.vid>=0) ? [B('box', X(150), Y(220), 28, 'APRI', '#ffd23f', boxOpen)] : []),   // vicino a una cassa bonus
    ...(SPB.near ? [B('sb', X(150), Y(282), 28, 'USA', SB_TYPES[SPB.near.sb].c, sbUse)] : []),   // solo vicino a ospedale, officina, radar o generatore
    ...((P&&(P.vid>=0||P.mnt))||VHC.near||NAT.near ? [B('veh', X(70), Y(P&&P.vid>=0?155:300), 30, P&&(P.vid>=0||P.mnt)?'ESCI':'SALI', '#ff9a3a', vehUse)] : []),   // anche per cavalcare un animale selvatico (NAT.near) e per scendere   // veicoli: sali vicino a un mezzo libero, scendi quando sei a bordo
    ...(VHC.dem ? [B('dem', X(230), Y(62), 28, 'DEM', '#ff5a4a', ()=>{})] : []),   // torretta demolibile a portata: va tenuto premuto (handleTouchStart)
    ...(campOrbReady() ? [B('orb', X(150), Y(145), 28, 'ORB', '#8fe3ff', campOrb)] : []),   // campagna: supporto orbitale (un attacco per missione, sul punto mirato)
    // riga in alto, a sinistra dei pulsanti HTML (schermo intero e volume)
    B('cam',  X(92),  topY, 22, camLocked?'🔒':'F', camLocked?'#ffb43c':'#36d6ff',
      ()=>{ camResetT=0.2; camResetX0=camOffX; camResetY0=camOffY; camLocked=camLocked?0:1; say(camLocked?'Telecamera fissa':'Telecamera libera'); }, !!camLocked),
    B('zoom', X(146), topY, 22, 'x'+(Math.round(zoomUserMul*100)/100), '#8fd8ff',
      ()=>{ const L=zoomMinMul()<.5?[1,.5,Math.round(zoomMinMul()*100)/100]:[1,.5], i=L.findIndex(v=>Math.abs(v-zoomUserMul)<.02); zoomUserMul=L[i<0?0:(i+1)%L.length]; say('Zoom x'+zoomUserMul); }),   // touch: 1x (predefinito) ↔ 0,5x
    B('auto', X(200), topY, 22, 'AUTO', TOUCH.auto?'#3fd05a':'#888',
      ()=>{ TOUCH.auto=!TOUCH.auto; try{localStorage.setItem('agAuto',TOUCH.auto?'1':'0')}catch(_){} say(TOUCH.auto?'Mira automatica attiva':'Mira automatica disattivata'); }, TOUCH.auto)
  ];
}
// ===== intro dropship (solo grafica: arrivo → giro → partenza) =====
const DS={on:false,ships:[]};
const DS_T={delay:.25,hover:.6,turn:.9,depart:2.6};
function dsStart(){
 DS.on=true;DS.out=false;DS.ships=[];
 const list=[{id:NET.id,x:P.x,y:P.y,ci:P.ci}];
 for(const k in others){const q=others[k];if(q)list.push({id:q.id,x:q.x||q.tx||P.x,y:q.y||q.ty||P.y,ci:q.ci|0})}
 list.forEach((p,i)=>{
  const ang=-2.2+i*.18+BASE.k*Math.PI/2,lx=p.x,ly=p.y;
  // già sullo spawn, orientata come in atterraggio (prua verso il punto di arrivo)
  DS.ships.push({id:p.id,ci:p.ci|0,t:-i*DS_T.delay,x:lx,y:ly,
   h:ang+Math.PI,landX:lx,landY:ly,departAng:ang,turnSfx:false,done:false});
 });
}
function dsUpdate(dt){
 if(!DS.on)return;
 let allDone=true;
 for(const s of DS.ships){
  if(s.done)continue;allDone=false;s.t+=dt;
  const ta=s.arr||0,th=DS_T.hover+(s.hv||0),tt=DS_T.turn,td=DS_T.depart;   // arr/hv: solo nell'estrazione (arrivo e carico)
  if(s.t<0)continue;
  const t=s.t-ta;
  if(t<0){
   // arrivo: dal bordo verso il punto di prelievo, frenando
   if(!s.arrSfx){s.arrSfx=true;sfxAt(SFX_LIST.toAir,.6,s.landX,s.landY,0)}
   const u=s.t/ta,e=(1-u)*(1-u);
   s.x=s.landX+Math.cos(s.departAng)*e*1400;
   s.y=s.landY+Math.sin(s.departAng)*e*1400;
   s.h=s.departAng+Math.PI;
  }else if(t<th){
   // breve sosta (nasconde il player)
   s.x=s.landX;s.y=s.landY;s.h=s.departAng+Math.PI;
  }else if(t<th+tt){
   // giro 180°
   if(!s.turnSfx){s.turnSfx=true;sfxAt(SFX_LIST.toAir,.55,s.x,s.y,80)}
   const u=(t-th)/tt,e=u*u*(3-2*u);
   s.x=s.landX;s.y=s.landY;s.h=s.departAng+Math.PI+e*Math.PI;
  }else if(t<th+tt+td){
   // partenza
   const u=(t-th-tt)/td,e=u*u;
   s.x=s.landX+Math.cos(s.departAng)*e*1400;
   s.y=s.landY+Math.sin(s.departAng)*e*1400;
   s.h=s.departAng;
  }else{s.done=true}
 }
 if(allDone)DS.on=false;
}
// ===== estrazione finale (solo grafica): una dropship per giocatore arriva, lo carica e riparte =====
const vsSideOf=id=>{const q=id===NET.id?P:Object.values(others).find(q=>q&&q.id===id);return q?pSide(q):0};   // versus: squadra di un giocatore dal suo id (la difesa non sale a bordo)
function dsExtract(){
 DS.on=true;DS.out=true;DS.ships=[];
 // prima i VIP della missione, poi l'host e gli altri
 const list=[];
 if(G.mode!=1&&Mi().extVips)Mi().extVips(list);   // VIP della missione: salgono per primi (campo extVips nel file della missione)
 if(!(G.vs&&pSide(P)===1))list.push({id:NET.id,x:P.x,y:P.y,ci:P.ci});   // versus: sale solo l'attacco
 for(const k in others){const q=others[k];if(q&&q.hp>0&&!(G.vs&&pSide(q)===1))list.push({id:q.id,x:q.x,y:q.y,ci:q.ci|0})}
 list.forEach((p,i)=>{const ang=-2.2+i*.18+BASE.k*Math.PI/2;
  DS.ships.push({id:p.id,ci:p.ci|0,t:-i*.35,x:p.x,y:p.y,h:ang+Math.PI,landX:p.x,landY:p.y,departAng:ang,arr:2.4,hv:.8,turnSfx:false,done:false})})}
const dsHides=id=>(Mi().hideAll&&Mi().hideAll()&&!(G.vs&&vsSideOf(id)===1))||(DS.out&&DS.ships.some(s=>s.id===id&&s.t>=(s.arr||0)+.5));   // il mech è "a bordo": non si disegna più
// ===== mech: caselle intercambiabili (armi e upgrade) =====
// bonus extra del giocatore locale (casse bonus, e in futuro altre fonti): caselle in più ('u:<id>', anche 'w<n>'), fuori dalle 7 normali, fino a fine partita (si svuota in startGame)
// contano in tutte le statistiche come le caselle normali (eqW, wCnt, upMul, upSum, upPow): l'host li conosce con 'ldt' come il resto dell'equipaggiamento
const BONUS=[],allSlots=()=>BONUS.length?loadout.concat(BONUS):loadout;
const eqW=()=>{const a=[...new Set(allSlots().filter(s=>s&&s[0]=='w').map(s=>+s.slice(1)))];return a.length?a:[W_NONE]};   // senza doppioni: le copie allungano il caricatore (wCnt)
const wCnt=i=>allSlots().filter(s=>s==='w'+i).length;   // copie dell'arma i nelle caselle
const upNew=id=>id==='u:regen'||id==='u:dash'?'u:ubercore':id;   // nomi di prima della fusione in Ubercore (equipaggiamenti fissi scritti in altri file)
const upOf=s=>s&&s[0]=='u'?UPGRADES.find(u=>u.id==upNew(s).slice(2)):null;   // id degli upgrade nella casella: 'u:<id>'
const upMul=k=>allSlots().reduce((m,s)=>{const u=upOf(s);return u&&u[k]?m+(u[k]-1):m},1);  // i bonus si sommano: 1 + 0,2 + 0,2 = 1,4
const upSum=k=>allSlots().reduce((m,s)=>{const u=upOf(s);return u&&u[k]?m+u[k]:m},0);
const upPow=k=>allSlots().reduce((m,s)=>{const u=upOf(s);return u&&u[k]?m*u[k]:m},1);   // i bonus si moltiplicano: 0,75 × 0,75 = 0,56 (riduzioni: non arrivano mai a zero)
function applyLoadout(p){p.eq=eqW();p.w=p.eq[0];p.spd=upMul('spd');p.frm=upMul('frm');p.rlm=upPow('rlm');p.qa=ARC_DEG*Math.PI/180*upMul('arc');p.dcm=1+upSum('dcm');p.drG=upSum('drG');p.drA=upSum('drA');p.rgA=upSum('rgA')>0;p.rgG=upMul('rgG');p.agi=upMul('agi');p.dmx=upSum('dmx');p.mlm=upMul('mel');
 for(const A of ABIL)p[A.n]=upSum(A.up);   // copie di ogni abilità (tabella ABIL in AGconf.js)
 p.prc=upSum('prc');
 p.radar=upSum('rad');
 p.gag=p.spd>1?1:0;    // Agilità Grunt: niente rallentamenti del terreno, stealth in acqua (spd viene solo da questo upgrade)
 SLOW.cds=Array.from({length:upSum('slw')|0},(_,i)=>SLOW.cds[i]||0);   // slow motion: una ricarica per copia, mantenendo quelle in corso
 p.ws=WEAPONS.map((w,i)=>newWS(i,wCnt(i)));bfApply(p)}
// ===== potenziamenti a tempo degli edifici speciali (ospedale, officina, radar, generatore) =====
// p.bf[tipo] = secondi rimasti. L'effetto è quello di una copia in più dell'upgrade SB_TYPES[tipo].up (stessi numeri di UPGRADES).
const upById=id=>UPGRADES.find(u=>u.id==id);
function bfApply(p){const b=p.bf||{},on=k=>b[k]>0;   // ricalcola SOLO le statistiche toccate dai potenziamenti (non tocca armi né ricariche)
 p.rgA=upSum('rgA')>0||on('hos');p.rgG=upMul('rgG')+(on('hos')?upById('ubercore').rgG-1:0);
 p.drG=upSum('drG')+(on('off')?upById('gdr').drG:0);
 p.dcm=1+upSum('dcm')+(on('gen')?upById('ubercore').dcm:0);
 p.dcr=1+upSum('dcr')+(on('gen')?upById('ubercore').dcr:0)}   // velocità di ricarica dell'energia
function sbUse(){const o=SPB.near;if(!o||G.over||G.menu||P.hp<=0||misNoCtl())return;const ty=o.sb,S=SB_TYPES[ty];
 P.bf[ty]=S.t;bfApply(P);if(NET.on)sendLdt();sfx(SFX_LIST.toGrunt,.7);say(S.n+': '+S.e+' per '+S.t+' s')}
function bfTick(rd){if(!P.bf)return;let end=null;   // tempo reale: lo slow motion non allunga i potenziamenti
 for(const ty of SB_BUFF){if(P.bf[ty]>0){P.bf[ty]-=rd;if(P.bf[ty]<=0){P.bf[ty]=0;end=ty}}}
 if(end){bfApply(P);if(NET.on)sendLdt();say(SB_TYPES[end].e+': effetto terminato')}}
function resetPlayer(p){Object.assign(p,{vx:0,vy:0,h:0,mh:0,fa:0,aim:0,air:false,z:0,hp:100,hpMax:100,sp:0,dt:0,da:0,dc:0,mc:0,sw:0,fl:0,dd:0,rs:null,lh:null,sg:0,stl:0,stlT:0,
 bf:{hos:0,off:0,rad:0,gen:0},vid:-1,vk:-1,pas:0,_eq:null,noJet:0});abReset(p);p.ws=WEAPONS.map((w,i)=>newWS(i,wCnt(i)));p.w=p.eq[0];bfApply(p)}
// ===== CASSE BONUS: a terra, le apre (R) il primo giocatore che ci passa sopra a piedi; si sceglie 1 bonus fra BOX_N, tenuto fino a fine partita (BONUS) =====
// le crea solo l'host (boxAdd; per ora il furgone portavalori distrutto, AGsim.js) · rete: bxa (nuova cassa), bxo (il client chiede di aprirla), bxr (cassa tolta), bxc (le scelte al client) · chi entra dopo le riceve col 'welcome'
const BOX={l:[],n:0,near:null,ch:null,k:''};   // l: casse {id, x, y, k tipo} · near: quella a portata del Grunt locale · ch: bonus proposti nella finestra aperta
function bonusReset(){BONUS.length=0;BOX.l=[];BOX.n=0;BOX.near=null;BOX.bo=null;boxHide()}
// edificio con la cassa nascosta (BOX.bo, o.bxb): scelto dal seed fra quelli normali (uguale su tutti i dispositivi) · esterni: un edificio · interni: un ostacolo
// mai edifici di missione, caserme, armerie, edifici speciali, navi, torri del castello, muri o cose indistruttibili, né vicino alla partenza
function boxBldPick(){BOX.bo=null;if(G.tut||!M)return;const R=rng((M.seed^0xB0B0)>>>0),hi=!!M.hi;
 const ok=o=>!o.dead&&!o.ind&&o.t=='b'&&o.hp>0&&isFinite(o.hp)&&!o.sp&&!o.sb&&!o.bar&&!o.vipB&&!o.tg&&!o.rb&&!o.arm&&!o.armB&&!o.lift&&!o.shd&&!o.mil&&!o.aiS&&!o.ctur&&!o.keep&&!o.ava&&dSt(o)>SAFE_R
  &&(hi?o.ty=='prop'&&Math.min(o.w,o.h)>=BOX_PROP[0]&&Math.max(o.w,o.h)<=BOX_PROP[1]:o.ty=='house'&&o.w>=BOX_BLD[0]&&o.h>=BOX_BLD[1]);
 const L=M.obs.filter(ok);if(!L.length)return;const o=L[R()*L.length|0];o.bxb=1;BOX.bo=o}
function boxAdd(x,y,k){if(!authority())return;const b={id:BOX.n++,x:Math.round(x),y:Math.round(y),k:k||'van'};BOX.l.push(b);if(NET.on)bcast({t:'bxa',b});fxSpawn(b.x,b.y,'#ffd23f',14,true,40*US)}
const boxR=()=>BOX_R*US;
function boxTick(){let best=null,bd=boxR();
 if(BOX.l.length&&P.hp>0&&!P.air&&!(P.vid>=0)&&!G.over&&!G.ext&&!G.menu)for(const b of BOX.l){const d=Math.hypot(b.x-P.x,b.y-P.y);if(d<bd){bd=d;best=b}}
 BOX.near=best}
function boxOpen(){const b=BOX.near;if(!b||G.menu||G.over||P.hp<=0||P.air||P.vid>=0)return;if(authority())boxClaim(b.id,NET.id);else send(NET.hostConn,{t:'bxo',id:b.id})}
// host: il primo che la apre la prende (le richieste dopo trovano la cassa già tolta)
function boxClaim(id,pid){const i=BOX.l.findIndex(b=>b.id===id);if(i<0)return;const b=BOX.l[i],q=plById(pid);
 if(!q||q.hp<=0||Math.hypot(q.x-b.x,q.y-b.y)>boxR()*3)return;   // richiesta plausibile (posizione del client vista dall'host)
 BOX.l.splice(i,1);if(NET.on)bcast({t:'bxr',id});sfxAt(SFX_LIST.toGrunt,.7,b.x,b.y,80);
 const c=boxPick();if(pid===NET.id)boxShow(c,b.k);else send(NET.conns[pid],{t:'bxc',c,k:b.k});
 if(NET.on)announce((q.name||'Pilota')+' ha aperto la cassa')}
function boxPick(){const p=BOX_POOL.filter(id=>UPGRADES.some(u=>u.id==id)),o=[];while(o.length<BOX_N&&p.length)o.push(p.splice(Math.random()*p.length|0,1)[0]);return o}
// finestra con i bonus proposti (G.menu = 2: il mech resta fermo, la partita continua) · tasti 1-3, clic o tocco
function boxShow(c,k){if(!c||!c.length)return;BOX.ch=c;BOX.k=k;G.menu=2;md=false;let w=$('boxWin');
 if(!w){w=document.createElement('div');w.id='boxWin';w.style.cssText='position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:60;background:rgba(2,6,14,.55)';document.body.appendChild(w)}
 w.innerHTML='<div style="background:#0a1424;border:2px solid #ffd23f;border-radius:10px;padding:16px 18px;max-width:min(94vw,740px);max-height:92vh;overflow:auto;color:#e8f1ff;text-align:center;font-family:'+UI.F+'">'
  +'<div style="font-weight:bold;font-size:20px;color:#ffd23f;margin-bottom:4px">'+(BOX_TITLE[k]||'CASSA BONUS')+'</div><div style="font-size:13px;opacity:.85;margin-bottom:12px">Scegli un bonus: resta tuo fino a fine partita, in una casella extra</div>'
  +'<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">'+c.map((id,i)=>{const it=itemOf('u:'+id);return '<button data-i="'+i+'" style="flex:1 1 190px;max-width:230px;background:#12233a;border:1px solid #36d6ff;border-radius:8px;color:#e8f1ff;padding:10px;cursor:pointer;font-family:inherit">'
   +upSvg(it,48)+'<div style="font-weight:bold;font-size:15px;margin:6px 0 4px">'+(MOBILE?'':(i+1)+' · ')+it.name+'</div><div style="font-size:11.5px;opacity:.82;line-height:1.3">'+String(it.info).trim()+'</div></button>'}).join('')+'</div></div>';
 for(const bt of w.querySelectorAll('button'))bt.onclick=e=>{e.stopPropagation();boxChoose(+bt.dataset.i)};
 w.style.display='flex'}
function boxHide(){const w=$('boxWin');if(w)w.style.display='none';if(G.menu===2)G.menu=0;BOX.ch=null}
function boxChoose(i){const id=BOX.ch&&BOX.ch[i];if(!id)return;boxHide();bonusAdd('u:'+id);sfx(SFX_LIST.toGrunt,.8);say('Bonus: '+itemOf('u:'+id).name+' fino a fine partita')}
// aggiunge un bonus extra e ricalcola l'equipaggiamento senza toccare munizioni e arma in mano
function bonusAdd(s){BONUS.push(s);const w0=P.w,ws0=P.ws;applyLoadout(P);P.ws=ws0;P.w=P.eq.includes(w0)?w0:P.eq[0];abFit(P);if(NET.on)sendLdt()}
// ===== abilità a copie: tutto passa dalla tabella ABIL (AGconf.js) =====
const abGrow=(old,n)=>Array.from({length:Math.max(0,n|0)},(_,i)=>(old&&old[i])||0);   // nuova lunghezza, ricariche in corso mantenute
function abFit(q){for(const A of ABIL)q[A.a]=abGrow(q[A.a],q[A.n])}            // ogni elenco di ricariche lungo quanto le copie equipaggiate
function abReset(q){for(const A of ABIL)q[A.a]=abGrow(null,q[A.n])}             // tutte cariche
const abCounts=p=>ABIL.map(A=>p[A.n]|0);                                         // copie in ordine di tabella: viaggiano in 'hello' e 'ldt'
function abSetCounts(q,a){if(!Array.isArray(a))a=[];ABIL.forEach((A,i)=>{q[A.n]=clamp(+a[i]||0,0,NET_COPIE)});abFit(q)}   // host: copie dichiarate dal client (con tetto)
// ricariche: own = 'host' o 'pl' (vedi ABIL) · rt = 1 solo quelle in tempo reale
function abTick(q,dt,own,rt){for(const A of ABIL){if(A.own!==own||!A.rt!==!rt)continue;const L=q[A.a];if(L)for(let i=0;i<L.length;i++)if(L[i]>0)L[i]=Math.max(0,L[i]-dt)}}
const abPack=q=>ABIL_HOST.map(A=>(q[A.a]||[]).map(t=>Math.round(t*10)/10));     // snapshot: solo le ricariche decise dall'host
function abUnpack(q,a){if(!Array.isArray(a))return;ABIL_HOST.forEach((A,i)=>{if(Array.isArray(a[i]))q[A.a]=a[i]})}
P=newPlayer(0,0,'Pilota');P.eq=[W_MG];applyLoadout(P);resetPlayer(P);
// ===== colori di fazione delle AI =====
// colori usati dai giocatori in partita (host/singolo + client connessi)
function plCols(){const s=[P.ci|0];for(const k in others){const q=others[k];if(q&&q.ci!=null)s.push(q.ci|0)}return s}
// AI nemica: colore a caso, prima fra quelli NON scelti dai giocatori (blu compreso); se i giocatori li hanno presi tutti, uno qualsiasi. ex = colore da non usare (l'altra AI)
function pickAiCi(ex){const used=new Set(plCols()),all=COLS.map((_,i)=>i);if(ex!=null)used.add(ex);
 let pool=all.filter(i=>!used.has(i));if(!pool.length)pool=all.filter(i=>i!==ex);
 return pool[Math.random()*pool.length|0]}
// versus: un colore per squadra, per giocatori e AI. Attacco = colore del primo giocatore dell'attacco, difesa = del primo giocatore della difesa (diverso da quello dell'attacco)
// squadra senza giocatori (o colore già preso dall'altra): il primo colore libero · decide l'host (anche quando entra qualcuno), ai client arriva con lo snapshot (ac, al)
// versus, client: riquadro "Scegli la squadra" mentre carica (n = giocatori già nelle due squadre) · senza scelta entro VS_TEAM_T s: la squadra con meno giocatori
function vsTeamPick(n){let b=document.getElementById('vsPick');if(b)b.remove();b=document.createElement('div');b.id='vsPick';
 b.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99999;background:rgba(10,16,24,.94);border:1px solid #3a6a8a;border-radius:10px;padding:18px 22px;color:#e8eef4;font:600 15px system-ui,sans-serif;text-align:center;min-width:300px;box-shadow:0 8px 30px rgba(0,0,0,.6)';
 const nm=t=>{try{return vsName(t)}catch(e){return t?'DIFESA':'ATTACCO'}},auto=n[1]<n[0]?1:0;let left=VS_TEAM_T,done=false;
 b.innerHTML='<div style="font-size:17px;margin-bottom:12px">Scegli la squadra</div>'+[0,1].map(t=>'<button data-t="'+t+'" style="margin:4px 6px;padding:10px 16px;font:700 14px system-ui,sans-serif;border-radius:7px;border:1px solid '+(t?'#ffb35a':'#7dd3ff')+';background:#16202b;color:'+(t?'#ffb35a':'#7dd3ff')+';cursor:pointer">'+nm(t)+'<br><span style="font-weight:400;font-size:12px;color:#aab">'+n[t]+' giocator'+(n[t]==1?'e':'i')+'</span></button>').join('')+'<div id="vsPickT" style="margin-top:10px;font:400 12px system-ui,sans-serif;color:#9aa"></div>';
 for(const ev of['pointerdown','mousedown','touchstart','click'])b.addEventListener(ev,e=>e.stopPropagation());   // i clic sul riquadro non arrivano al gioco
 document.body.appendChild(b);
 const pick=t=>{if(done)return;done=true;clearInterval(iv);b.remove();P.tm=t?1:0;if(NET.hostConn)send(NET.hostConn,{t:'tm',v:P.tm})};
 b.querySelectorAll('button').forEach(e=>e.onclick=ev=>{ev.stopPropagation();pick(+e.dataset.t)});
 const tx=()=>{const e=document.getElementById('vsPickT');if(e)e.textContent='Tra '+left+' s: '+nm(auto)+' (meno giocatori)'};tx();
 const iv=setInterval(()=>{left--;if(left<=0)pick(auto);else tx()},1000)}
function vsColors(){const L=[P,...Object.values(others)].filter(Boolean).sort((a,b)=>a.id-b.id),c0=q=>q===P?myCi:q.ci0!=null?q.ci0:q.ci|0,   // c0: colore scelto nella lobby
  A=L.filter(q=>!pSide(q)).map(c0),D=L.filter(q=>pSide(q)===1).map(c0),free=ex=>COLS.map((_,i)=>i).find(i=>!ex.includes(i));
 const a=A.length?A[0]:free(D),d=D.find(c=>c!==a)??free([a,...A]);G.alCi=a;G.aiCi=d;vsCiTick()}
// versus: ogni giocatore si colora con la sua squadra (a ogni fotogramma: la squadra o i colori possono cambiare, il colore scelto resta in myCi / q.ci0)
function vsCiTick(){if(G.alCi==null||G.aiCi==null)return;for(const q of[P,...Object.values(others)])if(q)q.ci=pSide(q)?G.aiCi:G.alCi}
// AI alleata: il colore di uno dei giocatori, a caso
function pickAlCi(){const s=plCols();return s[Math.random()*s.length|0]}
// jet della portaerei: colore diverso dall'AI nemica (e, se possibile, anche dall'alleata); deriva dal seed della mappa, così host e client lo calcolano uguale
function nvCi(){const all=COLS.map((_,i)=>i);let p=all.filter(i=>i!==G.aiCi&&i!==G.alCi);if(!p.length)p=all.filter(i=>i!==G.aiCi);
 return p[Math.floor(hs(M?M.seed:1,77,3)*p.length)]}
// sceglie i colori delle due AI all'inizio di ogni partita (deathmatch escluso: lì ogni bot ha il suo)
// in campagna li sceglie UNA volta (nemica prima, alleata diversa dalla nemica) e li tiene per tutti i capitoli
function aiColors(){if(G.mode==1)return;if(G.vs){vsColors();return}
 if(CAMP.on){const C=CAMP;
  if(C.ac==null||C.al==null||C.ac===C.al){C.ac=pickAiCi();const all=COLS.map((_,i)=>i).filter(i=>i!==C.ac);C.al=all[Math.random()*all.length|0];campSave()}
  G.aiCi=C.ac;G.alCi=C.al;return}
 G.aiCi=pickAiCi();G.alCi=pickAlCi()}
// ===== nuova partita (stesso codice per singolo, host e client: la mappa deriva dal seed) =====
// la creazione della partita (mappa, missione, civili, mezzi...) usa la matematica deterministica (detMath in AGworld.js): stessi dati su ogni browser
// METEO, uguale per tutte le grafiche (sci-fi, fantasy, moderna): lo decide solo l'host, viaggia in rete con welcome/init, e la grafica scelta da ognuno lo mostra e basta.
// Regola unica: è giorno solo con "Giorno" (WX.day); con notte, pioggia, neve e tempesta di sabbia è buio con le luci accese, in ogni ambiente all'aperto. Gli interni non hanno né giorno né notte
const WX_P=[.35,.22,.12,.06,.25];   // meteo casuale: probabilità di notte, pioggia, neve, tempesta di sabbia, giorno (stesso ordine della tendina; somma 1)
// il meteo che la mappa può avere: fuori dalla Città niente pioggia né neve, sabbia solo su Marte (5), interni niente · uguale su host e client
function wxFix(){const T=THEMES[G.th];if(!G.th)return;WX.rain=WX.snow=0;if(G.th!==5)WX.sand=0;if(T&&T.in)WX.day=0}
function startGame(seed,isClient){detMath(true);try{startGame0(seed,isClient);G.mh=mapHash();G.ch=civHash()}finally{detMath(false)}}   // G.mh, G.ch: impronte di mappa e civili appena creati (netCheck in AGnet.js)
function startGame0(seed,isClient){
 bonusReset();   // bonus extra e casse: valgono solo per la partita in corso
 scReset();      // scenette (AGveh.js)
 if(G.tut&&!isClient){seed=TUT_SEED;G.theme=0;G.profile=TUT_PROF;G.weatherMode=0;G.diff=1;G.sel=TUT_ID}   // tutorial: mappa, ambiente, densità, meteo e difficoltà sempre uguali (AGtut.js)
 G.seed=seed;G.noBg=0;G.over=0;G.ot=0;G.mh=0;G.mhk=0;G.mht=null;G.overMsg='';G.msg='';G.msgT=0;G.fog=1;G.t=0;G.ext=0;G.extV=0;G.deathT=0;for(const d of MIS)if(d&&d.reset)d.reset();SLOW.t=0;SLOW.own=-1;SLOW.f=0;SLOW.cds.fill(0);
 playBgm(); // <-- Avvia la musica di sottofondo
 // METEO: se il giocatore ha scelto "Casuale" (-1), viene derivato dal seed in modo deterministico
 // (host e client calcolerebbero lo stesso valore; il client, in realtà, lo riceve già dall'host via welcome).
 // Con isClient=true non tocchiamo WX: è già stato impostato da Handlers.welcome (0 notte / 1 pioggia / 2 neve / 3 sabbia / 4 giorno).
 if(!isClient){
  G.th=thResolve(seed);   // tema della partita (thResolve in AGmap.js); il client lo riceve con welcome/init
  const wm=(G.weatherMode==null?-1:G.weatherMode);
  if(wm===-1){
   const R=rng((seed^0xC0FFEE)>>>0),v=R();
   const P1=WX_P[1],P2=P1+WX_P[2],P3=P2+WX_P[3],P4=P3+WX_P[4];
   WX.rain=v<P1?1:0;                                  // pioggia
   WX.snow=(!WX.rain&&v<P2)?1:0;                      // neve
   WX.sand=(!WX.rain&&!WX.snow&&v<P3)?1:0;            // tempesta di sabbia
   WX.day=(!WX.rain&&!WX.snow&&!WX.sand&&v<P4)?1:0;   // giorno; il resto → notte
   if(G.th&&!(G.th===5&&WX.sand))WX.day=R()<WX_P[4]/(WX_P[0]+WX_P[4])?1:0;   // ambienti senza pioggia né neve: solo notte o giorno, nella stessa proporzione
  }else{
   WX.rain=wm===1?1:0;WX.snow=wm===2?1:0;WX.sand=wm===3?1:0;WX.day=wm===4?1:0;
  }
 }
 // Audio meteo: pioggia e tempesta di sabbia partono se attive, si fermano altrimenti (host e client)
 wxFix();
 scaleSet(!!(THEMES[G.th]&&THEMES[G.th].in));   // esterni: unità rimpicciolite (mondo più grande) · interni: come sono (AGconf.js)
 if(WX.rain)rainLoopStart();else rainLoopStop();
 if(WX.sand)windLoopStart();else windLoopStop();
 if(!isClient)aiColors();                                     // colori delle AI: li sceglie solo chi simula (singolo o host)
 else if(CAMP.on&&CAMP.ac!=null){G.aiCi=CAMP.ac;G.alCi=CAMP.al}   // client in campagna: subito i colori della campagna (poi arrivano anche con lo snapshot)
 
 // MISSIONE VOLUTA (G.want): scelta dal giocatore, dalla campagna o, se "Casuale", estratta UNA volta dal seed (host e client ottengono la stessa).
 // Da qui in poi la missione non cambia più: è la mappa che si adatta (il ciclo qui sotto cambia seme finché la missione è realizzabile).
 G.want=G.tut?TUT_ID:G.mode==1?-1:G.sel>0?G.sel:G.sel<0?-1:misTh(G.th)?misTh(G.th)[rng((seed^0x5EA11)>>>0)()*misTh(G.th).length|0]:1+(rng((seed^0x5EA11)>>>0)()*MIS_N|0);
 G.want=thMission(seed,G.want);   // una missione impossibile in questo ambiente diventa una adatta
 if(G.vs&&VS_NO.includes(G.want)){const L=(misTh(G.th)||Array.from({length:MIS_N},(_,i)=>i+1)).filter(k=>!VS_NO.includes(k));G.want=L.length?L[rng((seed^0x5EA12)>>>0)()*L.length|0]:1}   // versus: mai le missioni escluse (VS_NO)
 // LOOP: se la mappa creata non può ospitare la missione scelta, cambia seme e riprova all'istante (fino a 50 volte)
 let attempt = 0, currentSeed = seed;
 while (attempt < 50) {
  genMap(currentSeed);
  missionStatic();
  if (G.want <= 0 || G.mt === G.want) break;
  attempt++;
  currentSeed = (seed + attempt * 12345) >>> 0;
 }
 
 holoInit();   // proiettori di ologrammi: dal seed, uguali su tutti i client (AGart.js)
 civInit();skyInit();blmInit();armInit();boxBldPick();shipInit();vehInit();chunkReset();wetReset();duskReset();
 units=[];bullets=[];slashes=[];fxP.length=0;smokes=[];NUKES=[];BURN_REM.length=0;
 CRAT.length=0;FOAM.length=0;PRINTS.length=0;RINGS.length=0;DSH.length=0;   // crateri (anche quello nucleare), schiuma, impronte, anelli d'urto e scie: appartengono alla mappa precedente
 dirtyObs.clear();NET.rm=[];NET.sq=[];NET.cq=[];NET.cv=[];NET.lastN=-1;NET.fk=0;PQ.length=0;MS={t:0,st:0,al:null};
 campClampLoadout();applyLoadout(P);   // garantisce che le copie delle abilità (ABIL) siano coerenti con il loadout, qualunque sia il percorso d'avvio
 resetPlayer(P);P.kills=0;P.out=0;P.inv=0;VS.l=[VS_LIVES,VS_LIVES];const[x,y]=G.mode==1&&!isClient?dmPoint():spawnAt(NET.id);P.x=x;P.y=y;P.id=NET.id;
 for(const k in others){const q=others[k];q.hp=100;q.kills=0;q.dd=0;q.rs=null;q.out=0;q.inv=0;q.stl=0;q.stlT=0;q.vid=-1;q.vk=-1;q.pas=0;q.air=false;q.z=0;if(!isClient){const s=G.mode==1?dmPoint():spawnAt(q.id);q.x=q.tx=s[0];q.y=q.ty=s[1];send(NET.conns[q.id],{t:'rs',x:s[0],y:s[1]})}}
 if(!isClient){if(G.mode==1){dmInit();for(const k in others)dmEnsure('p'+k,others[k].name)}else{populate();missionSpawn();campSpawn();if(G.vs)vsSetup()}}   // vsSetup: versus, punti di rinascita e AI divisa (AGmis.js) · campSpawn: alleati e cacciatore della campagna (AGmis.js)
 else if(G.mode!=1)missionClientInit();else DM.sc={};
 camReset();mx=W/2;my=H/2;dsStart();bakeStart();campOnStart();if(G.tut)$('bCfgLoading').style.display='none'}   // tutorial: l'equipaggiamento lo decide il tutorial (niente Configura durante il caricamento)
const newSeed=()=>Math.floor(Math.random()*1e5);
// seed scelto dal giocatore: un numero da 0 a 99999 scritto nella casella del codice della lobby (vale per Gioca offline e Crea partita online) · altrimenti null
const userSeed=()=>{const v=($('lobCode')&&$('lobCode').value||'').trim();return /^\d{1,5}$/.test(v)?+v:null};
// ===== fine missione → menu principale (tasto "indietro", S di default; su touch il pulsante MENU) =====
// in rete: l'host avvisa i client (tornano anche loro al menu), il client lascia la partita; la configurazione della lobby resta quella di prima
const menuKey=()=>(KEYBIND.down&&KEYBIND.down.k)||'KeyS';
const MENU_HOLD=2;   // secondi in cui il tasto "indietro" va tenuto premuto, a fine partita, per tornare al menu principale (niente uscite per errore)
const menuBtn=()=>({x:W/2,y:H-64,w:240,h:46});   // pulsante MENU di fine missione (touch): stessa misura per disegno e tocco
const menuBtnHit=(x,y)=>{const b=menuBtn();return Math.abs(x-b.x)<=b.w/2&&Math.abs(y-b.y)<=b.h/2};
function toMenu(){if(!G.started)return;
 if(G.tut)tutEnd();   // tutorial: torna l'equipaggiamento che il giocatore aveva prima (AGtut.js)
 if(NET.on){const pe=NET.peer;if(NET.host)bcast({t:'bye'});
  NET.on=false;NET.host=false;NET.lastHost=0;NET.peer=null;NET.hostConn=null;NET.conns={};NET.id=0;
  for(const k in others)delete others[k];
  const sw=NET.sv;NET.sv=null;setTimeout(()=>{try{if(pe)pe.destroy()}catch(_){}try{if(sw){sw.onclose=null;sw.close()}}catch(_){}},300)}   // un attimo di tempo perché il 'bye' arrivi (anche sul server locale)
 G.started=false;G.over=0;G.ot=0;G.menu=0;md=false;TOUCH.af=false;TOUCH.aim.id=null;TOUCH.aim.active=false;TOUCH.left.id=null;TOUCH.left.active=false;TOUCH.pinch=null;
 for(const a in KB)KB[a]=0;for(const k in K)K[k]=0;
 if(typeof chunkReset==='function')chunkReset();
 showLobby('')}
function restartGame(){if(NET.on&&!NET.host)return;const s=CAMP.on?campNext():newSeed();if(NET.on)bcast({t:'ld'});startGame(s,false);if(NET.on){bcast({t:'init',seed:s,mis:G.sel,diff:G.diff,mode:G.mode,vs:G.vs|0,duel:G.duel,prof:G.profile,th:G.th,wx:WX.rain?1:WX.snow?2:WX.sand?3:WX.day?4:0,camp:campPack(),mh:G.mh,ch:G.ch});for(const k in others)others[k].ldg=1;
  if(G.vs)for(const k in others){const q=others[k];if(pSide(q)===1)send(NET.conns[k],{t:'rs',x:q.x,y:q.y})}}}   // versus: dopo 'init' (che rimette tutti alla partenza) la difesa torna ai suoi punti

// ===== Abilità del giocatore (upgrade attivi) =====
let GRN_RANGE=WEAPONS[W_GRN].range;const SMK_LIFE=30,SMK_B=[400,200,40];let[SMK_RANGE,SMK_R,SMK_HIDE]=SMK_B;   // fumogeno: SMK_B = [lancio, raggio della nuvola, distanza a cui ci si vede comunque] in px alla scala degli interni · scaleSetLate li adatta alla mappa (all'aperto la metà)
let NUKE_RADIUS=WEAPONS[W_NUK].ex;const NUKE_DELAY=3,NUKE_DMG=WEAPONS[W_NUK].dmg;
// scala delle unità (scaleSet in AGconf.js): i valori di questo file e degli altri caricati dopo AGconf.js
function scaleSetLate(u){GRN_RANGE=WEAPONS[W_GRN].range;NUKE_RADIUS=WEAPONS[W_NUK].ex;[SMK_RANGE,SMK_R,SMK_HIDE]=SMK_B.map(v=>v*u);FXS=30*u;VEH_GRUNT_T.r=PR_GRUNT/VEH_COL;civScale()}   // raggio e danno dell'arma Attacco nucleare

function throwTurret(){
 if(G.over||G.ext||P.hp<=0||P.air)return;
 if(!P.turn){say('Nessuna torretta equipaggiata');return}
 const myTurrets=units.filter(u=>u.plTurret&&u.owner===P.id&&!u.dead);
 if(myTurrets.length>=P.turn){say('Hai già tutte le torrette in campo');return}
 const i=P.turs.findIndex(t=>t<=0);
 if(i<0){say('Torretta non carica');return}
 const tx=P.x+Math.cos(P.fa)*80*US,ty=P.y+Math.sin(P.fa)*80*US;   /* distanze in scala */
 if(inWater(tx,ty,20*US)||!clearAt(tx,ty,20*US)){say('Posizione non valida');return}
 P.turs[i]=ABIL_CD.turret;
 if(NET.on&&!NET.host){send(NET.hostConn,{t:'ptur',x:tx,y:ty,a:P.fa});return}
 const t=spawnPlayerTurret(P.id,tx,ty,P.fa);
 if(NET.on)bcast({t:'ptur',id:P.id,uid:t.id,x:tx,y:ty,a:P.fa});   // uid: i client la creano con lo stesso id dell'host
}
function throwWingman(){
 if(G.over||G.ext||P.hp<=0||P.air)return;
 if(!P.wmg){say('Nessun wingman equipaggiato');return}
 const myWings=units.filter(u=>u.plWingman&&u.owner===P.id&&!u.dead);
 if(myWings.filter(u=>!u.pri).length>=P.wmg){say('Hai già tutti i wingman in campo');return}   // i prigionieri liberati non contano
 const i=P.wmgs.findIndex(t=>t<=0);
 if(i<0){say('Wingman non carico');return}
 // Punto di spawn: 60 px dietro al mech, lungo la direzione di mira
 const sx=P.x-Math.cos(P.fa)*60*US, sy=P.y-Math.sin(P.fa)*60*US;   /* distanze in scala */
 if(inWater(sx,sy,20*US)||!clearAt(sx,sy,20*US)){say('Posizione non valida');return}
 P.wmgs[i]=ABIL_CD.wingman;
 if(NET.on&&!NET.host){send(NET.hostConn,{t:'pwmg',x:sx,y:sy,a:P.fa});return}
 const w=spawnWingman(P.id,sx,sy,P.fa);
 if(NET.on)bcast({t:'pwmg',id:P.id,uid:w.id,x:sx,y:sy,a:P.fa});
}
function spawnPlayerTurret(owner,x,y,a){
 const u=mkUnit(UK_TUR,x,y,-1);
 u.sec=vsSec(owner);u.plTurret=1;u.owner=owner;
 u.hp=u.mhp=200;u.ar=2;u.th=u.h=a;
 if(u.bw!=null){u.bw=null;u.ws=newWS(W_MG)}
 fxSpawn(x,y,'#3fd05a',16,true,40*US);sfxAt(SFX_LIST.toGrunt,.6,x,y,60);
 return u;
}
// Wingman: mech alleato (k=1) che segue il giocatore. Usa la mitraglia, ha corazza 2.
// "sec=1" lo rende immune alla reazione dei nemici alleati e lo esclude dai target delle
// altre unità sec (torrette in missione 9). È il giocatore stesso a poterlo colpire.

const wingCi=o=>{const q=(o==null||o===NET.id)?P:others[o];return q?q.ci:null};   // colore del proprietario del wingman

function spawnWingman(owner,x,y,a){
 const u=mkUnit(UK_MECH,x,y,-1);
 u.sec=vsSec(owner);u.plWingman=1;u.owner=owner;u.ci=wingCi(owner);
 {const q=owner===NET.id?P:others[owner];if(q&&q.mi!=null)u.mi=q.mi}   // stesso modello di Grunt di chi lo ha generato
 u.hp=u.mhp=180;u.ar=2;u.th=u.h=a;
 u.st=2;u.aimT=999;   // nessun tempo di reazione né di mira per un alleato
 u.bl=3;u.bp=0;
 u.rr=16;                    // raggio di push usato da vipMove (Mech: pr=18, -2 come vipMove)
 u.path=null;u.pi=0;u.pt=0;u.stk=0;u.sk=0;u.tc=0;u.lx=u.x;u.ly=u.y;u.gh=0;   // stato di vipMove azzerato
 if(u.bw!=null){u.bw=null;u.ws=newWS(W_MG);u.hold=null}
 u.burst=WING.burst;u.pause=WING.pause;u.lead=WING.lead;u.err=WING.err;
 fxSpawn(x,y,'#ffd23f',16,true,40*US);sfxAt(SFX_LIST.toGrunt,.6,x,y,60);
 return u;
}
// Variante per i client in rete: usa l'id assegnato dall'host per evitare doppioni
// (lo snapshot successivo troverà l'unità già presente e la aggiornerà invece di ricrearla).
function spawnWingmanFromNet(uid,owner,x,y,a){
 let u=units.find(v=>v.id===uid);   // già arrivato con uno snapshot completo: diventa il wingman (niente doppioni)
 const oq=owner===NET.id?P:others[owner],omi=oq&&oq.mi!=null?oq.mi:null;   // modello di Grunt del proprietario
 if(u){u.sec=vsSec(owner);u.plWingman=1;u.owner=owner;u.ci=wingCi(owner);if(omi!=null)u.mi=omi;return u}
 u=mkUnit(UK_MECH,x,y,-1);
 u.id=uid;u.tx=x;u.ty=y;   // il client muove le unità verso tx,ty: senza, la posizione diventerebbe NaN e il wingman sparirebbe
 u.sec=vsSec(owner);u.plWingman=1;u.owner=owner;u.ci=wingCi(owner);if(omi!=null)u.mi=omi;
 u.hp=u.mhp=180;u.ar=2;u.th=u.h=a;
 u.st=2;u.aimT=999;
 u.bl=3;u.bp=0;
 u.rr=16;
 u.path=null;u.pi=0;u.pt=0;u.stk=0;u.sk=0;u.tc=0;u.lx=u.x;u.ly=u.y;u.gh=0;
 if(u.bw!=null){u.bw=null;u.ws=newWS(W_MG);u.hold=null}
 fxSpawn(x,y,'#ffd23f',16,true,40*US);sfxAt(SFX_LIST.toGrunt,.6,x,y,60);
 return u;
}

// upgrade tolto dalla configurazione: i wingman e le torrette del giocatore id oltre le copie equipaggiate (q.wmg, q.turn) spariscono (prima i più recenti)
// li toglie solo chi simula (singolo o host); i client li fanno sparire con il messaggio 'gone' · prigionieri liberati e alleati della campagna (pri) non contano
function abTrimUnits(id,q){if(!authority()||!q)return;const ids=[];
 for(const[f,n]of[['plWingman',q.wmg|0],['plTurret',q.turn|0]]){const L=units.filter(u=>u[f]&&u.owner===id&&!u.dead&&!u.pri);
  for(const u of L.slice(n)){ids.push(u.id);fxSpawn(u.x,u.y,'#ffd23f',12,true,30*US)}}
 if(!ids.length)return;units=units.filter(u=>!ids.includes(u.id));if(NET.on)bcast({t:'gone',l:ids})}

function spawnGrenade(owner,sx,sy,tx,ty){
 const dx=tx-sx,dy=ty-sy,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx),speed=450;
 // life = tempo di volo fino al punto target. Una volta arrivato, il proiettile si ferma
 // (vedi bulletsStep) e resta in attesa dell'innesco.
 const life=Math.min(10,d/speed+.02);
 // stessa arma del lanciarazzi: raggio di esplosione e cratere identici a un missile,
 // ma con 4× il danno (90 × 4 = 360).
 const MW=WEAPONS[W_RKT];
 const b={x:sx,y:sy,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
  life,w:W_RKT,o:owner,fly:0,tz:-1,sm:1,
  dmg:MW.dmg*5, ex:MW.ex, pierce:0,
  fuse:EXPL_FUSE,       // innesco di sicurezza: esplode comunque dopo EXPL_FUSE s
  detect:0};     // accumulo di "nemico nel raggio" (esplode a 0.5 s)
 addBullet(b,true);sfxAt(SND_PLASMA,GREN_VOL,sx,sy,40);
}

function throwSmoke(){
 if(G.over||G.ext||P.hp<=0)return;
 if(!P.smk){say('Nessun fumogeno equipaggiato');return}
 const i=P.smks.findIndex(t=>t<=0);
 if(i<0){say('Fumogeno non carico');return}
 const tx=mx/zoom+camX,ty=my/zoom+camY;
 const d=Math.hypot(tx-P.x,ty-P.y);
 if(d>SMK_RANGE){say('Troppo lontano (max '+hudNum(SMK_RANGE)+'px)');return}
 P.smks[i]=ABIL_CD.smoke;
 if(NET.on&&!NET.host){send(NET.hostConn,{t:'smk',x:tx,y:ty});return}
 spawnSmoke(tx,ty);
 if(NET.on)bcast({t:'smk',id:P.id,x:tx,y:ty});
}
function spawnSmoke(x,y){
 smokes.push({x,y,r:SMK_R,t:0,life:SMK_LIFE});
 fxSpawn(x,y,'#b8b8b8',20,true,50);sfxAt(SFX_LIST.crash,.5,x,y,60);
}

function throwSlow(){
 if(G.over||G.ext||P.hp<=0)return;
 const i=SLOW.cds.findIndex(t=>t<=0);
 if(i<0){say('Slow motion non carico ('+Math.ceil(Math.min(...SLOW.cds))+' s)');return}   // mostra il tempo della copia più vicina a ricaricarsi
 SLOW.cds[i]=SLOW_CD;
 if(NET.on&&!NET.host){send(NET.hostConn,{t:'slw'});return}   // client: attende l'eco dell'host
 slowStart(NET.id);
 if(NET.on)bcast({t:'slw',id:NET.id});
}
// ===== stealth: attivazione manuale, effetto a tempo =====
// q.stl = 1 mentre l'effetto è attivo (lo leggono il disegno, l'AI e lo snapshot) · q.stlT = secondi rimasti · P.stls = ricariche locali, una per copia
function stlOn(q){q.stl=1;q.stlT=STL_T}
// Agilità Grunt: Grunt a piedi (non Air, non a bordo) dentro l'acqua → stealth finché ci resta
const waterStl=q=>!!(q.gag&&!q.air&&!(q.vid>=0)&&q.hp>0&&!onBridge(q.x,q.y)&&inWater(q.x,q.y,0));
function throwStealth(){
 if(G.over||G.ext||P.hp<=0)return;
 if(!P.stn){say('Nessuno stealth equipaggiato');return}
 const i=P.stls.findIndex(t=>t<=0);
 if(i<0){say('Stealth non carico ('+Math.ceil(Math.min(...P.stls))+' s)');return}
 P.stls[i]=STL_T+STL_CD;   // la ricarica di STL_CD secondi parte quando l'effetto finisce
 stlOn(P);sfx(SFX_LIST.toGrunt,.6);say('Stealth attivo per '+STL_T+' s');
 if(NET.on&&!NET.host)send(NET.hostConn,{t:'stl'});   // l'host tiene il suo timer per l'AI e lo propaga a tutti con lo snapshot
}
function stlTick(rd){   // tempo reale: lo slow motion non allunga lo stealth
 abTick(P,rd,'pl',1);   // ricarica dello stealth (in tempo reale)
 const L=[P];if(NET.on&&NET.host)for(const k in others)L.push(others[k]);
 for(const q of L){
  if(q.stlT>0){q.stlT-=rd;if(q.stlT<=0){q.stlT=0;if(q===P)say('Stealth terminato')}}
  q.stw=waterStl(q)?1:0;                     // stealth dell'acqua (Agilità Grunt)
  q.stl=(q.stlT>0||q.stw)?1:0}               // effetto visto da AI, disegno e snapshot: abilità attiva oppure in acqua
}

// ===== azioni del giocatore =====
function toggleMode(){const p=P;if(G.over||G.ext||p.sw>0||p.hp<=0||misNoCtl())return;
 if(p.vid>=0){const T=VEH_T[p.vk];
  if(T.hov&&!p.pas){if(p.air&&M.VD&&!M.hi&&xVoid(p.x,p.y,T.r)){say('Sotto di te c’è il vuoto: scendi sopra una piattaforma');return}   // stazione orbitale
   p.air=!p.air;p.z=p.air?1:0;p.h=p.mh;p.sw=.6;sfx(p.air?SFX_LIST.toAir:SFX_LIST.toGrunt,.7);say(T.n+(p.air?': in quota':': a raso terra'));return}
  if(T.hvb&&!p.pas){   // moto: decolla (si guida come il jet) o atterra (di nuovo su ruote)
   if(p.air){if(M.VD&&!M.hi&&xVoid(p.x,p.y,T.r)){say('Sotto di te c’è il vuoto: scendi sopra una piattaforma');return}
    if(!onBridge(p.x,p.y)&&inWater(p.x,p.y,T.r)){say('Non puoi atterrare in acqua');return}
    p.air=false;p.z=0;p.mh=p.h}else{p.air=true;p.z=1;p.h=p.mh}
   p.sw=.6;sfx(p.air?SFX_LIST.toAir:SFX_LIST.toGrunt,.7);say(p.air?'Moto in volo':'Moto a terra');return}   // dropship: cambia quota (i passeggeri la seguono in vehPasTick, gli altri la ricevono con 'st')
  say('Sei a bordo: '+kbLabel(KEYBIND.veh)+' per scendere');return}
 if(p.noJet&&!p.air){say('Niente jetpack: equipaggiati in un’armeria');return}   // Evasione: il jetpack torna aprendo il menu di un'armeria
 if(p.air&&M.VD&&!M.hi&&xVoid(p.x,p.y,PR_PUSH)){say('Sotto di te c’è il vuoto: atterra su una piattaforma');return}   // stazione orbitale: il Grunt non scende nel vuoto
 if(p.dc>DASH_CD*(p.dcm-1)){say('Energia insufficiente');return}
 if(p.air){p.air=false;p.z=0;p.mh=p.h;sfx(SFX_LIST.toGrunt,.7)}else{p.air=true;p.z=1;p.dt=0;p.h=p.mh;p.sp=Math.max(Math.hypot(p.vx,p.vy),120);sfx(SFX_LIST.toAir,.7)}
 p.dc+=DASH_CD;p.sw=.6}
function dash(){const p=P,x=(KB.right?1:0)-(KB.left?1:0),y=(KB.down?1:0)-(KB.up?1:0);if(G.over||G.ext||p.air||p.vid>=0||p.hp<=0||p.dc>DASH_CD*(p.dcm-1)||misNoCtl())return;   // a bordo: Shift è il turbo (vedi vehMove)
 let ax=x,ay=y;
 if(MOVE_MODE===1 && (ax||ay)){const ca=Math.cos(p.aim),sa=Math.sin(p.aim),fwd=-ay,rt=ax;ax=fwd*ca-rt*sa;ay=fwd*sa+rt*ca}
 p.da=(ax||ay)?Math.atan2(ay,ax):p.mh;p.dt=DASH_T;p.dc+=DASH_CD;sfx(SFX_LIST.toAir,.6)}   // suono dello scatto (sfx-airdrop.mp3); gli altri giocatori lo sentono da dashFx (AGrender.js)
function melee(){const p=P,bk=p.vid>=0&&VEH_T[p.vk].bike,VT=p.vid>=0&&!p.pas&&!bk?VEH_T[p.vk]:null;if(G.over||G.ext||G.baking||!G.started||p.mc>0||p.hp<=0||(p.vid>=0&&!bk&&!(VT&&VT.mel))||misNoCtl())return;   // in moto (guidatore e passeggero): la lama del Grunt   // a bordo: solo i mezzi con la pala (escavatore), e solo chi guida
 if(p.dc>DASH_CD*(p.dcm-MELEE_COST)){say('Energia insufficiente');return}
 const a=Math.atan2(my/zoom+camY-p.y,mx/zoom+camX-p.x);
 const sc=VT?VT.melR*vehDrawScale(VT)/US:p.air?1:MECH_SCALE;   // mech Grunt al 75% → fendente al 75% (in Air resta pieno) · mezzi con mischia (escavatore, Colosso): portata in scala col disegno (all'aperto ×VK, negli interni ×2)
 p.mc=MELEE_CD;p.dc=Math.min(DASH_CD*p.dcm,p.dc+DASH_CD*MELEE_COST);
 const pb=p.mlm>1&&!VT?1:0;   // Plasmablade equipaggiata (non sulla pala dell'escavatore)
 const sl={id:NET.id,a,t:0,life:.22,hit:new Set(),n:0,sc,pb};slashes.push(sl);p.lastSl=sl;sfx(SFX_LIST.melee,.8);   // lastSl: per il rimborso deciso dall'host ('prf')
 if(authority()){if(NET.on)bcast({t:'sl',id:NET.id,a,sc,pb})}
 else send(NET.hostConn,{t:'melee',x:p.x,y:p.y,a,z:p.z,sc})}
function reload(){const p=P,w=WEAPONS[p.w],ws=p.ws[p.w];if(!G.over&&ws.rl<=0&&ws.a<(ws.m||w.mag)){ws.rl=Math.max(.05,w.reload*(p.air||w.abil?1:p.rlm));sfx(SFX_LIST.reload,.7)}}
function flameShot(p,a,w,A){w={...w,range:w.range*plRng(p)};flameFx(p.x,p.y,a,w,gruntMuzzle(p),p.z);   // gittata del Radar eyes
 if(A){flameHit(p.x,p.y,a,p.z,{...w,dmg:w.dmg+dmxB(p.dmx,w)},p.id);if(NET.on)bcast({t:'fl',id:NET.id,p:flPack(p.x,p.y,a)})}
 else{send(NET.hostConn,{t:'fl',p:flPack(p.x,p.y,a)});flameHit(p.x,p.y,a,p.z,w,p.id,true)}}   // dry: il client tiratore marca il burn localmente
// Missili guidati: nemico visibile più vicino al mirino, entro la gittata e il cono di aggancio davanti alla mira a · restituisce l'id (-1 = nessuno)
function homPick(p,a,w){const cx=mx/zoom+camX,cy=my/zoom+camY,R=w.range*plRng(p),R2=R*R;let best=-1,bd=1e18;
 const ok=e=>{const dx=e.x-p.x,dy=e.y-p.y;if(dx*dx+dy*dy>R2||Math.abs(ad(Math.atan2(dy,dx),a))>w.lock||!seen(e.x,e.y,!!e.z))return;
  const c=(e.x-cx)**2+(e.y-cy)**2;if(c<bd){bd=c;best=e.id}};
 for(const u of units){if(u.dead||!(u.hp>0)||u.sob||(G.vs?uSide(u)===pSide(p):u.sec&&(G.mode!=1||u.owner===p.id)))continue;ok(u)}   // cooperativa: mai alleati · deathmatch: le unità degli altri giocatori sì
 if(G.mode==1||G.vs)for(const q of plist())if(q!==p&&!vehGhost(q)&&(!G.vs||pSide(q)!==pSide(p)))ok(q);   // versus: i giocatori dell'altra squadra
 return best}
// esplosivo e attacco nucleare: 1 colpo sul punto mirato (al massimo a gittata, lungo la mira come gli altri colpi); la ricarica non la accorcia "Ricarica rapida"
function abilShot(p,a,w,ws){if(G.over||G.ext)return;
 const d=Math.min(w.range*plRng(p),Math.hypot(mx/zoom+camX-p.x,my/zoom+camY-p.y)),tx=p.x+Math.cos(a)*d,ty=p.y+Math.sin(a)*d;
 spendWS(ws,p.w,1,1);p.fl=.04;
 if(w.abil==='grn'){if(NET.on&&!NET.host)send(NET.hostConn,{t:'grn',x:tx,y:ty});else spawnGrenade(p.id,p.x,p.y,tx,ty);return}   // l'host crea il colpo vero e lo manda a tutti
 say('Granata nucleare in arrivo!');
 if(NET.on&&!NET.host){send(NET.hostConn,{t:'nuk',x:tx,y:ty});return}   // client: la bomba arriva con l'eco dell'host
 NUKES.push({x:tx,y:ty,t:0,owner:p.id,flash:-1});nukeSnd(tx,ty);
 if(NET.on)bcast({t:'nuk',id:p.id,x:tx,y:ty})}
function playerFire(p,a,A){const w=WEAPONS[p.w],ws=p.ws[p.w];if(!readyWS(ws))return;
 if(w.abil){abilShot(p,a,w,ws);return}
 const rl=spendWS(ws,p.w,p.air?1:p.frm,p.air?1:p.rlm);p.fl=.04;
 if(w.flame)flameShot(p,a,w,A);
 else{const R=w.range*plRng(p),dEnd=w.hom?R:Math.min(R,Math.hypot(mx/zoom+camX-p.x,my/zoom+camY-p.y)),tg=w.hom?homPick(p,a,w):-1;   // R: gittata con il Radar eyes   // missile guidato: vola fino a gittata piena
  for(const b of fireWeapon(p,p.w,a,dEnd,-1,muzzleOff(p,a))){if(tg>=0)b.tg=tg;addBullet(b,A);if(!A)NET.cq.push(b)}}      // client: il colpo locale è solo grafica, l'host crea quello vero
 if(w.sfx&&(!w.sg||performance.now()>sfxFl)){sfx(w.sfx,w.vol);sfxFl=performance.now()+(w.sg||0)}
 if(rl)sfx(SFX_LIST.reload,.7)}
// ===== telecamera: segue il mech; col cursore sul bordo la visuale scorre =====
let camPx=0,camPy=0,camOffX=0,camOffY=0,camResetT=0,camResetX0=0,camResetY0=0;
let camLocked=1;   // 1 = camera bloccata sul mech (DEFAULT); 0 = libera, il puntatore ai bordi sposta la visuale
const JET_ZOOM_OUT=1.5;   // a bordo del jet e della dropship si può allontanare la visuale il 50% in più (zoom manuale minimo diviso per questo)
const zoomMinMul=()=>{const v=P&&P.vid>=0&&vehOf(P.vid),A=v&&VEH_T[v.k].art;return A==='jet'||A==='dropship'?.5/JET_ZOOM_OUT:.5};   // limite dello zoom manuale (rotella, pizzico, pulsante) · jet e dropship: +50%
const camZoomTarget=p=>{
  const r=Math.min(W,H)/CAM.ref,base=MOBILE?Math.pow(Math.max(.05,r),.55):r;   // touch: schermi piccoli meno rimpiccioliti (mech leggibile)
  const onV=p.vid>=0,zw=onV?(p._eq?p._w:p.w):p.w;   // a bordo: lo zoom resta quello del Grunt a terra con l'arma che aveva prima di salire (niente Air, niente cz, niente camZ delle armi del mezzo)
  const z=CAM.zoom/(RANGE_K*US)*Math.min(1,Math.max(0.05,base))*Math.min(p.air&&!onV?CAM.far:1,WEAPONS[zw].camZ||1)*Math.max(zoomUserMul,zoomMinMul());   // sceso dal jet: lo zoom torna dentro i limiti normali   // /RANGE_K: con gittate più corte la telecamera si avvicina nella stessa proporzione
  return isFinite(z)&&z>0.05?z:1;   // valore di sicurezza
};
function camRange(p,V,WORLD,mw){const top=Math.max(0,WORLD-V);let lo=clamp(p-V+mw,0,top),hi=clamp(p-mw,0,top);if(lo>hi)lo=hi=(lo+hi)/2;return[lo,hi]}
function camReset(){zoomUserMul=1;camLocked=1;camOffX=camOffY=0;camResetT=0;camPx=P.x;camPy=P.y;zoom=camZoomTarget(P);camUpdate(0)}
function camUpdate(dt){
  if(!P || W<2 || H<2 || !isFinite(zoom) || zoom<0.05){ zoom=1; return; }
  mx = clamp(mx, 0, W); my = clamp(my, 0, H);
  
  const targetZoom = camZoomTarget(P);
  if(isFinite(targetZoom) && targetZoom > 0.05) {
    zoom += (targetZoom - zoom) * Math.min(1, 3*dt);
  }
  
  const VW = W/zoom, VH = H/zoom, mw = CAM.margin/zoom;
  if(!isFinite(VW) || !isFinite(VH)) return;

  if(Math.hypot(P.x - camPx, P.y - camPy) > 400) { camOffX = camOffY = 0; camResetT = 0; }
  camPx = P.x; camPy = P.y;

  // Transizione fluida di 0.2 secondi verso il centro
  if(camResetT > 0 && dt > 0){
    camResetT = Math.max(0, camResetT - dt);
    const f = camResetT / 0.2, e = f * f * (3 - 2 * f); // Curva smoothstep
    camOffX = camResetX0 * e;
    camOffY = camResetY0 * e;
  }
  
  const Lx = Math.max(0, VW/2 - mw), Ly = Math.max(0, VH/2 - mw);
  camOffX = clamp(camOffX, -Lx, Lx); camOffY = clamp(camOffY, -Ly, Ly);
  
  const [lx, hx] = camRange(P.x, VW, WW, mw), [ly, hy] = camRange(P.y, VH, WH, mw);
  let x = clamp(P.x - VW/2 + camOffX, lx, hx), y = clamp(P.y - VH/2 + camOffY, ly, hy);
  
  if(dt > 0 && mIn && camResetT <= 0 && !camLocked){
    const E = CAM.edge, dx = (mx<=E?-1:0) + (mx>=W-E?1:0), dy = (my<=E?-1:0) + (my>=H-E?1:0), n = Math.hypot(dx,dy);
    if(n){
      const s = CAM.pan * dt / zoom / n, nx = clamp(x + dx*s, lx, hx), ny = clamp(y + dy*s, ly, hy);
      if(nx !== x){ camOffX = nx + VW/2 - P.x; x = nx; }
      if(ny !== y){ camOffY = ny + VH/2 - P.y; y = ny; }
    }
  }
  camX = isFinite(x) ? x : P.x;
  camY = isFinite(y) ? y : P.y;
  {const D=Mi();if(D.cam)D.cam(dt)}   // la missione può prendersi la telecamera (sparo finale della Superarma)
}// ===== AIUTO ALLA MIRA (touch): aggancia il nemico più vicino al dito; con AUTO mira e spara da solo =====
const ASSIST_R=95;   // px schermo: raggio di aggancio attorno al dito
function touchTargets(p){const rg=WEAPONS[p.w].range*plRng(p)*.95,out=[];
 for(const u of units){if(u.dead||!(u.hp>0)||(G.vs?uSide(u)===pSide(p):u.sec))continue;const d=Math.hypot(u.x-p.x,u.y-p.y);if(d<=rg)out.push({e:u,d})}
 if(G.mode==1||G.vs)for(const k in others){const q=others[k];if(q&&q.hp>0&&(!G.vs||pSide(q)!==pSide(p))){const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<=rg)out.push({e:q,d})}}
 return out}
function touchAssist(p,live,dt){
 if(!MOBILE){TOUCH.lock=null;return}
 let best=null;
 // lead: velocità del proiettile dell'arma attuale. Se l'arma non spara proiettili "reali"
 // (lanciafiamme, disarmato) oppure è troppo lenta per avere un tempo di volo utile, il lead è 0.
 const w0=WEAPONS[p.w],spd=(w0&&w0.speed>100)?w0.speed:0;
 // posizione prevista del bersaglio al tempo di volo (3 iterazioni convergono in pratica sempre)
 const leadPos=e=>{
  if(!spd)return[e.x,e.y];
  let ex=e.x,ey=e.y;
  for(let i=0;i<3;i++){
   const d=Math.hypot(ex-p.x,ey-p.y),t=d/spd;
   ex=e.x+(e.vx||0)*t;ey=e.y+(e.vy||0)*t;
  }
  return[ex,ey];
 };
 if(TOUCH.aim.active){   // dito sulla mira: aggancia il nemico visibile più vicino al DITO (distanza del punto previsto)
  let bd=ASSIST_R;
  for(const t of touchTargets(p)){const e=t.e;
   const[lx,ly]=leadPos(e);
   const d=Math.hypot((lx-camX)*zoom-TOUCH.aim.x,(ly-camY)*zoom-TOUCH.aim.y);
   if(d<bd&&seen(e.x,e.y,!!e.z)){bd=d;best=e}}
 }else if(TOUCH.auto&&live){   // AUTO: nemico visibile più vicino per distanza PREVISTA (con lead)
  const ts=touchTargets(p);
  for(const t of ts){const[lx,ly]=leadPos(t.e);t.ld=Math.hypot(lx-p.x,ly-p.y)}
  ts.sort((a,b)=>a.ld-b.ld);
  const ok=e=>!e.slp&&!(airArc(p)&&Math.abs(ad(Math.atan2(e.y-p.y,e.x-p.x),p.h))>p.qa)&&seen(e.x,e.y,!!e.z);
  let bi=-1;for(let i=0;i<ts.length&&i<8;i++)if(ok(ts[i].e)){best=ts[i].e;bi=i;break}
  // fedeltà al bersaglio: si resta su quello agganciato finché è valido, a meno che il nuovo sia molto più vicino (AIM_SWITCH)
  if(best&&TOUCH.lt&&TOUCH.lt!==best){const o=ts.find(t=>t.e===TOUCH.lt);if(o&&ok(o.e)&&ts[bi].ld>o.ld*AIM_SWITCH)best=o.e}
  if(best&&!WEAPONS[p.w].abil)TOUCH.af=true   // lo sparo lo decide la mira qui sotto
  else if(WEAPONS[p.w].abil&&TOUCH.af){md=false;TOUCH.af=false}   // esplosivo e nucleare: si lanciano solo a mano (anche passandoci con AUTO già acceso)
 }
 if(!best&&TOUCH.af&&!TOUCH.aim.active){md=false;TOUCH.af=false}   // niente più bersagli (o AUTO spento): smette di sparare
 if(best){
  const[lx,ly]=leadPos(best),ta=Math.atan2(ly-p.y,lx-p.x),td=Math.hypot(lx-p.x,ly-p.y);   // il mirino va sul punto di impatto previsto, non sulla posizione attuale
  // ritardo di mira (bilanciamento mobile/mouse): la mira RUOTA verso il bersaglio a AIM_TURN rad/s invece di saltarci sopra
  if(TOUCH.lt!==best){TOUCH.lt=best;TOUCH.lk=0;if(TOUCH.la==null)TOUCH.la=p.aim||0}   // bersaglio nuovo: il conteggio del tempo di reazione riparte
  TOUCH.lk+=dt;TOUCH.la+=clamp(ad(ta,TOUCH.la),-AIM_TURN*dt,AIM_TURN*dt);
  mx=clamp((p.x+Math.cos(TOUCH.la)*td-camX)*zoom,0,W);
  my=clamp((p.y+Math.sin(TOUCH.la)*td-camY)*zoom,0,H);
  TOUCH.lock={x:mx,y:my};
  // AUTO: si spara dopo AIM_DELAY secondi dall'aggancio e solo con la mira entro AIM_TOL dal bersaglio (con il dito sulla mira lo sparo resta del giocatore)
  if(TOUCH.af&&!TOUCH.aim.active)md=TOUCH.lk>=AIM_DELAY&&Math.abs(ad(ta,TOUCH.la))<=AIM_TOL;
 }else{TOUCH.lock=null;TOUCH.lt=null;TOUCH.la=null;TOUCH.lk=0;
  if(!TOUCH.aim.active){const dir=airArc(p)?p.h:(p.it>0?p.ia:null);   // senza bersaglio né dito: il mech guarda dove cammina
   if(dir!=null){mx=clamp((p.x-camX)*zoom+Math.cos(dir)*220,0,W);my=clamp((p.y-camY)*zoom+Math.sin(dir)*220,0,H)}}}}
// ===== giocatore locale =====
function playerUpdate(dt,A){const p=P,rd=dt,live=p.hp>0&&!G.over&&!G.ext&&!G.menu,nc=live&&misNoCtl(),KK=live&&!nc?KB:{};dt*=tsOf(NET.id);if(!live&&p.air&&p.hp<=0){p.air=false;p.z=0}   // nc: la missione ha tolto movimento e fuoco (resta solo la mira)
 p.sw=Math.max(0,p.sw-dt);p.mc=Math.max(0,p.mc-dt);p.fl=Math.max(0,p.fl-dt);p.dc=Math.max(0,p.dc-dt*p.dcr);
 for(let i=0;i<p.ws.length;i++)tickWS(p.ws[i],i,dt);
 let fw=KK.up?1:0, bk=KK.down?1:0, tr=(KK.right?1:0)-(KK.left?1:0);
 if(TOUCH.left.active&&!nc){
   if((p.air||p.vid>=0)&&!(p.vid>=0&&!p.pas&&VEH_T[p.vk].hov)){   // in Air e a bordo di qualunque veicolo (la dropship è già come il Grunt): il joystick dà la direzione, il mezzo si gira da solo e va
     const jx=TOUCH.left.vx,jy=TOUCH.left.vy,jm=Math.hypot(jx,jy);
     if(jm>.2){const hd=p.vid>=0&&!VEH_T[p.vk].fly?p.mh:p.h,d=ad(Math.atan2(jy,jx),hd);   // scarto fra la direzione voluta e il muso
      tr=clamp(d*2.5,-1,1);                                                       // sterza in proporzione: niente oscillazioni quando è allineato
      fw=Math.abs(d)<1.9?Math.min(1,jm*1.3):0}                                    // direzione alle spalle: prima si gira, poi accelera
   } else {
     tr = TOUCH.left.vx;
     bk = TOUCH.left.vy > 0 ? TOUCH.left.vy : 0;
     fw = TOUCH.left.vy < 0 ? -TOUCH.left.vy : 0;
   }
 }
 // direzione grezza in coordinate schermo (x=destra, y=giù): tr = orizzontale, bk-fw = verticale (W = -1)
 let dxs=tr, dys=bk-fw;
 // modalità relativa: solo tastiera (il joystick touch è già relativo al dito) e solo Grunt (in Air il volo è già relativo a p.h)
 if(MOVE_MODE===1 && (p.vid>=0?!p.pas&&VEH_T[p.vk].hov:!p.air) && !TOUCH.left.active && (dxs||dys)){   // anche la dropship (si guida come il Grunt, in entrambe le quote)
  const ca=Math.cos(p.aim),sa=Math.sin(p.aim),fwd=-dys,rt=dxs;
  dxs=fwd*ca - rt*sa;
  dys=fwd*sa + rt*ca;
 }
 const il=Math.hypot(dxs,dys),ix=il?dxs/il:0,iy=il?dys/il:0;G.fog+=((p.air&&!M.hi?0:1)-G.fog)*Math.min(1,6*rd);
 if(il){p.ia=Math.atan2(iy,ix);p.it=.4}else p.it=Math.max(0,(p.it||0)-dt);   // ultima direzione WASD (assoluta, come lo scatto) e per quanto è ancora valida
 if(live){const pas=p.vid>=0&&p.pas;   // passeggero: niente comandi di guida, la posizione gliela dà il mezzo (vehPasTick in AGveh.js)
  if(pas){}   // nessun input di movimento
  else if(p.vid>=0)vehMove(p,dt,fw,bk,tr,ix,iy,il,KK);   // a bordo di un veicolo: guida (AGveh.js)
  else if(p.air){
   const boost=(!G.over&&!G.ext&&p.hp>0&&KB.dash&&p.dc<DASH_CD*p.dcm);
   if(boost)p.dc=Math.min(DASH_CD*p.dcm,p.dc+(DASH_CD+p.dcr-1)*dt);   // consumo netto sempre 1/s (la ricarica veloce di Ubercore vale quando si rilascia, altrimenti il boost sarebbe infinito): il boost si allunga con l'energia massima
   p.h+=tr*AIR_TURN*p.agi*(boost?1.7:1)*dt;                           // +70% virata mentre Shift è premuto
   p.sp+=((fw?AIR_V*p.agi:0)-p.sp)*Math.min(1,(fw?1.1:bk?2.5:.35)*dt);
   p.vx=Math.cos(p.h)*p.sp;p.vy=Math.sin(p.h)*p.sp;
  }else{const ag=p.gag,hill=!ag&&inHill(p.x,p.y)?HILL_SLOW:1,wat=!ag&&((!onBridge(p.x,p.y)&&inWater(p.x,p.y,0))||(typeof slabWet==='function'&&slabWet(p.x,p.y)))?WATER_SLOW:1,mud=ag?1:(typeof natSlow==='function'?natSlow(p.x,p.y):1)*(wxAt(p.x,p.y)?WX_SLOW:1);   // mud: fango e paludi (AGnature.js) · chiazze di neve e pozzanghere (meteo) · Agilità Grunt: nessun rallentamento
   if(p.dt>0){p.dt-=dt;p.vx=Math.cos(p.da)*DASH_V*wat;p.vy=Math.sin(p.da)*DASH_V*wat}else{const mv=p.mnt?MNT_V:1;p.vx=ix*GRUNT_V*p.spd*hill*wat*mud*mv;p.vy=iy*GRUNT_V*p.spd*hill*wat*mud*mv}   // mv: a cavallo di un animale selvatico (AGnature.js)
   if(Math.hypot(p.vx,p.vy)>10)p.mh=Math.atan2(p.vy,p.vx)}
  const ox=pas?(p._lx==null?p.x:p._lx):p.x,oy=pas?(p._ly==null?p.y:p._ly):p.y;   // passeggero: spostamento del mezzo dall'ultimo fotogramma (per il suono del motore)
  if(!pas){p.x+=p.vx*dt*TEST_SPD;p.y+=p.vy*dt*TEST_SPD}   // TEST_SPD (AGconf.js): prova di velocità
  if(pas){}   // passeggero: niente collisioni proprie
  else if(p.air){p.x=clamp(p.x,16,WW-16);p.y=clamp(p.y,16,WH-16);if(M.hi)xAirPush(p,PR_AIR,dt)}
  else if(p.vid>=0)vehGround(p,dt);   // veicolo a terra: edifici, acqua, alberi abbattuti, mezzi pesanti
  else{
    vehTraffic(p,VEH_GRUNT_T);   // le auto del traffico spostano anche il Grunt (prima dei muri: non finisce dentro un edificio)
    push(p,p.dt>0?PR_PUSH_U*.5:PR_PUSH_U,1); // durante il dash l'ingombro si dimezza: si passa nei vicoli stretti
   // collisione con nemici e altri giocatori (repulsione): due cicli, senza creare array a ogni fotogramma
   const RP=34*US,rep=e=>{if(e.hp>0&&!e.z&&!e.air&&!(e.vid>=0)&&!e.plWingman){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);if(d<RP&&d>.1){p.x+=dx/d*(RP-d)*12*dt;p.y+=dy/d*(RP-d)*12*dt}}};   /* distanza di repulsione in scala (esterni) · i wingman non fermano il giocatore: si spostano loro (wingmanAI) */
   for(const e of units)rep(e);for(const k in others)rep(others[k]);
   vehSolid(p,PR_PUSH_U);   // i veicoli (parcheggiati o guidati da altri) sono solidi anche per chi va a piedi
  }
  if(SCP&&!pas&&shPush(p,p.vid>=0?VEH_T[p.vk].r:p.air?PR_AIR:PR_GRUNT))saTouch(p);   // scudo della Superarma: non si entra, né a terra né in volo
  const mv=Math.hypot(p.x-ox,p.y-oy)>15*dt;p._mvT=mv?.15:(p._mvT||0)-rd;p._lx=p.x;p._ly=p.y;   // 0,15 s di tolleranza: un attimo di frenata non fa ripartire il loop da capo
  if(p.vid>=0&&VEH_T[p.vk].walk){walkSnd(false);vehStepSnd(p)}   // Colosso: passi singoli e lenti, a tempo con le gambe del disegno (niente loop)
  else walkSnd(p._mvT>0||p.air,moveSfx(p),moveMul(p))}   // a piedi: passi · a bordo: motore del mezzo · in volo (Air del Grunt o mezzo in quota): motore del jet sempre acceso, anche da fermi
 else walkSnd(false);
 camUpdate(rd);
 touchAssist(p,live,dt);
 p.aim=Math.atan2(my/zoom+camY-p.y,mx/zoom+camX-p.x);let a=p.aim;if(airArc(p)&&!p.pas)a=p.h+clamp(ad(a,p.h),-p.qa,p.qa);p.fa=a;   // il passeggero spara in ogni direzione (anche dal jet)
 if(md&&live&&!nc)playerFire(p,a,A);
 ear.x=p.x;ear.y=p.y;if(A)for(const q of plist()){const qd=rd*tsOf(q.id),rt=q.z?(q.rgA?REGEN*(q.rgG||1):0):REGEN*(q.rgG||1);if(rt&&q.hp<q.hpMax)q.hp=Math.min(q.hpMax,q.hp+rt*qd);
 if(q.shs)q.sg=Math.max(0,(q.sg||0)-qd);   // grazia dello scudo
 abTick(q,qd,'host')}                        // scudi e rianimazione: li ricarica chi simula (singolo o host), per tutti i giocatori
 abTick(p,rd*tsOf(NET.id),'pl')}             // torrette, wingman, fumogeni: ogni dispositivo ricarica le proprie
// ===== fendenti: effetto subito, a 0,1 s e a 0,2 s; ogni oggetto è colpito una sola volta per fendente =====
function slashHits(){if(G.over)return;const A=authority();
 for(const sl of slashes){if(!sl.hit||(!A&&sl.id!==NET.id))continue;const q=sl.id===NET.id?P:others[sl.id];if(!q||q.hp<=0)continue;
  while(sl.n<3&&sl.t>=sl.n*.1){sl.n++;meleeHit(sl.x!=null?sl.x:q.x,sl.y!=null?sl.y:q.y,sl.a,q.z?1:0,sl.id,!A,sl.hit,sl.sc||1,slArc(sl))}}}   // il client fa solo scintille (dry)

// ===== tick abilità: fumogeni + attacchi nucleari =====
function abilTick(dt){
 // fumogeni
 for(let i=smokes.length-1;i>=0;i--){smokes[i].t+=dt;if(smokes[i].t>=smokes[i].life)smokes.splice(i,1)}
 // nuke in arrivo
 for(let i=NUKES.length-1;i>=0;i--){
  const n=NUKES[i];n.t+=dt;
  if(n.flash<0&&n.t>=NUKE_DELAY){
    n.flash=0;
    if(authority()){
     for(const u of units)if(Math.hypot(u.x-n.x,u.y-n.y)<NUKE_RADIUS)damage(u,NUKE_DMG,n.owner);
     for(const q of plist())if(Math.hypot(q.x-n.x,q.y-n.y)<NUKE_RADIUS)damage(q,NUKE_DMG,n.owner);
     for(const q of allyList())if(q.hp>0&&Math.hypot(q.x-n.x,q.y-n.y)<NUKE_RADIUS)damage(q,NUKE_DMG,n.owner);
     // edifici e alberi: danno di 99999 (uccide qualsiasi tipo di ostacolo in un colpo)
     // owner=null: nessuna penalità "-10 kill" per gli edifici distrutti, perché è un attacco autorizzato
     for(const o of M.obs)if(!o.dead&&!o.ind&&Math.hypot(o.x-n.x,o.y-n.y)<NUKE_RADIUS+o.r)damageObs(o,99999,null);
     // civili nell'area (se la funzione è disponibile)
     if(typeof civArea==='function')civArea(n.x,n.y,NUKE_RADIUS,n.owner);
     decArea(n.x,n.y,NUKE_RADIUS,9999);   // decorazioni dello sfondo
     skyArea(n.x,n.y,NUKE_RADIUS,n.owner);blmArea(n.x,n.y,NUKE_RADIUS,n.owner,1e6);   // macchine volanti nell'area
    }
    if(inWater(n.x,n.y,0))foamAdd(n.x,n.y,NUKE_RADIUS,0,FOAM_T*3);else craterAdd(n.x,n.y,NUKE_RADIUS,1.7,.97);
    nukeFire(n.x,n.y,NUKE_RADIUS);   // fiamme grandi e lente al centro
    sfx(SFX_LIST.nuke,1);
    fxSpawn(n.x,n.y,'#ffd23f',40,true,50);fxSpawn(n.x,n.y,'#ff3333',30,true,40);
   }
  if(n.flash>=0){n.flash+=dt;
   if(!n.cr&&n.flash>=2){n.cr=1;sfx(SFX_LIST.crash,1)}   // crollo 2 s dopo il boom (una volta per bomba; deve stare prima della rimozione a 2,5 s)
   if(n.flash>=2.5)NUKES.splice(i,1)}
 }
}

// ===== ciclo di simulazione =====
function update(rd){const dt=slowTick(rd);if(G.vs)vsCiTick();   // rd = tempo reale · dt = tempo del mondo (25% con lo slow motion attivo)
 G.t+=dt;G.msgT=Math.max(0,G.msgT-rd);for(const sl of slashes)sl.t+=rd*tsOf(sl.id);slashHits();slashes=slashes.filter(sl=>sl.t<sl.life);fxStep(dt);fallSpray(dt);if(typeof natTick==='function')natTick(dt);burnTick(dt);foamTick(dt);gruntSplash(dt);rainUpdate(dt);snowUpdate(dt);sandstormUpdate(dt);
 abilTick(dt);
 dsUpdate(dt);{const D=Mi();if(D.anim)D.anim(dt)}civTick(dt);scTick(dt);polSirenAmb(dt);skyTick(dt);blmTick(dt);armTick();bfTick(rd);stlTick(rd);wxStep(dt);
 const A=authority();
 if(G.over){G.ot=(G.ot||0)+rd;walkSnd(false);camUpdate(rd);   // G.ot: secondi dalla fine partita
  if((G.mhk&&K[menuKey()])||G.mht!=null){G.mh=(G.mh||0)+rd;if(G.mh>=MENU_HOLD){G.mh=0;G.mhk=0;G.mht=null;toMenu()}}else G.mh=0;   // S tenuto premuto (premuto dopo la fine, non quello che si teneva per muoversi): dopo MENU_HOLD s si torna al menu
  netTick(rd);   // a partita finita la rete resta viva: l'host continua a mandare gli snapshot (battito) e i client lo stato, altrimenti dopo NET_HOST_TIMEOUT i client uscivano con "connessione host persa"
  return}
 playerUpdate(rd,A);   // il giocatore applica da solo il proprio fattore di tempo
 const k=Math.min(1,15*rd);
 for(const id in others){const q=others[id];q.fl=Math.max(0,q.fl-dt);q.z=q.air?1:0;
  if(q.vid>=0&&q.pas)continue;   // passeggero: la posizione è quella del mezzo (vehPasTick)
  const lead=q.vid>=0?.06:0;   // veicoli veloci: si mira un poco più avanti lungo la velocità, così il mezzo remoto non resta indietro
  q.x+=(q.tx+(q.vx||0)*lead-q.x)*k;q.y+=(q.ty+(q.vy||0)*lead-q.y)*k}
 vehTick(dt);aiMoveSnd(rd);   // veicoli: seguono i piloti, investimenti (solo host), mezzo vicino da prendere · motori e cingoli dei mezzi dell'AI (solo audio locale)
 if(A){
 aiUpdate(dt);bulletsStep(rd,true);decTick();   // decTick: decorazioni distrutte (AGbake.js)
 if(units.some(u=>u.dead)){for(const u of units)if(u.dead){onUnitDead(u);if(NET.on)NET.rm.push(u.id)}units=units.filter(u=>!u.dead)}
 if(G.mode==1)dmTick(dt);else missionTick(dt);
 lifeTick(dt);
 // RITARDO DI 3 SECONDI PRIMA DELLA SCONFITTA
 // - se almeno un giocatore è vivo, il timer riparte da 0
 // - se tutti sono morti, il timer avanza di dt; solo dopo 3 secondi interi la partita termina
 // (in quei 3 s la rianimazione ha tutto il tempo di scattare: damage() la applica già in modo sincrono;
 //  in cooperativa un compagno può riportare in piedi il mech con reviveTick → plist() torna >0 e il timer si azzera)
 if(G.vs){if(G.started){vsTick();if(authority())vsBotTick(dt)}}   // versus: perde la squadra rimasta senza giocatori in campo e senza rinascite (AGsim.js)
 else if(G.mode!=1&&G.started&&!G.tut){   // tutorial: il mech distrutto riparte dall'inizio del passo (tutTick in AGtut.js)
  if(plist().length>0)G.deathT=0;
  else{
   G.deathT=(G.deathT||0)+dt;
   if(G.deathT>=3){
    if(!NET.on)finish(1,'Mech distrutto');
    else finish(1,'Tutti i giocatori sono incapacitati: missione fallita');
   }
  }
 }
}
 else{for(const u of units){
  if(u.tx==null){u.tx=u.x;u.ty=u.y}   // unità creata in locale (evento di rete) prima del suo snapshot: niente NaN
  u.x+=(u.tx-u.x)*k;u.y+=(u.ty-u.y)*k;
  u.h+=ad(u.th,u.h)*Math.min(1,12*rd);
  if(has3(u.k)){
   if(u.thr==null)u.thr=u.h; if(u.thr2==null)u.thr2=u.h; if(u.thr3==null)u.thr3=u.h;
   const t1=u.thrT!=null?u.thrT:u.th, t2=u.thr2T!=null?u.thr2T:u.th, t3=u.thr3T!=null?u.thr3T:u.th;
   u.thr +=ad(t1,u.thr )*Math.min(1,12*rd);
   u.thr2+=ad(t2,u.thr2)*Math.min(1,12*rd);
   u.thr3+=ad(t3,u.thr3)*Math.min(1,12*rd);
  } else if(hasTur(u.k)){if(u.thr==null)u.thr=u.h;const tT=u.thrT!=null?u.thrT:u.th;u.thr+=ad(tT,u.thr)*Math.min(1,12*rd)}   // torretta tank: interpola verso il target
  u.fl=Math.max(0,u.fl-dt)}
  bulletsStep(rd,false);if(MS.al&&MS.al.tx!=null){if(Math.hypot(MS.al.tx-MS.al.x,MS.al.ty-MS.al.y)>350){MS.al.x=MS.al.tx;MS.al.y=MS.al.ty}else{MS.al.x+=(MS.al.tx-MS.al.x)*k;MS.al.y+=(MS.al.ty-MS.al.y)*k}}
  for(const v of MS.vans||[])if(v.tx!=null){v.x+=(v.tx-v.x)*k;v.y+=(v.ty-v.y)*k}
  for(const v of MS.vips||[])if(v.tx!=null){if(Math.hypot(v.tx-v.x,v.ty-v.y)>350){v.x=v.tx;v.y=v.ty}else{v.x+=(v.tx-v.x)*k;v.y+=(v.ty-v.y)*k}}}
 netTick(rd)}
// ===== musica di battaglia: c'è un nemico in vista entro ALERT_R? (solo locale, nessun dato in rete) =====
const MUSIC_ALERT_R=700;   // raggio della musica di battaglia (diverso da ALERT_R di AGconf.js, che è il raggio di allerta dell'AI)
function threatNear(){if(!G.started||G.baking||G.over||!P||!M)return false;const R2=MUSIC_ALERT_R*MUSIC_ALERT_R;
 for(const u of units){if(u.dead||(G.vs?uSide(u)===pSide(P):u.sec||u.plWingman)||u.pri||u.dis>0)continue;   // alleati, prigionieri e unità disattivate non contano
  if(u.k>=UK_HUM&&!u.wp&&u.st!==2)continue;   // omini travestiti ancora disarmati: non sono una minaccia
  const dx=u.x-P.x,dy=u.y-P.y;if(dx*dx+dy*dy>R2)continue;
  if(seen(u.x,u.y,!!u.z))return true}
 if(G.mode==1||G.vs)for(const id in others){const q=others[id];if(!q||q.hp<=0||q.stl||!pFoe(q))continue;   // deathmatch: anche gli altri giocatori · versus: quelli dell'altra squadra
  const dx=q.x-P.x,dy=q.y-P.y;if(dx*dx+dy*dy<=R2&&seen(q.x,q.y,!!q.air))return true}
 return false}
// ===== ciclo di disegno: limite fps, contatore, qualità automatica =====
// Limite: in media TARGET_FPS fotogrammi al secondo (FPS_MAX, in cima al file) su qualunque schermo (tolleranza 4%: vedi frmDue). Ogni fotogramma va sull'aggiornamento dello schermo più vicino al suo istante ideale (frmT + periodo):
// 60, 120, 240 Hz → intervalli tutti uguali · 75, 100, 144 Hz (60 non è un loro divisore) → la media è esatta, gli intervalli si alternano (a 144 Hz: 2 o 3 aggiornamenti).
// scrP: durata di un aggiornamento dello schermo (s), mediana degli ultimi SCR_N intervalli (così un fotogramma lento non la falsa)
const SCR_N=31,scrI=new Float32Array(SCR_N).fill(1/60),scrS=new Float32Array(SCR_N);let scrK=0,scrN=0,scrL=0,scrP=1/60,scrB=0,frmT=0;   // scrB: la durata più breve misurata = la vera frequenza dello schermo (serve alla qualità automatica) · frmT: istante ideale dell'ultimo fotogramma (ms)
function scrTick(now){const d=(now-scrL)/1000;scrL=now;if(!(d>.001&&d<.2))return;scrI[scrK]=d;scrK=(scrK+1)%SCR_N;scrN++;if(scrK%8===0){scrS.set(scrI);scrS.sort();scrP=scrS[SCR_N>>1];if(scrN>=SCR_N&&(!scrB||scrP<scrB))scrB=scrP}}
let last=performance.now(),fAcc=0,fN=0,slow=0;
// è ora di disegnare? (periodo entro il 4% di un multiplo dello schermo: si usa il multiplo, così 59,9 o 60,5 Hz non saltano mai un fotogramma)
function frmDue(now){let per=1/TARGET_FPS;const k=Math.max(1,Math.round(per/scrP)),eq=Math.abs(k*scrP/per-1)<.04;if(eq)per=k*scrP;
 const t=frmT+per*1000;if(now<t-scrP*500)return false;frmT=eq||now-t>per*1000?now:t;return true}
function loop(now){requestAnimationFrame(loop);G.rafT=performance.now();   // ciclo normale vivo: il battito in background (bgTick in AGnet.js) resta fermo
 scrTick(now);if(!frmDue(now))return;const el=(now-last)/1000;last=now;
 const dt=Math.min(.05,el);
 musicTick(dt,threatNear());   // gira anche in lobby: la musica di battaglia lì sfuma da sola
 fAcc+=el;fN++;if(fAcc>=.5){G.fps=fN/fAcc;fAcc=fN=0;
  if(G.started&&!G.baking&&G.fps<Math.min(TARGET_FPS,scrB?1/scrB:60)*.85&&G.q>0){if(++slow>=3){slow=0;G.q--;resize();fxP.length=0}}else slow=0}   // sotto l'85% dell'obiettivo (o della frequenza dello schermo, se è più bassa) per 1,5 s: grafica più leggera (non durante la creazione dello sfondo)
 if(G.started){if(G.baking){netTick(dt);bakeDraw();BK.dn++}else{update(dt);draw(dt)}}}
addEventListener('keydown',e=>{K[e.code]=1;kbDown(e.code);if((!G.started||G.menu)&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
 if(G.menu===2){const n={Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2}[e.code];if(n!=null&&!e.repeat)boxChoose(n);return}   // finestra di una cassa bonus: 1, 2, 3
 if(G.menu){if(G.menu!==3&&!e.repeat&&KEYBIND.reload.k===e.code)saveConfig();return}   // 3 = finestra dei tasti aperta: R non chiude niente
 if(G.tut&&G.started&&!G.baking&&tutKey(e))return;   // tutorial: Invio avanti, Tab salta il passo, Q esce (AGtut.js)
 if(KEYBIND.thermal.k===e.code&&!e.repeat){G.noBg=((G.noBg||0)+1)%3;say(G.noBg===1?'Visuale contrasto elevato':G.noBg===2?'Visuale termica attiva':'Visuale normale')}
 if(KEYBIND.cam.k===e.code&&!e.repeat){
  camResetT=0.2;camResetX0=camOffX;camResetY0=camOffY;
  camLocked=camLocked?0:1;
  zoomUserMul=1;                     // reset dello zoom manuale
  say(camLocked?'Telecamera fissa':'Telecamera libera');
 }
 if(G.over&&!e.repeat&&campKey(e.code))return;   // fine capitolo di campagna: i tasti 1-3 scelgono la carta del prossimo capitolo
 if(G.over&&menuKey()===e.code&&!e.repeat&&G.ot>1){G.mhk=1;return}   // fine missione: S (tasto "indietro") va TENUTO premuto MENU_HOLD s per tornare al menu (vedi update)
 if(misNoCtl()){if(KEYBIND.reload.k===e.code&&!e.repeat&&campIsBriefing())campHide();return}   // comandi tolti dalla missione (Evasione, all'inizio): restano telecamera, termica e la chiusura del briefing
 if(KEYBIND.mode.k===e.code){e.preventDefault();if(!e.repeat)toggleMode()}
 if(KEYBIND.reload.k===e.code&&!e.repeat){
  if(G.baking)cfgOpen(false);
  else if(campIsBriefing())campHide();   // R chiude il briefing di campagna
  else if(G.over)restartGame();
  else{reload();armOpen();sbUse();vehRepair();boxOpen();}   // ... e vicino a una cassa bonus la apre   // R ricarica e, se vicino a un'armeria, la apre (a piedi) o ripara il veicolo (a bordo); vicino a ospedale/officina/radar/generatore prende il potenziamento
 }
 if(KEYBIND.dash.k===e.code&&!e.repeat)dash();
 if(KEYBIND.veh.k===e.code&&!e.repeat&&!G.over&&!G.menu)vehUse();
 if(KEYBIND.sup&&KEYBIND.sup.k===e.code&&!e.repeat&&!G.menu)campOrb();   // campagna: supporto orbitale sul punto mirato
if(KEYBIND.melee.k===e.code&&!e.repeat)melee();
if(KEYBIND.fire.k===e.code&&!e.repeat)md=true;   // fuoco bindato su tastiera
 // Slot 1-6 (1-7 in campagna): arma (switch) oppure abilità (attivazione)
 for(let i=0;i<campSlots();i++){
  if(KEYBIND['w'+(i+1)].k===e.code&&!e.repeat&&!G.over){
   const vArm=P.vid>=0&&!P.pas&&VEH_T[P.vk].w.length>0;      // guidatore di un mezzo armato (il passeggero usa armi e abilità del Grunt) (nei mezzi disarmati i tasti scelgono le armi del Grunt come sempre)
   if(vArm&&i<P.eq.length){P.w=P.eq[i];continue}   // a bordo: 1, 2... scelgono le armi del veicolo
   const slot=loadout[i];
   if(!slot)continue;
   if(vArm&&slot[0]==='w')continue;                    // nei mezzi armati le armi del mech restano nel mech
   if(slot[0]==='w')P.w=+slot.slice(1);
   else if(slot==='u:turret')throwTurret();
   else if(slot==='u:wingman')throwWingman();
   else if(slot==='u:smoke')throwSmoke();
   else if(slot==='u:slowmo')throwSlow();
   else if(slot==='u:stealth')throwStealth();
  }
 }});
addEventListener('keyup',e=>{K[e.code]=0;kbUp(e.code);if(KEYBIND.fire.k===e.code)md=false;if(e.code===menuKey()){G.mhk=0;G.mh=0}});
// ===== durante la partita il browser non deve reagire a scorciatoie, tasto Alt, pulsanti laterali del mouse e zoom =====
addEventListener('keydown',e=>{
 if(!G.started||(G.menu&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)))return;
 if(e.code=='Escape'||e.code=='F5'||e.code=='F11'||e.code=='F12')return;   // restano attivi
 e.preventDefault()},{capture:true});
addEventListener('keyup',e=>{if(G.started&&(e.code=='AltLeft'||e.code=='AltRight'))e.preventDefault()},{capture:true});   // Alt da solo apre il menu del browser
// Blocca i comportamenti del browser durante la partita:
//   - contextmenu a livello documento (non solo sulla canvas): niente menu su nessun elemento
//   - pointerdown/mousedown con tasto diverso dal sinistro: blocca i mouse gesture di Opera
//     (che partono in capture-phase prima del contextmenu) e i pulsanti avanti/indietro
//   - dragstart/selectstart: niente selezione/drag se trascini per sbaglio su pulsanti HUD
// ATTENZIONE: per la spec Pointer Events, preventDefault() su pointerdown SOPPRIME gli eventi
// mouse compatibili (mousedown/mouseup/click). Per questo fuoco e melee del canvas sono legati
// a pointerdown/pointerup (non a mousedown/mouseup): così il tasto destro rimappato a melee/fire
// riceve il click anche se il mousedown compatibile viene cancellato.
// Blocca i comportamenti del browser in partita E in qualunque menu (config tasti, armeria, caricamento).
// In lobby "pura" (G.started=0, G.menu=0) è permesso: si può ancora incollare testo negli input con tasto destro.
// Blocca tasto destro, gesti mouse (Opera/Edge/Vivaldi) e drag-drop SEMPRE, in ogni fase.
// Eccezione: campi di testo (input/textarea/select) per permettere il paste con tasto destro.
const _isEditable = el => el && el.nodeType === 1 && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
const _blockCtx   = e => { if (!_isEditable(e.target)) e.preventDefault() };
const _blockMouse = e => { if (e.button !== 0 && !_isEditable(e.target)) e.preventDefault() };
addEventListener('contextmenu', _blockCtx,   {capture:true});
addEventListener('pointerdown', _blockMouse, {capture:true});
addEventListener('pointerup',   _blockMouse, {capture:true});   // Opera può triggerare gesture sul pointerup
addEventListener('mousedown',   _blockMouse, {capture:true});
addEventListener('mouseup',     _blockMouse, {capture:true});
addEventListener('auxclick',    _blockCtx,   {capture:true});
addEventListener('click',       _blockMouse, {capture:true});   // Firefox scatena click anche col destro
addEventListener('dragstart',   _blockCtx,   {capture:true});
addEventListener('dragover',    _blockCtx,   {capture:true});   // blocca drop di file/URL
addEventListener('dragenter',   _blockCtx,   {capture:true});
addEventListener('dragleave',   _blockCtx,   {capture:true});
addEventListener('drop',        _blockCtx,   {capture:true});   // evita apertura di file droppati
addEventListener('selectstart', _blockCtx,   {capture:true});
// Rotella del mouse:
// - Ctrl/Meta + rotella → bloccato (evita lo zoom pagina del browser durante la partita)
// - rotella semplice in partita → zoom manuale (0.5×…2×), il lerp di camUpdate() lo rende fluido
addEventListener('wheel',e=>{
 // Ctrl/Meta + rotella = zoom pagina del browser: SEMPRE bloccato (anche in lobby e caricamento)
 if(e.ctrlKey||e.metaKey){e.preventDefault();return}
 // rotella semplice in partita = zoom manuale (0.5×…2×)
 if(!G.started||G.menu||G.baking)return;
 e.preventDefault();
 const d=Math.sign(e.deltaY);
 if(d)zoomUserMul=clamp(Math.max(zoomUserMul,zoomMinMul())*(1-d*0.12),zoomMinMul(),2.0);
},{passive:false,capture:true});
const PLR=cv.requestPointerLock||cv.webkitRequestPointerLock,locked=()=>document.pointerLockElement===cv||document.webkitPointerLockElement===cv;
function plock(){try{if(PLR&&!locked()){const r=PLR.call(cv);if(r&&r.catch)r.catch(()=>{})}}catch(_){}}
function unlock(){try{const f=document.exitPointerLock||document.webkitExitPointerLock;if(f&&locked())f.call(document)}catch(_){}}
addEventListener('mousemove',e=>{if(locked()){mx+=e.movementX||0;my+=e.movementY||0}else{const r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top}mx=clamp(mx,0,W);my=clamp(my,0,H);mIn=true});
document.documentElement.addEventListener('mouseleave',e=>{if(locked())return;const r=cv.getBoundingClientRect(),x=clamp(e.clientX-r.left,0,W),y=clamp(e.clientY-r.top,0,H),d=[x,W-x,y,H-y],k=d.indexOf(Math.min(...d));mx=k==0?0:k==1?W:x;my=k==2?0:k==3?H:y;mIn=true});
for(const ev of['pointerlockchange','webkitpointerlockchange'])document.addEventListener(ev,()=>{if(locked())say('Mouse agganciato (Esc per rilasciarlo)');else mIn=false});
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;
 if(e.button===0){const r=cv.getBoundingClientRect(),hx=locked()?mx:e.clientX-r.left,hy=locked()?my:e.clientY-r.top;if(volHit(hx,hy)||hudBtnHit(hx,hy))return}   // pulsante del volume e freccina dell'HUD: aprono/chiudono il loro pannello, niente sparo
 plock();kbMouseDown(e.button);
 if(KEYBIND.fire.m===e.button)md=true;
 else if(KEYBIND.melee.m===e.button)melee()});
cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('pointerup',e=>{if(e.pointerType==='touch')return;kbMouseUp(e.button);if(KEYBIND.fire.m===e.button)md=false});
addEventListener('blur',()=>{for(const k in K)K[k]=0;for(const a in KB)KB[a]=0;md=false;mIn=false;walkSnd(false)});
// ===== schermo intero =====
const FSE=document.documentElement,FSR=FSE.requestFullscreen||FSE.webkitRequestFullscreen,FSX=document.exitFullscreen||document.webkitExitFullscreen,fsCan=!!FSR&&document.fullscreenEnabled!==false;
const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function fsSet(go){if(!fsCan)return;try{const on=fsOn();if(go==null)go=!on;if(go===on)return;const r=go?FSR.call(FSE):(FSX&&FSX.call(document));if(r&&r.catch)r.catch(()=>{})}catch(_){}}
const $=i=>document.getElementById(i);   // ← questa riga era stata eliminata per sbaglio
addEventListener('keydown',e=>{if(KEYBIND.fullscreen.k===e.code&&!e.repeat&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))fsSet()});
addEventListener('click',()=>{fsSet(true); playBgm();},{once:true});
// ===== schermata iniziale =====
function showLobby(s){boxHide();walkSnd(false);unlock();rainLoopStop();windLoopStop();G.menu=0;$('cfg').classList.remove('arm');$('cfg').style.display='none';$('lobby').style.display='flex';$('lobSt').textContent=s||''}
function hideLobby(){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();$('lobby').style.display='none'}
const updateTitleColor = () => {
  const el = $('titleLogo');
  if(el) {
    const c = COLS[myCi] || COLS[0];
    el.style.background = `linear-gradient(135deg, ${c[0]} 25%, ${c[1]} 100%)`;
    el.style.webkitBackgroundClip = 'text';
    el.style.webkitTextFillColor = 'transparent';
    el.style.filter = `drop-shadow(0 0 14px ${c[0]}) drop-shadow(3px 3px 0px #000)`;
  }
};
COLS.forEach((c,i)=>{const d=document.createElement('div');d.className='sw'+(i===myCi?' on':'');d.style.background=c[0];d.onclick=()=>{myCi=i;document.querySelectorAll('.sw').forEach((e,j)=>e.classList.toggle('on',j==i));updateTitleColor();updateMechImage();cfgMechDraw();renderModelPicker();};$('lobCols').appendChild(d)});
updateTitleColor();
// menu delle missioni: aggiunge le missioni di MIS_NAMES che mancano nell'HTML (prima di "Sterminio (classica)"), così il menu non dipende da una pagina vecchia in cache
{const sel=$('lobMis'),last=sel.querySelector('option[value="-1"]');
 for(let i=1;i<=MIS_N;i++)if(!sel.querySelector('option[value="'+i+'"]')){const o=document.createElement('option');o.value=String(i);o.textContent=MIS_NAMES[i];sel.insertBefore(o,last)}}
// versus: voce del menu Modalità e riga della squadra (aggiunte qui: la pagina resta quella di prima)
{const mo=$('lobMode');if(mo&&!mo.querySelector('option[value="5"]')){const o=document.createElement('option');o.value='5';o.textContent='Missioni (versus)';mo.insertBefore(o,mo.options[1]||null)}
 if(!$('lobTeamRow')){const r=document.createElement('div');r.className='row';r.id='lobTeamRow';r.style.display='none';
  r.innerHTML='<label for="lobTeam" style="flex:none;align-self:center">Squadra</label><select id="lobTeam"><option value="0">Attacco</option><option value="1">Difesa</option></select>';$('lobMisRow').after(r)}}
// menu unità Arena Duel: popolato da DUEL_UNITS in AGconf.js
{const sel=$('lobDuel');if(sel)DUEL_UNITS.forEach((d,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=d.n;sel.appendChild(o)})}
const prep=()=>{const lm=+$('lobMode').value;G.diff=clamp(+$('lobDiff').value||1,1,10);G.sel=+$('lobMis').value||0;G.mode=(lm==1||lm==3)?1:0;G.vs=lm==5?1:0;P.tm=$('lobTeam')?(+$('lobTeam').value?1:0):0;CAMP.want=lm==2;G.tut=lm==4?1:0;if(G.tut)tutBegin(+$('lobTut').value||1);   // tutorial (AGtut.js): si ricorda l'equipaggiamento del giocatore e il capitolo scelto
G.duel=lm==3&&$('lobDuel')?clamp(+$('lobDuel').value|0,0,DUEL_UNITS.length-1):-1;G.profile=clamp(+$('lobProfile').value||0,0,PROFILES.length);G.theme=$('lobTheme')?clamp(+$('lobTheme').value|0,-1,THEMES.length-1):0;
{const wv=$('lobWeather')?+$('lobWeather').value:-1;
 // -1 = Casuale (verrà risolto dal seed in startGame: stesso meteo per host e client)
 //  0 = Sereno, 1 = Pioggia, 2 = Neve, 3 = Tempesta di sabbia. Se si è client, il valore dell'host arriva comunque via welcome e sovrascrive.
 G.weatherMode=(wv>=-1&&wv<=4)?wv:-1}
 myName=($('lobName').value||'Pilota').slice(0,12);P.ci=myCi;P.name=myName;P.mi=myMi;applyLoadout(P);resetPlayer(P);preloadSfx();resize()};
const noPeer=()=>{if(typeof Peer=='undefined'&&!svOk()){$('lobSt').textContent='peerjs.min.js non trovato: multiplayer non disponibile';return true}};
const later=f=>{$('lobSt').textContent='Genero la mappa…';setTimeout(f,40)};   // lascia il tempo di mostrare il messaggio prima della generazione
$('lobDiff').oninput=()=>{$('lobDiffV').textContent=$('lobDiff').value};
$('lobProfile').oninput=()=>{const v=+$('lobProfile').value;$('lobProfileV').textContent=v===0?'Casuale':PROFILES[v-1].n};
$('lobMode').onchange=campLobby;campLobby();
{const wx=$('lobWeather');if(wx)for(const o of wx.options){const v=+o.value;if(v<0||o.dataset.pc||WX_P[v]==null)continue;o.dataset.pc=1;o.textContent+=' '+Math.round(WX_P[v]*100)+'%'}}   // meteo: probabilità quando la scelta è casuale (WX_P)
{const th=$('lobTheme');if(th){for(const o of th.options){const v=+o.value;if(v<0||o.dataset.pc)continue;const p=THEMES.length<2?1:v==0?TH_CITY_P:(1-TH_CITY_P)/(THEMES.length-1);o.dataset.pc=1;o.textContent+=' '+Math.round(p*100)+'%'}   // probabilità con "Casuale" (stessa formula di thResolve in AGmap.js)
 th.onchange=()=>{const T=THEMES[+th.value];th.style.color=T&&T.in?'#4aa3ff':''};th.onchange()}}   // ambienti interni in blu (anche quando sono quelli scelti)
$('bSolo').onclick=()=>{prep();campGate(()=>later(()=>{NET.id=0;startGame(firstSeed(),false);G.started=true;hideLobby()}))};   // campGate: in campagna prima si sceglie la carta del capitolo (AGmis.js)
const tutOnline=()=>{if($('lobMode').value=='4'){$('lobSt').textContent='Il tutorial si gioca solo offline: premi GIOCA OFFLINE';return true}};   // tutorial: niente rete
$('bHost').onclick=()=>{if(tutOnline())return;prep();if(noPeer())return;campGate(()=>{$('lobSt').textContent='Creo la partita…';hostGame(e=>{if(e){$('lobSt').textContent='Errore: '+e;return}later(()=>{startGame(firstSeed(),false);G.started=true;hideLobby();say('Codice partita: '+NET.code)})})})};
$('bJoin').onclick=()=>{if(tutOnline())return;prep();if(noPeer())return;const c=$('lobCode').value.trim();if(c.length<4){$('lobSt').textContent='Inserisci il codice';return}$('lobSt').textContent='Mi collego…';joinGame(c,e=>{if(e)$('lobSt').textContent='Errore: '+e},s=>{$('lobSt').textContent=s})};
// ===== configurazione del mech: 4 caselle (2 a sinistra, 2 a destra), ognuna con un'arma o un upgrade =====
// descrizione delle armi base, tutta dai valori di WEAPONS: pallini (Shotgun), fasce di danno dell'esplosione (Lanciarazzi), ricarica · con un solo colpo nel caricatore la cadenza non si scrive: conta la ricarica
const wpInfo=w=>'Danno '+w.dmg+(w.pellets>1?' × '+w.pellets+' pallini':'')+(w.ex?' in area: pieno entro '+hudNum(w.exIn)+' px, '+Math.round(w.dmg*w.exMin)+' fino a '+hudNum(w.ex)+' px':'')
 +(w.mag>1?' · 1 colpo ogni '+w.cd+' s':'')+' · gittata '+hudNum(w.range)+' · caricatore '+w.mag+' · ricarica '+w.reload+' s';
const ITEMS=[...[0,1,2,3,4,W_GRN,W_NUK,W_HOM].map(i=>{const w=WEAPONS[i];return{id:'w'+i,kind:'Arma',name:w.n,info:w.d||wpInfo(w),col:WP_COL,ic:w.ic}}),   // armi del mech, comprese esplosivo e attacco nucleare (ic = icona SVG)
 ...UP_GROUPS.flatMap(g=>UPGRADES.filter(u=>u.g==g).map(u=>({id:'u:'+u.id,kind:'Upgrade',name:u.n,info:u.d,col:UP_COL[g],ic:u.ic})))];   // ordine: armi → tutti → Grunt → Air
// icona di un upgrade: un solo disegno (campo ic) per selezione e HUD
const upSvg=(it,sz)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+sz+'" height="'+sz+'" viewBox="-10 -10 20 20">'+it.ic.replace(/currentColor/g,it.col)+'</svg>';
const upImgs={};
function upImg(it){let im=upImgs[it.id];if(!im){im=upImgs[it.id]=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(upSvg(it,64))}return im}
const itemOf=id=>ITEMS.find(x=>x.id===upNew(id));let pickSlot=-1;
for(let i=1;i<6;i++)loadout[i]=ITEMS[Math.random()*ITEMS.length|0].id;   // loadout a caso a ogni avvio: mitraglia fissa nella casella 1, le altre 5 estratte fra tutte le armi e gli upgrade
// Anteprima mech nella configurazione: usa la stessa drawGruntBody del gioco (fonte unica).
// Il corpo del Grunt va da x=-13 a x=+30 (canna) e da y=-16 a y=+16 in coordinate locali, scalato di MECH_SCALE.
// Centro geometrico del mech (inclusa la canna): (6.375, 0) in coord. locali × MECH_SCALE.
// La scala 7 riempie bene il canvas 260×260 lasciando margine.
function cfgMechDraw(){
 const c=$('cfgCv').getContext('2d');
 c.clearRect(0,0,260,260);
 c.save();
 c.translate(130, 130);
 c.scale(7, 7);
 c.translate(-6.375, 0);
 drawGruntBody(c, myCi, 0, myMi, P ? P.w : 0);
 c.restore();
}
function renderModelPicker(){
 const box=$('cfgModels');if(!box)return;
 box.innerHTML='';
 GRUNT_MODELS.forEach((m,i)=>{
  const div=document.createElement('div');
  div.className='mdl'+(i===myMi?' sel':'');
  div.title=GRUNT_MODEL_NAMES[i]+(i===0?' (originale)':'');
  const cv=document.createElement('canvas');cv.width=cv.height=88;
  const c=cv.getContext('2d');
  c.translate(44,44);c.scale(2.5,2.5);c.translate(-6.375,0);
  drawGruntBody(c,myCi,0,i);
  div.appendChild(cv);
  div.onclick=()=>{myMi=i;try{localStorage.setItem('airgrunt_model',String(myMi))}catch(_){}cfgMechDraw();renderModelPicker();};
  box.appendChild(div);
 });
}
function cfgDraw(){[['cfgL',0],['cfgR',3]].forEach(([id,o])=>{const col=$(id);col.innerHTML='';
  for(let k=0,n=o?campSlots()-3:3;k<n;k++){const i=o+k,it=itemOf(loadout[i]),b=document.createElement('button');b.type='button';b.className='slot'+(it?'':' empty');   // colonna destra: caselle 4-6 (4-7 in campagna)
   b.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><small>Slot '+(i+1)+'</small>'+(it&&it.ic?'<span style="display:inline-flex;flex:none">'+upSvg(it,22)+'</span>':'')+'</div>'   // riga in alto: "Slot N" a sinistra, icona dell'oggetto a destra
    +'<b'+(it?' style="color:'+it.col+';"':'')+'>'+(it?it.name:'Vuota')+'</b><span>'+(it?it.info:'Tocca per scegliere')+'</span>';b.onclick=()=>pickOpen(i);col.appendChild(b)}});cfgMechDraw();renderModelPicker()}
function pickOpen(i){
 pickSlot=i;const L=$('pickList');L.innerHTML='';
 const add=(id,title,info,col)=>{
  const b=document.createElement('button'), at=id&&id[0]=='w'?loadout.indexOf(id):-1;
  b.type='button';
  
  // Creiamo un'icona grafica coerente in base all'ID dell'arma o dell'upgrade
  let iconSvg = '', iconCol = '#ff3b3b';
  if(id){const it=itemOf(id);   // armi e upgrade: tutte le icone vengono dal campo ic del catalogo (stessa fonte delle caselle di gioco)
   iconCol=it.col;if(it.ic)iconSvg='<span style="flex:none;margin-right:8px;display:inline-flex">'+upSvg(it,20)+'</span>'}

  b.innerHTML = '<div style="display:flex;align-items:center;width:100%">' + iconSvg + '<div style="flex:1"><b'+(col?' style="color:'+col+';"':'')+'>'+title+'</b>'+(info?'<span>'+info+'</span>':'')+'</div></div>' + 
                (at===i?'<em>nella casella attuale</em>':at>=0?'<em>già in casella '+(at+1)+': un\u2019altra copia allunga il caricatore</em>':'');
  b.onclick = () => pickSet(id);
  L.appendChild(b);
 };

 add(null,'Vuota  ','',null);
 ITEMS.forEach(it => {const lk=itemLocked(it.id);
  add(it.id, (lk?'🔒 ':'')+it.name, lk?campLockTxt(lockKey(it.id)):it.info, lk?'#6b7a6b':it.col)});
 $('pick').style.display = 'flex';
}
function pickSet(id){if(itemLocked(id))return;loadout[pickSlot]=id;$('pick').style.display='none';cfgDraw()}   // anche le armi si possono mettere in più caselle (copie: caricatore × copie)
// immagine centrale della configurazione: sempre la stessa, non cambia con colore o modello (cambiano solo i modellini sotto)
// CFG_IMG sotto, CFG_IMG2 sopra: la dissolvenza continua fra le due la fa il CSS (#cfgImg2, animazione cfgFade in AGcore.html)
const CFG_IMG = 'img/AG-config4.png', CFG_IMG2 = 'img/AG-config3.png';

function updateMechImage(){
 const im = $('cfgImg'), im2 = $('cfgImg2');
 if(im.dataset.src === CFG_IMG) return;   // già impostata: niente da fare
 im.dataset.src = CFG_IMG;
 im.onload = () => { im.style.display = 'block'; $('cfgCv').style.display = 'none'; if(im2.complete && im2.naturalWidth) im2.style.display = 'block'; };
 im.onerror = () => { im.style.display = 'none'; im2.style.display = 'none'; $('cfgCv').style.display = 'block'; };   // immagine mancante: resta il disegno del mech
 im2.onload = () => { if(im.style.display === 'block') im2.style.display = 'block'; };   // la seconda compare solo sopra la prima
 im2.onerror = () => { im2.style.display = 'none'; };   // seconda mancante: resta ferma la prima
 im2.src = CFG_IMG2;
 im.src = CFG_IMG;
}
$('pickX').onclick=()=>{$('pick').style.display='none'};$('pick').onclick=e=>{if(e.target===$('pick'))$('pick').style.display='none'};
// Il pulsante "Configura AirGrunt" è stato rimosso dalla lobby: la configurazione resta accessibile
// durante il caricamento (bCfgLoading) e dall'armeria in partita (premi R vicino a un'armeria).
const bCfgEl=$('bCfg');if(bCfgEl)bCfgEl.onclick=()=>cfgOpen(false);   // guard: nessun errore se il pulsante non esiste
// ===== menu di configurazione: lobby, caricamento e armeria usano lo stesso menu e lo stesso salvataggio =====
function cfgOpen(arm){if(G.menu)return;if(G.tut&&G.started&&!(arm&&TUT.armOk)){if(arm)say('Nel tutorial l\u2019armeria si usa nel capitolo "Il mondo"');return}   // tutorial: l'equipaggiamento lo decide il passo (armeria solo nel suo passo)
if(arm){if(!G.vs)myCi=P.ci;myMi=P.mi|0}G.menu=1;md=false;unlock();$('cfg').classList.toggle('arm',!!arm);if($('cfgName'))$('cfgName').value=P.name;cfgDraw();updateMechImage();$('cfg').style.display='flex'}
$('bCfgLoading').onclick=()=>cfgOpen(false);
function armOpen(){if(ARM.near&&!G.over&&P.hp>0&&!(P.vid>=0)&&!misNoCtl()){if(P.noJet){P.noJet=0;say('Jetpack recuperato')}cfgOpen(true)}}   // armeria: menu sopra la mappa (in Evasione restituisce anche il jetpack)   // armeria: menu sopra la mappa
// nome scritto nel menu: vale da subito, anche nella classifica del deathmatch e nel campo della schermata iniziale · vuoto = resta quello di prima
function cfgNameSave(){const e=$('cfgName'),n=e?nameFix(e.value):'';if(!n||n===P.name)return;
 myName=P.name=n;$('lobName').value=n;if(authority())dmRename(NET.id,n)}
{const e=$('cfgName');if(e)e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key==='Escape')e.blur()}}   // Invio chiude la tastiera del tablet: si conferma con il pulsante
// salva, applica e sincronizza in rete
function saveConfig(){
 saveKeybind();
 cfgNameSave();
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
 const inGame=G.started&&!G.baking,w0=P.w;
 G.menu=0;md=false;$('cfg').style.display='none';$('cfg').classList.remove('arm');$('pick').style.display='none';
 P.ci=myCi;P.mi=myMi;
 applyLoadout(P);P.w=P.eq.includes(w0)?w0:P.eq[0];
 abFit(P);   // ricariche lunghe quanto le nuove copie, quelle in corso restano
 abTrimUnits(P.id,P);   // wingman e torrette senza più la loro casella: spariscono (sull'host o in singolo; il client lo chiede con 'ldt')
 if(NET.on)sendLdt();
 if(inGame)say('Equipaggiamento aggiornato')}
// invia le statistiche del mech (equipaggiamento + potenziamenti a tempo): l'host le usa per danni e rigenerazione
function sendLdt(){const msg={t:'ldt',id:NET.id,nm:P.name,ci:P.ci,mi:P.mi|0,dr:[P.drG,P.drA],rg:[P.rgA?1:0,P.rgG],dm:P.dmx,ml:P.mlm,
  prc:P.prc,rad:P.radar,ab:abCounts(P),ag:P.gag|0};   // ab: copie delle abilità (tabella ABIL)
 if(NET.host)bcast(msg);else send(NET.hostConn,msg)}
$('cfgOk').onclick=saveConfig;

$('cfgMech').onclick=()=>{
 myCi = (myCi + 1) % COLS.length;
 updateTitleColor();
 updateMechImage();
 cfgMechDraw();
 renderModelPicker();
 document.querySelectorAll('.sw').forEach((e,j)=>e.classList.toggle('on',j==myCi));
};

// ===== LISTENER EVENTI TOUCH =====
function handleTouchStart(e){
  if(e.target!==cv) return;   // tocchi su pulsanti HTML (schermo intero, volume, configura): al browser, altrimenti preventDefault ne annulla il click
  if(G.started && G.over && G.ot>1){ const r0=cv.getBoundingClientRect(),t0=e.changedTouches[0]; if(t0&&menuBtnHit(t0.clientX-r0.left,t0.clientY-r0.top)){G.mht=t0.identifier;G.mh=0} else if(G.mht==null)restartGame(); e.preventDefault(); return; }   // pulsante MENU: va tenuto premuto MENU_HOLD s (vedi update)   // fine partita: pulsante MENU → menu principale, altrove ricomincia (solo host/singolo; il client attende)   // fine partita: un tocco ricomincia (solo host/singolo; il client attende)
  if(campIsBriefing()){ campHide(); e.preventDefault(); return; }   // ← NUOVO: chiude il briefing
  if(!G.started || G.over || G.menu) return;   // a menu aperto i tocchi vanno al menu (senza preventDefault)
  if(G.tut){const r=cv.getBoundingClientRect(),t0=e.changedTouches[0];if(t0&&tutTouch(t0.clientX-r.left,t0.clientY-r.top)){e.preventDefault();return}}   // pulsanti del pannello del tutorial (AVANTI, SALTA, ESCI)
  {const r=cv.getBoundingClientRect(),t0=e.changedTouches[0];if(t0&&hudBtnHit(t0.clientX-r.left,t0.clientY-r.top)){e.preventDefault();return}}   // tocco sulla freccina dell'HUD
  TOUCH.active = true;
  updateTouchButtons();
  const rect = cv.getBoundingClientRect();
  const touches = Array.from(e.changedTouches);
  const onBtn = (px, py) => TOUCH.btns.some(b => Math.hypot(px - b.x, py - b.y) <= b.r + 10);

  // ===== PINCH: due dita che arrivano insieme (stesso evento) e nessuna sui pulsanti =====
  if(touches.length === 2){
    const p1 = { x: touches[0].clientX - rect.left, y: touches[0].clientY - rect.top };
    const p2 = { x: touches[1].clientX - rect.left, y: touches[1].clientY - rect.top };
    if(!onBtn(p1.x, p1.y) && !onBtn(p2.x, p2.y)){
      // annulla un eventuale tap-aim in corso (l'utente sta facendo un altro gesto)
      if(TOUCH.aim.id != null){ TOUCH.aim.id = null; TOUCH.aim.active = false; md = false; }
      const d0 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      TOUCH.pinch = { ids: [touches[0].identifier, touches[1].identifier], d0, zoom0: zoomUserMul };
      e.preventDefault();
      return;
    }
  }

  for(let i=0; i<touches.length; i++){
    const t = touches[i];
    const tx = t.clientX - rect.left, ty = t.clientY - rect.top;

    // caselle dell'HUD (arma o abilità)
    {const si=hudSlotHit(tx,ty);if(si>=0){touchSlot(si);continue}}
    // Pulsanti tattici
    if(onBtn(tx, ty)){ const b=TOUCH.btns.find(b => Math.hypot(tx - b.x, ty - b.y) <= b.r + 10); if(b.id==='dem'){ TOUCH.dem=t.identifier; KB.dem=1; } b.action(); continue; }

    // Joystick sinistro: primo tocco sulla metà sinistra, se non già attivo
    if(tx < W / 2 && TOUCH.left.id == null && !TOUCH.pinch){
      TOUCH.left.id = t.identifier;
      TOUCH.left.x0 = TOUCH.left.x = tx;
      TOUCH.left.y0 = TOUCH.left.y = ty;
      TOUCH.left.active = true;
      TOUCH.left.vx = 0; TOUCH.left.vy = 0;
    }
    // Tap-to-aim: qualsiasi altro tocco (metà destra, o metà sinistra con joystick già attivo)
    else if(TOUCH.aim.id == null && !TOUCH.pinch){
      TOUCH.aim.id = t.identifier;
      TOUCH.aim.x = tx;
      TOUCH.aim.y = ty;
      TOUCH.aim.active = true;
      mx = clamp(tx, 0, W); my = clamp(ty, 0, H); mIn = true;
      md = true;   // inizia a sparare subito verso il punto toccato
    }
  }
  e.preventDefault();
}

function handleTouchMove(e){
  if(e.target!==cv) return;   // il movimento di un tocco partito da un pulsante/slider HTML non è del gioco
  if(!G.started || G.over || G.menu) return;
  const rect = cv.getBoundingClientRect();

  // ===== PINCH: aggiorna lo zoom in base alla distanza tra le due dita =====
  if(TOUCH.pinch){
    const two = Array.from(e.touches).filter(t => TOUCH.pinch.ids.includes(t.identifier));
    if(two.length === 2){
      const p1 = { x: two[0].clientX - rect.left, y: two[0].clientY - rect.top };
      const p2 = { x: two[1].clientX - rect.left, y: two[1].clientY - rect.top };
      const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if(TOUCH.pinch.d0 > 20){
        const ratio = d / TOUCH.pinch.d0;
        zoomUserMul = clamp(TOUCH.pinch.zoom0 * ratio, zoomMinMul(), 1);   // touch: stessi limiti del pulsante ZOOM (jet: fino a 0,33x)
      }
    }
    e.preventDefault();
    return;
  }

  for(let i=0; i<e.changedTouches.length; i++){
    const t = e.changedTouches[i];
    const tx = t.clientX - rect.left, ty = t.clientY - rect.top;

    if(t.identifier === TOUCH.left.id){
      TOUCH.left.x = tx; TOUCH.left.y = ty;
      const dx = tx - TOUCH.left.x0, dy = ty - TOUCH.left.y0, d = Math.hypot(dx, dy);
      const maxR = 55;
      TOUCH.left.vx = (d > 5 ? dx / Math.max(d, maxR) : 0);
      TOUCH.left.vy = (d > 5 ? dy / Math.max(d, maxR) : 0);
    } else if(t.identifier === TOUCH.aim.id){
      // Trascinando il dito si sposta il mirino: continua a sparare verso la nuova posizione
      TOUCH.aim.x = tx; TOUCH.aim.y = ty;
      mx = clamp(tx, 0, W); my = clamp(ty, 0, H); mIn = true;
      md = true;
    }
  }
  e.preventDefault();
}

function handleTouchEnd(e){
  if(G.mht!=null)for(const t of e.changedTouches)if(t.identifier===G.mht){G.mht=null;G.mh=0}   // dito tolto dal pulsante MENU prima del tempo: niente uscita
  for(let i=0; i<e.changedTouches.length; i++){
    const t = e.changedTouches[i];
    if(TOUCH.dem != null && t.identifier === TOUCH.dem){ TOUCH.dem = null; KB.dem = 0; }   // dito tolto dal pulsante DEM
    if(t.identifier === TOUCH.left.id){
      TOUCH.left.id = null; TOUCH.left.active = false;
      TOUCH.left.vx = 0; TOUCH.left.vy = 0;
    }
    if(t.identifier === TOUCH.aim.id){
      TOUCH.aim.id = null; TOUCH.aim.active = false;
      md = false;
    }
    if(TOUCH.pinch && TOUCH.pinch.ids.includes(t.identifier)){
      TOUCH.pinch = null;   // basta che si alzi uno dei due dita del pinch: fine zoom
    }
  }
}

window.addEventListener('touchstart', handleTouchStart, { passive: false });
window.addEventListener('touchmove', handleTouchMove, { passive: false });
window.addEventListener('touchend', handleTouchEnd, { passive: false });
window.addEventListener('touchcancel', handleTouchEnd, { passive: false });

// Speaker + due slider di volume separati (musica / effetti)
const bgmBtn=document.getElementById('bgmToggle'),bgmSlider=document.getElementById('bgmSlider'),
      musicRange=document.getElementById('musicRange'),musicPct=document.getElementById('musicPct'),
      sfxRange=document.getElementById('sfxRange'),sfxPct=document.getElementById('sfxPct');
function updateBgmIcon(){
 if(!bgmBtn||!musicRange||!sfxRange)return;
 const m=+musicRange.value/100, s=+sfxRange.value/100, mx=Math.max(m,s);
 bgmBtn.textContent=(m<=0&&s<=0)?'🔇':mx<.5?'🔉':'🔊';
}
if(bgmBtn&&bgmSlider&&musicRange&&sfxRange){
 const initM=Math.round(clamp(typeof MUSIC_VOL==='number'?MUSIC_VOL:0.5,0,1)*100);
 const initS=Math.round(clamp(typeof SFX_VOL  ==='number'?SFX_VOL  :0.5,0,1)*100);
 musicRange.value=initM; if(musicPct)musicPct.textContent=initM+'%';
 sfxRange.value  =initS; if(sfxPct)  sfxPct.textContent  =initS+'%';
 updateBgmIcon();
 bgmBtn.onclick=(e)=>{
  e.stopPropagation();
  bgmSlider.style.display=bgmSlider.style.display==='flex'?'none':'flex';
 };
 musicRange.oninput=()=>{
  setMusicVolume(+musicRange.value/100);
  if(musicPct)musicPct.textContent=musicRange.value+'%';
  updateBgmIcon();
 };
 sfxRange.oninput=()=>{
  setSfxVolume(+sfxRange.value/100);
  if(sfxPct)sfxPct.textContent=sfxRange.value+'%';
  updateBgmIcon();
 };
 // click fuori dallo slider (o su un tasto diverso) → chiude il popup
 document.addEventListener('click',(e)=>{
  if(locked())return;   // mouse agganciato: il click arriva sempre al canvas, ci pensa volHit
  if(bgmSlider.style.display==='flex'&&!bgmSlider.contains(e.target)&&e.target!==bgmBtn)bgmSlider.style.display='none';
 });
}

// ===== volume con il mouse agganciato =====
// Agganciato, il browser manda ogni click al canvas: pulsante e cursori del volume si cercano a mano sotto il mirino (mx, my), come il pulsante Info.
let volDrag=null,volCur=null;   // volDrag = cursore che si sta trascinando · volCur = pallino che mostra il mirino sopra pulsante e pannello (sono HTML: coprono il canvas)
const volIn=(el,x,y,m)=>{const c=cv.getBoundingClientRect(),b=el.getBoundingClientRect();x+=c.left;y+=c.top;return b.width>0&&x>=b.left-m&&x<=b.right+m&&y>=b.top-m&&y<=b.bottom+m};
const volOpen=()=>!!bgmSlider&&bgmSlider.style.display==='flex';
function volSet(x){const b=volDrag.getBoundingClientRect();volDrag.value=Math.round(clamp((x+cv.getBoundingClientRect().left-b.left-8)/Math.max(1,b.width-16),0,1)*100);volDrag.oninput()}   // 8 = metà del pomello
// click sinistro sul canvas: true = usato dal volume (niente sparo) · fuori dal pannello aperto lo chiude
function volHit(x,y){if(!bgmBtn||!bgmSlider)return false;
 if(locked()){if(volIn(bgmBtn,x,y,0)){bgmSlider.style.display=volOpen()?'none':'flex';volMove();return true}
  if(volOpen()&&volIn(bgmSlider,x,y,0)){const cb=document.getElementById('bCtrlOpen');if(cb&&volIn(cb,x,y,0)){ctrlPopOpen();return true}for(const r of[musicRange,sfxRange])if(volIn(r,x,y,4)){volDrag=r;volSet(x);break}return true}}
 if(volOpen())bgmSlider.style.display='none';return false}
function volMove(){const on=locked()&&!!bgmBtn&&mx>W-300&&my<220&&(!!volDrag||volIn(bgmBtn,mx,my,0)||volOpen()&&volIn(bgmSlider,mx,my,0));if(!on&&!volCur)return;
 if(!volCur){volCur=document.createElement('div');volCur.style.cssText='position:fixed;z-index:10;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#ff3b30;border:1px solid #fff;box-sizing:border-box;pointer-events:none';document.body.appendChild(volCur)}
 volCur.style.display=on?'block':'none';if(on){const c=cv.getBoundingClientRect();volCur.style.left=c.left+mx+'px';volCur.style.top=c.top+my+'px'}}
addEventListener('mousemove',()=>{if(volDrag){if(locked())volSet(mx);else volDrag=null}volMove()});   // dopo l'altro mousemove: mx e my sono già aggiornati
addEventListener('pointerup',()=>{volDrag=null});
for(const ev of['pointerlockchange','webkitpointerlockchange'])document.addEventListener(ev,()=>{volDrag=null;volMove()});

// ===== UI Rimappatura controlli (dentro la schermata di configurazione) =====
let capturing=null,captureArmed=false,lastMouseBind=0;
const CTRL_ORDER=['up','down','left','right','dash','fire','melee','mode','reload','veh','dem','w1','w2','w3','w4','w5','w6','w7','sup','cam','thermal','fullscreen'];
const CTRL_LABEL={up:'Su',down:'Giù',left:'Sinistra',right:'Destra',dash:'Scatto',fire:'Spara',melee:'Mischia',mode:'Grunt/Air',reload:'Ricarica + Armeria',veh:'Sali / scendi veicolo e torretta',dem:'Demolisci torretta (tieni premuto)',w1:'Slot 1',w2:'Slot 2',w3:'Slot 3',w4:'Slot 4',w5:'Slot 5',w6:'Slot 6',w7:'Slot 7 (campagna)',sup:'Supporto (campagna)',cam:'Camera',thermal:'Termica',fullscreen:'Schermo intero'};
function renderControls(){const L=document.getElementById('ctrlList');if(!L)return;L.innerHTML='';
 for(const a of CTRL_ORDER){const row=document.createElement('div');row.className='ctrlRow';
  const lb=document.createElement('label');lb.textContent=CTRL_LABEL[a]||a;
  const bt=document.createElement('button');bt.type='button';
  bt.textContent=capturing===a?'Premi…':kbLabel(KEYBIND[a]);
  bt.className=capturing===a?'capturing':'';
  bt.onclick=(ev)=>{ev.stopPropagation();
 if(performance.now()-lastMouseBind<300)return;   // appena bindato col mouse: ignora il click residuo
 if(capturing===a){capturing=null;renderControls()}else startCapture(a)};
  row.appendChild(lb);row.appendChild(bt);L.appendChild(row)}}
function startCapture(a){capturing=a;captureArmed=false;renderControls();
 setTimeout(()=>{captureArmed=true},120)}   // il click di attivazione non deve essere catturato
function setBinding(a,b){
 // rimuovi conflitti: due azioni non possono usare lo stesso tasto/bottone
 for(const k in KEYBIND){if(k===a)continue;const o=KEYBIND[k];if(!o)continue;
  if(b.k&&o.k===b.k){KEYBIND[k]={};}
  if(b.m!=null&&o.m===b.m){KEYBIND[k]={};}}
 KEYBIND[a]=b;saveKeybind();renderControls()}
// Cattura globale: in capture phase, prima di qualunque altro handler
document.addEventListener('keydown',e=>{
 if(!capturing||!captureArmed)return;
 if(e.repeat)return;
 if(e.code==='Escape'){capturing=null;captureArmed=false;renderControls();e.preventDefault();e.stopPropagation();return}
 const a=capturing;capturing=null;captureArmed=false;
 setBinding(a,{k:e.code});
 e.preventDefault();e.stopPropagation()},true);
// Ascolta pointerdown (non mousedown) perché il blocco browser fa preventDefault() sui pointerdown
// con tasto != sinistro: per la spec Pointer Events ciò SOPPRIME i mousedown compatibili,
// quindi il vecchio listener mousedown non scattava mai per il tasto destro / centrale / laterali.
document.addEventListener('pointerdown',e=>{
 if(!capturing||!captureArmed)return;
 const a=capturing;capturing=null;captureArmed=false;
 lastMouseBind=performance.now();
 setBinding(a,{m:e.button});
 e.preventDefault();e.stopPropagation()},true);
const ctrlReset=document.getElementById('ctrlReset');
if(ctrlReset)ctrlReset.onclick=()=>{
 for(const a in KEYBIND_DEF)KEYBIND[a]=JSON.parse(JSON.stringify(KEYBIND_DEF[a]));
 saveKeybind();renderControls();setMoveMode(0)};
const ctrlModeToggle=document.getElementById('ctrlModeToggle');
if(ctrlModeToggle)ctrlModeToggle.onclick=()=>setMoveMode(MOVE_MODE?0:1);
// render iniziale: la lista è dentro un <details> chiuso, ma va popolata la prima volta che si apre
const cfgControlsEl=document.getElementById('cfgControls');
if(cfgControlsEl){cfgControlsEl.addEventListener('toggle',()=>{if(cfgControlsEl.open){renderControls();renderMoveMode()}})}
// se lo slider audio apre la cfg, la lista è già pronta
renderControls();renderMoveMode();
// ===== configurazione dei tasti dal menu del volume: si apre da sola, senza l'armeria =====
// Il blocco dei controlli (#cfgControls) si sposta nella finestra e poi torna al suo posto nella schermata di configurazione (stessi gestori, nessun doppione).
const ctrlPop=document.getElementById('ctrlPop'),ctrlPopBody=document.getElementById('ctrlPopBody');let ctrlHome=null,ctrlMenu=false;
function ctrlPopOpen(){if(!ctrlPop||!cfgControlsEl||ctrlPop.style.display==='flex')return;
 if(bgmSlider)bgmSlider.style.display='none';if(locked()&&document.exitPointerLock)document.exitPointerLock();   // il mouse serve libero per i pulsanti
 ctrlHome={p:cfgControlsEl.parentNode,n:cfgControlsEl.nextSibling};ctrlPopBody.appendChild(cfgControlsEl);cfgControlsEl.open=true;renderControls();renderMoveMode();
 ctrlMenu=G.started&&!G.menu;if(ctrlMenu)G.menu=3;   // 3: il mech resta fermo mentre si sceglie (la partita continua, come per le casse)
 ctrlPop.style.display='flex'}
function ctrlPopClose(){if(!ctrlPop||ctrlPop.style.display!=='flex')return;ctrlPop.style.display='none';capturing=null;captureArmed=false;
 if(ctrlHome&&ctrlHome.p){ctrlHome.p.insertBefore(cfgControlsEl,ctrlHome.n);cfgControlsEl.open=false}ctrlHome=null;
 if(ctrlMenu&&G.menu===3)G.menu=0;ctrlMenu=false}
{const b=document.getElementById('bCtrlOpen'),x=document.getElementById('ctrlPopX');
 if(b)b.onclick=e=>{e.stopPropagation();ctrlPopOpen()};if(x)x.onclick=e=>{e.stopPropagation();ctrlPopClose()};
 if(ctrlPop){ctrlPop.addEventListener('click',e=>{e.stopPropagation();if(e.target===ctrlPop)ctrlPopClose()});ctrlPop.addEventListener('pointerdown',e=>e.stopPropagation())}
 addEventListener('keydown',e=>{if(e.code==='Escape'&&!capturing&&ctrlPop&&ctrlPop.style.display==='flex'){ctrlPopClose();e.preventDefault()}})}

G.q=MOBILE?1:2;resize();requestAnimationFrame(loop);

