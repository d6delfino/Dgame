'use strict';
/* AIRGRUNT · AGveh.js — VEICOLI: guidabili dai giocatori, macchine civili volanti (in fondo al file), motori dell'AI.
   VEICOLI GUIDABILI (solo logica: i disegni sono in AGart.js, i valori in VEH_T di AGconf.js).
   REGOLE (le stesse del resto del gioco):
   - i mezzi parcheggiati nascono dal seed: ogni client li ricrea uguali, la loro posizione iniziale non viaggia in rete;
   - un veicolo guidato NON è un'unità: è il giocatore stesso con q.vid (veicolo) e q.vk (tipo). Posizione, scafo (mh) e torretta (fa)
     passano già con 'st' e con lo snapshot; in più viaggiano solo due numeri per giocatore (veicolo guidato e sua vita);
   - salire, scendere, esplodere: piccoli eventi decisi dall'host ('vb', 'vl', 'vx'); lo snapshot riallinea se un evento va perso;
   - investimenti e danni li calcola solo l'host; i client ricevono il risultato con lo snapshot (unità) e con 'cv' (civili).
   PASSEGGERI: anche il passeggero è il giocatore stesso, con q.vid/q.vk e q.pas=1 (il guidatore ha q.pas=0). Non si muove da solo:
   ogni fotogramma prende la posizione del mezzo (niente input, collisioni né rete in più). In rete passa solo q.pas (snapshot) e un campo 'p' in 'vb'.
   I VIP (missioni 2 e 10) salgono da soli accanto a un mezzo con giocatori a bordo: w.inV = mezzo (-1 a piedi), deciso dall'host e mandato con msPack. */
const VHC={list:[],near:null,nt:0};   // near = mezzo libero a portata del giocatore locale · nt = timer del controllo di vicinanza
const _vq=[];
const VEH_GRUNT_T={r:PR_GRUNT/.8};
const vehFly=T=>!!(T&&(T.fly||T.hov));   // mezzo che può stare in volo: jet e camioncino (sempre) · dropship (quando è in quota)
const airArc=p=>!!(p.air&&!(p.vid>=0&&VEH_T[p.vk]&&VEH_T[p.vk].hov));   // in Air il tiro è limitato all'arco davanti (p.qa); la dropship in quota spara in ogni direzione come a terra
// ===== occupanti: guidatore, passeggeri (giocatori) e VIP. Tutto calcolato al momento: pochi giocatori, al massimo 3 VIP, nessuno stato da sincronizzare =====
const _vp=[],_vv=[],_vv2=[];
const vehAlly=(a,b)=>G.mode!=1;                                        // cooperativa: tutti alleati · deathmatch: nessuno
const vehDriver=v=>v&&v.drv>=0?(v.drv===NET.id?P:others[v.drv])||null:null;
function vehPeople(v,out){out=out||_vp;out.length=0;if(!v)return out;   // giocatori a bordo (guidatore compreso)
 if(P&&P.vid===v.id)out.push(P);for(const k in others){const q=others[k];if(q&&q.vid===v.id)out.push(q)}return out}
function vehVipList(out){out=out||_vv;out.length=0;if(typeof MS==='undefined'||!MS||G.mode==1)return out;   // VIP che possono salire: missione 2 (MS.al) e 10 (MS.vips)
 {const D=Mi();if(D.vipList)D.vipList(out)}return out}
function vehPasN(v){let n=0;for(const q of vehPeople(v))if(q.pas)n++;for(const w of vehVipList(_vv2))if(w.inV===v.id)n++;return n}   // posti da passeggero occupati
// chi può salire e dove: 'd' guidatore (posto di guida libero: il primo che sale guida) · 'p' passeggero · null nessun posto o non alleati
function vehSeatFor(q,v){if(!v||v.dead)return null;
 for(const o of vehPeople(v))if(o!==q&&!vehAlly(q,o))return null;
 if(v.drv<0)return'd';
 return vehPasN(v)<(VEH_T[v.k].seats|0)?'p':null}
// chi prende i colpi per tutto il mezzo: il guidatore, altrimenti il passeggero con l'id più basso (un colpo = un danno al mezzo)
function vehRep(v){const d=vehDriver(v);if(d&&d.vid===v.id&&!d.pas)return d;let b=null;for(const q of vehPeople(v))if(q.pas&&(!b||q.id<b.id))b=q;return b}
const vehGhost=q=>!!(q.pl&&q.vid>=0&&q.pas&&vehRep(VHC.list[q.vid])!==q);   // passeggero che i colpi devono ignorare (li prende il mezzo)
// il tiratore o (giocatore) è a bordo dello stesso mezzo di q: i suoi colpi non colpiscono il proprio mezzo né i compagni a bordo
function vehSame(o,q){if(!(q.vid>=0)||o==null||o<0||o>=1000)return false;const s=o===NET.id?P:others[o];return !!(s&&s.vid===q.vid)}   // "tipo" fittizio per vehTraffic: il Grunt a piedi viene spinto dalle auto del traffico come un mezzo civile (vehTraffic usa r*.8 = PR_GRUNT)

// ===== creazione dal seed (host e client ottengono gli stessi mezzi negli stessi posti) =====
// I mezzi sono coerenti con i siti: civili sugli slab degli edifici e sulle strade delle città; APC e carri solo nei siti militari;
// jet negli aeroporti, nei cantieri spaziali e nelle grandi basi (sulle piazzole, se ci sono); il Colosso, rarissimo, nei siti militari o in un grande cantiere spaziale.
// Rarità e quantità: VEH_T (p, cnt, wt) e VEH_CIV_PER / VEH_CIV_MAX in AGconf.js.
function vehInit(){VHC.list=[];VHC.near=null;VHC.nt=0;if(!M)return;
 const R=rng((M.seed|0)+7717),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),used=[];
 const rot=(f,x,y)=>{const c=Math.cos(f.a||0),s=Math.sin(f.a||0),dx=x-f.x,dy=y-f.y;return[dx*c+dy*s,-dx*s+dy*c]};
 // aree dove lo sfondo disegna già mezzi, casse o strutture (parcheggi, autoparchi, cantieri...): lì non si parcheggia
 const AV={lot:1,motorpool:1,park:1,vpark:1,yard:1,stockpile:1,launchpad:1,drydock:1,construction:1,court:1,pool:1,range:1,pit:1,basins:1};
 const avoid=M.flat.filter(f=>AV[f.k]),props=M.flat.filter(f=>f.k=='veh');
 const blocked=(x,y,r)=>{for(const f of avoid){if(f.w&&f.h){const l=rot(f,x,y);if(Math.abs(l[0])<f.w/2+r&&Math.abs(l[1])<f.h/2+r)return true}else if(f.r&&Math.hypot(x-f.x,y-f.y)<f.r+r)return true}
  for(const f of props)if(Math.hypot(x-f.x,y-f.y)<(f.r||20)+r)return true;return false};
 const free=(x,y,r)=>x>200&&y>200&&x<WW-200&&y<WH-200&&!inWater(x,y,r+12)&&clearAt(x,y,r+6)&&!blocked(x,y,r)
  &&!used.some(u=>Math.hypot(u[0]-x,u[1]-y)<u[2]+r+30);
 const add=(k,x,y,h)=>{const T=VEH_T[k],t=typeof T.civ==='string'?CIV_VEH.find(z=>z.n==T.civ):null;
  VHC.list.push({id:VHC.list.length,k,x,y,h,hp:T.hp,mhp:T.hp,drv:-1,dead:0,ci:t?(R()*t.cols.length|0):T.sky?(R()*SKY_COLS.length|0):0,va:0,wk:0});used.push([x,y,T.r]);return true};
 const circ=S=>S.ds?S.ds.map(D=>[D.x,D.y,D.rad]):[[S.x,S.y,S.r]];
 const inSite=(S,x,y)=>circ(S).some(c=>Math.hypot(x-c[0],y-c[1])<c[2]);
 // ---- militari: ogni sito ammesso tira il dado per ogni tipo ----
 const milSpot=(k,S)=>{const T=VEH_T[k],sr=S.r*.8;
  if(vehFly(T)){for(const f of M.flat)if(f.k=='pad'&&Math.hypot(f.x-S.x,f.y-S.y)<S.r&&free(f.x,f.y,T.r))return add(k,f.x,f.y,(S.a||0)+(R()<.5?0:Math.PI))}   // jet: prima le piazzole
  const sl=M.flat.filter(f=>f.k=='slab'&&f.t==4&&Math.hypot(f.x-S.x,f.y-S.y)<S.r);   // poi i piazzali militari del sito
  for(let t=0;t<40&&sl.length;t++){const f=sl[R()*sl.length|0],u=(R()-.5)*Math.max(0,f.w-2*T.r),v=(R()-.5)*Math.max(0,f.h-2*T.r),c=Math.cos(f.a||0),s=Math.sin(f.a||0),x=f.x+u*c-v*s,y=f.y+u*s+v*c;
   if(free(x,y,T.r))return add(k,x,y,(f.a||0)+ri(0,3)*Math.PI/2)}
  for(let t=0;t<60;t++){const a=R()*TAU,d=Math.sqrt(R())*sr,x=S.x+Math.cos(a)*d,y=S.y+Math.sin(a)*d;if(free(x,y,T.r))return add(k,x,y,(S.a||0)+ri(0,3)*Math.PI/2)}   // infine ovunque nel sito
  return false};
 for(let k=0;k<VEH_T.length;k++){const T=VEH_T[k];if(!T.at)continue;
  for(const S of M.sites){const mr=T.at[S.k];if(mr==null||S.r<mr)continue;
   if(R()>=T.p)continue;                       // rarità: il mezzo c'è solo con probabilità p
   for(let i=0,n=ri(T.cnt[0],T.cnt[1]);i<n;i++)milSpot(k,S)}}
 // ---- Arena Duel: una copia di ogni veicolo guidabile in fila nell'angolo della base (gli altri mezzi non nascono mai nella base: free() la esclude) ----
 if(G.mode==1&&G.duel>=0){let u=50;for(let k=0;k<VEH_T.length;k++){const r=VEH_T[k].r;u+=r;const p=baseXY(u,420);add(k,p[0],p[1],baseAng(-Math.PI/2));u+=r+16}}
 // ---- mezzi della missione (campo vehs: es. il camion della missione 12): dal seed, stesso id su host e client ----
 if(G.mode!=1){const D=Mi();if(D.vehs)D.vehs(add)}
 // ---- TEST (da rimuovere): un mezzo per tipo in fila nella base di partenza ----
 //for(let k=0;k<VEH_T.length;k++){const p=baseXY(80+k*75,420);add(k,p[0],p[1],baseAng(-Math.PI/2))}
 // ---- FINE TEST ----
 // ---- civili: numero dal profilo di densità (VEH_CIV_N) · posto: su un lotto (in proporzione alla superficie) o ai margini di una strada ----
 // vincoli: niente acqua, niente oggetti solidi (edifici, rocce, alberi, muri: clearAt), non in mezzo a una strada, non sopra un altro mezzo · le decorazioni si ignorano
 const civK=VEH_T.map((T,k)=>T.wt?k:-1).filter(k=>k>=0);if(!civK.length)return;const wsum=civK.reduce((a,k)=>a+VEH_T[k].wt,0);
 const pickCiv=()=>{let x=R()*wsum;for(const k of civK){x-=VEH_T[k].wt;if(x<0)return k}return civK[0]};
 const okC=(x,y,r)=>x>60&&y>60&&x<WW-60&&y<WH-60&&!inWater(x,y,r+4)&&clearAt(x,y,r+2)&&!onRoad(x,y,r*.5)&&!used.some(u=>Math.hypot(u[0]-x,u[1]-y)<u[2]+r+8);
 const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
 // lotti: piazzali rettangolari dei lotti di città (_lot) e lotti non rettangolari (pslab), pesati per superficie
 const lots=[];let lsum=0;
 for(const f of M.flat){let A=0;
  if(f._lot!=null&&f.k=='slab'&&f.w&&f.h)A=f.w*f.h;
  else if(f.k=='pslab'&&f.pts&&f.pts.length>2){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of f.pts){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}f._bb=[x0,y0,x1,y1];A=(x1-x0)*(y1-y0)*.7}
  if(A>0){lots.push([f,A]);lsum+=A}}
 const onLot=k=>{const T=VEH_T[k];if(!lots.length)return false;
  for(let t=0;t<300;t++){let x=R()*lsum,f=lots[0][0];for(const[l,A]of lots){x-=A;if(x<0){f=l;break}}
   let px,py,h;
   if(f.k=='pslab'){const b=f._bb;px=b[0]+R()*(b[2]-b[0]);py=b[1]+R()*(b[3]-b[1]);if(!inPoly(f.pts,px,py))continue;h=(f.a||0)+ri(0,3)*Math.PI/2}
   else{const u=(R()-.5)*(f.w-2*T.r),v=(R()-.5)*(f.h-2*T.r),c=Math.cos(f.a||0),s=Math.sin(f.a||0);px=f.x+u*c-v*s;py=f.y+u*s+v*c;h=(f.a||0)+ri(0,3)*Math.PI/2}
   if(okC(px,py,T.r))return add(k,px,py,h)}return false};
 // ai margini di una strada (fuori dalla carreggiata, allineato alla strada)
 const onRoadSide=k=>{const T=VEH_T[k];if(!M.roads.length)return false;
  for(let t=0;t<300;t++){const rd=M.roads[R()*M.roads.length|0];if(!rd||rd.pts.length<2)continue;
   const i=R()*(rd.pts.length-1)|0,a=rd.pts[i],b=rd.pts[i+1],u=R(),h=Math.atan2(b[1]-a[1],b[0]-a[0]),sd=R()<.5?1:-1,off=(rd.w||40)/2+T.r*.8+4;
   const x=a[0]+(b[0]-a[0])*u-Math.sin(h)*off*sd,y=a[1]+(b[1]-a[1])*u+Math.cos(h)*off*sd;
   if(okC(x,y,T.r))return add(k,x,y,sd>0?h:h+Math.PI)}return false};
 const anywhere=k=>{const T=VEH_T[k];for(let t=0;t<3000;t++){const x=200+R()*(WW-400),y=200+R()*(WH-400);if(okC(x,y,T.r))return add(k,x,y,R()*TAU)}return false};
 const pi=clamp(PROFILES.findIndex(q=>q.n==M.profile),0,VEH_CIV_N.length-1),nCiv=ri(VEH_CIV_N[pi][0],VEH_CIV_N[pi][1]),pLot=lots.length?(pi<=2?.65:.35):0;   // città dense: più spesso sui lotti
 for(let i=0;i<nCiv;i++){const k=pickCiv();
  if(R()<pLot)onLot(k)||onRoadSide(k)||anywhere(k);else onRoadSide(k)||onLot(k)||anywhere(k)}}

// ===== salire e scendere (stesso codice su host e client; chi decide è l'host) =====
// pas: 1 = sale come passeggero (lo decide chi ha l'autorità con vehSeatFor e lo manda nel campo 'p' di 'vb')
function vehEnter(q,v,pas){if(!q||!v||v.dead||q.vid===v.id)return;
 if(q.vid>=0)vehLeave(q,q.x,q.y,q.pas?q.mh:VEH_T[q.vk].fly?q.h:q.mh);
 const T=VEH_T[v.k];
 if(pas){q.vid=v.id;q.vk=v.k;q.pas=1;q.x=v.x;q.y=v.y;if(q!==P){q.tx=v.x;q.ty=v.y}
  q.vx=q.vy=0;q.sp=0;q.dt=0;q.mh=q.h=v.h;const d=vehDriver(v),fly=!!(vehFly(T)&&d&&d.air);q.air=fly;q.z=fly?1:0;
  if(q===P){sfx(SFX_LIST.toGrunt,.7);say(T.n+' · passeggero · spari con le armi del Grunt · '+kbLabel(KEYBIND.veh)+' scendi')}
  else sfxAt(SFX_LIST.toGrunt,.6,v.x,v.y,80);
  return}
 q.pas=0;v.drv=q.id;q.vid=v.id;q.vk=v.k;
 q.x=v.x;q.y=v.y;if(q!==P){q.tx=v.x;q.ty=v.y}
 q.vx=q.vy=0;q.sp=0;q.dt=0;q.mh=q.h=v.h;q.air=!!T.fly;q.z=T.fly?1:0;
 if(q===P){if(T.w.length){if(!P._eq){P._eq=P.eq;P._w=P.w}P.eq=T.w.slice();P.w=P.eq[0]}   // mezzo armato: le sue armi · disarmato: restano quelle del Grunt
 
  sfx(SFX_LIST.toGrunt,.7);say(T.n+(T.hov?' · WASD muovi · '+kbLabel(KEYBIND.mode)+' vola / atterra':' · W gas · A/D ruota · S freno')+(T.w.length>1?' · 1-'+T.w.length+' armi':T.w.length?'':' · armi del Grunt')+(T.mel?' · '+kbLabel(KEYBIND.melee)+' pala':'')+' · '+kbLabel(KEYBIND.veh)+' scendi')}
 else sfxAt(SFX_LIST.toGrunt,.6,v.x,v.y,80)}
// eject = il mezzo è esploso: resta dove si trova
// passeggero: il mezzo non si tocca; se il mezzo vola (jet in volo) e non è esploso, il passeggero si lancia fuori in modalità Air
function vehLeave(q,x,y,h,eject){const v=VHC.list[q.vid],T=v?VEH_T[v.k]:null,pas=!!q.pas,jump=pas&&!eject&&q.air;
 if(v&&!pas&&v.drv===q.id){v.drv=-1;if(!eject){v.x=x;v.y=y;v.h=h}}
 q.vid=-1;q.vk=-1;q.pas=0;q.vrep=0;q.sp=0;q.vx=q.vy=0;q.mh=h||0;
 if(jump){q.air=true;q.z=1;q.h=h||0;q.sp=120;q.x=x;q.y=y;if(q!==P){q.tx=x;q.ty=y}}
 else{q.air=false;q.z=0;
  if(T){const px=-Math.sin(h),py=Math.cos(h),fx=Math.cos(h),fy=Math.sin(h),d=T.r+18;let ex=x,ey=y;   // si scende di fianco al mezzo (destra, sinistra, dietro, davanti, poi in diagonale)
   for(const[a,b]of[[px*d,py*d],[-px*d,-py*d],[-fx*d,-fy*d],[fx*d,fy*d],[(px-fx)*d*.75,(py-fy)*d*.75],[(-px-fx)*d*.75,(-py-fy)*d*.75],[(px+fx)*d*.75,(py+fy)*d*.75],[(fx-px)*d*.75,(fy-py)*d*.75]]){if(clearAt(x+a,y+b,PR_PUSH+2)){ex=x+a;ey=y+b;break}}
   q.x=ex;q.y=ey;if(q!==P){q.tx=ex;q.ty=ey}}}
 if(q===P){if(P._eq){P.eq=P._eq;P.w=P._w;P._eq=null}sfx(SFX_LIST.toAir,.5)}}
// tasto E (o pulsante SALI / ESCI): il client chiede, l'host decide e rimanda a tutti
function vehUse(){if(G.over||G.ext||G.menu||!G.started||P.hp<=0||misNoCtl())return;   // misNoCtl: la missione ha tolto i comandi (Evasione, all'inizio)
 if(P.vid>=0){const T=VEH_T[P.vk],vid=P.vid,v=VHC.list[vid];let x=P.x,y=P.y,h;
  if(P.pas){h=v?v.h:P.mh;if(v){x=v.x;y=v.y}}   // passeggero: scende accanto al mezzo (dal jet in volo si lancia in Air)
  else{h=T.fly?P.h:P.mh;if(vehFly(T)&&inWater(P.x,P.y,10)){say(T.n+' non può atterrare in acqua');return}}
  if(!NET.on||NET.host){vehLeave(P,x,y,h);if(NET.on)bcast({t:'vl',id:P.id,vid,x:Math.round(x),y:Math.round(y),h:Math.round(h*100)/100})}
  else send(NET.hostConn,{t:'vl',x,y,h});
  return}
 const v=VHC.near;if(!v)return;
 if(!NET.on||NET.host){const s=vehSeatFor(P,v);if(!s)return;vehEnter(P,v,s==='p');if(NET.on)bcast({t:'vb',id:P.id,vid:v.id,p:s==='p'?1:0})}
 else send(NET.hostConn,{t:'vb',vid:v.id})}

// ===== guida del giocatore locale (chiamata da playerUpdate al posto del Grunt / Air) =====
// TUTTI i mezzi si guidano come il jet: W accelera · A/D ruotano · S frena (a terra, da fermi, S tenuto fa una retromarcia lenta per uscire dagli angoli)
// Shift = turbo (consuma la barra dello scatto; il Colosso non ce l'ha). Le ruote sterzano bene solo in movimento, cingoli e gambe ruotano sul posto.
function vehMove(p,dt,fw,bk,tr,ix,iy,il,KK){const T=VEH_T[p.vk],cap=DASH_CD*p.dcm;
 const boost=!!KK.dash&&p.dc<cap&&!T.walk&&(T.hov?il>0:fw>0);
 if(boost)p.dc=Math.min(cap,p.dc+DASH_CD*dt);   // consumo fisso (come il boost in Air): con Energia il turbo dura di più
 if(T.hov){   // dropship (a raso terra e in quota): si guida come il Grunt, WASD = direzione, a T.v (200% del Grunt); niente rallentamenti del terreno
  const s=(p.air&&T.va?T.va:T.v)*(boost?1.55:1),k=Math.min(1,T.acc*dt);   // in quota: T.va
  p.vx+=(ix*s-p.vx)*k;p.vy+=(iy*s-p.vy)*k;p.sp=Math.hypot(p.vx,p.vy);
  if(p.aim!=null)p.mh=p.aim;p.h=p.mh;return}   // come il Grunt: guarda sempre il punto di mira (anche da ferma)
 if(T.fly){
  p.h+=tr*T.turn*p.agi*(boost?1.5:1)*dt;
  p.sp+=((fw?T.v*p.agi*(boost?1.55:1):0)-p.sp)*Math.min(1,(fw?T.acc:bk?T.brk:.35)*dt);
  p.vx=Math.cos(p.h)*p.sp;p.vy=Math.sin(p.h)*p.sp;p.mh=p.h;return}
 const wat=T.walk&&!onBridge(p.x,p.y)&&inWater(p.x,p.y,0)?WATER_SLOW:1,
  hill=inHill(p.x,p.y)?(T.track||T.walk?.85:HILL_SLOW):1,
  mud=(typeof natSlow==='function'?natSlow(p.x,p.y):1)*(wxAt(p.x,p.y)?(T.track||T.walk?.9:WX_SLOW):1),
  road=!T.track&&!T.walk&&onRoad(p.x,p.y,0)?1.12:1;   // le ruote vanno meglio sull'asfalto
 // sterzo: A/D ruotano il mezzo; le ruote solo in movimento (e in retromarcia lo sterzo si inverte, come in auto)
 const cv=T.civ?VEH_CIV_V:1;   // mezzi civili di terra: più lenti (VEH_CIV_V) · lo sterzo resta com'era (la soglia di velocità scala con loro)
 const wheels=!T.track&&!T.walk,tk=wheels?clamp(Math.abs(p.sp)/(90*cv),.3,1)*(p.sp<-5?-1:1):1;
 p.mh+=tr*T.turn*tk*dt;
 // gas e freno
 let tgt=0,rate=.6;                                                            // senza tasti il mezzo rallenta da solo
 if(fw){tgt=T.v*cv*fw*(boost?1.55:1);rate=p.sp<0?T.brk:T.acc}
 else if(bk){if(p.sp>12){tgt=0;rate=T.brk*1.4}else{tgt=-(T.rev||T.v*.35)*cv*bk;rate=T.acc}}   // S: frena; da fermo, retromarcia lenta (T.rev: velocità di retromarcia propria del mezzo)
 p.sp+=(tgt-p.sp)*Math.min(1,rate*dt);
 const f=hill*mud*wat*road;p.vx=Math.cos(p.mh)*p.sp*f;p.vy=Math.sin(p.mh)*p.sp*f;p.h=p.mh}
// dopo lo spostamento: edifici e acqua (push), alberi abbattuti dai mezzi pesanti, altri veicoli e unità pesanti; contro un ostacolo la velocità cala
function vehGround(p,dt){const T=VEH_T[p.vk],x0=p.x,y0=p.y;
 if(T.crush)vehCrush(p,T);
 if(T.civ)vehTraffic(p,T);   // auto, pickup e furgoni vengono spinti dal traffico (prima dei muri: non finiscono dentro un edificio)
 push(p,T.pr,T.walk||T.hov?1:0);   // solo il Colosso guada (e la dropship a raso terra sorvola l'acqua); le ruote e i cingoli si fermano sulla riva (i ponti si passano)
 vehSolid(p,T.r*.8);
 const c=Math.hypot(p.x-x0,p.y-y0),mv=Math.abs(p.sp)*dt+1;
 if(c>.3)p.sp*=Math.max(.2,1-c/mv)}
// veicoli (parcheggiati o guidati da altri) e, per chi è a bordo, unità pesanti: si spinge fuori p. Restituisce 1 se ha urtato qualcosa
function vehSolid(p,r){let hit=0;
 for(const v of VHC.list){if(v.dead||v.id===p.vid)continue;
  if(v.drv>=0){const q=v.drv===NET.id?P:others[v.drv];if(!q||q.air)continue}   // il jet in volo non ingombra
  const rr=r+VEH_T[v.k].r*.8,dx=p.x-v.x,dy=p.y-v.y;if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
  const d=Math.hypot(dx,dy);if(d>=rr)continue;const k=d>.1?(rr-d)/d:0;p.x+=dx*k;p.y+=dy*k;hit=1}
 if(p.vid>=0)for(const u of units){if(u.dead||u.z||!VEH_HEAVY.has(u.k))continue;   // torrette, carri e APC nemici: non si spostano e fermano il mezzo
  const rr=r+UT[u.k].r*.85,dx=p.x-u.x,dy=p.y-u.y;if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
  const d=Math.hypot(dx,dy);if(d>=rr||d<.1)continue;const k=(rr-d)/d;p.x+=dx*k;p.y+=dy*k;hit=1}
 return hit}
// carro armato e Colosso abbattono gli alberi che urtano (l'host decide; il client li abbatte subito in locale e lo comunica)
function vehCrush(p,T){if(Math.abs(p.sp)<40)return;const A=authority();
 for(const o of qobs(p.x,p.y,T.r+60,_vq)){if(o.t!=='t'||o.dead||Math.hypot(o.x-p.x,o.y-p.y)>T.r+o.r+2)continue;
  if(A)damageObs(o,o.hp+1,null);else{send(NET.hostConn,{t:'vt',id:o.id});applyObs(o.id,0)}}}
// suono di movimento del giocatore: Grunt (passi), Colosso, jet, carro armato, ogni altro mezzo
const gruntWet=p=>(nearWater(p.x,p.y)&&!onBridge(p.x,p.y)&&inWater(p.x,p.y,0))||(typeof slabWet==='function'&&slabWet(p.x,p.y));   // Grunt nell'acqua (anche canali, vasche e fontane dei piazzali): stessa regola degli spruzzi (gruntSplash)
const moveSfx=p=>{if(!(p.vid>=0))return p.air?SFX_LIST.mvJet:gruntWet(p)?SFX_LIST.water:SFX_LIST.move;   // Grunt a piedi: passi (nell'acqua: sciabordio) · in Air: motore del jet
 const T=VEH_T[p.vk];return T.walk?SFX_LIST.mvWalker:vehFly(T)?SFX_LIST.mvJet:T.track?SFX_LIST.mvTank:SFX_LIST.mvVeh};
const moveMul=p=>p.vid>=0&&VEH_T[p.vk].walk?VEH_WALK_VOL:1;   // volume in più del loop di movimento: solo il Colosso
// Colosso: un passo ogni volta che un piede tocca terra nel disegno (artWalker: gambe = sin(wk/22), piede a terra ai picchi → ogni π·22 px percorsi)
function vehStepSnd(p){const v=VHC.list[p.vid];if(!v)return;
 const n=Math.floor((v.wk||0)/(Math.PI*22)-.5);   // indice del passo in corso
 if(p._stk!==n){if(p._stk!=null&&p._stv===v.id)sfx(SFX_LIST.mvWalker,Math.min(1,WALK_VOL*VEH_WALK_VOL));p._stk=n;p._stv=v.id}}   // _stv: niente passo "finto" appena si sale a bordo

// ===== motori dell'AI: carri (cingoli) · APC, auto in strada, convoglio, furgoni VIP (motore) =====
// UN loop per suono (2 in tutto) che segue la sorgente in movimento più vicina: volume con la distanza e stereo, come sfxAt.
// Niente rete (posizioni già note a ogni client), ricerca 10 volte al secondo, stesse ripetizioni senza stacchi del loop del giocatore (walkVoice). Solo Web Audio.
const AI_MV_VOL=.3,CIV_SND=.5,AIS={t:0,L:{}},_aiCiv={x:0,y:0},_aiSky={x:0,y:0};   // volume di base · loop attivi per file · posizione dell'auto civile / della macchina volante più vicina (oggetti riusati)
function aiLoop(src,best,bd,mul){const c=AC;let S=AIS.L[src];   // mul = volume in più per la sorgente di questo giro (1 se manca)
 if(!best){if(S&&!S.off){S.off=1;
   if(S.au){for(const a of S.au.p)try{a.pause()}catch(_){}delete AIS.L[src]}   // ripiego <audio>: si ferma subito
   else{S.g.gain.setTargetAtTime(0,c.currentTime,.15);S.end=c.currentTime+.8}}   // Web Audio: dissolvenza, poi aiMoveSnd lo distrugge
  return}
 const b=sfxLoad(src);if(b===0)return;   // ancora in caricamento
 const vol=(src===SFX_LIST.burn?1:AI_MV_VOL)*(WALK_MUL[src]||1)*(mul==null?1:mul)*SFX_VOL*(1-bd/SFX_R*.8);   // fuoco del lanciafiamme: volume base 1 · motori dell'AI: AI_MV_VOL
 if(!S){const v=loopVar(src);   // il motore del jet (WALK_FULL): senza variazioni, come nella schermata di caricamento
  if(b===-1||!c){   // Web Audio non disponibile (pagina aperta da file://, file non decodificabile): due <audio> alternati, senza stereo né timbro
   const p=[new Audio(src),new Audio(src)];for(const a of p){a.loop=false;a.preservesPitch=false;a.playbackRate=v.rate;a.volume=0}
   S=AIS.L[src]={au:{src,p,i:0,fd:null,vol:0},gain:v.gain};const r=p[0].play();if(r&&r.catch)r.catch(()=>{})}
  else{const g=c.createGain();g.gain.value=0;let o=g;const n=[g];
   if(v.cut){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=v.cut;o.connect(f);o=f;n.push(f)}
   let pn=null;if(c.createStereoPanner){pn=c.createStereoPanner();o.connect(pn);o=pn;n.push(pn)}
   o.connect(c.destination);S=AIS.L[src]={W:{b,src,rate:v.rate,g,vs:[],next:0},g,n,pn,gain:v.gain};walkVoice(S.W,c.currentTime,true)}}
 S.off=0;
 if(S.au){const A=S.au;A.vol=clamp(vol*S.gain,0,1);if(!A.fd)A.p[A.i].volume=A.vol;return}   // durante la dissolvenza il volume lo applica walkAuPump
 const t=c.currentTime;S.g.gain.setTargetAtTime(vol*S.gain,t,.1);
 if(S.pn)S.pn.pan.setTargetAtTime(clamp((best.x-ear.x)/SFX_R*1.6,-1,1),t,.1)}
function aiMoveSnd(rd){const c=AC;
 for(const k in AIS.L){const S=AIS.L[k];   // ogni fotogramma: prossima ripetizione, oppure distruzione dei loop spenti
  if(S.au){walkAuPump(S.au);continue}      // ripiego <audio>: dissolvenza fra le due copie
  if(S.off&&c.currentTime>S.end){for(const x of S.W.vs)try{x.s.stop()}catch(_){}for(const q of S.n)try{q.disconnect()}catch(_){}delete AIS.L[k];continue}
  if(S.W.next-c.currentTime<.25)walkVoice(S.W,Math.max(S.W.next,c.currentTime),false)}
 AIS.t-=rd;if(AIS.t>0)return;AIS.t=.1;
 if(!G.started||G.over||!M){aiLoop(SFX_LIST.mvTank,null);aiLoop(SFX_LIST.mvVeh,null);aiLoop(SFX_LIST.burn,null);aiLoop(SFX_LIST.mvJet,null);return}
 const mv=o=>{const m=o._sx!=null&&Math.abs(o.x-o._sx)+Math.abs(o.y-o._sy)>1.5;o._sx=o.x;o._sy=o.y;return m};   // si è mosso dall'ultimo controllo (anche sui client, dove le unità sono interpolate)
 let tb=null,td=SFX_R,vb=null,vd=SFX_R;
 const near=(o,tank)=>{const d=Math.hypot(o.x-ear.x,o.y-ear.y);if(tank){if(d<td){td=d;tb=o}}else if(d<vd){vd=d;vb=o}};
 for(const u of units){if(u.dead||(u.k!==UK_TANK&&u.k!==UK_APC))continue;if(mv(u))near(u,u.k===UK_TANK)}   // carri e APC dell'AI, nemici e alleati
 if(typeof MS!=='undefined'&&MS){{const e=Mi().engine&&Mi().engine();if(e&&mv(e))near(e,false)}   // alleato della missione con il motore (convoglio)
  if(MS.vans)for(const v of MS.vans)if(v.hp>0&&mv(v))near(v,false)}                            // furgoni dei VIP
 for(let i=0;i<CIV.n;i++){if(!CIV.k[i]||CIV.d[i])continue;const d=Math.hypot(CIV.X[i]-ear.x,CIV.Y[i]-ear.y);   // auto del traffico: sempre in marcia
  if(d<vd){vd=d;_aiCiv.x=CIV.X[i];_aiCiv.y=CIV.Y[i];vb=_aiCiv}}
 aiLoop(SFX_LIST.mvTank,tb,td);aiLoop(SFX_LIST.mvVeh,vb,vd,vb===_aiCiv?CIV_SND:1);   // auto civile più vicina: a metà volume · APC, convoglio, furgoni: volume pieno
 {let sd=SFX_R,sb=null;for(let i=0;i<SKY.n;i++){if(SKY.D[i])continue;const d=Math.hypot(SKY.X[i]-ear.x,SKY.Y[i]-ear.y);if(d<sd){sd=d;_aiSky.x=SKY.X[i];_aiSky.y=SKY.Y[i];sb=_aiSky}}
  aiLoop(SFX_LIST.mvJet,sb,sd,CIV_SND)}   // macchine civili volanti: motore del jet, volume dei motori dell'AI (AI_MV_VOL)
 // fuoco del lanciafiamme: un solo loop che segue la cosa in fiamme più vicina (unità, giocatori, alleati, edifici e alberi) · lo stato burn c'è già su ogni client
 let fb=null,fd=SFX_R;const fire=o=>{if(!(o&&o.burn>0))return;const d=Math.hypot(o.x-ear.x,o.y-ear.y);if(d<fd){fd=d;fb=o}};
 for(const u of units)if(!u.dead)fire(u);
 for(const q of plist())if(q.hp>0)fire(q);
 for(const q of allyList())if(q.hp>0)fire(q);
 for(const o of BURN_OBS)if(!o.dead)fire(o);
 for(const r of BURN_REM)fire(r);   // resti in fiamme
 aiLoop(SFX_LIST.burn,fb,fd)}

// ===== traffico: le auto dei civili vanno sui loro binari e non si fermano; un mezzo CIVILE dei giocatori che le tocca viene spostato via, senza danni =====
// o = veicolo guidato (il giocatore) o parcheggiato · stessa griglia dei colpi (civGrid): poche celle, nessuna allocazione · restituisce 1 se è stato spinto
function vehTraffic(o,T){if(!CIV.n)return 0;civGrid();const rm=T.r*.8+CIV_RV,
 x0=clamp((o.x-rm)/CVG|0,0,CVGW-1),x1=clamp((o.x+rm)/CVG|0,0,CVGW-1),y0=clamp((o.y-rm)/CVG|0,0,CVGH-1),y1=clamp((o.y+rm)/CVG|0,0,CVGH-1);let hit=0;
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let i=CIV.gh[cy*CVGW+cx];i>=0;i=CIV.gn[i]){if(CIV.d[i]||!CIV.k[i])continue;
  const rr=T.r*.8+CIV_VR[CIV.c[i]],dx=o.x-CIV.X[i],dy=o.y-CIV.Y[i];if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
  const d=Math.hypot(dx,dy);if(d>=rr)continue;
  // spinta soprattutto di lato rispetto alla marcia dell'auto (esce dalla corsia invece di essere trascinato lungo la strada)
  const hx=Math.cos(CIV.H[i]),hy=Math.sin(CIV.H[i]),sd=hx*dy-hy*dx>=0?1:-1,lx=-hy*sd,ly=hx*sd,
   ux=d>.1?dx/d:lx,uy=d>.1?dy/d:ly,px=ux*.35+lx,py=uy*.35+ly,pl=Math.hypot(px,py)||1,k=(rr-d)*1.4+2;
  o.x+=px/pl*k;o.y+=py/pl*k
  hit=1}
 return hit}
// mezzi civili parcheggiati: li sposta solo l'host e manda le nuove posizioni (raramente: solo quando un'auto del traffico li urta)
function vehTrafficParked(dt){let mv=0;
 for(const v of VHC.list){if(v.dead||v.drv>=0)continue;const T=VEH_T[v.k];if(!T.civ||T.mis)continue;   // mis: mezzo della missione, lo sposta la missione (niente spinte del traffico)
  if(vehTraffic(v,T)){push(v,T.pr);v.tmv=1;mv=1}}
 if(!NET.on)return;
 VHC.tt=(VHC.tt||0)-dt;if(VHC.tt>0)return;VHC.tt=.1;   // al massimo 10 invii al secondo, solo dei mezzi spostati
 const l=[];for(const v of VHC.list)if(v.tmv){v.tmv=0;l.push([v.id,Math.round(v.x),Math.round(v.y)])}
 if(l.length)bcast({t:'vp',l})}

// ===== investimenti (solo host): umanoidi danneggiati e spinti via, civili uccisi, mezzi pesanti intoccabili =====
function vehRamHit(e,o){const a=e.ar,g=e.drG;e.ar=0;e.drG=0;damage(e,VEH_RAM_DMG,o);e.ar=a;e.drG=g}   // 50 punti vita esatti: la corazza non conta
function vehRam(q,v,T){const sp=Math.hypot(q.vx||0,q.vy||0);if(sp<VEH_RAM_V)return;
 const nx=q.vx/sp,ny=q.vy/sp,R0=T.r;
 // spinta: fuori dal mezzo, di lato e in avanti rispetto alla corsa
 const shove=(e,rr,d,dx,dy)=>{const ux=d>.1?dx/d:-ny,uy=d>.1?dy/d:nx,ox=ux*(rr-d)+(ux*.6+nx*.4)*VEH_RAM_PUSH,oy=uy*(rr-d)+(uy*.6+ny*.4)*VEH_RAM_PUSH;return[ox,oy]};
 for(const u of units){if(u.dead||u.z||!VEH_HUM.has(u.k))continue;
  const rr=R0+UT[u.k].r,dx=u.x-q.x,dy=u.y-q.y;if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
  const d=Math.hypot(dx,dy);if(d>=rr)continue;
  const[ox,oy]=shove(u,rr,d,dx,dy);u.x+=ox;u.y+=oy;push(u,UT[u.k].pr||18);   // non finisce dentro un edificio o in acqua
  if(u._rk>G.t)continue;u._rk=G.t+VEH_RAM_CD;
  fxSpawn(u.x,u.y,'#c01818',8,true,30);sfxAt(SFX_LIST.melee,.8,u.x,u.y,80);
  if(!u.sec)vehRamHit(u,q.id)}   // gli alleati (wingman, guardie, torrette) vengono solo spostati
 // civili sotto le ruote (stessa griglia dei colpi: poche celle)
 if(CIV.n){civGrid();const rm=R0+CIV_RV,x0=clamp((q.x-rm)/CVG|0,0,CVGW-1),x1=clamp((q.x+rm)/CVG|0,0,CVGW-1),y0=clamp((q.y-rm)/CVG|0,0,CVGH-1),y1=clamp((q.y+rm)/CVG|0,0,CVGH-1);
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let i=CIV.gh[cy*CVGW+cx];i>=0;i=CIV.gn[i]){if(CIV.d[i])continue;
   if(CIV.k[i]&&T.civ)continue;   // auto del traffico: le schiacciano solo carro, APC e Colosso; ai mezzi civili danno una spinta (vehTraffic)
   const r=R0*.85+(CIV.k[i]?CIV_VR[CIV.c[i]]:CIV_RP);if(Math.hypot(CIV.X[i]-q.x,CIV.Y[i]-q.y)<r)civKill(i,q.id)}}
 // deathmatch: anche i Grunt degli altri giocatori (a piedi) si investono
 if(G.mode==1)for(const t of plist()){if(t===q||t.z||t.vid>=0)continue;
  const rr=R0+PR_GRUNT,dx=t.x-q.x,dy=t.y-q.y;if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
  const d=Math.hypot(dx,dy);if(d>=rr)continue;const[ox,oy]=shove(t,rr,d,dx,dy);
  if(t===P){P.x+=ox;P.y+=oy;push(P,PR_PUSH,1)}else{t.x+=ox;t.y+=oy;t.tx+=ox;t.ty+=oy;send(NET.conns[t.id],{t:'kb',x:Math.round(ox),y:Math.round(oy)})}
  if(t._rk>G.t)continue;t._rk=G.t+VEH_RAM_CD;hurtFx(t.x,t.y);sfxAt(SFX_LIST.melee,.8,t.x,t.y,80);vehRamHit(t,q.id)}}

// ===== danni al mezzo (da damage() in AGsim.js: chi è a bordo non viene colpito direttamente) =====
function vehHit(e,d,o){const v=VHC.list[e.vid];if(!v||v.dead){e.vid=-1;e.vk=-1;return damage(e,d,o)}
 const T=VEH_T[v.k];d=Math.max(atkMin(o),d-T.ar);v.hp-=d;e.lh=o;   // minimo 1, o 2 con Proiettili perforanti
 if(v.hp<=0&&authority()){vehDestroy(v,o);if(NET.on)bcast({t:'vx',vid:v.id})}
 return d}
function vehDestroy(v,o){if(!v||v.dead)return;const T=VEH_T[v.k],A=authority(),out=vehPeople(v,[]);   // copia: vehLeave cambia chi è a bordo
 for(const q of out)vehLeave(q,v.x,v.y,v.h,1);   // guidatore e passeggeri sbalzati fuori
 for(const w of vehVipList())if(w.inV===v.id){if(w.hp>0)vehVipOut(w,v);else w.inV=-1;if(A&&w.hp>0)damage(w,VEH_EJECT_DMG,o)}   // anche i VIP, feriti
 v.dead=1;v.hp=0;v.drv=-1;
 fxBoom(v.x,v.y,'struct',Math.min(90,T.r*2));fxSpawn(v.x,v.y,'#ffd23f',14,true,45);sfxAt(SFX_LIST.boom,1,v.x,v.y,0);
 makeBlood(v.x,v.y,T.r/12,true);if(!inWater(v.x,v.y,0))craterAdd(v.x,v.y,T.r*1.6);   // macchia d'olio e cratere
 if(A)for(const q of out)damage(q,VEH_EJECT_DMG,o)}   // chi era a bordo viene sbalzato fuori ferito

// ===== riparazione all'armeria: R a bordo vicino a un'armeria → +VEH_REPAIR vita/s finché il mezzo resta vicino (la vita la decide l'host) =====
const armNearAt=(x,y,r)=>{for(const o of ARM.list){if(o.dead)continue;const l=toLocal(o,x,y);if(bsd(o,l[0],l[1])<ARM_R+r)return o}return null};
function vehRepair(){if(!(P.vid>=0)||P.pas||P.hp<=0||G.over||!VHC.arm)return;const v=VHC.list[P.vid];if(!v||v.dead)return;   // ripara solo chi guida
 if(v.hp>=v.mhp){say('Il veicolo è già integro');return}
 P.vrep=1;say('Riparazione in corso: resta vicino all\u2019armeria');
 if(NET.on&&!NET.host)send(NET.hostConn,{t:'vr'})}
function vehRepairTick(dt){const A=authority();
 for(const q of plist()){if(!q.vrep)continue;const v=VHC.list[q.vid];
  if(!v||v.dead||q.pas||!armNearAt(q.x,q.y,VEH_T[v.k].r)){q.vrep=0;if(q===P&&v&&!v.dead)say('Riparazione interrotta');continue}   // lontano dall'armeria: si ferma
  if(A)v.hp=Math.min(v.mhp,v.hp+VEH_REPAIR*dt);
  if(v.hp>=v.mhp){q.vrep=0;if(q===P)say('Veicolo riparato')}}}   // sul client la vita arriva dallo snapshot
Handlers.vr=(m,c)=>{if(!NET.host)return;const q=others[c.pid];if(q&&q.vid>=0&&!q.pas)q.vrep=1};   // il client chiede la riparazione; distanza e vita le controlla vehRepairTick

// ===== ogni fotogramma (tutti): i mezzi seguono i piloti; l'host calcola gli investimenti; mezzo libero più vicino =====
function vehTick(dt){const L=VHC.list;if(!L.length)return;const A=authority();
 for(const v of L){if(v.dead||v.drv<0)continue;
  const q=v.drv===NET.id?P:others[v.drv];
  if(!q||q.vid!==v.id||q.pas){v.drv=-1;continue}   // pilota uscito dalla partita: il mezzo resta dov'è
  const T=VEH_T[v.k],ox=v.x,oy=v.y;v.x=q.x;v.y=q.y;v.h=T.fly?q.h:q.mh;v.wk+=Math.hypot(v.x-ox,v.y-oy);
  if(q.hp<=0||G.ext){vehLeave(q,q.x,q.y,v.h);continue}   // pilota a terra / estrazione: scende
  if(A&&!q.air)vehRam(q,v,T)}
 vehPasTick();                 // passeggeri: seguono il mezzo (dopo che il guidatore l'ha spostato)
 if(A){vehTrafficParked(dt);vehVipTick(dt)}
 vehRepairTick(dt);
 VHC.nt-=dt;if(VHC.nt>0)return;VHC.nt=.15;   // vicinanza: 7 volte al secondo bastano
 const ar=P.vid>=0&&!P.pas&&P.hp>0&&!G.over?armNearAt(P.x,P.y,VEH_T[P.vk].r):null;   // armeria a portata del mezzo guidato
 if(ar&&!VHC.arm&&!P.vrep){const v=VHC.list[P.vid];if(v&&v.hp<v.mhp)say('Premi '+kbLabel(KEYBIND.reload)+' per riparare il veicolo')}
 VHC.arm=ar;
 let best=null,bd=VEH_USE_R,bs=null;   // mezzo libero o con un posto da passeggero (solo alleati) più vicino
 if(P.hp>0&&!(P.vid>=0)&&!P.air&&!G.over&&!G.ext)for(const v of L){if(v.dead)continue;const d=Math.hypot(v.x-P.x,v.y-P.y)-VEH_T[v.k].r;if(d>=bd)continue;
  const s=vehSeatFor(P,v);if(s){bd=d;best=v;bs=s}}
 VHC.near=best;VHC.ns=bs}
// passeggeri (giocatori): posizione, velocità e quota del mezzo; scendono se il mezzo non c'è più, se muoiono o all'estrazione
function vehPasTick(){
 for(const q of[P,...Object.values(others)]){if(!q||!(q.vid>=0)||!q.pas)continue;const v=VHC.list[q.vid];
  if(!v||v.dead){q.vid=-1;q.vk=-1;q.pas=0;q.air=false;q.z=0;continue}
  if(q.hp<=0||G.ext){vehLeave(q,v.x,v.y,v.h,G.ext?1:0);continue}
  const d=vehDriver(v),fly=!!(vehFly(VEH_T[v.k])&&d&&d.air);
  q.x=v.x;q.y=v.y;if(q!==P){q.tx=v.x;q.ty=v.y}q.h=q.mh=v.h;q.vx=d?d.vx||0:0;q.vy=d?d.vy||0:0;q.air=fly;q.z=fly?1:0}}
// ===== VIP a bordo (solo host): salgono se restano accanto a un mezzo fermo con giocatori a bordo e un posto libero; scendono se a bordo non resta nessun giocatore =====
const vipActive=w=>w.hp>0&&!w.dead&&!!(Mi().vipActive&&Mi().vipActive(w));   // la missione dice quando il VIP può salire (recuperato, non ancora in salvo)
function vehVipOut(w,v){const T=VEH_T[v.k],h=v.h,px=-Math.sin(h),py=Math.cos(h),d=T.r+(w.rr||16)+6;let x=v.x,y=v.y;
 for(const[a,b]of[[-px*d,-py*d],[px*d,py*d],[-Math.cos(h)*d,-Math.sin(h)*d],[Math.cos(h)*d,Math.sin(h)*d]])if(!inWater(v.x+a,v.y+b,(w.rr||16)+4)&&clearAt(v.x+a,v.y+b,(w.rr||16)+2)){x=v.x+a;y=v.y+b;break}
 w.inV=-1;w.vbT=0;w.x=x;w.y=y;w.tx=x;w.ty=y;w.vx=w.vy=0;w.path=null;w.pi=0;w.pt=0;w.stk=0;w.sk=0;w.lx=x;w.ly=y;w.gh=0;w.tc=1;
 sfxAt(SFX_LIST.toGrunt,.6,x,y,60)}
function vehVipTick(dt){const L=vehVipList();if(!L.length)return;
 for(const w of L){if(w.inV==null)w.inV=-1;
  if(w.inV>=0){const v=VHC.list[w.inV];
   if(!v||v.dead||!vipActive(w)||!vehPeople(v).length){if(v&&!v.dead&&w.hp>0&&!w.dead)vehVipOut(w,v);else w.inV=-1;continue}   // nessun giocatore a bordo (o VIP in salvo): scende
   w.x=v.x;w.y=v.y;w.h=v.h;w.vx=w.vy=0;continue}
  if(!vipActive(w)){w.vbT=0;continue}
  let best=null;
  for(const v of VHC.list){if(v.dead||!vehPeople(v).length||vehPasN(v)>=(VEH_T[v.k].seats|0))continue;
   const d=vehDriver(v);if(d&&(d.air||Math.hypot(d.vx||0,d.vy||0)>VEH_VIP_V))continue;   // mezzo in volo o in corsa: il VIP aspetta
   if(Math.hypot(w.x-v.x,w.y-v.y)-VEH_T[v.k].r<VEH_VIP_R){best=v;break}}
  if(!best){w.vbT=0;continue}
  w.vbT=(w.vbT||0)+dt;
  if(w.vbT>=VEH_VIP_T){w.vbT=0;w.inV=best.id;fxSpawn(w.x,w.y,'#5ee0c0',10,true,35);sfxAt(SFX_LIST.toGrunt,.6,w.x,w.y,60);announce((w.n?'VIP '+w.n:'VIP')+' a bordo: '+VEH_T[best.k].n)}}}

// ===== rete =====
// stato completo dei mezzi (welcome e snapshot completi): [x, y, scafo, vita, pilota, distrutto], indice = id
const vehPack=()=>VHC.list.map(v=>[Math.round(v.x),Math.round(v.y),Math.round(v.h*100)/100,Math.max(0,Math.ceil(v.hp)),v.drv,v.dead?1:0]);
function vehUnpack(a){if(!Array.isArray(a))return;
 for(let i=0;i<a.length&&i<VHC.list.length;i++){const v=VHC.list[i],e=a[i];if(!e)continue;
  if(e[5]){if(!v.dead){for(const q of vehPeople(v,[]))vehLeave(q,v.x,v.y,v.h,1);v.dead=1;v.drv=-1;v.hp=0}continue}   // distrutto mentre non c'eravamo: niente effetti
  v.hp=e[3];if(e[4]<0&&v.drv<0){v.x=e[0];v.y=e[1];v.h=e[2]}}}   // i mezzi guidati li sposta il loro pilota; chi guida cosa lo dicono le righe dei giocatori (vehSnap)
// riga di un giocatore nello snapshot: vid = veicolo guidato secondo l'host, hp = sua vita
function vehSnap(q,vid,hp,pas){if(vid==null)return;vid=vid|0;pas=pas?1:0;
 if(vid!==q.vid||(vid>=0&&pas!==(q.pas|0))){
  const lv=()=>{if(q.vid>=0){const T=VEH_T[q.vk];vehLeave(q,q.x,q.y,!q.pas&&T&&T.fly?q.h:q.mh)}};
  if(vid<0)lv();
  else{const v=VHC.list[vid];if(v&&!v.dead){lv();vehEnter(q,v,pas)}}}
 if(vid>=0&&VHC.list[vid])VHC.list[vid].hp=+hp||0}
// salire: il client chiede, l'host controlla (mezzo libero e vicino) e lo rimanda a tutti, mittente compreso
Handlers.vb=(m,c)=>{
 if(NET.host){const q=others[c.pid],v=VHC.list[m.vid|0];
  if(!q||q.hp<=0||q.air||q.vid>=0||!v||v.dead||Math.hypot(q.tx-v.x,q.ty-v.y)>VEH_T[v.k].r+VEH_USE_R+80)return;
  const s=vehSeatFor(q,v);if(!s)return;   // posto di guida libero → guida; altrimenti passeggero se c'è posto e sono alleati
  vehEnter(q,v,s==='p');bcast({t:'vb',id:c.pid,vid:v.id,p:s==='p'?1:0})}
 else{const q=m.id===NET.id?P:others[m.id],v=VHC.list[m.vid|0];if(q&&v)vehEnter(q,v,!!m.p)}};
// scendere: posizione del client se plausibile
Handlers.vl=(m,c)=>{
 if(NET.host){const q=others[c.pid];if(!q||q.vid<0)return;const vid=q.vid;let x=+m.x,y=+m.y;if(!(Math.hypot(x-q.tx,y-q.ty)<200)){x=q.x;y=q.y}const h=+m.h||0;
  vehLeave(q,x,y,h);bcast({t:'vl',id:c.pid,vid,x:Math.round(x),y:Math.round(y),h:Math.round(h*100)/100})}
 else{const q=m.id===NET.id?P:others[m.id];if(q&&q.vid>=0)vehLeave(q,+m.x,+m.y,+m.h)}};
// mezzi parcheggiati spinti dal traffico (deciso dall'host): [id, x, y]
Handlers.vp=m=>{if(NET.host)return;for(const e of m.l){const v=VHC.list[e[0]|0];if(v&&!v.dead&&v.drv<0){v.x=+e[1];v.y=+e[2]}}};
// mezzo distrutto (deciso dall'host)
Handlers.vx=m=>{if(NET.host)return;vehDestroy(VHC.list[m.vid|0],null)};
// spinta subita da un investimento (deathmatch)
Handlers.kb=m=>{if(NET.host)return;P.x+=+m.x||0;P.y+=+m.y||0;push(P,PR_PUSH,1);hurtFx(P.x,P.y)};
// albero abbattuto dal mezzo pesante di un client
Handlers.vt=(m,c)=>{if(!NET.host)return;const q=others[c.pid],o=M&&M.obs[m.id|0];
 if(!q||q.vid<0||!VEH_T[q.vk].crush||!o||o.dead||o.t!=='t'||Math.hypot(o.x-q.tx,o.y-q.ty)>VEH_T[q.vk].r+o.r+120)return;
 damageObs(o,o.hp+1,null)};


// ====================================================================================================
// MACCHINE CIVILI VOLANTI (prima nel file AGsky.js)
/* scenografia leggera, stesso schema delle auto civili in strada).
   REGOLE:
   - le rotte nascono dal seed: rette che attraversano la mappa (quasi sempre sopra una città) ed escono oltre il bordo;
     la posizione dipende solo dall'orologio dei civili CIV.t (già sincronizzato con lo snapshot): ogni client le calcola da sé, niente rete;
   - a fine rotta la macchina ricompare all'inizio: entrambi i punti sono fuori mappa (SKY_EDGE), il salto non si vede;
   - niente collisioni con edifici, alberi o acqua (volano); stanno nello strato aereo: le colpiscono i colpi con tz -1 o 1 e le esplosioni;
   - la distruzione la decide l'host ('sk' a tutti, elenco dei distrutti nel 'welcome'); chi ne abbatte una perde CIV_PEN kill, come per i civili;
   - disegno: immagini pronte create una volta sola per tipo e colore (con la loro ombra), tetto di disegni per qualità, solo quelle a schermo;
   - suono: un solo loop (motore del jet a volume dei motori dell'AI) che segue la macchina più vicina (aiMoveSnd, qui sotto).
   Valori: SKY_MIN, SKY_PER, SKY_MAX, SKY_EDGE, SKY_T, SKY_COLS, SKY_DRAW in AGconf.js. */
// ====================================================================================================
const SKY={n:0,AX:null,AY:null,DX:null,DY:null,L:null,S0:null,V:null,H:null,T:null,C:null,SH:null,D:null,VA:null,X:null,Y:null};

// ===== creazione dal seed (uguale su host e client) =====
function skyInit(){const S=SKY;S.n=0;if(!M||M.hi)return;
 const R=rng((M.seed|0)+5303),cities=M.sites.filter(s=>s.k=='g'),n=Math.min(SKY_MAX,SKY_MIN+cities.length*SKY_PER),E=SKY_EDGE;
 const F=()=>new Float32Array(n);
 S.AX=F();S.AY=F();S.DX=F();S.DY=F();S.L=F();S.S0=F();S.V=F();S.H=F();S.SH=F();S.VA=F();S.X=F();S.Y=F();
 S.T=new Uint8Array(n);S.C=new Uint8Array(n);S.D=new Uint8Array(n);
 const wsum=SKY_T.reduce((a,t)=>a+t.wt,0),pick=()=>{let x=R()*wsum;for(let k=0;k<SKY_T.length;k++){x-=SKY_T[k].wt;if(x<0)return k}return 0};
 for(let i=0;i<n;i++){
  let px,py;   // punto di passaggio: dentro una città (75%) o in un punto qualunque
  if(cities.length&&R()<.75){const c=cities[R()*cities.length|0],a=R()*TAU,d=Math.sqrt(R())*c.r;px=c.x+Math.cos(a)*d;py=c.y+Math.sin(a)*d}
  else{px=200+R()*(WW-400);py=200+R()*(WH-400)}
  const a=R()*TAU,dx=Math.cos(a),dy=Math.sin(a);
  let t0=-1e9,t1=1e9;   // tratto della retta dentro il riquadro allargato [-E, W+E]: entra e esce fuori mappa
  for(const[p,d,W]of[[px,dx,WW],[py,dy,WH]])if(Math.abs(d)>1e-6){let ta=(-E-p)/d,tb=(W+E-p)/d;if(ta>tb){const q=ta;ta=tb;tb=q}if(ta>t0)t0=ta;if(tb<t1)t1=tb}
  const k=pick(),T=SKY_T[k];
  S.AX[i]=px+dx*t0;S.AY[i]=py+dy*t0;S.DX[i]=dx;S.DY[i]=dy;S.L[i]=Math.max(1,t1-t0);S.H[i]=a;
  S.T[i]=k;S.C[i]=R()*SKY_COLS.length|0;S.V[i]=T.v[0]+R()*(T.v[1]-T.v[0]);S.S0[i]=R()*S.L[i];S.SH[i]=16+R()*14}   // SH = quota (distanza dell'ombra)
 S.n=n;skyTick(0)}

// ===== ogni fotogramma: solo una moltiplicazione per macchina =====
function skyTick(dt){const S=SKY;if(!S.n)return;
 if(!CIV.n)CIV.t+=dt;   // mappa senza civili: l'orologio lo fa avanzare questo modulo (civTick non lo tocca)
 const t=CIV.t;
 for(let i=0;i<S.n;i++){if(S.D[i])continue;const s=(S.S0[i]+S.V[i]*t)%S.L[i];S.X[i]=S.AX[i]+S.DX[i]*s;S.Y[i]=S.AY[i]+S.DY[i]*s}}

// ===== colpi ed esplosioni (solo host) =====
function skyHitB(b){const S=SKY;   // true = il proiettile si ferma (il razzo non distrugge da sé: ci pensa la sua esplosione)
 for(let i=0;i<S.n;i++){if(S.D[i])continue;const r=SKY_T[S.T[i]].r,dx=b.x-S.X[i],dy=b.y-S.Y[i];
  if(dx>r||dx<-r||dy>r||dy<-r||dx*dx+dy*dy>=r*r)continue;
  if(!b.ex)skyKill(i,b.o);return true}
 return false}
function skyArea(x,y,r,o){const S=SKY;for(let i=0;i<S.n;i++)if(!S.D[i]&&Math.hypot(S.X[i]-x,S.Y[i]-y)<r+SKY_T[S.T[i]].r)skyKill(i,o)}
// rem = evento arrivato dall'host (niente penalità né rete) · quiet = chi entra in partita: già distrutta, niente effetti
function skyKill(i,o,rem,quiet){const S=SKY;if(i<0||i>=S.n||S.D[i])return;S.D[i]=1;if(quiet)return;
 const x=S.X[i],y=S.Y[i],gx=x+S.SH[i],gy=y+S.SH[i]*1.3;   // gx,gy: punto a terra sotto la macchina (dove sta la sua ombra)
 fxBoom(x,y,'unit',34);fxSpawn(x,y,'#ffd23f',8,true,40);sfxAt(SFX_LIST.boom,.8,x,y,60);
 if(!inWater(gx,gy,0)){makeBlood(gx,gy,1.2,true);craterAdd(gx,gy,22)}   // il rottame cade: olio e piccolo cratere
 if(rem)return;
 if(NET.on&&NET.host)bcast({t:'sk',i});
 if(o!=null&&o>=0&&o<1000){const q=o===NET.id?P:others[o];if(q){q.kills=(q.kills|0)-CIV_PEN;if(q===P)say('Civile ucciso: -'+CIV_PEN+' kill')}}}

// ===== rete =====
const skyDeadPack=()=>{const a=[];for(let i=0;i<SKY.n;i++)if(SKY.D[i])a.push(i);return a};
function skyUnpack(a){if(Array.isArray(a))for(const i of a)skyKill(i|0,null,1,1)}
Handlers.sk=m=>{if(NET.host)return;skyKill(m.i|0,null,1)};

// ===== disegno: immagini pronte (tipo × colore), ognuna con la sua ombra nera, create alla prima richiesta =====
const SKYS=[],SKY_IW=64,SKY_IH=40,SKY_OS=2;   // dimensione dell'immagine in px del mondo · sovracampionamento
function skyArt(g,k,c0,c1){g.lineJoin='round';g.lineWidth=1.2;g.strokeStyle='#111';
 const glass='#9fd8ff',pad=(x,y,rx,ry)=>{g.fillStyle='#1d2a33';g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();g.strokeStyle='rgba(120,230,255,.85)';g.lineWidth=1.4;g.stroke();g.strokeStyle='#111';g.lineWidth=1.2};
 const rr=(x,y,w,h,r,f,s)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=f;g.fill();if(s)g.stroke()};
 if(k===0){   // berlina volante: 4 pattini a levitazione
  for(const[x,y]of[[11,-9],[11,9],[-11,-9],[-11,9]])pad(x,y,5,3);
  rr(-17,-8,34,16,6,c0,1);rr(-7,-6,14,12,4,c1);rr(5,-5.5,6,11,2,glass);rr(-11,-5,4,10,1.5,'#6fa8c8');
  g.fillStyle='#fff';g.fillRect(15,-6,2,2);g.fillRect(15,4,2,2);g.fillStyle='#ff3b3b';g.fillRect(-17,-6,2,2);g.fillRect(-17,4,2,2)}
 else if(k===1){   // taxi drone: 4 rotori
  g.strokeStyle='#222';g.lineWidth=2.5;g.beginPath();for(const[x,y]of[[13,-11],[13,11],[-13,-11],[-13,11]]){g.moveTo(0,0);g.lineTo(x,y)}g.stroke();
  for(const[x,y]of[[13,-11],[13,11],[-13,-11],[-13,11]]){g.fillStyle='rgba(200,220,230,.25)';g.strokeStyle='rgba(220,235,245,.7)';g.lineWidth=1;g.beginPath();g.arc(x,y,7,0,TAU);g.fill();g.stroke();g.fillStyle='#222';g.beginPath();g.arc(x,y,2,0,TAU);g.fill()}
  g.strokeStyle='#111';g.lineWidth=1.2;rr(-11,-7,22,14,6,c0,1);g.fillStyle=glass;g.beginPath();g.ellipse(4,0,5.5,4.5,0,0,TAU);g.fill();rr(-6,-2,4,4,1,c1)}
 else if(k===2){   // furgone volante
  for(const[x,y]of[[13,-10],[13,10],[-13,-10],[-13,10]])pad(x,y,5.5,3);
  rr(-20,-9,40,18,4,c0,1);rr(9,-8,10,16,3,c1);rr(15,-6.5,4,13,1.5,glass);
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.beginPath();g.moveTo(-17,0);g.lineTo(7,0);g.stroke();
  g.fillStyle='#ff3b3b';g.fillRect(-20,-7,2,3);g.fillRect(-20,4,2,3)}
 else{   // sportiva volante: cuneo con alette e propulsori
  g.fillStyle='rgba(255,160,60,.45)';for(const y of[-3.5,3.5]){g.beginPath();g.arc(-20,y,4.5,0,TAU);g.fill()}
  g.fillStyle='#ff9a3a';for(const y of[-3.5,3.5]){g.beginPath();g.arc(-19,y,2.4,0,TAU);g.fill()}
  g.fillStyle=c1;for(const s of[-1,1]){g.beginPath();g.moveTo(-12,9*s);g.lineTo(-20,13*s);g.lineTo(-17,5*s);g.closePath();g.fill();g.stroke()}
  g.beginPath();g.moveTo(21,0);g.lineTo(4,-8);g.lineTo(-14,-9);g.lineTo(-18,-5);g.lineTo(-18,5);g.lineTo(-14,9);g.lineTo(4,8);g.closePath();g.fillStyle=c0;g.fill();g.stroke();
  g.fillStyle=glass;g.beginPath();g.ellipse(1,0,7,3.8,0,0,TAU);g.fill()}}
function skySpr(j){const sea=typeof thExt==='function'&&thExt()=='sea',jj=j+(sea?1000:0);let s=SKYS[jj];if(s)return s;   // fondale marino: al posto delle macchine volanti, sottomarini (xSkySub in AGmapX.js)
 const k=(j/SKY_COLS.length)|0,col=SKY_COLS[j%SKY_COLS.length],mk=()=>{const c=document.createElement('canvas');c.width=SKY_IW*SKY_OS;c.height=SKY_IH*SKY_OS;return c};
 const im=mk(),g=im.getContext('2d');g.setTransform(SKY_OS,0,0,SKY_OS,SKY_IW*SKY_OS/2,SKY_IH*SKY_OS/2);if(sea)xSkySub(g,k,col[0],col[1]);else skyArt(g,k,col[0],col[1]);
 const sh=mk(),h=sh.getContext('2d');h.drawImage(im,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#000';h.fillRect(0,0,sh.width,sh.height);   // ombra: stessa sagoma, nera
 return SKYS[jj]={im,sh}}
// chiamata dopo le unità volanti: ombra a terra spostata con la quota, poi la macchina · si vedono come le unità in volo (entro la visuale, sempre sopra la nebbia)
function skyDraw(ldt){const S=SKY;if(!S.n)return;
 const VW=W/zoom,VH=H/zoom,x0=camX-70,y0=camY-70,x1=camX+VW+70,y1=camY+VH+70;
 let lim=SKY_DRAW[G.q>=2?2:G.q==1?1:0];const hw=SKY_IW/2,hh=SKY_IH/2;
 for(let i=0;i<S.n&&lim>0;i++){if(S.D[i])continue;const x=S.X[i],y=S.Y[i];if(x<x0||x>x1||y<y0||y>y1)continue;
  const tg=seen(x,y,true)?1:0;S.VA[i]+=(tg-S.VA[i])*Math.min(1,10*ldt);const a=S.VA[i];if(a<.03)continue;lim--;
  const s=skySpr(S.T[i]*SKY_COLS.length+S.C[i]),h=S.H[i],d=S.SH[i];
  if(!(M.th==8&&xVoid(x+d,y+d*1.3,0))){ctx.save();ctx.translate(x+d,y+d*1.3);ctx.rotate(h);ctx.globalAlpha=a*.28;ctx.drawImage(s.sh,-hw,-hh,SKY_IW,SKY_IH);ctx.restore()}   // ombra a terra (nella stazione orbitale non sul vuoto)
  ctx.save();ctx.translate(x,y);ctx.rotate(h);ctx.globalAlpha=a;ctx.drawImage(s.im,-hw,-hh,SKY_IW,SKY_IH);ctx.restore()}             // macchina
 ctx.globalAlpha=1}


// ====================================================================================================
// DIRIGIBILI CIVILI: disarmati e neutrali, vagano lentamente a caso sopra la mappa (solo esterni: Città, Base lunare, Base marziana, Stazione orbitale · BLM_TH)
/* REGOLE (stesso schema delle macchine volanti):
   - nascono dal seed: quanti dipende dalla densità (BLM_N); la rotta è una somma di onde lente (percorso morbido e "casuale") che dipende solo
     dall'orologio dei civili CIV.t, già sincronizzato: ogni client li vede nello stesso punto, niente posizioni in rete;
   - strato aereo: li colpiscono i colpi con tz -1 o 1 e le esplosioni; il colpo si ferma sull'involucro su tutti i client, i danni li conta solo l'host;
   - distrutti (BLM_HP): l'host lo manda a tutti ('bk'), elenco nel 'welcome'; chi lo abbatte perde CIV_PEN kill, come per i civili;
   - nessuno li attacca e loro non attaccano nessuno (non sono unità). Valori in AGconf.js (BLM_*). */
// ====================================================================================================
const BLM={n:0,L:[]};   // L: {cx,cy,ax,ay,bx,by,w1,w2,w3,w4,p1,p2,p3,p4,c,hp,d,x,y,h,va,dm}
function blmInit(){BLM.n=0;BLM.L=[];if(!M||M.hi||!BLM_TH.includes(M.th|0))return;
 const R=rng((M.seed|0)+9137),pi=clamp(PROFILES.findIndex(q=>q.n==M.profile),0,BLM_N.length-1),nb=BLM_N[pi],n=nb[0]+Math.floor(R()*(nb[1]-nb[0]+1));
 for(let i=0;i<n;i++){const ax=WW*(.12+R()*.16),ay=WH*(.12+R()*.16),bx=WW*(.04+R()*.08),by=WH*(.04+R()*.08),v=BLM_V[0]+R()*(BLM_V[1]-BLM_V[0]);
  // pulsazioni scelte perché la velocità media sia circa v: ω ≈ v / ampiezza (le onde piccole un po' più rapide)
  const w1=v/Math.hypot(ax,ay)*(.8+R()*.4),w2=w1*(1.7+R()*.8),w3=w1*(.7+R()*.6),w4=w3*(1.5+R()*.9);
  BLM.L.push({cx:WW*(.35+R()*.3),cy:WH*(.35+R()*.3),ax,ay,bx,by,w1,w2,w3,w4,p1:R()*TAU,p2:R()*TAU,p3:R()*TAU,p4:R()*TAU,c:R()*BLM_COLS.length|0,hp:BLM_HP,d:0,x:0,y:0,h:0,va:0,dm:0,v:R()*BLM_VAR|0})}   // v: disegno (0 classico, 1 scafo corazzato, 2 doppio scafo)
 BLM.n=n;blmTick(0)}
function blmPos(b,t){return[clamp(b.cx+b.ax*Math.sin(b.w1*t+b.p1)+b.bx*Math.sin(b.w2*t+b.p2),250,WW-250),clamp(b.cy+b.ay*Math.sin(b.w3*t+b.p3)+b.by*Math.sin(b.w4*t+b.p4),250,WH-250)]}
function blmTick(dt){if(!BLM.n)return;if(!CIV.n&&!SKY.n)CIV.t+=dt;const t=CIV.t;   // senza civili né macchine volanti l'orologio lo fa avanzare questo modulo
 for(const b of BLM.L){if(b.d)continue;const p=blmPos(b,t),q=blmPos(b,t+1.5);b.x=p[0];b.y=p[1];const dx=q[0]-p[0],dy=q[1]-p[1];
  if(dx*dx+dy*dy>.5){const a=Math.atan2(dy,dx);b.h=dt?b.h+clamp(ad(a,b.h),-.4*dt,.4*dt):a}   // il muso segue la rotta, girando piano
  if(b.dm>0)b.dm-=dt}}
// distanza dall'involucro (ellisse lunga 2·BLM_R, larga BLM_R·.8 nel verso del muso)
function blmIn(b,x,y,m){const dx=x-b.x,dy=y-b.y,c=Math.cos(b.h),s=Math.sin(b.h),w=(b.v==2||b.v==3||b.v==6||b.v==8)?.6:.42,u=(dx*c+dy*s)/(BLM_R+m),v=(-dx*s+dy*c)/(BLM_R*w+m);return u*u+v*v<1}
function blmHitB(b,A){for(let i=0;i<BLM.n;i++){const z=BLM.L[i];if(z.d||!blmIn(z,b.x,b.y,0))continue;
  if(b.pierce){b.hz=b.hz||new Set();if(b.hz.has('bl'+i))continue;b.hz.add('bl'+i)}   // il cannone perforante lo attraversa: un danno solo
  if(A&&!b.ex)blmDmg(i,b.dmg,b.o);impact(b.x,b.y,'#e6e0d0');return true}return false}
function blmArea(x,y,r,o,dmg){for(let i=0;i<BLM.n;i++){const z=BLM.L[i];if(!z.d&&blmIn(z,x,y,r))blmDmg(i,dmg,o)}}
function blmDmg(i,d,o){const z=BLM.L[i];if(z.d)return;z.hp-=Math.max(1,d);z.dm=.15;if(z.hp<=0)blmKill(i,o)}
// rem = evento dall'host · quiet = chi entra a partita in corso (già distrutto, niente effetti)
function blmKill(i,o,rem,quiet){const z=BLM.L[i];if(!z||z.d)return;z.d=1;if(quiet)return;
 for(let k=0;k<4;k++){const c=Math.cos(z.h),s=Math.sin(z.h),f=(k-1.5)*BLM_R*.5;fxBoom(z.x+c*f,z.y+s*f,'unit',40)}fxSpawn(z.x,z.y,'#ffd23f',16,true,60);sfxAt(SFX_LIST.boom,1,z.x,z.y,0);
 const gx=z.x+60,gy=z.y+78;if(!inWater(gx,gy,0)&&!(M.th==8&&xVoid(gx,gy,0))){makeBlood(gx,gy,2,true);craterAdd(gx,gy,40)}   // il relitto cade dove stava l'ombra
 if(rem)return;
 if(NET.on&&NET.host)bcast({t:'bk',i});
 if(o!=null&&o>=0&&o<1000){const q=o===NET.id?P:others[o];if(q){q.kills=(q.kills|0)-CIV_PEN;if(q===P)say('Dirigibile civile abbattuto: -'+CIV_PEN+' kill')}}}
const blmDeadPack=()=>{const a=[];for(let i=0;i<BLM.n;i++)if(BLM.L[i].d)a.push(i);return a};
function blmUnpack(a){if(Array.isArray(a))for(const i of a)blmKill(i|0,null,1,1)}
Handlers.bk=m=>{if(NET.host)return;blmKill(m.i|0,null,1)};
// disegno: immagine pronta per colore (con ombra), creata alla prima richiesta · sopra tutto lo strato aereo, ombra lontana (vola alto)
const BLM_VAR=9;   // disegni dei dirigibili: 0..2 classici · 3..8 cargo sci-fi
const BLMS=[],BLM_IW=150,BLM_IH=64,BLM_OS=2;
function blmArt(g,c0,c1){g.lineJoin='round';
 g.fillStyle='#3a3d44';g.beginPath();g.roundRect(-14,-6,30,12,4);g.fill();g.fillStyle='#9fd8ff';for(let x=-10;x<12;x+=6)g.fillRect(x,-4,3,8);   // gondola con i finestrini (sotto l'involucro: si vede ai lati)
 for(const s of[-1,1]){g.fillStyle=c1;g.beginPath();g.moveTo(-50,s*8);g.lineTo(-70,s*26);g.lineTo(-74,s*26);g.lineTo(-66,s*6);g.closePath();g.fill();g.strokeStyle='#111';g.lineWidth=1;g.stroke()}   // impennaggi
 const gr=g.createLinearGradient(0,-24,0,24);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,c0);gr.addColorStop(1,'#8a8478');
 g.fillStyle=gr;g.beginPath();g.ellipse(0,0,68,22,0,0,TAU);g.fill();g.strokeStyle='#222';g.lineWidth=1.3;g.stroke();
 g.save();g.beginPath();g.ellipse(0,0,68,22,0,0,TAU);g.clip();g.fillStyle=c1;g.fillRect(-30,-24,9,48);g.fillRect(18,-24,9,48);g.fillStyle='rgba(0,0,0,.15)';g.fillRect(-68,10,136,14);g.restore();   // strisce e ombreggiatura
 g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1;g.beginPath();g.moveTo(-60,0);g.lineTo(62,0);g.stroke();
 g.fillStyle='#ff3b3b';g.beginPath();g.arc(-66,0,2,0,TAU);g.fill();g.fillStyle='#7dff8a';g.beginPath();g.arc(66,0,2,0,TAU);g.fill()}   // luci di posizione
// disegno 1: scafo corazzato a sezione ottagonale, piastre metalliche rivettate, dorsale luminosa, gondole dei motori con ugelli azzurri
function blmArt1(g,c0,c1){g.lineJoin='miter';const H=[[66,0],[56,-12],[30,-20],[-44,-20],[-62,-12],[-66,0],[-62,12],[-44,20],[30,20],[56,12]],path=()=>{g.beginPath();H.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
 for(const s of[-1,1]){g.fillStyle='#2c3038';g.fillRect(-48,s>0?16:-21,18,5);g.fillStyle='#4a505b';g.beginPath();g.roundRect(-58,s*24-5,30,10,2);g.fill();g.strokeStyle='#111';g.lineWidth=1;g.stroke();   // gondole laterali dei motori
  g.fillStyle='rgba(90,210,255,.35)';g.beginPath();g.arc(-62,s*24,6,0,TAU);g.fill();g.fillStyle='#7fe3ff';g.beginPath();g.arc(-60,s*24,3,0,TAU);g.fill()}
 const gr=g.createLinearGradient(0,-20,0,20);gr.addColorStop(0,'#c9ced6');gr.addColorStop(.45,'#7d848f');gr.addColorStop(1,'#3d424b');g.fillStyle=gr;path();g.fill();
 g.save();path();g.clip();g.globalAlpha=.35;g.fillStyle=c0;g.fillRect(-70,-22,140,44);g.globalAlpha=1;   // tinta dello scafo
  g.strokeStyle='rgba(20,22,28,.55)';g.lineWidth=.8;g.beginPath();for(let x=-50;x<56;x+=14){g.moveTo(x,-22);g.lineTo(x,22)}g.moveTo(-66,-10);g.lineTo(60,-10);g.moveTo(-66,10);g.lineTo(60,10);g.stroke();   // giunti delle piastre
  g.fillStyle='rgba(255,255,255,.35)';for(let x=-50;x<56;x+=14)for(const y of[-15,-5,5,15])g.fillRect(x+1.5,y,1,1);   // rivetti
  g.fillStyle=c1;g.fillRect(-40,-20,6,40);g.fillRect(14,-20,6,40);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(-70,8,140,14);g.restore();
 g.strokeStyle='#15181d';g.lineWidth=1.4;path();g.stroke();
 g.fillStyle='#1b2a35';g.beginPath();g.moveTo(58,-7);g.lineTo(64,0);g.lineTo(58,7);g.lineTo(50,5);g.lineTo(50,-5);g.closePath();g.fill();g.fillStyle='rgba(140,220,255,.7)';g.fillRect(52,-3,6,2);   // cabina di prua
 g.strokeStyle='rgba(120,235,255,.9)';g.lineWidth=1.6;g.beginPath();g.moveTo(-58,0);g.lineTo(46,0);g.stroke();g.strokeStyle='rgba(120,235,255,.25)';g.lineWidth=5;g.stroke();   // dorsale luminosa
 for(const s of[-1,1]){g.fillStyle=c1;g.beginPath();g.moveTo(-60,s*10);g.lineTo(-74,s*20);g.lineTo(-70,s*8);g.closePath();g.fill();g.strokeStyle='#111';g.lineWidth=1;g.stroke()}
 g.fillStyle='#ff3b3b';g.beginPath();g.arc(-66,0,2,0,TAU);g.fill();g.fillStyle='#7dff8a';g.beginPath();g.arc(66,0,2,0,TAU);g.fill()}
// disegno 2: doppio scafo squadrato hi-tech, ponte di comando centrale, anelli di levitazione, antenna e luci ambra
function blmArt2(g,c0,c1){g.lineJoin='round';
 const hull=y=>{const gr=g.createLinearGradient(0,y-11,0,y+11);gr.addColorStop(0,'#d6dbe2');gr.addColorStop(.5,'#8a919c');gr.addColorStop(1,'#454b55');g.fillStyle=gr;g.beginPath();g.moveTo(64,y-5);g.lineTo(58,y-11);g.lineTo(-60,y-11);g.lineTo(-66,y-6);g.lineTo(-66,y+6);g.lineTo(-60,y+11);g.lineTo(58,y+11);g.lineTo(64,y+5);g.closePath();g.fill();
  g.strokeStyle='#15181d';g.lineWidth=1.2;g.stroke();g.save();g.clip();g.fillStyle=c0;g.globalAlpha=.3;g.fillRect(-70,y-12,140,24);g.globalAlpha=1;
  g.strokeStyle='rgba(15,18,24,.5)';g.lineWidth=.8;g.beginPath();for(let x=-48;x<58;x+=18){g.moveTo(x,y-12);g.lineTo(x,y+12)}g.stroke();g.fillStyle=c1;g.fillRect(-66,y-2,124,4);g.restore();   // pannelli e fascia colorata
  g.fillStyle='#7fe3ff';g.fillRect(-69,y-4,3,8);g.fillStyle='rgba(120,235,255,.3)';g.fillRect(-75,y-6,7,12);   // ugello posteriore
  g.fillStyle='#ffb000';for(let x=-40;x<50;x+=30){g.beginPath();g.arc(x,y+(y<0?-9:9),1.3,0,TAU);g.fill()}};   // luci ambra lungo il fianco
 hull(-15);hull(15);
 g.fillStyle='#3a3f48';g.fillRect(-30,-6,56,12);g.strokeStyle='#15181d';g.lineWidth=1;g.strokeRect(-30,-6,56,12);   // traversa che unisce i due scafi
 for(const x of[-18,12]){g.strokeStyle='rgba(120,235,255,.85)';g.lineWidth=1.5;g.beginPath();g.ellipse(x,0,6,4,0,0,TAU);g.stroke();g.fillStyle='rgba(120,235,255,.18)';g.fill()}   // anelli di levitazione
 g.fillStyle='#565d68';g.beginPath();g.roundRect(28,-9,20,18,3);g.fill();g.strokeStyle='#15181d';g.stroke();g.fillStyle='rgba(140,220,255,.75)';g.fillRect(42,-6,4,12);   // ponte di comando
 g.strokeStyle='#cfd4db';g.lineWidth=1;g.beginPath();g.moveTo(34,0);g.lineTo(20,0);g.stroke();g.fillStyle='#ff3b3b';g.beginPath();g.arc(20,0,1.6,0,TAU);g.fill();   // antenna con luce
 g.fillStyle='#ff3b3b';g.beginPath();g.arc(-64,-15,1.8,0,TAU);g.arc(-64,15,1.8,0,TAU);g.fill();g.fillStyle='#7dff8a';g.beginPath();g.arc(63,-15,1.8,0,TAU);g.arc(63,15,1.8,0,TAU);g.fill()}
// disegno 3: portacontainer volante a telaio aperto con 4 pad antigravità agli angoli e 6 container colorati
function blmArt3(g,c0,c1){g.lineJoin='round';
 const pad=(x,y)=>{g.fillStyle='#1d252e';g.beginPath();g.ellipse(x,y,8.5,6.5,0,0,TAU);g.fill();g.strokeStyle='#111';g.lineWidth=1;g.stroke();
  g.strokeStyle='rgba(90,225,255,.9)';g.lineWidth=1.6;g.beginPath();g.ellipse(x,y,5.5,4,0,0,TAU);g.stroke();g.fillStyle='rgba(90,225,255,.28)';g.fill()};
 for(const[px,py]of[[-44,-22],[44,-22],[-44,22],[44,22]]){g.strokeStyle='#39414a';g.lineWidth=4;g.beginPath();g.moveTo(px,0);g.lineTo(px,py);g.stroke();pad(px,py)}
 g.fillStyle='#2a3038';g.fillRect(-64,-4.5,112,9);g.strokeStyle='#111';g.lineWidth=1.1;g.strokeRect(-64,-4.5,112,9);   // trave centrale
 const seed=c1.charCodeAt(1)+c0.charCodeAt(2);
 for(let i=0;i<3;i++)for(const s of[-1,1]){const x=-48+i*30,y=s>0?5.5:-18.5,cc=CONT_COL[(seed+i*3+(s>0?1:4))%CONT_COL.length];
  g.fillStyle=cc;g.fillRect(x,y,26,13);g.strokeStyle='#15181d';g.lineWidth=1;g.strokeRect(x,y,26,13);
  g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=.9;g.beginPath();for(let u=x+4;u<x+24;u+=4){g.moveTo(u,y+1);g.lineTo(u,y+12)}g.stroke();
  g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x+1,y+1,24,2.2)}   // 6 container
 g.fillStyle='#3a424c';g.beginPath();g.roundRect(-68,-12,10,24,2);g.fill();g.strokeStyle='#111';g.stroke();   // blocco motori di poppa
 for(const y of[-7,7]){g.fillStyle='rgba(100,230,255,.35)';g.beginPath();g.arc(-72,y,4.5,0,TAU);g.fill();g.fillStyle='#9ff0ff';g.fillRect(-70,y-2.5,3,5)}
 g.fillStyle=c0;g.beginPath();g.moveTo(67,-6);g.lineTo(62,-12);g.lineTo(44,-12);g.lineTo(44,12);g.lineTo(62,12);g.lineTo(67,6);g.closePath();g.fill();g.stroke();   // cabina corazzata anteriore
 g.fillStyle=c1;g.fillRect(46,-11,5,22);g.fillStyle='#9fd8ff';g.fillRect(58,-7,6,14);
 g.fillStyle='#7dff8a';g.beginPath();g.arc(65,-7,1.4,0,TAU);g.arc(65,7,1.4,0,TAU);g.fill()}
// disegno 4: chiatta cargo a vela solare con serbatoi sferici e reattore a fusione scoperto a poppa
function blmArt4(g,c0,c1){g.lineJoin='round';
 const wing=s=>{g.fillStyle='#162b4d';g.strokeStyle='#0d1522';g.lineWidth=1.1;
  g.beginPath();g.moveTo(22,s*9);g.lineTo(14,s*28);g.lineTo(-28,s*29);g.lineTo(-14,s*10);g.closePath();g.fill();g.stroke();
  g.strokeStyle='rgba(235,195,90,.6)';g.lineWidth=.8;g.beginPath();
  for(let x=-18;x<=14;x+=8){g.moveTo(x,s*11);g.lineTo(x-5,s*27)}g.moveTo(-19,s*19);g.lineTo(17,s*19);g.stroke();
  g.fillStyle='#7fe3ff';g.beginPath();g.arc(-28,s*29,2,0,TAU);g.arc(14,s*28,2,0,TAU);g.fill()};
 wing(-1);wing(1);   // vele solari
 const gr=g.createLinearGradient(0,-13,0,13);gr.addColorStop(0,'#d4dae2');gr.addColorStop(.5,c0);gr.addColorStop(1,'#49525e');
 g.fillStyle=gr;g.beginPath();g.moveTo(69,0);g.quadraticCurveTo(48,-13,8,-13);g.lineTo(-50,-10);g.lineTo(-58,0);g.lineTo(-50,10);g.lineTo(8,13);g.quadraticCurveTo(48,13,69,0);g.closePath();g.fill();
 g.strokeStyle='#15181d';g.lineWidth=1.3;g.stroke();
 g.fillStyle=c1;g.fillRect(34,-8,5,16);
 for(const x of[-14,6,24]){const sg=g.createRadialGradient(x-2,-2,1,x,0,8);sg.addColorStop(0,'#ffffff');sg.addColorStop(.45,'#a8b4c2');sg.addColorStop(1,'#444d58');
  g.fillStyle=sg;g.beginPath();g.arc(x,0,7.5,0,TAU);g.fill();g.strokeStyle='#1d2229';g.lineWidth=1;g.stroke()}   // stive sferiche
 g.fillStyle='#141820';g.beginPath();g.arc(-44,0,9.5,0,TAU);g.fill();   // reattore a fusione a poppa
 g.strokeStyle='rgba(175,115,255,.9)';g.lineWidth=1.8;g.beginPath();g.arc(-44,0,7,0,TAU);g.stroke();
 const pg=g.createLinearGradient(-48,0,-74,0);pg.addColorStop(0,'rgba(170,120,255,.9)');pg.addColorStop(.45,'rgba(90,220,255,.55)');pg.addColorStop(1,'rgba(90,220,255,0)');
 g.fillStyle=pg;g.beginPath();g.moveTo(-49,-5);g.lineTo(-74,0);g.lineTo(-49,5);g.closePath();g.fill();   // scia al plasma
 g.fillStyle='#9fd8ff';g.beginPath();g.ellipse(50,0,8,4.2,0,0,TAU);g.fill()}
// disegno 5: trasporto cisterna criogenica con 6 serbatoi sfalsati, alette termiche e 3 ugelli al plasma
function blmArt5(g,c0,c1){g.lineJoin='round';
 for(const s of[-1,1]){g.fillStyle='#2a3038';g.fillRect(-52,s>0?12:-25,20,13);g.fillStyle='#c94a38';   // alette radiatori posteriori
  for(let x=-50;x<=-34;x+=5)g.fillRect(x,s>0?14:-23,2.5,9)}
 g.fillStyle='#313740';g.fillRect(-62,-7,114,14);g.strokeStyle='#111';g.lineWidth=1.1;g.strokeRect(-62,-7,114,14);   // telaio centrale
 g.strokeStyle='#8a94a0';g.lineWidth=1.6;g.beginPath();g.moveTo(-46,0);g.lineTo(44,0);g.stroke();   // condotto principale
 for(const x of[-34,-8,18])for(const s of[-1,1]){const y=s*11.5;   // 6 serbatoi criogenici
  const tg=g.createRadialGradient(x-2,y-2,1,x,y,10.5);tg.addColorStop(0,'#ffffff');tg.addColorStop(.4,c0);tg.addColorStop(1,'#535c66');
  g.fillStyle=tg;g.beginPath();g.arc(x,y,10,0,TAU);g.fill();g.strokeStyle='#171b21';g.lineWidth=1;g.stroke();
  g.fillStyle=c1;g.fillRect(x-2.5,y-9.5,5,19);g.fillStyle='#5fe3ff';g.beginPath();g.arc(x,y,2,0,TAU);g.fill()}
 g.fillStyle='#252a32';g.beginPath();g.roundRect(-68,-13,12,26,3);g.fill();g.strokeStyle='#111';g.stroke();   // modulo propulsore
 for(const y of[-8,0,8]){g.fillStyle='rgba(80,255,190,.4)';g.beginPath();g.ellipse(-70,y,5,3,0,0,TAU);g.fill();g.fillStyle='#8effd4';g.fillRect(-69,y-2,2.5,4)}
 g.fillStyle='#545c68';g.beginPath();g.moveTo(69,-4);g.lineTo(62,-11);g.lineTo(42,-11);g.lineTo(42,11);g.lineTo(62,11);g.lineTo(69,4);g.closePath();g.fill();g.stroke();
 g.fillStyle='#9fd8ff';g.beginPath();g.roundRect(56,-7,7,14,2);g.fill();
 g.fillStyle='rgba(255,245,200,.14)';g.beginPath();g.moveTo(69,-3);g.lineTo(75,-7);g.lineTo(75,7);g.lineTo(69,3);g.closePath();g.fill()}
// disegno 6: grav-hauler esagonale a disco cargo con tenaglie di attracco anteriori e grande anello di levitazione centrale
function blmArt6(g,c0,c1){g.lineJoin='round';
 const P=[[56,-9],[34,-26],[-36,-27],[-58,-14],[-58,14],[-36,27],[34,26],[56,9]];
 for(const[px,py,a]of[[-44,-22,-.6],[40,-21,.6],[-44,22,.6],[40,21,-.6]]){g.save();g.translate(px,py);g.rotate(a);   // 4 pod direzionali
  g.fillStyle='#252a32';g.fillRect(-7,-4,14,8);g.strokeStyle='#111';g.lineWidth=1;g.strokeRect(-7,-4,14,8);
  g.fillStyle='rgba(100,225,255,.55)';g.beginPath();g.arc(-8,0,3.8,0,TAU);g.fill();g.restore()}
 for(const s of[-1,1]){g.fillStyle='#4a525e';g.beginPath();g.moveTo(46,s*12);g.lineTo(69,s*8);g.lineTo(69,s*13);g.lineTo(44,s*19);g.closePath();g.fill();g.strokeStyle='#111';g.stroke();
  g.fillStyle='#ffb02e';g.beginPath();g.arc(69,s*10.5,2,0,TAU);g.fill()}   // tenaglie anteriori
 const gr=g.createLinearGradient(0,-27,0,27);gr.addColorStop(0,'#cfd5de');gr.addColorStop(.5,c0);gr.addColorStop(1,'#49505a');
 g.fillStyle=gr;g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();g.strokeStyle='#14181e';g.lineWidth=1.3;g.stroke();
 g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;for(let i=0;i<6;i++){const a=i*TAU/6;g.beginPath();g.moveTo(Math.cos(a)*16,Math.sin(a)*16);g.lineTo(Math.cos(a)*46,Math.sin(a)*24);g.stroke()}
 for(const s of[-1,1]){g.fillStyle=c1;g.beginPath();g.roundRect(-24,s>0?18:-23,34,5,2);g.fill()}
 g.fillStyle='#121822';g.beginPath();g.arc(-2,0,15.5,0,TAU);g.fill();   // nucleo ad anello centrale
 g.strokeStyle='rgba(100,235,255,.9)';g.lineWidth=2.4;g.beginPath();g.arc(-2,0,11.5,0,TAU);g.stroke();
 const cg=g.createRadialGradient(-2,0,0,-2,0,9);cg.addColorStop(0,'#ffffff');cg.addColorStop(.4,'#7fe3ff');cg.addColorStop(1,'rgba(140,80,255,.15)');
 g.fillStyle=cg;g.beginPath();g.arc(-2,0,9,0,TAU);g.fill();
 g.fillStyle='#9fd8ff';g.beginPath();g.roundRect(38,-7,7,14,2);g.fill()}
// disegno 7: trenino cargo modulare (motrice anteriore a cuneo + 3 vagoni cargo snodati)
function blmArt7(g,c0,c1){g.lineJoin='round';
 g.fillStyle='#242930';g.fillRect(-58,-3,96,6);   // spina di collegamento
 for(const x of[-41,-8,25]){g.fillStyle='#5cf2ff';g.fillRect(x-1.5,-4.5,3,9)}   // giunti energetici luminosi
 for(const s of[-1,1]){g.fillStyle=c1;g.beginPath();g.moveTo(-62,s*10);g.lineTo(-71,s*21);g.lineTo(-73,s*12);g.closePath();g.fill();g.strokeStyle='#111';g.lineWidth=1;g.stroke()}   // pinne di coda
 for(let k=0;k<3;k++){const x=-68+k*33,col=k==1?c1:c0;   // 3 vagoni cargo
  g.fillStyle='#5c6470';g.beginPath();g.roundRect(x,-12,28,24,4);g.fill();g.strokeStyle='#15181d';g.lineWidth=1.1;g.stroke();
  g.fillStyle=col;g.fillRect(x+3,-9,22,18);g.strokeStyle='rgba(0,0,0,.35)';g.strokeRect(x+3,-9,22,18);
  g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x+5,-2,18,4);
  g.fillStyle='#ffb02e';g.fillRect(x+1,-11,2,2);g.fillRect(x+1,9,2,2)}
 for(const s of[-1,1]){g.fillStyle='#2b313a';g.beginPath();g.roundRect(33,s>0?14:-22,18,8,3);g.fill();g.strokeStyle='#111';g.stroke();   // gondole motrici laterali
  g.fillStyle='rgba(95,225,255,.45)';g.beginPath();g.arc(30,s*18,4.5,0,TAU);g.fill();g.fillStyle='#8ff0ff';g.fillRect(31,s*18-2.5,2.5,5)}
 g.fillStyle=c0;g.beginPath();g.moveTo(69,-5);g.lineTo(62,-14);g.lineTo(31,-14);g.lineTo(31,14);g.lineTo(62,14);g.lineTo(69,5);g.closePath();g.fill();g.strokeStyle='#15181d';g.lineWidth=1.3;g.stroke();   // motrice
 g.fillStyle=c1;g.fillRect(36,-13,7,26);g.fillStyle='#9fd8ff';g.beginPath();g.roundRect(54,-8,8,16,2);g.fill()}
// disegno 8: incrociatore logistico pesante a trimarano con generatori di campo e motori al plasma caldo
function blmArt8(g,c0,c1){g.lineJoin='round';
 for(const s of[-1,1]){g.fillStyle='#3a404a';g.fillRect(-26,s>0?11:-21,11,10);g.fillRect(10,s>0?11:-21,11,10);   // bracci trasversali
  g.fillStyle='rgba(90,225,255,.7)';g.fillRect(-10,s*15.5-1.2,16,2.4);g.fillStyle='rgba(90,225,255,.22)';g.fillRect(-10,s*15.5-3.5,16,7)}   // arco di campo tra i bracci
 for(const s of[-1,1]){const y=s>0?17:-28;g.fillStyle='#5c6472';g.beginPath();g.roundRect(-42,y,76,11,4);g.fill();g.strokeStyle='#15181d';g.lineWidth=1.1;g.stroke();   // scafi laterali
  g.fillStyle=c1;g.fillRect(-36,y+4,60,3);g.fillStyle='#7fe3ff';g.fillRect(-44,y+3,2.5,5)}
 const hg=g.createLinearGradient(0,-14,0,14);hg.addColorStop(0,'#d4dae2');hg.addColorStop(.5,c0);hg.addColorStop(1,'#49505a');
 g.fillStyle=hg;g.beginPath();g.moveTo(68,-5);g.lineTo(58,-13);g.lineTo(-62,-13);g.lineTo(-66,-7);g.lineTo(-66,7);g.lineTo(-62,13);g.lineTo(58,13);g.lineTo(68,5);g.closePath();g.fill();
 g.strokeStyle='#14181e';g.lineWidth=1.3;g.stroke();   // scafo centrale
 for(const x of[-40,-14,12]){g.fillStyle='#2a3038';g.fillRect(x,-8,20,16);g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=.8;g.strokeRect(x,-8,20,16)}   // stive sul ponte
 g.fillStyle='#3c434f';g.beginPath();g.roundRect(34,-11,18,12,2.5);g.fill();g.strokeStyle='#14181e';g.stroke();g.fillStyle='#9fd8ff';g.fillRect(46,-9,4,8);   // torre di comando asimmetrica
 for(const y of[-7,0,7]){g.fillStyle='rgba(255,155,50,.4)';g.beginPath();g.arc(-70,y,4.5,0,TAU);g.fill();g.fillStyle='#ffb648';g.fillRect(-68,y-2.5,2.5,5)}   // 3 motori caldi
 g.fillStyle='#fff6c0';g.fillRect(66,-5,2,2.5);g.fillRect(66,2.5,2,2.5)}
function blmSpr(c,v){v=v|0;const key=c*BLM_VAR+v;let s=BLMS[key];if(s)return s;const col=BLM_COLS[c],mk=()=>{const v=document.createElement('canvas');v.width=BLM_IW*BLM_OS;v.height=BLM_IH*BLM_OS;return v};
 const im=mk(),g=im.getContext('2d');g.setTransform(BLM_OS,0,0,BLM_OS,BLM_IW*BLM_OS/2,BLM_IH*BLM_OS/2);[blmArt,blmArt1,blmArt2,blmArt3,blmArt4,blmArt5,blmArt6,blmArt7,blmArt8][v](g,col[0],col[1]);
 const sh=mk(),h=sh.getContext('2d');h.drawImage(im,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#000';h.fillRect(0,0,sh.width,sh.height);
 return BLMS[key]={im,sh}}
function blmDraw(ldt){if(!BLM.n)return;const VW=W/zoom,VH=H/zoom,x0=camX-160,y0=camY-160,x1=camX+VW+160,y1=camY+VH+160,hw=BLM_IW/2,hh=BLM_IH/2;
 for(const b of BLM.L){if(b.d)continue;const sx=b.x+60,sy=b.y+78,inB=b.x>x0&&b.x<x1&&b.y>y0&&b.y<y1,inS=sx>x0&&sx<x1&&sy>y0&&sy<y1;if(!inB&&!inS)continue;
  const tg=seen(b.x,b.y,true)?1:0;b.va+=(tg-b.va)*Math.min(1,10*ldt);const a=b.va;if(a<.03)continue;const s=blmSpr(b.c,b.v);
  if(!(M.th==8&&xVoid(sx,sy,0))){ctx.save();ctx.translate(sx,sy);ctx.rotate(b.h);ctx.globalAlpha=a*.22;ctx.drawImage(s.sh,-hw,-hh,BLM_IW,BLM_IH);ctx.restore()}   // ombra a terra, lontana: vola alto (nella stazione orbitale non sul vuoto)
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.h);ctx.globalAlpha=a;ctx.drawImage(s.im,-hw,-hh,BLM_IW,BLM_IH);
  if(b.dm>0){ctx.globalAlpha=a*b.dm*3;ctx.fillStyle='#fff';ctx.beginPath();
   if(b.v==2){ctx.rect(-66,-26,130,22);ctx.rect(-66,4,130,22)}
   else if(b.v==3)ctx.roundRect(-66,-25,134,50,6);
   else if(b.v==5)ctx.roundRect(-68,-21,136,42,8);
   else if(b.v==7){ctx.roundRect(31,-14,38,28,5);for(let k=0;k<3;k++)ctx.roundRect(-68+k*33,-12,28,24,4)}
   else if(b.v==8){ctx.roundRect(-66,-13,134,26,6);ctx.roundRect(-42,-28,76,11,4);ctx.roundRect(-42,17,76,11,4)}
   else ctx.ellipse(0,0,b.v==6?60:68,b.v==6?27:b.v==4?25:b.v==1?20:22,0,0,TAU);
   ctx.fill()}   // lampo quando viene colpito
  ctx.restore()}
 ctx.globalAlpha=1}
