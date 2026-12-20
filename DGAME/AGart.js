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
function qpath(g,q,k){g.beginPath();
 if(q.k=='r')g.rect(q.x-q.a+k,q.y-q.b+k,Math.max(1,2*(q.a-k)),Math.max(1,2*(q.b-k)));
 else if(q.k=='c')g.arc(q.x,q.y,Math.max(1,q.a-k),0,TAU);
 else if(q.k=='p'){const r=Math.max(1,q.a-k);for(let i=0;i<q.n;i++){const a=i*TAU/q.n;g.lineTo(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r)}g.closePath()}
 else{const V=k&&q.k=='g'?qInset(q,k):q.vs;for(const v of V)g.lineTo(v[0],v[1]);g.closePath()}}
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
function drawTreeRaw(c,o,f){const cl=treeCols(o.tn,f),r=o.r,cc=(x,y,rr)=>{c.beginPath();c.arc(x,y,rr,0,TAU);c.fill()};
 c.fillStyle='rgba(0,0,0,.22)';cc(o.x+r*.35,o.y+r*.45,r);c.fillStyle=cl.base;cc(o.x,o.y,r);
 let k=(o.id+1)*2654435761>>>0;
 for(let i=0;i<5;i++){k=(k*1664525+1013904223)>>>0;const a=k/4294967296*TAU;k=(k*1664525+1013904223)>>>0;const d=k/4294967296*r*.5,br=r*(.28+(k&255)/255*.14);
  c.fillStyle=cl.tuft[i];cc(o.x+Math.cos(a)*d-r*.04,o.y+Math.sin(a)*d-r*.04,br)}
 c.fillStyle=cl.hi;cc(o.x-r*.28,o.y-r*.3,r*.2)}
// immagine in cache: margine per l'ombra (in basso a destra) e per le fronde delle palme; risoluzione più alta con la qualità alta
function treeSprite(kd,tn,fq,vr){const ex=typeof thExt==='function'&&M?thExt():'',dk=duskDraw(),key=kd+'|'+tn+'|'+fq+'|'+vr+'|'+ex+(dk?'|c':'');let s=TREE_SP.get(key);if(s)return s;   // ex: tema esterno (cristalli di Nettuno, alghe e coralli del fondale: XTREE in AGmapX.js)
 const q=G.q>=2?3:2,M0=TREE_R*1.5,side=Math.ceil(M0*2*q),cv=document.createElement('canvas');cv.width=cv.height=side;const c=cv.getContext('2d');c.scale(q,q);
 const o={x:M0,y:M0,r:TREE_R,tn,kd,id:vr*7919+tn*31};if(ex&&typeof XTREE!=='undefined'&&XTREE[ex])XTREE[ex](c,o,fq);   // cristalli, alghe e coralli: il danno lo disegnano da sé (meno punte)
 else{if(kd&&typeof natTree==='function')natTree(o,fq,1,c);else drawTreeRaw(c,o,fq);if(fq<1)treeBites(c,o,fq)}   // alberi: perdono pezzi di chioma col danno
 if(dk)duskTint(cv);
 s={cv,o:M0,w:M0*2};TREE_SP.set(key,s);return s}
// albero danneggiato: perde pezzi di chioma man mano che si accumula il danno (come i cristalli di Nettuno perdono punte) e sotto si vedono i rami spogli.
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
function drawRock(o,lod){if(o.nd&&typeof NAT_DRAW!=='undefined'&&NAT_DRAW[o.nd]){NAT_DRAW[o.nd](o,lod);return}   // tronchi, torrette, menhir, colonne, ruderi, relitti, totem (AGnature.js)
 const q=o.pr[0],v=q.vs,dk=duskDraw(),F=dk?duskRock(o):o.fc;
 ctx.save();ctx.translate(o.x,o.y);
 ctx.save();ctx.translate(6,8);ctx.fillStyle='rgba(0,0,0,.3)';qpath(ctx,q,0);ctx.fill();ctx.restore();
 if(lod<1){ctx.fillStyle=dk?F[0]:o.tc||`rgb(${o.tone},${o.tone},${o.tone})`;qpath(ctx,q,0);ctx.fill()}   // o.tc: colore del tema (rockTint della tabella, gKitRules in AGgen.js)
 else{for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];ctx.fillStyle=F[i];ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.closePath();ctx.fill()}
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=1.5;ctx.lineJoin='miter';qpath(ctx,q,0);ctx.stroke()}
 ctx.restore()}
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
  if(lod>=1){ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=1.5;ctx.beginPath();for(let x=-hw+14;x<hw;x+=22){ctx.moveTo(x,-hh+2);ctx.lineTo(x,hh-2)}ctx.stroke()}
  if(f<.95)crack(o,f,hw*.5,hh);ctx.restore();return}
 ctx.lineJoin='round';ctx.strokeStyle='#000';ctx.lineWidth=4;
 if(o.shape=='cx'){for(const q of o.pr){qpath(ctx,q,0);ctx.stroke();ctx.fillStyle=pal[0];ctx.fill();ctx.fillStyle=pal[1];qpath(ctx,q,4);ctx.fill()}}   // edificio complesso: ogni forma col suo contorno (sembrano corpi di altezze diverse)
 else{for(const q of o.pr){qpath(ctx,q,0);ctx.stroke()}
 ctx.fillStyle=pal[0];for(const q of o.pr){qpath(ctx,q,0);ctx.fill()}
 ctx.fillStyle=pal[1];for(const q of o.pr){qpath(ctx,q,4);ctx.fill()}}
 if(lod>=1&&o.rf&&o.pr[0].k=='r')roof(o.pr[0],o.rf);
 if(lod>=1)bldDetail(o);
 if(lod>=1&&o.dec)for(let i=0;i<2;i++){const an=o.an[i];ctx.save();ctx.translate(an[0],an[1]);
  if([1,4,5,6,7,9,10].includes(o.dec[i])){const sc=clamp(Math.min(an[2],an[3])/14,.5,2.2);ctx.scale(sc,sc)}DECO(ctx,o.dec[i],an[2],an[3]);ctx.restore()}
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
function duskReset(){for(const s of DSB.L.values())s.cv.width=0;DSB.L=new Map();DSB.px=0}
// mette in ombra un'immagine con trasparenze (alberi), punto per punto: le parti semitrasparenti (ombre) restano scure
function duskTint(cv,k){const K=duskRel(k||[.42,.5,.66],.97);const w=cv.width,h=cv.height,t=document.createElement('canvas');t.width=w;t.height=h;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(cv,0,0);const I=g.getImageData(0,0,w,h),D=I.data;
 for(let i=0;i<D.length;i+=4){if(!D[i+3])continue;const m=(D[i]+D[i+1]+D[i+2])/3;D[i]=(D[i]*.62+m*.38)*K[0];D[i+1]=(D[i+1]*.62+m*.38)*K[1];D[i+2]=(D[i+2]*.62+m*.38)*K[2]}
 g.putImageData(I,0,0);const c=cv.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='copy';c.drawImage(t,0,0);c.restore()}
// colori di una roccia in ombra (calcolati una volta)
const duskCol=c=>{const q=cRGB(c),m=(q[0]+q[1]+q[2])/3,K=duskRel([.36,.43,.56],.9);return rgbs(q.map((v,i)=>Math.min(255,(v*.6+m*.4)*K[i])))};
// oggetto disegnato in un'immagine (arredi degli interni e dei pianeti): velo scuro nel colore dell'ambiente, solo dove c'è disegno · costa una sola passata, alla creazione
function duskShade(g,s){const a=DSKC.in?.34:.48,v=DSK_AMB.map(x=>Math.round(x*.22));g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba('+v+','+a+')';g.fillRect(0,0,s.width,s.height);g.restore()}
const duskRock=o=>o._df||(o._df=o.fc.map(duskCol));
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
 l.width=t.width=0;return{cv,x:x0,y:y0,w,h,rot,px:cv.width*cv.height,fr:DSB.fr}}
function duskGet(o,force){let s=DSB.L.get(o);if(s){if(s.fr!==DSB.fr){s.fr=DSB.fr;DSB.L.delete(o);DSB.L.set(o,s)}return s}
 if(!force&&DSB.n>0)return null;DSB.n++;s=duskMake(o);DSB.L.set(o,s);DSB.px+=s.px;   // al massimo un'immagine nuova per fotogramma
 const mx=DSB.max[clamp(G.q,0,2)];for(const[k,v]of DSB.L){if(DSB.px<=mx||v.fr>=DSB.fr-1)break;DSB.L.delete(k);DSB.px-=v.px;v.cv.width=0}return s}
// caricamento: gli edifici più vicini alla partenza, finché c'è memoria
async function duskPreload(x,y){if(!duskOn())return;const A=M.obs.filter(o=>!o.dead&&duskFix(o)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)),mx=DSB.max[clamp(G.q,0,2)]*.85;let n=0;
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
function duskVeil(o){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);ctx.fillStyle=DSKC.vc||(DSKC.vc='rgba('+duskRel([12,18,36]).map(Math.round)+',.5)');ctx.beginPath();for(const q of o.pr)duskSub(ctx,q);ctx.fill();if(o.sp){ctx.strokeStyle='#ffc078';ctx.lineWidth=2;ctx.lineCap='butt';ctx.stroke(duskDots(o))}if(o.shape==='cruiser')cruiserSparks(ctx,o.w/2,o.h/2,performance.now());ctx.restore()}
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
 if(o.ty=='rock'){drawRock(o,lod);if(o.nd&&duskDraw())duskVeil(o);return}
 const dk=duskDraw(),s=dk&&duskFix(o)?duskGet(o):null;
 if(!s){if(o.sp)drawSpecial(o,f,lod);else drawBld(o,f,lod);if(dk&&o.shape!=='holo')duskVeil(o);return}   // il proiettore resta acceso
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
  ctx.scale(Math.max(.12,Math.abs(Math.cos(u*.6))),1);   // tutte le figure ruotano su se stesse
  const im=holoImg(o.hk|0,col);ctx.drawImage(im,-HOLO_R,-HOLO_R,HOLO_R*2,HOLO_R*2);ctx.restore()}}
function drawSpecial(o,f,lod){const c=ctx,t=o.shape,hw=o.w/2,hh=o.h/2,v=o.v|0;c.save();c.translate(o.x,o.y);c.rotate(o.a);
 if(t=='holo'){if(!OBS_CLN){c.save();c.translate(4,6);c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.arc(0,0,15,0,TAU);c.fill();c.restore()}holoBase(c,o);if(f<.95)crack(o,f,hw*.7,hh*.7);c.restore();return}   // proiettore di ologrammi
 const big=t=='crane'||t=='plat'||t=='ship'||t=='carrier';if(!OBS_CLN){c.save();c.translate(big?8:5,big?12:7);c.fillStyle='rgba(0,0,0,.3)';for(const q of o.pr){qpath(c,q,0);c.fill()}c.restore()}
 c.lineJoin='round';
 if(t=='cont'){const nx=Math.max(1,Math.round(o.w/56)),ny=Math.max(1,Math.round(o.h/24)),cw=o.w/nx,ch=o.h/ny;
  if(lod<1){c.fillStyle=CONT_COL[o.cc[0]%CONT_COL.length];c.fillRect(-hw,-hh,o.w,o.h)}
  else{for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){c.fillStyle=CONT_COL[o.cc[j*nx+i]%CONT_COL.length];c.fillRect(-hw+i*cw+1,-hh+j*ch+1,cw-2,ch-2)}
   c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1.2;c.beginPath();for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=-hw+i*cw,y=-hh+j*ch;for(const k of[.3,.5,.7]){c.moveTo(x+2,y+ch*k);c.lineTo(x+cw-2,y+ch*k)}}c.stroke()}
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
  for(const q of o.pr){const r=q.a;c.fillStyle='#000';c.beginPath();c.arc(q.x,q.y,r+2,0,TAU);c.fill();c.fillStyle=cols[0];c.beginPath();c.arc(q.x,q.y,r,0,TAU);c.fill();
   c.fillStyle=cols[1];c.beginPath();c.arc(q.x-r*.06,q.y-r*.06,r*.84,0,TAU);c.fill();
   if(lod>=1){c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1.5;c.beginPath();if(t=='stack'){for(const k of[.62,.32]){c.moveTo(q.x+r*k,q.y);c.arc(q.x,q.y,r*k,0,TAU)}}else{for(let i=0;i<6;i++){const a=i*TAU/6+.3;c.moveTo(q.x+Math.cos(a)*r*.25,q.y+Math.sin(a)*r*.25);c.lineTo(q.x+Math.cos(a)*r*.82,q.y+Math.sin(a)*r*.82)}}c.stroke()}
   if(t=='tank'&&o.ct){
    // solo torri di raffreddamento della centrale
    c.fillStyle='#0c0e10';c.beginPath();c.arc(q.x,q.y,r*.38,0,TAU);c.fill();
    c.fillStyle='#1a1e22';c.beginPath();c.arc(q.x,q.y,r*.22,0,TAU);c.fill();
    c.strokeStyle=cols[2];c.lineWidth=2;c.beginPath();c.moveTo(q.x+r*.2,q.y+r*.2);c.lineTo(q.x+r*.82,q.y+r*.5);c.stroke();
   }else{
    c.fillStyle=cols[2];c.beginPath();c.arc(q.x-r*.22,q.y-r*.22,r*.22,0,TAU);c.fill();
    if(t=='tank'){c.strokeStyle=cols[2];c.lineWidth=2;c.beginPath();c.moveTo(q.x+r*.2,q.y+r*.2);c.lineTo(q.x+r*.82,q.y+r*.5);c.stroke()}
   }}}
 else if(t=='crane'){const L=o.w+70;
  for(const q of o.pr){c.fillStyle='#000';c.fillRect(q.x-q.a-2,q.y-q.b-2,q.a*2+4,q.b*2+4);c.fillStyle='#46505a';c.fillRect(q.x-q.a,q.y-q.b,q.a*2,q.b*2);c.fillStyle='#e6b422';c.fillRect(q.x-q.a*.55,q.y-q.b*.55,q.a*1.1,q.b*1.1)}
  c.fillStyle='#000';c.fillRect(-L/2-2,-8,L+4,16);c.fillStyle='#e6b422';c.fillRect(-L/2,-6,L,12);
  if(lod>=1){c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=1.4;c.beginPath();for(let x=-L/2+6;x<L/2-4;x+=12){c.moveTo(x,-6);c.lineTo(x+6,6)}c.stroke()}
  const tx=((o.id*37)%100/100-.5)*o.w*.6;c.fillStyle='#c0392b';c.fillRect(tx-9,-11,18,22);c.fillStyle='#fff';c.fillRect(tx-3,-3,6,6)}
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
 else if(t=='ship'){const vs=o.pr[0].vs,AC=o.aiS?(G.aiCi!=null?COLS[G.aiCi][0]:'#7a2d27'):null,   // nave nemica: colore dell'AI
   hull=AC?shade(AC,-.35):['#2f3c48','#7a2d27','#5a6670'][v%3],deck=AC?shade(AC,-.1):['#4c5b69','#a45a3a','#7f8c96'][v%3];
  c.beginPath();vs.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle='#000';c.fill();c.lineWidth=5;c.strokeStyle='#000';c.stroke();c.fillStyle=hull;c.fill();
  c.beginPath();vs.forEach((p,i)=>i?c.lineTo(p[0]*.9,p[1]*.72):c.moveTo(p[0]*.9,p[1]*.72));c.closePath();c.fillStyle=deck;c.fill();
  const a=hw*.9,b=hh*.7;
  if(v==0){for(let i=0;i<7;i++)for(let j=-1;j<=1;j+=2){c.fillStyle=CONT_COL[(o.id+i*3+j+9)%CONT_COL.length];c.fillRect(-a*.55+i*a*.17,j<0?-b*.84:b*.08,a*.15,b*.74)}}
  else if(v==1){c.fillStyle='#2b3138';for(let i=0;i<5;i++){c.beginPath();c.arc(-a*.4+i*a*.2,0,b*.34,0,TAU);c.fill()}c.strokeStyle='#d0d6da';c.lineWidth=2;c.beginPath();c.moveTo(-a*.5,0);c.lineTo(a*.5,0);c.stroke()}
  else{const su=o.suU&&!o.suU.dead?o.suU:null;c.fillStyle='#38424a';   // torrette: ferme in avanti finché la nave non combatte, poi seguono l'unità (thr3 razzi, thr mitraglia)
   for(let i=0;i<2;i++){const x=i?.5:.1,ta=su?(i?su.thr:su.thr3):null;c.save();c.translate(a*x,0);c.beginPath();c.arc(0,0,b*.42,0,TAU);c.fill();if(ta!=null)c.rotate(ta-o.a);c.fillRect(0,-3,b*1.1,6);c.restore()}c.strokeStyle='#cfd8dc';c.lineWidth=2;c.beginPath();c.arc(-a*.35,0,b*.5,0,TAU);c.stroke()}
  c.fillStyle='#e8e4dc';c.fillRect(-hw*.9,-b*.5,a*.3,b);c.fillStyle='#3a6a8a';c.fillRect(-hw*.9+2,-b*.35,5,b*.7);c.fillStyle='#c0392b';c.beginPath();c.arc(-hw*.62,0,b*.22,0,TAU);c.fill()}
 
 else if(t=='carrier'){
  // FIX: 'now' e i colori hullBase/hullLight/armorOrange erano usati nel blocco ma erano
  // dichiarati solo dentro 'cruiser' (scope locale diverso): in 'use strict' → ReferenceError.
  const now=performance.now();
  // ===== 1. scafo: bordo nero + riempimento scuro con tonalità in base a v =====
  const vs=o.pr[0].vs,hullTone=['#2e3842','#333b46','#2a3a4a'][v%3];
  const hullBase=hullTone,hullLight='#48586e',armorOrange='#ba5d23';
  c.beginPath();vs.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();
  c.lineWidth=6;c.strokeStyle='#000';c.stroke();
  c.fillStyle=hullTone;c.fill();

  // ===== 2. ponte di volo (scala 0.9) =====
  const ds=0.9;
  c.beginPath();vs.forEach((p,i)=>i?c.lineTo(p[0]*ds,p[1]*ds):c.moveTo(p[0]*ds,p[1]*ds));c.closePath();
  c.fillStyle='#4a5460';c.fill();

  // bordo di sicurezza rosso/bianco (raddoppiato)
  c.save();c.setLineDash([12,12]);c.strokeStyle='#c0392b';c.lineWidth=3.6;
  c.beginPath();vs.forEach((p,i)=>i?c.lineTo(p[0]*ds*.94,p[1]*ds*.94):c.moveTo(p[0]*ds*.94,p[1]*ds*.94));c.closePath();c.stroke();c.restore();

  const a=hw*ds,b=hh*ds;
  const DK=2;   // fattore di ingrandimento dei dettagli del ponte (esclusa l'isola, sezione 7)

  // (Pista di atterraggio spostata a fine blocco, estesa e sopra ogni altro dettaglio)

  // ===== 4. PISTA LATERALE DI DECOLLO (port side, angolata) =====
  c.save();
  c.beginPath();c.moveTo(-a*.65,-b*.55);c.lineTo(a*.5,-b*.42);c.lineTo(a*.5,-b*.2);c.lineTo(-a*.65,-b*.33);c.closePath();
  c.fillStyle='#3a444f';c.fill();
  c.strokeStyle='#8899aa';c.lineWidth=1.6*DK;c.stroke();
  c.setLineDash([14*DK,10*DK]);c.strokeStyle='rgba(232,213,138,.75)';c.lineWidth=2.4*DK;
  c.beginPath();c.moveTo(-a*.65,-b*.44);c.lineTo(a*.5,-b*.31);c.stroke();c.setLineDash([]);
  // luci bordo pista (verdi = decollo)
  for(let t=0;t<=1;t+=.06){
    const ux=-a*.65+(a*1.15)*t, uyP=-b*.55+(b*.13)*t, uyS=-b*.33+(b*.13)*t;
    c.fillStyle='#66ff66';circle(ux,uyP,1.6*DK);circle(ux,uyS,1.6*DK);
  }
  c.restore();

  // ===== 5. "H" DI ATTERRAGGIO (3) con luci angolari =====
  const drawH=(hx,hy,size)=>{
    const dc=1.3*size;
    c.setLineDash([5*DK,4*DK]);c.strokeStyle='rgba(255,210,63,.7)';c.lineWidth=1.5*DK;
    c.beginPath();c.arc(hx,hy,dc,0,TAU);c.stroke();c.setLineDash([]);
    c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=3*DK;c.lineCap='round';
    c.beginPath();
    c.moveTo(hx-size,hy-size*.75);c.lineTo(hx-size,hy+size*.75);
    c.moveTo(hx+size,hy-size*.75);c.lineTo(hx+size,hy+size*.75);
    c.moveTo(hx-size,hy);c.lineTo(hx+size,hy);
    c.stroke();
    const lp=.5+.5*Math.sin(now/200);
    c.fillStyle=`rgba(255,210,63,${.5+.5*lp})`;
    for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]])circle(hx+sx*dc*.88,hy+sy*dc*.88,1.6*DK);
  };
  drawH(a*.35, b*.45, 7*DK);   // H1: prua-starboard
  drawH(-a*.85, b*.4, 7*DK);   // H2: poppa-starboard (fantail)
  drawH(a*.62, -b*.4, 6*DK);   // H3: prua-port, oltre la pista di decollo

  // ===== 6. FILA DI 6 MINI-DROPSHIP (starboard-aft, angolate) =====
  const drawMiniDrop=(dx,dy,ang,sc)=>{
    c.save();c.translate(dx,dy);c.rotate(ang);c.scale(sc,sc);
    c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(0,2,7,10,0,0,TAU);c.fill();
    c.fillStyle='#2c3238';c.strokeStyle='#1a1e22';c.lineWidth=1;
    c.beginPath();
    c.moveTo(-2,-2);c.lineTo(-11,-4);c.lineTo(-14,2);c.lineTo(-1,7);c.closePath();
    c.moveTo(2,-2);c.lineTo(11,-4);c.lineTo(14,2);c.lineTo(1,7);c.closePath();
    c.fill();c.stroke();
    c.fillStyle='#3a4046';
    c.beginPath();c.moveTo(0,-13);c.lineTo(6,-4);c.lineTo(3,12);c.lineTo(-3,12);c.lineTo(-6,-4);c.closePath();
    c.fill();c.stroke();
    c.fillStyle='#88ccff';circle(0,-7,1.8);
    c.fillStyle='#ff2222';circle(-2,-10,.8);circle(2,-10,.8);
    c.fillStyle='#15181b';c.fillRect(-8,-3,2,4);c.fillRect(6,-3,2,4);
    c.restore();
  };
  const dropY=b*.38,dropStart=-a*.92,dropEnd=a*.02,dropN=6;
  if(!o.suU)for(let i=0;i<dropN;i++)drawMiniDrop(dropStart+(dropEnd-dropStart)*i/(dropN-1),dropY,-Math.PI*.35,DK*0.7);
  // segnaletica di parcheggio
  c.save();c.setLineDash([4*DK,4*DK]);c.strokeStyle='rgba(232,213,138,.4)';c.lineWidth=1.2*DK;
  c.beginPath();c.moveTo(dropStart-5*DK,dropY+7*DK);c.lineTo(dropEnd+5*DK,dropY+7*DK);c.stroke();c.restore();

  // ===== 7. ASCENSORE (1) =====
  {const ex=a*.5,ey=-b*.75;
   c.fillStyle='#252e38';c.strokeStyle='#5a6a7a';c.lineWidth=2*DK;
   c.fillRect(ex-12*DK,ey-7*DK,24*DK,14*DK);c.strokeRect(ex-12*DK,ey-7*DK,24*DK,14*DK);
   c.beginPath();c.moveTo(ex-12*DK,ey-7*DK);c.lineTo(ex+12*DK,ey+7*DK);c.stroke();
   c.fillStyle=Math.sin(now/180+ex)>0?'#ffcc44':'#996600';
   circle(ex-12*DK,ey-7*DK,1.2*DK);circle(ex+12*DK,ey+7*DK,1.2*DK)}

  // ===== 8. GRU LOGISTICA DIETRO LA TORRE DI CONTROLLO =====
  c.save();c.translate(-a*.22,b*.62);
  c.fillStyle='#3a4048';c.fillRect(-3*DK,-16*DK,6*DK,32*DK);
  c.strokeStyle='#111';c.lineWidth=1.5*DK;c.strokeRect(-3*DK,-16*DK,6*DK,32*DK);
  c.fillStyle='#e6b422';c.fillRect(-16*DK,-20*DK,32*DK,7*DK);
  c.strokeStyle='#111';c.lineWidth=1.5*DK;c.strokeRect(-16*DK,-20*DK,32*DK,7*DK);
  c.fillStyle='#111';c.beginPath();c.arc(0,-16*DK,2.5*DK,0,TAU);c.fill();
  c.strokeStyle='#666';c.lineWidth=1.2*DK;c.beginPath();c.moveTo(12*DK,-13*DK);c.lineTo(12*DK,0);c.stroke();
  c.fillStyle='#222';c.fillRect(10*DK,-2*DK,4*DK,4*DK);
  c.fillStyle=Math.sin(now/150)>.2?'#ff4444':'#661111';circle(12*DK,3*DK,1.5*DK);
  c.restore();

  // ===== 9. ISOLA / TORRE DI CONTROLLO con luci nav =====
  c.fillStyle='#19202a';c.fillRect(-hw*.18,-hh*.13,54,hh*.26);
  c.strokeStyle='#424f60';c.lineWidth=1.5;c.strokeRect(-hw*.18,-hh*.13,54,hh*.26);
  c.fillStyle=hullLight;c.fillRect(-hw*.15,-hh*.08,44,hh*.16);
  c.fillStyle='#00f0ff';c.fillRect(-hw*.12,-hh*.05,7,hh*.1);
  c.fillStyle='#ff2222';circle(-hw*.17,-hh*.13-3,2.2*DK);
  c.fillStyle='#22ff44';circle(-hw*.17,hh*.13+3,2.2*DK);
  c.fillStyle=Math.sin(now/300)>.3?'#ffffff':'#88aaff';circle(-hw*.04,-hh*.13-3,1.8*DK);
  c.fillStyle='#d2d8e0';circle(-hw*.03,0,5.5);c.strokeStyle='#111';c.lineWidth=1;c.stroke();
  c.strokeStyle='#ff2222';c.lineWidth=2;circle(-hw*.14,0,2.5);

  // ===== 10. PRUA A MARTELLO + CANNONE + LUCI NAV =====
  // I lati della prua seguono il profilo del ponte di volo (paralleli, interni):
  // niente punte che sporgono oltre lo scafo. I vertici esterni sono allineati ai
  // vertici P2/P3/P4/P5 del poligono 'carrier' (leggermente indentati per stare dentro).
  c.fillStyle=hullBase;c.beginPath();
  c.moveTo(hw*.34,-hh*.72);       // attacco port con il corpo centrale
  c.lineTo(hw*.70,-hh*.66);       // P2 del ponte (smusso port), parallelo allo scafo
  c.lineTo(hw*.85,-hh*.30);       // P3 del ponte (fronte port), parallelo allo scafo
  c.lineTo(hw*.82,0);             // punta di prua (dentro il fronte piatto del ponte)
  c.lineTo(hw*.85,hh*.30);        // P4 del ponte (fronte starboard)
  c.lineTo(hw*.70,hh*.66);        // P5 del ponte (smusso starboard)
  c.lineTo(hw*.34,hh*.72);        // attacco starboard con il corpo centrale
  c.closePath();c.fill();
  c.strokeStyle='#111';c.lineWidth=2;c.stroke();
  // Piastre corazzate superiori (accreditate sui nuovi bordi, senza sbordare)
  c.fillStyle=hullLight;c.fillRect(hw*.40,-hh*.55,hw*.28,22);c.fillRect(hw*.40,hh*.55-22,hw*.28,22);
  c.strokeStyle='#222';c.lineWidth=1;c.strokeRect(hw*.40,-hh*.55,hw*.28,22);c.strokeRect(hw*.40,hh*.55-22,hw*.28,22);
  c.fillStyle=armorOrange;c.fillRect(hw*.44,-hh*.55,8,22);c.fillRect(hw*.44,hh*.55-22,8,22);
  c.fillStyle='#0c1015';c.beginPath();c.arc(hw*.68,0,28,-Math.PI/2,Math.PI/2);c.closePath();c.fill();c.stroke();
  c.strokeStyle='#38bdf8';c.lineWidth=2;c.beginPath();c.arc(hw*.68,0,20,-Math.PI/2,Math.PI/2);c.stroke();
  c.fillStyle='#ff6600';circle(hw*.64,0,9);c.fillStyle='#ffea00';circle(hw*.64,0,4.5);
  c.fillStyle='#ff2222';c.beginPath();c.arc(a*.88,-b*.28,3*DK,0,TAU);c.fill();c.strokeStyle='#000';c.lineWidth=1*DK;c.stroke();
  c.fillStyle='#22ff44';c.beginPath();c.arc(a*.88,b*.28,3*DK,0,TAU);c.fill();c.strokeStyle='#000';c.lineWidth=1*DK;c.stroke();

  // ===== 11. CIWS IN MINIATURA (4, sbordanti dai bordi del ponte) =====
  const drawCIWS=(cx,cy,outAng)=>{
    c.save();c.translate(cx,cy);c.rotate(outAng);
    c.fillStyle='#0e1218';c.beginPath();c.arc(0,0,7*DK,0,TAU);c.fill();
    c.fillStyle='#2a3540';c.beginPath();c.arc(0,0,5.5*DK,0,TAU);c.fill();
    c.strokeStyle='#556677';c.lineWidth=1.5*DK;c.stroke();
    c.fillStyle='#1a222c';circle(0,0,3.5*DK);c.strokeStyle='#556677';c.lineWidth=1*DK;c.stroke();
    c.fillStyle='#111';
    c.fillRect(2*DK,-1.8*DK,10*DK,1.4*DK);c.fillRect(2*DK,0.4*DK,10*DK,1.4*DK);
    c.strokeStyle='#666';c.lineWidth=.6*DK;
    c.strokeRect(2*DK,-1.8*DK,10*DK,1.4*DK);c.strokeRect(2*DK,0.4*DK,10*DK,1.4*DK);
    c.fillStyle=Math.sin(now/220+outAng)>.4?'#ff3333':'#661111';circle(-3*DK,0,1.2*DK);
    c.restore();
  };
  // portaerei sveglia (colpita): i CIWS seguono le torrette dell'unità (prua = mitraglia, poppa = razzi)
  const su=o.suU&&!o.suU.dead?o.suU:null,ca=(t,d)=>su&&su[t]!=null?su[t]-o.a:d;
  drawCIWS(a*.72, b*.95, ca('thr',Math.PI/2));
  drawCIWS(a*.72,-b*.95,ca('thr',-Math.PI/2));
  drawCIWS(-a*.72, b*.95,ca('thr3',Math.PI/2));
  drawCIWS(-a*.72,-b*.95,ca('thr3',-Math.PI/2));

  // ===== 12. NUMERO DI PRUA (hull number, sobrio) =====
  const num=((o.id*11)%80)+60;
  c.save();c.translate(a*.45,b*.08);c.rotate(-Math.PI/2);
  c.font='bold '+Math.round(Math.min(hw,hh)*.38)+'px system-ui,sans-serif';
  c.fillStyle='rgba(230,230,230,.5)';c.textAlign='center';c.textBaseline='middle';
  c.fillText(String(num),0,0);c.restore();

  // ===== 13. CONTAINER/MUNIZIONI A POPPA-PORT =====
  c.fillStyle='#4a3a20';c.strokeStyle='#222';c.lineWidth=1.5*DK;
  for(let i=0;i<4;i++){
    const ccx=-a*.85+(i%2)*8*DK,ccy=-b*.7+Math.floor(i/2)*5*DK;
    c.fillRect(ccx-4*DK,ccy-2*DK,8*DK,4*DK);c.strokeRect(ccx-4*DK,ccy-2*DK,8*DK,4*DK);
    c.strokeStyle='rgba(255,255,255,.35)';c.beginPath();c.moveTo(ccx-2*DK,ccy-2*DK);c.lineTo(ccx-2*DK,ccy+2*DK);c.moveTo(ccx+2*DK,ccy-2*DK);c.lineTo(ccx+2*DK,ccy+2*DK);c.stroke();
    c.strokeStyle='#222';
  }

  }   // chiude carrier

 else if(t=='plat'){c.fillStyle='#000';c.fillRect(-hw-2,-hh-2,o.w+4,o.h+4);c.fillStyle='#4d5a66';c.fillRect(-hw,-hh,o.w,o.h);c.fillStyle='#5f6f7d';c.fillRect(-hw+5,-hh+5,o.w-10,o.h-10);
  c.strokeStyle='#e6b422';c.lineWidth=3;c.setLineDash([10,8]);c.strokeRect(-hw+3,-hh+3,o.w-6,o.h-6);c.setLineDash([]);
  c.fillStyle='#37424c';c.beginPath();c.arc(-hw*.4,-hh*.1,Math.min(hw,hh)*.42,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(-hw*.4,-hh*.1,Math.min(hw,hh)*.34,0,TAU);c.stroke();
  c.beginPath();c.moveTo(-hw*.4-9,-hh*.1-11);c.lineTo(-hw*.4-9,-hh*.1+11);c.moveTo(-hw*.4+9,-hh*.1-11);c.lineTo(-hw*.4+9,-hh*.1+11);c.moveTo(-hw*.4-9,-hh*.1);c.lineTo(-hw*.4+9,-hh*.1);c.stroke();
  const dx=hw*.5,dy=-hh*.3,s2=Math.min(hw,hh)*.34;c.fillStyle='#cfd8dc';c.fillRect(dx-s2,dy-s2,s2*2,s2*2);c.strokeStyle='#37424c';c.lineWidth=2;c.strokeRect(dx-s2,dy-s2,s2*2,s2*2);c.beginPath();c.moveTo(dx-s2,dy-s2);c.lineTo(dx+s2,dy+s2);c.moveTo(dx+s2,dy-s2);c.lineTo(dx-s2,dy+s2);c.stroke();
  c.fillStyle='#c0392b';c.beginPath();c.arc(hw*.8,hh*.7,5,0,TAU);c.fill()}
 else if(t=='cruiser'){
  const now=performance.now();
  // 1. il bacino di carenaggio (telaio, guide gialle, passerelle) è disegno a terra: PF.drydock in AGbake.js (così non compare nella visuale termica)
  if(o.gone){c.restore();return}   // nave decollata: resta solo il bacino vuoto

  // 2. Tonalità dello scafo Terran
  const hullDark='#1c232b',hullBase='#344152',hullLight='#48586e',armorOrange='#ba5d23';

  // A. POPPA E PROPULSIONE
  c.fillStyle=hullDark;c.fillRect(-hw*.92,-hh*.58,hw*.42,hh*1.16);
  c.strokeStyle='#111';c.lineWidth=2;c.strokeRect(-hw*.92,-hh*.58,hw*.42,hh*1.16);
  // Piastre corazzate di poppa
  c.fillStyle=hullBase;c.fillRect(-hw*.78,-hh*.48,hw*.22,hh*.96);
  c.strokeStyle='#222';c.strokeRect(-hw*.78,-hh*.48,hw*.22,hh*.96);
  // 4 Campane dei motori a reazione con anelli di scarico
  for(const ty of[-hh*.4,-hh*.14,hh*.14,hh*.4]){
   c.fillStyle='#0e1216';c.beginPath();c.arc(-hw*.92,ty,17,0,TAU);c.fill();c.stroke();
   c.fillStyle='#2b3542';c.beginPath();c.arc(-hw*.92,ty,11,0,TAU);c.fill();
   c.fillStyle=Math.sin(now/160+ty)>.1?'#38bdf8':'#16324a';c.beginPath();c.arc(-hw*.92,ty,6,0,TAU);c.fill();
   // Tubi di alimentazione carburante ad alta pressione (stile edifici v==5)
   c.strokeStyle='#626b78';c.lineWidth=3;c.beginPath();c.moveTo(-hw*.72,ty);c.lineTo(-hw*.82,ty);c.stroke();
  }

  // B. SPONSON ALARI (Hangar e baie d'attracco)
  for(const sd of[-1,1]){
   c.fillStyle=hullBase;c.beginPath();
   c.moveTo(-hw*.45,sd*hh*.96);c.lineTo(hw*.14,sd*hh*.96);c.lineTo(hw*.04,sd*hh*.34);c.lineTo(-hw*.45,sd*hh*.34);c.closePath();c.fill();
   c.strokeStyle='#111';c.lineWidth=2;c.stroke();
   // Piastra superiore corazzata
   c.fillStyle=hullLight;c.fillRect(-hw*.38,sd>0?sd*hh*.42:sd*hh*.88,hw*.42,hh*.46);
   c.strokeStyle='#222';c.lineWidth=1;c.strokeRect(-hw*.38,sd>0?sd*hh*.42:sd*hh*.88,hw*.42,hh*.46);
   // Strisce identificative d'emergenza arancioni (Terran)
   c.fillStyle=armorOrange;c.fillRect(-hw*.32,sd>0?sd*hh*.9-6:sd*hh*.9,hw*.32,6);
   // Portellone d'imbarco / Hangar con chevron di pericolo
   c.fillStyle='#12161b';c.fillRect(-hw*.05,sd>0?sd*hh*.5:sd*hh*.8,32,18);
   c.strokeStyle='#e6b422';c.lineWidth=2;c.setLineDash([5,5]);c.strokeRect(-hw*.05,sd>0?sd*hh*.5:sd*hh*.8,32,18);c.setLineDash([]);
  }
  // Sezione ala destra aperta con telaio a tralicci a vista (in costruzione)
  c.strokeStyle='#ca8a04';c.lineWidth=2.5;c.beginPath();
  for(let gx=-hw*.38;gx<=hw*.08;gx+=16){c.moveTo(gx,hh*.42);c.lineTo(gx+8,hh*.92);c.moveTo(gx+8,hh*.42);c.lineTo(gx,hh*.92)}c.stroke();

  // C. FUSOLIERA E COLONNA CENTRALE (Dettagli tecnici degli edifici)
  c.fillStyle=hullBase;c.fillRect(-hw*.54,-hh*.33,hw*1.06,hh*.66);
  c.strokeStyle='#111';c.lineWidth=2;c.strokeRect(-hw*.54,-hh*.33,hw*1.06,hh*.66);
  // Pannellatura della corazza a blocchi (linee di giunzione a 90°)
  c.strokeStyle='rgba(0,0,0,0.45)';c.lineWidth=1.2;c.beginPath();
  for(let px=-hw*.46;px<=hw*.4;px+=45){c.moveTo(px,-hh*.33);c.lineTo(px,hh*.33)}
  c.moveTo(-hw*.54,0);c.lineTo(hw*.52,0);c.stroke();
  // Rivetti metallici lungo le giunture
  c.fillStyle='rgba(255,255,255,0.22)';
  for(let px=-hw*.44;px<=hw*.38;px+=45){circle(px,-hh*.3,1.3);circle(px,hh*.3,1.3);circle(px,0,1.3)}

  // Dettaglio edificio 1: Griglie radiatori termici blu (stile pannelli solari v==1)
  const cw=14,ch=9;
  c.fillStyle='#223e63';c.strokeStyle='#7ba5d9';c.lineWidth=.8;c.beginPath();
  for(let r=0;r<2;r++)for(let col=0;col<4;col++){
   c.rect(-hw*.48+col*cw+2,-hh*.28+r*ch+1,cw-3,ch-2);
   c.rect(-hw*.48+col*cw+2,hh*.14+r*ch+1,cw-3,ch-2);
  }
  c.fill();c.stroke();

  // Dettaglio edificio 2: Climatizzatori / Turbine di sfogo circolari (stile v==2)
  for(const[vx,vy]of[[-hw*.12,-hh*.2],[hw*.15,-hh*.2],[-hw*.12,hh*.2],[hw*.15,hh*.2]]){
   c.fillStyle='rgba(0,0,0,.35)';circle(vx+1,vy+1,8);
   c.fillStyle='#6c7582';circle(vx,vy,8);c.strokeStyle='#21262d';c.lineWidth=1;c.stroke();
   c.fillStyle='#1d2127';circle(vx,vy,4);
   c.beginPath();c.moveTo(vx-6,vy);c.lineTo(vx+6,vy);c.moveTo(vx,vy-6);c.lineTo(vx,vy+6);c.stroke();
  }

  // D. PONTE DI COMANDO ELEVATO (Torre Terran multi-livello)
  c.fillStyle='#19202a';c.fillRect(-hw*.18,-hh*.13,54,hh*.26);
  c.strokeStyle='#424f60';c.lineWidth=1.5;c.strokeRect(-hw*.18,-hh*.13,54,hh*.26);
  c.fillStyle=hullLight;c.fillRect(-hw*.15,-hh*.08,44,hh*.16); // piano superiore
  c.fillStyle='#00f0ff';c.fillRect(-hw*.12,-hh*.05,7,hh*.1); // vetrata olografica comando
  // Cupola radar/sensori (stile DECO type 3)
  c.fillStyle='#d2d8e0';circle(-hw*.03,0,5.5);c.strokeStyle='#111';c.lineWidth=1;c.stroke();
  // Traliccio telecomunicazioni con spia rossa d'ostacolo (stile DECO type 6)
  c.strokeStyle='#ff2222';c.lineWidth=2;circle(-hw*.14,0,2.5);

  // E. PRUA A MARTELLO (Yamato Bow)
  c.fillStyle=hullBase;c.beginPath();
  c.moveTo(hw*.34,-hh*.72);c.lineTo(hw*.93,-hh*.72);c.lineTo(hw*.84,-hh*.18);c.lineTo(hw*.7,0);
  c.lineTo(hw*.84,hh*.18);c.lineTo(hw*.93,hh*.72);c.lineTo(hw*.34,hh*.72);c.closePath();c.fill();
  c.strokeStyle='#111';c.lineWidth=2;c.stroke();
  // Piastre corazzate superiori angolate sulla prua
  c.fillStyle=hullLight;c.fillRect(hw*.42,-hh*.62,hw*.33,22);c.fillRect(hw*.42,hh*.62-22,hw*.33,22);
  c.strokeStyle='#222';c.lineWidth=1;c.strokeRect(hw*.42,-hh*.62,hw*.33,22);c.strokeRect(hw*.42,hh*.62-22,hw*.33,22);
  c.fillStyle=armorOrange;c.fillRect(hw*.48,-hh*.62,10,22);c.fillRect(hw*.48,hh*.62-22,10,22); // insegne

  // Cannone Yamato centrale con bobine magnetiche e camera al plasma
  c.fillStyle='#0c1015';c.beginPath();c.arc(hw*.68,0,28,-Math.PI/2,Math.PI/2);c.closePath();c.fill();c.stroke();
  c.strokeStyle='#38bdf8';c.lineWidth=2;c.beginPath();c.arc(hw*.68,0,20,-Math.PI/2,Math.PI/2);c.stroke(); // anello bobina
  c.fillStyle='#ff6600';circle(hw*.64,0,9);
  c.fillStyle='#ffea00';circle(hw*.64,0,4.5); // nucleo energetico carico

  // 3. SCINTILLE DI SALDATURA ANIMATE LUNGO I TRALICCI APERTI
  cruiserSparks(c,hw,hh,now);
 }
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
function veh(g,k,x,y,a,col,s,o){const d=VEH[k];if(!d)return;const rg=DEC.g===g;if(rg){decReg(g,k,x,y,a,col,s,o);DEC.g=null}   // mentre si dipinge lo sfondo: oggetto distruttibile (AGdec.js) · null: gli oggetti disegnati dentro questo non contano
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
const cab=(g,x,c,w)=>{const h=w/2;fP(g,[[x,-h],[x+6.8,-h],[x+9,-h+2],[x+9,h-2],[x+6.8,h],[x,h]],c,'rgba(0,0,0,.4)');fR(g,x+5.4,-h+1.8,1.8,w-3.6,'#16202a');fR(g,x+8.2,-h+2.2,.8,w-4.4,'#f4f0d8');fC(g,x+2.4,0,1,'#ffb02e')};   // cabina smussata: parabrezza a feritoia, faro a barra, luce sul tetto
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
// ===== pianeti: impianti galleggianti sui laghi (oggi solo Nettuno: metano liquido), uno per ogni tipo di barca =====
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
function drawWeaponBarrel(g,fl,w){
 w=w|0;g.strokeStyle='#aaa';g.lineWidth=.8;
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


function gunArms(g,col,fl,w){
 drawWeaponBarrel(g,fl,w);
 g.fillStyle=col;g.strokeStyle='#000';g.lineWidth=1;
 g.beginPath();g.ellipse(7,-8,7,4,.3,0,TAU);g.fill();g.stroke();   // Spalla/braccio sinistro
 g.beginPath();g.ellipse(10,9,7,4,-.3,0,TAU);g.fill();g.stroke();  // Spalla/braccio destro
 g.fillStyle='#1d1d1d';g.strokeStyle='#aaa';g.lineWidth=.8;
 g.beginPath();g.arc(12,-5,3,0,TAU);g.fill();g.stroke();         // Dettaglio sinistro
 g.beginPath();g.arc(15,6,3,0,TAU);g.fill();g.stroke();          // Dettaglio destro
}

function helmet(g){g.fillStyle='#788878';g.beginPath();g.arc(0,0,7.5,0,TAU);g.fill();g.strokeStyle='#1c241c';g.lineWidth=1.2;g.stroke();g.fillStyle='#ff2222';g.beginPath();g.arc(5.5,-2.5,1.2,0,TAU);g.fill();g.beginPath();g.arc(5.5,2.5,1.2,0,TAU);g.fill()}

// ===== Catalogo dei modelli del Grunt =====
// Ogni modello è una funzione (g, colore, fl) che disegna il mech nell'origine, rivolto verso +x.
// Stessa hitbox per tutti (PR_GRUNT). fl > 0 = lampo di sparo attivo.
const GRUNT_MODEL_NAMES=['Assault','Valkyrie','Juggernaut','Ronin','Scarab','Inferno','Hornet','Corsair','Zealot','Eurocorp','Plague','Voodoo','Nautilus','Chronos'];
// ===== helper per i modelli del Grunt (forme piene con contorno) =====
function mPoly(g,pts,fill,stroke,lw){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}}
function mRect(g,x,y,w,h,fill,stroke,lw){g.beginPath();g.rect(x,y,w,h);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}}
function mEll(g,x,y,rx,ry,rot,fill,stroke,lw){g.beginPath();g.ellipse(x,y,rx,ry,rot||0,0,TAU);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}}
function mLine(g,x0,y0,x1,y1,col,lw){g.strokeStyle=col;g.lineWidth=lw||1;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}

const GRUNT_MODELS=[
 // 0: Assault
 (g,c,fl,w)=>{gunArms(g,c,fl>0,w);torso(g,c);helmet(g)},
 // 1: Valkyrie — cecchina snella con chioma rossa ondeggiante
  (g,c,fl,w)=>{
   g.lineJoin='round';
   mRect(g,-12,-3.5,5,7,'#2a2a2a','#000',1);
   mRect(g,-8,-1.6,12,3.2,'#4a3b2a','#000',.8);
   mEll(g,-1,0,6.5,12,0,c,'#000',1);
   mEll(g,0,-8.5,5.5,4.5,0,c,'#111',1.2);mEll(g,0,8.5,5.5,4.5,0,c,'#111',1.2);
   mEll(g,7,-6.5,5,2.8,.3,c,'#000',1);mEll(g,12,6.5,5,2.8,-.3,c,'#000',1);
   drawWeaponBarrel(g,fl>0,w);   // canna dinamica in base all'arma equipaggiata
   mEll(g,0,0,6.5,6.5,0,'#a6b0ba','#1a2028',1.1);
   g.fillStyle='#38d6ff';g.beginPath();g.arc(0,0,6,-.75,.75);g.arc(0,0,4.4,.75,-.75,true);g.closePath();g.fill();
   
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
  mRect(g,-5,-6.5,11,13,'#3d4a3d','#0a120a',1.5);
  mRect(g,3.5,-5,2.5,10,'#ffb000');mRect(g,-3,-1,5,2,'#1a1a1a');
 },
 // 3: Ronin — samurai con corna dorate e katana dorsale
 (g,c,fl,w)=>{
  g.lineJoin='round';
  mPoly(g,[[-6,-6],[-13,-9],[-13,9],[-6,6]],'#2a2a2a','#000',1);
  mLine(g,-9,-7.5,-9,7.5,'#a3281c',1.3);mLine(g,-11.5,-8.2,-11.5,8.2,'#a3281c',1.3);
  mEll(g,-1,0,8,13,0,c,'#000',1);
  for(const x of[-5,-1.5,2])mLine(g,x,-9,x,9,'rgba(0,0,0,.45)',1);
  for(let i=0;i<3;i++){mRect(g,-4+i*2,-16+i*2.2,10,3,c,'#000',.9);mRect(g,-4+i*2,13-i*2.2,10,3,c,'#000',.9);mLine(g,-3+i*2,-14.4+i*2.2,5+i*2,-14.4+i*2.2,'#a3281c',.8);mLine(g,-3+i*2,14.4-i*2.2,5+i*2,14.4-i*2.2,'#a3281c',.8)}
  mEll(g,8,-6.5,5.5,2.8,.3,c,'#000',1);mEll(g,12,6.5,5.5,2.8,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);   // canna dinamica in base all'arma equipaggiata
  mLine(g,-11,11,-2,-14,'#161616',2.6);mEll(g,-4.6,-7.2,2,2,0,'#d4a017','#000',.7);mLine(g,-10.5,10,-8.7,5.2,'#a3281c',2.2);
  mEll(g,0,0,7,7,0,'#2b2b2b','#000',1.2);
  g.fillStyle='#d4a017';g.strokeStyle='#5a4208';g.lineWidth=.8;
  g.beginPath();g.moveTo(2.5,-4.6);g.quadraticCurveTo(12,-7,16,-15.5);g.quadraticCurveTo(11.5,-4.2,2,-1.2);g.closePath();g.fill();g.stroke();
  g.beginPath();g.moveTo(2.5,4.6);g.quadraticCurveTo(12,7,16,15.5);g.quadraticCurveTo(11.5,4.2,2,1.2);g.closePath();g.fill();g.stroke();
  mPoly(g,[[4.5,-3.6],[7.2,-2],[7.2,2],[4.5,3.6]],'#b3261e','#000',.8);mLine(g,5.6,-1.4,5.6,1.4,'#000',.8);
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

  // Chele / tenaglie principali frontali
  g.fillStyle='#2f4a2a';g.strokeStyle='#0d1a0a';g.lineWidth=1;
  g.beginPath();g.moveTo(5,-8);g.quadraticCurveTo(15,-13,21,-8);g.quadraticCurveTo(20,-3.8,16,-3.8);g.quadraticCurveTo(15,-8,6,-6);g.closePath();g.fill();g.stroke();
  g.beginPath();g.moveTo(5,8);g.quadraticCurveTo(15,13,21,8);g.quadraticCurveTo(20,3.8,16,3.8);g.quadraticCurveTo(15,8,6,6);g.closePath();g.fill();g.stroke();
  
  drawWeaponBarrel(g,fl>0,w);   // canna dinamica in base all'arma equipaggiata
  
  // Corpo principale con segmentazione
  mEll(g,-2,0,12.5,15,0,c,'#000',1.2);
  g.save();g.beginPath();g.ellipse(-2,0,12.5,15,0,0,TAU);g.clip();
  g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1.1;
  for(const x of[-10,-5.5,-1,3.5]){g.beginPath();g.moveTo(x,-16);g.quadraticCurveTo(x+3.2,0,x,16);g.stroke()}
  g.restore();
  
  mLine(g,-14,0,6,0,'rgba(0,0,0,.65)',1.4);
  mEll(g,-8,-6,1.8,1.8,0,'rgba(255,255,255,.3)');mEll(g,-4,7.5,1.5,1.5,0,'rgba(255,255,255,.3)');
  mEll(g,3,0,6.2,6,0,'#27381f','#0d1a0a',1.2);
  mEll(g,6,-2.6,1.8,1.8,0,'#8dff3a');mEll(g,6,2.6,1.8,1.8,0,'#8dff3a');mEll(g,3.2,-4.4,1,1,0,'#8dff3a');mEll(g,3.2,4.4,1,1,0,'#8dff3a');
  g.strokeStyle='#27381f';g.lineWidth=1.1;g.beginPath();g.moveTo(8,-1.4);g.quadraticCurveTo(16,-4.6,21,-12);g.moveTo(8,1.4);g.quadraticCurveTo(16,4.6,21,12);g.stroke();
 },
 // 5: Inferno — operatore fiamme con bombole e maschera antigas
 (g,c,fl,w)=>{
  g.lineJoin='round';
  mRect(g,-15,-11,10,8.5,'#d9a400','#000',1);mRect(g,-15,2.5,10,8.5,'#d9a400','#000',1);
  for(const x of[-12.5,-9.5,-6.5]){mLine(g,x,-11,x,-2.5,'rgba(0,0,0,.6)',1);mLine(g,x,2.5,x,11,'rgba(0,0,0,.6)',1)}
  mEll(g,-5,-6.7,1.5,1.5,0,'#c0392b','#000',.6);mEll(g,-5,6.7,1.5,1.5,0,'#c0392b','#000',.6);
  g.strokeStyle='#2a2a2a';g.lineWidth=1.8;g.beginPath();g.moveTo(-5,-6.7);g.quadraticCurveTo(0,-8,7,-2.6);g.moveTo(-5,6.7);g.quadraticCurveTo(0,8,7,2.6);g.stroke();
  mEll(g,0,0,8.5,13,0,c,'#000',1.2);
  mPoly(g,[[-3,-5],[2,-2],[0,0],[3,3],[-1,6],[-4,2],[-2,-1]],'rgba(255,140,20,.85)');
  
  // Spallacci ingranditi spostati verso il retro (coordinate x arretrate)
  mPoly(g,[[-9,-11],[-5,-19],[-1,-13],[3,-21],[7,-13],[10,-17],[10,-9]],c,'#111',1.4);
  mPoly(g,[[-9,11],[-5,19],[-1,13],[3,21],[7,13],[10,17],[10,9]],c,'#111',1.4);
  
  mEll(g,7,-6.5,5,2.8,.3,c,'#000',1);mEll(g,10,6,5,2.8,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);   // canna dinamica in base all'arma equipaggiata
  
  // Casco e doppia cresta rossa punk simmetrica (sinistra e destra)
  mEll(g,0,0,7.2,7.2,0,'#4a4a4a','#111',1.3);
  mPoly(g,[[-5,-5],[-7,-8],[0,-6],[4,-9],[7,-5],[3,-2]],'#d9381e','#111',0.8);
  mPoly(g,[[-5,5],[-7,8],[0,6],[4,9],[7,5],[3,2]],'#d9381e','#111',0.8);

  // Visore e dettagli della maschera originari (necessari per chiudere correttamente la funzione)
  mEll(g,6.5,0,3,3,0,'#1f1f1f','#888',.9);mEll(g,6.5,0,1.1,1.1,0,'#555');
  mEll(g,3,-3.2,1.7,1.7,0,'#ff9a1a','#000',.6);mEll(g,3,3.2,1.7,1.7,0,'#ff9a1a','#000',.6);
 },
 // 6: Hornet — vespa con pungiglione e lanciamissili sulle spalle
 (g,c,fl,w)=>{
  g.lineJoin='round';
  mPoly(g,[[-8,-3],[-18,0],[-8,3]],'#e6b422','#000',1);
  mEll(g,-1,0,7.5,11,0,c,'#000',1.2);
  g.save();g.beginPath();g.ellipse(-1,0,7.5,11,0,0,TAU);g.clip();g.fillStyle='rgba(0,0,0,.6)';g.fillRect(-9,-12,3,24);g.fillRect(-3,-12,3,24);g.fillRect(3,-12,3,24);g.restore();
  
  // Braccia disegnate prima (sotto)
  for(const s of[-1,1]){
   mEll(g,6+(s<0?1:2),s*6,5,2.6,s*-.3,c,'#000',1);
  }
  drawWeaponBarrel(g,fl>0,w);   // canna dinamica in base all'arma equipaggiata

  // Lanciatori disegnati dopo (sopra le braccia) e puntini rossi spostati leggermente indietro
  for(const s of[-1,1]){
   mRect(g,-12,s<0?-16:6,19,10,'#2a2a2a','#000',1.2);mRect(g,-11,s<0?-15:7,17,8,'#3b3b3b');
   for(let r=0;r<2;r++)for(let k=0;k<3;k++){const x=-5.5+k*5.2,y=(s<0?-14:10)+r*4;mEll(g,x+2.5,y,1.9,1.9,0,'#111');mEll(g,x+2.5,y,1,1,0,'#e53a2a')}
  }

  mEll(g,0,0,6.8,6.8,0,'#3a3a3a','#000',1.2);
  g.fillStyle='#ff6a00';g.strokeStyle='#000';g.lineWidth=.8;g.beginPath();g.arc(0,0,6.2,-.95,.95);g.arc(0,0,3,.95,-.95,true);g.closePath();g.fill();g.stroke();
  mLine(g,4,-3.5,4,3.5,'rgba(0,0,0,.45)',.7);mLine(g,5.6,-2,5.6,2,'rgba(0,0,0,.45)',.7);
  g.strokeStyle='#e6b422';g.lineWidth=1;g.beginPath();g.moveTo(5,-2);g.quadraticCurveTo(10,-5,14,-6);g.moveTo(5,2);g.quadraticCurveTo(10,5,14,6);g.stroke();
 },
 // 7: Corsair — pirata con tricorno, piuma e teschio dorsale
 (g,c,fl,w)=>{
  g.lineJoin='round';g.lineCap='round';
  mRect(g,-15,-9,9,18,'#2a2a2a','#000',1);
  mLine(g,-14.2,-7.5,-6.8,7.5,'#eee',1.7);mLine(g,-14.2,7.5,-6.8,-7.5,'#eee',1.7);
  mEll(g,-10.5,0,3.6,3.4,0,'#f2f2f2','#000',.8);mRect(g,-8.2,-1.5,2.2,3,'#f2f2f2','#000',.6);
  mEll(g,-11.3,-1.3,.95,.95,0,'#000');mEll(g,-11.3,1.3,.95,.95,0,'#000');
  mEll(g,-1,0,8.5,14,0,c,'#000',1.2);
  for(const x of[-5,-1.5,2])mLine(g,x,-10.5,x,10.5,'rgba(255,255,255,.4)',1.1);
  mRect(g,-1.5,-13,2.6,26,'#5a3a1a','#000',.7);mRect(g,-2,-2,3.6,4,'#d4a017','#5a4208',.6);
  mEll(g,0,-9,5.5,4.2,0,c,'#111',1.2);mEll(g,0,9,5.5,4.2,0,c,'#111',1.2);
  mEll(g,7,-6.5,5,2.8,.3,c,'#000',1);mEll(g,11,6.5,5,2.8,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);   // canna dinamica in base all'arma equipaggiata
  g.fillStyle='#1c1c1c';g.strokeStyle='#d4a017';g.lineWidth=1.3;
  g.beginPath();g.moveTo(10,0);g.quadraticCurveTo(2,-3,-3,-11);g.quadraticCurveTo(-5.5,0,-3,11);g.quadraticCurveTo(2,3,10,0);g.closePath();g.fill();g.stroke();
  mEll(g,0,0,4.2,4.2,0,'#2e2e2e','#000',.8);
  g.strokeStyle='#e02a2a';g.lineWidth=2;g.beginPath();g.moveTo(-1,-3.5);g.quadraticCurveTo(-5,-7.5,-9.5,-8.5);g.stroke();
  g.strokeStyle='#ff8a7a';g.lineWidth=.7;g.beginPath();g.moveTo(-1,-3.5);g.quadraticCurveTo(-5,-7.2,-8.6,-8.2);g.stroke();
 },
 // 8: Zealot — Syndicate Wars
 (g,c,fl,w)=>{
  g.lineJoin='miter';g.lineCap='round';
  const cSec='#25202e';
  
  // Ondeggiamento fluido del mantello (tessuto in movimento basato sul tempo)
  g.save();
  const mantleWave = Math.sin(performance.now() * 0.002) * 0.22;
  g.rotate(mantleWave);

  // 1. Mantello cerimoniale e strascico posteriore ampio nel colore c
  mPoly(g,[[-5,-11],[-19,-13],[-23,0],[-19,13],[-5,14]],c,'#000',1.2);
  mLine(g,-20,0,-4,0,'#d4af37',1.6);
  mLine(g,-16,-7,-4,-5,'rgba(0,0,0,.4)',1.2);mLine(g,-16,7,-4,5,'rgba(0,0,0,.4)',1.2);
  g.restore(); // Fine ondeggiamento mantello

  // 2. Braccia secondarie scure sotto gli spallacci
  mEll(g,7,-6.5,5,2.8,.3,cSec,'#000',1);mEll(g,11,7,5,2.8,-.3,cSec,'#000',1);
  drawWeaponBarrel(g,fl>0,w);
  // 3. Busto nel colore c del giocatore
  mEll(g,-1,0,8.5,13,0,c,'#000',1.2);
  // 4. Spallacci squadrati giganti...
  mRect(g,-6,-22,14,15,cSec,'#d4af37',1.6);
  mRect(g,-6,7,14,15,cSec,'#d4af37',1.6);
  mRect(g,-4,-20,10,11,'#352e42');mRect(g,-4,9,10,11,'#352e42');
  // 5. Collare e pettorina...
  mPoly(g,[[-3,-6],[5,-5],[6,0],[5,5],[-3,6]],'#d4af37','#3d2f0a',.9);
  // 6. Cappuccio e visore...
  mPoly(g,[[-8,0],[-2,-7],[5,-5],[8,0],[5,5],[-2,7]],'#14111a','#000',1.2);
  mLine(g,2,-3.5,8,0,'#e0245e',1.8);mLine(g,2,3.5,8,0,'#e0245e',1.8);
  mEll(g,4.5,0,1.8,1.8,0,'#e0245e','#50081d',.8);
 },
// 9: Eurocorp — Syndicate Wars
 (g,c,fl,w)=>{
  g.lineJoin='round';g.lineCap='round';

  // Ondeggiamento fluido delle falde del trench
  g.save();
  const trenchWave = Math.sin(performance.now() * 0.002 + 1.0) * 0.2;
  g.rotate(trenchWave);

  // 1. Falde lunghe e code posteriori del trench nel colore c
  mPoly(g,[[-5,-11],[-18,-15],[-21,-6],[-14,0],[-21,6],[-18,15],[-5,11]],c,'#000',1.2);
  mLine(g,-14,0,-2,0,shade(c,-.35),1.2);
  mLine(g,-14,-7,-4,-5,'rgba(0,0,0,.35)',1);mLine(g,-14,7,-4,5,'rgba(0,0,0,.35)',1);
  g.restore(); // Fine ondeggiamento falde

  // 2. Braccia nel colore c del trench
  mEll(g,8,-6.5,5.5,2.8,.3,c,'#000',1);mEll(g,11,6.5,5.5,2.8,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);
  // 3. Corpo del trench nel colore c
  mEll(g,-1,0,8,13.5,0,c,'#000',1.2);
  mPoly(g,[[2,-4],[5,0],[2,4],[-1,0]],'#1a1d24','#000',.8);
  mLine(g,-1,0,3,0,'#e74c3c',1.4); // cravatta
  // 4. Spallacci di cuoio...
  mRect(g,-4,-16,9,6,'#1b1c20','#000',1.2);mRect(g,-4,10,9,6,'#1b1c20','#000',1.2);
  mLine(g,-3,-13,4,-13,'rgba(255,255,255,.25)',.9);mLine(g,-3,13,4,13,'rgba(255,255,255,.25)',.9);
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
  mPoly(g,[[1.4,-5.4],[4.4,-3.8],[5.9,0],[4.4,3.8],[1.4,5.4],[3,2.2],[3.4,0],[3,-2.2]],'#00e4ff');
  mPoly(g,[[3.4,0],[5.9,0],[4.4,3.8],[1.4,5.4],[3,2.2]],'rgba(0,90,140,.45)');   // metà in ombra
  mLine(g,2.2,-4.2,4.8,-1.8,'#ffffff',.8);mLine(g,4.4,-2.6,5.2,-.8,'#ffffff',.6);  // riflessi inclinati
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
  drawWeaponBarrel(g,fl>0,w);

  // 3. Maschera/Elmo cibernetico con visore laser raddoppiato
  mEll(g,0,0,7,7,0,'#3a423a','#111',1.3);
  // Mandibole aperte ai lati della maschera
  g.fillStyle='#1c241c';
  mPoly(g,[[4,-5],[9,-7],[6,-2]],'#1c241c','#000',0.8);
  mPoly(g,[[4,5],[9,7],[6,2]],'#1c241c','#000',0.8);
  // Visore laser frontale ingrandito del 200%
  g.fillStyle='#ff0000';
  g.beginPath();g.moveTo(8,0);g.lineTo(4,-4.4);g.lineTo(4,4.4);g.closePath();g.fill();
  g.fillStyle='#ff4d4d';g.fillRect(1,-1.2,5,2.4);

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

  // 5. Cannone al plasma (disegnato per ultimo, sopra tutto)
  g.fillStyle='#222';g.fillRect(-6,10,12,6);g.strokeRect(-6,10,12,6);
  g.fillStyle='#111';g.beginPath();g.arc(6,13,3.5,0,TAU);g.fill();g.stroke();
  g.fillStyle='#00ffcc';g.beginPath();g.arc(8,13,2,0,TAU);g.fill(); // Nucleo plasma carico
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
  for(const y of[-2.2,2.2]){g.fillStyle='rgba('+N+',.55)';g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(-12.6+Math.cos(a)*1.6,y+Math.sin(a)*1.6)}g.closePath();g.fill()}
  // 2. busto: tuta scura con trama esagonale
  mEll(g,-1,0,8.5,13.5,0,S,'#000',1.2);
  g.save();g.beginPath();g.ellipse(-1,0,8.2,13.2,0,0,TAU);g.clip();g.strokeStyle='rgba(255,255,255,.06)';g.lineWidth=.4;g.beginPath();
  for(let r=-8;r<=8;r++)for(let q=-6;q<=5;q++){const x=q*2.6+(r&1?1.3:0),y=r*2.25;for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6,px=x+Math.cos(a)*1.45,py=y+Math.sin(a)*1.45;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath()}
  g.stroke();g.restore();
  // 3. deltoidi: piastre nel colore del giocatore
  for(const s of[-1,1]){mEll(g,0,s*10.6,5.2,3.4,0,tk,'#000',1);mEll(g,-.4,s*10.2,3.2,1.8,0,enSh(c,-.1))}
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
  drawWeaponBarrel(g,fl>0,w);
  // 6. casco liscio con visore avvolgente
  mEll(g,0,0,6.6,6.4,0,'#1a1e24','#000',1.3);mEll(g,-1.2,0,4,4.2,0,'#242a32');
  neon([[[-4.6,-3.6],[-5.6,0],[-4.6,3.6]]],.45);   // linea sulla nuca
  mPoly(g,[[2,-5.4],[5.4,-3.6],[6.8,0],[5.4,3.6],[2,5.4],[3.6,0]],'#0b0f14','#000',.8);   // visiera scura
  g.fillStyle='rgb('+N+')';g.beginPath();g.moveTo(3.2,-4.4);g.lineTo(5.6,-2.6);g.lineTo(6.2,0);g.lineTo(5.6,2.6);g.lineTo(3.2,4.4);g.lineTo(4.6,0);g.closePath();g.fill();
  g.fillStyle='rgba(255,255,255,.85)';g.fillRect(5,-1.6,.8,3.2);   // riflesso
 },
 // 12: Nautilus — Scafandro batipelagico d'immersione interamente nel colore c con zaino e spallacci in ottone
 (g,c,fl,w)=>{
  g.lineJoin='round';
  // 1. Corpo corazzato a tenuta stagna nel colore c del giocatore
  mPoly(g,[[-6,-13],[-15,-10],[-15,10],[-6,13]],c,'#000',1.2);
  mEll(g,-1,0,11,15.5,0,c,'#000',1.4);
  mLine(g,-9,-8,4,-8,'rgba(0,0,0,.45)',1.3);mLine(g,-9,8,4,8,'rgba(0,0,0,.45)',1.3);

  // 2. Spallacci a cupola in bronzo/ottone
  mEll(g,0,-13,6,5,0,'#8c7340','#1a150a',1.2);
  mEll(g,0,13,6,5,0,'#8c7340','#1a150a',1.2);

  // 3. Zaino / Bombole posteriori spostate sopra il torso e colorate come gli spallacci
  mRect(g,-16,-10,7,20,'#8c7340','#1a150a',1.2);
  mLine(g,-16,-3,-9,-3,'#382b0e',1.4);
  mLine(g,-16,3,-9,3,'#382b0e',1.4);

  // 4. Braccia idrauliche nel colore c
  mEll(g,8,-7,5.5,3.2,.3,c,'#000',1);
  mEll(g,11,7,5.5,3.2,-.3,c,'#000',1);
  drawWeaponBarrel(g,fl>0,w);

  // 5. Cupola da palombaro in ottone dorato con oblò a griglia
  mEll(g,1,0,7.2,7.2,0,'#8c7340','#382b0e',1.4);
  mEll(g,3,0,4.6,4.6,0,'#5cd8f0','#103642',1.1);
  mLine(g,3,-4.4,3,4.4,'#382b0e',1);
  mLine(g,-0.6,0,6.6,0,'#382b0e',1);
  mEll(g,1,0,1.2,1.2,0,'#ffffff');
 },
 // 13: Chronos — corazza xenomorfa: testa allungata all'indietro, tubi dorsali, coda segmentata ondeggiante
 (g,c,fl,w)=>{
  g.lineJoin='round';g.lineCap='round';
  const dk='#0e1013',md='#1d2228',hi='rgba(160,190,210,.45)',cd=shade(c,-.45);
  const t=performance.now()*0.0022,sw=Math.sin(t)*5;   // ondeggiamento della coda

  // 1. Coda segmentata con punta a lama
  const tp=s=>{const u=1-s;return[u*u*-8+2*u*s*-18+s*s*-30, 2*u*s*(sw*.4)+s*s*sw]};   // curva quadratica dal bacino alla punta
  for(let i=8;i>=0;i--){const s=i/8,p=tp(s),r=3.2-s*2.2;mEll(g,p[0],p[1],r+.6,r,0,i%2?md:dk,'#000',.7)}
  {const a=tp(.92),b=tp(1),an=Math.atan2(b[1]-a[1],b[0]-a[0]);g.save();g.translate(b[0],b[1]);g.rotate(an);
   mPoly(g,[[-1,-2.6],[5,0],[-1,2.6],[0.5,0]],'#2a3038','#000',.8);g.restore()}

  // 2. Tubi dorsali (protuberanze sulla schiena), punte nel colore c
  for(const sgn of[-1,1]){
   mLine(g,-3,sgn*6,-15,sgn*11,'#000',3.4);mLine(g,-3,sgn*6,-15,sgn*11,md,2.2);mEll(g,-15,sgn*11,1.4,1.4,0,cd,'#000',.6);
   mLine(g,-5,sgn*3,-17,sgn*5,'#000',3);mLine(g,-5,sgn*3,-17,sgn*5,md,1.8);mEll(g,-17,sgn*5,1.2,1.2,0,cd,'#000',.6)}

  // 3. Torso a costole
  mEll(g,-1,0,8,12.5,0,dk,'#000',1.2);
  for(let i=-2;i<=2;i++){const y=i*4;g.strokeStyle=i?cd:c;g.lineWidth=1.3;g.beginPath();g.moveTo(-6,y*1.05);g.quadraticCurveTo(-1,y*1.25,4,y);g.stroke()}
  mLine(g,-7,0,5,0,'#000',1);   // spina dorsale

  // 4. Spalle ossute
  mPoly(g,[[-5,-11],[1,-15],[6,-11],[1,-8]],md,'#000',1);
  mPoly(g,[[-5,11],[1,15],[6,11],[1,8]],md,'#000',1);

  // 5. Braccia e arma
  mEll(g,7,-6.5,5.2,2.6,.3,c,'#000',1);mEll(g,11,6.5,5.2,2.6,-.3,c,'#000',1);   // braccia nel colore del giocatore
  drawWeaponBarrel(g,fl>0,w);

  // 6. Testa allungata (cupola lucida che sporge dietro) e mascella con denti
  g.beginPath();g.moveTo(6,0);g.quadraticCurveTo(4,-5.2,-4,-4.6);g.quadraticCurveTo(-13,-3.4,-16,0);g.quadraticCurveTo(-13,3.4,-4,4.6);g.quadraticCurveTo(4,5.2,6,0);g.closePath();
  g.fillStyle=c;g.fill();g.strokeStyle='#000';g.lineWidth=1.2;g.stroke();   // testa nel colore del giocatore
  mLine(g,-14,0,3,0,hi,1);   // riflesso della cupola
  g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.7;g.beginPath();g.moveTo(-10,-2.6);g.quadraticCurveTo(-4,-3.6,2,-3);g.moveTo(-10,2.6);g.quadraticCurveTo(-4,3.6,2,3);g.stroke();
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
 g.fillStyle='#333';g.strokeStyle='#111';g.lineWidth=1;
 g.beginPath();g.rect(-13,-6,6,14);g.fill();g.stroke();
 g.fillStyle=col;g.strokeStyle='#000';g.beginPath();g.ellipse(-2,0,8,15,0,0,TAU);g.fill();g.stroke();
 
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
 (GRUNT_MODELS[mi||0]||GRUNT_MODELS[0])(g, col, fl, w);
 gmLights(g, GRUNT_MODELS[mi||0]?mi||0:0);   // luci dei visori, come in gioco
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
function dmgSet(t,bio){let S=t._dmS;if(S)return S;S=t._dmS=[];const sd=((t.id|0)+1)*7919,mir=hs(0,99,sd)<.5?1:-1;   // mir: lato sinistro/destro scambiato a caso fra un'unità e l'altra
 for(let i=0;i<DMG_N[3];i++){const R=k=>hs(i,k,sd);
  const a=R(1)*TAU,d=Math.sqrt(R(2)),r=1.3+R(3)*2,rx=r*(1+R(5)*.6),ro=R(6)*TAU;
  let u=Math.cos(a)*d,v=Math.sin(a)*d,z=1;
  if(bio){const Z=DMG_ZONE[DMG_SEQ[i]];u=Z[0]+u*Z[2];v=(Z[1]+v*Z[3])*mir;z=Z[4]}   // sangue: punto a caso dentro la zona del corpo
  const sc=!bio||((i%2==1)!==(R(60)<.25));   // bruciatura? meccanici: sempre · umanoidi: alternate al sangue, con uno scambio a caso ogni 4 circa
  const dots=[],nd=2+(R(4)*3|0);if(!sc)for(let j=0;j<nd;j++){const b=R(10+j)*TAU,e=r*(1+R(20+j)*1.2);dots.push([Math.cos(b)*e*z,Math.sin(b)*e*z,(.4+R(30+j)*.8)*z])}   // schizzi attorno (solo sangue)
  const ck=[];if(sc&&(bio||i%2==0)){let ca=R(7)*TAU,cx=0,cy=0;for(let j=0;j<3;j++){ca+=(R(40+j)-.5)*1.4;const l=(2+R(50+j)*3)*z;cx+=Math.cos(ca)*l;cy+=Math.sin(ca)*l;ck.push([cx,cy])}}   // crepa spezzata (solo bruciature)
  S.push({u,v,r:r*z,rx:rx*z,c:Math.cos(ro),s:Math.sin(ro),ro,sc,dots,ck})}
 return S}
// ox = centro del corpo sull'asse x locale · ex,ey = semiassi dell'area dove cadono i segni · rs = grandezza dei segni
function dmgOn(g,t,bio,ox,ex,ey,rs){const n=DMG_N[dmgLvl(t)];if(!n)return;const S=dmgSet(t,bio);
 let nb=0,ns=0;for(let i=0;i<n;i++)if(S[i].sc)ns++;else nb++;   // quante bruciature e quante macchie di sangue a questo livello: si disegna solo ciò che c'è
 if(ns){const k=rs*1.35;   // 1. bruciature: annerimento (più largo di una macchia) + crepe
  g.fillStyle='rgba(18,14,12,.55)';g.beginPath();
  for(let i=0;i<n;i++){const b=S[i];if(!b.sc)continue;const x=ox+b.u*ex,y=b.v*ey,rx=b.rx*k;g.moveTo(x+rx*b.c,y+rx*b.s);g.ellipse(x,y,rx,b.r*k,b.ro,0,TAU)}
  g.fill();
  g.strokeStyle='rgba(8,6,5,.85)';g.lineWidth=.9*rs;g.beginPath();const q=rs*.6;   // crepe corte: restano dentro la sagoma
  for(let i=0;i<n;i++){const b=S[i];if(!b.ck.length)continue;const x=ox+b.u*ex,y=b.v*ey;g.moveTo(x,y);for(const p of b.ck)g.lineTo(x+p[0]*q,y+p[1]*q)}
  g.stroke()}
 if(nb){g.fillStyle='rgba(110,6,6,.88)';g.beginPath();   // 2. sangue: macchia + schizzi, poi il centro più chiaro (sangue fresco)
  for(let i=0;i<n;i++){const b=S[i];if(b.sc)continue;const x=ox+b.u*ex,y=b.v*ey,rx=b.rx*rs;g.moveTo(x+rx*b.c,y+rx*b.s);g.ellipse(x,y,rx,b.r*rs,b.ro,0,TAU);
   for(const d of b.dots){const dx=x+d[0]*rs,dy=y+d[1]*rs,dr=d[2]*rs;g.moveTo(dx+dr,dy);g.arc(dx,dy,dr,0,TAU)}}
  g.fill();
  g.fillStyle='rgba(170,16,16,.8)';g.beginPath();
  for(let i=0;i<n;i++){const b=S[i];if(b.sc)continue;const x=ox+b.u*ex,y=b.v*ey,h=b.rx*rs*.5;g.moveTo(x+h*b.c,y+h*b.s);g.ellipse(x,y,h,b.r*rs*.5,b.ro,0,TAU)}
  g.fill()}
 if(!bio&&n>=DMG_N[3]){g.fillStyle='rgba(255,120,30,'+(.55+.35*Math.sin(G.t*9+(t.id|0)))+')';g.beginPath();   // braci che pulsano (solo meccanici, a vita molto bassa)
  for(let i=0;i<4;i++){const b=S[i],x=ox+b.u*ex,y=b.v*ey,r=1.35*rs;g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}   // raggio 1.35 (prima .9: +50%)
  g.fill()}}
// reticolo esagonale dello scudo: disegnato UNA volta su un'immagine 128×128 già ritagliata a cerchio, poi copiato scalato al raggio r (1 drawImage per fotogramma)
let SHIELD_HEX=null;
function shieldHex(g,r){
 if(!SHIELD_HEX){const S=128,R=S/2,h=26,w=h*Math.sqrt(3),c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');   // h: raggio degli esagoni (26 ≈ 3 celle sul diametro)
  x.beginPath();x.arc(R,R,R-1,0,TAU);x.clip();
  x.fillStyle='rgba(143,227,255,.08)';x.fillRect(0,0,S,S);   // velo azzurro leggero
  x.strokeStyle='rgba(143,227,255,.37)';x.lineWidth=5;x.beginPath();
  for(let row=-1;row*h*1.5<S+h;row++)for(let col=-1;col*w<S+w;col++){const cx=col*w+(row&1?w/2:0),cy=row*h*1.5;
   for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3,px=cx+Math.cos(a)*h,py=cy+Math.sin(a)*h;k?x.lineTo(px,py):x.moveTo(px,py)}x.closePath()}
  x.stroke();SHIELD_HEX=c}
 g.drawImage(SHIELD_HEX,-r,-r,r*2,r*2)}
// modello di Grunt: dal vivo, oppure al crepuscolo (dk) come immagine pronta; i modelli con parti che ondeggiano (capelli, mantelli, code) restano dal vivo con il solo filo luminoso
const GM_ANI=GRUNT_MODELS.map(f=>f.toString().includes('performance.now'));
const gmPic=mi=>!GM_ANI[GRUNT_MODELS[mi]?mi:0];
// luci dei modelli: visori, occhi, oblò e nuclei brillano come quelli dei nemici (un'immagine pronta per colore: duskGl) · [x, y, raggio, colore]
const GM_GLOW=[null,[[5.2,0,7,'56,214,255']],[[4.8,0,7,'255,176,0']],[[6,0,6,'255,60,40']],[[6,-2.6,5,'141,255,58'],[6,2.6,5,'141,255,58']],
 [[3,-3.2,5,'255,154,26'],[3,3.2,5,'255,154,26']],[[4.6,0,7,'255,106,0']],null,[[5,0,7,'224,36,94']],[[4,0,7,'0,228,255']],
 [[5.5,0,7,'255,30,30'],[8,13,5,'0,255,204']],[[5,0,6,'0,229,255']],[[3,0,7,'92,216,240']],null];   // Assault, Corsair e Chronos: senza luci
function gmLights(g,i){const L=GM_GLOW[i];if(!L)return;const o=g.globalCompositeOperation,a=g.globalAlpha;g.globalCompositeOperation='lighter';g.globalAlpha=a*.75;
 for(const q of L){const r=q[2]*1.6;g.drawImage(duskGl(q[3]),q[0]-r,q[1]-r,2*r,2*r)}g.globalCompositeOperation=o;g.globalAlpha=a}
// modello di Grunt: dal vivo, oppure al crepuscolo (dk) come immagine pronta. La vampa si disegna sopra, dal vivo: l'immagine pronta è una sola per modello e arma (prima due)
function gruntDraw(mi,c0,fl,w,dk){const i=GRUNT_MODELS[mi]?mi:0,f=g=>{GRUNT_MODELS[i](g,uCol(c0),0,w);gmLights(g,i)};
 if(!dk||GM_ANI[i]){f(ctx);if(dk)duskRim('rgb('+rgbOf(c0)+')')}else if(!duskBody('g'+i+'|'+(w|0),c0,f))f(ctx);
 if(fl)wbFlash(ctx,w|0)}   // lampo di sparo: il cerchio bianco in punta all'arma
function mech(p,off,shadow){
 if(p.vid>=0){if(!p.pas)vehDrawPl(p,off,shadow);return}   // a bordo di un veicolo: si disegna il mezzo al posto del mech (il passeggero non si disegna: è dentro)
 if(!shadow&&!p.stl&&duskDraw())duskUnit(p.x,p.y,17*US,gmPic(p.mi|0)?null:COLS[p.ci||0][0],p.fl,p.fa);
 ctx.save();if(p.stl)ctx.globalAlpha*=STL_A;ctx.translate(p.x+off*US,p.y+off*1.3*US);ctx.scale(US,US);/* prova di scala */const c0=COLS[p.ci||0][0],dk=!shadow&&!p.stl&&duskDraw(),mi=p.mi|0;
 if(p.air){
  if(shadow){ctx.rotate(p.h);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(0,0,10,16,0,0,TAU);ctx.rect(-13,-8,7,16);ctx.arc(0,0,8,0,TAU);ctx.rect(-21,-11,20,9);ctx.rect(-21,2,20,9);ctx.fill()}
  else{
   // propulsori Air: orientati nella direzione di moto (p.h) e NON ruotano col corpo
   ctx.save();ctx.rotate(p.h);ctx.strokeStyle='#aaa';ctx.lineWidth=.8;ctx.fillStyle='#222';
   ctx.fillRect(-21,-11,20,9);ctx.strokeRect(-21,-11,20,9);
   ctx.fillRect(-21,2,20,9);ctx.strokeRect(-21,2,20,9);
   if(p===P&&(typeof KB!=='undefined'&&KB.up)){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-23,-6,4,0,TAU);ctx.arc(-23,6,4,0,TAU);ctx.fill()}
   ctx.restore();
   // corpo del modello verso la mira (uguale per tutti i modelli, incluso il modello 0)
   ctx.save();ctx.rotate(p.fa);gruntDraw(mi,c0,p.fl>0,p.w,dk);dmgOn(ctx,p,1,-1,8,11,1.25);ctx.restore()}}
 else{if(p.mnt&&!shadow)natMountDraw(p);   // a cavallo: l'animale sotto il Grunt (AGnature.js)
  ctx.rotate(p.fa);
  const GS=MECH_SCALE;
  if(shadow){ctx.save();ctx.scale(GS,GS);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(0,0,10,16,0,0,TAU);ctx.rect(-13,-8,7,16);ctx.arc(0,0,8,0,TAU);ctx.rect(4,-3,24,6);ctx.fill();ctx.restore()}
  else{ctx.save();ctx.scale(GS,GS);gruntDraw(mi,c0,p.fl>0,p.w,dk);dmgOn(ctx,p,1,-1,8,11,1.25);ctx.restore()}}
 if(!shadow&&p.shs&&p.shs.some(t=>t<=0)){const r=p.air?24:22*MECH_SCALE;shieldHex(ctx,r);ctx.strokeStyle='rgba(143,227,255,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()}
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
function nameTag(q){if(G.mode==1&&q.stl)return;if(q.vid>=0&&q.pas)return;   // passeggero: è dentro il mezzo, si vede solo il nome di chi guida   // deathmatch: lo stealth attivo nasconde anche il nome
 ctx.save();ctx.font='bold 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(q.name,q.x,q.y-28);ctx.fillStyle=COLS[q.ci||0][0];ctx.fillText(q.name,q.x,q.y-28);ctx.restore()}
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
function enMech(g,ac,w,ar,al){mechBody(ac,false,w);   // disegno originale del mech nemico (mechBody, qui sotto)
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
// disegno originale dello swordman (disegna su ctx: dentro enSpr ctx è l'immagine pronta)
function swdBody(col){
  // piccola mitraglia nella mano libera (sinistra, centrata su y=-5)
  ctx.strokeStyle='#aaa';ctx.lineWidth=.8;ctx.fillStyle='#111';ctx.beginPath();ctx.rect(9,-6.4,16,2.8);ctx.fill();ctx.stroke();
  ctx.fillStyle='#2a2a2a';ctx.beginPath();ctx.rect(11,-7.2,7,4.4);ctx.fill();ctx.stroke();
  // braccia e mani normali del mech (sotto busto e spallacci, come in t.k==UK_MECH)
  ctx.fillStyle=col;ctx.strokeStyle='#000';ctx.lineWidth=1;
  ctx.beginPath();ctx.ellipse(7,-8,7,4,.3,0,TAU);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.ellipse(10,9,7,4,-.3,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='#1d1d1d';ctx.strokeStyle='#aaa';ctx.lineWidth=.8;
  ctx.beginPath();ctx.arc(12,-5,3,0,TAU);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(15,6,3,0,TAU);ctx.fill();ctx.stroke();
  // zaino, torso e spallacci sopra alle braccia
  ctx.fillStyle='#333';ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.beginPath();ctx.rect(-13,-6,6,14);ctx.fill();ctx.stroke();
  ctx.fillStyle=col;ctx.strokeStyle='#000';ctx.beginPath();ctx.ellipse(-2,0,8,15,0,0,TAU);ctx.fill();ctx.stroke();
  ctx.strokeStyle='#111';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(0,-9,7,Math.PI,TAU);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(0,9,7,0,Math.PI);ctx.closePath();ctx.fill();ctx.stroke();
  // casco con cresta rossa
  ctx.fillStyle='#434d43';ctx.beginPath();ctx.arc(0,0,7.5,0,TAU);ctx.fill();ctx.strokeStyle='#1c241c';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#d9381e';ctx.beginPath();ctx.rect(-7,-1.6,13,3.2);ctx.fill();
  ctx.fillStyle='#ff2222';circle(5.5,-2.5,1.2);circle(5.5,2.5,1.2);}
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
 for(const s of[-1,1]){mPoly(g,[[-28,s*12],[28,s*12],[30,s*15],[30,s*19],[28,s*22],[-28,s*22],[-30,s*19],[-30,s*15]],'#1c1f24',M[0],1.4);g.fillStyle='#2c3037';for(let x=-22;x<=22;x+=11){g.beginPath();g.arc(x,s*17,3.2,0,TAU);g.fill()}}   // cingoli e ruote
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

function unitBody(t){if(t.vc!=null){actCarBody(t);return}
 if(t.k>=UK_ALN&&t.k<=UK_AST){alnBody(t);return}   // alieni e asteroide (missione Arma biologica)   // mezzo del traffico attivato (polizia, militari)
 ctx.save();ctx.translate(t.x,t.y);const a=t.h||0, c=t.ci!=null?COLS[t.ci][0]:t.sec?(G.alCi!=null?COLS[G.alCi][0]:'#2aa6d9'):((G.mode!=1&&G.aiCi!=null)?COLS[G.aiCi][0]:null);   // sec = AI alleata (guardie, torrette alleate): colore dell'AI alleata (azzurro di riserva)
 const isElite=t.k==UK_ELITE;
 const yr=isElite?31*0.75:(t.k==UK_TANK?34:t.k==UK_APC?28:t.k==UK_TUR?30:t.k==UK_SNIP?26:t.k==UK_JET?30:t.k==UK_KAMI?22:18*MECH_SCALE);
 if(t.ar>0&&t.mi!=null&&!t.plWingman){ctx.strokeStyle='rgba(255,210,63,.7)';ctx.lineWidth=isElite?2.25:3;ctx.beginPath();ctx.arc(0,0,yr,0,TAU);ctx.stroke()}   // corazza: anello solo sui mech con la livrea di un Grunt (asso, wingman) · gli altri la mostrano sul corpo (piastre d'acciaio)
 if(t.sh||(t.shs&&t.shs.some(v=>v<=0))){const r=isElite?yr+4:(t.k==UK_TANK?38:t.k==UK_APC?32:t.k==UK_TUR?34:t.k==UK_SNIP?30:t.k==UK_JET?34:t.k==UK_KAMI?26:22*MECH_SCALE),sa=ctx.globalAlpha;ctx.globalAlpha=sa*(t.sg>0?1:.4);   // scudo: tenue, pieno appena assorbe un colpo (t.sg)
  shieldHex(ctx,r);ctx.strokeStyle='rgba(143,227,255,.7)';ctx.lineWidth=isElite?6:2;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();ctx.globalAlpha=sa}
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
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1.6;ctx.beginPath();
  for(let i=-26+tko;i<=26;i+=6){ctx.moveTo(i,-21);ctx.lineTo(i,-13);ctx.moveTo(i,13);ctx.lineTo(i,21)}ctx.stroke();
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
  // 6. TORRETTE
  g.fillStyle = col;
  g.strokeStyle = '#111';
  g.lineWidth = 1;

  g.beginPath();
  g.arc(-15, -10, 3.5, 0, TAU);
  g.fill();
  g.stroke();
  g.fillRect(-16, -16, 2, 7);
  g.strokeRect(-16, -16, 2, 7);

  g.beginPath();
  g.arc(15, -10, 3.5, 0, TAU);
  g.fill();
  g.stroke();
  g.fillRect(14, -16, 2, 7);
  g.strokeRect(14, -16, 2, 7);

}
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
  if(!noFl){
  ctx.globalAlpha = 0.65 + 0.25 * Math.sin(tN * Math.PI / 125);
  ctx.fillStyle = colPrimary;
  ctx.fillRect(-33, -4, 7, 11);
  ctx.fillRect(26, -4, 7, 11);
  ctx.fillRect(3, 48, 7, 4);
  ctx.fillRect(-10, 48, 7, 4);
  ctx.globalAlpha = 1.0;
  }
  ctx.drawImage(dsSpr(colPrimary, s), DS_X0, DS_Y0, DS_W, DS_H);   // tutto il resto: un'immagine sola
  // LUCI DI NAVIGAZIONE (rossa a sinistra, verde a destra) e lampeggiante bianco sulla coda
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#ff3030'; circle(-29, -14, 2.2); ctx.fillStyle = '#30ff70'; circle(29, -14, 2.2);
  ctx.globalAlpha = 1; ctx.fillStyle = '#ff5a5a'; circle(-29, -14, 0.9); ctx.fillStyle = '#7dffa8'; circle(29, -14, 0.9);
  if (tN % 1300 < 90) { ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffffff'; circle(0, 24, 3); ctx.globalAlpha = 1; circle(0, 24, 1) }   // lampo breve ogni 1,3 s
  ctx.restore();
}
function flyBody(t){if(t.vs!=null){actSkyBody(t);return}   // macchina volante attivata (polizia, cannoniera)
 const k3=t.k==UK_KAMI, c=t.nav?COLS[nvCi()][0]:(G.mode!=1&&G.aiCi!=null)?COLS[G.aiCi][0]:null;    // nav: jet della portaerei, colore proprio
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
 ctx.drawImage(im,-im.width/2,-im.height/2);
 dmgOn(ctx,t,1,0,4,5,.7);   // sangue (omini: segni piccoli)
 if(arm){ctx.scale(.7,.7);ctx.strokeStyle='#aaa';ctx.lineWidth=.8;
  // Arma sul lato destro dell'omino (+y) e arretrata verso il corpo (−x):
  // il receiver entra nel fianco destro, la canna sporge ancora oltre il corpo.
  ctx.translate(-6,10);
  ctx.fillStyle='#111';ctx.beginPath();ctx.rect(8,-2.5,22,5);ctx.fill();ctx.stroke();
  ctx.fillStyle='#2a2a2a';ctx.beginPath();ctx.rect(8,-3.5,12,7);ctx.fill();ctx.stroke();
  if(t.fl>0){ctx.fillStyle='#fff';circle(30,0,5)}}
 ctx.restore()}
// ===== Dirigibile sci-fi (k=7): vista dall'alto. Scafo (rotazione t.h) + tre torrette sul dorso che ruotano insieme (t.thr) =====
function blimpBody(t){const a=t.h||0,thr1=t.thr!=null?t.thr:a,thr2=t.thr2!=null?t.thr2:a,thr3=t.thr3!=null?t.thr3:a,now=performance.now(),ca=Math.cos(a),sa=Math.sin(a),
  c=t.sec?(G.alCi!=null?COLS[G.alCi][0]:'#2aa6d9'):(G.mode!=1&&G.aiCi!=null)?COLS[G.aiCi][0]:'#33496b';
 const S=blmEnemySpr(t,c),D=S.D,sw=D.iw*S.k,sh=D.ih*S.k;   // modello del dirigibile (BLM_ENEMY in AGveh.js), immagine pronta nel colore della fazione
 ctx.save();ctx.translate(t.x+26,t.y+34);ctx.rotate(a);ctx.globalAlpha*=.22;ctx.drawImage(S.sh,-sw/2,-sh/2,sw,sh);ctx.restore();   // ombra lontana: vola alto
 blmSlUnit(t);   // fari di ricerca sotto lo scafo, come i dirigibili civili (AGveh.js)
 if(t.ar>0){ctx.strokeStyle='rgba(255,210,63,.7)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(t.x,t.y,D.L+8,D.Wd+8,a,0,TAU);ctx.stroke()}   // corazza: attorno alla sagoma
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
  else{const im=upImg({id:'sb:'+o.sb,col:c,ic:UPGRADES.find(u=>u.id==SB_TYPES[o.sb].up).ic});if(im.complete&&im.naturalWidth)ctx.drawImage(im,-R0*.65,-R0*.65,R0*1.3,R0*1.3)}}   // icona dell'upgrade che regala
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
 g.fillStyle='#0c1624';SF_P(g,[[14,-7],[14,7],[-18,7],[-21,5],[-21,-5],[-18,-7]],'#0c1624',0);   // tetto in vetro scuro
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
 const tp=kind=='conv'&&M&&M.hi,bw=kind=='conv'?(tp?42:60):34,by=a.y-(kind=='conv'?(tp?24:32):24);
 ctx.fillStyle='#222';ctx.fillRect(a.x-bw/2,by,bw,5);
 ctx.fillStyle='#4aa3ff';ctx.fillRect(a.x-bw/2,by,bw*clamp(a.hp/a.mhp,0,1),5);
 if(kind!='conv'){ctx.fillStyle='#5ee0c0';ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText('VIP',a.x,by-4)}}
function cratSpr(){if(CRAT_S.length)return;
 for(let v=0;v<3;v++)CRAT_S.push((()=>{
  const s=128,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');g.translate(s/2,s/2);const R=rng(311+v);
// alone bruciato esterno (fuliggine scura irregolare, chiazze sparse)
for(let i=0;i<20;i++){const a=R()*TAU,d=s*.14+R()*s*.30,rr=s*.04+R()*s*.06;
 g.fillStyle=['#1c1a18','#2c2a28','#131211','#2c2a28'][i%4];g.globalAlpha=.4+.4*R();
 g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,rr,0,TAU);g.fill()}
  g.globalAlpha=1;
// cratere centrale (cenere nera, doppio strato)
g.fillStyle='#100e0c';g.beginPath();g.arc(0,0,s*.24,0,TAU);g.fill();
g.fillStyle='#1e1815';g.beginPath();g.arc(0,0,s*.19,0,TAU);g.fill();
  // anello bruciato (grigio scuro caldo, chiazze a raggiera)
for(let i=0;i<22;i++){const a=i/22*TAU+R()*.2,d=s*.24+R()*s*.06;
 g.fillStyle=i%3===0?'#4a4744':i%3===1?'#383634':'#5e5a56';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,s*.035+R()*s*.015,0,TAU);g.fill()}
  // detriti e macerie (ruggine, carbone, cenere grigia)
for(let i=0;i<28;i++){const a=R()*TAU,d=s*.12+R()*s*.26;
 g.fillStyle=['#6a5a4a','#4a3e34','#7a6a5a','#242018','#7a7570'][i%5];g.globalAlpha=.5+.5*R();
 g.fillRect(Math.cos(a)*d-1.5,Math.sin(a)*d-1.5,2+R()*3,2+R()*3)}
  g.globalAlpha=1;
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
const CIVS={},CIV_BEAM=34;   // CIV_BEAM: quanto escono i fari dal muso (le immagini si allargano da entrambi i lati, così il centro non cambia)
// fari e luci rosse del traffico al crepuscolo, dentro l'immagine dell'auto: in partita non costano nulla
function civLights(cv,t){const g=cv.getContext('2d'),l=(t.l||t.w-6)/2,w=(t.h-8)/2;g.save();g.setTransform(CIV_SV,0,0,CIV_SV,cv.width/2,cv.height/2);g.globalCompositeOperation='destination-over';
 for(const s of[-1,1]){const y=s*w*.55,G2=g.createLinearGradient(l-2,0,l+CIV_BEAM-3,0);G2.addColorStop(0,'rgba(255,238,196,.5)');G2.addColorStop(1,'rgba(255,230,180,0)');g.fillStyle=G2;g.beginPath();g.moveTo(l-2,y-1.5);g.lineTo(l+CIV_BEAM-3,y-7);g.lineTo(l+CIV_BEAM-3,y+7);g.lineTo(l-2,y+1.5);g.closePath();g.fill()}
 g.globalCompositeOperation='source-over';for(const s of[-1,1]){g.fillStyle='#fff3cf';g.fillRect(l-1.8,s*w*.6-1.4,1.8,2.8);g.fillStyle='rgba(255,50,36,.35)';g.beginPath();g.arc(-l,s*w*.6,3.4,0,TAU);g.fill();g.fillStyle='#ff4a36';g.fillRect(-l,s*w*.6-1.6,1.6,3.2)}g.restore()}
// pezzi comuni: ombra, ruote (xs = centri, w = larghezza carrozzeria), carrozzeria
const CIV_WH=(g,xs,w)=>{g.fillStyle='#111';for(const x of xs){g.fillRect(x-4,-w/2-3,8,4);g.fillRect(x-4,w/2-1,8,4)}};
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
 militare:g=>{g.fillStyle='#ffb02e';g.fillRect(29,-8.5,1.4,1.4);g.fillRect(29,7.1,1.4,1.4);SF_GL(g,-30,-10.6,8,-10.6,'#7dff8a',.4)}};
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
 militare:(g,col)=>{SF_SH(g,SF_BOX(62,22,3));CIV_WH(g,[-22,-8,22],22);
  SF_P(g,SF_BOX(42,20,3,-10),shade(col,-.12));   // cassone corazzato
  SF_P(g,SF_BOX(36,14,2,-10),shade(col,-.25),0);SF_PL(g,[[[-22,-7],[-22,7]],[[-12,-7],[-12,7]],[[-2,-7],[-2,7]]]);
  g.fillStyle='rgba(0,0,0,.18)';for(const[x,y]of[[-26,-4],[-17,3],[-6,-5],[3,2]]){g.beginPath();g.ellipse(x,y,3,1.8,.6,0,TAU);g.fill()}   // mimetica
  SF_P(g,[[31,-6],[31,6],[28,9],[13,9],[13,-9],[28,-9]],col);g.fillStyle='#16202a';g.fillRect(24,-7,3,14);g.fillStyle='#222';g.beginPath();g.arc(17,0,3.2,0,TAU);g.fill()}
};
// ===== mezzi del traffico attivati (polizia e militari colpiti: civWake in AGsim.js) =====
// unità APC con u.vc = immagine del traffico: si disegna il mezzo com'era, più una torretta che ruota per conto suo (u.thr) e, per la polizia, il lampeggiante acceso
// ctx è già in scala uSc(UK_APC) = US×VK, la stessa delle auto del traffico: l'immagine pronta (CIVS.v) si disegna così com'è
const ACT_LAMP={polizia:['rgba(60,120,255,.55)','rgba(255,60,60,.55)'],ambulanza:['rgba(255,255,255,.6)','rgba(255,60,60,.55)'],pompieri:['rgba(255,170,40,.6)','rgba(60,120,255,.55)']};
function actCarBody(t){civSpr();const im=CIVS.v[t.vc],T=CIV_VT[t.vc];if(!im||!T)return;const A=CIV_ARM[T.n]||{pv:0},a=t.h||0,S=CIV_SV,pv=A.pv*S;
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(a);ctx.drawImage(im,-im.width/2,-im.height/2);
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
 const mk=(w,h,f,s)=>{s=s||1;const c=document.createElement('canvas');c.width=Math.ceil(w*s);c.height=Math.ceil(h*s);const g=c.getContext('2d');g.translate(c.width/2,c.height/2);g.scale(s,s);f(g);return c};
 CIVS.p=[];CIVS.v=[];CIVS.s=[];CIVS.x={};CIVS.L=[];   // x: omini a tema (xPedArt in AGmapX.js) · L: omini con un "aspetto" (civLook, qui sotto)
 CIVS.mk=mk;   // gli omini si creano al bisogno (vedi civPed)
 const dk=duskOn();for(const t of CIV_VEH)for(const col of t.cols){const bm=dk?CIV_BEAM:0,cv=mk(t.w+2*bm,t.h+(dk?8:0),g=>{civArt(t.n)(g,col);civEm(g,t.n,col)},CIV_SV);if(dk){duskTint(cv,[.6,.66,.8]);civLights(cv,t);const g=cv.getContext('2d');g.save();g.setTransform(CIV_SV,0,0,CIV_SV,cv.width/2,cv.height/2);civEm(g,t.n,col);g.restore()}CIVS.v.push(cv)}   // le parti luminose si ridisegnano dopo l'oscuramento: restano accese   // veicoli vista dall'alto, prua verso +x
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
 const im=CIVS.v[CIV.c[i]],s=US*VK,B=CIV_VL[CIV.c[i]]*s*1.25,h=CIV.H[i],sl=pcsShot(0,B,PCS_K[0].n,g=>{g.rotate(h);g.scale(s,s);g.drawImage(im,-im.width/2,-im.height/2)});if(sl)pcsThrow(0,sl,x,y,B,PCS_K[0].n,B*2.4,9)}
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
// omino visto dall'alto: b = colore del vestito, h = colore della testa (indici di COLS), fr = fotogramma di passo;
// noRightArm = true → non disegna l'arto destro animato (y=+5.5): usato dagli infiltrati con l'arma estratta.
// i = indice del civile (nei temi con pa, un omino ogni N ha un altro disegno) · temi con ped (THEMES): tuta spaziale, sub, equipaggio (xPedArt in AGmapX.js)
// lk = aspetto (civLook): capelli lunghi, vestito, cappotto, cappuccio, cappello, zaino, borsa, giacca al neon, ombrello · senza lk (o divise di militari e operai): l'omino di sempre
function civPed(b,h,fr,noRightArm,i,lk){const k=((b*CPAL.length+h)*2+fr)+(noRightArm?1000:0),st=typeof xPedK==='function'?xPedK(i):0;
 if(st){if(st<0)return xFish(b,h,fr);const X=CIVS.x||(CIVS.x={}),kk=st*4096+k;return X[kk]||(X[kk]=xPedArt(st,b,h,fr,noRightArm))}   // immagine pronta, rifatta solo al cambio di tema (civSpr)
 if(lk!=null&&b<COLS.length){if(noRightArm&&PED_LOOKS[lk].s===9)lk%=PED_LN;const kl=((lk*CPAL.length+b)*2+fr)*2+(noRightArm?1:0),L=CIVS.L||(CIVS.L=[]);   // armato: niente ombrello
  return L[kl]||(L[kl]=duskPed(CIVS.mk(17,17,g=>pedLook(g,PED_LOOKS[lk],CPAL[b],fr,noRightArm),CIV_SP)))}
 return CIVS.p[k]||(CIVS.p[k]=duskPed(CIVS.mk(14,14,g=>{
  g.fillStyle='#222';g.beginPath();
  g.ellipse(fr?2:-2,-5.5,1.7,1.1,0,0,TAU);                    // arto sinistro (sempre)
  if(!noRightArm)g.ellipse(fr?-2:2,5.5,1.7,1.1,0,0,TAU);      // arto destro solo se non è l'infiltrato armato
  g.fill();
  g.fillStyle=CPAL[b];g.strokeStyle='#111';g.lineWidth=.8;g.beginPath();g.ellipse(0,0,3,5.5,0,0,TAU);g.fill();g.stroke();
  g.fillStyle=CPAL[h];g.strokeStyle='#111';g.lineWidth=.8;g.beginPath();g.arc(1,0,2.6,0,TAU);g.fill();g.stroke()},CIV_SP)))}
// ===== aspetti degli omini in città: tabella fissa (dal seed del codice, uguale ovunque), scelta per civile da civLook · solo grafica locale, niente rete =====
// stili: 0 classico · 1 capelli lunghi · 2 vestito con gonna e capelli lunghi · 3 cappotto lungo · 4 felpa col cappuccio · 5 cappello a tesa · 6 zaino · 7 borsa a mano · 8 giacca scura con strisce al neon · 9 ombrello (solo con la pioggia)
const PED_HAIR=['#16110d','#2e1c12','#4a2c18','#6b4423','#a0703a','#d9b45a','#ecd88a','#8a2a18','#c4c4cc','#ff3ad8','#3cdcff','#7dff8a'];   // nero, castani, biondi, rosso, grigio, tinte al neon
const PED_SKIN=['#f2cfb0','#e0ac84','#b97a50','#8a5434','#5c3820'];
const PED_ACC=['#24262c','#3a3f48','#5b3a22','#7a5a34','#8c1f2a','#1f3a66','#2f4a2f','#c9c2ae','#e6e8ec','#4a2a5e'];   // cappotti, zaini, borse, cappelli
const PED_NEON=['#3cdcff','#ff3ad8','#ffe14d','#7dff8a','#ff6a3a'];
const PED_UMB=['#1c1d22','#8c1f2a','#1f3a66','#e8e2d4','#3cdcff','#ff3ad8','#ffd23f','#2f4a2f'];
const PED_LOOKS=(()=>{const R=rng(5150),L=[],W=[18,16,10,12,10,8,10,8,8],sw=W.reduce((a,b)=>a+b,0),pk=a=>a[R()*a.length|0];
 for(let n=0;n<48;n++){let x=R()*sw,st=0;for(;st<W.length-1;st++){x-=W[st];if(x<0)break}
  L.push({s:st,hc:R()<.85?pk(PED_HAIR.slice(0,9)):pk(PED_HAIR.slice(9)),sk:pk(PED_SKIN),ac:pk(PED_ACC),ne:pk(PED_NEON),sc:.92+R()*.16})}
 for(let n=0;n<8;n++)L.push({s:9,hc:pk(PED_HAIR.slice(0,9)),sk:pk(PED_SKIN),ac:PED_UMB[n],ne:pk(PED_NEON),sc:.95+R()*.1});
 return L})();
const PED_LN=48;   // aspetti senza ombrello (gli ultimi 8 hanno l'ombrello)
// aspetto del civile i (o dell'infiltrato con questo id): numero fisso dall'indice e dal seed · con la pioggia un omino su quattro apre l'ombrello
function civLook(i){let h=Math.imul((i|0)^0x27d4eb2f,0x9e3779b1)^((M&&M.seed)|0);h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h>>>=0;
 return WX.rain&&(h&3)===0?PED_LN+((h>>>3)&7):(h>>>5)%PED_LN}
// disegno di un aspetto (14 × 14 unità, testa verso +x come l'omino classico)
function pedLook(g,L,body,fr,nra){const S=L.s,dk='#111',sh=shade(body,-.35);g.scale(L.sc,L.sc);g.lineWidth=.8;g.strokeStyle=dk;
 const el=(x,y,rx,ry,f,st)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=f;g.fill();if(st)g.stroke()};
 const arms=c=>{g.fillStyle=c;g.beginPath();g.ellipse(fr?2:-2,-5.5,1.7,1.1,0,0,TAU);if(!nra)g.ellipse(fr?-2:2,5.5,1.7,1.1,0,0,TAU);g.fill()};
 const head=()=>{el(1,0,2.5,2.5,L.hc,1)};   // capelli corti visti dall'alto
 if(S===9){arms('#222');el(0,0,3,5.5,body,1);head();   // ombrello: copre quasi tutto l'omino
  g.globalAlpha=.94;el(.6,0,6.3,6.3,L.ac,1);g.globalAlpha=1;g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.5;g.beginPath();for(let a=0;a<8;a++){const c=Math.cos(a*TAU/8),s=Math.sin(a*TAU/8);g.moveTo(.6,0);g.lineTo(.6+c*6.2,s*6.2)}g.stroke();
  el(.6,0,.7,.7,'#ddd',0);return}
 if(S===2){arms(L.sk);el(-.6,0,4.3,5,body,1);g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=.5;g.beginPath();g.ellipse(-.6,0,3.3,4,0,0,TAU);g.stroke();g.strokeStyle=dk;g.lineWidth=.8;   // gonna larga
  el(.2,0,2.2,3.8,shade(body,.25),1);el(-1.6,0,2.8,2.4,L.hc,0);el(1,0,2.3,2.3,L.hc,1);return}   // spalle, capelli lunghi sulla schiena
 if(S===3){arms(shade(L.ac,-.3));el(-1.6,0,2.6,4.8,shade(L.ac,-.25),0);el(-.3,0,3.4,5.8,L.ac,1);   // cappotto lungo: falde dietro, bavero
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.6;g.beginPath();g.moveTo(2.4,-2.4);g.lineTo(1,0);g.lineTo(2.4,2.4);g.stroke();g.strokeStyle=dk;g.lineWidth=.8;head();return}
 if(S===4){arms(sh);el(0,0,3,5.5,body,1);el(.6,0,2.9,2.8,sh,1);el(2.2,0,1,1.5,L.sk,0);return}   // cappuccio del colore della felpa, viso appena visibile
 if(S===5){arms('#222');el(0,0,3,5.5,body,1);el(1,0,3.7,3.7,L.ac,1);el(1,0,2.1,2.1,shade(L.ac,-.3),0);g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=.5;g.beginPath();g.arc(1,0,2.1,0,TAU);g.stroke();return}   // cappello a tesa larga
 if(S===8){arms('#18181c');el(0,0,3,5.5,'#1c1d24',1);g.strokeStyle=L.ne;g.lineWidth=.9;g.beginPath();g.moveTo(-.6,-5);g.lineTo(-.6,5);g.moveTo(1.6,-3.6);g.lineTo(1.6,3.6);g.stroke();g.strokeStyle=dk;g.lineWidth=.8;head();return}   // giacca scura con strisce luminose
 arms('#222');
 if(S===6){g.fillStyle=L.ac;g.beginPath();g.roundRect(-5,-3,3.2,6,1.2);g.fill();g.stroke()}   // zaino sulla schiena
 el(0,0,3,5.5,body,1);
 if(S===7&&!nra){g.fillStyle=L.ac;g.beginPath();g.roundRect(fr?-3.4:.4,5.4,3.2,2.2,.6);g.fill();g.stroke()}   // borsa nella mano destra
 if(S===1){el(-2,0,3.3,2.7,L.hc,1);el(1,0,2.4,2.4,L.hc,1);return}   // capelli lunghi che scendono sulle spalle
 head()}
const duskPed=cv=>{if(duskOn())duskTint(cv,[.72,.76,.86]);return cv};   // omini al crepuscolo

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
 const tko=(((v.wk||0)%6)+6)%6;ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1.6;ctx.beginPath();
 for(let i=-26+tko;i<=26;i+=6){ctx.moveTo(i,-21);ctx.lineTo(i,-13);ctx.moveTo(i,13);ctx.lineTo(i,21)}ctx.stroke();   // maglie che scorrono quando si muove
 dmgOn(ctx,v,0,0,20,11,1.6);
 ctx.restore();
 ctx.save();ctx.rotate(tu);
 enSpr('tt02'+ac,50,1,g=>enTankTur(g,ac,0,2));
 if(fl>0){ctx.fillStyle='#fff';circle(48,0,7)}
 ctx.restore()}
// escavatore: sottocarro a cingoli (con lo scafo) e torretta girevole con cabina, motore, contrappeso e braccio con la pala (tu = verso della pala) · sw = colpo di pala in corso (0..1)
// sottocarro e torretta sono immagini pronte (enSpr: una per colore, ingrandimento e crepuscolo); dal vivo restano le maglie dei cingoli, il braccio (si allunga nel colpo) e il lampeggiante
function exUnder(g,col){const M=enM();
 for(const s of[-1,1]){mPoly(g,[[-27,s*12],[27,s*12],[30,s*15],[30,s*19],[27,s*23],[-27,s*23],[-30,s*19],[-30,s*15]],'#1c1f24',M[0],1.4);
  g.fillStyle='#2c3037';for(let x=-21;x<=21;x+=10.5){g.beginPath();g.arc(x,s*17.5,3.3,0,TAU);g.fill()}g.fillStyle='#3d434b';for(const x of[-26,26]){g.beginPath();g.arc(x,s*17.5,4,0,TAU);g.fill()}}   // cingoli: rulli e ruote motrici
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
function artWalker(v,col,h,tu,fl,ma,me){ma=ma||0;me=me||0;const c=ctx,ph=Math.asin(Math.sin((v.wk||0)/(WALKER_K*vehDrawScale(VEH_T[v.k]))))*2/Math.PI,s1=ph*WALKER_A,s2=-ph*WALKER_A;   // onda triangolare: piedi fermi sul terreno · ma = rotazione del braccio della pinza durante il colpo (rispetto alla torretta) · me = allungamento
 c.save();c.rotate(h);
 c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(2,0,32,28,0,0,TAU);c.fill();   // ombra
 for(const[sy,sx]of[[-1,s1],[1,s2]]){
  mRect(c,-8+sx*.4,sy*15-5,16,10,'#2b2e33','#000',1);                  // coscia
  c.save();c.translate(sx,sy*24);
  mPoly(c,[[-19,-7],[12,-8],[25,-3],[25,3],[12,8],[-19,7],[-22,0]],'#3a3e45','#000',1.2);   // piede (sporge davanti e dietro al torso)
  mLine(c,-4,-7,-4,7,'rgba(0,0,0,.5)',1);mRect(c,16,-5.5,9,2.6,'#1c1e22');mRect(c,16,2.9,9,2.6,'#1c1e22');mRect(c,-22,-2,4,4,'#1c1e22');   // dita e sperone
  c.restore()}
 mEll(c,0,0,10,23,0,'#2b2e33','#000',1.2);                              // bacino
 c.restore();
 c.save();c.rotate(tu);
 mRect(c,14,-6,10,12,'#2a2a2a','#888',1);                               // mozzo del cannone rotante (sotto l'abitacolo)
 mRect(c,22,-4.5,26,9,'#3c3c3c','#000',1);
 for(let i=0;i<4;i++)mLine(c,22,-3.2+i*2.15,48,-3.2+i*2.15,'#111',1.1);  // canne
 mRect(c,46,-5.5,3,11,'#222','#000',.8);
 // braccia (sotto lanciarazzi e corpo): spalla, avambraccio e mano · sinistro fermo (guardia), destro con la pinza della mischia (ruota lungo l'arco del colpo e si allunga)
 // braccio: spallaccio a lamelle, braccio con telaio e pistone idraulico, gomito a disco, avambraccio corazzato telescopico (si allunga nel colpo: e), tubi, spia
 // sinistro: pugno meccanico a tre nocche (guardia) · destro: pinza a tre lame con il filo incandescente durante il colpo (e>0) · sy: lato (il disegno è speculare)
 const arm=(sy,a,e,claw)=>{c.save();c.translate(4,sy*24);c.rotate(a);c.scale(1,sy);const dk=shade(col,-.2),dk2=shade(col,-.38),hot=e>0||ma;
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
  c.restore()};
 arm(-1,-.08,0,0);arm(1,.08+ma,me,1);
 for(const sy of[-1,1]){                                                 // pod di missili sulle spalle
  mRect(c,-14,sy<0?-36:20,28,16,shade(col,-.25),'#000',1.4);
  for(let r=0;r<2;r++)for(let k=0;k<4;k++){const x=-8+k*6.5,y=(sy<0?-31.5:24.5)+r*7;mEll(c,x,y,2.3,2.3,0,'#111');mEll(c,x,y,1.1,1.1,0,'#e53a2a')}}
 mPoly(c,[[-21,-18],[8,-21],[21,-10],[23,10],[8,21],[-21,18],[-26,0]],col,'#000',1.6);   // corpo corazzato
 mPoly(c,[[-15,-11],[4,-14],[13,-6],[13,6],[4,14],[-15,11]],shade(col,.14),'rgba(0,0,0,.6)',1);
 mPoly(c,[[13,-7],[22,-4],[22,4],[13,7]],'#5fc8ff','#0a2030',1);        // abitacolo
 mEll(c,17,-3,2,1,0,'rgba(255,255,255,.7)');
 for(const y of[-9,0,9])mRect(c,-26,y-2,5,4,'#222');                    // sfiati posteriori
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
// Nettuno: motoslitta (pattino davanti, cingolo dietro) · fondale: scooter subacqueo con elica intubata · stazione orbitale: jetbike con propulsori accesi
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
 if(th==='crawl'){sh();rr(-14,-4,13,8,2,'#2a2d32',1);g.fillStyle='#4a4f57';for(let x=-13;x<-1;x+=2)g.fillRect(x,-4,1,8);   // Nettuno: motoslitta, cingolo dietro, pattino davanti
  rr(7,-1.4,9,2.8,1.4,'#b8c4d0',1);g.strokeStyle='#b8c4d0';g.lineWidth=1;g.beginPath();g.moveTo(15,-1.4);g.quadraticCurveTo(17,0,15,1.4);g.stroke();
  rr(-10,-3,18,6,2.5,col,1);rr(-6,-2,7,4,1.5,'#16181c',0);rr(3,-3.4,4,6.8,1.5,'rgba(170,220,255,.6)',0);bar(4,6);return}
 if(th==='sub'){g.globalAlpha=.6;sh();g.globalAlpha=1;   // fondale: scooter subacqueo, siluro con elica intubata
  el(-12,0,3,4.6,'#2a2d32',1);g.strokeStyle='#8a939e';g.lineWidth=.8;g.beginPath();g.moveTo(-12,-4);g.lineTo(-12,4);g.moveTo(-14.5,0);g.lineTo(-9.5,0);g.stroke();
  el(0,0,11,3.6,col,1);el(3,0,5,2.4,shade(col,.3),0);el(9,0,2.4,2.2,'#bfe8ff',1);g.fillStyle='#ffe14d';g.fillRect(10.5,-.6,1.4,1.2);bar(5,5.5);return}
 if(th==='hover'){sh();for(const y of[-3.2,3.2]){rr(-15,y-1.6,8,3.2,1.4,'#2a2d32',1);el(-15.5,y,1.8,1.5,'#7fe3ff',0)}   // stazione orbitale: jetbike con due propulsori accesi
  g.beginPath();g.moveTo(14,0);g.lineTo(6,-3.6);g.lineTo(-10,-3);g.lineTo(-12,0);g.lineTo(-10,3);g.lineTo(6,3.6);g.closePath();g.fillStyle=col;g.fill();g.strokeStyle=dk;g.lineWidth=.8;g.stroke();
  rr(-6,-1.8,8,3.6,1.5,'#16181c',0);el(7,0,3,1.8,'#9fd8ff',1);g.strokeStyle='rgba(120,235,255,.8)';g.lineWidth=.7;g.beginPath();g.moveTo(-9,0);g.lineTo(12,0);g.stroke();return}
 sh();for(const x of[-11.5,11.5])rr(x-4,-1.7,8,3.4,1.6,'#111',0);   // Città: moto stradale (ruote, serbatoio, sella, scarico, manubrio, faro, neon)
 g.fillStyle='#8a939e';g.fillRect(-12,2,9,1.2);   // scarico
 rr(-8,-2.4,15.5,4.8,2.2,col,1);rr(-7,-1.8,6.5,3.6,1.6,'#1a1a1c',0);el(3,0,3.4,2.5,shade(col,.25),0);
 g.strokeStyle='rgba(60,220,255,.85)';g.lineWidth=.6;g.beginPath();g.moveTo(-8,2.6);g.lineTo(8,2.6);g.moveTo(-8,-2.6);g.lineTo(8,-2.6);g.stroke();
 bar(7,5.5);el(12.6,0,1.2,1.5,'#fff6c0',0);g.fillStyle='#ff3b3b';g.fillRect(-13,-.8,1.2,1.6)}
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
function alnSpr(i){if(ALN_SPR[i])return ALN_SPR[i];const fr=[],R0=ALN_R[i];for(let f=0;f<ALN_F;f++){const[c,g]=alnCv(R0);ALN_DRAW[i](g,f);alnGrime(g,R0,i);fr.push(c)}return ALN_SPR[i]=fr}
// sporco e ombre sopra il disegno (solo dove c'è il mostro): macchie scure, granelli chiari, bordi più scuri · toglie l'aspetto "da cartone"
function alnGrime(g,R0,i){const R=rng(501+i*17);g.save();g.globalCompositeOperation='source-atop';
 for(let k=0;k<R0*9;k++){const x=(R()*2-1)*R0,y=(R()*2-1)*R0,r=.25+R()*1.1;g.fillStyle=R()<.75?`rgba(0,0,0,${.12+R()*.22})`:`rgba(255,240,220,${.05+R()*.08})`;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 const G0=g.createRadialGradient(0,0,R0*.25,0,0,R0);G0.addColorStop(0,'rgba(0,0,0,0)');G0.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=G0;g.fillRect(-R0,-R0,R0*2,R0*2);g.restore()}
function alnBody(t){if(t.k===UK_AST){astBody(t);return}const i=t.k-UK_ALN,fr=alnSpr(i),R=ALN_R[i],f=((performance.now()*ALN_RATE[i]/1000+t.id*1.7)|0)%ALN_F,sk=UT[t.k].r/[20,22,36,22,30][i];
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.h||0);if(sk!==1)ctx.scale(sk,sk);ctx.drawImage(fr[f],-R,-R,R*2,R*2);ctx.restore()}
// ===== ASTEROIDE: roccia porosa piena di cavità, venature organiche che escono dai buchi · bagliore delle cavità a parte (pulsa) =====
const AST={c:null,gl:null,rb:null,cav:null};
function astMk(){if(AST.c)return;const R=UT[UK_AST].r/US*1.0,RR=R*1.12,Rs=rng(7177),pts=[],N=34;   // R in unità di disegno (il disegno si scala con uSc come le altre unità)
 for(let i=0;i<N;i++){const a=i/N*TAU,r=R*(.86+Rs()*.16+Math.sin(a*3+1)*.04);pts.push([Math.cos(a)*r,Math.sin(a)*r])}
 const cav=[];for(let i=0;i<16;i++){const a=Rs()*TAU,d=Math.sqrt(Rs())*R*.72,r=R*(.06+Rs()*.11);cav.push([Math.cos(a)*d,Math.sin(a)*d,r,Rs()*TAU])}AST.cav=cav;
 let[c,g]=alnCv(RR);AST.c=c;
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0]*1.06+6,p[1]*1.06+8));g.fill();   // alone scuro sul fondo del cratere
 g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));g.closePath();
 const RG=g.createRadialGradient(-R*.35,-R*.4,R*.1,0,0,R*1.05);RG.addColorStop(0,'#9a8f84');RG.addColorStop(.55,'#5b524a');RG.addColorStop(1,'#231e1c');g.fillStyle=RG;g.fill();
 g.save();g.clip();
 for(let i=0;i<70;i++){const a=Rs()*TAU,d=Math.sqrt(Rs())*R,r=R*(.02+Rs()*.06);g.fillStyle=Rs()<.5?'rgba(30,24,22,.35)':'rgba(170,160,150,.18)';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,r,0,TAU);g.fill()}   // granulosità
 g.strokeStyle='rgba(20,15,14,.55)';g.lineWidth=2.2;for(let i=0;i<10;i++){let a=Rs()*TAU,d=Rs()*R*.8,x=Math.cos(a)*d,y=Math.sin(a)*d;g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++){a+=Rs()-.5;x+=Math.cos(a)*R*.12;y+=Math.sin(a)*R*.12;g.lineTo(x,y)}g.stroke()}   // crepe
 for(const q of cav){const[x,y,r,a]=q;   // cavità: bordo chiaro, buio, fondo che brilla (il bagliore vero è nell'altro strato)
  g.fillStyle='rgba(190,180,170,.35)';alnEl(g,x-r*.15,y-r*.2,r*1.18,r*.98,a);g.fill();
  g.fillStyle='#0e0a10';alnEl(g,x,y,r,r*.82,a);g.fill();
  const H=g.createRadialGradient(x+r*.1,y+r*.1,0,x,y,r*.75);H.addColorStop(0,'rgba(200,120,255,.9)');H.addColorStop(1,'rgba(60,10,90,0)');g.fillStyle=H;alnEl(g,x,y,r*.75,r*.6,a);g.fill()}
 g.strokeStyle='#5a1a7a';g.lineWidth=3;   // venature organiche che escono dai buchi
 for(const q of cav){if(q[2]<R*.1)continue;let a=q[3],x=q[0],y=q[1];g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){a+=(Rs()-.5)*1.2;x+=Math.cos(a)*R*.08;y+=Math.sin(a)*R*.08;g.lineTo(x,y)}g.stroke()}
 g.strokeStyle='#b04dff';g.lineWidth=1;for(const q of cav){if(q[2]<R*.1)continue;g.beginPath();g.arc(q[0],q[1],q[2]*1.05,q[3],q[3]+2);g.stroke()}
 g.restore();
 g.strokeStyle='#1a1514';g.lineWidth=3;g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));g.closePath();g.stroke();
 [c,g]=alnCv(RR);AST.gl=c;g.globalCompositeOperation='lighter';   // strato del bagliore
 for(const q of cav){const[x,y,r]=q,G1=g.createRadialGradient(x,y,0,x,y,r*1.9);G1.addColorStop(0,'rgba(230,170,255,.85)');G1.addColorStop(.4,'rgba(176,77,255,.45)');G1.addColorStop(1,'rgba(120,40,255,0)');g.fillStyle=G1;g.beginPath();g.arc(x,y,r*1.9,0,TAU);g.fill()}
 [c,g]=alnCv(RR);AST.rb=c;   // macerie quando è distrutto
 for(let i=0;i<46;i++){const a=Rs()*TAU,d=Math.sqrt(Rs())*R*1.05,r=R*(.04+Rs()*.11);g.fillStyle=['#4a423c','#6b625a','#2d2724','#57504a'][i%4];g.beginPath();for(let k=0;k<6;k++){const b=k/6*TAU,rr=r*(.7+Rs()*.5);g.lineTo(Math.cos(a)*d+Math.cos(b)*rr,Math.sin(a)*d+Math.sin(b)*rr)}g.fill()}
 for(const q of cav)if(Rs()<.5){g.fillStyle='rgba(90,26,122,.7)';alnEl(g,q[0],q[1],q[2]*.8,q[2]*.5,q[3]);g.fill()}}
function astBody(t){astMk();const R=UT[UK_AST].r/US*1.12,now=performance.now(),p=.5+.5*Math.sin(now*.0024),a0=ctx.globalAlpha;
 ctx.drawImage(AST.c,t.x-R,t.y-R,R*2,R*2);ctx.globalAlpha=a0*(.45+.55*p);ctx.drawImage(AST.gl,t.x-R,t.y-R,R*2,R*2);ctx.globalAlpha=a0;
 if(t.sh||(t.shs&&t.shs.some(v=>v<=0))){const r=R*1.06,q=.5+.5*Math.sin(now*.004);   // scudi carichi: cupola esagonale grande quanto la roccia, sopra il disegno
  ctx.globalAlpha=a0*(.75+.25*q);ctx.drawImage(astShield(),t.x-r,t.y-r,r*2,r*2);
  ctx.strokeStyle='rgba(143,227,255,'+(.55+.3*q)+')';ctx.lineWidth=7;ctx.beginPath();ctx.arc(t.x,t.y,r-4,0,TAU);ctx.stroke();
  ctx.strokeStyle='rgba(220,248,255,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.x,t.y,r-4,now*.0012,now*.0012+1.4);ctx.stroke();ctx.globalAlpha=a0}}
// cupola degli scudi dell'asteroide: celle esagonali piccole rispetto al raggio (lo scudo del bersaglio d'élite, ingrandito, avrebbe celle enormi)
let AST_SH=null;
function astShield(){if(AST_SH)return AST_SH;const S=512,R=S/2,h=22,w=h*Math.sqrt(3),c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
 x.beginPath();x.arc(R,R,R-1,0,TAU);x.clip();
 const G0=x.createRadialGradient(R,R,R*.55,R,R,R);G0.addColorStop(0,'rgba(143,227,255,.05)');G0.addColorStop(1,'rgba(143,227,255,.32)');x.fillStyle=G0;x.fillRect(0,0,S,S);   // velo azzurro, più denso sul bordo (effetto cupola)
 x.strokeStyle='rgba(160,235,255,.45)';x.lineWidth=2.5;x.beginPath();
 for(let row=-1;row*h*1.5<S+h;row++)for(let col=-1;col*w<S+w;col++){const cx=col*w+(row&1?w/2:0),cy=row*h*1.5;
  for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3,px=cx+Math.cos(a)*h,py=cy+Math.sin(a)*h;k?x.lineTo(px,py):x.moveTo(px,py)}x.closePath()}
 x.stroke();return AST_SH=c}
// ===== macchie di liquido alieno a terra: FIFO di ALN_GOO_MAX, una immagine pronta per tipo (3 varianti) =====
const ALN_GOO=[],ALN_GOO_S=[];
function alnGoo(u){if(u.k===UK_AST)return;ALN_GOO.push({x:u.x,y:u.y,i:u.k-UK_ALN,v:Math.random()*3|0,a:Math.random()*TAU,r:UT[u.k].r*1.7});if(ALN_GOO.length>ALN_GOO_MAX)ALN_GOO.shift()}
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
