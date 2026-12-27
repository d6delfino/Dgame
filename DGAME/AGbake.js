'use strict';
/* AIRGRUNT · AGbake.js — lo SFONDO della mappa: un'unica immagine "appiattita" fatta di blocchi da 512 px del mondo.
   1) preparazione (una volta per mappa): colore del terreno per natura del suolo, texture di rumore; l'arredo (acqua dei piazzali, lampioni, auto,
      scene, cortili, temi e arredi dei piazzali) lo decide il generatore (gDecor, AGgen.js): qui si legge il suo piano e si dipinge
   2) livelli di disegno di un blocco: terreno, quote, dettagli sparsi, superfici piatte (M.flat), acqua, isole, moli, ponti, strade, luci, oggetti
   3) creazione e cache dei blocchi compressi (WebP/JPEG), schermata di caricamento.
   I disegni dei singoli oggetti (veicoli, scene, edifici) sono in AGart.js. Rete: nulla, ogni client rigenera lo stesso sfondo dal seed. */
const DC={URB:null,GM:null,NZ:[],FI:new Map(),OI:new Map(),seed:1,LAMPS:[]};
const urbAt=(x,y)=>{const fx=clamp(x/TC-.5,0,GW-1.001),fy=clamp(y/TC-.5,0,GH-1.001),i=fx|0,j=fy|0,u=fx-i,v=fy-j,U=DC.URB;return(U[j*GW+i]*(1-u)+U[j*GW+i+1]*u)*(1-v)+(U[(j+1)*GW+i]*(1-u)+U[(j+1)*GW+i+1]*u)*v};

// ===== preparazione (una volta per mappa) =====
async function decorPrep(){
 DC.seed=(M.seed*2654435761)>>>0;const N=GW*GH,A=new Float32Array(N);
 const add=(x,y,r,v)=>{const i0=Math.max(0,(x-r)/TC|0),i1=Math.min(GW-1,(x+r)/TC|0),j0=Math.max(0,(y-r)/TC|0),j1=Math.min(GH-1,(y+r)/TC|0);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(i*TC+TC/2-x,j*TC+TC/2-y);if(d<r)A[j*GW+i]+=v*(1-d/r)}};
 const rectAdd=(f,v)=>{const R0=Math.hypot(f.w,f.h)/2,c=Math.cos(f.a||0),s=Math.sin(f.a||0);
  for(let j=Math.max(0,(f.y-R0)/TC|0);j<=Math.min(GH-1,(f.y+R0)/TC|0);j++)for(let i=Math.max(0,(f.x-R0)/TC|0);i<=Math.min(GW-1,(f.x+R0)/TC|0);i++){const dx=i*TC+TC/2-f.x,dy=j*TC+TC/2-f.y,lx=dx*c+dy*s,ly=-dx*s+dy*c;if(Math.abs(lx)<f.w/2+20&&Math.abs(ly)<f.h/2+20)A[j*GW+i]+=v}};
 for(const o of M.obs){if(o.t=='t'||o.ty=='rock')continue;add(o.x,o.y,o.r*2.2+80,o.ty=='wall'?.05:o.ty=='house'?1.1:.8)}
 for(const rd of M.roads){const k=rd.sw?.8:rd.ty?0:.3;if(k)for(let i=0;i<rd.pts.length;i+=2)add(rd.pts[i][0],rd.pts[i][1],rd.w/2+90,k)}
 for(const f of M.flat){if(f.k=='slab'&&f.t!=5)rectAdd(f,1.8);else if(f.k=='lot'||f.k=='park')rectAdd(f,1.5);else if(f.k=='circ'&&f.t==2)add(f.x,f.y,f.r+60,2.4)}
 for(let p=0;p<2;p++){const T2=A.slice();for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){let s=0,n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=i+dx,y=j+dy;if(x<0||y<0||x>=GW||y>=GH)continue;s+=T2[y*GW+x];n++}A[j*GW+i]=s/n}}
 DC.URB=new Float32Array(N);for(let i=0;i<N;i++)DC.URB[i]=clamp(A[i]*.9,0,1);
 await tick();
 // mappa colore del terreno: 1 pixel per cella, ingrandita con interpolazione → transizioni morbide.
 // Il colore nasce dalla NATURA del terreno (M.bio: prato, bosco, roccia, sabbia, cemento, campi) con toni marcati (GROUND_COL in AGconf.js); poi quota e urbanità.
 const BCOL=GROUND_COL.map(hex),CON=hex(GROUND_COL[4]),W1=GW+1;
 const gm=document.createElement('canvas');gm.width=GW;gm.height=GH;const gx=gm.getContext('2d'),im=gx.createImageData(GW,GH);
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){let c=[0,0,0],n=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const q=BCOL[M.bio[clamp(j+dy,0,GH-1)*GW+clamp(i+dx,0,GW-1)]],k=dx||dy?1:3;c[0]+=q[0]*k;c[1]+=q[1]*k;c[2]+=q[2]*k;n+=k}
  c=[c[0]/n,c[1]/n,c[2]/n];
  const b=M.bio[j*GW+i],e=(M.E[j*W1+i]+M.E[j*W1+i+1]+M.E[(j+1)*W1+i]+M.E[(j+1)*W1+i+1])/4,u=smooth(.12,.7,DC.URB[j*GW+i]);
  if(M.sub&&typeof natTint==='function')c=natTint(c,M.sub[j*GW+i]);   // biomi (AGnature.js): pinete scure, bosco bruciato, palude, betulle, ghiaioni, dune, prati fioriti
  c=mixc(c,[168,170,128],clamp(e*.13,0,.26));c=mixc(c,CON,u*.9);
  let bv=1;   // macchie più scure a tre scale (640, 160, 80 px): prati, boschi e campi non sono mai piatti; roccia e sabbia hanno venature
  if(b==0||b==1||b==5){const h1=hs(i>>4,j>>4,DC.seed+301),h2=hs(i>>2,j>>2,DC.seed+302),h3=hs(i>>1,j>>1,DC.seed+303);bv=1+(h1<.45?-(1-h1/.45)*.22:0)+(h2<.35?-(1-h2/.35)*.14:0)+(h3<.30?-(1-h3/.30)*.08:0)}
  else if(b==2||b==3)bv=1+(hs(i>>2,j>>2,DC.seed+304)-.5)*.16+(hs(i>>1,j>>1,DC.seed+305)-.5)*.08;
  const k=1+(hs(i,j,7)-.5)*.05,o=(j*GW+i)*4;im.data[o]=c[0]*k*bv;im.data[o+1]=c[1]*k*bv;im.data[o+2]=c[2]*k*bv;im.data[o+3]=255}
 gx.putImageData(im,0,0);DC.GM=gm;
 await tick();
 // texture di rumore ripetibili (valore interpolato con bordi che si chiudono): fine, media, grossa
 DC.NZ=[];for(const[n,oct]of[[64,[1,.5,.25]],[32,[1,.6,.3]],[8,[1,.7,.4]]]){const S2=256,cv=document.createElement('canvas');cv.width=cv.height=S2;const x=cv.getContext('2d'),d=x.createImageData(S2,S2);
  const lat=[];for(let o=0;o<3;o++){const g0=Math.max(2,Math.round(n/(1<<o))),a=new Float32Array(g0*g0);for(let i=0;i<a.length;i++)a[i]=hs(i,o,DC.seed+n);lat.push([g0,a])}
  for(let py=0;py<S2;py++)for(let px=0;px<S2;px++){let v=0,tw=0;for(let o=0;o<3;o++){const[g0,a]=lat[o],fx=px/S2*g0,fy=py/S2*g0,i=fx|0,j=fy|0,u=fx-i,w=fy-j,uu=u*u*(3-2*u),ww=w*w*(3-2*w),i1=(i+1)%g0,j1=(j+1)%g0;
    v+=oct[o]*((a[j*g0+i]*(1-uu)+a[j*g0+i1]*uu)*(1-ww)+(a[j1*g0+i]*(1-uu)+a[j1*g0+i1]*uu)*ww);tw+=oct[o]}
   const k=(v/tw)*255,q=(py*S2+px)*4;d.data[q]=d.data[q+1]=d.data[q+2]=k;d.data[q+3]=255}
  x.putImageData(d,0,0);DC.NZ.push(cv)}
 await tick();
 // pattern verdi scuri per le macchie d'erba (multiply in pGround): due scale, n=5 (~128px) e n=12 (~21px)
 DC.GREEN=[];
 for(const[n,oct,sc,al] of [[5,[1,.6,.3],.4,.5],[12,[1,.5,.25],1.0,.3]]){
  const S2=256,cv=document.createElement('canvas');cv.width=cv.height=S2;const x=cv.getContext('2d');const d=x.createImageData(S2,S2);
  const lat=[];for(let o=0;o<3;o++){const g0=Math.max(2,Math.round(n/(1<<o))),a=new Float32Array(g0*g0);for(let i=0;i<a.length;i++)a[i]=hs(i,o,DC.seed+n*13+777);lat.push([g0,a])}
  for(let py=0;py<S2;py++)for(let px=0;px<S2;px++){let v=0,tw=0;for(let o=0;o<3;o++){const[g0,a]=lat[o],fx=px/S2*g0,fy=py/S2*g0,i=fx|0,j=fy|0,u=fx-i,w=fy-j,uu=u*u*(3-2*u),ww=w*w*(3-2*w),i1=(i+1)%g0,j1=(j+1)%g0;
    v+=oct[o]*((a[j*g0+i]*(1-uu)+a[j*g0+i1]*uu)*(1-ww)+(a[j1*g0+i]*(1-uu)+a[j1*g0+i1]*uu)*ww);tw+=oct[o]}
   const k=v/tw,q=(py*S2+px)*4;
   // k=0 → verde scuro [128,178,102]; k alto → bianco [255,255,255] (multiply = invariato)
   const dark=Math.max(0,1-k*1.6);
   d.data[q]  =Math.round(255*(1-dark*.50));   // R scende fino a 128
   d.data[q+1]=Math.round(255*(1-dark*.30));   // G scende fino a 178 (canale dominante)
   d.data[q+2]=Math.round(255*(1-dark*.60));   // B scende fino a 102 (tono caldo)
   d.data[q+3]=255
  }
  x.putImageData(d,0,0);DC.GREEN.push([cv,sc,al]);
 }
 if(!M.flatGen){M.flatGen=1;await gDecor()}   // arredo della mappa: lo decide il generatore (AGgen.js), qui si dipinge soltanto
 await tick();
 // indici spaziali (celle da CH): superfici piatte e oggetti reali
 DC.FI=new Map();DC.OI=new Map();DC.SLAMPS=[];DC.SLK=new Set();DC.slf=0;   // SLAMPS: luci dei lampioni disegnati sui piazzali e nei cortili (le raccoglie stLamp)
 const put=(mp,x0,y0,x1,y1,it)=>{for(let cx=Math.max(0,Math.floor(x0/CH));cx<=Math.min(Math.floor(x1/CH),Math.ceil(WW/CH)-1);cx++)for(let cy=Math.max(0,Math.floor(y0/CH));cy<=Math.min(Math.floor(y1/CH),Math.ceil(WH/CH)-1);cy++){const k=cx*64+cy;let a=mp.get(k);if(!a)mp.set(k,a=[]);a.push(it)}};
 const ZZ={saBase:2,saGenBase:2,slab:0,pslab:0,field:0,park:1,vpark:1,arena:8,castle:8,circ:1,market:1,lot:2,yard:2,pit:7,drill:1,motorpool:2,range:2,basins:7,transformer:2,stockpile:2,launchpad:2,drydock:7,canal:3,hvline:4,lane:3,fence:4,rail:4,pipe:4,car:5,truck:5,boat:5,lamp:6,pool:7,court:7,wreckage:7,animalPen:7,construction:7,refuelScene:7,repairScene:7,campsite:7,solarArray:7,ventBunker:7,pad:7,tractor:7,smallShip:7,hoverbike:7,veh:7,scn:7};   // 7 = non passa da pFlat (disegnati da pProps/pPads/pCars, DOPO l'acqua): pool e court sopra l'acqua
 for(const f of M.flat){f.z=ZZ[f.k]!=null?ZZ[f.k]:typeof NAT_Z!=='undefined'&&NAT_Z[f.k]!=null?NAT_Z[f.k]:0;let r;if(f.pts){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of f.pts){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}put(DC.FI,a-30,b-30,c+30,d+30,f);continue}
  r=f.r?f.r+30:(Math.hypot(f.w||f.len||40,f.h||f.wid||40)/2+40);put(DC.FI,f.x-r,f.y-r,f.x+r,f.y+r,f)}
 for(const o of M.obs)put(DC.OI,o.x-o.r-30,o.y-o.r-30,o.x+o.r+30,o.y+o.r+30,o)}
// elementi generati: auto parcheggiate lungo i viali, lampioni
// lampioni, auto, scene: gRoadDecor, gScenes, gLights in AGgen.js

// ===== livelli di disegno di un blocco (g ha già la trasformazione mondo→blocco) =====
function ovl(g,pi,sc,al,mode,x0,y0){g.save();g.globalAlpha=al;g.globalCompositeOperation=mode;g.scale(sc,sc);g.fillStyle=DC.pat[pi];g.fillRect(x0/sc,y0/sc,CH/sc+2,CH/sc+2);g.restore()}
function pGround(g,x0,y0,tint){const i0=Math.max(0,Math.floor(x0/TC)-1),j0=Math.max(0,Math.floor(y0/TC)-1),i1=Math.min(GW-1,Math.ceil((x0+CH)/TC)+1),j1=Math.min(GH-1,Math.ceil((y0+CH)/TC)+1);
 g.imageSmoothingEnabled=true;g.drawImage(DC.GM,i0,j0,i1-i0+1,j1-j0+1,i0*TC,j0*TC,(i1-i0+1)*TC,(j1-j0+1)*TC);
 ovl(g,2,6,.2,'overlay',x0,y0);ovl(g,1,1.5,.1,'overlay',x0,y0);ovl(g,0,.7,.12,'overlay',x0,y0);
 // macchie verdi scure: due scale (128px e 21px) moltiplicate sul colore base
 if(DC.patGreen)for(let i=0;i<DC.GREEN.length;i++){
  const sc=DC.GREEN[i][1],al=DC.GREEN[i][2];
  g.save();g.globalCompositeOperation='multiply';g.globalAlpha=al;g.scale(sc,sc);
  g.fillStyle=DC.patGreen[i];g.fillRect(x0/sc,y0/sc,CH/sc+2,CH/sc+2);g.restore();
 }
 if(WX.rain){g.fillStyle='rgba(15,30,40,.08)';g.fillRect(x0,y0,CH+2,CH+2)}   // velo bagnato: erba, terra e sfondi si scuriscono leggermente
 else if(WX.snow){g.fillStyle='rgba(235,242,250,.16)';g.fillRect(x0,y0,CH+2,CH+2)}   // neve: velo bianco freddo sul terreno
 else if(WX.sand){g.fillStyle='rgba(200,164,96,.14)';g.fillRect(x0,y0,CH+2,CH+2)}    // tempesta di sabbia: velo giallo-sabbia caldo
 if(tint){g.fillStyle=tint;g.fillRect(x0,y0,CH+2,CH+2)}}
function pLevels(g,x0,y0){const x1=x0+CH,y1=y0+CH,NB=5;
 for(let t=1;t<=2;t++){const p=levelPath(t-.5,x0-TC,y0-TC,x1+TC,y1+TC),FM=3;
  // tratti della linea di quota raggruppati per spessore (NB gruppi da 1 a 3 volte): ogni gruppo è un solo percorso
  // le terrazze artificiali dei quartieri (M.plats) non hanno scarpata: al loro posto c'è un muro dritto (pCityLevels)
  const BP=Array.from({length:NB},()=>new Path2D()),bf=k=>1+(FM-1)*k/(NB-1),HP=new Path2D();
  for(const sg of levelSegs(t-.5,x0-170,y0-170,x1+170,y1+170)){const mx=(sg[0]+sg[2])/2,my=(sg[1]+sg[3])/2;if(platNear(mx,my,44))continue;const f=lvlF(mx,my),k=clamp(Math.round((f-1)/(FM-1)*(NB-1)),0,NB-1);BP[k].moveTo(sg[0],sg[1]);BP[k].lineTo(sg[2],sg[3]);HP.moveTo(sg[0],sg[1]);HP.lineTo(sg[2],sg[3])}
  // Scarpata a spessore costante in tutte le direzioni (stroke invece di translate)
  // con SFUMATURA CONTINUA: molti strati concentrici con colori interpolati tra i valori originali
  const stops=t==2
    ? [{w:104,c:[0,0,0,.28]},{w:80,c:[0x2a,0x24,0x1c,1]},{w:56,c:[0x3f,0x36,0x2a,1]},{w:32,c:[0x5a,0x4e,0x3a,1]},{w:16,c:[0x6e,0x5e,0x46,1]}]
    : [{w:104,c:[0,0,0,.28]},{w:80,c:[0x35,0x2e,0x24,1]},{w:56,c:[0x4a,0x40,0x32,1]},{w:32,c:[0x66,0x56,0x42,1]},{w:16,c:[0x7a,0x6a,0x50,1]}];
  const NS=24;
  g.lineJoin='round';g.lineCap='round';
  for(let i=0;i<NS;i++){
   const u=i/(NS-1);
   const lw=104+(16-104)*u;                       // da 104 (esterno) a 16 (interno)
   let a=0; while(a<stops.length-2 && lw < stops[a+1].w) a++;
   const s0=stops[a], s1=stops[a+1]||s0;
   const tt=clamp((s0.w-lw)/((s0.w-s1.w)||1),0,1);
   const cr=Math.round(s0.c[0]+(s1.c[0]-s0.c[0])*tt);
   const cg=Math.round(s0.c[1]+(s1.c[1]-s0.c[1])*tt);
   const cb=Math.round(s0.c[2]+(s1.c[2]-s0.c[2])*tt);
   const ca=s0.c[3]+(s1.c[3]-s0.c[3])*tt;
   g.strokeStyle=`rgba(${cr},${cg},${cb},${ca.toFixed(3)})`;
   for(let k=0;k<NB;k++){g.lineWidth=lw*bf(k);g.stroke(BP[k])}   // scarpata di spessore variabile (da 1 a 3 volte) lungo la linea
  }
  // leggero highlight sul bordo alto
  g.strokeStyle='rgba(255,250,220,.35)';g.lineWidth=5;g.stroke(HP);
  g.save();g.clip(p);pGround(g,x0,y0,t==2?'rgba(255,250,200,.09)':'rgba(255,250,215,.045)');g.restore()}}
function pHills(g,x0,y0){for(const h of M.hills)if(h.x+h.r>x0&&h.x-h.r<x0+CH&&h.y+h.r>y0&&h.y-h.r<y0+CH){
  // SFUMATURA CONTINUA: molti blob concentrici con colori interpolati tra i valori originali
  const stops=[[1,[110,96,60,.35]],[.82,[150,135,90,.35]],[.6,[176,160,110,.4]],[.38,[196,180,128,.45]],[.18,[214,198,148,.5]]];
  const NS=22;
  for(let i=0;i<NS;i++){
   const u=i/(NS-1);
   const k=1+(0.18-1)*u;                           // da 1 (esterno) a 0.18 (interno)
   let a=0; while(a<stops.length-2 && k < stops[a+1][0]) a++;
   const s0=stops[a], s1=stops[a+1]||s0;
   const tt=clamp((s0[0]-k)/((s0[0]-s1[0])||1),0,1);
   const cr=Math.round(s0[1][0]+(s1[1][0]-s0[1][0])*tt);
   const cg=Math.round(s0[1][1]+(s1[1][1]-s0[1][1])*tt);
   const cb=Math.round(s0[1][2]+(s1[1][2]-s0[1][2])*tt);
   const ca=s0[1][3]+(s1[1][3]-s0[1][3])*tt;
   bpath(g,h,k);g.fillStyle=`rgba(${cr},${cg},${cb},${ca.toFixed(3)})`;g.fill();
  }
  g.strokeStyle='rgba(60,50,30,.25)';g.lineWidth=2;bpath(g,h,1);g.stroke()}}
// dettagli sparsi: nessuna zona resta di colore piatto (erba, sassolini, fiori, cespugli | crepe, macchie d'olio, pozzanghere, tombini)
// ====================================================================================================
// RILIEVO E DETTAGLI DEL TERRENO (all'aperto, ogni ambiente) · solo sfondo: si calcola durante il caricamento, in partita non costa nulla
/* PERCHÉ NON SI RIPETE: il rumore è calcolato punto per punto in coordinate del mondo (niente piastrelle ripetute) e grandi zone (tzZone, centinaia di px) scelgono il CARATTERE del suolo:
   dune, lastroni crepati, rocce stratificate, distese lisce… Così due zone lontane dello stesso ambiente non si somigliano.
   terRelief: rilievo con luce da nord-ovest e variazioni di tinta (un punto ogni 2 px), steso sopra il colore di base prima dei dettagli.
   terStamps: oggetti e segni piccoli (sassi con ombra, crepe, ciuffi, craterini, stelle marine, brina…), a gruppi, più fitti dove la zona lo vuole.
   PER CAMBIARE UN AMBIENTE: TER_W (pesi del rilievo e tinte) e TER_S (dettagli). Tutto dipende dal seme della mappa. */
// ====================================================================================================
const TER_AMP=1;   // forza generale del rilievo (0 = spento · 1 = normale)
// rumore a valori interpolati, 0..1 (stesso hash di hs, scritto per esteso: qui si chiama milioni di volte)
function tzN(x,y,s){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const S=Math.imul(s+1,1274126177),a0=Math.imul(i,374761393),a1=a0+374761393|0,b0=Math.imul(j,668265263)+S|0,b1=b0+668265263|0;
 const q=h=>{h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 const p=q(a0+b0|0),r=q(a1+b0|0),t=q(a0+b1|0),w=q(a1+b1|0);return(p+(r-p)*u)*(1-v)+(t+(w-t)*u)*v}
// celle irregolari: distanza dal confine fra due celle (0 = sul confine) e numero della cella
const TZC=[0,0];
function tzCell(x,y,s){const i=Math.floor(x),j=Math.floor(y);let d1=9,d2=9,id=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const I=i+a,J=j+b,h=hs(I,J,s),X=I+.12+h*.76-x,Y=J+.12+hs(I,J,s+1)*.76-y,d=X*X+Y*Y;if(d<d1){d2=d1;d1=d;id=h}else if(d<d2)d2=d}TZC[0]=Math.sqrt(d2)-Math.sqrt(d1);TZC[1]=id;return TZC}
const tzZone=(x,y,k)=>smooth(.3,.7,tzN(x/780+k*3.7,y/780-k*2.3,DC.seed+9100+k)*.7+tzN(x/310,y/310,DC.seed+9120+k)*.3);   // zona larga k: 0..1
// pesi del rilievo in un punto: [mosso, fine, creste, dune, lastroni, lato dei lastroni, tinta1 r,g,b, tinta2 r,g,b] · A, B, C = zone larghe 0..1 · b = natura del suolo (M.bio) · u = quanto è urbano
const TER_W={
 '':(A,B,C,b,u,sb)=>{   // CITTÀ: prato, bosco, roccia, sabbia, cemento, campi
  if(u>.42||b==4)return[.35,.8,0,0,.3+C*.7,62,-9,-6,4,9,6,-6];
  if(b==1)return[1.1,1.3,.1,0,0,60,-12,10,-14,22,8,-14];
  if(b==2)return[.7,1,.95,0,.15+B*.6,74,3,2.6,2.2,1.4,1.2,1];   // roccia: solo grigi appena più chiari o più scuri, nessuna tinta
  if(b==3||sb==7)return[.6,.35,0,1.25,0,60,8,5,-1,-5,-4,-3];
  if(b==5)return[.4,.7,0,.25,.15*B,48,7,6,-3,-4,6,-3];
  return[.9,1,.25*B,0,A>.72?.45:0,40,9,7,-3,-6,7,-3]},   // le tinte agiscono anche al contrario (dove il rumore è negativo): un blu molto negativo farebbe chiazze azzurre
 moon:(A,B,C)=>[1.25,.9,.5*B,.12*A,.75*smooth(.62,.85,C),150,-13,-12,-8,12,12,14],
 mars:(A,B,C)=>[.8,.7,1.25*smooth(.5,.75,B),1.5*smooth(.45,.7,A)*(1-.6*smooth(.5,.75,B)),1.1*smooth(.55,.75,C)*(1-smooth(.45,.7,A)),66,26,2,-20,-24,-8,8],
 nep:(A,B,C)=>[.8,.55,.6*A,.25*B,1.25*smooth(.3,.6,C),118,-24,8,26,22,18,4],
 sea:(A,B,C)=>[.8,.5,.9*smooth(.62,.82,B),1.35*(1-smooth(.5,.8,B)),.35*smooth(.6,.8,C),90,16,8,-12,-14,6,8]};
const TER_Z={'':58,moon:150,mars:66,nep:118,sea:90};   // lato medio dei lastroni crepati (px)
const TER_K={moon:1.5,nep:1.9,sea:1.35};   // forza del rilievo negli ambienti più bui
let TER_CV=null;
async function terRelief(g,x0,y0){const e=M.th?thExt():'',W=TER_W[e];if(!W||!(TER_AMP>0))return;
 const N=260,st=2,ox=x0-4,oy=y0-4,cv=TER_CV||(TER_CV=document.createElement('canvas'));if(cv.width!==N)cv.width=cv.height=N;const cx=cv.getContext('2d'),im=cx.createImageData(N,N),D=im.data,sd=DC.seed+9000,
  Q=26,qn=Math.ceil(N*st/Q)+2,K=12,G=new Float32Array(qn*qn*K),wa=hs(3,7,sd)*Math.PI,ca=Math.cos(wa),sa=Math.sin(wa),wl=e==='mars'?34:26,AM=TER_AMP*(TER_K[e]||1);   // wa: direzione dominante di vento o corrente, una per mappa
 for(let j=0;j<qn;j++)for(let i=0;i<qn;i++){const x=ox+i*Q,y=oy+j*Q,X=x+(tzN(x/90,y/90,sd+40)-.5)*110,Y=y+(tzN(x/90,y/90,sd+41)-.5)*110,c=clamp(Y/TC|0,0,GH-1)*GW+clamp(X/TC|0,0,GW-1);   // confini fra le nature del suolo: mossi, mai a quadretti
  G.set(W(tzZone(x,y,0),tzZone(x,y,1),tzZone(x,y,2),M.bio[c],urbAt(X,Y),M.sub?M.sub[c]:0),(j*qn+i)*K)}
 const H=new Float32Array((N+1)*(N+1)),V=new Float32Array(K),tint=new Float32Array(N*N*3),n1=N+1;
 for(let j=0;j<=N;j++){if(j%20===19)await tick();for(let i=0;i<=N;i++){const x=ox+i*st,y=oy+j*st,fi=i*st/Q,fj=j*st/Q,a=fi|0,b=fj|0,u=fi-a,v=fj-b,o=(b*qn+a)*K,o2=o+qn*K;
  for(let k=0;k<K;k++)V[k]=(G[o+k]*(1-u)+G[o+K+k]*u)*(1-v)+(G[o2+k]*(1-u)+G[o2+K+k]*u)*v;
  const w1=tzN(x/140,y/140,sd+1)-.5,w2=tzN(x/140,y/140,sd+2)-.5,wx=x+w1*70,wy=y+w2*70;let h=0;
  const m1=tzN(wx/96,wy/96,sd+3),m2=tzN(wx/41,wy/41,sd+4);h+=V[0]*(m1*15+m2*7);
  const f1=tzN(x/15,y/15,sd+5),f2=tzN(x/6.2,y/6.2,sd+6);h+=V[1]*(f1*2.6+f2*1.3);
  if(V[2]>.02){const r1=1-Math.abs(tzN(wx/88,wy/88,sd+7)*2-1),r2=1-Math.abs(tzN(wx/34,wy/34,sd+8)*2-1),t=(r1*r1*20+r2*r2*3);const e3=t/3.6,k3=Math.floor(e3);h+=V[2]*(t*.6+(k3+smooth(.55,1,e3-k3))*1.7)}   // creste a gradoni (strati)
  if(V[3]>.02){const p=(x*ca+y*sa)/wl+tzN(x/260,y/260,sd+9)*5.2+tzN(x/118,y/118,sd+10)*1.5,q=p-Math.floor(p),s=q<.72?q/.72:(1-q)/.28;h+=V[3]*s*s*(3-2*s)*(1.4+m1*5.4)}   // dune: lato lungo sopravvento, lato ripido sottovento
  let cg=0;if(V[4]>.03){const z=TER_Z[e],c=tzCell(wx/z+f1*.06,wy/z+f1*.06,sd+20),k=c[0];cg=V[4]*(1-smooth(0,.075,k));h+=V[4]*(c[1]*3.2+smooth(0,.3,k)*4.2-cg*4.5)}   // lastroni con le fughe scavate
  H[j*n1+i]=h;
  if(i<N&&j<N){const t1=tzN(wx/230,wy/230,sd+11)+tzN(x/52,y/52,sd+12)*.5-.75,t2=tzN(wx/170+9,wy/170-5,sd+13)+tzN(x/37,y/37,sd+14)*.45-.72,s=(m2-.5)*13+(f1-.5)*9-cg*26,q=(j*N+i)*3;
   tint[q]=V[6]*t1*2.2+V[9]*t2*2.2+s;tint[q+1]=V[7]*t1*2.2+V[10]*t2*2.2+s;tint[q+2]=V[8]*t1*2.2+V[11]*t2*2.2+s}}}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*n1+i,L=clamp(((H[o+n1+1]-H[o])*.75+(H[o+1]-H[o])*.4+(H[o+n1]-H[o])*.4)*15*AM,-84,84),q=(j*N+i)*3,p=(j*N+i)*4;   // il fianco che guarda a nord-ovest è in luce
  D[p]=128+L+tint[q]*TER_AMP;D[p+1]=128+L+tint[q+1]*TER_AMP;D[p+2]=128+L+tint[q+2]*TER_AMP;D[p+3]=255}
 cx.putImageData(im,0,0);g.save();g.imageSmoothingEnabled=true;if('imageSmoothingQuality'in g)g.imageSmoothingQuality='high';g.globalCompositeOperation='overlay';g.beginPath();g.rect(x0,y0,CH+2,CH+2);g.clip();g.drawImage(cv,ox,oy,N*st,N*st);g.restore()}

// rive di mare, fiumi e laghi: grana di sabbia e ghiaia e cordoni lasciati dall'acqua, solo dentro la fascia di riva (segs = tratti di riva di pWater)
let TER_BT=null,TER_BM=null;
async function terBank(g,x0,y0,segs){if(!segs.length||!(TER_AMP>0))return;const N=260,t=TER_BT||(TER_BT=mkCanvas(N)),m=TER_BM||(TER_BM=mkCanvas(CH)),c=t.getContext('2d'),im=c.createImageData(N,N),D=im.data,sd=DC.seed+9300,n1=N+1,H=new Float32Array(n1*n1);
 for(let j=0;j<=N;j++){if(j%20===19)await tick();for(let i=0;i<=N;i++){const x=x0-4+i*2,y=y0-4+j*2,p=tzN(x/120,y/120,sd)*7+tzN(x/30,y/30,sd+1)*1.1,q=p-Math.floor(p),s=q<.7?q/.7:(1-q)/.3,k=tzN(x/5.2,y/5.2,sd+2);H[j*n1+i]=s*s*(3-2*s)*tzN(x/90,y/90,sd+6)*1.5+tzN(x/11,y/11,sd+3)*2.2+(k>.68?(k-.68)*13:0)+tzN(x/40,y/40,sd+4)*5}}   // cordoni, grana, ciottoli
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*n1+i,L=clamp((H[o+n1+1]-H[o])*20*TER_AMP,-64,64)+(tzN((x0+i*2)/46,(y0+j*2)/46,sd+5)-.5)*34,p=(j*N+i)*4;D[p]=128+L+5;D[p+1]=128+L;D[p+2]=128+L-7;D[p+3]=255}
 c.putImageData(im,0,0);const b=m.getContext('2d');b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='source-over';b.clearRect(0,0,CH,CH);b.translate(-x0,-y0);b.lineCap='round';b.lineJoin='round';b.strokeStyle='#000';for(const s of segs){b.lineWidth=s[5];b.beginPath();b.moveTo(s[0],s[1]);b.lineTo(s[2],s[3]);b.stroke()}
 b.globalCompositeOperation='source-in';b.drawImage(t,x0-4,y0-4,N*2,N*2);g.save();g.globalCompositeOperation='overlay';g.drawImage(m,x0,y0,CH,CH);g.restore()}

// ----- dettagli: piccoli attrezzi (H(k) = numeri fissi 0..1 del singolo oggetto) -----
const TP={
 // sasso sfaccettato: ombra a sud-est, faccia in luce, faccia in ombra
 rock(g,x,y,r,c,H){const n=6+(H(1)*3|0),P=[];for(let i=0;i<n;i++){const a=i/n*TAU+H(2)*6,d=r*(.72+H(i+3)*.42);P.push([Math.cos(a)*d,Math.sin(a)*d*.86])}const pa=(dx,dy,k)=>{g.beginPath();for(const p of P)g.lineTo(x+dx+p[0]*k,y+dy+p[1]*k);g.closePath()};
  pa(r*.28,r*.36,1.06);g.fillStyle='rgba(0,0,0,.34)';g.fill();pa(0,0,1);g.fillStyle=xmix(c,'#000000',.24);g.fill();pa(-r*.09,-r*.12,.82);g.fillStyle=c;g.fill();pa(-r*.2,-r*.25,.46);g.fillStyle=xmix(c,'#ffffff',.1);g.fill()},
 pebbles(g,x,y,R,n,c,H){for(let i=0;i<n;i++){const a=H(i+30)*TAU,d=Math.sqrt(H(i+60))*R,r=.8+H(i+90)*2.1,X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d*.8;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(X+.8,Y+1,r,r*.8,0,0,TAU);g.fill();g.fillStyle=xmix(c,H(i+120)<.5?'#ffffff':'#000000',H(i+150)*.24);g.beginPath();g.ellipse(X,Y,r,r*.8,H(i)*3,0,TAU);g.fill()}},
 // crepa ramificata che si assottiglia, con il filo di luce sul bordo
 crack(g,x,y,L,H,dk,lt){const run=(X,Y,a,l,w,k)=>{const P=[[X,Y]],n=Math.max(3,l/9|0);for(let i=0;i<n;i++){a+=(H(k+i)-.5)*.95;X+=Math.cos(a)*l/n;Y+=Math.sin(a)*l/n;P.push([X,Y]);if(w>1.1&&H(k+i+20)<.26)run(X,Y,a+(H(k+i+40)<.5?.8:-.8),l*.42,w*.6,k+i*7+60)}
   for(const[c,o,q]of[[lt,1,.8],[dk,0,1]]){g.strokeStyle=c;for(let i=0;i<n;i++){g.lineWidth=Math.max(.5,w*q*(1-i/n*.8));g.beginPath();g.moveTo(P[i][0]+o,P[i][1]+o);g.lineTo(P[i+1][0]+o,P[i+1][1]+o);g.stroke()}}};run(x,y,H(1)*TAU,L,2.4,100)},
 // chiazza dal bordo irregolare e sfumato
 patch(g,x,y,r,c,a,H){for(let i=0;i<5;i++){const t=H(i+10)*TAU,d=i?r*.5*H(i+20):0,q=r*(i?.35+H(i+30)*.4:.75),X=x+Math.cos(t)*d,Y=y+Math.sin(t)*d,G=g.createRadialGradient(X,Y,0,X,Y,q);G.addColorStop(0,'rgba('+c+','+a+')');G.addColorStop(.6,'rgba('+c+','+a*.55+')');G.addColorStop(1,'rgba('+c+',0)');g.fillStyle=G;g.beginPath();g.ellipse(X,Y,q,q*(.6+H(i+40)*.4),H(i+50)*3,0,TAU);g.fill()}},
 tuft(g,x,y,r,C,n,H){g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(x+r*.25,y+r*.25,r*.8,r*.5,0,0,TAU);g.fill();for(let i=0;i<n;i++){const a=i/n*TAU+H(i)*.7,l=r*(.6+H(i+20)*.5);g.strokeStyle=C[(H(i+40)*C.length)|0];g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.6,y+Math.sin(a)*l*.6-r*.22,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}},
 // craterino: conca in ombra a nord-ovest, bordo in luce a sud-est e fuori a nord-ovest
 crater(g,x,y,r,lc){g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.fillStyle='rgba('+lc+',.2)';g.beginPath();g.ellipse(x+r*.24,y+r*.26,r*.7,r*.66,0,0,TAU);g.fill();g.lineWidth=Math.max(.8,r*.17);g.strokeStyle='rgba('+lc+',.36)';g.beginPath();g.arc(x,y,r*1.04,Math.PI*.85,Math.PI*1.65);g.stroke();g.strokeStyle='rgba(0,0,0,.24)';g.beginPath();g.arc(x+r*.1,y+r*.12,r*1.06,-Math.PI*.15,Math.PI*.65);g.stroke()},
 twig(g,x,y,L,c,H){const a=H(1)*TAU,X=x+Math.cos(a)*L,Y=y+Math.sin(a)*L;for(const[o,q,w]of[[1.4,'rgba(0,0,0,.3)',2.6],[0,c,2]]){g.strokeStyle=q;g.lineWidth=w;g.beginPath();g.moveTo(x+o,y+o);g.lineTo(X+o,Y+o);g.stroke();g.lineWidth=w*.6;for(let i=0;i<3;i++){const t=.3+i*.22,b=a+(i%2?.7:-.7);g.beginPath();g.moveTo(x+(X-x)*t+o,y+(Y-y)*t+o);g.lineTo(x+(X-x)*t+Math.cos(b)*L*.28+o,y+(Y-y)*t+Math.sin(b)*L*.28+o);g.stroke()}}}};
// griglia sfalsata: chiama f(x, y, H, h) per ogni cella di lato S vicina al blocco (R = quanto può sporgere l'oggetto) · p = quota di celle occupate
function tzGrid(x0,y0,S,R,k,p,f){const sd=DC.seed+9500+k*17;for(let j=Math.floor((y0-R)/S);j<=(y0+CH+R)/S;j++)for(let i=Math.floor((x0-R)/S);i<=(x0+CH+R)/S;i++){const h=hs(i,j,sd);if(h>=p)continue;const x=(i+hs(i,j,sd+1))*S,y=(j+hs(i,j,sd+2))*S;if(x<0||y<0||x>=WW||y>=WH)continue;const q=i*7919+j*104729;f(x,y,n=>hs(q,n,sd+3),h/p)}}
const tzBio=(x,y)=>{const c=clamp(y/TC|0,0,GH-1)*GW+clamp(x/TC|0,0,GW-1);return urbAt(x,y)>.42?4:M.bio[c]};
const TER_S={
 '':(g,x0,y0)=>{const Z=(x,y,k)=>tzZone(x,y,k);
  tzGrid(x0,y0,150,90,1,.75,(x,y,H,h)=>{const b=tzBio(x,y),r=26+H(5)*46;   // chiazze grandi: terra nuda, trifoglio, muschio, foglie, ghiaia, macchie d'olio
   if(b==0||b==5)TP.patch(g,x,y,r,h<.35?'112,86,54':h<.7?'52,92,40':'150,158,84',.3,H);else if(b==1)TP.patch(g,x,y,r,h<.5?'94,60,28':'34,72,34',.34,H);else if(b==2)TP.patch(g,x,y,r,h<.5?'124,122,114':'62,60,56',.18,H);else if(b==3)TP.patch(g,x,y,r,h<.5?'120,96,58':'226,208,158',.28,H);else TP.patch(g,x,y,r*.7,h<.6?'14,16,20':'132,120,98',.28,H)});
  tzGrid(x0,y0,74,60,2,.62,(x,y,H,h)=>{const b=tzBio(x,y),z=Z(x,y,1);
   if(b==0){if(z>.55&&h<.5){TP.rock(g,x,y,5+H(6)*7,h<.25?'#666c58':'#727662',H);TP.pebbles(g,x+8,y+5,15,6,'#757a66',H)}else if(h<.35)TP.tuft(g,x,y,7+H(6)*6,['#6f8a3a','#8fa04a','#4f7434','#b0a860'],11,H);else if(h<.45)TP.crack(g,x,y,30+H(6)*22,H,'rgba(40,28,16,.4)','rgba(220,200,150,.16)');else if(h<.6)for(let i=0;i<8;i++){g.fillStyle=['#f4f0dc','#ffd84a','#c8a0ff','#ff9ab0'][(H(3)*4)|0];g.beginPath();g.arc(x+(H(i+20)-.5)*34,y+(H(i+40)-.5)*26,1.3,0,TAU);g.fill()}}
   else if(b==1){if(h<.4)TP.twig(g,x,y,12+H(6)*18,h<.2?'#5f4a30':'#7a6444',H);else if(h<.6){TP.rock(g,x,y,5+H(6)*6,'#5f6452',H);TP.patch(g,x-2,y-2,6,'76,122,52',.55,H)}else for(let i=0;i<11;i++){g.fillStyle=['#a8672c','#c79038','#7a3f1c','#6f7a30'][(H(i+60)*4)|0];g.beginPath();g.ellipse(x+(H(i+20)-.5)*46,y+(H(i+40)-.5)*36,2.2,1.2,H(i)*3,0,TAU);g.fill()}}
   else if(b==2){if(h<.3)TP.crack(g,x,y,34+H(6)*36,H,'rgba(18,16,14,.55)','rgba(235,228,210,.2)');else if(h<.75){for(let i=0;i<3;i++)TP.rock(g,x+(H(i+70)-.5)*30,y+(H(i+80)-.5)*24,3+H(i+90)*8,['#6b675e','#767168','#5d5952'][i],n=>H(n+i*31));TP.pebbles(g,x,y,24,9,'#6f6b62',H)}else for(let i=0;i<5;i++)TP.patch(g,x+(H(i+70)-.5)*34,y+(H(i+80)-.5)*28,3+H(i+90)*5,H(7)<.5?'146,146,122':'138,126,110',.22,n=>H(n+i*13))}   // licheni
   else if(b==3){if(h<.3)TP.pebbles(g,x,y,18,8,'#a8946c',H);else if(h<.45)TP.tuft(g,x,y,8+H(6)*5,['#a09a58','#8a8a48','#c0b070'],9,H);else if(h<.55)TP.twig(g,x,y,12+H(6)*12,'#b8a884',H)}
   else{   // cemento: crepe con l'erba, toppe d'asfalto, tombini quadrati, segni sbiaditi
    if(h<.34){TP.crack(g,x,y,26+H(6)*40,H,'rgba(8,9,12,.55)','rgba(210,216,226,.13)');if(H(8)<.5)TP.tuft(g,x,y,4,['#4f6a38','#6a7a40'],6,H)}else if(h<.52){const w=14+H(6)*26,t=10+H(7)*16;g.save();g.translate(x,y);g.rotate(((H(9)*4)|0)*XH+(H(11)-.5)*.1);g.fillStyle='rgba(12,14,18,.3)';g.fillRect(-w/2,-t/2,w,t);g.strokeStyle='rgba(4,5,8,.4)';g.lineWidth=1.4;g.strokeRect(-w/2,-t/2,w,t);g.restore()}
    else if(h<.6){g.fillStyle='#2a2e35';g.fillRect(x-7,y-7,14,14);g.strokeStyle='rgba(190,198,210,.28)';g.lineWidth=1;g.strokeRect(x-6.5,y-6.5,13,13);g.beginPath();for(let i=-4;i<5;i+=2.6){g.moveTo(x-5,y+i);g.lineTo(x+5,y+i)}g.stroke()}else if(h<.72)TP.pebbles(g,x,y,14,7,'#6f737b',H)}})},
 moon:(g,x0,y0)=>{const L='226,230,238';
  tzGrid(x0,y0,230,150,1,.6,(x,y,H,h)=>TP.patch(g,x,y,80+H(5)*90,h<.6?'14,15,20':'206,208,214',h<.6?.2:.06,H));   // basalto e polvere chiara
  tzGrid(x0,y0,96,40,2,.7,(x,y,H,h)=>{const r=4+Math.pow(H(5),2.6)*26;if(h<.62)TP.crater(g,x,y,r,L);else if(h<.7){const a=H(6)*TAU;for(let i=0;i<5;i++)TP.crater(g,x+Math.cos(a)*i*13,y+Math.sin(a)*i*13,6-i*.8,L)}});   // crateri di ogni misura, qualche catena
  tzGrid(x0,y0,30,8,3,.4,(x,y,H)=>TP.crater(g,x,y,1.3+H(5)*2.2,L));
  tzGrid(x0,y0,88,60,4,.6,(x,y,H,h)=>{if(tzZone(x,y,1)<.4&&h>.2)return;if(h<.55){const n=2+(H(4)*4|0);for(let i=0;i<n;i++)TP.rock(g,x+(H(i+70)-.5)*44,y+(H(i+80)-.5)*36,2.5+H(i+90)*7,['#8b8d92','#a3a5a9','#75777c'][i%3],k=>H(k+i*31));TP.pebbles(g,x,y,28,9,'#94969b',H)}
   else if(h<.68){let a=H(5)*TAU,X=x,Y=y;for(let i=0;i<9;i++){g.fillStyle='rgba(0,0,0,.3)';const s=i%2?3:-3;g.beginPath();g.ellipse(X-Math.sin(a)*s,Y+Math.cos(a)*s,3,1.7,a,0,TAU);g.fill();a+=(H(i+20)-.5)*.4;X+=Math.cos(a)*7;Y+=Math.sin(a)*7}}   // impronte
   else if(h<.76){const a=H(5)*TAU;g.strokeStyle='rgba(0,0,0,.26)';g.lineWidth=4;g.beginPath();g.moveTo(x-Math.cos(a)*48,y-Math.sin(a)*48);g.lineTo(x,y);g.stroke();TP.rock(g,x,y,7+H(6)*4,'#a6a8ac',H)}});   // masso rotolato con la sua traccia
  tzGrid(x0,y0,520,190,5,.4,(x,y,H)=>TP.crack(g,x,y,110+H(5)*80,H,'rgba(6,7,10,.5)','rgba('+L+',.2)'))},   // solchi lunghi
 mars:(g,x0,y0)=>{const L='255,214,176';
  tzGrid(x0,y0,210,140,1,.62,(x,y,H,h)=>TP.patch(g,x,y,74+H(5)*84,h<.4?'34,22,20':h<.75?'224,150,96':'240,214,184',h<.4?.2:.12,H));
  tzGrid(x0,y0,120,40,2,.5,(x,y,H)=>TP.crater(g,x,y,4+Math.pow(H(5),2.4)*22,L));
  tzGrid(x0,y0,70,55,3,.66,(x,y,H,h)=>{const z=tzZone(x,y,1),q=tzZone(x,y,0);if(q>.6&&h>.18)return;   // sul campo di dune quasi niente sassi
   if(h<.4+z*.3){const n=1+(H(4)*(2+z*4)|0);for(let i=0;i<n;i++)TP.rock(g,x+(H(i+70)-.5)*48,y+(H(i+80)-.5)*38,3+H(i+90)*(5+z*6),['#7a4630','#94583a','#5a3426'][i%3],k=>H(k+i*31));TP.pebbles(g,x,y,30,10,'#86523a',H)}
   else if(h<.75)TP.crack(g,x,y,26+H(6)*40,H,'rgba(24,10,6,.5)','rgba('+L+',.18)');
   else for(let i=0;i<16;i++){g.fillStyle='rgba(52,58,78,.75)';g.beginPath();g.arc(x+(H(i+20)-.5)*38,y+(H(i+40)-.5)*30,1.2,0,TAU);g.fill()}});   // sferule d'ematite
  tzGrid(x0,y0,260,150,4,.4,(x,y,H)=>{const a=hs(1,2,M.seed+61)*TAU+(H(5)-.5)*.3,n=3+(H(6)*4|0);g.lineWidth=1.6;for(let i=0;i<n;i++){const l=40+H(i+10)*70,ox=(H(i+20)-.5)*60,oy=(H(i+30)-.5)*60;g.strokeStyle=i%2?'rgba(36,14,8,.2)':'rgba('+L+',.14)';g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+Math.cos(a)*l*.5+6,y+oy+Math.sin(a)*l*.5-6,x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}})},   // striature del vento, tutte nello stesso verso
 nep:(g,x0,y0)=>{const L='225,242,255';
  tzGrid(x0,y0,190,130,1,.66,(x,y,H,h)=>TP.patch(g,x,y,50+H(5)*76,h<.45?'236,246,255':h<.75?'18,24,52':'150,120,220',h<.45?.3:.26,H));   // brina, ghiaccio scuro, toline viola
  tzGrid(x0,y0,84,60,2,.62,(x,y,H,h)=>{if(h<.34)TP.crack(g,x,y,40+H(6)*48,H,'rgba(4,10,30,.55)','rgba('+L+',.34)');
   else if(h<.6){const n=2+(H(4)*4|0);for(let i=0;i<n;i++){const X=x+(H(i+20)-.5)*34,Y=y+(H(i+30)-.5)*28,r=4+H(i+40)*8,a=H(i+50)*TAU;g.fillStyle='rgba(0,0,20,.32)';g.beginPath();g.moveTo(X+2,Y+3);g.lineTo(X+2+Math.cos(a)*r*1.5,Y+3+Math.sin(a)*r*1.5);g.lineTo(X+2+Math.cos(a+1.3)*r*.6,Y+3+Math.sin(a+1.3)*r*.6);g.fill();   // schegge di ghiaccio
     for(const[d,c]of[[.55,'rgba(150,196,236,.9)'],[-.55,'rgba(232,246,255,.95)']]){g.fillStyle=c;g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.cos(a)*r*1.5,Y+Math.sin(a)*r*1.5);g.lineTo(X+Math.cos(a+d)*r*.7,Y+Math.sin(a+d)*r*.7);g.closePath();g.fill()}}}
   else if(h<.76)TP.crater(g,x,y,4+H(5)*13,L);
   else{for(let i=0;i<7;i++){const a=i/7*TAU+H(2)*6,l=7+H(i+10)*9;g.strokeStyle='rgba('+L+',.5)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);for(const t of[.45,.7])for(const s of[-.8,.8]){g.moveTo(x+Math.cos(a)*l*t,y+Math.sin(a)*l*t);g.lineTo(x+Math.cos(a)*l*t+Math.cos(a+s)*l*.28,y+Math.sin(a)*l*t+Math.sin(a+s)*l*.28)}g.stroke()}}});   // fiori di brina
  tzGrid(x0,y0,430,230,3,.45,(x,y,H)=>{const a=H(5)*Math.PI,l=150+H(6)*70,b=(H(7)-.5)*90,c=Math.cos(a),s=Math.sin(a);for(const[o,q,w]of[[-4,'rgba('+L+',.3)',3],[4,'rgba(2,8,28,.5)',3.4],[0,'rgba(120,160,215,.32)',5]]){g.strokeStyle=q;g.lineWidth=w;g.beginPath();g.moveTo(x-c*l-s*o,y-s*l+c*o);g.quadraticCurveTo(x-s*(b+o),y+c*(b+o),x+c*l-s*o,y+s*l+c*o);g.stroke()}})},   // creste doppie di pressione
 sea:(g,x0,y0)=>{
  tzGrid(x0,y0,170,120,1,.66,(x,y,H,h)=>TP.patch(g,x,y,46+H(5)*70,h<.45?'20,58,34':h<.75?'226,214,170':'58,50,46',h<.45?.36:.15,H));   // praterie, sabbia chiara, fango
  tzGrid(x0,y0,60,44,2,.66,(x,y,H,h)=>{const z=tzZone(x,y,1),m=tzZone(x,y,2);
   if(m>.58&&h<.6){const a=hs(3,7,DC.seed+9000)*Math.PI;for(let i=0;i<13;i++){const X=x+(H(i+20)-.5)*48,Y=y+(H(i+40)-.5)*40,l=8+H(i+60)*9,b=a+(H(i+80)-.5)*.8;g.strokeStyle=['#3f8a4a','#2f6e3e','#6aa848'][i%3];g.lineWidth=1.7;g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+Math.cos(b)*l*.5+2,Y+Math.sin(b)*l*.5-2,X+Math.cos(b)*l,Y+Math.sin(b)*l);g.stroke()}return}   // posidonia piegata dalla corrente
   if(h<.2+z*.35){const n=1+(H(4)*(1+z*4)|0);for(let i=0;i<n;i++){const X=x+(H(i+70)-.5)*40,Y=y+(H(i+80)-.5)*32,r=4+H(i+90)*8;TP.rock(g,X,Y,r,['#6c7068','#565c58','#807a6a'][i%3],k=>H(k+i*31));if(H(i+100)<.5)TP.patch(g,X-r*.3,Y-r*.3,r*.7,H(i+101)<.5?'90,150,70':'200,90,120',.6,H)}TP.pebbles(g,x,y,24,8,'#8a8674',H)}
   else if(h<.68){const r=5+H(6)*4;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(x+1.5,y+2,r*.9,0,TAU);g.fill();g.strokeStyle=H(7)<.5?'#2a2038':'#5a2436';g.lineWidth=1.1;g.beginPath();for(let i=0;i<20;i++){const a=i/20*TAU,l=r*(1.2+H(i+10)*.5);g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}g.stroke();g.fillStyle=H(7)<.5?'#3a2c4c':'#7a3048';g.beginPath();g.arc(x,y,r*.6,0,TAU);g.fill()}   // riccio di mare
   else if(h<.78){const c=['#e0803a','#c8485a','#b89ad8','#e8c060'][(H(6)*4)|0],r=6+H(7)*5;for(const[o,q]of[[1.6,'rgba(0,0,0,.3)'],[0,c]]){g.strokeStyle=q;g.lineCap='round';g.lineWidth=r*.36;g.beginPath();for(let i=0;i<5;i++){const a=i/5*TAU+H(8)*6;g.moveTo(x+o,y+o);g.quadraticCurveTo(x+o+Math.cos(a+.25)*r*.6,y+o+Math.sin(a+.25)*r*.6,x+o+Math.cos(a)*r,y+o+Math.sin(a)*r)}g.stroke()}g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<5;i++){const a=i/5*TAU+H(8)*6;g.beginPath();g.arc(x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.5,.8,0,TAU);g.fill()}}   // stella marina
   else if(h<.88){g.strokeStyle='rgba(0,0,0,.24)';g.lineWidth=2.6;let a=H(5)*TAU,X=x,Y=y;g.beginPath();g.moveTo(X,Y);for(let i=0;i<9;i++){a+=(H(i+10)-.5)*1.3;X+=Math.cos(a)*7;Y+=Math.sin(a)*7;g.lineTo(X,Y)}g.stroke()}   // traccia di un mollusco
   else for(let i=0;i<6;i++){const X=x+(H(i+20)-.5)*30,Y=y+(H(i+40)-.5)*24;g.fillStyle='rgba(0,0,0,.26)';g.beginPath();g.arc(X+.8,Y+1,2.2,0,TAU);g.fill();g.fillStyle=['#efe6d0','#e0b8a0','#cfd4d8'][i%3];g.beginPath();g.arc(X,Y,2.2,Math.PI,TAU);g.lineTo(X,Y+2.4);g.closePath();g.fill()}})},   // conchigliette
 // ponte della stazione: niente rilievo, ma lamiere sostituite, griglie, botole, bruciature e scritte di servizio (solo dove c'è ponte)
 orb:(g,x0,y0)=>{const ok=(x,y,r)=>!xVoid(x,y,r);
  tzGrid(x0,y0,150,90,1,.6,(x,y,H,h)=>{if(ok(x,y,60))TP.patch(g,x,y,30+H(5)*32,h<.6?'10,12,18':'150,164,186',h<.6?.26:.13,H)});
  tzGrid(x0,y0,96,50,2,.62,(x,y,H,h)=>{if(!ok(x,y,44))return;x=Math.round(x/8)*8;y=Math.round(y/8)*8;
   if(h<.36){const w=32+((H(5)*3)|0)*16,t=24+((H(6)*3)|0)*8;g.fillStyle=['rgba(120,132,150,.24)','rgba(24,30,40,.36)','rgba(138,118,84,.24)','rgba(70,96,120,.26)'][(H(7)*4)|0];g.fillRect(x-w/2,y-t/2,w,t);g.strokeStyle='rgba(8,10,14,.6)';g.lineWidth=1.2;g.strokeRect(x-w/2,y-t/2,w,t);g.fillStyle='rgba(200,210,222,.4)';for(const a of[-1,1])for(const b of[-1,1])g.fillRect(x+a*(w/2-4)-1,y+b*(t/2-4)-1,2,2)}   // lamiera sostituita
   else if(h<.52){g.fillStyle='#10141a';g.fillRect(x-18,y-10,36,20);g.fillStyle='rgba(120,134,152,.5)';for(let i=-16;i<17;i+=4)g.fillRect(x+i,y-9,1.6,18);g.strokeStyle='rgba(150,162,180,.45)';g.lineWidth=1.4;g.strokeRect(x-18,y-10,36,20)}   // griglia
   else if(h<.62){g.fillStyle='#262c36';g.beginPath();g.arc(x,y,11,0,TAU);g.fill();g.strokeStyle='#d8b02a';g.lineWidth=1.6;g.setLineDash([5,4]);g.stroke();g.setLineDash([]);g.strokeStyle='rgba(170,182,200,.6)';g.beginPath();g.moveTo(x-5,y);g.lineTo(x+5,y);g.stroke()}   // botola
   else if(h<.76){for(let i=0;i<4;i++){g.strokeStyle='rgba(6,7,10,.34)';g.lineWidth=1+H(i+10)*1.6;const a=H(5)*3;g.beginPath();g.moveTo(x+(H(i+20)-.5)*30,y+(H(i+30)-.5)*24);g.lineTo(x+(H(i+20)-.5)*30+Math.cos(a)*34,y+(H(i+30)-.5)*24+Math.sin(a)*34);g.stroke()}}   // graffi
   else if(h<.86){g.save();g.translate(x,y);g.rotate(((H(5)*4)|0)*XH);g.fillStyle='rgba(222,228,236,.34)';g.font='bold 13px monospace';g.textAlign='center';g.fillText(String.fromCharCode(65+(H(6)*8|0))+'-'+(10+(H(7)*89|0)),0,4);g.restore()}})}};   // sigle
function terStamps(g,x0,y0){const f=TER_S[M.th?thExt():''];if(!f)return;g.save();g.lineCap='round';g.lineJoin='round';try{f(g,x0,y0)}catch(e){terStamps.w||console.warn('Dettagli del terreno',e);terStamps.w=1}g.restore()}

function pScatter(g,x0,y0){const SP=22,sd=DC.seed;
 for(let cy=Math.floor(y0/SP);cy<(y0+CH)/SP;cy++)for(let cx=Math.floor(x0/SP);cx<(x0+CH)/SP;cx++){
  const h1=hs(cx,cy,sd),h2=hs(cx,cy,sd+1),h3=hs(cx,cy,sd+2);let x=(cx+h1)*SP,y=(cy+h2)*SP;if(x>=WW||y>=WH)continue;const u=urbAt(x,y);
  const bio=M.bio[clamp(y/TC|0,0,GH-1)*GW+clamp(x/TC|0,0,GW-1)];
  if(u<.42&&bio==1){   // bosco: sottobosco fitto (chiome basse, felci), così la foresta è piena anche tra un albero e l'altro
   if(h3<.5){const r=5+h1*9;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.arc(x+2,y+3,r,0,TAU);g.fill();g.fillStyle=h2<.33?'#1c3320':h2<.66?'#27452a':'#203b24';g.beginPath();g.arc(x,y,r,0,TAU);g.arc(x+r*.7,y-r*.3,r*.65,0,TAU);g.fill();g.fillStyle='rgba(130,180,95,.22)';g.beginPath();g.arc(x-r*.3,y-r*.3,r*.4,0,TAU);g.fill()}
   else if(h3<.62){g.strokeStyle='rgba(95,150,70,.5)';g.lineWidth=1.2;g.beginPath();for(let k=0;k<4;k++){const a=k*1.57+h2*3;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*5,y+Math.sin(a)*5)}g.stroke()}
   else if(h3<.66){g.fillStyle='rgba(70,52,30,.5)';g.save();g.translate(x,y);g.rotate(h1*3);g.fillRect(-7,-1.5,14,3);g.restore()}
   continue}
  if(u<.42&&bio==2){   // roccia: ghiaia, crepe, lastre affioranti
   if(h3<.34){g.fillStyle=h1<.5?'rgba(135,130,120,.75)':'rgba(70,66,60,.6)';for(let k=0;k<3;k++){g.beginPath();g.ellipse(x+(hs(cx,cy,k+31)-.5)*14,y+(hs(cx,cy,k+41)-.5)*14,1.2+h2*2.4,1+h1*1.6,h2*3,0,TAU);g.fill()}}
   else if(h3<.46){g.strokeStyle='rgba(25,24,22,.4)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);let px=x,py=y;for(let k=0;k<4;k++)g.lineTo(px+=(hs(cx,cy,k+9)-.4)*9,py+=(hs(cx,cy,k+19)-.5)*9);g.stroke()}
   else if(h3<.54){const r=5+h1*8;g.fillStyle='rgba(0,0,0,.22)';g.beginPath();for(let k=0;k<6;k++){const a=k*1.047+h2,d=r*(.7+hs(cx,cy,k+51)*.5);g.lineTo(x+2+Math.cos(a)*d,y+3+Math.sin(a)*d)}g.fill();
    g.fillStyle=h2<.5?'#77736a':'#868178';g.beginPath();for(let k=0;k<6;k++){const a=k*1.047+h2,d=r*(.7+hs(cx,cy,k+51)*.5);g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}g.fill();g.fillStyle='rgba(255,255,255,.14)';g.beginPath();g.arc(x-r*.25,y-r*.25,r*.35,0,TAU);g.fill()}
   continue}
  if(u<.42&&bio==3){   // sabbia: increspature, sassolini, qualche cespuglio secco
   if(h3<.3){g.strokeStyle='rgba(225,210,165,.35)';g.lineWidth=1.2;g.beginPath();g.moveTo(x-7,y);g.quadraticCurveTo(x,y-3-h1*3,x+7,y);g.stroke()}
   else if(h3<.4){g.fillStyle='rgba(70,60,40,.4)';g.beginPath();g.arc(x,y,1+h1*1.4,0,TAU);g.fill()}
   else if(h3<.43){g.strokeStyle='rgba(95,105,60,.7)';g.lineWidth=1.2;g.beginPath();for(let k=0;k<5;k++){const a=k*1.25+h2;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*5,y+Math.sin(a)*5)}g.stroke()}
   continue}
  if(u<.42){
   if(h3<.4){g.strokeStyle=h1<.5?'rgba(30,80,28,.55)':'rgba(150,200,90,.5)';g.lineWidth=1.3;g.beginPath();for(let k=0;k<3;k++){const a=-1.2+k*.5+h2;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*4,y+Math.sin(a)*-5)}g.stroke()}
   else if(h3<.5){g.fillStyle='rgba(120,118,108,.7)';g.beginPath();g.ellipse(x,y,1+h1*2.2,1+h2*1.5,h1*3,0,TAU);g.fill()}
   else if(h3<.56){g.fillStyle=['#fff6c4','#ffffff','#ff7ad1','#7ae8ff','#ffd24a'][(h1*5)|0];g.beginPath();g.arc(x,y,1.3,0,TAU);g.fill()}
   else if(h3<.63){const r=3+h1*4;g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.arc(x+2,y+3,r,0,TAU);g.fill();g.fillStyle=h2<.5?'#2f6b2e':'#3f8a3a';g.beginPath();g.arc(x,y,r,0,TAU);g.arc(x+r*.8,y+r*.3,r*.7,0,TAU);g.fill();g.fillStyle='rgba(190,240,130,.35)';g.beginPath();g.arc(x-r*.3,y-r*.3,r*.45,0,TAU);g.fill()}
   else if(h3<.68){g.fillStyle='rgba(122,92,56,.22)';g.beginPath();g.ellipse(x,y,7+h1*10,4+h2*7,h1*3,0,TAU);g.fill()}}
  if(u>.3){const w=smooth(.3,.6,u);
   if(h3>.76&&h3<.8){g.strokeStyle=`rgba(20,22,26,${.3*w})`;g.lineWidth=1;g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++)g.lineTo(x+=(hs(cx,cy,k+9)-.4)*7,y+=(hs(cx,cy,k+19)-.4)*7);g.stroke()}
   else if(h3>.8&&h3<.85){g.fillStyle=`rgba(10,10,14,${.16*w})`;g.beginPath();g.ellipse(x,y,5+h1*9,3+h2*6,h1*3,0,TAU);g.fill()}
   else if(h3>.86&&h3<.9){g.fillStyle=`rgba(70,150,200,${.28*w})`;g.beginPath();g.ellipse(x,y,6+h1*10,3+h2*5,h1*3,0,TAU);g.fill();g.fillStyle=`rgba(255,255,255,${.22*w})`;g.beginPath();g.ellipse(x-1,y-1,2.5+h1*3,1,0,0,TAU);g.fill()}
   else if(h3>.9&&h3<.93){g.fillStyle=['#ff4fa3','#29d3ff','#ffd24a','#ffffff'][(h1*4)|0];g.globalAlpha=.7*w;g.fillRect(x,y,2+h2*2,1.5);g.globalAlpha=1}
   else if(h3>.96){g.strokeStyle=`rgba(0,0,0,${.4*w})`;g.fillStyle=`rgba(30,32,38,${.8*w})`;g.lineWidth=1;g.beginPath();g.arc(x,y,4,0,TAU);g.fill();g.stroke();g.beginPath();g.arc(x,y,2,0,TAU);g.stroke()}}}}
// superfici piatte (piazzali, campi, parcheggi, parchi, piscine, binari...) per livello z
function pFlat(g,x0,y0,zmin,zmax){const a=DC.FI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const f of a){if(f.z<zmin||f.z>zmax)continue;g.save();
  if(!f.pts&&f.x!=null&&f.y!=null&&f.k!=='pad'&&f.k!=='circ'){g.translate(f.x,f.y);g.rotate(f.a||0)}
  try{PF[f.k]&&PF[f.k](g,f)}catch(e){pFlat.w||console.warn('Elemento di terreno non disegnabile',f.k,e);pFlat.w=1}g.restore()}}

// ===== piazzali =====
// il piano di ogni piazzale (f.dp) e il suo colore (f.col) li prepara il generatore (gSlabBase, gSlabFill in AGgen.js): qui solo i disegni
// colore CSS qualsiasi (#rrggbb, hsl(...), rgb(...)) → [r,g,b] · cMix: schiarisce (k>0) o scurisce (k<0) e restituisce rgb(...)
const _slc=document.createElement('canvas').getContext('2d');
function cRGB(c){if(Array.isArray(c))return c;if(typeof c=='string'&&c[0]=='#'&&c.length==7)return hex(c);_slc.fillStyle='#000';_slc.fillStyle=c;const s=_slc.fillStyle;if(s[0]=='#')return hex(s);const m=s.match(/[\d.]+/g);return m?[+m[0],+m[1],+m[2]]:[70,74,80]}
const cMix=(c,k)=>rgbs(mixc(cRGB(c),k<0?[0,0,0]:[255,255,255],Math.abs(k)));
function slabHatch(g,x,y,w,h,col){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='rgba(15,15,15,.55)';g.fillRect(x,y,w,h);g.strokeStyle=col||'#d9b300';g.lineWidth=4;g.beginPath();
 for(let k=-h;k<w;k+=12){g.moveTo(x+k,y+h);g.lineTo(x+k+h,y)}g.stroke();g.restore();g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1;g.strokeRect(x,y,w,h)}

// ----- TEXTURE dei piazzali (stile "Syndicate Wars": cemento sporco, lamiere, griglie, pannelli tecnici con qualche led al neon) -----
// ogni texture è una piastrella ripetibile (pw × ph px del mondo), creata una volta per tipo e colore di base, disegnata a doppia risoluzione
const SLX_P={conc:[96,96],plate:[24,24],grate:[16,16],tech:[64,64],hex:[42,24],weave:[32,32],checker:[64,64],circuit:[96,96],asph:[128,128],ribbed:[24,24],camo:[128,128],terr:[64,64],cobble:[32,32]};
// (quale texture va su quale piazzale lo decide il kit della zona: GDECK in AGgenCat.js)
const SLX={},SLXP={};
const SLX_SOFT={grate:.8,plate:.75,weave:.72,cobble:.76,hex:.7,ribbed:.72,checker:.65,terr:.55,tech:.55,circuit:.45,asph:.35,conc:.35,camo:.35};   // velo del colore di base sopra ogni texture (0 = contrasto pieno, 1 = tinta unita)
function slabTexBuild(kind,c){const P=SLX_P[kind],pw=P[0],ph=P[1],K=2,cv=document.createElement('canvas');cv.width=pw*K;cv.height=ph*K;const t=cv.getContext('2d');t.scale(K,K);
 const L=k=>cMix(c,k),R=(i,k)=>hs(i,k,4111+kind.length*37),
  W=fn=>{for(const ox of[-pw,0,pw])for(const oy of[-ph,0,ph]){t.save();t.translate(ox,oy);fn();t.restore()}};   // disegna 9 volte: i pezzi che escono da un lato rientrano dall'altro
 t.fillStyle=rgbs(c);t.fillRect(0,0,pw,ph);t.lineCap='butt';
 switch(kind){
  case'conc':{for(let i=0;i<4;i++){t.fillStyle=L((R(i,1)-.5)*.1);t.fillRect((i&1)*48,(i>>1)*48,48,48)}
   for(let i=0;i<90;i++){t.fillStyle=R(i,2)<.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.12)';t.fillRect(R(i,3)*pw,R(i,4)*ph,.6+R(i,5)*1.2,.6+R(i,5)*1.2)}
   W(()=>{for(let i=0;i<3;i++){t.fillStyle='rgba(0,0,0,.08)';t.beginPath();t.ellipse(R(i,6)*pw,R(i,7)*ph,6+R(i,8)*12,4+R(i,9)*8,R(i,10)*3,0,TAU);t.fill()}});
   t.strokeStyle='rgba(0,0,0,.34)';t.lineWidth=1.6;t.beginPath();for(const q of[0,48,96]){t.moveTo(q,0);t.lineTo(q,ph);t.moveTo(0,q);t.lineTo(pw,q)}t.stroke();
   t.strokeStyle='rgba(255,255,255,.06)';t.lineWidth=1;t.beginPath();for(const q of[1.6,49.6]){t.moveTo(q,0);t.lineTo(q,ph);t.moveTo(0,q);t.lineTo(pw,q)}t.stroke();
   t.fillStyle='rgba(0,0,0,.4)';for(const x of[6,42,54,90])for(const y of[6,42,54,90]){t.beginPath();t.arc(x,y,.9,0,TAU);t.fill()}break}
  case'plate':{t.fillStyle=L(.04);t.fillRect(0,0,pw,ph);
   for(const[x,y,s]of[[6,6,1],[18,18,1],[18,6,-1],[6,18,-1]]){t.save();t.translate(x,y);t.rotate(s*Math.PI/4);t.fillStyle='rgba(0,0,0,.45)';t.fillRect(-4.2,-.6,9,2.6);t.fillStyle=L(.26);t.fillRect(-4.6,-1.4,9,2.4);t.restore()}break}
  case'grate':{t.fillStyle=L(-.5);t.fillRect(0,0,pw,ph);t.fillStyle=L(.06);for(let x=0;x<pw;x+=4)t.fillRect(x,0,1.4,ph);t.fillStyle=L(.16);t.fillRect(0,0,pw,2.4);t.fillRect(0,8,pw,1.2);
   t.fillStyle='rgba(255,255,255,.12)';t.fillRect(0,0,pw,.7)}break;
  case'tech':{for(let i=0;i<4;i++){const x=(i&1)*32,y=(i>>1)*32;t.fillStyle=L((R(i,11)-.5)*.12);t.fillRect(x,y,32,32);
    t.fillStyle='rgba(255,255,255,.13)';t.fillRect(x+1,y+1,30,1.2);t.fillRect(x+1,y+1,1.2,30);t.fillStyle='rgba(0,0,0,.4)';t.fillRect(x+1,y+30,31,1.6);t.fillRect(x+30,y+1,1.6,31);
    t.strokeStyle='rgba(0,0,0,.22)';t.lineWidth=.8;t.strokeRect(x+6,y+6,20,20);
    for(const[a,b]of[[4,4],[28,4],[4,28],[28,28]]){t.fillStyle=L(.3);t.beginPath();t.arc(x+a,y+b,1.3,0,TAU);t.fill();t.fillStyle='rgba(0,0,0,.5)';t.beginPath();t.arc(x+a+.3,y+b+.3,.5,0,TAU);t.fill()}
    if(R(i,12)<.45){t.fillStyle='rgba(0,0,0,.42)';for(let k=0;k<5;k++)t.fillRect(x+9,y+9+k*3,14,1.5)}
    else if(R(i,13)<.35){t.fillStyle='rgba(80,235,255,.5)';t.fillRect(x+8,y+15,16,1.2);t.fillStyle='rgba(255,70,190,.55)';t.beginPath();t.arc(x+24,y+9,1,0,TAU);t.fill()}}break}
  case'hex':{const r=14,cs=[[0,0],[21,12],[42,0],[0,24],[42,24],[21,-12],[21,36],[-21,12],[63,12]];
   for(const[x,y]of cs){const k=x%42==0?0:1;t.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;t.lineTo(x+Math.cos(a)*(r-.6),y+Math.sin(a)*(r-.6)*.99)}t.closePath();t.fillStyle=L(k?.07:-.03);t.fill();t.strokeStyle=L(-.35);t.lineWidth=1.3;t.stroke();
    t.strokeStyle='rgba(255,255,255,.07)';t.lineWidth=.8;t.beginPath();t.moveTo(x-r*.5,y-r*.75);t.lineTo(x+r*.5,y-r*.75);t.stroke()}break}
  case'weave':{const w=mixc(cRGB(c),[150,96,72],.28),B=(x,y,bw,bh,k)=>{t.fillStyle=rgbs(mixc(w,k>0?[255,255,255]:[0,0,0],Math.abs(k)));t.fillRect(x+.6,y+.6,bw-1.2,bh-1.2);t.fillStyle='rgba(255,255,255,.07)';t.fillRect(x+.6,y+.6,bw-1.2,1)};
   t.fillStyle=rgbs(mixc(w,[0,0,0],.35));t.fillRect(0,0,pw,ph);
   for(const[bx,by,hz]of[[0,0,1],[16,0,0],[0,16,0],[16,16,1]]){if(hz){B(bx,by,16,8,(R(bx+by,14)-.5)*.14);B(bx,by+8,16,8,(R(bx+by,15)-.5)*.14)}else{B(bx,by,8,16,(R(bx+by,16)-.5)*.14);B(bx+8,by,8,16,(R(bx+by,17)-.5)*.14)}}break}
  case'checker':{for(let i=0;i<4;i++){t.fillStyle=L(((i&1)^(i>>1))?.13:-.05);t.fillRect((i&1)*32,(i>>1)*32,32,32)}
   t.strokeStyle=L(-.32);t.lineWidth=.8;t.beginPath();for(const q of[0,32,64]){t.moveTo(q,0);t.lineTo(q,ph);t.moveTo(0,q);t.lineTo(pw,q)}t.stroke();
   t.fillStyle='rgba(255,255,255,.05)';t.beginPath();t.moveTo(0,20);t.lineTo(20,0);t.lineTo(34,0);t.lineTo(0,34);t.closePath();t.fill()}break;
  case'circuit':{t.fillStyle=L(-.14);t.fillRect(0,0,pw,ph);t.strokeStyle='rgba(255,255,255,.035)';t.lineWidth=1;t.beginPath();for(let q=0;q<=pw;q+=24){t.moveTo(q,0);t.lineTo(q,ph);t.moveTo(0,q);t.lineTo(pw,q)}t.stroke();
   W(()=>{t.lineJoin='miter';for(let i=0;i<9;i++){let x=Math.round(R(i,20)*12)*8,y=Math.round(R(i,21)*12)*8;t.strokeStyle=i%3?'rgba(70,225,205,.24)':'rgba(255,90,200,.2)';t.lineWidth=1.2;t.beginPath();t.moveTo(x,y);
     for(let k=0;k<3;k++){const L2=8+Math.round(R(i*5+k,22)*3)*8;if((k+i)&1)x+=R(i*5+k,23)<.5?L2:-L2;else y+=R(i*5+k,24)<.5?L2:-L2;t.lineTo(x,y)}t.stroke();
     t.fillStyle=i%3?'rgba(70,225,205,.45)':'rgba(255,90,200,.4)';t.beginPath();t.arc(x,y,1.8,0,TAU);t.fill()}
    for(let i=0;i<2;i++){const x=R(i,25)*pw,y=R(i,26)*ph;t.fillStyle='rgba(0,0,0,.45)';t.fillRect(x,y,12,8);t.strokeStyle='rgba(200,210,220,.25)';t.lineWidth=.7;t.beginPath();for(let k=1;k<6;k++){t.moveTo(x+k*2,y);t.lineTo(x+k*2,y-2);t.moveTo(x+k*2,y+8);t.lineTo(x+k*2,y+10)}t.stroke()}})}break;
  case'asph':{const a=mixc(cRGB(c),[38,40,44],.55);t.fillStyle=rgbs(a);t.fillRect(0,0,pw,ph);
   W(()=>{for(let i=0;i<2;i++){t.fillStyle=rgbs(mixc(a,[0,0,0],.18));const x=R(i,30)*pw,y=R(i,31)*ph,w=20+R(i,32)*30,h=14+R(i,33)*22;t.fillRect(x,y,w,h);t.strokeStyle='rgba(0,0,0,.35)';t.lineWidth=1;t.strokeRect(x,y,w,h)}
    t.strokeStyle='rgba(0,0,0,.4)';t.lineWidth=.8;for(let i=0;i<3;i++){let x=R(i,34)*pw,y=R(i,35)*ph;t.beginPath();t.moveTo(x,y);for(let k=0;k<5;k++)t.lineTo(x+=(R(i*7+k,36)-.45)*12,y+=(R(i*7+k,37)-.45)*12);t.stroke()}});
   for(let i=0;i<420;i++){t.fillStyle=R(i,38)<.5?'rgba(255,255,255,.09)':'rgba(0,0,0,.14)';t.fillRect(R(i,39)*pw,R(i,40)*ph,.7,.7)}break}
  case'ribbed':{for(let x=0;x<pw;x+=6){t.fillStyle='rgba(0,0,0,.34)';t.fillRect(x,0,1.4,ph);t.fillStyle='rgba(255,255,255,.12)';t.fillRect(x+2.2,0,1.2,ph)}t.fillStyle='rgba(0,0,0,.25)';t.fillRect(0,0,pw,.8)}break;
  case'camo':{const a=mixc(cRGB(c),[92,98,74],.35);t.fillStyle=rgbs(a);t.fillRect(0,0,pw,ph);
   W(()=>{for(let i=0;i<7;i++){t.fillStyle=i%2?'rgba(40,48,30,.22)':'rgba(150,150,110,.12)';t.beginPath();t.ellipse(R(i,41)*pw,R(i,42)*ph,14+R(i,43)*22,9+R(i,44)*14,R(i,45)*3,0,TAU);t.fill()}});
   t.strokeStyle='rgba(0,0,0,.35)';t.lineWidth=1.8;t.beginPath();for(const q of[0,64,128]){t.moveTo(q,0);t.lineTo(q,ph);t.moveTo(0,q);t.lineTo(pw,q)}t.stroke();
   t.fillStyle='rgba(0,0,0,.45)';for(const x of[8,56,72,120])for(const y of[8,56,72,120]){t.beginPath();t.arc(x,y,1.2,0,TAU);t.fill()}break}
  case'terr':{t.fillStyle=L(.16);t.fillRect(0,0,pw,ph);const C=['#d9d4c7','#8a8f96','#b5654a','#5a6b7d','#e8e2d0','#3c4148','#c9a84a'];
   for(let i=0;i<150;i++){const x=R(i,46)*pw,y=R(i,47)*ph,s=.6+R(i,48)*1.6;t.fillStyle=C[(R(i,49)*C.length)|0];t.globalAlpha=.55;t.beginPath();t.ellipse(x,y,s,s*.7,R(i,50)*3,0,TAU);t.fill();t.globalAlpha=1}
   t.strokeStyle='rgba(0,0,0,.18)';t.lineWidth=1;t.strokeRect(0,0,pw,ph)}break;
  case'cobble':{t.fillStyle=L(-.4);t.fillRect(0,0,pw,ph);
   W(()=>{for(let r=0;r<4;r++)for(let k=0;k<3;k++){const x=k*32/3+(r&1?5.3:0),y=r*8;t.fillStyle=L((R(r*3+k,51)-.5)*.18+.04);rrect(t,x+.7,y+.7,32/3-1.4,6.6,2.6);t.fill();t.fillStyle='rgba(255,255,255,.08)';t.fillRect(x+2,y+1.3,5,1)}})}break}
 // contrasto attenuato: un velo del colore di base sopra il disegno, più spesso sulle texture a mattonelle piccole (la griglia non deve distrarre)
 t.globalAlpha=SLX_SOFT[kind]||.4;t.fillStyle=rgbs(c);t.fillRect(0,0,pw,ph);t.globalAlpha=1;
 return cv}
function slabPat(g,kind,base){const key=kind+'|'+base;let p=SLXP[key];if(p)return p;
 if(!SLX[key])SLX[key]=slabTexBuild(kind,cRGB(base));p=g.createPattern(SLX[key],'repeat');
 try{if(p.setTransform&&typeof DOMMatrix!='undefined')p.setTransform(new DOMMatrix().scale(.5,.5))}catch(e){}
 return SLXP[key]=p}
// riempie il rettangolo w×h centrato con la texture del piazzale e la sua eventuale cornice (dal piano: f.dp.tx = [pavimento, cornice|null])
function slabFill(g,f,base,w,h){const tx=f.dp&&f.dp.tx||['conc',null],fb=Math.min(w,h);g.fillStyle=slabPat(g,tx[0],base);g.fillRect(-w/2,-h/2,w,h);
 if(tx[1]&&fb>=120){const bw=clamp(fb*.07,10,22);g.save();g.beginPath();g.rect(-w/2,-h/2,w,h);g.rect(-w/2+bw,-h/2+bw,w-2*bw,h-2*bw);g.clip('evenodd');g.fillStyle=slabPat(g,tx[1],cMix(base,-.12));g.fillRect(-w/2,-h/2,w,h);g.restore();
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.5;g.strokeRect(-w/2+bw,-h/2+bw,w-2*bw,h-2*bw);g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=1;g.strokeRect(-w/2+bw+1.5,-h/2+bw+1.5,w-2*bw-3,h-2*bw-3)}}

// ----- piccoli disegni dei temi -----
let stTree=(g,x,y,r,k)=>{k=k|0;fC(g,x+r*.35,y+r*.5,r,'rgba(0,0,0,.28)');fC(g,x,y,r,['#2f6b2e','#3a7a35','#2a5e33','#46803a'][k&3]);fC(g,x+r*.4,y-r*.2,r*.62,['#3a7a35','#4a8c40','#357040','#58924a'][k&3]);fC(g,x-r*.3,y-r*.35,r*.34,'rgba(200,240,140,.28)')};
let stPerson=(g,x,y,a,c)=>{g.save();g.translate(x,y);g.rotate(a);fE(g,1.2,1.8,3.6,2.4,'rgba(0,0,0,.3)');fE(g,0,0,3.4,2.2,c);fC(g,0,0,1.6,'#d9a982');g.restore()};
const ST_PCOL=['#c0392b','#2e86c1','#d4ac0d','#8e44ad','#16a085','#e67e22','#ecf0f1','#34495e','#e84393'];
let stCont=(g,x,y,L,Wd,c,a)=>{if(DEC.g===g)decReg(g,'cont',x,y,a||0,c,1,{l:L,w:Wd});g.save();g.translate(x,y);g.rotate(a||0);fR(g,-L/2+2,-Wd/2+3,L,Wd,'rgba(0,0,0,.32)');fR(g,-L/2,-Wd/2,L,Wd,c);g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=1;g.beginPath();for(let u=-L/2+3;u<L/2-1;u+=3){g.moveTo(u,-Wd/2+1);g.lineTo(u,Wd/2-1)}g.stroke();
 fR(g,L/2-3,-Wd/2,3,Wd,'rgba(0,0,0,.25)');g.strokeStyle='rgba(0,0,0,.6)';g.strokeRect(-L/2,-Wd/2,L,Wd);g.restore()};
let stTank=(g,x,y,r,c)=>{fC(g,x+r*.25,y+r*.35,r,'rgba(0,0,0,.32)');fC(g,x,y,r,c);g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1.2;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();
 g.strokeStyle='rgba(0,0,0,.18)';g.beginPath();g.arc(x,y,r*.62,0,TAU);g.stroke();fC(g,x-r*.3,y-r*.3,r*.3,'rgba(255,255,255,.18)');fR(g,x-1.5,y-1.5,3,3,'#c8921a');
 g.strokeStyle='#2c3036';g.lineWidth=1;g.beginPath();g.moveTo(x+r*.7,y-r*.7);g.lineTo(x+r*.95,y-r*.3);g.stroke()};
// statua vista dall'alto su un piedistallo: k 0 figura in bronzo, 1 figura in pietra, 2 obelisco, 3 sfera, 4 figura a cavallo
function stStatue(g,x,y,s,k,a){g.save();g.translate(x,y);g.rotate(a||0);const p=s*.5;
 fR(g,-p+3,-p+4,2*p,2*p,'rgba(0,0,0,.35)');fR(g,-p,-p,2*p,2*p,'#9a958a');fR(g,-p+2,-p+2,2*p-4,2*p-4,'#b9b4a6');g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;g.strokeRect(-p,-p,2*p,2*p);
 const C=k==1?'#d8d3c6':'#5f7f68',D=k==1?'#9a958a':'#3d5446';
 if(k==2){fR(g,2,2,p*.6,s*1.6,'rgba(0,0,0,.3)');fR(g,-p*.3,-p*.3,p*.6,p*.6,'#cfcabb');g.strokeStyle='#8a857a';g.strokeRect(-p*.3,-p*.3,p*.6,p*.6);g.beginPath();g.moveTo(-p*.3,-p*.3);g.lineTo(p*.3,p*.3);g.moveTo(p*.3,-p*.3);g.lineTo(-p*.3,p*.3);g.stroke()}
 else if(k==3){fC(g,p*.2,p*.3,p*.6,'rgba(0,0,0,.3)');fC(g,0,0,p*.6,'#8a9aa8');fC(g,-p*.2,-p*.2,p*.25,'rgba(255,255,255,.45)')}
 else if(k==4){fE(g,p*.15,p*.2,p*.75,p*.32,'rgba(0,0,0,.3)');fE(g,0,0,p*.75,p*.3,C);fE(g,p*.72,-p*.05,p*.22,p*.13,C,-.2);fC(g,-p*.05,0,p*.2,D);fC(g,0,0,p*.1,'#cfd9cf')}
 else{fE(g,p*.15,p*.25,p*.42,p*.28,'rgba(0,0,0,.3)');fE(g,0,0,p*.42,p*.24,C);sL(g,[[p*.2,-p*.15],[p*.62,-p*.55]],C,p*.16);fC(g,0,0,p*.17,D);fC(g,-p*.04,-p*.04,p*.07,'rgba(255,255,255,.3)')}
 g.restore()}
// bancone del venditore con tendone a righe
let stStall=(g,x,y,a,c,s)=>{s=s||1;g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);fR(g,-11,-7,24,16,'rgba(0,0,0,.3)');fR(g,-12,-8,24,16,'#e8e2d0');g.fillStyle=c;for(let u=-12;u<12;u+=4)g.fillRect(u,-8,2,16);
 g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.8;g.strokeRect(-12,-8,24,16);fR(g,-12,7,24,3,'#6b4a2a');for(let i=0;i<4;i++)fC(g,-9+i*6,8.5,1.3,['#e74c3c','#f1c40f','#27ae60','#e67e22'][i]);g.restore()};
// auto ferma in officina: cofano aperto (k&1), ruota smontata (k&2)
let stCarFix=(g,x,y,a,col,k)=>{car(g,x,y,a,col,24,11);g.save();g.translate(x,y);g.rotate(a);if(k&1){fR(g,6,-5,6,10,'#2a2d31');fR(g,11,-5.5,4,11,cMix(col,.2))}if(k&2){fC(g,-6,-9,2.6,'#111');fC(g,-6,-9,1.1,'#888')}g.restore()};
let stTires=(g,x,y)=>{for(const[a,b]of[[0,0],[5,1],[2,5]]){fC(g,x+a+1,y+b+1.5,3,'rgba(0,0,0,.3)');fC(g,x+a,y+b,3,'#151618');fC(g,x+a,y+b,1.3,'#555')}};
let stPanel=(g,x,y,w,h)=>{fR(g,x+2,y+3,w,h,'rgba(0,0,0,.3)');fR(g,x,y,w,h,'#1f3b62');g.strokeStyle='#7fa3cf';g.lineWidth=.7;g.beginPath();for(let u=x+w/4;u<x+w;u+=w/4){g.moveTo(u,y);g.lineTo(u,y+h)}g.moveTo(x,y+h/2);g.lineTo(x+w,y+h/2);g.stroke();g.strokeRect(x,y,w,h);fR(g,x,y,w,1.2,'rgba(255,255,255,.25)')};
// panchina e lampione (disegni piccoli usati in più temi)
let stLamp=(g,x,y)=>{if(DC.SLAMPS&&!DC.slf){const p=cvPt(g,x,y),k=(p[0]|0)+','+(p[1]|0);if(!DC.SLK.has(k)){DC.SLK.add(k);DC.SLAMPS.push({x:p[0],y:p[1],c:2})}}   // lampioni dei piazzali: la loro luce è in duskTile
 fC(g,x+1,y+1.5,2.4,'rgba(0,0,0,.3)');fC(g,x,y,2.2,'#2b2e33');fC(g,x,y,1.2,'#fff3c4')};
// il punto (x,y) del tema cade su uno dei percorsi P (larghezza lw)? Serve a non mettere alberi o panchine sui vialetti
function stOn(g,P,x,y,lw){const t=g.getTransform(),px=t.a*x+t.c*y+t.e,py=t.b*x+t.d*y+t.f;g.lineWidth=lw;for(const p of P){p();if(g.isPointInStroke(px,py))return true}return false}

// ----- TEMI dei piazzali: ogni piazzale ne ha UNO, con i suoi dettagli (quale tema, dove e quanto grande: il piano del generatore; pesi e misure: GSLT in AGgenCat.js) -----
// A(g,w,h,H,Q) disegna il tema nell'area Q (w×h centrata nell'origine) · B(g,H,n) un dettaglio piccolo (circa 30 px) dello stesso tema, sparso nel resto del piazzale
const SLT=[
 {n:'parco',
  A(g,w,h,H,Q){g.fillStyle='#2c3a2a';rrect(g,-w/2-3,-h/2-3,w+6,h+6,12);g.fill();g.fillStyle='#4a8a40';rrect(g,-w/2,-h/2,w,h,10);g.fill();
   for(let i=0;i<10;i++)fE(g,(H(i,150)-.5)*w*.9,(H(i,151)-.5)*h*.9,10+H(i,152)*22,8+H(i,153)*16,'rgba(25,70,25,.22)',H(i,154)*3);
   const a1=(H(1,155)-.5)*h*.3,a2=(H(2,155)-.5)*h*.3,b1=(H(3,155)-.5)*w*.3,b2=(H(4,155)-.5)*w*.3,
    P1=()=>{g.beginPath();g.moveTo(-w/2,a1);g.bezierCurveTo(-w/6,-h*.3,w/6,h*.3,w/2,a2)},P2=()=>{g.beginPath();g.moveTo(b1,-h/2);g.bezierCurveTo(w*.25,-h/6,-w*.25,h/6,b2,h/2)},P=Math.min(w,h)>=170?[P1,P2]:[P1];
   g.lineCap='butt';for(const p of P){p();g.strokeStyle='#8a7d5c';g.lineWidth=12;g.stroke();g.strokeStyle='#cbbd92';g.lineWidth=9;g.stroke()}
   if(Q&&Q.pond){const[px,py]=Q.pond;fE(g,px,py,30,21,'#cbbd92',.4);fE(g,px,py,25,16,'#3a8db8',.4);fE(g,px-6,py-5,8,3,'rgba(255,255,255,.3)',.4)}   // laghetto (posto e acqua: gParkPond)
   let n=0;for(let y=-h/2+14;y<h/2-8;y+=24)for(let x=-w/2+14;x<w/2-8;x+=24){n++;if(H(n,156)<.42)continue;const px=x+(H(n,157)-.5)*12,py=y+(H(n,158)-.5)*12;if(stOn(g,P,px,py,30))continue;stTree(g,px,py,5+H(n,159)*5,n)}
   for(let i=0;i<4;i++){const px=(H(i,160)-.5)*w*.8,py=(H(i,161)-.5)*h*.8;if(stOn(g,P,px,py,30)&&!stOn(g,P,px,py,15)){V(g,'bench',px,py,H(i,162)*3,null,1.3);stLamp(g,px+9,py+7)}}
   g.strokeStyle='#2a5a2c';g.lineWidth=4;rrect(g,-w/2+2,-h/2+2,w-4,h-4,9);g.stroke()},
  B(g,H,n){stTree(g,0,0,6+H(n,163)*4,n)}},
 {n:'deposito',
  A(g,w,h,H){g.fillStyle='rgba(12,14,18,.3)';g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='#d9b300';g.lineWidth=2.5;g.strokeRect(-w/2+3,-h/2+3,w-6,h-6);
   const rows=Math.max(1,Math.floor((h-30)/34));for(let r=0;r<rows;r++){const y=-h/2+20+r*34;fR(g,-w/2+14,y-6,w*.62,12,'#2f3338');g.strokeStyle='#6b7280';g.lineWidth=1;g.strokeRect(-w/2+14,y-6,w*.62,12);
    for(let x=-w/2+20;x<-w/2+10+w*.62;x+=13){const k=H(r*40+x|0,170);if(k<.75)V(g,k<.4?'crate':'pallet',x,y,0,['#8a6a3a','#6e5232','#a08050'][(k*9|0)%3])}}
   for(let i=0;i<Math.max(2,Math.floor(w*h/9000));i++){const px=w/2-26-H(i,171)*w*.25,py=(H(i,172)-.5)*(h-40);V(g,H(i,173)<.5?'barrels':'crates',px,py,H(i,174)*3,H(i,175)<.5?'#c0392b':'#2e86c1',1.3)}
   V(g,'forklift',(H(9,176)-.5)*w*.4,h/2-16,H(9,177)<.5?0:Math.PI,'#e67e22',1.4)},
  B(g,H,n){V(g,H(n,178)<.5?'crates':'barrels',0,0,H(n,179)*3,'#8a6a3a',1.3)}},
 {n:'statue',
  A(g,w,h,H){const r=Math.min(w,h)/2-4;g.save();g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;g.lineTo(Math.cos(a)*r*1.04*w/Math.min(w,h),Math.sin(a)*r*1.04*h/Math.min(w,h))}g.closePath();
   g.fillStyle='#8c8a84';g.fill();g.clip();g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1;for(let k=1;k<r/14;k++){g.beginPath();g.arc(0,0,k*14,0,TAU);g.stroke()}g.beginPath();for(let i=0;i<16;i++){g.moveTo(0,0);g.lineTo(Math.cos(i*TAU/16)*w,Math.sin(i*TAU/16)*w)}g.stroke();g.restore();
   const k=(H(1,180)*5)|0;stStatue(g,0,0,clamp(r*.42,22,46),k,H(2,180)*TAU);
   const nc=H(3,180)<.5?4:2;for(let i=0;i<nc;i++){const a=(nc==4?i*TAU/4+Math.PI/4:i*Math.PI)+H(4,180),d=r*.72;stStatue(g,Math.cos(a)*d*w/Math.min(w,h)*.9,Math.sin(a)*d*h/Math.min(w,h)*.9,14,(k+1+i)%4,a)}
   for(let i=0;i<6;i++){const a=i*TAU/6+H(5,180),d=r*.45;V(g,'bench',Math.cos(a)*d,Math.sin(a)*d,a+Math.PI/2,null,1.2)}
   for(let i=0;i<4;i++){const a=i*TAU/4,d=r*.9;fC(g,Math.cos(a)*d,Math.sin(a)*d,5,'#2a2d32');stTree(g,Math.cos(a)*d,Math.sin(a)*d,4,i)}},
  B(g,H,n){stStatue(g,0,0,14,(H(n,181)*4)|0,H(n,182)*TAU)}},
 {n:'ambulanti',
  A(g,w,h,H){g.fillStyle='rgba(220,210,180,.14)';g.fillRect(-w/2,-h/2,w,h);const hz=w>=h,L=hz?w:h,D=hz?h:w,SC=['#e74c3c','#f1c40f','#2e86c1','#27ae60','#e67e22','#8e44ad','#16a085'];
   g.save();if(!hz)g.rotate(Math.PI/2);const n=Math.max(2,Math.floor((L-20)/30)),rows=D>=150?[-D/2+16,D/2-16]:[-D/2+16];
   for(const y of rows)for(let i=0;i<n;i++){const x=-L/2+18+i*((L-36)/Math.max(1,n-1));if(H(i*3+y|0,183)<.15)continue;stStall(g,x,y,y<0?0:Math.PI,SC[(H(i*7+y|0,184)*SC.length)|0],1.15)}
   for(let i=0;i<Math.floor(L*D/700);i++){const x=(H(i,185)-.5)*(L-20),y=(H(i,186)-.5)*(D-60);stPerson(g,x,y,H(i,187)*TAU,ST_PCOL[(H(i,188)*ST_PCOL.length)|0])}
   for(let i=0;i<2;i++){const x=(H(i,189)-.5)*L*.6;V(g,'parasol',x,0,0,SC[(H(i,190)*SC.length)|0],1.3);fR(g,x-5,6,10,6,'#7a7f86')}
   g.restore()},
  B(g,H,n){stStall(g,0,0,H(n,191)*3,['#e74c3c','#f1c40f','#2e86c1','#27ae60'][(H(n,192)*4)|0],1);stPerson(g,0,14,0,ST_PCOL[n%ST_PCOL.length])}},
 {n:'officina',
  A(g,w,h,H){const nb=clamp(Math.floor(w/56),1,5),bw=(w-16)/nb,ch=SLC;
   for(let i=0;i<nb;i++){const x=-w/2+8+bw*(i+.5),bh=Math.min(h-24,70);fR(g,x-bw/2+3,-bh/2,bw-6,bh,'#3c4046');g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;g.beginPath();for(let v=-bh/2+8;v<bh/2;v+=8){g.moveTo(x-bw/2+3,v);g.lineTo(x+bw/2-3,v)}g.stroke();
    fR(g,x-bw/2+3,-bh/2,bw-6,3,'#d9b300');for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]])fR(g,x+sx*(bw/2-9)-2,sy*(bh/2-8)-2,4,4,'#e6b422');
    const k=(H(i,193)*4)|0;if(H(i,194)<.85){if(ch=='mil'&&H(i,195)<.6)V(g,['jeep','apc','army'][(H(i,196)*3)|0],x,0,Math.PI/2,MIL_COL[i%MIL_COL.length],1.25);else stCarFix(g,x,0,Math.PI/2,CAR_COL[(H(i,197)*CAR_COL.length)|0],k)}
    if(H(i,198)<.5)V(g,'spark',x+6,8,0);if(H(i,199)<.6)V(g,'toolcart',x+bw/2-12,-bh/2+12,0,'#c0392b',1.2);if(H(i,200)<.5)stTires(g,x-bw/2+10,bh/2-10)}
   for(let i=0;i<3;i++)fE(g,(H(i,201)-.5)*w*.8,h/2-10,7+H(i,202)*6,3.5,'rgba(5,5,8,.25)',H(i,203))},
  B(g,H,n){if(H(n,204)<.5)stCarFix(g,0,0,0,CAR_COL[(H(n,205)*CAR_COL.length)|0],(H(n,206)*4)|0);else{V(g,'toolcart',0,0,0,'#c0392b',1.3);stTires(g,10,4)}}},
 {n:'viali',
  A(g,w,h,H){const hz=w>=h,L=hz?w:h,D=hz?h:w,pw=clamp(D*.34,26,60);g.save();if(!hz)g.rotate(Math.PI/2);
   fR(g,-L/2,-pw/2-3,L,pw+6,'#6d6a62');fR(g,-L/2,-pw/2,L,pw,'#a8a294');g.strokeStyle='rgba(0,0,0,.15)';g.lineWidth=1;g.beginPath();for(let x=-L/2;x<L/2;x+=14){g.moveTo(x,-pw/2);g.lineTo(x,pw/2)}g.stroke();
   fR(g,-L/2,-1.5,L,3,'#8a8476');
   const cross=D>=170&&H(1,207)<.6;if(cross){fR(g,-pw/2,-D/2,pw,D,'#a8a294');fR(g,-pw/2-3,-D/2,3,D,'#6d6a62');fR(g,pw/2,-D/2,3,D,'#6d6a62')}
   for(const sd of[-1,1]){const y=sd*(pw/2+12);let i=0;for(let x=-L/2+14;x<L/2-8;x+=28,i++){if(cross&&Math.abs(x)<pw/2+12)continue;g.strokeStyle='#2a2d32';g.lineWidth=2;g.strokeRect(x-7,y-7,14,14);stTree(g,x,y,7,i);
     if(i%2&&Math.abs(y)+20<D/2)V(g,'bench',x+14,sd*(pw/2+4),0,null,1.1);if(i%3==0)stLamp(g,x+14,sd*(pw/2-3))}}
   g.restore()},
  B(g,H,n){g.strokeStyle='#2a2d32';g.lineWidth=2;g.strokeRect(-8,-8,16,16);stTree(g,0,0,7,n)}},
 {n:'fontana',
  A(g,w,h,H){const r=Math.min(w,h)/2-3;fC(g,2,3,r,'rgba(0,0,0,.22)');fC(g,0,0,r,'#a9a396');g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1;for(let k=1;k<r/10;k++){g.beginPath();g.arc(0,0,k*10,0,TAU);g.stroke()}
   const fr=r*.42;fC(g,0,0,fr+5,'#d5d0c2');fC(g,0,0,fr,'#2f87b0');g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;for(let k=1;k<4;k++){g.beginPath();g.arc(0,0,fr*k/4,0,TAU);g.stroke()}
   fC(g,0,0,fr*.28,'#d5d0c2');fC(g,0,0,fr*.16,'#e9f7ff');g.strokeStyle='rgba(230,250,255,.7)';g.lineWidth=1.2;g.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10;g.moveTo(Math.cos(a)*fr*.18,Math.sin(a)*fr*.18);g.lineTo(Math.cos(a)*fr*.55,Math.sin(a)*fr*.55)}g.stroke();
   for(let i=0;i<8;i++){const a=i*TAU/8+H(1,208),d=fr+18;if(i%2)V(g,'bench',Math.cos(a)*d,Math.sin(a)*d,a+Math.PI/2,null,1.2);else{fC(g,Math.cos(a)*d,Math.sin(a)*d,7,'#3e6b3a');for(let k=0;k<5;k++)fC(g,Math.cos(a)*d+(H(i*5+k,209)-.5)*9,Math.sin(a)*d+(H(i*5+k,210)-.5)*9,1.4,['#ff7ad1','#ffd24a','#ffffff'][k%3])}}
   for(let i=0;i<Math.floor(r/6);i++){const a=H(i,211)*TAU,d=fr+30+H(i,212)*(r-fr-36);stPerson(g,Math.cos(a)*d,Math.sin(a)*d,H(i,213)*TAU,ST_PCOL[(H(i,214)*ST_PCOL.length)|0])}},
  B(g,H,n){fC(g,0,0,8,'#5a5a56');fC(g,0,0,6,'#3e6b3a');for(let k=0;k<4;k++)fC(g,(H(n*4+k,215)-.5)*8,(H(n*4+k,216)-.5)*8,1.3,['#ff7ad1','#ffd24a'][k&1])}},
 {n:'parcheggio',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'rgba(10,12,15,.3)');const bw=17,bd=34,ai=34;g.strokeStyle='rgba(235,235,235,.75)';g.lineWidth=1.5;g.strokeRect(-w/2+2,-h/2+2,w-4,h-4);
   let n=0;for(let y0=-h/2+6;y0+bd<=h/2-4;y0+=bd*2+ai)for(const yb of[y0,y0+bd+ai]){if(yb+bd>h/2-4)continue;g.beginPath();for(let x=-w/2+6;x<=w/2-6;x+=bw){g.moveTo(x,yb);g.lineTo(x,yb+bd)}g.moveTo(-w/2+6,yb+(yb==y0?bd:0));g.lineTo(w/2-6,yb+(yb==y0?bd:0));g.stroke();
    for(let x=-w/2+6;x+bw<=w/2-6;x+=bw,n++)if(H(n,217)<.62)car(g,x+bw/2,yb+bd/2,Math.PI/2+(H(n,218)-.5)*.12,CAR_COL[(H(n,219)*CAR_COL.length)|0],bd-8,bw-5)}
   g.fillStyle='rgba(235,235,235,.5)';for(let y=-h/2+6+bd+ai/2;y<h/2;y+=bd*2+ai){g.beginPath();g.moveTo(-10,y-3);g.lineTo(6,y-3);g.lineTo(6,y-7);g.lineTo(14,y);g.lineTo(6,y+7);g.lineTo(6,y+3);g.lineTo(-10,y+3);g.closePath();g.fill()}
   fR(g,w/2-14,-h/2+6,8,6,'#2c3e50');fR(g,w/2-13,-h/2+7,3,2,'#7dff8a')},
  B(g,H,n){g.strokeStyle='rgba(235,235,235,.7)';g.lineWidth=1.2;g.strokeRect(-9,-16,18,32);if(H(n,220)<.7)car(g,0,0,Math.PI/2,CAR_COL[(H(n,221)*CAR_COL.length)|0],26,12)}},
 {n:'cantiere',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'#6e5a40');for(let i=0;i<20;i++)fE(g,(H(i,222)-.5)*w,(H(i,223)-.5)*h,4+H(i,224)*14,3+H(i,225)*9,i%2?'rgba(40,30,20,.25)':'rgba(170,140,100,.2)',H(i,226)*3);
   const fw=w*.45,fh=h*.45,fx=-w*.15,fy=-h*.12;fR(g,fx-fw/2,fy-fh/2,fw,fh,'#8b8a84');g.strokeStyle='rgba(120,60,40,.75)';g.lineWidth=1;g.beginPath();for(let x=fx-fw/2+4;x<fx+fw/2;x+=7){g.moveTo(x,fy-fh/2);g.lineTo(x,fy+fh/2)}for(let y=fy-fh/2+4;y<fy+fh/2;y+=7){g.moveTo(fx-fw/2,y);g.lineTo(fx+fw/2,y)}g.stroke();
   g.strokeStyle='#d9b300';g.lineWidth=2;g.strokeRect(fx-fw/2-4,fy-fh/2-4,fw+8,fh+8);
   for(let i=0;i<2;i++){const x=w/2-24-i*30,y=h/2-22;const gr=g.createRadialGradient(x-3,y-3,1,x,y,14);gr.addColorStop(0,'#e2c78a');gr.addColorStop(1,'#9a7d4a');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,15,11,H(i,227),0,TAU);g.fill()}
   V(g,'mixer',w/2-30,-h/2+18,Math.PI,'#e67e22',1.3);if(w*h>22000)V(g,'excav',-w/2+26,h/2-24,H(1,228)*3,'#f1c40f',1.4,{arm:.6});
   for(let x=-w/2+8;x<w/2;x+=14)V(g,'cone',x,h/2-5,0);for(let i=0;i<3;i++)fR(g,-w/2+8+i*7,-h/2+8,5,9,'#2e86c1');
   for(let k=0;k<4;k++)fR(g,fx+fw/2+10,fy-14+k*4,24,2.4,'#b58a52')},
  B(g,H,n){V(g,'cone',-6,0,0);V(g,'cone',6,0,0);fE(g,0,10,10,7,'#c9ad72',0)}},
 {n:'container',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'rgba(10,12,16,.28)');const L=46,Wd=15,cols=Math.max(1,Math.floor((w-20)/(L+12))),rows=Math.max(1,Math.floor((h-20)/(Wd*2+16)));
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)for(let k=0;k<2;k++){if(H(r*31+c*7+k,229)<.2||H(r*17+c*5,234)<.14||H(r*7+((c/3)|0),236)<.1)continue;const x=-w/2+10+L/2+c*(L+12)+(H(r,235)-.5)*14,y=-h/2+10+Wd/2+r*(Wd*2+16)+k*Wd;
    stCont(g,x,y,L,Wd-1,CONT_COL[(H(r*31+c*7+k,230)*CONT_COL.length)|0],0)}
   g.strokeStyle='#9aa1a9';g.lineWidth=2;g.beginPath();g.moveTo(-w/2+4,-h/2+4);g.lineTo(-w/2+4,h/2-4);g.moveTo(w/2-4,-h/2+4);g.lineTo(w/2-4,h/2-4);g.stroke();
   const gx=(H(1,231)-.5)*w*.6;fR(g,gx-3,-h/2+2,6,h-4,'rgba(230,180,34,.8)');fR(g,gx-8,-h/2+2,16,8,'#e6b422');fR(g,gx-8,h/2-10,16,8,'#e6b422')},
  B(g,H,n){stCont(g,0,0,38,13,CONT_COL[(H(n,232)*CONT_COL.length)|0],0)}},
 {n:'antenne',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'#22262c');g.strokeStyle='rgba(60,235,255,.7)';g.lineWidth=2;g.strokeRect(-w/2+3,-h/2+3,w-6,h-6);g.strokeStyle='rgba(255,80,200,.45)';g.lineWidth=1;g.strokeRect(-w/2+7,-h/2+7,w-14,h-14);
   const nd=w*h>24000?3:2;for(let i=0;i<nd;i++){const x=-w/2+30+i*((w-60)/Math.max(1,nd-1)),y=-h/2+30,r=clamp(Math.min(w,h)*.16,12,24);fC(g,x+3,y+4,r,'rgba(0,0,0,.4)');
    const gr=g.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);gr.addColorStop(0,'#eef2f5');gr.addColorStop(1,'#8f9aa4');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.strokeStyle='#4d565f';g.lineWidth=1.2;g.stroke();
    const a=H(i,233)*TAU;sL(g,[[x,y],[x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9]],'#3a4048',1.4);fC(g,x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9,2,'#c0392b')}
   for(let x=-w/2+14;x<w/2-14;x+=16){fR(g,x,h/2-24,12,16,'#2f353c');g.strokeStyle='#59626c';g.lineWidth=.8;g.strokeRect(x,h/2-24,12,16);for(let k=0;k<3;k++)fC(g,x+3+k*3,h/2-20,.9,['#5cf2ff','#7dff8a','#ff5a7a'][(k+(x|0))%3])}
   g.strokeStyle='rgba(20,22,26,.9)';g.lineWidth=3;g.beginPath();g.moveTo(-w/2+30,-h/2+30);g.lineTo(-w/2+30,h/2-24);g.moveTo(0,-h/2+30);g.lineTo(0,h/2-24);g.stroke();
   const mx=w/2-20,my=0;fR(g,mx-7,my-7,14,14,'rgba(0,0,0,.35)');g.strokeStyle='#9aa1a9';g.lineWidth=1.3;g.strokeRect(mx-8,my-8,16,16);g.beginPath();g.moveTo(mx-8,my-8);g.lineTo(mx+8,my+8);g.moveTo(mx+8,my-8);g.lineTo(mx-8,my+8);g.stroke();fC(g,mx,my,2,'#ff3b3b')},
  B(g,H,n){V(g,'dish',0,0,H(n,234)*TAU,null,1.8)}},
 {n:'cisterne',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'rgba(10,12,16,.25)');g.strokeStyle='#8d949c';g.lineWidth=4;g.strokeRect(-w/2+4,-h/2+4,w-8,h-8);g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;g.strokeRect(-w/2+6,-h/2+6,w-12,h-12);
   const r=clamp(Math.min(w,h)*.2,14,34),nx=Math.max(1,Math.floor((w-16)/(2*r+14))),ny=Math.max(1,Math.floor((h-16)/(2*r+14))),cs=[];
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)cs.push([-w/2+8+(w-16)*(i+.5)/nx,-h/2+8+(h-16)*(j+.5)/ny]);
   g.lineCap='round';for(let i=0;i<cs.length-1;i++){sL(g,[cs[i],[cs[i+1][0],cs[i][1]],cs[i+1]],'rgba(0,0,0,.3)',6);sL(g,[cs[i],[cs[i+1][0],cs[i][1]],cs[i+1]],'#59616a',4)}g.lineCap='butt';
   const C=['#cfd5da','#b8bfc6','#e8e8e8','#d4ac0d','#c0392b'];for(const[i,c]of cs.entries())stTank(g,c[0],c[1],r,C[(H(i,235)*C.length)|0])},
  B(g,H,n){stTank(g,0,0,10,['#cfd5da','#d4ac0d'][n&1])}},
 {n:'sport',
  A(g,w,h,H){const k=(H(1,236)*3)|0,cw=w-16,chh=h-16;fR(g,-w/2,-h/2,w,h,'#2d5a3a');fR(g,-cw/2,-chh/2,cw,chh,['#b5523b','#3d7a4a','#2f6c8f'][k]);
   g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2;g.strokeRect(-cw/2+4,-chh/2+4,cw-8,chh-8);g.beginPath();if(cw>=chh){g.moveTo(0,-chh/2+4);g.lineTo(0,chh/2-4)}else{g.moveTo(-cw/2+4,0);g.lineTo(cw/2-4,0)}g.stroke();
   g.beginPath();g.arc(0,0,Math.min(cw,chh)*.15,0,TAU);g.stroke();
   if(k==0){for(const s of[-1,1]){const x=s*(cw/2-4);g.beginPath();g.arc(x,0,chh*.3,s<0?-Math.PI/2:Math.PI/2,s<0?Math.PI/2:Math.PI*1.5);g.stroke();fC(g,x-s*6,0,3,'#ff7a1a')}}
   else if(k==1){for(const s of[-1,1])g.strokeRect(s>0?cw/2-4-cw*.14:-cw/2+4,-chh*.22,cw*.14,chh*.44)}
   else{g.lineWidth=1.5;g.beginPath();g.moveTo(-cw/2+4,-chh*.3);g.lineTo(cw/2-4,-chh*.3);g.moveTo(-cw/2+4,chh*.3);g.lineTo(cw/2-4,chh*.3);g.stroke();sL(g,[[0,-chh/2-2],[0,chh/2+2]],'#ddd',2.5)}
   for(let i=0;i<Math.floor(w/40);i++)V(g,'bench',-w/2+20+i*40,-h/2+4,0,null,1.2)},
  B(g,H,n){V(g,'bench',0,0,0,null,1.4);fC(g,10,6,3,'#ff7a1a')}},
 {n:'checkpoint',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'rgba(70,74,60,.35)');
   const bx=(H(1,237)-.5)*w*.3,by=(H(2,237)-.5)*h*.3,br=clamp(Math.min(w,h)*.16,12,26);g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;g.lineTo(bx+Math.cos(a)*br,by+Math.sin(a)*br)}g.closePath();g.fillStyle='rgba(0,0,0,.35)';g.save();g.translate(3,4);g.fill();g.restore();g.fillStyle='#7d8072';g.fill();g.strokeStyle='#3e4136';g.lineWidth=2;g.stroke();
   fR(g,bx-br*.6,by-2,br*1.2,4,'#1c1e1a');
   for(const s of[-1,1])V(g,'sandbags',bx+s*(br+14),by,Math.PI/2,null,1.4,{n:7,w:br*1.6,bend:6});
   for(let x=-w/2+10;x<w/2-10;x+=15){fR(g,x,h/2-12,12,6,'#c9c4b8');fR(g,x+4,h/2-12,4,6,'#c0392b')}
   V(g,'boom',-w/2+12,-h/2+14,0,null,1.4);V(g,'booth',-w/2+12,-h/2+28,0,'#556b2f',1.3);V(g,'tent',w/2-22,-h/2+20,0,'#556b2f',1.5);
   for(let i=0;i<3;i++)V(g,'crate',w/2-16-i*10,h/2-28,0,'#4a5d23',1.2)},
  B(g,H,n){V(g,'sandbags',0,0,H(n,238)*3,null,1.3,{n:6,w:24,bend:5})}},
 {n:'eliporto',
  A(g,w,h,H){const r=Math.min(w,h)*.42;fR(g,-w/2,-h/2,w,h,'rgba(20,22,26,.35)');fC(g,0,0,r+5,'#2a2d33');g.strokeStyle='#e6b422';g.lineWidth=3;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
   g.strokeStyle='#fff';g.lineWidth=Math.max(3,r*.08);g.beginPath();g.moveTo(-r*.35,-r*.45);g.lineTo(-r*.35,r*.45);g.moveTo(r*.35,-r*.45);g.lineTo(r*.35,r*.45);g.moveTo(-r*.35,0);g.lineTo(r*.35,0);g.stroke();
   for(let i=0;i<10;i++){const t=i*TAU/10;fC(g,Math.cos(t)*(r+9),Math.sin(t)*(r+9),2,i%2?'#ffd23f':'#5cf2ff')}
   const sx=w/2-14,sy=-h/2+14;sL(g,[[sx,sy],[sx-12,sy+5]],'#ff7a1a',4);V(g,'barrels',-w/2+16,h/2-14,0,'#c0392b',1.2);V(g,'gen',w/2-16,h/2-14,0,'#f1c40f',1.2)},
  B(g,H,n){V(g,'barrels',0,0,0,'#c0392b',1.3)}},
 {n:'dehors',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'rgba(200,170,130,.16)');const C=['#e74c3c','#f1c40f','#2e86c1','#27ae60','#ecf0f1','#e67e22'],c0=C[(H(1,239)*C.length)|0];
   for(let x=-w/2+6;x<w/2;x+=14){fC(g,x,-h/2+5,4.5,'#3e6b3a');fC(g,x,h/2-5,4.5,'#3e6b3a')}
   V(g,'booth',-w/2+16,0,0,'#6b7580',1.6);
   let n=0;for(let y=-h/2+24;y<h/2-18;y+=28)for(let x=-w/2+42;x<w/2-14;x+=30){n++;if(H(n,240)<.15)continue;V(g,'table',x,y,0,null,1.2);V(g,'parasol',x,y,0,H(n,241)<.7?c0:C[(H(n,242)*C.length)|0],1.25);if(H(n,243)<.6)stPerson(g,x+10,y+5,Math.PI,ST_PCOL[n%ST_PCOL.length])}},
  B(g,H,n){V(g,'table',0,0,0,null,1.2);V(g,'parasol',0,0,0,['#e74c3c','#f1c40f','#2e86c1'][n%3],1.25)}},
 {n:'orti',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'#5a4a34');const pw=Math.max(40,(w-30)/Math.max(1,Math.floor((w-10)/70))),ph=Math.max(36,(h-20)/Math.max(1,Math.floor((h-10)/60)));let n=0;
   for(let y=-h/2+8;y+ph<=h/2-6;y+=ph+8)for(let x=-w/2+8;x+pw<=w/2-6;x+=pw+8){n++;if(n==2&&w*h>20000){fR(g,x+2,y+3,pw,ph,'rgba(0,0,0,.25)');fR(g,x,y,pw,ph,'rgba(225,240,235,.55)');g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1;g.beginPath();for(let u=x;u<=x+pw;u+=8){g.moveTo(u,y);g.lineTo(u,y+ph)}g.stroke();g.strokeRect(x,y,pw,ph);continue}
    fR(g,x,y,pw,ph,'#6e5536');const hz=H(n,244)<.5,col=['#4d8c3a','#7aa83f','#3f7a35','#9a8a3a'][(H(n,245)*4)|0];g.strokeStyle=col;g.lineWidth=3;g.beginPath();if(hz)for(let v=y+5;v<y+ph-2;v+=7){g.moveTo(x+3,v);g.lineTo(x+pw-3,v)}else for(let u=x+5;u<x+pw-2;u+=7){g.moveTo(u,y+3);g.lineTo(u,y+ph-3)}g.stroke()}
   fC(g,w/2-14,-h/2+14,8,'#2e6f9e');g.strokeStyle='#1c3f5a';g.lineWidth=1.5;g.beginPath();g.arc(w/2-14,-h/2+14,8,0,TAU);g.stroke();V(g,'crate',-w/2+14,h/2-12,.3,'#6e5232',1.2)},
  B(g,H,n){fR(g,-12,-8,24,16,'#6e5536');g.strokeStyle='#4d8c3a';g.lineWidth=2.5;g.beginPath();for(let v=-5;v<8;v+=5){g.moveTo(-10,v);g.lineTo(10,v)}g.stroke()}},
 {n:'rottami',
  A(g,w,h,H){fR(g,-w/2,-h/2,w,h,'rgba(60,50,40,.4)');for(let i=0;i<Math.max(2,Math.floor(w*h/7000));i++){const x=(H(i,246)-.5)*(w-30),y=(H(i,247)-.5)*(h-30),r=12+H(i,248)*14;
    g.beginPath();for(let k=0;k<8;k++){const a=k*TAU/8,d=r*(.6+H(i*8+k,249)*.5);g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}g.closePath();g.fillStyle='#3d3833';g.fill();V(g,'debris',x,y,0,null,1,{s:i+3})}
   for(let i=0;i<3;i++)V(g,'carwreck',(H(i,250)-.5)*w*.7,(H(i,251)-.5)*h*.7,H(i,252)*TAU,CAR_COL[(H(i,253)*CAR_COL.length)|0],1.1);
   stTires(g,w/2-20,h/2-16);stTires(g,-w/2+14,-h/2+14);const mx=(H(9,254)-.5)*w*.4;fC(g,mx,0,9,'#3a3d42');fC(g,mx,0,6,'#6b7078')},
  B(g,H,n){V(g,'debris',0,0,0,null,1,{s:n})}},
 {n:'solare',
  A(g,w,h,H){const pw=34,ph=16;for(let y=-h/2+6;y+ph<=h/2-4;y+=ph+9)for(let x=-w/2+6;x+pw<=w/2-4;x+=pw+5)stPanel(g,x,y,pw,ph);fR(g,w/2-14,-h/2+4,10,8,'#59616a');fR(g,w/2-13,-h/2+5,3,2,'#7dff8a')},
  B(g,H,n){stPanel(g,-14,-8,28,14)}},
 {n:'banchine',
  A(g,w,h,H){const L=w-10,n2=Math.max(2,Math.floor(L/40));slabHatch(g,-L/2,-h/2+4,L,10,'#d9b300');g.strokeStyle='rgba(235,235,235,.6)';g.lineWidth=2;g.beginPath();
   for(let i=0;i<=n2;i++){const u=-L/2+i*L/n2;g.moveTo(u,-h/2+14);g.lineTo(u,-h/2+14+Math.min(60,h*.5))}g.stroke();
   for(let i=0;i<n2;i++)if(H(i,255)<.65){const u=-L/2+(i+.5)*L/n2;V(g,H(i,256)<.5?'hauler':'tanker',u,-h/2+14+24,Math.PI/2,IND_COL[(H(i,257)*IND_COL.length)|0],1.15)}
   for(let i=0;i<Math.floor(L/26);i++)if(H(i,258)<.5)V(g,'pallet',-L/2+12+i*26,h/2-14,0,'#cfc8b8',1.2)},
  B(g,H,n){V(g,'pallet',0,0,0,'#cfc8b8',1.3);V(g,'forklift',14,0,Math.PI,'#e67e22',1.2)}}];
const SLT_N={};for(const T of SLT)SLT_N[T.n]=T;let SLC='';   // temi per nome (il piano li chiama così) · SLC: carattere del piazzale che si sta disegnando
// corsia disegnata a terra lungo il percorso tracciato da path(), senza mezzeria: asfalto scuro con cordolo (anche i vialetti dei temi senza mezzi, solo più stretti)
function slabLanes(g,path,rw){g.lineJoin='round';g.lineCap='butt';
 for(const[wd,col]of[[rw+9,'rgba(0,0,0,.3)'],[rw+5,'#646a72'],[rw,'#1f2227']]){g.strokeStyle=col;g.lineWidth=wd;path();g.stroke()}}
// acqua lungo un percorso (canale) o in un rettangolo (vasca): bordo in cemento, acqua, increspature continue
function slabWater(g,path,cw){g.lineJoin='round';g.lineCap='round';for(const[wd,col]of[[cw+9,'rgba(0,0,0,.3)'],[cw+5,'#8a8f96'],[cw,'#2c6f86'],[cw*.45,'#2f7a93']]){g.strokeStyle=col;g.lineWidth=wd;path();g.stroke()}
 g.lineCap='butt'}
function slabPool(g,x,y,w,h,H){fR(g,x-w/2-5,y-h/2-5,w+10,h+10,'rgba(0,0,0,.28)');fR(g,x-w/2-4,y-h/2-4,w+8,h+8,'#9a958a');fR(g,x-w/2,y-h/2,w,h,'#2c6f86');
 fR(g,x-w/2+3,y-h/2+3,w-6,h-6,'#2f7a93');g.strokeStyle='rgba(200,235,245,.32)';g.lineWidth=1;g.beginPath();
 for(let i=0;i<5;i++){const px=x+(H(i,92)-.5)*w*.8,py=y+(H(i,93)-.5)*h*.6;g.moveTo(px-6,py);g.quadraticCurveTo(px,py-2,px+6,py)}g.stroke();
 const hz=w>=h,n=Math.max(1,Math.floor((hz?w:h)/60));for(let i=0;i<n;i++){const t=(i+.5)/n-.5,px=hz?x+t*w:x,py=hz?y:y+t*h;fC(g,px,py,3.2,'#b8b3a6');fC(g,px,py,1.6,'rgba(235,250,255,.9)')}
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.strokeRect(x-w/2-4,y-h/2-4,w+8,h+8)}
// ===== ACQUA SUI PIAZZALI: canali, vasche, fontane e laghetti li registra il generatore in M.swat (gDecor, AGgen.js; slabWet li legge) =====
// punto del disegno (trasformazioni comprese) → mondo: per le luci dei lampioni disegnati (stLamp)
const cvPt=(g,x,y)=>{const t=g.getTransform();return[(t.a*x+t.c*y+t.e)/DC.S+DC.x0,(t.b*x+t.d*y+t.f)/DC.S+DC.y0]};
// stradine, canali, vasca e passerelle: geometria nel piano (f.dp.ln, gSlabGeo in AGgen.js)

// piazzale "morbido" (edifici, siti): base con alone, texture del suo carattere (a volte con cornice), stradine, canali o vasche, cordolo
// i disegni del tema e i dettagli li fa slabTop, DOPO le strade
function slabSoft(g,f){
 const w=f.w,h=f.h,sd=((f.x|0)*13+(f.y|0)*7)|0,H=(i,k)=>hs(i,sd,DC.seed+k),T=f.col||['#454a53','#33373e'],D=f.dp||{},G=D.ln;
 g.save();g.shadowColor=T[0];g.shadowBlur=28;g.fillStyle=T[0];g.fillRect(-w/2,-h/2,w,h);g.restore();
 g.save();g.beginPath();g.rect(-w/2,-h/2,w,h);g.clip();
 slabFill(g,f,T[0],w,h);
 if(G){const path=L=>()=>{g.beginPath();for(const q of L){q.p.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(q.c)g.closePath()}};
  if(G.L.length)slabLanes(g,path(G.L),G.rw);
  for(const q of G.W)slabWater(g,path([q]),q.w);
  if(G.pool)slabPool(g,G.pool.x,G.pool.y,G.pool.w,G.pool.h,H);
  for(const[x,y,an,L]of G.br){g.save();g.translate(x,y);g.rotate(an+Math.PI/2);fR(g,-L/2+2,-5,L,11,'rgba(0,0,0,.3)');fR(g,-L/2,-6,L,12,'#8a8f96');g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;g.strokeRect(-L/2,-6,L,12);
   g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();for(let u=-L/2+3;u<L/2;u+=3){g.moveTo(u,-6);g.lineTo(u,6)}g.stroke();fR(g,-L/2,-7,L,1.5,'#4a4e55');fR(g,-L/2,5.5,L,1.5,'#4a4e55');g.restore()}}
 // bordo: cordolo chiaro, paletti (1) o siepe (2) sui lati scelti dal piano
 g.strokeStyle='rgba(150,155,165,.35)';g.lineWidth=3;g.strokeRect(-w/2+1.5,-h/2+1.5,w-3,h-3);
 for(let sdI=0;sdI<4;sdI++){const v=D.bd?D.bd[sdI]:0;if(!v)continue;const hor=sdI<2,L=hor?w:h,o=(sdI%2?1:-1)*((hor?h:w)/2-7);
  for(let u=-L/2+14;u<L/2-10;u+=v==1?22:16){const px=hor?u:o,py=hor?o:u;if(v==1){g.fillStyle='#d8dde3';g.fillRect(px-1.5,py-1.5,3,3)}else{g.fillStyle='#2d5a30';g.beginPath();g.arc(px,py,5.5,0,TAU);g.fill()}}}
 g.restore()}

// ----- ARREDI dei piazzali, oltre al tema: piccoli elementi coerenti con la zona (quali e dove: il piano; pesi: GSLD e GDECK in AGgenCat.js) -----
const SLD=[
 {n:'vasca',d(g,H,n){slabPool(g,0,0,34,18,(i,k)=>H(n*7+i,k))}},
 {n:'bacino',d(g,H,n){fR(g,-19,-13,40,28,'rgba(0,0,0,.3)');fR(g,-20,-14,40,28,'#7d838b');fR(g,-16,-10,32,20,'#1f4f5e');g.strokeStyle='rgba(180,220,230,.25)';g.lineWidth=1;g.beginPath();for(let x=-14;x<16;x+=4){g.moveTo(x,-10);g.lineTo(x,10)}g.stroke();fR(g,-20,-1.5,40,3,'#9aa1a9')}},
 {n:'laghetto',d(g,H,n){fE(g,1,2,20,13,'rgba(0,0,0,.25)',0);fE(g,0,0,19,12,'#8a8578',0);fE(g,0,0,16,9.5,'#2c6f86',0);fE(g,-4,-2,6,2,'rgba(220,245,255,.3)',0);
  g.strokeStyle='#5f7f3a';g.lineWidth=1.2;g.beginPath();for(let i=0;i<7;i++){const t=H(n*7+i,94)*TAU,x=Math.cos(t)*17,y=Math.sin(t)*10.5;g.moveTo(x,y);g.lineTo(x+(H(n*7+i,95)-.5)*3,y-5)}g.stroke();fC(g,5,2,2.4,'#4f9a4a')}},
 {n:'fioriera',d(g,H,n){const C=['#ff7ad1','#ffd24a','#ffffff','#ff6a5a','#b48cff'];fR(g,-13,-5,28,12,'rgba(0,0,0,.3)');fR(g,-14,-6,28,12,'#6b6e75');fR(g,-12,-4,24,8,'#3e6b3a');for(let k=0;k<8;k++)fC(g,-10+k*3,(H(n*8+k,96)-.5)*5,1.4,C[(H(n*8+k,97)*C.length)|0])}},
 {n:'tombino',d(g,H,n){fC(g,0,0,6,'#2a2d31');fC(g,0,0,5,'#454950');g.strokeStyle='#2a2d31';g.lineWidth=1;g.beginPath();for(let k=-3;k<=3;k+=2){g.moveTo(-4,k);g.lineTo(4,k)}g.stroke()}},
 {n:'griglie',d(g,H,n){for(const x of[-10,6]){fR(g,x,-6,10,12,'#24272b');g.strokeStyle='#5a6068';g.lineWidth=1;g.strokeRect(x,-6,10,12);g.beginPath();for(let v=-4;v<6;v+=2.5){g.moveTo(x+1,v);g.lineTo(x+9,v)}g.stroke()}}},
 {n:'panchine',d(g,H,n){V(g,'bench',-8,0,0,null,1.2);fC(g,8,0,3.2,'#3a3e44');fC(g,8,0,2,'#22252a');stLamp(g,0,-10)}},
 {n:'ricarica',d(g,H,n){for(const x of[-7,7]){fR(g,x-3,-5,6,10,'#2f353c');fR(g,x-2,-3.5,4,3,'#5cf2ff');fC(g,x,3,1,'#7dff8a')}fR(g,-14,7,28,2,'#e6b422')}},
 {n:'bici',d(g,H,n){g.strokeStyle='#9aa1a9';g.lineWidth=1.2;g.beginPath();g.moveTo(-14,0);g.lineTo(14,0);g.stroke();for(let x=-10;x<=10;x+=5){if(H(n*5+x,98)<.35)continue;g.strokeStyle=ST_PCOL[((H(n*5+x,99)*ST_PCOL.length)|0)];g.lineWidth=1.6;g.beginPath();g.moveTo(x,-7);g.lineTo(x,7);g.stroke();fC(g,x,-6,1.6,'#111');fC(g,x,6,1.6,'#111')}}},
 {n:'quadro',d(g,H,n){fR(g,-8,-5,18,12,'rgba(0,0,0,.3)');fR(g,-9,-6,18,12,'#5d6670');g.strokeStyle='#2c3036';g.lineWidth=1;g.strokeRect(-9,-6,18,12);fR(g,-7,-4,6,3,'#e6b422');fC(g,5,-2,1,'#ff3b3b');fC(g,5,2,1,'#7dff8a');sL(g,[[0,6],[0,14]],'#1c1e22',2)}},
 {n:'paletti',d(g,H,n){for(let x=-15;x<=15;x+=6){fC(g,x+1,1.5,2.2,'rgba(0,0,0,.3)');fC(g,x,0,2.2,'#c9ccd1');fC(g,x,0,1,'#e6b422')}}},
 {n:'bidoni',d(g,H,n){V(g,'barrels',0,0,H(n,100)*3,['#2e6f3e','#c0392b','#2e86c1','#59616a'][(H(n,101)*4)|0],1.15)}},
 {n:'lampioni',d(g,H,n){stLamp(g,-10,0);stLamp(g,10,0);fC(g,0,0,9,'rgba(255,240,190,.08)')}},
 {n:'aiuola',d(g,H,n){fC(g,0,0,11,'#6b6e75');fC(g,0,0,9.5,'#3e6b3a');stTree(g,0,0,5.5,n)}}];
const SLD_N={};for(const D of SLD)SLD_N[D.n]=D;
// pezzi del filare sul bordo dei piazzali (k nel piano: tree, lamp, planter, bollard; q indice del pezzo)
const SLE={tree(g,q,H){fC(g,0,0,7.5,'#5e6168');fC(g,0,0,6.3,'#3e6b3a');stTree(g,0,0,5+H(q,61)*1.5,q)},
 lamp(g){stLamp(g,0,0)},
 planter(g,q,H){fR(g,-7,-4,14,8,'#6b6e75');fR(g,-5.5,-2.5,11,5,'#3e6b3a');for(let j=0;j<3;j++)fC(g,-3+j*3,0,1.3,['#ff7ad1','#ffd24a','#ffffff'][(H(q*3+j,62)*3)|0])},
 bollard(g){fC(g,1,1.5,2.4,'rgba(0,0,0,.3)');fC(g,0,0,2.4,'#c9ccd1');fC(g,0,0,1.1,'#e6b422')}};
// oggetti del piazzale, dal piano f.dp (gSlabFill in AGgen.js): le aree del tema, il filare sul bordo, i dettagli del tema, gli arredi. DOPO le strade, quindi sopra
function slabTop(g,f){const D=f.dp;if(!D||!D.th)return;const w=f.w,h=f.h,sd=((f.x|0)*13+(f.y|0)*7)|0,H=(i,k)=>hs(i,sd,DC.seed+k),T=SLT_N[D.th];if(!T)return;
 g.save();g.beginPath();g.rect(-w/2,-h/2,w,h);g.clip();g.lineCap='butt';g.lineJoin='miter';SLC=D.ch;
 (D.A||[]).forEach((Q,j)=>{g.save();g.translate(Q.x,Q.y);try{T.A(g,Q.w,Q.h,(i,k)=>H(i+j*97,k+j*11),Q)}catch(e){slabTop.w||console.warn('Tema del piazzale non disegnabile',T.n,e);slabTop.w=1}g.restore()});
 for(const q of D.it){g.save();g.translate(q.x,q.y);
  try{if(q.t=='e')SLE[q.k]&&SLE[q.k](g,q.q,H);else{g.rotate(q.r||0);if(q.t=='b')T.B(g,H,q.n);else if(SLD_N[q.d]){if(q.sc>1)g.scale(q.sc,q.sc);SLD_N[q.d].d(g,H,q.n)}}}catch(e){}
  g.restore()}
 g.restore()}
function pSlabTop(g,x0,y0){const a=DC.FI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const f of a){if(f.k!=='slab'||!f.dp||!f.dp.th)continue;g.save();g.translate(f.x,f.y);g.rotate(f.a||0);
  try{slabTop(g,f)}catch(e){pSlabTop.w||console.warn('Oggetti del piazzale non disegnabili',e);pSlabTop.w=1}g.restore()}}

// ===== DISLIVELLI IN CITTÀ: muri di contenimento =====
// Le quote naturali hanno la loro scarpata (pLevels), ma sotto i piazzali non si vedrebbe: qui, SOPRA i piazzali (e sotto strade, mezzi e oggetti),
// la linea di quota diventa un muro di contenimento: ombra sul lato basso, parete di cemento liscia, bordo chiaro e ringhiera sul lato alto.
// Le terrazze artificiali dei quartieri (M.plats, AGmap.js) hanno muri dritti, disegnati ovunque; quelle naturali solo dentro i piazzali.
// il punto è vicino (entro mg) a una terrazza artificiale? (lì la scarpata naturale non si disegna: il muro dritto prende il suo posto)
function platNear(x,y,mg){const L=M.plats;if(!L||!L.length)return false;for(const p of L){const dx=x-p.x,dy=y-p.y;if(dx*dx+dy*dy>(p.R+mg)*(p.R+mg))continue;const u=dx*p.c+dy*p.s,v=-dx*p.s+dy*p.c;
  for(const r of p.rects)if(u>r[0]-mg&&u<r[2]+mg&&v>r[1]-mg&&v<r[3]+mg)return true}return false}
// muro su un elenco di tratti [x1,y1,x2,y2,nx,ny] (n = verso il lato BASSO)
// muro dei dislivelli in città: parete grigia uniforme spessa LVW_T (il doppio di prima) dalla linea verso il lato basso; copertina e ringhiera sul bordo alto (sulla linea),
// ombra e contrafforti quadrati (LVW_BT, uno ogni 2·LVW_BT, come prima) sul lato basso, attaccati al muro
const LVW_T=24,LVW_BT=12;   // spessore della parete (prima 12) · lato dei contrafforti (anche lo spazio fra l'uno e l'altro)
function lvlWall(g,S,st){if(!S.length)return;if(st){lvlWallSt(g,S);return}const T=LVW_T;
 const q=(d0,d1,ext)=>{const p=new Path2D();for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1],l=Math.hypot(dx,dy)||1,ex=dx/l*ext,ey=dy/l*ext;
  p.moveTo(s[0]-ex+s[4]*d0,s[1]-ey+s[5]*d0);p.lineTo(s[2]+ex+s[4]*d0,s[3]+ey+s[5]*d0);p.lineTo(s[2]+ex+s[4]*d1,s[3]+ey+s[5]*d1);p.lineTo(s[0]-ex+s[4]*d1,s[1]-ey+s[5]*d1);p.closePath()}return p};
 g.fillStyle='rgba(0,0,0,.18)';g.fill(q(T-12,T+28,8));g.fillStyle='rgba(0,0,0,.26)';g.fill(q(T-12,T+10,4));   // ombra sul lato basso, sfumata (come prima, spostata in fondo alla parete)
 g.fillStyle='#7c818a';g.fill(q(0,T,1));                                                                    // parete
 g.fillStyle='rgba(255,255,255,.1)';g.fill(q(0,3,1));                                                       // luce sul ciglio della parete
 const rl=new Path2D(),po=new Path2D();
 for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1],l=Math.hypot(dx,dy);if(l<1)continue;const ux=dx/l,uy=dy/l;
  rl.moveTo(s[0]-s[4]*4,s[1]-s[5]*4);rl.lineTo(s[2]-s[4]*4,s[3]-s[5]*4);                                                               // ringhiera
  for(let d=5;d<l;d+=16){const x=s[0]+ux*d-s[4]*4,y=s[1]+uy*d-s[5]*4;po.moveTo(x+1.5,y);po.arc(x,y,1.5,0,TAU)}}
 g.fillStyle='rgba(0,0,0,.55)';g.fill(q(T-1,T+1,1));                                                        // piede della parete
 g.fillStyle='#2b2f35';g.fill(q(-.8,.4,1));g.fillStyle='#cfd4db';g.fill(q(-3.4,-.8,1));                       // copertina sul lato alto, con lo spigolo scuro
 g.strokeStyle='rgba(230,235,240,.6)';g.lineWidth=1;g.stroke(rl);g.fillStyle='#22262b';g.fill(po);
 // contrafforti quadrati sul lato basso, attaccati alla parete, alternati a spazi uguali; posizione dalle coordinate del mondo (allineati fra un tratto e l'altro)
 const BT=LVW_BT,bf=new Path2D(),bs=new Path2D(),bl=new Path2D();
 for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1],l=Math.hypot(dx,dy);if(l<1)continue;const ux=dx/l,uy=dy/l,nx=s[4],ny=s[5],t0=s[0]*ux+s[1]*uy;
  for(let d=((2*BT-(t0%(2*BT)))%(2*BT)+2*BT)%(2*BT);d+BT<=l+.5;d+=2*BT){const ax=s[0]+ux*d,ay=s[1]+uy*d,bx=ax+ux*BT,by=ay+uy*BT;
   const P=[[ax+nx*T,ay+ny*T],[bx+nx*T,by+ny*T],[bx+nx*(T+BT),by+ny*(T+BT)],[ax+nx*(T+BT),ay+ny*(T+BT)]];
   bs.moveTo(P[0][0]+nx*3,P[0][1]+ny*3);for(const p of[P[1],P[2],P[3]])bs.lineTo(p[0]+nx*3,p[1]+ny*3);bs.closePath();   // ombra
   bf.moveTo(P[0][0],P[0][1]);for(const p of[P[1],P[2],P[3]])bf.lineTo(p[0],p[1]);bf.closePath();
   bl.moveTo(P[3][0],P[3][1]);bl.lineTo(P[2][0],P[2][1])}}   // spigolo esterno
 g.fillStyle='rgba(0,0,0,.3)';g.fill(bs);g.fillStyle='#737880';g.fill(bf);g.strokeStyle='#2b2f35';g.lineWidth=1;g.stroke(bf);g.strokeStyle='rgba(255,255,255,.18)';g.stroke(bl)}
// muro di pietra (dislivello del castello): com'era, stretto
function lvlWallSt(g,S){const st=1;
const q=(d0,d1,ext)=>{const p=new Path2D();for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1],l=Math.hypot(dx,dy)||1,ex=dx/l*ext,ey=dy/l*ext;
  p.moveTo(s[0]-ex+s[4]*d0,s[1]-ey+s[5]*d0);p.lineTo(s[2]+ex+s[4]*d0,s[3]+ey+s[5]*d0);p.lineTo(s[2]+ex+s[4]*d1,s[3]+ey+s[5]*d1);p.lineTo(s[0]-ex+s[4]*d1,s[1]-ey+s[5]*d1);p.closePath()}return p};
 g.fillStyle='rgba(0,0,0,.18)';g.fill(q(0,40,8));g.fillStyle='rgba(0,0,0,.26)';g.fill(q(0,22,4));   // ombra sul lato basso, sfumata
 g.fillStyle=st?'#5f5a50':'#7c818a';g.fill(q(0,12,1));                                                           // parete
 g.fillStyle='rgba(255,255,255,.1)';g.fill(q(0,3,1));                                               // luce sul ciglio della parete
 const rl=new Path2D(),po=new Path2D();
 for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1],l=Math.hypot(dx,dy);if(l<1)continue;const ux=dx/l,uy=dy/l;
  rl.moveTo(s[0]-s[4]*4,s[1]-s[5]*4);rl.lineTo(s[2]-s[4]*4,s[3]-s[5]*4);                                                               // ringhiera
  for(let d=5;d<l;d+=16){const x=s[0]+ux*d-s[4]*4,y=s[1]+uy*d-s[5]*4;po.moveTo(x+1.5,y);po.arc(x,y,1.5,0,TAU)}}
 g.fillStyle='rgba(0,0,0,.55)';g.fill(q(11,13,1));                                                  // piede della parete
 g.fillStyle='#2b2f35';g.fill(q(-.8,.4,1));g.fillStyle=st?'#8a8376':'#cfd4db';g.fill(q(-3.4,-.8,1));            // bordo (copertina) sul lato alto, con lo spigolo scuro
 if(st){const jt=new Path2D();for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1],l=Math.hypot(dx,dy);if(l<1)continue;const ux=dx/l,uy=dy/l;for(let d=9;d<l;d+=11){const x=s[0]+ux*d,y=s[1]+uy*d;jt.moveTo(x+s[4]*.5,y+s[5]*.5);jt.lineTo(x+s[4]*11,y+s[5]*11)}}g.strokeStyle='rgba(20,18,14,.45)';g.lineWidth=1;g.stroke(jt);return}   // giunti fra i blocchi di pietra
 g.strokeStyle='rgba(230,235,240,.6)';g.lineWidth=1;g.stroke(rl);g.fillStyle='#22262b';g.fill(po);
 // contrafforti quadrati sul lato basso: larghi quanto la parete (12 px), alternati a spazi uguali; posizione presa dalle coordinate del mondo, così restano allineati fra un tratto e l'altro
 const BT=12,bf=new Path2D(),bs=new Path2D(),bl=new Path2D();
 for(const s of S){const dx=s[2]-s[0],dy=s[3]-s[1],l=Math.hypot(dx,dy);if(l<1)continue;const ux=dx/l,uy=dy/l,nx=s[4],ny=s[5],t0=s[0]*ux+s[1]*uy;
  for(let d=((2*BT-(t0%(2*BT)))%(2*BT)+2*BT)%(2*BT);d+BT<=l+.5;d+=2*BT){const ax=s[0]+ux*d,ay=s[1]+uy*d,bx=ax+ux*BT,by=ay+uy*BT;
   const P=[[ax+nx*BT,ay+ny*BT],[bx+nx*BT,by+ny*BT],[bx+nx*2*BT,by+ny*2*BT],[ax+nx*2*BT,ay+ny*2*BT]];
   bs.moveTo(P[0][0]+nx*3,P[0][1]+ny*3);for(const p of[P[1],P[2],P[3]])bs.lineTo(p[0]+nx*3,p[1]+ny*3);bs.closePath();   // ombra
   bf.moveTo(P[0][0],P[0][1]);for(const p of[P[1],P[2],P[3]])bf.lineTo(p[0],p[1]);bf.closePath();
   bl.moveTo(P[3][0],P[3][1]);bl.lineTo(P[2][0],P[2][1])}}   // spigolo esterno
 g.fillStyle='rgba(0,0,0,.3)';g.fill(bs);g.fillStyle='#737880';g.fill(bf);g.strokeStyle='#2b2f35';g.lineWidth=1;g.stroke(bf);g.strokeStyle='rgba(255,255,255,.18)';g.stroke(bl)}
// scalinata sul muro: centro (x,y), direzione del muro (ux,uy), verso in cui si allungano i gradini (nx,ny), larghezza w
// W: la scalinata copre tutta la larghezza del muro largo (da -W a +W attorno alla linea) · senza W: come prima (muro di pietra stretto)
function lvlStair(g,x,y,ux,uy,nx,ny,w,W){g.save();g.translate(x,y);g.transform(ux,uy,nx,ny,0,0);const v0=W?-W-3:-3,L=W?2*W+6:26;
 fR(g,-w/2-3,v0,w+6,L,'rgba(0,0,0,.25)');fR(g,-w/2,v0+.5,w,L-3,'#8f949c');g.strokeStyle='rgba(0,0,0,.32)';g.lineWidth=1;g.beginPath();for(let v=v0+4;v<v0+L-6;v+=3.2){g.moveTo(-w/2,v);g.lineTo(w/2,v)}g.stroke();
 g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();for(let v=v0+5.2;v<v0+L-6;v+=3.2){g.moveTo(-w/2,v);g.lineTo(w/2,v)}g.stroke();
 fR(g,-w/2-2.5,v0,2.5,L-2,'#4a4e55');fR(g,w/2,v0,2.5,L-2,'#4a4e55');g.restore()}
function pCityLevels(g,x0,y0){const x1=x0+CH,y1=y0+CH;
 // 1) quote naturali in città: dove il terreno è costruito (urbanità alta) il muro si disegna ovunque; altrove solo dentro piazzali e parcheggi
 const SU=[],SS=[];
 for(let t=1;t<=2;t++)for(const sg of levelSegs(t-.5,x0-60,y0-60,x1+60,y1+60)){const mx=(sg[0]+sg[2])/2,my=(sg[1]+sg[3])/2;if(platNear(mx,my,44))continue;
  const dx=sg[2]-sg[0],dy=sg[3]-sg[1],l=Math.hypot(dx,dy);if(l<.5)continue;let nx=-dy/l,ny=dx/l;if(elev(mx+nx*6,my+ny*6)>elev(mx-nx*6,my-ny*6)){nx=-nx;ny=-ny}
  (urbAt(mx,my)>.45?SU:SS).push([sg[0],sg[1],sg[2],sg[3],nx,ny])}
 lvlWall(g,SU);
 const a=SS.length&&DC.FI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));
 if(a){const clip=new Path2D();let any=0;
  for(const f of a){if(f.k==='slab'||f.k==='lot'){const c=Math.cos(f.a||0),s=Math.sin(f.a||0),hw=f.w/2,hh=f.h/2,P=[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([u,v])=>[f.x+u*c-v*s,f.y+u*s+v*c]);
    clip.moveTo(P[0][0],P[0][1]);for(let i=1;i<4;i++)clip.lineTo(P[i][0],P[i][1]);clip.closePath();any=1}
   else if(f.k==='pslab'){f.pts.forEach((q,i)=>i?clip.lineTo(q[0],q[1]):clip.moveTo(q[0],q[1]));clip.closePath();any=1}}
  if(any){g.save();g.clip(clip,'nonzero');lvlWall(g,SS);g.restore()}}
 // 2) terrazze artificiali (muri dritti e scalinate), ovunque
 for(const p of M.plats||[]){if(p.x+p.R<x0-40||p.x-p.R>x1+40||p.y+p.R<y0-40||p.y-p.R>y1+40)continue;
  lvlWall(g,p.walls.map(w=>[w[0],w[1],w[2],w[3],w[4]*p.d,w[5]*p.d]));
  for(const s of p.stairs)lvlStair(g,s[0],s[1],s[2],s[3],-s[4],-s[5],s[6])}}   // la scalinata entra nella terrazza

// ===== elementi piatti (M.flat): una funzione per tipo. g è già traslato e ruotato sull'elemento (tranne quelli fatti di punti: rail, pipe, lane, fence) =====
const PF={
 slab(g,f){const w=f.w,h=f.h,t=f.t;
  if(f.soft){slabSoft(g,f);return}
  if(t==5){g.fillStyle='#4f8442';g.fillRect(-w/2,-h/2,w,h);g.fillStyle='rgba(30,90,30,.18)';for(let i=0;i<14;i++){g.beginPath();g.arc((hs(i,1,f.s)-.5)*w,(hs(i,2,f.s)-.5)*h,18+hs(i,3,f.s)*26,0,TAU);g.fill()}   // giardino
   g.strokeStyle='#2a5a2c';g.lineWidth=6;g.strokeRect(-w/2+3,-h/2+3,w-6,h-6);g.strokeStyle='rgba(255,255,255,.1)';g.lineWidth=2;g.beginPath();for(let v=-h/2+14;v<h/2;v+=14){g.moveTo(-w/2+6,v);g.lineTo(w/2-6,v)}g.stroke();return}
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-w/2-3,-h/2-3,w+6,h+6);
  const base=f.col?f.col[0]:{0:'#484d55',1:'#666b72',3:'#82868d',4:'#69705f'}[t]||'#484d55';   // texture del carattere del piazzale (slabFill), niente linee tratteggiate
  g.save();g.beginPath();g.rect(-w/2,-h/2,w,h);g.clip();slabFill(g,f,base,w,h);g.restore();
  g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=2;g.strokeRect(-w/2+1,-h/2+1,w-2,h-2);
  if(t==1||t==3){g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<Math.floor(w/90);i++)g.fillRect(-w/2+30+i*90,h/2-30,4,22)}
  if(t==4){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=4;g.beginPath();g.moveTo(-w/2+18,0);g.lineTo(w/2-18,0);g.stroke();g.fillStyle='rgba(255,210,70,.55)';for(let i=-3;i<=3;i++)g.fillRect(i*w/8-3,-h/2+10,6,26)}
  if(t==3){g.fillStyle='#2b2e33';for(let u=-w/2+30;u<w/2;u+=60){g.beginPath();g.arc(u,h/2-6,3,0,TAU);g.fill()}}
  g.fillStyle='rgba(10,12,16,.06)';for(let i=0;i<3;i++){g.beginPath();g.ellipse((hs(i,5,f.x|0)-.5)*w,(hs(i,6,f.x|0)-.5)*h,10+hs(i,7,f.x|0)*14,5+hs(i,8,f.x|0)*8,hs(i,9,f.x|0)*3,0,TAU);g.fill()}
},
 circ(g,f){g.save();g.translate(f.x,f.y);const r=f.r;g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.arc(2,3,r+3,0,TAU);g.fill();
  if(f.t==3){
   // aia / cortile fattoria: marrone molto più leggero + texture
   g.fillStyle='rgba(138,118,80,.35)';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
   g.strokeStyle='rgba(90,70,40,.25)';g.lineWidth=1.5;
   for(let k=1;k<r/40;k++){g.beginPath();g.arc(0,0,k*40,0,TAU);g.stroke()}
  }else{
   g.fillStyle='#85888f';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
  }
  if(f.t==2){g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1;for(let k=1;k<r/26;k++){g.beginPath();g.arc(0,0,k*26,0,TAU);g.stroke()}g.beginPath();for(let i=0;i<16;i++){g.moveTo(0,0);g.lineTo(Math.cos(i*TAU/16)*r,Math.sin(i*TAU/16)*r)}g.stroke();
   g.strokeStyle='rgba(60,225,255,.55)';g.lineWidth=2.5;g.beginPath();g.arc(0,0,Math.max(0,r-3),0,TAU);g.stroke();g.strokeStyle='rgba(255,70,170,.45)';g.beginPath();g.arc(0,0,Math.max(0,r-9),0,TAU);g.stroke()}
  if(f.pool){g.fillStyle='#2a8fbf';g.beginPath();g.arc(0,0,44,0,TAU);g.fill();g.strokeStyle='#cfd3d8';g.lineWidth=6;g.stroke();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(-10,-10,10,0,TAU);g.fill();g.fillStyle='#e6f6ff';g.beginPath();g.arc(0,0,6,0,TAU);g.fill()}g.restore()},
 park(g,f){const w=f.w,h=f.h,s=f.s;g.fillStyle='#4c9442';g.fillRect(-w/2,-h/2,w,h);g.fillStyle='rgba(20,80,25,.22)';for(let i=0;i<16;i++){g.beginPath();g.arc((hs(i,1,s)-.5)*w,(hs(i,2,s)-.5)*h,14+hs(i,3,s)*30,0,TAU);g.fill()}
  g.strokeStyle='#d7c99a';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(-w/2,0);g.bezierCurveTo(-w/4,h*.28,w/4,-h*.28,w/2,0);g.moveTo(0,-h/2);g.bezierCurveTo(w*.2,-h/6,-w*.2,h/6,0,h/2);g.stroke();
  g.strokeStyle='rgba(120,100,60,.5)';g.lineWidth=1.5;g.stroke();
  if(f.pk&&f.pk[2]){pondDraw(g,[f.pk[0],f.pk[1],28*f.pk[2]],(i,k)=>hs(i,f.s|0,DC.seed+k))}   // laghetto grande: come quello della villa
  else if(f.pk){const[px,py,k0]=f.pk,k=k0||1;g.fillStyle='#d7c99a';g.beginPath();g.ellipse(px,py,46*k,32*k,.4,0,TAU);g.fill();g.fillStyle='#3a9dc8';g.beginPath();g.ellipse(px,py,38*k,25*k,.4,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(px-8*k,py-7*k,12*k,5*k,.4,0,TAU);g.fill()}   // k: laghetto in scala (parchi grandi)
  g.fillStyle='#2f6e2d';g.lineWidth=1;for(let i=0;i<Math.floor(w/22);i++){g.beginPath();g.arc(-w/2+8+i*22,-h/2+7,6,0,TAU);g.arc(-w/2+8+i*22,h/2-7,6,0,TAU);g.fill()}
  for(let i=0;i<9;i++){g.fillStyle=['#ff7ad1','#ffd24a','#ffffff','#7ae8ff'][i%4];g.beginPath();g.arc((hs(i,4,s)-.5)*w*.8,(hs(i,5,s)-.5)*h*.8,2,0,TAU);g.fill()}},
 field(g,f){const w=f.w,h=f.h,v=f.v,s=f.s,C=['#c9b25a','#5f9c3f','#7b5a3a','#6aa84f','#58783a','#6aa84f'][v];g.fillStyle=C;g.fillRect(-w/2,-h/2,w,h);
  g.strokeStyle=['rgba(120,95,30,.5)','rgba(30,90,25,.5)','rgba(60,35,20,.5)','rgba(40,110,40,.22)','rgba(25,60,20,.55)','rgba(30,90,25,.3)'][v];g.lineWidth=v==3?1:2.2;g.beginPath();const st=v==4?15:v==2?9:11;for(let y=-h/2+st/2;y<h/2;y+=st){g.moveTo(-w/2,y);g.lineTo(w/2,y)}g.stroke();
  if(v==5){for(let i=0;i<70;i++){g.fillStyle=['#ff4fa3','#ffd24a','#ffffff','#7ae8ff'][i%4];g.beginPath();g.arc((hs(i,1,s)-.5)*w,(hs(i,2,s)-.5)*h,2,0,TAU);g.fill()}}
  if(v==3){g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<9;i++){g.beginPath();g.ellipse((hs(i,1,s)-.5)*w*.9,(hs(i,2,s)-.5)*h*.9,5,3,hs(i,3,s)*3,0,TAU);g.fill()}}
  g.strokeStyle='rgba(30,50,20,.55)';g.lineWidth=3;g.strokeRect(-w/2,-h/2,w,h);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(-w/2,-h/2,w,6)},
 lot(g,f){const w=f.w,h=f.h,s=f.s,mil=f.mil;g.fillStyle='rgba(0,0,0,.28)';g.fillRect(-w/2-2,-h/2-2,w+4,h+4);g.fillStyle=mil?'#4f5548':'#3d4046';g.fillRect(-w/2,-h/2,w,h);
  g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=2;g.strokeRect(-w/2+2,-h/2+2,w-4,h-4);
  const bw=mil?34:17,aisle=mil?60:42;let bd=mil?64:34;const band=2*bd+aisle;g.strokeStyle='rgba(235,235,235,.7)';g.lineWidth=1.6;g.beginPath();
  const rows=[];for(let yb=-h/2+6;yb+bd<=h/2-4;yb+=band){rows.push(yb);if(yb+bd+aisle+bd<=h/2-4)rows.push(yb+bd+aisle)}
  if(!rows.length&&h>=24){bd=h-10;rows.push(-h/2+5)}   // striscia stretta: una sola fila di stalli più corti (mai un parcheggio vuoto)
  for(const yb of rows){for(let x=-w/2+8;x<=w/2-8;x+=bw){g.moveTo(x,yb);g.lineTo(x,yb+bd)}g.moveTo(-w/2+8,yb);g.lineTo(w/2-8,yb)}g.stroke();
  let n=0;for(const yb of rows)for(let x=-w/2+8;x+bw<=w/2-8;x+=bw,n++){if(hs(n,yb|0,s)<(mil?.5:.55)){const cx=x+bw/2,up=yb+bd/2,a=Math.PI/2+(hs(n,3,s)-.5)*.1;if(mil)milLot(g,cx,up,a,n,s);else car(g,cx,up,a,CAR_COL[hs(n,9,s)*CAR_COL.length|0],bd-6,bw-5)}}},
 pool(g,f){   // si disegna anche fuori da pFlat (sopra laghi e fiumi)
  g.fillStyle='#d9d4c0';rrect(g,-f.w/2-9,-f.h/2-9,f.w+18,f.h+18,8);g.fill();g.fillStyle='#2f9fd3';rrect(g,-f.w/2,-f.h/2,f.w,f.h,6);g.fill();
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.5;g.beginPath();for(let x=-f.w/2+10;x<f.w/2;x+=14){g.moveTo(x,-f.h/2+3);g.quadraticCurveTo(x+4,0,x,f.h/2-3)}g.stroke();g.fillStyle='#fff';g.fillRect(-f.w/2+3,-f.h/2-5,3,8);g.fillRect(-f.w/2+9,-f.h/2-5,3,8)},
 court(g,f){g.fillStyle='#3d8b5c';g.fillRect(-f.w/2-8,-f.h/2-8,f.w+16,f.h+16);g.fillStyle='#b5523b';g.fillRect(-f.w/2,-f.h/2,f.w,f.h);g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(-f.w/2+6,-f.h/2+6,f.w-12,f.h-12);g.beginPath();g.moveTo(0,-f.h/2+6);g.lineTo(0,f.h/2-6);g.moveTo(-f.w/2+6,0);g.lineTo(f.w/2-6,0);g.stroke()},
 rail(g,f){pline(g,f.pts);g.lineCap='butt';g.strokeStyle='#4a3b2c';g.lineWidth=f.w+7;g.setLineDash([4,9]);g.stroke();g.setLineDash([]);for(const d of[-f.w*.32,f.w*.32]){pline(g,offs(f.pts,d));g.strokeStyle='#a9aeb4';g.lineWidth=1.6;g.stroke()}},
 pipe(g,f){pline(g,f.pts);g.lineJoin='round';g.lineCap='round';g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=f.w+4;g.save();g.translate(3,4);g.stroke();g.restore();g.strokeStyle='#3b4048';g.lineWidth=f.w;g.stroke();g.strokeStyle='#7c8590';g.lineWidth=f.w*.3;g.save();g.translate(-1.5,-1.5);g.stroke();g.restore();
  g.strokeStyle='#c8921a';g.lineWidth=f.w+1;g.setLineDash([3,60]);g.stroke();g.setLineDash([])},
 // corsia di servizio dentro un sito (percorso in coordinate mondo)
 lane(g,f){slabLanes(g,()=>pline(g,f.pts),f.w)},
 // recinzione leggera (solo disegno): rete metallica con paletti, lungo un poligono chiuso
 fence(g,f){const P=f.pts.concat([f.pts[0]]);g.lineJoin='miter';pline(g,P);g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=3;g.save();g.translate(1.5,2);g.stroke();g.restore();g.strokeStyle='rgba(190,196,204,.6)';g.lineWidth=1.3;g.setLineDash([2,3]);g.stroke();g.setLineDash([]);
  g.fillStyle='#22252a';for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/34));for(let k=0;k<n;k++)g.fillRect(a[0]+(b[0]-a[0])*k/n-1.5,a[1]+(b[1]-a[1])*k/n-1.5,3,3)}},
// isolato triangolare di città (smusso diagonale): piazzale a poligono, punti in coordinate mondo
 pslab(g,f){const P=f.pts,path=()=>{g.beginPath();P.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()};
  const base=f.col?f.col[0]:{0:'#484d55',1:'#666b72',4:'#69705f'}[f.t]||'#484d55';path();g.fillStyle='rgba(0,0,0,.25)';g.save();g.translate(3,3);g.fill();g.restore();g.fillStyle=base;g.fill();
  let cx=0,cy=0;for(const q of P){cx+=q[0];cy+=q[1]}cx/=P.length;cy/=P.length;const r=Math.max(...P.map(q=>Math.hypot(q[0]-cx,q[1]-cy)));
  g.save();path();g.clip();g.translate(cx,cy);g.rotate(f.a||0);slabFill(g,f,base,2*r,2*r);
  g.fillStyle='rgba(10,12,16,.07)';for(let i=0;i<3;i++){g.beginPath();g.ellipse((hs(i,5,cx|0)-.5)*r,(hs(i,6,cx|0)-.5)*r,10+hs(i,7,cx|0)*14,5+hs(i,8,cx|0)*8,hs(i,9,cx|0)*3,0,TAU);g.fill()}g.restore();
  path();g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=2;g.stroke()},
 // parco della villa: prato rasato a strisce, siepe di confine, viale di ghiaia dal cancello, fontana con aiuole, vialetti curvi, laghetto con ninfee e canne, panchine e lampioni
 vpark(g,f){const w=f.w,h=f.h,sx=f.sx||1,H=(i,k)=>hs(i,f.s|0,DC.seed+k),fo=f.fon,pd=f.pond,GR='#c9b98f',GRe='#8f7f58';
  g.fillStyle='#4f8442';g.fillRect(-w/2,-h/2,w,h);
  g.fillStyle='rgba(255,255,255,.05)';for(let u=-w/2,k=0;u<w/2;u+=28,k++)if(k%2)g.fillRect(u,-h/2,28,h);                                       // strisce del tosaerba
  g.fillStyle='rgba(30,80,30,.18)';for(let i=0;i<10;i++){g.beginPath();g.arc((H(i,1)-.5)*w,(H(i,2)-.5)*h,16+H(i,3)*26,0,TAU);g.fill()}
  g.strokeStyle='#2a5a2c';g.lineWidth=12;g.lineJoin='round';g.strokeRect(-w/2+8,-h/2+8,w-16,h-16);g.strokeStyle='rgba(120,190,90,.25)';g.lineWidth=3;g.strokeRect(-w/2+6,-h/2+6,w-12,h-12);   // siepe di confine
  g.fillStyle='#4f8442';g.fillRect(-26,h/2-16,52,16);                                                                                            // varco del cancello nella siepe
  const path=(pts,wd)=>{g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(pts[0][0],pts[0][1]);if(pts.length==3)g.quadraticCurveTo(pts[1][0],pts[1][1],pts[2][0],pts[2][1]);else g.lineTo(pts[1][0],pts[1][1]);
   g.strokeStyle=GRe;g.lineWidth=wd+4;g.stroke();g.strokeStyle=GR;g.lineWidth=wd;g.stroke()};
  // vialetti curvi verso piscina, tennis e laghetto (sotto il viale principale)
  path([[fo[0],fo[1]],[f.pool[0]*.5,fo[1]+30],[f.pool[0],f.pool[1]-40]],14);path([[fo[0],fo[1]],[f.court[0]*.5,fo[1]+30],[f.court[0],f.court[1]-42]],14);
  path([[fo[0]-sx*40,fo[1]-20],[pd[0]*.6,fo[1]-60],[pd[0]+sx*pd[2]*.7,pd[1]+pd[2]*.6]],12);
  path([[0,h/2],[0,fo[1]]],40);                                                                                                                   // viale dal cancello alla fontana
  g.strokeStyle='rgba(120,100,60,.35)';g.lineWidth=1;g.beginPath();for(let v=fo[1]+70;v<h/2;v+=10){g.moveTo(-18,v);g.lineTo(18,v+2)}g.stroke();       // ghiaia rastrellata
  // piazzola della fontana con 4 aiuole fiorite e bordo di bosso
  g.fillStyle=GRe;g.beginPath();g.arc(fo[0],fo[1],68,0,TAU);g.fill();g.fillStyle=GR;g.beginPath();g.arc(fo[0],fo[1],64,0,TAU);g.fill();
  const FL=['#e84d6a','#f2c94c','#bb6bd9','#ffffff','#f2994a','#6fcf97'];
  for(let q=0;q<4;q++){const a0=q*Math.PI/2+Math.PI/4;g.save();g.translate(fo[0],fo[1]);g.rotate(a0);g.fillStyle='#2f5d2f';g.beginPath();g.arc(0,0,58,-.5,.5);g.arc(0,0,38,.5,-.5,true);g.closePath();g.fill();
   g.fillStyle='#3d7a3a';g.beginPath();g.arc(0,0,55,-.45,.45);g.arc(0,0,41,.45,-.45,true);g.closePath();g.fill();
   for(let k=0;k<14;k++){const t=-.4+H(q*20+k,4)*.8,r=42+H(q*20+k,5)*12;g.fillStyle=FL[(H(q*20+k,6)*FL.length)|0];g.beginPath();g.arc(Math.cos(t)*r,Math.sin(t)*r,1.8,0,TAU);g.fill()}g.restore()}
  g.fillStyle='#8e8a80';g.beginPath();g.arc(fo[0],fo[1],30,0,TAU);g.fill();g.fillStyle='#2f7da0';g.beginPath();g.arc(fo[0],fo[1],25,0,TAU);g.fill();     // fontana
  g.strokeStyle='rgba(210,240,250,.55)';g.lineWidth=1.2;for(const r of[9,15,21]){g.beginPath();g.arc(fo[0],fo[1],r,0,TAU);g.stroke()}
  g.fillStyle='#b8b3a6';g.beginPath();g.arc(fo[0],fo[1],6,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(fo[0],fo[1],3,0,TAU);g.fill();
  for(const sd of[-1,1]){g.save();g.translate(fo[0]+sd*76,fo[1]+46);g.fillStyle='#6b4a2a';g.fillRect(-10,-3,20,6);g.fillStyle='#3a2a18';g.fillRect(-10,-3,20,1.5);g.restore()}   // panchine
  for(let v=fo[1]+90;v<h/2-10;v+=72)for(const sd of[-1,1])stLamp(g,sd*24,v);   // lampioni del viale (stLamp: fanno luce al crepuscolo)
  // laghetto: sponda di sassi, acqua, riflessi, ninfee, canne
  const N=26,R0=pd[2],shape=k=>{g.beginPath();for(let i=0;i<=N;i++){const t=i/N*TAU,r=R0*k*(1+.14*Math.sin(t*3+H(1,7)*6)+.07*Math.sin(t*5+H(2,7)*6));g.lineTo(pd[0]+Math.cos(t)*r*1.25,pd[1]+Math.sin(t)*r)}g.closePath()};
  shape(1.12);g.fillStyle='#8a8578';g.fill();shape(1);g.fillStyle='#2c6f86';g.fill();shape(.7);g.fillStyle='rgba(20,60,80,.35)';g.fill();
  g.strokeStyle='rgba(200,235,245,.35)';g.lineWidth=1.2;for(let i=0;i<3;i++){g.beginPath();g.ellipse(pd[0]+(H(i,8)-.5)*R0,pd[1]+(H(i,9)-.5)*R0*.6,8+H(i,10)*8,2.5,0,0,TAU);g.stroke()}
  for(let i=0;i<6;i++){const t=H(i,11)*TAU,r=R0*(.3+H(i,12)*.45),x=pd[0]+Math.cos(t)*r*1.2,y=pd[1]+Math.sin(t)*r;g.fillStyle='#4f9a4a';g.beginPath();g.arc(x,y,4+H(i,13)*3,.4,TAU-.2);g.lineTo(x,y);g.fill();if(H(i,14)<.4){g.fillStyle='#f5b7c9';g.beginPath();g.arc(x+1,y-1,1.8,0,TAU);g.fill()}}
  g.strokeStyle='#5f7f3a';g.lineWidth=1.3;g.beginPath();for(let i=0;i<14;i++){const t=H(i,15)*TAU,x=pd[0]+Math.cos(t)*R0*1.2,y=pd[1]+Math.sin(t)*R0*.97;g.moveTo(x,y);g.lineTo(x+(H(i,16)-.5)*4,y-6-H(i,17)*5)}g.stroke();
  // aiuola lungo la facciata della casa
  for(let k=0;k<26;k++){const u=-w*.28+k*(w*.56/25);if(Math.abs(u)<28)continue;g.fillStyle=FL[(H(k,18)*FL.length)|0];g.beginPath();g.arc(u,-h*.22+108+(H(k,19)-.5)*6,2.2,0,TAU);g.fill()}
  // lampioni che fanno luce (stLamp): agli angoli della piscina e del campo da tennis (sul lato verso la casa), attorno alla fontana, lungo il perimetro dentro la siepe
  const LX=x=>clamp(x,-w/2+26,w/2-26),LY=y=>clamp(y,-h/2+26,h/2-26);
  for(const[c,hw,hh]of[[f.pool,83,51],[f.court,86,54]])for(const s2 of[-1,1])stLamp(g,LX(c[0]+s2*hw),LY(c[1]-hh));
  for(let i=0;i<4;i++){const a=i*Math.PI/2;stLamp(g,fo[0]+Math.cos(a)*60,fo[1]+Math.sin(a)*60)}   // fontana in fondo al viale: un lampione in ogni varco fra le aiuole
  for(const s2 of[-1,1]){stLamp(g,s2*w*.25,h/2-22);stLamp(g,s2*(w/2-22),h*.4)}},   // perimetro: due sul lato del cancello, uno per fianco
 // bancarelle del mercato su una piazza tonda: stesso livello della piazza (strade e acqua ci passano sopra)
 market(g,f){SCN.market(g,f)},
 // ===== decorazioni proprie dei tipi di sito (AGmap.js: FILL.motorpool, range, drill, basins, transformer, stockpile, launchpad; canal e hvline sono fatti di punti) =====
 // parcheggio dei mezzi militari: asfalto scuro, stalli dipinti, una fila di carri e (se c'è posto) una di navicelle
 motorpool(g,f){const w=f.w,h=f.h,H=(i,k)=>hs(i,f.s|0,DC.seed+k),rows=h>=150?2:1,rh=(h-10)/rows;
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-w/2-3,-h/2-3,w+6,h+6);g.fillStyle='#2c3128';g.fillRect(-w/2,-h/2,w,h);
  g.fillStyle='rgba(255,255,255,.04)';for(let i=0;i<8;i++){g.beginPath();g.ellipse((H(i,1)-.5)*w,(H(i,2)-.5)*h,10+H(i,3)*16,5+H(i,4)*8,H(i,5)*3,0,TAU);g.fill()}
  g.strokeStyle='#c9a227';g.lineWidth=3;g.setLineDash([12,8]);g.strokeRect(-w/2+4,-h/2+4,w-8,h-8);g.setLineDash([]);
  for(let r=0;r<rows;r++){const ships=rows==2?r==1:H(0,6)<.3,bw=ships?80:36,cy=-h/2+5+rh*(r+.5),n=Math.max(1,Math.floor((w-14)/bw)),x0=-n*bw/2;
   g.strokeStyle='rgba(235,235,225,.55)';g.lineWidth=1.5;g.beginPath();for(let i=0;i<=n;i++){g.moveTo(x0+i*bw,cy-rh/2+7);g.lineTo(x0+i*bw,cy+rh/2-7)}g.moveTo(x0,cy+rh/2-7);g.lineTo(x0+n*bw,cy+rh/2-7);g.stroke();
   for(let i=0;i<n;i++){if(H(i+r*20,7)>.8)continue;const x=x0+(i+.5)*bw;
    if(ships)V(g,['drop','gunship','shuttle','lander','fighter'][(H(i+r*20,8)*5)|0],x,cy,-Math.PI/2+(H(i,9)-.5)*.1,GRY_COL[(H(i,10)*3)|0],Math.min(1,rh/82));
    else V(g,['mbt','mbt','heavy','apc','spg','scout'][(H(i+r*20,8)*6)|0],x,cy,-Math.PI/2+(H(i,9)-.5)*.08,MIL_COL[(H(i,10)*5)|0],Math.min(1,rh/60))}}},
 // poligono di tiro: tettoia della linea di tiro (lato -w), corsie, distanze tratteggiate, bersagli davanti al terrapieno (lato +w, il terrapieno è un muro vero)
 range(g,f){const w=f.w,h=f.h,H=(i,k)=>hs(i,f.s|0,DC.seed+k),n=clamp(Math.floor(h/34),2,8),lh2=h/n;
  g.fillStyle='rgba(0,0,0,.2)';g.fillRect(-w/2-3,-h/2-3,w+6,h+6);g.fillStyle='#8c7c56';g.fillRect(-w/2,-h/2,w,h);
  g.fillStyle='rgba(60,45,25,.3)';for(let i=0;i<12;i++){g.beginPath();g.ellipse((H(i,1)-.5)*w,(H(i,2)-.5)*h,8+H(i,3)*14,4+H(i,4)*6,H(i,5)*3,0,TAU);g.fill()}
  g.strokeStyle='rgba(245,245,235,.6)';g.lineWidth=1.5;g.beginPath();for(let i=1;i<n;i++){const y=-h/2+i*lh2;g.moveTo(-w/2+30,y);g.lineTo(w/2-28,y)}g.stroke();
  g.setLineDash([4,6]);g.beginPath();for(let d=.25;d<1;d+=.25){const x=-w/2+30+(w-58)*d;g.moveTo(x,-h/2+3);g.lineTo(x,h/2-3)}g.stroke();g.setLineDash([]);
  for(let i=0;i<n;i++){const y=-h/2+(i+.5)*lh2,x=w/2-34;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(x+2,y+2,7.5,0,TAU);g.fill();
   for(const[r,c]of[[7.5,'#f4f1e8'],[5,'#c0392b'],[2.5,'#f4f1e8']]){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}}
  g.fillStyle='#384432';g.fillRect(-w/2,-h/2,28,h);g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;g.beginPath();for(let i=1;i<n;i++){const y=-h/2+i*lh2;g.moveTo(-w/2,y);g.lineTo(-w/2+28,y)}g.stroke();
  g.fillStyle='#c9a227';g.fillRect(-w/2+28,-h/2,3,h)},
 // campo di addestramento: prato, pista d'atletica, percorso a ostacoli (muretti, pneumatici, sbarre) e torre di arrampicata
 drill(g,f){const w=f.w,h=f.h,rx=w/2-8,ry=h/2-8,tr=Math.min(16,ry*.24);
  g.fillStyle='#55683b';g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='rgba(30,50,20,.25)';g.lineWidth=6;g.beginPath();for(let x=-w/2+8;x<w/2;x+=16){g.moveTo(x,-h/2);g.lineTo(x,h/2)}g.stroke();
  g.lineWidth=tr;g.strokeStyle='#9a5a3c';g.beginPath();g.ellipse(0,0,rx-tr/2,ry-tr/2,0,0,TAU);g.stroke();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;
  for(const k of[0,.5])if(tr>8){g.beginPath();g.ellipse(0,0,rx-tr*(.25+k),ry-tr*(.25+k),0,0,TAU);g.stroke()}
  const iw=(rx-tr)*1.25,n=6,ih=(ry-tr)*.7;
  for(let i=0;i<n;i++){const x=-iw/2+(i+.5)*iw/n,k=i%3;
   if(k==0){g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-1,-ih/2+2,6,ih);g.fillStyle='#7a5a36';g.fillRect(x-3,-ih/2,6,ih)}
   else if(k==1){g.strokeStyle='#1e1e1e';g.lineWidth=3;for(const yy of[-ih*.3,0,ih*.3])for(const xx of[-5,5]){g.beginPath();g.arc(x+xx,yy,4.5,0,TAU);g.stroke()}}
   else{g.strokeStyle='#8a8f96';g.lineWidth=2;g.beginPath();for(const yy of[-ih*.35,ih*.35]){g.moveTo(x-8,yy);g.lineTo(x+8,yy)}g.moveTo(x-8,-ih*.35);g.lineTo(x-8,ih*.35);g.moveTo(x+8,-ih*.35);g.lineTo(x+8,ih*.35);g.stroke()}}
  g.fillStyle='rgba(0,0,0,.3)';g.fillRect(rx-tr-14,-9,18,22);g.fillStyle='#6b4a2a';g.fillRect(rx-tr-16,-11,18,22);g.strokeStyle='#3a2a14';g.lineWidth=1;g.strokeRect(rx-tr-16,-11,18,22);g.beginPath();g.moveTo(rx-tr-16,-11);g.lineTo(rx-tr+2,11);g.moveTo(rx-tr+2,-11);g.lineTo(rx-tr-16,11);g.stroke()},
 // vasche di raffreddamento: bordo in cemento, 2-3 vasche d'acqua con increspature, passerelle fra una vasca e l'altra
 basins(g,f){const w=f.w,h=f.h,n=w>h*1.6?3:2,gp=14,bw=(w-gp*(n+1))/n,bh=h-2*gp;
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-w/2-3,-h/2-3,w+6,h+6);g.fillStyle='#8a8f96';g.fillRect(-w/2,-h/2,w,h);
  for(let i=0;i<n;i++){const x=-w/2+gp+i*(bw+gp),y=-h/2+gp;g.fillStyle='#174a5c';g.fillRect(x,y,bw,bh);g.fillStyle='#2a7891';g.fillRect(x+4,y+4,bw-8,bh-8);
   g.strokeStyle='rgba(220,245,255,.3)';g.lineWidth=1;g.beginPath();for(let yy=y+12;yy<y+bh-6;yy+=12){g.moveTo(x+8,yy);g.quadraticCurveTo(x+bw/2,yy-4,x+bw-8,yy)}g.stroke();
   g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.5;g.strokeRect(x,y,bw,bh)}
  g.fillStyle='#5d636b';for(let i=1;i<n;i++){const x=-w/2+i*(bw+gp)+gp/2;g.fillRect(x-4,-h/2+gp+bh*.2,8,bh*.6)}},
 // canale di scolo: acqua fra due bordi in cemento, con un riflesso continuo (niente tratteggio)
 canal(g,f){g.lineJoin='round';g.lineCap='butt';pline(g,f.pts);g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=f.w+12;g.stroke();g.strokeStyle='#7d838b';g.lineWidth=f.w+8;g.stroke();
  g.strokeStyle='#1f5a6e';g.lineWidth=f.w;g.stroke();g.strokeStyle='#235f74';g.lineWidth=f.w*.45;g.stroke()},
 // piazzale dei trasformatori: ghiaia, recinto tratteggiato, file di trasformatori con alette e isolatori, sbarre di collegamento in rame
 transformer(g,f){const w=f.w,h=f.h,nx=Math.max(1,Math.floor((w-24)/48)),ny=Math.max(1,Math.floor((h-24)/60));
  g.fillStyle='#78756d';g.fillRect(-w/2,-h/2,w,h);g.fillStyle='rgba(0,0,0,.1)';for(let i=0;i<60;i++)g.fillRect((hs(i,1,f.x|0)-.5)*w,(hs(i,2,f.x|0)-.5)*h,2,2);
  for(let j=0;j<ny;j++){const y=-h/2+12+(j+.5)*(h-24)/ny;g.strokeStyle='#b07a2a';g.lineWidth=2;g.beginPath();g.moveTo(-w/2+12,y-22);g.lineTo(w/2-12,y-22);g.stroke();
   for(let i=0;i<nx;i++){const x=-w/2+12+(i+.5)*(w-24)/nx;g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-12,y-14,28,34);g.fillStyle='#5d666f';g.fillRect(x-14,y-16,28,34);
    g.strokeStyle='#2b3036';g.lineWidth=1;g.strokeRect(x-14,y-16,28,34);g.beginPath();for(let k=-10;k<=10;k+=5){g.moveTo(x+k,y-16);g.lineTo(x+k,y+18)}g.stroke();
    g.fillStyle='#d9d4c0';for(const k of[-7,0,7]){g.beginPath();g.arc(x+k,y-21,2.5,0,TAU);g.fill()}}}
  g.strokeStyle='rgba(215,220,225,.75)';g.lineWidth=1.5;g.setLineDash([4,3]);g.strokeRect(-w/2+3,-h/2+3,w-6,h-6);g.setLineDash([]);
  g.fillStyle='#e6b422';g.beginPath();g.moveTo(-w/2+10,h/2-6);g.lineTo(-w/2+18,h/2-20);g.lineTo(-w/2+26,h/2-6);g.closePath();g.fill()},
 // linea di alta tensione: tre cavi (con ombra) e un traliccio a ogni punto
 hvline(g,f){const P=f.pts,dir=i=>{const a=P[Math.min(i+1,P.length-1)],b=P[Math.max(i-1,0)];return Math.atan2(a[1]-b[1],a[0]-b[0])};g.lineCap='round';
  for(const[ox,oy,col,lw]of[[5,7,'rgba(0,0,0,.22)',1.4],[0,0,'#191b1e',1.2]])for(const o of[-9,0,9]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();
   P.forEach((p,i)=>{const t=dir(i),x=p[0]-Math.sin(t)*o+ox,y=p[1]+Math.cos(t)*o+oy;i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()}
  for(let i=0;i<P.length;i++){g.save();g.translate(P[i][0],P[i][1]);g.rotate(dir(i));g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-5,-6,14,16);
   g.strokeStyle='#4a5058';g.lineWidth=2;g.strokeRect(-7,-7,14,14);g.beginPath();g.moveTo(-7,-7);g.lineTo(7,7);g.moveTo(7,-7);g.lineTo(-7,7);g.moveTo(0,-13);g.lineTo(0,13);g.stroke();
   g.fillStyle='#d9d4c0';for(const k of[-9,0,9]){g.beginPath();g.arc(0,k,2.2,0,TAU);g.fill()}g.restore()}},
 // cumuli di materie prime grezze (carbone, ghiaia, sabbia, minerale di ferro, calcare) in box di cemento, col nastro trasportatore che li carica:
 // ogni cumulo ha sagoma irregolare, strati dal piede scuro al colmo chiaro (luce da nord-ovest), solchi di erosione, massi e ghiaia sparsa, tracce della pala
 stockpile(g,f){const w=f.w,h=f.h,H=(i,k)=>hs(i,f.s|0,DC.seed+k),n=w>h*1.4?3:2,bw=w/n;
  const MAT=[['#18181b','#2b2b30','#4a4a52','#666670'],['#5f5a4e','#8a8474','#b3ad9a','#d2ccb8'],['#7e6340','#b38f5c','#d9b98a','#ecd9b2'],['#4a2618','#7a422b','#a8653f','#c98a63'],['#666b70','#9aa0a6','#c4c9ce','#e3e6e9']];
  const m0=(H(0,1)*MAT.length)|0;
  g.fillStyle='rgba(40,36,30,.38)';g.fillRect(-w/2,-h/2,w,h);                                                            // piazzale di stoccaggio
  g.fillStyle='rgba(0,0,0,.18)';for(let i=0;i<14;i++){g.beginPath();g.ellipse((H(i,40)-.5)*w,(H(i,41)-.5)*h,6+H(i,42)*16,3+H(i,43)*6,H(i,44)*3,0,TAU);g.fill()}   // macchie
  for(let i=1;i<n;i++){const x=-w/2+i*bw;g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-1,-h/2+6,7,h*.62);g.fillStyle='#8a867e';g.fillRect(x-3,-h/2+4,6,h*.62);g.fillStyle='#a6a29a';g.fillRect(x-3,-h/2+4,2,h*.62)}   // muri dei box
  const blob=(cx,cy,rx,ry,sd)=>{g.beginPath();const N=26;for(let i=0;i<=N;i++){const t=i/N*TAU,r=1+.13*Math.sin(t*3+H(sd,2)*6)+.08*Math.sin(t*5+H(sd,3)*6)+.05*Math.sin(t*9+H(sd,4)*6);g.lineTo(cx+Math.cos(t)*rx*r,cy+Math.sin(t)*ry*r)}g.closePath()};
  const tops=[];
  for(let i=0;i<n;i++){const M2=MAT[H(i,5)<.3?(H(i,6)*MAT.length)|0:m0],cx=-w/2+(i+.5)*bw+(H(i,7)-.5)*bw*.12,cy=(H(i,8)-.5)*h*.1+h*.04,rx=bw*.43,ry=h*.4,tx=cx-rx*.18,ty=cy-ry*.22;tops.push([tx,ty]);
   g.fillStyle='rgba(0,0,0,.32)';blob(cx+6,cy+8,rx,ry,i*7);g.fill();                                                  // ombra
   for(let j=0;j<34;j++){const t=H(i*50+j,9)*TAU,d=.92+H(i*50+j,10)*.3,sz=1.5+H(i*50+j,11)*3;g.fillStyle=M2[j%3==0?3:j%3==1?1:0];g.fillRect(cx+Math.cos(t)*rx*d,cy+Math.sin(t)*ry*d,sz,sz*.8)}   // ghiaia sparsa al piede
   [[1,0],[.84,1],[.62,1],[.42,2],[.2,3]].forEach(([k,c],l)=>{g.fillStyle=l==2?`rgba(255,255,255,.08)`:M2[c];blob(tx+(cx-tx)*k,ty+(cy-ty)*k,rx*k,ry*k,i*7+l+1);g.fill()});   // strati: piede scuro, colmo chiaro
   g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1.2;for(let j=0;j<11;j++){const t=j/11*TAU+H(i*20+j,12)*.35;g.beginPath();g.moveTo(tx+Math.cos(t)*rx*.16,ty+Math.sin(t)*ry*.16);g.quadraticCurveTo(tx+Math.cos(t+.15)*rx*.55,ty+Math.sin(t+.15)*ry*.55,cx+Math.cos(t)*rx*.92,cy+Math.sin(t)*ry*.92);g.stroke()}   // solchi di erosione
   for(let j=0;j<7;j++){const t=H(i*30+j,13)*TAU,d=.3+H(i*30+j,14)*.6,x=tx+(cx-tx)*d+Math.cos(t)*rx*d,y=ty+(cy-ty)*d+Math.sin(t)*ry*d,r=2.5+H(i*30+j,15)*4.5;
    g.fillStyle=M2[3];g.beginPath();for(let q=0;q<6;q++){const a=q/6*TAU+H(j,16),rq=r*(.7+H(j*6+q,17)*.5);g.lineTo(x+Math.cos(a)*rq,y+Math.sin(a)*rq)}g.closePath();g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;g.stroke()}   // massi
   if(H(i,18)<.6){const sx=cx+rx*.55,sy=cy+ry*.7;g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=3;g.setLineDash([2,3]);for(const o of[-5,5]){g.beginPath();g.moveTo(sx+o,sy+h*.3);g.quadraticCurveTo(sx+o+10,sy+10,sx+o-4,sy);g.stroke()}g.setLineDash([])}}   // tracce della pala
  // nastro trasportatore: tramoggia sul bordo, telaio con sostegni, nastro e rulli; scarica sul colmo del primo cumulo
  const A=[-w/2-4,-h/2+4],B=tops[0],L=Math.hypot(B[0]-A[0],B[1]-A[1]),an=Math.atan2(B[1]-A[1],B[0]-A[0]);
  g.save();g.translate(A[0],A[1]);g.rotate(an);
  g.fillStyle='rgba(0,0,0,.3)';g.fillRect(4,2,L,12);
  for(let x=10;x<L-6;x+=20){g.fillStyle='#2a2d33';g.fillRect(x-2,-8,4,16)}                                                 // sostegni
  g.fillStyle='#3a3e45';g.fillRect(0,-5,L,10);g.fillStyle='#1d1f23';g.fillRect(0,-3,L,6);
  g.strokeStyle='#8d949c';g.lineWidth=1.2;g.setLineDash([2,5]);g.beginPath();g.moveTo(0,0);g.lineTo(L,0);g.stroke();g.setLineDash([]);
  g.fillStyle=MAT[m0][2];for(let x=6;x<L-4;x+=9){g.fillRect(x,-2,4,3)}                                                      // materiale sul nastro
  g.restore();
  g.fillStyle='#4a4f57';g.fillRect(A[0]-11,A[1]-11,22,22);g.fillStyle='#1d1f23';g.fillRect(A[0]-7,A[1]-7,14,14);g.strokeStyle='#e6b422';g.lineWidth=1.5;g.strokeRect(A[0]-11,A[1]-11,22,22);   // tramoggia
  if(H(9,19)<.75){const p=tops[n-1],x=p[0]+bw*.32,y=p[1]+h*.3;g.save();g.translate(x,y);g.rotate(-2.2+H(9,20));                                                 // pala gommata
   g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-9,-5,22,14);g.fillStyle='#d9a400';g.fillRect(-11,-6,20,12);g.fillStyle='#2b2b30';g.fillRect(-4,-4,7,8);g.fillStyle='#7b8088';g.fillRect(9,-8,5,16);g.restore()}},
 // rampa di lancio: cerchio di cemento, anello di sicurezza, bruciature, fossa dei gas di scarico, condotte del carburante e torri di servizio
 // bacino della nave spaziale (spazioporto): telaio d'acciaio, guide gialle tratteggiate e passerelle. È disegno a terra: la nave (ostacolo) ci sta sopra,
 // e nella visuale termica non compare (prima faceva parte dello sprite della nave, vedi AGart.js)
 drydock(g,f){const hw=f.w/2,hh=f.h/2;g.lineCap='butt';
  g.strokeStyle='#21262d';g.lineWidth=14;g.strokeRect(-hw-10,-hh-10,f.w+20,f.h+20);
  g.strokeStyle='#e6b422';g.lineWidth=3;g.setLineDash([16,14]);g.strokeRect(-hw-10,-hh-10,f.w+20,f.h+20);g.setLineDash([]);
  g.strokeStyle='#4b5363';g.lineWidth=4;g.beginPath();
  for(let x=-hw*.7;x<=hw*.7;x+=55){g.moveTo(x,-hh-10);g.lineTo(x,-hh*.42);g.moveTo(x,hh+10);g.lineTo(x,hh*.42)}g.stroke()},
 launchpad(g,f){const r=f.r;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.arc(3,4,r,0,TAU);g.fill();g.fillStyle='#71767d';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
  const gr=g.createRadialGradient(0,0,r*.08,0,0,r*.78);gr.addColorStop(0,'rgba(12,10,8,.85)');gr.addColorStop(1,'rgba(12,10,8,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.78,0,TAU);g.fill();
  g.strokeStyle='#d9b300';g.lineWidth=4;g.setLineDash([14,10]);g.beginPath();g.arc(0,0,r-8,0,TAU);g.stroke();g.setLineDash([]);
  g.fillStyle='#24272c';g.fillRect(-r*.16,r*.12,r*.32,r*.84);g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1;g.strokeRect(-r*.16,r*.12,r*.32,r*.84);
  g.strokeStyle='#c0392b';g.lineWidth=3;g.beginPath();g.moveTo(-r,-r*.3);g.lineTo(-r*.3,-r*.3);g.moveTo(r,-r*.3);g.lineTo(r*.3,-r*.3);g.stroke();
  for(const[x,y]of[[-r*.55,-r*.55],[r*.55,-r*.55]]){g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-6,y-6,16,16);g.fillStyle='#8d949c';g.fillRect(x-8,y-8,16,16);g.strokeStyle='#2c3036';g.lineWidth=1;g.strokeRect(x-8,y-8,16,16);g.beginPath();g.moveTo(x-8,y-8);g.lineTo(x+8,y+8);g.stroke()}},
 // cortile di deposito: fondo scuro, bordo di sicurezza, stalli numerati
 yard(g,f){const w=f.w,h=f.h;g.fillStyle='rgba(14,16,20,.3)';g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='rgba(217,179,0,.7)';g.lineWidth=3;g.setLineDash([10,8]);g.strokeRect(-w/2+3,-h/2+3,w-6,h-6);g.setLineDash([]);
  g.strokeStyle='rgba(235,235,235,.3)';g.lineWidth=1.4;g.beginPath();for(let x=-w/2+34;x<w/2-10;x+=34){g.moveTo(x,-h/2+8);g.lineTo(x,-h/2+34);g.moveTo(x,h/2-8);g.lineTo(x,h/2-34)}g.stroke();
  for(let i=0;i<5;i++){g.fillStyle='rgba(5,5,8,.14)';g.beginPath();g.ellipse((hs(i,1,f.s)-.5)*w*.8,(hs(i,2,f.s)-.5)*h*.8,8+hs(i,3,f.s)*14,5+hs(i,4,f.s)*8,hs(i,5,f.s)*3,0,TAU);g.fill()}},
 // cava: fossa a gradoni irregolari, sempre più scura verso il fondo, con rampa a spirale e pozza
 pit(g,f){pitDraw(g,f)}};
// ----- immagini calcolate punto per punto (cava, laghetti della versione fantasy) -----
// rumore ripetibile 256×256 già pronto (0…1): pxN(x,y) lo legge sfumando fra i punti, molto più veloce che ricalcolarlo
let PXN=null;
function pxInit(){const N=256,A=PXN=new Float32Array(N*N);let a=.5,t=0;for(let o=0,p=8;o<5;o++,p*=2,a*=.55){t+=a;for(let j=0;j<N;j++){const v=j*p/N,b=v|0,k=v-b,ky=k*k*(3-2*k);for(let i=0;i<N;i++){const u=i*p/N,c=u|0,f=u-c,fx=f*f*(3-2*f),m=(c+1)%p,n=(b+1)%p,A0=hs(c,b,611+o),B0=hs(m,b,611+o),C0=hs(c,n,611+o),D0=hs(m,n,611+o);A[j*N+i]+=a*(A0+(B0-A0)*fx+(C0-A0)*ky+(A0-B0-C0+D0)*fx*ky)}}}for(let i=0;i<N*N;i++)A[i]=clamp((A[i]/t-.5)*1.7+.5,0,1)}
function pxN(x,y){const i=Math.floor(x),j=Math.floor(y),f=x-i,k=y-j,a=(j&255)*256,b=((j+1)&255)*256,c=i&255,d=(i+1)&255,A=PXN;return(A[a+c]*(1-f)+A[a+d]*f)*(1-k)+(A[b+c]*(1-f)+A[b+d]*f)*k}
const PXC=new WeakMap();   // immagine pronta di ogni elemento (una per mappa e per versione della grafica): [chiave, tela]
function pxImg(f,key,mk){const q=PXC.get(f);if(q&&q[0]===key)return q[1];if(!PXN)pxInit();const c=mk();PXC.set(f,[key,c]);return c}
// ----- CAVA: gradoni con le pareti a strati, rampa, ombre portate, massi, pozza sul fondo -----
const PIT_MAX=640;                       // lato massimo dell'immagine della fossa (px): più alto = più nitida e più lenta da preparare
const PIT_L=[1,.82,.64,.47,.31,.17];     // bordi dei gradoni (parte del raggio)
// colori: terreno attorno, ripiani, strati delle pareti, rampa, fango del fondo, acqua, massi
const PIT_P=[{rim:'#7f7c72',bench:'#77756e',str:['#908d84','#6a645b','#7d5644','#9c9789','#535159'],ramp:'#98958a',mud:'#413e3a',wat:'#2a6f7c',rock:'#85837c'},
 {rim:'#a5946f',bench:'#ab9771',str:['#c2ab7c','#9c7c50','#b0764a','#d2c090','#8a6844'],ramp:'#c6b286',mud:'#75614a',wat:'#4a938c',rock:'#bdb095'},
 {rim:'#928f83',bench:'#99958a',str:['#b3aea0','#85806f','#8f7a62','#bdb8a8','#6f6b62'],ramp:'#b0ab9c',mud:'#5c574c',wat:'#4a8a8c',rock:'#a5a195'}];   // sci-fi · moderna (calcare) · moderna su terreni grigi (granito)
const pitShape=(f,t)=>1+.16*Math.sin(t*3+hs(1,2,f.s)*6)+.08*Math.sin(t*7+hs(3,4,f.s)*6);
function pitMake(f,P){const R=f.r,E=R*1.4,K=Math.min(1.5,PIT_MAX/(2*E)),N=Math.ceil(2*E*K),H=new Float32Array(N*N),Q=new Float32Array(N*N),W=new Uint8Array(N*N),D=R*.075,ca=Math.cos(f.a||0),sa=Math.sin(f.a||0),lx=-.6*ca-.8*sa,ly=.6*sa-.8*ca,o1=hs(5,6,f.s)*256,o2=hs(7,8,f.s)*256,SH=new Float32Array(722);
 for(let i=0;i<722;i++)SH[i]=pitShape(f,i/720*TAU);
 for(let j=0,p=0;j<N;j++)for(let i=0;i<N;i++,p++){const x=(i+.5)/K-E,y=(j+.5)/K-E,r=Math.hypot(x,y),t=Math.atan2(y,x),v=(t<0?t+TAU:t)/TAU*720,vi=v|0,q=r/(R*(SH[vi]+(SH[vi+1]-SH[vi])*(v-vi)));if(q>1.26){Q[p]=2;continue}
  const n=pxN(x*.35+o1,y*.35+o2),m=pxN(x*1.7+o2,y*1.7+o1),u=q+(n-.5)*.075+(m-.5)*.022;let h=0;for(const L of PIT_L){const k=(L+.036-u)/.06;if(k<=0)break;h-=k>=1?1:k*k*(3-2*k)}
  let w=0;const a=((t-1)%TAU+TAU)%TAU/4.4;if(a<=1.02){const d=Math.abs(q-(1-.84*a))*R,e=1-smooth(6.5,12,d+(m-.5)*3);if(e>0){h+=(-a*6-h)*e;w=e}}
  if(u>1)h+=.35*Math.exp(-Math.pow((u-1.06)/.04,2));H[p]=h+(m-.5)*(w>.5?.05:.2)+(pxN(x*4+9,y*4+3)-.5)*.1;Q[p]=u;W[p]=w*255}
 const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),I=g.createImageData(N,N),O=I.data,C=k=>cRGB(P[k]),rim=C('rim'),ben=C('bench'),ram=C('ramp'),mud=C('mud'),wat=C('wat'),str=P.str.map(cRGB),ST=[3,7,12,19,29,42].map(d=>[Math.round(lx*d*K),Math.round(ly*d*K),d]);
 for(let j=1,p;j<N-1;j++)for(let i=1;i<N-1;i++){p=j*N+i;const u=Q[p];if(u>1.25)continue;const h=H[p],gx=(H[p+1]-H[p-1])*D*K*.5,gy=(H[p+N]-H[p-N])*D*K*.5,sl=Math.hypot(gx,gy),x=(i+.5)/K-E,y=(j+.5)/K-E,m=pxN(x*2.3+o1,y*2.3+o2),fi=pxN(x*7+o2,y*7+o1),w=W[p]/255;
  let b=clamp(1-(gx*lx+gy*ly)*.6,.45,1.36),s=0;for(const[X,Y,d]of ST){const a=i+X,e=j+Y;if(a<0||e<0||a>=N||e>=N)break;const v=((H[e*N+a]-h)*D-d*.5)/5;if(v>s)s=v}b*=1-.5*Math.min(1,s);b*=1+h*.052;
  let A=u>1.02?rim:ben;const wl=smooth(.28,.75,sl)*(1-w);const gv=smooth(.55,.8,pxN(x*.55+o2,y*.55+o1))*.5;let R0=A[0]+(str[0][0]-A[0])*gv,G0=A[1]+(str[0][1]-A[1])*gv,B0=A[2]+(str[0][2]-A[2])*gv;
  if(wl>0){const z=-h*5.2+pxN(x*.8,y*.8+40)*2.4,k=z|0,S=str[((k%5)+5)%5],T=str[(((k+1)%5)+5)%5],e=smooth(.72,1,z-k);R0+=(S[0]+(T[0]-S[0])*e-R0)*wl;G0+=(S[1]+(T[1]-S[1])*e-G0)*wl;B0+=(S[2]+(T[2]-S[2])*e-B0)*wl}
  if(w){R0+=(ram[0]-R0)*w*.85;G0+=(ram[1]-G0)*w*.85;B0+=(ram[2]-B0)*w*.85}
  const mk=smooth(.21,.13,u)*(1-w*.6);if(mk){R0+=(mud[0]-R0)*mk;G0+=(mud[1]-G0)*mk;B0+=(mud[2]-B0)*mk}
  b*=.8+m*.28+fi*.2;let al=u<1?1:1-smooth(1.04,1.2,u+(m-.5)*.16);
  const wa=smooth(.128,.112,u+(m-.5)*.02);if(wa){const v=.8+pxN(x*.9,y*2.2)*.45+(.115-u)*1.2;R0+=(wat[0]*v-R0)*wa;G0+=(wat[1]*v-G0)*wa;B0+=(wat[2]*v-B0)*wa;b+=(1-b)*wa*.85}
  const q=p*4;O[q]=clamp(R0*b,0,255);O[q+1]=clamp(G0*b,0,255);O[q+2]=clamp(B0*b,0,255);O[q+3]=255*al}
 g.putImageData(I,0,0);return c}
// masso sfaccettato con la sua ombra · c: colore, s: seme
function pitRock(g,x,y,r,c,s){const n=5+(hs(s,1,7)*3|0),a0=hs(s,2,7)*TAU,P=[];for(let i=0;i<n;i++){const a=a0+i*TAU/n,q=r*(.75+.4*hs(s,i,9));P.push([x+Math.cos(a)*q,y+Math.sin(a)*q*.86])}const pa=(dx,dy,k)=>{g.beginPath();for(const p of P)g.lineTo(x+(p[0]-x)*k+dx,y+(p[1]-y)*k+dy);g.closePath()};
 pa(r*.35,r*.5,1.05);g.fillStyle='rgba(15,10,5,.34)';g.fill();pa(0,0,1);g.fillStyle=cMix(c,(hs(s,3,7)-.6)*.22);g.fill();if(r>1.8){g.strokeStyle='rgba(20,14,8,.5)';g.lineWidth=.7;g.stroke();pa(-r*.16,-r*.2,.56);g.fillStyle='rgba(255,248,225,.26)';g.fill()}}
// il punto a distanza k (parte del raggio) in direzione t
const pitAt=(f,t,k)=>{const r=f.r*k*pitShape(f,t);return[Math.cos(t)*r,Math.sin(t)*r]};
function pitBase(g,f,P,key){const R=f.r,E=R*1.4,im=pxImg(f,'cava'+key,()=>pitMake(f,P)),H=(i,k)=>hs(i,f.s|0,k+300);g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,-E,-E,2*E,2*E);g.lineCap='round';g.lineJoin='round';
 const sp=o=>{g.beginPath();for(let t=0;t<=1.001;t+=.02){const[x,y]=pitAt(f,t*4.4+1,1-.84*t),l=Math.hypot(x,y)||1;g.lineTo(x+x/l*o,y+y/l*o)}};
 for(const o of[-5.4,-2.6,2.2,5]){sp(o);g.strokeStyle='rgba(40,28,14,.26)';g.lineWidth=1.9;g.setLineDash([26,5,48,9]);g.stroke()}sp(-4);g.strokeStyle='rgba(30,20,10,.3)';g.lineWidth=1.6;g.setLineDash([1.4,2.6]);g.stroke();sp(3.6);g.stroke();g.setLineDash([]);   // solchi e impronte sulla rampa
 g.strokeStyle='rgba(30,20,10,.42)';for(let i=0;i<14;i++){const t=H(i,1)*TAU,k=1.03+H(i,2)*.07;g.lineWidth=.7+H(i,3)*.8;g.beginPath();for(let n=0;n<4;n++){const q=pitAt(f,t+n*.05+(H(i*5+n,4)-.5)*.02,k+(H(i*5+n,5)-.5)*.025);g.lineTo(q[0],q[1])}g.stroke()}   // crepe sull'orlo
 const n=Math.min(150,R*.75|0);for(let i=0;i<n;i++){const l=H(i,6)*6|0,t=H(i,7)*TAU,q=pitAt(f,t,PIT_L[l]-.015-Math.pow(H(i,8),2)*.11),a=((t-1)%TAU+TAU)%TAU/4.4;if(a<=1&&Math.abs(Math.hypot(q[0],q[1])/(R*pitShape(f,t))-(1-.84*a))*R<9||l==5&&H(i,8)>.4)continue;pitRock(g,q[0],q[1],.8+Math.pow(H(i,9),3)*Math.min(8,R*.042),P.rock,i*7+(f.s|0))}   // frane ai piedi delle pareti
 for(let i=0;i<22;i++){const t=H(i,10)*TAU,q=pitAt(f,t,1.05+H(i,11)*.16);pitRock(g,q[0],q[1],1+H(i,12)*H(i,13)*6,P.rock,i*13+(f.s|0))}   // massi attorno
 for(let i=0;i<5;i++){const l=1+H(i,14)*4|0,t=H(i,15)*TAU,k=(PIT_L[l]+PIT_L[l+1])/2+.015;for(let m=0;m<6;m++)for(const w of[0,.03]){const q=pitAt(f,t+m*5/(R*k),k+w);g.fillStyle='rgba(20,14,8,.7)';g.beginPath();g.arc(q[0],q[1],.95,0,TAU);g.fill();g.fillStyle='rgba(255,245,220,.35)';g.fillRect(q[0]-1.4,q[1]-1.5,1.4,.7)}}   // fori per le mine
 g.strokeStyle='rgba(225,245,245,.5)';g.lineWidth=.9;for(let i=0;i<4;i++){const y=(i-1.5)*R*.028,w=R*(.03+H(i,16)*.03),x=(H(i,17)-.5)*R*.05;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x,y-1.6,x+w,y);g.stroke()}g.restore()}   // riflessi sull'acqua
function pitDraw(g,f){const md=typeof modOn!=='undefined'&&modOn?1:0,ex=thExt(),pi=md&&(ex==='nep'||ex==='moon')?2:md,P=PIT_P[pi],R=f.r,H=(i,k)=>hs(i,f.s|0,k+700);pitBase(g,f,P,pi);
 for(let i=0;i<7;i++){const t=1.25+i*.62,q=pitAt(f,t,1-.84*(t-1)/4.4+.075/Math.max(.4,1-(t-1)*.12));g.fillStyle='rgba(0,0,0,.35)';g.fillRect(q[0]+.6,q[1]+1,2.6,2.6);g.fillStyle=md?'#e8731f':'#2a2d33';g.fillRect(q[0]-1.3,q[1]-1.3,2.6,2.6);g.fillStyle=md?'#fff4e4':'#7fe9ff';g.beginPath();g.arc(q[0],q[1],.9,0,TAU);g.fill();if(!md){g.fillStyle='rgba(110,230,255,.16)';g.beginPath();g.arc(q[0],q[1],5,0,TAU);g.fill()}}   // paletti lungo la rampa: luci (sci-fi) o coni (moderna)
 if(f.cv){const Q=[[R*.12,0],[R*.6,-20],[R+40,-40]];g.lineCap='round';g.lineJoin='round';const ln=(c,wd,dx,dy)=>{g.beginPath();Q.forEach((q,i)=>i?g.lineTo(q[0]+dx,q[1]+dy):g.moveTo(q[0]+dx,q[1]+dy));g.strokeStyle=c;g.lineWidth=wd;g.stroke()};   // nastro dal fondo della fossa al frantoio
  ln('rgba(0,0,0,.34)',13,5,7);ln('#17191c',12.6,0,0);ln(md?'#d9a21f':'#565d67',11,0,0);ln('#1b1d21',7.4,0,0);g.lineCap='butt';g.setLineDash([1.2,4.4]);ln('#5a616b',7.4,0,0);g.setLineDash([]);ln('#24262b',5.6,0,0);
  for(let i=0;i<2;i++){const a=Q[i],b=Q[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;for(let d=4,n=0;d<L-3;d+=2.6,n++){const k=H(n+i*200,1);if(k<.22)continue;const o=(H(n+i*200,2)-.5)*3.6;pitRock(g,a[0]+ux*d-uy*o,a[1]+uy*d+ux*o,.8+k*1.3,P.rock,n+i*200)}   // il materiale sul nastro
   for(let d=16;d<L;d+=34){const x=a[0]+ux*d,y=a[1]+uy*d;g.save();g.translate(x,y);g.rotate(Math.atan2(uy,ux));g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,-8,3,20);g.fillStyle='#3a3f47';g.fillRect(-1.5,-8.6,3,17.2);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-1.5,-8.6,1,17.2);g.restore()}}
  for(const q of Q){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(q[0]-5,q[1]-3,13,13);g.fillStyle='#15171a';g.fillRect(q[0]-7,q[1]-7,14,14);g.fillStyle=md?'#c98f1a':'#4a5059';g.fillRect(q[0]-6,q[1]-6,12,12);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(q[0]-6,q[1]-6,12,2);g.fillStyle='#1d2024';g.beginPath();g.arc(q[0],q[1],3.4,0,TAU);g.fill();g.fillStyle='#8d949c';g.beginPath();g.arc(q[0],q[1],1.3,0,TAU);g.fill()}}}
// pavimentazione intorno agli edifici (marciapiede, piazzale, aia o giardino a seconda di o.fz); isole separate (set: 0 terraferma, 1 isole)
// colore (o.ycol: il pavimento della zona) e larghezza (o.ye) li sceglie il generatore (gCourt in AGgen.js)
function pForecourt(g,x0,y0,isle){const a=DC.OI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const o of a){if(o.t!='b'||o.sp||o.rb||o.nfz||o.ty!='house'||!!o.is!==!!isle)continue;g.save();g.translate(o.x,o.y);g.rotate(o.a);   // nfz: niente piazzale (es. tribuna coperta dell'arena)
  const fz=o.fz||1;
  const base=o.ycol||(fz==4?'#6f9a58':'#484d55');   // pavimento della zona (giardino delle isole: prato)
  const exp=o.ye||12;
  g.lineJoin='round';
  // base del piazzale (niente stroke / bordo)
  for(const q of o.pr){qp(g,q,-exp);g.fillStyle=base;g.fill()}
  // macchie di colore / usura
  const sd=(o.id|0)*19+5;
  for(let i=0;i<6;i++){
   if(hs(i,sd,DC.seed)<.35)continue;
   const ang=hs(i,sd,DC.seed+1)*TAU;
   const dist=o.r*(.3+hs(i,sd,DC.seed+2)*.7)+exp*hs(i,sd,DC.seed+3);
   const ox=Math.cos(ang)*dist,oy=Math.sin(ang)*dist;
   const rw=8+hs(i,sd,DC.seed+4)*22,rh=6+hs(i,sd,DC.seed+5)*16;
   g.save();g.translate(ox,oy);g.rotate(hs(i,sd,DC.seed+6)*TAU);
   g.fillStyle=hs(i,sd,DC.seed+7)<.5?'rgba(0,0,0,.08)':'rgba(255,255,255,.07)';
   g.beginPath();g.ellipse(0,0,rw,rh,0,0,TAU);g.fill();
   g.restore();
  }
  // stradine / corsie sul piazzale
  for(let i=0;i<3;i++){
   if(hs(i,sd,DC.seed+10)<.4)continue;
   const ang=hs(i,sd,DC.seed+11)*TAU;
   const len=o.r*(.6+hs(i,sd,DC.seed+12)*.8)+exp;
   const c=Math.cos(ang),s=Math.sin(ang);
   g.strokeStyle='rgba(55,58,62,.35)';g.lineWidth=5+hs(i,sd,DC.seed+13)*6;
   g.beginPath();g.moveTo(-c*len*.5,-s*len*.5);g.lineTo(c*len*.5,s*len*.5);g.stroke();
   g.strokeStyle='rgba(200,205,210,.2)';g.lineWidth=1.5;
   g.beginPath();g.moveTo(-c*len*.5,-s*len*.5);g.lineTo(c*len*.5,s*len*.5);g.stroke();
  }
  // griglia leggera solo se cementato urbano
  if(fz==1){
   g.strokeStyle='rgba(255,255,255,.10)';g.lineWidth=1;
   for(const q of o.pr)if(q.k=='r'){
    g.beginPath();
    for(let x=q.x-q.a-exp;x<q.x+q.a+exp;x+=20){g.moveTo(x,q.y-q.b-exp);g.lineTo(x,q.y+q.b+exp)}
    for(let y=q.y-q.b-exp;y<q.y+q.b+exp;y+=20){g.moveTo(q.x-q.a-exp,y);g.lineTo(q.x+q.a+exp,y)}
    g.stroke();
   }
  }
  // piccole crepe
  for(let i=0;i<4;i++){
   if(hs(i,sd,DC.seed+20)<.45)continue;
   const ang=hs(i,sd,DC.seed+21)*TAU;
   const dist=o.r*(.4+hs(i,sd,DC.seed+22)*.5);
   let x=Math.cos(ang)*dist,y=Math.sin(ang)*dist;
   g.strokeStyle='rgba(20,22,26,.25)';g.lineWidth=1;
   g.beginPath();g.moveTo(x,y);
   for(let k=0;k<3;k++){x+=(hs(i,k,sd)-.5)*14;y+=(hs(i,k+4,sd)-.5)*12;g.lineTo(x,y)}
   g.stroke();
  }
  g.restore()}}

// oggetti del cortile, dal piano o.yd (gCourt in AGgen.js): coordinate dell'edificio, a = verso (fuori dal muro), c = colore o variante
const YDD={
 bay(g,q){g.strokeStyle='rgba(235,235,235,.7)';g.lineWidth=1.5;g.beginPath();for(const v of[-11,11]){g.moveTo(-12,v);g.lineTo(12,v)}g.stroke();   // posto auto: due strisce, l'auto col muso verso il muro
  if(q.c>=0)car(g,0,0,Math.PI,CAR_COL[q.c%CAR_COL.length],22,10)},
 truck(g,q){fR(g,-16,-9,4,18,'rgba(230,180,40,.55)');truck(g,1,0,Math.PI,CAR_COL[q.c%CAR_COL.length],28,11)},   // camion in retromarcia alla baia
 bush(g,q){fE(g,1,2,7,5,'rgba(0,0,0,.2)',0);fE(g,0,0,7,5,q.c&1?'#3f8a3a':'#2f6b2e',0);fC(g,-2,-1.5,2,'rgba(200,240,140,.22)')},
 lamp(g){stLamp(g,0,0)},
 box(g){fR(g,-7,-5,14,10,'#3a4048');fR(g,-6,-4,12,2.5,'#2a3038')},
 crate(g,q){veh(g,'ycrate',0,0,0,['#8a6a3a','#6e5232','#a08050','#7a5c34'][q.c&3])},   // cassa da cortile: disegno in AGbake.js (distruttibile)
 manhole(g){fC(g,0,0,5,'#2a2c30');g.strokeStyle='rgba(180,185,190,.6)';g.lineWidth=1.2;g.beginPath();g.arc(0,0,4,0,TAU);g.stroke()},
 sign(g,q){fC(g,1,1.5,4.2,'rgba(0,0,0,.25)');fC(g,0,0,4.2,q.c&1?'#f1c40f':'#c0392b');fC(g,0,0,1.6,'#eee')},
 bins(g,q){for(const v of[-4,4]){fR(g,-3,v-3,6,6,['#2e6f3e','#59616a','#2e86c1','#59616a'][q.c&3]);g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.8;g.strokeRect(-3,v-3,6,6)}}};
function pForecourtDetails(g,x0,y0,isle){const a=DC.OI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const o of a){if(!o.yd||!o.yd.length||!!o.is!==!!isle)continue;g.save();g.translate(o.x,o.y);g.rotate(o.a);
  for(const q of o.yd){const D=YDD[q.k];if(!D)continue;g.save();g.translate(q.x,q.y);g.rotate(q.a||0);try{D(g,q)}catch(e){}g.restore()}
  g.restore()}}

// strade: marciapiedi → asfalto → segnaletica → usura; sterrati a parte
const ROAD_COL={hw:'#2f3237',av:'#363940',st:'#3b3e44',al:'#44474d',dr:'#4a4d52'};
// strisce pedonali luminose ciano (alone esterno, alone interno, striscia, anima): uguali in tutti gli ambienti
function pZebra(g,x0,y0){const x1=x0+CH,y1=y0+CH;
 for(const j of M.junc){if(j.x<x0-120||j.x>x1+120||j.y<y0-120||j.y>y1+120)continue;g.save();g.translate(j.x,j.y);g.rotate(j.a);const d=j.w/2+9,L=j.w*.5;
  const zebra=(e,col)=>{g.fillStyle=col;for(const[ax,ay]of[[1,0],[-1,0],[0,1],[0,-1]])for(let k=-L;k<=L;k+=7){if(ax)g.fillRect(ax*d-2-e,k-1.8-e,4+2*e,3.6+2*e);else g.fillRect(k-1.8-e,ay*d-2-e,3.6+2*e,4+2*e)}};
  zebra(4,'rgba(0,230,255,.07)');zebra(2,'rgba(0,230,255,.16)');zebra(0,'#5ff2ff');zebra(-1,'#e6ffff'); // alone esterno, alone interno, striscia, anima
  g.restore()}
 pWalkLights(g,x0,y0)}
// linea tratteggiata luminosa su entrambi i lati delle strade asfaltate, sul bordo del marciapiede: 1 luce, 2 spazi vuoti, 1 luce… (passo come le strisce pedonali)
// più debole delle strisce · si interrompe sugli incroci (lì ci sono le strisce) · dipinta nello sfondo dopo il crepuscolo: in partita non costa nulla
const WALK_L=4,WALK_GAP=57;            // lunghezza di una luce e spazio fino alla successiva (px): 4+17 = 21 = tre passi delle strisce pedonali
function pWalkLights(g,x0,y0){const x1=x0+CH,y1=y0+CH,rs=M.roads.filter(r=>r.ty!=1&&r.sw&&hit(r.bb,x0-30,y0-30,x1+30,y1+30));if(!rs.length)return;
 g.save();g.beginPath();g.rect(x0-2,y0-2,CH+4,CH+4);   // ritaglio: tutto il blocco tranne i riquadri degli incroci
 for(const j of M.junc||[]){if(j.x<x0-150||j.x>x1+150||j.y<y0-150||j.y>y1+150)continue;const h=j.w/2+16,c=Math.cos(j.a),s=Math.sin(j.a),P=[[-h,-h],[-h,h],[h,h],[h,-h]];   // verso opposto: buco
  P.forEach(([u,v],k)=>{const x=j.x+u*c-v*s,y=j.y+u*s+v*c;k?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()}
 g.clip('evenodd');g.lineCap='butt';g.lineJoin='round';g.setLineDash([WALK_L,WALK_GAP]);
 for(const rd of rs)for(const sd of[1,-1]){pline(g,offs(rd.pts,sd*(rd.w/2+8)));
  for(const[w,c]of[[13,'rgba(0,230,255,.018)'],[8,'rgba(0,230,255,.04)'],[3.6,'rgba(80,220,245,.4)'],[1.6,'rgba(225,255,255,.3)']]){g.strokeStyle=c;g.lineWidth=w;g.stroke()}}   // alone esterno, alone interno, luce, anima: metà forza delle strisce
 g.setLineDash([]);g.restore()}
// segnaletica luminosa delle strade (stile Syndicate Wars): ogni linea = alone largo e sfumato + linea colorata + anima chiara · niente shadowBlur (sfondo veloce da preparare)
// rs = strade del blocco · città: da pRoads · ambienti con tema (base lunare, Marte, Tritone…): da paintTile dopo thGrade, così la tinta dell'ambiente non la copre
function pLanes(g,rs){g.lineJoin='round';
 const NEON={c:['255,170,30','#e0aa36','rgba(255,238,190,.75)'],y:['255,170,30','#e0aa36','rgba(255,238,190,.75)']};   // tutte gialle (ambra), meno luminose: [colore dell'alone, linea, anima]
 const glow=(k,w,dash)=>{const N=NEON[k];if(dash)g.setLineDash(dash);
  g.strokeStyle='rgba('+N[0]+',.06)';g.lineWidth=w*5;g.stroke();g.strokeStyle='rgba('+N[0]+',.12)';g.lineWidth=w*2.6;g.stroke();   // alone (più tenue)
  g.strokeStyle=N[1];g.lineWidth=w;g.stroke();g.strokeStyle=N[2];g.lineWidth=Math.max(.6,w*.4);g.stroke();if(dash)g.setLineDash([])};
 for(const rd of rs){if(rd.ty==1)continue;const w=rd.w;g.lineCap='butt';
  if(w>=44){for(const d of[-w/2+4,w/2-4]){pline(g,offs(rd.pts,d));glow('c',2)}}
  if(w>=64){pline(g,rd.pts);g.strokeStyle='#585c63';g.lineWidth=7;g.stroke();for(const d of[-w/4,w/4]){pline(g,offs(rd.pts,d));glow('c',2,[22,26])}}
  else if(w>=44){for(const d of[-1.6,1.6]){pline(g,offs(rd.pts,d));glow('y',1.8)}}
  else if(w>=26){pline(g,rd.pts);glow('c',2,[16,18])}}}
function pRoads(g,x0,y0){const x1=x0+CH,y1=y0+CH,rs=M.roads.filter(r=>hit(r.bb,x0,y0,x1,y1));g.lineJoin='round';g.lineCap='round';
 for(const rd of rs){const p=roadPath(rd);
  if(rd.ty==1){g.strokeStyle='rgba(60,45,25,.35)';g.lineWidth=rd.w+14;g.stroke(p)}
  else if(rd.sw){const dk=duskOn();g.strokeStyle=dk?'#2c2f36':'#4d5058';g.lineWidth=rd.w+30;g.stroke(p);g.strokeStyle=dk?'#73777f':'#92959c';g.lineWidth=rd.w+26;g.stroke(p)}
  else{g.strokeStyle='rgba(78,80,74,.55)';g.lineWidth=rd.w+16;g.stroke(p);g.strokeStyle='#23252a';g.lineWidth=rd.w+6;g.stroke(p)}}
 for(const rd of rs){const p=roadPath(rd);
  if(rd.ty==1){g.strokeStyle='#5e4d33';g.lineWidth=rd.w+6;g.stroke(p);g.strokeStyle='#a58c5e';g.lineWidth=rd.w;g.stroke(p);g.strokeStyle='rgba(90,70,40,.4)';g.lineWidth=2.5;for(const d of[-rd.w*.22,rd.w*.22]){pline(g,offs(rd.pts,d));g.stroke()}}
  else{g.strokeStyle=ROAD_COL[rd.cls]||'#3b3e44';g.lineWidth=rd.w;g.stroke(p)}}
 // segnaletica: in città qui; negli ambienti con tema dopo la tinta finale (paintTile), così resta gialla ovunque
 if(!M.th)pLanes(g,rs);
 // strisce pedonali ai crocevia: in città qui; negli ambienti con tema dopo la tinta finale (paintTile), così restano ciano ovunque
 if(!M.th)pZebra(g,x0,y0);
 // usura: rattoppi, crepe, sgommate, tombini
 for(const rd of rs){if(rd.ty==1)continue;const sd=(rd.pts[0][0]*7+rd.pts[0][1]*13)|0;
  for(let i=1;i<rd.pts.length;i++){const q=rd.pts[i];if(q[0]<x0-40||q[0]>x1+40||q[1]<y0-40||q[1]>y1+40)continue;const h=hs(i,sd,DC.seed),h2=hs(i,sd,DC.seed+3),a=Math.atan2(q[1]-rd.pts[i-1][1],q[0]-rd.pts[i-1][0]),o=(h2-.5)*(rd.w-10),nx=-Math.sin(a),ny=Math.cos(a);let x=q[0]+nx*o,y=q[1]+ny*o;
   if(h<.18){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`rgba(${h2<.5?'0,0,0':'110,115,125'},.16)`;g.fillRect(-9-h*20,-4-h2*5,18+h*40,8+h2*10);g.restore()}
   else if(h<.3){g.strokeStyle='rgba(8,8,10,.4)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++)g.lineTo(x+=(hs(i,k,sd)-.3)*10,y+=(hs(i,k+9,sd)-.5)*8);g.stroke()}
   else if(h<.37&&rd.w>=30){g.strokeStyle='rgba(5,5,8,.28)';g.lineWidth=2;for(const d of[-3,3]){g.beginPath();g.moveTo(x-nx*d-Math.cos(a)*14,y-ny*d-Math.sin(a)*14);g.quadraticCurveTo(x+nx*d*1.6,y+ny*d*1.6,x-nx*d+Math.cos(a)*18,y-ny*d+Math.sin(a)*18);g.stroke()}}
   else if(h>.96){g.fillStyle='rgba(20,22,26,.9)';g.strokeStyle='rgba(120,125,135,.6)';g.lineWidth=1;g.beginPath();g.arc(x,y,4.5,0,TAU);g.fill();g.stroke()}}}}
function pRamps(g,x0,y0){for(const r of M.ramps){if(r.x<x0-120||r.x>x0+CH+120||r.y<y0-120||r.y>y0+CH+120)continue;
  g.save();g.translate(r.x,r.y);g.rotate(r.a);const L=160,w=r.w/2+7,gr=g.createLinearGradient(-L/2,0,L/2,0);gr.addColorStop(0,'rgba(10,10,15,.5)');gr.addColorStop(1,'rgba(255,255,250,.28)');
  g.fillStyle=gr;g.fillRect(-L/2,-w,L,2*w);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=2;g.beginPath();for(let x=-L/2+10;x<L/2;x+=16){g.moveTo(x,-w);g.lineTo(x,w)}g.stroke();
  g.strokeStyle='#4a4d54';g.lineWidth=6;g.beginPath();g.moveTo(-L/2,-w);g.lineTo(L/2,-w);g.moveTo(-L/2,w);g.lineTo(L/2,w);g.stroke();g.strokeStyle='#e6b422';g.lineWidth=2;g.setLineDash([8,8]);g.stroke();g.setLineDash([]);g.restore()}}
// acqua con rive (cemento vicino alle città, sabbia altrove), profondità a gradiente, onde; strato separato per ritagliare gli effetti sull'acqua
// tratto di costa (intervallo di v) che può toccare il blocco [x0,x1]×[y0,y1]; null se il mare è lontano
function tileV(x0,y0,x1,y1){if(M.noSea)return null;const C=[[x0,y0],[x1,y0],[x0,y1],[x1,y1]];if(Math.max(...C.map(c=>seaU(c[0],c[1])))<SEA-760)return null;const V=C.map(c=>seaV(c[0],c[1]));return[Math.floor(Math.min(...V)/20)*20-120,Math.max(...V)+120]}   // margini: la spiaggia può essere larga fino a 3 volte
// rumore continuo 0..1 (interpolazione liscia di valori sulla griglia intera)
const nz2=(x,y,sd)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(hs(i,j,sd)*(1-a)+hs(i+1,j,sd)*a)*(1-b)+(hs(i,j+1,sd)*(1-a)+hs(i+1,j+1,sd)*a)*b};
// fattore di spessore delle rive di fiumi e laghi: di solito vicino a 1, a tratti fino a 10 (cambia con continuità lungo la riva)
const bankF=(x,y)=>1+9*Math.pow(nz2(x/260,y/260,DC.seed+501),2.6);
// fattore di spessore delle scarpate (linee di dislivello): da 1 a 3
// fattore di spessore della spiaggia sulla costa del mare: da 1 a 3
const coastF=(x,y)=>1+2*Math.pow(nz2(x/340,y/340,DC.seed+911),1.5);
const lvlF=(x,y)=>1+2*Math.pow(nz2(x/380,y/380,DC.seed+733),1.4);
function bankCol(x,y){return urbAt(x,y)>.38?['#55585f','#9a9da4']:['#a9996a','#d3c590']}
async function pWater(g,x0,y0,S){const x1=x0+CH,y1=y0+CH,Lc=BK.wl,w=Lc.getContext('2d'),pw=DC.NZ.map(n=>w.createPattern(n,'repeat'));
 // rive: due passaggi (prima tutti i bordi, poi tutti gli interni) per evitare giunzioni a festone
 g.lineCap='round';g.lineJoin='round';const segs=[];
 for(const rv of M.rivers){const P=rv.pts;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(Math.max(a[0],b[0])<x0-170||Math.min(a[0],b[0])>x1+170||Math.max(a[1],b[1])<y0-170||Math.min(a[1],b[1])>y1+170)continue;
   const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,c=bankCol(mx,my),k=c[0]=='#55585f'?[26,20]:[22,15],f=bankF(mx,my),rw=rv.wp?(rv.wp[i]+rv.wp[i+1])/2:rv.w;segs.push([a[0],a[1],b[0],b[1],c,rw+4+(k[0]-4)*f,rw+4+(k[1]-4)*f])}}   // riva di spessore variabile lungo il fiume (che ha a sua volta larghezza variabile)
 const tv=tileV(x0,y0,x1,y1);if(tv)for(let v=tv[0];v<tv[1];v+=20){const a=fromUV(coastV(v),v),b=fromUV(coastV(v+20),v+20),c=fromUV(coastV(v)-30,v),f=coastF(a[0],a[1]);segs.push([a[0],a[1],b[0],b[1],bankCol(c[0],c[1]),70*f,58*f])}   // spiaggia di spessore variabile (1-3 volte)
 // laghi: la riva segue la stessa sagoma di bpath (curve quadratiche fra i punti medi), spezzata in tratti per poterne variare lo spessore
 for(const l of M.lakes){if(l.x+l.r*1.4+300<x0||l.x-l.r*1.4-300>x1||l.y+l.r*1.4+300<y0||l.y-l.r*1.4-300>y1)continue;const c=bankCol(l.x,l.y),n=l.a.length,P2=l.a.map((r,i)=>{const t=i/n*TAU;return[l.x+Math.cos(t)*r,l.y+Math.sin(t)*r]}),Q=[];
  for(let i=0;i<n;i++){const p0=P2[(i+n-1)%n],p1=P2[i],p2=P2[(i+1)%n],s0=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],s2=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2];
   for(let k=0;k<6;k++){const t=k/6,u=1-t;Q.push([u*u*s0[0]+2*u*t*p1[0]+t*t*s2[0],u*u*s0[1]+2*u*t*p1[1]+t*t*s2[1]])}}
  for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],f=bankF((a[0]+b[0])/2,(a[1]+b[1])/2);segs.push([a[0],a[1],b[0],b[1],c,30*f,22*f])}}
 for(const pass of[0,1]){for(const s of segs){g.beginPath();g.moveTo(s[0],s[1]);g.lineTo(s[2],s[3]);g.strokeStyle=s[4][pass];g.lineWidth=s[5+pass];g.stroke()}}
 await terBank(g,x0,y0,segs);
 // strato acqua
 w.setTransform(1,0,0,1,0,0);w.clearRect(0,0,Lc.width,Lc.height);w.setTransform(S,0,0,S,-x0*S,-y0*S);w.lineCap='round';w.lineJoin='round';
 // fiumi con sfumatura continua (strati concentrici interpolati tra i valori originali), tratto per tratto: la larghezza cambia lungo il corso
 {
  const NS=12;
  for(const rv of M.rivers){
   const P=rv.pts,WP=rv.wp||P.map(()=>rv.w),seg=[];
   for(let j=0;j<P.length-1;j++){const a=P[j],b=P[j+1],m2=Math.max(WP[j],WP[j+1])/2+10;if(Math.max(a[0],b[0])<x0-m2||Math.min(a[0],b[0])>x1+m2||Math.max(a[1],b[1])<y0-m2||Math.min(a[1],b[1])>y1+m2)continue;seg.push(j)}
   if(!seg.length)continue;
   const rw=rv.w;   // i colori dipendono solo dal rapporto fra gli strati: si calcolano sulla larghezza base, lo spessore su quella locale
   const stops=[
    {w:rw+4,    c:[0x4f,0x9c,0xc0]},
    {w:rw*.8,   c:[0x3f,0x86,0xb0]},
    {w:rw*.5,   c:[0x2f,0x6f,0x9f]},
    {w:rw*.22,  c:[0x28,0x5f,0x8c]}
   ];
   const wMax=rw+4, wMin=rw*.22;
   for(let i=0;i<NS;i++){
    const u=i/(NS-1);
    const lw=wMax+(wMin-wMax)*u;
    let a=0; while(a<stops.length-2 && lw < stops[a+1].w) a++;
    const s0=stops[a], s1=stops[a+1]||s0;
    const tt=clamp((s0.w-lw)/((s0.w-s1.w)||1),0,1);
    const cr=Math.round(s0.c[0]+(s1.c[0]-s0.c[0])*tt);
    const cg=Math.round(s0.c[1]+(s1.c[1]-s0.c[1])*tt);
    const cb=Math.round(s0.c[2]+(s1.c[2]-s0.c[2])*tt);
    w.strokeStyle=`rgb(${cr},${cg},${cb})`;
    const kw=lw/rw;   // spessore dello strato in proporzione alla larghezza base
    for(const j of seg){const lr=(WP[j]+WP[j+1])/2;w.lineWidth=lr*kw;w.beginPath();w.moveTo(P[j][0],P[j][1]);w.lineTo(P[j+1][0],P[j+1][1]);w.stroke()}
   }
  }
 }
 // laghi con sfumatura continua (blob concentrici interpolati)
 {
  const NS=12;
  const stops=[[1,[0x4f,0x9c,0xc0]],[.84,[0x3f,0x86,0xb0]],[.6,[0x2f,0x6f,0x9f]],[.34,[0x28,0x5f,0x8c]]];
  for(const l of M.lakes){
   if(l.x+l.r*1.4<x0||l.x-l.r*1.4>x1||l.y+l.r*1.4<y0||l.y-l.r*1.4>y1)continue;
   for(let i=0;i<NS;i++){
    const u=i/(NS-1);
    const k=1+(0.34-1)*u;
    let a=0; while(a<stops.length-2 && k < stops[a+1][0]) a++;
    const s0=stops[a], s1=stops[a+1]||s0;
    const tt=clamp((s0[0]-k)/((s0[0]-s1[0])||1),0,1);
    const cr=Math.round(s0[1][0]+(s1[1][0]-s0[1][0])*tt);
    const cg=Math.round(s0[1][1]+(s1[1][1]-s0[1][1])*tt);
    const cb=Math.round(s0[1][2]+(s1[1][2]-s0[1][2])*tt);
    bpath(w,l,k);w.fillStyle=`rgb(${cr},${cg},${cb})`;w.fill();
   }
  }
 }
 let sea=null;if(tv){sea=new Path2D();sea.moveTo(...fromUV(WW+60,-60));for(let v=-40;v<=WH+40;v+=20)sea.lineTo(...fromUV(coastV(v),v));sea.lineTo(...fromUV(WW+60,WH+60));sea.closePath();
  const g0=fromUV(SEA-260,0),g1=fromUV(WW,0),gr=w.createLinearGradient(g0[0],g0[1],g1[0],g1[1]);gr.addColorStop(0,'#5aa8c8');gr.addColorStop(.3,'#3f86b0');gr.addColorStop(1,'#1d4c78');w.fillStyle=gr;w.fill(sea);
  w.save();w.clip(sea);
  // chiazze di tonalità diversa: acqua bassa turchese, fondali scuri, alghe verdastre, sabbia sommersa vicino alla riva (ognuna fatta di 2-4 macchie sfumate)
  {const PC=320,TN=[[90,200,205],[16,46,88],[70,140,110],[205,205,160],[40,110,160]];
   for(let cy=Math.floor((y0-300)/PC);cy<=(y1+300)/PC;cy++)for(let cx=Math.floor((x0-300)/PC);cx<=(x1+300)/PC;cx++){const h=k=>hs(cx,cy,DC.seed+600+k);if(h(0)<.42)continue;
    const px=(cx+h(1))*PC,py=(cy+h(2))*PC,du=coastV(seaV(px,py))-seaU(px,py);if(du>-40)continue;
    const c=TN[du>-260&&h(3)<.5?3:(h(4)*TN.length)|0],al=.11+h(5)*.17,R0=80+h(6)*200;
    for(let j=0,n=2+(h(7)*3|0);j<n;j++){const x=px+(h(8+j)-.5)*R0,y=py+(h(12+j)-.5)*R0*.8,r=R0*(.45+h(16+j)*.55);
     const gr=w.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${c[0]},${c[1]},${c[2]},${al.toFixed(3)})`);gr.addColorStop(1,`rgba(${c[0]},${c[1]},${c[2]},0)`);
     w.fillStyle=gr;w.beginPath();w.ellipse(x,y,r,r*(.55+h(20+j)*.45),h(24+j)*3,0,TAU);w.fill()}}}
  w.strokeStyle='rgba(150,215,235,.16)';w.lineWidth=110;w.beginPath();for(let v=tv[0];v<tv[1];v+=20)w.lineTo(...fromUV(coastV(v),v));w.stroke();w.restore()}
 // effetti ritagliati sull'acqua (source-atop)
 w.globalCompositeOperation='source-atop';
 for(const[pi,sc,al]of[[1,1.2,.1],[0,.6,.07]]){w.save();w.globalAlpha=al;w.scale(sc,sc);w.fillStyle=pw[pi];w.fillRect(x0/sc,y0/sc,CH/sc+2,CH/sc+2);w.restore()}   // resta source-atop: solo sull'acqua
 w.strokeStyle='rgba(225,245,255,.2)';w.lineWidth=1.4;w.beginPath();const WS=38;
 for(let cy=Math.floor(y0/WS);cy<(y0+CH)/WS;cy++)for(let cx=Math.floor(x0/WS);cx<(x0+CH)/WS;cx++){const h1=hs(cx,cy,DC.seed+40);if(h1<.5)continue;const x=(cx+h1)*WS,y=(cy+hs(cx,cy,DC.seed+41))*WS,L=8+h1*14;w.moveTo(x,y);w.quadraticCurveTo(x+L/2,y-3,x+L,y)}
 w.stroke();w.globalCompositeOperation='source-over';
 g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(Lc,0,0);g.restore();
 // schiuma sulla riva (mare e laghi): velo di risacca, cresta d'onda, merletto spezzato, bollicine
 const bx=[x0-40,y0-40,x1+40,y1+40];
 if(sea){const ST=4,P=(i,o)=>{const v=i*ST,a=Math.floor(v/20)*20,u=(v-a)/20;return fromUV(coastV(a)+(coastV(a+20)-coastV(a))*u+o,v)};   // segue la riva del mare esattamente come il suo poligono (punti ogni 20 px)
  foamShore(g,P,Math.floor(tv[0]/ST)-2,Math.ceil(tv[1]/ST)+2,0,0,bx)}
 M.lakes.forEach((l,li)=>{if(l.x+l.r*1.4<x0||l.x-l.r*1.4>x1||l.y+l.r*1.4<y0||l.y-l.r*1.4>y1)return;const F=lakeFoamPts(l),n=F.p.length;
  foamShore(g,(i,o)=>{const q=F.p[((i%n)+n)%n];return[q[0]+q[2]*o,q[1]+q[3]*o]},0,n,n,li+1,bx)});
 // fiumi: schiuma su entrambe le rive, con le distanze dalla riva compresse nei fiumi stretti (le due rive non si toccano)
 M.rivers.forEach((rv,ri)=>{const F=riverFoamPts(rv);if(F.bb[2]<x0-40||F.bb[0]>x1+40||F.bb[3]<y0-40||F.bb[1]>y1+40)return;const n=F.p.length;
  for(const sd of[1,-1])foamShore(g,(i,o)=>{const q=F.p[clamp(i,0,n-1)],k=q[5],d=q[4]-Math.min(o*k,q[4]*.85);return[q[0]+q[2]*sd*d,q[1]+q[3]*sd*d]},0,n-1,0,200+ri*2+(sd>0?0:1),bx,{own:rv,sc:F.sc})})}
// ===== schiuma sulla riva =====
// rumore 1D liscio (0..1) lungo la riva: i = indice del campione, L = lunghezza d'onda in campioni, j = canale, N = campioni di una riva chiusa (laghi: il rumore si richiude su sé stesso; 0 = riva aperta)
function shN(i,L,j,sd,N){let M2=0;if(N){M2=Math.max(1,Math.round(N/L));L=N/M2}const f=i/L,k=Math.floor(f),u=f-k,e=u*u*(3-2*u),a=M2?((k%M2)+M2)%M2:k,b=M2?(((k+1)%M2)+M2)%M2:k+1;return hs(a,j,sd)*(1-e)+hs(b,j,sd)*e}
// P(i,o) = punto della riva al campione i, spostato di o px verso l'acqua · a0..a1 = campioni da disegnare · N = campioni della riva chiusa (0 = mare) · key = canale del rumore · bx = riquadro del pezzo di mappa (+margine)
// tutto deriva da hash sulle coordinate della riva: i pezzi di mappa cotti separatamente combaciano
// opt (solo fiumi): own = il fiume stesso (non conta come foce) · sc = scala di spessori e chiazze (fiumi stretti: schiuma più fine)
function foamShore(g,P,a0,a1,N,key,bx,opt){const sd=DC.seed+700+key*31,hk=i=>N?((i%N)+N)%N:i,own=opt&&opt.own,SC=opt&&opt.sc||1,
  inB=p=>p[0]>bx[0]&&p[0]<bx[2]&&p[1]>bx[1]&&p[1]<bx[3],wob=(i,j,amp)=>(shN(i,18,j,sd,N)-.5)*amp+(shN(i,5,j+90,sd,N)-.5)*amp*.35,f3=v=>v.toFixed(3);   // ondulazione lenta + increspatura corta
 // campioni utili: solo quelli dentro (o vicino) al pezzo di mappa
 const on=[];for(let i=a0;i<=a1;i++)on.push(inB(P(i,0))||inB(P(i,20)));
 // foci dei fiumi: km = 0 dove un fiume entra nel mare o nel lago (niente schiuma), sale a 1 entro ~30 px dal bordo del fiume (la schiuma sfuma invece di troncarsi)
 const RV=M.rivers.filter(rv=>{let a=1e9,b=1e9,c=-1e9,d=-1e9,w=0;for(const p of rv.pts){if(p[0]<a)a=p[0];if(p[1]<b)b=p[1];if(p[0]>c)c=p[0];if(p[1]>d)d=p[1]}w=(rv.wp?Math.max(...rv.wp):rv.w)/2+80;return c+w>bx[0]&&a-w<bx[2]&&d+w>bx[1]&&b-w<bx[3]});
 const km=on.map((f,k)=>{if(!f||(!RV.length&&!own))return 1;const i=a0+k;let m=1;
  for(const o of[0,14,28]){const p=P(i,o);for(const rv of RV){if(rv===own)continue;const q=segNear(rv.pts,p[0],p[1]);m=Math.min(m,clamp((q[0]-rvW(rv,q)/2-6)/28,0,1))}
   if(own){const sv=coastV(seaV(p[0],p[1]))-seaU(p[0],p[1]);m=Math.min(m,clamp((sv-10)/30,0,1));   // fiume che sfocia in mare o in un lago: la sua schiuma sfuma alla foce
    for(const l of M.lakes){const dl=Math.hypot(p[0]-l.x,p[1]-l.y)-rad(l,p[0],p[1]);if(dl<40)m=Math.min(m,clamp((dl-10)/30,0,1))}}}
  return m});
 const K=i=>Math.min(km[i-a0]==null?1:km[i-a0],km[i-a0+1]==null?1:km[i-a0+1]);   // fattore del tratto i → i+1
 const run=(cb)=>{for(let i=a0;i<a1;i++)if((on[i-a0]||on[i-a0+1])&&K(i)>.02)cb(i,K(i))};
 g.save();g.lineCap='round';g.lineJoin='round';
 // 1) velo di risacca: l'acqua bassa vicino alla riva si schiarisce e sfuma verso il largo
 for(const[o,lw,al,j]of[[14,28,.04,1],[9,17,.055,2],[4.5,8,.085,3]]){g.strokeStyle='rgba(222,245,252,'+al+')';g.lineWidth=lw*SC;g.beginPath();let pen=false;
  for(let i=a0;i<=a1;i++){if((!on[i-a0]&&!(on[i-a0+1])&&!(on[i-a0-1]))||km[i-a0]<.5){pen=false;continue}const p=P(i,o+wob(i,j,5));if(pen)g.lineTo(p[0],p[1]);else{g.moveTo(p[0],p[1]);pen=true}}g.stroke()}
 // 2) chiazze di schiuma accumulata contro la riva (morbide, irregolari)
 run((i,F)=>{const h=hs(hk(i),11,sd);if(h>.16||F<.5)return;const o=3+hs(hk(i),13,sd)*7,t=hs(hk(i),12,sd),pa=P(i,o),pb=P(i+1,o),p=[pa[0]+(pb[0]-pa[0])*t,pa[1]+(pb[1]-pa[1])*t],r=(4+hs(hk(i),14,sd)*9)*SC;
  const gr=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r);gr.addColorStop(0,'rgba(255,255,255,.32)');gr.addColorStop(.6,'rgba(240,250,255,.12)');gr.addColorStop(1,'rgba(240,250,255,0)');
  g.fillStyle=gr;g.beginPath();g.arc(p[0],p[1],r,0,TAU);g.fill()});
 // 3) cresta dell'onda che si rompe sulla riva: linea continua con spessore e luminosità che variano
 run((i,F)=>{const n=shN(i,10,4,sd,N),a=P(i,1.6+wob(i,5,1.6)),b=P(i+1,1.6+wob(i+1,5,1.6));
  g.strokeStyle='rgba(255,255,255,'+f3((.42+n*.4)*F)+')';g.lineWidth=(1.1+n*2.4)*(.4+.6*F)*Math.max(.6,SC);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()});
 // 4) merletto: tre file di schiuma spezzata, sempre più lontane, rade, sottili e trasparenti (onde che si ritirano)
 for(const[j,o,th,al,L,amp]of[[6,7,.46,.6,7,7],[7,16,.55,.42,9,12],[8,27,.62,.26,12,17]])
  run((i,F)=>{const n0=shN(i,L,j,sd,N),n1=shN(i+1,L,j,sd,N);if(n0<th||n1<th)return;
   const k=Math.min(1,(Math.min(n0,n1)-th)/(1-th)*2.2),a=P(i,o+wob(i,j+10,amp)),b=P(i+1,o+wob(i+1,j+10,amp));
   g.strokeStyle='rgba(250,253,255,'+f3(al*k*F)+')';g.lineWidth=(.7+k*2.4)*Math.max(.6,SC);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()});
 // 5) bollicine e anellini: più fitti e chiari vicino alla riva
 run((i,F)=>{for(let k=0;k<3;k++){const h=hs(hk(i),20+k,sd);if(h>.55*F)continue;const h2=hs(hk(i),30+k,sd),o=1+h2*h2*32,t=hs(hk(i),40+k,sd),
   a=P(i,o),b=P(i+1,o),x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,al=.7*(1-o/36)*F;
   if(h<.06){g.strokeStyle='rgba(255,255,255,'+f3(al*.6)+')';g.lineWidth=.8;g.beginPath();g.arc(x,y,1.8+hs(hk(i),50+k,sd)*2,0,TAU);g.stroke()}
   else{g.fillStyle='rgba(255,255,255,'+f3(al)+')';g.beginPath();g.arc(x,y,.6+hs(hk(i),60+k,sd)*1.5,0,TAU);g.fill()}}});
 g.restore()}
// campioni della riva di un lago ogni ~4 px, sulla stessa sagoma di bpath (curve quadratiche fra i punti medi): [x, y, direzione verso l'acqua x, y] · calcolati una volta per lago
function lakeFoamPts(l){if(l._fp)return l._fp;const n=l.a.length,P2=l.a.map((r,i)=>{const t=i/n*TAU;return[l.x+Math.cos(t)*r,l.y+Math.sin(t)*r]}),Q=[];
 for(let i=0;i<n;i++){const p0=P2[(i+n-1)%n],p1=P2[i],p2=P2[(i+1)%n],s0=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],s2=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2];
  for(let k=0;k<10;k++){const t=k/10,u=1-t;Q.push([u*u*s0[0]+2*u*t*p1[0]+t*t*s2[0],u*u*s0[1]+2*u*t*p1[1]+t*t*s2[1]])}}
 const cum=[0];for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const C=cum[Q.length],N=Math.max(12,Math.round(C/4)),st=C/N,p=[];let j=0;
 for(let i=0;i<N;i++){const s=i*st;while(j<Q.length-1&&cum[j+1]<s)j++;const a=Q[j],b=Q[(j+1)%Q.length],u=(s-cum[j])/((cum[j+1]-cum[j])||1),x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,
  dx=l.x-x,dy=l.y-y,d=Math.hypot(dx,dy)||1;p.push([x,y,dx/d,dy/d])}
 return l._fp={p}}
// campioni lungo un fiume ogni ~4 px: [x, y, normale x, normale y, mezza larghezza dell'acqua, compressione delle distanze dalla riva] · bb = riquadro · sc = scala della schiuma
// le normali sono mediate sui campioni vicini (niente scatti agli angoli del tracciato) · calcolati una volta per fiume
function riverFoamPts(rv){if(rv._fp)return rv._fp;const P=rv.pts,WP=rv.wp||P.map(()=>rv.w),Q=[];
 for(let j=0;j<P.length-1;j++){const a=P[j],b=P[j+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/4));
  for(let k=0;k<n;k++){const t=k/n;Q.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,WP[j]+(WP[j+1]-WP[j])*t])}}
 const e=P[P.length-1];Q.push([e[0],e[1],WP[WP.length-1]]);
 const p=[],bb=[1e9,1e9,-1e9,-1e9];let ws=0;
 for(let i=0;i<Q.length;i++){const a=Q[Math.max(0,i-3)],b=Q[Math.min(Q.length-1,i+3)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,hw=Q[i][2]/2+2,k=clamp(hw/40,.3,1);
  p.push([Q[i][0],Q[i][1],-dy/l,dx/l,hw,k]);ws+=hw;
  bb[0]=Math.min(bb[0],Q[i][0]-hw);bb[1]=Math.min(bb[1],Q[i][1]-hw);bb[2]=Math.max(bb[2],Q[i][0]+hw);bb[3]=Math.max(bb[3],Q[i][1]+hw)}
 return rv._fp={p,bb,sc:clamp(ws/Math.max(1,p.length)/40,.4,1)}}
function pIsles(g,x0,y0){for(const s of M.isles){if(s.x+s.R*1.4<x0||s.x-s.R*1.4>x0+CH||s.y+s.R*1.4<y0||s.y-s.R*1.4>y0+CH)continue;const c=bankCol(s.x,s.y);
  bpath(g,s,1.05);g.strokeStyle=c[0];g.lineWidth=16;g.stroke();g.fillStyle=c[1];g.fill();g.save();bpath(g,s,1);g.clip();pGround(g,x0,y0);pScatter(g,x0,y0);g.restore();
  g.strokeStyle='rgba(30,60,25,.35)';g.lineWidth=2;bpath(g,s,.99);g.stroke()}}
function pPiers(g,x0,y0){for(const p of M.piers){if(p.x+p.L/2<x0-40||p.x-p.L/2>x0+CH+40||p.y+p.W<y0-40||p.y-p.W>y0+CH+40)continue;g.save();g.translate(p.x,p.y);g.rotate(p.a);const L=p.L,W=p.W;
  g.fillStyle='rgba(8,25,40,.4)';g.fillRect(-L/2+7,-W/2+10,L,W);g.fillStyle='#4b4e55';g.fillRect(-L/2-3,-W/2-3,L+6,W+6);g.fillStyle='#868a91';g.fillRect(-L/2,-W/2,L,W);
  g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1;g.beginPath();for(let x=-L/2+40;x<L/2;x+=40){g.moveTo(x,-W/2);g.lineTo(x,W/2)}g.stroke();
  g.strokeStyle='#d9b300';g.lineWidth=4;g.setLineDash([14,12]);g.strokeRect(-L/2+4,-W/2+4,L-8,W-8);g.setLineDash([]);
  for(const sd of[-1,1]){g.strokeStyle='#c2c5cb';g.lineWidth=2;g.beginPath();g.moveTo(-L/2,sd*(W/2-17));g.lineTo(L/2,sd*(W/2-17));g.stroke();g.strokeStyle='#4a3b2c';g.lineWidth=6;g.setLineDash([3,8]);g.stroke();g.setLineDash([])}
  g.fillStyle='#2b2e33';for(let x=-L/2+30;x<L/2;x+=65)for(const sd of[-1,1]){g.beginPath();g.arc(x,sd*(W/2-4),3.2,0,TAU);g.fill()}
  g.fillStyle='rgba(255,255,255,.5)';for(let x=-L/2+25;x<L/2-20;x+=90)g.fillRect(x,-2,38,4);g.restore()}}
function pBridges(g,x0,y0){for(const b of M.bridges){if(b.x<x0-b.L||b.x>x0+CH+b.L||b.y<y0-b.L||b.y>y0+CH+b.L)continue;g.save();g.translate(b.x,b.y);g.rotate(b.a);const L=b.L,W=b.bw;
  g.fillStyle='rgba(6,20,34,.38)';g.fillRect(-L/2+6,-W/2+9,L,W);g.fillStyle='#43464d';g.fillRect(-L/2-2,-W/2-5,L+4,W+10);g.fillStyle='#8f9298';g.fillRect(-L/2,-W/2,L,W);
  g.fillStyle='#3d4046';g.fillRect(-L/2,-W/2+9,L,W-18);g.strokeStyle='rgba(235,235,235,.65)';g.lineWidth=2;g.setLineDash([14,14]);g.beginPath();g.moveTo(-L/2,0);g.lineTo(L/2,0);g.stroke();g.setLineDash([]);
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;g.beginPath();for(let x=-L/2+30;x<L/2-10;x+=30){g.moveTo(x,-W/2);g.lineTo(x,W/2)}g.stroke();
  g.strokeStyle='#c6c9cf';g.lineWidth=3;g.beginPath();g.moveTo(-L/2,-W/2+4);g.lineTo(L/2,-W/2+4);g.moveTo(-L/2,W/2-4);g.lineTo(L/2,W/2-4);g.stroke();g.restore()}}
function pFalls(g,x0,y0){for(const f of M.falls){if(f.x<x0-80||f.x>x0+CH+80||f.y<y0-80||f.y>y0+CH+80)continue;
  g.save();g.translate(f.x,f.y);g.rotate(f.a);
  const w=f.w/2+8, L=28+Math.min(18,f.d*10);   // L = lunghezza del salto (un po' più lunga se il dislivello è alto)

  // Corpo a barre lungo il flusso (X locale): colori acqua, dimensioni casuali
  const cols=['#2a4a5e','#35566f','#3f6f8c','#4a82a0','#5a9ab8','rgba(180,220,240,.55)','rgba(220,240,255,.45)'];
  const nBar=Math.max(14,Math.round(w/3.2));
  g.lineCap='round';
  for(let i=0;i<nBar;i++){
    const t=(i+.35+(i*13%5)*.07)/nBar;          // distribuzione lungo la larghezza
    const y=-w+4+(2*w-8)*t;
    const len=L*(.35+.55*((i*17)%10)/10);        // lunghezza casuale lungo il flusso
    const th=1.2+((i*31)%7)*.55;                 // spessore variabile
    const x0=-2+((i*7)%5)-2;                     // lieve offset in X
    const yJ=((i*11)%5)-2;                       // piccola oscillazione laterale
    g.strokeStyle=cols[i%cols.length];
    g.lineWidth=th;
    g.beginPath();
    g.moveTo(x0,y+yJ);
    g.lineTo(x0+len,y+yJ+((i%2)?2:-1.5));        // leggera inclinazione come i filetti
    g.stroke();
  }
  // Filetti chiari in evidenza (sempre lungo il flusso)
  g.strokeStyle='rgba(230,245,255,.75)';g.lineWidth=1.5;
  for(let i=0,n=Math.max(5,Math.round(w/7));i<n;i++){
    const y=-w+6+(2*w-12)*(i+.3+((i*17)%7)*.04)/n;
    const ox=(i%3-1)*2.2;
    g.beginPath();
    g.moveTo(-2+ox,y);
    g.lineTo(L*.55+ox+(i%2?3:-1),y+(i%2?3:-2));
    g.stroke();
  }
  
  // 7. Schiuma / splash alla base (più ellissi sovrapposte)
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(L*.75,0,14,w+6,0,0,TAU);g.fill();
  g.fillStyle='rgba(220,240,255,.45)';g.beginPath();g.ellipse(L*.9, -w*.25,9,w*.55,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(L*.85,  w*.3, 8,w*.5,0,0,TAU);g.fill();
  
  // 8. Piccole gocce / spruzzi intorno alla base
  g.fillStyle='rgba(255,255,255,.65)';
  for(let i=0;i<6;i++){
    const ang=-.6+i*.25, rr=10+i*2.2;
    g.beginPath();g.arc(L*.7+Math.cos(ang)*rr, Math.sin(ang)*rr*(w/28), 1.6+i*.15, 0, TAU);g.fill();
  }
  // 9. Leggera foschia sopra il salto
  g.fillStyle='rgba(210,230,245,.18)';g.beginPath();g.ellipse(L*.2,0,L*.4,w*.7,0,0,TAU);g.fill();
  g.restore()}}
// basi e macerie sotto gli oggetti reali: quando crollano resta un terreno coerente (cenere, mattoni, foglie, ghiaia)
function pRubble(g,x0,y0){const a=DC.OI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const o of a){if(o.nrb)continue;const sd=o.id*7+3;   // nrb: niente macerie sotto (mega escavatori, AGmapX.js)
  if(o.t=='t'){g.fillStyle='rgba(45,36,24,.5)';g.beginPath();g.ellipse(o.x,o.y,o.r*1.05,o.r*.95,0,0,TAU);g.fill();g.fillStyle='rgba(90,140,60,.5)';for(let i=0;i<6;i++){g.beginPath();g.arc(o.x+(hs(i,sd,1)-.5)*o.r*2.2,o.y+(hs(i,sd,2)-.5)*o.r*2.2,1.6,0,TAU);g.fill()}continue}
  if(o.ty=='rock'){g.fillStyle='rgba(120,116,104,.5)';for(let i=0;i<7;i++){g.beginPath();g.arc(o.x+(hs(i,sd,1)-.5)*o.r*2.3,o.y+(hs(i,sd,2)-.5)*o.r*2.3,1+hs(i,sd,3)*2,0,TAU);g.fill()}continue}
  g.save();g.translate(o.x,o.y);g.rotate(o.a);g.fillStyle='rgba(18,16,14,.4)';for(const q of o.pr){qp(g,q,-3);g.fill()}
  const n=o.ty=='wall'?8:Math.min(55,Math.round(o.r/2.2));
  for(let i=0;i<n;i++){const q=o.pr[i%o.pr.length],qx=q.k=='g'?0:q.x,qy=q.k=='g'?0:q.y,ra=(q.k=='r'?q.a:q.k=='g'?o.r*.4:q.a)*.9,rb=(q.k=='r'?q.b:ra)*.9;
   const x=qx+(hs(i,sd,4)-.5)*2*ra,y=qy+(hs(i,sd,5)-.5)*2*rb,s2=(2+hs(i,sd,6)*5)*3;
   g.fillStyle=['#5d5b57','#7a7771','#8c5a44','#3f3d3a','#6e6a63'][(hs(i,sd,7)*5)|0];g.save();g.translate(x,y);g.rotate(hs(i,sd,8)*3);g.fillRect(-s2/2,-s2/3,s2,s2*.7);g.restore()}
  // tralicci crollati
  if(o.r>40&&hs(o.id,9,DC.seed)>.55){
   g.strokeStyle='#3a3a3a';g.lineWidth=3.5;
   const len=o.r*(.8+hs(o.id,12,DC.seed)*.8),ang=hs(o.id,11,DC.seed)*TAU;
   g.beginPath();g.moveTo(-Math.cos(ang)*len*.3,-Math.sin(ang)*len*.3);g.lineTo(Math.cos(ang)*len*.7,Math.sin(ang)*len*.7);g.stroke();
   for(let k=-2;k<=2;k++){const t=k/3;g.beginPath();g.moveTo(Math.cos(ang)*len*t-Math.sin(ang)*12,Math.sin(ang)*len*t+Math.cos(ang)*12);g.lineTo(Math.cos(ang)*len*t+Math.sin(ang)*12,Math.sin(ang)*len*t-Math.cos(ang)*12);g.stroke()}
  }
  g.restore()}}

// ===== superfici bagnate (pioggia): pozzanghere + sheen su slabs e strade, tutto deterministico =====
function puddleShape(g,x,y,rw,rh,a){
 g.save();g.translate(x,y);g.rotate(a||0);
 if(WX.snow){
  // cumulo di neve: gradiente radiale (bianco al centro, ombra azzurrina ai bordi)
  const gr=g.createRadialGradient(-rw*.15,-rh*.25,rw*.05,-rw*.05,-rh*.05,rw*1.1);
  gr.addColorStop(0,'rgba(255,255,255,1)');
  gr.addColorStop(.55,'rgba(248,252,255,.92)');
  gr.addColorStop(1,'rgba(210,228,245,.65)');
  g.fillStyle=gr;g.beginPath();g.ellipse(0,0,rw*1.12,rh*1.12,0,0,TAU);g.fill();
  // ombra in basso (luce che arriva dall'alto)
  g.fillStyle='rgba(180,205,235,.35)';g.beginPath();g.ellipse(rw*.10,rh*.22,rw*.70,rh*.55,0,0,TAU);g.fill();
  // riflesso/luccichio in alto-sx
  g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(-rw*.18,-rh*.28,rw*.55,rh*.40,0,0,TAU);g.fill();
 }else{
  // corpo scuro (acqua in ombra)
  g.fillStyle='rgba(10,18,28,.55)';g.beginPath();g.ellipse(0,0,rw,rh,0,0,TAU);g.fill();
  // riflesso del cielo (bordo alto, ellisse chiara decentrata verso l'alto)
  g.fillStyle='rgba(190,215,235,.42)';g.beginPath();g.ellipse(-rw*.20,-rh*.35,rw*.50,rh*.28,0,0,TAU);g.fill();
  // riflesso freddo interno (acqua che rimanda l'azzurro del cielo)
  g.fillStyle='rgba(140,175,205,.18)';g.beginPath();g.ellipse(rw*.15,rh*.15,rw*.55,rh*.35,0,0,TAU);g.fill();
 }
 g.restore()}

// riflessi bagnati multicolori: sfumature chiare e irregolari su terreno, strade e piazzali
const LAMP_COL=['255,45,190','0,235,255','255,175,40'];   // più saturi, coerenti con COL in pLights
function pWetReflections(g,x0,y0){
 if(!WX.rain)return;
 const tk=((x0/CH)|0)*64+((y0/CH)|0);
 const sd=(tk*7919+DC.seed)|0;
 const u=urbAt(x0+CH/2,y0+CH/2);
 g.save();
 g.globalCompositeOperation='lighter';

 // lista delle macchie già piazzate in questo blocco (per limitare le sovrapposizioni)
 const placed=[];
 // helper: una macchia irregolare con beam direzionali dai lampioni vicini
 const wetPatch=(bx,by,idx,sdx,radMul)=>{
  radMul=radMul||1;
  const baseR=(55+hs(idx,sdx,DC.seed+930)*65)*radMul;
  // limite: al massimo 2 macchie sovrapposte in ogni punto
  // (sagome irregolari: considero "sovrapposte" due macchie se distanza < (r1+r2)*0.8)
  let overlaps=0;
  for(const p of placed){
   const dx=p.x-bx, dy=p.y-by, rr=(p.r+baseR)*0.8;
   if(dx*dx+dy*dy<rr*rr){overlaps++;if(overlaps>=2)return}
  }
  const verts=10+((hs(idx,sdx,DC.seed+950)*8)|0);
  const pts=[];
  for(let v=0;v<verts;v++){
   const a=v/verts*TAU;
   const rv=baseR*(0.55+hs(idx,sdx,DC.seed+960+v*3)*0.7);
   pts.push([bx+Math.cos(a)*rv,by+Math.sin(a)*rv]);
  }
  // Path2D: riutilizzabile per fill e clip
  const path=new Path2D();
  const pm=pts[verts-1];
  path.moveTo((pm[0]+pts[0][0])/2,(pm[1]+pts[0][1])/2);
  for(let v=0;v<verts;v++){
   const p=pts[v],q=pts[(v+1)%verts];
   path.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);
  }
  path.closePath();
  // 1. base multicolore (due colori lampione) — alpha ridotto per lasciare spazio ai beam
  const c1=(hs(idx,sdx,DC.seed+700)*3)|0;
  const c2=(c1+1+((hs(idx,sdx,DC.seed+701)*2)|0))%3;
  const a1=0.12+hs(idx,sdx,DC.seed+800)*0.12;   // 0.12–0.24
  const gr=g.createRadialGradient(bx,by,baseR*0.08,bx,by,baseR*1.35);
  gr.addColorStop(0,`rgba(${LAMP_COL[c1]},${a1.toFixed(3)})`);
  gr.addColorStop(0.35,`rgba(${LAMP_COL[c2]},${(a1*0.85).toFixed(3)})`);
  gr.addColorStop(0.7,`rgba(${LAMP_COL[c1]},${(a1*0.45).toFixed(3)})`);
  gr.addColorStop(1,`rgba(${LAMP_COL[c2]},0)`);
  g.fillStyle=gr;
  g.fill(path);
  // 2. beam direzionali dai lampioni entro LAMP_R px, con tetto totale per non bruciare la macchia
  const LAMP_R=340, BEAM_MAX=0.18;             // tetto massimo del contributo dei lampioni su una singola macchia
  const beams=[];
  let beamTot=0;
  for(let li=0;li<DC.LAMPS.length;li++){
   const L=DC.LAMPS[li];
   const dx=bx-L.x, dy=by-L.y, d2=dx*dx+dy*dy;
   if(d2>LAMP_R*LAMP_R)continue;
   const d=Math.sqrt(d2)||1;
   const ba=(1-d/LAMP_R)*0.12;                 // 0.12 vicino, 0 lontano (era 0.35)
   if(ba<0.015)continue;
   beams.push({L,d,ba});beamTot+=ba;
  }
  if(beamTot>0){
   const k=beamTot>BEAM_MAX?BEAM_MAX/beamTot:1;   // se più lampioni si sovrappongono, si ridimensionano
   for(const b of beams){
    const ba=b.ba*k;
    if(ba<0.008)continue;
    g.save();
    g.clip(path);
    const col=LAMP_COL[b.L.c];
    const grB=g.createRadialGradient(b.L.x,b.L.y,Math.max(1,b.d-baseR),b.L.x,b.L.y,b.d+baseR*1.2);
    grB.addColorStop(0,`rgba(${col},${ba.toFixed(3)})`);
    grB.addColorStop(0.55,`rgba(${col},${(ba*0.5).toFixed(3)})`);
    grB.addColorStop(1,`rgba(${col},0)`);
    g.fillStyle=grB;
    g.fillRect(bx-baseR*1.4,by-baseR*1.4,baseR*2.8,baseR*2.8);
    g.restore();
   }
  }
  // registra la macchia per i check successivi nel blocco
  placed.push({x:bx,y:by,r:baseR});
 };

 // A. macchie sparse su terreno/slab (2–6 per blocco, +1 in zona urbana)
 const n=2+((hs(0,sd,DC.seed+900)*5)|0)+((u>0.5)?1:0);
 for(let i=0;i<n;i++){
  const bx=x0+CH*0.25+hs(i,sd,DC.seed+910)*CH*0.5;
  const by=y0+CH*0.25+hs(i,sd,DC.seed+920)*CH*0.5;
  wetPatch(bx,by,i,sd);
 }
 // B. macchie fitte lungo le strade (evita lunghi tratti asciutti)
 //    Un tentativo ogni ~75 px lungo il tracciato, ~68% di successo, offset laterale dentro la carreggiata
 for(let rdi=0;rdi<M.roads.length;rdi++){
  const rd=M.roads[rdi];
  if(!hit(rd.bb,x0,y0,x0+CH,y0+CH))continue;
  if(rd.ty==1||rd.w<24)continue;
  const pts=rd.pts, step=75;
  for(let j=1;j<pts.length;j++){
   const p=pts[j-1], q=pts[j];
   const segL=Math.hypot(q[0]-p[0],q[1]-p[1]);
   if(segL<1)continue;
   const nSteps=Math.max(1,Math.round(segL/step));
   const a=Math.atan2(q[1]-p[1],q[0]-p[0]);
   const nx=-Math.sin(a), ny=Math.cos(a);
   for(let k=0;k<nSteps;k++){
    const t=(k+0.5)/nSteps;
    const cx=p[0]+(q[0]-p[0])*t, cy=p[1]+(q[1]-p[1])*t;
    if(cx<x0-120||cx>x0+CH+120||cy<y0-120||cy>y0+CH+120)continue;
    if(hs(j*7+k,rdi,sd+940)<0.32)continue;    // ~68% delle posizioni genera una macchia
    const lat=(hs(j*3+k,rdi,sd+941)-0.5)*rd.w*0.7;   // offset laterale dentro la carreggiata
    const px=cx+nx*lat, py=cy+ny*lat;
    wetPatch(px,py,j*100+k,sd+17+rdi*31,0.55);       // raggio 55% (stanno dentro la strada)
   }
  }
 }
 g.restore();
}

// cumuli di neve: riusano la stessa distribuzione delle "macchie di riflesso" della pioggia,
// ma disegnati come accumuli bianchi (le macchie restano dove erano le pozzanghere riflettenti).
function pSnowAccum(g,x0,y0){
 if(!WX.snow)return;
 const tk=((x0/CH)|0)*64+((y0/CH)|0);
 const sd=(tk*7919+DC.seed)|0;
 const u=urbAt(x0+CH/2,y0+CH/2);
 g.save();
 const placed=[];
 const snowPatch=(bx,by,idx,sdx,radMul)=>{
  radMul=radMul||1;
  const baseR=(55+hs(idx,sdx,DC.seed+930)*65)*radMul;
  let overlaps=0;
  for(const p of placed){
   const dx=p.x-bx, dy=p.y-by, rr=(p.r+baseR)*0.8;
   if(dx*dx+dy*dy<rr*rr){overlaps++;if(overlaps>=2)return}
  }
  const verts=10+((hs(idx,sdx,DC.seed+950)*8)|0);
  const pts=[];
  for(let v=0;v<verts;v++){
   const a=v/verts*TAU;
   const rv=baseR*(0.55+hs(idx,sdx,DC.seed+960+v*3)*0.7);
   pts.push([bx+Math.cos(a)*rv,by+Math.sin(a)*rv]);
  }
  const path=new Path2D();
  const pm=pts[verts-1];
  path.moveTo((pm[0]+pts[0][0])/2,(pm[1]+pts[0][1])/2);
  for(let v=0;v<verts;v++){
   const p=pts[v],q=pts[(v+1)%verts];
   path.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);
  }
  path.closePath();
  // corpo del cumulo: gradiente radiale (bianco al centro, azzurro-ombra ai bordi)
  const gr=g.createRadialGradient(bx,by,baseR*0.08,bx,by,baseR*1.35);
  gr.addColorStop(0,'rgba(255,255,255,.95)');
  gr.addColorStop(0.35,'rgba(245,250,255,.82)');
  gr.addColorStop(0.7,'rgba(215,230,245,.48)');
  gr.addColorStop(1,'rgba(195,220,240,0)');
  g.fillStyle=gr;
  g.fill(path);
  // ombra diffusa in basso (vista dall'alto: la neve accumula più luce sul lato alto)
  g.save();g.clip(path);
  const gs=g.createLinearGradient(bx,by-baseR,bx,by+baseR);
  gs.addColorStop(0,'rgba(255,255,255,.5)');
  gs.addColorStop(0.55,'rgba(255,255,255,0)');
  gs.addColorStop(1,'rgba(150,180,220,.35)');
  g.fillStyle=gs;g.fillRect(bx-baseR*1.4,by-baseR*1.4,baseR*2.8,baseR*2.8);
  g.restore();
  placed.push({x:bx,y:by,r:baseR});
 };
 // A. macchie sparse su terreno/slab (2–6 per blocco, +1 in zona urbana) — stesse posizioni della pioggia
 const n=2+((hs(0,sd,DC.seed+900)*5)|0)+((u>0.5)?1:0);
 for(let i=0;i<n;i++){
  const bx=x0+CH*0.25+hs(i,sd,DC.seed+910)*CH*0.5;
  const by=y0+CH*0.25+hs(i,sd,DC.seed+920)*CH*0.5;
  snowPatch(bx,by,i,sd);
 }
 // B. cumuli ai BORDI delle strade (la strada resta "pulita" al centro, la neve si accumula lateralmente)
 for(let rdi=0;rdi<M.roads.length;rdi++){
  const rd=M.roads[rdi];
  if(!hit(rd.bb,x0,y0,x0+CH,y0+CH))continue;
  if(rd.ty==1||rd.w<24)continue;
  const pts=rd.pts, step=75;
  for(let j=1;j<pts.length;j++){
   const p=pts[j-1], q=pts[j];
   const segL=Math.hypot(q[0]-p[0],q[1]-p[1]);
   if(segL<1)continue;
   const nSteps=Math.max(1,Math.round(segL/step));
   const a=Math.atan2(q[1]-p[1],q[0]-p[0]);
   const nx=-Math.sin(a), ny=Math.cos(a);
   for(let k=0;k<nSteps;k++){
    const t=(k+0.5)/nSteps;
    const cx=p[0]+(q[0]-p[0])*t, cy=p[1]+(q[1]-p[1])*t;
    if(cx<x0-120||cx>x0+CH+120||cy<y0-120||cy>y0+CH+120)continue;
    if(hs(j*7+k,rdi,sd+940)<0.35)continue;    // ~65% delle posizioni genera un cumulo
    const side=(hs(j*3+k,rdi,sd+941)<0.5?-1:1); // sempre ai lati, mai al centro
    const lat=side*(rd.w*0.38);
    const px=cx+nx*lat, py=cy+ny*lat;
    snowPatch(px,py,j*100+k,sd+17+rdi*31,0.42);
   }
  }
 }
 g.restore();
}

// maschera delle chiazze del meteo (rallentamento e scie): ripete ESATTAMENTE la disposizione di pWetReflections (pioggia) e pSnowAccum (neve),
// blocco per blocco, e segna le celle dentro la sagoma (all'85%: il bordo sfumato non conta). Gira una volta per mappa, dopo decorPrep.
function wxMaskBuild(){M.wxm=null;if(!WX.rain&&!WX.snow)return;
 const GX=Math.ceil(WW/WXC),GY=Math.ceil(WH/WXC),m=new Uint8Array(GX*GY),snow=!!WX.snow,val=snow?2:1;
 for(let cy=0;cy<BK.ny;cy++)for(let cx=0;cx<BK.nx;cx++){const x0=cx*CH,y0=cy*CH,x1=x0+CH,y1=y0+CH,sd=((cx*64+cy)*7919+DC.seed)|0,u=urbAt(x0+CH/2,y0+CH/2),placed=[];
  const patch=(bx,by,idx,sdx,radMul)=>{radMul=radMul||1;const baseR=(55+hs(idx,sdx,DC.seed+930)*65)*radMul;let ov=0;
   for(const p of placed){const dx=p.x-bx,dy=p.y-by,rr=(p.r+baseR)*.8;if(dx*dx+dy*dy<rr*rr){ov++;if(ov>=2)return}}
   const n=10+((hs(idx,sdx,DC.seed+950)*8)|0),rv=[];for(let k=0;k<n;k++)rv.push(baseR*(.55+hs(idx,sdx,DC.seed+960+k*3)*.7)*.85);
   placed.push({x:bx,y:by,r:baseR});
   const R=baseR*1.1,i0=Math.max(x0,bx-R)/WXC|0,i1=Math.min(Math.min(x1,WW)-1,bx+R)/WXC|0,j0=Math.max(y0,by-R)/WXC|0,j1=Math.min(Math.min(y1,WH)-1,by+R)/WXC|0;   // solo dentro il blocco (il disegno è ritagliato al blocco)
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=i*WXC+WXC/2-bx,py=j*WXC+WXC/2-by,d=Math.hypot(px,py);if(d>R)continue;let a=Math.atan2(py,px);if(a<0)a+=TAU;
    const f=a/TAU*n,k=f|0,t=f-k;if(d<rv[k%n]*(1-t)+rv[(k+1)%n]*t)m[j*GX+i]=val}};
  const n=2+((hs(0,sd,DC.seed+900)*5)|0)+((u>0.5)?1:0);   // A. macchie sparse (stesse formule del disegno)
  for(let i=0;i<n;i++)patch(x0+CH*.25+hs(i,sd,DC.seed+910)*CH*.5,y0+CH*.25+hs(i,sd,DC.seed+920)*CH*.5,i,sd);
  for(let rdi=0;rdi<M.roads.length;rdi++){const rd=M.roads[rdi];if(!hit(rd.bb,x0,y0,x1,y1)||rd.ty==1||rd.w<24)continue;const P=rd.pts;   // B. lungo le strade
   for(let j=1;j<P.length;j++){const p=P[j-1],q=P[j],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<1)continue;const ns=Math.max(1,Math.round(L/75)),a=Math.atan2(q[1]-p[1],q[0]-p[0]),nx=-Math.sin(a),ny=Math.cos(a);
    for(let k=0;k<ns;k++){const t=(k+.5)/ns,qx=p[0]+(q[0]-p[0])*t,qy=p[1]+(q[1]-p[1])*t;if(qx<x0-120||qx>x1+120||qy<y0-120||qy>y1+120)continue;
     if(hs(j*7+k,rdi,sd+940)<(snow?.35:.32))continue;
     const lat=snow?(hs(j*3+k,rdi,sd+941)<.5?-1:1)*rd.w*.38:(hs(j*3+k,rdi,sd+941)-.5)*rd.w*.7;
     patch(qx+nx*lat,qy+ny*lat,j*100+k,sd+17+rdi*31,snow?.42:.55)}}}}
 M.wxm={g:m,w:GX,h:GY}}
function pWetGround(g,x0,y0){
 if(!WX.rain&&!WX.snow)return;const x1=x0+CH,y1=y0+CH;
 g.save();g.beginPath();g.rect(x0,y0,CH,CH);g.clip();   // 1. tile clip: niente sconfinamenti tra blocchi
 // 2. slabs "grandi" (quartieri, industrie, militari, porto): sheen diagonale + pozzanghere (pioggia) / cumuli (neve)
 const a=DC.FI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));
 if(a)for(const f of a){
  if(f.k!=='slab'||f.t==5)continue;                     // niente giardini/parchi
  if(f.w<250&&f.h<250)continue;                         // skip slabs per-edificio (sotto gli edifici): troppo piccoli
  const w=f.w,h=f.h;
  g.save();g.translate(f.x,f.y);g.rotate(f.a||0);
  g.beginPath();g.rect(-w/2,-h/2,w,h);g.clip();         // 3. clip alla sagoma dello slab
  // sheen diagonale (solo pioggia: chiaro agli angoli, scuro al centro)
  if(WX.rain){
   const gr=g.createLinearGradient(-w/2,-h/2,w/2,h/2);
   gr.addColorStop(0,'rgba(25,35,50,.22)');
   gr.addColorStop(.5,'rgba(25,35,50,.06)');
   gr.addColorStop(1,'rgba(25,35,50,.22)');
   g.fillStyle=gr;g.fillRect(-w/2,-h/2,w,h);
  }
  // 2–5 macchie deterministiche (pozzanghere o cumuli), lontane dai bordi
  const sd=((f.x|0)*17+(f.y|0)*23)|0,n=2+((hs(1,sd,DC.seed+700)*4)|0);
  for(let i=0;i<n;i++){
   const px=(hs(i,sd,DC.seed+710)-.5)*w*.55;
   const py=(hs(i,sd,DC.seed+711)-.5)*h*.55;
   const rw=10+hs(i,sd,DC.seed+712)*22;
   const rh=6+hs(i,sd,DC.seed+713)*14;
   const pa=hs(i,sd,DC.seed+714)*3.14;
   puddleShape(g,px,py,rw,rh,pa)}
  g.restore()}
 // 4. strade: sheen scuro + riflesso sui bordi (solo pioggia: asfalto bagnato)
 if(WX.rain)for(const rd of M.roads){
  if(!hit(rd.bb,x0,y0,x1,y1))continue;
  if(rd.ty==1||rd.w<24)continue;                       // niente su sterrati o stradine
  const p=roadPath(rd);
  g.strokeStyle='rgba(20,30,45,.18)';g.lineWidth=rd.w-6;g.stroke(p);
  g.strokeStyle='rgba(180,200,220,.12)';g.lineWidth=2.5;
  for(const d of[-rd.w/2+4,rd.w/2-4]){pline(g,offs(rd.pts,d));g.stroke()}
 }
 // 5. patina meteo sull'intero tile: pioggia = macchie bagnate, neve = cumuli bianchi (stessi punti)
 if(WX.rain)pWetReflections(g,x0,y0);
 else if(WX.snow)pSnowAccum(g,x0,y0);
 g.restore()}

// luci al neon: aloni additivi vicino a lampioni, piazze e ponti
function pLights(g,x0,y0){if(duskOn())return;   // Città: la luce dei lampioni la mette duskTile
 const COL=['255,70,170','60,225,255','255,190,90'];
 // 0. riflessi nelle pozzanghere (pioggia): stretta verticale colorata SOTTO il lampione, coerente con la luce
 if(WX.rain){g.save();g.globalCompositeOperation='lighter';
 for(const l of DC.LAMPS){
  if(l.x<x0-160||l.x>x0+CH+160||l.y<y0-160||l.y>y0+CH+160)continue;
  g.save();g.translate(l.x,l.y);
  // riflesso bagnato: alone circolare con gradiente radiale (nessun bordo rettilineo)
  const R0=42;
  const gr=g.createRadialGradient(0,0,2,0,0,R0);
  gr.addColorStop(0,`rgba(${COL[l.c]},.55)`);
  gr.addColorStop(.35,`rgba(${COL[l.c]},.22)`);
  gr.addColorStop(1,`rgba(${COL[l.c]},0)`);
  g.fillStyle=gr;g.beginPath();g.arc(0,0,R0,0,TAU);g.fill();
  g.restore()}
 g.restore()}
 // 1. alone normale (invariato)
 g.save();g.globalCompositeOperation='lighter';
 for(const l of DC.LAMPS){if(l.x<x0-160||l.x>x0+CH+160||l.y<y0-160||l.y>y0+CH+160)continue;const u=urbAt(l.x,l.y),R0=(26+u*14)*2,gr=g.createRadialGradient(l.x,l.y,0,l.x,l.y,R0);gr.addColorStop(0,`rgba(${COL[l.c]},.38)`);gr.addColorStop(.45,`rgba(${COL[l.c]},.12)`);gr.addColorStop(1,`rgba(${COL[l.c]},0)`);g.fillStyle=gr;g.fillRect(l.x-R0,l.y-R0,R0*2,R0*2)}
 g.restore();
 // 2. dot luminoso (invariato)
 for(const l of DC.LAMPS){if(l.x<x0-8||l.x>x0+CH+8||l.y<y0-8||l.y>y0+CH+8)continue;
  g.fillStyle='#fff8e0';g.beginPath();g.arc(l.x,l.y,2.8,0,TAU);g.fill()}
 }
// ====================================================================================================
// LUCE DELLA CITTÀ: crepuscolo perenne. Tutto si dipinge UNA volta nei blocchi di sfondo durante il caricamento: in partita non costa nulla.
//   1) il blocco si spegne un po' nei colori (DSK_SAT) e si moltiplica per una mappa di luce: ambiente freddo (DSK_AMB) + la luce di ogni lampione;
//   2) la luce dei lampioni si ferma contro edifici e muri (duskPoly: i raggi si calcolano una volta per lampione);
//   3) sopra, aloni e strisce sull'asfalto bagnato (duskBloom).
// Edifici, alberi e rocce: duskBld, duskTint e duskRock in AGart.js · lampione rotto: duskOff toglie la sua luce dal blocco (decLampArt).
// Solo grafica locale: niente dati di gioco, niente rete.
// ====================================================================================================
const DUSK=1;                          // 1 = sempre il crepuscolo, in tutti gli ambienti · 0 = luce piena, come prima (per un futuro "giorno")
const DSK_AMB=[66,82,116];             // luce ambiente (0–255 per canale): più alta = mappa più chiara · valori della Città, cambiati per ogni ambiente da duskTheme
const DSK_AMB0=DSK_AMB.slice();        // luce ambiente della Città: le tinte degli oggetti (duskTint, rocce, tetti) si scalano su questa
let DSK_SAT=.66;                       // quanto si spengono i colori del terreno (0 = per niente)
const DSK_COL=[[255,176,92],[70,214,236],[255,74,150],[196,214,236],[236,240,255],[255,60,50],[255,196,120]];   // colori delle luci: ambra · ciano · magenta (poche insegne) · bianco freddo (piazzali) · fari dello stadio · luci di pista (rosse) · luce di bordo delle barche
const DSK_R=[165,150,140,120,300,70,64],DSK_K=[.72,.62,.66,.46,.95,.6,.72];                 // raggio (px) e forza di ogni colore
const DSK_MAX=[216,208,204];            // luce massima per canale: dove i lampioni sono fitti la luce non abbaglia
const DSKC={m:null,sp:{},lm:null,M:null};
// ===== crepuscolo negli altri ambienti: luce ambiente, colori, tinta dei lampioni (0 ambra, 1 ciano, 2 magenta, 3 bianco dei piazzali) =====
// amb = luce ambiente · sat = colori spenti · max = luce massima · pal = colori delle luci 0–3 · in = interno (luce dai lampioni dei pilastri, M.lamps) · ve = velo sugli oggetti disegnati dal vivo
const DSK_TH={
 0:{},                                                                                                                       // Città: i valori qui sopra
 1:{amb:[74,82,104],sat:.45,max:[226,228,236],pal:[[255,212,150],[120,220,255],[190,140,255],[214,226,246]]},               // Luna: notte grigia, luce della Terra fredda, lampade bianche
 5:{amb:[118,76,64],sat:.38,max:[236,210,192],pal:[[255,182,104],[110,222,232],[255,98,72],[244,216,190]]},                  // Marte: tramonto di polvere rossa
 6:{amb:[36,44,80],sat:.6,max:[196,210,232],pal:[[130,255,220],[90,200,255],[224,112,255],[204,232,255]]},                 // Tritone: blu profondo, luci acide
 7:{amb:[30,70,84],sat:.48,max:[184,224,226],pal:[[170,255,224],[80,220,255],[255,122,190],[194,242,255]]},                 // fondale: verde acqua scuro
 8:{amb:[70,78,106],sat:.48,max:[226,226,236],pal:[[255,192,124],[110,212,255],[255,92,142],[222,232,255]]},                 // stazione orbitale: ombra della stazione
 2:{in:1,amb:[108,116,140],sat:.3,max:[226,226,232]},   3:{in:1,amb:[100,106,122],sat:.3,max:[224,224,228]},   4:{in:1,amb:[80,112,122],sat:.3,max:[218,228,228]},
 9:{in:1,amb:[110,102,92],sat:.32,max:[228,222,214]},  10:{in:1,amb:[112,120,142],sat:.3,max:[224,226,234]},    11:{in:1,amb:[112,108,104],sat:.3,max:[228,224,220]},
 12:{in:1,amb:[100,82,84],sat:.3,max:[226,214,210]},   13:{in:1,amb:[106,88,70],sat:.32,max:[228,216,200]}};
const DSK_BASE={amb:DSK_AMB0,sat:DSK_SAT,max:[216,208,204],pal:[[255,176,92],[70,214,236],[255,74,150],[196,214,236]]};
const duskOn=()=>{if(DUSK!==1||!M)return false;if(DSKC.M!==M){DSKC.M=M;duskTheme()}return true};   // il tema si legge una volta per mappa
// valori del tema della mappa attuale (si cambiano gli array sul posto: chi li usa li vede subito) · rifà le macchie di luce colorate
// GIORNO (meteo WX.day, ogni ambiente all'aperto): lo stesso crepuscolo, con finestre, lampioni, insegne e aloni, ma con più luce ambiente e colori meno spenti
const DSK_DAY={amb:[150,160,178],sat:.36,max:[246,244,240]};
const DSK_DAYT={1:[182,186,196],5:[206,130,104],6:[126,140,186],7:[112,176,186],8:[182,188,204]};   // luce ambiente di giorno negli altri ambienti: Luna, Marte, Tritone, fondale, stazione orbitale (più alta = più chiara)
function duskTheme(){const T=Object.assign({},DSK_BASE,DSK_TH[M.th|0]||{},WX.day?DSK_DAY:{},WX.day&&DSK_DAYT[M.th|0]?{amb:DSK_DAYT[M.th|0]}:{});for(let z=0;z<3;z++){DSK_AMB[z]=T.amb[z];DSK_MAX[z]=T.max[z]}DSK_SAT=T.sat;
 for(let i=0;i<4;i++)DSK_COL[i]=T.pal[i].slice();DSKC.sp={};DSKC.vc=null;DSKC.in=!!T.in;
 const dy=WX.day?1:0;if((DSKC.dy|0)!==dy){DSKC.dy=dy;duskFlush()}}   // passando fra giorno e notte le immagini pronte con la luce vecchia si rifanno
// svuota le immagini pronte che dipendono dalla luce (si ricreano da sole alla prima richiesta) · solo al cambio fra giorno e notte, durante il caricamento
function duskFlush(){const fl=o=>{if(!o)return;if(o instanceof Map)o.clear();else if(Array.isArray(o))o.length=0;else for(const k in o)delete o[k]};
 if(typeof TREE_SP!=='undefined')fl(TREE_SP);if(typeof DSK_UC!=='undefined')fl(DSK_UC);if(typeof MSP!=='undefined')fl(MSP);
 if(typeof BB_IMG!=='undefined')fl(BB_IMG);if(typeof HOLO_IMG!=='undefined')fl(HOLO_IMG);if(typeof HOLO_BEAM!=='undefined')fl(HOLO_BEAM);
 if(typeof VEHS!=='undefined')fl(VEHS);if(typeof MOTO!=='undefined')fl(MOTO);if(typeof SKYB!=='undefined')fl(SKYB);if(typeof BLOB_S!=='undefined')fl(BLOB_S);
 if(typeof CONV_C!=='undefined')fl(CONV_C);if(typeof SKYS!=='undefined')fl(SKYS);if(typeof BLMS!=='undefined')fl(BLMS);if(typeof BLMSE!=='undefined')fl(BLMSE);
 if(typeof BLMSL!=='undefined')fl(BLMSL);if(typeof ENS!=='undefined')fl(ENS);if(typeof CIVS!=='undefined')CIVS.tk=null}
// rapporto fra la luce di questo ambiente e quella della Città, per canale: le tinte scritte per la Città si adattano da sole
const duskRel=(K,cap)=>K.map((v,i)=>Math.min(cap||1e9,v*clamp(DSK_AMB[i]/DSK_AMB0[i],.4,2.2)));   // cap: tetto (1 = una tinta non schiarisce mai)
// colore di un lampione: deciso dalla posizione, uguale ovunque
// luci in più dove la città restava buia (calcolate una volta, al caricamento): incroci, arene, piste e piazzali grandi, miniere, barche
// dk = colore (DSK_COL) · fix = forza piena, senza il calo dei lampioni fitti · dc = colore della lampadina
function duskExtra(fix){const L=DC.SLAMPS,all=()=>DC.LAMPS.concat(L),free=(x,y)=>x>20&&y>20&&x<WW-20&&y<WH-20&&!qobs(x,y,14,[]).some(o=>o.t==='b'&&!o.dead&&bsd(o,...toLocal(o,x,y))<10),
  near=(x,y,d)=>all().some(l=>Math.abs(l.x-x)<d&&Math.abs(l.y-y)<d&&Math.hypot(l.x-x,l.y-y)<d),add=(x,y,dk,o)=>{if(free(x,y))L.push(Object.assign({x,y,_dk:dk,ex:1},o||{}))},
  W=(f,u,v)=>[f.x+u*Math.cos(f.a||0)-v*Math.sin(f.a||0),f.y+u*Math.sin(f.a||0)+v*Math.cos(f.a||0)];
 if(!fix){   // incroci: due lampioni agli angoli opposti (si contano anche nella densità dei lampioni)
  for(const j of M.junc||[]){const d=j.w/2+15;for(const s of[1,-1]){const p=W(j,s*d,s*d);if(!near(p[0],p[1],34))add(p[0],p[1],hs(p[0]|0,p[1]|0,911)<.25?1:0)}}
  return}
 DSKC.boats=[];
 if(M.orb&&typeof EXT!=='undefined')for(let i=0;i<6;i++){const a=i*TAU/6+.3,R=EXT_R*.62;add(EXT[0]+Math.cos(a)*R,EXT[1]+Math.sin(a)*R,3,{nd:1})}   // stazione orbitale: fari attorno alla zona di estrazione (bianchi, senza palo disegnato)
 if(M.orb&&!M.hi)for(const q of M.orb.ships||[])for(const[x,y,k,w]of xOrbShipLamps(q))L.push({x,y,_dk:k,ex:1,_dw:w,nd:1,fx:1});   // fx: non si rompono (sono dipinti nella nave) · stazione orbitale: fari delle navi in costruzione (xOrbShipLights in AGmapX.js li disegna)
 if(thExt()==='nep')for(const q of M.gey||[])L.push({x:q.x,y:q.y,_dk:1,ex:1,_dw:.85,nd:1,fx:1});   // Tritone: le bocche dei geyser fanno luce (azzurra), come i lampioni
 for(const o of M.obs)if(o.th==='xexc'&&!o.dead){o.lmp=[];const r=o.h*.38,c=Math.cos(o.a),s=Math.sin(o.a);   // mega escavatori: un paio di lampioni a terra attorno (palo disegnato da xexcPoles in AGmapX.js)
  for(const[u,v]of[[o.w/2+26,o.h*.42],[-o.w*.2,-(o.h/2+34)],[-o.w/2-30,o.h*.3]]){if(o.lmp.length>=2)break;const x=o.x+u*c-v*s,y=o.y+u*s+v*c,n=L.length;add(x,y,0,{_dw:1,nd:1});if(L.length>n)o.lmp.push([u,v])}}
 for(const f of M.flat){
  if(f.k==='arena'){const a=(f.A-f.D)*.42,b=(f.B-f.D)*.42;for(const[u,v]of[[a,b],[-a,-b],[a,-b],[-a,b]]){const p=W(f,u,v);L.push({x:p[0],y:p[1],_dk:4,ex:1,_dw:1})}}   // fari dello stadio: illuminano il campo
  else if(f.k==='slab'&&f.w&&f.h&&f.w*f.h>52000){const lg=f.w>=f.h,A=(lg?f.w:f.h)/2,B=(lg?f.h:f.w)/2,P=(u,v)=>lg?W(f,u,v):W(f,v,u);
   if(f.t===4)for(let u=-A+20;u<=A-20;u+=110)for(const s of[-1,1]){const p=P(u,s*(B-9));add(p[0],p[1],5,{_dw:1,dc:'#ff4a3a'})}   // pista: luci rosse lungo i bordi
   for(let u=-A+110;u<A-60;u+=230)for(let v=-B+110;v<B-60;v+=230){const p=P(u,v);if(!near(p[0],p[1],190))add(p[0],p[1],3,{_dw:1})}}   // piazzali grandi senza luce: fari bianchi a griglia
  else if(f.k==='ncave'&&f.mine){const p=W(f,10,-16);L.push({x:p[0],y:p[1],_dk:0,ex:1,_dw:1,nd:1})}   // lanterna della miniera
  else if(f.k==='boat'){const l={x:f.x,y:f.y,_dk:6,ex:1,_dw:1,nd:1};L.push(l);DSKC.boats.push(l)}}}   // barche: luce di bordo (si spegne quando la barca va distrutta: duskBoatOff)
// barca distrutta: via la sua luce dal blocco di sfondo (come un lampione rotto, senza i vetri a terra)
function duskBoatOff(x,y){if(!duskOn()||!DSKC.boats)return;const l=DSKC.boats.find(l=>!l.off&&Math.hypot(l.x-x,l.y-y)<30);if(l)decLampOff({t:4,x:l.x,y:l.y,l,nb:1})}
function duskK(l){if(l._dk==null){const h=hs(l.x|0,l.y|0,911);l._dk=l.sl?3:l.c===1?1:h<.13?2:0}return l._dk}
// profilo della luce: 1 al centro, 0 al bordo, senza scalini · q = distanza/raggio
const duskF=q=>{const t=Math.max(0,1-q*q);return t*t};
// macchia di luce pronta, una per colore (nero = niente luce, si somma)
function duskSpot(k){const A=DSKC.sp;if(A[k])return A[k];const n=128,c=mkCanvas(n),g=c.getContext('2d'),D=g.createImageData(n,n),C=DSK_COL[k];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const f=duskF(Math.hypot(i-63.5,j-63.5)/64)*DSK_K[k],p=(j*n+i)*4;
  for(let z=0;z<3;z++)D.data[p+z]=C[z]*f;D.data[p+3]=255}
 g.putImageData(D,0,0);return A[k]=c}
// fin dove arriva la luce di un lampione: poligono dei raggi contro edifici e muri (calcolato una volta)
const DSK_N=64;
function duskPoly(l){if(l._dp)return l._dp;const R=DSK_R[duskK(l)],O=qobs(l.x,l.y,R,[]).filter(o=>o.t==='b'&&!o.dead&&o.ty!=='rock'&&!o.ind),p=new Path2D();
 for(let i=0;i<DSK_N;i++){const a=i/DSK_N*TAU,ux=Math.cos(a),uy=Math.sin(a);let d=R;for(const o of O){const e=rayO(o,l.x,l.y,ux,uy);if(e<d)d=Math.max(0,e)}d=Math.min(R,d+7);   // +7: la luce entra appena sotto il bordo del muro
  const x=l.x+ux*d,y=l.y+uy*d;i?p.lineTo(x,y):p.moveTo(x,y)}
 p.closePath();return l._dp=p}
const duskLamps=(x0,y0,x1,y1,m,f)=>{for(const A of[DC.LAMPS,DC.SLAMPS])for(const l of A)if(l.x>x0-m&&l.x<x1+m&&l.y>y0-m&&l.y<y1+m)f(l)};
// alone e striscia bagnata di un lampione (additivi) · lampione rotto: duskOff li attenua con un multiply neutro
function duskBloom(g,l){g.globalAlpha=Math.min(1,.35+.65*(l._dw||1));const k=duskK(l),C=DSK_COL[k].join(),R=k===3?26:44;let gr=g.createRadialGradient(l.x,l.y,0,l.x,l.y,R);
 gr.addColorStop(0,'rgba('+C+',.5)');gr.addColorStop(.3,'rgba('+C+',.17)');gr.addColorStop(1,'rgba('+C+',0)');g.fillStyle=gr;g.fillRect(l.x-R,l.y-R,2*R,2*R);
 if(k===3||WX.snow)return;const L=WX.rain?120:84,w=WX.rain?9:7;   // riflesso sull'asfalto: sempre verso il basso dello schermo
 g.save();g.translate(l.x,l.y+L*.5);g.scale(w,L*.5);gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba('+C+',.26)');gr.addColorStop(.5,'rgba('+C+',.1)');gr.addColorStop(1,'rgba('+C+',0)');g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore()}
// passaggio a vuoto su una tela di 1 pixel: raccoglie i lampioni dei piazzali (stLamp) PRIMA di dipingere, così la luce non si taglia fra un blocco e l'altro
async function duskGather(){if(!duskOn()||M.hi)return;const c=mkCanvas(1),g=c.getContext('2d'),d=DEC.g;DEC.g=null;
 try{DC.S=1;DC.pat=DC.NZ.map(n=>g.createPattern(n,'repeat'));DC.patGreen=DC.GREEN.map(([cv])=>g.createPattern(cv,'repeat'));
  for(let cy=0;cy<BK.ny;cy++){for(let cx=0;cx<BK.nx;cx++){const x0=DC.x0=cx*CH,y0=DC.y0=cy*CH;g.setTransform(1,0,0,1,-x0,-y0);try{pForecourt(g,x0,y0,0);pFlat(g,x0,y0,0,8);pForecourt(g,x0,y0,1);pSlabTop(g,x0,y0);pPads(g,x0,y0);pForecourtDetails(g,x0,y0,0);pForecourtDetails(g,x0,y0,1);pProps(g,x0,y0)}catch(e){}}await tick()}}
 finally{DEC.g=d}
 for(const l of DC.SLAMPS)l.sl=1;DC.slf=1;   // slf: elenco chiuso
 duskExtra(0);   // lampioni agli incroci
 const A=DC.LAMPS.concat(DC.SLAMPS),G2=new Map(),key=(x,y)=>(x/120|0)*512+(y/120|0);for(const l of A){const k=key(l.x,l.y);let a=G2.get(k);if(!a)G2.set(k,a=[]);a.push(l)}   // forza di ogni lampione: cala dove ce ne sono molti vicini (l._dw)
 for(const l of A){let n=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of G2.get(key(l.x+i*120,l.y+j*120))||[])if(Math.abs(q.x-l.x)<120&&Math.abs(q.y-l.y)<120)n++;l._dw=1/(1+.22*Math.max(0,n-2))};
 duskExtra(1)}   // fari, piste, miniere, barche: a forza piena
// luce finale di un blocco (ultima cosa di paintTile)
function duskTile(g,x0,y0){const q=.32,n=Math.ceil(CH*q)+2,c=DSKC.lm||(DSKC.lm=mkCanvas(n)),h=c.getContext('2d'),x1=x0+CH,y1=y0+CH;
 h.setTransform(1,0,0,1,0,0);h.globalCompositeOperation='source-over';h.globalAlpha=1;h.shadowBlur=0;h.fillStyle='rgb('+DSK_AMB+')';h.fillRect(0,0,n,n);h.setTransform(q,0,0,q,-x0*q,-y0*q);
 // edifici: ombra lunga (sempre verso lo stesso lato) e base sfumata, poi l'alone caldo o freddo delle finestre attorno ai muri
 const B=qrect(x0-60,y0-60,x1+60,y1+60,[]).filter(o=>o.t==='b'&&!o.dead&&o.ty!=='rock'&&!o.ind&&o.pr),
  pass=(L,dx,dy,bl,col)=>{h.fillStyle='#000';h.shadowColor=col;h.shadowBlur=bl*q;h.shadowOffsetX=4000;h.shadowOffsetY=0;for(const o of L){h.save();h.translate(o.x+dx-4000/q,o.y+dy);h.rotate(o.a);h.beginPath();for(const p of o.pr)duskSub(h,p);h.fill();h.restore()}},hi=B.filter(o=>o.ty!=='wall'),ho=B.filter(o=>o.ty==='house'&&!o.sp);
 pass(B,3,4,12,'rgba(6,8,18,.75)');pass(hi,7,9,7,'rgba(4,6,14,.6)');pass(hi,12,16,9,'rgba(4,6,14,.5)');
 h.globalCompositeOperation='lighter';pass(ho.filter(o=>!duskCool(o)),0,0,40,'rgba(96,58,26,1)');pass(ho.filter(duskCool),0,0,40,'rgba(20,66,84,1)');
 h.shadowColor='transparent';h.shadowBlur=0;h.shadowOffsetX=0;
 h.globalCompositeOperation='lighter';
 duskLamps(x0,y0,x1,y1,170,l=>{const k=duskK(l),R=DSK_R[k];h.save();h.globalAlpha=l._dw||1;h.clip(duskPoly(l));h.drawImage(duskSpot(k),l.x-R,l.y-R,2*R,2*R);h.restore()});
 h.globalAlpha=1;h.globalCompositeOperation='darken';h.setTransform(1,0,0,1,0,0);h.fillStyle='rgb('+DSK_MAX+')';h.fillRect(0,0,n,n);
 duskPipes(g,B);
 g.save();g.fillStyle='rgba(38,42,54,.16)';g.fillRect(x0,y0,CH+2,CH+2);   // smorza i grigi chiari (banchine, piazzali)
 g.globalAlpha=DSK_SAT;g.globalCompositeOperation='saturation';g.fillStyle='#7c8087';g.fillRect(x0,y0,CH+2,CH+2);
 g.globalAlpha=1;g.globalCompositeOperation='multiply';g.drawImage(c,0,0,n,n,x0,y0,n/q,n/q);
 g.globalCompositeOperation='lighter';duskLamps(x0,y0,x1,y1,125,l=>duskBloom(g,l));g.restore();duskSteam(g,B);
 duskLamps(x0,y0,x1,y1,8,l=>{if(l.nd)return;g.fillStyle=l.dc||'#fff6e2';g.beginPath();g.arc(l.x,l.y,l.sl||l._dk===5?2:2.6,0,TAU);g.fill()});
 pZebra(g,x0,y0)}   // strisce pedonali ridipinte sopra il buio: luminose come le finestre
// ===== crepuscolo negli INTERNI: mappa di luce come all'aperto, ma la luce viene dai lampioni dei pilastri (M.lamps, nel loro colore) =====
// dipinta una volta nello sfondo (fine di thPaint, prima degli aloni additivi di xLampPaint): in partita non costa nulla
const DSK_IN_R=230,DSK_IN_K=.78;        // raggio (px) e forza della luce di un lampione dei pilastri
function duskSpotC(hx){const A=DSKC.sp,key='c'+hx;if(A[key])return A[key];const n=128,c=mkCanvas(n),g=c.getContext('2d'),D=g.createImageData(n,n),C=hex(hx);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const f=duskF(Math.hypot(i-63.5,j-63.5)/64)*DSK_IN_K,p=(j*n+i)*4;for(let z=0;z<3;z++)D.data[p+z]=Math.min(255,(C[z]*.85+255*.15)*f);D.data[p+3]=255}
 g.putImageData(D,0,0);return A[key]=c}
function duskTileIn(g,x0,y0){const q=.32,n=Math.ceil(CH*q)+2,c=DSKC.lm||(DSKC.lm=mkCanvas(n)),h=c.getContext('2d'),R=DSK_IN_R;
 h.setTransform(1,0,0,1,0,0);h.globalCompositeOperation='source-over';h.globalAlpha=1;h.shadowBlur=0;h.fillStyle='rgb('+DSK_AMB+')';h.fillRect(0,0,n,n);h.setTransform(q,0,0,q,-x0*q,-y0*q);
 h.globalCompositeOperation='lighter';for(const l of M.lamps||[])if(l.x>x0-R&&l.x<x0+CH+R&&l.y>y0-R&&l.y<y0+CH+R)h.drawImage(duskSpotC(l.c||'#ffffff'),l.x-R,l.y-R,2*R,2*R);
 h.globalCompositeOperation='darken';h.setTransform(1,0,0,1,0,0);h.fillStyle='rgb('+DSK_MAX+')';h.fillRect(0,0,n,n);
 g.save();g.setTransform(DC.S||1,0,0,DC.S||1,-x0*(DC.S||1),-y0*(DC.S||1));g.globalAlpha=DSK_SAT;g.globalCompositeOperation='saturation';g.fillStyle='#7c8087';g.fillRect(x0,y0,CH+2,CH+2);
 g.globalAlpha=1;g.globalCompositeOperation='multiply';g.drawImage(c,0,0,n,n,x0,y0,n/q,n/q);g.restore()}
// sfondi "esterni" (spazio, pianeta, abisso, fondale visti dagli interni; pianeta sotto la stazione orbitale): al crepuscolo restano quasi luminosi come prima.
// Una copia del blocco prima del crepuscolo, si toglie la parte "dentro" (mask: pavimenti, scafo, piattaforme), poi la si rimette sopra al DSK_VOID_K: solo nel caricamento
const DSK_VOID_K=1;   // sfondi esterni degli interni pienamente luminosi (prima .8)
function duskVoidSnap(g){const c=g.canvas,t=mkCanvas(c.width);t.getContext('2d').drawImage(c,0,0);return t}
function duskVoidPut(g,x0,y0,t,mask){const h=t.getContext('2d'),S=DC.S||1;h.save();h.setTransform(S,0,0,S,-x0*S,-y0*S);h.globalCompositeOperation='destination-out';h.fillStyle=h.strokeStyle='#000';h.lineJoin=h.lineCap='round';mask(h);h.restore();
 g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=DSK_VOID_K;g.globalCompositeOperation='source-over';g.drawImage(t,0,0);g.restore();t.width=0}
// tubature lungo un muro di alcuni edifici e grate con vapore: dettagli industriali dipinti nello sfondo (deterministici, niente ostacoli)
const duskWall=o=>{if(o.ty!=='house'||o.sp||o.r<48||!o.pr||o.pr[0].k!=='r')return null;const q=o.pr[0],h=hs(o.id|0,21,DC.seed+377);return h>.5?null:{q,s:h<.25?-1:1,l:q.a*1.7,v:(hs(o.id|0,22,DC.seed+377)-.5)*q.a}};
function duskPipes(g,B){for(const o of B){const w=duskWall(o);if(!w)continue;const{q,s,l,v}=w,y=q.y+s*(q.b+5);g.save();g.translate(o.x,o.y);g.rotate(o.a);g.lineCap='round';
  for(const[d,c,t]of[[0,'#15181e',5.4],[0,'#4a525e',3.6],[-.8,'rgba(170,186,205,.45)',1],[s*6,'#15181e',3.6],[s*6,'#5c4436',2.2]]){g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(q.x-l/2,y+d);g.lineTo(q.x+l/2,y+d);g.stroke()}
  for(let x=-l/2+8;x<l/2;x+=26){g.fillStyle='#15181e';g.fillRect(q.x+x-2,y-4,4,8);g.fillStyle='#7d8794';g.fillRect(q.x+x-1,y-3,2,6)}
  const vx=q.x+v,vy=y+s*15;g.fillStyle='#14161b';g.fillRect(vx-8,vy-5,16,10);g.strokeStyle='#5a616c';g.lineWidth=1.1;g.strokeRect(vx-8,vy-5,16,10);g.beginPath();for(let x=-5;x<7;x+=3){g.moveTo(vx+x,vy-4);g.lineTo(vx+x,vy+4)}g.stroke();g.restore()}}
function duskSteam(g,B){g.save();g.globalCompositeOperation='lighter';for(const o of B){const w=duskWall(o);if(!w)continue;const{q,s,v}=w,lx=q.x+v,ly=q.y+s*(q.b+20),x=o.x+lx*o.c-ly*o.s,y=o.y+lx*o.s+ly*o.c;   // vapore: sale sempre verso l'alto dello schermo
  for(let i=0;i<5;i++){const r=7+i*5,X=x+i*4,Y=y-i*8,G2=g.createRadialGradient(X,Y,0,X,Y,r);G2.addColorStop(0,'rgba(120,134,150,'+(.2-i*.03).toFixed(2)+')');G2.addColorStop(1,'rgba(120,134,150,0)');g.fillStyle=G2;g.fillRect(X-r,Y-r,2*r,2*r)}}g.restore()}
// finestre fredde (ciano) o calde (ambra)? Una scelta per edificio
const duskCool=o=>hs(o.id|0,1,DC.seed+377)<.34;
// sagoma di una primitiva aggiunta al tracciato corrente (come qpath, ma senza beginPath)
function duskSub(g,q){if(q.k=='r')g.rect(q.x-q.a,q.y-q.b,2*q.a,2*q.b);else if(q.k=='c'){g.moveTo(q.x+q.a,q.y);g.arc(q.x,q.y,q.a,0,TAU)}
 else if(q.k=='p'){for(let i=0;i<q.n;i++){const a=i*TAU/q.n,x=q.x+Math.cos(a)*q.a,y=q.y+Math.sin(a)*q.a;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
 else{q.vs.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath()}}
// lampione rotto: via alone e riflesso, poi il terreno si scurisce della parte che veniva da lui (g in coordinate del mondo)
// l._do: luce che resta dagli altri lampioni ancora accesi nel momento in cui si rompe · così, rompendoli tutti, si torna circa alla luce ambiente
function duskRest(l){const T=[0,0,0];duskLamps(l.x,l.y,l.x,l.y,170,b=>{if(b===l||b.off)return;const k=duskK(b),f=duskF(Math.hypot(b.x-l.x,b.y-l.y)/DSK_R[k])*DSK_K[k]*(b._dw||1);for(let z=0;z<3;z++)T[z]+=DSK_COL[k][z]*f});return T}
// versione prudente: l'immagine del blocco è già illuminata e compressa, quindi la luce si toglie solo in modo approssimato.
// Per non creare aloni scuri e colorati: (1) l'alone si attenua scurendo in modo neutro (multiply grigio) invece di 'difference', che invertiva i colori;
// (2) la divisione della luce tiene conto del tetto DSK_MAX (dove la luce era già al massimo il lampione contava poco: niente anello scuro)
// (3) ed è solo grigia (nessuna tinta, mai colori opposti a quello del lampione) e non scurisce mai sotto DSK_OFF_MIN
const DSK_OFF_MIN=.55;
function duskOff(g,l){const k=duskK(l),R=DSK_R[k],T=l._do||(l._do=duskRest(l)),C=DSK_COL[k],gr=g.createRadialGradient(l.x,l.y,0,l.x,l.y,R);
 for(let i=0;i<=8;i++){const f=duskF(i/8)*DSK_K[k]*(l._dw||1);let m=0;
  for(let z=0;z<3;z++){const o=Math.min(DSK_MAX[z],DSK_AMB[z]+T[z]),w=Math.min(DSK_MAX[z],DSK_AMB[z]+T[z]+C[z]*f);m+=w>0?o/w:1}   // luce senza / con questo lampione, entrambe col tetto
  const v=Math.round(255*Math.max(DSK_OFF_MIN,m/3));gr.addColorStop(i/8,'rgb('+v+','+v+','+v+')')}
 const ga=Math.min(1,.35+.65*(l._dw||1)),gv=v=>{const c=Math.round(255*(1-v*ga));return'rgb('+c+','+c+','+c+')'},RB=k===3?26:44;
 g.save();g.globalCompositeOperation='multiply';g.globalAlpha=1;
 let gb=g.createRadialGradient(l.x,l.y,0,l.x,l.y,RB);gb.addColorStop(0,gv(.4));gb.addColorStop(.3,gv(.14));gb.addColorStop(1,'#fff');g.fillStyle=gb;g.fillRect(l.x-RB,l.y-RB,2*RB,2*RB);   // alone
 if(k!==3&&!WX.snow){const L=WX.rain?120:84,w=WX.rain?9:7;g.save();g.translate(l.x,l.y+L*.5);g.scale(w,L*.5);gb=g.createRadialGradient(0,0,0,0,0,1);gb.addColorStop(0,gv(.2));gb.addColorStop(.5,gv(.08));gb.addColorStop(1,'#fff');g.fillStyle=gb;g.fillRect(-1,-1,2,2);g.restore()}   // riflesso sull'asfalto
 g.clip(duskPoly(l));g.fillStyle=gr;g.fillRect(l.x-R,l.y-R,2*R,2*R);g.restore()}

// auto parcheggiate (elementi 'car' generati lungo i viali)
// ===== ARENA (sito 's'): piazzale, tribune col pubblico, campo che cambia (gladiatori, calcio, basket, atletica, tennis, football, baseball, motocross) =====
// f = {A,B: semiassi esterni · D: profondità delle tribune · P: piazzale · n: esponente della superellisse · v: tipo di campo · gt: varchi · gr: tribuna coperta}
// g arriva già traslato e ruotato sull'arena (pFlat). Asse u = x (lungo), asse v = y.
const ARENA_TEAM=['#c0392b','#2e86c1','#f1c40f','#27ae60','#ecf0f1','#e67e22','#8e44ad','#16a085','#2c3e50','#d35400','#111111','#ff69b4'];
const ARENA_SHIRT=['#c0392b','#2e86c1','#f1c40f','#27ae60','#ecf0f1','#e67e22','#8e44ad','#2c3e50','#7f8c8d','#d35400','#ff69b4','#111111','#9b59b6','#1abc9c'];
const ARENA_SKIN=['#f1c9a5','#e0ac69','#c68642','#8d5524','#ffdbac'];
const ROMAN_CL=['#f4efe2','#e8dcc0','#d9c7a0','#efe6cf','#b5523b','#c9a227','#ffffff','#9c8a6a'];
function sePath(g,a,b,n,N){N=N||128;let p=sePt(a,b,n,0);g.moveTo(p[0],p[1]);for(let i=1;i<N;i++){p=sePt(a,b,n,i/N*TAU);g.lineTo(p[0],p[1])}g.closePath()}
// rettangolo più grande di proporzioni r (larghezza/altezza) dentro la superellisse: metà dei lati
const seFit=(a,b,n,r)=>{const k=1/Math.pow(Math.pow(r/a,n)+Math.pow(1/b,n),1/n);return[k*r,k]};
// omino visto dall'alto rivolto verso +x (spalle, testa); s = scala
function afig(g,x,y,a,col,s,sk){s=s||1;g.save();g.translate(x,y);g.rotate(a||0);g.scale(s,s);
 g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(.9,1.3,2.2,3.4,0,0,TAU);g.fill();
 g.fillStyle=col;g.beginPath();g.ellipse(0,0,1.9,3.2,0,0,TAU);g.fill();
 g.fillStyle=sk||'#d9a87a';g.beginPath();g.arc(.25,0,1.4,0,TAU);g.fill();g.restore()}
const aLine=(g,pts,c,w,dash)=>{g.strokeStyle=c;g.lineWidth=w;if(dash)g.setLineDash(dash);g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke();if(dash)g.setLineDash([])};
const aText=(g,t,x,y,sz,c,rot)=>{g.save();g.translate(x,y);if(rot)g.rotate(rot);g.fillStyle=c;g.font='bold '+sz+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,0);g.restore()};
// il punto (x,y) delle tribune cade nel tunnel di un varco?
const arenaInGate=(gt,x,y,w)=>gt.some(q=>q[0]?Math.sign(x)===Math.sign(q[0])&&Math.abs(y)<w:Math.sign(y)===Math.sign(q[1])&&Math.abs(x)<w);

PF.arena=function(g,f){const{A,B,D,n,v}=f,a=A-D,b=B-D,H=(i,k)=>hs(i,f.s|0,DC.seed+k),rom=v===0,gt=f.gt||[[A,0],[-A,0]];
 if(!f.t1){f.t1=ARENA_TEAM[(H(1,1)*ARENA_TEAM.length)|0];for(let i=0;i<12&&(!f.t2||f.t2===f.t1);i++)f.t2=ARENA_TEAM[(H(2+i,2)*ARENA_TEAM.length)|0]}
 const t1=f.t1,t2=f.t2;
 arenaPlaza(g,f,H,rom,t1,t2,gt);
 arenaStands(g,f,H,rom,t1,t2,gt);
 g.save();g.beginPath();sePath(g,a,b,n);g.clip();
 try{(ARENA_FIELD[v]||ARENA_FIELD[1])(g,f,a,b,n,H,t1,t2)}catch(e){console.warn('Campo dell’arena non disegnabile',e)}
 g.restore();
 arenaRim(g,f,H,rom,t1,t2,gt)};

// ----- piazzale: lastre, cordolo, aiuole, panchine, lampioni, chioschi, bandiere, tifosi; ai varchi tornelli, biglietterie, code, statue o pullman -----
function arenaPlaza(g,f,H,rom,t1,t2,gt){const{A,B,P,n}=f,pa=A+P,pb=B+P;
 g.beginPath();sePath(g,pa+5,pb+5,n);g.fillStyle='rgba(0,0,0,.16)';g.fill();
 g.beginPath();sePath(g,pa,pb,n);g.fillStyle=rom?'#bcae8e':'#8e8b85';g.fill();
 g.strokeStyle=rom?'rgba(90,70,40,.2)':'rgba(255,255,255,.08)';g.lineWidth=1;
 for(let k=1;k<5;k++){g.beginPath();sePath(g,A+P*k/5,B+P*k/5,n);g.stroke()}
 g.beginPath();for(let i=0;i<180;i++){const t=i/180*TAU,p=sePt(A-10,B-10,n,t),q=sePt(pa,pb,n,t);g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1])}g.stroke();
 for(let i=0;i<40;i++){const t=H(i,10)*TAU,k=H(i,11),p=sePt(A+P*k,B+P*k,n,t);g.fillStyle=rom?'rgba(120,100,60,.13)':'rgba(0,0,0,.08)';g.beginPath();g.ellipse(p[0],p[1],6+H(i,12)*16,3+H(i,13)*6,H(i,14)*3,0,TAU);g.fill()}
 g.beginPath();sePath(g,pa,pb,n);g.strokeStyle=rom?'#8f7f5c':'#c9c6bf';g.lineWidth=3;g.stroke();
 g.beginPath();sePath(g,pa-3,pb-3,n);g.strokeStyle='rgba(0,0,0,.15)';g.lineWidth=1;g.stroke();
 // mosaico/rosa dei venti davanti a ogni varco, poi tornelli, biglietterie e la coda
 const gp=gt.map(q=>[q[0]?Math.sign(q[0])*(A+P/2):0,q[1]?Math.sign(q[1])*(B+P/2):0,q[0]?(q[0]>0?0:Math.PI):(q[1]>0?Math.PI/2:-Math.PI/2)]);
 gp.forEach((q,i)=>{g.save();g.translate(q[0],q[1]);g.rotate(q[2]);
  g.fillStyle=rom?'#a8946a':'#6f7278';g.beginPath();g.arc(0,0,24,0,TAU);g.fill();
  g.fillStyle=rom?'#7a2e1e':t1;g.beginPath();for(let k=0;k<8;k++){const r=k%2?9:21,t=k/8*TAU;g.lineTo(Math.cos(t)*r,Math.sin(t)*r)}g.closePath();g.fill();
  g.fillStyle=rom?'#e8dcc0':t2;g.beginPath();g.arc(0,0,6,0,TAU);g.fill();
  g.strokeStyle='#cfd3d8';g.lineWidth=1.6;for(let k=-4;k<=4;k++){g.beginPath();g.moveTo(-P/2+8,k*9);g.lineTo(-P/2+15,k*9);g.stroke()}   // tornelli
  g.fillStyle='#2b2e33';g.fillRect(-P/2+7,-40,10,80);g.fillStyle='rgba(255,255,255,.15)';for(let k=-4;k<4;k++)g.fillRect(-P/2+8,k*9+2,8,5);
  for(const sd of[-1,1]){veh(g,'booth',-P/2+22,sd*52,0,rom?'#8a6a3a':t1,1.6)}
  for(let k=0;k<10;k++){const x=-P/2+20+k*4.2+(H(i*20+k,15)-.5)*3,y=(H(i*20+k,16)-.5)*28;afig(g,x,y,Math.PI+(H(k,17)-.5),rom?ROMAN_CL[(H(i*20+k,18)*ROMAN_CL.length)|0]:ARENA_SHIRT[(H(i*20+k,18)*ARENA_SHIRT.length)|0],.9)}   // gente in coda
  if(rom){for(const sd of[-1,1]){g.fillStyle='#d8d0bc';g.fillRect(P/2-18,sd*44-8,16,16);g.fillStyle='#8a5a2a';g.beginPath();g.ellipse(P/2-10,sd*44,4,5,0,0,TAU);g.fill();g.fillStyle='#6a4a22';g.beginPath();g.arc(P/2-10,sd*44,2.4,0,TAU);g.fill()}}   // statue di bronzo sui piedistalli
  g.restore()});
 // oggetti lungo il piazzale
 const pts=seEven(A+P*.42,B+P*.42,n,40),L=pts.length;
 for(let i=0;i<L;i++){const p=pts[i],q=pts[(i+1)%L],ta=Math.atan2(q[1]-p[1],q[0]-p[0]);if(gp.some(z=>Math.hypot(p[0]-z[0],p[1]-z[1])<95))continue;
  const k=(H(i,20)*10)|0,ox=p[0],oy=p[1];
  if(k<2)veh(g,'bench',ox,oy,ta,null,1.3);
  else if(k==2){g.fillStyle='#2b2e33';g.beginPath();g.arc(ox,oy,2.6,0,TAU);g.fill();g.fillStyle='rgba(255,240,190,.22)';g.beginPath();g.arc(ox,oy,9,0,TAU);g.fill();g.fillStyle='#fff3c0';g.beginPath();g.arc(ox,oy,1.4,0,TAU);g.fill()}   // lampione
  else if(k==3)veh(g,'stall',ox,oy,ta,rom?pick2(['#b5523b','#c9a227','#7a5a36'],H(i,21)):pick2([t1,t2,'#e74c3c','#f1c40f','#2e86c1'],H(i,21)),1.2,{w:20,h:12});   // chiosco di cibo e bevande
  else if(k==4){for(let j=0;j<4+((H(i,22)*4)|0);j++)afig(g,ox+(H(i*9+j,23)-.5)*22,oy+(H(i*9+j,24)-.5)*14,H(i*9+j,25)*TAU,rom?ROMAN_CL[(H(i*9+j,26)*ROMAN_CL.length)|0]:(H(i*9+j,26)<.6?t1:ARENA_SHIRT[(H(i*9+j,27)*ARENA_SHIRT.length)|0]),.95)}   // gruppetto di tifosi
  else if(k==5){g.fillStyle='#3a3d42';g.beginPath();g.arc(ox,oy,2,0,TAU);g.fill();g.save();g.translate(ox,oy);g.rotate(.4);g.fillStyle=rom?'#7a2e1e':(i%2?t1:t2);g.fillRect(1,-1,14,8);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(1,-1,14,2);g.restore()}   // pennone con bandiera
  else if(k==6&&!rom)veh(g,'booth',ox,oy,ta,'#7f8c8d',1.1);   // edicola / merchandising
  else if(k==7){g.fillStyle='#3d4046';g.fillRect(ox-3,oy-3,6,6);g.fillStyle='#5d6066';g.fillRect(ox-2,oy-2,4,4)}   // cestino
  else if(k==8&&!rom){g.strokeStyle='#9aa1a8';g.lineWidth=1;for(let j=-2;j<=2;j++){g.beginPath();g.arc(ox+j*4,oy,2.4,Math.PI,0);g.stroke()}}   // rastrelliera bici
 }
 // pullman delle squadre (o carri dei gladiatori) vicino a una testata
 if(!rom&&H(5,30)<.8){const sd=H(5,31)<.5?1:-1;for(let j=0;j<2;j++)veh(g,'bus',sd*(A+P*.55),(j?-1:1)*(B*.42+(H(j,32)*30)),Math.PI/2,j?t2:t1,1.3)}
 if(rom){const sd=H(5,31)<.5?1:-1;veh(g,'horse',sd*(A+P*.5),-B*.4,Math.PI/2,'#7a4a2a',1.2);veh(g,'horse',sd*(A+P*.5)+9,-B*.4,Math.PI/2,'#d9cfc0',1.2)}}
const pick2=(a,h)=>a[(h*a.length)|0];

// ----- tribune: gradoni, settori colorati, scale, vomitori, pubblico seduto; ai varchi i tunnel d'ingresso -----
function arenaStands(g,f,H,rom,t1,t2,gt){const{A,B,D,n}=f,a=A-D,b=B-D,nr=Math.max(6,Math.round(D/7.5)),dr=D/nr,nS=rom?32:24;
 // gradoni: dall'esterno verso l'interno, ognuno col suo bordo (alzata)
 for(let j=nr-1;j>=0;j--){g.beginPath();sePath(g,a+(j+1)*dr,b+(j+1)*dr,n);
  g.fillStyle=rom?(j%2?'#cdbf9c':'#bfb08c'):(j%2?'#61666e':'#585c64');g.fill();g.strokeStyle=rom?'rgba(80,60,30,.4)':'rgba(0,0,0,.4)';g.lineWidth=1;g.stroke()}
 // corridoi orizzontali (precinzioni): uno nei palazzetti, due negli stadi grandi
 const walk=nr>=11?[Math.round(nr/3),Math.round(nr*2/3)]:[Math.round(nr/2)];
 for(const j of walk){g.beginPath();sePath(g,a+(j+1)*dr,b+(j+1)*dr,n);sePath(g,a+j*dr,b+j*dr,n);g.fillStyle=rom?'#d8ccad':'#4a4e55';g.fill('evenodd')}
 // posti e pubblico (file in cache sull'elemento: si ricalcolano una volta sola)
 if(!f._rw){f._rw=[];for(let j=0;j<nr;j++)f._rw.push(seEven(a+(j+.5)*dr,b+(j+.5)*dr,n,4.6))}
 const cr=.35+H(4,4)*.6,mode=(H(3,3)*4)|0,awayS=(H(6,6)*nS)|0;
 const seatCol=s=>rom?null:mode==0?shade(t1,-.15):mode==1?(s%2?shade(t1,-.15):shade(t2,-.15)):mode==2?(s<nS/2?shade(t1,-.15):'#9aa1a8'):shade('#9aa1a8',-.2);
 for(let j=0;j<nr;j++){if(walk.includes(j))continue;const R0=f._rw[j],L=R0.length;
  for(let i=0;i<L;i++){const p=R0[i],fr=i/L*nS,s=fr|0,inS=(fr-s)*L/nS;if(inS<1.4)continue;   // scala fra i settori
   if(arenaInGate(gt,p[0],p[1],ARENA_GW))continue;
   const den=clamp(cr*(.5+H(s,40)*.9),0,1),h=hs(i,j*977+(f.s|0),DC.seed+50);
   if(h<den){const away=Math.abs(s-awayS)<=1&&!rom,c=rom?ROMAN_CL[(hs(i,j,DC.seed+51)*ROMAN_CL.length)|0]:away?t2:(hs(i,j,DC.seed+52)<.55?t1:ARENA_SHIRT[(hs(i,j,DC.seed+51)*ARENA_SHIRT.length)|0]);
    g.fillStyle=c;g.fillRect(p[0]-1.7,p[1]-1.7,3.4,3.4);g.fillStyle=ARENA_SKIN[(hs(i,j,DC.seed+53)*ARENA_SKIN.length)|0];g.fillRect(p[0]-.8,p[1]-.8,1.6,1.6)}
   else if(!rom){g.fillStyle=seatCol(s);g.fillRect(p[0]-1.3,p[1]-1.3,2.6,2.6)}
   else if(h<den+.05){g.fillStyle='rgba(120,30,20,.6)';g.fillRect(p[0]-1,p[1]-1,2,2)}}}   // cuscini lasciati sulla pietra
 // scale fra i settori e vomitori sui corridoi
 for(let s=0;s<nS;s++){const pl=[];for(let j=0;j<nr;j++){const R0=f._rw[j];pl.push(R0[Math.round(s/nS*R0.length)%R0.length])}
  if(arenaInGate(gt,pl[0][0],pl[0][1],ARENA_GW+8))continue;
  aLine(g,pl,rom?'#e3d8bd':'#8d9299',4);aLine(g,pl,rom?'rgba(90,70,40,.45)':'rgba(0,0,0,.35)',4,[1,2.2]);
  for(const j of walk){const R0=f._rw[j],p=R0[Math.round((s+.5)/nS*R0.length)%R0.length],q=R0[(Math.round((s+.5)/nS*R0.length)+1)%R0.length];
   if(arenaInGate(gt,p[0],p[1],ARENA_GW+8))continue;g.save();g.translate(p[0],p[1]);g.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]));g.fillStyle='#1a1c20';g.fillRect(-6,-dr*.5,12,dr*.9);g.fillStyle=rom?'#a8946a':'#3b9b52';g.fillRect(-6,-dr*.5-1.2,12,1.2);g.restore()}}
 // tunnel d'ingresso ai varchi: pavimento scuro, luci, cartello
 for(const q of gt){g.save();if(q[0]){g.scale(Math.sign(q[0]),1)}else{g.rotate(Math.PI/2);g.scale(Math.sign(q[1]),1)}
  const r0=(q[0]?a:b)-6,r1=(q[0]?A:B)+2,w=ARENA_GW;g.fillStyle=rom?'#6b5a3e':'#33363b';g.fillRect(r0,-w,r1-r0,2*w);g.fillStyle=rom?'#5a4a30':'#2a2c30';g.fillRect(r0,-w,r1-r0,5);g.fillRect(r0,w-5,r1-r0,5);
  g.strokeStyle=rom?'rgba(255,230,180,.18)':'rgba(255,255,255,.14)';g.lineWidth=1;g.setLineDash([6,6]);g.beginPath();g.moveTo(r0,-w*.4);g.lineTo(r1,-w*.4);g.moveTo(r0,w*.4);g.lineTo(r1,w*.4);g.stroke();g.setLineDash([]);
  g.fillStyle=rom?'rgba(255,170,60,.7)':'rgba(255,250,220,.75)';for(let x=r0+8;x<r1-4;x+=14)g.fillRect(x,-1,3,2);
  if(!rom){g.fillStyle='#1d8f4e';g.fillRect(r1-14,-w+6,10,6);g.fillStyle='#fff';g.fillRect(r1-12,-w+8,6,2)}
  g.restore()}}

// ----- bordo del campo e cose sopra le tribune: parapetto (marmo o LED), bocche dei tunnel, torri faro, tabelloni, copertura, velario, palchi -----
function arenaRim(g,f,H,rom,t1,t2,gt){const{A,B,D,n}=f,a=A-D,b=B-D;
 g.beginPath();sePath(g,a+3,b+3,n);g.strokeStyle=rom?'#efe8d8':'#1b1e23';g.lineWidth=7;g.stroke();
 if(rom){g.beginPath();sePath(g,a,b,n);g.strokeStyle='#8a2a1c';g.lineWidth=1.5;g.stroke()}
 else{const P0=seEven(a+3,b+3,n,22),cols=[t1,t2,'#f1c40f','#ecf0f1','#2e86c1','#e74c3c'];for(let i=0;i<P0.length;i++){const p=P0[i],q=P0[(i+1)%P0.length];if(arenaInGate(gt,p[0],p[1],ARENA_GW))continue;aLine(g,[p,q],cols[(i+((H(7,7)*6)|0))%cols.length],4)}}   // cartelloni LED
 for(const q of gt){const x=q[0]?Math.sign(q[0])*a:0,y=q[1]?Math.sign(q[1])*b:0,ang=q[0]?(q[0]>0?0:Math.PI):(q[1]>0?Math.PI/2:-Math.PI/2);g.save();g.translate(x,y);g.rotate(ang);
  const w=ARENA_GW;g.fillStyle='#141518';g.beginPath();g.ellipse(2,0,w*.55,w,0,Math.PI/2,-Math.PI/2,true);g.fill();g.fillStyle=rom?'#6b4a22':'#555a61';g.fillRect(-2,-w,5,2*w);   // bocca del tunnel (cancello a grata)
  g.strokeStyle=rom?'#3b2a14':'#888';g.lineWidth=1;for(let k=-w+4;k<=w-4;k+=6){g.beginPath();g.moveTo(-2,k);g.lineTo(3,k);g.stroke()}g.restore()}
 if(rom){
  // velario: teli tesi sopra i gradoni alti, tirati da funi verso il centro; pali sul bordo esterno
  const nV=32,r0=.5;
  for(let s=0;s<nV;s++){if(H(s,60)<.3)continue;const t0=s/nV*TAU,t1v=(s+1)/nV*TAU;g.beginPath();
   for(let k=0;k<=6;k++){const p=sePt(A-6,B-6,n,t0+(t1v-t0)*k/6);k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}
   for(let k=6;k>=0;k--){const p=sePt(a+D*r0,b+D*r0,n,t0+(t1v-t0)*k/6);g.lineTo(p[0],p[1])}g.closePath();g.fillStyle=s%2?'rgba(239,226,196,.86)':'rgba(201,111,59,.82)';g.fill();g.strokeStyle='rgba(90,50,20,.35)';g.lineWidth=.8;g.stroke()}
  g.strokeStyle='rgba(60,40,20,.22)';g.lineWidth=.7;g.beginPath();for(let s=0;s<nV*2;s++){const t=s/(nV*2)*TAU,p=sePt(a+D*r0,b+D*r0,n,t),q=sePt(a*.55,b*.55,n,t);g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1])}g.stroke();
  g.fillStyle='#5a3a1a';for(let s=0;s<nV*2;s++){const p=sePt(A-4,B-4,n,s/(nV*2)*TAU);g.beginPath();g.arc(p[0],p[1],2,0,TAU);g.fill()}
  // pulvinare dell'imperatore (porpora e oro) e palco delle vestali di fronte
  const box=(x,y,c,e,k)=>{g.save();g.translate(x,y);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-27,-11,58,26);g.fillStyle=c;g.fillRect(-29,-13,58,26);g.strokeStyle=e;g.lineWidth=2;g.strokeRect(-29,-13,58,26);
   for(let i=0;i<6;i++){g.fillStyle=i%2?e:c;g.fillRect(-29+i*58/6,-13,58/6,6)}for(let i=0;i<k;i++)afig(g,-16+i*32/(k-1||1),4,Math.PI/2*Math.sign(-y),i==((k/2)|0)?'#d4a017':'#f4efe2',1.2);g.restore()};
  box(-70,b+D*.3,'#5b2a6e','#d4a017',5);box(70,-(b+D*.3),'#f4efe2','#b5523b',4)}
 else{
  // copertura trasparente sopra le file alte di un lato lungo (se non c'è la tribuna coperta lì)
  if(f.n>=3&&H(8,8)<.6){g.save();g.beginPath();g.rect(-a*.9,0,a*1.8,B+4);g.clip();g.beginPath();sePath(g,A-2,B-2,n);sePath(g,a+D*.35,b+D*.35,n);g.fillStyle='rgba(205,212,220,.55)';g.fill('evenodd');
   g.strokeStyle='rgba(60,66,74,.5)';g.lineWidth=1.2;g.beginPath();for(let x=-a*.9;x<=a*.9;x+=18){g.moveTo(x,b+D*.3);g.lineTo(x,B)}g.stroke();g.restore()}
  // torri faro sulle quattro diagonali, con la luce sul campo
  for(let k=0;k<4;k++){const t=Math.PI/4+k*Math.PI/2,p=sePt(A-12,B-12,n,t),q=sePt(A-12,B-12,n,t+.02),ang=Math.atan2(q[1]-p[1],q[0]-p[0]);g.save();g.translate(p[0],p[1]);g.rotate(ang);
   g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-14,-3,32,12);g.fillStyle='#2a2d32';g.fillRect(-16,-6,32,12);g.fillStyle='#fffbe0';for(let i=0;i<6;i++)for(let j=0;j<2;j++)g.fillRect(-14+i*5,-4+j*5,4,3.5);g.fillStyle='#3a3d42';g.fillRect(-3,6,6,6);g.restore()}
  g.save();g.beginPath();sePath(g,a,b,n);g.clip();const gr=g.createRadialGradient(0,0,0,0,0,Math.max(a,b));gr.addColorStop(0,'rgba(255,255,240,.1)');gr.addColorStop(1,'rgba(255,255,240,0)');g.fillStyle=gr;g.fillRect(-a,-b,2*a,2*b);g.restore()
  // maxischermi con il punteggio
  const sc=[(H(9,9)*5)|0,(H(10,10)*4)|0];
  for(const t of[.42,Math.PI+.42]){const p=sePt(a+D*.62,b+D*.62,n,t),q=sePt(a+D*.62,b+D*.62,n,t+.02);if(arenaInGate(gt,p[0],p[1],40))continue;g.save();g.translate(p[0],p[1]);g.rotate(Math.atan2(q[1]-p[1],q[0]-p[0])+Math.PI);
   g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-28,-9,60,22);g.fillStyle='#0d0f12';g.fillRect(-30,-11,60,22);g.strokeStyle=t1;g.lineWidth=2;g.strokeRect(-30,-11,60,22);
   g.fillStyle=t1;g.fillRect(-27,-8,14,16);g.fillStyle=t2;g.fillRect(13,-8,14,16);aText(g,sc[0]+' - '+sc[1],0,0,9,'#ffe14d');g.restore()}
  // palco autorità / tribuna stampa (vetrata) sul lato lungo libero
  if(!arenaInGate(gt,70,b+D*.45,30)){g.save();g.translate(70,b+D*.45);g.fillStyle='#1e2a36';g.fillRect(-30,-9,60,18);g.fillStyle='rgba(140,200,240,.55)';for(let i=0;i<6;i++)g.fillRect(-28+i*10,-7,8,7);g.fillStyle='#d8dde3';g.fillRect(-30,7,60,2);g.restore()}
  // bandierine sul bordo alto
  const PB=seEven(A-4,B-4,n,58);PB.forEach((p,i)=>{if(arenaInGate(gt,p[0],p[1],30))return;g.save();g.translate(p[0],p[1]);g.fillStyle='#ddd';g.fillRect(-1,-1,2,2);g.fillStyle=i%2?t1:t2;g.beginPath();g.moveTo(0,0);g.lineTo(9,2);g.lineTo(0,5);g.fill();g.restore()})}}

// ----- i campi: (g,f,a,b,n,H,t1,t2), già ritagliati sulla superellisse interna -----
const ARENA_FIELD=[
 // 0 GLADIATORI: sabbia rastrellata, botole dell'ipogeo, sangue, bracieri, coppie di gladiatori, carro, leone, armi a terra
 (g,f,a,b,n,H)=>{g.fillStyle='#d6bd85';g.fillRect(-a,-b,2*a,2*b);
  for(let i=0;i<1400;i++){const x=(H(i,100)-.5)*2*a,y=(H(i,101)-.5)*2*b;g.fillStyle=H(i,102)<.5?'rgba(120,90,40,.2)':'rgba(255,245,220,.25)';g.fillRect(x,y,1.2+H(i,103)*1.6,1.2)}
  g.strokeStyle='rgba(140,105,55,.2)';g.lineWidth=1;for(let k=.12;k<1;k+=.055){g.beginPath();sePath(g,a*k,b*k,n,90);g.stroke()}
  // ipogeo: corridoio centrale e due file di botole di legno
  g.strokeStyle='rgba(80,55,25,.4)';g.lineWidth=2;g.setLineDash([10,6]);g.beginPath();g.moveTo(-a*.8,0);g.lineTo(a*.8,0);g.stroke();g.setLineDash([]);
  for(let x=-a*.6;x<=a*.6+1;x+=a*.15)for(const sy of[-1,1]){const y=sy*b*.3;g.fillStyle='#6b4f2a';g.fillRect(x-7,y-7,14,14);g.strokeStyle='#3b2a14';g.lineWidth=1;g.strokeRect(x-7,y-7,14,14);g.beginPath();g.moveTo(x-7,y-2.3);g.lineTo(x+7,y-2.3);g.moveTo(x-7,y+2.3);g.lineTo(x+7,y+2.3);g.stroke();g.fillStyle='#2a1d0e';g.fillRect(x+3,y-1,2,2)}
  // sangue
  for(let i=0;i<10;i++){const x=(H(i,110)-.5)*a*1.4,y=(H(i,111)-.5)*b*1.4;g.fillStyle='rgba(110,18,12,.55)';g.beginPath();g.ellipse(x,y,4+H(i,112)*9,3+H(i,113)*5,H(i,114)*3,0,TAU);g.fill();g.fillStyle='rgba(110,18,12,.45)';for(let k=0;k<6;k++)g.fillRect(x+(H(i*7+k,115)-.5)*26,y+(H(i*7+k,116)-.5)*18,1.6,1.6)}
  // bracieri
  for(let k=0;k<4;k++){const p=sePt(a*.88,b*.88,n,Math.PI/4+k*Math.PI/2);g.fillStyle='#3a3530';g.beginPath();g.arc(p[0],p[1],5,0,TAU);g.fill();veh(g,'fire',p[0],p[1],0,null,1.1)}
  // gladiatori: mirmillone (scudo rettangolare) contro reziario (rete e tridente)
  const glad=(x,y,ang,ret)=>{g.save();g.translate(x,y);g.rotate(ang);
   if(ret){g.strokeStyle='rgba(60,50,30,.6)';g.lineWidth=.6;g.beginPath();g.arc(-6,7,6,0,TAU);for(let k=-5;k<=5;k+=2.5){g.moveTo(-12,7+k);g.lineTo(0,7+k);g.moveTo(-6+k,1);g.lineTo(-6+k,13)}g.stroke();
    aLine(g,[[0,-3],[13,-3]],'#7a5a36',1.2);aLine(g,[[13,-5],[16,-5]],'#aaa',.8);aLine(g,[[13,-3],[16,-3]],'#aaa',.8);aLine(g,[[13,-1],[16,-1]],'#aaa',.8);aLine(g,[[13,-5],[13,-1]],'#aaa',.8)}
   else{g.fillStyle='#9c2a1a';g.fillRect(3,-6,3,10);g.strokeStyle='#d4a017';g.lineWidth=.6;g.strokeRect(3,-6,3,10);aLine(g,[[2,4],[9,5]],'#cfd3d8',1.2)}
   afig(g,0,0,0,ret?'#c9b28a':'#8a6a3a',1.5,'#c68642');g.fillStyle=ret?'#c68642':'#9aa1a8';g.beginPath();g.arc(.4,0,2.1,0,TAU);g.fill();if(!ret){g.fillStyle='#c0392b';g.fillRect(-1.5,-.5,3,1)}g.restore()};
  const np=1+((H(1,120)*3)|0);for(let i=0;i<np;i++){const x=(H(i,121)-.5)*a*1.1,y=(H(i,122)-.5)*b*.9,an=H(i,123)*TAU;glad(x,y,an,0);glad(x+Math.cos(an)*14,y+Math.sin(an)*14,an+Math.PI,1);
   if(i==0)afig(g,x+Math.cos(an+1.6)*16,y+Math.sin(an+1.6)*16,an-1.6,'#f4efe2',1.3)}   // summa rudis (arbitro)
  // carro con due cavalli
  if(H(2,124)<.6){const x=(H(2,125)-.5)*a,y=(H(2,126)<.5?-1:1)*b*.55,an=H(2,127)<.5?0:Math.PI;g.save();g.translate(x,y);g.rotate(an);veh(g,'horse',8,-3.5,0,'#f4f1e8',1);veh(g,'horse',8,3.5,0,'#2a2018',1);
   g.fillStyle='#8a5a2a';g.beginPath();g.arc(-6,0,6,Math.PI/2,-Math.PI/2);g.fill();g.fillStyle='#d4a017';g.fillRect(-7,-7,2,14);aLine(g,[[-6,0],[4,0]],'#5a3a1a',1);afig(g,-6,0,0,'#c0392b',1.2);
   g.strokeStyle='rgba(120,90,40,.4)';g.lineWidth=1;g.beginPath();g.moveTo(-8,-7);g.lineTo(-60,-9);g.moveTo(-8,7);g.lineTo(-60,9);g.stroke();g.restore()}
  // leone
  if(H(3,128)<.55){const x=(H(3,129)-.5)*a*1.2,y=(H(3,130)-.5)*b,an=H(3,131)*TAU;g.save();g.translate(x,y);g.rotate(an);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(1,2,10,4.5,0,0,TAU);g.fill();
   g.fillStyle='#c8913a';g.beginPath();g.ellipse(0,0,9,4,0,0,TAU);g.fill();g.fillStyle='#7a4a1a';g.beginPath();g.arc(7,0,4.6,0,TAU);g.fill();g.fillStyle='#d9a24a';g.beginPath();g.arc(8.5,0,2.6,0,TAU);g.fill();aLine(g,[[-9,0],[-14,2],[-16,1]],'#c8913a',1.2);g.restore()}
  // armi e scudi abbandonati
  for(let i=0;i<8;i++){const x=(H(i,140)-.5)*a*1.5,y=(H(i,141)-.5)*b*1.4,an=H(i,142)*TAU,k=(H(i,143)*3)|0;g.save();g.translate(x,y);g.rotate(an);
   if(k==0){g.fillStyle='#b8862a';g.beginPath();g.arc(0,0,4,0,TAU);g.fill();g.fillStyle='#8a5a1a';g.beginPath();g.arc(0,0,1.4,0,TAU);g.fill()}else if(k==1)aLine(g,[[-5,0],[5,0]],'#cfd3d8',1.4);else{aLine(g,[[-7,0],[7,0]],'#7a5a36',1);aLine(g,[[7,-2],[9,-2]],'#aaa',.7);aLine(g,[[7,2],[9,2]],'#aaa',.7)}g.restore()}},

 // 1 CALCIO: erba a strisce, linee regolamentari, porte con la rete, panchine, cartelloni, 22 giocatori, arbitro e guardalinee, fotografi
 (g,f,a,b,n,H,t1,t2)=>{g.fillStyle='#3a8a37';g.fillRect(-a,-b,2*a,2*b);
  const fit=seFit(a,b,n,105/68),sx=fit[0]*.86/52.5,hw=52.5*sx,hh=34*sx;
  for(let i=-14;i<14;i++)if(i%2==0){g.fillStyle='rgba(255,255,255,.07)';g.fillRect(i*hw/9,-b,hw/9,2*b)}
  g.fillStyle='rgba(0,0,0,.05)';for(let j=-8;j<8;j+=2)g.fillRect(-a,j*hh/6,2*a,hh/6);
  for(let i=0;i<60;i++){g.fillStyle='rgba(120,90,40,.12)';g.beginPath();g.ellipse((H(i,200)-.5)*hw*.6+(H(i,201)<.5?-1:1)*hw*.85,(H(i,202)-.5)*hh*.5,3+H(i,203)*5,2,0,0,TAU);g.fill()}   // erba consumata davanti alle porte
  g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=1.5;g.strokeRect(-hw,-hh,2*hw,2*hh);
  g.beginPath();g.moveTo(0,-hh);g.lineTo(0,hh);g.stroke();g.beginPath();g.arc(0,0,9.15*sx,0,TAU);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(0,0,1.6,0,TAU);g.fill();
  for(const sd of[-1,1]){g.strokeRect(sd>0?hw-16.5*sx:-hw,-20.16*sx,16.5*sx,40.32*sx);g.strokeRect(sd>0?hw-5.5*sx:-hw,-9.16*sx,5.5*sx,18.32*sx);
   const px=sd*(hw-11*sx);g.beginPath();g.arc(px,0,1.3,0,TAU);g.fill();const th=Math.acos(5.5/9.15);g.beginPath();if(sd>0)g.arc(px,0,9.15*sx,Math.PI-th,Math.PI+th);else g.arc(px,0,9.15*sx,-th,th);g.stroke();
   for(const sy of[-1,1]){const c=Math.atan2(-sy,-sd);g.beginPath();g.arc(sd*hw,sy*hh,Math.max(2,sx),c-Math.PI/4,c+Math.PI/4);g.stroke();
    aLine(g,[[sd*hw,sy*hh],[sd*hw,sy*hh-sy*4]],'#ddd',1);g.fillStyle='#f1c40f';g.beginPath();g.moveTo(sd*hw,sy*hh-sy*4);g.lineTo(sd*hw+sd*4,sy*hh-sy*3);g.lineTo(sd*hw,sy*hh-sy*2);g.fill()}   // bandierine d'angolo
   const gx=sd*hw,gd=2.2*sx,gw=3.66*sx;g.fillStyle='rgba(255,255,255,.18)';g.fillRect(sd>0?gx:gx-gd,-gw,gd,2*gw);g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=.6;g.beginPath();for(let y=-gw;y<=gw;y+=2.2){g.moveTo(gx,y);g.lineTo(gx+sd*gd,y)}for(let x=0;x<=gd;x+=2.2){g.moveTo(gx+sd*x,-gw);g.lineTo(gx+sd*x,gw)}g.stroke();
   g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(gx,-gw);g.lineTo(gx+sd*gd,-gw);g.lineTo(gx+sd*gd,gw);g.lineTo(gx,gw);g.stroke();g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=1.5}
  // panchine coperte e area tecnica
  for(const sd of[-1,1]){const x=sd*12*sx,y=hh+4*sx;g.fillStyle='rgba(20,30,40,.55)';g.fillRect(x-6*sx,y,12*sx,2.6*sx);g.strokeStyle='rgba(200,230,255,.5)';g.lineWidth=1;g.strokeRect(x-6*sx,y,12*sx,2.6*sx);
   for(let k=0;k<7;k++)afig(g,x-5*sx+k*1.6*sx,y+1.3*sx,-Math.PI/2,sd<0?t1:t2,.8);g.strokeStyle='rgba(255,255,255,.6)';g.setLineDash([2,2]);g.strokeRect(x-8*sx,hh+.6*sx,16*sx,3*sx);g.setLineDash([])}
  // fotografi dietro le porte
  for(const sd of[-1,1])for(let k=0;k<6;k++)afig(g,sd*(hw+3.5*sx),(-6+k*2.4+H(k*sd+9,210))*sx,sd>0?Math.PI:0,'#3d4046',.85);
  // giocatori (4-4-2), portieri, palla, arbitro e guardalinee
  const F=[[-.94,0],[-.68,-.62],[-.7,-.22],[-.7,.22],[-.68,.62],[-.38,-.66],[-.4,-.22],[-.4,.22],[-.38,.66],[-.12,-.24],[-.1,.26]],sh=(H(1,220)-.5)*.5;
  F.forEach((q,i)=>{const j=(H(i,221)-.5)*.08;afig(g,(q[0]+(i?sh:0)+j)*hw,(q[1]+j)*hh,0,i?t1:'#f1c40f',1.2);afig(g,(-q[0]+(i?sh:0)-j)*hw,(q[1]-j*.5)*hh,Math.PI,i?t2:'#27ae60',1.2)});
  const bx=(sh+(H(2,222)-.5)*.3)*hw,by=(H(3,223)-.5)*hh;g.fillStyle='#fff';g.beginPath();g.arc(bx,by,1.6,0,TAU);g.fill();g.fillStyle='#111';g.fillRect(bx-.5,by-.5,1,1);
  afig(g,bx-8,by+10,Math.PI/2,'#111',1.1);afig(g,sh*hw*.5,-hh-1.5*sx,Math.PI/2,'#f1c40f',1);afig(g,-sh*hw*.5,hh+1.5*sx,-Math.PI/2,'#f1c40f',1);
  // cartelloni a bordo campo
  const ad=[t1,t2,'#ecf0f1','#e74c3c','#2e86c1','#f39c12'];for(const sy of[-1,1])for(let x=-hw;x<hw;x+=12*sx){g.fillStyle=ad[((x/sx|0)+sy*3+99)%ad.length];g.fillRect(x+.5,sy*(hh+7*sx)-1,12*sx-1,2.4)}},

 // 2 BASKET: pavimento del palazzetto, parquet a listelli, aree dipinte, linee da tre punti, canestri, panchine, tavolo dei giudici, posti a bordo campo, cheerleader
 (g,f,a,b,n,H,t1,t2)=>{g.fillStyle='#2a2e35';g.fillRect(-a,-b,2*a,2*b);
  const fit=seFit(a,b,n,28/15),sx=fit[0]*.8/14,hw=14*sx,hh=7.5*sx;
  g.fillStyle=shade(t1,-.35);g.fillRect(-hw-2*sx,-hh-2*sx,2*hw+4*sx,2*hh+4*sx);   // fascia esterna col colore di casa
  g.fillStyle='#c99258';g.fillRect(-hw,-hh,2*hw,2*hh);
  for(let y=-hh,r=0;y<hh;y+=2.2,r++){const off=H(r,300)*40;for(let x=-hw+off%30-30;x<hw;x+=30+H(r*7,301)*30){g.fillStyle=H(r*31+(x|0),302)<.5?'rgba(120,70,20,.12)':'rgba(255,230,190,.1)';g.fillRect(Math.max(-hw,x),y,Math.min(30,hw-x),2.1)}g.fillStyle='rgba(90,50,15,.18)';g.fillRect(-hw,y+2.1,2*hw,.25)}
  g.strokeStyle='#fff';g.lineWidth=1.3;
  for(const sd of[-1,1]){const bx=sd*(hw-1.575*sx);
   g.fillStyle=shade(t1,-.1);g.fillRect(sd>0?hw-5.8*sx:-hw,-2.45*sx,5.8*sx,4.9*sx);g.strokeRect(sd>0?hw-5.8*sx:-hw,-2.45*sx,5.8*sx,4.9*sx);   // area dei tre secondi
   g.beginPath();g.arc(sd*(hw-5.8*sx),0,1.8*sx,0,TAU);g.stroke();
   for(let k=1;k<4;k++)for(const sy of[-1,1])aLine(g,[[sd*(hw-(1.75+k*.9)*sx),sy*2.45*sx],[sd*(hw-(1.75+k*.9)*sx),sy*2.75*sx]],'#fff',1);   // tacche dei rimbalzi
   const th=Math.asin(6.6/6.75);g.beginPath();g.moveTo(sd*hw,-6.6*sx);g.lineTo(sd*(hw-1.575*sx-6.75*sx*Math.cos(th)),-6.6*sx);   // linea da tre punti
   if(sd>0)g.arc(bx,0,6.75*sx,Math.PI+th,Math.PI-th,true);else g.arc(bx,0,6.75*sx,-th,th);g.lineTo(sd*hw,6.6*sx);g.stroke();
   g.beginPath();g.arc(bx,0,1.25*sx,sd>0?Math.PI/2:-Math.PI/2,sd>0?Math.PI*1.5:Math.PI/2);g.stroke();
   aLine(g,[[sd*(hw-1.2*sx),-.9*sx],[sd*(hw-1.2*sx),.9*sx]],'#f4f4f4',2.2);g.strokeStyle='#ff6a1a';g.lineWidth=1.3;g.beginPath();g.arc(bx,0,Math.max(1.6,.23*sx),0,TAU);g.stroke();g.strokeStyle='#fff';g.lineWidth=1.3;
   g.fillStyle=t1;g.fillRect(sd*(hw+1.4*sx)-2,-3,4,6)}   // supporto imbottito del canestro
  g.strokeRect(-hw,-hh,2*hw,2*hh);g.beginPath();g.moveTo(0,-hh);g.lineTo(0,hh);g.stroke();g.fillStyle=t2;g.beginPath();g.arc(0,0,1.8*sx,0,TAU);g.fill();g.stroke();aText(g,'★',0,0,Math.max(8,sx*1.8),t1);
  // panchine, tavolo dei giudici, posti a bordo campo, cheerleader
  g.fillStyle='#1a1d22';g.fillRect(-3*sx,hh+1*sx,6*sx,1.2*sx);for(let k=0;k<4;k++)afig(g,-2*sx+k*1.3*sx,hh+2.6*sx,-Math.PI/2,'#2c3e50',.8);
  for(const sd of[-1,1])for(let k=0;k<8;k++){g.fillStyle='#3a3f47';g.fillRect(sd*(5+k*.95)*sx-2,hh+1.2*sx,4,4);afig(g,sd*(5+k*.95)*sx,hh+1.8*sx,-Math.PI/2,sd<0?t1:t2,.75)}
  for(const sy of[-1,1])for(let r=0;r<2;r++)for(let x=-hw+2;x<hw-2;x+=4.4){if(sy>0&&Math.abs(x)<hw*.9)continue;const h=H((x|0)+r*999+sy*7,310);g.fillStyle='#4a2a2a';g.fillRect(x,sy*(hh+(2.2+r*1.2)*sx)-1.6,3.4,3.2);if(h<.85){g.fillStyle=h<.4?t1:ARENA_SHIRT[(h*ARENA_SHIRT.length)|0];g.fillRect(x+.4,sy*(hh+(2.2+r*1.2)*sx)-1.2,2.6,2.4)}}
  for(let k=0;k<6;k++)afig(g,-hw-1*sx,(-3+k*1.2)*sx,0,k%2?'#ff69b4':'#ffffff',.9);
  // giocatori: attacco della squadra di casa verso destra
  const O=[[.62,0],[.8,-.62],[.8,.62],[.92,-.2],[.9,.22]],Dd=[[.7,-.05],[.84,-.5],[.84,.5],[.96,-.12],[.95,.15]];
  O.forEach((q,i)=>afig(g,q[0]*hw,q[1]*hh,0,t1,1.25));Dd.forEach((q,i)=>afig(g,q[0]*hw,q[1]*hh,Math.PI,t2,1.25));
  g.fillStyle='#e8752a';g.beginPath();g.arc(.6*hw+2,1,1.7,0,TAU);g.fill();
  for(const q of[[.5,-1.08],[.98,1.08],[.2,1.08]])afig(g,q[0]*hw,q[1]*hh,q[1]>0?-Math.PI/2:Math.PI/2,'#dcdcdc',1)},

 // 3 ATLETICA: pista rossa a 8 corsie, prato centrale, salto in lungo, alto, getto del peso, martello, giavellotto, siepi, ostacoli, atleti in gara
 (g,f,a,b,n,H,t1,t2)=>{g.fillStyle='#3d7f3a';g.fillRect(-a,-b,2*a,2*b);
  const fit=seFit(a,b,n,177/92.6);let sx=Math.min(fit[1]*1.08,b*.95)/46.3;if(sx*(42.2+46.3)>a*.97)sx=a*.97/(42.2+46.3);const s=42.2*sx;
  const stad=r=>{g.beginPath();g.moveTo(-s,-r);g.lineTo(s,-r);g.arc(s,0,r,-Math.PI/2,Math.PI/2);g.lineTo(-s,r);g.arc(-s,0,r,Math.PI/2,Math.PI*1.5);g.closePath()};
  stad(48*sx);g.fillStyle='#a9452f';g.fill();stad(36.5*sx);g.fillStyle='#3f8a3c';g.fill();
  g.save();stad(36.4*sx);g.clip();for(let i=-12;i<12;i+=2){g.fillStyle='rgba(255,255,255,.07)';g.fillRect(i*6*sx,-b,6*sx,2*b)}g.restore();
  g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=.9;for(let k=0;k<=8;k++){stad((36.5+1.22*k)*sx);g.stroke()}
  for(let k=0;k<8;k++)aText(g,String(k+1),s+4*sx,(36.5+1.22*k+.61)*sx,Math.max(5,sx*.9),'#fff',-Math.PI/2);
  for(let i=0;i<8;i++){const y=(36.5+1.22*i)*sx;aLine(g,[[s,y],[s,y+1.22*sx]],i%2?'#111':'#fff',3)}   // traguardo a scacchi
  for(let k=0;k<8;k++){const x=-s*.2+k*2.4*sx;aLine(g,[[x,-(36.5+1.22*k)*sx],[x,-(36.5+1.22*(k+1))*sx]],'#fff',1.2)}   // partenze scalate sul rettilineo opposto
  // ostacoli sul rettilineo d'arrivo
  for(let x=-s*.7;x<s*.6;x+=9*sx)for(let k=0;k<8;k++){const y=(36.5+1.22*k)*sx;aLine(g,[[x,y+1.5],[x,y+1.22*sx-1.5]],'#f4f4f4',1.6);aLine(g,[[x,y+1.5],[x,y+3]],'#222',1.6)}
  // riviera delle siepi (dentro la curva)
  {const r=34*sx;g.fillStyle='#2a7fb0';g.fillRect(-s-r*.9,-4*sx,3.6*sx,8*sx);g.strokeStyle='#ddd';g.lineWidth=1;g.strokeRect(-s-r*.9,-4*sx,3.6*sx,8*sx);aLine(g,[[-s-r*.9+3.6*sx,-4*sx],[-s-r*.9+3.6*sx,4*sx]],'#7a5a36',2)}
  // salto in lungo: pedana e buca di sabbia
  g.fillStyle='#8a3a28';g.fillRect(-s*.6,-30*sx,40*sx,1.4*sx);g.fillStyle='#e3d3a3';g.fillRect(-s*.6+40*sx,-31*sx,9*sx,3.4*sx);g.fillStyle='#fff';g.fillRect(-s*.6+38*sx,-30*sx,.6*sx,1.4*sx);
  // salto in alto: materasso e ritti
  g.fillStyle='#1f5fbf';g.fillRect(s+14*sx,-4*sx,5*sx,8*sx);g.fillStyle='#2f75e0';g.fillRect(s+14.4*sx,-3.6*sx,4.2*sx,7.2*sx);aLine(g,[[s+13.6*sx,-4.5*sx],[s+13.6*sx,4.5*sx]],'#f1c40f',1.2);g.fillStyle='#a9452f';g.beginPath();g.arc(s+6*sx,0,9*sx,Math.PI/2,-Math.PI/2);g.closePath();g.fill();
  // peso e martello: pedane circolari con il settore di lancio e la gabbia a C
  for(const[cx,cy,cg]of[[-s*.25,18*sx,0],[s*.35,20*sx,1]]){g.fillStyle='#9aa1a8';g.beginPath();g.arc(cx,cy,1.2*sx+1,0,TAU);g.fill();aLine(g,[[cx,cy],[cx+22*sx*Math.cos(-2.6),cy+22*sx*Math.sin(-2.6)]],'#fff',.8);aLine(g,[[cx,cy],[cx+22*sx*Math.cos(-2.0),cy+22*sx*Math.sin(-2.0)]],'#fff',.8);
   if(cg){g.strokeStyle='#2b2e33';g.lineWidth=1.6;g.beginPath();g.arc(cx,cy,3.5*sx,-2.3+.6,-2.3-.6+TAU);g.stroke()}}
  // giavellotto: pedana lunga e settore
  aLine(g,[[s*.1,-18*sx],[s*.1+30*sx,-18*sx]],'#8a3a28',1.4*sx);aLine(g,[[s*.1+30*sx,-18*sx],[s*.1+60*sx,-26*sx]],'rgba(255,255,255,.6)',.8);aLine(g,[[s*.1+30*sx,-18*sx],[s*.1+60*sx,-10*sx]],'rgba(255,255,255,.6)',.8);
  // atleti in gara in curva e giudici
  const pos=H(1,320)*Math.PI;for(let k=0;k<8;k++){const t=pos+(H(k,321)-.5)*.25,r=(36.5+1.22*k+.6)*sx;afig(g,s+Math.cos(t-Math.PI/2)*r,Math.sin(t-Math.PI/2)*r,t,ARENA_SHIRT[(k*5+3)%ARENA_SHIRT.length],1)}
  for(let k=0;k<4;k++)afig(g,s+1.5*sx+k*1.6*sx,49*sx,-Math.PI/2,'#2c3e50',.9);for(let k=0;k<3;k++)afig(g,-s*.6+(30+k*2)*sx,-27.5*sx,Math.PI/2,k?'#ecf0f1':t1,1)},

 // 4 TENNIS: superficie (terra, erba o cemento), righe, rete con i paletti, sedia dell'arbitro, panchine, raccattapalle, giudici di linea, giocatori, sponsor
 (g,f,a,b,n,H,t1,t2)=>{const ty=(H(1,400)*3)|0,SU=[['#b65a36','#c0643c'],['#4f8a3c','#5b9a46'],['#2c7a52','#2f6fb0']][ty];
  g.fillStyle=SU[0];g.fillRect(-a,-b,2*a,2*b);
  const fit=seFit(a,b,n,36.6/18.3),sx=fit[0]*.9/18.3,hw=11.885*sx,hh=5.485*sx;
  g.fillStyle=SU[1];g.fillRect(-hw,-hh,2*hw,2*hh);
  if(ty==0){g.strokeStyle='rgba(255,230,210,.15)';g.lineWidth=1;for(let i=0;i<30;i++){const x=(H(i,401)-.5)*2*hw,y=(H(i,402)-.5)*2*hh;g.beginPath();g.moveTo(x,y);g.lineTo(x+(H(i,403)-.5)*14,y+(H(i,404)-.5)*4);g.stroke()}}   // scivolate sulla terra
  if(ty==1){g.fillStyle='rgba(255,255,255,.07)';for(let i=-8;i<8;i+=2)g.fillRect(i*hw/8,-hh,hw/8,2*hh);g.fillStyle='rgba(150,120,70,.35)';for(const sd of[-1,1]){g.beginPath();g.ellipse(sd*hw*.95,0,hw*.08,hh*.5,0,0,TAU);g.fill()}}   // erba consumata a fondo campo
  g.strokeStyle='#fff';g.lineWidth=1.4;g.strokeRect(-hw,-hh,2*hw,2*hh);aLine(g,[[-hw,-4.115*sx],[hw,-4.115*sx]],'#fff',1.2);aLine(g,[[-hw,4.115*sx],[hw,4.115*sx]],'#fff',1.2);
  aLine(g,[[-6.4*sx,-4.115*sx],[-6.4*sx,4.115*sx]],'#fff',1.2);aLine(g,[[6.4*sx,-4.115*sx],[6.4*sx,4.115*sx]],'#fff',1.2);aLine(g,[[-6.4*sx,0],[6.4*sx,0]],'#fff',1.2);
  for(const sd of[-1,1])aLine(g,[[sd*hw,0],[sd*(hw-.6*sx),0]],'#fff',1.2);
  aLine(g,[[0,-6.4*sx],[0,6.4*sx]],'rgba(20,20,20,.7)',2.4);aLine(g,[[0,-6.4*sx],[0,6.4*sx]],'#f4f4f4',.8);for(const sy of[-1,1]){g.fillStyle='#1d1d1d';g.beginPath();g.arc(0,sy*6.4*sx,1.8,0,TAU);g.fill()}
  // sedia dell'arbitro, panchine dei giocatori con ombrellone, raccattapalle, giudici di linea
  g.fillStyle='#2b2e33';g.fillRect(-1.5*sx/2-2,-(hh+2.4*sx)-3,6,6);afig(g,0,-(hh+2.4*sx),Math.PI/2,'#2c3e50',1.2);
  for(const sd of[-1,1]){g.fillStyle='#1e5a3a';g.fillRect(sd*2.5*sx-4,-(hh+2.6*sx)-2,8,4);afig(g,sd*2.5*sx,-(hh+2.4*sx),Math.PI/2,sd<0?t1:t2,1);veh(g,'parasol',sd*3.6*sx,-(hh+3.2*sx),0,sd<0?t1:t2,.8)}
  for(const q of[[0,6.9],[0,-6.9],[-12.9,-6],[-12.9,6],[12.9,-6],[12.9,6]])afig(g,q[0]*sx,q[1]*sx,q[0]?(q[0]>0?Math.PI:0):(q[1]>0?-Math.PI/2:Math.PI/2),'#7f8c8d',.85);
  for(const q of[[-14.8,-4.1],[14.8,4.1],[-6.4,-7.6],[6.4,7.6]])afig(g,q[0]*sx,q[1]*sx,0,'#e8e2d2',.9);
  const dbl=H(2,405)<.3,PL=dbl?[[-.85,-.35],[-.5,.35],[.85,.35],[.5,-.3]]:[[-1.06,(H(3,406)-.5)*.8],[1.04,(H(4,407)-.5)*.8]];
  PL.forEach((q,i)=>afig(g,q[0]*hw,q[1]*hh,q[0]<0?0:Math.PI,q[0]<0?'#ffffff':t2,1.3));
  g.fillStyle='#d7f53a';g.beginPath();g.arc((H(5,408)-.5)*hw,(H(6,409)-.5)*hh,1.3,0,TAU);g.fill();
  for(const sd of[-1,1]){g.fillStyle=sd<0?t1:t2;g.fillRect(sd*(17.4*sx)-1.6,-hh*.9,3.2,hh*1.8);aText(g,'ACE',sd*17.4*sx,0,Math.max(5,sx),'#fff',Math.PI/2*sd)}},

 // 5 FOOTBALL AMERICANO: strisce ogni 5 yard, linee, numeri, mete colorate, pali a Y, logo, panchine, 22 giocatori in formazione, arbitri, catena dei dieci yard
 (g,f,a,b,n,H,t1,t2)=>{g.fillStyle='#3b8a3a';g.fillRect(-a,-b,2*a,2*b);
  const fit=seFit(a,b,n,120/53.33),sx=fit[0]*.9/60,hw=60*sx,hh=26.67*sx;
  for(let y=-50;y<50;y+=10){g.fillStyle='rgba(255,255,255,.06)';g.fillRect(y*sx,-hh,5*sx,2*hh)}
  for(const sd of[-1,1]){g.fillStyle=sd<0?t1:t2;g.fillRect(sd>0?50*sx:-hw,-hh,10*sx,2*hh);g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=1;g.beginPath();for(let k=-30;k<30;k+=3){g.moveTo(sd*55*sx+k*sx-5*sx,-hh);g.lineTo(sd*55*sx+k*sx+5*sx,hh)}g.save();g.beginPath();g.rect(sd>0?50*sx:-hw,-hh,10*sx,2*hh);g.clip();g.stroke();g.restore();
   aText(g,sd<0?'HOME':'AWAY',sd*55*sx,0,Math.max(7,sx*4),'rgba(255,255,255,.85)',sd*Math.PI/2)}
  g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(-hw,-hh,2*hw,2*hh);
  for(let yd=-50;yd<=50;yd+=5)aLine(g,[[yd*sx,-hh],[yd*sx,hh]],'rgba(255,255,255,.85)',yd%10?.8:1.2);
  for(let yd=-49;yd<=49;yd++){if(yd%5==0)continue;for(const y of[-3.08,3.08,-hh/sx+.6,hh/sx-.6])aLine(g,[[yd*sx,(y-.4)*sx],[yd*sx,(y+.4)*sx]],'rgba(255,255,255,.7)',.6)}
  for(let yd=-40;yd<=40;yd+=10){const num=String(50-Math.abs(yd));for(const sy of[-1,1])aText(g,num,yd*sx,sy*(hh-12*sx),Math.max(6,sx*2.2),'rgba(255,255,255,.85)',sy>0?0:Math.PI)}
  for(const sd of[-1,1]){const x=sd*(hw+.6*sx);aLine(g,[[x,-3.08*sx],[x,3.08*sx]],'#f1c40f',2);aLine(g,[[x,0],[x+sd*2*sx,0]],'#f1c40f',2);g.fillStyle='#f1c40f';for(const sy of[-1,1]){g.beginPath();g.arc(x,sy*3.08*sx,1.8,0,TAU);g.fill()}}
  g.fillStyle=t1;g.beginPath();g.arc(0,0,6*sx,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=1.2;g.stroke();aText(g,'★',0,0,Math.max(8,sx*6),t2);
  // panchine (area squadra) sulle due linee laterali
  for(const sd of[-1,1]){g.fillStyle='rgba(255,255,255,.12)';g.fillRect(-15*sx,sd>0?hh+1:-hh-6*sx,30*sx,6*sx);for(let k=0;k<16;k++)afig(g,(-14+k*1.8)*sx,sd*(hh+3*sx),-sd*Math.PI/2,sd<0?t1:t2,.85)}
  // formazione sulla linea di scrimmage
  const L=(H(1,500)-.5)*70,x0=L*sx;
  for(let k=-2;k<=2;k++){afig(g,x0-1*sx,k*1.2*sx,0,t1,1.15);afig(g,x0+1.4*sx,k*1.3*sx,Math.PI,t2,1.15)}
  for(const q of[[-5,0],[-8,0],[-1,10],[-1,-12],[-2,-3.5]])afig(g,x0+q[0]*sx,q[1]*sx,0,t1,1.15);
  for(const q of[[5,0],[5,-6],[5,6],[10,-10],[10,10],[16,0]])afig(g,x0+q[0]*sx,q[1]*sx,Math.PI,t2,1.15);
  g.fillStyle='#7a3b12';g.beginPath();g.ellipse(x0,0,1.6,1,0,0,TAU);g.fill();aLine(g,[[x0,-hh],[x0,hh]],'rgba(60,130,255,.55)',1.4);aLine(g,[[x0+10*sx,-hh],[x0+10*sx,hh]],'rgba(255,220,40,.6)',1.4);   // linee virtuali
  for(const q of[[-12,0],[8,-6],[8,6],[0,-hh/sx-1.5],[0,hh/sx+1.5]]){afig(g,x0+q[0]*sx,q[1]*sx,Math.PI/2,'#f4f4f4',1);g.fillStyle='#111';g.fillRect(x0+q[0]*sx-1.4,q[1]*sx-.4,2.8,.8)}   // arbitri a righe
  for(const dx of[0,10])g.fillStyle='#ff7a1a',g.fillRect(x0+dx*sx-1.5,hh+2*sx,3,3)},   // catena dei dieci yard

 // 6 BASEBALL: diamante con le basi, monte di lancio, terra del diamante, prato a scacchi, traccia di avvertimento, linee di foul, panchine interrate, bullpen, nove difensori, battitore, arbitro
 (g,f,a,b,n,H,t1,t2)=>{g.fillStyle='#3f8a3c';g.fillRect(-a,-b,2*a,2*b);
  const hx=-a*.62,inS=(x,y)=>Math.pow(Math.abs(x/a),n)+Math.pow(Math.abs(y/b),n)<=1;let R0=1e9;
  for(let th=-Math.PI/4;th<=Math.PI/4+1e-6;th+=Math.PI/40){let r=10;while(r<3*a&&inS(hx+Math.cos(th)*r,Math.sin(th)*r))r+=3;R0=Math.min(R0,r-3)}
  const R=R0*.94,ft=R/400,P2=(d,t)=>[hx+Math.cos(t)*d*ft,Math.sin(t)*d*ft],base=[[90,Math.PI/4],[127.3,0],[90,-Math.PI/4]].map(q=>P2(q[0],q[1]));
  const wedge=r=>{g.beginPath();g.moveTo(hx,0);g.arc(hx,0,r,-Math.PI/4,Math.PI/4);g.closePath()};
  g.fillStyle='#357a33';g.fillRect(-a,-b,2*a,2*b);wedge(R);g.fillStyle='#46943f';g.fill();
  g.save();wedge(R);g.clip();g.fillStyle='rgba(255,255,255,.07)';for(let i=-30;i<30;i++)for(let j=-30;j<30;j++)if((i+j)%2==0)g.fillRect(hx+i*14,j*14,14,14);g.restore();
  g.beginPath();g.arc(hx,0,R,-Math.PI/4,Math.PI/4);g.arc(hx,0,R-15*ft,Math.PI/4,-Math.PI/4,true);g.closePath();g.fillStyle='#b98a5a';g.fill();   // traccia di avvertimento
  g.save();wedge(R);g.clip();g.fillStyle='#b98a5a';g.beginPath();g.arc(hx+60.5*ft,0,95*ft,0,TAU);g.fill();g.restore();
  g.fillStyle='#46943f';g.beginPath();const ins=[P2(0,0),...base].map((p,i)=>{const c=[hx+63.6*ft,0];return[c[0]+(p[0]-c[0])*.83,c[1]+(p[1]-c[1])*.83]});g.moveTo(ins[0][0],ins[0][1]);ins.slice(1).forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fill();   // erba del diamante
  g.fillStyle='#b98a5a';g.beginPath();g.arc(hx,0,13*ft,0,TAU);g.fill();g.beginPath();g.arc(hx+60.5*ft,0,9*ft,0,TAU);g.fill();g.fillStyle='#fff';g.fillRect(hx+60.5*ft-.6,-2,1.2,4);   // casa base e monte
  for(const p of base){g.save();g.translate(p[0],p[1]);g.rotate(Math.PI/4);g.fillStyle='#fff';g.fillRect(-2,-2,4,4);g.restore()}
  g.fillStyle='#fff';g.beginPath();g.moveTo(hx-1.5,-1.5);g.lineTo(hx+1,-1.5);g.lineTo(hx+2.2,0);g.lineTo(hx+1,1.5);g.lineTo(hx-1.5,1.5);g.fill();
  aLine(g,[[hx,0],P2(R/ft,Math.PI/4)],'#fff',1.1);aLine(g,[[hx,0],P2(R/ft,-Math.PI/4)],'#fff',1.1);
  g.strokeStyle='#fff';g.lineWidth=.8;g.strokeRect(hx-3*ft-2,-4*ft-3,3*ft,3*ft);g.strokeRect(hx-3*ft-2,1*ft+3,3*ft,3*ft);
  for(const sy of[-1,1]){const p=P2(R/ft,sy*Math.PI/4);g.fillStyle='#f1c40f';g.beginPath();g.arc(p[0],p[1],2.4,0,TAU);g.fill();
   const d=P2(60,sy*Math.PI/4);g.fillStyle='#1d1f24';g.save();g.translate(d[0],d[1]+sy*14);g.rotate(sy*Math.PI/4);g.fillRect(-14,-4,28,8);for(let k=0;k<6;k++)afig(g,-11+k*4.4,0,-sy*Math.PI/2,sy>0?t1:t2,.8);g.restore();   // panchine interrate
   const bp=P2(R/ft-30,sy*(Math.PI/4-.12));g.fillStyle='#b98a5a';g.fillRect(bp[0]-10,bp[1]-3,20,6);afig(g,bp[0]-4,bp[1],0,sy>0?t1:t2,.9)}   // bullpen
  for(const r of[[22,.9],[22,-.9]]){const p=P2(r[0],Math.PI/2*r[1]*1.4);g.strokeStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(p[0]-10,p[1],2.6,0,TAU);g.stroke()}
  const DF=[[60.5,0],[-3,0],[85,.62],[140,.18],[140,-.18],[85,-.62],[260,-.5],[320,0],[260,.5]];DF.forEach(q=>{const p=P2(q[0],q[1]);afig(g,p[0],p[1],Math.PI,t1,1.15)});
  afig(g,hx-1,4,-Math.PI/2,t2,1.2);aLine(g,[[hx-1,4],[hx+5,8]],'#c8a060',1);afig(g,hx-8*ft-2,0,0,'#111',1.15);
  if(H(1,600)<.6){const p=base[(H(2,601)*3)|0];afig(g,p[0]+3,p[1]+2,0,t2,1.15)}
  g.fillStyle='#fff';g.beginPath();g.arc(hx+30*ft,0,1.1,0,TAU);g.fill()},

 // 7 MOTOCROSS (o show dei monster truck): terra, pista ad anello con paraboliche, salti, gobbe, balle di fieno, gomme, cancello di partenza, moto, box e commissari
 (g,f,a,b,n,H,t1,t2)=>{g.fillStyle='#8a6a45';g.fillRect(-a,-b,2*a,2*b);
  for(let i=0;i<900;i++){g.fillStyle=H(i,700)<.5?'rgba(60,40,20,.18)':'rgba(200,170,120,.15)';g.fillRect((H(i,701)-.5)*2*a,(H(i,702)-.5)*2*b,1.5+H(i,703)*2,1.5)}
  if(H(1,704)<.35){   // monster truck: fila di auto schiacciate sotto una rampa, i camion giganti, segni delle ruote
   g.strokeStyle='rgba(40,25,10,.35)';g.lineWidth=5;for(let k=0;k<5;k++){g.beginPath();g.ellipse(0,0,a*(.3+k*.12),b*(.25+k*.12),H(k,705),0,TAU);g.stroke()}
   for(const sd of[-1,1]){g.fillStyle='#a07a4e';g.beginPath();g.moveTo(sd*a*.5,-18);g.lineTo(sd*a*.2,-14);g.lineTo(sd*a*.2,14);g.lineTo(sd*a*.5,18);g.closePath();g.fill();g.fillStyle='rgba(0,0,0,.25)';g.fillRect(sd*a*.2-(sd>0?0:3),-14,3,28)}
   for(let k=-3;k<=3;k++)veh(g,'carwreck',k*20,0,Math.PI/2,ARENA_SHIRT[(k+3)*3%ARENA_SHIRT.length],1.2);
   const mt=(x,y,an,c)=>{g.save();g.translate(x,y);g.rotate(an);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-15,-12,34,28);g.fillStyle='#111';for(const[wx,wy]of[[-10,-11],[10,-11],[-10,11],[10,11]]){g.beginPath();g.ellipse(wx,wy,7,4.5,0,0,TAU);g.fill()}
    g.fillStyle=c;g.fillRect(-14,-8,28,16);g.fillStyle=shade(c,.25);g.fillRect(-4,-6,10,12);g.fillStyle='rgba(20,30,40,.8)';g.fillRect(6,-5,3,10);g.restore()};
   mt(-a*.55,b*.3,.3,t1);mt(a*.4,-b*.35,Math.PI+.4,t2);mt(-a*.1,-b*.55,-.2,'#8e44ad');return}
  // anello della pista: punti con raggio variabile, levigati
  const N=14,pts=[];for(let i=0;i<N;i++){const t=i/N*TAU,r=.52+H(i,710)*.32;pts.push([Math.cos(t)*a*r,Math.sin(t)*b*r])}
  const loop=()=>{g.beginPath();const m=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];let s0=m(pts[N-1],pts[0]);g.moveTo(s0[0],s0[1]);for(let i=0;i<N;i++){const e=m(pts[i],pts[(i+1)%N]);g.quadraticCurveTo(pts[i][0],pts[i][1],e[0],e[1])}g.closePath()};
  g.lineJoin='round';loop();g.strokeStyle='#a5845a';g.lineWidth=40;g.stroke();loop();g.strokeStyle='#6e4f2e';g.lineWidth=30;g.stroke();
  g.strokeStyle='rgba(40,25,10,.35)';g.lineWidth=1;g.setLineDash([6,4]);for(const o of[-8,-3,4,9]){g.save();g.translate(o*.3,o);loop();g.stroke();g.restore()}g.setLineDash([]);
  // salti e gobbe
  for(let i=1;i<N;i+=3){const p=pts[i],q=pts[(i+1)%N],an=Math.atan2(q[1]-p[1],q[0]-p[0]);g.save();g.translate(p[0],p[1]);g.rotate(an);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(2,-15,12,30);g.fillStyle='#b08a5c';g.beginPath();g.moveTo(-12,-15);g.lineTo(6,-15);g.lineTo(6,15);g.lineTo(-12,15);g.closePath();g.fill();g.fillStyle='#c9a676';g.fillRect(2,-15,4,30);g.restore()}
  {const p=pts[5],q=pts[6],an=Math.atan2(q[1]-p[1],q[0]-p[0]);g.save();g.translate(p[0],p[1]);g.rotate(an);for(let k=0;k<6;k++){g.fillStyle=k%2?'#5c4126':'#9a7850';g.fillRect(-18+k*6,-14,4,28)}g.restore()}
  // balle di fieno e pile di gomme ai bordi
  const off=(p,d)=>{const l=Math.hypot(p[0],p[1])||1;return[p[0]*(l+d)/l,p[1]*(l+d)/l]};
  for(let i=0;i<N;i++){const p=pts[i],hi=off(p,-24);veh(g,'haybale',hi[0],hi[1],0,null,1.1);veh(g,'haybale',hi[0]+5,hi[1]+3,0,null,1.1);if(H(i,720)<.6){const o=off(p,25);g.fillStyle='#151515';for(let j=0;j<3;j++){g.beginPath();g.arc(o[0]+j*4,o[1],2.6,0,TAU);g.fill();g.fillStyle='#333';g.beginPath();g.arc(o[0]+j*4,o[1],1,0,TAU);g.fill();g.fillStyle='#151515'}}}
  // cancello di partenza con le moto in fila, poi le moto in gara
  {const p=pts[0],q=pts[1],an=Math.atan2(q[1]-p[1],q[0]-p[0]);g.save();g.translate(p[0],p[1]);g.rotate(an);aLine(g,[[0,-15],[0,15]],'#9aa1a8',2.4);g.restore()}
  const bike=(x,y,an,c)=>{g.save();g.translate(x,y);g.rotate(an);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-3,-1,8,3);g.fillStyle='#1a1a1a';g.fillRect(-4,-1,8,2);g.fillStyle=c;g.fillRect(-2,-1.6,4,3.2);g.fillStyle='#fff';g.beginPath();g.arc(-.5,0,1.4,0,TAU);g.fill();g.restore()};
  for(let k=0;k<7;k++){const i=(1+((H(k,730)*N)|0))%N,p=pts[i],q=pts[(i+1)%N],u=H(k,731),x=lerp(p[0],q[0],u),y=lerp(p[1],q[1],u)+(H(k,732)-.5)*16;bike(x,y,Math.atan2(q[1]-p[1],q[0]-p[0]),ARENA_SHIRT[(k*3+2)%ARENA_SHIRT.length])}
  // box dei piloti al centro: tende, furgoni, fusti; commissari con le bandiere
  veh(g,'tent',-a*.12,0,0,t1,1.6);veh(g,'tent',a*.08,0,0,t2,1.6);veh(g,'van',-a*.1,b*.18,0,'#ecf0f1',1.1);veh(g,'van',a*.12,-b*.18,Math.PI,'#2c3e50',1.1);veh(g,'barrels',0,b*.08,0,'#c0392b',.8);
  for(let i=2;i<N;i+=4){const p=off(pts[i],34);afig(g,p[0],p[1],Math.atan2(-p[1],-p[0]),'#f1c40f',1);g.fillStyle='#f1c40f';g.fillRect(p[0]+2,p[1]-4,4,3)}}];
function pCars(g,x0,y0){const a=DC.FI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const f of a){
  if(f.gdv)continue;   // auto in sosta guidabile: è un veicolo vero (vehInit in AGveh.js), non si dipinge
  if(f.k==='car'||f.k==='truck'){const ks=US*VK;if(ks!==1){g.save();g.translate(f.x,f.y);g.scale(ks,ks);g.translate(-f.x,-f.y)}roadVeh(g,f);if(ks!==1)g.restore()}   // prova di scala: auto in sosta come i veicoli veri
  else if(f.k==='boat'&&!M.th)vessel(g,f.x,f.y,f.a,f.col||'#ffffff',f.len||24,f.wid||10,f.sty||0);
 }}

// pianeti: impianti galleggianti e pontili (alienRig in AGart.js) si dipingono dopo la tinta del pianeta, così i loro colori restano leggibili sul lago
function pRigs(g,x0,y0){const a=DC.FI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const f of a)if(f.k==='boat')vessel(g,f.x,f.y,f.a,f.col,f.len||24,f.wid||10,f.sty||0);else if(f.k==='scn'&&f.t==='jetty'){g.save();g.translate(f.x,f.y);g.rotate(f.a||0);SCN.jetty(g,f);g.restore()}}

const gc=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
// oggetti a terra disegnati dopo l'acqua (z = 7): PROPS (AGart.js) ha la precedenza, qui ci sono quelli senza un disegno là
const PF_PROPS={
 pool:PF.pool,court:PF.court,      // piscina e campo della villa: restano visibili anche se la villa tocca un lago o un fiume
 basins:PF.basins,                  // vasche della centrale nucleare: sopra laghi, mare e fiumi
 pit:PF.pit,                        // fossa della cava: nell'ultimo passaggio del terreno, così niente la copre (piazzali, corsie, rive)
 drydock:PF.drydock,               // bacino della nave spaziale: sopra piazzale e corsie del sito (resta disegno a terra: niente visuale termica)
 solarArray(g,f){const w=f.w||80,h=f.h||50;g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-w/2,-h/2,w,h);
  for(let row=-h/2+6;row<=h/2-10;row+=14){g.fillStyle='#1a365d';g.fillRect(-w/2+4,row,w-8,10);g.strokeStyle='#63b3ed';g.lineWidth=1;g.strokeRect(-w/2+4,row,w-8,10)}
  g.fillStyle='#718096';g.fillRect(w/2-6,-6,6,12)},
 ventBunker(g,f){g.fillStyle='#2d3748';gc(g,0,0,22);g.strokeStyle='#e2e8f0';g.lineWidth=2;g.stroke();g.strokeStyle='#ecc94b';g.lineWidth=3;g.setLineDash([5,5]);gc(g,0,0,18);g.stroke();g.setLineDash([]);
  g.fillStyle='#0f172a';gc(g,0,0,13);g.strokeStyle='#718096';g.lineWidth=2.5;g.beginPath();g.moveTo(-11,0);g.lineTo(11,0);g.moveTo(0,-11);g.lineTo(0,11);g.stroke()}};
function pProps(g,x0,y0){
 const a=DC.FI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const f of a){
  const dr=PROPS[f.k]||PF_PROPS[f.k];if(!dr)continue;
  g.save();
  g.translate(f.x,f.y);
  g.rotate(f.a||0);
  try{dr(g,f)}catch(e){pProps.w||console.warn('Oggetto non disegnabile',f.k,e);pProps.w=1}
  g.restore();
 }
}
// disegno completo di un blocco
function pPads(g,x0,y0){
 const a=DC.FI.get(Math.floor(x0/CH)*64+Math.floor(y0/CH));if(!a)return;
 for(const f of a){
  if(f.k!=='pad')continue;
  // evita di disegnare se c’è un albero o una roccia troppo vicina
  let blocked=false;
  for(const o of (DC.OI.get(Math.floor(f.x/CH)*64+Math.floor(f.y/CH))||[])){
   if((o.t==='t'||o.ty==='rock')&&Math.hypot(o.x-f.x,o.y-f.y)<f.r+o.r+8){blocked=true;break}
  }
  if(blocked)continue;
  g.save();g.translate(f.x,f.y);
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.arc(3,4,f.r+4,0,TAU);g.fill();
  g.fillStyle='#52585f';g.beginPath();g.arc(0,0,f.r,0,TAU);g.fill();
  g.strokeStyle='#e6b422';g.lineWidth=5;g.beginPath();g.arc(0,0,f.r-6,0,TAU);g.stroke();
  // H
  g.strokeStyle='#e6b422';g.lineWidth=4;
  g.beginPath();g.moveTo(-f.r*.35,-f.r*.4);g.lineTo(-f.r*.35,f.r*.4);
  g.moveTo(f.r*.35,-f.r*.4);g.lineTo(f.r*.35,f.r*.4);
  g.moveTo(-f.r*.35,0);g.lineTo(f.r*.35,0);g.stroke();
  g.restore();
 }
} 
// castello (villa alternativa, schema castello in AGcity.js): glacis di pietra, fossato d'acqua, cortile lastricato, ponte levatoio di legno, condotte di energia azzurre lungo le mura
// coordinate locali del castello (già traslate e ruotate da pFlat) · gs = lato del portone (+x, -x, +y, -y) · pw = postierla sul lato opposto
function rrPath(g,a,b,r){g.beginPath();g.moveTo(-a+r,-b);g.lineTo(a-r,-b);g.quadraticCurveTo(a,-b,a,-b+r);g.lineTo(a,b-r);g.quadraticCurveTo(a,b,a-r,b);g.lineTo(-a+r,b);g.quadraticCurveTo(-a,b,-a,b-r);g.lineTo(-a,-b+r);g.quadraticCurveTo(-a,-b,-a+r,-b);g.closePath()}
const pPath=(g,P,k)=>{const cx=P.cx,cy=P.cy;g.beginPath();P.forEach((p,i)=>{const x=cx+(p[0]-cx)*k,y=cy+(p[1]-cy)*k;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()};
// decorazioni del piazzale del castello (tipi in AGcity.js): 0 braciere · 1 fioriera · 2 panca · 3 stendardo · 4 pozzo · 5 lanterna a energia · 6 rastrelliera · 7 colonna spezzata · 8 cannone antico
function castDeco(g,x,y,ty,ro,H){g.save();g.translate(x,y);g.rotate(ro);const sh=(f)=>{g.save();g.translate(2,3);g.fillStyle='rgba(0,0,0,.3)';f();g.fill();g.restore()},C=(r)=>{g.beginPath();g.arc(0,0,r,0,TAU)};
 if(ty==0){sh(()=>C(10));g.fillStyle='#3d3a35';C(10);g.fill();g.fillStyle='#24211d';C(7.5);g.fill();   // braciere: bacile di ferro con le braci
  g.fillStyle='#ff7a1a';C(5.5);g.fill();g.fillStyle='#ffd23f';for(let i=0;i<5;i++){g.beginPath();g.arc((H(i,1)-.5)*7,(H(i,2)-.5)*7,1.4,0,TAU);g.fill()}g.fillStyle='rgba(255,140,40,.18)';C(18);g.fill()}
 else if(ty==1){sh(()=>g.rect(-9,-9,18,18));g.fillStyle='#6d675d';g.fillRect(-9,-9,18,18);g.fillStyle='#4a3a28';g.fillRect(-6.5,-6.5,13,13);   // fioriera di pietra con cespuglio fiorito
  g.fillStyle='#3f6a2c';for(let i=0;i<5;i++){g.beginPath();g.arc((H(i,3)-.5)*8,(H(i,4)-.5)*8,3.5,0,TAU);g.fill()}g.fillStyle=['#e86a8a','#f2e35a','#f2f2f2','#b07ae8'][(H(0,5)*4)|0];for(let i=0;i<6;i++)g.fillRect((H(i,6)-.5)*10-1,(H(i,7)-.5)*10-1,2,2)}
 else if(ty==2){sh(()=>g.rect(-15,-5,30,10));g.fillStyle='#7a7368';g.fillRect(-15,-5,30,10);g.fillStyle='#8f887c';g.fillRect(-14,-4,28,5);g.fillStyle='#4a4640';g.fillRect(-13,4,4,2);g.fillRect(9,4,4,2)}   // panca di pietra
 else if(ty==3){sh(()=>C(4));g.fillStyle='#2b2b2b';C(3.5);g.fill();const col=['#b0302a','#2a5db0','#3f8a3a','#d9a520'][(H(0,8)*4)|0];   // stendardo: palo e drappo mosso dal vento
  g.fillStyle=col;g.beginPath();g.moveTo(2,-2);g.quadraticCurveTo(10,-5,18,-1);g.lineTo(16,4);g.quadraticCurveTo(9,1,2,4);g.closePath();g.fill();g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.8;g.stroke();g.fillStyle='#ffd23f';g.beginPath();g.arc(9,0,1.6,0,TAU);g.fill()}
 else if(ty==4){sh(()=>C(14));g.fillStyle='#6d675d';C(14);g.fill();g.strokeStyle='#4a4640';g.lineWidth=1;for(let i=0;i<10;i++){const a=i/10*TAU;g.beginPath();g.moveTo(Math.cos(a)*10,Math.sin(a)*10);g.lineTo(Math.cos(a)*14,Math.sin(a)*14);g.stroke()}   // pozzo con tettoia
  g.fillStyle='#14303c';C(9);g.fill();g.fillStyle='#2f7391';C(6);g.fill();g.fillStyle='#5b3d22';g.fillRect(-15,-2,30,4);g.fillStyle='#3a2716';g.fillRect(-2,-4,4,8)}
 else if(ty==5){sh(()=>C(6));g.fillStyle='#3a3d44';C(6);g.fill();g.fillStyle='rgba(120,235,255,.22)';C(15);g.fill();g.fillStyle='#7fe3ff';C(3.2);g.fill();g.fillStyle='#e8fcff';C(1.4);g.fill()}   // lanterna a energia
 else if(ty==6){sh(()=>g.rect(-13,-4,26,8));g.fillStyle='#5b3d22';g.fillRect(-13,-4,26,3);g.fillRect(-13,2,26,2);   // rastrelliera con lance e spade
  g.strokeStyle='#b8b2a6';g.lineWidth=1.3;g.beginPath();for(let i=-10;i<=10;i+=5){g.moveTo(i,-7);g.lineTo(i,6)}g.stroke();g.fillStyle='#8f887c';for(let i=-10;i<=10;i+=5)g.fillRect(i-1.5,-8,3,2)}
 else if(ty==7){sh(()=>C(8));g.fillStyle='#8f887c';C(8);g.fill();g.strokeStyle='#6d675d';g.lineWidth=1;for(let r=3;r<8;r+=2.5){C(r);g.stroke()}g.fillStyle='#7a7368';g.fillRect(6,-3,9,6)}   // colonna spezzata con il rocchio caduto
 else{sh(()=>g.rect(-12,-6,24,12));g.fillStyle='#5b3d22';g.fillRect(-10,-6,14,12);g.fillStyle='#2b2b2b';g.beginPath();g.arc(-5,-7,3,0,TAU);g.arc(-5,7,3,0,TAU);g.fill();   // cannone antico su affusto, con palle
  g.fillStyle='#3a3a3a';g.fillRect(-8,-2.5,22,5);g.fillStyle='#1a1a1a';g.fillRect(13,-2,2,4);g.fillStyle='#2b2b2b';for(const[px,py]of[[-15,8],[-12,10],[-15,11]]){g.beginPath();g.arc(px,py,2,0,TAU);g.fill()}}
 g.restore()}
PF.castle=(g,f)=>{const{A,B,mw,wa,wb,gs,gw,pw}=f,H=(i,k)=>hs(i,k,(f.s|0)+31),D=[[1,0],[-1,0],[0,1],[0,-1]][gs];
 rrPath(g,A+mw/2+3,B+mw/2+3,30);g.fillStyle='#4f4a43';g.fill();     // bordo di pietra del fossato (arriva quasi alla strada)
 g.strokeStyle='rgba(60,90,40,.35)';g.lineWidth=3;g.stroke();         // muschio sul bordo esterno
 rrPath(g,A,B,28);g.lineJoin='round';g.strokeStyle='#22556b';g.lineWidth=mw+4;g.stroke();g.strokeStyle='#2f7391';g.lineWidth=mw;g.stroke();   // fossato
 // fossato: ninfee (alcune fiorite), canneti lungo le rive, mai davanti ai ponti
 {const side=(i)=>{const s=i&3,u=H(i,40)*2-1;return s==0?[A,u*(B-30)]:s==1?[-A,u*(B-30)]:s==2?[u*(A-30),B]:[u*(A-30),-B]},nb=Math.round((A+B)/22);
  const nearBr=(x,y)=>{for(const[dx,dy,wd]of[[D[0],D[1],gw],[-D[0],-D[1],pw]]){if(!wd)continue;const bx=dx*A,by=dy*B;if(dx?Math.abs(y)<wd/2+14&&Math.abs(x-bx)<mw:Math.abs(x)<wd/2+14&&Math.abs(y-by)<mw)return true}return false};
  for(let i=0;i<nb*2;i++){const[x0,y0]=side(i),o=(H(i,41)-.5)*mw*.55,x=x0+(Math.abs(x0)==A?o:0),y=y0+(Math.abs(y0)==B?o:0);if(nearBr(x,y))continue;
   if(H(i,42)<.6){const r=3.5+H(i,43)*3.5,a0=H(i,44)*TAU;g.fillStyle=H(i,45)<.5?'#3f7a35':'#4f8c3c';g.beginPath();g.moveTo(x,y);g.arc(x,y,r,a0+.5,a0+TAU-.1);g.closePath();g.fill();g.strokeStyle='rgba(20,50,20,.5)';g.lineWidth=.8;g.stroke();
    if(H(i,46)<.25){g.fillStyle=H(i,47)<.5?'#f2b8d0':'#fbf3f6';g.beginPath();g.arc(x+r*.2,y-r*.2,1.8,0,TAU);g.fill()}}   // ninfea (con fiore)
   else{const ix=Math.abs(x0)==A?Math.sign(x0)*(A+(H(i,48)<.5?-1:1)*mw*.42):x,iy=Math.abs(y0)==B?Math.sign(y0)*(B+(H(i,48)<.5?-1:1)*mw*.42):y;g.strokeStyle='#5f7a3a';g.lineWidth=1.2;g.beginPath();for(let k=0;k<5;k++){const ax=ix+(H(i*7+k,49)-.5)*6,ay=iy+(H(i*7+k,50)-.5)*6;g.moveTo(ax,ay);g.lineTo(ax+(H(i*7+k,51)-.5)*5,ay-4-H(i*7+k,52)*3)}g.stroke()}}}   // canne
 rrPath(g,A-mw/2,B-mw/2,22);g.fillStyle='#45413a';g.fill();            // banchina interna
 // cortile: parco e piazzali. Castelli nuovi (f.pz): tutto il cortile è parco e i piazzali (rettangoli uniti: forma a L/U/T più quelli accostati a edifici, mura e torri) sono lastricati sopra
 // castelli vecchi (senza pz): cortile tutto lastricato e parco rettangolare (pk) sopra, come prima
 const pave=()=>{g.fillStyle='#57524a';g.fillRect(-wa,-wb,2*wa,2*wb);                  // cortile lastricato (pietra scura)
  for(let i=0;i<70;i++){g.fillStyle=H(i,8)<.5?'rgba(0,0,0,.12)':'rgba(255,245,225,.05)';g.fillRect((H(i,9)-.5)*2*wa-13,(H(i,10)-.5)*2*wb-13,26,26)}   // lastre di tono diverso
  g.strokeStyle='rgba(15,13,10,.45)';g.lineWidth=1.2;g.beginPath();for(let x=-wa,i=0;x<wa;x+=26,i++)for(let y=-wb+(i&1)*13;y<wb;y+=26){g.rect(x,y,26,26)}g.stroke();
  for(let i=0;i<40;i++){g.fillStyle='rgba(70,90,50,'+(.15+H(i,1)*.2)+')';g.beginPath();g.ellipse((H(i,2)-.5)*2*wa,(H(i,3)-.5)*2*wb,3+H(i,4)*6,2+H(i,5)*4,H(i,6)*3,0,TAU);g.fill()}};   // muschio fra le lastre
 const park=(u0,v0,u1,v1)=>{g.save();g.beginPath();g.rect(u0,v0,u1-u0,v1-v0);g.clip();
  g.fillStyle='#4d6a33';g.fillRect(u0,v0,u1-u0,v1-v0);const sc=Math.max(1,(u1-u0)*(v1-v0)/90000);
  for(let i=0;i<150*sc;i++){const x=u0+H(i,20)*(u1-u0),y=v0+H(i,21)*(v1-v0),r=8+H(i,22)*30,k=H(i,23);g.fillStyle=k<.45?'rgba(40,70,25,.35)':k<.8?'rgba(110,140,60,.28)':'rgba(120,95,60,.3)';g.beginPath();g.ellipse(x,y,r,r*(.5+H(i,24)*.5),H(i,25)*3,0,TAU);g.fill()}   // chiazze di erba e terra
  for(let i=0;i<120*sc;i++){g.fillStyle=['#e8e1a0','#d97aa8','#f2f2f2','#c9a2e8'][i&3];g.fillRect(u0+H(i,26)*(u1-u0),v0+H(i,27)*(v1-v0),2,2)}   // fiori
  g.restore()};
 const ponds=()=>{for(let j=0;j<(f.po||[]).length;j++){const[x,y,R]=f.po[j],sh=cPond(f,j,x,y,R);
  g.fillStyle='#5d4a32';pPath(g,sh,1.18);g.fill();g.fillStyle='#24566e';pPath(g,sh,1);g.fill();g.fillStyle='#2f7391';pPath(g,sh,.82);g.fill();g.strokeStyle='rgba(180,230,245,.35)';g.lineWidth=1.5;g.beginPath();g.arc(x-R*.3,y-R*.25,R*.35,3.6,5.2);g.stroke()}};
 // condotte di energia: anello lungo il lato interno delle mura e quattro raggi verso il mastio
 const ci=(lw,col)=>{g.strokeStyle=col;g.lineWidth=lw;rrPath(g,wa-24,wb-24,10);g.stroke();g.beginPath();for(const[sx,sy]of[[1,1],[-1,1],[1,-1],[-1,-1]]){g.moveTo(sx*(wa-24),sy*(wb-24));g.lineTo(sx*wa*.32,sy*wb*.32)}g.stroke()};
 if(f.pz){const pz=f.pz,zp=()=>{g.beginPath();for(const q of pz)g.rect(q[0],q[1],q[2]-q[0],q[3]-q[1])};   // tutti i rettangoli nello stesso verso: l'unione (nonzero)
  park(-wa,-wb,wa,wb);
  for(const q of pz){g.fillStyle='rgba(35,30,24,.6)';g.fillRect(q[0]-3,q[1]-3,q[2]-q[0]+6,q[3]-q[1]+6)}   // cordolo scuro attorno ai piazzali
  g.save();zp();g.clip();pave();g.restore();
  ci(9,'rgba(80,210,255,.18)');ci(3,'rgba(120,235,255,.85)');ci(1,'rgba(235,255,255,.9)');
  ponds();
  if(f.lv){const lo=-f.lv.d;lvlWall(g,f.lv.w.map(w=>[w[0],w[1],w[2],w[3],w[4]*lo,w[5]*lo]),1);   // dislivello piazzale/parco: muro di pietra, ombra sul lato basso
   for(const t of f.lv.st)lvlStair(g,t[0],t[1],t[2],t[3],t[4]*lo,t[5]*lo,t[6])}                  // scalinate verso il lato basso
  for(const[x,y,ty,ro]of f.dc||[])castDeco(g,x,y,ty,ro,(i,k)=>hs(i+((x*7+y*13)|0),k,(f.s|0)+77))}
 else{pave();ci(9,'rgba(80,210,255,.18)');ci(3,'rgba(120,235,255,.85)');ci(1,'rgba(235,255,255,.9)');
  // parco naturale (pk = rettangolo u0,v0,u1,v1): prato irregolare, terra, fiori, laghetti (po) con riva fangosa
  if(f.pk){const[u0,v0,u1,v1]=f.pk;park(u0,v0,u1,v1);
   g.strokeStyle='rgba(30,40,20,.5)';g.lineWidth=3;g.beginPath();g.rect(u0,v0,u1-u0,v1-v0);g.stroke();   // bordura
   ponds()}}
 // ponte levatoio (e passerella della postierla) sopra il fossato
 const bridge=(dir,wd,tone)=>{const ex=Math.abs(dir[0])?wa:wb,len=(Math.abs(dir[0])?A:B)+mw/2+3-ex+8;g.save();g.rotate(Math.atan2(dir[1],dir[0]));
  g.fillStyle='rgba(0,0,0,.3)';g.fillRect(ex-6,-wd/2+3,len,wd);g.fillStyle=tone;g.fillRect(ex-8,-wd/2,len,wd);g.strokeStyle='rgba(30,18,8,.55)';g.lineWidth=1.2;g.beginPath();for(let x=ex-4;x<ex-8+len;x+=8){g.moveTo(x,-wd/2);g.lineTo(x,wd/2)}g.stroke();
  g.strokeStyle='#3a3a3a';g.lineWidth=2.5;g.beginPath();g.moveTo(ex-8,-wd/2);g.lineTo(ex-8+len,-wd/2);g.moveTo(ex-8,wd/2);g.lineTo(ex-8+len,wd/2);g.stroke();   // catene
  g.restore()};
 for(const[x,y,du,dv]of f.pg||[]){g.fillStyle='#3a3836';g.fillRect(x-du/2,y-dv/2,du,dv);g.strokeStyle='rgba(235,235,220,.7)';g.lineWidth=1.2;g.beginPath();   // parcheggio interno: asfalto e strisce
  if(du<dv)for(let v=y-dv/2+5;v<=y+dv/2-4;v+=27){g.moveTo(x-du/2+3,v);g.lineTo(x+du/2-3,v)}else for(let u=x-du/2+5;u<=x+du/2-4;u+=27){g.moveTo(u,y-dv/2+3);g.lineTo(u,y+dv/2-3)}g.stroke();g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=2;g.strokeRect(x-du/2,y-dv/2,du,dv)}
 if(f.fo){const[x,y]=f.fo;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.arc(x+2,y+3,21,0,TAU);g.fill();g.fillStyle='#6d675d';g.beginPath();g.arc(x,y,21,0,TAU);g.fill();   // fontana: vasca di pietra, acqua, getto
  g.fillStyle='#2f7391';g.beginPath();g.arc(x,y,16,0,TAU);g.fill();g.strokeStyle='rgba(190,235,250,.6)';g.lineWidth=1;for(const r of[6,10,13]){g.beginPath();g.arc(x,y,r,0,TAU);g.stroke()}g.fillStyle='#8a8275';g.beginPath();g.arc(x,y,4,0,TAU);g.fill();g.fillStyle='#d8f4ff';g.beginPath();g.arc(x,y,2,0,TAU);g.fill()}
 for(const[x,y,v]of f.st||[]){g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-6,y-4,14,14);g.fillStyle='#6f695f';g.fillRect(x-8,y-8,16,16);g.fillStyle='#8f887c';g.fillRect(x-6,y-6,12,12);   // statue: piedistallo e figura (cavaliere, colonna, cristallo luminoso)
  if(v==0){g.fillStyle='#b8b2a6';g.beginPath();g.arc(x,y-1,3.2,0,TAU);g.fill();g.fillRect(x-1,y-6,2,10)}else if(v==1){g.fillStyle='#c9c2b4';g.beginPath();g.arc(x,y,4.5,0,TAU);g.fill();g.strokeStyle='#7d776c';g.lineWidth=1;g.stroke()}else{g.fillStyle='#7fe3ff';g.beginPath();g.moveTo(x,y-6);g.lineTo(x+4,y);g.lineTo(x,y+6);g.lineTo(x-4,y);g.closePath();g.fill();g.fillStyle='rgba(127,227,255,.25)';g.beginPath();g.arc(x,y,9,0,TAU);g.fill()}}
 bridge(D,gw-6,'#6e4b2a');if(pw)bridge([-D[0],-D[1]],pw-8,'#5d4126')};
async function paintTile(g,x0,y0,S){
 if(M.hi){await thPaint(g,x0,y0,S);return}   // interni (thPaint in AGmapX.js)
 g.setTransform(S,0,0,S,-x0*S,-y0*S);g.lineJoin='round';g.lineCap='round';DC.S=S;DC.x0=x0;DC.y0=y0;   // DC.S, x0, y0: per riportare al mondo i punti disegnati (luci dei lampioni, cvPt)
 DC.pat=DC.NZ.map(n=>g.createPattern(n,'repeat'));
 DC.patGreen=DC.GREEN.map(([cv])=>g.createPattern(cv,'repeat'));
 pGround(g,x0,y0);pLevels(g,x0,y0);pHills(g,x0,y0);await tick();if(!M.th){await terRelief(g,x0,y0);await tick()}pScatter(g,x0,y0);if(typeof pNature==='function')pNature(g,x0,y0);if(M.th){await thGround(g,x0,y0);await tick();await terRelief(g,x0,y0)}await tick();terStamps(g,x0,y0);const gp=M.th?thGradePre(g,x0,y0):false;   // Tritone: tinta forte qui, sul terreno, prima di piazzali, veicoli e decorazioni (thGradePre in AGmapX.js) · temi esterni (thGround in AGmapX.js): crateri, canyon, ghiaccio, fondale, spazio e ponti della stazione
 await tick();
 pForecourt(g,x0,y0,0);
 pFlat(g,x0,y0,0,1);pCityLevels(g,x0,y0);pFlat(g,x0,y0,2,4);   // dislivelli in città: muri di contenimento sopra i piazzali, sotto parcheggi, strade e oggetti
 await tick();                                              // ← pausa (vedi tick)
 await pWater(g,x0,y0,S);await tick();if(typeof pNatureWater==='function')pNatureWater(g,x0,y0);pIsles(g,x0,y0);pForecourt(g,x0,y0,1);pPiers(g,x0,y0);pBridges(g,x0,y0);pFalls(g,x0,y0);
 pFlat(g,x0,y0,8,8);   // arena (strato 8): sopra l'acqua, sotto le strade
 await tick();                                              // ← pausa
 pRoads(g,x0,y0);pWetGround(g,x0,y0);pCars(g,x0,y0);pRamps(g,x0,y0);pSlabTop(g,x0,y0);
 await tick();                                              // ← pausa
 pRubble(g,x0,y0);pLights(g,x0,y0);
 await tick();
 pPads(g,x0,y0);
 pForecourtDetails(g,x0,y0,0);
 pForecourtDetails(g,x0,y0,1);
 await tick();
 pProps(g,x0,y0);
 await tick();
 if(M.th){thGrade(g,x0,y0,gp);pRigs(g,x0,y0);await tick()}   // temi esterni: tinta del blocco (regolite grigia, polvere rossa, ghiaccio blu, acqua...) e piattaforme minerarie
 if(duskOn()){const orb=M.th&&thExt()=='orb',t=orb?duskVoidSnap(g):null;duskTile(g,x0,y0);   // crepuscolo e luci (alla fine ridipinge le strisce pedonali)
  if(t)duskVoidPut(g,x0,y0,t,h=>{for(const s of M.orb.plat||[])if(!s.ship&&s.bb[0]<x0+CH+160&&s.bb[2]>x0-160&&s.bb[1]<y0+CH+160&&s.bb[3]>y0-160)xOrbShape(h,s,36);for(const q of M.orb.ships||[])if(xInT(q.x,q.y,q.L*.75,x0,y0))xOrbShipBody(h,q)})}   // stazione orbitale: il pianeta resta luminoso, le piattaforme e le navi in costruzione vanno al crepuscolo
 if(M.th){pLanes(g,M.roads.filter(r=>hit(r.bb,x0,y0,x0+CH,y0+CH)));if(!duskOn())pZebra(g,x0,y0);else xOrbLightsGlow(g,x0,y0)}   // temi esterni: strisce ciano delle corsie sopra il buio
}
// regione "quota ≥ t" nel riquadro: ogni cella della griglia di quote diventa un poligono ritagliato (unione in un solo percorso, senza giunture)
function levelPath(t,x0,y0,x1,y1){const p=new Path2D(),W1=GW+1,E=M.E,i0=clamp(Math.floor(x0/TC),0,GW-1),i1=clamp(Math.floor(x1/TC),0,GW-1),j0=clamp(Math.floor(y0/TC),0,GH-1),j1=clamp(Math.floor(y1/TC),0,GH-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const a=E[j*W1+i],b=E[j*W1+i+1],c=E[(j+1)*W1+i+1],d=E[(j+1)*W1+i];
  if(a<t&&b<t&&c<t&&d<t)continue;const x=i*TC,y=j*TC;
  if(a>=t&&b>=t&&c>=t&&d>=t){p.rect(x,y,TC,TC);continue}
  const V=[[x,y,a],[x+TC,y,b],[x+TC,y+TC,c],[x,y+TC,d]],o=[];
  for(let k=0;k<4;k++){const s=V[k],e=V[(k+1)%4],is=s[2]>=t,ie=e[2]>=t;if(is)o.push(s[0],s[1]);if(is!==ie){const u=(t-s[2])/(e[2]-s[2]);o.push(s[0]+(e[0]-s[0])*u,s[1]+(e[1]-s[1])*u)}}
  if(o.length>=6){p.moveTo(o[0],o[1]);for(let k=2;k<o.length;k+=2)p.lineTo(o[k],o[k+1]);p.closePath()}}
 return p}
// tratti della linea di quota t (marching squares sulla griglia delle quote): [x1,y1,x2,y2]
function levelSegs(t,x0,y0,x1,y1){const out=[],W1=GW+1,E=M.E,i0=clamp(Math.floor(x0/TC),0,GW-1),i1=clamp(Math.floor(x1/TC),0,GW-1),j0=clamp(Math.floor(y0/TC),0,GH-1),j1=clamp(Math.floor(y1/TC),0,GH-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=i*TC,y=j*TC,V=[[x,y,E[j*W1+i]],[x+TC,y,E[j*W1+i+1]],[x+TC,y+TC,E[(j+1)*W1+i+1]],[x,y+TC,E[(j+1)*W1+i]]],c=[];
  for(let k=0;k<4;k++){const s=V[k],e=V[(k+1)%4];if((s[2]>=t)!==(e[2]>=t)){const u=(t-s[2])/(e[2]-s[2]);c.push(s[0]+(e[0]-s[0])*u,s[1]+(e[1]-s[1])*u)}}
  for(let k=0;k+3<c.length;k+=4)out.push([c[k],c[k+1],c[k+2],c[k+3]])}
 return out}
const roadPath=rd=>rd.path||(rd.path=(()=>{const p=new Path2D();rd.pts.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));return p})());
const riverPath=rv=>rv.path||(rv.path=(()=>{const p=new Path2D();rv.pts.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));return p})());

const CH=512,BK={tok:0,S:1,tiles:new Map(),bm:new Map(),pend:new Set(),fr:0,dn:0,wl:null,cv:null,type:'image/webp',nx:Math.ceil(WW/CH),ny:Math.ceil(WH/CH)};
const BAKE_S=[1,1.25,1.5],BAKE_S_PC=2;   // pixel d'immagine per pixel di mondo, per qualità · BAKE_S_PC: su PC (non touch), qualità alta, all'aperto (negli interni lo sfondo è già nitido)
const bakeS=()=>typeof MOBILE!=='undefined'&&!MOBILE&&G.q>=2&&!M.hi?BAKE_S_PC:BAKE_S[clamp(G.q,0,2)];
const bmax=()=>{const b=G.q>=2?44:34;if(typeof MOBILE==='undefined'||!MOBILE||!zoom)return b;return Math.max(b,(Math.ceil(W/zoom/CH)+3)*(Math.ceil(H/zoom/CH)+3))};   // touch: con lo zoom 0,25x servono più blocchi di sfondo in memoria
const mkCanvas=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c};
let _webp=null;const webpOK=()=>_webp===null?(_webp=(()=>{try{return mkCanvas(2).toDataURL('image/webp').indexOf('data:image/webp')==0}catch(e){return false}})()):_webp;
// ===== pausa del caricamento: await tick() fra un passaggio e l'altro =====
// Lavora a fette di tkS ms: finché la fetta non è finita la pausa non fa nulla (null: si va avanti subito), poi aspetta che la schermata di caricamento
// abbia disegnato un nuovo fotogramma (BK.dn, contato da loop in AGgame.js), così l'animazione resta fluida senza perdere tempo inutilmente.
// La fetta si adatta al PC: se fra due fotogrammi passano più di TICK_LATE ms (la grafica è in arretrato) si accorcia, fino a una pausa a ogni passaggio; altrimenti si allunga fino a TICK_MS.
// Prima ogni pausa aspettava sempre due aggiornamenti dello schermo, anche dopo un passaggio di 1 ms.
const TICK_MS=24,TICK_LATE=38,TKC=new MessageChannel(),TKQ=[];let tkT=0,tkS=4;
TKC.port1.onmessage=()=>{const f=TKQ.shift();if(f)f()};
function tick(){const t0=performance.now(),d=t0-tkT,tp=tkT;if(d<tkS)return null;   // d: durata del lavoro fatto dall'ultima pausa
 return new Promise(r=>{const d0=BK.dn;let k=0;
  const f=()=>{if(BK.dn!==d0||++k>3){TKQ.push(()=>{tkT=performance.now();if(tkT-(d>TICK_MS?t0:tp)>TICK_LATE)tkS=Math.max(0,tkS*.5-1);else tkS=Math.min(TICK_MS,tkS+.5);r()});TKC.port2.postMessage(0)}else requestAnimationFrame(f)};   // il lavoro riparte DOPO che il fotogramma è arrivato sullo schermo (messaggio) · k: mai più di 3 aggiornamenti di attesa
  requestAnimationFrame(f)})}
const toBlobP=(cv,type,q)=>new Promise(res=>{try{if(cv.toBlob)cv.toBlob(b=>res(b),type,q);else res(null)}catch(e){res(null)}});
function chunkReset(){BK.tok++;for(const v of BK.bm.values())try{v.img&&v.img.close&&v.img.close()}catch(e){}BK.bm=new Map();BK.tiles=new Map();BK.pend=new Set();G.baking=0}
// usato dal disegno: restituisce l'immagine del blocco (o null se non è ancora decompresso: si disegna un colore di riserva)
function chunkGet(cx,cy){const k=cx*64+cy,b=BK.bm.get(k);if(b){b.t=BK.fr;return b.img}dec(k);return null}
function evict(){const mx=bmax();while(BK.bm.size>mx){let o=null,ot=1e18;for(const[k,v]of BK.bm)if(v.t<ot){ot=v.t;o=k}if(o==null||ot>=BK.fr-1)break;const v=BK.bm.get(o);try{v.img.close&&v.img.close()}catch(e){}BK.bm.delete(o)}}
function decodeBlob(b){if(typeof createImageBitmap=='function')return createImageBitmap(b);
 return new Promise((res,rej)=>{const im=new Image(),u=URL.createObjectURL(b);im.onload=()=>{URL.revokeObjectURL(u);res(im)};im.onerror=rej;im.src=u})}
function dec(k){if(BK.pend.has(k)||BK.pend.size>=4)return;const b=BK.tiles.get(k);if(!b)return;
 if(b.getContext){BK.bm.set(k,{img:decPatch(k,b),t:BK.fr});evict();return}            // riserva senza compressione
 BK.pend.add(k);const tok=BK.tok;
 decodeBlob(b).then(im=>{BK.pend.delete(k);if(tok!==BK.tok){im.close&&im.close();return}BK.bm.set(k,{img:decPatch(k,im),t:BK.fr});evict()}).catch(()=>BK.pend.delete(k))}
// chiamata a ogni fotogramma con il rettangolo visibile: prepara in anticipo i blocchi intorno alla camera
function bakePrefetch(x0,y0,x1,y1){BK.fr++;const m=CH*(BK.S>1.5?.85:.6);   // blocchi più pesanti da decomprimere: si preparano un po' prima
 for(let cx=Math.max(0,Math.floor((x0-m)/CH));cx<=Math.min(BK.nx-1,Math.floor((x1+m)/CH));cx++)for(let cy=Math.max(0,Math.floor((y0-m)/CH));cy<=Math.min(BK.ny-1,Math.floor((y1+m)/CH));cy++){const k=cx*64+cy,b=BK.bm.get(k);if(b)b.t=BK.fr;else dec(k)}}
// ===== creazione =====
// ===== suono della schermata di caricamento (la dropship che sorvola la mappa): LOAD_SND in loop =====
// ogni ripetizione parte LOAD_XF s prima che finisca la precedente e i volumi si incrociano (come i passi del mech e i motori dell'AI, walkVoice in AGworld.js):
// niente stacchi fra una ripetizione e l'altra. Web Audio: ripetizioni programmate con precisione sull'orologio audio · ripiego <audio> (pagina aperta da file://): due copie alternate.
// Parte con bakeStart e si spegne in dissolvenza quando il caricamento finisce (o ne parte un altro: tok).
const LOAD_SND='sfx/jet.mp3',LOAD_XF=1.15,LOAD_VOL=.4;   // file · sovrapposizione fra due ripetizioni (s) · volume (per il cursore degli effetti)
function loadSnd(tok){const c=audioCtx(),L={vs:[],next:0,g:null,au:null};let iv=0;
 const vol=()=>LOAD_VOL*(typeof SFX_VOL!=='undefined'?SFX_VOL:1);
 const voice=(b,t,first)=>{const d=b.duration,xf=Math.min(LOAD_XF,d/2),s=c.createBufferSource(),g=c.createGain();   // una ripetizione che parte all'istante t: entra ed esce in dissolvenza per xf s
  s.buffer=b;s.connect(g);g.connect(L.g);
  g.gain.setValueAtTime(first?1:0,t);if(!first)g.gain.linearRampToValueAtTime(1,t+xf);g.gain.setValueAtTime(1,t+d-xf);g.gain.linearRampToValueAtTime(0,t+d);
  s.start(t);s.stop(t+d+.02);const x={s,g};L.vs.push(x);
  s.onended=()=>{const i=L.vs.indexOf(x);if(i>=0)L.vs.splice(i,1);try{s.disconnect();g.disconnect()}catch(_){}};
  L.next=t+d-xf};   // la prossima parte xf s prima della fine di questa
 const stop=()=>{clearInterval(iv);
  if(L.g){const t=c.currentTime,gg=L.g;gg.gain.cancelScheduledValues(t);gg.gain.setValueAtTime(gg.gain.value,t);gg.gain.linearRampToValueAtTime(0,t+.4);
   for(const x of L.vs)try{x.s.stop(t+.45)}catch(_){}setTimeout(()=>{try{gg.disconnect()}catch(_){}},700)}
  if(L.au)for(const a of L.au.p)try{a.pause()}catch(_){}};
 iv=setInterval(()=>{if(!G.baking||tok!==BK.tok){stop();return}
  const b=c?sfxLoad(LOAD_SND):-1;if(b===0)return;   // ancora in caricamento
  if(b!==-1){if(c.state=='suspended')c.resume();
   if(!L.g){L.g=c.createGain();L.g.gain.value=vol();L.g.connect(c.destination);voice(b,c.currentTime+.02,true)}
   else{L.g.gain.value=vol();if(L.next-c.currentTime<.3)voice(b,Math.max(L.next,c.currentTime),false)}   // prepara la ripetizione successiva con un po' di anticipo
   return}
  // ripiego <audio>: quando la copia che suona sta per finire parte l'altra, con i volumi incrociati per LOAD_XF s
  const v=vol(),now=performance.now();
  if(!L.au){L.au={p:[new Audio(LOAD_SND),new Audio(LOAD_SND)],i:0,fd:null};const a=L.au.p[0];a.volume=clamp(v,0,1);const r=a.play();if(r&&r.catch)r.catch(()=>{});return}
  const A=L.au;
  if(A.fd){const u=Math.min(1,(now-A.fd.t0)/(A.fd.xf*1000));A.fd.to.volume=clamp(v*u,0,1);A.fd.from.volume=clamp(v*(1-u),0,1);if(u>=1){try{A.fd.from.pause()}catch(_){}A.fd=null}return}
  const cur=A.p[A.i],d=cur.duration;if(!isFinite(d)||d<=0)return;const xf=Math.min(LOAD_XF,d/2);
  if(d-cur.currentTime>xf)return;
  const nx=A.p[1-A.i];nx.currentTime=0;nx.volume=0;const r=nx.play();if(r&&r.catch)r.catch(()=>{});A.fd={from:cur,to:nx,t0:now,xf};A.i=1-A.i},50)}

function bakeStart(){
 chunkReset();decReset();
 const tok=BK.tok;
 BK.S=bakeS();
 fsSet(true);   // <-- retry schermo intero all'avvio del caricamento (siamo ancora nella transient activation del click)
 G.baking=1;
 G.bakeP=0;
 G.bakeMsg='Preparo la mappa…';
 document.getElementById('bCfgLoading').style.display='block';

 loadSnd(tok);   // suono della dropship in loop, finché dura il caricamento

 // se il caricamento precedente è stato interrotto (nuova partita durante il caricamento) si aspetta che si fermi: due insieme userebbero le stesse tele
 setTimeout(()=>{const pv=BK.job;BK.job=(async()=>{if(pv)await pv;if(tok===BK.tok)await bakeRun(tok)})()},40);
}
async function bakeRun(tok){
 try{
  if(!M.decorDone){M.decorDone=1;G.bakeMsg='Studio il terreno…';await tick();detMath(true);try{await decorPrep()}finally{detMath(false)}}   // arredo: dati di gioco uguali su ogni browser (detMath in AGworld.js)
  if(M.wxm===undefined){detMath(true);try{wxMaskBuild()}finally{detMath(false)}}   // chiazze di neve / pozzanghere: maschera per rallentamento e scie
  DSKC.sp={};await duskGather();   // luci dei piazzali (crepuscolo)
  const S=BK.S,px=Math.round(CH*S);BK.cv=mkCanvas(px);BK.wl=mkCanvas(px);const g=BK.cv.getContext('2d');BK.type=webpOK()?'image/webp':'image/jpeg';
  DEC.g=M.hi?null:g;   // da qui gli oggetti dipinti si registrano (decorazioni distruttibili, AGbake.js)
  const N=BK.nx*BK.ny,CQ=[],redo=[];let n=0,bad=0,solo=0;   // CQ: compressioni in corso (toBlob fotografa la tela subito: intanto si dipinge il blocco dopo) · solo: il browser non comprime, i blocchi restano tele
  const cvCopy=()=>{const c=mkCanvas(px);c.getContext('2d').drawImage(BK.cv,0,0);return c};
  G.bakeMsg='IN VIAGGIO VERSO LA ZONA DI MISSIONE…';
  for(let cy=0;cy<BK.ny;cy++)for(let cx=0;cx<BK.nx;cx++){await tick();if(tok!==BK.tok)return;
   try{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.setLineDash([]);await paintTile(g,cx*CH,cy*CH,S);
    g.setTransform(1,0,0,1,0,0);const k=cx*64+cy;
    if(!solo){const z=toBlobP(BK.cv,BK.type,duskOn()?.9:.84).then(b=>{if(tok!==BK.tok)return;if(b)BK.tiles.set(k,b);else if(n)redo.push([cx,cy]);return b});
     if(!n){if(!await z)solo=1}else{CQ.push(z);if(CQ.length>2)await CQ.shift()}}   // il primo blocco si aspetta (dice se il browser comprime), poi al massimo 2 compressioni in sospeso
    if(tok!==BK.tok)return;if(solo)BK.tiles.set(k,cvCopy())}
   catch(e){if(!bad++)console.warn('Blocco di sfondo',cx,cy,e)}
   G.bakeP=++n/N}
  await Promise.all(CQ);if(tok!==BK.tok)return;
  if(redo.length){const dg=DEC.g;DEC.g=null;try{for(const[cx,cy]of redo){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.setLineDash([]);await paintTile(g,cx*CH,cy*CH,S);if(tok!==BK.tok)return;g.setTransform(1,0,0,1,0,0);BK.tiles.set(cx*64+cy,cvCopy())}}finally{if(tok===BK.tok)DEC.g=dg}}   // compressione fallita (rarissimo): blocco ridipinto e tenuto come tela
  // decomprime subito i blocchi intorno alla partenza: la prima schermata è già completa
  G.bakeMsg='Quasi pronto…';const pl=typeof P!=='undefined'&&P?P:{x:START[0],y:START[1]};
  for(let cx=Math.max(0,Math.floor((pl.x-900)/CH));cx<=Math.min(BK.nx-1,Math.floor((pl.x+900)/CH));cx++)for(let cy=Math.max(0,Math.floor((pl.y-700)/CH));cy<=Math.min(BK.ny-1,Math.floor((pl.y+700)/CH));cy++){
   const b=BK.tiles.get(cx*64+cy);if(!b)continue;if(b.getContext)BK.bm.set(cx*64+cy,{img:b,t:BK.fr});else try{BK.bm.set(cx*64+cy,{img:await decodeBlob(b),t:BK.fr})}catch(e){}}
  if(MD.ast)for(const _ of astGen())await tick();   // Arma biologica: l'asteroide alieno è pronto prima di giocare (AGart.js)
  if(tok===BK.tok)await duskPreload(pl.x,pl.y);   // edifici vicini alla partenza già pronti
 }catch(e){console.error('Creazione sfondo',e)}
 if(tok===BK.tok){
  decReady();
  G.baking=0;
  if(NET.on&&!NET.host)send(NET.hostConn,{t:'rdy',s:G.seed});   // "pronto a giocare"
  const btn = document.getElementById('bCfgLoading');
  if(btn) btn.style.display='none';
 }}
function bakeDraw(){
 const c=ctx,w=W,h=H;
 c.setTransform(1,0,0,1,0,0);
 c.fillStyle='#0b0f0b';
 c.fillRect(0,0,cv.width,cv.height);
 const d=cv.width/(w||1);
 c.setTransform(d,0,0,d,0,0);

 if (G.bakeMsg && G.bakeMsg.includes("VIAGGIO")) {
  const t = performance.now();

  // 1. TERRENO A SCORRIMENTO ESTESO A TUTTO LO SCHERMO
  const groundY = 0; 
  c.fillStyle = '#0d140d';
  c.fillRect(0, groundY, w, h);

  c.fillStyle = '#162216';
  for (let i = 0; i < 8; i++) {
   const speed = ((t * (0.25 + i * 0.075)) % (w + 300));
   const yPos = groundY + 20 + (i * 55) % h;
   c.fillRect(w - speed, yPos, 120 + i * 30, 8 + (i % 3) * 2);
  }

// 1.3 PICCOLI INSEDIAMENTI E LUCINE SPARSE SUL TERRENO
  const numSpots = 10, spotLoop = w + 1600;
  for (let s = 0; s < numSpots; s++) {
   const rawPos = t * 0.35 + s * (spotLoop / numSpots);
   const cycle = Math.floor(rawPos / spotLoop);
   const sx = w + 800 - (rawPos % spotLoop);
   const rndS = (seed) => { const x = Math.sin(seed * 91.345 + cycle * 43.12) * 43758.5453; return x - Math.floor(x); };
   const sy = h * (0.05 + rndS(s * 7 + 1) * 0.90);
   const kind = Math.floor(rndS(s * 7 + 2) * 3); // 0: antenna lampeggiante, 1: casolare/coppia di luci, 2: piccolo borgo

   c.save();
   c.translate(sx, sy);
   if (kind === 0) {
    const blink = Math.sin(t / 180 + s * 2) > 0.4 ? 1 : 0.12;
    c.fillStyle = rndS(s) < 0.5 ? '#ff3b3b' : '#ffffff';
    c.globalAlpha = blink;
    c.fillRect(-1.5, -1.5, 3, 3);
   } else if (kind === 1) {
    for (let li = 0; li < 3; li++) {
     const lx = (rndS(s * 13 + li) - 0.5) * 26, ly = (rndS(s * 17 + li) - 0.5) * 20;
     const glow = 0.4 + 0.6 * Math.sin(t / 220 + s + li * 2);
     c.fillStyle = li % 2 === 0 ? '#ffea75' : '#ffb443';
     c.globalAlpha = 0.4 + 0.5 * glow;
     c.fillRect(lx - 1, ly - 1, 2.5, 2.5);
    }
   } else {
    c.fillStyle = 'rgba(255, 180, 70, 0.08)';
    c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill();
    for (let li = 0; li < 6; li++) {
     const lx = (rndS(s * 23 + li) - 0.5) * 36, ly = (rndS(s * 29 + li) - 0.5) * 30;
     const glow = 0.4 + 0.6 * Math.sin(t / 200 + s * 2 + li);
     c.fillStyle = li % 3 === 0 ? '#ffffff' : li % 3 === 1 ? '#ffea75' : '#ff9933';
     c.globalAlpha = 0.45 + 0.55 * glow;
     c.fillRect(lx - 1, ly - 1, 2, 2);
    }
   }
   c.restore();
  }

// 1.4 CITTÀ E BORGHI IN MINIATURA (~15% delle dimensioni standard)
  const numMiniTowns = 6, miniLoop = w + 2000;
  for (let m = 0; m < numMiniTowns; m++) {
   const mRawPos = t * 0.35 + m * (miniLoop / numMiniTowns) + 500;
   const mCycle = Math.floor(mRawPos / miniLoop);
   const mx = w + 1000 - (mRawPos % miniLoop);
   const rndM = (salt) => { const x = Math.sin(m * 123.45 + mCycle * 54.32 + salt) * 43758.5453; return x - Math.floor(x); };
   const my = h * (0.08 + rndM(1.3) * 0.84);    // Sparpagliate su tutta l'altezza dello schermo (8% - 92%)
   const mSize = 24 + rndM(2.1) * 8;             // Dimensione al 15% (24 - 32px)
   const mRot = rndM(3.7) * TAU;                 // Rotazione casuale

   c.save();
   c.translate(mx, my);
   c.rotate(mRot);

   // A. Piccola chiazza di terreno suburbano scuro
   c.fillStyle = '#141e14';
   c.globalAlpha = 0.35;
   c.beginPath();
   c.arc(0, 0, mSize * 0.85, 0, TAU);
   c.arc((rndM(4.1) - 0.5) * 12, (rndM(5.2) - 0.5) * 12, mSize * 0.65, 0, TAU);
   c.fill();

   // B. Micro inquinamento luminoso ambrato
   c.globalAlpha = 0.16;
   const mGrad = c.createRadialGradient(0, 0, 2, 0, 0, mSize * 1.35);
   mGrad.addColorStop(0, '#ffb443');
   mGrad.addColorStop(1, 'rgba(8, 12, 16, 0)');
   c.fillStyle = mGrad;
   c.beginPath();
   c.arc(0, 0, mSize * 1.35, 0, TAU);
   c.fill();

   // C. Snodi stradali (4-5 piccoli assi scuri che irradiano verso l'esterno)
   c.strokeStyle = '#05080c';
   c.lineWidth = 2.2;
   c.globalAlpha = 0.85;
   c.lineCap = 'round';
   c.beginPath();
   for (let r = 0; r < 5; r++) {
    const rAng = (r / 5) * TAU + (rndM(r * 2 + 6) - 0.5) * 0.5;
    const rLen = mSize * (0.6 + rndM(r * 3 + 7) * 0.5);
    c.moveTo(0, 0);
    c.lineTo(Math.cos(rAng) * rLen, Math.sin(rAng) * rLen);
   }
   c.stroke();

   // D. Centro abitato (Downtown compatto: 10 lucine dense)
   for (let cl = 0; cl < 10; cl++) {
    const cDist = rndM(cl * 4 + 8) * (mSize * 0.32);
    const cAng = rndM(cl * 5 + 9) * TAU;
    const glow = 0.5 + 0.5 * Math.sin(t / 160 + cl + m);
    c.fillStyle = cl % 2 === 0 ? '#ffea75' : '#ffb443';
    c.globalAlpha = 0.6 + 0.4 * glow;
    c.fillRect(Math.cos(cAng) * cDist - 1, Math.sin(cAng) * cDist - 1, 2.2, 2.2);
   }

   // E. Lucine periferiche sparse (14 lucine più sfumate)
   for (let pl = 0; pl < 14; pl++) {
    const pDist = (0.35 + rndM(pl * 6 + 10) * 0.65) * mSize;
    const pAng = rndM(pl * 7 + 11) * TAU;
    const glow = 0.4 + 0.6 * Math.sin(t / 200 + pl * 2 + m);
    c.fillStyle = pl % 3 === 0 ? '#ffffff' : pl % 3 === 1 ? '#ffea75' : '#ff7a33';
    c.globalAlpha = 0.45 + 0.55 * glow;
    c.fillRect(Math.cos(pAng) * pDist - 1, Math.sin(pAng) * pDist - 1, 1.8, 1.8);
   }

   c.restore();
  }

// 1.5. CITTÀ NOTTURNE VISTE DALL'ALTO (Posizione, rotazione e dimensione casuali)
  const cityData = [
   { offset: 0, speed: 0.35 },
   { offset: 1800, speed: 0.35 }
  ];
  const cityLoopDist = w + 2400;

  for(let i = 0; i < cityData.length; i++) {
   const cEntry = cityData[i];
   const rawPos = t * cEntry.speed + cEntry.offset;
   const cycle = Math.floor(rawPos / cityLoopDist);
   const speed = rawPos % cityLoopDist;
   const cx = w + 1200 - speed;

   // Calcolo casuale ma coerente per ciascun passaggio
   const rndC = (salt) => {
    const x = Math.sin(cycle * 67.89 + i * 149.23 + salt) * 43758.5453;
    return x - Math.floor(x);
   };

   const cy = h * (0.16 + rndC(1.1) * 0.68);
   const cd = { size: 140 + rndC(2.2) * 110 }; // Unico 'cd', con la dimensione casuale
   const cityRot = rndC(3.3) * TAU;

   c.save();
   c.translate(cx, cy);
   c.rotate(cityRot);

   // Macchie di terreno naturali vincolate alla città ma ampiamente disperse nello spazio
   const seedBlob = i * 888;
   const numBlobs = 10;
   const patchTones = ['#131d13', '#182417', '#152015', '#1a261a', '#111b11', '#162218', '#141e14', '#192518'];
   //const patchTones = ['#1d2d1e', '#292e1d', '#28211b', '#202f23', '#1f272a', '#2c271b', '#233423', '#2b231d'];

   for (let b = 0; b < numBlobs; b++) {
    const rnd = (s) => { const x = Math.sin(s * 19.898) * 43758.5453; return x - Math.floor(x); };
    c.fillStyle = patchTones[b % patchTones.length];
    c.globalAlpha = 0.32;
    
    c.beginPath();
    // Angolo aureo (137.5°) + rotazione base città: impossibile avere punti allineati sugli stessi assi
    const goldenAngle = 2.3999632;
    const angle = rnd(seedBlob + 17.5) * TAU + b * goldenAngle;
    
    // Raggio proporzionale all'area (distribuzione uniforme dal centro verso i bordi)
    const spreadArea = Math.sqrt((b + 0.5) / numBlobs);
    const dist = cd.size * (0.6 + spreadArea * 3.8 + (rnd(seedBlob + b * 53.1) - 0.5) * 1.2);
    
    // Proporzionato all'aspect ratio panoramico dello schermo (più esteso su X, controllato su Y)
    const bx = Math.cos(angle) * (dist * 1.35) + (rnd(seedBlob + b * 19.3) - 0.5) * (cd.size * 0.8);
    const by = Math.sin(angle) * (dist * 0.85) + (rnd(seedBlob + b * 29.7) - 0.5) * (cd.size * 0.6);
    
    // Dimensioni base (-35%) ed eccentricità (alcune allungate, altre a ventaglio)
    const bSize = cd.size * 1.65;
    const stretchX = 0.65 + rnd(seedBlob + b * 81.3) * 0.85;
    const stretchY = 0.65 + rnd(seedBlob + b * 93.7) * 0.85;
    const rot = rnd(seedBlob + b * 11.2) * TAU;

    // Poligono a 7 lobi asimmetrici con insenature e protuberanze naturali
    const numPts = 7;
    const pts = [];
    for (let p = 0; p < numPts; p++) {
     const pAng = (p / numPts) * TAU + (rnd(seedBlob + b * 15 + p * 3.7) - 0.5) * 0.45;
     // Ampia escursione: raggi corti (rientranze/fenditure) e raggi lunghi (lingue di terra)
     const pRad = bSize * (0.28 + Math.pow(rnd(seedBlob + b * 27 + p * 5.1), 1.6) * 1.25);
     const lx = Math.cos(pAng) * pRad * stretchX;
     const ly = Math.sin(pAng) * pRad * stretchY;
     // Rotazione dell'intera macchia
     pts.push({
      x: bx + lx * Math.cos(rot) - ly * Math.sin(rot),
      y: by + lx * Math.sin(rot) + ly * Math.cos(rot)
     });
    }

    // Curvatura fluida continua attraverso i punti mediani
    c.beginPath();
    const lastPt = pts[numPts - 1];
    let midX = (lastPt.x + pts[0].x) * 0.5;
    let midY = (lastPt.y + pts[0].y) * 0.5;
    c.moveTo(midX, midY);

    for (let p = 0; p < numPts; p++) {
     const nextPt = pts[(p + 1) % numPts];
     const nextMidX = (pts[p].x + nextPt.x) * 0.5;
     const nextMidY = (pts[p].y + nextPt.y) * 0.5;
     c.quadraticCurveTo(pts[p].x, pts[p].y, nextMidX, nextMidY);
    }
    c.closePath();
    c.fill();
   }

   // 1. Alone luminoso notturno (Light pollution)
   c.globalAlpha = 0.14;
   const grad = c.createRadialGradient(0, 0, 10, 0, 0, cd.size * 1.3);
   grad.addColorStop(0, '#ffb443');
   grad.addColorStop(1, 'rgba(8, 12, 16, 0)');
   c.fillStyle = grad;
   c.beginPath();
   c.arc(0, 0, cd.size * 1.3, 0, TAU);
   c.fill();

   // 2. RAGGI PRINCIPALI con lucine posizionate direttamente lungo il loro percorso
   const numRays = 20;
   const seed = i * 999;
   c.lineCap = 'round';

   const rndRayAngle = (idx) => {
    const x = Math.sin(idx * 89.123 + seed * 1.2) * 43758.5453;
    return (x - Math.floor(x)) * TAU;
   };

   const rndRayLen = (min, max, idx) => {
    const x = Math.sin(idx * 12.9898 + seed) * 43758.5453;
    return min + (x - Math.floor(x)) * (max - min);
   };

   for (let j = 0; j < numRays; j++) {
    const angle = rndRayAngle(j);
    const len = rndRayLen(cd.size * 0.25, cd.size * 1.1, j);
    
    // Disegna il raggio scuro
    c.strokeStyle = '#05080c';
    c.lineWidth = 10 + (j % 4) * 5;
    c.globalAlpha = 0.9;

    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
    c.stroke();

    // Aggiungi 3 lucine scintillanti distribuite lungo questo raggio
    const lightsPerRay = 3;
    for (let rl = 0; rl < lightsPerRay; rl++) {
     const frac = 0.2 + (rl * 0.28) + (rndRayLen(-0.05, 0.05, j + rl));
     if (frac > 0.95 || frac < 0.1) continue;
     const lx = Math.cos(angle) * (len * frac);
     const ly = Math.sin(angle) * (len * frac);

     const glow = 0.4 + 0.6 * Math.sin(t / 200 + rl * 1.5 + j + i);
     c.fillStyle = rl % 2 === 0 ? '#ffea75' : '#ffb443';
     c.globalAlpha = 0.5 + 0.5 * glow;
     c.fillRect(lx - 1, ly - 1, 2.5, 2.5);
    }
   }

   // 3. SOPRA LA RAGGIERA: Griglia ortogonale con linee di lunghezze CASUALI
   const halfLen = cd.size * 0.5 * 0.7; 
   c.strokeStyle = '#05080c'; 
   c.lineWidth = 3; 
   c.globalAlpha = 0.9;

   const rndGridLen = (min, max, idx) => {
    const x = Math.sin(idx * 73.123 + seed * 1.5) * 43758.5453;
    return min + (x - Math.floor(x)) * (max - min);
   };

   const minGridLen = cd.size * 0.08;
   const maxGridLen = cd.size * 0.90;
   
   c.beginPath();
   const numSteps = 9; 
   for (let g = -numSteps; g <= numSteps; g++) {
    const pos = g * (halfLen / numSteps);
    
    const lenV1 = rndGridLen(minGridLen, maxGridLen, g + 111);
    const lenV2 = rndGridLen(minGridLen, maxGridLen, g + 222);
    c.moveTo(pos, -lenV1);
    c.lineTo(pos, lenV2);

    const lenH1 = rndGridLen(minGridLen, maxGridLen, g + 333);
    const lenH2 = rndGridLen(minGridLen, maxGridLen, g + 444);
    c.moveTo(-lenH1, pos);
    c.lineTo(lenH2, pos);
   }
   c.stroke();

   // 4. LUCINE SPARSE E NUCLEO CENTRALE (Downtown ad altissima concentrazione)
   
   // A. Nucleo centrale (Downtown): concentrazione elevata di luci calde e bianche al centro
   const coreLights = 50;
   const rndCore = (idx, salt) => {
    const x = Math.sin(idx * 37.123 + salt) * 43758.5453;
    return x - Math.floor(x);
   };

   for (let cl = 0; cl < coreLights; cl++) {
    const dist = rndCore(cl, seed + 50) * (cd.size * 0.25); // Raggio stretto al centro (25%)
    const angle = rndCore(cl, seed + 60) * TAU;
    const lx = Math.cos(angle) * dist;
    const ly = Math.sin(angle) * dist;

    const glow = 0.5 + 0.5 * Math.sin(t / 150 + cl);
    c.fillStyle = cl % 3 === 0 ? '#ffffff' : cl % 3 === 1 ? '#ffea75' : '#ffb443';
    c.globalAlpha = 0.6 + 0.4 * glow;
    c.fillRect(lx - 1, ly - 1, 3, 3);
   }

   // B. Lucine periferiche sparse (150 lucine, più fitte verso il centro)
   const numLights = 150;
   const rndLight = (idx, salt) => {
    const x = Math.sin(idx * 51.123 + salt) * 43758.5453;
    return x - Math.floor(x);
   };

   for (let l = 0; l < numLights; l++) {
    // Usando esponente > 1, le luci si concentrano naturalmente di più verso il centro
    const dist = Math.pow(rndLight(l, seed + 10), 1.4) * (cd.size * 0.75);
    const angle = rndLight(l, seed + 20) * TAU;
    const lx = Math.cos(angle) * dist;
    const ly = Math.sin(angle) * dist;

    const glow = 0.4 + 0.6 * Math.sin(t / 200 + rndLight(l, seed + 30) * 10 + i);
    c.fillStyle = l % 5 === 0 ? '#ffea75' : l % 5 === 1 ? '#ffb443' : l % 5 === 2 ? '#ffffff' : l % 5 === 3 ? '#ff7a33' : '#aad4ff';
    c.globalAlpha = 0.45 + 0.55 * glow;

    c.fillRect(lx - 1, ly - 1, 2.5, 2.5);
   }

   c.restore();
  }

// 2. STRATO DI NUVOLE (Velocità rapida, pari a quella del terreno)
  //c.fillStyle = 'rgba(160, 210, 225, 0.07)'; // Azzurro nebbioso / atmosferico
  c.fillStyle = 'rgba(160, 210, 225, 0.21)'; // Azzurro nebbioso / atmosferico
  
  const CLOUD_SCALE = 3.0; // <-- MODIFICA QUI: es. 0.7 (-30%), 0.5 (-50%), 1.4 (+40%)

  const cloudData = [
   { y: 0.15, speed: 0.25, scale: 0.8, type: 0 },
   { y: 0.58, speed: 0.4,  scale: 1.4, type: 1 },
   { y: 0.24, speed: 0.3,  scale: 0.9, type: 2 },
   { y: 0.70, speed: 0.55, scale: 1.2, type: 3 },
   { y: 0.35, speed: 0.45, scale: 1.0, type: 0 },
   { y: 0.50, speed: 0.275,scale: 1.3, type: 2 }
  ];

  for(let i = 0; i < cloudData.length; i++) {
   const cd = cloudData[i];
   const run = t * cd.speed + i * 200, span = w + 710;   // 710: la nuvola ricomincia da destra solo quando è uscita del tutto a sinistra
   const drift = run % span, pass = Math.floor(run / span);
   const CA = window._cldA || (window._cldA = []);   // opacità a caso (da 0.21 a 1) per ogni nuvola, nuova a ogni passaggio
   if (!CA[i] || CA[i][0] !== pass) CA[i] = [pass, 0.21 + 0.49 * Math.random()];
   c.fillStyle = 'rgba(160, 210, 225, ' + CA[i][1] + ')';
   const cx = w + 300 - drift; // Scorrimento rapido verso sinistra
   const cy = h * cd.y + Math.sin(t/800 + i * 1.5) * 15;
   
   c.beginPath();
   c.save();
   c.translate(cx, cy);
   c.scale(cd.scale * CLOUD_SCALE, cd.scale * CLOUD_SCALE);
   
   // Funzione helper: isola ogni lobo con moveTo per evitare tagli geometrici interni
   const addCircle = (x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
   const addEllipse = (x, y, rx, ry, rot) => { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, rot, 0, TAU); };

   if (cd.type === 0) {
    addCircle(0, 0, 45);
    addCircle(35, -12, 38);
    addCircle(-30, 8, 32);
   } else if (cd.type === 1) {
    addEllipse(0, 0, 70, 22, 0.15);
    addEllipse(45, -4, 50, 18, 0);
    addCircle(20, -2, 28); // Sigilla il nucleo centrale
   } else if (cd.type === 2) {
    addCircle(0, 0, 50);
    addCircle(-25, -22, 35);
    addCircle(30, -18, 40);
    addCircle(5, -38, 25);
    addCircle(0, -15, 30); // Sigilla il nucleo centrale
   } else {
    addCircle(-35, 0, 32);
    addCircle(0, 6, 42);
    addCircle(38, -4, 28);
    addCircle(65, 4, 22);
   }
   c.fill();
   c.restore();
  }

  // Posizione della Dropship (movimento sinuoso)
          const dsX = w / 2 + Math.sin(t / 250) * 20; 
          const dsY = h / 2 - 10 + Math.cos(t / 350) * 12 + Math.sin(t / 80) * 2; 

/*
          // 3. OMBRA PROIETTATA A TERRA (Ancora più indietro)
  c.fillStyle = 'rgba(0, 0, 0, 0.45)';
  c.beginPath();
  c.ellipse(dsX - 120, dsY + 120, 40, 20, 0, 0, Math.PI * 2);
  c.fill();
*/
          // 4. LA DROPSHIP E LE FIAMME
          if (typeof drawDropship === 'function') {
           const pCi = (typeof P !== 'undefined' && P && P.ci != null) ? P.ci : 0;
           let baseCol = '#4aa3ff';
           if (typeof COLS !== 'undefined' && COLS) {
            const raw = COLS[pCi] != null ? COLS[pCi] : COLS[0];
            if (typeof raw === 'string') baseCol = raw;
            else if (Array.isArray(raw)) baseCol = typeof raw[0] === 'number' ? `rgb(${raw[0]},${raw[1]},${raw[2]})` : raw[0];
            else if (raw && typeof raw === 'object') {
             baseCol = raw.turret || raw.c || raw.col || raw.color || raw.hex || raw.main ||
                       Object.values(raw).find(v => typeof v === 'string' && (v[0] === '#' || v.startsWith('rgb'))) || baseCol;
            } else if (typeof raw === 'number') baseCol = '#' + raw.toString(16).padStart(6, '0');
           }
           const alpha = 0.65 + 0.25 * Math.sin(t * Math.PI / 125);
           let flameCol = `rgba(74, 163, 255, ${alpha})`;
           if (typeof baseCol === 'string' && baseCol[0] === '#') {
            const hex = baseCol.slice(1);
            const n = parseInt(hex.length === 3 ? hex.split('').map(x => x + x).join('') : hex, 16);
            if (!isNaN(n)) flameCol = `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
           } else if (typeof baseCol === 'string' && baseCol.startsWith('rgb')) {
            flameCol = baseCol.replace(/rgba?\(([^)]+)\)/, (_, m) => `rgba(${m.split(',').slice(0, 3).join(',')}, ${alpha})`);
           }

           // 4 scie ovali allungate all'indietro per i 4 motori
           c.save();
           c.translate(dsX, dsY);
           c.scale(2.0, 2.0);
           c.rotate(Math.PI / 2);
           if (typeof dsLoadFlames === 'function' && typeof baseCol === 'string' && baseCol[0] === '#') dsLoadFlames(c, t, baseCol);   // pennacchi al plasma dettagliati (AGart.js)
           else {
           c.fillStyle = flameCol;
           c.beginPath(); c.ellipse(-29.5, 18, 4, 25, 0, 0, TAU); c.fill();
           c.beginPath(); c.ellipse(29.5, 18, 4, 25, 0, 0, TAU); c.fill();
           c.beginPath(); c.ellipse(-6, 75, 5.5, 30, 0, 0, TAU); c.fill();
           c.beginPath(); c.ellipse(6, 75, 5.5, 30, 0, 0, TAU); c.fill();
           }
           c.restore();

           drawDropship(dsX, dsY, 0, pCi, 1.0);
          }

  // 5. SCIE ATMOSFERICHE (Coprono tutto lo schermo e variano in modo organico)
  for (let i = 0; i < 18; i++) {
   const rnd1 = Math.abs(Math.sin(i * 12.9898 + 1.2));
   const rnd2 = Math.abs(Math.sin(i * 78.233 + 4.5));
   const rnd3 = Math.abs(Math.sin(i * 45.123 + 7.8));

   const spd = 3.2 + rnd1 * 3.8;                    // Velocità asimmetriche
   const loopLen = w + 800;
   const speed = ((t * spd + rnd2 * loopLen) % loopLen);
   const xPos = w + 400 - speed;
   const yPos = rnd3 * h;                           // Copre tutta l'altezza da 0 ad H
   const len = 70 + rnd1 * 260;                     // Lunghezze variegate (70 - 330px)
   const th = 1.0 + rnd2 * 2.2;                     // Spessori sottili diversi (1 - 3.2px)

   c.fillStyle = `rgba(223, 233, 220, ${0.07 + rnd3 * 0.15})`;
   c.fillRect(xPos, yPos, len, th);
  }
 

/*
 // Testo Titolo in alto
 c.textAlign='center';
 c.fillStyle='#dfe9dc';
 c.font='600 22px system-ui,sans-serif';
 c.fillText('AIRGRUNT', w/2, Math.max(60, h * 0.15));

*/

// Barra di progresso in basso
  const barY = h - Math.min(290, h * 0.35);
  c.textAlign = 'center';
  c.font = uiF(13,1);
  c.fillStyle = UI.ln;
  c.fillText((G.bakeMsg || '') + '  ' + Math.round((G.bakeP || 0) * 100) + '%', w / 2, barY - 10);

  const bw = Math.min(320, w * .7);
  {const o=ctx;ctx=c;uiPanel(w / 2 - bw / 2 - 6, barY - 6, bw + 12, 22, 6);uiBar(w / 2 - bw / 2, barY, bw, 10, G.bakeP || 0, UI.ln, 32);ctx=o}   // stessa barra a tacche dell'HUD

  // ===== TRAMA DELLA MISSIONE (in alto, solo testo con bordo nero) =====
  if (typeof MISSION_STORY !== 'undefined' && typeof G !== 'undefined' && typeof G.mt === 'number') {
   const isDM = (G.mode == 1);
   const isDuel = (isDM && typeof G.duel === 'number' && G.duel >= 0);
   const duelName = (isDuel && typeof DUEL_UNITS !== 'undefined' && DUEL_UNITS[G.duel]) ? DUEL_UNITS[G.duel].n : '';
   const storyText = isDuel
    ? 'Arena Duel: sfida 1 contro 1 contro ' + duelName + ' per testare armamento, comportamento e resistenza in combattimento reale. Primo a '
      + (typeof DM_LIMIT !== 'undefined' ? DM_LIMIT : 15)
      + ' uccisioni vince il duello.'
    : isDM
    ? 'Deathmatch: agenti ostili combattono per la supremazia del settore. Primo a '
      + (typeof DM_LIMIT !== 'undefined' ? DM_LIMIT : 15)
      + ' uccisioni convincerà i nemici che è un osso troppo duro e conquisterà il settore. Nessuna alleanza, nessuna tregua, nessuna pietà.'
    : (MISSION_STORY[G.mt] || '');
   const storyTitle = isDuel
    ? 'ARENA DUEL: ' + duelName.toUpperCase()
    : isDM
    ? 'DEATHMATCH'
    : (typeof MIS_NAMES !== 'undefined' && MIS_NAMES[G.mt]
        ? MIS_NAMES[G.mt].toUpperCase()
        : 'MISSIONE IN CORSO');

   if (storyText) {
    // pannello in ALTO: si adatta allo spazio verticale REALE disponibile (dal bordo superiore
    // alla barra di progresso) e il font si rimpicciolisce finché TUTTO il testo ci sta: nessun taglio.
    const panelW = Math.min(w * 0.92, 1000);
    const panelX = (w - panelW) / 2;
    const panelY = 14;
    const availH = Math.max(0, barY - 50 - panelY);      // spazio reale fino alla barra di progresso (meno margine)
    const panelH = Math.min(280, availH);

    // su schermi molto bassi si salta (mancanza di spazio): la barra di progresso resta comunque visibile
    if (panelH >= 60) {
     // impostazioni comuni del contorno nero (nitido, senza punte)
     c.lineJoin = 'round';
     c.miterLimit = 2;

     // titolo (nome missione) — TESTO DOPPIO con bordo nero sottile; dimensione adattiva
     const titleSize = Math.max(14, Math.min(28, Math.floor(panelH / 5)));
     c.textAlign = 'center';
     c.font = uiF(titleSize,1);
     c.strokeStyle = '#000000';
     c.lineWidth = Math.max(2.5, titleSize * 0.13);
     c.strokeText(storyTitle, w / 2, panelY + titleSize + 4);
     c.fillStyle = UI.am;
     c.fillText(storyTitle, w / 2, panelY + titleSize + 4);

     // corpo con wrapping automatico e AUTO-FIT del font: sceglie la dimensione più grande
     // (tra 24 e 10 px) che fa stare TUTTO il testo nello spazio disponibile, così non viene mai tagliato.
     // Spazio riservato tra il titolo e il corpo: l'ascendente del font corpo MASSIMO (24px)
     // più un margine. Usato solo per stimare in modo conservativo lo spazio disponibile.
     const titleGap = Math.round(24 * 0.85) + 14;
     const bodyAvail = panelH - titleSize - 4 - titleGap - 6;
     const maxWidth = panelW - 40;
     const words = storyText.split(' ');

     const wrap = fs => {
      c.font = fs + 'px system-ui,sans-serif';
      const ls = []; let cur = '';
      for (const word of words) {
       const test = cur ? cur + ' ' + word : word;
       if (c.measureText(test).width > maxWidth && cur) { ls.push(cur); cur = word; }
       else { cur = test; }
      }
      if (cur) ls.push(cur);
      return ls;
     };

     let bodyFont = 10, lineH = 14, lines = null;
     for (let fs = 24; fs >= 10; fs--) {
      const lh = Math.round(fs * 1.4), ls = wrap(fs);
      if (ls.length * lh <= bodyAvail) { bodyFont = fs; lineH = lh; lines = ls; break; }
     }
     if (!lines) { lines = wrap(10); bodyFont = 10; lineH = 14; }

     // bodyTop calcolato DOPO aver scelto bodyFont, aggiungendo l'ascendente reale (≈0.85·font)
     // e un margine, così il corpo non sale mai sul titolo.
     const bodyTop = panelY + titleSize + 4 + Math.round(bodyFont * 0.85) + 12;

     c.font = bodyFont + 'px system-ui,sans-serif';
     c.textAlign = 'left';
     c.strokeStyle = '#000000';
     c.lineWidth = Math.max(2, bodyFont * 0.12);
     c.fillStyle = '#dfe9dc';
     const maxLines = Math.max(1, Math.floor((panelH - (bodyTop - panelY)) / lineH));
     for (let i = 0; i < lines.length && i < maxLines; i++) {
      const isTruncated = (i === maxLines - 1 && lines.length > maxLines);
      const txt = isTruncated ? lines[i] + '…' : lines[i];
      c.strokeText(txt, panelX + 20, bodyTop + i * lineH);
      c.fillText(txt, panelX + 20, bodyTop + i * lineH);
     }
     c.textAlign = 'center';
    }
   }
  }

  c.textAlign = 'left';
 }   // ← chiude if(G.bakeMsg && G.bakeMsg.includes("VIAGGIO"))
}    // ← chiude bakeDraw()

// laghetto: sponda di sassi, acqua, riflessi, ninfee, canne (pd = [x, y, raggio]; la stessa sagoma registra l'acqua in gFlatWater)
function pondDraw(g,pd,H){const N=26,R0=pd[2],shape=k=>{g.beginPath();for(let i=0;i<=N;i++){const t=i/N*TAU,r=R0*k*(1+.14*Math.sin(t*3+H(1,7)*6)+.07*Math.sin(t*5+H(2,7)*6));g.lineTo(pd[0]+Math.cos(t)*r*1.25,pd[1]+Math.sin(t)*r)}g.closePath()};
 shape(1.12);g.fillStyle='#8a8578';g.fill();shape(1);g.fillStyle='#2c6f86';g.fill();shape(.7);g.fillStyle='rgba(20,60,80,.35)';g.fill();
 g.strokeStyle='rgba(200,235,245,.35)';g.lineWidth=1.2;for(let i=0;i<3+R0/20;i++){g.beginPath();g.ellipse(pd[0]+(H(i,8)-.5)*R0,pd[1]+(H(i,9)-.5)*R0*.6,8+H(i,10)*8,2.5,0,0,TAU);g.stroke()}
 for(let i=0;i<6+R0/12;i++){const t=H(i,11)*TAU,r=R0*(.3+H(i,12)*.45),x=pd[0]+Math.cos(t)*r*1.2,y=pd[1]+Math.sin(t)*r;g.fillStyle='#4f9a4a';g.beginPath();g.arc(x,y,4+H(i,13)*3,.4,TAU-.2);g.lineTo(x,y);g.fill();if(H(i,14)<.4){g.fillStyle='#f5b7c9';g.beginPath();g.arc(x+1,y-1,1.8,0,TAU);g.fill()}}
 g.strokeStyle='#5f7f3a';g.lineWidth=1.3;g.beginPath();for(let i=0;i<14+R0/6;i++){const t=H(i,15)*TAU,x=pd[0]+Math.cos(t)*R0*1.2,y=pd[1]+Math.sin(t)*R0*.97;g.moveTo(x,y);g.lineTo(x+(H(i,16)-.5)*4,y-6-H(i,17)*5)}g.stroke()}

/* AIRGRUNT — DECORAZIONI DISTRUTTIBILI: auto in sosta, mezzi, barche, container, casse, barili, lampioni… dipinti nello sfondo della mappa.
   COME FUNZIONA (pensato per non pesare in partita):
   - durante il caricamento ogni oggetto dipinto nello sfondo passa da veh(), car(), truck(), vessel() (AGart.js) o stCont() (AGbake.js), che lo registrano qui (decReg): tipo, posizione, direzione, scala;
   - in partita un oggetto intero non costa nulla: resta nell'immagine di sfondo. Un colpo legge UNA cella della griglia DEC.H (quasi sempre vuota);
   - distrutto: lo si copre con un'immagine pronta della stessa sagoma, bruciata o a pezzi (decSpr): un drawImage per oggetto, solo a schermo;
   - oltre DEC_MAX resti spariscono i più vecchi e l'oggetto sotto torna come nuovo (di nuovo distruttibile);
   - LAMPIONI: rotti restano rotti fino a fine partita e non costano nulla per fotogramma: la luce si toglie UNA volta dal blocco di sfondo in memoria (decPatch) (al crepuscolo: duskOff);
   - NON sono ostacoli: non fermano mech, colpi né vista, e non fanno danno quando esplodono.
   RETE: decide solo chi simula (singolo o host) e manda 'dk' [indice, x, y]; chi entra o finisce di caricare riceve l'elenco in ordine ('rdy' in AGnet.js).
   Solo esterni: negli interni casse e mobili sono già ostacoli veri. */
const DEC_MAX=150;          // resti a terra al massimo (uguale su tutti i dispositivi: così spariscono gli stessi)
const DEC_FR=3,DEC_QMAX=80; // distruzioni per fotogramma e in coda: un razzo in un parcheggio le spalma su più fotogrammi (sembra una reazione a catena)
const DCG=64,DCN=Math.ceil(WW/DCG),DEC_K=2;   // griglia: lato di una cella, celle per lato · DEC_K: pixel per unità delle immagini dei resti
const DEC={g:null,O:[],S:null,H:[],L:[],q:[],n:0,spr:{},box:{},cv:null,snd:0,P:[],CL:new Map()};   // g: tela dello sfondo mentre si dipinge · O: oggetti · H: griglia · L: distrutti in ordine · q: da distruggere · P: lampioni rotti · CL: lampioni rotti per blocco di sfondo
// classe di ogni tipo: 1 mezzo (esplode e brucia) · 2 esplosivo piccolo · 3 si rompe in pezzi · 4 lampione (decReady). I tipi assenti (animali, coni, fuochi, rottami…) restano solo disegno
const DEC_T={};
'boat car truck taxi van pickup bus hover jeep scout army apc hauler tanker dumper mixer quad tractor trailer combine forklift tug roller dozer excav mcrane mbt spg heavy sam drop shuttle fighter gunship lander dronepod walker heavymech spider'.split(' ').forEach(k=>DEC_T[k]=1);
'cont barrel barrels gen'.split(' ').forEach(k=>DEC_T[k]=2);
'crate ycrate crates pallet toolcart booth tent haybale haysq table bench stall trough parasol sunbed logs dish'.split(' ').forEach(k=>DEC_T[k]=3);
VEH.ycrate=(g,c)=>{fR(g,-5,-3,12,8,'rgba(0,0,0,.25)');fR(g,-6,-4,12,8,c);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;g.strokeRect(-6,-4,12,8)};   // cassa dei cortili degli edifici
// ===== caricamento: registro =====
function decReset(){DEC.g=null;DEC.O=[];DEC.S=new Set();DEC.H=new Array(DCN*DCN);DEC.L=[];DEC.q=[];DEC.n=0;DEC.P=[];DEC.CL=new Map()}
const decArt=(g,k,c,o)=>k==='car'?car(g,0,0,0,c,o.l,o.w):k==='truck'?truck(g,0,0,0,c,o.l,o.w):k==='boat'?vessel(g,0,0,0,c,o.l,o.w,o.y):k==='cont'?stCont(g,0,0,o.l,o.w,c,0):veh(g,k,0,0,0,c,1,o);   // disegno originale, centrato in 0,0
// chiamata da veh() e car() mentre si dipinge lo sfondo: la posizione nel mondo si ricava dalla trasformazione della tela
function decReg(g,k,x,y,a,c,s,o){const t=DEC_T[k];if(!t)return;c=c||'#7f8c8d';const m=g.getTransform(),S=DC.S,wx=(m.a*x+m.c*y+m.e)/S+DC.x0,wy=(m.b*x+m.d*y+m.f)/S+DC.y0;
 if(!(wx>8&&wy>8&&wx<WW-8&&wy<WH-8))return;
 const id=k+Math.round(wx*2+.123)+','+Math.round(wy*2+.123);if(DEC.S.has(id))return;DEC.S.add(id);   // un oggetto a cavallo di due blocchi si dipinge due volte
 DEC.O.push({k,t,x:wx,y:wy,a:Math.atan2(m.b,m.a)+(a||0),s:Math.hypot(m.a,m.b)/S*(s||1),c,o:o||{},d:0})}
// ingombro di un tipo, misurato sul suo disegno (una volta per tipo): [mezza lunghezza, mezza larghezza, centro x, centro y]
function decBox(k,o,key){let b=DEC.box[key];if(b)return b;const N=200,q=o.l>90?180/o.l:2,cv=DEC.cv||(DEC.cv=document.createElement('canvas'));cv.width=cv.height=N;const g=cv.getContext('2d',{willReadFrequently:true});
 g.setTransform(q,0,0,q,N/2,N/2);decArt(g,k,'#808080',o);const D=g.getImageData(0,0,N,N).data;let x0=N,y0=N,x1=0,y1=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(D[(j*N+i)*4+3]>180){if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}
 if(x1<x0)return DEC.box[key]=[5,5,0,0];
 return DEC.box[key]=[(x1-x0+1)/2/q,(y1-y0+1)/2/q,((x0+x1+1)/2-N/2)/q,((y0+y1+1)/2-N/2)/q]}
// fine del caricamento: ingombri, vita e griglia · via gli oggetti coperti da un edificio o da una roccia
function decReady(){DEC.g=null;DEC.S=null;const out=[];
 const put=(o,R)=>{for(let j=Math.max(0,(o.y-R)/DCG|0);j<=Math.min(DCN-1,(o.y+R)/DCG|0);j++)for(let i=Math.max(0,(o.x-R)/DCG|0);i<=Math.min(DCN-1,(o.x+R)/DCG|0);i++)(DEC.H[j*DCN+i]||(DEC.H[j*DCN+i]=[])).push(o)},
  hid=o=>qobs(o.x,o.y,2,[]).some(q=>q.t=='b'&&bsd(q,...toLocal(q,o.x,o.y))<0);
 for(const o of DEC.O){if(hid(o))continue;
  o.key=o.k+JSON.stringify(o.o);const b=decBox(o.k,o.o,o.key);o.hl=b[0]*o.s;o.hw=b[1]*o.s;o.cx=b[2]*o.s;o.cy=b[3]*o.s;o.r=Math.hypot(o.hl,o.hw);o.cs=Math.cos(o.a);o.sn=Math.sin(o.a);
  o.m=o.hp=o.t===1||o.k==='cont'?clamp(16+o.hl*o.hw*.45,24,220):10;o.i=out.length;out.push(o);   // mezzi: più grandi, più resistenti · il resto: un colpo
  put(o,o.r+6+Math.hypot(o.cx,o.cy))}
 // lampioni: quelli delle strade (DC.LAMPS, con l'alone dipinto: hal) e quelli di piazzali e cortili (DC.SLAMPS)
 if(!M.hi)for(const[A,hal]of[[DC.LAMPS||[],1],[DC.SLAMPS||[],0]])for(const l of A){l.off=0;if(!(l.x>4&&l.y>4&&l.x<WW-4&&l.y<WH-4)||l.fx||hid(l))continue;
  const c=DEC.H[(l.y/DCG|0)*DCN+(l.x/DCG|0)];if(c&&c.some(q=>q.t===4&&Math.abs(q.x-l.x)<3&&Math.abs(q.y-l.y)<3))continue;   // lo stesso lampione raccolto due volte
  const o={k:'lamp',t:4,x:l.x,y:l.y,a:0,s:1,cs:1,sn:0,cx:0,cy:0,hl:3,hw:3,r:3,m:10,hp:10,d:0,l,hal,i:out.length};out.push(o);put(o,8)}
 DEC.O=out;DEC.n=out.length;for(const o of out)if(o.t!==4&&!DEC.spr[o.key+0]){decSpr(o,0);decSpr(o,1)}}   // anche le immagini dei resti si preparano ora: in partita niente da creare
// immagine dei resti: la stessa sagoma un po' più grande (copre l'oggetto dipinto sotto), annerita; mezzi con squarci e ruggine, il resto in schegge
function decSpr(o,v){const key=o.key+v;let s=DEC.spr[key];if(s)return s;const b=DEC.box[o.key],mg=5,X=b[0]+mg,Y=b[1]+mg,R=rng(701+v*37+o.k.length*13+o.k.charCodeAt(0)),cv=document.createElement('canvas');cv.width=Math.ceil(X*2*DEC_K);cv.height=Math.ceil(Y*2*DEC_K);const g=cv.getContext('2d'),T0=()=>g.setTransform(DEC_K,0,0,DEC_K,(X-b[2])*DEC_K,(Y-b[3])*DEC_K);   // tela ritagliata sull'ingombro (mg px di margine): meno pixel trasparenti da riempire a ogni fotogramma
 T0();g.translate(b[2],b[3]);g.scale(1+1.2/b[0],1+1.2/b[1]);g.translate(-b[2],-b[3]);decArt(g,o.k,'#6a6662',o.o);
 T0();g.globalCompositeOperation='source-atop';g.fillStyle=o.t===3?'rgba(30,24,18,.9)':'rgba(20,18,17,.78)';g.fillRect(b[2]-X,b[3]-Y,2*X,2*Y);
 g.globalCompositeOperation='destination-over';g.save();g.translate(b[2],b[3]);g.scale(X,Y);const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(12,10,8,.75)');gr.addColorStop(.6,'rgba(16,13,10,.5)');gr.addColorStop(1,'rgba(20,16,12,0)');g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();   // terreno bruciato attorno
 g.globalCompositeOperation='source-over';const rx=()=>b[2]+(R()-.5)*2*b[0],ry=()=>b[3]+(R()-.5)*2*b[1];
 if(o.t===3){const C=/hay/.test(o.k)?['#8a7434','#6b5a2a','#a58b40']:/tent|parasol|sunbed/.test(o.k)?['#5c5548','#7a7060','#46413a']:['#8a6a3a','#6b4f2b','#a5804a'];
  for(let i=0,n=7+Math.min(9,b[0]|0);i<n;i++){const L=2.5+R()*Math.min(7,b[0]*.7);g.save();g.translate(b[2]+(R()-.5)*2.7*b[0],b[3]+(R()-.5)*2.7*b[1]);g.rotate(R()*TAU);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(-L/2+.6,-.2,L,1.7);g.fillStyle=C[i%3];g.fillRect(-L/2,-.8,L,1.6);g.restore()}}   // assi e schegge
 else{for(let i=0,n=3+(b[0]/7|0);i<n;i++)carcChunk(g,R,rx()*.8,ry()*.7,1.6+R()*b[1]*.35,1.2+R()*b[1]*.25,R()*TAU,'#0b0a0a','#3b3733');   // squarci
  for(let i=0;i<9;i++){g.fillStyle=i%3?'rgba(112,64,32,.6)':'rgba(130,126,118,.5)';g.beginPath();g.arc(rx(),ry(),.5+R()*1.3,0,TAU);g.fill()}   // ruggine e cenere
  for(let i=0;i<5;i++){const a=R()*TAU,d=.78+R()*.14;g.save();g.translate(b[2]+Math.cos(a)*d*X,b[3]+Math.sin(a)*d*Y);g.rotate(R()*TAU);g.fillStyle=i%2?'#2c2a29':'#4a4642';g.fillRect(-1.5,-.8,3,1.6);g.restore()}}   // rottami attorno
 return DEC.spr[key]={im:cv,x:b[2]-X,y:b[3]-Y,w:cv.width/DEC_K,h:cv.height/DEC_K}}
// ===== partita: colpi, esplosioni, fiamme e mischia (solo chi simula toglie vita) =====
function decDmg(o,d){if(o.d||o.hp<=0)return;o.hp-=d;if(o.hp>0)return;if(DEC.q.length>=DEC_QMAX){o.hp=o.m;return}DEC.q.push(o)}
// colpo basso: attraversa l'oggetto (non è un ostacolo) e lo danneggia una volta · scintille su ogni dispositivo, danno solo da chi simula
function decHitB(b,A){const c=DEC.H[(b.y/DCG|0)*DCN+(b.x/DCG|0)];if(!c)return;
 for(const o of c){if(o.d||o._b===b)continue;const dx=b.x-o.x,dy=b.y-o.y,u=dx*o.cs+dy*o.sn-o.cx,v=dy*o.cs-dx*o.sn-o.cy;
  if(u>o.hl+4||u<-o.hl-4||v>o.hw+4||v<-o.hw-4)continue;o._b=b;impact(b.x,b.y);if(A)decDmg(o,b.dmg)}}   // o._b: ultimo colpo che l'ha preso (una volta per colpo, anche con oggetti sovrapposti)
// oggetti con il centro entro R: f(o)
function decNear(x,y,R,f){if(!DEC.n)return;const x0=Math.max(0,(x-R)/DCG|0),x1=Math.min(DCN-1,(x+R)/DCG|0),y0=Math.max(0,(y-R)/DCG|0),y1=Math.min(DCN-1,(y+R)/DCG|0);
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const c=DEC.H[j*DCN+i];if(c)for(const o of c)if(!o.d&&(o.x/DCG|0)===i&&(o.y/DCG|0)===j)f(o)}}   // ogni oggetto una volta sola: nella cella del suo centro
function decArea(x,y,r,d){decNear(x,y,r+40,o=>{if(Math.hypot(o.x-x,o.y-y)<r+o.hw)decDmg(o,d)})}
function decCone(f,x,y,R,d,once){decNear(x,y,R+40,o=>{if(f(o.x,o.y,o.hw)&&(!once||once('d'+o.i)))decDmg(o,d)})}
// ogni fotogramma (solo chi simula): poche distruzioni alla volta, poi un solo messaggio ai client
function decTick(){if(!DEC.q.length)return;const l=[];for(let n=0;n<DEC_FR&&DEC.q.length;n++){const o=DEC.q.shift();decKill(o);l.push(o.i,Math.round(o.x),Math.round(o.y))}
 if(NET.on&&NET.host)bcast({t:'dk',l})}
// ===== lampioni: la luce dipinta si toglie dal blocco di sfondo =====
// disegna sul blocco (g in coordinate del mondo) il lampione spento: si sottrae esattamente l'alone che pLights (AGbake.js) aveva sommato, poi il palo rotto
const DEC_LC=[[255,70,170],[60,225,255],[255,190,90]];   // gli stessi colori di pLights
// alone vecchio (pLights, solo fuori dal crepuscolo): si toglie scurendo in grigio quanto la luce aveva schiarito un fondo medio (DEC_OFF_G)
// prima era 'difference' col colore del lampione: con le tinte dei vari ambienti lasciava cerchi colorati o invertiti
const DEC_OFF_G=.35,DEC_OFF_MIN=.55;
function decLampArt(g,o){const x=o.x,y=o.y,C=DEC_LC[o.l.c|0]||DEC_LC[2],L=(C[0]+C[1]+C[2])/765*(M.th?.6:1),   // L: forza (grigia) della luce · temi: la tinta finale l'aveva attenuata
  sub=(r0,R,S)=>{const gr=g.createRadialGradient(x,y,r0,x,y,R);for(const[p,a]of S){const v=Math.round(255*Math.max(DEC_OFF_MIN,DEC_OFF_G/(DEC_OFF_G+a*L)));gr.addColorStop(p,'rgb('+v+','+v+','+v+')')}g.fillStyle=gr;g.fillRect(x-R,y-R,2*R,2*R)};
 if(duskOn())duskOff(g,o.l);   // crepuscolo (e giorno in città): la luce l'ha messa duskTile, l'alone vecchio non c'è
 if(o.nb)return;   // luce di una barca: niente vetri a terra
 else if(o.hal&&!duskOn()){g.globalCompositeOperation='multiply';g.globalAlpha=1;
  sub(0,(26+urbAt(x,y)*14)*2,[[0,.38],[.45,.12],[1,0]]);if(WX.rain)sub(2,42,[[0,.55],[.35,.22],[1,0]]);
  g.globalCompositeOperation='source-over';g.globalAlpha=1}
 const R=rng(o.x*7+o.y*13|0);fC(g,x,y,4,'#1b1c1f');fC(g,x,y,2.2,'#3a3d42');for(let i=0;i<6;i++){const a=R()*TAU,d=4+R()*5;fR(g,x+Math.cos(a)*d-.7,y+Math.sin(a)*d-.5,1.5,1,i%2?'#cfd8dc':'#2c2e32')}}   // base annerita e vetri
const decOn=(c,k,L)=>{const g=c.getContext('2d'),S=c.width/CH;g.setTransform(S,0,0,S,-(k/64|0)*CH*S,-(k%64)*CH*S);for(const o of L)decLampArt(g,o);g.setTransform(1,0,0,1,0,0)};
const decCopy=im=>{const c=mkCanvas(im.width);c.getContext('2d',{alpha:false}).drawImage(im,0,0);c._pt=1;return c};   // opaca: si disegna senza mescolare, veloce come il blocco originale
// blocco appena decompresso (dec in AGbake.js): se ha lampioni rotti si ritocca subito
function decPatch(k,im){const L=DEC.CL.get(k);if(!L)return im;const c=decCopy(im);decOn(c,k,L);if(im.close)im.close();return c}
function decLampOff(o){o.l.off=1;DEC.P.push(o);const R=duskOn()?DSK_R[duskK(o.l)]:o.hal?82:10;
 for(let cx=Math.max(0,Math.floor((o.x-R)/CH));cx<=Math.min(BK.nx-1,Math.floor((o.x+R)/CH));cx++)for(let cy=Math.max(0,Math.floor((o.y-R)/CH));cy<=Math.min(BK.ny-1,Math.floor((o.y+R)/CH));cy++){const k=cx*64+cy;
  let L=DEC.CL.get(k);if(!L)DEC.CL.set(k,L=[]);L.push(o);const v=BK.bm.get(k);if(!v)continue;   // non in memoria: ci pensa decPatch quando si decomprime
  if(!v.img._pt){const im=v.img;v.img=decCopy(im);if(im.close)im.close()}decOn(v.img,k,[o])}}
function decKill(o,quiet){if(o.d)return;o.d=1;o.hp=0;
 if(o.t===4){decLampOff(o);if(quiet)return;sfxAt(SFX_LIST.hit,.5,o.x,o.y,70);if(pcsOnScreen(o.x,o.y,40)){fxSpawn(o.x,o.y,'#fff3a0',6,false,16);fxSpawn(o.x,o.y,'#9fd8ff',4,false,12)}return}
 if(o.k==='boat')duskBoatOff(o.x,o.y);   // la barca distrutta spegne la sua luce
 o.v=o.i&1;DEC.L.push(o);
 while(DEC.L.length>DEC_MAX){const z=DEC.L.shift();z.d=0;z.hp=z.m}   // troppi resti: spariscono i più vecchi e l'oggetto torna come nuovo
 if(quiet)return;const x=o.x+o.cx*o.cs-o.cy*o.sn,y=o.y+o.cx*o.sn+o.cy*o.cs,now=performance.now();
 if(now-DEC.snd>70){DEC.snd=now;sfxAt(o.t===3?SFX_LIST.crash:SFX_LIST.boom,o.t===1?.6:.35,x,y,70)}
 if(!pcsOnScreen(x,y,80))return;   // fuori schermo: niente effetti
 const z=clamp(o.r*1.5,10,60);
 if(o.t===3)fxSpawn(x,y,/hay/.test(o.k)?'#d4b24c':'#a5804a',8,false,z*1.4);
 else{fxBoom(x,y,'unit',z);ringAdd(x,y,z*1.3,'boom');burnRem(x,y,z*.6,o.t===1?7:4)}
 const B=(o.r+Math.hypot(o.cx,o.cy))*2.3,sl=pcsShot(0,B,PCS_K[0].n,g=>{g.rotate(o.a);g.scale(o.s,o.s);decArt(g,o.k,o.c,o.o)});if(sl)pcsThrow(0,sl,o.x,o.y,B,PCS_K[0].n,B*(o.t===3?1.5:2.2),8)}   // l'oggetto va in pezzi
// resti a terra (sotto la nebbia di guerra): un drawImage per oggetto a schermo
function decDraw(VW,VH){const L=DEC.L;if(!L.length)return;const m=ctx.getTransform(),k=m.a,x0=camX-70,y0=camY-70,x1=camX+VW+70,y1=camY+VH+70;
 for(const o of L){if(o.x<x0||o.x>x1||o.y<y0||o.y>y1)continue;const S=decSpr(o,o.v),c=o.cs*o.s*k,s=o.sn*o.s*k;ctx.setTransform(c,s,-s,c,k*o.x+m.e,k*o.y+m.f);ctx.drawImage(S.im,S.x,S.y,S.w,S.h)}
 ctx.setTransform(m)}
// ===== rete =====
const decPack=()=>{const l=[];for(const A of[DEC.P,DEC.L])for(const o of A)l.push(o.i,Math.round(o.x),Math.round(o.y));return l};   // in ordine: anche chi entra dopo toglie gli stessi resti
Handlers.dk=m=>{if(NET.host||G.baking||!Array.isArray(m.l))return;   // in caricamento: l'elenco completo arriva dopo 'rdy'
 for(let j=0;j+2<m.l.length;j+=3){const x=m.l[j+1],y=m.l[j+2],at=o=>o&&Math.abs(o.x-x)<4&&Math.abs(o.y-y)<4;let o=DEC.O[m.l[j]];if(!at(o)){o=null;decNear(x,y,8,z=>{if(!o&&at(z))o=z})}if(o)decKill(o,m.q)}};   // l'indice è lo stesso ovunque; la posizione lo conferma
