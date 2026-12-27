'use strict';
/* AIRGRUNT · AGart.js — CATALOGO DEI DISEGNI. Qui c'è solo "come è fatta" ogni cosa: nessuna regola di gioco, nessuna generazione.
   Per cambiare l'aspetto di qualcosa si modifica solo questo file.
   1) utilità di disegno e colori
   2) ostacoli: alberi, rocce, edifici (tetti, dettagli, crepe, neve e pioggia sui tetti), edifici speciali (container, silos, navi...)
   3) veicoli, barche e scene a terra (VEH, SCN, PROPS), usati dall'immagine di sfondo
   4) mech, unità nemiche, navicelle, icone e simboli della missione */
// ===== 1) utilità di disegno =====
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const rgbs=a=>`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`;
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function rrect(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function qp(g,q,k){g.beginPath();   // sagoma di una primitiva, ingrandita di -k (k negativo = bordo esterno)
 if(q.k=='r')g.rect(q.x-q.a+k,q.y-q.b+k,Math.max(1,2*(q.a-k)),Math.max(1,2*(q.b-k)));
 else if(q.k=='c')g.arc(q.x,q.y,Math.max(1,q.a-k),0,TAU);
 else if(q.k=='p'){const r=Math.max(1,q.a-k);for(let i=0;i<q.n;i++){const a=i*TAU/q.n;g.lineTo(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r)}g.closePath()}
 else if(q.k=='g'){q.vs.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}}
function offs(pts,d){const o=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;o.push([pts[i][0]+-dy/l*d,pts[i][1]+dx/l*d])}return o}
function pline(g,pts){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]))}
const CAR_COL=['#c0392b','#2e86c1','#d4ac0d','#bdc3c7','#2c3e50','#e67e22','#8e44ad','#16a085','#ecf0f1','#e84393','#00cec9','#34495e'];
// auto e camion in sosta dello sfondo (stessa firma e stesso ingombro di prima, len × wid): carrozzeria smussata, abitacolo in vetro, linee dei pannelli, fari a barra, a volte una striscia al neon
const BG_NEON=['#3cdcff','#ff3ad8','#7dff8a','#ffb02e'];
const bgNeon=(col,len)=>{let h=len|0;for(let i=1;i<col.length;i++)h=h*31+col.charCodeAt(i)|0;return(h>>>3)%3?null:BG_NEON[(h>>>7)&3]};   // un mezzo su tre ha la striscia luminosa (sempre lo stesso, dal colore e dalla misura)
const bgBox=(l,w,cf,cr)=>[[l,-w+cf],[l,w-cf],[l-cf,w],[-l+cr,w],[-l,w-cr],[-l,-w+cr],[-l+cr,-w],[l-cf,-w]];   // sagoma con il muso (cf) e la coda (cr) smussati
const bgPoly=(g,P,c)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=c;g.fill()};
function car(g,x,y,a,col,len,wid){if(DEC.g===g)decReg(g,'car',x,y,a,col,1,{l:len,w:wid});g.save();g.translate(x,y);g.rotate(a);const l=len/2,w=wid/2,cf=Math.min(3.2,w*.6),cr=Math.min(2,w*.4);
 g.save();g.translate(1.6,2.4);bgPoly(g,bgBox(l,w,cf,cr),'rgba(0,0,0,.3)');g.restore();   // ombra
 bgPoly(g,bgBox(l,w,cf,cr),col);g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.7;g.stroke();
 g.fillStyle=shade(col,.16);g.fillRect(l*.42,-w*.62,l*.42,w*1.24);   // cofano
 g.fillStyle='#16202a';g.beginPath();g.roundRect(-l*.5,-w*.72,l*.86,w*1.44,Math.min(2.4,w*.5));g.fill();   // abitacolo in vetro scuro
 g.fillStyle='rgba(160,215,255,.3)';g.fillRect(l*.18,-w*.6,l*.14,w*1.2);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(-l*.38,-w*.6,l*.36,w*.38);   // parabrezza e riflesso
 g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.5;g.beginPath();g.moveTo(l*.42,-w*.62);g.lineTo(l*.42,w*.62);g.moveTo(-l*.62,-w*.7);g.lineTo(-l*.62,w*.7);g.stroke();   // pannelli
 g.fillStyle='#f4f0d8';g.fillRect(l-1.1,-w+cf*.5,1.1,w*2-cf);g.fillStyle='#ff4a3a';g.fillRect(-l,-w+cr,1,1.6);g.fillRect(-l,w-cr-1.6,1,1.6);   // faro a barra, luci di coda
 const n=bgNeon(col,len);if(n){g.fillStyle=n;g.globalAlpha=.85;g.fillRect(-l*.7,-w-.2,l*1.3,.7);g.fillRect(-l*.7,w-.5,l*1.3,.7);g.globalAlpha=1}
 g.restore()}
function truck(g,x,y,a,col,len,wid){if(DEC.g===g)decReg(g,'truck',x,y,a,col,1,{l:len,w:wid});g.save();g.translate(x,y);g.rotate(a);const l=len/2,w=wid/2,cx=l*.42;
 g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-l+2,-w+3,len,wid);
 g.fillStyle='#2a2d31';g.fillRect(-l,-w+.6,len,wid-1.2);   // telaio
 g.fillStyle=col;g.fillRect(-l,-w,l+cx-1.2,wid);g.fillStyle='rgba(0,0,0,.22)';for(let k=-l+2.4;k<cx-2;k+=2.6)g.fillRect(k,-w,.8,wid);   // cassone nervato
 g.fillStyle=shade(col,.2);g.fillRect(-l,-1,l+cx-1.2,2);
 bgPoly(g,[[l,-w+2.2],[l,w-2.2],[l-2.2,w],[cx,w],[cx,-w],[l-2.2,-w]],'#d8dde3');g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.6;g.stroke();   // cabina smussata
 g.fillStyle='#16202a';g.fillRect(l-3.6,-w+1.6,1.6,wid-3.2);g.fillStyle='#f4f0d8';g.fillRect(l-.9,-w+2,.9,wid-4);g.fillStyle='#ffb02e';g.fillRect(cx+1,-.7,1.4,1.4);   // parabrezza, fari, luce sul tetto
 g.restore()}
const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()};
function bpath(g,b,k){const n=b.a.length,P2=b.a.map((r,i)=>{const t=i/n*TAU;return[b.x+Math.cos(t)*r*k,b.y+Math.sin(t)*r*k]});
 g.beginPath();g.moveTo((P2[n-1][0]+P2[0][0])/2,(P2[n-1][1]+P2[0][1])/2);
 for(let i=0;i<n;i++){const a=P2[i],c=P2[(i+1)%n];g.quadraticCurveTo(a[0],a[1],(a[0]+c[0])/2,(a[1]+c[1])/2)}g.closePath()}
const hit=(bb,x0,y0,x1,y1)=>bb[0]<x1&&bb[2]>x0&&bb[1]<y1&&bb[3]>y0;

// ===== 2) ostacoli =====
// ===== ostacoli (dinamici) =====
function qpath(g,q,k){g.beginPath();qAdd(g,q,k)}
function qAdd(g,q,k){   // aggiunge la forma al percorso corrente (per ritagliare più corpi insieme)
 if(q.k=='r')g.rect(q.x-q.a+k,q.y-q.b+k,Math.max(1,2*(q.a-k)),Math.max(1,2*(q.b-k)));
 else if(q.k=='c'){const r=Math.max(1,q.a-k);g.moveTo(q.x+r,q.y);g.arc(q.x,q.y,r,0,TAU)}
 else if(q.k=='p'){const r=Math.max(1,q.a-k);for(let i=0;i<q.n;i++){const a=i*TAU/q.n;(i?g.lineTo:g.moveTo).call(g,q.x+Math.cos(a)*r,q.y+Math.sin(a)*r)}g.closePath()}
 else{const V=k&&q.k=='g'?qInset(q,k):q.vs;V.forEach((v,i)=>(i?g.lineTo:g.moveTo).call(g,v[0],v[1]));g.closePath()}}
// poligono convesso rientrato di k (lati spostati verso l'interno e incrociati), in cache sulla primitiva: cornice del tetto anche per le forme poligonali
function qInset(q,k){if(q._ik===k)return q._iv;const P=q.vs,n=P.length,L=q.pl.map(p=>[p[0],p[1],p[2]-k]),o=[];
 for(let i=0;i<n;i++){const a=L[(i+n-1)%n],b=L[i],d=a[0]*b[1]-a[1]*b[0];if(Math.abs(d)<1e-6){o.push(P[i]);continue}o.push([(a[2]*b[1]-a[1]*b[2])/d,(a[0]*b[2]-a[2]*b[0])/d])}
 let cx=0,cy=0;for(const p of P){cx+=p[0]/n;cy+=p[1]/n}const ok=o.every((p,i)=>(p[0]-cx)*(P[i][0]-cx)+(p[1]-cy)*(P[i][1]-cy)>0&&Math.hypot(p[0]-cx,p[1]-cy)<Math.hypot(P[i][0]-cx,P[i][1]-cy));
 q._ik=k;q._iv=ok?o:P;return q._iv}
const TH=[100,120,145],TCOL={};
function treeCols(tn,f){const k=tn*11+Math.round(f*10);let c=TCOL[k];if(!c){const h=TH[tn|0],s=30+30*f,l=18+10*f;
  c={base:`hsl(${h},${s}%,${l-6}%)`,tuft:[0,1,2,3,4].map(i=>`hsl(${h+(i%2?8:-6)},${s}%,${l+2+i*2.2}%)`),hi:`hsla(${h+12},${s}%,${l+22}%,.55)`};TCOL[k]=c}return c}
// ===== alberi: ogni combinazione (specie, tinta, danno, variante) si disegna UNA volta su un'immagine e poi si copia =====
// L'immagine è fatta per un albero di raggio TREE_R e si scala sul raggio vero: un drawImage al posto di 6-25 forme per albero a ogni fotogramma.
const TREE_R=24,TREE_SP=new Map(),TREE_VAR=4;
// disegno vero e proprio di un albero (specie base) sul contesto c
function drawTreeRaw(c,o,f){const cl=treeCols(o.tn,f),r=o.r,x=o.x,y=o.y,cc=(x,y,rr)=>{c.beginPath();c.arc(x,y,rr,0,TAU);c.fill()};
 let k=(o.id+1)*2654435761>>>0;const rn=()=>{k=(k*1664525+1013904223)>>>0;return k/4294967296};
 // chioma a lobi: il bordo è fatto di tanti ciuffi (sagoma irregolare, non un cerchio)
 const N=11,L=[];for(let i=0;i<N;i++){const a=i/N*TAU+rn()*.4;L.push([a,r*(.72+rn()*.12),r*(.3+rn()*.1)])}
 c.fillStyle='rgba(0,0,0,.22)';for(const[a,d,br]of L)cc(x+r*.35+Math.cos(a)*d,y+r*.45+Math.sin(a)*d,br);cc(x+r*.35,y+r*.45,r*.8);   // ombra con la stessa sagoma
 c.fillStyle=cl.base;for(const[a,d,br]of L)cc(x+Math.cos(a)*d,y+Math.sin(a)*d,br);cc(x,y,r*.82);
 c.strokeStyle='rgba(40,28,14,.55)';c.lineCap='round';for(let i=0;i<5;i++){const a=rn()*TAU;c.lineWidth=r*.05;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62);c.stroke()}   // rami che si intravedono tra i ciuffi
 for(let layer=0;layer<3;layer++){const n=[7,6,4][layer],R0=[.55,.38,.2][layer],sz=[.3,.26,.2][layer];   // tre strati di ciuffi, dal basso (scuri) all'alto (chiari)
  for(let i=0;i<n;i++){const a=rn()*TAU,d=r*R0*(.6+rn()*.5),br=r*sz*(.85+rn()*.35),px=x+Math.cos(a)*d-r*.05*layer,py=y+Math.sin(a)*d-r*.06*layer;
   c.fillStyle=cl.tuft[Math.min(4,layer*2+(i%2))];cc(px,py,br);c.fillStyle='rgba(255,255,255,.1)';cc(px-br*.3,py-br*.32,br*.45);c.fillStyle='rgba(0,0,0,.12)';cc(px+br*.35,py+br*.4,br*.3)}}
 c.fillStyle='rgba(0,0,0,.14)';for(let i=0;i<8;i++){const a=rn()*TAU,d=r*(.25+rn()*.6);cc(x+Math.cos(a)*d,y+Math.sin(a)*d,r*.03)}   // buchi tra le foglie
 c.fillStyle=cl.hi;for(let i=0;i<9;i++){const a=rn()*TAU,d=r*(.1+rn()*.6);cc(x-r*.18+Math.cos(a)*d*.8,y-r*.2+Math.sin(a)*d*.8,r*.04)}cc(x-r*.28,y-r*.3,r*.16)}   // foglie illuminate
// immagine in cache: margine per l'ombra (in basso a destra) e per le fronde delle palme; risoluzione più alta con la qualità alta
function treeSprite(kd,tn,fq,vr){const ex=typeof thExt==='function'&&M?thExt():'',dk=duskDraw(),key=kd+'|'+tn+'|'+fq+'|'+vr+'|'+ex+(dk?'|c':'');let s=TREE_SP.get(key);if(s)return s;   // ex: tema esterno (cristalli di Tritone, alghe e coralli del fondale: XTREE in AGmapX.js)
 const q=G.q>=2?3:2,M0=TREE_R*(ex==='nep'?1.1*XNEP_K:1.5),side=Math.ceil(M0*2*q),cv=document.createElement('canvas');cv.width=cv.height=side;const c=cv.getContext('2d');c.scale(q,q);
 const o={x:M0,y:M0,r:TREE_R,tn,kd,id:vr*7919+tn*31};if(ex&&typeof XTREE!=='undefined'&&XTREE[ex])XTREE[ex](c,o,fq);   // cristalli, alghe e coralli: il danno lo disegnano da sé (meno punte)
 else{if(kd&&typeof natTree==='function')natTree(o,fq,1,c);else drawTreeRaw(c,o,fq);if(fq<1)treeBites(c,o,fq)}   // alberi: perdono pezzi di chioma col danno
 if(dk&&ex!=='nep')duskTint(cv,ex==='sea'?[.58,.67,.81]:null);   // i cristalli di Tritone fanno luce: niente ombra della notte · fondale: alghe e coralli più chiari
 s={cv,o:M0,w:M0*2};TREE_SP.set(key,s);return s}
// albero danneggiato: perde pezzi di chioma man mano che si accumula il danno (come i cristalli di Tritone perdono punte) e sotto si vedono i rami spogli.
// Lavora solo sull'immagine in cache dello stato di danno (5 stati: 100, 75, 50, 25, ~0%): a ogni fotogramma resta un drawImage, come prima.
// I "morsi" sono sempre gli stessi per lo stesso albero e si sommano: al 75% ne manca uno, al 50% due, e così via.
function treeBites(c,o,f){const n=Math.round((1-f)*4);if(n<1)return;const x=o.x,y=o.y,r=o.r,H=k=>hs(o.id|0,k,733),a0=H(1)*TAU,A=[],
  bare=o.kd&&typeof TK!=='undefined'&&(o.kd==TK.burnt||o.kd==TK.dead);   // alberi secchi o bruciati: niente rami da mostrare sotto
 c.save();c.globalCompositeOperation='destination-out';
 for(let i=0;i<n;i++){const a=a0+i*TAU*.29+H(i+2)*.9,d=r*(.66+H(i+6)*.14),br=r*(.46+H(i+10)*.14);A.push(a);c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,br,0,TAU);c.fill();   // morso nella chioma (e nella sua ombra)
  for(let j=0;j<3;j++){const b=a+(H(i*3+j+20)-.5)*1.4,dd=d-br*(.1+H(i*3+j+30)*.5);c.beginPath();c.arc(x+Math.cos(b)*dd,y+Math.sin(b)*dd,r*(.07+H(i*3+j+40)*.09),0,TAU);c.fill()}}   // schegge attorno al morso: bordo irregolare
 if(!bare){c.globalCompositeOperation='destination-over';c.lineCap='round';c.strokeStyle='#4a3420';   // rami spogli: si vedono solo dove manca la chioma
  for(const a of A){c.lineWidth=r*.1;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95);c.stroke();
   c.lineWidth=r*.05;c.beginPath();c.moveTo(x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.5);c.lineTo(x+Math.cos(a+.45)*r*.88,y+Math.sin(a+.45)*r*.88);c.stroke();
   c.beginPath();c.moveTo(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62);c.lineTo(x+Math.cos(a-.4)*r*.9,y+Math.sin(a-.4)*r*.9);c.stroke()}}
 c.restore()}
function drawTree(o,f,lod){const fq=Math.round(clamp(f,0,1)*4)/4,s=treeSprite(o.kd|0,o.tn|0,fq,(o.id|0)%TREE_VAR),k=o.r/TREE_R;
 ctx.drawImage(s.cv,o.x-s.o*k,o.y-s.o*k,s.w*k,s.w*k)}
function drawRock(o,lod){if(o.nd&&typeof NAT_DRAW!=='undefined'&&NAT_DRAW[o.nd]){NAT_DRAW[o.nd](o,lod);return}
 if(lod>=1&&typeof seaReef==='function'&&seaReefOn(o)){seaReef(o);return}   // fondale: i grandi massi diventano barriera corallina (AGmapX.js)   // tronchi, torrette, menhir, colonne, ruderi, relitti, totem (AGnature.js)
 const q=o.pr[0],v=q.vs,dk=duskDraw(),F=dk?(typeof thExt==='function'&&thExt()==='sea'?(o._dfs||(o._dfs=rockFaces(o).map(c=>duskCol(c,.7)))):duskRock(o)):rockFaces(o);   // fondale: rocce meno scure
 ctx.save();ctx.translate(o.x,o.y);
 ctx.save();ctx.translate(6,8);ctx.fillStyle='rgba(0,0,0,.3)';qpath(ctx,q,0);ctx.fill();ctx.restore();
 if(lod<1){ctx.fillStyle=F[F.length-1];qpath(ctx,q,0);ctx.fill()}   // colore base della roccia (rockFaces)
 else{for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];ctx.fillStyle=F[i];ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.closePath();ctx.fill()}
  ctx.save();qpath(ctx,q,0);ctx.clip();const R=o.r||20;let k=(((o.x*7.13+o.y*13.7)|0)+7)*2654435761>>>0;const rn=()=>{k=(k*1664525+1013904223)>>>0;return k/4294967296};
  for(let i=0;i<26;i++){const a=rn()*TAU,d=rn()*R*.85;ctx.fillStyle=i%3?'rgba(0,0,0,.16)':'rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(Math.cos(a)*d,Math.sin(a)*d,.6+rn()*1.1,0,TAU);ctx.fill()}   // screziature
  ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=.8;ctx.lineCap='round';for(let i=0;i<3;i++){let a=rn()*TAU,px=Math.cos(a)*R*.85,py=Math.sin(a)*R*.85;ctx.beginPath();ctx.moveTo(px,py);for(let j=0;j<4;j++){px+=(-px*.28)+(rn()-.5)*R*.22;py+=(-py*.28)+(rn()-.5)*R*.22;ctx.lineTo(px,py)}ctx.stroke()}   // crepe
  const ex=typeof thExt==='function'?thExt():'';if(!ex&&!dk){for(let i=0;i<3;i++){const a=rn()*TAU,d=R*(.3+rn()*.5);ctx.fillStyle='rgba(84,120,52,.5)';for(let j=0;j<5;j++){ctx.beginPath();ctx.arc(Math.cos(a)*d+(rn()-.5)*R*.25,Math.sin(a)*d+(rn()-.5)*R*.25,R*(.05+rn()*.06),0,TAU);ctx.fill()}}}   // muschio (solo sulla Terra)
  ctx.restore();
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=1.5;ctx.lineJoin='miter';qpath(ctx,q,0);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.13)';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],nx=b[1]-a[1],ny=-(b[0]-a[0]);if(nx+ny<0){ctx.moveTo(a[0]*.94,a[1]*.94);ctx.lineTo(b[0]*.94,b[1]*.94)}}ctx.stroke()}   // luce sugli spigoli rivolti in alto a sinistra
 ctx.restore()}
// ===== rocce e oggetti naturali (tronchi, torrette, ruderi, relitti…) come IMMAGINI PRONTE: prima si ridisegnavano a ogni fotogramma =====
// una per oggetto (si rifà se cambia il crepuscolo), al massimo due nuove per fotogramma, memoria limitata (le meno usate si buttano) · visuale lontana: disegno semplice dal vivo
const RKS={L:new Map(),px:0,n:0,fr:-1,max:[7e6,9e6,12e6]};
function rockMake(o){const S=[1.25,1.5,2][clamp(G.q,0,2)],R=Math.max(o.r||20,(o.L||0)/2+(o.W||0),(o.w||0)/2,(o.h||0)/2,26)+22,sz=Math.ceil(2*R*S),cv=document.createElement('canvas');cv.width=cv.height=sz;
 const g=cv.getContext('2d'),keep=ctx;g.setTransform(S,0,0,S,R*S-o.x*S,R*S-o.y*S);ctx=g;try{drawRock(o,1);if(o.nd&&duskDraw())duskVeil(o)}finally{ctx=keep}   // quadrato attorno all'oggetto (niente ritaglio: leggere i pixel costerebbe troppo in partita)
 return{cv,x:-R,y:-R,w:2*R,h:2*R,px:sz*sz,dk:duskDraw()}}
function rockGet(o){if(RKS.fr!==DSB.fr){RKS.fr=DSB.fr;RKS.n=0}let s=RKS.L.get(o);if(s&&s.dk!==duskDraw()){RKS.L.delete(o);RKS.px-=s.px;if(s.cv)s.cv.width=0;s=null}
 if(s){s.fr=DSB.fr;RKS.L.delete(o);RKS.L.set(o,s);return s}if(RKS.n>=2)return null;const mx=RKS.max[clamp(G.q,0,2)];
 if(RKS.px>mx){const v=RKS.L.values().next().value;if(v&&v.fr>=DSB.fr-1)return null}   // memoria piena di rocce tutte a schermo: niente immagini nuove (altrimenti si butterebbero e rifarebbero a ogni fotogramma)
 RKS.n+=o.scog?2:1;s=rockMake(o);s.fr=DSB.fr;RKS.L.set(o,s);RKS.px+=s.px;
 for(const[k,v]of RKS.L){if(RKS.px<=mx||v.fr>=DSB.fr-1)break;RKS.L.delete(k);RKS.px-=v.px;if(v.cv)v.cv.width=0}return s}
function rockReset(){for(const v of RKS.L.values())if(v.cv)v.cv.width=0;RKS.L=new Map();RKS.px=0}
const DECO=(ctx2,type,hw,hh)=>{const c=ctx2;
 switch(type){
  case 0:c.fillStyle='#2b332c';c.strokeStyle='#f3c67a';c.lineWidth=1.5;c.beginPath();c.arc(0,0,Math.min(hw,hh)*.6,0,TAU);c.fill();c.stroke();c.fillStyle='#f3c67a';c.fillRect(-8,-2,16,4);c.fillRect(-2,-8,4,16);break;
  case 1:c.fillStyle='#222';c.strokeStyle='#777';c.lineWidth=1;c.fillRect(-12,-8,10,14);c.strokeRect(-12,-8,10,14);c.fillRect(2,-4,12,10);c.strokeRect(2,-4,12,10);break;
  case 2:c.strokeStyle='#995533';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(-hw*.5,-4);c.lineTo(hw*.5,-4);c.moveTo(-hw*.5,4);c.lineTo(hw*.5,4);c.stroke();break;
  case 3:c.fillStyle='#3a6073';c.strokeStyle='#111';c.lineWidth=1.5;c.beginPath();c.arc(0,0,Math.min(hw,hh)*.45,0,TAU);c.fill();c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(-2,-2,3,0,TAU);c.fill();break;
  case 4:c.fillStyle='#1c2833';c.strokeStyle='#5dade2';c.lineWidth=1;c.fillRect(-14,-10,28,20);c.strokeRect(-14,-10,28,20);c.beginPath();c.moveTo(-14,0);c.lineTo(14,0);c.stroke();break;
  case 5:c.fillStyle='#7f8c8d';c.strokeStyle='#2c3e50';c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,12,18,0,0,TAU);c.fill();c.stroke();c.fillStyle='#bdc3c7';c.beginPath();c.ellipse(0,-3,9,14,0,0,TAU);c.fill();break;
  case 6:c.fillStyle='#111';c.fillRect(-2,-18,4,36);c.strokeStyle='#e74c3c';c.lineWidth=1.5;c.beginPath();c.moveTo(-8,-12);c.lineTo(8,-8);c.moveTo(-8,4);c.lineTo(8,8);c.stroke();break;
  case 7:c.fillStyle='#85c1e9';c.strokeStyle='#2471a3';c.lineWidth=1.5;c.fillRect(-15,-12,30,24);c.strokeRect(-15,-12,30,24);c.strokeStyle='#d4efdf';c.lineWidth=1;c.beginPath();c.moveTo(-15,0);c.lineTo(15,0);c.moveTo(0,-12);c.lineTo(0,12);c.stroke();break;
  case 8:c.fillStyle='#39423a';c.strokeStyle='#000';c.lineWidth=1.5;c.fillRect(-hw*.4,-hh*.4,hw*.8,hh*.5);c.strokeRect(-hw*.4,-hh*.4,hw*.8,hh*.5);break;
  case 9:c.strokeStyle='#d35400';c.lineWidth=2;c.beginPath();c.arc(0,0,12,0,TAU);c.arc(0,0,6,0,TAU);c.stroke();break;
  case 10:c.fillStyle='#2c3e50';c.strokeStyle='#e67e22';c.lineWidth=1.5;c.beginPath();c.arc(0,0,10,0,TAU);c.fill();c.stroke();c.fillStyle='#e74c3c';c.fillRect(4,-2,8,4);break}};
function roof(q,style){ // stile del tetto di un rettangolo: 1 a due falde, 2 a shed, 3 a padiglione
 const a=q.a,b=q.b,x=q.x,y=q.y,long=a>=b;ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=2;ctx.beginPath();
 if(style==1){ctx.fillStyle='rgba(0,0,0,.13)';if(long){ctx.fillRect(x-a+4,y,2*a-8,b-4);ctx.moveTo(x-a+4,y);ctx.lineTo(x+a-4,y)}else{ctx.fillRect(x,y-b+4,a-4,2*b-8);ctx.moveTo(x,y-b+4);ctx.lineTo(x,y+b-4)}}
 else if(style==2){ctx.strokeStyle='rgba(0,0,0,.16)';ctx.lineWidth=3;if(long)for(let u=x-a+16;u<x+a-8;u+=16){ctx.moveTo(u,y-b+4);ctx.lineTo(u,y+b-4)}else for(let u=y-b+16;u<y+b-8;u+=16){ctx.moveTo(x-a+4,u);ctx.lineTo(x+a-4,u)}}
 else{const k=Math.min(a,b)*.5;ctx.moveTo(x-a+4,y-b+4);ctx.lineTo(long?x-a+k:x-a+4+k*.2,long?y:y-b+k);ctx.moveTo(x+a-4,y-b+4);ctx.lineTo(long?x+a-k:x+a-4-k*.2,long?y:y-b+k);ctx.moveTo(x-a+4,y+b-4);ctx.lineTo(long?x-a+k:x-a+4+k*.2,long?y:y+b-k);ctx.moveTo(x+a-4,y+b-4);ctx.lineTo(long?x+a-k:x+a-4-k*.2,long?y:y+b-k);if(long){ctx.moveTo(x-a+k,y);ctx.lineTo(x+a-k,y)}}
 ctx.stroke()}
function crack(o,f,hw,hh){if(OBS_CLN)return;ctx.strokeStyle='#151c16';ctx.lineWidth=3.6;ctx.beginPath();
 const line=(x0,y0,x1,y1,st,sd)=>{ctx.moveTo(x0,y0);let k=(o.id+sd)*2654435761>>>0;for(let s=1;s<=st;s++){const t=s/st;k=(k*1664525+1013904223)>>>0;let rx=(k/4294967296-.5)*14;k=(k*1664525+1013904223)>>>0;let ry=(k/4294967296-.5)*14;if(s===st)rx=ry=0;ctx.lineTo(x0+(x1-x0)*t+rx,y0+(y1-y0)*t+ry)}};
 line(0,0,-hw*.5,-hh*.5,5,1);if(f<.6)line(0,0,hw*.5,hh*.5,6,2);if(f<.3)line(-hw*.4,hh*.4,hw*.4,-hh*.4,7,3);ctx.stroke()}

const ACC=['#d98b2b','#3b82f6','#cc0000','#a855f7','#65944d','#f4f1e8'];
// ===== tetti: volume e impianti (dentro l'immagine pronta dell'edificio: in partita non costano nulla) =====
// bldVol: per ogni corpo del tetto, ombra verso i bordi (solo più scuro), filo di luce sul parapetto a nord-ovest e ombra a sud-est, giunzioni della guaina
function bldVol(o){const c=ctx;for(const q of o.pr){const m=q.k=='r'?Math.min(q.a,q.b):q.a||0;if(m<10)continue;c.save();qpath(c,q,4);c.clip();
  if(q.k=='r'){const x0=q.x-q.a+4,y0=q.y-q.b+4,w=2*q.a-8,h=2*q.b-8;
   let G=c.createLinearGradient(x0,0,x0+w,0);G.addColorStop(0,'rgba(0,0,0,.16)');G.addColorStop(.15,'rgba(0,0,0,0)');G.addColorStop(.85,'rgba(0,0,0,0)');G.addColorStop(1,'rgba(0,0,0,.22)');c.fillStyle=G;c.fillRect(x0,y0,w,h);
   G=c.createLinearGradient(0,y0,0,y0+h);G.addColorStop(0,'rgba(0,0,0,.12)');G.addColorStop(.15,'rgba(0,0,0,0)');G.addColorStop(.85,'rgba(0,0,0,0)');G.addColorStop(1,'rgba(0,0,0,.24)');c.fillStyle=G;c.fillRect(x0,y0,w,h);
   if(m>=22){const lg=q.a>=q.b;c.strokeStyle='rgba(0,0,0,.08)';c.lineWidth=1;c.beginPath();for(let u=18;u<(lg?w:h);u+=18){if(lg){c.moveTo(x0+u,y0);c.lineTo(x0+u,y0+h)}else{c.moveTo(x0,y0+u);c.lineTo(x0+w,y0+u)}}c.stroke()}   // giunzioni della guaina
   c.lineWidth=1.6;c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();c.moveTo(x0+1,y0+h-1);c.lineTo(x0+1,y0+1);c.lineTo(x0+w-1,y0+1);c.stroke();   // luce sul parapetto (nord-ovest)
   c.strokeStyle='rgba(0,0,0,.35)';c.beginPath();c.moveTo(x0+w-1,y0+1);c.lineTo(x0+w-1,y0+h-1);c.lineTo(x0+1,y0+h-1);c.stroke()}   // ombra del parapetto (sud-est)
  else{const r=Math.max(q.a||20,20),G=c.createRadialGradient(q.x-r*.3,q.y-r*.3,r*.1,q.x,q.y,r*1.1);G.addColorStop(0,'rgba(255,255,255,.08)');G.addColorStop(.6,'rgba(0,0,0,0)');G.addColorStop(1,'rgba(0,0,0,.25)');c.fillStyle=G;c.fillRect(q.x-r*1.5,q.y-r*1.5,r*3,r*3)}
  c.restore()}}
// bldGear: impianti piccoli in una fascia lungo il bordo interno dei tetti rettangolari (il centro resta a lucernari, pannelli, cartelloni e decori)
function bldGear(o){const c=ctx,sd=o.id|0,an=o.an||[];let n=0;
 const free=(x,y,r)=>an.every(a=>!a||Math.abs(x-a[0])>(a[2]||0)/2+r||Math.abs(y-a[1])>(a[3]||0)/2+r);
 for(const q of o.pr){const k=n++;if(q.k!='r')continue;const a=q.a-4,b=q.b-4,m=Math.min(a,b);if(m<14)continue;const H=j=>hs(k*31+j,sd,977),x0=q.x-a,y0=q.y-b;
  // tubo lungo un lato (con le staffe e l'ombra)
  if(H(1)<.55&&Math.max(a,b)>40){const lg=a>=b,off=7,L0=lg?x0+12:y0+12,L1=lg?x0+2*a-12:y0+2*b-12,side=H(2)<.5?1:-1,p=lg?q.y+side*(b-off):q.x+side*(a-off);
   c.lineCap='round';for(const[cl,w,d]of[['rgba(0,0,0,.35)',3.2,1.5],['#6c737c',2.4,0],['rgba(255,255,255,.25)',.8,-.6]]){c.strokeStyle=cl;c.lineWidth=w;c.beginPath();if(lg){c.moveTo(L0,p+d);c.lineTo(L1,p+d)}else{c.moveTo(p+d,L0);c.lineTo(p+d,L1)}c.stroke()}
   c.fillStyle='#3a3f46';for(let u=L0+10;u<L1;u+=22){if(lg)c.fillRect(u-1,p-2.5,2,5);else c.fillRect(p-2.5,u-1,5,2)}c.lineCap='butt'}
  // scarichi agli angoli
  c.fillStyle='rgba(0,0,0,.55)';for(const[dx,dy]of[[-1,-1],[1,1]])if(H(3+dx)<.7){c.beginPath();c.arc(q.x+dx*(a-5),q.y+dy*(b-5),1.8,0,TAU);c.fill()}
  // sfiati e piccoli condizionatori nella fascia lungo i bordi
  const nn=Math.min(12,2+((a*b)/700|0));for(let j=0;j<nn;j++){const t=H(10+j),e=(H(20+j)*4)|0,u=H(30+j)*2-1;let x,y;
   if(e==0){x=q.x+u*(a-14);y=y0+9}else if(e==1){x=q.x+u*(a-14);y=y0+2*b-9}else if(e==2){x=x0+9;y=q.y+u*(b-14)}else{x=x0+2*a-9;y=q.y+u*(b-14)}
   if(!free(x,y,8))continue;
   if(t<.45){c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x-2.5,y-2,7,7);c.fillStyle='#7c838b';c.fillRect(x-3.5,y-3.5,7,7);c.fillStyle='#2b2f35';for(let r=0;r<3;r++)c.fillRect(x-2.6,y-2.4+r*2,5.2,.9);c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=.6;c.strokeRect(x-3.5,y-3.5,7,7)}   // griglia di sfiato
   else if(t<.75){c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.arc(x+1.5,y+1.5,3.4,0,TAU);c.fill();c.fillStyle='#8a9098';c.beginPath();c.arc(x,y,3.4,0,TAU);c.fill();c.fillStyle='#3a3f46';c.beginPath();c.arc(x,y,1.8,0,TAU);c.fill()}   // torrino di aerazione
   else{c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x-4,y-3,12,9);c.fillStyle='#9aa1a9';c.fillRect(x-6,y-5,12,9);c.strokeStyle='#2c3036';c.lineWidth=.8;c.strokeRect(x-6,y-5,12,9);c.fillStyle='#343a40';c.beginPath();c.arc(x-1.5,y-.5,3,0,TAU);c.fill();c.strokeStyle='#6a7078';c.beginPath();c.moveTo(x-4,y-.5);c.lineTo(x+1,y-.5);c.stroke()}}   // condizionatore
  // torrino della scala (solo tetti grandi): blocco rialzato con ombra, porta e luce
  if(m>=40&&H(40)<.6){const sx=H(41)<.5?x0+16:x0+2*a-30,sy=H(42)<.5?y0+16:y0+2*b-28;if(free(sx+7,sy+6,14)){c.fillStyle='rgba(0,0,0,.4)';c.fillRect(sx+4,sy+5,14,12);c.fillStyle='#5a6068';c.fillRect(sx,sy,14,12);
   c.fillStyle='rgba(255,255,255,.18)';c.fillRect(sx,sy,14,2);c.strokeStyle='#1c1f24';c.lineWidth=1;c.strokeRect(sx,sy,14,12);c.fillStyle='#2a2d33';c.fillRect(sx+4,sy+12,6,2.5);c.fillStyle='#ffd27a';c.fillRect(sx+6,sy+9,2,1.4)}}
  // macchie d'acqua e sporco
  for(let j=0;j<Math.min(4,(a*b)/2500|0);j++){c.fillStyle='rgba(0,0,0,'+(.05+H(60+j)*.06)+')';c.beginPath();c.ellipse(q.x+(H(70+j)-.5)*a*1.6,q.y+(H(80+j)-.5)*b*1.6,6+H(90+j)*12,4+H(95+j)*8,H(99+j)*3,0,TAU);c.fill()}}}
// dettagli in scala: per ogni corpo rettangolare il disegno si fa su un tetto "ridotto" di k volte e poi si ingrandisce di k
// (tetti grandi: impianti, lucernari, pannelli e condizionatori più grandi e meno fitti, non minuscoli) · k = 1 fino a 50 px di semilato
function bldScaled(o,fn){const c=ctx;o.pr.forEach((q,n)=>{const m=q.k=='r'?Math.min(q.a,q.b):0,k=clamp(m/50,1,2.8);
 if(q.k!='r'||k<=1.01){fn({id:(o.id|0)+n*7,pr:[q],an:o.an,rf:n==0?o.rf:0});return}
 c.save();c.translate(q.x,q.y);c.scale(k,k);fn({id:(o.id|0)+n*7,pr:[{k:'r',x:0,y:0,a:q.a/k,b:q.b/k}],an:(o.an||[]).map(a=>a&&[(a[0]-q.x)/k,(a[1]-q.y)/k,(a[2]||0)/k,(a[3]||0)/k]),rf:n==0?o.rf:0});c.restore()})}
// texture del tetto (tegole, lamiera ondulata, ghiaia, tetto verde, piastrelle), spaziatura in scala con l'edificio · dove non ci sono decorazioni, e sui poligoni
// ===== luci della portaerei al crepuscolo (sopra il velo): bordo del ponte, pista angolata con soglia e luci sequenziali, catapulte, isola con i proiettori,
// luci di via, riflessi sull'acqua · i puntini sono rettangoli pieni (un solo colore per gruppo), gli aloni pochi drawImage (duskGlow)
// dal vivo (nel contesto già ruotato della nave): luci sequenziali della pista angolata e lampeggianti agli angoli
function cvLightsLive(c,hw,hh,now){const dot=(x,y,r)=>c.fillRect(x-r,y-r,2*r,2*r),A0=[-hw*.98,0],A1=[hw*.15,-hh*.82],an=Math.atan2(A1[1]-A0[1],A1[0]-A0[0]),L=Math.hypot(A1[0]-A0[0],A1[1]-A0[1]);
 c.save();c.translate(A0[0],A0[1]);c.rotate(an);const sq=(now*.4)%1;c.fillStyle='#fff';for(let k=0;k<4;k++){const x=L*(.1+((sq+k*.25)%1)*.85);duskGlow(x,0,9,'255,255,255',.7);dot(x,0,1.6)}c.restore();
 if((now*1.2)%1<.15)for(const[x,y]of[[hw*.9,-hh*.3],[hw*.9,hh*.3],[-hw*.97,-hh*.85],[-hw*.97,hh*.85]])duskGlow(x,y,10,'255,255,255',.9)}
// immagine notturna: sopra il disegno, il velo del crepuscolo (come duskVeil) e tutte le luci fisse
function cvNight(g,o,hw,hh){g.fillStyle=DSKC.vc||(DSKC.vc='rgba('+duskRel([12,18,36]).map(Math.round)+',.5)');g.beginPath();for(const q of o.pr)duskSub(g,q);g.fill();g.save();g.strokeStyle='#ffc078';g.lineWidth=2;g.lineCap='butt';g.stroke(duskDots(o));g.restore();cvLightsArt(o,hw,hh)}
function cvLightsArt(o,hw,hh){const c=ctx,vs=o.pr[0].vs,D=vs.map(p=>[p[0]>0?p[0]*.97:p[0]*.985,p[1]*.9]),dot=(x,y,r)=>c.fillRect(x-r,y-r,2*r,2*r);
 // riflessi delle luci sull'acqua lungo le murate
 for(let i=0;i<7;i++){const x=-hw*.85+i*hw*.27;duskGlow(x,hh+8,18,'255,214,150',.25);duskGlow(x,-hh-8,18,'255,214,150',.2)}
 // pista angolata: bordi verdi, linea centrale bianca, soglia rossa/verde, luci sequenziali che corrono verso la soglia
 const A0=[-hw*.98,0],A1=[hw*.15,-hh*.82],an=Math.atan2(A1[1]-A0[1],A1[0]-A0[0]),L=Math.hypot(A1[0]-A0[0],A1[1]-A0[1]),Wd=hh*.62;
 c.save();c.beginPath();D.forEach((p,i)=>(i?c.lineTo:c.moveTo).call(c,p[0],p[1]));c.clip();c.translate(A0[0],A0[1]);c.rotate(an);   // dentro il ponte
 c.fillStyle='#5dff8a';for(let x=14;x<L;x+=14){dot(x,-Wd/2,1.3);dot(x,Wd/2,1.3)}
 c.fillStyle='rgba(255,255,255,.9)';for(let x=20;x<L;x+=20)dot(x,0,1.1);
 c.fillStyle='#ff4040';for(let y=-Wd/2;y<=Wd/2;y+=6)dot(4,y,1.4);c.fillStyle='#5dff8a';for(let y=-Wd/2;y<=Wd/2;y+=6)dot(13,y,1.2);   // soglia
 duskGlow(L*.3,-Wd/2-6,10,'255,170,40',.9);c.fillStyle='#ffb028';dot(L*.3,-Wd/2-6,2);   // specchio di atterraggio (la "polpetta")
 for(const x of[L*.16,L*.21,L*.26,L*.31]){c.fillStyle='rgba(255,220,90,.8)';dot(x,-Wd*.44,1);dot(x,Wd*.44,1)}   // cavi d'arresto
 c.restore();
 // catapulte: luci blu lungo il binario, verde in testa
 for(const[y0,x0,x1]of[[hh*.22,hw*.2,hw*.92],[-hh*.08,hw*.12,hw*.9],[-hh*.45,-hw*.2,hw*.35]]){c.fillStyle='#4aa8ff';for(let x=x0+6;x<x1;x+=10)dot(x,y0,1.1);duskGlow(x1,y0,8,'90,255,140',.8);c.fillStyle='#7dff9a';dot(x1,y0,1.6)}
 // linea di sicurezza lungo l'isola: ambra
 c.fillStyle='rgba(255,190,70,.85)';for(let x=-hw*.95;x<hw*.9;x+=16)dot(x,hh*.42,1);
 // isola: finestre accese, proiettori sul ponte, luci dell'albero
 const ix=-hw*.16,iw=hw*.3,iy=hh*.6,ih=hh*.42;c.fillStyle='rgba(120,220,255,.9)';c.fillRect(ix+iw*.88,iy+ih*.24,2.4,ih*.49);for(let k=0;k<6;k++)c.fillRect(ix+iw*(.16+k*.12),iy+ih*.14,iw*.06,1.4);
 for(const px of[ix+iw*.2,ix+iw*.8]){duskGlow(px,iy-hh*.25,hh*.55,'255,236,190',.32)}   // proiettori: pozze di luce sul ponte
 duskGlow(ix+iw*.6,iy-hh*.06,6,'255,60,60',.9);c.fillStyle='#ff4040';dot(ix+iw*.6,iy-hh*.06,1.3);
 // luci di via: rossa a sinistra, verde a dritta, bianca a poppa e in testa d'albero
 duskGlow(hw*.6,-hh*.95,12,'255,60,60',.9);c.fillStyle='#ff4040';dot(hw*.6,-hh*.95,1.8);
 duskGlow(hw*.6,hh*.95,12,'60,255,110',.9);c.fillStyle='#4dff7a';dot(hw*.6,hh*.95,1.8);
 duskGlow(-hw,0,12,'255,255,255',.8);c.fillStyle='#fff';dot(-hw,0,1.6);
}
function bldTex(o){const c=ctx,sd=o.id|0;let n=0;for(const q of o.pr){const i=n++,m=q.k=='r'?Math.min(q.a,q.b):q.a||20;if(o.dec&&q.k!='g')continue;if(m<6)continue;
  const H=j=>hs(i*17+j,sd,433),t=(H(1)*5)|0,k=clamp(m/45,1,2.6),R=q.k=='r'?Math.max(q.a,q.b):Math.max(30,m*1.6);c.save();qpath(c,q,4);c.clip();const cx=q.x||0,cy=q.y||0;
  if(q.k=='g'){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const v of q.vs){x0=Math.min(x0,v[0]);y0=Math.min(y0,v[1]);x1=Math.max(x1,v[0]);y1=Math.max(y1,v[1])}q._bb=[x0,y0,x1,y1]}
  const bb=q._bb||[cx-R,cy-R,cx+R,cy+R],[X0,Y0,X1,Y1]=bb,lg=(X1-X0)>=(Y1-Y0);
  if(t==0){const st=6*k;for(let y=Y0,r=0;y<Y1;y+=st,r++){c.fillStyle='rgba(0,0,0,.16)';c.fillRect(X0,y,X1-X0,1.1*k);c.fillStyle='rgba(255,255,255,.07)';c.fillRect(X0,y+1.1*k,X1-X0,.8*k);
    c.fillStyle='rgba(0,0,0,.12)';for(let x=X0+(r&1?st:0);x<X1;x+=st*2)c.fillRect(x,y,.9*k,st)}}   // tegole a file sfalsate
  else if(t==1){const st=3.4*k;for(let u=(lg?Y0:X0);u<(lg?Y1:X1);u+=st){c.fillStyle='rgba(0,0,0,.18)';if(lg)c.fillRect(X0,u,X1-X0,1.2*k);else c.fillRect(u,Y0,1.2*k,Y1-Y0);c.fillStyle='rgba(255,255,255,.08)';if(lg)c.fillRect(X0,u+1.2*k,X1-X0,.7*k);else c.fillRect(u+1.2*k,Y0,.7*k,Y1-Y0)}}   // lamiera ondulata
  else if(t==2){const N=Math.min(260,((X1-X0)*(Y1-Y0))/(30*k*k)|0);for(let j=0;j<N;j++){c.fillStyle=j&1?'rgba(255,255,255,.12)':'rgba(0,0,0,.18)';const s2=(1.4+H(500+j)*1.4)*k;c.fillRect(X0+H(100+j)*(X1-X0),Y0+H(300+j)*(Y1-Y0),s2,s2)}}   // ghiaia
  else if(t==3){c.fillStyle='rgba(70,120,50,.35)';c.fillRect(X0,Y0,X1-X0,Y1-Y0);for(let j=0;j<Math.min(40,((X1-X0)*(Y1-Y0))/(500*k*k)|0)+4;j++){c.fillStyle=j%3?'rgba(90,150,60,.45)':'rgba(40,80,30,.4)';c.beginPath();c.ellipse(X0+H(600+j)*(X1-X0),Y0+H(700+j)*(Y1-Y0),(3+H(800+j)*5)*k,(2+H(900+j)*4)*k,H(950+j)*3,0,TAU);c.fill()}   // tetto verde
   c.strokeStyle='rgba(120,100,70,.5)';c.lineWidth=1.4*k;c.beginPath();if(lg){c.moveTo(X0,cy);c.lineTo(X1,cy)}else{c.moveTo(cx,Y0);c.lineTo(cx,Y1)}c.stroke()}   // passerella
  else{const st=9*k;c.strokeStyle='rgba(0,0,0,.15)';c.lineWidth=.9*k;c.beginPath();for(let x=X0;x<X1;x+=st){c.moveTo(x,Y0);c.lineTo(x,Y1)}for(let y=Y0;y<Y1;y+=st){c.moveTo(X0,y);c.lineTo(X1,y)}c.stroke();
   for(let x=X0,a=0;x<X1;x+=st,a++)for(let y=Y0,b2=0;y<Y1;y+=st,b2++)if(((a*7+b2*13+sd)%5)==0){c.fillStyle='rgba(0,0,0,.08)';c.fillRect(x,y,st,st)}}   // piastrelle
  c.restore()}}
function bldDetail(o){const sd=o.id|0,c=ctx;let i=0;
 for(const q of o.pr){const n=i++,H=k=>hs(n,sd,k+50),m=Math.min(q.a,q.b);if(q.k=='g'||m<16)continue;
  if(q.k=='r'){const x=q.x,y=q.y,a=q.a,b=q.b,lg=a>=b,A=lg?a:b,B=lg?b:a;let v=(o.rf&&n==0)?-1:(H(1)*7)|0;if(v==6&&m<50)v=0;
   c.lineWidth=2;c.strokeStyle='rgba(0,0,0,.28)';c.strokeRect(x-a+9,y-b+9,2*a-18,2*b-18);c.strokeStyle='rgba(255,255,255,.12)';c.strokeRect(x-a+11,y-b+11,2*a-22,2*b-22);
   if(H(2)<.4){c.fillStyle=ACC[(H(3)*6)|0]+'99';c.fillRect(x-a+4,y-b+4,2*a-8,5)}
   if(v==0){c.fillStyle='rgba(140,200,230,.6)';c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=1;   // lucernari
    for(let u=-A+26;u<A-20;u+=26){const px=lg?x+u:x,py=lg?y:y+u,sw=lg?14:B*.9,sh=lg?B*.9:14;c.fillRect(px-sw/2,py-sh/2,sw,sh);c.strokeRect(px-sw/2,py-sh/2,sw,sh)}}
   else if(v==1){const cw=17,ch=10,cols=Math.min(7,((2*a-26)/cw)|0),rows=Math.min(5,((2*b-26)/ch)|0);   // pannelli solari
    if(cols>0&&rows>0){const ox=x-cols*cw/2,oy=y-rows*ch/2;c.fillStyle='#27466f';c.strokeStyle='#8fb4e0';c.lineWidth=.8;c.beginPath();
     for(let r=0;r<rows;r++)for(let cc=0;cc<cols;cc++)c.rect(ox+cc*cw+1,oy+r*ch+1,cw-3,ch-3);c.fill();c.stroke()}}
   else if(v==2){for(let j=0,nn=2+((H(4)*3)|0);j<nn;j++){const px=x+(H(10+j)-.5)*(2*a-40),py=y+(H(20+j)-.5)*(2*b-40);   // climatizzatori
     c.fillStyle='rgba(0,0,0,.3)';c.fillRect(px-7,py-4,16,12);c.fillStyle='#8d949c';c.fillRect(px-8,py-6,16,12);c.strokeStyle='#2c3036';c.lineWidth=1;c.strokeRect(px-8,py-6,16,12);
     c.fillStyle='#343a40';c.beginPath();c.arc(px,py,4,0,TAU);c.fill();c.beginPath();c.moveTo(px-4,py);c.lineTo(px+4,py);c.moveTo(px,py-4);c.lineTo(px,py+4);c.stroke()}}
   else if(v==3){for(let j=0;j<24;j++){c.fillStyle=j&1?'rgba(255,255,255,.14)':'rgba(0,0,0,.16)';c.fillRect(x+(H(10+j)-.5)*(2*a-24),y+(H(40+j)-.5)*(2*b-24),2.5,2.5)}   // ghiaia + vano scala
    const px=x+(H(5)-.5)*a,py=y+(H(6)-.5)*b;c.fillStyle='rgba(0,0,0,.3)';c.fillRect(px-9,py-5,22,16);c.fillStyle='#767d84';c.fillRect(px-11,py-8,22,16);c.strokeStyle='#2c3036';c.lineWidth=1;c.strokeRect(px-11,py-8,22,16)}
   else if(v==4){c.fillStyle='rgba(70,140,70,.85)';c.fillRect(x-a+14,y-b+14,2*a-28,2*b-28);c.fillStyle='rgba(20,80,25,.3)';   // tetto verde
    for(let j=0;j<6;j++){c.beginPath();c.arc(x+(H(10+j)-.5)*(2*a-40),y+(H(20+j)-.5)*(2*b-40),5+H(30+j)*8,0,TAU);c.fill()}
    c.strokeStyle='#d7c99a';c.lineWidth=4;c.beginPath();if(lg){c.moveTo(x-a+14,y);c.lineTo(x+a-14,y)}else{c.moveTo(x,y-b+14);c.lineTo(x,y+b-14)}c.stroke()}
   else if(v==5){c.lineCap='round';c.strokeStyle='#59616a';c.lineWidth=5;c.beginPath();   // tubi e sfiati
    if(lg){c.moveTo(x-a+20,y-b*.35);c.lineTo(x+a-30,y-b*.35);c.lineTo(x+a-30,y+b*.4);c.moveTo(x-a+20,y+b*.15);c.lineTo(x+a*.2,y+b*.15)}
    else{c.moveTo(x-a*.35,y-b+20);c.lineTo(x-a*.35,y+b-30);c.lineTo(x+a*.4,y+b-30);c.moveTo(x+a*.15,y-b+20);c.lineTo(x+a*.15,y-b*.2)}
    c.stroke();c.lineCap='butt';c.fillStyle='#2b2f34';c.strokeStyle='#8d949c';c.lineWidth=1;
    for(let j=0;j<3;j++){c.beginPath();c.arc(x+(H(10+j)-.5)*a*1.2,y+(H(20+j)-.5)*b*1.2,4,0,TAU);c.fill();c.stroke()}}
   else if(v==6){const r=Math.min(m*.55,34);c.strokeStyle='#e6b422';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();   // eliporto
    c.strokeStyle='#fff';c.lineWidth=3.5;c.beginPath();c.moveTo(x-r*.35,y-r*.45);c.lineTo(x-r*.35,y+r*.45);c.moveTo(x+r*.35,y-r*.45);c.lineTo(x+r*.35,y+r*.45);c.moveTo(x-r*.35,y);c.lineTo(x+r*.35,y);c.stroke()}}
  else if(q.k=='c'){c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=2;for(const f of[.72,.44]){c.beginPath();c.arc(q.x,q.y,q.a*f,0,TAU);c.stroke()}
   c.fillStyle='rgba(255,255,255,.1)';c.beginPath();c.arc(q.x,q.y,q.a*.3,0,TAU);c.fill();
   c.beginPath();for(let j=0;j<8;j++){const t=j*TAU/8;c.moveTo(q.x+Math.cos(t)*q.a*.44,q.y+Math.sin(t)*q.a*.44);c.lineTo(q.x+Math.cos(t)*q.a*.72,q.y+Math.sin(t)*q.a*.72)}c.stroke()}
  else if(q.k=='p'){qpath(c,q,q.a*.5);c.fillStyle='rgba(0,0,0,.16)';c.fill();c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=2;c.stroke();c.fillStyle='#343a40';c.beginPath();c.arc(q.x,q.y,q.a*.12,0,TAU);c.fill()}}}

// riflessi bagnati sui tetti degli edifici: macchie multicolori + beam dai lampioni vicini,
// clippati alla sagoma REALE del tetto (primitive o.pr) così nessuna goccia sborda oltre il bordo.
function pWetBuildingDraw(o,g){const ctx=g;          // disegna sullo sprite g: questo "ctx" locale oscura quello globale
 if(!WX.rain&&!WX.snow)return;                       // <-- neve: entra anche senza lampioni (nessun beam)
 if(o.ty!=='house'||o.sp||o.shape==='pyramid')return;
 const id=(o.id|0)*7919+DC.seed;
 // probabilità: edifici grandi sempre, piccoli ~55% — gli stessi edifici mostrano neve/pioggia
 const big=o.r>=70;
 if(!big && hs(id,0,DC.seed+1200)>0.45)return;
 const nWet=big?2+((hs(id,1,DC.seed+1201)*2)|0):1+((hs(id,1,DC.seed+1201)*2)|0);   // grandi: 2-3, piccoli: 1-2
 ctx.save();
 // CLIP: sagoma reale del tetto, ristretta di 3 px per stare dentro il bordo nero
 ctx.beginPath();
 for(const q of o.pr){
  if(q.k=='r')ctx.rect(q.x-q.a+3,q.y-q.b+3,Math.max(1,2*(q.a-3)),Math.max(1,2*(q.b-3)));
  else if(q.k=='c')ctx.arc(q.x,q.y,Math.max(1,q.a-3),0,TAU);
  else if(q.k==='p'){const r=Math.max(1,q.a-3);for(let i=0;i<q.n;i++){const a=i*TAU/q.n;ctx.lineTo(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r)}ctx.closePath()}
  else if(q.k=='g'){q.vs.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()}
 }
 ctx.clip();

 if(WX.snow){
  // ===== NEVE SUI TETTI: cumuli bianchi OPACHI (source-over), stessa distribuzione deterministica della pioggia =====
  ctx.globalCompositeOperation='source-over';
  for(let i=0;i<nWet;i++){
   const ang=hs(id,i,DC.seed+1202)*TAU;
   const dist=(0.15+hs(id,i+10,DC.seed+1203)*0.35)*o.r;
   const bx=Math.cos(ang)*dist, by=Math.sin(ang)*dist;
   const baseR=Math.min(o.r*0.7,32+hs(id,i+20,DC.seed+1204)*38);
   // 1. corpo del cumulo: gradiente radiale da bianco pieno (centro) ad azzurro trasparente (bordo)
   const gr=ctx.createRadialGradient(bx-baseR*0.15,by-baseR*0.25,baseR*0.08,bx,by,baseR*1.35);
   gr.addColorStop(0,'rgba(255,255,255,.95)');
   gr.addColorStop(0.5,'rgba(248,252,255,.82)');
   gr.addColorStop(0.8,'rgba(218,232,246,.42)');
   gr.addColorStop(1,'rgba(195,220,240,0)');
   ctx.fillStyle=gr;
   ctx.beginPath();ctx.arc(bx,by,baseR*1.4,0,TAU);ctx.fill();
   // 2. ombra azzurrina in basso (luce diffusa dall'alto)
   ctx.fillStyle='rgba(150,185,225,.30)';
   ctx.beginPath();ctx.ellipse(bx+baseR*0.10,by+baseR*0.30,baseR*0.62,baseR*0.28,0,0,TAU);ctx.fill();
   // 3. lucichio bianco in alto-sx (neve fresca)
   ctx.fillStyle='rgba(255,255,255,.85)';
   ctx.beginPath();ctx.ellipse(bx-baseR*0.22,by-baseR*0.28,baseR*0.48,baseR*0.30,0,0,TAU);ctx.fill();
  }
  ctx.restore();
  return;
 }

 // ===== PIOGGIA: macchie colorate + beam dei lampioni (comportamento invariato) =====
 ctx.globalCompositeOperation='lighter';
 // 1. base multicolore (in coordinate locali all'edificio: il transform è già applicato in drawBld)
 for(let i=0;i<nWet;i++){
  const ang=hs(id,i,DC.seed+1202)*TAU;
  const dist=(0.15+hs(id,i+10,DC.seed+1203)*0.35)*o.r;
  const bx=Math.cos(ang)*dist, by=Math.sin(ang)*dist;
  const baseR=Math.min(o.r*0.7,32+hs(id,i+20,DC.seed+1204)*38);
  const c1=(hs(id,i+30,DC.seed+1205)*3)|0;
  const c2=(c1+1+((hs(id,i+40,DC.seed+1206)*2)|0))%3;
  const a1=0.24+hs(id,i+50,DC.seed+1207)*0.18;     // 0.24-0.42
  const gr=ctx.createRadialGradient(bx,by,baseR*0.08,bx,by,baseR*1.35);
  gr.addColorStop(0,`rgba(${LAMP_COL[c1]},${a1.toFixed(3)})`);
  gr.addColorStop(0.35,`rgba(${LAMP_COL[c2]},${(a1*0.85).toFixed(3)})`);
  gr.addColorStop(0.7,`rgba(${LAMP_COL[c1]},${(a1*0.45).toFixed(3)})`);
  gr.addColorStop(1,`rgba(${LAMP_COL[c2]},0)`);
  ctx.fillStyle=gr;
  ctx.beginPath();ctx.arc(bx,by,baseR*1.4,0,TAU);ctx.fill();
 }
 // 2. beam dai lampioni (in coordinate locali), con tetto totale per non bruciare il tetto
 const R=340, BEAM_MAX=0.28;
 const beams=[];let beamTot=0;
 for(const L of DC.LAMPS){
  if(Math.abs(L.x-o.x)>R||Math.abs(L.y-o.y)>R)continue;   // fast-reject box
  const dx=(L.x-o.x)*o.c+(L.y-o.y)*o.s;
  const dy=-(L.x-o.x)*o.s+(L.y-o.y)*o.c;
  const d2=dx*dx+dy*dy;
  if(d2>R*R)continue;
  const d=Math.sqrt(d2)||1;
  const ba=(1-d/R)*0.16;
  if(ba<0.008)continue;
  beams.push({dx,dy,d,ba,col:L.c});
  beamTot+=ba;
 }
 if(beamTot>0){
  const k=beamTot>BEAM_MAX?BEAM_MAX/beamTot:1;
  for(const b of beams){
   const ba=b.ba*k;
    if(ba<0.006)continue;
    const col=LAMP_COL[b.col];
    const bR=Math.min(o.r*0.9,60);
    const grB=ctx.createRadialGradient(b.dx,b.dy,Math.max(1,b.d-bR),b.dx,b.dy,b.d+bR*1.2);
    grB.addColorStop(0,`rgba(${col},${ba.toFixed(3)})`);
    grB.addColorStop(0.55,`rgba(${col},${(ba*0.6).toFixed(3)})`);
    grB.addColorStop(1,`rgba(${col},0)`);
    ctx.fillStyle=grB;
    ctx.beginPath();ctx.arc(b.dx,b.dy,b.d+bR*1.2,0,TAU);ctx.fill();
  }
 }
 ctx.restore();
}

// effetto bagnato/neve dei tetti: calcolato UNA volta per edificio in uno sprite (coordinate locali), poi 1 drawImage per frame
const WET={q:[],S:.6,max:260};
function wetReset(){for(const o of WET.q){if(o._ws)o._ws.width=0;o._ws=undefined}WET.q.length=0}
function wetSprite(o){
 if(o.ty!=='house'||o.sp||o.shape==='pyramid')return null;
 const id=(o.id|0)*7919+DC.seed;
 if(o.r<70&&hs(id,0,DC.seed+1200)>0.45)return null;                 // stessa esclusione di pWetBuildingDraw: su questo edificio non c'è effetto
 const R=Math.ceil(o.r+8),S=WET.S,c=document.createElement('canvas');c.width=c.height=Math.ceil(2*R*S);
 const g=c.getContext('2d');g.setTransform(S,0,0,S,R*S,R*S);        // coordinate locali dell'edificio, origine al centro dello sprite
 pWetBuildingDraw(o,g);o._wr=R;return c}
function pWetBuilding(o){
 if(OBS_CLN||!WX.rain&&!WX.snow)return;
 let s=o._ws;
 if(s===undefined){s=o._ws=wetSprite(o);
  if(s){WET.q.push(o);if(WET.q.length>WET.max){const v=WET.q.shift();if(v._ws)v._ws.width=0;v._ws=undefined}}}   // cache FIFO: memoria limitata
 if(!s)return;
 const R=o._wr;ctx.save();ctx.globalCompositeOperation=WX.snow?'source-over':'lighter';ctx.drawImage(s,-R,-R,2*R,2*R);ctx.restore()}   // pioggia: luce additiva come prima; neve: opaca
function drawBld(o,f,lod){
 ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);
 const hw=o.w/2,hh=o.h/2,pal=BPAL[o.pal||0];

 if(o.shape==='pyramid'){   // piramide a gradoni: ombra, bordo nero e palette come gli altri edifici
  if(!OBS_CLN){ctx.save();ctx.translate(5,7);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(-hw,-hh,o.w,o.h);ctx.restore()}
  const a2=hw*.4,b2=hh*.4,face=(p,sh)=>{ctx.beginPath();p.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fillStyle=pal[1];ctx.fill();ctx.fillStyle=sh;ctx.fill()};
  ctx.lineJoin='round';ctx.fillStyle=pal[0];ctx.fillRect(-hw,-hh,o.w,o.h);
  face([[-hw,-hh],[hw,-hh],[a2,-b2],[-a2,-b2]],'rgba(255,255,255,.14)');   // nord: illuminata
  face([[-hw,-hh],[-a2,-b2],[-a2,b2],[-hw,hh]],'rgba(255,255,255,.05)');   // ovest
  face([[hw,-hh],[hw,hh],[a2,b2],[a2,-b2]],'rgba(0,0,0,.18)');             // est: in ombra
  face([[-hw,hh],[-a2,b2],[a2,b2],[hw,hh]],'rgba(0,0,0,.3)');              // sud: più in ombra
  if(lod>=1){ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=2;ctx.strokeRect(-hw*.7,-hh*.7,hw*1.4,hh*1.4)}   // gradone intermedio
  ctx.strokeStyle='#000';ctx.lineWidth=2.5;ctx.beginPath();
  ctx.moveTo(-hw,-hh);ctx.lineTo(-a2,-b2);ctx.moveTo(hw,-hh);ctx.lineTo(a2,-b2);ctx.moveTo(hw,hh);ctx.lineTo(a2,b2);ctx.moveTo(-hw,hh);ctx.lineTo(-a2,b2);ctx.stroke();   // spigoli
  ctx.fillStyle=pal[1];ctx.fillRect(-a2,-b2,a2*2,b2*2);ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(-a2,-b2,a2*2,b2*2);ctx.strokeRect(-a2,-b2,a2*2,b2*2);   // sommità
  ctx.lineWidth=4;ctx.strokeRect(-hw,-hh,o.w,o.h);   // bordo esterno come gli altri edifici
  if(f<.95)crack(o,f,hw,hh);if(o.bar||o.vipB||o.tg||o.rb||o.arm||o.sb)drawMark(o);
  ctx.restore();return;
 }

 if(!OBS_CLN){ctx.save();ctx.translate(5,7);ctx.fillStyle='rgba(0,0,0,.3)';for(const q of o.pr){qpath(ctx,q,0);ctx.fill()}ctx.restore()}
 if(o.ty=='wall'){if(o.pal===PAL_CWALL&&lod>=1){const mw2=6,st=13;for(let x=-hw+3;x<hw-mw2;x+=st)for(const y of[-hh-4,hh-1]){ctx.fillStyle='#000';ctx.fillRect(x-1,y-1,mw2+2,7);ctx.fillStyle='#5a554b';ctx.fillRect(x,y,mw2,5)}}   // mura del castello: merli che sporgono dai due lati
  ctx.fillStyle=pal[0];ctx.fillRect(-hw,-hh,o.w,o.h);ctx.fillStyle=pal[1];ctx.fillRect(-hw+2,-hh+2,o.w-4,o.h-4);
  if(lod>=1){ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=1.5;ctx.beginPath();for(let x=-hw+14;x<hw;x+=22){ctx.moveTo(x,-hh+2);ctx.lineTo(x,hh-2)}ctx.stroke()
   if(o.h>=6){ctx.fillStyle='rgba(255,255,255,.16)';ctx.fillRect(-hw+2,-hh+2,o.w-4,Math.min(2,o.h*.2));ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(-hw+2,hh-2-Math.min(2,o.h*.2),o.w-4,Math.min(2,o.h*.2));   // muro: filo di luce sul bordo nord, ombra a sud
    ctx.fillStyle='rgba(255,255,255,.1)';for(let x=-hw+14;x<hw;x+=22)ctx.fillRect(x+1,-hh+2,1,o.h-4)}}   // giunti con il bordo chiaro
  if(f<.95)crack(o,f,hw*.5,hh);ctx.restore();return}
 ctx.lineJoin='round';ctx.strokeStyle='#000';ctx.lineWidth=4;
 if(o.shape=='cx'){for(const q of o.pr){qpath(ctx,q,0);ctx.stroke();ctx.fillStyle=pal[0];ctx.fill();ctx.fillStyle=pal[1];qpath(ctx,q,4);ctx.fill()}}   // edificio complesso: ogni forma col suo contorno (sembrano corpi di altezze diverse)
 else{for(const q of o.pr){qpath(ctx,q,0);ctx.stroke()}
 ctx.fillStyle=pal[0];for(const q of o.pr){qpath(ctx,q,0);ctx.fill()}
 ctx.fillStyle=pal[1];for(const q of o.pr){qpath(ctx,q,4);ctx.fill()}}
 if(lod>=1&&o.rf&&o.pr[0].k=='r')roof(o.pr[0],o.rf);
 if(lod>=1)bldVol(o);   // volume del tetto (ombre ai bordi, smusso del parapetto, guaina)
 if(lod>=1)bldTex(o);   // texture del tetto: sugli edifici senza decorazioni e sui corpi a poligono (così ogni edificio ha qualcosa)
 if(lod>=1)bldScaled(o,bldDetail);
 if(lod>=1)bldScaled(o,bldGear);   // impianti sul tetto lungo i bordi (sfiati, condizionatori, tubi, scarichi, torrino scale, macchie)
 if(lod>=1&&o.dec){ctx.save();ctx.beginPath();for(const q of o.pr)qAdd(ctx,q,4);ctx.clip();   // decorazioni ritagliate dentro il tetto
  for(let i=0;i<2;i++){const an=o.an[i];ctx.save();ctx.translate(an[0],an[1]);   // tutte in scala con il loro spazio (prima alcune avevano misura fissa e sui tetti grandi restavano minuscole), fino a 3,2 volte
  const sc=clamp(Math.min(an[2],an[3])/14,.5,3.2);ctx.scale(sc,sc);DECO(ctx,o.dec[i],an[2]/sc,an[3]/sc);ctx.restore()}ctx.restore()}
 if(lod>=1&&o.ty=='house'&&!o.sp)for(const b of bbSpecs(o))bbDraw(ctx,b,false);   // cartelloni sui tetti (al crepuscolo si riaccendono in duskLights)
 if(lod>=1)pWetBuilding(o);   // <-- riflessi bagnati sul tetto (clippati alla geometria)
 if(f<.95)crack(o,f,hw,hh);
 if(o.bar||o.vipB||o.tg||o.rb||o.arm||o.sb)drawMark(o);
 ctx.restore()}
// ====================================================================================================
// OSTACOLI AL CREPUSCOLO (Città, vedi "LUCE DELLA CITTÀ" in AGbake.js)
// Ogni edificio, muro, container, silo… si disegna UNA volta su un'immagine, già in ombra e con finestre, insegne e luci accese; in partita resta un drawImage
// (prima si ridisegnavano decine di forme a ogni fotogramma). Crepe e simboli delle missioni si disegnano sopra, come prima.
// Le immagini vicine alla partenza si preparano nel caricamento (duskPreload), le altre una alla volta mentre ci si avvicina (duskAhead); memoria limitata (DSB.max).
// ====================================================================================================
const DSB={L:new Map(),px:0,n:0,fr:0,max:[5e6,8e6,16e6],S:[1,1.25,1.5]};   // L: immagini in ordine d'uso · px: pixel usati · max e S (risoluzione) per qualità G.q
let OBS_CLN=false;                                        // true mentre si prepara un'immagine: niente crepe, simboli, riflessi (vanno disegnati sopra)
const SP_FIX=new Set(['cont','silo','tank','stack','crane','hatch','radar']);   // edifici speciali senza parti animate: si possono tenere in immagine
const duskDraw=()=>duskOn()&&!(G.noBg>0);                 // nella visuale termica (tasto B) gli oggetti restano com'erano
const duskFix=o=>o.t==='b'&&!o.th&&o.ty!=='rock'&&(!o.sp||SP_FIX.has(o.shape));
function duskReset(){rockReset();for(const s of DSB.L.values())s.cv.width=0;DSB.L=new Map();DSB.px=0}
// mette in ombra un'immagine con trasparenze (alberi), punto per punto: le parti semitrasparenti (ombre) restano scure
function duskTint(cv,k){const K=duskRel(k||[.42,.5,.66],.97);const w=cv.width,h=cv.height,t=document.createElement('canvas');t.width=w;t.height=h;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(cv,0,0);const I=g.getImageData(0,0,w,h),D=I.data;
 for(let i=0;i<D.length;i+=4){if(!D[i+3])continue;const m=(D[i]+D[i+1]+D[i+2])/3;D[i]=(D[i]*.62+m*.38)*K[0];D[i+1]=(D[i+1]*.62+m*.38)*K[1];D[i+2]=(D[i+2]*.62+m*.38)*K[2]}
 g.putImageData(I,0,0);const c=cv.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='copy';c.drawImage(t,0,0);c.restore()}
// colori di una roccia in ombra (calcolati una volta)
const duskCol=(c,lt)=>{const q=cRGB(c),m=(q[0]+q[1]+q[2])/3,K=duskRel(lt?[.36+lt*.4,.43+lt*.4,.56+lt*.35]:[.36,.43,.56],.9);   // lt: meno scuro (fondale)
 return rgbs(q.map((v,i)=>Math.min(255,(v*.6+m*.4)*K[i])))};
// oggetto disegnato in un'immagine (arredi degli interni e dei pianeti): velo scuro nel colore dell'ambiente, solo dove c'è disegno · costa una sola passata, alla creazione
function duskShade(g,s,a0){const a=a0||(DSKC.in?.34:.48),   // a0: ombra più leggera (es. mega escavatore arancione sul fondale)
 v=DSK_AMB.map(x=>Math.round(x*.22));g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba('+v+','+a+')';g.fillRect(0,0,s.width,s.height);g.restore()}
// COLORI DELLE ROCCE: una sola pietra per roccia, presa dal terreno su cui poggia, e facce chiare o scure solo per la luce (da nord-ovest, come sul terreno).
// Solo disegno: o.fc e o.tone della generazione restano com'erano (stesso seme, stessa mappa). Ultima voce dell'elenco = colore base (disegno semplice).
const ROCK_LUCE=.17,        // contrasto fra faccia in luce e faccia in ombra (0 = piatta)
 ROCK_DIFF=.22,             // quanto le rocce differiscono fra loro in chiarezza (1 = come prima)
 ROCK_COL=['#63645a','#52564a','#66625a','#756c58','#5a5d63','#65624f'],   // pietra in Città secondo il terreno: prato, bosco, roccia, sabbia, cemento, campi
 ROCK_ACQUA='#5a5f62';      // pietra bagnata: scogli in acqua
function rockFaces(o){if(o._rf0)return o._rf0;const C=o.fc.map(cRGB),v=o.pr[0].vs,n=v.length,b=[0,1,2].map(i=>C.reduce((s,c)=>s+c[i],0)/C.length),lm=c=>(c[0]+c[1]+c[2])/3,l=lm(b)||1;let q;
 if(!M.th){const e=DC.URB&&urbAt(o.x,o.y)>.42?4:M.bio[clamp(o.y/TC|0,0,GH-1)*GW+clamp(o.x/TC|0,0,GW-1)],t=cRGB(inWater(o.x,o.y,0)?ROCK_ACQUA:ROCK_COL[e]||ROCK_COL[2]),s=1+(l-108)/108*ROCK_DIFF;q=t.map(x=>x*s)}
 else{const k=(l+(M._rkm||(M._rkm=rockMean()))*3)/4/l;q=b.map(x=>x*k)}   // pianeti e interni: il colore del tema, con meno differenza fra una roccia e l'altra
 const f=(c,k)=>rgbs(c.map(x=>clamp(x*k,0,255))),F=[];for(let i=0;i<n;i++){const a=v[i],d=v[(i+1)%n],x=a[0]+d[0],y=a[1]+d[1],r=Math.hypot(x,y)||1;F.push(f(q,1-ROCK_LUCE*(x*.66+y*.75)/r+((i*37)%5-2)*.012))}
 F.push(f(q,1));return o._rf0=F}
function rockMean(){let s=0,n=0;for(const o of M.obs)if(o.ty=='rock'&&!o.nd&&o.fc)for(const c of o.fc){const q=cRGB(c);s+=(q[0]+q[1]+q[2])/3;n++}return n?s/n:100}
const duskRock=o=>o._df||(o._df=rockFaces(o).map(c=>duskCol(c)));
// vertici di una primitiva, rientrati di k
function duskPts(q,k){if(q.k=='r'){const a=q.a-k,b=q.b-k;return[[q.x-a,q.y-b],[q.x+a,q.y-b],[q.x+a,q.y+b],[q.x-a,q.y+b]]}
 if(q.k=='g')return qInset(q,k);const n=q.k=='p'?q.n:Math.max(16,Math.round(q.a/5)),r=q.a-k,o=[];for(let i=0;i<n;i++){const a=i*TAU/n;o.push([q.x+Math.cos(a)*r,q.y+Math.sin(a)*r])}return o}
const DSK_WIN=[['#ffd08a','#ffb257','#ffe6bd'],['#9be8ff','#63cfea','#d8f6ff']],DSK_NEON=['255,170,80','70,220,245','255,70,150','70,220,245','255,170,80','255,150,60'];
// finestre, insegne e luci di un edificio, in coordinate locali (deterministiche: stesso edificio, stesse luci)
function duskLights(c,o){const id=o.id|0,H=k=>hs(id,k,DC.seed+377),cool=duskCool(o)?1:0,W=DSK_WIN[cool],dens=.2+H(2)*.35,neon=DSK_NEON[(H(3)*6)|0];c.lineCap='butt';let pi=0;
 for(const q of o.pr){const n=pi++,m=q.k=='r'?Math.min(q.a,q.b):q.a||Math.min(o.w,o.h)/2;if(m<12)continue;const P=duskPts(q,2.6);let s=0;
  for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<3)continue;const ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L;   // file di finestre lungo i muri, accese a gruppi
   for(let u=5;u<L-4||u===5&&L<9;u+=8.5){s++;const g3=hs((s/3|0)+n*97,id,DC.seed+378),h=hs(s+n*131,id,DC.seed+379);if(g3>dens+.12||h>.72)continue;const x=A[0]+ux*Math.min(u,L/2+u*0+Math.max(0,u-L/2)),y=A[1]+uy*Math.min(u,L/2+Math.max(0,u-L/2));
    if(bsd(o,x,y)<-5.5)continue;c.strokeStyle=W[(h*97|0)%3];c.globalAlpha=.65+.35*h;c.lineWidth=2.1;c.beginPath();c.moveTo(x-ux*2.4,y-uy*2.4);c.lineTo(x+ux*2.4,y+uy*2.4);c.stroke()}}
  c.globalAlpha=1;
  if(n===0&&m>26&&H(4)<.3){c.save();c.shadowColor='rgb('+neon+')';c.shadowBlur=10;c.strokeStyle='rgba('+neon+',.85)';c.lineWidth=1.6;c.lineJoin='round';const I=duskPts(q,10);c.beginPath();I.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.stroke();c.restore()}   // tubo al neon attorno al tetto
  if(q.k=='r'&&m>30&&H(5+n)<.3){for(const b of bbSpecs(o))if(Math.abs(b.x-q.x)+Math.abs(b.y-q.y)<Math.max(q.a,q.b))bbDraw(c,b,true)}   // cartellone acceso (pittogramma, niente scritte)
  else if(q.k=='r'&&m>=16&&!(o.rf&&n==0)){let v=(hs(n,id,51)*7)|0;if(v==6&&m<50)v=0;if(v==0){const lg=q.a>=q.b,A=lg?q.a:q.b,B=lg?q.b:q.a;   // lucernari di bldDetail: alcuni illuminati da sotto
   for(let u=-A+26,i=0;u<A-20;u+=26,i++){if(hs(i,id,DC.seed+382)>.5)continue;const px=lg?q.x+u:q.x,py=lg?q.y:q.y+u,sw=lg?14:B*.9,sh=lg?B*.9:14;c.fillStyle=W[0];c.globalAlpha=.5;c.fillRect(px-sw/2+1,py-sh/2+1,sw-2,sh-2);c.globalAlpha=1}}}}
 if(o.r>78)for(const q of o.pr.slice(0,1))duskPts(q,6).forEach((p,i,A)=>{if(A.length>8&&i%(A.length>>2))return;if(bsd(o,p[0],p[1])<-9)return;c.fillStyle='rgba(255,50,40,.28)';c.beginPath();c.arc(p[0],p[1],5,0,TAU);c.fill();c.fillStyle='#ff6a55';c.beginPath();c.arc(p[0],p[1],1.6,0,TAU);c.fill()})}   // luci rosse d'ostacolo sugli edifici grandi
// prepara l'immagine di un oggetto: disegno normale → buio + luce dei lampioni vicini → luci proprie. Ombra e alone attorno ai muri sono già nello sfondo (duskTile): qui niente pixel sprecati.
// L'immagine è già girata come nel mondo (copiarla diritta è la cosa più veloce), tranne per i pezzi lunghi e sottili in diagonale, che girati sprecherebbero memoria (rot)
// 4 luci rosse d'ostacolo sul bordo della ciminiera (a 90° l'una) · gl: con l'alone (al crepuscolo)
// una luce rossa d'ostacolo, con l'alone (immagini notturne degli edifici)
function redLight(c,px,py){const G=c.createRadialGradient(px,py,0,px,py,7);G.addColorStop(0,'rgba(255,60,40,.85)');G.addColorStop(1,'rgba(255,60,40,0)');c.fillStyle=G;c.beginPath();c.arc(px,py,7,0,TAU);c.fill();
 c.fillStyle='#ff2a20';c.beginPath();c.arc(px,py,2,0,TAU);c.fill();c.fillStyle='rgba(255,220,210,.9)';c.beginPath();c.arc(px-.5,py-.5,.7,0,TAU);c.fill()}
function stackLights(c,x,y,r,gl){for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2,px=x+Math.cos(a)*r*.9,py=y+Math.sin(a)*r*.9;
  if(gl){const G=c.createRadialGradient(px,py,0,px,py,7);G.addColorStop(0,'rgba(255,60,40,.85)');G.addColorStop(1,'rgba(255,60,40,0)');c.fillStyle=G;c.beginPath();c.arc(px,py,7,0,TAU);c.fill()}
  c.fillStyle='#ff2a20';c.beginPath();c.arc(px,py,2,0,TAU);c.fill();c.fillStyle='rgba(255,220,210,.9)';c.beginPath();c.arc(px-.5,py-.5,.7,0,TAU);c.fill()}}
function duskMake(o){const S=DSB.S[clamp(G.q,0,2)],house=o.ty==='house'&&!o.sp;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,X0=1e9,Y0=1e9,X1=-1e9,Y1=-1e9;
 const ad1=(x,y)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);const u=x*o.c-y*o.s,v=x*o.s+y*o.c;X0=Math.min(X0,u);X1=Math.max(X1,u);Y0=Math.min(Y0,v);Y1=Math.max(Y1,v)};
 for(const q of o.pr)for(const p of duskPts(q,-3))ad1(p[0],p[1]);if(o.shape==='crane')for(const a of[-1,1])for(const b of[-12,12])ad1(a*(o.w/2+38),b);
 const rot=(X1-X0+30)*(Y1-Y0+30)>1.5*(x1-x0+30)*(y1-y0+30);if(!rot){x0=X0;x1=X1;y0=Y0;y1=Y1}
 const w=x1-x0,h=y1-y0,ang=rot?0:o.a;
 const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c},cv=mk(w*S,h*S),c=cv.getContext('2d'),keep=ctx,q=.25,l=mk(w*q,h*q),k2=l.getContext('2d');
 const loc=()=>{c.setTransform(S,0,0,S,-x0*S,-y0*S);c.rotate(ang)};   // coordinate locali dell'oggetto
 loc();c.save();c.rotate(-o.a);c.translate(-o.x,-o.y);OBS_CLN=true;ctx=c;try{if(o.sp)drawSpecial(o,1,1);else drawBld(o,1,1)}finally{ctx=keep;OBS_CLN=false}c.restore();
 k2.fillStyle='rgb('+duskRel(o.sp?[78,91,118]:[80,94,126]).map(Math.round)+')';k2.fillRect(0,0,l.width,l.height);k2.setTransform(q,0,0,q,-x0*q,-y0*q);k2.globalCompositeOperation='lighter';k2.globalAlpha=.55;   // tetti: ombra fredda, un po' di luce dai lampioni accanto
 const m=DSK_R[0];duskLamps(o.x,o.y,o.x,o.y,o.r+m,b=>{if(b.off)return;const p=rot?toLocal(o,b.x,b.y):[b.x-o.x,b.y-o.y];if(p[0]<x0-m||p[0]>x1+m||p[1]<y0-m||p[1]>y1+m)return;const k=duskK(b),R=DSK_R[k]*.8;k2.globalAlpha=.55*(b._dw||1);k2.drawImage(duskSpot(k),p[0]-R,p[1]-R,2*R,2*R)});
 if(house&&WX.snow){loc();pWetBuildingDraw(o,c)}   // la neve sui tetti va in ombra con il resto
 const t=mk(cv.width,cv.height),g=t.getContext('2d');g.drawImage(cv,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=o.sp?'rgba(70,76,92,.42)':'rgba(96,104,122,.26)';g.fillRect(0,0,t.width,t.height);
 if(!o.sp){const z=cRGB((BPAL[o.pal||0]||BPAL[0])[1]),b=clamp(((z[0]+z[1]+z[2])/3-84)/170,0,.62);if(b>0){g.fillStyle='rgba(30,36,50,'+b.toFixed(2)+')';g.fillRect(0,0,t.width,t.height)}}   // tetti chiari: più scuri, altrimenti bucano la notte

 g.globalCompositeOperation='multiply';g.drawImage(l,0,0,t.width,t.height);g.globalCompositeOperation='destination-in';g.drawImage(cv,0,0);
 c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy';c.drawImage(t,0,0);c.globalCompositeOperation='source-over';loc();
 if(house){if(WX.rain)pWetBuildingDraw(o,c);c.save();duskLights(c,o);c.restore()}
 if(o.shape==='stack'){loc();for(const q of o.pr)stackLights(c,q.x,q.y,q.a,1)}   // ciminiere: le 4 luci rosse restano accese
 else if(o.shape==='silo'||o.shape==='tank'){loc();o.pr.forEach((q,i)=>{const H=k=>hs(hs(o.id|0,i,DC.seed+611)*1e9|0,k,7919);if(H(1)<.65){const a=(hs(o.id|0,i,DC.seed+611)*1e4%1)*TAU;redLight(c,q.x+Math.cos(a)*q.a*.86,q.y+Math.sin(a)*q.a*.86)}})}   // silos e serbatoi: qua e là una luce rossa sul bordo
 l.width=t.width=0;return{cv,x:x0,y:y0,w,h,rot,px:cv.width*cv.height,fr:DSB.fr}}
function duskGet(o,force){let s=DSB.L.get(o);if(s){if(s.fr!==DSB.fr){s.fr=DSB.fr;DSB.L.delete(o);DSB.L.set(o,s)}return s}
 if(!force&&DSB.n>0)return null;DSB.n++;s=duskMake(o);DSB.L.set(o,s);DSB.px+=s.px;   // al massimo un'immagine nuova per fotogramma
 const mx=DSB.max[clamp(G.q,0,2)];for(const[k,v]of DSB.L){if(DSB.px<=mx||v.fr>=DSB.fr-1)break;DSB.L.delete(k);DSB.px-=v.px;v.cv.width=0}return s}
// caricamento: gli edifici più vicini alla partenza, finché c'è memoria
async function duskPreload(x,y){{const A=M.obs.filter(o=>!o.dead&&o.ty=='rock'&&Math.hypot(o.x-x,o.y-y)<1400);let n=0;for(const o of A){RKS.n=0;rockGet(o);if(++n%40===0)await tick()}}   // rocce e oggetti naturali vicini alla partenza
 if(!duskOn())return;const A=M.obs.filter(o=>!o.dead&&duskFix(o)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)),mx=DSB.max[clamp(G.q,0,2)]*.85;let n=0;
 for(const o of A){if(DSB.px>mx)break;duskGet(o,1);if(++n%24===0)await tick()}}
// partita: se in questo fotogramma non è servita nessuna immagine nuova, ne prepara una appena fuori schermo
const _da=[];function duskAhead(VW,VH){if(DSB.n>0||DSB.fr%3)return;for(const o of qrect(camX-420,camY-420,camX+VW+420,camY+VH+420,_da))if(!o.dead&&duskFix(o)&&!DSB.L.has(o)){duskGet(o);return}}
// ombra sopra gli oggetti disegnati dal vivo (navi, portaerei, torri animate) e su quelli la cui immagine non è ancora pronta
// scintille di saldatura della nave spaziale in cantiere · al crepuscolo con un bagliore e disegnate sopra il velo scuro (duskVeil): restano molto luminose
function cruiserSparks(c,hw,hh,now){const sparks=[[hw*.56,-hh*.46],[0,hh*.66],[-hw*.14,-hh*.2],[hw*.16,hh*.22],[-hw*.36,hh*.65]],dk=duskDraw();
 for(let s=0;s<sparks.length;s++){const sp=sparks[s],active=Math.sin(now/80+s*2.7)>0.25;if(!active)continue;
  if(dk){const k=ctx;ctx=c;duskGlow(sp[0],sp[1],46,'150,220,255',.9);ctx=k}
  c.fillStyle='#70d6ff';circle(sp[0],sp[1],9);c.fillStyle='#ffffff';circle(sp[0],sp[1],4.5);
  c.strokeStyle='#ffffff';c.lineWidth=1.5;
  for(let k=0;k<4;k++){const ang=(now/35+k*Math.PI/2);c.beginPath();c.moveTo(sp[0],sp[1]);c.lineTo(sp[0]+Math.cos(ang)*12,sp[1]+Math.sin(ang)*12);c.stroke()}}}
function duskVeil(o){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);ctx.fillStyle=DSKC.vc||(DSKC.vc='rgba('+duskRel([12,18,36]).map(Math.round)+',.5)');ctx.beginPath();if(o.shape==='ship'&&o.v==3)ctx.ellipse(0,0,o.w*.48,o.h*.45,0,0,TAU);else for(const q of o.pr)duskSub(ctx,q);ctx.fill();if(o.sp&&!(o.shape==='ship'&&o.v==3)){   // sottomarino: velo solo sullo scafo, niente luci di contorno
 ctx.strokeStyle='#ffc078';ctx.lineWidth=2;ctx.lineCap='butt';ctx.stroke(duskDots(o))}if(o.shape==='cruiser')cruiserSparks(ctx,o.w/2,o.h/2,performance.now());ctx.restore()}
// ===== ciò che si muove al crepuscolo (Città): colori notturni e luci. Nessun disegno in più oltre a immagini già pronte (duskGlow: un drawImage) =====
// colore notturno di una tinta piena '#rrggbb' (corpi di mech, nemici e veicoli): più scuro e un po' spento · calcolato una volta per colore · le tinte quasi nere si schiariscono in grigio acciaio, altrimenti sparirebbero nel buio
const DSK_UC=new Map(),hex2=v=>(v<16?'0':'')+(v|0).toString(16);
const uCol=c=>{if(typeof c!=='string'||c[0]!=='#'||c.length!==7||!duskDraw())return c;let v=DSK_UC.get(c);if(!v){let q=hex(c);if(Math.max(...q)<100)q=q.map((x,i)=>x*.4+[84,92,112][i]);const mx=Math.max(...q);if(mx<150)q=q.map(x=>x*150/mx);const m=(q[0]+q[1]+q[2])/3;v='#'+q.map((x,i)=>hex2(Math.min(255,(x*.9+m*.1)*[.72,.73,.8][i]))).join('');DSK_UC.set(c,v)}return v};
// particelle: i grigi chiari (fumo, polvere, impatti) diventano fumo scuro, una parte con un riflesso arancio di fuoco · scintille e fiamme restano accese
const DSK_PC=new Map();
function duskFx(p){let A=DSK_PC.get(p.color);if(!A){const q=p.color[0]==='#'&&p.color.length===7?hex(p.color):null;A=[p.color,p.color];
  if(q){const hi=Math.max(...q),lo=Math.min(...q);if(hi-lo<34&&hi>60){const m=(q[0]+q[1]+q[2])/3;A=[rgbs([m*.62,m*.65,m*.74]),rgbs([m*.82,m*.6,m*.46])]}}DSK_PC.set(p.color,A)}
 return p._dc=A[p.soft&&Math.random()<.22?1:0]}
// macchie di luce morbide, una per colore ('r,g,b'): un'immagine 64×64 preparata alla prima richiesta
const DSK_GL=new Map();
function duskGl(c){let s=DSK_GL.get(c);if(s)return s;s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 for(let i=0;i<=8;i++){const t=1-(i/8)*(i/8);r.addColorStop(i/8,'rgba('+c+','+(t*t).toFixed(3)+')')}g.fillStyle=r;g.fillRect(0,0,64,64);DSK_GL.set(c,s);return s}
const duskGlow=(x,y,r,c,a)=>{const k=ctx.globalAlpha;ctx.globalAlpha=k*a;ctx.drawImage(duskGl(c),x-r,y-r,2*r,2*r);ctx.globalAlpha=k};
const DSK_RGB=new Map(),rgbOf=c=>{let v=DSK_RGB.get(c);if(!v){const q=hex(c);v=Math.max(...q)<100?'196,212,240':q.map(x=>x*Math.max(1,190/Math.max(...q))).map(x=>Math.min(255,x*.8+50|0)).join();DSK_RGB.set(c,v)}return v};
// vampa quando spara (chiamata prima di disegnare il corpo) · r = raggio dell'unità, h = direzione di tiro
function duskUnit(x,y,r,c,fl,h){if(fl>0)duskGlow(x+Math.cos(h)*r*1.6,y+Math.sin(h)*r*1.6,52*Math.max(US,.6),'255,190,96',.6)}
// filo luminoso sulle spalle di un mech, in coordinate del modello (dopo il corpo): un solo tracciato
function duskRim(c){ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-5,-13);ctx.quadraticCurveTo(0,-17,5,-13);ctx.moveTo(-5,13);ctx.quadraticCurveTo(0,17,5,13);ctx.stroke()}
// corpi dei mech già pronti: corpo e filo luminoso in UN'immagine (una per modello, colore, arma, vampa e ingrandimento) invece di una trentina di forme a fotogramma.
// Si usa dove si disegnava il modello, con la trasformazione già attiva; i danni (dmgOn) si disegnano sopra, dal vivo. Restituisce false se non siamo al crepuscolo
const MSP=new Map(),MSP_R=48,MSP_MAX=90;
function duskBody(key,c,f){if(!duskDraw())return false;const z=Math.min(4,Math.max(1,Math.ceil(US*MECH_SCALE*zoom*(cv.width/W)*2)/2)),k=key+'|'+c+'|'+z;let s=MSP.get(k);
 if(!s){if(MSP.size>=MSP_MAX){for(const v of MSP.values())v.width=0;MSP.clear()}
  s=document.createElement('canvas');s.width=s.height=2*MSP_R*z;const g=s.getContext('2d'),keep=ctx;g.setTransform(z,0,0,z,MSP_R*z,MSP_R*z);
  ctx=g;try{f(g);duskRim('rgb('+rgbOf(c)+')')}finally{ctx=keep}MSP.set(k,s)}
 ctx.drawImage(s,-MSP_R,-MSP_R,2*MSP_R,2*MSP_R);return true}
// lampi delle esplosioni e bagliori: pochi, con un tetto per qualità; senza esplosioni non costano nulla
const LIT=[],LIT_MAX=[0,2,3];
function litAdd(x,y,r,T,c,k,i){if(!duskDraw()||!LIT_MAX[clamp(G.q,0,2)])return;if(k!=null)for(const l of LIT)if(l.k===k){l.x=x;l.y=y;l.t=0;l.r=r;return}   // k: sorgente continua (lanciafiamme): si aggiorna invece di aggiungersi
 if(LIT.length>=LIT_MAX[clamp(G.q,0,2)])LIT.shift();LIT.push({x,y,r,T,c,k,i:i||1,t:0})}
function litDraw(ldt){if(!LIT.length)return;let n=0;
 for(const l of LIT){l.t+=ldt;if(l.t>=l.T)continue;LIT[n++]=l;if(l.x+l.r<camX||l.y+l.r<camY||l.x-l.r>camX+W/zoom||l.y-l.r>camY+H/zoom)continue;const f=1-l.t/l.T;if(f>.15)duskGlow(l.x,l.y,l.r*(.6+.4*f),l.c,Math.min(1,.7*f*f*l.i))}   // copia normale, non additiva: costa molto meno
 LIT.length=n}
// finestre e luci degli oggetti disegnati dal vivo (navi, torri animate): il tracciato si calcola una volta, poi costa una linea
function duskDots(o){if(!o._dl){const p=new Path2D(),id=o.id|0;let k=0;for(const q of o.pr){const P=duskPts(q,5);for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<14)continue;const ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L;for(let u=7;u<L-7;u+=11)if(hs(k++,id,DC.seed+390)<.42&&bsd(o,A[0]+ux*u,A[1]+uy*u)>-9){p.moveTo(A[0]+ux*(u-2.2),A[1]+uy*(u-2.2));p.lineTo(A[0]+ux*(u+2.2),A[1]+uy*(u+2.2))}}}o._dl=p}return o._dl}

// disegno di un ostacolo (non albero): l'unico punto da cui passano drawObstacles (AGrender.js) e i crolli (pcsBld)
function obsDraw(o,f,lod){
 if(o.th){thDraw(o,f,lod);return}
 if(o.ty=='rock'){const nb=G.noBg>0;if(!nb){const s=rockGet(o);if(s){if(s.cv)ctx.drawImage(s.cv,o.x+s.x,o.y+s.y,s.w,s.h);return}}   // l'immagine pronta vale con ogni qualità grafica e ogni zoom: costa meno del disegno semplice (prima, con la grafica alleggerita o la visuale lontana, le rocce diventavano piatte)
  drawRock(o,nb||!o.scog?lod:0);if(o.nd&&duskDraw())duskVeil(o);return}   // immagine pronta (rockGet), finché non c'è: dal vivo
 const dk=duskDraw(),s=dk&&duskFix(o)?duskGet(o):null;
 if(!s){if(o.sp)drawSpecial(o,f,lod);else drawBld(o,f,lod);if(dk&&o.shape!=='holo'&&o.shape!=='carrier')duskVeil(o);return}   // la portaerei ha velo e luci già nella sua immagine notturna   // il proiettore resta acceso
 const mk=!o.sp&&o.ty!='wall'&&(o.bar||o.vipB||o.tg||o.rb||o.arm||o.sb);
 if(!s.rot)ctx.drawImage(s.cv,o.x+s.x,o.y+s.y,s.w,s.h);if(!s.rot&&f>=.95&&!mk)return;   // caso normale: una copia e basta
 ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);if(s.rot)ctx.drawImage(s.cv,s.x,s.y,s.w,s.h);
 if(f<.95){const k=o.sp?.8:1;crack(o,f,o.w/2*(o.ty=='wall'?.5:k),o.h/2*k)}
 if(mk)drawMark(o);ctx.restore()}

// ===== disegno degli edifici speciali (dinamico: si danneggiano e crollano come gli altri) =====
// ====================================================================================================
// CARTELLONI SUI TETTI E OLOGRAMMI (solo disegni, niente scritte)
// - cartelloni: sugli edifici della città, scelti dall'edificio (bbSpecs): di giorno con drawBld, al crepuscolo accesi dentro l'immagine pronta dell'edificio (duskLights) → in partita non costano nulla;
// - ologrammi: pochi proiettori (ostacoli distruttibili, shape 'holo') piazzati dal seed in zona urbana (holoInit); la figura si disegna nello strato aereo (holoDraw):
//   ogni ologramma = 2-3 drawImage di immagini pronte · distrutto il proiettore (crollo già sincronizzato in rete) l'ologramma si spegne · nessun dato in rete.
// ====================================================================================================
// pittogrammi dei cartelloni: k = disegno (0 occhio, 1 volto, 2 pianeta, 3 lattina, 4 emblema, 5 pillola, 6 onda, 7 fulmine) · c1, c2 = colori 'r,g,b' · immagine 160×40 pronta
const BB_IMG=new Map(),BB_K=8;
function bbImg(k,c1,c2){const key=k+'|'+c1+'|'+c2;let cv=BB_IMG.get(key);if(cv)return cv;cv=document.createElement('canvas');cv.width=160;cv.height=40;const g=cv.getContext('2d');
 const gr=g.createLinearGradient(0,0,160,0);gr.addColorStop(0,'rgba('+c1+',.95)');gr.addColorStop(1,'rgba('+c2+',.7)');g.fillStyle=gr;g.fillRect(0,0,160,40);   // fondo sfumato
 g.fillStyle='rgba(255,255,255,.12)';for(let x=-40;x<160;x+=22){g.beginPath();g.moveTo(x,40);g.lineTo(x+14,40);g.lineTo(x+34,0);g.lineTo(x+20,0);g.closePath();g.fill()}   // fasce diagonali
 g.fillStyle='rgba(8,10,20,.55)';g.beginPath();g.arc(22,20,13,0,TAU);g.fill();g.beginPath();g.arc(138,20,13,0,TAU);g.fill();   // dischi laterali
 const W='#f4fbff',D='rgba(6,8,16,.85)';g.lineWidth=2.4;g.lineCap='round';g.lineJoin='round';g.strokeStyle=D;g.fillStyle=D;g.save();g.translate(80,20);
 if(k===0){g.beginPath();g.moveTo(-34,0);g.quadraticCurveTo(0,-22,34,0);g.quadraticCurveTo(0,22,-34,0);g.closePath();g.fillStyle=W;g.fill();g.stroke();g.fillStyle='rgba('+c2+',1)';g.beginPath();g.arc(0,0,10,0,TAU);g.fill();g.fillStyle=D;g.beginPath();g.arc(0,0,4.5,0,TAU);g.fill()}
 else if(k===1){g.fillStyle=D;g.beginPath();g.moveTo(-6,16);g.lineTo(-8,6);g.quadraticCurveTo(-18,2,-14,-8);g.quadraticCurveTo(-8,-18,4,-16);g.quadraticCurveTo(14,-14,14,-4);g.lineTo(18,2);g.lineTo(13,4);g.lineTo(13,9);g.quadraticCurveTo(8,12,4,10);g.lineTo(4,16);g.closePath();g.fill();g.fillStyle='rgba('+c1+',1)';g.fillRect(4,-6,8,2.4)}   // volto di profilo con visore
 else if(k===2){g.fillStyle=W;g.beginPath();g.arc(0,0,11,0,TAU);g.fill();g.strokeStyle=D;g.stroke();g.lineWidth=3;g.beginPath();g.ellipse(0,0,26,6,-.25,0,TAU);g.stroke();g.fillStyle='rgba('+c2+',1)';g.beginPath();g.arc(-3,-3,4,0,TAU);g.fill()}
 else if(k===3){g.fillStyle=W;g.beginPath();g.roundRect(-8,-15,16,30,4);g.fill();g.stroke();g.fillStyle='rgba('+c1+',1)';g.fillRect(-8,-4,16,8);for(const[x,y]of[[18,-8],[24,2],[20,10],[-20,-6],[-24,6]]){g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(x,y,2.4,0,TAU);g.fill()}}
 else if(k===4){g.strokeStyle=W;g.lineWidth=3;g.beginPath();g.arc(0,0,15,0,TAU);g.stroke();g.fillStyle=W;g.beginPath();g.moveTo(0,-11);g.lineTo(10,7);g.lineTo(-10,7);g.closePath();g.fill();g.fillStyle=D;g.beginPath();g.arc(0,2,3.2,0,TAU);g.fill()}
 else if(k===5){g.save();g.rotate(-.5);g.fillStyle=W;g.beginPath();g.roundRect(-20,-8,40,16,8);g.fill();g.stroke();g.fillStyle='rgba('+c2+',1)';g.beginPath();g.roundRect(0,-8,20,16,[0,8,8,0]);g.fill();g.restore()}
 else if(k===6){g.strokeStyle=W;g.lineWidth=3.2;g.beginPath();for(let x=-40;x<=40;x+=2){const y=Math.sin(x*.22)*(10-Math.abs(x)*.18)*1.4;x===-40?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}
 else{g.fillStyle=W;g.beginPath();g.moveTo(6,-17);g.lineTo(-10,3);g.lineTo(0,3);g.lineTo(-6,17);g.lineTo(12,-4);g.lineTo(2,-4);g.closePath();g.fill();g.stroke()}
 g.restore();g.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<40;y+=3)g.fillRect(0,y,160,1);   // righe dello schermo
 BB_IMG.set(key,cv);return cv}
// cartelloni di un edificio (calcolati una volta): stessi posti degli schermi di prima, sul lato lungo di ogni corpo abbastanza grande
function bbSpecs(o){if(o._bb)return o._bb;const id=o.id|0,H=k=>hs(id,k,DC.seed+377),out=[];let n=0;
 for(const q of o.pr){const i=n++,m=q.k=='r'?Math.min(q.a,q.b):q.a||Math.min(o.w,o.h)/2;if(!(q.k=='r'&&m>30&&H(5+i)<.3))continue;
  const lg=q.a>=q.b,w=Math.min(96,(lg?q.a:q.b)*1.2),h=Math.min(22,m*.42),sd=H(12+i)<.5?-1:1;
  out.push({x:q.x+(lg?0:sd*(q.a-h*.5-11)),y:q.y+(lg?sd*(q.b-h*.5-11):0),rot:!lg,w,h,k:(H(14+i)*BB_K)|0,c1:DSK_NEON[(H(3)*6)|0],c2:DSK_NEON[(H(13)*6)|0]})}
 return o._bb=out}
// disegno di un cartellone, in coordinate locali dell'edificio · lit: acceso (crepuscolo, con alone)
function bbDraw(c,b,lit){c.save();c.translate(b.x,b.y);if(b.rot)c.rotate(Math.PI/2);c.fillStyle='#05070c';c.fillRect(-b.w/2-2,-b.h/2-2,b.w+4,b.h+4);
 if(lit){c.shadowColor='rgb('+b.c1+')';c.shadowBlur=14}c.drawImage(bbImg(b.k,b.c1,b.c2),-b.w/2,-b.h/2,b.w,b.h);c.restore()}
// ===== proiettori di ologrammi =====
const HOLO_VENT=[26,20,14,8,4],HOLO_ROOF=[.12,.1,.08,.06,.05];   // tombini fumanti e quota di tetti con uno sfiato, per densità
const HOLO=[],HOLO_N=[4,3,3,2,1],HOLO_K=5,HOLO_R=110,HOLO_UP=42,HOLO_C=['255,90,210','80,200,255','90,255,130'];   // quanti per densità (Metropoli … Selvaggia) · disegni · raggio della figura (px) · altezza apparente (px) · colori
function holoInit(){HOLO.length=0;if(!M||M.hi)return;if(typeof thExt==='function'&&thExt()==='sea')return;
 const R=rng(((M.seed|0)^0x4F10)>>>0),pi=clamp(PROFILES.findIndex(q=>q.n==M.profile),0,HOLO_N.length-1),N=HOLO_N[pi];
 for(let t=0;t<4000&&HOLO.length<N;t++){const x=300+R()*(WW-600),y=300+R()*(WH-600),c=clamp(y/TC|0,0,GH-1)*GW+clamp(x/TC|0,0,GW-1);
  if(M.zt[c]!==2&&!(M.bio&&M.bio[c]===BIO.urban))continue;   // solo in città
  if(Math.hypot(x-START[0],y-START[1])<900||!clearAt(x,y,70)||onRoad(x,y,30)||HOLO.some(o=>Math.hypot(o.x-x,o.y-y)<1400))continue;
  const g=bgeom('hex',30,30),a=R()*TAU,o={t:'b',ty:'house',sp:1,shape:'holo',x,y,w:30,h:30,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp:80,m:80,pal:0,dec:[0,0],rf:0,hk:(R()*HOLO_K)|0,hc:(R()*HOLO_C.length)|0,ph:R()*TAU,va:0};
  o.id=M.obs.length;M.obs.push(o);gAdd(o);navRefresh(o);HOLO.push(o)}
 // vapore: tombini sulle strade e sfiati sui tetti (solo particelle vicino alla visuale, in AGnature.js; nessun ostacolo, nessun dato in rete)
 const S=M.natSpots||(M.natSpots=[]),NV=HOLO_VENT[pi];let nv=0;
 for(let t=0;t<6000&&nv<NV;t++){const x=200+R()*(WW-400),y=200+R()*(WH-400),c=clamp(y/TC|0,0,GH-1)*GW+clamp(x/TC|0,0,GW-1);if(M.zt[c]!==2&&!(M.bio&&M.bio[c]===BIO.urban))continue;if(!onRoad(x,y,0)||!clearAt(x,y,10))continue;S.push({t:'vent',x,y});nv++}
 for(const o of M.obs)if(o.t=='b'&&o.ty=='house'&&!o.sp&&o.w>=80&&o.h>=80&&R()<HOLO_ROOF[pi]){const u=(R()-.5)*o.w*.5,v=(R()-.5)*o.h*.5;S.push({t:'vent',x:o.x+u*o.c-v*o.s,y:o.y+u*o.s+v*o.c,o})}}
// proiettore (drawSpecial): piastra esagonale, sei luci, lente accesa
function holoBase(c,o){const col=HOLO_C[o.hc|0],hex=r=>{c.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath()};
 hex(15);c.fillStyle='#23272e';c.fill();c.strokeStyle='#000';c.lineWidth=2;c.stroke();hex(10);c.fillStyle='#343a43';c.fill();
 for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;c.fillStyle='rgba('+col+',.9)';c.fillRect(Math.cos(a)*12.4-1,Math.sin(a)*12.4-1,2,2)}
 c.fillStyle='#0b1016';c.beginPath();c.arc(0,0,5.4,0,TAU);c.fill();c.fillStyle='rgb('+col+')';c.beginPath();c.arc(0,0,2.8,0,TAU);c.fill()}
// figure degli ologrammi (immagine 256×256 pronta, una per figura e colore; coordinate di disegno ±80): 0 emblema, 1 microchip, 2 globo, 3 moto pesante, 4 sigla "DD"
const HOLO_IMG=new Map(),HOLO_PX=256;
// tracciato morbido che passa per i punti medi (contorni organici con pochi numeri)
function holoSmooth(g,P,close){const n=P.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];g.beginPath();
 if(close){let s=m(P[n-1],P[0]);g.moveTo(s[0],s[1]);for(let i=0;i<n;i++){const q=m(P[i],P[(i+1)%n]);g.quadraticCurveTo(P[i][0],P[i][1],q[0],q[1])}g.closePath()}
 else{g.moveTo(P[0][0],P[0][1]);for(let i=1;i<n-1;i++){const q=m(P[i],P[i+1]);g.quadraticCurveTo(P[i][0],P[i][1],q[0],q[1])}g.lineTo(P[n-1][0],P[n-1][1])}}
const holoLine=(g,P)=>{holoSmooth(g,P,false);g.stroke()};
const holoDot=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
function holoImg(k,col){const key=k+'|'+col;let cv=HOLO_IMG.get(key);if(cv)return cv;cv=document.createElement('canvas');cv.width=cv.height=HOLO_PX;const g=cv.getContext('2d'),S=HOLO_PX/160;g.setTransform(S,0,0,S,HOLO_PX/2,HOLO_PX/2);
 const C=a=>'rgba('+col+','+a+')';g.strokeStyle=C(1);g.fillStyle=C(.16);g.lineWidth=3;g.lineJoin='round';g.lineCap='round';
 if(k===0){g.beginPath();g.arc(0,0,64,0,TAU);g.fill();g.stroke();g.lineWidth=2;g.beginPath();g.arc(0,0,52,0,TAU);g.stroke();g.lineWidth=4;g.beginPath();g.moveTo(0,-40);g.lineTo(36,26);g.lineTo(-36,26);g.closePath();g.stroke();g.beginPath();g.arc(0,6,11,0,TAU);g.stroke()}
 else if(k===1){   // microchip: corpo con piedini sui quattro lati, nucleo centrale a griglia, piste che corrono verso i piedini, tacca d'orientamento
  const A=44,np=10,st=2*A/(np+1);g.fillStyle=C(.14);g.fillRect(-A,-A,2*A,2*A);
  g.lineWidth=2;g.strokeStyle=C(1);g.fillStyle=C(.55);
  for(let i=1;i<=np;i++){const u=-A+i*st;for(const[x,y,w,h]of[[u-2.2,-A-12,4.4,12],[u-2.2,A,4.4,12],[-A-12,u-2.2,12,4.4],[A,u-2.2,12,4.4]]){g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h)}}   // piedini
  g.lineWidth=3;g.strokeRect(-A,-A,2*A,2*A);g.lineWidth=1;g.strokeStyle=C(.5);g.strokeRect(-A+5,-A+5,2*A-10,2*A-10);
  g.fillStyle=C(1);holoDot(g,-A+11,-A+11,3);   // tacca
  g.lineWidth=1.2;g.strokeStyle=C(.85);g.fillStyle=C(1);const c0=17;
  for(let i=1;i<=np;i++){const u=-A+i*st,v=clamp(u*.42,-c0+3,c0-3),m=(A+c0)/2+(i%3)*3;   // piste: dal nucleo, un gomito, fino al piedino
   for(const[sx,sy]of[[1,0],[-1,0],[0,1],[0,-1]]){const P=sx?[[sx*c0,v],[sx*m,v],[sx*(m+6),u],[sx*A,u]]:[[v,sy*c0],[v,sy*m],[u,sy*(m+6)],[u,sy*A]];
    g.beginPath();g.moveTo(P[0][0],P[0][1]);for(const p of P.slice(1))g.lineTo(p[0],p[1]);g.stroke();if(i%2)holoDot(g,P[2][0],P[2][1],1.6)}}
  g.fillStyle=C(.3);g.fillRect(-c0,-c0,2*c0,2*c0);g.lineWidth=2.4;g.strokeStyle=C(1);g.strokeRect(-c0,-c0,2*c0,2*c0);   // nucleo
  g.lineWidth=.8;g.strokeStyle=C(.75);for(let x=-c0+4;x<c0;x+=4){g.beginPath();g.moveTo(x,-c0+2);g.lineTo(x,c0-2);g.moveTo(-c0+2,x);g.lineTo(c0-2,x);g.stroke()}
  g.fillStyle=C(.9);g.fillRect(-7,-7,14,14);g.fillStyle=C(.25);g.fillRect(-4,-4,8,8);
  g.lineWidth=1;g.strokeStyle=C(.6);g.setLineDash([3,3]);g.strokeRect(-A-20,-A-20,2*A+40,2*A+40);g.setLineDash([]);g.fillStyle=C(1);for(const x of[-A-20,A+20])for(const y of[-A-20,A+20])holoDot(g,x,y,2)}
 else if(k===2){   // globo: meridiani e paralleli in prospettiva, continenti, città, atmosfera, anello orbitale con satelliti
  const R=58;g.fillStyle=C(.1);holoDot(g,0,0,R);g.save();g.beginPath();g.arc(0,0,R,0,TAU);g.clip();
  g.fillStyle=C(.32);g.strokeStyle=C(.9);g.lineWidth=1.4;
  for(const L of[[[-44,-30],[-30,-40],[-12,-36],[-8,-24],[-20,-14],[-24,-2],[-16,6],[-22,10],[-34,0],[-42,-10],[-50,-14]],[[-20,12],[-10,14],[-6,26],[-12,40],[-18,50],[-22,38],[-26,24]],
    [[4,-40],[18,-44],[32,-38],[46,-34],[52,-20],[40,-14],[34,-4],[22,-8],[12,-16],[2,-22],[-2,-32]],[[8,-8],[22,-2],[26,14],[18,30],[10,26],[6,10],[2,-2]],[[36,22],[50,18],[56,28],[44,36],[34,32]],[[-50,44],[-30,52],[0,56],[26,52],[40,48],[10,62],[-30,62]]]){holoSmooth(g,L,true);g.fill();g.stroke()}
  g.lineWidth=.9;g.strokeStyle=C(.75);for(let i=1;i<6;i++){const rx=R*Math.cos(i*Math.PI/12*2);g.beginPath();g.ellipse(0,0,Math.abs(R*Math.sin(i*Math.PI/6)),R,0,0,TAU);g.stroke()}
  for(let i=-5;i<=5;i++){const y=i*R/6*1.0,w=Math.sqrt(Math.max(0,R*R-y*y));g.beginPath();g.ellipse(0,y,w,w*.14,0,0,Math.PI);g.stroke()}
  g.fillStyle=C(1);const cities=[[-30,-22],[-16,-6],[14,-30],[30,-24],[18,6],[44,26],[-14,30],[40,-20],[-38,-6],[0,-34]];for(const p of cities)holoDot(g,p[0],p[1],1.8);
  g.lineWidth=.8;g.strokeStyle=C(.85);g.beginPath();for(let i=0;i<cities.length-1;i+=2){const a=cities[i],b=cities[i+1];g.moveTo(a[0],a[1]);g.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-14,b[0],b[1])}g.stroke();   // rotte fra le città
  const sh=g.createRadialGradient(-20,-20,R*.2,0,0,R);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=sh;g.fillRect(-R,-R,2*R,2*R);g.restore();
  g.lineWidth=2.6;g.strokeStyle=C(1);g.beginPath();g.arc(0,0,R,0,TAU);g.stroke();g.lineWidth=1;g.strokeStyle=C(.45);g.beginPath();g.arc(0,0,R+5,0,TAU);g.stroke();   // bordo e atmosfera
  for(let i=0;i<36;i++){const a=i*TAU/36,l=i%3?2:5;g.beginPath();g.moveTo(Math.cos(a)*(R+8),Math.sin(a)*(R+8));g.lineTo(Math.cos(a)*(R+8+l),Math.sin(a)*(R+8+l));g.stroke()}   // tacche di misura
  g.save();g.rotate(-.35);g.lineWidth=1.5;g.strokeStyle=C(.9);g.beginPath();g.ellipse(0,0,78,16,0,Math.PI*.98,Math.PI*2.02);g.stroke();g.strokeStyle=C(.35);g.beginPath();g.ellipse(0,0,78,16,0,0,Math.PI);g.stroke();   // anello orbitale (dietro più tenue)
  g.fillStyle=C(1);for(const a of[3.6,4.4,5.5]){const x=Math.cos(a)*78,y=Math.sin(a)*16;g.fillRect(x-3,y-1.5,6,3);g.fillRect(x-1,y-4,2,8)}g.restore()}
 else if(k===3){   // moto pesante di lato (verso destra): grosse ruote a disco ben in vista, forcella, forcellone, motore, carenatura bassa e lunga sopra le ruote, parabrezza, doppio faro
  const wheel=(x,y,r)=>{g.fillStyle=C(.16);holoDot(g,x,y,r);g.lineWidth=3.4;g.strokeStyle=C(1);g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();
   g.lineWidth=1.1;g.strokeStyle=C(.75);for(let i=0;i<28;i++){const a=i*TAU/28;g.beginPath();g.moveTo(x+Math.cos(a)*(r-5),y+Math.sin(a)*(r-5));g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.stroke()}   // battistrada
   g.lineWidth=2;g.strokeStyle=C(1);g.beginPath();g.arc(x,y,r-7,0,TAU);g.stroke();g.fillStyle=C(.28);holoDot(g,x,y,r-7);
   g.lineWidth=1.2;g.strokeStyle=C(.85);g.beginPath();g.arc(x,y,r*.45,0,TAU);g.stroke();for(let i=0;i<8;i++){const a=i*TAU/8+.2;g.beginPath();g.moveTo(x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2);g.lineTo(x+Math.cos(a)*(r-8),y+Math.sin(a)*(r-8));g.stroke()}   // disco, razze
   g.fillStyle=C(1);holoDot(g,x,y,3.6)};
  g.save();g.scale(.86,.86);g.translate(-2,-8);
  const RW=[-50,30,27],FW=[54,30,27];
  g.lineWidth=4;g.strokeStyle=C(.9);holoLine(g,[[RW[0],RW[1]],[-26,22],[-12,18]]);g.lineWidth=3.2;holoLine(g,[[FW[0],FW[1]],[46,8],[38,-14]]);g.lineWidth=1.4;holoLine(g,[[FW[0]+5,FW[1]-2],[51,6],[44,-14]]);   // forcellone e forcella
  wheel(...RW);wheel(...FW);
  g.fillStyle=C(.32);g.strokeStyle=C(.95);g.lineWidth=1.6;g.beginPath();g.roundRect(-18,4,38,26,5);g.fill();g.stroke();g.lineWidth=1;for(let x=-13;x<18;x+=4.5){g.beginPath();g.moveTo(x,7);g.lineTo(x,27);g.stroke()}   // motore con alette
  g.lineWidth=3.4;g.strokeStyle=C(.95);holoLine(g,[[-16,28],[-30,34],[-58,30],[-84,14]]);g.lineWidth=1.2;holoLine(g,[[-16,23],[-32,28],[-58,25],[-84,10]]);   // scarico
  const Bd=[[-86,4],[-82,-6],[-68,-12],[-50,-9],[-32,-9],[-24,-17],[-12,-25],[8,-27],[22,-24],[32,-22],[52,-20],[70,-12],[84,-2],[86,8],[78,10],[64,2],[46,-2],[30,2],[22,4],[-20,4],[-32,0],[-58,-1],[-74,4],[-80,8]];
  holoSmooth(g,Bd,true);g.fillStyle=C(.24);g.fill();g.save();g.clip();g.lineWidth=.8;g.strokeStyle=C(.4);for(let y=-30;y<12;y+=3.5){g.beginPath();g.moveTo(-90,y);g.lineTo(90,y);g.stroke()}g.restore();
  g.lineWidth=3;g.strokeStyle=C(1);holoSmooth(g,Bd,true);g.stroke();
  g.lineWidth=2.4;g.beginPath();g.arc(FW[0],FW[1],FW[2]+5,Math.PI*1.1,Math.PI*1.9);g.stroke();g.beginPath();g.arc(RW[0],RW[1],RW[2]+4,Math.PI*1.15,Math.PI*1.6);g.stroke();   // parafanghi
  g.lineWidth=1.4;g.strokeStyle=C(.9);holoLine(g,[[-66,-12],[-60,-16],[-34,-14],[-26,-11]]);   // sella
  holoLine(g,[[-8,-21],[10,-23],[22,-18],[24,-4]]);holoLine(g,[[34,-18],[58,-12],[76,-2]]);holoLine(g,[[-66,-4],[-40,-4]]);   // pannelli
  g.fillStyle=C(.4);g.beginPath();g.moveTo(26,-22);g.lineTo(34,-40);g.lineTo(40,-39);g.lineTo(36,-22);g.closePath();g.fill();g.lineWidth=1.6;g.stroke();   // parabrezza
  g.lineWidth=2.2;holoLine(g,[[18,-27],[26,-31],[30,-30]]);   // manubrio
  g.fillStyle=C(1);holoDot(g,84,1,3);holoDot(g,82,7,2.2);g.fillRect(-87,-2,3,7);for(let i=0;i<4;i++)g.fillRect(-2+i*6,-22-i*1.2,3,2.4);   // fari, fanale, prese d'aria
  g.restore();g.lineWidth=1.4;g.strokeStyle=C(.85);g.beginPath();g.ellipse(0,52,70,6,0,0,TAU);g.stroke();g.strokeStyle=C(.35);g.beginPath();g.ellipse(0,52,78,8,0,0,TAU);g.stroke()}   // anelli della base
 else{   // sigla "DD": due D a contorno doppio, la seconda più in basso e sovrapposta
  const D=(x,y)=>{const p=new Path2D();p.moveTo(x-22,y-36);p.lineTo(x,y-36);p.bezierCurveTo(x+32,y-36,x+32,y+36,x,y+36);p.lineTo(x-22,y+36);p.closePath();p.moveTo(x-10,y-24);p.lineTo(x-1,y-24);p.bezierCurveTo(x+17,y-24,x+17,y+24,x-1,y+24);p.lineTo(x-10,y+24);p.closePath();return p};
  const A=D(-22,-9),Bd=D(18,9);
  for(const[p,a]of[[A,.2],[Bd,.26]]){g.fillStyle=C(a);g.fill(p,'evenodd')}
  g.save();g.clip(Bd,'evenodd');g.lineWidth=.9;g.strokeStyle=C(.5);for(let x=-60;x<80;x+=5){g.beginPath();g.moveTo(x,-60);g.lineTo(x+40,60);g.stroke()}g.restore();   // tratteggio nella seconda D
  g.lineWidth=3;g.strokeStyle=C(1);g.stroke(A);g.stroke(Bd);g.lineWidth=1;g.strokeStyle=C(.5);g.save();g.translate(-3,3);g.stroke(A);g.restore();g.save();g.translate(-3,3);g.stroke(Bd);g.restore();   // contorno doppio (spessore)
  g.lineWidth=1.2;g.strokeStyle=C(.8);g.beginPath();g.moveTo(-62,52);g.lineTo(62,52);g.moveTo(-62,-56);g.lineTo(62,-56);g.stroke();g.fillStyle=C(1);for(const x of[-62,62])for(const y of[-56,52])holoDot(g,x,y,2)}   // linee di inquadratura
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.5)';for(let y=0;y<HOLO_PX;y+=4)g.fillRect(0,y,HOLO_PX,1.6);   // righe di scansione
 HOLO_IMG.set(key,cv);return cv}
// fascio di luce dal proiettore alla figura (immagine 64×128 pronta, un colore)
const HOLO_BEAM=new Map();
function holoBeam(col){let cv=HOLO_BEAM.get(col);if(cv)return cv;cv=document.createElement('canvas');cv.width=64;cv.height=128;const g=cv.getContext('2d'),gr=g.createLinearGradient(0,128,0,0);
 gr.addColorStop(0,'rgba('+col+',.55)');gr.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gr;g.beginPath();g.moveTo(29,128);g.lineTo(35,128);g.lineTo(64,0);g.lineTo(0,0);g.closePath();g.fill();HOLO_BEAM.set(col,cv);return cv}
// ogni fotogramma (strato aereo): fascio e figura, sospesa sopra il proiettore (spostata come le cose in alto, verso nord-ovest), con tremolio e qualche disturbo
function holoDraw(ldt){if(!HOLO.length)return;const VW=W/zoom,VH=H/zoom,t=performance.now()/1000,dx=-HOLO_UP*.6,dy=-HOLO_UP;
 for(const o of HOLO){if(o.dead)continue;const x=o.x+dx,y=o.y+dy;if(x<camX-HOLO_R-60||x>camX+VW+HOLO_R+60||y<camY-HOLO_R-60||y>camY+VH+HOLO_R+60)continue;
  const tg=seen(o.x,o.y,true)?1:0;o.va+=(tg-o.va)*Math.min(1,8*ldt);if(o.va<.03)continue;
  const col=HOLO_C[o.hc|0],u=t+o.ph,gl=Math.sin(u*1.3)*Math.sin(u*3.1)>.93,fl=.72+.12*Math.sin(u*17)+.08*Math.sin(u*5.3);   // gl: disturbo di un attimo
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=o.va*.5;
  const L=Math.hypot(dx,dy)+HOLO_R*.6;ctx.save();ctx.translate(o.x,o.y);ctx.rotate(Math.atan2(dy,dx)+Math.PI/2);ctx.drawImage(holoBeam(col),-HOLO_R*.55,-L,HOLO_R*1.1,L);ctx.restore();   // fascio
  ctx.globalAlpha=o.va*fl*(gl?.45:1);ctx.translate(x+(gl?(Math.random()-.5)*10:0),y+Math.sin(u*.8)*4);
  ctx.scale(1,Math.max(.12,Math.abs(Math.cos(u*.6))));   // tutte le figure ruotano su se stesse: si appiattiscono in verticale, la larghezza resta piena
  const im=holoImg(o.hk|0,col);ctx.drawImage(im,-HOLO_R,-HOLO_R,HOLO_R*2,HOLO_R*2);ctx.restore()}}
// ===== navi (ostacolo 'ship'): immagine pronta per nave, colore e risoluzione · v 0 portacontainer · 1 petroliera · 2 militare (anche la nave nemica, nel colore dell'AI)
// scafo con volume (fianchi in ombra), schiuma lungo la linea di galleggiamento, ponte a piastre con le giunzioni, parapetto, bitte e verricelli,
// carico (container con le nervature, serbatoi sferici con le tubature, celle di lancio ed eliporto), cassero con le finestre, fumaiolo, radar e scialuppe
const SHIP_IMG=new Map();
function shipImg(o,v,AC){const z=Math.min(2,Math.max(1,Math.ceil(zoom*(cv.width/W)*2)/2)),k=(o.id|0)+'|'+v+'|'+(AC||'')+'|'+z+'|'+(o.w|0)+'x'+(o.h|0);let im=SHIP_IMG.get(k);if(im)return im;
 if(SHIP_IMG.size>16){for(const q of SHIP_IMG.values())q.width=0;SHIP_IMG.clear()}
 const hw=o.w/2+6,hh=o.h/2+6;im=document.createElement('canvas');im.width=Math.ceil(hw*2*z);im.height=Math.ceil(hh*2*z);im.hw=hw;im.hh=hh;
 const g=im.getContext('2d'),keep=ctx;g.setTransform(z,0,0,z,hw*z,hh*z);g.lineJoin='round';ctx=g;try{shipArt(g,o,v,AC)}finally{ctx=keep}
 SHIP_IMG.set(k,im);return im}   // il crepuscolo lo mette duskVeil sopra, come prima
function shipArt(g,o,v,AC){const vs=o.pr[0].vs,hw=o.w/2,hh=o.h/2,a=hw*.9,b=hh*.7,id=o.id|0,
  hull=AC?shade(AC,-.35):['#2f3c48','#7a2d27','#5a6670'][v%3],deck=AC?shade(AC,-.1):['#4c5b69','#a45a3a','#7f8c96'][v%3];
 const path=(k,ky)=>{g.beginPath();vs.forEach((p,i)=>i?g.lineTo(p[0]*k,p[1]*ky):g.moveTo(p[0]*k,p[1]*ky));g.closePath()};
 if(v==3){subArt(g,hw,hh,id);return}   // sottomarino parzialmente emerso
 // schiuma attorno allo scafo e onda di prua
 path(1,1);g.strokeStyle='rgba(220,240,255,.22)';g.lineWidth=5;g.stroke();g.strokeStyle='rgba(220,240,255,.35)';g.lineWidth=2;g.stroke();
 const bx=Math.max(...vs.map(p=>p[0]));g.strokeStyle='rgba(230,245,255,.3)';g.lineWidth=1.5;g.lineCap='round';g.beginPath();for(const s of[-1,1]){g.moveTo(bx+2,0);g.quadraticCurveTo(bx-hh*.6,s*hh*1.15,bx-hh*1.6,s*hh*1.25)}g.stroke();
 // scafo con volume: fianchi in ombra, chiglia appena più chiara
 path(1,1);g.fillStyle='#000';g.fill();g.lineWidth=5;g.strokeStyle='#000';g.stroke();g.fillStyle=hull;g.fill();
 g.save();path(1,1);g.clip();let G=g.createLinearGradient(0,-hh,0,hh);G.addColorStop(0,'rgba(0,0,0,.4)');G.addColorStop(.25,'rgba(0,0,0,.05)');G.addColorStop(.5,'rgba(255,255,255,.06)');G.addColorStop(.75,'rgba(0,0,0,.05)');G.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=G;g.fillRect(-hw-8,-hh-8,hw*2+16,hh*2+16);
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;for(let x=-hw+14;x<hw-10;x+=22){g.beginPath();g.moveTo(x,-hh);g.lineTo(x,hh);g.stroke()}   // piastre della murata
 g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;path(.97,.93);g.stroke();g.restore();
 // ponte: piastre, giunzioni, ombra sotto il parapetto
 path(.9,.72);g.fillStyle=deck;g.fill();g.save();path(.9,.72);g.clip();
 G=g.createLinearGradient(0,-hh*.72,0,hh*.72);G.addColorStop(0,'rgba(0,0,0,.3)');G.addColorStop(.18,'rgba(0,0,0,0)');G.addColorStop(.82,'rgba(0,0,0,0)');G.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=G;g.fillRect(-hw,-hh,hw*2,hh*2);
 g.strokeStyle='rgba(0,0,0,.1)';g.lineWidth=.5;g.beginPath();for(let y=-hh*.72+4;y<hh*.72;y+=4.5){g.moveTo(-hw,y);g.lineTo(hw,y)}for(let x=-hw;x<hw;x+=16){g.moveTo(x,-hh);g.lineTo(x,hh)}g.stroke();g.restore();
 g.setLineDash([2,2.5]);g.strokeStyle='rgba(230,235,240,.55)';g.lineWidth=.8;path(.88,.68);g.stroke();g.setLineDash([]);   // parapetto
 // prua: verricelli dell'ancora, bitte, marca di prua
 const px=bx*.9;fC(g,px-hh*.5,-hh*.22,hh*.13,'#2a2e34');fC(g,px-hh*.5,hh*.22,hh*.13,'#2a2e34');fC(g,px-hh*.5,-hh*.22,hh*.06,'#7a828c');fC(g,px-hh*.5,hh*.22,hh*.06,'#7a828c');
 sL(g,[[px-hh*.5,-hh*.22],[px-hh*.15,-hh*.05]],'#111',1);sL(g,[[px-hh*.5,hh*.22],[px-hh*.15,hh*.05]],'#111',1);   // catene
 for(let x=-hw*.8;x<a*.6;x+=hw*.22)for(const s of[-1,1]){fC(g,x,s*hh*.6,1.3,'#1a1d22');fC(g,x+2.6,s*hh*.6,1.3,'#1a1d22')}   // bitte
 if(v==0){   // portacontainer: file di container con nervature e ombra, ponti di rizzaggio
  for(let i=0;i<7;i++)for(let j=-1;j<=1;j+=2){const x=-a*.55+i*a*.17,y=j<0?-b*.84:b*.08,w=a*.15,h=b*.74,cc=CONT_COL[(id+i*3+j+9)%CONT_COL.length];
   g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x+1.2,y+1.2,w,h);g.fillStyle=cc;g.fillRect(x,y,w,h);
   g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=.5;g.beginPath();for(let q=1;q<6;q++){g.moveTo(x+w*q/6,y);g.lineTo(x+w*q/6,y+h)}g.stroke();
   g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x,y,w,1);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,y+h-1,w,1);g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.6;g.strokeRect(x,y,w,h)}
  for(let i=0;i<=7;i++){const x=-a*.55+i*a*.17-a*.01;g.fillStyle='#e6b422';g.fillRect(x,-b*.9,a*.012+1,b*1.8)}}   // ponti di rizzaggio gialli
 else if(v==1){   // petroliera: serbatoi sferici con la luce, tubature e valvole sulla passerella
  g.strokeStyle='#2b3138';g.lineWidth=3;g.beginPath();g.moveTo(-a*.55,0);g.lineTo(a*.55,0);g.stroke();g.strokeStyle='#d0d6da';g.lineWidth=1.4;g.stroke();
  for(const s of[-1,1]){g.strokeStyle='#6a7078';g.lineWidth=1;g.beginPath();g.moveTo(-a*.55,s*b*.46);g.lineTo(a*.5,s*b*.46);g.stroke()}
  for(let i=0;i<5;i++){const x=-a*.4+i*a*.2,r=b*.34;fC(g,x+1.5,1.5,r,'rgba(0,0,0,.35)');const R=g.createRadialGradient(x-r*.35,-r*.35,r*.1,x,0,r);R.addColorStop(0,'#5a636e');R.addColorStop(.6,'#2b3138');R.addColorStop(1,'#15191e');g.fillStyle=R;g.beginPath();g.arc(x,0,r,0,TAU);g.fill();g.strokeStyle='#000';g.lineWidth=.8;g.stroke();
   fC(g,x,0,r*.22,'#c8ccd2');fC(g,x,0,r*.1,'#3a3f46');for(const s of[-1,1])fC(g,x+r*.75,s*b*.46,1.4,'#c0392b')}}   // boccaporto e valvole rosse
 else{   // militare: celle di lancio, eliporto, cerchio di manovra (le torrette sono dal vivo)
  const cx=-a*.35;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.arc(cx,0,b*.62,0,TAU);g.fill();g.strokeStyle='#cfd8dc';g.lineWidth=2;g.beginPath();g.arc(cx,0,b*.5,0,TAU);g.stroke();
  g.strokeStyle='#cfd8dc';g.lineWidth=1.6;g.beginPath();g.moveTo(cx-b*.22,-b*.18);g.lineTo(cx+b*.22,-b*.18);g.moveTo(cx-b*.22,b*.18);g.lineTo(cx+b*.22,b*.18);g.moveTo(cx,-b*.18);g.lineTo(cx,b*.18);g.stroke();   // H dell'eliporto
  const vx=a*.28,cw=b*.16;for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=vx-cw*1.5+i*cw,y=-cw+j*cw;g.fillStyle='#2a3036';g.fillRect(x,y,cw-.8,cw-.8);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x,y,cw-.8,.8)}   // celle di lancio
  for(const s of[-1,1]){fC(g,a*.75,s*b*.5,b*.14,'#5a6670');fC(g,a*.75,s*b*.5,b*.07,'#2a3036')}}   // mitragliere di prua
 // cassero a poppa: blocco bianco con finestre, tetto, fumaiolo, radar, scialuppe
 const sx=-hw*.9,sw=a*.3;g.fillStyle='rgba(0,0,0,.4)';g.fillRect(sx+2,-b*.5+2,sw,b);
 g.fillStyle='#e8e4dc';g.fillRect(sx,-b*.5,sw,b);g.fillStyle='#cfcac0';g.fillRect(sx+sw*.12,-b*.4,sw*.76,b*.8);g.strokeStyle='#000';g.lineWidth=.8;g.strokeRect(sx,-b*.5,sw,b);
 g.fillStyle='#24415a';g.fillRect(sx+sw*.86,-b*.44,sw*.1,b*.88);g.fillStyle='rgba(160,210,240,.5)';for(let y=-b*.4;y<b*.4;y+=b*.12)g.fillRect(sx+sw*.87,y,sw*.08,b*.07);   // plancia con i vetri
 g.fillStyle='#3a6a8a';g.fillRect(sx+2,-b*.35,5,b*.7);
 const fx=sx+sw*.35;g.fillStyle='#2a2e34';g.beginPath();g.ellipse(fx,0,sw*.16,b*.22,0,0,TAU);g.fill();g.fillStyle=AC||['#c0392b','#2a5db0','#c0392b'][v%3];g.beginPath();g.ellipse(fx,0,sw*.12,b*.18,0,0,TAU);g.fill();g.fillStyle='#111';g.beginPath();g.ellipse(fx,0,sw*.06,b*.1,0,0,TAU);g.fill();   // fumaiolo con la fascia
 fC(g,sx+sw*.65,0,b*.12,'#f4f4f4');g.strokeStyle='#888';g.lineWidth=.6;g.beginPath();g.arc(sx+sw*.65,0,b*.12,0,TAU);g.stroke();sL(g,[[sx+sw*.65,-b*.3],[sx+sw*.65,b*.3]],'#555',1);   // radar e albero
 for(const s of[-1,1]){g.fillStyle='#e67e22';g.beginPath();g.ellipse(sx+sw*.5,s*(b*.5+2.6),sw*.22,2,0,0,TAU);g.fill();g.strokeStyle='#000';g.lineWidth=.5;g.stroke()}   // scialuppe
 fC(g,sx+sw*.9,-b*.52,1.2,'#ff3030');fC(g,sx+sw*.9,b*.52,1.2,'#30ff70')}   // luci di via: rossa a sinistra, verde a destra
// SOTTOMARINO parzialmente emerso (nave v 3, prua verso +x): scafo a sigaro che affiora solo nel mezzo, le estremità sfumano sott'acqua,
// schiuma e onda di prua, scia; ponte con passerella antiscivolo, portelli, celle di lancio, torretta con i timoni e gli alberi, timone di coda che spunta a poppa
function subArt(g,hw,hh,id){hh*=1.45;const R=rng((id*7919+31)>>>0),L=hw*.96,r=hh*.62,col=['#1d2329','#242a2f','#1b2026'][id%3],dark='#0c0f12',
  cap=(k)=>{g.beginPath();g.moveTo(-L*k,-r*k*.0);g.ellipse(0,0,L*k,r*k,0,0,TAU)};
 // acqua mossa sopra le estremità sommerse: ombra scura del corpo sotto il pelo dell'acqua
 g.fillStyle='rgba(5,12,20,.35)';g.beginPath();g.ellipse(0,0,L*1.04,r*1.05,0,0,TAU);g.fill();
 // schiuma lungo i fianchi emersi, onda di prua e scia di poppa
 g.lineCap='round';g.strokeStyle='rgba(225,242,255,.3)';g.lineWidth=2.2;g.beginPath();for(const s of[-1,1]){g.moveTo(-L*.62,s*r*.92);g.quadraticCurveTo(0,s*r*1.08,L*.62,s*r*.9)}g.stroke();
 g.strokeStyle='rgba(235,248,255,.45)';g.lineWidth=1.6;g.beginPath();for(const s of[-1,1]){g.moveTo(L*.66,0);g.quadraticCurveTo(L*.55,s*r*1.12,L*.15,s*r*1.2)}g.stroke();
 g.strokeStyle='rgba(225,242,255,.22)';g.lineWidth=3;g.beginPath();for(const s of[-1,1]){g.moveTo(-L*.7,s*r*.4);g.quadraticCurveTo(-L*.95,s*r*.7,-hw*1.0,s*r*1.0)}g.stroke();
 // scafo: un sigaro, chiaro solo dove affiora (gradiente lungo l'asse verso il colore dell'acqua alle estremità)
 g.save();cap(1);g.clip();
 let G=g.createLinearGradient(-L,0,L,0);G.addColorStop(0,'rgba(20,40,58,1)');G.addColorStop(.12,'rgba(20,40,58,1)');G.addColorStop(.26,col);G.addColorStop(.78,col);G.addColorStop(.9,'rgba(20,40,58,1)');G.addColorStop(1,'rgba(20,40,58,1)');g.fillStyle=G;g.fillRect(-L,-r,2*L,2*r);
 G=g.createLinearGradient(0,-r,0,r);G.addColorStop(0,'rgba(0,0,0,.55)');G.addColorStop(.3,'rgba(255,255,255,.05)');G.addColorStop(.45,'rgba(255,255,255,.12)');G.addColorStop(.7,'rgba(0,0,0,.08)');G.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=G;g.fillRect(-L,-r,2*L,2*r);   // volume del cilindro, luce da nord-ovest
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.6;g.beginPath();for(let x=-L*.6;x<L*.65;x+=hh*.55){g.moveTo(x,-r);g.lineTo(x,r)}g.stroke();   // anelli delle sezioni
 // pelo dell'acqua sopra le estremità: velo d'acqua con increspature
 for(const s of[-1,1]){G=g.createLinearGradient(s*L*.48,0,s*L,0);G.addColorStop(0,'rgba(40,80,110,0)');G.addColorStop(.6,'rgba(40,80,110,.55)');G.addColorStop(1,'rgba(40,80,110,.85)');g.fillStyle=G;g.fillRect(Math.min(s*L*.48,s*L),-r,L*.52,2*r)}
 g.strokeStyle='rgba(210,235,255,.18)';g.lineWidth=.8;g.beginPath();for(let i=0;i<10;i++){const s=i&1?1:-1,x=s*L*(.62+R()*.32),y=(R()-.5)*r*1.6;g.moveTo(x-4,y);g.quadraticCurveTo(x,y-1.5,x+4,y)}g.stroke();
 g.restore();
 // ponte: passerella antiscivolo con i bordi, portelli e bitte a scomparsa
 const dw=r*.42,x0=-L*.52,x1=L*.55;g.fillStyle='#14181c';g.fillRect(x0,-dw,x1-x0,dw*2);g.fillStyle='rgba(255,255,255,.05)';for(let x=x0+2;x<x1;x+=3)g.fillRect(x,-dw+1,1,dw*2-2);
 g.fillStyle='rgba(255,255,255,.14)';g.fillRect(x0,-dw,x1-x0,.8);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(x0,dw-.8,x1-x0,.8);
 for(const x of[L*.42,-L*.42,L*.05]){fC(g,x,0,dw*.55,'#0e1114');fC(g,x,0,dw*.4,'#2c343c');fC(g,x-dw*.12,-dw*.12,dw*.12,'rgba(255,255,255,.18)')}   // portelli
 // celle di lancio dietro la torretta: due file di portelli tondi
 for(let i=0;i<6;i++)for(const s of[-1,1]){const x=-L*.12-i*hh*.42,y=s*dw*.52;fC(g,x,y,dw*.36,'#0b0e10');fC(g,x,y,dw*.28,'#262d34');g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=.5;g.beginPath();g.arc(x,y,dw*.28,Math.PI,Math.PI*1.5);g.stroke()}
 // torretta: ombra, corpo a goccia con la luce, timoni laterali, plancia, alberi (periscopi, antenne)
 const tx=L*.22,tl=hh*1.35,tw=r*.72;g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(tx+3,4,tl,tw,0,0,TAU);g.fill();
 for(const s of[-1,1]){g.beginPath();g.moveTo(tx+hh*.2,s*tw*.6);g.lineTo(tx+hh*.12,s*r*1.25);g.lineTo(tx-hh*.12,s*r*1.25);g.lineTo(tx-hh*.22,s*tw*.6);g.closePath();g.fillStyle='rgba(0,0,0,.4)';g.save();g.translate(2.5,3.5);g.fill();g.restore();g.fillStyle=s<0?'#2e363e':'#1a1f24';g.fill();g.strokeStyle=dark;g.lineWidth=.8;g.stroke()}   // timoni di torretta, rastremati
 g.beginPath();g.moveTo(tx+tl,0);g.bezierCurveTo(tx+tl*.6,-tw*1.05,tx-tl*.8,-tw,tx-tl,0);g.bezierCurveTo(tx-tl*.8,tw,tx+tl*.6,tw*1.05,tx+tl,0);g.closePath();
 G=g.createLinearGradient(tx-tl*.3,-tw,tx+tl*.2,tw);G.addColorStop(0,'#3a434c');G.addColorStop(.45,'#232a31');G.addColorStop(1,'#11161a');g.fillStyle=G;g.fill();g.strokeStyle=dark;g.lineWidth=1.2;g.stroke();
 g.fillStyle='#0e1215';g.beginPath();g.ellipse(tx+tl*.45,0,tl*.22,tw*.45,0,0,TAU);g.fill();g.fillStyle='rgba(120,200,240,.35)';g.fillRect(tx+tl*.42,-tw*.18,tl*.14,tw*.36);   // plancia aperta col vetro
 for(const[mx,my,mr,c2]of[[tx+tl*.05,-tw*.25,2,'#4a535c'],[tx-tl*.15,tw*.2,1.7,'#3e464e'],[tx-tl*.35,-tw*.1,1.5,'#555e67'],[tx-tl*.55,tw*.05,1.3,'#3e464e']]){fC(g,mx+1.2,my+1.2,mr,'rgba(0,0,0,.5)');fC(g,mx,my,mr,c2);fC(g,mx-mr*.3,my-mr*.3,mr*.4,'rgba(255,255,255,.35)')}   // alberi
 fC(g,tx-tl*.7,0,1.1,'#ff3030');fC(g,tx+tl*.85,0,1,'#f4f4f4');   // luci
 // timone di coda che spunta dall'acqua a poppa, con la sua scia
 const sx=-L*.86;g.fillStyle='rgba(0,0,0,.4)';g.fillRect(sx+2,-1+3,hh*.5,3);g.fillStyle='#20262c';g.fillRect(sx,-1.6,hh*.5,3.2);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(sx,-1.6,hh*.5,.8);
 g.strokeStyle='rgba(230,245,255,.4)';g.lineWidth=1.2;g.beginPath();g.moveTo(sx,-3);g.quadraticCurveTo(sx-hh*.4,-5,sx-hh*.9,-7);g.moveTo(sx,3);g.quadraticCurveTo(sx-hh*.4,5,sx-hh*.9,7);g.stroke()}
// torretta della nave militare (dal vivo: ruota): base corazzata con l'ombra, guscio con la luce, due canne con il riflesso
function shipTurret(c,b,i){const r=b*.42;fC(c,2,2,r,'rgba(0,0,0,.35)');fC(c,0,0,r,'#2a3036');const R=c.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,r*.9);R.addColorStop(0,'#5a6670');R.addColorStop(1,'#38424a');c.fillStyle=R;c.beginPath();c.arc(0,0,r*.84,0,TAU);c.fill();
 c.strokeStyle='#000';c.lineWidth=1;c.stroke();for(const y of[-2.2,2.2]){c.fillStyle='#1d2227';c.fillRect(r*.3,y-1.5,b*1.1-r*.3,3);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(r*.3,y-1.5,b*1.1-r*.3,.8);c.fillStyle='#111';c.fillRect(b*1.1-2,y-1.9,2.4,3.8)}
 c.fillStyle='#22282e';c.fillRect(-r*.4,-r*.25,r*.5,r*.5);fC(c,-r*.15,0,r*.12,i?'#ffb03a':'#ff3030');c.restore()}
// ===== portaerei e astronave: tutto il disegno fermo in un'immagine pronta per nave (BIG_IMG), fatta una volta sola a risoluzione fissa,
// disegnata con un solo drawImage dentro il contesto già ruotato della nave (si muove insieme alle parti dal vivo: niente vibrazioni)
const BIG_IMG=new Map(),BIG_M=26;   // BIG_M: margine attorno alla sagoma (schiuma, scia, ombre)
function bigDraw(c,o,key,art){const k=key+'|'+(o.id|0)+'|'+(o.w|0)+'x'+(o.h|0)+'|'+(o.v|0);let im=BIG_IMG.get(k);
 if(!im){if(BIG_IMG.size>12){for(const q of BIG_IMG.values())q.width=0;BIG_IMG.clear()}const z=typeof MOBILE!=='undefined'&&MOBILE?1.5:2,w=o.w+BIG_M*2,h=o.h+BIG_M*2;
  im=document.createElement('canvas');im.width=Math.ceil(w*z);im.height=Math.ceil(h*z);const g=im.getContext('2d');g.setTransform(z,0,0,z,w/2*z,h/2*z);g.lineJoin='round';g.lineCap='round';
  const keep=ctx;ctx=g;try{art(g,o.w/2,o.h/2)}finally{ctx=keep}BIG_IMG.set(k,im)}
 c.drawImage(im,-o.w/2-BIG_M,-o.h/2-BIG_M,o.w+BIG_M*2,o.h+BIG_M*2)}
const bLG=(g,x0,y0,x1,y1,st)=>{const G=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>G.addColorStop(i/(st.length-1),c));return G};
const bPath=(g,P)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
function bPlate(g,P,col,lw,k){bPath(g,P);let y0=1e9,y1=-1e9;for(const p of P){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}k=k||.3;   // piastra con volume: centro più chiaro, bordi in ombra, contorno scuro
 g.fillStyle=bLG(g,0,y0,0,y1,[enSh(col,-k),enSh(col,.06),enSh(col,.12),enSh(col,.04),enSh(col,-k*1.1)]);g.fill();if(lw){g.strokeStyle='#0c0f13';g.lineWidth=lw;g.stroke()}}
const bRiv=(g,P,r)=>{for(const p of P){fC(g,p[0],p[1],r||1,'#15181c');fC(g,p[0]-(r||1)*.35,p[1]-(r||1)*.35,(r||1)*.45,'rgba(255,255,255,.45)')}};
function bCrates(g,x,y,a,R,n){g.save();g.translate(x,y);g.rotate(a);const C=['#8a6a3a','#6b7b3a','#5a6b7c','#7a5230'];for(let i=0;i<n;i++){const cx=(i%3)*9-9,cy=Math.floor(i/3)*9-4,cc=C[(R()*C.length)|0];   // pila di casse
  fR(g,cx+1.5,cy+1.5,8,8,'rgba(0,0,0,.35)');fR(g,cx,cy,8,8,cc);g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=.7;g.strokeRect(cx,cy,8,8);sL(g,[[cx,cy],[cx+8,cy+8]],'rgba(0,0,0,.3)',.6);fR(g,cx,cy,8,1,'rgba(255,255,255,.18)')}g.restore()}
// CIWS della portaerei: posizione, torretta dell'unità che seguono, verso a riposo
const CV_CIWS=(hw,hh)=>[[hw*.66,hh*.9,'thr',Math.PI/2],[hw*.66,-hh*.9,'thr',-Math.PI/2],[-hw*.7,hh*.9,'thr3',Math.PI/2],[-hw*.7,-hh*.9,'thr3',-Math.PI/2]];
function bigCIWS(c,x,y,a,now){c.save();c.translate(x,y);c.rotate(a);fC(c,0,0,6,'#1c242c');fC(c,-.8,-.8,4.6,'#4a5866');fC(c,0,0,3.2,'#2a3440');
 fR(c,2,-1.7,10,1.3,'#111');fR(c,2,.4,10,1.3,'#111');fR(c,2,-1.7,10,.4,'rgba(255,255,255,.3)');fC(c,-2.5,0,1,Math.sin(now/220+a)>.4?'#ff3333':'#661111');c.restore()}
// PORTAERI (prua verso +x, isola a dritta +y): scafo con volume e schiuma, ponte di volo con piastre e segni, pista angolata con cavi d'arresto,
// catapulte con i deflettori, ascensori, isola a più piani, e un ponte sempre diverso (dal seme della nave): aerei parcheggiati, trattorini, muletti, autocisterna, casse e fusti
function carrierArt(g,o,hw,hh,aw){const R=rng(((o.id|0)*7919+977)>>>0),v=o.v|0,vs=o.pr[0].vs,hullC=['#2b333c','#303842','#28323e'][v%3],deckC=['#4a525c','#4c535b','#465059'][v%3];
 const bx=Math.max(...vs.map(p=>p[0])),sx=Math.min(...vs.map(p=>p[0]));
 // acqua: schiuma lungo lo scafo, onde di prua, scia di poppa
 bPath(g,vs);g.strokeStyle='rgba(215,238,255,.16)';g.lineWidth=16;g.stroke();g.strokeStyle='rgba(225,242,255,.3)';g.lineWidth=7;g.stroke();
 g.strokeStyle='rgba(230,245,255,.3)';g.lineWidth=2.4;g.beginPath();for(const s2 of[-1,1]){g.moveTo(bx,s2*hh*.25);g.quadraticCurveTo(bx-hh*.3,s2*(hh+6),bx-hh*1.5,s2*(hh+16))}g.stroke();
 g.fillStyle=bLG(g,sx,0,sx-BIG_M,0,['rgba(230,245,255,.32)','rgba(230,245,255,0)']);g.fillRect(sx-BIG_M,-hh*.75,BIG_M,hh*1.5);
 // scafo
 bPath(g,vs);g.fillStyle='#000';g.lineWidth=5;g.strokeStyle='#05070a';g.stroke();bPlate(g,vs,hullC,0,.45);
 g.fillStyle='rgba(255,255,255,.16)';for(let x=-hw+16;x<hw*.45;x+=26)for(const s2 of[-1,1])g.fillRect(x,s2*hh*.97-1,5,2);   // oblò lungo la murata
 // ponte di volo (leggermente più stretto dello scafo a prua): piastre, macchie, segni delle ruote, ombra ai bordi
 const D=vs.map(p=>[p[0]>0?p[0]*.97:p[0]*.985,p[1]*.9]);bPlate(g,D,deckC,1.2,.22);
 g.save();bPath(g,D);g.clip();g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=.6;g.beginPath();for(let x=-hw;x<hw;x+=16){g.moveTo(x,-hh);g.lineTo(x,hh)}for(let y=-hh;y<hh;y+=11){g.moveTo(-hw,y);g.lineTo(hw,y)}g.stroke();
 for(let i=0;i<14;i++){g.fillStyle='rgba(10,10,12,'+(.06+R()*.08)+')';g.beginPath();g.ellipse(-hw*.9+R()*hw*1.7,-hh*.8+R()*hh*1.6,4+R()*10,2+R()*5,R()*3,0,TAU);g.fill()}   // macchie d'olio
 g.strokeStyle='rgba(8,8,10,.22)';for(let i=0;i<10;i++){const y=-hh*.45+R()*hh*.35,x0=-hw*.85+R()*hw*.4;g.lineWidth=1.2+R()*1.6;g.beginPath();g.moveTo(x0,y);g.lineTo(x0+hw*(.25+R()*.3),y-hh*(.05+R()*.15));g.stroke()}   // segni delle ruote all'atterraggio
 bPath(g,D);g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=12;g.stroke();g.restore();
 // pista angolata (verso sinistra, -y): bordi, linea centrale, rampa a strisce, cavi d'arresto
 const A0=[-hw*.98,-hh*.0],A1=[hw*.15,-hh*.82],an=Math.atan2(A1[1]-A0[1],A1[0]-A0[0]),L=Math.hypot(A1[0]-A0[0],A1[1]-A0[1]),Wd=hh*.62;
 g.save();g.translate(A0[0],A0[1]);g.rotate(an);g.save();bPath(g,D.map(p=>{const dx=p[0]-A0[0],dy=p[1]-A0[1];return[dx*Math.cos(-an)-dy*Math.sin(-an),dx*Math.sin(-an)+dy*Math.cos(-an)]}));g.clip();
 g.fillStyle='rgba(0,0,0,.1)';g.fillRect(0,-Wd/2,L,Wd);g.strokeStyle='rgba(240,240,235,.75)';g.lineWidth=1.6;g.beginPath();g.moveTo(0,-Wd/2);g.lineTo(L,-Wd/2);g.moveTo(0,Wd/2);g.lineTo(L,Wd/2);g.stroke();
 g.setLineDash([12,9]);g.strokeStyle='rgba(240,220,120,.85)';g.lineWidth=2;g.beginPath();g.moveTo(4,0);g.lineTo(L,0);g.stroke();g.setLineDash([]);
 for(let k=0;k<6;k++){fR(g,2,-Wd/2+k*Wd/6,8,Wd/12,k&1?'#e8e4dc':'#c0392b')}   // rampa di poppa a strisce
 g.strokeStyle='rgba(20,20,22,.7)';g.lineWidth=1.3;for(const x of[L*.16,L*.21,L*.26,L*.31]){g.beginPath();g.moveTo(x,-Wd*.42);g.lineTo(x,Wd*.42);g.stroke()}   // cavi d'arresto
 fR(g,L*.38,-Wd*.18,L*.14,Wd*.36,'rgba(240,240,235,.18)');g.restore();g.restore();
 // catapulte di prua e del mezzo, con i deflettori di getto
 for(const[y0,x0,x1]of[[hh*.22,hw*.2,hw*.92],[-hh*.08,hw*.12,hw*.9],[-hh*.45,-hw*.2,hw*.35]]){g.strokeStyle='rgba(14,14,16,.6)';g.lineWidth=2.4;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y0);g.stroke();g.strokeStyle='rgba(210,215,220,.25)';g.lineWidth=.8;g.stroke();
  fR(g,x0-8,y0-7,5,14,'#3a424c');fR(g,x0-8,y0-7,5,2,'rgba(255,255,255,.2)');g.strokeStyle='#e6b422';g.lineWidth=1;g.strokeRect(x0-8,y0-7,5,14)}
 g.strokeStyle='rgba(240,240,235,.5)';g.lineWidth=1.2;g.setLineDash([6,6]);g.beginPath();g.moveTo(-hw*.95,hh*.42);g.lineTo(hw*.9,hh*.42);g.stroke();g.setLineDash([]);   // linea di sicurezza lungo l'isola
 // ascensori: tre a dritta, uno a sinistra
 for(const[ex,ey]of[[-hw*.42,hh*.82],[hw*.24,hh*.82],[hw*.42,hh*.82],[-hw*.66,-hh*.84]]){const w2=hw*.12,h2=hh*.2;bPlate(g,[[ex-w2/2,ey-h2/2],[ex+w2/2,ey-h2/2],[ex+w2/2,ey+h2/2],[ex-w2/2,ey+h2/2]],enSh(deckC,-.08),1,.2);
  g.strokeStyle='#e6b422';g.lineWidth=1.4;g.beginPath();for(const[cx,cy,dx,dy]of[[-1,-1,1,1],[1,-1,-1,1],[1,1,-1,-1],[-1,1,1,-1]]){const px=ex+cx*w2/2,py=ey+cy*h2/2;g.moveTo(px+dx*5,py);g.lineTo(px,py);g.lineTo(px,py+dy*5)}g.stroke()}
 // numero di prua
 const num=((o.id*11)%80)+60;g.save();g.translate(hw*.62,-hh*.38);g.rotate(Math.PI/2);g.font='bold '+Math.round(hh*.32)+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(0,0,0,.35)';g.fillText(String(num),1.5,1.5);g.fillStyle='rgba(235,235,230,.62)';g.fillText(String(num),0,0);g.restore();
 // basi dei CIWS (le torrette sono dal vivo)
 for(const[x,y]of CV_CIWS(hw,hh)){fC(g,x+1.5,y+1.5,8,'rgba(0,0,0,.35)');fC(g,x,y,8,'#2a323b');g.strokeStyle='#0c0f13';g.lineWidth=1;g.beginPath();g.arc(x,y,8,0,TAU);g.stroke();bRiv(g,[[x-5,y],[x+5,y],[x,y-5],[x,y+5]],.7)}
 // isola a dritta: ombra, base, piani, vetrate, albero col radar, fumaioli, radome, luci
 {const ix=-hw*.16,iw=hw*.3,iy=hh*.6,ih=hh*.42;g.fillStyle='rgba(0,0,0,.4)';g.fillRect(ix+7,iy+6,iw,ih);
  bPlate(g,[[ix,iy],[ix+iw,iy],[ix+iw,iy+ih],[ix,iy+ih]],'#3b4450',1.4,.3);bPlate(g,[[ix+iw*.12,iy+ih*.12],[ix+iw*.92,iy+ih*.12],[ix+iw*.92,iy+ih*.85],[ix+iw*.12,iy+ih*.85]],'#4c5664',1,.25);
  bPlate(g,[[ix+iw*.55,iy+ih*.22],[ix+iw*.88,iy+ih*.22],[ix+iw*.88,iy+ih*.75],[ix+iw*.55,iy+ih*.75]],'#5a6573',1,.2);   // plancia (piano più alto)
  fR(g,ix+iw*.88,iy+ih*.24,2.6,ih*.49,'#38d0ff');fR(g,ix+iw*.88,iy+ih*.24,1,ih*.49,'rgba(255,255,255,.7)');   // vetrate verso prua
  g.fillStyle='#38d0ff';for(let k=0;k<6;k++)g.fillRect(ix+iw*(.16+k*.12),iy+ih*.14,iw*.06,1.6);
  for(const fx of[ix+iw*.22,ix+iw*.36]){fC(g,fx,iy+ih*.5,4.2,'#1c2026');fC(g,fx,iy+ih*.5,2.8,'#0a0b0d');g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=.6;g.beginPath();g.arc(fx,iy+ih*.5,4.2,3.6,5.2);g.stroke()}   // fumaioli
  sL(g,[[ix+iw*.6,iy-hh*.06],[ix+iw*.6,iy+ih*.95]],'#9aa2ad',1.2);sL(g,[[ix+iw*.6-7,iy+ih*.1],[ix+iw*.6+7,iy+ih*.1]],'#9aa2ad',1);   // albero
  fR(g,ix+iw*.6-6,iy+ih*.4,12,2.4,'#c9ced6');fR(g,ix+iw*.6-6,iy+ih*.4,12,.8,'#fff');   // antenna radar
  const rd=g.createRadialGradient(ix+iw*.74-1.5,iy+ih*.82-1.5,.5,ix+iw*.74,iy+ih*.82,4);rd.addColorStop(0,'#fff');rd.addColorStop(1,'#9aa4ae');g.fillStyle=rd;g.beginPath();g.arc(ix+iw*.74,iy+ih*.82,4,0,TAU);g.fill();   // radome
  fC(g,ix+2,iy+2,1.8,'#ff2a2a');fC(g,ix+iw-2,iy+2,1.8,'#2aff5a')}
 // ponte variabile: aerei e mezzi negli stalli (gli aerei mancano quando la portaerei si è svegliata: sono decollati)
 const AIR=['fighter','fighter','fighter','gunship','drop','shuttle','lander'],COL=['#7d8792','#6b7580','#8a949e','#5b6570'],SRV=['tug','tug','forklift','tanker','jeep'];
 const air=(x,y,a,s)=>{if(!aw)V(g,AIR[(R()*AIR.length)|0],x,y,a,COL[(R()*COL.length)|0],s*1.25)},srv=(x,y,a)=>{const k=SRV[(R()*SRV.length)|0];V(g,k,x,y,a,k==='tanker'?'#c0392b':k==='jeep'?'#556b2f':'#e6b422',.62)};
 const nb=3+((R()*2)|0);for(let i=0;i<nb;i++){const x=hw*.28+i*hw*.16;if(R()<.85)air(x,hh*.62,-2.3+R()*.3,.5)}   // stalli di prua a dritta
 const na=2+((R()*2)|0);for(let i=0;i<na;i++){const x=-hw*.86+i*hw*.17;if(R()<.85)air(x,hh*.62,-2.2+R()*.3,.5)}   // stalli di poppa a dritta
 if(R()<.7)air(hw*.55,-hh*.08,0,.5);   // un aereo sulla catapulta
 for(let i=0;i<2+((R()*3)|0);i++)srv(-hw*.3+R()*hw*.5,hh*.3+R()*hh*.15,R()*TAU);   // trattorini, muletti, autocisterna
 bCrates(g,-hw*.27,hh*.78,R()*.3,R,3+((R()*4)|0));if(R()<.7)V(g,'barrels',hw*.16,hh*.76,R()*TAU,'#c0392b',.8);if(R()<.6)V(g,'pallet',-hw*.5,-hh*.62,R(),'#8a6a3a',.9);
 if(R()<.5)bCrates(g,hw*.75,-hh*.62,R()*.4,R,2+((R()*3)|0))}
// ASTRONAVE nel bacino (prua verso +x): ombra a terra, sezione motori a poppa, due gondole-hangar laterali (una ancora a traliccio: lavori in corso),
// dorso con due torri binate, plancia rialzata, radiatori e antenne, prua corazzata a martello col cannone principale · colori e lavori diversi per nave
function cruiserArt(g,o,hw,hh){const R=rng(((o.id|0)*6151+331)>>>0),PAL=[['#3a4656','#506078','#c2652a'],['#46505a','#5e6a76','#d0a030'],['#364a58','#4a6274','#b84a3a']][(o.v|0)%3],B=PAL[0],L=PAL[1],AC=PAL[2],open=R()<.5?1:-1;
 const P=(x,y)=>[x*hw,y*hh];
 const STERN=[P(-.92,-.56),P(-.5,-.6),P(-.46,-.5),P(-.46,.5),P(-.5,.6),P(-.92,.56),P(-.95,.3),P(-.95,-.3)];
 const POD=sd=>[P(-.42,sd*.36),P(-.42,sd*.9),P(-.3,sd*.95),P(.02,sd*.95),P(.12,sd*.6),P(.12,sd*.36)];
 const SPINE=[P(-.5,-.3),P(.5,-.3),P(.52,-.22),P(.52,.22),P(.5,.3),P(-.5,.3)];
 const BOW=[P(.38,-.66),P(.78,-.62),P(.9,-.36),P(.92,-.12),P(.9,0),P(.92,.12),P(.9,.36),P(.78,.62),P(.38,.66),P(.34,.4),P(.34,-.4)];
 // ombra a terra (la nave è sollevata sui puntelli del bacino)
 g.save();g.translate(8,10);g.fillStyle='rgba(0,0,0,.38)';for(const Q of[STERN,POD(-1),POD(1),SPINE,BOW]){bPath(g,Q);g.fill()}g.restore();
 // poppa: blocco motori con quattro ugelli (il bagliore è dal vivo)
 bPlate(g,STERN,enSh(B,-.25),2);bPlate(g,[P(-.82,-.46),P(-.56,-.46),P(-.56,.46),P(-.82,.46)],B,1,.25);
 for(const y of[-.36,-.12,.12,.36]){const cx=-hw*.9,cy=y*hh;fC(g,cx,cy,15,'#07090c');const E=g.createRadialGradient(cx+4,cy-4,2,cx,cy,14);E.addColorStop(0,'#46505e');E.addColorStop(1,'#0e1217');g.fillStyle=E;g.beginPath();g.arc(cx,cy,13,0,TAU);g.fill();fC(g,cx,cy,8,'#10161c');
  g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1.2;g.beginPath();g.arc(cx,cy,11,-2.5,-.7);g.stroke();bRiv(g,[0,1,2,3,4,5,6,7].map(k=>[cx+Math.cos(k*.785)*12.5,cy+Math.sin(k*.785)*12.5]),.7);
  sL(g,[[cx+14,cy],[-hw*.56,cy]],'#5c6672',2.6);sL(g,[[cx+14,cy-1],[-hw*.56,cy-1]],'rgba(255,255,255,.2)',.6)}   // tubature dei motori
 bRiv(g,[P(-.9,-.52),P(-.52,-.56),P(-.9,.52),P(-.52,.56)],1.2);
 // gondole laterali con gli hangar (una a traliccio a vista)
 for(const sd of[-1,1]){const Q=POD(sd);if(sd===open){bPath(g,Q);g.fillStyle='rgba(20,24,30,.85)';g.fill();g.strokeStyle='#0c0f13';g.lineWidth=2;g.stroke();
   g.save();bPath(g,Q);g.clip();g.strokeStyle='#ca8a04';g.lineWidth=2.2;g.beginPath();for(let x=-hw*.42;x<hw*.14;x+=14){g.moveTo(x,sd*hh*.36);g.lineTo(x+7,sd*hh*.95);g.moveTo(x+7,sd*hh*.36);g.lineTo(x,sd*hh*.95)}g.stroke();g.strokeStyle='rgba(255,230,150,.35)';g.lineWidth=.7;g.stroke();
   g.strokeStyle='#8a6a20';g.lineWidth=3;for(const y of[.42,.66,.9])sL(g,[[-hw*.42,sd*hh*y],[hw*.1,sd*hh*y]],'#8a6a20',2.4);   // longheroni
   bPlate(g,[P(-.42,sd*.36),P(-.2,sd*.36),P(-.2,sd*.62),P(-.42,sd*.62)].map(p=>[p[0],sd<0?Math.min(p[1],-hh*.36):Math.max(p[1],hh*.36)]),B,1,.25);g.restore();   // prime piastre montate
   for(const[x,y]of[[-.1,.5],[.02,.78],[-.32,.85]])fC(g,x*hw,sd*y*hh,1.6,'#ffcc44')}   // luci da cantiere
  else{bPlate(g,Q,B,2);bPlate(g,[P(-.38,sd*.44),P(-.02,sd*.44),P(-.02,sd*.86),P(-.38,sd*.86)],L,1,.28);
   for(let x=-.33;x<-.02;x+=.075)sL(g,[[x*hw,sd*hh*.44],[x*hw,sd*hh*.86]],'rgba(0,0,0,.35)',.8);
   const hy=sd<0?-hh*.88:hh*.66;fR(g,-hw*.02,hy,hw*.11,hh*.22,'#090c10');fR(g,-hw*.02,hy+1,hw*.11,2,'rgba(90,200,255,.4)');g.strokeStyle='#e6b422';g.lineWidth=1.4;g.setLineDash([4,3]);g.strokeRect(-hw*.02,hy,hw*.11,hh*.22);g.setLineDash([]);   // bocca dell'hangar
   fR(g,-hw*.36,sd>0?hh*.9-4:-hh*.9,hw*.3,4,AC);bRiv(g,[P(-.4,sd*.4),P(-.4,sd*.9),P(.08,sd*.4)],1)}}
 // dorso
 bPlate(g,SPINE,B,2);bPlate(g,[P(-.46,-.12),P(.48,-.12),P(.48,.12),P(-.46,.12)],L,1,.2);   // colmo
 for(let x=-.42;x<.5;x+=.13)sL(g,[[x*hw,-hh*.3],[x*hw,hh*.3]],'rgba(0,0,0,.35)',.9);bRiv(g,[-.4,-.2,0,.2,.4].flatMap(x=>[[x*hw,-hh*.26],[x*hw,hh*.26]]),.9);
 for(const sd of[-1,1])for(let k=0;k<4;k++){const x=-hw*.44+k*hw*.075,y=sd<0?-hh*.28:hh*.16;g.fillStyle=bLG(g,x,y,x+hw*.06,y+hh*.12,['#2c5080','#16283f']);g.fillRect(x,y,hw*.06,hh*.12);g.strokeStyle='#6f9ad0';g.lineWidth=.7;g.strokeRect(x,y,hw*.06,hh*.12)}   // radiatori
 // torri binate sul dorso (ferme: è in cantiere)
 for(const tx of[hw*.08,hw*.3]){fC(g,tx+3,3,hh*.17,'rgba(0,0,0,.4)');const T=g.createRadialGradient(tx-4,-4,2,tx,0,hh*.17);T.addColorStop(0,enSh(L,.15));T.addColorStop(1,enSh(B,-.2));g.fillStyle=T;g.beginPath();g.arc(tx,0,hh*.17,0,TAU);g.fill();g.strokeStyle='#0c0f13';g.lineWidth=1.4;g.stroke();
  for(const y of[-3.2,3.2]){fR(g,tx+hh*.08,y-1.6,hh*.32,3.2,'#15191f');fR(g,tx+hh*.08,y-1.6,hh*.32,.9,'rgba(255,255,255,.22)');fR(g,tx+hh*.36,y-2,3,4,'#0a0c0f')}fR(g,tx-hh*.12,-2.5,hh*.12,5,'#222830')}
 // plancia rialzata
 {const x=-hw*.36,w=hw*.16,y=-hh*.2,h=hh*.4;g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x+6,y+6,w,h);bPlate(g,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],enSh(B,-.15),1.4,.3);bPlate(g,[[x+w*.15,y+h*.15],[x+w*.85,y+h*.15],[x+w*.85,y+h*.85],[x+w*.15,y+h*.85]],L,1,.25);
  fR(g,x+w*.85,y+h*.2,2.4,h*.6,'#38e0ff');fR(g,x+w*.85,y+h*.2,.9,h*.6,'rgba(255,255,255,.7)');sL(g,[[x+w*.3,y-6],[x+w*.3,y+h+6]],'#9aa2ad',1);fC(g,x+w*.3,y-6,1.6,'#ff3030');
  const rd=g.createRadialGradient(x+w*.5-1.5,-1.5,.5,x+w*.5,0,4.5);rd.addColorStop(0,'#fff');rd.addColorStop(1,'#9aa4ae');g.fillStyle=rd;g.beginPath();g.arc(x+w*.5,0,4.5,0,TAU);g.fill()}
 // prua a martello col cannone principale (il nucleo pulsa dal vivo)
 bPlate(g,BOW,B,2);bPlate(g,[P(.42,-.56),P(.74,-.52),P(.74,-.3),P(.42,-.3)],L,1,.25);bPlate(g,[P(.42,.3),P(.74,.3),P(.74,.52),P(.42,.56)],L,1,.25);
 fR(g,hw*.46,-hh*.56,7,hh*.26,AC);fR(g,hw*.46,hh*.3,7,hh*.26,AC);sL(g,[[hw*.55,-hh*.62],[hw*.55,hh*.62]],'rgba(0,0,0,.35)',.9);bRiv(g,[P(.4,-.62),P(.76,-.58),P(.4,.62),P(.76,.58)],1.1);
 const CN=g.createRadialGradient(hw*.8,-6,3,hw*.82,0,hh*.3);CN.addColorStop(0,'#2a3442');CN.addColorStop(1,'#07090c');g.fillStyle=CN;g.beginPath();g.arc(hw*.82,0,hh*.28,-Math.PI/2,Math.PI/2);g.lineTo(hw*.62,hh*.28);g.lineTo(hw*.62,-hh*.28);g.closePath();g.fill();g.strokeStyle='#0c0f13';g.lineWidth=1.6;g.stroke();
 g.strokeStyle='#38bdf8';g.lineWidth=2;g.beginPath();g.arc(hw*.82,0,hh*.2,-Math.PI/2,Math.PI/2);g.stroke();g.strokeStyle='rgba(56,189,248,.3)';g.lineWidth=5;g.stroke();
 for(const y of[-.16,.16])fR(g,hw*.64,y*hh-1,hw*.14,2,'rgba(56,189,248,.5)');   // bobine
 const num=((o.id*7)%90)+10;g.save();g.translate(hw*.58,0);g.rotate(Math.PI/2);g.font='bold '+Math.round(hh*.09)+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(235,235,230,.4)';g.fillText('BC-'+num,0,hh*.0);g.restore()}
function drawSpecial(o,f,lod){const c=ctx,t=o.shape,hw=o.w/2,hh=o.h/2,v=o.v|0;c.save();c.translate(o.x,o.y);c.rotate(o.a);
 if(t=='holo'){if(!OBS_CLN){c.save();c.translate(4,6);c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.arc(0,0,15,0,TAU);c.fill();c.restore()}holoBase(c,o);if(f<.95)crack(o,f,hw*.7,hh*.7);c.restore();return}   // proiettore di ologrammi
 const big=t=='crane'||t=='plat'||t=='ship'||t=='carrier';if(!OBS_CLN&&!(t=='ship'&&o.v==3)){   // il sottomarino ha la sua ombra nel disegno
 c.save();c.translate(big?8:5,big?12:7);c.fillStyle='rgba(0,0,0,.3)';for(const q of o.pr){qpath(c,q,0);c.fill()}c.restore()}
 c.lineJoin='round';
 if(t=='cont'){const nx=Math.max(1,Math.round(o.w/56)),ny=Math.max(1,Math.round(o.h/24)),cw=o.w/nx,ch=o.h/ny;   // container impilati: lamiera ondulata, bordo chiaro in alto, angolari, porte, ombra fra le file
  if(lod<1){c.fillStyle=CONT_COL[o.cc[0]%CONT_COL.length];c.fillRect(-hw,-hh,o.w,o.h)}
  else{c.fillStyle='#15171a';c.fillRect(-hw,-hh,o.w,o.h);
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=-hw+i*cw+1,y=-hh+j*ch+1,w=cw-2,h=ch-2,col=CONT_COL[o.cc[j*nx+i]%CONT_COL.length],dr=(o.cc[j*nx+i]>>3)&1;
    const G=c.createLinearGradient(0,y,0,y+h);G.addColorStop(0,enSh(col,.12));G.addColorStop(.5,col);G.addColorStop(1,enSh(col,-.3));c.fillStyle=G;c.fillRect(x,y,w,h);
    c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=.8;c.beginPath();for(let u=x+3;u<x+w-2;u+=3.2){c.moveTo(u,y+1.5);c.lineTo(u,y+h-1.5)}c.stroke();   // ondulazioni
    c.fillStyle='rgba(255,255,255,.22)';c.fillRect(x,y,w,1.2);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x,y+h-1.4,w,1.4);
    c.fillStyle=enSh(col,-.35);c.fillRect(dr?x+w-4:x,y,4,h);c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=.6;c.beginPath();c.moveTo(dr?x+w-2:x+2,y+1);c.lineTo(dr?x+w-2:x+2,y+h-1);c.stroke();   // porte
    c.fillStyle='#2a2d31';for(const[px,py]of[[x,y],[x+w-2.4,y],[x,y+h-2.4],[x+w-2.4,y+h-2.4]])c.fillRect(px,py,2.4,2.4)}}   // angolari
  c.strokeStyle='#111';c.lineWidth=2;c.strokeRect(-hw,-hh,o.w,o.h)}
 else if(t=='ctower'||t=='ctowerq'){const q=t=='ctowerq',r=hw,dm=f<.5?.55:1,ST=dm<1?'#4a4640':'#625c53',MR='#7a7368';   // torre del castello (rotonda o quadrata): pietra scura, merli che sporgono dalla sagoma, tetto di vetro azzurro, antenna con luce
  const mer=(x,y,a)=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#000';c.fillRect(-1,-5.2,8,10.4);c.fillStyle=MR;c.fillRect(0,-4.2,6,8.4);c.restore()};
  if(q){const n=Math.max(2,Math.round(r/9));for(let s=0;s<4;s++){const a=s*Math.PI/2;for(let i=0;i<=n;i++){const k=-r+i*2*r/n;mer(Math.cos(a)*(r-2)-Math.sin(a)*k,Math.sin(a)*(r-2)+Math.cos(a)*k,a)}}   // merli lungo i quattro lati e sugli spigoli
   c.fillStyle='#000';c.fillRect(-r-2,-r-2,2*r+4,2*r+4);c.fillStyle=ST;c.fillRect(-r,-r,2*r,2*r);c.fillStyle='#46423b';c.fillRect(-r+7,-r+7,2*r-14,2*r-14)}
  else{const n=Math.max(8,Math.round(r/4.5));for(let i=0;i<n;i++){const a=i/n*TAU;mer(Math.cos(a)*(r-2),Math.sin(a)*(r-2),a)}
   c.fillStyle='#000';c.beginPath();c.arc(0,0,r+2,0,TAU);c.fill();c.fillStyle=ST;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.fillStyle='#46423b';c.beginPath();c.arc(0,0,r-7,0,TAU);c.fill()}
  if(lod>=1){c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1;c.beginPath();if(q)c.rect(-r+4,-r+4,2*r-8,2*r-8);else c.arc(0,0,r-4,0,TAU);c.stroke()}
  const dr=(r-10)*dm,gd=c.createRadialGradient(-dr*.35,-dr*.35,dr*.1,0,0,dr*1.2);gd.addColorStop(0,'#e8fbff');gd.addColorStop(.35,'#7fd8f0');gd.addColorStop(1,'#1d6f8c');c.fillStyle=gd;
  c.strokeStyle='rgba(20,60,80,.6)';c.lineWidth=1.2;
  if(q){c.fillRect(-dr,-dr,2*dr,2*dr);c.beginPath();c.moveTo(-dr,-dr);c.lineTo(dr,dr);c.moveTo(dr,-dr);c.lineTo(-dr,dr);c.rect(-dr,-dr,2*dr,2*dr);c.stroke()}   // tetto a piramide di vetro
  else{c.beginPath();c.arc(0,0,dr,0,TAU);c.fill();c.beginPath();for(let i=0;i<4;i++){const t0=i*Math.PI/4;c.moveTo(Math.cos(t0)*dr,Math.sin(t0)*dr);c.lineTo(-Math.cos(t0)*dr,-Math.sin(t0)*dr)}c.stroke()}   // cupola con costoloni
  c.strokeStyle='#cfd8dc';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(dr*.5,-dr*.75);c.stroke();const bl=.5+.5*Math.sin(performance.now()/300+o.x);c.fillStyle='rgba(255,70,70,'+(.4+.6*bl)+')';c.beginPath();c.arc(dr*.5,-dr*.75,2.6,0,TAU);c.fill()}   // antenna con luce che lampeggia
 else if(t=='cpylon'){const r=hw,pu=.5+.5*Math.sin(performance.now()/420+o.y*.01);   // pilone di energia: base di pietra, sfera luminosa che pulsa
  c.fillStyle='#000';c.beginPath();c.arc(0,0,r+2,0,TAU);c.fill();c.fillStyle='#8a8172';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.fillStyle='#6a6358';c.fillRect(-r*.7,-r*.7,r*1.4,r*1.4);
  const R0=r*(1.5+.35*pu),gl=c.createRadialGradient(0,0,0,0,0,R0);gl.addColorStop(0,'rgba(235,253,255,'+(.9*f+.1)+')');gl.addColorStop(.35,'rgba(110,225,255,'+(.6*f)+')');gl.addColorStop(1,'rgba(80,140,255,0)');
  c.fillStyle=gl;c.beginPath();c.arc(0,0,R0,0,TAU);c.fill();c.fillStyle='#effdff';c.beginPath();c.arc(0,0,r*.38,0,TAU);c.fill()}
 else if(t=='silo'||t=='tank'||t=='stack'){const cols=t=='tank'?['#3c4046','#5b6168','#8a949c']:t=='stack'?['#8a2a22','#c0392b','#e8e4dc']:v==1?['#6b4a32','#9b6b4a','#c79a78']:v==2?['#44566a','#6d8fb0','#a9c4de']:['#555d63','#8f969c','#c2c9ce'];
  // cilindri visti dall'alto: corpo con la luce da nord-ovest, anelli e giunzioni, scaletta sul bordo, ringhiera e passo d'uomo · serbatoi: tetto galleggiante più basso · ciminiere: bocca annerita · torri di raffreddamento: imbuto profondo
  for(const q of o.pr){const r=q.a,x=q.x,y=q.y,id=(o.id|0)+((x*7+y*3)|0);c.fillStyle='#000';c.beginPath();c.arc(x,y,r+2,0,TAU);c.fill();
   let G=c.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);G.addColorStop(0,cols[2]);G.addColorStop(.45,cols[1]);G.addColorStop(1,cols[0]);c.fillStyle=G;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
   if(lod<1)continue;
   const ring=(k,a,w)=>{c.strokeStyle='rgba(0,0,0,'+a+')';c.lineWidth=w||1.2;c.beginPath();c.arc(x,y,r*k,0,TAU);c.stroke()};
   if(t=='stack'){ring(.86,.35,2);c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=r*.1;c.beginPath();c.arc(x,y,r*.74,0,TAU);c.stroke();ring(.62,.4,1.5);   // fascia bianca
    G=c.createRadialGradient(x,y,0,x,y,r*.55);G.addColorStop(0,'#050505');G.addColorStop(.7,'#16120f');G.addColorStop(1,'rgba(40,30,25,.6)');c.fillStyle=G;c.beginPath();c.arc(x,y,r*.55,0,TAU);c.fill();   // bocca annerita
    c.setLineDash([2,2]);c.strokeStyle='#d0d4d8';c.lineWidth=1;c.beginPath();c.arc(x,y,r+4,-.9,.9);c.stroke();c.setLineDash([]);   // ballatoio
    stackLights(c,x,y,r);continue}   // luci d'ostacolo (al crepuscolo si riaccendono sopra l'ombra: duskMake)
   if(t=='tank'&&o.ct){G=c.createRadialGradient(x,y,r*.1,x,y,r*.8);G.addColorStop(0,'#050607');G.addColorStop(.6,'#15191d');G.addColorStop(1,'rgba(60,66,72,.4)');c.fillStyle=G;c.beginPath();c.arc(x,y,r*.8,0,TAU);c.fill();   // imbuto profondo
    ring(.8,.5,2);c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1.5;c.beginPath();c.arc(x,y,r*.92,Math.PI*.95,Math.PI*1.75);c.stroke();
    for(let i=0;i<24;i++){const a=i/24*TAU;c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.8;c.beginPath();c.moveTo(x+Math.cos(a)*r*.82,y+Math.sin(a)*r*.82);c.lineTo(x+Math.cos(a)*r*.98,y+Math.sin(a)*r*.98);c.stroke()}continue}   // costolature del bordo
   if(t=='tank'){ring(.9,.45,1.6);G=c.createRadialGradient(x+r*.1,y+r*.1,r*.1,x,y,r*.86);G.addColorStop(0,cols[1]);G.addColorStop(1,enSh(cols[0],-.2));c.fillStyle=G;c.beginPath();c.arc(x,y,r*.86,0,TAU);c.fill();   // tetto galleggiante (più basso)
    c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=r*.1;c.beginPath();c.arc(x,y,r*.82,Math.PI*1.05,Math.PI*1.7);c.stroke();   // ombra del bordo sul tetto
    for(let i=0;i<8;i++){const a=i*TAU/8+.2;c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1;c.beginPath();c.moveTo(x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2);c.lineTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);c.stroke()}
    c.strokeStyle=cols[2];c.lineWidth=2;c.beginPath();c.moveTo(x+r*.2,y+r*.2);c.lineTo(x+r*.82,y+r*.5);c.stroke();c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.8;for(let k=1;k<6;k++){const u=k/6;c.beginPath();c.moveTo(x+r*(.2+.62*u)-1.5,y+r*(.2+.3*u)+2);c.lineTo(x+r*(.2+.62*u)+1.5,y+r*(.2+.3*u)-2);c.stroke()}   // scala mobile del tetto
    c.fillStyle='#22262b';c.beginPath();c.arc(x,y,r*.12,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.3)';c.beginPath();c.arc(x-r*.03,y-r*.03,r*.05,0,TAU);c.fill()}   // scarico centrale
   else{ring(.84,.25,1.2);ring(.58,.2,1);for(let i=0;i<8;i++){const a=i*TAU/8+.3;c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=1;c.beginPath();c.moveTo(x+Math.cos(a)*r*.18,y+Math.sin(a)*r*.18);c.lineTo(x+Math.cos(a)*r*.84,y+Math.sin(a)*r*.84);c.stroke()}   // giunzioni del tetto conico
    c.fillStyle='#3a3f46';c.beginPath();c.arc(x,y,r*.16,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1;c.stroke();c.fillStyle=cols[2];c.beginPath();c.arc(x-r*.04,y-r*.04,r*.08,0,TAU);c.fill();   // bocca di carico
    c.setLineDash([2,2]);c.strokeStyle='rgba(230,230,225,.7)';c.lineWidth=.9;c.beginPath();c.arc(x,y,r*.3,0,TAU);c.stroke();c.setLineDash([]);   // ringhiera della passerella
    const pa=(id%8)*TAU/8;c.fillStyle='#22262b';c.fillRect(x+Math.cos(pa)*r*.45-2.5,y+Math.sin(pa)*r*.45-2.5,5,5)}   // passo d'uomo
   const la=((id*3)%8)*TAU/8+.4;c.strokeStyle='#2a2d31';c.lineWidth=1;for(let k=-2;k<=2;k++){const a=la+k*.05;c.beginPath();c.moveTo(x+Math.cos(a)*(r-3),y+Math.sin(a)*(r-3));c.lineTo(x+Math.cos(a)*(r+2),y+Math.sin(a)*(r+2));c.stroke()}   // scaletta sul bordo
   c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=1.4;c.beginPath();c.arc(x,y,r-1.2,Math.PI*1.05,Math.PI*1.6);c.stroke()}}   // riflesso sul bordo
 else if(t=='crane'){const L=o.w+70;   // gru a portale: gambe con le basi imbullonate e le strisce, trave a traliccio con la luce, carrello con la cabina e i cavi
  for(const q of o.pr){c.fillStyle='#000';c.fillRect(q.x-q.a-2,q.y-q.b-2,q.a*2+4,q.b*2+4);let G=c.createLinearGradient(q.x-q.a,0,q.x+q.a,0);G.addColorStop(0,'#5a646e');G.addColorStop(1,'#323a42');c.fillStyle=G;c.fillRect(q.x-q.a,q.y-q.b,q.a*2,q.b*2);
   if(lod>=1){c.fillStyle='#e6b422';c.fillRect(q.x-q.a*.55,q.y-q.b*.55,q.a*1.1,q.b*1.1);c.save();c.beginPath();c.rect(q.x-q.a*.55,q.y-q.b*.55,q.a*1.1,q.b*1.1);c.clip();c.strokeStyle='#15171a';c.lineWidth=2.4;c.beginPath();for(let k=-q.a*2;k<q.a*2;k+=6){c.moveTo(q.x+k,q.y-q.b);c.lineTo(q.x+k+q.b*2,q.y+q.b)}c.stroke();c.restore();
    c.fillStyle='#22262b';for(const[dx,dy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.beginPath();c.arc(q.x+dx*q.a*.78,q.y+dy*q.b*.78,1.4,0,TAU);c.fill()}}
   else{c.fillStyle='#e6b422';c.fillRect(q.x-q.a*.55,q.y-q.b*.55,q.a*1.1,q.b*1.1)}}
  c.fillStyle='#000';c.fillRect(-L/2-2,-8,L+4,16);let G=c.createLinearGradient(0,-6,0,6);G.addColorStop(0,'#ffd75a');G.addColorStop(.45,'#e6b422');G.addColorStop(1,'#9a7414');c.fillStyle=G;c.fillRect(-L/2,-6,L,12);
  if(lod>=1){c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=1.4;c.beginPath();for(let x=-L/2+6;x<L/2-4;x+=12){c.moveTo(x,-6);c.lineTo(x+6,6);c.moveTo(x+6,6);c.lineTo(x+12,-6)}c.stroke();   // traliccio
   c.fillStyle='rgba(255,255,255,.3)';c.fillRect(-L/2,-6,L,1.4);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(-L/2,4.6,L,1.4);
   c.fillStyle='#2a2d31';for(const y of[-3.2,3.2])c.fillRect(-L/2+4,y-.6,L-8,1.2)}   // rotaie del carrello
  const tx=((o.id*37)%100/100-.5)*o.w*.6;c.fillStyle='rgba(0,0,0,.4)';c.fillRect(tx-7,-9,18,22);G=c.createLinearGradient(0,-11,0,11);G.addColorStop(0,'#e0483a');G.addColorStop(1,'#8a2018');c.fillStyle=G;c.fillRect(tx-9,-11,18,22);c.strokeStyle='#111';c.lineWidth=1;c.strokeRect(tx-9,-11,18,22);
  c.fillStyle='#2a3a48';c.fillRect(tx+3,-9,5,7);c.fillStyle='rgba(160,210,240,.6)';c.fillRect(tx+3.6,-8.4,3.8,2.2);   // cabina
  c.fillStyle='#ddd';c.fillRect(tx-3,-3,6,6);c.strokeStyle='#555';c.lineWidth=.6;c.beginPath();for(const d of[-2,0,2]){c.moveTo(tx+d,-3);c.lineTo(tx+d,3)}c.stroke()}   // argano con i cavi
 else if(t=='ship'&&o.alt){const AC=G.aiCi!=null?COLS[G.aiCi][0]:'#7a2d27',dk=shade(AC,-.45),md=shade(AC,-.15),a=hw,b=hh,su=o.suU&&!o.suU.dead?o.suU:null,pu=.5+.5*Math.sin(performance.now()/200);   // sottomarino / astronave della missione 11 (stesse torrette delle navi)
  c.lineWidth=4;c.strokeStyle='#000';
 if(o.alt=='proto'){   // prototipo: drone spaziale · scafo a freccia con ali a delta, anello-reattore al centro, motori a energia (nuclei al plasma e scie), ombra lontana (vola)
   const tm=performance.now()/1000;
   c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.moveTo(a+14,20);c.lineTo(-a*.6+14,-b+20);c.lineTo(-a+14,20);c.lineTo(-a*.6+14,b+20);c.closePath();c.fill();   // ombra a terra
   for(const s of[-1,1]){const L=a*(.55+.25*pu);   // scie di energia dei motori laterali
    const g=c.createLinearGradient(-a*.75,0,-a*.75-L,0);g.addColorStop(0,'rgba(140,90,255,.85)');g.addColorStop(1,'rgba(90,200,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(-a*.7,s*b*.78-5);c.lineTo(-a*.75-L,s*b*.78);c.lineTo(-a*.7,s*b*.78+5);c.closePath();c.fill()}
   c.lineWidth=3;c.strokeStyle='#000';c.fillStyle=dk;c.beginPath();c.moveTo(a,-b*.5);c.lineTo(a*.8,-b*1.15);c.lineTo(a*.3,-b*1.1);c.lineTo(a*.1,-b*.5);c.lineTo(-a*.55,-b*.85);c.lineTo(-a*.75,-b*.75);c.lineTo(-a*.5,-b*.3);c.lineTo(-a*.8,0);c.lineTo(-a*.5,b*.3);c.lineTo(-a*.75,b*.75);c.lineTo(-a*.55,b*.85);c.lineTo(a*.1,b*.5);c.lineTo(a*.3,b*1.1);c.lineTo(a*.8,b*1.15);c.lineTo(a,b*.5);c.closePath();c.fill();c.stroke();   // scafo con prua massiccia: più larga del resto dello scafo, stessa lunghezza
   c.fillStyle=shade(AC,-.6);c.beginPath();c.moveTo(a*.97,-b*.48);c.lineTo(a*.78,-b*1.05);c.lineTo(a*.4,-b*1.0);c.lineTo(a*.55,0);c.lineTo(a*.4,b*1.0);c.lineTo(a*.78,b*1.05);c.lineTo(a*.97,b*.48);c.closePath();c.fill();c.stroke();   // corazza della prua
   c.fillStyle='#1a1c22';c.fillRect(a*.82,-b*.42,a*.18,b*.84);c.strokeRect(a*.82,-b*.42,a*.18,b*.84);   // muso piatto rinforzato
   for(const s of[-1,1]){c.fillStyle='#1a1c22';c.beginPath();c.arc(a*.62,s*b*.78,b*.2,0,TAU);c.fill();c.stroke();   // due bocche di fuoco nelle spalle della prua
    c.fillStyle='rgba(170,120,255,'+(.55+.4*pu)+')';c.beginPath();c.arc(a*.62,s*b*.78,b*.1+1.5*pu,0,TAU);c.fill()}
   c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=1.5;c.beginPath();for(const s of[-1,1]){c.moveTo(a*.78,s*b*.45);c.lineTo(a*.45,s*b*.95);c.moveTo(a*.9,s*b*.2);c.lineTo(a*.55,s*b*.2)}c.stroke();   // piastre
   c.lineWidth=3;c.strokeStyle='#000';
c.fillStyle=md;c.beginPath();c.moveTo(a*.5,0);c.lineTo(a*.1,-b*.22);c.lineTo(-a*.6,-b*.12);c.lineTo(-a*.6,b*.12);c.lineTo(a*.1,b*.22);c.closePath();c.fill();
   c.strokeStyle='rgba(160,120,255,.7)';c.lineWidth=1.5;c.beginPath();for(const s of[-1,1]){c.moveTo(a*.1,s*b*.4);c.lineTo(-a*.5,s*b*.9)}c.stroke();   // linee di energia sulle ali
   for(const s of[-1,1]){c.fillStyle='#1a1c22';c.beginPath();c.ellipse(-a*.62,s*b*.78,a*.12,b*.18,0,0,TAU);c.fill();c.strokeStyle='#000';c.lineWidth=2;c.stroke();   // gondole dei motori
    c.fillStyle='rgba(170,120,255,'+(.6+.4*pu)+')';c.beginPath();c.arc(-a*.66,s*b*.78,b*.12+2*pu,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(-a*.66,s*b*.78,b*.05,0,TAU);c.fill()}
   const R=b*.42;c.save();c.translate(-a*.15,0);   // reattore ad anello
   c.fillStyle='#111';c.beginPath();c.arc(0,0,R+3,0,TAU);c.fill();
   const gr=c.createRadialGradient(0,0,0,0,0,R);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,'rgba(120,230,255,'+(.8+.2*pu)+')');gr.addColorStop(1,'rgba(120,80,255,.2)');c.fillStyle=gr;c.beginPath();c.arc(0,0,R,0,TAU);c.fill();
   c.rotate(tm*3);c.strokeStyle='rgba(200,240,255,.85)';c.lineWidth=2;for(let i=0;i<3;i++){c.beginPath();c.arc(0,0,R*.75,i*TAU/3,i*TAU/3+1.1);c.stroke()}c.restore();
   c.fillStyle='rgba(255,70,70,'+(.6+.4*pu)+')';c.beginPath();c.arc(a*.91,0,3.5,0,TAU);c.fill()}   // sensore di prua
  else if(o.alt=='sub'){c.fillStyle=dk;c.beginPath();c.ellipse(0,0,a,b*.62,0,0,TAU);c.fill();c.stroke();   // scafo a sigaro, pinne di coda, elica, torretta di comando, oblò luminosi
   c.fillStyle=md;c.beginPath();c.ellipse(a*.05,0,a*.82,b*.4,0,0,TAU);c.fill();
   c.fillStyle=dk;for(const s of[-1,1]){c.beginPath();c.moveTo(-a*.7,s*b*.3);c.lineTo(-a*1.02,s*b*.95);c.lineTo(-a*.92,s*b*.3);c.closePath();c.fill();c.stroke()}
   c.fillStyle='#222';c.fillRect(-a-8,-b*.35,8,b*.7);c.fillStyle='rgba(120,240,255,'+(.5+.4*pu)+')';c.fillRect(-a-12,-b*.28,4,b*.56);
   c.fillStyle=shade(AC,-.3);c.beginPath();c.ellipse(-a*.25,0,a*.16,b*.3,0,0,TAU);c.fill();c.stroke();
   c.fillStyle='#7ff0ff';for(let i=0;i<6;i++)c.fillRect(-a*.05+i*a*.13,-2,5,4)}
  else{c.fillStyle=dk;c.beginPath();c.moveTo(a,0);c.lineTo(a*.3,-b*.5);c.lineTo(-a*.55,-b);c.lineTo(-a,-b*.6);c.lineTo(-a,b*.6);c.lineTo(-a*.55,b);c.lineTo(a*.3,b*.5);c.closePath();c.fill();c.stroke();   // astronave: cuneo con ali, motori accesi, plancia
   c.fillStyle=md;c.beginPath();c.moveTo(a*.85,0);c.lineTo(a*.25,-b*.32);c.lineTo(-a*.8,-b*.38);c.lineTo(-a*.8,b*.38);c.lineTo(a*.25,b*.32);c.closePath();c.fill();
   for(const s of[-.55,0,.55]){c.fillStyle='#222';c.fillRect(-a-10,s*b-6,12,12);c.fillStyle='rgba(255,160,60,'+(.5+.45*pu)+')';c.beginPath();c.arc(-a-12,s*b,6+3*pu,0,TAU);c.fill()}
   c.fillStyle='#7fd8ff';c.beginPath();c.ellipse(a*.55,0,a*.12,b*.18,0,0,TAU);c.fill();
   c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=2;c.beginPath();c.moveTo(-a*.75,-b*.2);c.lineTo(a*.2,-b*.2);c.moveTo(-a*.75,b*.2);c.lineTo(a*.2,b*.2);c.stroke()}
  c.fillStyle='#38424a';   // torrette: ferme in avanti finché non combatte, poi seguono l'unità (come le navi)
  for(let i=0;i<2;i++){const x=i?.45:.0,ta=su?(i?su.thr:su.thr3):null;c.save();c.translate(a*x,0);c.beginPath();c.arc(0,0,b*.28,0,TAU);c.fill();c.strokeStyle='#000';c.lineWidth=2;c.stroke();if(ta!=null)c.rotate(ta-o.a);c.fillRect(0,-3,b*.8,6);c.restore()}}
 else if(t=='ship'){const AC=o.aiS?(G.aiCi!=null?COLS[G.aiCi][0]:'#7a2d27'):null,im=shipImg(o,v,AC);   // nave: scafo, ponte e carico in un'immagine pronta (shipImg); dal vivo solo le torrette della nave militare
  c.drawImage(im,-im.hw,-im.hh,im.hw*2,im.hh*2);
  if(v==2){const su=o.suU&&!o.suU.dead?o.suU:null,a=hw*.9,b=hh*.7;   // torrette: ferme in avanti finché la nave non combatte, poi seguono l'unità (thr3 razzi, thr mitraglia)
   for(let i=0;i<2;i++){const ta=su?(i?su.thr:su.thr3):null;c.save();c.translate(a*(i?.5:.1),0);if(ta!=null)c.rotate(ta-o.a);shipTurret(c,b,i)}}}
 else if(t=='carrier'){const now=performance.now(),aw=!!(o.suU&&!o.suU.dead);   // portaerei: un'immagine pronta (BIG_IMG) con tutto il disegno fermo, dal vivo solo CIWS e luci
  const dk=duskDraw();bigDraw(c,o,(aw?'cvA':'cv')+(dk?'N':''),(g,hw2,hh2)=>{carrierArt(g,o,hw2,hh2,aw);if(dk)cvNight(g,o,hw2,hh2)});   // al crepuscolo un'altra immagine: velo e luci già dentro
  const su=aw?o.suU:null,ca=(t2,d)=>su&&su[t2]!=null?su[t2]-o.a:d;   // portaerei sveglia: i CIWS seguono le torrette dell'unità (prua = mitraglia, poppa = razzi)
  for(const[x,y,tt,d]of CV_CIWS(hw,hh))bigCIWS(c,x,y,ca(tt,d),now);
  const bl=Math.sin(now/300)>.3;c.fillStyle=bl?'#ffffff':'#7a8aa0';circle(-hw*.02,hh*.8,1.8);c.fillStyle=Math.sin(now/170)>.2?'#ff3030':'#5a1010';circle(hw*.06,hh*.95,1.6);   // luci dell'isola
  c.fillStyle='rgba(255,210,80,'+(.35+.35*Math.sin(now/240))+')';for(let i=0;i<6;i++){const k=i/5;circle(-hw*.86+hw*.9*k,-hh*.04-hh*.48*k,1.5)}if(dk)cvLightsLive(c,hw,hh,now/1000)}   // luci della pista angolata
 else if(t=='plat'){c.fillStyle='#000';c.fillRect(-hw-2,-hh-2,o.w+4,o.h+4);c.fillStyle='#4d5a66';c.fillRect(-hw,-hh,o.w,o.h);c.fillStyle='#5f6f7d';c.fillRect(-hw+5,-hh+5,o.w-10,o.h-10);
  c.strokeStyle='#e6b422';c.lineWidth=3;c.setLineDash([10,8]);c.strokeRect(-hw+3,-hh+3,o.w-6,o.h-6);c.setLineDash([]);
  c.fillStyle='#37424c';c.beginPath();c.arc(-hw*.4,-hh*.1,Math.min(hw,hh)*.42,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(-hw*.4,-hh*.1,Math.min(hw,hh)*.34,0,TAU);c.stroke();
  c.beginPath();c.moveTo(-hw*.4-9,-hh*.1-11);c.lineTo(-hw*.4-9,-hh*.1+11);c.moveTo(-hw*.4+9,-hh*.1-11);c.lineTo(-hw*.4+9,-hh*.1+11);c.moveTo(-hw*.4-9,-hh*.1);c.lineTo(-hw*.4+9,-hh*.1);c.stroke();
  const dx=hw*.5,dy=-hh*.3,s2=Math.min(hw,hh)*.34;c.fillStyle='#cfd8dc';c.fillRect(dx-s2,dy-s2,s2*2,s2*2);c.strokeStyle='#37424c';c.lineWidth=2;c.strokeRect(dx-s2,dy-s2,s2*2,s2*2);c.beginPath();c.moveTo(dx-s2,dy-s2);c.lineTo(dx+s2,dy+s2);c.moveTo(dx+s2,dy-s2);c.lineTo(dx-s2,dy+s2);c.stroke();
  c.fillStyle='#c0392b';c.beginPath();c.arc(hw*.8,hh*.7,5,0,TAU);c.fill()}
 else if(t=='cruiser'){const now=performance.now();   // astronave nel bacino di carenaggio: un'immagine pronta (BIG_IMG), dal vivo solo motori, cannone e scintille dei lavori
  if(o.gone){c.restore();return}   // nave decollata: resta solo il bacino vuoto (disegnato a terra)
  bigDraw(c,o,'cr',(g,hw2,hh2)=>cruiserArt(g,o,hw2,hh2));
  for(const ty of[-hh*.36,-hh*.12,hh*.12,hh*.36]){const p=.5+.5*Math.sin(now/260+ty*.05);c.fillStyle='rgba(90,200,255,'+(.35+.4*p)+')';circle(-hw*.9,ty,6+2*p);c.fillStyle='rgba(220,245,255,'+(.5+.4*p)+')';circle(-hw*.9,ty,2.6)}   // motori
  const q=.5+.5*Math.sin(now/180);c.fillStyle='rgba(255,170,40,'+(.5+.4*q)+')';circle(hw*.84,0,7+2*q);c.fillStyle='#fff3a0';circle(hw*.84,0,3);   // nucleo del cannone
  cruiserSparks(c,hw,hh,now)}
 else if(t=='hatch'){
  // Portello silo ICBM: tronco di piramide basso
  const face=(p,sh)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fillStyle='#3a3f46';c.fill();c.fillStyle=sh;c.fill()};
  c.fillStyle='#2a2e34';c.fillRect(-hw,-hh,o.w,o.h);
  const a2=hw*.55,b2=hh*.55,a3=hw*.28,b3=hh*.28;
  face([[-hw,-hh],[hw,-hh],[a2,-b2],[-a2,-b2]],'rgba(255,255,255,.08)');
  face([[-hw,-hh],[-a2,-b2],[-a2,b2],[-hw,hh]],'rgba(255,255,255,.03)');
  face([[hw,-hh],[hw,hh],[a2,b2],[a2,-b2]],'rgba(0,0,0,.18)');
  face([[-hw,hh],[-a2,b2],[a2,b2],[hw,hh]],'rgba(0,0,0,.28)');
  c.fillStyle='#4a515a';c.fillRect(-a2,-b2,a2*2,b2*2);
  c.fillStyle='#2c3138';c.fillRect(-a3,-b3,a3*2,b3*2);
  c.strokeStyle='#111';c.lineWidth=2.5;c.strokeRect(-hw,-hh,o.w,o.h);c.strokeRect(-a2,-b2,a2*2,b2*2);c.strokeRect(-a3,-b3,a3*2,b3*2);
  c.strokeStyle='#e6b422';c.lineWidth=2;c.beginPath();c.moveTo(-a3*.7,0);c.lineTo(a3*.7,0);c.moveTo(0,-b3*.7);c.lineTo(0,b3*.7);c.stroke();
  c.fillStyle='#c9a227';for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.beginPath();c.arc(sx*a3*.75,sy*b3*.75,2.2,0,TAU);c.fill()}
  if(lod>=1){c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1.2;c.beginPath();for(let u=-hw+10;u<hw;u+=14){c.moveTo(u,-hh);c.lineTo(u,hh)}c.stroke()}
 }
 else if(t=='radar'){
  // Antenna radar satellitare
  const R0=Math.min(hw,hh);
  c.fillStyle='#000';c.beginPath();c.arc(0,0,R0+3,0,TAU);c.fill();
  c.fillStyle='#4a5560';c.beginPath();c.arc(0,0,R0,0,TAU);c.fill();
  c.fillStyle='#6a7785';c.beginPath();c.arc(0,0,R0*.88,0,TAU);c.fill();
  if(lod>=1){c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1.4;c.beginPath();
   for(let i=0;i<8;i++){const a=i*TAU/8;c.moveTo(0,0);c.lineTo(Math.cos(a)*R0*.86,Math.sin(a)*R0*.86)}
   for(const k of[.35,.55,.75]){c.moveTo(R0*k,0);c.arc(0,0,R0*k,0,TAU)}c.stroke()}
  c.fillStyle='#2a3038';c.beginPath();c.arc(0,0,R0*.16,0,TAU);c.fill();
  c.fillStyle='#e6b422';c.beginPath();c.arc(0,0,R0*.07,0,TAU);c.fill();
  c.fillStyle='#3d4650';c.fillRect(-R0*.14,R0*.35,R0*.28,R0*.55);
  c.strokeStyle='#111';c.lineWidth=2;c.strokeRect(-R0*.14,R0*.35,R0*.28,R0*.55);
  c.fillStyle='#555e68';c.fillRect(-R0*.22,R0*.85,R0*.44,R0*.18);
  c.strokeStyle='#8a949e';c.lineWidth=3;c.beginPath();c.moveTo(0,R0*.1);c.lineTo(0,-R0*.55);c.stroke();
  c.fillStyle='#c0392b';c.beginPath();c.arc(0,-R0*.55,4,0,TAU);c.fill();
 }
 if(f<.95)crack(o,f,hw*.8,hh*.8);c.restore()}

// ===== 3) veicoli, barche, scene =====
// ===== piccoli attrezzi di disegno =====
const SHD='rgba(0,0,0,.3)';
const shade=(c,k)=>{const t=k<0?0:255;return rgbs(mixc(hex(c),[t,t,t],Math.abs(k)))};   // k>0 schiarisce, k<0 scurisce (c = '#rrggbb')
const fR=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const fC=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const fE=(g,x,y,rx,ry,c,a)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a||0,0,TAU);g.fill()};
const fP=(g,pts,c,ln)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=c;g.fill();if(ln){g.strokeStyle=ln;g.lineWidth=1;g.stroke()}};
const sL=(g,pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w||1;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
const sh2=(g,x,y,w,h)=>{g.fillStyle=SHD;g.fillRect(x+2,y+3,w,h)};   // ombra rettangolare
const wheel=(g,x,y,w,h)=>{fR(g,x-w/2,y-h/2,w,h,'#111')};
const MIL_COL=['#556b2f','#4a5d23','#6b7b3a','#5d6b4a','#6a6f55'],DES_COL=['#a89870','#9c8c64','#b3a47a'],GRY_COL=['#6b7580','#5b6570','#7a838c'];
const IND_COL=['#f1c40f','#e67e22','#d4ac0d','#e8e8e8','#2e86c1','#c0392b'];
// ===== registro dei disegni =====
const VEH={};
function veh(g,k,x,y,a,col,s,o){let d=VEH[k];if(!d)return;if(typeof BK!=='undefined'&&BK.cv&&g.canvas===BK.cv&&typeof seaSwap==='function'){const sw=seaSwap(k,x,y);if(sw)d=sw}const rg=DEC.g===g;if(rg){decReg(g,k,x,y,a,col,s,o);DEC.g=null}   // fondale: sullo sfondo niente mezzi e arredi di città (seaSwap in AGmapX.js) · mentre si dipinge lo sfondo: oggetto distruttibile (AGbake.js) · null: gli oggetti disegnati dentro questo non contano
 try{g.save();g.translate(x,y);g.rotate(a||0);if(s&&s!==1)g.scale(s,s);d(g,col||'#7f8c8d',o||{});g.restore()}finally{if(rg)DEC.g=g}}
// ---------- carri armati e veicoli militari ----------
VEH.mbt=(g,c)=>{g.fillStyle=SHD;g.fillRect(-15,-8,36,22);
 fR(g,-19,-11,38,6,'#1c1e21');fR(g,-19,5,38,6,'#1c1e21');g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;g.beginPath();for(let x=-18;x<19;x+=3){g.moveTo(x,-11);g.lineTo(x,-5);g.moveTo(x,5);g.lineTo(x,11)}g.stroke();
 fR(g,-17,-7,34,14,c);fP(g,[[17,-7],[21,-4],[21,4],[17,7]],shade(c,.12));fR(g,-17,-6,8,12,shade(c,-.28));g.strokeStyle='rgba(0,0,0,.4)';g.beginPath();for(let y=-4;y<=4;y+=2){g.moveTo(-16,y);g.lineTo(-10,y)}g.stroke();
 g.save();g.translate(-2,0);fP(g,[[-8,-5],[-4,-8],[6,-7],[9,-3],[9,3],[6,7],[-4,8],[-8,5]],shade(c,.1),'rgba(0,0,0,.45)');
 fR(g,8,-1.3,22,2.6,'#2a2e33');fR(g,28,-2.2,4,4.4,'#1a1d20');fC(g,-2,-3,2.4,'#14161a');fC(g,-2,-3,1.3,shade(c,-.4));fR(g,-8,3,5,2,'#14161a');g.restore()};
VEH.heavy=(g,c)=>{g.fillStyle=SHD;g.fillRect(-20,-12,46,28);
 fR(g,-24,-15,48,8,'#18191c');fR(g,-24,7,48,8,'#18191c');g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=1;g.beginPath();for(let x=-23;x<24;x+=3.2){g.moveTo(x,-15);g.lineTo(x,-7);g.moveTo(x,7);g.lineTo(x,15)}g.stroke();
 fR(g,-22,-10,44,20,c);fP(g,[[22,-10],[27,-6],[27,6],[22,10]],shade(c,.12));fR(g,-22,-8,10,16,shade(c,-.3));
 fR(g,-6,-12,3,5,shade(c,-.15));fR(g,-6,7,3,5,shade(c,-.15));   // pannelli laterali
 g.save();g.translate(-3,0);fP(g,[[-11,-7],[-6,-11],[8,-10],[13,-5],[13,5],[8,10],[-6,11],[-11,7]],shade(c,.1),'rgba(0,0,0,.5)');
 fR(g,12,-5.5,26,3,'#262a2e');fR(g,12,2.5,26,3,'#262a2e');fR(g,36,-6.2,4,4.4,'#15171a');fR(g,36,1.8,4,4.4,'#15171a');fC(g,-4,0,4,'#14161a');fC(g,-4,0,2.2,shade(c,-.4));g.restore()};
VEH.scout=(g,c)=>{g.fillStyle=SHD;g.fillRect(-12,-6,28,16);
 for(const x of[-9,0,9])for(const y of[-8,8])wheel(g,x,y,7,3.4);
 fR(g,-13,-6,27,12,c);fP(g,[[14,-6],[18,-3],[18,3],[14,6]],shade(c,.1));fR(g,-12,-5,6,10,shade(c,-.25));
 g.save();g.translate(1,0);fC(g,0,0,5.5,shade(c,.1));g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;g.stroke();fR(g,3,-.9,13,1.8,'#2a2e33');fC(g,-1.5,-2,1.6,'#14161a');g.restore()};
VEH.spg=(g,c)=>{g.fillStyle=SHD;g.fillRect(-18,-9,42,24);
 fR(g,-21,-11,42,6,'#1c1e21');fR(g,-21,5,42,6,'#1c1e21');g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=1;g.beginPath();for(let x=-20;x<21;x+=3){g.moveTo(x,-11);g.lineTo(x,-5);g.moveTo(x,5);g.lineTo(x,11)}g.stroke();
 fR(g,-19,-7,38,14,c);fR(g,-19,-6,8,12,shade(c,-.28));
 g.save();g.translate(-5,0);fR(g,-10,-8,22,16,shade(c,.1));g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1;g.strokeRect(-10,-8,22,16);fR(g,11,-1.8,30,3.6,'#2a2e33');fR(g,38,-2.8,5,5.6,'#15171a');fR(g,5,-3,6,6,shade(c,-.2));fC(g,-5,0,3,'#14161a');g.restore()};
VEH.sam=(g,c)=>{g.fillStyle=SHD;g.fillRect(-20,-8,44,22);
 for(const x of[-15,-6,12,20])for(const y of[-9,9])wheel(g,x,y,8,3.6);
 fR(g,-21,-7,43,14,c);fR(g,12,-6,9,12,shade(c,.12));fR(g,14,-4.5,5,4,'#223');fR(g,-21,-6,6,12,shade(c,-.25));
 g.save();g.translate(-3,0);fR(g,-10,-7,26,14,'#3a3f45');g.strokeStyle='#1c1f22';g.lineWidth=1;g.strokeRect(-10,-7,26,14);
 for(const y of[-4.8,-1.6,1.6,4.8]){fR(g,-9,y-1.2,25,2.4,'#aab2b9');fP(g,[[16,y-1.2],[20,y],[16,y+1.2]],'#c0392b')}g.restore()};
VEH.apc=(g,c)=>{g.fillStyle=SHD;g.fillRect(-15,-8,32,19);
 for(const x of[-10,-3.5,3.5,10])for(const y of[-9,9])wheel(g,x,y,6,3.4);
 fR(g,-16,-8,33,16,c);fP(g,[[17,-8],[21,-5],[21,5],[17,8]],shade(c,.12));fR(g,-15,-7,9,14,shade(c,-.22));fR(g,-3,-6,13,12,shade(c,.08));g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;g.strokeRect(-3,-6,13,12);
 fC(g,4,0,3,'#14161a');fR(g,5,-.7,9,1.4,'#2a2e33');fC(g,-8,-3,1.8,'#14161a')};
VEH.hover=(g,c)=>{g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(3,4,20,12,0,0,TAU);g.fill();   // carro antigravità cyberpunk
 g.fillStyle='rgba(0,229,255,.18)';g.beginPath();g.ellipse(0,0,22,13,0,0,TAU);g.fill();
 fP(g,[[22,0],[10,-9],[-14,-11],[-19,-6],[-19,6],[-14,11],[10,9]],c,'rgba(0,0,0,.5)');fP(g,[[-14,-8],[-4,-6],[-4,6],[-14,8]],shade(c,-.3));
 for(const y of[-12,12]){fR(g,-18,y-2,12,4,'#2c3e50');fR(g,-20,y-1.4,3,2.8,'#00e5ff')}
 fE(g,3,0,8,6,shade(c,.15));g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1;g.beginPath();g.ellipse(3,0,8,6,0,0,TAU);g.stroke();fR(g,9,-1,17,2,'#25292d');fC(g,-1,0,2.4,'#00e5ff')};
// ---------- camion e veicoli civili/industriali ----------
let cab=(g,x,c,w)=>{const h=w/2;fP(g,[[x,-h],[x+6.8,-h],[x+9,-h+2],[x+9,h-2],[x+6.8,h],[x,h]],c,'rgba(0,0,0,.4)');fR(g,x+5.4,-h+1.8,1.8,w-3.6,'#16202a');fR(g,x+8.2,-h+2.2,.8,w-4.4,'#f4f0d8');fC(g,x+2.4,0,1,'#ffb02e')};   // cabina smussata: parabrezza a feritoia, faro a barra, luce sul tetto
VEH.army=(g,c)=>{sh2(g,-19,-6.5,38,13);fR(g,-19,-6.5,27,13,'#3c4631');for(let x=-17;x<7;x+=4)fR(g,x,-6,2,12,c);fR(g,-19,-6.5,27,1.4,'rgba(0,0,0,.3)');cab(g,9,c,13);wheel(g,-12,-7.5,7,2.4);wheel(g,-12,7.5,7,2.4);wheel(g,13,-7.5,6,2.4);wheel(g,13,7.5,6,2.4)};
VEH.hauler=(g,c,o)=>{sh2(g,-24,-7,48,14);const cc=o.cc||CONT_COL[(hs(c.length,3,DC.seed)*CONT_COL.length)|0];fR(g,-24,-7.5,34,15,'#2a2d31');fR(g,-23,-7,32,14,cc);g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=1;g.beginPath();for(let x=-21;x<9;x+=2.6){g.moveTo(x,-7);g.lineTo(x,7)}g.stroke();fR(g,-23,-7,32,1.5,shade(cc,.18));cab(g,11,c,13);wheel(g,-17,-7.5,7,2.4);wheel(g,-17,7.5,7,2.4);wheel(g,-9,-7.5,7,2.4);wheel(g,-9,7.5,7,2.4);wheel(g,15,-7.5,6,2.4);wheel(g,15,7.5,6,2.4)};
VEH.tanker=(g,c)=>{sh2(g,-22,-7,44,14);fR(g,-22,-6,30,12,'#2a2d31');g.fillStyle='#cfd5da';g.beginPath();g.ellipse(-7,0,15,6.4,0,0,TAU);g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.stroke();
 fE(g,-7,-1.6,13,2,'rgba(255,255,255,.55)');for(const x of[-14,-7,0]){g.strokeStyle='rgba(0,0,0,.18)';g.beginPath();g.moveTo(x,-6.2);g.lineTo(x,6.2);g.stroke()}fR(g,-9,-6.4,4,12.8,c);fC(g,-1,0,1.8,'#555');cab(g,9,c,13);wheel(g,-15,-7,7,2.4);wheel(g,-15,7,7,2.4);wheel(g,-8,-7,7,2.4);wheel(g,-8,7,7,2.4);wheel(g,13,-7,6,2.4);wheel(g,13,7,6,2.4)};
VEH.dumper=(g,c)=>{sh2(g,-20,-8,40,16);fR(g,-20,-8,28,16,'#3b3f44');fR(g,-18.5,-6.5,25,13,shade(c,-.15));g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1.3;g.beginPath();for(let x=-14;x<6;x+=5){g.moveTo(x,-6.5);g.lineTo(x,6.5)}g.stroke();fR(g,-18.5,-6.5,25,1.6,shade(c,.2));cab(g,9,c,14);wheel(g,-13,-8.5,9,3);wheel(g,-13,8.5,9,3);wheel(g,14,-8.5,8,3);wheel(g,14,8.5,8,3)};
VEH.mixer=(g,c)=>{sh2(g,-19,-7,38,14);fR(g,-19,-6,26,12,'#2a2d31');g.fillStyle='#d9d9d2';g.beginPath();g.moveTo(-18,-6);g.lineTo(2,-5);g.lineTo(2,5);g.lineTo(-18,6);g.closePath();g.fill();g.strokeStyle=c;g.lineWidth=2;g.beginPath();for(let x=-16;x<2;x+=4){g.moveTo(x,-5.5);g.lineTo(x+3,5.5)}g.stroke();fC(g,2.5,0,2.4,'#555');cab(g,8,c,13);wheel(g,-13,-7,7,2.4);wheel(g,-13,7,7,2.4);wheel(g,-5,-7,7,2.4);wheel(g,-5,7,7,2.4);wheel(g,12,-7,6,2.4);wheel(g,12,7,6,2.4)};
VEH.bus=(g,c)=>{sh2(g,-23,-7,46,14);fP(g,bgBox(23,6.5,3,2),c,'rgba(0,0,0,.4)');fR(g,-21,-4.6,40,9.2,shade(c,.15));g.fillStyle='#9fe4ff';g.globalAlpha=.75;for(let x=-20;x<18;x+=5)g.fillRect(x,-6.1,3.6,1.1),g.fillRect(x,5,3.6,1.1);g.globalAlpha=1;   // finestrini illuminati
 fR(g,19,-5.2,2.6,10.4,'#16202a');fR(g,22.2,-4,.8,8,'#ffb02e');for(const x of[-17,-6,5]){fR(g,x,-2.6,8,5.2,'#3a3f48');g.fillStyle='#565c66';for(let k=0;k<3;k++)g.fillRect(x+1+k*2.4,-2,1.4,4)}fR(g,-23,-4,.9,2,'#ff4040');fR(g,-23,2,.9,2,'#ff4040')};   // moduli sul tetto, display di destinazione
VEH.van=(g,c)=>{sh2(g,-14,-6.5,29,13);fP(g,bgBox(15,6.5,3.4,1.4),c,'rgba(0,0,0,.4)');fR(g,-13,-5,18,10,shade(c,.12));g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=.5;g.beginPath();for(const x of[-7,-1])g.moveTo(x,-5),g.lineTo(x,5);g.stroke();   // furgone: un po' più lungo dell'auto
 fP(g,[[11,-5],[11,5],[7,6],[6,6],[6,-6],[7,-6]],'#16202a');fR(g,14.1,-4,.9,8,'#f4f0d8');fR(g,-14,-5,.9,2,'#ff4040');fR(g,-14,3,.9,2,'#ff4040');fC(g,-9,0,1.2,'#ffb02e')};
VEH.pickup=(g,c)=>{sh2(g,-14,-6,28,12);fP(g,bgBox(14,6,3,1.4),c,'rgba(0,0,0,.4)');fR(g,-13,-5,12,10,'#2c3036');fR(g,-12,-4,4.5,4,'#3e444c');fR(g,-7,.6,4.6,3.6,'#5a4a2a');fR(g,-12,1,3.6,3,'#2a3a4a');   // cassone con il carico
 fR(g,0,-5.4,9,10.8,shade(c,.1));fR(g,3.4,-4.6,2.6,9.2,'#16202a');fR(g,-.8,-6,1.2,12,'#22262c');fR(g,13.1,-4,.9,8,'#f4f0d8');fR(g,-14,-5,.9,2,'#ff4040');fR(g,-14,3,.9,2,'#ff4040')};
VEH.jeep=(g,c)=>{sh2(g,-10,-5,21,10);fP(g,bgBox(10.5,5,2.4,1.2),c,'rgba(0,0,0,.4)');g.strokeStyle='#22262c';g.lineWidth=.8;g.strokeRect(-7.6,-3.6,7,7.2);fR(g,9.6,-3,.9,6,'#f4f0d8');fR(g,-8,-4,7,8,shade(c,-.2));fR(g,0,-4.4,5,8.8,'rgba(15,25,38,.7)');fR(g,5,-4,4,8,shade(c,.1));fC(g,-4,0,2.2,'#222');fR(g,-3,-.5,5,1,'#2a2e33');wheel(g,-5,-5.4,4,1.8);wheel(g,-5,5.4,4,1.8);wheel(g,5,-5.4,4,1.8);wheel(g,5,5.4,4,1.8)};
VEH.taxi=(g,c)=>{car(g,0,0,0,c||'#f1c40f',24,11);fR(g,-3.4,-2.2,5,4.4,'#1a1d22');fR(g,-2.8,-1.6,3.8,3.2,'#ffe14d');fR(g,-2.2,-.4,2.6,.8,'#1a1d22')};   // insegna luminosa sul tetto
VEH.forklift=(g,c)=>{sh2(g,-8,-5,15,10);fR(g,-8,-4.5,12,9,c);fR(g,-4,-3,6,6,'rgba(20,30,40,.8)');fR(g,-8,-4.5,3,9,'#333');fR(g,4,-4,2,8,'#333');fR(g,6,-3.5,10,1.4,'#999');fR(g,6,2.1,10,1.4,'#999');wheel(g,-4,-5,4,1.8);wheel(g,-4,5,4,1.8);wheel(g,2,-5,4,1.8);wheel(g,2,5,4,1.8)};
VEH.tug=(g,c)=>{sh2(g,-9,-5,18,10);fR(g,-9,-5,18,10,c);fR(g,0,-4,7,8,'rgba(20,30,40,.75)');fR(g,-9,-5,4,10,shade(c,-.25));wheel(g,-4,-5.3,5,2);wheel(g,-4,5.3,5,2);wheel(g,5,-5.3,5,2);wheel(g,5,5.3,5,2);fR(g,-12,-1,3,2,'#555')};
VEH.excav=(g,c,o)=>{const ar=o.arm==null?0:o.arm;g.fillStyle=SHD;g.fillRect(-10,-7,24,18);fR(g,-12,-9,24,5,'#1c1e21');fR(g,-12,4,24,5,'#1c1e21');g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;g.beginPath();for(let x=-11;x<12;x+=3){g.moveTo(x,-9);g.lineTo(x,-4);g.moveTo(x,4);g.lineTo(x,9)}g.stroke();
 g.save();g.rotate(ar*.5);fR(g,-9,-6,16,12,c);fR(g,-9,-6,5,12,shade(c,-.25));fR(g,1,-5,5,8,'rgba(20,30,40,.8)');g.strokeStyle=shade(c,-.3);g.lineWidth=3.2;g.beginPath();g.moveTo(6,0);g.lineTo(16,-3);g.lineTo(24,2);g.stroke();fP(g,[[23,-1],[28,0],[28,5],[22,5]],'#555');g.restore()};
VEH.dozer=(g,c)=>{g.fillStyle=SHD;g.fillRect(-11,-8,26,19);fR(g,-12,-10,26,5,'#1c1e21');fR(g,-12,5,26,5,'#1c1e21');fR(g,-8,-6,17,12,c);fR(g,-1,-4.5,6,9,'rgba(20,30,40,.8)');fR(g,-8,-6,4,12,shade(c,-.25));fR(g,13,-11,4,22,'#8a8f94');fR(g,13,-11,1.2,22,'#bbb');sL(g,[[9,-8],[13,-9]],'#444',1.6);sL(g,[[9,8],[13,9]],'#444',1.6)};
VEH.roller=(g,c)=>{sh2(g,-12,-7,25,14);fR(g,-12,-6,8,12,'#555');fR(g,6,-6,8,12,'#555');fR(g,-4,-5,10,10,c);fR(g,-2,-3,5,6,'rgba(20,30,40,.8)');g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=1;g.beginPath();g.moveTo(-12,0);g.lineTo(-4,0);g.moveTo(6,0);g.lineTo(14,0);g.stroke()};
VEH.mcrane=(g,c,o)=>{const ar=o.arm==null?0:o.arm;sh2(g,-22,-7,44,14);fR(g,-22,-6,44,12,'#34383d');for(const x of[-17,-6,15])for(const y of[-1,1])wheel(g,x,y*7.5,7,2.6);
 for(const x of[-17,13])for(const y of[-1,1]){sL(g,[[x,y*6],[x,y*12]],'#d35400',2);fR(g,x-2,y*12-1.5,4,3,'#222')}   // stabilizzatori
 fR(g,10,-5.4,10,10.8,c);fR(g,15,-4.4,4,8.8,'rgba(20,30,40,.8)');fR(g,-18,-5,22,10,shade(c,-.1));
 g.save();g.translate(-4,0);g.rotate(ar);fC(g,0,0,4.5,'#555');sL(g,[[0,0],[36,0]],c,3.2);g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.8;g.beginPath();for(let x=2;x<36;x+=4){g.moveTo(x,-1.6);g.lineTo(x+2,1.6)}g.stroke();fC(g,36,0,1.6,'#222');sL(g,[[36,0],[36,5]],'#111',.8);fR(g,34.5,5,3,3,'#e6b422');g.restore()};
// ---------- agricoltura ----------
VEH.tractor=(g,c)=>{sh2(g,-11,-9,22,18);fR(g,-13,-10,11,4.4,'#111');fR(g,-13,5.6,11,4.4,'#111');fR(g,5,-7.5,6,3,'#111');fR(g,5,4.5,6,3,'#111');fR(g,-9,-4.2,19,8.4,c);fR(g,-8,-3,7,6,'rgba(20,30,40,.7)');fR(g,2,-2.4,8,4.8,shade(c,-.2));fC(g,10,0,1.7,'#333')};
VEH.trailer=(g,c,o)=>{sh2(g,-13,-7,26,14);fR(g,-13,-7,26,14,'#3a3d40');fR(g,-12,-6,24,12,o.load||'#c9a227');g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();for(let x=-9;x<12;x+=4){g.moveTo(x,-6);g.lineTo(x,6)}g.stroke();fR(g,-9,-8,5,2,'#111');fR(g,-9,6,5,2,'#111');fR(g,13,-.6,6,1.2,'#444')};
VEH.plow=(g,c)=>{g.fillStyle=SHD;g.fillRect(-9,-8,14,18);fR(g,-9,-10,5,20,'#444');for(let y=-8;y<=8;y+=4)fP(g,[[-9,y],[-14,y+1.6],[-9,y+3]],'#8a8f94');fR(g,-5,-.8,10,1.6,'#555')};
VEH.combine=(g,c)=>{sh2(g,-16,-12,34,24);fR(g,-18,-14,4,28,'#d8d8d0');for(let y=-13;y<14;y+=3)fR(g,-18,y,4,1.2,'#a33');fR(g,-14,-9,24,18,c);fR(g,-12,-7,14,14,shade(c,.12));fR(g,4,-6,5,12,'rgba(20,30,40,.75)');fR(g,-14,-9,24,2,shade(c,-.25));sL(g,[[-6,-9],[-6,-17]],shade(c,-.3),2.4);wheel(g,6,-10,9,3.4);wheel(g,6,10,9,3.4);wheel(g,-8,-9.6,6,2.6);wheel(g,-8,9.6,6,2.6)};
VEH.quad=(g,c)=>{g.fillStyle=SHD;g.fillRect(-5,-5,11,12);wheel(g,-4,-4.4,4,2.2);wheel(g,-4,4.4,4,2.2);wheel(g,4,-4.4,4,2.2);wheel(g,4,4.4,4,2.2);fR(g,-5,-2.4,11,4.8,c);fR(g,-3,-1.4,4,2.8,'#222')};
// ---------- navicelle ----------
VEH.drop=(g,c)=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(4,6,28,15,0,0,TAU);g.fill();   // dropship a due motori
 for(const y of[-1,1]){fR(g,-8,y*18-4,26,8,shade(c,-.2));fC(g,19,y*18,4.2,'#14181c');fC(g,19,y*18,2.4,'#00e5ff');fR(g,-10,y*18-2.6,3,5.2,'#ff7a1a');fP(g,[[-4,y*8],[8,y*17-(y>0?-2:2)],[8,y*13],[-4,y*5]],shade(c,-.1))}
 fP(g,[[28,0],[20,-6],[-6,-8.5],[-18,-6],[-22,-3],[-22,3],[-18,6],[-6,8.5],[20,6]],c,'rgba(0,0,0,.5)');
 fP(g,[[26,0],[19,-4.4],[12,-4.4],[12,4.4],[19,4.4]],'rgba(120,200,235,.85)','rgba(0,0,0,.4)');
 fR(g,-22,-4,9,8,shade(c,-.25));sL(g,[[-16,-4],[-16,4]],'rgba(0,0,0,.5)',1);fR(g,-4,-1,12,2,shade(c,.18));fC(g,-8,0,2.4,shade(c,-.3))};
VEH.fighter=(g,c)=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.moveTo(26,3);g.lineTo(-14,21);g.lineTo(-10,3);g.lineTo(-14,-15);g.fill();
 fP(g,[[26,0],[-4,-5],[-17,-19],[-21,-18],[-12,-4],[-16,-3],[-16,3],[-12,4],[-21,18],[-17,19],[-4,5]],c,'rgba(0,0,0,.5)');
 fP(g,[[20,0],[11,-3],[6,-3],[6,3],[11,3]],'rgba(120,200,235,.85)');fR(g,-18,-2.6,5,5.2,'#2c3e50');fR(g,-21,-1.8,3,3.6,'#00e5ff');for(const y of[-12,12])fR(g,-12,y-1,8,2,shade(c,-.3))};
VEH.shuttle=(g,c)=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.moveTo(26,3);g.lineTo(-17,22);g.lineTo(-17,-16);g.fill();
 fP(g,[[26,0],[-12,-20],[-18,-20],[-18,20],[-12,20]],c,'rgba(0,0,0,.5)');fR(g,-19,-6,8,12,'#2c3e50');fR(g,-22,-4,4,8,'#00e5ff');
 fP(g,[[19,0],[10,-4],[4,-4],[4,4],[10,4]],'rgba(120,200,235,.85)');sL(g,[[-12,0],[10,0]],shade(c,-.3),1.4);fR(g,-8,-12,6,3,shade(c,.2));fR(g,-8,9,6,3,shade(c,.2))};
VEH.gunship=(g,c)=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(3,5,26,14,0,0,TAU);g.fill();
 fR(g,-6,-19,14,38,shade(c,-.15));for(const y of[-1,1]){fR(g,8,y*15-1,14,2,'#2a2e33');fR(g,-6,y*13-3,10,6,shade(c,-.3));fC(g,-8,y*17,3.4,'#14181c');fC(g,-8,y*17,2,'#ff7a1a')}
 fP(g,[[28,0],[18,-6],[-12,-7],[-20,-4],[-20,4],[-12,7],[18,6]],c,'rgba(0,0,0,.5)');fP(g,[[22,0],[15,-4],[9,-4],[9,4],[15,4]],'rgba(255,170,70,.85)');fR(g,22,-1,8,2,'#2a2e33');fR(g,-14,-3,10,6,shade(c,-.25))};
VEH.lander=(g,c)=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(4,6,30,22,0,0,TAU);g.fill();
 for(const[x,y]of[[-12,-17],[-12,17],[14,-17],[14,17]]){fC(g,x,y,6,'#2a2e33');fC(g,x,y,3.6,'#00e5ff');fC(g,x,y,1.4,'#fff')}
 fP(g,[[26,0],[20,-14],[-14,-14],[-24,-9],[-24,9],[-14,14],[20,14]],c,'rgba(0,0,0,.5)');fR(g,-24,-8,10,16,shade(c,-.3));g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;g.beginPath();g.moveTo(-14,-14);g.lineTo(-14,14);g.moveTo(0,-14);g.lineTo(0,14);g.stroke();fP(g,[[24,0],[19,-6],[15,-6],[15,6],[19,6]],'rgba(120,200,235,.85)');fR(g,-10,-9,18,18,shade(c,.1));fR(g,-4,-5,6,10,'#2a2e33')};
VEH.dronepod=(g,c)=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(3,5,12,12,0,0,TAU);g.fill();
 for(const[x,y]of[[-8,-8],[8,-8],[-8,8],[8,8]]){sL(g,[[0,0],[x,y]],'#333',2);fC(g,x,y,5.4,'rgba(200,220,235,.55)');g.strokeStyle='#555';g.lineWidth=.8;g.beginPath();g.arc(x,y,5.4,0,TAU);g.stroke()}fC(g,0,0,5,c);fC(g,2,0,2,'#00e5ff')};
// ---------- robot (mech) ----------
VEH.walker=(g,c,o)=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(2,4,14,13,0,0,TAU);g.fill();
 for(const y of[-1,1]){fR(g,-6,y*8-2.6,16,5.2,'#2a2e33');fR(g,8,y*8-3.4,5,6.8,'#1a1d20');fR(g,-6,y*8-2.6,16,1.2,shade('#2a2e33',.2))}   // piedi
 fP(g,[[8,-8],[-8,-9],[-12,-4],[-12,4],[-8,9],[8,8],[11,3],[11,-3]],c,'rgba(0,0,0,.5)');
 for(const y of[-1,1]){fR(g,-3,y*10.5-3,9,6,shade(c,-.2));if(!o.arm)fR(g,6,y*10.5-1.1,12,2.2,'#2a2e33')}   // spalle e armi
 fP(g,[[11,0],[5,-3.6],[3,-3.6],[3,3.6],[5,3.6]],'rgba(255,160,40,.9)');fC(g,-5,0,3.4,'#2a2e33');fC(g,-5,0,1.6,'#c0392b')};
VEH.heavymech=(g,c,o)=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(2,5,19,18,0,0,TAU);g.fill();
 for(const y of[-1,1]){fR(g,-9,y*11-3.6,22,7.2,'#25282c');fR(g,11,y*11-4.6,6,9.2,'#17191c')}
 fP(g,[[12,-11],[-10,-12],[-16,-5],[-16,5],[-10,12],[12,11],[15,5],[15,-5]],c,'rgba(0,0,0,.55)');
 for(const y of[-1,1]){fR(g,-5,y*14-4,12,8,shade(c,-.2));if(!o.arm){fR(g,7,y*14-2.4,16,2.4,'#2a2e33');fR(g,7,y*14+.4,16,2.4,'#2a2e33')}}
 fP(g,[[14,0],[7,-4.6],[3,-4.6],[3,4.6],[7,4.6]],'rgba(255,90,60,.9)');fR(g,-12,-5,7,10,shade(c,-.3));fC(g,-6,0,3,'#14161a')};
VEH.spider=(g,c,o)=>{g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(2,4,18,18,0,0,TAU);g.fill();
 g.strokeStyle='#2a2e33';g.lineWidth=2.6;g.lineJoin='round';for(const[sx,sy]of[[1,1],[1,-1],[-1,1],[-1,-1]]){g.beginPath();g.moveTo(sx*4,sy*3);g.lineTo(sx*13,sy*8);g.lineTo(sx*17,sy*16);g.stroke();fC(g,sx*17,sy*16,2,'#111')}
 fE(g,0,0,9,8,c);g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1;g.beginPath();g.ellipse(0,0,9,8,0,0,TAU);g.stroke();fC(g,4,0,3,'#14161a');fC(g,4.6,0,1.4,'#ff3b3b');if(!o.arm)fR(g,5,-.8,11,1.6,'#2a2e33')};
// ---------- dettagli in più dei mezzi qui sopra (si dipingono nello sfondo una volta sola: in partita non costano nulla) ----------
const VDT={rv:(g,P,r)=>{r=r||.45;for(const p of P){fC(g,p[0],p[1],r,'rgba(0,0,0,.55)');fC(g,p[0]-r*.3,p[1]-r*.3,r*.45,'rgba(255,255,255,.35)')}},   // rivetti
 sm:(g,x0,y0,x1,y1)=>{sL(g,[[x0,y0],[x1,y1]],'rgba(0,0,0,.38)',.45);sL(g,[[x0+.3,y0+.3],[x1+.3,y1+.3]],'rgba(255,255,255,.12)',.35)},   // giunzione
 ht:(g,x,y,r,c)=>{fC(g,x,y,r,'rgba(0,0,0,.45)');fC(g,x,y,r*.8,c);fC(g,x-r*.25,y-r*.25,r*.3,'rgba(255,255,255,.25)');fR(g,x-r*.5,y-.25,r,.5,'rgba(0,0,0,.4)')},   // botola tonda con la maniglia
 hl:(g,x,y,h)=>{fR(g,x,y-h/2,.9,h,'#fff3cf');fR(g,x,y-h/2,.9,.4,'rgba(0,0,0,.4)')},tl:(g,x,y,h)=>fR(g,x,y-h/2,.9,h,'#d83a2a'),   // fari e fanali
 mir:(g,x,y)=>{fR(g,x-1,y-.6,2,1.2,'#1a1d22');fR(g,x-.6,y-.3,1,.6,'rgba(170,210,240,.6)')},   // specchietto
 gl:(g,x,y,w,h)=>{g.fillStyle='rgba(180,220,250,.28)';g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w*.4,y+h);g.lineTo(x-w*.6,y+h);g.closePath();g.fill()},   // riflesso su un vetro
 hub:(g,x,y,w,h)=>{fR(g,x-w*.3,y-h*.22,w*.6,h*.44,'#3a3f46')},   // mozzo visibile della ruota
 sk:(g,x0,x1,y)=>{const n=Math.round((x1-x0)/4);for(let k=0;k<=n;k++)fC(g,x0+(x1-x0)*k/n,y,1.2,'#2c3037'),fC(g,x0+(x1-x0)*k/n,y,.5,'#5b6470')},   // ruote dei cingoli
 smk:(g,x,y,s)=>{for(let k=0;k<3;k++)fC(g,x-k*1.4,y,.6,'#1a1d22')},   // lanciafumogeni
 ant:(g,x,y,dx,dy)=>{sL(g,[[x,y],[x+dx,y+dy]],'#1a1d22',.45);fC(g,x+dx,y+dy,.5,'#ff4a3a')}};   // antenna
const VEH_DET={
 mbt:(g,c)=>{VDT.sk(g,-16,16,-8);VDT.sk(g,-16,16,8);VDT.rv(g,[[-14,-6.3],[-7,-6.3],[0,-6.3],[7,-6.3],[14,-6.3],[-14,6.3],[-7,6.3],[0,6.3],[7,6.3],[14,6.3]],.4);VDT.sm(g,12,-7,12,7);
  g.save();g.translate(-2,0);VDT.ht(g,3,3,1.6,shade(c,-.1));VDT.smk(g,5,-7.4);VDT.smk(g,5,7.4);fR(g,15,-1.7,3,3.4,'#202327');VDT.rv(g,[[-6,-4.6],[-6,4.6],[6,-5.6],[6,5.6]],.35);VDT.ant(g,-6,5,-5,4);g.restore()},
 heavy:(g,c)=>{VDT.sk(g,-21,21,-11);VDT.sk(g,-21,21,11);VDT.rv(g,[[-18,-9],[-9,-9],[0,-9],[9,-9],[18,-9],[-18,9],[-9,9],[0,9],[9,9],[18,9]],.45);VDT.sm(g,17,-10,17,10);
  g.save();g.translate(-3,0);VDT.ht(g,4,-5,1.8,shade(c,-.1));VDT.smk(g,7,-9.6);VDT.smk(g,7,9.6);for(const y of[-4,4])fR(g,20,y-1.9,3,3.8,'#1c1f23');VDT.rv(g,[[-8,-6],[-8,6],[9,-7.6],[9,7.6]],.4);VDT.ant(g,-8,7,-6,4);g.restore()},
 scout:(g,c)=>{for(const x of[-9,0,9])for(const y of[-8,8])VDT.hub(g,x,y,7,3.4);VDT.rv(g,[[-10,-5.4],[-2,-5.4],[6,-5.4],[-10,5.4],[-2,5.4],[6,5.4]],.35);VDT.hl(g,17.4,-2,1.6);VDT.hl(g,17.4,2,1.6);VDT.ant(g,-9,4,-4,3)},
 spg:(g,c)=>{VDT.sk(g,-18,18,-8);VDT.sk(g,-18,18,8);g.save();g.translate(-5,0);VDT.ht(g,-4,-4,1.6,shade(c,-.1));VDT.rv(g,[[-9,-7],[-9,7],[11,-7],[11,7],[1,-7],[1,7]],.4);for(const x of[20,30])fR(g,x,-2.2,1.2,4.4,'#1d2024');fR(g,-9,4.6,5,2.4,'#5a4a2a');g.restore()},
 sam:(g,c)=>{for(const x of[-15,-6,12,20])for(const y of[-9,9])VDT.hub(g,x,y,8,3.6);VDT.hl(g,21.2,-4.5,2);VDT.hl(g,21.2,4.5,2);VDT.gl(g,15,-4,3,3);VDT.rv(g,[[-12,-6.2],[-12,6.2],[12,-6.2],[12,6.2]],.4)},
 apc:(g,c)=>{for(const x of[-10,-3.5,3.5,10])for(const y of[-9,9])VDT.hub(g,x,y,6,3.4);VDT.rv(g,[[-14,-7],[-7,-7],[0,-7],[7,-7],[14,-7],[-14,7],[-7,7],[0,7],[7,7],[14,7]],.38);VDT.ht(g,-10,3,1.6,shade(c,-.15));for(const y of[-5,5])fR(g,19.4,y-.8,1,1.6,'#1a3040');VDT.ant(g,-14,-5,-4,-3)},
 hover:(g,c)=>{VDT.sm(g,10,-8.4,10,8.4);VDT.sm(g,-4,-10,-4,10);VDT.rv(g,[[14,-5.6],[14,5.6],[-10,-9.6],[-10,9.6]],.4);for(const y of[-12,12])for(let k=0;k<3;k++)fR(g,-16+k*3,y-1.2,.6,2.4,'rgba(0,0,0,.45)')},
 bus:(g,c)=>{VDT.mir(g,19.4,-7.2);VDT.mir(g,19.4,7.2);VDT.hl(g,22.6,-5,2);VDT.hl(g,22.6,5,2);VDT.gl(g,19.4,-4.6,1.6,4);for(let y=-3;y<=3;y+=1.5)sL(g,[[-22.4,y],[-20.4,y]],'rgba(0,0,0,.45)',.4);VDT.sm(g,14,-6.5,14,-4.6);VDT.sm(g,14,6.5,14,4.6)},
 van:(g,c)=>{VDT.mir(g,8,-7.1);VDT.mir(g,8,7.1);VDT.gl(g,10,-4.4,1.2,4);for(let x=-12;x<4;x+=3)sL(g,[[x,-4],[x,4]],'rgba(255,255,255,.12)',.4);VDT.sm(g,5.6,-6.5,5.6,-5)},
 pickup:(g,c)=>{VDT.mir(g,4.2,-6.6);VDT.mir(g,4.2,6.6);VDT.gl(g,5.6,-4,1,3.6);VDT.rv(g,[[-12.6,-4.6],[-12.6,4.6],[-1.6,-4.6],[-1.6,4.6]],.3)},
 jeep:(g,c)=>{fC(g,-11,0,2.4,'#111');fC(g,-11,0,1.1,'#4a5058');VDT.mir(g,2,-5.6);VDT.mir(g,2,5.6);for(const y of[-2,2])fR(g,-3.6,y-1.3,2.8,2.6,'#3a3226')},
 forklift:(g,c)=>{fR(g,4.4,-4.6,1,9.2,'#555');sL(g,[[-4,-3],[-4,3]],'rgba(255,255,255,.2)',.4);fC(g,-1,0,1.2,'#111');VDT.hl(g,3.8,-3.4,1.2);VDT.hl(g,3.8,3.4,1.2);fC(g,-7,3,.6,'#ffb02e')},
 tug:(g,c)=>{VDT.hl(g,8.8,-3.4,1.4);VDT.hl(g,8.8,3.4,1.4);VDT.rv(g,[[-7,-4.2],[-7,4.2],[-1,-4.2],[-1,4.2]],.35);fC(g,-7,0,.8,'#ffb02e')},
 dozer:(g,c)=>{VDT.sk(g,-10,12,-7.5);VDT.sk(g,-10,12,7.5);fC(g,-6,-3.4,.9,'#2a2d32');fC(g,-6,-3.4,.45,'#55595f');VDT.rv(g,[[-7,4.6],[0,4.6],[7,4.6]],.35);for(let y=-9;y<=9;y+=3)sL(g,[[13.6,y],[16.4,y]],'rgba(0,0,0,.3)',.4)},
 roller:(g,c)=>{for(const x of[-8,10])for(let y=-5;y<=5;y+=2.5)sL(g,[[x-3.6,y],[x+3.6,y]],'rgba(255,255,255,.12)',.4);fC(g,-3,4,.7,'#2a2d32');VDT.hl(g,5.2,-3.6,1.2);VDT.hl(g,5.2,3.6,1.2)},
 tractor:(g,c)=>{for(const[x0,y0,w,h]of[[-13,-10,11,4.4],[-13,5.6,11,4.4],[5,-7.5,6,3],[5,4.5,6,3]])for(let x=x0+.8;x<x0+w;x+=1.6)fR(g,x,y0,.6,h,'rgba(255,255,255,.12)');   // battistrada
  fC(g,4,-2.4,.9,'#2a2d32');fC(g,4,-2.4,.4,'#55595f');VDT.hl(g,9.6,-2.6,1.2);VDT.hl(g,9.6,2.6,1.2);sL(g,[[3,-2.4],[9,-2.4]],'rgba(0,0,0,.3)',.4);sL(g,[[3,2.4],[9,2.4]],'rgba(0,0,0,.3)',.4)},
 trailer:(g,c)=>{VDT.rv(g,[[-12.4,-6.6],[-4,-6.6],[4,-6.6],[12.4,-6.6],[-12.4,6.6],[-4,6.6],[4,6.6],[12.4,6.6]],.35);VDT.tl(g,-13.4,-5,1.6);VDT.tl(g,-13.4,5,1.6)},
 combine:(g,c)=>{for(let x=-13;x<10;x+=3)sL(g,[[x,-9],[x,-7.4]],'rgba(0,0,0,.3)',.4);VDT.gl(g,5,-5,1.6,5);VDT.hl(g,9.6,-6,1.6);VDT.hl(g,9.6,6,1.6);VDT.rv(g,[[-12,7.4],[-6,7.4],[0,7.4]],.35);fC(g,-6,-17,1.4,'#2a2d32')},
 quad:(g,c)=>{fR(g,-1,-.8,3,1.6,'#3a3226');VDT.hl(g,5.8,-1.4,1);VDT.hl(g,5.8,1.4,1)},
 drop:(g,c)=>{VDT.sm(g,12,-6.4,12,6.4);VDT.sm(g,0,-8.4,0,8.4);VDT.sm(g,-12,-7,-12,7);VDT.rv(g,[[16,-5],[16,5],[4,-7.6],[4,7.6],[-8,-7.6],[-8,7.6]],.4);VDT.gl(g,18,-3.8,3,3);for(const y of[-1,1])for(let k=0;k<3;k++)fR(g,-4+k*5,y*18-.4,2.4,.8,'rgba(0,0,0,.35)')},
 fighter:(g,c)=>{VDT.sm(g,6,-3.6,6,3.6);for(const s of[-1,1]){VDT.sm(g,-4,s*5,-14,s*16);VDT.rv(g,[[-8,s*9],[-12,s*13]],.35)}VDT.gl(g,14,-2.4,2,2)},
 shuttle:(g,c)=>{for(const s of[-1,1]){VDT.sm(g,-2,s*4,-12,s*17);VDT.rv(g,[[-4,s*8],[-8,s*12],[-14,s*16]],.4)}VDT.sm(g,0,-4,0,4);VDT.gl(g,13,-3,2.4,2.4)},
 gunship:(g,c)=>{for(const y of[-1,1]){VDT.rv(g,[[-4,y*17],[4,y*17],[4,y*13],[-4,y*13]],.35);fR(g,20,y*15-.4,2,.8,'#15171a')}VDT.sm(g,6,-6,6,6);VDT.sm(g,-10,-7,-10,7);VDT.gl(g,17,-3,2.6,2.6)},
 lander:(g,c)=>{VDT.rv(g,[[-12,-12],[-2,-12],[8,-12],[18,-12],[-12,12],[-2,12],[8,12],[18,12]],.45);VDT.ht(g,-1,0,2.2,'#3a3f46');VDT.gl(g,21,-4.4,2.4,3.6);for(let y=-6;y<=6;y+=2)sL(g,[[-23,y],[-17,y]],'rgba(0,0,0,.35)',.4)},
 dronepod:(g,c)=>{for(const[x,y]of[[-8,-8],[8,-8],[-8,8],[8,8]]){fC(g,x,y,1,'#2a2e33');sL(g,[[x-3.6,y],[x+3.6,y]],'rgba(40,40,40,.45)',.6)}VDT.rv(g,[[-2.4,-2.4],[2.4,-2.4],[-2.4,2.4],[2.4,2.4]],.3)},
 walker:(g,c)=>{VDT.sm(g,0,-8.6,0,8.6);VDT.rv(g,[[-8,-6],[-8,6],[5,-6.6],[5,6.6]],.4);for(const y of[-1,1])for(let k=0;k<3;k++)sL(g,[[-4+k*3,y*10.5-2.6],[-4+k*3,y*10.5+2.6]],'rgba(0,0,0,.35)',.4)},
 heavymech:(g,c)=>{VDT.sm(g,2,-11,2,11);VDT.sm(g,-12,-5,-12,5);VDT.rv(g,[[-8,-9.6],[-8,9.6],[8,-9.6],[8,9.6]],.45);for(const y of[-1,1])VDT.rv(g,[[-3,y*14-3],[5,y*14-3],[-3,y*14+3],[5,y*14+3]],.35)},
 spider:(g,c)=>{g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.45;g.beginPath();g.ellipse(0,0,6.4,5.6,0,0,TAU);g.stroke();for(const[sx,sy]of[[1,1],[1,-1],[-1,1],[-1,-1]])fC(g,sx*13,sy*8,1,'#4a5058');VDT.rv(g,[[-6,0],[0,-6.6],[0,6.6]],.35)}};
for(const k in VEH_DET){const f=VEH[k],d=VEH_DET[k];VEH[k]=(g,c,o)=>{f(g,c,o);d(g,c||'#7f8c8d',o||{})}}   // il disegno di sempre più i dettagli
// cabina dei camion (army, hauler, tanker, dumper, mixer): specchietti, giunzione del tetto, riflesso sul parabrezza
{const cab0=cab;cab=(g,x,c,w)=>{cab0(g,x,c,w);const h=w/2;VDT.mir(g,x+5.6,-h-.6);VDT.mir(g,x+5.6,h+.6);VDT.sm(g,x+3.6,-h+.6,x+3.6,h-.6);VDT.gl(g,x+6.8,-h+2,1,w*.36)}}
// ---------- animali (vista dall'alto, rivolti a +x) ----------
VEH.cow=(g,c)=>{g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(1.6,2.6,7.4,4.2,0,0,TAU);g.fill();fE(g,0,0,7,3.8,'#f1eee6');fE(g,-2,-1,2.6,1.6,c||'#3a2f2a',.4);fE(g,2.4,1.2,2,1.4,c||'#3a2f2a');fC(g,7.2,0,2.2,'#e9e4d8');fC(g,8.6,0,1.2,'#e7b6b0');fR(g,6,-3,1.2,1.8,'#ddd');fR(g,6,1.2,1.2,1.8,'#ddd');sL(g,[[-7,0],[-10,1.2]],'#2a2420',.9)};
VEH.sheep=(g)=>{g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(1.4,2.2,5,3.6,0,0,TAU);g.fill();fC(g,-1.4,-1,2.6,'#f5f3ee');fC(g,1.4,1.2,2.8,'#efece6');fC(g,-2,1.4,2.4,'#f1eee8');fC(g,1.8,-1.4,2.4,'#f5f3ee');fC(g,4.6,0,1.5,'#3b332e')};
VEH.pig=(g)=>{g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(1.6,2.4,5.6,3.4,0,0,TAU);g.fill();fE(g,0,0,5.4,3.2,'#e8a5a0');fC(g,5.4,0,2,'#eaaaa4');fR(g,7,-.8,1.2,1.6,'#c97d78');fE(g,4.6,-2.2,1.3,.9,'#d38d88');fE(g,4.6,2.2,1.3,.9,'#d38d88');sL(g,[[-5.4,0],[-7,1]],'#d38d88',.9)};
VEH.horse=(g,c)=>{g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(1.8,2.8,8.4,3.8,0,0,TAU);g.fill();fE(g,-1,0,7,3.4,c||'#7a4a2a');fE(g,6.6,0,3.6,2,c||'#7a4a2a',.0);fC(g,9.6,0,1.9,c||'#7a4a2a');sL(g,[[3,0],[8,0]],'#2a1a10',1.6);sL(g,[[-8,0],[-12,1.6]],'#2a1a10',1.4)};
VEH.hen=(g,c)=>{fE(g,0,0,2.4,1.7,c||'#f3efe6');fC(g,2.6,0,1.2,c||'#f3efe6');fC(g,3.6,-.2,.5,'#d32f2f')};
// ---------- oggetti ----------
VEH.crate=(g,c)=>{fR(g,-5,-4,10,8,'rgba(0,0,0,.28)');fR(g,-6,-5,10,10,c||'#8a6a3a');g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;g.strokeRect(-6,-5,10,10);g.beginPath();g.moveTo(-6,-5);g.lineTo(4,5);g.moveTo(4,-5);g.lineTo(-6,5);g.stroke()};
VEH.crates=(g,c)=>{for(const[x,y,s,k]of[[-6,-5,10,0],[5,-3,9,.1],[-3,6,8,-.1]]){fR(g,x-s/2+2,y-s/2+3,s,s,SHD);fR(g,x-s/2,y-s/2,s,s,shade(c||'#8a6a3a',k));g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;g.strokeRect(x-s/2,y-s/2,s,s);g.beginPath();g.moveTo(x-s/2,y-s/2);g.lineTo(x+s/2,y+s/2);g.stroke()}};
VEH.barrel=(g,c)=>{fC(g,1.2,1.8,3.2,SHD);fC(g,0,0,3.2,c||'#c0392b');g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.8;g.beginPath();g.arc(0,0,3.2,0,TAU);g.stroke();g.beginPath();g.arc(0,0,1.8,0,TAU);g.stroke()};
VEH.barrels=(g,c)=>{for(const[x,y,k]of[[-3.6,-3,0],[3.6,-3,1],[0,3.6,2],[-7.6,3.4,1]])veh(g,'barrel',x,y,0,[c||'#c0392b','#2e86c1','#7f8c8d'][k])};
VEH.pallet=(g,c)=>{fR(g,-7,-6,14,12,'#9a7b4f');g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;g.beginPath();for(let x=-4;x<=4;x+=4){g.moveTo(x,-6);g.lineTo(x,6)}g.stroke();fR(g,-5.4,-4.6,10.8,9.2,c||'#cfc8b8');g.strokeStyle='rgba(0,0,0,.3)';g.strokeRect(-5.4,-4.6,10.8,9.2)};
VEH.cone=(g)=>{fC(g,.8,1.2,2.6,SHD);fR(g,-2.4,-2.4,4.8,4.8,'#444');fC(g,0,0,1.9,'#ff6a1a');fC(g,0,0,.8,'#fff')};
VEH.sandbags=(g,c,o)=>{const n=o.n||5;g.fillStyle='#b8a878';g.strokeStyle='rgba(60,50,30,.55)';g.lineWidth=.8;for(let i=0;i<n;i++){const t=n>1?(i/(n-1)-.5):0,x=t*(o.w||26),y=Math.abs(t)*(o.bend||5);g.beginPath();g.ellipse(x,y,3.4,2.2,t*.8,0,TAU);g.fill();g.stroke()}};
VEH.tent=(g,c)=>{g.fillStyle=SHD;g.fillRect(-9,-7,20,16);fP(g,[[-10,-7],[10,-7],[10,7],[-10,7]],c||'#556b2f');sL(g,[[-10,0],[10,0]],shade(c||'#556b2f',-.35),1.6);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;g.strokeRect(-10,-7,20,14);fR(g,9,-2,2,4,'#222')};
VEH.booth=(g,c)=>{fR(g,-5,-5,12,12,SHD);fR(g,-6,-6,12,12,c||'#6b7580');fR(g,-5,-5,10,10,shade(c||'#6b7580',.14));fR(g,3,-4,2.6,8,'rgba(20,30,40,.8)');g.strokeStyle='rgba(0,0,0,.4)';g.strokeRect(-6,-6,12,12)};
VEH.boom=(g)=>{fR(g,-2,-2,4,4,'#444');g.fillStyle='#fff';g.fillRect(2,-1,30,2);g.fillStyle='#d32f2f';for(let x=2;x<30;x+=10)g.fillRect(x+4,-1,5,2)};
VEH.dish=(g,c)=>{fC(g,1,1.6,7,SHD);fC(g,0,0,7,'#cfd5da');g.strokeStyle='#6b7580';g.lineWidth=1;g.beginPath();g.arc(0,0,7,0,TAU);g.stroke();g.beginPath();g.arc(0,0,3.6,0,TAU);g.stroke();sL(g,[[0,0],[6,0]],'#444',1);fC(g,6,0,1.1,'#c0392b')};
VEH.mast=(g)=>{fR(g,-3,-3,6,6,SHD);g.strokeStyle='#444';g.lineWidth=1.2;g.strokeRect(-3,-3,6,6);sL(g,[[-3,-3],[3,3]],'#444',1);sL(g,[[3,-3],[-3,3]],'#444',1);fC(g,0,0,1.6,'#fff8c0')};
VEH.gen=(g,c)=>{fR(g,-8,-5,16,10,SHD);fR(g,-9,-6,16,11,c||'#f1c40f');g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.8;g.strokeRect(-9,-6,16,11);g.beginPath();for(let x=-6;x<5;x+=3){g.moveTo(x,-5);g.lineTo(x,4)}g.stroke();fR(g,3,-5,3,4,'#444')};
VEH.toolcart=(g,c)=>{fR(g,-5,-3,10,8,SHD);fR(g,-6,-4,10,8,c||'#c0392b');fR(g,-5,-3,8,6,'#2a2e33');for(const[x,y]of[[-3,-1],[0,1.4],[2,-1.2]])fR(g,x,y,2.6,1,'#bbb')};
VEH.haybale=(g)=>{fC(g,1.4,2,5.6,SHD);fC(g,0,0,5.4,'#d4b24c');g.strokeStyle='rgba(120,90,20,.55)';g.lineWidth=.8;for(const r of[1.6,3.2,4.8]){g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}};
VEH.haysq=(g)=>{fR(g,-5,-4,12,9,SHD);fR(g,-6,-5,12,9,'#d4b24c');g.strokeStyle='rgba(120,90,20,.6)';g.lineWidth=.8;g.strokeRect(-6,-5,12,9);sL(g,[[-2,-5],[-2,4]],'#6b5a2a',.8);sL(g,[[2,-5],[2,4]],'#6b5a2a',.8)};
VEH.trough=(g)=>{fR(g,-7,-2,14,5,SHD);fR(g,-8,-3,14,5,'#6b5a3a');fR(g,-7,-2,12,3,'#3f87ad')};
VEH.log=(g,c)=>{fR(g,-9,-2.4,19,5.2,SHD);fR(g,-10,-3,19,5,c||'#7a5a36');fC(g,-10,-.5,2.5,'#cfae7a');fC(g,-10,-.5,1,'#8a6a3e')};
VEH.logs=(g)=>{for(const[x,y]of[[0,-6],[1,-1.2],[-1,3.6],[.4,8.4]])veh(g,'log',x,y,0,['#7a5a36','#6e4f2e','#85633d'][(x*3+y*7|0)&1?1:0])};
VEH.table=(g)=>{fR(g,-6,-3,12,7,SHD);fR(g,-7,-4,12,7,'#8a6a3a');fR(g,-7,-7.6,12,2.4,'#6e5230');fR(g,-7,3.6,12,2.4,'#6e5230');fC(g,-1,-.5,5.6,'rgba(210,60,60,.8)')};
VEH.bench=(g)=>{fR(g,-6,-1.6,12,4,SHD);fR(g,-7,-2.4,12,3.6,'#7a5a36');fR(g,-7,-2.4,12,.9,'#9a7a4c')};
VEH.sunbed=(g,c)=>{fR(g,-5,-2,11,5,SHD);fR(g,-6,-3,11,5,c||'#f4f1e8');fR(g,-6,-3,4,5,shade(c||'#f4f1e8',-.15))};
VEH.parasol=(g,c)=>{fC(g,1.6,2.2,8,SHD);fC(g,0,0,8,c||'#e74c3c');g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;g.beginPath();for(let i=0;i<4;i++){g.moveTo(0,0);g.lineTo(Math.cos(i*Math.PI/4)*8,Math.sin(i*Math.PI/4)*8);g.moveTo(0,0);g.lineTo(-Math.cos(i*Math.PI/4)*8,-Math.sin(i*Math.PI/4)*8)}g.stroke();fC(g,0,0,1,'#333')};
VEH.stall=(g,c,o)=>{const w=o.w||18,h=o.h||12;fR(g,-w/2+2,-h/2+3,w,h,SHD);fR(g,-w/2,-h/2,w,h,'#d8d2c0');g.fillStyle=c||'#e74c3c';for(let x=-w/2;x<w/2-1;x+=4)g.fillRect(x,-h/2,2,h);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.8;g.strokeRect(-w/2,-h/2,w,h)};
VEH.shelter=(g)=>{fR(g,-10,-5,22,11,SHD);fR(g,-11,-6,22,11,'rgba(120,160,185,.55)');g.strokeStyle='#4a5560';g.lineWidth=1.2;g.strokeRect(-11,-6,22,11);sL(g,[[-9,2],[9,2]],'#6b7580',1.6)};
VEH.skid=(g)=>{g.strokeStyle='rgba(8,8,10,.4)';g.lineWidth=1.6;for(const y of[-3,3]){g.beginPath();g.moveTo(-34,y);g.quadraticCurveTo(-12,y+(y>0?4:-4),8,y);g.stroke()}};
VEH.debris=(g,c,o)=>{const sd=o.s||7;for(let i=0;i<7;i++){const x=(hs(i,sd,11)-.5)*34,y=(hs(i,sd,12)-.5)*24,s=2+hs(i,sd,13)*4;g.save();g.translate(x,y);g.rotate(hs(i,sd,14)*TAU);fR(g,-s/2+1,-s/3+1,s,s*.7,SHD);fR(g,-s/2,-s/3,s,s*.7,['#666','#888','#444','#9a7a4a'][i&3]);g.restore()}};
VEH.fire=(g)=>{fC(g,0,0,9,'rgba(255,120,30,.28)');fC(g,0,0,5.6,'rgba(255,170,50,.5)');fC(g,0,0,2.8,'rgba(255,240,150,.9)')};
VEH.spark=(g)=>{g.strokeStyle='rgba(255,230,120,.95)';g.lineWidth=1;g.beginPath();for(let i=0;i<7;i++){const a=i*.9;g.moveTo(Math.cos(a)*1.5,Math.sin(a)*1.5);g.lineTo(Math.cos(a)*(5+i%3*2),Math.sin(a)*(5+i%3*2))}g.stroke();fC(g,0,0,1.8,'#fff')};
VEH.carwreck=(g,c)=>{g.fillStyle='rgba(20,15,10,.4)';g.beginPath();g.ellipse(0,0,17,11,0,0,TAU);g.fill();fR(g,-12,-5.5,24,11,shade(c||'#7f8c8d',-.45));fR(g,-8,-4.5,10,9,'#222');fR(g,5,-5.5,5,3,'#554');g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=1;g.beginPath();g.moveTo(-12,-5.5);g.lineTo(0,2);g.lineTo(12,-3);g.stroke()};
// ===== barche: stessa firma della vecchia boat() (len/wid in pixel) + 10 tipi (sty). Quelle veloci lasciano la scia =====
const BOAT_BASE=[[24,.42],[26,.42],[18,.40],[28,.46],[40,.34],[24,.50],[34,.30],[42,.26],[13,.24],[22,.40]];   // [lunghezza base, rapporto larghezza/lunghezza] per tipo
function vessel(g,x,y,a,col,len,wid,sty){sty=sty|0;if(M&&M.th&&!M.hi){alienRig(g,x,y,a,len,wid,sty);return}   // pianeti: al posto delle barche impianti minerari galleggianti
 const l=len/2,w=wid/2;col=col||'#ffffff';if(DEC.g===g)decReg(g,'boat',x,y,a,col,1,{l:len,w:wid,y:sty});g.save();g.translate(x,y);g.rotate(a);
 if(sty==0||sty==2||sty==5||sty==6||sty==9){g.lineCap='round';g.strokeStyle='rgba(255,255,255,.34)';g.lineWidth=Math.max(1.4,w*.45);g.beginPath();g.moveTo(-l*.9,-w*.5);g.lineTo(-l*2.5,-w*1.7);g.moveTo(-l*.9,w*.5);g.lineTo(-l*2.5,w*1.7);g.stroke();g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=w*.9;g.beginPath();g.moveTo(-l,0);g.lineTo(-l*3,0);g.stroke();g.lineCap='butt'}
 g.fillStyle='rgba(0,20,40,.3)';g.beginPath();g.ellipse(2,3,l,w,0,0,TAU);g.fill();
 const hull=(c,k)=>{k=k||1;g.fillStyle=c;g.beginPath();g.moveTo(l*k,0);g.bezierCurveTo(l*.6*k,w*k,-l*.7*k,w*k,-l*k,w*.75*k);g.lineTo(-l*k,-w*.75*k);g.bezierCurveTo(-l*.7*k,-w*k,l*.6*k,-w*k,l*k,0);g.fill()};
 const box=(x0,y0,w0,h0,c)=>{g.fillStyle=c;g.fillRect(x0,y0,w0,h0)};
 if(sty==1){hull(col);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.stroke();box(-l*.65,-w*.62,l*.95,w*1.24,'#8a6a3a');box(l*.1,-w*.5,l*.45,w,'#ecebe4');box(l*.4,-w*.38,l*.1,w*.76,'#2b3a46');g.strokeStyle='#555';g.lineWidth=Math.max(1,w*.12);g.beginPath();g.moveTo(-l*.4,0);g.lineTo(-l*.95,-w*1.3);g.stroke();fR(g,-l*.62,-w*.3,l*.3,w*.6,'#38617a');g.fillStyle='#f39c12';for(const yy of[-.4,.4]){g.beginPath();g.arc(-l*.1,w*yy,Math.max(1,w*.14),0,TAU);g.fill()}}
 else if(sty==2){g.strokeStyle='#2c3e50';g.lineWidth=Math.max(2,w*.42);g.lineJoin='round';g.beginPath();g.moveTo(-l,-w*.78);g.lineTo(l*.55,-w*.78);g.lineTo(l,0);g.lineTo(l*.55,w*.78);g.lineTo(-l,w*.78);g.stroke();box(-l*.8,-w*.5,l*1.5,w,'#cfd6dc');box(-l*.05,-w*.3,l*.3,w*.6,col);box(-l*1.02,-w*.34,l*.22,w*.68,'#222');g.fillStyle='#111';g.fillRect(-l*1.1,-w*.2,l*.1,w*.4)}
 else if(sty==3){hull(col);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.stroke();hull('#c9a56a',.72);g.fillStyle='rgba(255,255,255,.9)';g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.8;
  g.beginPath();g.moveTo(l*.1,0);g.lineTo(-l*.75,w*.2);g.quadraticCurveTo(-l*.45,w*1.9,l*.08,w*2.1);g.closePath();g.fill();g.stroke();g.beginPath();g.moveTo(l*.2,0);g.lineTo(l*.8,w*.05);g.quadraticCurveTo(l*.6,w*1.4,l*.22,w*1.7);g.closePath();g.fill();g.stroke();fC(g,l*.1,0,Math.max(1,w*.14),'#333')}
 else if(sty==4){g.fillStyle=col;g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1.2;g.beginPath();g.moveTo(l,-w*.5);g.lineTo(l*.82,-w);g.lineTo(-l,-w);g.lineTo(-l,w);g.lineTo(l*.82,w);g.lineTo(l,w*.5);g.closePath();g.fill();g.stroke();
  const n=Math.max(2,Math.round(len/12));for(let i=0;i<n;i++){const cx=-l*.78+i*(l*1.5/n);for(const yy of[-1,0]){fR(g,cx,yy*w*.82+(yy?0:w*.02),l*1.5/n-1.2,w*.78,CONT_COL[(i*3+(yy?0:5)+(len|0))%CONT_COL.length])}}
  box(-l*.98,-w*.34,l*.22,w*.68,'#ecebe4')}
 else if(sty==5){hull(col,1);g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1.3;g.stroke();box(-l*.3,-w*.55,l*.6,w*1.1,'#ecebe4');box(l*.12,-w*.4,l*.14,w*.8,'#2b3a46');fC(g,-l*.45,0,w*.34,'#c0392b');g.fillStyle='#111';for(let i=-2;i<=2;i++){g.beginPath();g.arc(l*.82-Math.abs(i)*l*.08,i*w*.3,Math.max(1,w*.13),0,TAU);g.fill()}}
 else if(sty==6){hull('#7b8791');g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.2;g.stroke();box(-l*.5,-w*.5,l*.9,w,'#5f6b75');box(-l*.15,-w*.34,l*.3,w*.68,'#2b3a46');fC(g,l*.45,0,w*.42,'#4c555d');box(l*.45,-w*.1,l*.45,w*.2,'#222');sL(g,[[-l*.4,-w*.4],[-l*.4,w*.4]],'#222',Math.max(1,w*.14));box(-l*.92,-w*.5,l*.25,w,'#c0392b')}
 else if(sty==7){hull('#f4f1e8');g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1.2;g.stroke();hull('#c8a96a',.7);box(-l*.2,-w*.55,l*.7,w*1.1,'#f4f1e8');box(l*.02,-w*.42,l*.4,w*.84,'rgba(35,55,75,.85)');box(-l*.8,-w*.28,l*.38,w*.56,'#f0d9a8');fC(g,-l*.62,0,w*.18,col)}
 else if(sty==8){g.fillStyle=col;g.beginPath();g.moveTo(l,0);g.quadraticCurveTo(0,w*1.25,-l,0);g.quadraticCurveTo(0,-w*1.25,l,0);g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.stroke();fC(g,0,0,Math.max(1,w*.55),'#e8c39a');sL(g,[[-l*.3,-w*1.5],[l*.3,w*1.5]],'#8a6a3a',1)}
 else if(sty==9){hull(col);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.stroke();box(-l*.5,-w*.5,l*.8,w,'#a8875a');for(const[xx,yy]of[[-.3,-.25],[0,.2],[.15,-.2]])fR(g,l*xx-w*.25,w*yy-w*.2,w*.5,w*.4,'#6e5230');box(l*.4,-w*.2,l*.15,w*.4,'#2b3a46')}
 else{hull(col);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.stroke();box(-l*.5,-w*.5,l*.7,w,'rgba(255,255,255,.88)');g.fillStyle='#1d2a36';g.beginPath();g.arc(l*.2,0,w*.45,-Math.PI/2,Math.PI/2);g.fill();if(len>35){g.strokeStyle='#e74c3c';g.lineWidth=1.6;g.beginPath();g.arc(-l*.2,0,w*.3,0,TAU);g.stroke()}box(-l*.8,-w*.18,l*.2,w*.36,'#222')}
 g.restore()}
// ===== pianeti: impianti galleggianti sui laghi (oggi solo Tritone: metano liquido), uno per ogni tipo di barca =====
// lunghi come le barche (anche accanto al pontile): 0 chiatta cisterna · 1 draga di cristalli · 2 zattera di pompaggio · 4 convoglio di serbatoi · 5 draga
// (ks: un po' più grandi delle barche) · larghi, al largo: 3 torre di trivellazione · 6 torcia del gas · 7 piattaforma di atterraggio · 9 serbatoi sferici · 8 boa con sensori
function alienRig(g,x,y,a,len,wid,sty){const ks=clamp(88/len,1,sty==8?1.8:sty==3||sty==6||sty==7||sty==9?1.7:1.35),l=len*ks/2,w=wid*ks/2,R=Math.min(l,w*2.2);if(DEC.g===g)decReg(g,'boat',x,y,a,'#8b929b',1,{l:len,w:wid,y:sty,al:1});   // al: immagini dei resti separate da quelle delle barche
 const[A,B,K,L]=alCol(),D='#1b2430',poly=(n,r,c,t0)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<n;i++){const t=(t0||0)+i/n*TAU;i?g.lineTo(Math.cos(t)*r,Math.sin(t)*r):g.moveTo(Math.cos(t)*r,Math.sin(t)*r)}g.closePath();g.fill()},
  ring=(X,Y,r,c,wd)=>{g.strokeStyle=c;g.lineWidth=wd;g.beginPath();g.arc(X,Y,r,0,TAU);g.stroke()},
  lamp=(X,Y,c)=>{fC(g,X,Y,Math.max(1.6,w*.2),c==='r'?'rgba(255,80,60,.3)':'rgba(140,235,255,.3)');fC(g,X,Y,Math.max(.8,w*.09),c==='r'?'#ff5a48':L)},
  cyl=(X,Y,W,H)=>{const gr=g.createLinearGradient(0,Y-H/2,0,Y+H/2);gr.addColorStop(0,B);gr.addColorStop(.4,'#d5deea');gr.addColorStop(1,B);g.fillStyle=gr;g.beginPath();g.roundRect(X-W/2,Y-H/2,W,H,Math.min(W,H)/2);g.fill();fR(g,X-W*.22,Y-H/2,Math.max(1,W*.06),H,K);fR(g,X+W*.16,Y-H/2,Math.max(1,W*.06),H,K)},
  ball=(X,Y,r)=>{fC(g,X+r*.14,Y+r*.18,r,'rgba(0,0,0,.35)');const gr=g.createRadialGradient(X-r*.35,Y-r*.35,r*.1,X,Y,r);gr.addColorStop(0,'#f2f8ff');gr.addColorStop(.5,A);gr.addColorStop(1,B);fC(g,X,Y,r,gr);ring(X,Y,r*.62,'rgba(20,28,40,.35)',Math.max(.6,r*.08));fC(g,X,Y,r*.16,K)},
  cry=(X,Y,r,t)=>{g.save();g.translate(X,Y);g.rotate(t);g.fillStyle='#5ce0d0';g.beginPath();g.moveTo(r,0);g.lineTo(0,r*.45);g.lineTo(-r,0);g.lineTo(0,-r*.45);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.moveTo(r,0);g.lineTo(0,-r*.45);g.lineTo(-r,0);g.closePath();g.fill();g.restore()},
  hull=()=>{g.fillStyle=D;g.beginPath();g.roundRect(-l,-w,l*2,w*2,w*.5);g.fill();g.fillStyle=B;g.beginPath();g.roundRect(-l+1.2,-w+1.2,l*2-2.4,w*2-2.4,w*.4);g.fill();for(const e of[-1,1])fR(g,e*l*.9-l*.04,-w+1.2,l*.08,w*2-2.4,K)};
 g.save();g.translate(x,y);g.rotate(a);
 const wide=sty==3||sty==6||sty==7||sty==9;
 if(wide){fC(g,0,0,R*1.12,'rgba(225,235,255,.16)');fC(g,R*.1,R*.13,R*.95,'rgba(0,10,30,.35)')}
 else if(sty!=8){g.fillStyle='rgba(225,235,255,.16)';g.beginPath();g.ellipse(0,0,l*1.12,w*1.4,0,0,TAU);g.fill();g.fillStyle='rgba(0,10,30,.35)';g.fillRect(-l+2,-w+3,l*2,w*2)}
 if(sty==3){for(let i=0;i<4;i++){const t=i*TAU/4+Math.PI/4,X=Math.cos(t)*R*.78,Y=Math.sin(t)*R*.78;sL(g,[[0,0],[X,Y]],D,Math.max(2,R*.2));fC(g,X,Y,R*.22,D);fC(g,X,Y,R*.17,A);fC(g,X,Y,R*.07,K)}   // quattro galleggianti, ponte e torre a traliccio
  poly(8,R*.66,D,Math.PI/8);poly(8,R*.6,B,Math.PI/8);poly(8,R*.46,A,Math.PI/8);const q=R*.3;g.strokeStyle=K;g.lineWidth=Math.max(1.2,R*.07);g.strokeRect(-q,-q,q*2,q*2);g.beginPath();g.moveTo(-q,-q);g.lineTo(q,q);g.moveTo(q,-q);g.lineTo(-q,q);g.stroke();fC(g,0,0,R*.14,D);fC(g,0,0,R*.08,L);lamp(q,-q,'r');fR(g,-R*.56,R*.1,R*.2,R*.26,'#d5deea')}
 else if(sty==6){poly(6,R*.8,D);poly(6,R*.73,B);poly(6,R*.5,A);sL(g,[[-R*.6,0],[R*.75,0]],K,Math.max(1.4,R*.1));cyl(-R*.28,R*.3,R*.6,R*.24);cyl(-R*.28,-R*.3,R*.6,R*.24);   // torcia: brucia il gas in eccesso
  fC(g,R*.6,0,R*.34,'rgba(90,170,255,.25)');fC(g,R*.6,0,R*.2,'rgba(140,215,255,.6)');fC(g,R*.6,0,R*.1,'#f4fbff')}
 else if(sty==7){poly(6,R*.92,D);poly(6,R*.85,B);poly(6,R*.7,A);g.setLineDash([R*.16,R*.1]);ring(0,0,R*.5,K,Math.max(1.2,R*.06));g.setLineDash([]);for(const[X,Y,W,H]of[[-.2,-.26,.1,.52],[.1,-.26,.1,.52],[-.2,-.05,.4,.1]])fR(g,X*R,Y*R,W*R,H*R,'#e8eef6');for(let i=0;i<6;i++)lamp(Math.cos(i*TAU/6)*R*.8,Math.sin(i*TAU/6)*R*.8,i%3?0:'r')}
 else if(sty==9){const P=[[-.42,-.3],[.42,-.3],[0,.45]];for(let i=0;i<3;i++)sL(g,[[P[i][0]*R,P[i][1]*R],[P[(i+1)%3][0]*R,P[(i+1)%3][1]*R]],D,Math.max(2,R*.2));for(let i=0;i<3;i++)sL(g,[[P[i][0]*R,P[i][1]*R],[P[(i+1)%3][0]*R,P[(i+1)%3][1]*R]],K,Math.max(1,R*.07));for(const p of P)ball(p[0]*R,p[1]*R,R*.36);lamp(0,-R*.3,'r')}
 else if(sty==8){const r=Math.max(4.5,w*1.5);fC(g,0,0,r*1.35,'rgba(225,235,255,.16)');fC(g,r*.15,r*.2,r,'rgba(0,10,30,.4)');fC(g,0,0,r,D);fC(g,0,0,r*.86,K);fC(g,0,0,r*.6,B);sL(g,[[0,0],[r*1.1,-r*1.1]],'#d5deea',1.2);fC(g,r*1.1,-r*1.1,r*.2,'#ff5a48');fC(g,0,0,r*.24,L)}
 else if(sty==1||sty==5){hull();fR(g,-l*.72,-w*.62,l*.9,w*1.24,D);for(let i=0;i<9;i++)cry(-l*.62+(i%5)*l*.17,(i%3-1)*w*.36,w*.42,i*1.3);fR(g,l*.3,-w*.6,l*.3,w*1.2,'#d5deea');fR(g,l*.48,-w*.45,l*.08,w*.9,L);   // stiva di cristalli, cabina e ruota a tazze
  sL(g,[[l*.6,0],[l*1.0,0]],K,Math.max(1.6,w*.28));fC(g,l*1.02,0,w*.52,D);for(let i=0;i<8;i++)fC(g,l*1.02+Math.cos(i*TAU/8)*w*.5,Math.sin(i*TAU/8)*w*.5,w*.14,K);fC(g,l*1.02,0,w*.2,A)}
 else if(sty==2){hull();for(const X of[-.45,.2]){fC(g,X*l,0,w*.66,D);fC(g,X*l,0,w*.54,A);for(let i=0;i<3;i++){const t=i*TAU/6+.4;sL(g,[[X*l-Math.cos(t)*w*.48,-Math.sin(t)*w*.48],[X*l+Math.cos(t)*w*.48,Math.sin(t)*w*.48]],D,Math.max(.8,w*.12))}fC(g,X*l,0,w*.16,K)}sL(g,[[-l*.45,-w*.8],[l*.75,-w*.8]],L,Math.max(1,w*.14));fR(g,l*.56,-w*.5,l*.24,w,'#d5deea');lamp(l*.68,0,'r')}
 else{hull();const n=sty==4?3:2,W=l*1.6/n;for(let i=0;i<n;i++)cyl(-l*.8+W*(i+.5),0,W*.92,w*1.3);sL(g,[[-l*.8,-w*.78],[l*.8,-w*.78]],K,Math.max(.8,w*.1));lamp(l*.9,0,'r');lamp(-l*.9,0)}
 g.restore()}
// ===== scene tematiche: gruppi coerenti di veicoli e oggetti. Disegnate nell'origine (l'angolo lo applica pProps); f.s = seme locale =====
const SCN={};
const lh=(f,i,k)=>hs(i,(f.s|0)+(k||0),DC.seed+91);
const V=(g,k,x,y,a,c,s,o)=>veh(g,k,x,y,a,c,s,o);
const hose=(g,pts,c)=>{g.lineCap='round';g.lineJoin='round';sL(g,pts,'rgba(0,0,0,.25)',3);g.save();g.translate(-.6,-.6);sL(g,pts,c||'#222',2);g.restore();g.lineCap='butt'};
const matRect=(g,w,h,hz)=>{fR(g,-w/2-2,-h/2-2,w+4,h+4,'rgba(0,0,0,.3)');fR(g,-w/2,-h/2,w,h,'#4a4f55');g.strokeStyle='rgba(255,255,255,.1)';g.lineWidth=1;g.beginPath();for(let x=-w/2+10;x<w/2;x+=10){g.moveTo(x,-h/2);g.lineTo(x,h/2)}g.stroke();if(hz){g.strokeStyle='#d9b300';g.lineWidth=2.4;g.setLineDash([7,6]);g.strokeRect(-w/2+3,-h/2+3,w-6,h-6);g.setLineDash([])}};
SCN.supply=(g,f)=>{const k=lh(f,1)*3|0;
 V(g,k==0?'tanker':k==1?'army':'hauler',-16,-10,-.25+lh(f,2)*.3,k==0?'#c0392b':MIL_COL[0],1);
 V(g,'crates',22,-16,lh(f,3)*.6,'#8a6a3a');V(g,'barrels',22,10,0,'#c0392b');V(g,'pallet',-24,16,.2,'#cfc8b8');V(g,'crate',-8,19,.3,'#6e5230');
 hose(g,[[-2,-8],[8,-4],[12,2],[16,8]],'#222');V(g,'cone',-34,-2,0);V(g,'cone',30,-2,0);if(lh(f,4)<.5)V(g,'forklift',8,22,2.6,'#e67e22')};
SCN.repair=(g,f)=>{const big=f.big,list=big?['drop','lander','gunship','shuttle']:['walker','heavymech','spider','mbt','hover','apc','drop'],kind=list[(lh(f,5)*list.length)|0],W=big?84:62,Hh=big?60:46;
 matRect(g,W,Hh,1);
 g.strokeStyle='#e6b422';g.lineWidth=2;g.strokeRect(-W/2-7,-Hh/2-7,W+14,Hh+14);g.beginPath();for(const sx of[-1,1])for(const sy of[-1,1]){g.moveTo(sx*(W/2+7),sy*(Hh/2+7));g.lineTo(sx*(W/2+7),sy*(Hh/2+7)-sy*10)}g.stroke();   // portale di manutenzione sopra il mezzo
 g.fillStyle='#e6b422';for(const sx of[-1,1])for(const sy of[-1,1])g.fillRect(sx*(W/2+7)-2.5,sy*(Hh/2+7)-2.5,5,5);
 sL(g,[[-W/2-7,0],[W/2+7,0]],'rgba(230,180,34,.7)',2.6);fR(g,-4,-Hh/2-7,8,Hh+14,'rgba(230,180,34,.35)');
 V(g,kind,0,0,lh(f,6)*.5-.25,kind=='mbt'||kind=='apc'?MIL_COL[1]:kind=='hover'?'#7f8c8d':GRY_COL[0],big&&kind=='drop'?1:1,{arm:1});
 V(g,'spark',lh(f,7)*16-4,lh(f,8)*14-7,0);V(g,'spark',-12-lh(f,9)*8,lh(f,10)*18-9,0);
 V(g,'mcrane',-W/2-6,-Hh/2-18,.05,'#e6b422',.9,{arm:.7+lh(f,11)*.8});
 V(g,'toolcart',W/2+12,Hh/2+4,.3,'#c0392b');V(g,'crate',W/2+10,-Hh/2+6,.2,'#6e5230');V(g,'barrels',-W/2-20,Hh/2+14,0,'#2e86c1');V(g,'gen',W/2+14,-Hh/2-12,0.1,'#f1c40f');
 hose(g,[[W/2+12,-Hh/2-8],[W/2,-6],[10,-2]],'#c0392b');V(g,'mast',-W/2-4,Hh/2+8,0);V(g,'mast',W/2+4,-Hh/2-3,0);
 g.fillStyle='#777';g.fillRect(-W/2+4,Hh/2-9,5,3);g.fillRect(-W/2+12,Hh/2-8,4,4)};   // pezzi di ricambio
SCN.tankPark=(g,f)=>{const n=f.n||3,kinds=f.des?['mbt','heavy','spg','apc','scout']:['mbt','mbt','heavy','spg','apc','scout','sam'],col=f.des?DES_COL:MIL_COL,sp=27;
 g.fillStyle='rgba(60,80,50,.22)';g.fillRect(-34,-n*sp/2-7,68,n*sp+14);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.2;g.setLineDash([6,5]);g.strokeRect(-34,-n*sp/2-7,68,n*sp+14);g.setLineDash([]);
 for(let i=0;i<n;i++){const k=kinds[(lh(f,20+i)*kinds.length)|0];V(g,k,(lh(f,30+i)-.5)*6,(i-(n-1)/2)*sp,(lh(f,40+i)-.5)*.14,col[(lh(f,50+i)*col.length)|0],1)}
 V(g,'jeep',-30,(n*sp)/2+14,.4,col[0],1);V(g,'barrels',32,(n*sp)/2+10,0,'#556b2f');V(g,'sandbags',0,-n*sp/2-14,0,null,1,{n:6,w:34})};
SCN.checkpoint=(g,f)=>{fR(g,-30,-24,60,10,'rgba(80,80,80,.25)');V(g,'booth',-2,-19,0,'#6b7580');V(g,'boom',0,-9,Math.PI/2*(f.open?-.1:1),null,1);V(g,'sandbags',-18,-23,0,null,1,{n:4,w:16,bend:2});V(g,'sandbags',18,-23,0,null,1,{n:4,w:16,bend:2});V(g,'cone',-6,16,0);V(g,'cone',8,16,0);V(g,f.rhino?'apc':'jeep',-23,-5,.15,MIL_COL[2],1);V(g,'mast',24,-12,0)};
SCN.fieldCamp=(g,f)=>{const col=f.des?DES_COL:MIL_COL;for(const[x,y,a]of[[-20,-14,0],[8,-22,.1],[-4,8,-.1]])V(g,'tent',x,y,a,col[(lh(f,x+99)*col.length)|0],1);
 V(g,'fire',24,6,0);V(g,'log',17,12,1.2);V(g,'log',31,12,-1.2);V(g,'sandbags',22,-12,Math.PI/2,null,1,{n:5,w:24,bend:4});V(g,lh(f,3)<.5?'jeep':'army',-30,18,.5,col[1],1);V(g,'dish',-36,-4,0);V(g,'crates',10,24,.2,'#6e5230');V(g,'gen',-14,26,0,'#f1c40f')};
SCN.sam=(g,f)=>{const col=f.des?DES_COL:MIL_COL;V(g,'sam',-6,-16,.1,col[0],1);V(g,'sam',-6,16,-.1,col[1],1);V(g,'army',22,0,Math.PI/2,col[2],1);V(g,'dish',28,-22,0);V(g,'sandbags',-30,0,Math.PI/2,null,1,{n:7,w:44,bend:5});V(g,'crates',32,22,.2,'#6e5230')};
SCN.apron=(g,f)=>{const n=f.n||3,kinds=['drop','shuttle','fighter','gunship','lander'];for(let i=0;i<n;i++){const k=kinds[(lh(f,60+i)*kinds.length)|0],x=(i-(n-1)/2)*74;V(g,k,x,(lh(f,70+i)-.5)*6,Math.PI/2*(f.dir||1),GRY_COL[(lh(f,80+i)*3)|0],1)}
 V(g,'tug',-(n*37)-2,12,.3,'#e67e22',1);if(lh(f,5)<.6)V(g,'tanker',(n*37)+8,14,0,'#c0392b',1);V(g,'cone',-n*37+10,26,0);V(g,'cone',n*37-10,26,0)};
SCN.fuelDepot=(g,f)=>{fR(g,-40,-30,80,60,'rgba(70,70,60,.35)');g.strokeStyle='#d9b300';g.lineWidth=1.6;g.setLineDash([8,6]);g.strokeRect(-40,-30,80,60);g.setLineDash([]);
 V(g,'tanker',-14,-14,0,'#c0392b',1);V(g,'tanker',-14,12,0,'#2e86c1',1);fC(g,30,-12,11,'rgba(0,0,0,.28)');fC(g,29,-13,11,'#cfd5da');g.strokeStyle='#6b7580';g.lineWidth=1.2;g.beginPath();g.arc(29,-13,11,0,TAU);g.stroke();fC(g,29,-13,4,'#999');
 fR(g,22,8,16,10,'#555');fR(g,25,10,10,6,'#e6b422');hose(g,[[22,12],[12,12],[8,10]],'#222');V(g,'barrels',-36,20,0,'#c0392b');V(g,'cone',36,24,0);V(g,'cone',-36,-22,0)};
SCN.cargoWork=(g,f)=>{const cc=CONT_COL[(lh(f,1)*CONT_COL.length)|0];fR(g,-30,-18,60,36,'rgba(60,60,60,.3)');
 stCont(g,21,-9,34,14,cc,0);   // container (AGbake.js): distruttibile
 V(g,'hauler',-14,8,.05,IND_COL[(lh(f,2)*IND_COL.length)|0],1,{cc:CONT_COL[(lh(f,3)*CONT_COL.length)|0]});V(g,'forklift',20,12,-.5,'#e67e22',1);V(g,'pallet',34,18,.2,'#cfc8b8');V(g,'pallet',-34,-10,.1,'#b8b19f');V(g,'crates',-30,-2,0,'#8a6a3a')};
SCN.scrap=(g,f)=>{fE(g,0,0,38,28,'rgba(40,36,30,.35)');for(let i=0;i<3;i++)V(g,'carwreck',(lh(f,i)-.5)*40,(lh(f,i+5)-.5)*30,lh(f,i+9)*TAU,CAR_COL[(lh(f,i+3)*CAR_COL.length)|0],1);
 V(g,'debris',0,0,0,null,1,{s:f.s|0});V(g,'excav',22,16,lh(f,12)*TAU,'#e6b422',.9,{arm:lh(f,13)*.8});V(g,'barrels',-26,16,0,'#7f8c8d');if(lh(f,14)<.4)V(g,'fire',-8,-4,0)};
SCN.wallWork=(g,f)=>{fR(g,-34,-12,68,26,'rgba(130,120,105,.3)');fR(g,-30,-3,46,6,'rgba(0,0,0,.25)');
 for(let i=0;i<10;i++){const x=-30+i*4.6,hgt=i<6?1:0;g.fillStyle=i%2?'#a35d44':'#b56a4e';g.fillRect(x,-3,4.4,6);if(hgt){g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x,-3,4.4,1.4)}}
 g.strokeStyle='#8a8f94';g.lineWidth=1.2;g.beginPath();g.moveTo(-31,-9);g.lineTo(18,-9);g.moveTo(-31,9);g.lineTo(18,9);for(let x=-31;x<=18;x+=12){g.moveTo(x,-9);g.lineTo(x,9)}g.stroke();   // impalcatura
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)fR(g,22+j*6,-12+i*6,5,5,'#a35d44');V(g,'pallet',26,12,.1,'#b56a4e');V(g,'mixer',-8,-20,.05,'#e67e22',.7);V(g,'cone',-34,6,0)};
SCN.roadwork=(g,f)=>{fR(g,-24,-9,48,18,'rgba(35,35,38,.7)');g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;g.setLineDash([5,4]);g.strokeRect(-24,-9,48,18);g.setLineDash([]);fR(g,-18,-4,24,8,'rgba(70,52,34,.75)');
 const kk=lh(f,1)*3|0;V(g,kk==0?'excav':kk==1?'roller':'dumper',-6,0,kk==0?-.1:0,'#e6b422',.85,{arm:.5});
 for(const x of[-46,-38,-30,-22])V(g,'cone',x,(x+46)*.18-4,0);for(const x of[26,34,42])V(g,'cone',x,-(x-26)*.2+4,0);
 fR(g,-27,-13,4,26,'#fff');g.fillStyle='#e74c3c';for(let y=-13;y<13;y+=6)g.fillRect(-27,y,4,3);fR(g,24,-12,3,24,'#fff');g.fillStyle='#e74c3c';for(let y=-12;y<12;y+=6)g.fillRect(24,y,3,3);V(g,'mast',34,12,0)};
SCN.crash=(g,f)=>{V(g,'skid',-6,-2,0);V(g,'skid',-14,6,.12);V(g,'carwreck',2,-5,.35,CAR_COL[(lh(f,1)*CAR_COL.length)|0],1);car(g,10,9,-1.1+lh(f,2)*.4,CAR_COL[(lh(f,3)*CAR_COL.length)|0],24,11);V(g,'debris',6,2,0,null,1,{s:f.s|0});V(g,'spark',12,3,0);if(lh(f,4)<.5)V(g,'fire',3,-6,0)};
SCN.busStop=(g,f)=>{V(g,'bus',0,0,0,['#e67e22','#2e86c1','#c0392b','#16a085'][(lh(f,1)*4)|0],1);V(g,'shelter',4,16,0);V(g,'bench',6,12,0);V(g,'cone',-30,0,0)};
SCN.market=(g,f)=>{const R0=f.r||90,n=Math.max(6,Math.min(22,Math.round(R0/6)));const SC=['#e74c3c','#f1c40f','#2e86c1','#27ae60','#e67e22','#8e44ad','#16a085'];
 for(let i=0;i<n;i++){const ring=i%2,r=R0*(ring?.42:.7),t=i/n*TAU*1.0+ring*.2;g.save();g.translate(Math.cos(t)*r,Math.sin(t)*r);g.rotate(t+Math.PI/2);V(g,'stall',0,0,0,SC[(lh(f,i)*SC.length)|0],1,{w:16+lh(f,i+30)*8,h:11});g.restore()}
 V(g,'crates',0,0,0.3,'#8a6a3a');V(g,'van',R0*.2,-R0*.2,.4,'#ecf0f1',1);V(g,'barrel',-R0*.2,R0*.2,0,'#2e86c1')};
SCN.picnic=(g,f)=>{V(g,'parasol',0,0,0,['#e74c3c','#f1c40f','#2e86c1'][(lh(f,1)*3)|0],1);V(g,'table',0,0,0);V(g,'bench',0,-13,0);V(g,'bench',0,13,Math.PI)};
SCN.farmyard=(g,f)=>{fE(g,0,0,58,44,'rgba(110,86,50,.28)');for(const[x,y]of[[-30,-18],[-20,-30],[-38,-6]])V(g,'haybale',x,y,0);V(g,'haysq',34,-20,.3);V(g,'haysq',34,-9,.28);V(g,'trough',-4,26,0);
 const k=lh(f,2)*3|0;if(k==0){V(g,'tractor',16,8,-.4,['#27ae60','#c0392b','#2980b9'][(lh(f,3)*3)|0],1);V(g,'trailer',-6,16,-.4,null,1,{load:'#c9a227'})}else if(k==1)V(g,'pickup',16,10,.5,CAR_COL[(lh(f,3)*CAR_COL.length)|0],1);else{V(g,'tractor',18,6,.8,'#c0392b',1);V(g,'plow',6,12,.8)}
 for(let i=0;i<7;i++)V(g,'hen',(lh(f,10+i)-.5)*40,16+lh(f,20+i)*16,lh(f,30+i)*TAU,lh(f,40+i)<.5?'#f3efe6':'#a8662c',1);V(g,'barrels',40,22,0,'#2e86c1')};
SCN.pasture=(g,f)=>{const w=f.w||100,h=f.h||80,kind=f.kind||'cow',n=f.n||6;
 if(f.bales){for(let i=0;i<n;i++)V(g,i%3?'haybale':'haysq',(lh(f,i)-.5)*w*.8,(lh(f,i+40)-.5)*h*.8,lh(f,i+80)*TAU,null,1);return}
 g.fillStyle='rgba(40,90,40,.18)';for(let i=0;i<3;i++){g.beginPath();g.ellipse((lh(f,i)-.5)*w*.5,(lh(f,i+9)-.5)*h*.5,w*.18,h*.14,lh(f,i+3)*3,0,TAU);g.fill()}
 V(g,'trough',(lh(f,50)-.5)*w*.4,(lh(f,51)-.5)*h*.4,lh(f,52)*3,null,1);fE(g,(lh(f,53)-.5)*w*.5,h*.28,w*.1,h*.07,'rgba(63,135,173,.8)');
 const cx=(lh(f,60)-.5)*w*.3,cy=(lh(f,61)-.5)*h*.3;for(let i=0;i<n;i++){const t=lh(f,i+70)*TAU,d=Math.sqrt(lh(f,i+100))*Math.min(w,h)*.38;V(g,kind,cx+Math.cos(t)*d*1.2,cy+Math.sin(t)*d,lh(f,i+130)*TAU,kind=='cow'?(lh(f,i+160)<.5?'#3a2f2a':'#8a5a2a'):kind=='horse'?['#7a4a2a','#2a1a10','#b88a4a'][i%3]:null,1)}};
SCN.greenhouse=(g,f)=>{const n=f.n||3;for(let i=0;i<n;i++){const y=(i-(n-1)/2)*20;fR(g,-34,y-8,70,18,'rgba(0,0,0,.22)');fR(g,-35,y-9,70,17,'rgba(170,215,205,.55)');g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;g.strokeRect(-35,y-9,70,17);g.beginPath();for(let x=-30;x<35;x+=6){g.moveTo(x,y-9);g.lineTo(x,y+8)}g.stroke();fR(g,-34,y-1,68,2,'rgba(60,130,60,.5)')}
 V(g,'crates',-40,n*10+6,0,'#8a6a3a');V(g,'pallet',-24,n*10+6,.1,'#cfc8b8');V(g,'quad',30,n*10+8,.5,'#c0392b',1)};
SCN.logging=(g,f)=>{fE(g,0,0,52,38,'rgba(80,60,35,.3)');V(g,'logs',-26,-6,.1);V(g,'logs',-24,18,-.1);V(g,'dozer',20,-14,.5,'#e67e22',.8);V(g,'trailer',24,14,-.2,null,1,{load:'#7a5a36'});V(g,'tent',-4,30,.2,'#556b2f',.8);V(g,'fire',10,28,0);V(g,'log',34,2,1.3);V(g,'barrel',34,24,0,'#c0392b')};
SCN.wreckShip=(g,f)=>{const big=f.big;g.fillStyle='rgba(18,14,10,.6)';g.beginPath();g.ellipse(-44,0,50,13,0,0,TAU);g.fill();g.fillStyle='rgba(18,14,10,.4)';g.beginPath();g.ellipse(-20,0,34,18,0,0,TAU);g.fill();
 for(let i=0;i<6;i++){V(g,'debris',-70+i*14,(lh(f,i)-.5)*22,0,null,1,{s:(f.s|0)+i})}
 g.save();g.rotate(.18);V(g,'drop',6,0,0,'#6b7580',1);g.fillStyle='rgba(15,12,10,.55)';g.beginPath();g.moveTo(-22,-14);g.lineTo(2,-10);g.lineTo(-6,6);g.lineTo(-24,14);g.fill();g.restore();   // fusoliera bruciata
 g.save();g.translate(-20,-26);g.rotate(1.3);V(g,'drop',0,0,0,'#555d66',.42);g.restore();   // pezzo staccato
 V(g,'fire',-6,-4,0);V(g,'fire',14,6,0);V(g,'spark',-30,8,0);for(let i=0;i<3;i++)fC(g,-46-i*9,(lh(f,i+20)-.5)*10,2.4,'#222')};
SCN.campsite=(g,f)=>{for(const[x,y,a]of[[-14,-10,.2],[10,-12,-.15]])V(g,'tent',x,y,a,['#556b2f','#a89870','#8a5a2a'][(lh(f,x+9)*3)|0],.9);V(g,'fire',2,10,0);V(g,'log',-6,16,.2);V(g,'log',10,17,-.1);V(g,'crates',22,4,.3,'#8a6a3a');if(lh(f,4)<.5)V(g,'quad',-26,10,.6,'#c0392b',1)};
SCN.villa=(g,f)=>{};   // segnaposto: la villa usa oggetti singoli (vedi gScenes in AGgen.js)
SCN.jetty=(g,f)=>{if(M&&M.th&&!M.hi){const[A,B,K,L]=alCol();   // pianeti: pontile di metallo con condotta e stazione di pompaggio
  fR(g,-34,-4,64,9,'rgba(0,10,30,.4)');fR(g,-36,-5,64,9,'#1b2430');fR(g,-35,-4,62,7,B);for(let x=-33;x<27;x+=5)fR(g,x,-4,1,7,'rgba(0,0,0,.35)');sL(g,[[-36,-2.6],[28,-2.6]],A,2);sL(g,[[-36,-3.2],[28,-3.2]],'rgba(255,255,255,.35)',.7);
  for(const x of[-34,-14,6,26]){fC(g,x,-5,2,K);fC(g,x,4,2,K)}fR(g,-43,-8,13,15,'#1b2430');fR(g,-42,-7,11,13,A);fC(g,-36.5,-.5,4,'#1b2430');fC(g,-36.5,-.5,2.8,K);fC(g,28,-.5,4.4,'#1b2430');fC(g,28,-.5,3.2,A);fC(g,28,-.5,1.3,L);return}
 fR(g,-34,-4,64,9,'rgba(0,15,30,.35)');fR(g,-36,-5,64,9,'#8a6a3a');g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.beginPath();for(let x=-32;x<28;x+=5){g.moveTo(x,-5);g.lineTo(x,4)}g.stroke();fC(g,-34,-5,1.6,'#3e2723');fC(g,-34,4,1.6,'#3e2723');fC(g,26,-5,1.6,'#3e2723');fC(g,26,4,1.6,'#3e2723');V(g,'crates',-18,0,0,'#8a6a3a',.7);V(g,'barrel',-4,0,0,'#2e86c1')};
// ===== disegno degli elementi 'veh' / 'scn' e delle versioni migliorate dei vecchi oggetti (PROPS ha la precedenza su PF_PROPS di AGgen.js) =====
const PROPS={
 veh(g,f){veh(g,f.v,0,0,0,f.col,f.sc,f.o)},
 scn(g,f){const d=SCN[f.t];if(d)d(g,f)},
 // trattore al lavoro nel campo: orientato come i solchi, con la striscia lavorata dietro (aratro, rimorchio di fieno o mietitrebbia)
 tractor(g,f){const h=hs(f.x|0,f.y|0,DC.seed+61),fa=f.fa!=null?f.fa:(f.a||0),rot=fa+(h<.5?0:Math.PI)-(f.a||0),kind=h<.34?0:h<.67?1:2,L=Math.max(30,Math.min(90,(f.fw||150)*.38));g.rotate(rot);
  if(kind==0){fR(g,-L-6,-9,L,18,'rgba(70,45,25,.5)');g.strokeStyle='rgba(40,25,12,.45)';g.lineWidth=1;g.beginPath();for(let y=-8;y<=8;y+=3){g.moveTo(-L-6,y);g.lineTo(-8,y)}g.stroke();V(g,'plow',-12,0,0,null,1);V(g,'tractor',2,0,0,f.col||'#27ae60',1)}
  else if(kind==1){V(g,'trailer',-14,0,0,null,1,{load:'#c9a227'});V(g,'tractor',6,0,0,f.col||'#c0392b',1)}
  else{fR(g,-L-10,-14,L,28,'rgba(205,185,95,.5)');g.strokeStyle='rgba(120,95,30,.4)';g.lineWidth=1;g.beginPath();for(let y=-12;y<=12;y+=4){g.moveTo(-L-10,y);g.lineTo(-14,y)}g.stroke();V(g,'combine',0,0,0,f.col||'#c0392b',1)}},
 animalPen(g,f){const w=f.w||80,h=f.h||80,sd=f.s||1,H=(i,k)=>hs(i,sd,DC.seed+k),kind=['cow','sheep','pig','horse'][(H(1,3)*4)|0],gate=(H(2,3)*4)|0;
  g.fillStyle=kind=='pig'?'rgba(95,68,42,.7)':'rgba(150,125,70,.55)';g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='rgba(60,40,20,.25)';g.lineWidth=1;for(let i=0;i<18;i++){const x=(H(i,5)-.5)*w,y=(H(i,6)-.5)*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+5,y+2);g.stroke()}
  g.strokeStyle='#6b4c33';g.lineWidth=2.4;g.lineCap='butt';const side=(x0,y0,x1,y1,gp)=>{g.beginPath();if(gp){const mx=(x0+x1)/2,my=(y0+y1)/2,dx=(x1-x0)*.14,dy=(y1-y0)*.14;g.moveTo(x0,y0);g.lineTo(mx-dx,my-dy);g.moveTo(mx+dx,my+dy);g.lineTo(x1,y1)}else{g.moveTo(x0,y0);g.lineTo(x1,y1)}g.stroke()};
  side(-w/2,-h/2,w/2,-h/2,gate==0);side(w/2,-h/2,w/2,h/2,gate==1);side(w/2,h/2,-w/2,h/2,gate==2);side(-w/2,h/2,-w/2,-h/2,gate==3);g.fillStyle='#3e2723';for(let x=-w/2;x<=w/2;x+=14){g.fillRect(x-1.5,-h/2-1.5,3,3);g.fillRect(x-1.5,h/2-1.5,3,3)}for(let y=-h/2;y<=h/2;y+=14){g.fillRect(-w/2-1.5,y-1.5,3,3);g.fillRect(w/2-1.5,y-1.5,3,3)}
  fR(g,-w/2+5,-h/2+5,Math.min(30,w*.38),12,'rgba(0,0,0,.25)');fR(g,-w/2+4,-h/2+4,Math.min(30,w*.38),12,'#8a5a3a');fR(g,-w/2+4,-h/2+4,Math.min(30,w*.38),2,'#a8744d');   // tettoia
  V(g,'trough',w/2-14,h/2-9,0,null,1);const n=3+((H(4,3)*4)|0);for(let i=0;i<n;i++)V(g,kind,(H(i,7)-.5)*(w-30)+4,(H(i,8)-.5)*(h-34)+8,H(i,9)*TAU,kind=='cow'?(H(i,10)<.5?'#3a2f2a':'#8a5a2a'):kind=='horse'?['#7a4a2a','#2a1a10','#b88a4a'][i%3]:null,1)},
 construction(g,f){const w=f.w||90,h=f.h||90,sd=f.s!=null?f.s:(((f.x|0)*73+(f.y|0)*37)|0),H=(i,k)=>hs(i,sd,DC.seed+k),big=Math.min(w,h)>=120;
  g.fillStyle='rgba(150,140,125,.55)';g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='rgba(60,50,40,.2)';g.lineWidth=1;for(let i=0;i<10;i++){g.beginPath();g.ellipse((H(i,1)-.5)*w,(H(i,2)-.5)*h,6+H(i,3)*12,4+H(i,4)*7,H(i,5)*3,0,TAU);g.stroke()}
  const fw=w*.52,fh=h*.46,fx=0,fy=-h*.04,mode=(H(1,9)*3)|0;
  if(mode==0){fR(g,fx-fw/2-3,fy-fh/2-3,fw+6,fh+6,'rgba(0,0,0,.3)');fR(g,fx-fw/2,fy-fh/2,fw,fh,'#bfc2c4');g.strokeStyle='#4a4d50';g.lineWidth=3;g.strokeRect(fx-fw/2,fy-fh/2,fw,fh);g.strokeStyle='rgba(60,60,60,.7)';g.lineWidth=1.4;g.beginPath();for(let x=fx-fw/2+8;x<fx+fw/2;x+=8){g.moveTo(x,fy-fh/2+3);g.lineTo(x,fy+fh/2-3)}for(let y=fy-fh/2+8;y<fy+fh/2;y+=8){g.moveTo(fx-fw/2+3,y);g.lineTo(fx+fw/2-3,y)}g.stroke()}   // fondamenta con armatura
  else if(mode==1){fR(g,fx-fw/2,fy-fh/2,fw,fh,'#a9acae');for(let x=fx-fw/2+4;x<=fx+fw/2-3;x+=14)for(let y=fy-fh/2+4;y<=fy+fh/2-3;y+=14){fR(g,x+1.5,y+2,6,6,'rgba(0,0,0,.3)');fR(g,x,y,6,6,'#6d7073')}g.strokeStyle='#d35400';g.lineWidth=1.4;g.beginPath();for(let x=fx-fw/2;x<=fx+fw/2;x+=14){g.moveTo(x+3,fy-fh/2);g.lineTo(x+3,fy+fh/2)}g.stroke()}   // pilastri e solaio
  else{fR(g,fx-fw/2,fy-fh/2,fw,fh,'#aaa79e');g.fillStyle='#8c5a44';g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;const t=5;for(const[x0,y0,ww,hh]of[[fx-fw/2,fy-fh/2,fw,t],[fx-fw/2,fy+fh/2-t,fw*.6,t],[fx-fw/2,fy-fh/2,t,fh],[fx+fw/2-t,fy-fh/2,t,fh*.55]]){g.fillRect(x0,y0,ww,hh);g.strokeRect(x0,y0,ww,hh)}}   // muri in costruzione
  g.strokeStyle='#d35400';g.lineWidth=2.4;g.setLineDash([7,5]);g.strokeRect(-w/2+3,-h/2+3,w-6,h-6);g.setLineDash([]);fR(g,-9,h/2-5,18,5,'rgba(150,140,125,.9)');   // recinto con cancello
  V(g,'mast',-w/2+10,-h/2+10,0);V(g,'mast',w/2-10,h/2-12,0);
  if(big){V(g,'mcrane',-w/2+26,-h/2+16,.6+H(2,9)*.5,'#e6b422',.9,{arm:H(3,9)*TAU});V(g,'excav',w/2-24,-h/2+24,H(4,9)*2,'#e6b422',.85,{arm:.6});V(g,'mixer',w/2-26,h/2-22,Math.PI/2,'#e67e22',.85);V(g,'dumper',-w/2+30,h/2-18,.1,'#e6b422',.85)}
  else{V(g,'mixer',w/2-18,h/2-14,Math.PI/2,'#e67e22',.7)}
  for(let i=0;i<(big?3:1);i++)V(g,'pallet',-w/2+12+i*13,h/2-34+(i%2)*3,H(i,12)*.3,['#a35d44','#cfc8b8','#8a8f94'][i%3],1);if(big){fE(g,w/2-30,h/2-50,15,10,'#c8b27a');fE(g,w/2-52,h/2-46,11,8,'#8a8f94');fR(g,-w/2+8,-4,18,9,'#ecebe4');fR(g,-w/2+8,-4,18,2,'#2e86c1');fR(g,-w/2+8,8,18,9,'#ecebe4');V(g,'crates',-w/2+44,h/2-14,.2,'#8a6a3a')}},
 refuelScene(g,f){const h=hs(f.x|0,f.y|0,DC.seed+62),k=['drop','shuttle','gunship','lander'][(h*4)|0];V(g,k,0,0,.4,GRY_COL[(h*3)|0],1);V(g,'tanker',-66,20,.5,'#c0392b',1);hose(g,[[-54,16],[-34,10],[-22,6]],'#222');V(g,'crates',58,-22,.3,'#8a6a3a');V(g,'barrels',60,16,0,'#c0392b');V(g,'forklift',-46,-30,-.8,'#e67e22',1);V(g,'cone',44,34,0)},
 repairScene(g,f){SCN.repair(g,{s:(f.x|0)+(f.y|0)*7,big:f.big})},
 smallShip(g,f){const h=hs(f.x|0,f.y|0,DC.seed+63);V(g,['drop','shuttle','fighter','gunship'][(h*4)|0],0,0,0,f.col||GRY_COL[(h*3)|0],1)},
 wreckage(g,f){SCN.wreckShip(g,{s:(f.x|0)+(f.y|0)*5})},
 campsite(g,f){SCN.campsite(g,{s:(f.x|0)+(f.y|0)*3})}
};
// veicoli stradali tematici: città = auto, taxi, furgoni, autobus, hovercar; industria = cisterne, mezzi da cantiere; campagna = pickup, quad; zone militari = jeep e blindati
function roadVeh(g,f){const h=hs(f.x|0,f.y|0,DC.seed+77),t=rtype(f.x,f.y),u=urbAt(f.x,f.y),tr=f.k==='truck';let k='car',c=f.col;
 if(t==='mil'||t==='base'){k=tr?(h<.5?'army':h<.75?'apc':'hauler'):(h<.55?'jeep':h<.8?'scout':'pickup');c=MIL_COL[(h*50|0)%5]}
 else if(t==='indus'){k=tr?(h<.3?'hauler':h<.55?'tanker':h<.8?'dumper':'mixer'):(h<.4?'pickup':h<.65?'van':'car');if(tr&&h>=.3)c=IND_COL[(h*60|0)%IND_COL.length]}
 else if(t==='rural'||t==='nature'){k=tr?(h<.4?'dumper':h<.7?'trailer':'army'):(h<.45?'pickup':h<.65?'jeep':h<.78?'quad':'car');if(k==='trailer'){V(g,'tractor',f.x,f.y,f.a,c,1);V(g,'trailer',f.x-Math.cos(f.a)*19,f.y-Math.sin(f.a)*19,f.a,null,1,{load:'#c9a227'});return}if(k==='army'||k==='jeep')c=MIL_COL[(h*50|0)%5]}
 else{k=tr?(h<.38?'bus':h<.72?'van':h<.88?'mixer':'hauler'):(u>.45?(h<.12?'taxi':h<.28?'van':h<.5?'hover':'car'):(h<.25?'pickup':h<.4?'van':'car'));if(k==='bus')c=['#e67e22','#2e86c1','#c0392b','#16a085'][(h*40|0)%4]}
 if(k==='car')car(g,f.x,f.y,f.a,c,f.len||24,f.wid||11);else if(k==='taxi')V(g,'taxi',f.x,f.y,f.a,'#f1c40f',1);else V(g,k,f.x,f.y,f.a,c,1)}
// riga di un parcheggio militare: carri, blindati e camion a rotazione
function milLot(g,x,y,a,n,s){const h=hs(n,5,s),k=['mbt','apc','army','jeep','scout','spg','sam','hauler','army'][(h*9)|0];V(g,k,x,y,a,MIL_COL[(hs(n,4,s)*5)|0],1)}

// ===== 4) mech, unità, navicelle, simboli =====
// ===== mech del giocatore =====
let WP_HD=0;   // 1 mentre si prepara l'immagine pronta di un mech nemico: stesse armi dettagliate dei Grunt (il resto del mech resta com'è)
function drawWeaponBarrel(g,fl,w){
 w=w|0;g.strokeStyle='#aaa';g.lineWidth=.8;
 if((GM_HD||WP_HD)&&w!==5){hdWeapon(g,w);if(fl)wbFlash(g,w);return}   // Grunt e mech nemici (WP_HD): armi ridisegnate
 const fc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
 switch(w){
  case 1: // Cannone (lungo con freno di bocca a feritoie)
   g.fillStyle='#151515';g.fillRect(4,-2.5,30,5);g.strokeRect(4,-2.5,30,5);
   g.fillStyle='#222';g.fillRect(6,-4,12,8);g.strokeRect(6,-4,12,8);
   g.fillStyle='#333';g.fillRect(34,-5,8,10);g.strokeRect(34,-5,8,10);
   g.fillStyle='#111';g.fillRect(36,-3.5,2,7);g.fillRect(39,-3.5,2,7);
   if(fl)fc(44,0,7,'#fff');break;
  case 2: // Lanciafiamme (bocchettone a campana, bombola e fiamma pilota)
   g.fillStyle='#2a2620';g.fillRect(4,-3.5,15,7);g.strokeRect(4,-3.5,15,7);
   g.fillStyle='#d9651e';g.fillRect(8,3.5,8,4);g.strokeRect(8,3.5,8,4);
   g.fillStyle='#3d3d3d';g.beginPath();g.moveTo(19,-2.5);g.lineTo(26,-5);g.lineTo(26,5);g.lineTo(19,2.5);g.closePath();g.fill();g.stroke();
   fc(28,0,2,'#ffb020');
   if(fl){fc(29,0,6,'#ff7a1a');fc(29,0,3.5,'#fff3a0')}break;
  case 3: // Lanciarazzi (pod a due tubi con striscia di pericolo e testate a vista)
   g.fillStyle='#222';g.fillRect(4,-5.5,20,11);g.strokeRect(4,-5.5,20,11);
   g.fillStyle='#ffd23f';g.fillRect(13,-5.5,3,11);
   fc(25,-2.8,3,'#d32f2f');fc(25,2.8,3,'#d32f2f');fc(26.5,-2.8,1.2,'#fff');fc(26.5,2.8,1.2,'#fff');
   if(fl){fc(28,-2.8,4.5,'#fff');fc(28,2.8,4.5,'#fff')}break;
  case 4: // Shotgun (doppia canna tozza e pompa)
   g.fillStyle='#2a2a2a';g.fillRect(4,-3.5,12,7);g.strokeRect(4,-3.5,12,7);
   g.fillStyle='#111';g.fillRect(16,-3.6,12,3);g.fillRect(16,0.6,12,3);g.strokeRect(16,-3.6,12,3);g.strokeRect(16,0.6,12,3);
   g.fillStyle='#5c4530';g.fillRect(9,-2.5,5,5);
   if(fl)fc(30,0,6.5,'#fff');break;
  case 5: // Disarmato (nessuna arma)
   break;
  case 12: // Esplosivo (lanciagranate con tamburo)
   g.fillStyle='#353a40';g.beginPath();g.arc(12,0,5.5,0,TAU);g.fill();g.stroke();
   g.fillStyle='#111';g.fillRect(15,-3,9,6);g.strokeRect(15,-3,9,6);
   if(fl)fc(26,0,5,'#fff');break;
  case 13: // Granata nucleare (rotaia e ogiva a punta)
   g.fillStyle='#1a1d20';g.fillRect(4,-4,14,8);g.strokeRect(4,-4,14,8);
   g.fillStyle='#e03131';g.beginPath();g.moveTo(17,-3.5);g.lineTo(26,-3.5);g.lineTo(32,0);g.lineTo(26,3.5);g.lineTo(17,3.5);g.closePath();g.fill();g.stroke();
   g.fillStyle='#ffd23f';g.fillRect(21,-3.5,3,7);
   if(fl)fc(34,0,7,'#ffea70');break;
  case 14: // Missili guidati (pod con minirazzi alari)
   g.fillStyle='#252a30';g.fillRect(4,-5,17,10);g.strokeRect(4,-5,17,10);
   g.fillStyle='#eef2f5';g.fillRect(19,-3.5,6,2.8);g.fillRect(19,0.7,6,2.8);
   g.fillStyle='#ff3b3b';g.fillRect(25,-3.5,2.5,2.8);g.fillRect(25,0.7,2.5,2.8);
   if(fl){fc(29,-2,4,'#fff');fc(29,2,4,'#fff')}break;
  default: // Mitraglia (0) di default
   g.fillStyle='#111';g.beginPath();g.rect(4,-2.5,26,5);g.fill();g.stroke();
   g.fillStyle='#2a2a2a';g.beginPath();g.rect(8,-3.5,12,7);g.fill();g.stroke();
   if(fl)fc(30,0,5,'#fff');break;
 }
}
// armi dei Grunt ridisegnate (GM_HD: solo nelle immagini pronte e nell'anteprima): stessa idea, ingombro e punto di sparo delle armi semplici qui sopra
// canne e serbatoi sono cilindri (chiari al centro, scuri ai bordi: uguali da ogni lato, così l'immagine può ruotare)
function hdWeapon(g,w){const hd0=GM_HD;GM_HD=0;try{hdWeapon0(g,w)}finally{GM_HD=hd0}g.strokeStyle='#aaa';g.lineWidth=.8}   // niente volume automatico (hdShade) sulle armi: schiariva troppo e copriva i dettagli
function hdWeapon0(g,w){
 const K='#000',GM='#2c3036',ST='#5b6470',DK='#16181b';   // contorno sempre scuro
 const tube=(x0,x1,y,r,c,lw)=>{const gr=g.createLinearGradient(0,y-r,0,y+r);gr.addColorStop(0,shade(c,-.62));gr.addColorStop(.4,shade(c,.14));gr.addColorStop(.55,c);gr.addColorStop(1,shade(c,-.68));g.fillStyle=gr;g.fillRect(x0,y-r,x1-x0,2*r);g.strokeStyle=K;g.lineWidth=lw||.45;g.strokeRect(x0,y-r,x1-x0,2*r)};
 const band=(x,y,wd,r,c)=>{tube(x,x+wd,y,r,c||ST,.4);mLine(g,x+wd*.5,y-r+.3,x+wd*.5,y+r-.3,'rgba(255,255,255,.12)',.3)};   // fascetta / anello
 const hole=(x,y,r)=>{fC(g,x,y,r,'#050505');fC(g,x+r*.25,y+r*.25,r*.45,'rgba(255,255,255,.14)')};
 const slot=(x,y,wd,h)=>{g.fillStyle='#050505';g.beginPath();g.roundRect?g.roundRect(x,y,wd,h,Math.min(wd,h)/2):g.rect(x,y,wd,h);g.fill();mLine(g,x+.2,y+h-.15,x+wd-.2,y+h-.15,'rgba(255,255,255,.15)',.25)};
 const poly=(P,c,lw)=>mPoly(g,P,c,K,lw||.5);
 switch(w){
  case 1:{   // CANNONE = fucile di precisione: calcio e castello, otturatore a leva, cannocchiale con torrette, astina forata, canna scanalata, freno di bocca a feritoie
   poly([[3.5,-2.6],[6,-3.1],[19,-3.1],[20.5,-2.2],[20.5,2.2],[19,3.1],[6,3.1],[3.5,2.6]],'#25282d');
   hdSeam(g,6,-2.9,6,2.9,.5);
   mLine(g,17.5,-3,18.8,-5.8,'#3a3f46',1);mLine(g,17.5,-3,18.8,-5.8,'rgba(255,255,255,.25)',.3);fC(g,19,-6.1,1.05,'#1c1f23');fC(g,18.7,-6.4,.4,'rgba(255,255,255,.4)');   // leva dell'otturatore
   tube(27,34.2,0,1.45,'#2a2e33');for(const y of[-.55,.55])mLine(g,27.5,y,33.6,y,'rgba(0,0,0,.6)',.3);   // canna scanalata
   tube(19.5,27.5,0,2.5,'#3a3f45');for(let x=20.6;x<26.8;x+=2.1){slot(x,-1.9,1.3,.8);slot(x,1.1,1.3,.8)}   // astina con fori di raffreddamento
   band(26.8,0,.9,2.7,'#4a5059');
   poly([[33.8,-3.1],[40,-3.9],[42.2,-3],[42.2,3],[40,3.9],[33.8,3.1]],'#3a3f46');for(const x of[35.2,37.3,39.4])slot(x,-3.5,1.05,7);mLine(g,42.2,-2.6,42.2,2.6,'rgba(255,255,255,.15)',.4);   // freno di bocca
   for(const x of[9.2,15.2])band(x,0,1.2,3.2,'#30343a');   // anelli del cannocchiale
   tube(7.5,17,0,1.9,'#2b3036');poly([[16.6,-1.9],[19.8,-2.8],[20.6,-2.8],[20.6,2.8],[19.8,2.8],[16.6,1.9]],'#2b3036',.45);poly([[5.2,-2.5],[7.6,-1.9],[7.6,1.9],[5.2,2.5]],'#2b3036',.45);   // cannocchiale: corpo, obiettivo, oculare
   for(const sg of[-1,1]){mRect(g,11.4,sg>0?1.9:-3.6,2.2,1.7,'#3d434b',K,.4);for(let x=11.8;x<13.5;x+=.5)mLine(g,x,sg*1.95,x,sg*3.55,'rgba(0,0,0,.6)',.2)}   // torrette di regolazione zigrinate
   mEll(g,20.6,0,.55,2.5,0,'#4fa3c9',K,.3);mLine(g,20.6,-1.6,20.6,-.4,'rgba(255,255,255,.85)',.3);   // lente con riflesso
   mLine(g,8,-.7,16.6,-.7,'rgba(255,255,255,.14)',.35);break}
  case 2:{   // LANCIAFIAMME: corpo, serbatoio pressurizzato, schermo termico forato, collo, ugello a campana con fiamma pilota
   tube(4,19.5,0,3.3,'#3a342b');for(let x=5.5;x<9.5;x+=1)mLine(g,x,-3.2,x,3.2,'rgba(0,0,0,.45)',.3);
   tube(8.2,15.8,5.6,2,'#d9651e');for(const x of[8.2,15.8])mEll(g,x,5.6,.7,2,0,'#a8460f',K,.35);band(11.4,5.6,.8,2.05,'#3a3f46');fC(g,14,5.6,.9,'#e8e4d8');mLine(g,14,5.6,14.5,5.1,'#c22',.25);   // serbatoio e manometro
   mRect(g,10,-3.7,9.6,7.4,'#4b4e52',K,.5);for(let r=0;r<3;r++)for(let c=0;c<4;c++)hole(11.2+c*2.3+(r%2)*1.1,-2.3+r*2.3,.55);   // schermo termico forato
   hdHose(g,[[15.8,5],[18.5,4.6],[20.5,2.6]],'#5a3a1a');
   tube(19.4,22,0,2.1,'#5a5d62');band(21.6,0,.7,2.4,'#7a5a2a');
   poly([[21.8,-2.3],[26.6,-4.9],[27.4,-4.4],[27.4,4.4],[26.6,4.9],[21.8,2.3]],'#3d3d3d');for(const t of[.3,.55,.8]){const x=21.8+t*4.8,h=2.3+t*2.6;mLine(g,x,-h+.25,x,h-.25,'rgba(0,0,0,.55)',.35)}   // campana a nervature
   mEll(g,27.2,0,.55,3.9,0,'#120c08',K,.3);mEll(g,27.2,0,.35,2.4,0,'rgba(255,120,30,.6)');
   mLine(g,20,-2.7,26.3,-4.9,'#8a2a1a',.45);hdLed(g,27.8,-4.2,'255,170,40',.75);break}   // filo d'accensione e fiamma pilota
  case 3:{   // LANCIARAZZI: due tubi di lancio su telaio, venturi posteriori, fascette, banda di pericolo, mirino, ogive dei razzi
   mRect(g,4,-5.5,20,11,'#1b1e22',K,.6);
   for(const y of[-2.8,2.8]){tube(5.2,24,y,2.55,'#2d333a');poly([[3.6,y-2.2],[5.4,y-2.55],[5.4,y+2.55],[3.6,y+2.2]],'#3a3f46',.4);mLine(g,3.6,y,4.6,y,'#000',.6)}   // tubi e venturi
   for(const x of[8,19.2])band(x,0,1.5,5.7,'#4b525b');
   g.save();g.beginPath();g.rect(12.6,-5.5,3.6,11);g.clip();g.fillStyle='#ffd23f';g.fillRect(12.6,-5.5,3.6,11);g.strokeStyle='#111';g.lineWidth=.7;for(let k=-7;k<8;k+=1.6){g.beginPath();g.moveTo(12,k);g.lineTo(17,k+5);g.stroke()}g.restore();mRect(g,12.6,-5.5,3.6,11,null,K,.4);   // banda di pericolo a strisce
   for(const y of[-2.8,2.8]){mEll(g,24,y,.7,2.55,0,'#111',K,.35);poly([[23.6,y-2],[25.3,y-2],[27.2,y],[25.3,y+2],[23.6,y+2]],'#d32f2f',.4);mLine(g,24.4,y-1.9,24.4,y+1.9,'#eee',.5);fC(g,25.6,y-.7,.45,'rgba(255,255,255,.7)')}   // ogive
   mRect(g,19.8,-6.3,3,1.2,'#3a3f46',K,.35);hdLed(g,22.3,-5.7,'255,60,40',.4);break}
  case 4:{   // SHOTGUN: castello con finestra d'espulsione e cartuccia, cartucce di scorta, pompa in legno zigrinata, doppia canna con bindella, anelli e mirino
   poly([[4,-3.5],[16.5,-3.5],[16.5,3.5],[4,3.5]],'#2a2a2a');
   mRect(g,5.2,-1.4,3.6,2.8,'#0c0c0c',K,.3);mRect(g,5.6,-.9,2.6,1.8,'#b8862e',null);fC(g,8.2,0,.8,'#c0392b');   // finestra con cartuccia
   for(let i=0;i<3;i++){const x=5+i*1.6;mRect(g,x,-5.2,1.3,1.8,'#c0392b',K,.3);mRect(g,x,-3.7,1.3,.5,'#d4a23a',null)}   // cartucce di scorta sul fianco
   for(const y of[-2.45,2.45]){tube(16,28,y,2.25,'#3a3d42');mLine(g,17,y-.9,27,y-.9,'rgba(255,255,255,.1)',.4);mEll(g,28,y,.55,2.25,0,'#2a2c30',K,.35);mEll(g,28,y,.3,1.5,0,'#000');fC(g,26.9,y,.4,'#b08a30')}   // canne libere (+50%) con bocca e mirino a perlina
   const gr=g.createLinearGradient(0,-2.8,0,2.8);gr.addColorStop(0,'#3e2a1a');gr.addColorStop(.42,'#8a6440');gr.addColorStop(1,'#3a2716');g.fillStyle=gr;g.fillRect(9,-2.8,6,5.6);g.strokeStyle=K;g.lineWidth=.4;g.strokeRect(9,-2.8,6,5.6);
   for(let x=9.6;x<14.6;x+=.7)mLine(g,x,-2.6,x,2.6,'rgba(0,0,0,.5)',.25);hdRiv(g,5,2.6,.4);hdRiv(g,15.6,2.6,.4);break}
  case 12:{   // ESPLOSIVO = lanciagranate a tamburo: telaio, tamburo con camere e granate, asse, canna a grande calibro con mira a ritto
   mRect(g,4,-2.4,12,4.8,'#25292e',K,.5);
   tube(15.5,24.2,0,3,'#2a2e33');for(const x of[17.5,21])band(x,0,.8,3.2,'#4b525b');mEll(g,24.2,0,.6,3,0,'#111',K,.35);   // canna e bocca
   mLine(g,18.4,-3.1,22.5,-3.1,'#5b6470',.6);mRect(g,22.4,-3.7,.8,1.1,'#5b6470',K,.25);   // mira a ritto
   mEll(g,12,0,5.6,5.6,0,'#353a40',K,.6);mEll(g,12,0,4.6,4.6,0,null,'rgba(0,0,0,.6)',.4);
   for(let i=0;i<6;i++){const a=i/6*TAU+.52,x=12+Math.cos(a)*3.1,y=Math.sin(a)*3.1;fC(g,x,y,1.25,'#050505');fC(g,x,y,.95,'#b87333');fC(g,x-.3,y-.3,.35,'rgba(255,255,255,.55)')}   // camere con le granate (rame)
   for(let i=0;i<6;i++){const a=i/6*TAU;mLine(g,12+Math.cos(a)*4.6,Math.sin(a)*4.6,12+Math.cos(a)*5.5,Math.sin(a)*5.5,'rgba(0,0,0,.5)',.35)}
   fC(g,12,0,1.3,'#5a6068');fC(g,12,0,.5,'#1a1a1a');hdRiv(g,12.8,-.8,.3);break}
  case 13:{   // GRANATA NUCLEARE: culla con rotaie e ganasce, alette di coda, corpo rosso con banda gialla e trifoglio, ogiva lucida
   mRect(g,4,-4,14,8,'#1a1d20',K,.6);for(const y of[-2.4,2.4])mLine(g,4.5,y,17.5,y,'#5b6470',.7);for(const x of[6,11])hdVent(g,x,-1.4,2.6,2.8,3);
   for(const sg of[-1,1])poly([[16,sg*2.8],[19,sg*2.8],[18.2,sg*5.4],[16.4,sg*5.4]],'#454b52',.4);   // alette
   tube(17,26,0,3.5,'#c62828');band(13.6,0,1.4,4.4,'#4b525b');   // corpo e ganascia
   g.fillStyle='#e03131';g.beginPath();g.moveTo(26,-3.5);g.quadraticCurveTo(31,-3,32.4,0);g.quadraticCurveTo(31,3,26,3.5);g.closePath();g.fill();g.strokeStyle=K;g.lineWidth=.45;g.stroke();
   mLine(g,26.6,-2.1,30.4,-1,'rgba(255,255,255,.28)',.5);
   mRect(g,20.6,-3.5,3.4,7,'#ffd23f',K,.35);fC(g,22.3,0,.45,'#111');for(let i=0;i<3;i++){const a=i/3*TAU-Math.PI/2;g.fillStyle='#111';g.beginPath();g.moveTo(22.3,0);g.arc(22.3,0,1.6,a-.5,a+.5);g.closePath();g.fill()}   // trifoglio
   hdSeam(g,26,-3.4,26,3.4,.55);break}
  case 14:{   // MISSILI GUIDATI: pod con sportello, telecamera di puntamento e spia, due minimissili con alette e testa rossa
   for(const y of[-2.1,2.1]){tube(15,25.4,y,1.35,'#c4cad0');poly([[25.3,y-1.35],[26.6,y-1.1],[27.8,y],[26.6,y+1.1],[25.3,y+1.35]],'#ff3b3b',.35);for(const sg of[-1,1])poly([[22,y+sg*1.3],[23.6,y+sg*1.3],[23.9,y+sg*2.2],[22.6,y+sg*2.2]],'#8c949c',.3)}   // missili
   mRect(g,4,-5,16.6,10,'#252a30',K,.6);
   for(const y of[-2.1,2.1])mEll(g,20.6,y,.6,1.75,0,'#0c0d0f',K,.35);
   mRect(g,10.5,-4.1,7.2,8.2,'#2e343b',K,.4);for(const[x,y]of[[11,-3.6],[17.2,-3.6],[11,3.6],[17.2,3.6]])hdRiv(g,x,y,.35);for(let x=12;x<17;x+=1.2)mLine(g,x,-3.4,x,3.4,'rgba(0,0,0,.4)',.3);   // sportello
   fC(g,7.3,0,2.2,'#111');fC(g,7.3,0,1.5,'#1f4a5e');fC(g,6.8,-.5,.5,'rgba(255,255,255,.7)');hdLed(g,5.4,-3.8,'90,255,140',.45);break}   // telecamera e spia
  case 5:break;
  default:{   // MITRAGLIA = minigun (vulcan): motore alettato, castello con maniglia, scivolo delle munizioni, fascio di canne rotanti con due fascette e cuscinetto anteriore
   hdHose(g,[[10,4],[8.5,6.5],[4.5,8.6]],'#4a4f57');for(let i=0;i<4;i++){const t=i/3,x=10-t*5.5,y=4+t*4.6;fC(g,x,y,.45,'#d4a23a')}   // scivolo con le cartucce
   tube(3,9,0,3.1,'#3a3f46');for(let x=3.8;x<8.6;x+=.9)mLine(g,x,-3,x,3,'rgba(0,0,0,.55)',.3);   // motore alettato
   mRect(g,8.6,-4,8.6,8,'#2a2e34',K,.6);hdVent(g,10.2,.6,4.6,2.8,4);
   mLine(g,9.8,-2.3,16,-2.3,'#111',1.4);mLine(g,9.8,-2.45,16,-2.45,'rgba(255,255,255,.15)',.35);for(const x of[9.8,16])fC(g,x,-2.3,.75,'#4b525b');   // maniglia
   mRect(g,17.2,-3.6,12.6,7.2,'#0e1012',null);
   for(const y of[-2.4,0,2.4]){tube(17.6,30,y,1.05,'#4b525b');fC(g,29.8,y,.5,'#050505')}   // canne
   band(16.6,0,1.6,4.3,'#5b6470');for(const x of[22.4,27.6])band(x,0,1.3,3.9,'#4b525b');hdRiv(g,17.4,-3.3,.35);hdRiv(g,17.4,3.3,.35)}}
 g.strokeStyle='#aaa';g.lineWidth=.8}
// solo il lampo di sparo di drawWeaponBarrel (stessi cerchi): si disegna dal vivo sopra le immagini pronte
function wbFlash(g,w){switch(w){
  case 1:fC(g,44,0,7,'#fff');break;
  case 2:fC(g,29,0,6,'#ff7a1a');fC(g,29,0,3.5,'#fff3a0');break;
  case 3:fC(g,28,-2.8,4.5,'#fff');fC(g,28,2.8,4.5,'#fff');break;
  case 4:fC(g,30,0,6.5,'#fff');break;
  case 5:break;
  case 12:fC(g,26,0,5,'#fff');break;
  case 13:fC(g,34,0,7,'#ffea70');break;
  case 14:fC(g,29,-2,4,'#fff');fC(g,29,2,4,'#fff');break;
  default:fC(g,30,0,5,'#fff')}}


// mano corazzata che impugna l'arma (Grunt, GM_HD) · sg = da che parte è l'arma (+1: verso +y)
// mani in punta alle braccia a ellisse dei modelli: A = [[x, y, raggio lungo, rotazione]] di ogni braccio (le stesse misure dell'ellisse)
function gHandsA(g,col,A){for(const[x,y,rx,r]of A){const d=rx-1.2;gHand(g,x+Math.cos(r)*d,y+Math.sin(r)*d,y<0?1:-1,col,1.1)}}
function gHand(g,x,y,sg,col,k){k=k||1.3;g.save();g.translate(x,y);g.scale(k,k*sg);g.rotate(-Math.PI/4);const K='#000';   // ruotata di 45° in avanti: le dita puntano avanti, verso l'arma
 mRect(g,-3.6,-2.4,1.6,3.4,'#23262b',K,.5);for(const u of[-3.1,-2.5])mLine(g,u,-2.2,u,.8,'rgba(0,0,0,.6)',.3);   // polsino a lamelle
 for(let i=0;i<4;i++){const u=-1.3+i*1.05,L=i===3?1.8:2.3;   // quattro dita a due falangi, chiuse sull'impugnatura
  mPoly(g,[[u-.45,.6],[u+.45,.6],[u+.42,.6+L*.55],[u-.42,.6+L*.55]],'#3a3f46',K,.35);mPoly(g,[[u-.4,.6+L*.55],[u+.4,.6+L*.55],[u+.3,.6+L],[u-.3,.6+L]],'#4a515a',K,.35);fC(g,u,.6+L*.55,.22,'#14161a')}
 mPoly(g,[[-2,-2.6],[1.7,-2.4],[2.5,-.8],[2.3,1],[-2,1.1]],'#2e3238',K,.55);   // dorso della mano
 mPoly(g,[[-1.3,-1.8],[1.2,-1.7],[1.7,-.6],[1.5,.4],[-1.3,.4]],col?shade(col,-.1):'#454c55','rgba(0,0,0,.7)',.35);mLine(g,-1.1,-1.55,1.1,-1.5,'rgba(255,255,255,.18)',.3);hdRiv(g,-.9,-.7,.3);hdRiv(g,.9,-.7,.3);   // piastra del dorso
 for(let i=0;i<4;i++)fC(g,-1.3+i*1.05,.75,.42,'#5b6470');   // nocche
 g.restore()}
function gunArms(g,col,fl,w){
 drawWeaponBarrel(g,fl,w);
 g.fillStyle=col;g.strokeStyle='#000';g.lineWidth=1;
 g.beginPath();g.ellipse(7,-8,7,4,.3,0,TAU);g.fill();g.stroke();   // Spalla/braccio sinistro
 g.beginPath();g.ellipse(10,9,7,4,-.3,0,TAU);g.fill();g.stroke();  // Spalla/braccio destro
 g.fillStyle='#1d1d1d';g.strokeStyle='#aaa';g.lineWidth=.8;
 if(GM_HD){gHand(g,12,-5,1,col);gHand(g,15,6,-1,col);g.fillStyle='#1d1d1d';g.strokeStyle='#aaa';g.lineWidth=.8;return}   // Grunt: mani articolate
 g.beginPath();g.arc(12,-5,3,0,TAU);g.fill();g.stroke();         // Dettaglio sinistro
 g.beginPath();g.arc(15,6,3,0,TAU);g.fill();g.stroke();          // Dettaglio destro
}

// VISORI NEL COLORE DELLA FAZIONE: GM_V = 'r,g,b' mentre si disegna il modello di un giocatore (gmSprite, drawGruntBody), null altrove (mech nemici e prigionieri: colori di sempre)
// visCol: il colore della squadra reso luminoso (più saturo e più chiaro; quelli scuri un po' meno, così nero e marrone restano diversi da bianco e arancione) · gmV: colore del visore, d = quello originale
let GM_V=null;const VIS_C=new Map();
function visCol(c0){let v=VIS_C.get(c0);if(v)return v;let q=hex(typeof c0==='string'&&c0[0]==='#'&&c0.length===7?c0:'#ff2222');const mx=Math.max(...q),mn=Math.min(...q);if(mx-mn>=45)q=q.map(x=>x-mn*.6);
 const k=255*(.6+.4*Math.min(1,mx/200))/(Math.max(...q)||1);v=q.map(x=>Math.round(x*k)).join();VIS_C.set(c0,v);return v}
const gmV=(d,a)=>GM_V?a!=null?'rgba('+GM_V+','+a+')':'rgb('+GM_V+')':d,gmVl=d=>GM_V||d;   // gmVl: 'r,g,b' per hdLed
function helmet(g){if(GM_HD){mEll(g,0,0,7.5,7.5,0,'#788878','#1c241c',1.2);   // casco con volume, visiera, cresta, antenna e rivetti
  mPoly(g,[[2.6,-5.2],[6.4,-3.4],[7.2,0],[6.4,3.4],[2.6,5.2],[4,0]],'#1b211b','#0b100b',.6);hdSeam(g,-6.2,0,2,0,.45);hdSeam(g,-5,-4.6,1,-6.4,.3);hdSeam(g,-5,4.6,1,6.4,.3);
  hdRiv(g,-4.6,-2.4,.5);hdRiv(g,-4.6,2.4,.5);hdRiv(g,-1.4,-6.6,.45);hdRiv(g,-1.4,6.6,.45);mLine(g,-2.5,-6.8,-8.5,-10.5,'#2a2f2a',.7);fC(g,-8.5,-10.5,.8,'#ff4a3a')}
 else{g.fillStyle='#788878';g.beginPath();g.arc(0,0,7.5,0,TAU);g.fill();g.strokeStyle='#1c241c';g.lineWidth=1.2;g.stroke()}
 g.fillStyle=gmV('#ff2222');g.beginPath();g.arc(5.5,-2.5,1.2,0,TAU);g.fill();g.beginPath();g.arc(5.5,2.5,1.2,0,TAU);g.fill();if(GM_HD){hdLed(g,5.5,-2.5,gmVl('255,40,30'),1);hdLed(g,5.5,2.5,gmVl('255,40,30'),1)}}

// ===== Catalogo dei modelli del Grunt =====
// Ogni modello è una funzione (g, colore, fl) che disegna il mech nell'origine, rivolto verso +x.
// Stessa hitbox per tutti (PR_GRUNT). fl > 0 = lampo di sparo attivo.
const GRUNT_MODEL_NAMES=['Assault','Valkyrie','Juggernaut','Ronin','Scarab','Inferno','Hornet','Corsair','Zealot','Eurocorp','Plague','Voodoo','Nautilus','Chronos'];
// ===== helper per i modelli del Grunt (forme piene con contorno) =====
// ===== DETTAGLIO DEI GRUNT (GM_HD): solo mentre si prepara l'immagine pronta di un Grunt (gmSprite) o nell'anteprima della configurazione =====
// ogni forma piena con contorno prende volume: luce dall'alto (centro chiaro, bordi scuri: uguale da ogni lato, così l'immagine può ruotare) e uno smusso chiaro lungo il bordo interno
// i nemici usano gli stessi aiuti (mPoly...) ma con GM_HD = 0: restano com'erano
let GM_HD=0;
function hdShade(g,cx,cy,r,lw,flat){if(!GM_HD||r<1.8)return;g.save();g.clip();
 const gr=g.createRadialGradient(cx,cy,r*.06,cx,cy,r*1.05);gr.addColorStop(0,flat?'rgba(255,255,255,.2)':'rgba(255,255,255,.38)');gr.addColorStop(.45,'rgba(255,255,255,.06)');gr.addColorStop(.8,'rgba(0,0,0,.12)');gr.addColorStop(1,flat?'rgba(0,0,0,.34)':'rgba(0,0,0,.48)');
 g.fillStyle=gr;g.fillRect(cx-r*1.3,cy-r*1.3,r*2.6,r*2.6);
 g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=Math.max(.8,(lw||1)*1.7);g.stroke();   // smusso: del tratto si vede solo la metà interna (clip)
 g.restore()}
// piccoli dettagli riusabili (unità del disegno del Grunt)
const hdRiv=(g,x,y,r)=>{r=r||.6;fC(g,x,y,r,'#14161a');fC(g,x-r*.3,y-r*.3,r*.45,'rgba(255,255,255,.55)')};   // rivetto
const hdSeam=(g,x0,y0,x1,y1,a)=>{mLine(g,x0,y0,x1,y1,'rgba(0,0,0,'+(a||.5)+')',.45);mLine(g,x0+.35,y0+.35,x1+.35,y1+.35,'rgba(255,255,255,.16)',.35)};   // giunzione fra piastre
const hdVent=(g,x,y,w,h,n,c)=>{mRect(g,x,y,w,h,c||'#1a1d22','#000',.5);for(let i=1;i<n;i++){const yy=y+h*i/n;mLine(g,x+.4,yy,x+w-.4,yy,'rgba(0,0,0,.85)',.5)}};   // griglia di sfogo
const hdLed=(g,x,y,c,r)=>{r=r||.7;fC(g,x,y,r*2.2,'rgba('+c+',.22)');fC(g,x,y,r,'rgb('+c+')');fC(g,x-r*.3,y-r*.3,r*.35,'rgba(255,255,255,.8)')};   // spia luminosa
const hdHose=(g,P,c)=>{g.lineCap='round';for(const[col,lw]of[['#000',2.2],[c||'#2b2f36',1.4],['rgba(255,255,255,.18)',.45]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)g.lineTo(P[i][0],P[i][1]);g.stroke()}};   // tubo flessibile
const hdBolts=(g,x,y,R,n,r)=>{for(let i=0;i<n;i++){const a=i/n*TAU;hdRiv(g,x+Math.cos(a)*R,y+Math.sin(a)*R,r||.5)}};   // corona di bulloni
function mPoly(g,pts,fill,stroke,lw){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath();if(fill){g.fillStyle=fill;g.fill();if(GM_HD&&stroke){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}hdShade(g,(x0+x1)/2,(y0+y1)/2,Math.max(x1-x0,y1-y0)/2,lw)}}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}}
function mRect(g,x,y,w,h,fill,stroke,lw){g.beginPath();g.rect(x,y,w,h);if(fill){g.fillStyle=fill;g.fill();if(GM_HD&&stroke)hdShade(g,x+w/2,y+h/2,Math.max(w,h)/2,lw,1)}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}}
function mEll(g,x,y,rx,ry,rot,fill,stroke,lw){g.beginPath();g.ellipse(x,y,rx,ry,rot||0,0,TAU);if(fill){g.fillStyle=fill;g.fill();if(GM_HD&&stroke)hdShade(g,x,y,Math.max(rx,ry),lw)}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}}
function mLine(g,x0,y0,x1,y1,col,lw){g.strokeStyle=col;g.lineWidth=lw||1;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}

const GRUNT_MODELS=[
 // 0: Assault
 (g,c,fl,w)=>{gunArms(g,c,fl>0,w);
  for(const[x,y,r]of[[7,-8,.3],[10,9,-.3]]){g.save();g.translate(x,y);g.rotate(r);hdSeam(g,-4.5,-1.6,4,-1.6,.4);hdSeam(g,-4.5,1.6,4,1.6,.3);mLine(g,-1.5,-3.6,-1.5,3.6,'rgba(0,0,0,.45)',.5);hdRiv(g,-4.6,0,.55);hdRiv(g,4.8,0,.55);g.restore()}   // braccia: piastre, giunto, rivetti
  torso(g,c);
  // zaino: griglie e bombole
  hdVent(g,-12.6,-5.2,5.2,5,4);mEll(g,-10,3.6,2.4,2.4,0,'#4a5058','#000',.6);hdBolts(g,-10,3.6,1.6,4,.35);mLine(g,-7.4,-6,-7.4,8,'rgba(0,0,0,.5)',.5);
  // spallacci: bordo rinforzato, rivetti e striscia
  for(const s of[-1,1]){g.save();g.beginPath();g.arc(0,s*9,7,s<0?Math.PI:0,s<0?TAU:Math.PI);g.closePath();g.clip();
    g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.6;g.beginPath();g.arc(0,s*9,5.2,s<0?Math.PI:0,s<0?TAU:Math.PI);g.stroke();
    g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-1.2,s*9+(s<0?-7:4.5),2.4,2.5);g.restore();
   for(const a of[.35,.65,.5])hdRiv(g,Math.cos(a*Math.PI)*-6*s*0+Math.cos(Math.PI*(s<0?1+a:a))*6,s*9+Math.sin(Math.PI*(s<0?1+a:a))*6,.5)}
  helmet(g)},
 // 1: Valkyrie — cecchina snella con chioma rossa ondeggiante
  (g,c,fl,w)=>{
   g.lineJoin='round';
   mRect(g,-12,-3.5,5,7,'#2a2a2a','#000',1);
   hdVent(g,-11.4,-2.9,3.8,5.8,4);
   mRect(g,-8,-1.6,12,3.2,'#4a3b2a','#000',.8);
   mEll(g,-1,0,6.5,12,0,c,'#000',1);
   mEll(g,0,-8.5,5.5,4.5,0,c,'#111',1.2);mEll(g,0,8.5,5.5,4.5,0,c,'#111',1.2);
   for(const s of[-1,1]){hdSeam(g,-4,s*8.4,4,s*8.4,.4);hdRiv(g,-3.2,s*10.6,.5);hdRiv(g,3.2,s*10.6,.5);mLine(g,-1.2,s*11.8,2.2,s*11.8,'rgba(255,255,255,.5)',.7)}   // spallacci: giunzione, rivetti, filetto chiaro
   mEll(g,7,-6.5,5,2.8,.3,c,'#000',1);mEll(g,12,6.5,5,2.8,-.3,c,'#000',1);
   for(const[x,y,r]of[[7,-6.5,.3],[12,6.5,-.3]]){g.save();g.translate(x,y);g.rotate(r);mLine(g,1.5,-2.6,1.5,2.6,'rgba(0,0,0,.55)',.6);hdSeam(g,-4,0,1,0,.3);g.restore()}   // braccia: polsini
   drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[7,-6.5,5,.3],[12,6.5,5,-.3]]);   // mani sull'arma   // canna dinamica in base all'arma equipaggiata
   mEll(g,0,0,6.5,6.5,0,'#a6b0ba','#1a2028',1.1);
   hdSeam(g,-4.8,-2.6,-1,-5.6,.35);hdSeam(g,-4.8,2.6,-1,5.6,.35);mEll(g,.4,-6.2,1.7,1.1,0,'#2a2f36','#000',.5);mEll(g,.4,6.2,1.7,1.1,0,'#2a2f36','#000',.5);hdLed(g,.4,-6.2,gmVl('56,214,255'),.4);   // casco: auricolari e telemetro
   g.fillStyle=gmV('#38d6ff');g.beginPath();g.arc(0,0,6,-.75,.75);g.arc(0,0,4.4,.75,-.75,true);g.closePath();g.fill();
   
gmA(g,g=>{   // parte che si muove: dal vivo (il resto del corpo è un'immagine pronta, gmSprite)
   // Chioma rossa con ondeggiamento fluido basato sul tempo
   g.save();
   const hairWave = Math.sin(performance.now() * 0.0025) * 0.2;
   g.rotate(hairWave);

   g.fillStyle='#c4301c';g.strokeStyle='#4a0e08';g.lineWidth=.9;
   g.beginPath();g.moveTo(-3.5,-2.2);g.quadraticCurveTo(-11,-8.5,-17,-4.5);g.quadraticCurveTo(-11.5,-3.2,-4.5,-.4);g.closePath();g.fill();g.stroke();
   g.beginPath();g.moveTo(-3.5,-.6);g.quadraticCurveTo(-12,-1.6,-19,1);g.quadraticCurveTo(-12,2.6,-3.5,1.2);g.closePath();g.fill();g.stroke();
   g.beginPath();g.moveTo(-3.5,.8);g.quadraticCurveTo(-10,5,-16.5,8.5);g.quadraticCurveTo(-9.5,8.8,-3,3.2);g.closePath();g.fill();g.stroke();
   g.beginPath();g.ellipse(-3,0,3.8,5.4,0,0,TAU);g.fill();g.stroke();
   g.strokeStyle='#ff8a5a';g.lineWidth=.8;g.beginPath();g.moveTo(-5,-3.4);g.quadraticCurveTo(-10,-6,-15,-4.4);g.moveTo(-5,.3);g.quadraticCurveTo(-11,-.2,-17,.9);g.moveTo(-4.6,2.6);g.quadraticCurveTo(-9,5.4,-14,7.4);g.stroke();
   mEll(g,-1.5,-5.3,1.1,1.1,0,'#fff');

   g.restore();
  });
  },
 // 2: Juggernaut — corazzato pesante con braccia, spallaccio sinistro allargato del +30% ed esterno, spallaccio destro allungato verso il retro del +50%
 (g,c,fl,w)=>{
  g.lineJoin='round';
  
  // 1. Gruppo armi e braccia
  gunArms(g,c,fl>0,w);

  // 2. Torso principale
  mEll(g,0,0,12,16,0,c,'#000',1.2);

  // 3. Spallaccio DESTRO (piccolo, allungato verso il retro del +50%)
  mRect(g,-5,11,13,8,c,'#111',1.5);
  hdRiv(g,-3.6,12.4,.5);hdRiv(g,6.6,12.4,.5);hdSeam(g,-4.5,15,7.5,15,.35);
  for(let i=0;i<2;i++){
   mPoly(g,[[-2+i*5,17],[1+i*5,17],[1+i*5+1,20],[i*5,20]],'#e6b422');
  }

  // 4. Spallaccio SINISTRO GIGANTESCO / SCUDO (lato esterno aumentato di un ulteriore +30%)
  const shieldPts = [
   [-15, -11], // 1. Lato interno (retro - parte lunga)
   [ 15, -11], // 2. Lato interno (fronte - parte lunga)
   [ 6.5, -23], // 3. Lato esterno (fronte - parte corta aumentata a -6.5 / 6.5)
   [-6.5, -23]  // 4. Lato esterno (retro - parte corta aumentata)
  ];
  
  // Disegno scudo principale
  g.beginPath();
  g.moveTo(shieldPts[0][0], shieldPts[0][1]);
  for(let i = 1; i < shieldPts.length; i++) g.lineTo(shieldPts[i][0], shieldPts[i][1]);
  g.closePath();
  g.fillStyle = c; g.fill();
  g.strokeStyle = '#111'; g.lineWidth = 1.5; g.stroke();

  // Piastra interna / sfondo leggermente più scuro
  const innerShieldPts = [
   [-13, -13],
   [ 13, -13],
   [  5, -21],
   [ -5, -21]
  ];
  g.beginPath();
  g.moveTo(innerShieldPts[0][0], innerShieldPts[0][1]);
  for(let i = 1; i < innerShieldPts.length; i++) g.lineTo(innerShieldPts[i][0], innerShieldPts[i][1]);
  g.closePath();
  g.fillStyle = shade(c, -.25); g.fill();
  // bordo dello scudo: rivetti e giunzioni fra le piastre
  for(const x of[-5,-1.7,1.7,5])hdRiv(g,x,-22.1,.55);for(let x=-13;x<=13;x+=3.25)hdRiv(g,x,-12,.5);
  hdSeam(g,-9,-13,-4,-21,.4);hdSeam(g,9,-13,4,-21,.4);hdSeam(g,0,-13,0,-21,.35);

  // Fori di proiettile distribuiti sulla superficie allargata
  const bulletHoles = [
   {x: -9, y: -19, r: 1.5},
   {x: -4, y: -21, r: 2.0},
   {x:  4, y: -21, r: 1.0},
   {x:  9, y: -19, r: 1.8},
   {x: -6, y: -15, r: 1.2},
   {x:  6, y: -15, r: 1.4}
  ];
  
  bulletHoles.forEach(bh => {
   // Bordo esterno del foro (rientranza/ammaccatura)
   g.fillStyle = 'rgba(0,0,0,0.6)';
   g.beginPath(); g.arc(bh.x, bh.y, bh.r * 1.3, 0, TAU); g.fill();
   // Nucleo profondo del foro (nero)
   g.fillStyle = '#0a0a0a';
   g.beginPath(); g.arc(bh.x, bh.y, bh.r, 0, TAU); g.fill();
   // Piccolo riflesso metallico sul bordo del cratere
   g.fillStyle = 'rgba(255,255,255,0.25)';
   g.beginPath(); g.arc(bh.x - bh.r*0.3, bh.y - bh.r*0.3, bh.r * 0.4, 0, TAU); g.fill();
  });

  // 5. Dettagli interni della corazza del busto
  // testa esagonale: lato piatto davanti, visore che segue i tre lati anteriori
  const hx=(r,k)=>[.5+Math.cos(k*Math.PI/3+Math.PI/6)*r,Math.sin(k*Math.PI/3+Math.PI/6)*r],hm=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];   // vertici: 5 e 0 davanti, 1 e 4 ai lati, 2 e 3 dietro
  mPoly(g,[0,1,2,3,4,5].map(k=>hx(7.6,k)),'#3d4a3d','#0a120a',1.5);
  for(const k of[1,2,3,4])hdSeam(g,...hx(4.1,k),...hx(6.6,k),.4);
  mPoly(g,[hm(hx(6.4,5),hx(6.4,4),.5),hx(6.4,5),hx(6.4,0),hm(hx(6.4,0),hx(6.4,1),.5),hm(hx(4,0),hx(4,1),.5),hx(4,0),hx(4,5),hm(hx(4,5),hx(4,4),.5)],gmV('#ffb000'),'#0a120a',.6);   // visore
  mPoly(g,[0,1,2,3,4,5].map(k=>hx(3.1,k)),'#2c362c','#0a120a',.6);hdVent(g,-1.5,-1.9,4,3.8,4);   // calotta con griglia
  for(const k of[1,2,3,4])hdRiv(g,...hx(6,k),.5);hdLed(g,5.1,-2.2,gmVl('255,176,0'),.45);
  // scarichi sulla schiena
  for(const s of[-1,1]){mRect(g,-15.5,s*5-1.5,4,3,'#2a2a2a','#000',.6);fC(g,-15.5,s*5,1,'#0a0a0a')}
 },
 // 3: Ronin — samurai con corna dorate e katana dorsale
 (g,c,fl,w)=>{
  g.lineJoin='round';
  mPoly(g,[[-6,-6],[-13,-9],[-13,9],[-6,6]],'#2a2a2a','#000',1);
  mLine(g,-9,-7.5,-9,7.5,'#a3281c',1.3);mLine(g,-11.5,-8.2,-11.5,8.2,'#a3281c',1.3);
  for(let y=-6;y<=6;y+=2.4){fC(g,-9,y,.45,'#e8c060');fC(g,-11.5,y+1.2,.45,'#e8c060')}hdRiv(g,-12.4,-8.2,.5);hdRiv(g,-12.4,8.2,.5);   // lacci e borchie dorate
  mEll(g,-1,0,8,13,0,c,'#000',1);
  for(const x of[-5,-1.5,2])mLine(g,x,-9,x,9,'rgba(0,0,0,.45)',1);
  for(const x of[-5,-1.5,2])for(let y=-8;y<=8;y+=4)fC(g,x,y,.4,'#a3281c');   // nodi delle allacciature
  for(let i=0;i<3;i++){mRect(g,-4+i*2,-16+i*2.2,10,3,c,'#000',.9);mRect(g,-4+i*2,13-i*2.2,10,3,c,'#000',.9);mLine(g,-3+i*2,-14.4+i*2.2,5+i*2,-14.4+i*2.2,'#a3281c',.8);mLine(g,-3+i*2,14.4-i*2.2,5+i*2,14.4-i*2.2,'#a3281c',.8)}
  mEll(g,8,-6.5,5.5,2.8,.3,c,'#000',1);mEll(g,12,6.5,5.5,2.8,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[8,-6.5,5.5,.3],[12,6.5,5.5,-.3]]);   // mani sull'arma   // canna dinamica in base all'arma equipaggiata
  mLine(g,-11,11,-2,-14,'#161616',2.6);mEll(g,-4.6,-7.2,2,2,0,'#d4a017','#000',.7);mLine(g,-10.5,10,-8.7,5.2,'#a3281c',2.2);
  for(let t=.1;t<1;t+=.22){const x=-10.5+(1.8)*t,y=10-4.8*t;mLine(g,x-.9,y-.35,x+.9,y+.35,'#f0e6d0',.5)}mLine(g,-3.2,-11,-2,-14,'rgba(255,255,255,.4)',.6);   // fasciatura dell'impugnatura e riflesso del fodero
  mEll(g,0,0,7,7,0,'#2b2b2b','#000',1.2);
  for(let a=2.2;a<4.2;a+=.4)hdSeam(g,Math.cos(a)*2,Math.sin(a)*2,Math.cos(a)*6.4,Math.sin(a)*6.4,.45);g.strokeStyle='#d4a017';g.lineWidth=.6;g.beginPath();g.arc(0,0,6.3,.9,TAU-.9);g.stroke();   // elmo: lamelle e bordo dorato
  g.fillStyle='#d4a017';g.strokeStyle='#5a4208';g.lineWidth=.8;
  g.beginPath();g.moveTo(2.5,-4.6);g.quadraticCurveTo(12,-7,16,-15.5);g.quadraticCurveTo(11.5,-4.2,2,-1.2);g.closePath();g.fill();g.stroke();
  g.beginPath();g.moveTo(2.5,4.6);g.quadraticCurveTo(12,7,16,15.5);g.quadraticCurveTo(11.5,4.2,2,1.2);g.closePath();g.fill();g.stroke();
  mPoly(g,[[4.5,-3.6],[7.2,-2],[7.2,2],[4.5,3.6]],'#b3261e','#000',.8);mLine(g,5.6,-1.4,5.6,1.4,'#000',.8);
  for(const y of[-1.1,0,1.1])mLine(g,6.3,y-.3,7,y+.3,'#f2f2f2',.45);for(const y of[-2.1,2.1])hdLed(g,5,y,gmVl('255,90,60'),GM_V?.95:.4);   // maschera: zanne e occhi
  mEll(g,-1,0,2,2,0,'#d4a017','#5a4208',.7);
 },
 // 4: Scarab — insettoide con corazza e 4 braccia laterali a distanza intermedia
 (g,c,fl,w)=>{
  g.lineJoin='round';g.lineCap='round';
  
  // Helper per disegnare un braccio (lunghezza intermedia)
  const drawScarabArm = (x, y, rot) => {
   g.save();
   g.translate(x, y);
   g.rotate(rot);
   g.fillStyle='#2f4a2a';g.strokeStyle='#0d1a0a';g.lineWidth=1;
   g.beginPath();
   g.moveTo(0, 0);
   g.quadraticCurveTo(9, -4.5, 14, 0);
   g.quadraticCurveTo(12, 3.5, 9, 2.5);
   g.quadraticCurveTo(4.5, 1, 0, 0);
   g.closePath();
   g.fill();
   g.stroke();
   g.restore();
  };

  // 4 braccia aggiuntive (distanza intermedia dal corpo e angoli invariati):
  // Lato sinistro (y negative)
  drawScarabArm(1.5, -9.8, -0.58);  // Anteriore
  drawScarabArm(-3.5, -9.8, -2.83); // Posteriore
  
  // Lato destro (y positive)
  drawScarabArm(1.5, 9.8, 0.58);   // Anteriore
  drawScarabArm(-3.5, 9.8, 2.83);  // Posteriore
  for(const[x,y]of[[1.5,-9.8],[-3.5,-9.8],[1.5,9.8],[-3.5,9.8]])fC(g,x,y,1.1,'#1a2a16');   // giunti delle zampe

  // Chele / tenaglie principali frontali
  g.fillStyle='#2f4a2a';g.strokeStyle='#0d1a0a';g.lineWidth=1;
  g.beginPath();g.moveTo(5,-8);g.quadraticCurveTo(15,-13,21,-8);g.quadraticCurveTo(20,-3.8,16,-3.8);g.quadraticCurveTo(15,-8,6,-6);g.closePath();g.fill();g.stroke();
  g.beginPath();g.moveTo(5,8);g.quadraticCurveTo(15,13,21,8);g.quadraticCurveTo(20,3.8,16,3.8);g.quadraticCurveTo(15,8,6,6);g.closePath();g.fill();g.stroke();
  for(const s of[-1,1])for(let k=0;k<3;k++){const x=12+k*2.6,y=s*(6.4-k*.35);mPoly(g,[[x,y],[x+1,y+s*-1.4],[x+1.8,y]],'#cfe3a0')}mLine(g,9,-10.5,17,-11,'rgba(255,255,255,.3)',.6);mLine(g,9,10.5,17,11,'rgba(255,255,255,.3)',.6);   // denti delle chele e riflessi
  
  drawWeaponBarrel(g,fl>0,w);   // canna dinamica in base all'arma equipaggiata
  
  // Corpo principale con segmentazione
  mEll(g,-2,0,12.5,15,0,c,'#000',1.2);
  g.save();g.beginPath();g.ellipse(-2,0,12.5,15,0,0,TAU);g.clip();
  g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1.1;
  for(const x of[-10,-5.5,-1,3.5]){g.beginPath();g.moveTo(x,-16);g.quadraticCurveTo(x+3.2,0,x,16);g.stroke()}
  g.restore();
  
  mLine(g,-14,0,6,0,'rgba(0,0,0,.65)',1.4);
  g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=1;g.beginPath();g.ellipse(-3,-5,7,4,-.5,Math.PI*1.05,Math.PI*1.6);g.stroke();g.beginPath();g.ellipse(-3,5,7,4,.5,Math.PI*.4,Math.PI*.95);g.stroke();   // lucentezza del carapace
  for(let i=0;i<14;i++){const a=i*2.39,d=3+((i*37)%9);fC(g,-4+Math.cos(a)*d*.9,Math.sin(a)*d*1.2,.35,'rgba(0,0,0,.45)')}   // pori
  mEll(g,-8,-6,1.8,1.8,0,'rgba(255,255,255,.3)');mEll(g,-4,7.5,1.5,1.5,0,'rgba(255,255,255,.3)');
  mEll(g,3,0,6.2,6,0,'#27381f','#0d1a0a',1.2);
  for(let a=-1;a<=1;a+=.5)hdSeam(g,0,0,Math.cos(a)*-5.5+3,Math.sin(a)*5.5,.3);   // placche della testa
  for(const y of[-1,1]){mEll(g,6,y*2.6,1.8,1.8,0,gmV('#8dff3a'));mEll(g,3.2,y*4.4,1,1,0,gmV('#8dff3a'))}
  for(const[x,y]of[[6,-2.6],[6,2.6]]){fC(g,x-.5,y-.5,.55,'rgba(255,255,255,.75)');for(let k=0;k<6;k++){const a=k/6*TAU;fC(g,x+Math.cos(a)*1,y+Math.sin(a)*1,.22,'rgba(0,0,0,.5)')}}   // occhi composti
  g.strokeStyle='#27381f';g.lineWidth=1.1;g.beginPath();g.moveTo(8,-1.4);g.quadraticCurveTo(16,-4.6,21,-12);g.moveTo(8,1.4);g.quadraticCurveTo(16,4.6,21,12);g.stroke();
 },
 // 5: Inferno — operatore fiamme con bombole e maschera antigas
 (g,c,fl,w)=>{
  g.lineJoin='round';
  mRect(g,-15,-11,10,8.5,'#d9a400','#000',1);mRect(g,-15,2.5,10,8.5,'#d9a400','#000',1);
  for(const x of[-12.5,-9.5,-6.5]){mLine(g,x,-11,x,-2.5,'rgba(0,0,0,.6)',1);mLine(g,x,2.5,x,11,'rgba(0,0,0,.6)',1)}
  mEll(g,-5,-6.7,1.5,1.5,0,'#c0392b','#000',.6);mEll(g,-5,6.7,1.5,1.5,0,'#c0392b','#000',.6);
  for(const s of[-1,1]){const y=s*6.7;mEll(g,-12.2,y,1.9,1.9,0,'#f2f2f2','#000',.5);mLine(g,-12.2,y,-11.2,y-s*.9,'#c0392b',.45);   // manometro
   for(let k=0;k<4;k++)mPoly(g,[[-15+k*2.5,y+s*3.4],[-13.8+k*2.5,y+s*3.4],[-15+k*2.5+.6,y+s*4.2],[-15+k*2.5-.6,y+s*4.2]],'#111');   // striscia di pericolo
   hdRiv(g,-14.3,y-s*3.6,.45);hdRiv(g,-5.7,y-s*3.6,.45)}
  g.strokeStyle='#2a2a2a';g.lineWidth=1.8;g.beginPath();g.moveTo(-5,-6.7);g.quadraticCurveTo(0,-8,7,-2.6);g.moveTo(-5,6.7);g.quadraticCurveTo(0,8,7,2.6);g.stroke();
  for(const s of[-1,1])for(const t of[.25,.5,.75]){const u=1-t,x=u*u*-5+2*u*t*0+t*t*7,y=s*(u*u*6.7+2*u*t*8+t*t*2.6);fC(g,x,y,1.05,'#555');fC(g,x,y,.5,'#2a2a2a')}   // anelli dei tubi
  mEll(g,0,0,8.5,13,0,c,'#000',1.2);
  mPoly(g,[[-3,-5],[2,-2],[0,0],[3,3],[-1,6],[-4,2],[-2,-1]],'rgba(255,140,20,.85)');
  
  // Spallacci ingranditi spostati verso il retro (coordinate x arretrate)
  mPoly(g,[[-9,-11],[-5,-19],[-1,-13],[3,-21],[7,-13],[10,-17],[10,-9]],c,'#111',1.4);
  mPoly(g,[[-9,11],[-5,19],[-1,13],[3,21],[7,13],[10,17],[10,9]],c,'#111',1.4);
  for(const s of[-1,1]){for(const[x,y]of[[-5,17.4],[3,19.4],[10,15.6]])hdRiv(g,x,s*y,.5);hdSeam(g,-7,s*11,8,s*11,.4)}   // spallacci: punte rivettate
  
  mEll(g,7,-6.5,5,2.8,.3,c,'#000',1);mEll(g,10,6,5,2.8,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[7,-6.5,5,.3],[10,6,5,-.3]]);   // mani sull'arma   // canna dinamica in base all'arma equipaggiata
  
  // Casco e doppia cresta rossa punk simmetrica (sinistra e destra)
  mEll(g,0,0,7.2,7.2,0,'#4a4a4a','#111',1.3);
  mPoly(g,[[-5,-5],[-7,-8],[0,-6],[4,-9],[7,-5],[3,-2]],'#d9381e','#111',0.8);
  mPoly(g,[[-5,5],[-7,8],[0,6],[4,9],[7,5],[3,2]],'#d9381e','#111',0.8);

  // Visore e dettagli della maschera originari (necessari per chiudere correttamente la funzione)
  mEll(g,6.5,0,3,3,0,'#1f1f1f','#888',.9);mEll(g,6.5,0,1.1,1.1,0,'#555');
  for(let k=0;k<8;k++){const a=k/8*TAU;fC(g,6.5+Math.cos(a)*2,Math.sin(a)*2,.3,'#000')}hdSeam(g,-5,0,2,0,.4);   // filtro della maschera e cresta del casco
  mEll(g,3,-3.2,1.7,1.7,0,gmV('#ff9a1a'),'#000',.6);mEll(g,3,3.2,1.7,1.7,0,gmV('#ff9a1a'),'#000',.6);
 },
 // 6: Hornet — vespa con pungiglione e lanciamissili sulle spalle
 (g,c,fl,w)=>{
  g.lineJoin='round';
  mPoly(g,[[-8,-3],[-18,0],[-8,3]],'#e6b422','#000',1);
  for(const x of[-11,-14])mLine(g,x,-(x+18)*.3-.2,x,(x+18)*.3+.2,'#000',.8);   // anelli del pungiglione
  // ali ripiegate sulla schiena: traslucide, con le nervature
  for(const s of[-1,1]){g.beginPath();g.ellipse(-8,s*6.5,8,2.8,s*.42,0,TAU);g.fillStyle='rgba(205,230,255,.32)';g.fill();g.strokeStyle='rgba(235,248,255,.75)';g.lineWidth=.6;g.stroke();
   g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=.4;g.beginPath();g.moveTo(-1.5,s*3.6);g.lineTo(-14.5,s*9.4);g.moveTo(-6,s*5.6);g.lineTo(-11,s*9.4);g.moveTo(-9,s*6.8);g.lineTo(-13,s*5.2);g.stroke()}
  mEll(g,-1,0,7.5,11,0,c,'#000',1.2);
  g.save();g.beginPath();g.ellipse(-1,0,7.5,11,0,0,TAU);g.clip();g.fillStyle='rgba(0,0,0,.6)';g.fillRect(-9,-12,3,24);g.fillRect(-3,-12,3,24);g.fillRect(3,-12,3,24);g.restore();
  
  // Braccia disegnate prima (sotto)
  for(const s of[-1,1]){
   mEll(g,6+(s<0?1:2),s*6,5,2.6,s*-.3,c,'#000',1);
  }
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[7,-6,5,.3],[8,6,5,-.3]]);   // mani sull'arma   // canna dinamica in base all'arma equipaggiata

  // Lanciatori disegnati dopo (sopra le braccia) e puntini rossi spostati leggermente indietro
  for(const s of[-1,1]){
   mRect(g,-12,s<0?-16:6,19,10,'#2a2a2a','#000',1.2);mRect(g,-11,s<0?-15:7,17,8,'#3b3b3b');
   for(const x of[-11,6])hdRiv(g,x,s<0?-15.2:15.2,.5);mPoly(g,[[-12,s<0?-16:16],[-8,s<0?-16:16],[-11,s<0?-15:15]],'#e6b422');   // rivetti e angolo giallo
   for(let r=0;r<2;r++)for(let k=0;k<3;k++){const x=-5.5+k*5.2,y=(s<0?-14:10)+r*4;mEll(g,x+2.5,y,1.9,1.9,0,'#111');mEll(g,x+2.5,y,1,1,0,'#e53a2a')}
  }

  mEll(g,0,0,6.8,6.8,0,'#3a3a3a','#000',1.2);
  g.fillStyle=gmV('#ff6a00');g.strokeStyle='#000';g.lineWidth=.8;g.beginPath();g.arc(0,0,6.2,-.95,.95);g.arc(0,0,3,.95,-.95,true);g.closePath();g.fill();g.stroke();
  mLine(g,4,-3.5,4,3.5,'rgba(0,0,0,.45)',.7);mLine(g,5.6,-2,5.6,2,'rgba(0,0,0,.45)',.7);
  for(let a=-.8;a<=.8;a+=.27)for(const r of[3.6,4.6,5.5])fC(g,Math.cos(a)*r,Math.sin(a)*r,.28,'rgba(0,0,0,.45)');   // occhi composti
  g.strokeStyle='#e6b422';g.lineWidth=1;g.beginPath();g.moveTo(5,-2);g.quadraticCurveTo(10,-5,14,-6);g.moveTo(5,2);g.quadraticCurveTo(10,5,14,6);g.stroke();
 },
 // 7: Corsair — pirata con tricorno, piuma e teschio dorsale
 (g,c,fl,w)=>{
  g.lineJoin='round';g.lineCap='round';
  mRect(g,-15,-9,9,18,'#2a2a2a','#000',1);
  mLine(g,-14.2,-7.5,-6.8,7.5,'#eee',1.7);mLine(g,-14.2,7.5,-6.8,-7.5,'#eee',1.7);
  mEll(g,-10.5,0,3.6,3.4,0,'#f2f2f2','#000',.8);mRect(g,-8.2,-1.5,2.2,3,'#f2f2f2','#000',.6);
  mEll(g,-11.3,-1.3,.95,.95,0,'#000');mEll(g,-11.3,1.3,.95,.95,0,'#000');
  mLine(g,-9.4,-2.8,-10.6,-1.4,'#000',.4);mLine(g,-7.9,-1,-7.9,1,'#000',.4);for(const[x,y]of[[-14.2,-8],[-6.8,-8],[-14.2,8],[-6.8,8]])hdRiv(g,x,y,.5);   // teschio incrinato, borchie
  mEll(g,-1,0,8.5,14,0,c,'#000',1.2);
  for(const x of[-5,-1.5,2])mLine(g,x,-10.5,x,10.5,'rgba(255,255,255,.4)',1.1);
  mRect(g,-1.5,-13,2.6,26,'#5a3a1a','#000',.7);mRect(g,-2,-2,3.6,4,'#d4a017','#5a4208',.6);
  for(let y=-11;y<=11;y+=3.5)if(Math.abs(y)>2.6)fC(g,-.2,y,.38,'#1a0f05');mRect(g,-1.2,-1.2,2,2.4,'#5a3a1a');for(const y of[-6,6])fC(g,4,y,.55,'#d4a017');   // fori della cintura, fibbia, bottoni
  mEll(g,0,-9,5.5,4.2,0,c,'#111',1.2);mEll(g,0,9,5.5,4.2,0,c,'#111',1.2);
  for(const s of[-1,1]){for(let k=-4;k<=4;k++){const a=(s<0?Math.PI:0)+k*.3;mLine(g,Math.cos(a)*-0+Math.sin(a)*0+Math.cos(a+Math.PI/2*s*0)*0+k*1.1,s*12.6,k*1.1,s*13.9,'#d4a017',.5)}g.strokeStyle='#d4a017';g.lineWidth=.6;g.beginPath();g.ellipse(0,s*9,4.3,3,0,0,TAU);g.stroke()}   // spalline con frange dorate
  mEll(g,7,-6.5,5,2.8,.3,c,'#000',1);mEll(g,11,6.5,5,2.8,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[7,-6.5,5,.3],[11,6.5,5,-.3]]);   // mani sull'arma   // canna dinamica in base all'arma equipaggiata
  if(GM_V){mPoly(g,[[5,-4.6],[9.4,-3.6],[11.4,0],[9.4,3.6],[5,4.6]],'#14161a','#000',.7);mPoly(g,[[7,-3.7],[9.1,-2.9],[10.7,0],[9.1,2.9],[7,3.7],[8,0]],gmV());mLine(g,9.7,-1.2,10.2,-.2,'rgba(255,255,255,.8)',.5)}   // visore sotto la falda del tricorno
  g.fillStyle='#1c1c1c';g.strokeStyle='#d4a017';g.lineWidth=1.3;
  g.beginPath();g.moveTo(10,0);g.quadraticCurveTo(2,-3,-3,-11);g.quadraticCurveTo(-5.5,0,-3,11);g.quadraticCurveTo(2,3,10,0);g.closePath();g.fill();g.stroke();
  g.strokeStyle='rgba(212,160,23,.55)';g.lineWidth=.45;g.beginPath();g.moveTo(7.6,0);g.quadraticCurveTo(1.2,-2.2,-2.6,-8.6);g.moveTo(7.6,0);g.quadraticCurveTo(1.2,2.2,-2.6,8.6);g.stroke();mEll(g,4.6,-1.1,1.3,1.3,0,'#e8e8e8','#000',.4);fC(g,4.6,-1.1,.5,'#b3261e');   // tricorno: cucitura e coccarda
  mEll(g,0,0,4.2,4.2,0,'#2e2e2e','#000',.8);
  g.strokeStyle='#e02a2a';g.lineWidth=2;g.beginPath();g.moveTo(-1,-3.5);g.quadraticCurveTo(-5,-7.5,-9.5,-8.5);g.stroke();
  g.strokeStyle='#ff8a7a';g.lineWidth=.7;g.beginPath();g.moveTo(-1,-3.5);g.quadraticCurveTo(-5,-7.2,-8.6,-8.2);g.stroke();
  g.strokeStyle='rgba(255,170,150,.8)';g.lineWidth=.35;g.beginPath();for(let t=.2;t<.95;t+=.12){const u=1-t,x=u*u*-1+2*u*t*-5+t*t*-9.5,y=u*u*-3.5+2*u*t*-7.5+t*t*-8.5;g.moveTo(x,y);g.lineTo(x-.6,y+1.3);g.moveTo(x,y);g.lineTo(x+.5,y-1.2)}g.stroke();   // barbe della piuma
 },
 // 8: Zealot — Syndicate Wars
 (g,c,fl,w)=>{
  g.lineJoin='miter';g.lineCap='round';
  const cSec='#25202e';
  
gmA(g,g=>{   // parte che si muove: dal vivo (il resto del corpo è un'immagine pronta, gmSprite)
  // Ondeggiamento fluido del mantello (tessuto in movimento basato sul tempo)
  g.save();
  const mantleWave = Math.sin(performance.now() * 0.002) * 0.22;
  g.rotate(mantleWave);

  // 1. Mantello cerimoniale e strascico posteriore ampio nel colore c
  mPoly(g,[[-5,-11],[-19,-13],[-23,0],[-19,13],[-5,14]],c,'#000',1.2);
  mLine(g,-20,0,-4,0,'#d4af37',1.6);
  mLine(g,-16,-7,-4,-5,'rgba(0,0,0,.4)',1.2);mLine(g,-16,7,-4,5,'rgba(0,0,0,.4)',1.2);
  g.restore(); // Fine ondeggiamento mantello
  });

  // 2. Braccia secondarie scure sotto gli spallacci
  mEll(g,7,-6.5,5,2.8,.3,cSec,'#000',1);mEll(g,11,7,5,2.8,-.3,cSec,'#000',1);
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,cSec,[[7,-6.5,5,.3],[11,7,5,-.3]]);   // mani sull'arma
  // 3. Busto nel colore c del giocatore
  mEll(g,-1,0,8.5,13,0,c,'#000',1.2);
  // 4. Spallacci squadrati giganti...
  mRect(g,-6,-22,14,15,cSec,'#d4af37',1.6);
  mRect(g,-6,7,14,15,cSec,'#d4af37',1.6);
  mRect(g,-4,-20,10,11,'#352e42');mRect(g,-4,9,10,11,'#352e42');
  for(const s of[-1,1]){const y=s*14.5;mLine(g,1,y-3.6,1,y+3.6,'#d4af37',1.1);mLine(g,-1.8,y,3.8,y,'#d4af37',1.1);fC(g,1,y,1,'#d4af37');   // croce dell'ordine
   for(const[x,yy]of[[-5,s*8],[7,s*8],[-5,s*21],[7,s*21]])hdRiv(g,x,yy,.55);g.strokeStyle='rgba(212,175,55,.45)';g.lineWidth=.45;g.strokeRect(-3.3,s<0?-19.3:9.7,8.6,9.6)}
  // 5. Collare e pettorina...
  mPoly(g,[[-3,-6],[5,-5],[6,0],[5,5],[-3,6]],'#d4af37','#3d2f0a',.9);
  for(const y of[-3.6,-1.2,1.2,3.6])mLine(g,-2,y,4.4,y*.9,'rgba(61,47,10,.55)',.4);   // pettorina incisa
  // 6. Cappuccio e visore...
  mPoly(g,[[-8,0],[-2,-7],[5,-5],[8,0],[5,5],[-2,7]],'#14111a','#000',1.2);
  mLine(g,2,-3.5,8,0,gmV('#e0245e'),1.8);mLine(g,2,3.5,8,0,gmV('#e0245e'),1.8);
  mEll(g,4.5,0,1.8,1.8,0,gmV('#e0245e'),'#14111a',.8);
  hdSeam(g,-7,0,-1.6,-5.8,.35);hdSeam(g,-7,0,-1.6,5.8,.35);hdLed(g,4.5,0,gmVl('224,36,94'),.7);   // cuciture del cappuccio e occhio
 },
// 9: Eurocorp — Syndicate Wars
 (g,c,fl,w)=>{
  g.lineJoin='round';g.lineCap='round';

gmA(g,g=>{   // parte che si muove: dal vivo (il resto del corpo è un'immagine pronta, gmSprite)
  // Ondeggiamento fluido delle falde del trench
  g.save();
  const trenchWave = Math.sin(performance.now() * 0.002 + 1.0) * 0.2;
  g.rotate(trenchWave);

  // 1. Falde lunghe e code posteriori del trench nel colore c
  mPoly(g,[[-5,-11],[-18,-15],[-21,-6],[-14,0],[-21,6],[-18,15],[-5,11]],c,'#000',1.2);
  mLine(g,-14,0,-2,0,shade(c,-.35),1.2);
  mLine(g,-14,-7,-4,-5,'rgba(0,0,0,.35)',1);mLine(g,-14,7,-4,5,'rgba(0,0,0,.35)',1);
  g.restore(); // Fine ondeggiamento falde
  });

  // 2. Braccia nel colore c del trench
  mEll(g,8,-6.5,5.5,2.8,.3,c,'#000',1);mEll(g,11,6.5,5.5,2.8,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[8,-6.5,5.5,.3],[11,6.5,5.5,-.3]]);   // mani sull'arma
  // 3. Corpo del trench nel colore c
  mEll(g,-1,0,8,13.5,0,c,'#000',1.2);
  mPoly(g,[[2,-4],[5,0],[2,4],[-1,0]],'#1a1d24','#000',.8);
  mLine(g,-1,0,3,0,'#e74c3c',1.4); // cravatta
  fC(g,-1.5,0,.6,'#c0392b');for(const y of[-5.6,-3,3,5.6])fC(g,-4.6,y,.5,'#0b0d10');   // nodo della cravatta e bottoni
  // 4. Spallacci di cuoio...
  for(const s of[-1,1])mPoly(g,[[-4,s*16],[5,s*16],[7.5,s*10],[-6.5,s*10]],'#1b1c20','#000',1.2);   // spallacci a trapezio: lato largo verso il centro (da 9 a 14), lato esterno invariato
  mLine(g,-4.5,-13,5.5,-13,'rgba(255,255,255,.25)',.9);mLine(g,-4.5,13,5.5,13,'rgba(255,255,255,.25)',.9);
  for(const s of[-1,1]){g.setLineDash([.8,.7]);g.strokeStyle='rgba(220,220,220,.45)';g.lineWidth=.35;g.beginPath();g.moveTo(-3.3,s*15.3);g.lineTo(4.3,s*15.3);g.lineTo(6.4,s*10.7);g.lineTo(-5.6,s*10.7);g.closePath();g.stroke();g.setLineDash([]);hdRiv(g,5.1,s*13,.45)}   // cuciture del cuoio
  // 5. Bavero alzato pulito
  mPoly(g,[[-3,-4.5],[2,-5.5],[5,0],[2,5.5],[-3,4.5]],'#1b1c20');

  // 6. TESTA ROTONDA CON CALOTTA DI CAPELLI...
  g.fillStyle='#9aa4af';g.strokeStyle='#111';g.lineWidth=1.2;
  g.beginPath();g.arc(0,0,5.8,0,TAU);g.fill();g.stroke();

  const hairPalette = ['#0a0b0d', '#141619', '#1c1f24', '#252a30', '#2e353d', '#3a424a', '#181b1f', '#0f1114', '#454f59'];
  const hairDots = [
   [-6.3, -3.2], [-6.5, -1.2], [-6.5, 1.2], [-6.3, 3.2], [-6.0, 0],
   [-5.4, -4.2], [-5.2, -2.4], [-5.3, 0], [-5.2, 2.4], [-5.4, 4.2],
   [-4.2, -3.8], [-4.4, -2.2], [-4.3, -0.8], [-4.5, 0.8], [-4.3, 2.2], [-4.2, 3.8],
   [-3.5, -4.2], [-3.3, -2.8], [-3.5, -1.4], [-3.3, 0], [-3.5, 1.4], [-3.3, 2.8], [-3.5, 4.2],
   [-2.6, -4.5], [-2.5, -3.2], [-2.7, -1.8], [-2.5, -0.5], [-2.5, 0.5], [-2.7, 1.8], [-2.5, 3.2], [-2.6, 4.5],
   [-1.7, -4.2], [-1.6, -2.8], [-1.8, -1.2], [-1.6, 0], [-1.8, 1.2], [-1.6, 2.8], [-1.7, 4.2],
   [-0.8, -3.5], [-0.7, -1.8], [-0.8, 0], [-0.7, 1.8], [-0.8, 3.5],
   [0.2, -2.2],  [0.1, -0.8],  [0.1, 0.8],  [0.2, 2.2],
   [-3.0, -5.3], [-1.5, -5.6], [-3.0, 5.3],  [-1.5, 5.6],
   [1.1, -2.4],  [1.6, -1.1],  [2.1, 0],    [1.6, 1.1],  [1.1, 2.4]   // ciuffi centrali che arrivano quasi al visore
  ];
  hairDots.forEach((p, idx) => {
   g.fillStyle = hairPalette[idx % hairPalette.length];
   g.beginPath();
   let r = 0.85 + (idx % 3) * 0.15; 
   g.arc(p[0], p[1], r, 0, TAU);
   g.fill();
  });

  // visore unico avvolgente senza montatura, a punta di freccia (linea aggressiva)
  mPoly(g,[[1.4,-5.4],[4.4,-3.8],[5.9,0],[4.4,3.8],[1.4,5.4],[3,2.2],[3.4,0],[3,-2.2]],gmV('#00e4ff'));
  mPoly(g,[[3.4,0],[5.9,0],[4.4,3.8],[1.4,5.4],[3,2.2]],'rgba(0,0,0,.3)');   // metà in ombra
  mLine(g,2.2,-4.2,4.8,-1.8,'#ffffff',.8);mLine(g,4.4,-2.6,5.2,-.8,'#ffffff',.6);  // riflessi inclinati
  mEll(g,-.5,-5.9,1,1.4,0,'#2a2f36','#000',.4);hdLed(g,-.5,-5.9,gmVl('0,228,255'),.4);   // auricolare
 },
 // 10: Plague — Cacciatore cibernetico (stile Predator) con treccine, corazza e cannone in primo piano
 (g,c,fl,w)=>{
  g.lineJoin='round';g.lineCap='round';

  // 1. Busto con pettorina corazzata e texture reticolata (pelle/rete)
  mEll(g,-1,0,8.5,13.5,0,c,'#000',1.2);
  g.strokeStyle='rgba(0,0,0,0.5)';g.lineWidth=1;
  for(let i=-6;i<=6;i+=3){
   mLine(g,i,-10,i+4,10,'rgba(0,0,0,.4)',0.8);
   mLine(g,i,10,i+4,-10,'rgba(0,0,0,.4)',0.8);
  }

  // 2. Braccia nel colore c del cacciatore
  mEll(g,7,-6.5,5.2,3,.3,c,'#000',1);mEll(g,11,6.5,5.2,3,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[7,-6.5,5.2,.3],[11,6.5,5.2,-.3]]);   // mani sull'arma

  // 3. Maschera/Elmo cibernetico con visore laser raddoppiato
  mEll(g,0,0,7,7,0,'#3a423a','#111',1.3);
  // Mandibole aperte ai lati della maschera
  g.fillStyle='#1c241c';
  mPoly(g,[[4,-5],[9,-7],[6,-2]],'#1c241c','#000',0.8);
  mPoly(g,[[4,5],[9,7],[6,2]],'#1c241c','#000',0.8);
  for(const s of[-1,1]){mPoly(g,[[8.2,s*6.7],[10.4,s*8.2],[8.6,s*5.6]],'#e8e0c8','#000',.4);hdRiv(g,5,s*4.6,.45)}for(let a=2.3;a<4;a+=.42)hdSeam(g,Math.cos(a)*2.4,Math.sin(a)*2.4,Math.cos(a)*6.4,Math.sin(a)*6.4,.4);   // zanne, incisioni della maschera
  // Visore laser frontale ingrandito del 200%
  g.fillStyle=gmV('#ff0000');
  g.beginPath();g.moveTo(8,0);g.lineTo(4,-4.4);g.lineTo(4,4.4);g.closePath();g.fill();
  g.fillStyle=gmV('#ff4d4d');g.fillRect(1,-1.2,5,2.4);if(GM_V)mLine(g,1.6,0,6.6,0,'rgba(255,255,255,.7)',.7);

  gmA(g,g=>{   // parte che si muove: dal vivo
  // 4. Treccine dreadlocks posteriori con ondeggiamento fluido basato sul tempo
  g.save();
  const dreadWave = Math.sin(performance.now() * 0.003) * 0.18;
  g.rotate(dreadWave);

  g.strokeStyle='#141a14';g.lineWidth=2.4;
  for(let i=-2;i<=2;i++){
   g.beginPath();
   g.moveTo(-3, i*2.2);
   g.quadraticCurveTo(-12, i*4.5, -21 + Math.abs(i), i*6.5);
   g.stroke();
   // Anelli metallici sulle treccine
   g.fillStyle='#c0c0c0';g.fillRect(-12, i*3.6-1, 2, 2);
  }
  g.restore();
  });

  // 5. Cannone al plasma (disegnato per ultimo, sopra tutto)
  g.fillStyle='#222';g.fillRect(-6,10,12,6);g.strokeRect(-6,10,12,6);
  g.fillStyle='#111';g.beginPath();g.arc(6,13,3.5,0,TAU);g.fill();g.stroke();
  g.fillStyle='#00ffcc';g.beginPath();g.arc(8,13,2,0,TAU);g.fill(); // Nucleo plasma carico
  hdVent(g,-5,10.8,5,4.4,4);hdRiv(g,2,11,.45);hdRiv(g,2,15,.45);hdHose(g,[[-6,12],[-9,9],[-8,4]],'#2a2f2a');hdLed(g,8,13,'0,255,204',.6);   // cannone: griglia, cavi verso la schiena
 },
 // 11: Voodoo — nanotuta in stile Crysis: tuta scura a trama esagonale, spallacci e avambracci nel colore del giocatore,
 //     tante linee al neon sottili che seguono i muscoli (pettorali, deltoidi, trapezi, dorsali, braccia), casco liscio con visore avvolgente
 (g,c,fl,w)=>{g.lineJoin='round';g.lineCap='round';
  const S='#15181d',SD='#0c0e11',N='0,229,255',tk=enSh(c,-.3);
  const neon=(paths,lw)=>{const o=g.globalCompositeOperation;g.globalCompositeOperation='lighter';   // ogni linea: alone largo e tenue + filo sottile e brillante
   for(const[col,wd]of[['rgba('+N+',.22)',(lw||.55)*3.2],['rgba(190,250,255,.95)',lw||.55]]){g.strokeStyle=col;g.lineWidth=wd;g.beginPath();for(const P of paths){g.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i+=2)g.quadraticCurveTo(P[i][0],P[i][1],P[i+1][0],P[i+1][1])}g.stroke()}
   g.globalCompositeOperation=o};
  const mir=P=>P.map(p=>[p[0],-p[1]]);
  // 1. modulo di energia sulla schiena (celle esagonali che brillano appena)
  mPoly(g,[[-10,-5],[-14.5,-4],[-15.5,0],[-14.5,4],[-10,5]],SD,'#000',1);
  for(const[x,y]of[[-11,-4.2],[-11,4.2],[-14.8,0]])hdRiv(g,x,y,.45);
  for(const y of[-2.2,2.2]){g.fillStyle='rgba('+N+',.55)';g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(-12.6+Math.cos(a)*1.6,y+Math.sin(a)*1.6)}g.closePath();g.fill()}
  // 2. busto: tuta scura con trama esagonale
  mEll(g,-1,0,8.5,13.5,0,S,'#000',1.2);
  g.save();g.beginPath();g.ellipse(-1,0,8.2,13.2,0,0,TAU);g.clip();g.strokeStyle='rgba(255,255,255,.06)';g.lineWidth=.4;g.beginPath();
  for(let r=-8;r<=8;r++)for(let q=-6;q<=5;q++){const x=q*2.6+(r&1?1.3:0),y=r*2.25;for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6,px=x+Math.cos(a)*1.45,py=y+Math.sin(a)*1.45;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath()}
  g.stroke();g.restore();
  // 3. deltoidi: piastre nel colore del giocatore
  for(const s of[-1,1]){mEll(g,0,s*10.6,5.2,3.4,0,tk,'#000',1);mEll(g,-.4,s*10.2,3.2,1.8,0,enSh(c,-.1))}
  for(const s of[-1,1]){hdRiv(g,-3.8,s*11.2,.45);hdRiv(g,3.6,s*11.2,.45);hdSeam(g,-2,s*12.6,2,s*12.6,.4)}
  // 4. muscolatura al neon sul busto
  const T=[
   [[6,-2.5],[5.5,-7],[1.5,-8.5]],                       // pettorale (bordo superiore)
   [[4.5,-1],[2.5,-5],[-.5,-6]],                         // pettorale (bordo interno)
   [[-3,-5.5],[-6,-8],[-8,-11]],                         // trapezio
   [[-5,-3.5],[-9.5,-6],[-9,-11]],                       // dorsale
   [[-7.5,-1.5],[-9.8,-2.5],[-9.8,-4.5]],                // dorsale bassa
   [[3,-13.6],[0,-15],[-3.2,-13.6]],                     // deltoide anteriore
   [[-3.5,-12.4],[-6,-12],[-7.5,-10]],                   // deltoide posteriore
   [[2.6,-9.2],[0,-9.8],[-2.6,-9.2]]];                   // attacco del deltoide
  neon([...T,...T.map(mir),[[-9.8,0],[-8.7,0],[-7.6,0]],[[-9.4,-1],[-8.6,0],[-9.4,1]]]);   // + colonna e chevron sulla schiena
  // 5. braccia: tuta scura con avambracci nel colore del giocatore e linee dei muscoli
  mEll(g,7,-6.5,5.2,3,.3,S,'#000',1);mEll(g,11,6.5,5.2,3,-.3,S,'#000',1);
  mPoly(g,[[8.5,-7.8],[12.4,-6],[11.6,-3.9],[7.8,-5.5]],tk,'#000',.8);mPoly(g,[[11.4,4.2],[15.2,6],[14.6,8.2],[10.8,6.5]],tk,'#000',.8);
  neon([[[2.5,-8.6],[5,-9.4],[8,-8.2]],[[3.2,-5.2],[6,-4.4],[8.8,-4.6]],[[6,4.6],[9,4],[11.4,4.2]],[[5.6,8.6],[8.6,9.8],[11.6,9.2]]],.5);   // bicipiti e tricipiti
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,S,[[7,-6.5,5.2,.3],[11,6.5,5.2,-.3]]);   // mani sull'arma
  // 6. casco liscio con visore avvolgente
  mEll(g,0,0,6.6,6.4,0,'#1a1e24','#000',1.3);mEll(g,-1.2,0,4,4.2,0,'#242a32');
  hdSeam(g,-5,-2.8,-1,-5.2,.4);hdSeam(g,-5,2.8,-1,5.2,.4);hdRiv(g,-3.6,0,.45);
  neon([[[-4.6,-3.6],[-5.6,0],[-4.6,3.6]]],.45);   // linea sulla nuca
  mPoly(g,[[2,-5.4],[5.4,-3.6],[6.8,0],[5.4,3.6],[2,5.4],[3.6,0]],'#0b0f14','#000',.8);   // visiera scura
  g.fillStyle=gmV('rgb('+N+')');g.beginPath();g.moveTo(3.2,-4.4);g.lineTo(5.6,-2.6);g.lineTo(6.2,0);g.lineTo(5.6,2.6);g.lineTo(3.2,4.4);g.lineTo(4.6,0);g.closePath();g.fill();
  g.fillStyle='rgba(255,255,255,.85)';g.fillRect(5,-1.6,.8,3.2);   // riflesso
 },
 // 12: Nautilus — Scafandro batipelagico d'immersione interamente nel colore c con zaino e spallacci in ottone
 (g,c,fl,w)=>{
  g.lineJoin='round';
  // 1. Corpo corazzato a tenuta stagna nel colore c del giocatore
  mPoly(g,[[-6,-13],[-15,-10],[-15,10],[-6,13]],c,'#000',1.2);
  mEll(g,-1,0,11,15.5,0,c,'#000',1.4);
  mLine(g,-9,-8,4,-8,'rgba(0,0,0,.45)',1.3);mLine(g,-9,8,4,8,'rgba(0,0,0,.45)',1.3);
  for(const y of[-8,8])for(let x=-8;x<=3;x+=2.2)hdRiv(g,x,y+(y<0?-1.1:1.1),.42);hdSeam(g,-11,0,-6,0,.4);   // saldature rivettate

  // 2. Spallacci a cupola in bronzo/ottone
  mEll(g,0,-13,6,5,0,'#8c7340','#1a150a',1.2);
  mEll(g,0,13,6,5,0,'#8c7340','#1a150a',1.2);
  for(const s of[-1,1])hdBolts(g,0,s*13,4.1,8,.42);

  // 3. Zaino / Bombole posteriori spostate sopra il torso e colorate come gli spallacci
  mRect(g,-16,-10,7,20,'#8c7340','#1a150a',1.2);
  mLine(g,-16,-3,-9,-3,'#382b0e',1.4);
  mLine(g,-16,3,-9,3,'#382b0e',1.4);
  for(const s of[-1,1]){mEll(g,-16.4,s*7,1.4,1.4,0,'#5c4a22','#1a150a',.5);mRect(g,-17.6,s*7-.5,1.4,1,'#382b0e')}hdHose(g,[[-9,-6],[-6,-7.5],[-3,-6.8]],'#3a3a2a');hdHose(g,[[-9,6],[-6,7.5],[-3,6.8]],'#3a3a2a');   // valvole e tubi dell'aria

  // 4. Braccia idrauliche nel colore c
  mEll(g,8,-7,5.5,3.2,.3,c,'#000',1);
  mEll(g,11,7,5.5,3.2,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[8,-7,5.5,.3],[11,7,5.5,-.3]]);   // mani sull'arma

  // 5. Cupola da palombaro in ottone dorato con oblò a griglia
  mEll(g,1,0,7.2,7.2,0,'#8c7340','#382b0e',1.4);
  hdBolts(g,1,0,6.3,10,.45);
  mEll(g,3,0,4.6,4.6,0,gmV('#5cd8f0'),'#14181c',1.1);
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(1.8,-1.6,1.8,1,-.6,0,TAU);g.fill();
  mLine(g,3,-4.4,3,4.4,'#382b0e',1);
  mLine(g,-0.6,0,6.6,0,'#382b0e',1);
  mEll(g,1,0,1.2,1.2,0,'#ffffff');
 },
 // 13: Chronos — corazza xenomorfa: testa allungata all'indietro, tubi dorsali, coda segmentata ondeggiante
 (g,c,fl,w)=>{
  g.lineJoin='round';g.lineCap='round';
  const dk='#0e1013',md='#1d2228',hi='rgba(160,190,210,.45)',cd=shade(c,-.45);
  gmA(g,g=>{   // coda che ondeggia: dal vivo
  const t=performance.now()*0.0022,sw=Math.sin(t)*5;   // ondeggiamento della coda

  // 1. Coda segmentata con punta a lama
  const tp=s=>{const u=1-s;return[u*u*-8+2*u*s*-18+s*s*-30, 2*u*s*(sw*.4)+s*s*sw]};   // curva quadratica dal bacino alla punta
  for(let i=8;i>=0;i--){const s=i/8,p=tp(s),r=3.2-s*2.2;mEll(g,p[0],p[1],r+.6,r,0,i%2?md:dk,'#000',.7)}
  {const a=tp(.92),b=tp(1),an=Math.atan2(b[1]-a[1],b[0]-a[0]);g.save();g.translate(b[0],b[1]);g.rotate(an);
   mPoly(g,[[-1,-2.6],[5,0],[-1,2.6],[0.5,0]],'#2a3038','#000',.8);g.restore()}
  });

  // 2. Tubi dorsali (protuberanze sulla schiena), punte nel colore c
  for(const sgn of[-1,1]){
   mLine(g,-3,sgn*6,-15,sgn*11,'#000',3.4);mLine(g,-3,sgn*6,-15,sgn*11,md,2.2);mEll(g,-15,sgn*11,1.4,1.4,0,cd,'#000',.6);
   mLine(g,-5,sgn*3,-17,sgn*5,'#000',3);mLine(g,-5,sgn*3,-17,sgn*5,md,1.8);mEll(g,-17,sgn*5,1.2,1.2,0,cd,'#000',.6)}

  // 3. Torso a costole
  mEll(g,-1,0,8,12.5,0,dk,'#000',1.2);
  for(let i=-2;i<=2;i++){const y=i*4;g.strokeStyle=i?cd:c;g.lineWidth=1.3;g.beginPath();g.moveTo(-6,y*1.05);g.quadraticCurveTo(-1,y*1.25,4,y);g.stroke()}
  mLine(g,-7,0,5,0,'#000',1);   // spina dorsale
  for(let x=-6;x<=3;x+=1.8)fC(g,x,0,.55,'#2a3038');g.strokeStyle='rgba(110,200,140,.25)';g.lineWidth=.45;g.beginPath();for(const s of[-1,1]){g.moveTo(-6,s*9);g.quadraticCurveTo(-3,s*6,-5,s*2);g.moveTo(1,s*10);g.quadraticCurveTo(3,s*7,2,s*3)}g.stroke();   // vertebre e venature

  // 4. Spalle ossute
  mPoly(g,[[-5,-11],[1,-15],[6,-11],[1,-8]],md,'#000',1);
  mPoly(g,[[-5,11],[1,15],[6,11],[1,8]],md,'#000',1);
  for(const s of[-1,1]){mPoly(g,[[0,s*14.4],[1.2,s*17.6],[2.4,s*14.4]],dk,'#000',.5);mPoly(g,[[-3.6,s*12],[-4.6,s*14.6],[-2.2,s*12.8]],dk,'#000',.5)}   // spuntoni delle spalle

  // 5. Braccia e arma
  mEll(g,7,-6.5,5.2,2.6,.3,c,'#000',1);mEll(g,11,6.5,5.2,2.6,-.3,c,'#000',1);   // braccia nel colore del giocatore
  drawWeaponBarrel(g,fl>0,w);if(GM_HD)gHandsA(g,c,[[7,-6.5,5.2,.3],[11,6.5,5.2,-.3]]);   // mani sull'arma

  // 6. Testa allungata (cupola lucida che sporge dietro) e mascella con denti
  g.beginPath();g.moveTo(6,0);g.quadraticCurveTo(4,-5.2,-4,-4.6);g.quadraticCurveTo(-13,-3.4,-16,0);g.quadraticCurveTo(-13,3.4,-4,4.6);g.quadraticCurveTo(4,5.2,6,0);g.closePath();
  g.fillStyle=c;g.fill();g.strokeStyle='#000';g.lineWidth=1.2;g.stroke();   // testa nel colore del giocatore
  mLine(g,-14,0,3,0,hi,1);   // riflesso della cupola
  g.strokeStyle='rgba(255,255,255,.32)';g.lineWidth=.6;g.beginPath();g.moveTo(-12,-1.6);g.quadraticCurveTo(-5,-3.4,1.5,-2.2);g.stroke();for(const x of[-11,-7.5,-4])fC(g,x,-1.2,.35,'rgba(255,255,255,.5)');   // lucido della testa
  g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.7;g.beginPath();g.moveTo(-10,-2.6);g.quadraticCurveTo(-4,-3.6,2,-3);g.moveTo(-10,2.6);g.quadraticCurveTo(-4,3.6,2,3);g.stroke();
  if(GM_V){mPoly(g,[[-3.6,-3.9],[.6,-3.7],[4.6,-1.9],[4.6,1.9],[.6,3.7],[-3.6,3.9],[-1.2,0]],'#07090b','#000',.7);mPoly(g,[[-2.2,-3.1],[.5,-2.9],[3.6,-1.4],[3.6,1.4],[.5,2.9],[-2.2,3.1],[.8,1.3],[1.7,0],[.8,-1.3]],gmV());mLine(g,.4,-2.3,2.9,-1,'rgba(255,255,255,.8)',.5)}   // visore: banda luminosa a V su fondo nero, sulla fronte
  mPoly(g,[[2.5,-2.4],[7.5,-1],[7.5,1],[2.5,2.4]],'#050607','#000',.6);   // bocca
  g.fillStyle='#cfd6dc';for(let i=0;i<4;i++){const x=3.2+i*1.1;g.fillRect(x,-1.9+i*.25,.7,1.1);g.fillRect(x,.8-i*.25,.7,1.1)}
 }
];
// Fine della canna di ogni modello (x locale, prua verso +x, prima della scala): da qui partono i colpi.
const gruntMuzzle=p=>{
 if(p.vid>=0)return p.pas?VEH_T[p.vk].r*.5:VEH_T[p.vk].mz;   // r e mz già in scala (AGconf.js)
 const baseM=p.w===1?42:p.w===13?34:p.w===12?26:p.w===4?28:30;
 return baseM*(p.air?1:MECH_SCALE)*US;   // prova di scala
};

function torso(g,col){
 mRect(g,-13,-6,6,14,'#333','#111',1);
 mEll(g,-2,0,8,15,0,col,'#000',1);if(GM_HD){hdSeam(g,-9.4,-6,-9.4,6,.45);hdSeam(g,-6,-11,-6,11,.3)}
 
 g.fillStyle=col;
 g.strokeStyle='#111';
 g.lineWidth=1.5;
 
 // Spallaccio superiore (portato da -13 a -8 per avvicinarlo al centro)
 g.beginPath();
 g.arc(0, -9, 7, Math.PI, TAU);
 g.closePath();
 g.fill();
 g.stroke();

 // Spallaccio inferiore (portato da 13 a 8 per avvicinarlo al centro)
 g.beginPath();
 g.arc(0, 9, 7, 0, Math.PI);
 g.closePath();
 g.fill();
 g.stroke();
}

// Fonte unica del corpo del Grunt (non Air): disegnato sul contesto g, centrato nell'origine, prua verso +x.
// Usata dal gioco (mech) e dalla schermata di configurazione (cfgMechDraw), così ogni futura modifica al Grunt
// si riflette automaticamente anche nell'anteprima di configurazione.
function drawGruntBody(g, ci, fl, mi, w){
 g.save();
 g.scale(MECH_SCALE, MECH_SCALE);
 const col = COLS[ci||0][0];
 GM_HD=1;GM_V=visCol(col);try{(GRUNT_MODELS[mi||0]||GRUNT_MODELS[0])(g, col, fl, w)}finally{GM_HD=0;GM_V=null}   // anteprima: stesso dettaglio del gioco
 gmLights(g, GRUNT_MODELS[mi||0]?mi||0:0, col);   // luci dei visori, come in gioco
 g.restore();
}

// ===== danni visibili: 4 livelli in base alla vita (niente · pochi · parecchi · moltissimi) =====
// bio=1 → sangue e bruciature mescolati (mech dei giocatori e nemici umanoidi) · bio=0 → solo annerimenti e crepe (nemici meccanici; al livello massimo anche braci accese)
// Si disegnano nella trasformazione GIÀ attiva del corpo (nessun save/restore in più) con 2-3 tracciati in tutto.
// La disposizione è fissa per ogni unità (dal suo id) e resta salvata sull'oggetto (t._dmS): sparisce da sola quando l'unità muore.
// Salendo di livello si aggiungono segni nuovi, quelli già presenti restano dove sono.
const DMG_N=[0,3,7,13];   // segni per livello
const dmgLvl=t=>{const f=(t.hp||0)/(t.mhp||t.hpMax||100);return f>=1?0:f>=.7?1:f>=.4?2:3};   // piena · 70–99% · 40–69% · 0–39%
// zone del corpo per il sangue, in coordinate del mech (x verso la mira): [x, y, semiasse x, semiasse y, grandezza delle macchie]
// convertite nelle coordinate normalizzate di dmgOn rispetto al mech di riferimento (ox=-2, ex=8, ey=12); su omini e altri corpi si adattano da sole
const DMG_ZONE=[[-4,0,4,7,1],[0,0,3,3,.8],[0,-10,4,3,.85],[0,10,4,3,.85],[8,-7.5,3.5,2,.7],[11,8,3.5,2,.7]].map(z=>[(z[0]+2)/8,z[1]/12,z[2]/8,z[3]/12,z[4]]);   // busto · testa · spallaccio sx · dx · braccio sx · dx
const DMG_SEQ=[0,2,5,1,3,4,0,4,3,5,2,0,1];   // ordine delle zone: già al primo livello le macchie stanno su busto, spallaccio e braccio
function dmgSet(t,bio,al){let S=t._dmS;if(S)return S;S=t._dmS=[];const sd=((t.id|0)+1)*7919,mir=hs(0,99,sd)<.5?1:-1;   // mir: lato sinistro/destro scambiato a caso fra un'unità e l'altra
 for(let i=0;i<DMG_N[3];i++){const R=k=>hs(i,k,sd);
  const a=R(1)*TAU,d=Math.sqrt(R(2)),r=1.3+R(3)*2,rx=r*(1+R(5)*.6),ro=R(6)*TAU;
  let u=Math.cos(a)*d,v=Math.sin(a)*d,z=1;
  if(al){const Z=al.z[i%al.z.length];u=Z[0]+u*Z[2];v=(Z[1]+v*Z[3])*mir;z=Z[4]||1}   // alieni: zone proprie del mostro, in unità del disegno
  else if(bio){const Z=DMG_ZONE[DMG_SEQ[i]];u=Z[0]+u*Z[2];v=(Z[1]+v*Z[3])*mir;z=Z[4]}   // sangue: punto a caso dentro la zona del corpo
  const sc=!al&&(!bio||((i%2==1)!==(R(60)<.25)));   // bruciatura? alieni: mai · meccanici: sempre · umanoidi: alternate al sangue, con uno scambio a caso ogni 4 circa
  const dots=[],nd=2+(R(4)*3|0);if(!sc)for(let j=0;j<nd;j++){const b=R(10+j)*TAU,e=r*(1+R(20+j)*1.2);dots.push([Math.cos(b)*e*z,Math.sin(b)*e*z,(.4+R(30+j)*.8)*z])}   // schizzi attorno (solo sangue)
  const ck=[];if(sc&&(bio||i%2==0)){let ca=R(7)*TAU,cx=0,cy=0;for(let j=0;j<3;j++){ca+=(R(40+j)-.5)*1.4;const l=(2+R(50+j)*3)*z;cx+=Math.cos(ca)*l;cy+=Math.sin(ca)*l;ck.push([cx,cy])}}   // crepa spezzata (solo bruciature)
  S.push({u,v,r:r*z,rx:rx*z,c:Math.cos(ro),s:Math.sin(ro),ro,sc,dots,ck})}
 return S}
// al (solo alieni, ALN_DMG): zone del corpo e colori del loro sangue
// ox = centro del corpo sull'asse x locale · ex,ey = semiassi dell'area dove cadono i segni · rs = grandezza dei segni
function dmgOn(g,t,bio,ox,ex,ey,rs,al){const n=DMG_N[dmgLvl(t)];if(!n)return;const S=dmgSet(t,bio,al);
 let nb=0,ns=0;for(let i=0;i<n;i++)if(S[i].sc)ns++;else nb++;   // quante bruciature e quante macchie di sangue a questo livello: si disegna solo ciò che c'è
 if(ns){const k=rs*1.35;   // 1. bruciature: annerimento (più largo di una macchia) + crepe
  g.fillStyle='rgba(18,14,12,.55)';g.beginPath();
  for(let i=0;i<n;i++){const b=S[i];if(!b.sc)continue;const x=ox+b.u*ex,y=b.v*ey,rx=b.rx*k;g.moveTo(x+rx*b.c,y+rx*b.s);g.ellipse(x,y,rx,b.r*k,b.ro,0,TAU)}
  g.fill();
  g.strokeStyle='rgba(8,6,5,.85)';g.lineWidth=.9*rs;g.beginPath();const q=rs*.6;   // crepe corte: restano dentro la sagoma
  for(let i=0;i<n;i++){const b=S[i];if(!b.ck.length)continue;const x=ox+b.u*ex,y=b.v*ey;g.moveTo(x,y);for(const p of b.ck)g.lineTo(x+p[0]*q,y+p[1]*q)}
  g.stroke()}
 if(nb){g.fillStyle=al?al.c[0]:'rgba(110,6,6,.88)';g.beginPath();   // 2. sangue: macchia + schizzi, poi il centro più chiaro (sangue fresco)
  for(let i=0;i<n;i++){const b=S[i];if(b.sc)continue;const x=ox+b.u*ex,y=b.v*ey,rx=b.rx*rs;g.moveTo(x+rx*b.c,y+rx*b.s);g.ellipse(x,y,rx,b.r*rs,b.ro,0,TAU);
   for(const d of b.dots){const dx=x+d[0]*rs,dy=y+d[1]*rs,dr=d[2]*rs;g.moveTo(dx+dr,dy);g.arc(dx,dy,dr,0,TAU)}}
  g.fill();
  g.fillStyle=al?al.c[1]:'rgba(170,16,16,.8)';g.beginPath();
  for(let i=0;i<n;i++){const b=S[i];if(b.sc)continue;const x=ox+b.u*ex,y=b.v*ey,h=b.rx*rs*.5;g.moveTo(x+h*b.c,y+h*b.s);g.ellipse(x,y,h,b.r*rs*.5,b.ro,0,TAU)}
  g.fill()}
 if(!bio&&n>=DMG_N[3]){g.fillStyle='rgba(255,120,30,'+(.55+.35*Math.sin(G.t*9+(t.id|0)))+')';g.beginPath();   // braci che pulsano (solo meccanici, a vita molto bassa)
  for(let i=0;i<4;i++){const b=S[i],x=ox+b.u*ex,y=b.v*ey,r=1.35*rs;g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}   // raggio 1.35 (prima .9: +50%)
  g.fill()}}
// ===== scudo carico: UN solo disegno per tutti (giocatori, AI, élite, dirigibili, asteroide), lo stesso della cupola delle arene (domeImg in AGmapX.js) =====
// esagoni curvati verso il bordo, velo più denso ai margini, bordo chiaro e due riflessi che girano. L'immagine è pronta (SHDOME), qui un drawImage e due tratti.
// rx, ry: semiassi · al: opacità · lw: spessore del bordo · kd: 0 unità (celle grandi, si leggono anche da piccole) · 1 dirigibile · 2 asteroide · chi chiama ha già spostato l'origine al centro
const AST_SH_C='176,92,255',AST_SH_E='226,196,255';   // scudo dell'asteroide alieno: colore della cupola · colore del bordo e dei riflessi (r,g,b)
const SHDOME=new Map(),SHIELD_A=.8,SHIELD_A_AI=.6;   // opacità dello scudo: giocatori · AI (piena nell'attimo in cui assorbe un colpo)
const shUp=t=>!!(t.sh||(t.shs&&t.shs.some(v=>v<=0)));   // almeno uno scudo carico (t.sh: dato dalla rete)
function shieldDome(g,rx,ry,al,lw,kd,ph){const key=kd===1?'b'+Math.round(rx)+'x'+Math.round(ry):kd;let s=SHDOME.get(key);
 if(!s){s=kd===1?domeImg(rx,ry,2,13,2,1.3):kd===2?domeImg(256,256,2,26,1.5,2,AST_SH_C):domeImg(80,80,2,32,1.6,4.5);SHDOME.set(key,s)}
 const t=performance.now()/1000+(ph||0),a0=g.globalAlpha,a=a0*Math.min(1,al*(1+.12*Math.sin(t*1.7)));
 g.globalAlpha=a;g.drawImage(s,-rx,-ry,2*rx,2*ry);
 g.strokeStyle='rgba('+(kd===2?AST_SH_E:'190,247,255')+',.95)';g.lineWidth=lw;g.beginPath();g.ellipse(0,0,rx-lw/2,ry-lw/2,0,0,TAU);g.stroke();
 g.globalAlpha=a*.6;g.lineWidth=lw*2.6;const u=t*.9;g.beginPath();g.ellipse(0,0,rx-lw*1.3,ry-lw*1.3,0,u,u+.9);g.stroke();g.beginPath();g.ellipse(0,0,rx-lw*1.3,ry-lw*1.3,0,u+Math.PI,u+Math.PI+.9);g.stroke();
 g.globalAlpha=a0}
// scudo tondo: resta dritto anche se il disegno sotto è ruotato (la luce viene sempre dallo stesso lato)
function shieldRound(g,r,al,lw,kd,ph){const m=g.getTransform();g.save();g.rotate(-Math.atan2(m.b,m.a));shieldDome(g,r,r,al,lw,kd,ph);g.restore()}
// modello di Grunt: dal vivo, oppure al crepuscolo (dk) come immagine pronta; i modelli con parti che ondeggiano (capelli, mantelli, code) restano dal vivo con il solo filo luminoso
const GM_ANI=GRUNT_MODELS.map(f=>f.toString().includes('performance.now'));
const gmPic=mi=>!GM_ANI[GRUNT_MODELS[mi]?mi:0];
// luci dei modelli: visori, occhi, oblò e nuclei brillano come quelli dei nemici (un'immagine pronta per colore: duskGl) · [x, y, raggio, colore]
// colore 0 = quello del visore (fazione)
const VIS_LUCE=.38;   // luminosità dell'alone dei visori (0 = spento, .75 = piena)
const GM_GLOW=[[[5.5,-2.5,4,0],[5.5,2.5,4,0]],[[5.2,0,7,0]],[[4.8,0,7,0]],[[5,-2.1,4,0],[5,2.1,4,0]],[[6,-2.6,5,0],[6,2.6,5,0]],
 [[3,-3.2,5,0],[3,3.2,5,0]],[[4.6,0,7,0]],[[9.2,0,5.5,0]],[[5,0,7,0]],[[4,0,7,0]],
 [[5.5,0,7,0],[8,13,5,'0,255,204']],[[5,0,6,0]],[[3,0,7,0]],[[2.4,0,5.5,0]]];
function gmLights(g,i,c0){const L=GM_GLOW[i];if(!L)return;const o=g.globalCompositeOperation,a=g.globalAlpha;g.globalCompositeOperation='lighter';
 for(const q of L){const r=q[2]*1.6;g.globalAlpha=a*(q[3]?.75:VIS_LUCE);g.drawImage(duskGl(q[3]||visCol(c0)),q[0]-r,q[1]-r,2*r,2*r)}g.globalCompositeOperation=o;g.globalAlpha=a}
// ===== corpo del Grunt come IMMAGINE PRONTA (sempre, di giorno e al crepuscolo): il disegno vettoriale si fa una volta sola, poi a ogni fotogramma si copia l'immagine =====
// un'immagine per modello, colore, arma, crepuscolo (filo luminoso compreso) e ingrandimento reale sullo schermo (z: dalla trasformazione attiva, a passi di 0,5, da 1 a 4)
// parti che si muovono (capelli, mantello, falde, treccine, coda: gmA nei modelli) → l'immagine si divide in "sotto" (a) e "sopra" (b) e la parte mobile si disegna dal vivo in mezzo
// dal vivo restano anche le luci dei visori (gmLights, si sommano alla luce della scena) e il lampo dello sparo · la schermata di configurazione disegna ancora il modello intero (gmA fuori dalla preparazione = disegno normale)
const GMC=new Map(),GMC_MAX=160;let GMX=null;   // GMX: solo mentre si prepara un'immagine
function gmA(g,f){if(GMX){GMX(g,f);return}f(g)}
function gmSprite(i,c0,w,dk,z){const k=i+'|'+c0+'|'+w+'|'+dk+'|'+z;let s=GMC.get(k);
 if(s){GMC.delete(k);GMC.set(k,s);return s}   // in fondo alla coda: le meno usate escono per prime
 if(GMC.size>=GMC_MAX){let n=GMC_MAX>>2;for(const[q,v]of GMC){if(v.a)v.a.width=0;v.b.width=0;GMC.delete(q);if(--n<=0)break}}
 const px=Math.ceil(2*MSP_R*z),mk=()=>{const c=document.createElement('canvas');c.width=c.height=px;return c},b=mk(),g=b.getContext('2d');g.setTransform(z,0,0,z,MSP_R*z,MSP_R*z);
 s={a:null,b,f:null,lj:'miter',lc:'butt'};
 GMX=(gg,f)=>{const a=mk();a.getContext('2d').drawImage(b,0,0);gg.save();gg.setTransform(1,0,0,1,0,0);gg.clearRect(0,0,px,px);gg.restore();s.a=a;s.f=f;s.lj=gg.lineJoin;s.lc=gg.lineCap};   // quanto disegnato finora va "sotto", da qui in poi "sopra"
 const keep=ctx;ctx=g;GM_HD=1;GM_V=visCol(c0);try{GRUNT_MODELS[i](g,uCol(c0),0,w);if(dk)duskRim('rgb('+rgbOf(c0)+')')}finally{ctx=keep;GMX=null;GM_HD=0;GM_V=null}
 s.b=gmCrop(s.b,z);if(s.a)s.a=gmCrop(s.a,z);   // solo il rettangolo disegnato: meno pixel da copiare a ogni fotogramma
 GMC.set(k,s);return s}
// ritaglia l'immagine al rettangolo dei pixel non trasparenti (più un pixel di margine) · c.ox, c.oy, c.w, c.h: posizione e misura in unità del disegno
function gmCrop(c,z){const n=c.width,d=c.getContext('2d').getImageData(0,0,n,n).data;let x0=n,y0=n,x1=-1,y1=-1;
 for(let y=0;y<n;y++){const r=y*n*4;for(let x=0;x<n;x++)if(d[r+x*4+3]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
 if(x1<0){c.width=c.height=1;c.ox=c.oy=0;c.w=c.h=0;return c}
 x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);x1=Math.min(n-1,x1+1);y1=Math.min(n-1,y1+1);
 const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,-x0,-y0);c.width=0;
 o.ox=x0/z-MSP_R;o.oy=y0/z-MSP_R;o.w=o.width/z;o.h=o.height/z;return o}
function gruntDraw(mi,c0,fl,w,dk){const i=GRUNT_MODELS[mi]?mi:0,m=ctx.getTransform(),z=Math.min(4,Math.max(1,Math.ceil(Math.hypot(m.a,m.b)*2)/2)),s=gmSprite(i,c0,w|0,dk?1:0,z);
 const a=s.a,b=s.b;if(a&&a.w)ctx.drawImage(a,a.ox,a.oy,a.w,a.h);
 if(s.f){ctx.save();ctx.lineJoin=s.lj;ctx.lineCap=s.lc;s.f(ctx);ctx.restore()}   // parte che si muove
 if(b.w)ctx.drawImage(b,b.ox,b.oy,b.w,b.h);gmLights(ctx,i,c0);
 if(fl)wbFlash(ctx,w|0)}   // lampo di sparo: il cerchio bianco in punta all'arma
// gambe del Grunt in modalità Air (vista dall'alto, tese all'indietro): anca, coscia corazzata nel colore del Grunt, ginocchiera, stinco con pistone e prese d'aria, stivale con l'ugello del propulsore
// stesso ingombro delle due piastre di prima (x da -21 a -1, y da ±2 a ±11) · si gira con la direzione di moto, non col corpo
function airLegs(g,col){const K='#0d0f12',M='#2b2f36',M2='#3a4049',dk=shade(col,-.3);
 for(const s of[-1,1]){const c=s*6.5,P=(pts)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],c+q[1]*s):g.moveTo(q[0],c+q[1]*s));g.closePath()};
  g.lineJoin='round';
  P([[-17,-4.2],[-21.4,-3.4],[-22.4,0],[-21.4,3.4],[-17,4.4]]);g.fillStyle='#1f2227';g.fill();g.strokeStyle=K;g.lineWidth=.8;g.stroke();   // stivale
  g.fillStyle='#111';g.beginPath();g.ellipse(-22,c,.9,2.9,0,0,TAU);g.fill();g.fillStyle='#4a5058';g.beginPath();g.ellipse(-21.8,c,.5,2,0,0,TAU);g.fill();   // ugello sotto la suola
  for(const y of[-2.4,0,2.4])mLine(g,-20.6,c+y,-18,c+y,'rgba(255,255,255,.12)',.4);   // suola zigrinata
  P([[-11.6,-3.6],[-17.6,-4.4],[-17.6,4.4],[-11.6,3.8]]);g.fillStyle=M;g.fill();g.stroke();   // stinco
  mLine(g,-12.4,c+s*2.6,-16.8,c+s*3.2,'#8a929c',.5);mLine(g,-12.4,c+s*2.6,-14.4,c+s*2.85,'#14161a',.9);   // pistone
  for(let x=-15.8;x<-12.6;x+=1.1)mLine(g,x,c-s*2.8,x,c-s*.6,'rgba(0,0,0,.6)',.45);   // prese d'aria
  P([[-2,-4.6],[-10.6,-4.4],[-11.8,0],[-10.6,4.6],[-2,4.6]]);g.fillStyle=dk;g.fill();g.stroke();   // coscia
  P([[-3,-3.6],[-9.6,-3.4],[-10.4,-.6],[-3,-.4]]);g.fillStyle=col;g.fill();g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=.45;g.stroke();   // piastra della coscia nel colore del Grunt
  mLine(g,-3.4,c-s*3,-9,c-s*2.9,'rgba(255,255,255,.35)',.45);
  for(const x of[-4,-9])hdRiv(g,x,c+s*2.6,.45);
  g.fillStyle=M2;g.beginPath();g.ellipse(-11.6,c,2.6,3.4,0,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=.7;g.stroke();   // ginocchiera
  g.fillStyle=col;g.beginPath();g.ellipse(-11.9,c,1.4,2.2,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(-12.3,c-s*.8,.5,.8,0,0,TAU);g.fill();
  g.fillStyle=M;g.beginPath();g.arc(-2,c,2.6,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=.7;g.stroke();fC(g,-2,c,1,'#8a929c');fC(g,-2.3,c-.3,.35,'rgba(255,255,255,.6)')}}   // anca
function mech(p,off,shadow){
 if(p.vid>=0){if(!p.pas)vehDrawPl(p,off,shadow);return}   // a bordo di un veicolo: si disegna il mezzo al posto del mech (il passeggero non si disegna: è dentro)
 if(!shadow&&!p.stl&&duskDraw())duskUnit(p.x,p.y,17*US,gmPic(p.mi|0)?null:COLS[p.ci||0][0],p.fl,p.fa);
 ctx.save();if(p.stl)ctx.globalAlpha*=STL_A;ctx.translate(p.x+off*US,p.y+off*1.3*US);ctx.scale(US,US);/* prova di scala */const c0=COLS[p.ci||0][0],dk=!shadow&&!p.stl&&duskDraw(),mi=p.mi|0;
 if(p.air){
  if(shadow){ctx.rotate(p.h);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(0,0,10,16,0,0,TAU);ctx.rect(-13,-8,7,16);ctx.arc(0,0,8,0,TAU);ctx.rect(-21,-11,20,9);ctx.rect(-21,2,20,9);ctx.fill()}
  else{
   // propulsori Air: orientati nella direzione di moto (p.h) e NON ruotano col corpo
   ctx.save();ctx.rotate(p.h);const lc=uCol(c0);enSpr('L'+lc,26,US,g=>airLegs(g,lc));   // gambe in volo (immagine pronta)
   if(p===P&&(typeof KB!=='undefined'&&KB.up)){const rgb=rgbOf(lc),tn=performance.now();for(const y of[-6.5,6.5]){ctx.save();ctx.translate(-22.4,y);ctx.rotate(Math.PI/2);dsFlame(ctx,0,0,4.6,9,rgb,tn,y>0?2:1);ctx.restore()}}   // spinta: getti al plasma dagli stivali
   ctx.restore();
   // corpo del modello verso la mira (uguale per tutti i modelli, incluso il modello 0)
   ctx.save();ctx.rotate(p.fa);gruntDraw(mi,c0,p.fl>0,p.w,dk);dmgOn(ctx,p,1,-1,8,11,1.25);ctx.restore()}}
 else{if(p.mnt&&!shadow)natMountDraw(p);   // a cavallo: l'animale sotto il Grunt (AGnature.js)
  ctx.rotate(p.fa);
  const GS=MECH_SCALE;
  if(shadow){ctx.save();ctx.scale(GS,GS);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(0,0,10,16,0,0,TAU);ctx.rect(-13,-8,7,16);ctx.arc(0,0,8,0,TAU);ctx.rect(4,-3,24,6);ctx.fill();ctx.restore()}
  else{ctx.save();ctx.scale(GS,GS);gruntDraw(mi,c0,p.fl>0,p.w,dk);dmgOn(ctx,p,1,-1,8,11,1.25);ctx.restore()}}
 if(!shadow&&p.shs&&p.shs.some(t=>t<=0)){shieldRound(ctx,p.air?24:22*MECH_SCALE,p.sg>0?1:SHIELD_A,1.3,0,0)}
 ctx.restore()}
// mech incapacitato: grigio, con croce rossa e un anello come quello del reload (grigio + arco giallo) che si riempie mentre un alleato lo rialza
function downedFx(q){
 ctx.save();ctx.globalAlpha=.45;mech(q,0,false);ctx.restore();
 ctx.save();ctx.translate(q.x,q.y);
 ctx.scale(MECH_SCALE,MECH_SCALE);   // coerente col mech Grunt ridotto
 ctx.strokeStyle='#ff5a4a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-11,-11);ctx.lineTo(11,11);ctx.moveTo(11,-11);ctx.lineTo(-11,11);ctx.stroke();
 ctx.lineWidth=5;ctx.strokeStyle='#5a5a5a';ctx.beginPath();ctx.arc(0,0,30,0,TAU);ctx.stroke();
 const f=clamp(q.rv||0,0,1);if(f>0){ctx.strokeStyle='#ffc400';ctx.beginPath();ctx.arc(0,0,30,-Math.PI/2,-Math.PI/2+f*TAU);ctx.stroke()}
 ctx.restore();if(q!==P)nameTag(q)}
function nameTag(q){if(pFoe(q)&&q.stl)return;if(q.vid>=0&&q.pas)return;   // passeggero: è dentro il mezzo, si vede solo il nome di chi guida   // deathmatch: lo stealth attivo nasconde anche il nome
 ctx.save();ctx.font='bold 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(q.name,q.x,q.y-28);ctx.fillStyle=G.vs&&pFoe(q)?'#ff4a4a':COLS[q.ci||0][0];ctx.fillText(q.name,q.x,q.y-28);ctx.restore()}
// ===== nemici: stesse forme di prima; l'orientamento del mech coincide con la direzione di tiro =====

// Missile aria-superficie visto dall'alto, rivolto verso +x, CENTRATO sull'origine
// (metà corpo davanti, metà dietro rispetto al centro di rotazione della torretta).
// w = larghezza (px), l = lunghezza totale (px), col = colore del corpo.
function drawRocket(w,l,col){
 const hw=w/2, hl=l/2, tipStart=hl*0.55;                 // tipStart = dove finisce il corpo e inizia il cono
 // corpo cilindrico
 ctx.fillStyle=col||'#cfd3d8'; ctx.strokeStyle='#111'; ctx.lineWidth=.9;
 ctx.beginPath(); ctx.roundRect(-hl,-hw,tipStart+hl,hw*2,hw*.85); ctx.fill(); ctx.stroke();
 // punta a cono (rossa)
 ctx.fillStyle='#d32f2f';
 ctx.beginPath(); ctx.moveTo(tipStart,-hw); ctx.lineTo(hl,0); ctx.lineTo(tipStart,hw); ctx.closePath();
 ctx.fill(); ctx.stroke();
 // alette posteriori (due per lato, in vista top-down)
 ctx.fillStyle='#4a4a4a';
 ctx.beginPath(); ctx.moveTo(-hl,-hw); ctx.lineTo(-hl+4,-hw-2.5); ctx.lineTo(-hl+4,hw+2.5); ctx.lineTo(-hl,hw); ctx.closePath();
 ctx.fill(); ctx.stroke();
 // ugello posteriore
 ctx.fillStyle='#111'; ctx.beginPath(); ctx.arc(-hl+2,0,hw*.6,0,TAU); ctx.fill();
}

// ===== NEMICI: uniforme della fazione =====
// Stesso disegno in ogni ambiente. Base di metallo scuro, colore della fazione solo come accento (spallacci, fasce, alette), stemma della fazione,
// visori che brillano: rossi per i nemici, ciano per gli alleati dell'AI (t.sec). Forme smussate, come i pannelli dell'interfaccia.
// PRESTAZIONI: ogni corpo è un'immagine pronta (una per tipo, arma, colore, corazza, ingrandimento, crepuscolo), creata alla prima richiesta:
// in gioco costa 1 drawImage (2 per carro, torretta e blindato: scafo e torretta ruotano da soli). Danni, vampe e cingoli restano dal vivo, sopra.
// Niente in rete: tutto si ricava da campi che ogni client ha già (tipo, arma, corazza, colore della fazione).
const ENS=new Map(),ENS_MAX=140;
function enSpr(key,R,s,f){const dk=duskDraw(),z=Math.min(4,Math.max(1,Math.ceil(s*zoom*(cv.width/W)*2)/2)),k=key+'|'+z+(dk?'d':'');let c=ENS.get(k);
 if(!c){if(ENS.size>=ENS_MAX){let n=ENS_MAX>>2;for(const[q,v]of ENS){v.width=0;ENS.delete(q);if(--n<=0)break}}   // pieno: via le più vecchie (un quarto)
  c=document.createElement('canvas');c.width=c.height=Math.ceil(2*R*z);const g=c.getContext('2d'),keep=ctx;g.setTransform(z,0,0,z,R*z,R*z);g.lineJoin='round';
  ctx=g;try{f(g)}finally{ctx=keep}ENS.set(k,c)}
 ctx.drawImage(c,-R,-R,2*R,2*R)}
const enSh=(c,k)=>'#'+mixc(hex(c),k<0?[0,0,0]:[255,255,255],Math.abs(k)).map(v=>hex2(Math.round(v))).join('');   // come shade(), ma restituisce sempre #rrggbb (si può schiarire di nuovo)
const EN_M=['#0d0f12','#262a31','#3a4049','#5d6571'],EN_MD=['#0b0d11','#323a47','#4b5566','#8190a8'];   // contorno, ombra, metallo, spigolo · al crepuscolo più chiaro e freddo (luce di luna): si stacca dal terreno scuro
const EN_STEEL='#9099a4',EN_GOLD='#c9a227',EN_EYE='255,44,44',AL_EYE='80,225,255';
// alone luminoso dentro l'immagine (visori, sensori, motori)
function enGlow(g,x,y,r,rgb,a){const o=g.globalCompositeOperation,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba('+rgb+','+a+')');q.addColorStop(1,'rgba('+rgb+',0)');
 g.globalCompositeOperation='lighter';g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.globalCompositeOperation=o}
// occhio o visore: forma piena nel colore della luce + alone · al: 0 nemico (rosso), 1 alleato (ciano), oppure 'r,g,b' (Grunt dei giocatori)
function enEye(g,pts,al){const e=typeof al==='string'?al:al?AL_EYE:EN_EYE;mPoly(g,pts,'rgb('+e+')');let x=0,y=0;for(const p of pts){x+=p[0];y+=p[1]}x/=pts.length;y/=pts.length;enGlow(g,x,y,7,e,.5)}
// stemma: nemici = esagono scuro con doppia freccia in avanti · alleati = cerchio con barra
function enMark(g,x,y,s,ac,al){g.save();g.translate(x,y);g.lineWidth=s*.2;
 if(al===2){g.fillStyle='#0b0d10';g.beginPath();g.arc(0,0,s,0,TAU);g.fill();g.strokeStyle='#e8ecef';g.stroke();g.fillStyle='#e8ecef';g.beginPath();   // mezzi dei giocatori: piccolo logo militare (stella bianca nel tondo)
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?s*.32:s*.78;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.restore();return}
 if(al){g.fillStyle='#0b0d10';g.beginPath();g.arc(0,0,s,0,TAU);g.fill();g.strokeStyle=ac;g.stroke();g.fillStyle=ac;g.fillRect(-s*.55,-s*.18,s*1.1,s*.36);g.restore();return}
 g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(Math.cos(a)*s,Math.sin(a)*s)}g.closePath();g.fillStyle='#0b0d10';g.fill();g.strokeStyle=ac;g.stroke();
 g.fillStyle=ac;g.beginPath();g.moveTo(-s*.6,-s*.48);g.lineTo(0,0);g.lineTo(-s*.6,s*.48);g.lineTo(-s*.3,0);g.closePath();
 g.moveTo(-s*.05,-s*.48);g.lineTo(s*.55,0);g.lineTo(-s*.05,s*.48);g.lineTo(s*.25,0);g.closePath();g.fill();g.restore()}
// piastra smussata con rilievo: contorno scuro, faccia, faccia interna più chiara (luce che non dipende dalla rotazione)
function enPlate(g,P,M,col,k){mPoly(g,P,col,M[0],1.1);if(k){let x=0,y=0;for(const p of P){x+=p[0];y+=p[1]}x/=P.length;y/=P.length;mPoly(g,P.map(p=>[x+(p[0]-x)*k,y+(p[1]-y)*k]),enSh(col,.14))}}
const enMir=P=>P.map(p=>[p[0],-p[1]]);
// CORAZZA (t.ar > 0): piastre gialle a strisce nere, ben visibili e sempre dello stesso colore su ogni unità (giallo = corazza, come il vecchio anello)
const EN_HAZ='#f2c230';
function enHaz(g,P,M){mPoly(g,P,EN_HAZ);g.save();g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip();
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
 g.strokeStyle='#16171b';g.lineWidth=1.5;g.beginPath();for(let k=x0-(y1-y0);k<x1;k+=4.2){g.moveTo(k,y1);g.lineTo(k+(y1-y0),y0)}g.stroke();g.restore();
 mPoly(g,P,null,M[0],1.2)}
function enRivets(g,P,c){g.fillStyle=c||'rgba(255,255,255,.45)';for(const p of P)g.fillRect(p[0]-.5,p[1]-.5,1,1)}

// --- fante (Mech): il disegno originale, con lo scudo giallo quando è corazzato · EN_TORSO serve all'élite ---
const EN_TORSO=[[9,-7],[9,7],[4,13],[-8,13],[-12,9],[-12,-9],[-8,-13],[4,-13]],EN_PAD=[[-7,-10],[6,-10],[8,-13.5],[5,-17],[-5,-17],[-8,-13.5]];
function enHead(g,M,x,r,al,visor){mPoly(g,[0,1,2,3,4,5].map(i=>{const a=i*Math.PI/3+Math.PI/6;return[x+Math.cos(a)*r,Math.sin(a)*r]}),M[1],M[0],1.1);
 mPoly(g,[0,1,2,3,4,5].map(i=>{const a=i*Math.PI/3+Math.PI/6;return[x-.6+Math.cos(a)*r*.6,Math.sin(a)*r*.6]}),M[2]);enEye(g,visor,al)}
const EN_SHIELD=[[6,-21.5],[19.5,-16],[19.5,-2],[9,-2],[9,-8.9],[2,-11.8]];   // scudo antisommossa (mech nemico e wingman): due lastre dritte con un solo angolo, spesse 10,5 (prima 3,5: +200% verso l'interno)
function enMech(g,ac,w,ar,al){GM_HD=1;try{GRUNT_MODELS[0](g,ac,0,w);if(duskDraw())duskRim('rgb('+rgbOf(ac)+')')}finally{GM_HD=0}   // stesso disegno del Grunt Assault (si aggiorna con lui), nel colore del nemico   // disegno originale del mech nemico (mechBody, qui sotto)
 if(ar)enHaz(g,EN_SHIELD,enM())}   // corazza: scudo antisommossa giallo sul braccio sinistro, davanti al corpo
// disegno originale del mech nemico (in coordinate del modello, prua verso +x) · disegna su ctx: dentro enSpr ctx è l'immagine pronta
function mechBody(col,fl,tw){
  // 1. Gruppo braccia e arma (segue l'arma effettiva del Mech)
  gunArms(ctx,col,fl,tw);
  ctx.fillStyle=col;ctx.strokeStyle='#000';ctx.lineWidth=1;
  ctx.beginPath();ctx.ellipse(7,-8,7,4,.3,0,TAU);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.ellipse(10,9,7,4,-.3,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='#1d1d1d';ctx.strokeStyle='#aaa';ctx.lineWidth=.8;
  ctx.beginPath();ctx.arc(12,-5,3,0,TAU);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(15,6,3,0,TAU);ctx.fill();ctx.stroke();
  if(fl){ctx.fillStyle='#fff';circle(30,0,5)}
  // 2. Torso, zaino posteriore e nuovi spallacci a ±9px
  ctx.fillStyle='#333';ctx.strokeStyle='#111';ctx.lineWidth=1;
  ctx.beginPath();ctx.rect(-13,-6,6,14);ctx.fill();ctx.stroke();
  ctx.fillStyle=col;ctx.strokeStyle='#000';ctx.beginPath();ctx.ellipse(-2,0,8,15,0,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle=col;ctx.strokeStyle='#111';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(0,-9,7,Math.PI,TAU);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(0,9,7,0,Math.PI);ctx.closePath();ctx.fill();ctx.stroke();
  // 3. Casco tattico (verde militare scuro con doppi sensori rossi)
  ctx.fillStyle='#434d43';ctx.beginPath();ctx.arc(0,0,7.5,0,TAU);ctx.fill();ctx.strokeStyle='#1c241c';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#ff2222';circle(5.5,-2.5,1.2);circle(5.5,2.5,1.2);}
// --- swordman: il disegno originale (swdBody, qui sotto) · con la corazza: spallacci e pettorale gialli · spada a riposo dentro l'immagine ---
function enSwd(g,ac,sw,ar,al){swdBody(ac);
 if(ar){const M=enM(),half=s=>{const P=[];for(let i=0;i<=8;i++){const a=Math.PI*i/8;P.push([Math.cos(a)*8.2,s*(9+Math.sin(a)*8.2)])}return P};
  enHaz(g,half(-1),M);enHaz(g,half(1),M);enHaz(g,[[4,-6.5],[9.5,-4.5],[9.5,4.5],[4,6.5]],M)}   // corazza: spallacci (sopra quelli del disegno) e pettorale gialli
 if(!sw){g.save();g.translate(15,6);g.rotate(2.78);g.scale(.68,.85);g.translate(-11,0);drawBlade(g);g.restore()}}   // spada a riposo: dalla mano destra, sopra lo spallaccio destro, verso il retro (durante il fendente la disegna drawSlash)
// swordman: lo stesso corpo del Grunt Assault (si aggiorna con lui) senza l'arma principale, con la mitraglietta nella mano sinistra e la cresta rossa sul casco (disegna su ctx: dentro enSpr ctx è l'immagine pronta)
function swdBody(col){const g=ctx,K='#000';
 // mitraglietta nella mano libera (sinistra, centrata su y=-5): castello, caricatore laterale, canna con il manicotto forato, bocca, mirino
 mRect(g,13.2,-10,2.2,3.4,'#1a1c20',K,.5);g.fillStyle='#b8862e';g.fillRect(13.6,-9.6,1.4,.6);   // caricatore
 mRect(g,9,-7.2,9.4,4.4,'#2a2e34',K,.6);mLine(g,9.6,-6.7,17.8,-6.7,'rgba(255,255,255,.18)',.4);g.fillStyle='#0c0d0f';g.fillRect(11,-5.6,3,1.2);   // castello con la finestra d'espulsione
 mRect(g,18.4,-6.2,6.4,2.4,'#1d2024',K,.5);for(let x=19.2;x<24.4;x+=1.3){g.fillStyle='#050505';g.fillRect(x,-5.4,.7,.8)}   // manicotto forato
 mRect(g,24.8,-5.6,1.4,1.2,'#3a3f46',K,.35);mRect(g,15.4,-8,1.6,.9,'#3a3f46',K,.3);   // bocca e mirino
 const h=GM_HD;GM_HD=1;try{GRUNT_MODELS[0](g,col,0,W_NONE)}finally{GM_HD=h}   // corpo dell'Assault, senza arma (le mani restano chiuse)
 // cresta rossa a segmenti sul casco, dalla nuca alla visiera
 mPoly(g,[[-8.2,-1.4],[2.2,-1.7],[3.4,0],[2.2,1.7],[-8.2,1.4],[-9,0]],'#d9381e','#4a0e08',.6);
 for(const x of[-5.6,-2.8,0])mLine(g,x,-1.5,x,1.5,'rgba(0,0,0,.45)',.4);mLine(g,-7.6,-.7,2,-.9,'rgba(255,255,255,.4)',.4);
 if(duskDraw())duskRim('rgb('+rgbOf(col)+')')}
// --- élite: grande, spalle massicce, mantello col colore della fazione, finiture d'oro, visore a T ---
function enElite(g,ac,al){const M=enM(),dk=duskDraw()?'#b8bfca':'#eceef0';   // mantello sempre bianco (al crepuscolo grigio chiaro freddo, come la luce di luna)
 enPlate(g,[[-6,-14],[-6,14],[-14,17],[-22,11],[-25,0],[-22,-11],[-14,-17]],M,dk);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.beginPath();g.moveTo(-10,-10);g.lineTo(-21,-5);g.moveTo(-10,10);g.lineTo(-21,5);g.moveTo(-11,0);g.lineTo(-23,0);g.stroke();   // mantello con le pieghe
 enMark(g,-17,0,4.2,EN_GOLD,al);
 mPoly(g,[[4,-3.5],[30,-3.5],[33,-2],[33,2],[30,3.5],[4,3.5]],'#14161a',M[0],1);mPoly(g,[[8,-5],[22,-5],[22,5],[8,5]],enSh(ac,-.25),M[0],1);g.fillStyle='#000';g.fillRect(29,-2.5,4,1.4);g.fillRect(29,1.1,4,1.4);   // arma pesante
 enPlate(g,[[1,-14],[9,-14],[16,-8],[14,-4],[6,-7],[0,-9]],M,M[2]);enPlate(g,[[2,14],[10,14],[18,9],[16,5],[7,7],[1,9]],M,M[2]);
 enPlate(g,EN_TORSO.map(p=>[p[0]*1.12,p[1]*1.12]),M,ac,.66);   // busto nel colore della fazione
 enHaz(g,[[6,-5],[6,5],[2,7.5],[-6,7.5],[-8,4],[-8,-4],[-6,-7.5],[2,-7.5]],M);   // è sempre corazzata: pettorale giallo
 for(const s of[-1,1]){const P=[[-9,11],[8,11],[11,15],[7,21],[-7,21],[-11,15]].map(p=>[p[0],p[1]*s]);enPlate(g,P,M,ac,.55);g.strokeStyle=EN_GOLD;g.lineWidth=1.1;g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0]*.85,p[1]*.86+s*1.4):g.moveTo(p[0]*.85,p[1]*.86+s*1.4));g.closePath();g.stroke()}   // spallacci massicci con finitura d'oro
 g.strokeStyle=M[3];g.lineWidth=1;g.beginPath();g.moveTo(-4,-3);g.lineTo(-13,-6.5);g.moveTo(-4,3);g.lineTo(-13,6.5);g.stroke();g.fillStyle='rgb('+(al?AL_EYE:EN_EYE)+')';g.fillRect(-14,-7.5,2,2);g.fillRect(-14,5.5,2,2);   // antenne
 enHead(g,M,0,7.2,al,[[3.5,-5],[5.6,-5],[5.6,5],[3.5,5]]);enEye(g,[[2,-1.1],[6.5,-1.1],[6.5,1.1],[2,1.1]],al)}
// --- cecchino: snello e agile, niente mantello · spalle strette, arti sottili, casco aderente con una sola lente, fucile lunghissimo tenuto a braccia tese ---
function enSnip(g,ac,ar,al){const M=enM();
 mPoly(g,[[-2,-1.4],[46,-1.4],[46,1.4],[-2,1.4]],'#14161a',M[0],.8);mPoly(g,[[44,-3.2],[53,-3.2],[53,3.2],[44,3.2]],M[1],M[0],1);g.fillStyle='#000';g.fillRect(46.5,-2.3,1.8,4.6);g.fillRect(50,-2.3,1.8,4.6);   // canna e freno di bocca
 mPoly(g,[[3,-2.6],[19,-2.6],[19,2.6],[3,2.6]],M[1],M[0],1);mPoly(g,[[-5,-2],[3,-2.6],[3,2.6],[-5,2]],M[2],M[0],.8);   // otturatore e calcio
 mPoly(g,[[8,-5.6],[20,-5.6],[20,-3],[8,-3]],M[2],M[0],.8);enEye(g,[[20,-5.6],[21.6,-5.2],[21.6,-3.4],[20,-3]],al);   // mirino con la lente che brilla
 enPlate(g,[[0,-8],[4,-8.5],[13,-3.6],[12,-1.6],[4,-5],[0,-5]],M,ac);enPlate(g,[[0,8],[4,8.5],[9,3.2],[8,1],[3,4.6],[0,5]],M,ac);   // braccia sottili, tese sul fucile, nel colore della fazione
 mPoly(g,[[-10,-4],[-14,-3.5],[-14,3.5],[-10,4]],M[1],M[0],1);g.strokeStyle=M[3];g.lineWidth=.9;g.beginPath();g.moveTo(-12,-3.5);g.lineTo(-17,-8.5);g.stroke();g.fillStyle='rgb('+(al?AL_EYE:EN_EYE)+')';g.fillRect(-18,-9.5,2,2);   // zainetto con antenna
 enPlate(g,[[5,-4.5],[5,4.5],[2,7],[-5,7],[-8,4.5],[-8,-4.5],[-5,-7],[2,-7]],M,ac,.62);   // busto stretto nel colore della fazione
 const PL=[[-5,-6.5],[2,-6.5],[3.5,-9],[1.5,-10.5],[-4,-10.5],[-6,-9]];
 if(ar){enHaz(g,[[5,-4],[5,4],[1.5,6],[-4,6],[-6,3],[-6,-3],[-4,-6],[1.5,-6]],M);enHaz(g,PL.map(p=>[p[0]*1.2,p[1]*1.15]),M);enHaz(g,enMir(PL).map(p=>[p[0]*1.2,p[1]*1.15]),M)}   // corazza: pettorale e spallacci gialli
 else{const sd=enSh(ac,-.3);enPlate(g,PL,M,sd);enPlate(g,enMir(PL),M,sd);enMark(g,-4,0,2.4,ac,al)}   // spallacci leggeri, un po' più scuri del busto
 enHead(g,M,1,4.8,al,[[3.6,-1.4],[5.6,-1],[5.6,1],[3.6,1.4]])}
// --- torretta: base fissa (non ruota) e testa che ruota ---
function enTurBase(g,ac,ar,al){const M=enM(),oct=r=>[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4+Math.PI/8;return[Math.cos(a)*r,Math.sin(a)*r]});
 enPlate(g,oct(26),M,M[1]);
 for(let i=0;i<8;i++){const a0=i*Math.PI/4+Math.PI/8,a1=a0+Math.PI/4,P=[[Math.cos(a0)*25,Math.sin(a0)*25],[Math.cos(a1)*25,Math.sin(a1)*25],[Math.cos(a1)*20,Math.sin(a1)*20],[Math.cos(a0)*20,Math.sin(a0)*20]];mPoly(g,P,i%2?ac:'#14161a')}   // anello a strisce di pericolo nel colore della fazione
 if(ar)for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,c=Math.cos(a),s=Math.sin(a),q=(u,v)=>[c*u-s*v,s*u+c*v];enHaz(g,[q(22,-8),q(30,-6),q(30,6),q(22,8)],M)}   // corazza: placche gialle sporgenti
 enPlate(g,oct(19),M,M[2],.7);enRivets(g,oct(16.5))}
function enTurHead(g,ac,al){const M=enM();
 for(const y of[-7.5,7.5]){mPoly(g,[[8,y-2.5],[34,y-2.5],[34,y+2.5],[8,y+2.5]],'#14161a',M[0],1);mPoly(g,[[29,y-3.2],[35,y-3.2],[35,y+3.2],[29,y+3.2]],M[1],M[0],.8)}   // canne gemelle
 const H=[[12,-8],[14,0],[12,8],[2,13],[-9,11],[-13,0],[-9,-11],[2,-13]];enPlate(g,H,M,ac,.66);   // tutta la testa nel colore della fazione
 const fd=enSh(ac,-.4);mPoly(g,[[-9,-11],[2,-13],[3,-10],[-7,-8.5]],fd);mPoly(g,enMir([[-9,-11],[2,-13],[3,-10],[-7,-8.5]]),fd);   // fasce più scure
 enMark(g,-6,0,3.4,ac,al);enEye(g,[[9,-2.2],[12.5,-1.5],[12.5,1.5],[9,2.2]],al)}
// --- carro pesante: scafo (con i cingoli; le maglie che scorrono si disegnano dal vivo) e torretta, cannone (tv 0) o lanciarazzi (tv 1) ---
function enTankHull(g,ac,ar,al){const M=enM();
 {const h=GM_HD;GM_HD=0;try{exTracks(g,M)}finally{GM_HD=h}}   // cingoli: lo stesso disegno dell'escavatore (senza il riflesso metallico dei dettagli: scuri e opachi come i suoi)
 const H=[[24,-14],[27,-10],[27,10],[24,14],[-24,14],[-27,11],[-27,-11],[-24,-14]];enPlate(g,H,M,ac,.82);   // scafo centrale nel colore della fazione
 mPoly(g,[[17,-12],[24,-12],[26,-9],[26,9],[24,12],[17,12]],enSh(ac,.2));   // piastra frontale
 const FM=[[19,6],[23,6],[21,12],[17,12]];mPoly(g,FM,enSh(ac,-.4));mPoly(g,enMir(FM),enSh(ac,-.4));   // fasce sul muso, più scure: quella di sinistra a specchio di quella di destra
 g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;g.beginPath();for(let y=-9;y<=9;y+=3){g.moveTo(-25,y);g.lineTo(-19,y)}g.stroke();   // griglia del motore
 if(ar){enHaz(g,[[26,-13.5],[31,-13],[33,-7],[33,7],[31,13],[26,13.5]],M);enHaz(g,[[-26,-9],[-31,-8],[-32.5,-4],[-32.5,4],[-31,8],[-26,9]],M)}   // corazza: un grande blocco giallo sul muso e uno sul retro
 enMark(g,-21.5,0,3.2,ac,al);g.fillStyle='rgb('+EN_EYE+')';g.fillRect(25.5,-11,1.6,2.4);g.fillRect(25.5,8.6,1.6,2.4);enGlow(g,26,-10,5,EN_EYE,.5);enGlow(g,26,10,5,EN_EYE,.5)}   // fari rossi
function enTankTur(g,ac,tv,al){const M=enM();
 if(!tv){mPoly(g,[[10,-4.5],[41,-4.5],[41,4.5],[10,4.5]],'#14161a',M[0],1);mPoly(g,[[39,-6],[48,-6],[48,6],[39,6]],M[1],M[0],1);g.fillStyle='#000';g.fillRect(41.5,-4,2,8);g.fillRect(45,-4,2,8)}
 const T=[[12,-9],[15,-4],[15,4],[12,9],[2,14],[-10,13],[-15,7],[-15,-7],[-10,-13],[2,-14]];enPlate(g,T,M,M[2],.7);   // torretta di metallo (colore originale)
 mPoly(g,[[-15,-7],[-10,-13],[-7,-12],[-11.5,-6]],ac);mPoly(g,enMir([[-15,-7],[-10,-13],[-7,-12],[-11.5,-6]]),ac);   // fasce della fazione
 g.fillStyle=M[1];g.strokeStyle=M[3];g.lineWidth=.8;g.beginPath();g.arc(-4,-3,4.6,0,TAU);g.fill();g.stroke();   // botola del capocarro
 if(tv){g.save();g.translate(0,-7);drawRocket(6,30,'#c3c8cf');g.restore();g.save();g.translate(0,7);drawRocket(6,30,'#c3c8cf');g.restore()}   // lanciarazzi sopra la torretta
 enEye(g,tv?[[9,-1.6],[12.5,-1.1],[12.5,1.1],[9,1.6]]:[[9,-7.5],[12,-6.2],[12,-4],[9,-4.6]],al)}   // lanciarazzi: luce al centro (di lato si confondeva con le punte rosse dei razzi)
// --- blindato (APC): lo stesso blindato delle strade, nell'uniforme della fazione ---
function enApcHull(g,ac,ar,al){const M=enM();
 CIV_WH(g,[-18,-2,16],22);
 if(ar)for(const s of[-1,1])for(let x=-22;x<16;x+=9.5)enHaz(g,[[x,s*10],[x+8.5,s*10],[x+8.5,s*15],[x,s*15]],M);   // corazza: blocchi gialli sui fianchi (sopra le ruote)
 mPoly(g,[[26,-7],[26,7],[22,11],[-23,11],[-26,8],[-26,-8],[-23,-11],[22,-11]],M[2],M[0],1.2);   // scafo di metallo
 mPoly(g,[[2,-11],[22,-11],[26,-7],[26,7],[22,11],[2,11]],ac,M[0],1);   // metà anteriore nel colore della fazione: il retro resta di metallo
 mPoly(g,[[14,-9],[22,-9],[24,-6],[24,6],[22,9],[14,9]],enSh(ac,.22));g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-22,-8,22,16);
 g.fillStyle=ac;g.fillRect(-24,-11,26,2.4);g.fillRect(-24,8.6,26,2.4);   // fasce della fazione sui fianchi del retro
 enMark(g,-15,0,3.4,ac,al);g.fillStyle='rgb('+EN_EYE+')';g.fillRect(24.5,-9,1.5,2.2);g.fillRect(24.5,6.8,1.5,2.2);enGlow(g,25,-8,4.5,EN_EYE,.5);enGlow(g,25,8,4.5,EN_EYE,.5)}
// --- jet e kamikaze ---
function enJet(g,ac,ar,al){const M=enM(),B=[[22,0],[6,-8],[-14,-26],[-8,0],[-14,26],[6,8]];
 enPlate(g,B,M,ac);   // ali nel colore della fazione
 enPlate(g,[[22,0],[8,-5],[-12,-5],[-12,5],[8,5]],M,M[2],.6);   // fusoliera centrale di metallo
 for(const s of[-1,1]){mPoly(g,[[-14,s*26],[-10,s*18],[-7,s*19],[-11,s*25]],enSh(ac,-.4));mPoly(g,[[5,s*7],[-4,s*12],[-5,s*9],[2,s*5.5]],enSh(ac,.2))}   // alette della fazione e bordo d'attacco
 if(ar){enHaz(g,[[22,0],[13,-4.2],[10,0],[13,4.2]],M);for(const s of[-1,1])enHaz(g,[[2,s*7.5],[-5,s*12],[-9,s*16],[-11,s*13],[-4,s*7.5]],M)}   // corazza: muso e ali gialli
 enPlate(g,[[-4,-5],[-12,-5],[-13,-2],[-13,2],[-12,5],[-4,5]],M,M[1]);enGlow(g,-13,-3,5,'255,150,60',.6);enGlow(g,-13,3,5,'255,150,60',.6);   // motori
 enMark(g,-6,-13,3,ac,al);
 enEye(g,[[4,-2.6],[11,-1.2],[11,1.2],[4,2.6]],al)}   // cabina che brilla
function enKami(g,ac,ar,al){const M=enM();
 enPlate(g,[[8,0],[-12,-14],[-8,0],[-12,14]],M,M[1]);
 enPlate(g,[[20,0],[-6,-10],[-2,0],[-6,10]],M,ac);const fd=enSh(ac,-.4);mPoly(g,[[-6,-10],[-2,-6],[0,-7],[-3,-9.5]],fd);mPoly(g,enMir([[-6,-10],[-2,-6],[0,-7],[-3,-9.5]]),fd);   // corpo nel colore della fazione, alette più scure
 if(ar)enHaz(g,[[20,0],[9,-5],[6,0],[9,5]],M);   // corazza: muso giallo
g.fillStyle='#14161a';g.beginPath();g.arc(-2,0,5.2,0,TAU);g.fill();enGlow(g,-12,0,5,'255,150,60',.55)}   // alloggio del nucleo (il nucleo che pulsa è dal vivo)
const enM=()=>duskDraw()?EN_MD:EN_M;
// ===== dettagli in più dei nemici: si aggiungono SOPRA il disegno di sempre mentre si prepara l'immagine pronta (enSpr), con il volume dei Grunt (GM_HD) =====
// in partita non costano nulla: l'immagine si fa una volta per colore, corazza e ingrandimento
const enDet=(f,d)=>function(g,...a){const h=GM_HD;GM_HD=1;try{f(g,...a);d(g,...a)}finally{GM_HD=h}};
const EN_RV=(g,P,r)=>{for(const p of P)hdRiv(g,p[0],p[1],r||.5)};
const EN_SM=(g,x0,y0,x1,y1)=>hdSeam(g,x0,y0,x1,y1,.45);
const EN_HOLES=(g,x0,x1,y,dx,r)=>{for(let x=x0;x<x1;x+=dx){g.fillStyle='#050505';g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}};
enElite=enDet(enElite,(g,ac,al)=>{
 EN_HOLES(g,24,29,0,1.6,.45);for(const x of[12,18])mLine(g,x,-5,x,5,'rgba(0,0,0,.5)',.6);EN_RV(g,[[9,-4],[9,4],[21,-4],[21,4]],.45);   // arma: fori, giunzioni, rivetti
 for(const s of[-1,1]){EN_RV(g,[[-6,s*13],[0,s*13],[6,s*13],[-5,s*19.5],[5,s*19.5]],.5);EN_SM(g,-8,s*16,9,s*16)}   // spallacci: rivetti e giunzione
 EN_SM(g,-10,-8,-10,8);EN_SM(g,-3,-10,-3,-8);EN_SM(g,-3,8,-3,10);hdVent(g,-12.5,-3,2.6,6,4)});   // busto: giunzioni e presa d'aria
enSnip=enDet(enSnip,(g,ac,ar,al)=>{
 EN_HOLES(g,24,43,0,2.2,.4);for(const x of[22,33,43.4])mLine(g,x,-1.5,x,1.5,'rgba(255,255,255,.25)',.4);   // canna forata con le fascette
 for(const x of[10.5,17.5])mRect(g,x,-6,1.2,3.4,'#14161a','#000',.3);mLine(g,8.6,-4.8,19.6,-4.8,'rgba(255,255,255,.3)',.35);   // anelli del cannocchiale
 mLine(g,25,1.3,32,3.6,'#2a2d32',.7);mLine(g,25,-1.3,32,-3.6,'#2a2d32',.7);   // bipiede ripiegato
 EN_RV(g,[[-6,-5.5],[-6,5.5],[3,-5.5],[3,5.5]],.4);EN_SM(g,-2,-6.5,-2,6.5)});
enTurBase=enDet(enTurBase,(g,ac,ar,al)=>{const R=17.8;
 for(let i=0;i<16;i++){const a=i/16*TAU;hdRiv(g,Math.cos(a)*R,Math.sin(a)*R,.55)}   // corona di bulloni
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;g.save();g.rotate(a);hdVent(g,20.6,-3,3,6,4);g.restore()}   // prese d'aria nell'anello
 for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;EN_SM(g,Math.cos(a)*14,Math.sin(a)*14,Math.cos(a)*19,Math.sin(a)*19)}});   // giunzioni delle piastre
enTurHead=enDet(enTurHead,(g,ac,al)=>{
 for(const y of[-7.5,7.5]){EN_HOLES(g,16,28,y,2.2,.55);for(const x of[14,22])mRect(g,x,y-2.9,1.2,5.8,'#2a2e34','#000',.35);mLine(g,9,y-1.6,33,y-1.6,'rgba(255,255,255,.2)',.4)}   // canne: fori, manicotti, riflesso
 EN_RV(g,[[8,-9],[8,9],[-3,-10.5],[-3,10.5],[-10,-6],[-10,6]],.5);EN_SM(g,4,-11,4,11);hdVent(g,-12.4,-4,2.4,8,5);   // rivetti, giunzione, sfogo sul retro
 mLine(g,-8,8,-15,13,'#2a2d32',.6);fC(g,-15,13,.7,'#ff4a3a')});   // antenna
enTankHull=enDet(enTankHull,(g,ac,ar,al)=>{
 for(const s of[-1,1]){   // (i mozzi con i bulloni sulle ruote non ci sono più: cingoli come quelli dell'escavatore)
  EN_RV(g,[[-20,s*13],[-10,s*13],[0,s*13],[10,s*13],[20,s*13]],.5);mRect(g,-14,s*12.6-(s>0?0:1.2),12,1.2,'#3a3f46','#000',.3)}   // rivetti lungo i fianchi, attrezzi
 mRect(g,8,-6,7,5,enSh(ac,-.15),'#000',.5);mLine(g,9,-4.4,14,-4.4,'#9aa3ad',.5);EN_SM(g,-18,-13,-18,13);EN_SM(g,16,-13,16,13);   // portello del pilota, giunzioni
 for(const y of[-6,6]){mRect(g,-28.6,y-1.4,2,2.8,'#2a2e34','#000',.35)}});   // ganci di traino
enTankTur=enDet(enTankTur,(g,ac,tv,al)=>{
 if(!tv){mRect(g,24,-5.4,5,10.8,'#262a2f','#000',.5);mLine(g,11,-2.8,40,-2.8,'rgba(255,255,255,.22)',.6);for(const x of[18,32])mLine(g,x,-4.4,x,4.4,'rgba(0,0,0,.55)',.6)}   // cannone: estrattore di fumi, riflesso, fascette
 for(const s of[-1,1])for(let k=0;k<3;k++)fC(g,6-k*2.2,s*11.4,.85,'#1a1d22');   // lanciafumogeni
 EN_RV(g,[[10,-8],[10,8],[0,-12.5],[0,12.5],[-9,-11],[-9,11]],.5);for(let a=0;a<TAU;a+=TAU/8)hdRiv(g,-4+Math.cos(a)*3.6,-3+Math.sin(a)*3.6,.35);   // rivetti e bulloni della botola
 mLine(g,-12,6,-19,11,'#2a2d32',.6);fC(g,-19,11,.7,'#ff4a3a')});   // antenna
enApcHull=enDet(enApcHull,(g,ac,ar,al)=>{
 for(const x of[-18,-8])mRect(g,x,-4,6,8,'#2a2e34','#000',.5),mLine(g,x+1,-2.5,x+5,-2.5,'#9aa3ad',.5);   // botole sul tetto
 for(const y of[-6,6]){mRect(g,20,y-1.2,1.4,2.4,'#1a3040','#000',.3)}   // blocchi di visione
 EN_RV(g,[[-22,-10],[-12,-10],[-2,-10],[8,-10],[18,-10],[-22,10],[-12,10],[-2,10],[8,10],[18,10]],.45);EN_SM(g,2,-11,2,11);hdVent(g,-25,-5,2,10,5)});
enJet=enDet(enJet,(g,ac,ar,al)=>{
 for(const s of[-1,1]){EN_SM(g,2,s*8,-8,s*16);EN_SM(g,-6,s*6,-11,s*20);EN_RV(g,[[-2,s*11],[-6,s*15],[-10,s*19]],.4);mRect(g,6,s*5.4-(s>0?0:1.6),4,1.6,'#14161a','#000',.3)}   // pannelli delle ali, rivetti, prese d'aria
 EN_SM(g,-2,-5,-2,5);for(const y of[-3,3]){g.strokeStyle='#5b6470';g.lineWidth=.4;g.beginPath();g.arc(-13,y,1.6,0,TAU);g.stroke()}   // ugelli
 mLine(g,4.4,-2.4,10.6,-1,'rgba(255,255,255,.5)',.4)});   // telaio del tettuccio
enKami=enDet(enKami,(g,ac,ar,al)=>{
 EN_SM(g,10,-3.6,10,3.6);EN_SM(g,-8,-8,-6,8);EN_RV(g,[[14,-1.6],[14,1.6],[2,-6],[2,6]],.4);
 g.strokeStyle='#5b6470';g.lineWidth=.45;g.beginPath();g.arc(-2,0,5.6,0,TAU);g.stroke();for(let a=0;a<TAU;a+=TAU/8)hdRiv(g,-2+Math.cos(a)*6.2,Math.sin(a)*6.2,.3)});   // anello del nucleo con i bulloni

function unitBody(t){if(t.vc!=null){actCarBody(t);return}
 if(t.k>=UK_ALN&&t.k<=UK_AST){alnBody(t);return}   // alieni e asteroide (missione Arma biologica)   // mezzo del traffico attivato (polizia, militari)
 ctx.save();ctx.translate(t.x,t.y);const a=t.h||0, c=t.ci!=null?COLS[t.ci][0]:t.sec?(G.alCi!=null?COLS[G.alCi][0]:'#2aa6d9'):((G.mode!=1&&G.aiCi!=null)?COLS[G.aiCi][0]:null);   // sec = AI alleata (guardie, torrette alleate): colore dell'AI alleata (azzurro di riserva)
 const isElite=t.k==UK_ELITE;
 const yr=isElite?31*0.75:(t.k==UK_TANK?34:t.k==UK_APC?28:t.k==UK_TUR?30:t.k==UK_SNIP?26:t.k==UK_JET?30:t.k==UK_KAMI?22:18*MECH_SCALE);
 if(t.ar>0&&t.mi!=null&&!t.plWingman){ctx.strokeStyle='rgba(255,210,63,.7)';ctx.lineWidth=isElite?2.25:3;ctx.beginPath();ctx.arc(0,0,yr,0,TAU);ctx.stroke()}   // corazza: anello solo sui mech con la livrea di un Grunt (asso, wingman) · gli altri la mostrano sul corpo (piastre d'acciaio)
 if((t.k==UK_MECH||t.k==UK_ELITE)&&t.mi!=null){const el=t.k==UK_ELITE,ks=MECH_SCALE*(el?1.25:1);   // élite: skin di un Grunt, più grande, con l'anello rosso pulsante
  if(el){const pu=.5+.5*Math.sin(performance.now()/180);ctx.strokeStyle='rgba(255,60,60,'+(.35+.4*pu)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,(27+2.5*pu)*0.75,0,TAU);ctx.stroke()}
  ctx.save();ctx.rotate(a);ctx.scale(ks,ks);gruntDraw(t.mi,c||(el?'#c9a227':'#a82c2c'),t.fl>0,t.bw!=null?t.bw:UT[t.k].w,duskDraw());if(t.plWingman&&t.ar>0)enHaz(ctx,EN_SHIELD,enM());dmgOn(ctx,t,1,-1,8,11,1.25);ctx.restore()}   // wingman corazzato: scudo a strisce gialle e nere (come il mech nemico) al posto dell'anello   // missione Asso: mech nemico con la skin di un giocatore (GRUNT_MODELS), nel colore dell'AI
 else if(t.k==UK_MECH){ctx.save();ctx.rotate(a);ctx.scale(MECH_SCALE,MECH_SCALE);const ac=uCol(c||'#a82c2c'),tw=t.bw!=null?t.bw:UT[t.k].w,ar=t.ar>0?1:0,al=t.sec?1:0;
  enSpr('m'+tw+ar+al+ac,46,uSc(t.k)*MECH_SCALE,g=>enMech(g,ac,tw,ar,al));
  if(t.fl>0)wbFlash(ctx,tw);   // lampo di sparo
  dmgOn(ctx,t,1,-2,8,12,1.25);   // sangue
  ctx.restore()}
 else if(t.k==UK_SWD){ctx.save();ctx.rotate(a);ctx.scale(MECH_SCALE,MECH_SCALE);const ac=uCol(c||'#a82c2c'),sw=slashes.some(s=>s.id===t.id)?1:0,ar=t.ar>0?1:0,al=t.sec?1:0;
  enSpr('s'+sw+ar+al+ac,46,uSc(t.k)*MECH_SCALE,g=>enSwd(g,ac,sw,ar,al));   // la spada a riposo è dentro l'immagine
  if(t.fl>0){ctx.fillStyle='#fff';circle(26,-5,3.5)}   // lampo della mitraglietta
  dmgOn(ctx,t,1,-2,8,12,1.25);   // sangue
  ctx.restore()}
 else if(t.k==UK_ELITE){ctx.save();ctx.rotate(a);ctx.scale(1.1,1.1);const ac=uCol(c||'#c9a227'),al=t.sec?1:0;   // niente anello pulsante: lo riconosci da sagoma, mantello e oro
  enSpr('e'+al+ac,38,uSc(t.k)*1.1,g=>enElite(g,ac,al));
  if(t.fl>0){ctx.fillStyle='#fff';circle(32,0,6)}
  dmgOn(ctx,t,1,-2,8,12,1.25);   // sangue
  ctx.restore()}
 else if(t.k==UK_SNIP){ctx.save();ctx.rotate(a);const ac=uCol(c||'#6f9a4a'),ar=t.ar>0?1:0,al=t.sec?1:0;
  enSpr('n'+ar+al+ac,56,uSc(t.k),g=>enSnip(g,ac,ar,al));
  if(t.fl>0){ctx.fillStyle='#fff';circle(54,0,3.5)}
  dmgOn(ctx,t,1,-2,7,9,.9);ctx.restore()}   // umanoide snello: sangue e bruciature
 else if(t.k==UK_TANK){const ac=uCol(c||'#6b2424'),ar=t.ar>0?1:0,al=t.sec?1:0,us=uSc(t.k),tv=t.tv?1:0;
  const thrA=(t.thr!=null?t.thr:a);   // rotazione torretta (fallback: h)
  // ===== SCAFO (rotazione a = t.h): immagine pronta, poi le maglie dei cingoli dal vivo =====
  ctx.save();ctx.rotate(a);
  enSpr('th'+ar+al+ac,40,us,g=>enTankHull(g,ac,ar,al));
  // maglie che scorrono: spostamento lungo lo scafo misurato fra un disegno e il successivo (in retromarcia scorrono al contrario)
  if(t._tpx!=null){const dx=t.x-t._tpx,dy=t.y-t._tpy;if(dx*dx+dy*dy<4e4)t.wk=(t.wk||0)+dx*Math.cos(a)+dy*Math.sin(a)}
  t._tpx=t.x;t._tpy=t.y;const tko=(((t.wk||0)%6)+6)%6;
  if(typeof modOn==='undefined'||!modOn){ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1.6;ctx.beginPath();   // grafica moderna (AGmodern.js): cingoli fermi, sono già nell'immagine sotto le corazze laterali
  for(let i=-26+tko;i<=26;i+=6){ctx.moveTo(i,-22);ctx.lineTo(i,-13);ctx.moveTo(i,13);ctx.lineTo(i,22)}ctx.stroke()}
  ctx.restore();
  // ===== TORRETTA (rotazione thrA, indipendente) =====
  ctx.save();ctx.rotate(thrA);
  enSpr('tt'+tv+al+ac,50,us,g=>enTankTur(g,ac,tv,al));
  if(t.fl>0){ctx.fillStyle='#fff';if(tv){circle(18,-7,4);circle(18,7,4)}else circle(48,0,7)}
  ctx.restore();
  ctx.rotate(a);dmgOn(ctx,t,0,0,20,11,1.6);   // danni sopra scafo e torretta (il ctx.restore finale di unitBody annulla la rotazione)
 }
 else if(t.k==UK_APC){const ac=uCol(c||'#3f4d24'),ar=t.ar>0?1:0,al=t.sec?1:0,S=.85,M=enM();
  // scafo: lo stesso blindato che gira per le strade, nell'uniforme della fazione (immagine pronta)
  ctx.save();ctx.rotate(a);ctx.scale(S,S);
  enSpr('ap'+ar+al+ac,32,uSc(t.k)*S,g=>enApcHull(g,ac,ar,al));
  dmgOn(ctx,t,0,0,21,8,1.3);
  ctx.restore();
  // torretta: ruota per conto suo (t.thr), imperniata dove il blindato ha la sua
  ctx.save();ctx.translate(Math.cos(a)*6*S,Math.sin(a)*6*S);ctx.rotate(t.thr!=null?t.thr:a);ctx.scale(S,S);
  ctx.strokeStyle='#14161a';ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(19,0);ctx.stroke();
  ctx.fillStyle=M[2];ctx.strokeStyle=M[0];ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,6,0,TAU);ctx.fill();ctx.stroke();   // torretta di metallo
  ctx.fillStyle=ac;ctx.fillRect(-4.5,-1,3,2);ctx.fillStyle='rgb('+(al?AL_EYE:EN_EYE)+')';ctx.fillRect(3,-1,2,2);
  if(t.fl>0){ctx.fillStyle='#fff';circle(21,0,3.5)}
  ctx.restore()}
 else if(t.k==UK_TUR){const ac=uCol(c||'#732323'),ar=t.ar>0?1:0,al=t.sec?1:0,us=uSc(t.k);
  enSpr('tb'+ar+al+ac,32,us,g=>enTurBase(g,ac,ar,al));   // base fissa
  ctx.rotate(a);enSpr('tu'+al+ac,36,us,g=>enTurHead(g,ac,al));   // testa che ruota
  if(t.fl>0){ctx.fillStyle='#fff';circle(36,-7.5,4);circle(36,7.5,4)}
  dmgOn(ctx,t,0,0,17,17,1.5)}
 ctx.restore()}
// ===== Disegno della Dropship =====
// Forme ORIGINALI della dropship con in più i dettagli (pannelli, portelli, griglie, rivetti, alloggiamenti dei sensori),
// disegnate UNA volta in un'immagine in memoria per colore e scala (dsSpr): a ogni fotogramma si disegnano l'immagine, le fiammelle e le luci che lampeggiano.
const DS_Q=3,DS_X0=-38,DS_Y0=-46,DS_W=76,DS_H=96,DS_SPR=new Map();   // DS_Q: risoluzione dell'immagine (pixel per unità a scala 1) · area del disegno in unità
const DS_RIV = [[17, -6], [19, -6.5], [22, -7.4], [17, 2.5], [19.5, 1.8], [23, 0.6]];   // rivetti delle ali (lato destro, specchiati a sinistra)
const dsC=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
function dsSpr(col,s){const k=col+'|'+Math.round(s*8);let c=DS_SPR.get(k);if(c)return c;
 if(DS_SPR.size>24)DS_SPR.clear();   // pochi colori e poche scale: tetto di sicurezza
 const r=Math.max(1,Math.round(s*8)/8)*DS_Q;c=document.createElement('canvas');c.width=Math.ceil(DS_W*r);c.height=Math.ceil(DS_H*r);
 const g=c.getContext('2d');g.scale(r,r);g.translate(-DS_X0,-DS_Y0);dsArt(g,col);DS_SPR.set(k,c);return c}
// corpo centrale a diamante della dropship: ombre che danno volume (solo più scuro, mai più chiaro), un filo di luce sugli spigoli del muso,
// giunzioni fra le piastre, rivetti, griglie con un bagliore caldo, luci di posizione · ritagliato sulla sagoma del diamante: ali, motori e torrette restano come sono
const DS_DIA=[[0,-42],[16,-16],[15,-10],[2,30],[-2,30],[-15,-10],[-16,-16]];
function dsHullDet(g){g.save();g.beginPath();DS_DIA.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip();
 let G=g.createLinearGradient(-16,0,16,0);G.addColorStop(0,'rgba(0,0,0,.32)');G.addColorStop(.3,'rgba(0,0,0,.08)');G.addColorStop(.5,'rgba(0,0,0,0)');G.addColorStop(.7,'rgba(0,0,0,.08)');G.addColorStop(1,'rgba(0,0,0,.32)');
 g.fillStyle=G;g.fillRect(-17,-43,34,74);   // fianchi in ombra: il diamante sembra bombato
 G=g.createLinearGradient(0,-42,0,30);G.addColorStop(0,'rgba(0,0,0,0)');G.addColorStop(.55,'rgba(0,0,0,.04)');G.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=G;g.fillRect(-17,-43,34,74);   // verso la coda più scuro
 g.lineCap='round';
 g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=.5;g.beginPath();g.moveTo(-.6,-40.4);g.lineTo(-14.8,-17);g.moveTo(.6,-40.4);g.lineTo(14.8,-17);g.stroke();   // filo di luce sugli spigoli del muso
 g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.9;g.beginPath();g.moveTo(-1.2,-41);g.lineTo(-15.6,-16.6);g.moveTo(1.2,-41);g.lineTo(15.6,-16.6);g.stroke();   // ...con l'ombra dello smusso sotto
 for(const y of[-19,-4,14]){const hw=y<-16?16*(y+42)/26:15-13*(y+10)/40;mLine(g,-hw+2,y,hw-2,y,'rgba(0,0,0,.38)',.4)}   // giunzioni trasversali fra le piastre (sottili e scure)
 EN_RV(g,[[-5,-31],[5,-31],[-11,-20],[11,-20],[-12,-6],[12,-6],[-9,8],[9,8],[-5,22],[5,22]],.45);   // rivetti
 for(const m of[-1,1]){hdVent(g,m<0?-6.6:4,17,2.6,4,3);enGlow(g,m*5.3,19,3.2,'255,140,60',.14)}   // griglie con un filo di calore
 hdLed(g,-8.4,-26,'95,230,140',.55);hdLed(g,8.4,-26,'95,230,140',.55);hdLed(g,0,26,'255,70,60',.6);   // luci di posizione e luce di coda
 g.restore()}
function dsArt(g,col){
  // 2. ALI (riempimento)
  g.fillStyle = '#3a4046';
  g.beginPath();
  g.moveTo(-4, -7);
  g.lineTo(-26, -13);
  g.lineTo(-33, -3);
  g.lineTo(-2, 22);
  g.closePath();

  g.moveTo(4, -7);
  g.lineTo(26, -13);
  g.lineTo(33, -3);
  g.lineTo(2, 22);
  g.closePath();
  g.fill();

  // Contorno esterno delle ali
  g.strokeStyle = '#1a1e22';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-4, -7);
  g.lineTo(-26, -13);
  g.lineTo(-33, -3);
  g.moveTo(4, -7);
  g.lineTo(26, -13);
  g.lineTo(33, -3);
  g.stroke();

  // + DETTAGLI ALI (sotto scafo e motori): pannelli, longherone, banda del colore della squadra, griglia, rivetti
  for (const m of [-1, 1]) {
    g.strokeStyle = '#2b3035'; g.lineWidth = 0.6; g.beginPath();
    g.moveTo(16 * m, -1); g.lineTo(25 * m, -4); g.moveTo(20 * m, -10.6); g.lineTo(21 * m, 1.6); g.stroke();
    g.strokeStyle = col; g.globalAlpha = 0.85; g.lineWidth = 1.3; g.beginPath(); g.moveTo(16.5 * m, -9.1); g.lineTo(24 * m, -11.2); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#23282d'; g.fillRect(m < 0 ? -24.6 : 21.6, -1.2, 3, 4.4); g.fillStyle = '#4d545c'; for (let i = 0; i < 3; i++) g.fillRect(m < 0 ? -24.2 : 22, -0.7 + i * 1.4, 2.2, 0.55);
    g.fillStyle = '#5b636b'; for (const [rx, ry] of DS_RIV) g.fillRect(rx * m - 0.35, ry - 0.35, 0.7, 0.7);
  }
  g.strokeStyle = '#1a1e22'; g.lineWidth = 1.2;   // ripristina il tratto dei contorni che seguono
  // 3. CORPO CENTRALE E CODA
  g.fillStyle = '#2c3238';
  g.beginPath();
  g.moveTo(0, -42);
  g.lineTo(16, -16);
  g.lineTo(10, 48);
  g.lineTo(3, 48);
  g.lineTo(2, 30);
  g.lineTo(-2, 30);
  g.lineTo(-3, 48);
  g.lineTo(-10, 48);
  g.lineTo(-16, -16);
  g.closePath();
  g.fill();

  // Contorni scafo e coda
  g.beginPath();
  g.moveTo(13, 13.1);
  g.lineTo(10, 48);
  g.lineTo(3, 48);
  g.lineTo(2, 30);
  g.lineTo(-2, 30);
  g.lineTo(-3, 48);
  g.lineTo(-10, 48);
  g.lineTo(-13, 13.1);
  g.stroke();

  g.beginPath();
  g.moveTo(-16, -16);
  g.lineTo(0, -42);
  g.lineTo(16, -16);
  g.stroke();

  // Tratto posteriore ali raccordato allo scafo
  g.beginPath();
  g.moveTo(-33, -3);
  g.lineTo(-13.08, 12.2);
  g.moveTo(33, -3);
  g.lineTo(13.08, 12.2);
  g.stroke();

  // 3.6 SUPERFICIE AGGIUNTIVA (stesso colore delle ali: #3a4046)
  g.fillStyle = '#3a4046';
  g.strokeStyle = '#1a1e22';
  g.lineWidth = 1;

  // Lato sinistro
  g.beginPath();
  g.moveTo(-15, -10);      // Sotto torretta sinistra
  g.lineTo(-2, 30);        // Linea decorativa fino quasi al centro posteriore
  g.lineTo(-3, 48);        // Bordo interno forcella sinistra
  g.lineTo(-10, 48);       // Estremità posteriore sinistra
  g.lineTo(-13.08, 12.2);  // Risalita lungo il bordo posteriore dello scafo
  g.closePath();
  g.fill();
  g.stroke();

  // Lato destro
  g.beginPath();
  g.moveTo(15, -10);       // Sotto torretta destra
  g.lineTo(2, 30);         // Linea decorativa fino quasi al centro posteriore
  g.lineTo(3, 48);         // Bordo interno forcella destra
  g.lineTo(10, 48);        // Estremità posteriore destra
  g.lineTo(13.08, 12.2);   // Risalita lungo il bordo posteriore dello scafo
  g.closePath();
  g.fill();
  g.stroke();

  // 3.5 DETTAGLI SULLO SCAFO
  g.strokeStyle = '#22272c';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-15, -10);
  g.lineTo(-2, 30);
  g.moveTo(15, -10);
  g.lineTo(2, 30);
  g.moveTo(0, -35);
  g.lineTo(0, 15);
  g.moveTo(-10, 48);
  g.lineTo(-13.08, 12.2);
  g.moveTo(10, 48);
  g.lineTo(13.08, 12.2);
  g.stroke();

  // 3.7 LINEA CON ESTREMITÀ ARROTONDATE (stesso colore delle ali: #3a4046)
  g.strokeStyle = '#3a4046';
  g.lineWidth = 1.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-14.53, -4.5);
  g.lineTo(-12.95, 10.65);
  g.moveTo(14.53, -4.5);
  g.lineTo(12.95, 10.65);
  g.stroke();
  g.lineCap = 'butt'; // Ripristina il terminale standard per il resto del disegno

  // + DETTAGLI SCAFO E CODA: portelli, feritoie, griglie di sfiato
  for (const m of [-1, 1]) {
    g.strokeStyle = '#20252a'; g.lineWidth = 0.6; g.strokeRect(m < 0 ? -10 : 6, -6, 4, 3.5); g.strokeRect(m < 0 ? -8 : 4.5, 5, 3.5, 3);
    g.fillStyle = '#1a1d21'; for (let i = 0; i < 3; i++) g.fillRect(m < 0 ? -7.6 : 4.8, 12 + i * 1.3, 2.8, 0.55);
    const gx = m < 0 ? -9 : 5; g.fillStyle = '#1b1f24'; g.fillRect(gx, 30, 4, 8); g.fillStyle = '#4d545c'; for (let i = 0; i < 4; i++) g.fillRect(gx + 0.5, 31 + i * 1.8, 3, 0.7);
  }
  // + alloggiamenti scuri dei sensori (sotto i sensori)
  g.fillStyle = '#1a1d21'; dsC(g, 0, -28, 3.5); dsC(g, 5, -22, 3.5); dsC(g, -5, -22, 3.5);

  dsHullDet(g);   // + volume e dettagli del corpo centrale a diamante (come il corpo del Colosso): solo qui, colori di base invariati
  // 4. TRE SENSORI ROSSI SUL MUSO
  g.fillStyle = '#ff2222';
  g.strokeStyle = '#1c241c';
  g.lineWidth = 1.2;
  dsC(g,0, -28, 2.4);
  g.stroke();
  dsC(g,5, -22, 2.4);
  g.stroke();
  dsC(g,-5, -22, 2.4);
  g.stroke();

  g.fillStyle = 'rgba(255,235,235,.85)'; g.fillRect(-0.9, -29.2, 1, 1); g.fillRect(4.1, -23.2, 1, 1); g.fillRect(-5.9, -23.2, 1, 1);   // riflesso sui sensori
  // 5. MOTORI REATTORI A CUNEO
  g.fillStyle = '#15181b';
  g.strokeStyle = '#555';
  g.lineWidth = 1;

  // Sinistro (specchiato fronte/retro rispetto a y = -6)
  g.beginPath();
  g.moveTo(-29, -15);
  g.lineTo(-26, -12);
  g.lineTo(-26, 0);
  g.lineTo(-29, 3);
  g.lineTo(-33, -4);
  g.lineTo(-33, -8);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(-33, -8);
  g.lineTo(-29, -15);
  g.moveTo(-33, -4);
  g.lineTo(-29, 3);
  g.stroke();

// Destro (specchiato fronte/retro rispetto a y = -6)
  g.beginPath();
  g.moveTo(29, -15);
  g.lineTo(26, -12);
  g.lineTo(26, 0);
  g.lineTo(29, 3);
  g.lineTo(33, -4);
  g.lineTo(33, -8);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(33, -8);
  g.lineTo(29, -15);
  g.moveTo(33, -4);
  g.lineTo(29, 3);
  g.stroke();

  // + anello scuro sotto le torrette
  g.fillStyle = '#1b1e22'; dsC(g, -15, -10, 4.6); dsC(g, 15, -10, 4.6);
  // 6. TORRETTE (stessa posizione e ingombro di prima, più dettagliate)
  dsTurret(g, -15, -10, col, -1); dsTurret(g, 15, -10, col, 1);
}
// torretta della dropship: corona di bulloni, torretta a otto lati nel colore della squadra con volume e pannelli, mantello corazzato,
// due canne con manicotti di raffreddamento e freni di bocca, ottica di puntamento, sportello e caricatore laterale · canne verso -y (la prua)
function dsTurret(g,x,y,col,sd){const K='#111',M='#2b2f35',ST='#5b6470';
 for(let i=0;i<10;i++){const a=i/10*TAU;g.fillStyle='#4a5058';dsC(g,x+Math.cos(a)*4.05,y+Math.sin(a)*4.05,.32)}   // corona di bulloni
 g.fillStyle=M;g.strokeStyle=K;g.lineWidth=.5;g.fillRect(x+sd*2.6-.9,y-1.6,1.8,3.6);g.strokeRect(x+sd*2.6-.9,y-1.6,1.8,3.6);g.fillStyle='#b8862e';for(let k=0;k<3;k++)g.fillRect(x+sd*2.6-.6,y-1.2+k*1.1,1.2,.6);   // caricatore sul fianco esterno
 const P=[];for(let i=0;i<8;i++){const a=i/8*TAU+TAU/16;P.push([x+Math.cos(a)*3.7,y+Math.sin(a)*3.7])}
 g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=col;g.fill();
 g.save();g.clip();const gr=g.createRadialGradient(x-1,y-1,.3,x,y,4.2);gr.addColorStop(0,'rgba(255,255,255,.38)');gr.addColorStop(.55,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(0,0,0,.4)');g.fillStyle=gr;g.fillRect(x-4,y-4,8,8);
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.3;g.beginPath();g.moveTo(x-3.7,y+.8);g.lineTo(x+3.7,y+.8);g.moveTo(x-1.2,y+.8);g.lineTo(x-1.2,y+3.7);g.moveTo(x+1.2,y+.8);g.lineTo(x+1.2,y+3.7);g.stroke();g.restore();   // pannelli
 g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.strokeStyle=K;g.lineWidth=.8;g.stroke();
 g.fillStyle='#22262b';g.fillRect(x-.9,y+1.4,1.8,1.6);g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=.25;g.strokeRect(x-.9,y+1.4,1.8,1.6);g.fillStyle='#8a929c';dsC(g,x+.6,y+2.2,.25);   // sportello
 for(const bx of[-.85,.85]){const X=x+bx;   // canne gemelle
  g.fillStyle='#4a5058';g.strokeStyle=K;g.lineWidth=.3;g.fillRect(X-.45,y-7.8,.9,5.4);g.strokeRect(X-.45,y-7.8,.9,5.4);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(X-.3,y-7.6,.2,5);
  g.fillStyle=ST;g.fillRect(X-.65,y-5.9,1.3,1.8);g.fillStyle='rgba(0,0,0,.5)';for(let k=0;k<3;k++)g.fillRect(X-.65,y-5.7+k*.6,1.3,.2);   // manicotto di raffreddamento forato
  g.fillStyle='#2a2e34';g.fillRect(X-.7,y-8.6,1.4,1);g.fillStyle='#0b0c0e';g.fillRect(X-.7,y-8.3,1.4,.3)}   // freno di bocca
 g.fillStyle=M;g.strokeStyle=K;g.lineWidth=.5;g.beginPath();g.moveTo(x-1.9,y-2.3);g.lineTo(x+1.9,y-2.3);g.lineTo(x+1.5,y-3.9);g.lineTo(x-1.5,y-3.9);g.closePath();g.fill();g.stroke();   // mantello corazzato
 g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x-1.4,y-3.75,2.8,.3);g.fillStyle='#8a929c';dsC(g,x-1.3,y-3,.2);dsC(g,x+1.3,y-3,.2);
 g.fillStyle='#14161a';g.fillRect(x-sd*2.4-.6,y-2.4,1.2,1.4);g.fillStyle='#4fb8ff';dsC(g,x-sd*2.4,y-2.1,.45);g.fillStyle='rgba(255,255,255,.8)';dsC(g,x-sd*2.4-.15,y-2.25,.15)}   // ottica di puntamento (lato interno)
// fiamma di scarico al plasma della dropship: esce da (x,y) verso +y, larga w all'ugello, lunga L · rgb = 'r,g,b' del colore della squadra · t = ms · sd = seme (ogni motore tremola per conto suo)
// bagliore, pennacchio esterno colorato, fiamma interna chiara, nucleo bianco, dischi d'urto (diamanti), scintille che volano via, anello incandescente dell'ugello · tutto in somma di luce ('lighter')
function dsFlame(g,x,y,w,L,rgb,t,sd){const W=w/2,Lf=L*(1+.09*Math.sin(t/41+sd*1.7)+.06*Math.sin(t/17+sd*3.1)),q=rgb.split(',').map(Number),lt=q.map(v=>v+(255-v)*.4|0).join(','),wob=k=>Math.sin(t/29+sd*2.1+k*2.3)*W*.14;
 g.save();g.translate(x,y);   // bagliore e pennacchio esterno normali (il colore della squadra resta leggibile anche sui terreni chiari), il resto in somma di luce
 g.save();g.scale(1,Lf*.55/W);let gr=g.createRadialGradient(0,W*.55,0,0,W*.55,W*1.6);gr.addColorStop(0,'rgba('+rgb+',.32)');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(-W*1.7,-W*1.1,W*3.4,W*3.4);g.restore();   // bagliore
 const plume=(ww,ll,c0,a0,a1)=>{g.beginPath();g.moveTo(-ww,0);g.bezierCurveTo(-ww*1.25+wob(1),ll*.25,-ww*.7+wob(2),ll*.66,wob(3)*.4,ll);g.bezierCurveTo(ww*.7+wob(4),ll*.66,ww*1.25+wob(5),ll*.25,ww,0);g.closePath();
  const lg=g.createLinearGradient(0,0,0,ll);lg.addColorStop(0,'rgba('+c0+','+a0+')');lg.addColorStop(.45,'rgba('+c0+','+a1+')');lg.addColorStop(1,'rgba('+c0+',0)');g.fillStyle=lg;g.fill()};
 plume(W,Lf,rgb,.75,.42);   // pennacchio esterno
 g.globalCompositeOperation='lighter';
 plume(W*.62,Lf*.64,lt,.7,.32);   // fiamma interna più chiara
 plume(W*.3,Lf*.3,'255,255,255',.8,.35);   // nucleo bianco
 for(let k=0;k<4;k++){const yy=Lf*(.17+k*.17)+Math.sin(t/23+k+sd)*.25,sw=W*(.42-k*.07),sh=sw*(1.1+k*.15),a=(.42-k*.09)*(.75+.25*Math.sin(t/31+k*1.7+sd));   // dischi d'urto
  g.fillStyle='rgba(255,255,255,'+a.toFixed(3)+')';g.beginPath();g.moveTo(0,yy-sh);g.lineTo(sw,yy);g.lineTo(0,yy+sh);g.lineTo(-sw,yy);g.closePath();g.fill()}
 for(let i=0;i<6;i++){const ph=(t/320+i/6+sd*.137)%1,yy=Lf*(.3+ph*.9),xx=Math.sin(i*5.1+sd*2+ph*3)*W*.95*ph;   // scintille
  g.fillStyle='rgba('+lt+','+((1-ph)*.85).toFixed(3)+')';g.beginPath();g.arc(xx,yy,W*(.16*(1-ph)+.05),0,TAU);g.fill()}
 g.fillStyle='rgba('+lt+',.9)';g.beginPath();g.ellipse(0,0,W*1.02,W*.3,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(0,0,W*.62,W*.17,0,0,TAU);g.fill();   // ugello incandescente
 g.restore()}
// le scie lunghe della schermata di caricamento (stesse coordinate di drawDropship, già ruotate): pennacchi lunghi con scia di calore
function dsLoadFlames(g,t,col){const rgb=rgbOf(col);
 for(const[x,y,w,L,sd]of[[-29.5,.5,8.5,46,5],[29.5,.5,8.5,46,6],[-6.5,47.5,9.5,64,7],[6.5,47.5,9.5,64,8]]){
  g.save();g.globalCompositeOperation='lighter';const lg=g.createLinearGradient(0,y,0,y+L*1.7);lg.addColorStop(0,'rgba('+rgb+',.18)');lg.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=lg;g.beginPath();g.ellipse(x,y+L*.85,w*.9,L*.85,0,0,TAU);g.fill();g.restore();   // scia di calore
  dsFlame(g,x,y,w,L,rgb,t,sd)}}   // (scia: somma di luce)
function drawDropship(x, y, angle, ci, scale, noFl) {   // ci: indice di COLS oppure colore (dropship guidabile) · noFl: senza fiammelle (parcheggiata)
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  // Se scale non è passato, usa 1.0 per la schermata di caricamento (dimensione attuale).
  // Nel mondo di gioco passeremo 0.5 per dimezzarla.
  const s = (scale != null ? scale : 1.0) * 2.0;
  ctx.scale(s, s);
  const colPrimary = scale == null ? (typeof ci === 'string' ? ci : COLS[(ci == null ? P.ci : ci) | 0][0]) : uCol(typeof ci === 'string' ? ci : COLS[(ci == null ? P.ci : ci) | 0][0]);   // in mappa: colore notturno
  const tN = performance.now();
  // FIAMMELLE DI SCARICO (dal vivo, sotto ali, scafo e motori)
  if(!noFl){const rgb=rgbOf(colPrimary);
   dsFlame(ctx,-29.5,.5,6.2,13,rgb,tN,1);dsFlame(ctx,29.5,.5,6.2,13,rgb,tN,2);   // motori delle ali (escono dalla punta delle gondole)
   dsFlame(ctx,-6.5,47.5,6.6,16,rgb,tN,3);dsFlame(ctx,6.5,47.5,6.6,16,rgb,tN,4)}   // motori posteriori (in fondo alle due forcelle)
  ctx.drawImage(dsSpr(colPrimary, s), DS_X0, DS_Y0, DS_W, DS_H);   // tutto il resto: un'immagine sola
  // LUCI DI NAVIGAZIONE (rossa a sinistra, verde a destra) e lampeggiante bianco sulla coda
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#ff3030'; circle(-29, -14, 2.2); ctx.fillStyle = '#30ff70'; circle(29, -14, 2.2);
  ctx.globalAlpha = 1; ctx.fillStyle = '#ff5a5a'; circle(-29, -14, 0.9); ctx.fillStyle = '#7dffa8'; circle(29, -14, 0.9);
  if (tN % 1300 < 90) { ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffffff'; circle(0, 24, 3); ctx.globalAlpha = 1; circle(0, 24, 1) }   // lampo breve ogni 1,3 s
  ctx.restore();
}
function flyBody(t){if(t.vs!=null){actSkyBody(t);return}   // macchina volante attivata (polizia, cannoniera)
 const k3=t.k==UK_KAMI, c=t.nav?COLS[nvCi()][0]:t.ci!=null?COLS[t.ci][0]:t.sec?(G.alCi!=null?COLS[G.alCi][0]:'#2aa6d9'):(G.mode!=1&&G.aiCi!=null)?COLS[G.aiCi][0]:null;   // sec: volante della squadra dei giocatori (versus: attacco) col colore alleato, come le unità a terra    // nav: jet della portaerei, colore proprio
 ctx.save();ctx.translate(t.x+12,t.y+16);ctx.rotate(t.h||0);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();
 if(k3){ctx.moveTo(20,0);ctx.lineTo(-6,-10);ctx.lineTo(-2,0);ctx.lineTo(-6,10)}else{ctx.moveTo(22,0);ctx.lineTo(6,-8);ctx.lineTo(-14,-26);ctx.lineTo(-8,0);ctx.lineTo(-14,26);ctx.lineTo(6,8)}ctx.closePath();ctx.fill();ctx.restore();
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.h||0);const ac=uCol(c||(k3?'#d9701a':'#512b7a')),ar=t.ar>0?1:0,al=t.sec?1:0,us=uSc(t.k);   // corazza: sul corpo, niente anello
 if(k3){enSpr('k'+ar+al+ac,24,us,g=>enKami(g,ac,ar,al));const on=Math.floor(performance.now()/120)%2;ctx.fillStyle=on?'#ff3b3b':'#7a0f0f';circle(-2,0,3.6);if(on)duskGlow(-2,0,12,'255,60,60',.7)}   // nucleo che lampeggia (dal vivo)
 else{enSpr('j'+ar+al+ac,30,us,g=>enJet(g,ac,ar,al));if(t.fl>0){ctx.fillStyle='#fff';circle(-12,-4,3);circle(-12,4,3)}}
 dmgOn(ctx,t,0,k3?2:-2,k3?8:9,k3?5:13,k3?.8:1.1);
 ctx.restore()}
// omino travestito (infiltrato = colori a caso come i civili, guardia = classe militare); con l'arma estratta mostra la canna del mech
function humanBody(t){civSpr();
 const arm=t.wp||t.st==2,pal=t.k==UK_POL?[COLS.length,COLS.length+2]:t.k==UK_GRD?CIV_CLS[1]:[t.id%COLS.length,(t.id*5+1)%COLS.length],im=civPed(pal[0],pal[1],((G.t*5+t.id)|0)&1,arm,undefined,t.k==UK_HUM?civLook(t.id):null);   // poliziotto: divisa militare, testa blu · infiltrato: un aspetto qualsiasi, come i civili veri
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.h||0);
 civVI(ctx,im);
 dmgOn(ctx,t,1,0,4,5,.7);   // sangue (omini: segni piccoli)
 if(arm){ctx.scale(.7,.7);ctx.strokeStyle='#aaa';ctx.lineWidth=.8;
  // Arma sul lato destro dell'omino (+y) e arretrata verso il corpo (−x):
  // il receiver entra nel fianco destro, la canna sporge ancora oltre il corpo.
  ctx.translate(-6,10);pedGun(ctx);   // fucile d'assalto dettagliato (immagine pronta)
  if(t.fl>0){ctx.fillStyle='#fff';circle(30,0,5)}}
 ctx.restore()}
// ===== Dirigibile sci-fi (k=7): vista dall'alto. Scafo (rotazione t.h) + tre torrette sul dorso che ruotano insieme (t.thr) =====
// scudo di un'unità di terra (o di un wingman in volo): si disegna SOPRA il corpo, come per i giocatori (drawUnit in AGrender.js) · us: scala del corpo
function unitShield(t,us){if(!shUp(t))return;const el=t.k===UK_ELITE,r=el?31*.75+4:t.k===UK_TANK?38:t.k===UK_APC?32:t.k===UK_TUR?34:t.k===UK_SNIP?30:22*MECH_SCALE;
 ctx.save();ctx.translate(t.x,t.y);ctx.scale(us,us);shieldRound(ctx,r,t.sg>0?1:SHIELD_A_AI,el?2.6:1.3,0,t.id|0);ctx.restore()}
// scudo del dirigibile: ovale attorno a tutto lo scafo (un'immagine pronta per modello)
function blimpShield(t,D){if(!shUp(t))return;ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.h||0);shieldDome(ctx,D.L*1.14+8,D.Wd*1.42+8,t.sg>0?1:SHIELD_A_AI,2,1,t.id|0);ctx.restore()}
function blimpBody(t){const a=t.h||0,thr1=t.thr!=null?t.thr:a,thr2=t.thr2!=null?t.thr2:a,thr3=t.thr3!=null?t.thr3:a,now=performance.now(),ca=Math.cos(a),sa=Math.sin(a),
  c=t.sec?(G.alCi!=null?COLS[G.alCi][0]:'#2aa6d9'):(G.mode!=1&&G.aiCi!=null)?COLS[G.aiCi][0]:'#33496b';
 const S=blmEnemySpr(t,c),D=S.D,sw=D.iw*S.k,sh=D.ih*S.k;   // modello del dirigibile (BLM_ENEMY in AGveh.js), immagine pronta nel colore della fazione
 if(!t.ph){ctx.save();ctx.translate(t.x+26,t.y+34);ctx.rotate(a);ctx.globalAlpha*=.22;ctx.drawImage(S.sh,-sw/2,-sh/2,sw,sh);ctx.restore()}   // ombra lontana: vola alto · ph: foto per la caduta (blfStart in AGveh.js), senza ombra né fari
 if(!t.ph)blmSlUnit(t);   // fari di ricerca sotto lo scafo, come i dirigibili civili (AGveh.js)
 ctx.save();ctx.translate(t.x,t.y);
 // --- scafo ---
 ctx.save();ctx.rotate(a);ctx.drawImage(S.im,-sw/2,-sh/2,sw,sh);   // scafo
 const bl=Math.floor(now/400)%2;ctx.fillStyle=bl?'rgba(255,59,59,.9)':'rgba(122,15,15,.9)';circle(-D.L*.85,-D.Wd*.8,2.2);ctx.fillStyle=bl?'rgba(59,255,106,.9)':'rgba(15,122,42,.9)';circle(-D.L*.85,D.Wd*.8,2.2);   // luci di via lampeggianti
 dmgOn(ctx,t,0,0,40,14,2.4);
 ctx.restore();
 // --- torrette sul dorso: posizione legata allo scafo, orientamento = torretta (ca/sa ruotano il punto d'attacco) ---
 const tur=(x,ang,f)=>{ctx.save();ctx.translate(ca*x,sa*x);ctx.rotate(ang);f();ctx.restore()};
 ctx.strokeStyle='#111';ctx.lineWidth=1.5;
 tur(32,thr1,()=>{ctx.fillStyle='#222';ctx.beginPath();ctx.arc(0,0,6.5,0,TAU);ctx.fill();ctx.stroke();                // torretta shotgun
  ctx.fillStyle='#444';ctx.fillRect(3,-3.5,11,7);ctx.strokeRect(3,-3.5,11,7);
  ctx.fillStyle='#777';ctx.fillRect(11,-4,3,8);
  if(t.fl>0){ctx.fillStyle='#fff';circle(16,0,4.5)}});
 tur(2, thr2,()=>{ctx.scale(.65,.65);                                                                                 // torretta mitraglia (stile torretta di terra)
  ctx.fillStyle='#111';ctx.strokeStyle='#777';ctx.lineWidth=1;ctx.fillRect(8,-10,26,5);ctx.strokeRect(8,-10,26,5);ctx.fillRect(8,5,26,5);ctx.strokeRect(8,5,26,5);
  ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,14,0,TAU);ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#222';ctx.fillRect(-4,-6,12,12);
  if(t.fl>0){ctx.fillStyle='#fff';circle(36,-7.5,4);circle(36,7.5,4)}});
 tur(-30,thr3,()=>{ctx.fillStyle='#1a1a1a';ctx.beginPath();ctx.arc(0,0,7,0,TAU);ctx.fill();ctx.stroke();               // lanciarazzi
  // due missili centrati sull'origine della torretta (metà davanti / metà dietro), sopra e sotto l'asse di tiro
  ctx.save(); ctx.translate(0,-6.5); drawRocket(5,26,'#cfd3d8'); ctx.restore();
  ctx.save(); ctx.translate(0, 6.5); drawRocket(5,26,'#cfd3d8'); ctx.restore();});
 ctx.restore()}
// Spada da combattimento: origine nel centro del mech, punta verso +x. La usano il fendente dei giocatori (drawSlash) e lo swordman (tenuta in mano)
function drawBlade(g){
 g.fillStyle='#111111';g.strokeStyle='#333333';g.lineWidth=1.5;g.fillRect(10,-9,6,18);g.strokeRect(10,-9,6,18);          // guardamano
 g.fillStyle='#d5e1e8';g.strokeStyle='#0f1419';g.lineWidth=1.5;g.beginPath();g.moveTo(16,-7);g.lineTo(52,-5);g.lineTo(64,0);g.lineTo(52,5);g.lineTo(16,7);g.closePath();g.fill();g.stroke();   // lama
 g.strokeStyle='#4b5563';g.lineWidth=1.2;g.beginPath();g.moveTo(18,0);g.lineTo(46,0);g.stroke()}                          // scanalatura
// Plasmablade: stessa elsa, lama di energia nel colore del giocatore (alone, corpo colorato, anima bianca)
function drawPlasmaBlade(g,col){
 g.save();g.lineCap='round';g.strokeStyle=col;
 g.beginPath();g.moveTo(18,0);g.lineTo(62,0);
 g.globalAlpha=.22;g.lineWidth=16;g.stroke();   // alone esterno
 g.globalAlpha=.5;g.lineWidth=10;g.stroke();    // alone interno
 g.globalAlpha=1;g.lineWidth=6;g.stroke();      // corpo della lama
 g.strokeStyle='#ffffff';g.lineWidth=2.6;g.beginPath();g.moveTo(17,0);g.lineTo(61,0);g.stroke();   // anima
 g.restore();
 g.fillStyle='#111111';g.strokeStyle='#333333';g.lineWidth=1.5;g.fillRect(10,-9,6,18);g.strokeRect(10,-9,6,18)}   // stessa elsa di drawBlade, sopra la base della lama

function drawSlash(sl){
 const o = sl.id === NET.id ? P : (others[sl.id] || (sl.id >= 1000 ? units.find(v => v.id === sl.id) : null));
 if(!o) return;
 if(sl.al!=null){alnSlashDraw(sl,o);return}   // alieno: graffi o morso al posto della lama
 const u = sl.t / sl.life;
 const A0 = sl.a - slArc(sl), A1 = sl.a + slArc(sl);

 ctx.save();
 ctx.translate(o.x, o.y);
 ctx.globalAlpha = 1.0; 

 const currentAngle = A0 + (A1 - A0) * u;
 ctx.rotate(currentAngle);
 // Scala il fendente (Grunt ridotto: MECH_SCALE; Air: 1) → lama più corta e più sottile
 const sc = (sl.sc || 1)*US;   // scala degli esterni (la pala dell'escavatore ha già VK dentro sl.sc)
 if(sc!==1) ctx.scale(sc, sc);

 const cPrimary = COLS[o.ci || 0][0];
 if(o.pl&&o.vid>=0&&VEH_T[o.vk]&&VEH_T[o.vk].mel){ctx.restore();return}   // escavatore: il colpo è il braccio stesso, disegnato da artExcav mentre ruota

 if(sl.pb) drawPlasmaBlade(ctx, cPrimary);   // Plasmablade: lama di energia del colore del giocatore
 else drawBlade(ctx);   // stesso disegno della spada tenuta in mano dallo swordman

 ctx.restore();
}
// ===== bersagli e oggetti di missione =====
function drawMark(o){if(OBS_CLN)return;const hw=o.w/2,hh=o.h/2,pu=.5+.5*Math.sin(performance.now()/260);
 if(o.rb){ctx.fillStyle='#ffb000';for(let y=-hh;y<hh-1;y+=24)ctx.fillRect(-hw,y,o.w,12);ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.strokeRect(-hw,-hh,o.w,o.h);return}
 if(o.bar||o.arm||o.sb){ctx.save();ctx.setLineDash([16,10]);ctx.strokeStyle=o.arm?'#3fd05a':o.sb?SB_TYPES[o.sb].c:'#ff3b3b';ctx.lineWidth=5;for(const q of o.pr){qpath(ctx,q,4);ctx.stroke()}ctx.restore()}
 ctx.save();ctx.rotate(-o.a);const R0=Math.min(26,Math.min(o.w,o.h)*.28);
 if(o.bar){ctx.fillStyle='#b01818';ctx.strokeStyle='#fff';ctx.lineWidth=3;circle(0,0,R0);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?R0*.28:R0*.65;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill()}
 else if(o.arm){ctx.fillStyle='#10261a';ctx.strokeStyle='#3fd05a';ctx.lineWidth=3;circle(0,0,R0);ctx.stroke();   // armi incrociate
  ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-R0*.5,-R0*.5);ctx.lineTo(R0*.5,R0*.5);ctx.moveTo(R0*.5,-R0*.5);ctx.lineTo(-R0*.5,R0*.5);ctx.stroke();
  ctx.fillStyle='#3fd05a';circle(0,0,R0*.2)}
 else if(o.sb){const c=SB_TYPES[o.sb].c;ctx.fillStyle='#14181c';ctx.strokeStyle=c;ctx.lineWidth=3;circle(0,0,R0);ctx.stroke();ctx.fillStyle=c;ctx.lineCap='round';
  if(o.sb=='pol'){ctx.beginPath();ctx.moveTo(0,-R0*.62);ctx.lineTo(R0*.5,-R0*.4);ctx.lineTo(R0*.42,R0*.2);ctx.lineTo(0,R0*.62);ctx.lineTo(-R0*.42,R0*.2);ctx.lineTo(-R0*.5,-R0*.4);ctx.closePath();ctx.fill()}   // distintivo
  else if(o.sb=='pri'){ctx.beginPath();for(const k of[-.35,0,.35]){ctx.moveTo(R0*k,-R0*.55);ctx.lineTo(R0*k,R0*.55)}ctx.moveTo(-R0*.55,-R0*.55);ctx.lineTo(R0*.55,-R0*.55);ctx.moveTo(-R0*.55,R0*.55);ctx.lineTo(R0*.55,R0*.55);ctx.stroke()}   // sbarre
  else{const im=upImg({id:'sb:'+o.sb,col:c,ic:SB_TYPES[o.sb].ic||UPGRADES.find(u=>u.id==SB_TYPES[o.sb].up).ic});if(im.complete&&im.naturalWidth)ctx.drawImage(im,-R0*.65,-R0*.65,R0*1.3,R0*1.3)}}   // icona dell'upgrade che regala
 else if(o.vipB){ctx.strokeStyle='rgba(94,224,192,'+(.4+.5*pu)+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,R0+8+10*pu,0,TAU);ctx.stroke();ctx.fillStyle='#e8fff9';circle(0,0,R0);ctx.fillStyle='#1b7a64';ctx.fillRect(-R0*.18,-R0*.62,R0*.36,R0*1.24);ctx.fillRect(-R0*.62,-R0*.18,R0*1.24,R0*.36)}
 else if(o.tg){const col=o.tg=='plant'?'#ffd23f':o.tg=='radar'?'#7fd0ff':'#6fe0c0';ctx.strokeStyle='rgba(255,70,70,'+(.4+.5*pu)+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,R0+8+8*pu,0,TAU);ctx.stroke();
  ctx.fillStyle='#14181c';circle(0,0,R0);ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=col;
  if(o.tg=='plant'){ctx.beginPath();ctx.moveTo(R0*.15,-R0*.7);ctx.lineTo(-R0*.45,R0*.1);ctx.lineTo(-R0*.02,R0*.1);ctx.lineTo(-R0*.2,R0*.7);ctx.lineTo(R0*.45,-R0*.15);ctx.lineTo(R0*.02,-R0*.15);ctx.closePath();ctx.fill()}
  else if(o.tg=='radar'){ctx.beginPath();ctx.arc(0,R0*.2,R0*.5,Math.PI*1.1,Math.PI*1.9);ctx.stroke();ctx.beginPath();ctx.moveTo(0,R0*.2);ctx.lineTo(0,-R0*.45);ctx.stroke();circle(0,-R0*.5,R0*.12)}
  else{ctx.beginPath();ctx.moveTo(0,-R0*.65);ctx.bezierCurveTo(R0*.6,-R0*.05,R0*.45,R0*.6,0,R0*.6);ctx.bezierCurveTo(-R0*.45,R0*.6,-R0*.6,-R0*.05,0,-R0*.65);ctx.fill()}}
 ctx.restore()}
// camion del convoglio (missione Scorta il convoglio) e furgone dei VIP (missione Guardia di sicurezza): disegnato una volta sola in un'immagine (2× per la nitidezza)
// cassone con telone a centine, stella militare, sponda con luci posteriori, 6 ruote, tubo di scarico, cabina con parabrezza, specchietti, cofano con griglia e fari; davanti = +x
const CONV_IW=80,CONV_IH=40;
// ===== camion della tecnologia (missione 12, all'aperto): trasporto blindato di una corporazione, con il carico a vista (capsula e casse) · stesse misure del camion del traffico =====
function artTechTruck(g){const B=SF_BOX(62,22,3);SF_SH(g,B);CIV_WH(g,[-22,-8,22],22);
 SF_P(g,SF_BOX(44,22,2,-9),'#2a2e35');   // telaio del vano
 g.fillStyle='#0d1820';g.fillRect(-28,-8,36,16);   // vano trasparente
 g.fillStyle='#3a4049';g.strokeStyle='#111';g.lineWidth=.6;for(const[x,y]of[[-27,-7.4],[-27,1.6],[1.5,-7.4],[1.5,1.6]]){g.fillRect(x,y,5.6,5.8);g.strokeRect(x,y,5.6,5.8)}   // casse
 g.fillStyle='#1f2a33';g.beginPath();g.ellipse(-10,0,9.6,4.6,0,0,TAU);g.fill();g.strokeStyle='#5a6672';g.lineWidth=.8;g.stroke();   // capsula
 g.strokeStyle='rgba(120,200,255,.35)';g.lineWidth=.5;g.beginPath();for(let x=-26;x<8;x+=4){g.moveTo(x,-8);g.lineTo(x+3,8)}g.stroke();   // riflessi della copertura
 for(let k=0;k<4;k++){g.fillStyle=k%2?'#111':'#ffc21a';g.beginPath();g.moveTo(-31,-11+k*5.5);g.lineTo(-29,-11+k*5.5);g.lineTo(-29,-8+k*5.5);g.lineTo(-31,-5.5+k*5.5);g.closePath();g.fill()}   // bande di pericolo sul retro
 SF_P(g,[[31,-6],[31,6],[28,10],[13,10],[13,-10],[28,-10]],'#d9a520');   // cabina gialla della corporazione
 g.fillStyle='#1d2026';g.fillRect(13,-10,2,20);g.fillStyle='#16202a';g.fillRect(25,-7,3,14);   // giunto, parabrezza a feritoia
 g.fillStyle='#c8d0d8';g.beginPath();g.arc(19,0,3,0,TAU);g.fill();g.strokeStyle='#111';g.lineWidth=.6;g.stroke();g.strokeStyle='#c8d0d8';g.beginPath();g.moveTo(19,0);g.lineTo(15,-7);g.stroke()}   // cupola dei sensori e antenna
function emTechTruck(g){SF_GL(g,-18,0,-2,0,'#5ff2ff',2.2);g.fillStyle='#bff9ff';g.beginPath();g.ellipse(-10,0,4,1.4,0,0,TAU);g.fill();   // capsula accesa
 for(const[x,y]of[[-27,-7.4],[-27,1.6],[1.5,-7.4],[1.5,1.6]])SF_GL(g,x+1,y+2.9,x+4.6,y+2.9,'#3cdcff',.5);
 SF_GL(g,30.6,-5,30.6,-2,'#f4fbff',.8);SF_GL(g,30.6,2,30.6,5,'#f4fbff',.8);g.fillStyle='#ffb02e';g.fillRect(17.6,-10.4,1.8,1.4)}
// ===== convoglio: trasporto corazzato pesante (piastre inclinate, feritoie, torretta di sorveglianza) · furgone dei VIP: berlina corazzata nera, bassa e affusolata =====
function convArt(g){const rr=(x,y,w,h,r,f,s,lw)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=f;g.fill();if(s){g.strokeStyle=s;g.lineWidth=lw||1.2;g.stroke()}};
 const B=[[34,-8],[34,8],[30,13],[-28,13],[-32,9],[-32,-9],[-28,-13],[30,-13]];SF_SH(g,B);
 for(const x of[-23,-13,22])for(const s of[-1,1])rr(x-4.5,s>0?11:-16,9,5,1.5,'#141414');   // ruote
 for(const s of[-1,1]){g.fillStyle='#2e352e';g.fillRect(-30,s>0?11.5:-15,56,3.5);g.fillStyle='rgba(0,0,0,.35)';for(let x=-26;x<26;x+=8)g.fillRect(x,s>0?11.5:-15,.8,3.5)}   // piastre laterali sopra le ruote
 SF_P(g,B,'#4c5b4b',1.4);
 SF_P(g,[[8,-10],[8,10],[-26,10],[-29,7],[-29,-7],[-26,-10]],'#3e4b3e',.9);   // modulo del carico rialzato
 SF_PL(g,[[[-17,-10],[-17,10]],[[-5,-10],[-5,10]],[[-29,0],[8,0]]]);
 g.fillStyle='rgba(255,255,255,.25)';for(const x of[-27,-15,-3,6])for(const y of[-9,9])g.fillRect(x,y-.4,.8,.8);   // bulloni
 g.fillStyle='#2b342b';g.beginPath();g.arc(-20,0,5.4,0,TAU);g.fill();g.strokeStyle='#111';g.lineWidth=1;g.stroke();g.fillStyle='#1a1f1a';g.fillRect(-20,-1.2,8,2.4);g.fillStyle='#ff4a3a';g.fillRect(-17.5,-.6,1.2,1.2);   // torretta di sorveglianza
 SF_P(g,[[33,-6],[33,6],[29,10],[11,10],[11,-10],[29,-10]],'#55665a',1.2);   // cabina inclinata
 rr(14.5,-6,5,12,1,'#2d382f');   // base della barra di luci
 g.fillStyle='#14202a';g.fillRect(25,-8,1.6,16);g.fillRect(27.6,-7,1.6,14);   // feritoie di guida
 g.fillStyle='#232823';g.fillRect(33,-9,2,18);g.fillStyle='#fff3c0';g.fillRect(33.6,-8,1.4,3);g.fillRect(33.6,5,1.4,3);   // paraurti e fari
 g.fillStyle='rgba(255,243,192,.18)';for(const y of[-6.5,6.5]){g.beginPath();g.moveTo(35,y-1.6);g.lineTo(40,y-4.5);g.lineTo(40,y+4.5);g.lineTo(35,y+1.6);g.closePath();g.fill()}
 g.fillStyle='#ff3030';g.fillRect(-32.6,-8,1.2,3);g.fillRect(-32.6,5,1.2,3)}
function vanArt(g){const B=[[29,-5],[29,5],[23,10],[-23,10],[-29,6],[-29,-6],[-23,-10],[23,-10]];SF_SH(g,B);
 for(const x of[-17,17])for(const s of[-1,1]){g.fillStyle='#0e0f12';g.fillRect(x-4,s>0?8.5:-11.5,8,3)}
 const gr=g.createLinearGradient(0,-10,0,10);gr.addColorStop(0,'#3a3f48');gr.addColorStop(.35,'#16181d');gr.addColorStop(1,'#0b0c0f');SF_P(g,B,gr,1.2);   // carrozzeria nera lucida
 g.fillStyle='#22395a';SF_P(g,[[14,-7],[14,7],[-18,7],[-21,5],[-21,-5],[-18,-7]],'#22395a',0);   // tetto in vetro scuro (più chiaro della carrozzeria: prima #0c1624)
 g.fillStyle='rgba(140,190,255,.22)';g.beginPath();g.moveTo(10,-6);g.lineTo(2,-6);g.lineTo(-6,5);g.lineTo(2,5);g.closePath();g.fill();   // riflesso
 g.fillStyle='#22262e';g.fillRect(1,-6,5,12);   // base della barra di luci
 g.fillStyle='#2a2e36';g.fillRect(20,-6,6,12);SF_PL(g,[[[20,-6],[26,0]],[[20,6],[26,0]]]);   // cofano a punta
 g.fillStyle='#ff3030';g.fillRect(-29.4,-5,1,3);g.fillRect(-29.4,2,1,3)}
function vanEm(g){SF_GL(g,-22,-10.3,22,-10.3,'#3c7dff',.7);SF_GL(g,-22,10.3,22,10.3,'#3c7dff',.7);SF_GL(g,28.6,-4,28.6,-1.5,'#f4fbff',.8);SF_GL(g,28.6,1.5,28.6,4,'#f4fbff',.8)}
// immagini pronte: 0 convoglio, 1 furgone dei VIP (rifatte solo quando cambia il crepuscolo o il tema) · il furgone ha le strisce blu sempre accese
const CONV_C=[null,null];
function convMk(v){const dk=duskOn()?1+(M.th|0):0;let c=CONV_C[v];if(c&&c._dk===dk)return c;const S=2;c=document.createElement('canvas');c.width=CONV_IW*S;c.height=CONV_IH*S;const g=c.getContext('2d');g.setTransform(S,0,0,S,CONV_IW*S/2,CONV_IH*S/2);
 (v?vanArt:convArt)(g);if(v)vanEm(g);c._dk=dk;if(dk){duskTint(c,[.6,.66,.8]);if(v){g.setTransform(S,0,0,S,CONV_IW*S/2,CONV_IH*S/2);vanEm(g)}}return CONV_C[v]=c}
const convImg=()=>convMk(0),vanImg=()=>convMk(1);
// transpallet con piccolo bancale (mappe interne, missioni 1 e 12): tech 0 = cassa militare · tech 1 = carico tecnologico
const TPAL_IW=52,TPAL_IH=30,TPAL_IMG=[];
function tpalImg(tech){tech=tech?1:0;if(TPAL_IMG[tech])return TPAL_IMG[tech];
 const S=2,c=document.createElement('canvas');c.width=TPAL_IW*S;c.height=TPAL_IH*S;const g=c.getContext('2d');g.setTransform(S,0,0,S,TPAL_IW*S/2,TPAL_IH*S/2);
 const rr=(x,y,w,h,r,f,s,lw)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=f;g.fill();if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
 // ombra a terra
 g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.roundRect(-21,-8.5,25,21,2);g.roundRect(3,-7.5,16,19,4);g.fill();
 // forche in acciaio e rulli posteriori
 for(const y of[-7.8,4.3]){rr(-23.5,y,28,3.5,.8,'#8a929c','#181c20',.9);g.fillStyle='#222';g.fillRect(-22.5,y+.6,2.8,2.3)}
 // piccolo bancale in legno (traverse + doghe con fessure da cui si intravedono le forche)
 for(const x of[-20.5,-11,-1.5])g.fillStyle='#6b4c2a',g.fillRect(x,-10.5,3,21);
 for(const y of[-10.2,-6,-1.8,2.4,6.6]){rr(-21,y,23,3.3,.4,'#b88c52','#7a582e',.6)}
 // carico legato sopra il bancale
 if(tech){
  rr(-18,-8,16,16,2,'#2d3b4e','#11161e',1.1);g.fillStyle='#43566e';g.fillRect(-15.5,-5.5,11,11);
  g.fillStyle='#ffd23f';for(const[cx,cy]of[[-17,-7],[-4,-7],[-17,5],[-4,5]])g.fillRect(cx,cy,2,2);
  g.fillStyle='#5cf2ff';g.fillRect(-12,-2.5,4,5);
 }else{
  rr(-18,-8,15.5,16,1.5,'#4f6e45','#1b2619',1.1);g.fillStyle='#618456';g.fillRect(-15.5,-5.5,10.5,11);
  g.fillStyle='#e9eee4';g.fillRect(-11.5,-1,3.5,2);g.fillRect(-10.75,-1.75,2,3.5);
 }
 for(const x of[-14.5,-6.5]){g.fillStyle='#1d1f22';g.fillRect(x,-10.6,1.6,21.2)}   // cinghie di fissaggio
 // gruppo motore / testata frontale (+x)
 rr(3,-9.5,14.5,19,4,'#e09f1f','#181c20',1.2);
 g.fillStyle='#f3c24d';g.fillRect(5,-8.5,10,2);                                   // riflesso
 rr(5.5,-6,6.5,12,1.5,'#2a2f36','#14171c',.8);g.fillStyle='#7dff8a';g.fillRect(7.5,-4.5,2,2);   // vano batteria e LED
 g.fillStyle='#22252a';g.fillRect(15.5,-8,2.8,16);                                 // paraurti frontale
 g.fillStyle='#fff3c0';g.fillRect(17,-6.5,1.6,3);g.fillRect(17,3.5,1.6,3);         // fari
 g.fillStyle='rgba(255,243,192,.18)';for(const y of[-5,5]){g.beginPath();g.moveTo(18.6,y-1.4);g.lineTo(24,y-3.8);g.lineTo(24,y+3.8);g.lineTo(18.6,y+1.4);g.closePath();g.fill()}
 // timone di guida
 g.fillStyle='#1a1d22';g.fillRect(1,-1,5,2);rr(0,-4.5,2.4,9,1,'#252930','#111',.7);g.fillStyle='#ff4a4a';g.fillRect(.5,-1.5,1.4,3);
 return TPAL_IMG[tech]=c}
function drawAlly(a,kind){ctx.save();ctx.translate(a.x,a.y);{const k=(kind=='conv'||kind=='van')?US*VK:US;if(k!==1)ctx.scale(k,k)}   // scala degli esterni: camion come i veicoli, VIP come gli omini
 if(kind=='conv'||kind=='van'){ctx.rotate(a.h||0);
  if(kind=='conv'&&M&&M.hi){
   ctx.drawImage(tpalImg(0),-TPAL_IW/2,-TPAL_IH/2,TPAL_IW,TPAL_IH);
   const b=Math.floor(performance.now()/200)%2;for(const[y,on,c]of[[-3,b,'#4aa3ff'],[3,!b,'#ff4a4a']]){if(on){ctx.globalAlpha=.35;ctx.fillStyle=c;circle(13,y,5.5);ctx.globalAlpha=1}ctx.fillStyle=on?c:'#2a3340';circle(13,y,2)}
  }else{
   const vn=kind=='van',lx=vn?3.5:17;ctx.drawImage(vn?vanImg():convImg(),-CONV_IW/2,-CONV_IH/2,CONV_IW,CONV_IH);   // convoglio corazzato o furgone dei VIP (immagini pronte) + barra di luci lampeggianti sul tetto
   const b=Math.floor(performance.now()/200)%2;for(const[y,on,c]of[[-4,b,'#4aa3ff'],[4,!b,'#ff4a4a']]){if(on){ctx.globalAlpha=.35;ctx.fillStyle=c;circle(lx,y,7);ctx.globalAlpha=1}ctx.fillStyle=on?c:'#2a3340';circle(lx,y,2.4)}
  }}
 else{
  // 1. Anello radar / localizzatore tattico alleato (pulsante)
  const pu=.5+.5*Math.sin(performance.now()/220);
  ctx.strokeStyle='rgba(94,224,192,'+(.35+.35*pu)+')';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,15+2*pu,0,TAU);ctx.stroke();

  // 2. Figura umana (Scienziato / Dirigente Civile)
  ctx.save();
  ctx.rotate(a.h||0);
  
  // Ombra a terra
  ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(-1,2,7,4.5,0,0,TAU);ctx.fill();

  // Soprabito / Camice da laboratorio e busto
  ctx.fillStyle='#e8eef5';ctx.strokeStyle='#111';ctx.lineWidth=1;
  ctx.beginPath();ctx.ellipse(-2,0,4.5,7.5,0,0,TAU);ctx.fill();ctx.stroke();
  
  // Colletto scuro e badge / cravatta tecnologica
  ctx.fillStyle='#1e293b';ctx.beginPath();ctx.moveTo(-1,-2.5);ctx.lineTo(2,0);ctx.lineTo(-1,2.5);ctx.fill();
  ctx.strokeStyle='#00e5ff';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-1.5);ctx.lineTo(2,0);ctx.lineTo(0,1.5);ctx.stroke();

  // Braccio sinistro
  ctx.fillStyle='#d5dee8';ctx.beginPath();ctx.ellipse(0,-6.5,3.2,1.8,-.2,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='#f1c27d';circle(2.6,-6.5,1.2);

  // Braccio destro con valigetta dati di ricerca (datapad / briefcase)
  ctx.fillStyle='#d5dee8';ctx.beginPath();ctx.ellipse(0,6.5,3.2,1.8,.2,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='#f1c27d';circle(2.6,6.5,1.2);
  ctx.fillStyle='#1a202c';ctx.strokeStyle='#4a5568';ctx.lineWidth=.8;
  ctx.beginPath();ctx.rect(0,5.8,7,3.5);ctx.fill();ctx.stroke();
  ctx.fillStyle='#00e5ff';ctx.fillRect(4.5,6.3,1.5,2.5); // LED di sicurezza dati

  // Testa, capigliatura e occhiali/visore olografico
  ctx.fillStyle='#f1c27d';circle(0,0,3.6); // Viso
  ctx.fillStyle='#334155';ctx.beginPath();ctx.arc(-.8,0,3.8,Math.PI*.35,Math.PI*1.65);ctx.fill(); // Capelli
  ctx.fillStyle='#d4935e';circle(3.2,0,1); // Naso / sguardo in avanti
  ctx.strokeStyle='#00e5ff';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(2.2,-2);ctx.lineTo(2.8,-.8);ctx.lineTo(2.8,.8);ctx.lineTo(2.2,2);ctx.stroke(); // Visore/occhiali
  ctx.restore()}
 ctx.restore();
 if(kind=='van')return;   // furgone dei VIP: barra della vita e scritta 'VIP n' le disegna già la missione Guardia di sicurezza (AGmis.js)
 const tp=kind=='conv'&&M&&M.hi,bw=kind=='conv'?(tp?42:60):34,by=a.y-(kind=='conv'?(tp?24:32):24);
 ctx.fillStyle='#222';ctx.fillRect(a.x-bw/2,by,bw,5);
 ctx.fillStyle='#4aa3ff';ctx.fillRect(a.x-bw/2,by,bw*clamp(a.hp/a.mhp,0,1),5);
 if(kind!='conv'){ctx.fillStyle='#5ee0c0';ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText('VIP',a.x,by-4)}}
function cratSpr(){if(CRAT_S.length)return;
 // cratere bruciato: macchia di fuliggine sfumata e irregolare, raggi di bruciatura che partono dal centro, buca con il bordo di terra smossa, pochi detriti (prima: anelli di pallini)
 for(let v=0;v<3;v++)CRAT_S.push((()=>{
  const s=128,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');g.translate(s/2,s/2);const R=rng(311+v),H=s/2;
  for(let i=0;i<9;i++){const a=R()*TAU,d=s*.05+R()*s*.16,rr=s*(.16+R()*.12),G=g.createRadialGradient(Math.cos(a)*d,Math.sin(a)*d,0,Math.cos(a)*d,Math.sin(a)*d,rr);
   G.addColorStop(0,'rgba(20,17,14,.55)');G.addColorStop(1,'rgba(20,17,14,0)');g.fillStyle=G;g.fillRect(-H,-H,s,s)}   // fuliggine sfumata, bordo irregolare
  g.lineCap='round';for(let i=0;i<26;i++){const a=i/26*TAU+R()*.18,r0=s*(.16+R()*.05),r1=s*(.3+R()*.17),w=s*(.012+R()*.022);g.strokeStyle='rgba(16,13,11,'+(.35+R()*.35).toFixed(2)+')';g.lineWidth=w;g.beginPath();g.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(a+(R()-.5)*.1)*r1,Math.sin(a+(R()-.5)*.1)*r1);g.stroke()}   // raggi di bruciatura
  let G=g.createRadialGradient(0,0,0,0,0,s*.22);G.addColorStop(0,'#0b0908');G.addColorStop(.7,'#16120f');G.addColorStop(1,'rgba(22,18,15,0)');g.fillStyle=G;g.beginPath();g.arc(0,0,s*.22,0,TAU);g.fill();   // buca
  g.strokeStyle='rgba(92,78,64,.55)';g.lineWidth=s*.022;g.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,rr=s*(.18+(R()-.5)*.025);i?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();g.stroke();   // bordo di terra smossa
  g.strokeStyle='rgba(150,130,110,.25)';g.lineWidth=s*.008;g.beginPath();g.arc(-s*.01,-s*.01,s*.19,Math.PI*.95,Math.PI*1.6);g.stroke();   // luce sul bordo
  for(let i=0;i<12;i++){const a=R()*TAU,d=s*(.2+R()*.24),w=s*(.012+R()*.02);g.fillStyle=['#3a3028','#4a4038','#2a2420','#6a5e52'][i%4];g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(R()*TAU);g.fillRect(-w,-w*.6,w*2,w*1.2);g.restore()}   // detriti
  return c;
 })())}
function foamSpr(){if(FOAM_S.length)return;
 for(let v=0;v<3;v++)FOAM_S.push((()=>{
  const s=128,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');g.translate(s/2,s/2);const R=rng(311+v);
  // alone esterno: chiazze bianche irregolari sparse (come il cratere, ma bianco)
  for(let i=0;i<20;i++){const a=R()*TAU,d=s*.14+R()*s*.30,rr=s*.04+R()*s*.06;
   g.fillStyle=['#eaf4fa','#d6e8f2','#ffffff','#c9dfeb'][i%4];g.globalAlpha=.5+.4*R();
   g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,rr,0,TAU);g.fill()}
  g.globalAlpha=1;
  // nucleo centrale bianco (doppio strato, come il cratere scuro)
  g.fillStyle='#ffffff';g.beginPath();g.arc(0,0,s*.24,0,TAU);g.fill();
  g.fillStyle='#e6f2fa';g.beginPath();g.arc(0,0,s*.19,0,TAU);g.fill();
  // anello di spruzzi a raggiera
  for(let i=0;i<22;i++){const a=i/22*TAU+R()*.2,d=s*.24+R()*s*.06;
   g.fillStyle=i%3===0?'#ffffff':i%3===1?'#dfeef7':'#f2f8fc';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,s*.035+R()*s*.015,0,TAU);g.fill()}
  // detriti / gocce bianche
  for(let i=0;i<28;i++){const a=R()*TAU,d=s*.12+R()*s*.26;
   g.fillStyle=['#ffffff','#d0e4ef','#eaf4fa','#c0d8e5','#f8fdff'][i%5];g.globalAlpha=.5+.5*R();
   g.fillRect(Math.cos(a)*d-1.5,Math.sin(a)*d-1.5,2+R()*3,2+R()*3)}
  g.globalAlpha=1;
  return c;
 })());
 // copie colorate (palude, fango, polvere): stessa sagoma, tinta col colore di FOAM_K mantenendo un po' delle sfumature
 for(let k=1;k<FOAM_K.length;k++)for(let v=0;v<3;v++){const src=FOAM_S[v],c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d');
  g.drawImage(src,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=.85;g.fillStyle=FOAM_K[k];g.fillRect(0,0,c.width,c.height);FOAM_S.push(c)}}
const civEm=(g,n,col)=>{const f=CIV_EM[n];if(f&&civArt(n)===CIV_DRAW[n])f(g,col)};   // parti luminose del mezzo (solo i disegni di città: i temi hanno i loro)
const CIVS={},CIV_BEAM=34;
// risoluzione delle immagini del traffico: q pixel per pixel del mondo (prima 1: in partita l'immagine veniva stirata e sembrava meno dettagliata dei mezzi parcheggiati, che sono già alla risoluzione dello schermo)
const civQ=()=>typeof MOBILE!=='undefined'&&MOBILE?3:4,PED_Q=2;   // PED_Q: lo stesso per gli omini (prima 1,5 pixel per unità: sfocati)
function civVI(g,im){const q=im.q||1,w=im.width/q,h=im.height/q;g.drawImage(im,-w/2,-h/2,w,h)}   // disegna un'immagine del traffico alla sua grandezza nel mondo   // CIV_BEAM: quanto escono i fari dal muso (le immagini si allargano da entrambi i lati, così il centro non cambia)
// fari e luci rosse del traffico al crepuscolo, dentro l'immagine dell'auto: in partita non costano nulla
function civLights(cv,t){const g=cv.getContext('2d'),l=(t.l||t.w-6)/2,w=(t.h-8)/2,S=CIV_SV*(cv.q||1);g.save();g.setTransform(S,0,0,S,cv.width/2,cv.height/2);g.globalCompositeOperation='destination-over';
 for(const s of[-1,1]){const y=s*w*.55,G2=g.createLinearGradient(l-2,0,l+CIV_BEAM-3,0);G2.addColorStop(0,'rgba(255,238,196,.5)');G2.addColorStop(1,'rgba(255,230,180,0)');g.fillStyle=G2;g.beginPath();g.moveTo(l-2,y-1.5);g.lineTo(l+CIV_BEAM-3,y-7);g.lineTo(l+CIV_BEAM-3,y+7);g.lineTo(l-2,y+1.5);g.closePath();g.fill()}
 g.globalCompositeOperation='source-over';for(const s of[-1,1]){g.fillStyle='#fff3cf';g.fillRect(l-1.8,s*w*.6-1.4,1.8,2.8);g.fillStyle='rgba(255,50,36,.35)';g.beginPath();g.arc(-l,s*w*.6,3.4,0,TAU);g.fill();g.fillStyle='#ff4a36';g.fillRect(-l,s*w*.6-1.6,1.6,3.2)}g.restore()}
// pezzi comuni: ombra, ruote (xs = centri, w = larghezza carrozzeria), carrozzeria
const CIV_WH=(g,xs,w)=>{g.fillStyle='#111';for(const x of xs){g.fillRect(x-4,-w/2-3,8,4);g.fillRect(x-4,w/2-1,8,4)}g.fillStyle='rgba(255,255,255,.13)';for(const x of xs)for(let k=-3;k<4;k+=1.5){g.fillRect(x+k-.25,-w/2-2.8,.5,1.6);g.fillRect(x+k-.25,w/2+1.2,.5,1.6)}};   // ruote con il battistrada
const CIV_BODY=(g,col,l,w,r)=>{g.fillStyle=col;g.strokeStyle='#111';g.lineWidth=1.2;g.beginPath();g.roundRect(-l/2,-w/2,l,w,r);g.fill();g.stroke()};
// ===== pezzi dei mezzi "sci-fi" (traffico, camion della tecnologia, convoglio, furgone dei VIP): sagome smussate, linee dei pannelli, strisce luminose =====
const SF_BOX=(l,w,c,dx)=>{dx=dx||0;const a=l/2,b=w/2;return[[dx+a,-b+c],[dx+a,b-c],[dx+a-c,b],[dx-a+c,b],[dx-a,b-c],[dx-a,-b+c],[dx-a+c,-b],[dx+a-c,-b]]};   // rettangolo con gli angoli tagliati
const SF_P=(g,P,f,lw)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=f;g.fill();if(lw!==0){g.strokeStyle='#111';g.lineWidth=lw||1.2;g.stroke()}};   // poligono pieno con il bordo
const SF_SH=(g,P)=>{g.save();g.translate(1.2,1.4);SF_P(g,P,'rgba(0,0,0,.3)',0);g.restore()};   // ombra
const SF_PL=(g,L)=>{g.strokeStyle='rgba(0,0,0,.32)';g.lineWidth=.6;g.beginPath();for(const s of L){g.moveTo(s[0][0],s[0][1]);g.lineTo(s[1][0],s[1][1])}g.stroke()};   // linee dei pannelli
const SF_GL=(g,x0,y0,x1,y1,c,w)=>{g.lineCap='round';g.strokeStyle=c;g.globalAlpha=.3;g.lineWidth=(w||.8)*3.2;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.globalAlpha=1;g.lineWidth=w||.8;g.stroke();g.lineCap='butt'};   // striscia luminosa (alone + filo)
// parti luminose di ogni mezzo del traffico: si disegnano sopra la carrozzeria e, al crepuscolo, di nuovo dopo l'oscuramento (restano accese)
const SF_NEON=col=>({'#d62828':'#ff5a5a','#f77f00':'#ffc04a','#7b2cbf':'#c98bff'})[col]||'#3cdcff';
const CIV_EM={
 sportiva:(g,col)=>{const n=SF_NEON(col);SF_GL(g,-10,-6.4,3,-6.4,n,.6);SF_GL(g,-10,6.4,3,6.4,n,.6);SF_GL(g,20.8,-6.4,20.8,-4.4,'#f4fbff',.8);SF_GL(g,20.8,4.4,20.8,6.4,'#f4fbff',.8);g.fillStyle='#ff3b3b';g.fillRect(-20.8,-7,1,3.4);g.fillRect(-20.8,3.6,1,3.4);g.fillStyle='#ff9a3a';g.fillRect(8.6,-8.1,.9,.9);g.fillRect(8.6,7.2,.9,.9)},   // neon sotto le portiere, fari nel rostro, fanali, braci negli scarichi
 pickup:g=>{SF_GL(g,-10.5,-3,-4.5,-3,'#7dff8a',.9);SF_GL(g,-2,-8.5,-2,8.5,'#ffd36a',.5)},
 autobus:g=>{for(const y of[-10.4,10.4])for(let x=-30;x<26;x+=6)SF_GL(g,x,y,x+4,y,'#9fe4ff',.8);SF_GL(g,34.4,-7,34.4,7,'#ffb02e',.9)},
 camion:g=>{SF_GL(g,-30,-10.6,10,-10.6,'#3cdcff',.6);SF_GL(g,-30,10.6,10,10.6,'#3cdcff',.6);g.fillStyle='#ffb02e';g.fillRect(14,-8.5,1.6,1.6);g.fillRect(14,6.9,1.6,1.6)},
 jeep:g=>{SF_GL(g,17.6,-5,17.6,-2,'#f4fbff',.8);SF_GL(g,17.6,2,17.6,5,'#f4fbff',.8)},
 blindato:g=>{SF_GL(g,18.8,-5,18.8,5,'#ff4a3a',.6);g.fillStyle='#ff4a3a';g.fillRect(4.6,-1.2,2.4,2.4)},
 polizia:(g,col)=>{const b=col!=='#1c2a4a'?'#3c7dff':'#7fb0ff';g.fillStyle='#ff3030';g.fillRect(-4.4,-6.4,3.8,5.6);g.fillStyle=b;g.fillRect(-4.4,.8,3.8,5.6);SF_GL(g,-14,-9.4,12,-9.4,b,.5);SF_GL(g,-14,9.4,12,9.4,b,.5)},
 pompieri:g=>{g.fillStyle='#ff3030';g.fillRect(21,-7,2.4,5);g.fillStyle='#f4f4f4';g.fillRect(21,2,2.4,5);SF_GL(g,-34,-11.6,18,-11.6,'#ffcf4a',.5);SF_GL(g,-34,11.6,18,11.6,'#ffcf4a',.5)},
 ambulanza:g=>{g.fillStyle='#ff3030';g.fillRect(9.4,-6.5,2.2,5.5);g.fillStyle='#2a6aff';g.fillRect(9.4,1,2.2,5.5);SF_GL(g,-14,0,-2,0,'#ff3a3a',1.6);SF_GL(g,-8,-5,-8,5,'#ff3a3a',1.6)},   // croce luminosa sul tetto
 militare:g=>{g.fillStyle='#ffb02e';g.fillRect(29,-8.5,1.4,1.4);g.fillRect(29,7.1,1.4,1.4);SF_GL(g,-30,-10.6,8,-10.6,'#7dff8a',.4)},
 portavalori:g=>{SF_GL(g,9,-2.2,9,2.2,'#ffb02e',1.3);SF_GL(g,26.2,-7,26.2,-4.6,'#f4fbff',.8);SF_GL(g,26.2,4.6,26.2,7,'#f4fbff',.8);g.fillStyle='#ff3b3b';g.fillRect(-26.6,-7,1,2.6);g.fillRect(-26.6,4.4,1,2.6)}};   // lampeggiante arancio sulla cabina, fari, fanali
const CIV_DRAW={
 berlina:(g,col)=>{CIV_WH(g,[-10,12],18);CIV_BODY(g,col,38,18,4);   // Interceptor (Mad Max)
  //g.fillStyle='#9aa0a6';g.fillRect(-15,-10.5,13,1.6);g.fillRect(-15,8.9,13,1.6);    // scarichi laterali
  g.fillStyle='#1d2a36';g.fillRect(-4,-7,5,14);g.fillRect(-13,-6,4,12);              // parabrezza e lunotto
  g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-19,-8,3,16);                             // spoiler posteriore
  g.strokeStyle='#111';g.lineWidth=1;
  g.fillStyle='#b8bec4';g.fillRect(4,-4,9,8);g.strokeRect(4,-4,9,8);                // compressore che esce dal cofano
  g.fillStyle='#e6eaee';for(let x=5;x<13;x+=2)g.fillRect(x,-3.5,.9,7);
  g.fillStyle='#6a7077';g.fillRect(13,-2.5,4,5);g.strokeRect(13,-2.5,4,5);           // presa d'aria
  g.fillStyle='#ffe9a0';for(const y of[-6,-3,3,6]){g.beginPath();g.arc(18.4,y,1,0,TAU);g.fill()}},   // fari tondi doppi
 furgone:(g,col)=>{                                                     // furgone dell'A-Team
  g.fillStyle='#111';for(const x of[-14,14]){g.fillRect(x-4,-13,8,4);g.fillRect(x-4,9,8,4)}
  g.fillStyle='#c0201a';for(const x of[-14,14]){g.fillRect(x-2,-12.5,4,3);g.fillRect(x-2,9.5,4,3)}   // cerchi rossi
  CIV_BODY(g,col,46,20,3);
  g.fillStyle='#c0201a';g.beginPath();                                                 // fascia rossa che sale sul tetto
  g.moveTo(2,-10);g.lineTo(-12,-10);g.lineTo(-20,-6);g.lineTo(-20,6);g.lineTo(-12,10);g.lineTo(2,10);g.lineTo(2,7.5);g.lineTo(-11,7.5);g.lineTo(-17,4.5);g.lineTo(-17,-4.5);g.lineTo(-11,-7.5);g.lineTo(2,-7.5);g.closePath();g.fill();
  g.fillStyle='rgba(255,255,255,.14)';g.fillRect(-21,-6,18,12);                        // tetto del vano
  g.fillStyle='rgba(0,0,0,.45)';g.fillRect(4,-8,3,16);                                 // spoiler sul tetto
  g.fillStyle='#1d2a36';g.fillRect(12,-8,5,16);                                        // parabrezza
  g.fillStyle='#8a9096';g.fillRect(19,-8,3,16)},                                       // muso corto con griglia
 // ----- mezzi di servizio: polizia, ambulanza, vigili del fuoco e militare si attivano se colpiti (CIV_ARM in AGsim.js) -----,
 // ----- versioni "sci-fi" (berlina e furgone restano com'erano): sagome smussate, pannelli, parti luminose in CIV_EM -----
 sportiva:(g,col)=>{   // auto da combattimento originale: larga davanti e dietro (parafanghi gonfi), stretta in vita all'abitacolo, doppia riga sottile dal muso alla coda,
  // rostro dentato, prese d'aria sul cofano, lame sui fianchi, scarichi laterali, alettone · linea a cuneo aggressiva
  const H=[[22,-5.5],[20.5,-8],[16,-9.4],[9,-9.4],[4,-7.4],[-3,-6],[-9,-6.6],[-13,-9.2],[-19,-9.2],[-21,-7],[-21.5,0]],B=H.concat(H.slice(1,-1).reverse().map(p=>[p[0],-p[1]]));
  SF_SH(g,B);
  g.fillStyle='#111';for(const x of[-15.5,13])for(const y of[-1,1])g.fillRect(x-4.5,y>0?7.4:-11.4,9,4);   // ruote larghe sotto i parafanghi
  for(const y of[-1,1]){g.fillStyle='#8d949c';g.strokeStyle='#111';g.lineWidth=.6;for(let k=0;k<3;k++){const x=-6.5+k*3.6;g.beginPath();g.moveTo(x,y*6.2);g.lineTo(x+1.6,y*9.4);g.lineTo(x+2.6,y*6.3);g.closePath();g.fill();g.stroke()}}   // lame sui fianchi, nella vita stretta
  SF_P(g,B,col);                                                                                         // carrozzeria a clessidra
  for(const y of[-1,1])SF_P(g,[[19,y*7.4],[16,y*8.6],[9.5,y*8.6],[7,y*7.2],[15,y*6.4]],shade(col,.14),0); // spalle dei parafanghi anteriori (luce)
  for(const y of[-1,1])SF_P(g,[[-12.5,y*8.4],[-18.5,y*8.4],[-20,y*6.6],[-14,y*6.6]],shade(col,-.12),0);  // parafanghi posteriori (ombra)
  SF_P(g,[[4,-5.6],[0,-5.2],[0,5.2],[4,5.6]],'#16202a',.6);SF_P(g,[[-9.5,-5.2],[-12,-4.8],[-12,4.8],[-9.5,5.2]],'#16202a',.6);   // parabrezza e lunotto inclinati
  SF_P(g,[[0,-5.2],[-9.5,-5.2],[-9.5,5.2],[0,5.2]],shade(col,-.16),.7);                                  // tetto basso
  g.fillStyle='rgba(160,220,255,.35)';g.fillRect(1,-4.4,2,2.6);
  for(const y of[-1,1]){SF_P(g,[[15,y*3.4],[15,y*5.6],[9,y*6],[9,y*3.6]],'#2a2d32',.6);for(let k=0;k<3;k++){g.fillStyle='#111';g.fillRect(10+k*1.6,y>0?3.9:-5.7,.8,1.8)}}   // prese d'aria sul cofano (lasciano libere le righe)
  const st=shade(col,.55);g.fillStyle=st;for(const y of[-1.9,.9])g.fillRect(-21,y,42.5,1);g.fillStyle='rgba(0,0,0,.25)';for(const y of[-1.9,.9])g.fillRect(-21,y+1,42.5,.25);   // doppia riga sottile dal muso alla coda
  SF_PL(g,[[[4,-5.6],[4,5.6]],[[16,-9],[13,-6.4]],[[16,9],[13,6.4]],[[-13,-8.8],[-11,-6.6]],[[-13,8.8],[-11,6.6]]]);
  for(const[x,y]of[[17,-7.4],[17,7.4],[-17,-7.8],[-17,7.8]]){g.fillStyle='#c9ced6';g.fillRect(x-.5,y-.5,1,1)}   // bulloni
  g.fillStyle='#5a6068';g.strokeStyle='#111';g.lineWidth=.7;g.beginPath();g.moveTo(21.6,-7.6);for(let k=0;k<=6;k++){const y=-7.6+k*15.2/6;g.lineTo(k%2?23.4:22,y)}g.lineTo(21.6,7.6);g.closePath();g.fill();g.stroke();   // rostro dentato
  for(const y of[-1,1]){g.fillStyle='#8d949c';g.fillRect(4.5,y*7.2-.7,4,1.4);g.fillStyle='#111';g.fillRect(8.2,y*7.2-.9,1,1.8)}   // scarichi laterali
  g.fillStyle='#1a1d22';g.fillRect(-22,-8.6,3,17.2);g.fillStyle=shade(col,-.3);g.fillRect(-22,-7.6,1.4,15.2)},   // alettone largo
 pickup:(g,col)=>{SF_SH(g,SF_BOX(44,20,3));CIV_WH(g,[-14,13],20);SF_P(g,SF_BOX(44,20,3),col);
  g.fillStyle='#24272d';g.fillRect(-20,-8,18,16);g.strokeStyle='#111';g.lineWidth=.8;g.strokeRect(-20,-8,18,16);   // cassone
  g.fillStyle='#3a3f48';g.fillRect(-18,-6,6,6);g.fillRect(-11,1,7,5);g.fillStyle='#5a4a2a';g.fillRect(-17,1.5,5,4.5);   // carico
  g.fillStyle='#2c3138';g.fillRect(-11,-6.4,7,6.4);   // cella d'energia
  SF_P(g,[[22,-6],[22,6],[13,8],[1,8],[-1,6],[-1,-6],[1,-8],[13,-8]],shade(col,.12),0);   // cabina smussata
  g.fillStyle='#16202a';g.fillRect(8,-7,4,14);g.fillRect(-.5,-6,2,12);   // parabrezza e lunotto
  g.fillStyle='#2a2d32';g.fillRect(-2,-9.5,1.6,19);   // roll bar
  g.fillStyle='#3a3d42';g.fillRect(22,-8,1.6,16)},   // paraurti rinforzato
 autobus:(g,col)=>{SF_SH(g,SF_BOX(70,22,4));CIV_WH(g,[-22,-4,24],22);SF_P(g,SF_BOX(70,22,4),col);
  g.fillStyle=shade(col,.2);g.fillRect(-31,-8,56,16);   // tetto
  g.fillStyle='#30343c';for(const x of[-26,-8,10]){g.fillRect(x,-5,10,10)}g.fillStyle='#4a5058';for(const x of[-26,-8,10])for(let k=0;k<3;k++)g.fillRect(x+1+k*3.2,-4,2.2,8);   // moduli di climatizzazione
  g.fillStyle='#16202a';g.fillRect(29,-9,5,18);SF_PL(g,[[[-34,-6],[28,-6]],[[-34,6],[28,6]]])},
 camion:(g,col)=>{SF_SH(g,SF_BOX(62,22,3));CIV_WH(g,[-22,-8,22],22);
  g.fillStyle='#202328';g.fillRect(9,-3,5,6);
  SF_P(g,SF_BOX(42,20,2,-10),col);   // container
  g.fillStyle='rgba(0,0,0,.22)';for(let x=-29;x<10;x+=3.4)g.fillRect(x,-10,1.2,20);   // nervature
  g.fillStyle=shade(col,.25);g.fillRect(-31,-2,42,4);
  SF_P(g,[[31,-6],[31,6],[28,9],[13,9],[13,-9],[28,-9]],'#d8dde3');   // cabina
  g.fillStyle='#16202a';g.fillRect(23,-7,5,14);g.fillStyle='#8a939e';g.fillRect(15,-6,6,12)},
 jeep:(g,col)=>{SF_SH(g,SF_BOX(36,18,4));CIV_WH(g,[-9,11],18);SF_P(g,SF_BOX(36,18,4),col);
  g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-13,-6,17,12);   // abitacolo aperto
  g.strokeStyle='#22262c';g.lineWidth=1.4;g.strokeRect(-12,-6.5,15,13);g.beginPath();g.moveTo(-12,0);g.lineTo(3,0);g.stroke();   // gabbia di protezione
  g.fillStyle='#16202a';g.fillRect(5,-8,2.5,16);
  g.fillStyle=shade(col,.15);g.fillRect(8,-7,9,14);SF_PL(g,[[[8,-3],[17,-3]],[[8,3],[17,3]]]);
  g.fillStyle='#2a2d32';g.fillRect(-19,-5,3,10);g.fillStyle='#c8cdd2';g.beginPath();g.arc(-6,5,1.4,0,TAU);g.fill()},   // contenitore posteriore, antenna
 blindato:(g,col)=>{const B=[[26,-5],[26,5],[20,11],[-22,11],[-26,7],[-26,-7],[-22,-11],[20,-11]];SF_SH(g,B);CIV_WH(g,[-18,-2,16],22);SF_P(g,B,col);
  SF_P(g,[[24,-3],[24,3],[18,8],[-20,8],[-23,5],[-23,-5],[-20,-8],[18,-8]],shade(col,.1),0);   // piastre inclinate
  SF_PL(g,[[[14,-8],[14,8]],[[-6,-8],[-6,8]],[[-16,-8],[-16,8]]]);
  g.fillStyle='#1a1d22';g.fillRect(18,-6,2,12);   // feritoia di guida
  g.strokeStyle='#222';g.lineWidth=2.2;g.beginPath();g.moveTo(6,0);g.lineTo(24,0);g.stroke();
  g.fillStyle=shade(col,-.2);g.strokeStyle='#111';g.lineWidth=1.2;g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(6+Math.cos(a)*6.4,Math.sin(a)*6.4)}g.closePath();g.fill();g.stroke()},   // torretta esagonale
 polizia:(g,col)=>{const lt=col!=='#1c2a4a',st=lt?'#2a5db0':'#f2f4f6',B=[[19,-4],[19,4],[15,9],[-14,9],[-19,6],[-19,-6],[-14,-9],[15,-9]];SF_SH(g,B);CIV_WH(g,[-10,12],18);SF_P(g,B,col);
  g.fillStyle=st;g.fillRect(-15,-9,25,2.4);g.fillRect(-15,6.6,25,2.4);g.fillRect(11,-1,7,2);   // fasce
  g.fillStyle='#16202a';SF_P(g,[[9,-6],[9,6],[5,7],[5,-7]],'#16202a',0);g.fillRect(-13,-6,3,12);
  g.fillStyle='#22262c';g.fillRect(-5,-7,5,14)},   // base della barra di luci (le luci: CIV_EM)
 pompieri:(g,col)=>{SF_SH(g,SF_BOX(70,22,3));CIV_WH(g,[-24,-8,22],22);SF_P(g,SF_BOX(70,22,3),col);
  g.fillStyle='#f2f2f2';g.fillRect(-34,-11,52,1.8);g.fillRect(-34,9.2,52,1.8);
  g.fillStyle='#c0c6ce';g.strokeStyle='#111';g.lineWidth=.8;for(const y of[-6,1]){g.beginPath();g.roundRect(-30,y,30,5,2.5);g.fill();g.stroke()}   // serbatoi
  g.fillStyle='#6a7078';g.fillRect(0,-2,16,4);g.fillStyle='#9aa0a8';g.fillRect(14,-1.2,8,2.4);g.fillStyle='#d8dce2';g.beginPath();g.arc(2,0,3.4,0,TAU);g.fill();g.stroke();   // braccio con cannone ad acqua
  SF_P(g,[[35,-7],[35,7],[32,10],[20,10],[20,-10],[32,-10]],shade(col,-.15),0);g.fillStyle='#16202a';g.fillRect(29,-8,4,16)},
 ambulanza:(g,col)=>{const B=[[23,-5],[23,5],[19,10],[-21,10],[-23,8],[-23,-8],[-21,-10],[19,-10]];SF_SH(g,B);CIV_WH(g,[-14,14],20);SF_P(g,B,col);
  g.fillStyle='#e8501a';g.fillRect(-22,-10,34,2.2);g.fillRect(-22,7.8,34,2.2);
  g.fillStyle='#d8dce2';g.fillRect(-20,-6,24,12);SF_PL(g,[[[-8,-6],[-8,6]]]);
  g.fillStyle='#16202a';SF_P(g,[[19,-6],[19,6],[14,8],[14,-8]],'#16202a',0);g.fillStyle='#22262c';g.fillRect(9,-7,3,14)},
 portavalori:(g,col)=>{   // furgone portavalori: il furgoncino civile con piastre di corazza rivettate, vano blindato con portellone, feritoie e rostro
  const B=[[26,-6],[26,6],[22,11],[-24,11],[-27,8],[-27,-8],[-24,-11],[22,-11]];SF_SH(g,B);CIV_WH(g,[-15,14],22);SF_P(g,B,col);
  for(const s of[-1,1]){SF_P(g,[[18,s*11],[18,s*8],[-24,s*8],[-24,s*11]],shade(col,-.3));g.fillStyle='#d6dce2';for(let x=-21;x<17;x+=5.5){g.beginPath();g.arc(x,s*9.5,.6,0,TAU);g.fill()}}   // piastre laterali con i rivetti
  SF_P(g,SF_BOX(34,15,2.5,-6),shade(col,-.1));SF_PL(g,[[[-17,-7.5],[-17,7.5]],[[5,-7.5],[5,7.5]]]);   // vano blindato
  SF_P(g,[[-10,-4],[-1,-4],[-1,4],[-10,4]],shade(col,-.32));g.fillStyle='#e0b020';g.beginPath();g.arc(-5.5,0,2.2,0,TAU);g.fill();g.strokeStyle='#111';g.lineWidth=.6;g.stroke();   // portellone con il sigillo dorato
  g.fillStyle='#e0b020';g.fillRect(-27,-3,1.8,6);   // portellone posteriore: maniglia dorata
  SF_P(g,[[22,-7],[22,7],[18,8],[18,-8]],'#16202a',0);g.strokeStyle='#5a6168';g.lineWidth=.9;g.beginPath();for(const y of[-4,0,4]){g.moveTo(18.5,y);g.lineTo(21.5,y)}g.stroke();   // parabrezza a feritoie
  SF_P(g,[[28.5,-8.5],[28.5,8.5],[26,10],[26,-10]],'#3a3f45')},   // rostro
 militare:(g,col)=>{SF_SH(g,SF_BOX(62,22,3));CIV_WH(g,[-22,-8,22],22);
  SF_P(g,SF_BOX(42,20,3,-10),shade(col,-.12));   // cassone corazzato
  SF_P(g,SF_BOX(36,14,2,-10),shade(col,-.25),0);SF_PL(g,[[[-22,-7],[-22,7]],[[-12,-7],[-12,7]],[[-2,-7],[-2,7]]]);
  g.fillStyle='rgba(0,0,0,.18)';for(const[x,y]of[[-26,-4],[-17,3],[-6,-5],[3,2]]){g.beginPath();g.ellipse(x,y,3,1.8,.6,0,TAU);g.fill()}   // mimetica
  SF_P(g,[[31,-6],[31,6],[28,9],[13,9],[13,-9],[28,-9]],col);g.fillStyle='#16202a';g.fillRect(24,-7,3,14);g.fillStyle='#222';g.beginPath();g.arc(17,0,3.2,0,TAU);g.fill()}
};
// ===== dettagli in più per i mezzi del traffico più semplici: si disegnano sopra il disegno di sempre (stesse sagome) =====
const CD_MIR=(g,x,y)=>{g.fillStyle='#1a1d22';g.fillRect(x-1.3,y-.8,2.6,1.6);g.fillStyle='rgba(170,210,240,.55)';g.fillRect(x-.9,y-.4,1.3,.8)};   // specchietto
const CD_HL=(g,x,y,w,h)=>{g.fillStyle='#fff3cf';g.fillRect(x,y,w,h);g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.35;g.strokeRect(x,y,w,h)};   // faro
const CD_TL=(g,x,y,w,h)=>{g.fillStyle='#b8241c';g.fillRect(x,y,w,h);g.fillStyle='rgba(255,150,130,.6)';g.fillRect(x,y,w,h*.35)};   // fanale posteriore
const CD_GL=(g,P)=>{g.fillStyle='rgba(175,215,250,.3)';g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};   // riflesso sul vetro
const CD_RV=(g,x,y)=>{g.fillStyle='#14161a';g.beginPath();g.arc(x,y,.55,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.arc(x-.15,y-.15,.25,0,TAU);g.fill()};   // rivetto
const CIV_DET={
 berlina:(g,col)=>{   // Interceptor: tubi di scarico cromati sui fianchi, pieghe del cofano, tetto, porte, specchietti, paraurti, fanali, tappo del serbatoio
  for(const y of[-1,1]){g.fillStyle='#8f969d';g.fillRect(-15,y*9.6-.7,9,1.4);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(-15,y*9.6-.6,9,.35);g.fillStyle='#2a2d32';g.fillRect(-6.4,y*9.6-.8,1,1.6)}   // scarichi laterali
  g.fillStyle=shade(col,.1);g.fillRect(-9,-6.2,5,12.4);   // tetto
  SF_PL(g,[[[2,-7],[17,-5.6]],[[2,7],[17,5.6]],[[-17,-7.6],[15,-7.6]],[[-17,7.6],[15,7.6]],[[-3,-9],[-3,-7.6]],[[-3,9],[-3,7.6]]]);   // pieghe del cofano, fianchi, porte
  CD_GL(g,[[1,-6.5],[1,-3],[-3.2,2],[-3.6,-1]]);CD_GL(g,[[-9.2,-5.5],[-9.2,-3.2],[-12.6,0],[-12.6,-2.6]]);
  CD_MIR(g,1,-9.8);CD_MIR(g,1,9.8);
  g.fillStyle='#2a2d32';g.fillRect(18.6,-8.2,1.2,16.4);CD_TL(g,-19.6,-7.6,1,3.2);CD_TL(g,-19.6,4.4,1,3.2);
  g.fillStyle='#22252a';g.beginPath();g.arc(-15.5,-6.6,.9,0,TAU);g.fill()},
 furgone:(g,col)=>{   // A-Team: nervature e presa d'aria sul tetto, giunzioni delle porte, griglia del muso, fari, fanali, specchietti, tergicristalli
  g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=.6;g.beginPath();for(let x=-19;x<-3;x+=3.4){g.moveTo(x,-5.4);g.lineTo(x,5.4)}g.stroke();   // nervature del tetto
  g.fillStyle='#2a2d32';g.fillRect(-10.5,-2.4,4,4.8);g.fillStyle='#4a5058';for(let k=0;k<3;k++)g.fillRect(-10,-1.9+k*1.5,3,.8);   // presa d'aria
  SF_PL(g,[[[9,-10],[9,-7.5]],[[9,10],[9,7.5]],[[-1,-10],[-1,-7.5]],[[-1,10],[-1,7.5]],[[-22,-3],[-22,3]]]);
  g.strokeStyle='#4a5058';g.lineWidth=.45;g.beginPath();for(let y=-6;y<=6;y+=1.5){g.moveTo(19.4,y);g.lineTo(21.6,y)}g.stroke();   // griglia
  CD_GL(g,[[16.4,-7],[16.4,-3],[12.6,1],[12.6,-3]]);mLine(g,15,-6.5,13,-1,'#0b0e12',.4);mLine(g,15,.5,13,5,'#0b0e12',.4);   // riflesso e tergicristalli
  CD_HL(g,21.8,-7.6,.9,2.6);CD_HL(g,21.8,5,.9,2.6);CD_TL(g,-23.4,-8.6,1,3);CD_TL(g,-23.4,5.6,1,3);CD_MIR(g,15,-11);CD_MIR(g,15,11);
  g.fillStyle='#2a2d32';g.fillRect(22.4,-9,1,18)},   // paraurti
 jeep:(g,col)=>{   // sedili, volante, ruota di scorta, tanica, verricello, parafanghi, specchietti
  for(const y of[-3.2,3.2]){g.fillStyle='#3a3226';g.fillRect(-2.6,y-2.1,4,4.2);g.fillStyle='#4e4434';g.fillRect(-2.6,y-2.1,1.4,4.2)}g.fillStyle='#3a3226';g.fillRect(-11.4,-5,3.2,10);   // sedili
  g.strokeStyle='#111';g.lineWidth=.6;g.beginPath();g.arc(2.6,-3.2,1.5,0,TAU);g.stroke();mLine(g,1.1,-3.2,4.1,-3.2,'#111',.4);   // volante
  g.fillStyle='#111';g.beginPath();g.arc(-19.6,0,3.8,0,TAU);g.fill();g.fillStyle='#4a5058';g.beginPath();g.arc(-19.6,0,1.8,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.12)';for(let a=0;a<TAU;a+=TAU/10){g.fillRect(-19.6+Math.cos(a)*3-.3,Math.sin(a)*3-.3,.6,.6)}   // ruota di scorta
  g.fillStyle=shade(col,-.2);g.fillRect(-16.6,5.6,3,2.6);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(-16.2,6.6,2.2,.4);   // tanica
  for(const x of[-9,11])for(const y of[-1,1]){g.fillStyle=shade(col,-.28);g.fillRect(x-4.6,y>0?7.4:-9,9.2,1.6)}   // parafanghi
  g.fillStyle='#2a2d32';g.fillRect(17.6,-7.4,1.4,14.8);g.fillStyle='#4a5058';g.fillRect(18.2,-1.6,1.6,3.2);   // paraurti e verricello
  CD_MIR(g,6.3,-9.6);CD_MIR(g,6.3,9.6);SF_PL(g,[[[11,-7],[11,7]]])},
 polizia:(g,col)=>{   // paraurti di spinta, fari, fanali, specchietti, porte, riflessi, numero sul tetto, antenna
  const lt=col!=='#1c2a4a';
  g.fillStyle='#16181c';g.fillRect(19,-6.4,1.2,12.8);for(const y of[-4,0,4])g.fillRect(18.6,y-.5,2.2,1);   // paraurti di spinta
  CD_HL(g,17.8,-7.4,1,2.4);CD_HL(g,17.8,5,1,2.4);CD_TL(g,-19.2,-6.8,1,2.6);CD_TL(g,-19.2,4.2,1,2.6);CD_MIR(g,5.2,-9.8);CD_MIR(g,5.2,9.8);
  SF_PL(g,[[[-1,-9],[-1,-6.6]],[[-1,9],[-1,6.6]],[[-9,-9],[-9,-6.6]],[[-9,9],[-9,6.6]],[[10,-6],[17,-4.6]],[[10,6],[17,4.6]]]);
  CD_GL(g,[[8.6,-5.6],[8.6,-2.4],[5.4,1],[5.4,-2.2]]);
  g.fillStyle=lt?'#16181c':'#f2f4f6';g.fillRect(-9.4,-2.2,3.4,4.4);g.fillStyle=lt?'#f2f4f6':'#16181c';g.fillRect(-8.8,-1.6,.8,3.2);g.fillRect(-7.4,-1.6,.8,3.2);   // numero sul tetto
  mLine(g,-14,5,-17.5,6.6,'#111',.5)},   // antenna
 ambulanza:(g,col)=>{   // condizionatore sul tetto, porte posteriori, fari, fanali, specchietti, riflesso
  g.fillStyle='#b8bec6';g.fillRect(-19,-4.2,4.4,8.4);g.strokeStyle='#5a6068';g.lineWidth=.4;g.beginPath();for(let y=-3.4;y<4;y+=1.2){g.moveTo(-18.6,y);g.lineTo(-15,y)}g.stroke();   // condizionatore
  SF_PL(g,[[[-23,0],[-20.2,0]],[[13,-10],[13,-8]],[[13,10],[13,8]]]);g.fillStyle='#6a7078';g.fillRect(-22.6,-1.6,.8,1.2);g.fillRect(-22.6,.4,.8,1.2);   // porte posteriori e maniglie
  CD_GL(g,[[18.6,-5.2],[18.6,-2],[14.6,1.6],[14.6,-1.6]]);
  CD_HL(g,22.4,-6.6,.9,2.4);CD_HL(g,22.4,4.2,.9,2.4);CD_TL(g,-23.4,-8.6,1,2.6);CD_TL(g,-23.4,6,1,2.6);CD_MIR(g,15.5,-11);CD_MIR(g,15.5,11)},
 militare:(g,col)=>{   // centine del telone, cinghie, taniche, fari con griglia, specchietti, scarico, ruota di scorta
  for(const y of[-1,1]){g.fillStyle='#3a3226';g.fillRect(-31.6,y*6-1.6,1.8,3.2)}   // taniche dietro
  g.fillStyle='rgba(0,0,0,.28)';for(const x of[-27,-17,-7,3])g.fillRect(x,-9.6,.9,19.2);   // cinghie del telone
  g.fillStyle='#2a2d32';g.beginPath();g.arc(14.8,-6.2,1.4,0,TAU);g.fill();g.fillStyle='#55595f';g.beginPath();g.arc(14.8,-6.2,.7,0,TAU);g.fill();   // scarico verticale
  for(const y of[-6.6,6.6]){CD_HL(g,30.6,y-1.2,.9,2.4);g.strokeStyle='#222';g.lineWidth=.35;g.beginPath();g.moveTo(31.5,y-1.2);g.lineTo(31.5,y+1.2);g.stroke()}CD_MIR(g,26,-10.2);CD_MIR(g,26,10.2);
  CD_GL(g,[[26.6,-6],[26.6,-3],[24.6,-1],[24.6,-4]])},
 blindato:(g,col)=>{   // rivetti sulle piastre, botole con maniglie, lanciafumogeni, fari con le grate, antenna
  for(let x=-18;x<=16;x+=5){CD_RV(g,x,-9.4);CD_RV(g,x,9.4)}
  for(const x of[-20,-12]){g.fillStyle=shade(col,-.22);g.fillRect(x,-4,6,8);g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.4;g.strokeRect(x,-4,6,8);mLine(g,x+1.5,-2.4,x+4.5,-2.4,'#a0a6ac',.5)}   // botole
  for(const y of[-1,1])for(let k=0;k<3;k++){g.fillStyle='#22262b';g.beginPath();g.arc(2+k*1.6,y*7.2,.8,0,TAU);g.fill()}   // lanciafumogeni
  for(const y of[-6.6,6.6]){CD_HL(g,24.2,y-1,.8,2);g.strokeStyle='#111';g.lineWidth=.3;g.strokeRect(24.2,y-1,.8,2);mLine(g,24.6,y-1,24.6,y+1,'#111',.3)}
  mLine(g,-20,-7,-25,-10,'#111',.5)},
 autobus:(g,col)=>{   // specchietti, paraurti, fari, fanali, griglia del motore dietro, botole sul tetto, porte, riflesso e tergicristalli
  CD_MIR(g,31,-12.2);CD_MIR(g,31,12.2);g.fillStyle='#2a2d32';g.fillRect(34.6,-9.4,1.2,18.8);CD_HL(g,34.2,-8.6,.9,2.6);CD_HL(g,34.2,6,.9,2.6);CD_TL(g,-35.6,-8.6,1,3);CD_TL(g,-35.6,5.6,1,3);
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.45;g.beginPath();for(let y=-5;y<=5;y+=1.6){g.moveTo(-34.4,y);g.lineTo(-31.4,y)}g.stroke();   // griglia del motore
  for(const x of[-14.4,4.2]){g.fillStyle=shade(col,-.18);g.fillRect(x,-3,4,6);g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=.4;g.strokeRect(x,-3,4,6)}   // botole
  SF_PL(g,[[[24,-11],[24,-8]],[[18,-11],[18,-8]],[[24,11],[24,8]],[[18,11],[18,8]]]);   // porte
  CD_GL(g,[[33.6,-8],[33.6,-4],[29.6,1],[29.6,-3]]);mLine(g,32.6,-7,30.6,-1,'#0b0e12',.4);mLine(g,32.6,1,30.6,7,'#0b0e12',.4)},
 camion:(g,col)=>{   // porte del container con le barre di chiusura, spoiler sulla cabina, scarichi, specchietti, fari, fanali, riflesso
  g.fillStyle='#2a2d32';for(const y of[-6,-2,2,6])g.fillRect(-31.4,y-.3,2.4,.6);mLine(g,-31,0,-29,0,'rgba(0,0,0,.6)',.5);CD_TL(g,-32,-9,1,2.6);CD_TL(g,-32,6.4,1,2.6);   // retro del container
  SF_P(g,[[22,-7.6],[22,7.6],[16,8.4],[14.4,6],[14.4,-6],[16,-8.4]],shade('#d8dde3',.06),.5);mLine(g,16,-7.6,16,7.6,'rgba(0,0,0,.3)',.4);   // spoiler
  for(const y of[-1,1]){fC(g,12.2,y*9.4,1.2,'#2a2d32');fC(g,12.2,y*9.4,.55,'#55595f')}CD_MIR(g,24,-10.4);CD_MIR(g,24,10.4);   // scarichi verticali e specchietti
  CD_HL(g,30.6,-7.6,.9,2.4);CD_HL(g,30.6,5.2,.9,2.4);CD_GL(g,[[27.6,-6.4],[27.6,-3],[23.6,1],[23.6,-2.6]]);
  EN_RV(g,[[-28,-9.4],[-18,-9.4],[-8,-9.4],[2,-9.4],[-28,9.4],[-18,9.4],[-8,9.4],[2,9.4]],.45)},
 pompieri:(g,col)=>{   // scala ripiegata, sportelli dei vani, avvolgitubo, specchietti, fari, fanali, riflesso
  g.strokeStyle='#c8ccd2';g.lineWidth=.7;g.beginPath();for(const y of[7.6,9.4]){g.moveTo(-31,y);g.lineTo(14,y)}g.stroke();g.lineWidth=.5;g.beginPath();for(let x=-30;x<14;x+=2.4){g.moveTo(x,7.6);g.lineTo(x,9.4)}g.stroke();   // scala ripiegata
  SF_PL(g,[[[-24,-11],[-24,-9.2]],[[-14,-11],[-14,-9.2]],[[-4,-11],[-4,-9.2]],[[6,-11],[6,-9.2]]]);for(const x of[-28,-18,-8,2]){g.fillStyle='#c0c6ce';g.fillRect(x,-10.6,1.6,.6)}   // sportelli dei vani con le maniglie
  fC(g,-31,-8.4,1.6,'#3a3f46');g.strokeStyle='#e8c040';g.lineWidth=.6;g.beginPath();g.arc(-31,-8.4,1.1,0,TAU);g.stroke();   // avvolgitubo
  CD_MIR(g,30,-11.2);CD_MIR(g,30,11.2);CD_HL(g,34.6,-8,.9,2.4);CD_HL(g,34.6,5.6,.9,2.4);CD_TL(g,-35.6,-9,1,2.6);CD_TL(g,-35.6,6.4,1,2.6);CD_GL(g,[[32.6,-7.4],[32.6,-3.6],[29.2,.6],[29.2,-3]])}};
for(const n in CIV_DET){const f=CIV_DRAW[n],d=CIV_DET[n];CIV_DRAW[n]=(g,col)=>{f(g,col);d(g,col)}}   // il disegno di sempre più i dettagli
// ===== mezzi del traffico attivati (polizia e militari colpiti: civWake in AGsim.js) =====
// unità APC con u.vc = immagine del traffico: si disegna il mezzo com'era, più una torretta che ruota per conto suo (u.thr) e, per la polizia, il lampeggiante acceso
// ctx è già in scala uSc(UK_APC) = US×VK, la stessa delle auto del traffico: l'immagine pronta (CIVS.v) si disegna così com'è
const ACT_LAMP={portavalori:['rgba(255,176,46,.6)','rgba(255,120,20,.5)'],polizia:['rgba(60,120,255,.55)','rgba(255,60,60,.55)'],ambulanza:['rgba(255,255,255,.6)','rgba(255,60,60,.55)'],pompieri:['rgba(255,170,40,.6)','rgba(60,120,255,.55)']};
function actCarBody(t){civSpr();const im=CIVS.v[t.vc],T=CIV_VT[t.vc];if(!im||!T)return;const A=CIV_ARM[T.n]||{pv:0},a=t.h||0,S=CIV_SV,pv=A.pv*S;
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(a);civVI(ctx,im);
 {const LC=ACT_LAMP[T.n];if(LC){const ph=((G.t*7)|0)&1;ctx.fillStyle=LC[ph];ctx.beginPath();ctx.arc(-2.5*S,(ph?-3:3)*S,6*S,0,TAU);ctx.fill()}}   // lampeggiante che si alterna (polizia, ambulanza, vigili del fuoco)
 ctx.translate(pv,0);ctx.rotate((t.thr!=null?t.thr:a)-a);   // torretta: perno sul tetto, ruota verso il bersaglio
 ctx.fillStyle='#2a2d32';ctx.strokeStyle='#111';ctx.lineWidth=1.2*S;ctx.fillRect(0,-1.3*S,13*S,2.6*S);ctx.strokeRect(0,-1.3*S,13*S,2.6*S);   // canna
 ctx.beginPath();ctx.arc(0,0,4.6*S,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='rgba(255,255,255,.15)';ctx.beginPath();ctx.arc(-1*S,-1*S,2*S,0,TAU);ctx.fill();
 if(t.fl>0){ctx.fillStyle='#ffd23f';ctx.beginPath();ctx.arc(14*S,0,2.6*S,0,TAU);ctx.fill()}   // vampa
 ctx.restore()}
// jet con u.vs = tipo della macchina volante (SKY_T): si disegna la macchina com'era, con la sua ombra a terra (le immagini sono in px del mondo: si toglie la scala US)
function actSkyBody(t){const s=skySpr(t.vs*SKY_COLS.length),a=t.h||0,hw=SKY_IW/2,hh=SKY_IH/2,d=24;
 ctx.save();ctx.translate(t.x,t.y);ctx.scale(1/US,1/US);
 ctx.save();ctx.translate(d,d*1.3);ctx.rotate(a);ctx.globalAlpha*=.28;ctx.drawImage(s.sh,-hw,-hh,SKY_IW,SKY_IH);ctx.restore();   // ombra
 ctx.rotate(a);ctx.drawImage(s.im,-hw,-hh,SKY_IW,SKY_IH);
 {const LC=ACT_LAMP[t.vs===4?'polizia':t.vs===5?'ambulanza':t.vs===6?'pompieri':''];if(LC){const ph=((G.t*7)|0)&1;ctx.fillStyle=LC[ph];ctx.beginPath();ctx.arc(-2,ph?-4:4,7,0,TAU);ctx.fill()}}   // lampeggiante della polizia
 ctx.fillStyle='#2a2d32';ctx.fillRect(10,-1.2,14,2.4);if(t.fl>0){ctx.fillStyle='#ffd23f';ctx.beginPath();ctx.arc(25,0,3,0,TAU);ctx.fill()}   // cannoncino sotto il muso e vampa
 ctx.restore()}
function civSpr(){const tk=M?(M.th|0)+(duskOn()?.5:0):0;if(CIVS.p&&CIVS.tk===tk)return;CIVS.tk=tk;   // si rifanno quando cambia il tema (fondale marino: sottomarini al posto delle auto)
 const mk=(w,h,f,s,q)=>{s=(s||1)*(q||1);const c=document.createElement('canvas');c.width=Math.ceil(w*s);c.height=Math.ceil(h*s);const g=c.getContext('2d');g.translate(c.width/2,c.height/2);g.scale(s,s);f(g);if(q)c.q=q;return c};   // q: risoluzione in più (l'immagine si disegna con civVI alla grandezza di prima)
 CIVS.p=[];CIVS.v=[];CIVS.s=[];CIVS.x={};CIVS.L=[];   // x: omini a tema (xPedArt in AGmapX.js) · L: omini con un "aspetto" (civLook, qui sotto)
 CIVS.mk=mk;   // gli omini si creano al bisogno (vedi civPed)
 const dk=duskOn(),Q=civQ();for(const t of CIV_VEH)for(const col of t.cols){const bm=dk?CIV_BEAM:0,cv=mk(t.w+2*bm,t.h+(dk?8:0),g=>{civArt(t.n)(g,col);civEm(g,t.n,col)},CIV_SV*Q);cv.q=Q;if(dk){duskTint(cv,[.6,.66,.8]);civLights(cv,t);const g=cv.getContext('2d');g.save();g.setTransform(CIV_SV*Q,0,0,CIV_SV*Q,cv.width/2,cv.height/2);civEm(g,t.n,col);g.restore()}CIVS.v.push(cv)}   // le parti luminose si ridisegnano dopo l'oscuramento: restano accese   // veicoli vista dall'alto, prua verso +x
 CIVS.atl=splAtlas()}   // macchie e carcasse: un atlante già ruotato (splAtlas, qui sotto), rifatto solo quando cambia il tema
// ===== macchie e carcasse a terra (CIV.spl) · tutte in UN atlante già ruotato: a ogni fotogramma un solo drawImage per macchia, niente save/rotate/restore =====
// righe: 0-2 sangue, 3-5 olio e sangue (solo macchia) · 6-8 sangue + umanoide · 9-11 olio + veicolo · 12-14 sangue + umanoide grande (mech) · colonne: SPL_ROT rotazioni già pronte
// disegno in "unità" (40 × 40, centro 0,0, muso/testa verso +x): la macchia è grande come prima, la carcassa sta dentro un cerchio di raggio 20
const SPL_ROT=16,SPL_CELL=64,SPL_ROWS=15;   // rotazioni pronte (22,5° l'una) · lato di una casella in px (40 unità × 1,6)
const splRow=(v,c)=>c?3+3*c+v:v;            // v = variante 0-2 (0-5 senza carcassa) · c = carcassa: 0 nessuna, 1 umanoide, 2 veicolo, 3 mech
function splStain(g,v){
 if(v<3){const R=rng(77+v);g.fillStyle='#8a0f0f';g.beginPath();g.arc(0,0,7+R()*3,0,TAU);g.fill();   // macchia di sangue
  for(let i=0;i<8;i++){const a=R()*TAU,d=6+R()*11;g.fillStyle=i%2?'#b01818':'#6e0b0b';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,1.5+R()*3.5,0,TAU);g.fill()}return}
 const R=rng(131+v-3);   // macchia mista olio + sangue (mezzi distrutti)
 g.fillStyle='#14110e';g.beginPath();g.ellipse(0,0,9+R()*3,7+R()*3,R()*TAU,0,TAU);g.fill();   // pozza d'olio
 for(let i=0;i<6;i++){const a=R()*TAU,d=5+R()*10;g.fillStyle=i%2?'#241d16':'#0b0907';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,1.5+R()*3,0,TAU);g.fill()}   // schizzi d'olio
 g.fillStyle='rgba(120,140,170,.25)';g.beginPath();g.ellipse(-2,-2,4,1.6,R()*TAU,0,TAU);g.fill();   // riflesso sull'olio
 for(let i=0;i<5;i++){const a=R()*TAU,d=4+R()*12;g.fillStyle=i%2?'#b01818':'#6e0b0b';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,1.2+R()*2.8,0,TAU);g.fill()}}   // sangue dell'equipaggio
// frammento irregolare (poligono con il raggio che varia): pezzi carbonizzati di corpi e di scafi
function carcChunk(g,R,x,y,rx,ry,a,fill,edge){const n=7;g.save();g.translate(x,y);g.rotate(a);g.beginPath();
 for(let i=0;i<n;i++){const t=i/n*TAU,f=.7+R()*.45;g.lineTo(Math.cos(t)*rx*f,Math.sin(t)*ry*f)}g.closePath();
 if(edge){g.fillStyle=edge;g.fill();g.scale(.78,.78)}g.fillStyle=fill;g.fill();g.restore()}
// pezzo allungato (arto o tubo strappato): tratto spesso con le estremità irregolari
function carcStick(g,R,x,y,len,w,a,fill,edge){g.save();g.translate(x,y);g.rotate(a);g.lineCap='round';
 g.strokeStyle=edge;g.lineWidth=w+1.1;g.beginPath();g.moveTo(-len/2,0);g.lineTo(len/2,(R()-.5)*w*.6);g.stroke();
 g.strokeStyle=fill;g.lineWidth=w;g.stroke();g.fillStyle=edge;g.beginPath();g.arc(len/2,0,w*.55,0,TAU);g.fill();g.restore()}   // estremità strappata, annerita
// fuliggine e cenere attorno ai resti
function carcSoot(g,R,r,n){for(let i=0;i<n;i++){const a=R()*TAU,d=R()*r;g.fillStyle=i%3?'rgba(14,11,9,.55)':'rgba(84,78,70,.35)';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,.6+R()*1.4,0,TAU);g.fill()}}
// resti di un umanoide: niente corpo intero, solo pezzi carbonizzati sparsi (busto, arti staccati), fuliggine · grande come l'omino vivo
function carcHum(g,k){const R=rng(401+k),E='#0a0807';
 carcSoot(g,R,8,10);
 carcChunk(g,R,(R()-.5)*2,(R()-.5)*2,3.4,2.4,R()*TAU,'#2a211c',E);   // busto
 for(let i=0,n=3+(R()*2|0);i<n;i++){const a=R()*TAU,d=3.5+R()*4;carcStick(g,R,Math.cos(a)*d,Math.sin(a)*d,2.4+R()*1.6,1.3,R()*TAU,i%2?'#33281f':'#241c17',E)}   // arti staccati
 for(let i=0;i<3;i++){const a=R()*TAU,d=2+R()*6;carcChunk(g,R,Math.cos(a)*d,Math.sin(a)*d,.8+R()*.6,.6+R()*.5,R()*TAU,'#3a2c22',null)}   // frammenti
 g.fillStyle='rgba(120,40,18,.5)';for(let i=0;i<2;i++){g.beginPath();g.arc((R()-.5)*3,(R()-.5)*3,.45,0,TAU);g.fill()}}   // braci spente
// veicolo bruciato: 2 sagome generiche (a ruote, telaio aperto) in 3 varianti · 15 × 8 unità (disegnate a 24 × 13 e ridotte al 62,5%), muso verso +x
function carcVeh(g,k){const R=rng(607+k),L=12,Wd=6.5,t=k===1?2:0;g.scale(.625,.625);g.lineJoin='round';   // 62,5% della misura iniziale · t: sagoma (0 a ruote, 2 telaio aperto: varianti 0 e 2 a ruote con rottami diversi, 1 telaio)
 for(let i=0;i<5;i++){const a=R()*TAU,d=13+R()*3.5;g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d*.75);g.rotate(R()*TAU);g.fillStyle='#0d0e10';g.fillRect(-1.7,-1.1,3.4,2.2);g.fillStyle=i%2?'#3a3d42':'#2c2e32';g.fillRect(-1.2,-.6,2.4,1.2);g.restore()}   // pezzi sparsi
 if(t===0){   // a ruote: carrozzeria annerita, abitacolo bruciato, muso accartocciato
  g.fillStyle='#0b0b0c';for(const x of[-L+4,L-4])for(const s of[-1,1])g.fillRect(x-2.4,s*(Wd+.4)-1.2,4.8,2.4);   // ruote
  g.fillStyle='#0d0e10';g.beginPath();g.roundRect(-L-.7,-Wd-.7,2*L+1.4,2*Wd+1.4,3);g.fill();
  g.fillStyle='#2e3035';g.beginPath();g.roundRect(-L,-Wd,2*L,2*Wd,2.4);g.fill();
  g.fillStyle='#141517';g.fillRect(-L+3,-Wd+1.8,2*L-8,2*Wd-3.6);   // abitacolo bruciato
  g.fillStyle='#3d4045';g.beginPath();g.moveTo(L-3.5,-Wd+.8);g.lineTo(L+.8,-Wd+2.6);g.lineTo(L-.4,0);g.lineTo(L+1,Wd-2.4);g.lineTo(L-3.5,Wd-.8);g.closePath();g.fill();   // muso accartocciato
  g.strokeStyle='#4a4d52';g.lineWidth=.7;g.beginPath();g.moveTo(L-5,-Wd+1.8);g.lineTo(L-5,Wd-1.8);g.moveTo(-L+6,-Wd+1.8);g.lineTo(-L+6,Wd-1.8);g.stroke()}   // montanti

 else{   // telaio aperto: longheroni, traverse, assali, un pannello staccato
  g.strokeStyle='#0d0e10';g.lineWidth=2.6;g.strokeRect(-L+.5,-Wd+1.2,2*L-1,2*Wd-2.4);g.beginPath();for(const x of[-5,0,5]){g.moveTo(x,-Wd+1.2);g.lineTo(x,Wd-1.2)}g.stroke();
  g.strokeStyle='#3b3e43';g.lineWidth=1.3;g.strokeRect(-L+.5,-Wd+1.2,2*L-1,2*Wd-2.4);g.beginPath();for(const x of[-5,0,5]){g.moveTo(x,-Wd+1.2);g.lineTo(x,Wd-1.2)}g.stroke();
  g.fillStyle='#0b0b0c';for(const x of[-L+3.5,L-3.5])for(const s of[-1,1])g.fillRect(x-2,s*(Wd-.2)-1.2,4,2.4);   // ruote
  g.save();g.translate(3,Wd+3.2);g.rotate(-.35);g.fillStyle='#0d0e10';g.fillRect(-4.6,-1.8,9.2,3.6);g.fillStyle='#2f3236';g.fillRect(-4,-1.2,8,2.4);g.restore()}   // pannello staccato
 for(let i=0;i<6;i++){g.fillStyle=i%3==0?'rgba(92,58,34,.55)':i%3==1?'rgba(18,15,12,.6)':'rgba(110,106,98,.4)';g.beginPath();g.arc((R()-.5)*(2*L-4),(R()-.5)*(2*Wd-3),.7+R()*1.4,0,TAU);g.fill()}}   // ruggine, nero e cenere
function splAtlas(){const C=SPL_CELL,S=C/40,cv=document.createElement('canvas');cv.width=C*SPL_ROT;cv.height=C*SPL_ROWS;const g=cv.getContext('2d');
 for(let row=0;row<SPL_ROWS;row++){const c=row<6?0:((row-6)/3|0)+1,k=row<6?0:(row-6)%3,v=row<6?row:c===2?3+k:k;
  for(let r=0;r<SPL_ROT;r++){g.save();g.setTransform(S,0,0,S,r*C+C/2,row*C+C/2);g.rotate(r*TAU/SPL_ROT);g.beginPath();g.arc(0,0,20,0,TAU);g.clip();   // niente sbordi nelle caselle vicine
   splStain(g,v);if(c===1)carcHum(g,k);else if(c===2)carcVeh(g,k);else if(c===3){g.scale(1.45,1.45);carcHum(g,k)}g.restore()}}   // mech: gli stessi resti degli umanoidi, più grandi
 return cv}
// ===== unità, civili ed edifici che vanno in pezzi (solo grafica locale, niente rete: si aggancia a deathMark, civSplat e wreckFx, che girano su host e client) =====
// Alla distruzione si fa UNA "foto" dell'oggetto (la sua funzione di disegno, una volta sola, su una tela fuori schermo), la si taglia in pezzi
// e i pezzi si allontanano ruotando, frenano e svaniscono. Unità e auto: 3 pezzi veloci (0,7 s) · edifici: 4 pezzi lenti (7 s), sopra le macerie e il fumo.
// Leggerezza: tele riusate da una scorta fissa (niente allocazioni), 1 drawImage per pezzo, nessun save/restore, solo oggetti a schermo e visibili,
// un tetto di foto per fotogramma (3 unità, 1 edificio), niente pezzi alla qualità più bassa (G.q 0). L'onda della bomba nucleare non passa di qui.
const PCS_K=[   // tipi: S lato della foto (px) · n pezzi · slots foto contemporanee · nf nuove foto per fotogramma · T durata · fd dissolvenza finale · fk attrito · seed dei tagli
 {S:128,n:3,slots:8,nf:3,T:3,fd:2,fk:4.5,seed:9091},    // 0 unità e auto
 {S:320,n:4,slots:6,nf:1,T:6,fd:2.5,fk:2.2,seed:7717}];  // 1 edifici (foto più grande: sono grandi; più lenti e più a lungo) · restano 7 s, gli ultimi 2,5 in dissolvenza · 6 foto insieme: con 7 s di durata, edifici distrutti uno dopo l'altro vanno ancora tutti in pezzi
const PCS={L:[[],[]],K:null,nf:[0,0]};
// tagli: n settori con i bordi frastagliati (fissi, uguali per tutti), in unità del riquadro (raggio 1 = metà lato)
function pcsCut(N,seed){const R=rng(seed),a0=R()*TAU,rays=[];
 for(let j=0;j<N;j++){const a=a0+j*TAU/N+(R()-.5)*.3,p=[];for(const d of[.3,.6,.95,1.5]){const o=d<1.4?(R()-.5)*.28:0;p.push([Math.cos(a)*d-Math.sin(a)*o,Math.sin(a)*d+Math.cos(a)*o])}rays.push({a,p})}
 return rays.map((r,j)=>{const n=rays[(j+1)%N],a1=r.a,a2=n.a+(j==N-1?TAU:0),pts=[[0,0],...r.p];
  for(let k=1;k<6;k++){const a=a1+(a2-a1)*k/6;pts.push([Math.cos(a)*1.5,Math.sin(a)*1.5])}
  pts.push(...n.p.slice().reverse());const m=(a1+a2)/2;return{pts,cx:Math.cos(m)*.42,cy:Math.sin(m)*.42}})}
function pcsInit(){if(PCS.K)return;const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 PCS.K=PCS_K.map(T=>{const ph=mk(T.S,T.S),sl=[];for(let i=0;i<T.slots;i++){const c=mk(T.S*T.n,T.S);sl.push({c,g:c.getContext('2d'),until:0})}return{ph,pg:ph.getContext('2d'),sl,cut:pcsCut(T.n,T.seed)}})}
const pcsOnScreen=(x,y,m)=>x>camX-m&&y>camY-m&&x<camX+W/zoom+m&&y<camY+H/zoom+m;
// prende uno slot libero del tipo kt, ci disegna la foto (draw(g) disegna centrato in 0,0, in unità del mondo, in un riquadro di lato B) e la taglia in n pezzi · null se non si può
function pcsShot(kt,B,n,draw){const T=PCS_K[kt];if(G.q<1||PCS.nf[kt]>=T.nf)return null;pcsInit();const P=PCS.K[kt],now=performance.now(),sl=P.sl.find(s=>s.until<=now);if(!sl)return null;
 const S=T.S,g=P.pg;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,S,S);g.setTransform(S/B,0,0,S/B,S/2,S/2);
 try{draw(g)}catch(_){return null}
 const h=sl.g;h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,S*T.n,S);
 for(let j=0;j<n;j++){if(n==1){h.drawImage(P.ph,0,0);break}const C=P.cut[j];h.save();h.beginPath();for(const p of C.pts)h.lineTo(j*S+S/2+p[0]*S/2,S/2+p[1]*S/2);h.closePath();h.clip();h.drawImage(P.ph,j*S,0);h.restore()}
 sl.until=now+T.T*1000+60;PCS.nf[kt]++;return sl}
// lancia i pezzi di uno slot: (x,y) centro nel mondo, B lato del riquadro, sp velocità, vr rotazione massima (rad/s)
function pcsThrow(kt,sl,x,y,B,n,sp,vr){const T=PCS_K[kt],S=T.S,k=B/S,cut=PCS.K[kt].cut;
 for(let j=0;j<n;j++){const C=n==1?{cx:0,cy:0}:cut[j],ox=C.cx*B/2,oy=C.cy*B/2,ang=n==1?Math.random()*TAU:Math.atan2(oy,ox)+(Math.random()-.5)*.6,v=sp*(.7+Math.random()*.6);
  PCS.L[kt].push({c:sl.c,sx:j*S,cx:C.cx*S/2,cy:C.cy*S/2,k,x:x+ox,y:y+oy,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,a:0,va:(Math.random()<.5?-1:1)*vr*(.45+Math.random()*.55),t:0})}}
// unità AI morta (host e client)
function pcsUnit(u){if(!u||u.sob||u.k===UK_BLIMP||u.k===UK_SHIP||u.k>=UK_HUM||!(u.va>.03)||!pcsOnScreen(u.x,u.y,80))return;   // omini (infiltrati, guardie, poliziotti): niente pezzi, restano subito i resti
 const B=UT[u.k].r*3.4,sl=pcsShot(0,B,PCS_K[0].n,g=>{const keep=ctx,ar=u.ar,us=uSc(u.k);u.ar=0;ctx=g;   // ar=0: niente anello della corazza nella foto
  try{g.scale(us,us);g.translate(-u.x,-u.y);if(u.z)flyBody(u);else unitBody(u)}finally{ctx=keep;u.ar=ar}});
 if(sl)pcsThrow(0,sl,u.x,u.y,B,PCS_K[0].n,B*2.6,9)}
// civile ucciso (host e client): solo le auto vanno in pezzi · l'omino sparisce subito e restano i resti a terra
function pcsCiv(i){const x=CIV.X[i],y=CIV.Y[i];if(!CIV.k[i]||!pcsOnScreen(x,y,60))return;civSpr();
 const im=CIVS.v[CIV.c[i]],s=US*VK,B=CIV_VL[CIV.c[i]]*s*1.25,h=CIV.H[i],sl=pcsShot(0,B,PCS_K[0].n,g=>{g.rotate(h);g.scale(s,s);civVI(g,im)});if(sl)pcsThrow(0,sl,x,y,B,PCS_K[0].n,B*2.4,9)}
// edificio (o roccia, arredo degli interni) distrutto (host e client, da wreckFx): 4 pezzi lenti · niente muri, alberi, oggetti indistruttibili e giganti (navi grandi)
const PCS_BMAX=420;   // raggio massimo di un ostacolo che va in pezzi (oltre: solo crollo, fumo e anello come prima)
function pcsBld(o){if(!o||o.t!='b'||o.ind||o.ty=='wall'||o.th=='wall'||o.r>PCS_BMAX||!(o.va>.03)||!pcsOnScreen(o.x,o.y,o.r))return;
 const B=o.r*2.2,f=Math.max(0,o.hp/(o.m||1)),n=PCS_K[1].n,sl=pcsShot(1,B,n,g=>{const keep=ctx;ctx=g;
  try{g.translate(-o.x,-o.y);obsDraw(o,f,1)}finally{ctx=keep}});
 if(sl)pcsThrow(1,sl,o.x,o.y,B,n,B*.42,1.1)}
// ogni fotogramma: moto con attrito, rotazione, dissolvenza · un drawImage per pezzo · kt 0 sotto la nebbia (unità), kt 1 sopra gli edifici
function pcsDraw(ldt,kt){kt=kt|0;PCS.nf[kt]=0;const L=PCS.L[kt];if(!L.length)return;const T=PCS_K[kt],S=T.S,m=ctx.getTransform(),s=m.a,e=m.e,f=m.f,fr=Math.exp(-T.fk*ldt);let n=0,al=1;
 for(let i=0;i<L.length;i++){const p=L[i];p.t+=ldt;if(p.t>=T.T)continue;L[n++]=p;
  p.x+=p.vx*ldt;p.y+=p.vy*ldt;p.a+=p.va*ldt;p.vx*=fr;p.vy*=fr;p.va*=fr;
  const a=p.t>T.T-T.fd?(T.T-p.t)/T.fd:1;if(a!==al){ctx.globalAlpha=al=a}
  const co=Math.cos(p.a)*s*p.k,si=Math.sin(p.a)*s*p.k;ctx.setTransform(co,si,-si,co,s*p.x+e,s*p.y+f);   // posizione e rotazione del pezzo, in px della foto
  ctx.drawImage(p.c,p.sx,0,S,S,-S/2-p.cx,-S/2-p.cy,S,S)}
 L.length=n;ctx.setTransform(m);if(al!==1)ctx.globalAlpha=1}
// ===== ANIMAZIONI DI MORTE delle unità AI (nemiche e alleate): solo grafica locale, niente rete, nessun effetto sul gioco =====
// Partono da deathMark (host e client) al posto dei "3 pezzi" (pcsUnit), che restano una delle varianti. La variante dipende dall'id dell'unità: tutti i giocatori vedono la stessa.
// Mech, Swordman, Cecchino, élite: 1 torso che striscia · 2 tagliato in due · 3 sovraccarico · 4 corre in fiamme · 5 sbalzato, cade nel suo sangue
// Jet: 1 spirale · 2 picchiata · 3 perde un'ala   Kamikaze: 1 giri impazziti   Carro: 1 salta la torretta · 2 esplosioni interne · 3 prosegue in fiamme
// APC: 1 salta la torretta · 2 testacoda e ribaltamento · 3 esplosioni interne   Torretta: 1 salta la testa · 2 corto circuito
// PRESTAZIONI: una sola "foto" per morto (come prima), poi pochi drawImage; tele riusate (DTH_BODY), tetto di animazioni, niente fuori schermo né a qualità bassa (G.q 0);
// se non c'è posto si va in pezzi come prima. Fuoco e fumo stanno nel tetto delle particelle di sempre (fxCap).
const DTH_ON=true;                      // false = come prima (solo pezzi)
const DTH_P={[UK_JET]:.5,[UK_APC]:.5,[UK_TUR]:.5,[UK_KAMI]:.5,[UK_MECH]:.25,[UK_SWD]:.25,[UK_SNIP]:.25,[UK_ELITE]:1,[UK_TANK]:1};   // probabilità di un'animazione (0…1) per tipo di unità; altrimenti va in pezzi
const DTH_N=[0,3,3];                    // animazioni in corso insieme, per qualità (G.q) · i corpi già fermi a terra non contano
const DTH_BODY=9,DTH_FPS=.85,DTH_S=160;   // animazioni + corpi a terra (oltre, il più vecchio lascia subito la sua macchia) · sotto questa quota degli fps previsti non ne partono altre · lato di una foto (px)
const DTH_REST=3.5,DTH_FADE=1.6;          // secondi in cui il corpo resta a terra, poi svanisce e lascia la macchia di sempre
const DTH_W={m:[0,4,2,2,3,1],j:[0,4,2,3],k:[0,1],t:[0,4,3,2],a:[0,3,3,2],u:[0,4,3]};   // quale animazione: pesi delle varianti per famiglia (il primo resta 0: "in pezzi" lo decide DTH_P)
const DTH={L:[],sl:[],fx:0};
const dthFam=k=>k===UK_MECH||k===UK_SWD||k===UK_SNIP||k===UK_ELITE?'m':k===UK_JET?'j':k===UK_KAMI?'k':k===UK_TANK?'t':k===UK_APC?'a':k===UK_TUR?'u':null;
const dthCol=t=>t.nav&&t.z?COLS[nvCi()][0]:t.ci!=null?COLS[t.ci][0]:t.sec?(G.alCi!=null?COLS[G.alCi][0]:'#2aa6d9'):G.mode!=1&&G.aiCi!=null?COLS[G.aiCi][0]:null;
// foto: tre caselle affiancate, prua verso +x, raggio R unità di disegno: 0 corpo (o scafo) · 1 seconda parte (torretta, torso strappato) · 2 corpo carbonizzato
function dthShot(u,f,v,sl,R,sc){const g=sl.g,S=DTH_S,keep=ctx,c0=dthCol(u),ar=u.ar>0?1:0,al=u.sec?1:0,k=u.k,us=uSc(k);
 const cell=(i,fn)=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.save();g.beginPath();g.rect(i*S,0,S,S);g.clip();g.setTransform(S/2/R,0,0,S/2/R,(i+.5)*S,S/2);g.lineCap=g.lineJoin='round';ctx=g;try{fn()}finally{ctx=keep}g.restore()};
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,3*S,S);
 cell(0,()=>{
  if(f==='t')enSpr('th'+ar+al+uCol(c0||'#6b2424'),40,us,h=>enTankHull(h,uCol(c0||'#6b2424'),ar,al));
  else if(f==='a')enSpr('ap'+ar+al+uCol(c0||'#3f4d24'),32,us*.85,h=>enApcHull(h,uCol(c0||'#3f4d24'),ar,al));
  else if(f==='u')enSpr('tb'+ar+al+uCol(c0||'#732323'),32,us,h=>enTurBase(h,uCol(c0||'#732323'),ar,al));
  else if(f==='j')enSpr('j'+ar+al+uCol(c0||'#512b7a'),30,us,h=>enJet(h,uCol(c0||'#512b7a'),ar,al));
  else if(f==='k')enSpr('k'+ar+al+uCol(c0||'#d9701a'),24,us,h=>enKami(h,uCol(c0||'#d9701a'),ar,al));
  else{const q={h:u.h,ar:u.ar,fl:u.fl,x:u.x,y:u.y};u.h=0;u.fl=0;u.x=u.y=0;if(u.mi!=null)u.ar=0;const e=1/sc*us;try{g.scale(e,e);unitBody(u)}finally{Object.assign(u,q)}}});   // sc = unità di disegno → mondo
 if(f==='t')cell(1,()=>{const tv=u.tv?1:0,a=uCol(c0||'#6b2424');enSpr('tt'+tv+al+a,50,us,h=>enTankTur(h,a,tv,al))});
 else if(f==='u')cell(1,()=>{const a=uCol(c0||'#732323');enSpr('tu'+al+a,36,us,h=>enTurHead(h,a,al))});
 else if(f==='a')cell(1,()=>{const m=enM();g.strokeStyle='#14161a';g.lineWidth=2.6;g.beginPath();g.moveTo(0,0);g.lineTo(19,0);g.stroke();g.fillStyle=m[2];g.strokeStyle=m[0];g.lineWidth=1.2;g.beginPath();g.arc(0,0,6,0,TAU);g.fill();g.stroke()});
 else if(f==='m'&&v===1)cell(1,()=>{   // torso: via le gambe, il braccio sinistro e l'arma; bordi strappati, cavi e carne
  const P=[[8.5,-7],[8.5,9],[4,13],[-5,12],[-8,9.5],[-6.5,6],[-9.5,2.5],[-7,-1],[-9,-4.5],[-5,-6.5],[-3,-9.5],[2,-8]];
  g.save();g.beginPath();P.forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.clip();const c=c0||(k===UK_ELITE?'#c9a227':k===UK_SNIP?'#6f9a4a':'#a82c2c');
  if(u.mi!=null)gruntDraw(u.mi,c,0,W_NONE,duskDraw());else{const h=GM_HD;GM_HD=1;try{GRUNT_MODELS[0](g,uCol(c),0,W_NONE)}finally{GM_HD=h}}g.restore();
  g.strokeStyle='#3d0505';g.lineWidth=2.6;g.beginPath();P.slice(3).forEach(p=>g.lineTo(p[0],p[1]));g.stroke();g.strokeStyle='#a11212';g.lineWidth=1.2;g.beginPath();P.slice(3).forEach((p,i)=>g.lineTo(p[0]+(i%2?.6:-.4),p[1]));g.stroke();
  g.fillStyle='#d8c9b0';g.beginPath();g.arc(-1.5,-9,1,0,TAU);g.arc(-8,1,1.1,0,TAU);g.fill()});
 if(f==='j'||f==='k'||f==='m'&&v<3)return;
 g.setTransform(1,0,0,1,0,0);g.drawImage(sl.c,0,0,S,S,2*S,0,S,S);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(13,11,10,.78)';g.fillRect(2*S,0,S,S);   // carbonizzato, con chiazze di ruggine e braci
 for(let i=0;i<22;i++){const x=2*S+S*(.2+.6*hs(u.id,i,5)),y=S*(.2+.6*hs(u.id,i,6)),r=S*(.012+.05*hs(u.id,i,7));g.fillStyle=['rgba(120,62,26,.35)','rgba(0,0,0,.45)','rgba(150,146,140,.18)','rgba(255,110,30,.35)'][i&3];g.beginPath();g.arc(x,y,i&3?r:r*.8,0,TAU);g.fill()}
 g.globalCompositeOperation='source-over'}
const dthLate=(f,v)=>f==='j'||f==='k'||f==='m'&&v===3||f==='t'&&v>1||f==='a'&&v>1||f==='u'&&v===2;
// prova a far partire un'animazione · true = se ne occupa lei (anche della macchia finale)
function dthStart(u){const f=DTH_ON?dthFam(u.k):null,mx=DTH_N[clamp(G.q,0,2)];if(!f||!mx||u.sob||u.vc!=null||u.vs!=null||hs(u.id|0,79,M.seed)>=DTH_P[u.k]||G.fps>0&&G.fps<Math.min(TARGET_FPS,scrB?1/scrB:60)*DTH_FPS||!(u.va>.03)||!pcsOnScreen(u.x,u.y,60))return false;
 const W=DTH_W[f],id=u.id|0;let t=0;for(const w of W)t+=w;let x=hs(id,77,M.seed)*t,v=0;for(;v<W.length-1;v++){x-=W[v];if(x<0)break}
 if(f==='m'&&v&&u.burn>0&&hs(id,78,M.seed)<.7)v=4;if(!v)return false;   // chi brucia, di solito muore correndo
 let mv=0;for(const d of DTH.L)if(d.t<=d.T)mv++;if(mv>=mx)return false;
 if(DTH.L.length>=DTH_BODY){const i=DTH.L.findIndex(d=>d.t>d.T);if(i<0)return false;dthMark(DTH.L[i]);DTH.L[i].sl.d=null;DTH.L.splice(i,1)}   // pieno: il corpo fermo da più tempo lascia subito la sua macchia
 let sl=DTH.sl.find(s=>!s.d);if(!sl){const c=document.createElement('canvas');c.width=DTH_S*3;c.height=DTH_S;DTH.sl.push(sl={c,g:c.getContext('2d'),d:null})}
 const k=u.k,m=u.mi!=null?(k===UK_ELITE?1.25:1)*MECH_SCALE:k===UK_MECH||k===UK_SWD?MECH_SCALE:k===UK_ELITE?1.1:k===UK_APC?.85:1,sc=uSc(k)*m,R=f==='t'?50:f==='a'?33:f==='u'?37:f==='j'?31:f==='k'?25:k===UK_SNIP?56:36;
 try{dthShot(u,f,v,sl,R,sc)}catch(_){return false}
 if(dthLate(f,v)&&fxP.length>DTH.fx+4)fxP.length=DTH.fx+4;   // lo scoppio grosso arriva alla fine: quello iniziale (blastFx) è ridotto, così il numero di particelle resta quello di prima
 const h=u.h||0,q=(i,a,b)=>a+(b-a)*hs(id,100+i,M.seed),sg=hs(id,99,M.seed)<.5?-1:1,d={f,v,k,x:u.x,y:u.y,x0:u.x,y0:u.y,h,h0:h,thr:u.thr!=null?u.thr:h,sl,R,s:sc,t:0,T:3,sg,q,id,n:0,air:f==='j'||f==='k',ch:0,alt:1,bx:DTH_BX[k===UK_SNIP?'n':f],vx:u.vx||0,vy:u.vy||0,z:0,e:0,done:0,path:[]};sl.d=d;
 if(f==='m'){d.T=[0,5.6,1.2,1.05,2.8,1][v];
  if(v===1){d.h=h+q(1,-.7,.7);d.len=dthFree(d,d.h,46*US*2);if(d.len<12*US*2){d.h+=Math.PI*.6;d.len=dthFree(d,d.h,46*US*2)}}if(v===4){d.sp=62*US*2*GND_SPD;d.tu=0}if(v===5){const a=q(1,0,TAU);d.vx=Math.cos(a)*150*US;d.vy=Math.sin(a)*150*US;d.w=sg*q(2,5,10)}}
 else if(f==='j'){const V=[0,150,250,130][v]*US*1.4;d.T=[0,2.7,1.35,1.9][v];d.vx=Math.cos(h)*V;d.vy=Math.sin(h)*V}
 else if(f==='k')d.T=1.7;
 else{d.T=f==='t'?[0,1.5,2.5,2.4][v]:f==='a'?[0,1.3,1.7,1.8][v]:[0,1.2,2.2][v];const a=q(1,0,TAU),l=q(2,34,58)*sc;d.tx=Math.cos(a)*l;d.ty=Math.sin(a)*l;d.w=sg*q(3,7,13);if(v===3&&f==='t')d.len=dthFree(d,h,75*US*2);if(v===2&&f==='a')d.len=dthFree(d,h,70*US*2)}
 if(f==='m'&&v===4&&!(u.scr>0)&&screams(u))screamAt(u.x,u.y,1);   // corre in fiamme: urla (AGsim.js)
 DTH.L.push(d);return true}
// spazio libero davanti (px, al massimo l): chi si muove morendo non attraversa edifici né finisce in acqua
function dthFree(d,a,l){for(let i=1;i<=4;i++){const x=d.x+Math.cos(a)*l*i/4,y=d.y+Math.sin(a)*l*i/4;if(inWater(x,y,0)||!clearAt(x,y,7*US*2))return l*(i-1)/4}return l}
const dthBig=d=>d.f==='t'||d.f==='a'||d.f==='u';
// macchia e carcassa di sempre, nel punto in cui il corpo si è fermato
function dthMark(d){if(d.done)return;d.done=1;if(inWater(d.x,d.y,0)||M.VD&&xVoid(d.x,d.y,0))return;const oil=OIL_K.has(d.k);makeBlood(d.x,d.y,oil?Math.max(2,UT[d.k].r/(12*US)):2.5,oil,oil?2:3,d.h);if(CIV.spl.length)CIV.spl[CIV.spl.length-1].b=performance.now()}   // b: compare in dissolvenza (civDraw in AGrender.js)
// (se le particelle sono al tetto si tolgono le più vecchie: lo schianto si vede sempre)
// scoppio in piccolo: stesse particelle e stesso suono delle esplosioni
function dthBoom(d,x,y,s,vol){const n=fxP.length-fxCap(true)+(s>20?14:7);if(n>0)fxP.splice(0,n);if(s>20)fxBoom(x,y,'unit',s*US*2);else{fxFire(x,y,s*US*2,4);fxSparks(x,y,s*US*2,3)}if(vol)sfxAt(SFX_LIST.boom,vol,x,y,60)}
function dthSmoke(d,x,y,s,dt,rate){if(Math.random()>dt*rate*.42||fxP.length>=fxCap(true)*.8)return;fxP.unshift({x:x+(Math.random()-.5)*s*.4,y:y+(Math.random()-.5)*s*.4,vx:(Math.random()-.5)*.6,vy:-.3,life:1,decay:.055+Math.random()*.02,color:Math.random()<.5?'#3a3634':'#55504c',size:s*(.45+Math.random()*.35),rise:.5+Math.random()*.4,grow:s*.02,soft:1})}
// fiamme dal vivo: n lingue già pronte (fxTongue) che salgono da (x,y), nel mondo
function dthFire(x,y,s,n,a,ph){const t=performance.now()/1000,al=ctx.globalAlpha;
 {const r=s*1.1;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al*a*.4;ctx.drawImage(duskGl('255,130,40'),x-r,y-r,2*r,2*r);ctx.globalCompositeOperation='source-over'}
 for(let i=0;i<n;i++){const u=(t*(1.7+i*.23)+i*.37+ph)%1,L=s*(.95-.45*u),X=x+Math.sin(i*2.4+t*3+ph)*s*.22*(1+u),Y=y-u*s*.75,T=fxTongue(FL_COLS[u<.25?0:u<.5?1:u<.8?2:3],(24+(i%3-1)*2)&31),w=T.hw*L,h=T.hh*L;ctx.globalAlpha=al*a*Math.min(1,(1-u)*2.2);ctx.drawImage(T,X-w,Y-h,2*w,2*h)}ctx.globalAlpha=al}
// pozza di sangue (o olio) che si allarga: una sola sagoma irregolare
const DTH_PL=[];
function dthPool(d,x,y,r,oil){if(r<1)return;const k=(d.id&3)+(oil?4:0);let c=DTH_PL[k];
 if(!c){c=DTH_PL[k]=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),N=13,P=(i,q)=>{const a=i/N*TAU,l=36*q*(.7+.55*hs(k,i%N,31));return[48+Math.cos(a)*l,48+Math.sin(a)*l*.92]};
  for(const[q,s]of[[1,oil?'rgba(14,12,12,.6)':'rgba(84,7,7,.72)'],[.72,oil?'rgba(6,5,6,.35)':'rgba(112,12,12,.45)']]){g.fillStyle=s;g.beginPath();let A=P(0,q);for(let i=0;i<=N;i++){const B=P(i+1,q),mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;i?g.quadraticCurveTo(A[0],A[1],mx,my):g.moveTo(mx,my);A=B}g.closePath();g.fill()}}   // quattro sagome di sangue e quattro d'olio
 const h=r*48/36;ctx.drawImage(c,x-h,y-h,2*h,2*h)}
// ritagli utili delle foto (unità di disegno: x0, x1, y0, y1): si disegna solo l'area occupata, non tutto il quadrato trasparente · [corpo, seconda parte]
const DTH_BX={t:[[-35,35,-25,25],[-17,50,-16,16]],a:[[-29,29,-17,17],[-8,21,-8,8]],u:[[-31,31,-31,31],[-15,37,-15,15]],j:[[-18,24,-28,28]],k:[[-19,22,-16,16]],m:[[-30,32,-24,26],[-12,12,-12,15]],n:[[-20,55,-13,13],[-12,12,-12,15]]};
function dthCut(d,c,x0,x1,y0,y1){const q=DTH_S/2/d.R;ctx.drawImage(d.sl.c,(x0+d.R)*q+c*DTH_S,(y0+d.R)*q,(x1-x0)*q,(y1-y0)*q,x0,y0,x1-x0,y1-y0)}
const dthImg=(d,c)=>{const B=d.bx[c===1?1:0];dthCut(d,c,B[0],B[1],B[2],B[3])};
// un passo di moto (anche fuori schermo) e, se si vede, il disegno · ctx è nel mondo
function dthOne(d,dt,vis){const f=d.f,v=d.v,p=Math.min(1,d.t/d.T),mv=d.t<d.T,US2=US*2,a0=ctx.globalAlpha;
 const at=(x,y,h,s,fn)=>{ctx.save();ctx.translate(x,y);ctx.rotate(h);ctx.scale(s,s);fn();ctx.restore()};
 if(f==='m'){
  if(v===1){const N=5,u=mv?d.t/d.T*N:N,i=Math.min(N-1,u|0),w=u-i,pull=mv?(i+smooth(.45,.95,w))/N:1,c=Math.cos(d.h),s=Math.sin(d.h);   // 5 bracciate, sempre più deboli
   d.x=d.x0+c*d.len*pull;d.y=d.y0+s*d.len*pull;if(!vis)return;
   dthPool(d,d.x0,d.y0,Math.min(1,d.t/2.5)*11*US2);dthPool(d,d.x-c*3*US2,d.y-s*3*US2,(.35+.65*p)*6.5*US2);
   ctx.strokeStyle='rgba(92,8,8,.6)';ctx.lineWidth=7*US2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(d.x0,d.y0);ctx.quadraticCurveTo((d.x0+d.x)/2-s*3*US2*d.sg,(d.y0+d.y)/2+c*3*US2*d.sg,d.x,d.y);ctx.stroke();   // scia
   const r=mv?w<.45?smooth(0,.4,w):1-smooth(.45,.95,w):.25,hx=9+r*11,hy=7+Math.sin(i*2.1)*2.5,ex=5+r*4,ey=15-r*2.5,sh=mv?Math.sin(d.t*31)*.25*p:0;
   at(d.x,d.y,d.h+(mv?Math.sin(u*Math.PI*2)*.13:0),d.s*1.04,()=>{ctx.lineCap='round';ctx.lineJoin='round';
    const G=()=>{ctx.beginPath();for(const[y,l,k]of[[-3,10,0],[1.5,14,2],[5,8,4]]){ctx.moveTo(-6,y);ctx.quadraticCurveTo(-6-l*.5,y+Math.sin(d.t*2.6*(mv?1:0)+k)*3,-7-l,y+Math.cos(k*3)*3)}ctx.stroke()};ctx.strokeStyle='#2a0505';ctx.lineWidth=2.6;G();ctx.strokeStyle='#a3262a';ctx.lineWidth=1.3;G();   // cavi e viscere trascinati
    const A=()=>{ctx.beginPath();ctx.moveTo(2,9.5);ctx.lineTo(ex,ey);ctx.lineTo(hx,hy);ctx.stroke()};ctx.strokeStyle='#0b0c0f';ctx.lineWidth=5.4;A();ctx.strokeStyle='#4a515c';ctx.lineWidth=3.4;A();   // l'unico braccio: spalla, gomito, mano
    ctx.fillStyle='#0b0c0f';ctx.beginPath();ctx.arc(hx,hy,3,0,TAU);ctx.fill();ctx.fillStyle='#7b8592';ctx.beginPath();ctx.arc(hx,hy,2,0,TAU);ctx.fill();
    ctx.translate(sh,0);dthImg(d,1)});return}
  if(v===2){const e=1-(1-p)*(1-p);if(mv&&d.n<4&&d.t>d.n*.09){d.n++;fxSpawn(d.x,d.y,'#b01414',3,false,22*US2)}if(!vis)return;   // due metà che scivolano via
   dthPool(d,d.x,d.y,e*13*US2);const B=d.bx[0];for(const k of[-1,1])at(d.x,d.y,d.h,d.s,()=>{ctx.translate(k*e*6*d.sg,k*e*13);ctx.rotate(k*e*(.3+.35*d.q(4,0,1)));dthCut(d,0,B[0],B[1],k<0?B[2]:0,k<0?0:B[3]);ctx.strokeStyle='#8d1010';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-10,k*.6);ctx.lineTo(-3,k*1.4);ctx.lineTo(3,k*.5);ctx.lineTo(9,k*1.2);ctx.stroke()});return}
  if(v===3){if(mv){if(d.n<4&&d.t>.2+d.n*.2){d.n++;fxSparks(d.x,d.y,16*US2,3)}if(!vis)return;const g=p*p,j=1.6*g+.3;at(d.x+(Math.random()-.5)*j,d.y+(Math.random()-.5)*j,d.h+Math.sin(d.t*34)*.12*g,d.s,()=>dthImg(d,0));   // trema, il nucleo si accende
     const r=(7+15*g)*US2*(.85+.3*Math.random());ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a0*(.25+.7*g);ctx.drawImage(duskGl('255,210,120'),d.x-r,d.y-r,2*r,2*r);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a0;return}
   if(!d.e){d.e=1;dthBoom(d,d.x,d.y,26,.6);d.pt=[0,1,2,3].map(i=>{const a=Math.PI*(.25+i*.5)+d.q(5+i,-.5,.5);return[Math.cos(a)*d.q(10+i,20,38),Math.sin(a)*d.q(10+i,20,38),d.q(15+i,-3,3)]})}
   if(!vis)return;const u=Math.min(1,(d.t-d.T)/.6),e=1-(1-u)*(1-u),B=d.bx[0];dthPool(d,d.x,d.y,e*9*US2,1);
   for(let i=0;i<4;i++){const cx=i===0||i===3?1:0,cy=i<2?1:0,P=d.pt[i];at(d.x,d.y,d.h,d.s,()=>{ctx.translate(P[0]*e,P[1]*e);ctx.rotate(P[2]*e);dthCut(d,2,cx?0:B[0],cx?B[1]:0,cy?0:B[2],cy?B[3]:0)})}return}   // quattro pezzi bruciati
  if(v===4){if(mv){d.tu-=dt;if(d.tu<=0){d.tu=.16;d.wd=(Math.random()-.5)*7;const x=d.x+Math.cos(d.h)*11*US2,y=d.y+Math.sin(d.h)*11*US2;if(inWater(x,y,0)||!clearAt(x,y,7*US2)){d.h+=Math.PI*.8;d.wd=0}}d.h+=(d.wd||0)*dt;const s=d.sp*(1-p*p*.8)*dt;d.x+=Math.cos(d.h)*s;d.y+=Math.sin(d.h)*s}   // corre a caso avvolto dalle fiamme, poi crolla
   dthSmoke(d,d.x,d.y,15*US2,dt,mv?7:2);if(!vis)return;at(d.x,d.y,d.h+(mv?Math.sin(d.t*17)*.22:0),d.s*(mv?1:.94),()=>{if(p<1)dthImg(d,0);ctx.globalAlpha=a0*smooth(.2,1,p);dthImg(d,2)});ctx.globalAlpha=a0;
   const l=mv?1:clamp(1-(d.t-d.T)/3.5,0,1);if(l>0)dthFire(d.x,d.y,17*US2*(.5+.5*l),mv?4:3,l,d.id%7);return}
  {const k=Math.exp(-4*dt);if(mv){const x=d.x+d.vx*dt,y=d.y+d.vy*dt;if(clearAt(x,y,6*US2)&&!inWater(x,y,0)){d.x=x;d.y=y}else d.vx=d.vy=0;d.h+=d.w*dt;d.vx*=k;d.vy*=k;d.w*=Math.exp(-3*dt)}   // sbalzato dal colpo: gira su se stesso e cade
   if(!vis)return;dthPool(d,d.x-Math.cos(d.h)*2*US2,d.y-Math.sin(d.h)*2*US2,clamp((d.t-.35)/3,0,1)*13*US2);at(d.x,d.y,d.h,d.s*(1+.16*Math.sin(p*Math.PI)-.05*p),()=>{dthImg(d,0);if(p>=1){ctx.globalAlpha=a0*.55*Math.min(1,(d.t-d.T)*1.5);dthImg(d,2)}});return}}   // a terra si spegne
 if(d.air){const big=f==='j';
  if(mv){d.alt=1-p*p;
   if(f==='k'){d.h+=(9+7*Math.sin(d.t*6+d.id))*d.sg*dt;const V=(170+60*Math.sin(d.t*5))*US2*.7;d.x+=Math.cos(d.h)*V*dt;d.y+=Math.sin(d.h)*V*dt}   // giri impazziti come un palloncino
   else if(v===1){const a=d.h0+d.sg*(d.t*2.4+d.t*d.t*1.7),V=185*US2*.7*(1-.5*p);d.x+=Math.cos(a)*V*dt;d.y+=Math.sin(a)*V*dt;d.h+=d.sg*(3+7*p)*dt}   // vite: cerchi sempre più stretti
   else if(v===2){d.x+=d.vx*(1+p*.5)*dt;d.y+=d.vy*(1+p*.5)*dt;d.h=d.h0+Math.sin(d.t*9)*.12}
   else{d.x+=d.vx*(1-.5*p)*dt;d.y+=d.vy*(1-.5*p)*dt;d.h+=d.sg*(2+9*p)*dt}
   if(d.t>d.n*.09){d.n++;d.path.push([d.x,d.y,d.t])}   // scia di fumo: nuvolette già pronte lungo la rotta (fxPuff), un drawImage l'una
   for(const q of d.path){const g=(d.t-q[2])/1.5;if(g>=1)continue;const r=(big?8:5.5)*US2*(.6+1.3*g);ctx.globalAlpha=a0*.75*(1-g);ctx.drawImage(fxPuff('#77706a',(q[2]*11|0)%3),q[0]-r,q[1]-r,2*r,2*r)}ctx.globalAlpha=a0;if(!vis)return;
   const o=d.alt,sx=12*US*o,sy=16*US*o,z=d.s*(.72+.28*o);ctx.globalAlpha=a0*.28;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(d.x+sx,d.y+sy,(big?17:12)*z,(big?13:8)*z,d.h,0,TAU);ctx.fill();ctx.globalAlpha=a0;   // l'ombra si avvicina mentre cade
   if(v===3&&big){const B=d.bx[0],m=d.sg>0;   // l'ala staccata vola via per conto suo
     at(d.x,d.y,d.h,z,()=>dthCut(d,0,B[0],B[1],m?B[2]:-9,m?9:B[3]));
     const q=d.t;at(d.x0+d.vx*.55*q-Math.sin(d.h0)*d.sg*34*US2*q,d.y0+d.vy*.55*q+Math.cos(d.h0)*d.sg*34*US2*q,d.h0+q*9*d.sg,z,()=>{ctx.translate(0,m?-17:17);dthCut(d,0,B[0],B[1],m?9:B[2],m?B[3]:-9)})}
   else at(d.x,d.y,d.h,z,()=>{if(v===2)ctx.scale(1,Math.cos(d.t*7)*.35+.65);dthImg(d,0)});   // in picchiata rolla su un fianco
   dthFire(d.x-Math.cos(d.h)*5*US2*z,d.y-Math.sin(d.h)*5*US2*z,(big?15:11)*US2,4,.95,d.id%7);return}
  if(!d.e){d.e=1;dthBoom(d,d.x,d.y,big?34:24,.75);if(inWater(d.x,d.y,0))foamAdd(d.x,d.y,40*US2);else if(!(M.VD&&xVoid(d.x,d.y,0))){craterAdd(d.x,d.y,(big?26:18)*US2,1,.75);dthMark(d)}d.done=1;d.t=1e9}   // schianto
  return}
 // ----- mezzi: scafo + torretta -----
 const off=f==='a'?6*d.s:0,ox=()=>d.x+Math.cos(d.h)*off,oy=()=>d.y+Math.sin(d.h)*off,sz=f==='t'?1.25:f==='a'?1:.95,fl=(l,n)=>{if(l>0)dthFire(ox(),oy()-2*US2,24*sz*US2*(.55+.45*l),n,l,d.id%7)};
 if(v===1){   // salta la torretta: vola in alto roteando, ricade accanto; dal buco escono le fiamme
  if(!d.e){d.e=1;dthBoom(d,d.x,d.y,30*sz,0)}const u=Math.min(1,p/.78),b=p>.78?(p-.78)/.22:0,z=4*u*(1-u)+(b?.12*4*b*(1-b):0),g=u+(b*.12);if(u>=1&&d.n<1){d.n=1;fxSpawn(d.x+d.tx,d.y+d.ty,'#8a7a64',6,false,24*US2);sfxAt(SFX_LIST.hit,.6,d.x,d.y,60)}
  dthSmoke(d,ox(),oy(),20*sz*US2,dt,d.t<6?6:1.5);if(!vis)return;
  at(d.x,d.y,d.h,d.s,()=>{if(p<.35)dthImg(d,0);ctx.globalAlpha=a0*Math.min(1,p*3);dthImg(d,2);ctx.globalAlpha=a0;ctx.fillStyle='#050404';ctx.beginPath();ctx.arc(off/d.s,0,f==='t'?10:f==='a'?5.5:11,0,TAU);ctx.fill();ctx.strokeStyle='rgba(255,120,40,'+(.75*clamp(1.4-d.t/5,0,1))+')';ctx.lineWidth=1.8;ctx.stroke()});   // il buco, con l'orlo rovente
  const lf=clamp(1.15-d.t/5,0,1);fl(lf,4);if(d.t<.9){const k=1-d.t/.9;dthFire(ox(),oy()-9*US2,38*sz*US2*(.5+.5*k),3,k,3)}   // colonna di fuoco iniziale
  const X=ox()+d.tx*g,Y=oy()+d.ty*g;ctx.globalAlpha=a0*.35*(1-.6*z);ctx.fillStyle='#000';ctx.beginPath();{const q=(f==='a'?6.5:13)*d.s*(1+z*.3);ctx.ellipse(X+z*13*US2+1.5*US2,Y+z*17*US2+2*US2,q,q*.88,0,0,TAU)};ctx.fill();ctx.globalAlpha=a0;
  at(X,Y-z*20*US2,d.thr+d.w*Math.min(1,g)*(1-.12*b),d.s*(1+z*.75),()=>dthImg(d,1));return}
 if(f==='u'){   // corto circuito: la testa gira a scatti fra gli archi elettrici, poi si affloscia
  if(mv){if(d.n<7&&d.t>d.n*.3){d.n++;d.aa=d.thr+(Math.random()-.5)*2.6;fxSparks(d.x,d.y,20*US2,3)}d.thr+=ad(d.aa,d.thr)*Math.min(1,14*dt)}else if(!d.e){d.e=1;dthBoom(d,d.x,d.y,28,.6)}
  dthSmoke(d,d.x,d.y,17*US2,dt,mv?5:3);if(!vis)return;at(d.x,d.y,0,d.s,()=>dthImg(d,mv?0:2));at(d.x+(mv?0:Math.cos(d.thr)*4*d.s),d.y+(mv?0:Math.sin(d.thr)*4*d.s),d.thr,d.s*(mv?1:.95),()=>dthImg(d,1));
  if(mv){ctx.strokeStyle='rgba(150,215,255,.9)';ctx.lineWidth=1.1*US2;ctx.beginPath();for(let k=0;k<2;k++){let a=Math.random()*TAU,x=d.x,y=d.y;ctx.moveTo(x,y);for(let i=0;i<4;i++){a+=(Math.random()-.5)*1.6;x+=Math.cos(a)*6*US2;y+=Math.sin(a)*6*US2;ctx.lineTo(x,y)}}ctx.stroke()}else fl(clamp(1-(d.t-d.T)/4,0,1),4);return}
 const roll=f==='t'&&v===3,skid=f==='a'&&v===2;
 if(mv){
  if(roll){const e=1-(1-p)*(1-p);d.x=d.x0+Math.cos(d.h0)*d.len*e;d.y=d.y0+Math.sin(d.h0)*d.len*e;d.h=d.h0+Math.sin(d.t*3.4)*.16*(1-p);if(d.n<2&&d.t>.7+d.n*.8){d.n++;fxSparks(d.x,d.y,22*US2,4)}}   // prosegue da solo, in fiamme
  else if(skid){const e=1-(1-p)*(1-p);d.x=d.x0+Math.cos(d.h0)*d.len*e;d.y=d.y0+Math.sin(d.h0)*d.len*e;d.h=d.h0+d.sg*e*4.2;if(d.n<4&&d.t>d.n*.25){d.n++;fxSparks(d.x,d.y,20*US2,3)}}   // testacoda
  else if(d.n<5&&d.t>.25+d.n*.42){d.n++;const a=Math.random()*TAU,r=11*d.s;dthBoom(d,d.x+Math.cos(a)*r,d.y+Math.sin(a)*r,15,d.n%2?.35:0)}}   // esplosioni interne
 else if(!d.e){d.e=1;dthBoom(d,d.x,d.y,(skid?22:34)*sz,.65)}
 dthSmoke(d,ox(),oy(),19*sz*US2,dt,mv?7:3);if(!vis)return;
 const fr=skid?Math.cos(smooth(.35,1,p)*Math.PI):1,j=!mv||roll||skid?0:(Math.random()-.5)*1.4,ch=mv?p*.8:1;
 if(skid&&d.len>8){ctx.strokeStyle='rgba(12,11,11,.4)';ctx.lineWidth=2.4*US2;ctx.beginPath();for(const k of[-1,1]){const nx=-Math.sin(d.h0)*k*6*US2,ny=Math.cos(d.h0)*k*6*US2;ctx.moveTo(d.x0+nx,d.y0+ny);ctx.quadraticCurveTo((d.x0+d.x)/2+nx*2.2,(d.y0+d.y)/2+ny*2.2,d.x-nx,d.y-ny)}ctx.stroke()}   // sgommate
 at(d.x+j,d.y-j,d.h,d.s,()=>{ctx.scale(1,Math.abs(fr)<.12?.12:fr);if(fr>0&&ch<1)dthImg(d,0);ctx.globalAlpha=a0*(fr>0?ch:1);dthImg(d,2);ctx.globalAlpha=a0;if(fr<0){ctx.fillStyle='#16130f';ctx.fillRect(-22,-8,44,16);ctx.fillStyle='#08080a';for(const x of[-18,-2,14])for(const y of[-12,9])ctx.fillRect(x-4,y,8,4)}});   // ribaltato: si vedono il fondo e le ruote
 if(fr>0){const k=mv?0:1;at(ox()+k*Math.cos(d.h+1.9)*7*d.s,oy()+k*Math.sin(d.h+1.9)*7*d.s,d.thr+(mv?(roll?Math.sin(d.t*2)*.5:0):.5*d.sg),d.s,()=>dthImg(d,1))}
 fl(mv?.45+.5*p:clamp(1-(d.t-d.T)/4,0,1),4)}
// ogni fotogramma · air 0: a terra, sotto la nebbia e le unità · 1: jet e kamikaze che cadono, sopra tutto
function dthDraw(ldt,air){const L=DTH.L;if(!L.length)return;let n=0;const x0=camX-70,y0=camY-70,x1=camX+W/zoom+70,y1=camY+H/zoom+70;
 for(let i=0;i<L.length;i++){const d=L[i];if((d.air?1:0)!==(air|0)){L[n++]=d;continue}
  d.t+=ldt;const r=d.t-d.T-DTH_REST;if(r>0)dthMark(d);if(r>=DTH_FADE){d.sl.d=null;continue}L[n++]=d;   // la macchia di sempre compare sotto il corpo che svanisce
  const vis=d.x>x0&&d.x<x1&&d.y>y0&&d.y<y1;ctx.globalAlpha=r>0?1-r/DTH_FADE:1;ctx.lineCap='round';dthOne(d,ldt,vis)}
 L.length=n;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
const dthReset=()=>{for(const s of DTH.sl)s.d=null;DTH.L.length=0};
// omino visto dall'alto: b = colore del vestito, h = colore della testa (indici di COLS), fr = fotogramma di passo;
// noRightArm = true → non disegna l'arto destro animato (y=+5.5): usato dagli infiltrati con l'arma estratta.
// i = indice del civile (nei temi con pa, un omino ogni N ha un altro disegno) · temi con ped (THEMES): tuta spaziale, sub, equipaggio (xPedArt in AGmapX.js)
// lk = aspetto (civLook): capelli lunghi, vestito, cappotto, cappuccio, cappello, zaino, borsa, giacca al neon, ombrello · senza lk (o divise di militari e operai): l'omino di sempre
function civPed(b,h,fr,noRightArm,i,lk){const k=((b*CPAL.length+h)*2+fr)+(noRightArm?1000:0),st=typeof xPedK==='function'?xPedK(i):0;
 if(st){if(st<0)return xFish(b,h,fr);const X=CIVS.x||(CIVS.x={}),kk=st*4096+k;return X[kk]||(X[kk]=xPedArt(st,b,h,fr,noRightArm))}   // immagine pronta, rifatta solo al cambio di tema (civSpr)
 if(lk!=null&&b<COLS.length){if(noRightArm&&PED_LOOKS[lk].s===9)lk%=PED_LN;const kl=((lk*CPAL.length+b)*2+fr)*2+(noRightArm?1:0),L=CIVS.L||(CIVS.L=[]);   // armato: niente ombrello
  return L[kl]||(L[kl]=duskPed(CIVS.mk(17,17,g=>pedLook(g,PED_LOOKS[lk],CPAL[b],fr,noRightArm),CIV_SP,PED_Q)))}
 return CIVS.p[k]||(CIVS.p[k]=duskPed(CIVS.mk(14,14,g=>pedLook(g,{s:h===COLS.length+1?-3:b===COLS.length?-2:-1,hc:CPAL[h],sk:PED_SKIN[(b*3+h)%PED_SKIN.length],sc:1,ne:'#d8f03a',bt:b===COLS.length?7:h===COLS.length+1?8:(b+h)%4,tc:'#e8e4da'},CPAL[b],fr,noRightArm),CIV_SP,PED_Q)))}   // classi: militari e poliziotti col basco, operai con l'elmetto   // omino classico (classi: militari, operai...): testa = casco o capelli del colore della classe
// ===== aspetti degli omini in città: tabella fissa (dal seed del codice, uguale ovunque), scelta per civile da civLook · solo grafica locale, niente rete =====
// stili: 0 classico · 1 capelli lunghi · 2 vestito con gonna e capelli lunghi · 3 cappotto lungo · 4 felpa col cappuccio · 5 cappello a tesa · 6 zaino · 7 borsa a mano · 8 giacca scura con strisce al neon · 9 ombrello (solo con la pioggia)
const PED_HAIR=['#16110d','#2e1c12','#4a2c18','#6b4423','#a0703a','#d9b45a','#ecd88a','#8a2a18','#c4c4cc','#ff3ad8','#3cdcff','#7dff8a'];   // nero, castani, biondi, rosso, grigio, tinte al neon
const PED_SKIN=['#f2cfb0','#e0ac84','#b97a50','#8a5434','#5c3820'];
const PED_ACC=['#24262c','#3a3f48','#5b3a22','#7a5a34','#8c1f2a','#1f3a66','#2f4a2f','#c9c2ae','#e6e8ec','#4a2a5e'];   // cappotti, zaini, borse, cappelli
const PED_NEON=['#3cdcff','#ff3ad8','#ffe14d','#7dff8a','#ff6a3a'];
const PED_UMB=['#1c1d22','#8c1f2a','#1f3a66','#e8e2d4','#3cdcff','#ff3ad8','#ffd23f','#2f4a2f'];
// vestiti: oltre ai colori delle squadre, una tavolozza di tinte da città (60% degli aspetti ne usa una: molta più varietà nella folla)
const PED_CLOTH=['#2b2f3a','#3d4552','#5a6270','#8a8f98','#c9c4b8','#e8e4da','#6b2a2a','#a8362f','#d0643a','#e0a43a','#c8b44a','#4a6a3a','#2f5a4a','#2a6a8a','#3a5aa8','#25356a','#5a3a7a','#8a4a7a','#c86a8a','#7a5a3a','#a07a52','#3a2a22'];
// stili (s): 0 classico · 1 capelli lunghi · 2 gonna · 3 cappotto · 4 felpa · 5 cappello a tesa · 6 zaino · 7 borsa · 8 neon · 9 ombrello ·
// 10 maniche corte · 11 giacca e cravatta · 12 cappellino da baseball · 13 coda di cavallo · 14 berretto di lana · 15 cuffie · 16 capelli ricci · 17 sciarpa · 18 telefono all'orecchio · 19 anziano col bastone · 20 bicchiere in mano · 21 gilet con le tasche
const PED_W={0:12,1:10,2:8,3:8,4:8,5:4,6:7,7:6,8:5,10:8,11:6,12:7,13:6,14:5,15:5,16:5,17:4,18:5,19:3,20:4,21:4};
const pk2=(R,a)=>a[R()*a.length|0];
const PED_LOOKS=(()=>{const R=rng(5150),L=[],ks=Object.keys(PED_W).map(Number),sw=ks.reduce((a,k)=>a+PED_W[k],0),pk=a=>a[R()*a.length|0];
 for(let n=0;n<96;n++){let x=R()*sw,st=0;for(const k of ks){x-=PED_W[k];st=k;if(x<0)break}
  L.push({s:st,hc:st===19?'#c4c4cc':R()<.85?pk(PED_HAIR.slice(0,9)):pk(PED_HAIR.slice(9)),sk:pk(PED_SKIN),ac:pk(PED_ACC),ne:pk(PED_NEON),sc:.9+R()*.2,bc:R()<.6?pk(PED_CLOTH):null,tc:pk(PED_CLOTH.concat(PED_NEON))})}
 {const R3=rng(5152),HM=[0,0,1,2,3,4,5,11,12],HF=[6,7,8,9,10,11,13,9,8];L.forEach(l=>{const s=l.s;l.f=s===2?1:(s===1||s===13)?(R3()<.85?1:0):s===19?(R3()<.5?1:0):(R3()<.5?1:0);l.hs=pk2(R3,l.f?HF:HM)})}   // donna o uomo, taglio di capelli
 {const R2=rng(5151);L.forEach(l=>{l.bt=l.s===11?1:l.s===19?pk2(R2,[0,3,9]):pk2(R2,[0,0,0,1,2,3,4,5,6,7,8,9,1,2,6])})}
 {const c={};L.forEach(l=>c[l.s]=(c[l.s]||0)+1);let j=0;for(const k of ks)if(!c[k]){while(c[L[j].s]<4)j++;c[L[j].s]--;L[j].s=k;c[k]=1;if(k===19)L[j].hc='#c4c4cc';j++}}   // ogni stile almeno una volta
 for(let n=0;n<8;n++)L.push({s:9,hc:pk(PED_HAIR.slice(0,9)),sk:pk(PED_SKIN),ac:PED_UMB[n],ne:pk(PED_NEON),sc:.95+R()*.1});
 return L})();
const PED_LN=96;   // aspetti senza ombrello (gli ultimi 8 hanno l'ombrello)
// aspetto del civile i (o dell'infiltrato con questo id): numero fisso dall'indice e dal seed · con la pioggia un omino su quattro apre l'ombrello
function civLook(i){let h=Math.imul((i|0)^0x27d4eb2f,0x9e3779b1)^((M&&M.seed)|0);h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h>>>=0;
 return WX.rain&&(h&3)===0?PED_LN+((h>>>3)&7):(h>>>5)%PED_LN}
// disegno di un aspetto (14 × 14 unità, testa verso +x come l'omino classico)
function pedLook(g,L,body,fr,nra){body=L.bc||body;const S=L.s,dk='#111',sh=shade(body,-.35);g.scale(L.sc,L.sc);g.lineWidth=.8;g.strokeStyle=dk;g.lineJoin='round';
 const el=(x,y,rx,ry,f,st)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=f;g.fill();if(st)g.stroke()};
 // braccia: manica (si allunga avanti o indietro col passo) con il polsino e la mano
 const arms=c=>{const sl=c==='#222'?shade(body,-.18):c;for(const[ax,ay]of nra?[[fr?2:-2,-5.5]]:[[fr?2:-2,-5.5],[fr?-2:2,5.5]]){const hx=ax*1.75;
   g.fillStyle=sl;g.strokeStyle='rgba(0,0,0,.7)';g.lineWidth=.5;g.beginPath();g.ellipse(ax*.85,ay,2,1.25,0,0,TAU);g.fill();g.stroke();
   g.fillStyle='rgba(0,0,0,.3)';g.fillRect(hx-(ax>0?.95:-.45),ay-.95,.5,1.9);   // polsino
   el(hx,ay*1.02,.85,.8,L.sk,0);g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=.35;g.stroke()}g.strokeStyle=dk;g.lineWidth=.8};
 // busto: volume (luce sulle spalle), pieghe, colletto
 // forma del busto (L.bt): 0 normale · 1 spalle larghe e squadrate · 2 snello · 3 robusto · 4 giacca aperta sulla maglia · 5 piumino trapuntato · 6 maglietta con la stampa · 7 giubbotto con le spalline · 8 salopette con le bretelle · 9 cardigan coi bottoni
 const BT=L.bt|0,BD=[[3,5.5],[3.1,5.8],[2.6,4.9],[3.5,5.9],[3,5.5],[3.4,5.9],[3,5.4],[3.2,5.9],[3,5.5],[3,5.6]][BT]||[3,5.5];
 const shp=(x,rx,ry)=>{g.beginPath();if(BT===1||BT===7){g.roundRect(x-rx,-ry,rx*2,ry*2,[rx*.9,rx*.9,rx*.9,rx*.9])}else if(BT===5){for(let i=0;i<=24;i++){const a=i/24*TAU,w=1+.05*Math.cos(a*6);g.lineTo(x+Math.cos(a)*rx*w,Math.sin(a)*ry*w)}g.closePath()}else g.ellipse(x,0,rx,ry,0,0,TAU)};
 const tor=(c,rx,ry,x)=>{x=x||0;rx=rx||BD[0];ry=ry||BD[1];shp(x,rx,ry);g.fillStyle=c;g.fill();g.stroke();g.save();shp(x,rx-.4,ry-.4);g.clip();
   el(x+rx*.15,0,rx*.55,ry*.75,'rgba(255,255,255,.13)',0);el(x-rx*.9,0,rx*.5,ry*.9,'rgba(0,0,0,.18)',0);
   g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=.35;g.beginPath();g.moveTo(x-.8,-ry*.62);g.quadraticCurveTo(x+.6,-ry*.4,x+.4,-ry*.12);g.moveTo(x-.8,ry*.62);g.quadraticCurveTo(x+.6,ry*.4,x+.4,ry*.12);g.stroke();g.restore();
   g.fillStyle=shade(c,-.3);g.beginPath();g.ellipse(x+rx*.62,0,.8,2.4,0,0,TAU);g.fill();
   const T=L.tc||'#e8e4da';g.save();shp(x,rx-.3,ry-.3);g.clip();g.lineWidth=.4;
   if(BT===4){g.strokeStyle=T;g.lineWidth=1.3;g.beginPath();g.arc(x+1,0,3,Math.PI*.62,Math.PI*1.38);g.stroke();g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.35;g.beginPath();g.arc(x+1,0,3.7,Math.PI*.64,Math.PI*1.36);g.stroke();for(const y of[-1,1]){g.beginPath();g.moveTo(x+.6,y*3.2);g.lineTo(x+1.6,y*(ry-.6));g.stroke()}}   // giacca col colletto alzato (in contrasto) e le cuciture delle spalle
   if(BT===5){g.strokeStyle='rgba(0,0,0,.3)';g.beginPath();for(let y=-ry+1.4;y<ry-.8;y+=1.6){g.moveTo(x-rx,y);g.lineTo(x+rx,y)}g.stroke();g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();for(let y=-ry+2;y<ry-.8;y+=1.6){g.moveTo(x-rx,y);g.lineTo(x+rx,y)}g.stroke()}   // piumino: trapuntatura
   if(BT===6){g.fillStyle=T;g.beginPath();g.moveTo(x-1.6,-1.6);g.lineTo(x-1.6,1.6);g.lineTo(x-2.7,1.1);g.lineTo(x-2.7,-1.1);g.closePath();g.fill();g.fillStyle=shade(T,-.4);g.fillRect(x-2.4,-.7,.5,1.4);g.fillStyle=T;for(const y of[-1,1])g.fillRect(x-.8,y*(ry-1)-.4,2,.8)}   // maglietta: stampa sulla schiena e righe sulle maniche
   if(BT===7){g.fillStyle=shade(c,-.25);for(const y of[-1,1])g.fillRect(x-1.4,y*(ry-1.3)-.5,2.6,1);g.fillStyle='#c8b070';for(const y of[-1,1])g.fillRect(x+.9,y*(ry-1.3)-.25,.5,.5);g.strokeStyle='rgba(0,0,0,.35)';g.beginPath();g.moveTo(x-rx,0);g.lineTo(x-.8,0);g.stroke()}   // giubbotto: spalline coi bottoni e cucitura sulla schiena
   if(BT===8){g.strokeStyle=T;g.lineWidth=.9;g.beginPath();for(const y of[-1,1]){g.moveTo(x-rx,y*1.8);g.lineTo(x+rx,y*2.2)}g.stroke();g.fillStyle='#c8b070';for(const y of[-2.1,2.1])g.fillRect(x+rx-1.1,y-.3,.6,.6)}   // salopette: bretelle con le fibbie
   if(BT===9){g.strokeStyle='rgba(0,0,0,.25)';g.beginPath();for(let y=-ry+1;y<ry;y+=.9){g.moveTo(x-rx,y);g.lineTo(x-1.4,y)}g.stroke();g.fillStyle=T;for(const y of[-1,1]){g.beginPath();g.ellipse(x-.4,y*(ry-1.3),1.2,.8,0,0,TAU);g.fill()}}   // maglione a coste con le toppe sulle spalle
   g.restore();
   if(L.f){for(const y of[-1.75,1.75]){g.beginPath();g.ellipse(x+rx+.3,y,1.6,1.7,0,0,TAU);g.fillStyle=shade(c,.06);g.fill();g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.45;g.stroke();g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.arc(x+rx+.1,y-.5,.65,0,TAU);g.fill()}g.strokeStyle=dk;g.lineWidth=.8}};   // donne: seno sul davanti · colletto sotto la testa
 // testa vista dall'alto: capelli con riga e riflesso, fronte e naso verso +x, orecchie
 // testa vista dall'alto: capelli con riga e riflesso, fronte e naso verso +x, orecchie · L.hs = taglio di capelli (vedi PED_HS)
 const head0=(hc)=>{el(.8,-2.6,.55,.6,L.sk,0);el(.8,2.6,.55,.6,L.sk,0);el(1,0,2.5,2.5,hc,1);g.save();g.beginPath();g.arc(1,0,2.1,0,TAU);g.clip();
   el(3.1,0,1.15,1.9,L.sk,0);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(3.6,-.25,.6,.5);   // fronte e naso
   g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=.45;g.beginPath();g.arc(.6,-.2,1.3,Math.PI*.95,Math.PI*1.55);g.stroke();g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.35;g.beginPath();g.moveTo(-1.2,-.5);g.lineTo(1.9,-.4);g.stroke();g.restore()};
 const head=(hc)=>{const own=hc!=null;hc=hc||L.hc;const H=own?0:(L.hs|0),hl=shade(hc,.2),hd=shade(hc,-.25);
  if(H===9)el(-2.2,0,3.3,2.9,hc,1);   // lunghi lisci: scendono sulle spalle
  if(H===10)for(const y of[-1.3,1.3]){for(let k=0;k<4;k++)el(-2-k*1.1,y,.75,.6,k%2?hd:hc,1)}   // trecce
  if(H===7)for(const y of[-2.6,2.6])el(-1.6,y,1.1,.9,hc,1);   // codini
  if(H===6)el(-1.9,0,1.3,1.3,hc,1);   // chignon
  if(H===12)el(-1.7,0,1,1,hc,1);   // codino alto da uomo
  if(H===8)el(.2,0,2.9,3,hc,1);   // caschetto: più largo ai lati
  if(H===1||H===2||H===3){el(.8,-2.6,.55,.6,L.sk,0);el(.8,2.6,.55,.6,L.sk,0);el(1,0,2.5,2.5,L.sk,1);g.save();g.beginPath();g.arc(1,0,2.2,0,TAU);g.clip();el(.4,-.5,1.1,.8,'rgba(255,255,255,.3)',0);   // testa rasata o calva
    if(H===1){g.globalAlpha=.55;el(.6,0,2.3,2.3,hc,0);g.globalAlpha=1}   // rasati
    if(H===2){g.strokeStyle=hc;g.lineWidth=1.1;g.beginPath();g.arc(1,0,2.1,Math.PI*.55,Math.PI*1.45);g.stroke()}   // calvo: corona di capelli dietro
    if(H===3){g.fillStyle=hc;g.fillRect(-1.6,-.7,4.6,1.4);g.fillStyle=hl;g.fillRect(-1.6,-.25,4.6,.4)}   // cresta
    g.fillStyle='rgba(0,0,0,.25)';g.fillRect(3.4,-.25,.6,.5);g.restore();return}
  head0(hc);
  if(H===4){g.fillStyle=hc;g.beginPath();g.ellipse(2.6,-.3,1.3,1.5,-.3,0,TAU);g.fill();g.strokeStyle='#111';g.lineWidth=.5;g.stroke();g.strokeStyle=hl;g.lineWidth=.35;g.beginPath();g.moveTo(1.6,-.9);g.quadraticCurveTo(2.8,-.8,3.3,.2);g.stroke()}   // ciuffo all'insù
  if(H===5){g.strokeStyle=hd;g.lineWidth=.45;g.beginPath();g.moveTo(-1.3,-1.1);g.lineTo(2.6,-1);g.stroke();g.strokeStyle=hl;g.lineWidth=.4;for(let k=0;k<3;k++){g.beginPath();g.moveTo(-.8+k*.9,-.7);g.lineTo(-.4+k*.9,1.8);g.stroke()}}   // riga di lato e pettinati
  if(H===8||H===13){g.fillStyle=hc;g.beginPath();g.ellipse(2.8,H===13?-.6:0,.9,H===13?1.6:2,0,0,TAU);g.fill()}   // frangia (pixie: di lato)
  if(H===11){g.fillStyle=hl;for(let a=0;a<TAU;a+=TAU/8)el(1+Math.cos(a)*1.7,Math.sin(a)*1.7,.6,.6,hl,0)}   // ricci
  if(H===9||H===6||H===7||H===12){g.strokeStyle=hd;g.lineWidth=.35;g.beginPath();g.moveTo(-1.3,0);g.lineTo(2.4,0);g.stroke()}};   // riga in mezzo
 if(S===-1){arms('#222');tor(body);head();return}   // omino classico
 if(S===-2){arms('#222');tor(body);head('#2a1c12');el(.5,-.3,2.6,2.4,L.hc,1);el(-.6,-1.2,1,.9,shade(L.hc,.15),0);el(1.8,-1.6,.45,.45,'#d4af37',0);return}   // militari e poliziotti: basco nel colore della classe con il fregio
 if(S===-3){arms('#222');tor(body);g.fillStyle=L.ne||'#ff8a1a';g.globalAlpha=.9;g.fillRect(-1.6,-5,.9,10);g.globalAlpha=1;head();el(1,0,3,3,L.hc,1);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.4;g.beginPath();g.arc(1,0,2.3,0,TAU);g.moveTo(-1.3,0);g.lineTo(3.3,0);g.stroke();return}   // operai: elmetto da cantiere e bretelle riflettenti
 if(S===9){arms('#222');el(0,0,3,5.5,body,1);head();   // ombrello: copre quasi tutto l'omino
  g.globalAlpha=.94;el(.6,0,6.3,6.3,L.ac,1);g.globalAlpha=1;g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.5;g.beginPath();for(let a=0;a<8;a++){const c=Math.cos(a*TAU/8),s=Math.sin(a*TAU/8);g.moveTo(.6,0);g.lineTo(.6+c*6.2,s*6.2)}g.stroke();
  el(.6,0,.7,.7,'#ddd',0);g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.ellipse(-.6,-2,3,1.6,-.5,0,TAU);g.fill();return}   // riflesso sulla tela
 if(S===2){arms(L.sk);el(-.6,0,4.3,5,body,1);g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=.5;g.beginPath();g.ellipse(-.6,0,3.3,4,0,0,TAU);g.stroke();g.strokeStyle=dk;g.lineWidth=.8;   // gonna larga
  el(.2,0,2.2,3.8,shade(body,.25),1);el(-1.6,0,2.8,2.4,L.hc,0);el(1,0,2.3,2.3,L.hc,1);return}   // spalle, capelli lunghi sulla schiena
 if(S===3){arms(shade(L.ac,-.3));el(-1.6,0,2.6,4.8,shade(L.ac,-.25),0);el(-.3,0,3.4,5.8,L.ac,1);   // cappotto lungo: falde dietro, bavero
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.6;g.beginPath();g.moveTo(2.4,-2.4);g.lineTo(1,0);g.lineTo(2.4,2.4);g.stroke();for(const y of[-1.1,1.1])el(1.6,y,.3,.3,'#c8b070',0);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.4;g.beginPath();g.moveTo(-3.6,0);g.lineTo(-1,0);g.stroke();g.strokeStyle=dk;g.lineWidth=.8;head();return}   // bottoni e spacco dietro
 if(S===4){arms(sh);tor(body);el(.6,0,2.9,2.8,sh,1);el(.3,0,1.9,1.9,shade(body,-.5),0);el(2.2,0,1,1.5,L.sk,0);g.strokeStyle='#e8e8e8';g.lineWidth=.35;g.beginPath();g.moveTo(2.6,-1.4);g.lineTo(3.4,-1.8);g.moveTo(2.6,1.4);g.lineTo(3.4,1.8);g.stroke();return}   // cappuccio con l'interno scuro e i lacci   // cappuccio del colore della felpa, viso appena visibile
 if(S===5){arms('#222');tor(body);el(1,0,3.7,3.7,L.ac,1);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.4;g.beginPath();g.arc(1,0,3.1,0,TAU);g.stroke();el(1,0,2.1,2.1,shade(L.ac,-.3),0);g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=.5;g.beginPath();g.arc(1,0,2.1,0,TAU);g.stroke();return}   // cappello a tesa larga
 if(S===8){arms('#18181c');tor('#1c1d24');g.strokeStyle=L.ne;g.lineWidth=.9;g.beginPath();g.moveTo(-.6,-5);g.lineTo(-.6,5);g.moveTo(1.6,-3.6);g.lineTo(1.6,3.6);g.stroke();g.strokeStyle=dk;g.lineWidth=.8;head();return}   // giacca scura con strisce luminose
 if(S===10){arms(L.sk);tor(body);g.fillStyle=shade(body,-.2);for(const y of[-4.6,4.6]){g.beginPath();g.ellipse(-.2,y,1.4,1,0,0,TAU);g.fill()}head();return}   // maniche corte: braccia nude
 if(S===11){const su=L.bc&&hex(L.bc).reduce((a,b)=>a+b)<300?L.bc:'#2b2f3a';arms(su);tor(su);g.fillStyle='#f2f2ee';g.beginPath();g.moveTo(1.4,-1.8);g.lineTo(3,0);g.lineTo(1.4,1.8);g.closePath();g.fill();
  g.fillStyle=L.tc;g.beginPath();g.moveTo(2.6,-.45);g.lineTo(.2,0);g.lineTo(2.6,.45);g.closePath();g.fill();el(1.2,-3.6,.35,.35,'#d8d8d8',0);head();return}   // giacca, camicia e cravatta
 if(S===12){arms('#222');tor(body);head();el(1.3,0,2.5,2.5,L.tc,1);g.fillStyle=shade(L.tc,-.3);g.beginPath();g.ellipse(3.4,0,1.4,2.2,0,-Math.PI/2,Math.PI/2);g.fill();g.stroke();el(1,0,.45,.45,shade(L.tc,-.4),0);return}   // cappellino con la visiera avanti
 if(S===13){arms('#222');tor(body);el(-2.2,0,1.6,1.1,L.hc,1);el(-3.4,0,1,.8,L.hc,1);head();g.fillStyle=L.tc;g.fillRect(-1.6,-.6,.6,1.2);return}   // coda di cavallo con l'elastico
 if(S===14){arms('#222');tor(body);head();el(.9,0,2.5,2.5,L.tc,1);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.35;g.beginPath();for(let a=-1.2;a<=1.2;a+=.4){g.moveTo(.9,0);g.lineTo(.9+Math.cos(a+Math.PI)*2.4,Math.sin(a+Math.PI)*2.4)}g.stroke();el(-.6,0,.75,.75,shade(L.tc,.3),1);return}   // berretto di lana col pompon
 if(S===15){arms('#222');tor(body);head();g.strokeStyle='#1c1d22';g.lineWidth=.7;g.beginPath();g.moveTo(.6,-2.6);g.quadraticCurveTo(.2,0,.6,2.6);g.stroke();for(const y of[-2.7,2.7])el(.7,y,.9,.7,L.ne,1);return}   // cuffie
 if(S===16){arms('#222');tor(body);el(.6,0,3,3,L.hc,1);g.fillStyle=shade(L.hc,.18);for(let a=0;a<TAU;a+=TAU/9)el(.6+Math.cos(a)*1.9,Math.sin(a)*1.9,.75,.75,g.fillStyle,0);el(2.9,0,.9,1.4,L.sk,0);return}   // capelli ricci
 if(S===17){arms('#222');tor(body);g.fillStyle=L.tc;g.beginPath();g.ellipse(1,0,2.2,3.4,0,0,TAU);g.fill();g.stroke();g.fillRect(-2.6,2,3.2,1.2);g.strokeRect(-2.6,2,3.2,1.2);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.35;for(const y of[-2,0,2]){g.beginPath();g.moveTo(-.4,y);g.lineTo(2.4,y);g.stroke()}g.strokeStyle=dk;g.lineWidth=.8;head();return}   // sciarpa
 if(S===18){arms('#222');tor(body);head();el(1.6,2.9,1,.8,L.sk,0);g.fillStyle='#14161a';g.fillRect(1,2.2,1.6,.9);g.fillStyle=L.ne;g.fillRect(1.2,2.4,.6,.4);return}   // telefono all'orecchio (il braccio piegato resta sotto)
 if(S===19){arms(shade(body,-.18));tor(body);if(!nra){g.strokeStyle='#5a3a22';g.lineWidth=.8;g.beginPath();g.moveTo(3.4,5.6);g.lineTo(5.4,6);g.stroke();el(5.6,6,.5,.5,'#2a1a10',0)}g.strokeStyle=dk;g.lineWidth=.8;head();return}   // anziano col bastone
 if(S===20){arms('#222');tor(body);head();if(!nra){const cx=(fr?-2:2)*1.75+.6;el(cx,5.9,.95,.95,'#f2ede2',1);el(cx,5.9,.6,.6,'#5a3420',0)}return}   // bicchiere di caffè in mano
 if(S===21){arms('#222');tor(body);g.fillStyle=L.tc;g.beginPath();g.ellipse(-.2,0,2.7,5,0,0,TAU);g.fill();g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=.4;g.stroke();g.fillStyle=shade(L.tc,-.3);for(const y of[-3,3])g.fillRect(.3,y-.8,1.6,1.6);g.fillStyle=body;g.fillRect(-.4,-.4,3,.8);g.strokeStyle=dk;g.lineWidth=.8;head();return}   // gilet con le tasche
 arms('#222');
 if(S===6){g.fillStyle=L.ac;g.beginPath();g.roundRect(-5,-3,3.2,6,1.2);g.fill();g.stroke();g.fillStyle=shade(L.ac,-.3);g.fillRect(-4.6,-2.2,1.2,4.4);g.fillStyle='#c8c8c8';g.fillRect(-2.4,-1.2,.5,.5);for(const y of[-2.4,2.4]){g.fillStyle=shade(L.ac,-.45);g.fillRect(-2.2,y-.35,3.2,.7)}}   // zaino: tasca, zip, spallacci
 tor(body);
 if(S===7&&!nra){const bx=fr?-3.4:.4;g.fillStyle=L.ac;g.beginPath();g.roundRect(bx,5.4,3.2,2.2,.6);g.fill();g.stroke();g.strokeStyle=shade(L.ac,-.4);g.lineWidth=.35;g.beginPath();g.moveTo(bx+.4,6.1);g.lineTo(bx+2.8,6.1);g.stroke();g.fillStyle='#d8c070';g.fillRect(bx+1.3,6.4,.6,.5);g.strokeStyle=dk;g.lineWidth=.8}   // borsa: patta e fibbia
 if(S===1){el(-2,0,3.3,2.7,L.hc,1);el(1,0,2.4,2.4,L.hc,1);return}   // capelli lunghi che scendono sulle spalle
 head()}
const duskPed=cv=>{if(duskOn())duskTint(cv,[.72,.76,.86]);return cv};
// fucile d'assalto degli omini armati (infiltrati, guardie, poliziotti, banditi delle scenette): stesso ingombro e stessa bocca (x 30) dei due rettangoli di prima
// calcio, impugnatura, castello con finestra d'espulsione, caricatore curvo, astina con fori, mirino, canna e spegnifiamma · immagine pronta, una sola per tutti
let PED_GUN=null,PED_GUN_D=null;
function pedGun(g){const dk=duskOn();if(!PED_GUN||PED_GUN_D!==dk){const Q=5,c=document.createElement('canvas');c.width=28*Q;c.height=12*Q;const h=c.getContext('2d');h.scale(Q,Q);h.translate(-5,6);h.lineJoin='round';
  const P=(pts,f,lw)=>{h.beginPath();pts.forEach((p,i)=>i?h.lineTo(p[0],p[1]):h.moveTo(p[0],p[1]));h.closePath();h.fillStyle=f;h.fill();h.strokeStyle='#050505';h.lineWidth=lw||.5;h.stroke()};
  P([[5.4,-1.6],[9,-2.2],[9,2.2],[5.4,2.6],[5,.4]],'#23262b');h.fillStyle='rgba(255,255,255,.12)';h.fillRect(5.8,-1.2,3,.5);   // calcio
  P([[12,2.6],[13.6,2.6],[13,5],[11.6,5]],'#1a1c20',.4);   // impugnatura
  P([[15.2,2.8],[17.2,2.8],[18.4,5.6],[16.4,5.8]],'#2b2f35',.4);h.fillStyle='rgba(255,255,255,.18)';h.fillRect(15.6,3.2,1.2,.4);   // caricatore curvo
  P([[9,-2.6],[19.6,-2.6],[19.6,2.8],[9,2.8]],'#30353c',.55);h.fillStyle='#0b0c0e';h.fillRect(13.4,-1.2,3,1.2);h.fillStyle='#b8862e';h.fillRect(13.8,-.9,1.6,.6);   // castello con la cartuccia nella finestra
  h.fillStyle='rgba(255,255,255,.2)';h.fillRect(9.4,-2.2,9.8,.45);h.fillStyle='#1a1c20';for(let x=10;x<19;x+=1.1)h.fillRect(x,-3.2,.6,.6);   // binario sopra
  P([[19.6,-2],[26,-2],[26,2],[19.6,2]],'#25292e',.5);h.fillStyle='#050505';for(let x=20.4;x<25.6;x+=1.4){h.fillRect(x,-1.2,.8,.8);h.fillRect(x,.4,.8,.8)}   // astina forata
  P([[26,-.75],[29.2,-.75],[29.2,.75],[26,.75]],'#16181b',.4);P([[29.2,-1.1],[30.2,-1.1],[30.2,1.1],[29.2,1.1]],'#3a3f46',.35);h.fillStyle='#050505';h.fillRect(29.4,-.5,.6,1);   // canna e spegnifiamma
  P([[24.8,-3],[25.8,-3],[25.8,-2],[24.8,-2]],'#2b2f35',.3);P([[11,-3.6],[13.4,-3.6],[13.4,-2.6],[11,-2.6]],'#2b2f35',.3);   // mirini
  if(dk)duskTint(c,[.72,.76,.86]);PED_GUN=c;PED_GUN_D=dk}
 g.drawImage(PED_GUN,5,-6,28,12)}   // omini al crepuscolo

// ===== 5) veicoli guidabili dai giocatori (la logica è in AGveh.js, i valori in VEH_T di AGconf.js) =====
// Ogni disegno è centrato nell'origine con la prua verso +x. h = scafo (direzione di marcia), tu = torretta / torso (direzione di mira).
// I segni dei danni usano il veicolo stesso (v.hp / v.mhp), come per le unità nemiche.
const VEHS={};   // immagini pronte dei veicoli civili guidabili, una per tipo e colore (scala: CIV_SV, la stessa delle auto in strada; si legge al disegno perché AGsim.js carica dopo questo file)
const vehCol=(v,q)=>{const c=vehCol0(v,q);return Array.isArray(c)?c.map(uCol):uCol(c)};   // al crepuscolo: colori notturni (uCol)
function vehCol0(v,q){const T=VEH_T[v.k];
 if(T.mc)return T.mc[(v.ci|0)%T.mc.length];   // moto: il suo colore, chiunque la guidi
 if(T.col)return T.col;   // colore fisso del mezzo (escavatore giallo)
 if(T.sky)return SKY_COLS[(v.ci|0)%SKY_COLS.length];
 if(T.civ){const t=CIV_VEH.find(z=>z.n==T.civ);return t.cols[(v.ci|0)%t.cols.length]}   // civili: il loro colore, chiunque li guidi
 return q?COLS[q.ci|0][0]:VEH_MIL_COL}                                              // militari: colore del pilota, olivastro se parcheggiati
// z = ingrandimento dell'immagine (pixel dello schermo per unità del disegno, a passi di 0,5): l'immagine è nitida come i mezzi disegnati dal vivo, invece di essere stirata
let VEHS_N=0;const vehsPut=(k,im)=>{if(++VEHS_N>80){for(const q in VEHS)delete VEHS[q];VEHS_N=1}return VEHS[k]=im};   // tetto di immagini (cambi di zoom e di colore)
const vehZ=()=>{const m=ctx.getTransform();return Math.min(6,Math.max(1,Math.ceil(Math.hypot(m.a,m.b)*2)/2))};
function vehCivImg(name,col,z){z=z||1;const k=name+col+'|'+(M?M.th|0:0)+'|'+z;let im=VEHS[k];if(im)return im;civSpr();const t=CIV_VEH.find(q=>q.n==name);
 return vehsPut(k,CIVS.mk(t.w,t.h,g=>{civArt(name)(g,col);civEm(g,name,col)},CIV_SV*z))}
// camion della tecnologia (missione 12) all'aperto in città: disegno proprio · sugli altri pianeti resta il camion del tema
function vehTechImg(z){z=z||1;const k='tech|'+(M?M.th|0:0)+'|'+z;let im=VEHS[k];if(im)return im;civSpr();return vehsPut(k,CIVS.mk(68,30,g=>{artTechTruck(g);emTechTruck(g)},CIV_SV*z))}
// disegno di un veicolo civile: quello del tema se c'è (xCivArt in AGmapX.js: sottomarini, rover, mezzi a levitazione, cingolati), altrimenti quello normale
const civArt=n=>(typeof xCivArt==='function'&&xCivArt(n))||CIV_DRAW[n];
// JET GUIDABILE: caccia monoposto, versione sci-fi di un F/A-18C: muso lungo e affilato, cupolino a bolla, grandi estensioni del bordo d'attacco (LEX) che
// corrono lungo l'abitacolo fino alle ali, prese d'aria sotto le LEX, ali trapezoidali fisse, due derive inclinate verso l'esterno davanti ai piani di coda,
// due motori vicini con gli ugelli affiancati, scarichi al plasma, linee luminose. Niente missili né pod sotto le ali. Scala .8 (circa 62 px di lunghezza).
// sw (freccia delle ali) non serve più: le ali sono fisse. shadow: solo la sagoma, nera trasparente
const JET_BODY=[[36,0],[30,-2.2],[20,-4],[12,-5],[2,-5.6],[-20,-6],[-32,-6],[-38,-5],[-38,5],[-32,6],[-20,6],[2,5.6],[12,5],[20,4],[30,2.2]];   // fusoliera
const JET_HALF={lex:[[20,-4],[10,-6.5],[0,-9.5],[-7,-12],[-7,-5.5],[12,-5]],                      // LEX (lato y<0, speculare)
 wing:[[-5,-5.6],[-6,-11.5],[-15,-33],[-21,-33],[-23,-11.5],[-23,-5.8]],                            // ala: parte dalla fusoliera (niente buco), punta 6, bordo d'attacco a freccia
 stab:[[-29,-6],[-36,-19],[-42,-19],[-41,-6]],                                                       // piano di coda
 fin:[[-17,-5.5],[-30,-13],[-34.5,-13],[-30,-5.5]]};                                                 // deriva inclinata verso l'esterno (vista dall'alto)
const jetPoly=(c,P)=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath()};
function jetSil(c,fill){c.fillStyle=fill;for(const sy of[-1,1]){c.save();c.scale(1,sy);for(const P of[JET_HALF.lex,JET_HALF.wing,JET_HALF.stab,JET_HALF.fin]){jetPoly(c,P);c.fill()}c.restore()}jetPoly(c,JET_BODY);c.fill()}
// due modelli di jet guidabile, scelti a caso per ogni mezzo (dall'id: uguale su tutti i client): 0 = stile F/A-18 (ali fisse), 1 = stile F-14 (ali a geometria variabile)
const jetModel=v=>((((v.id|0)+1)*2654435761)>>>0)%2;
function artJet(v,col,h,fl,shadow,eng,sw){if(jetModel(v)===1){artJetT(v,col,h,fl,shadow,eng,sw);return}const c=ctx;c.save();c.rotate(h);c.scale(.8,.8);
 if(shadow){jetSil(c,'rgba(0,0,0,.28)');c.restore();return}
 const dk=shade(col,-.22),dk2=shade(col,-.42),lt=shade(col,.2),GL='rgba(110,225,255,.9)',t=performance.now();
 for(const sy of[-1,1]){c.save();c.scale(1,sy);const H=JET_HALF;
  mPoly(c,H.stab,dk,'#111',1.1);mLine(c,-30,-7.5,-37,-18.4,lt,.8);                                     // piano di coda
  mPoly(c,H.wing,col,'#111',1.3);mLine(c,-6,-11.5,-15,-33,lt,1.4);                                     // ala con bordo d'attacco chiaro
  mPoly(c,[[-19,-12],[-21,-24],[-22.4,-24],[-23,-12]],dk,'rgba(0,0,0,.5)',.8);mPoly(c,[[-20.2,-25],[-20.8,-32.4],[-22,-32.4],[-22.6,-25]],dk2,'rgba(0,0,0,.5)',.8);   // flap e alettone
  mPoly(c,[[-7.5,-14],[-12,-25],[-13.4,-25],[-9,-14]],shade(col,-.08),null,0);                          // slat del bordo d'attacco (pannello)
  mLine(c,-11,-12,-18,-30,'rgba(0,0,0,.28)',.8);
  mRect(c,-21,-34.4,6,1.6,'#2a2d32','#111',.6);                                                        // guida d'estremità (vuota)
  mEll(c,-18,-34,1.6,1.6,0,sy>0?(((t/500|0)&1)?'#ff3b3b':'#5a1010'):'#5fe08a');                         // luce di navigazione: rossa a sinistra (lampeggia), verde a destra
  mPoly(c,H.lex,col,'#111',1.2);mLine(c,20,-4,10,-6.5,GL,1);mLine(c,10,-6.5,0,-9.5,GL,1);mLine(c,0,-9.5,-7,-12,GL,1);   // LEX con il filo luminoso
  mPoly(c,[[5,-8.3],[0,-10.3],[-6,-12.6],[-6,-14],[0,-11.6],[5,-9.2]],'#06080a','#111',.6);   // presa d'aria: la bocca scura spunta da sotto la LEX
  mPoly(c,H.fin,shade(col,-.08),'#111',1.1);mLine(c,-19,-6,-31.5,-12.6,lt,.8);mRect(c,-33,-13.2,2.4,1.4,'#e6b422');   // deriva con la luce di coda
  c.restore()}
 mPoly(c,JET_BODY,col,'#111',1.4);                                                                    // fusoliera
 mPoly(c,[[10,-3.2],[-30,-3.6],[-30,3.6],[10,3.2]],dk,null,0);mLine(c,-30,0,8,0,GL,.9);                 // dorso con la linea luminosa
 for(const x of[-4,-14,-24])mLine(c,x,-5.8,x,5.8,'rgba(0,0,0,.35)',.8);                                 // pannelli
 mPoly(c,[[36,0],[30,-2],[30,2]],dk2,null,0);                                                         // radome
 mPoly(c,[[25,0],[22,-2.8],[14,-3.4],[9,-2.6],[9,2.6],[14,3.4],[22,2.8]],'#7fcfff','#0a2030',1.1);     // cupolino a bolla
 mLine(c,13,-3.3,13,3.3,'#0a2030',.8);mEll(c,19,-1.2,2.8,.8,0,'rgba(255,255,255,.75)');
 for(const y of[-3.1,3.1]){mEll(c,-39,y,2,2.8,0,'#2a2d32','#111',1);mEll(c,-39,y,1,1.7,0,'#0b1620')}    // ugelli affiancati
 if(eng){for(const y of[-3.1,3.1]){c.fillStyle='rgba(90,200,255,.55)';circle(-42,y,3.6);c.fillStyle='rgba(200,245,255,.95)';circle(-40.5,y,1.7)}}   // scarichi al plasma
 mEll(c,-25,0,1.2,1.2,0,(t/350|0)&1?'#ffffff':'#666');                                                // luce anticollisione
 dmgOn(c,v,0,-4,14,16,1.2);
 if(fl>0){c.fillStyle='#fff';circle(37,0,3.5)}
 c.restore()}
// JET STILE F-14 (sci-fi): fusoliera larga e piatta, gondole dei motori strette e attaccate alla fusoliera, grandi "guanti" alari fissi, ali a geometria variabile
// (sw: 0 aperte da fermo, 1 chiuse a tutta velocità, rientrano sotto i guanti), due derive inclinate sulle gondole, grandi piani di coda, ugelli grandi con scarichi al plasma.
// Muso e abitacolo hanno la misura normale; tutto ciò che sta dietro (da x = 8 in giù) è allungato di JETT_STR. Niente pod sotto le ali né prese d'aria scure ai lati dell'abitacolo.
const JETT_STR=1.25;   // allungamento dietro all'abitacolo (+25%)
const JETT_NOSE=[[35,0],[28,-2.6],[18,-4.4],[8,-5.4],[8,5.4],[18,4.4],[28,2.6]];
const JETT_HALF={glove:[[10,5],[-2,16.5],[-14,17],[-14,6]],nac:[[9,7],[9,13],[-31,12.6],[-33,11.8],[-33,8],[-31,7]],stab:[[-25,12],[-34,25],[-39,24.5],[-36,12]],fin:[[-17,9],[-31,14.5],[-34.5,14.5],[-30,9]]};
const JETT_WING=(sw)=>{const a=.3+sw*.82,L=30-sw*3,ca=Math.cos(a),sa=Math.sin(a),P=(u,w)=>[-7-u*sa-w*ca,13+u*ca-w*sa];return{pts:[P(0,7),P(L,2.5),P(L,-2.5),P(0,-5)],tip:P(L,0)}};
const jettStr=c=>{c.translate(8,0);c.scale(JETT_STR,1);c.translate(-8,0)};   // allunga all'indietro, il muso resta com'è
function artJetT(v,col,h,fl,shadow,eng,sw){const c=ctx;sw=clamp(sw||0,0,1);c.save();c.rotate(h);c.scale(.8,.8);
 if(shadow){c.fillStyle='rgba(0,0,0,.28)';c.save();jettStr(c);for(const sy of[-1,1]){c.save();c.scale(1,sy);for(const P of[JETT_WING(sw).pts,JETT_HALF.glove,JETT_HALF.nac,JETT_HALF.stab]){jetPoly(c,P);c.fill()}
   c.beginPath();c.ellipse(-35,10,3.6,5.1,0,0,TAU);c.fill();c.restore()}c.fillRect(-30,-7,40,14);c.restore();jetPoly(c,JETT_NOSE);c.fill();c.restore();return}
 const dk=shade(col,-.22),dk2=shade(col,-.42),lt=shade(col,.2),GL='rgba(110,225,255,.9)',t=performance.now();
 c.save();jettStr(c);
 for(const sy of[-1,1]){c.save();c.scale(1,sy);const W=JETT_WING(sw),q=W.pts,H=JETT_HALF;
  mPoly(c,H.stab,dk,'#111',1.1);mLine(c,-27,14,-35,23.5,lt,.8);                                    // piano di coda
  mPoly(c,q,col,'#111',1.3);mLine(c,q[3][0],q[3][1],q[2][0],q[2][1],lt,1.4);                        // ala con bordo d'attacco chiaro
  mPoly(c,[q[0],[q[0][0]*.5+q[1][0]*.5,q[0][1]*.5+q[1][1]*.5],[q[1][0]*.85+q[2][0]*.15,q[1][1]*.85+q[2][1]*.15],q[1]],dk,'rgba(0,0,0,.5)',.8);   // flap
  mEll(c,W.tip[0],W.tip[1],1.6,1.6,0,sy<0?(((t/500|0)&1)?'#ff3b3b':'#5a1010'):'#5fe08a');         // luce di navigazione: rossa a sinistra, verde a destra
  mPoly(c,H.nac,dk,'#111',1.2);for(let x=-28;x<-4;x+=5)mLine(c,x,7.6,x,12.6,'rgba(0,0,0,.3)',.7);   // gondola con nervature
  mPoly(c,H.glove,col,'#111',1.3);mLine(c,10,5,-2,16.5,GL,1.2);mLine(c,2,8.5,-10,15.5,'rgba(0,0,0,.3)',.8);   // guanto alare con il filo luminoso
  mPoly(c,H.fin,shade(col,-.08),'#111',1.1);mLine(c,-19,9.3,-32,14.1,lt,.8);mRect(c,-31,12.1,2.4,1.6,'#e6b422');   // deriva con la luce di coda
  mEll(c,-35,10,3.6,5.1,0,'#2a2d32','#111',1.1);mEll(c,-35,10,1.8,3.3,0,'#0b1620');mEll(c,-35,10,2.7,4.2,0,null,'rgba(255,255,255,.15)',.7);   // ugello grande
  c.restore()}
 mRect(c,-30,-7,40,14,dk2,'#111',1.1);for(let x=-26;x<8;x+=6)mLine(c,x,-6.5,x,6.5,'rgba(0,0,0,.35)',.7);   // "galleria" fra le gondole
 mPoly(c,[[10,-4],[-28,-4],[-28,4],[10,4]],dk,'#111',.9);mLine(c,-28,0,10,0,GL,.9);                 // dorso con la linea luminosa
 if(eng)for(const y of[-10,10]){c.fillStyle='rgba(90,200,255,.55)';circle(-39.5,y,6.6);c.fillStyle='rgba(200,245,255,.95)';circle(-37,y,3)}   // scarichi al plasma
 mEll(c,-31,0,1.3,1.3,0,(t/350|0)&1?'#ffffff':'#666');                                               // luce anticollisione
 c.restore();
 mPoly(c,JETT_NOSE,col,'#111',1.4);mPoly(c,[[35,0],[29,-2.2],[29,2.2]],dk2,null,0);                   // muso e radome (misura normale)
 mPoly(c,[[23,0],[20,-2.6],[10,-3.4],[4,-3],[4,3],[10,3.4],[20,2.6]],'#7fcfff','#0a2030',1.1);       // cupolino biposto
 mLine(c,14,-3.3,14,3.3,'#0a2030',.9);mLine(c,9,-3.4,9,3.4,'#0a2030',.9);mEll(c,17,-1.2,2.6,.8,0,'rgba(255,255,255,.7)');
 dmgOn(c,v,0,-4,14,16,1.2);
 if(fl>0){c.fillStyle='#fff';circle(36,0,3.5)}
 c.restore()}
function artTank(v,col,h,tu,fl){const ac=uCol(col);   // carro dei giocatori: lo stesso disegno del carro col cannone dell'AI (immagini pronte, scafo e torretta), con il logo militare al posto dello stemma nemico (al=2)
 ctx.save();ctx.rotate(h);
 enSpr('th02'+ac,40,1,g=>enTankHull(g,ac,0,2));
 if(typeof modOn==='undefined'||!modOn){const tko=(((v.wk||0)%6)+6)%6;ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1.6;ctx.beginPath();   // grafica moderna: cingoli fermi
 for(let i=-26+tko;i<=26;i+=6){ctx.moveTo(i,-22);ctx.lineTo(i,-13);ctx.moveTo(i,13);ctx.lineTo(i,22)}ctx.stroke()}   // maglie che scorrono quando si muove
 dmgOn(ctx,v,0,0,20,11,1.6);
 ctx.restore();
 ctx.save();ctx.rotate(tu);
 enSpr('tt02'+ac,50,1,g=>enTankTur(g,ac,0,2));
 if(fl>0){ctx.fillStyle='#fff';circle(48,0,7)}
 ctx.restore()}
// escavatore: sottocarro a cingoli (con lo scafo) e torretta girevole con cabina, motore, contrappeso e braccio con la pala (tu = verso della pala) · sw = colpo di pala in corso (0..1)
// sottocarro e torretta sono immagini pronte (enSpr: una per colore, ingrandimento e crepuscolo); dal vivo restano le maglie dei cingoli, il braccio (si allunga nel colpo) e il lampeggiante
// cingoli dell'escavatore (rulli e ruote motrici più chiare alle estremità): usati anche dal carro armato (enTankHull)
function exTracks(g,M){
 for(const s of[-1,1]){mPoly(g,[[-27,s*12],[27,s*12],[30,s*15],[30,s*19],[27,s*23],[-27,s*23],[-30,s*19],[-30,s*15]],'#1c1f24',M[0],1.4);
  g.fillStyle='#2c3037';for(let x=-21;x<=21;x+=10.5){g.beginPath();g.arc(x,s*17.5,3.3,0,TAU);g.fill()}g.fillStyle='#3d434b';for(const x of[-26,26]){g.beginPath();g.arc(x,s*17.5,4,0,TAU);g.fill()}}   // cingoli: rulli e ruote motrici
}
function exUnder(g,col){const M=enM();
 exTracks(g,M);   // cingoli: rulli e ruote motrici
 enPlate(g,[[20,-12],[23,-9],[23,9],[20,12],[-20,12],[-23,9],[-23,-9],[-20,-12]],M,enSh(col,-.12),.85);   // telaio giallo (un po' più scuro della torretta)
 for(const s of[-1,1]){g.fillStyle='#fff6d8';g.fillRect(22.2,s*8-1.4,1.6,2.8);enGlow(g,23.5,s*8,7,'255,240,200',.6);   // fari anteriori
  g.fillStyle='#ff3b30';g.fillRect(-23.8,s*8-1.2,1.6,2.4);enGlow(g,-23.5,s*8,5,'255,60,40',.5)}   // luci posteriori
 g.fillStyle='#14161a';g.beginPath();g.arc(0,0,15.5,0,TAU);g.fill();g.strokeStyle=M[2];g.lineWidth=1.2;g.stroke();   // ralla
 enRivets(g,[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>[Math.cos(i*Math.PI/6)*13.6,Math.sin(i*Math.PI/6)*13.6]),'rgba(255,255,255,.3)')}
function exHouse(g,col){const M=enM(),dk=enSh(col,-.35),lt=enSh(col,.25);
 const B=[[12,-14],[15,-11],[15,13],[12,16],[-13,16],[-17,12],[-17,-11],[-13,-14]];enPlate(g,B,M,col,.86);   // carrozzeria
 enHaz(g,[[-17,-11],[-13,-14],[-11,-14],[-11,16],[-13,16],[-17,12]],M);   // contrappeso a strisce gialle e nere
 mPoly(g,[[-10,3],[2,3],[2,14],[-10,14]],dk,M[0],.8);g.fillStyle='#16181c';for(let i=0;i<5;i++)g.fillRect(-9,4.2+i*2,10,1);   // cofano del motore con la griglia
 mPoly(g,[[-9.2,-12.5],[-6.5,-12.5],[-6.5,-9.8],[-9.2,-9.8]],'#2b2f35',M[0],.6);g.fillStyle='#0d0f12';g.beginPath();g.arc(-7.85,-11.15,.9,0,TAU);g.fill();   // scarico
 mPoly(g,[[-4,-14],[11,-14],[13,-11.5],[13,-1],[-4,-1]],'#262a30',M[0],1.1);   // cabina: telaio scuro
 mPoly(g,[[11,-12.8],[12,-11.2],[12,-2.2],[11,-2.2]],'#8fd3ff');mPoly(g,[[-2.6,-12.6],[9.6,-12.6],[9.6,-2.4],[-2.6,-2.4]],'#5ea8d4');   // parabrezza e tetto vetrato
 g.fillStyle='rgba(255,255,255,.45)';g.fillRect(-1.6,-11.8,7,1.1);g.fillStyle='#262a30';g.fillRect(3,-12.6,1,10.2);   // riflesso e montante
 mPoly(g,[[-3,-1],[4,-1],[4,1.2],[-3,1.2]],lt);   // gradino
 g.strokeStyle=M[3];g.lineWidth=.8;g.beginPath();g.moveTo(-15,-12);g.lineTo(-15,14);g.stroke();   // corrimano
 for(const y of[-13.2,-2.6]){g.fillStyle='#fff6d8';g.fillRect(12.4,y-.8,1.4,1.6);enGlow(g,13.5,y,6,'255,240,200',.55)}   // fari da lavoro sul tetto della cabina
 g.fillStyle='#ff9a1a';g.beginPath();g.arc(-14,13,1.3,0,TAU);g.fill();enGlow(g,-14,13,4,'255,150,40',.45);   // luce di posizione sul contrappeso
 mPoly(g,[[6,1],[16,1],[16,9],[6,9]],dk,M[0],1);g.fillStyle='#3d434b';g.beginPath();g.arc(13,5,2.4,0,TAU);g.fill();g.strokeStyle='#14161a';g.lineWidth=.7;g.stroke()}   // attacco del braccio con il perno
function exArm(c,col,ext){const dk=enSh(col,-.35),lt=enSh(col,.2),K='#0d0f12',y=5,x0=13,L1=26+8*ext,L2=18+6*ext,x1=x0+L1,x2=x1+L2;
 c.lineJoin='round';
 mPoly(c,[[x0,y-5],[x1,y-4],[x1,y+4],[x0,y+5]],col,K,1.4);mLine(c,x0+2,y-2.4,x1-2,y-1.9,lt,1.3);mLine(c,x0+2,y+2.6,x1-2,y+2.1,dk,1);   // braccio principale
 mPoly(c,[[x1,y-3.6],[x2,y-3],[x2,y+3],[x1,y+3.6]],dk,K,1.3);mLine(c,x1+2,y-1.4,x2-2,y-1.1,col,1);   // avambraccio
 mRect(c,x0+4,y+4.6,L1*.62,1.9,'#9aa1a9',K,.5);mRect(c,x0+4,y+4.6,L1*.3,1.9,'#3a3f45',K,.5);   // pistone del braccio (stelo cromato)
 mRect(c,x1-6,y-6,L2*.7,1.7,'#9aa1a9',K,.5);mRect(c,x1-6,y-6,L2*.3,1.7,'#3a3f45',K,.5);   // pistone dell'avambraccio
 for(const[px,r]of[[x1,2.6],[x2,2.2]]){c.fillStyle='#3d434b';c.beginPath();c.arc(px,y,r,0,TAU);c.fill();c.strokeStyle=K;c.lineWidth=.8;c.stroke()}   // perni
 // pala: vista dall'alto, dritta e simmetrica rispetto all'avambraccio, cinque denti uguali
 const bx=x2-1,W=11;mPoly(c,[[bx,y-W],[bx+9,y-W-1],[bx+11,y-W+1],[bx+11,y+W-1],[bx+9,y+W+1],[bx,y+W]],'#3a3f45',K,1.4);
 mPoly(c,[[bx+2.2,y-W+1.6],[bx+9.4,y-W+.8],[bx+9.4,y+W-.8],[bx+2.2,y+W-1.6]],'#1c1f24');   // interno della pala
 mRect(c,bx+9.4,y-W,1.8,2*W,'#5d6571',K,.6);   // lama
 for(let k=0;k<5;k++){const ty=y-W+2.2+k*(2*W-4.4)/4;mPoly(c,[[bx+11,ty-1.3],[bx+14.4,ty-1],[bx+15.8,ty],[bx+14.4,ty+1],[bx+11,ty+1.3]],'#c9ced4',K,.6)}}   // denti
function artExcav(v,col,h,tu,fl,sw){const c=ctx,S=.875;
 c.save();c.rotate(h);c.scale(S,S);
 enSpr('xu'+col,36,S,g=>exUnder(g,col));   // sottocarro
 const o=(((v.wk||0)%6)+6)%6;c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=1.6;c.beginPath();for(let i=-26+o;i<=26;i+=6){c.moveTo(i,-22);c.lineTo(i,-13);c.moveTo(i,13);c.lineTo(i,22)}c.stroke();   // maglie che scorrono
 dmgOn(c,v,0,0,22,12,1.6);c.restore();
 const ext=sw>0?Math.sin(sw*Math.PI):0;   // colpo di pala: il braccio si allunga e torna
 c.save();c.rotate(tu);c.scale(S,S);
 exArm(c,col,ext);   // braccio e pala (dal vivo: si allungano durante il colpo)
 enSpr('xh'+col,24,S,g=>exHouse(g,col));   // torretta con cabina e motore
 if((performance.now()/450|0)&1){c.fillStyle='#ffb020';c.beginPath();c.arc(-6,9,1.6,0,TAU);c.fill();enGlow(c,-6,9,5,'255,170,40',.55)}else{c.fillStyle='#7a4a10';c.beginPath();c.arc(-6,9,1.6,0,TAU);c.fill()}   // lampeggiante
 if(fl>0){c.fillStyle='#fff';circle(16,-8,5)}
 c.restore()}
function artApc(v,col,h,tu,fl){const ac=uCol(col),S=.85,M=enM();   // APC dei giocatori: lo stesso disegno dell'APC dell'AI (scafo in immagine pronta, torretta dal vivo), con il logo militare al posto dello stemma nemico (al=2)
 ctx.save();ctx.rotate(h);ctx.scale(S,S);
 enSpr('ap02'+ac,32,S,g=>enApcHull(g,ac,0,2));
 dmgOn(ctx,v,0,0,21,8,1.3);
 ctx.restore();
 ctx.save();ctx.translate(Math.cos(h)*6*S,Math.sin(h)*6*S);ctx.rotate(tu);ctx.scale(S,S);   // torretta: ruota per conto suo, imperniata come quella dell'AI
 ctx.strokeStyle='#14161a';ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(19,0);ctx.stroke();
 ctx.fillStyle=M[2];ctx.strokeStyle=M[0];ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,6,0,TAU);ctx.fill();ctx.stroke();
 ctx.fillStyle=ac;ctx.fillRect(-4.5,-1,3,2);ctx.fillStyle='rgb('+AL_EYE+')';ctx.fillRect(3,-1,2,2);
 if(fl>0){ctx.fillStyle='#fff';circle(21,0,3.5)}
 ctx.restore()}
// Colosso: grande robot da combattimento bipede (disegno originale). Gambe e piedi seguono la marcia, il torso ruota verso la mira.
const WALKER_A=18,WALKER_K=WALKER_A*2/Math.PI;   // Colosso: ampiezza del passo (px del disegno) · lunghezza del ciclo calcolata perché i piedi non scivolino
// Colosso: grande robot da combattimento bipede (immagini pronte come il carro: piedi, cosce, bacino, cannone, braccia a riposo, corpo con i pod · GM_HD: luci e ombre che danno volume)
// dal vivo restano solo: posizione delle gambe, rotazioni, il braccio della pinza durante il colpo, l'antenna che lampeggia, i danni e la vampa
// braccia al 75% del disegno di prima: nel colpo l'avambraccio telescopico si allunga di più, così la punta della pinza arriva dove arrivava prima
const WK_AS=.75,WK_TIP=73,WK_E=WK_TIP/WK_AS-65;   // scala delle braccia · punta della pinza (dalla spalla) al massimo del colpo prima · allungamento che la riporta lì
const wkHD=f=>{const h=GM_HD;GM_HD=1;try{f()}finally{GM_HD=h}};
function wkArm(c,col,sy,e,claw,hot){c.scale(1,sy);const dk=shade(col,-.2),dk2=shade(col,-.38);
  mRect(c,2,-4.5,23,9,'#1d2024','#000',1);                                                                              // telaio del braccio
  mRect(c,10,-1.4,13,2.8,'#c9ced6','#3a3e45',.6);mRect(c,3,-2.6,11,5.2,'#4a4f57','#000',.7);                                 // pistone idraulico (stelo lucido e cilindro)
  mLine(c,3,4.5,23,4.5,'#3a3e45',1.4);mLine(c,3,-4.5,23,-4.5,'#3a3e45',1.4);
  mPoly(c,[[-8,-9],[6,-10],[11,-6],[11,6],[6,10],[-8,9],[-11,0]],dk,'#000',1.3);                                       // spallaccio
  mPoly(c,[[-5,-6.5],[5,-7.5],[8,-4],[8,4],[5,7.5],[-5,6.5]],col,'rgba(0,0,0,.55)',1);                                   // lamella superiore
  for(const x of[-2,3])mLine(c,x,-6.5,x+1,6.5,'rgba(0,0,0,.35)',.8);                                                     // giunture delle lamelle
  for(const[x,y]of[[-6,-6],[-6,6],[7,-6],[7,6]])mEll(c,x,y,.9,.9,0,'#c9ced6');                                           // rivetti
  mRect(c,-3,-8.5,8,1.8,'#e6b422');                                                                                      // fascia gialla
  const L=16+e;                                                                                                          // avambraccio: manicotto interno (si vede quando si allunga) e guscio esterno
  if(e>0)mRect(c,26,-3,L+2,6,'#9aa2ad','#2a2d32',.8);
  mPoly(c,[[25,-6],[38,-6.5],[42,-4.5],[42,4.5],[38,6.5],[25,6]],'#3a3e45','#000',1.2);
  mPoly(c,[[28,-4.8],[36,-5.2],[39,-3.4],[39,0],[28,0]],shade('#3a3e45',.18),null,0);                                   // piastra superiore (luce)
  for(let k=0;k<3;k++)mRect(c,29+k*3.6,1.3,2.2,3.6,'#15171a');                                                           // sfiati
  for(let k=0;k<4;k++)mRect(c,32+k*2.4,-6.2,1.2,1.6,k&1?'#e6b422':'#111');                                              // strisce di pericolo
  mEll(c,29,-2.8,1.3,1.3,0,claw?(hot?'#ff5a3a':'#ffb43c'):'#5fe08a');                                                    // spia
  c.strokeStyle='#15171a';c.lineWidth=1.6;c.beginPath();c.moveTo(8,5.5);c.quadraticCurveTo(18,11,28,6.8);c.stroke();     // tubo idraulico dal telaio all'avambraccio
  c.strokeStyle='#4a4f57';c.lineWidth=.8;c.stroke();
  mEll(c,24,0,6.5,6.5,0,dk2,'#000',1.2);mEll(c,24,0,3.8,3.8,0,'#2a2d32','#000',.8);mEll(c,24,0,1.4,1.4,0,'#c9ced6');       // gomito a disco con perno (più avanti di prima: il pistone si vede oltre i pod delle spalle)
  const wx=42+e;mRect(c,wx-1,-5.5,4,11,'#2a2d32','#000',1);mLine(c,wx+1,-5.5,wx+1,5.5,'#6a707a',.8);                   // polso rotante
  if(claw){                                                                                                               // pinza a tre lame
   mRect(c,wx+3,-4,6,8,'#4a4f57','#000',1);
   for(const[y0,y1,y2]of[[-4,-9,-3],[4,9,3]]){mPoly(c,[[wx+7,y0],[wx+15,y1],[wx+22,y1*.55],[wx+20,y2*.4],[wx+12,y0*.7]],'#555a62','#000',1.1);
    mLine(c,wx+14,y1*.92,wx+21.5,y1*.5,hot?'#ffb070':'#e8ecf0',hot?1.8:1.1)}                                            // ganasce con il filo (incandescente nel colpo)
   mPoly(c,[[wx+8,-1.6],[wx+20,-.8],[wx+23,0],[wx+20,.8],[wx+8,1.6]],'#6a707a','#000',.9);                              // lama centrale
   if(hot){c.globalAlpha=.45;mEll(c,wx+18,0,7,5,0,'#ff7a2a');c.globalAlpha=1}}
  else{                                                                                                                   // pugno meccanico: dorso, tre nocche, pollice
   mPoly(c,[[wx+3,-6],[wx+11,-6.5],[wx+14,-3],[wx+14,3],[wx+11,6.5],[wx+3,6]],'#454a52','#000',1.1);
   for(let k=0;k<3;k++)mRect(c,wx+11,-5.4+k*3.8,4,3,'#2a2d32','#000',.7);
   mPoly(c,[[wx+5,-6],[wx+10,-8.5],[wx+12,-7]],'#3a3e45','#000',.8);mLine(c,wx+5,-2,wx+10,-2,'rgba(0,0,0,.4)',.8)}
}
function wkFoot(g){const M=enM();wkHD(()=>{
 mPoly(g,[[-19,-7],[12,-8],[25,-3],[25,3],[12,8],[-19,7],[-22,0]],'#3a3e45','#000',1.2);   // piede (sporge davanti e dietro al torso)
 mPoly(g,[[-15,-5],[9,-6],[19,-2.4],[19,2.4],[9,6],[-15,5]],enSh('#3a3e45',.12));   // piastra superiore (luce)
 hdSeam(g,-4,-7,-4,7);hdSeam(g,10,-7,10,7);
 for(const y of[-4.2,4.2]){mRect(g,16,y-1.3,9,2.6,'#1c1e22','#000',.5);mLine(g,17,y-.6,24,y-.6,'rgba(255,255,255,.25)',.5)}mRect(g,-22,-2,4,4,'#1c1e22','#000',.5);   // dita e sperone
 mEll(g,-2,0,5.2,5.2,0,'#2a2d32','#000',.9);mEll(g,-2,0,2.4,2.4,0,'#4a4f57');hdBolts(g,-2,0,3.8,6,.45);   // caviglia
 EN_RV(g,[[-14,-5],[-14,5],[6,-6],[6,6]],.5);mRect(g,13,-1,6,2,'#e6b422')})}   // rivetti, fascia gialla
function wkThigh(g){wkHD(()=>{mRect(g,-8,-5,16,10,'#2b2e33','#000',1);mRect(g,-5,-2,10,4,'#9aa2ad','#2a2d32',.5);mEll(g,-8,0,3,3,0,'#3a3e45','#000',.7);mEll(g,8,0,3,3,0,'#3a3e45','#000',.7)})}   // coscia con il pistone
function wkPelvis(g,col){wkHD(()=>{mEll(g,0,0,10,23,0,'#2b2e33','#000',1.2);mEll(g,0,0,6,17,0,enSh('#2b2e33',.12));hdBolts(g,0,0,7.5,8,.5);for(const y of[-15,15])mEll(g,0,y,3.6,3.6,0,'#3a3e45','#000',.8)})}   // bacino e giunti delle anche
function wkGun(g){wkHD(()=>{
 mRect(g,14,-6,10,12,'#2a2a2a','#888',1);for(const y of[-3,3])mRect(g,16,y-1,6,2,'#15171a');   // mozzo del cannone rotante
 mRect(g,22,-4.5,26,9,'#3c3c3c','#000',1);
 for(let i=0;i<4;i++){const y=-3.2+i*2.15;mLine(g,22,y,48,y,'#111',1.1);mLine(g,23,y-.45,47,y-.45,'rgba(255,255,255,.22)',.4)}   // canne con il riflesso
 for(const x of[28,38])mRect(g,x,-5.2,2,10.4,'#26292e','#000',.6);   // fascette di raffreddamento
 mRect(g,46,-5.5,3,11,'#222','#000',.8);mLine(g,46.6,-5,46.6,5,'rgba(255,255,255,.3)',.5)})}   // freno di bocca
function wkTop(g,col){const M=enM(),dk=enSh(col,-.25),lt=enSh(col,.18);wkHD(()=>{
 for(const sy of[-1,1]){const y0=sy<0?-36:20;   // pod di missili sulle spalle
  mRect(g,-14,y0,28,16,dk,'#000',1.4);mRect(g,-12,y0+1.5,24,13,enSh(col,-.12));
  for(let r=0;r<2;r++)for(let k=0;k<4;k++){const x=-8+k*6.5,y=(sy<0?-31.5:24.5)+r*7;mEll(g,x,y,2.5,2.5,0,'#2a2d32','#000',.5);mEll(g,x,y,1.7,1.7,0,'#111');mEll(g,x,y,1,1,0,'#e53a2a');fC(g,x-.35,y-.35,.35,'rgba(255,255,255,.7)')}
  mRect(g,12,y0+3,2.4,10,'#1a1d22');EN_RV(g,[[-12.5,y0+1.5],[12.5,y0+1.5],[-12.5,y0+14.5],[12.5,y0+14.5]],.5)}
 mPoly(g,[[-21,-18],[8,-21],[21,-10],[23,10],[8,21],[-21,18],[-26,0]],col,'#000',1.6);   // corpo corazzato
 mPoly(g,[[-15,-11],[4,-14],[13,-6],[13,6],[4,14],[-15,11]],lt,'rgba(0,0,0,.6)',1);   // piastra superiore
 mPoly(g,[[-12,-8],[2,-10],[9,-4.5],[9,4.5],[2,10],[-12,8]],enSh(col,.28));   // colmo (più luce)
 hdSeam(g,-4,-13,-4,13);hdSeam(g,-15,0,9,0);hdSeam(g,8,-21,21,-10);hdSeam(g,8,21,21,10);
 for(const y of[-16,16])mRect(g,-18,y-1.2,14,2.4,dk,'#000',.5);   // piastre laterali
 EN_RV(g,[[-19,-15],[-19,15],[5,-18],[5,18],[17,-10],[17,10],[-23,-4],[-23,4]],.55);
 mPoly(g,[[13,-7],[22,-4],[22,4],[13,7]],'#5fc8ff','#0a2030',1);   // abitacolo
 const G=g.createLinearGradient(13,-7,22,7);G.addColorStop(0,'rgba(255,255,255,.5)');G.addColorStop(.4,'rgba(255,255,255,0)');G.addColorStop(1,'rgba(0,30,60,.35)');mPoly(g,[[13,-7],[22,-4],[22,4],[13,7]],G);
 mEll(g,17,-3,2,1,0,'rgba(255,255,255,.75)');enGlow(g,18,0,11,'95,200,255',.35);mLine(g,15,-6.2,15,6.2,'#0a2030',.6);
 for(const y of[-9,0,9]){hdVent(g,-26,y-2.2,5,4.4,3);enGlow(g,-26,y,6,'255,140,60',.3)}   // sfiati posteriori (caldi)
 for(const y of[-6,6])hdLed(g,19,y*1.25,'95,230,140',.6);   // luci di posizione
 mRect(g,-10,-3,6,6,'#e6b422','#000',.5);mLine(g,-9,2,-5,-2,'#111',.8)})}   // portello con il simbolo
function artWalker(v,col,h,tu,fl,ma,me){ma=ma||0;me=me||0;const c=ctx,T=VEH_T[v.k],S=vehDrawScale(T),ph=Math.asin(Math.sin((v.wk||0)/(WALKER_K*S)))*2/Math.PI,s1=ph*WALKER_A,s2=-ph*WALKER_A;   // onda triangolare: piedi fermi sul terreno · ma = rotazione del braccio della pinza durante il colpo (rispetto alla torretta) · me = allungamento (0..8)
 c.save();c.rotate(h);
 c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(2,0,32,28,0,0,TAU);c.fill();   // ombra
 for(const[sy,sx]of[[-1,s1],[1,s2]]){c.save();c.translate(sx*.4,sy*15);enSpr('wkT',10,S,wkThigh);c.restore();c.save();c.translate(sx,sy*24);enSpr('wkF',26,S,wkFoot);c.restore()}   // cosce e piedi
 enSpr('wkP'+col,25,S,g=>wkPelvis(g,col));
 c.restore();
 c.save();c.rotate(tu);
 enSpr('wkG',50,S,wkGun);   // cannone rotante (sotto le braccia)
 const e=me>0?me/8*WK_E:0,hot=e>0||ma;   // braccia: a riposo immagini pronte, nel colpo il braccio della pinza dal vivo (si allunga e ruota)
 for(const[sy,a,claw]of[[-1,-.08,0],[1,.08+ma,1]]){c.save();c.translate(4,sy*24);c.rotate(a);
  if(claw&&hot){c.scale(WK_AS,WK_AS);wkHD(()=>wkArm(c,col,sy,e,1,1))}else enSpr('wkA'+sy+claw+col,52,S,g=>{g.scale(WK_AS,WK_AS);wkHD(()=>wkArm(g,col,sy,0,claw,0))});c.restore()}
 enSpr('wkB'+col,40,S,g=>wkTop(g,col));   // corpo, abitacolo e pod
 mLine(c,-12,-14,-24,-26,'#999',1.2);c.fillStyle=Math.floor(performance.now()/400)%2?'#ff3b3b':'#7a0f0f';circle(-24,-26,1.8);   // antenna
 dmgOn(c,v,0,-2,18,16,1.8);
 if(fl>0){c.fillStyle='#fff';circle(51,0,6.5)}
 c.restore()}
// un veicolo nell'origine (contesto già traslato): v = veicolo, col = colore, h = scafo, tu = torretta, fl = lampo di sparo
function artSkyTruck(v,cols,h,fl,shadow,eng,fa){const c=ctx,c0=cols[0],c1=cols[1];c.save();c.rotate(h);
 if(shadow){c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.roundRect(-21,-9,42,18,4);c.fill();c.restore();return}
 for(const[px,py]of[[13,-10],[13,10],[-13,-10],[-13,10]]){
  c.fillStyle='#1d2a33';c.beginPath();c.ellipse(px,py,5.5,3,0,0,TAU);c.fill();
  c.strokeStyle=eng?'rgba(140,245,255,.95)':'rgba(120,230,255,.6)';c.lineWidth=eng?1.8:1.2;c.stroke()}
 if(eng){c.fillStyle='rgba(120,230,255,.75)';for(const py of[-5,5]){c.beginPath();c.ellipse(-22,py,4.5,2,0,0,TAU);c.fill()}}
 c.fillStyle=c0;c.strokeStyle='#111';c.lineWidth=1.2;c.beginPath();c.roundRect(-21,-9,42,18,4);c.fill();c.stroke();
 c.fillStyle='#262b30';c.fillRect(-19,-7,19,14);c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=1;c.beginPath();for(const ry of[-3.5,0,3.5]){c.moveTo(-18,ry);c.lineTo(-1,ry)}c.stroke();
 c.fillStyle=c1;c.beginPath();c.roundRect(1,-8,14,16,3);c.fill();c.strokeStyle='#111';c.lineWidth=1;c.stroke();
 c.fillStyle='#9fd8ff';c.beginPath();c.roundRect(11,-6.5,5,13,1.5);c.fill();
 c.fillStyle='#1d2a36';c.fillRect(0,-6,2,12);
 c.fillStyle='#ffe9a0';c.fillRect(19,-7,2,3);c.fillRect(19,4,2,3);
 c.fillStyle='#ff3b3b';c.fillRect(-21,-7,2,3);c.fillRect(-21,4,2,3);
 dmgOn(c,v,0,0,17,7,1.1);
 if(fl>0){c.save();c.rotate((fa!=null?fa:h)-h);c.fillStyle='#fff';circle(16,0,4.5);c.restore()}
 c.restore()}
// dropship guidabile: stesso disegno della dropship di sbarco (drawDropship) in scala T.sc · ombra = sagoma di scafo e ali (coordinate di drawDropship)
const DSV_SH=[[[0,-42],[16,-16],[10,48],[-10,48],[-16,-16]],[[4,-7],[26,-13],[33,-3],[2,22],[-2,22],[-33,-3],[-26,-13],[-4,-7]]];   // stesso verso di percorrenza dello scafo: con la regola nonzero le parti sovrapposte restano piene
function artDropship(v,col,h,fl,shadow,eng){const c=ctx,T=VEH_T[v.k],s=T.sc*2;
 if(shadow){c.save();c.rotate(h+Math.PI/2);c.scale(s,s);c.fillStyle='rgba(0,0,0,.28)';c.beginPath();
  for(const pl of DSV_SH){pl.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()}c.fill();c.restore();return}
 drawDropship(0,0,h,col,T.sc,!eng);
 c.save();c.rotate(h);dmgOn(c,v,0,0,32*s,17*s,1.4);if(fl>0){c.fillStyle='#fff';circle(42*s+3,0,4.5)}c.restore()}
const vehDrawScale=T=>((M&&M.hi&&T.art!=='transpallet'&&T.mis!=='trk')?2:1)*US*VK;   // prova di scala: US   // negli interni i veicoli guidabili (escluso il transpallet) sono disegnati al 200%
function vehArt(v,col,h,tu,fl){const T=VEH_T[v.k],sc=vehDrawScale(T);
 if(T.art==='transpallet'||(T.mis==='trk'&&M&&M.hi)){const im=tpalImg(1);ctx.save();ctx.rotate(h);if(US!==1)ctx.scale(US,US);   // esterni: in scala con il Grunt (negli interni US = 1)
 ctx.drawImage(im,-TPAL_IW/2,-TPAL_IH/2,TPAL_IW,TPAL_IH);dmgOn(ctx,v,0,0,T.r*.9,T.r*.45,1);ctx.restore();return}
 ctx.save();if(sc!==1)ctx.scale(sc,sc);
 switch(T.art){
  case'civ':{const tk=T.mis==='trk'&&civArt('camion')===CIV_DRAW.camion,z=vehZ(),im=tk?vehTechImg(z):vehCivImg(T.civ,col,z),iw=im.width/z,ih=im.height/z;ctx.save();ctx.rotate(h);ctx.drawImage(im,-iw/2,-ih/2,iw,ih);   // immagine alla risoluzione dello schermo
   if(tk){ctx.globalAlpha*=.22+.18*Math.sin(performance.now()/260);ctx.fillStyle='#5ff2ff';ctx.beginPath();ctx.ellipse(-10*CIV_SV,0,9*CIV_SV,4*CIV_SV,0,0,TAU);ctx.fill();ctx.globalAlpha=1}   // il carico pulsa
   dmgOn(ctx,v,0,0,T.r*.9,T.r*.45,1);ctx.restore();break}
  case'transpallet':{const im=tpalImg(1);ctx.save();ctx.rotate(h);ctx.drawImage(im,-TPAL_IW/2,-TPAL_IH/2,TPAL_IW,TPAL_IH);dmgOn(ctx,v,0,0,T.r*.9,T.r*.45,1);ctx.restore();break}
  case'skytruck':ctx.save();ctx.translate(2,3);artSkyTruck(v,col,h,0,true,0);ctx.restore();artSkyTruck(v,col,h,fl,false,0,tu);break;
  case'apc':artApc(v,col,h,tu,fl);break;
  case'tank':artTank(v,col,h,tu,fl);break;
  case'excav':{const d=vehDriver(v),sl=d?slashes.find(q=>q.id===d.id):null,su=sl?clamp(sl.t/sl.life,0,1):0;artExcav(v,col,h,sl?sl.a-slArc(sl)+2*slArc(sl)*su:tu,fl,su);break}   // colpo di pala: tutto il braccio ruota lungo l'arco del colpo (come il fendente)
  case'walker':{const d=vehDriver(v),sl=d?slashes.find(q=>q.id===d.id):null,su=sl?clamp(sl.t/sl.life,0,1):0;artWalker(v,col,h,tu,fl,sl?ad(sl.a-slArc(sl)+2*slArc(sl)*su,tu):0,sl?Math.sin(su*Math.PI)*8:0);break}   // colpo di pinza: il braccio destro ruota lungo l'arco del colpo e si allunga
  case'jet':ctx.save();ctx.translate(4,5);artJet(v,col,h,0,true);ctx.restore();artJet(v,col,h,fl,false,0);break;   // jet a terra: ombra vicina
  case'dropship':ctx.save();ctx.translate(3,4);artDropship(v,col,h,0,true);ctx.restore();artDropship(v,col,h,fl,false,v.drv>=0);break   // dropship a raso terra: ombra vicina
  case'moto':{const m=motoPic(v,col);ctx.save();ctx.rotate(h);ctx.drawImage(m.im,-m.w/2,-m.h/2,m.w,m.h);dmgOn(ctx,v,0,0,T.r*.9,T.r*.45,1);ctx.restore();break}}   // moto: immagine pronta per modello, ambiente e colore
 ctx.restore()}
// ===== MOTO (VEH_T bike): un'immagine pronta per ambiente e colore, disegnata in unità (lunga 28, muso verso +x) =====
// Città e interni: moto stradale con striscia al neon · Luna: hoverbike bianca con due cuscinetti · Marte: moto da deserto con ruote larghe e paraspruzzi
// Tritone: motoslitta (pattino davanti, cingolo dietro) · fondale: scooter subacqueo con elica intubata · stazione orbitale: jetbike con propulsori accesi
const MOTO_IW=34,MOTO_IH=18,MOTO_OS=3,MOTO={};
function motoImg(col){const th=typeof thVeh==='function'?thVeh():'',k=th+'|'+col;let im=MOTO[k];if(im)return im;
 const c=document.createElement('canvas');c.width=MOTO_IW*MOTO_OS;c.height=MOTO_IH*MOTO_OS;const g=c.getContext('2d');g.setTransform(MOTO_OS,0,0,MOTO_OS,c.width/2,c.height/2);g.lineJoin='round';
 artMoto(g,th,col);return MOTO[k]=c}
function artMoto(g,th,col){const dk='#111',rr=(x,y,w,h,r,f,st)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=f;g.fill();if(st){g.strokeStyle=dk;g.lineWidth=.8;g.stroke()}},
 el=(x,y,rx,ry,f,st)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=f;g.fill();if(st){g.strokeStyle=dk;g.lineWidth=.8;g.stroke()}},
 bar=(x,w)=>{g.strokeStyle='#2a2d32';g.lineWidth=1.4;g.lineCap='round';g.beginPath();g.moveTo(x,-w);g.lineTo(x,w);g.stroke();g.fillStyle='#111';g.fillRect(x-1,-w-1,2,2);g.fillRect(x-1,w-1,2,2)},
 sh=()=>el(1.5,2,14,5,'rgba(0,0,0,.25)',0);
 if(th==='rover'){sh();for(const x of[-9,9]){el(x,0,4.2,4.6,'#3a3f48',1);el(x,0,2.6,3,'rgba(140,230,255,.55)',0)}   // Luna: hoverbike, due cuscinetti antigravità
  rr(-12,-3.4,24,6.8,3,'#e8eaee',1);rr(-6,-2.6,10,5.2,2,col,0);rr(-10,-1.6,5,3.2,1.2,'#2a2d32',0);el(8,0,2.4,2,'#9fd8ff',1);bar(5,6);return}
 if(th==='rovm'){sh();for(const x of[-10,10])rr(x-4,-3.4,8,6.8,2,'#1a1a1a',1);   // Marte: moto da deserto, ruote larghe tassellate
  g.fillStyle='#3a3a3a';for(const x of[-10,10])for(let k=-3;k<=3;k+=2)g.fillRect(x+k-.5,-3.4,1,6.8);
  rr(-12,-2.4,22,4.8,2,col,1);rr(-7,-1.8,8,3.6,1.5,'#2a1a10',0);rr(4,-3.6,6,7.2,1.5,shade(col,-.3),0);g.fillStyle='#c46a2a';g.fillRect(-14,-1,3,2);bar(6,6.5);el(11.5,0,1.2,1.6,'#ffe9a8',0);return}
 if(th==='crawl'){sh();rr(-14,-4,13,8,2,'#2a2d32',1);g.fillStyle='#4a4f57';for(let x=-13;x<-1;x+=2)g.fillRect(x,-4,1,8);   // Tritone: motoslitta, cingolo dietro, pattino davanti
  rr(7,-1.4,9,2.8,1.4,'#b8c4d0',1);g.strokeStyle='#b8c4d0';g.lineWidth=1;g.beginPath();g.moveTo(15,-1.4);g.quadraticCurveTo(17,0,15,1.4);g.stroke();
  rr(-10,-3,18,6,2.5,col,1);rr(-6,-2,7,4,1.5,'#16181c',0);rr(3,-3.4,4,6.8,1.5,'rgba(170,220,255,.6)',0);bar(4,6);return}
 if(th==='sub'){g.globalAlpha=.6;sh();g.globalAlpha=1;   // fondale: scooter subacqueo, siluro con elica intubata
  el(-12,0,3,4.6,'#2a2d32',1);g.strokeStyle='#8a939e';g.lineWidth=.8;g.beginPath();g.moveTo(-12,-4);g.lineTo(-12,4);g.moveTo(-14.5,0);g.lineTo(-9.5,0);g.stroke();
  el(0,0,11,3.6,col,1);el(3,0,5,2.4,shade(col,.3),0);el(9,0,2.4,2.2,'#bfe8ff',1);g.fillStyle='#ffe14d';g.fillRect(10.5,-.6,1.4,1.2);bar(5,5.5);return}
 if(th==='hover'){sh();for(const y of[-3.2,3.2]){rr(-15,y-1.6,8,3.2,1.4,'#2a2d32',1);el(-15.5,y,1.8,1.5,'#7fe3ff',0)}   // stazione orbitale: jetbike con due propulsori accesi
  g.beginPath();g.moveTo(14,0);g.lineTo(6,-3.6);g.lineTo(-10,-3);g.lineTo(-12,0);g.lineTo(-10,3);g.lineTo(6,3.6);g.closePath();g.fillStyle=col;g.fill();g.strokeStyle=dk;g.lineWidth=.8;g.stroke();
  rr(-6,-1.8,8,3.6,1.5,'#16181c',0);el(7,0,3,1.8,'#9fd8ff',1);g.strokeStyle='rgba(120,235,255,.8)';g.lineWidth=.7;g.beginPath();g.moveTo(-9,0);g.lineTo(12,0);g.stroke();return}
 sh();for(const x of[-11.5,11.5]){rr(x-4,-1.7,8,3.4,1.6,'#111',0);g.fillStyle='rgba(255,255,255,.12)';for(let k=-3;k<=3;k+=1.2)g.fillRect(x+k-.2,-1.6,.4,3.2);g.fillStyle='#8a939e';g.fillRect(x-.6,-1.9,1.2,.4);g.fillRect(x-.6,1.5,1.2,.4)}   // Città: moto stradale · ruote col battistrada e i mozzi
 g.strokeStyle='#5b6470';g.lineWidth=.7;g.beginPath();g.moveTo(-11.5,1);g.lineTo(-6,1.4);g.stroke();   // catena
 for(const y of[-1,1]){rr(-4,y*3.2-1,5,2,.8,'#3a3f46',1);g.fillStyle='rgba(0,0,0,.45)';for(let k=0;k<3;k++)g.fillRect(-3.4+k*1.5,y*3.2-.8,.5,1.6)}   // cilindri del motore che sporgono dai fianchi
 g.fillStyle='#8a939e';g.fillRect(-12,2,9,1.2);g.fillStyle='#4a5058';g.fillRect(-13.2,1.9,1.4,1.4);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(-11.6,2.1,8,.3);   // scarico con il terminale
 rr(-8,-2.4,15.5,4.8,2.2,col,1);g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.ellipse(3,-1,2.6,.8,0,0,TAU);g.fill();rr(-7,-1.8,6.5,3.6,1.6,'#1a1a1c',0);g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=.3;for(let x=-6.4;x<-1;x+=1.1){g.beginPath();g.moveTo(x,-1.5);g.lineTo(x,1.5);g.stroke()}   // serbatoio lucido, sella cucita
 el(3,0,3.4,2.5,shade(col,.25),0);el(4.4,-.9,.5,.5,'#c0c6ce',0);   // tappo del serbatoio
 g.strokeStyle='rgba(60,220,255,.85)';g.lineWidth=.6;g.beginPath();g.moveTo(-8,2.6);g.lineTo(8,2.6);g.moveTo(-8,-2.6);g.lineTo(8,-2.6);g.stroke();
 g.strokeStyle='#8a939e';g.lineWidth=.6;g.beginPath();g.moveTo(8,-1.6);g.lineTo(11.5,-1);g.moveTo(8,1.6);g.lineTo(11.5,1);g.stroke();   // forcella
 bar(7,5.5);for(const y of[-1,1]){g.strokeStyle='#2a2d32';g.lineWidth=.4;g.beginPath();g.moveTo(7,y*4.4);g.lineTo(8.6,y*5.4);g.stroke();el(8.8,y*5.6,.7,.5,'#1a1d22',0)}rr(8,-1,1.8,2,.5,'#1a1d22',0);g.fillStyle='#7fe3ff';g.fillRect(8.4,-.6,1,1.2);   // specchietti e cruscotto
 el(12.6,0,1.2,1.5,'#fff6c0',0);g.fillStyle='#ff3b3b';g.fillRect(-13,-.8,1.2,1.6)}
// ===== modelli di moto: quello dell'ambiente (artMoto) e, una moto su tre, la moto pesante corazzata (artSkyBike; non sul fondale marino) · tutte volano (tasto Grunt/Air) =====
// il modello si sceglie dall'id del mezzo: uguale su tutti i dispositivi, niente rete · {im, sh: sagoma nera per l'ombra in volo, w, h: misure di disegno}
const MOTO_SH=new WeakMap();
const motoShade=im=>{let s=MOTO_SH.get(im);if(s)return s;s=document.createElement('canvas');s.width=im.width;s.height=im.height;const h=s.getContext('2d');h.drawImage(im,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#000';h.fillRect(0,0,s.width,s.height);MOTO_SH.set(im,s);return s};
function motoPic(v,col){const th=typeof thVeh==='function'?thVeh():'',heavy=th!=='sub'&&((v.id|0)*7+3)%3===0;
 if(heavy){const s=skyBikeImg(col);return{im:s.im,sh:s.sh,w:SKYB_IW*.86,h:SKYB_IH*.86}}   // moto pesante: un po' più grande delle altre
 const im=motoImg(col);return{im,sh:motoShade(im),w:MOTO_IW,h:MOTO_IH}}
// ===== moto pesante: corazzata, carenatura grande davanti, coda squadrata · disegno originale =====
const SKYB_IW=42,SKYB_IH=24,SKYB_OS=3,SKYB={};
function skyBikeImg(col){const k=col+(duskOn()?'|c':'');let s=SKYB[k];if(s)return s;const mk=()=>{const c=document.createElement('canvas');c.width=SKYB_IW*SKYB_OS;c.height=SKYB_IH*SKYB_OS;return c};
 const im=mk(),g=im.getContext('2d');g.setTransform(SKYB_OS,0,0,SKYB_OS,im.width/2,im.height/2);artSkyBike(g,col);
 const sh=mk(),h=sh.getContext('2d');h.drawImage(im,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#000';h.fillRect(0,0,sh.width,sh.height);   // ombra: stessa sagoma, nera
 return SKYB[k]={im,sh}}
function artSkyBike(g,col){const dk=shade(col,-.35),P=(Q,f,lw)=>SF_P(g,Q,f,lw);g.scale(1,.75);   // larga il 75% del disegno originale
 g.fillStyle='#111';g.beginPath();g.roundRect(-19,-2.7,8.5,5.4,1.6);g.fill();g.fillStyle='#2c2f35';for(let x=-18.2;x<-11;x+=1.6)g.fillRect(x,-2.5,.7,5);   // ruota posteriore larga che spunta dal retro, con il battistrada
 P([[14,0],[11,-5.5],[2,-7],[-10,-6],[-14,-3],[-14,3],[-10,6],[2,7],[11,5.5]],col);   // scocca
 P([[20,0],[17,-6.5],[10,-8],[7,-6.4],[7,6.4],[10,8],[17,6.5]],dk);   // carenatura anteriore
 g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(17,-5.6);g.lineTo(11,-7);g.lineTo(9,-5);g.lineTo(15,-3.6);g.closePath();g.fill();
 SF_GL(g,19.6,-3,19.6,3,'#f4fbff',1);   // faro a barra
 g.fillStyle='#14161a';g.beginPath();g.roundRect(-8,-3,10,6,2.4);g.fill();   // sella
 g.fillStyle='#0f1a24';g.beginPath();g.ellipse(6,0,2.6,3.6,0,0,TAU);g.fill();   // cupolino
 SF_PL(g,[[[2,-7],[2,7]],[[-10,-6],[-10,6]]]);
 for(const y of[-1,1]){g.fillStyle='#14161a';g.fillRect(-9,y*4.6-.8,8,1.6);g.fillStyle='rgba(255,255,255,.14)';for(let k=0;k<4;k++)g.fillRect(-8.4+k*2,y*4.6-.6,.8,1.2)}   // prese d'aria sui fianchi
 for(const[x,y]of[[12,-4.4],[12,4.4],[-12,-4.2],[-12,4.2],[4,-6.2],[4,6.2]]){g.fillStyle='#14161a';g.beginPath();g.arc(x,y,.5,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x-.3,y-.3,.3,.3)}   // rivetti
 for(const y of[-1,1]){g.fillStyle='#5b6470';g.beginPath();g.roundRect(-16.6,y*4.4-1,3.2,2,.8);g.fill();g.fillStyle='#0b0c0e';g.beginPath();g.arc(-16.4,y*4.4,.6,0,TAU);g.fill()}   // doppio scarico
 g.fillStyle='rgba(160,220,255,.5)';g.beginPath();g.ellipse(6.6,-1,1,1.4,0,0,TAU);g.fill();   // riflesso sul cupolino
 g.fillStyle='#ff3030';g.fillRect(-13,-2.6,1.6,2);g.fillStyle='#2a6aff';g.fillRect(-13,.6,1.6,2)}   // luci di coda rossa e blu
// guidatore (in sella) e passeggero (dietro), entrambi Grunt nel loro colore, girati verso la loro mira
function motoRiders(v,h,sc){const L=vehPeople(v,[]),c=Math.cos(h),s=Math.sin(h),dk=duskDraw();
 for(const q of L){const o=q.pas?-7:1.5,x=v.x+c*o*sc,y=v.y+s*o*sc;ctx.save();if(q.stl)ctx.globalAlpha*=STL_A;ctx.translate(x,y);ctx.scale(US,US);ctx.rotate(q.fa!=null?q.fa:h);
  ctx.scale(MECH_SCALE*.85,MECH_SCALE*.85);gruntDraw(q.mi|0,COLS[q.ci||0][0],q.fl>0,q.w,dk);ctx.restore()}}
// veicolo guidato da un giocatore (chiamato da mech() al posto del Grunt): i mezzi volanti hanno ombra lontana e propulsori accesi
function vehDrawPl(p,off,shadow){const v=VHC.list[p.vid];if(!v)return;const T=VEH_T[v.k],sc=vehDrawScale(T);
 ctx.save();if(p.stl)ctx.globalAlpha*=STL_A;
 if(T.hov&&p.air){ctx.translate(p.x+off,p.y+off*1.3);if(sc!==1)ctx.scale(sc,sc);artDropship(v,vehCol(v,p),p.h,p.fl,shadow,1)}   // dropship in quota: ombra lontana
 else if(T.hvb&&p.air){ctx.translate(p.x+off,p.y+off*1.3);if(sc!==1)ctx.scale(sc,sc);ctx.rotate(p.h);const m=motoPic(v,vehCol(v,p));   // moto in volo (ogni modello): ombra lontana, poi la stessa moto
  if(shadow){ctx.globalAlpha*=.28;ctx.drawImage(m.sh,-m.w/2,-m.h/2,m.w,m.h)}else ctx.drawImage(m.im,-m.w/2,-m.h/2,m.w,m.h)}
 else if(T.fly&&p.air){ctx.translate(p.x+off,p.y+off*1.3);if(sc!==1)ctx.scale(sc,sc);const eng=Math.abs(p.sp||0)>60;
  if(T.art==='jet'){if(!shadow){const t=clamp((Math.hypot(p.vx||0,p.vy||0)||Math.abs(p.sp||0))/(T.v*.75),0,1);v._sw=(v._sw||0)+(t-(v._sw||0))*.06}artJet(v,vehCol(v,p),p.h,p.fl,shadow,eng,v._sw)}   // modello F-14: le ali si chiudono con la velocità (morbide)
  else artSkyTruck(v,vehCol(v,p),p.h,p.fl,shadow,eng,p.fa)}
 else if(!shadow){ctx.translate(p.x,p.y);vehArt(v,vehCol(v,p),p.mh,p.fa,p.fl)}
 ctx.restore();
 if(T.bike&&!shadow)motoRiders(v,p.air?p.h:p.mh,sc);   // moto: guidatore e passeggero si vedono, seduti in sella
 if(!shadow&&p.vrep)vehRepSparks(p.x,p.y,T.hov&&p.air||T.fly&&p.air?p.h:p.mh,T.r*sc,p.id)}   // in riparazione all'armeria: scintille di saldatura sullo scafo
// scintille di saldatura (come quelle della nave del cantiere): 4 punti sullo scafo che cambiano posto ogni tanto e lampeggiano a turno · solo grafica locale
const fr1=x=>{const s=Math.sin(x)*43758.5453;return s-Math.floor(s)};
function vehRepSparks(x,y,h,r,id){const now=performance.now(),c=Math.cos(h),s=Math.sin(h);ctx.save();ctx.lineWidth=1.2;
 for(let k=0;k<4;k++){if(Math.sin(now/80+k*2.7+(id|0))<=.25)continue;
  const sl=Math.floor(now/420+k*.37),u=(fr1(sl*12.99+k*78.23+(id|0))-.5)*1.2*r,v=(fr1(sl*39.35+k*11.13)-.5)*.9*r,px=x+u*c-v*s,py=y+u*s+v*c;
  ctx.fillStyle='rgba(112,214,255,.75)';ctx.beginPath();ctx.arc(px,py,6,0,TAU);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px,py,2.6,0,TAU);ctx.fill();
  ctx.strokeStyle='#fff';ctx.beginPath();for(let j=0;j<4;j++){const a=now/35+j*Math.PI/2+k;ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(a)*8,py+Math.sin(a)*8)}ctx.stroke()}
 ctx.restore()}
// veicoli parcheggiati: nella nebbia di guerra si vedono solo se in vista, come i nemici; quello a portata del giocatore pulsa
function vehDrawParked(ldt,VW,VH){if(!VHC.list.length)return;
 for(const v of VHC.list){if(v.dead||v.drv>=0)continue;
  const sc=vehDrawScale(VEH_T[v.k]),mg=120*sc;
  if(v.x<camX-mg||v.x>camX+VW+mg||v.y<camY-mg||v.y>camY+VH+mg)continue;
  const tg=seen(v.x,v.y,false)?1:0;v.va+=(tg-v.va)*Math.min(1,10*ldt);if(v.va<.03)continue;
  ctx.globalAlpha=v.va;ctx.save();ctx.translate(v.x,v.y);vehArt(v,vehCol(v,null),v.h,v.h,0);
  if(v===VHC.near){const pu=.5+.5*Math.sin(performance.now()/200);ctx.strokeStyle='rgba(255,179,90,'+(.35+.5*pu)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,VEH_T[v.k].r*sc+10+5*pu,0,TAU);ctx.stroke()}
  ctx.restore()
  if(VEH_T[v.k].bike)motoRiders(v,v.h,sc)}   // moto senza guidatore ma con il passeggero ancora in sella
 ctx.globalAlpha=1}

// ####################################################################################################
// ##### ALIENI E ASTEROIDE (missione Arma biologica) · disegni originali, in immagini pronte (4 fotogrammi per tipo, fatti una volta)
// ##### alnBody: un drawImage per alieno · asteroide: roccia + bagliore delle cavità che pulsa (2 drawImage) · macchie di liquido alieno a terra (alnGoo)
// ####################################################################################################
const ALN_Q=3,ALN_F=4,ALN_SPR=[],ALN_RATE=[11,9,5,6,4];   // risoluzione (px per unità di disegno) · fotogrammi · immagini pronte · fotogrammi al secondo per tipo
function alnCv(R){const S=Math.ceil(R*2*ALN_Q),c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.translate(S/2,S/2);g.scale(ALN_Q,ALN_Q);g.lineCap=g.lineJoin='round';return[c,g]}
const alnEl=(g,x,y,rx,ry,a,f)=>{g.beginPath();g.ellipse(x,y,rx,ry,a||0,0,TAU);if(f){g.fillStyle=f;g.fill()}};
const alnRG=(g,x,y,r,c0,c1)=>{const G0=g.createRadialGradient(x-r*.3,y-r*.35,r*.1,x,y,r);G0.addColorStop(0,c0);G0.addColorStop(1,c1);return G0};
// zampe articolate: n per lato fra x0 e x1, lunghezza L, fase ph (0..1) · col = colore
function alnLegs(g,n,x0,x1,w,L,ph,col,lw){g.strokeStyle=col;g.lineWidth=lw;
 for(let s=-1;s<=1;s+=2)for(let i=0;i<n;i++){const x=x0+(x1-x0)*(n>1?i/(n-1):.5),sw=Math.sin((ph+i*.5+(s>0?.25:0))*TAU)*L*.32,
  kx=x+sw*.6,ky=s*(w+L*.55),fx=x+sw-L*.15,fy=s*(w+L);g.beginPath();g.moveTo(x,s*w*.8);g.lineTo(kx,ky);g.lineTo(fx,fy);g.stroke()}}
// ----- attrezzi per i mostri: spine, denti, tentacoli uncinati, riflessi umidi -----
function alnSpk(g,x,y,a,L,w,c0,c1){const cx=Math.cos(a),sy=Math.sin(a),px=-sy*w,py=cx*w;   // spina: base larga w, punta a distanza L lungo a
 g.fillStyle=c0;g.beginPath();g.moveTo(x+px,y+py);g.lineTo(x+cx*L,y+sy*L);g.lineTo(x-px,y-py);g.closePath();g.fill();
 if(c1){g.fillStyle=c1;g.beginPath();g.moveTo(x+px*.4,y+py*.4);g.lineTo(x+cx*L*.95,y+sy*L*.95);g.lineTo(x+cx*L*.35,y+sy*L*.35);g.closePath();g.fill()}}
function alnTeethArc(g,x,y,r,a0,a1,n,L,c){g.fillStyle=c;for(let i=0;i<n;i++){const a=a0+(a1-a0)*(i+.5)/n,w=(a1-a0)/n*r*.45;alnSpk(g,x+Math.cos(a)*r,y+Math.sin(a)*r,a+Math.PI,L*(.7+.3*((i*7)%3)/2),w,c)}}   // denti verso il centro
// tentacolo: n tratti che si assottigliano, ondeggia con ph, uncino in punta e piccoli aculei lungo il lato
function alnTent(g,x,y,a,L,n,ph,w0,c0,c1,hk,cs){const P=[[x,y]];let px=x,py=y;
 for(let i=1;i<=n;i++){const an=a+Math.sin(ph*TAU+i*.95)*.95*(i/n)+(cs||0)*i/n;px+=Math.cos(an)*L/n;py+=Math.sin(an)*L/n;P.push([px,py,an])}
 for(const pass of[0,1])for(let i=0;i<n;i++){const t=i/n;g.strokeStyle=pass?c1:c0;g.lineWidth=(w0*(1-t*.78)+.5)*(pass?.42:1);g.beginPath();g.moveTo(P[i][0],P[i][1]);g.lineTo(P[i+1][0],P[i+1][1]);g.stroke()}
 for(let i=2;i<n;i+=2){const q=P[i],an=q[2]+(i%4?1.7:-1.7),w=w0*(1-i/n*.78)*.5;alnSpk(g,q[0],q[1],an,w+1.3,.45,hk||'#d9d0c0')}
 const e=P[n],an=e[2],dx=Math.cos(an),dy=Math.sin(an),nx=-dy,ny=dx,w=Math.max(.5,w0*.24),k=w0/3;   // uncino a falce, appuntito, che piega di lato
 g.fillStyle=hk||'#d9d0c0';g.beginPath();g.moveTo(e[0]+nx*w,e[1]+ny*w);g.quadraticCurveTo(e[0]+dx*4.2*k+nx*1.6*k,e[1]+dy*4.2*k+ny*1.6*k,e[0]+dx*3*k-nx*2.6*k,e[1]+dy*3*k-ny*2.6*k);
 g.quadraticCurveTo(e[0]+dx*2.2*k,e[1]+dy*2.2*k,e[0]-nx*w,e[1]-ny*w);g.closePath();g.fill()}
const alnWet=(g,x,y,rx,ry,a,al)=>{g.fillStyle=`rgba(255,255,255,${al||.22})`;alnEl(g,x,y,rx,ry,a||0);g.fill()};
// 0 · SCIAME: nove zecche aliene a corazza viola-nera, irte di spine, zanne a falce e occhi ciano che brillano
const ALN_SW=[[9,0],[2,-8],[2,8],[-6,-3],[-6,5],[-13,-9],[-13,1],[-15,10],[11,-9]];
function alnSwarmBug(g,ph,i){
 g.strokeStyle='#12041c';g.lineWidth=.6;for(let s=-1;s<=1;s+=2)for(let k=0;k<3;k++){const x=-2.6+k*2.2,sw=Math.sin((ph*2+k*.5+(s>0?.25:0))*TAU)*1.4;   // zampe a uncino
  g.beginPath();g.moveTo(x,s*2.2);g.lineTo(x+sw-.5,s*5.4);g.lineTo(x+sw+1.6,s*7.6);g.lineTo(x+sw+2.3,s*7.1);g.stroke();alnSpk(g,x+sw-.5,s*5.4,s*1.2-.6,1.3,.35,'#c9b6dc')}
 for(let k=0;k<11;k++){const a=Math.PI*.38+k/10*Math.PI*1.24,x=-3.2+Math.cos(a)*4.4,y=Math.sin(a)*3.4;alnSpk(g,x,y,a,2.6+(k%3)*.7,.55,'#2a0a3c','#e8dcf4')}   // corona di spine
 alnEl(g,-3.2,0,4.8,3.8,0,alnRG(g,-3.2,0,4.8,'#6a2aa0','#08010c'));
 g.strokeStyle='rgba(10,0,16,.8)';g.lineWidth=.45;for(let k=0;k<3;k++){g.beginPath();g.ellipse(-3.2,0,4.8-k*1.4,3.8-k*1.1,0,-1.2,1.2);g.stroke()}
 for(let k=0;k<4;k++)alnSpk(g,-5.5+k*1.6,0,Math.PI+.2,1.6,.5,'#e8dcf4');   // spine dorsali
 alnWet(g,-4,-1.4,1.6,.6,-.3,.3);
 alnEl(g,2.4,0,2.6,2.3,0,'#0d0214');
 g.fillStyle='#3ff0ff';for(const q of[[3.6,-1],[3.6,1],[2.8,-1.6],[2.8,1.6],[2,-.6],[2,.6]]){g.beginPath();g.arc(q[0],q[1],.3,0,TAU);g.fill()}for(let s=-1;s<=1;s+=2)alnSpk(g,1.6,s*1.8,s*2.4,2,.5,'#e8dcf4')
  const op=.25+.25*Math.sin((ph*3+i*.3)*TAU);for(let s=-1;s<=1;s+=2){g.fillStyle='#efe6d2';g.beginPath();g.moveTo(4,s*.8);g.quadraticCurveTo(7.2,s*(2.6+op*3),8.6,s*(.4+op));g.quadraticCurveTo(6.6,s*(1.6+op),4.2,s*1.6);g.closePath();g.fill();   // zanne
  g.fillStyle='#8a0f1a';g.beginPath();g.arc(8.4,s*(.5+op),.35,0,TAU);g.fill()}}
function alnSwarm(g,f){const ph=f/ALN_F;
 for(let i=0;i<ALN_SW.length;i++){const p=ALN_SW[i],jx=Math.sin((ph+i*.37)*TAU)*1.6,jy=Math.cos((ph*2+i*.21)*TAU)*1.2,s=i==0?1.15:.75+(i%3)*.12;
  g.save();g.translate(p[0]+jx,p[1]+jy);g.rotate(Math.sin((ph+i*.13)*TAU)*.35+(i%2?.2:-.15));g.scale(s,s);alnSwarmBug(g,ph,i);g.restore()}}
// 1 · FALCIATORE: corpo corazzato a segmenti verde marcio, si trascina su sei tentacoli uncinati, falci seghettate, mandibole e grappolo di occhi rossi
function alnSlasher(g,f){const ph=f/ALN_F,sw=Math.sin(ph*TAU);
 for(let s=-1;s<=1;s+=2)for(let k=0;k<3;k++)alnTent(g,-3-k*4.5,s*3.5,s*(1.3+k*.38),18-k,7,ph+k*.3+(s>0?.5:0),3.4,'#0a1402','#4a7010','#d8e8b0',-s*.7);   // tentacoli al posto delle zampe
 for(let i=3;i>=0;i--){const x=-13-i*4.2,r=5-i*.6;alnEl(g,x,0,r+.4,r*.85+.4,0,'#0e1a02');alnEl(g,x,0,r,r*.85,0,alnRG(g,x,0,r,'#86b824','#142402'));   // addome a segmenti
  alnSpk(g,x,-r*.8,-1.9,3.2,.8,'#0e1a02','#e4f0c0');alnSpk(g,x,r*.8,1.9,3.2,.8,'#0e1a02','#e4f0c0');alnSpk(g,x-1,0,Math.PI,2.2,.7,'#d8e8b0')}
 g.strokeStyle='#1a2c04';g.lineWidth=2.2;g.beginPath();g.moveTo(-28,0);g.quadraticCurveTo(-34,-2-sw,-33,-7);g.stroke();alnSpk(g,-33,-7,-1.2,4,1,'#f0f5d8');   // pungiglione ricurvo
 alnEl(g,-2,0,7.5,5.6,0,'#0e1a02');alnEl(g,-2,0,7,5.2,0,alnRG(g,-2,0,7,'#9ccc30','#142402'));   // torace corazzato
 for(let k=0;k<4;k++)alnSpk(g,-6+k*2.8,0,Math.PI,2.4,.9,'#e4f0c0');
 g.strokeStyle='rgba(10,20,0,.8)';g.lineWidth=.8;g.beginPath();g.moveTo(-8,-3.5);g.lineTo(3,-2.2);g.moveTo(-8,3.5);g.lineTo(3,2.2);g.stroke();alnWet(g,-3,-2,2.6,.9,-.2);
 for(let s=-1;s<=1;s+=2){g.save();g.translate(3,s*4);g.scale(1,s);g.rotate(.55+sw*s*.18);   // falci seghettate
  g.strokeStyle='#0e1a02';g.lineWidth=3.6;g.beginPath();g.moveTo(0,0);g.lineTo(9,0);g.stroke();g.strokeStyle='#4f7a0c';g.lineWidth=2.2;g.stroke();alnSpk(g,5,-.6,-1.5,2.5,.6,'#e4f0c0');
  g.fillStyle='#e9e2c8';g.strokeStyle='#2a2410';g.lineWidth=.7;g.beginPath();g.moveTo(8,-2.2);g.quadraticCurveTo(23,12,26,-8);g.quadraticCurveTo(18,2.6,8,2.6);g.closePath();g.fill();g.stroke();
  for(let k=0;k<6;k++){const t=.25+k*.12,x=8+(26-8)*t,y=2.6+(-8-2.6)*t*t+t*6.5;alnSpk(g,x,y-1.2,-2.2+t*.6,2.4,.55,'#e9e2c8')}   // denti della lama
  g.strokeStyle='#7a0a14';g.lineWidth=.9;g.beginPath();g.moveTo(21,1.5);g.quadraticCurveTo(25,-2,26,-8);g.stroke();g.restore()}
 alnEl(g,8.5,0,4.4,3.4,0,'#0e1a02');alnEl(g,8.5,0,4,3,0,alnRG(g,8.5,0,4,'#9ed82a','#243c04'));
 alnSpk(g,7,-2.6,-2.3,3,.7,'#e4f0c0');alnSpk(g,7,2.6,2.3,3,.7,'#e4f0c0');
 g.fillStyle='#ff1e3c';for(const q of[[10.2,-1.6],[10.2,1.6],[11.2,-.8],[11.2,.8],[9.2,-2.3],[9.2,2.3]]){g.beginPath();g.arc(q[0],q[1],.38,0,TAU);g.fill()}
 for(let s=-1;s<=1;s+=2){alnSpk(g,9,s*2.4,s*2.6-.3,4,.7,'#0a1402','#e4f0c0');alnSpk(g,7.5,s*1.8,Math.PI-s*.4,3,.6,'#0a1402','#e4f0c0')}   // corna
 const op=.6+.6*Math.sin(ph*TAU*2);for(let s=-1;s<=1;s+=2){g.fillStyle='#e9e2c8';g.beginPath();g.moveTo(11.5,s*1.2);g.quadraticCurveTo(15,s*(2.8+op),16.5,s*(.2+op*.4));g.lineTo(12.5,s*.6);g.closePath();g.fill()}}   // mandibole
// 2 · BEHEMOTH: serpente corazzato lungo e ondeggiante, piastre color ruggine con spine e crepe blu, due chele enormi, tentacoli uncinati sul collo, fauci spalancate piene di denti
function alnBrute(g,f){const ph=f/ALN_F,N=15,S=[];
 for(let i=0;i<=N;i++){const t=i/N,x=-39+t*45,y=Math.sin(t*5.2-ph*TAU)*6.5*(1-t*.75);S.push([x,y,2.8+t*9.5])}   // spina dorsale: dalla coda (0) al collo (N)
 for(let s=-1;s<=1;s+=2)for(let k=0;k<2;k++)alnTent(g,2-k*3,S[N][1]+s*7,s*(1.5+k*.5),20,7,ph+k*.35+(s>0?.4:0),3.4,'#120401','#6a2508','#f0e0c0',-s*.6);   // tentacoli del collo
 g.strokeStyle='#2a0c03';g.lineWidth=2.4;g.beginPath();g.moveTo(S[0][0],S[0][1]);g.quadraticCurveTo(S[0][0]-4,S[0][1]-3,S[0][0]-6,S[0][1]+1);g.stroke();alnSpk(g,S[0][0]-6,S[0][1]+1,Math.PI+.6,4,1.2,'#f0e0c0');   // coda a pungiglione
 const pul=.55+.45*Math.sin(ph*TAU);
 for(let i=0;i<=N;i++){const[x,y,r]=S[i],nx=i<N?S[i+1]:S[i],a=Math.atan2(nx[1]-y,(nx[0]-x)||1);
  if(i%2==0)for(let s=-1;s<=1;s+=2)alnSpk(g,x,y+s*r*.85,a+s*2.1,r*.75+1.5,r*.22+.4,'#2a0c03','#f0e0c0');   // spine laterali all'indietro
  alnEl(g,x,y,r*.75+.6,r+.6,a,'#1c0702');alnEl(g,x,y,r*.75,r,a,alnRG(g,x,y,r,'#b8582a','#250802'));
  g.strokeStyle='#1c0702';g.lineWidth=.7;g.beginPath();g.ellipse(x,y,r*.75,r,a,-1.3,1.3);g.stroke();
  if(i%3==1){g.strokeStyle=`rgba(63,184,255,${.5+.5*pul})`;g.lineWidth=.8;g.beginPath();g.moveTo(x-r*.3,y-r*.5);g.lineTo(x+r*.1,y-r*.1);g.lineTo(x-r*.2,y+r*.4);g.stroke()}
  if(i%2)alnSpk(g,x-r*.2,y,a+Math.PI,r*.6+1,r*.2+.3,'#f0e0c0')}
 const[hx,hy]=S[N],op=Math.max(0,Math.sin(ph*TAU*2))*.5+.5;
 for(let s=-1;s<=1;s+=2){g.save();g.translate(hx+2,hy+s*9);g.scale(1.45,s*1.45);g.rotate(.4-op*.15);   // chele
  g.strokeStyle='#1c0702';g.lineWidth=5;g.beginPath();g.moveTo(-4,-2);g.lineTo(7,4);g.stroke();g.strokeStyle='#9a4016';g.lineWidth=3.4;g.stroke();
  alnEl(g,13,5,7,5,.3,'#1c0702');alnEl(g,13,5,6.4,4.4,.3,alnRG(g,13,5,6.4,'#e8884a','#4a1606'));for(let k=0;k<3;k++)alnSpk(g,10+k*3,9+k*.3,1.4,2.6,.6,'#f0e0c0');
  g.fillStyle='#1c0702';g.beginPath();g.moveTo(17,2);g.quadraticCurveTo(26,-1,28,6);g.quadraticCurveTo(23,4,18,7);g.closePath();g.fill();   // dito fisso
  g.save();g.translate(17,6);g.rotate(.5*op);g.fillStyle='#b55a22';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(9,7,12,3);g.quadraticCurveTo(7,3,0,3);g.closePath();g.fill();g.restore();   // dito mobile
  for(let k=0;k<4;k++)alnSpk(g,19+k*2.2,4.8,-1.6,1.6,.4,'#f0e0c0');g.restore()}
 {const H=[[-2,-9],[8,-10],[17,-7],[23,-3],[23,3],[17,7],[8,10],[-2,9]];g.fillStyle='#120401';g.beginPath();H.forEach((q,i)=>g[i?'lineTo':'moveTo'](hx+q[0]*1.06,hy+q[1]*1.08));g.fill();   // testa a cuneo
  g.fillStyle=alnRG(g,hx+8,hy,12,'#c8683a','#2a0a03');g.beginPath();H.forEach((q,i)=>g[i?'lineTo':'moveTo'](hx+q[0],hy+q[1]));g.fill();
  g.strokeStyle='rgba(18,4,1,.8)';g.lineWidth=.8;g.beginPath();g.moveTo(hx,hy);g.lineTo(hx+14,hy);g.moveTo(hx+4,hy-6);g.lineTo(hx+12,hy-3);g.moveTo(hx+4,hy+6);g.lineTo(hx+12,hy+3);g.stroke()}
 for(let k=0;k<5;k++)alnSpk(g,hx+2-k*1.2,hy+(k%2?-1:1)*(4+k),k%2?-2.6:2.6,4,1,'#1c0702','#f0e0c0');
 const mw=5+op*3.5;g.fillStyle='#1a0204';g.beginPath();g.moveTo(hx+8,hy);g.lineTo(hx+24,hy-mw-2);g.quadraticCurveTo(hx+26,hy,hx+24,hy+mw+2);g.closePath();g.fill();   // fauci
 g.fillStyle='#6e0a14';g.beginPath();g.moveTo(hx+10,hy);g.lineTo(hx+19,hy-mw+.5);g.quadraticCurveTo(hx+20,hy,hx+19,hy+mw-.5);g.closePath();g.fill();
 for(let s=-1;s<=1;s+=2)for(let k=0;k<7;k++){const t=(k+.5)/7,x=hx+9+t*15,y=hy+s*(t*(mw+2));alnSpk(g,x,y,s<0?1.35:-1.35,2+t*2.6,.7,'#f2ead2')}
 for(let s=-1;s<=1;s+=2){alnSpk(g,hx+21,hy+s*(mw+1.5),s*.45,7,1.3,'#120401','#efe4c8');alnSpk(g,hx+16,hy+s*(mw+3),s*.9,5,1,'#120401','#efe4c8')}   // zanne laterali   // file di denti
 g.fillStyle='#3fb8ff';for(let s=-1;s<=1;s+=2)for(let k=0;k<3;k++){g.beginPath();g.arc(hx+12-k*2.4,hy+s*(6.2-k*.2),.55,0,TAU);g.fill()}
 alnWet(g,hx+4,hy-4,3,1,-.3)}
// 3 · SPUTACIDO: sacca d'acido gonfia e venata, irta di spine, otto tentacoli uncinati, collo ad anelli e bocca rotonda con corona di denti che gocciola
function alnSpit(g,f){const ph=f/ALN_F,pu=1+Math.sin(ph*TAU)*.07;
 for(let i=0;i<8;i++){const a=Math.PI*.45+i/7*Math.PI*1.1;alnTent(g,-7+Math.cos(a)*7,Math.sin(a)*7,a,15,6,ph+i*.27,3,'#041406','#24702c','#e0f0c8',(i%2?.5:-.5))}
 g.save();g.translate(-8,0);g.scale(pu,pu);
 for(let k=0;k<12;k++){const a=k/12*TAU+.2;alnSpk(g,Math.cos(a)*12.5,Math.sin(a)*10.5,a,3+(k%3),.8,'#0a2a0e','#e0f0c8')}
 alnEl(g,0,0,13.4,11.4,0,'#0a2a0e');alnEl(g,0,0,13,11,0,alnRG(g,0,0,13,'rgba(110,220,100,.75)','rgba(12,60,18,.9)'));
 alnEl(g,-1,0,8,6.5,0,'rgba(190,255,110,.55)');
 g.strokeStyle='rgba(10,50,14,.75)';g.lineWidth=.8;for(let k=0;k<7;k++){const a=k/7*TAU;g.beginPath();g.moveTo(Math.cos(a)*3,Math.sin(a)*3);g.quadraticCurveTo(Math.cos(a+.5)*8,Math.sin(a+.5)*7,Math.cos(a+.3)*12.5,Math.sin(a+.3)*10.5);g.stroke()}   // vene
 g.fillStyle='rgba(232,255,176,.85)';for(let i=0;i<6;i++){const y=((i*4.3+ph*14)%18)-9,x=Math.sin(i*2.1)*5;g.beginPath();g.arc(x,y,.8+(i%3)*.4,0,TAU);g.fill()}
 alnWet(g,-4,-5,4,1.3,-.3,.28);g.restore();
 for(let k=0;k<5;k++){const x=4+k*3.2,r=4.6-k*.35,y=Math.sin(ph*TAU+k*.6)*1.2*(k/5);alnEl(g,x,y,r*.55+.4,r+.4,0,'#0a2a0e');alnEl(g,x,y,r*.55,r,0,k%2?'#3a9a42':'#58c05e');alnSpk(g,x,y-r,-1.9,2,.5,'#e0f0c8');alnSpk(g,x,y+r,1.9,2,.5,'#e0f0c8')}   // collo ad anelli
 alnEl(g,20.5,0,3.6,4.6,0,'#0a2a0e');alnEl(g,20.8,0,2.6,3.5,0,'#2a0408');alnTeethArc(g,20.8,0,3.4,0,TAU,9,2.2,'#f0f0d0');   // bocca rotonda con i denti
 g.fillStyle='rgba(200,255,70,.9)';g.beginPath();g.arc(21.2,0,1,0,TAU);g.fill();g.beginPath();g.ellipse(22.5,3.5+ph*3,.6,1.1,0,0,TAU);g.fill();   // goccia d'acido
 g.fillStyle='#d8ff3a';for(const q of[[2,-4.5],[1,-6],[2,4.5],[1,6],[0,-3.5],[0,3.5]]){g.beginPath();g.arc(q[0],q[1],.55,0,TAU);g.fill()}}
// 4 · BOLLA DI PLASMA: sacca gonfia e pulsante color carne viola, pustole luminose, aculei, tentacoli uncinati dietro e una bocca a ventosa con anelli di denti e il plasma acceso in fondo
function alnBloat(g,f){const ph=f/ALN_F,pu=1+Math.sin(ph*TAU)*.06;
 for(let i=0;i<9;i++){const a=Math.PI*.62+i/8*Math.PI*.76;alnTent(g,Math.cos(a)*16,Math.sin(a)*15,a,23,8,ph+i*.19,4,'#16020c','#7a1046','#f0d0e0',(i%2?.6:-.6))}
 g.save();g.scale(pu,pu);
 for(let k=0;k<16;k++){const a=k/16*TAU;alnSpk(g,Math.cos(a)*22,Math.sin(a)*20,a,3.5+(k%3)*1.3,1,'#2a0418','#f0d0e0')}
 alnEl(g,0,0,24.6,22.6,0,'#2a0418');alnEl(g,0,0,24,22,0,alnRG(g,0,0,24,'#b8407c','#1c020f'));
 g.strokeStyle='rgba(40,0,24,.75)';g.lineWidth=1.1;for(let i=0;i<9;i++){const a=i/9*TAU+.3;g.beginPath();g.moveTo(Math.cos(a)*6,Math.sin(a)*6);g.quadraticCurveTo(Math.cos(a+.4)*15,Math.sin(a+.4)*15,Math.cos(a+.2)*22,Math.sin(a+.2)*20);g.stroke()}
 const R1=rng(77);for(let k=0;k<11;k++){const a=R1()*TAU,d=8+R1()*12,x=Math.cos(a)*d-3,y=Math.sin(a)*d,r=1+R1()*1.6;   // pustole che brillano di plasma
  alnEl(g,x,y,r+.5,r+.5,0,'#3a0622');const C=g.createRadialGradient(x,y,0,x,y,r);C.addColorStop(0,'#fff');C.addColorStop(.4,'#d8a0ff');C.addColorStop(1,'rgba(160,60,255,.3)');g.fillStyle=C;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 alnWet(g,-8,-10,6,2,-.4,.2);g.restore();
 const mr=10.5+Math.sin(ph*TAU*2)*1.2;alnEl(g,14,0,mr+1.5,mr+1.5,0,'#2a0418');alnEl(g,14,0,mr,mr,0,'#3a0010');   // bocca a ventosa
 for(let k=0;k<3;k++)alnTeethArc(g,14,0,mr-k*3,k*.2,TAU+k*.2,14-k*3,2.4,k?'#e8d8c0':'#f6eedc');
 const C=g.createRadialGradient(14,0,0,14,0,4.5);C.addColorStop(0,'#ffffff');C.addColorStop(.4,'#c46bff');C.addColorStop(1,'rgba(120,20,200,0)');g.fillStyle=C;g.beginPath();g.arc(14,0,4.5,0,TAU);g.fill();
 g.fillStyle='#ffd23a';for(let k=0;k<6;k++){const a=-1.1+k*.44;if(Math.abs(a)<.25)continue;g.beginPath();g.arc(14+Math.cos(a+Math.PI)*-(mr+3.4)*Math.cos(a)*0+Math.cos(a)*(mr+3.2)-2,Math.sin(a)*(mr+3.2),.9,0,TAU);g.fill()}}
const ALN_DRAW=[alnSwarm,alnSlasher,alnBrute,alnSpit,alnBloat],ALN_R=[22,36,44,30,40];   // raggio del disegno (unità di disegno) per tipo
// varianti "biologiche": ogni alieno ha una tonalità e una misura sue, ricavate dal suo id (uguali per tutti i giocatori senza dati in rete) · solo disegno, la hitbox è quella del tipo
const ALN_HUE=[[-36,.88],[-22,1.16],[-8,.76],[8,1.1],[22,.84],[36,1.16]],ALN_SZ=.2;   // [gradi di tinta, luminosità] di ogni variante · differenza di misura (±20%)
const alnVar=t=>t._av||(t._av={v:hs(t.id|0,3,M.seed)*ALN_HUE.length|0,s:1-ALN_SZ+hs(t.id|0,5,M.seed)*2*ALN_SZ});
// immagini di un tipo: [variante][fotogramma] · il mostro si disegna una volta, le varianti sono copie con la tinta ruotata
function alnSpr(i){if(ALN_SPR[i])return ALN_SPR[i];const V=ALN_HUE.map(()=>[]),R0=ALN_R[i];
 for(let f=0;f<ALN_F;f++){const[c,g]=alnCv(R0);ALN_DRAW[i](g,f);alnGrime(g,R0,i);const S=c.width,I=g.getImageData(0,0,S,S),D=I.data;
  ALN_HUE.forEach(([h,l],v)=>{const[k,x]=alnCv(R0),O=x.createImageData(S,S),E=O.data,q=h*Math.PI/180,C=Math.cos(q),N=Math.sin(q),   // rotazione della tinta a luminosità costante, poi × l
    m=[.213+C*.787-N*.213,.715-C*.715-N*.715,.072-C*.072+N*.928,.213-C*.213+N*.143,.715+C*.285+N*.14,.072-C*.072-N*.283,.213-C*.213-N*.787,.715-C*.715+N*.715,.072+C*.928+N*.072].map(z=>z*l);
   for(let p=0;p<D.length;p+=4){const a=D[p+3];if(!a)continue;const r=D[p],y=D[p+1],b=D[p+2];E[p]=m[0]*r+m[1]*y+m[2]*b;E[p+1]=m[3]*r+m[4]*y+m[5]*b;E[p+2]=m[6]*r+m[7]*y+m[8]*b;E[p+3]=a}
   x.putImageData(O,0,0);V[v].push(k)})}
 return ALN_SPR[i]=V}
// prepara tutte le immagini durante il caricamento, un tipo alla volta (la chiama la missione): in partita nessuna pausa
function alnPre(i){i=i|0;if(i<ALN_DRAW.length)setTimeout(()=>{alnSpr(i);alnPre(i+1)},60)}
// sangue sul corpo (dmgOn): per tipo z = zone del corpo [x, y, semiasse x, semiasse y, grandezza] in unità del disegno · r = grandezza delle macchie · c = colori: contorno scuro e sangue, lo stesso (ALN_COL) che resta a terra
const ALN_DMG=[
 {r:.7,z:[[8,0,2,2],[-6,-3,2,2],[2,8,2,2],[-13,1,2,2],[2,-8,2,2],[-6,5,2,2],[-13,-9,2,2],[10,-9,2,2],[-15,9,2,2]]},
 {r:.95,z:[[-2,0,5,3.5],[-13,0,3,2.6,.9],[8,0,2.5,2,.8],[-4,2,4,2.5],[-18,0,2.5,2,.8]]},
 {r:1.7,z:[[3,0,5,6],[14,-3,5,3,.9],[-12,0,4,4],[23,21,4,3,.8],[8,3,5,4],[-4,0,5,5],[23,-21,4,3,.8]]},
 {r:1.25,z:[[-8,0,8,6],[-11,5,5,3],[7,0,4,2,.7],[-6,-5,6,3],[-14,0,4,5],[14,0,3,1.6,.6]]},
 {r:1.9,z:[[-9,0,8,9],[-2,-13,8,4],[-4,12,8,4],[-15,4,4,7],[8,-15,5,3,.8],[-12,-8,5,6],[8,15,5,3,.8]]}];
ALN_DMG.forEach((D,i)=>{const q=hex(ALN_COL[i][0]);D.c=['rgba('+q.map(v=>v*.42|0)+',.92)','rgba('+q.map(v=>v*.82|0)+',.92)']});
// sporco e ombre sopra il disegno (solo dove c'è il mostro): macchie scure, granelli chiari, bordi più scuri · toglie l'aspetto "da cartone"
function alnGrime(g,R0,i){const R=rng(501+i*17);g.save();g.globalCompositeOperation='source-atop';
 for(let k=0;k<R0*9;k++){const x=(R()*2-1)*R0,y=(R()*2-1)*R0,r=.25+R()*1.1;g.fillStyle=R()<.75?`rgba(0,0,0,${.12+R()*.22})`:`rgba(255,240,220,${.05+R()*.08})`;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 const G0=g.createRadialGradient(0,0,R0*.25,0,0,R0);G0.addColorStop(0,'rgba(0,0,0,0)');G0.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=G0;g.fillRect(-R0,-R0,R0*2,R0*2);g.restore()}
function alnBody(t){if(t.k===UK_AST){astBody(t);return}const i=t.k-UK_ALN,A=alnVar(t),fr=alnSpr(i)[A.v],R=ALN_R[i],f=((performance.now()*ALN_RATE[i]/1000+t.id*1.7)|0)%ALN_F,sk=UT[t.k].r/US/[20,22,36,22,30][i]*A.s,D=ALN_DMG[i];   // /US: il raggio è già in scala col mondo e drawUnit scala di nuovo per US
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.h||0);if(sk!==1)ctx.scale(sk,sk);ctx.drawImage(fr[f],-R,-R,R*2,R*2);dmgOn(ctx,t,1,0,1,1,D.r,D);ctx.restore()}   // sangue del suo colore, come gli altri nemici
// ===== ASTEROIDE ALIENO: guscio di roccia irregolare e cavo, bucato da caverne da cui pulsa una luce ed escono tentacoli =====
// Immagini pronte, create una volta durante il caricamento (astMk, da bakeRun in AGbake.js): c = roccia con rilievo e luce da nord-ovest · gl = 3 strati di bagliore che pulsano sfasati · hz = alone a terra · rb = macerie.
// Dal vivo solo i tentacoli, le ciglia dei buchi, il nucleo e le spore (astTent, astBody). Solo grafica: ingombro, vita e colpi restano quelli del cerchio UT[UK_AST].r
const AST={c:null,gl:null,hz:null,rb:null,cav:null,tn:null,R:0};
const AST_TN=22,AST_GLOW='176,77,255';   // tentacoli · colore della luce interna (r,g,b)
function astOut(a){return .9+.07*Math.sin(a*2+.7)+.055*Math.sin(a*3+2.1)+.04*Math.sin(a*5+.4)+.026*(1-2*Math.abs(Math.sin(a*4.5+1.7)))+.016*Math.sin(a*13+1)+.01*Math.sin(a*29+3)}   // contorno: raggio (× R) nella direzione a
function astMk(){for(const _ of astGen());}   // tutto subito (se il caricamento non l'ha già fatto)
function*astGen(){if(AST.c)return;const R=AST.R=UT[UK_AST].r/US,RR=R*1.12,Rs=rng(7177),TA=(a,b)=>a+Rs()*(b-a);   // R in unità di disegno (il disegno si scala con uSc come le altre unità)
 // caverne: 3 grandi, 8 medie, 20 piccole, mai sovrapposte · [x, y, raggio, fase della forma, strato del bagliore]
 const cav=[];for(const[n,r0,r1,dm]of[[3,.185,.235,.5],[8,.095,.14,.74],[20,.03,.06,.84]])for(let i=0,tr=0;i<n&&tr<900;tr++){const a=Rs()*TAU,d=Math.sqrt(Rs())*dm,r=TA(r0,r1),x=Math.cos(a)*d*R,y=Math.sin(a)*d*R;
  if(d+r>astOut(a)*.93||cav.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2]*1.2+r*R*1.25+R*.012))continue;cav.push([x,y,r*R,Rs()*TAU,cav.length%3]);i++}
 AST.cav=cav;const wob=(q,a)=>1+.13*Math.sin(a*2+q[3])+.08*Math.sin(a*3+q[3]*2.3)+.05*Math.sin(a*5+q[3]*1.7);
 // --- roccia: rilievo calcolato punto per punto (cupola, creste, pori, orli e pareti delle caverne), poi luce ---
 const Q=1.7,N=Math.ceil(RR*2*Q),M1=N+1,H=new Float32Array(M1*M1),IN=new Float32Array(M1*M1),GL=new Float32Array(M1*M1);
 for(let j=0;j<=N;j++){if(j%24===23)yield;for(let i=0;i<=N;i++){const x=i/Q-RR,y=j/Q-RR,d=Math.hypot(x,y),o=j*M1+i;if(d>R*1.12){H[o]=-60;continue}
  const q=Math.min(1,d/(astOut(Math.atan2(y,x))*R)),n1=tzN(x/62+40,y/62+40,901),n2=tzN(x/27+40,y/27+40,902),X=x*.8+y*.6,Y=y*.8-x*.6,n3=tzN(X/11+90,Y/11+90,903),n4=tzN((x*.6+y*.8)/4.2+90,(y*.6-x*.8)/4.2+90,904);
  let h=R*.5*Math.sqrt(1-q*q*.97)+(1-Math.abs(n1*2-1))*24+(1-Math.abs(n2*2-1))*13+n3*6.5+n4*2.4;if(n3>.7)h-=(n3-.7)*34;   // creste · grana · pori
  let m=0,gw=0;for(const c of cav){const dx=x-c[0],dy=y-c[1],e0=Math.abs(dx)+Math.abs(dy);if(e0>c[2]*3.4)continue;const e=Math.hypot(dx,dy)/(c[2]*wob(c,Math.atan2(dy,dx)));if(e>2.1)continue;
   const lip=1-Math.abs(e-1.1)/.26;if(lip>0)h+=c[2]*.3*lip*lip*(3-2*lip);if(e<1.02){const s=smooth(1.02,.55,e);h-=c[2]*1.7*s;m=Math.max(m,smooth(1.02,.72,e))}gw=Math.max(gw,smooth(2.1,1,e)*Math.min(1,c[2]/(R*.1)))}
  H[o]=h;IN[o]=m;GL[o]=gw}}
 const cR=document.createElement('canvas');cR.width=cR.height=N;{const g=cR.getContext('2d'),I=g.createImageData(N,N),D=I.data;
  for(let j=0;j<N;j++){if(j%40===39)yield;for(let i=0;i<N;i++){const x=i/Q-RR,y=j/Q-RR,d=Math.hypot(x,y),a=Math.atan2(y,x),rh=astOut(a)*R,al=clamp((rh-d)*Q,0,1);if(al<=0)continue;const o=j*M1+i,p=(j*N+i)*4;
   const dx=(H[o+1]-H[o])*Q,dy=(H[o+M1]-H[o])*Q,l=1/Math.sqrt(dx*dx+dy*dy+1),df=Math.max(0,(dx*.56+dy*.6+.57)*l),q=d/rh,m=IN[o],gw=GL[o],t1=tzN(x/48+7,y/48+7,911),t2=tzN(x/8+7,y/8+7,912);
   let k=(.17+1.02*df)*(1-.42*q*q*q)*(.86+.28*t2);k*=1-m*.86;   // ombra verso il bordo · buio nelle caverne
   let r=lerp(96,128,t1),gg=lerp(88,108,t1),b=lerp(92,98,t1);r*=k;gg*=k;b*=k;
   const sp=Math.pow(df,9)*.22*(1-m);r+=60*sp;gg+=56*sp;b+=66*sp;
   const v=gw*gw*(1-m)*.16+m*.16*(.25+df),rm=q>.8?smooth(.8,1,q)*Math.max(0,-(dx+dy)*.4*l)*.5:0;   // luce viola che filtra dagli orli e dalle pareti interne · controluce sul bordo in ombra
   D[p]=r+112*v+70*rm;D[p+1]=gg+30*v+24*rm;D[p+2]=b+168*v+110*rm;D[p+3]=255*al}}
  g.putImageData(I,0,0)}
 let[c,g]=alnCv(RR);AST.c=c;const outl=(g,k,ox,oy)=>{g.beginPath();for(let i=0;i<160;i++){const a=i/160*TAU,r=astOut(a)*R*k;g[i?'lineTo':'moveTo'](Math.cos(a)*r+ox,Math.sin(a)*r+oy)}g.closePath()};
 g.fillStyle='rgba(0,0,0,.3)';outl(g,1.05,7,9);g.fill();g.fillStyle='rgba(0,0,0,.3)';outl(g,1.02,4,5);g.fill();   // ombra a terra
 g.imageSmoothingEnabled=true;g.drawImage(cR,-RR,-RR,N/Q,N/Q);
 const hole=(g,q,k)=>{g.beginPath();for(let i=0;i<40;i++){const a=i/40*TAU,r=q[2]*wob(q,a)*k;g[i?'lineTo':'moveTo'](q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r)}g.closePath()};
 // venature organiche che corrono sulla roccia da un buco all'altro
 const big=cav.slice(0,11),veins=[];for(let i=0;i<big.length;i++){const A=big[i],L=cav.filter(q=>q!==A).sort((p,q)=>Math.hypot(p[0]-A[0],p[1]-A[1])-Math.hypot(q[0]-A[0],q[1]-A[1])).slice(0,3);
  for(const B of L){const a=Math.atan2(B[1]-A[1],B[0]-A[0]),x0=A[0]+Math.cos(a)*A[2]*.95,y0=A[1]+Math.sin(a)*A[2]*.95,x1=B[0]-Math.cos(a)*B[2]*.9,y1=B[1]-Math.sin(a)*B[2]*.9,D=Math.hypot(x1-x0,y1-y0),P=[],n=Math.max(4,D/7|0);let w=0;
   for(let k=0;k<=n;k++){const u=k/n;w+=TA(-1,1)*4;const s=Math.sin(u*Math.PI)*w;P.push([x0+(x1-x0)*u-Math.sin(a)*s,y0+(y1-y0)*u+Math.cos(a)*s])}veins.push([P,TA(1.6,3.4),i%3])}}
 const pl=(g,P)=>{g.beginPath();P.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));g.stroke()};
 g.save();outl(g,.99,0,0);g.clip();for(const[P,w]of veins){g.strokeStyle='rgba(12,4,18,.6)';g.lineWidth=w+2;pl(g,P);g.strokeStyle='#4a1766';g.lineWidth=w;pl(g,P);g.strokeStyle='rgba(196,130,240,.5)';g.lineWidth=w*.3;pl(g,P)}
 // caverne: fondo nero, gola interna a gradoni (si vede che è cavo), membrane tese, orlo di carne con noduli
 for(const q of cav){const[x,y,r]=q,B=r>R*.09;hole(g,q,.78);g.fillStyle='rgba(5,2,9,.9)';g.fill();
  if(B){for(let k=0;k<3;k++){g.strokeStyle='rgba('+[92,70,52][k]+','+[34,24,18][k]+','+[118,92,72][k]+',.6)';g.lineWidth=r*.05;g.save();g.translate(r*.05*k,r*.06*k);hole(g,[x,y,r,q[3]+k*.5],.72-k*.15);g.stroke();g.restore()}
   const n=r>R*.17?9:5;for(let k=0;k<n;k++){const a=Rs()*TAU,b=a+TA(1.7,3.6),ra=r*.8,cx=x+TA(-.3,.3)*r,cy=y+TA(-.3,.3)*r;g.strokeStyle=k%2?'rgba(134,58,176,.6)':'rgba(66,22,96,.8)';g.lineWidth=TA(.8,2.4);g.beginPath();g.moveTo(x+Math.cos(a)*ra,y+Math.sin(a)*ra);g.quadraticCurveTo(cx,cy,x+Math.cos(b)*ra,y+Math.sin(b)*ra);g.stroke()}}   // membrane
  const m=Math.round(r*(B?.85:.55))+5;for(let k=0;k<m;k++){const a=k/m*TAU+TA(-.1,.1),rr=r*wob(q,a)*TA(.86,.98),s=r*TA(.07,.15)*(B?1:1.5),X=x+Math.cos(a)*rr,Y=y+Math.sin(a)*rr;alnEl(g,X+s*.25,Y+s*.3,s*1.25,s*.95,a,'rgba(10,2,14,.7)');alnEl(g,X,Y,s*1.15,s*.82,a,alnRG(g,X,Y,s*1.2,'#a45cc8','#3a1052'));alnEl(g,X-s*.3,Y-s*.3,s*.28,s*.2,0,'rgba(255,225,255,.55)')}}   // noduli umidi
 // aghi di cristallo viola che spuntano dalla roccia
 for(let i=0,tr=0;i<13&&tr<400;tr++){const a=Rs()*TAU,d=TA(.3,.86)*astOut(a)*R,x=Math.cos(a)*d,y=Math.sin(a)*d;if(cav.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2]*1.35+7))continue;i++;for(let k=0,n=2+Rs()*3|0;k<n;k++){const b=a+TA(-.9,.9),l=TA(7,17),w=TA(1.8,3.4),ex=x+Math.cos(b)*l,ey=y+Math.sin(b)*l,nx=-Math.sin(b)*w,ny=Math.cos(b)*w;
   g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.moveTo(x+nx+2,y+ny+3);g.lineTo(ex+3,ey+4);g.lineTo(x-nx+2,y-ny+3);g.fill();g.fillStyle='#d9a8ff';g.beginPath();g.moveTo(x+nx,y+ny);g.lineTo(ex,ey);g.lineTo(x,y);g.fill();g.fillStyle='#6a2a9c';g.beginPath();g.moveTo(x-nx,y-ny);g.lineTo(ex,ey);g.lineTo(x,y);g.fill()}}
 g.restore();g.strokeStyle='rgba(14,9,14,.85)';g.lineWidth=2;outl(g,.997,0,0);g.stroke();
 // --- bagliore: 3 strati a bassa risoluzione, che pulsano sfasati ---
 AST.gl=[0,1,2].map(k=>{const S=.8,c=document.createElement('canvas');c.width=c.height=Math.ceil(RR*2*S);const g=c.getContext('2d');g.setTransform(S,0,0,S,RR*S,RR*S);g.lineCap=g.lineJoin='round';g.globalCompositeOperation='lighter';
  for(const q of cav){if(q[4]!==k)continue;const[x,y,r]=q,e=r*1.75,G1=g.createRadialGradient(x+r*.08,y+r*.1,0,x,y,e);G1.addColorStop(0,'rgba(240,200,255,.95)');G1.addColorStop(.16,'rgba(206,128,255,.72)');G1.addColorStop(.36,'rgba('+AST_GLOW+',.3)');G1.addColorStop(.6,'rgba(140,50,255,.1)');G1.addColorStop(1,'rgba(110,30,255,0)');g.fillStyle=G1;g.fillRect(x-e,y-e,2*e,2*e)}
  for(const[P,w,j]of veins)if(j===k){g.strokeStyle='rgba('+AST_GLOW+',.2)';g.lineWidth=w*2.2;pl(g,P);g.strokeStyle='rgba(220,170,255,.6)';g.lineWidth=w*.5;pl(g,P)}return c});
 {const S=128,c=AST.hz=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),G0=g.createRadialGradient(S/2,S/2,S*.2,S/2,S/2,S/2);G0.addColorStop(0,'rgba('+AST_GLOW+',.5)');G0.addColorStop(.5,'rgba('+AST_GLOW+',.2)');G0.addColorStop(1,'rgba('+AST_GLOW+',0)');g.fillStyle=G0;g.fillRect(0,0,S,S)}
 // --- tentacoli: due o tre dalle caverne grandi, uno dalle medie, qualcuno sottile dalle piccole vicino al bordo ---
 const T=[],out=(q)=>Math.atan2(q[1],q[0]);AST.tn=T;const addT=(q,l,w,sp)=>{const a=out(q)+TA(-sp,sp);T.push({x:q[0]+Math.cos(a)*q[2]*.3,y:q[1]+Math.sin(a)*q[2]*.3,a,l:l*R,w,p:Rs()*TAU,v:TA(.55,1.05),c:TA(-.7,.7),k:q[4],s:TA(.16,.34)})};
 for(let j=0;j<3;j++)for(let i=0;i<(j?3:2);i++)addT(cav[j],TA(.5,.72),TA(8,11),j?1.3:.5);for(const q of cav.slice(3,11))addT(q,TA(.38,.6),TA(5.5,8),.7);
 for(const q of cav.slice(11).sort((p,q)=>Math.hypot(q[0],q[1])-Math.hypot(p[0],p[1])))if(T.length<AST_TN)addT(q,TA(.2,.34),TA(3,4.2),.6);
 // --- macerie: il guscio spaccato in pezzi, spostati verso l'esterno sopra una pozza di liquido ---
 [c,g]=alnCv(RR);AST.rb=c;for(let i=0;i<30;i++){const a=Rs()*TAU,d=Math.sqrt(Rs())*R*.7,r=R*TA(.08,.24);alnEl(g,Math.cos(a)*d,Math.sin(a)*d,r,r*.75,a,i%3?'rgba(52,14,74,.55)':'rgba(24,10,28,.6)')}
 for(let i=0;i<9;i++){let a=Rs()*TAU,x=Math.cos(a)*R*TA(.1,.6),y=Math.sin(a)*R*TA(.1,.6);const P=[[x,y]];for(let k=0;k<9;k++){a+=TA(-.6,.6);x+=Math.cos(a)*R*.05;y+=Math.sin(a)*R*.05;P.push([x,y])}g.strokeStyle='#1c0826';g.lineWidth=9;pl(g,P);g.strokeStyle='#4d1f66';g.lineWidth=6;pl(g,P)}   // tentacoli morti
 const NP=17;for(let i=0;i<NP;i++){const a=i/NP*TAU*2+TA(-.2,.2),d=(i<6?TA(.1,.4):TA(.55,.85))*R,x=Math.cos(a)*d,y=Math.sin(a)*d,r=R*(i<6?TA(.12,.18):TA(.14,.24)),P=[],k=R*TA(.02,.1),ro=TA(-.5,.5);for(let j=0;j<9;j++){const b=j/9*TAU,q=r*TA(.65,1.1);P.push([Math.cos(b)*q,Math.sin(b)*q])}
  const poly=()=>{g.beginPath();P.forEach((p,j)=>g[j?'lineTo':'moveTo'](p[0],p[1]));g.closePath()};g.save();g.translate(x*.96+Math.cos(a)*k,y*.96+Math.sin(a)*k);g.rotate(ro);g.save();g.translate(4,6);poly();g.fillStyle='rgba(0,0,0,.5)';g.fill();g.restore();
  poly();g.fillStyle='#3a322f';g.fill();g.save();g.clip();g.drawImage(AST.c,-RR-x,-RR-y,2*RR,2*RR);g.fillStyle='rgba(12,8,12,.28)';g.fillRect(-r*2,-r*2,4*r,4*r);g.restore();g.strokeStyle='rgba(10,7,9,.9)';g.lineWidth=2;poly();g.stroke();g.strokeStyle='rgba(205,190,190,.25)';g.lineWidth=1;g.beginPath();P.slice(4,7).forEach((p,j)=>g[j?'lineTo':'moveTo'](p[0],p[1]));g.stroke();g.restore()}
 for(let i=0;i<60;i++){const a=Rs()*TAU,d=Math.sqrt(Rs())*R*1.02,r=TA(1.5,6);alnEl(g,Math.cos(a)*d+1.5,Math.sin(a)*d+2,r,r*.8,a,'rgba(0,0,0,.4)');alnEl(g,Math.cos(a)*d,Math.sin(a)*d,r,r*.8,a,['#5a514b','#453d3a','#6f655e'][i%3])}}
// un tentacolo: striscia che si assottiglia, ondeggia, si allunga e si ritira; se il giocatore è vicino si piega verso di lui · lim: con lo scudo carico resta dentro la cupola
function astTent(T,now,pa,pk,lim){const n=11,e=.62+.38*Math.sin(now*T.v*.55+T.p*3),L=T.l*e,X=[T.x],Y=[T.y];let a=T.a+(pa==null?0:ad(pa,T.a)*pk);const w0=T.w*(.8+.2*e);
 for(let i=1;i<=n;i++){const u=i/n;a+=(Math.sin(now*T.v*1.7+T.p-u*4.2)*T.s+T.c*.13*(1+u*1.6)*Math.sin(now*T.v*.4+T.p))*(.35+u);let x=X[i-1]+Math.cos(a)*L/n,y=Y[i-1]+Math.sin(a)*L/n;if(lim){const d=Math.hypot(x,y);if(d>lim){x*=lim/d;y*=lim/d}}X.push(x);Y.push(y)}
 const side=(k,g)=>{const l=[],r=[];for(let i=0;i<=n;i++){const p=Math.max(0,i-1),q=Math.min(n,i+1),dx=X[q]-X[p],dy=Y[q]-Y[p],d=Math.hypot(dx,dy)||1,w=(w0*Math.pow(1-i/n,.8)*(i?1:.72)+.9)*k;l.push(X[i]-dy/d*w,Y[i]+dx/d*w);r.push(X[i]+dy/d*w,Y[i]-dx/d*w)}
  ctx.beginPath();ctx.moveTo(l[0],l[1]);for(let i=1;i<=n;i++)ctx.lineTo(l[2*i],l[2*i+1]);for(let i=n;i>=0;i--)ctx.lineTo(r[2*i],r[2*i+1]);ctx.closePath()};
 ctx.save();ctx.translate(4,6);ctx.fillStyle='rgba(0,0,0,.28)';side(1);ctx.fill();ctx.restore();   // ombra sulla roccia
 const m=Math.min(n,4),G=ctx.createLinearGradient(X[0],Y[0],X[m],Y[m]);G.addColorStop(0,'#0c0312');G.addColorStop(.35,'#2a0d3c');G.addColorStop(1,'#5f2a7c');   // la radice sale dal buio della caverna
 side(1);ctx.fillStyle=G;ctx.strokeStyle='#12041a';ctx.lineWidth=2;ctx.lineJoin='round';ctx.stroke();ctx.fill();
 ctx.lineCap='round';ctx.strokeStyle='rgba(170,98,206,.75)';ctx.lineWidth=w0*.5;ctx.beginPath();for(let i=3;i<n-2;i++)ctx.lineTo(X[i]-w0*.25*(1-i/n),Y[i]-w0*.3*(1-i/n));ctx.stroke();   // dorso in luce
 if(w0>5){ctx.fillStyle='rgba(232,176,255,.8)';ctx.beginPath();for(let i=3;i<n-1;i++){const r=w0*.2*(1-i/n)+.5,x=X[i]+w0*.3*(1-i/n),y=Y[i]+w0*.32*(1-i/n);ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU)}ctx.fill()}   // ventose
 return[X[n],Y[n],e]}
function astBody(t){astMk();const R=AST.R,RR=R*1.12,now=performance.now()/1000,a0=ctx.globalAlpha,sh=shUp(t),pz=k=>.5+.5*Math.sin(now*(1.5+k*.35)+k*2.1),dx=P.x-t.x,dy=P.y-t.y,pd=Math.hypot(dx,dy)*1/US,near=P.hp>0&&pd<R*3.2?Math.atan2(dy,dx):null,pk=near==null?0:.42*smooth(R*3.2,R*1.5,pd);
 ctx.save();ctx.translate(t.x,t.y);
 {const h=R*(1.75+.12*pz(0));ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a0*(.35+.3*pz(0));ctx.drawImage(AST.hz,-h,-h,2*h,2*h);ctx.globalCompositeOperation='source-over'}   // luce viola sul terreno
 ctx.globalAlpha=a0;ctx.drawImage(AST.c,-RR,-RR,RR*2,RR*2);
 ctx.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const p=pz(k);ctx.globalAlpha=a0*(.12+.88*p*p);ctx.drawImage(AST.gl[k],-RR,-RR,RR*2,RR*2)}ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a0;
 {const q=AST.cav[0],b=Math.pow(.5+.5*Math.sin(now*3.1),3),r=q[2]*(.46+.07*b),G=ctx.createRadialGradient(q[0]-r*.3,q[1]-r*.35,r*.1,q[0],q[1],r);G.addColorStop(0,'rgba(255,'+(170+70*b|0)+',255,.95)');G.addColorStop(.3,'rgba('+(170+50*b|0)+',86,235,.92)');G.addColorStop(1,'rgba(48,8,78,.95)');ctx.fillStyle=G;ctx.beginPath();for(let i=0;i<24;i++){const a=i/24*TAU,s=r*(1+.09*Math.sin(a*4+now*1.3)+.05*Math.sin(a*7-now*2));ctx[i?'lineTo':'moveTo'](q[0]+Math.cos(a)*s,q[1]+Math.sin(a)*s)}ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(20,4,30,.9)';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='rgba(255,190,255,'+(.25+.5*b)+')';ctx.lineWidth=1.4;ctx.beginPath();for(let i=0;i<6;i++){const a=i*1.05+.4;ctx.moveTo(q[0]+Math.cos(a)*r*.15,q[1]+Math.sin(a)*r*.15);ctx.quadraticCurveTo(q[0]+Math.cos(a+.5)*r*.55,q[1]+Math.sin(a+.5)*r*.55,q[0]+Math.cos(a+.2)*r*.92,q[1]+Math.sin(a+.2)*r*.92)}ctx.stroke()}   // nucleo vivo nella caverna più grande: batte
 // ciglia attorno alle caverne medie: un solo tratto per tutte
 ctx.lineCap='round';for(const[c,w]of[['#1d0828',3.2],['#8d47b4',1.5]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();for(let i=3;i<11;i++){const q=AST.cav[i];for(let k=0;k<9;k++){const a=k/9*TAU+q[3],s=a+.5*Math.sin(now*2.2+k*1.7+i),r0=q[2]*.95,r1=q[2]*(1.28+.1*Math.sin(now*1.6+k));ctx.moveTo(q[0]+Math.cos(a)*r0,q[1]+Math.sin(a)*r0);ctx.quadraticCurveTo(q[0]+Math.cos(a)*r1,q[1]+Math.sin(a)*r1,q[0]+Math.cos(s)*r1*1.12,q[1]+Math.sin(s)*r1*1.12)}}ctx.stroke()}
 const tp=[];for(const T of AST.tn){const e=astTent(T,now,near,pk,sh?RR*1.06*.95:0);tp.push(e)}
 ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(220,150,255,.9)';for(let i=0;i<tp.length;i++){const e=tp[i],r=AST.tn[i].w*.42+1,z=r*4;ctx.globalAlpha=a0*(.35+.4*pz(AST.tn[i].k));ctx.drawImage(duskGl(AST_GLOW),e[0]-z,e[1]-z,2*z,2*z);ctx.globalAlpha=a0;ctx.beginPath();ctx.arc(e[0],e[1],r*.6,0,TAU);ctx.fill()}   // punte luminose
 for(let i=0;i<20;i++){const q=AST.cav[i%11],u=(now*(.09+.013*(i%5))+i*.137)%1,a=Math.atan2(q[1],q[0])+Math.sin(i*2.4+now*.5)*.8,d=u*R*.62,s=1.1+1.5*Math.sin(u*Math.PI);ctx.globalAlpha=a0*Math.sin(u*Math.PI)*.8;ctx.beginPath();ctx.arc(q[0]+Math.cos(a)*d,q[1]+Math.sin(a)*d,s,0,TAU);ctx.fill()}   // spore che escono dai buchi
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a0;
 if(sh)shieldDome(ctx,R*1.12*1.06,R*1.12*1.06,t.sg>0?1:SHIELD_A,5,2,0);ctx.restore()}   // scudi carichi: cupola grande quanto la roccia, sopra il disegno
// ===== macchie di liquido alieno a terra: FIFO di ALN_GOO_MAX, una immagine pronta per tipo (3 varianti) =====
const ALN_GOO=[],ALN_GOO_S=[];
function alnGoo(u){if(u.k===UK_AST)return;ALN_GOO.push({x:u.x,y:u.y,i:u.k-UK_ALN,v:Math.random()*3|0,a:Math.random()*TAU,r:UT[u.k].r*1.7*alnVar(u).s});if(ALN_GOO.length>ALN_GOO_MAX)ALN_GOO.shift()}
function alnGooSpr(i,v){const key=i*3+v;if(ALN_GOO_S[key])return ALN_GOO_S[key];const[c,g]=alnCv(32),R=rng(911+key*31),col=ALN_COL[i];
 g.globalAlpha=.42;g.fillStyle=col[0];for(let k=0;k<9;k++){const a=R()*TAU,d=k?R()*18:0,r=k?3+R()*6:11;g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,r,0,TAU);g.fill()}
 g.fillStyle=col[1];g.globalAlpha=.35;for(let k=0;k<6;k++){const a=R()*TAU,d=R()*14;g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,1+R()*2.5,0,TAU);g.fill()}
 g.globalAlpha=1;g.globalCompositeOperation='source-atop';g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-32,-32,64,64);return ALN_GOO_S[key]=c}
function alnGooDraw(){if(!ALN_GOO.length)return;const VW=W/zoom,VH=H/zoom;
 for(const s of ALN_GOO){const z=s.r;if(s.x+z<camX||s.x-z>camX+VW||s.y+z<camY||s.y-z>camY+VH)continue;ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a);ctx.drawImage(alnGooSpr(s.i,s.v),-z,-z,z*2,z*2);ctx.restore()}}
// colpo dell'alieno in mischia (sl.al = tipo): tre graffi / morso del colore del tipo davanti al corpo, al posto della lama
function alnSlashDraw(sl,o){const u=sl.t/sl.life,R=MELEE_R*(sl.sc||1),c=sl.al===UK_AST?'#fff':ALN_COL[sl.al-UK_ALN],k=sl.al-UK_ALN;
 ctx.save();ctx.translate(o.x,o.y);ctx.rotate(sl.a);ctx.globalAlpha=Math.max(0,1-u)*.95;ctx.lineCap='round';
 if(k===2||k===0){ctx.strokeStyle=c[0];ctx.lineWidth=R*.08;const gp=R*.26*(1-u)+R*.04;   // morso: due mascelle che si chiudono, con i denti
  for(let s=-1;s<=1;s+=2){const cy=s*gp,a0=s<0?Math.PI*1.15:Math.PI*.15,a1=s<0?Math.PI*1.85:Math.PI*.85;ctx.beginPath();ctx.arc(R*.72,cy,R*.26,a0,a1);ctx.stroke();
   ctx.strokeStyle=c[1];ctx.lineWidth=R*.03;ctx.beginPath();for(let t=1;t<5;t++){const a=a0+(a1-a0)*t/5,x=R*.72+Math.cos(a)*R*.26,y=cy+Math.sin(a)*R*.26;ctx.moveTo(x,y);ctx.lineTo(x+(R*.72-x)*.3,y+(cy-y)*.3)}ctx.stroke();ctx.strokeStyle=c[0];ctx.lineWidth=R*.08}}
 else{ctx.strokeStyle=c[0];ctx.lineWidth=R*.07;   // graffi: tre falciate curve che scorrono
  for(let j=-1;j<=1;j++){const o2=j*R*.16,a0=-.9+u*.5,a1=.9*u+.1;ctx.beginPath();ctx.arc(R*.15,o2,R*.78,a0,a1);ctx.stroke()}
  ctx.strokeStyle=c[1];ctx.lineWidth=R*.025;ctx.beginPath();ctx.arc(R*.15,0,R*.78,-.9+u*.5,.9*u+.1);ctx.stroke()}
 ctx.restore()}
// colpi a bolla (sputo acido, bolla di plasma): immagine pronta con bagliore, scia corta
const BLOB_S={};
function blobSpr(k){if(BLOB_S[k])return BLOB_S[k];const[c,g]=alnCv(16),ac=k==='acid',G1=g.createRadialGradient(0,0,0,0,0,16);
 G1.addColorStop(0,ac?'rgba(240,255,190,1)':'rgba(255,255,255,1)');G1.addColorStop(.3,ac?'rgba(110,255,90,.95)':'rgba(220,140,255,.95)');G1.addColorStop(.6,ac?'rgba(60,200,40,.45)':'rgba(176,77,255,.45)');G1.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=G1;g.beginPath();g.arc(0,0,16,0,TAU);g.fill();return BLOB_S[k]=c}
function blobDraw(b,s){const W0=WEAPONS[b.w],ac=W0.blob==='acid',r=(ac?9:14)*s,sp=Math.hypot(b.vx,b.vy)||1,k=Math.min(.05,b.l0-b.life);
 if(k>0){ctx.strokeStyle=ac?'rgba(93,255,106,.5)':'rgba(196,107,255,.5)';ctx.lineWidth=r*.9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(b.x-b.vx*k,b.y-b.vy*k);ctx.lineTo(b.x,b.y);ctx.stroke()}
 const w=r*(1+.12*Math.sin(performance.now()*.03+b.x));ctx.drawImage(blobSpr(W0.blob),b.x-w*1.6,b.y-w*1.6,w*3.2,w*3.2)}
