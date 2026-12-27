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
   I VIP (missioni 2 e 10) salgono da soli accanto a un mezzo con giocatori a bordo: w.inV = mezzo (-1 a piedi), deciso dall'host e mandato con msPack.
   TORRETTE ALLEATE: ci si entra come passeggeri (q.pas=1, q.vk=VK_TUR) e q.vid è l'id dell'unità torretta (da 1000 in su; i veicoli hanno id piccoli).
   Vita, danni e posizione restano quelli dell'unità: niente dati nuovi in rete. Chi è dentro spara con le armi del Grunt e non viene colpito finché la torretta regge. */
const VHC={list:[],near:null,nt:0,dem:null,dp:0,du:-1};   // dem = torretta demolibile a portata · dp = secondi di pressione · du = torretta su cui si sta premendo
   // near = mezzo libero a portata del giocatore locale · nt = timer del controllo di vicinanza
const _vq=[];
const VEH_GRUNT_T={r:PR_GRUNT/VEH_COL};
for(const T of VEH_T)if(T.bike&&!T.hvb){T.hvb=1;T.vair=T.vair||540;T.tair=T.tair||2.6}   // ogni moto vola (anche con un AGconf.js che non ha ancora hvb)
const vehFly=T=>!!(T&&(T.fly||T.hov||T.hvb));   // (moto: quando vola)   // mezzo che può stare in volo: jet e camioncino (sempre) · dropship (quando è in quota)
const airArc=p=>!!(p.air&&!(p.vid>=0&&VEH_T[p.vk]&&(VEH_T[p.vk].hov||VEH_T[p.vk].hvb)));   // anche la moto volante spara in ogni direzione   // in Air il tiro è limitato all'arco davanti (p.qa); la dropship in quota spara in ogni direzione come a terra
// ===== torrette alleate: l'unità vista come un "mezzo" fermo (stessi campi usati per i veicoli, letti sempre dall'unità) =====
const turVeh=u=>u._tv||(u._tv={tur:1,u,k:VK_TUR,drv:-1,wk:0,h:0,get id(){return u.id},get x(){return u.x},get y(){return u.y},get hp(){return u.hp},get mhp(){return u.mhp},get dead(){return u.dead||u.hp<=0?1:0}});
function vehOf(id){if(id<1000)return VHC.list[id];for(const u of units)if(u.id===id)return u.k===UK_TUR?turVeh(u):undefined}
// il giocatore q può entrare nella torretta u? Cooperativa e versus: quelle della sua squadra · deathmatch: solo le proprie
const turAlly=(q,u)=>u.k===UK_TUR&&!u.dead&&u.hp>0&&!u.nav&&!u.tut&&(G.mode==1?u.owner===q.id:uSide(u)===pSide(q));
const turIn=(u,o)=>{if(u.k!==UK_TUR||!(o>=0&&o<1000))return false;const s=o===NET.id?P:others[o];return !!s&&s.vid===u.id};   // il giocatore o è dentro la torretta u: i suoi colpi non la toccano (ownWing in AGsim.js)
// ===== occupanti: guidatore, passeggeri (giocatori) e VIP. Tutto calcolato al momento: pochi giocatori, al massimo 3 VIP, nessuno stato da sincronizzare =====
const _vp=[],_vv=[],_vv2=[];
const vehAlly=(a,b)=>G.mode!=1&&(!G.vs||pSide(a)===pSide(b));   // versus: solo la propria squadra                                        // cooperativa: tutti alleati · deathmatch: nessuno
const vehDriver=v=>v&&v.drv>=0?(v.drv===NET.id?P:others[v.drv])||null:null;
function vehPeople(v,out){out=out||_vp;out.length=0;if(!v)return out;   // giocatori a bordo (guidatore compreso)
 if(P&&P.vid===v.id)out.push(P);for(const k in others){const q=others[k];if(q&&q.vid===v.id)out.push(q)}return out}
function vehVipList(out){out=out||_vv;out.length=0;if(typeof MS==='undefined'||!MS||G.mode==1)return out;   // VIP che possono salire: missione 2 (MS.al) e 10 (MS.vips)
 {const D=Mi();if(D.vipList)D.vipList(out)}return out}
function vehPasN(v){let n=0;for(const q of vehPeople(v))if(q.pas)n++;for(const w of vehVipList(_vv2))if(w.inV===v.id)n++;return n}   // posti da passeggero occupati
// chi può salire e dove: 'd' guidatore (posto di guida libero: il primo che sale guida) · 'p' passeggero · null nessun posto o non alleati
function vehSeatFor(q,v){if(!v||v.dead)return null;
 if(v.tur)return turAlly(q,v.u)&&vehPasN(v)<VEH_T[VK_TUR].seats?'p':null;
 for(const o of vehPeople(v))if(o!==q&&!vehAlly(q,o))return null;
 if(v.drv<0)return'd';
 return vehPasN(v)<(VEH_T[v.k].seats|0)?'p':null}
// chi prende i colpi per tutto il mezzo: il guidatore, altrimenti il passeggero con l'id più basso (un colpo = un danno al mezzo)
function vehRep(v){const d=vehDriver(v);if(d&&d.vid===v.id&&!d.pas)return d;let b=null;for(const q of vehPeople(v))if(q.pas&&(!b||q.id<b.id))b=q;return b}
const vehGhost=q=>!!(q.pl&&q.vid>=0&&q.pas&&(q.vid>=1000||vehRep(vehOf(q.vid))!==q));   // dentro una torretta: sempre (i colpi li prende l'unità)
   // passeggero che i colpi devono ignorare (li prende il mezzo)
// il tiratore o (giocatore) è a bordo dello stesso mezzo di q: i suoi colpi non colpiscono il proprio mezzo né i compagni a bordo
function vehSame(o,q){if(!(q.vid>=0)||o==null||o<0||o>=1000)return false;const s=o===NET.id?P:others[o];return !!(s&&s.vid===q.vid)}   // "tipo" fittizio per vehTraffic: il Grunt a piedi viene spinto dalle auto del traffico come un mezzo civile (vehTraffic usa r*.8 = PR_GRUNT)

// ===== creazione dal seed (host e client ottengono gli stessi mezzi negli stessi posti) =====
// I mezzi sono coerenti con i siti: civili sugli slab degli edifici e sulle strade delle città; APC e carri solo nei siti militari;
// jet negli aeroporti, nei cantieri spaziali e nelle grandi basi (sulle piazzole, se ci sono); il Colosso, rarissimo, nei siti militari o in un grande cantiere spaziale.
// Rarità e quantità: VEH_T (p, cnt, wt) e VEH_CIV_PER / VEH_CIV_MAX in AGconf.js.
function vehInit(){VHC.list=[];VHC.near=null;VHC.nt=0;VHC.dem=null;VHC.dp=0;if(!M)return;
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
  VHC.list.push({id:VHC.list.length,k,x,y,h,hp:T.hp,mhp:T.hp,drv:-1,dead:0,ci:t?(R()*t.cols.length|0):T.sky?(R()*SKY_COLS.length|0):T.mc?(R()*T.mc.length|0):0,va:0,wk:0});used.push([x,y,T.r]);return true};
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
 if(G.mode==1&&G.duel>=0){let u=50;for(let k=0;k<VEH_T.length;k++){if(VEH_T[k].tur)continue;const r=VEH_T[k].r;u+=r;const p=baseXY(u,420);add(k,p[0],p[1],baseAng(-Math.PI/2));u+=r+16}}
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
  if(R()<pLot)onLot(k)||onRoadSide(k)||anywhere(k);else onRoadSide(k)||onLot(k)||anywhere(k)}
 // ---- moto: in più ai mezzi civili, ai bordi delle strade o sui lotti (VEH_MOTO_N per densità) ----
 {const km=VEH_T.findIndex(T=>T.bike);if(km>=0)for(let i=0,n=ri(VEH_MOTO_N[pi][0],VEH_MOTO_N[pi][1]);i<n;i++){if(R()<.5)onRoadSide(km)||onLot(km)||anywhere(km);else onLot(km)||onRoadSide(km)||anywhere(km)}}
 // ---- auto in sosta dello sfondo: alcune, scelte dal seed, non si dipingono (f.gdv, pCars in AGbake.js) e diventano veicoli guidabili nello stesso posto ----
 if(M.hi)return;for(const f of M.flat)if(f.gdv)f.gdv=0;
 const kP=['berlina','berlina','pickup','furgone','sportiva'].map(n=>VEH_T.findIndex(T=>T.art==='civ'&&T.civ===n&&!T.mis)),pkL=M.flat.filter(f=>f.k==='car').map(f=>[R(),f]).sort((a,b)=>a[0]-b[0]);let nP=0;
 for(const[,f]of pkL){if(nP>=VEH_PARK_N[pi])break;const k=kP[R()*kP.length|0],r=VEH_T[k].r;
  if(inWater(f.x,f.y,r)||!clearAt(f.x,f.y,r)||used.some(u=>Math.hypot(u[0]-f.x,u[1]-f.y)<u[2]+r+260))continue;f.gdv=1;add(k,f.x,f.y,f.a);nP++}}   // 260: sparse per la mappa

// ===== salire e scendere (stesso codice su host e client; chi decide è l'host) =====
// pas: 1 = sale come passeggero (lo decide chi ha l'autorità con vehSeatFor e lo manda nel campo 'p' di 'vb')
function vehEnter(q,v,pas){if(!q||!v||v.dead||q.vid===v.id)return;
 if(q.vid>=0)vehLeave(q,q.x,q.y,q.pas?q.mh:VEH_T[q.vk].fly?q.h:q.mh);
 const T=VEH_T[v.k];
 if(pas){q.vid=v.id;q.vk=v.k;q.pas=1;q.x=v.x;q.y=v.y;if(q!==P){q.tx=v.x;q.ty=v.y}
  q.vx=q.vy=0;q.sp=0;q.dt=0;q.mh=q.h=v.h;const d=vehDriver(v),fly=!!(vehFly(T)&&d&&d.air);q.air=fly;q.z=fly?1:0;
  if(q===P){sfx(SFX_LIST.toGrunt,.7);say(T.tur?'Dentro la torretta · spari con le armi del Grunt · '+kbLabel(KEYBIND.veh)+' esci'+(v.u.plTurret?' · tieni '+kbLabel(KEYBIND.dem)+' per demolirla':''):T.n+' · passeggero · spari con le armi del Grunt · '+kbLabel(KEYBIND.veh)+' scendi')}
  else sfxAt(SFX_LIST.toGrunt,.6,v.x,v.y,80);
  return}
 q.pas=0;v.drv=q.id;q.vid=v.id;q.vk=v.k;
 q.x=v.x;q.y=v.y;if(q!==P){q.tx=v.x;q.ty=v.y}
 q.vx=q.vy=0;q.sp=0;q.dt=0;q.mh=q.h=v.h;q.air=!!T.fly;q.z=T.fly?1:0;
 if(q===P){if(T.w.length){if(!P._eq){P._eq=P.eq;P._w=P.w}P.eq=T.w.slice();P.w=P.eq[0]}   // mezzo armato: le sue armi · disarmato: restano quelle del Grunt
 
  sfx(SFX_LIST.toGrunt,.7);say(T.n+(T.hov?' · WASD muovi · '+kbLabel(KEYBIND.mode)+' vola / atterra':' · W gas · A/D ruota · S freno'+(T.hvb?' · '+kbLabel(KEYBIND.mode)+' vola / atterra':''))+(T.w.length>1?' · 1-'+T.w.length+' armi':T.w.length?'':' · armi del Grunt')+(T.mel?' · '+kbLabel(KEYBIND.melee)+' pala':T.bike?' · '+kbLabel(KEYBIND.melee)+' lama':'')+' · '+kbLabel(KEYBIND.veh)+' scendi')}
 else sfxAt(SFX_LIST.toGrunt,.6,v.x,v.y,80)}
// eject = il mezzo è esploso: resta dove si trova
// passeggero: il mezzo non si tocca; se il mezzo vola (jet in volo) e non è esploso, il passeggero si lancia fuori in modalità Air
function vehLeave(q,x,y,h,eject){const v=vehOf(q.vid),T=v?VEH_T[v.k]:q.vid>=1000?VEH_T[VK_TUR]:null,pas=!!q.pas,jump=pas&&!eject&&q.air;
 if(v&&!pas&&v.drv===q.id){v.drv=-1;if(!eject){v.x=x;v.y=y;v.h=h}}
 q.vid=-1;q.vk=-1;q.pas=0;q.vrep=0;q.sp=0;q.vx=q.vy=0;q.mh=h||0;
 if(jump){q.air=true;q.z=1;q.h=h||0;q.sp=120;q.x=x;q.y=y;if(q!==P){q.tx=x;q.ty=y}}
 else{q.air=false;q.z=0;
  if(T){const px=-Math.sin(h),py=Math.cos(h),fx=Math.cos(h),fy=Math.sin(h),d=T.r+18*US;let ex=x,ey=y;   // si scende di fianco al mezzo (destra, sinistra, dietro, davanti, poi in diagonale)
   for(const[a,b]of[[px*d,py*d],[-px*d,-py*d],[-fx*d,-fy*d],[fx*d,fy*d],[(px-fx)*d*.75,(py-fy)*d*.75],[(-px-fx)*d*.75,(-py-fy)*d*.75],[(px+fx)*d*.75,(py+fy)*d*.75],[(fx-px)*d*.75,(fy-py)*d*.75]]){if(clearAt(x+a,y+b,PR_PUSH_U+2)){ex=x+a;ey=y+b;break}}
   q.x=ex;q.y=ey;if(q!==P){q.tx=ex;q.ty=ey}}}
 if(q===P){if(P._eq){P.eq=P._eq;P.w=P._w;P._eq=null}sfx(SFX_LIST.toAir,.5)}}
// tasto E (o pulsante SALI / ESCI): il client chiede, l'host decide e rimanda a tutti
function vehUse(){if(G.over||G.ext||G.menu||!G.started||P.hp<=0||misNoCtl())return;   // misNoCtl: la missione ha tolto i comandi (Evasione, all'inizio)
 if(P.mnt){natDismount(P);sfx(SFX_LIST.toAir,.5);return}   // a cavallo: E fa scendere (l'animale scappa via, AGnature.js)
 if(P.vid>=0){const T=VEH_T[P.vk],vid=P.vid,v=vehOf(vid);let x=P.x,y=P.y,h;
  if(P.pas){h=v?v.h:P.mh;if(v){x=v.x;y=v.y}}   // passeggero: scende accanto al mezzo (dal jet in volo si lancia in Air)
  else{h=T.fly||(T.hvb&&P.air)?P.h:P.mh;if(vehFly(T)&&inWater(P.x,P.y,10)){say(T.n+' non può atterrare in acqua');return}}
  if(!NET.on||NET.host){vehLeave(P,x,y,h);if(NET.on)bcast({t:'vl',id:P.id,vid,x:Math.round(x),y:Math.round(y),h:Math.round(h*100)/100})}
  else send(NET.hostConn,{t:'vl',x,y,h});
  return}
 const v=VHC.near;if(!v){if(NAT.near)natMount(P,NAT.near);return}   // nessun mezzo vicino: animale selvatico a portata (AGnature.js)
 if(!NET.on||NET.host){const s=vehSeatFor(P,v);if(!s)return;vehEnter(P,v,s==='p');if(NET.on)bcast({t:'vb',id:P.id,vid:v.id,p:s==='p'?1:0})}
 else send(NET.hostConn,{t:'vb',vid:v.id})}

// ===== guida del giocatore locale (chiamata da playerUpdate al posto del Grunt / Air) =====
// TUTTI i mezzi si guidano come il jet: W accelera · A/D ruotano · S frena (a terra, da fermi, S tenuto fa una retromarcia lenta per uscire dagli angoli)
// Shift = turbo (consuma la barra dello scatto; il Colosso non ce l'ha). Le ruote sterzano bene solo in movimento, cingoli e gambe ruotano sul posto.
function vehMove(p,dt,fw,bk,tr,ix,iy,il,KK){const T=VEH_T[p.vk],cap=DASH_CD*p.dcm;
 const boost=!!KK.dash&&p.dc<cap&&!T.walk&&(T.hov?il>0:fw>0);
 if(boost)p.dc=Math.min(cap,p.dc+(DASH_CD+p.dcr-1)*dt);   // consumo netto fisso (come il boost in Air): con Ubercore il turbo dura di più
 if(T.hov){   // dropship (a raso terra e in quota): si guida come il Grunt, WASD = direzione, a T.v (200% del Grunt); niente rallentamenti del terreno
  const s=(p.air&&T.va?T.va:T.v)*(boost?1.55:1),k=Math.min(1,T.acc*dt);   // in quota: T.va
  p.vx+=(ix*s-p.vx)*k;p.vy+=(iy*s-p.vy)*k;p.sp=Math.hypot(p.vx,p.vy);
  if(p.aim!=null)p.mh=p.aim;p.h=p.mh;return}   // come il Grunt: guarda sempre il punto di mira (anche da ferma)
 if(T.fly||(T.hvb&&p.air)){const V=T.hvb?T.vair:T.v,TU=T.hvb?T.tair:T.turn;   // jet, camioncino volante, moto in volo
  p.h+=tr*TU*p.agi*(boost?1.5:1)*dt;
  p.sp+=((fw?V*p.agi*(boost?1.55:1):0)-p.sp)*Math.min(1,(fw?T.acc:bk?T.brk:.35)*dt);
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
 push(p,T.pr,T.walk||T.hov?1:0,T.crush?1:0);   // solo il Colosso guada (e la dropship a raso terra sorvola l'acqua); le ruote e i cingoli si fermano sulla riva (i ponti si passano) · crush: gli alberi non fermano il mezzo, li abbatte vehCrush
 vehSolid(p,T.r*VEH_COL);
 const c=Math.hypot(p.x-x0,p.y-y0),mv=Math.abs(p.sp)*dt+1;
 if(c>.3)p.sp*=Math.max(.2,1-c/mv)}
// veicoli (parcheggiati o guidati da altri) e, per chi è a bordo, unità pesanti: si spinge fuori p. Restituisce 1 se ha urtato qualcosa
function vehSolid(p,r){let hit=0;
 for(const v of VHC.list){if(v.dead||v.id===p.vid)continue;
  if(v.drv>=0){const q=v.drv===NET.id?P:others[v.drv];if(!q||q.air)continue}   // il jet in volo non ingombra
  const rr=r+VEH_T[v.k].r*VEH_COL,dx=p.x-v.x,dy=p.y-v.y;if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
  const d=Math.hypot(dx,dy);if(d>=rr)continue;const k=d>.1?(rr-d)/d:0;p.x+=dx*k;p.y+=dy*k;hit=1}
 if(p.vid>=0)for(const u of units){if(u.dead||u.z||!VEH_HEAVY.has(u.k))continue;   // torrette, carri e APC nemici: non si spostano e fermano il mezzo
  const rr=r+UT[u.k].r*.85,dx=p.x-u.x,dy=p.y-u.y;if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
  const d=Math.hypot(dx,dy);if(d>=rr||d<.1)continue;const k=(rr-d)/d;p.x+=dx*k;p.y+=dy*k;hit=1}
 return hit}
// carro armato e Colosso abbattono gli alberi che urtano (l'host decide; il client li abbatte subito in locale e lo comunica)
function vehCrush(p,T){const A=authority();
 for(const o of qobs(p.x,p.y,T.r+60,_vq)){if(o.t!=='t'||o.dead||Math.hypot(o.x-p.x,o.y-p.y)>T.r*.8+o.r*.25)continue;   // abbatte solo ciò che gli passa sotto (poco meno della sua larghezza), non tutta la chioma che lo sfiora
  if(A)damageObs(o,o.hp+1,null);else{send(NET.hostConn,{t:'vt',id:o.id});applyObs(o.id,0)}}}
// suono di movimento del giocatore: Grunt (passi), Colosso, jet, carro armato, ogni altro mezzo
const gruntWet=p=>(nearWater(p.x,p.y)&&!onBridge(p.x,p.y)&&inWater(p.x,p.y,0))||(typeof slabWet==='function'&&slabWet(p.x,p.y));   // Grunt nell'acqua (anche canali, vasche e fontane dei piazzali): stessa regola degli spruzzi (gruntSplash)
const moveSfx=p=>{if(!(p.vid>=0))return p.air?SFX_LIST.mvJet:gruntWet(p)?SFX_LIST.water:SFX_LIST.move;   // Grunt a piedi: passi (nell'acqua: sciabordio) · in Air: motore del jet
 const T=VEH_T[p.vk];return T.walk?SFX_LIST.mvWalker:vehFly(T)&&(!T.hvb||p.air)?SFX_LIST.mvJet:T.track?SFX_LIST.mvTank:SFX_LIST.mvVeh};
const moveMul=p=>p.vid>=0&&VEH_T[p.vk].walk?VEH_WALK_VOL:1;   // volume in più del loop di movimento: solo il Colosso
// Colosso: un passo ogni volta che un piede tocca terra nel disegno (artWalker: gambe = sin(wk/22), piede a terra ai picchi → ogni π·22 px percorsi)
function vehStepSnd(p){const v=vehOf(p.vid);if(!v)return;
 const n=Math.floor((v.wk||0)/(Math.PI*WALKER_K*vehDrawScale(VEH_T[v.k]))-.5);   // stesso ritmo e stessa scala delle gambe disegnate (WALKER_K, vehDrawScale in AGart.js)   // indice del passo in corso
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
function vehTraffic(o,T){if(!CIV.n)return 0;civGrid();const rm=T.r*VEH_COL+CIV_RV,
 x0=clamp((o.x-rm)/CVG|0,0,CVGW-1),x1=clamp((o.x+rm)/CVG|0,0,CVGW-1),y0=clamp((o.y-rm)/CVG|0,0,CVGH-1),y1=clamp((o.y+rm)/CVG|0,0,CVGH-1);let hit=0;
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let i=CIV.gh[cy*CVGW+cx];i>=0;i=CIV.gn[i]){if(CIV.d[i]||!CIV.k[i])continue;
  const rr=T.r*VEH_COL+CIV_VR[CIV.c[i]],dx=o.x-CIV.X[i],dy=o.y-CIV.Y[i];if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
  const d=Math.hypot(dx,dy);if(d>=rr)continue;
  // spinta soprattutto di lato rispetto alla marcia dell'auto (esce dalla corsia invece di essere trascinato lungo la strada)
  const hx=Math.cos(CIV.H[i]),hy=Math.sin(CIV.H[i]),sd=hx*dy-hy*dx>=0?1:-1,lx=-hy*sd,ly=hx*sd,
   ux=d>.1?dx/d:lx,uy=d>.1?dy/d:ly,px=ux*.35+lx,py=uy*.35+ly,pl=Math.hypot(px,py)||1,k=(rr-d)*1.4+2*US;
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
// ingombro VERO dei mezzi civili per gli investimenti: [lunghezza, larghezza] del disegno con le ruote (unità del disegno di CIV_DRAW, prua verso +x)
const VEH_FOOT={berlina:[38,24],sportiva:[40,22],pickup:[44,26],furgone:[46,26],autobus:[70,28],camion:[62,28]};
// metà lunghezza e metà larghezza nel mondo (in scala col disegno), o null per i mezzi che restano col cerchio di prima (militari)
function vehFoot(T){const s=vehDrawScale(T);
 if(T.art==='transpallet'||(T.mis==='trk'&&M&&M.hi))return[TPAL_IW*US*.45,TPAL_IH*US*.45];   // transpallet: disegnato solo ×US
 if(T.art==='civ'){const f=VEH_FOOT[T.civ];if(f)return[f[0]*CIV_SV*s/2,f[1]*CIV_SV*s/2]}
 if(T.art==='excav')return[28*s,22*s];   // cingoli dell'escavatore (la pala colpisce con la mischia)
 return null}
// vittima di raggio e a contatto con il rettangolo (a,b metà lunghezza/larghezza, h direzione del mezzo)? · [spinta x, spinta y] per farla uscire dal rettangolo, o null
function vehBoxHit(q,h,a,b,x,y,e){const c=Math.cos(h),s=Math.sin(h),dx=x-q.x,dy=y-q.y,lx=dx*c+dy*s,ly=-dx*s+dy*c,
  ex=Math.max(Math.abs(lx)-a,0),ey=Math.max(Math.abs(ly)-b,0);if(ex*ex+ey*ey>=e*e)return null;
 const px=a+e-Math.abs(lx),py=b+e-Math.abs(ly);let ux=0,uy=0;if(px<py)ux=(lx<0?-1:1)*px;else uy=(ly<0?-1:1)*py;   // esce dal lato più vicino
 return[ux*c-uy*s,ux*s+uy*c]}
function vehRam(q,v,T){const sp=Math.hypot(q.vx||0,q.vy||0);if(sp<VEH_RAM_V)return;
 const nx=q.vx/sp,ny=q.vy/sp,R0=T.r,FB=vehFoot(T),h=v.h||0;   // FB: mezzi civili, si colpisce solo chi tocca davvero la carrozzeria
 const VK_E=.6;   // delle unità e dei Grunt conta il corpo (60% del raggio di urto), non l'alone attorno
 // spinta: fuori dal mezzo, di lato e in avanti rispetto alla corsa
 const shove=(e,rr,d,dx,dy)=>{const ux=d>.1?dx/d:-ny,uy=d>.1?dy/d:nx,ox=ux*(rr-d)+(ux*.6+nx*.4)*VEH_RAM_PUSH,oy=uy*(rr-d)+(uy*.6+ny*.4)*VEH_RAM_PUSH;return[ox,oy]};
 for(const u of units){if(u.dead||u.z||!VEH_HUM.has(u.k))continue;
  let ox,oy;
  if(FB){const pn=vehBoxHit(q,h,FB[0],FB[1],u.x,u.y,UT[u.k].r*VK_E);if(!pn)continue;const pl=Math.hypot(pn[0],pn[1])||1;ox=pn[0]+(pn[0]/pl*.6+nx*.4)*VEH_RAM_PUSH;oy=pn[1]+(pn[1]/pl*.6+ny*.4)*VEH_RAM_PUSH}
  else{const rr=R0+UT[u.k].r,dx=u.x-q.x,dy=u.y-q.y;if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
   const d=Math.hypot(dx,dy);if(d>=rr)continue;[ox,oy]=shove(u,rr,d,dx,dy)}
  u.x+=ox;u.y+=oy;push(u,UT[u.k].pr||18);   // non finisce dentro un edificio o in acqua
  if(u._rk>G.t)continue;u._rk=G.t+VEH_RAM_CD;
  fxSpawn(u.x,u.y,'#c01818',8,true,30*US);sfxAt(SFX_LIST.melee,.8,u.x,u.y,80);
  if(G.vs?uSide(u)!==pSide(q):!u.sec)vehRamHit(u,q.id)}   // versus: solo le unità dell'altra squadra   // gli alleati (wingman, guardie, torrette) vengono solo spostati
 // civili sotto le ruote (stessa griglia dei colpi: poche celle)
 if(CIV.n){civGrid();const rm=(FB?Math.hypot(FB[0],FB[1]):R0)+CIV_RV,x0=clamp((q.x-rm)/CVG|0,0,CVGW-1),x1=clamp((q.x+rm)/CVG|0,0,CVGW-1),y0=clamp((q.y-rm)/CVG|0,0,CVGH-1),y1=clamp((q.y+rm)/CVG|0,0,CVGH-1);
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let i=CIV.gh[cy*CVGW+cx];i>=0;i=CIV.gn[i]){if(CIV.d[i])continue;
   if(CIV.k[i]&&T.civ)continue;   // auto del traffico: le schiacciano solo carro, APC e Colosso; ai mezzi civili danno una spinta (vehTraffic)
   if(FB){if(vehBoxHit(q,h,FB[0],FB[1],CIV.X[i],CIV.Y[i],CIV.k[i]?CIV_VR[CIV.c[i]]*.5:3*CIV_SP*US))civKill(i,q.id);continue}   // mezzi civili: l'omino muore solo se tocca la carrozzeria (raggio = il suo corpo, in scala col disegno)
   const r=R0*(T.heavy?.6:.85)+(CIV.k[i]?CIV_VR[CIV.c[i]]:CIV_RP*US)*(T.heavy?.5:1);if(Math.hypot(CIV.X[i]-q.x,CIV.Y[i]-q.y)<r)civKill(i,q.id)}}   // mezzi pesanti: solo chi finisce davvero sotto il mezzo · CIV_RP in scala col disegno (×US)
 // deathmatch: anche i Grunt degli altri giocatori (a piedi) si investono
 if(G.mode==1||G.vs)for(const t of plist()){if(t===q||t.z||t.vid>=0||G.vs&&pSide(t)===pSide(q))continue;
  let ox,oy;
  if(FB){const pn=vehBoxHit(q,h,FB[0],FB[1],t.x,t.y,PR_GRUNT*VK_E);if(!pn)continue;const pl=Math.hypot(pn[0],pn[1])||1;ox=pn[0]+(pn[0]/pl*.6+nx*.4)*VEH_RAM_PUSH;oy=pn[1]+(pn[1]/pl*.6+ny*.4)*VEH_RAM_PUSH}
  else{const rr=R0+PR_GRUNT,dx=t.x-q.x,dy=t.y-q.y;if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
   const d=Math.hypot(dx,dy);if(d>=rr)continue;[ox,oy]=shove(t,rr,d,dx,dy)}
  if(t===P){P.x+=ox;P.y+=oy;push(P,PR_PUSH_U,1)}else{t.x+=ox;t.y+=oy;t.tx+=ox;t.ty+=oy;send(NET.conns[t.id],{t:'kb',x:Math.round(ox),y:Math.round(oy)})}
  if(t._rk>G.t)continue;t._rk=G.t+VEH_RAM_CD;hurtFx(t.x,t.y);sfxAt(SFX_LIST.melee,.8,t.x,t.y,80);vehRamHit(t,q.id)}}

// ===== danni al mezzo (da damage() in AGsim.js: chi è a bordo non viene colpito direttamente) =====
function vehHit(e,d,o){const v=vehOf(e.vid);if(!v||v.dead||v.tur){e.vid=-1;e.vk=-1;return damage(e,d,o)}
 const T=VEH_T[v.k];d=Math.max(atkMin(o),d-T.ar);v.hp-=d;e.lh=o;   // minimo 1, o 2 con Proiettili perforanti
 if(v.hp<=0&&authority()){vehDestroy(v,o);if(NET.on)bcast({t:'vx',vid:v.id})}
 return d}
function vehDestroy(v,o){if(!v||v.dead)return;const T=VEH_T[v.k],A=authority(),out=vehPeople(v,[]);   // copia: vehLeave cambia chi è a bordo
 for(const q of out)vehLeave(q,v.x,v.y,v.h,1);   // guidatore e passeggeri sbalzati fuori
 for(const w of vehVipList())if(w.inV===v.id){if(w.hp>0)vehVipOut(w,v);else w.inV=-1;if(A&&w.hp>0)damage(w,VEH_EJECT_DMG,o)}   // anche i VIP, feriti
 v.dead=1;v.hp=0;v.drv=-1;
 fxBoom(v.x,v.y,'struct',Math.min(90,T.r*2));fxSpawn(v.x,v.y,'#ffd23f',14,true,45*US*VK);sfxAt(SFX_LIST.boom,1,v.x,v.y,0);
 makeBlood(v.x,v.y,T.r/US/12,true,2,v.h);   /* T.r è già in scala: la macchia la scala il disegno · carcassa lunga quanto il mezzo */if(!inWater(v.x,v.y,0))craterAdd(v.x,v.y,T.r*1.6);   // macchia d'olio e cratere
 if(A)for(const q of out)damage(q,VEH_EJECT_DMG,o)}   // chi era a bordo viene sbalzato fuori ferito

// ===== riparazione all'armeria: R a bordo vicino a un'armeria → +VEH_REPAIR vita/s finché il mezzo resta vicino (la vita la decide l'host) =====
const armNearAt=(x,y,r)=>{for(const o of ARM.list){if(o.dead)continue;const l=toLocal(o,x,y);if(bsd(o,l[0],l[1])<ARM_R+r)return o}return null};
function vehRepair(){if(!(P.vid>=0)||P.pas||P.hp<=0||G.over||!VHC.arm)return;const v=vehOf(P.vid);if(!v||v.dead)return;   // ripara solo chi guida
 if(v.hp>=v.mhp){say('Il veicolo è già integro');return}
 P.vrep=1;say('Riparazione in corso: resta vicino all\u2019armeria');
 if(NET.on&&!NET.host)send(NET.hostConn,{t:'vr'})}
function vehRepairTick(dt){const A=authority();
 for(const q of plist()){if(!q.vrep)continue;const v=vehOf(q.vid);
  if(!v||v.dead||q.pas||!armNearAt(q.x,q.y,VEH_T[v.k].r)){q.vrep=0;if(q===P&&v&&!v.dead)say('Riparazione interrotta');continue}   // lontano dall'armeria: si ferma
  if(A)v.hp=Math.min(v.mhp,v.hp+VEH_REPAIR*dt);
  if(v.hp>=v.mhp){q.vrep=0;if(q===P)say('Veicolo riparato')}}}   // sul client la vita arriva dallo snapshot
Handlers.vr=(m,c)=>{if(!NET.host)return;const q=others[c.pid];if(q&&q.vid>=0&&!q.pas)q.vrep=1};   // il client chiede la riparazione; distanza e vita le controlla vehRepairTick

// ===== ogni fotogramma (tutti): i mezzi seguono i piloti; l'host calcola gli investimenti; mezzo libero più vicino =====
function vehTick(dt){const L=VHC.list,A=authority();
 for(const v of L){if(v.dead||v.drv<0)continue;
  const q=v.drv===NET.id?P:others[v.drv];
  if(!q||q.vid!==v.id||q.pas){v.drv=-1;continue}   // pilota uscito dalla partita: il mezzo resta dov'è
  const T=VEH_T[v.k],ox=v.x,oy=v.y;v.x=q.x;v.y=q.y;v.h=T.fly||(T.hvb&&q.air)?q.h:q.mh;v.wk+=Math.hypot(v.x-ox,v.y-oy);
  if(q.hp<=0||G.ext){vehLeave(q,q.x,q.y,v.h);continue}   // pilota a terra / estrazione: scende
  if(A&&!q.air)vehRam(q,v,T)}
 vehPasTick();                 // passeggeri: seguono il mezzo (dopo che il guidatore l'ha spostato)
 if(A){vehTrafficParked(dt);vehVipTick(dt)}
 vehRepairTick(dt);
 turDemTick(dt);
 VHC.nt-=dt;if(VHC.nt>0)return;VHC.nt=.15;   // vicinanza: 7 volte al secondo bastano
 const ar=P.vid>=0&&!P.pas&&P.hp>0&&!G.over?armNearAt(P.x,P.y,VEH_T[P.vk].r):null;   // armeria a portata del mezzo guidato
 if(ar&&!VHC.arm&&!P.vrep){const v=vehOf(P.vid);if(v&&v.hp<v.mhp)say('Premi '+kbLabel(KEYBIND.reload)+' per riparare il veicolo')}
 VHC.arm=ar;
 let best=null,bd=VEH_USE_R,bs=null;   // mezzo libero o con un posto da passeggero (solo alleati) più vicino
 if(P.hp>0&&!(P.vid>=0)&&!P.air&&!P.mnt&&!G.over&&!G.ext)for(const v of L){if(v.dead)continue;const d=Math.hypot(v.x-P.x,v.y-P.y)-VEH_T[v.k].r;if(d>=bd)continue;
  const s=vehSeatFor(P,v);if(s){bd=d;best=v;bs=s}}
 VHC.dem=turDemFind();
 if(P.hp>0&&!(P.vid>=0)&&!P.air&&!P.mnt&&!G.over&&!G.ext)for(const u of units){if(u.k!==UK_TUR||!turAlly(P,u))continue;const d=Math.hypot(u.x-P.x,u.y-P.y)-VEH_T[VK_TUR].r;   // torrette alleate con un posto libero
  if(d<bd&&vehSeatFor(P,turVeh(u))){bd=d;best=turVeh(u);bs='p'}}
 VHC.near=best;VHC.ns=bs}
// passeggeri (giocatori): posizione, velocità e quota del mezzo; scendono se il mezzo non c'è più, se muoiono o all'estrazione
function vehPasTick(){
 for(const q of[P,...Object.values(others)]){if(!q||!(q.vid>=0)||!q.pas)continue;const v=vehOf(q.vid);
  if(!v&&q.vid>=1000){vehLeave(q,q.x,q.y,0,1);continue}   // la torretta non c'è più: si resta fuori, accanto
  if(!v||v.dead){if(!v||!v.tur){q.vid=-1;q.vk=-1;q.pas=0;q.air=false;q.z=0}continue}   // torretta appena distrutta: ci pensa turEject
  if(q.hp<=0||G.ext){vehLeave(q,v.x,v.y,v.h,G.ext?1:0);continue}
  const d=vehDriver(v),fly=!!(vehFly(VEH_T[v.k])&&d&&d.air);
  q.x=v.x;q.y=v.y;if(q!==P){q.tx=v.x;q.ty=v.y}q.h=q.mh=v.h;q.vx=d?d.vx||0:0;q.vy=d?d.vy||0:0;q.air=fly;q.z=fly?1:0}}
// ===== VIP a bordo (solo host): salgono se restano accanto a un mezzo fermo con giocatori a bordo e un posto libero; scendono se a bordo non resta nessun giocatore =====
const vipActive=w=>w.hp>0&&!w.dead&&!!(Mi().vipActive&&Mi().vipActive(w));   // la missione dice quando il VIP può salire (recuperato, non ancora in salvo)
function vehVipOut(w,v){const T=VEH_T[v.k],h=v.h,px=-Math.sin(h),py=Math.cos(h),d=T.r+(w.rr||16)+6;let x=v.x,y=v.y;
 for(const[a,b]of[[-px*d,-py*d],[px*d,py*d],[-Math.cos(h)*d,-Math.sin(h)*d],[Math.cos(h)*d,Math.sin(h)*d]])if(!inWater(v.x+a,v.y+b,(w.rr||16)+4)&&clearAt(v.x+a,v.y+b,(w.rr||16)+2)){x=v.x+a;y=v.y+b;break}
 w.inV=-1;w.vbT=0;w.x=x;w.y=y;w.tx=x;w.ty=y;w.vx=w.vy=0;w.path=null;w.pi=0;w.pt=0;w.stk=0;w.sk=0;w.lx=x;w.ly=y;w.gh=0;w.tc=1;
 sfxAt(SFX_LIST.toGrunt,.6,x,y,60)}
const _vc=[];
function vehVipCand(){_vc.length=0;for(const v of VHC.list)_vc.push(v);for(const q of plist())if(q.vid>=1000){const v=vehOf(q.vid);if(v&&!_vc.includes(v))_vc.push(v)}return _vc}   // mezzi e torrette occupate
function vehVipTick(dt){const L=vehVipList();if(!L.length)return;
 for(const w of L){if(w.inV==null)w.inV=-1;
  if(w.inV>=0){const v=vehOf(w.inV);
   if(v&&v.tur&&v.dead)continue;   // torretta appena distrutta: ci pensa turEject
   if(!v||v.dead||!vipActive(w)||!vehPeople(v).length){if(v&&!v.dead&&w.hp>0&&!w.dead)vehVipOut(w,v);else w.inV=-1;continue}   // nessun giocatore a bordo (o VIP in salvo): scende
   w.x=v.x;w.y=v.y;w.h=v.h;w.vx=w.vy=0;continue}
  if(!vipActive(w)){w.vbT=0;continue}
  let best=null;
  for(const v of vehVipCand()){if(v.dead||VEH_T[v.k].bike||!vehPeople(v).length||vehPasN(v)>=(VEH_T[v.k].seats|0))continue;   // i VIP non salgono in moto
   const d=vehDriver(v);if(d&&(d.air||Math.hypot(d.vx||0,d.vy||0)>VEH_VIP_V))continue;   // mezzo in volo o in corsa: il VIP aspetta
   if(Math.hypot(w.x-v.x,w.y-v.y)-VEH_T[v.k].r<VEH_VIP_R){best=v;break}}
  if(!best){w.vbT=0;continue}
  w.vbT=(w.vbT||0)+dt;
  if(w.vbT>=VEH_VIP_T){w.vbT=0;w.inV=best.id;fxSpawn(w.x,w.y,'#5ee0c0',10,true,35);sfxAt(SFX_LIST.toGrunt,.6,w.x,w.y,60);announce((w.n?'VIP '+w.n:'VIP')+' a bordo: '+VEH_T[best.k].n)}}}

// ===== torrette: distruzione e demolizione =====
// torretta distrutta dai nemici (onUnitDead in AGsim.js, solo host): chi era dentro finisce fuori ferito, come da un veicolo · i client lo ricevono con lo snapshot
function turEject(u){if(u.k!==UK_TUR)return;const v=turVeh(u),out=vehPeople(v,[]);
 for(const q of out)vehLeave(q,u.x,u.y,0,1);
 for(const w of vehVipList())if(w.inV===u.id){if(w.hp>0){vehVipOut(w,v);damage(w,VEH_EJECT_DMG,u.kb)}else w.inV=-1}
 for(const q of out)damage(q,VEH_EJECT_DMG,u.kb)}
const turDemOk=(q,u)=>!!u.plTurret&&turAlly(q,u);   // si demoliscono solo le torrette piazzate dai giocatori (quelle delle missioni no)
function turDemFind(){if(P.hp<=0||G.over||G.ext)return null;
 if(P.vid>=0){const v=P.vid>=1000?vehOf(P.vid):null;return v&&!v.dead&&turDemOk(P,v.u)?v:null}
 if(P.air||P.mnt)return null;let b=null,bd=VEH_USE_R;
 for(const u of units){if(u.k!==UK_TUR||!turDemOk(P,u))continue;const d=Math.hypot(u.x-P.x,u.y-P.y)-VEH_T[VK_TUR].r;if(d<bd){bd=d;b=turVeh(u)}}return b}
// tasto tenuto premuto (o pulsante DEM): dopo TUR_DEM_T secondi di fila la torretta sparisce · lasciare il tasto o allontanarsi azzera
function turDemTick(dt){const v=VHC.dem;if(!v||v.dead||!KB.dem||P.hp<=0||G.over||G.ext||G.menu||misNoCtl()){VHC.dp=0;VHC.du=-1;return}
 if(VHC.du!==v.id){VHC.du=v.id;VHC.dp=0}
 VHC.dp+=dt;if(VHC.dp<TUR_DEM_T)return;VHC.dp=0;VHC.du=-1;VHC.dem=null;KB.dem=0;
 if(authority()){const id=v.id;turDemolish(v.u);if(NET.on)bcast({t:'td',uid:id})}else send(NET.hostConn,{t:'td',uid:v.id});say('Torretta demolita')}
function turDemolish(u){const v=turVeh(u);   // senza danni: chi è dentro (giocatori e VIP) esce accanto
 for(const q of vehPeople(v,[]))vehLeave(q,u.x,u.y,0,1);
 if(authority())for(const w of vehVipList())if(w.inV===u.id)vehVipOut(w,v);
 u.dead=1;units=units.filter(z=>z!==u);if(VHC.near===v)VHC.near=null;if(VHC.dem===v)VHC.dem=null;
 fxBoom(u.x,u.y,'unit',30*US);fxSpawn(u.x,u.y,'#ffd23f',14,true,30*US);sfxAt(SFX_LIST.boom,.6,u.x,u.y,60)}
Handlers.td=(m,c)=>{const u=units.find(z=>z.id===m.uid&&z.k===UK_TUR);if(!u)return;
 if(NET.host){const q=others[c.pid];if(!q||q.hp<=0||!turDemOk(q,u)||(q.vid!==u.id&&(q.vid>=0||Math.hypot(q.tx-u.x,q.ty-u.y)>VEH_T[VK_TUR].r+VEH_USE_R+80)))return;bcast({t:'td',uid:u.id})}
 turDemolish(u)};
// disegno: un punto del colore di ogni occupante, dalla parte in cui mira (lampeggia quando spara) · nomi dei compagni · anello della demolizione
function turOccDraw(){let any=VHC.dp>0;if(P.vid>=1000&&P.hp>0)any=true;else for(const k in others)if(others[k].vid>=1000){any=true;break}if(!any)return;
 const R=VEH_T[VK_TUR].r+5*US;ctx.save();
 for(const u of units){if(u.k!==UK_TUR||u.dead||u.va<.3)continue;const v=turVeh(u),L=vehPeople(v);if(!L.length)continue;let nm='';
  for(const q of L){const x=u.x+Math.cos(q.fa)*R,y=u.y+Math.sin(q.fa)*R;ctx.fillStyle=q.fl>0?'#fff':COLS[q.ci||0][0];ctx.strokeStyle='#000';ctx.lineWidth=1.5*US;ctx.beginPath();ctx.arc(x,y,4.5*US,0,TAU);ctx.fill();ctx.stroke();if(q!==P)nm+=(nm?', ':'')+q.name}
  for(const w of vehVipList())if(w.inV===u.id){ctx.fillStyle='#5ee0c0';ctx.beginPath();ctx.arc(u.x,u.y,3.5*US,0,TAU);ctx.fill()}
  if(nm){ctx.font='bold 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(nm,u.x,u.y+R+6);ctx.fillStyle=G.vs&&pFoe(L[0])?'#ff4a4a':'#fff';ctx.fillText(nm,u.x,u.y+R+6)}}
 if(VHC.dp>0&&VHC.dem){const v=VHC.dem,r=R+7*US;ctx.lineWidth=5*US;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.beginPath();ctx.arc(v.x,v.y,r,0,TAU);ctx.stroke();
  ctx.strokeStyle='#ff5a4a';ctx.beginPath();ctx.arc(v.x,v.y,r,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,VHC.dp/TUR_DEM_T));ctx.stroke()}
 ctx.restore()}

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
  else{const v=vehOf(vid);if(v&&!v.dead){lv();vehEnter(q,v,pas)}}}
 if(vid>=0&&vid<1000&&VHC.list[vid])VHC.list[vid].hp=+hp||0}   // torretta: la vita arriva con l'unità
// salire: il client chiede, l'host controlla (mezzo libero e vicino) e lo rimanda a tutti, mittente compreso
Handlers.vb=(m,c)=>{
 if(NET.host){const q=others[c.pid],v=vehOf(m.vid|0);
  if(!q||q.hp<=0||q.air||q.vid>=0||!v||v.dead||Math.hypot(q.tx-v.x,q.ty-v.y)>VEH_T[v.k].r+VEH_USE_R+80)return;
  const s=vehSeatFor(q,v);if(!s)return;   // posto di guida libero → guida; altrimenti passeggero se c'è posto e sono alleati
  vehEnter(q,v,s==='p');bcast({t:'vb',id:c.pid,vid:v.id,p:s==='p'?1:0})}
 else{const q=m.id===NET.id?P:others[m.id],v=vehOf(m.vid|0);if(q&&v)vehEnter(q,v,!!m.p)}};
// scendere: posizione del client se plausibile
Handlers.vl=(m,c)=>{
 if(NET.host){const q=others[c.pid];if(!q||q.vid<0)return;const vid=q.vid;let x=+m.x,y=+m.y;if(!(Math.hypot(x-q.tx,y-q.ty)<200)){x=q.x;y=q.y}const h=+m.h||0;
  vehLeave(q,x,y,h);bcast({t:'vl',id:c.pid,vid,x:Math.round(x),y:Math.round(y),h:Math.round(h*100)/100})}
 else{const q=m.id===NET.id?P:others[m.id];if(q&&q.vid>=0)vehLeave(q,+m.x,+m.y,+m.h)}};
// mezzi parcheggiati spinti dal traffico (deciso dall'host): [id, x, y]
Handlers.vp=m=>{if(NET.host)return;for(const e of m.l){const v=VHC.list[e[0]|0];if(v&&!v.dead&&v.drv<0){v.x=+e[1];v.y=+e[2]}}};
// mezzo distrutto (deciso dall'host)
Handlers.vx=m=>{if(NET.host)return;vehDestroy(vehOf(m.vid|0),null)};
// spinta subita da un investimento (deathmatch)
Handlers.kb=m=>{if(NET.host)return;P.x+=+m.x||0;P.y+=+m.y||0;push(P,PR_PUSH_U,1);hurtFx(P.x,P.y)};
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
function skyKill(i,o,rem,quiet){const S=SKY;if(i<0||i>=S.n||S.D[i])return;
 if(!rem&&!quiet&&SKY_T[S.T[i]].arm&&skyWake(i,o))return;   // polizia e cannoniera: invece di esplodere si attivano (solo chi simula)
 S.D[i]=1;if(quiet)return;
 const x=S.X[i],y=S.Y[i],gx=x+S.SH[i],gy=y+S.SH[i]*1.3;   // gx,gy: punto a terra sotto la macchina (dove sta la sua ombra)
 fxBoom(x,y,'unit',34);fxSpawn(x,y,'#ffd23f',8,true,40);sfxAt(SFX_LIST.boom,.8,x,y,60);
 if(!inWater(gx,gy,0)){makeBlood(gx,gy,1.5/US,true,2,S.H[i]);craterAdd(gx,gy,22)}   // il rottame cade: olio, carcassa e piccolo cratere
 if(rem)return;
 if(NET.on&&NET.host)bcast({t:'sk',i});
 if(o!=null&&o>=0&&o<1000){const q=o===NET.id?P:others[o];if(q){q.kills=(q.kills|0)-CIV_PEN;if(q===P)say('Civile ucciso: -'+CIV_PEN+' kill')}}}

// ===== macchina volante della polizia o militare colpita: si "attiva" (come i dirigibili militari) =====
// sparisce senza esplodere (SKY.D = 2) e al suo posto nasce un jet con nav=1 (attacca tutti, lo attaccano tutti: cj) col disegno della macchina (u.vs = tipo: flyBody in AGart.js)
// senza bersagli gira attorno al punto in cui si è attivata (hx, hy) · solo chi simula; i client con 'sw', l'unità con lo snapshot, chi entra dopo con skyDeadPack (già sparita)
function skyWake(i,o){if(!authority()||!G.started)return false;const S=SKY,x=S.X[i],y=S.Y[i],T=SKY_T[S.T[i]];
 if(NUKES.some(n=>n.flash===0&&Math.hypot(n.x-x,n.y-y)<NUKE_RADIUS))return false;   // sotto un attacco nucleare che esplode: salta come le altre
 S.D[i]=2;const u=mkUnit(UK_JET,x,y,-1);u.nav=1;u.cj=1;u.ms=1;u.st=2;u.vs=S.T[i];u.h=S.H[i];u.hp=u.mhp=T.arm.hp;u.ar=0;u.hx=x;u.hy=y;
 if(T.arm.mg&&u.bw!=null){u.bw=null;u.ws=newWS(W_MG);u.hold=null}
 const q=o!=null&&o>=0&&o<1000?(o===NET.id?P:others[o]):units.find(v=>v.id===o);if(q){u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T}
 skyWakeFx(x,y,S.T[i]);if(NET.on&&NET.host)bcast({t:'sw',i});return true}
const SKY_WAKE_TX={4:['#3b82f6','Volante della polizia colpita: spara a chiunque!'],5:['#ffffff','Ambulanza volante colpita: spara a chiunque!'],6:['#ff7a1a','Autopompa volante colpita: spara a chiunque!']};
function skyWakeFx(x,y,k){const W=SKY_WAKE_TX[k]||['#ff3b3b','Cannoniera militare colpita: attacca tutti!'];fxSpawn(x,y,W[0],12,true,40);sfxAt(SFX_LIST.toAir,.8,x,y,80);
 if(Math.hypot(x-P.x,y-P.y)<1400)say(W[1])}
Handlers.sw=m=>{if(NET.host)return;const S=SKY,i=m.i|0;if(i<0||i>=S.n||S.D[i])return;S.D[i]=2;skyWakeFx(S.X[i],S.Y[i],S.T[i])};
// mezzo del traffico a terra attivato (civWake in AGsim.js): sparisce senza esplodere, l'unità arriva con lo snapshot
Handlers.cw=m=>{if(NET.host)return;const i=m.i|0;if(i<0||i>=CIV.n||(CIV.d[i]&&CIV.d[i]!==4))return;   // 4: qui risulta al riparo dopo il panico, sull'host no (orologi di poco diversi): vale l'host
 CIV.d[i]=2;CIV.X[i]=+m.x;CIV.Y[i]=+m.y;CIV.gd=1;civWakeFx(+m.x,+m.y,CIV_VT[CIV.c[i]].n)};
// ===== rete =====
const skyDeadPack=()=>{const a=[];for(let i=0;i<SKY.n;i++)if(SKY.D[i])a.push(i);return a};
function skyUnpack(a){if(Array.isArray(a))for(const i of a)skyKill(i|0,null,1,1)}
Handlers.sk=m=>{if(NET.host)return;skyKill(m.i|0,null,1)};

// ===== disegno: immagini pronte (tipo × colore), ognuna con la sua ombra nera, create alla prima richiesta =====
const SKYS=[],SKY_IW=64,SKY_IH=40;let SKY_OS=2;   // dimensione dell'immagine in px del mondo · sovracampionamento: civQ() come le auto in strada (prima 2: sfocate da vicino)
function skyArt(g,k,c0,c1){g.lineJoin='round';g.lineCap='round';const K='#111',glass='#9fd8ff';
 // disegno dettagliato (immagine pronta: in partita costa come prima) · muso verso +x
 const sh=(c,v)=>c[0]==='#'&&c.length===7?shade(c,v):c;
 const rr=(x,y,w,h,r,f,st)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(st){g.strokeStyle=K;g.lineWidth=st===1?1.1:st;g.stroke()}};
 const LG=(x0,y0,x1,y1,st)=>{const G=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>G.addColorStop(i/(st.length-1),c));return G};
 const ln=(pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
 const body=(x,y,w,h,r,c)=>{rr(x,y,w,h,r,LG(0,y,0,y+h,[sh(c,-.28),sh(c,.12),sh(c,.22),sh(c,.05),sh(c,-.3)]),1.2)};   // carrozzeria con volume (più chiara al centro)
 const pad=(x,y,rx,ry)=>{   // pattino a levitazione: carter scuro, ventola con pale, anello luminoso
  g.fillStyle='#161d24';g.beginPath();g.ellipse(x,y,rx+.8,ry+.8,0,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=1;g.stroke();
  const G=g.createRadialGradient(x,y,0,x,y,rx);G.addColorStop(0,'rgba(150,240,255,.75)');G.addColorStop(.6,'rgba(60,170,220,.35)');G.addColorStop(1,'rgba(20,60,90,.2)');g.fillStyle=G;g.beginPath();g.ellipse(x,y,rx-.6,ry-.6,0,0,TAU);g.fill();
  g.strokeStyle='rgba(20,30,40,.8)';g.lineWidth=.7;g.beginPath();for(let i=0;i<5;i++){const a=i/5*TAU+.3;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(rx-1),y+Math.sin(a)*(ry-1))}g.stroke();   // pale
  g.fillStyle='#2a333c';g.beginPath();g.ellipse(x,y,1.3,1,0,0,TAU);g.fill();
  g.strokeStyle='rgba(120,230,255,.9)';g.lineWidth=1;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.stroke()};
 const strut=(x0,y0,x1,y1)=>{ln([[x0,y0],[x1,y1]],'#1a2028',2.6);ln([[x0,y0],[x1,y1]],'#59636e',1)};   // braccio del pattino
 const winF=(x,hw,d,c)=>{g.beginPath();g.moveTo(x,-hw);g.lineTo(x+d,-hw+1.6);g.lineTo(x+d,hw-1.6);g.lineTo(x,hw);g.closePath();g.fillStyle=LG(x,0,x+d,0,c||['#4a7c9a',glass,'#d8f2ff']);g.fill();g.strokeStyle=K;g.lineWidth=.8;g.stroke()};   // parabrezza a trapezio
 const winR=(x,hw,d)=>{g.beginPath();g.moveTo(x,-hw+1.4);g.lineTo(x+d,-hw);g.lineTo(x+d,hw);g.lineTo(x,hw-1.4);g.closePath();g.fillStyle=LG(x,0,x+d,0,['#2f5268','#6fa8c8']);g.fill();g.strokeStyle=K;g.lineWidth=.8;g.stroke()};   // lunotto
 const hl=(x,ys,w,h,c)=>{for(const y of ys){g.fillStyle=c;g.fillRect(x,y,w,h);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+w*.3,y+h*.2,w*.4,h*.35)}};   // fari / luci posteriori
 const mir=(x,hw)=>{for(const s of[-1,1]){g.fillStyle='#22282e';g.beginPath();g.ellipse(x,s*(hw+1.2),1.6,1,0,0,TAU);g.fill()}};   // specchietti
 const shine=(x,y,w,h)=>{g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.roundRect(x,y,w,h,h/2);g.fill()};   // riflesso
 const bar=(x,hw,w)=>{rr(x,-hw,w,hw*2,1,'#1c2026',.8);g.fillStyle='#ff3030';g.fillRect(x+.6,-hw+.6,w-1.2,hw-.9);g.fillStyle='#2a6aff';g.fillRect(x+.6,.3,w-1.2,hw-.9);
  g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x+w*.35,-hw+1,w*.3,hw*.5);g.fillRect(x+w*.35,1,w*.3,hw*.5);g.fillStyle='#c8ccd2';g.fillRect(x+.4,-.4,w-.8,.8)};   // barra lampeggiante
 const sedan=(c,roof)=>{   // berlina volante (anche la polizia)
  for(const[x,y]of[[11,-9],[11,9],[-11,-9],[-11,9]])strut(x*.7,y*.6,x,y);
  for(const[x,y]of[[11,-9],[11,9],[-11,-9],[-11,9]])pad(x,y,5,3);
  body(-17,-8,34,16,6,c);
  ln([[12,-6.4],[16,-5]],'rgba(0,0,0,.35)',.6);ln([[12,6.4],[16,5]],'rgba(0,0,0,.35)',.6);ln([[11,-2],[16,-1.6]],'rgba(0,0,0,.25)',.6);ln([[11,2],[16,1.6]],'rgba(0,0,0,.25)',.6);   // pieghe del cofano
  winF(4,6,5);rr(-7,-6.2,11.5,12.4,3,LG(0,-6,0,6,[sh(roof,-.2),sh(roof,.15),sh(roof,-.2)]),.8);winR(-11.5,5.4,4.3);
  rr(-4.5,-3.2,6,6.4,1.5,'rgba(20,40,60,.55)');shine(-4,-2.6,4.5,1.2);   // tetto apribile
  ln([[-1,-8],[-1,-6.4]],'rgba(0,0,0,.5)',.7);ln([[-1,8],[-1,6.4]],'rgba(0,0,0,.5)',.7);ln([[-8,-8],[-8,-6.4]],'rgba(0,0,0,.4)',.6);ln([[-8,8],[-8,6.4]],'rgba(0,0,0,.4)',.6);   // porte
  mir(5,8);hl(15.2,[-6.4,4],1.8,2.4,'#fff6d8');hl(-17,[-6.4,4],1.6,2.4,'#ff3b3b');shine(-12,-6.8,22,1.4)};
 const van=(c,cab)=>{   // furgone volante (anche l'ambulanza)
  for(const[x,y]of[[13,-10],[13,10],[-13,-10],[-13,10]])strut(x*.75,y*.7,x,y);
  for(const[x,y]of[[13,-10],[13,10],[-13,-10],[-13,10]])pad(x,y,5.5,3);
  body(-20,-9,40,18,4,c);
  rr(-18,-7.4,25,14.8,2,LG(0,-7,0,7,[sh(c,-.12),sh(c,.08),sh(c,-.12)]),.6);   // tetto del vano
  g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=.6;g.beginPath();for(let x=-15;x<6;x+=4){g.moveTo(x,-7);g.lineTo(x,7)}g.stroke();   // nervature del tetto
  rr(8.5,-8,9,16,3,LG(0,-8,0,8,[sh(cab,-.25),sh(cab,.15),sh(cab,-.25)]),.9);winF(14.5,6.6,4.2);
  ln([[-19.8,-7],[-19.8,7]],'rgba(0,0,0,.5)',.6);ln([[-20,0],[-18.5,0]],'rgba(0,0,0,.5)',.6);   // porte posteriori
  ln([[-4,-9],[-4,-7.4]],'rgba(0,0,0,.5)',.7);ln([[-4,9],[-4,7.4]],'rgba(0,0,0,.5)',.7);   // porta scorrevole
  mir(14,9);hl(18.4,[-7.2,4.8],1.6,2.4,'#fff6d8');hl(-20,[-7.4,4.4],1.6,3,'#ff3b3b')};
 if(k===0)sedan(c0,c1);
 else if(k===1){   // taxi drone: 4 rotori su bracci, capsula con cupola, insegna TAXI
  for(const[x,y]of[[13,-11],[13,11],[-13,-11],[-13,11]]){ln([[0,0],[x,y]],'#1a1f24',3.2);ln([[0,0],[x,y]],'#59636e',1.2)}
  for(const[x,y]of[[13,-11],[13,11],[-13,-11],[-13,11]]){
   const G=g.createRadialGradient(x,y,1,x,y,7.5);G.addColorStop(0,'rgba(210,225,235,.15)');G.addColorStop(.8,'rgba(210,225,235,.32)');G.addColorStop(1,'rgba(230,240,250,.1)');g.fillStyle=G;g.beginPath();g.arc(x,y,7.5,0,TAU);g.fill();   // disco del rotore
   g.strokeStyle='rgba(235,245,255,.7)';g.lineWidth=.8;g.beginPath();g.arc(x,y,7.5,0,TAU);g.stroke();
   g.strokeStyle='rgba(40,45,50,.55)';g.lineWidth=1.3;g.beginPath();g.moveTo(x-6,y-2.2);g.lineTo(x+6,y+2.2);g.moveTo(x-2.2,y+6);g.lineTo(x+2.2,y-6);g.stroke();   // pale
   g.fillStyle='#2a3038';g.beginPath();g.arc(x,y,2.4,0,TAU);g.fill();g.fillStyle='#8a949e';g.beginPath();g.arc(x-.6,y-.6,.9,0,TAU);g.fill()}
  for(const s of[-1,1])ln([[-8,s*7.6],[8,s*7.6]],'#3a4048',1.4);   // pattini d'atterraggio
  body(-11,-7,22,14,6,c0);
  g.fillStyle=LG(0,-5,0,5,['#3f6a86',glass,'#e6f6ff']);g.beginPath();g.ellipse(4.5,0,5.8,4.8,0,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=.8;g.stroke();shine(3,-3.4,4,1.2);   // cupola
  rr(-7.5,-2.6,6,5.2,1.2,'#ffd23f',.7);g.fillStyle='#222';g.fillRect(-6.6,-.5,4.2,1);   // insegna TAXI
  hl(10.2,[-2.6,1.4],1,1.2,'#fff6d8');hl(-11,[-4,2.8],1,1.2,'#ff3b3b')}
 else if(k===2)van(c0,c1);
 else if(k===4){sedan('#f2f4f6','#f2f4f6');g.fillStyle='#2a5db0';g.fillRect(-14,-8,23,2.2);g.fillRect(-14,5.8,23,2.2);g.fillStyle='#ffffff';g.fillRect(-9,-7.4,8,.8);g.fillRect(-9,6.6,8,.8);bar(-3.6,5.2,3.4)}   // volante della polizia
 else if(k===5){van('#f4f4f2','#f4f4f2');g.fillStyle='#e8501a';g.fillRect(-18,-9,28,2.2);g.fillRect(-18,6.8,28,2.2);
  g.fillStyle='#fff';g.beginPath();g.arc(-6,0,5.6,0,TAU);g.fill();g.fillStyle='#d62020';g.fillRect(-10.4,-1.5,8.8,3);g.fillRect(-7.5,-4.4,3,8.8);   // croce rossa
  bar(9.2,5.6,2.8)}   // ambulanza volante
 else if(k===6){   // autopompa volante: rossa, serbatoio con nervature, naspo, cannone ad acqua
  for(const[x,y]of[[15,-11],[15,11],[0,-11],[0,11],[-15,-11],[-15,11]])strut(x*.8,y*.7,x,y);
  for(const[x,y]of[[15,-11],[15,11],[0,-11],[0,11],[-15,-11],[-15,11]])pad(x,y,5,3);
  body(-23,-9,44,18,4,'#c8201a');g.fillStyle='#f2f2f2';g.fillRect(-21,-9,38,1.6);g.fillRect(-21,7.4,38,1.6);
  for(let x=-20;x<4;x+=5)rr(x,-8.6,4,2.2,.6,'#9a1812',.5),rr(x,6.4,4,2.2,.6,'#9a1812',.5);   // sportelli laterali
  rr(-19,-5,22,10,5,LG(0,-5,0,5,['#7e848c','#dfe3e8','#7e848c']),.9);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;g.beginPath();for(let x=-14;x<2;x+=4){g.moveTo(x,-5);g.lineTo(x,5)}g.stroke();   // serbatoio
  g.fillStyle='#3a3a3a';g.beginPath();g.arc(-21,0,2.6,0,TAU);g.fill();g.strokeStyle='#e6c040';g.lineWidth=.9;g.beginPath();g.arc(-21,0,1.8,0,TAU);g.stroke();   // naspo
  rr(7,-6.5,7.5,13,2,LG(0,-6,0,6,['#7a120e','#c8201a','#7a120e']),.9);winF(12.4,5.8,3.4);
  rr(14,-1.6,13,3.2,1,LG(0,-1.6,0,1.6,['#8a9098','#eef1f4','#8a9098']),.8);rr(25,-2.2,2.4,4.4,.8,'#5a6068',.6);   // cannone ad acqua
  bar(4.4,5.6,2.4);hl(19.4,[-7.6,5.2],1.4,2.4,'#fff6d8')}
 else if(k===7){   // cannoniera militare: verde oliva, due ventole intubate, alette con lanciarazzi, cannone sotto il muso
  const ol='#4b5a2a',dk='#36421c';
  for(const y of[-14,14]){ln([[-4,y*.45],[-4,y]],'#2a3218',3.2);
   g.fillStyle=dk;g.beginPath();g.arc(-4,y,8.4,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=1.1;g.stroke();   // carenatura
   const G=g.createRadialGradient(-4,y,0,-4,y,6.4);G.addColorStop(0,'rgba(170,190,170,.35)');G.addColorStop(1,'rgba(40,50,35,.6)');g.fillStyle=G;g.beginPath();g.arc(-4,y,6.4,0,TAU);g.fill();
   g.strokeStyle='rgba(20,24,16,.85)';g.lineWidth=1.1;g.beginPath();for(let i=0;i<7;i++){const a=i/7*TAU;g.moveTo(-4,y);g.lineTo(-4+Math.cos(a)*6,y+Math.sin(a)*6)}g.stroke();   // pale
   ln([[-10.4,y],[2.4,y]],'#2a3218',1);g.fillStyle='#22281a';g.beginPath();g.arc(-4,y,1.8,0,TAU);g.fill();
   g.strokeStyle='rgba(200,210,170,.35)';g.lineWidth=.7;g.beginPath();g.arc(-4,y,7.6,-2.4,-.8);g.stroke()}
  for(const sd of[-1,1]){rr(4,sd*6-1.5,10,3,1,dk,1);rr(5.5,sd*9.5-2.4,10,4.8,1.5,'#2a2d32',1);g.fillStyle='#0c0d0f';for(const o of[-1.2,1.2]){g.beginPath();g.arc(15,sd*9.5+o,.9,0,TAU);g.fill()}}   // alette e lanciarazzi
  g.beginPath();g.moveTo(24,0);g.lineTo(10,-7);g.lineTo(-18,-6);g.lineTo(-24,-2);g.lineTo(-24,2);g.lineTo(-18,6);g.lineTo(10,7);g.closePath();g.fillStyle=LG(0,-7,0,7,[sh(ol,-.3),sh(ol,.15),sh(ol,-.3)]);g.fill();g.strokeStyle=K;g.lineWidth=1.2;g.stroke();
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.6;g.beginPath();g.moveTo(4,-6.6);g.lineTo(4,6.6);g.moveTo(-8,-6.2);g.lineTo(-8,6.2);g.moveTo(-18,0);g.lineTo(4,0);g.stroke();   // pannelli
  for(const sd of[-1,1]){g.fillStyle=dk;g.beginPath();g.moveTo(-18,sd*5);g.lineTo(-24,sd*9);g.lineTo(-22,sd*3);g.closePath();g.fill();g.stroke()}   // derive di coda
  g.fillStyle=LG(9,0,18,0,['#8a6a20','#e8c060','#f8e8b0']);g.beginPath();g.ellipse(13,0,5.5,3.6,0,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=.9;g.stroke();shine(11.5,-2.4,4,1);   // cupola del pilota
  rr(18,-1,8,2,.6,'#2a2d32',.6);g.fillStyle='#0c0d0f';g.fillRect(25.4,-.6,1,1.2);   // cannone
  g.fillStyle='rgba(0,0,0,.22)';g.fillRect(-16,-3,16,6);g.fillStyle='#ff3b3b';g.fillRect(-24,-1,2,2)}
 else{   // sportiva volante: cuneo con alette, prese d'aria, alettone e propulsori
  for(const y of[-3.5,3.5]){const G=g.createRadialGradient(-20,y,0,-20,y,5.5);G.addColorStop(0,'rgba(255,230,160,.9)');G.addColorStop(.45,'rgba(255,150,60,.6)');G.addColorStop(1,'rgba(255,100,40,0)');g.fillStyle=G;g.beginPath();g.arc(-20,y,5.5,0,TAU);g.fill()}
  for(const y of[-3.5,3.5]){g.fillStyle='#2a2e34';g.beginPath();g.arc(-17.6,y,2.9,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=.8;g.stroke();g.fillStyle='#ffb04a';g.beginPath();g.arc(-17.8,y,1.7,0,TAU);g.fill()}   // ugelli
  for(const sd of[-1,1]){g.beginPath();g.moveTo(-11,9*sd);g.lineTo(-20,13.5*sd);g.lineTo(-18.5,10.5*sd);g.lineTo(-16,5*sd);g.closePath();g.fillStyle=LG(-20,0,-11,0,[sh(c1,-.3),c1]);g.fill();g.strokeStyle=K;g.lineWidth=1;g.stroke()}   // alette
  g.beginPath();g.moveTo(21,0);g.lineTo(4,-8);g.lineTo(-14,-9);g.lineTo(-18,-5);g.lineTo(-18,5);g.lineTo(-14,9);g.lineTo(4,8);g.closePath();g.fillStyle=LG(0,-9,0,9,[sh(c0,-.35),sh(c0,.18),sh(c0,.25),sh(c0,.1),sh(c0,-.35)]);g.fill();g.strokeStyle=K;g.lineWidth=1.2;g.stroke();
  g.fillStyle=c1;g.beginPath();g.moveTo(20,-.9);g.lineTo(-17,-1.6);g.lineTo(-17,1.6);g.lineTo(20,.9);g.closePath();g.globalAlpha=.75;g.fill();g.globalAlpha=1;   // banda centrale
  for(const sd of[-1,1]){g.fillStyle='#15181c';g.beginPath();g.moveTo(-3,sd*7.6);g.lineTo(-9,sd*8.2);g.lineTo(-9,sd*6.4);g.closePath();g.fill()}   // prese d'aria
  rr(-17.5,-8,3,16,1,sh(c0,-.4),.8);   // alettone posteriore
  g.fillStyle=LG(-6,0,8,0,['#2f5268',glass,'#e6f6ff']);g.beginPath();g.ellipse(1,0,7,3.8,0,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=.8;g.stroke();shine(-1,-2.6,6,1.1);   // abitacolo
  hl(16,[-4.4,3.2],2,1.2,'#fff6d8')}}
// luci delle macchine volanti al crepuscolo: muso chiaro, propulsori caldi, verde e rosso ai lati (dentro l'immagine)
function skyLights(g){const L=(x,y,r,c)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba('+c+',.95)');q.addColorStop(.3,'rgba('+c+',.4)');q.addColorStop(1,'rgba('+c+',0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};
 L(20,0,9,'255,240,200');L(-20,-4,8,'255,140,60');L(-20,4,8,'255,140,60');L(0,-9,5,'90,255,140');L(0,9,5,'255,70,60')}
function skySpr(j){const sea=typeof thExt==='function'&&thExt()=='sea',dk=duskOn(),jj=j+(sea?1000:0)+(dk?(2+(M.th|0))*1e4:0);let s=SKYS[jj];if(s)return s;   // fondale marino: al posto delle macchine volanti, sottomarini (xSkySub in AGmapX.js)
 SKY_OS=civQ();const k=(j/SKY_COLS.length)|0,col=SKY_COLS[j%SKY_COLS.length],mk=()=>{const c=document.createElement('canvas');c.width=SKY_IW*SKY_OS;c.height=SKY_IH*SKY_OS;return c};
 const im=mk(),g=im.getContext('2d');g.setTransform(SKY_OS,0,0,SKY_OS,SKY_IW*SKY_OS/2,SKY_IH*SKY_OS/2);if(sea)xSkySub(g,k,col[0],col[1]);else skyArt(g,k,col[0],col[1]);
 const sh=mk(),h=sh.getContext('2d');h.drawImage(im,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#000';h.fillRect(0,0,sh.width,sh.height);   // ombra: stessa sagoma, nera
 if(dk){duskTint(im,[.6,.66,.8]);skyLights(g)}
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
const BLM={n:0,L:[]};   // L: {cx,cy,ax,ay,bx,by,w1,w2,w3,w4,p1,p2,p3,p4,c,hp,d,x,y,h,va,dm,v disegno, sl fari, lp macchie di luce del fotogramma}
function blmInit(){BLM.n=0;BLM.L=[];BLM_RK.length=0;blfReset();for(const k in BLM_WK)delete BLM_WK[k];if(!M||M.hi||!BLM_TH.includes(M.th|0))return;
 const R=rng((M.seed|0)+9137),pi=clamp(PROFILES.findIndex(q=>q.n==M.profile),0,BLM_N.length-1),nb=BLM_N[pi],n=nb[0]+Math.floor(R()*(nb[1]-nb[0]+1));
 for(let i=0;i<n;i++){const ax=WW*(.12+R()*.16),ay=WH*(.12+R()*.16),bx=WW*(.04+R()*.08),by=WH*(.04+R()*.08),v=BLM_V[0]+R()*(BLM_V[1]-BLM_V[0]);
  // pulsazioni scelte perché la velocità media sia circa v: ω ≈ v / ampiezza (le onde piccole un po' più rapide)
  const w1=v/Math.hypot(ax,ay)*(.8+R()*.4),w2=w1*(1.7+R()*.8),w3=w1*(.7+R()*.6),w4=w3*(1.5+R()*.9);
  BLM.L.push({cx:WW*(.35+R()*.3),cy:WH*(.35+R()*.3),ax,ay,bx,by,w1,w2,w3,w4,p1:R()*TAU,p2:R()*TAU,p3:R()*TAU,p4:R()*TAU,c:R()*BLM_COLS.length|0,hp:BLM_HP,d:0,x:0,y:0,h:0,va:0,dm:0,v:blmSea()?BLM_SUB:R()*BLM_VAR|0})}   // v: disegno (BLM_D)
 BLM.n=n;blmTick(0)}
function blmPos(b,t){return[clamp(b.cx+b.ax*Math.sin(b.w1*t+b.p1)+b.bx*Math.sin(b.w2*t+b.p2),250,WW-250),clamp(b.cy+b.ay*Math.sin(b.w3*t+b.p3)+b.by*Math.sin(b.w4*t+b.p4),250,WH-250)]}
function blmTick(dt){if(!BLM.n)return;if(!CIV.n&&!SKY.n)CIV.t+=dt;const t=CIV.t;   // senza civili né macchine volanti l'orologio lo fa avanzare questo modulo
 for(const b of BLM.L){if(b.d)continue;const p=blmPos(b,t),q=blmPos(b,t+1.5);b.x=p[0];b.y=p[1];const dx=q[0]-p[0],dy=q[1]-p[1];
  if(dx*dx+dy*dy>.5){const a=Math.atan2(dy,dx);b.h=dt?b.h+clamp(ad(a,b.h),-BLM_ROT*dt,BLM_ROT*dt):a}   // il muso segue la rotta, girando piano
  if(b.dm>0)b.dm-=dt}}
// colpito? ellisse dell'ingombro del modello (BLM_D: semilunghezza L nel verso del muso, semilarghezza Wd)
function blmIn(b,x,y,m){const D=BLMD(b),dx=x-b.x,dy=y-b.y,c=Math.cos(b.h),s=Math.sin(b.h),u=(dx*c+dy*s)/(D.L+m),v=(-dx*s+dy*c)/(D.Wd+m);return u*u+v*v<1}   // ingombro di ogni modello (BLM_D)
function blmHitB(b,A){for(let i=0;i<BLM.n;i++){const z=BLM.L[i];if(z.d||!blmIn(z,b.x,b.y,0))continue;
  if(b.pierce){b.hz=b.hz||new Set();if(b.hz.has('bl'+i))continue;b.hz.add('bl'+i)}   // il cannone perforante lo attraversa: un danno solo
  if(A&&!b.ex)blmDmg(i,b.dmg,b.o);impact(b.x,b.y,'#e6e0d0');return true}return false}
function blmArea(x,y,r,o,dmg){for(let i=0;i<BLM.n;i++){const z=BLM.L[i];if(!z.d&&blmIn(z,x,y,r))blmDmg(i,dmg,o)}}
function blmDmg(i,d,o){const z=BLM.L[i];if(z.d)return;z.hp-=Math.max(1,d);z.dm=.15;if(z.hp<=0)blmKill(i,o);else if(((z.v|0)===BLM_SUB||BLM_ENEMY.includes(z.v|0))&&authority())blmWake(i,o)}   // modello armabile colpito (senza abbatterlo): si arma
// ===== dirigibile civile che si arma (modelli di BLM_ENEMY): come la nave militare neutrale, colpito da chiunque diventa un'unità che attacca tutti (giocatori, alleati e AI) =====
// il civile sparisce senza esplodere e al suo posto nasce un'unità UK_BLIMP con nav=1 (bersagli di tutti: TGP in AGsim.js), stesso modello, stessi colori, stessa vita rimasta.
// Solo chi simula (singolo o host) lo decide; i client lo sanno con 'bw' (modello e colori dell'unità in BLM_WK), chi entra dopo con 'welcome' (bw)
const BLM_WK={};   // id dell'unità → {v modello, c colori (BLM_COLS)}
function blmWake(i,o){const z=BLM.L[i];z.d=1;const u=mkUnit(UK_BLIMP,z.x,z.y,-1);
 u.nav=1;u.ms=1;u.ar=0;u.h=u.th=u.thr=u.thr2=u.thr3=z.h;u.mhp=BLM_HP;u.hp=Math.max(1,z.hp);u.bv=z.v|0;u.bc=z.c|0;u.bi=i;z.wu=u.id;BLM_WK[u.id]={v:u.bv,c:u.bc,i};   // i: indice del civile (stessi fari, stessi colori)
 const q=o!=null&&o>=0&&o<1000?(o===NET.id?P:others[o]):units.find(v=>v.id===o);u.st=2;if(q){u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T}
 if((z.v|0)===BLM_CARRIER)blmCarrierJets(u,q);   // portaerei volante: fa decollare i caccia come la portaerei in mare
 blmWakeFx(z);if(NET.on&&NET.host)bcast({t:'bw',i,uid:u.id})}
// caccia della portaerei volante: stessi caccia della portaerei in mare (carrierJets in AGsim.js: nav, cj, attaccano tutti), decollano dalla fila sul ponte;
// senza bersagli girano attorno alla portaerei, che però si muove: blimpAI aggiorna il loro punto di riferimento (u.cjs)
const BLM_CARRIER=6;
function blmCarrierJets(b,q){const c=Math.cos(b.h),s=Math.sin(b.h);b.cjs=[];
 for(let i=0;i<CARR_JETS;i++){const lx=-80+120*i/(CARR_JETS-1),ly=-19,x=b.x+lx*c-ly*s,y=b.y+lx*s+ly*c,u=mkUnit(UK_JET,x,y,-1);
  u.nav=1;u.cj=1;u.ms=1;u.st=2;u.h=b.h-Math.PI*.85;u.hx=b.x;u.hy=b.y;u.px=Math.random()*TAU;
  if(q){u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T}
  fxSpawn(x,y,'#ffd23f',8,true,30);b.cjs.push(u)}
 sfxAt(SFX_LIST.toAir,.7,b.x,b.y,80)}
function blmWakeFx(z){fxSpawn(z.x,z.y,'#ff3b3b',14,true,50);sfxAt(SFX_LIST.toGrunt,.8,z.x,z.y,80);if(Math.hypot(z.x-P.x,z.y-P.y)<1600)say(blmSea()?'Il sottomarino civile si è armato: attacca tutti!':'Il dirigibile civile si è armato: attacca tutti!')}
Handlers.bw=m=>{if(NET.host)return;const z=BLM.L[m.i|0];if(!z)return;BLM_WK[m.uid]={v:z.v|0,c:z.c|0,i:m.i|0};if(!z.d){z.d=1;blmWakeFx(z)}};
const blmWkPack=()=>{const a=[];for(let i=0;i<BLM.n;i++){const z=BLM.L[i];if(z.wu!=null)a.push([i,z.wu])}return a};   // per chi entra a partita in corso
function blmWkUnpack(a){if(Array.isArray(a))for(const[i,uid]of a){const z=BLM.L[i|0];if(z){BLM_WK[uid]={v:z.v|0,c:z.c|0,i:i|0};z.d=1}}}
// rem = evento dall'host · quiet = chi entra a partita in corso (già distrutto, niente effetti)
function blmKill(i,o,rem,quiet){const z=BLM.L[i];if(!z||z.d)return;z.d=1;if(quiet)return;
 const S=blmSpr(z.c,z.v),an=blfStart(S,z.x,z.y,z.h,BLM_SH[0],BLM_SH[1],7000+i,z.va);   // an: precipita (blfDraw), relitto e crollo arrivano quando tocca terra
 for(let k=an?1:0;k<(an?3:4);k++){const c=Math.cos(z.h),s=Math.sin(z.h),f=(k-1.5)*BLMD(z).L*.5;fxBoom(z.x+c*f,z.y+s*f,'unit',40)}fxSpawn(z.x,z.y,'#ffd23f',16,true,60);sfxAt(SFX_LIST.boom,1,z.x,z.y,0);
 if(!an){sfxAt(SFX_LIST.crash,.8,z.x,z.y,80);blmWreck(S,z.x+BLM_SH[0],z.y+BLM_SH[1],z.h)}   // niente animazione: subito il crollo del palazzo e il relitto, dove stava l'ombra
 if(rem)return;
 if(NET.on&&NET.host)bcast({t:'bk',i});
 if(o!=null&&o>=0&&o<1000){const q=o===NET.id?P:others[o];if(q){q.kills=(q.kills|0)-CIV_PEN;if(q===P)say((blmSea()?'Sottomarino civile affondato: -':'Dirigibile civile abbattuto: -')+CIV_PEN+' kill')}}}
const blmDeadPack=()=>{const a=[];for(let i=0;i<BLM.n;i++)if(BLM.L[i].d&&BLM.L[i].wu==null)a.push(i);return a};   // i dirigibili armati viaggiano a parte (blmWkPack)
function blmUnpack(a){if(Array.isArray(a))for(const i of a)blmKill(i|0,null,1,1)}
Handlers.bk=m=>{if(NET.host)return;blmKill(m.i|0,null,1)};
// disegno: immagine pronta per colore (con ombra), creata alla prima richiesta · sopra tutto lo strato aereo, ombra lontana (vola alto)
// disegni: i tre classici sci-fi (corazzato, doppio scafo, trimarano) e i grandi a tema; ognuno disegnato una volta per colore in un'immagine pronta
function blmArt1(g,c0,c1){g.lineJoin='miter';const H=[[66,0],[56,-12],[30,-20],[-44,-20],[-62,-12],[-66,0],[-62,12],[-44,20],[30,20],[56,12]],path=()=>{g.beginPath();H.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
 for(const s of[-1,1]){g.fillStyle='#2c3038';g.fillRect(-48,s>0?16:-21,18,5);g.fillStyle='#4a505b';g.beginPath();g.roundRect(-58,s*24-5,30,10,2);g.fill();g.strokeStyle='#111';g.lineWidth=1;g.stroke();   // gondole laterali dei motori
  g.fillStyle='rgba(90,210,255,.35)';g.beginPath();g.arc(-62,s*24,6,0,TAU);g.fill();g.fillStyle='#7fe3ff';g.beginPath();g.arc(-60,s*24,3,0,TAU);g.fill();bGlow(-62,s*24,3.4,'90,210,255')}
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
  g.fillStyle='#7fe3ff';g.fillRect(-69,y-4,3,8);g.fillStyle='rgba(120,235,255,.3)';g.fillRect(-75,y-6,7,12);bGlow(-70,y,3,'120,235,255');   // ugello posteriore
  g.fillStyle='#ffb000';for(let x=-40;x<50;x+=30){g.beginPath();g.arc(x,y+(y<0?-9:9),1.3,0,TAU);g.fill()}};   // luci ambra lungo il fianco
 hull(-15);hull(15);
 g.fillStyle='#3a3f48';g.fillRect(-30,-6,56,12);g.strokeStyle='#15181d';g.lineWidth=1;g.strokeRect(-30,-6,56,12);   // traversa che unisce i due scafi
 for(const x of[-18,12]){g.strokeStyle='rgba(120,235,255,.85)';g.lineWidth=1.5;g.beginPath();g.ellipse(x,0,6,4,0,0,TAU);g.stroke();g.fillStyle='rgba(120,235,255,.18)';g.fill()}   // anelli di levitazione
 g.fillStyle='#565d68';g.beginPath();g.roundRect(28,-9,20,18,3);g.fill();g.strokeStyle='#15181d';g.stroke();g.fillStyle='rgba(140,220,255,.75)';g.fillRect(42,-6,4,12);   // ponte di comando
 g.strokeStyle='#cfd4db';g.lineWidth=1;g.beginPath();g.moveTo(34,0);g.lineTo(20,0);g.stroke();g.fillStyle='#ff3b3b';g.beginPath();g.arc(20,0,1.6,0,TAU);g.fill();   // antenna con luce
 g.fillStyle='#ff3b3b';g.beginPath();g.arc(-64,-15,1.8,0,TAU);g.arc(-64,15,1.8,0,TAU);g.fill();g.fillStyle='#7dff8a';g.beginPath();g.arc(63,-15,1.8,0,TAU);g.arc(63,15,1.8,0,TAU);g.fill()}
// disegno 3: portacontainer volante a telaio aperto con 4 pad antigravità agli angoli e 6 container colorati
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
 for(const y of[-7,0,7]){bGlow(-70,y,2.8,'255,155,50');g.fillStyle='rgba(255,155,50,.4)';g.beginPath();g.arc(-70,y,4.5,0,TAU);g.fill();g.fillStyle='#ffb648';g.fillRect(-68,y-2.5,2.5,5)}   // 3 motori caldi
 g.fillStyle='#fff6c0';g.fillRect(66,-5,2,2.5);g.fillRect(66,2.5,2,2.5)}
// ===== attrezzi per i disegni dei dirigibili (tutto finisce in un'immagine pronta: il costo è solo alla prima richiesta) =====
const bP=(g,P)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
const bF=(g,P,f,s,lw)=>{bP(g,P);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
const bMir=P=>P.concat(P.slice().reverse().map(p=>[p[0],-p[1]]));   // metà superiore (y<0, da prua a poppa) → sagoma intera simmetrica
const bR=(g,x,y,w,h,r,f,s,lw)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
const bC=(g,x,y,r,f,s,lw)=>{g.beginPath();g.arc(x,y,r,0,TAU);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
const bL=(g,P,s,lw,cap)=>{g.strokeStyle=s;g.lineWidth=lw;g.lineCap=cap||'butt';g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
const bGr=(g,y0,y1,S)=>{const r=g.createLinearGradient(0,y0,0,y1);S.forEach((c,i)=>r.addColorStop(i/(S.length-1),c));return r};
const bHull=(g,c0,y0,y1,k)=>bGr(g,y0,y1,['#f4f6f8',c0,shade(c0,-(k||.5))]);   // pancia chiara in alto, scura verso il basso (luce da nord)
let BENG=null;const bGlow=(x,y,r,col)=>{if(BENG)BENG.push([x,y,r,col])};   // motori del disegno in corso: blmMake ci aggiunge sopra il bagliore di energia
const bEng=(g,x,y,r,col)=>{bGlow(x,y,r,col);const e=g.createRadialGradient(x,y,0,x,y,r*1.8);e.addColorStop(0,'#ffffff');e.addColorStop(.3,'rgba('+col+',.95)');e.addColorStop(1,'rgba('+col+',0)');g.fillStyle=e;g.beginPath();g.arc(x,y,r*1.8,0,TAU);g.fill()};   // ugello acceso
const bNav=(g,xs,xb,y)=>{bC(g,xs,-y,1.8,'#ff3b3b');bC(g,xs,y,1.8,'#7dff8a');bC(g,xb,0,1.6,'#ffffff')};   // luci di posizione: rossa a sinistra, verde a destra, bianca a prua
const bWin=(g,x0,x1,y,st,w,h,c)=>{g.fillStyle=c;for(let x=x0;x<=x1;x+=st)g.fillRect(x,y-h/2,w,h)};   // fila di finestrini
const bH=(i,k)=>{const s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s)};   // numero fisso 0..1 (dettagli sparsi sempre uguali)

// disegno 3: NAVE DA CROCIERA — scafo bianco slanciato a ponti digradanti, piscine e lido, due fumaioli, scialuppe, cupola panoramica, eliporto
function blmCruise(g,c0,c1){g.lineJoin='round';
 const H=bMir([[126,0],[114,-16],[86,-30],[-96,-34],[-116,-27],[-124,-14],[-124,0]]);
 for(let x=-104;x<=78;x+=16)for(const s of[-1,1])bR(g,x,s>0?31:-36,11,5,2.5,'#ff8a1e','#5a2a08',.7);   // scialuppe di salvataggio lungo i fianchi
 bF(g,H,bHull(g,c0,-34,34,.35),'#1d2229',1.4);
 g.save();bP(g,H);g.clip();g.strokeStyle=c1;g.lineWidth=7;g.stroke();g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;bP(g,H.map(p=>[p[0]*.97,p[1]*.86]));g.stroke();g.restore();   // fascia colorata lungo il bordo
 bWin(g,-110,80,-27.5,4,2.2,1.6,'#2c4a6a');bWin(g,-110,80,27.5,4,2.2,1.6,'#2c4a6a');   // oblò dello scafo
 bR(g,-104,-24,190,48,10,shade(c0,.25),'rgba(0,0,0,.35)',1);bWin(g,-98,80,-21,5,3,2,'#8fd3ff');bWin(g,-98,80,21,5,3,2,'#8fd3ff');   // primo ponte con le vetrate
 bR(g,-86,-16,150,32,8,'#f6f3ea','rgba(0,0,0,.3)',1);   // ponte lido
 g.fillStyle='#b98a55';g.fillRect(-82,-13,62,26);g.strokeStyle='rgba(60,35,15,.35)';g.lineWidth=.6;g.beginPath();for(let y=-12;y<13;y+=2.6){g.moveTo(-82,y);g.lineTo(-20,y)}g.stroke();   // ponte in teak
 for(const[px,py,w,h]of[[-74,-9,22,10],[-46,-2,20,11]]){bR(g,px,py,w,h,2,'#eaf6ff');bR(g,px+1.5,py+1.5,w-3,h-3,2,'#2fb7e8');g.fillStyle='rgba(255,255,255,.35)';g.fillRect(px+3,py+2.5,w-8,1.2)}   // piscine
 for(let i=0;i<9;i++){const x=-80+i*6.5,y=i%2?9:-12;bR(g,x,y,4,2.4,.8,['#ffffff','#ffd23f',c1][i%3])}   // lettini
 for(const x of[-60,-38])bC(g,x,9,2.6,['#e74c3c','#f1c40f'][(x/22|0)&1]);   // ombrelloni
 bR(g,-14,-11,66,22,6,'#ecebe4','rgba(0,0,0,.3)',1);bWin(g,-10,46,-7,4,2.6,2,'#5a7fa6');bWin(g,-10,46,7,4,2.6,2,'#5a7fa6');   // sovrastruttura (cabine)
 for(const x of[4,22]){bR(g,x-6,-5,12,10,5,'#1d2229');bR(g,x-5,-4,10,8,4,c1);g.fillStyle='#111';g.fillRect(x-3,-2.5,6,5);g.fillStyle='rgba(150,150,150,.35)';bC(g,x-9,0,3.5,'rgba(120,120,120,.18)')}   // due fumaioli
 const dg=g.createRadialGradient(82,-6,1,78,0,20);dg.addColorStop(0,'#dff6ff');dg.addColorStop(.5,'#4aa8d8');dg.addColorStop(1,'#123c5c');bF(g,[[98,0],[92,-14],[70,-17],[64,0],[70,17],[92,14]],dg,'#0d1d2a',1);   // cupola panoramica di prua
 g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=.6;for(const x of[72,80,88]){g.beginPath();g.moveTo(x,-15);g.lineTo(x,15);g.stroke()}
 bC(g,-108,0,11,'#3b4048','#ffd23f',1.2);g.fillStyle='#ffd23f';g.font='bold 11px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('H',-108,.5);   // eliporto di poppa
 for(const y of[-20,0,20])bEng(g,-125,y,3.2,'120,220,255');
 g.fillStyle='rgba(255,235,170,.9)';for(let x=-96;x<80;x+=10){g.fillRect(x,-32.5,1.4,1.4);g.fillRect(x,31,1.4,1.4)}   // luci di cortesia
 bNav(g,-118,123,24)}

// disegno 4: NAVE CARGO — scafo a cassone con decine di container, gru a portale su binari, ponte di comando a poppa, quattro grandi ugelli
function blmCargo(g,c0,c1){g.lineJoin='miter';
 for(const s of[-1,1])for(const x of[-70,0,60]){bR(g,x,s>0?29:-35,22,6,2,'#2b3038','#111',.8);bEng(g,x-1,s*32,1.8,'255,180,90')}   // propulsori laterali di manovra
 const H=bMir([[132,-6],[120,-22],[106,-30],[-122,-30],[-130,-22],[-130,0]]);
 bF(g,H,bGr(g,-30,30,['#9aa2ad','#5d6570','#2f343c']),'#14181e',1.4);
 g.save();bP(g,H);g.clip();g.globalAlpha=.25;g.fillStyle=c0;g.fillRect(-140,-40,280,80);g.globalAlpha=1;g.restore();
 for(let x=-94;x<104;x+=14)for(let r=0;r<6;r++){const y=-24+r*8,h=bH(x,r);if(h<.12){g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x,y,13,7);continue}   // stiva: container (qualche posto vuoto)
  const cc=CONT_COL[(h*CONT_COL.length*7|0)%CONT_COL.length];g.fillStyle=cc;g.fillRect(x,y,13,7);g.fillStyle='rgba(0,0,0,.25)';for(let u=x+2;u<x+13;u+=2.2)g.fillRect(u,y+.6,.7,5.8);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x,y,13,1.1)}
 bL(g,[[-98,-27.5],[106,-27.5]],'#c8ccd2',1.4);bL(g,[[-98,27.5],[106,27.5]],'#c8ccd2',1.4);   // binari della gru
 for(const cx of[-30,46]){bR(g,cx-3,-33,6,66,1,'#f2b705','#5a4300',1);g.fillStyle='#1d2229';for(let y=-30;y<30;y+=6)g.fillRect(cx-2.2,y,4.4,1);bR(g,cx-6,6,12,9,2,'#e0e3e8','#222',.8);g.fillStyle='#8fd3ff';g.fillRect(cx-4,8,8,3);bL(g,[[cx,15],[cx,22]],'#111',.8)}   // gru a portale con la cabina e il cavo
 bR(g,104,-24,20,48,3,'#3a4049','#111',1);g.fillStyle=c1;for(let y=-22;y<24;y+=8){g.beginPath();g.moveTo(106,y);g.lineTo(110,y);g.lineTo(106,y+4);g.fill()}   // castello di prua con strisce di pericolo
 bR(g,-128,-24,30,48,4,shade(c0,.1),'#14181e',1.2);bR(g,-124,-18,22,36,3,shade(c0,.35),'rgba(0,0,0,.4)',.8);g.fillStyle='#8fd3ff';g.fillRect(-104,-16,3,32);   // ponte di comando a poppa
 bC(g,-115,-8,5,'#d8dde3','#333',.8);bL(g,[[-115,-8],[-109,-12]],'#333',1);bL(g,[[-118,10],[-118,20]],'#cfd4db',1);bC(g,-118,20,1.3,'#ff3b3b');   // radar e antenna
 g.fillStyle=c1;g.fillRect(-128,-24,30,3);g.fillRect(-128,21,30,3);
 for(const y of[-21,-7,7,21])bEng(g,-133,y,3.4,'255,160,60');
 bNav(g,-126,130,26)}

// disegno 5: FORTEZZA VOLANTE — corazzata: scafo centrale a smussi, ali trapezoidali, due gondole motore a poppa, due torri trinate sulla dorsale, plancia esagonale, quattro torrette laterali
// (forma dal disegno di riferimento; corazza, piastre, bulloni, fasce, zebrature, plancia, lanciamissili, torrette e motori come la fortezza originale)
function blmFortress(g,c0,c1){g.lineJoin='miter';
 const HU=bMir([[116,-20.2],[104.2,-28],[-106.2,-28],[-116,-18.3]]),   // scafo centrale con prua e poppa smussate
  WI=s=>[[91,s*28],[46.3,s*49.9],[-43.8,s*49.9],[-43.8,s*28]],          // ali trapezoidali
  PO=s=>[-108.6,s>0?29.5:-49.9,63.3,20.4],                              // gondole dei motori (x, y, larghezza, altezza)
  GR=bGr(g,-52,52,['#8b929c','#4f5660','#22262c']),all=()=>{bP(g,HU);for(const s of[-1,1]){const W=WI(s);g.moveTo(W[0][0],W[0][1]);for(const p of W.slice(1))g.lineTo(p[0],p[1]);g.closePath();const[x,y,w,h]=PO(s);g.roundRect(x,y,w,h,5)}};
 // 1. gondole dei motori (sotto le ali e lo scafo)
 for(const s of[-1,1]){const[x,y,w,h]=PO(s);bR(g,x,y,w,h,5,GR,'#0e1014',1.6)}
 // 2. ali e scafo con la stessa corazza
 for(const s of[-1,1])bF(g,WI(s),GR,'#0e1014',1.6);
 bF(g,HU,GR,'#0e1014',1.6);
 g.save();all();g.clip();g.globalAlpha=.2;g.fillStyle=c0;g.fillRect(-130,-60,260,120);g.globalAlpha=1;   // tinta
  g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.9;
  bP(g,HU.map(p=>[p[0]*.9,p[1]*.72]));g.stroke();bP(g,HU.map(p=>[p[0]*.78,p[1]*.45]));g.stroke();   // piastre di corazza a strati sullo scafo
  for(const s of[-1,1]){bP(g,[[80,s*31],[44,s*46],[-40,s*46],[-40,s*31]]);g.stroke();for(const[x,y,w,h]of[PO(s)])bR(g,x+3,y+3,w-6,h-6,3,null,'rgba(0,0,0,.4)',.9)}   // piastre delle ali e delle gondole
  g.beginPath();for(let x=-100;x<110;x+=18){g.moveTo(x,-60);g.lineTo(x+10,60)}g.stroke();   // giunti diagonali
  g.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<70;i++){const x=-110+bH(i,1)*220,y=(bH(i,2)-.5)*100;g.fillRect(x,y,1,1)}   // bulloni
  for(const s of[-1,1]){g.fillStyle=c1;bP(g,[[40,s*47],[-40,s*47],[-40,s*43],[42.5,s*43]]);g.fill()}   // fasce sulle ali
 g.restore();
 bP(g,HU);g.strokeStyle='#0e1014';g.lineWidth=1.6;g.stroke();   // il bordo dello scafo resta sopra le ali
 for(const s of[-1,1]){g.fillStyle='#ffd23f';for(let x=-38;x<14;x+=8){g.beginPath();g.moveTo(x,s*36);g.lineTo(x+4,s*36);g.lineTo(x+1,s*32);g.lineTo(x-3,s*32);g.fill()}}   // zebrature di pericolo sulle ali
 // 3. poppa: la sezione bassa dello scafo fra le gondole (a punta verso prua)
 bL(g,[[-42.9,-28],[-55,-17.3],[-55,17.3],[-42.9,28]],'#0e1014',1.2);
 for(const s of[-1,1])bR(g,-94,s>0?27.9:-37.7,34,9.8,1.5,'#2a2f36','#0e1014',.8);   // prese d'aria fra scafo e gondole
 bR(g,-92,-8,24,16,2,'#2a2f36','#0e1014',.8);for(let i=0;i<4;i++)for(let j=0;j<2;j++)bC(g,-88+i*5,-2.5+j*5,1.6,'#11151a','#555',.5);   // lanciamissili verticali
 // 4. plancia esagonale (come la cittadella: due gradoni e la feritoia del ponte di comando)
 bF(g,[[-18.5,0],[-25,-8.3],[-41,-8.3],[-47.7,0],[-41,8.3],[-25,8.3]],'#3a4049','#0e1014',1.2);
 bF(g,[[-22,0],[-27,-5.4],[-39,-5.4],[-44,0],[-39,5.4],[-27,5.4]],'#4c535e','#0e1014',1);
 g.fillStyle='#ff6a3a';g.fillRect(-25,-4,2,8);g.fillStyle='rgba(255,106,58,.25)';g.fillRect(-27,-6,6,12);
 // 5. torrette: due torri trinate sulla dorsale con la base a pentagono, quattro binate sulle ali (canne verso prua)
 const tur=(x,y,r,a,n)=>{g.save();g.translate(x,y);g.rotate(a);for(let k=0;k<n;k++){const o=(k-(n-1)/2)*r*.55;bR(g,0,o-1,r*2.4,2,.5,'#15181d')}bC(g,0,0,r,'#5a616c','#0e1014',1);bC(g,-r*.2,0,r*.45,'#2a2f36');g.restore()};
 for(const x of[59.4,5.8]){bF(g,[[x+8,-7],[x+8,7],[x-4,11],[x-11,0],[x-4,-11]],'#3a4049','#0e1014',1.2);tur(x,0,8.5,0,3)}
 for(const s of[-1,1]){tur(44.8,s*39.2,5,0,2);tur(-28.2,s*39.2,5,0,2)}
 // 6. motori accesi: due per gondola e due a poppa dello scafo · luci rosse sulle ali e luci di posizione
 for(const s of[-1,1]){bEng(g,-110,s*35,3.4,'255,120,40');bEng(g,-110,s*44,3.4,'255,120,40');bEng(g,-117,s*8,3.4,'255,120,40')}
 for(const[x,y]of[[112,0],[10,-49],[10,49],[-112,0]]){bC(g,x,y,3,'#2a2f36','#0e1014',.8);bC(g,x,y,1.8,'#fff6d0')}   // lampade dei fari di ricerca
 for(const s of[-1,1])bC(g,0,s*48,1.8,'#ff2a2a');bNav(g,-40,117,48)}

// disegno 6: PORTAEREI VOLANTE — ponte di volo con pista obliqua, catapulte, cavi d'arresto, ascensori, isola di comando e caccia parcheggiati
function blmCarrier(g,c0,c1){g.lineJoin='miter';
 const HB=[[128,-10],[118,-30],[-108,-34],[-128,-22],[-128,22],[-108,34],[118,30],[128,10]];bF(g,HB,bGr(g,-34,34,['#7c838d','#4a5059','#262a30']),'#101318',1.4);   // scafo sotto il ponte
 g.save();bP(g,HB);g.clip();g.globalAlpha=.3;g.fillStyle=c0;g.fillRect(-130,-36,260,72);g.restore();
 const D=[[132,-8],[126,-26],[-100,-29],[-124,-18],[-124,18],[-64,30],[30,30],[104,44],[116,36],[124,8]];
 bF(g,D,'#353a42','#101318',1.2);   // ponte di volo (con il ponte obliquo a dritta)
 g.save();bP(g,D);g.clip();g.fillStyle='rgba(255,255,255,.04)';for(let i=0;i<60;i++)g.fillRect(-124+bH(i,3)*250,-30+bH(i,4)*72,6,1);   // segni di gomma
  g.strokeStyle='#f2f2f2';g.lineWidth=1.2;g.setLineDash([7,6]);bL(g,[[-112,-6],[124,-6]],'#f2f2f2',1.2);bL(g,[[-90,20],[110,38]],'#ffd23f',1.2);g.setLineDash([]);   // linee di mezzeria: pista dritta e pista obliqua
  bL(g,[[-112,-26],[124,-26]],'#f2f2f2',.8);bL(g,[[-118,14],[-64,27],[30,27]],'#f2f2f2',.8);
  for(const y of[-17,-11]){bL(g,[[40,y],[126,y]],'#9aa2ad',1.4);for(let x=44;x<124;x+=8)g.fillRect(x,y-1.5,1,3)}   // catapulte di prua
  for(let k=0;k<4;k++){const x=-96+k*7;bL(g,[[x,-22],[x+4,12]],'#c0c6cc',.8)}   // cavi d'arresto
  for(const[x,y]of[[-30,-20],[-2,12]]){g.strokeStyle='#ffd23f';g.lineWidth=1;g.strokeRect(x,y,16,12);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x+1,y+1,14,10)}   // ascensori
  g.fillStyle='rgba(255,255,255,.75)';g.font='bold 9px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('27',-106,-6);g.fillText('09',116,-6);g.restore();
 bR(g,-10,24,40,13,2,shade(c0,.15),'#101318',1.2);bR(g,-4,26,24,8,1.5,shade(c0,.4),'rgba(0,0,0,.35)',.8);g.fillStyle='#8fd3ff';g.fillRect(20,26,3,8);   // isola di comando
 bC(g,4,30,4,'#d8dde3','#222',.7);bL(g,[[4,30],[10,27]],'#222',.9);bL(g,[[-6,30],[-20,30]],'#cfd4db',.9);bC(g,-20,30,1.3,'#ff3b3b');g.fillStyle=c1;g.fillRect(-10,35,40,2);   // radar e albero
 const jet=(x,y,a,c)=>{g.save();g.translate(x,y);g.rotate(a);bF(g,[[9,0],[2,-1.6],[-1,-8],[-4,-8],[-3,-1.8],[-7,-1.8],[-9,-4.5],[-10,-4.5],[-9,0],[-10,4.5],[-9,4.5],[-7,1.8],[-3,1.8],[-4,8],[-1,8],[2,1.6]],c,'#111',.6);bR(g,2,-1,4,2,1,'#8fd3ff');g.restore()};   // caccia parcheggiati
 for(let i=0;i<5;i++)jet(-80+i*15,-19,-2.3,'#9ca4ae');for(let i=0;i<3;i++)jet(52+i*15,20+i*3,2.5,'#8a929c');jet(70,-14,0,'#b0b8c2');
 g.fillStyle=c1;bP(g,[[124,-26],[132,-8],[128,-8],[120,-26]]);g.fill();
 g.fillStyle='#4aa3ff';for(let x=-96;x<120;x+=9){g.fillRect(x,-28.5,1.3,1.3)}g.fillStyle="#7dff8a";for(let x=-90;x<30;x+=9)g.fillRect(x,28,1.3,1.3);   // luci di bordo pista
 for(const y of[-24,-8,8,24])bEng(g,-130,y,3.2,'110,200,255');
 bNav(g,-122,130,30)}

// disegno 7: NAVE SCIENTIFICA — grande anello abitato con raggi, nucleo luminoso, lunga trave di sensori con parabola di prua, telescopio e pannelli
function blmScience(g,c0,c1){g.lineJoin='round';const cx=-14;
 bL(g,[[cx,0],[112,0]],'#5a626e',5);for(let x=cx+60;x<104;x+=8){bL(g,[[x,-3.5],[x+4,3.5],[x+8,-3.5]],'#8a939e',.9)}   // trave reticolare di prua
 for(const x of[66,84])for(const s of[-1,1]){bR(g,x-3,s>0?4:-24,6,20,1,'#1b3a68','#0d1522',.7);g.strokeStyle='rgba(150,200,255,.5)';g.lineWidth=.5;g.beginPath();for(let y=6;y<24;y+=4){g.moveTo(x-3,s*y);g.lineTo(x+3,s*y)}g.stroke()}   // pannelli sulla trave
 g.save();g.translate(112,0);g.scale(.45,1);const pd=g.createRadialGradient(-4,-6,1,0,0,22);pd.addColorStop(0,'#ffffff');pd.addColorStop(.6,'#c4ccd6');pd.addColorStop(1,'#6a737e');bC(g,0,0,22,pd,'#2a2f36',2.2);g.restore();   // parabola di prua
 bL(g,[[112,0],[124,0]],'#cfd4db',1.2);bC(g,124,0,2,'#ff3b3b');
 bR(g,-108,-10,34,20,5,'#3c434d','#111',1);for(const y of[-5,5])bEng(g,-110,y,3.4,'190,120,255');   // modulo motori di poppa
 const R1=64,R2=46;g.beginPath();g.arc(cx,0,R1,0,TAU);g.arc(cx,0,R2,0,TAU,true);   // anello abitato
 const rg=g.createRadialGradient(cx-18,-22,8,cx,0,R1);rg.addColorStop(0,'#ffffff');rg.addColorStop(.55,c0);rg.addColorStop(1,shade(c0,-.55));g.fillStyle=rg;g.fill('evenodd');g.strokeStyle='#14181e';g.lineWidth=1.3;g.stroke();
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;for(let i=0;i<16;i++){const a=i*TAU/16;g.beginPath();g.moveTo(cx+Math.cos(a)*R2,Math.sin(a)*R2);g.lineTo(cx+Math.cos(a)*R1,Math.sin(a)*R1);g.stroke()}
 g.fillStyle='#ffe9a8';for(let i=0;i<48;i++){const a=i*TAU/48+.03;if(bH(i,7)<.3)continue;g.fillRect(cx+Math.cos(a)*(R1-5)-.7,Math.sin(a)*(R1-5)-.7,1.4,1.4)}   // finestre accese
 g.strokeStyle=c1;g.lineWidth=2;g.beginPath();g.arc(cx,0,(R1+R2)/2,0,TAU);g.stroke();
 for(let i=0;i<4;i++){const a=i*TAU/4+TAU/8;bL(g,[[cx+Math.cos(a)*16,Math.sin(a)*16],[cx+Math.cos(a)*R2,Math.sin(a)*R2]],'#626a76',4.5);bL(g,[[cx+Math.cos(a)*16,Math.sin(a)*16],[cx+Math.cos(a)*R2,Math.sin(a)*R2]],'rgba(120,235,255,.6)',1)}   // raggi con i condotti
 bC(g,cx,0,17,'#2a3038','#111',1.2);const cg=g.createRadialGradient(cx,0,0,cx,0,13);cg.addColorStop(0,'#ffffff');cg.addColorStop(.4,'#6ff2e8');cg.addColorStop(1,'rgba(40,140,200,.2)');bC(g,cx,0,13,cg);   // nucleo del reattore
 for(const a of[-.9,2.4]){const x=cx+Math.cos(a)*(R1+2),y=Math.sin(a)*(R1+2);bC(g,x,y,8,'#d8dde3','#222',1);bC(g,x,y,4,'#2a2f36')}   // telescopi sull'anello
 bR(g,cx-4,-R1-6,8,12,2,'#3a4049','#111',.8);bR(g,cx-4,R1-6,8,12,2,'#3a4049','#111',.8);   // moduli di attracco
 bNav(g,-108,124,8)}

// disegno 8: YACHT DI LUSSO — scafo a freccia con curve morbide e profili d'oro, grande tettoia di vetro, ponte in legno con piscina a sfioro, pinne a delta
function blmYacht(g,c0,c1){g.lineJoin='round';const gold='#d9b347';
 for(const s of[-1,1]){bF(g,[[-40,s*16],[-86,s*46],[-100,s*46],[-90,s*14]],bGr(g,s*14,s*46,[c1,shade(c1,-.4)]),gold,1.2);bL(g,[[-48,s*20],[-92,s*42]],'rgba(255,255,255,.35)',.8);bC(g,-100,s*46,1.8,s<0?'#ff3b3b':'#7dff8a')}   // pinne a delta
 const yp=()=>{g.beginPath();g.moveTo(110,0);g.bezierCurveTo(80,-10,40,-26,-30,-27);g.bezierCurveTo(-70,-27,-96,-20,-104,-10);g.lineTo(-104,10);g.bezierCurveTo(-96,20,-70,27,-30,27);g.bezierCurveTo(40,26,80,10,110,0);g.closePath()};
 yp();g.fillStyle=bHull(g,c0,-27,27,.3);g.fill();g.strokeStyle=gold;g.lineWidth=1.8;g.stroke();g.strokeStyle='#1a1d22';g.lineWidth=.6;g.stroke();
 g.save();yp();g.clip();g.strokeStyle=c1;g.lineWidth=2.4;g.beginPath();g.moveTo(108,0);g.bezierCurveTo(70,-14,10,-22,-104,-18);g.moveTo(108,0);g.bezierCurveTo(70,14,10,22,-104,18);g.stroke();g.restore();   // filetti colorati
 const cg=g.createLinearGradient(0,-16,0,16);cg.addColorStop(0,'#bfe6ff');cg.addColorStop(.3,'#1f4f7a');cg.addColorStop(1,'#08192a');
 g.beginPath();g.moveTo(86,0);g.bezierCurveTo(66,-6,34,-16,-6,-16);g.lineTo(-14,0);g.lineTo(-6,16);g.bezierCurveTo(34,16,66,6,86,0);g.closePath();g.fillStyle=cg;g.fill();g.strokeStyle=gold;g.lineWidth=1.2;g.stroke();   // tettoia di vetro
 g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;g.beginPath();g.moveTo(70,-3);g.bezierCurveTo(50,-9,26,-13,2,-13);g.stroke();for(const x of[10,30,50]){bL(g,[[x,-14+(x-10)*.12],[x,14-(x-10)*.12]],'rgba(217,179,71,.5)',.6)}
 bR(g,-70,-15,52,30,6,'#a87a4a','#6a4524',.8);g.strokeStyle='rgba(70,40,15,.35)';g.lineWidth=.5;g.beginPath();for(let y=-13;y<15;y+=2.4){g.moveTo(-68,y);g.lineTo(-20,y)}g.stroke();   // ponte in legno
 bR(g,-62,-9,24,18,3,'#e9f8ff');bR(g,-60,-7,20,14,2,'#28c6d8');g.fillStyle='rgba(255,255,255,.4)';g.fillRect(-58,-5,14,1.2);   // piscina a sfioro
 for(const y of[-12,10])for(const x of[-34,-28])bR(g,x,y,4.5,2.4,1,'#fff8e6');bC(g,-30,0,3,'#e74c3c');
 bC(g,-88,0,9,'#2b3038',gold,1);g.strokeStyle=gold;g.lineWidth=.8;bC(g,-88,0,5.5,null,gold,.8);   // piazzola dell'elicottero
 for(const y of[-6,6])bEng(g,-105,y,3,'255,110,210');
 g.fillStyle=gold;g.fillRect(98,-1,8,2);bC(g,110,0,1.6,'#ffffff')}

// disegno 9: NAVE MINERARIA — raffineria volante: trivella rotante e chele a prua, tramogge piene di minerale, nastro trasportatore, torri di raffinazione fumanti
function blmMiner(g,c0,c1){g.lineJoin='miter';const rust=shade('#8a5a3a',-.1);
 for(const s of[-1,1]){bF(g,[[92,s*10],[124,s*22],[128,s*14],[104,s*4]],'#5a5f66','#111',1);bF(g,[[124,s*22],[132,s*12],[128,s*8],[122,s*15]],'#ffb02e','#111',.8)}   // chele
 const H=[[100,-24],[-60,-30],[-108,-26],[-122,-14],[-122,16],[-104,30],[20,32],[100,26],[108,0]];
 bF(g,H,bGr(g,-30,32,['#a19583',rust,'#3a2e24']),'#120f0c',1.4);
 g.save();bP(g,H);g.clip();g.globalAlpha=.3;g.fillStyle=c0;g.fillRect(-130,-34,260,70);g.globalAlpha=1;
  g.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<40;i++){const x=-118+bH(i,9)*220,y=-28+bH(i,10)*58;g.beginPath();g.arc(x,y,1+bH(i,11)*3,0,TAU);g.fill()}   // ruggine e macchie
  g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.8;g.beginPath();for(let x=-110;x<100;x+=22){g.moveTo(x,-34);g.lineTo(x,34)}g.stroke();g.restore();
 g.save();g.translate(108,0);bC(g,0,0,13,'#3a3f46','#111',1.2);g.strokeStyle='#c7ccd3';g.lineWidth=2;for(let k=0;k<6;k++){g.beginPath();g.arc(0,0,9,k*TAU/6,k*TAU/6+.8);g.stroke()}bC(g,0,0,4,'#ffb02e','#111',.8);g.restore();   // trivella
 for(let i=0;i<4;i++){const x=-60+i*30;bR(g,x,-20,24,22,2,'#2a2520','#0d0b09',1.2);g.fillStyle='#1d1914';g.fillRect(x+2,-18,20,18);
  for(let k=0;k<26;k++){g.fillStyle=['#6b6159','#8a7d6e','#b0835a','#5e7a8a'][(bH(i*40+k,12)*4)|0];g.beginPath();g.arc(x+4+bH(i*40+k,13)*16,-15+bH(i*40+k,14)*13,1.1+bH(i*40+k,15)*1.4,0,TAU);g.fill()}}   // tramogge piene di minerale
 bR(g,-96,8,176,7,2,'#24282e','#0d0f12',.8);g.fillStyle='#55606a';for(let x=-94;x<80;x+=5)g.fillRect(x,9,2,5);   // nastro trasportatore
 for(let i=0;i<5;i++){const x=-84+i*36;g.fillStyle=['#6b6159','#b0835a','#8a7d6e'][i%3];g.fillRect(x,9.5,6,4)}
 for(const[x,y,r]of[[-90,-14,8],[-74,-18,6],[-100,10,6.5]]){bC(g,x,y,r,'#4a4f56','#111',1);bC(g,x,y,r*.6,'#1a1612');const fg=g.createRadialGradient(x,y,0,x,y,r*.6);fg.addColorStop(0,'rgba(255,200,90,.95)');fg.addColorStop(1,'rgba(255,90,20,0)');bC(g,x,y,r*.6,fg);   // torri di raffinazione
  g.fillStyle='rgba(60,55,50,.35)';bC(g,x-r*1.2,y-r*.3,r*.9,'rgba(60,55,50,.3)');bC(g,x-r*2,y-r*.6,r*1.1,'rgba(60,55,50,.18)')}   // fumo
 bL(g,[[-70,-26],[60,-26]],'#c9a227',2.2);bL(g,[[-70,-26],[-80,-6]],'#c9a227',2.2);bL(g,[[-108,22],[40,24]],'#8a939e',1.8);   // tubazioni
 g.save();g.translate(30,24);g.rotate(.7);bR(g,0,-2,34,4,1,'#ffb02e','#111',.8);bC(g,0,0,4,'#3a3f46','#111',.8);bL(g,[[34,0],[34,8]],'#111',.8);g.restore();   // braccio della gru laterale
 for(const s of[-1,1]){g.fillStyle='#ffd23f';for(let x=60;x<96;x+=8){g.beginPath();g.moveTo(x,s*24);g.lineTo(x+4,s*24);g.lineTo(x+1,s*20);g.lineTo(x-3,s*20);g.fill()}}
 g.fillStyle=c1;g.fillRect(-60,-30,8,6);g.fillRect(-60,24,8,6);
 for(const y of[-12,12])bEng(g,-124,y,4.4,'255,140,40');
 bNav(g,-118,112,26)}

// disegno 10: ARCA AGRICOLA — trave con grandi cupole di vetro piene di campi, frutteti e laghetti; serre laterali, serbatoi d'acqua, modulo di comando
function blmArk(g,c0,c1){g.lineJoin='round';
 for(const s of[-1,1])for(const x of[-56,2]){bL(g,[[x,0],[x,s*30]],'#5a626e',4);}
 bR(g,-122,-8,226,16,6,bGr(g,-8,8,['#d8dde3',c0,shade(c0,-.5)]),'#14181e',1.2);bL(g,[[-118,0],[100,0]],c1,1.6);   // trave centrale
 const dome=(x,y,r,k)=>{bC(g,x,y,r+2,'#8a939e','#14181e',1.2);g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();g.fillStyle='#4f8a3a';g.fillRect(x-r,y-r,2*r,2*r);   // cupola: campi coltivati
  const fc=['#7fb04a','#c9b24a','#3f7a32','#9ccf5a','#b07a3a'];for(let i=-3;i<3;i++){g.fillStyle=fc[(i+3+k)%fc.length];g.save();g.translate(x,y);g.rotate(k*.6);g.fillRect(i*r/3,-r,r/3,2*r);g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=.5;g.beginPath();for(let v=-r;v<r;v+=2.5){g.moveTo(i*r/3,v);g.lineTo(i*r/3+r/3,v)}g.stroke();g.restore()}
  if(k%2){const lg=g.createRadialGradient(x+r*.2,y+r*.15,0,x+r*.2,y+r*.15,r*.35);lg.addColorStop(0,'#7fd6ff');lg.addColorStop(1,'#2a6ea0');g.fillStyle=lg;g.beginPath();g.ellipse(x+r*.2,y+r*.15,r*.35,r*.25,.4,0,TAU);g.fill()}   // laghetto
  for(let i=0;i<r/2.4;i++){const a=bH(i+k*30,16)*TAU,d=bH(i+k*30,17)*r*.85;bC(g,x+Math.cos(a)*d,y+Math.sin(a)*d,1.6+bH(i,18)*1.6,['#2f6a2a','#3f8a36','#1f5420'][i%3])}   // alberi
  g.restore();const gl=g.createRadialGradient(x-r*.4,y-r*.4,0,x,y,r);gl.addColorStop(0,'rgba(255,255,255,.55)');gl.addColorStop(.5,'rgba(190,235,255,.12)');gl.addColorStop(1,'rgba(150,210,255,.3)');bC(g,x,y,r,gl,'rgba(200,240,255,.7)',1);
  g.strokeStyle='rgba(220,245,255,.35)';g.lineWidth=.6;for(let i=1;i<4;i++){g.beginPath();g.arc(x,y,r*i/4,0,TAU);g.stroke()}for(let i=0;i<6;i++){const a=i*TAU/6;bL(g,[[x,y],[x+Math.cos(a)*r,y+Math.sin(a)*r]],'rgba(220,245,255,.3)',.6)}};   // telaio geodetico
 dome(-84,0,24,0);dome(-30,0,26,1);dome(24,0,24,2);dome(66,0,15,3);for(const s of[-1,1]){dome(-56,s*32,11,4);dome(2,s*32,11,5)}
 for(const x of[-108,-100])for(const s of[-1,1]){const tg=g.createRadialGradient(x-2,s*14-2,0,x,s*14,6);tg.addColorStop(0,'#ffffff');tg.addColorStop(.5,'#5fb0e0');tg.addColorStop(1,'#1d4f73');bC(g,x,s*14,6,tg,'#14181e',.8)}   // serbatoi d'acqua
 bF(g,[[118,0],[110,-10],[92,-12],[86,0],[92,12],[110,10]],shade(c0,.2),'#14181e',1.2);g.fillStyle='#8fd3ff';g.fillRect(104,-6,6,12);   // modulo di comando
 for(const y of[-5,5])bEng(g,-124,y,3.4,'140,255,160');
 bNav(g,-120,118,8)}

// disegno 11: NAVE CASINÒ — lente ovale scura con neon, grande roulette sotto la cupola, cartelloni olografici, file di luci, motori rosa
function blmCasino(g,c0,c1){g.lineJoin='round';
 for(const s of[-1,1]){g.save();g.translate(-6,s*40);g.rotate(s*.08);bR(g,-28,-6,56,12,2,'#14101e','#ff3ad8',1.2);const bb=g.createLinearGradient(-26,0,26,0);bb.addColorStop(0,'rgba(60,220,255,.85)');bb.addColorStop(1,'rgba(255,60,200,.85)');bR(g,-26,-4,52,8,1.5,bb);
  g.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<9;i++){const h=bH(i,20+s);g.fillRect(-23+i*5.4,-2.5,3.2,h<.5?5:3)}g.restore()}   // cartelloni olografici
 const L=()=>{g.beginPath();g.ellipse(0,0,104,40,0,0,TAU)};
 L();const lg=g.createRadialGradient(-20,-18,6,0,0,104);lg.addColorStop(0,shade(c0,-.25));lg.addColorStop(.6,'#2a2040');lg.addColorStop(1,'#120c1e');g.fillStyle=lg;g.fill();g.strokeStyle='#05030a';g.lineWidth=1.4;g.stroke();
 g.save();L();g.clip();g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=1;for(let k=1;k<5;k++){g.beginPath();g.ellipse(0,0,104*k/5,40*k/5,0,0,TAU);g.stroke()}g.restore();
 for(const[rx,ry,c]of[[98,35,'255,58,216'],[80,29,'60,220,255']]){g.strokeStyle='rgba('+c+',.28)';g.lineWidth=5;g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.stroke();g.strokeStyle='rgba('+c+',1)';g.lineWidth=1.4;g.stroke()}   // anelli al neon
 const NL=['#ff3ad8','#3cdcff','#ffe14d','#7dff8a'];for(let i=0;i<40;i++){const a=i*TAU/40;bC(g,Math.cos(a)*92,Math.sin(a)*32.5,1.2,NL[i%4])}   // luci a festone
 for(const s of[-1,1])bR(g,-60,s>0?10:-16,30,6,2,'#1c1428','rgba(255,225,77,.9)',.8);
 g.save();g.translate(4,0);bC(g,0,0,25,'#1a1424','#d9b347',2);for(let i=0;i<24;i++){g.fillStyle=i==0?'#1f9a4a':i%2?'#c0262f':'#15131a';g.beginPath();g.moveTo(0,0);g.arc(0,0,22,i*TAU/24,(i+1)*TAU/24);g.closePath();g.fill()}   // roulette sotto la cupola
 bC(g,0,0,13,'#5a3a1e','#d9b347',1.2);for(let i=0;i<4;i++){const a=i*TAU/4;bL(g,[[0,0],[Math.cos(a)*10,Math.sin(a)*10]],'#d9b347',1.4)}bC(g,0,0,3,'#ffe9a0');bC(g,15,-11,1.5,'#ffffff');
 const gl=g.createRadialGradient(-8,-8,0,0,0,25);gl.addColorStop(0,'rgba(255,255,255,.45)');gl.addColorStop(.6,'rgba(200,170,255,.08)');gl.addColorStop(1,'rgba(160,120,255,.25)');bC(g,0,0,25,gl);g.restore();   // cupola di vetro
 bF(g,[[104,0],[90,-9],[76,-8],[74,0],[76,8],[90,9]],'#120c1e','#ff3ad8',1);g.fillStyle='#8fd3ff';g.fillRect(84,-4,6,8);   // ponte di prua
 for(const s of[-1,1]){bL(g,[[50,s*14],[66,s*24]],'#c9cdd3',.8);bC(g,66,s*24,1.5,'#ffe14d')}   // antenne
 g.fillStyle=c1;g.fillRect(-100,-3,14,6);
 for(const y of[-14,0,14])bEng(g,-104,y,3.4,'255,70,200');
 bNav(g,-96,106,26)}
// SOTTOMARINO (solo Fondale marino, al posto di tutti i dirigibili): scafo a sigaro, passerella con portelli e celle di lancio, torretta con timoni e periscopi, timoni a croce ed elica intubata
function blmSub(g,c0,c1){g.lineJoin='round';if(c1[0]!=='#')c1='#'+c1.match(/\d+/g).slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join('');const K='#0c0f12',hull=()=>{g.beginPath();g.moveTo(128,0);g.bezierCurveTo(127,-13,110,-20,84,-20);g.lineTo(-52,-20);g.bezierCurveTo(-84,-19,-104,-11,-118,-5);g.lineTo(-118,5);g.bezierCurveTo(-104,11,-84,19,-52,20);g.lineTo(84,20);g.bezierCurveTo(110,20,127,13,128,0);g.closePath()};
 for(const s of[-1,1])bF(g,[[-84,s*12],[-98,s*29],[-111,s*29],[-108,s*7]],bGr(g,-29,29,[shade(c1,.2),c1,shade(c1,-.45)]),K,1.1);   // timoni orizzontali di coda
 g.fillStyle='rgba(190,235,255,.3)';g.beginPath();g.ellipse(-124,0,3.5,13,0,0,TAU);g.fill();bL(g,[[-119,-13],[-119,13]],'#2a3138',2.6);bL(g,[[-124,-12],[-124,12]],'#c8a24a',2.4);bL(g,[[-126,-6],[-122,6]],'#e8cc7a',1.4);   // elica
 bR(g,-129,-15.5,11,3.4,1.2,'#3a424a',K,.8);bR(g,-129,12.1,11,3.4,1.2,'#3a424a',K,.8);   // anello dell'elica
 hull();g.fillStyle=bGr(g,-20,20,[shade(c0,-.3),shade(c0,.12),c0,shade(c0,-.2),shade(c0,-.6)]);g.fill();
 g.save();hull();g.clip();g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=.8;g.beginPath();for(let x=-100;x<112;x+=14){g.moveTo(x,-21);g.lineTo(x,21)}g.stroke();   // anelli delle sezioni
  g.fillStyle=c1;g.fillRect(-122,-16.5,250,2.6);g.fillRect(-122,13.9,250,2.6);g.fillRect(92,-21,5,42);g.fillRect(-76,-21,5,42);   // strisce colorate
  const n=g.createRadialGradient(116,-6,1,112,0,24);n.addColorStop(0,'rgba(255,255,255,.45)');n.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=n;g.fillRect(86,-21,44,42);g.restore();   // riflesso di prua
 hull();g.strokeStyle=K;g.lineWidth=1.5;g.stroke();
 bWin(g,-46,84,-11.8,8,3,2,'#bff3ff');bWin(g,-46,84,11.8,8,3,2,'#bff3ff');   // oblò
 bR(g,-72,-7.5,172,15,5,'#20262c',K,.9);g.fillStyle='rgba(255,255,255,.07)';for(let x=-68;x<97;x+=3)g.fillRect(x,-6.5,1,13);   // passerella antiscivolo
 for(let i=0;i<5;i++)for(const s of[-1,1])bC(g,-66+i*7,s*3.4,2.5,'#39424b',K,.7);   // celle di lancio
 for(const x of[-18,17,94]){bC(g,x,0,4,'#39424b',K,.8);bC(g,x-1,-1,1.1,'rgba(255,255,255,.35)')}   // portelli
 for(const s of[-1,1])bF(g,[[72,s*7],[69,s*25],[60,s*25],[56,s*7]],shade(c1,s<0?.1:-.3),K,1);   // timoni di torretta
 const sail=(dx,dy)=>{g.beginPath();g.moveTo(90+dx,dy);g.bezierCurveTo(80+dx,-12+dy,52+dx,-11+dy,42+dx,dy);g.bezierCurveTo(52+dx,11+dy,80+dx,12+dy,90+dx,dy);g.closePath()};
 sail(3,4);g.fillStyle='rgba(0,0,0,.4)';g.fill();sail(0,0);g.fillStyle=bGr(g,-10,10,[shade(c0,.35),c0,shade(c0,-.5)]);g.fill();g.strokeStyle=K;g.lineWidth=1.2;g.stroke();   // torretta
 g.fillStyle='#8fd3ff';g.beginPath();g.ellipse(80,0,4,5,0,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=.8;g.stroke();   // plancia
 for(const[x,y,r]of[[68,-2,2.2],[61,2,1.9],[54,-1,1.6]]){bC(g,x+1.5,y+1.5,r,'rgba(0,0,0,.45)');bC(g,x,y,r,'#59636d',K,.6)}   // periscopi e antenne
 bR(g,-117,-1.8,30,3.6,1.6,shade(c1,-.1),K,.9);   // timone verticale
 for(const s of[-1,1]){bC(g,117,s*8,2.6,'#fff6c8',K,.7);bGlow(118,s*8,2.2,'255,244,200');bGlow(-125,s*13.8,2,'110,220,255')}   // fari di prua, luci dell'elica
 bNav(g,-104,127,28)}
// catalogo: indice del sottomarino in BLM_D (dopo i 12 dirigibili) · blmSea: siamo sul Fondale marino?
const BLM_SUB=12,blmSea=()=>typeof thExt==='function'&&thExt()==='sea';
// ===== catalogo dei dirigibili: disegno, ingombro per i colpi (ellisse: semilunghezza L, semilarghezza Wd), immagine (iw×ih), fari di ricerca (punti sotto lo scafo) =====
// 0..2 i tre classici sci-fi (corazzato, doppio scafo, trimarano) · dal 3 i grandi con un tema ciascuno
const BLM_D=[   // iw: +24 rispetto a prima, spazio per il bagliore dei motori a poppa
 {a:blmArt1,   L:66, Wd:20,iw:174,ih:64, sl:[[30,0],[-30,0]]},
 {a:blmArt2,   L:68, Wd:27,iw:174,ih:64, sl:[[20,-15],[20,15]]},
 {a:blmArt8,   L:70, Wd:28,iw:174,ih:64, sl:[[40,0],[-20,-22],[-20,22]]},
 {a:blmCruise, L:124,Wd:34,iw:286,ih:84, sl:[[80,0],[-30,-24],[-30,24]]},             // nave da crociera
 {a:blmCargo,  L:130,Wd:31,iw:300,ih:80, sl:[[100,0],[-110,0]]},                       // nave cargo
 {a:blmFortress,L:117,Wd:50,iw:272,ih:124,sl:[[112,0],[10,-49],[10,49],[-112,0]]},     // fortezza volante (corazzata): fari sui bordi, fuori dallo scafo largo
 {a:blmCarrier,L:128,Wd:36,iw:296,ih:100,sl:[[110,-16],[-100,-20],[0,30]]},           // portaerei volante
 {a:blmScience,L:110,Wd:60,iw:272,ih:140,sl:[[100,0],[-14,-55],[-14,55]]},            // nave scientifica
 {a:blmYacht,  L:106,Wd:30,iw:250,ih:100,sl:[[60,0],[-80,0]]},                         // yacht di lusso
 {a:blmMiner,  L:126,Wd:32,iw:292,ih:108, sl:[[110,0],[-20,-26],[-20,26]]},             // nave mineraria
 {a:blmArk,    L:122,Wd:42,iw:280,ih:96, sl:[[90,0],[-30,-32],[-30,32]]},             // arca agricola
 {a:blmCasino, L:104,Wd:42,iw:246,ih:104,sl:[[60,-20],[60,20],[-60,-20],[-60,20]]},   // nave casinò
 {a:blmSub,   L:128,Wd:24,iw:290,ih:80, sl:[[116,0],[10,-18],[10,18],[-90,0]]}];   // sottomarino (BLM_SUB): solo Fondale marino
const BLM_VAR=BLM_SUB,BLMD=b=>BLM_D[b.v|0]||BLM_D[0];
const BLMS=[],BLM_OS=2;
// motori a energia: bagliore additivo grande e luminoso sopra ogni ugello, aggiunto dopo la tinta del crepuscolo (di notte non si scuriscono) · fatto una volta nell'immagine pronta
const BLM_GLOW=3.4;   // raggio del bagliore rispetto all'ugello
function blmGlowDraw(g,E){g.save();g.globalCompositeOperation='lighter';for(const[x,y,r,col]of E){const R=r*BLM_GLOW,e=g.createRadialGradient(x,y,0,x,y,R);
  e.addColorStop(0,'rgba(255,255,255,1)');e.addColorStop(.16,'rgba('+col+',.95)');e.addColorStop(.45,'rgba('+col+',.4)');e.addColorStop(1,'rgba('+col+',0)');g.fillStyle=e;g.beginPath();g.arc(x,y,R,0,TAU);g.fill()}g.restore()}
function blmMake(v,c0,c1){const D=BLM_D[v],mk=()=>{const q=document.createElement('canvas');q.width=D.iw*BLM_OS;q.height=D.ih*BLM_OS;return q};
 const im=mk(),g=im.getContext('2d');g.setTransform(BLM_OS,0,0,BLM_OS,D.iw*BLM_OS/2,D.ih*BLM_OS/2);BENG=[];D.a(g,c0,c1);const EN=BENG;BENG=null;const dk=duskOn();
 const sh=mk(),h=sh.getContext('2d');h.drawImage(im,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#000';h.fillRect(0,0,sh.width,sh.height);
 if(dk){duskTint(im,[.5,.56,.7]);g.globalCompositeOperation='source-atop';for(let i=0;i<Math.round(D.L*.5);i++){const a=i*2.4,d=Math.sqrt(hs(i,7,55))*.86;g.fillStyle=hs(i,3,55)<.7?'#ffd08a':'#9be8ff';g.fillRect(Math.round(Math.cos(a)*d*D.L/5)*5-1.5,Math.round(Math.sin(a)*d*D.Wd/5)*5-.8,3,1.6)}g.globalCompositeOperation='source-over'}   // crepuscolo: scafo scuro, oblò accesi
 blmGlowDraw(g,EN);
 return{im,sh,wh:null,D,v,c0,c1,dk}}
// immagine dello scafo senza il bagliore dei motori (per il relitto): ridisegnata una volta sola quando serve
function blmBase(s){if(s.b0)return s.b0;const D=s.D,q=document.createElement('canvas');q.width=D.iw*BLM_OS;q.height=D.ih*BLM_OS;const g=q.getContext('2d');
 g.setTransform(BLM_OS,0,0,BLM_OS,D.iw*BLM_OS/2,D.ih*BLM_OS/2);D.a(g,s.c0,s.c1);if(s.dk)duskTint(q,[.5,.56,.7]);return s.b0=q}
function blmSpr(c,v){v=v|0;const key=c*BLM_D.length+v+(duskOn()?1e4*(1+(M.th|0)):0);return BLMS[key]||(BLMS[key]=blmMake(v,BLM_COLS[c][0],BLM_COLS[c][1]))}
// dirigibile NEMICO (unità UK_BLIMP, disegnata da blimpBody in AGart.js): uno dei modelli di BLM_ENEMY, scelto dall'id dell'unità (uguale su host e client, niente dati in rete),
// nel colore della fazione, della stessa misura del civile; i colpi lo prendono su tutta la sagoma (blmEnR)
const BLM_ENEMY=[0,1,2,5,6,9],BLMSE=new Map();   // corazzato, doppio scafo, trimarano, fortezza volante, portaerei volante, nave mineraria
const blmWk=t=>t.bv!=null?{v:t.bv,c:t.bc,i:t.bi}:BLM_WK[t.id];   // dirigibile civile armato: modello e colori del civile
const blmEnV=t=>{const w=blmWk(t);return w?w.v:blmSea()?BLM_SUB:BLM_ENEMY[((t.id|0)*7919>>>0)%BLM_ENEMY.length]},blmEnemyD=t=>BLM_D[blmEnV(t)];
function blmEnemySpr(t,c){const w=blmWk(t),v=blmEnV(t),c0=w?BLM_COLS[w.c][0]:c,c1=w?BLM_COLS[w.c][1]:shade(c,-.35),key=v+'|'+c0+'|'+c1+(duskOn()?'|c'+(M.th|0):'');let s=BLMSE.get(key);
 if(!s){s=blmMake(v,c0,c1);s.k=1;BLMSE.set(key,s)}return s}   // stessa misura del dirigibile civile dello stesso modello
// ingombro del dirigibile nemico: la stessa ellisse del modello civile (BLM_D: semilunghezza L lungo il muso, semilarghezza Wd).
// Raggio dell'ellisse nella direzione del punto (x,y); senza punto, la media dei due semiassi (linee di vista, mirino dei missili)
function blmEnR(t,x,y){const D=blmEnemyD(t);if(x==null)return(D.L+D.Wd)/2;const a=Math.atan2(y-t.y,x-t.x)-(t.h||0),c=Math.cos(a)/D.L,s=Math.sin(a)/D.Wd;return 1/Math.sqrt(c*c+s*s)}
// sagoma bianca per il lampo quando viene colpito: creata solo al primo colpo
function blmWh(s){if(s.wh)return s.wh;const q=document.createElement('canvas');q.width=s.im.width;q.height=s.im.height;const h=q.getContext('2d');h.drawImage(s.im,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#fff';h.fillRect(0,0,q.width,q.height);return s.wh=q}
// ===== FARI DI RICERCA (solo grafica locale): dai punti sotto lo scafo un fascio scende a terra, dove fa una macchia di luce colorata.
// Ogni faro ha il suo colore e ruota piano avanti e indietro di circa 180° (onda lenta). Due immagini pronte per colore (fascio e macchia): ogni faro costa due drawImage
const BLM_SLC=['255,244,210','120,220,255','255,120,210','150,255,150','255,200,90','190,150,255','255,90,90'];
const BLMSL={};
function blmSlSpr(col){let s=BLMSL[col];if(s)return s;
 const p=document.createElement('canvas');p.width=p.height=96;let g=p.getContext('2d'),gr=g.createRadialGradient(48,48,0,48,48,48);
 gr.addColorStop(0,'rgba('+col+',.9)');gr.addColorStop(.45,'rgba('+col+',.45)');gr.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gr;g.fillRect(0,0,96,96);   // macchia a terra
 const b=document.createElement('canvas');b.width=128;b.height=64;g=b.getContext('2d');gr=g.createLinearGradient(0,0,128,0);gr.addColorStop(0,'rgba('+col+',.55)');gr.addColorStop(1,'rgba('+col+',.08)');
 g.fillStyle=gr;g.beginPath();g.moveTo(0,30);g.lineTo(128,0);g.lineTo(128,64);g.lineTo(0,34);g.closePath();g.fill();   // fascio (si allarga verso la macchia)
 return BLMSL[col]={p,b}}
// fari di un dirigibile: creati una volta (colore, verso di riposo, velocità, fase, distanza) da numeri fissi dell'indice, uguali per tutti
function blmSlInit(b,i,D0){const D=D0||BLMD(b);b.sl=D.sl.map((q,k)=>{const h=j=>bH(i*13+k,j+40);
 return{x:q[0],y:q[1],c:BLM_SLC[(h(1)*BLM_SLC.length)|0],a0:q[1]?Math.sign(q[1])*Math.PI/2:(q[0]>0?0:Math.PI),w:.1+h(2)*.12,ph:h(3)*TAU,d:70+h(4)*60,r:30+h(5)*16}})}
const BLM_SH=[60,78];   // spostamento dell'ombra (il dirigibile vola alto): i fari colpiscono il terreno da lì
function blmSlDraw(b,i,a,now,D){if(!b.sl)blmSlInit(b,i,D);const c=Math.cos(b.h),s=Math.sin(b.h),day=duskOn()?1:.55;b.lp=[];
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const L of b.sl){const ax=b.x+L.x*c-L.y*s,ay=b.y+L.x*s+L.y*c,an=b.h+L.a0+Math.sin(now*L.w+L.ph)*Math.PI/2,   // ±90°: ampia rotazione lenta
   px=ax+BLM_SH[0]*.85+Math.cos(an)*L.d,py=ay+BLM_SH[1]*.85+Math.sin(an)*L.d,dx=px-ax,dy=py-ay,len=Math.hypot(dx,dy),S=blmSlSpr(L.c);
  if(M.th==8&&xVoid(px,py,0))continue;   // stazione orbitale: nel vuoto il faro non trova niente da illuminare
  ctx.globalAlpha=a*.5*day;ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(dy,dx));ctx.drawImage(S.b,0,-L.r,len,L.r*2);ctx.restore();   // fascio
  ctx.globalAlpha=a*.75*day;ctx.drawImage(S.p,px-L.r,py-L.r,L.r*2,L.r*2);   // macchia di luce
  b.lp.push([px,py,L.r,L.c])}
 ctx.restore()}
// fari del dirigibile armato (unità UK_BLIMP, da blimpBody in AGart.js): gli stessi del modello; il civile che si arma tiene i suoi (stesso indice: stessi colori e movimenti)
function blmSlUnit(t){const w=blmWk(t);blmSlDraw(t,w&&w.i!=null?w.i:(t.id|0),ctx.globalAlpha,performance.now()/1000,blmEnemyD(t))}
function blmDraw(ldt){if(!BLM.n)return;const VW=W/zoom,VH=H/zoom,x0=camX-300,y0=camY-300,x1=camX+VW+300,y1=camY+VH+300,now=performance.now()/1000;
 for(let i=0;i<BLM.n;i++){const b=BLM.L[i];b.lp=null;if(b.d)continue;const sx=b.x+BLM_SH[0],sy=b.y+BLM_SH[1],inB=b.x>x0&&b.x<x1&&b.y>y0&&b.y<y1,inS=sx>x0&&sx<x1&&sy>y0&&sy<y1;if(!inB&&!inS)continue;
  const tg=seen(b.x,b.y,true)?1:0;b.va+=(tg-b.va)*Math.min(1,10*ldt);const a=b.va;if(a<.03)continue;const s=blmSpr(b.c,b.v),D=s.D,hw=D.iw/2,hh=D.ih/2;
  if(!(M.th==8&&xVoid(sx,sy,0))){ctx.save();ctx.translate(sx,sy);ctx.rotate(b.h);ctx.globalAlpha=a*.22;ctx.drawImage(s.sh,-hw,-hh,D.iw,D.ih);ctx.restore()}   // ombra a terra, lontana: vola alto (nella stazione orbitale non sul vuoto)
  blmSlDraw(b,i,a,now);   // fari di ricerca: sotto lo scafo
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.h);ctx.globalAlpha=a;ctx.drawImage(s.im,-hw,-hh,D.iw,D.ih);
  if(b.dm>0){ctx.globalAlpha=a*Math.min(1,b.dm*3)*.8;ctx.drawImage(blmWh(s),-hw,-hh,D.iw,D.ih)}   // lampo quando viene colpito (sagoma bianca)
  ctx.restore()}
 ctx.globalAlpha=1}
// ===== RELITTI: il dirigibile abbattuto (civile o nemico) lascia a terra il suo scafo bruciato e spezzato in tre tronconi, in grandezza naturale · solo grafica locale, niente rete =====
// l'immagine si ricava dal disegno del modello, una volta sola per modello e colore (s.wk): in gioco costa un drawImage per relitto a schermo
const BLM_RK=[],BLM_RK_MAX=12,BLM_RKM=44;   // relitti a terra {im,x,y,a,w,h} · quanti al massimo (i più vecchi spariscono) · margine dell'immagine attorno allo scafo (px)
function blmWkImg(s){if(s.wk)return s.wk;const D=s.D,Q=1.5,w=D.iw+2*BLM_RKM,h=D.ih+2*BLM_RKM,R=rng(911+BLM_D.indexOf(D)*17),
  mk=()=>{const c=document.createElement('canvas');c.width=Math.ceil(w*Q);c.height=Math.ceil(h*Q);const g=c.getContext('2d');g.setTransform(Q,0,0,Q,c.width/2,c.height/2);return g},
  poly=(g,x,y,rx,ry)=>{const n=9,a0=R()*TAU;g.beginPath();for(let i=0;i<n;i++){const t=a0+i/n*TAU,f=.65+R()*.55;g.lineTo(x+Math.cos(t)*rx*f,y+Math.sin(t)*ry*f)}g.closePath()},
  px=()=>(R()*2-1)*D.L*.9,py=()=>(R()*2-1)*D.Wd*.8,hw=D.iw/2,hh=D.ih/2;
 // ossatura annerita: si vede dagli squarci
 const A=mk();A.drawImage(s.sh,-hw,-hh,D.iw,D.ih);A.globalCompositeOperation='source-atop';A.fillStyle='#100e0d';A.fillRect(-hw,-hh,D.iw,D.ih);
 A.strokeStyle='#74777c';A.lineWidth=1.6;A.beginPath();for(let x=-hw;x<hw;x+=9){const k=(R()-.5)*3;A.moveTo(x+k,-hh);A.lineTo(x-k,hh)}A.stroke();
 A.strokeStyle='#8a7c6c';A.lineWidth=1.3;A.beginPath();for(let y=-D.Wd;y<=D.Wd;y+=D.Wd/3){A.moveTo(-hw,y);A.lineTo(hw,y)}A.stroke();
 // rivestimento bruciato, con macchie di fuliggine e ruggine, e squarci
 const B=mk();B.drawImage(blmBase(s),-hw,-hh,D.iw,D.ih);B.globalCompositeOperation='source-atop';B.fillStyle='rgba(24,21,19,.72)';B.fillRect(-hw,-hh,D.iw,D.ih);
 for(let i=0;i<26;i++){B.fillStyle=i%4==0?'rgba(112,62,30,.4)':i%4==1?'rgba(120,114,106,.2)':'rgba(6,5,4,.5)';poly(B,px(),py(),6+R()*16,4+R()*9);B.fill()}
 for(let i=0,n=Math.round(D.L/13);i<n;i++){poly(B,px(),py(),6+R()*13,4+R()*D.Wd*.28);B.globalCompositeOperation='destination-out';B.fill();B.globalCompositeOperation='source-atop';B.strokeStyle='rgba(4,3,3,.9)';B.lineWidth=2.4;B.stroke()}
 A.globalCompositeOperation='source-over';A.drawImage(B.canvas,-w/2,-h/2,w,h);
 // immagine finale: terra bruciata e olio, poi tre tronconi spezzati e rottami sparsi
 const g=mk();g.save();g.scale(w/2,h/2);const so=g.createRadialGradient(0,0,.15,0,0,1);so.addColorStop(0,'rgba(10,8,6,.6)');so.addColorStop(.6,'rgba(12,10,8,.28)');so.addColorStop(1,'rgba(12,10,8,0)');g.fillStyle=so;g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore();
 for(let i=0;i<7;i++){g.fillStyle=i%2?'rgba(16,13,10,.75)':'rgba(8,7,6,.8)';poly(g,px(),(R()*2-1)*(D.Wd+8),12+R()*18,7+R()*9);g.fill()}
 const cut=x=>{const p=[];for(let i=0;i<=8;i++)p.push([x+(R()-.5)*16,-h/2+h*i/8]);return p},c1=cut(-D.L*(.28+R()*.1)),c2=cut(D.L*(.28+R()*.12)),
  part=(l,r,dx,dy,a,ox)=>{g.save();g.translate(dx+ox,dy);g.rotate(a);g.translate(-ox,0);g.beginPath();for(const p of l)g.lineTo(p[0],p[1]);for(const p of r.slice().reverse())g.lineTo(p[0],p[1]);g.closePath();g.clip();
   g.globalAlpha=.5;g.drawImage(s.sh,-hw+4,-hh+6,D.iw,D.ih);g.globalAlpha=1;g.drawImage(A.canvas,-w/2,-h/2,w,h);g.restore()},E=[[-w/2,-h/2],[-w/2,h/2]],F=[[w/2,-h/2],[w/2,h/2]],sg=R()<.5?1:-1;
 part(c1,c2,0,0,0,0);part(E,c1,-9,sg*5,sg*-.1,-D.L*.6);part(c2,F,9,sg*6,sg*.13,D.L*.6);
 for(let i=0;i<22;i++){const t=R()*TAU,f=.8+R()*.45;carcChunk(g,R,Math.cos(t)*(D.L+4)*f*.95,Math.sin(t)*(D.Wd+12)*f,2+R()*5,1.5+R()*3,R()*TAU,i%3?'#33353a':'#4a3a2c','#0b0a09')}   // rottami
 for(let i=0;i<8;i++)carcStick(g,R,px(),(R()*2-1)*(D.Wd+10),8+R()*12,1.6,R()*TAU,'#45484d','#0b0a09');   // travi strappate
 return s.wk={im:g.canvas,w,h,hull:A.canvas}}   // hull: scafo bruciato ancora intero (per la caduta, blfStart)
// posa il relitto in (x,y) · ex: verso esatto (chi arriva dalla caduta) · false se lì c'è acqua o vuoto (affonda o si perde: nessun relitto)
function blmWreck(s,x,y,a,ex){if(inWater(x,y,0)||(M.th==8&&xVoid(x,y,0)))return false;const k=blmWkImg(s);craterAdd(x,y,s.D.L*.5);
 BLM_RK.push({im:k.im,x,y,a:ex?a:a+(Math.random()-.5)*.3,w:k.w,h:k.h});if(BLM_RK.length>BLM_RK_MAX)BLM_RK.shift();return true}
// dirigibile nemico (o civile armato) abbattuto: il relitto cade dove stava la sua ombra
function blmWreckU(u){const c=u.sec?(G.alCi!=null?COLS[G.alCi][0]:'#2aa6d9'):(G.mode!=1&&G.aiCi!=null)?COLS[G.aiCi][0]:'#33496b';return blmWreck(blmEnemySpr(u,c),u.x+26,u.y+34,u.h||0)}   // stesso colore di blimpBody
function blmRkDraw(VW,VH){for(const r of BLM_RK){const m=r.w*.6;if(r.x<camX-m||r.x>camX+VW+m||r.y<camY-m||r.y>camY+VH+m)continue;
 ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.a);ctx.drawImage(r.im,-r.w/2,-r.h/2,r.w,r.h);ctx.restore()}}
// ===== CADUTA: il dirigibile abbattuto (nemico, alleato, civile) non sparisce più in uno scoppio, precipita fino alla sua ombra e lì diventa il relitto · solo grafica locale: niente rete, nessun danno, già distrutto per il gioco =====
// 1 si avvita di muso in fiamme · 2 si spezza in due tronconi · 3 il fuoco lo divora da poppa a prua, poi crolla · sul Fondale marino (sottomarini) bolle al posto di fiamme e fumo
// La variante dipende dal numero del dirigibile: tutti i giocatori vedono la stessa. In acqua affonda, nel vuoto della stazione orbitale continua a cadere finché scompare.
// PRESTAZIONI: una foto per dirigibile (tela riusata: riga 0 intatto, riga 1 bruciato, spezzato: altre due per la prua), poi pochi drawImage; se non si può (fuori schermo, qualità bassa, fps bassi, troppi insieme) va come prima: scoppio e relitto subito
const BLF_ON=true;                 // false = come prima
const BLF_W=[0,1,1,1];             // quanto è frequente ogni variante (il primo resta 0)
const BLF_T=[0,4.2,3.6,5.2];       // durata della caduta (s) per variante
const BLF_N=[0,2,3];               // cadute in corso insieme, per qualità (G.q)
const BLF_GO=70;                   // px percorsi in avanti mentre cade (abbrivio)
const BLF={L:[],sl:[]},BLF_Q=2;
// s: immagini del modello · sx, sy: distanza dell'ombra a terra (lì cade) · u: unità (torrette e danni finiscono nella foto) · true = se ne occupa lei, anche del relitto
function blfStart(s,x,y,h,sx,sy,id,va,u){const D=s.D,mx=BLF_ON?BLF_N[clamp(G.q,0,2)]:0;
 if(!mx||BLF.L.length>=mx||!(va>.03)||G.fps>0&&G.fps<Math.min(TARGET_FPS,scrB?1/scrB:60)*DTH_FPS||!pcsOnScreen(x,y,D.L+60))return false;
 let sl=BLF.sl.find(q=>!q.d);if(!sl){const c=document.createElement('canvas');BLF.sl.push(sl={c,g:c.getContext('2d'),d:null})}
 const q=(i,a,b)=>a+(b-a)*hs(id,200+i,M.seed),Q=BLF_Q,w=D.iw,H=D.ih,g=sl.g,keep=ctx;let r=q(0,0,BLF_W[1]+BLF_W[2]+BLF_W[3]),v=1;for(;v<3;v++){r-=BLF_W[v];if(r<0)break}
 const cut=D.L*q(1,-.22,.22),wk=blmWkImg(s);sl.c.width=w*Q;sl.c.height=H*(v===2?4:2)*Q;
 try{g.setTransform(Q,0,0,Q,w*Q/2,H*Q/2);if(u){ctx=g;blimpBody(Object.assign({},u,{x:0,y:0,h:0,thr:(u.thr||0)-h,thr2:(u.thr2||0)-h,thr3:(u.thr3||0)-h,fl:0,ph:1}))}else g.drawImage(s.im,-w/2,-H/2,w,H)}catch(_){return false}finally{ctx=keep}
 g.save();g.setTransform(Q,0,0,Q,w*Q/2,H*Q*1.5);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.beginPath();g.rect(-w/2,-H/2,w,H);g.clip();g.drawImage(wk.hull,-wk.w/2,-wk.h/2,wk.w,wk.h);g.restore();
 if(v===2){const P=[];for(let i=0;i<=10;i++)P.push([cut+(i&1?6:-6)*q(10+i,.4,1.4),-H/2+H*i/10]);g.lineJoin='round';   // squarcio a zig zag con gli orli roventi (sott'acqua: metallo nudo) · righe 2 e 3: copia per il troncone di prua, poi da ogni copia si toglie l'altro
  g.setTransform(1,0,0,1,0,0);g.drawImage(sl.c,0,0,w*Q,H*2*Q,0,H*2*Q,w*Q,H*2*Q);
  for(let k=0;k<4;k++){const e=k<2?1:-1;g.setTransform(Q,0,0,Q,w*Q/2,H*Q*(k+.5));g.save();g.beginPath();g.rect(-w/2,-H/2,w,H);g.clip();const L=()=>{g.beginPath();for(const p of P)g.lineTo(p[0],p[1]);g.stroke()};
   g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(12,9,8,.9)';g.lineWidth=17;L();g.strokeStyle=blmSea()?'#7fa3ac':'#ff7a2a';g.lineWidth=6;L();g.globalCompositeOperation='destination-out';g.strokeStyle='#000';g.lineWidth=2.5;L();
   g.beginPath();g.moveTo(e*w,-H/2);for(const p of P)g.lineTo(p[0],p[1]);g.lineTo(e*w,H/2);g.closePath();g.fillStyle='#000';g.fill();g.restore()}}
 const d={s,D,sl,v,T:BLF_T[v],t:0,x0:x,y0:y,x,y,h0:h,h,sx,sy,q,id,sg:q(2,0,1)<.5?-1:1,cut,n:0,path:[],sea:blmSea(),end:0,te:0,pt:[0,1,2,3,4].map(i=>[(i-2)/2.6*D.L+q(30+i,-9,9),D.Wd*q(40+i,-.4,.4)])};sl.d=d;BLF.L.push(d);return true}
function blfUnit(u){const c=u.sec?(G.alCi!=null?COLS[G.alCi][0]:'#2aa6d9'):(G.mode!=1&&G.aiCi!=null)?COLS[G.aiCi][0]:'#33496b';return blfStart(blmEnemySpr(u,c),u.x,u.y,u.h||0,26,34,u.id|0,u.va,u)}   // stessi colori e stessa ombra di blimpBody
const blfReset=()=>{for(const s of BLF.sl)s.d=null;BLF.L.length=0};
// bolle (Fondale marino): n sbuffi chiari che salgono
function blfBub(x,y,s,n){const cap=fxCap(true)*.85;for(let i=0;i<n&&fxP.length<cap;i++)fxP.push({x:x+(Math.random()-.5)*s,y:y+(Math.random()-.5)*s*.6,vx:(Math.random()-.5)*1.2,vy:-.8-Math.random(),life:1,decay:.03+Math.random()*.025,color:i&1?'#d8f6ff':'#a8e2f2',size:3+Math.random()*6,rise:.8+Math.random(),grow:.12,soft:1})}
function blfBoom(d,lx,ly,s,vol){const c=Math.cos(d.h),n=Math.sin(d.h),x=d.x+lx*c-ly*n,y=d.y+lx*n+ly*c;if(d.sea){blfBub(x,y,s,8);if(vol)sfxAt(SFX_LIST.boom,vol*.7,x,y,60);return}dthBoom(d,x,y,s/(US*2),vol)}
function blfLand(d){const c=Math.cos(d.h),n=Math.sin(d.h),X=d.x,Y=d.y,L=d.D.L;d.te=0;
 if(M.VD&&xVoid(X,Y,0)){d.end=3;return}   // nel vuoto: continua a cadere
 sfxAt(SFX_LIST.crash,.8,X,Y,80);
 if(inWater(X,Y,0)){d.end=2;for(let k=-1;k<2;k++)foamAdd(X+c*L*.55*k,Y+n*L*.55*k,L*.5,0,4);sfxAt(SFX_LIST.water,.8,X,Y,80);return}   // in acqua: schiuma, poi affonda
 d.end=1;blmWreck(d.s,X,Y,d.h,1);
 if(d.sea){for(let k=-2;k<3;k++)foamAdd(X+c*L*.4*k,Y+n*L*.4*k,34,3,2.2);blfBub(X,Y,L*1.2,26);return}   // sul fondale: nuvola di sabbia e bolle
 for(let k=-1;k<2;k++)blfBoom(d,k*L*.6,0,k?46:62,k?0:1);ringAdd(X,Y,L*.8);collapseSmoke(X,Y,60,true);for(let k=-1;k<2;k++)burnRem(X+c*L*.55*k,Y+n*L*.55*k,30,9)}
// un pezzo dell'immagine (r 0 intatto, 1 bruciato) fra x0 e x1, lungo lo scafo
const blfCut=(d,r,x0,x1)=>{const w=d.D.iw,H=d.D.ih,Q=BLF_Q;if(x1-x0>.5)ctx.drawImage(d.sl.c,(x0+w/2)*Q,(r+(d.rw||0))*H*Q,(x1-x0)*Q,H*Q,x0,-H/2,x1-x0,H)};
const blfSh=(d,x0,x1)=>{const D=d.D,w=D.iw,H=D.ih,k=d.s.sh.width/w;ctx.drawImage(d.s.sh,(x0+w/2)*k,0,(x1-x0)*k,H*k,x0,-H/2,x1-x0,H)};
function blfDraw(ldt){const L=BLF.L;if(!L.length)return;let n=0;const VW=W/zoom,VH=H/zoom;
 for(let i=0;i<L.length;i++){const d=L[i],v=d.v,D=d.D,hw=D.iw/2;d.t+=ldt;
  if(d.end){d.te+=ldt;if(d.te>=[0,.7,2.6,2.4][d.end]){d.sl.d=null;continue}}L[n++]=d;
  const p=Math.min(1,d.t/d.T),q3=v===3?clamp((p-.3)/.7,0,1):p,o=d.end?0:1-q3*q3,go=BLF_GO*(1-(1-p)*(1-p)),b=Math.sin(p*Math.PI);   // o: quota da 1 a 0
  if(!d.end){d.h=d.h0+d.sg*(v===1?d.q(3,.7,1.25)*p*p:.18*p)+(v===3?Math.sin(d.t*2.1)*.04*(1-p):0);
   d.x=d.x0+Math.cos(d.h0)*go+d.sx*(1-o);d.y=d.y0+Math.sin(d.h0)*go+d.sy*(1-o)}
  const c=Math.cos(d.h),s=Math.sin(d.h),fr=v===3?hw-(2*hw+20)*smooth(.02,.72,p):0,   // variante 3: fronte del fuoco, all'inizio a poppa (poppa = -x)
   F=-fr;
  if(!d.end){
   if(d.n<[0,4,4,7][v]&&d.t>.3+d.n*d.T*[0,.2,.2,.12][v]){const k=d.n++,a=v===3?clamp(F-14,-D.L*.9,D.L*.9):v===2&&!(k&1)?d.cut:D.L*d.q(50+k,-.75,.75);blfBoom(d,a,D.Wd*d.q(60+k,-.4,.4),v===3?34:28,k&1?.4:0)}   // scoppi lungo lo scafo
   if(d.t>d.path.length*.13&&d.path.length<44){const k=v===2?d.cut:v===3?clamp(F-30,-D.L*.8,D.L*.8):-D.L*.55;d.path.push([d.x+c*k,d.y+s*k,d.t])}
   if(d.sea&&Math.random()<ldt*16)blfBub(d.x+c*D.L*d.q(d.n,-.8,.8),d.y+s*D.L*d.q(d.n,-.8,.8),30,2);
   if(p>=1)blfLand(d)}
  const m=D.L+110;if(d.x<camX-m||d.y<camY-m||d.x>camX+VW+m||d.y>camY+VH+m)continue;
  const al=d.end===1?1-d.te/.7:d.end===2?1-smooth(.3,2.6,d.te):d.end===3?1-smooth(.8,2.4,d.te):1,z=(1-.06*(1-o))*(d.end===3?1-.75*smooth(0,2.4,d.te):d.end===2?1-.08*d.te/2.6:1),
   e=v===2?1-(1-p)*(1-p):0,bk=v===3?0:smooth(.12,.8,p),roll=v===1?1-.16*b*(1+Math.sin(d.t*5))*.5:1;
  // scafo (o i due tronconi): fn(x0,x1) disegna la parte fra x0 e x1
  const body=fn=>{if(v!==2){ctx.scale(z*(v===1?1-.1*b:1),z*roll);fn(-hw,hw);return}
   for(const k of[-1,1]){const x0=k<0?-hw:d.cut,x1=k<0?d.cut:hw,X=k*D.L*.5;d.rw=k<0?0:2;ctx.save();ctx.scale(z,z);ctx.translate(X+k*(e*9+b*20),k*d.sg*(e*6+b*6));ctx.rotate(k*d.sg*(.12*e+.26*b));ctx.translate(-X,0);fn(k<0?x0:x0-12,k<0?x1+12:x1);ctx.restore()}d.rw=0};
  const gx=d.x+d.sx*o,gy=d.y+d.sy*o;
  if(!d.end&&!(M.VD&&xVoid(gx,gy,0))){ctx.save();ctx.translate(gx,gy);ctx.rotate(d.h);ctx.globalAlpha=.22+.2*(1-o);body((a,b)=>blfSh(d,a,b));ctx.restore()}   // l'ombra lo aspetta a terra: più si avvicina, più è scura
  for(const Q of d.path){const g=(d.t-Q[2])/2;if(g>=1)continue;const r=(d.sea?15:22)*(.6+1.5*g);ctx.globalAlpha=(d.sea?.3:.65)*(1-g);ctx.drawImage(fxPuff(d.sea?'#d8f4fc':'#5c5652',(Q[2]*7|0)%3),Q[0]-r+30*g,Q[1]-r-75*g,2*r,2*r)}   // scia di fumo (o di bolle)
  ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.h);
  body((a,b)=>{if(v===3){const f=clamp(F,a,b);ctx.globalAlpha=al;blfCut(d,1,a,f);blfCut(d,0,f,b)}else{ctx.globalAlpha=al;if(bk<1)blfCut(d,0,a,b);if(bk>0){ctx.globalAlpha=al*bk;blfCut(d,1,a,b)}}});
  ctx.restore();ctx.globalAlpha=1;
  if(d.sea||d.end===2)continue;
  const fa=al*(d.end?.8:Math.min(1,d.t*3)),fire=(x,y,S,N,k)=>{const sp=v===2?(x<d.cut?-1:1)*(e*9+b*20):0;x+=sp;dthFire(d.x+(x*c-y*s)*z,d.y+(x*s+y*c)*z-4,S,N,fa,k)};   // fiamme dal vivo
  if(v===3){if(F>-hw&&F<hw+10)for(const y of[-.55,0,.55])fire(Math.min(F,D.L*.92)-6,y*D.Wd,46,3,y+2);for(let k=0;k<5;k++)if(d.pt[k][0]<F-20)fire(d.pt[k][0],d.pt[k][1],26,2,k)}
  else for(let k=0;k<5;k++){const j=v===2?[2,1,3,0,4][k]:k;if(p>k*.13)fire(v===2&&!k?d.cut-10:v===2&&k===1?d.cut+10:d.pt[j][0],d.pt[j][1],(v===2&&k<2?40:32)*Math.min(1,(p-k*.13)*5),3,k)}}
 L.length=n;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}


// ####################################################################################################
// ##### SCENETTE: scene autonome che rendono la mappa "viva" (costanti SC_* in AGconf.js)
// ##### Gli attori non sono unità: niente AI, niente bersagli, l'AI non li vede. Sparano solo effetti (traccianti, acqua, scintille), nessuno subisce danni.
// ##### L'host decide dove e quando nasce una scenetta (un messaggio: tipo, punto, verso, seme), ogni dispositivo la costruisce uguale dal seme e la anima da solo.
// ##### In rete viaggiano solo nascita ('scn'), fine ('sce') e attori eliminati dai giocatori ('sck'); chi entra dopo le riceve col 'welcome'.
// ##### Tipi: pol sparatoria polizia-banditi · fire pompieri e incendio di un edificio · aln militari contro una creatura aliena · acc incidente con ambulanza
// #####       smg contrabbandieri che caricano un furgone · chk posto di blocco militare · rep tecnici che riparano un mezzo · gng scontro fra bande
// #####       dig scavo: escavatore e operai, tubo dell'acqua rotto con getto · bbq grigliata con bambini che giocano a palla · tv troupe televisiva in diretta
// ####################################################################################################
const SC={L:[],n:0,next:0,want:2,tr:[],dk:{}};   // L: scenette attive · tr: traccianti (solo grafica locale) · dk: immagini scure dei relitti
const SC_EXT=['pol','fire','aln','acc','smg','chk','rep','gng','dig','bbq','tv'],SC_IN_T=['aln','rep','gng','smg'];   // all'aperto · negli interni (niente mezzi)
const SC_NAME={pol:'sparatoria',fire:'incendio',aln:'creatura aliena',acc:'incidente',smg:'contrabbando',chk:'posto di blocco',rep:'riparazione',gng:'scontro fra bande',dig:'scavo',bbq:'grigliata',tv:'troupe televisiva'};
const scOff=()=>!M||G.tut||(THEMES[M.th]&&THEMES[M.th].noPed)||(typeof thExt==='function'&&thExt()=='sea');
const scLu=()=>30*US*VK;   // unità di misura delle scene: circa la lunghezza di un'auto
const scImg=(n,c)=>{const i=CIV_VT.findIndex(t=>t.n===n);return i<0?0:i+Math.min(c|0,CIV_VT[i].cols.length-1)};   // immagine del traffico: tipo e colore
// orologio delle scenette: quello dei civili (CIV.t), che la rete tiene allineato all'host · G.t no: sul client si ferma durante il caricamento e le scenette restavano indietro
// (mappa senza civili né traffico: CIV.t può restare fermo, si usa G.t)
const scNow=()=>CIV.n||SKY.n||BLM.n?CIV.t:G.t;
function scReset(){SC.L=[];SC.tr=[];SC.n=0;SC.next=SC_FIRST;SC.want=SC_MAX[0]+(Math.random()*(SC_MAX[1]-SC_MAX[0]+1)|0)}
// ----- costruzione: dal seme, uguale ovunque (x, y = centro · a = verso della scena · o = edificio dell'incendio) -----
function scBuild(ty,x,y,a,sd,o){const R=rng(sd>>>0),L=scLu(),ca=Math.cos(a),sa=Math.sin(a),hi=!!M.hi,
  P=(u,v)=>[x+ca*u*L-sa*v*L,y+sa*u*L+ca*v*L],A=[],
  ped=(u,v,b,hd,o2)=>{const p=P(u,v);A.push(Object.assign({k:'ped',x:p[0],y:p[1],h:a,b,hd,al:1,i:A.length},o2||{}));return A.length-1},
  veh=(u,v,img,dh,o2)=>{const p=P(u,v);A.push(Object.assign({k:'veh',x:p[0],y:p[1],h:a+dh,img,al:1,i:A.length},o2||{}));return A.length-1},
  prop=(u,v,s,dh,o2)=>{const p=P(u,v);A.push(Object.assign({k:'prop',x:p[0],y:p[1],h:a+dh,s,al:1,i:A.length},o2||{}));return A.length-1},
  face=(i,j)=>{A[i].h=Math.atan2(A[j].y-A[i].y,A[j].x-A[i].x)},side=(L1,L2)=>{for(const i of L1){A[i].gun=1;A[i].tg=L2;A[i].cd=R()*2;A[i].bn=0;face(i,L2[0])}};
 const s={ty,x,y,a,sd,o,A,fx:{}};
 if(ty==='pol'){veh(-2.2,-.9,scImg('polizia',0),1.2,{lamp:'pol'});veh(-2.3,.95,scImg('polizia',1),-1.1,{lamp:'pol'});veh(2.4,0,scImg('camion',R()*3|0),Math.PI/2);
  const C=[ped(-3,-.5,1,7,{po:1}),ped(-3.1,.45,1,7,{po:1}),ped(-2.9,1.5,1,7,{po:1})],B=[ped(3.2,-.8,7,5,{po:1}),ped(3.35,.2,7,5,{po:1}),ped(3.15,1.1,7,5)];side(C,B);side(B,C)}
 else if(ty==='fire'){const b=M.obs[o];if(b){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d;s.fx.fp=[-1,0,1].slice(0,2+(R()*2|0)).map(k=>[b.x-nx*b.r*.45-ny*b.r*.32*k,b.y-ny*b.r*.45+nx*b.r*.32*k]);s.fx.br=b.r}
  veh(-1.6,1.8,scImg('pompieri',0),-.35,{lamp:'fire'});
  for(const[u,v]of[[.5,-.8],[.8,.35],[.1,1.2]].slice(0,2+(R()*2|0))){const i=ped(u,v,3,COLS.length+1,{hose:1});A[i].hp=s.fx.fp?s.fx.fp[(A.length+i)%s.fx.fp.length]:P(4,0);A[i].h=Math.atan2(A[i].hp[1]-A[i].y,A[i].hp[0]-A[i].x)}}
 else if(ty==='aln'){const k=UK_ALN+[0,1,3][R()*3|0],c=P(1.9,0);A.push({k:'aln',x:c[0],y:c[1],h:a+Math.PI,cx:c[0],cy:c[1],ph:R()*TAU,al:1,i:A.length,t:{k,id:1+(sd%997),x:c[0],y:c[1],h:a+Math.PI}});const al=A.length-1;
  const pb=hi?[COLS.length,COLS.length+2]:[COLS.length,COLS.length],S=[[-1.5,-1.5],[-1.9,-.5],[-1.9,.6],[-1.4,1.6]].map(([u,v])=>ped(u,v,pb[0],pb[1]));side(S,[al]);
  if(!hi){veh(-3.2,-.2,scImg('militare',0),0);veh(-3,2,scImg('jeep',R()*2|0),.4)}}
 else if(ty==='acc'){veh(.2,-.35,scImg('berlina',R()*5|0),.5,{dk:1});veh(.95,.4,scImg('pickup',R()*3|0),2.4,{dk:1});veh(-2.3,.5,scImg('ambulanza',0),0,{lamp:'amb'});
  const j=ped(-.9,-1.05,R()*COLS.length|0,R()*COLS.length|0,{po:2});ped(-1.25,-1.4,6,3,{po:1});ped(-.55,-1.5,6,3,{po:1});face(A.length-2,j);face(A.length-1,j)}
 else if(ty==='smg'){if(hi)prop(1.5,0,'cont',Math.PI/2);else veh(1.5,0,scImg('furgone',3),Math.PI/2,{open:1});const pile=prop(-1.5,0,'pile',R()*.6);
  for(let k=0;k<2;k++){const i=ped(-1,k?.5:-.5,8,7,{wk:1,ph:k*3,u0:-1.05,u1:.85,v:k?.45:-.45});A[i].P=P}
  for(const[u,v]of[[0,-1.7],[.2,1.8]]){const i=ped(u,v,7,5,{gun:1,look:R()*TAU})}}
 else if(ty==='chk'){prop(0,0,'bar',Math.PI/2);veh(-.9,-1.7,scImg('jeep',0),Math.PI/2);const g=[ped(.7,-.75,COLS.length,COLS.length,{gun:1}),ped(-.5,1.3,COLS.length,COLS.length,{gun:1}),ped(-1.4,.3,COLS.length,COLS.length,{gun:1})];
  A.push({k:'veh',x:x,y:y,h:a+Math.PI,img:0,al:1,i:A.length,car:1,P});s.fx.car=A.length-1;s.fx.bar=g.length?A.findIndex(q=>q.s==='bar'):-1}
 else if(ty==='rep'){if(hi)prop(0,0,'mach',0);else veh(0,0,scImg('blindato',0),0,{dk:1,big:1});prop(-1,-1.5,'tool',.3);
  const t1=ped(-.25,-.95,0,COLS.length+1,{po:1,wl:1}),t2=ped(.55,.95,0,COLS.length+1,{po:1,wl:1});A[t1].h=a+Math.PI/2;A[t2].h=a-Math.PI/2}
 else if(ty==='gng'){if(hi){prop(-2,0,'pile',.2);prop(2,0,'pile',-.2)}else{veh(-2,0,scImg('sportiva',R()*3|0),Math.PI/2);prop(2,0,'dump',Math.PI/2)}
  const G1=[ped(-2.6,-.9,4,7),ped(-2.8,.1,4,7,{po:1}),ped(-2.5,1,4,7)],G2=[ped(2.6,-.9,2,7,{po:1}),ped(2.75,.1,2,7),ped(2.5,1,2,7,{po:1})];side(G1,G2);side(G2,G1)}
 else if(ty==='dig'){   // scavo: buca con il tubo dell'acqua rotto (getto), escavatore che scava e scarica sul mucchio, operai con le pale, caposquadra al telefono, coni
  const big=(u,v,s2,o2)=>{const p=P(u,v);A.push(Object.assign({k:'big',x:p[0],y:p[1],h:a,s:s2,al:1,i:A.length},o2||{}));return A.length-1};
  big(.1,0,'pit');const pu=big(.35,2.25,'pud');s.fx.jet={p:P(.15,.12),h:a+Math.PI/2+.1,pu};prop(-2.15,-1.65,'dirt',R()*TAU);
  const e=P(-2.6,0);A.push({k:'exc',x:e[0],y:e[1],h:a,tu:a,sw:0,hp:1,mhp:1,wk:0,ph:R()*7,al:1,i:A.length});
  for(const[u,v]of[[1.9,-1.4],[1.95,1.3],[-.9,-1.5],[-.85,1.5]])prop(u,v,'cone',R()*TAU);
  const w1=ped(1.42,-.62,0,COLS.length+1,{shv:1}),w2=ped(1.38,.62,0,COLS.length+1,{shv:1});face(w1,0);face(w2,0);
  const w3=ped(2.35,-.2,0,COLS.length+1,{phn:1}),w4=ped(-.7,2.45,0,COLS.length+1,{sway:1});face(w3,pu);face(w4,pu);A[w4].b0=A[w4].h}
 else if(ty==='bbq'){   // grigliata: barbecue fumante col cuoco, tavolo da picnic con la borsa frigo, coperta, due bambini che si passano la palla
  const gr=prop(0,0,'grill',0),tb=prop(1.35,.15,'table',Math.PI/2);prop(1.35,-.95,'cool',.4);prop(-1.1,1.45,'blank',.3);
  const ck=ped(-.5,0,R()*COLS.length|0,R()*COLS.length|0,{grl:1});face(ck,gr);
  for(const[u,v]of[[.85,-.45],[1.85,-.4],[.85,.75],[1.85,.8]]){const i=ped(u,v,R()*COLS.length|0,R()*COLS.length|0,{sway:1});face(i,tb);A[i].b0=A[i].h}
  const k1=ped(-1.6,2.7,R()*COLS.length|0,R()*COLS.length|0,{sm:1}),k2=ped(1.2,2.9,R()*COLS.length|0,R()*COLS.length|0,{sm:1});prop(-1.6,2.7,'ball',0,{ball:[k1,k2]})}
 else if(ty==='tv'){   // troupe televisiva: furgone con parabola, cameraman, giornalista col microfono, tecnico con l'asta, faro, curiosi dietro
  veh(-2.3,-.75,scImg('furgone',0),0);prop(-2.45,-.75,'dish',0);
  const rp=ped(1,0,R()*COLS.length|0,R()*COLS.length|0,{mic:1,sway:1}),cm=ped(-.25,0,7,7,{cam:1}),bo=ped(.35,-.85,5,7,{boom:1});face(cm,rp);face(rp,cm);A[rp].b0=A[rp].h;face(bo,rp);
  const lp=prop(.1,.85,'lamp',0);face(lp,rp);
  for(const[u,v]of[[2.05,-.75],[2.3,.25],[2,1.15]]){const i=ped(u,v,R()*COLS.length|0,R()*COLS.length|0,{sway:1});face(i,cm);A[i].b0=A[i].h}}
 return s}
// raggio d'ingombro di un attore (per i controlli dell'host e per i colpi dei giocatori)
const scR=q=>q.k==='big'?scLu()*(q.s==='pit'?1.3:.3):q.k==='exc'?26*US*VK:q.k==='veh'?14*US*VK*(q.big?1.3:1):q.k==='aln'?UT[q.t.k].r*.7:q.k==='prop'?12*US:CIV_RP*US;
// ----- host: dove e quando -----
function scTraffic(x,y,r){for(const d of CIV.rd){if(!d.car||d.dirt||d.off)continue;const w=(d.w||40)/2+r;for(const p of d.p)if(Math.abs(p[0]-x)<w&&Math.abs(p[1]-y)<w&&Math.hypot(p[0]-x,p[1]-y)<w)return true}return false}   // sulle strade del traffico no: le auto passerebbero attraverso la scena
function scSpawn(){const pl=[P,...Object.values(others)].filter(q=>q),busy=SC.L.filter(s=>s.end==null).map(s=>s.ty),T=(M.hi?SC_IN_T:SC_EXT).filter(t=>!busy.includes(t));if(!T.length)return;
 const ty=T[Math.random()*T.length|0],L=scLu();
 for(let tr=0;tr<60;tr++){let x,y,a=Math.random()*TAU,o=null;
  if(ty==='fire'){const B=M.blds.filter(b=>!b.dead&&b.ty=='house'&&!b.sp&&!b.sb&&!b.bar&&!b.vipB&&!b.tg&&!b.rb&&!b.arm&&!b.bxb&&!b.ind&&b.r<400);if(!B.length)return;const b=B[Math.random()*B.length|0],d=b.r+2.6*L;x=b.x+Math.cos(a)*d;y=b.y+Math.sin(a)*d;a=Math.atan2(b.y-y,b.x-x);o=b.id}
  else{const p=landXY(Math.random,300,250,250);x=p[0];y=p[1]}
  if(x<200||y<200||x>WW-200||y>WH-200||Math.hypot(x-START[0],y-START[1])<SAFE_R)continue;
  if(pl.some(q=>Math.hypot(q.x-x,q.y-y)<SC_FAR)||SC.L.some(s=>Math.hypot(s.x-x,s.y-y)<SC_SEP))continue;
  if(!M.hi&&scTraffic(x,y,4*L))continue;
  const sd=(Math.random()*1e9)|0,s=scBuild(ty,x,y,a,sd,o);
  if(!s.A.every(q=>q.car||(!inWater(q.x,q.y,scR(q))&&clearAt(q.x,q.y,scR(q)))))continue;   // ogni attore in un punto libero (l'auto del posto di blocco si muove da sola)
  s.id=SC.n++;s.t0=scNow();s.end=null;SC.L.push(s);if(NET.on&&NET.host)bcast({t:'scn',s:[s.id,ty,Math.round(x),Math.round(y),Math.round(a*1000)/1000,sd,o,0,[],q2(s.t0)]});return}}
function scEnd(s){if(s.end!=null)return;s.end=scNow();if(NET.on&&NET.host)bcast({t:'sce',id:s.id})}
// ----- ogni fotogramma (tutti): animazioni, colpi finti, effetti · l'host crea e chiude le scenette -----
function scTick(dt){if(!G.started||G.baking||scOff())return;
 if(authority()&&!G.over){for(const s of SC.L)if(s.end==null&&scNow()-s.t0>=SC_T)scEnd(s);
  if(G.t>=SC.next){SC.next=G.t+SC_GAP[0]+Math.random()*(SC_GAP[1]-SC_GAP[0]);if(SC.L.filter(s=>s.end==null).length<SC.want)scSpawn()}}
 for(let i=SC.tr.length-1;i>=0;i--){SC.tr[i].t-=dt;if(SC.tr[i].t<=0)SC.tr.splice(i,1)}
 const VW=W/zoom,VH=H/zoom;
 for(const s of SC.L){const on=s.x>camX-600&&s.x<camX+VW+600&&s.y>camY-600&&s.y<camY+VH+600,live=s.end==null;   // lontano dalla telecamera: niente effetti
  scFire(s,live);if(!on)continue;scStep(s,dt,live)}
 SC.L=SC.L.filter(s=>{if(s.end!=null&&scNow()-s.end>SC_FADE){scFire(s,false,1);return false}return true})}
// incendio: fiamme dei resti in fiamme (BURN_REM, AGsim.js: anche il loro suono) tenute accese finché la scena è viva
function scFire(s,live,kill){const F=s.fx.fp;if(!F)return;if(!s.fx.bu)s.fx.bu=F.map(p=>({x:p[0],y:p[1],s:Math.min(60,s.fx.br*.35),rate:7,burn:2,sc:1}));
 for(const r of s.fx.bu){if(kill){r.burn=Math.min(r.burn,.5);continue}if(!live)continue;r.burn=2;if(!BURN_REM.includes(r)){if(BURN_REM.length>=BURN_REM_MAX)BURN_REM.shift();BURN_REM.push(r)}}}
function scStep(s,dt,live){const t=scNow(),L=scLu(),A=s.A;
 for(const q of A){if(!q.al)continue;q.fl=Math.max(0,(q.fl||0)-dt);
  if(q.k==='exc'){const f=((t-s.t0+q.ph)%7)/7,pa=-1.3,sm=x=>x*x*(3-2*x);   // escavatore: scava nella buca, gira, scarica sul mucchio, torna
   q.sw=f<.3?f/.3:0;q.tu=q.h+pa*(f<.3?0:f<.5?sm((f-.3)/.2):f<.65?1:1-sm((f-.65)/.35));
   if(live&&f>=.52&&f<.6&&!q.dmp){q.dmp=1;const r=52*US*VK,bx=q.x+Math.cos(q.tu)*r,by=q.y+Math.sin(q.tu)*r;for(let k=0;k<7&&fxP.length<fxCap(true);k++){const an=Math.random()*TAU,v=(1+Math.random()*2.5)*US;fxP.push({x:bx,y:by,vx:Math.cos(an)*v,vy:Math.sin(an)*v,life:1,decay:.06+Math.random()*.04,color:Math.random()<.5?'#5a4632':'#7a6044',size:(1.6+Math.random()*1.6)*US*2})}
    if(fxP.length<fxCap(true))fxP.unshift({x:bx,y:by,vx:0,vy:0,life:1,decay:.025,color:'#8a7a64',size:L*.35,grow:.4*US,soft:1})}   // terra e polvere
   if(f<.5)q.dmp=0;continue}
  if(q.ball){const T=2.6,f=((t-s.t0)%T)/T,g=f<.5?f*2:2-f*2,e=g*g*(3-2*g),a0=A[q.ball[0]],b0=A[q.ball[1]];q.x=a0.x+(b0.x-a0.x)*e;q.y=a0.y+(b0.y-a0.y)*e;q.z=Math.sin(g*Math.PI)*.8;q.h+=dt*6;
   if(a0.al)a0.h=Math.atan2(q.y-a0.y,q.x-a0.x);if(b0.al)b0.h=Math.atan2(q.y-b0.y,q.x-b0.x);continue}   // palla che va e viene (alzandosi un po')
  if(q.sway){q.h=q.b0+Math.sin(t*.7+q.i*1.7)*.35;continue}   // chi chiacchiera o guarda: si gira un po'
  if(q.shv||q.grl){q.ph2=(t*(q.shv?.8:1.2)+q.i*.37)%1;if(q.shv&&live&&q.ph2<dt*.8&&fxP.length<fxCap(true)){const wx=q.x+Math.cos(q.h)*12*US,wy=q.y+Math.sin(q.h)*12*US;for(let k=0;k<3;k++){const an=q.h+Math.PI+(Math.random()-.5)*1.4,v=(1+Math.random()*1.5)*US;fxP.push({x:wx,y:wy,vx:Math.cos(an)*v,vy:Math.sin(an)*v,life:1,decay:.07,color:'#5a4632',size:1.8*US*2})}}continue}   // pala che affonda e lancia la terra · pinze del cuoco
  if(q.k==='aln'){const ang=t*.55+q.ph,lg=Math.max(0,Math.sin(t*1.3+q.ph*2))**8,r=L*(.55+.5*lg),nx=q.cx+Math.cos(ang)*r,ny=q.cy+Math.sin(ang)*r*.7;q.h=Math.atan2(ny-q.y,nx-q.x);q.x=nx;q.y=ny;q.t.x=nx;q.t.y=ny;q.t.h=q.h;continue}   // gira attorno e ogni tanto si lancia in avanti
  if(q.wk){const T=6,f=((t+q.ph)%T)/T,g=f<.5?f*2:2-f*2,u=q.u0+(q.u1-q.u0)*(g<.15?0:g>.85?1:(g-.15)/.7),p=q.P(u,q.v);q.mv=g>.15&&g<.85;if(q.mv){q.h=Math.atan2(p[1]-q.y,p[0]-q.x)}q.cr=f<.5;q.x=p[0];q.y=p[1];continue}   // contrabbandieri: avanti e indietro, la cassa all'andata
  if(q.look!=null){q.h=q.look+Math.sin(t*.4+q.i)*1.4;continue}   // guardie: si guardano attorno
  if(q.hose&&live){const tx=q.hp[0],ty=q.hp[1],d=Math.hypot(tx-q.x,ty-q.y)||1;if(fxP.length<fxCap(true)&&Math.random()<dt*28){const j=(Math.random()-.5)*.15,ux=Math.cos(q.h+j),uy=Math.sin(q.h+j),v=d/6.67*(0.85+Math.random()*.3);
    fxP.push({x:q.x+ux*6*US,y:q.y+uy*6*US,vx:ux*v,vy:uy*v,life:1,decay:.055+Math.random()*.02,color:Math.random()<.5?'#d8f1ff':'#9fd6ff',size:(2.2+Math.random()*1.6)*US*1.3,tg:1})}continue}   // getto d'acqua (tg: lingue allungate come il lanciafiamme, non più pallini)
  if(q.wl&&live){if(Math.random()<dt*5&&fxP.length<fxCap(true)){const wx=q.x+Math.cos(q.h)*7*US,wy=q.y+Math.sin(q.h)*7*US;for(let k=0;k<4;k++){const an=Math.random()*TAU,v=(1+Math.random()*3)*US;fxP.push({x:wx,y:wy,vx:Math.cos(an)*v,vy:Math.sin(an)*v,life:1,decay:.12+Math.random()*.08,color:Math.random()<.5?'#fff6c0':'#ffd23f',size:1.6*US*2})}}continue}   // scintille della saldatura
  if(q.gun&&q.tg&&live){const tg=q.tg.filter(j=>A[j].al);if(!tg.length)continue;q.cd-=dt;if(q.cd>0)continue;
   if(q.bn<=0){q.bn=2+(Math.random()*4|0);q.cd=1.2+Math.random()*2.4;q.tj=tg[Math.random()*tg.length|0];continue}
   const T=A[q.tj]&&A[q.tj].al?A[q.tj]:A[tg[0]],sp=L*.5;q.h=Math.atan2(T.y-q.y,T.x-q.x);q.bn--;q.cd=.1+Math.random()*.12;q.fl=.05;
   const mx=q.x+Math.cos(q.h)*9*US,my=q.y+Math.sin(q.h)*9*US,ex=T.x+(Math.random()-.5)*sp,ey=T.y+(Math.random()-.5)*sp;SC.tr.push({x0:mx,y0:my,x1:ex,y1:ey,t:.06});
   if(Math.random()<.3)fxSpawn(ex,ey,'#ffd23f',2,false,8*US);sfxAt(SFX_LIST.enemy,.22,mx,my,70)}}
 if(s.ty==='acc'&&live&&Math.random()<dt*.7)for(const q of A)if(q.dk&&Math.random()<.5)collapseSmoke(q.x,q.y,FXS*.45);   // auto incidentate: fumo
 if(s.ty==='fire'&&live&&s.fx.fp&&Math.random()<dt*.8){const p=s.fx.fp[Math.random()*s.fx.fp.length|0];collapseSmoke(p[0],p[1],FXS*.7)}
 if(s.ty==='rep'&&live&&Math.random()<dt*.25)collapseSmoke(s.x,s.y,FXS*.35);
 if(s.ty==='dig'&&live&&s.fx.jet){const J=s.fx.jet,R2=L*2.1,cap=fxCap(true);   // tubo rotto: getto d'acqua a ventaglio che ricade nella pozzanghera, spruzzi e nebbiolina
  let n=Math.min(4,Math.floor(dt*36+Math.random()));while(n-->0&&fxP.length<cap){const h=J.h+Math.sin(t*1.7)*.12+(Math.random()-.5)*.22,v=R2/6.67*(.8+Math.random()*.35);
   fxP.push({x:J.p[0],y:J.p[1],vx:Math.cos(h)*v,vy:Math.sin(h)*v,life:1,decay:.05+Math.random()*.02,color:Math.random()<.45?'#e6f6ff':'#9fd6ff',size:(2.4+Math.random()*1.8)*US*2.2,tg:1})}
  const pd=A[J.pu];if(pd&&Math.random()<dt*5&&fxP.length<cap){const an=Math.random()*TAU,d=Math.random()*L*.3;fxP.unshift({x:pd.x+Math.cos(an)*d,y:pd.y+Math.sin(an)*d,vx:0,vy:0,life:.8,decay:.03,color:'#d8ecf8',size:L*(.12+Math.random()*.12),grow:.25*US,soft:1})}   // nebbiolina dove ricade
  if(Math.random()<dt*3&&fxP.length<cap){const an=Math.random()*TAU,v=(1+Math.random()*2)*US;fxP.push({x:J.p[0],y:J.p[1],vx:Math.cos(an)*v,vy:Math.sin(an)*v,life:1,decay:.09,color:'#cfeaff',size:1.4*US*2})}}   // spruzzi alla rottura
 if(s.ty==='bbq'&&live&&Math.random()<dt*3&&fxP.length<fxCap(true)){const g=A[0];fxP.unshift({x:g.x+(Math.random()-.5)*4*US,y:g.y+(Math.random()-.5)*4*US,vx:(Math.random()-.5)*.3*US,vy:0,rise:.35*US,life:1,decay:.016+Math.random()*.01,color:'#c4c4c4',size:(9+Math.random()*6)*US,grow:.5*US,soft:1})}   // fumo della griglia
 if(s.ty==='chk'){const c=A[s.fx.car];if(c){const T=26,k=((t-s.t0)%T),n=Math.floor((t-s.t0)/T),R=rng((s.sd+n*7919)>>>0),ty=['berlina','pickup','furgone','sportiva'][R()*4|0];c.img=scImg(ty,R()*4|0);
   const u=k<6?6-4.6*(1-(1-k/6)**2):k<16?1.4:1.4-7.4*((k-16)/10)**1.6;const p=c.P(u,.45);c.x=p[0];c.y=p[1];c.al=c.al?1:0;c.fa=k<1?k:k>24?Math.max(0,(26-k)/2):1;   // arriva, si ferma 10 s, riparte e sparisce
   const b=A.find(q=>q.s==='bar');if(b)b.op=k>15&&k<22?Math.min(1,(k-15)*2):0}}}
// ----- colpi dei giocatori (solo host): l'attore colpito sparisce · i mezzi e gli oggetti no -----
function scKill(s,i,net){const q=s.A[i];if(!q||!q.al)return;q.al=0;q.dt=scNow();
 if(q.k==='aln')fxSpawn(q.x,q.y,'#7dff3a',10,true,30*US);else{makeBlood(q.x,q.y,CIV_SP);fxSpawn(q.x,q.y,'#ff5a4a',6)}
 if(net&&NET.on&&NET.host)bcast({t:'sck',id:s.id,i})}
function scHitAt(f){if(!SC.L.length)return false;let any=false;for(const s of SC.L){if(s.end!=null&&scNow()-s.end>SC_FADE*.6)continue;s.A.forEach((q,i)=>{if(q.al&&(q.k==='ped'||q.k==='aln')&&f(q.x,q.y,scR(q))){scKill(s,i,true);any=true}})}return any}
const scHitB=b=>scHitAt((x,y,r)=>(b.x-x)**2+(b.y-y)**2<r*r);   // proiettile
const scArea=(x,y,R)=>scHitAt((qx,qy,r)=>Math.hypot(qx-x,qy-y)<R+r);   // esplosione
// ----- disegno (tutti) -----
function scDark(img){if(SC.dk[img])return SC.dk[img];const im=CIVS.v[img];if(!im)return null;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.q=im.q;const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(20,16,12,.62)';g.fillRect(0,0,c.width,c.height);return SC.dk[img]=c}   // relitto: l'auto annerita
function scDraw(ldt){if(!SC.L.length&&!SC.tr.length)return;civSpr();const VW=W/zoom,VH=H/zoom,t=scNow();
 for(const s of SC.L){if(s.x<camX-500||s.x>camX+VW+500||s.y<camY-500||s.y>camY+VH+500)continue;
  const fa=Math.min(1,(t-s.t0)/SC_IN)*(s.end!=null?Math.max(0,1-(t-s.end)/SC_FADE):1);if(fa<=0)continue;
  for(const q of s.A){let al=q.al?1:Math.max(0,1-(t-q.dt)/.4);if(al<=0)continue;if(q.fa!=null)al*=q.fa;
   const v=fadeVa(q,seen(q.x,q.y,q.k==='aln'?false:false),ldt);if(v<.03)continue;ctx.globalAlpha=fa*al*v;
   if(q.k==='ped')scPed(q);else if(q.k==='veh')scVeh(q);else if(q.k==='big')scBig(q,s);else if(q.k==='exc'){ctx.save();ctx.translate(q.x,q.y);ctx.scale(US*VK,US*VK);artExcav(q,'#f2b705',q.h,q.tu,0,q.sw);ctx.restore()}else if(q.k==='aln'){const us=uSc(q.t.k);ctx.save();ctx.translate(q.x,q.y);ctx.scale(us,us);ctx.translate(-q.x,-q.y);alnBody(q.t);ctx.restore()}else scProp(q)}
  ctx.globalAlpha=1}
 if(SC.tr.length){ctx.save();ctx.lineCap='round';for(const r of SC.tr){if(!seen(r.x0,r.y0,false))continue;ctx.globalAlpha=Math.min(1,r.t/.06);ctx.strokeStyle='#ffe58a';ctx.lineWidth=1.6*US*2;ctx.beginPath();ctx.moveTo(r.x0,r.y0);ctx.lineTo(r.x0+(r.x1-r.x0)*.9,r.y0+(r.y1-r.y0)*.9);ctx.stroke()}ctx.restore();ctx.globalAlpha=1}}
function scPed(q){const fr=q.mv?((G.t*5+q.i)|0)&1:0,im=civPed(q.b,q.hd,fr,!!q.gun||!!q.shv||!!q.cam),s=US*(q.po==1?.86:q.sm?.72:1);
 ctx.save();ctx.translate(q.x,q.y);
 if(q.po==2){ctx.fillStyle='rgba(120,10,10,.55)';ctx.beginPath();ctx.ellipse(0,0,9*US*CIV_SP,6*US*CIV_SP,q.h,0,TAU);ctx.fill()}   // ferito a terra: pozza di sangue
 ctx.rotate(q.h+(q.po==2?Math.PI/2:0));ctx.scale(s,s*(q.po==2?1.25:1));civVI(ctx,im);
 if(q.cr){ctx.fillStyle='#8a6a3a';ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.fillRect(4,-5,8,10);ctx.strokeRect(4,-5,8,10)}   // cassa in braccio
 if(q.hose){ctx.strokeStyle='#e8c040';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-4,6);ctx.lineTo(14,1);ctx.stroke();ctx.fillStyle='#ddd';ctx.fillRect(13,-1,5,3)}   // lancia dei pompieri
 if(q.shv){const p=q.ph2||0,d=p<.35?p/.35:p<.55?1:1-(p-.55)/.45,ex=9+5*d;ctx.lineCap='round';ctx.strokeStyle='#111';ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(-1,5);ctx.lineTo(ex,4-2*d);ctx.stroke();ctx.strokeStyle='#9a6a3a';ctx.lineWidth=1.5;ctx.stroke();   // pala: manico di legno che affonda e risale
  ctx.save();ctx.translate(ex,4-2*d);ctx.rotate(-.15*d);ctx.fillStyle='#7a828c';ctx.strokeStyle='#111';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-2.6);ctx.lineTo(4.5,-2);ctx.quadraticCurveTo(6,0,4.5,2);ctx.lineTo(0,2.6);ctx.closePath();ctx.fill();ctx.stroke();if(d<.6){ctx.fillStyle='#5a4632';ctx.beginPath();ctx.ellipse(2.6,0,1.8,1.6,0,0,TAU);ctx.fill()}ctx.restore()}   // lama (con la terra quando risale)
 if(q.grl){const w=Math.sin((q.ph2||0)*TAU)*1.5;ctx.strokeStyle='#c8ccd2';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(3,4);ctx.lineTo(10,3+w);ctx.moveTo(3,5);ctx.lineTo(10,4.4+w);ctx.stroke()}   // pinze del cuoco
 if(q.mic){ctx.strokeStyle='#111';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(3,4);ctx.lineTo(8,2.5);ctx.stroke();ctx.fillStyle='#2a2e34';ctx.beginPath();ctx.arc(8.8,2.2,1.6,0,TAU);ctx.fill();ctx.fillStyle='#2a6aff';ctx.fillRect(5.2,2.3,1.8,2)}   // microfono col cubo della rete
 if(q.phn){ctx.fillStyle='#16181c';ctx.fillRect(1,-6.4,3,2.2);ctx.fillStyle='#5ee0ff';ctx.fillRect(1.4,-6,2.2,1.2)}   // telefono all'orecchio
 if(q.cam){ctx.fillStyle='#22262c';ctx.strokeStyle='#000';ctx.lineWidth=.7;ctx.fillRect(-3,2,12,5.4);ctx.strokeRect(-3,2,12,5.4);ctx.fillStyle='#0c0d0f';ctx.fillRect(9,2.6,3.2,4.2);ctx.fillStyle='#6fa8c8';ctx.fillRect(11.6,3.4,.8,2.6);ctx.fillStyle='#3a3f46';ctx.fillRect(-1,1,6,1.4);   // telecamera in spalla
  if(((G.t*1.5)|0)&1){ctx.fillStyle='#ff3030';ctx.beginPath();ctx.arc(-1.4,3.4,.8,0,TAU);ctx.fill()}}   // luce rossa di registrazione
 if(q.boom){ctx.strokeStyle='#111';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(2,3);ctx.lineTo(30,-4);ctx.stroke();ctx.strokeStyle='#8a9098';ctx.lineWidth=.8;ctx.stroke();ctx.fillStyle='#6a6e74';ctx.beginPath();ctx.ellipse(32,-4.5,3.6,2,-.25,0,TAU);ctx.fill();ctx.strokeStyle='#3a3d42';ctx.lineWidth=.5;ctx.stroke()}   // asta con il microfono peloso
 if(q.gun){ctx.scale(.7,.7);ctx.translate(-6,10);pedGun(ctx);
  if(q.fl>0){ctx.fillStyle='#fff3a0';ctx.beginPath();ctx.arc(31,0,4.5,0,TAU);ctx.fill()}}   // arma (come gli omini armati) e vampa
 ctx.restore()}
function scVeh(q){const im=q.dk?scDark(q.img):CIVS.v[q.img];if(!im)return;const s=US*VK*(q.big?1.3:1);ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.h);ctx.scale(s,s);civVI(ctx,im);
 if(q.open){ctx.fillStyle='#0c0e10';ctx.fillRect(-im.width/(2*(im.q||1))-1,-7,4,14)}   // portellone posteriore aperto
 if(q.lamp){const C={pol:['rgba(60,120,255,.7)','rgba(255,60,60,.7)'],amb:['rgba(255,255,255,.75)','rgba(255,60,60,.7)'],fire:['rgba(255,170,40,.75)','rgba(60,120,255,.7)']}[q.lamp],ph=((G.t*7+q.i)|0)&1;ctx.fillStyle=C[ph];ctx.beginPath();ctx.arc(-2,ph?-2.5:2.5,3.6,0,TAU);ctx.fill()}   // lampeggiante
 ctx.restore()}
function scProp(q){const s=US*2;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.h);ctx.scale(s,s);ctx.strokeStyle='#111';ctx.lineWidth=.8;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h)};
 if(q.s==='pile'){for(const[x,y]of[[-6,-6],[1,-6],[-6,1],[1,1],[-2.5,-2.5]])box(x,y,6,6,'#8a6a3a');ctx.strokeStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.moveTo(-6,-3);ctx.lineTo(7,-3);ctx.stroke()}   // pila di casse
 else if(q.s==='cont'){box(-12,-5,24,10,'#3d6b8a');ctx.strokeStyle='rgba(0,0,0,.35)';ctx.beginPath();for(let x=-9;x<12;x+=3){ctx.moveTo(x,-5);ctx.lineTo(x,5)}ctx.stroke()}   // carrello / container
 else if(q.s==='bar'){box(-1.5,-1.5,3,3,'#555');ctx.save();ctx.rotate(-(q.op||0)*1.3);for(let k=0;k<6;k++)box(1.5+k*2.5,-.9,2.5,1.8,k&1?'#fff':'#d02020');ctx.restore()}   // sbarra a strisce (si alza)
 else if(q.s==='dump'){box(-8,-5,16,10,'#2f5a3a');ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(-8,-1,16,2)}   // cassonetto
 else if(q.s==='tool'){box(-3,-2,6,4,'#c02a20');ctx.fillStyle='#ddd';ctx.fillRect(-1,-2.6,2,1)}   // cassetta degli attrezzi
 else if(q.s==='cone'){ctx.fillStyle='#1a1c1f';ctx.fillRect(-3.4,-3.4,6.8,6.8);ctx.fillStyle='#ff7a1a';ctx.beginPath();ctx.arc(0,0,2.9,0,TAU);ctx.fill();ctx.stroke();ctx.strokeStyle='#f4f4f4';ctx.lineWidth=.9;ctx.beginPath();ctx.arc(0,0,1.7,0,TAU);ctx.stroke();ctx.fillStyle='#ffa04a';ctx.beginPath();ctx.arc(0,0,.7,0,TAU);ctx.fill()}   // cono stradale
 else if(q.s==='dirt'){ctx.fillStyle='#4a3a28';ctx.beginPath();for(let i=0;i<=14;i++){const an=i/14*TAU,r=15+Math.sin(i*2.3)*2.2;i?ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r*.8):ctx.moveTo(r,0)}ctx.closePath();ctx.fill();ctx.stroke();   // mucchio di terra
  const G2=ctx.createRadialGradient(-3,-3,0,0,0,13);G2.addColorStop(0,'#8a7050');G2.addColorStop(1,'rgba(90,70,50,0)');ctx.fillStyle=G2;ctx.beginPath();ctx.ellipse(0,0,13,10,0,0,TAU);ctx.fill();
  ctx.fillStyle='#3a2e22';for(const[x,y,r]of[[-6,3,1.6],[5,-4,1.3],[7,4,1.8],[-2,-6,1.1],[1,6,1.2]]){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}}   // zolle
 else if(q.s==='grill'){for(const an of[.6,2.7,4.8]){ctx.strokeStyle='#111';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(an)*7,Math.sin(an)*7);ctx.stroke()}   // gambe
  ctx.fillStyle='#1a1c1f';ctx.beginPath();ctx.arc(0,0,5.6,0,TAU);ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=.8;ctx.stroke();const G2=ctx.createRadialGradient(0,0,0,0,0,4.6);G2.addColorStop(0,'#ffd23f');G2.addColorStop(.5,'#ff6a1a');G2.addColorStop(1,'#5a1a0a');ctx.fillStyle=G2;ctx.beginPath();ctx.arc(0,0,4.6,0,TAU);ctx.fill();   // braci
  ctx.strokeStyle='#9aa1a9';ctx.lineWidth=.5;ctx.beginPath();for(let x=-4;x<=4;x+=1.3){const h=Math.sqrt(Math.max(0,21-x*x));ctx.moveTo(x,-h);ctx.lineTo(x,h)}ctx.stroke();   // griglia
  ctx.fillStyle='#7a3a22';for(const[x,y]of[[-1.8,-1.5],[1.6,1],[-.4,2.2]]){ctx.beginPath();ctx.ellipse(x,y,1.5,.8,.4,0,TAU);ctx.fill()}}   // salsicce
 else if(q.s==='table'){box(-9,-7.2,18,2.6,'#7a5a3a');box(-9,4.6,18,2.6,'#7a5a3a');box(-10,-3.6,20,7.2,'#9a7048');ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=.5;ctx.beginPath();for(const y of[-1.2,1.2]){ctx.moveTo(-10,y);ctx.lineTo(10,y)}ctx.stroke();   // tavolo da picnic con le panche
  ctx.fillStyle='#e8e4da';for(const x of[-6,0,6]){ctx.beginPath();ctx.arc(x,-1.8,1.3,0,TAU);ctx.fill()}ctx.fillStyle='#c02a20';ctx.fillRect(2.5,.6,1.6,2.4);ctx.fillStyle='#3a7a3a';ctx.fillRect(-3.5,.8,1.4,2.2)}   // piatti e bottiglie
 else if(q.s==='cool'){box(-3.6,-2.6,7.2,5.2,'#2a6fdb');ctx.fillStyle='#f4f4f4';ctx.fillRect(-3.6,-2.6,7.2,1.6);ctx.fillStyle='#111';ctx.fillRect(-1.2,-.4,2.4,.8)}   // borsa frigo
 else if(q.s==='blank'){for(let i=0;i<4;i++)for(let j=0;j<3;j++){ctx.fillStyle=(i+j)&1?'#f2f2f2':'#c8302a';ctx.fillRect(-8+i*4,-6+j*4,4,4)}ctx.strokeRect(-8,-6,16,12)}   // coperta a quadretti
 else if(q.s==='ball'){const z=q.z||0;ctx.rotate(-q.h);ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(.8,1,1.5,1,0,0,TAU);ctx.fill();ctx.translate(-z*2,-z*3);ctx.scale(1+z*.25,1+z*.25);ctx.rotate(q.h);ctx.fillStyle='#f4f4f4';ctx.beginPath();ctx.arc(0,0,1.6,0,TAU);ctx.fill();ctx.lineWidth=.5;ctx.stroke();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(.4,-.2,.55,0,TAU);ctx.fill()}   // palla (con l'ombra quando si alza)
 else if(q.s==='dish'){ctx.fillStyle='#3a3f46';ctx.fillRect(-1,-1,2,2);ctx.fillStyle='#e8eaee';ctx.beginPath();ctx.ellipse(1.5,0,3.2,4.6,0,0,TAU);ctx.fill();ctx.stroke();ctx.strokeStyle='#8a9098';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(1.5,0);ctx.lineTo(6,0);ctx.stroke();ctx.fillStyle='#3a3f46';ctx.fillRect(5.6,-.7,1.4,1.4)}   // parabola sul tetto del furgone
 else if(q.s==='lamp'){const G2=ctx.createLinearGradient(3,0,30,0);G2.addColorStop(0,'rgba(255,248,220,.45)');G2.addColorStop(1,'rgba(255,248,220,0)');ctx.fillStyle=G2;ctx.beginPath();ctx.moveTo(3,-2);ctx.lineTo(30,-9);ctx.lineTo(30,9);ctx.lineTo(3,2);ctx.closePath();ctx.fill();   // fascio del faro
  ctx.strokeStyle='#111';ctx.lineWidth=.8;ctx.beginPath();for(const an of[2.1,3.1,4.2]){ctx.moveTo(0,0);ctx.lineTo(Math.cos(an)*4.5,Math.sin(an)*4.5)}ctx.stroke();box(-.5,-3,4,6,'#2a2e34');ctx.fillStyle='#fff8dc';ctx.fillRect(3,-2.4,.9,4.8)}   // treppiede e faro
 else if(q.s==='mach'){box(-11,-8,22,16,'#4a5560');box(-8,-5,7,10,'#2b333b');ctx.fillStyle='#ff9a3a';ctx.fillRect(3,-4,2,2);ctx.fillStyle='#5ee0c0';ctx.fillRect(6,-4,2,2)}   // macchinario aperto
 ctx.restore()}
// buca dello scavo (con il tubo rotto e l'acqua che sale) e pozzanghera che si allarga: misure in scLu, disegnate dal vivo (poche figure)
function scBig(q,s){const L=scLu(),t=scNow()-s.t0;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.h);ctx.lineJoin='round';
 if(q.s==='pit'){const rx=L*1.4,ry=L*1.1;
  ctx.fillStyle='#4a3a28';ctx.beginPath();ctx.ellipse(0,0,rx*1.12,ry*1.14,0,0,TAU);ctx.fill();   // terra smossa attorno
  ctx.fillStyle='#2a2018';ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,TAU);ctx.fill();ctx.strokeStyle='#1a140e';ctx.lineWidth=L*.04;ctx.stroke();
  const G2=ctx.createRadialGradient(0,0,0,0,0,rx);G2.addColorStop(0,'#120e0a');G2.addColorStop(1,'rgba(18,14,10,0)');ctx.fillStyle=G2;ctx.beginPath();ctx.ellipse(0,0,rx*.85,ry*.85,0,0,TAU);ctx.fill();   // fondo più scuro
  const wl=Math.min(1,t/60);ctx.fillStyle='rgba(90,140,170,'+(.35+.3*wl).toFixed(2)+')';ctx.beginPath();ctx.ellipse(0,0,rx*(.35+.4*wl),ry*(.3+.4*wl),0,0,TAU);ctx.fill();   // acqua che riempie la buca
  ctx.strokeStyle='rgba(200,230,250,.35)';ctx.lineWidth=L*.015;const rp=(G.t*.6)%1;ctx.beginPath();ctx.ellipse(.05*L,.1*L,rx*(.1+.3*rp),ry*(.1+.3*rp),0,0,TAU);ctx.stroke();   // increspatura
  const pw=L*.09,pipe=(v0,v1)=>{ctx.fillStyle='#6a7078';ctx.fillRect(L*.15-pw/2,v0,pw,v1-v0);ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(L*.15-pw*.3,v0,pw*.18,v1-v0);ctx.strokeStyle='#111';ctx.lineWidth=L*.012;ctx.strokeRect(L*.15-pw/2,v0,pw,v1-v0)};
  pipe(-ry*1.05,L*.05);pipe(L*.2,ry*1.05);   // tubo dell'acqua spezzato
  ctx.fillStyle='#3a3f46';ctx.fillRect(L*.15-pw*.65,L*.03,pw*1.3,L*.025);ctx.fillRect(L*.15-pw*.65,L*.195,pw*1.3,L*.025);   // bordi della rottura
  ctx.fillStyle='rgba(220,240,255,.8)';ctx.beginPath();ctx.ellipse(L*.15,L*.12,L*.07,L*.05,0,0,TAU);ctx.fill()}   // schiuma alla rottura
 else if(q.s==='pud'){const k=Math.min(1,t/90),r=L*(.3+.55*k);ctx.fillStyle='rgba(70,110,140,.45)';ctx.beginPath();ctx.ellipse(0,0,r*1.2,r,0,0,TAU);ctx.fill();   // pozzanghera che si allarga
  ctx.fillStyle='rgba(170,210,235,.25)';ctx.beginPath();ctx.ellipse(-r*.2,-r*.2,r*.6,r*.4,0,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(220,240,255,.4)';ctx.lineWidth=L*.012;for(let i=0;i<2;i++){const p=(G.t*.8+i*.5)%1;ctx.beginPath();ctx.ellipse(0,0,r*1.2*p,r*p,0,0,TAU);ctx.stroke()}}   // cerchi delle gocce che cadono
 ctx.restore()}
// ----- rete -----
function scPack(){return SC.L.filter(s=>s.end==null).map(s=>[s.id,s.ty,Math.round(s.x),Math.round(s.y),Math.round(s.a*1000)/1000,s.sd,s.o,Math.round(scNow()-s.t0),s.A.map((q,i)=>q.al?-1:i).filter(i=>i>=0),q2(s.t0)])}
// e[9]: istante di nascita sull'orologio dei civili dell'host (uguale per tutti, anche per chi entra a partita in corso o sta caricando)
function scUnpack(e){if(!e||SC.L.some(s=>s.id===e[0]))return;const s=scBuild(e[1],e[2],e[3],e[4],e[5],e[6]);s.id=e[0];s.t0=e[9]!=null?+e[9]:scNow()-(e[7]||0);s.end=null;for(const i of e[8]||[])if(s.A[i]){s.A[i].al=0;s.A[i].dt=-9}SC.L.push(s)}
Handlers.scn=m=>{if(!NET.host)scUnpack(m.s)};
Handlers.sce=m=>{if(NET.host)return;const s=SC.L.find(s=>s.id===m.id);if(s&&s.end==null)s.end=scNow()};
Handlers.sck=m=>{if(NET.host)return;const s=SC.L.find(s=>s.id===m.id);if(s)scKill(s,m.i,false)};
