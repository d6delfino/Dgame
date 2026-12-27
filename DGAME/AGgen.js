'use strict';
/* AIRGRUNT · AGgen.js — MOTORE DEL GENERATORE DI MAPPE (esterni).
     PARTE 1  MOTORE: genMap e gli stadi, dal seed alla mappa (legge temi e cataloghi da AGgenCat.js)
     PARTE 2  ARREDO: gDecor, l'ultima fase; decide tutto ciò che lo sfondo (AGbake.js) dipinge sopra il terreno */

/* ═══ PARTE 1 ═══ MOTORE DEL GENERATORE DI MAPPE (esterni).
   Il motore non contiene temi né costruzioni: legge il tema (AGgenCat.js) e sceglie voci dai cataloghi (AGgenCat.js).
   Tutto nasce dal seed: host e client ottengono la stessa mappa; in rete viaggia solo il seed (e il numero del tema).

   PIPELINE (genMap): il tipo di spazio del tema (space) sceglie gli stadi. Qui sotto il terreno all'aperto ('land', gLand);
   gli interni ('rooms': stanze, corridoi, vuoto attorno) hanno gli stessi passi con i loro stadi in AGgenIn.js (gRooms) e i loro cataloghi in AGgenIn.js:
   layout → sagoma → stanze con forma e tipo → collegamenti (albero + anelli) → muri e porte → arredo (kit, schemi comuni con gli esterni) → vuoto → rifiniture.
   0 piano        quali distretti costruire: profilo di densità × tema, distretti chiesti dalla missione        gPlan
   1 natura       costa, quote, porti, laghi, fiumi, isole, boschi, rocce (generatore casuale del seme)        genNature (AGmap.js)
   2 distretti    centri tematici, piazzamento distanziato, poi per ogni distretto: zone → strade interne → lotti   gDistricts
   3 satelliti    piccoli siti attorno ai distretti                                                             gSats
   4 collegamenti autostrade, albero minimo + anelli fra i distretti, raccordi (A* che aggira le zone)          genRoads, connectRoads (AGmap.js)
   5 radure       spazi liberi chiesti dalle missioni                                                           missionKeep (AGmap.js)
   6 riempitivi   piccoli siti lungo le strade, tessuto urbano, edifici singoli                                gFillers
   7 dettagli     isole, ruderi, viali alberati, rive, mare; animali ed erba alta                               genDetail (AGmap.js), natGen (AGnature.js)
   7b paesaggio   del tema: crateri, massi, frane, poltiglia, geyser, barriere coralline, pannelli, escavatori   GFEAT (AGgenCat.js)
   7c vuoto       attorno alle costruzioni (stazione orbitale: si cammina solo su ciò che è costruito)         GLVOID (AGgenCat.js)
   8 rifiniture   rampe, cascate, indici, piazzali adattati, punti del deathmatch, navigazione                  finishMap (AGmap.js)
   9 arredo       acqua, lampioni, auto, scene, cortili, piazzali: tutto deciso qui, lo sfondo solo dipinge      gDecor (PARTE 2)
                  (gira dopo le missioni, che aggiungono piazzole e scene: la chiama la preparazione dello sfondo, decorPrep)
   Le costruzioni usano un generatore casuale PROPRIO (gKit): cambiare un catalogo non sposta la natura.
   gKit porta i valori del tema sulla mappa: valori per profilo di densità, natura (nat), distretti, palette degli edifici, regole su alberi, rocce e cupole.

   CONTRATTO DI USCITA — ciò che il resto del gioco legge dalla mappa (va rispettato da ogni tema e da ogni voce di catalogo)
   M.obs      tutti gli ostacoli veri {t:'b' edificio/muro/roccia/speciale | 't' albero, x,y,a,c,s,w,h,r,pr,an,hp,m,pal,id} (AGworld, AGsim, AGrender, AGnet, AGmis)
   M.blds     edifici (ty 'house' o speciali): tw = edificio di città, is = su un'isola, grp = gruppo, fz = pavimentazione (missioni: VIP, bersagli, meeting, caserme)
              flag che aggiungono missioni e armerie: bar, vipB, tg, rb, arm, sb · shape 'cruiser' = la nave del cantiere (missione cantiere)
   M.sites    distretti {k codice, id, x,y,r, a, ends [varchi], tone} · città: ds [zone {x,y,rad,tone}] · recinti: parts, w,h,T,sp · porto: piers
              k: g città · c base · i industria · k centrale · y cantiere · n silos · a aeroporto · t parco tecnologico · p porto · f fattoria · v villa · q cava · s arena
              (missioni: need/static/keep · civili: CIV_SITE · veicoli: VEH_T.at · sfondo: scene per k · strade: costo di attraversamento)
   M.comp     recinti che possono avere una caserma (c.bar = edificio caserma) · M.links collegamenti {lk:[sito,sito], pts, w} (convoglio, camion)
   M.keep     radure delle missioni · M.tspots punti delle torrette · M.dm punti del deathmatch · START, EXT partenza ed estrazione
   M.roads    strade {pts, w, ty (1 sterrato), cls hw|av|st|dirt, sw marciapiede, site (interna a un distretto)} + M.roadCells · M.junc incroci
   M.flat     superfici dipinte dallo sfondo: slab (t 0 città, 1 industria, 3 porto, 4 militare, 5 prato; soft, dt, big, box, ch, col), pslab, circ, park, lot,
              construction, lane, pipe, hvline, rail, field, yard, veh, motorpool, range, drill, basins, canal, transformer, stockpile, launchpad, drydock, pad, …
              zk = kit di arredo (tipo di zona / distretto / piccolo sito, GDECK) · col = pavimento [base, scuro] della zona
              dp = piano dell'arredo del piazzale (gDecor): tx texture, th tema, bd bordi, ln stradine e canali, A aree del tema, it oggetti — lo sfondo lo dipinge e basta
              park.pk laghetto del parco · vpark, circ, pool, basins, canal: la loro acqua la registra gDecor
   edifici    zk kit, ycol colore del cortile; da gDecor: ye larghezza del cortile, yd oggetti del cortile [{k,x,y,a,c}] in coordinate dell'edificio
   M.swat     acqua che rallenta sui piazzali e nelle superfici (canali, vasche, fontane, laghetti; passerelle escluse): la registra gDecor, la legge slabWet
   M.plats    terrazze artificiali {x,y,a,c,s,R,rects,walls,stairs,lvl} (quote in M.E: linea di vista, rampe; muri di contenimento disegnati da pCityLevels)
   M.zt, M.bio, M.own  per cella: tipo di zona (natura, civili), terreno, proprietario (strade, riempitivi) · M.sats satelliti {x,y,w,h,a,kind,ends,par}
   paesaggio dei temi (disegni in AGmapX.js): M.crat crateri · M.cany canyon · M.nslush, M.slow poltiglia · M.gey geyser · M.reef barriere ·
              M.vent bolle · M.orb stazione orbitale (plat, ix, ships, sats, pads, marks) · flat xsol pannelli, xpit cave · edifici th 'dome' cupole, ty 'xexc' escavatori
   Tutto il resto (acqua, quote, isole, moli, ponti, cascate, rampe) lo producono natura e rifiniture. */

// ====================================================================================================
// INGRESSO: genMap(seed) con il tema G.th (la chiamano partita, rete, campagna e prove)
// ====================================================================================================
// ingresso: il tipo di spazio del tema sceglie gli stadi (terreno all'aperto qui sotto, interni in AGgenIn.js). La chiamano la partita, la rete e le prove
const GSPACE={land:(seed,TH)=>gLand(seed,TH),rooms:(seed,TH)=>gRooms(seed,TH)};
function genMap(seed){let r;if(typeof ctHas==='function'&&ctHas(G.th|0,seed))r=genCity(seed);else{const TH=gTheme(G.th|0);r=GSPACE[TH.space||'land'](seed,TH)}flatsOffRoad();xexcShapes();if(typeof seaReefShapes==='function'&&M&&thExt()==='sea')seaReefShapes();return r}   // Città: nuovo generatore (AGcity.js) · pianeti: nuovo (AGcity.js) o vecchio, a sorte dal seme (GEN_VECCHIO in AGcity.js) · poi i veicoli disegnati fermi escono dalle carreggiate
// veicoli disegnati fermi (elementi piatti 'car', 'truck', 'veh') che cadono su una carreggiata: spostati di lato, appena oltre il bordo della strada più vicina
// (dalla parte in cui stavano già) · le carreggiate restano libere per il traffico civile in movimento · deterministico: uguale su host e client
function flatsOffRoad(){if(!M||!M.roads||!M.roads.length||!M.flat)return;
 for(const f of M.flat){if(f.k!=='car'&&f.k!=='truck'&&f.k!=='veh')continue;const r=f.r||(f.len?f.len/2:12);
  for(let it=0;it<3;it++){let best=null,bd=1e9;const a=M.roadCells.get(Math.floor(f.x/100)*1024+Math.floor(f.y/100));if(!a)break;
   for(const rd of a){if(rd.ty==1)continue;const q=segNear(rd.pts,f.x,f.y),lim=rd.w/2+r*.6;if(q[0]<lim&&q[0]-rd.w/2<bd){bd=q[0]-rd.w/2;best=[rd,q]}}
   if(!best)break;const[rd,q]=best,P0=rd.pts[q[3]],P1=rd.pts[q[3]+1],tx=P1[0]-P0[0],ty=P1[1]-P0[1],tl=Math.hypot(tx,ty)||1;
   let nx=-ty/tl,ny=tx/tl;if((f.x-q[1])*nx+(f.y-q[2])*ny<0){nx=-nx;ny=-ny}   // lato in cui si trova già
   const d=rd.w/2+r*.7+4;f.x=q[1]+nx*d;f.y=q[2]+ny*d}}}   // più passaggi: vicino a un incrocio può finire su un'altra strada
function gLand(seed,TH){
 const K0=mapKit(seed);M.th=G.th|0;                      // primitive di piazzamento (mapKit): la natura usa il generatore casuale del seme
 const K=gKit(K0,seed,TH),T=K.T;                         // stesso kit, con il generatore casuale delle costruzioni e i valori del tema sul profilo
 gPlan(K);K0.nPort=K.nPort;                              // 0 piano
 genNature(K0);                                          // 1 natura (con i porti)
 gDistricts(K);                                          // 2 distretti
 gSats(K);                                               // 3 satelliti
 genRoads(K);connectRoads(K);                            // 4 collegamenti
 missionKeep(K);                                         // 5 radure
 gFillers(K);                                            // 6 riempitivi
 genDetail(K);if(T.nature)natGen(K0);                    // 7 dettagli
 for(const f of T.feat||[])if(GFEAT[f[0]])GFEAT[f[0]](K,f[1]||{});   // 7b paesaggio del tema (GFEAT): crateri, massi, poltiglia, barriere, geyser, pannelli, escavatori
 if(T.void&&GLVOID[T.void])GLVOID[T.void](K);           // 7c vuoto attorno (GLVOID): stazione orbitale, il piano calpestabile è ciò che è costruito
 finishMap(K);                                           // 8 rifiniture
 return M}

// kit delle costruzioni: eredita tutte le primitive di mapKit (edifici, muri, strade, alberi, controlli) e cambia il generatore casuale e il profilo.
// Qui i valori del tema diventano quelli della mappa: valori per profilo ({p:[…]}), natura sul profilo (nat), distretti, palette, regole su alberi, rocce ed edifici
function gKit(K0,seed,TH){const R=rng((seed^0x6C8E9CF5)>>>0),K=Object.create(K0),P0=K0.PROF,T=gProfV(TH,gPI(P0));
 K.R=R;K.rr=(a,b)=>a+R()*(b-a);K.ri=(a,b)=>a+(R()*(b-a+1)|0);K.pick=a=>a[R()*a.length|0];K.shuf=a=>a.map(o=>[R(),o]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
 K.T=T;K.K0=K0;K.ts=[];K.later=[];
 gPalTheme(T);
 if(T.nat){const N={};for(const k in T.nat)N[k]=gDer(T.nat[k],P0[k]);K0.PROF=Object.assign({},P0,N);K0.m.dec=K0.PROF.dec}   // natura del tema: genNature legge K0.PROF
 for(const k of['trees','treeHp'])if(T[k]!=null)K0.PROF=Object.assign({},K0.PROF,{[k]:T[k]});
 const PN=K0.PROF;
 K.PROF=Object.assign({},PN,{sites:PN.sites.map(v=>Math.max(T.sitesMin||1,Math.round(v*T.sites))),city:clamp(Math.min(T.cityMax,Math.max(PN.city*T.city,T.cityMin)),0,1),
  cd:PN.cd*T.cd,fill:Math.max(PN.fill,T.fillMin),mix:T.mix||gMix(PN.mix,T.mixDrop,T.mixAdd)});
 gKitRules(K0,K,T);
 return K}
// indice del profilo di densità (Metropoli … Selvaggia) · valore per profilo: {p:[uno per profilo]} diventa il valore del profilo della mappa (anche dentro gli oggetti)
const gPI=P=>clamp(PROFILES.findIndex(q=>q.n==P.n),0,PROFILES.length-1);
function gProfV(v,pi){if(!v||typeof v!='object'||Array.isArray(v))return v;const ks=Object.keys(v);if(ks.length==1&&ks[0]=='p'&&Array.isArray(v.p))return v.p[Math.min(pi,v.p.length-1)];
 const o={};for(const k of ks)o[k]=gProfV(v[k],pi);return o}
// valore della natura: un numero (o una lista) vale così com'è · {k,a,min,max}: dal valore del profilo, × k + a, fra min e max
const gDer=(v,b)=>v&&typeof v=='object'&&!Array.isArray(v)&&v.k!=null?clamp(b*v.k+(v.a||0),v.min!=null?v.min:-1e9,v.max!=null?v.max:1e9):v;
// pesi dei distretti: quelli del profilo senza i tipi in drop (stringa di codici) e con i pesi di add sommati
function gMix(mix,drop,add){if(!drop&&!add)return mix;const o={};for(const k in mix)if(!(drop||'').includes(k))o[k]=mix[k];for(const k in add||{})o[k]=(o[k]||0)+add[k];return o}
// palette fisse degli edifici (BPAL di AGconf.js, quelle di PAL_ALL): ogni mappa riparte da quelle di sempre; un tema con pals le ridipinge con le sue
let GPAL0=null;
function gPalTheme(T){if(!GPAL0)GPAL0=BPAL.slice(0,BPAL_N).map(p=>p.slice());for(let i=0;i<BPAL_N;i++)BPAL[i]=GPAL0[i].slice();
 if(T.pals&&T.pals.length)PAL_ALL.forEach((ix,j)=>{BPAL[ix]=T.pals[j%T.pals.length].slice()})}
// regole del tema sulle primitive del kit (valgono per natura e costruzioni): trees 0 niente alberi · treeHp vita degli alberi (cristalli) ·
// rocks 0 niente rocce · rockTint colore delle rocce [[×,+] per r, g, b] · dome: edifici quasi quadrati che diventano tondi · domeTh: quelli tondi si disegnano a cupola
function gKitRules(K0,K,T){const m=K0.m;
 if(T.trees===0)K0.tree=()=>{};
 else if(T.treeHp){const t0=K0.tree;K0.tree=(...a)=>{const n=m.obs.length;t0(...a);const o=m.obs[m.obs.length-1];if(m.obs.length>n&&o.t=='t')o.hp=o.m=T.treeHp}}
 if(T.rocks===0)K0.rock=()=>{};
 else if(T.rockTint){const r0=K0.rock,f=T.rockTint,tn=v=>rgbs(v.map((c,i)=>clamp(c*f[i][0]+f[i][1],0,255)));
  K0.rock=(...a)=>{const ok=r0(...a);if(ok){const o=m.obs[m.obs.length-1];o.fc=o.fc.map(c=>tn(c.match(/\d+/g).map(Number)));o.tc=tn([o.tone,o.tone,o.tone])}return ok}}
 if(T.dome)K0.bShape=(sh,w,h,ty)=>(!ty||ty=='house')&&!SPEC[sh]&&sh!='circle'&&Math.min(w,h)>=80&&Math.max(w,h)<Math.min(w,h)*1.25&&K.R()<T.dome?'circle':sh;
 if(T.domeTh)K0.bDone=o=>{if(o.ty=='house'&&(o.shape=='circle'||o.shape=='oct'||o.shape=='hex')){o.th='dome';o.v=K.ri(0,3)}}}

// ====================================================================================================
// 0) PIANO: quali distretti (stessa logica di sempre: la missione chiede i suoi, poi città, poi gli altri dal mix del profilo)
// ====================================================================================================
function gPlan(K){const{R,ri,PROF}=K,sel=G.mode==1?-1:G.want,n=ri(PROF.sites[0],PROF.sites[1]),L=['g'],cnt=k=>L.filter(x=>x==k).length;
 const r0=R(),D=sel>0&&MIS[sel],need=D&&D.need?D.need(r0):[];K.need={};
 for(const k of need){L.push(k);K.need[k]=(K.need[k]||0)+1}
 const nCity=Math.max(1,Math.round(n*PROF.city));while(cnt('g')<nCity)L.push('g');
 const W=PROF.mix,keys=Object.keys(W).filter(k=>GDIST[k]),tot=keys.reduce((s,k)=>s+W[k],0);
 for(let g=0;L.length<n&&g<300&&tot>0;g++){let x=R()*tot,k=keys[0];for(const q of keys){x-=W[q];if(x<0){k=q;break}}
  if(GDIST_ONE.includes(k)&&cnt(k))continue;if(k=='p'&&cnt('p')>=PROF.ports)continue;L.push(k)}
 K.plan=L;K.nPort=cnt('p')}

// ====================================================================================================
// 2) DISTRETTI: centri tematici (militare, industriale, urbano, rurale) e piazzamento distanziato; poi costruzione
// ====================================================================================================
function gDistricts(K){const{m,R,rr,pick}=K,T=K.T;
 for(const P0 of m.ports){m.sites.push(P0);P0.id=m.sites.length;gBuild(K,P0)}
 const ztOf=k=>GDIST[k].zt,zs={};
 const zPt=z=>{const cst=(z=='urban'||z=='indus')&&R()<K.PROF.city*1.3;   // sulla costa: tanto più probabile quanto più la mappa è urbana
  let best=null,bs=-1;for(let t=0;t<16;t++){const p=z=='indus'&&m.ports.length&&t<6?(q=>fromUV(q.cu-rr(900,1600),q.cv+rr(-700,700)))(pick(m.ports)):cst?(v=>fromUV(coastV(v)-rr(650,1400),v))(rr(700,WH-700)):fromUV(rr(600,SEA-700),rr(600,WH-600));
   if(!K.inMap(p[0],p[1],400)||inWater(p[0],p[1],0))continue;let d=1e9;for(const k in zs)for(const q of zs[k])d=Math.min(d,Math.hypot(p[0]-q.x,p[1]-q.y));
   const sc=Math.min(d,3000)+R()*900;if(sc>bs){bs=sc;best=p}}
  return best?{x:best[0],y:best[1],a:R()*Math.PI}:{x:WW/2,y:WH/2,a:0}};
 for(const k of K.plan){const z=ztOf(k);if(!zs[z]){zs[z]=[zPt(z)];if(z=='urban'&&K.PROF.city>=.45)zs[z].push(zPt(z))}}
 m.zones=Object.keys(zs).flatMap(k=>zs[k].map(q=>({k,x:q.x,y:q.y,a:q.a})));
 const c=K.PROF.city,GAP=c>=.6?T.gap[0]:c>=.45?T.gap[1]:c>=.3?T.gap[2]:T.gap[3],circ=S=>S.ds?S.ds.map(D=>[D.x,D.y,D.rad]):[[S.x,S.y,S.r]];
 const spaced=(S,g)=>{for(const a of circ(S))if(!K.inMap(a[0],a[1],a[2]+150))return false;
  for(const o of m.sites)for(const a of circ(S))for(const b of circ(o))if(Math.hypot(a[0]-b[0],a[1]-b[1])<a[2]+b[2]+g)return false;return true};
 const spot=(k,t)=>{const z=pick(zs[ztOf(k)]);if(R()<(t<40?.85:.55)){const a=R()*TAU,d=Math.sqrt(R())*Math.min(500+t*90,2800);return[z.x+Math.cos(a)*d,z.y+Math.sin(a)*d,z]}
  const p=fromUV(rr(300,SEA-350),rr(300,WH-300));return[p[0],p[1],null]};
 let nc=0;
 const ord=K.plan.map((k,i)=>({k,f:K.plan.indexOf(k)==i?0:1})).sort((a,b)=>((K.need[b.k]>0)-(K.need[a.k]>0))||a.f-b.f||GDIST_ORD.indexOf(a.k)-GDIST_ORD.indexOf(b.k)).map(o=>o.k);
 for(const k of ord){if(k=='p')continue;const D=GDIST[k],far=K.need[k]>0;   // distretto chiesto dalla missione: lontano dalla partenza
  for(let t=0,nt=c>=.45?120:70;t<(far?110:nt);t++){const p=spot(k,t),sc=Math.max(.5,1-(far?Math.max(0,t-50):Math.max(0,t-20))*.03),g=GAP*Math.max(.3,1-t/90);
   if(far&&t<95&&K.dS(p[0],p[1])<(k=='g'?2600:OBJ_MIN+500))continue;
   if(t<30&&k!='v'&&D.bio&&K.bioAt(p[0],p[1])!=BIO[D.bio]&&!(k=='g'&&K.bioAt(p[0],p[1])==BIO.sand))continue;
   const za=p[2]&&R()<.6?p[2].a+(R()<.5?0:Math.PI/2)+rr(-.06,.06):null;   // allineato alla zona tematica
   const S=D.kind=='city'?gCityMake(K,p[0],p[1],sc,c==0||nc>0&&(K.PROF.sites[1]<=4||R()<(c>=.45?.6:.3)||t>40)):D.kind=='comp'?gCompMake(K,k,p[0],p[1],sc,za):D.make(K,p[0],p[1],sc);
   if(!S||!spaced(S,g))continue;if(k!='g'&&!(K.dry(S.x,S.y,S.r)&&(k=='v'||K.lvlFlat(S.x,S.y,S.r*.5))))continue;
   if(D.ok&&!D.ok(K,S))continue;
   if(S.ds)for(const Z of S.ds)Z.tone=gTone(K,Z.ch);   // tinte dei quartieri solo per la città accettata (BPAL non cresce coi tentativi scartati)
   S.k=k;S.id=m.sites.length+1;m.sites.push(S);gBuild(K,S);if(k=='g')nc++;if(far)K.need[k]--;break}}}

// costruzione di un distretto: area, zone, strade interne (diventano strade "di sito"), poi lotti ed edifici; tinte del tipo di distretto
function gBuild(K,S){const{m}=K,D=GDIST[S.k],o0=m.obs.length,f0=m.flat.length,tn=D.kind=='city'?null:gSiteTone(K,S.k);
 K.ts=[];K.later=[];K.K0.noSlab=D.kind=='comp'||'pfvs'.includes(S.k)?1:0;   // recinti e siti speciali hanno già il loro piazzale: niente piazzali per edificio
 if(D.kind=='city')gCityBuild(K,S);
 else if(D.kind=='comp'){siteClaim(K,S);const Z={x:S.x,y:S.y,a:S.a,T:S.T,parts:S.parts,site:S,dist:D,type:{slab:D.slab}};GSUB.lanes(K,Z);S.ends=Z.ends}
 else{siteClaim(K,S);GSITE[S.k](K,S)}
 for(const rd of K.ts){rd.site=1;K.addRoad(rd)}K.ts=[];for(const f of K.later)f();K.later=[];K.K0.noSlab=0;
 if(tn){S.tone=tn.pals;   // tonalità del tipo di distretto: edifici normali (non le palette speciali), piazzali e cortili
  for(let i=o0;i<m.obs.length;i++){const o=m.obs[i];if(o.t=='b'&&o.ty=='house'&&!(o.pal>=PAL_BAR&&o.pal<=PAL_WALL)){o.pal=tn.pals[(o.grp||i)%tn.pals.length];if(o.fz!=4)o.ycol=tn.slab[0]}}
  for(let i=f0;i<m.flat.length;i++){const f=m.flat[i];if(f.k=='slab'&&f.t!=5)f.col=tn.slab}}
 for(let i=f0;i<m.flat.length;i++)if(m.flat[i].zk==null)m.flat[i].zk=S.k;   // kit di arredo del distretto (le zone di città hanno già il loro)
 for(let i=o0;i<m.obs.length;i++)if(m.obs[i].t=='b'&&m.obs[i].zk==null)m.obs[i].zk=S.k}

// il distretto (recinto o sito speciale) prende possesso della sua area: via alberi e rocce, terreno e tipo di zona (GDIST), proprietario
function siteClaim(K,S){const zt=ZTI[GDIST[S.k]?GDIST[S.k].zt:'rural'],id=S.id||(S.id=K.m.sites.indexOf(S)+1);
 if(S.parts)for(const p of S.parts){const q=S.T(p.u,p.v);K.clearRect(q[0],q[1],p.w,p.h,S.a,30);K.stampR(q[0],q[1],p.w,p.h,S.a,40,zt,BIO.urban,id)}
 else if(S.k=='v'){K.clearRect(S.x,S.y,S.W,S.H,S.a,20);K.stampR(S.x,S.y,S.W,S.H,S.a,30,zt,null,id)}
 else if(S.k=='p'){K.clearNat(S.x,S.y,S.r);K.stampC(S.x,S.y,S.r*.85,zt,BIO.urban,id)}
 else if(S.k=='s'){K.clearNat(S.x,S.y,S.r);K.stampC(S.x,S.y,S.r-20,zt,BIO.urban,id)}   // arena: tutta pavimentata
 else{K.clearNat(S.x,S.y,S.k=='f'?300:S.r*.8);K.stampC(S.x,S.y,S.r,zt,S.k=='f'?BIO.farm:BIO.rock,id)}}

// ----- recinto (basi, industrie, centrali...): corpo e ali da una forma del catalogo (GFORM) -----
function gCompMake(K,k,x,y,sc,za){const{R,rr}=K,D=GDIST[k];sc=Math.max(sc,D.sc||.72);
 const w=rr(D.w[0],D.w[1])*sc,h=rr(D.h[0],D.h[1])*sc,a=za!=null?za:R()*Math.PI,c=Math.cos(a),s=Math.sin(a),fk=D.one||D.air?'wings':gW(K,D.forms),parts=GFORM[fk](K,w,h,sc,D.ann||[0,2]);
 let r=0;for(const p of parts)r=Math.max(r,Math.hypot(Math.abs(p.u)+p.w/2,Math.abs(p.v)+p.h/2));
 return{x,y,a,w,h,parts,r:r+50,sp:D,form:fk,T:(u,v)=>[x+u*c-v*s,y+u*s+v*c]}}

// ----- città: più quartieri attaccati (a volte ruotati di 45° rispetto al vicino), ognuno col suo carattere, forma, suddivisione e quota -----
function gCityMake(K,x,y,sc,small){const{R,rr,ri,pick}=K,T=K.T,ds=[];
 const Z0=gZoneMake(K,T.firstZone,R()*Math.PI,sc,small,1);if(!Z0)return null;gZoneAt(Z0,x,y);if(!K.dryD(Z0,[]))return null;ds.push(Z0);
 const nd=small?ri(0,1):Math.max(1,Math.round(ri(T.zonesN[0],T.zonesN[1])*sc*K.PROF.cd));
 for(let k=0;k<nd;k++)for(let t=0;t<30;t++){const par=pick(ds),ph=R()*TAU,u=R(),a=u<T.zoneTurn[0]?par.a+Math.PI/4:u<T.zoneTurn[0]+T.zoneTurn[1]?par.a:R()*Math.PI,
   Z=gZoneMake(K,gW(K,gZoneW(K)),a,sc,small,0);if(!Z)continue;const d=par.rad+Z.rad+rr(T.zoneGap[0],T.zoneGap[1]);
  gZoneAt(Z,par.x+Math.cos(ph)*d,par.y+Math.sin(ph)*d);Z.par=ds.indexOf(par);if(K.dryD(Z,ds)){ds.push(Z);break}}
 let r=0;for(const Z of ds)r=Math.max(r,Math.hypot(Z.x-x,Z.y-y)+Z.rad);
 return{x,y,r,ds,a:0}}
// pesi dei caratteri dei quartieri: quelli radi (parchi, campus) si fanno più rari quanto più la mappa è urbana
function gZoneW(K){const T=K.T,W={};for(const k in T.zoneTypes){const Y=GZONE[k];if(Y)W[k]=T.zoneTypes[k]*(Y.sparse?Math.max(.15,1-K.PROF.city*T.sparseK):1)}return W}
function gCityBuild(K,S){const{rr}=K;S.ends=[];
 S.ds.forEach((Z,di)=>{Z.site=S;gZoneClaim(K,Z);const l0=K.later.length;gTag(K,Z.typ,Z.tone&&Z.tone.pave,()=>GSUB[Z.sub](K,Z));
  for(let i=l0;i<K.later.length;i++){const fn=K.later[i];K.later[i]=()=>gTag(K,Z.typ,Z.tone&&Z.tone.pave,fn)}   // i lotti costruiti dopo portano anche loro il tipo della zona
  if(di>0){const par=S.ds[Z.par],nr=(o,q)=>o.ends.reduce((b,e)=>Math.hypot(e[0]-q.x,e[1]-q.y)<Math.hypot(b[0]-q.x,b[1]-q.y)?e:b);PLAN.road(K,nr(par,Z),nr(Z,par),rr(46,56),'av',1)}   // viale fra due quartieri
  S.ends.push(...Z.ends)})}

// tutto ciò che run() aggiunge alla mappa porta il kit di arredo (zk: tipo di zona, di distretto o di piccolo sito, vedi GDECK) e il pavimento (pave [base, scuro]):
// piazzali (col) ed edifici (ycol: colore del cortile). Il kit lo legge la decorazione (PARTE 2)
function gTag(K,zk,pave,run){const m=K.m,f0=m.flat.length,o0=m.obs.length;run();gTagFrom(K,zk,pave,f0,o0)}
function gTagFrom(K,zk,pave,f0,o0){const m=K.m;
 for(let i=f0;i<m.flat.length;i++){const f=m.flat[i];if(f.zk==null)f.zk=zk;if(pave&&(f.k=='slab'||f.k=='pslab')&&f.t!=5&&!f.col)f.col=pave}
 for(let i=o0;i<m.obs.length;i++){const o=m.obs[i];if(o.t!='b')continue;if(o.zk==null)o.zk=zk;if(pave&&o.ycol==null&&o.fz!=4)o.ycol=pave[0]}}

// ====================================================================================================
// ZONE: tipo (GZONE) → suddivisione, stile, forma, maschera, misure. La zona nasce senza posizione (gZoneAt la mette sulla mappa)
// ====================================================================================================
function gZoneMake(K,typ,a,sc,small,first){const{R,rr,ri}=K,Y=GZONE[typ];if(!Y)return null;
 const subs=Object.assign({},Y.subs);if(small&&!Y.scat)subs.strip=(subs.strip||0)+2;   // città piccole: più spesso una via sola
 const sub=gW(K,subs),Z={typ,type:Y,ch:Y.ch,sub,a,first,riv:R()<.55,ends:[]};
 const shapeOf=minCells=>{const ok={};for(const k in Y.shapes)if(GSHAPE[k]&&GSHAPE[k].min<=minCells)ok[k]=Y.shapes[k];return Object.keys(ok).length?gW(K,ok):'rect'};
 if(sub=='grid'){const sk0=gW(K,Y.shapes),mn=(GSHAPE[sk0]||GSHAPE.rect).min;let st=gW(K,Y.styles);if(mn>2&&st=='big')st='std';   // prima la forma: la griglia si allarga quanto serve perché si legga
  const g=GST[st],nx=Math.max(2,mn,Math.round(ri(g.nx[0],g.nx[1])*sc)),ny=Math.max(2,mn,Math.round(ri(g.ny[0],g.ny[1])*sc)),P=rr(g.P[0],g.P[1]),cw=[],chh=[];
  for(let i=0;i<nx;i++)cw.push(P*(g.ax?rr(g.ax[0],g.ax[1]):rr(.8,1.3)));for(let j=0;j<ny;j++)chh.push(P*(g.ay?rr(g.ay[0],g.ay[1]):rr(.8,1.3)));
  const W=cw.reduce((s,v)=>s+v,0),H=chh.reduce((s,v)=>s+v,0),sk=GSHAPE[sk0]?sk0:'rect',sh=GSHAPE[sk].mk(K,W,H);
  Object.assign(Z,{st,g,tri:st=='std'||st=='big',nx,ny,cw,chh,W,H,shapeK:sk,in:sh.in,cut:sh.cut,force:sh.force});
  gMask(Z);Z.rad=Math.hypot(W,H)/2*.84+20}
 else if(sub=='bsp'){const o=Y.bsp,n=ri(3,4)*Math.max(.7,sc),W=n*rr(o.P[0],o.P[1])*rr(1,1.3),H=W*rr(.65,1),sk=shapeOf(4),sh=GSHAPE[sk].mk(K,W,H);
  Object.assign(Z,{W,H,shapeK:sk,in:sh.in,force:sh.force,rad:Math.hypot(W,H)/2*.9+20})}
 else if(sub=='radial'){const Rr=rr(300,380)*Math.max(.85,sc),two=!small&&R()<.45;Object.assign(Z,{Rr,two,shapeK:'circle',rad:Rr+(two?480:270)})}
 else if(sub=='strip'){const L=rr(800,1200)*sc;Object.assign(Z,{L,rad:L/2+60})}
 else if(sub=='scatter'){const W=rr(700,1000)*Math.max(.75,sc),H=W*rr(.7,1),sk=shapeOf(4),sh=GSHAPE[sk].mk(K,W,H);Object.assign(Z,{W,H,shapeK:sk,in:sh.in,rad:Math.hypot(W,H)/2*.9+40})}
 return Z}
function gZoneAt(Z,x,y){Z.x=x;Z.y=y;const c=Math.cos(Z.a),s=Math.sin(Z.a);Z.T=(u,v)=>[x+u*c-v*s,y+u*s+v*c]}
// maschera della griglia: un isolato c'è se il suo centro e almeno 3 angoli (un po' rientrati) stanno nella forma; il centro della città = isolato acceso più vicino al centro
function gMask(Z){const{nx,ny,cw,chh,W,H}=Z,xs=[-W/2],ys=[-H/2];for(let i=0;i<nx;i++)xs.push(xs[i]+cw[i]);for(let j=0;j<ny;j++)ys.push(ys[j]+chh[j]);
 const M2=new Uint8Array(nx*ny);let n=0;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const cu=(xs[i]+xs[i+1])/2,cv=(ys[j]+ys[j+1])/2;let k=0;
  for(const[a,b]of[[xs[i],ys[j]],[xs[i+1],ys[j]],[xs[i+1],ys[j+1]],[xs[i],ys[j+1]]])if(Z.in(cu+(a-cu)*.85,cv+(b-cv)*.85))k++;
  if(Z.in(cu,cv)&&k>=3){M2[j*nx+i]=1;n++}}
 if(n<Math.max(3,nx*ny*.45)){M2.fill(1);Z.shapeK='rect';Z.in=()=>true;Z.force=null}   // la forma non si legge con così pochi isolati: rettangolo
 Z.mask=M2;let bd=1e9;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(M2[j*nx+i]){const d=Math.hypot((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2);if(d<bd){bd=d;Z.ci=i;Z.cj=j}}}
// la zona prende possesso dell'area: via alberi e rocce, tipo di zona, terreno urbano, proprietario
function gZoneClaim(K,Z){const zt=ZTI[Z.type.zt],id=Z.site.id;
 if(Z.sub=='radial'){K.clearNat(Z.x,Z.y,Z.rad+20);K.stampC(Z.x,Z.y,Z.rad+30,zt,BIO.urban,id);return}
 const w=Z.sub=='strip'?Z.L+160:Z.W+140,h=Z.sub=='strip'?580:Z.H+140;
 K.clearRect(Z.x,Z.y,w,h,Z.a,20);K.stampR(Z.x,Z.y,w,h,Z.a,20,zt,BIO.urban,id)}

// ====================================================================================================
// QUOTE E MURA DELLE ZONE
// Terrazza (rialzata o ribassata di un livello): le quote della mappa cambiano dentro (linea di vista, rampe delle strade), lo sfondo disegna i muri dritti
// con le scalinate (pCityLevels in AGbake.js). Coordinate locali della zona. nSt = scalinate. Restituisce la terrazza o null (area non tutta alla stessa quota, bagnata…)
// ====================================================================================================
const gLvl=(K,Z)=>K.T.lvlZone*(Z.type.lvl==null?1:Z.type.lvl);   // probabilità di una terrazza nella zona
function gTerraceRect(K,Z,u0,v0,u1,v1,nSt){if(u1-u0<80||v1-v0<80)return null;
 return platMake(K,Z.x,Z.y,Z.a,[[u0,v0,u1,v1]],[[u0,v0,u1,v0,0,-1],[u0,v1,u1,v1,0,1],[u0,v0,u0,v1,-1,0],[u1,v0,u1,v1,1,0]],(u,v)=>u>u0&&u<u1&&v>v0&&v<v1,nSt)}
// terrazza poligonale convessa (piazze rialzate tonde: ottagoni, esagoni)
function gTerracePoly(K,Z,pts,nSt){const n=pts.length,walls=[],E=[];let cx=0,cy=0,a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of pts){cx+=p[0]/n;cy+=p[1]/n}
 for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];let nx=q[1]-p[1],ny=p[0]-q[0];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;if(nx*((p[0]+q[0])/2-cx)+ny*((p[1]+q[1])/2-cy)<0){nx=-nx;ny=-ny}
  walls.push([p[0],p[1],q[0],q[1],nx,ny]);E.push([nx,ny,nx*p[0]+ny*p[1]]);a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}
 return platMake(K,Z.x,Z.y,Z.a,[[a,b,c,d]],walls,(u,v)=>E.every(e=>e[0]*u+e[1]*v<e[2]),nSt)}
const gPolyN=(cu,cv,r,n,ph)=>Array.from({length:n},(_,i)=>{const t=(ph||0)+i/n*TAU;return[cu+Math.cos(t)*r,cv+Math.sin(t)*r]});
// mura del quartiere (probabilità: wz del tipo di zona × GTH.wallZone): poco fuori dalla via perimetrale, seguono la forma; varchi dove escono le vie (Z.ends)
function gZoneWall(K,Z){const p=(Z.type.wz||0)*K.T.wallZone;if(!p||K.R()>=p)return;const th=K.rr(14,20);
 if(Z.sub=='scatter'&&(Z.shapeK=='circle'||Z.shapeK=='semi')){const P=gOutline(Z,44,66);for(let i=0;i<P.length-1;i++)K.wallLine(P[i][0],P[i][1],P[i+1][0],P[i+1][1],th,Z.ends)}
 else K.wallRect(Z.x,Z.y,Z.a,Z.W+128,Z.H+128,th,Z.ends)}

// ====================================================================================================
// LOTTI: piazzale, riempimento scelto a pesi fra quelli del tipo di zona (GFILL), muretto
// ====================================================================================================
const gPlotRect=(Z,u0,v0,u1,v1)=>{const cu=(u0+u1)/2,cv=(v0+v1)/2;return{p:Z.T(cu,cv),bw:u1-u0,bh:v1-v0,u0,u1,v0,v1,cu,cv,here:(u,v)=>Z.T(cu+u,cv+v),gate:Z.T(cu,v1+16)}};
function gPlot(K,Z,P,slab){const{R}=K,Y=Z.type;
 if(P.a!=null&&P.a!==Z.a){const c=Math.cos(P.a),s=Math.sin(P.a);Z=Object.assign(Object.create(Z),{a:P.a});P.here=(u,v)=>[P.p[0]+u*c-v*s,P.p[1]+u*s+v*c]}   // lotto ruotato (zone sparse)
 if(slab)K.m.flat.push({k:'slab',t:Y.slab,x:P.p[0],y:P.p[1],w:P.bw+36,h:P.bh+36,a:Z.a,dt:1,ch:Z.ch});
 if(P.lvlOk&&P.bw>=140&&P.bh>=140&&R()<K.T.lvlPlot*(Y.lvl==null?1:Y.lvl))gTerraceRect(K,Z,P.u0+2,P.v0+2,P.u1-2,P.v1-2,1);   // terrazza di un solo lotto (piazza rialzata o ribassata)
 let f=P.ctr&&Z.first?'center':P.open?K.pick(['park','park','plaza','lot']):Z.force?Z.force(P.cu,P.cv):null;   // obbligati: centro della città, lotti fuori dalla forma, corte della forma
 if(!f&&P.cx&&Y.fills&&Y.fills.formation&&R()<FORM_CX&&gFormation(K,P.p[0],P.p[1],P.bw-6,P.bh-6,Z.a,{pals:Z.tone,list:Y.schemes,shapes:Y.bsh,riv:Z.riv,dense:1})){gPlotWall(K,Z,P,'formation');return}   // isolati uniti: spesso una formazione fitta (molti edifici)
 if(!f&&P.cx)f='compose';                                                                                       // isolati uniti: un edificio composto
 if(f&&GFILL[f]&&(!GFILL[f].ok||GFILL[f].ok(Z,P))&&GFILL[f].run(K,Z,P)){gPlotWall(K,Z,P,f);return}
 if(P.bw<90||P.bh<90){GFILL.small.run(K,Z,P);return}
 const ws=Object.assign({},Y.fills);
 for(let t=0;t<6;t++){const ok={};for(const k in ws){const F=GFILL[k];if(F&&(!F.ok||F.ok(Z,P)))ok[k]=ws[k]}if(!Object.keys(ok).length)break;
  const k=gW(K,ok);if(GFILL[k].run(K,Z,P)){gPlotWall(K,Z,P,k);return}delete ws[k]}
 if(GFILL.single.run(K,Z,P))gPlotWall(K,Z,P,'single')}
// muretto attorno al lotto (probabilità per tipo di zona, GTH.wallPlot): 2-4 varchi a metà dei lati
function gPlotWall(K,Z,P,f){if(f=='center'||f=='plaza'||f=='lot'||f=='barracks'||P.bw<120||P.bh<120)return;const W=K.T.wallPlot,p=W[Z.typ]!=null?W[Z.typ]:W[Z.ch]!=null?W[Z.ch]:W.def;
 if(K.R()<p)K.wallRect(P.p[0],P.p[1],Z.a,P.bw-6,P.bh-6,K.rr(12,16),K.shuf([P.here(0,-P.bh/2),P.here(0,P.bh/2),P.here(-P.bw/2,0),P.here(P.bw/2,0)]).slice(0,K.ri(2,4)))}
// edificio composto (GBLD) nel lotto: si provano alcune ricette della lista finché una ci sta
function gCompose(K,Z,P,list){const lg=P.bw>=P.bh,L=(lg?P.bw:P.bh)-10,S=(lg?P.bh:P.bw)-10,A=Z.a;
 for(const nm of K.shuf((list||Object.keys(GBLD)).slice()).slice(0,4)){const B=GBLD[nm];if(!B||S<B.min)continue;const parts=B.mk(K,L,S);if(!parts.length)continue;
  const ps=parts.map(q=>{const w=P.here(lg?q.a:q.b,lg?q.b:q.a);return{x:w[0],y:w[1],w:lg?q.l:q.d,h:lg?q.d:q.l,a:A,sh:q.sh||'rect'}});
  if(ps.some(q=>Math.min(q.w,q.h)<BLD_MIN*.8))continue;
  if(K.addGroup(ps,{tight:true,pal:K.pick(Z.tone),fz:1,riv:Z.riv,gap:6,noSlab:1})){if(B.tree){const t=P.here(0,0);K.tree(t[0],t[1],K.rr(14,20))}return true}}
 return false}
// FORMAZIONE: un piazzale W×H diviso in 1-3 riquadri lungo il lato lungo; in ognuno uno schema (GSCHEME) con rotazione casuale (0/90/180/270°, a volte 45°), stessa palette.
// o: {pals, list (schemi), shapes (sagome), riv, slab (anche il piazzale), t (tipo di piazzale), keep [u,v,mezza larghezza,mezza altezza] (area da lasciare libera)}
// formazione FITTA (ogni tanto, probabilità FORM_DENSE): un riquadro solo, niente rotazioni a 45° né rimpiccioliti; ogni schema si prova nei 4 versi
// (FORM_DENSE_TRY volte per verso) e si tiene la versione con più edifici; si provano prima gli schemi più affollati
const FORM_DENSE=.3,FORM_DENSE_TRY=2,FORM_CX=.85;   // FORM_CX: probabilità che un isolato unito (P.cx) diventi una formazione fitta invece di un edificio composto
function gDenseCands(K,ks,sw,sh){const o=[];
 for(const kind of ks){let b=null;for(let r=0;r<4;r++)for(let k=0;k<FORM_DENSE_TRY;k++){const odd=r%2,P=GSCHEME[kind](K,odd?sh:sw,odd?sw:sh);if(P.length&&(!b||P.length>b.P.length))b={kind,diag:false,rot:r*Math.PI/2,P}}if(b)o.push(b)}
 return o.sort((p,q)=>q.P.length-p.P.length)}
// VARIETÀ DELLE FORMAZIONI: le parti di uno schema non sono più tutte uguali. Regola dei vicoli: due edifici o si toccano o lasciano almeno un vicolo ALLEY.
// Si toccano (_t) le parti che lo schema ha messo a contatto: quelle restano come sono. Le parti libere possono: sparire (vuoti, solo con 6 o più parti),
// rimpicciolirsi e spostarsi DENTRO il proprio riquadro (i vicoli si allargano, mai si stringono), cambiare sagoma (tutte le sagome di VARY_SH stanno nel riquadro).
const VARY_SH=['rect','rect','square','L','T','U','H','cross','quad','oct','circle','hex','tower','Z'],VARY_HOLE=[.08,.2],VARY_SIZE=.45,VARY_SHAPE=.4;
function gVary(K,P,shs){const{R,rr,pick}=K,ob=p=>({x:p.u,y:p.v,c:Math.cos(p.a||0),s:Math.sin(p.a||0),hw:p.w/2+3,hh:p.h/2+3}),Q=P.map(p=>Object.assign({},p));
 for(let i=0;i<Q.length;i++)Q[i]._t=Q.some((q,j)=>j!==i&&obbHit(ob(Q[i]),ob(q)));
 let holes=[];if(Q.length>=6){const iso=K.shuf(Q.filter(p=>!p._t));holes=iso.slice(0,Math.min(Math.round(Q.length*rr(VARY_HOLE[0],VARY_HOLE[1])),Math.max(0,iso.length-2)))}   // vuoti: mai tutte le parti libere
 const out=Q.filter(p=>!holes.includes(p));
 for(const p of out){if(p._t)continue;
  if(R()<VARY_SIZE){const w0=p.w,h0=p.h,w=Math.max(Math.min(w0,M0),w0*rr(.78,1)),h=Math.max(Math.min(h0,M0),h0*rr(.78,1)),du=rr(-1,1)*(w0-w)/2,dv=rr(-1,1)*(h0-h)/2,c=Math.cos(p.a||0),s=Math.sin(p.a||0);
   p.w=w;p.h=h;p.u+=du*c-dv*s;p.v+=du*s+dv*c}   // più piccolo e spostato, sempre dentro il riquadro di prima
  if(!p.sh&&R()<VARY_SHAPE)p.sh=R()<.5?pick(shs):pick(VARY_SH)}
 return{P:out,holes}}
function gFormation(K,x,y,W,H,A,o){const{R,rr,pick}=K,c=Math.cos(A),s=Math.sin(A),lg=W>=H,L=lg?W:H,S2=lg?H:W,dense=!o.keep&&(o.dense||R()<FORM_DENSE);
 let n=clamp(Math.floor(L/Math.max(S2*rr(1,1.3),230)),1,3);if(n==1&&S2>=380&&R()<.5)n=2;if(o.keep||dense)n=1;
 const fr=[];let acc=0;for(let i=0;i<n;i++){const f=rr(.8,1.2);fr.push(f);acc+=f}
 const list=(o.list||Object.keys(PATS)).filter(k=>GSCHEME[k]),shs=o.shapes||['rect','square','L'],pal=pick(o.pals);let any=0,a0=-L/2;
 for(let i=0;i<n;i++){const len=L*fr[i]/acc,mid=a0+len/2;a0+=len;const sw=lg?len-(n>1?AL:0):S2,sh=lg?S2:len-(n>1?AL:0),cu=lg?mid:0,cv=lg?0:mid;
  const ks=K.shuf(list),dc=dense?gDenseCands(K,ks,sw,sh):null,nt=Math.min(7,dc?dc.length:ks.length);let solo=null;   // solo: uno schema riuscito con un edificio solo, tenuto da parte (meglio una formazione vera) · dc: candidati della formazione fitta
  for(let t=0;t<=nt;t++){let kind,diag,rot,P;
   if(t<nt&&dc){({kind,diag,rot,P}=dc[t]);if(P.length==1&&!solo){solo=dc[t];continue}}
   else if(t<nt){kind=ks[t];diag=R()<.12&&'quinc pinwheel ring cross court diamond radial'.includes(kind);rot=diag?pick([1,3,5,7])*Math.PI/4:pick([0,1,2,3])*Math.PI/2;
    const odd=Math.round(rot/(Math.PI/2))%2,q=Math.min(sw,sh)*.72,sc=t<4?1:.86,aw=(diag?q:odd?sh:sw)*sc,ah=(diag?q:odd?sw:sh)*sc;P=GSCHEME[kind](K,aw,ah);if(!P.length)continue;
    if(o.keep){const k=o.keep,cr=Math.cos(rot),sr=Math.sin(rot);P=P.filter(p=>{const u=cu+p.u*cr-p.v*sr,v=cv+p.u*sr+p.v*cr,e=Math.max(p.w,p.h)/2;return Math.abs(u-k[0])>k[2]+e||Math.abs(v-k[1])>k[3]+e});if(P.length<2)continue}
    if(P.length==1&&!solo){solo={kind,diag,rot,P};continue}}
   else{if(!solo)break;({kind,diag,rot,P}=solo)}
   const V=gVary(K,P,shs),holes=V.holes;P=V.P;if(!P.length)continue;   // varietà: sagome e misure diverse, qualche vuoto se gli edifici sono molti
   const cr=Math.cos(rot),sr=Math.sin(rot),sh0=pick(shs),W2=(pu,pv)=>{const u=cu+pu*cr-pv*sr,v=cv+pu*sr+pv*cr;return[x+u*c-v*s,y+u*s+v*c]},
    ps=P.map(p=>{const q=W2(p.u,p.v);let sh=p.sh||(p._t?'rect':sh0),w=p.w,h=p.h;   // le parti unite ad altre restano rettangoli (un'altra sagoma le staccherebbe lasciando una fessura)
     if('oct hex circle square'.includes(sh)){if(Math.max(w,h)>Math.min(w,h)*1.15)sh='rect';else w=h=Math.min(w,h)}   // tondi e quadrati: lato = il minore (col maggiore sborderebbero nei vicoli)
     else if(sh=='fact')w*=.92;
     return{x:q[0],y:q[1],w,h,a:A+rot+(p.a||0),sh}});
   const gop={tight:true,pal:R()<.8?pal:pick(o.pals),pals:o.pals,fz:1,riv:o.riv,gap:14,noSlab:1};   // pals: qualche edificio con un'altra tinta del quartiere · formazione fitta: se il gruppo intero non ci sta, si tengono gli edifici che ci stanno (almeno la metà)
   if(K.addGroup(ps,gop)||dc&&ps.length>=6&&K.addGroup(ps,Object.assign({},gop,{loose:Math.ceil(ps.length*.5)}))){any++;if('court pinwheel cross diamond'.includes(kind)&&!o.keep){const q2=[x+cu*c-cv*s,y+cu*s+cv*c];K.tree(q2[0],q2[1],rr(13,19))}
    for(const p of holes){const m=Math.min(p.w,p.h);if(m>=56&&R()<.6){const q=W2(p.u,p.v);K.tree(q[0],q[1],rr(11,Math.min(17,m/2-8)))}}   // nei vuoti, a volte un albero (sempre lontano dagli edifici più di un vicolo)
    break}}}
 if(any&&o.slab)K.m.flat.push({k:'slab',t:o.t||0,x,y,w:W+30,h:H+30,a:A,soft:1,tn:K.ri(0,5),st:K.ri(0,4),box:1});
 return any>0}

// ====================================================================================================
// 3) SATELLITI e 6) RIEMPITIVI: piccoli siti (GSMALL)
// ====================================================================================================
function gSats(K){const{m,R,rr,ri,pick,shuf,PROF}=K;m.sats=[];
 const dens=(PROF.city>=.6?2.8:PROF.city>=.45?2.1:PROF.city>=.3?1.3:PROF.city>0?1:.5)*K.T.sats;
 for(const S of shuf(m.sites.slice())){const zt=GDIST[S.k]?GDIST[S.k].zt:'rural';
  const n=Math.round((S.ds?ri(2,4)+Math.round(S.ds.length*1.5):S.k=='v'?ri(0,1):'fq'.includes(S.k)?ri(0,2):ri(1,3))*dens);
  for(let i=0,t=0;i<n&&t<n*20;t++){const D=S.ds?pick(S.ds):null,cx=D?D.x:S.x,cy=D?D.y:S.y,ph=R()*TAU,d=(D?D.rad:S.r)+rr(80,560*Math.max(1,dens*.7)),kind=pick(GSMALL_SAT[zt]),pals=D?D.tone:S.tone;
   for(const sc of[1,.85]){const T0=gSmall(K,cx+Math.cos(ph)*d,cy+Math.sin(ph)*d,R()*TAU,kind,sc,pals&&(kind=='block'||R()<.6)?pals:null,{mg:110,to:[cx,cy]});
    if(T0){T0.par=S;m.sats.push(T0);i++;break}}}}}
// piccolo sito: piazzale con edificio principale in un angolo, una formazione accanto, dotazioni del tipo, recinto, alberi attorno. sc = scala (i tentativi successivi provano più piccolo)
function gSmall(K,x,y,a,kind,sc,pals,o){sc=sc||1;o=o||{};const{R,rr,ri,pick,m}=K,D=GSMALL[kind],w=rr(D.w[0],D.w[1])*sc,h=rr(D.h[0],D.h[1])*sc,c=Math.cos(a),s=Math.sin(a),T=(u,v)=>[x+u*c-v*s,y+u*s+v*c];
 if(!K.inMap(x,y,Math.hypot(w,h)/2+30))return false;
 for(const[u,v]of[[0,0],[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1],[-1,0],[1,0]]){const p=T(u*w/2,v*h/2),i=K.cell(p[0],p[1]);if(m.own[i]||wetCell(p[0],p[1])||m.WN[i])return false}
 if(o.mg){const e=o.mg;for(let u=-w/2-e;u<=w/2+e+1;u+=Math.max(30,(w+2*e)/8))for(let v=-h/2-e;v<=h/2+e+1;v+=Math.max(30,(h+2*e)/8)){const p=T(u,v);if(!K.inMap(p[0],p[1],90)||m.own[K.cell(p[0],p[1])])return false}   // satellite: corridoio libero tutto attorno (ci passerà una strada)
  for(const st of m.sites)for(const g of st.ends||[])if(Math.abs((g[0]-x)*c+(g[1]-y)*s)<w/2+e+60&&Math.abs(-(g[0]-x)*s+(g[1]-y)*c)<h/2+e+60)return false}   // e non copre il varco di un distretto
 if(rectOnRoad(x,y,w+16,h+16,a,6)||!K.lvlFlat(x,y,Math.max(w,h)*.55))return false;
 for(const q of qobs(x,y,Math.hypot(w,h)/2+60,[]))if(q.t!='t'&&q.ty!='rock'&&Math.hypot(q.x-x,q.y-y)<q.r+Math.hypot(w,h)/2)return false;
 K.clearRect(x,y,w,h,a,8);K.stampR(x,y,w,h,a,o.mg?34:6,ZTI[D.zt],D.zt=='rural'?null:BIO.urban,-1);
 const sides=[[0,-h/2,0,-1],[0,h/2,0,1],[-w/2,0,-1,0],[w/2,0,1,0]];let gs=sides[R()*4|0];   // varco verso o.to (il distretto di cui è satellite), altrimenti a caso
 if(o.to){let bd=1e9;for(const q of sides){const p=T(q[0]+q[2]*60,q[1]+q[3]*60),d=Math.hypot(p[0]-o.to[0],p[1]-o.to[1])*rr(.8,1.25);if(d<bd){bd=d;gs=q}}}
 const gate=T(gs[0]+gs[2]*(o.mg?o.mg+20:60),gs[1]+gs[3]*(o.mg?o.mg+20:60));
 const sf=o.mg?[1.08,1.22]:[1.1,1.3],f0=m.flat.length,o0=m.obs.length;
 m.flat.push({k:'slab',t:0,x,y,w:w*rr(sf[0],sf[1]),h:h*rr(sf[0],sf[1]),a,soft:1,tn:ri(0,5),st:ri(0,4),box:1,ch:(GDECK[kind]&&GDECK[kind].base)||GZT_CH[D.zt]});K.K0.noSlab=1;
 const pl=pals||D.pal,shp=['rect','rect','square','L'],ms=kind=='block'&&Math.max(w,h)>=2*M0+AL&&gFormation(K,x,y,w-14,h-14,a,{pals:pl,list:D.schemes,shapes:shp});
 const tw=D.tight?1:0,fz=D.tight?1:3,mw=rr(D.main[0],D.main[1]),mh=mw*rr(.72,1),big=!ms&&(kind!='block'||R()<.5);
 if(big){const p=T(-w/2+mw/2+14,-h/2+mh/2+14);K.addB(p[0],p[1],mw,mh,a,pick(D.main[2]),true,false,'house',pl,fz,0,tw)}   // edificio principale in un angolo
 const sz=rr(D.sz[0],D.sz[1]),ox=big?mw+AL:0,pw=w-ox-16,ph=h-16,ms2=!ms&&kind!='block'&&pw>=M0&&ph>=M0&&Math.max(pw,ph)>=2*M0+AL&&gFormation(K,...T(ox/2,0),pw,ph,a,{pals:pl,list:D.schemes,shapes:shp});
 if(!ms&&!ms2){const sh0=pick(['rect','rect','square','L','oct']),p0=pick(pl),ps=[];   // ripiego: casette ordinate (stessa forma, stesso colore, stesso verso)
  for(const q of K.pattern(pick(D.pat),pw,ph,sz,AL)){const p=T(ox/2+q[0],q[1]);if(big&&Math.abs(q[0]+ox/2+w/2-mw/2-14)<mw/2+sz/2+6&&Math.abs(q[1]+h/2-mh/2-14)<mh/2+sz/2+6)continue;if(ps.every(o=>Math.hypot(o.x-p[0],o.y-p[1])>=sz+AL-4))ps.push({x:p[0],y:p[1],w:sz,h:sz*.86,a:a+q[2],sh:sh0})}
  if(ps.length&&!K.addGroup(ps,{tight:true,pal:p0,fz,tw,gap:8}))for(const q of ps)K.addB(q.x,q.y,q.w,q.h,q.a,q.sh,true,false,'house',[p0],fz,0,tw)}
 if(D.silo){const p=T(w/2-50,-h/2+50);K.addX(p[0],p[1],64*ri(1,2),64,a,'silo',0,{gap:4,o:{v:ri(0,2)}})}
 if(D.tank){const p=T(w/2-48,h/2-48);K.addX(p[0],p[1],62,62,0,'tank',0,{gap:4,o:{v:ri(0,1)}})}
 if(D.cont)for(let i=0,n=ri(1,3);i<n;i++){const p=T(rr(-.3,.3)*w,h/2-22-i*30);K.addX(p[0],p[1],56*ri(1,2),24,a,'cont',0,{gap:4})}
 if(D.lot){const p=T(w*.18,h*.22);m.flat.push({k:'lot',x:p[0],y:p[1],w:w*.5,h:h*.4,a,s:ri(0,1e6)})}
 if(D.tur)m.tspots.push(T(w/2-40,h/2-40));
 if(R()<(D.wall?.85:.4))K.wallRect(x,y,a,w+8,h+8,12,[T(gs[0],gs[1]),T(-gs[0],-gs[1])]);   // muro di cinta
 if(D.field){const p=T(0,h/2+110),fw=w*rr(.8,1.2);if(!rectOnRoad(p[0],p[1],fw,180,a,8)&&!m.own[K.cell(p[0],p[1])]&&!wetCell(p[0],p[1])){K.clearRect(p[0],p[1],fw,180,a,4);K.stampR(p[0],p[1],fw,180,a,8,ZTI.rural,BIO.farm,-1);m.flat.push({k:'field',x:p[0],y:p[1],w:fw,h:180,a,v:ri(0,5),s:ri(0,1e6),hedge:R()<.5})}}
 for(let i=0,n=D.x.length?ri(2,4):0;i<n;i++){const p=T(rr(-.4,.4)*w,rr(-.4,.4)*h);if(clearAt(p[0],p[1],14))m.flat.push({k:'veh',v:pick(D.x),x:p[0],y:p[1],a:a+rr(-.5,.5),col:pick(['#8a6a3a','#c0392b','#27ae60','#e67e22','#6b7580']),r:20,s:ri(0,1e6),o:{n:5,w:26}})}
 m.flat.push({k:'fence',pts:[T(-w/2+5,-h/2+5),T(w/2-5,-h/2+5),T(w/2-5,h/2-5),T(-w/2+5,h/2-5)],s:ri(0,1e6)});
 for(let i=0,n=ri(2,5);i<n;i++){const e=R()<.5,sg=R()<.5?1:-1,p=e?T(rr(-.5,.5)*w,sg*(h/2+16)):T(sg*(w/2+16),rr(-.5,.5)*h);K.tree(p[0],p[1],rr(13,20))}
 gTagFrom(K,kind,pals&&pals.pave,f0,o0);
 K.K0.noSlab=0;return{x,y,w,h,a,kind,ends:[gate]}}
const GZT_CH={urban:'com',indus:'ind',mil:'mil',rural:'rur'};   // carattere del piazzale di un piccolo sito, dal suo tipo di zona
// riempitivi: piccoli siti lungo le strade, tessuto urbano attorno alle città (affacciato alle vie), edifici singoli sulle strade (più fitti verso la costa)
function gFillers(K){const{m,R,rr,pick,shuf,PROF}=K,T=K.T;
 const kindAt=(x,y)=>{let z=0,bd=1100;for(const s of m.sites){const d=Math.hypot(x-s.x,y-s.y)-s.r;if(d<bd){bd=d;z=ZTI[GDIST[s.k]?GDIST[s.k].zt:'rural']}}   // vicino a un distretto ne prende il carattere, altrimenti dipende dal terreno
  const b=K.bioAt(x,y);if(z==2)return R()<.75?'hamlet':'roadside';if(z==3)return R()<.7?'depot':'roadside';if(z==4)return'outpost';
  return b==BIO.forest?'lumber':b==BIO.rock?'mine':z==1||R()<.6?'farmstead':pick(['hamlet','roadside','outpost'])};
 const cand=[];for(const rd of m.roads){if(rd.site||rd.pts.length<8)continue;for(let i=3;i<rd.pts.length-3;i+=5)cand.push([rd,i,R()<.5?1:-1])}
 let n=0;const nMin=Math.round(PROF.minor*T.minor);
 for(const[rd,i,sd]of shuf(cand)){if(n>=nMin)break;const q=rd.pts[i],q2=rd.pts[i+1],a=Math.atan2(q2[1]-q[1],q2[0]-q[0]),kind=kindAt(q[0],q[1]),D=GSMALL[kind];
  for(const[sc,ex]of[[1,0],[1,70],[.8,30],[.66,110]]){const d=rd.w/2+D.h[1]*sc/2+rr(26,50)+ex;if(gSmall(K,q[0]-Math.sin(a)*d*sd,q[1]+Math.cos(a)*d*sd,a+(sd<0?Math.PI:0),kind,sc)){n++;break}}}
 const fill=PROF.fill*T.fabric;
 if(fill>0){const towns=m.sites.filter(s=>s.ds),near=(x,y)=>{let b=null,bd=1e9;for(const s of towns)for(const D of s.ds){const d=Math.hypot(x-D.x,y-D.y)-D.rad;if(d<bd){bd=d;b=D}}return[b,bd]};
  const SB=new Map(),sbb=rd=>{let q=SB.get(rd);if(!q){q=[];for(let k=0;k<rd.pts.length-1;k++){const A=rd.pts[k],B=rd.pts[k+1];q.push(Math.min(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[0],B[0]),Math.max(A[1],B[1]))}SB.set(rd,q)}return q};   // riquadri dei tratti: si saltano quelli più lontani del migliore; ogni strada una volta sola
  const RS=new Set(),roadDir=(x,y)=>{let bd=1e9,ba=null;RS.clear();for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const a=m.roadCells.get(((x/100|0)+i)*1024+(y/100|0)+j);if(a)for(const rd of a){if(RS.has(rd))continue;RS.add(rd);const q=sbb(rd);for(let k=0;k<rd.pts.length-1;k++){const ex=Math.max(q[4*k]-x,0,x-q[4*k+2]),ey=Math.max(q[4*k+1]-y,0,y-q[4*k+3]);if(ex*ex+ey*ey>bd*bd+1e-6)continue;const A=rd.pts[k],B=rd.pts[k+1],vx=B[0]-A[0],vy=B[1]-A[1],t=clamp(((x-A[0])*vx+(y-A[1])*vy)/(vx*vx+vy*vy||1),0,1),d=Math.hypot(x-A[0]-vx*t,y-A[1]-vy*t);if(d<bd){bd=d;ba=Math.atan2(vy,vx)}}}}return bd<260?ba:null};
  for(let i=0,ns=Math.round(6000*fill);i<ns;i++){const cs=R()<.5,q=cs?(v=>fromUV(coastV(v)-rr(150,1100),v))(rr(150,WH-150)):[rr(150,WW-150),rr(150,WH-150)],x=q[0],y=q[1],ci=K.cell(x,y);if(m.own[ci]||m.WN[ci])continue;
   const[D,d]=near(x,y);if(!D||!cs&&R()>clamp(1-d/(fill>=.9?900:600),0,1))continue;const a=roadDir(x,y);if(a==null)continue;
   for(const sc of[1,.84,.7])if(gSmall(K,x,y,a,'block',sc,d<900?D.tone:null))break}}
 const rds=m.roads.filter(r=>!r.site&&r.pts.length>=4),nS=Math.round(Math.pow(PROF.city,1.3)*330*T.single);let ns=0;
 if(rds.length)for(let t=0;ns<nS&&t<nS*12;t++){const rd=pick(rds),j=1+(R()*(rd.pts.length-2)|0),q=rd.pts[j],q2=rd.pts[j+1]||rd.pts[j-1],a=Math.atan2(q2[1]-q[1],q2[0]-q[0]),
   cf=clamp(1-(coastV(seaV(q[0],q[1]))-seaU(q[0],q[1]))/1600,0,1);if(R()>.35+.65*cf)continue;
  const sd=R()<.5?1:-1,w=rr(BLD_MIN+16,170),h=rr(BLD_MIN+10,Math.min(150,w)),d=rd.w/2+h/2+rr(16,44),x=q[0]-Math.sin(a)*d*sd,y=q[1]+Math.cos(a)*d*sd,ci=K.cell(x,y);
  if(m.own[ci]||m.WN[ci]||wetCell(x,y))continue;
  const pal=cf>.4||PROF.city>=.45?PAL_CITY:PAL_RES;if(K.fitB(x,y,w,h,a,a,pick(BTOWN),'house',[pick(pal)],null)){K.stampC(x,y,Math.max(w,h)*.6,null,null,-1);ns++}}}

// ====================================================================================================
// COLORI: famiglie di tinte del tema (GTH.tones / GTH.tonesSite) o quelle di sempre (TONES, SITE_TONE)
// ====================================================================================================
function gTone(K,ch){const{R,rr,ri,pick}=K,F=(K.T.tones||TONES)[ch]||(K.T.tones||TONES).com,f=pick(F),wild=R()<K.T.toneWild,h0=rr(f[0],f[1]),s0=rr(f[2],f[3]),l0=rr(f[4],f[5]),out=[];   // wild: quartiere variopinto
 for(let i=0,n=ri(2,4);i<n;i++){const h=wild?h0+i*rr(50,110):h0+rr(-9,9),s=s0+rr(-6,6),l=l0+rr(-7,7);out.push(BPAL.push([hsl(h,s+4,l-13),hsl(h,s,l)])-1)}
 if(R()<.2)out.push(pick({res:PAL_RES,com:PAL_COM,ind:PAL_IND,mil:PAL_MIL}[ch]||PAL_CITY));   // ogni tanto un edificio "fuori tono"
 const ps=Math.min(s0*.4,14),pl=clamp(l0*.62,22,34);out.pave=[hsl(h0,ps,pl),hsl(h0,ps,pl-8)];   // pavimento della zona (piazzali e cortili): stessa tinta degli edifici, scura e poco satura
 return out}
function gSiteTone(K,k){const{rr}=K,TS=K.T.tonesSite||SITE_TONE,f=Array.isArray(TS)?TS:TS[k];if(!f)return null;const h0=rr(f[0],f[1]),s0=rr(f[2],f[3]),l0=rr(f[4],f[5]),pals=[];
 for(let i=0;i<3;i++){const h=h0+rr(-6,6),s=s0+rr(-5,5),l=l0+rr(-6,6);pals.push(BPAL.push([hsl(h,s+4,l-13),hsl(h,s,l)])-1)}
 const sl=clamp(l0*.66,18,36);return{pals,slab:[hsl(h0,s0*.5,sl),hsl(h0,s0*.5,sl-8)]}}

/* ═══ PARTE 2 ═══ ARREDO DELLA MAPPA: l'ultima fase del generatore (gDecor).
   Qui si decide TUTTO ciò che lo sfondo disegna sopra il terreno: acqua dei piazzali, lampioni, auto in sosta, scene, cortili degli edifici,
   temi e arredi dei piazzali. Lo sfondo (AGbake.js) legge i piani e dipinge, senza scegliere nulla.
   Ogni oggetto si piazza guardando le posizioni VERE di ciò che c'è già: edifici e muri (bsd), alberi, strade, acqua, dislivelli,
   superfici "a blocco" (parchi, piazze, parcheggi, campi) e gli arredi già piazzati (registro GDP). Chi viene prima sceglie, chi viene dopo si adatta:
     1 pavimenti, temi e stradine dei piazzali (con i loro canali e vasche)   gSlabBase
     2 acqua delle altre superfici (parchi, piazze, piscine, vasche, canali)  gFlatWater
     3 lampioni e auto in sosta lungo le strade                              gRoadDecor
     4 scene (siti, piazzole, acqua, città, campo aperto)                    gScenes
     5 cortili degli edifici: fronte verso la strada, file lungo i muri, angoli   gCourt
     6 aree dei temi e arredi dei piazzali                                   gSlabFill
     7 luci: ponti, moli, arene, piazze, muri degli edifici; densità massima  gLights
   Il COME si decora (texture, temi, arredi, filari, cortili) dipende dal kit della zona, del distretto o del piccolo sito (GDECK in AGgenCat.js).
   Tutto è deterministico dal seed (hash e generatori casuali propri): host e client ottengono lo stesso arredo, in rete non viaggia nulla.
   Gira una volta per mappa, DOPO le missioni (che aggiungono piazzole e scene): la chiama la preparazione dello sfondo (decorPrep, AGbake.js).

   PIANI che lo sfondo legge
   slab.dp   {ch carattere, tx [texture, cornice|null], th tema (GSLT), bd [4 bordi: 0 niente, 1 paletti, 2 siepe], ln stradine,
              A aree del tema [{x,y,w,h,pond?}], it oggetti [{t:'e' filare (k pezzo, q indice) | 'b' dettaglio del tema (n) | 'd' arredo (d nome, n), x,y,r rotazione}]}
              ln = {st stile, ped pedonale, rw larghezza, L corsie [{p punti, c chiusa}], W canali [{p, w}], pool vasca {x,y,w,h}, br passerelle [[x,y,angolo,lunghezza]]}
              (coordinate del piazzale: centro 0,0, assi ruotati di slab.a)
   pslab.dp  {tx}
   park.pk   laghetto del parco [x,y] (0 = niente)
   edifici   ycol colore del cortile · ye larghezza · yd oggetti [{k bay|truck|bush|lamp|box|crate|manhole|sign|bins, x,y,a, c}] (coordinate dell'edificio)
   M.swat    acqua che rallenta (slabWet: AGgame.js, AGsim.js) · DC.LAMPS luci della notte · M.flat: lamp, car, truck, scn, veh, boat, market, … */

// ====================================================================================================
// ACQUA DEI PIAZZALI E DELLE SUPERFICI (gioco: rallenta i giocatori come l'acqua vera, con gli stessi spruzzi)
// forme in coordinate del mondo: e ellisse ruotata · r rettangolo ruotato · p polilinea con mezza larghezza · g poligono pieno · b passerella (annulla l'acqua sotto di sé)
// ====================================================================================================
const SWG=256;
function gwPut(o,x0,y0,x1,y1){const W=M.swat;for(let cx=Math.floor(x0/SWG);cx<=Math.floor(x1/SWG);cx++)for(let cy=Math.floor(y0/SWG);cy<=Math.floor(y1/SWG);cy++){const k=cx*4096+cy;let a=W.g.get(k);if(!a)W.g.set(k,a=[]);a.push(o)}}
const gwEll=(x,y,rx,ry,rot)=>{const R=Math.max(rx,ry);gwPut({k:'e',x,y,rx,ry,c:Math.cos(rot),s:Math.sin(rot)},x-R,y-R,x+R,y+R)};
const gwRect=(x,y,w,h,rot,kind)=>{const R=Math.hypot(w,h)/2;gwPut({k:kind||'r',x,y,w:w/2,h:h/2,c:Math.cos(rot),s:Math.sin(rot)},x-R,y-R,x+R,y+R)};
function gwPoly(P,hw,fill){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
 gwPut(fill?{k:'g',pts:P}:{k:'p',pts:P,hw},x0-hw,y0-hw,x1+hw,y1+hw)}
function swIn(o,x,y){if(o.k=='p')return segNear(o.pts,x,y)[0]<o.hw;if(o.k=='g'){const P=o.pts;let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}const dx=x-o.x,dy=y-o.y,u=dx*o.c+dy*o.s,v=-dx*o.s+dy*o.c;
 return o.k=='e'?(u*u)/(o.rx*o.rx)+(v*v)/(o.ry*o.ry)<1:Math.abs(u)<o.w&&Math.abs(v)<o.h}
// laghetto del parco del castello: sagoma irregolare in coordinate locali (usata per il disegno in AGbake.js e per l'acqua qui sotto)
function cPond(f,j,x,y,R){const P=[],p1=((f.s|0)%997)*.013+j*1.7,p2=((f.s|0)%613)*.021+j*2.3;for(let i=0;i<24;i++){const t=i/24*TAU,r=R*(1+.14*Math.sin(t*3+p1)+.07*Math.sin(t*5+p2));P.push([x+Math.cos(t)*r*1.25,y+Math.sin(t)*r])}P.cx=x;P.cy=y;return P}
// COPERTURE DELL'ACQUA: superfici disegnate SOPRA l'acqua (arena, castello, campi, piazzole...). Dove c'è una copertura l'acqua non si vede, quindi non è acqua:
// niente rallentamento, spruzzi o suono. n=1: copre solo l'acqua naturale (mare, laghi, fiumi), n=0: copre anche l'acqua dei piazzali (M.swat)
const WCOV_K={arena:0,castle:1,court:0,pad:0,launchpad:0,campsite:0,solarArray:0,ventBunker:0,construction:0,animalPen:0,wreckage:0,refuelScene:0,repairScene:0,scn:0};
function wcovBuild(){const G=M.wcov={g:new Map()},put=(o,R,x,y)=>{for(let cx=Math.floor((x-R)/SWG);cx<=Math.floor((x+R)/SWG);cx++)for(let cy=Math.floor((y-R)/SWG);cy<=Math.floor((y+R)/SWG);cy++){const k=cx*4096+cy;let a=G.g.get(k);if(!a)G.g.set(k,a=[]);a.push(o)}};
 for(const f of M.flat){const n=WCOV_K[f.k];if(n==null||f.pts)continue;const a=f.a||0,c=Math.cos(a),s=Math.sin(a);
  if(f.k=='arena'){const rx=f.A+(f.P||0),ry=f.B+(f.P||0);put({k:'e',x:f.x,y:f.y,rx,ry,c,s,n},Math.max(rx,ry),f.x,f.y)}
  else if(f.k=='castle'){const w=f.A+f.mw/2+3,h=f.B+f.mw/2+3;put({k:'r',x:f.x,y:f.y,w,h,c,s,n},Math.hypot(w,h),f.x,f.y)}   // il fossato resta acqua: è in M.swat
  else if(f.w&&f.h)put({k:'r',x:f.x,y:f.y,w:f.w/2,h:f.h/2,c,s,n},Math.hypot(f.w,f.h)/2,f.x,f.y);
  else if(f.r)put({k:'e',x:f.x,y:f.y,rx:f.r,ry:f.r,c:1,s:0,n},f.r,f.x,f.y)}}
function wCov(x,y,nat){const W=M&&M.wcov;if(!W||!W.g.size)return false;const a=W.g.get(Math.floor(x/SWG)*4096+Math.floor(y/SWG));if(!a)return false;
 for(const o of a)if((nat||!o.n)&&swIn(o,x,y))return true;return false}
// il punto è nell'acqua di un piazzale o di una superficie (e non su una passerella)?
function slabWet(x,y){const W=M&&M.swat;if(!W||!W.g.size)return false;if(wCov(x,y,0))return false;const a=W.g.get(Math.floor(x/SWG)*4096+Math.floor(y/SWG));if(!a)return false;let w=false;
 for(const o of a)if(swIn(o,x,y)){if(o.k=='b')return false;w=true}return w&&!onRoad(x,y,0)}   // una strada che ci passa sopra copre l'acqua

// ====================================================================================================
// REGISTRO DEGLI ARREDI GIÀ PIAZZATI (GDP): dischi {x,y,r} e rettangoli ruotati; chi arriva dopo non ci va sopra
// ====================================================================================================
const GDC=128;let GDP=new Map();
function gdPut(e,x0,y0,x1,y1){for(let cx=Math.floor(x0/GDC);cx<=Math.floor(x1/GDC);cx++)for(let cy=Math.floor(y0/GDC);cy<=Math.floor(y1/GDC);cy++){const k=cx*4096+cy;let a=GDP.get(k);if(!a)GDP.set(k,a=[]);a.push(e)}}
const gdDisc=(x,y,r)=>gdPut({x,y,r},x-r,y-r,x+r,y+r);
const gdRect=(x,y,a,w,h)=>{const R=Math.hypot(w,h)/2;gdPut({x,y,r:R,c:Math.cos(a),s:Math.sin(a),hw:w/2,hh:h/2},x-R,y-R,x+R,y+R)};
function gdHit(x,y,r){for(let cx=Math.floor((x-r)/GDC);cx<=Math.floor((x+r)/GDC);cx++)for(let cy=Math.floor((y-r)/GDC);cy<=Math.floor((y+r)/GDC);cy++){const a=GDP.get(cx*4096+cy);if(!a)continue;
  for(const q of a){if(q.hw==null){if(Math.hypot(q.x-x,q.y-y)<q.r+r)return true}else{const dx=x-q.x,dy=y-q.y;if(Math.abs(dx*q.c+dy*q.s)<q.hw+r&&Math.abs(-dx*q.s+dy*q.c)<q.hh+r)return true}}}
 return false}
// rettangoli che si toccano (assi separatori); i dischi valgono come quadrati
function obbHit(A,B){for(const[ax,ay]of[[A.c,A.s],[-A.s,A.c],[B.c,B.s],[-B.s,B.c]]){const d=Math.abs((B.x-A.x)*ax+(B.y-A.y)*ay),
  ra=A.hw*Math.abs(A.c*ax+A.s*ay)+A.hh*Math.abs(-A.s*ax+A.c*ay),rb=B.hw*Math.abs(B.c*ax+B.s*ay)+B.hh*Math.abs(-B.s*ax+B.c*ay);if(d>ra+rb)return false}return true}
function gdHitRect(x,y,a,w,h){const Q={x,y,c:Math.cos(a),s:Math.sin(a),hw:w/2,hh:h/2},R=Math.hypot(w,h)/2;
 for(let cx=Math.floor((x-R)/GDC);cx<=Math.floor((x+R)/GDC);cx++)for(let cy=Math.floor((y-R)/GDC);cy<=Math.floor((y+R)/GDC);cy++){const L=GDP.get(cx*4096+cy);if(!L)continue;
  for(const q of L)if(obbHit(Q,q.hw==null?{x:q.x,y:q.y,c:1,s:0,hw:q.r,hh:q.r}:q))return true}
 return false}
// superfici "a blocco" (parchi, piazze, parcheggi, cantieri, campi, decorazioni dei siti): gli arredi sparsi non ci vanno sopra
const DECO_K=new Set(['motorpool','range','drill','basins','transformer','stockpile','launchpad','drydock','arena']);   // decorazioni proprie dei tipi di sito (FILL in AGgenCat.js; AGnature.js aggiunge le sue)
const GD_BLK=new Set(['park','vpark','lot','construction','field','yard']);
function gdBlocks(){const G=new Map();for(const q of M.flat){let r;
  if((q.k==='circ'||q.k==='market'||q.k==='launchpad'||q.k==='pit')&&q.r)r=q.r;else if((GD_BLK.has(q.k)||DECO_K.has(q.k))&&q.w&&q.h)r=Math.hypot(q.w,q.h)/2;else continue;
  for(let cx=Math.floor((q.x-r)/256);cx<=Math.floor((q.x+r)/256);cx++)for(let cy=Math.floor((q.y-r)/256);cy<=Math.floor((q.y+r)/256);cy++){const k=cx*4096+cy;let a=G.get(k);if(!a)G.set(k,a=[]);a.push(q)}}
 return G}
function gdBlockNear(G,x,y,r){const o=new Set();for(let cx=Math.floor((x-r)/256);cx<=Math.floor((x+r)/256);cx++)for(let cy=Math.floor((y-r)/256);cy<=Math.floor((y+r)/256);cy++){const a=G.get(cx*4096+cy);if(a)for(const q of a)o.add(q)}return[...o]}
// il punto è su una piazza, un parco, un parcheggio, un cantiere o un campo?
function inFlat(BL,x,y,mg){for(const q of BL){if(q.k==='circ'||q.k==='market'||q.k==='launchpad'||q.k==='pit'){if(Math.hypot(x-q.x,y-q.y)<q.r+mg)return true;continue}
  const c=Math.cos(q.a||0),s=Math.sin(q.a||0),dx=x-q.x,dy=y-q.y;if(Math.abs(dx*c+dy*s)<q.w/2+mg&&Math.abs(-dx*s+dy*c)<q.h/2+mg)return true}return false}
// il rettangolo w×h centrato in (cx,cy) e ruotato di ang è libero da edifici, muri e container? (campioni a griglia di passo st: ognuno vale una cella)
function rectFreeB(cx,cy,ang,w,h,st){st=st||12;const c=Math.cos(ang),s=Math.sin(ang),nx=Math.max(1,Math.ceil(w/st)),ny=Math.max(1,Math.ceil(h/st)),dx=w/nx,dy=h/ny,mg=Math.hypot(dx,dy)/2;
 const L=qobs(cx,cy,Math.hypot(w,h)/2+8,[]).filter(o=>{if(o.t!='b')return false;const ox=o.x-cx,oy=o.y-cy,lx=Math.abs(ox*c+oy*s)-w/2,ly=Math.abs(-ox*s+oy*c)-h/2;
  return!(Math.hypot(Math.max(lx,0),Math.max(ly,0))-o.r>mg+.001&&bsdCR(o))});if(!L.length)return true;   // troppo lontani dal riquadro per toccarlo: fuori subito
 for(const o of L)for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const u=-w/2+(i+.5)*dx,v=-h/2+(j+.5)*dy,x=cx+u*c-v*s,y=cy+u*s+v*c,l=toLocal(o,x,y);if(bsd(o,l[0],l[1])<mg)return false}
 return true}
// c'è un dislivello (naturale o artificiale) entro r dal punto? lì non si mette nulla (starebbe a cavallo del muro)
// prima la maschera delle celle di terreno che contengono un cambio di quota (GLE: esatta, la quota è bilineare nella cella), poi gli 8 punti attorno
let GLE=null;
function gleBuild(){const W1=GW+1,E=M.E,b=e=>e<.5?0:e<1.5?1:2;GLE=new Uint8Array(GW*GH);
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const k=j*W1+i,l=b(E[k]);if(b(E[k+1])!==l||b(E[k+W1])!==l||b(E[k+W1+1])!==l)GLE[j*GW+i]=1}}
function lvlEdge(x,y,r){if(GLE){let any=0;for(let j=clamp((y-r)/TC|0,0,GH-1),j1=clamp((y+r)/TC|0,0,GH-1);j<=j1&&!any;j++)for(let i=clamp((x-r)/TC|0,0,GW-1),i1=clamp((x+r)/TC|0,0,GW-1);i<=i1;i++)if(GLE[j*GW+i]){any=1;break}if(!any)return false}
 const l=levelAt(x,y);for(let k=0;k<8;k++){const a=k*Math.PI/4;if(levelAt(x+Math.cos(a)*r,y+Math.sin(a)*r)!==l)return true}return false}
// strade a tratti (celle da 64 px): per gli arredi basta guardare i tratti vicini, non le strade intere (onRoad scorre tutta la polilinea)
let GRS=new Map();const GRC=64;
function grsBuild(){GRS=new Map();for(const rd of M.roads){const hw=rd.w/2,P=rd.pts,m=hw+26;
 for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],sg=[a[0],a[1],b[0],b[1],hw];
  for(let cx=Math.floor((Math.min(a[0],b[0])-m)/GRC);cx<=Math.floor((Math.max(a[0],b[0])+m)/GRC);cx++)for(let cy=Math.floor((Math.min(a[1],b[1])-m)/GRC);cy<=Math.floor((Math.max(a[1],b[1])+m)/GRC);cy++){const k=cx*4096+cy;let L=GRS.get(k);if(!L)GRS.set(k,L=[]);L.push(sg)}}}}
// il punto (con margine r ≤ 26) è su una strada? · su un ponte?
function gOnRoad(x,y,r){const a=GRS.get(Math.floor(x/GRC)*4096+Math.floor(y/GRC));if(!a)return false;
 for(const s of a){const dx=s[2]-s[0],dy=s[3]-s[1],t=clamp(((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy||1),0,1),ex=s[0]+dx*t-x,ey=s[1]+dy*t-y,R=s[4]+r;if(ex*ex+ey*ey<R*R)return true}return false}
const gOnBridge=(x,y)=>nearWater(x,y)&&gOnRoad(x,y,0);
// spazio libero per un oggetto piccolo di raggio r (cortili): mappa, strade, acqua, superfici a blocco, dislivelli, edifici, alberi, arredi già piazzati
function gFree(x,y,r,BL){if(x<r+20||y<r+20||x>WW-r-20||y>WH-r-20)return false;
 if(gOnRoad(x,y,r+2)||gdHit(x,y,r)||slabWet(x,y))return false;if(nearWater(x,y)&&inWater(x,y,r))return false;
 if(BL&&BL.length&&inFlat(BL,x,y,r))return false;if(lvlEdge(x,y,r+4)||gdOnLane(x,y,r))return false;
 for(const q of qobs(x,y,r+40,[])){if(q.t=='t'){if(Math.hypot(q.x-x,q.y-y)<q.r*.6+r)return false}else{const l=toLocal(q,x,y);if(bsd(q,l[0],l[1])<r+1)return false}}
 return true}

// ====================================================================================================
// ATTREZZI
// ====================================================================================================
// scelta pesata con un numero 0..1 (hash): o = {chiave: peso}
function wPick(o,u){let t=0;for(const k in o)t+=o[k];let x=u*t;for(const k in o){x-=o[k];if(x<0)return k}return Object.keys(o)[0]}
const r1=v=>Math.round(v*10)/10,rp=P=>P.map(p=>[r1(p[0]),r1(p[1])]);
const gBez=(p0,p1,p2,p3,n)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;o.push([a*p0[0]+b*p1[0]+c*p2[0]+d*p3[0],a*p0[1]+b*p1[1]+c*p2[1]+d*p3[1]])}return o};
const gEllP=(cx,cy,rx,ry,n)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n*TAU;o.push([cx+Math.cos(t)*rx,cy+Math.sin(t)*ry])}return o};
// segmento ritagliato al rettangolo [-X,X]×[-Y,Y] (Liang-Barsky): [[x0,y0],[x1,y1]] o null
function gClip(x0,y0,x1,y1,X,Y){let t0=0,t1=1;const dx=x1-x0,dy=y1-y0;
 for(const[p,q]of[[-dx,x0+X],[dx,X-x0],[-dy,y0+Y],[dy,Y-y0]]){if(p==0){if(q<0)return null;continue}const r=q/p;if(p<0){if(r>t1)return null;if(r>t0)t0=r}else{if(r<t0)return null;if(r<t1)t1=r}}
 return[[x0+dx*t0,y0+dy*t0],[x0+dx*t1,y0+dy*t1]]}
// spezzata A→B→C con l'angolo in B arrotondato (raggio r)
function gFillet(A,B,C,r){const d1=Math.hypot(A[0]-B[0],A[1]-B[1]),d2=Math.hypot(C[0]-B[0],C[1]-B[1]);r=Math.min(r,d1,d2);if(r<1)return[A,B,C];
 const T1=[B[0]+(A[0]-B[0])/d1*r,B[1]+(A[1]-B[1])/d1*r],T2=[B[0]+(C[0]-B[0])/d2*r,B[1]+(C[1]-B[1])/d2*r],o=[A];
 for(let i=0;i<=8;i++){const t=i/8,u=1-t;o.push([u*u*T1[0]+2*u*t*B[0]+t*t*T2[0],u*u*T1[1]+2*u*t*B[1]+t*t*T2[1]])}o.push(C);return o}
// muri esterni di un edificio (coordinate dell'edificio): [{ax,ay,bx,by,nx,ny,L,q}] con la normale verso fuori dalla sua parte (q)
function gEdges(o){const E=[];
 for(const q of o.pr||[]){const add=(ax,ay,bx,by)=>{let nx=by-ay,ny=ax-bx;const L=Math.hypot(nx,ny);if(L<4)return;nx/=L;ny/=L;if(nx*((ax+bx)/2-q.x)+ny*((ay+by)/2-q.y)<0){nx=-nx;ny=-ny}E.push({ax,ay,bx,by,nx,ny,L,q})};
  if(q.k=='c'){const n=8,R=q.a/Math.cos(Math.PI/n);for(let i=0;i<n;i++){const t0=(i-.5)/n*TAU,t1=(i+.5)/n*TAU;add(q.x+Math.cos(t0)*R,q.y+Math.sin(t0)*R,q.x+Math.cos(t1)*R,q.y+Math.sin(t1)*R)}}
  else if(q.vs){const V=q.vs;let cx=0,cy=0;for(const p of V){cx+=p[0]/V.length;cy+=p[1]/V.length}const q2={x:cx,y:cy};
   for(let i=0;i<V.length;i++){const p=V[i],r=V[(i+1)%V.length];let nx=r[1]-p[1],ny=p[0]-r[0];const L=Math.hypot(nx,ny);if(L<4)continue;nx/=L;ny/=L;
    if(nx*((p[0]+r[0])/2-q2.x)+ny*((p[1]+r[1])/2-q2.y)<0){nx=-nx;ny=-ny}E.push({ax:p[0],ay:p[1],bx:r[0],by:r[1],nx,ny,L,q})}}}
 return E}
// colore del pavimento (piazzali e cortili senza zona): scuro e vicino al cemento del terreno; [base, scuro]
const SLAB_COL=[['#454a53','#33373e'],['#474d49','#353a37'],['#4c4743','#393431'],['#414659','#303444'],['#494552','#36323d'],['#3a4849','#2a3637']];
const gPave=(x,y,tn)=>SLAB_COL[tn!=null?tn%SLAB_COL.length:(hs(x|0,y|0,DC.seed+31)*SLAB_COL.length)|0];
// carattere di un punto o di un piazzale: res residenziale, com commerciale, ind industriale, mil militare, rur rurale
function gChAt(x,y){const z=rtype(x,y);return z=='indus'?'ind':z=='mil'?'mil':z=='urban'?(hs(x|0,y|0,DC.seed+57)<.55?'res':'com'):'rur'}
const gSlabCh=f=>f.ch||(f.t==1||f.t==3?'ind':f.t==4?'mil':gChAt(f.x,f.y));
// kit di arredo (GDECK in AGgenCat.js) per il tipo zk, o per il carattere ch se il tipo non ne ha uno; pesi già pronti (temi, arredi, texture)
const GDK=new Map();
function gDeck(zk,ch){const id=(zk||'')+'|'+(ch||'');let K=GDK.get(id);if(K)return K;
 const o=GDECK[zk]||{},b=o.base||ch||'com',B=GDECK_CH[b]||GDECK_CH.com,ci=GCH_I[b]!=null?GCH_I[b]:1,mu=o.mul||{},
  col=T=>{const r={};for(const k in T)if(T[k].w[ci]>0)r[k]=T[k].w[ci];return r},
  mul=(W,F)=>{const r=Object.assign({},W);if(F)for(const k in F)if(r[k]!=null)r[k]*=F[k];for(const k in r)if(!(r[k]>0))delete r[k];return r};
 K={ch:b,tex:mul(o.tex||B.tex,mu.tex),th:mul(o.th||col(GSLT),mu.th),det:mul(o.det||col(GSLD),mu.det),edge:o.edge||B.edge,side:o.side||B.side,
  ln:o.ln||1,bd:o.bd||1,dd:o.dd||1,fc:Object.assign({},B.fc,o.fc||{})};
 if(!Object.keys(K.tex).length)K.tex={conc:1};if(!Object.keys(K.th).length)K.th={parcheggio:1};if(!Object.keys(K.det).length)K.det={tombino:1};
 GDK.set(id,K);return K}

// ====================================================================================================
// 1) PIAZZALI: pavimento, texture, tema, bordi, stradine (e la loro acqua)
// ====================================================================================================
function gSlabBase(f){const S=DC.seed;
 if(f.k=='pslab'){let cx=0,cy=0;for(const q of f.pts){cx+=q[0]/f.pts.length;cy+=q[1]/f.pts.length}   // piazzale poligonale: texture come gli isolati di città, senza cornice
  const ch=f.ch||gSlabCh({x:cx,y:cy,t:f.t}),kit=gDeck(f.zk,ch),sd=((cx|0)*13+(cy|0)*7)|0;f.dp={ch,tx:[wPick(kit.tex,hs(1,sd,S+201)),null]};return}
 const ch=gSlabCh(f),kit=gDeck(f.zk,ch),sd=((f.x|0)*13+(f.y|0)*7)|0,H=(i,k)=>hs(i,sd,S+k),D={ch,kit,it:[]};f.dp=D;
 if(!f.soft&&!f.dt&&f.t==4&&!f.ch)D.tx=['asph',null];   // pista dell'aeroporto: asfalto
 else{const a=wPick(kit.tex,H(1,201)),b=H(3,201)<.38?wPick(kit.tex,H(2,201)):null;D.tx=[a,b&&b!=a?b:null]}
 if(f.soft&&!f.col)f.col=gPave(f.x,f.y,f.tn);
 if(!(f.soft||f.dt))return;
 D.th=f.th&&GSLT[f.th]?f.th:wPick(kit.th,H(5,303));
 if(f.soft){D.bd=[0,1,2,3].map(i=>{const v=H(i,96);return v<kit.side[0]?0:v<kit.side[1]?1:2});D.ln=gLaneFit(f,gSlabGeo(f,D,H,kit));if(D.ln){gLaneWater(f,D.ln);gdLane(f)}}}
// stradine del piazzale (coordinate del piazzale) — 0 anello ottagonale con uscite · 1 corsie curve · 2 reticolo a 45° · 3 anello tondo con raggi
// 4 canale con passerelle e vialetto · 5 stradina singola (dritta, a L o a S) · 6 vasca lunga con vialetto attorno. Temi con mezzi: corsie larghe, gli altri vialetti
function gSlabGeo(f,D,H,kit){const w=f.w,h=f.h,mn=Math.min(w,h);if(mn<150)return null;const T=GSLT[D.th]||{},veh=!!T.veh,wet=!!T.wet;let st=-1;
 if(f.lnF||H(0,79)<Math.min(.95,(veh?.8:.6)*kit.ln)){
  if(f.big&&f.st!=null)st=f.st;
  else if(mn<260)st=H(7,87)<(wet?.55:.8)?5:veh?1:6;
  else st=+wPick(veh?{0:3,1:2,2:2,3:2,4:1,5:2}:wet?{1:2,3:1,4:4,5:2,6:3}:{1:2,3:1,4:2,5:3,6:1},H(8,88))}
 if(st<0)return null;
 const ped=!veh,m=clamp(mn*.1,10,26),cwk=1+H(18,94),rw=ped?clamp(mn*.045,6,10):clamp(mn*.06,7,13),a=w/2-m,b=h/2-m,c=Math.min(a,b)*.38,X=w/2+2,Y=h/2+2,
  G={st,ped,rw:r1(rw),L:[],W:[],pool:null,br:[]},L=(P,cl)=>{if(cl)P=P.concat([P[0]]);G.L.push({p:rp(P),c:cl?1:0})},seg=(x0,y0,x1,y1)=>{const q=gClip(x0,y0,x1,y1,X,Y);if(q)L(q)};
 if(st==0){L([[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]],1);
  for(const sx of[-1,1])for(const sy of[-1,1])seg(sx*(a-c/2),sy*(b-c/2),sx*w/2,sy*h/2);
  seg(0,-b,0,-h/2);seg(0,b,0,h/2);seg(-a,0,-w/2,0);seg(a,0,w/2,0)}
 else if(st==1){const k=H(1,81)<.5?1:-1;L(gBez([-w/2,-b*.5*k],[-a*.3,-b*.9*k],[a*.3,b*.9*k],[w/2,b*.5*k],20));L(gBez([-a*.6,h/2],[-a*.7,0],[a*.1,-b*.2],[a*.55,-h/2],20));L(gEllP(a*.3,b*.1,a*.32,b*.42,28).slice(0,-1),1)}
 else if(st==2){const Dd=clamp(mn*.5,90,230),LL=w+h;for(let k=-Math.ceil(LL/Dd);k<=Math.ceil(LL/Dd);k++){seg(k*Dd-LL,-LL,k*Dd+LL,LL);if(k%2==0)seg(k*Dd+LL,-LL,k*Dd-LL,LL)}}
 else if(st==3){const r2=Math.min(a,b)*.34,n=5+((H(2,82)*3)|0),ph=H(3,83)*TAU;L(gEllP(0,0,a*.78,b*.78,32).slice(0,-1),1);L(gEllP(0,0,r2,r2,20).slice(0,-1),1);
  for(let i=0;i<n;i++){const t=ph+i*TAU/n;seg(Math.cos(t)*r2,Math.sin(t)*r2,Math.cos(t)*(w+h),Math.sin(t)*(w+h))}}
 else if(st==4){const hz=w>=h?H(4,84)<.75:H(4,84)<.25,LL=(hz?w:h)/2,DD=(hz?h:w)/2,cw=clamp(mn*.07,8,16)*cwk,cy=(H(5,85)-.5)*DD*.8,amp=cw*1.5,ph=H(6,86)*6,R=(x,y)=>hz?[x,y]:[-y,x],
   sq=H(19,95)<.5,x1=-LL*.3+(H(22,95)-.5)*LL*.3,x2=LL*.3+(H(23,95)-.5)*LL*.3,y1=clamp(cy+(H(20,95)-.5)*DD*.9,-DD*.7,DD*.7),y2=clamp(cy+(H(21,95)-.5)*DD*.9,-DD*.7,DD*.7),   // sq: canale a tratti dritti con pieghe secche
   tn=H(24,95)<.5?1:Math.sqrt(3),   // pieghe a 45° (tn=1) o a 30° (tn=√3): i tratti obliqui avanzano di |dy|·tn
   Q=sq?(()=>{const a1=x1+Math.abs(y1-cy)*tn,b1=Math.max(x2,a1+20),a2=b1+Math.abs(y2-y1)*tn;return[[-LL-10,cy],[x1,cy],[a1,y1],[b1,y1],[a2,y2],[Math.max(LL+10,a2+10),y2]]})():null,
   Yf=x=>{if(!sq)return cy+Math.sin(x/LL*5+ph)*amp;for(let i=1;i<Q.length;i++)if(x<=Q[i][0]||i==Q.length-1){const A=Q[i-1],B=Q[i];return A[1]+(B[1]-A[1])*clamp((x-A[0])/((B[0]-A[0])||1),0,1)}},wp=[];
  if(sq)for(const q of Q)wp.push(R(q[0],q[1]));else for(let x=-LL-10;x<=LL+10;x+=LL/12)wp.push(R(x,Yf(x)));G.W.push({p:rp(wp),w:r1(cw)});
  for(const t of[-.5,.15,.62]){const x=LL*t,dy=(Yf(x+2)-Yf(x-2))/4,an=Math.atan2(dy,1)+(hz?0:Math.PI/2),p=R(x,Yf(x));G.br.push([r1(p[0]),r1(p[1]),+an.toFixed(3),r1(cw+16)])}
  const sy=cy>0?-1:1,yl=cy+sy*(amp+cw+DD*.25);if(Math.abs(yl)<DD-rw)L([R(-LL,yl),R(LL*.1,yl),R(LL*.1+DD*.3,yl-sy*DD*.3),R(LL,yl-sy*DD*.3)])}
 else if(st==5){const k=(H(9,89)*3)|0,hz=H(10,90)<.5,LL=(hz?w:h)/2,DD=(hz?h:w)/2,R=(x,y)=>hz?[x,y]:[-y,x],y1=(H(11,91)-.5)*DD*1.2,y2=(H(12,91)-.5)*DD*1.2,x1=(H(13,91)-.5)*LL;
  if(k==0)L([R(-LL,y1),R(LL,y1)]);
  else if(k==1){const sy=H(14,91)<.5?-1:1;L(gFillet(R(x1,sy*DD),R(x1,y1),R(LL,y1),Math.min(40,DD*.4)))}
  else L(gBez(R(-LL,y1),R(-LL*.2,y1),R(LL*.2,y2),R(LL,y2),20))}
 else{const hz=w>=h,LL=hz?w:h,DD=hz?h:w,pw=LL*clamp(.4+H(15,93)*.2,.3,.6),ph=clamp(DD*.16,16,34),py=(H(16,93)-.5)*(DD-ph-60)*.6,px=(H(17,93)-.5)*(LL-pw-60)*.5;
  const P=hz?{x:px,y:py,w:pw,h:ph}:{x:-py,y:px,w:ph,h:pw},e=12+rw/2;G.pool={x:r1(P.x),y:r1(P.y),w:r1(P.w),h:r1(P.h)};
  L([[P.x-P.w/2-e,P.y-P.h/2-e],[P.x+P.w/2+e,P.y-P.h/2-e],[P.x+P.w/2+e,P.y+P.h/2+e],[P.x-P.w/2-e,P.y+P.h/2+e]],1);
  if(hz)seg(P.x,P.y+P.h/2+e,P.x,DD);else seg(P.x+P.w/2+e,P.y,DD,P.y)}
 return G}
// le stradine si adattano agli edifici veri del piazzale: via le corsie che passano per più di un quinto sotto un edificio,
// via il canale (e le sue passerelle) se ne tocca uno, via la vasca se non ha spazio libero attorno. Restituisce null se non resta nulla
function gLaneFit(f,G){if(!G)return null;const A0=f.a||0,ca=Math.cos(A0),sa=Math.sin(A0),W=(x,y)=>[f.x+x*ca-y*sa,f.y+x*sa+y*ca],
  inB=(lx,ly,r)=>{const p=W(lx,ly);for(const q of qobs(p[0],p[1],r+30,[])){if(q.t!='b')continue;const l=toLocal(q,p[0],p[1]);if(bsd(q,l[0],l[1])<r)return true}return false},
  _=0;   // stradine e canali passano anche sotto edifici e parcheggi (si disegnano sotto): non si tagliano
 if(G.pool){const P=G.pool,p=W(P.x,P.y);if(!rectFreeB(p[0],p[1],A0,P.w+10,P.h+10,10))G.pool=null}
 return G.L.length||G.W.length||G.pool?G:null}
// piazzali con stradine, indicizzati: gli arredi degli altri (cortili) non ci vanno sopra
let GDS=new Map();
function gdLane(f){const r=Math.hypot(f.w,f.h)/2;for(let cx=Math.floor((f.x-r)/256);cx<=Math.floor((f.x+r)/256);cx++)for(let cy=Math.floor((f.y-r)/256);cy<=Math.floor((f.y+r)/256);cy++){const k=cx*4096+cy;let a=GDS.get(k);if(!a)GDS.set(k,a=[]);a.push(f)}}
function gdOnLane(x,y,r){const a=GDS.get(Math.floor(x/256)*4096+Math.floor(y/256));if(!a)return false;
 for(const f of a){const dx=x-f.x,dy=y-f.y,c=Math.cos(f.a||0),s=Math.sin(f.a||0),lx=dx*c+dy*s,ly=-dx*s+dy*c;if(Math.abs(lx)<f.w/2&&Math.abs(ly)<f.h/2&&gLaneHit(f.dp.ln,lx,ly,2*r))return true}
 return false}
// il punto del piazzale (lx,ly) cade su una corsia, un canale o la vasca (allargati di ex)?
function gLaneHit(G,lx,ly,ex){for(const q of G.L)if(segNear(q.p,lx,ly)[0]<(G.rw+ex)/2)return true;
 for(const q of G.W)if(segNear(q.p,lx,ly)[0]<(q.w+12+ex)/2)return true;
 const P=G.pool;return!!P&&Math.abs(lx-P.x)<P.w/2+10+ex/2&&Math.abs(ly-P.y)<P.h/2+10+ex/2}
// acqua delle stradine: il canale rallenta, le passerelle no; la vasca rallenta
function gLaneWater(f,G){const A0=f.a||0,ca=Math.cos(A0),sa=Math.sin(A0),W=(x,y)=>[f.x+x*ca-y*sa,f.y+x*sa+y*ca];
 for(const q of G.W)gwPoly(q.p.map(p=>W(p[0],p[1])),q.w/2);
 if(G.pool){const p=W(G.pool.x,G.pool.y);gwRect(p[0],p[1],G.pool.w,G.pool.h,A0)}
 for(const[x,y,an,L]of G.br){const p=W(x,y);gwRect(p[0],p[1],L,14,A0+an+Math.PI/2,'b')}}

// ====================================================================================================
// 2) ACQUA DELLE ALTRE SUPERFICI (le stesse forme che lo sfondo dipinge)
// ====================================================================================================
function gFlatWater(){const S=DC.seed;
 for(const f of M.flat){const A0=f.a||0,ca=Math.cos(A0),sa=Math.sin(A0),W=(x,y)=>[f.x+x*ca-y*sa,f.y+x*sa+y*ca];
  if(f.k=='circ'){if(f.pool)gwEll(f.x,f.y,44,44,0)}                                                                 // fontana della piazza
  else if(f.k=='park'){const s=f.s;f.pk=0;if(f.pkP){const q=f.pkP;f.pk=[r1(q[0]),r1(q[1]),q[2]];const R0=28*q[2],H=(i,k)=>hs(i,s|0,S+k),P=[];   // laghetto grande, sagoma e acqua come quello della villa
   for(let i=0;i<26;i++){const t=i/26*TAU,r=R0*(1+.14*Math.sin(t*3+H(1,7)*6)+.07*Math.sin(t*5+H(2,7)*6));P.push(W(q[0]+Math.cos(t)*r*1.25,q[1]+Math.sin(t)*r))}gwPoly(P,0,1)}else if(hs(1,1,s)<.7){const px=(hs(2,2,s)-.5)*f.w*.4,py=(hs(3,3,s)-.5)*f.h*.4,p=W(px,py);f.pk=[r1(px),r1(py)];gwEll(p[0],p[1],38,25,A0+.4)}}   // laghetto del parco
  else if(f.k=='pool')gwRect(f.x,f.y,f.w,f.h,A0);                                                                  // piscina
  else if(f.k=='vpark'&&f.fon&&f.pond){const fo=W(f.fon[0],f.fon[1]),pd=f.pond,N=26,R0=pd[2],H=(i,k)=>hs(i,f.s|0,S+k),P=[];gwEll(fo[0],fo[1],25,25,0);   // villa: fontana e laghetto
   for(let i=0;i<N;i++){const t=i/N*TAU,r=R0*(1+.14*Math.sin(t*3+H(1,7)*6)+.07*Math.sin(t*5+H(2,7)*6));P.push(W(pd[0]+Math.cos(t)*r*1.25,pd[1]+Math.sin(t)*r))}gwPoly(P,0,1)}
  else if(f.k=='basins'){const w=f.w,h=f.h,n=w>h*1.6?3:2,gp=14,bw=(w-gp*(n+1))/n,bh=h-2*gp;for(let i=0;i<n;i++){const p=W(-w/2+gp+i*(bw+gp)+bw/2,0);gwRect(p[0],p[1],bw,bh,A0)}}   // vasche
  else if(f.k=='canal'&&f.pts)gwPoly(f.pts,f.w/2)}}                                                                 // canale

// ====================================================================================================
// 3) LAMPIONI E AUTO IN SOSTA LUNGO LE STRADE
// ====================================================================================================
function gRoadDecor(){const f=M.flat,jn=new Map(),jk=(x,y)=>(x/200|0)*1024+(y/200|0);let seq=0;
 for(const j of M.junc){const k=jk(j.x,j.y);if(!jn.has(k))jn.set(k,[]);jn.get(k).push(j)}
 const nearJ=(x,y,r)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=jn.get(((x/200|0)+i)*1024+(y/200|0)+j);if(a)for(const q of a)if(Math.hypot(q.x-x,q.y-y)<r)return true}return false};
 DC.LAMPS=[];
 for(const rd of M.roads){let acc=0,side=1;
  for(let i=1;i<rd.pts.length;i++){const p=rd.pts[i-1],q=rd.pts[i],L=Math.hypot(q[0]-p[0],q[1]-p[1]),a=Math.atan2(q[1]-p[1],q[0]-p[0]),nx=-Math.sin(a),ny=Math.cos(a);acc+=L;
   if(acc>=150){acc=0;side=-side;if(!nearJ(q[0],q[1],110)){const o=rd.w/2+(rd.sw?10:6),x=q[0]+nx*o*side,y=q[1]+ny*o*side;f.push({k:'lamp',x,y,c:(seq++)%3});gdDisc(x,y,4)}}
   const dens=rd.cls==='hw'?.55:rd.w>=40?.42:.28;
   if(hs(i,seq++,DC.seed)<dens&&!nearJ(q[0],q[1],rd.w+40)){const sd=hs(i,seq,DC.seed+1)<.5?-1:1,isTruck=hs(i,seq,DC.seed+4)<.28,o=rd.w/2+(rd.sw?12:7)+(isTruck?7:5.5);   // in sosta appena oltre il bordo della carreggiata (prima: dentro, a w/2-8): la strada resta al traffico in movimento
    f.push({k:isTruck?'truck':'car',x:q[0]+nx*o*sd,y:q[1]+ny*o*sd,a:a+(sd>0?0:Math.PI),col:CAR_COL[hs(i,seq,DC.seed+2)*CAR_COL.length|0],len:isTruck?38:24,wid:isTruck?14:11})}}}}

// ====================================================================================================
// 4) SCENE: un generatore casuale proprio; evitano strade, acqua, edifici e gli arredi già piazzati
// ====================================================================================================
const SCR={supply:50,repair:64,fieldCamp:56,sam:50,fuelDepot:52,cargoWork:42,scrap:46,wallWork:40,farmyard:62,greenhouse:46,logging:56,wreckShip:72,campsite:30,roadwork:44,crash:34,busStop:36,checkpoint:36,picnic:14,tankPark:0};
async function gScenes(){
 const f=M.flat,R=rng((DC.seed^0x2545F491)>>>0),rr=(a,b)=>a+R()*(b-a),ri=(a,b)=>a+(R()*(b-a+1)|0),pick=a=>a[R()*a.length|0],PQ=(p,u,v)=>[p.x+p.c*u-p.s*v,p.y+p.s*u+p.c*v];   // PQ: punto in coordinate del molo (u lungo il molo, v di traverso)
 // spazio libero per un oggetto di raggio r (registro GDP: scene, lampioni, piazzole…). o.road: ammesso sulla strada · o.water: deve stare tutto in acqua · o.shore: niente controllo acqua · o.om: fattore del margine dagli edifici
 const free=(x,y,r,o)=>{o=o||{};
  if(x<r+40||y<r+40||x>WW-r-40||y>WH-r-40)return false;
  if(gdHit(x,y,r))return false;
  if(!o.road&&circOnRoad(x,y,r,4))return false;
  if(!o.water&&slabWet(x,y))return false;   // acqua dei piazzali (già registrata)
  if(o.water){if(!inWater(x,y,0))return false;for(let i=0;i<8;i++)if(!inWater(x+Math.cos(i*.785)*r*.8,y+Math.sin(i*.785)*r*.8,0))return false}
  else if(!o.shore&&(nearWater(x,y)||wetCell(x,y))){if(inWater(x,y,r*.7))return false;for(let i=0;i<8;i++)if(inWater(x+Math.cos(i*.785)*r,y+Math.sin(i*.785)*r,2))return false}
  const om=o.om==null?.85:o.om;
  for(const q of qobs(x,y,r+60,[])){if(q.t=='t'){if(Math.hypot(q.x-x,q.y-y)<q.r+r*om*.9)return false}else{const l=toLocal(q,x,y);if(bsd(q,l[0],l[1])<r*om)return false}}
  return true};
 const add=(it,r)=>{it.r=r;if(it.s==null)it.s=ri(0,1e6);f.push(it);gdDisc(it.x,it.y,r);return it};
 const rectSpot=(S,r)=>{const c=Math.cos(S.a),s=Math.sin(S.a),hw=S.w/2-r-30,hh=S.h/2-r-30;if(hw<10||hh<10)return null;
  for(let i=0;i<40;i++){const u=rr(-hw,hw),v=rr(-hh,hh),x=S.x+u*c-v*s,y=S.y+u*s+v*c;if(free(x,y,r))return[x,y]}return null};
 const roundSpot=(cx,cy,sp,r,o)=>{for(let i=0;i<40;i++){const t=R()*TAU,d=Math.sqrt(R())*sp,x=cx+Math.cos(t)*d,y=cy+Math.sin(t)*d;if(free(x,y,r,o))return[x,y]}return null};
 const scene=(S,t,n,ex)=>{for(let i=0;i<n;i++){const e=typeof ex==='function'?ex():ex||{},r=t==='tankPark'?34+13*e.n:SCR[t],p=S.w?rectSpot(S,r):roundSpot(S.x,S.y,S.r*.7,r);if(p)add({k:'scn',t,x:p[0],y:p[1],a:(S.a||0)+pick([0,Math.PI/2,Math.PI,-Math.PI/2]),...e},r)}};
 const veh1=(x,y,v,a,col,r,ex)=>add({k:'veh',v,x,y,a,col,...(ex||{})},r);
 // 1) piazzole H: la navicella ci sta sopra (80%) e vicino ci sono camion di rifornimento, casse, fusti. L'estrazione resta libera.
 for(const q of f)if(DECO_K.has(q.k)&&q.x!=null)gdDisc(q.x,q.y,q.r||Math.hypot(q.w,q.h)/2*.8);   // decorazioni dei siti (parcheggi mezzi, poligoni, vasche...): le scene non ci vanno sopra
 const pads=f.filter(q=>q.k==='pad'),old=f.filter(q=>q.k==='refuelScene'||q.k==='smallShip'||q.k==='repairScene');
 for(const p of pads)gdDisc(p.x,p.y,p.r+6);
 for(let i=old.length-1;i>=0;i--){const q=old[i];   // scena di riparazione della base: se cade su un edificio si sposta nel punto libero più vicino (o sparisce)
  if(q.k==='repairScene'&&!free(q.x,q.y,66,{base:1,om:.8})){const p=roundSpot(q.x,q.y,230,66,{base:1,om:.8});if(p){q.x=p[0];q.y=p[1]}else{f.splice(f.indexOf(q),1);old.splice(i,1)}}}
 for(const q of old){const r=q.k==='refuelScene'?84:q.k==='repairScene'?70:40;q.r=r;gdDisc(q.x,q.y,r)}
 for(const p of pads){if(Math.hypot(p.x-EXT[0],p.y-EXT[1])<90)continue;
  let bl=0;for(const o of qobs(p.x,p.y,p.r+40,[]))if((o.t==='t'||o.ty==='rock')&&Math.hypot(o.x-p.x,o.y-p.y)<p.r+o.r+8)bl=1;
  if(bl){for(let i=f.length-1;i>=0;i--){const q=f[i];if(q===p||((q.k==='refuelScene'||q.k==='smallShip')&&Math.hypot(q.x-p.x,q.y-p.y)<14))f.splice(i,1)}continue}   // piazzola coperta da un albero o una roccia: pPads non la disegna, quindi niente navicella sospesa nel vuoto
  if(old.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<14))continue;
  if(R()<.8){f.push({k:'veh',v:pick(['drop','drop','shuttle','fighter','gunship','lander']),x:p.x,y:p.y,a:R()*TAU,col:pick(GRY_COL),r:p.r+6,s:ri(0,1e6)});
   if(R()<.85){for(let t=0;t<30;t++){const th=R()*TAU,d=p.r+rr(40,60),x=p.x+Math.cos(th)*d,y=p.y+Math.sin(th)*d;if(free(x,y,48)){add({k:'scn',t:'supply',x,y,a:th+pick([0,Math.PI/2]),s:ri(0,1e6)},48);break}}}}}
 await tick();
 // 2) siti
 for(const S of M.sites){
  if(S.k==='c'){scene(S,'tankPark',ri(1,2),()=>({n:ri(2,4),des:0}));scene(S,'repair',1);scene(S,'supply',ri(1,2));if(R()<.5)scene(S,'fieldCamp',1);if(R()<.4)scene(S,'sam',1)}
  else if(S.k==='y'){scene(S,'repair',2,{big:1});scene(S,'supply',ri(1,2));scene(S,'cargoWork',1);if(R()<.5)scene(S,'scrap',1)}
  else if(S.k==='n'){scene(S,'sam',2);scene(S,'supply',1);if(R()<.5)scene(S,'tankPark',1,()=>({n:ri(2,3)}))}
  else if(S.k==='a'){   // aeroporto: navicelle parcheggiate sul piazzale (si cercano i posti liberi tra le rocce), trattore di rimorchio e cisterna
   const n=ri(2,4),c=Math.cos(S.a),s=Math.sin(S.a),dir=R()<.5?1:-1,kinds=['drop','shuttle','fighter','gunship','lander'],ap=(u,v)=>[S.x+u*c-v*s,S.y+u*s+v*c],slots=[];
   for(let u=-S.w*.36;u<=S.w*.36;u+=76)for(const dv of[0,38,-38])slots.push([u,S.h*.22+dv]);
   for(let i=slots.length-1;i>0;i--){const j=R()*(i+1)|0,t=slots[i];slots[i]=slots[j];slots[j]=t}
   for(let i=0,np=0;i<slots.length&&np<n;i++){const p=ap(slots[i][0],slots[i][1]);if(free(p[0],p[1],36)){veh1(p[0],p[1],pick(kinds),S.a+dir*Math.PI/2,pick(GRY_COL),36);np++}}
   const a0=ap(0,S.h*.22);{const p=roundSpot(a0[0],a0[1],170,14);if(p)veh1(p[0],p[1],'tug',R()*TAU,'#e67e22',14)}
   {const p=roundSpot(a0[0],a0[1],170,22);if(p)veh1(p[0],p[1],'tanker',S.a,'#c0392b',22)}
   scene(S,'supply',ri(1,2));if(R()<.6)scene(S,'repair',1);if(R()<.5)scene(S,'sam',1)}
  else if(S.k==='i'){scene(S,'fuelDepot',1);scene(S,'cargoWork',ri(1,2));if(R()<.5)scene(S,'scrap',1);if(R()<.5)scene(S,'supply',1)}
  else if(S.k==='k'){scene(S,'supply',1);scene(S,'cargoWork',1);if(R()<.5)scene(S,'sam',1)}
  // posti di blocco ai varchi dei recinti
  if('cynak'.includes(S.k)||(S.k==='i'&&R()<.6)){for(const e of S.ends||[]){const dx=e[0]-S.x,dy=e[1]-S.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
    for(const off of[10,34,-14]){const x=e[0]+ux*off,y=e[1]+uy*off;if(free(x,y,36,{road:true,om:.6})){add({k:'scn',t:'checkpoint',x,y,a:Math.atan2(uy,ux),s:ri(0,1e6),rhino:R()<.3?1:0,open:R()<.5?1:0},36);break}}}}
  // fattoria: aia con balle di fieno, trattore, animali da cortile; serre
  if(S.k==='f'){const n=ri(1,2);for(let i=0;i<n;i++){const p=roundSpot(S.x,S.y,250,62);if(p)add({k:'scn',t:'farmyard',x:p[0],y:p[1],a:R()*TAU},62)}
   if(R()<.5){const p=roundSpot(S.x,S.y,300,46);if(p)add({k:'scn',t:'greenhouse',x:p[0],y:p[1],a:pick([0,Math.PI/2])+rr(-.3,.3),n:ri(2,4)},46)}}
  // villa: lettini e ombrellone intorno alla piscina, auto davanti al garage
  if(S.k==='v'){for(const q of f.slice()){if(q.k==='pool'&&Math.hypot(q.x-S.x,q.y-S.y)<S.r){const c=Math.cos(q.a||0),s=Math.sin(q.a||0),P=(u,v)=>[q.x+u*c-v*s,q.y+u*s+v*c];
     for(const[u,v]of[[-q.w*.28,q.h/2+13],[0,q.h/2+13],[q.w*.28,-q.h/2-13]]){const p=P(u,v);if(free(p[0],p[1],8,{om:.5,road:true}))veh1(p[0],p[1],'sunbed',(q.a||0)+(v>0?0:Math.PI)+Math.PI/2,pick(['#f4f1e8','#ecf0f1','#f8c471']),9)}
     const p=P(q.w/2+16,0);if(free(p[0],p[1],10,{om:.5}))veh1(p[0],p[1],'parasol',0,pick(['#e74c3c','#f1c40f','#2e86c1']),10)}
    if(q.k==='slab'&&q.t===5&&Math.hypot(q.x-S.x,q.y-S.y)<S.r){const c=Math.cos(q.a||0),s=Math.sin(q.a||0),P=(u,v)=>[q.x+u*c-v*s,q.y+u*s+v*c];
     for(const[u,v]of[[-q.w*.32,q.h*.1],[-q.w*.18,q.h*.12]]){const p=P(u,v);if(R()<.6&&free(p[0],p[1],14,{om:.6}))add({k:'car',x:p[0],y:p[1],a:(q.a||0)+Math.PI/2*pick([1,-1]),col:pick(CAR_COL),len:24,wid:11},14)}}}}
  // porto: lavori in banchina e barche ormeggiate lungo i moli
  if(S.k==='p'){for(const p of S.piers||[]){
    if(R()<.7){const q=PQ(p,rr(-p.L/2+120,p.L/2-60),rr(-p.W*.1,p.W*.1));if(free(q[0],q[1],40,{om:.7,shore:1,road:true}))add({k:'scn',t:'cargoWork',x:q[0],y:q[1],a:p.a,s:ri(0,1e6)},42)}
    for(let i=0,n=ri(1,3);i<n;i++){const q=PQ(p,rr(-p.L/2+100,p.L/2-30),rr(-p.W/2+22,p.W/2-22)),k=pick(['hauler','forklift','crates','forklift','pallet']);if(free(q[0],q[1],16,{om:.7,shore:1,road:true}))veh1(q[0],q[1],k,p.a+(R()<.5?0:Math.PI),pick(IND_COL),k=='hauler'?24:12,{o:{cc:pick(CONT_COL)}})}
    for(const sd of[-1,1])if(R()<.6){const sty=pick([0,1,2,5,9,3]),b=BOAT_BASE[sty],len=Math.round(b[0]*rr(.9,1.6)),wid=Math.max(6,Math.round(len*b[1])),q=PQ(p,rr(-p.L/2+50,p.L/2-40),sd*(p.W/2+wid/2+7));
     if(free(q[0],q[1],len/2,{water:1}))add({k:'boat',x:q[0],y:q[1],a:p.a+rr(-.06,.06)+(R()<.5?0:Math.PI),col:pick(CAR_COL),len,wid,sty},len/2)}}}
 }
 await tick();
 // 3) acqua: barche di ogni tipo e dimensione (fiumi, laghi, mare) e pontili sui laghi
 const boat=(x,y,a,sty,len0,col,mw)=>{const b=BOAT_BASE[sty];let len=len0,wid=Math.max(5,len*b[1]);if(mw&&wid>mw){const k=mw/wid;len*=k;wid*=k}if(len<9)return null;len=Math.round(len);wid=Math.round(wid);
  const c=Math.cos(a),s=Math.sin(a),ok=free(x,y,len/2*.9,{water:1})&&[[1,0],[-1,0]].every(q=>inWater(x+q[0]*c*len*.5,y+q[0]*s*len*.5,0))&&[[1],[-1]].every(q=>inWater(x-s*q[0]*wid*.6,y+c*q[0]*wid*.6,0));
  return ok?add({k:'boat',x,y,a,col:col||pick(CAR_COL),len,wid,sty},len/2):null};
 for(const rv of M.rivers){const P=rv.pts;let i=ri(3,6);while(i<P.length-3){const p=P[i],q=P[i+1],a=Math.atan2(q[1]-p[1],q[0]-p[0]),nx=-Math.sin(a),ny=Math.cos(a),wi=rv.wp?rv.wp[i]:rv.w,off=(wi/2)*rr(-.35,.35),sty=pick([0,0,1,2,3,8,9]);   // wi: larghezza del fiume in quel punto
   if(R()<.7)boat(p[0]+nx*off,p[1]+ny*off,a+(R()<.5?0:Math.PI),sty,BOAT_BASE[sty][0]*rr(.8,2),null,wi*.34);i+=ri(7,13)}}
 for(const l of M.lakes){const mr=Math.min(...l.a);if(mr<110)continue;for(let k=0,nb=ri(2,5);k<nb;k++){const t=R()*TAU,d=Math.sqrt(R())*mr*.6,sty=pick([0,1,2,3,3,8,9,7]);boat(l.x+Math.cos(t)*d,l.y+Math.sin(t)*d,R()*TAU,sty,BOAT_BASE[sty][0]*rr(.8,2.1),null,mr*.2)}
  if(mr>=140&&R()<.6){const t=R()*TAU,r0=rad(l,l.x+Math.cos(t)*100,l.y+Math.sin(t)*100),x=l.x+Math.cos(t)*(r0-8),y=l.y+Math.sin(t)*(r0-8);   // pontile di legno + barca ormeggiata
   if(free(x,y,34,{shore:1,om:.5})){add({k:'scn',t:'jetty',x,y,a:t+Math.PI},34);const sty=pick([0,2,8,1]),b=BOAT_BASE[sty],len=Math.round(b[0]*rr(.9,1.3)),c=Math.cos(t+Math.PI),s=Math.sin(t+Math.PI),lat=len*b[1]/2+9;boat(x+c*6-s*lat,y+s*6+c*lat,t+Math.PI,sty,len,null)}}}
 for(let gi=0,ng=Math.round(18*Math.max(.35,M.dec));gi<ng;gi++){const cv=rr(300,WH-300),[x,y]=fromUV(coastV(cv)+rr(110,560),cv),grp=pick([[1,1,9,2],[3,0,7],[4,5,4],[6,6],[1,1,1,2,8],[0,2,0]]),a0=R()*TAU;
  for(let i=0;i<Math.min(grp.length,ri(1,4));i++){const sty=grp[i],big=sty==7||sty==6||sty==4?rr(1,1.5):rr(.9,2.1);boat(x+rr(-110,110),y+rr(-110,110),a0+rr(-.5,.5),sty,BOAT_BASE[sty][0]*big,null)}}
 await tick();
 // 4) città: lavori stradali, incidenti, fermate dell'autobus, mercati, panchine nei parchi, cantieri murari
 const U=M.sites.filter(s=>'grl'.includes(s.k));
 if(U.length){const near=(x,y)=>U.some(s=>Math.hypot(x-s.x,y-s.y)<s.r+80),cands=[];
  for(const rd of M.roads){if(rd.ty==1||rd.cls==='hw'||rd.cls==='al')continue;for(let i=4;i<rd.pts.length-4;i+=3)if(near(rd.pts[i][0],rd.pts[i][1]))cands.push([rd,i])}
  for(let i=cands.length-1;i>0;i--){const j=R()*(i+1)|0,t=cands[i];cands[i]=cands[j];cands[j]=t}
  const nearJ=(x,y,r)=>{for(const j of M.junc)if(Math.hypot(j.x-x,j.y-y)<r)return true;return false};
  let nRw=ri(2,3)+U.length,nCr=ri(1,3),nBs=U.length*2+ri(0,2);
  for(const[rd,i]of cands){if(!nRw&&!nCr&&!nBs)break;const p=rd.pts[i],q=rd.pts[i+1],a=Math.atan2(q[1]-p[1],q[0]-p[0]);if(nearJ(p[0],p[1],95))continue;
   const nx=-Math.sin(a),ny=Math.cos(a),w=rd.w;
   if(nRw&&R()<.45&&free(p[0],p[1],44,{road:1,om:.4})){add({k:'scn',t:'roadwork',x:p[0],y:p[1],a,s:ri(0,1e6)},44);nRw--}
   else if(nBs&&w>=26&&R()<.5){const x=p[0]+nx*(w/2-8),y=p[1]+ny*(w/2-8);if(free(x,y,36,{road:1,om:.4})){add({k:'scn',t:'busStop',x,y,a,s:ri(0,1e6)},36);nBs--}}
   else if(nCr&&free(p[0],p[1],34,{road:1,om:.4})){add({k:'scn',t:'crash',x:p[0],y:p[1],a,s:ri(0,1e6)},34);nCr--}}
  for(const S of U)scene(S,'wallWork',ri(1,2),()=>({a:0}))}
 for(const q of f.slice()){
  if(q.k==='circ'&&q.t===2&&!q.pool)f.push({k:'market',x:q.x,y:q.y,a:R()*TAU,s:ri(0,1e6),r:q.r});
  else if(q.k==='park'&&R()<.6){const c=Math.cos(q.a||0),s=Math.sin(q.a||0),u=rr(-.3,.3)*q.w,v=rr(-.3,.3)*q.h,x=q.x+u*c-v*s,y=q.y+u*s+v*c;if(free(x,y,16,{om:.6,road:1}))add({k:'scn',t:'picnic',x,y,a:R()*TAU,s:ri(0,1e6)},16)}
  // campi: mandrie al pascolo, balle di fieno nei campi mietuti, un secondo trattore al lavoro
  else if(q.k==='field'){const h=R(),w=q.w*.8,hh=q.h*.8;
   if((q.v===1||q.v===3)&&h<.4)f.push({k:'scn',t:'pasture',x:q.x,y:q.y,a:q.a,w,h:hh,n:Math.max(4,Math.min(11,Math.round(w*hh/2600))),kind:pick(['cow','sheep','sheep','horse','cow']),s:ri(0,1e6),r:Math.hypot(w,hh)/2+10});
   else if(q.v===0&&h<.5)f.push({k:'scn',t:'pasture',x:q.x,y:q.y,a:q.a,w,h:hh,n:ri(5,9),bales:1,s:ri(0,1e6),r:Math.hypot(w,hh)/2+10});
   else if(h<.18&&!f.some(z=>z.k==='tractor'&&Math.hypot(z.x-q.x,z.y-q.y)<8))f.push({k:'tractor',x:q.x,y:q.y,a:0,fa:q.a,fw:q.w,fh:q.h,col:pick(['#27ae60','#c0392b','#2980b9','#e67e22'])})}}
 await tick();
 // 5) campo aperto: relitti di navicelle, bivacchi, taglialegna, pannelli solari, depositi, accampamenti
 // (negli interni non c'è campo aperto)
 const SC=Object.assign({},GSCN,(GTH[M.th|0]||{}).scenes||{}),pk=W=>{if(!W)return null;let x=R(),tot=0,last=null;for(const k in W){tot+=W[k];last=k;x-=W[k];if(x<0)return k}return tot>=.999?last:null};   // scene del tema (GTH[th].scenes) al posto di quelle di sempre
 if(!M.hi)for(let i=0,n=0;i<110&&n<Math.round(30*M.dec);i++){const[x,y]=landXY(R,350,400,350);if(wetCell(x,y))continue;const t=rtype(x,y),a=R()*TAU,k=pk(SC[t]),e=k&&GSCNK[k],ok=e?[k,e[0],e[1]?e[1](ri):null]:null;
  if(!ok||!free(x,y,ok[1],{om:.7}))continue;n++;
  if(ok[0]==='solar')add({k:'solarArray',x,y,w:85,h:50,a},48);else add({k:'scn',t:ok[0],x,y,a,s:ri(0,1e6),...(ok[2]||{})},ok[1])}
 // vecchi oggetti: raggio d'ingombro per l'indice dei blocchi di sfondo (così non vengono tagliati)
 const PR={tractor:60,animalPen:70,construction:0,solarArray:56,ventBunker:30};for(const q of f)if(q.r==null&&PR[q.k])q.r=PR[q.k];
}
// scene in campo aperto per tipo di terreno: {scena: peso} (somma sotto 1: il resto è niente) · un tema le cambia con GTH[th].scenes
const GSCN={nature:{wreckShip:.3,campsite:.3,logging:.4},rural:{solar:.4,greenhouse:.3,farmyard:.3},indus:{scrap:.4,cargoWork:.35,fuelDepot:.25},mil:{tankPark:.4,fieldCamp:.3,sam:.3},urban:{wallWork:.5}};
// ingombro della scena e valori in più (dal generatore casuale dell'arredo)
const GSCNK={wreckShip:[72],campsite:[30],logging:[56],solar:[48],greenhouse:[46,ri=>({n:ri(2,3)})],farmyard:[62],scrap:[46],cargoWork:[42],fuelDepot:[52],tankPark:[34+13*3,()=>({n:3})],fieldCamp:[56],sam:[50],wallWork:[40]};
// ====================================================================================================
// 5) CORTILI DEGLI EDIFICI: pavimento (ycol, ye) e oggetti (yd) in coordinate dell'edificio.
// Fronte = il muro che guarda la strada più vicina: posti auto (ingresso libero a metà), lampioni ai lati dell'ingresso o baie per i camion.
// Gli altri muri: a volte una fila dello stesso oggetto (siepi, casse, lampioni…); qualche angolo con un tombino o un cespuglio. Tutto secondo il kit.
// ====================================================================================================
const YD_R={bay:12,truck:15,bush:6,lamp:4,box:7,crate:6,manhole:5,sign:5,bins:7};    // ingombro (raggio)
const YD_SP={bush:15,lamp:44,box:20,crate:15,manhole:60,sign:48,bins:24};           // passo delle file lungo i muri
function gCourt(o,BK){const S=DC.seed,sd=(o.id|0)*17+3,H=(i,k)=>hs(i,sd,S+k),fz=o.fz||1;
 o.ye=6*(1+hs(o.id|0,3,S)*2);                                       // 6 … 18 px di pavimento attorno ai muri
 if(o.ycol==null)o.ycol=fz==4?'#6f9a58':gPave(o.x,o.y)[0];         // giardino delle isole: prato
 o.yd=[];if(fz==4)return;
 const F=gDeck(o.zk,gChAt(o.x,o.y)).fc,E=gEdges(o);if(!E.length)return;
 const W=(lx,ly)=>[o.x+lx*o.c-ly*o.s,o.y+lx*o.s+ly*o.c],BL=gdBlockNear(BK,o.x,o.y,o.r+80);
 const put=(k,lx,ly,a,c)=>{const r=YD_R[k],p=W(lx,ly);if(bsd(o,lx,ly)<r+1||!gFree(p[0],p[1],r,BL))return false;o.yd.push({k,x:r1(lx),y:r1(ly),a:+a.toFixed(3),c});gdDisc(p[0],p[1],r);return true};
 // fronte: il muro (lungo almeno 30 px) da cui, andando dritti in fuori, si arriva prima a una strada
 let fr=null,fd=1e9;for(const e of E){if(e.L<30)continue;const mx=(e.ax+e.bx)/2,my=(e.ay+e.by)/2;
  for(let t=10;t<=150&&t<fd;t+=10){const p=W(mx+e.nx*t,my+e.ny*t);if(gOnRoad(p[0],p[1],0)){fd=t;fr=e;break}}}
 if(fr){const kind=wPick(F.front,H(0,40)),ux=(fr.bx-fr.ax)/fr.L,uy=(fr.by-fr.ay)/fr.L,an=Math.atan2(fr.ny,fr.nx),mx=(fr.ax+fr.bx)/2,my=(fr.ay+fr.by)/2,
   P=(u,d)=>[mx+ux*u+fr.nx*d,my+uy*u+fr.ny*d];
  if(kind=='park'){const nb=Math.floor((fr.L-8)/22);for(let i=0;i<nb;i++){const u=(i-(nb-1)/2)*22;if(Math.abs(u)<13)continue;   // l'ingresso, a metà del muro, resta libero
    const p=P(u,17);put('bay',p[0],p[1],an,H(i,41)<.65?(H(i,42)*CAR_COL.length)|0:-1)}}
  else if(kind=='trucks'){const nb=Math.min(3,Math.floor((fr.L-10)/30));for(let i=0;i<nb;i++){const u=(i-(nb-1)/2)*30;if(nb>1&&Math.abs(u)<12)continue;const p=P(u,19);put('truck',p[0],p[1],an,(H(i,43)*CAR_COL.length)|0)}}
  else if(kind=='lamps'){const u0=Math.min(fr.L/2-8,Math.max(18,fr.L*.3));for(const sg of[-1,1]){const p=P(sg*u0,7);put('lamp',p[0],p[1],an,0)}
   if(fr.L>=90){const k=H(5,44)<.5?'bush':'sign';for(const sg of[-1,1]){const p=P(sg*14,9);put(k,p[0],p[1],an,0)}}}}   // in simmetria ai lati dell'ingresso
 // file lungo gli altri muri: un solo tipo di oggetto per muro, a passo regolare
 let n=0;const nMax=clamp(Math.round(E.reduce((s,e)=>s+e.L,0)/45),F.n[0],F.n[1]);
 E.forEach((e,j)=>{if(e===fr||e.L<24||n>=nMax||H(j,50)>F.sideP)return;const k=wPick(F.side,H(j,51)),r=YD_R[k],sp=YD_SP[k],off=r+3,ux=(e.bx-e.ax)/e.L,uy=(e.by-e.ay)/e.L,
   an=Math.atan2(e.ny,e.nx),mx=(e.ax+e.bx)/2,my=(e.ay+e.by)/2,cnt=Math.max(1,Math.floor((e.L-2*r)/sp));
  for(let i=0;i<cnt&&n<nMax;i++){const u=(i-(cnt-1)/2)*sp;if(put(k,mx+ux*u+e.nx*off,my+uy*u+e.ny*off,an+(k=='box'||k=='crate'?(H(i*7+j,52)-.5)*.3:0),(H(i,53+j)*4)|0))n++}});
 // angoli delle parti rettangolari
 let ci=0;for(const q of o.pr||[])if(q.k=='r')for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){ci++;if(n>=nMax||H(ci,60)>.35)continue;const k=wPick(F.corner,H(ci,61)),r=YD_R[k]+3;
  if(put(k,q.x+sx*(q.a+r),q.y+sy*(q.b+r),0,(H(ci,62)*4)|0))n++}}

// ====================================================================================================
// 6) PIAZZALI: aree del tema (la più grande libera, poi altre più piccole), filare sul bordo, dettagli del tema, arredi sparsi.
// Si salta ciò che cade su strade, ponti, acqua, corsie, superfici a blocco, dislivelli, edifici e arredi già piazzati.
// ====================================================================================================
function gSlabFill(f,BK){const D=f.dp;if(!D||!D.th)return;const w=f.w,h=f.h,S=DC.seed,sd=((f.x|0)*13+(f.y|0)*7)|0,H=(i,k)=>hs(i,sd,S+k),A0=f.a||0,ca=Math.cos(A0),sa=Math.sin(A0),
  W=(lx,ly)=>[f.x+lx*ca-ly*sa,f.y+lx*sa+ly*ca],m=clamp(Math.min(w,h)*.06,8,20),T=GSLT[D.th],kit=D.kit,G=D.ln,BL=gdBlockNear(BK,f.x,f.y,Math.hypot(w,h)/2+40),it=D.it;
 const ok=(lx,ly,ex)=>{const p=W(lx,ly),x=p[0],y=p[1];
  if(gOnRoad(x,y,ex/2)||gOnBridge(x,y)||gdHit(x,y,ex/2)||inFlat(BL,x,y,ex/2)||(nearWater(x,y)&&inWater(x,y,ex/2))||slabWet(x,y)||lvlEdge(x,y,ex/2+14))return false;
  return!(G&&gLaneHit(G,lx,ly,ex))};
 const areaOk=(fx,fy,aw,ah)=>{for(let iu=0;iu<=4;iu++)for(let iv=0;iv<=4;iv++)if(!ok(fx+(iu/2-1)*(aw/2-4),fy+(iv/2-1)*(ah/2-4),8))return false;   // 25 punti: bordi, angoli e interno
  const p=W(fx,fy);return rectFreeB(p[0],p[1],A0,aw,ah,16)&&!gdHitRect(p[0],p[1],A0,aw,ah)};
 // aree del tema
 let best=null;
 for(const k of[.78,.62,.48,.36,.27,.2]){const aw=Math.min(w*k,w-2*m,440),ah=Math.min(h*k,h-2*m,440);if(aw<T.m*.6||ah<T.m*.6)continue;
  for(let t=0;t<10&&!best;t++){const fx=t?(H(t,140)-.5)*(w-aw-2*m):0,fy=t?(H(t,141)-.5)*(h-ah-2*m):0;if(areaOk(fx,fy,aw,ah))best={x:fx,y:fy,w:aw,h:ah}}
  if(best)break}
 const AS=best?[best]:[],nx=best?clamp(Math.floor(w*h/140000),0,4):0;   // piazzali grandi: altre aree dello stesso tema, più piccole, mai sovrapposte
 for(let t=0;t<nx*14&&AS.length<nx+1;t++){const k=[.42,.34,.27][t%3],aw=Math.min(w*k,w-2*m,300),ah=Math.min(h*k,h-2*m,300);if(aw<T.m*.6||ah<T.m*.6)continue;
  const fx=(H(t,142)-.5)*(w-aw-2*m),fy=(H(t,143)-.5)*(h-ah-2*m);if(AS.some(q=>Math.abs(q.x-fx)<(q.w+aw)/2+40&&Math.abs(q.y-fy)<(q.h+ah)/2+40))continue;
  if(areaOk(fx,fy,aw,ah))AS.push({x:fx,y:fy,w:aw,h:ah})}
 D.A=AS.map((q,j)=>{const Q={x:r1(q.x),y:r1(q.y),w:r1(q.w),h:r1(q.h)},c=W(Q.x,Q.y),Hj=(i,k)=>H(i+j*97,k+j*11);gdRect(c[0],c[1],A0,Q.w,Q.h);
  if(D.th=='parco')Q.pond=gParkPond(Q,Hj,W,A0);
  else if(D.th=='fontana'){const fr=(Math.min(Q.w,Q.h)/2-3)*.42;gwEll(c[0],c[1],fr,fr,0)}
  return Q});
 const SA=w*h,inA=(px,py,mg)=>AS.some(q=>Math.abs(px-q.x)<q.w/2+mg&&Math.abs(py-q.y)<q.h/2+mg),used=[];
 // filare lungo il bordo (pezzi del kit, a passo regolare)
 const E=kit.edge;
 if(Math.min(w,h)>=170&&H(1,60)<(.35+Math.min(.5,SA/400000))*(E.p==null?1:E.p)){const ins=20;let q=0;
  for(const[ax,ay,bx,by]of[[-w/2+ins,-h/2+ins,w/2-ins,-h/2+ins],[w/2-ins,-h/2+ins,w/2-ins,h/2-ins],[w/2-ins,h/2-ins,-w/2+ins,h/2-ins],[-w/2+ins,h/2-ins,-w/2+ins,-h/2+ins]]){
   const L=Math.hypot(bx-ax,by-ay),k=Math.max(1,Math.round(L/E.sp));
   for(let i=0;i<k;i++){q++;const t=(i+.5)/k,px=ax+(bx-ax)*t,py=ay+(by-ay)*t,p=W(px,py);if(inA(px,py,14)||!ok(px,py,16)||!rectFreeB(p[0],p[1],A0,16,16,8))continue;
    it.push({t:'e',x:r1(px),y:r1(py),k:E.k[q%E.k.length],q});used.push([px,py]);gdDisc(p[0],p[1],8)}}}
 // celle visitate in ordine casuale (deterministico): con il tetto raggiunto i pezzi restano sparsi su tutto il piazzale
 const ia=w/2-14,ib=h/2-14,cells=(P,k)=>{const o=[];let i=0;for(let gy=-ib+P/2;gy<=ib-P/2;gy+=P)for(let gx=-ia+P/2;gx<=ia-P/2;gx+=P)o.push([gx,gy,H(++i,k)]);return o.sort((a,b)=>a[2]-b[2])};
 // dettagli dello stesso tema, radi, mai addosso all'area del tema né agli edifici; quantità proporzionale alla superficie
 const P2=f.dt?58:66,dens=(best?.3:.4)*kit.bd,cap=clamp(Math.round(SA/(best?16000:12000)),best?3:5,40);let n=0,nb=0;
 for(const[gx,gy]of cells(P2,26)){if(nb>=cap)break;n++;if(H(n,20)>dens)continue;const px=gx+(H(n,21)-.5)*16,py=gy+(H(n,22)-.5)*16;
  if(inA(px,py,26)||used.some(q=>Math.abs(q[0]-px)<26&&Math.abs(q[1]-py)<26)||!ok(px,py,30))continue;
  const rot=H(n,24)<.6?0:H(n,24)<.85?Math.PI/2:H(n,25)*TAU,p=W(px,py);if(!rectFreeB(p[0],p[1],A0+rot,30,30,12))continue;
  it.push({t:'b',x:r1(px),y:r1(py),r:+rot.toFixed(3),n});nb++;used.push([px,py]);gdDisc(p[0],p[1],15)}
 // arredi del kit (vasche, fioriere, tombini, griglie, panchine, colonnine…): mai addosso al tema, alle stradine o agli altri oggetti
 const capd=clamp(Math.round(SA/11000),2,40),dd=clamp(.32+SA/700000,.32,.6)*kit.dd;let nd=0;
 for(const[gx,gy]of cells(54,36)){if(nd>=capd)break;n++;if(H(n,30)>dd)continue;const px=gx+(H(n,31)-.5)*14,py=gy+(H(n,32)-.5)*14;
  if(inA(px,py,22)||used.some(q=>Math.abs(q[0]-px)<40&&Math.abs(q[1]-py)<40)||!ok(px,py,40))continue;
  const rot=H(n,34)<.5?0:Math.PI/2,p=W(px,py),dn=wPick(kit.det,H(n,33)),wt=GSLD[dn]&&GSLD[dn].wat,sc0=wt?GSLD_ACQUA:1;let sc=0;   // vasche, bacini e laghetti: più grandi
  for(const k of sc0>1?[sc0,sc0*.67]:[1])if(!(k>1&&(inA(px,py,22*k)||!ok(px,py,40*k)))&&rectFreeB(p[0],p[1],A0+rot,42*k,42*k,12)){sc=k;break}if(!sc)continue;
  if(wt){if(wt[0]=='r')gwRect(p[0],p[1],wt[1]*sc,wt[2]*sc,A0+rot);else gwEll(p[0],p[1],wt[1]*sc,wt[2]*sc,A0+rot)}   // vasche, bacini e laghetti rallentano
  it.push({t:'d',x:r1(px),y:r1(py),r:rot,n,d:dn,sc});nd++;used.push([px,py]);gdDisc(p[0],p[1],21*sc)}}
const GSLD_ACQUA=3;   // scala di vasche, bacini e laghetti degli arredi
// laghetto del tema "parco": lontano dai vialetti (gli stessi due archi che lo sfondo disegna); [x,y] nell'area o 0
function gParkPond(Q,H,W,A0){const w=Q.w,h=Q.h;if(!(H(5,155)<.6&&Math.min(w,h)>=150))return 0;
 const px=(H(6,155)-.5)*w*.4,py=(H(7,155)-.5)*h*.4,a1=(H(1,155)-.5)*h*.3,a2=(H(2,155)-.5)*h*.3,b1=(H(3,155)-.5)*w*.3,b2=(H(4,155)-.5)*w*.3,
  P=[gBez([-w/2,a1],[-w/6,-h*.3],[w/6,h*.3],[w/2,a2],24)];if(Math.min(w,h)>=170)P.push(gBez([b1,-h/2],[w*.25,-h/6],[-w*.25,h/6],[b2,h/2],24));
 if(P.some(L=>segNear(L,px,py)[0]<35))return 0;const p=W(Q.x+px,Q.y+py);gwEll(p[0],p[1],25,16,A0+.4);return[r1(px),r1(py)]}

// ====================================================================================================
// 7) LUCI: ponti, moli, arene, piazze; lucine sui muri degli edifici (punti veri del perimetro); al più 8 lampioni entro 120 px
// ====================================================================================================
function gLights(){const f=M.flat;
 for(const b of M.bridges){const n=Math.max(2,Math.round(b.L/70));for(let i=0;i<=n;i++)for(const sd of[-1,1]){const u=-b.L/2+6+(b.L-12)*i/n;f.push({k:'lamp',x:b.x+b.c*u-b.s*(b.bw/2-5)*sd,y:b.y+b.s*u+b.c*(b.bw/2-5)*sd,c:(i+(sd>0?1:0))%3})}}
 for(const p of M.piers){for(let u=-p.L/2+30;u<p.L/2-10;u+=80)for(const sd of[-1,1])f.push({k:'lamp',x:p.x+p.c*u-p.s*sd*(p.W/2-7),y:p.y+p.s*u+p.c*sd*(p.W/2-7),c:2})}
 for(const q of f.slice())if(q.k=='arena'){const c=Math.cos(q.a),s=Math.sin(q.a);for(const p of seEven(q.A+q.P-8,q.B+q.P-8,q.n,90))f.push({k:'lamp',x:q.x+p[0]*c-p[1]*s,y:q.y+p[0]*s+p[1]*c,c:2})}   // bordo del piazzale dell'arena
 for(const q of f.slice())if(q.k=='circ'&&q.t==2){const n=Math.max(4,Math.round(q.r/30));for(let i=0;i<n;i++){const t=i/n*TAU;f.push({k:'lamp',x:q.x+Math.cos(t)*(q.r-6),y:q.y+Math.sin(t)*(q.r-6),c:i%3})}}
 // 1–3 lucine sul muro di ogni edificio: punti sparsi lungo il perimetro vero, appena fuori dal muro (mai dentro un'altra ala né sulla strada)
 for(const o of M.obs){if(o.t!='b'||o.ty=='wall'||o.ty=='rock'||o.r<28)continue;const E=gEdges(o);if(!E.length)continue;
  const n=1+((hs(o.id|0,21,DC.seed)*3)|0);let tot=0;for(const e of E)tot+=e.L;
  for(let i=0;i<n;i++){let u=(i+hs(o.id|0,22+i,DC.seed))/n*tot,e=E[E.length-1];for(const q of E){if(u<=q.L){e=q;break}u-=q.L}
   const t=clamp(u/e.L,0,1),lx=e.ax+(e.bx-e.ax)*t+e.nx*3,ly=e.ay+(e.by-e.ay)*t+e.ny*3,x=o.x+lx*o.c-ly*o.s,y=o.y+lx*o.s+ly*o.c;
   if(bsd(o,lx,ly)<1||gOnRoad(x,y,2))continue;f.push({k:'lamp',x,y,c:((o.id|0)+i)%3})}}
 // densità massima: al più MAX_L lampioni entro R_L (solo negli agglomerati e agli incroci)
 const MAX_L=8,R_L=120,cell=R_L,grid=new Map(),gk=(x,y)=>(x/cell|0)*65536+(y/cell|0),kept=[],keep=new Set();
 for(const q of f){if(q.k!='lamp')continue;let n=0;const ix=q.x/cell|0,iy=q.y/cell|0;
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const a=grid.get((ix+di)*65536+(iy+dj));if(a)for(const p of a)if(Math.hypot(p.x-q.x,p.y-q.y)<R_L)n++}
  if(n>=MAX_L)continue;kept.push(q);keep.add(q);const k=gk(q.x,q.y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(q)}
 for(let i=f.length-1;i>=0;i--)if(f[i].k==='lamp'&&!keep.has(f[i]))f.splice(i,1);
 DC.LAMPS=kept}

// ====================================================================================================
// INGRESSO: tutto l'arredo della mappa (una volta, dopo le missioni). Lascia M.flat, gli edifici e M.swat pronti da dipingere
// ====================================================================================================
async function gDecor(){GDP=new Map();GDS=new Map();M.swat={g:new Map()};wcovBuild();grsBuild();gleBuild();
 const SL=M.flat.filter(f=>f.k=='slab'||f.k=='pslab');
 for(const f of M.flat)if(f.k=='castle'){const c=Math.cos(f.a||0),s=Math.sin(f.a||0),W=(u,v)=>[f.x+u*c-v*s,f.y+u*s+v*c],P=[];   // castello: il fossato è acqua (rallenta, spruzzi, suono), i ponti no · niente scene nel castello
  const a=f.A,b=f.B,r=28,n=10;for(const[cx,cy,t0]of[[a-r,b-r,0],[-a+r,b-r,Math.PI/2],[-a+r,-b+r,Math.PI],[a-r,-b+r,Math.PI*1.5]])for(let i=0;i<=n;i++){const t=t0+i/n*Math.PI/2;P.push(W(cx+Math.cos(t)*r,cy+Math.sin(t)*r))}P.push(P[0]);
  gwPoly(P,f.mw/2);const D=[[1,0],[-1,0],[0,1],[0,-1]][f.gs];for(const[dx,dy,wd]of[[D[0],D[1],f.gw],[-D[0],-D[1],f.pw]]){if(!wd)continue;const L=dx?a:b,m=W(dx*L,dy*L);gwRect(m[0],m[1],dx?f.mw+20:wd,dx?wd:f.mw+20,f.a||0,'b')}
  for(let j=0;j<(f.po||[]).length;j++){const q=f.po[j];gwPoly(cPond(f,j,q[0],q[1],q[2]).map(p=>W(p[0],p[1])),0,1)}   // laghetti del parco: acqua vera
  if(f.fo){const p=W(f.fo[0],f.fo[1]);gwEll(p[0],p[1],15,15,0)}   // vasca della fontana
  gdDisc(f.x,f.y,f.r)}
 for(const f of SL)gSlabBase(f);                                    // 1 piazzali: pavimento, tema, bordi, stradine (con la loro acqua)
 gFlatWater();                                                      // 2 acqua delle altre superfici
 gRoadDecor();flatsOffRoad();   // le auto in sosta finite su un'altra carreggiata (vicino agli incroci) escono di lato
                                                     // 3 lampioni e auto lungo le strade
 await tick();
 await gScenes();                                                   // 4 scene
 await tick();
 if(!M.hi){const BK=gdBlocks();                                     // (negli interni lo sfondo è un altro: niente cortili né arredi dei piazzali)
  for(const o of M.obs)if(o.t=='b'&&!o.sp&&!o.rb&&!o.nfz&&o.ty=='house')gCourt(o,BK);   // 5 cortili
  await tick();
  for(const f of SL)if(f.k=='slab'&&(f.soft||f.dt))gSlabFill(f,BK)}                     // 6 aree e arredi dei piazzali
 for(const f of SL)if(f.dp)delete f.dp.kit;GRS=new Map();GDS=new Map();GDP=new Map();GLE=null;   // indici di lavoro: non servono più
 await tick();
 gLights()}                                                         // 7 luci
