'use strict';
/* AIRGRUNT · AGmis.js — MISSIONI E CAMPAGNA.
     PARTE 1  MISSIONI: registro, attrezzi comuni e un blocco per missione
     PARTE 2  CAMPAGNA: storia, grafo delle missioni, regista, salvataggio, lobby, briefing e debriefing */

/* ═══ PARTE 1 ═══ MISSIONI, tutte in questo file:
     PARTE COMUNE  registro (misDef, Mi) e attrezzi condivisi: estrazione, zone da conquistare, ondate, VIP, missioni di difesa, rete, HUD
     MISSIONI      un blocco per missione (0 Sterminio … 11 Affonda la flotta): misDef(id,{...}) con tutto ciò che la riguarda, più le sue funzioni di aiuto
     MODELLO       in fondo, commentato: una missione d'esempio completa da copiare
   Il resto del gioco non controlla mai il numero della missione: chiede alla missione in corso, Mi(), i suoi campi e le sue funzioni.
   COME SI AGGIUNGE UNA MISSIONE: copia il blocco della missione più simile (o il MODELLO) in fondo all'elenco delle missioni, cambia id (il primo libero) e contenuto.
   Non serve toccare nient'altro: menu della lobby, missioni a caso, schermata di caricamento e campagna la trovano da sole.
   I valori numerici restano in AGconf.js (sezione della missione), come per il resto del gioco.

   CAMPI DI misDef (tutti facoltativi tranne name; le funzioni le chiama solo chi simula, tranne dove è scritto "tutti"):
   · testi      name · story (schermata di caricamento) · camp (testi della campagna: b, bv, bf, bfv, w, l, sw, sl, fw, fl, fwv, vedi PARTE 2)
   · campagna   unlock: upgrade sbloccati vincendola · vipBonus: 1 = può dare il bonus raro Slow motion · dir: peso come missione libera nel regista {open, dev} (numero o h=>numero, h = {has, lf, last, lost})
                varianti: misVar() restituisce la variante chiesta dalla carta di campagna ('' = normale); la missione la legge in need e static (es. Sabotaggio 'hangar', Scorta convoglio 'porto')
                bonus, malus ed emergenze della campagna: tabella CMIS nella PARTE 2 (una riga per missione)
   · radure     keep.list: raggi di più radure di misura diversa, a keep.dist px fra loro (es. Superarma) · cam(dt): la missione muove la telecamera
   · mappa      th: ambienti ammessi (indici di THEMES; assente = tutti) · need(r): siti obbligatori ('g' città, 'k' centrale...) · keep / keepIn: radure tenute libere (esterni / interni)
                static(K): prepara MD dalla mappa (K = sites, blds, fr, towns, mkBlk, MR, mr, shuf); false = mappa non adatta, se ne crea un'altra (tutti)
   · partita    spawn(S): nemici e alleati iniziali (S = put, squad, al, far) · tick(dt, pl): regole, vittoria e sconfitta · tickAfterExt: 1 = tick continua anche durante l'estrazione
                defend: 1 = missione di difesa (niente caserme né nave nemica, i nemici attaccano anche MD.mb) · ships(): navi nemiche al posto di quella a caso
                noPatrol: 1 = niente pattuglie dopo gli obiettivi (regola comune: misPatrol) · vehs(add): mezzi guidabili della missione, creati dal seed in vehInit (tutti)
                noCtl(): true = il giocatore non si muove e non spara (ruota solo il mirino): lo leggono playerUpdate, i tasti e i pulsanti touch (misNoCtl)
                aiShot(u): la difesa ha colpito l'attacco, anche solo sugli scudi (host, da damage; u = unità che ha colpito, null = giocatore della difesa nel versus) · noEnemy: 1 = zona alleata: niente popolazione nemica né nave nemica (le caserme le toglie la missione in static) · civ(): a fine civInit (tutti) · civKill(i, o): civile ucciso (host), true = niente kill tolte
                allies(): alleati che i nemici attaccano · vipList(out) / vipActive(w): VIP che salgono sui veicoli · extVips(list): VIP caricati dalle dropship · engine(): alleato col rumore del motore
   · estrazione ext: testi e raggio (vedi EXT_DEF) · extBegin · extTick · extStart · extHold · extBusy · extInfo (vedi extractTick e missionInfo)
   · rete       pack(): numeri in più nello snapshot · unpack(a, i): li legge da a[i] (client) · clientInit(al): alleati sul client
   · HUD        info(): {t testo, f barra 0..1 (-1 = niente), c colore, h seconda barra} · marks(o): triangoli {x, y, c} (assente = caserme)
   · disegno (tutti) zones: 1 = disegna le zone MD.z · extShow: 1 = cerchio di estrazione sempre visibile · drawUnder(pu) / drawWorld(pu): sul terreno, prima / dopo zone ed estrazione · drawGround(): a terra, subito sopra i crateri (sotto civili, edifici e unità)
                drawAir(): sopra i giocatori a terra · drawScreen(): sullo schermo intero · anim(dt): animazioni locali · reset(): a ogni nuova partita · hideAll(): i mech sono "a bordo" */

// ===== registro: ogni file di missione chiama misDef(id,{...}) =====
const MIS=[],MIS_NAMES=[],MISSION_STORY=[];let MIS_N=0;   // MIS_N = id più alto: le missioni estraibili a caso sono 1..MIS_N (la 0, Sterminio, solo se scelta)
function misDef(id,d){d.id=id;MIS[id]=d;MIS_NAMES[id]=d.name;MISSION_STORY[id]=d.story||'';if(id>MIS_N)MIS_N=id;return d}
const Mi=()=>MIS[G.mt]||MIS[0];   // la missione in corso (deathmatch e Arena Duel: G.mt = 0)
// missioni possibili nell'ambiente th (indice di THEMES in AGmap.js): campo th della missione (assente = tutti) · th = 0 (città): null = tutte
const misTh=th=>th?Array.from({length:MIS_N},(_,i)=>i+1).filter(k=>MIS[k]&&(!MIS[k].th||MIS[k].th.indexOf(th)>=0)):null;

// ===== stato della missione =====
// MD = dati fissi (dal seed, uguali su tutti i client): zone MD.z, bersagli MD.tg, percorso, edificio MD.mb... · MS = stato dinamico (lo decide l'host, ai client arriva con msPack)
let MD={blk:[],tg:[],z:[],wp:[]},MS={t:0,st:0,al:null},BAR=[];
allyList=()=>{const D=Mi();if(D.allies)return D.allies();const a=MS.al;return a&&a.on&&a.hp>0&&!(a.inV>=0)?[a]:[]};   // alleati che i nemici attaccano e che i colpi colpiscono · VIP a bordo: li protegge il mezzo

// ===== obiettivo compiuto ed estrazione =====
// non si vince subito. Fase 1 (MS.ex = 1) = raggiungere il punto di estrazione, fase 2 (MS.ex = 2) = arriva la dropship
// testi e raggio dell'estrazione: campo ext della missione (la nave spaziale della missione 7 li cambia), altrimenti questi
const EXT_DEF={r:EXT_R,label:'ESTRAZIONE',to:' Raggiungi il punto di estrazione!',go:'Dropship in arrivo!',run:'Estrazione in corso…',all:'Obiettivo compiuto! Tutti i giocatori al punto di estrazione'};
const misExt=()=>Mi().ext||EXT_DEF;
const extR=()=>misExt().r;
function objDone(txt,x,y){if(G.over||MS.ex)return;MS.ex=1;MS.exMsg=txt;announce(txt+misExt().to);misPatrol(x,y)}   // versus: identico alla cooperativa (si vince solo con l'estrazione propria della missione; la difesa può ancora vincere eliminando l'attacco)   // x, y: dove è stato compiuto l'obiettivo (pattuglie verso l'estrazione); assenti = nessuna pattuglia
function extractBegin(){if(G.ext||G.extV)return;G.extV=1;const df=G.vs&&pSide(P)===1;if(!df){G.ext=1;P.air=false;P.z=0;P.vx=P.vy=0;P.sp=0}const D=Mi();if(D.extBegin)D.extBegin();else dsExtract()}   // estrazione propria della missione (es. la nave spaziale), uguale alla cooperativa · versus: la difesa non è bloccata, non sale a bordo e continua a giocare
// extTick: ogni fotogramma durante l'estrazione · extHold: la dropship non può arrivare · extStart: appena parte l'estrazione · extBusy: la vittoria aspetta (animazione in corso)
function extractTick(dt){const m=MS,pl=plist(),D=Mi();
 if(D.extTick)D.extTick(dt);
 const pa=G.vs?pl.filter(q=>!pSide(q)):pl;   // versus: contano solo gli attaccanti vivi (chi aspetta di rinascere non blocca), e ne basta che ce ne sia almeno uno
 if(m.ex==1&&!(D.extHold&&D.extHold())){if((G.vs?pa.length>0:pl.length==1+Object.keys(others).length)&&pa.every(q=>Math.hypot(q.x-EXT[0],q.y-EXT[1])<extR())){m.ex=2;announce(misExt().go);extractBegin();if(D.extStart)D.extStart()}}
 else if(m.ex==2&&!DS.on&&!(D.extBusy&&D.extBusy()))finish(2,misExt().win||'Estrazione completata!')}   // win: testo della vittoria proprio della missione (Tutorial)

// ===== attrezzi comuni =====
// punto libero più vicino al centro del sito (a spirale) dove mettere la zona di cattura
function zoneAt(s){for(let r=0;r<=330;r+=30)for(let k=0,n=r?12:1;k<n;k++){const a=k*TAU/12,x=s.x+Math.cos(a)*r,y=s.y+Math.sin(a)*r;if(clearAt(x,y,70)&&!inWater(x,y,KOTH_R))return{x,y,r:KOTH_R,p:0}}return{x:s.x,y:s.y,r:KOTH_R,p:0}}
// RIPARI NELLA ZONA (Conquista avamposto): la radura è vuota, quindi dentro il cerchio nascono un bunker molto robusto e qualche muretto (negli interni casse e barriere).
// Il centro resta libero e fra un ostacolo e l'altro si passa sempre. Tutto dal seed: uguale su host e client
// hp: punti vita di [bunker, muretti] · n: muretti al massimo · est / int: misure [bunker, muretto] negli esterni e negli interni (lì le unità sono più grandi) · centro: raggio libero in mezzo · varco: spazio minimo dagli altri ostacoli (prima si prova il più largo)
const AVA={hp:[8000,1800],n:3,est:[[92,76],[74,20]],int:[[110,72],[110,34]],centro:34,varco:[68,50]};
function zonaRipari(z,MR){const hi=!!M.hi,[B,W]=hi?AVA.int:AVA.est,Q=[],MU=['barrier','crates','barrier'],fatti=[];
 const crea=(x,y,w,h,a,big,i)=>{const sh=big&&!hi?'oct':'rect',g=bgeom(sh,w,h),hp=AVA.hp[big?0:1],o={t:'b',ty:hi?'prop':big?'house':'wall',shape:sh,x,y,w,h,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp,m:hp,sp:0,pal:hi?0:big?PAL_MIL[i%PAL_MIL.length]:PAL_WALL,ava:1};
  if(hi){o.th=big?'crates':MU[i%MU.length];o.v=i&3;o.sd=1+(MR()*9999|0)}else if(big)Object.assign(o,{dec:[1,4],rf:0,tw:0,is:0,fz:1,grp:0});return o};
 const ok=(o,gap)=>{for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){const p=toWorld(o,i*o.w/4,j*o.h/2),x=p[0],y=p[1];if(Math.hypot(x-z.x,y-z.y)<AVA.centro||Math.hypot(x-z.x,y-z.y)>z.r-6||x<60||y<60||x>WW-60||y>WH-60||inWater(x,y,gap*.5)||M.VD&&xVoid(x,y,gap*.5)||!hi&&onRoad(x,y,8)||M.bridges.some(b=>Math.hypot(x-b.x,y-b.y)<b.L/2+40))return false;
   for(const q of qobs(x,y,gap+10,Q)){if(q.dead)continue;if(q.t=='t'){if(Math.hypot(q.x-x,q.y-y)<q.r+20)return false;continue}const l=toLocal(q,x,y);if(bsd(q,l[0],l[1])<gap)return false}}return true};
 const a0=MR()*TAU,metti=(big,i,A)=>{const w=big?B[0]:W[0],h=big?B[1]:W[1];for(const gap of AVA.varco)for(let t=0;t<48;t++){const a=A+(t+1>>1)*(t&1?1:-1)*.13,d=AVA.centro+h/2+(big?14:36)+(t%4)*9,o=crea(z.x+Math.cos(a)*d,z.y+Math.sin(a)*d,w,h,a+Math.PI/2,big,i);
   if(!ok(o,gap))continue;o.id=M.obs.length;M.obs.push(o);gAdd(o);fatti.push(o);return a}return null};
 const a1=metti(1,MR()*4|0,a0);for(let i=0;i<AVA.n;i++)metti(0,i,(a1==null?a0:a1)+TAU*(i+1)/(AVA.n+1));return fatti.length}
const regione=(x,y)=>{const v=y<WH/3?'nord':y>WH*2/3?'sud':'',h=x<WW/3?'ovest':x>WW*2/3?'est':'';return v&&h?v+'-'+h:v||h||'centro'};
// zone da conquistare una dopo l'altra (MD.z, MS.cz) con il Grunt: dentro la zona l'avanzamento sale, fuori scende; con un giocatore dentro arrivano ondate (kothWave)
// done(z) = presa l'ultima zona · next = messaggio fra una zona e la successiva
function zonesTick(dt,pl,done,next){const m=MS,z=MD.z[m.cz];
 if(z){const inside=pl.some(q=>!q.z&&Math.hypot(q.x-z.x,q.y-z.y)<z.r);z.p=clamp(z.p+(inside?dt/KOTH_T:-dt/KOTH_T*.5),0,1);
  if(inside){m.wt-=dt;if(m.wt<=0){m.wt=KOTH_WAVE;kothWave(z,z.nw?1:KOTH_FIRST);z.nw=(z.nw|0)+1}}   // la prima ondata di ogni zona è più grossa: la battaglia comincia subito
  if(z.p>=1){m.cz++;m.wt=3;misPatrol(z.x,z.y);   // zona presa: pattuglie fra la zona e l'estrazione
   if(m.cz>=MD.z.length)done(z);
   else announce(next)}}}
const zonesInfo=nm=>{const i=Math.min(MS.cz,MD.z.length-1);return{t:'Occupa '+nm(i)+' con il Grunt e resisti alle ondate',f:MD.z[i].p,c:'#ffd23f'}};   // nm(i) = nome della zona i
function zonesMarks(o){const z=MD.z[MS.cz];if(z)o.push({x:z.x,y:z.y,c:'#ffd23f'})}
function barMarks(o){for(const b of BAR)if(!b.dead)o.push({x:b.x,y:b.y,c:'#ff5a4a'})}   // caserme ancora in piedi

// ===== parte fissa: caserme e preparazione della missione (dal seed, uguale su tutti i client) =====
// generatore casuale delle parti fisse delle missioni (static): dal seed, mai Math.random (host e client devono ottenere la stessa cosa) · lo usano roomFit e roomRoute
let MSR=Math.random;
function missionStatic(){
 const sites=M.sites,blds=M.blds;let MR=rng(M.seed+7919);const mr=(a,b)=>a+MR()*(b-a),shuf=a=>a.map(o=>[MR(),o]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
 MD={blk:[],tg:[],z:[],wp:[]};BAR=[];G.mt=0;SCP=null;
 if(G.mode==1){return}
 // caserme: la difficoltà ne decide il numero; stanno nei recinti murati (poi negli edifici grandi lontani dalla partenza)
 const nb=diffBars(G.diff),mkBar=o=>{o.bar=1;o.pal0=o.pal;o.pal=PAL_BAR;o.hp=o.m=Math.round(o.hp*BAR_HP);o.barTimer=BAR_T;BAR.push(o)},cands=shuf(M.comp.filter(c=>c.bar).map(c=>c.bar));   // pal0: colore originale (una zona alleata, Le talpe, toglie le caserme)
 if(xMG(M.th))for(const o of shuf(M.blds.filter(o=>o.lift&&!o.dead&&dSt(o)>SAFE_R))){if(BAR.length>=nb)break;if(BAR.every(b=>Math.hypot(o.x-b.x,o.y-b.y)>1200))mkBar(o)}   // megastruttura: le caserme sono gli ascensori in fondo ai corridoi
 for(const o of cands){if(BAR.length>=nb)break;if(BAR.every(b=>Math.hypot(o.x-b.x,o.y-b.y)>1200))mkBar(o)}
 for(const o of cands){if(BAR.length>=nb)break;if(!o.bar)mkBar(o)}
 for(const o of shuf(blds.filter(o=>!o.bar&&dSt(o)>SAFE_R&&o.w>=150&&o.h>=150&&!o.is&&o.ty=='house'))){if(BAR.length>=nb)break;if(BAR.every(b=>Math.hypot(o.x-b.x,o.y-b.y)>1600))mkBar(o)}
 const fr=blds.filter(o=>!o.bar&&o.ty=='house'),towns=sites.filter(s=>isTown(s)&&dSt(s)>2000),sel=MR();
 MD.wp=towns.map(s=>[s.x,s.y]);
 const mkBlk=(x,y,a,w,h,hp)=>{const g=bgeom('rect',w,h),o={t:'b',ty:'house',shape:'rect',x,y,w,h,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp,m:hp,pal:PAL_BLK,rb:1,dec:[0,0],rf:0};o.id=M.obs.length;M.obs.push(o);gAdd(o);return o};
 const K={sites,blds,fr,towns,mkBlk,MR:null,mr,shuf};   // attrezzi per static() delle missioni
 // la missione è decisa in startGame (G.want); l'ordine di ripiego serve solo se nemmeno 50 mappe diverse la rendono possibile
 const want=G.want!=null?G.want:G.sel,first=want<0?0:want>0?want:1+(sel*MIS_N|0),order=want<0?[]:[first,...Array.from({length:MIS_N},(_,i)=>i+1).filter(x=>x!=first)].filter(k=>!G.vs||!VS_NO.includes(k));   // versus: mai le missioni escluse, nemmeno di ripiego
 let t=0;
 for(const k of order){const D=MIS[k];if(!D)continue;MR=rng(M.seed+7919+k*131);K.MR=MR;MSR=rng((M.seed^0x2B5E)+k*977);if(!D.static||D.static(K)){t=k;break}MD={blk:[],tg:[],z:[],wp:MD.wp}}MSR=Math.random; // se la missione estratta non è realizzabile su questa mappa si prova la successiva
 G.mt=t;navBuild()}

// ===== parte dinamica (host): nemici di missione =====
function missionSpawn(){
 for(const o of BAR)o.barTimer=BAR_T;
 MS={t:G.mt,st:0,al:null,sp:0,wt:2,cz:0,rc:0,hv:null,lx:0,ly:0,hh:0,ex:0,exMsg:'',nk:0,nt:0,vans:[],vips:[],sf:0,ls:0,dp:0,cap:0,cy:0,ct:0,wd:0,vd:0,wst:0,ta:0,tt:0,tw:0,tn:0};   // ta: tempo partito · tt: secondi trascorsi · tw: attesa prossima ondata · tn: sequenza nucleare

 if(!G.mt)return;
 const far=(x,y)=>Math.hypot(x-START[0],y-START[1])>900;
 const put=(k,cx,cy,d0,d1,g)=>{for(let tr=0;tr<120;tr++){const a=Math.random()*TAU,d=rnd(d0,d1+tr*5),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;
   if(far(x,y)&&x>60&&y>60&&x<WW-60&&seaU(x,y)<SEA-100&&y<WH-60&&clearAt(x,y,k==UK_TUR||k==UK_ELITE?30:22)){const t=mkUnit(k,x,y,g);t.ms=1;return t}}return null};
 const squad=(cx,cy,n,d0,d1,sleep)=>{const g=GID++;for(let i=0;i<n;i++){const t=put(UK_MECH,cx,cy,d0,d1,g);if(t&&sleep)t.slp=1}};   // sleep = imboscata
 const al=(x,y,hp,dr,rr0,h)=>({id:-1,al:1,z:0,x,y,vx:0,vy:0,hp,mhp:hp,drG:dr,rr:rr0,on:0,h});
 const D=Mi();if(D.spawn)D.spawn({put,squad,al,far})}

function getRandomEnemyType(){const k=enemyType0();return M.hi&&UT[k].fly?(Math.random()<.5?UK_MECH:UK_SWD):k}   // interni: niente volanti
function enemyType0(){
 const F=campFam();if(F)return enemyTypeW(F);   // campagna: composizione cambiata dagli effetti attivi (carri esclusi: li decide la difficoltà)
 const r=Math.random();
 if(r<.37)return UK_MECH;    // 37% - Mech standard
 if(r<.45)return UK_APC;     //  8% - APC
 if(r<.55)return UK_SWD;     // 10% - Swordman
 if(r<.65)return UK_KAMI;    // 10% - Kamikaze
 if(r<.75)return UK_JET;     // 10% - Jet volanti
 if(r<.90)return UK_SNIP;    // 15% - Cecchini
 return G.diff>=4?UK_TANK:UK_MECH;   // 10% - Carro pesante (se difficoltà >= 4) o Mech
}
// stessi pesi di enemyType0, moltiplicati per le famiglie della campagna (F = moltiplicatori: fly volanti, snp cecchini, swd swordman, apc blindati)
function enemyTypeW(F){const L=[[UK_MECH,.37],[UK_APC,.08*F.apc],[UK_SWD,.10*F.swd],[UK_KAMI,.10*F.fly],[UK_JET,.10*F.fly],[UK_SNIP,.15*F.snp],[G.diff>=4?UK_TANK:UK_MECH,.10]];
 let t=0;for(const e of L)t+=e[1];let x=Math.random()*t;for(const e of L){x-=e[1];if(x<0)return e[0]}return UK_MECH}

// ===== ONDATE DI UN OBIETTIVO (vale per tutte le missioni, attuali e future) =====
// Ogni nemico di un'ondata riceve con waveUnit il punto che l'ha generata (awx, awy) e raggio (awr): finché non vede nessuno ci marcia sopra (think),
// nasce solo dove a piedi si arriva davvero all'obiettivo (waveSpot) e, se resta incastrato, riappare più vicino (waveUnstick, da aiUpdate).
// Raggiungibilità: una visita in ampiezza della griglia di navigazione a partire dall'obiettivo, fatta UNA volta per obiettivo (poi in cache).
const WREACH={c:-1,n:null,m:null};
function waveReach(tx,ty,rr){const c0=ncell(tx,ty);if(WREACH.c===c0&&WREACH.n===nav)return WREACH.m;
 const N=NW*NH,m=new Uint8Array(N),q=new Int32Array(N),cx=c0%NW,cy=c0/NW|0,R0=Math.max(4,Math.ceil(((rr||0)+120)/NC));let h=0,t=0;
 for(let dy=-R0;dy<=R0;dy++)for(let dx=-R0;dx<=R0;dx++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=NW||y>=NH)continue;const i=y*NW+x;if(!nav[i]&&!m[i]){m[i]=1;q[t++]=i}}   // partenza: le celle libere attorno all'obiettivo (anche se l'obiettivo è un edificio)
 while(h<t){const c=q[h++],x=c%NW,y=c/NW|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=NW||Y>=NH)continue;const n=Y*NW+X;
   if(m[n]||nav[n]||(dx&&dy&&(nav[y*NW+X]||nav[Y*NW+x])))continue;m[n]=1;q[t++]=n}}   // stesse regole di navPath (niente diagonali fra due celle bloccate)
 WREACH.c=c0;WREACH.n=nav;WREACH.m=m;return m}
const waveCan=(x,y,tx,ty,rr)=>waveReach(tx,ty,rr)[ncell(x,y)]===1;
// il nemico marcia sull'obiettivo (tx, ty, raggio rr) finché non vede qualcuno; con un bersaglio in vista combatte normalmente
function waveUnit(u,tx,ty,rr){u.ms=1;u.aw=1;u.awx=tx;u.awy=ty;u.awr=rr||0;u.st=2;u.lkx=tx;u.lky=ty;u.lkt=LOST_T;u.path=null;u.pt=0;return u}
// punto di nascita per il tipo k fra d0 e d1 px dall'obiettivo (a0 = direzione, null = a caso): libero e raggiungibile a piedi; negli ultimi tentativi basta libero
function waveSpot(k,tx,ty,d0,d1,a0,rr){const fly=k==UK_JET||k==UK_KAMI||!!UT[k].fly,r=k==UK_TANK?40:22;
 for(let tr=0;tr<300;tr++){const f=tr/300,a=a0!=null?a0+rnd(-.5,.5)*(1+f*11):Math.random()*TAU,d=rnd(d0*(1-f*.4),d1*(1+f*.2)),x=tx+Math.cos(a)*d,y=ty+Math.sin(a)*d;
  if(!(x>60&&y>60&&x<WW-60&&y<WH-60&&seaU(x,y)<SEA-100))continue;
  if(fly)return{x,y};
  if(clearAt(x,y,r)&&(tr>=240||waveCan(x,y,tx,ty,rr)))return{x,y}}
 return null}
// nemico d'ondata incastrato da più di 25 s: riappare fra il 45% e il 75% della distanza dall'obiettivo, su un punto libero e raggiungibile
function waveUnstick(u){const tx=u.awx,ty=u.awy,D=Math.hypot(u.x-tx,u.y-ty);if(D<(u.awr||0)+400){u.stk=0;return}   // già sull'obiettivo: niente salti
 const a0=Math.atan2(u.y-ty,u.x-tx),r=u.k==UK_TANK?40:22;
 for(let tr=0;tr<40;tr++){const a=a0+rnd(-.6,.6),d=rnd(Math.max(300,D*.45),Math.max(350,D*.75)),x=tx+Math.cos(a)*d,y=ty+Math.sin(a)*d;
  if(x>60&&y>60&&x<WW-60&&y<WH-60&&seaU(x,y)<SEA-100&&clearAt(x,y,r)&&waveCan(x,y,tx,ty,u.awr)){u.x=x;u.y=y;u.stk=0;u.rp=0;u.bo=null;u.path=null;u.pt=0;fxSpawn(x,y,'#ff9a3a',8,true);return}}
 u.stk=0}   // nessun punto trovato: riprova fra 25 s (niente 40 tentativi a ogni fotogramma)
function kothWave(z,mul){const g=GID++;let c=0,alive=0;for(const u of units)if(u.aw&&!u.dead)alive++;
 for(let i=0,n=Math.min(campN(KOTH_N)*(mul||1),KOTH_MAX-alive);i<n;i++){const k=getRandomEnemyType(),s=waveSpot(k,z.x,z.y,KOTH_D[0],KOTH_D[1],null,z.r);if(!s)continue;   // tetto ai nemici d'ondata vivi (KOTH_MAX) · campagna: numero dei nemici ±30% (campN)
  waveUnit(mkUnit(k,s.x,s.y,g),z.x,z.y,z.r);c++}
 if(c)announce('Ondata di nemici in arrivo!')}

// ===== missioni di difesa (campo defend: guardia di sicurezza, difesa della base): attrezzi comuni =====
// guardie e torrette alleate sono unità con sec=1; i nemici attaccano anche l'edificio MD.mb (bersaglio MD.bt)
const secFoes=()=>units.filter(u=>!u.dead&&!u.sec&&u.k<UK_HUM);
let NAVV=null;   // griglia di navigazione dei furgoni: come quella dei nemici ma con in più alberi e rocce (che i mech scavalcano, i furgoni no)
function secNavBuild(){NAVV=Uint8Array.from(nav);for(const o of M.obs){if(o.dead||!(o.t=='t'||o.ty=='rock'))continue;const rr=o.r+34,x0=clamp((o.x-rr)/NC|0,0,NW-1),x1=clamp((o.x+rr)/NC|0,0,NW-1),y0=clamp((o.y-rr)/NC|0,0,NH-1),y1=clamp((o.y+rr)/NC|0,0,NH-1);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(Math.hypot(x*NC+NC/2-o.x,y*NC+NC/2-o.y)<rr+NC*.35)NAVV[y*NW+x]=1}}
function secPath(x,y){const b=MD.mb,o=nav;nav=NAVV||nav;try{return navPath(x,y,b.x,b.y)}finally{nav=o}}

// ===== movimento dei VIP (missioni 2 e 10): lo stesso dei wingman a terra (followDash e followStep in AGsim.js): linea retta, scatto se restano indietro =====
// il VIP segue solo il giocatore a terra più vicino entro VIP_SEE px (×US: 250 all'aperto, 500 negli interni); se non ce n'è nessuno resta fermo dove si trova
const VIP_SEE=500;

// trappola del VIP: 4-8 nemici in imboscata (dormienti) in 2 gruppi lungo la strada fra il VIP e il punto di estrazione, mai addosso al VIP né ai giocatori
const TRAP_MIN=700;
function vipTrap(al){
 const n=4+(Math.random()*5|0),dx=EXT[0]-al.x,dy=EXT[1]-al.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,pl=plist();
 const ok=(x,y)=>x>60&&y>60&&x<WW-60&&seaU(x,y)<SEA-100&&y<WH-60&&Math.hypot(x-START[0],y-START[1])>900&&Math.hypot(x-al.x,y-al.y)>TRAP_MIN&&!pl.some(q=>Math.hypot(q.x-x,q.y-y)<TRAP_MIN);
 const cl=[0,1].map(i=>{for(let tr=0;tr<200;tr++){const t=rnd(i?.5:.2,i?.85:.5)*L,s=rnd(-260,260),x=al.x+ux*t-uy*s,y=al.y+uy*t+ux*s;if(ok(x,y)&&clearAt(x,y,30))return{x,y,g:GID++}}return null}).filter(Boolean);
 for(let c=0,tr=0;c<n&&cl.length&&tr<400;tr++){const q=cl[c%cl.length],a=Math.random()*TAU,d=rnd(30,110),x=q.x+Math.cos(a)*d,y=q.y+Math.sin(a)*d;
  if(!ok(x,y)||!clearAt(x,y,30))continue;
  const r=Math.random(),u=mkUnit(r<.7?UK_MECH:r<.88?UK_SNIP:UK_TANK,x,y,q.g);u.ms=1;u.slp=1;c++}}

// ===== REGOLA COMUNE: pattuglie dopo ogni obiettivo (vale per tutte le missioni) =====
// Da PAT_N[0] a PAT_N[1] pattuglie di PAT_SZ nemici, in agguato (slp) come le trappole del VIP, più o meno a metà strada fra l'obiettivo (x, y) e l'estrazione.
// Niente pattuglie: deathmatch · missioni con noPatrol · obiettivo a meno di PAT_MIN px dall'estrazione · x assente.
// I punti devono essere calpestabili dalle unità di terra: dentro la mappa, fuori dall'acqua e dal vuoto degli interni, su una cella libera della navigazione.
function misPatrol(x,y){if(x==null||G.mode==1||!authority()||Mi().noPatrol)return;
 const dx=EXT[0]-x,dy=EXT[1]-y,L=Math.hypot(dx,dy);if(L<PAT_MIN)return;const ux=dx/L,uy=dy/L,ri=a=>a[0]+(Math.random()*(a[1]-a[0]+1)|0);
 const ok=(px,py,r)=>px>60&&py>60&&px<WW-60&&py<WH-60&&seaU(px,py)<SEA-100&&!inWater(px,py,r)&&!(M.VD&&xVoid(px,py,r))&&!nav[ncell(px,py)]&&clearAt(px,py,r);
 for(let p=0,np=campPat(ri(PAT_N));p<np;p++){let c=null;   // campagna: Strade libere (nessuna) o Imboscate (una in più)
  for(let tr=0;tr<150&&!c;tr++){const t=rnd(PAT_T[0],PAT_T[1])*L,s=rnd(-PAT_SIDE,PAT_SIDE)*(1+tr/60),px=x+ux*t-uy*s,py=y+uy*t+ux*s;if(ok(px,py,30))c={x:px,y:py}}   // centro della pattuglia (lo scarto laterale si allarga se non trova posto)
  if(!c)continue;const g=GID++;
  for(let i=0,n=ri(PAT_SZ),tr=0;i<n&&tr<80;tr++){const a=Math.random()*TAU,d=rnd(20,110),px=c.x+Math.cos(a)*d,py=c.y+Math.sin(a)*d,r=Math.random(),k=r<.7?UK_MECH:r<.88?UK_SNIP:UK_TANK;
   if(!ok(px,py,k==UK_TANK?40:24))continue;const u=mkUnit(k,px,py,g);u.ms=1;u.slp=1;i++}}}

// ===== ogni fotogramma (host): caserme, estrazione, regole della missione =====
// la missione ha tolto i comandi al giocatore (campo noCtl: per ora solo l'Evasione, durante la cattura)? Restano la mira, la telecamera e la termica.
const misNoCtl=()=>!!(G.started&&!G.baking&&!G.over&&G.mode!=1&&MS&&Mi().noCtl&&Mi().noCtl());
function missionTick(dt){
 if(G.over)return;
 const m=MS,pl=G.vs?plist().filter(q=>!pSide(q)):plist(),D=Mi();   // versus: gli obiettivi li compie solo l'attacco
 for(const o of BAR){if(o.dead||D.defend||G.vs)continue;   // versus: niente produzione a tempo (ondate dei bot ogni VS_WAVE s, vsWave)
 o.barTimer-=dt;if(o.barTimer>0)continue;o.barTimer=BAR_T*(G.vs?VS_BAR_K:1); // caserme: nuovi nemici a tempo, fino al numero iniziale (versus: a metà ritmo, e altrettanti all'attacco)
 const room=Math.min(BAR_SPAWN,G.cap-units.reduce((n,t)=>n+(t.ms||G.vs&&(t.sec||t.owner!=null)?0:1),0));if(room<=0)continue;const g=GID++;let nb=0;
 for(let i=0,tr=0;i<room&&tr<80;tr++){const a=Math.random()*TAU,d=o.r+rnd(50,110),x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d,k=getRandomEnemyType();
  if(x>60&&y>60&&x<WW-60&&seaU(x,y)<SEA-100&&y<WH-60&&((k==UK_JET||k==UK_KAMI)||clearAt(x,y,k==UK_TANK?40:22))){mkUnit(k,x,y,g);i++;nb++;fxSpawn(x,y,'#ff9a3a',10,true)}}if(G.vs&&nb)vsReinf(nb)}
 campTick(dt,pl);   // campagna: cacciatore e bombardamento (PARTE 2)
 if(m.ex){extractTick(dt);if(!D.tickAfterExt)return}   // obiettivo già compiuto: ora conta solo l'estrazione (tickAfterExt: la missione continua a girare, es. i VIP della 10 seguono i giocatori)

 if(D.tick)D.tick(dt,pl)}

// ===== MISSIONI (VERSUS): preparazione sull'host, dopo populate e missionSpawn =====
// 1) punti di rinascita: attacco = partenza + 2 punti ai lati · difesa = oltre gli obiettivi (fino a 3), dalla parte opposta all'attacco
// 2) AI: metà dei nemici della popolazione sparisce (mai quelli della missione: ms) e altrettante unità degli stessi tipi nascono per l'attacco (sec),
//    a gruppi come le originali, dalla parte dell'attacco e lontano dall'AI della difesa; le torrette proteggono i punti di rinascita dell'attacco
const VS_K=new Set([UK_TUR,UK_MECH,UK_JET,UK_KAMI,UK_SNIP,UK_TANK,UK_SWD,UK_APC]);
function vsSetup(){VS.l=[VS_LIVES,VS_LIVES];
 const S0=START,dS=(x,y)=>Math.hypot(x-S0[0],y-S0[1]),fp=(x,y)=>freeNear(clamp(x,250,WW-250),clamp(y,250,WH-250),30);
 let ob=missionMarks().filter(m=>dS(m.x,m.y)>1500).map(m=>[m.x,m.y]);
 if(!ob.length){const p=MD.pts&&MD.pts.length?MD.pts[MD.pts.length-1]:null;ob=[p?[p[0],p[1]]:dS(EXT[0],EXT[1])>1500?[EXT[0],EXT[1]]:[WW-S0[0],WH-S0[1]]]}   // ripieghi: fine del percorso, estrazione, punto opposto alla partenza
 const O=[];for(const o of ob.sort((a,b)=>dS(a[0],a[1])-dS(b[0],b[1])))if(O.length<3&&O.every(q=>Math.hypot(q[0]-o[0],q[1]-o[1])>600))O.push(o);   // obiettivi distinti, i più vicini all'attacco
 const cx=O.reduce((s,o)=>s+o[0],0)/O.length,cy=O.reduce((s,o)=>s+o[1],0)/O.length,dir=Math.atan2(cy-S0[1],cx-S0[0]),D0=VS_SPAWN_D[0],D1=VS_SPAWN_D[1];
 VS.sp[0]=[spawnAt(0),fp(S0[0]+Math.cos(dir+Math.PI/2)*D0,S0[1]+Math.sin(dir+Math.PI/2)*D0),fp(S0[0]+Math.cos(dir-Math.PI/2)*D0,S0[1]+Math.sin(dir-Math.PI/2)*D0)];
 const beyond=(o,da)=>{const a=Math.atan2(o[1]-S0[1],o[0]-S0[0])+(da||0);return fp(o[0]+Math.cos(a)*D1,o[1]+Math.sin(a)*D1)};
 VS.sp[1]=O.length>=3?O.map(o=>beyond(o)):O.length==2?[beyond(O[0]),beyond(O[1]),beyond([cx,cy])]:[beyond(O[0]),beyond(O[0],1.1),beyond(O[0],-1.1)];
 // AI divisa: si toglie una unità su due (in ordine di id: lo stesso risultato a ogni partita con lo stesso schieramento)
 const C=units.filter(u=>!u.ms&&!u.sec&&!u.dead&&VS_K.has(u.k)).sort((a,b)=>a.id-b.id),rm=C.filter((u,i)=>i&1),R=new Set(rm);
 for(const u of rm)u.dead=1;units=units.filter(u=>!R.has(u));for(const r of ROAM)r.us=r.us.filter(u=>!R.has(u));
 const grp=new Map();for(const u of rm){const key=u.g>=0&&u.k===UK_MECH?'g'+u.g:'u'+u.id;if(!grp.has(key))grp.set(key,[]);grp.get(key).push(u.k)}   // squadre di mech: si ricreano intere
 const foes=units.filter(u=>!u.sec),fd=(x,y)=>foes.reduce((m,u)=>Math.min(m,Math.hypot(u.x-x,u.y-y)),1e9),A=VS.sp[0],
  dA=(x,y)=>Math.min(...A.map(s=>Math.hypot(s[0]-x,s[1]-y))),half=(x,y)=>dS(x,y)<Math.hypot(x-cx,y-cy),   // half: più vicino alla partenza che agli obiettivi
  ok=(x,y,r)=>x>150&&y>150&&x<WW-150&&y<WH-150&&!inWater(x,y,r)&&clearAt(x,y,r),turs=[];let made=0;
 for(const ks of grp.values()){const k=ks[0];let c=null;
  if(k===UK_TUR){for(let t=0;t<400&&!c;t++){const s=A[t%A.length],a=Math.random()*TAU,d=rnd(220,520)+t,x=s[0]+Math.cos(a)*d,y=s[1]+Math.sin(a)*d;if(ok(x,y,30)&&turs.every(p=>Math.hypot(p[0]-x,p[1]-y)>220)&&fd(x,y)>VS_AI_GAP*.6)c=[x,y]}if(c)turs.push(c)}
  else for(let t=0;t<800&&!c;t++){const[x,y]=landXY(Math.random,300,150,150);if(k===UK_JET||ok(x,y,k===UK_TANK?40:30))if(dA(x,y)>350&&half(x,y)&&fd(x,y)>VS_AI_GAP*(1-t/800))c=[x,y]}   // la distanza dall'AI della difesa si allenta piano piano
  if(!c)continue;const g=ks.length>1||k===UK_JET?GID++:-1;
  for(let i=0,tr=0;i<ks.length&&tr<60;tr++){const a=Math.random()*TAU,d=i?rnd(45,80):0,x=c[0]+Math.cos(a)*d,y=c[1]+Math.sin(a)*d;if(i&&!clearAt(x,y,20))continue;const u=mkUnit(ks[i],x,y,g);u.sec=1;made++;i++}}
 G.cap=units.reduce((n,u)=>n+(u.ms||u.sec?0:1),0);VS.capA=made;   // le caserme della difesa riempiono fino alla sua metà, i rinforzi dell'attacco fino alla sua
 VS.ob=O.map(o=>[o[0],o[1]]);VS.rr=[0,0,0];VS.wt=6;   // prima ondata quasi subito: porta solo i bot in più alla squadra con meno giocatori
 VS.capD=units.filter(u=>vsBot(u)&&!u.sec).length;VS.capA=units.filter(u=>vsBot(u)&&u.sec).length;   // numeri di partenza delle ondate: solo i bot che si muovono (niente torrette e kamikaze)
 VS.bt=0;vsBalance();   // tutti i bot delle due squadre si dividono subito fra i giocatori della propria squadra
 for(const q of[P,...Object.values(others)])if(q&&pSide(q)===1){const s=vsPoint(q);q.x=s[0];q.y=s[1];q.vx=q.vy=0;if(q!==P){q.tx=s[0];q.ty=s[1];send(NET.conns[q.id],{t:'rs',x:s[0],y:s[1]})}}}   // la difesa parte dai suoi punti
// rinforzi dell'attacco: quante unità ha appena prodotto una caserma della difesa, altrettante nascono attorno a un punto di rinascita dell'attacco (fino a VS.capA)
function vsReinf(n){const have=units.reduce((c,u)=>c+(u.sec&&!u.ms&&u.owner==null&&!u.plWingman&&!u.plTurret?1:0),0),room=Math.min(n,VS.capA-have),S=VS.sp[0];if(room<=0||!S.length)return;
 const s=S[Math.random()*S.length|0],g=GID++;
 for(let i=0,tr=0;i<room&&tr<80;tr++){const a=Math.random()*TAU,d=rnd(160,320),x=s[0]+Math.cos(a)*d,y=s[1]+Math.sin(a)*d,k=getRandomEnemyType();
  if(x>60&&y>60&&x<WW-60&&y<WH-60&&!inWater(x,y,30)&&((k==UK_JET||k==UK_KAMI)||clearAt(x,y,k==UK_TANK?40:22))){const u=mkUnit(k,x,y,g);u.sec=1;i++;fxSpawn(x,y,'#5ee0ff',10,true)}}}

// ===== versus: bot delle due squadre (solo host) =====
// ondate: ogni VS_WAVE s ogni squadra torna al suo numero di partenza (attacco VS.capA, difesa VS.capD meno VS_BAR_LOSS per caserma distrutta),
// più VS_BOT_EXTRA per ogni giocatore umano di differenza alla squadra che ne ha meno · nascono dai punti di rinascita della squadra
// gruppi: TUTTI i bot di una squadra (anche quelli già sulla mappa) si dividono in parti uguali fra i giocatori di quella squadra (vsBalance, ogni 2 s):
// ogni gruppo segue il suo "capo" · se entra o esce un giocatore i gruppi si riequilibrano spostando i bot più vicini al nuovo capo · squadra senza giocatori:
// i bot della difesa tornano all'obiettivo più vicino, quelli dell'attacco restano dove sono · tutto deciso dall'host: ai client arrivano solo le posizioni, come sempre
// ogni VS_LEASH_T s controlla la distanza: oltre VS_LEASH[0] la sua "casa" (hx, hy: pattuglia, ritorno, giro dei volanti) diventa un punto vicino al bersaglio
const vsBot=u=>!!u&&!u.dead&&u.hp>0&&!u.ms&&u.owner==null&&!u.plWingman&&!u.plTurret&&!u.pol&&!u.nav&&!u.aln&&VS_K.has(u.k)&&u.k!==UK_TUR&&u.k!==UK_KAMI;
const vsTeam=t=>[P,...Object.values(others)].filter(q=>q&&pSide(q)===t);
function vsLeash(u){for(const r of ROAM)r.us=r.us.filter(x=>x!==u);u.lsh='p';u.lshT=rnd(.5,3);u.lsp=null}
function vsBalance(){for(let t=0;t<2;t++){const L=vsTeam(t),ids=L.map(q=>q.id),B=units.filter(u=>vsBot(u)&&(u.sec?0:1)===t);
  const C=new Map(ids.map(i=>[i,[]]));for(const u of B){if(!u.lsh)vsLeash(u);if(C.has(u.lsp))C.get(u.lsp).push(u);else u.lsp=null}
  if(!ids.length)continue;const pos=i=>{const q=L.find(q=>q.id===i);return q?[q.x,q.y]:[0,0]},small=()=>ids.reduce((b,i)=>C.get(i).length<C.get(b).length?i:b,ids[0]);
  for(const u of B)if(u.lsp==null){const i=small();u.lsp=i;C.get(i).push(u);u.lshT=rnd(.5,2)}   // bot senza capo: al gruppo più piccolo
  for(let k=0;k<B.length;k++){const lo=small(),hi=ids.reduce((b,i)=>C.get(i).length>C.get(b).length?i:b,ids[0]);if(C.get(hi).length-C.get(lo).length<=1)break;   // gruppi sbilanciati (è entrato un giocatore): passa il bot più vicino al nuovo capo
   const p=pos(lo),G2=C.get(hi);let bi=0;for(let j=1;j<G2.length;j++)if(Math.hypot(G2[j].x-p[0],G2[j].y-p[1])<Math.hypot(G2[bi].x-p[0],G2[bi].y-p[1]))bi=j;const u=G2.splice(bi,1)[0];u.lsp=lo;C.get(lo).push(u);u.lshT=rnd(.5,2)}}}
function vsWave(){const nh=[vsTeam(0).length,vsTeam(1).length],bd=BAR.filter(o=>o.dead).length;
 const want=[VS.capA+VS_BOT_EXTRA*Math.max(0,nh[1]-nh[0]),Math.max(2,VS.capD-VS_BAR_LOSS*bd)+VS_BOT_EXTRA*Math.max(0,nh[0]-nh[1])];
 for(let t=0;t<2;t++){const have=units.reduce((n,u)=>n+(vsBot(u)&&(u.sec?0:1)===t?1:0),0),S=VS.sp[t];let n=Math.min(VS_WAVE_MAX,want[t]-have);if(n<=0||!S.length)continue;
  const Lp=vsTeam(t).filter(q=>q.hp>0&&!q.out),pl=Lp.length?Lp[Math.random()*Lp.length|0]:null,s=pl?[pl.x,pl.y]:S[Math.random()*S.length|0],g=GID++,d0=pl?380:160,d1=pl?620:340;   // i rinforzi arrivano vicino a un giocatore della squadra (fuori dallo schermo), se nessuno è in campo dai punti di rinascita
  for(let i=0,tr=0;i<n&&tr<160;tr++){const a=Math.random()*TAU,d=rnd(d0,d1),x=s[0]+Math.cos(a)*d,y=s[1]+Math.sin(a)*d;let k=getRandomEnemyType();if(k===UK_KAMI||k===UK_TUR)k=UK_MECH;
   if(x>60&&y>60&&x<WW-60&&y<WH-60&&!inWater(x,y,30)&&(k==UK_JET||clearAt(x,y,k==UK_TANK?40:22))){const u=mkUnit(k,x,y,g);if(!t)u.sec=1;vsLeash(u);i++;fxSpawn(x,y,t?'#ff9a3a':'#5ee0ff',10,true)}}}}
function vsBotTick(dt){if(!G.vs||G.over)return;
 VS.wt-=dt;if(VS.wt<=0){VS.wt=VS_WAVE;vsWave();VS.bt=0}
 if((VS.bt=(VS.bt||0)-dt)<=0){VS.bt=2;vsBalance()}   // gruppi: ogni 2 s (pochi bot, costa pochissimo)
 for(const u of units){if(!u.lsh||!vsBot(u))continue;if((u.lshT-=dt)>0)continue;u.lshT=rnd(VS_LEASH_T[0],VS_LEASH_T[1]);
  const t=u.sec?0:1;let T=null;
  const q=u.lsp!=null?vsTeam(t).find(q=>q.id===u.lsp):null;if(q&&q.hp>0&&!q.out)T=[q.x,q.y];else if(q)continue;   // il suo capo (se sta aspettando di rinascere, il gruppo resta dov'è)
  if(!T&&t===1&&VS.ob.length)T=VS.ob.reduce((b,o)=>Math.hypot(o[0]-u.x,o[1]-u.y)<Math.hypot(b[0]-u.x,b[1]-u.y)?o:b);   // obiettivo più vicino (anche quando i difensori aspettano di rinascere)
  if(!T)continue;   // attacco senza giocatori in campo: i bot restano dove sono
  if(Math.hypot(T[0]-u.hx,T[1]-u.hy)<=VS_LEASH[0]&&Math.hypot(T[0]-u.x,T[1]-u.y)<=VS_LEASH[0])continue;   // dentro il guinzaglio: libero
  const a=Math.random()*TAU,r=rnd(VS_LEASH[1],VS_LEASH[2]),p=freeNear(T[0]+Math.cos(a)*r,T[1]+Math.sin(a)*r,30),mv=Math.hypot(p[0]-u.hx,p[1]-u.hy)>150;u.hx=p[0];u.hy=p[1];u.pat=null;
  u.lshR=Math.hypot(T[0]-u.x,T[1]-u.y)>VS_LEASH[0];if(u.lshR){u.rh=1;if(mv)u.path=null;if(!u.vis)u.st=0;u.lshT=rnd(4,6)}}}   // lontano: torna (e ricontrolla presto, il giocatore si muove) · se non vede nemici lascia indagini e ricerche   // troppo lontano: torna verso il suo bersaglio (se sta combattendo con un nemico in vista, prima finisce)

// ===== rete: stato della missione per i client (solo numeri) =====
// [0 stato, 1 zona in corso, 2 suo avanzamento, 3 estrazione] + i numeri della missione (pack / unpack, da indice 4)
function msPack(){const m=MS,z=MD.z&&MD.z[m.cz],D=Mi();
 return[m.st,m.cz|0,z?Math.round(z.p*100)/100:0,m.ex|0].concat(D.pack?D.pack():[])}
function msUnpack(a){const m=MS,D=Mi();m.st=a[0];
 m.cz=a[1];if(MD.z)MD.z.forEach((z,i)=>z.p=i<m.cz?1:i==m.cz?a[2]:0);
 if(D.unpack)D.unpack(a,4);
 m.ex=a[3]|0;if(m.ex==2)extractBegin()}   // chi entra a estrazione in corso parte dal punto giusto
// la parte non-host ricrea gli alleati della missione (stessa struttura, posizione dallo snapshot)
function missionClientInit(){MS={t:G.mt,st:0,al:null,sp:0,wt:0,cz:0,rc:0,hv:null,lx:0,ly:0,hh:0,ex:0,nk:0,nt:0,vans:[],vips:[],sf:0,ls:0,dp:0,cap:0,ct:0,wst:0,ta:0,tt:0,tw:0,tn:0};
 const al=(x,y,hp,rr0)=>({id:-1,al:1,z:0,x,y,tx:x,ty:y,vx:0,vy:0,hp,mhp:hp,rr:rr0,on:0,h:0,s:0,go:0,hold:0,st:0});
 const D=Mi();if(D.clientInit)D.clientInit(al)}

// ===== HUD: testo e barra della missione, triangoli che indicano dove andare =====
function missionInfo(){const m=MS,D=Mi();
 if(m.ex){const d=Math.hypot(P.x-EXT[0],P.y-EXT[1]);if(m.ex==2)return{t:misExt().run,f:1,c:'#5ee0c0'};
  const r=D.extInfo&&D.extInfo();if(r)return r;
  return{t:misExt().all,f:clamp(1-(d-extR())/3500,0,1),c:'#5ee0c0'}}
 return D.info?D.info():{t:'Distruggi tutti i nemici e le caserme',f:-1}}
function missionMarks(){const m=MS,o=[];
 if(m.ex){if(m.ex==1)o.push({x:EXT[0],y:EXT[1],c:'#5ee0c0'});return o}
 const D=Mi();if(D.marks)D.marks(o);else barMarks(o);
 if(D.marks&&campRecOn())barMarks(o);   // campagna, Ricognizione: anche le caserme segnate nei primi secondi
 return o}


// ====================================================================================================
//                                               MISSIONI                                              
// ====================================================================================================


// ####################################################################################################
// ##### MISSIONE 0 · STERMINIO
// ##### Sterminio (classica): distruggi tutte le caserme e tutti i nemici. Si sceglie solo esplicitamente (mai a caso).
// ####################################################################################################
misDef(0,{
 name:'Sterminio',
 story:"Le caserme nemiche rimpiazzano le perdite subite ad un ritmo per noi insostenibile... sembrano beffarsi dei nostri sforzi, e noi non facciamo progressi. Il comando ha ordinato lo sterminio totale: distruggi ogni caserma e annienta tutte le forze ostili in un colpo solo. Eliminarli ci fa comodo, ma il punto è mandare un chiaro messaggio: dateci più nemici che noi ci divertiamo a sterminarli!",
 camp:{b:'Il nemico presidia il settore con forze notevoli, rifornite costantemente dalle sue caserme, e si crede al sicuro. Stermina ogni nemico e caserma come atto dimostrativo, fagli capire che non importa quanti soldati schiera, noi possiamo spazzarli via tutti, per altro divertendoci nel farlo!',
  bv:[['cmd','Senza {cmd} l’esercito nemico è nel panico, ma presidia ancora il settore con forze notevoli e per ora si crede al sicuro. Stermina ogni nemico e caserma come atto dimostrativo: fagli capire che se il loro capo non ha avuto scampo, figuriamoci loro!'],
   ['sab','Con le difese del settore a pezzi il nemico è più vulnerabile, ma presidia ancora l’area con forze notevoli. Stermina ogni nemico e caserma come atto dimostrativo, fagli capire che non importa quanti soldati schiera, noi possiamo spazzarli via tutti, per altro divertendoci nel farlo!'],
   ['fwd','Dalla nostra base avanzata il settore è sotto controllo, ma il nemico presidia ancora l’area con forze notevoli pensa di poter resistere. Stermina ogni nemico e caserma come atto dimostrativo, fagli capire che non importa quanti soldati schiera, noi possiamo spazzarli via tutti, per altro divertendoci nel farlo!']],
  bf:'Il nemico ha ritirato ogni forza rimasta nel settore: è la sua ultima resistenza, non ha più riserve né rinforzi. Stermina ogni nemico e distruggi le caserme: quando l’ultimo soldato nemico cade, la guerra è vinta... nessuno potrà più opporsi.',
  bfv:[['cmd','Senza {cmd} il comando nemico è allo sbando, ma i suoi ultimi soldati si sono asserragliati nel settore in un’ultima resistenza disperata. Stermina ogni nemico e distruggi le caserme: quando l’ultimo soldato cade, la guerra è vinta. Nessun altro oserà pù opporsi.'],
   ['sab','Le difese nemiche sono a pezzi e i suoi ultimi soldati si sono asserragliati nel settore in un’ultima resistenza disperata, senza riserve né rinforzi. Stermina ogni nemico e distruggi le caserme: quando l’ultimo soldato cade, la guerra è vinta. Il nostro controllo sulla regione sarà totale.'],
   ['ally','Gli alleati hanno circondato ed isolato il nemico: i suoi ultimi soldati si sono asserragliati nel settore in un’ultima resistenza disperata, senza riserve né rinforzi. Stermina ogni nemico e distruggi le caserme: quando l’ultimo soldato cade, la guerra è vinta. Nessuno oserà mai più opporsi a questa alleanza.']],
  w:'Il settore è stato pacificato...e abbiamo mandato un chiaro messaggio al nemico: ci siamo divertiti nel farlo!',l:'Forse avevamo sottovalutato la forza del nemico. Questo fallimento ci sia di lezione.',sw:[],sl:[],
  fw:'Non resta un solo soldato nemico nel settore: l’ultima resistenza è stata spezzata e le caserme sono macerie. Il nemico non ha più un esercito, la guerra è vinta. Opporsi a noi significa tramutarsi in cenere.',fl:'L’ultima resistenza nemica ha tenuto: i suoi soldati hanno respinto i nostri attacchi e ora hanno le forze per riprendersi la regione. Non ci sono più uomini né mezzi, la nostra eliminazione è la giusta conseguenza per questa sconfitta.'},
 unlock:['pierce'],
 dir:{dev:({has,lf})=>has('sab')||has('cmd')?3:lf?1:2,fin:({has})=>1+(has('cmd')?2:0)+(has('sab')?2:0)},
 tick(dt,pl){if(!units.some(u=>u.k<UK_HUM&&!u.nav&&!u.sec)&&BAR.every(o=>o.dead)&&!(G.vs&&[P,...Object.values(others)].some(q=>q&&pSide(q)===1&&!q.out)))objDone('Nemici e caserme distrutti.')},   // versus: anche la difesa umana va eliminata   // !sec: torrette, wingman e droni dei giocatori non contano
 info:()=>({t:'Distruggi tutti i nemici e le caserme',f:-1})
});


// ####################################################################################################
// ##### MISSIONE 1 · SCORTA CONVOGLIO
// ##### Scorta convoglio: il convoglio parte quando un giocatore lo raggiunge e va su strada fino alla città di arrivo; barricate (MD.blk) da distruggere.
// ####################################################################################################
// percorso del convoglio (MD.pts, MD.cl lunghezze cumulate, MD.sg larghezza delle strade per tratto)
function plen(p){let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return L}
function pathAt(s){const p=MD.pts,c=MD.cl;s=clamp(s,0,MD.len);let i=1;while(i<c.length-1&&c[i]<s)i++;const a=p[i-1],b=p[i],u=clamp((s-c[i-1])/((c[i]-c[i-1])||1),0,1);return{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,h:Math.atan2(b[1]-a[1],b[0]-a[0])}}
function wAt(s){const c=MD.cl;let i=1;while(i<c.length-1&&c[i]<s)i++;for(const g of MD.sg)if(i>=g.i0&&i<=g.i1)return g.w;return MD.sg[MD.sg.length-1].w}
misDef(1,{
 name:'Scorta convoglio',
 story:"Un convoglio di rifornimenti deve attraversare il territorio ostile via terra per raggiungere la base avanzata. L'antiaerea nemica domina il cielo, ma anche le strade sono pattugliate dal nemico. Scorta il convoglio fino alla meta e difendilo dagli agguati, il nostro avamposto non può resistere senza munizioni e donne da compagnia!",
 camp:{b:'Un convoglio di rifornimenti deve attraversare territorio nemico per raggiungere un avamposto, ma bisogna passare via terra per evitare la possente difesa anti-aerea nemica. Aprigli la strada e scortalo fino a destinazione.',
  bv:[['hard','Le difese nemiche del settore sono state rinforzate: il convoglio dovrà aprirsi la strada tra imboscate e blocchi stradali ancora più letali.'],
   ['fleet','La flotta nemica controlla ancora il mare e ogni rifornimento via nave finisce sul fondo: resta solo la strada, sotto l’antiaerea e tra le pattuglie nemiche. Aprigli la strada e scortalo fino a destinazione.']],
  w:'Il convoglio è arrivato al nostro avamposto: ora l’avamposto ha armi sufficienti per difendere l’area e lanciare missioni offensive.',l:'Il convoglio è stato distrutto: le scorte dell’avamposto sono ridotte al minimo, riusciranno a malapena a difendersi ma non per molto, e di certo non ad aiutarci.',sw:['sup'],sl:['noSup']},
 unlock:['grlm'],
 dir:{open:3,dev:({has})=>has('noSup')?4:1},
 th:[0,1,2,3,4,5,6,7,8,9,10,11,12,13],                // all'aperto: strade fra città · interni: da una stanza a una stanza lontana
 need:()=>misVar()=='porto'?['p','g','g']:['g','g'],   // variante di campagna "Dal porto": serve anche un porto da cui partire
 static(K){const{sites,mkBlk}=K;secNavBuild();
   if(M.hi){const pts=roomRoute(1500);if(!pts)return false;   // interni: percorso fra due stanze lontane, una sola "strada" larga come un corridoio
    MD.pts=pts;MD.sg=[{i0:0,i1:pts.length-1,w:60}];MD.cl=[0];for(let i=1;i<pts.length;i++)MD.cl.push(MD.cl[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));MD.len=MD.cl[pts.length-1];
    for(const f of[.3,.55,.78]){const q=pathAt(MD.len*f),b=mkBlk(q.x,q.y,q.h,26,wAt(MD.len*f)+50,400);b.ps=MD.len*f;MD.blk.push(b)}
    return true}
   // griglia da veicolo di questa mappa (serve ai raccordi dentro i siti intermedi; ogni tentativo di mappa è diverso)
   const E=M.links.filter(r=>r.lk&&r.pts&&r.pts.length>1&&sites.includes(r.lk[0])&&sites.includes(r.lk[1])&&r.lk[0].k!='c'&&r.lk[1].k!='c'),cands=[];let it=0;
   // tragitti possibili: si attraversano città e siti intermedi; ogni città raggiunta abbastanza lontana (dalla base e, in linea d'aria, dalla partenza) è una meta possibile, ma la ricerca prosegue oltre
   const walk=(node,segs,L,used)=>{for(const e of E){if(++it>CONV_IT)return;const fw=e.lk[0]===node,bw=e.lk[1]===node;if(!fw&&!bw||segs.some(s=>s.e===e))continue;
     const nx=fw?e.lk[1]:e.lk[0];if(used.has(nx))continue;const nl=L+plen(e.pts);if(nl>CONV_LMAX)continue;
     const sg=segs.concat([{e,rev:!fw}]);
     if(isTown(nx)&&nl>=CONV_LREJ){const f=sg[0],a=f.rev?f.e.pts[f.e.pts.length-1]:f.e.pts[0],b=fw?e.pts[e.pts.length-1]:e.pts[0];   // a = partenza, b = arrivo
      if(dSt({x:b[0],y:b[1]})>OBJ_MIN&&Math.hypot(b[0]-a[0],b[1]-a[1])>=CONV_DMIN)cands.push({sg,L:nl,k:rtCls(a[0],a[1])})}
     if(sg.length<CONV_SEGS){used.add(nx);walk(nx,sg,nl,used);used.delete(nx)}}};
   if(misVar()=='porto')for(const T of sites)if(T.k=='p'&&dSt(T)>1500){it=0;walk(T,[],0,new Set([T]))}   // variante "Dal porto": il convoglio parte dal porto (se non ci sono tragitti, si torna alle città)
   if(!cands.length)for(const T of sites)if(isTown(T)&&dSt(T)>1500){it=0;walk(T,[],0,new Set([T]))}
   if(!cands.length)return false;
   cands.sort((a,b)=>a.k-b.k||b.L-a.L);   // prima chi parte più lontano dalla base (RT_START), poi sempre il più lungo: si costruiscono i primi CONV_TRY e si tiene quello con il percorso reale più lungo
   // tratti in fila: dove due strade arrivano a capi diversi dello stesso sito, raccordo da veicolo (come il convoglio nemico); se il raccordo non arriva, il candidato è scartato
   const build=c=>{const pts=[],sg=[];for(const s of c.sg){const q=s.e.pts.map(a=>a.slice());if(s.rev)q.reverse();const i0=pts.length,l=pts[pts.length-1];
     if(l&&Math.hypot(q[0][0]-l[0],q[0][1]-l[1])>120){const p=trkNav(l[0],l[1],q[0][0],q[0][1]),e=p&&p[p.length-1];if(!p||Math.hypot(e[0]-q[0][0],e[1]-q[0][1])>60)return null;for(const w of p)pts.push([w[0],w[1]])}
     for(const a of q){if(pts.length&&Math.hypot(a[0]-pts[pts.length-1][0],a[1]-pts[pts.length-1][1])<2)continue;pts.push(a)}sg.push({i0,i1:pts.length-1,w:s.e.w})}
    return{pts,sg,L:plen(pts)}};
   let best=null;for(const c of cands.slice(0,CONV_TRY)){if(best&&c.k>best.k)break;const r=build(c);if(r&&(!best||r.L>best.L)){best=r;best.k=c.k}}
   if(!best)return false;const pts=best.pts,sg=best.sg;
   if(rtCls(pts[0][0],pts[0][1])>=RT_START.length||dSt({x:pts[pts.length-1][0],y:pts[pts.length-1][1]})<=OBJ_MIN)return false;
   MD.pts=pts;MD.sg=sg;MD.cl=[0];for(let i=1;i<pts.length;i++)MD.cl.push(MD.cl[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));MD.len=MD.cl[pts.length-1];
   for(const f of[.3,.55,.78]){const q=pathAt(MD.len*f),b=mkBlk(q.x,q.y,q.h,26,wAt(MD.len*f)+50,400);b.ps=MD.len*f;MD.blk.push(b)}
   return true},
 spawn(S){const{put,squad,al}=S;
 {const L=MD.len,q0=pathAt(0);MS.al=al(q0.x,q0.y,CONV_HP,2,M.hi?20:30*US*VK,q0.h);MS.al.s=0;MS.al.go=0;MS.al.hold=0;
  for(const f of[.2,.45,.7,.9]){const q=pathAt(L*f),w=wAt(L*f),sd=Math.random()<.5?-1:1;squad(q.x+Math.cos(q.h+1.5708)*sd*(w/2+150),q.y+Math.sin(q.h+1.5708)*sd*(w/2+150),2,0,90,true)}
  for(const f of[.15,.4,.62,.82]){const q=pathAt(L*f),w=wAt(L*f),sd=Math.random()<.5?-1:1;put(UK_TUR,q.x+Math.cos(q.h+1.5708)*sd*(w/2+260),q.y+Math.sin(q.h+1.5708)*sd*(w/2+260),0,60,-1)}}},
 tick(dt,pl){const m=MS,al=m.al;
 {
  if(!al.go){if(pl.some(q=>Math.hypot(q.x-al.x,q.y-al.y)<250)){al.go=1;al.on=1;announce('Il convoglio è in marcia: proteggilo!')}}
  else{const blocked=MD.blk.some(o=>!o.dead&&o.ps-al.s<110&&o.ps-al.s>-30),foes=units.some(t=>!t.dead&&!t.slp&&aiFoe(t)&&(t.k<UK_HUM||t.st==2)&&Math.hypot(t.x-al.x,t.y-al.y)<330),lonely=!pl.some(q=>Math.hypot(q.x-al.x,q.y-al.y)<1300);
   al.hold=blocked?1:foes?2:lonely?3:0;if(!al.hold)al.s=Math.min(MD.len,al.s+CONV_V*TEST_SPD*dt);
   const q=pathAt(al.s);al.x=q.x;al.y=q.y;al.h=q.h;al.vx=al.hold?0:Math.cos(q.h)*CONV_V;al.vy=al.hold?0:Math.sin(q.h)*CONV_V;
   if(al.hp<=0){al.on=0;finish(1,'Convoglio distrutto: missione fallita')}else if(al.s>=MD.len-2)objDone('Il convoglio è arrivato a destinazione!',al.x,al.y)}}},
 info(){const al=MS.al;if(!al)return{t:'',f:-1};
  return{t:al.go?['Scorta il convoglio fino alla meta','Il convoglio è bloccato: distruggi la barricata','Il convoglio è sotto attacco: elimina i nemici','Il convoglio ti aspetta: restagli vicino'][al.hold|0]:'Raggiungi il convoglio per farlo partire',f:al.go?al.s/MD.len:0,c:'#4aa3ff',h:al.hp/al.mhp};},
 marks(o){const al=MS.al;if(al)o.push({x:al.x,y:al.y,c:'#4aa3ff'});else barMarks(o)},
 pack(){const a=MS.al;return a?[Math.round(a.x),Math.round(a.y),Math.max(0,Math.ceil(a.hp)),Math.round(a.s),a.hold|0,a.go?1:0,Math.round((a.h||0)*100)/100]:[0,0,0,0,0,0,0]},
 unpack(a,i){const al=MS.al;if(al){al.tx=a[i];al.ty=a[i+1];al.hp=a[i+2];al.s=a[i+3];al.hold=a[i+4];al.go=a[i+5];al.on=a[i+5];al.h=a[i+6]}},
 clientInit(al){const q=pathAt(0);MS.al=al(q.x,q.y,CONV_HP,M.hi?20:30*US*VK)},
 engine:()=>MS.al&&MS.al.hp>0?MS.al:null,   // motore del convoglio (aiMoveSnd in AGveh.js)
 drawUnder(){
 if(MD.pts){ctx.save();ctx.strokeStyle='rgba(74,163,255,.5)';ctx.lineWidth=6;ctx.setLineDash([26,22]);ctx.beginPath();MD.pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();ctx.restore()}},   // percorso tratteggiato
 drawWorld(){const al=MS.al;if(!al)return;
  // arrivato a destinazione: casse scaricate dietro al camion (solo grafica locale; compaiono una dopo l'altra)
  if((MS.ex||(MD.len&&al.s>=MD.len-2))&&al.hp>0){if(al.crT==null)al.crT=performance.now();   // MS.ex: estrazione avviata dall'arrivo del convoglio (arriva ai client con msPack): non dipende da MD.len sul client
   const k=(performance.now()-al.crT)/1000,h=al.h||0,c=Math.cos(h),s=Math.sin(h),bk=M.hi?34:46,
    CR=[[-6,-14,13,.15],[-6,14,12,-.2],[-22,-20,12,.5],[-20,4,14,.05],[-24,24,11,-.4],[-38,-10,13,.3],[-36,14,12,-.1]];   // [dietro, lato, lato della cassa, rotazione] rispetto al retro del camion
   if(typeof seen!=='function'||seen(al.x-c*(bk+20),al.y-s*(bk+20),false)){ctx.save();
    CR.forEach((q,i)=>{const a=clamp((k-i*.28)/.25,0,1);if(a<=0)return;
     const x=al.x-c*(bk-q[0]*-1+0)+c*q[0]-s*q[1],y=al.y-s*bk+s*q[0]+c*q[1],z=q[2]*(.7+.3*a);
     ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.rotate(h+q[3]);
     ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(-z/2+2,-z/2+2,z,z);                                         // ombra
     ctx.fillStyle='#9a6b36';ctx.strokeStyle='#3d2610';ctx.lineWidth=1.2;ctx.fillRect(-z/2,-z/2,z,z);ctx.strokeRect(-z/2,-z/2,z,z);
     ctx.strokeStyle='#6b4520';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-z/2,-z/6);ctx.lineTo(z/2,-z/6);ctx.moveTo(-z/2,z/6);ctx.lineTo(z/2,z/6);   // assi
     ctx.moveTo(-z/2,-z/2);ctx.lineTo(z/2,z/2);ctx.stroke();                                                           // rinforzo in diagonale
     ctx.fillStyle='#4b5a2a';ctx.fillRect(-z/2+1.5,-1,z-3,2);                                                          // striscia verde militare
     ctx.restore()});
    ctx.restore()}}
  if(!dsHides('vip'))drawAlly(al,'conv')}
});


// ####################################################################################################
// ##### MISSIONE 2 · ESTRAZIONE VIP
// ##### Estrazione VIP: raggiungi l’edificio del VIP (MD.vb), restaci vicino finché si unisce a te e scortalo fino all’estrazione.
// ####################################################################################################
misDef(2,{
 name:'Estrazione VIP',
 story:"Un prezioso informatore è rimasto intrappolato in un edificio sorvegliato. Raggiungilo, convincilo a seguirti (con le buone questa volta!) e scortalo fino al punto di estrazione. Le informazioni che ha memorizzato valgono ben più della sua vita, ma se non è vivo non può riferircele, quindi questa volta non riportare solo i pezzi!",
 camp:{b:'{Vip}, uno scienziato chiave della resistenza, ha sottratto al nemico una preziosa nuova tecnologia oltre ad informazioni vitali, ma ora è bloccato in un edificio nemico. Recuperalo e scortalo all’estrazione. Questa volta... vivo magari.',
  bv:[['noSup','Senza rifornimenti la resistenza locale è allo stremo e {vip} è l’ultima speranza di recuperare nuove risorse ed un vantaggio tecnologico per non essere spazzati via. Recuperalo e portalo al sicuro.']],
  w:'{Vip} è in salvo e ha consegnato i piani del nemico ed una preziosa nuova tecnologia.',l:'{Vip} è nelle mani del nemico: la resistenza è cieca senza informazioni vitali.',sw:['vip'],sl:['noVip']},
 unlock:['shield'],vipBonus:1,
 dir:{open:2,dev:({lf})=>lf?2:1},
 extShow:1,
 static(K){const{fr,shuf}=K;const c=shuf(fr.filter(o=>(o.tw||o.is)&&dSt(o)>OBJ_MIN));if(!c.length)return false;const o=c[0];o.vipB=1;o.pal=PAL_VIP;o.hp=o.m=100000;MD.vb=o;MD.d0=Math.hypot(o.x-EXT[0],o.y-EXT[1]);return true},
 spawn(S){const{put,squad,al}=S;
 {const b=MD.vb;MS.al=al(b.x,b.y,VIP_HP,0,16*US,0);MS.al.st=0;
  for(let i=0;i<2;i++)put(UK_TUR,b.x,b.y,b.r+110,b.r+230,-1);squad(b.x,b.y,3,b.r+90,b.r+220,false)}},
 tick(dt,pl){const m=MS,al=m.al;
 {const b=MD.vb;
  if(!al.st){const gr=pl.filter(q=>!q.z&&Math.hypot(q.x-b.x,q.y-b.y)<b.r+90);m.rc=clamp(m.rc+(gr.length?dt:-dt*.5),0,VIP_T);
   if(m.rc>=VIP_T){const a=Math.atan2(START[1]-b.y,START[0]-b.x);let x=b.x+Math.cos(a)*(b.r+40),y=b.y+Math.sin(a)*(b.r+40);
    for(let k=1;k<14&&!clearAt(x,y,14);k++){const aa=a+k*.55;x=b.x+Math.cos(aa)*(b.r+40+k*6);y=b.y+Math.sin(aa)*(b.r+40+k*6)}
    al.x=x;al.y=y;al.st=1;al.on=1;announce('VIP recuperato! Scortalo fino al punto di estrazione');vipTrap(al);misPatrol(b.x,b.y)}}
  else{const gr=pl.filter(q=>!q.z&&Math.hypot(q.x-al.x,q.y-al.y)<=VIP_SEE*US);al.vx=al.vy=0;if(!gr.length)al.wds=0;   // nessun giocatore a terra entro VIP_SEE: resta fermo (niente scatti verso chi è lontano)
   if(gr.length&&!(al.inV>=0)){const T=gr.reduce((a,c)=>Math.hypot(a.x-al.x,a.y-al.y)<Math.hypot(c.x-al.x,c.y-al.y)?a:c),dx=T.x-al.x,dy=T.y-al.y,d=Math.hypot(dx,dy)||1;
    const r=(al.rr||16*US)-2*US,gx=T.x-dx/d*90*US,gy=T.y-dy/d*90*US;   // meta: poco dietro al giocatore, dal lato del VIP
    if(!followDash(al,gx,gy,T,dt,r)&&d>110*US)followStep(al,gx,gy,VIP_V*TEST_SPD,r,dt)}   // a bordo di un mezzo (al.inV) la posizione la dà il mezzo (vehVipTick)
   if(al.hp<=0){al.on=0;finish(1,'Il VIP è stato ucciso: missione fallita')}else if(Math.hypot(al.x-EXT[0],al.y-EXT[1])<EXT_R)objDone('VIP in salvo!')}}},
 info(){const m=MS,al=m.al;if(!al)return{t:'',f:-1};
  return al.st?{t:'Scorta il VIP fino al punto di estrazione (base di partenza)',f:1-clamp(Math.hypot(al.x-EXT[0],al.y-EXT[1])/MD.d0,0,1),c:'#5ee0c0',h:al.hp/al.mhp}:{t:'Raggiungi l’edificio segnalato e restaci vicino da terra',f:m.rc/VIP_T,c:'#5ee0c0'};},
 marks(o){const al=MS.al;if(al)o.push(al.st?{x:EXT[0],y:EXT[1],c:'#5ee0c0'}:{x:MD.vb.x,y:MD.vb.y,c:'#5ee0c0'});else barMarks(o)},
 pack(){const m=MS,a=m.al;return a?[Math.round(a.x),Math.round(a.y),Math.max(0,Math.ceil(a.hp)),a.st|0,a.hold|0,Math.round(m.rc*10)/10,Math.round((a.h||0)*100)/100,a.inV>=0?a.inV:-1]:[0,0,0,0,0,0,0,-1]},   // inV: VIP a bordo di un mezzo (-1 = a piedi)
 unpack(a,i){const m=MS,al=m.al;if(al){al.tx=a[i];al.ty=a[i+1];al.hp=a[i+2];al.st=a[i+3];al.on=a[i+3];al.hold=a[i+4];m.rc=a[i+5];al.h=a[i+6];al.inV=a[i+7]!=null?a[i+7]|0:-1}},
 clientInit(al){MS.al=al(MD.vb.x,MD.vb.y,VIP_HP,16*US)},
 vipList(out){if(MS.al)out.push(MS.al)},vipActive:w=>!!w.st,   // il VIP sale sui veicoli dei giocatori dopo essere stato recuperato
 extVips(list){if(MS.al&&MS.al.st&&MS.al.hp>0)list.push({id:'vip',x:MS.al.x,y:MS.al.y,ci:2})},   // il VIP sale PER PRIMO sulla dropship
 drawWorld(){if(MS.al&&MS.al.st&&!dsHides('vip')&&!(MS.al.inV>=0))drawAlly(MS.al,'vip')}
});


// ####################################################################################################
// ##### MISSIONE 3 · SABOTAGGIO
// ##### Sabotaggio: distruggi centrale elettrica, radar e serbatoio (MD.tg). La centrale distrutta spegne le torrette vicine.
// ####################################################################################################
misDef(3,{
 name:'Sabotaggio',
 story:"Tre strutture alimentano la macchina da guerra nemica: una centrale elettrica, un radar e un serbatoio di carburante. Distruggile tutte per paralizzare le operazioni nel settore. Spoiler: la centrale alimenta le torrette difensive nei dintorni ed anche le ricariche degli smartphone nemici! Ci rimarranno malissimo!",
 camp:{b:'Alcune strutture chiave sono essenziali per le difese nemiche. Senza queste strutture le difese nemiche perderanno molta della loro efficacia e coordinazione. Distruggile tutte.',
  bv:[['sup','Con i rifornimenti arrivati all’avamposto ora puoi colpire più a fondo: distruggi le strutture chiave che alimentano le difese nemiche.'],['vip','{Vip} ha individuato i punti deboli della difesa nemica: distruggi le strutture chiave che alimentano le difese nemiche e la loro efficacia crollerà drasticamente.']],
  w:'Le difese nemiche del settore sono a pezzi: il nemico ora è più vulnerabile.',l:'Il sabotaggio è fallito: il nemico ora ha rinforzato e decentralizzato i punti deboli che alimentano le sue difese, sarà più difficile indebolire le difese nemiche.',sw:['sab'],sl:['hard']},
 unlock:['w'+W_GRN],
 dir:{open:2,dev:({has})=>has('sup')?3:2},
 need:()=>misVar()=='hangar'?['a','g']:['g'],   // variante di campagna "Hangar": serve l'aeroporto
 static(K){const{fr,shuf}=K;
   if(misVar()=='hangar'){   // variante "Hangar": i bersagli sono gli edifici più grandi dell'aeroporto lontano dalla partenza (se manca, sabotaggio normale)
    for(const s of shuf(K.sites.filter(s=>s.k=='a'&&dSt(s)>OBJ_MIN))){const hg=K.blds.filter(o=>!o.dead&&o.ty=='house'&&!o.sp&&!o.bar&&Math.hypot(o.x-s.x,o.y-s.y)<s.r).sort((p,q)=>q.w*q.h-p.w*p.h).slice(0,3);
     if(hg.length<2)continue;hg.forEach(o=>{o.tg='hangar';o.pal=PAL_PLANT+2;o.hp=o.m=Math.round(o.hp*1.5)});MD.tg=hg;return true}}
   const pool=shuf(fr.filter(o=>o.tw&&dSt(o)>OBJ_MIN&&o.w>=150&&o.h>=150)),pick=[];
   for(const o of pool){if(pick.length>=3)break;if(pick.every(p=>Math.hypot(o.x-p.x,o.y-p.y)>900))pick.push(o)}
   if(pick.length<3)return false;const kinds=['plant','radar','tank'];pick.forEach((o,i)=>{o.tg=kinds[i];o.pal=PAL_PLANT+i;o.hp=o.m=Math.round(o.hp*1.5)});MD.tg=pick;return true},
 spawn(S){const{put,squad}=S;
 {for(const o of MD.tg){put(UK_TUR,o.x,o.y,o.r+110,o.r+230,-1);squad(o.x,o.y,2,o.r+90,o.r+220,false)}}},
 tick(dt,pl){
 {
  for(const o of MD.tg)if(o.dead&&!o.pd){o.pd=1;misPatrol(o.x,o.y)}   // ogni struttura distrutta: pattuglie verso l'estrazione
  for(const o of MD.tg)if(o.dead&&o.tg=='plant'&&!o.fx){o.fx=1;for(const t of units)if(t.k==UK_TUR&&Math.hypot(t.x-o.x,t.y-o.y)<PLANT_R)t.dis=PLANT_T;announce('Centrale distrutta: le torrette vicine sono spente')}
  if(MD.tg.every(o=>o.dead))objDone('Sabotaggio riuscito!')}},
 info(){const n=MD.tg.filter(o=>o.dead).length,nm={plant:'centrale',radar:'radar',tank:'serbatoio',hangar:'hangar'};return{t:'Strutture distrutte '+n+'/'+MD.tg.length+' · restano: '+(MD.tg.filter(o=>!o.dead).map(o=>nm[o.tg]).join(', ')||'-'),f:n/MD.tg.length,c:'#ffb02e'}},
 marks(o){for(const t of MD.tg)if(!t.dead)o.push({x:t.x,y:t.y,c:'#ffb02e'})}
});


// ####################################################################################################
// ##### MISSIONE 4 · CACCIA AL VIP
// ##### Caccia al VIP: trova ed elimina il bersaglio d’élite (k = UK_ELITE) che si sposta fra le città.
// ####################################################################################################
misDef(4,{
 name:'Caccia al VIP',
 story:"Un comandante d'élite nemico sta seminando caos e distruzione nelle nostre difese. Corazzato, armato pesantemente, scortato. Le ultime informazioni lo collocano nella zona indicata. Trovalo, affrontalo e neutralizzalo: fagli vedere chi è il più grosso e cattivo nella valle!",
 camp:{b:'{Cmd} si muove tra le città del settore, seminando distruzione e gravi perdite tra le nostre difese. Pare che abbia una nuova tecnologia ed armi efficacissime. Sta seminando il terrore tra le nostre difese, ma la sua leggenda finisce qua. Trovalo ed eliminalo, in modo spettacolare se possibile.',
  bv:[['vip','{Vip} ha scoperto dove si trova {cmd}: è il momento di prendere l’iniziativa e colpirlo quando non se lo aspetta. Questa volta invece di subire i suoi attacchi saremo noi ad attaccarlo.'],['pilots','I superstiti hanno visto dove si trova il terrore delle nostre difese: {cmd}: è il momento di colpirlo mentre non se lo aspetta invece di subire sempre la sua offensiva.']],
  w:'{Cmd} è caduto: l’esercito nemico è nel panico per la brutale eliminazione della sua leggenda. Ora sono facili prede dei nostri attacchi.',l:'{Cmd} è sfuggito al tentativo di assassinio, mantenendo l’aura leggendaria che lo avvolge, e ora è più cauto e più pericoloso, ed i suoi soldati ancora più motivati.',sw:['cmd'],sl:['cmdLive']},
 unlock:['plasma'],
 dir:{dev:({has})=>has('vip')||has('pilots')?4:1},
 need:()=>['g','g'],
 static:()=>MD.wp.length>=2,          // il bersaglio d'élite gira fra le città (MD.wp)
 spawn(S){const{put,squad}=S;
 {let h=null;const w0=Math.random()*MD.wp.length|0;
  for(let k=0;k<MD.wp.length&&!h;k++){const w=MD.wp[(w0+k)%MD.wp.length];if(Math.hypot(w[0]-START[0],w[1]-START[1])>OBJ_MIN+260)h=put(UK_ELITE,w[0],w[1],0,260,GID++)}
  for(let tr=0;tr<800&&!h;tr++){const[x,y]=landXY(Math.random,500,300,300);if(dSt({x,y})>OBJ_MIN&&clearAt(x,y,30)){h=mkUnit(UK_ELITE,x,y,GID++);h.ms=1}}
  if(h){h.wi=(w0+1)%MD.wp.length;MS.hv=h;MS.lx=h.x;MS.ly=h.y;MS.hh=h.hp;squad(h.x,h.y,2,90,170,false)}}},
 tick(dt,pl){const m=MS;
 {const h=m.hv;m.sp=Math.max(0,m.sp-dt);
  if(h){if(pl.some(q=>Math.hypot(q.x-h.x,q.y-h.y)<(q.z?SPOT_AIR:Math.max(WEAPONS[q.w].range,WEAPONS[W_MG].range)*1.1))){m.sp=6;m.lx=h.x;m.ly=h.y}
   m.hh=h.hp;if(h.hp<=0)objDone('Bersaglio d’élite eliminato!',h.x,h.y)}}},
 info(){const m=MS;
  return m.sp>0?{t:'Bersaglio d’élite avvistato: neutralizzalo!',f:m.hh/UT[UK_ELITE].hp,c:'#ff4a4a'}:{t:'Individua il bersaglio d’élite · ultimo avvistamento: '+regione(m.lx,m.ly),f:-1};},
 marks(){},   // niente marker: il bersaglio d'élite non è segnalato da un triangolo rosso (sarebbe sempre visibile anche nella nebbia)
 pack(){const m=MS;return[m.sp>0?1:0,Math.round(m.lx),Math.round(m.ly),Math.max(0,Math.ceil(m.hh))]},   // avvistato · ultimo avvistamento · vita del bersaglio
 unpack(a,i){const m=MS;m.sp=a[i];m.lx=a[i+1];m.ly=a[i+2];m.hh=a[i+3]}
});


// ####################################################################################################
// ##### MISSIONE 5 · CONQUISTA AVAMPOSTO
// ##### Conquista avamposto: occupa con il Grunt due zone (MD.z) una dopo l’altra, resistendo alle ondate.
// ####################################################################################################
misDef(5,{
 name:'Conquista avamposto',
 story:"Due avamposti strategici controllano facilmente il settore e il comando li vuole entrambi. Occupa le zone designate con il Grunt, respingi i contrattacchi nemici e mantieni il controllo fino al completamento della conquista. Come dice sempre il comandante: quel che è tuo... è mio, quel che è mio... è mio!",
 camp:{b:'Ci servono avamposti per organizzare le nostre difese nella zona e far partire attacchi verso il nemico. Al tempo stesso dobbiamo indebolire il nemico: occupa gli avamposti nemici e difendili dal contrattacco nemico finché non sono in sicurezza.',
  bv:[['sab','Le difese indebolite del nemico ti permettono di occupare facilmente gli avamposti nemici: conquistali e difendili dai contrattacchi finchè non sono in sicurezza.']],
  w:'Gli avamposti nemici ora sono nostri: la resistenza locale ora ha una base avanzata da cui può far partire attacchi verso il nemico.',l:'L’assalto agli avamposti nemici è stato respinto: non siamo riusciti ad insediarci nella zona ed il nemico è libero di contrattaccare con ancora maggior forza.',sw:['fwd'],sl:['noFwd']},
 unlock:['turret'],
 dir:{open:3,dev:1},
 need:()=>['g','g'],
 // radure tenute libere dalla mappa per le zone: esterni (missionKeep in AGmap.js) · interni (gRoomTypes in AGgenIn.js)
 keep:{n:2,ds:1,cl:KOTH_R*.6+30,d0:0,rd:380,wet:KOTH_R+50,road:0},keepIn:{n:2,r:190},
 zones:1,
 static(K){const{towns,shuf,MR,mr}=K;for(const s of shuf(towns)){if(MD.z.length>=2)break;if(MD.z.some(z=>Math.hypot(z.x-s.x,z.y-s.y)<1200))continue;
    const kp=(M.keep||[]).find(k=>k.s===s.id);for(let tr=0;tr<200;tr++){const a=MR()*TAU,d=tr<40?0:mr(0,380),x=kp&&!tr?kp.x:s.x+Math.cos(a)*d,y=kp&&!tr?kp.y:s.y+Math.sin(a)*d;
     if(dSt({x,y})>OBJ_MIN&&!inWater(x,y,KOTH_R+40)&&M.obs.every(o=>Math.hypot(x-o.x,y-o.y)>o.r+KOTH_R*.6)&&!M.bridges.some(b=>Math.hypot(x-b.x,y-b.y)<b.L/2+KOTH_R)){MD.z.push({x,y,r:KOTH_R,p:0});break}}}
   if(MD.z.length<2)return false;for(const z of MD.z)zonaRipari(z,MR);return true},   // un po' di copertura dentro ogni zona
 tick(dt,pl){zonesTick(dt,pl,()=>objDone('Avamposti conquistati!'),'Avamposto conquistato! Raggiungi il prossimo')},
 info:()=>zonesInfo(i=>'l’avamposto '+(i+1)+'/'+MD.z.length),
 marks:zonesMarks
});


// ####################################################################################################
// ##### MISSIONE 6 · SABOTAGGIO NUCLEARE
// ##### Sabotaggio nucleare: conquista il sito nucleare, poi raggiungi l’estrazione prima della detonazione (onda d’urto su tutta la mappa).
// ####################################################################################################
// ===== esplosione nucleare =====
// NK è un'animazione LOCALE: in rete passano solo MS.nk (0 niente, 1 conto alla rovescia, 2 esplosa) e MS.nt (secondi) — vedi pack
const NK={on:0,t:0,x:0,y:0,wiped:0,s2:0};
// sito catturato: parte il timer e compaiono nemici (dormienti) tra il sito e l'estrazione; vipTrap già li piazza lungo quella linea
function nukeArm(z){objDone('Sito nucleare conquistato! Detonazione tra '+NK_T+' secondi.');MS.nk=1;MS.nt=NK_T;vipTrap(z);vipTrap(z)}
function nukeGo(){if(MS.nk==2)return;MS.nk=2;nukeBegin(0)}
// onda d'urto: raggio = NK.v·t · arriva all'estrazione in NK_SW_ARR s e copre tutta la mappa in al massimo NK_SW_MAX s (NK.T = fine dell'onda)
const NK_SW_ARR=2.6,NK_SW_MAX=6,NK_SW_B=300;   // NK_SW_B = spessore del fronte (px del mondo)
function nukeBegin(t0){const z=MD.z[0];NK.on=1;NK.t=t0||0;NK.x=z.x;NK.y=z.y;
 const dE=Math.hypot(EXT[0]-z.x,EXT[1]-z.y),D=Math.max(Math.hypot(z.x,z.y),Math.hypot(WW-z.x,z.y),Math.hypot(z.x,WH-z.y),Math.hypot(WW-z.x,WH-z.y))+NK_SW_B;
 NK.v=Math.max(900,dE/NK_SW_ARR,D/NK_SW_MAX);NK.T=D/NK.v;
 NK.wiped=NK.t>=NK.T?1:0;NK.s2=NK.t>.5?1:0;if(NK.wiped)nukeWipe()}
// distrugge all'istante ogni ostacolo distruttibile (senza passare da dirtyObs: ogni client lo fa da sé)
function nukeWipe(){for(const o of M.obs)if(!o.dead&&!o.ind){o.hp=0;o.dead=1}for(let i=0;i<CIV.n;i++)if(!CIV.d[i])CIV.d[i]=3;for(let i=0;i<SKY.n;i++)skyKill(i,null,1,1);navBuild()}
// il fronte dell'onda spazza ciò che raggiunge: ostacoli, auto, macchine volanti, nemici (esplosioni solo per ciò che è a schermo)
function nukeSweep(R){const R2=R*R,x=NK.x,y=NK.y,vx0=camX-100,vy0=camY-100,vx1=camX+W/zoom+100,vy1=camY+H/zoom+100,vis=(a,b)=>a>vx0&&a<vx1&&b>vy0&&b<vy1;
 for(const o of M.obs){if(o.dead||o.ind)continue;const dx=o.x-x,dy=o.y-y;if(dx*dx+dy*dy>=R2)continue;o.hp=0;o.dead=1;if(vis(o.x,o.y))fxBoom(o.x,o.y,o.t=='b'?'struct':'tree',o.t=='b'?Math.min(90,Math.max(FXS,o.r*.9)):FXS*.8)}
 for(let i=0;i<CIV.n;i++){if(CIV.d[i])continue;const dx=CIV.X[i]-x,dy=CIV.Y[i]-y;if(dx*dx+dy*dy<R2)CIV.d[i]=3}
 for(let i=0;i<SKY.n;i++){if(SKY.D[i])continue;const dx=SKY.X[i]-x,dy=SKY.Y[i]-y;if(dx*dx+dy*dy<R2)skyKill(i,null,1,!vis(SKY.X[i],SKY.Y[i]))}
 if(authority())for(const u of units){if(u.dead)continue;const dx=u.x-x,dy=u.y-y;if(dx*dx+dy*dy<R2){u.hp=0;u.dead=1;u.kb=-1}}}
function nukeTick(dt){if(!NK.on)return;NK.t+=dt;const t=NK.t,R=NK.v*t;
 // suoni solo quando il fronte raggiunge il giocatore (ear), non al lampo iniziale
 if(!NK.s1&&R>=Math.hypot(NK.x-ear.x,NK.y-ear.y)){NK.s1=1;NK.s1t=t;sfx(SFX_LIST.nuke,1)}
 if(NK.s1&&!NK.s2&&t>=NK.s1t+1.5){NK.s2=1;sfx(SFX_LIST.crash,1)}
 if(NK.wiped)return;nukeSweep(R);
 if(t<NK.T)return;NK.wiped=1;nukeWipe();                         // l'onda ha coperto tutta la mappa
 if(authority())for(const u of units){u.hp=0;u.dead=1;u.kb=-1}
 const sv=q=>MS.ex==2&&!(G.vs&&pSide(q)===1);   // in salvo: a bordo delle dropship (versus: la difesa non sale, quindi muore)
 if(!sv(P))P.hp=0;for(const q of Object.values(others))if(!sv(q))q.hp=0;if(MS.ex<2&&authority())finish(1,'Esplosione nucleare: missione fallita')}   // chi non è in estrazione muore (in cooperativa: identico a prima, MS.ex==2 vale quando G.ext è acceso)

// ===== esplosione nucleare: lampo bianco crescente → bianco pieno → velo di polvere grigio/marrone all'80% =====
function drawNuke(){if(!NK.on)return;const t=NK.t,c=ctx;c.save();
 const sx=(NK.x-camX)*zoom,sy=(NK.y-camY)*zoom,Rs=NK.v*Math.min(t,NK.T)*zoom;
 // interno dell'onda: grigio quasi opaco (costo: 1 path + 1 fill a frame)
 if(Rs>2){c.beginPath();c.arc(sx,sy,Rs,0,TAU);c.fillStyle='rgba(70,70,70,.95)';c.fill()}
 if(t<NK.T){const B=NK_SW_B*zoom,
   g=c.createRadialGradient(sx,sy,Math.max(0,Rs-B),sx,sy,Math.max(1,Rs+B*.15));   // dentro il fronte: terra bruciata · fronte: arancione → giallo · fuori: niente
  g.addColorStop(0,'rgba(140,72,30,.35)');g.addColorStop(.55,'rgba(230,110,25,.75)');g.addColorStop(.85,'rgba(255,200,90,.95)');g.addColorStop(1,'rgba(255,180,80,0)');
  c.fillStyle=g;c.fillRect(0,0,W,H)}
 else{const f=clamp((t-NK.T)/NK_FADE,0,1),e=f*f*(3-2*f),   // dopo l'onda: terra bruciata → velo di polvere (122,111,98) all'80%
  r=Math.round(140+(122-140)*e),gg=Math.round(72+(111-72)*e),b=Math.round(30+(98-30)*e),a=.55+(.8-.55)*e;
  c.fillStyle='rgba('+r+','+gg+','+b+','+a+')';c.fillRect(0,0,W,H)}
 if(t<NK_FLASH){const k=1-t/NK_FLASH;c.fillStyle='rgba(255,255,255,'+(.99*k)+')';c.fillRect(0,0,W,H)}   // lampo lontano della detonazione: si spegne in NK_FLASH s
 c.restore()}
misDef(6,{
 name:'Sabotaggio nucleare',
 story:"Bombardando dall'orbita non riusciamo a penetrare le difese nemiche, ma il nemico in zona ha un sito nucleare attivo... hehehe... Il comando ne ordina la distruzione, sarà più devastante di un bombardamento! Conquista la zona, piazza l'ordigno e allontanati. Hai "+NK_T+" secondi prima della detonazione. Chi resta indietro non torna... o torna come cenere se il vento tira in questa direzione.",
 camp:{b:'Sappiamo che il nemico utilizza dispositivi nucleari, e ora sappiamo dove si trovano. Anche se la loro difesa anti-aerea blocca ogni nostro bombardamento, praticamente hanno una bomba nucleare già pronta dietro le loro linee, basta solo farla esplodere. Conquista il sito, innesca la detonazione e raggiungi l’estrazione prima che esploda.',
  bv:[['cmdLive','{Cmd} è sempre più agguerrito e intenzionato ad usare il suo arsenale nucleare... ma solo se questo non esplode prima! Conquista il sito nucleare, innesca la detonazione e raggiungi l’estrazione prima che esploda.'],
   ['ship','La nave spaziale che abbiamo rubato ci dà il controllo dell’orbita, ma l’antiaerea nemica blocca comunque ogni bombardamento: comunque l’arsenale nucleare nemico è come una bomba già pronta dietro le loro linee, basta solo farla esplodere. Conquista il sito, innesca la detonazione e raggiungi l’estrazione prima che esploda.'],
   ['noShip','Il nemico ha ripreso la sua nave spaziale e ci sovrasta dall’orbita, tuttavia l’arsenale nucleare nemico è come una bomba già pronta dietro le loro linee: basta solo farla esplodere. Conquista il sito, innesca la detonazione e raggiungi l’estrazione prima che esploda.']],
  w:'L’arsenale nemico non esiste più, è stato spazzato via ed ora non restano che ceneri e rimasugli di quello che era un grande esercito.',l:'L’arsenale nucleare è rimasto saldamente nelle mani del nemico, ed ora sicuramente lo userà contro le nostre difese, con effetti devastanti.',sw:[],sl:[],
  fw:'L’arsenale nemico non esiste più: {cmd} ha perso la sua arma finale ed il suo esercito, la guerra è vinta e dovrà accettare le nostre condizioni. Potremmo perfino offrigli un lavoro...',
  fwv:[['cmd','L’arsenale nemico non esiste più: con {cmd} già caduto, il nemico non ha più né un capo né un’arma finale, e il suo esercito è allo sbando. La guerra è vinta per annientamento totale, da parte nostra è un perfetto esempio di strategia militare.']],
  fl:'L’arsenale nucleare è rimasto intatto sotto il controllo nemico: la resistenza locale è stata spazzata via, non possiamo più opporci al nemico, è finita.'},
 unlock:['stealth'],
 dir:{dev:({has})=>has('cmdLive')||has('hard')?2:1,fin:({has})=>1+(has('cmdLive')?2:0)+(has('hard')?2:0)+(has('noFwd')?1:0)},
 need:r=>[r<.5?'n':'k'],              // silos ICBM o centrale nucleare
 zones:1,noPatrol:1,                    // niente pattuglie: la fuga ha già il conto alla rovescia e le trappole di nukeArm
 static(K){const{sites,shuf}=K;const c=shuf(sites.filter(q=>(q.k=='n'||q.k=='k')&&dSt(q)>OBJ_MIN));if(!c.length)return false;MD.z=[zoneAt(c[0])];MD.sk=c[0].k;return true},   // un solo sito nucleare a caso: silos ICBM ('n') o centrale ('k')

 tick(dt,pl){zonesTick(dt,pl,z=>nukeArm(z),'Avamposto conquistato! Raggiungi il prossimo')},
 info:()=>zonesInfo(()=>MD.sk=='k'?'la centrale nucleare':'il sito ICBM'),
 marks:zonesMarks,
 // estrazione con il conto alla rovescia: timer scaduto = esplode (i giocatori non in estrazione muoiono); con le dropship in arrivo il timer si ferma
 extTick(dt){const m=MS;
 if(m.nk==1&&m.ex<2){m.nt-=dt;if(m.nt<=0){m.nt=0;nukeGo()}}         // timer scaduto: esplode, i giocatori non in estrazione muoiono (con le dropship in arrivo il timer si ferma)
 if(m.nk==1&&m.ng>0){m.ng-=dt;if(m.ng<=0){m.ng=0;nukeGo()}}         // l'ultima dropship sta ripartendo: detonazione
},
 extHold:()=>MS.nk==2,
 extStart(){const m=MS;if(m.nk==1)m.ng=2.4+DS_T.hover+.8+DS_T.turn+.35*Math.max(0,DS.ships.length-1)+.2},   // arrivo + sosta + giro dell'ultima dropship (vedi dsExtract): esplode mentre se ne vanno
 extBusy:()=>MS.nk&&!NK.wiped,          // nucleare: si vince appena l'onda d'urto ha coperto la mappa
 extInfo(){const m=MS;return m.nk==1?{t:'DETONAZIONE NUCLEARE tra '+Math.ceil(m.nt)+' s · tutti i giocatori all’estrazione!',f:clamp(m.nt/NK_T,0,1),c:'#ff4a4a'}
  :m.nk==2?{t:'Detonazione nucleare!',f:-1}:null},
 pack(){const m=MS;return[m.nk|0,Math.round((m.nk==2?NK.t:m.nt||0)*10)/10]},
 unpack(a,i){const m=MS;m.nk=a[i]|0;if(m.nk==1)m.nt=+a[i+1]||0;else if(m.nk==2&&!NK.on)nukeBegin(+a[i+1]||0)},
 reset(){NK.on=0},anim:nukeTick,drawScreen:drawNuke
});


// ####################################################################################################
// ##### MISSIONE 7 · RUBA LA NAVE SPAZIALE
// ##### Ruba la nave spaziale: conquista centrale energetica e cantiere spaziale, poi imbarcati sulla nave (che decolla).
// ####################################################################################################
// ===== decollo della nave =====
// SH è un'animazione LOCALE (ogni client la fa partire da sé quando l'estrazione inizia)
const SH={on:0,t:0,o:null,x:0,y:0,a:0},SH_BOARD=1.2,SH_LIFT=1.6,SH_FLY=6.5;
function shipBegin(){const o=MD.ship;if(!o||SH.on)return;Object.assign(SH,{on:1,t:0,o,x:o.x,y:o.y,a:o.a});sfxAt(SFX_LIST.toAir,.9,o.x,o.y,0)}
function shipTick(dt){if(!SH.on)return;SH.t+=dt;const o=SH.o,t=SH.t;
 if(t<SH_LIFT+3&&Math.random()<.9){const a=Math.random()*TAU,d=60+Math.random()*180;fxSpawn(o.x+Math.cos(a)*d,o.y+Math.sin(a)*d,'#c9b99a',3,true,50)}   // polvere dei motori
 if(t>=SH_LIFT&&!o.dead){o.dead=1;navRefresh(o);sfxAt(SFX_LIST.toAir,1,o.x,o.y,0)}   // lo scafo sparisce (non collide più) e da qui lo disegna drawShip
 if(t>=SH_LIFT+SH_FLY)SH.on=0}
// ===== nave spaziale che decolla (missione 7): bacino vuoto + scafo che sale, ingrandisce e accelera verso la prua =====
function drawShip(){if(!SH.on)return;const o=SH.o,t=SH.t,u=clamp((t-SH_LIFT)/SH_FLY,0,1),k=u*u,x=SH.x+Math.cos(SH.a)*k*3200,y=SH.y+Math.sin(SH.a)*k*3200,sc=1+u*1.8;
 if(t<SH_LIFT)return;                                           // prima del decollo lo scafo è ancora l'edificio normale
 const gh={shape:o.alt?'ship':'cruiser',alt:o.alt,x:SH.x,y:SH.y,w:o.w,h:o.h,a:SH.a,v:0,id:o.id,pr:[],hp:1,m:1};   // interni: decolla il drone spaziale
 ctx.save();ctx.globalAlpha=1;if(!o.alt)drawSpecial({...gh,gone:1},1,1);   // bacino vuoto
 ctx.translate(SH.x+u*150,SH.y+u*220);ctx.rotate(SH.a);ctx.fillStyle='rgba(0,0,0,'+.28*(1-u)+')';ctx.fillRect(-o.w*.45,-o.h*.36,o.w*.9,o.h*.72);ctx.restore();   // ombra a terra che si stacca
 ctx.save();ctx.translate(x,y);ctx.scale(sc,sc);ctx.translate(-x,-y);drawSpecial({...gh,x,y,fl:1},1,1);
 ctx.translate(x,y);ctx.rotate(SH.a);                           // fiamme dei 4 motori
 for(const ty of[-.4,-.14,.14,.4]){ctx.fillStyle='rgba(143,227,255,'+(.35+.3*Math.random())+')';ctx.beginPath();ctx.ellipse(-o.w*.46-18,ty*o.h/2,10+22*u,6,0,0,TAU);ctx.fill()}
 ctx.restore()}
misDef(7,{
 name:'Ruba la nave spaziale',
 story:"Una nave spaziale nemica è in fase di rifornimento al cantiere... a noi piace davvero tanto... deve essere nostra. Una nave in più per noi ed una in meno per loro in un colpo solo. Conquista la centrale energetica per alimentare i sistemi di bordo, poi raggiungi la nave e prendi il volo. Se ti avanza tempo al posto della nave lasciagli un post-it: grazie del regalo, poi vi renderemo i missili nucleari... accesi.",
 camp:{b:'Un’opportunità rara: una nave spaziale del nemico è in cantiere per riparazioni e rifornimenti. Rubare quella nave significa di colpo una nave in più per noi ed una in meno per il nemico. Conquista la centrale energetica che la alimenta e il cantiere spaziale che la trattiene, poi raggiungi la nave e imbarcati: decolla e lascia il settore.',
  bv:[['vip','{Vip} conosce i sistemi della nave spaziale nemica ferma in cantiere e sa come rubarla: conquista la centrale energetica e il cantiere, poi imbarcati e fai decollare la nave.'],
   ['pilots','I superstiti dello schianto sanno pilotare le navi nemiche: una nave spaziale è ferma in cantiere per riparazioni, e si può rubare. Conquista la centrale energetica e il cantiere, poi imbarcati e fai decollare la nave.'],
   ['sab','Con le difese del settore a pezzi puoi tentare il colpo grosso: una nave spaziale nemica è ferma in cantiere per riparazioni. Conquista la centrale energetica e il cantiere, poi imbarcati: la nave sarà un’arma decisiva per la resistenza.'],
   ['hard','Il nemico ha rinforzato le difese del settore, ma la sua nave spaziale in cantiere vale ogni rischio. Conquista la centrale energetica e il cantiere, poi imbarcati e scappa con la nave prima che finiscano le riparazioni.']],
  w:'La nave spaziale del nemico ora è nostra: ha lasciato il settore ed è in orbita sotto il nostro controllo, e i suoi sistemi di puntamento ci permettono di guidare attacchi nucleari sui bersagli che marchiamo. Il nemico ci ha fatto proprio un bel regalo.',l:'La nave spaziale è rimasta a terra in mano al nemico, che sta completando le riparazioni. Finché resta ferma in cantiere possiamo riprovarci, ma non per molto.',sw:['ship'],sl:['noShip'],
  fw:'La nave spaziale che abbiamo sottratto al nemico è in orbita: la resistenza locale ora ha un’arma decisiva, con il supporto orbitale e perfino i loro codici il nemico è spacciato. La guerra è vinta... grazie a questo splendido massacro atomico unilaterale che vedete sui monitor in tempo reale.',fl:'La nave spaziale è rimasta a terra in mano al nemico che ha terminato le riparazioni. Appena tornata in orbita la nave ha cominciato a bombardare le nostre difese con armi nucleari. Proprio mentre parliamo gli scudi stanno cedendo e il prossimo colpo ci ridurrà in cenere. Almeno non sopravviveremo al nostro fallimento. Ammirate la luce...'},
 unlock:['w'+W_NUK],
 dir:{dev:({has})=>has('vip')||has('sab')?3:1,fin:({has})=>1+(has('vip')?3:0)+(has('sab')?2:0)},
 th:[0,1,2,3,4,5,6,7,8,9,10,11,12,13],                // all'aperto: cantiere spaziale con la nave · interni: drone spaziale in una stanza, centrale e hangar = altre due stanze
 need:()=>['y','k'],
 zones:1,
 static(K){if(M.hi){   // interni: 3 stanze diverse lontane dalla partenza (centrale, hangar, drone)
   const o=roomFit(150,40,[],0);if(!o)return false;o.alt='proto';o.ind=1;o.v=0;o.id=M.obs.length;M.obs.push(o);gAdd(o);
   const zs=[],ok=s=>s.k=='r'&&s!==o.room&&s.g&&s.g.bb,cs=(M.sp||[]).filter(ok).map(s=>({x:(s.g.bb[0]+s.g.bb[2])/2,y:(s.g.bb[1]+s.g.bb[3])/2,s})).filter(q=>dSt(q)>OBJ_MIN&&clearAt(q.x,q.y,40)).map(q=>[MSR(),q]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]);   // mescolate dal seed (MSR)
   for(const q of cs){if(zs.length>=2)break;if(zs.every(z=>z.s!==q.s&&Math.hypot(z.x-q.x,z.y-q.y)>800))zs.push(q)}
   if(zs.length<2){M.obs.pop();o.dead=1;return false}
   MD.z=zs.map(q=>({x:q.x,y:q.y,r:KOTH_R,p:0}));MD.ship=o;EXT[0]=o.x;EXT[1]=o.y;return true}
const{sites}=K;const pl=sites.find(q=>q.k=='k'&&dSt(q)>OBJ_MIN)||sites.find(q=>q.k=='i'&&dSt(q)>OBJ_MIN)||sites.find(q=>q.k=='c'&&dSt(q)>OBJ_MIN),yd=sites.find(q=>q.k=='y'&&dSt(q)>OBJ_MIN),sh=M.obs.find(o=>o.shape=='cruiser');
   if(!pl||!yd||!sh)return false;MD.z=[zoneAt(pl),zoneAt(yd)];MD.ship=sh;EXT[0]=sh.x;EXT[1]=sh.y;return true},
 tick(dt,pl){zonesTick(dt,pl,()=>objDone('Cantiere conquistato!'),'Centrale energetica conquistata! Raggiungi il cantiere spaziale')},
 info:()=>zonesInfo(i=>i?'il cantiere spaziale':'la centrale energetica'),
 marks:zonesMarks,
 // l'estrazione è la nave stessa (EXT = posizione della nave, vedi static)
 ext:{r:SHIP_R,label:'NAVE SPAZIALE',to:' Raggiungi la nave spaziale!',go:'La nave spaziale sta per decollare!',run:'La nave spaziale sta decollando…',all:'Obiettivo compiuto! Tutti i giocatori alla nave spaziale'},
 extBegin:shipBegin,extBusy:()=>SH.on,
 reset(){SH.on=0},anim:shipTick,drawAir:drawShip,hideAll:()=>SH.on&&SH.t>=SH_BOARD   // hideAll: i mech sono a bordo, non si disegnano
});


// ####################################################################################################
// ##### MISSIONE 8 · GUARDIA DI SICUREZZA
// ##### Guardia di sicurezza: presidia l’edificio del meeting (MD.mb), poi proteggi i furgoni dei VIP dalle ondate. Missione di difesa (defend).
// ####################################################################################################
// ===== missione 8: guardia di sicurezza =====
// Fase 1: raggiungere e presidiare l'edificio del meeting (nessun nemico). Fase 2: ogni SEC_GAP s parte un ciclo: SEC_WAVES ondate nemiche a SEC_SPAWN_D dall'edificio,
// poi (a SEC_LEAD s) un furgone blindato con un VIP che guida fino all'edificio (se lo tocca, il VIP è salvo). Le guardie alleate (units con sec=1) non rinascono.

function secSpawn(){units.length=0;PQ.length=0;G.cap=0;secNavBuild();   // niente nemici all'inizio (e niente caserme: vedi missionTick)
 const b=MD.mb,g=GID++,kinds=[UK_MECH,UK_MECH,UK_MECH,UK_SNIP,UK_TANK,UK_TUR,UK_TUR],d1=Math.max(SEC_ALLY_D,b.r+120);
 for(let i=0;i<SEC_ALLY_N;i++){const k=kinds[i%kinds.length];
  for(let tr=0;tr<250;tr++){const a=Math.random()*TAU,d=rnd(b.r+50,d1),x=b.x+Math.cos(a)*d,y=b.y+Math.sin(a)*d;
   if(x>60&&y>60&&x<WW-60&&seaU(x,y)<SEA-100&&y<WH-60&&clearAt(x,y,k==UK_TANK?40:k==UK_TUR?30:22)){const u=mkUnit(k,x,y,g);u.sec=1;u.ms=1;u.hp=u.mhp=Math.round(u.hp*1.3);u.ar=(k==UK_TUR?0:6);break}}}}
// il punto è libero e da lì (senza alberi/rocce di mezzo) si arriva a piedi fino all'edificio? (evita nemici incastrati subito dopo la nascita)
function secReach(x,y){if(NAVV[ncell(x,y)])return false;const p=secPath(x,y),l=p[p.length-1],b=MD.mb;return Math.hypot(l[0]-b.x,l[1]-b.y)<b.r+350}
// punto di nascita valido per il tipo k, a partire dalla direzione a0: se non si trova, allarga angolo e distanza e poi rilassa i requisiti. Il tipo NON cambia mai.
function secSpot(k,a0){const b=MD.mb,fly=k==UK_JET||k==UK_KAMI,r=k==UK_TANK?40:22;
 for(let tr=0;tr<450;tr++){const f=tr/450,
   a=a0+rnd(-.5,.5)*(1+f*11),                        // da ±0,5 rad fino al cerchio intero
   d=SEC_SPAWN_D*rnd(.94-f*.4,1.06+f*.2),            // da ±6% fino a 0,54–1,26 volte la distanza standard
   x=b.x+Math.cos(a)*d,y=b.y+Math.sin(a)*d;
  if(!(x>60&&y>60&&x<WW-60&&seaU(x,y)<SEA-100&&y<WH-60))continue;
  if(fly)return{x,y,a};
  if(tr<150?(clearAt(x,y,r)&&secReach(x,y)):tr<300?clearAt(x,y,r):!inWater(x,y,r))return{x,y,a}}   // 1) libero e raggiungibile  2) solo libero (waveUnstick penserà al resto)  3) almeno non in acqua
 return null}
function secWave(){const b=MD.mb,g=GID++;let c=0;
 const pr=secSpot(1,Math.random()*TAU),a0=pr?pr.a:Math.random()*TAU;   // direzione dell'ondata: scelta su un punto valido per i mezzi di terra, così l'ondata resta compatta
 for(let i=0;i<SEC_WAVE_N;i++){const k=getRandomEnemyType(),s=secSpot(k,a0);   // tipo estratto una sola volta: le percentuali di getRandomEnemyType restano intatte
  if(!s)continue;
  waveUnit(mkUnit(k,s.x,s.y,g),b.x,b.y,b.r);c++;fxSpawn(s.x,s.y,'#ff9a3a',10,true)}
 if(c)announce('Ondata di nemici in arrivo!')}
function secVan(){const b=MD.mb;let best=null;
 if(!M.hi)for(let tr=0;tr<40&&!best;tr++){const a=Math.random()*TAU,x=b.x+Math.cos(a)*SEC_VAN_D,y=b.y+Math.sin(a)*SEC_VAN_D;   // all'aperto vola: basta un punto dentro la mappa, lontano dalla partenza
  if(x>150&&y>150&&x<WW-150&&y<WH-150&&dSt({x,y})>=600)best={x,y,p:null}}
 for(let tr=0;tr<24&&!best;tr++){const a=Math.random()*TAU,x=b.x+Math.cos(a)*SEC_VAN_D,y=b.y+Math.sin(a)*SEC_VAN_D;
  if(x<150||y<150||x>WW-150||seaU(x,y)>SEA-250||y>WH-150||dSt({x,y})<600||!clearAt(x,y,30))continue;
  if(NAVV[ncell(x,y)])continue;const p=secPath(x,y),l=p[p.length-1];if(Math.hypot(l[0]-b.x,l[1]-b.y)<b.r+280){const R=b.r+40,sw0=p.length;p.push([b.x+R,b.y],[b.x-R,b.y],[b.x,b.y-R],[b.x,b.y+R]);best={x,y,p,sw0}}}   // si parte solo da punti da cui un percorso arriva fino all'edificio; poi attraversa est-ovest e nord-sud
 if(!best){const a=Math.random()*TAU;best={x:clamp(b.x+Math.cos(a)*SEC_VAN_D*.6,150,WW-150),y:clamp(b.y+Math.sin(a)*SEC_VAN_D*.6,150,WH-150),p:null}}
 MS.dp++;MS.vans.push({id:-10-MS.dp,n:MS.dp,al:1,van:1,z:0,fly:M.hi?0:1,x:best.x,y:best.y,vx:0,vy:0,hp:SEC_VAN_HP,mhp:SEC_VAN_HP,drG:3,rr:26*US*VK,on:1,h:Math.atan2(b.y-best.y,b.x-best.x),path:best.p,sw0:best.sw0,swp:0,pi:0,pt:best.p?3:0});
 announce('VIP '+MS.dp+'/'+SEC_VIP_N+' in arrivo: proteggi il furgone!')}
function secTick(dt,pl){const m=MS,b=MD.mb,z=MD.z[0];
 if(b.dead){finish(1,'Edificio del meeting distrutto: missione fallita');return}
 if(!m.cap){const inside=pl.some(q=>!q.z&&Math.hypot(q.x-z.x,q.y-z.y)<z.r);z.p=clamp(z.p+(inside?dt/SEC_CAP_T:-dt/SEC_CAP_T*.5),0,1);
  if(z.p>=1){m.cap=1;m.cz=1;m.ct=-SEC_FIRST;m.wd=0;m.vd=0;announce('Zona conquistata! I VIP stanno per arrivare: difendi l’edificio.')}return}
 
 if(m.sf>=SEC_SAFE)m.wst=1;   // abbastanza VIP al sicuro: niente più ondate né altri furgoni
 if(!m.wst){m.ct+=dt;
  const nw=m.dp>=SEC_VIP_LATE?SEC_WAVES_LATE:SEC_WAVES;
  while(m.wd<nw&&m.ct>=m.wd*SEC_WAVE_GAP){secWave();m.wd++}
  if(!m.vd&&m.ct>=SEC_LEAD){m.vd=1;secVan()}
  if(m.vd&&m.dp<SEC_VIP_N&&m.ct>=SEC_GAP){m.ct=0;m.wd=0;m.vd=0}}
 for(let i=m.vans.length-1;i>=0;i--){const v=m.vans[i];
  if(v.hp<=0){m.vans.splice(i,1);m.ls++;fxBoom(v.x,v.y,'unit',60*US*VK);sfxAt(SFX_LIST.boom,1,v.x,v.y,0);announce('VIP perso! ('+m.ls+' su '+(SEC_FAIL+1)+' tollerati: al '+(SEC_FAIL+1)+'° la missione fallisce)');continue}
  const l=toLocal(b,v.x,v.y);if(bsd(b,l[0],l[1])<60){m.vans.splice(i,1);m.sf++;fxSpawn(v.x,v.y,'#5ee0c0',18,true,45);sfxAt(SFX_LIST.toGrunt,.8,v.x,v.y,0);announce('VIP in salvo! ('+m.sf+'/'+SEC_VIP_N+')');continue}   // entro 60 px dal muro dell'edificio: il VIP è in salvo e il furgone svanisce
  if(v.fly){const a=Math.atan2(b.y-v.y,b.x-v.x),sp=SEC_VAN_V*SEC_VAN_FLY*TEST_SPD;v.vx=Math.cos(a)*sp;v.vy=Math.sin(a)*sp;v.x+=v.vx*dt;v.y+=v.vy*dt;v.h+=clamp(ad(a,v.h),-3*dt,3*dt);continue}   // in volo: dritto all'edificio, niente percorsi né ostacoli
  v.pt-=dt;if(v.pt<=0&&!v.swp){v.pt=3;const p=secPath(v.x,v.y),R=b.r+40;v.sw0=p.length;p.push([b.x+R,b.y],[b.x-R,b.y],[b.x,b.y-R],[b.x,b.y+R]);v.path=p;v.pi=0}
  let tx=b.x,ty=b.y;if(v.path){while(v.pi<v.path.length-1&&Math.hypot(v.path[v.pi][0]-v.x,v.path[v.pi][1]-v.y)<50)v.pi++;if(v.sw0!=null&&v.pi>=v.sw0){v.swp=1;if(v.pi===v.path.length-1&&Math.hypot(v.path[v.pi][0]-v.x,v.path[v.pi][1]-v.y)<50)v.pi=v.sw0}tx=v.path[v.pi][0];ty=v.path[v.pi][1]}
  const a=Math.atan2(ty-v.y,tx-v.x);v.vx=Math.cos(a)*SEC_VAN_V*TEST_SPD;v.vy=Math.sin(a)*SEC_VAN_V*TEST_SPD;v.x+=v.vx*dt;v.y+=v.vy*dt;v.h+=clamp(ad(a,v.h),-4*dt,4*dt);
  v.sk=(v.sk||0)+dt;if(v.sk>=1.5){if(Math.hypot(v.x-(v.lx==null?-1e4:v.lx),v.y-(v.ly==null?-1e4:v.ly))<30){v.pt=0;v.rs=(v.rs||0)+1;if(v.rs>=3){v.gh=3;v.rs=0}}else v.rs=0;v.lx=v.x;v.ly=v.y;v.sk=0}   // bloccato da 1,5 s: nuovo percorso; dopo 3 volte attraversa gli ostacoli per 3 s
  if(v.gh>0)v.gh-=dt;else push(v,v.rr-6,0)}
 if(m.ls>SEC_FAIL){finish(1,'Troppi VIP uccisi: missione fallita');return}
 if(m.wst&&!secFoes().length)objDone('I VIP sono al sicuro e le minacce sono state eliminate!')}
misDef(8,{
 name:'Guardia di sicurezza',
 story:"Devi proteggere un edificio strategico sede di un meeting vitale. Dieci VIP verranno di persona per l'occasione con furgoni blindati. I nemici arriveranno sicuramente, attirati come mosche sullo sterco. Le guardie alleate ti copriranno, ma non ce la faranno da sole. Lo so... lo so... qui nessuno vuole fare il babysitter... ma vediamo il lato positivo: ci saranno molti nemici da massacrare e non dovremo nemmeno cercarli, verrano loro da noi! Ah...non perdere più di tre VIP o la missione fallirà.",
 camp:{b:'Dieci delegati delle regioni nostre alleate raggiungono un vertice segreto, uno alla volta, in furgoni blindati. Discuteranno e decideranno se supportare la nostra causa oppure no. L’edificio del meeting è nel nostro territorio, ma sospettiamo che il nemico non si farà scappare un occasione così ghiotta. Difendi l’edificio del meeting e non lasciare che il nemico uccida i delegati, cosa che proverà sicuramente a fare.',
  bv:[['fwd','Si terrà un vertice segreto per discutere con i delegati di regioni alleate se darci maggior supporto: dieci delegati alleati arrivano uno alla volta in furgoni blindati. Anche se siamo in territorio alleato sospettiamo che il nemico non si farà scappare un occasione così ghiotta. Difendi l’edificio del meeting e non lasciare che il nemico uccida i delegati.']],
  w:'Il vertice si è svolto: la sicurezza che gli abbiamo garantito li ha convinti a fornirci supporto.',l:'Le gravi perdite hanno fatto saltare il vertice. Gli alleati hanno perso fiducia nelle nostre capacità militari e ci hanno negato ogni supporto.',sw:['ally'],sl:['noAlly'],
  fw:'Il vertice dei delegati ha imposto l’armistizio al nemico, visto lo squilibrio di forze. {cmd} essendo isolato ed in inferiorità assoluta, ha deciso di arrendersi prima di capitolare ed essere eliminato... mossa astuta. La guerra è finita, abbiamo vinto, ma è sembrata più una manovra politica che militare, comunque ora la regione è nostra... e per una generosa percentuale è anche dei nostri alleati.',
  fwv:[['cmd','Il vertice dei delegati ha imposto l’armistizio al nemico: con {cmd} eliminato il comando nemico è allo sbando, le sue forze sono isolate ed in inferiorità assoluta e si arrendono senza condizioni. La guerra è finita, abbiamo vinto, ma è sembrata più una manovra politica che militare, comunque ora la regione è nostra... e per una generosa percentuale è anche dei nostri alleati.']],
  fl:'Il vertice è fallito: gli alleati erano la nostra unica speranza, molti sono rimasti neutrali ed alcuni si sono perfino alleati con il nemico. La resistenza locale è spacciata, ormai possono eliminarci facilmente dall’orbita, opporsi sarebbe solo un inutile spreco di risorse. dobbiamo arrenderci al nemico ed accettare le sue condizioni. Subito dopo la firma dell’armistizio, tra le nostre fila molte teste cadranno, in senso letterale.'},
 unlock:['revive'],
 dir:{dev:({has})=>has('fwd')||has('sup')?3:1,fin:({has})=>1+(has('cmd')?3:0)+(has('ally')?2:0)},
 defend:1,zones:1,
 static(K){const{fr,shuf}=K;const c=shuf(fr.filter(o=>dSt(o)>OBJ_MIN&&o.w>=150&&o.h>=150&&!o.is&&!o.tw&&o.x>700&&o.x<WW-700&&seaU(o.x,o.y)<SEA-700&&o.y>700&&o.y<WH-700&&!inWater(o.x,o.y,o.r)));if(!c.length)return false;   // edificio del meeting: grande, lontano dalla partenza e dai bordi
   const o=c[0];o.vipB=1;o.pal=PAL_VIP;o.hp=o.m=Math.round(o.hp*SEC_BHP);MD.mb=o;MD.bt={x:o.x,y:o.y,hp:o.hp,z:0,rr:o.r,bld:1};   // bt = bersaglio per l'AI nemica
   MD.z=[{x:o.x,y:o.y,r:o.r+40,p:0}];return true},   // zona di cattura attorno all'edificio (edificio inscritto + margine)

 spawn:()=>secSpawn(),
 tick:(dt,pl)=>secTick(dt,pl),
 info(){const m=MS;
  {const b=MD.mb,z=MD.z[0];if(!m.cap)return{t:'Raggiungi l’edificio del meeting e presidia la zona da terra',f:z.p,c:'#ffd23f',h:b.hp/b.m};
   if(m.wst)return{t:'VIP al sicuro ('+m.sf+'/'+SEC_VIP_N+'): elimina i nemici rimasti ('+units.filter(u=>!u.sec&&u.k<UK_HUM).length+')',f:1,c:'#5ee0c0',h:b.hp/b.m};
   const nx=Math.ceil(m.ct<SEC_LEAD?SEC_LEAD-m.ct:SEC_GAP+SEC_LEAD-m.ct);
   return{t:'Difendi il meeting · VIP in salvo '+m.sf+'/'+SEC_VIP_N+' · persi '+m.ls+'/'+(SEC_FAIL+1)+(m.dp<SEC_VIP_N?' · prossimo furgone tra '+nx+' s':''),f:m.sf/SEC_SAFE,c:'#5ee0c0',h:b.hp/b.m}}},
 marks(o){const m=MS;
 {if(!m.cap){const z=MD.z[0];o.push({x:z.x,y:z.y,c:'#ffd23f'})}else{o.push({x:MD.mb.x,y:MD.mb.y,c:'#5ee0c0'});for(const v of m.vans)o.push({x:v.x,y:v.y,c:'#4aa3ff'});
   if(m.wst)for(const u of units.filter(u=>!u.sec&&u.k<UK_HUM).sort((p,q)=>Math.hypot(p.x-P.x,p.y-P.y)-Math.hypot(q.x-P.x,q.y-P.y)).slice(0,4))o.push({x:u.x,y:u.y,c:'#ff4a4a'})}}   // finale: i 4 nemici più vicini sono segnalati
},
 allies:()=>(MS.vans||[]).filter(v=>v.on&&v.hp>0),   // i furgoni dei VIP
 pack(){const m=MS;return[m.sf|0,m.ls|0,m.dp|0,m.cap|0,m.wst|0,Math.round(m.ct*10)/10,...m.vans.flatMap(v=>[v.n,Math.round(v.x),Math.round(v.y),Math.max(0,Math.ceil(v.hp)),Math.round((v.h||0)*100)/100])]},
 unpack(a,i){const m=MS;m.sf=a[i]|0;m.ls=a[i+1]|0;m.dp=a[i+2]|0;m.cap=a[i+3]|0;m.wst=a[i+4]|0;m.ct=+a[i+5]||0;const keep=[];   // furgoni dei VIP: ricreati/aggiornati dallo snapshot
  for(let j=i+6;j+4<a.length;j+=5){const n=a[j];let v=m.vans.find(q=>q.n===n);if(!v){v={id:-10-n,n,al:1,van:1,z:0,fly:M.hi?0:1,x:a[j+1],y:a[j+2],vx:0,vy:0,mhp:SEC_VAN_HP,rr:26*US*VK,on:1,h:a[j+4]};m.vans.push(v)}v.tx=a[j+1];v.ty=a[j+2];v.hp=a[j+3];v.h=a[j+4];keep.push(v)}
  m.vans=keep},
 drawWorld(pu){
 for(const v of MS.vans||[]){ctx.strokeStyle='rgba(94,224,192,'+(.4+.4*pu)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(v.x,v.y,38*US*VK,0,TAU);ctx.stroke();
  if(v.fly){const k=US*VK,o=14*k;ctx.save();ctx.translate(v.x+o,v.y+o*1.2);ctx.rotate(v.h||0);ctx.scale(k,k);ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();for(const[x,y]of[[29,-5],[29,5],[23,10],[-23,10],[-29,6],[-29,-6],[-23,-10],[23,-10]])ctx.lineTo(x,y);ctx.closePath();ctx.fill();ctx.restore();   // in volo: ombra a terra, stessa sagoma del furgone (vanArt)
   ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.h||0);const fl=.55+.25*Math.sin(performance.now()/90+v.n);for(const[x,y]of[[-17,-10],[-17,10],[17,-10],[17,10]])duskGlow(x*k,y*k,8*k,'90,200,255',fl);ctx.restore()}   // quattro propulsori sotto il furgone
  drawAlly(v,'van');
  ctx.fillStyle='#333';ctx.fillRect(v.x-22,v.y-48,44,5);ctx.fillStyle='#3fae4a';ctx.fillRect(v.x-22,v.y-48,44*clamp(v.hp/v.mhp,0,1),5);ctx.fillStyle='#5ee0c0';ctx.font='bold 11px '+UI.F;ctx.textAlign='center';ctx.fillText('VIP '+v.n,v.x,v.y-53)}}
});


// ####################################################################################################
// ##### MISSIONE 9 · DIFESA DELLA BASE
// ##### Difesa della base: difendi l’edificio centrale (MD.mb) per TD_TIME secondi e ripristina le 4 torrette. Missione di difesa (defend).
// ####################################################################################################
// ===== missione 9: difesa della base (tower defence) =====
// Edificio centrale (MD.mb) e 4 zone (MD.z) derivano dal seed. Le torrette alleate sono unità sec=1 (come le guardie della missione 8) al centro delle zone.
// Torretta morta → la sua zona si attiva (z.on=1): un giocatore a terra che ci resta TD_CAP_T s la ripristina. Il tempo parte quando un giocatore si avvicina.
// Dopo TD_TIME s con l'edificio vivo: esplosioni nucleari fuori mappa (effetto LOCALE) eliminano i nemici e la missione è vinta.
const TN={on:0,t:0,k:0,f:[]};
function tdTurret(z){const u=mkUnit(UK_TUR,z.x,z.y,GID++);u.sec=1;u.ms=1;u.hp=u.mhp=Math.round(u.hp*TD_TUR_HP);u.ar=0;
 if(u.bw!=null){u.bw=null;u.ws=newWS(W_MG)}   // sempre mitraglia (mkUnit a volte assegna lanciafiamme/shotgun/cannone)
 z.u=u;z.on=0;z.p=0;return u}
function tdSpawn(){units.length=0;PQ.length=0;G.cap=0;secNavBuild();for(const z of MD.z)tdTurret(z)}   // niente nemici all'inizio, solo le 4 torrette
function tdWave(n){const b=MD.mb,g=GID++,a0=Math.random()*TAU;let c=0;   // ogni ondata nasce in una direzione casuale a TD_SPAWN_D dall'edificio
 for(let tr=0;c<n&&tr<600;tr++){const a=a0+rnd(-.5,.5)*(tr>200?4:1),x=b.x+Math.cos(a)*TD_SPAWN_D+rnd(-70,70),y=b.y+Math.sin(a)*TD_SPAWN_D+rnd(-70,70),k=getRandomEnemyType();
  if(x>60&&y>60&&x<WW-60&&seaU(x,y)<SEA-100&&y<WH-60&&((k==UK_JET||k==UK_KAMI)||clearAt(x,y,k==UK_TANK?40:22)&&(tr>=400||waveCan(x,y,b.x,b.y,b.r)))){waveUnit(mkUnit(k,x,y,g),b.x,b.y,b.r);c++;fxSpawn(x,y,'#ff9a3a',10,true)}}
 // fallback: se restano nemici da piazzare (spawn troppo bloccato da alberi/rocce/edifici), piazzali in un anello più stretto attorno all'edificio
 for(let tr=0;c<n&&tr<400;tr++){const a=Math.random()*TAU,d=rnd(b.r+120,b.r+420),x=b.x+Math.cos(a)*d,y=b.y+Math.sin(a)*d,k=getRandomEnemyType();
  if(x>60&&y>60&&x<WW-60&&seaU(x,y)<SEA-100&&y<WH-60&&(k==UK_JET||k==UK_KAMI||clearAt(x,y,18))){waveUnit(mkUnit(k,x,y,g),b.x,b.y,b.r);c++;fxSpawn(x,y,'#ff9a3a',10,true)}}
 return c}
function tdTick(dt,pl){const m=MS,b=MD.mb;
 if(b.dead){finish(1,'Edificio centrale distrutto: missione fallita');return}
 
 MD.z.forEach((z,i)=>{
  if(!z.on){if(z.u&&z.u.dead){z.on=1;z.p=0;announce('Torretta '+(i+1)+' distrutta! Riconquista la sua zona.')}return}
  const inside=pl.some(q=>!q.z&&Math.hypot(q.x-z.x,q.y-z.y)<z.r);z.p=clamp(z.p+(inside?dt/TD_CAP_T:-dt/TD_CAP_T*2),0,1);
  if(z.p>=1){tdTurret(z);fxSpawn(z.x,z.y,'#5ee0c0',18,true,45);sfxAt(SFX_LIST.toGrunt,.8,z.x,z.y,0);announce('Torretta '+(i+1)+' ripristinata!')}});
 if(m.tn)return;
 if(!m.ta){if(pl.some(q=>Math.hypot(q.x-b.x,q.y-b.y)<TD_START_R)){m.ta=1;m.tt=0;m.tw=TD_FIRST;announce('Difendi l’edificio per '+Math.round(TD_TIME/60)+' minuti!')}return}
 m.tt+=dt;
 if(m.tt>=TD_TIME){m.tn=1;tdNukeBegin(0);announce('Esplosioni nucleari in arrivo!');return}
 m.tw-=dt;if(m.tw<=0){const f=m.tt/TD_TIME;m.tw=lerp(TD_GAP[0],TD_GAP[1],f);
  const n=Math.min(Math.round(lerp(TD_WN[0],TD_WN[1],f)),TD_MAX-secFoes().length);if(n>0)tdWave(n)}}
// sequenza nucleare: effetto locale su ogni client (in rete passa solo m.tn). L'host al primo lampo uccide i nemici (non le torrette alleate) e a fine sequenza vince.
function tdNukeBegin(t0){TN.on=1;TN.t=t0||0;TN.k=TN.t>=TD_NUKE_KILL?1:0;TN.f=Array.from({length:TD_NUKE_N},(_,i)=>({t0:i*(TD_NUKE_T*.7)/TD_NUKE_N,a:Math.random()*TAU,s:0}))}
function tdNukeTick(dt){if(!TN.on)return;TN.t+=dt;
 for(const f of TN.f)if(!f.s&&TN.t>=f.t0){f.s=1;sfx(SFX_LIST.nuke,.7)}
 if(!TN.k&&TN.t>=TD_NUKE_KILL){TN.k=1;sfx(SFX_LIST.crash,.8);if(authority())for(const u of units)if(!u.sec&&!u.dead){u.hp=0;u.dead=1;u.kb=-1}}   // kb=-1: nessuna kill assegnata
 if(TN.t>=TD_NUKE_T){TN.on=0;if(authority())finish(2,'Base difesa! Le esplosioni nucleari hanno eliminato tutti i nemici.')}}
// esplosioni nucleari della missione 9: lampi sull'orizzonte, oltre il bordo dello schermo (fuori mappa), in tutte le direzioni
function drawTdNuke(){if(!TN.on)return;const c=ctx;c.save();let veil=0;
 for(const f of TN.f){if(!f.s)continue;const u=(TN.t-f.t0)/1.4;if(u>=1)continue;
  const sx=W/2+Math.cos(f.a)*W*.55,sy=H/2+Math.sin(f.a)*H*.55,R=Math.hypot(W,H)*(.25+.55*u),g=c.createRadialGradient(sx,sy,0,sx,sy,R);
  g.addColorStop(0,'rgba(255,255,255,'+(1-u)+')');g.addColorStop(.6,'rgba(255,240,200,'+.5*(1-u)+')');g.addColorStop(1,'rgba(255,240,200,0)');
  c.fillStyle=g;c.fillRect(0,0,W,H);veil=Math.max(veil,.35*(1-u)*(1-u))}
 if(veil>0){c.fillStyle='rgba(255,255,255,'+veil+')';c.fillRect(0,0,W,H)}
 c.restore()}
misDef(9,{
 name:'Difesa della base',
 story:"La nostra base è sotto assedio, e il supporto aereo arriverà fra 15 minuti: devi resistere fino ad allora! Se l'edificio centrale crolla, la base è perduta. Le ondate nemiche non si fermeranno, ma puoi ripristinare le torrette quando vengono distrutte.",
 camp:{b:'Un attacco nemico ad una nostra base è imminente. Il nemico ha forze ingenti ed assalterà incessantemente in modo frontale e diretto, contando sui suoi numeri. Dobbiamo dimostrargli che il numero non basta. Difendi l’edificio principale della base ad ogni costo, rimpiazza le torrette che vengono distrutte.',
  bv:[['noFwd','Dopo il fallimento nella conquista degli avamposti il nemico contrattacca pesantemente mirando direttamente alla nostra base: difendi l’edificio principale della base ad ogni costo, rimpiazza le torrette che vengono distrutte.'],['fwd','Il nemico vuole riprendersi i territori perduti e attacca direttamente la nostra base avanzata con forze soverchianti: difendi l’edificio principale della base ad ogni costo, rimpiazza le torrette che vengono distrutte.'],
   ['ship','Il nemico non ha perdonato il furto della nave spaziale e attacca direttamente la nostra base con forze soverchianti, deciso a vendicarsi. Difendi l’edificio principale della base ad ogni costo, rimpiazza le torrette che vengono distrutte.'],
   ['noShip','Il nemico ha riparato la sua nave spaziale e, forte del supporto orbitale, attacca direttamente la nostra base con forze soverchianti: difendi l’edificio principale della base ad ogni costo, rimpiazza le torrette che vengono distrutte.'],
   ['fleet','La flotta nemica, rimasta padrona del mare, ha sbarcato truppe fresche a ridosso della nostra base: l’assalto è imminente e sarà incessante. Difendi l’edificio principale della base ad ogni costo, rimpiazza le torrette che vengono distrutte.']],
  w:'La nostra base ha respinto le ondate nemiche ed è ancora operativa: il nemico ha perso l’iniziativa e molte unità.',l:'La nostra base è stata distrutta: la resistenza locale è in ritirata ed abbiamo ceduto molto territorio al nemico.',sw:['held'],sl:['baseLost'],
  fw:'La nostra base ha resistito all’ultimo devastante assalto nemico: ci hanno mandato contro tutto quello che avevano, e noi lo abbiamo ridotto in poltiglia. Ora l’offensiva nemica è spezzata, non gli rimane più un esercito, la guerra è vinta. Stermineremo i nemici superstiti come atto dimostrativo per evitare future ribellioni.',fl:'La nostra ultima base nel settore è stata travolta dalle ondate nemiche: non abbiamo più possibilità nè mezzi per contrastare il nemico. La regione è persa. Mentre parliamo il nemico sta per sfondare la porta di questo bunker, suggerisco di completare il nostro fallimento con un ultima grande esplosione...'},
 unlock:['gdr'],
 dir:{dev:({last,lf,has})=>last&&last[0]==5&&lf?8:has('fwd')?2:1,fin:({has,lost})=>1+(has('fwd')?3:0)+(lost>=2?3:0)},   // dopo una Conquista avamposto persa il nemico contrattacca
 defend:1,
 static(K){const{fr,shuf,MR}=K,RP=M.obs.filter(o=>o.rip&&!o.dead);for(const o of RP)o.dead=1;const riv=()=>{for(const o of RP)if(!MD.z.some(z=>Math.hypot(z.x-o.x,z.y-o.y)<TD_ZONE_R+o.r))o.dead=0};   // ripari della stazione orbitale (xOrbRip in AGgenCat.js): cedono il posto alle zone delle torrette, tutti gli altri tornano al loro posto
   const pool=fr.filter(o=>dSt(o)>OBJ_MIN&&o.w>=150&&o.h>=150&&!o.is&&!o.tw&&o.x>900&&o.x<WW-900&&seaU(o.x,o.y)<SEA-900&&o.y>900&&o.y<WH-900&&!inWater(o.x,o.y,o.r)).sort((p,q)=>q.w*q.h-p.w*p.h).slice(0,8);   // i più grandi
   for(const o of shuf(pool)){const a0=MR()*TAU,zs=[];
    for(let i=0;i<4;i++){const a=a0+i*TAU/4;let ok=false;   // un punto per quadrante: la torretta sta al centro della sua zona
     for(let d=o.r+TD_ZONE_R+40;d<=o.r+TD_TUR_D+380&&!ok;d+=25)for(const da of[0,.2,-.2,.4,-.4,.6,-.6]){const x=o.x+Math.cos(a+da)*d,y=o.y+Math.sin(a+da)*d;   // dal più vicino al più lontano, con piccole deviazioni d'angolo
      if(x>150&&y>150&&x<WW-60&&seaU(x,y)<SEA-250&&y<WH-150&&clearAt(x,y,TD_ZONE_R*.6)&&!inWater(x,y,TD_ZONE_R*.6+30)&&!M.bridges.some(b=>Math.hypot(x-b.x,y-b.y)<b.L/2+TD_ZONE_R)&&zs.every(z=>Math.hypot(x-z.x,y-z.y)>TD_ZONE_R*2+60)){zs.push({x,y,r:TD_ZONE_R,p:0,on:0});ok=true;break}}}
    if(zs.length<4)continue;   // non c'è spazio per tutte e 4: si prova un altro edificio
    o.vipB=1;o.pal=PAL_VIP;o.hp=o.m=Math.round(o.hp*TD_BHP);MD.mb=o;MD.bt={x:o.x,y:o.y,hp:o.hp,z:0,rr:o.r,bld:1};MD.z=zs;riv();return true}
   riv();return false},   // difesa della base: edificio centrale + 4 zone delle torrette

 spawn:()=>tdSpawn(),
 tick:(dt,pl)=>tdTick(dt,pl),
 info(){const m=MS;
  {const b=MD.mb;if(!m.ta)return{t:'Raggiungi la base e preparati a difenderla',f:-1,h:b.hp/b.m};
   if(m.tn)return{t:'Esplosioni nucleari: i nemici vengono eliminati!',f:1,c:'#ff4a4a',h:b.hp/b.m};
   const dead=MD.z.filter(z=>z.on).length,left=Math.max(0,TD_TIME-m.tt),mm=Math.floor(left/60),ss=Math.floor(left%60);
   return{t:'Difendi la base · '+mm+':'+String(ss).padStart(2,'0')+' · torrette distrutte '+dead+'/'+MD.z.length+(dead?' · riconquista le zone rosse':''),f:m.tt/TD_TIME,c:'#5ee0c0',h:b.hp/b.m}}},
 marks(o){const m=MS;
 {if(!m.ta)o.push({x:MD.mb.x,y:MD.mb.y,c:'#5ee0c0'});for(const z of MD.z)if(z.on)o.push({x:z.x,y:z.y,c:'#ff4a4a'})}   // prima la base, poi le torrette da ripristinare
},
 pack(){const m=MS;return[m.ta|0,Math.round(m.tt),m.tn|0,...MD.z.flatMap(z=>[Math.round(z.p*100)/100,z.on|0])]},
 unpack(a,i){const m=MS;m.ta=a[i]|0;m.tt=+a[i+1]||0;const tn=a[i+2]|0;if(tn&&!m.tn)tdNukeBegin(0);m.tn=tn;
  MD.z.forEach((z,k)=>{z.p=+a[i+3+k*2]||0;z.on=a[i+4+k*2]|0})},   // zone delle torrette: avanzamento e stato
 anim:tdNukeTick,drawScreen:drawTdNuke,
 drawWorld(pu){
 MD.z.forEach((z,i)=>{if(!z.on)return;ctx.save();ctx.fillStyle='rgba(255,74,74,'+(.08+.08*pu)+')';ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(255,74,74,.8)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,TAU);ctx.stroke();
  if(z.p>0){ctx.strokeStyle='#5ee0c0';ctx.lineWidth=10;ctx.beginPath();ctx.arc(z.x,z.y,z.r-8,-Math.PI/2,-Math.PI/2+TAU*z.p);ctx.stroke()}   // barra di ripristino
  ctx.fillStyle='rgba(255,130,130,.95)';ctx.font='bold 14px '+UI.F;ctx.textAlign='center';ctx.fillText('TORRETTA '+(i+1),z.x,z.y+5);ctx.restore()});}
});


// ####################################################################################################
// ##### MISSIONE 10 · RICERCA E RECUPERO
// ##### Ricerca e recupero: trova il sito dello schianto, recupera i 3 VIP feriti e portane almeno 2 all’estrazione.
// ####################################################################################################
misDef(10,{
 name:'Ricerca e recupero',
 story:"L'antiaerea nemica non ci da tregua, ed una nostra navicella è stata abbattuta. A bordo c'erano tre VIP. Il segnale di soccorso parla di feriti in capsule di salvataggio sparse nella zona. Se il comando ha autorizzato la missione è perchè questi VIP hanno tecnologie preziose o sono parenti di qualche dirigente... ad ogni modo trova il sito, recupera almeno due VIP e portali al punto di estrazione.",
 camp:{b:'Una dropship alleata è stata abbattuta dall’antiaerea nemica ed ha fatto un atterraggio di emergenza nel settore. Cadendo ha trasmesso un segnale di soccorso che parlava di 3 capsule di salvataggio con VIP a bordo. Trova il relitto in territorio nemico e porta in salvo i superstiti che trovi, potrebbero essere preziosi.',
  bv:[['noVip','La resistenza locale ha già perso {vip} ed ora l’antiaerea nemica ha abbattuto una dropship con a bordo altri componenti chiave della resistenza locale. Non possiamo permetterci di perdere altri elementi essenziali. Se le capsule di salvataggio hanno retto, i VIP potrebbero essere ancora vivi. Trova il relitto in territorio nemico e porta in salvo i superstiti.']],
  w:'I superstiti dello schianto sono in salvo: i racconti delle loro ricognizioni svelano le mosse del nemico, dandoci un notevole vantaggio.',l:'I superstiti dello schianto sono andati perduti: la resistenza locale ha subito un altra grave perdita oggi.',sw:['pilots'],sl:['pilotsLost']},
 unlock:['radar'],vipBonus:1,
 dir:{dev:({has,lf})=>has('noVip')||lf?3:1},
 keep:{n:1,ds:0,kinds:'gcivkyna',cl:240,d0:220,rd:760,wet:20,road:130},keepIn:{n:1,r:310,big:1},   // radura per l'area di schianto
 extShow:1,tickAfterExt:1,              // durante l'estrazione i VIP recuperati continuano a seguire i giocatori e a poter morire
 static(K){const{sites,shuf,MR,mr}=K,kp=s=>(M.keep||[]).some(k=>k.s===s.id)?1:0;const c=shuf(sites.filter(q=>['g','r','l','i','c','v'].includes(q.k)&&dSt(q)>OBJ_MIN)).sort((a,b)=>kp(b)-kp(a));if(!c.length)return false;   // prima il sito con la radura preparata dal generatore (M.keep)
   const CR=180;                         // raggio dell'area di schianto (in MD.crash.r)
   const CRm=CR+20;                      // margine minimo dal bordo mappa perché il cerchio ci stia tutto
   let best=null;
   for(const s of c){const kp=(M.keep||[]).find(k=>k.s===s.id);for(let tr=0;tr<200&&!best;tr++){const a=MR()*TAU,d=tr<40?0:mr(200,800),x=kp&&!tr?kp.x:s.x+Math.cos(a)*d,y=kp&&!tr?kp.y:s.y+Math.sin(a)*d;
    if(dSt({x,y})>OBJ_MIN
     &&x>CRm&&x<WW-CRm&&y>CRm&&y<WH-CRm     // tutto il cerchio dentro i bordi del mondo
     // niente più !inWater: lo schianto può cadere in mare/lago/fiume
     &&M.obs.every(o=>Math.hypot(x-o.x,y-o.y)>o.r+CR+40)
     &&!M.bridges.some(b=>Math.hypot(x-b.x,y-b.y)<b.L/2+CR+40)
     &&!onRoad(x,y,CR-60))best={x,y}}}
   if(!best)return false;
   const wet=inWater(best.x,best.y,0);           // schianto in acqua?
   MD.crash={x:best.x,y:best.y,a:MR()*TAU,r:CR,seen:0,wet:wet?1:0};
   MD.vipsPos=[];
   const vipR=wet?260:130;                        // se il crash è in acqua i VIP (su terra asciutta) possono stare più lontani
   for(let i=0;i<3;i++){let found=false;
    for(let tr=0;tr<80;tr++){const a=(i/3)*TAU+MR()*.6,d=60+MR()*(vipR-60),x=best.x+Math.cos(a)*d,y=best.y+Math.sin(a)*d;
     if(x>40&&x<WW-40&&y>40&&y<WH-40   // VIP feriti lontani dai bordi
      &&clearAt(x,y,20)&&!onRoad(x,y,10)&&!inWater(x,y,40)){MD.vipsPos.push({x,y,h:MR()*TAU});found=true;break}}
    if(!found)return false}   // nessun posto asciutto vicino → questo schianto non va bene, prova altrove
   return true},   // ricerca e recupero: relitto da trovare + 3 VIP feriti da scortare

 spawn(){
 {for(const p of MD.vipsPos){MS.vips.push({id:-20-MS.vips.length,n:MS.vips.length+1,al:1,z:0,x:p.x,y:p.y,h:p.h,vx:0,vy:0,hp:VIP_HP,mhp:VIP_HP,rr:16*US,on:0,saved:0,dead:0,rv:0,st:0,burn:0})}}},
 tick(dt,pl){const m=MS;
 {const c=MD.crash;
  if(!c.seen&&pl.some(q=>Math.hypot(q.x-c.x,q.y-c.y)<c.r+80)){c.seen=1;announce('Sito di schianto individuato: recupera i 3 VIP!')}
  for(const v of MS.vips){
   if(v.saved||v.dead)continue;
   // morte del VIP: si comporta come ogni altra unità (sangue, esplosione, rimozione dalla mappa)
   if(v.hp<=0){v.dead=1;v.on=0;v.rv=0;
    fxBoom(v.x,v.y,'unit',FXS);fxSpawn(v.x,v.y,'#c01818',10,true,45*US);makeBlood(v.x,v.y,2.5);sfxAt(SFX_LIST.crash,.8,v.x,v.y,80);
    announce('VIP '+v.n+' ucciso! ('+MS.vips.filter(z=>z.dead).length+' persi su 3)');
    if(MS.vips.filter(z=>z.dead).length>=2){finish(1,'Troppi VIP uccisi: missione fallita');return}
    continue}
   if(!v.on){
    if(m.ex)continue;   // obiettivo già compiuto: i VIP rimasti a terra non si recuperano più
    const gr=pl.filter(q=>!q.z&&Math.hypot(q.x-v.x,q.y-v.y)<v.rr+60);
    v.rv=clamp((v.rv||0)+(gr.length?dt/VIP_T:-dt*.5),0,VIP_T);
    if(v.rv>=VIP_T){
     // appena recuperato, "aggancia" al player mettendolo dietro a distanza di sicurezza (oltre il range mischia)
     if(gr.length){const T=gr[0],a=Math.atan2(T.y-v.y,T.x-v.x);v.x=T.x-Math.cos(a)*(MELEE_R+20);v.y=T.y-Math.sin(a)*(MELEE_R+20);push(v,v.rr-2,1)}
     v.on=1;v.rv=0;
     announce('VIP '+v.n+' recuperato! ('+MS.vips.filter(z=>z.on||z.saved).length+'/3)');
     vipTrap(v);misPatrol(v.x,v.y);
    }
   }else{
    const gr=pl.filter(q=>!q.z&&Math.hypot(q.x-v.x,q.y-v.y)<=VIP_SEE*US);v.vx=v.vy=0;if(!gr.length)v.wds=0;   // nessun giocatore a terra entro VIP_SEE: resta fermo (niente scatti verso chi è lontano)
    if(gr.length&&!G.ext&&!(v.inV>=0)){   // a bordo di un mezzo: la posizione la dà il mezzo (vehVipTick)   // estrazione in corso: i VIP restano fermi dove sono, come nella missione 2
     const T=gr.reduce((a,c)=>Math.hypot(a.x-v.x,a.y-v.y)<Math.hypot(c.x-v.x,c.y-v.y)?a:c);
     // Sistema missione 2: insegui il player più vicino, fermati a una soglia.
     // Il punto di inseguimento sta DIETRO il player di MELEE_R+20 (mai sotto il range mischia)
     // e ha un offset laterale di 40 px distribuito (-40, 0, +40 per VIP 1, 2, 3).
     const dx=T.x-v.x,dy=T.y-v.y,d=Math.hypot(dx,dy)||1;
     const perpX=-dy/d, perpY=dx/d, side=v.n-2, FD=MELEE_R+20;
     const tx=T.x-dx/d*FD+perpX*40*US*side, ty=T.y-dy/d*FD+perpY*40*US*side,r=(v.rr||16*US)-2*US;
     if(!followDash(v,tx,ty,T,dt,r)&&!followStep(v,tx,ty,VIP_V*TEST_SPD,r,dt))v.h=Math.atan2(T.y-v.y,T.x-v.x);   // linea retta, scatto se resta indietro (AGsim.js) · arrivato: guarda il giocatore
     // sicurezza: mai sotto MELEE_R+5 dal player (mai dentro il raggio della mischia)
     const ndx=v.x-T.x,ndy=v.y-T.y,nd=Math.hypot(ndx,ndy)||1,minD=MELEE_R+5;
     if(nd<minD){const k=Math.min(dt*VIP_V*1.5,(minD-nd))/(nd||1);v.x+=ndx*k;v.y+=ndy*k}
    }
    if(Math.hypot(v.x-EXT[0],v.y-EXT[1])<EXT_R){v.saved=1;v.on=0;announce('VIP '+v.n+' in salvo! ('+MS.vips.filter(z=>z.saved).length+'/3)')}   // come nella missione 2: nessun effetto, il VIP resta lì finché la dropship lo carica
   }
  }
  // separazione tra VIP recuperati (40 px minimo)
  for(let i=0;i<MS.vips.length;i++){
   const a=MS.vips[i];if(!a.on||a.saved||a.dead||a.inV>=0)continue;
   for(let j=i+1;j<MS.vips.length;j++){
    const b=MS.vips[j];if(!b.on||b.saved||b.dead||b.inV>=0)continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,min=40;
    if(d<min){const k=(min-d)/d*.5;a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k}
   }
  }
  // vittoria: almeno 2 VIP su 3 in salvo
  if(MS.vips.length&&MS.vips.filter(v=>v.saved).length>=2)objDone('Almeno 2 VIP in salvo: missione riuscita!')}},
 info(){const n=MS.vips||[],rec=n.filter(v=>v.on||v.saved).length,sav=n.filter(v=>v.saved).length,dth=n.filter(v=>v.dead).length,c=MD.crash;
   if(!c.seen)return{t:'Nessuna indicazione: esplora e individua il sito di schianto (zona '+regione(c.x,c.y)+')',f:-1,c:'#5ee0c0'};
   if(sav>=2)return{t:'Almeno 2 VIP in salvo: missione riuscita!',f:1,c:'#5ee0c0'};
   if(dth>=2)return{t:'Troppi VIP persi: missione fallita',f:-1,c:'#ff4a4a'};
   if(rec+dth<3)return{t:'Raggiungi il relitto e recupera i VIP feriti · '+rec+' recuperati, '+dth+' persi (ne servono 2)',f:rec/2,c:'#5ee0c0'};
   return{t:'Scorta i VIP al punto di estrazione · '+sav+' in salvo, '+dth+' persi (ne servono 2)',f:sav/2,c:'#5ee0c0'}},
 marks(o){
 {const n=MS.vips||[];
   if(MD.crash.seen)for(const v of n)if(!v.saved&&!v.dead&&!v.on&&v.hp>0)o.push({x:v.x,y:v.y,c:'#5ee0c0'});
   if(n.some(v=>v.on&&!v.saved&&!v.dead)||n.some(v=>v.saved))o.push({x:EXT[0],y:EXT[1],c:'#5ee0c0'});
 }},
 allies:()=>(MS.vips||[]).filter(v=>v.on&&!v.saved&&v.hp>0&&!(v.inV>=0)),   // VIP recuperati (a bordo di un mezzo li protegge il mezzo)
 vipList(out){if(MS.vips)for(const w of MS.vips)out.push(w)},vipActive:w=>!!w.on&&!w.saved,
 extVips(list){for(const v of MS.vips||[])if((v.on||v.saved)&&!v.dead&&v.hp>0)list.push({id:'vip'+v.n,x:v.x,y:v.y,ci:2})},   // ogni VIP recuperato o in salvo sale su una dropship, prima dei giocatori
 pack(){const m=MS;return[(MD.crash&&MD.crash.seen?1:0),...(m.vips||[]).flatMap(v=>[Math.round(v.x),Math.round(v.y),Math.max(0,Math.ceil(v.hp)),v.on|0,v.saved|0,v.dead|0,Math.round((v.rv||0)*100)/100,Math.round((v.h||0)*100)/100,v.inV>=0?v.inV:-1])]},
 unpack(a,i){const m=MS;if(MD.crash)MD.crash.seen=a[i]|0;if(!m.vips)m.vips=[];
  for(let k=0;k<3;k++){const b=i+1+k*9;if(b+8>=a.length)break;
   let v=m.vips[k];if(!v){v={id:-20-k,n:k+1,al:1,z:0,x:a[b],y:a[b+1],tx:a[b],ty:a[b+1],rr:16*US,mhp:VIP_HP,burn:0,dead:0};m.vips.push(v)}
   const wasDead=v.dead|0;
   v.tx=a[b];v.ty=a[b+1];v.hp=a[b+2];v.on=a[b+3]|0;v.saved=a[b+4]|0;v.dead=a[b+5]|0;v.rv=+a[b+6]||0;v.h=+a[b+7]||0;v.inV=a[b+8]|0;
   if(v.dead&&!wasDead){fxBoom(v.x,v.y,'unit',FXS);fxSpawn(v.x,v.y,'#c01818',10,true,45*US);makeBlood(v.x,v.y,2.5);sfxAt(SFX_LIST.crash,.8,v.x,v.y,80)}}},
 clientInit(){if(MD.vipsPos)for(const p of MD.vipsPos)MS.vips.push({id:-20-MS.vips.length,n:MS.vips.length+1,al:1,z:0,x:p.x,y:p.y,tx:p.x,ty:p.y,h:p.h,vx:0,vy:0,hp:VIP_HP,mhp:VIP_HP,rr:16*US,on:0,saved:0,dead:0,rv:0,st:0,burn:0})},
 drawWorld(){
  const c=MD.crash;
  if(c){
   const onScr=c.x>camX-250&&c.x<camX+W/zoom+250&&c.y>camY-250&&c.y<camY+H/zoom+250;   // il sito è (almeno in parte) nello schermo
   // area del sito: cerchio tratteggiato pulsante, solo dopo la scoperta
   if(c.seen&&onScr){const pu=.5+.5*Math.sin(performance.now()/300);
    ctx.save();ctx.strokeStyle='rgba(255,140,60,'+(.35+.25*pu)+')';ctx.lineWidth=4;ctx.setLineDash([20,16]);
    ctx.beginPath();ctx.arc(c.x,c.y,c.r,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.restore()}
   // relitto: solo se è nello schermo e il suo centro è nella visuale del Grunt (non attraverso la nebbia)
   if(onScr&&seen(c.x,c.y,false)){
    ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);
    try{SCN.wreckShip(ctx,{s:(c.x|0)*7+(c.y|0)*11,big:1})}catch(e){if(!c.err){c.err=1;console.warn('wreckShip:',e)}}   // l'errore si segnala una volta sola invece di essere nascosto
    ctx.restore()}
  }
  // VIP: feriti a terra (recuperabili) oppure recuperati (seguono il player)
  for(const v of MS.vips||[]){
   if(v.dead)continue;
   if(v.on||v.saved){if(!dsHides('vip'+v.n)&&!(v.inV>=0))drawAlly(v,'vip');continue}   // a bordo di un mezzo: non si disegna   // recuperati o in salvo: restano visibili finché la dropship non li carica
   if(!seen(v.x,v.y,false))continue;   // ferito: si vede solo se è nella visuale del Grunt (nebbia di guerra)
   // ferito: figurina stesa + alone + barra di recupero
   const pu=.5+.5*Math.sin(performance.now()/300+v.id);
   ctx.save();
   ctx.fillStyle='rgba(94,224,192,'+(.06+.06*pu)+')';ctx.beginPath();ctx.arc(v.x,v.y,55,0,TAU);ctx.fill();
   ctx.translate(v.x,v.y);ctx.rotate(v.h||0);
   ctx.fillStyle='#e8eef5';ctx.strokeStyle='#111';ctx.lineWidth=1;
   ctx.beginPath();ctx.ellipse(0,0,7,4,0,0,TAU);ctx.fill();ctx.stroke();
   ctx.fillStyle='#f1c27d';ctx.beginPath();ctx.arc(9,0,2.5,0,TAU);ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.stroke();
   ctx.restore();
   ctx.save();ctx.textAlign='center';
   ctx.fillStyle='#5ee0c0';ctx.font='bold 11px '+UI.F;ctx.fillText('VIP '+v.n,v.x,v.y-18);
   ctx.fillStyle='#333';ctx.fillRect(v.x-22,v.y+10,44,5);
   ctx.fillStyle='#5ee0c0';ctx.fillRect(v.x-22,v.y+10,44*clamp((v.rv||0)/VIP_T,0,1),5);
   ctx.restore();
  }}
});


// ####################################################################################################
// ##### MISSIONE 11 · AFFONDA LA FLOTTA
// ##### Affonda la flotta: affonda le FLEET_N navi da guerra nemiche ancorate al largo (MD.fleet).
// ####################################################################################################
// nave della flotta (missione 11): scafo come le navi della mappa; null se non sta tutta in acqua libera (niente moli, rocce, altre navi entro 30 px)
// fuori dalla Città (missione 11): sottomarini (Fondale marino) o astronavi (altri temi) posati dove capita, fuori da edifici, rocce, alberi, acqua e vuoto
const fleetAlt=()=>G.th==7?'sub':xMG(G.th)?'proto':G.th?'space':null;   // interni: prototipi (scafo dimezzato) dentro le stanze
function fleetFitLand(x,y,L,B,a){const g=bgeomEx('ship',L,B),hp=Math.round(SPEC.ship*Math.max(.7,Math.sqrt(L*B)/110)),
  o={t:'b',ty:'ship',shape:'ship',x,y,w:L,h:B,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp,m:hp,sp:1,pal:0,v:2,alt:fleetAlt()},pts=[];
 for(let u=-L/2;u<=L/2;u+=Math.max(18,L/14))for(let v=-B/2;v<=B/2;v+=Math.max(14,B/5)){if(bsd(o,u,v)>2)continue;const w=toWorld(o,u,v);
  if(w[0]<40||w[1]<40||w[0]>WW-40||w[1]>WH-40||inWater(w[0],w[1],0)||(M.th==8&&typeof xVoid==='function'&&xVoid(w[0],w[1],0))||(M.hi&&typeof nav!=='undefined'&&nav&&nav.length&&nav[ncell(w[0],w[1])]))return null;pts.push(w)}
 for(const b of qobs(x,y,o.r+120,[])){if(b.dead)continue;for(const w of pts){if(b.t=='t'){if(Math.hypot(w[0]-b.x,w[1]-b.y)<b.r+20)return null;continue}const l=toLocal(b,w[0],w[1]);if(bsd(b,l[0],l[1])<30)return null}}
 return o}
// interni: posto per uno scafo L×B dentro una stanza (M.sp, k=='r'), lontano dalla partenza e da 'far' (altri punti già scelti) · null se nessuna stanza lo contiene
function roomFit(L,B,far,gap){const P=(M.sp||[]).filter(s=>s.k=='r'&&s.g&&s.g.bb).map(s=>[MSR(),s]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
 const inP=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
 for(const s of P){const[x0,y0,x1,y1]=s.g.bb,w=x1-x0,h=y1-y0;if(Math.max(w,h)<L+30||Math.min(w,h)<B+30)continue;const a=w>=h?0:Math.PI/2;
  for(let t=0;t<12;t++){const x=x0+w/2+(MSR()-.5)*Math.max(0,w-L-30)*(w>=h?1:0)+(MSR()-.5)*Math.max(0,w-B-30)*(w>=h?0:1),y=y0+h/2+(MSR()-.5)*Math.max(0,h-B-30)*(w>=h?1:0)+(MSR()-.5)*Math.max(0,h-L-30)*(w>=h?0:1);
   if(s.g.p&&!inP(s.g.p,x,y))continue;if(dSt({x,y})<=OBJ_MIN||(far||[]).some(q=>Math.hypot(q.x-x,q.y-y)<gap))continue;
   const o=fleetFitLand(x,y,L,B,a+(MSR()<.5?0:Math.PI));if(o){o.room=s;return o}}}
 return null}
// interni: percorso da veicolo fra due stanze lontane (convoglio e camion) · il più lungo fra alcuni tentativi, almeno minL · null se non c'è
function roomRoute(minL,all){secNavBuild();const C=(M.sp||[]).filter(s=>s.k=='r'&&s.g&&s.g.bb).map(s=>({x:(s.g.bb[0]+s.g.bb[2])/2,y:(s.g.bb[1]+s.g.bb[3])/2})).filter(q=>clearAt(q.x,q.y,30));
 const A=C.map(q=>[rtCls(q.x,q.y),MSR(),q]).filter(q=>q[0]<RT_START.length).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,40);   // stanze di partenza: prima le più lontane dalla base, a caso dentro ogni fascia
 let best=null,k0=0;for(const[k,,a]of A){if(k!==k0){if(best&&best.L>=minL)break;k0=k}   // si passa a una fascia più vicina solo se quella prima non ha dato un percorso valido
  const far=C.filter(b=>b!==a&&dSt(b)>OBJ_MIN).sort((p,q)=>Math.hypot(q.x-a.x,q.y-a.y)-Math.hypot(p.x-a.x,p.y-a.y)).slice(0,4);
  for(const b of far){const p=trkNav(a.x,a.y,b.x,b.y),e=p&&p[p.length-1];if(!p||Math.hypot(e[0]-b.x,e[1]-b.y)>80)continue;
   const pts=[[a.x,a.y],...p.map(w=>[w[0],w[1]])],L=plen(pts);if(!best||L>best.L)best={pts,L}}
  if(!all&&best&&best.L>=minL*1.5)break}
 return best&&best.L>=minL?best.pts:null}
// fascia di distanza dalla base di una partenza (convoglio, camion): 0 = la più lontana · RT_START.length = troppo vicina
function rtCls(x,y){const d=dSt({x,y}),i=RT_START.findIndex(m=>d>m);return i<0?RT_START.length:i}
function fleetFit(x,y,L,B,a){const g=bgeomEx('ship',L,B),hp=Math.round(SPEC.ship*Math.max(.7,Math.sqrt(L*B)/110)),
  o={t:'b',ty:'ship',shape:'ship',x,y,w:L,h:B,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp,m:hp,sp:1,pal:0,v:2},pts=[];
 for(let u=-L/2;u<=L/2;u+=Math.max(18,L/14))for(let v=-B/2;v<=B/2;v+=Math.max(14,B/5)){if(bsd(o,u,v)>2)continue;const w=toWorld(o,u,v);if(w[0]<40||w[1]<40||w[0]>WW-40||w[1]>WH-40||!inWater(w[0],w[1],0))return null;pts.push(w)}
 for(const b of qobs(x,y,o.r+120,[])){if(b.t=='t'||b.dead)continue;for(const w of pts){const l=toLocal(b,w[0],w[1]);if(bsd(b,l[0],l[1])<30)return null}}
 return o}
misDef(11,{
 name:'Affonda la flotta',
 story:"Tre navi da guerra nemiche ci tormentano senza sosta: cannoneggiano le nostre posizioni e coprono gli sbarchi nemici. Il comando vuole che quelle navi diventino ammassi di ferraglia contorta. Attraversa il settore, raggiungi la costa e distruggi tutte e tre le navi: quando lo scafo sarà pieno di buchi vedremo quanto bene se la cavano i marinai nemici senza il loro giocattolo.",
 camp:{b:'Tre navi da guerra di {cmd} bombardano le nostre posizioni e proteggono gli sbarchi dei rinforzi nemici. Raggiungi la costa e affondale tutte e tre. Mira agli scafi: le torrette smetteranno di spararci dal fondo del mare.',
  bv:[['noSup','Senza i rifornimenti via terra l’unica speranza è il mare, ma tre navi da guerra nemiche bloccano ogni avvicinamento alla costa. Affondale tutte e tre e le nostre scorte potranno finalmente arrivare via nave.'],
   ['vip','{Vip} ha decifrato la posizione della flotta nemica che ci bombarda: tre navi da guerra sono all’ancora al largo della costa, ferme a rifornirsi. Raggiungile e affondale tutte e tre prima che ripartano.'],
   ['pilots','I superstiti dello schianto hanno visto dove si nasconde la flotta che ha guidato l’antiaerea contro la loro dropship: sono tre navi da guerra al largo della costa. Mandale a fondo tutte e tre, sarà un duro colpo per il nemico.'],
   ['hard','Il nemico ha rinforzato le difese e ora porta i rinforzi via mare, protetti da tre navi da guerra che presidiano la costa. Affondale tutte e tre ed interromperemo il flusso di rinforzi nemici.']],
  w:'La flotta nemica ora riposa sul fondo del mare: il nemico ha perso il controllo della costa e i nostri rifornimenti ora possono arrivare via nave.',l:'La flotta nemica è ancora a galla e domina la costa: il nemico continua a sbarcare rinforzi e a cannoneggiare le nostre posizioni.',sw:['navy'],sl:['fleet'],
  fw:'L’ultima risorsa di {cmd} , e cioè la sua flotta, è ora sul fondo del mare. Senza navi il nemico è rimasto isolato e circondato, senza rinforzi, munizioni e speranza. Si arrendono senza condizioni, la guerra è vinta. Presto sorgerà un museo subacqueo nei relitti delle navi nemiche, per mostrare a tutti che fine fa chi si oppone al nostro dominio.',
  fl:'La flotta nemica domina ancora il mare: i rinforzi nemici sbarcano senza sosta e le nostre ultime difese sulla costa sono state spazzate via. La regione è persa, siamo circondati e l’unica via di fuga ormai era proprio il mare... ora resteremo qui ad affrontare le conseguenze del nostro fallimento.'},
 unlock:['xdr'],   // campagna: Corazza Air (prima Wingman, ora sempre disponibile)
 dir:{dev:({has})=>has('noSup')?4:has('hard')||has('pilots')?3:2,fin:({has})=>1+(has('noSup')?2:0)+(has('hard')?1:0)},
 th:[0,1,2,3,4,5,6,7,8,9,10,11,12,13],                // Città: navi in mare · interni: 3 prototipi in stanze diverse · Fondale marino: sottomarini · Luna, Marte, Tritone, Stazione orbitale: astronavi (dove capita) · niente interni
 static(K){const{MR,mr,shuf}=K;const N=FLEET_N,pick=[],made=[],inSea=(x,y)=>seaU(x,y)>coastV(seaV(x,y))-10&&inWater(x,y,0),spread=(o,g)=>pick.every(p=>Math.hypot(o.x-p.x,o.y-p.y)>g);
   if(fleetAlt()){   // fuori dalla Città: 3 scafi posati dove capita, lontani dalla partenza e distanziati
    if(fleetAlt()=='proto')for(let g of[FLEET_GAP,FLEET_GAP/2,600])while(pick.length<N){const o=roomFit(mr(130,170),mr(34,42),pick,g);if(!o)break;o.id=M.obs.length;M.obs.push(o);gAdd(o);made.push(o);pick.push(o)}   // interni: prima nelle stanze (stanze diverse), poi ovunque (corridoi)
    for(let tr=0;pick.length<N&&tr<3000;tr++){const pr=fleetAlt()=='proto',o=fleetFitLand(mr(300,WW-300),mr(300,WH-300),pr?mr(130,170):mr(260,340),pr?mr(34,42):mr(66,82),pr?(MR()*4|0)*Math.PI/2:MR()*TAU);   // prototipo: metà nave, allineato alla stanza
     if(!o||dSt(o)<=OBJ_MIN||!spread(o,tr<2000?FLEET_GAP:FLEET_GAP/2))continue;o.id=M.obs.length;M.obs.push(o);gAdd(o);made.push(o);pick.push(o)}
    if(pick.length<N){for(const o of made)o.dead=1;return false}
    for(const o of pick){o.fleet=1;o.v=2}MD.fleet=pick;return true}
   // 1) navi già in mare (non nei laghi), lontane dalla partenza e distanziate fra loro
   const pool=shuf(M.obs.filter(o=>o.shape=='ship'&&!o.dead&&dSt(o)>OBJ_MIN&&inSea(o.x,o.y)));
   for(const g of[FLEET_GAP,FLEET_GAP/2])for(const o of pool){if(pick.length>=N)break;if(pick.indexOf(o)<0&&spread(o,g))pick.push(o)}
   // 2) mancano navi (mappa selvaggia, mare stretto): se ne varano di nuove nel mare libero, parallele alla costa o di traverso
   for(let tr=0;pick.length<N&&tr<1500;tr++){const L=mr(260,360),B=mr(66,86),v=mr(300,WH-300),along=tr%3!=0,half=along?B/2:L/2,u0=coastV(v)+half+40,u1=WW-half-40;if(u0>u1)continue;
    const a=SIDE*Math.PI/2+(along?(MR()<.5?1:-1)*Math.PI/2:0)+mr(-.25,.25),q=fromUV(mr(u0,u1),v),o=fleetFit(q[0],q[1],L,B,a);
    if(!o||dSt(o)<=OBJ_MIN||!spread(o,tr<900?FLEET_GAP:FLEET_GAP/2))continue;
    o.id=M.obs.length;M.obs.push(o);gAdd(o);made.push(o);pick.push(o)}
   if(pick.length<N){for(const o of made)o.dead=1;return false}   // mare inservibile: si cambia mappa
   pick.sort((p,q)=>seaV(p.x,p.y)-seaV(q.x,q.y));   // numerate lungo la costa
   for(const o of pick){o.fleet=1;o.v=2}MD.fleet=pick;return true},   // affonda la flotta: 3 navi da guerra nemiche in mare

 spawn(S){const{put,squad}=S;
 {for(const o of MD.fleet){if(o.dead)continue;   // ogni nave: l'unità che ne comanda le torrette, un jet di scorta sopra e un presidio sulla costa più vicina
  const u=mkUnit(UK_SHIP,o.x,o.y,-1);u.ms=1;u.h=u.thr=u.thr2=u.thr3=o.a;shipLink(u);
  mkUnit(UK_JET,o.x,o.y,GID++).ms=1;
  if(o.alt){if(o.alt=='proto'){squad(o.x,o.y,2,o.r+40,o.r+200,false);continue}put(UK_TUR,o.x,o.y,o.r+60,o.r+260,-1);squad(o.x,o.y,2,o.r+80,o.r+300,false);continue}   // sottomarino / astronave: presidio attorno allo scafo
  const v=seaV(o.x,o.y),c=fromUV(coastV(v)-260,v);put(UK_TUR,c[0],c[1],0,220,-1);squad(c[0],c[1],2,60,240,false)}}},
 ships(){for(const o of MD.fleet||[])if(!o.dead){o.aiS=1;o.mil=0;o.v=2}},   // le navi nemiche sono quelle della flotta (niente nave nemica a caso)
 tick(dt,pl){const m=MS;
 {const N=MD.fleet.length,n=MD.fleet.filter(o=>o.dead).length;
  if(n>(m.fs|0)){m.fs=n;if(n<N)announce((fleetAlt()=='sub'?'Sottomarino nemico distrutto! (':fleetAlt()=='proto'?'Prototipo nemico distrutto! (':fleetAlt()?'Astronave nemica distrutta! (':'Nave nemica affondata! (')+n+'/'+N+')')}
  for(const o of MD.fleet)if(o.dead&&!o.pd){o.pd=1;misPatrol(o.x,o.y)}   // ogni nave affondata: pattuglie fra la nave e l'estrazione
  if(n>=N)objDone('Flotta nemica affondata!')}},
 info(){const F=MD.fleet||[],n=F.filter(o=>o.dead).length,hp=F.reduce((a,o)=>a+(o.dead?0:Math.max(0,o.hp)),0),mh=F.reduce((a,o)=>a+o.m,0)||1;
   const nm=fleetAlt()=='sub'?'sottomarini':fleetAlt()=='proto'?'prototipi':fleetAlt()?'astronavi':'navi';return{t:'Affonda la flotta nemica: colpisci gli scafi · '+nm+' distrutti '+n+'/'+F.length,f:F.length?n/F.length:0,c:'#ff4a4a',h:hp/mh}},
 marks(o){
 {for(const s of MD.fleet||[])if(!s.dead)o.push({x:s.x,y:s.y,c:'#ff4a4a'})}   // navi ancora a galla
},
 drawWorld(){
 (MD.fleet||[]).forEach((o,i)=>{if(o.dead||!(o.va>.03))return;   // navi della flotta: nome e vita dello scafo (solo se la nave si vede)
  const y=o.y-(Math.abs(o.s)*o.w+Math.abs(o.c)*o.h)*.5-14;ctx.save();ctx.globalAlpha=o.va;ctx.textAlign='center';   // appena sopra lo scafo, qualunque sia la sua rotazione
  ctx.fillStyle='#333';ctx.fillRect(o.x-44,y,88,6);ctx.fillStyle='#ff4a4a';ctx.fillRect(o.x-44,y,88*clamp(o.hp/o.m,0,1),6);
  ctx.fillStyle='rgba(255,140,140,.95)';ctx.font='bold 14px '+UI.F;ctx.fillText((o.alt=='sub'?'SOTTOMARINO ':o.alt=='proto'?'PROTOTIPO ':o.alt?'ASTRONAVE ':'NAVE ')+(i+1),o.x,y-6);ctx.restore()});}
});


// ####################################################################################################
// ##### MISSIONE 12 · RUBA IL CAMION
// ##### Ruba il camion: un camion nemico ben scortato porta una tecnologia lungo un percorso molto lungo fino alla sua destinazione (porto, aeroporto o ripiego).
// ##### Sali a bordo (anche con la scorta viva) e portalo intatto all'estrazione. Dal primo salto a bordo il camion è il bersaglio dei nemici e ogni TRK_WAVE_T s arriva un'ondata.
// ####################################################################################################
// Il camion è un veicolo guidabile vero (VHC.list[MD.tvid], creato dal seed in vehInit con il campo vehs): finché nessuno ci sale lo muove la missione lungo MD.pts.
// Senza pilota i colpi lo raggiungono attraverso trkProxy, un alleato di allyList che legge e scrive la vita del mezzo; con un pilota i colpi vanno al pilota (vehHit).
// Fuoco amico: i colpi dei giocatori lo danneggiano sempre; torrette e wingman dei giocatori mai; l'AI nemica solo dopo il furto.
const trkV=()=>MD.tvid!=null?VHC.list[MD.tvid]:null;
const trkSpd=()=>Math.min(TRK_V*TEST_SPD,MD.len/TRK_TMIN);   // velocità del camion lungo il percorso (px/s): quella normale, o meno se il percorso è corto (almeno TRK_TMIN secondi)
function trkProxy(){const v=trkV();if(!v)return null;const T=VEH_T[v.k];
 return{id:-30,al:1,z:0,on:1,rr:T.r,ar:T.ar,burn:0,
  get x(){return v.x},get y(){return v.y},get hp(){return v.hp},set hp(h){v.hp=h},get mhp(){return v.mhp},
  get noTg(){return !MS.tb},                                               // prima del furto i nemici non lo prendono di mira: è il loro camion
  dmgOk(o){if(o!=null&&o>=0&&o<1000)return true;                            // giocatori: sempre
   return !!MS.tb&&!(o!=null&&o>=1000&&secId(o))}}}                         // dopo il furto: tutti tranne torrette e wingman dei giocatori
// percorso da veicolo (come i furgoni della missione 8: alberi e rocce bloccano) · null = non si arriva
// (navPath, se dalla partenza non si esce, restituisce la sola meta: lo si riconosce perché la meta non è in linea retta)
function trkNav(x,y,gx,gy){if(!NAVV||NAVV.length!==nav.length)secNavBuild();const o=nav;nav=NAVV;
 try{const p=navPath(x,y,gx,gy);if(p.length===1&&Math.hypot(gx-x,gy-y)>NC*2&&!navLos(x,y,gx,gy))return null;return p}finally{nav=o}}
// percorso del convoglio: lungo le strade fra i siti (M.links), costruito all'indietro dalla destinazione; ripiego: percorso da veicolo fra due siti lontani
const TRK_DST='payncikqstfvg';   // destinazioni preferite, in ordine: porto, aeroporto, cantiere spaziale, silos, base, industria...
function trkRoute(K){const{sites,shuf}=K,rank=s=>{const i=TRK_DST.indexOf(s.k);return i<0?99:i};secNavBuild();   // griglia da veicolo di questa mappa (la si ricostruisce: ogni tentativo di mappa è diverso)
 const dsts=shuf(sites.filter(s=>dSt(s)>1500)).sort((a,b)=>rank(a)-rank(b)),E=(M.links||[]).filter(r=>r.lk&&r.pts&&r.pts.length>1&&sites.includes(r.lk[0])&&sites.includes(r.lk[1]));
 let best=null;   // il percorso più lungo trovato finora (si restituisce subito il primo lungo almeno TRK_LMIN)
 for(const D of dsts.slice(0,5)){const cands=[];let it=0;
  const walk=(node,segs,L,used)=>{for(const e of E){if(++it>60000||cands.length>300)return;const fw=e.lk[0]===node,bw=e.lk[1]===node;if(!fw&&!bw||segs.some(s=>s.e===e))continue;
    const nx=fw?e.lk[1]:e.lk[0];if(used.has(nx))continue;const nl=L+plen(e.pts);if(nl>TRK_LMAX)continue;
    const sg=segs.concat([{e,fw}]),q=fw?e.pts[e.pts.length-1]:e.pts[0];   // q = capo della strada dal lato di nx (dove partirà il camion)
    {const k=rtCls(q[0],q[1]);if(nl>=TRK_LMIN*.5&&k<RT_START.length)cands.push({sg,L:nl,k})}
    if(sg.length<6){used.add(nx);walk(nx,sg,nl,used);used.delete(nx)}}};
  walk(D,[],0,new Set([D]));if(!cands.length)continue;
  // tratti in fila: due strade che arrivano a capi diversi dello stesso sito si collegano con un percorso da veicolo; se il raccordo non arriva, il candidato è scartato
  const build=c=>{const pts=[];for(const s of c.sg){const q=s.e.pts.map(a=>a.slice());if(!s.fw)q.reverse();
    const l=pts[pts.length-1];if(l&&Math.hypot(q[0][0]-l[0],q[0][1]-l[1])>120){const p=trkNav(l[0],l[1],q[0][0],q[0][1]),e=p&&p[p.length-1];
     if(!p||Math.hypot(e[0]-q[0][0],e[1]-q[0][1])>60)return null;
     for(const w of p)pts.push([w[0],w[1]])}
    for(const a of q){if(pts.length&&Math.hypot(a[0]-pts[pts.length-1][0],a[1]-pts[pts.length-1][1])<2)continue;pts.push(a)}}
   return pts.reverse()};                                                   // costruito dalla destinazione: si rovescia
  const good=shuf(cands.filter(c=>c.L>=TRK_LMIN)).sort((a,b)=>a.k-b.k),rest=cands.filter(c=>c.L<TRK_LMIN).sort((a,b)=>b.L-a.L);   // prima quelli abbastanza lunghi (a caso, ma partendo dalle fasce più lontane dalla base), poi i più lunghi
  let bD=null;for(const c of good.concat(rest).slice(0,120)){const pts=build(c);if(!pts)continue;const L=plen(pts);if(L>=TRK_LMIN)return{pts,D};if(!bD||L>bD.L)bD={pts,D,L}}
  if(bD&&bD.L>=TRK_LREJ)return bD;                                          // destinazione migliore con un percorso accettabile: meglio di una peggiore più lunga
  if(bD&&(!best||bD.L>best.L))best=bD}
 if(best)return best;
 const D=dsts[0];if(!D)return null;
 const S0=sites.filter(s=>s!==D&&dSt(s)>RT_START[RT_START.length-1]).sort((a,b)=>Math.hypot(b.x-D.x,b.y-D.y)-Math.hypot(a.x-D.x,a.y-D.y))[0];if(!S0)return null;
 const a=zoneAt(S0),b=zoneAt(D),p=trkNav(a.x,a.y,b.x,b.y),l=p&&p[p.length-1];
 if(!p||Math.hypot(l[0]-b.x,l[1]-b.y)>300)return null;const pts=[[a.x,a.y],...p];if(plen(pts)<TRK_LMIN*.4)return null;return{pts,D}}
// cacciatori del camion (scorta e ondate, u.tkh): prima del furto ognuno tiene il suo posto attorno al camion (u.tko), dopo il furto tutti puntano il camion
function trkAim(v){const c=Math.cos(v.h),s=Math.sin(v.h),ld=TRK_V*TRK_UPD*.5;
 for(const u of units){if(!u.tkh||u.dead)continue;
  if(MS.tb||!u.tko){u.awx=v.x;u.awy=v.y;u.awr=60}
  else{const a=u.tko[0]+ld,b=u.tko[1];u.awx=v.x+a*c-b*s;u.awy=v.y+a*s+b*c}}}   // un po' più avanti: il camion intanto si muove
function trkWave(v){const g=GID++;let c=0;
 for(let i=0;i<TRK_WAVE_N;i++){const k=getRandomEnemyType(),s=waveSpot(k,v.x,v.y,TRK_WAVE_D[0],TRK_WAVE_D[1],null,60);if(!s)continue;
  waveUnit(mkUnit(k,s.x,s.y,g),v.x,v.y,60).tkh=1;c++;fxSpawn(s.x,s.y,'#ff9a3a',10,true)}
 if(c)announce('Rinforzi nemici in arrivo: vogliono il camion!')}
misDef(12,{
 name:'Ruba la tecnologia',
 story:"Un convoglio nemico sta trasportando via terra una preziosa tecnologia. Se il veicolo arriva a destinazione la tecnologia sarà a disposizione del nemico. Il veicolo è lento e poco corazzato: elimina la scorta, salici sopra e riportalo intatto al punto di estrazione. Attenzione a dove spari: se lo fai saltare in aria, la tecnologia salta con lui. E appena lo rubi, il nemico rivorrà indietro il suo giocattolo... con gli interessi.",
 camp:{b:'{Cmd} sta spostando via terra una tecnologia che potrebbe cambiare le sorti della guerra: usa un veicolo lento e poco corazzato, ma ben scortato, diretto alla sua base primaria. Intercettalo prima che arrivi, rubalo e riportalo intatto all’estrazione. Occhio al fuoco: se il veicolo esplode la tecnologia è perduta.',
  bv:[['vip','{Vip} ci ha passato il percorso del convoglio nemico: sappiamo dove passerà il veicolo con la preziosa nuova tecnologia. Intercettalo, rubalo e riportalo intatto all’estrazione. Ho detto: intatto!'],
   ['noSup','Senza rifornimenti ci serve ogni vantaggio possibile: il nemico sposta alcuni rifornimenti via terra su un veicolo lento e poco corazzato. Rubalo e riportalo intatto all’estrazione. Ci servono davvero quelle risorse, non possiamo andare avanti mangiando sempre sassi!']],
  w:'Il veicolo è nelle nostre mani e il prezioso carico è intatto: ben fatto.',l:'Il carico è perduto: ora è nella base del nemico, fuori dalla nostra portata.',sw:['tech'],sl:['noTech']},
 unlock:['xagi'],   // campagna: Agilità Air (prima Fumogeni, ora sempre disponibili)
 dir:{open:1,dev:({has})=>has('vip')||has('noSup')?3:2},
 th:[0,1,2,3,4,5,6,7,8,9,10,11,12,13],                // all'aperto: strade lunghe · interni: da una stanza a una stanza lontana
 need:()=>['a','g'],                    // destinazione (aeroporto, se manca il porto) e almeno una città da cui partire
 extShow:1,
 static(K){const r=M.hi?(p=>p&&{pts:p,D:{k:'r'}})(roomRoute(2000,1)):trkRoute(K);if(M.hi&&r&&r.pts.length>=2){const pts=r.pts;   // interni: niente lunghezza minima delle strade
   MD.pts=pts;MD.cl=[0];for(let i=1;i<pts.length;i++)MD.cl.push(MD.cl[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));MD.len=MD.cl[pts.length-1];
   const e=pts[pts.length-1];MD.dst={x:e[0],y:e[1],k:'r'};return true}
if(!r||r.pts.length<2||plen(r.pts)<TRK_LREJ)return false;const pts=r.pts;   // percorso troppo corto: si cambia mappa
  if(rtCls(pts[0][0],pts[0][1])>=RT_START.length)return false;                     // il convoglio non parte addosso alla base dei giocatori
  MD.pts=pts;MD.cl=[0];for(let i=1;i<pts.length;i++)MD.cl.push(MD.cl[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));MD.len=MD.cl[pts.length-1];
  const e=pts[pts.length-1];MD.dst={x:e[0],y:e[1],k:r.D.k};return true},
 vehs(add){const q=pathAt(0);add(M.hi?VK_TPAL:VK_TRK,q.x,q.y,q.h);MD.tvid=VHC.list.length-1},   // camion (o transpallet negli interni): stesso id su host e client
 spawn(){const m=MS,v=trkV();m.tk=trkProxy();m.ts=0;m.tb=0;m.tw=TRK_WAVE_T;m.tu=0;if(!v)return;
  const g=GID++,q=pathAt(0),c=Math.cos(q.h),s=Math.sin(q.h);
  TRK_ESC.forEach((k,i)=>{const o=TRK_FORM[i%TRK_FORM.length];   // scorta: in formazione attorno al camion, segue i posti di TRK_FORM
   for(let tr=0;tr<60;tr++){const j=tr*6,a=o[0]+rnd(-j,j),b=o[1]+rnd(-j,j),x=q.x+a*c-b*s,y=q.y+a*s+b*c;
    if(x>60&&y>60&&x<WW-60&&y<WH-60&&clearAt(x,y,k==UK_APC?30:22)){const u=waveUnit(mkUnit(k,x,y,g),x,y,0);u.tkh=1;u.tko=o;break}}})},
 tick(dt,pl){const m=MS,v=trkV();if(!v)return;
  if(!v.dead&&v.hp<=0){vehDestroy(v,m.tk&&m.tk.lh);if(NET.on)bcast({t:'vx',vid:v.id})}   // distrutto da fermo (con un pilota lo fa già vehHit)
  if(v.dead){finish(1,'Il camion è stato distrutto: la tecnologia è perduta');return}
  m.tu-=dt;if(m.tu<=0){m.tu=TRK_UPD;trkAim(v)}
  if(!m.tb){
   if(v.drv>=0){m.tb=1;m.tw=TRK_WAVE_T;trkAim(v);announce('Camion rubato! Portalo intatto all’estrazione: ora vi danno tutti la caccia');misPatrol(v.x,v.y);return}   // primo giocatore a bordo
   m.ts=Math.min(MD.len,m.ts+trkSpd()*dt);
   if(m.ts>=MD.len)finish(1,'Il camion è arrivato a destinazione: la tecnologia è perduta');
   return}
  m.tw-=dt;if(m.tw<=0){m.tw=TRK_WAVE_T;trkWave(v)}
  if(Math.hypot(v.x-EXT[0],v.y-EXT[1])<EXT_R)objDone('Tecnologia recuperata!')},
 // tutti: il camion segue il percorso finché nessuno l'ha rubato (il client insegue piano piano la distanza percorsa che arriva dall'host)
 anim(dt){const m=MS,v=trkV();if(!v||v.dead||m.tb||v.drv>=0||!MD.pts)return;let s=m.ts||0;
  if(!authority()){m.cs=m.cs==null?s:m.cs+trkSpd()*dt;if(Math.abs(s-m.cs)>200)m.cs=s;else m.cs+=(s-m.cs)*Math.min(1,2*dt);s=clamp(m.cs,0,MD.len)}
  const q=pathAt(s);v.x=q.x;v.y=q.y;v.h+=ad(q.h,v.h)*Math.min(1,5*dt)},
 allies(){const v=trkV(),p=MS.tk;return p&&v&&!v.dead&&v.drv<0&&v.hp>0?[p]:[]},   // senza pilota: lo colpiscono i colpi (con il pilota li prende il pilota)
 engine(){const v=trkV();return v&&!v.dead&&v.drv<0&&!MS.tb?v:null},          // motore del camion in marcia
 info(){const m=MS,v=trkV();if(!v)return{t:'',f:-1};const h=v.mhp?clamp(v.hp/v.mhp,0,1):0;
  if(!m.tb)return{t:'Ruba il camion della tecnologia prima che arrivi a destinazione (zona '+regione(MD.dst.x,MD.dst.y)+')',f:MD.len?m.ts/MD.len:0,c:'#ff4a4a',h};
  const d=Math.hypot(v.x-EXT[0],v.y-EXT[1]);
  return{t:(v.drv>=0?'Porta il camion intatto all’estrazione':'Il camion è fermo: risali e portalo all’estrazione')+' · rinforzi tra '+Math.ceil(Math.max(0,m.tw))+' s',f:clamp(1-(d-EXT_R)/Math.max(WW,WH),0,1),c:'#5ee0c0',h}},
 marks(o){const v=trkV();if(!v||v.dead)return;if(!MS.tb||v.drv<0)o.push({x:v.x,y:v.y,c:MS.tb?'#5ee0c0':'#ff4a4a'});if(MS.tb)o.push({x:EXT[0],y:EXT[1],c:'#5ee0c0'})},
 pack(){const m=MS,v=trkV();return[Math.round(m.ts||0),m.tb|0,Math.round(m.tw||0),v?Math.max(0,Math.ceil(v.hp)):0]},
 unpack(a,i){const m=MS,v=trkV();m.ts=+a[i]||0;m.tb=a[i+1]|0;m.tw=+a[i+2]||0;if(v&&!v.dead&&v.drv<0)v.hp=+a[i+3]||0},
 clientInit(){const m=MS;m.tk=trkProxy();m.ts=0;m.tb=0;m.tw=TRK_WAVE_T},
 // percorso del convoglio (rosso tratteggiato, finché il camion non è rubato) e destinazione nemica
 drawUnder(){if(!MD.pts||!MD.dst)return;ctx.save();
  if(!MS.tb){ctx.strokeStyle='rgba(255,74,74,.45)';ctx.lineWidth=6;ctx.setLineDash([26,22]);ctx.beginPath();MD.pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();ctx.setLineDash([])}
  const d=MD.dst;ctx.fillStyle='rgba(255,74,74,.12)';ctx.strokeStyle='rgba(255,74,74,.8)';ctx.lineWidth=5;ctx.beginPath();ctx.arc(d.x,d.y,90,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='rgba(255,140,140,.95)';ctx.font='bold 14px '+UI.F;ctx.textAlign='center';ctx.fillText('DESTINAZIONE NEMICA',d.x,d.y+5);ctx.restore()}
});


// ####################################################################################################
// ##### MISSIONE 13 · EVASIONE
// ##### Evasione: appena atterrati i giocatori vengono circondati e catturati (niente comandi, si ruota solo il mirino), poi schermo nero.
// ##### Si riappare lontano da tutto armati solo della lama: raggiungi un'armeria ed equipaggiati, distruggi la prigione (MD.pri), poi l'estrazione.
// ##### Squadre di ricerca battono la zona attorno ai giocatori per tutta la missione: bisogna muoversi senza farsi vedere.
// ####################################################################################################
// Fasi (MS.eph): 0 atterraggio · 1 accerchiamento · 2 verso il nero · 3 in fuga: raggiungi un'armeria · 4 distruggi la prigione. Comandi tolti nelle fasi 0-2.
// Decide l'host (o il singolo); ogni dispositivo toglie da sé il proprio equipaggiamento quando vede la fase 3 (MS.edz). MS.ept = secondi nella fase · MS.ebt = secondi dal risveglio (schermo nero).
// un nemico messo in (ux,uy) vedrebbe un Grunt in (x,y)? Stessa regola di think (AGsim.js): raggio di vista, muri e dislivelli (chi vola vede oltre gli ostacoli)
function escSight(u){const T=UT[u.k],R=k=>k!=null&&k>=0?WEAPONS[k].range:0,w=u.bw!=null?u.bw:T.w;return Math.max(AI_SIGHT_MIN,has3(u.k)?Math.max(R(T.w),R(T.w2)*(UT[UK_TUR].rm||1),R(T.w3)*2)*AI_SIGHT_K:w>=0?R(w)*((u.bw==null&&T.rm)||1)*AI_SIGHT_K:SIGHT_NOW)}
function escSees(u,ux,uy,x,y){const d=Math.hypot(ux-x,uy-y);return d<escSight(u)+80&&(u.z?!M.hi||!xHiBlock(ux,uy,x,y):!losBlocker(ux,uy,x,y,14)&&!lvlBlocker(ux,uy,x,y))}
// ... nemmeno facendo il suo giro di pattuglia attorno a (ux,uy)? (il punto e 8 punti a 170 px, solo quelli dove può andare)
function escRound(u,ux,uy,x,y){if(escSees(u,ux,uy,x,y))return true;if(u.z||Math.hypot(ux-x,uy-y)>escSight(u)+260)return false;
 for(let i=0;i<8;i++){const a=i*TAU/8,px=ux+Math.cos(a)*170,py=uy+Math.sin(a)*170;if(px>0&&py>0&&px<WW&&py<WH&&!nav[ncell(px,py)]&&escSees(u,px,py,x,y))return true}return false}
const escFoe=u=>!u.dead&&!u.sec&&!u.pri&&!u.frz,escMov=u=>escFoe(u)&&!UT[u.k].fixed&&u.k<UK_HUM&&!u.bdf&&!u.pol;   // escMov: chi si può spostare (non torrette e navi: da quelle si sta lontani scegliendo il punto; infiltrati e guardie cambiano percorso, vedi escCalm)
// quanto è riparato e tranquillo un punto (più alto = meglio): muro vicino, direzioni chiuse da ostacoli, niente torrette e omini in vista, caserme lontane, pochi nemici attorno
function escScore(x,y){let s=0,m=1e9;for(const o of qobs(x,y,ESC_COVER+30,[])){if(o.t!='b'||o.dead)continue;const l=toLocal(o,x,y);m=Math.min(m,bsd(o,l[0],l[1]))}
 if(m<=ESC_COVER)s+=3;let n=0;for(let i=0;i<16;i++){const a=i/16*TAU;if(losBlocker(x,y,x+Math.cos(a)*280,y+Math.sin(a)*280,0))n++}s+=n/16*5;
 for(const b of BAR)if(!b.dead&&Math.hypot(b.x-x,b.y-y)<ESC_SAFE)s-=4;
 for(const u of units){if(!escFoe(u))continue;const d=Math.hypot(u.x-x,u.y-y);if(d>2100)continue;const v=escSees(u,u.x,u.y,x,y);if(escMov(u))s-=(v?.8:0)+(d<ESC_SAFE?.4:0);else s-=UT[u.k].fixed?(v?20:0)+(d<350?15:d<ESC_CLEAR?6:0):(v?1:0)+(d<ESC_CLEAR?.5:0)}
 return s}
// punto di fuga: lontano dalla partenza, dalla prigione e dai nemici, fra ESC_ARM[0] e ESC_ARM[1] dall'armeria più vicina e raggiungibile a piedi da lei · fra ESC_TRY punti validi si tiene il più riparato (escScore)
function escSpot(){const A=ARM.list.filter(o=>!o.dead),pr=MD.pri,dA=(x,y)=>A.reduce((m,o)=>Math.min(m,Math.hypot(o.x-x,o.y-y)),1e9);let best=null,bs=-1e9;const RM=new Map();
 // raggiungibile a piedi dall'armeria o: negli interni le porte chiuse non contano (si sfondano anche con la lama), i muri sì
 const reach=(o,x,y)=>{let m=RM.get(o);if(!m)RM.set(o,m=M.hi?alnReach(o.x,o.y,o.r,b=>b.t!='t'&&b.ty!='door'):waveReach(o.x,o.y,o.r).slice());return m[ncell(x,y)]===1};
 const ok=(x,y)=>x>200&&y>200&&x<WW-200&&y<WH-200&&seaU(x,y)<SEA-100&&!inWater(x,y,40)&&!(M.VD&&xVoid(x,y,40))&&!nav[ncell(x,y)]&&clearAt(x,y,24);
 for(let pass=0;pass<8;pass++){const k=1+pass*.4,kf=1+pass/7;let n=0;   // a ogni giro le distanze si allentano (kf: quelle da base e prigione, mai sotto la metà)
  for(let t=0;t<2500&&n<ESC_TRY;t++){const x=rnd(200,WW-200),y=rnd(200,WH-200);if(!ok(x,y))continue;
   if(dSt({x,y})<ESC_START/kf||pr&&Math.hypot(pr.x-x,pr.y-y)<ESC_PRI_F/kf)continue;
   if(A.length){const d=dA(x,y);if(d<ESC_ARM[0]/k||d>ESC_ARM[1]*k)continue;
    const o=A.reduce((b,q)=>Math.hypot(q.x-x,q.y-y)<Math.hypot(b.x-x,b.y-y)?q:b);if(!reach(o,x,y))continue}   // si arriva a piedi all'armeria più vicina
   n++;const s=escScore(x,y);if(s>bs){bs=s;best=[x,y]}}
  if(best&&bs>0)return best}   // nessun punto davvero buono: si allarga la ricerca e si tiene il migliore di tutti
 if(best)return best;
 const q=M.dm&&M.dm.length?M.dm.reduce((b,p)=>dSt({x:p[0],y:p[1]})>dSt({x:b[0],y:b[1]})?p:b):null;return q?q.slice():null}   // ripiego: il punto del deathmatch più lontano dalla partenza
// attorno al punto di fuga (x,y) non resta nessuno pronto a sparare: chi è troppo vicino o lo vede si sposta (con tutta la sua squadra) in un'altra zona, da dove non lo vede; tutti dimenticano dov'erano i giocatori
function escCalm(x,y){const done=new Set();
 for(const u of units){if(!escMov(u)||done.has(u)||!(Math.hypot(u.x-x,u.y-y)<ESC_SAFE||escSees(u,u.x,u.y,x,y)||escRound(u,u.hx,u.hy,x,y)))continue;
  const S=u.g>=0?units.filter(v=>v.g===u.g&&escMov(v)):[u],d0=S.reduce((m,v)=>v.z?Math.max(m,escSight(v)+150):m,ESC_AWAY[0]),d1=Math.max(ESC_AWAY[1],d0+600);let put=null;for(const v of S)done.add(v);
  for(let t=0;t<240&&!put;t++){const a=Math.random()*TAU,d=rnd(d0,d1),cx=x+Math.cos(a)*d,cy=y+Math.sin(a)*d,P2=[];if(t<160&&ARM.list.some(o=>!o.dead&&Math.hypot(o.x-cx,o.y-cy)<500))continue;   // non davanti alle armerie, dove bisogna arrivare
   for(const v of S){let f=null;for(let k=0;k<8&&!f;k++){const b=Math.random()*TAU,e=P2.length||k?rnd(40,90+k*10):0,px=cx+Math.cos(b)*e,py=cy+Math.sin(b)*e;
      if(px>80&&py>80&&px<WW-80&&py<WH-80&&seaU(px,py)<SEA-100&&(v.z||clearAt(px,py,v.k==UK_TANK?40:22)&&!nav[ncell(px,py)])&&!escRound(v,px,py,x,y))f=[px,py]}
    if(!f)break;P2.push(f)}
   if(P2.length===S.length)put=P2}
  if(!put){for(const v of S)if(Math.hypot(v.x-x,v.y-y)<ESC_CLEAR||escSees(v,v.x,v.y,x,y))v.escX=1;continue}   // nessun posto adatto (rarissimo): sparisce durante lo schermo nero
  S.forEach((v,i)=>{v.x=v.hx=v.px=v.gx=put[i][0];v.y=v.hy=v.py=v.gy=put[i][1];v.vx=v.vy=0;v.bo=null;v.stk=0;v.rp=0;v.rh=0;v.wt=rnd(0,3)})}
 // infiltrati e guardie travestite: camminano sui percorsi dei civili, quindi si spostano su un altro percorso dello stesso tipo, lontano
 for(const u of units){if(!escFoe(u)||u.k<UK_HUM||u.bdf||u.pol||Math.hypot(u.x-x,u.y-y)>=ESC_SAFE&&!escSees(u,u.x,u.y,x,y))continue;const r0=CIV.rd[u.rj];let k=r0?0:200;
  for(;k<200;k++){const j=Math.random()*CIV.rd.length|0,r=CIV.rd[j];if(!r.ped||r.hw||r.pc!==r0.pc)continue;const ps=Math.random()*2*r.L,po=r.off?0:(Math.random()<.5?1:-1)*(r.w/2+7),q=civPathAt(r,ps,po);
   if(Math.hypot(q[0]-x,q[1]-y)<ESC_SAFE+300||!clearAt(q[0],q[1],14))continue;u.rj=j;u.ps=ps;u.po=po;u.x=u.hx=q[0];u.y=u.hy=q[1];u.h=q[2];u.rb=0;break}
  if(k>=200&&Math.hypot(u.x-x,u.y-y)<ESC_SAFE)u.escX=1}
 if(units.some(u=>u.escX))units=units.filter(u=>!u.escX);
 for(const u of units)if(escFoe(u)&&!u.bdf&&!u.pol){u.st=0;u.lkt=0;u.T=null;u.vis=false;u.path=null;u.pt=0;u.fk=0;u.sa=0;u.sw=0;u.aimT=0}
 for(const R of ROAM)R.t=Math.max(R.t,ESC_HUNT_FIRST*2)}   // le squadre itineranti non si mettono in viaggio proprio adesso
// cattura: ESC_SURR_N nemici appaiono attorno ai giocatori, fermi e rivolti verso di loro (u.frz: non agiscono)
function escSurround(){const pl=plist();if(!pl.length)return;const cx=pl.reduce((s,q)=>s+q.x,0)/pl.length,cy=pl.reduce((s,q)=>s+q.y,0)/pl.length,g=GID++,a0=Math.random()*TAU;
 for(let i=0;i<ESC_SURR_N;i++){const k=i%4==3?UK_SNIP:UK_MECH;
  for(let tr=0;tr<120;tr++){const a=a0+i/ESC_SURR_N*TAU+rnd(-.12,.12)*(1+tr/8),d=(rnd(ESC_SURR_R[0],ESC_SURR_R[1])+tr*3)*(US<1?.5:1),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;   // se il posto è occupato (base, muri) si sposta un poco di lato e più in là · negli esterni (US<1) a metà distanza
   if(!(x>60&&y>60&&x<WW-60&&y<WH-60)||inWater(x,y,20)||!clearAt(x,y,22)||units.some(v=>v.esc0&&Math.hypot(v.x-x,v.y-y)<44))continue;
   const u=mkUnit(k,x,y,g);u.ms=1;u.frz=1;u.esc0=1;u.h=u.th=Math.atan2(cy-y,cx-x);fxSpawn(x,y,'#ff4a4a',8,true);break}}
 announce('Imboscata! Siete circondati: non muovetevi')}
// buio pieno: via gli accerchiatori, i giocatori si risvegliano nel punto di fuga (i client ricevono la nuova posizione con 'rs')
function escWake(){units=units.filter(u=>!u.esc0);if(NET.on)NET.fk=0;   // spariscono in silenzio: sui client le toglie lo snapshot completo (forzato subito), senza esplosioni
 const s=escSpot();if(!s)return;escCalm(s[0],s[1]);let i=0;
 for(const q of plist()){const a=i*2.4,d=i?44:0,[x,y]=i?freeNear(s[0]+Math.cos(a)*d,s[1]+Math.sin(a)*d,20):s;i++;
  q.x=x;q.y=y;q.vx=q.vy=0;q.air=false;q.z=0;q.dt=0;
  if(q!==P){q.tx=x;q.ty=y;if(NET.on&&NET.conns[q.id])send(NET.conns[q.id],{t:'rs',x,y})}}
 bullets.length=0;MS.eht=0;MS.ehr=ESC_HUNT_RE-ESC_HUNT_FIRST}   // la prima squadra di ricerca nasce dopo ESC_HUNT_FIRST s
// squadre di ricerca (u.esh): nascono lontano dai giocatori e battono a turno una zona attorno a uno di loro (non sanno dove sono di preciso)
function escHunt(){const pl=plist();if(!pl.length)return;const n=units.filter(u=>u.esh&&!u.dead).length;if(n>=ESC_HUNT_N*ESC_HUNT_MAX)return;
 const q=pl[Math.random()*pl.length|0],g=GID++;let c=0;
 for(let i=0;i<ESC_HUNT_N;i++){const k=Math.random()<.75?UK_MECH:UK_SNIP,s=waveSpot(k,q.x,q.y,ESC_HUNT_D[0],ESC_HUNT_D[1],null,0);if(!s)continue;
  const u=waveUnit(mkUnit(k,s.x,s.y,g),q.x,q.y,150);u.esh=1;c++}
 if(c){escAim();announce('Una squadra di ricerca vi sta cercando')}}
function escAim(){const pl=plist();if(!pl.length)return;const G2={};   // una zona per squadra (stesso gruppo g)
 for(const u of units){if(!u.esh||u.dead)continue;let z=G2[u.g];
  if(!z){const q=pl[Math.random()*pl.length|0],a=Math.random()*TAU,d=Math.sqrt(Math.random())*ESC_HUNT_R;z=G2[u.g]=[q.x+Math.cos(a)*d,q.y+Math.sin(a)*d]}
  u.awx=z[0];u.awy=z[1];u.awr=150}}
// ogni dispositivo: dal risveglio solo la lama (nelle armerie ci si equipaggia di nuovo come si vuole)
function escDisarm(){for(let i=0;i<loadout.length;i++)loadout[i]=null;applyLoadout(P);abFit(P);P.w=P.eq[0];P.noJet=1;if(P.air&&!(P.vid>=0)){P.air=false;P.z=0}if(NET.on)sendLdt();say('Ti hanno tolto tutto, anche il jetpack: hai solo la lama')}   // noJet: niente modalità Air finché non si apre il menu di un'armeria (armOpen)
misDef(13,{
 name:'Evasione',
 story:"Era una trappola: appena la dropship riparte, il nemico ci circonda e ci cattura. Durante il tragitto verso la prigione, cogliendo una distrazione dei nemici, riusciamo a fuggire ma siamo senza armi e senza equipaggiamento: abbiamo solo la lama presa ad un nemico. Le squadre di ricerca ci stanno già cercando, dobbiamo raggiungere un'armeria per riarmarci, poi distruggiamo la prigione dove tengono i nostri compagni e andiamo al punto di estrazione secondario.",
 camp:{b:'{Cmd} sapeva del nostro arrivo: è una trappola... se ci catturano, aspetta una buona occasione e fuggi, poi raggiungi un’armeria, riarmati e distruggi la prigione dove tengono i nostri compagni, infine raggiungi il punto di estrazione secondaria.',
  bv:[['noAlly','Senza alleati in zona nessuno verrà a tirarci fuori se ci catturano. Se succede: scappa, raggiungi un armeria, equipaggiati e distruggi la prigione dove tengono i compagni catturati, infine raggiungi il punto di estrazione secondario. In quest’ordine eh.'],
   ['cmdLive','{Cmd} è ancora vivo e ci ha teso una trappola. Se ci catturano, l’unica via d’uscita è fuggire e raggiungere un’armeria per equipaggiarsi, poi distruggi la prigione e libera i compagni, infine raggiungi il punto di estrazione secondario. In quest’ordine eh.']],
  w:'Siamo sfuggiti alla cattura. La prigione è un cumulo di macerie e abbiamo anche liberato i nostri compagni. Diremo che era il piano fin dal principio per trovare e liberare i prigionieri. Bell idea.',l:'Non siamo riusciti a fuggire: ci hanno catturato e rinchiusi in prigione insieme ai nostri compagni. Presto saremo interrogati fino alla morte.',sw:['pilots'],sl:['pilotsLost']},
 unlock:['gspd'],
 dir:{dev:({lf})=>lf?3:2},
 noCtl(){return (MS.eph|0)<3},
 static(K){const c=K.fr.filter(o=>!o.dead&&o.t=='b'&&!o.sp&&!o.vipB&&!o.tg&&!o.rb&&!o.sb&&!o.arm&&!o.is&&o.w>=110&&o.h>=110&&dSt(o)>ESC_PRI_D&&!inWater(o.x,o.y,0));
  if(!c.length)return false;const o=K.shuf(c)[0];o.tg='pri';o.sb='pri';MD.pri=o;return true},   // prigione: un edificio vero (tg: le armerie e gli altri edifici speciali non lo prendono)
 spawn(){const m=MS;m.eph=0;m.ept=0;m.ebt=-1;m.edz=0;m.eht=0;m.ehr=0},
 clientInit(){const m=MS;m.eph=0;m.ept=0;m.ebt=-1;m.edz=0},
 tick(dt,pl){const m=MS;m.ept+=dt;
  if(m.eph==0){if(!DS.on&&G.t>.8){m.eph=1;m.ept=0;escSurround()}return}   // la dropship è uscita dallo schermo
  if(m.eph==1){if(m.ept>=ESC_SURR_T){m.eph=2;m.ept=0}return}
  if(m.eph==2){if(m.ept>=ESC_FADE+ESC_BLACK*.5){escWake();m.eph=3;m.ept=0}return}   // a metà del nero
  m.eht+=dt;if(m.eht>=ESC_HUNT_T){m.eht=0;escAim()}
  m.ehr+=dt;if(m.ehr>=ESC_HUNT_RE){m.ehr=0;escHunt()}
  const o=MD.pri;if(o&&o.dead){objDone('Prigione distrutta! I prigionieri sono liberi',o.x,o.y);return}
  if(m.eph==3){for(const q of pl)for(const a of ARM.list){if(a.dead)continue;const l=toLocal(a,q.x,q.y);if(bsd(a,l[0],l[1])<ARM_R){
    m.eph=4;m.ept=0;announce('Armeria raggiunta: equipaggiati ('+(MOBILE?'tocca ARM':kbLabel(KEYBIND.reload))+') e distruggi la prigione');misPatrol(a.x,a.y);return}}}},
 // tutti: tempo della fase sul client, risveglio (schermo nero che si dirada) ed equipaggiamento tolto
 anim(dt){const m=MS;if(!authority())m.ept=(m.ept||0)+dt;
  if((m.eph|0)>=3){if(m.ebt<0)m.ebt=0;else m.ebt+=dt;if(!m.edz){m.edz=1;escDisarm()}}},
 info(){const m=MS,e=m.eph|0;
  if(e==0)return{t:'Atterraggio in corso…',f:-1};
  if(e<3)return{t:'Imboscata! Siete circondati',f:-1,c:'#ff4a4a'};
  if(e==3)return{t:'Raggiungi un’armeria ed equipaggiati: hai solo la lama, non farti vedere',f:-1,c:'#3fd05a'};
  const o=MD.pri;return{t:'Distruggi la prigione (zona '+regione(o.x,o.y)+')',f:o?clamp(1-o.hp/(o.m||o.hp||1),0,1):-1,c:'#ffb02e'}},
 marks(o){const e=MS.eph|0;if(e<3)return;
  if(e==3){let b=null,bd=1e18;for(const a of ARM.list){if(a.dead)continue;const d=(a.x-P.x)**2+(a.y-P.y)**2;if(d<bd){bd=d;b=a}}if(b)o.push({x:b.x,y:b.y,c:'#3fd05a'});return}   // armeria più vicina a te
  const p=MD.pri;if(p&&!p.dead)o.push({x:p.x,y:p.y,c:'#ffb02e'})},
 pack(){const m=MS;return[m.eph|0,Math.round((m.ept||0)*10)/10]},
 unpack(a,i){const m=MS,e=a[i]|0;if(e!==m.eph){m.eph=e;m.ept=+a[i+1]||0}},
 // prigione ben visibile: anello che pulsa e scritta (dalla fuga in poi)
 drawUnder(pu){const o=MD.pri;if(!o||o.dead||(MS.eph|0)<3)return;const p=.5+.5*Math.sin(performance.now()/260),R=o.r+30+16*p;ctx.save();
  ctx.strokeStyle='rgba(255,176,46,'+(.45+.45*p)+')';ctx.lineWidth=6;ctx.setLineDash([22,14]);ctx.beginPath();ctx.arc(o.x,o.y,R,0,TAU);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='rgba(255,200,120,.95)';ctx.font='bold 16px '+UI.F;ctx.textAlign='center';ctx.fillText('PRIGIONE',o.x,o.y-R-10);ctx.restore()},
 // schermo nero della cattura: verso il nero (fase 2), nero pieno, poi si dirada al risveglio
 drawScreen(){const m=MS,e=m.eph|0;let a=0;
  if(e==2)a=Math.min(1,(m.ept||0)/ESC_FADE);
  else if(e>=3&&m.ebt>=0&&m.ebt<ESC_BLACK*.5+ESC_UNFADE)a=m.ebt<ESC_BLACK*.5?1:1-(m.ebt-ESC_BLACK*.5)/ESC_UNFADE;
  else if(e>=3&&m.ebt<0)a=1;
  if(a<=0)return;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=clamp(a,0,1);ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);ctx.restore()}
});


// ####################################################################################################
// ##### MISSIONE 14 · LE TALPE
// ##### Le talpe: zona alleata, niente nemici (noEnemy), solo civili e qualche AI alleata. Fra gli omini comuni si nascondono TLP_N talpe:
// ##### trovale osservando come camminano e uccidile. Più di TLP_MAXINN civili innocenti uccisi = missione fallita.
// ##### Poi compare il loro capo (un VIP con TLP_BOSS_ESC infiltrati di scorta) da qualche parte, indicato solo a grandi linee: eliminato lui, l'estrazione.
// ####################################################################################################
// Le talpe (MD.tl: indici dei civili) nascono dal seed in civInit (campo civ), uguali su tutti i dispositivi. Si riconoscono da ciò che fanno:
//  - consegna (CQ_DROP): camminano avanti e indietro sul loro percorso e si fermano ogni volta nello stesso punto, girate di lato (CIV.md);
//  - spiano (CQ_SPY): guardano il giocatore o il mech alleato più vicino (solo disegno); qualcuna è anche nervosa (CQ_NERV);
//  - nel panico non scappano: si allontanano calme o vanno a vedere (PZ_CALM, PZ_WATCH in AGsim.js);
//  - interrogatorio: tenendo la mira su un omino vicino per TLP_IQ_T s, un innocente alza le mani, una talpa scappa di corsa o estrae l'arma (deciso dall'host);
//  - soffiate: un cerchio fermo dove la talpa era in quel momento e un indizio sul suo aspetto (colore dei vestiti, accessorio, capelli).
// Innocente = civile ucciso da un giocatore, cioè esattamente quelli che già tolgono una kill (anche le auto civili). Una talpa uccisa non toglie kill.
// Soffiate: ogni TLP_INTEL_T s un cerchio giallo, fermo, indica dove una talpa ancora viva si trovava in quel momento.
// talpa eliminata: uccisa da civile (1) o dall'atomica (3), o diventata un'unità armata (2) che poi è morta · al riparo (4) e armata viva non contano (solo host: units)
const tlpDead=()=>MD.tl?MD.tl.filter(i=>{const d=CIV.d[i];return d===1||d===3||(d===2&&!units.some(u=>u.tlp===i&&!u.dead&&u.hp>0))}).length:0;
// indizi sull'aspetto (civLook e i colori in AGart.js): k 1 colore dei vestiti (COLS) · 2 stile (PED_LOOKS) · 3 capelli (PED_HAIR) · 4 colore della testa (omino classico, COLS)
const TLP_CN=['arancione','blu','verde','rosso','viola','grigio','bianco','nero','marrone','rosa'];
const TLP_HN=['neri','castano scuro','castani','castano chiaro','biondo scuro','biondi','biondo platino','rossi','grigi','rosa neon','azzurro neon','verde neon'];
const TLP_SN=['abiti semplici, niente accessori','i capelli lunghi','un vestito con la gonna','un cappotto lungo','una felpa col cappuccio','un cappello a tesa larga','uno zaino','una borsa a mano','una giacca scura con strisce luminose','un ombrello',
 'le maniche corte','giacca e cravatta','un cappellino da baseball','la coda di cavallo','un berretto di lana','le cuffie','i capelli ricci','una sciarpa','il telefono all\u2019orecchio','un bastone da passeggio','un bicchiere di caffè in mano','un gilet con le tasche'];
const TLP_KN=['antracite','grigio scuro','grigio','grigio chiaro','beige','bianco panna','bordeaux','rosso mattone','arancio bruciato','ocra','giallo senape','verde oliva','verde petrolio','azzurro petrolio','blu','blu notte','viola','prugna','rosa','marrone','color cammello','marrone scuro'];   // nomi dei colori di PED_CLOTH (AGart.js)
const tlpClueTxt=(k,v)=>k==5?'veste di '+TLP_KN[v]:k==1?'veste di '+TLP_CN[v]:k==2?'ha '+TLP_SN[v]:k==3?'ha i capelli '+TLP_HN[v]:k==4?'ha la testa (capelli o cappello) '+TLP_CN[v]:'';
// indizi possibili per la talpa i, nell'ordine in cui escono: colore dei vestiti (se si vede), stile, capelli
function tlpClues(i){const lk=civLook(i),L=PED_LOOKS[lk],S=L.s,out=[];
 if(S!==3&&S!==8&&S!==9&&S!==11)out.push(L.bc?[5,PED_CLOTH.indexOf(L.bc)]:[1,CIV.c[i]]);   // colore dei vestiti: quello dell'aspetto (PED_CLOTH) se ne ha uno, altrimenti quello della squadra
 out.push([2,S]);
 if(S!==4&&S!==5&&S!==9&&S!==12&&S!==14)out.push([3,PED_HAIR.indexOf(L.hc)]);   // capelli, se si vedono (non sotto cappuccio, cappelli e ombrello)
 return out}
// talpa scoperta che estrae l'arma (solo host): sparisce come civile e diventa un omino armato nemico che resta nella sua zona (bdf) · u.tlp: per contarla quando muore
function tlpArmMole(i,q){const x=CIV.X[i],y=CIV.Y[i];CIV.d[i]=2;CIV.gd=1;const u=mkUnit(UK_HUM,x,y,-1);
 u.tlp=i;u.ms=1;u.st=2;u.bdf=-1;u.hx=x;u.hy=y;u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T;u.h=Math.atan2(q.y-y,q.x-x);u.bp=.4;fxSpawn(x,y,'#ffd23f',6,true)}
// interrogatorio (host): il giocatore pid ha tenuto la mira sul civile i · innocente: mani alzate · talpa: scappa di corsa oppure estrae l'arma
function tlpIq(i,pid){const q=pid===NET.id?P:others[pid];if(!q||q.hp<=0||!MD.tl||i<0||i>=CIV.n||CIV.k[i]||CIV.d[i]||CIV.ph[i]>CIV.t)return;
 if(Math.hypot(CIV.X[i]-q.x,CIV.Y[i]-q.y)>TLP_IQ_R*US*1.6)return;   // troppo lontano (richiesta vecchia o falsa)
 if(MD.tl.includes(i)){if(Math.random()<.5){tlpArmMole(i,q);civPzOne(i,q.x,q.y,0,[i]);announce('Una talpa è stata scoperta: estrae un\u2019arma!')}
  else civPzOne(i,q.x,q.y,PZ_BOLT)}   // scappa di corsa e si nasconde: tornerà più tardi
 else civPzOne(i,q.x,q.y,PZ_FREEZE)}   // innocente: mani alzate, poi se ne va
// candidate: omini comuni (colori a caso: non militari né operai) lontani dalla partenza e lontani fra loro (se non bastano, la distanza si dimezza e poi si azzera)
function tlpPick(){const R=rng((M.seed^0x7A1F)>>>0),NC=COLS.length,c=[];
 for(let i=0;i<CIV.n;i++){if(CIV.k[i]||CIV.c[i]>=NC)continue;const r=CIV.rd[CIV.r[i]],p=r.p[r.p.length>>1];if(dSt({x:p[0],y:p[1]})<TLP_SAFE)continue;c.push({r:R(),i,x:p[0],y:p[1]})}
 c.sort((a,b)=>a.r-b.r);const out=[];
 for(const sep of[TLP_SEP,TLP_SEP/2,0]){for(const e of c){if(out.length>=TLP_N)break;if(!out.includes(e)&&out.every(o=>Math.hypot(o.x-e.x,o.y-e.y)>=sep))out.push(e)}if(out.length>=TLP_N)break}
 return{R,out}}
// AI alleate (sec: colore dell'AI alleata, non attaccano i giocatori): circa TLP_ALLY della popolazione nemica normale, sparse su terreno calpestabile
function tlpAllies(){const ok=(x,y,r)=>x>60&&y>60&&x<WW-60&&y<WH-60&&dSt({x,y})>600&&!inWater(x,y,r)&&!(M.VD&&xVoid(x,y,r))&&!nav[ncell(x,y)]&&clearAt(x,y,r),rxy=()=>landXY(Math.random,300,150,150);
 const mk=(k,x,y,g)=>{const u=mkUnit(k,x,y,g);u.sec=1;u.ms=1;return u};
 for(let n=0,tr=0;n<Math.round(N_SQUAD*TLP_ALLY)&&tr<4000;tr++){const[x,y]=rxy();if(!ok(x,y,40))continue;const g=GID++,sz=1+(Math.random()*3|0);let c=0;   // pattuglie di mech
  for(let k=0;k<sz;k++){const a=Math.random()*TAU,d=k?rnd(45,80):0,ex=x+Math.cos(a)*d,ey=y+Math.sin(a)*d;if(ok(ex,ey,20)){mk(UK_MECH,ex,ey,g);c++}}if(c)n++}
 const sp=(k,cnt)=>{for(let c=0,tr=0;c<cnt&&tr<3000;tr++){const[x,y]=rxy();if(ok(x,y,k==UK_TANK?40:30)&&!units.some(t=>t.k==k&&Math.hypot(x-t.x,y-t.y)<400)){mk(k,x,y,-1);c++}}};
 sp(UK_SNIP,Math.round(N_SNIP*TLP_ALLY));sp(UK_APC,Math.round(N_APC*TLP_ALLY));sp(UK_TANK,Math.round(N_TANK*TLP_ALLY))}
// soffiata: cerchio attorno a una talpa viva (lei è dentro, non al centro; il cerchio la segue finché dura)
function tlpIntel(){const v=MD.tl.filter(i=>!CIV.d[i]);if(!v.length)return;const m=MS,a=Math.random()*TAU,d=TLP_INTEL_R*US*(TLP_INTEL_OFF[0]+(TLP_INTEL_OFF[1]-TLP_INTEL_OFF[0])*Math.sqrt(Math.random()));   // mai al centro: la talpa è da qualche parte nel cerchio
 const i=v[Math.random()*v.length|0],s=MD.tl.indexOf(i);m.ii=i;m.it=TLP_INTEL_D;m.ix=CIV.X[i]+Math.cos(a)*d;m.iy=CIV.Y[i]+Math.sin(a)*d;   // cerchio fermo: la talpa era lì, poi cammina via
 const C=tlpClues(i);m.cn=m.cn||[];const n=m.cn[s]|0,c=C[n%C.length];m.cn[s]=n+1;m.cty=c[0];m.cv=c[1];   // ogni soffiata sulla stessa talpa dà l'indizio dopo
 announce('Soffiata: una talpa è stata vista nella zona '+regione(m.ix,m.iy)+' (cerchio giallo) · '+tlpClueTxt(m.cty,m.cv))}
// ===== il capo delle talpe: quando tutte le talpe sono morte compare un VIP (il loro capo) con TLP_BOSS_ESC infiltrati di scorta =====
// Finché nessuno li minaccia camminano come civili su un percorso pedonale vicino agli edifici; minacciati (colpiti, o colpi dei giocatori vicini)
// la scorta estrae le armi e lo difende (bdf: resta entro BAR_DEF_LEASH dal capo), il capo scappa, ma solo finché un giocatore è entro TLP_BOSS_FLEE px:
// seminati tutti si ferma e si nasconde. Prima dell'allarme c'è solo la zona generica (quella in cui si trova adesso) · dopo, se nessuno gli è vicino, ogni TLP_BOSS_TIP s
// un cerchio giallo indica più o meno dov'è (stesso cerchio delle soffiate: m.it, m.ix, m.iy, già in rete).
const TLP_BOSS_ESC=4,TLP_BOSS_HP=150,TLP_BOSS_ESC_HP=60,TLP_BOSS_FAR=1500,TLP_BOSS_NEAR=170,TLP_BOSS_RUN=1.15,TLP_BOSS_FLEE=900,TLP_BOSS_TIP=30,TLP_BOSS_LOST=400;   // scorta · vita del capo e di ogni guardia · distanza minima dai giocatori · colpi dei giocatori che fanno scattare l'allarme (px) · velocità di fuga (× VIP_V) · scappa solo dai giocatori entro questa distanza (px) · avvistamento del capo in fuga: ogni quanti secondi (0 = mai) · solo se il giocatore più vicino è oltre questa distanza (px)
const tlpWhere=(x,y)=>{const r=regione(x,y);return r=='centro'?'al centro della mappa':'a '+r};
// percorso pedonale (civile) lontano da partenza e giocatori, di preferenza accanto a un edificio · null = nessuno
function tlpBossRoute(){const pl=plist(),C=[];
 for(let j=0;j<CIV.rd.length;j++){const r=CIV.rd[j];if(!r.ped||r.hw||r.pc!==0||r.L<240)continue;const q=r.p[r.p.length>>1];
  if(dSt({x:q[0],y:q[1]})<TLP_SAFE||pl.some(p=>Math.hypot(p.x-q[0],p.y-q[1])<TLP_BOSS_FAR)||inWater(q[0],q[1],20))continue;
  let nb=0;for(const o of qobs(q[0],q[1],220,[]))if(!o.dead&&o.t=='b'&&o.ty=='house'){nb=1;break}
  C.push({j,s:Math.random()+(nb?1:0)})}
 if(!C.length)return -1;C.sort((a,b)=>b.s-a.s);return C[0].j}
function tlpBossSpawn(){const m=MS,j=tlpBossRoute();if(j<0)return false;const r=CIV.rd[j];
 let ps=Math.random()*2*r.L,po=r.off?0:(Math.random()<.5?1:-1)*(r.w/2+7),q=civPathAt(r,ps,po);
 for(let t=0;t<40&&!clearAt(q[0],q[1],12);t++){ps=Math.random()*2*r.L;q=civPathAt(r,ps,po)}
 const b={id:-2,boss:1,noTg:1,z:0,x:q[0],y:q[1],tx:q[0],ty:q[1],vx:0,vy:0,h:q[2],hp:TLP_BOSS_HP,mhp:TLP_BOSS_HP,rr:12*US,ar:0,
  rj:j,ps,po,pv:rnd(26,34),fx:0,fy:0,ft:0,dmgOk:o=>!(o!=null&&o>=1000)};   // dmgOk: solo i giocatori (e le loro armi) possono ferirlo: niente colpi vaganti della scorta
 m.al=b;m.bs=1;m.ba=0;m.brx=b.x;m.bry=b.y;m.esc=[];
 const off=[[-24,-1],[-24,1],[24,-1],[24,1]];
 for(let i=0;i<TLP_BOSS_ESC;i++){const o=off[i%off.length],eps=(((ps+o[0]+(i>=4?(i-3)*18:0))%(2*r.L))+2*r.L)%(2*r.L),epo=po+o[1]*10,e=civPathAt(r,eps,epo);
  const u=mkUnit(UK_HUM,e[0],e[1],-1);u.h=e[2];u.rj=j;u.ps=eps;u.po=epo;u.pv=b.pv;u.rb=0;u.ms=1;u.esc=1;u.hp=u.mhp=TLP_BOSS_ESC_HP;m.esc.push(u)}
 announce('Tutte le talpe eliminate! Ma il loro capo è ancora libero, con una scorta armata travestita da civili: si trova da qualche parte '+tlpWhere(b.x,b.y)+'. Trovalo ed eliminalo.');
 return true}
// allarme: la scorta estrae le armi e difende il capo, il capo scappa
function tlpBossAlarm(){const m=MS,b=m.al;if(m.ba)return;m.ba=1;m.ti=TLP_BOSS_TIP;
 const pl=plist(),T=pl.length?pl.reduce((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)<Math.hypot(c.x-b.x,c.y-b.y)?a:c):null;
 for(const u of m.esc){if(u.dead)continue;u.bdf=-1;u.hx=b.x;u.hy=b.y;u.st=2;u.fk=0;u.path=null;u.pt=0;u.bp=.4;u.lkt=LOST_T;if(T){u.lkx=T.x;u.lky=T.y}else{u.lkx=b.x;u.lky=b.y}}
 announce('Il capo delle talpe è stato scoperto: la sua scorta apre il fuoco!')}
// host, ogni fotogramma della fase del capo
function tlpBossTick(dt){const m=MS,b=m.al;if(!b||b.hp<=0)return;
 // minaccia: capo o scorta feriti (o scorta uccisa), colpi dei giocatori vicini
 if(!m.ba){let th=b.hp<b.mhp;
  for(const u of m.esc)if(u.dead||u.hp<u.mhp){th=true;break}
  if(!th)for(const q of bullets){if(q.dead||q.o==null||q.o<0||q.o>=1000)continue;
   if(Math.hypot(q.x-b.x,q.y-b.y)<TLP_BOSS_NEAR||m.esc.some(u=>!u.dead&&Math.hypot(q.x-u.x,q.y-u.y)<TLP_BOSS_NEAR*.7)){th=true;break}}
  if(th)tlpBossAlarm()}
 if(!m.ba){   // tutto tranquillo: il capo cammina come un civile, la scorta (sullo stesso percorso, stessa velocità) lo accompagna e resta travestita
  const r=CIV.rd[b.rj];b.ps+=b.pv*TEST_SPD*dt;const q=civPathAt(r,b.ps,b.po);b.vx=(q[0]-b.x)/Math.max(dt,1e-3);b.vy=(q[1]-b.y)/Math.max(dt,1e-3);b.x=q[0];b.y=q[1];b.h=q[2];
  for(const u of m.esc)if(!u.dead&&u.st==2){u.st=0;u.path=null;u.fk=0;u.sa=0;u.sw=0;u.rb=0;u.aimT=0;u.T=null;u.vis=false}   // niente armi finché nessuno li minaccia
  return}
 // allarme: la scorta resta attorno al capo · il capo scappa dal giocatore più vicino
 for(const u of m.esc)if(!u.dead){u.hx=b.x;u.hy=b.y}
 if(m.it>0)m.it-=dt;
 const pl=plist();if(!pl.length){b.vx=b.vy=0;return}
 const T=pl.reduce((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)<Math.hypot(c.x-b.x,c.y-b.y)?a:c);
 const dT=Math.hypot(T.x-b.x,T.y-b.y);
 if(TLP_BOSS_TIP>0&&dT>TLP_BOSS_LOST&&!(m.it>0)){m.ti-=dt;if(m.ti<=0)tlpBossTip()}   // nessuno gli è addosso: ogni tanto un avvistamento
 if(dT>TLP_BOSS_FLEE){b.vx=b.vy=0;b.ft=0;return}   // li ha seminati: si ferma e si nasconde
 b.ft-=dt;if(b.ft<=0||Math.hypot(b.fx-b.x,b.fy-b.y)<40){b.ft=2.5;const a0=Math.atan2(b.y-T.y,b.x-T.x);b.fx=b.x;b.fy=b.y;
  for(let t=0;t<24;t++){const a=a0+rnd(-.9,.9)*(1+t/12),d=rnd(260,420),x=clamp(b.x+Math.cos(a)*d,80,WW-80),y=clamp(b.y+Math.sin(a)*d,80,WH-80);
   if(!inWater(x,y,16)&&clearAt(x,y,14)&&!(M.VD&&xVoid(x,y,14))){b.fx=x;b.fy=y;break}}}
 const x0=b.x,y0=b.y;if(Math.hypot(b.fx-b.x,b.fy-b.y)>6){stepTo(b,b.fx,b.fy,VIP_V*TLP_BOSS_RUN,dt);push(b,10*US);b.h=Math.atan2(b.y-y0,b.x-x0)}else b.vx=b.vy=0}
// avvistamento del capo in fuga (host): cerchio fermo attorno al punto in cui si trova, spostato a caso come nelle soffiate
function tlpBossTip(){const m=MS,b=m.al,a=Math.random()*TAU,d=TLP_INTEL_R*US*(TLP_INTEL_OFF[0]+(TLP_INTEL_OFF[1]-TLP_INTEL_OFF[0])*Math.sqrt(Math.random()));
 m.ti=TLP_BOSS_TIP;m.it=TLP_INTEL_D;m.ix=clamp(b.x+Math.cos(a)*d,0,WW);m.iy=clamp(b.y+Math.sin(a)*d,0,WH);
 announce('Il capo delle talpe in fuga è stato avvistato '+tlpWhere(b.x,b.y)+' (cerchio giallo)')}
// disegno del capo: dirigente in abito scuro (senza anello, senza barra e senza scritta: va trovato), con le regole di visibilità dei nemici
function tlpBossDraw(){const b=MS.al;if(!b||!MS.bs||!(b.hp>0))return;
 if(typeof foeVisible==='function'&&!foeVisible(b,false,performance.now()))return;
 ctx.save();ctx.translate(b.x,b.y);if(US!==1)ctx.scale(US,US);if(typeof grassA==='function')ctx.globalAlpha=grassA(b);ctx.rotate(b.h||0);
 ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(-1,2,7,4.5,0,0,TAU);ctx.fill();
 ctx.fillStyle='#2b2f3a';ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(-2,0,4.5,7.5,0,0,TAU);ctx.fill();ctx.stroke();   // giacca
 ctx.fillStyle='#e8eef5';ctx.beginPath();ctx.moveTo(-1,-2.5);ctx.lineTo(2.2,0);ctx.lineTo(-1,2.5);ctx.closePath();ctx.fill();   // camicia
 ctx.strokeStyle='#c0201a';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-.5,0);ctx.lineTo(2,0);ctx.stroke();                     // cravatta
 ctx.fillStyle='#3a3f4c';ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,-6.5,3.2,1.8,-.2,0,TAU);ctx.fill();ctx.stroke();
 ctx.fillStyle='#f1c27d';circle(2.6,-6.5,1.2);
 ctx.fillStyle='#3a3f4c';ctx.beginPath();ctx.ellipse(0,6.5,3.2,1.8,.2,0,TAU);ctx.fill();ctx.stroke();
 ctx.fillStyle='#f1c27d';circle(2.6,6.5,1.2);
 ctx.fillStyle='#4a2f1a';ctx.strokeStyle='#1a1008';ctx.lineWidth=.8;ctx.beginPath();ctx.rect(0,5.8,7,3.5);ctx.fill();ctx.stroke();   // valigetta
 ctx.fillStyle='#f1c27d';circle(0,0,3.6);
 ctx.fillStyle='#b8bcc4';ctx.beginPath();ctx.arc(-.8,0,3.8,Math.PI*.35,Math.PI*1.65);ctx.fill();   // capelli grigi
 ctx.fillStyle='#111';ctx.fillRect(2,-2.4,1.3,1.8);ctx.fillRect(2,.6,1.3,1.8);                     // occhiali scuri
 ctx.restore()}
misDef(14,{
 name:'Le talpe',
 story:"Qualcuno ha tradito, ma non sappiamo chi sia. Sappiamo solo che sono più di uno e che si nascondono fra i civili, qui, nella nostra zona. Esplora la città e osserva come si muove la gente: chi si ferma sempre nello stesso punto, chi osserva le nostre truppe, chi resta calmo quando tutti scappano. Le soffiate ti diranno dove guardare e com'è vestito. Se hai un sospetto, tieni la mira su di lui per qualche secondo: un innocente alza le mani, una talpa si tradisce. Questa volta serve un detective, non un martello. Mando voi solo perchè non ho nessun altro. Trova le talpe ed eliminale, ma attento: non uccidere civili innocenti in una zona alleata.",
 camp:{b:'Qualcuno passa informazioni a {cmd}: sono più d’uno e si nascondono fra i civili della nostra zona. Osserva come si muove la gente, riconosci le talpe ed eliminale. Siamo in zona alleata: non più di '+TLP_MAXINN+' vittime innocenti.',
  bv:[['noSup','Ora capiamo come {cmd} sapeva dei nostri rifornimenti: qualcuno fra i civili ci tradisce. Osserva come si muove la gente, riconosci le talpe ed eliminale, senza fare strage di innocenti.'],
   ['baseLost','Abbiamo perso la base perché qualcuno ha passato informazioni sulle nostre difese al nemico. Osserva come si muove la gente, riconosci le talpe ed eliminale, senza fare strage di innocenti.']],
  w:'Le talpe sono state eliminate: da oggi {cmd} combatte alla cieca. La popolazione si fida ancora di noi. Incredibile, vero?',l:'Le talpe sono ancora fra noi e la popolazione non si fida più: troppi innocenti sono morti. Dico sempre io... o tutti o nessuno... mah.',sw:['ally'],sl:['noAlly']},
 unlock:['ubercore'],   // campagna: Ubercore (Rigenerazione + Energia)
 dir:{dev:2},
 th:[0,1,2,3,4,5,8,9,10,11,12,13],                    // servono omini: niente Tritone (nessun pedone) né fondale marino (i civili sono pesci)
 noEnemy:1,noPatrol:1,
 allies:()=>MS.bs&&MS.al&&MS.al.hp>0?[MS.al]:[],   // il capo delle talpe: lo colpiscono i colpi dei giocatori (non è un alleato: danno pieno)
 // servono abbastanza omini comuni e TLP_N talpe possibili; poi la zona diventa alleata: via le caserme (colore e vita di prima)
 static(K){civInit();let n=0;for(let i=0;i<CIV.n;i++)if(!CIV.k[i]&&CIV.c[i]<COLS.length)n++;if(n<TLP_MINCIV||tlpPick().out.length<TLP_N)return false;
  for(const o of BAR){o.bar=0;o.hp=o.m=Math.round(o.hp/BAR_HP);if(o.pal0!=null)o.pal=o.pal0}BAR.length=0;return true},
 // tutti, a fine civInit: le talpe e i loro 2-3 comportamenti strani
 civ(){const{R,out}=tlpPick();CIV.mq=new Uint8Array(CIV.n);CIV.mp=new Float32Array(CIV.n);CIV.ps=new Uint8Array(CIV.n);CIV.md=new Float32Array(CIV.n);MD.tl=[];
  for(const e of out){const L=CIV.rd[CIV.r[e.i]].L;CIV.mq[e.i]=CQ_DROP|CQ_SPY|(R()<.5?CQ_NERV:0);CIV.mp[e.i]=R();CIV.md[e.i]=L*(.25+.5*R());MD.tl.push(e.i)}},   // consegna in un punto fisso del percorso, spia, metà sono nervose
 spawn(){const m=MS;m.tin=0;m.ti=TLP_INTEL_1;m.it=0;m.ix=0;m.iy=0;m.ii=-1;m.bs=0;m.ba=0;m.esc=[];m.kd=0;m.cn=[];m.cty=0;m.cv=0;m.iqI=-1;m.iqT=0;m.iqC=0;m.iqA=0;tlpAllies()},
 clientInit(){const m=MS;m.tin=0;m.it=0;m.ix=0;m.iy=0;m.bs=0;m.ba=0;m.brx=0;m.bry=0;m.cty=0;m.cv=0;m.iqI=-1;m.iqT=0;m.iqC=0;m.iqA=0},
 // host: civile ucciso · talpa: niente kill tolte · innocente: conta solo se ucciso da un giocatore (come la kill tolta)
 civKill(i,o){if(MD.tl&&MD.tl.includes(i))return true;   // talpa: niente kill tolte (l'annuncio lo fa tick, che conta anche le talpe armate)
  if(o!=null&&o>=0&&o<1000&&(o===NET.id||others[o]))MS.tin=(MS.tin|0)+1;return false},
 tick(dt){const m=MS;
  if((m.tin|0)>TLP_MAXINN){finish(1,'Troppi civili innocenti uccisi: la zona alleata ci si è rivoltata contro');return}
  {const k=tlpDead();if(k>(m.kd|0)){m.kd=k;if(k<TLP_N)announce('Talpa eliminata! ('+k+'/'+TLP_N+')')}}
  if(m.bs){const b=m.al;   // fase del capo delle talpe
   if(!b||b.hp<=0){if(b)makeBlood(b.x,b.y,CIV_SP,false,1,b.h);objDone('Il capo delle talpe è stato eliminato!',b?b.x:null,b?b.y:null);return}
   tlpBossTick(dt);return}
  if(tlpDead()>=TLP_N){if(!tlpBossSpawn())objDone('Tutte le talpe eliminate!');m.it=0;return}   // nessun percorso adatto per il capo: si va subito all'estrazione
  if(m.it>0){m.it-=dt;if(m.ii>=0&&CIV.d[m.ii]&&CIV.d[m.ii]!==4)m.it=0}   // cerchio fermo · talpa eliminata (o armata): soffiata finita
  if(TLP_INTEL_T>0){m.ti-=dt;if(m.ti<=0){m.ti=TLP_INTEL_T;tlpIntel()}}},
 info(){const k=authority()?tlpDead():MS.tk|0,n=MS.tin|0;   // client: il numero dell'host
  if(MS.bs)return{t:'Elimina il capo delle talpe: si trova da qualche parte '+(MS.al?tlpWhere(MS.al.x,MS.al.y):tlpWhere(MS.brx,MS.bry))+(MS.ba?' · è in fuga, la scorta è armata!':' · cammina fra i civili, con la sua scorta')+' · innocenti uccisi '+n+'/'+TLP_MAXINN,f:-1,c:'#ffd23f',h:clamp(1-n/(TLP_MAXINN+1),0,1)};
  return{t:'Trova e uccidi le talpe: '+k+'/'+TLP_N+' · innocenti uccisi '+n+'/'+TLP_MAXINN+(MS.it>0?' · soffiata: zona '+regione(MS.ix,MS.iy)+', '+tlpClueTxt(MS.cty,MS.cv):''),f:k/TLP_N,c:'#ffd23f',h:clamp(1-n/(TLP_MAXINN+1),0,1)}},
 marks(o){if(MS.it>0)o.push({x:MS.ix,y:MS.iy,c:'#ffd23f'})},
 pack(){const m=MS,b=m.bs?m.al:null;return[m.tin|0,Math.round(m.ix||0),Math.round(m.iy||0),Math.round((m.it||0)*10)/10,
  m.bs|0,m.ba|0,Math.round(m.brx||0),Math.round(m.bry||0),b?Math.round(b.x):0,b?Math.round(b.y):0,b?Math.round((b.h||0)*100)/100:0,b?Math.max(0,Math.ceil(b.hp)):0,tlpDead(),m.cty|0,m.cv|0]},   // poi l'indizio della soffiata in corso   // ultimo: talpe eliminate secondo l'host   // capo: fase, allarme, zona dell'annuncio, posizione, direzione, vita
 unpack(a,i){const m=MS;m.tin=a[i]|0;m.tk=a[i+12]|0;m.cty=a[i+13]|0;m.cv=a[i+14]|0;m.ix=+a[i+1]||0;m.iy=+a[i+2]||0;m.it=+a[i+3]||0;
  m.bs=a[i+4]|0;m.ba=a[i+5]|0;m.brx=+a[i+6]||0;m.bry=+a[i+7]||0;
  if(m.bs){const x=+a[i+8]||0,y=+a[i+9]||0;if(!m.al)m.al={id:-2,boss:1,noTg:1,z:0,x,y,tx:x,ty:y,vx:0,vy:0,h:0,hp:TLP_BOSS_HP,mhp:TLP_BOSS_HP,rr:12*US,ar:0};   // il client lo ricrea (si muove verso tx,ty come gli altri alleati di missione)
   const b=m.al,hp=+a[i+11]||0;if(b.hp>0&&hp<=0)makeBlood(b.x,b.y,CIV_SP,false,1,b.h);b.tx=x;b.ty=y;b.h=+a[i+10]||0;b.hp=hp}},
 // soffiata: cerchio giallo tratteggiato (sfuma negli ultimi 3 s)
 drawUnder(){const m=MS;if(!(m.it>0))return;const al=Math.min(1,m.it/3);ctx.save();ctx.globalAlpha=al;
  const R=TLP_INTEL_R*US;ctx.strokeStyle='rgba(255,210,63,.85)';ctx.lineWidth=6*US;ctx.setLineDash([28*US,18*US]);ctx.beginPath();ctx.arc(m.ix,m.iy,R,0,TAU);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='rgba(255,210,63,.06)';ctx.fill();ctx.fillStyle='rgba(255,225,120,.95)';ctx.font='bold '+Math.round(16*US)+'px '+UI.F;ctx.textAlign='center';ctx.fillText(m.bs?'CAPO AVVISTATO':'TALPA AVVISTATA',m.ix,m.iy-R-10*US);ctx.restore()},   // scritta in scala come il cerchio
 drawWorld(){tlpBossDraw();const m=MS;   // interrogatorio in corso: anello che si riempie attorno all'omino mirato (solo su questo dispositivo)
  if(m.iqI>=0&&m.iqT>0&&!CIV.d[m.iqI]){const x=CIV.X[m.iqI],y=CIV.Y[m.iqI],r=13*US*CIV_SP,f=Math.min(1,m.iqT/TLP_IQ_T);ctx.save();ctx.lineWidth=2.5;
   ctx.strokeStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();ctx.strokeStyle='#ffd23f';ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,-Math.PI/2+f*TAU);ctx.stroke();ctx.restore()}},
 // tutti i dispositivi, ogni fotogramma: interrogatorio del giocatore locale (mira tenuta su un omino vicino) · al massimo una richiesta ogni TLP_IQ_T s
 anim(dt){const m=MS;if(m.bs||!MD.tl||!CIV.n||!CIV.ph)return;m.iqC=Math.max(0,(m.iqC||0)-dt);
  if((m.iqA=(m.iqA||0)-dt)<=0){m.iqA=.1;let best=-1;   // ricerca 10 volte al secondo: l'omino più vicino dentro il mirino
   if(P.hp>0&&!G.over&&!G.menu&&m.iqC<=0){const R=TLP_IQ_R*US,R2=R*R;let bd=R2;
    for(let i=0;i<CIV.n;i++){if(CIV.k[i]||CIV.d[i]||CIV.ph[i]>CIV.t)continue;const dx=CIV.X[i]-P.x,dy=CIV.Y[i]-P.y,d2=dx*dx+dy*dy;if(d2>=bd||d2<1)continue;
     if(Math.abs(ad(Math.atan2(dy,dx),P.fa))<TLP_IQ_A+Math.atan2(8*US,Math.sqrt(d2))){bd=d2;best=i}}}   // dentro un cono stretto attorno alla mira (più largo da vicino)
   if(best!==m.iqI){m.iqI=best;m.iqT=0}}
  if(m.iqI<0)return;m.iqT+=dt;if(m.iqT<TLP_IQ_T)return;
  const i=m.iqI;m.iqI=-1;m.iqT=0;m.iqC=TLP_IQ_CD;
  if(authority())tlpIq(i,NET.id);else send(NET.hostConn,{t:'iq',i})}
});


// ####################################################################################################
// ##### MISSIONE 15 · INFILTRAZIONE
// ##### Infiltrazione: raggiungi la base nemica senza farti vedere e ruba i dati (MD.dp: INF_STEAL s in Grunt nel punto dati), poi l'estrazione.
// ##### "Visto" = un nemico (AI o, nel versus, un giocatore della difesa) colpisce un giocatore, un alleato, una torretta o un wingman, anche solo sugli scudi (aiShot). Da lì parte un conto alla rovescia fisso di INF_T s: se scade prima del furto, i dati sono cancellati.
// ####################################################################################################
// MS.idt = scoperti · MS.itm = secondi rimasti · MS.ip = secondi passati nel punto dati (uscire azzera) · MS.ipt = prossimo cambio di punto della pattuglia
// guarnigione attorno ai dati (si aggiunge ai nemici normali della mappa): squadre ferme, cecchini, torrette e una pattuglia che gira attorno alla base
function infGarrison(){const P0=MD.dp;if(!P0)return;
 const ok=(x,y,r)=>x>60&&y>60&&x<WW-60&&y<WH-60&&!inWater(x,y,r)&&!(M.VD&&xVoid(x,y,r))&&clearAt(x,y,r)&&Math.hypot(x-P0.x,y-P0.y)>120;
 const at=(r0,r1,r)=>{for(let t=0;t<200;t++){const a=Math.random()*TAU,d=rnd(r0,r1+t*2),x=P0.x+Math.cos(a)*d,y=P0.y+Math.sin(a)*d;if(ok(x,y,r))return[x,y]}return null};
 const squad=(n,pat)=>{const c=at(INF_G_R[0],INF_G_R[1],40);if(!c)return;const g=GID++;
  for(let i=0,tr=0;i<n&&tr<60;tr++){const a=Math.random()*TAU,d=i?rnd(40,80):0,x=c[0]+Math.cos(a)*d,y=c[1]+Math.sin(a)*d;if(!ok(x,y,22))continue;const u=mkUnit(UK_MECH,x,y,g);u.ms=1;u.h=u.th=Math.random()*TAU;if(pat)u.ipt=1;i++}};
 for(let s=0;s<INF_SQ;s++)squad(INF_SQ_N,0);squad(INF_SQ_N,1);   // squadre ferme e una pattuglia
 for(let s=0;s<INF_SNIP;s++){const c=at(INF_G_R[1]*.7,INF_G_R[1]*1.3,30);if(c){const u=mkUnit(UK_SNIP,c[0],c[1],-1);u.ms=1}}
 for(let s=0;s<INF_TUR;s++){const c=at(INF_G_R[0],INF_G_R[1],30);if(c){const u=mkUnit(UK_TUR,c[0],c[1],-1);u.ms=1}}}
// pattuglia: finché non ha visto nessuno va a cercare (st 1) in un punto dopo l'altro attorno alla base
function infPatrol(){const P0=MD.dp,g={};
 for(const u of units){if(!u.ipt||u.dead||u.st>=2)continue;let p=g[u.g];
  if(!p){const a=Math.random()*TAU,d=rnd(INF_PAT_R*.6,INF_PAT_R);p=g[u.g]=[P0.x+Math.cos(a)*d,P0.y+Math.sin(a)*d]}
  u.st=1;u.lkx=p[0]+rnd(-40,40);u.lky=p[1]+rnd(-40,40);u.lkt=LOST_T;u.path=null}}
misDef(15,{
 name:'Infiltrazione',
 story:"Una base nemica nasconde dati che potrebbero decidere le sorti della guerra: dobbiamo averli... ma il problema è arrivarci. La base è sorvegliata e se ci vedono, appena qualcuno ci colpisce, parte la cancellazione dei dati e da lì il tempo stringe: "+INF_T+" secondi e saranno perduti. Muovetevi a piedi, silenziosi nell'ombra. I nemici si possono eliminare, basta che non facciano in tempo a sparare. I dati si prendono in modalità Grunt, fermi per "+INF_STEAL+" secondi nel punto segnato accanto alla base.",
 camp:{b:'In una base di {cmd} ci sono dati che possono decidere le sorti della guerra. Arrivaci senza farti vedere: al primo colpo nemico partirà la cancellazione e avrai solo '+INF_T+' secondi. I dati si prendono a piedi, fermi nel punto segnato. Uh... potete eliminare i nemici, ma questa volta fatelo in silenzio.',
  bv:[['vip','{Vip} ci ha indicato dove sono i dati e come entrare. Arriva alla base senza farti vedere: al primo colpo partirà la cancellazione e avrai solo '+INF_T+' secondi. I dati si prendono a piedi, fermi nel punto segnato. Uh... potete eliminare i nemici, ma questa volta fatelo in silenzio.'],
   ['hard','Le difese nemiche sono più forti che mai: ma dei dati preziosi potrebbero permetterci di aggirare le difese nemiche. Arriva a questi dati senza farti vedere: al primo colpo partirà la cancellazione e avrai solo '+INF_T+' secondi. I dati si prendono a piedi, fermi nel punto segnato. Uh... potete eliminare i nemici, ma questa volta fatelo in silenzio.']],
  w:'I dati sono nostri: ora conosciamo le mosse di {cmd} in anticipo, sarà facile farci trovare pronti.',l:'I dati sono stati cancellati: questa buona occasione per stare un passo avanti al nemico è sfumata e siamo di nuovo sulla difensiva',sw:['sab'],sl:['hard']},
 unlock:['stealth'],   // campagna: Stealth (prima Energia, ora in Ubercore) · lo sblocca anche Sabotaggio nucleare: chi l'ha già riceve un altro upgrade ancora bloccato
 dir:{dev:2},
 need:()=>['c'],                        // una base militare da cui rubare i dati
 // edificio dei dati: il più grande di una base militare lontana (poi una caserma lontana, poi un edificio grande lontano); il punto dati è accanto a un suo muro
 static(K){const far=o=>dSt(o)>OBJ_MIN,big=a=>a.sort((p,q)=>q.w*q.h-p.w*p.h)[0];let B=null;
  for(const s of K.shuf(K.sites.filter(s=>'cna'.includes(s.k)&&far(s)))){const bs=K.blds.filter(o=>!o.dead&&o.ty=='house'&&!o.sp&&Math.hypot(o.x-s.x,o.y-s.y)<s.r);if(bs.length){B=big(bs);break}}
  if(!B)B=K.shuf(BAR.filter(o=>!o.dead&&far(o)))[0]||null;
  if(!B){const bs=K.blds.filter(o=>!o.dead&&o.ty=='house'&&!o.sp&&o.w>=120&&o.h>=120&&far(o));B=bs.length?K.shuf(bs)[0]:null}
  if(!B)return false;
  for(let t=0;t<300;t++){const a=K.mr(0,TAU),d=K.mr(B.r*.4,B.r+90),x=B.x+Math.cos(a)*d,y=B.y+Math.sin(a)*d,l=toLocal(B,x,y),sd=bsd(B,l[0],l[1]);
   if(sd<28||sd>90||!clearAt(x,y,INF_R*.6)||inWater(x,y,0)||(M.VD&&xVoid(x,y,INF_R))||nav[ncell(x,y)])continue;MD.dp={x,y};return true}
  return false},
 spawn(){const m=MS;m.idt=0;m.itm=INF_T;m.ip=0;m.ipt=0;infGarrison()},
 clientInit(){const m=MS;m.idt=0;m.itm=INF_T;m.ip=0},
 // primo colpo della difesa sull'attacco (u = unità che ha colpito, null = giocatore della difesa): scoperti (solo l'host decide)
 aiShot(u){const m=MS;if(m.idt||m.ex||G.over||!authority())return;
  m.idt=1;m.itm=INF_T;announce('SCOPERTI! Cancellazione dei dati tra '+INF_T+' secondi');sfx(SFX_LIST.toAir,.8)},
 tick(dt,pl){const m=MS,P0=MD.dp;
  m.ipt-=dt;if(m.ipt<=0){m.ipt=INF_PAT_T;infPatrol()}
  if(m.idt){m.itm-=dt;if(m.itm<=0){finish(1,'I dati sono stati cancellati: missione fallita');return}}
  if(pl.some(q=>!q.air&&!(q.vid>=0)&&Math.hypot(q.x-P0.x,q.y-P0.y)<INF_R)){m.ip+=dt;if(m.ip>=INF_STEAL)objDone('Dati rubati!',P0.x,P0.y)}else m.ip=0},   // in Grunt, a piedi, dentro il punto: uscire azzera
 info(){const m=MS,P0=MD.dp;if(!P0)return{t:'',f:-1};
  if(m.ip>0)return{t:'Copia dei dati in corso… resta nel punto in modalità Grunt'+(m.idt?' · cancellazione tra '+Math.ceil(m.itm)+' s':''),f:clamp(m.ip/INF_STEAL,0,1),c:'#5ee0c0'};
  if(m.idt)return{t:'SCOPERTI! Ruba i dati prima della cancellazione: '+Math.ceil(Math.max(0,m.itm))+' s',f:clamp(m.itm/INF_T,0,1),c:'#ff4a4a'};
  return{t:'Raggiungi la base nemica senza farti vedere e ruba i dati (zona '+regione(P0.x,P0.y)+')',f:-1,c:'#5ee0c0'}},
 marks(o){const P0=MD.dp;if(P0)o.push({x:P0.x,y:P0.y,c:MS.idt?'#ff4a4a':'#5ee0c0'})},
 siren(){const m=MS;return m.idt&&!m.ex&&!G.over},   // allarme: sirena in loop (sirTick in AGsim.js) dalla scoperta finché i dati non sono rubati o la missione fallisce · i client lo sanno da idt ed ex (pack)
 pack(){const m=MS;return[m.idt|0,Math.round((m.itm||0)*10)/10,Math.round((m.ip||0)*10)/10]},
 unpack(a,i){const m=MS;m.idt=a[i]|0;m.itm=+a[i+1]||0;m.ip=+a[i+2]||0},
 // punto dati: cerchio stretto con il terminale e l'avanzamento della copia
 drawUnder(){const P0=MD.dp,m=MS;if(!P0)return;const p=.5+.5*Math.sin(performance.now()/300),col=m.idt?'255,74,74':'94,224,192';ctx.save();
  ctx.fillStyle='rgba('+col+',.10)';ctx.strokeStyle='rgba('+col+','+(.5+.4*p)+')';ctx.lineWidth=4;ctx.setLineDash([12,9]);ctx.beginPath();ctx.arc(P0.x,P0.y,INF_R,0,TAU);ctx.fill();ctx.stroke();ctx.setLineDash([]);
  if(m.ip>0){ctx.strokeStyle='rgba(94,224,192,.95)';ctx.lineWidth=7;ctx.beginPath();ctx.arc(P0.x,P0.y,INF_R+8,-Math.PI/2,-Math.PI/2+TAU*clamp(m.ip/INF_STEAL,0,1));ctx.stroke()}
  ctx.fillStyle='#1b2a30';ctx.strokeStyle='rgba('+col+',.95)';ctx.lineWidth=2;ctx.fillRect(P0.x-11,P0.y-8,22,16);ctx.strokeRect(P0.x-11,P0.y-8,22,16);   // terminale
  ctx.fillStyle='rgba('+col+','+(.6+.4*p)+')';ctx.fillRect(P0.x-7,P0.y-4,14,6);
  ctx.font='bold 14px '+UI.F;ctx.textAlign='center';ctx.fillText('DATI',P0.x,P0.y-INF_R-10);ctx.restore()}
});

// ####################################################################################################
// ##### MISSIONE 16 · ASSO
// ##### Asso: un campione nemico e i suoi veterani (ACE_N mech in tutto) sono in zona: eliminali tutti, poi l'estrazione.
// ##### Sono bot come quelli del deathmatch (arma e upgrade a caso con botLoadout: l'asso ACE_UPS upgrade, più vita e una Rianimazione; i veterani ACE_VET_UPS),
// ##### ognuno con una skin diversa fra quelle dei giocatori (GRUNT_MODELS, nel colore dell'AI nemica: u.mi viaggia nello snapshot completo).
// ##### Prima del contatto pattugliano insieme fra città e punti lontani; dal primo contatto vi danno la caccia su tutta la mappa (ogni ACE_HUNT_T s sanno più o meno dove siete).
// ####################################################################################################
const ACE_NAMES=['Vipera','Corvo','Mastino','Ombra','Scheggia','Ruggine','Falena','Martello'];
// la squadra marcia sul punto (x, y): chi non vede nessuno ci va subito, chi sta combattendo ci va appena perde il bersaglio (stesso meccanismo delle ondate: aw/awx/awy in think)
function aceGo(L,x,y){for(const u of L){u.aw=1;u.awx=x;u.awy=y;u.awr=120;if(!u.vis){u.st=2;u.lkx=x;u.lky=y;u.lkt=LOST_T}}}
// caccia: posizione (con un errore di ACE_HUNT_ERR px) del giocatore vivo più vicino al centro della squadra
function aceAim(L,pl){if(!L.length||!pl.length)return null;let cx=0,cy=0;for(const u of L){cx+=u.x;cy+=u.y}cx/=L.length;cy/=L.length;
 let b=pl[0],bd=1e18;for(const q of pl){const d=(q.x-cx)**2+(q.y-cy)**2;if(d<bd){bd=d;b=q}}
 const a=Math.random()*TAU,r=Math.random()*ACE_HUNT_ERR;return[clamp(b.x+Math.cos(a)*r,100,WW-100),clamp(b.y+Math.sin(a)*r,100,WH-100)]}
// pattuglia: prossimo punto del giro (wa = attesa una volta arrivati, wt = tempo massimo per arrivarci)
function aceNext(L){const m=MS;if(!m.wps.length||!L.length)return;m.wi=(m.wi+1)%m.wps.length;const w=m.wps[m.wi];
 m.wa=null;m.wt=Math.hypot(L[0].x-w[0],L[0].y-w[1])/40+15;aceGo(L,w[0],w[1])}
misDef(16,{
 name:'Asso',
 story:"Un asso nemico è in zona: un campione che non ha mai perso un duello. Non è solo: con lui c'è la sua squadra di veterani, piloti esperti, ognuno con armi e potenziamenti propri. Trovali ed eliminali tutti, prima che siano loro a trovare voi. Attenzione: se vi individuano, vi daranno la caccia ovunque.",
 camp:{b:'{Cmd} ha mandato in zona il suo asso con una squadra di veterani: ognuno di loro vale una compagnia intera. Trovali ed eliminali tutti, prima che siano loro a dare la caccia a noi.',
  bv:[['pilotsLost','L’asso di {cmd} ha abbattuto molti dei nostri piloti e ora è in zona con i suoi veterani. Trovali ed eliminali tutti: è il momento di vendicare i nostri compagni.'],
   ['hard','Con le difese più forti che mai, {cmd} manda in prima linea il suo asso e i suoi veterani. Eliminarli tutti spezzerebbe il morale del nemico.']],
  w:'L’asso e i suoi veterani sono caduti: il morale delle truppe di {cmd} è a pezzi e le sue difese vacillano.',
  l:'L’asso di {cmd} è ancora vivo e la sua leggenda cresce: le truppe nemiche ora combattono con rinnovata ferocia.',sw:['sab'],sl:['hard']},
 unlock:['w'+W_HOM],                   // campagna: Missili guidati (la tecnologia dei veterani)
 dir:{dev:({has})=>has('pilotsLost')||has('hard')?3:2},
 spawn(S){const{put}=S,m=MS;m.sp=0;m.an=0;m.ac=0;m.ld=0;m.ht=0;m.wi=0;m.wa=null;m.wt=0;m.ace=[];
  // punti di pattuglia: le città lontane (MD.wp) più ACE_WP_N punti a caso lontani dalla partenza, in ordine sparso
  const W=MD.wp.slice();
  for(let t=0;t<400&&W.length<MD.wp.length+ACE_WP_N;t++){const[x,y]=landXY(Math.random,400,300,300);if(dSt({x,y})>SAFE_R&&clearAt(x,y,40)&&!nav[ncell(x,y)])W.push([x,y])}
  m.wps=shuf2(W);
  // partenza della squadra: il primo punto lontano dalla partenza dei giocatori (OBJ_MIN), altrimenti un punto lontano a caso
  let c=null,ci=m.wps.findIndex(w=>Math.hypot(w[0]-START[0],w[1]-START[1])>OBJ_MIN);if(ci>=0){c=m.wps[ci];m.wi=ci}
  for(let t=0;t<800&&!c;t++){const[x,y]=landXY(Math.random,500,300,300);if(dSt({x,y})>OBJ_MIN&&clearAt(x,y,30))c=[x,y]}
  if(!c)c=[WW/2,WH/2];
  const g=GID++,mis=shuf2(GRUNT_MODELS.map((_,i)=>i)),nm=shuf2(ACE_NAMES);
  for(let i=0;i<ACE_N;i++){const lead=!m.ace.length,u=put(UK_MECH,c[0],c[1],lead?0:50,lead?40:130,g);if(!u)continue;   // il primo creato è l'asso
   botLoadout(u,lead?ACE_UPS:ACE_VET_UPS);u.hp=u.mhp=lead?ACE_HP:ACE_VET_HP;
   u.mi=mis[i%mis.length];u.ace=lead?2:1;u.name=lead?'ASSO '+nm[0].toUpperCase():'Veterano '+nm[i%nm.length];
   if(lead)u.revive=[0];   // una Rianimazione (come il bersaglio d'élite)
   m.ace.push(u)}
  m.an=m.ace.length;m.lx=c[0];m.ly=c[1];   // il comando sa dove sono stati visti l'ultima volta: è da lì che si comincia a cercare
  m.wa=rnd(ACE_WP_T[0],ACE_WP_T[1]);m.wt=m.wa+1},   // al primo punto ci sono già: ci restano un po', poi partono
 clientInit(){const m=MS;m.sp=0;m.lx=0;m.ly=0;m.an=ACE_N;m.ac=0},
 tick(dt,pl){const m=MS,A=m.ace||[],L=A.filter(u=>!u.dead&&u.hp>0);
  // caduti: annunci e vittoria
  const lead=A.find(u=>u.ace==2);
  if(lead&&!m.ld&&(lead.dead||lead.hp<=0)){m.ld=1;if(L.length)announce('L’asso è caduto! Restano '+L.length+' veteran'+(L.length>1?'i':'o'))}
  else if(L.length<m.an&&L.length)announce('Un veterano è caduto: ne restano '+L.length);
  m.an=L.length;
  if(!L.length){objDone('L’asso e i suoi veterani sono stati eliminati!',m.lx,m.ly);return}
  // avvistamento (per l'HUD): un giocatore abbastanza vicino a uno di loro
  m.sp=Math.max(0,m.sp-dt);
  for(const u of L)if(pl.some(q=>Math.hypot(q.x-u.x,q.y-u.y)<(q.z?SPOT_AIR:Math.max(WEAPONS[q.w]?WEAPONS[q.w].range:0,WEAPONS[W_MG].range)*ACE_SPOT))){m.sp=6;m.lx=u.x;m.ly=u.y;break}
  // primo contatto: uno di loro vede un giocatore o viene colpito → da qui vi danno la caccia
  if(!m.ac&&L.some(u=>(u.vis&&u.T&&u.T.pl)||u.hp<u.mhp)){m.ac=1;m.ht=0;announce('L’asso vi ha individuati: ora la sua squadra vi dà la caccia!')}
  if(m.ac){m.ht-=dt;if(m.ht<=0){m.ht=ACE_HUNT_T;const p=aceAim(L,pl);if(p)aceGo(L,p[0],p[1])}}
  else if(m.wps.length){const w=m.wps[m.wi],ld=L[0];   // pattuglia: arrivati al punto ci restano un po', poi il prossimo (o il prossimo se ci mettono troppo)
   if(m.wa==null&&Math.hypot(ld.x-w[0],ld.y-w[1])<250)m.wa=rnd(ACE_WP_T[0],ACE_WP_T[1]);
   if(m.wa!=null)m.wa-=dt;m.wt-=dt;
   if((m.wa!=null&&m.wa<=0)||m.wt<=0)aceNext(L)}},
 info(){const m=MS,n=m.an|0,h=m.ac?' · vi danno la caccia!':'';
  return m.sp>0?{t:'Asso e veterani avvistati: eliminali tutti · rimasti '+n+'/'+ACE_N+h,f:n/ACE_N,c:'#ff4a4a'}
   :{t:'Trova ed elimina l’asso e i suoi veterani ('+n+'/'+ACE_N+') · ultimo avvistamento: '+regione(m.lx,m.ly)+h,f:-1}},
 marks(){},   // niente triangoli: né caserme (sarebbero quelli di default) né la squadra dell'asso (si vedrebbe anche nella nebbia); bastano l'HUD e l'ultimo avvistamento
 pack(){const m=MS;return[m.sp>0?1:0,Math.round(m.lx||0),Math.round(m.ly||0),m.an|0,m.ac|0]},   // avvistati · ultimo avvistamento · rimasti · caccia in corso
 unpack(a,i){const m=MS;m.sp=a[i];m.lx=a[i+1];m.ly=a[i+2];m.an=a[i+3];m.ac=a[i+4]}
});


// ####################################################################################################
// ##### MISSIONE 17 · ARMA BIOLOGICA
// ##### Un asteroide pieno di cavità, caduto in un cratere nucleare ad almeno ALN_DIST px dalla partenza, sforna ondate di alieni ogni ALN_WAVE_T s
// ##### (tetto ALN_MAX vivi). Distruggi l'asteroide (scudi e corazza come il bersaglio d'élite), poi elimina tutti gli alieni rimasti ed estrai.
// ##### Solo alieni: niente popolazione nemica, caserme, pattuglie né nave nemica (noEnemy). Unità e disegni: UT 11…16 (AGconf.js), alnAI (AGsim.js), alnBody (AGart.js)
// ####################################################################################################
let ALNR=null,ALNRN=null;   // celle raggiungibili a piedi dall'asteroide (solo chi simula; si rifà se cambia la griglia di navigazione)
const ALN_CR={c:null};      // immagine pronta del cratere con l'infestazione
// raggiungibile anche sfondando: porte, muri interni e arredi non contano (giocatori e alieni li distruggono), fermano solo acqua, vuoto e ostacoli indistruttibili.
// Negli interni le porte chiuse dividono la mappa in piccole zone: contando anche quelle, l'asteroide finiva per forza a pochi passi dalla partenza · blk(o): quali ostacoli fermano (se manca: solo gli indistruttibili)
function alnReach(x,y,r,blk){const g=Uint8Array.from(navW),R=34*US,nv=nav;
 for(const o of M.obs){if(o.dead||!(blk?blk(o):o.ind))continue;const e=o.r+R,x0=clamp((o.x-e)/NC|0,0,NW-1),x1=clamp((o.x+e)/NC|0,0,NW-1),y0=clamp((o.y-e)/NC|0,0,NH-1),y1=clamp((o.y+e)/NC|0,0,NH-1);
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){if(g[j*NW+i])continue;const px=i*NC+NC/2,py=j*NC+NC/2;if(o.t=='t'?Math.hypot(px-o.x,py-o.y)<o.r*.7+R:(q=>bsd(o,q[0],q[1])<R)(toLocal(o,px,py)))g[j*NW+i]=1}}
 nav=g;try{return waveReach(x,y,r).slice()}finally{nav=nv;WREACH.c=-1}}
// punto dell'asteroide: fuori dall'acqua, lontano dai muri indistruttibili e raggiungibile dalla partenza (alnReach) · dal seed: uguale su tutti i client
// prima a caso ad almeno ALN_DIST px dalla partenza; se non c'è posto (interni, mappe strette) a caso fra i punti più lontani che la mappa offre: almeno ALN_FAR della distanza massima possibile
function alnSpot(MR){navBuild();const R0=UT[UK_AST].r,m=alnReach(START[0],START[1],0),far=Math.hypot(WW,WH);
 const okAt=(x,y)=>{if(x<R0+80||y<R0+80||x>WW-R0-80||y>WH-R0-80||inWater(x,y,R0))return false;
  for(const o of qobs(x,y,R0+120,[]))if(o.ind&&!o.dead&&Math.hypot(o.x-x,o.y-y)<o.r+R0*.8)return false;   // un muro indistruttibile dentro l'asteroide: no
  for(let k=0;k<12;k++){const a=k*TAU/12,c=ncell(x+Math.cos(a)*(R0+90),y+Math.sin(a)*(R0+90));if(m[c]===1)return true}return false};   // almeno un lato raggiungibile dalla partenza
 for(let t=0;t<160;t++){const a=MR()*TAU,d=ALN_DIST+MR()*Math.max(0,far-ALN_DIST)*(t<80?.25:1),x=START[0]+Math.cos(a)*d,y=START[1]+Math.sin(a)*d;if(okAt(x,y))return{x,y,d:ALN_DIST}}
 const C=[];for(let y=R0+90;y<WH-R0-80;y+=ALN_GRID)for(let x=R0+90;x<WW-R0-80;x+=ALN_GRID)C.push([Math.hypot(x-START[0],y-START[1]),x,y]);
 C.sort((p,q)=>q[0]-p[0]||p[1]-q[1]||p[2]-q[2]);const L=[],cerca=()=>{L.length=0;for(const c of C){if(L.length&&c[0]<L[0][0]*ALN_FAR||c[0]<ALN_DMIN)break;if(okAt(c[1],c[2]))L.push(c)}};cerca();   // dal più lontano: ci si ferma appena si scende sotto ALN_FAR del migliore
 if(!L.length||L[0][0]<ALN_DIST*.7){for(let i=0;i<m.length;i++)m[i]=navW[i]?0:1;cerca()}   // un corridoio o una passerella stretti possono sfuggire alla griglia (celle da 80 px) e isolare la partenza: vale tutto il pavimento, le stanze sono comunque collegate
 if(!L.length)return null;const c=L[MR()*L.length|0];return{x:c[1],y:c[2],d:Math.floor(c[0])}}
// tetto di alieni vivi (orde iniziali e ondate): ALN_MAX · in campagna segue gli effetti sul numero dei nemici, nei finali vale solo il ±% del finale (CFIN[..].en)
function alnMax(){if(!campLive())return ALN_MAX;const F=CAMP.cur&&CAMP.cur.fin&&CFIN[CAMP.cur.fin];return F&&F.en!=null?Math.round(ALN_MAX*(1+F.en)):campN(ALN_MAX)}
function alnCount(){let n=0;for(const u of units)if(!u.dead&&u.aln)n++;return n}
function alnPick(){let x=Math.random(),k=0;for(;k<ALN_MIX.length-1;k++){x-=ALN_MIX[k];if(x<0)break}return UK_ALN+k}
// ondata: dall'asteroide verso un punto a caso, raggiungibile, ad almeno ALN_TG_GAP px dagli obiettivi delle ondate ancora vive
function alnWave(a){const m=MS,n=alnCount(),np=1+Object.keys(others).length,want=Math.min(ALN_WAVE_N+ALN_WAVE_PL*(np-1),alnMax()-n);if(want<=0)return;
 if(!ALNR||ALNRN!==nav){ALNR=alnReach(a.x,a.y,UT[UK_AST].r);ALNRN=nav}
 const act=new Set();for(const u of units)if(!u.dead&&u.aln&&u.awt)act.add(u.awt);m.tg=m.tg.filter(t=>act.has(t.id));
 let T=null;for(let gap=ALN_TG_GAP;gap>=200&&!T;gap*=.6)for(let t=0;t<40;t++){const x=rnd(300,WW-300),y=rnd(300,WH-300);
  if(ALNR[ncell(x,y)]!==1||inWater(x,y,60)||Math.hypot(x-a.x,y-a.y)<1200||!clearAt(x,y,24)||m.tg.some(q=>Math.hypot(q.x-x,q.y-y)<gap))continue;T={id:++m.tn,x,y};break}
 if(!T)T={id:++m.tn,x:START[0],y:START[1]};m.tg.push(T);
 const g=GID++,R0=UT[UK_AST].r;
 for(let i=0;i<want;i++){const k=alnPick(),r=UT[k].r+4;
  for(let t=0;t<14;t++){const an=Math.random()*TAU,d=R0*.85+r+rnd(10,160),x=a.x+Math.cos(an)*d,y=a.y+Math.sin(an)*d;
   if(x<60||y<60||x>WW-60||y>WH-60||inWater(x,y,r)||!clearAt(x,y,r))continue;
   const u=mkUnit(k,x,y,g);u.ms=1;u.awt=T.id;u.h=an;waveUnit(u,T.x,T.y,300);break}}
 if(!m.w1){m.w1=1;announce('L’asteroide si sta aprendo: arrivano gli alieni!')}}
// orde iniziali (host, prima che la partita parta): tutti gli ALN_MAX alieni già in mappa, in pochi gruppi molto numerosi che pattugliano la loro zona
// ogni gruppo ha lo stesso g: quando uno vede un giocatore avvisa gli altri (alertFrom) e arriva l'orda intera · punti raggiungibili a piedi dall'asteroide
function alnHorde(a){if(!ALNR||ALNRN!==nav){ALNR=alnReach(a.x,a.y,UT[UK_AST].r);ALNRN=nav}
 const C=[[a.x,a.y,1]];let dS=ALN_HORDE_D,gap=ALN_HORDE_GAP;   // il primo gruppo: di guardia all'asteroide
 for(let t=0;C.length<ALN_HORDE_G&&t<600;t++){if(t&&t%150==0){dS*=.7;gap*=.7}   // niente posto: distanze ridotte
  const x=rnd(300,WW-300),y=rnd(300,WH-300);
  if(ALNR[ncell(x,y)]!==1||inWater(x,y,80)||Math.hypot(x-START[0],y-START[1])<dS||C.some(c=>Math.hypot(c[0]-x,c[1]-y)<gap))continue;C.push([x,y,0])}
 if(!C.length)return;const N=alnMax(),per=Math.ceil(N/C.length);let n=alnCount();
 for(const c of C){const g=GID++;
  for(let i=0;i<per&&n<N;i++){const k=alnPick(),r=Math.min(UT[k].r,30),R0=c[2]?UT[UK_AST].r+r+20:0;   // guardie: attorno alla roccia, non dentro
   for(let t=0;t<30;t++){const an=Math.random()*TAU,d=R0+Math.sqrt(Math.random())*(220+t*12),x=c[0]+Math.cos(an)*d,y=c[1]+Math.sin(an)*d;
    if(x<60||y<60||x>WW-60||y>WH-60||ALNR[ncell(x,y)]!==1||inWater(x,y,r)||!clearAt(x,y,r))continue;
    const u=mkUnit(k,x,y,g);u.ms=1;u.hx=c[0];u.hy=c[1];if(c[2]){u.bdf=-2;u.hx=x;u.hy=y}n++;break}}}}   // guardie (bdf, come i difensori di una caserma): il loro posto è attorno alla roccia, inseguono fino a ALN_GUARD_LEASH px da lì e poi ci tornano
// cratere nucleare con l'infestazione aliena (immagine pronta, una sola volta): cenere, anello bruciato, detriti, venature viola dal centro
function alnCrater(){if(ALN_CR.c)return ALN_CR.c;const S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),R=rng(4421),h=S/2;g.translate(h,h);
 for(let i=0;i<70;i++){const a=R()*TAU,d=S*(.18+R()*.28),r=S*(.03+R()*.06);g.globalAlpha=.25+.35*R();g.fillStyle=['#1c1a18','#2c2a28','#131211'][i%3];g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,r,0,TAU);g.fill()}
 g.globalAlpha=1;const G0=g.createRadialGradient(0,0,S*.05,0,0,S*.3);G0.addColorStop(0,'#0c0a0a');G0.addColorStop(.75,'#1a1513');G0.addColorStop(1,'rgba(26,21,19,0)');g.fillStyle=G0;g.beginPath();g.arc(0,0,S*.3,0,TAU);g.fill();
 for(let i=0;i<60;i++){const a=i/60*TAU+R()*.1,d=S*(.22+R()*.05);g.fillStyle=['#4a4744','#383634','#5e5a56'][i%3];g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,S*(.012+R()*.012),0,TAU);g.fill()}
 for(let i=0;i<90;i++){const a=R()*TAU,d=S*(.1+R()*.3);g.fillStyle=['#3a2a22','#262220','#55504b','#6a3a22'][i%4];g.fillRect(Math.cos(a)*d,Math.sin(a)*d,S*(.004+R()*.01),S*(.004+R()*.01))}
 g.lineCap='round';for(let i=0;i<26;i++){let a=i/26*TAU+R()*.2,x=Math.cos(a)*S*.08,y=Math.sin(a)*S*.08,w=S*(.004+R()*.004);   // venature dell'infestazione
  g.beginPath();g.moveTo(x,y);const L=5+(R()*5|0);for(let k=0;k<L;k++){a+=(R()-.5)*.8;x+=Math.cos(a)*S*.024;y+=Math.sin(a)*S*.024;g.lineTo(x,y)}g.strokeStyle='rgba(70,16,100,.6)';g.lineWidth=w;g.stroke();g.strokeStyle='rgba(176,77,255,.4)';g.lineWidth=w*.35;g.stroke();
  if(R()<.6){g.fillStyle='rgba(200,120,255,.5)';g.beginPath();g.arc(x,y,S*(.003+R()*.004),0,TAU);g.fill()}}
 for(let i=0;i<40;i++){const a=R()*TAU,d=S*(.05+R()*.22),r=S*(.006+R()*.014);g.fillStyle=i%3?'rgba(90,26,122,.5)':'rgba(93,255,106,.3)';g.beginPath();g.ellipse(Math.cos(a)*d,Math.sin(a)*d,r*1.4,r,a,0,TAU);g.fill()}   // pozze di liquido alieno
 return ALN_CR.c=c}
misDef(17,{
 name:'Arma biologica',
 story:"Un asteroide è precipitato nel settore lasciando un cratere fumante: non è roccia, è un alveare. Dalle sue cavità escono senza sosta creature aliene che divorano tutto quello che trovano, a cominciare da te. Raggiungi il cratere, abbatti l’asteroide e ripulisci la zona fino all’ultimo mostro. Poi torna all’estrazione, possibilmente con tutte le dita.",
 camp:{b:'{Cmd} ha fatto precipitare nel settore un alveare alieno: le sue creature divorano tutto. Abbatti l’asteroide e ripulisci la zona prima che l’infestazione si allarghi.',
  w:'L’alveare è distrutto e la regione è salva: {cmd} ha perso la sua arma più crudele.',l:'L’infestazione dilaga e le nostre posizioni sono sotto assedio.',sw:[],sl:[]},   // in campagna si gioca solo come finale (CFIN bioN / bioC: testi propri)
 noEnemy:1,noPatrol:1,alien:1,   // alien: solo alieni, niente cacciatore né bombardamento della campagna (sono soldati del comandante)
 static(K){const p=alnSpot(K.MR);if(!p)return false;MD.ast=p;alnPre();const NR=WEAPONS[W_NUK].ex;
  for(const o of M.obs)if(!o.dead&&!o.ind&&Math.hypot(o.x-p.x,o.y-p.y)<NR+o.r*.5){o.hp=0;o.dead=1}   // il cratere: tutto ciò che è distruttibile nel raggio della granata nucleare è già raso al suolo (ogni client da sé, prima del disegno della mappa)
  return true},
 spawn(){const p=MD.ast,a=mkUnit(UK_AST,p.x,p.y,-1);a.ms=1;a.h=0;MS.au=a;MS.tw=ALN_WAVE_T;MS.tg=[];MS.tn=0;MS.ad=0;MS.an=0;ALNR=null;alnHorde(a)},   // le ondate ripartono quando gli alieni scendono sotto ALN_MAX
 reset(){ALN_GOO.length=0},
 tick(dt){const m=MS,a=m.au;m.an=alnCount();
  if(!m.ad&&(!a||a.dead||a.hp<=0)){m.ad=1;announce('Asteroide distrutto! Elimina gli alieni rimasti')}
  if(!m.ad){m.tw-=dt;if(m.tw<=0){m.tw=ALN_WAVE_T;alnWave(a)}}
  else if(!m.an)objDone('Infestazione eliminata!')},
 info(){const m=MS;if(!m.ad){let a=m.au;if(!a)for(const u of units)if(u.k===UK_AST){a=u;break}
   return{t:'Distruggi l’asteroide alieno: finché resta in piedi le ondate non si fermano · alieni in mappa: '+(m.an|0),f:a?clamp(a.hp/UT[UK_AST].hp,0,1):1,c:'#d89bff'}}
  return{t:'Asteroide distrutto: elimina gli alieni rimasti ('+(m.an|0)+')',f:-1,c:'#d89bff'}},
 marks(o){const m=MS;if(!m.ad){o.push({x:MD.ast.x,y:MD.ast.y,c:'#d89bff'});return}
  const best=[];for(const u of units){if(u.dead||!isAln(u.k))continue;const d=Math.hypot(u.x-P.x,u.y-P.y);best.push([d,u]);if(best.length>8){best.sort((p,q)=>p[0]-q[0]);best.length=4}}
  best.sort((p,q)=>p[0]-q[0]);for(let i=0;i<Math.min(4,best.length);i++)o.push({x:best[i][1].x,y:best[i][1].y,c:'#ff4a4a'})},   // dopo l'asteroide: i 4 alieni più vicini
 pack(){const m=MS;return[m.ad|0,m.an|0]},
 unpack(a,i){const m=MS;m.ad=a[i]|0;m.an=a[i+1]|0},
 anim(){if(!P||P.hp<=0||P.air||P.vid>=0)return;   // giocatore locale: non entra nell'asteroide (vale su tutti i client)
  for(const u of units)if(u.k===UK_AST&&!u.dead){const dx=P.x-u.x,dy=P.y-u.y,R=UT[UK_AST].r*.82+PR_GRUNT,d=Math.hypot(dx,dy)||1;if(d<R){P.x=u.x+dx/d*R;P.y=u.y+dy/d*R}break}},
 drawGround(){const p=MD.ast;if(!p)return;const z=WEAPONS[W_NUK].ex*.92*1.7*2.6/2,VW=W/zoom,VH=H/zoom;
  if(p.x+z>camX&&p.x-z<camX+VW&&p.y+z>camY&&p.y-z<camY+VH){ctx.drawImage(alnCrater(),p.x-z,p.y-z,z*2,z*2);
   if(MS.ad){astMk();const R=UT[UK_AST].r*1.12;ctx.drawImage(AST.rb,p.x-R,p.y-R,R*2,R*2)}}   // asteroide distrutto: restano le macerie
  alnGooDraw()}
});

// ####################################################################################################
// ##### MISSIONE 18 · SUPERARMA
// ##### Superarma: il cannone sta in un forte coperto da uno scudo inviolabile (SCP in AGworld.js), alimentato da due generatori lontani. Distrutto il primo generatore parte il
// ##### conto alla rovescia (SA_T s): bisogna abbattere anche il secondo (lo scudo cade) e poi l'arma. Tempo scaduto = l'arma spara sulla base dei giocatori, missione fallita.
// ####################################################################################################
// MD.sa = {x, y, a (verso della canna: la partenza), af (giro del forte), gun, gens:[2], fall, gd, wr} · MS.sat = conto alla rovescia partito · MS.stm = secondi rimasti · MS.sfi = secondi dall'inizio dello sparo (0 = non spara)
// disegni: forte, cannone, generatori, scudo e raggio in fondo ad AGmapX.js (saDraw...)
const SAR=[285,362,438];                           // raggi (apotema) dei tre anelli di muri del forte
const SAF={on:0,t:0,x0:0,y0:0,z0:1,fd:0,hit:0,bm:0,sw:null},SAH=[];   // SAF: sequenza dello sparo (locale) · SAH: colpi fermati dallo scudo (increspature)
// ostacolo del forte: vero, distruttibile, immagine in cache come gli altri oggetti (xSprite)
function saObs(th,ty,x,y,w,h,a,hp,pr,ex){const g=geom(pr||[prim('r',0,0,w/2,h/2)]),o=Object.assign({t:'b',ty,shape:'rect',th,x,y,w,h,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp,m:hp,v:0,sd:(x*7+y*13)|0,pal:0,nfz:1},ex||{});o.id=M.obs.length;M.obs.push(o);gAdd(o);return o}
// anello ottagonale di muri: lato i in direzione af + i·45°, varco al centro dei lati in gate, lati saltati in skip
function saRing(x,y,R,af,th,gate,skip,ex){const hl=R*Math.tan(Math.PI/8);
 for(let i=0;i<8;i++){if(skip&&skip.includes(i))continue;const a=af+i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
  const seg=(u0,u1)=>{const n=Math.max(1,Math.round((u1-u0)/72)),l=(u1-u0)/n;for(let k=0;k<n;k++){const u=u0+(k+.5)*l;saObs('saWall','wall',x+c*R-s*u,y+s*R+c*u,l+2,th,a+Math.PI/2,SA_MUR_HP,null,Object.assign({v:k%2},ex))}};
  if(gate.includes(i)){seg(-hl,-39);seg(39,hl)}else seg(-hl,hl)}}
function saBuild(F,g1,g2,mr){const x=F.x,y=F.y,a=Math.atan2(START[1]-y,START[0]-x),af=a+(mr(0,1)<.5?0:Math.PI/2),E={shd:1,sa:1},P=(r,t)=>[x+Math.cos(t)*r,y+Math.sin(t)*r],S={x,y,a,af,fall:-1,gd:0,wr:0};
 // labirinto: varchi sfalsati di 90° fra un anello e l'altro, due sbarramenti per corridoio: si gira sempre dal lato giusto (o si sfonda)
 saRing(x,y,SAR[2],af,20,[0,4],null,E);saRing(x,y,SAR[1],af,18,[2,6],null,E);saRing(x,y,SAR[0],af,18,[0,4],null,E);
 for(const k of[0,1])for(const i of[1,5]){const t=af+i*Math.PI/4,q=P((SAR[k]+SAR[k+1])/2,t);saObs('saWall','wall',q[0],q[1],SAR[k+1]-SAR[k]-16,18,t,SA_MUR_HP,null,Object.assign({v:1},E))}
 for(const i of[0,2,4,6]){const q=P(SAR[2]+37,af+Math.PI/8+i*Math.PI/4);saObs('saBunk','prop',q[0],q[1],56,56,af+Math.PI/8+i*Math.PI/4,SA_BUNK_HP,[prim('p',0,0,28,0,8)],E)}   // bunker agli spigoli
 const W=(u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,y+Math.sin(a)*u+Math.cos(a)*v];
 for(const[u,v]of[[-150,176],[-150,-176],[20,168],[20,-168]]){const q=W(u,v);saObs('saCap','prop',q[0],q[1],46,46,a,500,[prim('c',0,0,23)],E)}   // condensatori
 S.gun=saObs('saGun','prop',x,y,520,232,a,SA_HP,[prim('c',-120,0,100),prim('r',-60,0,120,72),prim('r',142,0,102,42)],Object.assign({},E,{sa:2}));
 S.gens=[g1,g2].map((g,i)=>{const t=Math.atan2(y-g.y,x-g.x);saRing(g.x,g.y,152,t,18,[],[0,2,4,6]);return saObs('saGen','prop',g.x,g.y,160,160,t,SA_GEN_HP,[prim('p',0,0,80,0,8)],{sg:i+1})});
 M.flat.push({k:'saBase',x,y,r:SA_R+8,a,af:af-a},...[g1,g2].map(g=>({k:'saGenBase',x:g.x,y:g.y,r:198,a:Math.atan2(y-g.y,x-g.x)})));
 return S}
const saLeft=()=>MD.sa?MD.sa.gens.filter(o=>!o.dead).length:0;
// nemici del forte (dentro lo scudo: fermi e invulnerabili finché non cade), attorno al forte e ai generatori
function saSpawn(){const S=MD.sa,keep=SCP;if(!S)return;const one=(k,x,y,g,ex)=>{const u=mkUnit(k,x,y,g);u.ms=1;u.h=u.th=Math.random()*TAU;return Object.assign(u,ex||{})};
 const ok=(x,y,r)=>x>60&&y>60&&x<WW-60&&y<WH-60&&seaU(x,y)<SEA-60&&!inWater(x,y,r)&&!(M.VD&&xVoid(x,y,r))&&clearAt(x,y,r);
 const near=(c,r0,r1,r)=>{for(let t=0;t<240;t++){const a=Math.random()*TAU,d=rnd(r0,r1+t*1.5),x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;if(ok(x,y,r))return[x,y]}return null};
 const squad=(c,r0,r1,n,ex)=>{const p=near(c,r0,r1,34);if(!p)return;const g=GID++;for(let i=0,t=0;i<n&&t<60;t++){const a=Math.random()*TAU,d=i?rnd(34,70):0,x=p[0]+Math.cos(a)*d,y=p[1]+Math.sin(a)*d;if(!ok(x,y,20))continue;one(i==1&&Math.random()<.4?UK_SNIP:UK_MECH,x,y,g,ex&&ex());i++}};
 // dentro: torrette nei corridoi, squadre fra il primo e il secondo anello
 SCP=null;const at=(r,t)=>[S.x+Math.cos(S.af+t)*r,S.y+Math.sin(S.af+t)*r],q=Math.PI/4,TP=[[400,2*q],[400,6*q],[400,3.35*q],[400,7.35*q],[323,0],[323,4*q],[400,2.6*q],[400,6.6*q]];
 for(let i=0;i<Math.min(SA_TUR[0],TP.length);i++){const p=at(TP[i][0],TP[i][1]);one(UK_TUR,p[0],p[1],-1,{shd:1})}
 for(let s=0;s<SA_SQ[0];s++){const g=GID++;for(let i=0;i<SA_SQ_N;i++){const p=at(323,(s%2?6:2)*q+(i-1)*.16+(s>1?.5:0));one(UK_MECH,p[0],p[1],g,{shd:1})}}
 SCP=keep;for(const u of units)if(!u.shd&&u.k!==UK_SHIP)shPush(u,20);   // volanti generici nati sopra il forte: fuori
 // fuori: torrette, squadre e pattuglie in giro attorno allo scudo
 const F={x:S.x,y:S.y};for(let i=0;i<SA_TUR[1];i++){const p=near(F,SA_R+50,SA_R+170,24);if(p)one(UK_TUR,p[0],p[1],-1)}
 for(let i=0;i<SA_SQ[1];i++)squad(F,SA_R+60,SA_R+240,SA_SQ_N);
 S.pat=[];const pat=(c,R,n,k)=>{const g=GID++,us=[],a0=k*Math.PI+Math.random();let p=null;for(let t=0;t<40&&!p;t++){const a=a0+t*.16,x=c.x+Math.cos(a)*R,y=c.y+Math.sin(a)*R;if(ok(x,y,26))p=[x,y,a]}if(!p)return;
  for(let i=0,t=0;i<n&&t<60;t++){const x=p[0]+rnd(-46,46)*(i?1:0),y=p[1]+rnd(-46,46)*(i?1:0);if(!ok(x,y,18))continue;us.push(one(UK_MECH,x,y,g,{pat:[x,y]}));i++}
  S.pat.push({us,x:c.x,y:c.y,R,a:p[2],d:k%2?-1:1,t:0})};
 for(let i=0;i<SA_PAT[0];i++)pat(F,SA_R+105,SA_PAT_N,i);
 for(const o of S.gens){for(let i=0;i<SA_TUR[2];i++){const p=near(o,195,270,24);if(p)one(UK_TUR,p[0],p[1],-1)}for(let i=0;i<SA_SQ[2];i++)squad(o,190,300,SA_SQ_N);for(let i=0;i<SA_PAT[1];i++)pat(o,265,SA_PAT_N,i)}}
// pattuglie: girano davvero in tondo attorno al loro obiettivo, un punto ogni ~35°, e saltano i punti dove non si passa
function saPatrol(dt){const S=MD.sa;for(const p of S.pat||[]){p.t-=dt;const us=p.us=p.us.filter(u=>!u.dead);if(!us.length)continue;const L=us[0];if(us.some(u=>u.st!=0)){p.t=Math.min(p.t,2);continue}
 if(p.t>0&&Math.hypot(L.x-L.pat[0],L.y-L.pat[1])>70)continue;
 for(let k=0;k<10;k++){p.a+=p.d*.6;const x=p.x+Math.cos(p.a)*p.R,y=p.y+Math.sin(p.a)*p.R;if(x<90||y<90||x>WW-90||y>WH-90||nav[ncell(x,y)]||inWater(x,y,14)||M.VD&&xVoid(x,y,16))continue;
  us.forEach((u,i)=>{u.pat=[x+(i?Math.cos(i*2.4)*38:0),y+(i?Math.sin(i*2.4)*38:0)];u.hx=x;u.hy=y;u.path=null});p.t=22;break}}}
// colpo fermato dallo scudo (AGsim.js) e contatto del giocatore (AGgame.js)
let saHitT=0;
function saHit(x,y,d){if(SAH.length>26)SAH.shift();SAH.push({x,y,t:0,k:clamp((d||10)/40,.35,1.6)});fxSpawn(x,y,'#7fe8ff',3,false,FXS*.7);const n=performance.now();if(n-saHitT>70){saHitT=n;saSnd('hit',x,y)}}
function saTouch(p){const n=performance.now();if(n-(p._saT||0)<160)return;p._saT=n;const a=Math.atan2(p.y-SCP.y,p.x-SCP.x);SAH.push({x:SCP.x+Math.cos(a)*SCP.r,y:SCP.y+Math.sin(a)*SCP.r,t:0,k:.5})}
// suoni sintetizzati (nessun file): colpo sullo scudo, scudo che cade, carica del cannone, raggio
function saSnd(k,x,y){const c=audioCtx();if(!c||c.state!=='running'||SFX_VOL<=0)return;let v=SFX_VOL;if(x!=null){const d=Math.hypot(x-ear.x,y-ear.y);if(d>SFX_R)return;v*=1-d/SFX_R*.8}
 try{const t=c.currentTime+.01,g=c.createGain();g.connect(c.destination);const osc=(ty,f0,f1,d,vol,t0)=>{const o=c.createOscillator(),q=c.createGain();o.type=ty;o.frequency.setValueAtTime(f0,t+(t0||0));o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+(t0||0)+d);q.gain.setValueAtTime(.0001,t+(t0||0));q.gain.exponentialRampToValueAtTime(vol,t+(t0||0)+Math.min(.04,d*.2));q.gain.exponentialRampToValueAtTime(.0001,t+(t0||0)+d);o.connect(q);q.connect(g);o.start(t+(t0||0));o.stop(t+(t0||0)+d+.05)},
  noise=(d,vol,f0,f1)=>{const L=Math.round(c.sampleRate*d),b=c.createBuffer(1,L,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<L;i++)a[i]=Math.random()*2-1;const s=c.createBufferSource(),f=c.createBiquadFilter(),q=c.createGain();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);q.gain.setValueAtTime(vol,t);q.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(q);q.connect(g);s.start(t)};
  g.gain.value=v;
  if(k=='hit'){osc('sine',1500+Math.random()*500,420,.16,.10);g.gain.value=v}
  else if(k=='fall'){osc('sawtooth',520,38,1.5,.22);osc('sine',1300,90,1.1,.2);noise(1.2,.25,5200,200)}
  else if(k=='low')osc('sawtooth',240,70,.7,.16);
  else if(k=='charge'){const d=SA_F_T[0];osc('sawtooth',42,310,d,.2);osc('square',84,1240,d,.05);osc('sine',180,2600,d,.12);noise(d,.05,300,6000)}
  else if(k=='beam'){const d=SA_F_T[1]-SA_F_T[0]+.6;noise(d,.6,3800,160);osc('sawtooth',95,30,d,.35);osc('sine',1900,55,1.1,.3)}
  setTimeout(()=>{try{g.disconnect()}catch(_){}},9500)}catch(_){}}
// ===== sparo finale: carica (telecamera sul cannone), il raggio parte e la sequenza finisce lì: sconfitta =====
function saFire(t0){const S=MD.sa;if(!S||SAF.on)return;SAF.on=1;SAF.t=t0||0;SAF.x0=camX+W/zoom/2;SAF.y0=camY+H/zoom/2;SAF.z0=zoom;SAF.fd=0;SAF.hit=0;SAF.bm=0;SAF.D=Math.hypot(START[0]-S.x,START[1]-S.y);
 const c=Math.cos(S.a),s=Math.sin(S.a);SAF.L=Math.min(c>0?(WW+300-S.x)/c:c<0?(-300-S.x)/c:1e9,s>0?(WH+300-S.y)/s:s<0?(-300-S.y)/s:1e9);
 if(SAF.t<.5){saSnd('charge')}}
const saVis=(x,y,m)=>x>camX-m&&y>camY-m&&x<camX+W/zoom+m&&y<camY+H/zoom+m;
function saFireTick(dt){const S=MD.sa,t=SAF.t+=dt,c=Math.cos(S.a),s=Math.sin(S.a),mx0=S.x+c*262,my0=S.y+s*262;
 if(t<SA_F_T[0]){if(Math.random()<dt*50&&fxP.length<fxCap(true)){const a=Math.random()*TAU,d=rnd(90,230),v=d*.09;fxP.push({x:mx0+Math.cos(a)*d,y:my0+Math.sin(a)*d,vx:-Math.cos(a)*v,vy:-Math.sin(a)*v,life:1,decay:.05,color:Math.random()<.6?'#9ff4ff':'#ff8a5a',size:rnd(2,5)})}return}   // energia risucchiata verso la bocca
 if(!SAF.bm){SAF.bm=1;saSnd('beam');sfx(SFX_LIST.nuke,.8);ringAdd(mx0,my0,330,'boom');fxSpawn(mx0,my0,'#e8fdff',30,true,60)}
 SAF.fd=Math.min(SAF.L,260+(t-SA_F_T[0])*9000);   // il raggio esce subito dalla visuale: solo effetto, non distrugge niente e non colpisce la base
 if(t>=SA_F_T[1]&&authority()&&!G.over)finish(1,'La superarma ha fatto fuoco: missione fallita')}
// telecamera della sequenza: dal giocatore al cannone, poi resta sull'arma che spara (si allarga un poco verso il raggio), con scossoni
function saCam(){if(!SAF.on||!MD.sa)return;const S=MD.sa,t=SAF.t,E=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},c=Math.cos(S.a),s=Math.sin(S.a),zg=clamp(Math.min(W/1150,H/700),.3,1.5),zb=clamp(Math.min(W/1700,H/1050),.22,1.1);
 let x=lerp(SAF.x0,S.x+c*60,E(t/1.1)),y=lerp(SAF.y0,S.y+s*60,E(t/1.1)),z=lerp(SAF.z0,zg,E(t/1.1));
 const k=E((t-SA_F_T[0])/1.6);if(k>0){z=lerp(z,zg*.75,k);x+=c*k*W/z*.12;y+=s*k*W/z*.12}
 let sh=t<SA_F_T[0]?9*Math.pow(clamp(t/SA_F_T[0],0,1),2.5):22*Math.exp(-(t-SA_F_T[0])*1.2);const n=performance.now()/1000;x+=(Math.sin(n*61)+Math.sin(n*37.3))*sh*.5;y+=(Math.cos(n*53)+Math.sin(n*41.7))*sh*.5;
 zoom=z;camX=x-W/zoom/2;camY=y-H/zoom/2;G.fog=0}
// ogni dispositivo: caduta dello scudo, distruzione dell'arma, sequenza dello sparo
function saAnim(dt){const S=MD.sa;if(!S)return;
 for(let i=SAH.length-1;i>=0;i--){SAH[i].t+=dt;if(SAH[i].t>.7)SAH.splice(i,1)}
 const n=saLeft();if(S.n0==null)S.n0=n;if(n<S.n0){S.n0=n;S.fk=1;saSnd('low')}if(S.fk>0)S.fk=Math.max(0,S.fk-dt*.5);
 if(SCP&&!n){SCP=null;S.fall=0;navBuild();if(authority()&&nfOn())nfBuild();saSnd('fall');for(let i=0;i<40;i++){const a=i*TAU/40;fxSpawn(S.x+Math.cos(a)*SA_R,S.y+Math.sin(a)*SA_R,i%2?'#7fe8ff':'#ffffff',2,true,34)}ringAdd(S.x,S.y,SA_R*1.25,'boom')}
 if(S.fall>=0&&S.fall<9)S.fall+=dt;
 if(S.gun.dead&&S.gd<9){if(!S.gd){sfx(SFX_LIST.nuke,.9);craterAdd(S.x,S.y,240,1.2,.8)}const a=S.gd,b=S.gd+=dt;   // l'arma salta in aria a più riprese
  for(let i=0;i<13;i++){const q=.02+i*.2;if(a<=q&&b>q){const u=rnd(-190,230),v=rnd(-80,80),x=S.x+Math.cos(S.a)*u-Math.sin(S.a)*v,y=S.y+Math.sin(S.a)*u+Math.cos(S.a)*v;fxBoom(x,y,'struct',i%4?70:110);ringAdd(x,y,i%4?120:300,i%2?'crollo':'boom');sfxAt(SFX_LIST.boom,.9,x,y,40);fxSpawn(x,y,'#7fe8ff',8,true,50)}}}
 if(MS.sat&&!S.gun.dead&&typeof bakePrefetch==='function'){const c=MS.stm<6||SAF.on?[S.x,S.y]:null;if(c)bakePrefetch(c[0]-560,c[1]-360,c[0]+560,c[1]+360)}   // sfondo pronto dove sta per andare la telecamera
 if(MS.sfi>0){if(!SAF.on)saFire(MS.sfi);saFireTick(dt);if(authority())MS.sfi=Math.max(.05,SAF.t)}}
misDef(18,{
 name:'Superarma',
 story:"Il nemico ha costruito un cannone a rotaia energetico capace di cancellare la nostra base con un colpo solo. È chiuso in un forte coperto da uno scudo inviolabile, alimentato da due generatori lontani. Distruggili entrambi e lo scudo cadrà, ma attenzione: appena salta il primo, il nemico darà l’ordine di fuoco e avrai solo "+Math.round(SA_T/60)+" minuti per distruggere l’arma. La buona notizia? Se fallisci non ci sarà nessuno a rimproverarti.",
 camp:{b:'{Cmd} ha una superarma pronta a sparare, protetta da uno scudo inviolabile. Distruggi i due generatori che lo alimentano, poi il cannone: dal primo generatore avrai '+Math.round(SA_T/60)+' minuti.',
  w:'La superarma di {cmd} è un ammasso di rottami.',l:'La superarma ha fatto fuoco: le nostre posizioni sono cenere.',sw:[],sl:[]},   // in campagna si gioca solo come finale (CFIN zero: testi propri) · niente dir: mai missione libera
 th:[0,1,5,6,7,8],                      // solo all'aperto
 keep:{list:[SA_R+20,205,205],dist:SA_DIST},   // radure preparate dalla mappa: forte e due generatori (misKeepL in AGmap.js)
 static(K){const kp=(M.keep||[]).slice(-3);if(kp.length<3||kp[0].r<SA_R)return false;
  for(const k of kp){for(const o of qobs(k.x,k.y,k.r+40,[]))if(!o.dead&&Math.hypot(o.x-k.x,o.y-k.y)<k.r-14+o.r*.8){if(o.t=='b'&&(o.ty=='house'||o.ind&&o.ty!='rock'))return false;o.hp=0;o.dead=1}   // resti di natura e arredi: via
   M.flat=M.flat.filter(f=>f.pts||f.x==null||Math.hypot(f.x-k.x,f.y-k.y)>k.r)}
  MD.sa=saBuild(kp[0],kp[1],kp[2],K.mr);MD.tg=[...MD.sa.gens,MD.sa.gun];SCP={x:kp[0].x,y:kp[0].y,r:SA_R};return true},
 civ(){const S=MD.sa;if(!S)return;const Z=[[S.x,S.y,SA_R+30],...S.gens.map(g=>[g.x,g.y,190])],bad=CIV.rd.map(r=>r.p.some(p=>Z.some(z=>Math.hypot(p[0]-z[0],p[1]-z[1])<z[2])));for(let i=0;i<CIV.n;i++)if(bad[CIV.r[i]])CIV.d[i]=3},   // nessun civile attraversa forte e generatori
 reset(){SCP=null;SAF.on=0;SAF.t=0;SAH.length=0},
 spawn(){const m=MS;m.sat=0;m.stm=SA_T;m.sfi=0;saSpawn()},
 clientInit(){const m=MS;m.sat=0;m.stm=SA_T;m.sfi=0},
 noCtl:()=>MS.sfi>0,
 tick(dt){const m=MS,S=MD.sa;if(!S)return;saPatrol(dt);
  S.gens.forEach(o=>{if(o.dead&&!o.pd){o.pd=1;misPatrol(o.x,o.y);
   if(!m.sat){m.sat=1;m.stm=SA_T;announce('Generatore distrutto! La superarma si sta caricando: '+Math.round(SA_T/60)+' minuti allo sparo')}if(!saLeft())announce('Lo scudo è caduto: distruggi la superarma!')}});
  if(S.gun.dead){objDone('Superarma distrutta!',S.x,S.y);return}
  if(m.sat&&!m.sfi){const a=m.stm;m.stm=Math.max(0,m.stm-dt);for(const q of[120,60,30,10])if(a>q&&m.stm<=q)announce('La superarma spara tra '+(q>=60?q/60+(q==60?' minuto':' minuti'):q+' secondi'));if(m.stm<=0){m.sfi=.01;announce('LA SUPERARMA FA FUOCO!')}}},
 info(){const m=MS,S=MD.sa;if(!S)return{t:'',f:-1};const n=saLeft(),T=Math.max(0,Math.ceil(m.stm||0)),mm=Math.floor(T/60)+':'+String(T%60).padStart(2,'0'),c=T<=60?'#ff4a4a':'#ffb02e';
  if(m.sfi>0)return{t:'LA SUPERARMA FA FUOCO!',f:-1,c:'#ff4a4a'};
  if(!m.sat)return{t:'Distruggi i 2 generatori che alimentano lo scudo della superarma (zona '+S.gens.map(g=>regione(g.x,g.y)).join(' e ')+')',f:-1,c:'#7fe8ff'};
  return{t:'Sparo tra '+mm+' · '+(n?'distruggi il secondo generatore: tiene in piedi lo scudo':'scudo abbattuto: distruggi la superarma!'),f:clamp(m.stm/SA_T,0,1),c,h:n?null:clamp(S.gun.hp/S.gun.m,0,1)}},
 marks(o){const S=MD.sa;if(!S||MS.sfi>0)return;for(const g of S.gens)if(!g.dead)o.push({x:g.x,y:g.y,c:'#ffb02e'});if(!S.gun.dead)o.push({x:S.x,y:S.y,c:saLeft()?'#7fe8ff':'#ff4a4a'})},
 siren(){const m=MS;return m.sat&&!m.ex&&!G.over&&!(m.sfi>SA_F_T[0])},
 pack(){const m=MS;return[m.sat|0,Math.round((m.stm||0)*10)/10,Math.round((m.sfi||0)*100)/100]},
 unpack(a,i){const m=MS;m.sat=a[i]|0;m.stm=+a[i+1]||0;m.sfi=+a[i+2]||0},
 anim:saAnim,cam:saCam,
 drawGround(){saDrawGround()},drawWorld(){saDrawWorld()},drawAir(){saDrawAir()},drawScreen(){saDrawScreen()}
});


// ####################################################################################################
// ##### MODELLO PER UNA NUOVA MISSIONE (commentato: non viene caricato)
// Per usarlo: copia il codice qui sotto (da misDef in poi) dopo l'ultima missione, togli il commento, cambia id (primo libero), testi e regole. La missione compare da sola nel menu della lobby, fra quelle estratte a caso, nel caricamento e nella campagna (se ha dir).
// Esempio completo e funzionante: "Demolizione", distruggi due edifici grandi lontani dalla partenza, poi raggiungi l'estrazione.
// Tutti i campi possibili sono descritti all'inizio di questo file; per idee più complesse guarda la missione esistente più simile.
// ####################################################################################################
/*
misDef(19,{
 name:'Demolizione',
 story:"Due edifici nemici ospitano i comandi del settore. Raggiungili, radili al suolo e torna al punto di estrazione.",   // schermata di caricamento
 camp:{b:'Due edifici del nemico coordinano le sue difese nel settore: radili al suolo.',w:'I comandi nemici sono macerie.',l:'I comandi nemici sono ancora in piedi.',sw:[],sl:[]},   // campagna: briefing, vittoria, sconfitta, flag
 dir:{dev:1},                          // peso nel regista della campagna durante lo sviluppo (niente open / fin: mai in apertura né come finale)
 need:()=>['g'],                       // la mappa deve avere almeno una città
 // MAPPA (dal seed, su tutti i client): sceglie i due edifici; false = mappa non adatta, il gioco ne crea un'altra
 static(K){const{fr,shuf}=K,pick=[];
  for(const o of shuf(fr.filter(o=>dSt(o)>OBJ_MIN&&o.w>=150&&o.h>=150))){if(pick.length>=2)break;if(pick.every(p=>Math.hypot(o.x-p.x,o.y-p.y)>900))pick.push(o)}
  if(pick.length<2)return false;for(const o of pick){o.pal=PAL_PLANT;o.hp=o.m=Math.round(o.hp*2)}MD.tg=pick;return true},
 // NEMICI INIZIALI (host): una torretta e una squadra attorno a ogni edificio
 spawn(S){const{put,squad}=S;for(const o of MD.tg){put(UK_TUR,o.x,o.y,o.r+110,o.r+230,-1);squad(o.x,o.y,2,o.r+90,o.r+220,false)}},
 // REGOLE (host, ogni fotogramma): obiettivo compiuto → objDone, poi l'estrazione la gestisce la PARTE 1
 tick(dt,pl){if(MD.tg.every(o=>o.dead))objDone('Comandi nemici demoliti!')},
 // HUD: testo, barra e triangoli verso gli obiettivi
 info(){const n=MD.tg.filter(o=>o.dead).length;return{t:'Edifici demoliti '+n+'/'+MD.tg.length,f:n/MD.tg.length,c:'#ffb02e'}},
 marks(o){for(const t of MD.tg)if(!t.dead)o.push({x:t.x,y:t.y,c:'#ffb02e'})}
});
*/

/* ═══ PARTE 2 ═══ CAMPAGNA (storia): il piano del comandante, effetti a durata, archi brevi, scelta fra tre carte, finali,
   stato e salvataggio, sblocco degli upgrade, lobby, briefing e debriefing.
   Viene dopo le missioni; il resto del gioco la usa solo attraverso poche funzioni:
     campN, campFam, campPat, campArmD, campRecOn  manopole lette dal popolamento, dalle ondate, dalle pattuglie e dalle armerie
     campSpawn, campTick, campOrb, campHud, campArtDraw  alleati e cacciatore all'avvio, bombardamento, supporto orbitale, HUD
     campFinish, campPack/campUnpack, campNext, campGate, firstSeed  fine capitolo, rete, riavvio, lobby
   COME SI AGGIUNGE…
     un effetto        una riga in CFX (le manopole possibili sono elencate lì sopra)
     una missione      una riga in CMIS (bonus se vinta, malus se persa, emergenza che innesca se persa)
     un arco           una voce in CARC (passi: missione, ambiente, variante, briefing); se sventa una minaccia, il suo id in CTHR[..].arc
     una minaccia      una voce in CTHR · un finale: una voce in CFIN (con req: quando è disponibile)
     un ambiente       il suo indice in un fronte (CFRO) e il suo testo in CLUO · una missione giocabile sui fronti: un testo in CFRT
   STORIA: atto 1 (capitoli 1-3) in città; il capitolo 3 è la svolta (Ruba la nave spaziale apre il fronte Spazio, Affonda la flotta il fronte Mare);
   dall'atto 2 le missioni libere si giocano anche negli ambienti dei fronti aperti, prima in quelli mai visti; nell'ultimo capitolo i finali.
   REGOLE: la campagna non tocca mai ciò che decide la difficoltà (caserme, carri pesanti, dirigibile e nave nemica, danno, mira, corazza dei nemici, fuoco amico).
   La difficoltà segue solo la curva dei capitoli: quella scelta, +1 negli ultimi due. */

const CAMP_KEY='airgrunt_campaign',CAMP_VER=2,CAMP_MAXLOST=3;
const CAMP_LEN=9,CAMP_ACT=[3,7];          // capitoli · inizio dell'atto 2 e dell'atto 3 (indici da 0): nell'atto 1 si gioca solo in città
const CAMP_THR_N=2,CAMP_THR_DL=7;          // minacce del piano del comandante · capitoli giocati dopo i quali le minacce non sventate scattano
const CAMP_IDLE=2,CAMP_OPEN=2;             // capitoli in cui un arco aperto può essere ignorato prima di fallire · archi aperti al massimo
const CAMP_EN_MAX=.3;                      // tetto della somma degli effetti sul numero dei nemici (±30%)
const CAMP_REC_T=60;                       // Ricognizione: secondi con caserme segnate e cerchi rossi sui nemici avvistati
const CAMP_BOMB_N=4,CAMP_BOMB_R=220,CAMP_BOMB_DLY=2.2,CAMP_BOMB_DMG=55,CAMP_BOMB_T0=60,CAMP_BOMB_T=[40,60];   // bombardamento: colpi per salva · raggio attorno al bersaglio · preavviso (s) · danno · prima salva · intervallo
const CAMP_HUNT_T0=45;                     // cacciatore: secondi prima che inizi a darvi la caccia
const CAMP_DOOR={stars:'ship',navy:'navy'},CAMP_DOOR_N=5;   // archi della svolta: il primo passo vinto dà il flag che apre un fronte · ultimo capitolo (indice da 0) in cui vengono riproposti se persi o ignorati
const CAMP_ESCLUSE=[18];                   // missioni che si giocano solo come finale, mai come missioni libere: Superarma (finale "Il giorno zero"), quindi al massimo una volta per campagna
const CAMP_ARC_ONLY=[7,11,12];             // missioni che si giocano solo come passi di un arco (aprono altri archi): mai come missioni libere
const ART_O=999999;                        // "tiratore" dei colpi del bombardamento (nessuna unità ha questo id)
// res = capitoli giocati [missione, 1 vinta | 0 persa, ambiente, densità] (gli ultimi due mancano nei salvataggi vecchi)
// cur = carta del capitolo in corso (o appena giocato) · opts = le tre carte fra cui scegliere (null = scelta già fatta)
// fx = effetti attivi [id, capitoli rimasti (-1 = permanente)] · thr = minacce [id, 0 attiva | 1 sventata | 2 scattata] · arc = archi aperti [id, passo, capitoli ignorati]
// arcD = archi conclusi {id: 1 vinto | 2 fallito} · trg = emergenze innescate [id, 1 = già offerta] · unl = upgrade sbloccati · log = cosa è successo nell'ultimo capitolo
const CAMP={on:0,want:0,sd:0,d0:1,len:CAMP_LEN,res:[],fl:[],fx:[],fxv:0,thr:[],arc:[],arcD:{},trg:[],unl:[],opts:null,sel:0,cur:null,log:[],done:0,ov:0,br:0,sh:'',tm:0,ac:null,al:null};   // ac / al = colori dell'AI nemica e alleata, fissi per tutta la campagna (null = da scegliere) · done: 0 in corso · 1 vinta · 2 persa

// ===== nomi (dal seed di campagna) e frammenti di testo =====
const CN_OP1=['Falco','Melo','Lupo','Gufo','Squalo','Titano','Cinghiale','Drago'],CN_OP2=['Grigio','Nero','Rosso','Silente','Spettrale','Cremisi','d’Acciaio','di Cenere'];
const CN_CMD=['il colonnello Voss','il generale Patrick','il maggiore Drax','il colonnello Spawn','il generale Helios','il maggiore Dlegion'];
const CN_VIP=['l’ingegner Dolf','la dottoressa Veruska','il dottor Sirus','la professoressa Alina','lo scienziato Catellani','la scienziata Aniah'];
const CN_INTRO=['{Cmd} ha occupato la regione e la resistenza locale è all’ultima spiaggia. L’operazione {op} è l’ultima possibilità di riprendere la regione.','{Cmd} controlla ormai quasi tutta la regione. L’operazione {op} deve ribaltare le sorti della guerra o perderemo la regione.'];
let _nm=null;
function campNm(){if(!_nm||_nm.sd!==CAMP.sd){const R=rng((CAMP.sd^0x51ED)>>>0),pk=a=>a[R()*a.length|0];_nm={sd:CAMP.sd,op:pk(CN_OP1)+' '+pk(CN_OP2),cmd:pk(CN_CMD),vip:pk(CN_VIP),i:R()<.5?0:1}}return _nm}
function campT(s){const n=campNm(),U=x=>x.charAt(0).toUpperCase()+x.slice(1);
 return String(s||'').replace(/(^|[\s(«])(di|a|da|su) \{cmd\}/gi,(t,q,w)=>q+({di:'del',a:'al',da:'dal',su:'sul'}[w.toLowerCase()]||w)+n.cmd.slice(2)).replace(/\{op\}/g,n.op).replace(/\{Cmd\}/g,U(n.cmd)).replace(/\{cmd\}/g,n.cmd).replace(/\{Vip\}/g,U(n.vip)).replace(/\{vip\}/g,n.vip)}
// testi di campagna della missione m (campo camp nei blocchi della PARTE 1): b briefing · bv varianti [flag, testo] · w / l esito · sw / sl flag dei testi · fw / fl / fwv epiloghi
// Flag dei testi: sup/noSup scorte · vip/noVip tecnico · sab/hard difese nemiche · cmd/cmdLive comandante · fwd/noFwd base avanzata · ally/noAlly alleati · held/baseLost base · pilots/pilotsLost superstiti · ship/noShip nave spaziale · navy/fleet flotta nemica
const campE=m=>(MIS[m]&&MIS[m].camp)||MIS[0].camp;
const campLost=r=>r.filter(x=>!x[1]).length;

// ====================================================================================================
// EFFETTI A DURATA: le sole manopole che la campagna gira
// en = numero dei nemici (somma, tetto ±CAMP_EN_MAX) · fam = famiglie {fly jet e kamikaze, tur torrette, snp cecchini, swd swordman, apc blindati, hum infiltrati e guardie} (prodotto, 0..2)
// pat = pattuglie in agguato (-9 nessuna) · arm = armerie in più (-9 nessuna oltre a quella della base) · ally = mech alleati alla partenza
// rec = ricognizione · orb = supporto orbitale (tasto Supporto) · bomb = bombardamento · hunt = cacciatore · s = 1 nostro, 0 nemico · op = effetti opposti (il nuovo toglie quello vecchio, se non è permanente)
// ====================================================================================================
const CFX={
 disp:  {n:'Nemico disperso',ic:'📉',s:1,d:'nemici −20%',en:-.2,op:['rinf']},
 panic: {n:'Panico',ic:'😱',s:1,d:'nemici −25%',en:-.25,op:['rinf']},
 rec:   {n:'Ricognizione',ic:'🔭',s:1,d:'caserme segnate e nemici evidenziati nei primi '+CAMP_REC_T+' s',rec:1},
 sup:   {n:'Rifornimenti',ic:'📦',s:1,d:'3 armerie in più sulla mappa',arm:3,op:['nosup']},
 ally:  {n:'Alleati sul campo',ic:'🤝',s:1,d:'3 mech alleati alla partenza',ally:3},
 road:  {n:'Strade libere',ic:'🛣️',s:1,d:'niente pattuglie in agguato dopo gli obiettivi',pat:-9,op:['amb']},
 turoff:{n:'Torrette spente',ic:'🔌',s:1,d:'torrette −50%',fam:{tur:.5},op:['turh']},
 sky:   {n:'Cieli puliti',ic:'🌤️',s:1,d:'niente jet né kamikaze (all’aperto)',fam:{fly:0},op:['air']},
 pop:   {n:'Popolazione amica',ic:'🏘️',s:1,d:'niente infiltrati né guardie travestite',fam:{hum:0},op:['spy']},
 dry:   {n:'Arsenale a secco',ic:'🪫',s:1,d:'blindati e torrette −50%',fam:{apc:.5,tur:.5}},
 orb:   {n:'Supporto orbitale',ic:'🛰️',s:1,d:'un attacco nucleare ricaricabile per ogni giocatore (tasto Supporto)',orb:1},
 rinf:  {n:'Rinforzi nemici',ic:'📈',s:0,d:'nemici +20%',en:.2,op:['disp','panic']},
 amb:   {n:'Imboscate',ic:'🎯',s:0,d:'una pattuglia in agguato in più dopo ogni obiettivo',pat:1,op:['road']},
 air:   {n:'Superiorità aerea',ic:'✈️',s:0,d:'jet e kamikaze ×2 (all’aperto)',fam:{fly:2},op:['sky']},
 turh:  {n:'Torrette rinforzate',ic:'🗼',s:0,d:'torrette +50%',fam:{tur:1.5},op:['turoff']},
 asl:   {n:'Truppe d’assalto',ic:'⚔️',s:0,d:'swordman e blindati ×2',fam:{swd:2,apc:2}},
 spy:   {n:'Infiltrati ovunque',ic:'🕵️',s:0,d:'infiltrati e guardie travestite ×2',fam:{hum:2},op:['pop']},
 nosup: {n:'Nessun rifornimento',ic:'🚫',s:0,d:'nessuna armeria oltre a quella della base',arm:-9,op:['sup']},
 bomb:  {n:'Bombardamento',ic:'💥',s:0,d:'salve di artiglieria vicino ai giocatori (all’aperto)',bomb:1},
 hunt:  {n:'Cacciatore',ic:'🐺',s:0,d:'un veterano nemico vi dà la caccia',hunt:1}};

// ====================================================================================================
// MISSIONI: bonus se vinta (w), malus se persa (l), emergenza innescata dalla sconfitta (t) · [effetto, capitoli] (-1 = permanente) · '-id' = toglie l'effetto
// ====================================================================================================
const CMIS={
 0:{w:[['disp',2]],l:[['rinf',1]]},                 // Sterminio
 1:{w:[['sup',2]],l:[['nosup',1]]},                 // Scorta convoglio
 2:{w:[['rec',2]],l:[['amb',1]],t:'pris'},          // Estrazione VIP
 3:{w:[['turoff',2]],l:[['turh',1]]},               // Sabotaggio
 4:{w:[['panic',2]],l:[['asl',2]],t:'champ'},       // Caccia al VIP
 5:{w:[['ally',2]],l:[['amb',1]],t:'cnt'},          // Conquista avamposto
 6:{w:[['disp',3]],l:[['rinf',2]]},                 // Sabotaggio nucleare
 7:{w:[['orb',-1]],l:[['air',2]]},                  // Ruba la nave spaziale
 8:{w:[['ally',3]],l:[['spy',2]]},                  // Guardia di sicurezza
 9:{w:[['disp',2]],l:[['nosup',2]]},                // Difesa della base
 10:{w:[['rec',2]],l:[['amb',1]],t:'pris'},         // Ricerca e recupero
 11:{w:[['sup',3]],l:[['bomb',2]]},                 // Affonda la flotta
 12:{w:[['road',2]],l:[['asl',2]]},                 // Ruba la tecnologia
 13:{w:[['ally',2]],l:[['nosup',1]]},               // Evasione
 14:{w:[['pop',3]],l:[['spy',2]]},                  // Le talpe
 15:{w:[['rec',3]],l:[['amb',2]]},                  // Infiltrazione
 16:{w:[['panic',2],'-hunt'],l:[['hunt',3]]},       // Asso
 17:{w:[],l:[]},                                    // Arma biologica (solo finale: nessun effetto dopo)
 18:{w:[],l:[]}};                                   // Superarma (solo finale)

// ====================================================================================================
// PIANO DEL COMANDANTE: CAMP_THR_N minacce estratte dal seed; se nessun arco le sventa entro CAMP_THR_DL capitoli, scattano
// fx = effetto permanente quando scatta · fin = finale che si aggiunge · arc = archi che la sventano (pre: archi che li rendono possibili, vedi CARC.req)
// ====================================================================================================
const CTHR={
 orbit: {n:'Ponte orbitale',ic:'🛰️',d:'dalla stazione in orbita scendono rinforzi senza sosta',fx:'rinf',arc:['stars']},
 weapon:{n:'Superarma',ic:'☢️',d:'un cannone a energia in costruzione nello spazio: se nessuno lo ferma, il finale si combatte lì',fin:'zero',arc:['abyss','mine']},
 fleet: {n:'Flotta d’invasione',ic:'⚓',d:'la flotta prende la costa e bombarda le nostre posizioni',fx:'bomb',arc:['navy']},
 spies: {n:'Rete di spie',ic:'🕵️',d:'spie e guardie travestite in ogni città',fx:'spy',arc:['mole']},
 champ: {n:'Il campione',ic:'🐺',d:'l’asso del comandante vi dà la caccia in ogni missione',fx:'hunt',arc:['champ']},
 bio:   {n:'Arma biologica',ic:'🧬',d:'un alveare alieno pronto a divorare la regione: se resta, il finale è in città contro un’orda più grande',fin:'bioC',arc:['cont']}};   // sventata: finale su Tritone (bioN) · scattata: finale in città (bioC)

// ====================================================================================================
// ARCHI: 2-3 passi, poi si torna al filone principale · k: thr (sventa una minaccia) · opp (opportunità) · emg (emergenza, la innesca una sconfitta)
// steps: {m missione, th ambiente (indice di THEMES), v variante della missione, b briefing, lose malus se fallisce proprio a questo passo}
// win / lose = effetti alla fine dell'arco · ign = effetti se l'emergenza viene ignorata · req(h) = quando è disponibile · pre = archi che servono prima
// ====================================================================================================
const CARC={
 sky:{n:'Cieli puliti',k:'opp',win:[['sky',3]],lose:[['air',2]],steps:[
  {m:15,th:9,b:'I jet di {cmd} decollano da hangar che non compaiono su nessuna mappa. I piani di volo sono custoditi nel comando dell’aviazione, dentro una base militare sotterranea: entra senza farti vedere e copiali. Al primo sparo partirà la cancellazione.'},
  {m:3,th:0,v:'hangar',b:'Grazie ai piani di volo sappiamo dove dormono i jet di {cmd}: negli hangar dell’aeroporto. Radili al suolo e per un po’ il cielo sarà soltanto nostro.'}]},
 mole:{n:'La talpa',k:'thr',win:[['pop',3],['rec',2]],lose:[['spy',3]],ign:[['spy',2]],steps:[
  {m:14,th:0,b:'{Cmd} conosce le nostre mosse prima ancora che le facciamo: qualcuno fra i civili della nostra zona gli passa informazioni. Osserva come si muove la gente, riconosci le talpe ed eliminale senza fare una strage di innocenti.'},
  {m:4,th:0,b:'Le talpe riferivano a un ufficiale di {cmd}, il loro contatto: si sposta fra le città sotto scorta pesante. Trovalo ed eliminalo, e la rete di spie morirà con lui.'}]},
 navy:{n:'Il ponte navale',k:'thr',win:[['sup',-1]],lose:[['bomb',2]],steps:[
  {m:11,th:0,b:'La flotta d’invasione di {cmd} si raduna lungo la costa: tre navi da guerra coprono gli sbarchi e cannoneggiano le nostre posizioni. Raggiungi la costa e affondale tutte e tre.'},
  {m:3,th:11,b:'L’ammiraglia di {cmd} è sfuggita all’attacco e ora fa rotta verso i rinforzi. Siamo riusciti ad abbordarla: sabota dall’interno le strutture vitali della nave e torna alla scialuppa.'},
  {m:1,th:0,v:'porto',lose:[['nosup',2]],b:'La rotta è libera: le navi alleate hanno sbarcato armi e munizioni al porto. Scorta il convoglio dal porto fino al nostro avamposto e il mare sarà la nostra via di rifornimento.'}]},
 stars:{n:'Verso le stelle',k:'thr',win:[['disp',2]],lose:[['air',2]],steps:[
  {m:7,th:0,b:'I rinforzi di {cmd} scendono da una stazione in orbita, irraggiungibile da terra. Per arrivarci serve una nave spaziale, e il nemico ne ha una ferma in cantiere: conquista la centrale e il cantiere, poi imbarcati e decolla.'},
  {m:10,th:8,b:'Con la nave rubata abbiamo raggiunto l’orbita. Sulla stazione orbitale di {cmd} sono prigionieri alcuni dei nostri piloti, caduti negli ultimi mesi: trovali fra le piattaforme e riportali a bordo.'},
  {m:3,th:10,b:'I piloti liberati sanno dove sono i relè che guidano i rinforzi verso il pianeta: nel cuore della stazione spaziale. Distruggili e il ponte orbitale di {cmd} crollerà.'}]},
 mine:{n:'La miniera',k:'thr',req:h=>h.has('ship'),pre:['stars'],win:[['dry',3]],lose:[['asl',2]],steps:[
  {m:12,th:0,b:'{Cmd} sta costruendo una superarma con una tecnologia che ancora non capiamo. Un suo veicolo ne trasporta un componente verso la base primaria: intercettalo e riportalo intatto.'},
  {m:3,th:6,b:'Il componente rubato parla chiaro: la superarma si carica con un cristallo estratto su Tritone. La nave spaziale ci porta alla miniera: distruggi gli impianti di estrazione.'},
  {m:15,th:13,b:'Senza nuovi cristalli la superarma resta a secco, ma un ultimo carico è già partito. I registri della miniera dicono dove è stato spedito: entra nelle gallerie e copiali senza farti scoprire, e il cannone non sparerà mai.'}]},
 abyss:{n:'Abissi',k:'thr',req:h=>h.has('navy'),pre:['navy'],win:[['disp',3]],lose:[['rinf',2]],steps:[
  {m:10,th:7,b:'I relitti della flotta di {cmd} hanno rivelato una base sottomarina. Alcuni nostri equipaggi sono finiti sul fondale durante la battaglia e lanciano ancora segnali: trovali e riportali in superficie.'},
  {m:15,th:12,b:'I superstiti hanno visto i sottomarini di {cmd} fare la spola con la base. Infiltrati in uno di questi e ruba i codici d’accesso, senza farti scoprire.'},
  {m:6,th:4,b:'Con i codici siamo dentro la base sottomarina: è qui che {cmd} produce l’energia per la sua superarma. Conquista il reattore, innesca la detonazione e raggiungi l’estrazione prima che il mare diventi bollente.'}]},
 champ:{n:'Il campione',k:'thr',req:h=>h.has('ship'),pre:['stars'],win:[['panic',2],'-hunt'],lose:[['hunt',3]],ign:[['hunt',2]],steps:[
  {m:10,th:0,b:'L’asso di {cmd} ha abbattuto i nostri piloti uno dopo l’altro. Qualcuno è sopravvissuto: recupera i superstiti, conoscono le sue tattiche meglio di chiunque altro.'},
  {m:16,th:5,b:'I superstiti sanno dove si addestra l’élite di {cmd}: sul poligono della base marziana. Vai su Marte e chiudi i conti con l’asso e i suoi veterani.'}]},
 cnt:{n:'Contrattacco',k:'emg',win:[['ally',2],['disp',2]],lose:[['rinf',2],['nosup',1]],ign:[['nosup',1]],steps:[
  {m:9,th:0,b:'Il nemico ha respinto il nostro assalto e ora contrattacca con tutto ciò che ha: la nostra base è il suo bersaglio. Difendi l’edificio principale e rimpiazza le torrette distrutte.'},
  {m:0,th:0,b:'Abbiamo retto l’urto, ora tocca a noi. Il settore da cui è partito il contrattacco va ripulito: stermina ogni nemico e ogni caserma, così {cmd} ci penserà due volte prima di riprovarci.'}]},
 pris:{n:'Prigionieri',k:'emg',win:[['ally',3]],lose:[['amb',2]],ign:[['amb',1]],steps:[
  {m:15,th:2,b:'{Cmd} ha catturato alcuni dei nostri e li tiene in una prigione segreta. Le tracce portano a una megastruttura: entra senza farti vedere e trova i registri della prigione.'},
  {m:13,th:9,b:'La prigione è in una base militare sotterranea. Andiamo a prenderli… anche se qualcosa mi dice che ci stanno aspettando.'}]},
 summit:{n:'Il vertice',k:'opp',win:[['ally',4],['sup',2]],lose:[['spy',2]],steps:[
  {m:8,th:0,b:'Dieci delegati delle regioni vicine si riuniscono in segreto per decidere se sostenere la resistenza. L’edificio del vertice è nel nostro territorio, ma {cmd} non si lascerà sfuggire l’occasione: proteggi i delegati.'},
  {m:1,th:0,b:'Il vertice ha deciso: le regioni alleate ci mandano armi e uomini. Scorta il loro convoglio fino all’avamposto, il nemico farà di tutto per fermarlo.'}]},
 cont:{n:'Il contagio',k:'thr',req:h=>h.has('ship'),pre:['stars'],win:[['disp',2]],lose:[['rinf',2]],steps:[   // sventa l'Arma biologica: il finale va su Tritone, contro un'orda ridotta
  {m:12,th:0,b:'Un convoglio di {cmd} trasporta qualcosa che i suoi uomini maneggiano con le tute stagne: un campione biologico. Intercetta il veicolo e riporta il campione intatto, prima che sparisca nei suoi laboratori.'},
  {m:15,th:10,b:'Il campione è vivo, e non viene da questo mondo: {cmd} sta allevando creature aliene. I dati del programma sono custoditi nella sua stazione spaziale: entra senza farti vedere e copiali prima che li cancellino.'},
  {m:10,th:6,b:'I dati parlano chiaro: l’alveare cresce su Tritone. Alcuni scienziati sono fuggiti dal laboratorio e le loro capsule trasmettono ancora fra i ghiacci. Riportali indietro: sanno come colpire l’alveare prima che sia pronto.'}]}};

// ====================================================================================================
// FRONTI: gruppi di ambienti che si aprono con la storia · th = ambienti (indici di THEMES) · fl = flag che apre il fronte (assente = aperto dall'atto 2)
// ====================================================================================================
const CFRO={
 terra: {n:'Sotterraneo',ic:'⛏️',th:[9,2,13]},
 mare:  {n:'Mare',ic:'🌊',th:[11,7,12,4],fl:'navy'},
 spazio:{n:'Spazio',ic:'🚀',th:[8,10,5,6],fl:'ship'}};
const campFrOf=th=>Object.keys(CFRO).find(k=>CFRO[k].th.includes(th))||null;   // fronte di un ambiente (null = città o ambienti dei soli finali)
// luoghi dei fronti: d = dove (sostituisce {dove} nei testi) · b = perché siamo lì (prima frase del briefing delle missioni libere)
const CLUO={
 1: {d:'sulla Luna',b:''},   // solo finale (Il giorno zero)
 9: {d:'nella base militare sotterranea',b:'Le caserme in superficie erano solo una facciata: il grosso delle forze di {cmd} è sottoterra, in una base militare che non compare su nessuna mappa. Abbiamo trovato un ingresso.'},
 2: {d:'nella megastruttura',b:'Sotto la regione {cmd} ha costruito un’intera megastruttura: magazzini, alloggi e officine che nessuno aveva mai visto. Ora sappiamo come entrarci.'},
 13:{d:'nella miniera',b:'I convogli di {cmd} sparivano ogni notte dentro una montagna: abbiamo scoperto l’ingresso della miniera che alimenta la sua macchina da guerra.'},
 11:{d:'a bordo della nave',b:'Affondata la flotta, una nave di {cmd} tenta ancora di forzare il blocco. L’abbiamo raggiunta al largo e siamo riusciti ad abbordarla.'},
 7: {d:'sul fondale marino',b:'Con la flotta nemica a fondo possiamo finalmente scendere sotto il mare: sul fondale {cmd} nasconde installazioni che quelle navi avevano il compito di proteggere.'},
 12:{d:'a bordo del sottomarino',b:'Senza flotta, {cmd} muove uomini e ordini sott’acqua. Uno dei suoi sottomarini è emerso per un’avaria e ne abbiamo approfittato per salire a bordo.'},
 4: {d:'nella base sottomarina',b:'I nostri sonar ora lavorano indisturbati e hanno trovato una base sottomarina di {cmd}, ancora in piena attività. Entriamo dal bacino di attracco.'},
 8: {d:'sulla stazione orbitale',b:'La nave che abbiamo rubato ci ha portati in orbita: dalle piattaforme di questa stazione {cmd} sorveglia tutta la regione.'},
 10:{d:'nella stazione spaziale',b:'I codici della nave rubata aprono ancora i portelli di {cmd}: siamo attraccati alla sua stazione spaziale prima che se ne accorgano.'},
 5: {d:'nella base marziana',b:'Nel computer di bordo della nave rubata c’era una rotta per Marte: è là che {cmd} addestra le truppe e accumula riserve, convinto di essere fuori dalla nostra portata.'},
 6: {d:'su Tritone',b:'Le rotte registrate sulla nave rubata portano fino a Tritone: fra i ghiacci {cmd} estrae le risorse che tengono in piedi la sua guerra.'}};
// missioni libere sui fronti: t = briefing · no = ambienti esclusi (non adatti alla missione). Le missioni che mancano qui si giocano solo in città
const CFRT={
 0: {t:'{Cmd} è convinto che {dove} i suoi uomini siano intoccabili. Stermina ogni nemico e distruggi i punti da cui arrivano i rinforzi: non deve restargli un solo posto sicuro.'},
 2: {t:'{Vip} ha raccolto informazioni vitali ma è in trappola {dove}, e da qui non si esce senza aiuto. Raggiungi l’edificio segnalato e fai da scorta fino all’estrazione. Ci serve in vita, possibilmente.'},
 3: {t:'Tre impianti fanno funzionare tutto quello che {cmd} tiene {dove}. Distruggili tutti e le sue difese ne risentiranno ovunque, anche in superficie.',no:[12]},
 4: {t:'{Cmd} è qui di persona per ispezionare le sue truppe: i rapporti lo collocano {dove}, con una scorta pesante. Trovalo ed eliminalo prima che riparta.'},
 5: {t:'Non basta passare di qui: dobbiamo restarci. Occupa i due punti strategici {dove} e respingi i contrattacchi finché non sono in sicurezza.'},
 6: {t:'L’energia arriva da un reattore, e un reattore può sempre esplodere. Conquista il sito {dove}, innesca la detonazione e raggiungi l’estrazione prima che non resti più niente da cui scappare.'},
 10:{t:'La prima squadra mandata in avanscoperta è precipitata {dove}: tre capsule di salvataggio trasmettono ancora. Trova il relitto e riporta indietro i superstiti.',no:[9,2,13,11,12,4,10]},
 13:{t:'Alcuni dei nostri sono rinchiusi {dove}. Temiamo che {cmd} ci stia aspettando: se ci catturano fuggi alla prima occasione, raggiungi un’armeria, distruggi la prigione e vai all’estrazione.'},
 15:{t:'Qui {cmd} conserva dati che non affiderebbe a nessuna trasmissione. Raggiungi il terminale {dove} senza farti vedere: al primo colpo partirà la cancellazione e avrai solo '+INF_T+' secondi.'},
 16:{t:'{Cmd} ha affidato questo posto al suo asso e ai suoi veterani. Sono loro a montare la guardia {dove}: trovali ed eliminali tutti, prima che vi trovino loro.'}};
const campFrOk=(m,th)=>!th||!!CFRT[m]&&!(CFRT[m].no||[]).includes(th)&&(!MIS[m].th||MIS[m].th.includes(th));   // la missione libera m può stare nell'ambiente th (0 = città: sempre)
const campDove=(s,th)=>String(s||'').replace(/\{dove\}/g,(CLUO[th|0]||{d:'nel settore'}).d);

// ====================================================================================================
// FINALI (ultimo capitolo: tre carte fra quelli disponibili) · req(h) · b briefing (bv varianti per flag) · fw / fl epilogo di vittoria / sconfitta
// ====================================================================================================
const CFIN={
 zero:{n:'Il giorno zero',m:18,th:1,ths:[1,8],req:h=>h.thr('weapon')==2,d:'la superarma è pronta {dove}: due generatori, uno scudo e pochi minuti per fermarla',
  b:'La superarma di {cmd} è pronta: un cannone a energia montato {dove} e puntato su di noi, chiuso in un forte e protetto da uno scudo inviolabile. Lo alimentano due generatori: distruggili e lo scudo cadrà. Ma appena salterà il primo, {cmd} darà l’ordine di fuoco e avrai '+Math.round(SA_T/60)+' minuti per abbattere il cannone. Non ci saranno altre occasioni.',
  bv:[['cmd','{Cmd} è caduto, ma la sua superarma è pronta e i suoi ufficiali vogliono usarla: un cannone a energia montato {dove} e puntato su di noi, chiuso in un forte e protetto da uno scudo inviolabile. Lo alimentano due generatori: distruggili e lo scudo cadrà. Ma appena salterà il primo daranno l’ordine di fuoco e avrai '+Math.round(SA_T/60)+' minuti per abbattere il cannone. Non ci saranno altre occasioni.']],
  fw:'Sulla Luna restano un forte in rovina e un cannone spezzato: la superarma di {cmd} non sparerà più. Senza la sua arma finale il nemico si arrende: la guerra è vinta, e la Luna ha un cratere in più.',
  fwT:{8:'Sulla stazione orbitale restano un forte in rovina e un cannone spezzato: la superarma di {cmd} non sparerà più. Senza la sua arma finale il nemico si arrende: la guerra è vinta, e in orbita c’è qualche rottame in più.'},   // ths: ambienti fra cui si estrae a sorte (Luna, stazione orbitale) · {dove}: vedi CLUO · fwT: vittoria per ambiente
  fl:'La superarma ha fatto fuoco e il primo colpo è andato a segno. Il prossimo toccherà alle nostre città: la resistenza non può più fermare il nemico, la guerra è persa.'},
 board:{n:'Abbordaggio',m:4,th:3,req:h=>h.has('ship'),d:'il comandante fugge sulla sua ammiraglia',
  b:'{Cmd} ha capito che la guerra è perduta e fugge sulla sua astronave ammiraglia. Con la nave che gli abbiamo rubato possiamo raggiungerla: abbordala, trovalo fra i ponti e chiudi la partita.',
  bv:[['cmd','Il successore di {cmd} fugge sull’astronave ammiraglia con gli ultimi ufficiali. Con la nave rubata possiamo raggiungerla: abbordala, trovalo fra i ponti e chiudi la partita.']],
  fw:'L’ammiraglia è nostra e il comando nemico è stato decapitato in orbita. Senza capi né via di fuga, il nemico si arrende: la guerra è vinta.',
  fl:'L’ammiraglia è sfuggita e il nemico si riorganizza nello spazio. Tornerà, più forte di prima, e noi non avremo più le forze per fermarlo.'},
 def:{n:'L’ultima difesa',m:9,th:0,req:h=>h.lost>=2||h.has('baseLost'),d:'il nemico tenta il colpo decisivo',
  b:'Le nostre forze sono allo stremo e {cmd} lo sa: tutto il suo esercito marcia sulla nostra ultima base. Difendila ad ogni costo, rimpiazza le torrette distrutte e resisti fino all’ultimo.',
  fw:'L’ultima ondata si è infranta sulle nostre difese: {cmd} ha bruciato le sue ultime forze e ora non ha più un esercito. La guerra è vinta, contro ogni pronostico.',
  fl:'L’ultima base è caduta. La resistenza non esiste più e la regione appartiene a {cmd}.'},
 last:{n:'Ultima resistenza',m:0,th:0,req:()=>true,d:'le ultime forze del nemico',
  b:'Il nemico ha ritirato ogni forza rimasta nel settore: è la sua ultima resistenza, non ha più riserve né rinforzi. Stermina ogni nemico e distruggi le caserme: quando l’ultimo soldato cade, la guerra è vinta.',
  bv:[['cmd','Senza {cmd} il comando nemico è allo sbando, ma i suoi ultimi soldati si sono asserragliati nel settore. Stermina ogni nemico e distruggi le caserme: quando l’ultimo soldato cade, la guerra è vinta.']],
  fw:'Non resta un solo soldato nemico nel settore: l’ultima resistenza è stata spezzata e le caserme sono macerie. Il nemico non ha più un esercito, la guerra è vinta.',
  fl:'L’ultima resistenza nemica ha tenuto: i suoi soldati hanno respinto i nostri attacchi e ora hanno le forze per riprendersi la regione. È finita.'},
 bioN:{n:'L’alveare di Tritone',m:17,th:6,en:-.3,req:h=>h.thr('bio')==1,d:'colpisci l’alveare prima che sia pronto (nemici −30%)',   // en: alieni ±% del finale (al posto degli altri effetti sul numero dei nemici)
  b:'Grazie agli scienziati sappiamo dove {cmd} nasconde l’alveare: fra i ghiacci di Tritone, ancora immaturo. Atterra nel cratere, abbatti l’asteroide e stermina le creature prima che siano abbastanza da invadere la regione.',
  fw:'L’alveare di Tritone è un cumulo di macerie e le sue creature non vedranno mai la nostra regione. Senza la sua ultima arma {cmd} non ha più niente da opporre: la guerra è vinta.',
  fl:'L’alveare è sopravvissuto e presto le sue creature scenderanno sulla regione. Non abbiamo più nulla con cui fermarle: {cmd} ha vinto la guerra.'},
 bioC:{n:'Il contagio',m:17,th:0,en:.3,req:h=>h.thr('bio')==2,d:'l’alveare alieno è caduto sulla regione (nemici +30%)',
  b:'Non l’abbiamo fermato in tempo: {cmd} ha liberato l’alveare sulla regione. L’asteroide è precipitato vicino alla città e le sue creature divorano tutto quello che incontrano. Abbattilo e stermina l’orda, o non resterà più niente da liberare.',
  fw:'L’ultima creatura è caduta fra le macerie dell’alveare. La regione è devastata ma libera, e l’arma più crudele di {cmd} gli si è rivoltata contro: la guerra è vinta.',
  fl:'L’orda ha travolto le nostre ultime difese. Della regione restano solo rovine e creature affamate: nessuno ha vinto questa guerra.'},
 hq:{n:'Assalto al comando',m:4,th:9,thBy:{terra:9,mare:4,spazio:10},req:()=>true,d:'il comandante in persona, nel suo covo',   // thBy: covo secondo l'ultimo fronte giocato (th = nessun fronte)
  b:'Non ha più dove scappare: {cmd} si è asserragliato {dove} con le ultime forze e i suoi uomini migliori. Entra nel suo covo, trovalo ed eliminalo: senza di lui il nemico crollerà.',
  bv:[['cmd','Il successore di {cmd} si è asserragliato {dove} con le ultime forze. Entra nel suo covo, trovalo ed eliminalo: senza un altro capo il nemico crollerà.']],
  fw:'Il comandante nemico è caduto davanti ai suoi soldati, che ora gettano le armi. La guerra è vinta.',
  fl:'Il comandante nemico è sfuggito ancora una volta e le sue truppe hanno ripreso coraggio. La resistenza non ha più la forza di continuare.'}};
const CFIN_ORD=['bioN','bioC','zero','board','def','last','hq'];   // priorità delle carte del finale

// ====================================================================================================
// EFFETTI: aggiunta, scadenza, manopole
// ====================================================================================================
const campLive=()=>!!(CAMP.on&&G.mode!=1&&!G.tut);
const fxHas=id=>CAMP.fx.some(f=>f[0]===id);
function fxDel(id){const C=CAMP,n=C.fx.length;C.fx=C.fx.filter(f=>f[0]!==id);if(C.fx.length!==n)C.fxv++}
function fxAdd(id,d,log){const C=CAMP,E=CFX[id];if(!E)return;
 for(let i=C.fx.length-1;i>=0;i--){const f=C.fx[i],F=CFX[f[0]];if(f[1]<0||f[0]===id)continue;   // gli opposti permanenti restano (gli effetti si sommano)
  if((E.op||[]).includes(f[0])||(F&&(F.op||[]).includes(id))){C.fx.splice(i,1);if(log)log.push(['x',f[0]])}}
 const f=C.fx.find(q=>q[0]===id);if(f){if(f[1]>=0&&(d<0||d>f[1]))f[1]=d}else C.fx.push([id,d]);   // stesso effetto: vale la durata più lunga
 C.fxv++;if(log)log.push(['+',id,d])}
function fxApply(L,log){for(const e of L||[]){if(typeof e=='string'){if(e[0]=='-'&&fxHas(e.slice(1))){fxDel(e.slice(1));if(log)log.push(['-',e.slice(1)])}continue}fxAdd(e[0],e[1],log)}}
function fxTick(){const C=CAMP;for(const f of C.fx)if(f[1]>0)f[1]--;C.fx=C.fx.filter(f=>f[1]!==0);C.fxv++}   // a fine capitolo: gli effetti appena usati scalano di 1
let _cm=null;
function campMods(){const C=CAMP;if(_cm&&_cm.v===C.fxv)return _cm;
 const o={v:C.fxv,en:0,fam:{fly:1,tur:1,snp:1,swd:1,apc:1,hum:1},famOn:0,pat:0,noPat:0,arm:0,noArm:0,ally:0,rec:0,orb:0,bomb:0,hunt:0};
 for(const[id]of C.fx){const E=CFX[id];if(!E)continue;if(E.en)o.en+=E.en;if(E.fam)for(const k in E.fam){o.fam[k]*=E.fam[k];o.famOn=1}
  if(E.pat){if(E.pat<=-9)o.noPat=1;else o.pat+=E.pat}if(E.arm){if(E.arm<=-9)o.noArm=1;else o.arm+=E.arm}
  if(E.ally)o.ally=Math.max(o.ally,E.ally);if(E.rec)o.rec=1;if(E.orb)o.orb=1;if(E.bomb)o.bomb=1;if(E.hunt)o.hunt=1}
 o.en=clamp(o.en,-CAMP_EN_MAX,CAMP_EN_MAX);for(const k in o.fam)o.fam[k]=clamp(o.fam[k],0,2);
 return _cm=o}
// manopole (fuori dalla campagna restituiscono sempre il valore di partenza)
function campN(n,fam){if(!campLive())return n;const K=campMods();return Math.max(0,Math.round(n*(1+K.en)*(fam?K.fam[fam]:1)))}   // numero di nemici (fam: famiglia, vedi CFX)
const campFam=()=>{if(!campLive())return null;const K=campMods();return K.famOn?K.fam:null};                                    // pesi delle famiglie per ondate e caserme
function campPat(n){if(!campLive())return n;const K=campMods();return K.noPat?0:Math.max(0,n+K.pat)}                            // pattuglie in agguato dopo un obiettivo
function campArmD(){if(!campLive())return 0;const K=campMods();return K.noArm?-N_ARM:K.arm}                                       // armerie in più (o in meno) oltre a N_ARM
const campRecOn=()=>campLive()&&!!campMods().rec&&G.t<CAMP_REC_T;                                                                // Ricognizione in corso
const misVar=()=>campLive()&&CAMP.cur&&CAMP.cur.v||'';                                                                           // variante della missione chiesta dalla carta

// ====================================================================================================
// IN PARTITA: alleati e cacciatore all'avvio (host), bombardamento, supporto orbitale (ogni giocatore), HUD
// ====================================================================================================
const CRT={orb:0,bt:0,hu:null,ht:0,ha:0};   // orb = attacchi orbitali rimasti al giocatore locale · bt = prossima salva · hu = cacciatore · ht = prossimo aggiornamento della caccia
function campSpawn(){CRT.hu=null;CRT.ht=0;CRT.ha=0;CRT.bt=CAMP_BOMB_T0;if(!campLive())return;const K=campMods();   // host, a ogni nuova mappa (dopo populate e missionSpawn)
 if(K.ally){const ids=[P.id,...Object.keys(others).map(Number)];   // mech alleati divisi fra i giocatori presenti: ognuno segue il suo (come i prigionieri liberati, non occupano i posti dell'upgrade Wingman)
  for(let i=0,tr=0;i<K.ally&&tr<200;tr++){const a=Math.random()*TAU,d=rnd(60,150)*US,x=START[0]+Math.cos(a)*d,y=START[1]+Math.sin(a)*d;
   if(x<60||y<60||x>WW-60||y>WH-60||inWater(x,y,20)||!clearAt(x,y,22))continue;const w=spawnWingman(ids[i%ids.length],x,y,a);w.pri=1;w.ms=1;i++}}   // ms: non tolgono posti ai rinforzi delle caserme
 if(K.hunt&&G.mt!==16&&!Mi().alien){let c=null;   // cacciatore: un veterano come quelli dell'Asso (nella missione Asso c'è già la sua squadra)
  for(let t=0;t<800&&!c;t++){const[x,y]=landXY(Math.random,500,300,300);if(dSt({x,y})>OBJ_MIN&&clearAt(x,y,30)&&!nav[ncell(x,y)])c=[x,y]}
  if(c){const u=mkUnit(UK_MECH,c[0],c[1],GID++);u.ms=1;botLoadout(u,ACE_UPS);u.hp=u.mhp=ACE_HP;u.mi=Math.random()*GRUNT_MODELS.length|0;u.ace=2;u.revive=[0];
   u.name='CACCIATORE '+ACE_NAMES[Math.random()*ACE_NAMES.length|0].toUpperCase();CRT.hu=u;CRT.ht=CAMP_HUNT_T0}}}
function campTick(dt,pl){if(!campLive()||G.over)return;const K=campMods(),u=CRT.hu;
 if(u&&!u.dead&&u.hp>0){CRT.ht-=dt;if(CRT.ht<=0){CRT.ht=ACE_HUNT_T;const p=aceAim([u],pl);if(p)aceGo([u],p[0],p[1]);if(!CRT.ha){CRT.ha=1;announce(campT('Il cacciatore di {cmd} è sulle vostre tracce!'))}}}
 if(K.bomb&&!M.hi&&!MS.ex&&!Mi().alien){CRT.bt-=dt;if(CRT.bt<=0){CRT.bt=rnd(CAMP_BOMB_T[0],CAMP_BOMB_T[1]);campBomb(pl)}}}
// salva di artiglieria: colpi fermi sul bersaglio (il cerchio rosso è il preavviso), poi esplodono · stessi colpi su tutti i client (vengono dall'host)
function campBomb(pl){const L=pl.filter(q=>q.hp>0);if(!L.length)return;const q=L[Math.random()*L.length|0];
 for(let i=0;i<CAMP_BOMB_N;i++){const a=Math.random()*TAU,d=rnd(40,CAMP_BOMB_R),x=clamp(q.x+Math.cos(a)*d,40,WW-40),y=clamp(q.y+Math.sin(a)*d,40,WH-40);
  const b=mkBullet(W_RKT,x,y,0,CAMP_BOMB_DLY+i*.35,ART_O,1,2,1e-6);b.dmg=CAMP_BOMB_DMG;addBullet(b,true)}   // fly 1 e strato 2: in volo non tocca niente · velocità quasi zero
 announce('Bombardamento in arrivo: allontanati dai cerchi rossi!')}
function campArtDraw(b){const k=clamp(1-b.life/CAMP_BOMB_DLY,0,1),pu=.5+.5*Math.sin(performance.now()/90),r=b.ex||40;ctx.save();
 ctx.strokeStyle='rgba(255,60,40,'+(.5+.4*pu)+')';ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(b.x,b.y,r,0,TAU);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle='rgba(255,60,40,'+(.08+.2*k)+')';ctx.beginPath();ctx.arc(b.x,b.y,r*k,0,TAU);ctx.fill();ctx.restore()}
// supporto orbitale: un attacco nucleare per missione sul punto mirato (stessa bomba dell'arma Attacco nucleare)
const campOrbReady=()=>campLive()&&!!campMods().orb&&G.t>=CRT.orb&&!G.over&&!G.ext&&P.hp>0;   // CRT.orb = istante (G.t) in cui torna pronto
function campOrb(){if(!campLive()||!campMods().orb||G.over||G.ext||P.hp<=0)return;
 if(G.t<CRT.orb){say('Supporto orbitale in ricarica ('+Math.ceil(CRT.orb-G.t)+' s)');return}
 const x=clamp(mx/zoom+camX,40,WW-40),y=clamp(my/zoom+camY,40,WH-40);CRT.orb=G.t+WEAPONS[W_NUK].reload;say('Supporto orbitale: attacco nucleare in arrivo!');   // stessa ricarica della Granata nucleare
 if(NET.on&&!NET.host){send(NET.hostConn,{t:'nuk',x,y});return}   // l'host la crea e la rimanda a tutti
 NUKES.push({x,y,t:0,owner:P.id,flash:-1});nukeSnd(x,y);if(NET.on)bcast({t:'nuk',id:P.id,x,y})}
// HUD: effetti attivi sotto il riquadro della missione (verdi i nostri, rossi quelli nemici) e supporto orbitale pronto
function campHud(y){if(!campLive()||!CAMP.fx.length)return;const L=CAMP.fx.filter(f=>CFX[f[0]]).map(f=>[CFX[f[0]].ic+' '+CFX[f[0]].n,CFX[f[0]].s]);
 ctx.save();let fs=12;ctx.font=fs+'px '+UI.F;const gap=14;let tw=L.reduce((s,q)=>s+ctx.measureText(q[0]).width,0)+gap*(L.length-1);
 if(tw>W-40){fs=Math.max(8,Math.floor(fs*(W-40)/tw));ctx.font=fs+'px '+UI.F;tw=L.reduce((s,q)=>s+ctx.measureText(q[0]).width,0)+gap*(L.length-1)}
 uiPanel(W/2-tw/2-10,y,tw+20,fs+8,5);ctx.textAlign='left';let x=W/2-tw/2;
 for(const q of L){ctx.fillStyle=q[1]?UI.ok:'#ff8a8a';ctx.fillText(q[0],x,y+fs+2);x+=ctx.measureText(q[0]).width+gap}
 if(campMods().orb&&!G.over&&!G.ext&&P.hp>0){const rdy=campOrbReady();ctx.textAlign='center';ctx.font='bold 12px '+UI.F;ctx.fillStyle=rdy?'#8fe3ff':'#9aa4aa';
  ctx.fillText(rdy?'🛰️ Supporto orbitale pronto · '+(MOBILE?'pulsante ORB':kbLabel(KEYBIND.sup)):'🛰️ Supporto orbitale in ricarica · '+Math.ceil(CRT.orb-G.t)+' s',W/2,y+fs+24)}
 ctx.restore()}

// ====================================================================================================
// REGISTA: le tre carte del prossimo capitolo
// capitolo 1: tre missioni libere in città · capitolo 3: la svolta (CAMP_DOOR) · poi: archi aperti, fronte (minacce o svolta mancata), emergenza, opportunità,
// missioni libere fino a tre carte (dall'atto 2 anche nei fronti aperti, prima negli ambienti mai visti) · ultimo capitolo: i finali
// card = {role arc|thr|emg|opp|free|fin, m missione, v variante, th ambiente, arc / st arco e passo, fin finale, u upgrade sbloccato, d difficoltà, w meteo, p densità, s seed}
// ====================================================================================================
function campH(){const C=CAMP,last=C.res.length?C.res[C.res.length-1]:null;
 return{has:f=>C.fl.indexOf(f)>=0,lf:!!(last&&!last[1]),last,lost:campLost(C.res),thr:id=>{const t=C.thr.find(q=>q[0]===id);return t?(t[1]==0?0:t[1]):-1}}}   // thr: 0 attiva · 1 sventata · 2 scattata · -1 non in gioco
const arcOpen=id=>CAMP.arc.some(a=>a[0]===id);
const arcDoor=(id,n)=>!!CAMP_DOOR[id]&&n<=CAMP_DOOR_N&&!CAMP.fl.includes(CAMP_DOOR[id]);   // svolta ancora da vincere: si può riprovare
function arcFree(id,n){const A=CARC[id];if(!A||arcOpen(id)||(CAMP.arcD[id]&&!arcDoor(id,n)))return false;if(A.req&&!A.req(campH()))return false;
 if(n+A.steps.length>CAMP.len-1)return false;                                          // non ci sono più abbastanza capitoli per finirlo prima del finale
 return A.steps.every((S,k)=>n+k>=CAMP_ACT[0]||!S.th)}   // atto 1: solo archi i cui passi, finché si è nell'atto 1, restano in città
const arcStart=(id,role)=>{const S=CARC[id].steps[0];return{role,arc:id,st:0,m:S.m,v:S.v||'',th:S.th|0}};
let _cu=null;const campUniv=()=>_cu||(_cu=[...new Set(MIS.filter(Boolean).flatMap(D=>D.unlock||[]))]);   // tutti gli upgrade che la campagna sblocca
function campUnlPick(m,R,taken){const C=CAMP,ok=id=>!C.unl.includes(id)&&!taken.has(id),u0=(MIS[m]&&MIS[m].unlock)||[];   // quello della missione; se è già sbloccato, un altro ancora bloccato
 let u=u0.find(ok);if(!u){const L=campUniv().filter(ok);u=L.length?L[R()*L.length|0]:null}if(u)taken.add(u);return u||null}
function campFree(n,R,ms,th){const C=CAMP,h=campH(),ph=n<2?'open':'dev',used=new Set(C.res.map(r=>r[0])),W={},ok=i=>MIS[i]&&!CAMP_ESCLUSE.includes(i)&&!CAMP_ARC_ONLY.includes(i)&&!ms.has(i)&&campFrOk(i,th);   // missione libera (nell'ambiente th): pesi dir del regista, mai una già giocata
 for(const D of MIS){if(!D||!ok(D.id)||used.has(D.id))continue;const v=D.dir&&D.dir[ph];if(v==null)continue;const w=typeof v=='function'?v(h):v;if(w>0)W[D.id]=w}
 let c=Object.keys(W).map(Number);
 for(const strict of[1,0])if(!c.length)for(let i=0;i<=MIS_N;i++)if(ok(i)&&(!strict||!used.has(i))){c.push(i);W[i]=1}
 if(!c.length)return null;let t=0;for(const k of c)t+=W[k];let x=R()*t;for(const k of c){x-=W[k];if(x<0)return k}return c[c.length-1]}
function campFinals(){const h=campH(),L=CFIN_ORD.filter(id=>id!='hq'&&CFIN[id].req(h));for(const id of['hq','def'])if(L.length<3&&!L.includes(id))L.push(id);   // sempre tre finali: quelli guadagnati, poi i finali di riserva
 while(L.length>3){const i=L.indexOf('def');L.splice(i>=0?i:L.indexOf('hq'),1)}return L}   // il finale "Ultima resistenza" c'è sempre
const campOpenFr=n=>n<CAMP_ACT[0]?[]:Object.keys(CFRO).filter(k=>!CFRO[k].fl||CAMP.fl.includes(CFRO[k].fl));   // fronti aperti
// densità della mappa a rotazione: nessuna si ripete finché non sono state giocate tutte (1..PROFILES.length); le carte di un capitolo sono diverse fra loro finché ce ne sono
function campDens(){const L=CAMP.res.map(r=>r[3]|0).filter(Boolean),N=PROFILES.length,cy=L.slice(L.length-L.length%N),last=L[L.length-1];
 let a=[];for(let i=1;i<=N;i++)if(!cy.includes(i)&&(cy.length||i!==last))a.push(i);return a}   // inizio di un nuovo giro: non quella appena giocata
function campOpts(){const C=CAMP,n=C.res.length,R=rng((C.sd^Math.imul(n+1,0x9E3779B1))>>>0),cards=[],ms=new Set(),taken=new Set(),dens=campDens();let bag=[];
 const nextP=()=>{if(!bag.length)bag=dens.slice();return bag.splice(R()*bag.length|0,1)[0]};
 const push=c=>{const v=R();c.u=c.fin?null:campUnlPick(c.m,R,taken);c.d=clamp(C.d0+(n>=C.len-2?1:0),1,10);c.w=v<.45?0:v<.6?1:v<.72?2:v<.84?3:4;c.p=nextP();c.s=(R()*1e5)|0;cards.push(c);ms.add(c.m)};
 const seenT=new Set(C.res.map(r=>r[2]|0));                                             // ambienti già giocati
 if(n>=C.len-1){const fr=C.res.map(r=>campFrOf(r[2]|0)).filter(Boolean).pop();          // ultimo fronte giocato: decide il covo del comandante
  for(const id of campFinals()){const F=CFIN[id];push({role:'fin',fin:id,m:F.m,th:F.ths?F.ths[rng((C.sd^0x5A17)>>>0)()*F.ths.length|0]:F.thBy&&fr?F.thBy[fr]:F.th,v:''})}return cards}
 for(const a of C.arc){const S=CARC[a[0]].steps[a[1]];push({role:'arc',arc:a[0],st:a[1],m:S.m,v:S.v||'',th:S.th|0})}   // archi aperti: sempre fra le carte
 const room=()=>n>0&&cards.length<3&&C.arc.length<CAMP_OPEN,fresh=id=>arcFree(id,n)&&!cards.some(c=>c.arc===id)&&!ms.has(CARC[id].steps[0].m);
 const doors=Object.keys(CAMP_DOOR).filter(id=>arcDoor(id,n)&&fresh(id)),opn=campOpenFr(n);
 if(n==CAMP_ACT[0]-1){for(const id of doors)if(cards.length<3&&C.arc.length<CAMP_OPEN)push(arcStart(id,'thr'))}   // la svolta: si sceglie quale fronte aprire
 else if(room()){let ids=[];for(const t of C.thr)if(!t[1])for(const a of CTHR[t[0]].arc)if(fresh(a))ids.push(a);   // fronte: un arco che sventa una minaccia ancora attiva (o quello che lo rende possibile)
  if(!ids.length)for(const t of C.thr)if(!t[1])for(const a of CTHR[t[0]].arc)for(const p of CARC[a].pre||[])if(fresh(p))ids.push(p);
  if(n>=CAMP_ACT[0]&&doors.length&&(!ids.length||opn.length<2)){const u=doors.filter(id=>ids.includes(id));ids=u.length?u:doors}   // svolta persa o ignorata: si ripropone (prima quella che serve contro le minacce)
  if(ids.length)push(arcStart(ids[R()*ids.length|0],'thr'))}
 if(room()&&(n<CAMP_ACT[0]||cards.length<2)){const t=C.trg.find(q=>fresh(q[0]));if(t){t[1]=1;push(arcStart(t[0],'emg'))}}   // emergenza innescata da una sconfitta
 if(room()&&(n<CAMP_ACT[0]||cards.length<2&&R()<.5)){const L=Object.keys(CARC).filter(id=>{const t=CARC[id].steps[0].th|0;return CARC[id].k=='opp'&&fresh(id)&&(!t||!seenT.has(t))});if(L.length)push(arcStart(L[R()*L.length|0],'opp'))}   // opportunità: non sempre, e mai in un ambiente già visto
 const resv=new Set(C.arc.flatMap(a=>CARC[a[0]].steps.slice(a[1]).map(S=>S.th|0)));        // ambienti che un arco aperto deve ancora raccontare: alle missioni libere no
 while(cards.length<3){const nw=opn.flatMap(k=>CFRO[k].th).filter(t=>!seenT.has(t)&&!resv.has(t)&&!cards.some(c=>c.th===t));
  let th=0,m=null;if(nw.length&&(cards.some(c=>!c.th)||cards.every(c=>c.role=='arc')||R()<.6)){th=nw[R()*nw.length|0];m=campFree(n,R,ms,th)}   // sui fronti: un ambiente mai visto · la città resta quasi sempre fra le carte
  if(m==null){th=0;m=campFree(n,R,ms,0)}if(m==null)break;push({role:'free',m,th,v:''})}
 return cards}

// ====================================================================================================
// STATO: nuova campagna, scelta della carta, fine capitolo
// ====================================================================================================
function campNew(d0){const C=CAMP;C.on=1;C.done=0;C.ov=0;C.sd=(Math.random()*1e9)|0;C.d0=clamp(d0|0||1,1,10);C.len=CAMP_LEN;
 C.res=[];C.fl=[];C.fx=[];C.fxv++;C.arc=[];C.arcD={};C.trg=[];C.unl=[];C.log=[];C.cur=null;C.sel=0;C.ac=null;C.al=null;   // colori delle AI: li sceglie aiColors() all'avvio del primo capitolo
 const R=rng((C.sd^0x7A11)>>>0);C.thr=Object.keys(CTHR).map(k=>[R(),k]).sort((a,b)=>a[0]-b[0]).slice(0,CAMP_THR_N).map(p=>[p[1],0]);
 C.opts=campOpts();campSave()}
function campChoose(i){const C=CAMP;if(!C.opts||!C.opts.length)return;const c=C.opts[clamp(i|0,0,C.opts.length-1)];
 if(c.arc&&!arcOpen(c.arc)){delete C.arcD[c.arc];C.arc.push([c.arc,c.st|0,0]);const k=C.trg.findIndex(t=>t[0]===c.arc);if(k>=0)C.trg.splice(k,1)}   // carta che apre un arco: da ora è aperto
 C.cur=c;C.opts=null;C.sel=0;campSave()}
function campTrig(id,log){const C=CAMP;if(!CARC[id]||C.arcD[id]||arcOpen(id)||C.trg.some(t=>t[0]===id))return;C.trg.push([id,0]);log.push(['tr',id])}
function arcEnd(id,ok,log,st,idle){const C=CAMP,A=CARC[id];C.arcD[id]=ok?1:2;log.push([ok?'aw':'af',id,idle?1:0]);
 fxApply(ok?A.win:(A.steps[st]&&A.steps[st].lose)||A.lose,log);
 if(ok)for(const t of C.thr)if(t[1]!==1&&CTHR[t[0]].arc.includes(id)){if(t[1]==2&&CTHR[t[0]].fx)fxDel(CTHR[t[0]].fx);t[1]=1;log.push(['tf',t[0]])}}   // sventata (anche in ritardo: l'effetto scattato sparisce)
function campFinish(v){const C=CAMP;if(!C.on||C.done||G.mode==1||G.tut)return;   // solo l'host (o il singolo) arriva qui: finish() è autorevole
 const c=C.cur||{role:'free',m:G.mt},m=G.mt,win=v==2?1:0,fin=C.res.length>=C.len-1,e=campE(m),log=C.log=[];
 C.res.push([m,win,c.th|0,c.p|0]);const fr0=campOpenFr(C.res.length-1);
 if(win&&CAMP_ARC_ONLY.includes(m))C.fl=C.fl.filter(f=>!e.sl.includes(f));                       // svolta riuscita al secondo tentativo: i testi non parlano più del fallimento
 for(const f of win?e.sw:e.sl)if(C.fl.indexOf(f)<0)C.fl.push(f);
 for(const k of campOpenFr(C.res.length))if(!fr0.includes(k))log.push(['fo',k]);                  // nuovo fronte aperto
 fxTick();                                                                                       // gli effetti di questo capitolo scalano
 if(win&&c.u&&!C.unl.includes(c.u)){C.unl.push(c.u);log.push(['u',c.u])}
 const B=CMIS[m]||{};fxApply(win?B.w:B.l,log);                                                   // bonus o malus della missione
 if(!win&&B.t)campTrig(B.t,log);if(!win&&C.res.length>=2&&!C.res[C.res.length-2][1])campTrig('mole',log);   // emergenze: dalla missione persa, o da due sconfitte di fila
 for(let i=C.arc.length-1;i>=0;i--){const a=C.arc[i],A=CARC[a[0]];                               // archi aperti: avanzano, finiscono o restano ignorati
  if(c.arc===a[0]){if(!win){C.arc.splice(i,1);arcEnd(a[0],0,log,a[1])}else if(++a[1]>=A.steps.length){C.arc.splice(i,1);arcEnd(a[0],1,log)}else{a[2]=0;log.push(['as',a[0],a[1]])}}
  else if(++a[2]>=CAMP_IDLE){C.arc.splice(i,1);arcEnd(a[0],0,log,a[1],1)}}
 for(let i=C.trg.length-1;i>=0;i--){const t=C.trg[i];if(t[1]){C.trg.splice(i,1);fxApply(CARC[t[0]].ign,log);log.push(['ig',t[0]])}}   // emergenze offerte e ignorate (una nuova sconfitta può innescarle di nuovo)
 if(C.res.length===CAMP_THR_DL)for(const t of C.thr)if(!t[1]){t[1]=2;const T=CTHR[t[0]];if(T.fx)fxAdd(T.fx,-1,log);log.push(['tz',t[0]])}   // scadenza del piano del comandante
 if(fin)C.done=win?1:2;else if(campLost(C.res)>CAMP_MAXLOST)C.done=2;                            // finale perso o 4ª sconfitta: campagna persa
 C.opts=C.done?null:campOpts();C.sel=0;                                                          // C.cur resta quella appena giocata (serve a chi entra durante il debriefing)
 campSave()}
function campApply(){const C=CAMP;if(!C.cur){if(!C.opts)C.opts=campOpts();campChoose(C.sel|0)}const p=C.cur;
 G.sel=p.m||-1;G.diff=p.d;G.profile=p.p;G.weatherMode=p.w;G.theme=p.th|0;return p.s}   // missione 0 = sterminio = G.sel -1 (G.sel 0 significherebbe "casuale") · ambiente della carta
function campNext(){const C=CAMP;if(C.done)campNew(C.d0);if(C.opts)campChoose(C.sel|0);return campApply()}   // chiamata da restartGame (solo host/singolo): parte la carta selezionata
function campSelect(i){const C=CAMP;if(!C.opts||i<0||i>=C.opts.length||(NET.on&&!NET.host))return;C.sel=i;campRedraw();if(NET.on)bcast({t:'csel',i})}   // l'host sceglie, i client vedono la stessa carta evidenziata
function campBoot(){const sv=$('lobCampSel').value=='1'?campLoad():null;if(sv){campUnpack(sv);CAMP.ov=0}else campNew(G.diff)}
function campGate(cb){if(!CAMP.want){cb();return}campBoot();if(CAMP.opts)campPickShow(cb);else cb()}   // lobby: prima di creare la partita si sceglie la carta del capitolo
function firstSeed(){if(!CAMP.want){CAMP.on=0;const u=userSeed();return u!=null?u:newSeed()}if(!CAMP.on)campBoot();if(CAMP.opts)campChoose(CAMP.sel|0);return campApply()}   // seed della prima partita dalla lobby

// ===== rete e salvataggio: lo stato è piccolo (pochi numeri e stringhe) =====
const campPack=()=>{const C=CAMP;return C.on?{sd:C.sd,d0:C.d0,len:C.len,res:C.res,fl:C.fl,fx:C.fx,thr:C.thr,arc:C.arc,arcD:C.arcD,trg:C.trg,unl:C.unl,opts:C.opts,sel:C.sel,cur:C.cur,log:C.log,dn:C.done,ov:G.over?1:0,ac:C.ac,al:C.al}:0};
function campUnpack(o){const C=CAMP;if(!o||!(o.cur||o.opts)){C.on=0;return}const A=a=>Array.isArray(a)?a:[];
 Object.assign(C,{on:1,sd:o.sd|0,d0:(o.d0|0)||1,len:(o.len|0)||CAMP_LEN,res:A(o.res),fl:A(o.fl),fx:A(o.fx),thr:A(o.thr),arc:A(o.arc),arcD:o.arcD||{},trg:A(o.trg),unl:A(o.unl),
  opts:Array.isArray(o.opts)?o.opts:null,sel:o.sel|0,cur:o.cur||null,log:A(o.log),done:o.dn|0,ov:o.ov|0,ac:o.ac!=null?o.ac|0:null,al:o.al!=null?o.al|0:null});C.fxv++;
 C.unl=[...new Set(C.unl.map(id=>id==='regen'||id==='dash'?'ubercore':id))];   // chi aveva già vinto Rigenerazione o Energia ha Ubercore
 for(const c of[C.cur,...(C.opts||[])])if(c&&c.fin&&CFIN[c.fin])c.m=CFIN[c.fin].m;   // campagna salvata al finale prima della missione Superarma: "Il giorno zero" passa alla missione nuova
 for(const c of[C.cur,...(C.opts||[])])if(c&&(c.u==='regen'||c.u==='dash'))c.u=C.unl.includes('ubercore')?campUniv().find(id=>!C.unl.includes(id))||null:'ubercore'}   // campagna salvata prima di Ubercore: la vecchia ricompensa diventa Ubercore (se c'è già, un altro upgrade ancora bloccato)
function campSave(){try{if(!CAMP.on||CAMP.done)localStorage.removeItem(CAMP_KEY);else localStorage.setItem(CAMP_KEY,JSON.stringify(Object.assign({v:CAMP_VER},campPack())))}catch(_){}}
function campLoad(){try{const o=JSON.parse(localStorage.getItem(CAMP_KEY)||'null');
 if(o&&o.v===CAMP_VER&&Array.isArray(o.res)&&Array.isArray(o.fx)&&(o.cur||o.opts)&&o.len>2&&!o.dn&&o.res.length<o.len)return o}catch(_){}return null}

// ===== sblocco upgrade (solo campagna): la carta vinta sblocca il suo upgrade (CAMP.unl) =====
// gli upgrade che nessuna missione sblocca (campo unlock dei blocchi della PARTE 1) sono sempre disponibili
const campUnl=m=>(MIS[m]&&MIS[m].unlock)||null;
// bonus raro "Slow motion": vincendo una missione con vipBonus (recupero VIP: Estrazione VIP, Ricerca e recupero) dalla metà campagna in poi c'è il 25% di ottenerlo, in più all'upgrade della carta.
// Deterministico da seed e risultati: niente da salvare né da inviare in rete.
const CAMP_SLOW_P=.25;
const campSlowWin=i=>{const C=CAMP,r=C.res[i];return !!(r&&r[1]&&MIS[r[0]]&&MIS[r[0]].vipBonus&&i>=(C.len>>1)&&rng((C.sd^Math.imul(i+1,0x2545F491))>>>0)()<CAMP_SLOW_P)};   // i = capitolo (0 = primo)
function campUpMis(id){const r=[];for(const D of MIS)if(D&&D.unlock&&D.unlock.indexOf(id)>=0)r.push(D.id);return r}   // missioni che di solito lo sbloccano
const upLocked=id=>{if(!CAMP.on)return false;if(id==='slowmo')return !CAMP.res.some((r,i)=>campSlowWin(i));return campUniv().includes(id)&&!(CAMP.unl||[]).includes(id)};
const campLockTxt=id=>id==='slowmo'?'   Bonus raro ('+Math.round(CAMP_SLOW_P*100)+'%): vincendo '+MIS.filter(D=>D&&D.vipBonus).map(D=>D.name).join(' o ')+' dopo metà campagna':'   Si sblocca vincendo la carta che lo offre in ricompensa (di solito: '+(campUpMis(id).map(m=>MIS_NAMES[m]).join(' o ')||'?')+')';
const campUpName=id=>{const W=/^w\d+$/.test(id)?WEAPONS[+id.slice(1)]:null;if(W)return W.n.trim();const u=UPGRADES.find(x=>x.id===(id==='regen'||id==='dash'?'ubercore':id));return u?u.n:id};
const campSlowLine=i=>campSlowWin(i)?'<div style="color:#b27dff;margin:4px 0">✨ Bonus raro: <b>Slow motion</b> (tecnologia sperimentale portata in salvo con il VIP)</div>':'';
// casella (arma 'w<n>' o upgrade 'u:<id>') → chiave di sblocco, e se è bloccata in campagna
const lockKey=id=>id[0]=='u'?id.slice(2):id;
const itemLocked=id=>!!id&&upLocked(lockKey(id));
function campClampLoadout(){if(!CAMP.on){for(let i=6;i<loadout.length;i++)loadout[i]=null;return}campDefLoadout();for(let i=0;i<loadout.length;i++){const s=loadout[i];if(s&&itemLocked(s))loadout[i]=null}}   // fuori dalla campagna la settima casella resta vuota
// caricamento di partenza della campagna: mitraglia, un'arma a caso fra quelle disponibili (anche la mitraglia), 3 wingman, fumogeni
// una volta per campagna e per sessione (CAMP.lds = seed della campagna già equipaggiata): poi restano le scelte fatte in armeria · solo locale, niente rete
// caselle del caricamento: 7 in campagna, 6 altrimenti · in partita decide la campagna attiva, nella lobby la modalità scelta
const campSlots=()=>(G.started?CAMP.on:$('lobMode')&&$('lobMode').value=='2')?7:6;
function campDefLoadout(){if(CAMP.lds===CAMP.sd)return;CAMP.lds=CAMP.sd;
 const W=ITEMS.filter(it=>it.id[0]=='w'&&!itemLocked(it.id));
 const L=['w0',W.length?W[Math.random()*W.length|0].id:'w0','u:wingman','u:wingman','u:wingman','u:smoke'];for(let i=0;i<loadout.length;i++)loadout[i]=L[i]||null}   // stesso array (non si sostituisce)

// ===== lobby: la modalità "Campagna" mostra Nuova/Continua e nasconde missione, ambiente, mappa e meteo (li decidono le carte) =====
function campLobby(){const m=$('lobMode').value,c=m=='2',d=m=='3',t=m=='4';   // t: Tutorial (AGtut.js): mappa, difficoltà, densità, ambiente e meteo fissi, solo offline
 $('lobMisRow').style.display=m=='0'||m=='5'?'flex':'none';
 if($('lobTeamRow'))$('lobTeamRow').style.display=m=='5'?'flex':'none';   // versus: scelta della squadra
 {const s=$('lobMis');for(const o of s.options){const k=+o.value;o.hidden=m=='5'&&k>0&&VS_NO.includes(k)}if(m=='5'&&VS_NO.includes(+s.value))s.value='0'}   // versus: le missioni escluse spariscono dal menu
 if($('lobTutRow')){$('lobTutRow').style.display=t?'flex':'none';if(t)tutLobby()}
 if($('lobDiff'))$('lobDiff').parentNode.style.display=t?'none':'flex';
 if($('lobTheme'))$('lobTheme').parentNode.style.display=t||c?'none':'flex';
 for(const id of ['bHost','bJoin','lobCode'])if($(id))$(id).disabled=t;
 $('lobCampRow').style.display=c?'flex':'none';
 if($('lobDuelRow'))$('lobDuelRow').style.display=d?'flex':'none';
 for(const id of ['lobProfile','lobWeather'])$(id).parentNode.style.display=c||t?'none':'flex';
 if(c){const sv=campLoad(),o=$('lobCampSel').options[1];o.disabled=!sv;
  o.textContent=sv?'Continua (cap. '+(sv.res.length+1)+'/'+sv.len+' · sconfitte '+campLost(sv.res)+'/'+CAMP_MAXLOST+')':'Continua (nessun salvataggio)';
  if(!sv)$('lobCampSel').value='0'}}

// ====================================================================================================
// PRESENTAZIONE: briefing, debriefing con le tre carte, scelta nella lobby (HTML locale)
// ====================================================================================================
const campTag=()=>'CAP. '+(CAMP.res.length+1)+'/'+CAMP.len+' · PERSE '+campLost(CAMP.res)+'/'+CAMP_MAXLOST+' · ';
function campStrip(cur){let s='';for(let i=0;i<CAMP.len;i++){const r=CAMP.res[i];
 s+=(r?'<b style="color:'+(r[1]?'#7dff8a':'#ff6a5a')+'">'+(r[1]?'✔':'✖')+'</b>':i===cur?'<b style="color:#ffd23f">▶</b>':'<span style="opacity:.5">'+(i==CAMP.len-1?'★':'·')+'</span>')+(i==CAMP_ACT[0]-1||i==CAMP_ACT[1]-1?' │ ':' ')}
 return s}
const thName=th=>{const T=THEMES[th|0]||THEMES[0];return T.n+(T.in?' (interno)':'')};
function wxName(w,th){const T=THEMES[th|0]||{};if(th&&(w==1||w==2))w=0;if(w==3&&th&&th!=5)w=0;return['sereno','pioggia','neve','tempesta di sabbia'][w|0]||'sereno'}   // le mappe speciali tolgono pioggia e neve (vedi startGame0)
const fxChip=(id,d)=>{const E=CFX[id];return E?'<span class="fx '+(E.s?'g':'b')+'" title="'+E.d+'">'+E.ic+' '+E.n+(d>0?' <i>'+d+'</i>':d<0?' <i>∞</i>':'')+'</span>':''};
const fxList=L=>(L||[]).map(e=>typeof e=='string'?(e[0]=='-'&&CFX[e.slice(1)]?'<span class="fx g">via '+CFX[e.slice(1)].ic+' '+CFX[e.slice(1)].n+'</span>':''):fxChip(e[0],e[1])).join(' ');
const campIntro=()=>CN_INTRO[campNm().i]+' Il piano di {cmd}: '+CAMP.thr.map(t=>CTHR[t[0]].n.toLowerCase()).join(' e ')+'.';
function campPlanH(){const C=CAMP,n=C.res.length;return'<div class="pl">Piano di {cmd}: '+C.thr.map(t=>{const T=CTHR[t[0]];
  return t[1]==1?'<span style="color:#7dff8a;text-decoration:line-through" title="'+T.d+'">✔ '+T.n+'</span>':t[1]==2?'<span style="color:#ff6a5a" title="'+T.d+'">☠ '+T.n+'</span>':'<span style="color:#ffb02e" title="'+T.d+'">⚠ '+T.n+'</span>'}).join(' · ')
 +(C.thr.some(t=>!t[1])&&n<CAMP_THR_DL?' · scatta dopo il capitolo '+CAMP_THR_DL:'')+'</div>'}
const campFxH=()=>CAMP.fx.length?'<div class="fl2">Effetti attivi: '+CAMP.fx.map(f=>fxChip(f[0],f[1])).join(' ')+'</div>':'';
// una carta: ruolo, missione, ambiente, ricompensa, bonus e malus, arco, cosa succede se la ignori
function campCardH(c,i,sel){const C=CAMP,A=c.arc&&CARC[c.arc],F=c.fin&&CFIN[c.fin],B=CMIS[c.m]||{};
 const RL={arc:'ARCO IN CORSO',thr:'FRONTE',emg:'EMERGENZA',opp:'OPPORTUNITÀ',free:'MISSIONE',fin:'FINALE'},RC={arc:'#ffd23f',thr:'#ff9a3a',emg:'#ff6a5a',opp:'#5ee0c0',free:'#9bd3a1',fin:'#ffd23f'};
 let h='<div class="cc'+(sel?' on':'')+'" data-i="'+i+'"><div class="cr" style="color:'+RC[c.role]+'">'+(i+1)+' · '+RL[c.role]+(c.role=='free'&&campFrOf(c.th)?' · '+CFRO[campFrOf(c.th)].n:'')+(A?' · '+A.n+' '+(c.st+1)+'/'+A.steps.length:'')+'</div>'
  +'<div class="cm">'+(F?F.n:MIS_NAMES[c.m])+'</div><div class="ce">'+(F?MIS_NAMES[c.m]+' · ':'')+thName(c.th)+'</div>';
 if(F)h+='<div class="cd">'+campT(campDove(F.d,c.th))+'</div>';
 if(c.u)h+='<div class="cl">🔓 '+campUpName(c.u)+'</div>';
 if(!F)h+='<div class="cw">✔ '+(fxList(B.w)||'—')+'</div><div class="cx">✖ '+(fxList(B.l)||'—')+(B.t&&CARC[B.t]?' <span class="fx b">⚠ '+CARC[B.t].n+'</span>':'')+'</div>';
 if(A){const last=c.st>=A.steps.length-1,lo=(A.steps[c.st]&&A.steps[c.st].lose)||A.lose,foil=C.thr.filter(t=>t[1]!==1&&CTHR[t[0]].arc.includes(c.arc)).map(t=>CTHR[t[0]].n);
  h+='<div class="ca">'+(last?'Arco ✔ '+fxList(A.win)+(foil.length?' · sventa '+foil.join(', '):'')+'<br>':foil.length?'Sventa: '+foil.join(', ')+'<br>':'')+'Arco ✖ '+fxList(lo)+'</div>'}
 if(c.role=='emg'&&A&&A.ign)h+='<div class="ci">Se la ignori: '+fxList(A.ign)+'</div>';
 if(c.role=='arc'){const a=C.arc.find(q=>q[0]===c.arc);if(a&&a[2]+1>=CAMP_IDLE)h+='<div class="ci">Se la ignori l’arco fallisce</div>'}
 return h+'<div class="cf">Difficoltà '+c.d+' · '+(c.p?'Densità '+PROFILES[c.p-1].n+' · ':'')+wxName(c.w,c.th)+'</div></div>'}
const campTurn=()=>CAMP.res.length==CAMP_ACT[0]-1?'<div class="fl2" style="color:#ffd23f"><b>LA SVOLTA</b> · la nave spaziale apre il fronte '+CFRO.spazio.ic+' Spazio, la flotta affondata il fronte '+CFRO.mare.ic+' Mare</div>':'';
const campCardsH=()=>CAMP.opts&&CAMP.opts.length?'<div class="cards">'+CAMP.opts.map((c,i)=>campCardH(c,i,i===CAMP.sel)).join('')+'</div>':'';
function campLastText(){const C=CAMP,r=C.res[C.res.length-1];if(!r)return'';const e=campE(r[0]),fin=C.res.length>=C.len,F=fin&&C.cur&&C.cur.fin&&CFIN[C.cur.fin];
 if(F)return campT(r[1]?F.fwT&&F.fwT[C.cur.th]||F.fw:F.fl);
 let fw=fin&&e.fw;if(fw)for(const v of e.fwv||[])if(C.fl.indexOf(v[0])>=0){fw=v[1];break}   // epilogo di vittoria: vale la prima variante (fwv) i cui flag esistono
 return campT(r[1]?fw||e.w:(fin&&e.fl)||e.l)}
function campBrief(){const C=CAMP,c=C.cur||{},n=C.res.length,m=G.mt,e=campE(m),nm=campNm(),lost=campLost(C.res),fin=n>=C.len-1,A=c.arc&&CARC[c.arc],F=c.fin&&CFIN[c.fin];
 let b=e.b,bv=e.bv;
 if(F&&F.m===m){b=F.b;bv=F.bv}else if(A&&A.steps[c.st]&&A.steps[c.st].m===m){b=A.steps[c.st].b;bv=null}   // testo della carta (se la missione è davvero quella)
 else if(c.role=='free'&&c.m===m&&CLUO[c.th]&&CFRT[m]){b=CLUO[c.th].b+' '+CFRT[m].t;bv=null}   // missione libera su un fronte: perché siamo lì + obiettivo
 for(const v of bv||[])if(C.fl.indexOf(v[0])>=0){b=v[1];break}
 const wx=WX.rain?'pioggia':WX.snow?'neve':WX.sand?'tempesta di sabbia':'sereno';
 return'<div class="k">OPERAZIONE '+nm.op.toUpperCase()+' · CAPITOLO '+(n+1)+' DI '+C.len+(fin?' · FINALE':'')+'</div>'
  +'<div class="t">'+(F?F.n+' · ':'')+MIS_NAMES[m]+(A?' <span style="font-size:14px;color:#ffd23f">· '+A.n+' '+(c.st+1)+'/'+A.steps.length+'</span>':'')+'</div>'
  +'<div class="r">'+campT(n?campLastText():campIntro())+'</div>'
  +'<div>'+campT(campDove(b,c.th))+'</div>'+(c.u?'<div style="color:#9bd3a1;margin:4px 0">🎁 Ricompensa: <b>'+campUpName(c.u)+'</b></div>':'')
  +campT(campPlanH())+campFxH()+'<div class="s">'+campStrip(n)+'</div>'
  +'<div class="f">Ambiente: '+thName(G.th)+(c.p?' · Densità '+PROFILES[c.p-1].n:'')+' · Difficoltà '+G.diff+' · Meteo: '+wx+' · Sconfitte '+lost+'/'+CAMP_MAXLOST+(fin?' · l’ultimo capitolo va vinto':'')+'</div>'
  +'<div class="f" style="color:#ffd23f;font-weight:bold">'+(MOBILE?'Tocca per chiudere':'R chiudi il briefing')+'</div>'}
const LOGF={u:a=>'🔓 Upgrade sbloccato: <b>'+campUpName(a[1])+'</b>',x:a=>'Annullato: '+fxChip(a[1]),'-':a=>'Finito: '+fxChip(a[1]),
 as:a=>'Arco <b>'+CARC[a[1]].n+'</b>: passo '+a[2]+' di '+CARC[a[1]].steps.length+' completato',aw:a=>'<b style="color:#7dff8a">★ Arco completato: '+CARC[a[1]].n+'</b>',
 af:a=>'<b style="color:#ff6a5a">✖ Arco fallito: '+CARC[a[1]].n+(a[2]?' (ignorato troppo a lungo)':'')+'</b>',tf:a=>'<b style="color:#7dff8a">✔ Minaccia sventata: '+CTHR[a[1]].n+'</b>',
 tz:a=>'<b style="color:#ff6a5a">☠ Il piano di {cmd} avanza: '+CTHR[a[1]].n+'</b> ('+CTHR[a[1]].d+')',tr:a=>'<b style="color:#ff9a3a">⚠ Nuova emergenza: '+CARC[a[1]].n+'</b>',ig:a=>'✖ Emergenza ignorata: '+CARC[a[1]].n,fo:a=>'<b style="color:#8fe3ff">'+CFRO[a[1]].ic+' Nuovo fronte aperto: '+CFRO[a[1]].n+'</b>'};
function campLogH(){const L=CAMP.log||[],plus=L.filter(a=>a[0]=='+').map(a=>fxChip(a[1],a[2])).join(' '),rest=L.filter(a=>a[0]!='+'&&LOGF[a[0]]&&(a[0]=='u'||!a[1]||CFX[a[1]]||CARC[a[1]]||CTHR[a[1]]||CFRO[a[1]]));
 return(plus?'<div class="fl2">Effetti: '+plus+'</div>':'')+rest.map(a=>'<div class="lg">'+campT(LOGF[a[0]](a))+'</div>').join('')}
function campDebrief(){const C=CAMP,n=C.res.length,r=C.res[n-1];if(!r)return'';
 const win=r[1],lost=campLost(C.res),nm=campNm(),fin=n>=C.len,me=!NET.on||NET.host;
 let h='<div class="k">OPERAZIONE '+nm.op.toUpperCase()+' · CAPITOLO '+n+' DI '+C.len+'</div>'
  +'<div class="t" style="color:'+(win?'#7dff8a':'#ff6a5a')+'">'+(win?'VITTORIA':'SCONFITTA')+' · '+MIS_NAMES[r[0]]+'</div>'
  +'<div>'+campLastText()+'</div>'+campLogH()+(win&&!C.done?campSlowLine(n-1):'')+'<div class="s">'+campStrip(C.done?-1:n)+'</div>';
 if(C.done==1)h+='<div><b style="color:#7dff8a">CAMPAGNA COMPLETATA</b> · '+C.len+' capitoli, '+lost+' sconfitte</div>';
 else if(C.done==2)h+='<div><b style="color:#ff6a5a">CAMPAGNA PERDUTA</b> · '+(fin?'il capitolo finale andava vinto.':'quarta sconfitta: la resistenza non regge più.')+'</div>';
 else h+=campT(campPlanH())+'<div class="k" style="margin-top:6px">PROSSIMO CAPITOLO'+(n>=C.len-1?' · <span style="color:#ffd23f">FINALE</span>':'')+' · scegli una carta</div>'+campTurn()+campCardsH()
  +'<div class="f">Sconfitte '+lost+'/'+CAMP_MAXLOST+(lost>=CAMP_MAXLOST?' · la prossima sconfitta chiude la campagna':'')+'</div>';
 return h+'<div class="f" style="color:#ffd23f">'+(!me?'L’host sta scegliendo…':C.done?(MOBILE?'Tocca lo schermo':'Premi R')+' per iniziare una nuova campagna':(MOBILE?'Tocca una carta per sceglierla, poi tocca lo schermo per partire':'1 · 2 · 3 scegli la carta · R per partire'))
  +(MOBILE?' · MENU PRINCIPALE per tornare alla lobby':' · '+kbLabel({k:menuKey()})+' per il menu principale')+'</div>'}
function campBox(){let b=document.getElementById('campBox');if(b)return b;
 const st=document.createElement('style');
 st.textContent='#campBox{position:fixed;left:50%;top:15%;transform:translateX(-50%);width:min(92vw,560px);max-height:70%;overflow:hidden;box-sizing:border-box;padding:14px 18px;background:rgba(4,9,18,.86);border:2px solid #36d6ff;border-radius:10px;color:#eee;font:14px/1.45 system-ui,sans-serif;z-index:6;pointer-events:none;display:none;opacity:0;transition:opacity .5s}'
  +'#campBox.wide{top:4%;width:min(96vw,940px);max-height:92%;overflow-y:auto}'
  +'#campBox .k,#campPick .k{color:#ffb43c;font-weight:bold;font-size:12px;letter-spacing:.06em}#campBox .t{font-size:20px;font-weight:bold;margin:4px 0 6px}#campBox .r,#campPick .r{color:#8fd8ff;font-style:italic;margin:0 0 6px}#campBox .s{letter-spacing:.2em;margin:8px 0;font-size:15px}#campBox .f,#campPick .f{font-size:12px;color:#b4c8de;margin-top:6px}'
  +'.pl,.fl2,.lg{font-size:12px;margin:3px 0}.fx{display:inline-block;padding:0 5px;margin:1px 0;border-radius:4px;font-size:11px;white-space:nowrap}.fx.g{background:rgba(63,174,74,.25);color:#9cf0a2}.fx.b{background:rgba(200,60,50,.28);color:#ffb0a0}.fx i{font-style:normal;opacity:.75}'
  +'.cards{display:flex;gap:8px;margin:6px 0}.cc{flex:1;min-width:0;border:2px solid rgba(63,174,74,.4);border-radius:8px;padding:6px 8px;background:rgba(0,0,0,.4);cursor:pointer;pointer-events:auto;font-size:12px;line-height:1.35}'
  +'.cc.on{border-color:#ffb43c;box-shadow:0 0 0 2px rgba(255,210,63,.35);background:rgba(40,36,8,.55)}.cc .cr{font-weight:bold;font-size:11px;letter-spacing:.04em}.cc .cm{font-size:15px;font-weight:bold;margin:2px 0}.cc .ce{color:#8fd8ff}.cc .cd{color:#ddd;font-style:italic}'
  +'.cc .cl{color:#ffb43c;margin:3px 0}.cc .cw,.cc .cx,.cc .ca{margin:2px 0}.cc .ca{border-top:1px dashed rgba(255,255,255,.2);padding-top:2px}.cc .ci{color:#ff9a8a;margin:2px 0}.cc .cf{color:#aab;margin-top:3px;font-size:11px}'
  +'#campPick{position:fixed;inset:0;z-index:9;display:none;align-items:flex-start;justify-content:center;background:rgba(0,0,0,.6);overflow-y:auto;font:14px/1.45 system-ui,sans-serif;color:#eee}'
  +'#campPick .pb{margin:4vh auto;width:min(96vw,940px);box-sizing:border-box;padding:14px 18px;background:rgba(4,9,18,.95);border:2px solid #36d6ff;border-radius:10px}#campPick .row{display:flex;gap:8px;margin-top:10px}#campPick button{flex:1;font:inherit;font-weight:bold;padding:10px;border-radius:6px;border:1px solid #36d6ff;background:#12304d;color:#eee;cursor:pointer}'
  +'@media (max-width:700px){.cards{flex-direction:column}}'
  +'@media (pointer:coarse){#campBox{top:12%;font:12px/1.4 system-ui,sans-serif;padding:8px 12px}#campBox.wide{top:2%}#campBox .t{font-size:16px}}';
 document.head.appendChild(st);b=document.createElement('div');b.id='campBox';document.body.appendChild(b);
 b.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('.cc');if(c)campSelect(+c.dataset.i)});   // tocco o click su una carta del debriefing
 return b}
function campShow(h,ms){const b=campBox();clearTimeout(CAMP.tm);b.innerHTML=h;b.classList.toggle('wide',/class="cards"/.test(h));b.dataset.h='0';b.style.display='block';void b.offsetWidth;b.style.opacity=1;if(ms)CAMP.tm=setTimeout(campHide,ms)}
function campHide(){const b=document.getElementById('campBox');CAMP.sh='';if(!b||b.style.display!=='block'||b.dataset.h==='1')return;
 clearTimeout(CAMP.tm);b.dataset.h='1';b.style.opacity=0;CAMP.tm=setTimeout(()=>{b.style.display='none'},500)}
function campRedraw(){const b=document.getElementById('campBox');if(!b||!CAMP.sh||CAMP.sh[0]!='d')return;const y=b.scrollTop;b.innerHTML=campDebrief();b.scrollTop=y}   // carta selezionata cambiata (anche dall'host, messaggio 'csel')
// fine partita: i tasti delle caselle 1-3 scelgono la carta (solo host o singolo) · true = tasto usato
function campKey(code){if(!CAMP.on||!CAMP.opts||!G.over)return false;for(let i=0;i<CAMP.opts.length;i++)if(KEYBIND['w'+(i+1)]&&KEYBIND['w'+(i+1)].k===code){campSelect(i);return true}return false}
// lobby: scelta della carta del capitolo prima di creare la partita (nuova campagna, o salvataggio fermo su una scelta)
function campPickShow(cb){campBox();let o=document.getElementById('campPick');if(!o){o=document.createElement('div');o.id='campPick';document.body.appendChild(o)}
 const C=CAMP,nm=campNm(),n=C.res.length;
 const draw=()=>{o.innerHTML='<div class="pb"><div class="k">OPERAZIONE '+nm.op.toUpperCase()+' · CAPITOLO '+(n+1)+' DI '+C.len+'</div><div class="r">'+campT(n?campLastText():campIntro())+'</div>'
  +campT(campPlanH())+campFxH()+campTurn()+'<div class="cards">'+C.opts.map((c,i)=>campCardH(c,i,i===C.sel)).join('')+'</div>'
  +'<div class="f">Scegli la missione del capitolo (tocca una carta o premi 1 · 2 · 3) · Invio per partire</div><div class="row"><button id="cpGo" type="button">PARTI</button><button id="cpNo" type="button">ANNULLA</button></div></div>'};
 const close=go=>{o.style.display='none';document.removeEventListener('keydown',kd,true);if(go){campChoose(C.sel);cb()}else if($('lobSt'))$('lobSt').textContent=''};
 const kd=e=>{const k={Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2}[e.code];
  if(k!=null&&k<C.opts.length){C.sel=k;draw()}else if(e.code=='Enter'||e.code=='NumpadEnter')close(1);else if(e.code=='Escape')close(0);else return;e.preventDefault();e.stopPropagation()};
 o.onclick=e=>{const c=e.target.closest&&e.target.closest('.cc');if(c){C.sel=+c.dataset.i;draw();return}if(e.target.id=='cpGo')close(1);else if(e.target.id=='cpNo')close(0)};
 draw();o.style.display='flex';document.addEventListener('keydown',kd,true)}
// true se un briefing (di campagna o della missione) è attualmente mostrato (serve al tasto R e al tocco in AGgame.js)
const campIsBriefing=()=>CAMP.sh==='b'||CAMP.sh==='m';
// briefing della missione fuori dalla campagna: la stessa trama del caricamento (MISSION_STORY), con l'obiettivo attuale
function misBrief(){const dm=G.mode==1,du=dm&&G.duel>=0&&DUEL_UNITS[G.duel],lim=typeof DM_LIMIT!=='undefined'?DM_LIMIT:15,inf=!dm&&missionInfo();
 const t=du?'ARENA DUEL: '+du.n.toUpperCase():dm?'DEATHMATCH':(MIS_NAMES[G.mt]||'MISSIONE IN CORSO').toUpperCase();
 const s=du?'Arena Duel: sfida 1 contro 1 contro '+du.n+' per testare armamento, comportamento e resistenza in combattimento reale. Primo a '+lim+' uccisioni vince il duello.'
  :dm?'Deathmatch: agenti ostili combattono per la supremazia del settore. Primo a '+lim+' uccisioni convincerà i nemici che è un osso troppo duro e conquisterà il settore. Nessuna alleanza, nessuna tregua, nessuna pietà.':(MISSION_STORY[G.mt]||'');
 const wx=WX.rain?'pioggia':WX.snow?'neve':WX.sand?'tempesta di sabbia':'sereno';
 return'<div class="t" style="color:#ffd23f">'+t+'</div><div>'+s+'</div>'+(inf&&inf.t?'<div style="color:#9bd3a1;margin:6px 0">Obiettivo attuale: <b>'+inf.t+'</b></div>':'')
  +(G.vs?'<div style="color:#ffb35a;margin:6px 0">VERSUS · sei in <b>'+vsName(pSide(P))+'</b>: '+(pSide(P)?'impedisci agli avversari di completare la missione':'completa la missione')+', o elimina la squadra avversaria. Rinascite di squadra: '+VS_LIVES+'.</div>':'')
  +'<div class="f">Ambiente: '+thName(G.th)+' · Difficoltà '+G.diff+' · Meteo: '+wx+'</div>'
  +'<div class="f" style="color:#ffd23f;font-weight:bold">'+(MOBILE?'Tocca per chiudere':'R o il pulsante Briefing per chiudere')+'</div>'}
// pulsante Briefing dell'HUD: apre (o chiude) il briefing di campagna o quello della missione
const briefOpen=()=>{const b=document.getElementById('campBox');return !!(b&&b.style.display==='block'&&b.dataset.h!=='1'&&campIsBriefing())};
function briefToggle(){if(!G.started||G.baking||G.over)return;if(briefOpen()){campHide();return}
 if(campLive()){CAMP.sh='b';campShow(campBrief(),46000)}else{CAMP.sh='m';campShow(misBrief(),46000)}}
// a ogni nuova mappa (anche per chi entra in corsa): se la campagna è attiva il briefing compare quando la mappa è pronta; chi entra durante un debriefing non vede un briefing sbagliato
// e si ricarica l'attacco orbitale (bombardamento e cacciatore li azzera campSpawn, sull'host)
function campOnStart(){const C=CAMP;campHide();C.br=0;CRT.orb=0;if(!C.on)return;if(C.ov){C.ov=0;return}C.br=1}
setInterval(()=>{const C=CAMP;
 if(!G.started||(!C.on&&C.sh!=='m')||(G.over&&C.sh==='m')){campHide();return}   // fuori dalla campagna resta solo il briefing della missione aperto dal pulsante
 if(!C.on)return;
 if(G.over){const k='d'+C.res.length+(C.done?'x':'');if(C.sh!==k){C.sh=k;campShow(campDebrief())}return}
 if(C.br&&!G.baking){C.br=0;C.sh='b';campShow(campBrief(),46000)}},400);
