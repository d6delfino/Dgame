'use strict';
/* AIRGRUNT · AGtut.js — TUTORIAL (addestramento guidato, solo offline).
   COME FUNZIONA
   · È una missione speciale (id TUT_ID) che NON entra nell'elenco delle missioni: non si estrae a caso, non va in campagna, non compare nel menu Missione.
     La si sceglie dalla lobby (Modalità → Tutorial) e si gioca solo offline.
   · La mappa è sempre la stessa: seme, densità, ambiente (Città), meteo (Sereno) e difficoltà (1) sono fissi (TUT_SEED, TUT_PROF).
     Il poligono d'addestramento è l'angolo della base: la missione lo sgombra da alberi e rocce (static) e ci mette i propri oggetti.
     Colline, acqua, dislivelli, erba alta, armeria e ospedale li cerca sulla mappa (i più vicini al poligono) e porta lì il giocatore quando servono.
     Niente è scritto a coordinate fisse: se un giorno cambia il generatore, il tutorial si adatta da solo (un passo senza il suo luogo viene saltato).
   · Niente nemici sulla mappa: ogni passo crea solo ciò che gli serve (bersagli fermi, torretta d'addestramento, nemici veri, veicoli, casse).
   · Il mech distrutto non perde la partita: dopo un attimo riparte dall'inizio del passo.
   · L'equipaggiamento lo decide ogni passo; quello del giocatore torna com'era all'uscita (tutEnd, chiamata da toMenu).
   PASSI (TUT_STEPS): {ch capitolo, t titolo, x testo (funzione), info: 1 = si chiude con Invio · wait: 1 = Invio prima di preparare il passo,
     load: caricamento delle caselle · at: luogo ('field', 'hill', 'water', 'fog', 'edge', 'grass', 'arm', 'hos') · tp: 1 = teletrasporto anche se vicino,
     go(S): preparazione · ok(S): passo riuscito · pr(S): testo dell'obiettivo · tick(S, dt): ogni fotogramma · skip(): true = passo saltato · keep: 1 = alla rinascita non si rifà il passo}
   COMANDI: Invio = avanti · Tab = salta il passo · H = pannello ridotto/intero · Q (due volte) = esci.
   Sul tablet: pulsanti AVANTI, SALTA, ESCI nel pannello; un tocco sul pannello lo riduce o lo ingrandisce. */

const TUT_ID=99,TUT_SEED=33194,TUT_PROF=4;   // missione (fuori dall'elenco 1..MIS_N) · seme e densità (4 = Rurale) della mappa fissa
const TUT_KEY='airgrunt_tut';                 // progressi salvati: {ch: capitolo raggiunto, done: tutorial completato}
const TUT_CH=['Primi passi','Combattimento','Visuale e terreno','Modalità Air','Le armi','Abilità e upgrade','I nemici','I veicoli','Il mondo','Esame finale'];
const TUT_F={u0:40,v0:40,u1:1220,v1:980};    // poligono d'addestramento, in coordinate della base (baseXY): sgombrato da alberi e rocce
const TUT_EXAM_LOAD=['w0','w3','w14','u:shield','u:wingman','u:regen'];   // configurazione dell'esame se il giocatore non passa dall'armeria
const TUT={min:0,panel:null,on:0,i:0,ph:'run',S:{},t:0,dT:0,dead:0,fd:0,qT:0,saved:null,startCh:1,armOk:0,examLoad:null,btns:[],lastCh:0};

// ===== progressi =====
function tutLoadProg(){try{const o=JSON.parse(localStorage.getItem(TUT_KEY)||'null');if(o&&o.ch>=1)return{ch:clamp(o.ch|0,1,TUT_CH.length),done:o.done?1:0}}catch(_){}return{ch:1,done:0}}
function tutSaveProg(ch,done){const o=tutLoadProg();o.ch=Math.max(o.ch,ch);if(done)o.done=1;try{localStorage.setItem(TUT_KEY,JSON.stringify(o))}catch(_){}}

// ===== testi dei comandi: tastiera (con i tasti rimappati) o tablet =====
const tutk=a=>kbLabel(KEYBIND[a]);
const TUTK={
 move:()=>MOBILE?'il joystick (tocca e trascina nella metà sinistra dello schermo)':tutk('up')+' '+tutk('left')+' '+tutk('down')+' '+tutk('right'),
 fire:()=>MOBILE?'tocca o trascina nella metà destra dello schermo':tutk('fire'),
 melee:()=>MOBILE?'il pulsante LAMA':tutk('melee'),
 dash:()=>MOBILE?'Il pulsante DASH':tutk('dash'),
 mode:()=>MOBILE?'il pulsante AIR (GRUNT per atterrare)':tutk('mode'),
 veh:()=>MOBILE?'SALI (ESCI per scendere)':tutk('veh'),
 use:()=>MOBILE?'il pulsante che compare (ARM, USA, RIP)':tutk('reload'),
 reload:()=>tutk('reload'),
 cam:()=>tutk('cam'),
 thermal:()=>tutk('thermal'),
 slot:n=>MOBILE?'tocca la casella '+n:'premi '+tutk('w'+n),
 next:()=>MOBILE?'tocca AVANTI':'premi Invio',
 skip:()=>MOBILE?'SALTA':'Tab'};

// ===== luoghi: poligono, collina, acqua, dislivello, erba, armeria, ospedale (cercati sulla mappa, poi in cache) =====
const tFL=(u,v)=>baseXY(u,v);
function tutFieldInfo(){const c=tFL((TUT_F.u0+TUT_F.u1)/2,(TUT_F.v0+TUT_F.v1)/2);return{cx:c[0],cy:c[1]}}
function inField(x,y,mg){const l=baseLoc(x,y);mg=mg||0;return l[0]>TUT_F.u0+mg&&l[0]<TUT_F.u1-mg&&l[1]>TUT_F.v0+mg&&l[1]<TUT_F.v1-mg}
function fieldClamp(x,y,mg){const l=baseLoc(x,y);mg=mg==null?70:mg;return tFL(clamp(l[0],TUT_F.u0+mg,TUT_F.u1-mg),clamp(l[1],TUT_F.v0+mg,TUT_F.v1-mg))}
const tutT=()=>MD.tut||(MD.tut={});
// punto libero per un corpo di raggio r vicino a (x,y), dentro il poligono se in=1
function tutFree(x,y,r,inF){if(inF){const c=fieldClamp(x,y);x=c[0];y=c[1]}const q=freeNear(x,y,r);if(inF&&!inField(q[0],q[1],30)){const c=fieldClamp(q[0],q[1]);return freeNear(c[0],c[1],r)}return q}
// direzione "verso il centro del poligono" dal giocatore (in mezzo al poligono: lungo la diagonale della base)
function tutDir(){const F=tutFieldInfo();let dx=F.cx-P.x,dy=F.cy-P.y,l=Math.hypot(dx,dy);if(l<180){const a=baseAng(Math.PI/4);return[Math.cos(a),Math.sin(a)]}return[dx/l,dy/l]}
// punto davanti al giocatore: d = distanza, lat = scostamento laterale (dentro il poligono)
function tutAhead(d,lat,r){const[dx,dy]=tutDir();return tutFree(P.x+dx*d-dy*(lat||0),P.y+dy*d+dx*(lat||0),r||24,1)}
// angolo del poligono più lontano dal giocatore (rientrato di mg)
function tutFar(mg){let b=null,bd=-1;for(const[u,v]of[[TUT_F.u0+mg,TUT_F.v0+mg],[TUT_F.u1-mg,TUT_F.v0+mg],[TUT_F.u0+mg,TUT_F.v1-mg],[TUT_F.u1-mg,TUT_F.v1-mg]]){const p=tFL(u,v),d=Math.hypot(p[0]-P.x,p[1]-P.y);if(d>bd){bd=d;b=p}}return b}
function tutSpot(k){const T=tutT();if(T['s_'+k]!==undefined)return T['s_'+k];let r=null;
 const xy=q=>({x:q[0],y:q[1]});
 try{r=k=='field'?xy(tutFree(...tFL(300,300),26,1)):k=='fog'?xy(tutFree(...tFL(470,560),26,1)):k=='hill'?spotHill():k=='water'?spotWater():k=='edge'?spotEdge():k=='grass'?spotGrass():k=='arm'?spotArm():k=='hos'?spotHos():null}catch(e){console.warn('Tutorial: luogo',k,e);r=null}
 return T['s_'+k]=r}
const tOkLand=(x,y,r)=>x>150&&y>150&&x<WW-150&&y<WH-150&&!inWater(x,y,r+6)&&clearAt(x,y,r);
function tNearFirst(L){const F=tutFieldInfo();return L.map(o=>[Math.hypot(o.x-F.cx,o.y-F.cy),o]).sort((a,b)=>a[0]-b[0]).map(p=>p[1])}
// collina: il cerchio nel mezzo della collina più vicina, il giocatore appena fuori
function spotHill(){const F=tutFieldInfo();
 for(const h of tNearFirst(M.hills)){let m=null;for(let k=0;k<40&&!m;k++){const a=k*2.4,d=k?(k/40)*h.r*.6:0,x=h.x+Math.cos(a)*d,y=h.y+Math.sin(a)*d;if(inHill(x,y)&&tOkLand(x,y,30))m=[x,y]}
  if(!m)continue;const dx=F.cx-m[0],dy=F.cy-m[1],l=Math.hypot(dx,dy)||1;
  for(let e=rad(h,m[0],m[1])+160;e<rad(h,m[0],m[1])+700;e+=40){const x=m[0]+dx/l*e,y=m[1]+dy/l*e;if(tOkLand(x,y,26)&&!inHill(x,y))return{x,y,m}}}
 return null}
// acqua: un punto di riva libero con l'acqua davanti (il cerchio sta 140 px dentro l'acqua)
function spotWater(){const F=tutFieldInfo();let best=null,bd=1e18;const dirs=[...Array(12)].map((_,i)=>[Math.cos(i*TAU/12),Math.sin(i*TAU/12)]);
 for(let y=160;y<WH-160;y+=40)for(let x=160;x<WW-160;x+=40){const dd=(x-F.cx)**2+(y-F.cy)**2;if(dd>=bd||!nearWater(x,y)&&!nearWater(x+120,y)&&!nearWater(x-120,y)&&!nearWater(x,y+120)&&!nearWater(x,y-120))continue;
  if(!tOkLand(x,y,26)||onBridge(x,y))continue;
  for(const[nx,ny]of dirs){const mx=x+nx*140,my=y+ny*140;if(inWater(mx,my,0)&&inWater(x+nx*190,y+ny*190,0)&&!onBridge(mx,my)&&!pierAt(mx,my,0)){best={x:x-nx*40,y:y-ny*40,m:[mx,my]};bd=dd;break}}}
 if(best&&!tOkLand(best.x,best.y,26)){const q=freeNear(best.x,best.y,26);best.x=q[0];best.y=q[1]}
 return best}
// dislivello: bordo fra due livelli di quota · s = dove parte il giocatore (da lì il bordo nasconde il bersaglio) · m = sul bordo · d = bersaglio oltre il bordo
function spotEdge(){const F=tutFieldInfo();let best=null,bd=1e18;const dirs=[...Array(16)].map((_,i)=>[Math.cos(i*TAU/16),Math.sin(i*TAU/16)]);
 lvlInit();
 for(let y=200;y<WH-200;y+=60)for(let x=200;x<WW-200;x+=60){const dd=(x-F.cx)**2+(y-F.cy)**2;if(dd>=bd||dd>3600*3600)continue;const LA=levelAt(x,y);if(inWater(x,y,0))continue;
  for(const[nx,ny]of dirs){const LB=levelAt(x+nx*60,y+ny*60);if(LB===LA)continue;
   let ok=1;for(let s=0;s<=440&&ok;s+=30)if(levelAt(x-nx*s,y-ny*s)!==LA||inWater(x-nx*s,y-ny*s,0))ok=0;
   for(let s=100;s<=330&&ok;s+=30)if(levelAt(x+nx*s,y+ny*s)!==LB||inWater(x+nx*s,y+ny*s,0))ok=0;
   if(!ok)continue;
   let a=0,b=60;for(let k=0;k<10;k++){const c=(a+b)/2;if(levelAt(x+nx*c,y+ny*c)===LA)a=c;else b=c}   // posizione esatta del bordo
   const ex=x+nx*a,ey=y+ny*a,S0=[ex-nx*400,ey-ny*400],D=[ex+nx*240,ey+ny*240],Mk=[ex-nx*12,ey-ny*12];
   if(!tOkLand(S0[0],S0[1],26)||!tOkLand(D[0],D[1],26)||!clearAt(Mk[0],Mk[1],20))continue;
   if(!lvlBlocker(S0[0],S0[1],D[0],D[1])||lvlBlocker(Mk[0],Mk[1],D[0],D[1]))continue;   // da lontano il bordo nasconde il bersaglio, dal bordo no
   if(losBlocker(Mk[0],Mk[1],D[0],D[1],20))continue;                                     // e nessun ostacolo in mezzo
   best={x:S0[0],y:S0[1],m:Mk,d:D};bd=dd;break}}
 return best}
// erba alta: la macchia più vicina · m = dentro · x,y = il giocatore, fuori dalla parte del poligono · sx,sy = centro della pattuglia della sentinella, dall'altra parte
function spotGrass(){const F=tutFieldInfo();
 for(const s of tNearFirst(M.hide||[])){if(!natHide(s.x,s.y)||inWater(s.x,s.y,10)||!clearAt(s.x,s.y,20))continue;const dx=F.cx-s.x,dy=F.cy-s.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;
  let p=null,q=null;
  for(let e=s.r*1.3+100;e<s.r*1.3+600&&!p;e+=40){const x=s.x+ux*e,y=s.y+uy*e;if(tOkLand(x,y,26)&&!natHide(x,y))p=[x,y]}
  for(let e=s.r+260;e<s.r+900&&!q;e+=40)for(const sg of[0,.5,-.5,1,-1]){const c=Math.cos(sg),sn=Math.sin(sg),vx=-ux*c+uy*sn,vy=-uy*c-ux*sn,x=s.x+vx*e,y=s.y+vy*e;if(tOkLand(x,y,30)&&!natHide(x,y)){q=[x,y];break}}
  if(p&&q)return{x:p[0],y:p[1],m:[s.x,s.y],sx:q[0],sy:q[1]}}
 return null}
// armeria più vicina al poligono (la sceglie armInit) · ospedale: quello della mappa se c'è, altrimenti un edificio vicino all'armeria diventa ospedale
function bldOut(o,r){const F=tutFieldInfo(),dx=F.cx-o.x,dy=F.cy-o.y,l=Math.hypot(dx,dy)||1,qx=o.x+dx/l*(o.r+200),qy=o.y+dy/l*(o.r+200),n=nearestPt(o,qx,qy),ux=qx-n[0],uy=qy-n[1],ul=Math.hypot(ux,uy)||1;   // davanti al muro dalla parte del poligono, a portata del tasto (ARM_R)
 return freeNear(n[0]+ux/ul*(r+22),n[1]+uy/ul*(r+22),r)}
function spotArm(){const o=tNearFirst(ARM.list.filter(b=>!b.dead))[0];if(!o)return null;const q=bldOut(o,26);return{x:q[0],y:q[1],o}}
function spotHos(){let o=tNearFirst(SPB.list.filter(b=>b.sb=='hos'&&!b.dead))[0];
 if(!o){const A=spotArm(),c=A?A.o:{x:tutFieldInfo().cx,y:tutFieldInfo().cy};
  o=M.blds.filter(b=>b.ty=='house'&&!b.dead&&!b.arm&&!b.sb&&!b.bar&&!b.rb&&!b.sp&&!b.vipB&&!b.tg&&b.w>=90&&b.h>=90&&!inWater(b.x,b.y,0)&&Math.hypot(b.x-c.x,b.y-c.y)>150)
   .map(b=>[Math.hypot(b.x-c.x,b.y-c.y),b]).sort((a,b)=>a[0]-b[0]).map(p=>p[1])[0];
  if(!o)return null;o.sb='hos';SPB.list.push(o)}
 const q=bldOut(o,26);return{x:q[0],y:q[1],o}}
// caserma dell'esame: un edificio a 1000–2600 px dal poligono (il più vicino a 1500)
function tutExamBld(){const F=tutFieldInfo(),A=spotArm(),H=spotHos();
 return M.blds.filter(b=>b.ty=='house'&&!b.dead&&!b.arm&&!b.sb&&!b.rb&&!b.sp&&!b.vipB&&!b.tg&&b.w>=100&&b.h>=100&&!inWater(b.x,b.y,0)&&(!A||b!==A.o)&&(!H||b!==H.o))
  .map(b=>[Math.abs(Math.hypot(b.x-F.cx,b.y-F.cy)-1500)+(Math.hypot(b.x-F.cx,b.y-F.cy)<1000?5000:0),b]).sort((a,b)=>a[0]-b[0]).map(p=>p[1])[0]||null}

// ===== oggetti del tutorial =====
// barricata gialla (come quelle delle missioni): casse e blocchi, creati in partita e tolti alla fine del passo
function tutBlk(x,y,a,w,h,hp){const g=bgeom('rect',w,h),o={t:'b',ty:'house',shape:'rect',x,y,w,h,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp,m:hp,pal:PAL_BLK,rb:1,dec:[0,0],rf:0,tut:1,nrb:1};
 o.id=M.obs.length;M.obs.push(o);gAdd(o);navRefresh(o);return o}
function tutBlkDel(o){if(!o||o.dead)return;o.dead=1;navRefresh(o)}
// unità del tutorial · frz = bersaglio fermo (non pensa, non spara, nessuna corazza) · hp = vita
function tutUnit(k,x,y,o){o=o||{};const u=mkUnit(k,x,y,-1);u.tut=1;u.ms=1;
 if(o.frz){u.frz=1;u.ar=0;u.tdm=1;if(u.shs)u.shs.length=0;u.revive=null;u.rg=0}
 if(o.hp){u.hp=u.mhp=o.hp}
 if(o.hunt){u.st=2;u.lkx=P.x;u.lky=P.y;u.lkt=LOST_T;u.slp=0}
 u.h=Math.atan2(P.y-y,P.x-x);return u}
const tAlive=u=>!!u&&!u.dead&&u.hp>0&&units.includes(u);
const tNAlive=L=>(L||[]).filter(tAlive).length;
const tAllDead=L=>tNAlive(L)===0;
function tDummies(S,pts,o){S.d=(S.d||[]).concat(pts.map(p=>tutUnit(o&&o.k!=null?o.k:UK_MECH,p[0],p[1],Object.assign({frz:1},o||{}))));return S.d}
// il blocco della nebbia di guerra (indistruttibile), creato una volta
function tutFogBlock(){const T=tutT();if(T.blk&&!T.blk.dead)return T.blk;const c=tFL(780,560);return T.blk=Object.assign(tutBlk(c[0],c[1],baseAng(0),260,200,99999),{ind:1})}
// torretta d'addestramento: ferma, spara colpi lenti e deboli quando il giocatore è a meno di 650 px
function tutTurret(S,x,y,dmg){const u=tutUnit(UK_TUR,x,y,{frz:1,hp:99999});u.tdm=0;u.ttur=1;u.thr=u.h;S.tur={u,cd:1.5,dmg};return u}
function turretTick(S,dt){const T=S.tur;if(!T||!tAlive(T.u)||P.hp<=0||P.air||P.vid>=0)return;const u=T.u,dx=P.x-u.x,dy=P.y-u.y,d=Math.hypot(dx,dy);u.h=u.thr=Math.atan2(dy,dx);if(d>650)return;
 if((T.cd-=dt)>0)return;T.cd=1.6;const a=u.h,sm=.45;
 for(const b of fireWeapon(u,W_MG,a,d+60,0,UT[UK_TUR].r+4,sm)){const sp=WEAPONS[W_MG].speed*sm;b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;b.dmg=T.dmg;b.ttur=1;addBullet(b,false)}
 u.fl=.04;sfxAt(SFX_LIST.enemy,.4,u.x,u.y,40)}
// bersaglio volante che gira in cerchio (i Missili guidati)
function moverTick(S,dt){for(const m of S.mv||[]){if(!tAlive(m.u))continue;m.a+=dt*m.w;const nx=m.cx+Math.cos(m.a)*m.r,ny=m.cy+Math.sin(m.a)*m.r;m.u.vx=(nx-m.u.x)/Math.max(dt,1e-3);m.u.vy=(ny-m.u.y)/Math.max(dt,1e-3);m.u.x=nx;m.u.y=ny;m.u.h=m.a+Math.PI/2*Math.sign(m.w)}}
// veicoli del tutorial (dal seed, in vehInit: campo vehs della missione) · tv[nome] = {id, x, y, h}
const TUT_VEH=[['car','Berlina',150,900],['tank','Carro armato',340,900],['jet','Jet',540,900],['ds','Dropship',740,900],['exc','Escavatore',940,900]];   // (u, v) nella base: in fila sul lato del poligono
function tutVeh(k){const T=tutT(),r=T.tv&&T.tv[k];return r?VHC.list[r.id]:null}
function tutVehReset(k){const T=tutT(),r=T.tv&&T.tv[k],v=tutVeh(k);if(!v||v.drv===NET.id)return v;v.dead=0;v.hp=v.mhp;v.x=r.x;v.y=r.y;v.h=r.h;v.drv=-1;v.wk=0;return v}
// teletrasporto (con dissolvenza)
function tutTp(x,y){if(P.vid>=0)vehLeave(P,P.x,P.y,P.mh||0);P.air=false;P.z=0;P.x=x;P.y=y;P.vx=P.vy=0;P.dt=0;P.sp=0;camReset();TUT.fd=1}
// caselle: arr = elenco come loadout ('w0', 'u:shield'...) · tiene la vita, ricarica tutto
function tutLoad(arr){for(let i=0;i<loadout.length;i++)loadout[i]=arr[i]||null;const hp=P.hp;applyLoadout(P);abReset(P);P.hp=hp>0?Math.min(hp,P.hpMax):P.hpMax}
// via unità, casse e colpi del passo precedente (anche torrette e wingman del giocatore)
function tutClear(S){units=units.filter(u=>!(u.tut||u.plTurret||u.plWingman));bullets=bullets.filter(b=>b.o<1000);for(const o of(S&&S.obs)||[])tutBlkDel(o)}
const tNear=(p,x,y,r)=>Math.hypot(p.x-x,p.y-y)<r;
function wpTick(S,L,rr,cond){if(S.k>=L.length)return;const w=L[S.k];if((!cond||cond())&&tNear(P,w[0],w[1],rr||70)){S.k++;sfx(SFX_LIST.toGrunt,.5)}S.mk=S.k<L.length?[{x:L[S.k][0],y:L[S.k][1],r:rr||70,t:(S.k+1)+'/'+L.length}]:[]}

// ===== i passi =====
const TUT_STEPS=[
 // ---------- 1 · PRIMI PASSI ----------
 {ch:1,t:'Benvenuto, recluta',info:1,at:'field',load:['w0'],
  x:()=>"Questo è il campo d'addestramento: qui imparerai tutto quello che serve, un passo alla volta.\nIn alto a sinistra c'è il tuo stato: la barra verde è la Vita (a terra si rigenera da sola), quella rossa le munizioni dell'arma (S colpi nel caricatore, R gittata, D danno), quella viola l'Energia. Le caselle accanto contengono armi e abilità; 'Info' apre il riepilogo della partita.\nQuando un passo è solo da leggere, "+TUTK.next()+" per continuare. "+(MOBILE?'SALTA passa al passo successivo, ESCI torna al menu; tocca il titolo del pannello per ridurlo o ingrandirlo.':'Tab salta un passo, H riduce o ingrandisce questo pannello, Q esce dal tutorial.')},
 {ch:1,t:'Muoversi',
  x:()=>"Muovi il mech con "+TUTK.move()+". Raggiungi i 3 cerchi verdi, uno dopo l'altro: quando un cerchio è fuori dallo schermo, una freccia sul bordo ti indica la direzione."+(MOBILE?'':"\nNel menu di configurazione (Controlli) puoi scegliere fra movimento assoluto ("+tutk('up')+" va sempre verso l'alto) e relativo ("+tutk('up')+" va verso il mirino)."),
  go(S){S.k=0;S.L=[tFL(600,260),tFL(600,660),tFL(260,660)].map(p=>tutFree(p[0],p[1],30,1))},tick(S){wpTick(S,S.L)},ok:S=>S.k>=3,pr:S=>'Cerchi raggiunti '+S.k+'/3'},
 {ch:1,t:'Lo scatto',
  x:()=>TUTK.dash()+" fa uno scatto rapido nella direzione in cui ti muovi (o verso cui guarda il mech, se sei fermo). Ogni scatto consuma 100 di Energia (barra viola), che si ricarica da sola. Lo scatto serve a schivare i colpi e a passare nei varchi stretti: mentre scatta il mech occupa meno spazio. Fai 3 scatti.",
  go(S){S.k=0;S.w=0},tick(S){if(P.dt>0&&!S.w){S.k++;S.w=1}else if(P.dt<=0)S.w=0},ok:S=>S.k>=3,pr:S=>'Scatti '+Math.min(3,S.k)+'/3'},
 {ch:1,t:'La telecamera',
  x:()=>MOBILE?"La telecamera segue il mech. Il pulsante in alto a destra con il lucchetto la sblocca e la riblocca sul mech; ZOOM (oppure due dita che si allargano o si stringono) cambia lo zoom. Prova a sbloccarla, a ribloccarla e a cambiare lo zoom."
   :"La telecamera segue il mech. Premi "+TUTK.cam()+" per sbloccarla: portando il puntatore verso i bordi dello schermo la visuale scorre e puoi guardare lontano. Premi di nuovo "+TUTK.cam()+" per ribloccarla sul mech. La rotella del mouse allontana o avvicina la visuale. Prova tutte e tre le cose.",
  go(S){S.u=0;S.r=0;S.z=0},tick(S){if(!camLocked)S.u=1;else if(S.u)S.r=1;if(Math.abs(zoomUserMul-1)>.05)S.z=1},ok:S=>S.u&&S.r&&S.z,
  pr:S=>(S.u?'✓':'☐')+' sblocca  '+(S.r?'✓':'☐')+' riblocca  '+(S.z?'✓':'☐')+' zoom'},
 {ch:1,t:'Le colline',at:'hill',skip:()=>!tutSpot('hill'),
  x:()=>"Ti ho portato vicino a una collina (il terreno marrone in rilievo). Sulle colline il Grunt rallenta, come nel fango, nelle paludi, nella neve e nelle pozzanghere. Raggiungi il cerchio in cima alla collina.",
  go(S){const H=tutSpot('hill');S.k=0;S.L=[H.m]},tick(S){wpTick(S,S.L,60)},ok:S=>S.k>=1,pr:()=>'Raggiungi il cerchio sulla collina'},
 {ch:1,t:"L'acqua",at:'water',skip:()=>!tutSpot('water'),
  x:()=>"Il Grunt può entrare in acqua (fiumi, laghi e mare): ci cammina lentamente e lascia schizzi. Nemici a piedi e veicoli di terra invece non possono entrarci: a volte l'acqua è una via di fuga. Raggiungi il cerchio nell'acqua.",
  go(S){const H=tutSpot('water');S.k=0;S.L=[H.m]},tick(S){wpTick(S,S.L,60)},ok:S=>S.k>=1,pr:()=>"Raggiungi il cerchio nell'acqua"},
 // ---------- 2 · COMBATTIMENTO ----------
 {ch:2,t:'Mirare e sparare',at:'field',load:['w0'],
  x:()=>MOBILE?"Tocca o trascina il dito nella metà destra dello schermo: il mech mira e spara verso il dito. Con AUTO attivo (in alto a destra) mira e spara da solo al nemico visibile più vicino. La linea rossa è la linea di tiro, il pallino rosso alla sua fine la gittata massima. Abbatti i 3 bersagli (cerchio giallo)."
   :"Il mech mira sempre verso il puntatore del mouse. La linea rossa è la linea di tiro e il pallino rosso alla sua fine segna la gittata massima dell'arma. Il mirino è rosso quando il punto mirato è a tiro, bianco quando è troppo lontano. Tieni premuto "+TUTK.fire()+" per sparare con la Mitraglia e abbatti i 3 bersagli (cerchio giallo).",
  go(S){tDummies(S,[tutAhead(380,-130),tutAhead(400,0),tutAhead(380,130)])},ok:S=>tAllDead(S.d),pr:S=>'Bersagli abbattuti '+(3-tNAlive(S.d))+'/3'},
 {ch:2,t:'La ricarica',
  x:()=>MOBILE?"Ogni arma ha un caricatore: quando si svuota la ricarica parte da sola, e l'anello giallo sul mirino mostra quanto manca. Spara finché il caricatore della Mitraglia non si svuota e guarda la ricarica."
   :"Ogni arma ha un caricatore: quando si svuota la ricarica parte da sola, e l'anello giallo sul mirino mostra quanto manca. Puoi anche ricaricare prima, quando vuoi, con "+TUTK.reload()+": spara qualche colpo e poi premi "+TUTK.reload()+".",
  go(S){tutLoad(['w0'])},tick(S){const ws=P.ws[P.w];if(ws.rl>0&&(MOBILE||ws.a>0))S.ok=1},ok:S=>S.ok,pr:()=>MOBILE?'Svuota il caricatore':'Spara qualche colpo, poi ricarica con '+TUTK.reload()},
 {ch:2,t:'La gittata',
  x:()=>"Ogni arma ha una gittata massima (la R nella barra rossa): oltre quella distanza i colpi si fermano. Il bersaglio laggiù è troppo lontano per la Mitraglia: avvicinati finché il mirino non diventa rosso, poi abbattilo.",
  go(S){const p=tutFar(90);tDummies(S,[tutFree(p[0],p[1],24,1)])},ok:S=>tAllDead(S.d),pr:()=>'Avvicinati e abbatti il bersaglio lontano'},
 {ch:2,t:'Il corpo a corpo',
  x:()=>"Con "+TUTK.melee()+" sferri un fendente con la lama: colpisce tutto ciò che sta nell'arco davanti al mech, verso il mirino, e fa molti danni (80). Ogni fendente costa 70 di Energia. Distruggi con la lama le 2 casse e i 2 bersagli: avvicinati!",
  go(S){const a=tutAhead(230,-70,30),b=tutAhead(230,70,30),[dx,dy]=tutDir(),h=Math.atan2(dy,dx);S.obs=[tutBlk(a[0],a[1],h,46,46,60),tutBlk(b[0],b[1],h,46,46,60)];tDummies(S,[tutAhead(330,-60),tutAhead(330,60)],{hp:70})},
  ok:S=>tAllDead(S.d)&&S.obs.every(o=>o.dead),pr:S=>'Casse '+S.obs.filter(o=>o.dead).length+'/2 · bersagli '+(2-tNAlive(S.d))+'/2'},
 {ch:2,t:'La parata',
  x:()=>"La lama ferma anche i proiettili: un colpo che attraversa il tuo fendente si annulla. La torretta d'addestramento spara colpi lenti e deboli: girati verso di lei e usa "+TUTK.melee()+" un attimo prima che il colpo ti raggiunga. Para 3 colpi.",
  go(S){S.p=0;const t=tutAhead(360,0,30);tutTurret(S,t[0],t[1],4)},tick:(S,dt)=>turretTick(S,dt),ok:S=>S.p>=3,pr:S=>'Colpi parati '+Math.min(3,S.p)+'/3'},
 {ch:2,t:"Regole d'ingaggio",info:1,
  x:()=>"Due regole importanti. I civili (omini e auto che girano per la mappa) non vanno colpiti: ogni civile ucciso ti toglie kill. Anche distruggere un edificio neutro costa 10 kill: abbatti solo caserme e obiettivi.\nGli edifici con il bordo tratteggiato colorato hanno una funzione speciale: li vedremo nel capitolo 'Il mondo'."},
 // ---------- 3 · VISUALE E TERRENO ----------
 {ch:3,t:'La nebbia di guerra',at:'fog',tp:1,load:['w0'],
  x:()=>"La zona scura è la nebbia di guerra: vedi solo ciò che il tuo mech vede davvero. Edifici, alberi e ostacoli proiettano un'ombra e nascondono quello che c'è dietro, anche i nemici. Dietro il blocco giallo c'è un bersaglio: aggira il blocco per scoprirlo e abbattilo.",
  go(S){const b=tutFogBlock();const[dx,dy]=[Math.cos(baseAng(0)),Math.sin(baseAng(0))];tDummies(S,[tutFree(b.x+dx*230,b.y+dy*230,24,1)])},ok:S=>tAllDead(S.d),pr:()=>'Scopri e abbatti il bersaglio nascosto'},
 {ch:3,t:'I dislivelli',at:'edge',skip:()=>!tutSpot('edge'),
  x:()=>"Il terreno ha più livelli di quota. Il bordo di un dislivello blocca la vista come un muro: da lontano non vedi cosa c'è oltre. Avvicinati al bordo (il cerchio): da lì vedrai al di là. Oltre il bordo c'è un bersaglio: abbattilo.",
  go(S){const E=tutSpot('edge');tDummies(S,[E.d]);S.mk=[{x:E.m[0],y:E.m[1],r:34,t:'BORDO'}]},ok:S=>tAllDead(S.d),pr:()=>'Raggiungi il bordo e abbatti il bersaglio'},
 {ch:3,t:"L'erba alta",at:'grass',skip:()=>!tutSpot('grass'),
  x:()=>"Le macchie d'erba alta nascondono chi sta a terra: da più di 110 px nessuno vede chi c'è dentro, né tu né i nemici (dentro l'erba il mech diventa semitrasparente). Una sentinella pattuglia la zona: entra nell'erba e resta nascosto 5 secondi senza farti scoprire, poi eliminala.",
  go(S){const G0=tutSpot('grass');S.h=0;S.s=tutUnit(UK_MECH,G0.sx,G0.sy,{});S.s.ar=0;S.s.hx=G0.sx;S.s.hy=G0.sy;S.s.px=G0.sx;S.s.py=G0.sy;S.s.wt=1;S.mk=[{x:G0.m[0],y:G0.m[1],r:40,t:'ERBA'}];S.ar=[S.s]},
  tick(S,dt){if(P.hp>0&&natHide(P.x,P.y)&&!P.air&&(!tAlive(S.s)||S.s.st<2))S.h+=dt;else if(tAlive(S.s)&&S.s.st==2&&S.h<5){if(S.h>0)say('Ti ha visto!');S.h=0}if(S.h>=5)S.mk=[]},
  ok:S=>S.h>=5&&!tAlive(S.s),pr:S=>'Nascosto '+Math.min(5,S.h).toFixed(1)+'/5 s · sentinella '+(tAlive(S.s)?'viva':'eliminata')},
 {ch:3,t:'Visuali speciali',at:'field',skip:()=>MOBILE,
  x:()=>TUTK.thermal()+" cambia visuale: contrasto elevato (lo sfondo si schiarisce e ostacoli e unità risaltano), poi termica (colori caldi, utile per trovare i nemici), poi di nuovo normale. Provale tutte e torna alla visuale normale.",
  go(S){S.a=0},tick(S){if(G.noBg===2)S.a=1},ok:S=>S.a&&!G.noBg,pr:S=>S.a?'Torna alla visuale normale':'Premi '+TUTK.thermal()+' fino alla visuale termica'},
 // ---------- 4 · MODALITÀ AIR ----------
 {ch:4,t:'Il decollo',at:'field',load:['w0'],
  x:()=>"Con "+TUTK.mode()+" il Grunt si trasforma in Air: il mech decolla e vola sopra edifici, alberi e acqua. In volo la nebbia di guerra sparisce e la telecamera si allontana. Decollare e atterrare costa 100 di Energia. Decolla!",
  ok:()=>P.air,pr:()=>'Passa in modalità Air'},
 {ch:4,t:'Volare',
  x:()=>(MOBILE?"In Air il joystick indica dove andare: il mech vira da solo e accelera.":"In Air il mech va sempre in avanti: "+tutk('up')+" accelera, "+tutk('down')+" frena, "+tutk('left')+" e "+tutk('right')+" virano, "+tutk('dash')+" dà un turbo che fa virare più stretto.")+" In volo spari solo davanti a te, dentro il ventaglio giallo. I volanti si possono colpire anche da terra, ma in Air li insegui meglio. Abbatti i 3 bersagli in volo.",
  go(S){tDummies(S,[tutAhead(420,-200),tutAhead(520,60),tutAhead(380,240)],{k:UK_JET})},ok:S=>tAllDead(S.d),pr:S=>'Bersagli in volo '+(3-tNAlive(S.d))+'/3'},
 {ch:4,t:'Sopra gli ostacoli',
  x:()=>"I colpi sparati in volo passano sopra gli ostacoli e colpiscono anche chi sta a terra; un colpo che non prende nessuno cade e danneggia l'ostacolo dove arriva. Dietro il blocco giallo ci sono 2 bersagli a terra: colpiscili dall'alto.",
  go(S){const b=tutFogBlock(),a=baseAng(0),c=Math.cos(a),s=Math.sin(a);tDummies(S,[tutFree(b.x+c*220-s*60,b.y+s*220+c*60,24,1),tutFree(b.x+c*220+s*60,b.y+s*220-c*60,24,1)])},ok:S=>tAllDead(S.d),pr:S=>'Bersagli dietro il blocco '+(2-tNAlive(S.d))+'/2'},
 {ch:4,t:"L'atterraggio",
  x:()=>"Usa di nuovo "+TUTK.mode()+" per atterrare dentro il cerchio. Se l'Energia non basta, aspetta qualche istante che si ricarichi.",
  go(S){const p=tutFree(...tFL(330,330),30,1);S.mk=[{x:p[0],y:p[1],r:80,t:'ATTERRA QUI'}];S.p=p},ok:S=>!P.air&&tNear(P,S.p[0],S.p[1],90),pr:()=>'Atterra dentro il cerchio'},
 // ---------- 5 · LE ARMI ----------
 {ch:5,t:'Caselle e cambio arma',at:'field',load:['w0','w4'],
  x:()=>"Le 6 caselle contengono armi e abilità, scelte nel menu di configurazione (durante il caricamento) o in armeria. Per usare l'arma di una casella "+(MOBILE?'tocca la casella':'premi il suo numero (1-6)')+". Mettere la stessa arma in più caselle ne moltiplica il caricatore. Passa allo Shotgun (casella 2) e poi torna alla Mitraglia (casella 1).",
  go(S){S.a=0},tick(S){if(P.w===W_SHG)S.a=1},ok:S=>S.a&&P.w===W_MG,pr:S=>(S.a?'✓':'☐')+' Shotgun  ☐ Mitraglia'},
 {ch:5,t:'Lo Shotgun',load:['w4'],
  x:()=>"Lo Shotgun spara 8 pallini a ventaglio: devastante da vicino, inutile da lontano (gittata 389). Ha solo 2 colpi, poi ricarica. Abbatti il gruppo di bersagli da vicino.",
  go(S){tDummies(S,[tutAhead(320,-40),tutAhead(350,10),tutAhead(320,60)])},ok:S=>tAllDead(S.d),pr:S=>'Bersagli '+(3-tNAlive(S.d))+'/3'},
 {ch:5,t:'Il Cannone',load:['w1'],
  x:()=>"Il Cannone ha una gittata enorme (1620) e il colpo perfora tutto ciò che incontra, nemici e ostacoli. Un colpo alla volta e 4 s di ricarica; quando lo impugni la telecamera si allontana. I 3 bersagli sono in fila: allineali e abbattili con un colpo solo.",
  go(S){tDummies(S,[tutAhead(420,0),tutAhead(520,0),tutAhead(620,0)],{hp:60})},ok:S=>tAllDead(S.d),pr:S=>'Bersagli '+(3-tNAlive(S.d))+'/3'},
 {ch:5,t:'Il Lanciafiamme',load:['w2'],
  x:()=>"Il Lanciafiamme brucia tutto in un cono davanti a te (gittata 240). Chi prende fuoco continua a bruciare e a perdere vita per 4 secondi; bruciano anche alberi ed edifici. Gli ostacoli fermano le fiamme. Brucia i 3 bersagli.",
  go(S){tDummies(S,[tutAhead(300,-50),tutAhead(320,0),tutAhead(300,50)])},ok:S=>tAllDead(S.d),pr:S=>'Bersagli '+(3-tNAlive(S.d))+'/3'},
 {ch:5,t:'Il Lanciarazzi',load:['w3'],
  x:()=>"Il Lanciarazzi spara razzi esplosivi: l'esplosione (raggio 90) danneggia tutti quelli vicini, te compreso, e lascia un cratere. 4 razzi, poi una lunga ricarica (12 s). Non sparare a chi ti sta addosso! Distruggi il gruppo di 4 bersagli.",
  go(S){tDummies(S,[tutAhead(400,-24),tutAhead(400,24),tutAhead(446,-24),tutAhead(446,24)])},ok:S=>tAllDead(S.d),pr:S=>'Bersagli '+(4-tNAlive(S.d))+'/4'},
 {ch:5,t:'I Missili guidati',load:['w14'],
  x:()=>"I Missili guidati inseguono il bersaglio: punta il mirino vicino a un nemico visibile e, quando intorno a lui compaiono 4 angoli rossi, spara. I missili virano verso il bersaglio fino a gittata piena, ma i colpi nemici possono abbatterli. Colpisci il bersaglio volante che gira in cerchio.",
  go(S){const c=tutAhead(420,0,40),u=tutUnit(UK_JET,c[0],c[1],{frz:1,hp:45});S.d=[u];S.mv=[{u,cx:c[0],cy:c[1],r:170,a:0,w:.9}]},tick:(S,dt)=>moverTick(S,dt),ok:S=>tAllDead(S.d),pr:()=>'Abbatti il bersaglio volante'},
 // ---------- 6 · ABILITÀ E UPGRADE ----------
 {ch:6,t:"L'Esplosivo",at:'field',load:['w0','w12'],
  x:()=>"L'Esplosivo (casella 2) è una carica che lanci nel punto mirato, al massimo a 200 px: si ferma ed esplode quando un nemico le resta vicino per mezzo secondo, oppure dopo 10 s. Il danno è enorme. Lanciala in mezzo ai bersagli e allontanati.",
  go(S){tDummies(S,[tutAhead(380,-35),tutAhead(400,25),tutAhead(430,-10)])},ok:S=>tAllDead(S.d),pr:S=>'Bersagli '+(3-tNAlive(S.d))+'/3'},
 {ch:6,t:'I Fumogeni',load:['w0','u:smoke'],
  x:()=>"Il Fumogeno (casella 2) crea dove miri (entro 400 px) una nuvola di raggio 200 che dura 30 s: chi è a terra dentro il fumo si vede solo da vicinissimo. Vale per te e per i nemici: perfetto per avvicinarsi o per sganciarsi. Lancia un fumogeno.",
  go(S){S.n=smokes.length},ok:S=>smokes.length>S.n,pr:()=>'Lancia un fumogeno ('+(MOBILE?'tocca la casella 2':tutk('w2'))+')'},
 {ch:6,t:'La Torretta',load:['w0','u:turret'],
  x:()=>"La Torretta (casella 2) piazza davanti al mech una torretta alleata che spara da sola ai nemici vicini. Poi serve tempo per averne un'altra: l'anello verde nella casella mostra la ricarica. Piazza una torretta vicino ai bersagli e lasciala lavorare.",
  go(S){tDummies(S,[tutAhead(300,-50),tutAhead(320,60)],{hp:40})},tick(S){if(units.some(u=>u.plTurret))S.t=1},ok:S=>S.t&&tAllDead(S.d),pr:S=>(S.t?'✓':'☐')+' torretta piazzata · bersagli '+(2-tNAlive(S.d))+'/2'},
 {ch:6,t:'Il Wingman',load:['w0','u:wingman'],
  x:()=>"Il Wingman (casella 2) chiama un mech alleato che ti segue in formazione, combatte al tuo fianco e vola con te quando passi in Air. Ne puoi avere uno per ogni copia nelle caselle. Chiama il tuo wingman e abbattete insieme i bersagli.",
  go(S){tDummies(S,[tutAhead(250,-60),tutAhead(270,60)],{hp:40})},tick(S){if(units.some(u=>u.plWingman))S.w=1},ok:S=>S.w&&tAllDead(S.d),pr:S=>(S.w?'✓':'☐')+' wingman chiamato · bersagli '+(2-tNAlive(S.d))+'/2'},
 {ch:6,t:'Lo Scudo',load:['w0','u:shield'],
  x:()=>"Lo Scudo è passivo: assorbe del tutto il primo colpo che ricevi, poi si ricarica in 20 s (l'icona nella casella si riempie di azzurro). Più copie = più colpi assorbiti. Avvicinati alla torretta d'addestramento, lascia che ti colpisca e guarda lo scudo in azione.",
  go(S){const t=tutAhead(360,0,30);tutTurret(S,t[0],t[1],6)},tick:(S,dt)=>{turretTick(S,dt);if(P.shs&&P.shs.some(t=>t>0))S.s=1},ok:S=>S.s,pr:()=>'Fatti colpire dalla torretta'},
 {ch:6,t:'Lo Stealth',load:['w0','u:stealth'],
  x:()=>"Lo Stealth (casella 2) rende il mech quasi trasparente per 15 s: i nemici impiegano 4 volte di più a prendere la mira. La ricarica parte quando l'effetto finisce. Attivalo.",
  ok:()=>P.stl,pr:()=>'Attiva lo Stealth ('+(MOBILE?'casella 2':tutk('w2'))+')'},
 {ch:6,t:'Lo Slow motion',load:['w0','u:slowmo'],
  x:()=>"Lo Slow motion (casella 2) rallenta tutto il gioco al 25% per 6 secondi, mentre tu ti muovi al 75%: rallentano anche i proiettili in volo. Ricarica lunga (120 s). Attivalo.",
  ok:()=>SLOW.t>0,pr:()=>'Attiva lo Slow motion ('+(MOBILE?'casella 2':tutk('w2'))+')'},
 {ch:6,t:'La Granata nucleare',load:['w0','w13'],
  x:()=>"La Granata nucleare (casella 2) è l'arma più potente: la lanci entro 540 px e dopo 3 secondi distrugge tutto in un raggio di 300 px, edifici compresi. Anche te: lanciala lontano e allontanati! Ricarica di 3 minuti. Distruggi i bersagli laggiù.",
  go(S){tDummies(S,[tutAhead(520,-50),tutAhead(540,40),tutAhead(580,-10)])},ok:S=>tAllDead(S.d),pr:S=>'Bersagli '+(3-tNAlive(S.d))+'/3'},
 {ch:6,t:'Gli upgrade passivi',info:1,
  x:()=>"Molti upgrade non si attivano: basta averli in una casella. Rigenerazione (più vita, anche in Air), Energia (più scatti e fendenti), Plasmablade (lama più forte; una parata restituisce l'energia), Rianimazione (torni in piedi al 50% invece di morire), Proiettili perforanti, Radar eyes (i nemici appena spariti restano visibili e spari più lontano), Ricarica rapida, Agilità e Corazza.\nGli upgrade gialli valgono per il Grunt, i blu per l'Air, i bianchi per entrambi. Più copie dello stesso upgrade sommano l'effetto."},
 // ---------- 7 · I NEMICI ----------
 {ch:7,t:'Come ragiona il nemico',info:1,at:'field',load:['w0','w3','w1','w14','u:shield','u:regen'],
  x:()=>"I nemici veri non stanno fermi. Quando ti vedono danno l'allarme alla squadra e ai vicini, prendono la mira (serve qualche istante di vista continua) e sparano a raffiche. Alcuni ti aggirano sui fianchi, scattano di lato, corrono mentre sparano. Se ti perdono di vista vanno a cercarti dove ti hanno visto l'ultima volta.\nOra li affronterai uno alla volta: per ognuno "+TUTK.next()+" quando sei pronto. Hai Mitraglia, Lanciarazzi, Cannone, Missili guidati, Scudo e Rigenerazione. Se vieni distrutto riparti dall'inizio del passo."}];
// nemici, uno per passo
const TUT_FOES=[
 ['Il Mech',UK_MECH,1,520,"Il Mech è il nemico più comune: combatte muovendosi, scatta di lato quando lo miri e, mentre ricarica, ti attacca con la lama se gli sei vicino. In squadra si dividono per aggirarti."],
 ['La Torretta',UK_TUR,1,800,"La Torretta è fissa ma ha una gittata tripla e non ricarica mai. Avvicinati sfruttando le coperture e muovendoti di lato, oppure colpiscila da lontano con il Cannone."],
 ['Il Cecchino',UK_SNIP,1,850,"Il Cecchino spara col cannone da molto lontano e anticipa i tuoi movimenti: non restare fermo allo scoperto, cambia spesso direzione e accorcia la distanza."],
 ['Lo Swordman',UK_SWD,1,520,"Lo Swordman ti corre addosso e colpisce con la spada; da lontano usa solo una pistola. Tienilo a distanza, oppure para i suoi fendenti con la tua lama."],
 ['I Kamikaze',UK_KAMI,2,700,"I Kamikaze volano dritti verso di te ed esplodono quando ti arrivano addosso. Abbattili prima che arrivino: bastano pochi colpi."],
 ['Il Jet',UK_JET,1,700,"Il Jet vola sopra gli ostacoli e ti gira intorno. Puoi colpirlo anche da terra, ma in Air lo insegui meglio; i Missili guidati sono l'arma ideale."],
 ["L'APC",UK_APC,1,600,"L'APC è un blindato veloce con una torretta che ruota per conto suo: resiste come una torretta e non sta mai fermo."],
 ['Il Carro pesante',UK_TANK,1,650,"Il Carro pesante ha una corazza spessa: ogni colpo perde parte del danno, quindi la Mitraglia fa pochissimo. Usa Lanciarazzi, Cannone o Missili guidati, e non restare vicino a quello che colpisce: le sue granate esplodono."],
 ['Il Dirigibile',UK_BLIMP,1,700,"Il Dirigibile è una fortezza volante con tre torrette indipendenti (shotgun, mitraglia e razzi). È lento ma resistente: attaccalo da un lato dove ti vede una torretta sola e muoviti sempre."],
 ['Infiltrati e guardie',UK_HUM,3,420,"Infiltrati e guardie sembrano civili qualunque, ma estraggono l'arma appena sei a tiro. Hanno poca vita. Tre di loro si nascondono qui intorno: scoprili ed eliminali."],
 ["Il Bersaglio d'élite",UK_ELITE,1,600,()=>"Il Bersaglio d'élite è un comandante: corazza pesante, 4 scudi che assorbono un colpo ciascuno, rigenerazione rapida e una rianimazione. Nelle missioni è spesso l'obiettivo. Usa tutto quello che hai (o "+(MOBILE?'SALTA':'Tab')+" se è troppo difficile)."]];
for(const[t,k,n,d,x]of TUT_FOES)TUT_STEPS.push({ch:7,t,wait:1,x:()=>typeof x=='function'?x():x,
 go(S){S.e=[];for(let i=0;i<n;i++){const p=k===UK_HUM?tutAhead(d,(i-1)*260,20):tutAhead(d,(i-(n-1)/2)*180,k===UK_TANK||k===UK_BLIMP?40:30);const u=tutUnit(k,p[0],p[1],{hunt:k!==UK_HUM&&k!==UK_TUR});if(k===UK_HUM){u.st=0;u.h=Math.random()*TAU}S.e.push(u)}S.ar=k===UK_HUM?[]:S.e},
 ok:S=>tAllDead(S.e),pr:S=>n>1?'Nemici eliminati '+(n-tNAlive(S.e))+'/'+n:'Elimina il nemico'});
TUT_STEPS.push(
 // ---------- 8 · I VEICOLI ----------
 {ch:8,t:'Salire su un veicolo',at:'field',load:['w0'],skip:()=>!tutVeh('car'),
  x:()=>"Sulla mappa ci sono veicoli guidabili. Avvicinati all'auto (il cerchio) finché compare la scritta, poi "+(MOBILE?'tocca SALI':'premi '+tutk('veh'))+" per salire. A bordo i colpi li prende il veicolo: la barra arancione mostra la sua vita.",
  go(S){const v=tutVehReset('car');S.mk=[{x:v.x,y:v.y,r:46,t:'AUTO'}]},tick(S){const v=tutVeh('car');if(v)S.mk=[{x:v.x,y:v.y,r:46,t:'AUTO'}]},ok:()=>P.vid>=0&&P.vid===tutT().tv.car.id,pr:()=>'Sali sull’auto'},
 {ch:8,t:'Guidare',skip:()=>!tutVeh('car'),
  x:()=>(MOBILE?"Il joystick indica dove andare: l'auto sterza da sola verso quella direzione e accelera.":"Con le auto "+tutk('up')+" accelera, "+tutk('down')+" frena e fa retromarcia, "+tutk('left')+" e "+tutk('right')+" sterzano, "+tutk('dash')+" è il turbo.")+" Investire i nemici li danneggia (e i civili li uccide!). Passa dentro i 4 cerchi.",
  go(S){S.k=0;S.L=[tFL(320,300),tFL(820,260),tFL(860,760),tFL(360,800)].map(p=>tutFree(p[0],p[1],40,1))},tick(S){wpTick(S,S.L,80,()=>P.vid===tutT().tv.car.id)},ok:S=>S.k>=4,pr:S=>(P.vid===tutT().tv.car.id?'':'Torna sull’auto · ')+'Cerchi '+S.k+'/4'},
 {ch:8,t:'Scendere',
  x:()=>(MOBILE?'Tocca ESCI':'Premi '+tutk('veh'))+" per scendere. Se il veicolo viene distrutto con te a bordo, vieni sbalzato fuori. Il veicolo resta dove l'hai lasciato: puoi riprenderlo quando vuoi.",
  ok:()=>!(P.vid>=0),pr:()=>'Scendi dal veicolo'},
 {ch:8,t:'Il Carro armato',skip:()=>!tutVeh('tank'),
  x:()=>"Il Carro armato è lento ma molto corazzato e schiaccia alberi e ostacoli leggeri. Ha due armi, che scegli con "+(MOBILE?'le caselle 1 e 2':tutk('w1')+' e '+tutk('w2'))+": un cannone a granate esplosive e una mitragliera. Sali sul carro e distruggi i 2 bersagli.",
  go(S){const v=tutVehReset('tank');S.mk=[{x:v.x,y:v.y,r:52,t:'CARRO'}];const a=Math.atan2(tutFieldInfo().cy-v.y,tutFieldInfo().cx-v.x);tDummies(S,[tutFree(v.x+Math.cos(a)*520-Math.sin(a)*90,v.y+Math.sin(a)*520+Math.cos(a)*90,24,1),tutFree(v.x+Math.cos(a)*560+Math.sin(a)*90,v.y+Math.sin(a)*560-Math.cos(a)*90,24,1)])},
  tick(S){const v=tutVeh('tank');if(P.vid===tutT().tv.tank.id){S.t=1;S.mk=[]}else if(v&&!S.t)S.mk=[{x:v.x,y:v.y,r:52,t:'CARRO'}]},ok:S=>S.t&&tAllDead(S.d),pr:S=>(S.t?'✓':'☐')+' sul carro · bersagli '+(2-tNAlive(S.d))+'/2'},
 {ch:8,t:'Il Jet',skip:()=>!tutVeh('jet'),
  x:()=>"Il Jet vola sempre, veloce e sopra tutto: si guida come l'Air (vira e accelera) e ha cannoncino e missili aria-terra. Scendi dal carro, sali sul jet e passa nei 3 cerchi in volo.",
  go(S){const v=tutVehReset('jet');S.k=0;S.L=[tFL(700,1500),tFL(1700,1600),tFL(1500,600)];S.mk=[{x:v.x,y:v.y,r:46,t:'JET'}]},
  tick(S){if(P.vid===tutT().tv.jet.id)wpTick(S,S.L,130);else{const v=tutVeh('jet');if(v)S.mk=[{x:v.x,y:v.y,r:46,t:'JET'}]}},ok:S=>S.k>=3,pr:S=>(P.vid===tutT().tv.jet.id?'':'Sali sul jet · ')+'Cerchi '+S.k+'/3'},
 {ch:8,t:'La Dropship',skip:()=>!tutVeh('ds'),
  x:()=>"La Dropship sta a raso terra (si guida come il Grunt) oppure sale in quota con "+TUTK.mode()+" (in quota spara in ogni direzione). Ha 7 posti: in cooperativa i compagni salgono come passeggeri. Sali, porta la dropship in quota e poi riportala a terra.",
  go(S){const v=tutVehReset('ds');S.mk=[{x:v.x,y:v.y,r:56,t:'DROPSHIP'}]},
  tick(S){if(P.vid===tutT().tv.ds.id){S.mk=[];if(P.air)S.a=1;else if(S.a)S.b=1}else{const v=tutVeh('ds');if(v)S.mk=[{x:v.x,y:v.y,r:56,t:'DROPSHIP'}]}},ok:S=>S.b,pr:S=>(S.a?'✓':'☐')+' in quota  '+(S.b?'✓':'☐')+' di nuovo a terra'},
 {ch:8,t:"L'Escavatore",skip:()=>!tutVeh('exc'),
  x:()=>"L'Escavatore è un mezzo civile: niente armi, ma la sua pala ("+TUTK.melee()+") fa il triplo dei danni della lama e arriva lontano. Sali e demolisci le 3 casse con la pala.",
  go(S){const v=tutVehReset('exc');S.mk=[{x:v.x,y:v.y,r:50,t:'ESCAVATORE'}];const a=Math.atan2(tutFieldInfo().cy-v.y,tutFieldInfo().cx-v.x);S.obs=[0,1,2].map(i=>{const p=tutFree(v.x+Math.cos(a)*(170+i*70)-Math.sin(a)*(i-1)*60,v.y+Math.sin(a)*(170+i*70)+Math.cos(a)*(i-1)*60,30,1);return tutBlk(p[0],p[1],a,50,50,200)})},
  tick(S){if(P.vid===tutT().tv.exc.id){S.e=1;S.mk=[]}else if(!S.e){const v=tutVeh('exc');if(v)S.mk=[{x:v.x,y:v.y,r:50,t:'ESCAVATORE'}]}},ok:S=>S.e&&S.obs.every(o=>o.dead),pr:S=>(S.e?'✓':'☐')+' sull’escavatore · casse '+S.obs.filter(o=>o.dead).length+'/3'},
 {ch:8,t:'Riparazioni',info:1,
  x:()=>"Un veicolo danneggiato si ripara fermandosi vicino a un'armeria e "+(MOBILE?'toccando RIP':'premendo '+tutk('reload'))+". Sui mezzi senza armi le caselle restano quelle del Grunt; sui mezzi armati le caselle scelgono le armi del mezzo."},
 // ---------- 9 · IL MONDO ----------
 {ch:9,t:"L'armeria",at:'arm',skip:()=>!tutSpot('arm'),
  x:()=>"Gli edifici con il bordo verde tratteggiato e le armi incrociate sono armerie: avvicinati e "+(MOBILE?'tocca ARM':'premi '+tutk('reload'))+" per aprire il menu e cambiare armi e upgrade delle 6 caselle (ti ho rimesso la tua configurazione). Prepara quella che userai nell'esame finale e conferma.",
  go(S){TUT.armOk=1;tutLoad(TUT.saved||['w0','w1']);const A=tutSpot('arm');S.mk=[{x:A.o.x,y:A.o.y,r:0,t:'ARMERIA'}]},tick(S){if(G.menu)S.o=1;else if(S.o){S.c=1;TUT.examLoad=loadout.slice()}},ok:S=>S.c,pr:S=>S.o?'Scegli e conferma':'Apri il menu dell’armeria'},
 {ch:9,t:'Gli edifici speciali',at:'hos',skip:()=>!tutSpot('hos'),
  x:()=>"Altri edifici con il bordo tratteggiato colorato danno un potenziamento a tempo ("+(MOBILE?'pulsante USA':tutk('reload'))+"): Ospedale (arancio, rigenerazione), Officina (grigio, corazza), Radar (viola, nemici visibili nella nebbia), Generatore (bianco, energia). La Centrale di polizia (blu), se colpita, fa uscire poliziotti che sparano a chiunque; distruggere una Prigione (marrone) libera prigionieri che diventano tuoi wingman. Usa l'ospedale qui vicino.",
  go(S){TUT.armOk=0;const H=tutSpot('hos');S.mk=[{x:H.o.x,y:H.o.y,r:0,t:'OSPEDALE'}]},ok:()=>P.bf&&P.bf.hos>0,pr:()=>'Prendi la rigenerazione dell’ospedale'},
 {ch:9,t:'Le caserme',info:1,
  x:()=>"Le caserme nemiche (bordo rosso tratteggiato e stella bianca) generano nuovi nemici a intervalli regolari, finché non le distruggi: in molte missioni conviene raderle al suolo per prime. Le missioni normali hanno un obiettivo (scortare, sabotare, recuperare...) e poi l'estrazione: raggiungi il cerchio azzurro e aspetta la dropship."},
 // ---------- 10 · ESAME FINALE ----------
 {ch:10,t:"L'esame finale",info:1,
  x:()=>"Esame finale: una caserma nemica è presidiata da una squadra. Distruggi la caserma e tutti i nemici, poi torna al punto di estrazione (il cerchio azzurro) e aspetta la dropship. Userai la configurazione scelta in armeria. Buona fortuna, recluta!"},
 {ch:10,t:'Esame: distruggi la caserma',keep:1,at:'field',
  x:()=>"Distruggi la caserma (bordo rosso) e tutti i nemici, poi raggiungi l'estrazione. Se vieni distrutto riparti dal poligono, ma la caserma e i nemici restano come li hai lasciati.",
  go(S){tutLoad(TUT.examLoad||TUT_EXAM_LOAD);const b=tutT().exb||(tutT().exb=tutExamBld());S.b=b;S.e=[];if(!b)return;
   if(!b.bar){b.bar=1;b.pal0=b.pal;b.pal=PAL_BAR;b.hp=b.m=Math.round(b.hp*BAR_HP);b.barTimer=BAR_T*.5;BAR.push(b)}G.cap=3;
   const sq=GID++,pt=(d,a)=>{for(let t=0;t<40;t++){const r=d+t*6,x=b.x+Math.cos(a+t*.7)*r,y=b.y+Math.sin(a+t*.7)*r;if(tOkLand(x,y,26))return[x,y]}return freeNear(b.x+Math.cos(a)*d,b.y+Math.sin(a)*d,26)};
   for(let i=0;i<3;i++){const p=pt(b.r+90,i*2.1);const u=mkUnit(UK_MECH,p[0],p[1],sq);u.ms=1;u.tut=2;S.e.push(u)}
   {const p=pt(b.r+170,1);const u=mkUnit(UK_SNIP,p[0],p[1],-1);u.ms=1;u.tut=2;S.e.push(u)}
   {const p=pt(b.r+60,4);const u=mkUnit(UK_TUR,p[0],p[1],-1);u.ms=1;u.tut=2;S.e.push(u)}},
  tick(S){if(MS.ex||!S.b){S.mk=[];S.ar=[];return}const left=units.filter(u=>u.k<UK_HUM&&!u.nav&&!u.sec);S.ar=S.b.dead?left.map(u=>[Math.hypot(u.x-P.x,u.y-P.y),u]).sort((a,b)=>a[0]-b[0]).slice(0,2).map(p=>p[1]):[];S.mk=S.b.dead?[]:[{x:S.b.x,y:S.b.y,r:0,t:'CASERMA'}];   // frecce: prima la caserma, poi i 2 nemici più vicini
   if(BAR.every(o=>o.dead)&&!left.length){tutSaveProg(TUT_CH.length,1);TUT.done=1;TUT.startCh=1;objDone('Caserma e nemici distrutti.')}},
  ok:()=>false,pr:S=>MS.ex?'Torna al punto di estrazione':'Caserma '+(S.b&&S.b.dead?'distrutta ✓':'in piedi')+' · nemici '+units.filter(u=>u.k<UK_HUM&&!u.nav&&!u.sec).length}
);
const tutChFirst=ch=>{const i=TUT_STEPS.findIndex(s=>s.ch>=ch);return i<0?0:i};
const tutCur=()=>TUT_STEPS[TUT.i];

// ===== motore dei passi =====
function tutBegin(ch){TUT.saved=loadout.slice();TUT.startCh=clamp(ch|0,1,TUT_CH.length);TUT.examLoad=null;TUT.done=0}   // dalla lobby: si ricorda l'equipaggiamento del giocatore
function tutEnd(){if(TUT.saved){for(let i=0;i<loadout.length;i++)loadout[i]=TUT.saved[i]||null;TUT.saved=null}TUT.on=0;TUT.armOk=0;tutLobby()}   // uscita (toMenu): equipaggiamento di prima
function tutStart(){TUT.on=1;TUT.dead=0;TUT.fd=0;TUT.qT=0;TUT.lastCh=0;TUT.armOk=0;G.cap=0;
 tutCleanField();
 tutGoto(tutChFirst(TUT.startCh))}
// civili il cui percorso entra nel poligono: spariscono (niente omini da non colpire in mezzo ai bersagli)
function tutCleanField(){for(let i=0;i<CIV.n;i++){if(CIV.d[i])continue;const r=CIV.rd[CIV.r[i]];if(r&&r.p.some(p=>inField(p[0],p[1],-60)))CIV.d[i]=3}}
function tutGoto(i){const old=TUT.S;tutClear(old);TUT.i=i;TUT.S={};TUT.t=0;TUT.dT=0;TUT.min=0;   // ogni passo nuovo: pannello di nuovo intero
 const st=tutCur();if(!st){tutFinish();return}
 if(st.skip&&st.skip()){tutGoto(i+1);return}
 if(st.ch!==TUT.lastCh){TUT.lastCh=st.ch;tutSaveProg(st.ch);TUT.armOk=0}
 if(st.load)tutLoad(st.load);
 if(st.at){const s=tutSpot(st.at),far=s&&(st.at=='field'?!inField(P.x,P.y,0):Math.hypot(P.x-s.x,P.y-s.y)>300);if(s&&(st.tp||far))tutTp(s.x,s.y)}   // nel poligono: si resta dove si è
 TUT.ph=st.wait?'read':'run';if(!st.wait)tutSetup()}
function tutSetup(){const st=tutCur();try{if(st.go)st.go(TUT.S)}catch(e){console.warn('Tutorial: passo',st.t,e)}}
function tutNext(){sfx(SFX_LIST.toGrunt,.4);tutGoto(TUT.i+1)}
function tutFinish(){TUT.on=0;tutSaveProg(TUT_CH.length,1);TUT.startCh=1;finish(2,'Tutorial completato! Sei pronto per il campo di battaglia.')}
// Invio / AVANTI
function tutAdvance(){const st=tutCur();if(!st)return;
 if(TUT.ph=='read'){TUT.ph='run';tutSetup();sfx(SFX_LIST.toGrunt,.4);return}
 if(TUT.ph=='done'||st.info)tutNext()}
function tutSkip(){const st=tutCur();if(!st)return;if(st.ch===TUT_CH.length&&!st.info){tutFinish();return}tutNext()}
function tutQuit(){if(TUT.qT>0){TUT.qT=0;toMenu();return}TUT.qT=3;say(MOBILE?'Tocca di nuovo ESCI per lasciare il tutorial':'Premi di nuovo Q per lasciare il tutorial')}
// tasti (chiamata dal gestore dei tasti di AGgame.js): true = tasto usato dal tutorial
function tutKey(e){if(!TUT.on||e.repeat||G.over)return false;for(const a in KEYBIND)if(KEYBIND[a].k===e.code)return false;   // un tasto già assegnato a un comando resta al comando
 if(e.code==='Enter'||e.code==='NumpadEnter'){tutAdvance();return true}
 if(e.code==='Tab'){tutSkip();return true}
 if(e.code==='KeyQ'){tutQuit();return true}
 if(e.code==='KeyH'){TUT.min=TUT.min?0:1;return true}
 return false}
// parata (da bulletsStep in AGsim.js): un colpo della torretta d'addestramento fermato dalla lama del giocatore
function tutParry(sl,b){if(TUT.on&&sl&&sl.id===NET.id&&b&&b.ttur)TUT.S.p=(TUT.S.p|0)+1}
// tocco sui pulsanti del pannello (tablet)
function tutTouch(x,y){if(!TUT.on||G.over)return false;for(const b of TUT.btns)if(x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]){b[4]();return true}
 const p=TUT.panel;if(p&&x>=p[0]&&x<=p[2]&&y>=p[1]&&y<=p[1]+48){TUT.min=TUT.min?0:1;return true}return false}   // tocco sull'intestazione del pannello (capitolo e titolo): lo riduce o lo ingrandisce · il resto del pannello lascia passare il joystick
// ogni fotogramma (dalla missione: tick)
function tutTick(dt){if(!TUT.on)return;TUT.t+=dt;TUT.qT=Math.max(0,TUT.qT-dt);
 // mech distrutto: dopo un attimo si riparte dall'inizio del passo
 if(P.hp<=0){TUT.dead+=dt;if(TUT.dead>=1.6){TUT.dead=0;tutRespawn()}return}
 const st=tutCur();if(!st)return;const S=TUT.S;
 if(TUT.ph=='read')return;
 try{if(st.tick)st.tick(S,dt)}catch(e){console.warn('Tutorial: tick',st.t,e)}
 if(TUT.ph=='run'&&!st.info&&st.ok&&st.ok(S)){TUT.ph='done';TUT.dT=1.6;sfx(SFX_LIST.toAir,.6);say('Fatto!')}
 else if(TUT.ph=='done'&&(TUT.dT-=dt)<=0)tutNext()}
function tutRespawn(){const st=tutCur();if(P.vid>=0)vehLeave(P,P.x,P.y,P.mh||0);applyLoadout(P);resetPlayer(P);
 if(st&&st.load)tutLoad(st.load);else if(st&&st.ch===TUT_CH.length)tutLoad(TUT.examLoad||TUT_EXAM_LOAD);
 const s=tutSpot(st&&st.at)||tutSpot(TUT_STEPS.slice(0,TUT.i+1).reverse().find(q=>q.at).at)||tutSpot('field');tutTp(s.x,s.y);
 say('Mech ripristinato: riprova');
 if(st&&!st.keep&&TUT.ph!=='read'){tutClear(TUT.S);TUT.S={};TUT.ph='run';tutSetup()}}

// ===== la missione "Tutorial" (fuori dall'elenco: niente misDef, così MIS_N e il menu delle missioni non cambiano) =====
MIS[TUT_ID]={id:TUT_ID,name:'Tutorial',
 story:"Addestramento: prima di mandarti al fronte voglio vedere come te la cavi. Imparerai a muoverti, sparare, volare, usare armi e abilità, a riconoscere i nemici e a guidare i veicoli. Segui le istruzioni del pannello: qui nessuno ti giudica... a parte me.",
 noEnemy:1,noPatrol:1,tickAfterExt:1,
 ext:Object.assign({},EXT_DEF,{win:'Tutorial completato! Sei pronto per il campo di battaglia.'}),
 // mappa: niente caserme; poligono d'addestramento sgombro da alberi e rocce
 static(){for(const o of BAR){o.bar=0;o.hp=o.m=Math.round(o.hp/BAR_HP);if(o.pal0!=null)o.pal=o.pal0}BAR.length=0;MD.tut={};
  for(const o of M.obs){if(o.dead||(o.t!='t'&&o.ty!='rock'))continue;const l=baseLoc(o.x,o.y),m=o.r+10;if(l[0]>TUT_F.u0-m&&l[0]<TUT_F.u1+m&&l[1]>TUT_F.v0-m&&l[1]<TUT_F.v1+m){o.dead=1;o.nrb=1}}
  if(M.bio)for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const l=baseLoc(i*TC+TC/2,j*TC+TC/2);if(l[0]>TUT_F.u0-40&&l[0]<TUT_F.u1+40&&l[1]>TUT_F.v0-40&&l[1]<TUT_F.v1+40&&M.bio[j*GW+i]==1)M.bio[j*GW+i]=0}   // niente sottobosco disegnato nello sfondo: il poligono è un prato
  return true},
 // veicoli del tutorial, in fila sul lato del poligono (dal seed, uguali a ogni partita)
 vehs(add){const T=tutT();T.tv={};for(const[k,n,u,v]of TUT_VEH){const i=VEH_T.findIndex(t=>t.n==n);if(i<0)continue;const p=tFL(u,v),h=baseAng(-Math.PI/2),id=VHC.list.length;if(add(i,p[0],p[1],h))T.tv[k]={id,x:p[0],y:p[1],h}}},
 spawn(){tutStart()},
 tick(dt){tutTick(dt)},
 marks(){},info:()=>({t:'',f:-1}),
 drawWorld(pu){tutDrawWorld(pu)}};
MIS_NAMES[TUT_ID]='Tutorial';MISSION_STORY[TUT_ID]=MIS[TUT_ID].story;

// ===== disegno nel mondo: cerchi da raggiungere, bersagli, torretta d'addestramento =====
function tutDrawWorld(pu){if(!TUT.on)return;const S=TUT.S;ctx.save();
 for(const m of S.mk||[]){if(!m.r)continue;ctx.strokeStyle='rgba(125,255,138,'+(.55+.4*pu)+')';ctx.lineWidth=5;ctx.beginPath();ctx.arc(m.x,m.y,m.r,0,TAU);ctx.stroke();
  ctx.fillStyle='rgba(125,255,138,.10)';ctx.fill();ctx.setLineDash([10,10]);ctx.lineWidth=2;ctx.beginPath();ctx.arc(m.x,m.y,m.r+10+6*pu,0,TAU);ctx.stroke();ctx.setLineDash([]);
  if(m.t){ctx.font='bold 15px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(m.t,m.x,m.y-m.r-14);ctx.fillStyle='#7dff8a';ctx.fillText(m.t,m.x,m.y-m.r-14)}}
 for(const u of units){if(!(u.tdm||u.ttur)||u.dead||!(u.va>.03))continue;const r=UT[u.k].r+12;ctx.globalAlpha=u.va;ctx.strokeStyle=u.ttur?'rgba(255,154,58,.9)':'rgba(255,210,63,.9)';ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.beginPath();ctx.arc(u.x,u.y,r+3*pu,0,TAU);ctx.stroke();ctx.setLineDash([]);
  ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';ctx.fillStyle=u.ttur?'#ff9a3a':'#ffd23f';ctx.fillText(u.ttur?'TORRETTA D’ADDESTRAMENTO':'BERSAGLIO',u.x,u.y-r-8);ctx.globalAlpha=1}
 ctx.restore()}

// ===== pannello del tutorial (al posto del riquadro della missione) e frecce verso gli obiettivi =====
function tutWrap(t,w){const out=[];for(const par of String(t).split('\n')){let line='';for(const word of par.split(' ')){const s=line?line+' '+word:word;if(ctx.measureText(s).width>w&&line){out.push(line);line=word}else line=s}out.push(line)}return out}
function tutArrow(x,y,c,lbl){const sx=(x-camX)*zoom,sy=(y-camY)*zoom;if(sx>40&&sx<W-40&&sy>40&&sy<H-40)return;
 const cx=W/2,cy=H/2,dx=sx-cx,dy=sy-cy,k=Math.min((W/2-40)/Math.abs(dx||1e-6),(H/2-60)/Math.abs(dy||1e-6)),ex=cx+dx*k,ey=Math.max(60,cy+dy*k),a=Math.atan2(dy,dx);
 ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle=c;ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-10,-11);ctx.lineTo(-10,11);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
 ctx.fillStyle='#fff';ctx.font='bold 12px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText(lbl||(Math.round(Math.hypot(x-P.x,y-P.y))+' m'),ex-Math.cos(a)*32,ey-Math.sin(a)*32+4)}
function tutHud(p){const st=tutCur(),S=TUT.S;ctx.save();
 // frecce: cerchi, nemici da trovare, bersagli fuori schermo, estrazione
 if(TUT.on&&st){for(const m of S.mk||[])tutArrow(m.x,m.y,'#7dff8a');
  for(const u of S.ar||[])if(tAlive(u))tutArrow(u.x,u.y,'#ff5a4a');
  if(!S.ar)for(const u of S.d||[])if(tAlive(u)&&u.va>.03)tutArrow(u.x,u.y,'#ffd23f')}
 if(MS.ex==1)tutArrow(EXT[0],EXT[1],'#5ee0c0');
 // dissolvenza del teletrasporto
 if(TUT.fd>0){ctx.fillStyle='rgba(0,0,0,'+TUT.fd+')';ctx.fillRect(0,0,W,H);TUT.fd=Math.max(0,TUT.fd-.03)}
 if(!st||G.over){ctx.restore();return}
 const x0=12,y0=HUD_OPEN?Math.round(12+(98+(5+Object.keys(others).length)*17+4)*HUD_SCALE+10):94,pw=Math.round(Math.min(MOBILE?380:450,W*.46)),pad=12,iw=pw-2*pad;
 let fs=MOBILE?12:13;const maxH=H-y0-16;let body,lh,ph;
 for(let tr=0;tr<4;tr++){ctx.font=fs+'px system-ui,sans-serif';body=TUT.min?[]:tutWrap(st.x(),iw);lh=fs+4;ph=pad+16+22+body.length*lh+10+20+(MOBILE?40:18)+pad;if(ph<=maxH||fs<=10)break;fs--}
 TUT.panel=[x0,y0,x0+pw,y0+ph];ctx.fillStyle='rgba(8,14,8,.80)';ctx.fillRect(x0,y0,pw,ph);ctx.strokeStyle='#3fae4a';ctx.lineWidth=2;ctx.strokeRect(x0+1,y0+1,pw-2,ph-2);
 const inCh=TUT_STEPS.filter(s=>s.ch===st.ch),k=inCh.indexOf(st)+1;let y=y0+pad+11;
 ctx.textAlign='left';ctx.font='bold 11px system-ui,sans-serif';ctx.fillStyle='#ffd23f';ctx.fillText('TUTORIAL · CAPITOLO '+st.ch+'/'+TUT_CH.length+' · '+TUT_CH[st.ch-1].toUpperCase(),x0+pad,y);
 ctx.textAlign='right';ctx.fillStyle='#9bd3a1';ctx.fillText('passo '+k+'/'+inCh.length+(TUT.min?'  ▸':'  ▾'),x0+pw-pad,y);ctx.textAlign='left';
 y+=22;ctx.font='bold 17px system-ui,sans-serif';ctx.fillStyle='#fff';ctx.fillText(st.t,x0+pad,y);y+=8;
 ctx.font=fs+'px system-ui,sans-serif';ctx.fillStyle='#dfe9dc';for(const l of body){y+=lh;ctx.fillText(l,x0+pad,y)}
 y+=24;ctx.font='bold 13px system-ui,sans-serif';
 let obj,oc='#ffd23f';
 if(P.hp<=0){obj='Mech distrutto: si riparte dall’inizio del passo…';oc='#ff6a5a'}
 else if(TUT.ph=='read'){obj=(MOBILE?'Tocca AVANTI':'Premi Invio')+' quando sei pronto';oc='#5ee0c0'}
 else if(TUT.ph=='done'){obj='✓ Fatto!';oc='#7dff8a'}
 else if(st.info){obj=(MOBILE?'Tocca AVANTI':'Premi Invio')+' per continuare';oc='#5ee0c0'}
 else{try{obj='▶ '+(st.pr?st.pr(S):'')}catch(_){obj='▶'}}
 ctx.fillStyle=oc;for(const l of tutWrap(obj,iw).slice(0,2)){ctx.fillText(l,x0+pad,y);y+=16}
 TUT.btns=[];
 if(MOBILE){const by=y0+ph-pad-30,can=TUT.ph=='read'||TUT.ph=='done'||st.info,bs=[['AVANTI',can?'#3fd05a':'#555',()=>{if(can)tutAdvance()}],['SALTA','#ffd23f',tutSkip],[TUT.qT>0?'CONFERMA':'ESCI','#ff6a5a',tutQuit]],bw=(iw-16)/3;
  bs.forEach((b,i)=>{const bx=x0+pad+i*(bw+8);ctx.fillStyle='rgba(20,40,20,.9)';ctx.fillRect(bx,by,bw,30);ctx.strokeStyle=b[1];ctx.lineWidth=2;ctx.strokeRect(bx,by,bw,30);ctx.fillStyle=b[1];ctx.font='bold 13px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText(b[0],bx+bw/2,by+20);TUT.btns.push([bx-4,by-6,bx+bw+4,by+36,b[2]])});ctx.textAlign='left'}
 else{ctx.font='11px system-ui,sans-serif';ctx.fillStyle='#8fa38f';ctx.fillText(TUT.qT>0?'Premi di nuovo Q per uscire dal tutorial':'Invio avanti · Tab salta il passo · H riduci · Q esci',x0+pad,y0+ph-pad)}
 ctx.restore()}

// ===== lobby: menu dei capitoli =====
function tutLobby(){const sel=$('lobTut');if(!sel)return;const pr=tutLoadProg(),cur=sel.value;sel.innerHTML='';
 TUT_CH.forEach((n,i)=>{const o=document.createElement('option');o.value=String(i+1);o.textContent=(i+1)+'. '+n+(pr.done||i+1<pr.ch?'  ✓':i+1===pr.ch?'  ◀ da qui':'');sel.appendChild(o)});
 sel.value=cur&&+cur>=1?cur:String(pr.done?1:pr.ch)}
