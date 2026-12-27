'use strict';
/* AIRGRUNT · AGcity.js — NUOVO GENERATORE DI MAPPE (tema Città e, con le tabelle di AGcity.js, i cinque pianeti: C.P = pianeta, null nella Città). Tutto da zero: della vecchia generazione usa solo la natura (genNature, natGen)
   e il sistema del seed; dello sfondo usa forme speciali, texture e decorazioni dei piazzali (gDecor e AGbake.js le leggono da M.flat).
     PARTE 1  VALORI          tutte le variabili (densità, misure, strade, regole), da cambiare qui
     PARTE 2  EDIFICI         catalogo delle forme (pezzi convessi) + edifici complessi
     PARTE 3  LOTTI           forme delle impronte dei quartieri
     PARTE 4  SCHEMI          come si dispongono gli edifici in un lotto (una funzione per schema)
     PARTE 5  QUARTIERI       temi: una riga di valori per tema (urbani e speciali)
     PARTE 6  MOTORE          genCity: piano → nuclei → crescita → edifici (con schemi di riserva) → garanzie per le missioni → quote → strade → muri, siti → rifiniture
   PAROLE: EDIFICIO = un ostacolo fatto di pezzi convessi · LOTTO = impronta di un quartiere (forma, misure, angolo) · SCHEMA = posti degli edifici nel lotto ·
   QUARTIERE = lotto + schema + edifici + tema · GRIGLIA = riferimento comune dei quartieri allineati (le strade in comune corrono fra le sue celle) · GRUPPO = quartieri
   cresciuti attorno a un nucleo (una città, una base, un porto...): diventa un sito di M.sites.
   CONTRATTO D'USCITA (lo stesso del vecchio generatore, vedi AGgen.js): M.obs/M.blds, M.roads (+roadCells, junc, links), M.flat, M.sites, M.comp, M.tspots,
   M.keep, M.dm, M.plats, ramps, falls, M.zt/M.own/M.bio, START/EXT, griglia di navigazione. Acqua, quote, costa e isole li fa la natura.
   Tutto nasce dal seed: due generatori casuali, quello della natura (invariato) e uno solo per le costruzioni, così host e client ottengono la stessa mappa. */
const GEN_NEW=1;   // 1 = Città e pianeti (CT_PIANETI in AGcity.js) usano questo generatore · 0 = tutti il vecchio (AGgen.js)
const GEN_VECCHIO=.25;                // pianeti: probabilità che la mappa nasca dal vecchio generatore (0 = mai · 1 = sempre) · la Città usa sempre il nuovo
// questa mappa usa il nuovo generatore? Per i pianeti lo decide il seme: host e client (e chi rigioca lo stesso seme) ottengono sempre la stessa mappa
const ctHas=(th,seed)=>GEN_NEW&&(th===0||typeof CT_PIANETI!=='undefined'&&!!CT_PIANETI[th]&&rng((seed^0x6E57A1)>>>0)()>=GEN_VECCHIO);

// ====================================================================================================
// PARTE 1 — VALORI
// ====================================================================================================
// una riga per profilo di densità, stesso ordine di PROFILES in AGconf.js (Metropoli, Urbana, Media, Rurale, Selvaggia)
//  citta: nuclei urbani [min,max] · speciali: quartieri speciali (basi, industrie, porti...) · copre: quota della terraferma coperta dai quartieri
//  minori: riempimento con quartieri minori (0 = nessuno, 1 = pieno) · borghi: piccoli gruppi isolati in campagna · autostrade · anelli: collegamenti in più
//  mix: pesi dei quartieri speciali (codici dei siti: i industria, c base, p porto, k centrale, y cantiere, n silos, a aeroporto, f fattoria, v villa, q cava, s arena)
//  navi: navi al largo [min,max] · cella: misure delle celle delle griglie [min,max] (px)
const CT_DENS=[
 {n:'Metropoli',citta:[3,5],speciali:[6,9],copre:.9, minori:1, borghi:[0,0],autostrade:[2,3],anelli:.5,navi:[4,7],cella:[300,520],mix:{i:2.5,c:2,p:2,k:1.2,y:1.2,n:1.2,a:1.5,v:1.2,s:1.5,q:.8,f:.5}},
 {n:'Urbana',   citta:[4,6],speciali:[4,6],copre:.7, minori:1, borghi:[0,1],autostrade:[1,2],anelli:.4,navi:[3,6],cella:[300,540],mix:{i:2.5,c:2,p:2,k:1.2,y:1.2,n:1.2,a:1.5,f:1,v:1.5,q:1,s:1.5}},
 {n:'Media',    citta:[3,4],speciali:[3,5],copre:.5, minori:1, borghi:[1,3],autostrade:[1,1],anelli:.3,navi:[2,5],cella:[300,560],mix:{i:2,c:2,p:2,k:1.2,y:1.2,n:1.2,a:1.2,f:2,v:1.5,q:1,s:1}},
 {n:'Rurale',   citta:[1,2],speciali:[3,4],copre:.2, minori:.5,borghi:[2,4],autostrade:[0,1],anelli:.2,navi:[1,3],cella:[280,520],mix:{c:1,i:1,p:1,k:1,y:1,n:1,a:1,f:5,v:3,q:2}},
 {n:'Selvaggia',citta:[1,1],speciali:[2,4],copre:.05,minori:0, borghi:[0,0],autostrade:[0,0],anelli:.1,navi:[0,2],cella:[300,560],mix:{c:2,i:1,p:1,k:1,y:1,n:1,a:1,q:2,f:1,v:1}}];
const CT_UNO='kynas';               // quartieri speciali che compaiono al massimo una volta (a meno che una missione ne chieda di più)
const CT_ALLINEA=.7;                // un quartiere che nasce accanto a un altro si allinea (stessa griglia, strada in comune) con questa probabilità; altrimenti angolo a caso
const CT_UNISCI=[.5,.32,.18];       // forma di un lotto in celle della griglia: 1×1, 2×1 (o 1×2), 2×2
const CT_LOTTO_MAX=1150;            // lato massimo di un lotto (px)
const CT_MINORE=.62;                // misura delle celle dei quartieri minori rispetto a quelle normali
const CT_STRADA={st:[60,70],av:[86,96]};   // spazio fra due lotti affacciati (px): via normale e viale (carreggiata + marciapiedi)
const CT_VIALE=[3,4];               // ogni quante vie della griglia una è un viale
const CT_MARCIAPIEDE=30;            // marciapiedi delle vie di città (somma dei due lati): carreggiata = spazio − marciapiedi
const CT_DIST_MIN=CT_STRADA.st[0];  // distanza minima fra due quartieri non allineati: la via più stretta
const CT_VICOLO=ALLEY;              // vicolo minimo fra due edifici separati (24 px: ci passa il Grunt)
const CT_VICOLO_MURO=28;            // fra un muro e un edificio: attaccati oppure almeno questo
const CT_TOCCA=2;                   // fino a questa distanza due edifici sono "attaccati"
const CT_MARGINE=[14,26];           // margine interno del lotto: gli edifici stanno lontani dal bordo (lotti murati: CT_MARGINE_MURO)
const CT_MARGINE_MURO=46;            // margine interno dei lotti murati (muro, torrette e vicolo verso gli edifici)
const CT_LOTTO_ACQUA=.35;           // quota massima di un lotto sull'acqua (un fiume può attraversarlo)
const CT_SPORGE=90;                 // quanto un lotto può entrare nel mare o in un lago (px)
const CT_EDIF_ACQUA=.45;            // quota massima dell'impronta di un edificio sull'acqua (edifici in parte sull'acqua)
const CT_QUOTA=.1;                  // quota dei quartieri con una quota propria (un livello sopra o sotto il terreno attorno)
const CT_BORDO=90;                  // distanza minima dei lotti dal bordo della mappa
const CT_PARTENZA=0;                // raggio libero attorno alla partenza (0 = zona come le altre: giocatori ed estrazione si spostano al punto libero più vicino)
const CT_COPRE_K=1.18;              // l'area di un lotto si conta con le sue strade (per la quota "copre")
const CT_LONTANO=OBJ_MIN+200;       // distanza dalla partenza dei quartieri che fanno da obiettivo di una missione
const CT_RISERVA=[[30,0],[26,10],[24,18]];   // collegamenti fra reti di strade che non passano: [larghezza, tolleranza sui lotti] in ordine di prova
const CT_ALBERI_VIALI=.33;          // alberi lungo le strade: uno ogni tre posti
const CT_ISOLE=.35;                 // probabilità di una casa su un'isola abbastanza grande
const CT_PORTO_COSTA=400;           // porto: quanto può variare la linea di costa lungo il suo fronte (il dislivello si copre con la banchina)
const CT_MOLO_TERRA=30;             // porto: quanto un molo entra verso terra oltre l'inizio sul mare (px; prima era il 20% della sua lunghezza)
const CT_PORTAEREI=.6,CT_PIATTAFORME=[0,2];   // portaerei al largo · piattaforme in mare [min,max]
const CT_GRANDE=150;                // lato minimo di un edificio "grande" (lo cercano le missioni)
const CT_GARANZIE=[                 // edifici grandi lontani dalla partenza (OBJ_MIN) che una missione cerca: n quanti · tw di città o no · sp distanza fra loro · mg distanza da bordi e mare · mis: id delle missioni (MIS)
 {n:3,tw:1,sp:900,mg:0,mis:[3]},    //  3 Sabotaggio
 {n:2,tw:0,sp:0,mg:900,mis:[8,9]}]; //  8 Guardia di sicurezza · 9 Difesa della base
const CT_GARANZIE_SEMPRE=0;         // 1 = garantiti su ogni mappa, qualunque sia la missione
const CT_GRANDE_TEMI={1:['res','com','uff','old','campus'],0:['ind','i','c2']};   // temi dei lotti che si possono rifare con un edificio grande
const CT_SEP_CITTA=2600;            // distanza minima fra le città chieste dalla missione (es. convoglio: partenza e arrivo in città diverse)
const CT_PROVE_SCHEMA=9;            // tentativi per trovare uno schema completo in un lotto (gli ultimi due sono schemi di riserva)
const CT_SATELLITI=.22;             // probabilità dello schema "satelliti" (un grande edificio + piccoli attorno) nei lotti di città abbastanza grandi
const CT_PIENO=.26;                 // copertura minima dell'area utile di un lotto: se lo schema scelto resta sotto se ne prova uno di riserva
const CT_LIBERI=' parco piazza piazzale campi ';   // schemi volutamente radi (niente schema di riserva)
const CT_CITTA_TONDA={Metropoli:.55,Urbana:.45,Media:.35,Rurale:.15,Selvaggia:0},CT_CITTA_TONDA_D=[1000,1300];   // probabilità che il centro di una città sia un grande quartiere a cerchi concentrici · suo diametro (px)
const CT_TONDO_MIN=420;             // lato corto minimo della cella per un lotto tondo (px)
const CT_CERCHI=[330,.75];          // lotti tondi con strade interne: raggio utile minimo per due strade concentriche (sotto: una) · probabilità dello schema nei lotti tondi
const CT_CERCHI_STRADA=[24,30];     // carreggiata delle strade interne (px; più i marciapiedi)
const CT_SALTA=0;                   // probabilità che un posto di uno schema resti vuoto (varietà)
const CT_CONT_BUCO=.18,CT_CONT_STACCO=.3;   // file di container: probabilità di un varco (1-2 container mancanti) a ogni posto · di uno stacco dopo ogni blocco
const CT_VARIA=.12;                 // variazione casuale delle misure degli edifici negli schemi (±)
const CT_PROVE=900;                 // tentativi di crescita (per gruppo) prima di arrendersi
// anelli dei gruppi urbani: carattere dei quartieri secondo la distanza dal nucleo (frazione del raggio del gruppo) · pesi dei temi
const CT_URB=[{fino:.34,w:{com:4,uff:3,old:2,park:1.4}},{fino:.72,w:{res:5,com:1.4,campus:1,park:2,old:1,uff:.6}},{fino:9,w:{res:4,ind:2,park:2,campus:.5,piazzale:.6}}];
const CT_MIN_W={res:3,park:2,piazzale:2,old:1,ind:1};   // temi dei quartieri minori
// quanti quartieri in più cresce un gruppo speciale attorno al suo nucleo [min,max] e con che tema
const CT_SPEC_CRESCE={i:[1,3,'i'],p:[0,1,'i'],c:[0,1,'c2'],f:[0,1,'f2'],k:[0,1,'i'],y:[0,1,'i']};

// ====================================================================================================
// GEOMETRIA DI SERVIZIO (poligoni come liste di punti [x,y])
// ====================================================================================================
const cPtIn=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const cSegD=(x,y,ax,ay,bx,by)=>{const vx=bx-ax,vy=by-ay,t=clamp(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy||1),0,1);return Math.hypot(x-ax-vx*t,y-ay-vy*t)};
const cEdgeD=(P,x,y)=>{let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const d=cSegD(x,y,P[j][0],P[j][1],P[i][0],P[i][1]);if(d<m)m=d}return m};
const cInside=(P,x,y,m)=>cPtIn(P,x,y)&&(!m||cEdgeD(P,x,y)>=m);         // dentro il poligono e ad almeno m dal bordo
const cNear=(P,x,y,m)=>cPtIn(P,x,y)||cEdgeD(P,x,y)<m;                   // dentro o a meno di m dal bordo
const cCross=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);const d1=o(c,d,a),d2=o(c,d,b),d3=o(a,b,c),d4=o(a,b,d);return(d1>0)!=(d2>0)&&(d3>0)!=(d4>0)};
// distanza fra due poligoni (anche concavi): 0 se si toccano o si sovrappongono
function cPolyD(A,B){for(let i=0,j=A.length-1;i<A.length;j=i++)for(let k=0,l=B.length-1;k<B.length;l=k++)if(cCross(A[j],A[i],B[l],B[k]))return 0;
 if(cPtIn(A,B[0][0],B[0][1])||cPtIn(B,A[0][0],A[0][1]))return 0;let m=1e9;for(const p of A){const d=cEdgeD(B,p[0],p[1]);if(d<m)m=d}for(const p of B){const d=cEdgeD(A,p[0],p[1]);if(d<m)m=d}return m}
const cArea=P=>{let s=0;for(let i=0,j=P.length-1;i<P.length;j=i++)s+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]);return Math.abs(s)/2};
const cBB=P=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of P){if(p[0]<a)a=p[0];if(p[1]<b)b=p[1];if(p[0]>c)c=p[0];if(p[1]>d)d=p[1]}return[a,b,c,d]};
const cEll=(cx,cy,a,b,n,ph)=>Array.from({length:n},(_,i)=>{const t=(ph||0)+i/n*TAU;return[cx+Math.cos(t)*a,cy+Math.sin(t)*b]});
const cRect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
// distanza esatta fra due pezzi convessi (poligono o cerchio) in coordinate mondo: negativa se si sovrappongono (stima)
function cPieceD(p,q){
 if(p.c&&q.c)return Math.hypot(p.x-q.x,p.y-q.y)-p.r-q.r;
 if(p.c||q.c){const C=p.c?p:q,P=p.c?q.P:p.P,d=cEdgeD(P,C.x,C.y);return cPtIn(P,C.x,C.y)?-d-C.r:d-C.r}
 const A=p.P,B=q.P;for(const[X,Y]of[[A,B],[B,A]])for(let i=0,j=X.length-1;i<X.length;j=i++){const nx=X[i][1]-X[j][1],ny=X[j][0]-X[i][0];let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
  for(const v of X){const t=v[0]*nx+v[1]*ny;if(t<a0)a0=t;if(t>a1)a1=t}for(const v of Y){const t=v[0]*nx+v[1]*ny;if(t<b0)b0=t;if(t>b1)b1=t}if(a1<b0||b1<a0){
   let m=1e9;for(const v of A){const d=cEdgeD(B,v[0],v[1]);if(d<m)m=d}for(const v of B){const d=cEdgeD(A,v[0],v[1]);if(d<m)m=d}return m}}
 let m=1e9;for(const v of A)if(cPtIn(B,v[0],v[1]))m=Math.min(m,cEdgeD(B,v[0],v[1]));for(const v of B)if(cPtIn(A,v[0],v[1]))m=Math.min(m,cEdgeD(A,v[0],v[1]));return -(m<1e9?m:1)}
// pezzi convessi di un ostacolo in coordinate mondo (in cache finché la sagoma non cambia)
function cPieces(o){if(o._cp)return o._cp;const W=(x,y)=>[o.x+x*o.c-y*o.s,o.y+x*o.s+y*o.c];
 return o._cp=o.pr.map(q=>q.k=='c'?{c:1,x:W(q.x,q.y)[0],y:W(q.x,q.y)[1],r:q.a}:{P:q.vs.map(v=>W(v[0],v[1])),g:q.k=='g'})}
// distanza di un punto da un pezzo con la stessa misura di bsd (AGworld.js) · punti del contorno di un pezzo ogni ~6 px
function cBsd(q,x,y){if(q.c)return Math.hypot(x-q.x,y-q.y)-q.r;const P=q.P;
 if(!q.g)return cPtIn(P,x,y)?-cEdgeD(P,x,y):cEdgeD(P,x,y);
 if(!q.N){const n=P.length;let cx=0,cy=0;for(const v of P){cx+=v[0]/n;cy+=v[1]/n}q.N=P.map((v,i)=>{const a=P[(i+n-1)%n];let nx=v[1]-a[1],ny=a[0]-v[0];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;if(nx*(cx-a[0])+ny*(cy-a[1])>0){nx=-nx;ny=-ny}return[nx,ny,nx*a[0]+ny*a[1]]})}
 let d=-1e9;for(const N of q.N){const v=N[0]*x+N[1]*y-N[2];if(v>d)d=v}return d}
function cSamp(q){if(q.S)return q.S;const S=[];if(q.c){for(let i=0;i<24;i++)S.push([q.x+Math.cos(i*TAU/24)*q.r,q.y+Math.sin(i*TAU/24)*q.r])}
 else{const P=q.P;for(let i=0,j=P.length-1;i<P.length;j=i++){const n=Math.max(1,Math.ceil(Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])/6));for(let k=0;k<n;k++)S.push([P[j][0]+(P[i][0]-P[j][0])*k/n,P[j][1]+(P[i][1]-P[j][1])*k/n])}}
 return q.S=S}
// spazio fra due ostacoli (≤ 0: si toccano o si sovrappongono)
function cGap(A,B){if(Math.hypot(A.x-B.x,A.y-B.y)>A.r+B.r+60)return 1e9;let m=1e9;for(const p of cPieces(A))for(const q of cPieces(B)){let d=cPieceD(p,q);
  if((p.g||q.g)&&d>=0&&d<60){for(const v of cSamp(p)){const e=cBsd(q,v[0],v[1]);if(e<d)d=e}for(const v of cSamp(q)){const e=cBsd(p,v[0],v[1]);if(e<d)d=e}}if(d<m)m=d}return m}

// ====================================================================================================
// PARTE 2 — EDIFICI: catalogo delle forme
// Una forma è una lista di PEZZI CONVESSI, lo stesso formato che collisioni, vista, colpi e disegno già capiscono (prim in AGworld.js):
//  ['r',x,y,a,b] rettangolo (centro, mezzi lati) · ['c',x,y,r] cerchio · ['g',[punti]] poligono convesso. Coordinate locali, ingombro w×h centrato in 0,0.
// Ogni voce: fam (L lunghi, C compatti: gli schemi chiedono una famiglia e il motore sceglie una forma del tema che ci stia) · asp [min,max] rapporto lato lungo / corto
// ammesso · min lato minimo · dir: la forma è "orientata" lungo w (se il posto è più alto che largo si costruisce ruotata) · mk(w,h,c) → pezzi (c = generatore casuale)
// Per una forma nuova basta una riga qui (e il suo nome nei pesi dei temi, PARTE 5).
// ====================================================================================================
const dBar=(x1,y1,x2,y2,t)=>{const L=Math.hypot(x2-x1,y2-y1)||1,nx=-(y2-y1)/L*t/2,ny=(x2-x1)/L*t/2;return['g',[[x1+nx,y1+ny],[x2+nx,y2+ny],[x2-nx,y2-ny],[x1-nx,y1-ny]]]};   // barra da un punto all'altro, larga t
// settore di anello (centro, raggi interno ed esterno, angoli) in pezzi convessi da al massimo ~22°
const dArc=(cx,cy,r0,r1,t0,t1)=>{const n=Math.max(1,Math.ceil(Math.abs(t1-t0)/.38)),o=[];for(let k=0;k<n;k++){const a=t0+(t1-t0)*k/n,b=t0+(t1-t0)*(k+1)/n,P=(r,t)=>[cx+Math.cos(t)*r,cy+Math.sin(t)*r];o.push(['g',[P(r1,a),P(r1,b),P(r0,b),P(r0,a)]])}return o};
const CT_FORME={
 rett:     {fam:'LC',asp:[1,12],mk:(w,h)=>[['r',0,0,w/2,h/2]]},
 quad:     {fam:'C',asp:[1,1.25],mk:(w,h)=>{const s=Math.min(w,h)/2;return[['r',0,0,s,s]]}},
 cerchio:  {fam:'C',asp:[1,1.2],mk:(w,h)=>[['c',0,0,Math.min(w,h)/2]]},
 ellisse:  {fam:'L',asp:[1.25,2.3],mk:(w,h)=>[['g',cEll(0,0,w/2,h/2,16)]]},
 esagono:  {fam:'C',asp:[1,1.3],mk:(w,h)=>{const R=Math.min(w/2,h/1.732);return[['g',cEll(0,0,R,R,6,0)]]}},
 ottagono: {fam:'C',asp:[1,1.2],mk:(w,h)=>{const R=Math.min(w,h)/2/.924;return[['g',cEll(0,0,R,R,8,Math.PI/8)]]}},
 triangolo:{fam:'C',asp:[1,1.6],dir:1,mk:(w,h)=>[['g',[[-w/2,h/2],[w/2,h/2],[0,-h/2]]]]},
 trapezio: {fam:'L',asp:[1.2,3],dir:1,mk:(w,h,c)=>{const a=w/2,b=h/2,k=c.rr(.45,.72);return[['g',[[-a,b],[a,b],[a*k,-b],[-a*k,-b]]]]}},
 rombo:    {fam:'C',asp:[1,1.8],mk:(w,h)=>[['g',[[-w/2,0],[0,-h/2],[w/2,0],[0,h/2]]]]},
 smussato: {fam:'LC',asp:[1,3],mk:(w,h,c)=>{const a=w/2,b=h/2,k=Math.min(a,b)*c.rr(.22,.4);return[['g',[[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]]]]}},
 L:        {fam:'LC',asp:[1,2.4],mk:(w,h,c)=>{const a=w/2,b=h/2,tu=w*c.rr(.38,.5),tv=h*c.rr(.38,.5);return[['r',0,b-tv/2,a,tv/2],['r',-a+tu/2,(2-tv)/2,tu/2,(2*b-tv+2)/2]]}},
 T:        {fam:'C',asp:[1,2],mk:(w,h,c)=>{const a=w/2,b=h/2,tu=w*c.rr(.3,.42),tv=h*c.rr(.32,.45);return[['r',0,-b+tv/2,a,tv/2],['r',0,(tv-2)/2,tu/2,(2*b-tv+2)/2]]}},
 U:        {fam:'LC',asp:[1,2.2],min:120,mk:(w,h,c)=>{const a=w/2,b=h/2,tu=Math.min(w*c.rr(.24,.34),(w-40)/2),tv=h*c.rr(.3,.42),y=(2-tv)/2,hh=(2*b-tv+2)/2;return[['r',0,b-tv/2,a,tv/2],['r',-a+tu/2,y,tu/2,hh],['r',a-tu/2,y,tu/2,hh]]}},
 H:        {fam:'C',asp:[1,1.8],min:120,mk:(w,h,c)=>{const a=w/2,b=h/2,tu=Math.min(w*c.rr(.26,.34),(w-40)/2),tv=h*c.rr(.26,.36);return[['r',-a+tu/2,0,tu/2,b],['r',a-tu/2,0,tu/2,b],['r',0,0,a-tu+2,tv/2]]}},
 I:        {fam:'C',asp:[1,1.8],min:120,mk:(w,h,c)=>{const a=w/2,b=h/2,tu=Math.min(w*c.rr(.28,.4),w-80),tv=h*c.rr(.24,.32);return[['r',0,-b+tv/2,a,tv/2],['r',0,b-tv/2,a,tv/2],['r',0,0,tu/2,b-tv+2]]}},
 Z:        {fam:'L',asp:[1.1,2.4],dir:1,min:110,mk:(w,h,c)=>{const a=w/2,b=h/2,tv=h*c.rr(.3,.4),tu=w*c.rr(.24,.34);return[['r',-a*.2,-b+tv/2,a*.8,tv/2],['r',a*.2,b-tv/2,a*.8,tv/2],['r',0,0,tu/2,b-tv+2]]}},
 croce:    {fam:'C',asp:[1,1.4],mk:(w,h,c)=>{const tu=w*c.rr(.3,.4),tv=h*c.rr(.3,.4);return[['r',0,0,w/2,tv/2],['r',0,0,tu/2,h/2]]}},
 X:        {fam:'C',asp:[1,1.3],min:110,mk:(w,h,c)=>{const a=w/2,b=h/2,t=Math.min(w,h)*c.rr(.24,.32),e=t*.36;return[dBar(-a+e,-b+e,a-e,b-e,t),dBar(-a+e,b-e,a-e,-b+e,t)]}},
 Y:        {fam:'C',asp:[1,1.25],min:120,mk:(w,h,c)=>{const t=Math.min(w,h)*c.rr(.24,.3),R=Math.min(w,h)/2*.98-t/2,o=[];
   for(const g of[-Math.PI/2,Math.PI/6,Math.PI*5/6])o.push(dBar(0,0,Math.cos(g)*R,Math.sin(g)*R,t));o.push(['g',cEll(0,0,t*.62,t*.62,6,0)]);return o}},
 stella:   {fam:'C',asp:[1,1.15],min:120,mk:(w,h,c)=>{const n=c.pick([5,6,8]),R=Math.min(w,h)/2*.98,ri=R*c.rr(.4,.5),ph=-Math.PI/2,P=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r],o=[['g',cEll(0,0,ri,ri,n,ph)]];
   for(let i=0;i<n;i++){const t0=ph+i*TAU/n,t1=ph+(i+1)*TAU/n;o.push(['g',[P(ri,t0),P(R,(t0+t1)/2),P(ri,t1)]])}return o}},
 asterisco:{fam:'C',asp:[1,1.2],min:120,mk:(w,h,c)=>{const t=Math.min(w,h)*c.rr(.2,.26),R=Math.min(w,h)/2*.98-t/2,o=[];for(let i=0;i<3;i++){const g=i*Math.PI/3+Math.PI/2;o.push(dBar(-Math.cos(g)*R,-Math.sin(g)*R,Math.cos(g)*R,Math.sin(g)*R,t))}return o}},
 pettine:  {fam:'L',asp:[1.3,3.5],dir:1,min:110,mk:(w,h,c)=>{const a=w/2,b=h/2,ts=h*c.rr(.3,.4),n=clamp(Math.round(w/95),2,6),tw=Math.min(c.rr(48,70),(w-(n-1)*32)/n),o=[['r',0,-b+ts/2,a,ts/2]];
   for(let k=0;k<n;k++){const x=n==1?0:-a+tw/2+k*(w-tw)/(n-1);o.push(['r',x,(ts-2)/2,tw/2,(2*b-ts+2)/2])}return o}},
 gradoni:  {fam:'LC',asp:[1,2],min:120,mk:(w,h)=>{const a=w/2,b=h/2,o=[];for(let i=0;i<3;i++){const u0=-a+i*w/3,v0=b-(i+1)*h/3,v1=b-i*h/3+(i?2:0);o.push(['r',(u0+a)/2,(v0+v1)/2,(a-u0)/2,(v1-v0)/2])}return o}},
 arco:     {fam:'L',asp:[1.3,4],dir:1,min:90,mk:(w,h,c)=>{const a=w/2,b=h/2,t=Math.min(h*c.rr(.5,.65),w*.32);let f=2.6;
   for(;f>.8;f-=.17){const r1=a/Math.sin(f/2);if(r1*(1-Math.cos(f/2))+t*Math.cos(f/2)<=h)break}const r1=a/Math.sin(f/2);return dArc(0,-b+r1,r1-t,r1,-Math.PI/2-f/2,-Math.PI/2+f/2)}},
 anello:   {fam:'C',asp:[1,1.6],min:190,mk:(w,h,c)=>{const a=w/2,b=h/2,t=Math.min(w,h)*c.rr(.22,.28);return[['r',0,-b+t/2,a,t/2],['r',0,b-t/2,a,t/2],['r',-a+t/2,0,t/2,b-t+2],['r',a-t/2,0,t/2,b-t+2]]}},
 anelloTri:{fam:'C',asp:[1,1.5],dir:1,min:220,mk:(w,h,c)=>{const a=w/2,b=h/2,V=[[0,-b],[a,b],[-a,b]],L=[Math.hypot(a,2*b),2*a,Math.hypot(a,2*b)],p=L[0]+L[1]+L[2],
   I=[(V[0][0]*L[1]+V[1][0]*L[2]+V[2][0]*L[0])/p,(V[0][1]*L[1]+V[1][1]*L[2]+V[2][1]*L[0])/p],ri=b-I[1],t=Math.min(ri*.55,Math.min(w,h)*c.rr(.2,.26)),k=1-t/ri,In=V.map(v=>[I[0]+(v[0]-I[0])*k,I[1]+(v[1]-I[1])*k]);
   return[0,1,2].map(i=>{const j=(i+1)%3;return['g',[V[i],V[j],In[j],In[i]]]})}},
 torre:    {fam:'C',asp:[1,1.6],mk:(w,h)=>{const a=w/2,b=h/2;return[['r',0,b*.25,a,b*.75],['c',0,-b*.45,Math.min(a,b)*.55]]}},
 fabbrica: {fam:'L',asp:[1.2,2.2],dir:1,min:110,mk:(w,h)=>{const a=w/2,b=h/2,s=Math.min(a,b)*.3;return[['r',-a*.15,0,a*.85,b],['c',a*.7,-b*.5,s],['c',a*.7,b*.5,s]]}},
 pigreco:  {fam:'C',asp:[1,1.8],min:200,mk:(w,h,c)=>{const a=w/2,b=h/2,tu=w*c.rr(.2,.26),tv=h*c.rr(.26,.34),o=[['r',0,-b+tv/2,a,tv/2],['r',-a+tu/2,(tv-2)/2,tu/2,(2*b-tv+2)/2],['r',a-tu/2,(tv-2)/2,tu/2,(2*b-tv+2)/2]];
   const sw=tu*.6;if(a-tu-sw/2>=34)o.push(['r',0,-b+tv+h*.18,sw/2,h*.18+1]);return o}},
 combo:    {fam:'L',asp:[1.1,2.2],mk:(w,h)=>{const a=w/2,b=h/2;return[['r',-a*.2,0,a*.8,b],['c',a*.45,0,Math.min(b*.85,a*.55)]]}}};
// edificio complesso: una forma base più 1-2 forme agganciate a un lato o a un angolo, un po' sovrapposte (un solo ostacolo)
const CT_CX_BASE=['rett','smussato','L','quad','ottagono','rett','trapezio','esagono','T','cerchio'],CT_CX_ATT=['cerchio','ottagono','rett','esagono','quad','triangolo','rombo','smussato','ellisse','trapezio'];
function ctComplex(w,h,c){const bw=w*c.rr(.62,.8),bh=h*c.rr(.62,.8),bx=(w-bw)/2*c.rr(-1,1),by=(h-bh)/2*c.rr(-1,1),bk=c.pick(CT_CX_BASE),o=dMove(ctPieces(bk,bw,bh,c),bx,by);
 for(let i=0,n=c.ri(1,3);i<n;i++){const k=c.pick(CT_CX_ATT),s=Math.min(w,h)*c.rr(.3,.45),sw=k=='rett'?s*c.rr(1,1.6):s,sh=s,sd=c.ri(0,3),t=c.rr(-.4,.4);
  let x=sd<2?bx+t*bw:bx+(sd==2?-1:1)*(bw/2+sw*.2),y=sd<2?by+(sd==0?-1:1)*(bh/2+sh*.2):by+t*bh;x=clamp(x,-w/2+sw/2,w/2-sw/2);y=clamp(y,-h/2+sh/2,h/2-sh/2);o.push(...dMove(ctPieces(k,sw,sh,c),x,y))}
 return o}
// pezzi di una forma per un ingombro w×h (le forme orientate si costruiscono ruotate se il posto è più alto che largo)
function ctPieces(k,w,h,c){if(k=='cx')return ctComplex(w,h,c);const F=CT_FORME[k]||CT_FORME.rett;if(F.dir&&h>w)return dRot(F.mk(h,w,c));return F.mk(w,h,c)}
const dMove=(D,x,y)=>D.map(d=>d[0]=='g'?['g',d[1].map(p=>[p[0]+x,p[1]+y])]:d[0]=='r'?['r',d[1]+x,d[2]+y,d[3],d[4]]:['c',d[1]+x,d[2]+y,d[3]]);
const dRot=D=>D.map(d=>d[0]=='g'?['g',d[1].map(p=>[-p[1],p[0]])]:d[0]=='r'?['r',-d[2],d[1],d[4],d[3]]:['c',-d[2],d[1],d[3]]);
const dMir=(D,mx,my)=>!mx&&!my?D:D.map(d=>{const f=p=>[mx?-p[0]:p[0],my?-p[1]:p[1]];return d[0]=='g'?['g',d[1].map(f)]:d[0]=='r'?['r',mx?-d[1]:d[1],my?-d[2]:d[2],d[3],d[4]]:['c',mx?-d[1]:d[1],my?-d[2]:d[2],d[3]]});
// pezzi → primitive del gioco, più i due riquadri per le decorazioni dei tetti
function dPrims(D){const pr=D.map(d=>d[0]=='r'?prim('r',d[1],d[2],d[3],d[4]):d[0]=='c'?prim('c',d[1],d[2],d[3]):prim('g',0,0,0,0,0,d[1]));
 const an=[D[0],D[D.length-1]].map(d=>{if(d[0]=='r')return[d[1],d[2],d[3],d[4]];if(d[0]=='c')return[d[1],d[2],d[3]*.7,d[3]*.7];
  const P=d[1];let cx=0,cy=0;for(const p of P){cx+=p[0]/P.length;cy+=p[1]/P.length}const r=cEdgeD(P,cx,cy)*.7;return[cx,cy,r,r]});
 return{pr,an,r:geom(pr,an).r}}

// ====================================================================================================
// PARTE 3 — LOTTI: forme delle impronte dei quartieri
// mk(W,H,c) → {out: contorno (punti locali, centrato in 0,0, dentro W×H), parts: rettangoli [u0,v0,u1,v1] che lo compongono (per lo schema "parti")}
// asp: rapporto lato lungo / corto ammesso. Il lotto riempie la sua cella (o le sue celle) della griglia; dove non la riempie (cerchio, L...) resta un piazzale.
// ====================================================================================================
const lMir=(o,mx,my)=>{if(!mx&&!my)return o;const f=p=>[mx?-p[0]:p[0],my?-p[1]:p[1]];o.out=o.out.map(f);if(mx||my)o.out.reverse();
 o.parts=o.parts.map(r=>{const a=f([r[0],r[1]]),b=f([r[2],r[3]]);return[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]});return o};
const CT_LOTTI={
 rett:       {asp:[1,4],mk:(W,H)=>{const a=W/2,b=H/2;return{out:cRect(-a,-b,a,b),parts:[[-a,-b,a,b]]}}},
 smussato:   {asp:[1,3],mk:(W,H,c)=>{const a=W/2,b=H/2,k=Math.min(a,b)*c.rr(.18,.32),C=[c.R()<.8,c.R()<.6,c.R()<.8,c.R()<.6],P=[];
   if(C[0])P.push([-a,-b+k],[-a+k,-b]);else P.push([-a,-b]);if(C[1])P.push([a-k,-b],[a,-b+k]);else P.push([a,-b]);if(C[2])P.push([a,b-k],[a-k,b]);else P.push([a,b]);if(C[3])P.push([-a+k,b],[-a,b-k]);else P.push([-a,b]);
   return{out:P,parts:[[-a,-b,a,b]]}}},
 L:          {min:300,asp:[1,2],mk:(W,H,c)=>{const a=W/2,b=H/2,nu=W*c.rr(.35,.5),nv=H*c.rr(.35,.5);return lMir({out:[[-a,-b],[a,-b],[a,b-nv],[a-nu,b-nv],[a-nu,b],[-a,b]],parts:[[-a,-b,a,b-nv],[-a,b-nv,a-nu,b]]},c.R()<.5,c.R()<.5)}},
 T:          {min:340,asp:[1,2],mk:(W,H,c)=>{const a=W/2,b=H/2,nu=W*c.rr(.25,.34),nv=H*c.rr(.35,.5);return lMir({out:[[-a,-b],[a,-b],[a,b-nv],[a-nu,b-nv],[a-nu,b],[-a+nu,b],[-a+nu,b-nv],[-a,b-nv]],parts:[[-a,-b,a,b-nv],[-a+nu,b-nv,a-nu,b]]},false,c.R()<.5)}},
 U:          {min:340,asp:[1,2],mk:(W,H,c)=>{const a=W/2,b=H/2,cu=W*c.rr(.16,.24),nv=H*c.rr(.35,.5);return lMir({out:[[-a,-b],[a,-b],[a,b],[cu,b],[cu,b-nv],[-cu,b-nv],[-cu,b],[-a,b]],parts:[[-a,-b,a,b-nv],[-a,b-nv,-cu,b],[cu,b-nv,a,b]]},false,c.R()<.5)}},
 croce:      {min:360,asp:[1,1.5],mk:(W,H,c)=>{const a=W/2,b=H/2,nu=W*c.rr(.2,.3),nv=H*c.rr(.2,.3);return{out:[[-a+nu,-b],[a-nu,-b],[a-nu,-b+nv],[a,-b+nv],[a,b-nv],[a-nu,b-nv],[a-nu,b],[-a+nu,b],[-a+nu,b-nv],[-a,b-nv],[-a,-b+nv],[-a+nu,-b+nv]],
   parts:[[-a,-b+nv,a,b-nv],[-a+nu,-b,a-nu,-b+nv],[-a+nu,b-nv,a-nu,b]]}}},
 cerchio:    {min:200,asp:[1,1.3],mk:(W,H)=>({out:cEll(0,0,W/2,H/2,28),parts:[]})},
 tondo:      {min:CT_TONDO_MIN,asp:[1,1.9],mk:(W,H)=>{const r=Math.min(W,H)/2;return{out:cEll(0,0,r,r,40),parts:[]}}},   // cerchio inscritto nella cella (anche allungata): la strada perimetrale gli gira attorno
 semicerchio:{min:220,asp:[1.3,2.4],mk:(W,H,c)=>{const a=W/2,b=H/2,P=[];for(let i=0;i<=16;i++){const t=Math.PI+i/16*Math.PI;P.push([Math.cos(t)*a,b+Math.sin(t)*2*b])}return lMir({out:P,parts:[]},false,c.R()<.5)}},
 quarto:     {min:260,asp:[1,1.4],mk:(W,H,c)=>{const a=W/2,b=H/2,P=[[-a,b]];for(let i=0;i<=12;i++){const t=i/12*Math.PI/2;P.push([-a+Math.cos(t)*W,b-Math.sin(t)*H])}return lMir({out:P,parts:[]},c.R()<.5,c.R()<.5)}},
 esagono:    {min:240,asp:[1,1.4],mk:(W,H)=>{const a=W/2,b=H/2;return{out:[[-a,0],[-a/2,-b],[a/2,-b],[a,0],[a/2,b],[-a/2,b]],parts:[]}}},
 ottagono:   {min:220,asp:[1,1.4],mk:(W,H)=>{const a=W/2,b=H/2,k=Math.min(a,b)*.58;return{out:[[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]],parts:[]}}},
 trapezio:   {min:260,asp:[1.2,2.6],mk:(W,H,c)=>{const a=W/2,b=H/2,k=c.rr(.5,.75);return lMir({out:[[-a,b],[-a*k,-b],[a*k,-b],[a,b]],parts:[]},false,c.R()<.5)}},
 triangolo:  {min:320,asp:[1,1.6],mk:(W,H,c)=>{const a=W/2,b=H/2;return lMir({out:[[-a,b],[0,-b],[a,b]],parts:[]},false,c.R()<.5)}}};

// ====================================================================================================
// PARTE 4 — SCHEMI: come si dispongono gli edifici in un lotto
// Uno schema riceve l'area utile del lotto (w ≥ h: il motore gira lo schema se il lotto è più alto che largo) e mette i POSTI con il kit K:
//  K.b(u,v,w,h,a,f,o)   edificio del catalogo: f = famiglia ('L' lunghi, 'C' compatti, 'A' qualsiasi), nome di una forma, o 'cx' (complesso)
//                        o: {mx,my specchiati, g gruppo di fusione (gli edifici dello stesso gruppo si toccano), big (forma grande del tema)}
//  K.bar(x1,y1,x2,y2,t,o) barra fra due punti · K.poly(punti,o) poligono convesso · K.arc(cx,cy,r0,r1,t0,t1,o) settore d'anello
//  K.sp(u,v,w,h,a,forma,o) edificio speciale (cont, silo, tank, stack, crane, ship, cruiser, radar, hatch, plat) · K.tree · K.rock · K.flat(superficie dipinta)
//  K.fit(L,t,g) → {n, b, at(k)}: n pezzi lunghi circa t lungo L con vicolo g · K.AL vicolo con margine · K.c generatore casuale
// (lotti: min = lato corto minimo perché la forma abbia senso; sotto si usa una forma più semplice)
// Ogni voce: sh forme di lotto adatte ('*' tutte, '#' solo rettangolari) · min [w,h] area utile minima · f(K).
// Lo spazio fra edifici separati è sempre almeno un vicolo: quello che lo schema non garantisce lo sistema il motore (avvicina, rimpicciolisce o toglie).
// ====================================================================================================
const SQ='rett smussato',SQR='rett smussato cerchio ottagono esagono croce',RAD='cerchio ottagono esagono rett smussato croce tondo',ANY='*';
const skRing=(K,d,g,park)=>{const{w,h}=K;K.b(0,-h/2+d/2,w,d,0,'rett',{g});K.b(0,h/2-d/2,w,d,0,'rett',{g});K.b(-w/2+d/2,0,d,h-2*d+4,0,'rett',{g});K.b(w/2-d/2,0,d,h-2*d+4,0,'rett',{g});
 if(park){const iw=w-2*d-2*K.AL,ih=h-2*d-2*K.AL;if(iw>=70&&ih>=70)skGarden(K,0,0,iw,ih)}};
const skGarden=(K,u,v,w,h)=>{K.flat({k:'park',x:u,y:v,w,h,a:0,s:K.c.ri(0,1e6)});for(let i=0,n=K.c.ri(1,Math.max(1,Math.round(w*h/9000)));i<n;i++)K.tree(u+K.c.rr(-.38,.38)*w,v+K.c.rr(-.38,.38)*h,K.c.rr(11,18))};
const skCorners=(K,s,f)=>{const{w,h}=K;if(s<64)return;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])K.b(a*(w/2-s/2),b*(h/2-s/2),s,s,0,f||'C')};
const CT_SCHEMI={
 // ----- corti -----
 corte:      {sh:SQ+' ottagono',min:[200,200],f:K=>{const{w,h,AL,c}=K,d=clamp(h*c.rr(.2,.28),64,120);
   for(const sv of[-1,1]){const F=K.fit(w,c.rr(110,210),AL);for(let k=0;k<F.n;k++)K.b(F.at(k),sv*(h/2-d/2),F.b,d,0,'L')}
   const sp=h-2*d-2*AL;if(sp>=64){const F=K.fit(sp,c.rr(90,170),AL);for(let k=0;k<F.n;k++)for(const su of[-1,1])K.b(su*(w/2-d/2),F.at(k),d,F.b,0,'L')}
   const iw=w-2*d-2*AL,ih=h-2*d-2*AL;if(iw>=70&&ih>=70)skGarden(K,0,0,iw,ih)}},
 corteFusa:  {sh:SQ,min:[220,200],max:[760,600],f:K=>skRing(K,clamp(K.h*K.c.rr(.18,.26),64,110),1,1)},
 corteDoppia:{sh:SQ,min:[460,460],f:K=>{const{w,h,AL,c}=K,d=clamp(h*.15,64,96);skRing(K,d,1,0);const o=d+AL*1.5,w2=w-2*o,h2=h-2*o,d2=clamp(h2*.24,64,90);
   if(h2>=2*d2+60){const K2=Object.assign({},K,{w:w2,h:h2});skRing(K2,d2,2,1)}else K.b(0,0,w2-2*AL,h2-2*AL,0,'C')}},
 quattroL:   {sh:SQ,min:[260,240],max:[720,620],f:K=>{const{w,h,AL}=K,qw=(w-AL)/2,qh=(h-AL)/2;for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]])K.b(sx*(w/2-qw/2),sy*(h/2-qh/2),qw,qh,0,'L',{mx:sx>0,my:sy<0})}},
 quattroC:   {sh:SQ,min:[460,440],max:[760,700],f:K=>{const{w,h,AL,c}=K,dt=clamp(Math.min(w,h)*.28,110,160),lu=w-2*dt-2*AL,lv=h-2*dt-2*AL;if(lu<120||lv<120)return;
   K.b(0,-h/2+dt/2,lu,dt,0,'U',{my:true});K.b(0,h/2-dt/2,lu,dt,0,'U');K.b(-w/2+dt/2,0,lv,dt,Math.PI/2,'U');K.b(w/2-dt/2,0,lv,dt,-Math.PI/2,'U');
   const s=Math.min(lu,lv)-2*AL;if(s>=64)K.b(0,0,s,s,0,c.pick(['rombo','quad','ottagono','cerchio']))}},
 corteTri:   {sh:'triangolo rett esagono',min:[300,260],max:[700,600],asp:1.6,f:K=>{const{w,h,AL,c}=K,V=[[0,-h/2],[w/2,h/2],[-w/2,h/2]],d=clamp(Math.min(w,h)*.18,64,110),cx=0,cy=h/6;
   for(let i=0;i<3;i++){const A=V[i],B=V[(i+1)%3],L=Math.hypot(B[0]-A[0],B[1]-A[1]),tr=d*1.25+AL,ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L;let nx=-uy,ny=ux;const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
    if((cx-mx)*nx+(cy-my)*ny<0){nx=-nx;ny=-ny}if(L-2*tr<90)continue;K.b(mx+nx*d/2,my+ny*d/2,L-2*tr,d,Math.atan2(uy,ux),'L')}
   if(Math.min(w,h)>=380)K.b(0,h/8,Math.min(w,h)*.22,Math.min(w,h)*.22,0,'C')}},
 diamanti:   {sh:SQR,min:[380,340],max:[760,720],f:K=>{const{w,h,AL,c}=K,V=[[0,-h/2],[w/2,0],[0,h/2],[-w/2,0]],d=clamp(Math.min(w,h)*.16,64,100);
   for(let i=0;i<4;i++){const A=V[i],B=V[(i+1)%4],L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L;let nx=-uy,ny=ux;const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
    if(mx*nx+my*ny>0){nx=-nx;ny=-ny}K.b(mx+nx*d*.72,my+ny*d*.72,L-d*.9,d,Math.atan2(uy,ux),'rett',{g:1})}
   const s=Math.min(w,h)*.5-d*2.2-AL*2;if(s>=64)K.b(0,0,s,s,0,c.pick(['rombo','quad','cerchio','ottagono']))}},
 corti:      {sh:SQ,min:[400,190],f:K=>{const{w,h,AL,c}=K,cs=c.rr(190,250),X=K.fit(w,cs,AL),Y=K.fit(h,cs,AL);
   for(let i=0;i<X.n;i++)for(let j=0;j<Y.n;j++){if(c.R()<CT_SALTA)continue;const bw=X.b,bh=Y.b;K.b(X.at(i),Y.at(j),bw,bh,0,Math.min(bw,bh)>=190?'anello':'C')}}},
 // ----- a file -----
 file:       {sh:ANY,min:[200,64],f:K=>{const{h,AL,c}=K,d=c.rr(64,110),Y=K.fit(h,d,AL*1.3);
   for(let j=0;j<Y.n;j++){const v=Y.at(j);for(const s of K.spans(v-Y.b/2,v+Y.b/2)){const L=s[1]-s[0],m=(s[0]+s[1])/2;if(L<80)continue;
    if(c.R()<.4)K.b(m,v,L*c.rr(.78,1),Y.b,0,'L');else{const X=K.fit(L,c.rr(140,260),AL);for(let i=0;i<X.n;i++)K.b(m+X.at(i),v,X.b,Y.b,0,'L')}}}}},
 sfalsate:   {sh:ANY,min:[260,150],f:K=>{const{h,AL,c}=K,d=c.rr(64,96),Y=K.fit(h,d,AL*1.2),L=c.rr(120,220),p=L+AL+6,an=c.rr(-.12,.12);
   for(let j=0;j<Y.n;j++){const v=Y.at(j);for(const s of K.spans(v-Y.b/2-8,v+Y.b/2+8)){const off=(j%2?p/2:0)+((s[1]-s[0])%p)/2;
    for(let u=s[0]+off-p;u<s[1];u+=p){const u0=Math.max(s[0]+4,u),u1=Math.min(s[1]-4,u+L);if(u1-u0<80)continue;K.b((u0+u1)/2,v,u1-u0,Y.b,an,'L')}}}}},
 pettine:    {sh:SQ,min:[260,200],f:K=>{const{w,h,AL,c}=K,bw=c.rr(56,84),X=K.fit(w,bw,AL),h1=h*c.rr(.38,.46);
   for(let i=0;i<X.n;i++){K.b(X.at(i),-h/2+h1/2,X.b,h1,0,'L');const h2=h*c.rr(.3,.5)-AL/2;if(h2>=64)K.b(X.at(i),h/2-h2/2,X.b,h2,0,'L')}}},
 doppioPettine:{sh:SQ,min:[300,280],max:[900,600],f:K=>{const{w,h,AL,c}=K,hh=h*c.rr(.32,.4);K.b(0,-h/2+hh/2,w,hh,0,'pettine');K.b(0,h/2-hh/2,w,hh,0,'pettine',{my:true});
   const g=h-2*hh;if(g>=AL*2.5)for(let u=-w/2+40;u<w/2-30;u+=c.rr(60,90))K.tree(u,c.rr(-g*.15,g*.15),Math.min(16,g/2-14))}},
 scaletta:   {sh:SQ,min:[300,190],f:K=>{const{w,h,AL,c}=K,r=h>=330?(h>=500?3:2):1,rh=(h-(r-1)*AL)/r,L=c.rr(150,230),p=L+AL;
   for(let j=0;j<r;j++){const v=-h/2+rh/2+j*(rh+AL),off=j%2?p/2:0;for(let u=-w/2+L/2+off;u<=w/2-L/2+1;u+=p)K.b(u,v,L,rh,0,'L',{mx:(j%2)==1,my:c.R()<.5})}}},
 pila:       {sh:ANY,min:[220,180],f:K=>{const{h,AL,c}=K,Y=K.fit(h,c.rr(58,80),AL);for(let j=0;j<Y.n;j++){const v=Y.at(j),S=K.spans(v-Y.b/2,v+Y.b/2).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];
   if(!S||S[1]-S[0]<80)continue;const W=S[1]-S[0],L=W*c.rr(.45,.95);K.b((S[0]+S[1])/2+c.rr(-1,1)*(W-L)/2,v,L,Y.b,0,'rett')}}},
 diagonali:  {sh:SQ+' esagono ottagono',min:[300,260],f:K=>{const{w,h,AL,c}=K,d=c.rr(64,96),st=(d+AL*1.4)*Math.SQRT2,e=d*.75,W2=w/2-e,H2=h/2-e,sg=c.R()<.5?1:-1;
   for(let s=-(W2+H2);s<=W2+H2;s+=st){const u0=Math.max(-W2,s-H2),u1=Math.min(W2,s+H2),L=(u1-u0)*Math.SQRT2;if(L<110)continue;const u=(u0+u1)/2,v=(s-u)*sg;
    if(L>360){const L2=(L-AL)/2,dx=(L2+AL)/2/Math.SQRT2;for(const k of[-1,1])K.b(u+k*dx,v-k*dx*sg,L2,d,-Math.PI/4*sg,'L')}else K.b(u,v,L,d,-Math.PI/4*sg,'L')}}},
 chevron:    {sh:SQ,min:[300,240],f:K=>{const{w,h,AL,c}=K,t=c.rr(52,70),hw=c.rr(90,140),dl=hw*c.rr(.45,.65),rh=dl+t,Y=K.fit(h,rh,AL*1.3);let g=1;
   for(let j=0;j<Y.n;j++){const v0=Y.at(j),X=K.fit(w,2*hw,AL+10);for(let i=0;i<X.n;i++){const x=X.at(i),hb=X.b/2,a=[x-hb+t/2,v0-dl/2],m=[x,v0+dl/2],b=[x+hb-t/2,v0-dl/2];g++;K.bar(a[0],a[1],m[0],m[1],t,{g});K.bar(m[0],m[1],b[0],b[1],t,{g})}}}},
 barre:      {sh:SQ,min:[260,260],max:[760,560],f:K=>{const{w,h,AL,c}=K,d=clamp(h*.2,60,96);if(h<3*d+2*AL)return;const L=w*c.rr(.8,.95),cu=c.rr(-.25,.25)*w*.5;
   for(const v of[-h/2+d/2,0,h/2-d/2])K.b(0,v,L,d,0,'rett',{g:1});K.b(cu,0,d*.8,h-d,0,'rett',{g:1})}},
 // ----- radiali -----
 raggiera:   {sh:RAD,min:[320,320],max:[900,900],asp:1.35,f:K=>{const{w,h,AL,c}=K,R=h/2,rc=R*c.rr(.24,.3),d=c.rr(56,78),r0=rc+AL+6,r1=R*.97,n=clamp(Math.floor(TAU*r0/(d+AL+4)),5,10),ph=c.R()*TAU;
   K.b(0,0,2*rc,2*rc,0,c.pick(['cerchio','ottagono','esagono']));for(let k=0;k<n;k++){const t=ph+k*TAU/n,r=(r0+r1)/2;K.b(Math.cos(t)*r,Math.sin(t)*r,r1-r0,d,t,'rett')}}},
 semicerchio:{sh:SQ+' semicerchio',min:[320,220],max:[820,520],f:K=>{const{w,h,AL,c}=K,R=Math.min(w/2,h)*.97,cx=0,cy=h/2,r0=R*c.rr(.56,.66),k=c.ri(3,5),ga=(AL+4)/((r0+R)/2),sp=(Math.PI-ga*(k-1))/k;
   for(let i=0;i<k;i++){const t0=Math.PI+i*(sp+ga);K.arc(cx,cy,r0,R,t0,t0+sp)}K.flat({k:'circ',t:2,x:0,y:h/2-r0*.42,r:r0*.4})}},
 ventaglio:  {sh:SQ+' semicerchio trapezio',min:[340,240],max:[820,520],f:K=>{const{w,h,AL,c}=K,R=Math.min(h,w/2)*.97,d=c.rr(58,74),r0=R*.34,n=clamp(Math.floor((Math.PI-.7)*r0/(d+AL+6))+1,3,8),st=(Math.PI-.7)/(n-1),r1=R;if(r1-r0<90)return;
   for(let k=0;k<n;k++){const t=Math.PI+.35+k*st,r=(r0+r1)/2;K.b(Math.cos(t)*r,h/2+Math.sin(t)*r,r1-r0,d,t,'rett')}K.flat({k:'circ',t:2,x:0,y:h/2-r0*.45,r:r0*.42})}},
 cerchi:     {sh:'tondo cerchio',min:[440,440],nogira:1,f:K=>{const{w,h,AL,c}=K,R=Math.min(w,h)/2-4,RW=c.rr(CT_CERCHI_STRADA[0],CT_CERCHI_STRADA[1]),CH=RW/2+15+8,two=R>=CT_CERCHI[0],ph=c.R()*TAU,ns=R>450?c.ri(4,6):c.ri(3,4),SP=Array.from({length:ns},(_,i)=>ph+i*TAU/ns);   // lotto tondo: nucleo, 1-2 strade concentriche e anelli di edifici, raggi fino alla strada attorno al lotto
   const circ=r=>{const n=Math.max(16,Math.round(TAU*r/30));return Array.from({length:n+1},(_,i)=>[Math.cos(i/n*TAU)*r,Math.sin(i/n*TAU)*r])};
   const rc=two?R*c.rr(.17,.22):R*c.rr(.26,.32),q1=rc+CH+6;let q2=0,b1=[q1+CH,R];
   if(two){const d2=c.rr(70,Math.max(72,R*.26));q2=R-d2-CH;if(q2-CH-(q1+CH)>=60)b1=[q1+CH,q2-CH];else q2=0}
   K.road(circ(q1),RW);if(q2)K.road(circ(q2),RW);
   const end=R+4+(K.mo||0)+30,n1=q2?c.ri(2,4):ns,ph1=c.R()*TAU,SP1=q2?Array.from({length:n1},(_,i)=>ph1+i*TAU/n1):SP,ray=(t,r0,r1)=>K.road([[Math.cos(t)*r0,Math.sin(t)*r0],[Math.cos(t)*r1,Math.sin(t)*r1]],RW);
   if(q2){for(const t of SP1)ray(t,q1,q2);for(const t of SP)ray(t,q2,end)}else for(const t of SP)ray(t,q1,end);   // raggi: pochi fra i due anelli, di più dall'anello esterno alla strada attorno al lotto
   // un livello di edifici fra i raggi: archi, blocchi radiali o torri (varia da livello a livello) · se è molto largo diventa due anelli di edifici con un vicolo in mezzo
   const band=(a,b,SP)=>{const ns=SP.length;if(b-a<52)return;if(b-a>150){const m=(a+b)/2;band(a,m-AL/2-6,SP);band(m+AL/2+6,b,SP);return}const rm=(a+b)/2,mode=c.pick(b-a>=110?['archi','archi','blocchi','torri','torri']:['archi','torri','torri']),g=c.ri(1,1e6);
    for(let i=0;i<ns;i++){const s0=SP[i]+(CH+AL/2)/a,s1=SP[i]+TAU/ns-(CH+AL/2)/a,sp=s1-s0;if(sp<=.05)continue;
     if(mode=='archi'){const m=c.ri(1,3),ga=(AL+6)/rm,st=(sp-ga*(m-1))/m;if(st*rm<50){K.arc(0,0,a,b,s0,s1,{g:g+i});continue}for(let k=0;k<m;k++){const t0=s0+k*(st+ga);K.arc(0,0,a,b,t0,t0+st,{g:g+i*9+k})}}
     else if(mode=='blocchi'){const d0=c.rr(60,90);let n=Math.max(1,Math.round(sp*rm/(d0+AL+6)));while(n>1&&sp*a/n-AL-6<52)n--;const d=Math.min(d0,sp*a/n-AL-6);for(let k=0;k<n;k++){const t=s0+(k+.5)*sp/n;K.b(Math.cos(t)*rm,Math.sin(t)*rm,b-a,Math.max(52,d),t,c.pick(['rett','smussato','smussato']),{g:1})}}
     else{const z=(b-a)*c.rr(.8,.95);let n=Math.max(1,Math.round(sp*rm/(z+AL+8)));while(n>1&&sp*a/n-AL-8<52)n--;const zt=Math.max(52,Math.min(z,sp*a/n-AL-8)),F=c.pick([['quad','smussato'],['ottagono','cerchio','esagono'],['croce','T','H','quad'],['quad','ottagono','croce','smussato','cerchio']]);   // torri della stessa famiglia lungo tutto il livello
      for(let k=0;k<n;k++){const t=s0+(k+.5)*sp/n;K.b(Math.cos(t)*rm,Math.sin(t)*rm,z,zt*c.rr(.9,1),t,c.pick(F),{g:1})}}}};
   band(b1[0],b1[1],SP1);if(q2)band(q2+CH,R,SP);
   // nucleo: un edificio rotondo o complesso, oppure una piazzetta con alberi
   const cr=rc-4;if(c.R()<.75&&cr>=34)K.b(0,0,2*cr,2*cr,c.R()*TAU,c.pick(['cerchio','ottagono','esagono','cx','croce','stella']));
   else{K.flat({k:'circ',t:2,x:0,y:0,r:cr});for(let k=0,n=Math.max(4,Math.round(cr/12));k<n;k++){const t=k/n*TAU;K.tree(Math.cos(t)*cr*.7,Math.sin(t)*cr*.7,c.rr(9,13))}}}},
 anelli:     {sh:RAD,min:[340,340],max:[900,900],asp:1.3,f:K=>{const{h,AL,c}=K,R=h/2,rc=R*c.rr(.18,.24),d=c.rr(58,74),r1=R*.99,r0=r1-d,q1=r0-AL*1.4,q0=q1-d,ph=c.R()*TAU;
   const ring=(a,b,k,p)=>{const ga=(AL+6)/((a+b)/2),sp=(TAU-ga*k)/k;for(let i=0;i<k;i++){const t0=p+i*(sp+ga);K.arc(0,0,a,b,t0,t0+sp)}};
   ring(r0,r1,c.ri(3,6),ph);if(q0>rc+AL*1.4+10)ring(q0,q1,c.ri(2,4),ph+.4);if(rc>=32)K.b(0,0,2*rc,2*rc,0,'cerchio')}},
 girandola:  {sh:SQR,min:[300,300],max:[700,700],asp:1.3,f:K=>{const{w,h,AL}=K,s=(Math.min(w,h)-AL)/2,o=(s+AL)/2;for(let k=0;k<4;k++){const t=k*Math.PI/2,c=Math.cos(t),sn=Math.sin(t);K.b(o*c-o*sn,o*sn+o*c,s,s,t,'L')}}},
 girandolaCurva:{sh:RAD,min:[340,340],max:[760,760],asp:1.3,f:K=>{const{h,AL,c}=K,R=h/2,d=c.rr(58,74),rm=R*.56;for(let k=0;k<4;k++){const t=k*Math.PI/2,ox=Math.cos(t+Math.PI*.75)*R*.4,oy=Math.sin(t+Math.PI*.75)*R*.4;
   K.arc(ox,oy,rm-d/2,rm+d/2,t-.2,t+Math.PI/2-.15)}}},
 mezzalune:  {sh:RAD+' semicerchio',min:[340,300],max:[760,700],f:K=>{const{h,AL,c}=K,R=h/2,d=c.rr(56,76),cx=R*.12,s=c.R()<.5?0:Math.PI;
   K.arc(cx,0,R*.98-d,R*.98,s+Math.PI/2+.3,s+Math.PI*1.5-.3);const q1=R*.98-d-AL*1.4;if(q1-d>40)K.arc(cx,0,q1-d,q1,s+Math.PI/2+.6,s+Math.PI*1.5-.6)}},
 mezzaRaggiera:{sh:SQ+' semicerchio',min:[340,220],max:[820,520],f:K=>{const{w,h,AL,c}=K,R=Math.min(h,w/2)*.97,rc=R*.2,d=c.rr(58,72),r0=rc*2+AL,n=clamp(Math.floor((Math.PI-.5)*r0/(d+AL+6))+1,3,8),st=(Math.PI-.5)/(n-1),r1=R;
   K.b(0,h/2-rc,2*rc,2*rc,0,'cerchio');if(r1-r0<90)return;for(let k=0;k<n;k++){const t=Math.PI+.25+k*st,r=(r0+r1)/2;K.b(Math.cos(t)*r,h/2+Math.sin(t)*r,r1-r0,d,t,'rett')}}},
 // ----- monumentali: un edificio dominante -----
 stella:     {sh:RAD,min:[260,260],max:[620,600],f:K=>{const{w,h,c}=K,s=Math.min(w,h)*c.rr(.8,.92);K.b(0,0,s,s,0,'stella');skCorners(K,Math.min(w,h)*.17)}},
 X:          {sh:SQR,min:[240,240],max:[620,580],f:K=>{const{w,h,c}=K;K.b(0,0,Math.min(w,h*1.2)*c.rr(.85,.95),h*c.rr(.85,.95),0,'X')}},
 Y:          {sh:RAD+' triangolo',min:[260,260],max:[620,600],f:K=>{const{w,h,c}=K,s=Math.min(w,h)*c.rr(.8,.92);K.b(0,0,s,s,0,'Y');skCorners(K,Math.min(w,h)*.16,'L')}},
 I:          {sh:SQ,min:[300,220],max:[700,560],f:K=>{const{w,h,AL,c}=K,iw=Math.min(w*.6,h*1.4);K.b(0,0,iw,h*.9,0,'I');const sw=(w-iw)/2-AL;if(sw>=64)for(const s of[-1,1])K.b(s*(w/2-sw/2),0,sw,h*c.rr(.5,.85),0,'L')}},
 pigreco:    {sh:SQ,min:[300,240],max:[700,560],f:K=>{const{w,h,AL,c}=K,iw=Math.min(w*.8,h*1.6);K.b(0,0,iw,h*.92,0,'pigreco',{my:c.R()<.5});const sw=(w-iw)/2-AL;if(sw>=64)for(const s of[-1,1])K.b(s*(w/2-sw/2),0,sw,h*.6,0,'C')}},
 Ublocco:    {sh:SQ,min:[300,240],max:[680,560],f:K=>{const{w,h,AL,c}=K,my=c.R()<.5;K.b(0,0,w*.95,h*.95,0,'U',{my});const bw=w*.95*.32-2*AL,bh=h*.95*.5-AL;if(bw>=64&&bh>=64)K.b(0,(my?1:-1)*(h*.95/2-bh/2-2),bw,bh,0,'C')}},
 Z:          {sh:SQ+' trapezio',min:[280,220],max:[680,560],f:K=>{const{w,h,c}=K;K.b(0,0,w*c.rr(.82,.95),h*c.rr(.85,.95),0,'Z',{mx:c.R()<.5})}},
 triangoli:  {sh:SQ+' trapezio triangolo',min:[360,240],max:[900,520],f:K=>{const{w,h,AL}=K,B=w/4,dx=(AL+6)*Math.hypot(B,h)/h,b2=h/2;K.poly([[-B,b2],[B,b2],[0,-b2]]);
   if(w/2-B>dx+70){K.poly([[-w/2,-b2],[-dx,-b2],[-B-dx,b2]]);K.poly([[w/2,-b2],[B+dx,b2],[dx,-b2]])}}},
 asterisco:  {sh:RAD,min:[260,260],max:[620,600],f:K=>{const{w,h,c}=K,s=Math.min(w,h)*c.rr(.82,.94);K.b(0,0,s,s,0,'asterisco');skCorners(K,Math.min(w,h)*.15)}},
 // ----- griglie e gruppi -----
 griglia:    {sh:ANY,min:[180,150],f:K=>{const{h,AL,c}=K,cw=c.rr(90,170),Y=K.fit(h,c.rr(90,170),AL);
   for(let j=0;j<Y.n;j++){const v=Y.at(j);for(const s of K.spans(v-Y.b/2,v+Y.b/2)){const L=s[1]-s[0],m=(s[0]+s[1])/2;if(L<64)continue;const X=K.fit(L,cw,AL);for(let i=0;i<X.n;i++)if(c.R()>=CT_SALTA)K.b(m+X.at(i),v,X.b,Y.b,0,'A')}}}},
 alternata:  {sh:ANY,min:[260,240],f:K=>{const{h,AL,c}=K,cs=c.rr(130,190),Y=K.fit(h,cs,AL),k=c.rr(.4,.55);
   for(let j=0;j<Y.n;j++){const v=Y.at(j);for(const s of K.spans(v-Y.b/2,v+Y.b/2)){const L=s[1]-s[0],m=(s[0]+s[1])/2;if(L<64)continue;const X=K.fit(L,cs,AL);
    for(let i=0;i<X.n;i++){if(c.R()<CT_SALTA)continue;const hz=(i+j)%2==0,q=b=>Math.min(b,Math.max(62,b*k));K.b(m+X.at(i),v,hz?X.b:q(X.b),hz?q(Y.b):Y.b,0,'L')}}}}},
 nidoApe:    {sh:ANY,min:[260,240],f:K=>{const{w,h,AL,c}=K,R=c.rr(55,85),f=(1.732*R+AL+4)/(1.732*R),dx=1.5*R*f,dy=1.732*R*f;
   for(let i=0,u=-w/2+R;u+R<=w/2+.1;i++,u+=dx)for(let v=-h/2+.866*R+(i%2?dy/2:0);v+.866*R<=h/2+.1;v+=dy)if((K.rect||K.inQ(u,v,R*.95))&&c.R()>=CT_SALTA)K.b(u,v,2*R,1.732*R,0,'esagono')}},
 quattroAngoli:{sh:SQR,min:[300,300],max:[700,700],f:K=>{const{w,h,AL,c}=K,q=Math.min(w,h)*c.rr(.3,.36);skCorners(K,q,'C');const cq=Math.min(w,h)-2*q-2*AL;if(cq>=64)K.b(0,0,cq,cq,0,'cerchio');else if(Math.min(w,h)>=300)K.flat({k:'circ',t:2,x:0,y:0,r:Math.min(w,h)*.16})}},
 cluster:    {sh:ANY,min:[200,180],f:K=>{const{w,h,AL,c}=K,N=clamp(Math.round(w*h/24000),4,14),P=[];
   for(let t=0;t<70&&P.length<N;t++){const bw=c.rr(70,150),bh=c.rr(64,130),a=c.pick([0,Math.PI/2,c.rr(-.45,.45)]),r=Math.hypot(bw,bh)/2,u=c.rr(-w/2+r*.7,w/2-r*.7),v=c.rr(-h/2+r*.7,h/2-r*.7);
    if((K.rect||K.inQ(u,v,r*.85))&&P.every(q=>Math.hypot(q[0]-u,q[1]-v)>(q[2]+r)*.82+AL)){P.push([u,v,r]);K.b(u,v,bw,bh,a,'A')}}}},
 satelliti:  {sh:ANY,min:[260,220],f:K=>{const{w,h,AL,c}=K,bw=w*c.rr(.38,.55),bh=h*c.rr(.38,.55),bu=c.rr(-.15,.15)*w,bv=c.rr(-.15,.15)*h,R0=Math.hypot(bw,bh)/2;   // un edificio grande e tanti piccoli attorno
   K.b(bu,bv,bw,bh,0,'A',{big:1});const P=[[bu,bv,R0]],N=clamp(Math.round(w*h/18000),5,16);
   for(let t=0;t<120&&P.length<=N;t++){const sw=c.rr(60,120),sh=c.rr(60,110),a=c.pick([0,0,Math.PI/2,c.rr(-.5,.5)]),r=Math.hypot(sw,sh)/2,u=c.rr(-w/2+r*.7,w/2-r*.7),v=c.rr(-h/2+r*.7,h/2-r*.7);
    if((K.rect||K.inQ(u,v,r*.85))&&Math.abs(u)<=w/2-r*.7&&P.every(q=>Math.hypot(q[0]-u,q[1]-v)>(q[2]+r)*.8+AL)){P.push([u,v,r]);K.b(u,v,sw,sh,a,'A')}}}},
 cLibero:    {sh:SQ,min:[300,160],max:[900,420],f:K=>{const{w,h,AL,c}=K,X=K.fit(w,c.rr(150,240),AL+10);for(let i=0;i<X.n;i++)K.b(X.at(i),c.rr(-.1,.1)*h,X.b,h*c.rr(.7,.95),c.R()<.5?0:Math.PI,c.pick(['U','U','L','T']))}},
 perimetro:  {sh:ANY,min:[220,200],f:K=>{const{w,h,AL,c}=K,P=K.inner,n=P.length,d=c.rr(64,96),mo=K.mo||0,rad=Math.min(w,h)/2,ri=rad-d-AL-4;
   const mid=()=>{if(ri>=64&&K.inQ(0,0,ri)){if(c.R()<.55)K.b(0,0,ri*1.3,ri*1.3,0,'C',{big:1});else skGarden(K,0,0,ri*1.3,ri*1.3)}};
   if(n>=12){const Q=ctInset(P,mo+d/2),S=[];let T=0;for(let i=0;i<Q.length;i++){const A=Q[i],B=Q[(i+1)%Q.length],l=Math.hypot(B[0]-A[0],B[1]-A[1]);S.push([A,B,l,T]);T+=l}   // lotto curvo: edifici lungo il bordo
    const bl=Math.min(c.rr(110,190),rad*.75),m=Math.floor(T/((bl+AL+8)*(1+d/rad*.6)));if(m<3)return;const st=T/m,o=c.R()*st;
    for(let k=0;k<m;k++){const s=(o+k*st)%T,e=S.find(q=>s>=q[3]&&s<q[3]+q[2])||S[0],t=(s-e[3])/e[2],A=e[0],B=e[1];K.b(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,bl,d,Math.atan2(B[1]-A[1],B[0]-A[0]),'L')}
    mid();return}
   mid();for(let i=0;i<n;i++){const A=P[i],B=P[(i+1)%n],L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,tr=d+AL+mo;if(L-2*tr<90)continue;let nx=-uy,ny=ux;
    const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;if(!cPtIn(P,mx+nx*4,my+ny*4)){nx=-nx;ny=-ny}const F=K.fit(L-2*tr,c.rr(120,240),AL);
    for(let k=0;k<F.n;k++){const s=F.at(k);K.b(mx+ux*s+nx*(mo+d/2),my+uy*s+ny*(mo+d/2),F.b,d,Math.atan2(uy,ux),'L')}}}},
 parti:      {sh:'L T U croce',min:[200,200],f:K=>{const{AL,c}=K;for(const r of K.parts){const pw=r[2]-r[0]-AL-4,ph=r[3]-r[1]-AL-4;if(pw<100||ph<70)continue;
   const nm=c.pick(['file','griglia','sfalsate','corte','cluster','file','corteFusa']);K.sub(nm,(r[0]+r[2])/2,(r[1]+r[3])/2,pw,ph)}}},
 blocchi:    {sh:SQ,min:[620,460],f:K=>{const{w,h,AL,c}=K,G2=AL+10,two=w<h*1.7&&c.R()<.5,P=[];
   if(!two){const n=w>=1000?3:2,X=K.fit(w,(w-(n-1)*G2)/n,G2);for(let i=0;i<X.n;i++)P.push([X.at(i),0,X.b,h])}
   else{const a=c.rr(.4,.6)*(w-G2),b=w-G2-a,hh=(h-G2)/2;P.push([-w/2+a/2,0,a,h]);P.push([w/2-b/2,-h/2+hh/2,b,hh]);P.push([w/2-b/2,h/2-hh/2,b,hh])}
   const L=['corte','file','griglia','sfalsate','corteFusa','cluster','quattroL','pettine','alternata','scaletta','parco','singolo'];
   for(const p of P){const pw=p[2],ph=p[3],lw=Math.max(pw,ph),lh=Math.min(pw,ph),ok=L.filter(k=>{const S=CT_SCHEMI[k];return lw>=S.min[0]&&lh>=S.min[1]&&(!S.max||lw<=S.max[0]&&lh<=S.max[1])});if(ok.length)K.sub(c.pick(ok),p[0],p[1],pw,ph)}}},
 grande:     {sh:ANY,min:[150,150],f:K=>{const{w,h,AL,c}=K,a=Math.min(w*.9,520),b=Math.min(h*.9,460);K.b(0,0,a,b,0,'A',{big:1,g:7});   // edificio grande garantito (ctGaranzie): misura senza variazioni
   const sw=(w-a)/2-AL;if(sw>=64)for(const sd of[-1,1])K.b(sd*(w/2-sw/2),0,sw,h*c.rr(.4,.8),0,'L')}},
 singolo:    {sh:SQR+' trapezio triangolo semicerchio quarto',min:[120,110],max:[540,500],f:K=>{const{w,h,c}=K;K.b(0,0,w*c.rr(.72,.92),h*c.rr(.72,.92),0,c.R()<.45?'cx':'A',{big:1})}},
 // ----- quartieri senza edifici fitti -----
 parco:      {sh:ANY,min:[120,120],f:K=>{const{w,h,c}=K,big=w>=260,sd=c.R()<.5?1:-1;let pd=null;
   {const k=K.rect?1:.62,pw=w*k,ph=h*k;if(Math.min(pw,ph)>=160&&c.R()<CT_LAGHETTI)pd=[big?-sd*w*.2*k:c.rr(-.1,.1)*pw,c.rr(-.15,.15)*ph,clamp(Math.min(pw,ph)/150,1,3.5)];K.flat({k:'park',x:0,y:0,w:K.rect?w+20:pw,h:K.rect?h+20:ph,a:0,s:c.ri(0,1e6),pkP:pd})}   // forme non rettangolari: prato inscritto   // laghetto grande quanto il parco
   const inP=(x,y,r)=>pd&&Math.hypot(x-pd[0],y-pd[1])<48*pd[2]+r+8;
   for(let i=0,n=clamp(Math.round(w*h/10000),5,30);i<n;i++){const x=c.rr(-.46,.46)*w,y=c.rr(-.46,.46)*h;if(!inP(x,y,20))K.tree(x,y,c.rr(12,26))}
   if(big){const s=Math.min(c.rr(140,220),w*(pd?.28:.45),h*.45);if(!inP(sd*w*.24,0,s*.75))K.b(pd?sd*w*.24:c.rr(-.15,.15)*w,c.rr(-.15,.15)*h,s,s*c.rr(.75,1),0,c.pick(['cerchio','esagono','ottagono','cx','croce']))}}},
 piazza:     {sh:ANY,min:[200,200],f:K=>{const{w,h,c}=K,r=Math.min(w,h)*.38;K.flat({k:'circ',t:2,x:0,y:0,r});for(let t=c.R(),k=0;k<12;k++){const a=t+k*TAU/12,rr=r+30;K.tree(Math.cos(a)*rr,Math.sin(a)*rr,c.rr(10,15))}}},
 piazzale:   {sh:ANY,min:[160,140],f:K=>{const{w,h,AL,c}=K,s=Math.min(w*.3,h*.45,130);if(s>=64)K.b(w/2-s/2,c.rr(-.3,.3)*h,s,s,0,'C');if(w>=300)K.b(-w/2+s*.6,c.rr(-.3,.3)*h,s*1.2,s*.9,0,'A')}},
 // ----- industria (anche nelle città) -----
 industria:  {sh:SQ,min:[300,220],f:K=>{const{w,h,AL,c}=K,hw=w*c.rr(.5,.62),x0=-w/2+hw/2;
   if(h>=360){const hh=(h-AL)/2;for(const s of[-1,1])K.b(x0,s*(hh+AL)/2,hw,hh,0,c.pick(['fabbrica','rett','U','H','pettine']),{big:1})}else K.b(x0,0,hw,h,0,c.pick(['fabbrica','rett','U','H']),{big:1});
   const rw=w-hw-AL,rx=w/2-rw/2;if(rw<70)return;const k=c.ri(0,3);
   if(k==0){const sz=Math.min(c.rr(64,96),rw-8),X=K.fit(rw,sz,22),Y=K.fit(h,sz,22),v=c.ri(0,1);for(let i=0;i<X.n;i++)for(let j=0;j<Y.n;j++)K.sp(rx+X.at(i),Y.at(j),Math.min(X.b,Y.b),Math.min(X.b,Y.b),0,'tank',{v})}
   else if(k==1){const sd=Math.min(c.rr(64,90),rw/2),n=Math.max(1,Math.min(3,Math.floor(rw/sd))),Y=K.fit(h,sd,30);for(let j=0;j<Y.n;j++)K.sp(rx,Y.at(j),sd*n,sd,0,'silo',{v:c.ri(0,2)})}
   else if(k==2){const Y=K.fit(h,c.rr(24,48),20);for(let j=0;j<Y.n;j++){const ny=Math.max(1,Math.round(Y.b/24));K.cont(rx-rw/2+5,rx+rw/2-5,Y.at(j),ny)}}
   else{const Y=K.fit(h,70,30);for(let j=0;j<Y.n;j++)K.sp(rx,Y.at(j),Math.min(60,rw-6),Math.min(60,rw-6),0,'stack',{v:0})}
   K.flat({k:'pipe',pts:[[-w/2+hw+AL/2,-h/2+20],[-w/2+hw+AL/2,h/2-20]],w:8})}}};

// ----- schemi dei quartieri speciali (ognuno contiene sempre i suoi edifici obbligatori; nogira: il motore non lo ruota) -----
Object.assign(CT_SCHEMI,{
 cantiere:   {sh:'#',min:[620,420],f:K=>{const{w,h,AL,c}=K;K.sp(0,0,480,280,0,'cruiser',{v:0,must:1});K.flat({k:'drydock',x:0,y:0,w:480,h:280,a:0});
   for(const s of[-1,1])if(h/2-30-140>=40){K.sp(0,s*(h/2-30),w*.6,24,0,'crane',{v:1});K.flat({k:'rail',pts:[[-w/2+50,s*(h/2-30)],[w/2-50,s*(h/2-30)]],w:8})}
   const ew=w/2-240-AL;if(ew>=80){K.b(-w/2+ew/2,0,ew,h*c.rr(.4,.55),0,c.pick(['rett','fabbrica']));if(ew>=120)K.flat({k:'launchpad',x:w/2-ew/2,y:0,r:Math.min(ew,h*.4)/2-6,a:0});else K.sp(w/2-ew/2,0,Math.min(ew,90),Math.min(ew,90),0,'tank',{v:1})}}},
 centrale:   {sh:'#',min:[600,440],f:K=>{const{w,h,AL,c}=K,tw=Math.min(c.rr(115,140),h*.3),gp=tw+AL+6,n=clamp(Math.floor((w*.62+AL+6)/gp),2,4);
   for(let i=0;i<n;i++)K.sp(-w/2+tw/2+i*gp,-h/2+tw/2,tw,tw,0,'tank',{v:0,ct:1,must:1});const rd=Math.min(150,h*.3);K.b(w/2-rd/2,-h/2+rd/2,rd,rd,0,'cerchio');
   K.b(-w*.08,h*.08,w*.5,h*.28,0,c.pick(['rett','fabbrica','H']),{big:1});K.flat({k:'transformer',x:w*.33,y:h*.26,w:w*.26,h:h*.32,a:0});K.flat({k:'basins',x:-w*.32,y:h*.37,w:w*.3,h:h*.2,a:0})}},
 silosICBM:  {sh:'#',min:[560,420],f:K=>{const{w,h,AL,c}=K;for(let i=0;i<3;i++)for(let j=0;j<2;j++)K.sp(-w*.32+i*102,-h*.2+j*102,68,68,0,'hatch',{must:1});
   K.b(w*.28,-h*.22,w*.32,h*.34,0,c.pick(['H','rett','U','I']),{big:1});K.sp(w*.3,h*.26,82,82,0,'radar');K.flat({k:'motorpool',x:-w*.12,y:h*.32,w:w*.42,h:h*.26,a:0,s:c.ri(0,1e6)})}},
 base:       {sh:'#',min:[520,400],f:K=>{const{w,h,AL,c}=K;K.b(-w*.18,-h*.27,w*.5,clamp(h*.24,100,160),0,'rett',{big:1,bar:1});K.b(w*.29,-h*.2,w*.3,h*.38,0,'fabbrica');
   for(let i=0;i<c.ri(2,3);i++)K.b(-w*.4+i*110,h*.08,80,80,0,'quad');K.sp(w*.32,h*.3,74,74,0,'radar');
   K.flat({k:'motorpool',x:-w*.22,y:h*.33,w:w*.42,h:h*.24,a:0,s:c.ri(0,1e6)});K.flat({k:'range',x:w*.06,y:h*.33,w:w*.18,h:h*.24,a:0,s:c.ri(0,1e6)})}},
 aeroporto:  {sh:'#',min:[820,460],f:K=>{const{w,h,AL,c}=K;K.flat({k:'slab',t:4,x:0,y:-h*.24,w:w*.94,h:Math.min(130,h*.24),a:0});
   for(const s of[-1,1])K.flat({k:'pad',x:s*w*.36,y:h*.02,r:46});const X=K.fit(w*.6,200,AL+10);for(let i=0;i<X.n;i++)K.b(X.at(i)-w*.15,h*.32,X.b,Math.min(140,h*.3),0,'fabbrica');
   K.b(w*.3,h*.24,110,110,0,'torre');K.sp(w*.42,h*.3,74,74,0,'radar');
   const ry=-h*.24,rh=Math.min(130,h*.24),ay=ry+rh/2+44,AV=['drop','shuttle','fighter','gunship','lander'],G=['#7f8c8d','#95a5a6','#5d6d7e','#aab7b8'];   // velivoli: in rullaggio sulla pista e in fila sul piazzale, rifornimento su una piazzola, trattore e cisterna
   for(let i=0,n=c.ri(1,2);i<n;i++)K.flat({k:'veh',v:c.pick(AV),x:c.rr(-.38,.38)*w,y:ry+c.rr(-.15,.15)*rh,a:c.R()<.5?0:Math.PI,col:c.pick(G),r:36,s:c.ri(0,1e6)});
   const XA=K.fit(w*.5,84,14,7);for(let i=0;i<XA.n;i++)if(c.R()<.75)K.flat({k:'veh',v:c.pick(AV),x:XA.at(i)-w*.04,y:ay,a:-Math.PI/2+c.rr(-.08,.08),col:c.pick(G),r:36,s:c.ri(0,1e6)});
   const sd=c.R()<.5?-1:1;K.flat({k:'refuelScene',x:sd*w*.36,y:h*.02,a:Math.PI/2});
   K.flat({k:'veh',v:'tug',x:-sd*w*.36+52,y:h*.02+40,a:c.R()*TAU,col:'#e67e22',r:14,s:c.ri(0,1e6)});K.flat({k:'veh',v:'tanker',x:w*.26,y:ay+6,a:0,col:'#c0392b',r:22,s:c.ri(0,1e6)});
   for(let i=0;i<c.ri(2,4);i++)K.flat({k:'veh',v:c.pick(['crates','barrels','pallet','gen','toolcart']),x:w*.44+c.rr(-14,14),y:ay+c.rr(-20,20),a:c.rr(-.4,.4),col:c.pick(['#8a6a3a','#c0392b','#e67e22']),r:12,s:c.ri(0,1e6)})}},
 fattoria:   {sh:'*',min:[520,480],f:K=>{const{w,h,AL,c}=K,yr=Math.min(w,h)*.22;K.flat({k:'circ',t:3,x:0,y:0,r:yr+40});K.b(0,-yr*.3,c.rr(150,200),c.rr(130,170),c.R()*TAU,'L');
   for(let i=0;i<2;i++){const t=c.R()*TAU,d=yr+c.rr(30,80);K.b(Math.cos(t)*d,Math.sin(t)*d,c.rr(120,190),c.rr(90,130),t,'rett')}
   const t=c.R()*TAU,sd=c.rr(60,78);K.sp(Math.cos(t)*(yr+60),Math.sin(t)*(yr+60),sd*c.ri(1,2),sd,t,'silo',{v:c.ri(0,2)});
   for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])if(c.R()<.85){const fw=w/2-yr-60,fh=h/2-yr-60;if(fw>90&&fh>90)K.flat({k:'field',x:a*(w/2-fw/2),y:b*(h/2-fh/2),w:fw,h:fh,a:0,v:c.ri(0,5),s:c.ri(0,1e6),hedge:c.R()<.5})}}},
 campi:      {sh:'*',min:[300,260],f:K=>{const{w,h,AL,c}=K,X=K.fit(w,c.rr(200,300),30),Y=K.fit(h,c.rr(160,260),30);for(let i=0;i<X.n;i++)for(let j=0;j<Y.n;j++)if(i||j)K.flat({k:'field',x:X.at(i),y:Y.at(j),w:X.b,h:Y.b,a:0,v:c.ri(0,5),s:c.ri(0,1e6),hedge:c.R()<.4});
   K.b(X.at(0),Y.at(0),Math.min(X.b,140),Math.min(Y.b,100),0,'rett')}},
 villa:      {sh:'#',min:[400,320],f:K=>{const{w,h,AL,c}=K,sx=c.R()<.5?1:-1,pool=[sx*w*.26,h*.2],court=[-sx*w*.27,h*.21],fon=[0,h*.04],pond=[-sx*w*.32,-h*.3,c.rr(40,54)];
   K.flat({k:'vpark',x:0,y:0,w,h,a:0,s:c.ri(0,1e6),sx,fon,pond,pool,court});K.flat({k:'pool',x:pool[0],y:pool[1],w:130,h:70,a:0});K.flat({k:'court',x:court[0],y:court[1],w:140,h:75,a:0});
   K.b(0,-h*.22,c.rr(180,230),c.rr(140,180),0,c.pick(['combo','L','U','H','croce','cx']),{big:1});K.b(sx*w*.36,-h*.13,90,100,0,'rett');
   for(let v=h*.44;v>h*.13;v-=36)for(const s of[-1,1])K.tree(s*32,v,c.rr(10,13));for(let i=0;i<c.ri(6,10);i++){const t=c.R()*TAU,d=Math.sqrt(c.R())*70;K.tree(sx*w*.34+Math.cos(t)*d,-h*.39+Math.sin(t)*d*.6,c.rr(12,18))}}},
 castello:   {sh:'#',min:[380,320],f:K=>{const{w,h,c}=K;   // villa alternativa: castello medievale "aggiornato" con tecnologia futura (fossato, mura, torri con cupole di vetro, mastio, piloni di energia)
   const mw=c.rr(26,34),ex=Math.max(0,K.mo-4),A=w/2+ex-mw/2,B=h/2+ex-mw/2,a=A-mw/2-18,b=B-mw/2-18,th=18,gs=c.ri(0,3),D=[[1,0],[-1,0],[0,1],[0,-1]][gs],GW=58,PW=c.R()<.6?40:0,tr=c.rr(30,38);   // fossato (centro A,B: occupa anche il margine del lotto, fino a 4 px dalla strada) · mura (a,b) · lato del portone gs · postierla sul lato opposto (PW)
   const TTr=()=>c.R()<.5?'ctower':'ctowerq';   // torri rotonde e quadrate mescolate (ognuna scelta a caso)
   // assi del cortile: t lungo la direzione del portone (+ verso il portone), l di lato · ext/e2 = mezze misure interne
   const ext=D[0]?a:b,e2=D[0]?b:a,UV=(t,l)=>D[0]?[D[0]*t,l]:[l,D[1]*t],TL=(u,v)=>D[0]?[D[0]*u,v]:[D[1]*v,u],mg=tr+6;
   const R2=(t0,t1,l0,l1)=>{const p=UV(t0,l0),q=UV(t1,l1);return[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])]};   // rettangolo (t,l) → (u0,v0,u1,v1)
   // parco naturale: la metà posteriore (dalla parte opposta al portone), dal 50 al 58% del cortile
   const tp=ext*(2*c.rr(.5,.58)-1),q0=UV(-ext,-e2),q1=UV(tp,e2),pk=[Math.min(q0[0],q1[0]),Math.min(q0[1],q1[1]),Math.max(q0[0],q1[0]),Math.max(q0[1],q1[1])];
   // mastio: sempre un edificio complesso ('cx'), al centro, contro un muro laterale o in un angolo dalla parte del portone
   const Lf=ext-tp;let km=c.ri(0,2),kt=0,kl=0,ks=0,kh=ks*c.rr(.8,1);const sl=c.R()<.5?1:-1;
   const t0=Math.max(tp+6,tr*.8+4),t1=ext-tr*.8;   // tratto libero davanti al parco (dopo la torre a metà lato, prima di quelle d'angolo)
   if(km){ks=Math.min(t1-t0,e2*.72,210);kh=Math.min(Math.max(92,ks*c.rr(.85,1)),t1-t0);if(ks<92||kh<92)km=0}
   if(km==2){kt=t1-kh/2;kl=sl*(e2-tr*.8-ks/2);if(e2-tr*.8-ks<74)km=1}   // in un angolo: deve lasciare libero il portone con le sue torrette
   if(km==1){const tt1=e2-16-ks<74?ext-tr*1.44-8:t1;kh=Math.min(kh,tt1-t0);kt=(t0+tt1)/2;kl=sl*(e2-16-ks/2);if(kh<92)km=0}   // contro il muro laterale, fuori dal parco (sotto le torrette del portone se ci arriverebbe)
   if(!km){ks=Math.max(104,Math.min(a,b)*c.rr(.8,.95));kh=ks*c.rr(.8,1);kt=0;kl=0}
   const kp=UV(kt,kl),kd=D[0]?[kh,ks]:[ks,kh];   // misure del mastio in u,v
   // zone occupate: BL edifici [u,v,mezza u,mezza v] · TWR torri [u,v,r] · PY piloni · PZ piazzali [u0,v0,u1,v1] · po laghetti · WS muri interni [x,y,lunghezza,angolo]
   const BL=[[kp[0],kp[1],kd[0]/2,kd[1]/2]],TWR=[],PY=[],PZ=[],po=[],WS=[];
   const far=(u,v,r)=>BL.every(q=>Math.abs(u-q[0])>q[2]+r||Math.abs(v-q[1])>q[3]+r),
    ovl=(u,v,hu,hv,m)=>BL.some(q=>Math.abs(u-q[0])<q[2]+hu+m&&Math.abs(v-q[1])<q[3]+hv+m),
    rd=(u,v,hu,hv,x,y)=>Math.hypot(Math.max(Math.abs(u-x)-hu,0),Math.max(Math.abs(v-y)-hv,0)),
    hitT=(u,v,hu,hv,m)=>TWR.some(p=>rd(u,v,hu,hv,p[0],p[1])<p[2]+m)||PY.some(p=>rd(u,v,hu,hv,p[0],p[1])<12+m),
    inPZ=(u,v,r)=>PZ.some(q=>u+r>q[0]&&u-r<q[2]&&v+r>q[1]&&v-r<q[3]),
    wsD=(u,v)=>{let m=1e9;for(const[x,y,ln,an]of WS){const dx=u-x,dy=v-y,cs=Math.cos(an),sn=Math.sin(an),al=Math.abs(dx*cs+dy*sn)-ln/2,pe=Math.abs(-dx*sn+dy*cs)-9;m=Math.min(m,Math.hypot(Math.max(al,0),Math.max(pe,0)))}return m};
   const CF={k:'castle',x:0,y:0,a:0,A,B,mw,wa:a,wb:b,gs,gw:GW,pw:PW,pk,po,pz:PZ,st:[],pg:[],w:2*A+2*mw,h:2*B+2*mw,r:Math.hypot(A,B)+mw,s:c.ri(0,1e6)};K.flat(CF);   // fontana (fo), statue (st), parcheggi (pg), laghetti (po), piazzali (pz): riempiti più sotto
   // mura: quattro lati da torre a torre, con il portone (e la postierla) lasciati aperti
   const side=(x0,y0,x1,y1,gap)=>{const L=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/L,uy=(y1-y0)/L,an=Math.atan2(uy,ux),segs=gap?[[tr,L/2-gap/2],[L/2+gap/2,L-tr]]:[[tr,L-tr]];
    for(const[s0,s1]of segs){const n=Math.max(1,Math.round((s1-s0)/90)),st=(s1-s0)/n;for(let k=0;k<n;k++){const m=s0+st*(k+.5);K.wall(x0+ux*m,y0+uy*m,st+2,th,an,PAL_CWALL)}}};
   const C4=[[a,-b],[a,b],[-a,b],[-a,-b]],SD=[[C4[0],C4[1],0],[C4[2],C4[3],1],[C4[1],C4[2],2],[C4[3],C4[0],3]];   // lati: +x, -x, +y, -y (stesso ordine di D)
   const opp=[1,0,3,2][gs];for(const[p,q,i]of SD)side(p[0],p[1],q[0],q[1],i==gs?GW:i==opp?PW:0);
   // torri d'angolo con la cupola: rotonde e quadrate insieme (se il caso le fa tutte uguali, due opposte cambiano forma) · ctur: torretta come quella delle navi militari, si sveglia quando la torre viene colpita (towWake in AGsim.js)
   const CT=C4.map(()=>TTr());if(CT.every(t=>t===CT[0])){CT[1]=CT[3]=CT[0]=='ctower'?'ctowerq':'ctower'}
   C4.forEach((p,i)=>{K.sp(p[0],p[1],2*tr,2*tr,0,CT[i],{must:1,g:1,ctur:1});TWR.push([p[0],p[1],tr])});
   const gt=tr*.72,GT=TTr();for(const s of[-1,1]){const l=GW/2+gt*.6,x=D[0]*a+(D[0]?0:s*l),y=D[1]*b+(D[1]?0:s*l);K.sp(x,y,2*gt,2*gt,0,GT,{must:1,g:1});TWR.push([x,y,gt])}   // torrette ai lati del portone (la coppia ha la stessa forma)
   for(const[p,q,i]of SD){if(i==gs||i==opp)continue;const L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L>330){const x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;K.sp(x,y,1.6*tr,1.6*tr,0,TTr(),{must:1,g:1});TWR.push([x,y,.8*tr])}}   // torre a metà dei lati lunghi
   K.b(kp[0],kp[1],kd[0],kd[1],0,'cx',{big:1,g:1,must:1});
   for(const s of[-1,1]){const px=D[0]*(a-56)+(D[0]?0:s*48),py=D[1]*(b-56)+(D[1]?0:s*48);if(Math.abs(px-kp[0])<kd[0]/2+22&&Math.abs(py-kp[1])<kd[1]/2+22)continue;K.sp(px,py,24,24,0,'cpylon',{g:1,must:1});PY.push([px,py])}   // pilone che cadrebbe sul mastio: si salta
   // altri 2 edifici complessi nel cortile (fuori dai passaggi portone → mastio e postierla, lontani da torri, piloni e mastio): misure che calano se non trovano posto
   for(let n=0,k=0;k<240&&n<2;k++){const sc=Math.max(.55,1-k/300),bw=c.rr(110,150)*sc,bh=c.rr(95,130)*sc,hu=bw/2,hv=bh/2;if(a-22-hu<=-a+22+hu||b-22-hv<=-b+22+hv)continue;
    const u=c.rr(-a+22+hu,a-22-hu),v=c.rr(-b+22+hv,b-22-hv),[t,l]=TL(u,v),ht=D[0]?hu:hv,hl=D[0]?hv:hu;
    if(Math.abs(l)<GW/2+16+hl&&t+ht>tp-20)continue;                          // passaggio dal portone
    if(PW&&Math.abs(l)<PW/2+16+hl&&t-ht<-ext+70)continue;                    // passaggio dalla postierla
    if(ovl(u,v,hu,hv,30)||hitT(u,v,hu,hv,16))continue;
    K.b(u,v,bw,bh,0,c.pick(['cx','cx','L','U','H','croce','T','combo']),{g:1,must:1});BL.push([u,v,hu,hv]);n++}
   // piazzale principale: fascia davanti al parco (lato del portone) più bracci verso il fondo → forma a L, a U o a T; il resto del cortile è parco
   PZ.push(R2(tp,ext,-e2,e2));
   {const sh=c.pick(['L','U','T']),aw=c.rr(60,96),tb=-ext+c.rr(0,(ext+tp)*.55);CF.psh=sh;
    if(sh=='T')PZ.push(R2(tb,tp+2,-aw/2,aw/2));
    else{const s0=c.R()<.5?1:-1;for(const s of sh=='U'?[1,-1]:[s0])PZ.push(R2(tb,tp+2,s>0?e2-aw:-e2,s>0?e2:-e2+aw))}}
   const clipR=r=>{r[0]=Math.max(r[0],-a);r[1]=Math.max(r[1],-b);r[2]=Math.min(r[2],a);r[3]=Math.min(r[3],b);return r[2]-r[0]>24&&r[3]-r[1]>24?r:null};
   // piazzali collegati agli edifici (mastio compreso): una fascia lastricata accostata a un lato
   for(const q of BL){if(c.R()>=.8)continue;const sd=c.ri(0,3),dep=c.rr(36,64),f=c.rr(.6,1);let r;
    if(sd<2){const s=sd?-1:1,u0=q[0]+s*q[2];r=[Math.min(u0,u0+s*dep),q[1]-q[3]*f,Math.max(u0,u0+s*dep),q[1]+q[3]*f]}
    else{const s=sd==3?-1:1,v0=q[1]+s*q[3];r=[q[0]-q[2]*f,Math.min(v0,v0+s*dep),q[0]+q[2]*f,Math.max(v0,v0+s*dep)]}
    if(clipR(r))PZ.push(r)}
   // piazzali accostati alle mura o alle torri perimetrali
   for(let n=c.ri(1,2),k=0;k<n;k++){let r;
    if(c.R()<.5){const p=c.pick(C4),sz=c.rr(80,120),su=Math.sign(p[0]),sv=Math.sign(p[1]);r=[Math.min(p[0],p[0]-su*sz),Math.min(p[1],p[1]-sv*sz),Math.max(p[0],p[0]-su*sz),Math.max(p[1],p[1]-sv*sz)]}   // ai piedi di una torre d'angolo
    else{const sd=c.ri(0,3),dep=c.rr(40,70);
     if(sd<2){const s=sd?-1:1,len=Math.min(c.rr(90,170),2*b-60),v0=c.rr(-b+len/2,b-len/2);r=[s>0?a-dep:-a,v0-len/2,s>0?a:-a+dep,v0+len/2]}
     else{const s=sd==3?-1:1,len=Math.min(c.rr(90,170),2*a-60),u0=c.rr(-a+len/2,a-len/2);r=[u0-len/2,s>0?b-dep:-b,u0+len/2,s>0?b:-b+dep]}}   // lungo un tratto di mura
    if(clipR(r))PZ.push(r)}
   // laghetti del parco (1-2): forma irregolare uguale in AGbake.js (disegno) e AGgen.js (acqua) · fuori dai piazzali
   const okP=(u,v,r)=>u-r>pk[0]+14&&u+r<pk[2]-14&&v-r>pk[1]+14&&v+r<pk[3]-14&&far(u,v,r)&&!inPZ(u,v,r+10)&&!hitT(u,v,r,r,10)&&po.every(p=>Math.hypot(u-p[0],v-p[1])>p[2]*1.3+r+10);
   for(let n=c.ri(1,2),k=0;k<40&&po.length<n;k++){const R=c.rr(24,38),u=c.rr(pk[0],pk[2]),v=c.rr(pk[1],pk[3]);if(okP(u,v,R*1.3))po.push([u,v,R])}
   // cortile davanti al parco: oggetti messi a caso dove c'è posto (lontani da edifici, piloni, torri e dal passaggio portone → mastio)
   const occ=[],
    pl=(r)=>{for(let k=0;k<50;k++){const t=c.rr(t0+r,ext-20-r),l=c.rr(-e2+18+r,e2-18-r);if(Math.abs(l)<34+r)continue;const[u,v]=UV(t,l);
     if(!far(u,v,r+10)||hitT(u,v,r,r,8)||occ.some(p=>Math.hypot(u-p[0],v-p[1])<p[2]+r+8))continue;occ.push([u,v,r]);return[u,v]}return null};
   {const p=pl(30);if(p){if(c.R()<.6)K.sp(p[0],p[1],46,46,0,'radar',{g:1});else K.flat({k:'pad',x:p[0],y:p[1],r:30})}}   // radar o piazzola
   for(let n=c.ri(1,3),k=0;k<n;k++){const bw=c.rr(56,78),bh=c.rr(52,66),p=pl(Math.hypot(bw,bh)/2+4);if(p)K.b(p[0],p[1],bw,bh,0,c.pick(['rett','rett','L']),{g:1})}   // edifici secondari
   const ta=D[0]?(D[0]>0?0:Math.PI):(D[1]>0?Math.PI/2:-Math.PI/2);   // direzione dell'asse t (auto parcheggiate col muso verso il portone)
   if(c.R()<.8){const n=c.ri(2,4),L2=n*27+10,p=pl(Math.hypot(L2,40)/2);if(p){const du=D[0]?40:L2,dv=D[0]?L2:40;CF.pg.push([p[0],p[1],du,dv]);   // parcheggio interno
    for(let i=0;i<n;i++){if(c.R()>.75)continue;const o=(i-(n-1)/2)*27,x=p[0]+(D[0]?0:o),y=p[1]+(D[0]?o:0);K.flat({k:'car',x,y,a:ta+(c.R()<.5?0:Math.PI),col:c.pick(CAR_COL),len:24,wid:11})}}}
   {const p=pl(24);if(p)CF.fo=[p[0],p[1]]}   // fontana
   for(let n=c.ri(1,3),k=0;k<n;k++){const p=pl(10);if(p)CF.st.push([p[0],p[1],c.ri(0,2)])}   // statue
   for(let n=c.ri(2,4),k=0;k<n;k++){const p=pl(13);if(p)K.flat({k:'veh',v:c.pick(['crates','barrels','crate','pallet']),x:p[0],y:p[1],a:c.rr(-.5,.5),col:c.pick(['#8a6a3a','#6b4a2a','#7a7a7a']),r:12,s:c.ri(0,1e6)})}   // casse e barili
   for(let n=c.ri(1,2),k=0;k<n;k++){const p=pl(18);if(p)K.flat({k:'veh',v:c.pick(['jeep','pickup','van']),x:p[0],y:p[1],a:ta+c.rr(-.4,.4)+(c.R()<.5?0:Math.PI),col:c.pick(CAR_COL),r:16,s:c.ri(0,1e6)})}   // veicoli
   // decorazioni del piazzale (solo disegno, PF.castle): bracieri ai lati del portone, poi a caso sui piazzali lontano da edifici, torri, piloni e oggetti già messi
   // tipi: 0 braciere · 1 fioriera · 2 panca di pietra · 3 stendardo · 4 pozzo · 5 lanterna a energia · 6 rastrelliera d'armi · 7 colonna spezzata · 8 cannone antico
   {const dc=CF.dc=[];for(const s of[-1,1]){const[u,v]=UV(ext-26,s*(GW/2+16));if(!hitT(u,v,10,10,4)){dc.push([u,v,0,0]);occ.push([u,v,10])}}
    const okD=(u,v,r)=>PZ.some(q=>u-r>q[0]&&u+r<q[2]&&v-r>q[1]&&v+r<q[3])&&far(u,v,r+8)&&!hitT(u,v,r,r,8)&&occ.every(p=>Math.hypot(u-p[0],v-p[1])>p[2]+r+10)&&(()=>{const[t,l]=TL(u,v);return!(Math.abs(l)<GW/2+6&&t>tp-10)})()&&Math.abs(u)<a-r-12&&Math.abs(v)<b-r-12;
    const RD=[10,9,16,8,15,7,13,9,14],WT=[2,3,2,2,.6,3,1,1,.8],ws=WT.reduce((x,y)=>x+y,0),pk1=()=>{let x=c.R()*ws;for(let i=0;i<WT.length;i++){x-=WT[i];if(x<0)return i}return 1};
    let wl=0;for(let n=c.ri(10,18),k=0,m=0;k<300&&m<n;k++){const q=c.pick(PZ),ty=pk1(),r=RD[ty];if(ty==4&&wl)continue;const u=c.rr(q[0]+r,q[2]-r),v=c.rr(q[1]+r,q[3]-r);
     if(!okD(u,v,r))continue;const ro=ty==2||ty==6||ty==8?c.ri(0,3)*Math.PI/2+c.rr(-.08,.08):c.R()*TAU;dc.push([u,v,ty,ro]);occ.push([u,v,r]);if(ty==4)wl=1;m++;
     if(ty==1&&c.R()<.6){const a2=ro,dd=r*2+10,u2=u+Math.cos(a2)*dd,v2=v+Math.sin(a2)*dd;if(okD(u2,v2,r)){dc.push([u2,v2,1,a2]);occ.push([u2,v2,r])}}}}   // fioriere spesso in coppia
   // muri interni nel parco: le solite regole dei muretti (ctMuri) · dritti o a L (45%), tratti di CT_MURI_L px a pezzi di ~70 px, spessore 12-16 · attaccati a niente: almeno CT_VICOLO_MURO px da edifici, torri e altri muri
   {const th2=c.rr(12,16),VM=CT_VICOLO_MURO,
     wOK=(x,y,hr)=>x-hr>pk[0]+10&&x+hr<pk[2]-10&&y-hr>pk[1]+10&&y+hr<pk[3]-10&&far(x,y,hr+VM)&&!hitT(x,y,hr,hr,VM)&&wsD(x,y)>hr+VM&&po.every(p=>Math.hypot(x-p[0],y-p[1])>p[2]*1.3+hr+10);
    for(let n=c.ri(1,3),k=0,m=0;k<50&&m<n;k++){const x0=c.rr(pk[0],pk[2]),y0=c.rr(pk[1],pk[3]),an=c.ri(0,3)*Math.PI/2,l1=c.rr(CT_MURI_L[0],CT_MURI_L[1]),P=[[x0,y0],[x0+Math.cos(an)*l1,y0+Math.sin(an)*l1]];
     if(c.R()<.45){const a2=an+(c.R()<.5?1:-1)*Math.PI/2,l2=c.rr(CT_MURI_L[0],CT_MURI_L[1]*.7),E=P[1];P.push([E[0]+Math.cos(a2)*l2,E[1]+Math.sin(a2)*l2])}   // a L
     const pcs=[];let ok=true;
     for(let i=0;i<P.length-1&&ok;i++){const E0=P[i],E1=P[i+1],LL=Math.hypot(E1[0]-E0[0],E1[1]-E0[1]),nn=Math.max(1,Math.round(LL/70)),ang=Math.atan2(E1[1]-E0[1],E1[0]-E0[0]);
      for(let j=0;j<nn;j++){const x=E0[0]+(E1[0]-E0[0])*(j+.5)/nn,y=E0[1]+(E1[1]-E0[1])*(j+.5)/nn,ln=LL/nn+(j==nn-1&&i<P.length-2?th2+4:2);
       if(!wOK(x,y,Math.min(ln/2,th2))){ok=false;break}pcs.push([x,y,ln,ang])}}
     if(!ok||!pcs.length)continue;
     for(const p of pcs){K.wall(p[0],p[1],p[2],th2,p[3]);WS.push(p)}m++}}
   // alberi e rocce del parco: ovunque non sia lastricato (lontani da laghetti, edifici, torri e muri) · più numerosi, rocce grandi il doppio
   const fr=(u,v,r)=>u-r>pk[0]+8&&u+r<pk[2]-8&&v-r>pk[1]+8&&v+r<pk[3]-8&&far(u,v,r+6)&&!inPZ(u,v,r*.6)&&!hitT(u,v,r,r,6)&&wsD(u,v)>r+6&&po.every(p=>Math.hypot(u-p[0],v-p[1])>p[2]*1.3+r+6);
   for(let n=c.ri(22,32),k=0,m=0;k<220&&m<n;k++){const r=c.rr(14,20),u=c.rr(pk[0],pk[2]),v=c.rr(pk[1],pk[3]);if(fr(u,v,r)){K.tree(u,v,r);m++}}
   for(let n=c.ri(6,10),k=0,m=0;k<120&&m<n;k++){const r=c.rr(16,30),u=c.rr(pk[0],pk[2]),v=c.rr(pk[1],pk[3]);if(fr(u,v,r)){K.rock(u,v,r);m++}}}},
 cava:       {sh:'*',min:[520,480],f:K=>{const{w,h,AL,c}=K,r=Math.min(w*.32,h*.38),px=-w/2+r+10;K.flat({k:'pit',x:px,y:0,r,a:0,cv:1,s:c.ri(0,1e6)});
   const bx=px+r+AL+(w/2-(px+r+AL))/2,bw=w/2-(px+r+AL);if(bw>=90){K.b(bx,-h*.24,bw,h*.3,0,'fabbrica');K.sp(bx,h*.12,Math.min(bw,76*2),76,0,'silo',{v:1});K.sp(bx,h*.36,Math.min(bw,60),60,0,'tank',{v:1})}
   for(let i=0;i<c.ri(8,14);i++){const t=c.rr(1.6,4.7),d=r+c.rr(20,60);K.rock(px+Math.cos(t)*d,Math.sin(t)*d,c.rr(16,40))}}},
 arena:      {sh:'#',min:[560,440],f:K=>{const{w,h,c}=K,v=c.ri(0,ARENA_V.length-1),T0=ARENA_V[v],n=T0.n;   // la vecchia arena (GSITE.s in AGgenCat.js): stadio a superellisse, campo scelto fra 8 tipi (ARENA_V), disegno PF.arena in AGbake.js
   const A=Math.min(c.rr(T0.A[0],T0.A[1]),w/2-40),B=Math.min(A*c.rr(T0.q[0],T0.q[1]),h/2-40),D=Math.min(c.rr(T0.D[0],T0.D[1]),B*.42),P=clamp(Math.min(w/2-A,h/2-B)-8,24,ARENA_P),a=A-D,b=B-D;   // misure ridotte se il lotto è più piccolo dell'arena di serie
   const f={k:'arena',x:0,y:0,a:0,A,B,D,P,n,v,s:c.ri(0,1e6),r:A+P,gr:0,gt:[[A,0],[-A,0],[0,B],[0,-B]]};
   if(n>=3&&c.R()<.75){const tw=a*.6,y0=-(B-D/2),th=(D-8)/2;K.poly([[-tw,y0-th],[tw,y0-th],[tw,y0+th],[-tw,y0+th]],{g:1,must:1,nfz:1});f.gr=1;f.gt=f.gt.slice(0,3)}   // tribuna coperta (stadi squadrati): su quel lato niente varco
   K.flat(f);
   const inG=(u,w2,hh)=>f.gt.some(q=>q[0]?Math.sign(u)===Math.sign(q[0])&&Math.abs(w2)<ARENA_GW+hh:Math.sign(w2)===Math.sign(q[1])&&Math.abs(u)<ARENA_GW+hh);
   const ring=(ra,rb,th,st)=>{const Pt=seEven(ra,rb,n,st);for(let i=0;i<Pt.length;i++){const p=Pt[i],q=Pt[(i+1)%Pt.length],mu=(p[0]+q[0])/2,mv=(p[1]+q[1])/2,L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(inG(mu,mv,L/2))continue;K.wall(mu,mv,L+2,th,Math.atan2(q[1]-p[1],q[0]-p[0]))}};
   ring(A-8,B-8,22,62);ring(a+4,b+4,10,48);   // facciata esterna · parapetto del campo (varchi allineati)
   const gp=f.gt.map(q=>[q[0]?Math.sign(q[0])*(A+P/2):0,q[1]?Math.sign(q[1])*(B+P/2):0]);
   for(const p of seEven(A+P*.58,B+P*.58,n,78))if(gp.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>130)&&c.R()<.8)K.tree(p[0],p[1],c.rr(11,15))}},   // alberi in aiuola sul piazzale
 materie:    {sh:SQ,min:[360,260],f:K=>{const{w,h,AL,c}=K,hw=w*c.rr(.42,.52),x0=-w/2+hw/2;K.b(x0,0,hw,h*c.rr(.7,.95),0,c.pick(['fabbrica','rett','H','U']),{big:1});   // industria: fabbrica + cumuli di materie prime col nastro + piazzale dei mezzi
   const rw=w-hw-AL,rx=w/2-rw/2;if(rw<90)return;const sh=h*c.rr(.5,.62),sy=-h/2+sh/2,lg=sh>=rw;K.flat({k:'stockpile',x:rx,y:sy,w:(lg?sh:rw)-6,h:(lg?rw:sh)-6,a:lg?Math.PI/2:0,s:c.ri(0,1e6)});
   const yh=h-sh-AL;if(yh<70)return;const yy=h/2-yh/2;K.flat({k:'yard',x:rx,y:yy,w:rw,h:yh,a:0,s:c.ri(0,1e6)});
   for(let i=0,n=c.ri(2,4);i<n;i++){const v=c.pick(['dumper','forklift','crates','pallet','barrels','excav']),r=/dumper|excav/.test(v)?24:13;if(rw<2*r+20||yh<2*r+16)continue;
    K.flat({k:'veh',v,x:rx+c.rr(-.5,.5)*(rw-2*r-16),y:yy+c.rr(-.5,.5)*(yh-2*r-12),a:c.pick([0,Math.PI/2,Math.PI])+c.rr(-.2,.2),col:c.pick(['#f1c40f','#e67e22','#8a6a3a','#cfc8b8','#c0392b']),r,s:c.ri(0,1e6)})}}},
 porto:      {sh:'#',min:[600,300],f:K=>{const{w,h,AL,c}=K,bd=c.rr(120,150),X=K.fit(w*.7,c.rr(240,290),AL+20);for(let i=0;i<X.n;i++)K.b(X.at(i)-w*.12,-h/2+bd/2,X.b,bd,0,'rett');
   const tz=w*.16;for(let i=0;i<c.ri(2,3);i++)K.sp(w/2-tz/2,-h/2+50+i*100,Math.min(90,tz),Math.min(90,tz),0,'tank',{v:c.ri(0,1)});
   for(let v=-h/2+bd+AL+20;v<h/2-50;v+=c.rr(70,90)){const ny=c.ri(1,2);K.cont(-w/2+40+c.rr(0,60),w/2-tz-80-c.rr(0,60),v+ny*12,ny)}
   K.flat({k:'rail',pts:[[-w/2+20,-h/2+bd+AL/2+4],[w/2-tz-20,-h/2+bd+AL/2+4]],w:8})}}});
for(const k of['cantiere','centrale','silosICBM','base','aeroporto','villa','arena','porto','cava','fattoria'])CT_SCHEMI[k].nogira=1;

// ====================================================================================================
// PARTE 5 — QUARTIERI: temi (una riga per tema)
//  k codice del sito (g = città) · zt tipo di zona delle celle · ch carattere e zk kit dell'arredo (GDECK in AGgenCat.js: texture del lotto, cortili)
//  t tipo di piazzale (0 città, 1 industria, 3 porto, 4 militare) · tw edifici "di città" (missioni VIP e sabotaggio) · fz pavimento attorno agli edifici
//  tinte: famiglie di colore degli edifici [h0,h1,s0,s1,l0,l1] (oppure pals: palette fisse) · pave: colore del lotto [h0,h1,s0,s1,l0,l1]
//  lotti, schemi, forme: pesi · grandi: forme degli edifici "grandi" (schemi singolo, industria...) · muro: probabilità del muro perimetrale
//  quota: moltiplicatore della probabilità di una quota propria · dim: misure del lotto del nucleo [[w],[h]] (quartieri speciali)
// ====================================================================================================
const CT_PAVE={urb:[205,230,6,12,27,33],old:[22,38,10,18,29,35],ind:[40,60,3,7,35,41],mil:[70,92,8,14,29,35],rur:[30,45,12,20,31,37],gre:[95,120,18,28,28,34]};
const CT_TEMI={
 res:     {n:'residenziale',k:'g',zt:'urban',ch:'res',zk:'res',t:0,tw:1,fz:1,pave:CT_PAVE.urb,tinte:[[8,30,25,40,38,52],[30,50,20,35,40,54],[180,220,12,24,40,54],[340,365,22,34,40,52],[90,130,14,24,38,50]],
  lotti:{rett:5,L:1.6,smussato:1.6,T:.8,U:.8,tondo:1.2,cerchio:.5,semicerchio:.4,esagono:.3,ottagono:.4,quarto:.3,croce:.3,trapezio:.3},
  schemi:{corte:3,corteFusa:1.5,quattroL:2,file:3,sfalsate:2,pettine:1.5,scaletta:2,pila:1,griglia:3,alternata:2,cluster:2,cLibero:1.2,perimetro:2,parti:3,corti:1.5,girandola:1,semicerchio:.8,anelli:1,nidoApe:.6,quattroC:1,diamanti:.6,mezzalune:.5,doppioPettine:1,chevron:.7,corteTri:1,singolo:.3},
  forme:{rett:6,quad:2,L:3,T:1,U:1,smussato:1.5,gradoni:1,ottagono:.5,esagono:.4,cerchio:.4,pettine:.6,Z:.5,trapezio:.4,combo:.5,cx:1},grandi:{anello:1,U:1,H:1,L:1,cx:2},muro:0,quota:1},
 com:     {n:'centro',k:'g',zt:'urban',ch:'com',zk:'com',t:0,tw:1,fz:1,pave:CT_PAVE.urb,tinte:[[200,230,18,32,36,50],[0,360,4,10,44,58],[260,300,14,26,38,50],[170,200,20,32,36,48]],
  lotti:{rett:4,smussato:2,tondo:2,cerchio:1.2,ottagono:1,esagono:.6,semicerchio:.8,L:.6,T:.5,trapezio:.4,quarto:.3},
  schemi:{corteFusa:2,corteDoppia:1,raggiera:1.5,semicerchio:1.5,quattroAngoli:2,stella:1,X:1,I:1,pigreco:1,Ublocco:1,perimetro:1.5,griglia:1,singolo:1.5,anelli:1,ventaglio:1,mezzaRaggiera:.8,asterisco:.6,triangoli:.6,barre:.8,quattroC:.8,parti:1.5},
  forme:{rett:3,quad:2,smussato:2,cerchio:1.5,ottagono:1.5,croce:1,torre:1,H:1,I:.8,combo:1,cx:1.5,esagono:1,trapezio:.6,ellisse:.6},grandi:{cx:3,anello:1,croce:1,H:1,stella:.5,ottagono:1},muro:0,quota:1},
 uff:     {n:'torri',k:'g',zt:'urban',ch:'com',zk:'campus',t:0,tw:1,fz:1,pave:CT_PAVE.urb,tinte:[[195,220,22,40,34,50],[210,240,10,22,40,56],[160,185,18,30,36,48]],
  lotti:{rett:3,smussato:2,tondo:1.5,cerchio:1,esagono:1,ottagono:1,triangolo:.4,trapezio:.5,quarto:.4},
  schemi:{griglia:2,quattroAngoli:2,stella:1.5,X:1.5,Y:1.5,asterisco:1,raggiera:1,alternata:1,file:1,singolo:2,nidoApe:1,triangoli:.8,diamanti:.8,perimetro:1},
  forme:{torre:2,quad:2,cerchio:1.5,esagono:1.5,ottagono:1.5,stella:.6,X:.5,Y:.5,croce:1,smussato:1,cx:1,rombo:.6,triangolo:.4},grandi:{stella:1,X:1,Y:1,asterisco:.7,cx:2,croce:1},muro:0,quota:1.5},
 old:     {n:'storico',k:'g',zt:'urban',ch:'res',zk:'old',t:0,tw:1,fz:1,pave:CT_PAVE.old,tinte:[[8,22,35,48,36,46],[28,42,35,48,42,54],[0,12,24,36,32,42],[40,50,20,30,46,58]],
  lotti:{rett:4,smussato:2,trapezio:1,L:1.5,T:1,tondo:.6,quarto:.6,esagono:.4,triangolo:.4},
  schemi:{cluster:3,corte:2.5,griglia:2,alternata:1.5,quattroL:1.5,perimetro:2,corti:1.5,scaletta:1,sfalsate:1,parti:2,pila:1},
  forme:{rett:5,L:3,quad:2,T:1.5,gradoni:1.5,trapezio:1,U:1,Z:.6,smussato:.8,cx:1},grandi:{anello:1.5,U:1,L:1,cx:1},muro:.15,quota:1},
 campus:  {n:'campus',k:'g',zt:'urban',ch:'com',zk:'campus',t:0,tw:1,fz:1,pave:CT_PAVE.urb,tinte:[[150,190,20,34,38,52],[200,230,16,30,44,58],[30,45,10,20,50,62]],
  lotti:{tondo:3,cerchio:2,ottagono:1.5,esagono:1.5,semicerchio:1,rett:2,smussato:1,quarto:.6},
  schemi:{raggiera:2,anelli:2,semicerchio:1.5,mezzalune:1.5,girandolaCurva:1.5,nidoApe:1.2,ventaglio:1,triangoli:.8,Y:1,girandola:1,mezzaRaggiera:1,perimetro:1},
  forme:{cerchio:2,esagono:2,ottagono:1.5,Y:.8,arco:1,ellisse:1.5,X:.5,smussato:1,cx:1},grandi:{Y:1,ellisse:1,cx:1},muro:0,quota:1.5},
 park:    {n:'parco',k:'g',zt:'urban',ch:'res',zk:'green',t:5,tw:1,fz:1,pave:CT_PAVE.gre,tinte:[[100,140,14,24,40,52]],lotti:{rett:3,cerchio:1.5,ottagono:1,semicerchio:.8,quarto:.6,smussato:1,esagono:.5},
  schemi:{parco:1},forme:{cerchio:1,esagono:1,ottagono:1},grandi:{cerchio:1},muro:0,quota:.6},
 ind:     {n:'industria di città',k:'g',zt:'indus',ch:'ind',zk:'i',t:1,tw:0,fz:2,pave:CT_PAVE.ind,pals:PAL_IND,lotti:{rett:5,L:1,smussato:1,trapezio:.5},
  schemi:{industria:4,materie:1.5,file:1.5,pettine:1.5,griglia:1,singolo:1},forme:{fabbrica:3,rett:3,U:1,H:1,pettine:1,L:1},grandi:{fabbrica:2,rett:2,U:1,H:1},muro:.3,quota:.5},
 piazzale:{n:'piazzale',k:'g',zt:'urban',ch:'com',zk:'roadside',t:0,tw:1,fz:1,pave:CT_PAVE.urb,tinte:[[200,230,8,16,40,52]],lotti:{rett:4,smussato:1,trapezio:.5,L:.5},schemi:{piazzale:1},forme:{quad:1,cerchio:.5,ottagono:.5},grandi:{quad:1},muro:0,quota:.5},
 piazza:  {n:'piazza',k:'g',zt:'urban',ch:'com',zk:'old',t:0,tw:1,fz:1,pave:CT_PAVE.old,tinte:[[30,45,10,20,50,62]],lotti:{rett:2,cerchio:2,ottagono:1.5,esagono:1},schemi:{piazza:1},forme:{quad:1},grandi:{quad:1},muro:0,quota:0},
 // ----- quartieri speciali (ognuno è un sito col suo codice) -----
 i:       {n:'industria',k:'i',zt:'indus',ch:'ind',zk:'i',t:1,tw:0,fz:2,pave:CT_PAVE.ind,pals:PAL_IND,dim:[[700,980],[520,760]],lotti:{rett:4,L:1,smussato:1},schemi:{industria:4,materie:3,pettine:1,file:1},
  forme:{fabbrica:3,rett:3,U:1,H:1,pettine:1},grandi:{fabbrica:2,rett:2,U:1,H:1},muro:.5,quota:.4},
 p:       {n:'porto',k:'p',zt:'indus',ch:'ind',zk:'p',t:3,tw:0,fz:2,pave:CT_PAVE.ind,pals:PAL_IND,dim:[[900,1300],[380,500]],lotti:{rett:1},schemi:{porto:1},forme:{rett:1},grandi:{rett:1},muro:0,quota:0,mare:1},
 y:       {n:'cantiere spaziale',k:'y',zt:'mil',ch:'ind',zk:'y',t:1,tw:0,fz:2,pave:CT_PAVE.ind,pals:PAL_IND,dim:[[780,880],[560,640]],lotti:{rett:1},schemi:{cantiere:1},forme:{rett:2,fabbrica:1},grandi:{rett:1},muro:1,quota:0,comp:1},
 k:       {n:'centrale nucleare',k:'k',zt:'indus',ch:'ind',zk:'k',t:1,tw:0,fz:2,pave:CT_PAVE.ind,pals:PAL_IND,dim:[[720,880],[520,640]],lotti:{rett:1},schemi:{centrale:1},forme:{rett:2,fabbrica:1},grandi:{rett:1,fabbrica:1},muro:1,quota:0,acqua:1},
 n:       {n:'silos ICBM',k:'n',zt:'mil',ch:'mil',zk:'n',t:4,tw:0,fz:2,pave:CT_PAVE.mil,pals:PAL_MIL,dim:[[700,840],[520,640]],lotti:{rett:1},schemi:{silosICBM:1},forme:{rett:2,H:1},grandi:{H:1,rett:1,U:1},muro:1,quota:0,comp:1},
 c:       {n:'base militare',k:'c',zt:'mil',ch:'mil',zk:'c',t:4,tw:0,fz:2,pave:CT_PAVE.mil,pals:PAL_MIL,dim:[[640,860],[480,680]],lotti:{rett:1},schemi:{base:1},forme:{rett:2,quad:1},grandi:{rett:1},muro:1,quota:.3,comp:1},
 a:       {n:'aeroporto',k:'a',zt:'mil',ch:'mil',zk:'a',t:4,tw:0,fz:2,pave:CT_PAVE.mil,pals:PAL_MIL,dim:[[1000,1180],[560,680]],lotti:{rett:1},schemi:{aeroporto:1},forme:{rett:1},grandi:{rett:1},muro:1,quota:0,comp:1},
 f:       {n:'fattoria',k:'f',zt:'rural',ch:'rur',zk:'f',t:0,tw:0,fz:3,pave:CT_PAVE.rur,tinte:[[0,20,30,45,34,46],[25,40,25,40,40,52]],dim:[[700,900],[620,820]],lotti:{rett:2,smussato:1,ottagono:.5},schemi:{fattoria:1},
  forme:{rett:2,L:1},grandi:{L:1},muro:.3,quota:0},
 v:       {n:'villa',k:'v',zt:'rural',ch:'res',zk:'v',t:0,tw:0,fz:3,pave:CT_PAVE.gre,tinte:[[30,45,10,25,60,72],[0,20,20,35,46,58],[200,220,10,20,56,68]],dim:[[520,620],[460,540]],lotti:{rett:1},schemi:{villa:1,castello:1},
  forme:{rett:1},grandi:{cx:1,combo:1},muro:.85,quota:.5},
 q:       {n:'cava',k:'q',zt:'indus',ch:'ind',zk:'q',t:1,tw:0,fz:2,pave:CT_PAVE.ind,pals:PAL_IND,dim:[[620,760],[560,700]],lotti:{rett:1,smussato:1,ottagono:.6},schemi:{cava:1},forme:{rett:1,fabbrica:1},grandi:{fabbrica:1},muro:0,quota:0,roccia:1},
 s:       {n:'arena',k:'s',zt:'urban',ch:'com',zk:'s',t:0,tw:0,fz:1,pave:CT_PAVE.urb,tinte:[[200,230,10,20,46,58],[0,20,30,40,40,50]],dim:[[700,860],[560,700]],lotti:{rett:1},schemi:{arena:1},forme:{rett:1},grandi:{rett:1},muro:0,quota:0},
 c2:      {n:'deposito militare',k:'c',zt:'mil',ch:'mil',zk:'outpost',t:4,tw:0,fz:2,pave:CT_PAVE.mil,pals:PAL_MIL,lotti:{rett:3,L:1,smussato:1},schemi:{industria:1,griglia:1,file:1},forme:{rett:3,quad:1,fabbrica:1},grandi:{fabbrica:1,rett:1},muro:.7,quota:0},
 f2:      {n:'campi',k:'f',zt:'rural',ch:'rur',zk:'f',t:0,tw:0,fz:3,pave:CT_PAVE.rur,tinte:[[25,40,25,40,40,52]],lotti:{rett:3,smussato:1},schemi:{campi:1},forme:{rett:1},grandi:{rett:1},muro:0,quota:0}};

// ====================================================================================================
// PARTE 6 — MOTORE
// ====================================================================================================
const CT_PAL0=BPAL.slice(0,BPAL_N).map(p=>p.slice());   // palette fisse degli edifici: ogni mappa riparte da queste (un tema alieno può averle ridipinte)
// temi dei quartieri del pianeta: le righe di P.temi si sommano a quelle della Città (stessi nomi: com, res, ind... così missioni e regole restano le stesse) · Città: le righe di serie
const CT_TEMI0=Object.assign({},CT_TEMI);
function ctTemiSet(P){for(const k in CT_TEMI)delete CT_TEMI[k];for(const k in CT_TEMI0)CT_TEMI[k]=CT_TEMI0[k];if(P)for(const k in P.temi)CT_TEMI[k]=Object.assign({},CT_TEMI0[k]||{},P.temi[k])}
function genCity(seed){
 const P=(G.th|0)&&typeof CT_PIANETI!=='undefined'&&CT_PIANETI[G.th|0]||null;ctTemiSet(P);   // P: pianeta (AGcity.js) · null: Città
 const K0=mapKit(seed);M.th=P?G.th|0:0;for(let i=0;i<BPAL_N;i++)BPAL[i]=CT_PAL0[i].slice();BPAL.length=BPAL_N;
 const K=P?ctPianetaKit(K0,seed,P):null;                 // pianeta: natura, colori, alberi e rocce del tema (GTH in AGgenCat.js + P.nat)
 K0.nPort=0;genNature(K0);                               // 1 natura (com'è: costa, quote, laghi, fiumi, isole, boschi, rocce)
 const C=ctKit(K0,seed,P);
 ctPlan(C);ctScore(C);                                   // 2 piano e punteggio del terreno
 ctNuclei(C);ctReserve(C);                               // 3 nuclei dei gruppi · radure chieste dalla missione
 ctGrow(C);ctFill(C);ctBorghi(C);                        // 4 crescita, riempimento con quartieri minori, borghi
 for(const L of C.lots)ctBuild(C,L);                     // 5 edifici (schema del tema su ogni lotto)
 ctGaranzie(C);if(!P)ctCastSelv(C);ctPrune(C);                           // 5b edifici grandi che le missioni cercano · castello quasi sicuro nelle mappe selvagge
 ctQuote(C);                                             // 6 quartieri in quota
 ctCastLvl(C);                                           // 6b castello: dislivello fra piazzale e parco (70%)
 ctRoads(C);                                             // 7 strade: in comune, autostrade, accessi, collegamenti
 ctCerchi(C);ctBanchine(C);ctFronte(C);ctBordi(C);ctMuri(C);ctMezzi(C);ctAccosta(C);                                            // 7g edifici lungo il lato esterno delle strade perimetrali
 ctWalls(C);ctSites(C);ctExtras(C);ctClear(C);ctMonti(C);           // 8 muri, siti, isole, mare, viali, natura tolta sotto lotti e strade
 if(P)ctPaesaggio(C,K);                                  // 8e pianeta: crateri, massi, geyser, barriere, vuoto (GFEAT e GLVOID in AGgenCat.js) e i segni lasciati dagli schemi
 else natGen(K0);                                        // 9 animali, erba alta, specie degli alberi (AGnature.js)
 ctFinish(C);                                            // 10 rampe, cascate, indici, punti del deathmatch, partenza, navigazione
 return M}
// kit delle costruzioni: generatore casuale proprio (cambiare un catalogo non sposta la natura)
function ctKit(K0,seed,P){const R=rng((seed^0x2C1B3C6D)>>>0),rr=(a,b)=>a+R()*(b-a),ri=(a,b)=>a+(R()*(b-a+1)|0),pick=a=>a[R()*a.length|0];
 const wp=o=>{let t=0;for(const k in o)t+=o[k];let x=R()*t;for(const k in o){x-=o[k];if(x<0)return k}return Object.keys(o)[0]};
 const DI=clamp(PROFILES.findIndex(q=>q.n==K0.PROF.n),0,CT_DENS.length-1),m=K0.m;
 m.keep=[];m.sats=[];m.comp=[];m.tspots=[];m.links=[];m.junc=[];m.plats=[];m.ports=[];
 return{P,K0,m,R,rr,ri,pick,wp,D:P?Object.assign({},CT_DENS[DI],P.dens[DI]):CT_DENS[DI],DI,ex:{crat:[],gey:[],reef:[],scafi:[]},   // ex: segni degli schemi da aggiungere al paesaggio
  urb:P&&P.urb||CT_URB,minw:P&&P.minw||CT_MIN_W,cre:P&&P.cresce||CT_SPEC_CRESCE,dist:P?Array.isArray(P.dist)?P.dist[DI]:P.dist:CT_DIST_MIN,noTree:!!(P&&P.noAlberi),treeHp:P&&P.alberiHp||50,
  lots:[],grids:[],cls:[],res:[],area:0,doors:[]}}
const ctDS=(x,y)=>Math.hypot(x-START[0],y-START[1]);

// ----- 2) piano: la missione chiede i suoi quartieri (lontani dalla partenza quando fanno da obiettivo), poi città e speciali secondo la densità -----
function ctPlan(C){const{D,ri,wp}=C,sel=G.mode==1?-1:G.want,Mi=sel>0&&MIS[sel],need=Mi&&Mi.need?Mi.need(C.R()):[],P=Mi&&Mi.keep;C.keepP=P||null;
 const L=[];let ng=0;
 for(const k of need){if(!CT_TEMI[k]&&k!='g')continue;const it={k,need:1};if(k=='g'){ng++;it.far=P&&P.ds||ng>1?2:1;if(P&&P.ds&&ng<=P.n)it.piazza=1}else it.far=2;L.push(it)}
 if(!L.some(x=>x.k=='p')&&C.R()<(CT_PORTO_P[CT_DENS.indexOf(D)]||0))L.push({k:'p'});   // porto: quasi sempre nelle mappe urbane (se trova la costa)
 const nc=ri(D.citta[0],D.citta[1]);while(L.filter(x=>x.k=='g').length<nc)L.push({k:'g'});
 const ns=ri(D.speciali[0],D.speciali[1]);let hs0=L.filter(x=>x.k!='g').length;
 for(let t=0;hs0<ns&&t<300;t++){const k=wp(D.mix);if(!CT_TEMI[k]||(CT_UNO.includes(k)&&L.some(x=>x.k==k)))continue;L.push({k});hs0++}
 let sp=0;for(const it of L)if(!it.need&&it.k!='g'&&it.k!='p'&&sp<CT_SPEC_PRIMA){it.prima=1;sp++}
 const ord=it=>it.need?0:it.k=='p'?1:it.prima?1.5:it.k=='g'?2:3;   // i primi speciali prima delle città: il posto c'è sempre
 C.plan=L.map((it,i)=>[ord(it),i,it]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(q=>q[2])}

// ----- punteggio del terreno (celle da 160 px): costa, fiumi e laghi, alture, colline; mai in acqua; meno vicino ai bordi -----
function ctScore(C){const m=C.m,S=160,NW=WW/S,NH=WH/S,A=new Float32Array(NW*NH),N=GW*GH,dw=new Int16Array(N).fill(-1),q=new Int32Array(N);let h=0,t=0;
 for(let i=0;i<N;i++)if(m.WM[i]){dw[i]=0;q[t++]=i}
 while(h<t){const c=q[h++],x=c%GW,y=c/GW|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=GW||Y>=GH)continue;const n=Y*GW+X;if(dw[n]<0){dw[n]=dw[c]+1;q[t++]=n}}}
 for(let j=0;j<NH;j++)for(let i=0;i<NW;i++){const x=i*S+S/2,y=j*S+S/2,c=(y/TC|0)*GW+(x/TC|0);if(m.WM[c])continue;
  let a=1+1.2*Math.max(0,1-dw[c]*TC/700)+.45*levelAt(x,y)+(inHill(x,y)?.3:0);const e=Math.min(x,y,WW-x,WH-y);if(e<600)a*=.4+.6*e/600;A[j*NW+i]=a}
 C.dw=dw;C.sc=(x,y)=>A[clamp(y/S|0,0,NH-1)*NW+clamp(x/S|0,0,NW-1)];
 let land=0;for(let i=0;i<N;i++)if(!m.WM[i])land++;C.land=land*TC*TC;C.target=C.D.copre*C.land/CT_COPRE_K}

// ----- lotti -----
function ctLotShape(C,T,W,H){const a=Math.max(W,H)/Math.min(W,H),o={};for(const k in T.lotti){const F=CT_LOTTI[k];if(F&&a>=F.asp[0]-.001&&a<=F.asp[1]&&Math.min(W,H)>=(F.min||0))o[k]=T.lotti[k]}return Object.keys(o).length?C.wp(o):'rett'}
function ctLot(C,x,y,a,W,H,th,sh){const c=Math.cos(a),s=Math.sin(a),T=CT_TEMI[th];sh=sh||ctLotShape(C,T,W,H);const g=CT_LOTTI[sh].mk(W,H,C);
 const L={x,y,a,c,s,W,H,sh,th,out:g.out,parts:g.parts};ctLotPlace(L,x,y);return L}
function ctLotPlace(L,x,y){L.x=x;L.y=y;const W=(p)=>[x+p[0]*L.c-p[1]*L.s,y+p[0]*L.s+p[1]*L.c];L.wp=L.out.map(W);L.bp=cRect(-L.W/2,-L.H/2,L.W/2,L.H/2).map(W);L.bb=cBB(L.bp)}
const ctToW=(L,u,v)=>[L.x+u*L.c-v*L.s,L.y+u*L.s+v*L.c];
// il lotto può stare lì? bordo della mappa, altri lotti (almeno gap), radure riservate, acqua (un fiume si scavalca; mare e laghi solo di poco)
function ctLotOK(C,L,gap,over,skip){const[x0,y0,x1,y1]=L.bb;if(x0<CT_BORDO||y0<CT_BORDO||x1>WW-CT_BORDO||y1>WH-CT_BORDO)return false;
 if(CT_PARTENZA&&(cPtIn(L.bp,START[0],START[1])||cEdgeD(L.bp,START[0],START[1])<CT_PARTENZA))return false;
 if(C.P&&C.P.partenza&&!ctFuoriBase(C,L))return false;
 for(const M2 of C.lots){if(M2===skip||M2.bb[0]>x1+gap||M2.bb[2]<x0-gap||M2.bb[1]>y1+gap||M2.bb[3]<y0-gap)continue;if(cPolyD(L.bp,M2.bp)<gap-.5)return false}
 for(const r of C.res)if(cPtIn(L.bp,r.x,r.y)||cEdgeD(L.bp,r.x,r.y)<r.rl)return false;
 return ctWaterOK(C,L,over==null?CT_SPORGE:over)}
function ctWaterOK(C,L,over,lim){const P=L.wp,[x0,y0,x1,y1]=cBB(P);let n=0,w=0;
 for(let y=y0+16;y<y1;y+=32)for(let x=x0+16;x<x1;x+=32){if(!cPtIn(P,x,y))continue;n++;if(!nearWater(x,y)||!inWater(x,y,0))continue;w++;if(riverCell(x,y))continue;
  if(seaU(x,y)>coastV(seaV(x,y))+over)return false;for(const l of C.m.lakes)if(inBlob(l,x,y,-over))return false}
 return n>0&&w/n<=(lim||CT_LOTTO_ACQUA)}
function ctAddLot(C,L,cl,G,span){L.id=C.lotN=(C.lotN||0)+1;L.cl=cl;L.g=G;L.span=span;C.lots.push(L);cl.lots.push(L);C.area+=L.W*L.H;
 if(G&&span)for(let i=span[0];i<=span[1];i++)for(let j=span[2];j<=span[3];j++)G.cells.set(gKey(i,j),L.id);return L}

// ----- griglie: colonne e righe nascono quando servono (larghezza a caso nelle misure della griglia), fra l'una e l'altra c'è una via (viale ogni 3-4) -----
const gKey=(i,j)=>(i+4096)*8192+(j+4096);
function ctGrid(C,x,y,a,cell,cl,W,H){const G={id:C.grids.length,x,y,a,c:Math.cos(a),s:Math.sin(a),cu:new Map(),cv:new Map(),gu:new Map(),gv:new Map(),cells:new Map(),cell,cl,vN:C.ri(CT_VIALE[0],CT_VIALE[1]),vP:C.ri(0,3)};
 if(W){G.cu.set(0,[-W/2,W/2]);G.cv.set(0,[-H/2,H/2])}C.grids.push(G);cl.grids.push(G);return G}
function gGap(C,G,ax,i){const M=ax?G.gv:G.gu;let g=M.get(i);if(g==null){const av=((i-G.vP)%G.vN+G.vN)%G.vN==0,R=av?CT_STRADA.av:CT_STRADA.st;g=C.rr(R[0],R[1]);M.set(i,g)}return g}
function gCol(C,G,ax,i){const M=ax?G.cv:G.cu;let r=M.get(i);if(r)return r;const w=C.rr(G.cell[0],G.cell[1]);
 if(i==0)r=[-w/2,w/2];else if(i>0){const p=gCol(C,G,ax,i-1),u0=p[1]+gGap(C,G,ax,i-1);r=[u0,u0+w]}else{const n=gCol(C,G,ax,i+1),u1=n[0]-gGap(C,G,ax,i);r=[u1-w,u1]}M.set(i,r);return r}
function gSpan(C,G,i0,i1,j0,j1,th){const u0=gCol(C,G,0,i0)[0],u1=gCol(C,G,0,i1)[1],v0=gCol(C,G,1,j0)[0],v1=gCol(C,G,1,j1)[1],cu=(u0+u1)/2,cv=(v0+v1)/2;
 if(u1-u0>CT_LOTTO_MAX||v1-v0>CT_LOTTO_MAX)return null;return ctLot(C,G.x+cu*G.c-cv*G.s,G.y+cu*G.s+cv*G.c,G.a,u1-u0,v1-v0,th)}
const gCenter=(C,G,i,j)=>{const u=(gCol(C,G,0,i)[0]+gCol(C,G,0,i)[1])/2,v=(gCol(C,G,1,j)[0]+gCol(C,G,1,j)[1])/2;return[G.x+u*G.c-v*G.s,G.y+u*G.s+v*G.c]};

// ----- 3) nuclei: ogni voce del piano diventa il primo quartiere di un gruppo, nel punto migliore lontano dagli altri nuclei -----
function ctCluster(C,it){const cl={id:C.cls.length,k:it.k,need:!!it.need,far:it.far||0,urb:it.k=='g',lots:[],grids:[],piazza:!!it.piazza,fails:0,done:false,ext:0};C.cls.push(cl);return cl}
function ctNuclei(C){const{R,rr}=C,nN=C.plan.length,Dsp=Math.sqrt(C.land/Math.max(1,nN))*.75;C.nuc=[];
 for(const it of C.plan){const cl=ctCluster(C,it);let ok=false;
  if(it.k=='p')ok=ctPortPlace(C,cl,it,Dsp);
  else{const th=it.k=='g'?(it.piazza?'piazza':'com'):it.k,T=CT_TEMI[th],cand=[];
   for(let t=0;t<320;t++){const p=landXY(R,220,320,220),x=p[0],y=p[1];if(wetCell(x,y))continue;const d=ctDS(x,y);
    if(it.far==2&&d<CT_LONTANO||it.far==1&&d<1700)continue;if(it.piazza&&C.keepP&&inWater(x,y,C.keepP.wet+40))continue;
    let s=C.sc(x,y);if(C.P&&C.P.sito)s*=C.P.sito(C,x,y,it);if(T.acqua)s*=1+Math.max(0,1-C.dw[(y/TC|0)*GW+(x/TC|0)]*TC/900);if(T.roccia&&C.K0.bioAt(x,y)==BIO.rock)s*=1.6;
    let dm=1e9;for(const q of C.nuc)dm=Math.min(dm,Math.hypot(q[0]-x,q[1]-y));s*=Math.pow(Math.min(1,dm/Dsp),1.4);
    if(it.need&&it.k=='g'&&C.cls.some(c=>c!==cl&&c.need&&c.k=='g'&&c.lots.length&&Math.hypot(c.x-x,c.y-y)<CT_SEP_CITTA))s*=.02;cand.push([s,x,y])}
   cand.sort((a,b)=>b[0]-a[0]);
   const rnd=!C.P&&it.k=='g'&&!it.piazza&&!it.need&&R()<(CT_CITTA_TONDA[C.D.n]||0),dR=rnd?rr(CT_CITTA_TONDA_D[0],CT_CITTA_TONDA_D[1]):0;   // centro città a cerchi concentrici
   for(const[,x,y]of cand.slice(0,50)){const sq=it.piazza?rr(560,640):dR,W=sq||(T.dim?rr(T.dim[0][0],T.dim[0][1]):rr(C.D.cella[0],C.D.cella[1])),H=sq||(T.dim?rr(T.dim[1][0],T.dim[1][1]):rr(C.D.cella[0],C.D.cella[1]));
    const a=R()*Math.PI,L=ctLot(C,x,y,a,W,H,th,dR?'tondo':it.piazza||T.dim&&!T.lotto0?'rett':T.lotto0?C.wp(T.lotto0):null);if(!ctLotOK(C,L,C.dist+40))continue;if(dR)L.round=1;
    const G=ctGrid(C,x,y,a,cl.urb?C.D.cella:[Math.min(W,H)*.8,Math.max(W,H)],cl,W,H);ctAddLot(C,L,cl,G,[0,0,0,0]);L.nuc=1;ok=true;break}}
  if(ok){const L=cl.lots[0];cl.x=L.x;cl.y=L.y;C.nuc.push([L.x,L.y])}else cl.done=true}}
// porto: sul mare, su un tratto di costa quasi dritto e senza foci di fiumi; i moli entrano in mare (terra in più: M.piers)
function ctPortPlace(C,cl,it,Dsp){const{R,rr,ri}=C,T=CT_TEMI.p,A=SIDE*Math.PI/2,W=rr(T.dim[0][0],T.dim[0][1]),H=rr(T.dim[1][0],T.dim[1][1]),cand=[];
 for(let v=700;v<=WH-700;v+=40){let c0=1e9,c1=-1e9;for(let dv=-W/2;dv<=W/2;dv+=40){const q=coastV(v+dv);c0=Math.min(c0,q);c1=Math.max(c1,q)}if(c1-c0<=CT_PORTO_COSTA)cand.push([c1-c0+R()*120,v,c0,c1])}
 cand.sort((a,b)=>a[0]-b[0]);   // prima i tratti di costa più dritti
 for(const[,v,c0,c1]of cand){if(C.m.rivers.some(rv=>Math.abs(rv.bv-v)<W/2+240))continue;const p=fromUV(c0-H/2+30,v);if(it.far==2&&ctDS(p[0],p[1])<CT_LONTANO)continue;
  if(C.nuc.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<Dsp*.6))continue;
  const L=ctLot(C,p[0],p[1],A-Math.PI/2,W,H,'p','rett'),sg=seaU(...ctToW(L,0,H/2))>seaU(...ctToW(L,0,-H/2))?1:-1,ext=Math.max(0,c1-c0-30);
  L.bp=cRect(-W/2,-H/2-(sg<0?ext:0),W/2,H/2+(sg>0?ext:0)).map(q=>ctToW(L,q[0],q[1]));L.bb=cBB(L.bp);   // l'ingombro comprende la banchina: altri lotti e strade la lasciano libera
  if(!ctLotOK(C,L,CT_DIST_MIN+40,c1-c0+80))continue;
  const piers=[],np=ri(2,3),gp=rr(280,340);
  for(let i=0;i<np;i++){const pv=v+(i-(np-1)/2)*gp,u1=coastV(pv)-40,L0=Math.min(rr(380,540),WW-70-u1);if(L0<200)continue;const Wp=rr(100,120),Lp=L0+CT_MOLO_TERRA,q=fromUV(u1+L0-Lp/2,pv);
   piers.push({x:q[0],y:q[1],a:A,c:Math.cos(A),s:Math.sin(A),L:Lp,L0,W:Wp,u1,pv})}
  if(!piers.length)continue;const G=ctGrid(C,p[0],p[1],L.a,[400,600],cl,W,H);ctAddLot(C,L,cl,G,[0,0,0,0]);L.nuc=1;L.piers=piers;C.m.piers.push(...piers);
  const ue=c0+20,D=c1+14-ue;if(D>=40){const n=Math.ceil(W/Math.max(D,140)),sw=W/n;   // banchina dritta dal lotto all'acqua: a tratti quasi quadrati di molo (M.piers: contano come terra)
   for(let k=0;k<n;k++){const q=fromUV(ue+D/2,v-W/2+sw*(k+.5));const qy={x:q[0],y:q[1],a:A,c:Math.cos(A),s:Math.sin(A),L:D,L0:D,W:sw+2,u1:ue,pv:v-W/2+sw*(k+.5),quay:1};C.m.piers.push(qy);(L.quays=L.quays||[]).push(qy)}}
  return true}
 return false}
// radure delle missioni (campo keep con kinds): uno spazio libero vicino a un gruppo lontano dalla partenza; né lotti né strade ci vanno
function ctReserve(C){const P=C.keepP;if(!P||P.ds)return;const{R,rr}=C;let n=0;
 if(P.list){const Q=misKeepL(R,P,(x,y,r)=>!C.lots.some(L=>cPtIn(L.bp,x,y)||cEdgeD(L.bp,x,y)<r+70)&&dryDisc(x,y,r));if(Q)for(const q of Q)C.res.push({x:q.x,y:q.y,rl:q.cl+60,rr:q.cl+25,r:q.cl,cl:{}});return}   // radure di misure diverse (Superarma)
 for(const cl of C.cls){if(n>=P.n)break;if(!cl.lots.length||!P.kinds.includes(cl.k)||ctDS(cl.x,cl.y)<OBJ_MIN+150)continue;if(C.res.some(r=>Math.hypot(r.x-cl.x,r.y-cl.y)<1300))continue;
  for(let t=0;t<300;t++){const a=R()*TAU,d=rr(Math.max(P.d0,Math.hypot(cl.lots[0].W,cl.lots[0].H)/2+P.cl+60),P.rd+200),x=cl.x+Math.cos(a)*d,y=cl.y+Math.sin(a)*d;
   if(x<300||y<300||x>WW-300||y>WH-300||ctDS(x,y)<OBJ_MIN+60||inWater(x,y,P.wet+P.cl))continue;const rl=P.cl+(P.road||0)+80;
   if(C.lots.some(L=>cPtIn(L.bp,x,y)||cEdgeD(L.bp,x,y)<rl))continue;C.res.push({x,y,rl,rr:P.cl+(P.road||0)+30,r:P.cl+40,cl});n++;break}}}

// ----- 4) crescita: i quartieri nascono accanto a quelli del loro gruppo; allineati (stessa griglia, via in comune) con probabilità CT_ALLINEA, altrimenti di traverso -----
function ctUrbTheme(C,cl,x,y){const d=Math.hypot(x-cl.x,y-cl.y)/Math.max(300,cl.R||600);for(const r of C.urb)if(d<=r.fino)return C.wp(r.w);return 'res'}
function ctGrow(C){const{R,rr,ri}=C;let rest=C.target-C.area;const U=C.cls.filter(c=>c.urb&&c.lots.length);let wt=0;for(const c of U){c.w=rr(.6,1.5)*(c.need?1.3:1);wt+=c.w}
 for(const c of U){c.tA=Math.max(0,rest)*c.w/Math.max(.001,wt)*.88;c.R=Math.sqrt((c.tA+c.lots[0].W*c.lots[0].H)/Math.PI)}
 if(C.P)for(const c of U){c.nM=ri(C.D.gruppo[0],C.D.gruppo[1]);c.tA=1e12;c.R=300+c.nM*90}   // pianeti: gruppi contati in quartieri, non in superficie
 for(const c of C.cls)if(!c.urb&&c.lots.length){const g=C.cre[c.k];c.ext=g?ri(g[0],g[1]):0;c.eth=g?g[2]:null}
 for(let round=0;round<4000;round++){let any=false;
  for(const cl of C.cls){if(cl.done||!cl.lots.length)continue;
   if(cl.urb){if(cl.area0==null)cl.area0=0;if(cl.nM?cl.lots.length>=cl.nM:cl.area0>=cl.tA||C.area>=C.target){cl.done=true;continue}}
   else if(cl.ext<=0){cl.done=true;continue}
   any=true;const B=cl.lots[R()*cl.lots.length|0],th=cl.urb?null:cl.eth,L=ctStep(C,cl,B,th,false);
   if(L){cl.fails=0;if(cl.urb)cl.area0+=L.W*L.H;else cl.ext--}else if(++cl.fails>40)cl.done=true}
  if(!any)break}
 if(C.P)ctPiccoli(C)}
// un passo di crescita da un lotto B: allineato (cella libera della sua griglia) o di traverso (nuova griglia)
function ctStep(C,cl,B,th,minor){if(C.P)return ctAttachP(C,cl,B,th);return C.R()<CT_ALLINEA?(ctAligned(C,cl,B.g,th,minor)||ctAttach(C,cl,B,th,minor)):(ctAttach(C,cl,B,th,minor)||ctAligned(C,cl,B.g,th,minor))}
function ctAligned(C,cl,G,th,minor){if(!G)return null;const{R}=C,best=[];
 for(const[k,id]of G.cells){if(id<0)continue;const i=Math.floor(k/8192)-4096,j=k%8192-4096;
  for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+di,J=j+dj;if(G.cells.has(gKey(I,J)))continue;let n4=0,n8=0;
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const q=G.cells.get(gKey(I+a,J+b));if(q!=null&&q>=0){if(!a||!b)n4++;else n8++}}
   const p=gCenter(C,G,I,J);best.push([n4*2+n8*.5+C.sc(p[0],p[1])*.4+R()*1.2-Math.hypot(p[0]-cl.x,p[1]-cl.y)/1600,I,J])}}
 if(!best.length)return null;best.sort((a,b)=>b[0]-a[0]);
 for(const[,I,J]of best.slice(0,4)){const p=gCenter(C,G,I,J),T0=th||(cl.urb?ctUrbTheme(C,cl,p[0],p[1]):cl.k),tm=minor&&cl.urb?C.wp(CT_MIN_W):T0;
  const u=R(),tp=u<CT_UNISCI[0]?0:u<CT_UNISCI[0]+CT_UNISCI[1]?1:2,spans=[];
  if(tp==2)spans.push([I-1,I,J-1,J],[I,I+1,J-1,J],[I-1,I,J,J+1],[I,I+1,J,J+1]);if(tp>=1)spans.push([I-1,I,J,J],[I,I+1,J,J],[I,I,J-1,J],[I,I,J,J+1]);spans.push([I,I,J,J]);
  for(const s of spans){let free=true;for(let i=s[0];i<=s[1]&&free;i++)for(let j=s[2];j<=s[3];j++)if(G.cells.has(gKey(i,j))){free=false;break}if(!free)continue;
   const L=gSpan(C,G,s[0],s[1],s[2],s[3],tm);if(!L||Math.min(L.W,L.H)<(minor?CT_LOTTO_MIN[1]:CT_LOTTO_MIN[0])||!ctLotOK(C,L,CT_DIST_MIN))continue;L.minor=minor;return ctAddLot(C,L,cl,G,s)}
  G.cells.set(gKey(I,J),-1)}
 return null}
function ctAttach(C,cl,B,th,minor){const{R,rr}=C,cs=(cl.urb?C.D.cella:B.g?B.g.cell:C.D.cella).map(v=>v*(minor?CT_MINORE:1)),sides=[0,1,2,3].sort(()=>0).map(k=>[R(),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
 for(const sd of sides){const W=rr(cs[0],cs[1]),H=rr(cs[0],cs[1]),a0=R()*Math.PI,dq=((a0-B.a)%(Math.PI/2)+Math.PI)%(Math.PI/2),df=Math.min(dq,Math.PI/2-dq),a=df<CT_ALLINEA_ANG*Math.PI/180?a0-(dq<Math.PI/4?dq:dq-Math.PI/2):a0,lu=sd<2,sg=sd%2?1:-1,nx=lu?B.c*sg:-B.s*sg,ny=lu?B.s*sg:B.c*sg,tx=-ny,ty=nx,hb=lu?B.W/2:B.H/2,sl=lu?B.H:B.W;
  const th2=Math.atan2(ny,nx)-a,e=Math.abs(W/2*Math.cos(th2))+Math.abs(H/2*Math.sin(th2)),d=hb+CT_DIST_MIN+e+6,o=rr(-.3,.3)*sl,x=B.x+nx*d+tx*o,y=B.y+ny*d+ty*o;
  const T0=th||(cl.urb?ctUrbTheme(C,cl,x,y):cl.k),tm=minor&&cl.urb?C.wp(CT_MIN_W):T0,L=ctLot(C,x,y,a,W,H,tm);
  for(let k=0;k<3;k++){const dd=cPolyD(L.bp,B.bp);if(dd<=CT_DIST_MIN+8)break;ctLotPlace(L,L.x-nx*(dd-CT_DIST_MIN-3),L.y-ny*(dd-CT_DIST_MIN-3))}
  if(Math.min(L.W,L.H)<(minor?CT_LOTTO_MIN[1]:CT_LOTTO_MIN[0])||!ctLotOK(C,L,CT_DIST_MIN))continue;const G=ctGrid(C,L.x,L.y,a,cs,cl,W,H);L.minor=minor;return ctAddLot(C,L,cl,G,[0,0,0,0])}
 return null}
// quartieri minori: riempiono fino alla quota della densità, accanto ai quartieri già fatti (soprattutto di città)
function ctFill(C){const k=C.D.minori;if(!k)return;const{R}=C,U=C.lots.filter(L=>L.cl.urb);if(!U.length)return;let fails=0;
 while(C.area<C.target&&fails<CT_PROVE*k){const A0=R()<.85?U:C.lots,B=A0[R()*A0.length|0],cl=B.cl,L=ctStep(C,cl,B,cl.urb?null:'piazzale',true);if(L){fails=0;if(cl.urb)U.push(L)}else fails++}}
// borghi: piccoli gruppi urbani isolati in campagna
function ctBorghi(C){const{R,rr,ri}=C,n=ri(C.D.borghi[0],C.D.borghi[1]);
 for(let b=0;b<n;b++){const cl=ctCluster(C,{k:'g'});cl.R=500;let done=false;
  for(let t=0;t<200&&!done;t++){const p=landXY(R,260,340,260),x=p[0],y=p[1];if(wetCell(x,y)||C.lots.some(L=>Math.hypot(L.x-x,L.y-y)<900))continue;
   const cs=C.D.cella.map(v=>v*CT_MINORE),W=rr(cs[0],cs[1]),H=rr(cs[0],cs[1]),a=R()*Math.PI,L=ctLot(C,x,y,a,W,H,C.pick(['res','old','res']));if(!ctLotOK(C,L,CT_DIST_MIN+40))continue;
   const G=ctGrid(C,x,y,a,cs,cl,W,H);ctAddLot(C,L,cl,G,[0,0,0,0]);L.minor=true;cl.x=x;cl.y=y;done=true;for(let k=0,m=ri(1,3);k<m;k++)ctStep(C,cl,cl.lots[R()*cl.lots.length|0],null,true)}
  if(!done)C.cls.pop()}}

// ----- 5) edifici: il tema sceglie lo schema adatto al lotto, lo schema mette i posti, il motore li riempie con forme del tema -----
function ctPals(C,T){if(T.pals)return T.pals.slice();const f=C.pick(T.tinte),h0=C.rr(f[0],f[1]),s0=C.rr(f[2],f[3]),l0=C.rr(f[4],f[5]),o=[];
 for(let i=0;i<3;i++){const h=h0+C.rr(-10,10),s=s0+C.rr(-5,5),l=l0+C.rr(-5,5);BPAL.push([hsl(h,s,l),hsl(h,s*.85,l+15)]);o.push(BPAL.length-1)}return o}
const ctPave=(C,f)=>{const h=C.rr(f[0],f[1]),s=C.rr(f[2],f[3]),l=C.rr(f[4],f[5]);return[hsl(h,s,l),hsl(h,s,l-7)]};
// kit degli schemi (vedi PARTE 4)
function skKit(C,w,h){const S=[],AL=CT_VICOLO+6;
 return{w,h,AL,c:C,S,fit:(L,t,g,mx)=>{let n=clamp(Math.round((L+g)/(t+g)),1,mx||12);if(n>1&&(L-(n-1)*g)/n<Math.min(t*.8,t-12))n--;const b=(L-(n-1)*g)/n;return{n,b,at:k=>-L/2+b/2+k*(b+g)}},
  b:(u,v,w2,h2,a,f,o)=>{if(w2>=20&&h2>=20)S.push(Object.assign({k:'b',u,v,w:w2,h:h2,a:a||0,f:f||'A'},o||{}))},
  bar:(x1,y1,x2,y2,t,o)=>S.push(Object.assign({k:'poly',pts:dBar(x1,y1,x2,y2,t)[1]},o||{})),poly:(pts,o)=>S.push(Object.assign({k:'poly',pts},o||{})),
  arc:(cx,cy,r0,r1,t0,t1,o)=>S.push(Object.assign({k:'arc',cx,cy,r0,r1,t0,t1},o||{})),sp:(u,v,w2,h2,a,s,o)=>S.push({k:'sp',u,v,w:w2,h:h2,a:a||0,s,o:o||{},must:o&&o.must,g:o&&o.g}),
  cont:(u0,u1,v,ny,o)=>{let u=u0;while(u+56<=u1+.5){if(C.R()<CT_CONT_BUCO){u+=56*C.ri(1,2);continue}const nx=Math.min(C.ri(1,4),Math.floor((u1-u+.5)/56));if(nx<1)break;   // fila di container a blocchi, con varchi casuali (container mancanti)
    S.push({k:'sp',u:u+nx*28,v,w:nx*56,h:ny*24,a:0,s:'cont',o:o||{}});u+=nx*56+(C.R()<CT_CONT_STACCO?C.ri(1,2)*56:0)}},
  road:(pts,w)=>S.push({k:'road',pts,w}),   // strada vera dentro il lotto (lotti tondi): si stende dopo le strade (ctCerchi)
  wall:(u,v,len,th,a,pal)=>S.push({k:'wall',u,v,len,th,a,g:1,must:1,pal}),   // muro vero (arena)
  prop:(s,u,v,w2,h2,a,o)=>S.push({k:'sp',pr:1,u,v,w:w2,h:h2,a:a||0,s,o:o||{},must:o&&o.must,g:o&&o.g}),   // pianeti: oggetto disegnato in AGcity.js (tubo, nastro, serra, parabola...)
  plat:f=>S.push({k:'plat',f}),ex:(t,u,v,o)=>S.push({k:'ex',t,u,v,a:0,o:o||{}}),   // pianeti: forma del ponte (stazione orbitale) · segno nel paesaggio (cratere, barriera, geyser, scafo)
  tree:(u,v,r)=>S.push({k:'tree',u,v,r}),rock:(u,v,r)=>S.push({k:'rock',u,v,r}),flat:f=>S.push({k:'flat',f})}}
// posti dello schema → coordinate del lotto (schema ruotato di 90°: (u,v) → (−v,u)) e spostati
const slRot=q=>{const r=p=>[-p[1],p[0]],o=Object.assign({},q);
 if(q.k=='flat'||q.k=='plat'){const f=Object.assign({},q.f);if(f.pts)f.pts=f.pts.map(r);if(f.x!=null){const p=r([f.x,f.y]);f.x=p[0];f.y=p[1];f.a=(f.a||0)+Math.PI/2}o.f=f;return o}
 if(q.k=='poly'||q.k=='road'){o.pts=q.pts.map(r);return o}if(q.k=='arc'){const p=r([q.cx,q.cy]);o.cx=p[0];o.cy=p[1];o.t0=q.t0+Math.PI/2;o.t1=q.t1+Math.PI/2;return o}
 const p=r([q.u,q.v]);o.u=p[0];o.v=p[1];if(o.a!=null)o.a=(q.a||0)+Math.PI/2;return o};
const slMove=(q,du,dv)=>{const o=Object.assign({},q),t=p=>[p[0]+du,p[1]+dv];
 if(q.k=='flat'||q.k=='plat'){const f=Object.assign({},q.f);if(f.pts)f.pts=f.pts.map(t);if(f.x!=null){f.x+=du;f.y+=dv}o.f=f;return o}
 if(q.k=='poly'||q.k=='road'){o.pts=q.pts.map(t);return o}if(q.k=='arc'){o.cx+=du;o.cy+=dv;return o}o.u+=du;o.v+=dv;return o};
function ctRun(C,nm,w,h,base){const S=CT_SCHEMI[nm],rot=h>w&&!S.nogira,sw=rot?h:w,sh=rot?w:h,tr=p=>rot?[p[1],-p[0]]:p;
 const K=skKit(C,sw,sh);K.inner=base.inner.map(tr);K.mo=base.mo||0;K.rect=base.rect;
 K.Q=()=>K._q||(K._q=K.rect?cRect(-sw/2,-sh/2,sw/2,sh/2):ctInset(K.inner,K.mo));K.inQ=(u,v,r)=>cInside(K.Q(),u,v,r||0);K.spans=(v0,v1)=>ctSpans(K.Q(),v0,v1);
 K.parts=(base.parts||[]).map(r=>{const a=tr([r[0],r[1]]),b=tr([r[2],r[3]]);return[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]});
 K.sub=(n2,cu,cv,pw,ph)=>{for(const q of ctRun(C,n2,pw,ph,{inner:cRect(-pw/2,-ph/2,pw/2,ph/2),parts:[],rect:true}))K.S.push(slMove(q,cu,cv))};
 S.f(K);return rot?K.S.map(slRot):K.S}
// intervalli in u dove la fascia orizzontale v0..v1 sta tutta dentro il poligono Q (anche concavo): le file degli schemi seguono la forma del lotto
function ctSpans(Q,v0,v1){const vs=[v0+.01,(v0+v1)/2,v1-.01];for(const p of Q)if(p[1]>v0&&p[1]<v1)vs.push(p[1]+.01,p[1]-.01);let I=null;
 for(const v of vs){const X=[];for(let i=0,j=Q.length-1;i<Q.length;j=i++){const a=Q[j],b=Q[i];if((a[1]>v)!=(b[1]>v))X.push(a[0]+(v-a[1])/(b[1]-a[1])*(b[0]-a[0]))}X.sort((p,q)=>p-q);
  const J=[];for(let k=0;k+1<X.length;k+=2)J.push([X[k],X[k+1]]);
  if(!I)I=J;else{const O=[];for(const a of I)for(const b of J){const l=Math.max(a[0],b[0]),r=Math.min(a[1],b[1]);if(r>l)O.push([l,r])}I=O}if(!I.length)break}
 return I||[]}
function ctPickSchema(C,T,L,iw,ih){const lw=Math.max(iw,ih),lh=Math.min(iw,ih),asp=lw/lh,O={};if(!C.P&&L.sh=='tondo'&&lh>=CT_SCHEMI.cerchi.min[1]&&(L.round||C.R()<CT_CERCHI[1]))return 'cerchi';if(!C.P&&T.k=='g'&&!/park|piazza$/.test(L.th)&&lw>=360&&lh>=260&&C.R()<CT_SATELLITI)return 'satelliti';
 for(const k in T.schemi){const S=CT_SCHEMI[k];if(!S)continue;const ok=S.sh=='*'||(S.sh=='#'?L.sh=='rett':(' '+S.sh+' ').includes(' '+L.sh+' '));if(!ok)continue;
  const mw=S.nogira?iw:lw,mh=S.nogira?ih:lh;if(mw<S.min[0]||mh<S.min[1]||(S.max&&(mw>S.max[0]||mh>S.max[1]))||(S.asp&&asp>S.asp))continue;O[k]=T.schemi[k]}
 if(!C.P&&T.k=='g'&&lw>=700&&lh>=480&&(L.sh=='rett'||L.sh=='smussato')&&C.R()<.55)return 'blocchi';
 return Object.keys(O).length?C.wp(O):C.P?ctRiserva(C,lw,lh,1):lw>=180&&lh>=150?'griglia':'singolo'}
// forma del catalogo per un posto: f = famiglia (L, C, A), nome di una forma o 'cx'; big = forme grandi del tema
function ctShape(C,T,f,w,h,big){const asp=Math.max(w,h)/Math.min(w,h),mn=Math.min(w,h),fits=k=>{const F=CT_FORME[k];return F&&asp>=F.asp[0]-.02&&asp<=F.asp[1]+.02&&mn>=(F.min||48)};
 if(f=='cx')return mn>=90?'cx':fits('rett')?'rett':null;
 if(f=='rett')f='L';   // 'L' e 'rett' dagli schemi valgono come famiglia (edifici allungati), non come forma fissa
 if(f!='L'&&CT_FORME[f])return fits(f)?f:fits('rett')?'rett':null;
 const W0=big&&T.grandi?T.grandi:T.forme,o={},U=C._used||{};
 for(const k in CT_FORME){if(k=='cx')continue;const F=CT_FORME[k];if(F.al&&!W0[k]||!fits(k))continue;const inF=f=='A'||F.fam.includes(f),V=C.P?C.P.varieta:CT_VARIETA;o[k]=(W0[k]||V)*(inF?1:CT_VARIETA)}   // anche forme fuori dal tema o dalla famiglia, con peso basso: più varietà
 if(mn>=70&&(!C.P||W0.cx))o.cx=(W0.cx||CT_VARIETA)*CT_COMPLESSI;
 for(const k in o)o[k]/=1+CT_RIPETI*(U[k]||0);   // una forma già usata nel lotto pesa meno
 if(!Object.keys(o).length)return fits('rett')?'rett':null;const k=C.wp(o);U[k]=(U[k]||0)+1;return k}
function ctHouse(C,L,T,x,y,A,D,shape,w,h){const g=dPrims(D),o={t:'b',ty:'house',shape,x,y,w,h,a:A,c:Math.cos(A),s:Math.sin(A),r:g.r,pr:g.pr,an:g.an,hp:Math.max(60,Math.round(w*h/25)),sp:0,
  pal:C.pick(L.pals),tw:T.tw,is:0,fz:T.fz,zk:T.zk,grp:0,rf:0,_d:D};
 if(Math.min(...g.an.map(q=>Math.min(q[2],q[3])))>=12){let d1=C.ri(0,10),d2=C.ri(0,9);if(d2>=d1)d2++;o.dec=[d1,d2]}
 if((shape=='rett'||shape=='quad')&&w>=150&&h>=150)o.rf=C.ri(0,3);
 if(C.P){if(shape=='cerchio'||shape=='ottagono'||shape=='esagono'&&!C.P.esa){if(C.R()<C.P.cupole){o.th='dome';o.v=C.ri(0,3)}}else if(shape=='capsula'||shape=='esagono'){o.th=shape=='capsula'?'capsula':'esa';o.v=C.ri(0,3)}else if(shape=='arco'){o.th='arcata';o.v=C.ri(0,3);o.pk=D.length+'_'+D.map(d=>Math.round(d[1][0][0]/4)+'.'+Math.round(d[1][0][1]/4)).join('_')}}   // pianeti: cupole, capsule, moduli esagonali
 return o}
function ctSpecialW(C,x,y,A,s,w,h,ex,L,T){const g=bgeomEx(s,w,h),sp=SPEC[s]||300,o={t:'b',ty:s,shape:s,x,y,w,h,a:A,c:Math.cos(A),s:Math.sin(A),r:g.r,pr:g.pr,an:g.an,
  hp:Math.round(sp*Math.max(.7,Math.sqrt(w*h)/110)),sp:1,pal:L?C.pick(L.pals):0,tw:0,is:0,fz:T?T.fz:2,zk:T?T.zk:null};
 if(ex)for(const k in ex)if(k!='must')o[k]=ex[k];if(s=='cont'&&!o.cc)o.cc=Array.from({length:Math.max(1,Math.round(w/56))*Math.max(1,Math.round(h/24))},()=>C.ri(0,9));return o}
// rimpicciolisce un edificio attorno al suo centro (fattore k sulla misura attuale)
function ctScale(o,k){o.w*=k;o.h*=k;if(o.sp||!o._d){const g=(o.sp?bgeomEx:bgeom)(o.shape,o.w,o.h);o.r=g.r;o.pr=g.pr;o.an=g.an}
 else{o._d=o._d.map(d=>d[0]=='g'?['g',d[1].map(p=>[p[0]*k,p[1]*k])]:d[0]=='r'?['r',d[1]*k,d[2]*k,d[3]*k,d[4]*k]:['c',d[1]*k,d[2]*k,d[3]*k]);const g=dPrims(o._d);o.r=g.r;o.pr=g.pr;o.an=g.an;o.hp=Math.max(60,Math.round(o.w*o.h/25))}
 o._cp=null}
const ctClone=o=>{const q=Object.assign({},o);q._cp=null;return q};
// punti dell'impronta (ogni st px) e del contorno (vertici dei pezzi e 8 punti dei cerchi), in coordinate mondo
function ctFoot(o,st){const P=[];for(let u=-o.r;u<=o.r;u+=st)for(let v=-o.r;v<=o.r;v+=st)if(bsd(o,u,v)<0)P.push(toWorld(o,u,v));if(!P.length)P.push([o.x,o.y]);return P}
function ctRim(o){const P=[];for(const q of cPieces(o)){if(q.c){for(let i=0;i<8;i++)P.push([q.x+Math.cos(i*.785)*q.r,q.y+Math.sin(i*.785)*q.r])}else P.push(...q.P)}return P}
const ctWet=(o)=>{const F=ctFoot(o,16);let n=0;for(const p of F)if(nearWater(p[0],p[1])&&inWater(p[0],p[1],0))n++;return n/F.length};
// piano dell'arredo di un piazzale: tema (GSLT) e stradine (0 anello · 1 corsie · 2 reticolo · 3 anello con raggi · 4 canale · 5 stradina · 6 vasca) scelti dal quartiere, evitando gli ultimi usati
function ctSlabPlan(C,th){const P=CT_TEMI[th].arr||CT_ARREDO[th]||CT_ARREDO[CT_TEMI[th].k]||CT_ARREDO.res,R=C._thR||(C._thR=[]),o={};for(const k of P.th)o[k]=R.includes(k)?.15:1;
 const t=C.wp(o);R.push(t);if(R.length>4)R.shift();const veh=GSLT[t]&&GSLT[t].veh,st=C.R()<(C.P?C.P.canali||0:CT_CANALI)?4:+C.wp(veh?{0:2,1:3,2:2}:P.st);   // circa un piazzale su tre ha il canale
 return{th:t,big:1,st,lnF:C.R()<CT_STRADINE?1:0}}
// rocce sparse nei lotti dove ha senso (parchi, ville, campagna, cave, basi): fuori da edifici e strade
function ctRocks(C,L){if(L.nudo||C.P&&C.P.rocce===0)return;const T=CT_TEMI[L.th],k=Math.max(CT_ROCCE_MIN,CT_ROCCE[L.th]!=null?CT_ROCCE[L.th]:CT_ROCCE[T.k]||0)*2;if(L.th=='a'||L.th=='piazza'||L.rings||L.schema=='castello')return;const m=C.m,n=Math.round(L.W*L.H/60000*k*C.rr(.4,1.4));
 for(let i=0;i<n;i++){const p=ctToW(L,C.rr(-.45,.45)*L.W,C.rr(-.45,.45)*L.H),sz=C.rr(10,26)*CT_ROCCE_SC;if(!cInside(L.wp,p[0],p[1],sz)||onRoad(p[0],p[1],sz+6)||ctFlatHit(C,p[0],p[1],sz))continue;
  if(qobs(p[0],p[1],sz+60,[]).some(o=>o.t=='b'&&!o.dead&&cGap(o,{x:p[0],y:p[1],r:sz,pr:[{k:'c',x:0,y:0,a:sz}],c:1,s:0})<CT_VICOLO))continue;
  const n0=m.obs.length;C.K0.rock(p[0],p[1],sz);for(let j=n0;j<m.obs.length;j++){m.obs[j].lt=1;m.obs[j].lot=L.id}}}
function ctBuild(C,L){const T=CT_TEMI[L.th],m=C.m;L.pals=ctPals(C,T);L.walled=C.R()<T.muro&&!L.round;const mg=L.walled?CT_MARGINE_MURO:C.rr(CT_MARGINE[0],CT_MARGINE[1]);L.mg=mg;
 const t=T.t==5?0:T.t,nF0=m.flat.length;
 // piazzali arredati come nel vecchio generatore (gDecor: texture e tonalità del kit della zona, bordi, stradine, canali, vasche, aree del tema, arredi attorno agli edifici)
 if(L.sh=='rett')m.flat.push({_lot:L.id,k:'slab',t,x:L.x,y:L.y,w:L.W,h:L.H,a:L.a,soft:1,box:1,tn:C.ri(0,5),zk:T.zk,ch:T.ch,...ctSlabPlan(C,L.th)});
 else{   // lotto non rettangolare: prima il pavimento del lotto, poi SOPRA il piazzale arredato inscritto, con lo stesso pavimento (stesso centro, colore e kit) e senza cornice: l'arredo sta sopra a tutto
  let cx=0,cy=0;for(const q of L.wp){cx+=q[0]/L.wp.length;cy+=q[1]/L.wp.length}const col=ctPave(C,T.pave);
  m.flat.push({_lot:L.id,k:'pslab',pts:L.wp,t,ch:T.ch,zk:T.zk,col,a:L.a});
  let w=L.W,h=L.H;for(let i=0;i<14;i++){const Q=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(q=>[cx+q[0]*L.c-q[1]*L.s,cy+q[0]*L.s+q[1]*L.c]);if(Q.every(q=>cInside(L.wp,q[0],q[1],6)))break;w*=.92;h*=.92}
  if(Math.min(w,h)>=120)m.flat.push({_lot:L.id,k:'slab',t,x:cx,y:cy,w,h,a:L.a,soft:1,box:0,tn:C.ri(0,5),col,zk:T.zk,ch:T.ch,...ctSlabPlan(C,L.th)})}
 const nF1=m.flat.length,iw=L.W-2*mg,ih=L.H-2*mg;if(iw<60||ih<60)return;
 const base={inner:L.out,parts:L.parts,mo:mg,rect:L.sh=='rett'};let best=null;
 if(L.round&&Math.min(iw,ih)>=CT_SCHEMI.cerchi.min[1])best=ctTry(C,L,T,'cerchi',iw,ih,base);   // centro a cerchi concentrici: sempre quello schema, senza riserve
 else for(let k=0;k<CT_PROVE_SCHEMA;k++){const f=k-CT_PROVE_SCHEMA+4,nm=f>0?(C.P?ctRiserva(C,Math.max(iw,ih),Math.min(iw,ih),f):ctFallback(iw,ih,f)):L.force||(k%2&&best?best.nm:ctPickSchema(C,T,L,iw,ih));if(!nm)continue;const P=ctTry(C,L,T,nm,iw,ih,base);   // prove: schemi completi prima di tutto
  if(!best||P.full&&!best.full||P.full==best.full&&P.cov>best.cov)best=P;if(P.ok)break}
 if(!best.full&&!CT_SCHEMI[best.nm].nogira&&!CT_SCHEMI[best.nm].libero)for(const b of best.B)b.dead=1;   // nessuno schema completo: niente edifici a metà (resta il piazzale)
 if(C.P){L.nudo=T.suolo===0&&best.nm!='grande'||!!CT_SCHEMI[best.nm].nudo;if(L.nudo)m.flat.splice(nF0,nF1-nF0);ctSegni(C,L,best)}   // pianeti: quartiere senza piazzale (moduli posati sul terreno) · ponte e segni nel paesaggio
 L.schema=best.nm;L.cov=best.cov;if(best.nm=='castello')L.walled=false;   // il castello arriva fino alla strada: niente recinzione del lotto
 L.rings=best.Rd&&best.Rd.length?best.Rd.map(q=>({w:q.w,pts:q.pts.map(p=>ctToW(L,p[0],p[1]))})):null;
 for(const f of best.F)ctFlat(C,L,f);for(const q of best.Rk){const p=ctToW(L,q.u,q.v),n0=m.obs.length;C.K0.rock(p[0],p[1],q.r);for(let j=n0;j<m.obs.length;j++){m.obs[j].lt=1;m.obs[j].lot=L.id}}   // rocce dello schema: del lotto (la pulizia finale non le toglie)
 for(const b of best.B){if(b.dead)continue;const o=b.o;o.lot=L.id;if(b.bar)o.barC=1;ctAddObs(C,o);if(o.ty=='house')m.blds.push(o)}
 if(L.piers)ctPortSea(C,L,T);
 ctRocks(C,L);ctInfill(C,L,T);
 for(const q of best.Tr){const p=ctToW(L,q.u,q.v);ctTree(C,p[0],p[1],q.r,L)}}
// schemi di riserva quando quello scelto lascia il lotto quasi vuoto (forma del lotto difficile)
function ctFallback(iw,ih,k){const lw=Math.max(iw,ih),lh=Math.min(iw,ih),O=[];if(lw>=260&&lh>=220)O.push('satelliti');if(lw>=180&&lh>=150)O.push('griglia');if(lw>=200&&lh>=180)O.push('cluster');if(lw<=620)O.push('singolo');return O[k-1]||null}
// prova uno schema: posti → edifici controllati (dentro il lotto, poco sull'acqua, fuori dalle zone riservate, vicoli). cov = quota dell'area utile coperta
function ctTry(C,L,T,nm,iw,ih,base){C._used={};const S=CT_SCHEMI[nm],slots=ctRun(C,nm,iw,ih,base),B=[],Tr=[],F=[],Rk=[],Rd=[],Pl=[],Ex=[];
 for(const q of slots){
  if(q.k=='road'){Rd.push(q);continue}
  if(q.k=='flat'){F.push(q.f);continue}
  if(q.k=='plat'){Pl.push(q.f);continue}if(q.k=='ex'){Ex.push(q);continue}
  if(q.k=='tree'){Tr.push(q);continue}
  if(q.k=='rock'){Rk.push(q);continue}
  let o=null;
  if(q.k=='b'){let w=q.w,h=q.h;if(!q.g){w=Math.max(w*(1-C.rr(0,CT_VARIA)),Math.min(w,58));h=Math.max(h*(1-C.rr(0,CT_VARIA)),Math.min(h,58))}const sh=ctShape(C,T,q.f,w,h,q.big);if(!sh||Math.min(w,h)<52)continue;
   const D=dMir(ctPieces(sh,w,h,C),q.mx,q.my),p=ctToW(L,q.u,q.v);o=ctHouse(C,L,T,p[0],p[1],L.a+q.a,D,sh,w,h);if(q.th){o.th=q.th;o.v=q.v0!=null?q.v0:C.ri(0,3)}}
  else if(q.pr){const p=ctToW(L,q.u,q.v);o=ctProp(C,p[0],p[1],L.a+q.a,q.s,q.w,q.h,q.o)}
  else if(q.k=='sp'){const p=ctToW(L,q.u,q.v);o=ctSpecialW(C,p[0],p[1],L.a+q.a,q.s,q.w,q.h,q.o,L,T)}
  else if(q.k=='wall'){const p=ctToW(L,q.u,q.v);o=ctWallPiece(C,p[0],p[1],q.len,q.th,L.a+q.a);if(q.pal)o.pal=q.pal}   // pal: muri con un colore proprio (es. pietra scura del castello)
  else if(q.k=='poly'||q.k=='arc'){const D0=q.k=='poly'?[['g',q.pts]]:dArc(q.cx,q.cy,q.r0,q.r1,q.t0,q.t1),A=[].concat(...D0.map(d=>d[1])),bb=cBB(A),gx=(bb[0]+bb[2])/2,gy=(bb[1]+bb[3])/2,w=bb[2]-bb[0],h=bb[3]-bb[1];
   if(Math.min(w,h)<40)continue;const p=ctToW(L,gx,gy);o=ctHouse(C,L,T,p[0],p[1],L.a,dMove(D0,-gx,-gy),q.k=='poly'?'poligono':'arco',w,h)}
  if(!o)continue;if(q.nfz)o.nfz=1;B.push({o,g:q.g?q.g:0,must:!!q.must,bar:!!q.bar,wat:!!(q.o&&q.o.wat),free:!!(q.o&&q.o.vuoto)});
}
 // dentro il lotto e non troppo sull'acqua: se sporge si prova più piccolo, poi si toglie
 for(const b of B){if(b.free)continue;const o=b.o;let ok=false;for(const k of[1,.86,.74]){if(k<1)ctScale(o,.86);if(ctRim(o).every(p=>cInside(L.wp,p[0],p[1],2))&&(b.wat||ctWet(o)<=CT_EDIF_ACQUA)&&!C.res.some(r=>Math.hypot(o.x-r.x,o.y-r.y)<r.rl+o.r)){ok=true;break}if(b.must)break}
  if(!ok&&!(b.must&&L.sh=='rett'))b.dead=1}
 ctGapFix(C,B);let a=0;for(const b of B)if(!b.dead)a+=b.o.w*b.o.h;
 const cov=a/(iw*ih*(base.rect?1:.8));
 const full=S.libero?B.length>0&&B.filter(b=>!b.dead).length>=B.length*.7||!B.length&&F.length>0:B.every(b=>!b.dead);   // schema completo: tutti gli edifici previsti ci sono
 return{nm,B,Tr,F,Rk,Rd,Pl,Ex,cov,full,ok:full&&(!!S.nogira||!!S.libero||CT_LIBERI.includes(' '+nm+' ')&&/park|piazza$/.test(L.th)||cov>=CT_PIENO&&B.length>0)}}
const ctAddObs=(C,o)=>{o.pal=o.pal||0;C.m.obs.push(o);gAdd(o);return o};
const ctTreeR=C=>C.R()<.14?C.rr(28,40):C.rr(14,24);   // misure degli alberi: le stesse della natura (AGmap.js)
function ctTree(C,x,y,r,L){if(C.noTree)return false;if(L&&!C.P||!(r>=14&&r<=40))r=ctTreeR(C);
 if(L&&!cInside(L.bp,x,y,r*.4))return false;if(wetCell(x,y)&&inWater(x,y,r*.5))return false;
 for(const o of qobs(x,y,r+60,[])){if(o.dead)continue;if(o.t=='t'){if(Math.hypot(o.x-x,o.y-y)<(o.r+r)*.6)return false;continue}const l=toLocal(o,x,y);if(bsd(o,l[0],l[1])<r+3)return false}
 ctAddObs(C,{t:'t',x,y,r,hp:C.treeHp,m:C.treeHp,tn:C.ri(0,2),lt:1,lot:L?L.id:undefined});return true}
function ctFlat(C,L,f0){if(f0.k=='lot')return null;   // niente parcheggi: si disegneranno sugli slab negli spazi liberi
 const f=Object.assign({},f0);if(f.pts)f.pts=f.pts.map(p=>ctToW(L,p[0],p[1]));if(f.x!=null){const p=ctToW(L,f.x,f.y);f.x=p[0];f.y=p[1];f.a=(f.a||0)+L.a}
 if(f.s==null&&'park field lot motorpool range vpark pit'.includes(f.k))f.s=C.ri(0,1e6);f._lot=L.id;C.m.flat.push(f);return f}
// regola dei vicoli dentro il lotto: attaccati (≤ CT_TOCCA) o separati da almeno un vicolo. Stesso gruppo di fusione: si accostano; altrimenti il più piccolo
// si rimpicciolisce (fino al 70%, mai sotto BLD_MIN) e, se non basta, si toglie. Due edifici sovrapposti di molto (non dello stesso gruppo): via il più piccolo.
function ctGapFix(C,B){const ar=b=>b.o.w*b.o.h,mn=b=>Math.min(b.o.w,b.o.h);
 for(let it=0;it<5;it++){let ch=false;
  for(let i=0;i<B.length;i++){const A=B[i];if(A.dead)continue;
   for(let j=i+1;j<B.length;j++){const D=B[j];if(D.dead||A.dead)continue;const g=cGap(A.o,D.o);if(g>=CT_VICOLO)continue;const same=A.g&&A.g===D.g;
    if(g<=CT_TOCCA){if(same)continue;if(g<-Math.min(mn(A),mn(D))*.3){const S=A.must?D:D.must?A:ar(A)<ar(D)?A:D;if(!S.must){S.dead=1;ch=true}}continue}
    if(same){const S=ar(A)<ar(D)?A:D,O=S===A?D:A,dx=O.o.x-S.o.x,dy=O.o.y-S.o.y,dl=Math.hypot(dx,dy)||1,x0=S.o.x,y0=S.o.y;
     S.o.x+=dx/dl*(g+1.5);S.o.y+=dy/dl*(g+1.5);S.o._cp=null;if(cGap(A.o,D.o)<=CT_TOCCA){ch=true;continue}S.o.x=x0;S.o.y=y0;S.o._cp=null}
    const S=A.must?D:D.must?A:ar(A)<ar(D)?A:D,O=S===A?D:A;if(S.must)continue;let ok=false;const w0=S.o.w,k0=S.o;
    for(let k=1;k<6;k++){ctScale(k0,.94);if(k0.ty=='house'&&Math.min(k0.w,k0.h)<BLD_MIN*.85)break;if(cGap(S.o,O.o)>=CT_VICOLO){ok=true;break}}
    if(!ok){S.dead=1;ctScale(k0,w0/k0.w)}ch=true}}
  if(!ch)break}
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const A=B[i],D=B[j];if(A.dead||D.dead)continue;const g=cGap(A.o,D.o);if(g<=CT_TOCCA||g>=CT_VICOLO+2)continue;   // controllo finale (+2: margine sul campionamento dei poligoni): un vicolo stretto rimasto si chiude togliendo il più piccolo
  const S=A.must?D:D.must?A:ar(A)<ar(D)?A:D;if(!S.must)S.dead=1}}
// porto: gru sui moli (le zampe ai bordi, in mezzo si passa) e navi ormeggiate di fianco
function ctPortSea(C,L,T){const{rr,ri,R}=C;
 L.piers.forEach((p,i)=>{const Q=(u,v)=>[p.x+p.c*u-p.s*v,p.y+p.s*u+p.c*v],u0=-p.L/2+p.L0*.2;
  const blk=[];for(let k=0,n=ri(1,2);k<n;k++){const uc=u0+90+k*180+rr(0,50),q=Q(uc,0);if(k*180+90>p.L0-60)break;ctAddObs(C,ctSpecialW(C,q[0],q[1],p.a+Math.PI/2,'crane',p.W+30,24,{v:1},L,T));blk.push([uc,0,34,1e4])}   // blk: sotto le gru niente container né mezzi
  for(const side of i%2?[1]:[-1,1]){if(R()<.3)continue;const ln=rr(260,Math.min(420,p.L0-60)),bm=rr(62,86),q=Q(u0+p.L0*.5+rr(-30,30),side*(p.W/2+bm/2+26)),o=ctSpecialW(C,q[0],q[1],p.a,'ship',ln,bm,{v:ri(0,2)},null,T);
   if(ctWet(o)>.97&&!qobs(o.x,o.y,o.r+40,[]).some(b=>b.t=='b'&&b.ty!='rock'&&cGap(o,b)<6))ctAddObs(C,o)}
  ctMoloDeco(C,p,{u0:p.L/2-p.L0+40,blk,dk:CT_MOLO_PORTO})})}   // container, muletti, camion e casse sulla parte in mare del molo

// banchina fra il lotto e il mare (i tratti quasi quadrati): container orientati a scatti di 45°, lontani dai moli e da edifici e gru
// ogni gruppo ha al massimo 3 container (soprattutto 3): un blocco unico, in fila indiana o affiancati
const CT_BANCHINA_CONT=[.95,[5,9]];   // probabilità per tratto · gruppi per tratto (min, max)
const CT_BANCHINA_GRUPPO={1:2,2:3,3:5};   // pesi dei container in un gruppo (al massimo 3)
const CT_BANCHINA_SCHEMA={blocco:3,fila:2,parallele:2};   // blocco: in fila stretta · fila: in fila indiana staccati · parallele: affiancati
const CT_BANCHINA_STRADA=14;   // distanza minima dei container dal bordo delle strade (px)
// dopo le strade (che possono attraversare la banchina): i container non ci finiscono sopra
// strade interne dei lotti tondi (anelli concentrici e raggi fino alla strada perimetrale): dopo la rete, con i marciapiedi
function ctCerchi(C){for(const L of C.lots)for(const r of L.rings||[])ctAddRoad(C,{pts:r.pts,w:r.w,cls:'st',sw:1,ty:0,grid:1,ring:1,cl:L.cl.id})}
function ctBanchine(C){for(const L of C.lots)for(const q of L.quays||[])ctQuayCont(C,L,q)}
function ctQuayCont(C,L,q){const{R,rr,ri}=C;if(R()>=CT_BANCHINA_CONT[0])return;
 const onQ=F=>F.every(p=>C.m.piers.some(P=>{const dx=p[0]-P.x,dy=p[1]-P.y;return P.quay&&Math.abs(dx*P.c+dy*P.s)<P.L/2-6&&Math.abs(-dx*P.s+dy*P.c)<P.W/2+1}))   // tutto sulla banchina (anche a cavallo di due tratti)
  &&!F.some(p=>C.m.piers.some(P=>{if(P.quay)return false;const dx=p[0]-P.x,dy=p[1]-P.y;return Math.abs(dx*P.c+dy*P.s)<P.L/2+16&&Math.abs(-dx*P.s+dy*P.c)<P.W/2+16}))   // fuori dai moli (passaggio libero)
  &&!F.some(p=>onRoad(p[0],p[1],CT_BANCHINA_STRADA));
 const put=(x,y,a,nx,ny)=>{const w=nx*56,h=ny*24,ca=Math.cos(a),sa=Math.sin(a),F=[[-1,-1],[1,-1],[1,1],[-1,1],[0,0],[0,-1],[0,1]].map(k=>[x+k[0]*w/2*ca-k[1]*h/2*sa,y+k[0]*w/2*sa+k[1]*h/2*ca]);if(!onQ(F))return false;
  const o=ctSpecialW(C,x,y,a,'cont',w,h,{},L,CT_TEMI[L.th]);if(qobs(x,y,o.r+60,[]).some(b=>!b.dead&&b.t=='b'&&cGap(o,b)<CT_VICOLO&&cGap(o,b)>CT_TOCCA))return false;   // attaccato a un altro blocco o separato da un vicolo
  if(qobs(x,y,o.r+60,[]).some(b=>!b.dead&&b.t=='b'&&cGap(o,b)<-4))return false;ctAddObs(C,o);return true};
 for(let g=0,n=ri(CT_BANCHINA_CONT[1][0],CT_BANCHINA_CONT[1][1]);g<n;g++)for(let t=0;t<16;t++){
  const sc=C.wp(CT_BANCHINA_SCHEMA),a=q.a+ri(0,7)*Math.PI/4,ca=Math.cos(a),sa=Math.sin(a),u=rr(-q.L/2,q.L/2),v=rr(-q.W/2,q.W/2),x0=q.x+q.c*u-q.s*v,y0=q.y+q.s*u+q.c*v;
  const n3=+C.wp(CT_BANCHINA_GRUPPO);
  if(sc=='blocco'||n3==1){if(put(x0,y0,a,n3,1))break;continue}   // un solo blocco di n3 container
  const gap=R()<.5?0:rr(28,36);let k=0;   // fila: container uno dietro l'altro · parallele: affiancati (attaccati o con un vicolo)
  for(let i=0;i<n3;i++){const d=sc=='fila'?i*(56+gap):i*(24+gap),x=x0+(sc=='fila'?ca*d:-sa*d),y=y0+(sc=='fila'?sa*d:ca*d);if(put(x,y,a,1,1))k++}
  if(k)break}}
// ----- 6) quartieri in quota: un livello sopra o sotto il terreno attorno, uniforme su tutto il lotto (il confine è il perimetro del lotto) -----
// ----- 5b) garanzie per le missioni: gli edifici grandi che cercano ci sono sempre (se mancano si rifà un lotto con un edificio grande, o se ne aggiunge uno) -----
const ctInner=(x,y,mg)=>!mg||x>mg&&x<WW-mg&&y>mg&&y<WH-mg&&seaU(x,y)<SEA-mg;
function ctGaranzie(C){const{R,rr}=C,m=C.m;
 const mi=Q=>CT_GARANZIE_SEMPRE||G.mode!=1&&Q.mis.includes(G.want);   // G = stato del gioco (missione scelta)
 for(const Q of CT_GARANZIE){if(!mi(Q))continue;const ok=o=>o.ty=='house'&&!o.dead&&!o.is&&!!o.tw===!!Q.tw&&o.w>=CT_GRANDE&&o.h>=CT_GRANDE&&ctDS(o.x,o.y)>OBJ_MIN+40&&ctInner(o.x,o.y,Q.mg+40)&&!inWater(o.x,o.y,o.r);
  const P=[],far=(x,y,k)=>P.every(p=>Math.hypot(p.x-x,p.y-y)>Q.sp+k);
  for(const o of m.blds.filter(ok).sort((a,b)=>ctDS(b.x,b.y)-ctDS(a.x,a.y)))if(far(o.x,o.y,20))P.push(o);
  if(P.length>=Q.n)continue;
  const Ls=C.lots.filter(L=>CT_GRANDE_TEMI[Q.tw].includes(L.th)&&(L.sh=='rett'||L.sh=='smussato')&&Math.min(L.W,L.H)-2*CT_MARGINE_MURO>=CT_GRANDE/.88&&ctDS(L.x,L.y)>OBJ_MIN+150&&ctInner(L.x,L.y,Q.mg+150)&&!inWater(L.x,L.y,Math.min(L.W,L.H)*.5)).sort((a,b)=>b.W*b.H-a.W*a.H);
  for(const L of Ls){if(P.length>=Q.n)break;if(!far(L.x,L.y,100)||m.blds.some(o=>o.lot===L.id&&ok(o)))continue;ctRebuild(C,L,'grande');const o=m.blds.find(o=>o.lot===L.id&&ok(o));if(o)P.push(o)}   // un lotto adatto si rifà
  for(let t=0;t<600&&P.length<Q.n;t++){const p=landXY(R,300,400,300),x=p[0],y=p[1];if(wetCell(x,y)||ctDS(x,y)<OBJ_MIN+250||!ctInner(x,y,Q.mg+260)||!far(x,y,120)||inWater(x,y,300))continue;   // altrimenti un lotto nuovo (all'asciutto: le missioni vogliono l'edificio lontano dall'acqua)
   const W=rr(360,440),H=rr(340,420),L=ctLot(C,x,y,R()*Math.PI,W,H,Q.tw?'com':'ind','rett');if(!ctLotOK(C,L,CT_DIST_MIN+40))continue;
   const cl=ctCluster(C,{k:'g'}),Gd=ctGrid(C,x,y,L.a,C.D.cella,cl,W,H);ctAddLot(C,L,cl,Gd,[0,0,0,0]);L.nuc=1;cl.x=L.x;cl.y=L.y;cl.done=true;C.nuc.push([L.x,L.y]);
   L.force='grande';ctBuild(C,L);const o=m.blds.find(o=>o.lot===L.id&&ok(o));if(o)P.push(o)}}}
// mappe selvagge: un castello nel 90% dei casi (CT_CASTELLO_SELV). Se non è già uscito, si rifà come castello un lotto rettangolare abbastanza grande,
// altrimenti si apre un lotto nuovo all'asciutto (le strade lo collegano dopo, come i lotti delle garanzie). Le altre densità non cambiano.
const CT_CASTELLO_SELV=.5;
function ctCastSelv(C){const{R,rr}=C,m=C.m;if(C.D.n!='Selvaggia'||m.flat.some(f=>f.k=='castle')||R()>=CT_CASTELLO_SELV)return;
 const mn=CT_SCHEMI.castello.min,fit=(W,H)=>Math.max(W,H)-60>=mn[0]&&Math.min(W,H)-60>=mn[1];
 const Ls=C.lots.filter(L=>L.sh=='rett'&&!L.round&&!L.nuc&&!L.rings&&!L.piers&&!/piazza|park/.test(L.th)&&L.th!='p'&&fit(L.W,L.H)&&!inWater(L.x,L.y,Math.min(L.W,L.H)*.4));
 for(const L of Ls.map(q=>[R(),q]).sort((a,b)=>a[0]-b[0]).map(q=>q[1])){   // mescolati con chiavi estratte prima (un comparatore con R() dentro dipende dal browser)
 L.th='v';ctRebuild(C,L,'castello');if(L.schema=='castello')return}
 for(let t=0;t<600;t++){const p=landXY(R,300,400,300),x=p[0],y=p[1];if(wetCell(x,y)||ctDS(x,y)<OBJ_MIN+250||inWater(x,y,320))continue;
  const W=rr(540,620),H=rr(480,540),L=ctLot(C,x,y,R()*Math.PI,W,H,'v','rett');if(!ctLotOK(C,L,CT_DIST_MIN+40))continue;
  const cl=ctCluster(C,{k:'v'}),Gd=ctGrid(C,x,y,L.a,C.D.cella,cl,W,H);ctAddLot(C,L,cl,Gd,[0,0,0,0]);L.nuc=1;cl.x=L.x;cl.y=L.y;cl.done=true;C.nuc.push([L.x,L.y]);
  L.force='castello';ctBuild(C,L);if(L.schema=='castello')return}}
// rifà un lotto con uno schema scelto: via edifici, alberi e superfici del lotto
function ctRebuild(C,L,force){if(L.round)return;const m=C.m;   // il centro a cerchi concentrici non si rifà
 for(const o of m.obs)if(o.lot===L.id)o.dead=1;for(let i=m.flat.length-1;i>=0;i--)if(m.flat[i]._lot===L.id)m.flat.splice(i,1);L.force=force;ctBuild(C,L)}
// ===== castello: dislivello fra il piazzale e il parco (CT_CAST_LVL dei casi) =====
// il parco (cortile meno i piazzali) sale o scende di un livello: quote vere in M.E (linea di vista), una terrazza in M.plats senza muri (sopprime la scarpata naturale),
// il muro di contenimento e le scalinate li disegna PF.castle (AGbake.js) da f.lv, perché il lastricato del cortile si dipinge sopra i muri delle terrazze normali.
// Muri: i bordi dei piazzali che danno sul parco. f.lv = {d (+1 parco più alto, −1 più basso), w: [u0,v0,u1,v1,nu,nv] con n verso il parco, st: [u,v,ux,uy,nu,nv,larghezza]}
const CT_CAST_LVL=.7;
function ctCastLvl(C){const{R,rr,ri}=C,m=C.m,W1=GW+1,E=m.E;
 for(const f of m.flat){if(f.k!='castle'||!f.pz||!f.pz.length||f.lv)continue;if(R()>=CT_CAST_LVL)continue;
  const a=f.wa,b=f.wb,c=Math.cos(f.a||0),sn=Math.sin(f.a||0),T=(u,v)=>[f.x+u*c-v*sn,f.y+u*sn+v*c],PZ=f.pz,
   inPZ=(u,v)=>PZ.some(q=>u>q[0]&&u<q[2]&&v>q[1]&&v<q[3]),inC=(u,v)=>Math.abs(u)<a&&Math.abs(v)<b,park=(u,v)=>inC(u,v)&&!inPZ(u,v);
  // tutta l'area del castello alla stessa quota, altrimenti niente
  let L0=-1,ok=true;for(let u=-a;u<=a&&ok;u+=30)for(let v=-b;v<=b;v+=30){const q=T(u,v),l=levelAt(q[0],q[1]);if(L0<0)L0=l;else if(l!==L0){ok=false;break}}
  if(!ok||L0<0)continue;
  // bordi dei piazzali verso il parco: campioni ogni 6 px lungo i lati dei rettangoli, uniti in tratti
  const W=[],ST=6;
  for(const q of PZ)for(const[x0,y0,x1,y1,nu,nv]of[[q[0],q[1],q[2],q[1],0,-1],[q[2],q[1],q[2],q[3],1,0],[q[2],q[3],q[0],q[3],0,1],[q[0],q[3],q[0],q[1],-1,0]]){
   const L=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.round(L/ST)),ux=(x1-x0)/L,uy=(y1-y0)/L;let st=-1;
   for(let i=0;i<=n;i++){let on=false;if(i<n){const t=(i+.5)*L/n,x=x0+ux*t,y=y0+uy*t;on=park(x+nu*3,y+nv*3)}
    if(on&&st<0)st=i;if(!on&&st>=0){const t0=st*L/n,t1=i*L/n;if(t1-t0>=12)W.push([x0+ux*t0,y0+uy*t0,x0+ux*t1,y0+uy*t1,nu,nv]);st=-1}}}
  if(!W.length)continue;
  const L1=L0==1?(R()<.6?2:0):1,d=L1>L0?1:-1;
  // quote: i vertici ben dentro il parco (12 px) prendono il nuovo livello
  const RR=Math.hypot(a,b)+20,i0=clamp(Math.floor((f.x-RR)/TC),0,GW),i1=clamp(Math.ceil((f.x+RR)/TC),0,GW),j0=clamp(Math.floor((f.y-RR)/TC),0,GH),j1=clamp(Math.ceil((f.y+RR)/TC),0,GH);
  const ins=(u,v)=>park(u,v)&&park(u+12,v)&&park(u-12,v)&&park(u,v+12)&&park(u,v-12);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=i*TC-f.x,dy=j*TC-f.y,u=dx*c+dy*sn,v=-dx*sn+dy*c;if(ins(u,v))E[j*W1+i]=L1}
  // scalinate: 1-3 sui tratti lunghi, verso il parco
  const lg=W.filter(w=>Math.hypot(w[2]-w[0],w[3]-w[1])>=70),S=[];
  for(let k=0,n=ri(1,3);k<n&&lg.length;k++){const w=lg.splice(R()*lg.length|0,1)[0],t=rr(.3,.7),l=Math.hypot(w[2]-w[0],w[3]-w[1]);
   S.push([w[0]+(w[2]-w[0])*t,w[1]+(w[3]-w[1])*t,(w[2]-w[0])/l,(w[3]-w[1])/l,w[4],w[5],Math.min(rr(26,40),l*.6)])}
  f.lv={d,w:W,st:S};
  const ea=a+f.mw,eb=b+f.mw;m.plats.push({x:f.x,y:f.y,a:f.a||0,c,s:sn,R:Math.hypot(ea,eb)+20,rects:[[-ea,-eb,ea,eb]],d,lvl:L1,walls:[],stairs:[]})}}
function ctQuote(C){const{R}=C,m=C.m,W1=GW+1,E=m.E,n=Math.round(C.lots.length*CT_QUOTA),cand=[];
 for(const L of C.lots){const T=CT_TEMI[L.th];if(!T.quota||L.piers)continue;const l0=levelAt(L.x,L.y);let ok=true;
  for(let u=-L.W/2-50;u<=L.W/2+50&&ok;u+=30)for(let v=-L.H/2-50;v<=L.H/2+50;v+=30){const p=ctToW(L,u,v);if(levelAt(p[0],p[1])!==l0||(Math.abs(u)<=L.W/2&&Math.abs(v)<=L.H/2&&wetCell(p[0],p[1]))){ok=false;break}}
  if(ok)cand.push([R()/T.quota,L,l0])}
 cand.sort((a,b)=>a[0]-b[0]);
 for(const[,L,l0]of cand.slice(0,n)){const l1=l0==1?(R()<.6?2:0):1,d=l1>l0?1:-1,[x0,y0,x1,y1]=L.bb;
  for(let j=clamp(Math.floor(y0/TC),0,GH);j<=clamp(Math.ceil(y1/TC),0,GH);j++)for(let i=clamp(Math.floor(x0/TC),0,GW);i<=clamp(Math.ceil(x1/TC),0,GW);i++)if(cInside(L.wp,i*TC,j*TC,12))E[j*W1+i]=l1;
  const P=L.wp,walls=[],stairs=[];
  for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<1)continue;let nx=(B[1]-A[1])/l,ny=-(B[0]-A[0])/l;const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
   if(cPtIn(P,mx+nx*3,my+ny*3)){nx=-nx;ny=-ny}walls.push([A[0],A[1],B[0],B[1],nx,ny]);if(l>=110)stairs.push([mx,my,(B[0]-A[0])/l,(B[1]-A[1])/l,nx,ny,C.rr(26,40)])}
  const st=stairs.map(s=>[R(),s]).sort((a,b)=>a[0]-b[0]).slice(0,C.ri(1,2)).map(q=>q[1]);
  m.plats.push({x:L.x,y:L.y,a:L.a,c:L.c,s:L.s,R:Math.hypot(L.W,L.H)/2+20,rects:[[-L.W/2,-L.H/2,L.W/2,L.H/2]],d,lvl:l1,walls,stairs:st});L.lvl=l1}}

// ----- 7) strade -----
// registra una strada: celle delle ricerche (onRoad), riquadro; la segna nella griglia dei costi (se c'è)
function ctAddRoad(C,rd){if(!rd||rd.pts.length<2)return null;const m=C.m;rd.ty=rd.ty||0;rd.sw=rd.sw||0;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const q of rd.pts){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);const cx=Math.floor(q[0]/100),cy=Math.floor(q[1]/100);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const k=(cx+i)*1024+cy+j;let a=m.roadCells.get(k);if(!a)m.roadCells.set(k,a=[]);if(a[a.length-1]!==rd)a.push(rd)}}
 rd.bb=[x0-110,y0-110,x1+110,y1+110];m.roads.push(rd);if(C.cg)ctMarkRoad(C,rd);return rd}
// curva (Bézier cubica) da A a B: parte da A nella direzione tA e arriva in B dalla direzione tB (versori; null = dritto)
const ctCurve=(A,B,tA,tB,st)=>{const l=Math.hypot(B[0]-A[0],B[1]-A[1]),k=l*.4,P1=tA?[A[0]+tA[0]*k,A[1]+tA[1]*k]:A,P2=tB?[B[0]+tB[0]*k,B[1]+tB[1]*k]:B,n=Math.max(2,Math.ceil(l*1.15/st)),o=[];
 for(let i=0;i<=n;i++){const t=i/n,u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;o.push([a*A[0]+b*P1[0]+c*P2[0]+d*B[0],a*A[1]+b*P1[1]+c*P2[1]+d*B[1]])}return o};
const ctLine=(A,B,st)=>{const L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.ceil(L/st)),o=[];for(let i=0;i<=n;i++)o.push([A[0]+(B[0]-A[0])*i/n,A[1]+(B[1]-A[1])*i/n]);return o};
// 7a) vie in comune: nelle griglie, fra due celle vicine di quartieri diversi; ai capi si allungano fino alla via che incrociano
function ctShared(C){const m=C.m;
 for(const G of C.grids){const at=(i,j)=>{const v=G.cells.get(gKey(i,j));return v==null?-1:v},V=new Map(),H=new Map(),put=(M,k,v)=>{let a=M.get(k);if(!a)M.set(k,a=[]);a.push(v)};
  for(const[k,id]of G.cells){if(id<0)continue;const i=Math.floor(k/8192)-4096,j=k%8192-4096,r=at(i+1,j),d=at(i,j+1);if(r>=0&&r!=id)put(V,i,j);if(d>=0&&d!=id)put(H,j,i)}
  if(!V.size&&!H.size)continue;const urb=G.cl.urb,hasV=(ic,j)=>{const a=V.get(ic);return!!a&&(a.includes(j)||a.includes(j+1))},hasH=(jc,i)=>{const a=H.get(jc);return!!a&&(a.includes(i)||a.includes(i+1))};
  const W=(u,v)=>[G.x+u*G.c-v*G.s,G.y+u*G.s+v*G.c],cr=new Map(),mark=(i,j,w)=>{const k=(i+4096)*65536+(j+4096);cr.set(k,(cr.get(k)||0)+1);const q=cr.get(k+.5)||0;cr.set(k+.5,Math.max(q,w))};
  const lay=(ax,line,a,b)=>{const g=gGap(C,G,ax,line),w=g-(urb?CT_MARCIAPIEDE:16),o=ax?gCol(C,G,1,line):gCol(C,G,0,line),o2=ax?gCol(C,G,1,line+1):gCol(C,G,0,line+1),c=(o[1]+o2[0])/2;
   let s0=gCol(C,G,ax?0:1,a)[0],s1=gCol(C,G,ax?0:1,b)[1];const e0=ax?hasV(a-1,line):hasH(a-1,line),e1=ax?hasV(b,line):hasH(b,line);
   if(e0)s0-=gGap(C,G,ax?0:1,a-1)/2;if(e1)s1+=gGap(C,G,ax?0:1,b)/2;
   for(let q=a;q<b;q++)ax?mark(q,line,w):mark(line,q,w);if(e0)ax?mark(a-1,line,w):mark(line,a-1,w);if(e1)ax?mark(b,line,w):mark(line,b,w);
   const A=ax?W(s0,c):W(c,s0),B=ax?W(s1,c):W(c,s1);ctAddRoad(C,{pts:ctLine(A,B,40),w,cls:g>=CT_STRADA.av[0]-1?'av':'st',sw:urb?1:0,grid:1,cl:G.cl.id})};
  for(const[i,a]of V){a.sort((p,q)=>p-q);let s=0;for(let t=1;t<=a.length;t++)if(t==a.length||a[t]!=a[t-1]+1){lay(0,i,a[s],a[t-1]);s=t}}
  for(const[j,a]of H){a.sort((p,q)=>p-q);let s=0;for(let t=1;t<=a.length;t++)if(t==a.length||a[t]!=a[t-1]+1){lay(1,j,a[s],a[t-1]);s=t}}
  for(const[k,n]of cr){if(k%1||n<2)continue;const i0=Math.floor(k/65536),j=k-i0*65536-4096,i=i0-4096;const u=(gCol(C,G,0,i)[1]+gCol(C,G,0,i+1)[0])/2,v=(gCol(C,G,1,j)[1]+gCol(C,G,1,j+1)[0])/2,p=W(u,v);
   m.junc.push({x:p[0],y:p[1],w:cr.get(k+.5)||36,a:G.a})}}}
// griglia dei costi (celle TC): acqua di laghi e mare chiusa, fiume caro (ponte), bosco e roccia un po' cari; distanza dai lotti; strade esistenti economiche
function ctCost(C){const m=C.m,N=GW*GH,cost=new Float32Array(N),dl=new Float32Array(N).fill(1e9),road=new Uint8Array(N);
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const c=j*GW+i,x=i*TC+20,y=j*TC+20;let k=1;
  if(x<50||y<50||x>WW-50||y>WH-50||(m.WM[c]&&!m.RV[c]))k=Infinity;else{const b=m.bio[c];if(b==BIO.forest)k+=.4;else if(b==BIO.rock)k+=.8;if(m.RV[c])k+=5}cost[c]=k}
 for(const L of C.lots){const[x0,y0,x1,y1]=L.bb;for(let j=Math.max(0,(y0-140)/TC|0);j<=Math.min(GH-1,(y1+140)/TC|0);j++)for(let i=Math.max(0,(x0-140)/TC|0);i<=Math.min(GW-1,(x1+140)/TC|0);i++){
  const x=i*TC+20,y=j*TC+20,d=cPtIn(L.bp,x,y)?-1:cEdgeD(L.bp,x,y),c=j*GW+i;if(d<dl[c])dl[c]=d}}
 for(const r of C.res)for(let j=Math.max(0,(r.y-r.rr)/TC|0);j<=Math.min(GH-1,(r.y+r.rr)/TC|0);j++)for(let i=Math.max(0,(r.x-r.rr)/TC|0);i<=Math.min(GW-1,(r.x+r.rr)/TC|0);i++)if(Math.hypot(i*TC+20-r.x,j*TC+20-r.y)<r.rr)cost[j*GW+i]=Infinity;
 C.cg={cost,dl,road,N,rx:0};for(const rd of m.roads)ctMarkRoad(C,rd);
 const A={g:new Float32Array(N),par:new Int32Array(N),st:new Uint32Array(N),cl:new Uint32Array(N),ps:new Uint32Array(N),hk:new Float32Array(N*8),hv:new Int32Array(N*8),stamp:0};C.as=A}
function ctMarkRoad(C,rd){C.cg.zn=null;const R=C.cg.road,hw=Math.max(rd.w/2+2,21);for(let k=0;k<rd.pts.length-1;k++){const a=rd.pts[k],b=rd.pts[k+1],x0=Math.min(a[0],b[0])-hw,x1=Math.max(a[0],b[0])+hw,y0=Math.min(a[1],b[1])-hw,y1=Math.max(a[1],b[1])+hw;
 for(let j=Math.max(0,y0/TC|0);j<=Math.min(GH-1,y1/TC|0);j++)for(let i=Math.max(0,x0/TC|0);i<=Math.min(GW-1,x1/TC|0);i++)if(cSegD(i*TC+20,j*TC+20,a[0],a[1],b[0],b[1])<hw)R[j*GW+i]=1}}
const ctCell=(x,y)=>clamp(y/TC|0,0,GH-1)*GW+clamp(x/TC|0,0,GW-1);
// cella percorribile da una strada larga w: fuori dai lotti di almeno w/2 (o su una strada che c'è già)
const ctPass=(C,c,w)=>C.cg.cost[c]<1e8&&(C.cg.road[c]||C.cg.dl[c]>=w/2+6-C.cg.rx);   // rx: tolleranza per i varchi stretti (collegamenti di riserva)
// A* sulle celle: da una o più celle di partenza fino a una cella con goal(c) vero; h = verso il punto tx,ty (×0,3: ammissibile anche sulle strade)
// Veloce, stesso risultato di prima: le quote delle celle si leggono da una tabella (cg.lv) e "cella percorribile" (ctPass) si calcola una volta sola per ricerca (A.ps)
function ctLv(C){const L=new Uint8Array(GW*GH);for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)L[y*GW+x]=levelAt(x*TC+20,y*TC+20);return C.cg.lv=L}
// si può arrivare dalla cella s a una delle celle goal? (zone di celle percorribili collegate, calcolate una volta per larghezza e tenute finché le strade non cambiano: cg.zn)
// serve a non lanciare la ricerca quando il percorso non esiste: prima la maggior parte delle ricerche fra le reti di strade girava a vuoto su tutta la mappa
function ctReach(C,s,goal,w){const{cost,road,dl}=C.cg,mn=w/2+6-C.cg.rx,Z=C.cg.zn||(C.cg.zn=new Map());let L=Z.get(mn);
 if(!L){L=new Int32Array(GW*GH);const ST=new Int32Array(GW*GH);let id=0;const ok=c=>L[c]===0&&cost[c]<1e8&&(road[c]||dl[c]>=mn);
  for(let c0=0;c0<GW*GH;c0++){if(!ok(c0))continue;id++;L[c0]=id;let n=0;ST[n++]=c0;
   while(n){const c=ST[--n],x=c%GW;if(x>0&&ok(c-1)){L[c-1]=id;ST[n++]=c-1}if(x<GW-1&&ok(c+1)){L[c+1]=id;ST[n++]=c+1}if(c>=GW&&ok(c-GW)){L[c-GW]=id;ST[n++]=c-GW}if(c+GW<GW*GH&&ok(c+GW)){L[c+GW]=id;ST[n++]=c+GW}}}
  Z.set(mn,L)}
 if(goal.has(s))return true;const x=s%GW,a=L[s],b=x>0?L[s-1]:0,c=x<GW-1?L[s+1]:0,d=s>=GW?L[s-GW]:0,e=s+GW<GW*GH?L[s+GW]:0;   // la partenza può stare su una cella non percorribile: valgono le vicine
 for(const g of goal){const l=L[g];if(l&&(l===a||l===b||l===c||l===d||l===e))return true}return false}
function ctAstar(C,starts,goal,w,tx,ty,gs){if(gs&&!ctReach(C,starts[0],gs,w))return null;const A=C.as,{cost,road,dl}=C.cg,st=++A.stamp,LV=C.cg.lv||ctLv(C),hk=A.hk,hv=A.hv,AG=A.g,AS=A.st,CL=A.cl,PR=A.par,PS=A.ps,mn=w/2+6-C.cg.rx,S1=st*2,S2=S1+1,noH=tx==null;let hn=0;
 const push=(k,v)=>{let i=hn++;while(i>0){const p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v};
 const pop=()=>{const v0=hv[0],k=hk[--hn],v=hv[hn];let i=0;for(;;){let c=i*2+1;if(c>=hn)break;if(c+1<hn&&hk[c+1]<hk[c])c++;if(hk[c]>=k)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=k;hv[i]=v;return v0};
 const H=c=>noH?0:Math.hypot((c%GW)*TC+20-tx,(c/GW|0)*TC+20-ty)/TC*.3;
 const pass=c=>{const p=PS[c];if(p===S2)return true;if(p===S1)return false;const r=cost[c]<1e8&&(road[c]||dl[c]>=mn)?true:false;PS[c]=r?S2:S1;return r};   // come ctPass, ricordato per tutta la ricerca
 for(const s of starts){AS[s]=st;AG[s]=0;PR[s]=-1;push(H(s),s)}
 let found=-1,it=0;while(hn&&it++<GW*GH*3){const c=pop();if(CL[c]===st)continue;CL[c]=st;if(goal(c)){found=c;break}
  const cx=c%GW,cy=c/GW|0,l0=LV[c],gc=AG[c];
  for(let dy=-1;dy<=1;dy++){const y=cy+dy;if(y<0||y>=GH)continue;for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=cx+dx;if(x<0||x>=GW)continue;const n=y*GW+x;if(CL[n]===st||!pass(n))continue;
   const dg=dx!==0&&dy!==0;if(dg&&(!pass(cy*GW+x)||!pass(y*GW+cx)))continue;
   const g=gc+((road[n]?.35:cost[n])*(dg?1.414:1)+(LV[n]!==l0?1.2:0));
   if(AS[n]!==st||g<AG[n]){AS[n]=st;AG[n]=g;PR[n]=c;push(g+H(n),n)}}}}
 if(found<0)return null;const P=[];for(let c=found;c>=0;c=PR[c])P.push(c);return P.reverse()}
// celle → polilinea: tende i tratti dove la vista è libera, ripunta ogni 40 px e ammorbidisce gli angoli senza uscire dalle celle percorribili
function ctPath(C,cells,w){const pt=c=>[(c%GW)*TC+20,(c/GW|0)*TC+20],free=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/10);for(let i=1;i<n;i++){const c=ctCell(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);if(!ctPass(C,c,w))return false}return true};
 const P=cells.map(pt),S=[P[0]];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+12);while(j>i+1&&!free(P[i],P[j]))j--;S.push(P[j]);i=j}
 let o=[S[0]];for(let k=1;k<S.length;k++)o.push(...ctLine(S[k-1],S[k],40).slice(1));
 for(let it=0;it<2;it++){const q=[o[0]];for(let k=0;k<o.length-1;k++){const A=o[k],B=o[k+1],a=[A[0]*.75+B[0]*.25,A[1]*.75+B[1]*.25],b=[A[0]*.25+B[0]*.75,A[1]*.25+B[1]*.75];
   if(ctPass(C,ctCell(a[0],a[1]),w)&&ctPass(C,ctCell(b[0],b[1]),w))q.push(a,b);else q.push(B)}q.push(o[o.length-1]);o=q}
 const out=[o[0]];for(const q of o){const l=out[out.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>=30)out.push(q)}if(out[out.length-1]!==o[o.length-1])out.push(o[o.length-1]);return out}
// punto di una strada più vicino a (x,y) (fra quelle che passano lì vicino)
function ctSnap(C,x,y,r){let best=null,bd=r||1e9;for(const rd of C.m.roads){if(x<rd.bb[0]-bd||x>rd.bb[2]+bd||y<rd.bb[1]-bd||y>rd.bb[3]+bd)continue;const q=segNear(rd.pts,x,y);if(q[0]<bd){bd=q[0];best=[q[1],q[2],rd]}}return best}
// stende una strada: solo i tratti che non ricalcano strade esistenti diventano strade nuove
function ctLay(C,pts,o){const on=pts.map((q,i)=>i>0&&i<pts.length-1&&onRoad(q[0],q[1],Math.max(16,o.w/2+CT_RACCORDO))),out=[];let run=[];   // sulla carreggiata o sul marciapiede di una strada che c'è già: non si stende
 const flush=()=>{if(run.length>=2){const d=Math.hypot(run[run.length-1][0]-run[0][0],run[run.length-1][1]-run[0][1]);if(d>=20)out.push(ctAddRoad(C,Object.assign({pts:run},o,{w:o.w})))}run=[]};
 pts.forEach((q,i)=>{if(!on[i]){if(!run.length&&i>0)run.push(pts[i-1]);run.push(q)}else if(run.length){run.push(q);flush()}});flush();return out}
// percorso fra due punti (o da un punto a un insieme di celle) e stesura
function ctRoute(C,A,goal,o,tx,ty,end,pre,gs){const s=ctCell(A[0],A[1]),cells=ctAstar(C,[s],goal,o.w,tx,ty,gs);   // gs: celle d'arrivo (Set), se si conoscono: vedi ctReach
 if(!cells)return null;let pts=ctPath(C,cells,o.w);pts[0]=A.slice();if(pre)pts.unshift(pre.slice());
 const e=end||(()=>{const l=pts[pts.length-1],q=ctSnap(C,l[0],l[1],120);return q?[q[0],q[1]]:null})();if(e)pts.push(e);return ctLay(C,pts,o)}
// 7a2) strade perimetrali attorno a ogni lotto: dove andrebbero sull'acqua o dentro un altro lotto il tratto si interrompe (le vie in comune già stese non si ripetono)
function ctPerim(C){const d=CT_STRADA.st[0]/2,w=CT_STRADA.st[0]-CT_MARCIAPIEDE;
 for(const L of C.lots){const P=ctInset(L.wp,-d),n=P.length,pts=[];
  for(let i=0;i<=n;i++){const a=P[i%n],b=P[(i+1)%n];if(i==n){pts.push(a.slice());break}const k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/20));for(let j=0;j<k;j++)pts.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k])}
  const bad=q=>wetCell(q[0],q[1])&&inWater(q[0],q[1],w/2)||q[0]<20||q[1]<20||q[0]>WW-20||q[1]>WH-20||C.lots.some(M2=>M2!==L&&cNear(M2.wp,q[0],q[1],w/2+4)),urb=CT_TEMI[L.th].k=='g';
  let run=[];const flush=()=>{if(run.length*20>=CT_TRATTO_MIN)ctAddRoad(C,{pts:run,w,cls:"st",sw:urb?1:0,ty:0,per:L});run=[]};
  const par=(q,i)=>{const n=pts[Math.min(i+1,pts.length-1)],p0=pts[Math.max(i-1,0)],dx=n[0]-p0[0],dy=n[1]-p0[1],dl=Math.hypot(dx,dy)||1;   // corre accanto (quasi parallela) a una strada che c'è già
   for(const o of C.m.roads){const lim=o.w/2+w/2+CT_RACCORDO,B0=o.bb;if(q[0]<B0[0]-lim||q[0]>B0[2]+lim||q[1]<B0[1]-lim||q[1]>B0[3]+lim)continue;const z=segNear(o.pts,q[0],q[1]);if(z[0]>=lim)continue;const A=o.pts[z[3]],B=o.pts[z[3]+1]||A,ex=B[0]-A[0],ey=B[1]-A[1],el=Math.hypot(ex,ey)||1;if(Math.abs(dx*ex+dy*ey)/(dl*el)>.85)return true}return false};
  pts.forEach((q,i)=>{if(bad(q)||par(q,i))flush();else run.push(q)});flush()}}
function ctRoads(C){ctShared(C);if(!C.P||C.P.perim)ctPerim(C);ctCost(C);ctHighways(C);ctAccess(C);ctConnect(C);ctTidy(C);ctConnect(C);ctLinkUp(C);ctTidy(C);ctSeal(C);ctJoin(C);ctMarciapiedi(C)}
// 7f) marciapiedi: accessi, collegamenti e raccordi nascono senza (sw:0); se corrono in città (accanto ai lotti di città per almeno CT_MARCIAPIEDI_K del percorso) li prendono
const CT_MARCIAPIEDI_K=.4;
function ctMarciapiedi(C){const U=C.lots.filter(L=>CT_TEMI[L.th].k=='g');if(!U.length)return;
 for(const rd of C.m.roads){if(rd.sw||rd.ty||rd.cls=='hw'||rd.cls=='dirt')continue;const e=rd.w/2+60;let n=0,k=0;
  for(let i=0;i<rd.pts.length;i+=2){const q=rd.pts[i];n++;if(U.some(L=>q[0]>L.bb[0]-e&&q[0]<L.bb[2]+e&&q[1]>L.bb[1]-e&&q[1]<L.bb[3]+e&&cNear(L.bp,q[0],q[1],e)))k++}
  if(n&&k/n>=CT_MARCIAPIEDI_K)rd.sw=1}}
// 7d2) riordino della rete: rettilinei senza micro-deviazioni (Douglas-Peucker), via le strade quasi tutte sopra un'altra (doppioni paralleli), capi coperti accorciati
const ctRDP=(P,e)=>{if(P.length<3)return P;let id=0,dm=0;const A=P[0],B=P[P.length-1];for(let i=1;i<P.length-1;i++){const d=cSegD(P[i][0],P[i][1],A[0],A[1],B[0],B[1]);if(d>dm){dm=d;id=i}}
 return dm>e?ctRDP(P.slice(0,id+1),e).slice(0,-1).concat(ctRDP(P.slice(id),e)):[A,B]};
function ctTidy(C){const m=C.m;
 for(const rd of m.roads){if(rd.grid||rd.cls=='hw'||rd.pts.length<3)continue;const S=ctRDP(rd.pts,CT_DRITTO),o=[];for(let i=0;i<S.length-1;i++)o.push(...ctLine(S[i],S[i+1],40).slice(i?1:0));rd.pts=o}
 const L=r=>{let s=0;for(let i=1;i<r.pts.length;i++)s+=Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]);return s};
 const R=m.roads.slice().sort((a,b)=>L(a)-L(b)),dead=new Set();
 for(const A of R){if(A.grid||A.cls=='hw')continue;const cov=A.pts.map(q=>ctNearR(m,q[0],q[1]).some(B=>B!==A&&!dead.has(B)&&(B.grid||L(B)>=L(A))&&segNear(B.pts,q[0],q[1])[0]<A.w/2+B.w/2+CT_DOPPIONE));
  const f=cov.filter(Boolean).length/cov.length;if(f>=.65){dead.add(A);continue}
  let i0=0,i1=A.pts.length-1;while(i0<i1&&cov[i0]&&cov[i0+1])i0++;while(i1>i0&&cov[i1]&&cov[i1-1])i1--;A.pts=A.pts.slice(i0,i1+1)}   // capi che corrono sopra un'altra strada: accorciati (resta un punto per il raccordo)
 m.roads=m.roads.filter(r=>!dead.has(r)&&r.pts.length>=2);
 m.roadCells=new Map();const rs=m.roads;m.roads=[];if(C.cg){C.cg.road.fill(0);C.cg.zn=null}for(const r of rs)ctAddRoad(C,r)}
// 7e) raccordi corti dove mancano: un capo libero vicino a un'altra strada la raggiunge; due strade che si sfiorano si uniscono con un tratto corto
function ctLinkUp(C){const m=C.m,R0=m.roads.slice(),wetPts=()=>{const W=[];for(const r of m.roads)for(const q of r.pts)if(wetCell(q[0],q[1])&&inWater(q[0],q[1],0))W.push(q);return W},
 free=(a,b,w,end)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/15);let wet=false;for(let i=1;i<n;i++){const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;if(wetCell(x,y)&&inWater(x,y,0))wet=true;if(C.lots.some(L=>cNear(L.bp,x,y,w/2+2)))return false}
  if(wet&&!end){const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(wetPts().some(q=>Math.hypot(q[0]-mx,q[1]-my)<CT_PONTE_MIN))return false}return true};   // sull'acqua: solo se non c'è già un ponte vicino
 const add=(a,b,rd,o,end)=>{const w=Math.min(rd.w,o.w);if(!free(a,b,w,end))return false;let pts=ctLine(a,b,40);
  if(end&&C.R()<CT_CURVE&&Math.hypot(b[0]-a[0],b[1]-a[1])>60){const P=rd.pts,e0=Math.hypot(P[0][0]-a[0],P[0][1]-a[1])<1,f=e0?P[Math.min(2,P.length-1)]:P[Math.max(0,P.length-3)],dl=Math.hypot(a[0]-f[0],a[1]-f[1])||1,cv=ctCurve(a,b,[(a[0]-f[0])/dl,(a[1]-f[1])/dl],null,40);
   if(cv.every(q=>!C.lots.some(L=>cNear(L.bp,q[0],q[1],w/2+2))))pts=cv}   // capo libero: a volte il raccordo parte nella direzione della strada e curva
  ctAddRoad(C,{pts,w,cls:w>=40?'av':'st',sw:rd.sw&&o.sw?1:0,ty:0});return true};
 for(const rd of R0)for(const end of[0,1]){const P=rd.pts,e=end?P[P.length-1]:P[0];if(m.roads.some(o=>o!==rd&&segNear(o.pts,e[0],e[1])[0]<rd.w/2+o.w/2+CT_RACCORDO))continue;   // capo già raccordato
  let best=null;for(const o of R0){if(o===rd)continue;const q=segNear(o.pts,e[0],e[1]);if(q[0]<CT_RACCORDO_MAX+o.w/2&&(!best||q[0]<best[0][0]))best=[q,o]}
  if(best)add(e,[best[0][1],best[0][2]],rd,best[1],1)}
 const done=[];for(let i=0;i<R0.length;i++){const A=R0[i];for(let k=0;k<A.pts.length;k+=2){const p=A.pts[k];
  for(let j=i+1;j<R0.length;j++){const B=R0[j],q=segNear(B.pts,p[0],p[1]),g=q[0]-A.w/2-B.w/2;if(g<=CT_RACCORDO||g>CT_SFIORA)continue;
   if(done.some(d=>Math.hypot(d[0]-p[0],d[1]-p[1])<CT_SFIORA_PASSO))continue;if(add(p,[q[1],q[2]],A,B))done.push(p)}}}}
// 7g) cuciture: un capo di strada rimasto libero (non al bordo della mappa) si cuce in questo ordine:
//  a) a un altro capo libero davanti a sé e allineato → le due strade diventano una sola (stesso tipo, anche sull'acqua: ponte)
//  b) alla prima strada che incontra proseguendo dritto (anche sull'acqua) entro CT_CUCI[1]
//  c) altrimenti un moncone più corto di CT_MONCONE con un capo libero si toglie
const CT_MONCONE=220;
const CT_CURVE=.5;   // probabilità che un raccordo sia curvo (parte nella direzione della strada e piega dolcemente)
const CT_CUCI=[320,280,40,90];   // distanza massima capo-capo · prolungamento dritto · angolo massimo (gradi) · aggancio di sbieco
function ctSeal(C){const m=C.m,cosA=Math.cos(CT_CUCI[2]*Math.PI/180);
 const len=P=>{let l=0;for(let i=1;i<P.length;i++)l+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return l};
 const edge=e=>Math.min(e[0],e[1],WW-e[0],WH-e[1])<80;
 const inLot=(x,y)=>C.lots.some(L=>cInside(L.wp,x,y,20));   // ben dentro un lotto (i bordi sfiorati non contano)
 const wet=(x,y)=>wetCell(x,y)&&inWater(x,y,0);
 const hit=(r,e)=>ctNearR(m,e[0],e[1]).some(o=>o!==r&&segNear(o.pts,e[0],e[1])[0]<r.w/2+o.w/2+CT_RACCORDO);
 const dir=(P,end)=>{const e=end?P[P.length-1]:P[0];let f=null;for(let i=1;i<P.length;i++){const q=end?P[P.length-1-i]:P[i];if(Math.hypot(q[0]-e[0],q[1]-e[1])>=60){f=q;break}}f=f||(end?P[0]:P[P.length-1]);const l=Math.hypot(e[0]-f[0],e[1]-f[1])||1;return[(e[0]-f[0])/l,(e[1]-f[1])/l]};
 const clear=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12);for(let i=1;i<n;i++){const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;if(inLot(x,y))return false}return true};
 const ok=r=>r.cls!='hw'&&r.pts.length>=2;
 let ch=true,it=0;while(ch&&it++<8){ch=false;
  const F=[];for(const r of m.roads){if(!ok(r))continue;for(const end of[0,1]){const P=r.pts,e=end?P[P.length-1]:P[0];if(edge(e)||hit(r,e))continue;F.push({r,end,e,d:dir(P,end)})}}
  const used=new Set();
  // a) capo-capo
  const pairs=[];for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const A=F[i],B=F[j];if(A.r===B.r)continue;const dx=B.e[0]-A.e[0],dy=B.e[1]-A.e[1],l=Math.hypot(dx,dy);if(l>CT_CUCI[0])continue;
   if(l>130&&((A.d[0]*dx+A.d[1]*dy)/l<cosA||(-B.d[0]*dx-B.d[1]*dy)/l<cosA))continue;pairs.push([l,A,B])}   // vicinissimi: si cuciono comunque
  pairs.sort((a,b)=>a[0]-b[0]);
  for(const[,A,B]of pairs){if(used.has(A.r)||used.has(B.r)||A.r.grid!=B.r.grid||!clear(A.e,B.e)||!ctCurve(A.e,B.e,A.d,B.d,20).every(q=>!inLot(q[0],q[1])))continue;used.add(A.r);used.add(B.r);
   const PA=A.end?A.r.pts:A.r.pts.slice().reverse(),PB=B.end?B.r.pts.slice().reverse():B.r.pts,K=len(PA)>=len(PB)?A.r:B.r;
   const pts=PA.concat(ctCurve(A.e,B.e,A.d,B.d,40).slice(1,-1),PB);
   const nr=Object.assign({},K,{pts});delete nr.bb;
   m.roads=m.roads.filter(r=>r!==A.r&&r!==B.r);m.roads.push(nr);ch=true}
  if(ch)ctReindex(C);
  // b) prolungamento dritto fino alla prima strada
  for(const f of F){if(used.has(f.r))continue;const r=f.r;let t=null;
   for(let s=10;s<=CT_CUCI[1];s+=10){const x=f.e[0]+f.d[0]*s,y=f.e[1]+f.d[1]*s;if(inLot(x,y))break;const o=ctNearR(m,x,y).find(o=>o!==r&&segNear(o.pts,x,y)[0]<o.w/2);if(o){const q=segNear(o.pts,x,y);t=[q[1],q[2]];break}}
   if(!t){let bq=null;for(const o of ctNearR(m,f.e[0],f.e[1])){if(o===r)continue;const q=segNear(o.pts,f.e[0],f.e[1]),dx=q[1]-f.e[0],dy=q[2]-f.e[1],l=Math.hypot(dx,dy)||1;if(q[0]-o.w/2<CT_CUCI[3]&&(f.d[0]*dx+f.d[1]*dy)/l>.5&&(!bq||q[0]<bq[0])&&clear(f.e,[q[1],q[2]]))bq=q}if(bq)t=[bq[1],bq[2]]}   // vicino ma di sbieco: al punto più vicino
   if(!t)continue;const cv=Math.hypot(t[0]-f.e[0],t[1]-f.e[1])>60&&C.R()<CT_CURVE?ctCurve(f.e,t,f.d,null,40):null,L=(cv&&cv.every(q=>!inLot(q[0],q[1]))?cv:ctLine(f.e,t,40)).slice(1);   // a volte curvo
   if(f.end)r.pts.push(...L);else r.pts.unshift(...L.reverse());used.add(r);ch=true}
  if(ch)ctReindex(C);
  // c) monconi corti
  for(const f of F){const r=f.r,P=r.pts;if(used.has(r)||r.grid)continue;if(len(P)<CT_MONCONE){used.add(r);r.dead=1;ch=true}}
  // d) raccordi corti inutili: tutti e due i capi toccano la stessa strada (o uno non tocca niente)
  const hs=(r,e)=>ctNearR(m,e[0],e[1]).filter(o=>o!==r&&!o.dead&&segNear(o.pts,e[0],e[1])[0]<r.w/2+o.w/2+CT_RACCORDO);
  for(const r of m.roads){if(r.grid||r.cls=='hw'||len(r.pts)>=CT_MONCONE)continue;const A=hs(r,r.pts[0]),B=hs(r,r.pts[r.pts.length-1]);
   if(!A.length||!B.length||A.some(o=>B.includes(o))){r.dead=1;ch=true}}
  if(ch){m.roads=m.roads.filter(r=>!r.dead);ctReindex(C)}}}
const ctNearR=(m,x,y)=>m.roadCells.get(Math.floor(x/100)*1024+Math.floor(y/100))||[];   // strade entro ~200 px (indice a celle)
function ctReindex(C){const m=C.m,rs=m.roads;m.roadCells=new Map();m.roads=[];if(C.cg){C.cg.road.fill(0);C.cg.zn=null}for(const r of rs)ctAddRoad(C,r)}
// 7f) raccordi: un capo di strada che tocca un'altra strada o le arriva a meno di CT_RACCORDO px si allunga fino al suo asse, con un incrocio pieno (niente strozzature)
function ctJoin(C){const m=C.m;
 for(const rd of m.roads)for(const end of[0,1]){const P=rd.pts,e=end?P[P.length-1]:P[0];let best=null;
  for(const o of m.roads){if(o===rd)continue;const q=segNear(o.pts,e[0],e[1]);if(q[0]<rd.w/2+o.w/2+CT_RACCORDO&&(!best||q[0]<best[0][0]))best=[q,o]}
  if(!best)continue;let[q,o]=best;
  const f=end?P[P.length-2]:P[1],dx=e[0]-f[0],dy=e[1]-f[1],dl=Math.hypot(dx,dy)||1;
  for(let s=4;s<=rd.w/2+o.w+CT_RACCORDO+30;s+=4){const x=e[0]+dx/dl*s,y=e[1]+dy/dl*s,h=segNear(o.pts,x,y);if(h[0]<4){q=[Math.hypot(h[1]-e[0],h[2]-e[1]),h[1],h[2],h[3]];break}}   // prima dritto fino all'asse dell'altra strada: incrocio pulito
  const i=Math.min(q[3]+1,o.pts.length-1),j=q[3],a=Math.atan2(o.pts[i][1]-o.pts[j][1],o.pts[i][0]-o.pts[j][0]);
  const tx=q[1]-e[0],ty=q[2]-e[1],tl=Math.hypot(tx,ty);if(segNear(o.pts,e[0],e[1])[0]<o.w/2&&tl<o.w/2||tl>1&&(dx*tx+dy*ty)/(dl*tl)<.6)continue;   // già sopra l'altra strada, o le corre di fianco: nessun raccordo storto
  if(q[0]>1){const t=[q[1],q[2]];if(end)P.push(t);else P.unshift(t)}
  if(!m.junc.some(j=>Math.hypot(j.x-q[1],j.y-q[2])<CT_STRISCE))m.junc.push({x:q[1],y:q[2],w:Math.max(rd.w,o.w),a})}}   // attraversamenti mai troppo vicini
const CT_STRISCE=160;   // distanza minima fra due incroci con attraversamenti pedonali (px)
const CT_RACCORDO=10;
const CT_ROCCE_SC=2.2;              // scala delle rocce dei lotti
const CT_ROCCE_MIN=.5;              // rocce in ogni lotto (minimo, × area), oltre ai valori per tema
const CT_LAGHETTI=.9;               // probabilità di un laghetto nei parchi abbastanza grandi
const CT_SPEC_PRIMA=2;              // siti speciali piazzati prima delle città (posto sempre riservato)
const CT_MURI=[.9,1.8];              // muretti: probabilità di un tratto sul perimetro del lotto · muretti interni per 100.000 px² (dritti o a L)
const CT_MURI_L=[100,280];           // lunghezza di un tratto di muretto (px)
const CT_MURI_PER=6;                 // tentativi di tratti di muro sul perimetro per lotto
// tratti di muro: sul perimetro (in parte) e dentro il lotto, dritti o a L; attaccati a un edificio o ad almeno CT_VICOLO_MURO px (ctWallOK)
function ctMuri(C){const{R,rr,ri}=C;
 const lay=(pts,th,L)=>{const O=[];for(let i=0;i<pts.length-1;i++){const A=pts[i],B=pts[i+1],l=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.round(l/70)),a=Math.atan2(B[1]-A[1],B[0]-A[0]);
   for(let k=0;k<n;k++){const x=A[0]+(B[0]-A[0])*(k+.5)/n,y=A[1]+(B[1]-A[1])*(k+.5)/n,o=ctWallPiece(C,x,y,l/n+(k==n-1&&i<pts.length-2?th+4:2),th,a);
    if(!cInside(L.wp,x,y,2)||ctFlatHit(C,x,y,th)||!ctWallOK(C,o)||qobs(o.x,o.y,o.r+60,[]).some(b=>b.t=='b'&&b.ty!='wall'&&b.ty!='rock'&&!b.dead&&(g=>g>.5&&g<CT_VICOLO_MURO+2)(cGap(o,b)))||O.some(q=>cGap(o,q)>CT_TOCCA&&cGap(o,q)<CT_VICOLO_MURO))return false;O.push(o)}}
  for(const o of O){for(const t of qobs(o.x,o.y,o.r+40,[]))if(t.t=='t'&&!t.dead){const l=toLocal(o,t.x,t.y);if(bsd(o,l[0],l[1])<t.r*.6)t.dead=1}ctAddObs(C,o)}return true};
 if(C.P&&C.P.muretti===0)return;
 for(const L of C.lots){if(L.walled||L.nudo||/piazza/.test(L.th)||L.rings||L.schema=='castello')continue;const th=rr(12,16);
  for(let q=0;q<CT_MURI_PER;q++)if(R()<CT_MURI[0]*(1-q*.12)){const P=ctInset(L.wp,10);for(let t=0;t<8;t++){const i=ri(0,P.length-1),A=P[i],B=P[(i+1)%P.length],l=Math.hypot(B[0]-A[0],B[1]-A[1]),len=Math.min(l-20,rr(CT_MURI_L[0],CT_MURI_L[1]));if(len<CT_MURI_L[0])continue;
    const t0=rr(10,l-10-len)/l,t1=t0+len/l,p0=[A[0]+(B[0]-A[0])*t0,A[1]+(B[1]-A[1])*t0],p1=[A[0]+(B[0]-A[0])*t1,A[1]+(B[1]-A[1])*t1];if(lay([p0,p1],th,L))break}}   // tratto sul perimetro
  const nI=L.W*L.H/100000*CT_MURI[1]*rr(.3,1.4)*(/park/.test(L.th)?CT_MURI_PARCO:1);   // muri interni (nei parchi molti meno; quelli sul perimetro restano)
  for(let k=0,n=/park/.test(L.th)?Math.floor(nI+R()):Math.round(nI);k<n;k++)for(let t=0;t<8;t++){const p=ctToW(L,rr(-.4,.4)*L.W,rr(-.4,.4)*L.H),a=L.a+ri(0,3)*Math.PI/2,l1=rr(CT_MURI_L[0],CT_MURI_L[1]),A=[p[0]+Math.cos(a)*l1,p[1]+Math.sin(a)*l1],P=[p,A];
   if(R()<.45){const a2=a+(R()<.5?1:-1)*Math.PI/2,l2=rr(CT_MURI_L[0],CT_MURI_L[1]*.7);P.push([A[0]+Math.cos(a2)*l2,A[1]+Math.sin(a2)*l2])}   // a L
   if(P.every(q=>cInside(L.wp,q[0],q[1],20))&&lay(P,th,L))break}}}
const CT_MURI_PARCO=.1;              // parchi: quota dei muri interni rispetto agli altri lotti (sul perimetro nessuna riduzione)
const CT_MEZZI=2;
const CT_PORTO_P=[.9,.8,.6,.3,.15];    // probabilità di un porto garantito per densità (Metropoli … Selvaggia)
const CT_MOLI=[.8,320];              // costa grigia: probabilità per posto · distanza minima fra moli
const CT_MOLI_N=[10,7,4,2,1];        // moli massimi sulla costa per densità (Metropoli … Selvaggia)             // costa urbana: probabilità di un molo a ogni posto (ogni 350 px di costa) · distanza minima fra moli
const CT_SPIAGGIA=.3;                // spiaggia: probabilità di un gruppo di ombrelloni a ogni posto (ogni 200 px di costa)
// isole: sempre qualche roccia e qualche albero (un edificio sopra li toglie)
function ctIsole(C){const m=C.m,{rr,ri,R}=C;for(const s of m.isles){const R0=s.a.reduce((t,v)=>t+v,0)/s.a.length;if(R0<40)continue;   // raggio medio (le isole sono irregolari)
 const pt=(mg,f)=>{for(let t=0;t<30;t++){const a=rr(0,TAU),d=Math.sqrt(R())*rad(s,s.x+Math.cos(a)*s.R,s.y+Math.sin(a)*s.R)*.9,x=s.x+Math.cos(a)*d,y=s.y+Math.sin(a)*d;if(isleM(x,y)>=mg&&f(x,y))return true}return false};
 const rock=(x,y,r)=>{const n0=m.obs.length;C.K0.rock(x,y,r,true);for(let j=n0;j<m.obs.length;j++)m.obs[j].lt=1;return m.obs.length>n0};
 for(let i=0,n=clamp(Math.round(R0*R0/2500),2,7);i<n;i++){let r=(i?rr(22,44):rr(40,64))*CT_ISOLE_D[0];pt(r*.9,(x,y)=>{if(!rock(x,y,r)&&!rock(x,y,r*=.7))return false;   // rocce grosse, con qualche sasso attorno
   for(let k=0,q=ri(0,3);k<q;k++){const a=rr(0,TAU),d=r+rr(10,30);rock(x+Math.cos(a)*d,y+Math.sin(a)*d,rr(10,22))}return true})}
 for(let i=0,n=clamp(Math.round(R0*R0/700*CT_ISOLE_D[1]),5,26);i<n;i++){const r=ctTreeR(C);pt(r*.7,(x,y)=>ctTree(C,x,y,r,null))}
 if(R0>=60&&R()<CT_ISOLE_D[2]){const sc=ri(0,2),V=[['parasol','sunbed','parasol','sunbed','crate'],['tent','crates','barrels','crate','gen'],['crates','pallet','barrels','crate','toolcart']][sc];   // spiaggetta, campeggio o deposito
  pt(30,(x0,y0)=>{const a0=rr(0,TAU);let n=0;for(let k=0;k<ri(3,6);k++){const x=x0+Math.cos(a0)*k*22+rr(-8,8),y=y0+Math.sin(a0)*k*22+rr(-8,8),v=V[k%V.length];if(isleM(x,y)<14||qobs(x,y,40,[]).some(o=>!o.dead&&Math.hypot(o.x-x,o.y-y)<o.r*(o.t=='t'?.5:1)+12))continue;
    m.flat.push({k:'veh',v,x,y,a:a0+(v=='sunbed'?Math.PI/2:0),col:v=='parasol'?C.pick(['#e74c3c','#f1c40f','#2e86c1','#27ae60']):C.pick(['#8a6a3a','#c0392b','#27ae60','#e67e22','#6b7580','#f4f1e8']),r:v=='tent'?16:10,s:ri(0,1e6)});n++}return n>0})}}}
const CT_ISOLE_D=[1,1,.7];   // isole: scala delle rocce · quantità di alberi · probabilità di una spiaggetta/campeggio/deposito
// molo urbano: container impilati, camion, muletti, casse, pallet e barili lungo l'asse (dentro i bordi, dove passano i lampioni)
const CT_MOLO_DECO=[.8,2,[2,6]];   // probabilità di container · gruppi di container massimi · oggetti (min, max)
const CT_MOLO_PORTO=[.9,3,[4,8]];  // moli del porto: come sopra, più carichi
function ctMoloDeco(C,p,ex){ex=ex||{};const m=C.m,{R,rr,ri,pick}=C,P=(u,v)=>[p.x+p.c*u-p.s*v,p.y+p.s*u+p.c*v],hw=p.W/2-12,u0=ex.u0!=null?ex.u0:-p.L/2+p.L*.3,u1=p.L/2-18,put=(ex.blk||[]).slice(),DK=ex.dk||CT_MOLO_DECO;   // ex: u0 inizio · blk zone vietate [u,v,mezza lunghezza,mezza larghezza] · dk quantità
 const fits=(u,v,a,b)=>u-a>=u0&&u+a<=u1&&Math.abs(v)+b<=hw&&!put.some(q=>Math.abs(q[0]-u)<q[2]+a+8&&Math.abs(q[1]-v)<q[3]+b+6);
 for(let g=0;g<DK[1];g++){if(R()>=DK[0]*(g?.6:1))break;const ny=Math.max(1,Math.min(ri(1,2),Math.floor(hw*2/24))),nx=ri(1,3),a=nx*28,b=ny*12;
  for(let t=0;t<10;t++){const u=rr(u0+a,u1-a),v=rr(-hw+b,hw-b);if(!fits(u,v,a,b))continue;const q=P(u,v),o=ctSpecialW(C,q[0],q[1],p.a,'cont',nx*56,ny*24,{},null,null);
   if(qobs(o.x,o.y,o.r+30,[]).some(b2=>!b2.dead&&b2.t=='b'&&cGap(o,b2)<6))continue;ctAddObs(C,o);put.push([u,v,a,b]);break}}
 const V=['forklift','forklift','crates','pallet','barrels','crate','hauler','van','toolcart'];
 for(let i=0,n=ri(DK[2][0],DK[2][1]);i<n;i++){const v0=pick(V),big=v0=='hauler',r=big?24:v0=='van'?14:11;
  for(let t=0;t<10;t++){const u=rr(u0+r,u1-r),v=rr(-hw+r*.6,hw-r*.6);if(!fits(u,v,big?r:r*.8,r*.6))continue;const q=P(u,v);
   m.flat.push({k:'veh',v:v0,x:q[0],y:q[1],a:p.a+(R()<.5?0:Math.PI)+(big?0:rr(-.3,.3)),col:pick(['#8a6a3a','#c0392b','#27ae60','#e67e22','#6b7580','#f1c40f','#2e86c1']),r,s:ri(0,1e6),o:{cc:pick(CONT_COL)}});put.push([u,v,big?r:r*.8,r*.6]);break}}}
// costa: moli sulla costa urbana (vicino a lotti o terreno urbano), ombrelloni e lettini sulla spiaggia
function ctCosta(C){const m=C.m,{R,rr,ri}=C,A=SIDE*Math.PI/2,ca=Math.cos(A),sa=Math.sin(A);
 const NM=CT_MOLI_N[C.DI]||0,V=[];for(let v=300;v<WH-300;v+=30)V.push([R(),v]);V.sort((a,b)=>a[0]-b[0]);let nm=0;   // posti della costa in ordine casuale
 for(const[,v]of V){if(nm>=NM)break;if(R()>=CT_MOLI[0])continue;const c=coastV(v),p0=fromUV(c-60,v);if(wetCell(p0[0],p0[1]))continue;
  const b=m.bio[(p0[1]/TC|0)*GW+(p0[0]/TC|0)];if(b!=BIO.urban&&b!=BIO.rock)continue;   // costa grigia (urbana o rocciosa), non la spiaggia
  if(m.rivers.some(rv=>Math.abs(rv.bv-v)<250)||m.piers.some(q=>Math.hypot(q.x-p0[0],q.y-p0[1])<(q.quay?260:CT_MOLI[1])))continue;
  let ok=0;for(let t=0;t<5&&!ok;t++){const u1=c-10,L0=rr(180,360)*(1-t*.1),Lp=L0*1.2,Wp=rr(50,90)*(1-t*.08),q=fromUV(u1+L0-Lp/2,v),tip=fromUV(u1+L0-20,v),bk=fromUV(u1-L0*.2,v),PR=[fromUV(u1-L0*.2,v-Wp/2),fromUV(u1+L0,v-Wp/2),fromUV(u1+L0,v+Wp/2),fromUV(u1-L0*.2,v+Wp/2)];
   if(!inWater(tip[0],tip[1],0)||C.lots.some(L=>cNear(L.bp,q[0],q[1],Wp/2)||cNear(L.bp,tip[0],tip[1],Wp/2))||onRoad(bk[0],bk[1],Wp/2)||qobs(q[0],q[1],Lp/2+40,[]).some(o=>!o.dead&&cNear(PR,o.x,o.y,o.r+3)))continue;   // solo dove non tocca nulla (si prova più corto e stretto)
   const pp={x:q[0],y:q[1],a:A,c:ca,s:sa,L:Lp,L0,W:Wp,u1,pv:v,mo:1};m.piers.push(pp);ctMoloDeco(C,pp);nm++;ok=1}}
 const cols=['#e74c3c','#f1c40f','#2e86c1','#27ae60','#e67e22','#9b59b6','#ecf0f1'];
 for(let v=200;v<WH-200;v+=rr(150,250)){if(R()>=CT_SPIAGGIA)continue;const c=coastV(v),u=c-rr(30,80),p=fromUV(u,v);if(wetCell(p[0],p[1])&&inWater(p[0],p[1],10))continue;
  if(m.bio[(p[1]/TC|0)*GW+(p[0]/TC|0)]!=BIO.sand)continue;const n=ri(3,7),col=C.pick(cols),one=R()<.6;
  for(let i=0;i<n;i++){const q=fromUV(u+rr(-6,6),v+(i-(n-1)/2)*36),x=q[0],y=q[1];if(inWater(x,y,12)||onRoad(x,y,14)||qobs(x,y,30,[]).some(o=>!o.dead&&Math.hypot(o.x-x,o.y-y)<o.r+14))continue;
   m.flat.push({k:'veh',v:'parasol',x,y,a:0,col:one?col:C.pick(cols),r:10,s:C.ri(0,1e6)});
   const b=fromUV(u-16,v+(i-(n-1)/2)*36);if(!onRoad(b[0],b[1],10))m.flat.push({k:'veh',v:'sunbed',x:b[0],y:b[1],a:A+Math.PI/2,col:C.pick(['#f4f1e8','#ecf0f1','#f8c471']),r:9,s:C.ri(0,1e6)})}}}                    // veicoli e oggetti sparsi sui lotti (× area): a gruppetti ordinati
const CT_MEZZI_TIPI={urb:['van','van','pickup','taxi','crate','crates','barrels','cone','booth','toolcart'],ind:['hauler','tanker','forklift','dumper','mixer','van','crates','pallet','barrels','crate','gen','toolcart','excav','mcrane'],
 mil:['army','jeep','apc','sandbags','crates','tent','gen','dish','barrels','hauler'],rur:['tractor','trailer','haybale','haysq','pickup','trough','crates','barrels'],
 port:['forklift','forklift','forklift','hauler','hauler','tanker','crates','pallet','pallet','barrels','crate','van','toolcart','mcrane'],villa:['pickup','van','bench','table','parasol']};   // port: banchine del porto · villa: niente container né mezzi da lavoro
// auto e furgoni parcheggiati accanto agli edifici: in fila lungo un lato, a pochi px dal muro, mai su strade, superfici occupate o altri oggetti
const CT_ACCOSTA=[.45,3];   // probabilità per edificio · auto massime per fila
function ctAccosta(C){const m=C.m,{R,rr,ri,pick}=C;
 for(const L of C.lots){if(/piazza|park/.test(L.th)||L.nudo||L.schema=='castello')continue;for(const o of qobs(L.x,L.y,Math.hypot(L.W,L.H)/2+20,[])){if(o.dead||o.t!='b'||o.ty!='house'||!cInside(L.wp,o.x,o.y,0)||R()>=CT_ACCOSTA[0])continue;
  const sd=ri(0,3),lu=sd<2,sg=sd%2?1:-1,len=lu?o.h:o.w,dep=lu?o.w:o.h,van=R()<.3,cl=van?30:26,cw=van?14:12,k=Math.min(ri(1,CT_ACCOSTA[1]),Math.floor((len-10)/(cl+6)));if(k<1)continue;
  const off=sg*(dep/2+cw/2+5),st=rr(-len/2+cl/2+4,len/2-cl/2-4-(k-1)*(cl+6));
  for(let i=0;i<k;i++){const t=st+i*(cl+6),lx=lu?off:t,ly=lu?t:off,x=o.x+lx*o.c-ly*o.s,y=o.y+lx*o.s+ly*o.c,a=o.a+(lu?Math.PI/2:0)+(R()<.5?0:Math.PI);
   const l=toLocal(o,x,y);if(bsd(o,l[0],l[1])>cw/2+9)break;   // forme non rettangolari: solo dove il muro è davvero vicino
   if(!cInside(L.wp,x,y,cl/2)||onRoad(x,y,cl/2+2)||ctFlatHit(C,x,y,cl/2)||m.flat.some(f=>(f.k=='car'||f.k=='veh')&&Math.hypot(f.x-x,f.y-y)<cl))break;
   if(qobs(x,y,cl+60,[]).some(b=>!b.dead&&b!==o&&(b.t=='t'?Math.hypot(b.x-x,b.y-y)<b.r*.6+cl/2:(()=>{const q=toLocal(b,x,y);return bsd(b,q[0],q[1])<cl/2+3})())))break;
   m.flat.push(van?{k:'veh',v:'van',x,y,a,col:pick(CAR_COL),r:14,s:ri(0,1e6)}:{k:'car',x,y,a,col:pick(CAR_COL),len:24,wid:11})}}}}
const CT_CONT=[.6,.35,.18,.15];   // probabilità che un gruppo di mezzi sia invece una pila di container (industriale, militare, città, campagna)
function ctContainer(C,L,put){const m=C.m;for(let t=0;t<16;t++){const nx=C.ri(1,4),ny=C.ri(1,3),w=nx*56,h=ny*24,p=ctToW(L,C.rr(-.4,.4)*L.W,C.rr(-.4,.4)*L.H),a=L.a+C.pick([0,Math.PI/2]),c=Math.cos(a),s=Math.sin(a),r=Math.hypot(w,h)/2;
  if(put.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<q[2]+r))continue;
  const F=[[-1,-1],[1,-1],[1,1],[-1,1],[0,0],[0,-1],[0,1]].map(q=>[p[0]+q[0]*w/2*c-q[1]*h/2*s,p[1]+q[0]*w/2*s+q[1]*h/2*c]);   // angoli, centro e metà dei lati lunghi
  if(!F.every(q=>cInside(L.wp,q[0],q[1],6)&&!onRoad(q[0],q[1],6)&&!(wetCell(q[0],q[1])&&inWater(q[0],q[1],0)))||ctFlatHit(C,p[0],p[1],r))continue;
  if(qobs(p[0],p[1],r+60,[]).some(b=>!b.dead&&Math.hypot(b.x-p[0],b.y-p[1])<b.r+r+CT_VICOLO&&(b.t=='t'?F.some(q=>Math.hypot(b.x-q[0],b.y-q[1])<b.r*.5+10)||Math.hypot(b.x-p[0],b.y-p[1])<b.r*.5+Math.min(w,h)/2:F.some(q=>{const l=toLocal(b,q[0],q[1]);return bsd(b,l[0],l[1])<CT_VICOLO+2}))))continue;
  const o=ctSpecialW(C,p[0],p[1],a,'cont',w,h,{},L,CT_TEMI[L.th]);if(qobs(o.x,o.y,o.r+40,[]).some(b=>!b.dead&&b.t=='b'&&cGap(o,b)<CT_VICOLO+2))continue;
  ctAddObs(C,o);put.push([o.x,o.y,o.r]);return true}return false}
// veicoli e oggetti sui lotti: furgoni, camion, casse, pallet... secondo il tipo di quartiere, a gruppetti allineati, mai su edifici, strade, acqua o superfici occupate
function ctMezzi(C){const m=C.m,put=[];
 for(const L of C.lots){if(/piazza|park/.test(L.th)||L.plat||L.schema=='castello')continue;const T=CT_TEMI[L.th],zt=T.zt||'urban',V=CT_MEZZI_TIPI[L.th=='p'?'port':L.th=='v'?'villa':zt=='mil'||zt=='military'?'mil':zt=='indus'?'ind':zt=='rural'?'rur':'urb'],n=Math.round(L.W*L.H/30000*CT_MEZZI*(L.th=='p'?1.8:1)*C.rr(.5,1.5));
  const kc=V===CT_MEZZI_TIPI.ind||V===CT_MEZZI_TIPI.port?0:V===CT_MEZZI_TIPI.mil?1:V===CT_MEZZI_TIPI.urb?2:V===CT_MEZZI_TIPI.villa?-1:3;   // villa (-1): mai container
  for(let g=0;g<n;g++){if(kc>=0&&C.R()<CT_CONT[kc]&&ctContainer(C,L,put))continue;   // un gruppo di container impilati al posto dei mezzi
const p0=ctToW(L,C.rr(-.42,.42)*L.W,C.rr(-.42,.42)*L.H),a=L.a+C.pick([0,Math.PI/2,Math.PI,-Math.PI/2]),car=C.R()<.35,v=C.pick(V),k=C.ri(1,4),r=car?14:/hauler|tanker|dumper|mixer|excav|mcrane|army|apc|tractor|trailer|bus/.test(v)?24:14,col=C.pick(CAR_COL);
   for(let i=0;i<k;i++){const x=p0[0]+Math.cos(a+Math.PI/2)*i*r*1.7,y=p0[1]+Math.sin(a+Math.PI/2)*i*r*1.7;
    if(!cInside(L.wp,x,y,r+6)||onRoad(x,y,r+4)||ctFlatHit(C,x,y,r)||wetCell(x,y)&&inWater(x,y,r)||put.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2]+r+4))break;
    if(qobs(x,y,r+70,[]).some(o=>!o.dead&&(o.t=='t'?Math.hypot(o.x-x,o.y-y)<o.r*.6+r:(()=>{const l=toLocal(o,x,y);return bsd(o,l[0],l[1])<r+5})())))break;
    m.flat.push(car?{k:'car',x,y,a:a+Math.PI/2,col,len:24,wid:11}:{k:'veh',v,x,y,a:a+C.rr(-.08,.08),col:C.pick(['#8a6a3a','#c0392b','#27ae60','#e67e22','#6b7580','#cfc8b8',col]),r,s:C.ri(0,1e6)});put.push([x,y,r])}}}}
const CT_PONTE_MIN=450;              // un raccordo sull'acqua solo se non c'è già un ponte entro questa distanza
const CT_RIEMPI=110;                 // spazio vuoto (px dal più vicino edificio) oltre il quale si aggiunge un edificio sparso
const CT_BORDI=[.35,.35];            // lati del lotto che danno su una strada: probabilità di un parcheggio · di un filare di alberi
// superfici dove non vanno edifici, alberi o rocce (piste, piazzole, campi, vasche...)
const CT_NOFLAT=' lot motorpool range pad launchpad drydock pool court circ basins transformer rail pit field arena stockpile yard refuelScene ';
function ctFlatHit(C,x,y,mg){for(const f of C.m.flat){if(!CT_NOFLAT.includes(' '+f.k+' ')&&!(f.k=='slab'&&f.t==4))continue;
  if(f.k=='refuelScene'){if(Math.hypot(x-f.x,y-f.y)<84+mg)return true;continue}
  if(f.r!=null&&f.x!=null){if(Math.hypot(x-f.x,y-f.y)<f.r+mg)return true;continue}if(f.w==null)continue;const c=Math.cos(f.a||0),s=Math.sin(f.a||0),dx=x-f.x,dy=y-f.y,u=dx*c+dy*s,v=-dx*s+dy*c;if(Math.abs(u)<f.w/2+mg&&Math.abs(v)<f.h/2+mg)return true}return false}
// edifici sparsi dove nel lotto resta molto spazio vuoto
function ctInfill(C,L,T){if(L.nudo||C.P&&C.P.riempi===0)return;if(/piazza/.test(L.th)||L.th=='a'||L.rings||L.schema=='castello')return;const m=C.m,mg=L.mg||20,st=60,n0=Math.round(L.W*L.H/45000);let n=0;
 for(let u=-L.W/2+mg+40;u<L.W/2-mg-40&&n<n0;u+=st)for(let v=-L.H/2+mg+40;v<L.H/2-mg-40&&n<n0;v+=st){if(C.R()<.5)continue;const p=ctToW(L,u+C.rr(-15,15),v+C.rr(-15,15));
  if(!cInside(L.wp,p[0],p[1],mg+40)||ctFlatHit(C,p[0],p[1],30)||wetCell(p[0],p[1]))continue;
  if(qobs(p[0],p[1],CT_RIEMPI+80,[]).some(o=>o.t=='b'&&!o.dead&&o.ty!='rock'&&cGap(o,{x:p[0],y:p[1],r:1,pr:[{k:'c',x:0,y:0,a:1}],c:1,s:0})<CT_RIEMPI))continue;
  const w=C.rr(60,120),h=C.rr(60,110),sh=ctShape(C,T,'A',w,h);if(!sh)continue;const o=ctHouse(C,L,T,p[0],p[1],L.a+C.pick([0,Math.PI/2,C.rr(-.4,.4)]),ctPieces(sh,w,h,C),sh,w,h);
  if(!ctRim(o).every(q=>cInside(L.wp,q[0],q[1],4))||qobs(o.x,o.y,o.r+60,[]).some(b=>b.t=='b'&&!b.dead&&cGap(o,b)<CT_VICOLO+4))continue;
  for(const t of qobs(o.x,o.y,o.r+40,[]))if(t.t=='t'&&Math.hypot(t.x-o.x,t.y-o.y)<o.r+t.r*.5)t.dead=1;
  o.lot=L.id;ctAddObs(C,o);if(o.ty=='house')m.blds.push(o);n++}}
// parcheggi: almeno uno per lotto (prima sui lati che danno su una strada; si salta solo se non c'è posto), altri a caso · filari di alberi sui lati verso la strada
function ctBordi(C){const m=C.m;
 for(const L of C.lots){if(/piazza/.test(L.th)||L.rings||L.nudo)continue;const T=CT_TEMI[L.th],sides=[0,1,2,3].map(k=>{const lu=k<2,sg=k%2?1:-1,nx=lu?L.c*sg:-L.s*sg,ny=lu?L.s*sg:L.c*sg,hb=lu?L.W/2:L.H/2;
   return{k,nx,ny,tx:-ny,ty:nx,hb,sl:lu?L.H:L.W,rd:onRoad(L.x+nx*(hb+40),L.y+ny*(hb+40),10),o:C.R()}}).sort((a,b)=>(b.rd-a.rd)||(a.o-b.o));let np=0;
  const park=S=>{for(let t=0;t<4;t++){const len=S.sl*C.rr(.3,.8)*(1-t*.15),d=T.zt=='mil'?C.rr(76,90):C.R()<.6?C.rr(46,56):C.rr(122,134),o=C.rr(-1,1)*(S.sl-len)/2*.8,cx=L.x+S.nx*(S.hb-d/2-6)+S.tx*o,cy=L.y+S.ny*(S.hb-d/2-6)+S.ty*o;
    if(len<70)return false;const P=[[-len/2,-d/2],[len/2,-d/2],[len/2,d/2],[-len/2,d/2]].map(q=>[cx+S.tx*q[0]+S.nx*q[1],cy+S.ty*q[0]+S.ny*q[1]]);
    if(!P.every(q=>cInside(L.wp,q[0],q[1],2))||ctFlatHit(C,cx,cy,Math.max(len,d)/2)||qobs(cx,cy,len/2+60,[]).some(b=>b.t=='b'&&!b.dead&&(P.concat([[cx,cy]]).some(q=>{const l=toLocal(b,q[0],q[1]);return bsd(b,l[0],l[1])<6})||cNear(P,b.x,b.y,b.r*.4))))continue;
    for(const q of qobs(cx,cy,len/2+40,[]))if(q.t=='t'&&cNear(P,q.x,q.y,q.r*.6))q.dead=1;
    m.flat.push({k:'lot',x:cx,y:cy,w:len,h:d,a:Math.atan2(S.ty,S.tx),s:C.ri(0,1e6),mil:T.zt=='mil'?1:0});return true}return false};
  for(const S of sides){if((np==0||S.rd&&C.R()<CT_BORDI[0])&&park(S)){np++;continue}
   if(S.rd&&C.R()<CT_BORDI[1]){const n=Math.floor(S.sl/38);for(let i=1;i<n;i++){const o=-S.sl/2+i*S.sl/n,x=L.x+S.nx*(S.hb-16)+S.tx*o,y=L.y+S.ny*(S.hb-16)+S.ty*o;if(!ctFlatHit(C,x,y,10))ctTree(C,x,y,C.rr(14,18),null)}}}}}   // filare
const CT_CANALI=.45;                // quota dei piazzali con un canale
const CT_STRADINE=.97;              // probabilità che un piazzale abbia stradine interne o canali (se c'è posto)
const CT_ROCCE={park:1.4,res:.25,campus:.4,old:0,com:0,uff:0,piazza:0,piazzale:0,ind:.2,i:.3,p:0,y:.3,k:.3,n:.8,c:.6,c2:.6,a:.3,f:1,f2:1.2,v:1.2,q:3,s:.2};   // rocce per lotto (× area)
const CT_ARREDO={   // temi dei piazzali (GSLT) e pesi delle stradine per tipo di quartiere
 res:{th:['parco','viali','orti','sport','dehors','parcheggio'],st:{1:2,3:1,4:3,5:2,6:2}},
 com:{th:['parcheggio','dehors','ambulanti','fontana','statue','viali'],st:{0:2,2:2,4:2,5:2,6:1}},
 uff:{th:['parcheggio','fontana','statue','eliporto','viali'],st:{0:3,2:2,4:1,6:2}},
 old:{th:['statue','fontana','ambulanti','dehors','viali'],st:{3:2,4:3,5:3}},
 campus:{th:['sport','viali','parco','antenne','parcheggio'],st:{0:2,1:2,3:2,6:1}},
 park:{th:['parco','viali','fontana','orti'],st:{1:3,3:2,4:3,6:2}},
 piazza:{th:['fontana','statue','ambulanti'],st:{3:2,5:1}},
 piazzale:{th:['parcheggio','ambulanti','deposito'],st:{1:2,5:1}},
 ind:{th:['deposito','officina','container','cisterne','cantiere','parcheggio','rottami'],st:{1:3,2:2,5:1}},
 i:{th:['deposito','officina','container','cisterne','cantiere','parcheggio','rottami'],st:{1:3,2:2,4:1}},
 p:{th:['container','banchine','deposito','officina','parcheggio'],st:{1:3,2:2}},
 c:{th:['checkpoint','deposito','eliporto','antenne','officina','parcheggio'],st:{0:2,1:2,2:2}},
 f:{th:['orti','parco','viali','rottami'],st:{1:2,4:2,5:3}},
 v:{th:['parco','viali','orti','fontana'],st:{1:2,3:2,4:3,6:2}},
 s:{th:['parcheggio','ambulanti','fontana','statue'],st:{0:3,1:2}}};
const CT_RACCORDO_MAX=240;           // un capo di strada libero raggiunge un'altra strada fino a questa distanza (tratto corto e dritto)
const CT_SFIORA=0,CT_SFIORA_PASSO=500;   // (0: niente raccordi fra strade che si sfiorano: creavano scalette di strade parallele)
const CT_DRITTO=10;                  // tolleranza dei rettilinei (px): sotto, le deviazioni si raddrizzano
const CT_DOPPIONE=30;                // una strada che corre a meno di questo (bordo a bordo) da un'altra per il 70% è un doppione: via   // due strade che si sfiorano (bordi fra 10 e 45 px) si uniscono con un tratto corto, al più uno ogni 500 px
const CT_ALLINEA_ANG=35;             // un lotto accanto con rotazione casuale entro questi gradi dall'allineamento del vicino si allinea comunque
const CT_VARIETA=.35;                // peso delle forme fuori dal tema o dalla famiglia richiesta dallo schema
const CT_RIPETI=1.6;                 // quanto pesa meno una forma per ogni volta che è già nel lotto
const CT_COMPLESSI=2.5;              // moltiplica il peso degli edifici complessi (forme unite a caso)
const CT_FRONTE=.85;                 // probabilità di provare un lotto senza strada a ogni posto libero ai lati delle strade (× densità della mappa)
const CT_FRONTE_W=[90,420],CT_FRONTE_D=[80,300];   // misure di quei lotti: lungo la strada · in profondità (px), molto varie
// 7g) ai bordi liberi di tutte le strade, da entrambi i lati: piccoli lotti con il loro piazzale e i loro edifici (niente strada attorno), secondo la densità della mappa
function ctFronte(C){const{R,rr}=C,m=C.m,pr=C.P?C.P.fronte||0:CT_FRONTE*Math.min(1,C.D.copre*1.3+.2);if(!pr)return;
 const near=(x,y)=>{let b=null,bd=900;for(const L of C.lots){const d=Math.hypot(L.x-x,L.y-y)-Math.hypot(L.W,L.H)/2;if(d<bd&&L.cl){bd=d;b=L}}return b};
 for(const rd of m.roads.slice()){if(rd.cls=='hw'||rd.ring)continue;const P=rd.pts;
  for(const sd of[1,-1]){let acc=0,need=rr(10,80);
   for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],sl=Math.hypot(b[0]-a[0],b[1]-a[1]);if(sl<1)continue;acc+=sl;if(acc<need)continue;acc=0;need=rr(40,140);if(R()>=pr)continue;
    const tx=(b[0]-a[0])/sl,ty=(b[1]-a[1])/sl,nx=-ty*sd,ny=tx*sd;
    for(let t=0;t<3;t++){const k=1-t*.3,W=rr(CT_FRONTE_W[0],CT_FRONTE_W[1])*k,D=Math.max(CT_FRONTE_D[0],rr(CT_FRONTE_D[0],CT_FRONTE_D[1])*k);
     const off=rd.w/2+(rd.sw?CT_MARCIAPIEDE/2:0)+8+D/2,x=a[0]+nx*off,y=a[1]+ny*off,L0=near(x,y);if(!L0)break;
     const T0=CT_TEMI[L0.th],th=C.P?'avamp':T0.k=='g'&&!/park|piazza/.test(L0.th)?L0.th:T0.tw===0?'ind':'res',L=ctLot(C,x,y,Math.atan2(ty,tx),W,D,th,'rett');
     if(!ctLotOK(C,L,28))continue;let bad=false;
     for(let u=-.5;u<=.5&&!bad;u+=C.P?.0625:.125)for(let v=-.5;v<=.5;v+=.25){const q=ctToW(L,u*W,v*D);if(onRoad(q[0],q[1],6)||wetCell(q[0],q[1])&&inWater(q[0],q[1],0)){bad=true;break}}
     if(bad||qobs(x,y,Math.hypot(W,D)/2+40,[]).some(o=>o.t=='b'&&o.ty!='rock'&&!o.dead&&cNear(L.bp,o.x,o.y,o.r+CT_VICOLO)))continue;
     ctAddLot(C,L,L0.cl,null,null);L.minor=true;ctBuild(C,L);
     if(!m.obs.some(o=>o.lot===L.id&&!o.dead&&o.t=='b'&&o.ty!='wall')){for(const o of m.obs)if(o.lot===L.id)o.dead=1;for(let q=m.flat.length-1;q>=0;q--)if(m.flat[q]._lot===L.id)m.flat.splice(q,1);C.lots=C.lots.filter(q=>q!==L);L0.cl.lots=L0.cl.lots.filter(q=>q!==L);continue}
     break}}}}
 for(const rd of m.roads)delete rd.per}
const CT_LOTTO_MIN=[240,170];        // lato corto minimo di un lotto: [normale, riempimento finale] (niente micro-lotti)
const CT_TRATTO_MIN=140;             // tratto minimo di una strada perimetrale (più corto non si stende)
// lotti rimasti senza edifici: via (superfici, alberi, celle della griglia)
function ctPrune(C){const m=C.m,has=new Set(),scan=()=>{has.clear();for(const o of m.obs)if(!o.dead&&o.t=='b'&&o.ty!='wall'&&o.ty!='rock'&&o.lot!=null)has.add(o.lot)};scan();
 for(const L of C.lots)if(!has.has(L.id)&&!L.nuc&&L.th!='piazza'&&Math.min(L.W,L.H)>=CT_LOTTO_MIN[1]&&!CT_SCHEMI[L.schema||'griglia'].nogira)ctRebuild(C,L,'grande');scan();   // prima si rifà con un edificio grande, poi si toglie
 C.lots=C.lots.filter(L=>{if(has.has(L.id)||L.nuc||L.th=='piazza')return true;   // le piazze (radure delle missioni) restano
  for(const o of m.obs)if(o.lot===L.id)o.dead=1;for(let i=m.flat.length-1;i>=0;i--)if(m.flat[i]._lot===L.id)m.flat.splice(i,1);
  if(L.g&&L.span)for(let i=L.span[0];i<=L.span[1];i++)for(let j=L.span[2];j<=L.span[3];j++)L.g.cells.delete(gKey(i,j));
  L.cl.lots=L.cl.lots.filter(q=>q!==L);C.area-=L.W*L.H;return false})}   // distanza fra i bordi di due strade sotto la quale si raccordano
// 7b) autostrade: da un bordo all'altro, passando per una o due città (si raccordano alle loro vie)
function ctHighways(C){const{R,rr,ri}=C,n=ri(C.D.autostrade[0],C.D.autostrade[1]);if(!n)return;
 const edge=e=>{for(let t=0;t<40;t++){const p=e==0?fromUV(30,rr(500,WH-500)):fromUV(rr(400,SEA-900),e==1?30:WH-30),c=ctCell(p[0],p[1]);if(C.m.WM[c]||C.cg.dl[c]<80)continue;return p}return null};
 const U=C.cls.filter(c=>c.urb&&c.lots.length>2).sort((a,b)=>b.lots.length-a.lots.length);
 for(let h=0;h<n;h++){const e1=ri(0,2),e2=(e1+ri(1,2))%3,A=edge(e1),B=edge(e2);if(!A||!B)continue;const vx=B[0]-A[0],vy=B[1]-A[1],L2=vx*vx+vy*vy,via=[];
  for(const cl of U){const t=clamp(((cl.x-A[0])*vx+(cl.y-A[1])*vy)/L2,.1,.9),d=Math.hypot(cl.x-A[0]-vx*t,cl.y-A[1]-vy*t);if(d<1800)via.push([t,cl])}
  via.sort((a,b)=>a[0]-b[0]);const W=rr(74,88),o={w:W,cls:'hw',ty:0,sw:0,main:1};let P=A;
  for(const[,cl]of via.slice(0,R()<.5?1:2)){const q=ctSnap(C,cl.x,cl.y,900);if(!q)continue;const tc=ctCell(q[0],q[1]);ctRoute(C,P,c=>c===tc,o,q[0],q[1],[q[0],q[1]]);P=[q[0],q[1]]}
  const tc=ctCell(B[0],B[1]);ctRoute(C,P,c=>c===tc,o,B[0],B[1],B.slice())}}
// 7c) accessi: ogni quartiere che non tocca nessuna via ne riceve una, dal lato che guarda la strada più vicina (o il centro del suo gruppo)
const ctRural=th=>'f f2 v q'.includes(th);
function ctHasRoad(C,L){for(let k=0;k<4;k++){const lu=k<2,sg=k%2?1:-1,nx=lu?L.c*sg:-L.s*sg,ny=lu?L.s*sg:L.c*sg,tx=-ny,ty=nx,hb=lu?L.W/2:L.H/2,sl=lu?L.H:L.W;
  for(const f of[-.35,0,.35]){const x=L.x+nx*(hb+20)+tx*sl*f,y=L.y+ny*(hb+20)+ty*sl*f;if(onRoad(x,y,6))return true}}return false}
function ctAccess(C){const{rr}=C,R=C.cg.road;
 const ord=C.lots.slice().sort((a,b)=>(a.cl.id-b.cl.id)||(a.id-b.id));
 for(const L of ord){if(ctHasRoad(C,L))continue;const rur=C.P?C.R()<C.P.sterrate:ctRural(L.th),w=rr(28,34),o={w:rur?rr(24,30):w,cls:rur?'dirt':'st',ty:rur?1:0,sw:0,cl:L.cl.id};
  const near=ctSnap(C,L.x,L.y,2500),tg=near?[near[0],near[1]]:[L.cl.x+1,L.cl.y+1];let best=null,bd=1e9;
  for(let k=0;k<4;k++){const lu=k<2,sg=k%2?1:-1,nx=lu?L.c*sg:-L.s*sg,ny=lu?L.s*sg:L.c*sg,hb=lu?L.W/2:L.H/2,sl=lu?L.H:L.W,tx=-ny,ty=nx;
   for(const f of C.P&&L.sh!='rett'?[0]:[0,-.3,.3])for(const e of[0,20,40,60]){const b=hb+o.w/2+8,x=L.x+nx*(b+e)+tx*sl*f,y=L.y+ny*(b+e)+ty*sl*f,c=ctCell(x,y);   // la cella del varco può cadere troppo vicino al lotto: si prova un po' più in là
    if(!ctPass(C,c,o.w)||wetCell(x,y))continue;const d=Math.hypot(tg[0]-x,tg[1]-y)+e*2;if(d<bd){bd=d;best=[x,y,nx,ny,L.x+nx*b+tx*sl*f,L.y+ny*b+ty*sl*f,e]}break}}
  if(!best)continue;L.door=[best[4],best[5]];const st=[best[0],best[1]],pre=best[6]?L.door:null;
  if(!C.m.roads.length){ctAddRoad(C,{pts:ctLine(L.door,[best[0]+best[2]*160,best[1]+best[3]*160],40),...o});continue}
  ctRoute(C,st,c=>R[c]===1,o,near?near[0]:null,near?near[1]:null,null,pre)}}
// 7d) collegamenti: le reti di strade separate si uniscono con l'albero più corto (più qualche anello fra reti vicine)
function ctComps(C){const RD=C.m.roads,n=RD.length,P=Array.from({length:n},(_,i)=>i),f=i=>{while(P[i]!==i){P[i]=P[P[i]];i=P[i]}return i};
 const touch=(a,b)=>{for(const[X,Y]of[[a,b],[b,a]])for(const e of[X.pts[0],X.pts[X.pts.length-1]])if(segNear(Y.pts,e[0],e[1])[0]<Y.w/2+X.w/2+16)return true;
  for(let i=0;i<a.pts.length-1;i++)for(let j=0;j<b.pts.length-1;j++)if(cCross(a.pts[i],a.pts[i+1],b.pts[j],b.pts[j+1]))return true;return false};
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=RD[i],b=RD[j];if(a.bb[0]>b.bb[2]||b.bb[0]>a.bb[2]||a.bb[1]>b.bb[3]||b.bb[1]>a.bb[3])continue;if(f(i)!==f(j)&&touch(a,b))P[f(i)]=f(j)}
 const M=new Map();for(let i=0;i<n;i++){const r=f(i);if(!M.has(r))M.set(r,[]);M.get(r).push(RD[i])}return[...M.values()]}
function ctConnect(C){const{R,rr}=C;
 for(let pass=0;pass<3;pass++){const comps=ctComps(C);if(comps.length<2)return;
  const pts=comps.map(cp=>{const o=[];for(const rd of cp)for(let i=0;i<rd.pts.length;i+=2)o.push(rd.pts[i]);o.push(cp[0].pts[cp[0].pts.length-1]);return o}),pairs=[];
  for(let a=0;a<comps.length;a++)for(let b=a+1;b<comps.length;b++){let bd=1e9,pa=null,pb=null;for(const p of pts[a])for(const q of pts[b]){const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<bd){bd=d;pa=p;pb=q}}pairs.push([Math.sqrt(bd),a,b,pa,pb])}
  pairs.sort((x,y)=>x[0]-y[0]);const U=comps.map((_,i)=>i),f=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i},kind=cp=>{let urb=0,rur=0;for(const rd of cp){const cl=C.cls[rd.cl];if(cl){if(cl.urb)urb=1;if(ctRural(cl.k))rur=1}}return{urb,rur}};
  for(const[d,a,b,pa,pb]of pairs){const join=f(a)!==f(b),loop=!join&&d<1500&&R()<C.D.anelli*.4;if(!join&&!loop)continue;
   const ka=kind(comps[a]),kb=kind(comps[b]),o=C.P?(R()<C.P.sterrate?{w:rr(26,32),cls:'dirt',ty:1,sw:0}:{w:rr(32,44),cls:'st',ty:0,sw:0}):ka.urb&&kb.urb?{w:rr(44,52),cls:'av',ty:0,sw:0}:ka.rur||kb.rur?{w:rr(24,30),cls:'dirt',ty:1,sw:0}:{w:rr(30,38),cls:'st',ty:0,sw:0};
   const goal=new Set();for(const rd of comps[b])for(const q of rd.pts)goal.add(ctCell(q[0],q[1]));
   let r=ctRoute(C,pa,c=>goal.has(c),o,pb[0],pb[1],null,null,goal);
   if(!r&&join)for(const[w2,rx]of CT_RISERVA){C.cg.rx=rx;r=ctRoute(C,pa,c=>goal.has(c),Object.assign({},o,{w:Math.min(o.w,w2),cls:o.cls=='av'?'st':o.cls}),pb[0],pb[1],null,null,goal);C.cg.rx=0;if(r)break}   // varco stretto: strada più stretta
   if(r){U[f(a)]=f(b)}}}}   // r vuoto: il percorso corre tutto su strade che ci sono già (le reti si toccano)

// ----- 8a) muri perimetrali (lotti murati): a pezzi poco dentro il bordo del lotto, con i varchi dove arrivano le strade -----
// contorno rientrato di d (lati spostati verso l'interno e incrociati: vale per poligoni convessi e a L, T, U)
function ctInset(P,d){const n=P.length,Ln=[];for(let i=0;i<n;i++){const A=P[i],B=P[(i+1)%n],l=Math.hypot(B[0]-A[0],B[1]-A[1])||1;let nx=-(B[1]-A[1])/l,ny=(B[0]-A[0])/l;const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
  if(!cPtIn(P,mx+nx*2,my+ny*2)){nx=-nx;ny=-ny}Ln.push([A[0]+nx*d,A[1]+ny*d,B[0]-A[0],B[1]-A[1]])}
 return Ln.map((a,i)=>{const b=Ln[(i+n-1)%n],den=a[2]*b[3]-a[3]*b[2];if(Math.abs(den)<1e-6)return[a[0],a[1]];const t=((b[0]-a[0])*b[3]-(b[1]-a[1])*b[2])/den;return[a[0]+a[2]*t,a[1]+a[3]*t]})}
function ctWallPiece(C,x,y,len,th,a){const g=bgeom('rect',len,th+4);return{t:'b',ty:'wall',shape:'rect',x,y,w:len,h:th+4,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp:520,m:520,pal:PAL_WALL}}
function ctWallOK(C,o){if(wetCell(o.x,o.y)&&inWater(o.x,o.y,o.h)||onRoad(o.x,o.y,o.h/2+2))return false;
 for(const b of qobs(o.x,o.y,o.r+60,[])){if(b.t!='b'||b.ty=='rock'||b.dead)continue;if(b.ty=='wall'){if(cGap(o,b)<-2)return false;continue}const g=cGap(o,b);if(g>CT_TOCCA&&g<CT_VICOLO_MURO)return false}return true}
function ctWalls(C){const{rr}=C;
 for(const L of C.lots){if(!L.walled)continue;const T=CT_TEMI[L.th],mil='cnya'.includes(L.th),th=mil?rr(18,24):rr(12,17),P=ctInset(L.wp,10),gates=[];
  if(L.door)gates.push(L.door);
  for(let i=0;i<L.wp.length;i++){const A=L.wp[i],B=L.wp[(i+1)%L.wp.length],l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<120)continue;let nx=-(B[1]-A[1])/l,ny=(B[0]-A[0])/l;const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
   if(cPtIn(L.wp,mx+nx*2,my+ny*2)){nx=-nx;ny=-ny}if(onRoad(mx+nx*24,my+ny*24,6))gates.push([mx,my])}
  for(const rd of C.m.roads)for(const e of[rd.pts[0],rd.pts[rd.pts.length-1]])if(!cPtIn(L.wp,e[0],e[1])&&cEdgeD(L.wp,e[0],e[1])<rd.w/2+30)gates.push(e);
  if(!gates.length){const A=L.wp[0],B=L.wp[1];gates.push([(A[0]+B[0])/2,(A[1]+B[1])/2])}L.gates=gates;
  for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<30)continue;const n=Math.max(1,Math.round(l/70)),a=Math.atan2(B[1]-A[1],B[0]-A[0]);
   for(let k=0;k<n;k++){const x=A[0]+(B[0]-A[0])*(k+.5)/n,y=A[1]+(B[1]-A[1])*(k+.5)/n;if(gates.some(g=>Math.hypot(g[0]-x,g[1]-y)<64))continue;const o=ctWallPiece(C,x,y,l/n+2,th,a);if(ctWallOK(C,o))ctAddObs(C,o)}}
  if(mil)for(const q of ctInset(L.wp,20)){const o=ctSpecialW(C,q[0],q[1],0,'stack',36,36,{v:0},L,T);if(!onRoad(o.x,o.y,o.r+2)&&!(wetCell(o.x,o.y)&&inWater(o.x,o.y,o.r))&&!qobs(o.x,o.y,o.r+40,[]).some(b=>b.t=='b'&&b.ty!='rock'&&b.ty!='wall'&&cGap(o,b)<CT_VICOLO))ctAddObs(C,o)}}}   // torrette agli spigoli

// ----- 8b) siti: ogni gruppo di quartieri diventa un sito di M.sites (città g con le sue zone ds; i speciali col loro codice) -----
function ctSites(C){const m=C.m;
 for(const cl of C.cls){if(!cl.lots.length)continue;let S;
  if(cl.urb){const Ls=cl.lots;let ax=0,ay=0,aw=0;for(const L of Ls){const w=L.W*L.H;ax+=L.x*w;ay+=L.y*w;aw+=w}const N0=Ls[0],nf=cl.piazza||(cl.far==2||C.res.some(r=>r.cl===cl))&&ctDS(ax/aw,ay/aw)<OBJ_MIN+80,x=nf?N0.x:ax/aw,y=nf?N0.y:ay/aw;   // un gruppo che deve stare lontano dalla partenza tiene il centro sul nucleo se il baricentro le si avvicina troppo
   let r=0;for(const L of Ls)r=Math.max(r,Math.hypot(L.x-x,L.y-y)+Math.hypot(L.W,L.H)/2);
   S={k:'g',x,y,r,a:N0.a,ds:Ls.map(L=>({x:L.x,y:L.y,rad:Math.hypot(L.W,L.H)/2,tone:L.pals,a:L.a,ch:CT_TEMI[L.th].ch})),ends:[],tone:N0.pals}}
  else{const L=cl.lots[0];S={k:cl.k,x:L.x,y:L.y,r:Math.hypot(L.W,L.H)/2+60,a:L.a,w:L.W,h:L.H,T:(u,v)=>ctToW(L,u,v),ends:(L.gates||[]).map(g=>g.slice()),tone:L.pals};if(L.piers)S.piers=L.piers}
  if(!S.ends.length){const q=ctSnap(C,S.x,S.y,S.r+600);if(q)S.ends.push([q[0],q[1]])}
  S.id=m.sites.length+1;m.sites.push(S);cl.site=S;
  if(!cl.urb){const L=cl.lots[0],T=CT_TEMI[cl.k];
   if(T&&T.comp){let bar=m.blds.find(o=>o.lot===L.id&&o.barC);if(!bar)bar=m.blds.filter(o=>o.lot===L.id&&o.w>=90&&o.h>=90).sort((a,b)=>b.w*b.h-a.w*a.h)[0];if(bar){S.bar=bar;m.comp.push(S)}}
   if(L.walled&&'cnyak'.includes(cl.k)){for(const q of ctInset(L.wp,64))m.tspots.push(q);for(const g of L.gates||[]){const dx=g[0]-L.x,dy=g[1]-L.y,d=Math.hypot(dx,dy)||1;m.tspots.push([g[0]-dx/d*90,g[1]-dy/d*90])}}}}
 // celle: proprietario (sito), tipo di zona, natura del terreno (cemento sotto i quartieri)
 for(const L of C.lots){const S=L.cl.site;if(!S)continue;const T=CT_TEMI[L.th],zt=ZTI[T.zt],bio=T.zt=='rural'?BIO.farm:L.th=='park'?BIO.plain:BIO.urban,[x0,y0,x1,y1]=L.bb;
  for(let j=Math.max(0,y0/TC|0);j<=Math.min(GH-1,y1/TC|0);j++)for(let i=Math.max(0,x0/TC|0);i<=Math.min(GW-1,x1/TC|0);i++){const c=j*GW+i;if(m.WM[c]||!cPtIn(L.bp,i*TC+20,j*TC+20))continue;m.own[c]=S.id;m.zt[c]=zt;if(!L.nudo)m.bio[c]=bio}}
 // radure delle missioni
 for(const cl of C.cls)if(cl.piazza&&cl.site){const L=cl.lots[0];m.keep.push({x:L.x,y:L.y,r:Math.min(L.W,L.H)/2-40,s:cl.site.id})}
 for(const r of C.res)m.keep.push({x:r.x,y:r.y,r:r.r,s:r.cl.site?r.cl.site.id:0});
 ctLinks(C)}
// collegamenti fra i siti lungo le strade (missioni convoglio e camion): grafo dei punti delle strade, albero più corto più i due siti più vicini di ognuno
function ctLinks(C){const m=C.m,S=m.sites;if(S.length<2)return;const X=[],Y=[],R=[],adj=[],grid=new Map(),gk=(x,y)=>Math.floor(x/60)*4096+Math.floor(y/60);
 const add=(x,y,r)=>{const i=X.length;X.push(x);Y.push(y);R.push(r);adj.push([]);const k=gk(x,y);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(i);return i},link=(a,b)=>{const d=Math.hypot(X[a]-X[b],Y[a]-Y[b]);adj[a].push(b,d);adj[b].push(a,d)};
 const ends=[];m.roads.forEach((rd,ri)=>{let p=-1;for(let k=0;k<rd.pts.length-1;k++){const P=ctLine(rd.pts[k],rd.pts[k+1],40);for(let t=k?1:0;t<P.length;t++){const i=add(P[t][0],P[t][1],ri);if(p>=0)link(p,i);p=i}}ends.push([p,ri])});
 const near=(x,y,r,f)=>{let b=-1,bd=r;for(let gx=Math.floor((x-r)/60);gx<=Math.floor((x+r)/60);gx++)for(let gy=Math.floor((y-r)/60);gy<=Math.floor((y+r)/60);gy++){const a=grid.get(gx*4096+gy);if(a)for(const i of a){if(!f(i))continue;const d=Math.hypot(X[i]-x,Y[i]-y);if(d<bd){bd=d;b=i}}}return b};
 for(let i=0;i<X.length;i++){const j=near(X[i],Y[i],32,q=>R[q]!==R[i]);if(j>=0)link(i,j)}
 m.roads.forEach((rd,ri)=>{for(const e of[rd.pts[0],rd.pts[rd.pts.length-1]]){const i=near(e[0],e[1],2,q=>R[q]===ri),j=near(e[0],e[1],100,q=>R[q]!==ri&&Math.hypot(X[q]-e[0],Y[q]-e[1])<m.roads[R[q]].w/2+rd.w/2+22);if(i>=0&&j>=0)link(i,j)}});   // capi di strada che arrivano su un'altra
 const ent=S.map(s=>{const e=s.ends&&s.ends[0]||[s.x,s.y];let i=near(e[0],e[1],300,()=>true);if(i<0)i=near(s.x,s.y,s.r+500,()=>true);return i});
 const dij=src=>{const D=new Float64Array(X.length).fill(1e18),P=new Int32Array(X.length).fill(-1),H=[[0,src]];D[src]=0;
  while(H.length){let bi=0;if(H.length>64){H.sort((a,b)=>b[0]-a[0]);bi=H.length-1}else for(let k=1;k<H.length;k++)if(H[k][0]<H[bi][0])bi=k;const[d,c]=H[bi];H.splice(bi,1);if(d>D[c])continue;
   const A=adj[c];for(let k=0;k<A.length;k+=2){const n=A[k],nd=d+A[k+1];if(nd<D[n]){D[n]=nd;P[n]=c;H.push([nd,n])}}}return{D,P}};
 const res=S.map((s,i)=>ent[i]>=0?dij(ent[i]):null),E=new Set(),key=(a,b)=>a<b?a+','+b:b+','+a;
 const ok=S.map((_,i)=>res[i]),inT=[0];const T=new Set([0]);
 while(true){let bi=-1,bj=-1,bd=1e18;for(const i of inT){if(!ok[i])continue;for(let j=0;j<S.length;j++){if(T.has(j)||ent[j]<0)continue;const d=res[i].D[ent[j]];if(d<bd){bd=d;bi=i;bj=j}}}if(bj<0||bd>=1e17)break;E.add(key(bi,bj));T.add(bj);inT.push(bj)}
 S.forEach((s,i)=>{if(!ok[i])return;const o=S.map((_,j)=>[res[i].D[ent[j]],j]).filter(q=>q[1]!==i&&q[0]<1e17).sort((a,b)=>a[0]-b[0]).slice(0,2);for(const q of o)E.add(key(i,q[1]))});
 S.forEach((s,i)=>{if(!ok[i]||s.k!='g')return;S.forEach((t,j)=>{if(j>i&&t.k=='g'&&ent[j]>=0&&res[i].D[ent[j]]<1e17)E.add(key(i,j))})});   // ogni coppia di città ha il suo collegamento
 for(const e of E){const[a,b]=e.split(',').map(Number),r=res[a];if(!r)continue;const pts=[];for(let c=ent[b];c>=0;c=r.P[c]){const q=[X[c],Y[c]],l=pts[pts.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>=20)pts.push(q)}
  if(pts.length>1){pts.reverse();m.links.push({lk:[S[a],S[b]],pts,w:40})}}}

// ----- 8c) extra: case sulle isole, navi e piattaforme al largo, alberi lungo le strade -----
function ctExtras(C){const{R,rr,ri,pick}=C,m=C.m,A=SIDE*Math.PI/2;
 if(!C.P){   // isole, mare e costa: solo nella Città
 for(const s of m.isles){if(s.R<110||R()>=CT_ISOLE)continue;const w=rr(100,Math.min(150,s.R*.95)),h=rr(90,Math.min(140,s.R*.9)),sh=pick(['rett','L','combo','cx','ottagono']),a=R()*TAU,D=ctPieces(sh,w,h,C);
  const o=ctHouse(C,{pals:ctPals(C,CT_TEMI.v)},CT_TEMI.v,s.x,s.y,a,D,sh,w,h);o.is=1;o.fz=4;o.tw=0;if(ctFoot(o,14).every(p=>isleM(p[0],p[1])>=6)&&!qobs(o.x,o.y,o.r+30,[]).some(b=>b.t=='b'&&b.ty!='rock'&&cGap(o,b)<CT_VICOLO)){ctAddObs(C,o);m.blds.push(o)}}
 const sea=(L,B)=>{for(let t=0;t<60;t++){const v=rr(300,WH-300),u0=coastV(v)+L/2+40,u1=WW-L/2-40;if(u0>u1)continue;const p=fromUV(rr(u0,Math.min(u1,u0+600)),v);return p}return null};
 const put=(s,w,h,a,ex,gap)=>{for(let t=0;t<80;t++){const p=sea(Math.max(w,h),Math.min(w,h));if(!p)continue;const o=ctSpecialW(C,p[0],p[1],a(),s,w,h,ex,null,null);
   if(ctFoot(o,24).every(q=>inWater(q[0],q[1],0)&&seaU(q[0],q[1])>coastV(seaV(q[0],q[1])))&&!qobs(o.x,o.y,o.r+gap,[]).some(b=>b.t=='b'&&b.ty!='rock'&&cGap(o,b)<gap)){ctAddObs(C,o);return o}}return null};
 if(R()<CT_PORTAEREI)put('carrier',rr(520,600),rr(140,165),()=>A-Math.PI/2+rr(-.6,.6),{v:ri(0,2)},60);   // la portaerei (se c'è) si piazza prima delle navi: con tante navi non troverebbe più posto
 for(let i=0,n=ri(C.D.navi[0],C.D.navi[1]);i<n;i++){const sb=R()<SHIP_SUB;put('ship',sb?rr(230,310):rr(280,400),sb?rr(30,37):rr(66,92),()=>A+rr(-.35,.35),{v:sb?3:ri(0,2)},90)}   // sb: sottomarino emerso
 for(let i=0,n=ri(CT_PIATTAFORME[0],CT_PIATTAFORME[1]);i<n;i++){const s2=rr(95,125);put('plat',s2,s2*rr(.8,1),()=>A,{},80)}
 ctIsole(C);ctCosta(C)}
 if(C.noTree||C.P&&!C.P.viali)return;
 // alberi lungo le strade: piccoli sui marciapiedi delle vie di città, normali ai lati delle altre (uno ogni tre posti)
 for(const rd of m.roads){if(rd.ty==1||rd.w<26)continue;const P=rd.pts;
  for(let i=1;i<P.length-1;i++){if(R()>=CT_ALBERI_VIALI)continue;const a=Math.atan2(P[i+1][1]-P[i-1][1],P[i+1][0]-P[i-1][0])+Math.PI/2,sd=R()<.5?1:-1,r=ctTreeR(C),o=rd.w/2+(rd.sw?CT_MARCIAPIEDE/2:0)+r*.6+4,x=P[i][0]+Math.cos(a)*o*sd,y=P[i][1]+Math.sin(a)*o*sd;
   if(!rd.sw&&(onRoad(x,y,r)||C.lots.some(L=>cNear(L.bp,x,y,r))))continue;if(rd.sw){let bad=false;for(const rr2 of m.roads)if(rr2!==rd&&segNear(rr2.pts,x,y)[0]<rr2.w/2+(rr2.sw?16:8)+r){bad=true;break}if(bad)continue}
   ctTree(C,x,y,r,null)}}}

// ----- 8d) la natura sotto i quartieri, le strade e le radure delle missioni se ne va (gli alberi messi dagli schemi e dai viali restano) -----
// catene montuose: nelle zone naturali ampie, da 3 a 7 grosse rocce sovrapposte lungo una linea un po' curva
// lontano da lotti, strade, acqua, partenza, siti e radure delle missioni · rocce indistruttibili (come quelle della natura): si aggirano
const CT_MONTI={Metropoli:[0,1],Urbana:[0,2],Media:[1,3],Rurale:[2,4],Selvaggia:[3,5]},CT_MONTI_N=[3,7],CT_MONTI_SZ=[110,190],CT_MONTI_DIST=260;   // catene per densità · rocce per catena · raggio di una roccia · distanza minima da lotti e strade
function ctMonti(C){const{R,rr,ri}=C,m=C.m,K0=C.K0,N=C.P?C.P.monti[C.DI]:CT_MONTI[C.D.n]||[1,2],want=ri(N[0],N[1]);
 const okAt=(x,y,r)=>{if(x<r+150||y<r+150||x>WW-r-150||y>WH-r-150||wetCell(x,y)||inWater(x,y,r+40))return false;
  const b=K0.bioAt(x,y);if(b==BIO.urban||b==BIO.sand||b==BIO.farm)return false;
  if(ctDS(x,y)<r+900||onRoad(x,y,r+CT_MONTI_DIST*.6))return false;
  for(const L of C.lots)if(x>L.bb[0]-r-CT_MONTI_DIST&&x<L.bb[2]+r+CT_MONTI_DIST&&y>L.bb[1]-r-CT_MONTI_DIST&&y<L.bb[3]+r+CT_MONTI_DIST&&cNear(L.bp,x,y,r+CT_MONTI_DIST))return false;
  for(const k of m.keep)if(Math.hypot(x-k.x,y-k.y)<k.r+r+200)return false;
  for(const q of C.res)if(Math.hypot(x-q.x,y-q.y)<(q.rl||q.r||0)+r+200)return false;
  for(const S of m.sites)if(Math.hypot(x-S.x,y-S.y)<S.r+r+120)return false;
  return !qobs(x,y,r+40,[]).some(o=>!o.dead&&o.t=='b'&&o.ty!='rock')};
 const rock=(x,y,sz)=>{const n=ri(6,9),sx=rr(.8,1.25),sy=rr(.8,1.25),pts=[],a0=R()*TAU;
  for(let i=0;i<n;i++){const a=a0+(i+rr(-.3,.3))/n*TAU,d=sz*rr(.6,1);pts.push([Math.cos(a)*d*sx,Math.sin(a)*d*sy])}
  const g=rockGeom(pts),o={t:'b',ty:'rock',shape:'rock',x,y,w:sz*2,h:sz*2,a:0,c:1,s:0,r:g.r,pr:g.pr,an:g.an,hp:1,m:1,ind:1,pal:0,mt:1};
  for(const b of qobs(x,y,o.r+30,[]))if(b.t=='t'&&Math.hypot(b.x-x,b.y-y)<o.r+b.r||b.ty=='rock'&&!b.mt&&Math.hypot(b.x-x,b.y-y)<o.r*.85)b.dead=1;   // alberi e sassi sotto la montagna
  const tone=ri(80,135),v=g.pr[0].vs;o.fc=v.map((_,i)=>{const k=tone+((i*37+ri(0,4))%5-2)*9+ri(-6,6);return`rgb(${k},${k+ri(-2,3)},${k+ri(-4,2)})`});o.tone=tone;if(C.P)ctRocciaTinta(C,o);
  ctAddObs(C,o)};
 for(let c=0,t=0;c<want&&t<400;t++){const x=rr(300,WW-300),y=rr(300,WH-300),n=ri(CT_MONTI_N[0],CT_MONTI_N[1]);let a=R()*TAU;const bend=rr(-.35,.35);
  const P=[];let px=x,py=y,ok=true;
  for(let i=0;i<n;i++){const sz=rr(CT_MONTI_SZ[0],CT_MONTI_SZ[1])*(i==0||i==n-1?.75:1);   // le cime ai capi più basse
   if(!okAt(px,py,sz)){ok=false;break}P.push([px,py,sz]);const st=sz*rr(.9,1.25);a+=bend+rr(-.15,.15);px+=Math.cos(a)*st;py+=Math.sin(a)*st}
  if(!ok)continue;for(const p of P)rock(p[0],p[1],p[2]);c++}}
function ctClear(C){const m=C.m;
 for(const L of C.lots){const R0=Math.hypot(L.W,L.H)/2+30;for(const o of qobs(L.x,L.y,R0+60,[])){if(o.lt||(o.t!='t'&&o.ty!='rock'))continue;if(cNear(L.bp,o.x,o.y,o.r*.6))o.dead=1}}
 for(const rd of m.roads){const e=rd.w/2+(rd.sw?15:8);for(let k=0;k<rd.pts.length;k++){const q=rd.pts[k];for(const o of qobs(q[0],q[1],e+60,[])){if(o.lt||(o.t!='t'&&o.ty!='rock'))continue;if(segNear(rd.pts,o.x,o.y)[0]<e+o.r*.7)o.dead=1}}}
 for(const k of m.keep)for(const o of qobs(k.x,k.y,k.r+60,[]))if((o.t=='t'||o.ty=='rock')&&Math.hypot(o.x-k.x,o.y-k.y)<k.r+o.r)o.dead=1;
 for(const o of m.obs)if(o.t=='b'&&o.ty!='rock'&&!o.dead)for(const t of qobs(o.x,o.y,o.r+40,[]))if(!t.lt&&(t.t=='t'||t.ty=='rock')&&!t.dead){const l=toLocal(o,t.x,t.y);if(bsd(o,l[0],l[1])<t.r*.8)t.dead=1}}

// castello: dopo tutto il resto (edifici, strade, pulizie) si rabbocca sempre il parco di alberi e se ne mette qualcuno sul piazzale
function ctCastTrees(C,f){const m=C.m,{rr,ri}=C,cs=Math.cos(f.a||0),sn=Math.sin(f.a||0),T=(u,v)=>[f.x+u*cs-v*sn,f.y+u*sn+v*cs],pk=f.pk,PZ=f.pz||[],po=f.po||[];
 if(!pk)return;
 const inPZ=(u,v,r)=>PZ.some(q=>u+r>q[0]&&u-r<q[2]&&v+r>q[1]&&v-r<q[3]),lm=f.lv?18:8;   // con il dislivello: alberi più lontani dal muro di contenimento
 const inPark=(u,v,r)=>u-r>pk[0]+8&&u+r<pk[2]-8&&v-r>pk[1]+8&&v+r<pk[3]-8&&!inPZ(u,v,r+lm)&&po.every(p=>Math.hypot(u-p[0],v-p[1])>p[2]*1.3+r+6);
 const keepOK=(x,y,r)=>(m.keep||[]).every(k=>Math.hypot(k.x-x,k.y-y)>k.r+r);
 const put=(u,v,r)=>{const[x,y]=T(u,v);if(!keepOK(x,y,r))return false;const n0=m.obs.length;if(!ctTree(C,x,y,r,null))return false;const o=m.obs[m.obs.length-1];if(m.obs.length>n0&&o.t=='t'){o.lt=1;o.kd=TK.broad}return true};
 // 1) parco: si contano gli alberi vivi e si aggiunge fino al numero voluto
 let have=0;for(const o of qobs(f.x,f.y,Math.hypot(f.wa,f.wb)+20,[])){if(o.dead||o.t!='t')continue;const dx=o.x-f.x,dy=o.y-f.y,u=dx*cs+dy*sn,v=-dx*sn+dy*cs;if(inPark(u,v,0))have++}
 const want=clamp(Math.round((pk[2]-pk[0])*(pk[3]-pk[1])/6500),14,34);
 for(let k=0;k<400&&have<want;k++){const r=rr(14,20),u=rr(pk[0],pk[2]),v=rr(pk[1],pk[3]);if(inPark(u,v,r)&&put(u,v,r))have++}
 // 2) piazzale: qualche albero in aiuola, lontano dal passaggio portone → mastio, dalle decorazioni e dai mezzi
 const D=[[1,0],[-1,0],[0,1],[0,-1]][f.gs|0],lat=(u,v)=>D[0]?v:u,
  pts=[].concat((f.dc||[]).map(p=>[p[0],p[1],18]),f.fo?[[f.fo[0],f.fo[1],32]]:[],(f.st||[]).map(p=>[p[0],p[1],12]),(f.pg||[]).map(p=>[p[0],p[1],Math.hypot(p[2],p[3])/2+6]));
 const fl=m.flat.filter(q=>(q.k=='car'||q.k=='veh'||q.k=='pad')&&Math.hypot(q.x-f.x,q.y-f.y)<f.r);
 for(let n=ri(3,6),k=0,c=0;k<250&&c<n;k++){if(!PZ.length)break;const q=PZ[ri(0,PZ.length-1)],r=rr(11,15);if(q[2]-q[0]<2*r+24||q[3]-q[1]<2*r+24)continue;
  const u=rr(q[0]+r+12,q[2]-r-12),v=rr(q[1]+r+12,q[3]-r-12);
  if(Math.abs(lat(u,v))<(f.gw||58)/2+r+24||Math.abs(u)>f.wa-r-14||Math.abs(v)>f.wb-r-14)continue;
  if(pts.some(p=>Math.hypot(u-p[0],v-p[1])<p[2]+r+6))continue;
  const[x,y]=T(u,v);if(fl.some(q=>Math.hypot(q.x-x,q.y-y)<(q.r||16)+r+6))continue;
  if(put(u,v,r)){pts.push([u,v,r]);c++}}}
// ----- 10) rifiniture: rampe dove una strada cambia quota, cascate, indici, punti del deathmatch, partenza ed estrazione, navigazione -----
function ctFinish(C){const m=C.m,{rr}=C;
 for(const f of m.flat)if(f.k=='castle'){const ea=f.A+f.mw/2+6,eb=f.B+f.mw/2+6,cs=Math.cos(f.a||0),sn=Math.sin(f.a||0);   // castello: niente alberi, sassi o muri estranei sopra fossato e mura (viali, natura, recinzioni)
  for(const o of qobs(f.x,f.y,Math.hypot(ea,eb)+40,[])){if(o.dead||!(o.t=='t'||o.ty=='rock'||o.ty=='wall'&&o.pal!==PAL_CWALL))continue;const dx=o.x-f.x,dy=o.y-f.y,u=dx*cs+dy*sn,v=-dx*sn+dy*cs;if(Math.abs(u)<ea+o.r*.3&&Math.abs(v)<eb+o.r*.3&&(!o.lt||o.ty=='wall'||Math.abs(u)>f.wa||Math.abs(v)>f.wb))o.dead=1}}   // dentro le mura restano solo alberi e sassi del parco
 for(const k of m.keep)for(const o of qobs(k.x,k.y,k.r+60,[]))if((o.t=='t'||o.ty=='rock')&&Math.hypot(o.x-k.x,o.y-k.y)<k.r+o.r)o.dead=1;   // radure delle missioni libere anche dalla natura aggiunta dopo (natGen)
 for(const f of m.flat)if(f.k=='castle')ctCastTrees(C,f);   // castello: alberi nel parco e sul piazzale, sempre (dopo tutto il resto)
 for(const o of m.obs)if(!o.dead&&(o.ty=='crane'||o.shape=='crane')&&onRoad(o.x,o.y,Math.min(o.w,o.h)/2))o.dead=1;   // gru finite su una strada
 for(const o of m.obs)if(!o.dead&&o.t=='t'&&onRoad(o.x,o.y,0))o.dead=1;   // niente alberi in mezzo alla carreggiata (sui marciapiedi sì)
 for(const rd of m.roads){if(rd.pts.length<3)continue;let pl=levelAt(rd.pts[0][0],rd.pts[0][1]);
  for(let i=1;i<rd.pts.length;i++){const q=rd.pts[i],l=levelAt(q[0],q[1]);if(l===pl)continue;const p0=rd.pts[i-1],a=Math.atan2(q[1]-p0[1],q[0]-p0[0]),up=l>pl;
   if(!m.ramps.some(r=>Math.hypot(r.x-q[0],r.y-q[1])<160))m.ramps.push({x:(q[0]+p0[0])/2,y:(q[1]+p0[1])/2,a:up?a:a+Math.PI,w:rd.w,d:Math.abs(l-pl)});pl=l}}
 for(const rv of m.rivers){let pl=levelAt(rv.pts[0][0],rv.pts[0][1]);
  for(let i=1;i<rv.pts.length;i++){const q=rv.pts[i],l=levelAt(q[0],q[1]);if(l===pl)continue;const p0=rv.pts[i-1],x=(q[0]+p0[0])/2,y=(q[1]+p0[1])/2,dn=l<pl,a=Math.atan2(q[1]-p0[1],q[0]-p0[0])+(dn?0:Math.PI),fw=(rv.wp[i]+rv.wp[i-1])/2;
   if(!m.falls.some(f=>Math.hypot(f.x-x,f.y-y)<fw*.8+20))m.falls.push({x,y,a,w:fw,d:Math.abs(pl-l)});pl=l}}
 m.obs=m.obs.filter(o=>!o.dead);m.obs=m.obs.filter(o=>o.ty=='wall').concat(m.obs.filter(o=>o.ty!='wall'));   // muri per primi: si disegnano sotto gli edifici
 for(const o of m.obs){delete o._d;delete o._cp;delete o.lot;delete o.barC}for(const f of m.flat)delete f._lot;m.blds=m.blds.filter(o=>!o.dead);
 m.obs.forEach((o,i)=>{o.id=i;if(o.m==null)o.m=o.hp});gClear();m.obs.forEach(gAdd);
 for(let t=0;t<4000&&m.dm.length<24;t++){const p=fromUV(rr(300,SEA-300),rr(300,WH-300));if(clearAt(p[0],p[1],34)&&!inWater(p[0],p[1],60)&&m.dm.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>(t<2500?600:300)))m.dm.push(p)}
 for(const P of[START,EXT]){const q=freeNear(P[0],P[1],40);P[0]=q[0];P[1]=q[1]}
 if(!m.dm.length)m.dm.push(START.slice());
 for(const rd of m.roads)rd.path=null;
 for(const f of m.flat)if(f.k=='pit'&&f.r)m.slow.push({x:f.x,y:f.y,r:f.r,b:{x:f.x,y:f.y,r:f.r,a:Array(36).fill(f.r*CT_MINIERA_R)},f:WATER_SLOW,k:2});   // terreno della miniera (cava): rallenta come l'acqua, sbuffi di fango
 navBuild()}
const CT_MINIERA_R=.95;   // raggio della zona lenta rispetto al raggio della buca disegnata

/* AIRGRUNT — PIANETI del nuovo generatore (AGcity.js): Luna, Marte, Tritone, Fondale marino, Stazione orbitale.
   Il motore è lo stesso della Città (genCity): qui ci sono solo le cose proprie di ogni pianeta. Colori di base, natura e paesaggio vengono da GTH (AGgenCat.js).
     PARTE 1  FORME E LOTTI   edifici e impronte in più (capsula · forte a stella, stella a bracci, macchia organica, fagiolo)
     PARTE 2  SCHEMI          quartieri esclusivi di ogni pianeta, stesso kit degli schemi della Città (vedi PARTE 4 di AGcity.js)
     PARTE 3  PIANETI         CT_PIANETI: una voce per pianeta, solo valori (densità, quartieri, paesaggio)
     PARTE 4  ATTREZZI        crescita dei gruppi, oggetti, segni nel paesaggio (li chiama AGcity.js)
     PARTE 5  DISEGNI         XA_PIANETI: oggetti e edifici dei pianeti (immagini pronte in cache: xSprite in AGmapX.js)
   Per un quartiere nuovo: uno schema nella PARTE 2 e il suo nome nei pesi di un tema nella PARTE 3.
   Attrezzi in più del kit degli schemi: K.prop(nome,u,v,w,h,a,o) oggetto della PARTE 5 · K.plat(forma) ponte della stazione orbitale · K.ex(tipo,u,v,o) segno nel
   paesaggio: crat cratere {r}, reef barriera corallina {r}, gey geyser, scafo nave in costruzione {L,W}. o.vuoto:1 = oggetto che sta nel vuoto, fuori dal ponte.
   Campi degli schemi: libero 1 = va bene anche se rado o incompleto · nudo 1 = senza piazzale, i moduli stanno sul terreno. Tutto nasce dal seed, niente rete. */

// ====================================================================================================
// PARTE 1 — FORME E LOTTI (al:1 = forma usata solo dai temi che la nominano: la Città non cambia)
// ====================================================================================================
CT_FORME.capsula={fam:'L',asp:[1.25,6],al:1,mk:(w,h)=>{const b=Math.min(w,h)/2,l=Math.max(w,h)/2-b;return w>=h?[['r',0,0,l,b],['c',-l,0,b],['c',l,0,b]]:[['r',0,0,b,l],['c',0,-l,b],['c',0,l,b]]}};
// contorno da una funzione raggio(angolo), contenuto nella cella W×H e centrato
const alPol=(W,H,n,f)=>{const P=Array.from({length:n},(_,i)=>{const t=i/n*TAU,r=f(t,i);return[Math.cos(t)*r,Math.sin(t)*r]}),b=cBB(P),kx=W/(b[2]-b[0]),ky=H/(b[3]-b[1]),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;return P.map(p=>[(p[0]-cx)*kx,(p[1]-cy)*ky])};
Object.assign(CT_LOTTI,{
 bastione:{min:360,asp:[1,1.35],mk:(W,H,c)=>{const n=c.ri(4,6);return{out:alPol(W,H,n*4,(t,i)=>[1,.86,.74,.86][i%4]),parts:[],punte:n}}},                     // forte a stella: un bastione per punta
 macchia: {min:240,asp:[1,1.7],mk:(W,H,c)=>{const a=c.R()*TAU,b=c.R()*TAU,k=c.rr(.06,.12),q=c.rr(.05,.1);return{out:alPol(W,H,36,t=>1+Math.sin(2*t+a)*k+Math.sin(3*t+b)*q),parts:[]}}},   // macchia organica
 fagiolo: {min:260,asp:[1.2,2.2],mk:(W,H,c)=>{const s=c.R()<.5?1:-1;return{out:alPol(W,H,36,t=>1-.3*Math.exp(-Math.pow(ad(t,s*Math.PI/2)/.55,2))),parts:[]}}}});

// ====================================================================================================
// PARTE 2 — SCHEMI
// ====================================================================================================
const alCup=(K,u,v,r,g,o)=>K.b(u,v,2*r,2*r,0,'cerchio',Object.assign({g:g||undefined},o||{}));   // cupola di raggio r
// corridoio fra due moduli tondi (raggi ra, rb): tubo pressurizzato, o un altro oggetto lungo (nastro)
const alTub=(K,a,b,ra,rb,t,g,s)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,s0=ra-5,s1=L-rb+5;if(s1-s0<8)return;const m=(s0+s1)/2/L;K.prop(s||'tubo',a[0]+dx*m,a[1]+dy*m,s1-s0,t,Math.atan2(dy,dx),{g})};
const alGiro=(n,ph,f)=>{for(let i=0;i<n;i++){const t=ph+i*TAU/n;f(t,i,Math.cos(t),Math.sin(t))}};
const alArchi=(K,r0,r1,n,ph,ga)=>{const g=(ga||K.AL+6)/r0,sp=(TAU-g*n)/n;for(let i=0;i<n;i++){const t=ph+i*(sp+g);K.arc(0,0,r0,r1,t,t+sp)}};
const alVen=(K,r0,r1,t0,t1,o)=>{if(K._vs==null)K._vs=K.rect||K.inQ(K.w*.34,K.h/2-14)&&K.inQ(-K.w*.34,K.h/2-14)?1:-1;K._vs>0?K.arc(0,K.h/2,r0,r1,t0,t1,o):K.arc(0,-K.h/2,r0,r1,-t1,-t0,o)};   // arco di ventaglio: il centro sta sul lato dritto del lotto (semicerchi anche capovolti)
const AL_T='tondo cerchio ottagono esagono rett smussato bastione macchia';
Object.assign(CT_SCHEMI,{
 // ----- comuni: avamposto (anche riserva di tutti i pianeti) e campo di pannelli -----
 avamposto:  {sh:'*',min:[70,60],libero:1,f:K=>{const{AL,c}=K,q=K.rect?1:.74,w=K.w*q,h=K.h*q,r=clamp(Math.min(h*.36,w*.2),27,62),u0=-w/2+r+4;alCup(K,u0,0,r,1);
   const L=Math.min(w-2*r-34,190);if(L>=76){const u1=u0+r+26+L/2;K.b(u1,0,L,clamp(h*.4,54,60),0,'capsula',{g:1});alTub(K,[u0,0],[u1,0],r,L/2-4,22,1);
    const v=30+AL+24;if(v+26<h/2&&L>110)for(const s of[-1,1])if(c.R()<.75)K.sp(u1+c.rr(.1,.3)*L,s*(v+2),46,46,0,c.pick(['tank','radar','tank']),{v:1})}}},
 campoSole:  {sh:'*',min:[200,160],libero:1,nudo:1,f:K=>{const{w,h,c}=K,X=K.fit(w,c.rr(170,220),26),Y=K.fit(h,c.rr(100,130),30),k=c.ri(0,X.n*Y.n-1);let i=0;
   for(let a=0;a<X.n;a++)for(let b=0;b<Y.n;b++,i++){const u=X.at(a),v=Y.at(b);if(!K.rect&&!K.inQ(u,v,Math.min(X.b,Y.b)*.45))continue;if(i==k||X.n*Y.n<2){K.b(u,v,Math.min(X.b,110),Math.min(Y.b,72),0,'capsula');continue}K.flat({k:'xsol',x:u,y:v,w:X.b,h:Y.b,a:0})}}},

 // ===== LUNA: basi isolate di cupole e tubi, quartieri dentro i crateri =====
 lunaMadre:  {sh:AL_T,min:[360,360],libero:1,nudo:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h)/2,r0=clamp(R*c.rr(.25,.31),56,120),n=R>260?c.ri(5,7):c.ri(4,5),d=R*.74,ph=c.R()*TAU;alCup(K,0,0,r0,1,{big:1});   // cupola madre e satelliti in raggiera
   alGiro(n,ph,(t,i,x,y)=>{const r=clamp(R*c.rr(.12,.17),27,62);alCup(K,x*d,y*d,r,1);alTub(K,[0,0],[x*d,y*d],r0,r,28,1)});
   alGiro(n,ph+Math.PI/n,(t,i,x,y)=>{const q=R*.7,s=Math.min(58,TAU*q/n-2*R*.17-2*K.AL);if(s<34)return;const k=c.ri(0,3);if(k==0)K.flat({k:'pad',x:x*q,y:y*q,r:Math.min(46,s)});else K.sp(x*q,y*q,s,s,t,k==1?'radar':'tank',{v:1})})}},
 lunaCratere:{sh:'tondo cerchio',min:[640,640],libero:1,nudo:1,f:K=>{const{w,h,AL,c}=K,R=Math.min(w,h)/2,n=c.ri(4,6),ph=c.R()*TAU;K.ex('crat',0,0,{r:R+K.mo+18});K.ex('crat',0,0,{r:R*.46});   // città nel cratere: terrazze ad arco lungo il bordo, cupole al centro
   alArchi(K,R-62,R-2,n,ph,78);if(R>400)alArchi(K,R-62-AL-64,R-62-AL-8,n,ph,78);
   const r0=R*.15;alCup(K,0,0,r0,1,{big:1});alGiro(3,ph,(t,i,x,y)=>{const d=R*.36,r=clamp(R*.085,27,46);alCup(K,x*d,y*d,r,1);alTub(K,[0,0],[x*d,y*d],r0,r,24,1)});
   alGiro(n,ph-.06,(t,i,x,y)=>K.flat({k:'pad',x:x*R*.6,y:y*R*.6,r:34}))}},
 lunaGrappolo:{sh:'*',min:[220,200],libero:1,nudo:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h)/2,n=c.ri(3,4),ph=c.R()*TAU,A=[],kx=Math.min(1.35,w/h);   // grappolo di cupole diverse unite a triangolo
   alGiro(n,ph,(t,i,x,y)=>{const r=clamp(R*(i?c.rr(.2,.3):.36),27,95);A.push([x*(R-r-2)*kx,y*(R-r-2),r])});A.forEach(q=>alCup(K,q[0],q[1],q[2],1));for(let i=1;i<n;i++)alTub(K,A[i-1],A[i],A[i-1][2],A[i][2],24,1);if(c.R()<.6)K.sp(0,0,40,40,0,'radar',{})}},
 lunaCatena: {sh:'*',min:[320,150],libero:1,nudo:1,f:K=>{const{w,h,c}=K,n=clamp(Math.round(w/135),3,8),am=Math.max(0,h/2-72),ph=c.R()*TAU;let p=null;   // catena di cupole a serpentina con capsule appese
   for(let i=0;i<n;i++){const r=i%2?c.rr(28,36):c.rr(40,58),u=-w/2+60+i*(w-120)/(n-1),v=Math.sin(ph+i*1.35)*am;alCup(K,u,v,r,1);if(p)alTub(K,p,[u,v],p[2],r,24,1);p=[u,v,r];
    const s=v>0?-1:1,L=Math.min(120,Math.abs(s*h/2-v)-r-18);if(i%2==0&&L>=70){K.b(u,v+s*(r+12+L/2),56,L,0,'capsula',{g:1});alTub(K,[u,v],[u,v+s*(r+16)],r,0,22,1)}}}},
 lunaTunnel: {sh:'rett smussato',min:[300,200],libero:1,nudo:1,f:K=>{const{w,h,c}=K,X=K.fit(w-20,c.rr(58,70),34),l=h/2-26;K.prop('tubo',0,0,w-10,28,0,{g:1});   // moduli interrati a pettine lungo un corridoio
   for(let i=0;i<X.n;i++)for(const s of[-1,1]){const L=l*c.rr(.7,1);if(L>=72&&c.R()<.9)K.b(X.at(i),s*(12+L/2),Math.min(X.b,72),L,0,'capsula',{g:1})}}},
 lunaParabola:{sh:AL_T,min:[320,320],libero:1,nudo:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h)/2,r=R*.5,ph=c.R()*TAU;K.ex('crat',0,0,{r:R*.66});K.prop('parabola',0,0,2*r,2*r,c.R()*TAU,{must:1});   // radiotelescopio gigante posato in un cratere
   alGiro(3,ph,(t,i,x,y)=>K.sp(x*R*.8,y*R*.8,34,34,t,'stack',{v:0}));alGiro(3,ph+Math.PI/3,(t,i,x,y)=>{const q=clamp(R*.15,28,52);alCup(K,x*(R-q),y*(R-q),q)})}},
 lunaPorto:  {sh:AL_T,min:[380,340],libero:1,nudo:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h)/2,ph=c.R()*TAU,rp=R*.3,d=R-rp;alCup(K,0,0,clamp(R*.17,30,62),0,{big:1});   // astroporto: tre piazzole con navette attorno alla torre
   alGiro(3,ph,(t,i,x,y)=>{K.flat({k:'launchpad',x:x*d,y:y*d,r:rp,a:t});if(i<2||c.R()<.4){const L=rp*1.25;K.prop('shuttle',x*d,y*d,L,L*.6,t+Math.PI)}});
   alGiro(3,ph+Math.PI/3,(t,i,x,y)=>K.sp(x*R*.72,y*R*.72,52,52,t,'tank',{v:1}))}},
 lunaElio:   {sh:'rett smussato ottagono',min:[340,240],libero:1,f:K=>{const{w,h,AL,c}=K,a=w*.36,X=K.fit(w*.44,62,AL);K.b(-w/2+a/2,0,a,h*.74,0,c.pick(['fabbrica','H']),{big:1,g:1});   // raffineria di elio-3: nastri dalla regolite ai serbatoi
   for(let i=0;i<X.n;i++)for(const s of[-1,1])K.sp(w*.25+X.at(i),s*h*.34,Math.min(X.b,66),Math.min(X.b,66),0,s<0?'tank':'silo',{v:1});K.prop('nastro',a/2-5,0,w-a-4,26,0,{g:1})}},

 // ===== MARTE: colonie fortificate sugli altopiani =====
 marteForte: {sh:'bastione',min:[460,420],libero:1,f:K=>{const{w,h,c}=K,Q=ctInset(K.inner,24),n=Q.length,R=Math.min(w,h)/2,th=20;   // forte a stella: mura con torri sulle punte, porte nelle rientranze, ziggurat al centro
   for(let i=0;i<n;i++){const A=Q[i],B=Q[(i+1)%n],L=Math.hypot(B[0]-A[0],B[1]-A[1]),m=Math.max(1,Math.round(L/72)),a=Math.atan2(B[1]-A[1],B[0]-A[0]);
    for(let k=0;k<m;k++){const f=(k+.5)/m,x=A[0]+(B[0]-A[0])*f,y=A[1]+(B[1]-A[1])*f;if([i,(i+1)%n].some(j=>j%4==2&&(j/4|0)%2==0&&Math.hypot(Q[j][0]-x,Q[j][1]-y)<66))continue;K.wall(x,y,L/m+3,th,a)}}
   for(let i=0;i<n;i+=4)K.sp(Q[i][0]*.95,Q[i][1]*.95,52,52,0,'ctowerq',{must:1,g:1,ctur:1});   // ctur: come le torri del castello, se colpite fanno uscire la torretta (towWake in AGsim.js)
   const s=clamp(R*.62,120,230);K.b(0,0,s,s,0,'quad',{big:1,th:'ziggurat'});const b=R*.56,l=clamp(R*.34,70,150);
   alGiro(n/4,Math.PI/(n/4)*0,(t,i,x,y)=>K.b(x*b*w/(2*R),y*b*h/(2*R),58,l,Math.atan2(y*h,x*w),'rett'))}},
 marteCasbah:{sh:'*',min:[200,180],libero:1,f:K=>{const{w,h,AL,c}=K,X=K.fit(w,c.rr(138,168),AL),Y=K.fit(h,c.rr(124,150),AL);let g=1;   // casbah: case attaccate a gruppi irregolari, vicoli stretti
   for(let i=0;i<X.n;i++)for(let j=0;j<Y.n;j++){const u=X.at(i),v=Y.at(j);if(!K.rect&&!K.inQ(u,v,Math.min(X.b,Y.b)*.3))continue;g++;const fu=c.rr(.42,.58),fv=c.rr(.42,.58),no=c.ri(0,5),q=[[-1,-1],[1,-1],[1,1],[-1,1]];
    q.forEach((s,k)=>{if(k==no)return;const bw=X.b*(s[0]<0?fu:1-fu)+1,bh=Y.b*(s[1]<0?fv:1-fv)+1;K.b(u+s[0]*(X.b/2-bw/2),v+s[1]*(Y.b/2-bh/2),Math.max(52,bw),Math.max(52,bh),0,'rett',{g})});if(no<4&&Math.min(X.b,Y.b)>115)K.flat({k:'circ',t:2,x:u+q[no][0]*X.b*.27,y:v+q[no][1]*Y.b*.27,r:22})}}},
 marteTerrazze:{sh:'semicerchio rett smussato trapezio',min:[320,220],libero:1,f:K=>{const{w,h,AL,c}=K,R=Math.min(h,w/2)*(K.rect?.98:.95),d=c.rr(54,66),p=d+AL+4;let k=0;   // anfiteatro: terrazze ad arco una dietro l'altra, rivolte alla valle
   for(let r=R;r-d>R*.22;r-=p,k++){const L=Math.PI*(r-d/2),n=Math.max(1,Math.round(L/c.rr(170,240))),ga=(AL+6)/(r-d),sp=(Math.PI-ga*(n-1)-.06)/n;for(let i=0;i<n;i++){const t=Math.PI+.03+i*(sp+ga);alVen(K,r-d,r,t,t+sp)}}
   if(w/2-R>70)for(const s of[-1,1])K.b(s*(w/2-30),0,60,h*.8,0,'rett')}},
 marteZiggurat:{sh:'rett smussato ottagono bastione',min:[300,290],libero:1,f:K=>{const{w,h,AL,c}=K,s=Math.min(w,h),d=clamp(s*.14,52,74),GA=62;K.b(0,0,s*.4,s*.4,0,'quad',{big:1,th:'ziggurat'});   // ziggurat nel recinto: portici con quattro porte, obelischi
   const e=s/2-d/2,l=(s-GA)/2;for(const a of[-1,1])for(const b of[-1,1]){const g=2+(a+1)+(b+1)/2;K.b(a*(GA/2+l/2),b*e,l,d,0,'rett',{g});const l2=l-d+2;if(l2>=52)K.b(a*e,b*(GA/2+l2/2),d,l2,0,'rett',{g})}
   if(s*.3-d>76)for(const a of[-1,1])for(const b of[-1,1])K.prop('obelisco',a*(s*.2+40),b*(s*.2+40),22,22,0);if(w-s>2*(62+AL))for(const a of[-1,1])K.b(a*(w/2-31),0,62,h*.7,0,'rett')}},
 marteSerre: {sh:'rett smussato trapezio',min:[280,190],libero:1,f:K=>{const{w,h,AL,c}=K,Y=K.fit(h,50,32),hw=clamp(w*.2,64,110);K.b(-w/2+hw/2,0,hw,h*.9,0,'rett',{big:1});   // serre a tunnel in parallelo, casa dei coloni in testa
   for(let j=0;j<Y.n;j++){const S=K.spans(Y.at(j)-24,Y.at(j)+24).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];if(!S)continue;const u0=-w/2+hw+AL+2,u1=Math.min(w/2,S[1])-4;if(u1-u0<90)continue;const n=u1-u0>380?2:1,l=(u1-u0-(n-1)*34)/n;for(let k=0;k<n;k++)K.prop('serra',u0+l/2+k*(l+34),Y.at(j),l,Math.min(Y.b,54),0)}}},
 martePozzo: {sh:AL_T,min:[360,340],libero:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h)/2,n=c.ri(4,6),ph=c.R()*TAU;K.flat({k:'pit',x:0,y:0,r:R*.46,a:0,cv:1,s:c.ri(0,1e6)});   // città a pozzo: anelli di case attorno allo scavo
   alArchi(K,R*.6,R*.6+clamp(R*.2,54,70),n,ph,44);if(R>290)alArchi(K,R-56,R-2,n+2,ph+.3,40)}},
 marteMiniera:{sh:'rett smussato',min:[340,240],libero:1,f:K=>{const{w,h,AL,c}=K,r=Math.min(h*.42,w*.24),u=-w/2+r+6;K.flat({k:'pit',x:u,y:0,r,a:0,cv:1,s:c.ri(0,1e6)});const fw=w*.28,fu=w/2-fw/2;K.b(fu,-h*.14,fw,h*.6,0,'fabbrica',{big:1,g:1});
   alTub(K,[u,-h*.14],[fu-fw/2,-h*.14],r*.5,4,26,1,'nastro');const X=K.fit(fw,58,28);for(let i=0;i<X.n;i++)K.sp(fu+X.at(i),h/2-30,56,56,0,'silo',{v:1})}},

 // ===== TRITONE: campi minerari esagonali, nastri, metano, cristalli =====
 nepTrivella:{sh:'esagono ottagono tondo rett smussato',min:[360,320],libero:1,nudo:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h/.9)/2,r=clamp(R*.27,56,105),ph=c.ri(0,5)*Math.PI/3,d=R*.72;K.prop('trivella',0,0,2*r,2*r,0,{must:1,g:1});   // pozzo di trivellazione: sei bracci, nastri e tubi alternati
   alGiro(6,ph,(t,i,x,y)=>{const s=clamp(R*.27,54,78),e=Math.min(1,h/2/(Math.abs(y)*d+s/2+1)),p=[x*d*e,y*d*e];if(i%2){K.sp(p[0],p[1],s,s,t,'silo',{v:1,g:1});alTub(K,[0,0],p,r,s/2,26,1,'nastro')}
    else if(i%4==0){K.b(p[0],p[1],s*1.1,s*.96,0,'esagono',{g:1});alTub(K,[0,0],p,r,s/2,24,1)}else{K.sp(p[0],p[1],s,s,t,'tank',{v:1,g:1});alTub(K,[0,0],p,r,s/2,20,1)}})}},
 nepAlveare: {sh:'*',min:[260,230],libero:1,nudo:1,f:K=>{const{w,h,c}=K,a=c.rr(34,42),dx=1.5*a,dy=1.732*a,X=Math.floor((w/2-a)/dx),Y=Math.ceil(h/dy),ga=c.rr(0,TAU);   // alveare termico: moduli esagonali saldati attorno ai nuclei di calore
   for(let i=-X;i<=X;i++)for(let j=-Y;j<=Y;j++){const u=i*dx,v=j*dy+(Math.abs(i)%2?dy/2:0);if(!K.inQ(u,v,a*.96)||Math.abs(v)+a>h/2+3)continue;const q=((i%5)+5)%5,z=((j%4)+4)%4;
    if(q==2&&z==1){K.prop('nucleo',u,v,a*1.6,a*1.6,0,{g:1});continue}if(q==0||z==3||c.R()<.12)continue;K.b(u,v,2*a-1,dy-1,0,'esagono',{g:1})}}},   // file vuote: i passaggi
 nepMetano:  {sh:'rett smussato esagono trapezio',min:[320,220],libero:1,f:K=>{const{w,h,AL,c}=K,s=clamp(h*.28,56,88),X=K.fit(w*.62,s,AL);   // estrattore di metano: file di serbatoi in serie, compressore e torcia
   for(const v of[-h*.3,h*.3]){for(let i=0;i<X.n;i++)K.sp(-w*.17+X.at(i),v,s,s,0,'tank',{v:0,g:v<0?1:2});K.prop('tubo',-w*.17,v,Math.min(w*.62,X.n*(X.b+AL))-s*.6,18,0,{g:v<0?1:2})}
   K.b(w*.34,0,w*.24,h*.6,0,'fabbrica',{big:1});K.sp(w*.1,0,36,36,0,'stack',{v:0})}},
 nepCristalli:{sh:'*',min:[240,200],libero:1,nudo:1,f:K=>{const{w,h,c}=K,p=c.rr(50,60);let i=0;for(let u=-w/2+20;u<w/2-10;u+=p*.87,i++){if(i%4==3)continue;for(let v=-h/2+18+(i%2?p/2:0);v<h/2-10;v+=p)if((K.rect||K.inQ(u,v,16))&&Math.hypot(u,v)>82)K.tree(u,v,c.rr(16,24))}   // coltura di cristalli a nido d'ape
   K.b(0,0,104,92,0,'esagono',{big:1})}},
 nepNastri:  {sh:'rett smussato',min:[380,260],libero:1,f:K=>{const{w,h,AL,c}=K,fw=w*.24;K.b(0,0,fw,h*.5,0,'H',{big:1});   // smistamento: cumuli → nastri → impianto → silos
   for(const s of[-1,1]){K.flat({k:'stockpile',x:-w/2+w*.11,y:s*h*.31,w:w*.2,h:h*.3,a:0,s:c.ri(0,1e6)});alTub(K,[-w*.28,s*h*.31],[-fw/2,s*h*.12],2,8,24,0,'nastro');alTub(K,[w/2-w*.1,s*h*.33],[fw/2,s*h*.12],34,8,24,0,'nastro');K.sp(w/2-w*.1,s*h*.33,66,66,0,'silo',{v:1})}}},
 nepGeyser:  {sh:'*',min:[280,240],libero:1,nudo:1,f:K=>{const{w,h,c}=K,n=c.ri(3,5),ph=c.R()*TAU,r0=clamp(Math.min(w,h)*.15,32,58);alCup(K,0,0,r0,1);   // centrale geotermica: i geyser imbrigliati e la turbina al centro
   alGiro(n,ph,(t,i,x,y)=>{const u=x*(w/2-34)*.84,v=y*(h/2-34)*.84;K.ex('gey',u,v);K.prop('collettore',u,v,60,60,t,{g:1});alTub(K,[0,0],[u,v],r0,28,20,1)})}},
 nepCava:    {sh:'*',min:[480,420],nogira:1,f:K=>{const{w,h,AL,c}=K,r=Math.min(w*.33,h*.46),u=-w/2+r+4;K.flat({k:'pit',x:u,y:0,r,a:0,cv:1,s:c.ri(0,1e6)});K.prop('xexc',u+r*.1,0,Math.min(r*1.5,360),Math.min(r*1.5,360)*.46,c.R()*TAU,{ty:'xexc',nfz:1,nrb:1,hp:1600});   // cava con il mega escavatore dentro
   const bw=w/2-(u+r)-AL,bx=w/2-bw/2;if(bw<80)return;K.b(bx,-h*.26,bw,h*.36,0,'fabbrica',{big:1});K.b(bx,h*.1,Math.min(bw,96),84,0,'esagono');K.sp(bx,h*.36,Math.min(bw,70),Math.min(bw,70),0,'silo',{v:1})}},

 // ===== FONDALE: quartieri organici di cupole intrecciati ai coralli =====
 seaAtollo:  {sh:'tondo cerchio macchia ottagono',min:[400,380],libero:1,nudo:1,f:K=>{const{w,h,c}=K,kx=w/h,R=h/2*(K.rect?1:.93),n=c.ri(7,10),ph=c.R()*TAU,A=[];K.ex('reef',0,0,{r:R*.44});   // atollo: cupole ad anello attorno a una laguna di corallo
   alGiro(n,ph,(t,i,x,y)=>{const r=clamp(R*(i%3==0?.2:c.rr(.12,.16)),27,74),d=R-r-2;A.push([x*d*kx,y*d,r])});const no=c.ri(0,n-1),no2=(no+(n>>1))%n;A.forEach((q,i)=>alCup(K,q[0],q[1],q[2],1,i%3?{}:{big:1}));for(let i=0;i<n;i++)if(i!=no&&i!=no2)alTub(K,A[i],A[(i+1)%n],A[i][2],A[(i+1)%n][2],24,1)}},
 seaNautilo: {sh:'tondo cerchio macchia rett smussato',min:[380,360],libero:1,nudo:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h)/2,s=c.R()<.5?1:-1,ph=c.R()*TAU,b=.17;let t=0,p=null;   // nautilo: cupole sempre più piccole lungo una spirale
   for(let i=0;i<26;i++){const q=R*.82*Math.exp(-b*t),r=q*.2;if(r<26)break;const x=Math.cos(ph+s*t)*q,y=Math.sin(ph+s*t)*q;alCup(K,x,y,r,1,i?{}:{big:1});if(p)alTub(K,p,[x,y],p[2],r,r*.8,1);p=[x,y,r];t+=(2*r+10)/q}K.ex('reef',0,0,{r:Math.max(40,R*.15)})}},
 seaCorallo: {sh:'*',min:[320,280],libero:1,nudo:1,f:K=>{const{w,h,c}=K,A=[],ok=(x,y,r)=>(K.rect?Math.abs(x)<w/2-r&&Math.abs(y)<h/2-r:K.inQ(x,y,r))&&A.every(q=>Math.hypot(q[0]-x,q[1]-y)>q[2]+r+30);   // ramo di corallo: tubi che si biforcano, una cupola a ogni nodo
   const go=(x,y,r,t,n)=>{A.push([x,y,r]);alCup(K,x,y,r,1);if(!n)return;for(const d of c.R()<.5?[-.6,.55]:[-.85,0,.85]){const l=r+c.rr(64,96),r2=Math.max(27,r*c.rr(.66,.84)),a=t+d+c.rr(-.15,.15),X=x+Math.cos(a)*(l+r2),Y=y+Math.sin(a)*(l+r2);if(!ok(X,Y,r2))continue;alTub(K,[x,y],[X,Y],r,r2,22,1);go(X,Y,r2,a,n-1)}};
   const r=clamp(h*.12,36,60);go(-w/2+r+4,0,r,0,5)}},
 seaMedusa:  {sh:'*',min:[340,300],libero:1,nudo:1,f:K=>{const{w,h,c}=K,r=clamp(h*.27,60,130),u0=-w/2+r+4,n=h>420?5:h>330?4:3;alCup(K,u0,0,r,1,{big:1});   // medusa: grande cupola con tentacoli di moduli
   for(let k=0;k<n;k++){const f=(k/(n-1)-.5)*2,ph=c.R()*TAU,v1=f*(h/2-34);let p=[u0,0,r];const m=Math.max(2,Math.floor((w-2*r-40)/82));for(let i=0;i<m-(k%2&&m>2?1:0);i++){const x=u0+r+52+i*82,y=v1*Math.min(1,.62+i*.2)+Math.sin(ph+i*1.6)*5;alCup(K,x,y,27,1);alTub(K,p,[x,y],p[2],27,20,1);p=[x,y,27]}}}},
 seaConchiglia:{sh:'semicerchio rett smussato fagiolo trapezio',min:[320,200],libero:1,f:K=>{const{w,h,AL,c}=K,R=Math.min(h,w/2)*(K.rect?.97:.92),n=c.ri(5,7),r0=R*.26;alVen(K,R,R+1,4,4.1);K.S.pop();K.b(0,K._vs*(h/2-r0*.8),r0*1.5,r0*1.5,0,'cerchio');   // conchiglia: ventaglio di costole ricurve
   for(const[a,b]of R>330?[[.42,.66],[.74,1]]:[[.46,1]]){const ga=(AL+4)/(R*a),sp=(Math.PI-.08-ga*(n-1))/n;for(let i=0;i<n;i++){const t=Math.PI+.04+i*(sp+ga);alVen(K,R*a,R*b*(b<1?1:.9+.1*Math.sin((i+.5)/n*Math.PI)),t,t+sp)}}}},
 seaKelp:    {sh:'*',min:[220,180],libero:1,nudo:1,f:K=>{const{w,h,c}=K,ph=c.R()*TAU;for(let v=-h/2+24,j=0;v<h/2-14;v+=46,j++)for(let u=-w/2+18;u<w/2-14;u+=40){const y=v+Math.sin(u/70+ph)*13;if((K.rect||K.inQ(u,y,14))&&Math.hypot(u,y)>74&&j%3!=2)K.tree(u,y,c.rr(15,24))}alCup(K,0,0,38,1);K.b(64,0,70,54,0,'capsula',{g:1})}},   // fattoria di alghe a filari ondulati
 seaRelitto: {sh:'*',min:[320,220],libero:1,nudo:1,f:K=>{const{w,h,AL,c}=K,sb=c.R()<.5,L=Math.min(w*.82,sb?330:420),W=L*(sb?.18:.25),a=c.rr(-.16,.16);K.prop(sb?'relsub':'relitto',-w/2+L/2+6,-h*.1,L,W,a,{must:1});const y=Math.min(h/2-34,-h*.1+W/2+AL+62);let p=null;   // relitto con la base dei recuperanti accanto
   for(let i=0;i<3;i++){const r=i==1?38:29,u=-w*.28+i*w*.24;alCup(K,u,y,r,1);if(p)alTub(K,p,[u,y],p[2],r,22,1);p=[u,y,r]}K.ex('reef',w/2-46,-h*.12,{r:44})}},

 // ===== STAZIONE ORBITALE: ogni quartiere è una piattaforma con la sua sagoma (K.plat), il resto è vuoto =====
 orbRuota:   {sh:'tondo cerchio',min:[460,460],libero:1,nudo:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h)/2+K.mo,q=R-74,n=R>400?c.ri(5,6):4,ph=c.ri(0,3)*XH,C0=Array.from({length:49},(_,i)=>[Math.cos(i/48*TAU)*q,Math.sin(i/48*TAU)*q]),r0=R*.2;   // stazione a ruota: anello abitato, raggi e mozzo, vuoto in mezzo
   K.plat({k:'l',pts:C0,w:126});K.plat({k:'c',x:0,y:0,r:r0+34});alGiro(n,ph,(t,i,x,y)=>K.plat({k:'l',pts:[[x*r0,y*r0],[x*q,y*q]],w:64}));
   alCup(K,0,0,r0*.82,0,{big:1});const m=n*2,sp=TAU/m,ga=92/q;for(let i=0;i<m;i++){const t=ph+i*sp+ga/2+sp*0;if(i%4==3)K.sp(Math.cos(t+sp/2-ga/2)*q,Math.sin(t+sp/2-ga/2)*q,64,64,t,c.pick(['tank','radar']),{v:1});else K.arc(0,0,q-30,q+30,t,t+sp-ga)}}},
 orbCroce:   {sh:'rett tondo ottagono croce cerchio',min:[420,420],libero:1,nudo:1,f:K=>{const{w,h,c}=K,A=w/2+K.mo-14,B=h/2+K.mo-14,r=clamp(Math.min(w,h)*.2,80,130);K.plat({k:'c',x:0,y:0,r});K.plat({k:'l',pts:[[-A+46,0],[A-46,0]],w:92});K.plat({k:'l',pts:[[0,-B+46],[0,B-46]],w:92});   // croce d'attracco: navette ormeggiate nel vuoto lungo i bracci
   alCup(K,0,0,r*.62,0,{big:1});for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]]){const l=(x?A:B),L=clamp(l*.28,90,130),m=r+(l-r)*.72;for(const s of[-1,1]){const o=92+L*.3;if(c.R()<.8)K.prop('shuttle',x*m+y*s*o,y*m+x*s*o,L,L*.6,Math.atan2(x*-s,y*-s),{vuoto:1})}if(c.R()<.7)K.sp(x*(l-60),y*(l-60)+(x?26:0),40,40,0,'stack',{v:0})}}},
 orbAla:     {sh:'rett smussato',min:[420,260],libero:1,nudo:1,f:K=>{const{w,h,c}=K,A=w/2+K.mo-14,n=clamp(Math.round(w/130),3,7),p=(w-60)/n,l=h/2+K.mo-92;K.plat({k:'l',pts:[[-A+60,0],[A-60,0]],w:120});   // ala solare: dorsale abitata e grandi pannelli tesi nel vuoto
   for(let i=0;i<n;i++)for(const s of[-1,1])K.prop('pannello',-w/2+30+p*(i+.5),s*(94+l/2),Math.min(p-32,96),l-6,0,{vuoto:1});
   const X=K.fit(w*.8,130,40);for(let i=0;i<X.n;i++)if(i%3==1)alCup(K,X.at(i),0,32);else K.b(X.at(i),0,X.b,56,0,'capsula')}},
 orbTraliccio:{sh:'rett smussato',min:[380,260],libero:1,nudo:1,f:K=>{const{w,h,c}=K,A=w/2+K.mo-14,v=h/2+K.mo-60,n=clamp(Math.round(w/230),1,5);for(const s of[-1,1])K.plat({k:'l',pts:[[-A+46,s*v],[A-46,s*v]],w:92});   // traliccio: due travi con moduli e container, traversine in mezzo
   for(let i=0;i<=n;i++){const u=-A+46+i*(2*A-92)/n;K.plat({k:'l',pts:[[u,-v],[u,v]],w:56})}
   for(const s of[-1,1])for(let i=0;i<n;i++){const u=-A+46+(i+.5)*(2*A-92)/n,L=Math.min((2*A-92)/n-90,170);if(L<72)continue;const k=c.ri(0,3);if(k<2)K.b(u,s*v,L,56,0,'capsula');else if(k==2)K.cont(u-L/2,u+L/2,s*v,2);else K.sp(u,s*v,58,58,0,'tank',{v:1})}}},
 orbEsagoni: {sh:'*',min:[420,380],libero:1,nudo:1,f:K=>{const{w,h,c}=K,a=clamp(Math.min(w,h)/5.2,74,118),D=a*1.732+52,P=[[0,0]];for(let i=0;i<6;i++){const t=i*Math.PI/3+Math.PI/6,x=Math.cos(t)*D,y=Math.sin(t)*D;if(Math.abs(x)+a<w/2+K.mo&&Math.abs(y)+a<h/2+K.mo&&c.R()<.85)P.push([x,y])}   // piattaforme esagonali collegate da ponticelli
   P.forEach(([x,y],i)=>{K.plat({k:'p',pl:1,pts:cEll(x,y,a-14,a-14,6,0)});if(i)K.plat({k:'l',pts:[[0,0],[x,y]],w:46});const s=a*.95,k=i?c.ri(0,4):0;if(k==0)alCup(K,x,y,s*.56,0,i?{}:{big:1});else if(k==1)K.b(x,y,s*1.1,s*.95,0,'esagono');else if(k==2)K.prop('serra',x,y,s*1.2,54,c.ri(0,2)*Math.PI/3);else if(k==3)K.sp(x,y,s*.8,s*.8,0,'tank',{v:1});else K.flat({k:'pad',x,y,r:44})})}},
 orbBacino:  {sh:'rett smussato',min:[480,360],libero:1,nudo:1,nogira:0,f:K=>{const{w,h,AL,c}=K,A=w/2+K.mo-14,B=h/2+K.mo-14,t=96;K.plat({k:'r',x:-A+t*.6,y:0,w:t*1.2,h:2*B,a:0});for(const s of[-1,1])K.plat({k:'r',x:0,y:s*(B-t/2),w:2*A,h:t,a:0});   // bacino: pontile a U con uno scafo in costruzione in mezzo
   const L=2*A-t*1.2-90,W=Math.min(2*B-2*t-70,L*.34);if(W>70)K.ex('scafo',t*.6,0,{L,W});K.b(-A+t*.6,0,66,h*.5,0,'rett',{big:1});for(const s of[-1,1]){const X=K.fit(w*.6,120,60);for(let i=0;i<X.n;i++){const u=w*.1+X.at(i),v=s*(B-t/2);if(c.R()<.5)K.cont(u-56,u+56,v,2);else K.b(u,v,X.b,54,0,'capsula')}}}},
 orbGiardino:{sh:'tondo cerchio ottagono',min:[300,300],libero:1,nudo:1,f:K=>{const{w,h,c}=K,R=Math.min(w,h)/2+K.mo,n=c.ri(4,6),ph=c.R()*TAU;K.plat({k:'c',x:0,y:0,r:R-14});const r=R*.4;K.b(0,0,2*r,2*r,0,'cerchio',{big:1,th:'dome',v0:0});alGiro(n,ph,(t,i,x,y)=>K.prop('serra',x*R*.72,y*R*.72,Math.min(R*.5,TAU*R*.72/n-44),46,t+XH))}}   // giardino in orbita: la grande cupola verde e le serre attorno
});

// ====================================================================================================
// PARTE 3 — PIANETI (indice = G.th, vedi THEMES in AGmap.js)
//  dens: una riga per profilo (Metropoli … Selvaggia), stessi campi di CT_DENS più gruppo: quartieri per gruppo urbano [min,max]
//  temi: righe di CT_TEMI che cambiano (stessi nomi della Città: com nucleo, uff, res, old, campus, ind, park) · mis: misure dei quartieri [[w],[h]] · lotto0 forma del nucleo · suolo 0 senza piazzale
//  urb, minw, cresce: come CT_URB, CT_MIN_W, CT_SPEC_CRESCE · dist: spazio minimo fra due quartieri · allinea: probabilità di orientarsi come il vicino · perim: strada attorno a ogni quartiere
//  sterrate: quota di piste · fronte: piccoli avamposti lungo le strade · cupole: probabilità che un edificio tondo sia una cupola · varieta: peso delle forme fuori tema · monti: catene per profilo
//  partenza: distanza dei quartieri dalla base di partenza e dalle sue piste (px; assente: la base è una zona come le altre)
//  minori: temi dei quartieri aggiunti ai bordi dei gruppi · piccoli: quanti, per profilo (dens[].piccoli)
//  nat, feat: natura e paesaggio al posto di quelli di GTH · sito(C,x,y,voce): dove conviene fondare un gruppo (moltiplicatore) · alberi, viali, rocce, muretti, riempi, canali: 0 = niente
// ====================================================================================================
const alTemi=(tin,o,arr)=>{const b={pave:null,tinte:tin.res,pals:null,muro:0,quota:0,forme:{cerchio:3,capsula:3,ottagono:1,rett:1},grandi:{cerchio:2,fabbrica:1,H:1},arr},T={};   // righe comuni a tutti i quartieri di un pianeta
 for(const k of['com','uff','res','old','campus','ind','park','piazzale','piazza','avamp'])T[k]=Object.assign({k:'g',zt:'urban',ch:k=='ind'?'ind':'com',zk:k=='ind'?'i':'campus',t:0,tw:k=='ind'?0:1,fz:1},b,k=='ind'?{tinte:tin.ind}:k=='com'||k=='uff'?{tinte:tin.com}:{},{lotti:{rett:1}},o[k]||{});
 T.piazza.schemi={piazza:1};T.avamp=Object.assign(T.avamp,{schemi:{avamposto:1}});for(const k of['i','k','y','q','s','c2'])T[k]={pals:null,tinte:tin.ind};for(const k of['c','n','a'])T[k]={pals:null,tinte:tin.mil};return Object.assign(T,o.sp||{})};
const alArr=(th,st)=>({th,st:st||{0:2,1:2,2:2,5:1}});
const alPave=f=>T=>{for(const k in T)if(T[k].pave===null)T[k].pave=f;return T};
const CT_PIANETI={
 // ----- LUNA: tante piccole basi isolate, moduli tondi e tubi, città dentro i crateri -----
 1:{n:'Luna',dist:[80,100,120,130,140],minori:{res:3,old:2,park:1,ind:1},allinea:.1,perim:0,sterrate:.65,fronte:.1,cupole:1,varieta:.04,noAlberi:1,canali:0,muretti:0,riempi:0,monti:[[0,1],[1,2],[1,3],[2,4],[3,5]],
  nat:{rock:{k:1.2,a:.05,max:.28}},feat:[['craters',{n:240,r0:26,r1:620,rocks:1}],['solar',{p:.35}],['diggers']],
  dens:[{citta:[8,10],speciali:[7,9],gruppo:[4,5]},{citta:[6,8],speciali:[5,6],gruppo:[3,5]},{citta:[5,6],speciali:[4,5],gruppo:[3,4]},{citta:[3,4],speciali:[3,4],gruppo:[2,3]},{citta:[2,2],speciali:[2,3],gruppo:[1,2]}],
  mix:{q:2.5,i:2,y:1.2,a:1.4,c:1.2,k:1,n:.8,s:.7},cresce:{i:[0,1,'ind'],c:[0,1,'avamp'],q:[0,1,'ind']},
  urb:[{fino:9,w:{res:5,uff:1.2,campus:1.4,old:2.4,ind:1.5,park:1.6}}],
  temi:alPave([205,225,3,7,40,46])(alTemi({res:[[200,220,4,10,60,74],[38,48,30,44,50,60]],com:[[205,225,6,14,58,72],[16,26,50,64,52,60]],ind:[[200,220,4,10,46,58],[38,46,30,42,44,52]],mil:[[205,222,8,14,42,52]]},{
   com:{n:'base madre',dim:[[620,960],[620,960]],lotto0:{tondo:1},suolo:0,schemi:{lunaCratere:3,lunaMadre:2}},
   uff:{n:'osservatorio',mis:[[460,620],[460,620]],lotti:{tondo:1,cerchio:1},suolo:0,schemi:{lunaParabola:1}},
   res:{n:'moduli abitativi',mis:[[320,600],[280,440]],lotti:{cerchio:2,rett:2,smussato:1,esagono:1,tondo:1},suolo:0,schemi:{lunaGrappolo:3,lunaCatena:3,lunaMadre:2}},
   old:{n:'base interrata',mis:[[380,620],[280,400]],lotti:{rett:1},suolo:0,schemi:{lunaTunnel:1}},
   campus:{n:'astroporto',mis:[[460,600],[460,600]],lotti:{tondo:1,ottagono:1},suolo:0,schemi:{lunaPorto:1}},
   ind:{n:'raffineria di elio-3',mis:[[420,600],[300,400]],lotti:{rett:2,smussato:1},schemi:{lunaElio:1}},
   park:{n:'campo solare',mis:[[420,640],[320,460]],lotti:{rett:1},suolo:0,schemi:{campoSole:1}}},alArr(['antenne','solare','cisterne','container','officina','eliporto']))) },
 // ----- MARTE: colonie fortificate sugli altopiani, affacciate sui canyon -----
 5:{n:'Marte',dist:64,minori:{old:3,campus:2,res:1},allinea:.45,perim:0,sterrate:.5,fronte:.16,cupole:.8,varieta:.06,noAlberi:1,canali:0,muretti:.5,monti:[[1,2],[2,3],[2,4],[3,5],[4,6]],
  feat:[['craters',{n:90,r0:22,r1:420,rocks:1}],['boulders',{n:80}],['screes'],['solar',{p:.4}],['diggers']],
  dens:[{citta:[5,6],speciali:[7,9],gruppo:[7,10]},{citta:[4,5],speciali:[5,7],gruppo:[6,8]},{citta:[3,4],speciali:[4,5],gruppo:[5,7]},{citta:[2,3],speciali:[3,4],gruppo:[3,5]},{citta:[1,1],speciali:[2,4],gruppo:[3,4]}],
  mix:{c:2.5,n:1.4,q:2.5,i:2,k:1.2,y:1,a:1.2,s:1},cresce:{i:[0,2,'ind'],c:[0,1,'avamp'],q:[0,1,'ind'],k:[0,1,'ind']},
  urb:[{fino:.6,w:{old:4,res:2,uff:2}},{fino:9,w:{res:3,old:2,campus:3,ind:1.5,park:1.4}}],
  // altopiani vicini ai canyon: molto preferiti · fondo dei canyon: quasi mai
  sito:(C,x,y)=>{let d=1e9;for(const c of C.m.cany||[])for(let i=0;i<c.pts.length;i+=3){const q=Math.hypot(c.pts[i][0]-x,c.pts[i][1]-y)-c.w/2;if(q<d)d=q}return(d<260?.1:d<900?2:1)*[.5,1,1.6][levelAt(x,y)]},
  temi:alPave([14,26,24,34,30,38])(alTemi({res:[[14,24,42,56,38,47],[26,36,30,42,42,50]],com:[[14,24,36,50,40,48],[6,14,46,58,34,42]],ind:[[10,20,34,48,30,40],[28,38,20,32,36,44]],mil:[[8,18,40,54,38,48],[205,220,6,12,40,50]]},{
   com:{n:'cittadella',dim:[[760,980],[720,900]],lotto0:{bastione:1},lotti:{bastione:1},schemi:{marteForte:1},forme:{rett:3,L:1,quad:1}},
   uff:{n:'ziggurat',mis:[[400,560],[380,500]],lotti:{rett:2,smussato:1},schemi:{marteZiggurat:1},forme:{rett:3,quad:1},muro:.2},
   res:{n:'terrazze',mis:[[460,720],[280,400]],lotti:{semicerchio:3,rett:1,trapezio:1},schemi:{marteTerrazze:1},forme:{rett:3,quad:1,L:1},quota:1.5},
   old:{n:'casbah',mis:[[320,620],[300,480]],lotti:{rett:3,smussato:2,trapezio:1,L:1,esagono:1},schemi:{marteCasbah:1},forme:{rett:4,quad:1,L:1},muro:.5},
   campus:{n:'serre',mis:[[400,640],[280,440]],lotti:{rett:3,smussato:1},schemi:{marteSerre:1},forme:{rett:2,capsula:1}},
   ind:{n:'miniera di ferro',mis:[[440,640],[320,420]],lotti:{rett:1},schemi:{marteMiniera:1},forme:{fabbrica:2,rett:2,H:1},muro:.6},
   park:{n:'città a pozzo',mis:[[440,640],[440,640]],lotti:{tondo:2,ottagono:1},schemi:{martePozzo:1},forme:{rett:1}}},alArr(['statue','cisterne','antenne','deposito','container','checkpoint']))) },
 // ----- TRITONE: quasi niente città, miniere ovunque, geometria a esagoni -----
 6:{n:'Tritone',dist:[80,90,100,120,130],minori:{res:3,campus:2,park:2,ind:1},allinea:.2,perim:0,sterrate:.7,fronte:.14,cupole:1,varieta:.05,alberiHp:120,viali:0,esa:1,canali:.3,muretti:0,riempi:0,monti:[[0,1],[1,2],[1,3],[2,4],[3,5]],
  nat:{lakes:[3,5],forest:.18},feat:[['craters',{n:60,r0:22,r1:260,rocks:1}],['slush',{n:[12,9],r:[140,360],f:.6}],['geysers',{n:46,r:30}],['diggers']],
  dens:[{citta:[3,4],speciali:[13,16],gruppo:[4,6]},{citta:[3,3],speciali:[10,12],gruppo:[3,5]},{citta:[2,3],speciali:[7,9],gruppo:[3,4]},{citta:[1,2],speciali:[5,6],gruppo:[2,3]},{citta:[1,1],speciali:[3,5],gruppo:[1,2]}],
  mix:{q:5,i:4,k:1.2,c:1.5,n:1,y:.8,a:.8},cresce:{i:[1,3,'ind'],q:[1,2,'ind'],c:[0,1,'avamp'],k:[0,1,'uff']},
  urb:[{fino:9,w:{res:4,uff:2.5,campus:2,ind:2,park:1.6,old:1.5}}],
  // vicino ai laghi di metano e ai boschi di cristalli
  sito:(C,x,y)=>{let k=1;for(const l of C.m.lakes)if(Math.hypot(l.x-x,l.y-y)<l.r+620)k=1.8;return k*(C.K0.bioAt(x,y)==BIO.forest?1.3:1)},
  temi:alPave([212,228,14,24,24,31])(alTemi({res:[[205,225,10,18,40,52],[260,280,14,24,42,52]],com:[[200,220,12,22,44,56],[45,52,60,72,44,52]],ind:[[205,225,8,16,32,44],[45,52,60,72,40,48]],mil:[[210,225,10,18,30,40]]},{
   com:{n:'campo di trivellazione',dim:[[560,720],[500,640]],lotto0:{esagono:1},suolo:0,schemi:{nepTrivella:1},forme:{esagono:3,fabbrica:1}},
   uff:{n:'estrattore di metano',mis:[[420,620],[300,420]],lotti:{rett:2,smussato:1},schemi:{nepMetano:1},forme:{fabbrica:2,esagono:1}},
   res:{n:'alveare termico',mis:[[360,580],[340,480]],lotti:{esagono:3,smussato:1,rett:1},suolo:0,schemi:{nepAlveare:1},forme:{esagono:1}},
   old:{n:'pozzo',mis:[[420,540],[380,480]],lotti:{esagono:1,ottagono:1},suolo:0,schemi:{nepTrivella:1},forme:{esagono:3}},
   campus:{n:'coltura di cristalli',mis:[[380,600],[320,480]],lotti:{esagono:2,rett:1},suolo:0,schemi:{nepCristalli:1},forme:{esagono:1}},
   ind:{n:'smistamento',mis:[[460,660],[320,440]],lotti:{rett:2,smussato:1},schemi:{nepNastri:2,nepMetano:1},forme:{fabbrica:2,rett:1,H:1}},
   park:{n:'centrale geotermica',mis:[[380,560],[340,480]],lotti:{macchia:2,ottagono:1},suolo:0,schemi:{nepGeyser:1}},
   sp:{q:{n:'cava',pals:null,tinte:[[205,225,8,16,32,44],[45,52,60,72,40,48]],dim:[[700,880],[560,700]],lotti:{rett:1},schemi:{nepCava:1},forme:{fabbrica:1,esagono:1}}}},alArr(['cisterne','container','deposito','rottami','officina'],{1:3,2:2}))) },
 // ----- FONDALE: quartieri curvi di cupole intrecciati alle barriere coralline -----
 7:{n:'Fondale',dist:84,minori:{res:2,old:3,park:2,ind:1},allinea:0,perim:0,sterrate:.35,fronte:.12,cupole:1,varieta:.04,viali:1,canali:0,muretti:0,riempi:0,monti:[[0,1],[0,2],[1,2],[1,3],[2,4]],
  nat:{forest:.26},feat:[['reef',{n:[22,14],r:[90,260]}],['vents',{n:40,r:24}],['diggers'],['wrecks',{n:[3,5],sub:1}]],
  dens:[{citta:[6,7],speciali:[5,7],gruppo:[7,9]},{citta:[4,6],speciali:[4,5],gruppo:[6,8]},{citta:[3,5],speciali:[3,4],gruppo:[5,7]},{citta:[2,3],speciali:[2,3],gruppo:[3,5]},{citta:[1,2],speciali:[2,2],gruppo:[2,3]}],
  mix:{i:2,k:1.5,c:1.2,n:1,y:1,a:.7,q:.8,s:.8},cresce:{i:[0,1,'ind'],k:[0,1,'ind'],c:[0,1,'avamp']},
  urb:[{fino:.6,w:{res:3,uff:2,old:3,campus:1.5}},{fino:9,w:{res:3,old:3,campus:2,uff:1,park:2,ind:1.6}}],
  temi:alPave([182,200,16,26,26,33])(alTemi({res:[[180,195,26,38,46,58],[195,210,18,30,54,66],[340,352,34,46,58,66]],com:[[180,200,24,36,50,62],[40,48,60,70,50,58],[15,25,60,72,54,62]],ind:[[185,200,14,24,38,50],[40,48,50,62,42,50]],mil:[[190,205,14,22,34,44]]},{
   com:{n:'atollo',dim:[[620,860],[580,760]],lotto0:{macchia:2,tondo:1},suolo:0,schemi:{seaAtollo:1}},
   uff:{n:'medusa',mis:[[480,680],[360,500]],lotti:{macchia:1,rett:1},suolo:0,schemi:{seaMedusa:1}},
   res:{n:'nautilo',mis:[[420,620],[420,620]],lotti:{tondo:2,macchia:1},suolo:0,schemi:{seaNautilo:3,seaAtollo:1}},
   old:{n:'ramo di corallo',mis:[[440,680],[360,540]],lotti:{macchia:3,fagiolo:1},suolo:0,schemi:{seaCorallo:1}},
   campus:{n:'conchiglia',mis:[[460,680],[280,400]],lotti:{semicerchio:2,fagiolo:1},schemi:{seaConchiglia:1}},
   ind:{n:'recupero del relitto',mis:[[440,620],[300,400]],lotti:{macchia:1,rett:1},suolo:0,schemi:{seaRelitto:1}},
   park:{n:'fattoria di alghe',mis:[[360,580],[300,440]],lotti:{macchia:2,fagiolo:1},suolo:0,schemi:{seaKelp:1}}},alArr(['antenne','cisterne','statue','fontana','container','solare'],{0:3,3:2,6:1}))) },
 // ----- STAZIONE ORBITALE: piattaforme di sagoma diversa unite da passerelle -----
 8:{n:'Orbita',dist:[84,110,145,185,215],partenza:70,minori:{park:3,old:3,uff:1,campus:2},piccoli:[30,16,8,3,1],allinea:.35,perim:0,sterrate:0,fronte:0,cupole:1,varieta:.05,noAlberi:1,rocce:0,canali:0,muretti:0,riempi:0,monti:[[0,0],[0,0],[0,0],[0,0],[0,0]],
  dens:[{citta:[7,8],speciali:[9,11],gruppo:[5,7]},{citta:[6,7],speciali:[7,8],gruppo:[4,5]},{citta:[4,6],speciali:[5,6],gruppo:[3,4]},{citta:[3,4],speciali:[3,4],gruppo:[2,3]},{citta:[2,3],speciali:[2,3],gruppo:[1,2]}],
  mix:{y:1.6,a:1.6,i:1.4,k:1.2,c:1.4,n:.8,s:.6},cresce:{y:[0,1,'ind'],i:[0,1,'old'],a:[0,1,'avamp']},
  urb:[{fino:9,w:{res:3,uff:3,old:3,campus:3,ind:2,park:2}}],
  temi:alPave([212,224,8,14,34,42])(alTemi({res:[[210,222,8,14,70,84],[215,228,14,24,52,62]],com:[[210,222,8,14,72,86],[18,28,50,64,54,62]],ind:[[210,222,8,14,50,60],[45,52,60,72,42,50]],mil:[[212,225,10,18,40,50]]},{
   com:{n:'ruota',dim:[[640,960],[640,960]],lotto0:{tondo:1},suolo:0,schemi:{orbRuota:1}},
   uff:{n:'ala solare',mis:[[520,820],[400,560]],lotti:{rett:1},suolo:0,schemi:{orbAla:1}},
   res:{n:'croce d’attracco',mis:[[560,720],[560,720]],lotti:{rett:1},suolo:0,schemi:{orbCroce:1}},
   old:{n:'traliccio',mis:[[480,760],[340,460]],lotti:{rett:1},suolo:0,schemi:{orbTraliccio:1}},
   campus:{n:'esagoni',mis:[[560,760],[520,700]],lotti:{rett:1},suolo:0,schemi:{orbEsagoni:1}},
   ind:{n:'bacino',mis:[[600,860],[440,560]],lotti:{rett:1},suolo:0,schemi:{orbBacino:1}},
   park:{n:'giardino in orbita',mis:[[430,520],[430,520]],lotti:{tondo:1},suolo:0,schemi:{orbGiardino:1}},
   avamp:{mis:[[300,420],[240,320]],lotti:{rett:1,smussato:1}}},alArr(['antenne','solare','cisterne','container','eliporto']))) }};
for(const k in CT_PIANETI){const P=CT_PIANETI[k];for(const d of P.dens){d.mix=P.mix;d.copre=9;d.minori=0;d.borghi=[0,0];d.autostrade=[0,0];d.navi=[0,0]}P.dens[0].anelli=.9;P.dens[1].anelli=.7;P.dens.forEach((d,i)=>d.piccoli=(P.piccoli||[16,9,4,2,0])[i])}

// ====================================================================================================
// PARTE 4 — ATTREZZI (chiamati da AGcity.js)
// ====================================================================================================
// natura, colori e regole del pianeta: kit del vecchio generatore (gKit in AGgen.js) con i valori propri di questo file
function ctPianetaKit(K0,seed,P){const T=gTheme(G.th|0),K=gKit(K0,seed,Object.assign({},T,{nat:Object.assign({},T.nat,P.nat||{}),feat:P.feat||T.feat}));P._tinta=T.rocks===0?null:T.rockTint;return K}
// schemi di riserva: il k-esimo che ci sta
function ctRiserva(C,lw,lh,k){const L=(C.P.riserva||['avamposto']).filter(n=>lw>=CT_SCHEMI[n].min[0]&&lh>=CT_SCHEMI[n].min[1]);return L[k-1]||(k==1?'singolo':null)}
// un quartiere accanto a B: prima il tema (con le sue misure e la sua forma), poi si avvicina da un lato a caso finché resta C.dist
function ctAttachP(C,cl,B,th){const{R,rr}=C;
 for(let t=0;t<8;t++){const a0=R()*TAU,x0=B.x+Math.cos(a0)*700,y0=B.y+Math.sin(a0)*700,k=th||(cl.urb?ctUrbTheme(C,cl,x0,y0):cl.k),T=CT_TEMI[k],M0=T.mis||[[300,460],[260,380]],W=rr(M0[0][0],M0[0][1]),H=rr(M0[1][0],M0[1][1]),a=R()<C.P.allinea?B.a+C.ri(0,3)*XH:R()*TAU,L=ctLot(C,x0,y0,a,W,H,k);
  let d=(Math.hypot(W,H)+Math.hypot(B.W,B.H))/2+C.dist+30;ctLotPlace(L,B.x+Math.cos(a0)*d,B.y+Math.sin(a0)*d);
  for(let i=0;i<4;i++){const g=cPolyD(L.bp,B.bp)-C.dist-4;if(g<6)break;d-=g*.9;ctLotPlace(L,B.x+Math.cos(a0)*d,B.y+Math.sin(a0)*d)}
  if(!ctLotOK(C,L,C.dist))continue;const G0=ctGrid(C,L.x,L.y,a,C.D.cella,cl,W,H);L.minor=false;return ctAddLot(C,L,cl,G0,[0,0,0,0])}
 return null}
// quartieri in più attaccati ai gruppi già cresciuti (anche a quelli speciali): riempiono la mappa secondo la densità
function ctPiccoli(C){const A=C.lots.slice();if(!A.length)return;for(let n=0,t=0;n<C.D.piccoli&&t<C.D.piccoli*8;t++){const B=A[C.R()*A.length|0],L=ctAttachP(C,B.cl,B,C.wp(C.P.minori));if(L){A.push(L);n++}}}
// il quartiere sta abbastanza lontano dalla base di partenza e dalle sue due piste? (misure della stazione orbitale: xOrbPlat in AGgenCat.js)
function ctFuoriBase(C,L){const d=C.P.partenza,Z=C._bz||(C._bz=[[0,0,760,760],[600,0,1600,380],[0,600,380,1600]].map(q=>[[q[0],q[1]],[q[2],q[1]],[q[2],q[3]],[q[0],q[3]]].map(p=>baseXY(p[0],p[1]))));return Z.every(z=>cPolyD(L.bp,z)>=d)}
// oggetto dei pianeti (disegno in XA_PIANETI o XA): ostacolo vero, si distrugge, non conta come edificio
function ctProp(C,x,y,A,s,w,h,ex){const D=XK[s]||{},sh=D.c?'circle':'rect',g=bgeom(sh,w,h),o={t:'b',ty:'prop',shape:sh,th:s,x,y,w,h,a:A,c:Math.cos(A),s:Math.sin(A),r:g.r,pr:g.pr,an:g.an,hp:D.hp||200,v:C.ri(0,3),sd:C.ri(1,99999),pal:0,nfz:1};
 for(const k in ex)if(k!='must'&&k!='g')o[k]=ex[k];return o}
// dopo la scelta dello schema: forme del ponte (stazione orbitale) in coordinate mondo e segni da aggiungere al paesaggio
function ctSegni(C,L,b){for(const k in C.ex)C.ex[k]=C.ex[k].filter(q=>q.lot!==L.id);
 L.plat=b.Pl.length?b.Pl.map(f=>{const q=Object.assign({},f);if(q.pts)q.pts=q.pts.map(p=>ctToW(L,p[0],p[1]));if(q.x!=null){const p=ctToW(L,q.x,q.y);q.x=p[0];q.y=p[1];q.a=(q.a||0)+L.a}return q}):null;
 for(const q of b.Ex){const p=ctToW(L,q.u,q.v),x=p[0],y=p[1],s=C.ri(1,9999),o=q.o,e={x,y,s,lot:L.id};
  if(q.t=='crat')e.r=o.r;else if(q.t=='reef'){e.r=o.r;e.b=blob(C.R,x,y,o.r)}else if(q.t=='gey')e.L=C.rr(220,420);else{e.L=o.L;e.W=o.W;e.a=L.a+q.a;e.done=C.rr(.35,.75)}
  (q.t=='scafo'?C.ex.scafi:C.ex[q.t]).push(e)}}
// paesaggio del pianeta: voci di GFEAT, segni degli schemi, vuoto (stazione orbitale)
function ctPaesaggio(C,K){const m=C.m,T=K.T,id=new Set(C.lots.map(L=>L.id));for(const k in C.ex)C.ex[k]=C.ex[k].filter(q=>id.has(q.lot));
 m.slow=m.slow||[];m.crat=C.ex.crat.slice();for(const f of T.feat||[])if(GFEAT[f[0]])GFEAT[f[0]](K,f[1]||{});
 if(C.ex.gey.length)m.gey=(m.gey||[]).concat(C.ex.gey);if(C.ex.reef.length)m.reef=(m.reef||[]).concat(C.ex.reef);
 K.lotti=C.lots;K.scafi=C.ex.scafi;if(T.void&&GLVOID[T.void])GLVOID[T.void](K);
 for(const o of m.obs)if(o.vuoto&&!o.dead&&(!xVoid(o.x,o.y,0)||onRoad(o.x,o.y,o.r*.75)||m.orb&&m.orb.plat.some(s=>s.cw&&cSegD(o.x,o.y,s.pts[0][0],s.pts[0][1],s.pts[1][0],s.pts[1][1])<s.w/2+o.r*.75)))o.dead=1}   // ali solari e navette finite sopra una passerella: via, il passaggio resta libero
// montagne: stessa tinta delle altre rocce del pianeta
function ctRocciaTinta(C,o){const f=C.P._tinta;if(!f)return;const tn=v=>rgbs(v.map((c,i)=>clamp(c*f[i][0]+f[i][1],0,255)));o.fc=o.fc.map(c=>tn(c.match(/\d+/g).map(Number)));o.tc=tn([o.tone,o.tone,o.tone])}

// ====================================================================================================
// PARTE 5 — DISEGNI (g, larghezza, altezza, colori, variante, oggetto), attorno a (0,0) · usano gli attrezzi xr xc xrr xst xmix di AGmapX.js
// ====================================================================================================
Object.assign(XK,{tubo:{hp:220},nastro:{hp:240},serra:{hp:260},parabola:{hp:1200,c:1},trivella:{hp:1400,c:1},pannello:{hp:160},obelisco:{hp:300},collettore:{hp:420,c:1},nucleo:{hp:500,c:1},relitto:{hp:1500},relsub:{hp:1200},xexc:{hp:1600}});
const XA_PAL=new Set(['arcata','capsula','esa','ziggurat']);           // edifici che prendono i colori del quartiere (nella chiave dell'immagine in cache)
const XA_OMBRA=new Set(['arcata','capsula','esa','relitto']);          // si disegnano l'ombra da soli (la sagoma non è un rettangolo né un cerchio)
const alCol=()=>({1:['#c9ced4','#8b929b','#ffb02e','#9fe4ff'],5:['#c08a64','#7a4c34','#ffcf6a','#ffe2a8'],6:['#6f8098','#35425a','#ffd23f','#7fe8ff'],7:['#7fb0b4','#35606a','#ffb04a','#a8fff0'],8:['#c4cad4','#6b7482','#ffc83a','#8fe4ff']}[M.th|0]||['#b8bec6','#6b7482','#ffc83a','#8fe4ff']);   // metallo chiaro, scuro, accento, luce
const XA_PIANETI={
 // schiera ad arco: volta cilindrica a spicchi, fascia del quartiere, oblò (o.pr: i pezzi dell'arco, lato esterno per primo)
 arcata(g,w,h,P,v,o){const c=BPAL[o.pal]||['#8a8e94','#c8ccd2'],[a,b,k,l]=alCol(),Q=o.pr.map(q=>q.vs),L=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],band=(t0,t1,f,dx)=>{g.fillStyle=f;g.beginPath();for(const V of Q){const p=[L(V[0],V[3],t0),L(V[1],V[2],t0),L(V[1],V[2],t1),L(V[0],V[3],t1)];p.forEach((z,i)=>i?g.lineTo(z[0]+(dx||0),z[1]+(dx||0)):g.moveTo(z[0]+(dx||0),z[1]+(dx||0)));g.closePath()}g.fill()};
  band(0,1,'rgba(0,0,0,.35)',4);band(0,1,'#171b22');band(.05,.95,c[0]);band(.16,.84,c[1]);band(.3,.62,'rgba(255,255,255,.22)');band(.38,.5,'rgba(255,255,255,.35)');band(.66,.84,'rgba(0,0,0,.16)');band(.86,.92,k);
  for(const V of Q){const n=Math.max(1,Math.round(Math.hypot(V[0][0]-V[1][0],V[0][1]-V[1][1])/26));xst(g,'rgba(10,14,20,.45)',1.6);for(let i=0;i<=n;i++){const A=L(V[0],V[1],i/n),B=L(V[3],V[2],i/n),p=L(A,B,.05),q=L(A,B,.95);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}
   for(let i=0;i<n;i++){const p=L(L(V[0],V[1],(i+.5)/n),L(V[3],V[2],(i+.5)/n),.72);xc(g,p[0],p[1],4.4,'#141a22');xc(g,p[0],p[1],3,xh(i,v,Math.round(p[0]))<.7?l:'#2c3c48')}}},
 // corridoio pressurizzato a costole, con gli oblò accesi
 tubo(g,w,h){const[a,b,k,l]=alCol(),gr=g.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,xmix(b,'#000000',.25));gr.addColorStop(.35,a);gr.addColorStop(.5,xmix(a,'#ffffff',.35));gr.addColorStop(1,xmix(b,'#000000',.35));g.fillStyle=gr;g.fillRect(-w/2,-h/2,w,h);
  const n=Math.max(1,Math.round(w/16));for(let i=0;i<=n;i++)xr(g,-w/2+i*(w-2.5)/n,-h/2-1,2.5,h+2,xmix(b,'#000000',.15));for(let i=0;i<n;i++)if(i%2==0)xr(g,-w/2+(i+.5)*w/n-2.5,-2,5,4,l)},
 // nastro trasportatore: telaio, gomma, minerale
 nastro(g,w,h,P,v){const[a,b,k]=alCol();xr(g,-w/2,-h/2,w,h,xmix(b,'#000000',.3));xr(g,-w/2,-h/2,w,3,k);xr(g,-w/2,h/2-3,w,3,k);xr(g,-w/2,-h/2+5,w,h-10,'#1c1f24');g.fillStyle='rgba(255,255,255,.12)';for(let x=-w/2+6;x<w/2;x+=9)g.fillRect(x,-h/2+5,2,h-10);
  const C={1:'#9a9a98',5:'#b4643a',6:'#8fd8ff',7:'#c8b070',8:'#9aa2ae'}[M.th|0]||'#999';for(let x=-w/2+8,i=0;x<w/2-5;x+=7,i++)xc(g,x,(xh(i,v,5)-.5)*(h-17),1.8+xh(i,v,6)*2.6,xmix(C,'#000000',xh(i,v,7)*.4))},
 // serra a tunnel: centine, filari verdi sotto il vetro
 serra(g,w,h,P,v){const[a,b]=alCol();xrr(g,-w/2,-h/2,w,h,h*.35,xmix(b,'#000000',.2));g.save();g.beginPath();g.roundRect(-w/2+3,-h/2+3,w-6,h-6,h*.3);g.clip();g.fillStyle='#3a2a1c';g.fillRect(-w/2,-h/2,w,h);const G0=['#4f9a3a','#6fb84a','#8fca4a','#3f8a46'];
  for(let j=0;j<3;j++)for(let x=-w/2+9,i=0;x<w/2-5;x+=8,i++)xc(g,x,-h/2+h*(j+1)/4,2.6+xh(i,j,v)*2.2,xh(i,j,v+9)<.12?['#e84a3a','#ffd23f'][i%2]:G0[(i+j+v)%4]);
  const gr=g.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,'rgba(255,255,255,.1)');gr.addColorStop(.32,'rgba(235,250,255,.5)');gr.addColorStop(.5,'rgba(200,235,255,.12)');gr.addColorStop(1,'rgba(20,40,60,.4)');g.fillStyle=gr;g.fillRect(-w/2,-h/2,w,h);g.restore();
  g.fillStyle=a;const n=Math.max(2,Math.round(w/30));for(let i=0;i<=n;i++)g.fillRect(-w/2+3+i*(w-8)/n,-h/2,2.4,h)},
 // radiotelescopio: parabola a spicchi, antenna sospesa
 parabola(g,w,h,P,v){const r=w/2,[a,b,k,l]=alCol();xc(g,0,0,r,xmix(b,'#000000',.45));const gr=g.createRadialGradient(r*.3,r*.3,r*.05,0,0,r);gr.addColorStop(0,'#ffffff');gr.addColorStop(.55,a);gr.addColorStop(1,xmix(b,'#000000',.1));g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.95,0,TAU);g.fill();
  xst(g,'rgba(20,26,34,.28)',1.3);for(let i=0;i<24;i++){const t=i*TAU/24;g.beginPath();g.moveTo(Math.cos(t)*r*.12,Math.sin(t)*r*.12);g.lineTo(Math.cos(t)*r*.95,Math.sin(t)*r*.95);g.stroke()}for(const q of[.3,.5,.7,.86]){g.beginPath();g.arc(0,0,r*q,0,TAU);g.stroke()}
  xst(g,'rgba(0,0,0,.35)',3);for(let i=0;i<3;i++){const t=i*TAU/3+.4;g.beginPath();g.moveTo(5,7);g.lineTo(Math.cos(t)*r*.97+3,Math.sin(t)*r*.97+4);g.stroke()}xst(g,'#3a4250',3);for(let i=0;i<3;i++){const t=i*TAU/3+.4;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(t)*r*.97,Math.sin(t)*r*.97);g.stroke();xc(g,Math.cos(t)*r*.95,Math.sin(t)*r*.95,r*.045,k)}
  xc(g,0,0,r*.13,'#2a3038');xc(g,0,0,r*.09,a);xc(g,0,0,r*.04,'#ff5a4a')},
 // torre di trivellazione: piattaforma esagonale, traliccio, pozzo incandescente
 trivella(g,w,h,P,v){const r=w/2,[a,b,k,l]=alCol(),hx=(q,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<6;i++)g.lineTo(Math.cos(i*TAU/6)*q,Math.sin(i*TAU/6)*q);g.closePath();g.fill()};hx(r,xmix(b,'#000000',.45));hx(r*.94,b);hx(r*.8,xmix(b,'#000000',.25));
  for(let i=0;i<6;i++){g.save();g.rotate(i*TAU/6+TAU/12);for(let j=-2;j<3;j++){g.fillStyle=j%2?'#15181d':k;g.fillRect(r*.76,j*r*.09-r*.045,r*.06,r*.09)}g.restore();xc(g,Math.cos(i*TAU/6)*r*.82,Math.sin(i*TAU/6)*r*.82,r*.07,a)}
  xGlow(g,0,0,r*.6,l,.8);xc(g,0,0,r*.3,'#0a0e16');xc(g,0,0,r*.2,l);xc(g,0,0,r*.1,'#ffffff');xst(g,k,r*.05);for(let i=0;i<3;i++){const t=i*Math.PI/3;g.beginPath();g.moveTo(Math.cos(t)*r*.8,Math.sin(t)*r*.8);g.lineTo(-Math.cos(t)*r*.8,-Math.sin(t)*r*.8);g.stroke()}g.beginPath();g.arc(0,0,r*.42,0,TAU);g.stroke();g.beginPath();g.arc(0,0,r*.62,0,TAU);g.stroke();xc(g,0,0,r*.12,'#2a3038');xc(g,0,0,r*.06,a)},
 // ala solare tesa nel vuoto
 pannello(g,w,h){const hor=w>=h;g.save();if(!hor)g.rotate(XH);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#0c1626');const n=Math.max(2,Math.round(L/24)),m=Math.max(2,Math.round(S/20));for(let i=0;i<n;i++)for(let j=0;j<m;j++)xr(g,-L/2+2+i*(L-4)/n,-S/2+2+j*(S-4)/m,(L-4)/n-1.5,(S-4)/m-1.5,(i+j)%2?'#1f4a8a':'#2a5ea8');
  g.fillStyle='rgba(200,230,255,.22)';g.beginPath();g.moveTo(-L*.3,-S/2);g.lineTo(-L*.1,-S/2);g.lineTo(-L*.25,S/2);g.lineTo(-L*.45,S/2);g.closePath();g.fill();xr(g,-L/2-6,-3,L+12,6,'#c4cad4');g.strokeStyle='#8a929e';g.lineWidth=2;g.strokeRect(-L/2,-S/2,L,S);g.restore()},
 // ziggurat: cinque gradoni, scalinate sui quattro lati, cella accesa in cima
 ziggurat(g,w,h,P,v,o){const c=BPAL[o.pal]||['#8a5a44','#c98e6a'],[,,k,l]=alCol();for(let i=0;i<5;i++){const q=1-i*.18,x=w*q/2,y=h*q/2;xr(g,-x,-y,2*x,2*y,'rgba(0,0,0,.45)');xr(g,-x,-y,2*x-3,2*y-3,i%2?c[0]:c[1]);xr(g,-x,-y,2*x-3,3,'rgba(255,240,215,.35)');xr(g,-x,-y,3,2*y-3,'rgba(255,240,215,.22)')}
  for(let s=0;s<4;s++){g.save();g.rotate(s*XH);const R0=(s%2?w:h)/2,b=Math.min(w,h)*.07;for(let y=R0*.3;y<R0-2;y+=5){xr(g,-b,y,2*b,5,'rgba(0,0,0,.35)');xr(g,-b,y,2*b,3,'rgba(255,235,205,.5)')}g.restore()}
  const z=Math.min(w,h)*.085;xGlow(g,0,0,z*3,k,.75);xr(g,-z,-z,2*z,2*z,'#3a1e14');xr(g,-z*.6,-z*.6,1.2*z,1.2*z,k)},
 obelisco(g,w,h){const[a,b,k]=alCol();xr(g,-w/2,-h/2,w,h,xmix(b,'#000000',.3));xr(g,-w*.34,-h*.34,w*.68,h*.68,a);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.moveTo(0,0);g.lineTo(w*.34,-h*.34);g.lineTo(w*.34,h*.34);g.lineTo(-w*.34,h*.34);g.closePath();g.fill();xc(g,0,0,w*.1,k)},
 // geyser imbrigliato: anello con valvole, vapore luminoso
 collettore(g,w,h,P,v){const r=w/2,[a,b,k,l]=alCol();xc(g,0,0,r,xmix(b,'#000000',.4));xc(g,0,0,r*.88,b);for(let i=0;i<8;i++){const t=i*TAU/8;xc(g,Math.cos(t)*r*.76,Math.sin(t)*r*.76,r*.1,i%2?k:a)}xc(g,0,0,r*.56,'#0a1220');xGlow(g,0,0,r*.7,l,.95);xc(g,0,0,r*.2,'#ffffff');xst(g,a,2.5);g.beginPath();g.arc(0,0,r*.56,0,TAU);g.stroke()},
 // nucleo di calore dell'alveare
 nucleo(g,w,h,P,v){const r=w/2,[a,b]=alCol();xc(g,0,0,r,'#1a202c');xc(g,0,0,r*.86,b);xGlow(g,0,0,r*.95,'#ff7a2a',.95);xc(g,0,0,r*.45,'#ffb04a');xc(g,0,0,r*.25,'#fff0c8');xst(g,'#2a3242',3);for(let i=0;i<6;i++){const t=i*TAU/6;g.beginPath();g.moveTo(Math.cos(t)*r*.3,Math.sin(t)*r*.3);g.lineTo(Math.cos(t)*r*.9,Math.sin(t)*r*.9);g.stroke()}},
 // modulo abitativo a capsula: scafo cilindrico, fascia del quartiere, oblò
 capsula(g,w,h,P,v,o){const c=BPAL[o.pal]||['#6e7278','#a6aab0'],[a,b,k,l]=alCol();g.save();if(h>w)g.rotate(XH);const L=Math.max(w,h),S=Math.min(w,h),R=S/2;xrr(g,-L/2+4,-S/2+5,L,S,R,'rgba(0,0,0,.33)');xrr(g,-L/2,-S/2,L,S,R,'#20262e');g.save();g.beginPath();g.roundRect(-L/2+2.5,-S/2+2.5,L-5,S-5,R-2);g.clip();
  const gr=g.createLinearGradient(0,-R,0,R);gr.addColorStop(0,c[0]);gr.addColorStop(.35,xmix(a,'#ffffff',.3));gr.addColorStop(.6,a);gr.addColorStop(1,xmix(b,'#000000',.3));g.fillStyle=gr;g.fillRect(-L/2,-R,L,S);g.fillStyle=c[1];g.globalAlpha=.85;g.fillRect(-L/2+R*.9,-R,8,S);g.fillRect(L/2-R*.9-8,-R,8,S);g.globalAlpha=1;
  xst(g,'rgba(0,0,0,.28)',1.2);for(let x=-L/2+R+16;x<L/2-R-8;x+=22){g.beginPath();g.moveTo(x,-R);g.lineTo(x,R);g.stroke()}g.restore();const n=Math.max(1,Math.floor((L-S)/24));for(let i=0;i<n;i++){const x=-L/2+R+(i+.5)*(L-S)/n;xrr(g,x-5,-R*.42,10,7,3,'#12202c');xrr(g,x-4,-R*.42+1,8,5,2,(i+v)%3?l:'#2a4454')}
  xrr(g,-9,R*.15,18,R*.45,3,'rgba(20,26,34,.5)');if(v%2)xc(g,L/2-R,0,R*.3,k);else{xst(g,'#2a3038',1.6);g.beginPath();g.arc(-L/2+R,0,R*.34,0,TAU);g.stroke();xc(g,-L/2+R,0,R*.1,'#ff5a4a')}g.restore()},
 // modulo esagonale: tetto a spicchi, finestra centrale
 esa(g,w,h,P,v,o){const c=BPAL[o.pal]||['#3a4250','#5c687a'],[a,b,k,l]=alCol(),R=Math.min(w/2,h/1.732),H=(q,f,dx,dy)=>{g.fillStyle=f;g.beginPath();for(let i=0;i<6;i++)g.lineTo(Math.cos(i*TAU/6)*q+(dx||0),Math.sin(i*TAU/6)*q+(dy||0));g.closePath();g.fill()};H(R,'rgba(0,0,0,.33)',3,4);H(R,'#12161e');H(R*.94,c[0]);
  for(let i=0;i<6;i++){g.fillStyle=['rgba(255,255,255,.02)','rgba(0,0,0,.28)','rgba(0,0,0,.36)','rgba(0,0,0,.12)','rgba(255,255,255,.2)','rgba(255,255,255,.13)'][(i+1)%6];g.beginPath();g.moveTo(0,0);for(const j of[i,i+1])g.lineTo(Math.cos(j*TAU/6)*R*.94,Math.sin(j*TAU/6)*R*.94);g.closePath();g.fill()}
  H(R*.6,'#141a24');H(R*.54,c[1]);if(v<2){xGlow(g,0,0,R*.5,l,.8);H(R*.28,l)}else if(v==2){xc(g,0,0,R*.32,'#222a36');xst(g,a,2);for(let i=0;i<3;i++){const t=i*Math.PI/3;g.beginPath();g.moveTo(Math.cos(t)*R*.3,Math.sin(t)*R*.3);g.lineTo(-Math.cos(t)*R*.3,-Math.sin(t)*R*.3);g.stroke()}}else{H(R*.3,k);H(R*.2,'#141a24')}},
 // relitto: scafo arrugginito e spezzato, incrostato di coralli
 relitto(g,w,h,P,v){const L=w/2,S=h/2,hull=(dx,dy)=>{g.beginPath();g.moveTo(L+dx,dy);g.quadraticCurveTo(L*.7+dx,-S+dy,L*.35+dx,-S+dy);g.lineTo(-L*.9+dx,-S*.86+dy);g.lineTo(-L+dx,-S*.4+dy);g.lineTo(-L*.96+dx,S*.8+dy);g.lineTo(L*.35+dx,S+dy);g.quadraticCurveTo(L*.7+dx,S+dy,L+dx,dy);g.closePath()};
  hull(5,7);g.fillStyle='rgba(0,0,0,.35)';g.fill();hull(0,0);g.fillStyle='#5a3a28';g.fill();g.save();hull(0,0);g.clip();for(let i=0;i<46;i++)xc(g,(xh(i,v,1)-.5)*w,(xh(i,v,2)-.5)*h,4+xh(i,v,3)*14,['rgba(140,84,44,.5)','rgba(40,26,20,.4)','rgba(96,120,96,.35)'][i%3]);
  xst(g,'rgba(20,12,8,.5)',1.5);for(let x=-L+14;x<L;x+=20){g.beginPath();g.moveTo(x,-S);g.lineTo(x,S);g.stroke()}for(const x of[-L*.45,L*.05,L*.4]){xr(g,x-L*.11,-S*.5,L*.22,S,'#120d0a');xst(g,'#7a5438',2.5);for(let k=0;k<4;k++){g.beginPath();g.moveTo(x-L*.11+k*L*.073,-S*.5);g.lineTo(x-L*.11+k*L*.073,S*.5);g.stroke()}}
  g.fillStyle='#0c2a30';g.beginPath();g.moveTo(-L*.24,-S);g.lineTo(-L*.14,-S*.2);g.lineTo(-L*.2,S*.3);g.lineTo(-L*.12,S);g.lineTo(-L*.18,S);g.lineTo(-L*.27,S*.2);g.lineTo(-L*.2,-S*.3);g.lineTo(-L*.3,-S);g.closePath();g.fill();g.restore();
  xrr(g,-L*.86,-S*.45,L*.24,S*.9,4,'#8a6a4a');xrr(g,-L*.82,-S*.3,L*.12,S*.6,3,'#33221a');seaWreckCorals(g,w,h,k=>xh(k,v,4307),x=>{const t=x/L;return[0,S*(t>.35?Math.sqrt(Math.max(0,1-((t-.35)/.65)**1.6)):.9)]})}};   // colonie di corallo come sugli scogli (AGmapX.js)
