'use strict';
/* AIRGRUNT · AGmapX.js — MAPPE SPECIALI · DISEGNO (la generazione sta nel generatore: AGgenCat.js, AGgen.js, AGgenIn.js).
     PARTE 1  DISEGNO COMUNE E INTERNI: muri, porte, arredi in cache e pittura dello sfondo
     PARTE 2  ESTERNI ALIENI: pittura e disegni di luna, Marte, Tritone, fondale, stazione orbitale, e il ponte orbitale in partita
     PARTE 3  SUPERARMA (missione 18): forte, cannone, generatori, scudo, sparo finale */

/* ═══ PARTE 1 ═══ MAPPE SPECIALI · DISEGNO: oggetti degli interni (muri, porte, arredi in cache) e pittura dello sfondo.
   Parte comune (temi, geometria, regole di gioco) all'inizio di AGmap.js: si carica prima di questo file. */

// ===== 7) disegno degli oggetti =====
// muri e porte: pochi rettangoli disegnati al volo · gli altri oggetti: immagini pronte in cache (stessa immagine per oggetti uguali)
function thDraw(o,f,lod){const t=o.th;
 if(t=='wall'){xDrawWall(o,lod);return}
 if(t=='door'){xDrawDoor(o,f,lod);return}
 if(t=='bwall'||t=='partition'){xDrawBWall(o,f,lod);return}   // muri interni: distruttibili, a lastre, si crepano
 const s=xSprite(o),w=s.width/XS,h=s.height/XS;ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);ctx.drawImage(s,-w/2,-h/2,w,h);
if(t=='xexc'){if(!o.dead){const W2=xexcWheel(o),R=W2.R,wx=o.w/2-o.h*.38-2;ctx.save();ctx.translate(wx,0);ctx.rotate((performance.now()/1000*XEXC_SPIN+(o.id|0))%TAU);ctx.drawImage(W2,-R,-R,2*R,2*R);ctx.restore()}xexcLive(o)}   // escavatore gigante: lampioni e fari di ricerca dal vivo
 if(f<.95&&!o.ind)crack(o,f,o.w*.3,o.h*.3);if(o.bar||o.vipB||o.tg||o.rb||o.arm||o.sb)drawMark(o);ctx.restore()}
function xDrawWall(o,lod){const P=XP[M.th],C=o.wk?P.wall:P.wallO,c=ctx,hw=o.w/2,hh=o.h/2;c.save();c.translate(o.x,o.y);c.rotate(o.a);
 c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-hw+3,-hh+5,o.w,o.h);
 c.fillStyle=C[0];c.fillRect(-hw,-hh,o.w,o.h);c.fillStyle=C[1];c.fillRect(-hw+3,-hh+3,o.w-6,o.h-6);c.fillStyle=C[2];c.fillRect(-hw+3,-hh+3,o.w-6,3);
 if(lod){c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1.5;c.beginPath();for(let x=-hw+40;x<hw-10;x+=80){c.moveTo(x,-hh+3);c.lineTo(x,hh-3)}c.stroke();
  if(!o.wk){if(M.th==2){c.fillStyle='rgba(111,216,255,.30)';c.fillRect(-hw+5,-5,o.w-10,10);c.fillStyle='rgba(220,250,255,.35)';c.fillRect(-hw+5,-5,o.w-10,2)}   // vetrata sul vuoto
   else if(M.th==4){for(let x=-hw+55;x<hw-20;x+=110){c.fillStyle='#0b1a1e';c.beginPath();c.arc(x,0,13,0,TAU);c.fill();c.fillStyle='#2a7f95';c.beginPath();c.arc(x,0,9,0,TAU);c.fill();c.fillStyle='rgba(200,250,255,.55)';c.beginPath();c.arc(x-3,-3,3,0,TAU);c.fill()}}   // oblò
   else{c.fillStyle=P.acc;for(let x=-hw+20;x<hw-10;x+=80)c.fillRect(x,-hh+6,10,3)}}   // segnali sullo scafo
  else{c.fillStyle='rgba(255,255,255,.07)';c.fillRect(-hw+3,-1,o.w-6,2)}}
 c.restore()}
function xDrawDoor(o,f,lod){const P=XP[M.th],c=ctx,hw=o.w/2,hh=o.h/2;c.save();c.translate(o.x,o.y);c.rotate(o.a);
 if(o.bd){c.fillStyle='rgba(0,0,0,.4)';c.fillRect(-hw+3,-hh+6,o.w,o.h);c.fillStyle='#14171b';c.fillRect(-hw,-hh,o.w,o.h);c.fillStyle='#3a4048';c.fillRect(-hw+3,-hh+3,o.w-6,o.h-6);   // porta blindata: lastre spesse, bordi a strisce, bulloni
  c.save();c.beginPath();c.rect(-hw+3,-hh+3,o.w-6,o.h-6);c.clip();c.fillStyle='#ffc83a';for(const ex of[-hw+3,hw-17])for(let y=-hh-14;y<hh+14;y+=10){c.beginPath();c.moveTo(ex,y);c.lineTo(ex+14,y+7);c.lineTo(ex+14,y+12);c.lineTo(ex,y+5);c.fill()}c.restore();
  c.fillStyle='#565e68';c.fillRect(-hw+17,-hh+5,o.w-34,o.h-10);c.fillStyle='#0d0f12';c.fillRect(-1.5,-hh+3,3,o.h-6);c.fillStyle='#9aa4ae';for(let x=-hw+22;x<hw-20;x+=12){c.fillRect(x,-hh+7,2.5,2.5);c.fillRect(x,hh-9.5,2.5,2.5)}
  c.strokeStyle='#0d0f12';c.lineWidth=2;c.strokeRect(-hw+1,-hh+1,o.w-2,o.h-2);const ga=c.globalAlpha;c.globalAlpha=ga*(.6+.4*Math.sin(performance.now()/400+o.id));c.fillStyle='#ff4a3a';c.fillRect(-7,-3,5,6);c.fillStyle='#ffc83a';c.fillRect(2,-3,5,6);c.globalAlpha=ga;
  if(f<.95)crack(o,f,hw*.6,hh);c.restore();return}
 c.fillStyle='rgba(0,0,0,.35)';c.fillRect(-hw+3,-hh+5,o.w,o.h);c.fillStyle=P.door[0];c.fillRect(-hw,-hh,o.w,o.h);
 c.save();c.beginPath();c.rect(-hw+4,-hh+3,o.w-8,o.h-6);c.clip();c.fillStyle=P.door[1];
 for(let x=-hw-24;x<hw+24;x+=18){c.beginPath();c.moveTo(x,-hh);c.lineTo(x+9,-hh);c.lineTo(x+9-o.h,hh);c.lineTo(x-o.h,hh);c.fill()}c.restore();
 c.fillStyle='rgba(0,0,0,.6)';c.fillRect(-2,-hh,4,o.h);c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=2;c.strokeRect(-hw+1,-hh+1,o.w-2,o.h-2);
 const ga=c.globalAlpha;c.globalAlpha=ga*(.6+.4*Math.sin(performance.now()/300+o.id));c.fillStyle='#ff4a3a';c.fillRect(-hw+8,-2,8,4);c.fillRect(hw-16,-2,8,4);c.globalAlpha=ga;   // spie di blocco
 if(f<.95)crack(o,f,hw*.6,hh);c.restore()}
// Path2D continuo e raccordato (in cache) per ogni anello di m.outerLoops
function xOuterLoopPath(lp){if(lp._p)return lp._p;const C=lp.crv,p=new Path2D();if(!C||!C.length)return lp._p=p;
 p.moveTo(C[0].t1[0],C[0].t1[1]);
 for(let i=0;i<C.length;i++){const q=C[i];if(q.d>=1.5)p.quadraticCurveTo(q.b[0],q.b[1],q.t2[0],q.t2[1]);else p.lineTo(q.b[0],q.b[1]);
  if(i<C.length-1||lp.closed){const nx=C[(i+1)%C.length];if(Math.hypot(nx.t1[0]-q.t2[0],nx.t1[1]-q.t2[1])>.5)p.lineTo(nx.t1[0],nx.t1[1])}}
 if(lp.closed)p.closePath();return lp._p=p}
// MURI ESTERNI degli interni (indistruttibili): dipinti nello sfondo lungo gli anelli continui M.outerLoops, con curve e raccordi fluidi.
// Stesso tipo dei muri interni distruttibili dello stesso ambiente (xDrawBWall: colori XP[th].wall, bordo, lastre, bulloni e giunti; blocchi nella base militare, roccia nella miniera),
// solo più spessi (X_TO) e con in più il motivo al centro e le decorazioni dell'ambiente (xOuterDeco).
// Gli oggetti restano (fermano movimento, colpi e visuale) ma non si disegnano più a ogni fotogramma (vedi drawObstacles in AGrender.js)
function xOuterPaint(g,x0,y0){
 if(!M.outerLoops)return;
 const OL=M.outerLoops.filter(lp=>lp.bb[0]<x0+CH+120&&lp.bb[2]>x0-120&&lp.bb[1]<y0+CH+120&&lp.bb[3]>y0-120);if(!OL.length)return;
 const P=XP[M.th],C=P.wall,w=xWst(),ps=OL.map(xOuterLoopPath),st=(w,c)=>{g.strokeStyle=c;g.lineWidth=w;for(const p of ps)g.stroke(p)};
 g.save();g.lineCap='round';g.lineJoin='round';
 g.save();g.translate(3,5);st(X_TO,'rgba(0,0,0,.3)');g.restore();   // ombra
 if(w=='rock')for(const lp of OL)xOuterRock(g,lp,C,x0,y0);
 else{const bk=w=='bunker',e=bk?4:6;st(X_TO,C[0]);st(X_TO-e,bk?C[1]:xmix(C[1],'#000000',.18));if(w=='ship'){st(X_TO-6,'#d8d8d0');st(X_TO-16,xmix(C[1],'#000000',.18))}   // (nave: corrimano bianco sui due lati) · bordo e corpo: gli stessi colori di xDrawBWall
  for(const lp of OL)(bk?xOuterBlocks:xOuterSlabs)(g,lp,x0,y0)}
 xOuterDeco(g,st,P,X_TO,C);
 g.restore()}
// anello come linea fitta (in cache): q = punti [x,y,distanza], L = lunghezza, br = distanze degli spigoli veri, runs = tratti [inizio,fine] fra uno spigolo e l'altro
function xOuterLine(lp){if(lp._ln)return lp._ln;const C=lp.crv,q=[],br=[];let L=0;
 const add=(x,y)=>{const l=q[q.length-1];if(l){const d=Math.hypot(x-l[0],y-l[1]);if(d<.05)return;L+=d}q.push([x,y,L])};
 for(const c of C){add(c.t1[0],c.t1[1]);if(c.d>=1.5)for(let k=1;k<=10;k++){const t=k/10,u=1-t;add(u*u*c.t1[0]+2*u*t*c.b[0]+t*t*c.t2[0],u*u*c.t1[1]+2*u*t*c.b[1]+t*t*c.t2[1]);if(k==5&&c.th>=.55)br.push(L)}
  else{add(c.b[0],c.b[1]);if(c.th>=.55)br.push(L)}}
 if(lp.closed&&C.length)add(C[0].t1[0],C[0].t1[1]);
 const runs=[];if(!lp.closed){const B=[0,...br,L];for(let i=1;i<B.length;i++)runs.push([B[i-1],B[i]])}
 else if(!br.length)runs.push([0,L]);else for(let i=0;i<br.length;i++)runs.push([br[i],i+1<br.length?br[i+1]:br[0]+L]);
 return lp._ln={q,L,br,runs}}
// punto dell'anello alla distanza s: [x,y,direzione x,direzione y]
function xOuterAt(N,s){const q=N.q;if(N.L>0)s=((s%N.L)+N.L)%N.L;let lo=0,hi=q.length-2;while(lo<hi){const m=(lo+hi+1)>>1;if(q[m][2]<=s)lo=m;else hi=m-1}
 const a=q[lo],b=q[lo+1]||a,d=b[2]-a[2]||1,k=(s-a[2])/d;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,(b[0]-a[0])/d,(b[1]-a[1])/d]}
const xOuterIn=(p,x0,y0,m)=>p[0]>x0-m&&p[0]<x0+CH+m&&p[1]>y0-m&&p[1]<y0+CH+m;
// lastre, bulloni e giunti dei muri interni (stesse misure di xDrawBWall): pezzi di 260 px al massimo, lastre di circa 70, giunti scuri alle estremità di ogni pezzo
function xOuterSlabs(g,lp,x0,y0){const N=xOuterLine(lp),hh=X_TO/2;if(N.L<4)return;
 const box=(s,v,w,h,c)=>{const p=xOuterAt(N,s);if(!xOuterIn(p,x0,y0,60))return;g.save();g.transform(p[2],p[3],-p[3],p[2],p[0],p[1]);g.fillStyle=c;g.fillRect(-w/2,v,w,h);g.restore()};
 // giunto trasversale: si salta dove finirebbe sopra un altro tratto dello stesso anello (angoli acuti, anelli minuscoli), così i giunti non si incrociano mai
 const jn=(s,v,w,h,c)=>{const p=xOuterAt(N,s);if(!xOuterIn(p,x0,y0,60))return;const S0=((s%N.L)+N.L)%N.L,r=hh-5;
  for(const k of[-r,r]){const x=p[0]-p[3]*k,y=p[1]+p[2]*k;for(let i=0;i+1<N.q.length;i++){const a=N.q[i],b=N.q[i+1],ds=Math.max(a[2]-S0,S0-b[2]),da=Math.min(ds,lp.closed?Math.min(a[2]+N.L-S0,S0+N.L-b[2]):1e9);
   if(da>X_TO*.6&&segD2(x,y,[a[0],a[1],b[0],b[1]])<r*r*.8)return}}
  box(s,v,w,h,c)};
 for(const[a,b]of N.runs){const len=b-a;if(len<12)continue;const np=Math.max(1,Math.ceil(len/260)),sl=len/np,n=sl<40?1:Math.max(2,Math.round(sl/70)),pw=sl/n;
  for(let q=0;q<np;q++){const s0=a+q*sl;
   for(let i=1;i<n;i++)jn(s0+i*pw,-hh+3,2,X_TO-6,'rgba(0,0,0,.45)');
   for(let i=0;i<n;i++){box(s0+i*pw+6.25,-hh+5,2.5,2.5,'rgba(255,255,255,.35)');box(s0+(i+1)*pw-6.25,hh-7.5,2.5,2.5,'rgba(255,255,255,.35)')}
   jn(s0,-hh,10,X_TO,'#1a1a1a')}
  if(!lp.closed)jn(b,-hh,10,X_TO,'#1a1a1a')}}   // fra un pezzo e l'altro (e sullo spigolo) un giunto solo, largo come i due giunti accostati dei muri interni
// linea parallela all'anello, a distanza v dal centro (solo il pezzo vicino al blocco di sfondo)
function xOuterPar(g,lp,v,x0,y0){const q=xOuterLine(lp).q,n=q.length;let on=0;
 for(let i=0;i+1<n;i++){const a=q[i],b=q[i+1],d=b[2]-a[2],nx=-(b[1]-a[1])/d*v,ny=(b[0]-a[0])/d*v;
  if(Math.max(a[0],b[0])<x0-80||Math.min(a[0],b[0])>x0+CH+80||Math.max(a[1],b[1])<y0-80||Math.min(a[1],b[1])>y0+CH+80){on=0;continue}
  if(on)g.lineTo(a[0]+nx,a[1]+ny);else g.moveTo(a[0]+nx,a[1]+ny);g.lineTo(b[0]+nx,b[1]+ny);on=1}}
// base militare: gli stessi blocchi di cemento sfalsati dei muri interni (30 × 13 px, quattro corsi)
function xOuterBlocks(g,lp,x0,y0){const N=xOuterLine(lp),hh=X_TO/2,rw=(X_TO-4)/4;if(N.L<4)return;
 const n=Math.max(1,Math.round(N.L/30)),pw=N.L/n;
 g.save();g.lineCap='butt';g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.beginPath();for(const v of[-rw,0,rw])xOuterPar(g,lp,v,x0,y0);
 for(let i=0;i<n;i++)for(let k=0;k<4;k++){const p=xOuterAt(N,(i+(k%2)/2)*pw);if(!xOuterIn(p,x0,y0,60))continue;const v0=-hh+2+k*rw,v1=v0+rw;g.moveTo(p[0]-p[3]*v0,p[1]+p[2]*v0);g.lineTo(p[0]-p[3]*v1,p[1]+p[2]*v1)}
 g.stroke();g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=2;g.beginPath();xOuterPar(g,lp,-hh+3,x0,y0);g.stroke();g.restore()}
// miniera: la stessa roccia frastagliata dei muri interni (xDrawRockWall): sagoma scura irregolare, corpo più chiaro, sassi e crepe
function xOuterRock(g,lp,C,x0,y0){const N=xOuterLine(lp),hh=X_TO/2,sd=(Math.round(lp.crv[0].b[0])*7+Math.round(lp.crv[0].b[1])*13)|0,n=Math.max(3,Math.round(N.L/22)),pw=N.L/n,I=[];if(N.L<4)return;
 const at=i=>{const j=lp.closed?i%n:i,p=xOuterAt(N,Math.min(i*pw,lp.closed?1e9:N.L-.01));return{p,a:-hh-2-hs(j,sd,1)*9,b:hh+2+hs(j,sd,2)*9}};
 for(let i=0;i<n;i++){const p=xOuterAt(N,(i+.5)*pw);if(xOuterIn(p,x0,y0,90))I.push(i)}
 const E=I.map(i=>[at(i),at(i+1)]),P=(o,v)=>[o.p[0]-o.p[3]*v,o.p[1]+o.p[2]*v],
  body=(m,dx,dy)=>{g.beginPath();for(const[u,w]of E){const A=P(u,u.a+m),B=P(w,w.a+m),D=P(w,w.b-m),F=P(u,u.b-m);g.moveTo(A[0]+dx,A[1]+dy);g.lineTo(B[0]+dx,B[1]+dy);g.lineTo(D[0]+dx,D[1]+dy);g.lineTo(F[0]+dx,F[1]+dy);g.closePath()}};
 body(0,3,6);g.fillStyle='rgba(0,0,0,.32)';g.fill();g.fillStyle=g.strokeStyle=C[0];g.lineWidth=X_TO;g.stroke(xOuterLoopPath(lp));body(0,0,0);g.fill();
 g.fillStyle=g.strokeStyle=C[1];g.lineWidth=X_TO-9;g.stroke(xOuterLoopPath(lp));body(6.5,0,0);g.fill();
 g.fillStyle=C[2];for(const i of I)for(const r of[0,1]){const k=i*2+r,p=xOuterAt(N,(i+.5)*pw+(r?pw/2:0)),v=(r?hh*.5:-hh*.5)+(hs(k,sd,3)-.5)*hh*.7;
  g.beginPath();g.ellipse(p[0]-p[3]*v,p[1]+p[2]*v,4+hs(k,sd,4)*6,2.5+hs(k,sd,5)*3,Math.atan2(p[3],p[2])+hs(k,sd,6)*3,0,TAU);g.fill()}
 g.save();g.lineCap='butt';g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.beginPath();for(const i of I){if(!(i%2))continue;const A=P(at(i),-hh),B=P(at(i),hh),p=at(i).p,k=(hs(i,sd,7)-.5)*10;g.moveTo(A[0],A[1]);g.lineTo(B[0]+p[2]*k,B[1]+p[3]*k)}g.stroke();g.restore()}
// stile dei muri esterni del tema: XP[th].wst (o quello di sempre per megastruttura, astronave e base sottomarina) · st(spessore, colore) traccia tutti i muri esterni
const xWst=()=>{const P=XP[M.th]||{};return P.wst||(M.th==3?'hull':M.th==4?'port':'glass')};
// solo la linea al centro e le decorazioni: il corpo del muro (colore, lastre, giunti) è quello dei muri interni (xOuterPaint)
function xOuterDeco(g,st,P,th,C){const w=xWst(),dash=(d,f)=>{g.lineCap='butt';g.setLineDash(d);f();g.setLineDash([]);g.lineCap='round'};
 if(w=='hull'){st(12,'rgba(0,0,0,.35)');dash([28,56],()=>st(5,P.acc))}   // astronave: segni dello scafo
 else if(w=='port'){st(14,'rgba(111,230,255,.26)');st(2,'rgba(210,250,255,.32)');dash([10,96],()=>st(th-6,C[2]))}   // base sottomarina: vetrata sul mare
 else if(w=='bunker'){st(6,'rgba(255,176,0,.5)');dash([18,18],()=>st(6,'rgba(20,20,20,.6)'))}   // base militare: fascia a strisce gialle e nere
 else if(w=='station'){st(14,'rgba(80,165,255,.45)');st(3,'rgba(220,240,255,.7)')}   // stazione spaziale: finestrino continuo
 else if(w=='ship'){dash([12,150],()=>st(th-2,'#2a2a2a'));dash([4,30],()=>st(3,'rgba(0,0,0,.35)'))}   // nave: bitte e candelieri (il corrimano bianco è in xOuterPaint, sotto i giunti)
 else if(w=='sub')st(2,'rgba(255,60,40,.25)')   // sottomarino: linea rossa
 else if(w=='rock')st(3,'rgba(0,0,0,.25)')   // miniera: linea scura
 else{st(10,'rgba(111,216,255,.30)');st(2,'rgba(220,250,255,.35)')}}   // vetrata sul vuoto
// scafo / facciata attorno alla pianta (sotto i pavimenti) secondo lo stile: chiamata prima delle tre fasce di sempre
function xRimDeco(g,S){const w=xWst();
 if(w=='ship'){S(178,'#6a2018');S(162,'#1e2224')}   // opera viva rossa, poi lo scafo scuro
 else if(w=='sub'){S(170,'#050606')}
 else if(w=='station'){S(168,'#8a94a2');g.setLineDash([40,24]);S(164,'rgba(0,0,0,.25)');g.setLineDash([])}
 else if(w=='rock'||w=='bunker'){const c=w=='rock'?['#1a140e','#2a2016']:['#1e1f21','#2c2d30'];g.lineCap='round';g.setLineDash([41,23,67,31,27,37]);S(200,c[0]);g.setLineDash([29,47,53,19,37,23]);S(180,c[1]);g.setLineDash([])}}
// muro sottile abbattibile: a lastre con bulloni e giunti scuri alle estremità; col danno si crepa
function xDrawBWall(o,f,lod){const P=XP[M.th],C=P.wall,c=ctx,hw=o.w/2,hh=o.h/2,ws=P.wst;
 if(ws=='rock'){xDrawRockWall(o,f,lod,C);return}
 c.save();c.translate(o.x,o.y);c.rotate(o.a);
 if(ws=='bunker'){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-hw+3,-hh+5,o.w,o.h);c.fillStyle=C[0];c.fillRect(-hw,-hh,o.w,o.h);c.fillStyle=C[1];c.fillRect(-hw+2,-hh+2,o.w-4,o.h-4);   // blocchi di cemento sfalsati
  if(lod){c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1.2;c.beginPath();c.moveTo(-hw+2,0);c.lineTo(hw-2,0);for(let x=-hw+((o.sd|0)%30);x<hw;x+=30){c.moveTo(x,-hh+2);c.lineTo(x,0);c.moveTo(x+15,0);c.lineTo(x+15,hh-2)}c.stroke();
   c.fillStyle='rgba(255,255,255,.08)';c.fillRect(-hw+2,-hh+2,o.w-4,2)}
  if(f<.95)crack(o,f,hw*.7,hh);c.restore();return}
 c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-hw+3,-hh+5,o.w,o.h);c.fillStyle=C[0];c.fillRect(-hw,-hh,o.w,o.h);c.fillStyle=xmix(C[1],'#000000',.18);c.fillRect(-hw+3,-hh+3,o.w-6,o.h-6);
 if(lod){const n=Math.max(2,Math.round(o.w/70));c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=2;c.beginPath();for(let i=1;i<n;i++){const x=-hw+i*o.w/n;c.moveTo(x,-hh+3);c.lineTo(x,hh-3)}c.stroke();
  c.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<n;i++){const x=-hw+(i+.5)*o.w/n;c.fillRect(x-o.w/n/2+5,-hh+5,2.5,2.5);c.fillRect(x+o.w/n/2-7.5,hh-7.5,2.5,2.5)}
  c.fillStyle='#1a1a1a';c.fillRect(-hw,-hh,5,o.h);c.fillRect(hw-5,-hh,5,o.h)}   // giunti alle estremità
 if(f<.95)crack(o,f,hw*.7,hh);c.restore()}
const XSP=new Map(),XSP_MAX=150,XS=1.25;
const XPL_VAR=new Set(['tubo','capsula','ziggurat','esa','serra','arcata']);   // edifici dei pianeti con dettagli a caso (xpOpt): variante dalla posizione
function xSprite(o){if(o.th=='dome'&&o.dv==null)o.dv=hs(o.x|0,o.y|0,733)*24|0;if(o.dv==null&&XPL_VAR.has(o.th))o.dv=hs(o.x|0,o.y|0,739)*16|0;   // cupole: variante del disegno dalla posizione (uguale per tutti)
 const k=(o.dv|0)+'|'+o.th+'|'+Math.round(o.w/6)+'|'+Math.round(o.h/6)+'|'+(o.v|0)+'|'+M.th+'|'+(o.th=='dome'||XA_PAL.has(o.th)?o.pal:0)+(o.pk||'')+'|'+(o.cc||'')+'|'+(o.lc||'')+'|'+(o.kb==null?'':o.kb);let s=XSP.get(k);
 if(s){XSP.delete(k);XSP.set(k,s);return s}
 const pad=14,W=Math.ceil((o.w+pad*2)*XS),H=Math.ceil((Math.max(o.h,1)+pad*2)*XS);s=document.createElement('canvas');s.width=W;s.height=H;
 const g=s.getContext('2d');g.setTransform(XS,0,0,XS,W/2,H/2);g.lineJoin='round';g.lineCap='round';
 const P=XP[M.th]||XP[2],D=XK[o.th]||{},cir=D.c||o.th=='dome';
 if(o.th!='xexc'&&!XA_OMBRA.has(o.th)){g.fillStyle='rgba(0,0,0,.33)';g.beginPath();if(cir)g.arc(4,5,Math.max(o.w,o.h)/2,0,TAU);else g.rect(-o.w/2+4,-o.h/2+5,o.w,o.h);g.fill()}   // ombra (il mega escavatore si fa la sua: la sagoma non è un rettangolo)
 try{(XA[o.th]||XA.crate)(g,o.w,o.h,P,o.v|0,o)}catch(e){}
 if(duskOn())duskShade(g,s,o.th==='xexc'&&thExt()==='sea'?.2:0);if(XL[o.th])try{XL[o.th](g,o.w,o.h,P,o.v|0,o)}catch(e){}   // crepuscolo: l'oggetto va in ombra una volta, nell'immagine (le spie restano un po' più chiare)
 if(o.lc){const r=Math.min(o.w,o.h);xc(g,0,0,r*.24,xmix(o.lc,'#000000',.35));xc(g,0,0,r*.17,o.lc);xc(g,0,0,r*.07,'#ffffff')}   // colonna-lampada
 XSP.set(k,s);if(XSP.size>XSP_MAX){const f=XSP.keys().next().value;XSP.delete(f)}return s}

// --- piccoli attrezzi di disegno
const xr=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},xc=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,Math.max(.1,r),0,TAU);g.fill()},
 xst=(g,c,w)=>{g.strokeStyle=c;g.lineWidth=w||1},xrr=(g,x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)));g.fill()},
 xh=(a,b,c)=>hs(a,b,c||77),xmix=(a,b,t)=>rgbs(mixc(hex(a),hex(b),t));
function xGlow(g,x,y,r,c,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalAlpha=a==null?1:a;g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.restore()}
// --- arte degli oggetti: (g, larghezza, altezza, colori del tema, variante, oggetto) disegnati attorno a (0,0)
const XA={
 // --- base sottomarina: vasca con i pesci (telaio, acqua, sabbia, alghe, pesci, bolle) e vaso di coralli
 fishtank(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(XH);const L=hor?w:h,S=hor?h:w,nw=Math.max(2,L/24|0),nf=Math.max(2,L/30|0);
  xrr(g,-L/2,-S/2,L,S,4,'#1c262c');const gr=g.createLinearGradient(0,-S/2,0,S/2);gr.addColorStop(0,'#4fd0e8');gr.addColorStop(1,'#0b5a72');g.fillStyle=gr;g.fillRect(-L/2+3,-S/2+3,L-6,S-6);
  xr(g,-L/2+3,S/2-3-S*.18,L-6,S*.18,'#c8b080');
  for(let i=0;i<nw;i++){const x=-L/2+10+i*(L-20)/Math.max(1,nw-1);g.strokeStyle=i%2?'#3a9a4a':'#5ab84a';g.lineWidth=2;g.beginPath();g.moveTo(x,S/2-4);g.quadraticCurveTo(x+4,S*.05,x-2,-S*.2);g.stroke()}
  const FC=['#ff8a3a','#ffd23f','#ff5a8a','#6affd8'];for(let i=0;i<nf;i++){const x=-L/2+14+((i*37+v*11)%Math.max(1,L-28)),y=-S/4+((i*13+v*7)%Math.max(1,S*.4)),d=i%2?1:-1;g.fillStyle=FC[(i+v)%4];
   g.beginPath();g.ellipse(x,y,4,2.2,0,0,TAU);g.fill();g.beginPath();g.moveTo(x-d*4,y);g.lineTo(x-d*8,y-2.5);g.lineTo(x-d*8,y+2.5);g.closePath();g.fill()}
  for(let i=0;i<3;i++)xc(g,L/2-10-i*4,-S/2+6+i*5,1.4,'rgba(220,250,255,.8)');
  xr(g,-L/2+3,-S/2+3,L-6,2,'rgba(255,255,255,.45)');g.strokeStyle='#5a6a72';g.lineWidth=2;g.strokeRect(-L/2+1,-S/2+1,L-2,S-2);g.restore()},
 coralpot(g,w,h,P,v){const r=w/2,C=[['#ff6a8a','#ffb0c0'],['#ff9a3a','#ffd0a0'],['#c25fff','#e0b0ff'],['#3fe0c0','#b0fff0']][v%4];xc(g,0,0,r,'#3a4a50');xc(g,0,0,r-4,'#c8b080');
  g.strokeStyle=C[0];g.lineWidth=3;g.lineCap='round';for(let i=0;i<6;i++){const a=i*TAU/6+v,l=r*.75;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*l,Math.sin(a)*l);g.moveTo(Math.cos(a)*l*.55,Math.sin(a)*l*.55);g.lineTo(Math.cos(a+.5)*l*.85,Math.sin(a+.5)*l*.85);g.stroke()}
  for(let i=0;i<6;i++){const a=i*TAU/6+v;xc(g,Math.cos(a)*r*.75,Math.sin(a)*r*.75,2.2,C[1])}xc(g,0,0,r*.18,C[1])},
 // --- megastruttura: ostacoli nuovi dei gruppi d'arredo
 reception(g,w,h,P){xrr(g,-w/2,-h/2,w,h,10,'#2a2f38');xrr(g,-w/2+3,-h/2+3,w-6,h-6,8,'#d8d2c4');xr(g,-w/2+8,-h/2+3,w-16,6,'#8a7a5a');xr(g,-w/2+10,h/2-12,w-20,4,'rgba(0,0,0,.18)');xc(g,-w/4,-1,5,'#3a4a5a');xr(g,w/6,-4,18,10,'#1b2a3a');xr(g,w/6+2,-2,14,6,'#5cc8ff')},
 filecab(g,w,h){xr(g,-w/2,-h/2,w,h,'#3a3f48');xr(g,-w/2+2,-h/2+2,w-4,h-4,'#7a828e');g.fillStyle='rgba(0,0,0,.35)';for(let i=1;i<3;i++)g.fillRect(-w/2+2,-h/2+i*h/3-1,w-4,2);g.fillStyle='#c8ced6';for(let i=0;i<3;i++)g.fillRect(-4,-h/2+i*h/3+h/6-1.5,8,3)},
 divider(g,w,h){xr(g,-w/2,-h/2,w,h,'#2e333c');xr(g,-w/2+2,-h/2+1.5,w-4,h-3,'#5a6a82');g.fillStyle='rgba(255,255,255,.12)';for(let x=-w/2+12;x<w/2;x+=24)g.fillRect(x,-h/2+1,2,h-2)},
 counter(g,w,h){xr(g,-w/2,-h/2,w,h,'#3a3f46');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#b8c0c8');const n=Math.max(2,Math.floor(w/32));for(let i=0;i<n;i++){const x=-w/2+8+i*(w-16)/n;xr(g,x+2,-h/2+6,(w-16)/n-4,h-16,'#7a838c');xr(g,x+4,-h/2+8,(w-16)/n-8,h-20,['#c8783a','#6a9a3a','#d8c058','#a84a3a'][i%4])}xr(g,-w/2+3,h/2-7,w-6,3,'#e8ecf0')},
 cart(g,w,h){xr(g,-w/2,-h/2,w,h,'#4a525c');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#9aa4ae');g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-w/2+3,-1,w-6,2);for(const sx of[-1,1])for(const sy of[-1,1])xc(g,sx*(w/2-3),sy*(h/2-3),3,'#15181c')},
 ups(g,w,h){xr(g,-w/2,-h/2,w,h,'#101318');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#262b33');for(let i=0;i<4;i++)xc(g,-w/2+9+i*7,-h/2+8,2,['#7dff8a','#7dff8a','#ffd23f','#5cf2ff'][i]);g.fillStyle='rgba(255,255,255,.1)';for(let y=-h/2+14;y<h/2-4;y+=5)g.fillRect(-w/2+6,y,w-12,2)},
 fireext(g,w){const r=w/2;xc(g,0,0,r,'#7a1414');xc(g,0,0,r-2,'#d83a2a');xc(g,-r*.3,-r*.3,r*.3,'rgba(255,255,255,.4)');xc(g,0,0,2,'#222')},
 pallet(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#6a4e30');g.fillStyle='#8a6a42';for(let i=0;i<5;i++)g.fillRect(-w/2+1,-h/2+1+i*(h-2)/5,w-2,(h-2)/5-2);const C=['#b0803a','#9a7448','#c49a5a'][v%3];xr(g,-w/2+5,-h/2+5,w-10,h-10,C);xst(g,'rgba(0,0,0,.35)',1.5);g.beginPath();g.moveTo(-w/2+5,0);g.lineTo(w/2-5,0);g.moveTo(0,-h/2+5);g.lineTo(0,h/2-5);g.stroke();xr(g,-w/2+5,-2,w-10,4,'rgba(230,230,220,.5)')},
 forklift(g,w,h){xr(g,-w/2+3,-h/2,4,h*.36,'#8a929c');xr(g,w/2-7,-h/2,4,h*.36,'#8a929c');xr(g,-w/2,-h/2+h*.32,w,5,'#2a2e34');xrr(g,-w/2,-h/2+h*.36,w,h*.64,5,'#c89a1a');xrr(g,-w/2+5,-h/2+h*.44,w-10,h*.3,4,'#2a2e34');xr(g,-w/2+7,h/2-12,w-14,8,'#e0b42a');for(const sx of[-1,1])for(const fy of[.42,.92])xr(g,sx*(w/2)-(sx>0?4:0),-h/2+h*fy-6,4,12,'#111')},
 stool(g,w){const r=w/2;xc(g,0,0,r,'#2a2e34');xc(g,0,0,r-2.5,'#5a6a7a');xc(g,0,0,2,'#9aa4ae')},
 hood(g,w,h){xr(g,-w/2,-h/2,w,h,'#3a4048');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#d0d6dc');xr(g,-w/2+6,-h/2+6,w-12,h*.45,'#7ab8d0');xr(g,-w/2+6,-h/2+6,w-12,3,'rgba(255,255,255,.5)');xc(g,w/2-10,h/2-8,3,'#7dff8a')},
 analyzer(g,w,h){xrr(g,-w/2,-h/2,w,h,5,'#3a4048');xrr(g,-w/2+3,-h/2+3,w-6,h-6,4,'#c8ced6');xc(g,-w/6,h/8,Math.min(w,h)*.22,'#4a525c');xc(g,-w/6,h/8,Math.min(w,h)*.12,'#9ad8ff');xr(g,w/12,-h/2+6,w*.3,h*.22,'#12202a');xr(g,w/12+2,-h/2+8,w*.3-4,h*.22-4,'#5cf2ff')},
 toolcart(g,w,h){xr(g,-w/2,-h/2,w,h,'#5a1a14');xr(g,-w/2+2,-h/2+2,w-4,h-4,'#c8382a');g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-w/2+2,-1,w-4,2);xr(g,-w/4,-h/2+4,6,h/3,'#c8ced6');xr(g,w/8,-h/2+5,10,4,'#c8ced6');for(const sx of[-1,1])for(const sy of[-1,1])xc(g,sx*(w/2-3),sy*(h/2-3),2.5,'#15181c')},
 scanner(g,w,h){xr(g,-w/2,-h/2,10,h,'#2a2f38');xr(g,w/2-10,-h/2,10,h,'#2a2f38');xr(g,-w/2,-h/2,w,7,'#3a414c');g.fillStyle='rgba(120,230,255,.25)';g.fillRect(-w/2+10,-h/2+7,w-20,h-7);xr(g,-w/2+2,-h/2+10,6,h-14,'#5cf2ff');xr(g,w/2-8,-h/2+10,6,h-14,'#5cf2ff');xc(g,0,-h/2+3.5,2.5,'#ff4a3a')},
 bucket(g,w){const r=w/2;xc(g,0,0,r,'#8a6a10');xc(g,0,0,r-2,'#e0b42a');xc(g,0,0,r-4.5,'#5a7a8a');xst(g,'#555',1.2);g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.stroke()},
 urinal(g,w,h){xrr(g,-w/2,-h/2,w,h,6,'#9aa4ae');xrr(g,-w/2+2,-h/2+3,w-4,h-5,5,'#eef2f4');xc(g,0,h/6,2,'#8a949c')},
 dryer(g,w,h){xrr(g,-w/2,-h/2,w,h,3,'#5a626c');xrr(g,-w/2+2,-h/2+2,w-4,h-4,2,'#c8ced6');xc(g,0,0,2,'#3a4048')},
 crate(g,w,h,P,v){const C=P.crate[v%P.crate.length],x=-w/2,y=-h/2;xr(g,x,y,w,h,C[1]);xr(g,x+3,y+3,w-6,h-6,C[0]);
  xst(g,C[1],2.6);g.beginPath();g.moveTo(x+5,y+5);g.lineTo(x+w-5,y+h-5);g.moveTo(x+w-5,y+5);g.lineTo(x+5,y+h-5);g.stroke();
  xst(g,'rgba(255,255,255,.2)',1.2);g.strokeRect(x+3.5,y+3.5,w-7,h-7);g.fillStyle='rgba(0,0,0,.35)';for(const[a,b]of[[x,y],[x+w-6,y],[x,y+h-6],[x+w-6,y+h-6]])g.fillRect(a,b,6,6)},
 crates(g,w,h,P,v){const hor=w>=h,n=2+(v%2),L=hor?w:h,S=hor?h:w;
  for(let i=0;i<n;i++){const s=L/n,cx=-L/2+s*(i+.5),j=(xh(v,i)-.5)*6;g.save();if(hor)g.translate(cx,j);else g.translate(j,cx);XA.crate(g,(hor?s:S)-5,(hor?S:s)-5,P,(v+i)%4);g.restore()}
  const k=Math.min(w,h)*.55;g.save();g.translate(-w*.1+xh(v,9)*w*.2,-h*.1);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-k/2+4,-k/2+5,k,k);g.rotate((xh(v,7)-.5)*.5);XA.crate(g,k,k,P,(v+2)%4);g.restore()},
 barrels(g,w,h,P,v){const r=Math.min(w,h)/4.3,nx=Math.max(1,Math.floor(w/(2*r+3))),ny=Math.max(1,Math.floor(h/(2*r+3)));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=-w/2+(i+.5)*w/nx,y=-h/2+(j+.5)*h/ny,C=P.crate[(v+i+j)%P.crate.length];
   xc(g,x,y,r,C[1]);xc(g,x,y,r-2,C[0]);xst(g,C[1],1.5);g.beginPath();g.arc(x,y,r*.62,0,TAU);g.stroke();xc(g,x+r*.35,y-r*.3,r*.13,'#222');
   if(xh(v,i*7+j)<.3){xst(g,'#ffd23f',2);g.beginPath();g.arc(x,y,r-3,0,TAU);g.stroke()}}},
 cont(g,w,h,P,v){const c=CONT_COL[v%CONT_COL.length];xr(g,-w/2,-h/2,w,h,shade(c,-.45));xr(g,-w/2+2,-h/2+2,w-4,h-4,c);
  xst(g,'rgba(0,0,0,.28)',1.4);g.beginPath();for(let x=-w/2+8;x<w/2-8;x+=7){g.moveTo(x,-h/2+3);g.lineTo(x,h/2-3)}g.stroke();
  xr(g,w/2-10,-h/2+2,8,h-4,shade(c,-.25));xst(g,'#222',1.5);g.beginPath();g.moveTo(w/2-7,-h/2+5);g.lineTo(w/2-7,h/2-5);g.stroke();xr(g,-w/2+2,-h/2+2,w-4,3,'rgba(255,255,255,.22)')},
 shelf(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#2a2e34');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#3c424a');const L=Math.max(w,h),hor=w>=h,n=Math.floor(L/22);
  for(let i=0;i<n;i++)for(let k=0;k<2;k++){const t=-L/2+6+i*(L-12)/n,s=(L-12)/n-3,cc=P.crate[(i+k+v)%P.crate.length][0];if(xh(v,i*3+k)<.2)continue;if(hor)xr(g,t,-h/2+4+k*(h-8)/2,s,(h-8)/2-2,cc);else xr(g,-w/2+4+k*(w-8)/2,t,(w-8)/2-2,s,cc)}},
 server(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#0d0f13');xr(g,-w/2+2,-h/2+2,w-4,h-4,'#1b1f27');const hor=w>=h,L=hor?w:h,S=hor?h:w;
  for(let i=0;i<Math.floor(L/9);i++){const t=-L/2+6+i*9,c=P.led[(i*7+v)%P.led.length];if(xh(v,i)<.55)continue;if(hor)xr(g,t,S/2-6,3,2,c);else xr(g,S/2-6,t,2,3,c)}
  xst(g,'rgba(255,255,255,.08)',1);g.beginPath();for(let i=0;i<Math.floor(L/16);i++){const t=-L/2+8+i*16;if(hor){g.moveTo(t,-S/2+4);g.lineTo(t,S/2-10)}else{g.moveTo(-S/2+4,t);g.lineTo(S/2-10,t)}}g.stroke()},
 cooler(g,w,h,P){xr(g,-w/2,-h/2,w,h,P.metal[1]);xr(g,-w/2+3,-h/2+3,w-6,h-6,P.metal[0]);const r=Math.min(w,h)*.36;xc(g,0,0,r,'#15181c');
  xst(g,'#7a8290',2);for(let i=0;i<6;i++){const a=i*TAU/6;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(Math.cos(a+.6)*r*.7,Math.sin(a+.6)*r*.7,Math.cos(a)*r*.9,Math.sin(a)*r*.9);g.stroke()}xc(g,0,0,r*.2,'#aab')},
 desk(g,w,h,P,v,o){const top=v%2?'#cfc8b8':'#e2e4e6',kb=o&&o.kb!=null?o.kb:1;xr(g,-w/2,-h/2,w,h,'#2a2e34');xr(g,-w/2+2,-h/2+2,w-4,h-4,top);xr(g,-w/2+2,-h/2+2,w-4,3,'rgba(255,255,255,.35)');   // scrivania: un monitor grande, tastiera e mouse dal lato di ogni sedia (kb: 1 = +v, −1 = −v, 2 = entrambi)
  const mw=Math.min(w*.6,44),my=kb==2?0:kb>0?-h*.2:h*.2;xr(g,-mw/2,my-3.5,mw,7,'#0d0f13');xr(g,-mw/2+1.5,my-2,mw-3,4,P.glow);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-mw/2+3,my-1.5,mw*.3,1);
  for(const sd of kb==2?[1,-1]:[kb>0?1:-1]){const ky=sd*h*.3;xr(g,-10,ky-3,20,6,'#1b2030');g.fillStyle='rgba(255,255,255,.28)';for(let i=0;i<3;i++)g.fillRect(-9,ky-2+i*1.6,18,.8);xrr(g,13,ky-3,5,6,2.5,'#2a2e34')}
  if(v%3==0)xc(g,w/2-7,-h/2+7,3,'#4a7a3a')},
 table(g,w,h,P,v){const hor=w>=h,L=hor?w:h,S=hor?h:w;g.save();if(!hor)g.rotate(Math.PI/2);const n=Math.max(2,Math.floor(L/34));
  for(let i=0;i<n;i++)for(const sd of[-1,1])xc(g,-L/2+L*(i+.5)/n,sd*(S/2+2),7,P.cloth[(i+v)%4]);xrr(g,-L/2+4,-S/2+6,L-8,S-12,6,v%2?'#8a6a48':'#9aa2ac');xr(g,-L/2+10,-2,L-20,4,'rgba(255,255,255,.12)');g.restore()},
 ctable(g,w,h,P,v){const r=w/2;for(let i=0;i<6;i++){const a=i*TAU/6;xc(g,Math.cos(a)*(r-6),Math.sin(a)*(r-6),7,P.cloth[(i+v)%4])}xc(g,0,0,r*.62,'#6a5a48');xc(g,0,0,r*.55,v%2?'#8a6a48':'#aab2bc')},
 bench(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#7a8088');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#e6eaee');const hor=w>=h,L=hor?w:h;
  for(let i=0;i<Math.floor(L/30);i++){const t=-L/2+15+i*30,c=['#5fd0ff','#7dff8a','#ff7ad0','#ffd23f'][(i+v)%4],x=hor?t:0,y=hor?0:t;if(xh(v,i)<.35)xr(g,x-7,y-6,14,12,'#3a4048');else{xc(g,x,y,5,'rgba(255,255,255,.7)');xc(g,x,y,3.5,c)}}},
 tank(g,w,h,P,v){const r=w/2,c=['#3fe07a','#3fa8ff','#c25fff','#ff9a3a'][v%4];xc(g,0,0,r,'#2a2f36');xc(g,0,0,r-4,'#5a626e');xc(g,0,0,r*.72,'#1a1e24');
  const gr=g.createRadialGradient(-r*.2,-r*.2,1,0,0,r*.68);gr.addColorStop(0,'#ffffff');gr.addColorStop(.25,c);gr.addColorStop(1,shade(c,-.6));g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.66,0,TAU);g.fill();
  for(let i=0;i<8;i++){const a=i*TAU/8;xc(g,Math.cos(a)*(r-7),Math.sin(a)*(r-7),2,'#9aa2ac')}xst(g,'rgba(255,255,255,.5)',2);g.beginPath();g.arc(0,0,r*.5,3.6,4.6);g.stroke()},
 pod(g,w,h,P,v){const r=w/2,c=v%3==0?'#7dff8a':v%3==1?P.glow:'#ff9ad0';xc(g,0,0,r,'#15181c');xc(g,0,0,r-3,'#4a525e');
  const gr=g.createRadialGradient(0,0,1,0,0,r*.8);gr.addColorStop(0,'#ffffff');gr.addColorStop(.3,c);gr.addColorStop(1,shade(c,-.7));g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.78,0,TAU);g.fill();
  g.fillStyle='rgba(0,20,30,.5)';g.beginPath();g.ellipse(0,0,r*.22,r*.42,0,0,TAU);g.fill();xc(g,0,-r*.36,r*.13,'rgba(0,20,30,.5)')},
 gen(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,P.metal[1]);xr(g,-L/2+3,-S/2+3,L-6,S-6,P.metal[0]);
  xst(g,'rgba(0,0,0,.35)',2);g.beginPath();for(let x=-L/2+8;x<-L*.05;x+=7){g.moveTo(x,-S/2+5);g.lineTo(x,S/2-5)}g.stroke();
  {const fx=L*.2;xc(g,fx,0,S*.3,'#15181c');xst(g,'#8a92a0',1.6);for(let i=0;i<5;i++){const a=i*TAU/5+v;g.beginPath();g.moveTo(fx,0);g.lineTo(fx+Math.cos(a)*S*.27,Math.sin(a)*S*.27);g.stroke()}}
  g.fillStyle=P.acc;g.fillRect(-L/2+3,-S/2+3,L-6,4);g.fillStyle='#111';for(let x=-L/2+3;x<L/2-6;x+=10)g.fillRect(x,-S/2+3,5,4);xc(g,L/2-10,S/2-9,3,'#7dff8a');g.restore()},
 turbine(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#1a1e24');xc(g,0,0,r-5,P.metal[1]);xc(g,0,0,r*.84,'#101317');
  g.fillStyle=P.metal[0];for(let i=0;i<9;i++){const a=i*TAU/9+v*.3;g.beginPath();g.moveTo(Math.cos(a)*r*.2,Math.sin(a)*r*.2);g.quadraticCurveTo(Math.cos(a+.45)*r*.6,Math.sin(a+.45)*r*.6,Math.cos(a+.3)*r*.8,Math.sin(a+.3)*r*.8);g.lineTo(Math.cos(a+.55)*r*.78,Math.sin(a+.55)*r*.78);g.quadraticCurveTo(Math.cos(a+.5)*r*.4,Math.sin(a+.5)*r*.4,Math.cos(a+.35)*r*.2,Math.sin(a+.35)*r*.2);g.fill()}
  xc(g,0,0,r*.22,'#3a4048');xc(g,0,0,r*.1,P.acc);for(let i=0;i<12;i++){const a=i*TAU/12;xc(g,Math.cos(a)*(r-9),Math.sin(a)*(r-9),2.2,'#9aa2ac')}},
 planter(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#8a8478');xr(g,-w/2+4,-h/2+4,w-8,h-8,'#3a2c1c');const n=Math.max(2,Math.floor(w*h/1100));
  for(let i=0;i<n;i++){const x=(xh(v,i)-.5)*(w-16),y=(xh(v,i+50)-.5)*(h-16),r=7+xh(v,i+90)*8;xc(g,x+1,y+2,r,'rgba(0,0,0,.3)');xc(g,x,y,r,['#2f6a2e','#3e8a38','#4f9a40'][i%3]);xc(g,x-r*.3,y-r*.3,r*.4,'rgba(170,230,120,.35)');if(xh(v,i+7)<.25)xc(g,x+r*.3,y,2.5,FLOWERS[i%7])}},
 sofa(g,w,h,P,v){const c=P.cloth[v%4];xrr(g,-w/2,-h/2,w,h,8,shade(c,-.35));xrr(g,-w/2+5,-h/2+10,w-10,h-14,6,c);xr(g,-1,-h/2+12,2,h-16,'rgba(0,0,0,.25)')},
 fountain(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#9a9488');xc(g,0,0,r-8,'#d8d2c4');const gr=g.createRadialGradient(0,0,r*.2,0,0,r-12);gr.addColorStop(0,'#7fd8ff');gr.addColorStop(1,'#1f6a8a');g.fillStyle=gr;g.beginPath();g.arc(0,0,r-12,0,TAU);g.fill();
  xst(g,'rgba(255,255,255,.35)',1.5);for(const k of[.45,.65,.85]){g.beginPath();g.arc(0,0,(r-12)*k,0,TAU);g.stroke()}xc(g,0,0,r*.22,'#d8d2c4');xc(g,0,0,r*.12,v%2?'#c9a227':'#e6e2d8');xc(g,-2,-2,r*.05,'#fff')},
 statue(g,w,h,P,v){const s=w/2;xr(g,-s,-s,w,w,'#8a8478');xr(g,-s+5,-s+5,w-10,w-10,'#d8d2c4');const c=v%2?'#c9a227':'#7a8a8a';xc(g,0,4,s*.5,shade(c,-.3));g.fillStyle=c;g.beginPath();g.ellipse(0,4,s*.48,s*.3,0,0,TAU);g.fill();xc(g,0,-s*.1,s*.2,c);xc(g,-s*.06,-s*.16,s*.06,'rgba(255,255,255,.5)')},
 holo(g,w,h,P,v){const r=w/2,c=P.glow;xc(g,0,0,r,'#15181e');xc(g,0,0,r-6,'#2a303c');xGlow(g,0,0,r*.95,c,.45);xst(g,c,1.4);g.globalAlpha=.85;
  g.beginPath();g.arc(0,0,r*.6,0,TAU);g.stroke();for(let i=1;i<4;i++){g.beginPath();g.ellipse(0,0,r*.6*i/4,r*.6,0,0,TAU);g.stroke();g.beginPath();g.ellipse(0,0,r*.6,r*.6*i/4,0,0,TAU);g.stroke()}g.globalAlpha=1;xc(g,0,0,4,'#fff')},
 console(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xrr(g,-L/2,-S/2,L,S,6,'#1a1e26');xrr(g,-L/2+4,-S/2+4,L-8,S*.55,4,'#0b2a3a');
  for(let i=0;i<3;i++)xr(g,-L/2+10+i*(L-20)/3,-S/2+8,(L-20)/3-6,S*.4,i==1?'#0e3a2a':'#0e2f44');xst(g,P.glow,1.2);g.beginPath();for(let i=0;i<3;i++){const x=-L/2+12+i*(L-20)/3;g.moveTo(x,-S/2+14);g.lineTo(x+(L-20)/3-12,-S/2+12+xh(v,i)*S*.3)}g.stroke();
  for(let i=0;i<Math.floor(L/12);i++)xc(g,-L/2+8+i*12,S/2-9,2.4,P.led[(i+v)%3]);g.restore()},
 holotable(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#15181e');xc(g,0,0,r-6,'#262c36');xGlow(g,0,0,r-8,P.glow,.5);xst(g,P.glow,1.2);g.globalAlpha=.8;
  for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(-r*.6,i*r*.15);g.lineTo(r*.6,i*r*.15);g.moveTo(i*r*.15,-r*.6);g.lineTo(i*r*.15,r*.6);g.stroke()}
  g.globalAlpha=1;xc(g,(xh(v,1)-.5)*r*.6,(xh(v,2)-.5)*r*.6,4,'#ff4a4a');xc(g,(xh(v,3)-.5)*r*.6,(xh(v,4)-.5)*r*.6,4,'#7dff8a')},
 engine(g,w,h,P,v){const r=w/2,c=v%2?'#ffb040':P.glow;xc(g,0,0,r,'#101317');xc(g,0,0,r-6,P.metal[1]);for(let i=0;i<14;i++){const a=i*TAU/14;xc(g,Math.cos(a)*(r-12),Math.sin(a)*(r-12),3,'#9aa2ac')}
  xc(g,0,0,r*.74,'#1a1e24');xst(g,'#b0703a',r*.1);for(let i=0;i<16;i++){const a=i*TAU/16;g.beginPath();g.arc(0,0,r*.62,a,a+.28);g.stroke()}
  const gr=g.createRadialGradient(0,0,1,0,0,r*.5);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.5,0,TAU);g.fill();
  for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2+Math.PI/4);xr(g,r*.72,-8,r*.3,16,'#2a2f36');xr(g,r*.72,-3,r*.3,6,c);g.restore()}},
 // navetta in manutenzione: occupa tutto il rettangolo fisico (muso, ali e motori arrivano ai bordi); la piazzola (pavimento, bordo a strisce) e le attrezzature
 // (trattore di traino, casse, fusti, carrello degli attrezzi, drone, coni, bombole, presa di carburante con tubo, fari) stanno solo negli spazi lasciati liberi:
 // davanti alle ali, ai lati del muso, dietro le ali · varianti dal numero v: lato delle casse, stiva aperta o chiusa, motori caldi · immagine in cache: nessun costo a ogni fotogramma
 shuttle(g,w,h,P,v){const L=w/2,S=h/2,c=P.crate[v%4][0],R=i=>xh(v,i+40),sy=R(1)<.5?1:-1,k=.985,dx=0,gear=dx+L*.8*k,
   poly=(p,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();g.fill()},
   at=(f,x,y,ww,hh,a,vv,sc)=>{sc=sc||1;g.save();g.translate(x,y);g.rotate(a||0);xr(g,-ww/2+2,-hh/2+3,ww,hh,'rgba(0,0,0,.3)');g.scale(sc,sc);(XA[f]||XA.crate)(g,ww/sc,hh/sc,P,vv|0);g.restore()},   // oggetto del catalogo con la sua ombra (sc: disegnato più grande e rimpicciolito)
   hose=(x0,y0,x1,y1,c1,c2)=>{for(const[lw,cc]of[[3.4,'#101214'],[1.7,c1]]){xst(g,cc,lw);g.beginPath();g.moveTo(x0,y0);g.bezierCurveTo(c2[0],c2[1],c2[2],c2[3],x1,y1);g.stroke()}};
  // ---- 1) piazzola ----
  xr(g,-L,-S,w,h,'#15191e');xr(g,-L+2,-S+2,w-4,h-4,'#272c33');
  const st=Math.max(16,S*.42);xst(g,'rgba(0,0,0,.42)',1);g.beginPath();for(let x=-L+st;x<L-2;x+=st){g.moveTo(x,-S+2);g.lineTo(x,S-2)}for(let y=-S+st;y<S-2;y+=st){g.moveTo(-L+2,y);g.lineTo(L-2,y)}g.stroke();   // lastre del pavimento
  xst(g,'rgba(255,255,255,.05)',1);g.beginPath();for(let x=-L+st+1;x<L-2;x+=st){g.moveTo(x,-S+2);g.lineTo(x,S-2)}g.stroke();
  g.save();g.beginPath();g.rect(-L+2,-S+2,w-4,h-4);g.rect(-L+7,-S+7,w-14,h-14);g.clip('evenodd');xr(g,-L,-S,w,h,'#1b1d20');g.fillStyle=P.acc;   // bordo a strisce di sicurezza
  for(let x=-L-h;x<L+h;x+=12){g.beginPath();g.moveTo(x,-S);g.lineTo(x+6,-S);g.lineTo(x+6+h,S);g.lineTo(x+h,S);g.closePath();g.fill()}g.restore();
  g.save();g.beginPath();g.rect(-L+7,-S+7,w-14,h-14);g.clip();
  g.globalAlpha=.32;xst(g,P.acc,2);g.beginPath();g.arc(dx,0,S*.8,0,TAU);g.stroke();g.setLineDash([S*.16,S*.12]);g.beginPath();g.moveTo(-L+12,0);g.lineTo(L-12,0);g.stroke();g.setLineDash([]);   // cerchio di appontaggio e linea guida
  g.globalAlpha=1;g.restore();
  for(const ax of[-1,1])for(const ay of[-1,1]){xGlow(g,ax*(L-4.5),ay*(S-4.5),7,P.led[0],.55);xc(g,ax*(L-4.5),ay*(S-4.5),1.8,P.led[0])}   // luci agli angoli
  // ---- 2) attrezzature, solo negli spazi liberi: ai lati del muso (x da L*.14, |y| oltre S*.42), davanti alle ali, dietro le ali (angoli di coda) ----
  const q=S*.28,ey=S-8;
  at('crate',L*.16+q/2,sy*(ey-q/2),q,q,0,v);at('crate',L*.16+q*1.6,sy*(ey-q*.45),q*.9,q*.9,.12,v+1);at('crate',L*.16+q*.8,sy*(ey-q*1.42),q*.72,q*.72,-.1,v+2);   // casse
  {const bw=L*.22,sc=bw/60;at('barrels',L*.55,sy*(ey-bw/4-1),bw,bw/2,0,v+1,sc)}   // fila di fusti (disegnati in grande e rimpiccioliti)
  at('toolcart',L*.24,-sy*(ey-S*.12),L*.3,S*.22,0,v);   // carrello degli attrezzi
  at('drone',L*.5,-sy*S*.6,S*.27,S*.27,.3,v,S*.27/36);xGlow(g,L*.5,-sy*S*.6,S*.22,P.glow,.25);   // drone di manutenzione
  for(const cx of[L*.68,L*.8]){const cy=-sy*(ey-S*.07);xc(g,cx+1,cy+2,S*.06,'rgba(0,0,0,.3)');xc(g,cx,cy,S*.06,'#ff7a1a');xc(g,cx,cy,S*.035,'#f2f2f2');xc(g,cx,cy,S*.018,'#ff7a1a')}   // coni
  for(let i=0;i<3;i++){const bx=L*.74+i*S*.1,by=-sy*S*.5;xc(g,bx+1,by+2,S*.045,'rgba(0,0,0,.3)');xc(g,bx,by,S*.045,i==1?'#e8e8e8':'#2f8a4a');xc(g,bx-S*.012,by-S*.012,S*.015,'rgba(255,255,255,.6)')}   // bombole
  {const tl=L*.17,tb=S*.3,tx=L*.83,ty=sy*S*.66,ta=0;   // trattore di traino al lato del muso, parallelo alla navetta: la barra passa sotto la fusoliera fino al carrello anteriore
   xst(g,'#2a2e34',2.4);g.beginPath();g.moveTo(tx-Math.cos(ta)*tl/2,ty-Math.sin(ta)*tl/2);g.lineTo(gear,0);g.stroke();
   g.save();g.translate(tx,ty);g.rotate(ta);xr(g,-tl/2+2,-tb/2+3,tl,tb,'rgba(0,0,0,.35)');
   for(const wx of[-tl*.3,tl*.3])for(const wy of[-1,1])xr(g,wx-tl*.12,wy*tb*.42-tb*.1,tl*.24,tb*.2,'#0f1114');
   xrr(g,-tl/2,-tb*.4,tl,tb*.8,2,P.acc);xr(g,-tl/2+1,-tb*.4,tl-2,tb*.1,shade(P.acc,.3));
   g.save();g.beginPath();g.rect(-tl/2,-tb*.4,tl*.35,tb*.8);g.clip();g.fillStyle='#1a1a1a';for(let y=-tb;y<tb;y+=5){g.beginPath();g.moveTo(-tl/2,y);g.lineTo(-tl/2+tl*.35,y+tl*.35);g.lineTo(-tl/2+tl*.35,y+tl*.35+2.5);g.lineTo(-tl/2,y+2.5);g.fill()}g.restore();   // muso a strisce
   xrr(g,tl*.02,-tb*.28,tl*.36,tb*.56,2,'#1d232b');xr(g,tl*.05,-tb*.22,tl*.1,tb*.44,'#5fb4e0');xGlow(g,tl*.25,0,5,'#ff8a1e',.7);xc(g,tl*.25,0,1.5,'#ffb050');g.restore()}
  const hx=-L*.16,hy=sy*(S-10);xr(g,hx-6,hy-4,12,8,'#2a2e34');xr(g,hx-4,hy-2,8,4,P.acc);   // presa di carburante nel pavimento, davanti all'ala (il tubo si disegna sopra l'ala)
  for(const fy of[-1,1]){const fx=-L+14,fyy=fy*(S-14),a=Math.atan2(-fyy,-fx);   // fari su treppiede negli angoli di coda, puntati sulla navetta; il cavo passa sotto l'ala
   hose(fx,fyy,hx,hy,'#2b2f35',[fx+L*.2,fyy*.7,hx-L*.15,hy*.6]);
   g.save();g.translate(fx,fyy);xst(g,'#4a5058',1.4);g.beginPath();for(let i=0;i<3;i++){const b=a+Math.PI+(i-1)*1.1;g.moveTo(0,0);g.lineTo(Math.cos(b)*6,Math.sin(b)*6)}g.stroke();
   g.rotate(a);xGlow(g,S*.28,0,S*.32,'rgba(255,240,200,.55)',.45);xrr(g,-3,-4,6,8,1.5,'#2a2e34');xr(g,2,-3,1.6,6,'#fff6d0');g.restore()}
  // ---- 3) la navetta ----
  g.save();g.translate(dx,0);g.scale(k,k);
  const WING=[[-L*.4,0],[-L*.8,-S],[-L*.55,-S],[L*.1,-S*.3],[L*.1,S*.3],[-L*.55,S],[-L*.8,S]],BODY=[[L,0],[L*.5,-S*.36],[-L*.9,-S*.3],[-L*.9,S*.3],[L*.5,S*.36]];
  g.save();g.translate(6,8);g.globalAlpha=.4;poly(WING,'#000');poly(BODY,'#000');g.restore();   // ombra sul pavimento
  poly(WING,shade(c,-.35));
  for(const s of[-1,1]){
   poly([[-L*.46,s*S*.15],[-L*.768,s*S*.92],[-L*.69,s*S*.92],[-L*.38,s*S*.15]],shade(c,-.55));   // alettoni
   xst(g,shade(c,-.15),1);g.beginPath();g.moveTo(-L*.6,s*S*.53);g.lineTo(-L*.42,s*S*.53);g.stroke();
   xst(g,'rgba(0,0,0,.35)',1);g.beginPath();g.moveTo(-L*.56,s*S*.45);g.lineTo(-L*.06,s*S*.45);g.moveTo(-L*.68,s*S*.75);g.lineTo(-L*.34,s*S*.75);g.stroke();   // pannelli
   xst(g,shade(c,.3),2);g.beginPath();g.moveTo(-L*.55,s*S);g.lineTo(L*.1,s*S*.3);g.stroke()}   // bordo d'attacco
  xc(g,-L*.36,-sy*S*.62,S*.1,P.acc);xc(g,-L*.36,-sy*S*.62,S*.06,shade(c,-.35));xc(g,-L*.36,-sy*S*.62,S*.025,P.acc);   // insegna
  for(let i=0;i<4;i++)xr(g,-L*.5+i*L*.05,sy*S*.6,L*.035,S*.07,'rgba(0,0,0,.45)');   // sigla
  xGlow(g,-L*.68,-S*.96,6,'#ff3b3b',.8);xc(g,-L*.68,-S*.96,2.2,'#ff3b3b');xGlow(g,-L*.68,S*.96,6,'#3bff6a',.8);xc(g,-L*.68,S*.96,2.2,'#3bff6a');   // luci di posizione
  {const gr=g.createLinearGradient(0,-S*.36,0,S*.36);gr.addColorStop(0,'#868c94');gr.addColorStop(.42,'#eef0f2');gr.addColorStop(1,'#767c84');poly(BODY,gr)}   // fusoliera
  if(R(2)<.35){xr(g,-L*.58,-S*.22,L,S*.44,'#13161b');   // stiva aperta: carico e braccio robotico
   const cc=P.crate[(v+1)%4];xrr(g,-L*.5,-S*.13,L*.5,S*.26,S*.1,cc[1]);xrr(g,-L*.48,-S*.11,L*.46,S*.22,S*.08,cc[0]);xst(g,cc[1],1.5);g.beginPath();for(let i=1;i<4;i++){g.moveTo(-L*.5+i*L*.125,-S*.13);g.lineTo(-L*.5+i*L*.125,S*.13)}g.stroke();
   xst(g,'#d8dce2',2.2);g.beginPath();g.moveTo(L*.36,-S*.17);g.lineTo(L*.12,-S*.05);g.lineTo(-L*.06,-S*.12);g.stroke();xc(g,L*.12,-S*.05,2,'#ffc83a');xc(g,-L*.06,-S*.12,2.4,'#2a2e34');
   for(const s of[-1,1]){xr(g,-L*.58,s>0?S*.22:-S*.3,L,S*.08,c);xr(g,-L*.56,s>0?S*.235:-S*.285,L*.96,S*.05,shade(c,.35))}}   // portelloni aperti con i radiatori
  else{xr(g,-L*.58,-S*.22,L,S*.44,c);xst(g,shade(c,-.3),1);g.beginPath();for(let x=-L*.48;x<L*.4;x+=L*.1){g.moveTo(x,-S*.22);g.lineTo(x,S*.22)}g.stroke();   // stiva chiusa: portelloni a costole
   xst(g,'rgba(0,0,0,.55)',1.4);g.beginPath();g.moveTo(-L*.58,0);g.lineTo(L*.42,0);g.stroke();xst(g,shade(c,.35),1);g.beginPath();g.moveTo(-L*.58,-S*.215);g.lineTo(L*.42,-S*.215);g.moveTo(-L*.58,S*.215);g.lineTo(L*.42,S*.215);g.stroke()}
  xr(g,L*.47,-S*.33,L*.03,S*.66,P.acc);   // fascia colorata
  xst(g,'rgba(0,0,0,.3)',1);g.beginPath();g.moveTo(-L*.66,-S*.31);g.lineTo(-L*.66,S*.31);g.moveTo(L*.56,-S*.31);g.lineTo(L*.56,S*.31);g.stroke();   // giunte
  poly([[L,0],[L*.84,-S*.18],[L*.84,S*.18]],'#25282d');   // muso (scudo termico)
  for(let i=-2;i<=2;i++){const x=L*.7-Math.abs(i)*L*.035,y=i*S*.075;xr(g,x-L*.03,y-S*.03,L*.06,S*.06,'#132c42');xr(g,x-L*.03,y-S*.03,L*.06,S*.018,'#5fb4e0')}   // finestrini della cabina
  for(const s of[-1,1]){xr(g,L*.86,s*S*.1-1.5,3,3,'#2a2e34');xr(g,L*.6,s*S*.29-1.5,3,3,'#2a2e34')}   // propulsori di manovra
  for(const s of[-1,1]){g.fillStyle='#b5bac1';g.beginPath();g.ellipse(-L*.74,s*S*.25,L*.17,S*.09,0,0,TAU);g.fill();xc(g,-L*.9,s*S*.25,S*.05,'#2b2f35')}   // gondole dei motori di manovra
  xr(g,-L*.98,-S*.04,L*.45,S*.08,'#3a3f47');xr(g,-L*.98,-S*.04,L*.45,S*.022,'#6b727c');   // deriva (vista dall'alto)
  for(const y of[-S*.15,0,S*.15]){xr(g,-L*1.01,y-S*.055,L*.11,S*.11,'#2b2f35');xr(g,-L*1.01,y-S*.035,L*.04,S*.07,'#0f1114');if(R(4)<.3)xGlow(g,-L*1.03,y,S*.14,P.glow,.6)}   // motori principali (ancora caldi in qualche variante)
  xst(g,'rgba(0,0,0,.45)',1.2);g.beginPath();g.moveTo(BODY[0][0],BODY[0][1]);for(const p of BODY)g.lineTo(p[0],p[1]);g.closePath();g.stroke();
  g.restore();
  {const wx=dx-L*.36*k,wy=sy*S*.52*k;hose(hx,hy,wx,wy,'#d06a1e',[hx+L*.05,hy-sy*S*.12,wx+L*.1,wy+sy*S*.1]);xc(g,wx,wy,2.3,'#d06a1e')}},   // tubo del carburante dalla presa all'ala
 bunk(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#2a2f36');xr(g,-L/2+3,-S/2+3,L-6,S-6,'#dfe2e6');
  xr(g,-L/2+4,-S/2+4,L*.22,S-8,'#ffffff');xr(g,-L/2+L*.3,-S/2+3,L*.68,S-6,P.cloth[v%4]);xst(g,'rgba(0,0,0,.25)',1);g.beginPath();g.moveTo(-L/2+L*.3,0);g.lineTo(L/2-4,0);g.stroke();g.restore()},
 medbed(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#8a929c');xrr(g,-L/2+3,-S/2+3,L-6,S-6,6,'#cfe6f0');xr(g,-L/2+5,-S/2+6,L*.2,S-12,'#ffffff');
  xr(g,L/2-22,-S/2-8,18,10,'#1a1e24');xst(g,'#7dff8a',1.2);g.beginPath();g.moveTo(L/2-20,-S/2-3);g.lineTo(L/2-15,-S/2-3);g.lineTo(L/2-13,-S/2-7);g.lineTo(L/2-10,-S/2);g.lineTo(L/2-6,-S/2-3);g.stroke();g.restore()},
 rack(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#1a1d22');xr(g,-L/2+2,-S/2+2,L-4,S-4,'#2e333b');
  for(let x=-L/2+10;x<L/2-6;x+=13){xr(g,x,-S/2+4,4,S-8,'#0d0f12');xr(g,x-1,S/2-9,6,5,'#4a3a2a')}g.restore()},
 pump(g,w,h,P,v){const r=w/2;xr(g,-r*.2,-r*.95,r*.4,r*1.9,'#3a4048');xc(g,0,0,r*.8,P.metal[1]);xc(g,0,0,r*.7,P.acc);xc(g,0,0,r*.5,shade(P.acc,-.35));
  xr(g,r*.4,-r*.25,r*.6,r*.5,P.metal[0]);xc(g,-r*.3,-r*.3,r*.22,'#c0392b');xst(g,'#7a1a12',1.5);for(let i=0;i<4;i++){const a=i*Math.PI/2;g.beginPath();g.moveTo(-r*.3,-r*.3);g.lineTo(-r*.3+Math.cos(a)*r*.2,-r*.3+Math.sin(a)*r*.2);g.stroke()}},
 hydro(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#3a4048');xr(g,-L/2+3,-S/2+3,L-6,S-6,'#24282e');
  for(let x=-L/2+10;x<L/2-6;x+=13)for(const y of[-S/4,S/4]){xc(g,x,y,5.5,['#3e9a3a','#5aba42','#2f7a2e'][(Math.abs(x|0)+v)%3])}xr(g,-L/2+3,-1.5,L-6,3,'rgba(220,120,255,.7)');g.restore()},
 locker(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w,n=Math.max(2,Math.floor(L/24)),c=P.metal[0];xr(g,-L/2,-S/2,L,S,'#1a1d22');
  for(let i=0;i<n;i++){const x=-L/2+2+i*(L-4)/n;xr(g,x,-S/2+2,(L-4)/n-2,S-4,i%2?c:shade(c,-.12));xr(g,x+3,-S/2+5,(L-4)/n-8,2,'rgba(0,0,0,.4)');xr(g,x+(L-4)/n-7,0,2,5,'#ccc')}g.restore()},
 barrier(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#5a5a56');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#8a8a82');g.save();g.beginPath();g.rect(-w/2+3,-h/2+3,w-6,h-6);g.clip();g.fillStyle=P.acc;
  for(let x=-w/2-h;x<w/2+h;x+=20){g.beginPath();g.moveTo(x,-h/2);g.lineTo(x+10,-h/2);g.lineTo(x+10-h,h/2);g.lineTo(x-h,h/2);g.fill()}g.restore()},
 pillar(g,w,h,P,v){const r=w/2;if(M.th==3){g.fillStyle=P.pil[1];g.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.fillStyle=P.pil[0];g.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6;g.lineTo(Math.cos(a)*(r-4),Math.sin(a)*(r-4))}g.closePath();g.fill();xc(g,0,0,4,P.acc);return}
  xc(g,0,0,r,P.pil[1]);const gr=g.createRadialGradient(-r*.3,-r*.3,1,0,0,r-3);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,P.pil[0]);gr.addColorStop(1,P.pil[1]);g.fillStyle=gr;g.beginPath();g.arc(0,0,r-3,0,TAU);g.fill();
  if(M.th==4){xst(g,'#1a3038',2);g.beginPath();g.arc(0,0,r*.6,0,TAU);g.stroke()}},
 column(g,w,h,P,v,o){const cc=o&&o.cc;xr(g,-w/2,-h/2,w,h,cc?xmix(cc,'#000000',.55):P.pil[1]);xr(g,-w/2+4,-h/2+4,w-8,h-8,cc?xmix(cc,'#000000',.18):P.pil[0])},   // tinta simile al pavimento del corridoio
 cabin(g,w,h,P,v){const R2=P.roof;xr(g,-w/2,-h/2,w,h,'#0b0d10');xr(g,-w/2+5,-h/2+5,w-10,h-10,R2[0]);
  if(M.th==2&&v%2==0){xr(g,-w/2+8,-h/2+8,w-16,h-16,'rgba(110,200,255,.25)');xst(g,'rgba(200,240,255,.35)',1.2);g.beginPath();for(let x=-w/2+8;x<w/2-8;x+=w/4){g.moveTo(x,-h/2+8);g.lineTo(x,h/2-8)}g.stroke();   // ufficio vetrato: si vedono le scrivanie
   for(let i=0;i<3;i++)xr(g,-w/2+16+i*(w-32)/3,-6,(w-32)/3-10,14,'rgba(230,226,214,.55)')}
  else{xst(g,'rgba(0,0,0,.25)',1.5);g.beginPath();for(let x=-w/2+5+(w-10)/4;x<w/2-5;x+=(w-10)/4){g.moveTo(x,-h/2+5);g.lineTo(x,h/2-5)}g.stroke();
   xr(g,-w/2+5,-h/2+5,w-10,4,R2[1]);for(let i=0;i<2;i++){const x=(xh(v,i)-.5)*w*.5,y=(xh(v,i+9)-.5)*h*.5;xr(g,x-14,y-14,28,28,'#2a2e34');xc(g,x,y,10,'#15181c');xst(g,'#8a92a0',1.4);g.beginPath();g.moveTo(x-8,y);g.lineTo(x+8,y);g.moveTo(x,y-8);g.lineTo(x,y+8);g.stroke()}
   xr(g,w/2-30,h/2-22,18,12,P.glow);xc(g,-w/2+16,h/2-16,4,P.acc)}},
 core(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#07080a');xr(g,-w/2+6,-h/2+6,w-12,h-12,'#11141a');xst(g,P.glow,1);g.globalAlpha=.55;g.beginPath();for(let x=-w/2+14;x<w/2-8;x+=14){g.moveTo(x,-h/2+8);g.lineTo(x,h/2-8)}for(let y=-h/2+14;y<h/2-8;y+=14){g.moveTo(-w/2+8,y);g.lineTo(w/2-8,y)}g.stroke();g.globalAlpha=1;
  xGlow(g,0,0,Math.min(w,h)*.35,P.glow,.6);xc(g,0,0,Math.min(w,h)*.16,'#0b0d10');xst(g,P.glow,3);g.beginPath();g.arc(0,0,Math.min(w,h)*.16,0,TAU);g.stroke()},
 reactor(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#0d0f12');g.save();g.beginPath();g.arc(0,0,r-2,0,TAU);g.arc(0,0,r-20,0,TAU,true);g.clip();for(let i=0;i<36;i++){const a=i*TAU/36;g.fillStyle=i%2?'#ffd23f':'#111';g.beginPath();g.moveTo(0,0);g.arc(0,0,r,a,a+TAU/36);g.fill()}g.restore();
  xc(g,0,0,r-22,'#3a424e');xc(g,0,0,r*.72,'#1a1e24');for(let i=0;i<8;i++){const a=i*TAU/8;xc(g,Math.cos(a)*r*.82,Math.sin(a)*r*.82,6,'#9aa2ac');g.save();g.rotate(a);xr(g,r*.36,-6,r*.34,12,'#2a2f36');g.restore()}
  const c=v%2?'#7dff8a':P.glow,gr=g.createRadialGradient(0,0,1,0,0,r*.42);gr.addColorStop(0,'#ffffff');gr.addColorStop(.3,c);gr.addColorStop(1,shade(c,-.7));g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.42,0,TAU);g.fill();
  xst(g,'rgba(0,0,0,.45)',2);for(let i=0;i<6;i++){const a=i*TAU/6;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*r*.42,Math.sin(a)*r*.42);g.stroke()}},
 aquarium(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#1c2a30');xc(g,0,0,r-8,'#4a6a72');const gr=g.createRadialGradient(-r*.2,-r*.2,r*.1,0,0,r-12);gr.addColorStop(0,'#5fd8f0');gr.addColorStop(1,'#0b4a62');g.fillStyle=gr;g.beginPath();g.arc(0,0,r-12,0,TAU);g.fill();
  for(let i=0;i<9;i++){const a=xh(v,i)*TAU,d=xh(v,i+20)*(r-30);xc(g,Math.cos(a)*d,Math.sin(a)*d,6+xh(v,i+40)*12,['#ff6a8a','#ff9a3a','#c25fff','#3fe07a'][i%4])}   // coralli
  for(let i=0;i<14;i++){const a=xh(v,i+60)*TAU,d=xh(v,i+80)*(r-26),x=Math.cos(a)*d,y=Math.sin(a)*d,an=xh(v,i+99)*TAU,c=['#ffd23f','#ff7a3a','#7fd8ff','#ffffff'][i%4];g.save();g.translate(x,y);g.rotate(an);g.fillStyle=c;g.beginPath();g.ellipse(0,0,6,3,0,0,TAU);g.fill();g.beginPath();g.moveTo(-5,0);g.lineTo(-10,-3);g.lineTo(-10,3);g.closePath();g.fill();g.restore()}
  xst(g,'rgba(255,255,255,.4)',3);g.beginPath();g.arc(0,0,r-16,3.5,4.5);g.stroke()},
 bridge(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#0b0d10');xr(g,-w/2+5,-h/2+5,w-10,h-10,P.roof[0]);g.fillStyle='rgba(110,220,255,.45)';g.beginPath();g.moveTo(w/2-5,-h/2+12);g.lineTo(w/2-28,-h/2+12);g.lineTo(w/2-28,h/2-12);g.lineTo(w/2-5,h/2-12);g.closePath();g.fill();
  xc(g,-w*.15,0,Math.min(w,h)*.18,'#2a303a');xst(g,P.glow,2);g.beginPath();g.arc(-w*.15,0,Math.min(w,h)*.12,0,TAU);g.stroke();xr(g,-w/2+12,-h/2+10,w*.3,6,P.acc)},
 armcrates(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#1a1d14');const C=['#4b5a2a','#5a6a32','#3f4d24'];for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=-w/2+4+i*(w-8)/2,y=-h/2+4+j*(h-8)/2,cw=(w-8)/2-3,ch=(h-8)/2-3;xr(g,x,y,cw,ch,C[(i+j+v)%3]);xr(g,x+2,y+2,cw-4,ch-4,xmix(C[(i+j+v)%3],'#ffffff',.08));
   g.fillStyle='rgba(255,210,63,.75)';g.fillRect(x+4,y+ch/2-2,cw-8,4);xst(g,'rgba(0,0,0,.4)',1.5);g.strokeRect(x+.5,y+.5,cw-1,ch-1)}xr(g,-w/2+4,-3,w-8,6,'rgba(0,0,0,.35)')},   // casse di armi (armeria dell'hangar)
 lift(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#0b0d10');g.save();g.beginPath();g.rect(-w/2+4,-h/2+4,w-8,h-8);g.clip();g.fillStyle=P.acc;for(let x=-w;x<w;x+=24){g.beginPath();g.moveTo(x,-h/2);g.lineTo(x+12,-h/2);g.lineTo(x+12-h,h/2);g.lineTo(x-h,h/2);g.fill()}g.restore();
  xr(g,-w/2+14,-h/2+14,w-28,h-28,'#3a4048');xst(g,'rgba(0,0,0,.4)',1);g.beginPath();for(let x=-w/2+20;x<w/2-14;x+=10){g.moveTo(x,-h/2+14);g.lineTo(x,h/2-14)}g.stroke();
  g.fillStyle=P.acc;for(const s of[-1,1]){g.beginPath();g.moveTo(0,s*h*.18);g.lineTo(-14,s*h*.05);g.lineTo(14,s*h*.05);g.closePath();g.fill()}},
 // Base lunare: cupola di vetro su anello di metallo (edifici tondi, ottagonali, esagonali)
 // --- nuovi oggetti
 armchair(g,w,h,P,v){const c=P.cloth[v%4];xrr(g,-w/2,-h/2,w,h,9,shade(c,-.35));xrr(g,-w/2+7,-h/2+12,w-14,h-15,6,c);xrr(g,-w/2,-h/2+8,7,h-8,3,shade(c,-.2));xrr(g,w/2-7,-h/2+8,7,h-8,3,shade(c,-.2))},
 chair(g,w,h,P,v){xrr(g,-w/2,-h/2,w,h,6,'#2e323a');xrr(g,-w/2+3,-h/2+8,w-6,h-11,5,['#4a5a7a','#6a4a4a','#4a6a5a','#5a5a5a'][v%4]);xr(g,-w/2+4,-h/2+2,w-8,4,'#5a606a')},
 rail(g,w,h,P,v){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-w/2,-1,w,h/2+4);xr(g,-w/2,-3,w,6,'#4a525c');xr(g,-w/2,-1.2,w,2.4,P.acc);
  for(let x=-w/2+7;x<w/2-3;x+=20){xc(g,x,0,4.6,'#22262c');xc(g,x,0,2.6,'#9aa2ac')}},
 shaft(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#1a1e24');xc(g,0,0,r-5,P.pil[1]);xc(g,0,0,r-12,P.pil[0]);xc(g,0,0,r*.62,'#0a1218');
  const gr=g.createRadialGradient(0,0,r*.05,0,0,r*.58);gr.addColorStop(0,v%2?'#ffe6b0':'#cfefff');gr.addColorStop(1,'#14303c');g.globalAlpha=.85;g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.57,0,TAU);g.fill();g.globalAlpha=1;
  g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=2;for(let i=0;i<8;i++){const a=i*TAU/8;g.beginPath();g.moveTo(Math.cos(a)*r*.57,Math.sin(a)*r*.57);g.lineTo(Math.cos(a)*(r-12),Math.sin(a)*(r-12));g.stroke()}
  for(let i=0;i<16;i++){const a=i*TAU/16;xc(g,Math.cos(a)*(r-8),Math.sin(a)*(r-8),2.4,P.led[i%3])}xrr(g,-r*.22,-r*.22,r*.44,r*.44,6,'rgba(40,50,60,.7)');xr(g,-r*.2,-1.5,r*.4,3,P.acc)},
 vend(g,w,h,P,v){const c=['#b03030','#2a6ab0','#2a8a4a','#c08a20'][v%4];xrr(g,-w/2,-h/2,w,h,4,shade(c,-.4));xrr(g,-w/2+3,-h/2+3,w-6,h-6,3,c);xr(g,-w/2+6,-h/2+5,w*.62,h-10,'#1a2a36');
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)xc(g,-w/2+12+i*(w*.62-12)/3,-h/2+12+j*(h-22)/2,3,['#ffd27a','#ff6a6a','#7affc8'][(i+j+v)%3]);xr(g,w/2-w*.28,-h/2+8,w*.2,h*.25,'#d0d4d8');xc(g,w/2-w*.18,h*.15,3,P.led[0])},
 pot(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#6a4a32');xc(g,0,0,r-4,'#3a2a1a');const c=['#3a7a3a','#4a8a2a','#2a6a4a'][v%3];
  for(let i=0;i<7;i++){const a=i*TAU/7+v,d=r*.45;xc(g,Math.cos(a)*d,Math.sin(a)*d,r*.42,shade(c,-.2+i%3*.12))}xc(g,0,0,r*.35,shade(c,.2))},
 bigscreen(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#14161a');xr(g,-L/2+3,-S/2+3,L-6,S-6,'#0a2a3a');
  const gr=g.createLinearGradient(-L/2,0,L/2,0);gr.addColorStop(0,P.glow);gr.addColorStop(.5,'#2a6a9a');gr.addColorStop(1,P.acc);g.globalAlpha=.6;g.fillStyle=gr;g.fillRect(-L/2+5,-S/2+5,L-10,S-10);g.globalAlpha=1;
  for(let x=-L/2+10;x<L/2-10;x+=14)xr(g,x,-S/2+5,6,(S-10)*(.3+xh(x|0,v)*.7),'rgba(255,255,255,.25)');g.restore()},
 robot(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#2a2e34');xc(g,0,0,r-3,v%2?'#c8ccd2':'#9aa2ac');xc(g,0,0,r*.6,'#3a3e46');xc(g,r*.2,-r*.15,r*.18,P.led[v%3]);xc(g,r*.2,r*.15,r*.18,P.led[v%3]);
  xr(g,-r-4,-4,8,8,'#555');xr(g,r-4,-4,8,8,'#555')},
 copier(g,w,h,P,v){xrr(g,-w/2,-h/2,w,h,4,'#9aa0a8');xrr(g,-w/2+3,-h/2+3,w-6,h-6,3,'#d8dce0');xr(g,-w/2+6,-h/2+6,w-12,h*.45,'#4a5058');xr(g,-w/2+8,-h/2+8,w-16,h*.45-4,'#6a8aa0');xr(g,w/2-16,h/2-12,10,6,'#2a2e34');xc(g,-w/2+12,h/2-10,3,'#7dff8a')},
 bin(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#2a2e34');xc(g,0,0,r-3,['#3a6a3a','#2a4a7a','#4a5a4a'][v%3]);xc(g,0,0,r*.55,'#14161a')},
 books(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#4a3222');let x=-L/2+3;
  while(x<L/2-4){const bw=4+xh(x|0,v)*5,c=['#8a2a2a','#2a4a7a','#3a6a3a','#a08a3a','#5a3a6a','#c8c0a8'][(x*7|0)%6];xr(g,x,-S/2+3,bw-1,S-6,c);x+=bw}g.restore()},
 sculpt(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#3a3e46');xc(g,0,0,r-4,'#6a6e76');g.fillStyle=v%2?'#c9a74a':'#a8d8e8';g.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10,d=i%2?r*.3:r*.72;g.lineTo(Math.cos(a)*d,Math.sin(a)*d)}g.closePath();g.fill();
  xc(g,0,0,r*.18,'#ffffff');xGlow(g,0,0,r*.8,P.glow,.25)},
 arcade(g,w,h,P,v){xrr(g,-w/2,-h/2,w,h,4,'#1a1a24');xr(g,-w/2+4,-h/2+4,w-8,h*.5,['#5a2a8a','#2a5a8a','#8a2a4a'][v%3]);xr(g,-w/2+8,-h/2+8,w-16,h*.5-8,'#0a1420');
  for(let i=0;i<5;i++)xr(g,-w/2+10+i*(w-20)/5,-h/2+12+xh(i,v)*(h*.3),4,4,P.led[i%3]);xc(g,-w*.2,h*.22,4,'#ff4a4a');xc(g,w*.1,h*.22,4,'#4aff7a');xc(g,w*.25,h*.22,4,'#4a7aff')},
 bench2(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2+6,-S/2,6,S,'#2a2e34');xr(g,L/2-12,-S/2,6,S,'#2a2e34');
  for(let i=0;i<3;i++)xrr(g,-L/2,-S/2+2+i*(S-4)/3,L,(S-4)/3-2,2,i%2?'#8a6a48':'#9a7a52');g.restore()},
 stall(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#6a7a84');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#c8d4dc');xrr(g,-w*.22,-h*.3,w*.44,h*.5,10,'#f4f8fa');xrr(g,-w*.16,-h*.22,w*.32,h*.34,8,'#b8c8d0');xr(g,-w/2,h/2-6,w,6,'#5a6a74')},
 sink(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#8a9aa4');xr(g,-L/2+2,-S/2+2,L-4,S-4,'#e4ecf0');
  const n=Math.max(1,Math.floor(L/56));for(let i=0;i<n;i++){const x=-L/2+(i+.5)*L/n;xrr(g,x-16,-S/2+8,32,S-16,8,'#b8c8d0');xc(g,x,-S/2+5,3,'#9aa4aa')}g.restore()},
 mechbay(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#2a2e34');xr(g,-w/2+5,-h/2+5,w-10,h-10,'#3a4048');g.strokeStyle=P.acc;g.lineWidth=4;g.setLineDash([10,8]);g.strokeRect(-w/2+9,-h/2+9,w-18,h-18);g.setLineDash([]);
  xr(g,-w*.28,-h*.32,w*.56,h*.64,'#5a636e');xr(g,-w*.18,-h*.22,w*.36,h*.3,'#6e7884');xr(g,-w*.36,-h*.1,w*.1,h*.36,'#4a525c');xr(g,w*.26,-h*.1,w*.1,h*.36,'#4a525c');xc(g,0,-h*.08,5,P.led[0]);
  xr(g,-w/2,-h/2,8,h,'#1a1d22');xr(g,w/2-8,-h/2,8,h,'#1a1d22')},
 torp(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#2a3038');const n=Math.max(1,Math.floor(S/26));
  for(let i=0;i<n;i++){const y=-S/2+(i+.5)*S/n,r=S/n*.38;xrr(g,-L/2+8,y-r,L-24,r*2,r,'#6a747e');xr(g,-L/2+8+(L-24)*.7,y-r,4,r*2,P.acc);g.fillStyle='#4a525c';g.beginPath();g.moveTo(L/2-16,y);g.lineTo(L/2-4,y-r*1.3);g.lineTo(L/2-4,y+r*1.3);g.fill()}g.restore()},
 fuelc(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#2a2e34');const n=Math.max(2,Math.floor(L/34));
  for(let i=0;i<n;i++){const x=-L/2+(i+.5)*L/n;xc(g,x,0,S*.38,'#7a2a1a');xc(g,x,0,S*.3,v%2?'#c04a2a':'#d0a030');xc(g,x-3,-3,S*.08,'rgba(255,255,255,.4)')}xr(g,-L/2,-2,L,4,'#14161a');g.restore()},
 cryo(g,w,h,P,v){xrr(g,-w/2,-h/2,w,h,w*.45,'#3a4250');xrr(g,-w/2+4,-h/2+4,w-8,h-8,w*.4,'#8ab8d0');const gr=g.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,'rgba(220,250,255,.7)');gr.addColorStop(1,'rgba(80,160,200,.3)');
  g.fillStyle=gr;g.beginPath();g.roundRect(-w/2+7,-h/2+7,w-14,h-14,w*.35);g.fill();xrr(g,-w*.18,-h*.28,w*.36,h*.56,w*.16,'rgba(40,60,80,.45)');xc(g,0,h/2-8,3,P.led[0])},
 ammo(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#3a4426');xr(g,-w/2+3,-h/2+3,w-6,h-6,'#5e6b3a');xr(g,-w/2+3,-2,w-6,4,'#2e3620');xr(g,-6,-h/2+4,12,5,'#ffd23f');g.fillStyle='#ffd23f';g.font='bold 9px monospace';g.textAlign='center';g.fillText('AMMO',0,h/2-6)},
 drone(g,w,h,P,v){const r=w/2;g.strokeStyle='#3a3e46';g.lineWidth=5;g.beginPath();g.moveTo(-r*.7,-r*.7);g.lineTo(r*.7,r*.7);g.moveTo(r*.7,-r*.7);g.lineTo(-r*.7,r*.7);g.stroke();
  for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){xc(g,sx*r*.7,sy*r*.7,r*.3,'rgba(30,34,40,.85)');g.strokeStyle='rgba(200,210,220,.4)';g.lineWidth=1.5;g.beginPath();g.arc(sx*r*.7,sy*r*.7,r*.28,0,TAU);g.stroke()}
  xrr(g,-r*.35,-r*.35,r*.7,r*.7,4,'#5a636e');xc(g,0,0,r*.14,P.led[v%3])},
 cargo(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#2a2e34');const c=P.crate[(v+1)%P.crate.length];xr(g,-w/2+4,-h/2+4,w-8,h-8,c[0]);g.strokeStyle=c[1];g.lineWidth=3;g.beginPath();
  for(let x=-w/2+14;x<w/2-8;x+=14){g.moveTo(x,-h/2+4);g.lineTo(x,h/2-4)}g.stroke();xr(g,-w*.2,-h*.12,w*.4,h*.24,'#14161a');xr(g,-w*.18,-h*.1,w*.36,h*.2,P.acc)},
 o2(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#2a3038');const n=Math.max(2,Math.floor(L/26));
  for(let i=0;i<n;i++){const x=-L/2+(i+.5)*L/n;xc(g,x,0,S*.32,v%2?'#2a6a8a':'#e0e4e8');xc(g,x,0,S*.14,'#8a929c');xc(g,x-2,-2,S*.06,'rgba(255,255,255,.6)')}g.restore()},
 minisub(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xrr(g,-L/2,-S*.38,L,S*.76,S*.38,'#c8a030');xrr(g,-L/2+4,-S*.32,L-8,S*.64,S*.32,'#e8c040');
  g.fillStyle='#14303a';g.beginPath();g.ellipse(L*.26,0,S*.26,S*.22,0,0,TAU);g.fill();g.fillStyle='rgba(180,240,255,.4)';g.beginPath();g.ellipse(L*.22,-S*.06,S*.12,S*.08,0,0,TAU);g.fill();
  xr(g,-L/2-4,-S/2,14,S,'#5a636e');xc(g,-L*.1,0,S*.12,'#9a7a20');g.restore()},
 suits(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;xr(g,-L/2,-S/2,L,S,'#1a1d22');const n=Math.max(2,Math.floor(L/34));
  for(let i=0;i<n;i++){const x=-L/2+(i+.5)*L/n;xrr(g,x-12,-S/2+5,24,S-10,8,M.th==4?'#c8a030':'#d8dce0');xc(g,x,-S/2+S*.35,S*.2,'#2a4a5a');xc(g,x-2,-S/2+S*.3,S*.06,'rgba(255,255,255,.5)')}g.restore()},
 valve(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#2a3038');xc(g,0,0,r-4,'#5a636e');g.strokeStyle='#b03030';g.lineWidth=5;g.beginPath();g.arc(0,0,r*.62,0,TAU);g.stroke();g.lineWidth=4;g.beginPath();
  for(let i=0;i<4;i++){const a=i*TAU/4+v;g.moveTo(0,0);g.lineTo(Math.cos(a)*r*.62,Math.sin(a)*r*.62)}g.stroke();xc(g,0,0,r*.18,'#8a929c')},
 sample(g,w,h,P,v){const r=w/2;xc(g,0,0,r,'#2a3038');xc(g,0,0,r-4,'#8ab8c8');xc(g,0,0,r-8,['#2a8a6a','#8a4ac0','#c08a2a'][v%3]);xGlow(g,0,0,r,['#4affc0','#c08aff','#ffd27a'][v%3],.35);
  for(let i=0;i<5;i++)xc(g,(xh(i,v,1)-.5)*r,(xh(i,v,2)-.5)*r,2+xh(i,v,3)*3,'rgba(255,255,255,.5)');xc(g,-r*.35,-r*.35,r*.15,'rgba(255,255,255,.5)')},
 compressor(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#22262c');xr(g,-w/2+4,-h/2+4,w-8,h-8,'#4a525c');const r=Math.min(w,h)*.3;xc(g,-w*.18,0,r,'#2a2e34');g.strokeStyle='#6a747e';g.lineWidth=2;
  for(let i=0;i<6;i++){const a=i*TAU/6+v;g.beginPath();g.moveTo(-w*.18,0);g.lineTo(-w*.18+Math.cos(a)*r,Math.sin(a)*r);g.stroke()}xr(g,w*.1,-h*.3,w*.28,h*.6,'#3a4048');for(let y=-h*.25;y<h*.25;y+=7)xr(g,w*.12,y,w*.24,3,'#1a1d22');xc(g,w*.3,h*.36,3,P.led[1])},
 dome(g,w,h,P,v,o){const r=Math.max(w,h)/2,pal=BPAL[o.pal]||['#6e7278','#a6aab0'],dv=o.dv|0,na=1+dv%3;   // guscio: anello di base, moduli d'accesso (1–3), fondo · l'interno luminoso lo disegna XL.dome
  for(let i=0;i<na;i++){const a=i*TAU/na+v+dv*.7;g.save();g.rotate(a);xrr(g,r-6,-r*.15,r*.24,r*.3,3,'#2a2e34');xr(g,r-4,-r*.12,r*.2,r*.24,pal[0]);xr(g,r+r*.12,-r*.05,r*.05,r*.1,'#1a1e24');g.restore()}   // portelli d'accesso
  xc(g,0,0,r,'#22262c');xc(g,0,0,r-2,pal[1]);xc(g,0,0,r-5,pal[0]);xc(g,0,0,r*.86,'#12161c')}};
// ===== parti luminose degli oggetti: disegnate DOPO l'ombra del crepuscolo (duskShade), quindi restano accese · una volta sola, nell'immagine dell'oggetto =====
const XL={
 // cupola: interno illuminato visto attraverso il vetro, 6 tipi (serra, abitazioni, laboratorio, parco con piscina, officina, comando), 4 trame del telaio, finestre accese sul perimetro
 dome(g,w,h,P,v,o){const r=Math.max(w,h)/2,dv=o.dv|0,ri=r*.84,ty=dv%6,fr=(dv>>1)%4,warm=ty==1||ty==4||(ty==3&&v%2),H=(i,k)=>xh(dv*7+v,i,k||91),dk=duskOn();
  const LC=warm?'255,196,120':ty==0?'190,255,170':'150,225,255';   // colore della luce interna
  if(dk){const gl=g.createRadialGradient(0,0,r*.9,0,0,r+13);gl.addColorStop(0,'rgba('+LC+',.32)');gl.addColorStop(1,'rgba('+LC+',0)');g.fillStyle=gl;g.beginPath();g.arc(0,0,r+13,0,TAU);g.fill()}   // luce che esce sul terreno
  g.save();g.beginPath();g.arc(0,0,ri,0,TAU);g.clip();
  const F=[['#3d7a3a','#5aa048'],['#c8a070','#e0c08a'],['#9fb4c4','#d0e2ee'],['#4f8a5a','#7ab070'],['#8a8478','#b0a896'],['#4a5a70','#6a7e98']][ty];xc(g,0,0,ri,F[1]);   // pavimento chiaro
  if(ty==0){for(let k=-ri;k<ri;k+=9){xr(g,-ri,k,2*ri,5,F[0])}for(let i=0;i<14;i++){const a=H(i,1)*TAU,d=Math.sqrt(H(i,2))*ri*.8;xc(g,Math.cos(a)*d,Math.sin(a)*d,r*(.06+H(i,3)*.07),i%3?'#3c9a3a':'#6cc04a')}xc(g,0,0,r*.12,'#e8f0d8')}   // serra: filari e piante
  else if(ty==1){for(const k of[.35,.7]){xst(g,'#8a6a48',2.2);g.beginPath();g.arc(0,0,ri*k,0,TAU);g.stroke()}xst(g,'#8a6a48',2);for(let i=0;i<6;i++){const a=i*TAU/6+v;g.beginPath();g.moveTo(Math.cos(a)*ri*.35,Math.sin(a)*ri*.35);g.lineTo(Math.cos(a)*ri,Math.sin(a)*ri);g.stroke()}   // abitazioni: anelli di stanze
   for(let i=0;i<12;i++){const a=(i+.5)*TAU/12,d=ri*.53;xrr(g,Math.cos(a)*d-3,Math.sin(a)*d-3,6,6,1.5,i%2?'#6a4e3a':'#5a6a7a')}xc(g,0,0,ri*.3,'#e8d0a0');xc(g,0,0,r*.1,'#6cc04a')}
  else if(ty==2){xst(g,'rgba(60,90,120,.45)',1);const s=9;for(let y=-ri;y<ri;y+=s*.87)for(let x=-ri+((y/(s*.87)|0)%2?s/2:0);x<ri;x+=s){g.beginPath();for(let k=0;k<6;k++){const a=k*TAU/6+TAU/12;g[k?'lineTo':'moveTo'](x+Math.cos(a)*s*.55,y+Math.sin(a)*s*.55)}g.closePath();g.stroke()}   // laboratorio: pavimento a esagoni
   for(let i=0;i<5;i++){const a=i*TAU/5+v,d=ri*.62;xrr(g,Math.cos(a)*d-5,Math.sin(a)*d-3,10,6,2,'#3a4a5a');xr(g,Math.cos(a)*d-3,Math.sin(a)*d-1.5,6,1.5,'#7fe8ff')}xc(g,0,0,r*.22,'#2a3a4a');xc(g,0,0,r*.16,'#5ff2ff');xc(g,0,0,r*.08,'#ffffff')}   // banchi e nucleo
  else if(ty==3){const pr=ri*(.32+H(1,4)*.15);xc(g,0,0,pr+3,'#d8d0b8');xc(g,0,0,pr,'#3aa8d8');xc(g,-pr*.25,-pr*.25,pr*.35,'#7fd8f8');   // parco con piscina
   for(let i=0;i<10;i++){const a=H(i,5)*TAU,d=pr+6+H(i,6)*(ri-pr-10);xc(g,Math.cos(a)*d,Math.sin(a)*d,r*(.06+H(i,7)*.05),i%2?'#3c8a3a':'#5aa848')}}
  else if(ty==4){xst(g,'#e8c020',2);g.setLineDash([6,5]);g.beginPath();g.arc(0,0,ri*.55,0,TAU);g.stroke();g.setLineDash([]);   // officina: corsia gialla, casse, un rover
   for(let i=0;i<7;i++){const a=H(i,8)*TAU,d=ri*(.62+H(i,9)*.25);xr(g,Math.cos(a)*d-4,Math.sin(a)*d-4,8,8,i%2?'#a07a40':'#6a7480')}g.save();g.rotate(v);xrr(g,-r*.16,-r*.09,r*.32,r*.18,3,'#d8a21a');xr(g,-r*.13,-r*.12,r*.08,r*.24,'#2a2a2a');xr(g,r*.05,-r*.12,r*.08,r*.24,'#2a2a2a');g.restore()}
  else{xc(g,0,0,ri*.42,'#33465e');for(let i=0;i<10;i++){const a=i*TAU/10;g.save();g.rotate(a);xrr(g,ri*.5,-4,ri*.18,8,2,'#2a3444');xr(g,ri*.5,-2.5,2,5,i%3?'#7fe8ff':'#ffb43c');g.restore()}   // comando: console in cerchio e tavolo olografico
   xc(g,0,0,ri*.28,'#1a2838');xst(g,'rgba(120,240,255,.9)',1.2);for(const k of[.1,.18,.26]){g.beginPath();g.arc(0,0,ri*k,0,TAU);g.stroke()}}
  const gl2=g.createRadialGradient(0,0,ri*.1,0,0,ri);gl2.addColorStop(0,'rgba('+LC+',.35)');gl2.addColorStop(1,'rgba('+LC+',0)');g.fillStyle=gl2;g.fillRect(-ri,-ri,2*ri,2*ri);   // luce interna
  const gr=g.createRadialGradient(-ri*.4,-ri*.4,ri*.04,-ri*.2,-ri*.2,ri*1.1);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(.25,'rgba(200,235,255,.12)');gr.addColorStop(1,'rgba(40,80,120,.18)');g.fillStyle=gr;g.fillRect(-ri,-ri,2*ri,2*ri);   // riflesso del vetro
  xst(g,'rgba(215,232,245,.6)',1.3);
  if(fr==0){const n=8+2*(v%3);for(let i=0;i<n;i++){const a=i*TAU/n;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*ri,Math.sin(a)*ri);g.stroke()}for(const k of[.4,.7]){g.beginPath();g.arc(0,0,ri*k,0,TAU);g.stroke()}}   // telaio a raggi
  else if(fr==1){const s=ri*.42;for(let y=-ri;y<ri;y+=s*.866)for(let x=-ri+((Math.round(y/(s*.866)))%2?s/2:0);x<ri;x+=s){g.beginPath();g.moveTo(x-s/2,y);g.lineTo(x+s/2,y);g.lineTo(x,y+s*.866);g.closePath();g.stroke()}}   // geodetica a triangoli
  else if(fr==2){for(const k of[.25,.5,.75]){g.beginPath();g.arc(0,0,ri*k,0,TAU);g.stroke()}for(let i=0;i<4;i++){const a=i*TAU/8+v;g.beginPath();g.moveTo(Math.cos(a)*ri,Math.sin(a)*ri);g.lineTo(-Math.cos(a)*ri,-Math.sin(a)*ri);g.stroke()}}   // anelli e croce
  else{for(let k=-ri;k<ri;k+=ri*.3){g.beginPath();g.moveTo(k,-ri);g.lineTo(k,ri);g.moveTo(-ri,k);g.lineTo(ri,k);g.stroke()}}   // reticolo a griglia
  g.restore();xc(g,0,0,r*.06,'#e8eef4');
  const n=Math.max(10,Math.round(r*TAU/11)),wc=warm?['#ffd27a','#ffb85a']:['#9fe8ff','#e6faff'];   // finestre sul perimetro, qualcuna spenta
  for(let i=0;i<n;i++){if(H(i,11)<.18)continue;const a=(i+.5)*TAU/n,c=Math.cos(a),s=Math.sin(a),q=r-3.6;g.save();g.translate(c*q,s*q);g.rotate(a);xr(g,-1.4,-2.4,2.8,4.8,wc[i%2]);g.restore()}
  if(dk)for(let i=0;i<n;i+=3){const a=(i+.5)*TAU/n;xc(g,Math.cos(a)*(r-3.6),Math.sin(a)*(r-3.6),3.2,'rgba('+(warm?'255,200,120':'160,235,255')+',.25)')}}};   // piccolo alone delle finestre
Object.assign(XA,XA_PIANETI);   // disegni dei quartieri dei pianeti (tubi, nastri, serre, parabole, ziggurat...): AGcity.js

// ===== pianeti (Luna, Marte...): dettagli in più sui disegni dei quartieri (AGcity.js) e luci che restano accese al crepuscolo (XL, dopo l'ombra della notte) =====
// i disegni originali restano: qui si aggiunge sopra (XA) e si accende (XL) · tutto dentro l'immagine pronta, in partita non costa niente
const XPL_RED='#ff3a2a',xDot=(g,x,y,r,c,gl,a)=>{if(gl)xGlow(g,x,y,gl,c,a==null?.8:a);xc(g,x,y,r,c);xc(g,x-r*.3,y-r*.3,r*.35,'rgba(255,255,255,.8)')};
{const T0=XA.tubo,C0=XA.capsula,Z0=XA.ziggurat,E0=XA.esa,S0=XA.serra,N0=XA.nastro;
 XA.tubo=function(g,w,h,P,v,o){T0(g,w,h,P,v,o);const[a,b,k]=alCol();
  xr(g,-w/2,-h/2+1,w,1.4,'rgba(255,255,255,.25)');xr(g,-w/2,h/2-2.4,w,1.4,'rgba(0,0,0,.35)');   // filo di luce in alto, ombra in basso
  const py=h*.3;xr(g,-w/2+3,py-1.4,w-6,2.8,xmix(b,'#000000',.45));xr(g,-w/2+3,py-1.4,w-6,.9,'rgba(255,255,255,.2)');for(let x=-w/2+10;x<w/2-6;x+=24)xr(g,x,py-2.2,2,4.4,'#3a4048');   // condotta laterale con le staffe
  if(w>60)for(const s of[-1,1]){const x=s*(w/2-7);for(let i=0;i<3;i++)xr(g,x-2+i*1.4*s,-h/2+1,1,h-2,i%2?'#1a1d22':k)}};   // fasce di pericolo alle estremità
 XL.tubo=function(g,w,h,P,v,o){const[,,,l]=alCol(),n=Math.max(1,Math.round(w/16));for(let i=0;i<n;i++)if(i%2==0){const x=-w/2+(i+.5)*w/n;xr(g,x-2.5,-2,5,4,l);xGlow(g,x,0,9,l,.55)}
  if(w>60){xDot(g,-w/2+3,0,1.3,XPL_RED,5);xDot(g,w/2-3,0,1.3,'#5aff7a',5)}};   // oblò accesi · luci alle estremità
 XA.capsula=function(g,w,h,P,v,o){C0(g,w,h,P,v,o);const[a,b,k]=alCol();g.save();if(h>w)g.rotate(XH);const L=Math.max(w,h),S=Math.min(w,h),R=S/2;
  xr(g,-L/2+R,-R+2,L-S,1.2,'rgba(255,255,255,.3)');   // filo di luce sul dorso
  const ax=L/2-R-10;xr(g,ax-4,-R*.75,8,R*.4,xmix(b,'#000000',.35));for(let i=0;i<3;i++)xr(g,ax-3+i*2.6,-R*.72,1.2,R*.34,'#11151a');   // griglia di ventilazione
  xst(g,'#2a3038',1.2);g.beginPath();g.moveTo(-L*.12,-R*.2);g.lineTo(-L*.12,-R*.62);g.stroke();xc(g,-L*.12,-R*.62,1.6,'#c4cad4');   // antenna
  xc(g,L*.08,R*.55,R*.22,xmix(a,'#ffffff',.2));xc(g,L*.08,R*.55,R*.14,xmix(b,'#000000',.2));xc(g,L*.08,R*.55,R*.05,k);g.restore()};   // piccola parabola
 XL.capsula=function(g,w,h,P,v,o){const[,,,l]=alCol();g.save();if(h>w)g.rotate(XH);const L=Math.max(w,h),S=Math.min(w,h),R=S/2,n=Math.max(1,Math.floor((L-S)/24));
  for(let i=0;i<n;i++){const x=-L/2+R+(i+.5)*(L-S)/n;xrr(g,x-4,-R*.4,8,5,2.5,l);xGlow(g,x,-R*.3,10,l,.5)}   // oblò accesi
  xDot(g,-L/2+R*.35,-R*.55,1.3,XPL_RED,5);xDot(g,L/2-R*.35,R*.55,1.3,'#5aff7a',5);xDot(g,-L*.12,-R*.62,1.1,XPL_RED,4,.9);g.restore()};   // luci di posizione e punta dell'antenna
 XA.ziggurat=function(g,w,h,P,v,o){Z0(g,w,h,P,v,o);const[a,b,k]=alCol();for(let i=1;i<4;i++){const q=1-i*.18,x=w*q/2-4,y=h*q/2-4;for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){xc(g,sx*x+1,sy*y+1,2.4,'rgba(0,0,0,.4)');xc(g,sx*x,sy*y,2,'#3a2a20')}}   // lanterne agli angoli dei gradoni
  const q=1-4*.18;xst(g,'#2a2026',1.2);g.beginPath();g.moveTo(w*q/2-3,-h*q/2+3);g.lineTo(w*q/2+6,-h*q/2-6);g.stroke()};   // antenna sul gradone più alto
 XL.ziggurat=function(g,w,h,P,v,o){const[,,k]=alCol(),z=Math.min(w,h)*.085;xGlow(g,0,0,z*3.4,k,.8);xr(g,-z*.6,-z*.6,1.2*z,1.2*z,k);   // cella in cima accesa
  for(let i=1;i<4;i++){const q=1-i*.18,x=w*q/2-4,y=h*q/2-4;for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]])xDot(g,sx*x,sy*y,1.5,'#ffcf7a',7,.75)}   // lanterne calde
  const q=1-4*.18;xDot(g,w*q/2+6,-h*q/2-6,1.2,XPL_RED,5,.9);xDot(g,-w/2+3,-h/2+3,1.3,XPL_RED,5);xDot(g,w/2-6,h/2-6,1.3,XPL_RED,5)};   // luci rosse: antenna e angoli
 XA.esa=function(g,w,h,P,v,o){E0(g,w,h,P,v,o);const R=Math.min(w/2,h/1.732);for(let i=0;i<6;i++){const t=i*TAU/6+TAU/12;xr(g,Math.cos(t)*R*.78-2,Math.sin(t)*R*.78-2,4,4,'#20262e')}};   // bocchette sui sei spicchi
 XL.esa=function(g,w,h,P,v,o){const[,,,l]=alCol(),R=Math.min(w/2,h/1.732);if(v<2)xGlow(g,0,0,R*.6,l,.7);for(let i=0;i<6;i++){const t=i*TAU/6;xDot(g,Math.cos(t)*R*.9,Math.sin(t)*R*.9,1.2,i%3?'#9fe4ff':XPL_RED,5,.7)}};   // finestra centrale e luci sui vertici
 XA.serra=function(g,w,h,P,v,o){S0(g,w,h,P,v,o);const[a,b,k]=alCol();for(const s of[-1,1]){xrr(g,s*(w/2-6)-4,-h*.32,8,h*.64,2,xmix(b,'#000000',.3));xr(g,s*(w/2-6)-2,-h*.2,4,h*.4,'#1a1e24')}};   // porte stagne alle estremità
 XL.serra=function(g,w,h,P,v,o){const n=Math.max(2,Math.round(w/40));for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n;xGlow(g,x,0,h*.55,'rgba(255,120,220,.55)',.5)}   // lampade di crescita sotto il vetro
  for(const s of[-1,1])xDot(g,s*(w/2-6),0,1.3,'#9fe4ff',5,.8)};
 XL.nastro=function(g,w,h){const[,,k]=alCol();for(let x=-w/2+10;x<w/2-6;x+=36)for(const y of[-h/2+1.5,h/2-1.5])xDot(g,x,y,1,k,4,.8)};   // luci ambra lungo il telaio
 XL.parabola=function(g,w,h){const r=w/2;xDot(g,0,0,r*.04+1,XPL_RED,8,.9);for(let i=0;i<3;i++){const t=i*TAU/3+.4;xDot(g,Math.cos(t)*r*.95,Math.sin(t)*r*.95,1.2,'#fff3c8',5,.7)}};
 XL.arcata=function(g,w,h,P,v,o){const[,,,l]=alCol(),Q=o.pr.map(q=>q.vs),L=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];   // oblò dell'arcata accesi (stessi punti del disegno)
  for(const V of Q){const n=Math.max(1,Math.round(Math.hypot(V[0][0]-V[1][0],V[0][1]-V[1][1])/26));for(let i=0;i<n;i++){const p=L(L(V[0],V[1],(i+.5)/n),L(V[3],V[2],(i+.5)/n),.72);if(xh(i,v,Math.round(p[0]))<.7){xc(g,p[0],p[1],3,l);xGlow(g,p[0],p[1],9,l,.5)}}}}}

// ===== dettagli a caso sugli edifici dei pianeti: ognuno può esserci o no (dalla variante o.dv, uguale per tutti), così due edifici uguali si distinguono =====
const xpOpt=(o,i,p)=>xh((o.dv|0)*13+7,i,503)<p,xpDust=()=>({5:'rgba(180,100,58,',1:'rgba(160,158,150,'}[M.th|0]||'rgba(150,150,150,');
function xpSolar(g,x,y,L,S,a){g.save();g.translate(x,y);g.rotate(a||0);xr(g,-L/2+2,-S/2+3,L,S,'rgba(0,0,0,.35)');xr(g,-L/2-1,-1,L+2,2,'#8a929e');xr(g,-L/2,-S/2,L,S,'#0e1a2c');   // pannello solare con il braccio
 const n=Math.max(2,Math.round(L/8));for(let i=0;i<n;i++)xr(g,-L/2+1+i*(L-2)/n,-S/2+1,(L-2)/n-1,S-2,i%2?'#1f3d66':'#24497a');g.fillStyle='rgba(200,230,255,.25)';g.fillRect(-L/2+1,-S/2+1,L*.3,S*.35);g.restore()}
function xpDustPatch(g,o,i,x,y,r){const c=xpDust();for(let k=0;k<5;k++){const a=xh(o.dv|0,i*9+k,511)*TAU,d=xh(o.dv|0,i*9+k,513)*r*.5;g.fillStyle=c+(.18+xh(o.dv|0,i*9+k,517)*.18)+')';g.beginPath();g.ellipse(x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.35+xh(o.dv|0,k,519)*.4),r*(.2+xh(o.dv|0,k,521)*.25),a,0,TAU);g.fill()}}   // polvere depositata
function xpTanks(g,x,y,n,r){for(let i=0;i<n;i++){const cx=x+i*(r*2+2);xc(g,cx+1.5,y+2,r,'rgba(0,0,0,.35)');const G=g.createRadialGradient(cx-r*.35,y-r*.35,r*.1,cx,y,r);G.addColorStop(0,'#e8ecf0');G.addColorStop(1,'#7a828c');g.fillStyle=G;g.beginPath();g.arc(cx,y,r,0,TAU);g.fill();xc(g,cx,y,r*.3,'#4a525c')}}   // bombole di gas
function xpHatch(g,x,y,r,k){xc(g,x,y,r+1.2,'#14181e');xc(g,x,y,r,k);xc(g,x,y,r*.7,'#3a4048');xr(g,x-r*.5,y-.6,r,1.2,'#20252c')}   // portello con l'anello del colore
function xpMast(g,x,y,L){xst(g,'rgba(0,0,0,.45)',2.2);g.beginPath();g.moveTo(x+1.5,y+2);g.lineTo(x+L+1.5,y-L*.6+2);g.stroke();xst(g,'#9aa1a9',1.2);g.beginPath();g.moveTo(x,y);g.lineTo(x+L,y-L*.6);g.stroke();for(let t=.35;t<1;t+=.3){const px=x+L*t,py=y-L*.6*t;g.beginPath();g.moveTo(px-2,py-2);g.lineTo(px+2,py+2);g.stroke()}}   // antenna a traliccio
// finestre della ziggurat (variante): file di feritoie lungo i bordi dei gradoni, lasciando libere le scalinate · [x, y, verticale, accesa]
function zigWins(o,w,h){const W=[],dv=o.dv|0,dens=.35+xh(dv,61,523)*.4,pat=(dv>>2)%3;
 for(let i=0;i<4;i++){const q=1-i*.18,x=w*q/2-5,y=h*q/2-5,st=Math.min(w,h)*.09;
  for(const s of[-1,1]){for(let u=-x+8;u<x-6;u+=9){if(Math.abs(u)<st)continue;const n=W.length,on=pat==0?xh(dv,n,531)<dens:pat==1?((u/9|0)+i)%3!=0&&xh(dv,n,533)<dens+.2:xh(dv,(u/27|0)+i*7+s,537)<dens;W.push([u,s*y,0,on])}
   for(let u=-y+8;u<y-6;u+=9){if(Math.abs(u)<st)continue;const n=W.length,on=pat==0?xh(dv,n,531)<dens:pat==1?((u/9|0)+i)%3!=0&&xh(dv,n,533)<dens+.2:xh(dv,(u/27|0)+i*7+s+3,537)<dens;W.push([s*x,u,1,on])}}}return W}   // pat: a caso · a file · a gruppi (come gli uffici)
{const T1=XA.tubo,C1=XA.capsula,Z1=XA.ziggurat,E1=XA.esa,S1=XA.serra,A1=XA.arcata,TL=XL.tubo,CL=XL.capsula,ZL=XL.ziggurat,EL=XL.esa,SL=XL.serra,AL=XL.arcata;
 XA.tubo=function(g,w,h,P,v,o){T1(g,w,h,P,v,o);if(!o||w<50)return;const[a,b,k]=alCol();
  if(xpOpt(o,1,.35))xpSolar(g,(xh(o.dv|0,1,9)-.5)*w*.5,-h/2-7,Math.min(40,w*.3),10);   // pannello sul fianco
  if(xpOpt(o,2,.3))xpTanks(g,-w/2+14+xh(o.dv|0,2,9)*(w-50),h/2+5,2,4);   // bombole lungo il corridoio
  if(xpOpt(o,3,.4))xpHatch(g,(xh(o.dv|0,3,9)-.5)*w*.6,0,h*.22,k);   // portello di manutenzione
  if(xpOpt(o,4,.5))xpDustPatch(g,o,4,(xh(o.dv|0,4,9)-.5)*w*.7,-h*.1,h*.8);   // polvere sul dorso
  if(xpOpt(o,5,.25))xpMast(g,(xh(o.dv|0,5,9)-.5)*w*.5,-h*.2,14)};
 XL.tubo=function(g,w,h,P,v,o){TL(g,w,h,P,v,o);if(o&&w>=50&&xpOpt(o,5,.25)){const x=(xh(o.dv|0,5,9)-.5)*w*.5;xDot(g,x+14,-h*.2-8.4,1.1,XPL_RED,4,.9)}};
 XA.capsula=function(g,w,h,P,v,o){C1(g,w,h,P,v,o);if(!o)return;const[a,b,k]=alCol();g.save();if(h>w)g.rotate(XH);const L=Math.max(w,h),S=Math.min(w,h),R=S/2;
  if(xpOpt(o,1,.4))xpSolar(g,-L*.22,R+7,Math.min(36,L*.35),10);   // ala solare
  if(xpOpt(o,2,.35)){const x=L/2-R*1.1;xpHatch(g,x,-R*.1,R*.28,k)}   // camera stagna in più
  if(xpOpt(o,3,.5))xpDustPatch(g,o,3,(xh(o.dv|0,3,9)-.5)*L*.6,R*.2,R*1.1);
  if(xpOpt(o,4,.35)){g.fillStyle=k;g.font='bold '+Math.round(R*.5)+'px monospace';g.textAlign='center';g.textBaseline='middle';g.globalAlpha=.75;g.fillText(String.fromCharCode(65+(o.dv|0)%6)+'-'+(10+(o.dv|0)*7%90),-L*.05,R*.5);g.globalAlpha=1}   // sigla del modulo
  if(xpOpt(o,5,.3))xpTanks(g,-L/2+R*.4,-R-4,3,3.2);   // bombole sul retro
  g.restore()};
 XL.capsula=function(g,w,h,P,v,o){CL(g,w,h,P,v,o);if(!o)return;g.save();if(h>w)g.rotate(XH);const L=Math.max(w,h),R=Math.min(w,h)/2;if(xpOpt(o,2,.35))xDot(g,L/2-R*1.1,-R*.1-R*.38,1,'#5aff7a',4,.8);g.restore()};
 XA.ziggurat=function(g,w,h,P,v,o){Z1(g,w,h,P,v,o);if(!o)return;const[a,b,k]=alCol();
  if(xpOpt(o,1,.45))for(let i=0;i<3;i++)xpDustPatch(g,o,10+i,(xh(o.dv|0,10+i,9)-.5)*w*.8,(xh(o.dv|0,20+i,9)-.5)*h*.8,Math.min(w,h)*.18);   // sabbia sui gradoni
  if(xpOpt(o,2,.4)){const q=1-2*.18,x=w*q/2-12,y=h*q/2-6;xpSolar(g,0,y,Math.min(46,x),9);xpSolar(g,0,-y,Math.min(46,x),9)}   // pannelli su un gradone
  if(xpOpt(o,3,.35))for(const s of[-1,1]){const x=s*w*.36,y=-h*.36;xst(g,'#2a2026',1.2);g.beginPath();g.moveTo(x,y);g.lineTo(x,y-10);g.stroke();g.fillStyle=k;g.beginPath();g.moveTo(x,y-10);g.lineTo(x+8*s,y-8);g.lineTo(x,y-6);g.closePath();g.fill()}   // stendardi
  if(xpOpt(o,6,.45))for(const[x,y,vt]of zigWins(o,w,h))xr(g,x-(vt?1:2.6),y-(vt?2.6:1),vt?2:5.2,vt?5.2:2,'#1a1410');   // variante con le finestre: feritoie scure
  if(xpOpt(o,4,.3)){xst(g,'rgba(20,10,6,.55)',1);const x=(xh(o.dv|0,4,9)-.5)*w*.6,y=(xh(o.dv|0,5,9)-.5)*h*.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+6,y+5);g.lineTo(x+4,y+11);g.moveTo(x+6,y+5);g.lineTo(x+12,y+4);g.stroke()}};   // crepa
 XL.ziggurat=function(g,w,h,P,v,o){ZL(g,w,h,P,v,o);if(!o||!xpOpt(o,6,.45))return;const C=['#ffd890','#ffc870','#ffe6b0','#9fe4ff'];let i=0;for(const[x,y,vt,on]of zigWins(o,w,h)){i++;if(!on)continue;const c=C[xh(o.dv|0,i,541)<.12?3:i%3];xr(g,x-(vt?.8:2.2),y-(vt?2.2:.8),vt?1.6:4.4,vt?4.4:1.6,c);xGlow(g,x,y,5,c,.35)}};   // finestre accese con lo schema scelto
 XA.esa=function(g,w,h,P,v,o){E1(g,w,h,P,v,o);if(!o)return;const[a,b,k]=alCol(),R=Math.min(w/2,h/1.732);
  if(xpOpt(o,1,.4)){const t=(o.dv|0)%6*TAU/6+TAU/12;xpSolar(g,Math.cos(t)*R*.6,Math.sin(t)*R*.6,R*.5,R*.22,t+Math.PI/2)}
  if(xpOpt(o,2,.35)){const t=((o.dv|0)+3)%6*TAU/6+TAU/12;xpMast(g,Math.cos(t)*R*.55,Math.sin(t)*R*.55,R*.35)}
  if(xpOpt(o,3,.5))xpDustPatch(g,o,3,(xh(o.dv|0,3,9)-.5)*R,(xh(o.dv|0,6,9)-.5)*R,R*.6)};
 XL.esa=function(g,w,h,P,v,o){EL(g,w,h,P,v,o);if(o&&xpOpt(o,2,.35)){const R=Math.min(w/2,h/1.732),t=((o.dv|0)+3)%6*TAU/6+TAU/12,L=R*.35;xDot(g,Math.cos(t)*R*.55+L,Math.sin(t)*R*.55-L*.6,1,XPL_RED,4,.9)}};
 XA.serra=function(g,w,h,P,v,o){S1(g,w,h,P,v,o);if(!o)return;const[a,b,k]=alCol();
  if(xpOpt(o,1,.4)){const x=(xh(o.dv|0,1,9)-.5)*w*.5;xc(g,x+1.5,-h/2-6,7,'rgba(0,0,0,.35)');xc(g,x,-h/2-7,7,'#8a929e');xc(g,x,-h/2-7,5,'#4a7aa0');xc(g,x-2,-h/2-9,1.8,'rgba(255,255,255,.4)')}   // cisterna d'acqua
  if(xpOpt(o,2,.4))xpDustPatch(g,o,2,(xh(o.dv|0,2,9)-.5)*w*.7,0,h*.6);   // vetro impolverato
  if(xpOpt(o,3,.3)){const x=(xh(o.dv|0,3,9)-.5)*w*.6;g.strokeStyle='rgba(230,245,255,.55)';g.lineWidth=.8;g.beginPath();g.moveTo(x,-h*.3);g.lineTo(x+5,-h*.05);g.lineTo(x+2,h*.2);g.moveTo(x+5,-h*.05);g.lineTo(x+10,-h*.1);g.stroke()}   // vetro incrinato
  if(xpOpt(o,4,.35))for(const s of[-1,1]){const x=s*w*.25;xc(g,x,h/2+5,4,'#2a3038');xc(g,x,h/2+5,3,'#5a626c');xst(g,'#20252c',1);g.beginPath();g.moveTo(x-2.6,h/2+5);g.lineTo(x+2.6,h/2+5);g.moveTo(x,h/2+2.4);g.lineTo(x,h/2+7.6);g.stroke()}};   // ventole
 XA.arcata=function(g,w,h,P,v,o){A1(g,w,h,P,v,o);if(!o||!o.pr)return;const Q=o.pr.map(q=>q.vs),Lp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  Q.forEach((V,i)=>{const c=Lp(Lp(V[0],V[1],.5),Lp(V[3],V[2],.5),.4);if(xpOpt(o,10+i,.3))xpDustPatch(g,o,10+i,c[0],c[1],18);else if(xpOpt(o,20+i,.25))xpMast(g,c[0],c[1],12);else if(xpOpt(o,30+i,.2))xpTanks(g,c[0]-5,c[1],2,3.4)})};
 XL.arcata=function(g,w,h,P,v,o){AL(g,w,h,P,v,o);if(!o||!o.pr)return;const Q=o.pr.map(q=>q.vs),Lp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  Q.forEach((V,i)=>{const c=Lp(Lp(V[0],V[1],.5),Lp(V[3],V[2],.5),.4);if(!xpOpt(o,10+i,.3)&&xpOpt(o,20+i,.25))xDot(g,c[0]+12,c[1]-7.2,1,XPL_RED,4,.9)})}}
// --- ASTRONAVE: ostacoli nuovi (stesso stile degli altri: rettangoli e cerchi pieni, luci dei led del tema)
Object.assign(XA,{
 navcon(g,w,h,P,v){const hor=w>=h;g.save();if(!hor)g.rotate(Math.PI/2);const L=hor?w:h,S=hor?h:w;   // consolle di navigazione curva: il davanti è verso +S
  const band=(k,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(-L/2+k,S/2-k);g.quadraticCurveTo(0,-S/2-S*.4+k*2.2,L/2-k,S/2-k);g.lineTo(L/2-k-S*.32,S/2-k);g.quadraticCurveTo(0,-S*.1+k*1.4,-L/2+k+S*.32,S/2-k);g.closePath();g.fill()};
  band(0,'#14181f');band(3,'#2a303a');band(6,'#0b2a3a');
  g.save();g.globalAlpha=.85;for(let i=0;i<4;i++){const t=(i+.5)/4,x=-L/2+L*t,y=S/2-S*.55-Math.sin(t*Math.PI)*S*.25;xr(g,x-L*.09,y-3,L*.18,6,i==1||i==2?'#1f6a8a':'#164a5e');xr(g,x-L*.07,y-1,L*.14*(.3+xh(v,i)*.7),2,P.glow)}g.restore();
  for(let i=0;i<6;i++){const t=(i+.5)/6;xc(g,-L/2+L*t*.9+L*.05,S/2-6,1.8,P.led[(i+v)%3])}g.restore()},
 captchair(g,w,h,P,v){const c=P.cloth[(v+1)%4];xrr(g,-w/2,-h/2,w,h,10,'#1c2027');xrr(g,-w/2+5,-h/2+9,w-10,h-12,7,c);xrr(g,-w/2+5,-h/2+9,w-10,6,3,shade(c,.15));   // poltrona del comandante: braccioli con pannelli
  xrr(g,-w/2-3,-h/2+6,7,h-6,3,'#3a414c');xrr(g,w/2-4,-h/2+6,7,h-6,3,'#3a414c');xc(g,-w/2+.5,h/2-7,1.8,P.led[0]);xc(g,w/2-.5,h/2-7,1.8,P.led[2]);xr(g,-w/2+8,-h/2+2,w-16,3,P.acc)},
 synth(g,w,h,P,v){xrr(g,-w/2,-h/2,w,h,5,'#22272e');xrr(g,-w/2+3,-h/2+3,w-6,h-6,4,P.metal[0]);   // sintetizzatore di cibo: vano luminoso, schermino, griglia
  xrr(g,-w*.3,-h*.05,w*.6,h*.36,3,'#0b1014');xGlow(g,0,h*.12,Math.min(w,h)*.38,v%2?'#ffd27a':P.glow,.55);xr(g,-w*.36,-h/2+6,w*.34,h*.2,'#0b2a3a');xr(g,-w*.34,-h/2+8,w*.22,2,P.glow);
  for(let i=0;i<3;i++)xr(g,w*.08+i*w*.1,-h/2+7,w*.06,h*.18,'rgba(0,0,0,.35)');xc(g,w*.36,h/2-6,2,P.led[1])},
 maglock(g,w,h,P,v){const C=P.crate[v%P.crate.length];xr(g,-w/2,-h/2,w,h,'#191c21');xr(g,-w/2+5,-h/2+5,w-10,h-10,C[1]);xr(g,-w/2+8,-h/2+8,w-16,h-16,C[0]);   // carico bloccato da morse magnetiche
  xst(g,'rgba(0,0,0,.35)',2);g.beginPath();g.moveTo(-w/2+8,-h/2+8);g.lineTo(w/2-8,h/2-8);g.moveTo(w/2-8,-h/2+8);g.lineTo(-w/2+8,h/2-8);g.stroke();
  for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){xr(g,sx*w/2-(sx>0?12:0),sy*h/2-(sy>0?12:0),12,12,'#e0a020');xr(g,sx*w/2-(sx>0?8:-4)-(sx>0?0:4),sy*h/2-(sy>0?8:-4)-(sy>0?0:4),4,4,'#14161a')}
  g.save();g.globalAlpha=.7;xr(g,-w/2+2,-1.5,4,3,P.glow);xr(g,w/2-6,-1.5,4,3,P.glow);g.restore()},
 plasmac(g,w,h,P,v){const r=w/2,c=['#c08aff','#7fe3ff','#ff8ad0','#ffb040'][v%4];xc(g,0,0,r,'#14171c');xc(g,0,0,r-4,P.metal[1]);   // bobina al plasma: spire di rame e nucleo acceso
  xst(g,'#b8743a',r*.12);for(const k of[.78,.6]){g.beginPath();g.arc(0,0,r*k,0,TAU);g.stroke()}xst(g,'#6a3a1a',1.2);for(let i=0;i<18;i++){const a=i*TAU/18;g.beginPath();g.moveTo(Math.cos(a)*r*.52,Math.sin(a)*r*.52);g.lineTo(Math.cos(a)*r*.86,Math.sin(a)*r*.86);g.stroke()}
  xc(g,0,0,r*.42,'#0b0d12');xGlow(g,0,0,r*.48,c,.9);xc(g,0,0,r*.12,'#ffffff');for(let i=0;i<4;i++){const a=i*TAU/4+Math.PI/4;xr(g,Math.cos(a)*(r-3)-3,Math.sin(a)*(r-3)-3,6,6,'#3a414c')}},
 lifepod(g,w,h,P,v){const hor=w>=h;g.save();if(hor)g.rotate(Math.PI/2);const S=hor?h:w,L=hor?w:h;   // capsula di salvataggio sulla sua rampa di lancio
  xr(g,-S/2-4,-L/2,4,L,'#3a414c');xr(g,S/2,-L/2,4,L,'#3a414c');xrr(g,-S/2,-L/2,S,L,S*.48,'#2a3038');xrr(g,-S/2+3,-L/2+3,S-6,L-6,S*.44,'#c8ccd2');
  g.save();g.beginPath();g.roundRect(-S/2+3,-L/2+3,S-6,L-6,S*.44);g.clip();for(const y of[-L*.12,L*.2])xr(g,-S/2,y,S,6,'#e07a1e');g.restore();
  xrr(g,-S*.28,-L/2+S*.22,S*.56,S*.42,S*.2,'#123044');xrr(g,-S*.22,-L/2+S*.26,S*.2,S*.12,S*.06,'rgba(200,240,255,.45)');xc(g,0,L/2-S*.32,S*.16,'#14161a');xGlow(g,0,L/2-S*.32,S*.2,'#ffb040',.5);g.restore()}});
// --- ASTRONAVE: decorazioni piatte nuove (dipinte nello sfondo, come quelle di XM): (g, decorazione, colori del tema), già traslate e ruotate
const XDS={
 // --- base sottomarina: schermo del sonar, mosaico dei pesci, rete da pesca, sabbia con le conchiglie
 sonar(g,f){const r=Math.min(f.w,f.h)/2;xc(g,0,0,r+4,'rgba(8,20,24,.75)');xc(g,0,0,r,'rgba(10,60,50,.7)');g.strokeStyle='rgba(110,255,180,.45)';g.lineWidth=1.5;for(let k=1;k<=3;k++){g.beginPath();g.arc(0,0,r*k/3,0,TAU);g.stroke()}
  g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.moveTo(0,-r);g.lineTo(0,r);g.stroke();const a=hs(1,f.s,1)*TAU;g.fillStyle='rgba(110,255,180,.25)';g.beginPath();g.moveTo(0,0);g.arc(0,0,r,a,a+.7);g.closePath();g.fill();
  for(let i=0;i<4;i++){const b=hs(i,f.s,2)*TAU,q=r*(.25+hs(i,f.s,3)*.65);xc(g,Math.cos(b)*q,Math.sin(b)*q,2.5,'rgba(160,255,200,.85)')}},
 fishmos(g,f){const r=Math.min(f.w,f.h)/2,C=['#ffb03a','#ff6a5a','#ffe07a'];xc(g,0,0,r,'#d8cfb8');xc(g,0,0,r-6,'#2a6f8a');xc(g,0,0,r*.62,'#3a8aa4');g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1;
  for(let i=0;i<24;i++){const a=i*TAU/24;g.beginPath();g.moveTo(Math.cos(a)*r*.62,Math.sin(a)*r*.62);g.lineTo(Math.cos(a)*(r-6),Math.sin(a)*(r-6));g.stroke()}
  for(let i=0;i<5;i++){const a=i*TAU/5+hs(1,f.s,1),q=r*.8;g.save();g.translate(Math.cos(a)*q,Math.sin(a)*q);g.rotate(a+XH);g.fillStyle=C[i%3];g.beginPath();g.ellipse(0,0,r*.12,r*.05,0,0,TAU);g.fill();
   g.beginPath();g.moveTo(-r*.11,0);g.lineTo(-r*.19,-r*.05);g.lineTo(-r*.19,r*.05);g.closePath();g.fill();g.restore()}
  g.save();g.rotate(hs(2,f.s,1)*TAU);g.fillStyle='#e8eef0';g.beginPath();g.ellipse(0,0,r*.36,r*.14,0,0,TAU);g.fill();g.beginPath();g.moveTo(-r*.32,0);g.lineTo(-r*.52,-r*.16);g.lineTo(-r*.52,r*.16);g.closePath();g.fill();xc(g,r*.22,-r*.03,r*.03,'#1a1a1a');g.restore()},   // pesce grande al centro
 netf(g,f){g.save();g.beginPath();g.ellipse(0,0,f.w/2,f.h/2,0,0,TAU);g.clip();g.strokeStyle='rgba(200,190,150,.55)';g.lineWidth=1.5;g.beginPath();for(let x=-f.w/2;x<=f.w/2+f.h;x+=16){g.moveTo(x,-f.h/2);g.lineTo(x-f.h,f.h/2);g.moveTo(x-f.h,-f.h/2);g.lineTo(x,f.h/2)}g.stroke();g.restore();
  for(let i=0;i<6;i++){const a=i*TAU/6+hs(1,f.s,1);xc(g,Math.cos(a)*f.w*.45,Math.sin(a)*f.h*.45,4,i%2?'#ff8a3a':'#ffd23f')}},
 shells(g,f){g.fillStyle='rgba(200,180,130,.45)';g.beginPath();g.ellipse(0,0,f.w/2,f.h/2,0,0,TAU);g.fill();
  for(let i=0;i<9;i++){const x=(hs(i,f.s,1)-.5)*f.w*.8,y=(hs(i,f.s,2)-.5)*f.h*.8,s=3+hs(i,f.s,3)*4;g.save();g.translate(x,y);g.rotate(hs(i,f.s,4)*TAU);g.fillStyle=['#f0e0d0','#ffb0a0','#e8d0a0'][i%3];
   g.beginPath();g.moveTo(0,-s);g.lineTo(s*.9,s*.6);g.lineTo(-s*.9,s*.6);g.closePath();g.fill();g.strokeStyle='rgba(120,90,60,.5)';g.lineWidth=.8;g.beginPath();g.moveTo(0,-s);g.lineTo(0,s*.6);g.stroke();g.restore()}},
 // AMPIA FINESTRA sullo spazio: una sola lastra (niente telaio in mezzo), stelle, nebulosa, galassia lontana, un pianeta con la sua luna, riflessi del vetro
 spacewin(g,f,P){if(M.vk=='sea'||M.vk=='deep'){xSeaWin(g,f,P);return}const w=f.w,h=f.h,r=Math.min(w,h)*.16,s=f.s|0,H=(i,k)=>hs(i,s,k);
  xrr(g,-w/2-12,-h/2-12,w+24,h+24,r+10,'#0a0d12');xrr(g,-w/2-8,-h/2-8,w+16,h+16,r+7,P.metal[1]);xrr(g,-w/2-5,-h/2-5,w+10,h+10,r+5,P.metal[0]);xrr(g,-w/2-2,-h/2-2,w+4,h+4,r+2,'#05070b');   // cornice dello scafo
  g.save();g.beginPath();g.roundRect(-w/2,-h/2,w,h,r);g.clip();
  const bg=g.createLinearGradient(-w/2,-h/2,w/2,h/2);bg.addColorStop(0,'#020309');bg.addColorStop(.55,'#060a1c');bg.addColorStop(1,'#0a0416');g.fillStyle=bg;g.fillRect(-w/2,-h/2,w,h);
  const NC=['#5a2a8a','#1a5a8a','#8a2a5a','#2a7a6a','#7a4a2a'];for(let i=0;i<3;i++)xGlow(g,(H(i,1)-.5)*w,(H(i,2)-.5)*h,Math.max(w,h)*(.25+H(i,3)*.3),NC[(s+i)%5],.32);   // nebulosa
  {g.save();g.translate((H(5,1)-.5)*w*.7,(H(5,2)-.5)*h*.6);g.rotate(H(5,3)*Math.PI);g.scale(1,.32);xGlow(g,0,0,Math.min(w,h)*.22,'#dcd0ff',.35);xGlow(g,0,0,Math.min(w,h)*.07,'#ffffff',.6);g.restore()}   // galassia lontana
  for(let i=0,n=Math.round(w*h/260);i<n;i++){const x=(H(i,11)-.5)*w,y=(H(i,12)-.5)*h,q=H(i,13),z=.4+q*q*1.8;xc(g,x,y,z,q<.06?'#9fc8ff':q<.12?'#ffe0a0':'#ffffff')}   // stelle
  for(let i=0;i<4;i++){const x=(H(i,21)-.5)*w*.9,y=(H(i,22)-.5)*h*.9;xGlow(g,x,y,7,'#cfe6ff',.8);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.beginPath();g.moveTo(x-9,y);g.lineTo(x+9,y);g.moveTo(x,y-9);g.lineTo(x,y+9);g.stroke()}
  const PC=['#c97a3a','#3a7ac9','#7ac96a','#b04ac9','#c9b03a','#4ac9b8'],pc=PC[s%6],pr=Math.min(w,h)*(.32+H(7,1)*.22),sx=H(7,2)<.5?-1:1,sy=H(7,3)<.5?-1:1,px=sx*(w/2-pr*(.35+H(7,4)*.45)),py=sy*(h/2-pr*(.25+H(7,5)*.5));   // pianeta, in parte fuori dalla finestra
  xGlow(g,px,py,pr*1.25,xmix(pc,'#ffffff',.3),.35);
  const ring=H(7,6)<.55,rg=(a0,a1)=>{g.strokeStyle='rgba(230,215,180,.45)';g.lineWidth=pr*.09;g.beginPath();g.ellipse(px,py,pr*1.75,pr*.42,-.3,a0,a1);g.stroke();g.strokeStyle='rgba(255,240,210,.25)';g.lineWidth=pr*.04;g.beginPath();g.ellipse(px,py,pr*1.55,pr*.36,-.3,a0,a1);g.stroke()};
  if(ring)rg(Math.PI,TAU);   // metà posteriore dell'anello: dietro il pianeta
  {const lx=-sx,ly=-sy,gr=g.createRadialGradient(px+lx*pr*.45,py+ly*pr*.45,pr*.05,px,py,pr);gr.addColorStop(0,xmix(pc,'#ffffff',.45));gr.addColorStop(.55,pc);gr.addColorStop(1,xmix(pc,'#000000',.88));g.fillStyle=gr;g.beginPath();g.arc(px,py,pr,0,TAU);g.fill();
   g.save();g.beginPath();g.arc(px,py,pr,0,TAU);g.clip();g.strokeStyle=xmix(pc,'#000000',.35);g.globalAlpha=.35;for(let k=-4;k<=4;k++){g.lineWidth=pr*(.04+H(k+9,6)*.07);g.beginPath();g.ellipse(px,py+k*pr*.21,pr,pr*.05,.12,0,TAU);g.stroke()}g.globalAlpha=1;
   const sh=g.createLinearGradient(px+lx*pr,py+ly*pr,px-lx*pr,py-ly*pr);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(.55,'rgba(0,0,0,.15)');sh.addColorStop(1,'rgba(0,0,0,.8)');g.fillStyle=sh;g.fillRect(px-pr,py-pr,pr*2,pr*2);g.restore()}   // terminatore
  if(ring)rg(0,Math.PI);   // metà anteriore dell'anello: davanti al pianeta
  {const mr=pr*.16,mx=px-sx*pr*1.55,my=py-sy*pr*.75,gr=g.createRadialGradient(mx-sx*mr*.4,my-sy*mr*.4,1,mx,my,mr);gr.addColorStop(0,'#e8e4dc');gr.addColorStop(1,'#3a3836');g.fillStyle=gr;g.beginPath();g.arc(mx,my,mr,0,TAU);g.fill()}   // luna
  const rf=g.createLinearGradient(-w/2,-h/2,w/2,h/2);rf.addColorStop(0,'rgba(200,235,255,.16)');rf.addColorStop(.3,'rgba(200,235,255,0)');rf.addColorStop(.62,'rgba(200,235,255,0)');rf.addColorStop(.7,'rgba(200,235,255,.08)');rf.addColorStop(.78,'rgba(200,235,255,0)');g.fillStyle=rf;g.fillRect(-w/2,-h/2,w,h);   // riflessi del vetro
  g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=14;g.beginPath();g.roundRect(-w/2,-h/2,w,h,r);g.stroke();g.restore();
  g.strokeStyle='rgba(180,220,255,.35)';g.lineWidth=1.5;g.beginPath();g.roundRect(-w/2+1,-h/2+1,w-2,h-2,r);g.stroke();
  for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])xc(g,a*(w/2+2),b*(h/2+2),2.4,P.led[0])},
 // carta stellare olografica: orbite, stelle, rotta
 starmap(g,f,P){const r=Math.min(f.w,f.h)/2,s=f.s|0;g.fillStyle='rgba(5,20,35,.55)';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.strokeStyle='rgba(120,220,255,.5)';g.lineWidth=2;g.stroke();
  g.strokeStyle='rgba(120,220,255,.22)';g.lineWidth=1.2;for(const k of[.3,.52,.74]){g.beginPath();g.ellipse(0,0,r*k,r*k*.62,.3,0,TAU);g.stroke()}
  const S=[];for(let i=0;i<9;i++){const a=hs(i,s,1)*TAU,q=r*(.15+hs(i,s,2)*.75);S.push([Math.cos(a)*q,Math.sin(a)*q*.8])}
  g.strokeStyle='rgba(255,210,63,.55)';g.lineWidth=2;g.setLineDash([6,5]);g.beginPath();S.slice(0,5).forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.setLineDash([]);
  S.forEach((p,i)=>{xGlow(g,p[0],p[1],9,i<5?'#ffd27a':'#9fe8ff',.7);xc(g,p[0],p[1],2.2,'#ffffff')});xc(g,0,0,4,P.acc)},
 // portello stagno nel pavimento: corona a strisce di pericolo, lastre a raggiera, frecce
 airlock(g,f,P){const r=Math.min(f.w,f.h)/2;xc(g,0,0,r,'#14171c');g.save();g.beginPath();g.arc(0,0,r-2,0,TAU);g.arc(0,0,r*.78,0,TAU,true);g.clip();
  for(let i=0;i<24;i++){g.fillStyle=i%2?'#e0b42a':'#14161a';g.beginPath();g.moveTo(0,0);g.arc(0,0,r,i*TAU/24,(i+1)*TAU/24);g.closePath();g.fill()}g.restore();
  xc(g,0,0,r*.76,P.metal[1]);xst(g,'rgba(0,0,0,.55)',2);for(let i=0;i<6;i++){const a=i*TAU/6+.2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*r*.76,Math.sin(a)*r*.76);g.stroke()}
  xc(g,0,0,r*.2,'#2a3038');xc(g,0,0,r*.1,P.acc);g.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<4;i++){g.save();g.rotate(i*XH);g.beginPath();g.moveTo(r*.36,0);g.lineTo(r*.5,-r*.08);g.lineTo(r*.5,r*.08);g.closePath();g.fill();g.restore()}},
 // bruciatura dei propulsori: nero al centro, alone arancio, striature
 thrust(g,f,P){const r=Math.min(f.w,f.h)/2,s=f.s|0,gr=g.createRadialGradient(0,0,2,0,0,r);gr.addColorStop(0,'rgba(0,0,0,.6)');gr.addColorStop(.45,'rgba(30,18,10,.4)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
  g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=3;for(let i=0;i<14;i++){const a=hs(i,s,1)*TAU,q=r*(.35+hs(i,s,2)*.55);g.beginPath();g.moveTo(Math.cos(a)*r*.25,Math.sin(a)*r*.25);g.lineTo(Math.cos(a)*q,Math.sin(a)*q);g.stroke()}
  xGlow(g,0,0,r*.4,'#ff8a2a',.16)},
 // croce medica a terra
 medcross(g,f,P){const r=Math.min(f.w,f.h)/2;g.fillStyle='rgba(230,245,250,.22)';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.strokeStyle='rgba(120,220,200,.55)';g.lineWidth=4;g.stroke();
  g.fillStyle='rgba(60,200,170,.5)';g.fillRect(-r*.18,-r*.62,r*.36,r*1.24);g.fillRect(-r*.62,-r*.18,r*1.24,r*.36)},
 // piastra di rinforzo dello scafo: bulloni sul bordo, traverse
 hullplate(g,f,P){const w=f.w,h=f.h;xr(g,-w/2,-h/2,w,h,'rgba(0,0,0,.22)');xr(g,-w/2+3,-h/2+3,w-6,h-6,'rgba(150,160,175,.14)');xst(g,'rgba(0,0,0,.3)',3);g.beginPath();g.moveTo(-w/2+6,-h/2+6);g.lineTo(w/2-6,h/2-6);g.moveTo(w/2-6,-h/2+6);g.lineTo(-w/2+6,h/2-6);g.stroke();
  for(let x=-w/2+8;x<=w/2-8;x+=(w-16)/4)for(const y of[-h/2+7,h/2-7])xc(g,x,y,2.2,'rgba(200,205,215,.5)');for(let y=-h/2+8+(h-16)/4;y<h/2-8;y+=(h-16)/4)for(const x of[-w/2+7,w/2-7])xc(g,x,y,2.2,'rgba(200,205,215,.5)')},
 // anello di gravità artificiale: cerchi luminosi a segmenti
 gravring(g,f,P){const r=Math.min(f.w,f.h)/2;for(const[k,al]of[[1,.5],[.8,.32],[.6,.2]]){g.strokeStyle='rgba(111,216,255,'+al+')';g.lineWidth=5;g.setLineDash([r*k*.35,r*k*.18]);g.beginPath();g.arc(0,0,r*k,0,TAU);g.stroke()}g.setLineDash([]);xGlow(g,0,0,r*.5,P.glow,.18)}};

// ===== 8) pittura dello sfondo =====
const XPC=new Map();
function xPat(g,st,c1,c2){const k=st+c1+c2;let e=XPC.get(k);if(e&&e.g===g)return e.p;const cv=e?e.cv:xTile(st,c1,c2);e={cv,g,p:g.createPattern(cv,'repeat')};XPC.set(k,e);return e.p}
function xTile(st,c1,c2){const S=128,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),sd=st.length*31+c1.charCodeAt(2);xr(g,0,0,S,S,c1);
 const L=(x0,y0,x1,y1,c,w)=>{g.strokeStyle=c;g.lineWidth=w||1;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()},n=(i,j)=>hs(i,j,sd);
 switch(st){
  case'tile':for(let i=0;i<4;i++)for(let j=0;j<4;j++)xr(g,i*32,j*32,32,32,(i+j)%2?c1:xmix(c1,c2,.25));for(let k=0;k<=4;k++){L(k*32,0,k*32,S,c2,1.5);L(0,k*32,S,k*32,c2,1.5)}break;
  case'tile2':for(let i=0;i<2;i++)for(let j=0;j<2;j++){xr(g,i*64+1,j*64+1,62,62,xmix(c1,c2,n(i,j)*.25));L(i*64+2,j*64+2,i*64+62,j*64+2,'rgba(255,255,255,.12)',1.5)}for(let k=0;k<=2;k++){L(k*64,0,k*64,S,c2,2);L(0,k*64,S,k*64,c2,2)}break;
  case'marble':for(let i=0;i<2;i++)for(let j=0;j<2;j++)xr(g,i*64,j*64,64,64,(i+j)%2?c1:c2);for(let k=0;k<6;k++){g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1;g.beginPath();g.moveTo(n(k,1)*S,0);g.bezierCurveTo(n(k,2)*S,S*.3,n(k,3)*S,S*.7,n(k,4)*S,S);g.stroke()}
   for(let k=0;k<=2;k++){L(k*64,0,k*64,S,'rgba(0,0,0,.25)',1);L(0,k*64,S,k*64,'rgba(0,0,0,.25)',1)}break;
  case'carpet':for(let k=0;k<900;k++){g.fillStyle=n(k,1)<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.08)';g.fillRect(n(k,2)*S,n(k,3)*S,1.5,1.5)}for(let k=0;k<S;k+=16)L(k,0,k+S,S,'rgba(0,0,0,.06)',3);break;
  case'raised':for(let i=0;i<2;i++)for(let j=0;j<2;j++){xr(g,i*64+1,j*64+1,62,62,c1);g.fillStyle='rgba(0,0,0,.3)';if((i+j)%2)for(let a=0;a<5;a++)for(let b=0;b<5;b++)g.fillRect(i*64+10+a*11,j*64+10+b*11,3,3)}for(let k=0;k<=2;k++){L(k*64,0,k*64,S,c2,2.5);L(0,k*64,S,k*64,c2,2.5)}break;
  case'conc':for(let k=0;k<700;k++){g.fillStyle=n(k,1)<.5?'rgba(255,255,255,.06)':'rgba(0,0,0,.1)';const s=1+n(k,4)*2;g.fillRect(n(k,2)*S,n(k,3)*S,s,s)}L(0,0,S,0,c2,2);L(0,0,0,S,c2,2);break;
  case'plate':for(let i=0;i<8;i++)for(let j=0;j<8;j++){const x=i*16+(j%2)*8,y=j*16;g.save();g.translate(x+4,y+8);g.rotate((i+j)%2?.7:-.7);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(-4,-1.2,8,2.4);g.restore()}L(0,0,S,0,c2,2);L(0,0,0,S,c2,2);break;
  case'grate':xr(g,0,0,S,S,c2);for(let k=0;k<S;k+=8){xr(g,k+1,0,4,S,c1)}for(let k=0;k<S;k+=32)xr(g,0,k,S,3,xmix(c1,'#000000',.2));L(0,0,S,0,'rgba(0,0,0,.5)',3);break;
  case'hex':{const r=16,h=r*Math.sqrt(3);g.strokeStyle=c2;g.lineWidth=2;for(let j=-1;j<6;j++)for(let i=-1;i<6;i++){const x=i*r*3+(j%2?r*1.5:0),y=j*h/2;g.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.stroke()}break}
  case'deck':for(let i=0;i<2;i++)for(let j=0;j<4;j++){xr(g,i*64+1,j*32+1,62,30,xmix(c1,c2,n(i,j)*.3));for(const[a,b]of[[4,4],[58,4],[4,26],[58,26]])xc(g,i*64+a,j*32+b,1.4,'rgba(0,0,0,.45)')}for(let k=0;k<=2;k++)L(k*64,0,k*64,S,c2,2);for(let k=0;k<=4;k++)L(0,k*32,S,k*32,c2,2);break;
  case'soil':for(let k=0;k<500;k++){g.fillStyle=n(k,1)<.35?c2:n(k,1)<.7?'rgba(0,0,0,.2)':'rgba(255,220,160,.08)';const s=1.5+n(k,4)*3;g.beginPath();g.arc(n(k,2)*S,n(k,3)*S,s,0,TAU);g.fill()}break;
  case'lino':for(let i=0;i<4;i++)for(let j=0;j<4;j++)xr(g,i*32+1,j*32+1,30,30,(i*3+j)%5?c1:xmix(c1,c2,.4));for(let k=0;k<=4;k++){L(k*32,0,k*32,S,c2,1);L(0,k*32,S,k*32,c2,1)}break;
  case'wet':for(let i=0;i<2;i++)for(let j=0;j<2;j++)xr(g,i*64+1,j*64+1,62,62,xmix(c1,c2,n(i,j)*.4));for(let k=0;k<5;k++){g.strokeStyle='rgba(160,230,255,.08)';g.lineWidth=6;g.beginPath();g.moveTo(n(k,1)*S,n(k,2)*S);g.lineTo(n(k,1)*S+30,n(k,2)*S+8);g.stroke()}for(let k=0;k<=2;k++){L(k*64,0,k*64,S,c2,2);L(0,k*64,S,k*64,c2,2)}break;
  case'wood':for(let j=0;j<8;j++){const o=(j%2)*64;for(let i=-1;i<2;i++){xr(g,i*128+o+1,j*16+1,126,14,xmix(c1,c2,n(i+j,j)*.5))}L(0,j*16,S,j*16,'rgba(0,0,0,.35)',1.5)}break;
  case'rock':{for(let k=0;k<26;k++){const x=n(k,1)*S,y=n(k,2)*S,r=10+n(k,3)*22;g.fillStyle=n(k,4)<.5?xmix(c1,c2,.35):xmix(c1,'#ffffff',.06);g.beginPath();for(let v=0;v<7;v++){const a=v*TAU/7+n(k,5),d=r*(.6+n(k,10+v)*.4);g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}g.closePath();g.fill()}
   for(let k=0;k<500;k++){g.fillStyle=n(k,6)<.5?'rgba(0,0,0,.16)':'rgba(255,240,210,.06)';const s=1+n(k,7)*2.5;g.fillRect(n(k,8)*S,n(k,9)*S,s,s)}
   g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1.2;for(let k=0;k<5;k++){g.beginPath();let x=n(k,11)*S,y=n(k,12)*S;g.moveTo(x,y);for(let q=0;q<4;q++){x+=(n(k,13+q)-.5)*50;y+=(n(k,17+q)-.5)*50;g.lineTo(x,y)}g.stroke()}break}   // roccia scavata: lastre irregolari, graniglia, crepe
  case'dirt':{for(let k=0;k<650;k++){g.fillStyle=n(k,1)<.4?c2:n(k,1)<.7?'rgba(0,0,0,.14)':'rgba(255,230,190,.07)';const s=1+n(k,4)*3;g.beginPath();g.arc(n(k,2)*S,n(k,3)*S,s,0,TAU);g.fill()}
   for(let k=0;k<6;k++){const x=n(k,5)*S,y=n(k,6)*S,r=3+n(k,7)*5;xc(g,x+1,y+1.5,r,'rgba(0,0,0,.3)');xc(g,x,y,r,xmix(c1,'#ffffff',.18))}break}   // terra battuta con sassi
  case'rivet':for(let i=0;i<2;i++)for(let j=0;j<2;j++){xr(g,i*64+1,j*64+1,62,62,xmix(c1,c2,n(i,j)*.22));L(i*64+2,j*64+2,i*64+62,j*64+2,'rgba(255,255,255,.1)',1.5);L(i*64+2,j*64+62,i*64+62,j*64+62,'rgba(0,0,0,.25)',1.5);   // piastre chiodate dello scafo
   for(let k=0;k<4;k++){const px=i*64+7+k*16.5;xc(g,px,j*64+6,1.6,'rgba(0,0,0,.45)');xc(g,px-.5,j*64+5.5,.8,'rgba(255,255,255,.3)');xc(g,px,j*64+58,1.6,'rgba(0,0,0,.45)')}
   if(n(i+2,j)<.35){g.fillStyle='rgba(140,80,40,.18)';g.beginPath();g.arc(i*64+20+n(i,j+3)*30,j*64+20+n(i+3,j)*30,6+n(i,j)*8,0,TAU);g.fill()}}   // ruggine
   for(let k=0;k<=2;k++){L(k*64,0,k*64,S,c2,2.5);L(0,k*64,S,k*64,c2,2.5)}break;
  case'wave':for(let i=0;i<4;i++)for(let j=0;j<4;j++){xr(g,i*32+1,j*32+1,30,30,(i+j)%2?c1:xmix(c1,'#ffffff',.08));g.strokeStyle='rgba(220,250,255,.28)';g.lineWidth=1.5;g.beginPath();   // ceramica con l'onda
   g.moveTo(i*32+4,j*32+18);g.quadraticCurveTo(i*32+10,j*32+10,i*32+16,j*32+18);g.quadraticCurveTo(i*32+22,j*32+26,i*32+28,j*32+18);g.stroke()}
   for(let k=0;k<=4;k++){L(k*32,0,k*32,S,c2,1.5);L(0,k*32,S,k*32,c2,1.5)}break;
  case'glass':xr(g,0,0,S,S,'rgba(0,0,0,0)');g.clearRect(0,0,S,S);for(let k=0;k<=2;k++){xr(g,k*64-3,0,6,S,c2);xr(g,0,k*64-3,S,6,c2)}break}
 return cv}
// pittura di un blocco di sfondo per gli interni: vuoto, bordo esterno (scafo/facciata), pavimenti, luci, decalcomanie, macerie
async function thPaint(g,x0,y0,S){if(M.vk=='orbs'){await xOrbImg();if(!ORB_IMG.im)await xOrbProc()}   // stazione spaziale: il pianeta della stazione orbitale
 g.setTransform(S,0,0,S,-x0*S,-y0*S);g.lineJoin='round';g.lineCap='round';DC.pat=DC.NZ.map(n=>g.createPattern(n,'repeat'));
 const x1=x0+CH,y1=y0+CH,vis=M.sp.filter(s=>xBbHit(s.g.bb,[x0,y0,x1,y1],140));
 xVoidPaint(g,x0,y0);await tick();
 // bordo esterno: lo scafo o la facciata sporge attorno a tutti gli spazi (i pavimenti lo coprono dentro)
 const P=XP[M.th];
 const outPaths=M.outerLoops?M.outerLoops.map(xOuterLoopPath):null;
 g.lineJoin=outPaths?'round':'miter';g.lineCap='round';
 xRimDeco(g,(w,c)=>{g.strokeStyle=c;g.lineWidth=w;if(outPaths)for(const p of outPaths)g.stroke(p);else for(const s of vis){xPath(g,s.g.p);g.stroke()}});g.lineCap='round';
 for(const[w,c]of[[150,'#06080b'],[124,P.rim],[96,xmix(P.rim,'#ffffff',.08)]]){g.strokeStyle=c;g.lineWidth=w;if(outPaths)for(const p of outPaths)g.stroke(p);else for(const s of vis){xPath(g,s.g.p);g.stroke()}}
 if(M.th==2){g.strokeStyle='rgba(111,216,255,.16)';g.lineWidth=110;if(outPaths)for(const p of outPaths)g.stroke(p);else for(const s of vis){xPath(g,s.g.p);g.stroke()}}
 g.lineJoin='round';await tick();
 for(const s of vis)if(s.k=='c')xFloorPaint(g,s,x0,y0);await tick();for(const s of vis)if(s.k!='c')xFloorPaint(g,s,x0,y0);
 await tick();
 // sporco e usura (solo sui pavimenti)
 g.save();g.beginPath();for(const s of vis){const p=s.g.p;g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath()}g.clip();
 ovl(g,2,4,.16,'overlay',x0,y0);ovl(g,1,1.2,.08,'multiply',x0,y0);g.restore();
 await tick();
 xFlatPaint(g,x0,y0);
 // soglie delle aperture: strisce di pericolo sul pavimento
 for(const pr of M.pairs.values())for(const o of pr.op){if(o.x<x0-200||o.x>x1+200||o.y<y0-200||o.y>y1+200)continue;g.save();g.translate(o.x,o.y);g.rotate(Math.atan2(o.uy,o.ux));
  g.beginPath();g.rect(-o.w/2,-30,o.w,60);g.clip();g.globalAlpha=.55;g.fillStyle='#111';g.fillRect(-o.w/2,-30,o.w,60);g.fillStyle=P.acc;for(let x=-o.w/2-60;x<o.w/2+60;x+=24){g.beginPath();g.moveTo(x,-30);g.lineTo(x+12,-30);g.lineTo(x-48,30);g.lineTo(x-60,30);g.fill()}g.restore()}
 await tick();
 xFoot(g,x0,y0);
DC.S=S;if(duskOn()){await tick();const t=duskVoidSnap(g);duskTileIn(g,x0,y0);await tick();   // crepuscolo degli interni (AGbake.js)
  duskVoidPut(g,x0,y0,t,h=>{h.beginPath();h.rect(x0-400,y0-400,CH+800,CH+800);for(const f of M.flat)if(f.k=='xd'&&f.t=='spacewin'&&Math.abs(f.x-x0-CH/2)<CH&&Math.abs(f.y-y0-CH/2)<CH){const c=Math.cos(f.a||0),n=Math.sin(f.a||0),u=f.w/2-3,v=f.h/2-3;[[-u,-v],[u,-v],[u,v],[-u,v]].forEach(([a,b],i)=>{const X=f.x+a*c-b*n,Y=f.y+a*n+b*c;i?h.lineTo(X,Y):h.moveTo(X,Y)});h.closePath()}h.clip('evenodd');   // le finestre sullo spazio restano luminose
   const R=w=>{h.setLineDash([]);h.lineWidth=w;if(outPaths)for(const p of outPaths)h.stroke(p);else for(const s of vis){xPath(h,s.g.p);h.stroke()}};xRimDeco(h,R);R(150);for(const s of vis){xPath(h,s.g.p);h.fill()}})}   // il vuoto fuori dallo scafo resta luminoso
 if(M.lamps)xLampPaint(g,x0,y0);   // megastruttura: lampioni dei pilastri, illuminano lo sfondo
 // muri esterni per ultimi (dopo crepuscolo e lampioni): né scuriti né tinti dagli aloni, così hanno lo stesso colore dei muri interni, che si disegnano in partita
 if(xMG(M.th)){g.setTransform(S,0,0,S,-x0*S,-y0*S);g.globalCompositeOperation='source-over';g.globalAlpha=1;xOuterPaint(g,x0,y0)}}
// LAMPIONI dei pilastri (megastruttura): stessa luce dei lampioni delle mappe normali (pLights in AGbake.js), somma additiva con alone radiale,
// nel colore a tema del corridoio; dipinti alla fine, così illuminano pavimenti, muri esterni e soglie
function xLampPaint(g,x0,y0){const R0=X_PLR,X_PLA=duskOn()?X_PLA0*.55:X_PLA0;   // al crepuscolo l'alone è più tenue: la luce vera la mette già duskTileIn
 g.save();g.setLineDash([]);g.globalCompositeOperation='lighter';
 for(const l of M.lamps){if(l.x<x0-R0||l.x>x0+CH+R0||l.y<y0-R0||l.y>y0+CH+R0)continue;const c=hex(l.c).join(','),gr=g.createRadialGradient(l.x,l.y,0,l.x,l.y,R0);
  gr.addColorStop(0,'rgba('+c+','+X_PLA+')');gr.addColorStop(.45,'rgba('+c+','+(X_PLA*.42).toFixed(3)+')');gr.addColorStop(1,'rgba('+c+',0)');g.fillStyle=gr;g.fillRect(l.x-R0,l.y-R0,R0*2,R0*2)}
 g.restore()}
// impronta leggera sotto ogni oggetto distruttibile: quando viene distrutto resta un segno scuro con qualche frammento
function xFoot(g,x0,y0){for(const o of qrect(x0-120,y0-120,x0+CH+120,y0+CH+120,[])){if(o.t!='b'||o.ind||o.th=='door'||o.th=='bwall'||o.th=='partition')continue;g.save();g.translate(o.x,o.y);g.rotate(o.a);
 g.fillStyle='rgba(0,0,0,.16)';if(o.shape=='circle'){g.beginPath();g.arc(0,0,o.w/2+4,0,TAU);g.fill()}else g.fillRect(-o.w/2-4,-o.h/2-4,o.w+8,o.h+8);
 const n=Math.min(14,4+Math.round(o.r/12)),sd=o.sd|0;for(let i=0;i<n;i++){const x=(hs(i,sd,1)-.5)*o.w,y=(hs(i,sd,2)-.5)*Math.max(o.h,o.w*(o.shape=='circle'?1:0)),s2=3+hs(i,sd,3)*7;
  g.fillStyle=['#3a3e44','#5a5e64','#2a2c30','#6a5a48'][i%4];g.save();g.translate(x,y);g.rotate(hs(i,sd,4)*3);g.fillRect(-s2/2,-s2/3,s2,s2*.6);g.restore()}
 g.restore()}}
function xFloorPaint(g,s,x0,y0){const b=s.g.bb,ax=Math.max(x0-4,b[0]),ay=Math.max(y0-4,b[1]),bx=Math.min(x0+CH+4,b[2]),by=Math.min(y0+CH+4,b[3]);if(bx<=ax||by<=ay)return;
 g.save();xPath(g,s.g.p);g.clip();const[st,c1,c2]=s.fl;
 if(M.th==2&&s.rt=='serra'){g.fillStyle=LVL_COL[1];g.fillRect(ax,ay,bx-ax,by-ay);if(DC.pat){ovl(g,2,6,.2,'overlay',x0,y0);ovl(g,1,1.5,.1,'overlay',x0,y0);ovl(g,0,.7,.12,'overlay',x0,y0)}   // serra della megastruttura: prato come il terreno delle mappe normali
  if(DC.GREEN)for(let i=0;i<DC.GREEN.length;i++){const sc=DC.GREEN[i][1];g.save();g.globalCompositeOperation='multiply';g.globalAlpha=DC.GREEN[i][2];g.scale(sc,sc);g.fillStyle=g.createPattern(DC.GREEN[i][0],'repeat');g.fillRect(ax/sc,ay/sc,(bx-ax)/sc+2,(by-ay)/sc+2);g.restore()}}
 else if(st=='glass'){if(M.vk=='orbs')xOrbSpacePaint(g,ax,ay,bx,by);else xOceanPaint(g,ax,ay,bx,by,1);g.fillStyle=xPat(g,st,c1,c2);g.fillRect(ax,ay,bx-ax,by-ay)}   // pavimento di vetro: sotto si vede il fondale (o l'orbita)
 else{g.fillStyle=xPat(g,st,c1,c2);g.fillRect(ax,ay,bx-ax,by-ay)}
 if(st=='carpet'&&s.k=='r'){g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=60;xPath(g,s.g.p);g.stroke();g.strokeStyle='rgba(255,220,150,.12)';g.lineWidth=4;g.save();g.translate(s.g.cx,s.g.cy);g.scale(.9,.9);g.translate(-s.g.cx,-s.g.cy);xPath(g,s.g.p);g.stroke();g.restore()}
 // ombra lungo i muri (luce dall'alto)
 g.lineJoin='miter';g.lineCap='square';g.beginPath();const pp=s.g.p,op=s.open||new Set();for(let i=0;i<pp.length;i++){if(op.has(i))continue;const a=pp[i],c=pp[(i+1)%pp.length];g.moveTo(a[0],a[1]);g.lineTo(c[0],c[1])}
 g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=110;g.stroke();g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=50;g.stroke();g.lineJoin='round';g.lineCap='round';
 g.restore()}
// luci, decalcomanie e scritte (M.flat con k che inizia per x)
function xFlatPaint(g,x0,y0){const x1=x0+CH,y1=y0+CH,P=XP[M.th]||XP[2];
 for(const f of M.flat){const R0=f.k=='xl'?f.r:f.k=='xt'?400:Math.max(f.w||0,f.h||0,f.r||0)/2+80;if(f.x+R0<x0||f.x-R0>x1||f.y+R0<y0||f.y-R0>y1)continue;
  if(f.k=='xl'){g.save();g.globalCompositeOperation='screen';xGlow(g,f.x,f.y,f.r,f.c,f.al);g.restore();continue}
  if(f.k=='xt'){g.save();g.translate(f.x,f.y);g.font='bold '+(f.sz|0)+'px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(255,255,255,.13)';g.fillText(f.s,0,0);g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1.5;g.strokeText(f.s,0,0);g.restore();continue}
  if(f.k=='xsol'){xSolar(g,f);continue}
  if(f.k!='xd')continue;g.save();g.translate(f.x,f.y);g.rotate(f.a||0);
  if(XDS[f.t]){XDS[f.t](g,f,P);g.restore();continue}   // decorazioni dell'astronave (XDS)
  switch(f.t){
   // --- megastruttura: decorazioni piatte dei gruppi d'arredo (w, h in px del mondo, s = seme)
   case'ctablef':{xrr(g,-f.w/2+2,-f.h/2+3,f.w,f.h,5,'rgba(0,0,0,.28)');xrr(g,-f.w/2,-f.h/2,f.w,f.h,5,'#5a4632');xrr(g,-f.w/2+3,-f.h/2+3,f.w-6,f.h-6,4,'#8a6a48');xc(g,-f.w/5,0,3.5,'#e8e2d4');xr(g,f.w/8,-4,9,7,'#d8d2c4');break}
   case'chairmat':{g.fillStyle='rgba(200,220,235,.18)';g.beginPath();g.ellipse(0,0,f.w/2,f.h/2,0,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1.5;g.stroke();break}
   case'papers':{for(let i=0;i<4;i++){g.save();g.rotate((hs(i,f.s,1)-.5)*1.2);g.translate((hs(i,f.s,2)-.5)*f.w*.5,(hs(i,f.s,3)-.5)*f.h*.5);xr(g,-6,-8,12,16,'rgba(235,235,228,.8)');g.fillStyle='rgba(60,70,90,.45)';for(let y=-5;y<6;y+=3)g.fillRect(-4,y,8,1);g.restore()}break}
   case'cables':{const C=['#2a2a2a','#3a5a8a','#8a3a3a','#c8a83a'];g.lineWidth=2.5;for(let i=0;i<3;i++){g.strokeStyle=C[(i+f.s)%4];g.beginPath();g.moveTo(-f.w/2,(i-1)*4);for(let x=-f.w/2;x<=f.w/2;x+=f.w/6)g.lineTo(x,(i-1)*4+Math.sin(x*.08+i+f.s)*f.h*.25);g.stroke()}break}
   case'carpettiles':{g.globalAlpha*=.6;const t=40,C=[xmix(P.cloth[f.s%4],'#000000',.25),xmix(P.cloth[f.s%4],'#000000',.38)];for(let x=-f.w/2;x<f.w/2;x+=t)for(let y=-f.h/2;y<f.h/2;y+=t){g.fillStyle=C[((x+y)/t|0)&1];g.fillRect(x,y,Math.min(t,f.w/2-x),Math.min(t,f.h/2-y))}break}
   case'tray':{xrr(g,-f.w/2,-f.h/2,f.w,f.h,3,'#c8ced6');xc(g,-f.w/5,0,f.h*.3,'#e8e2d4');xc(g,-f.w/5,0,f.h*.18,['#c8783a','#6a9a3a','#a84a3a'][f.s%3]);xr(g,f.w/10,-f.h/4,f.w/4,f.h/2,'#d8d2c4');break}
   case'placemat':{xrr(g,-f.w/2,-f.h/2,f.w,f.h,3,['rgba(180,60,60,.55)','rgba(60,110,170,.55)','rgba(70,140,80,.55)'][f.s%3]);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;g.strokeRect(-f.w/2+3,-f.h/2+3,f.w-6,f.h-6);break}
   case'queue':{g.strokeStyle='rgba(255,210,63,.55)';g.lineWidth=4;g.setLineDash([14,10]);g.beginPath();g.moveTo(-f.w/2,-f.h/2);g.lineTo(f.w/2,-f.h/2);g.moveTo(-f.w/2,f.h/2);g.lineTo(f.w/2,f.h/2);g.stroke();g.setLineDash([]);
    g.fillStyle='rgba(255,210,63,.5)';for(let x=-f.w/2+20;x<f.w/2;x+=40){g.beginPath();g.moveTo(x,-6);g.lineTo(x+12,0);g.lineTo(x,6);g.fill()}break}
   case'mat':{xrr(g,-f.w/2,-f.h/2,f.w,f.h,4,'rgba(20,24,30,.55)');g.fillStyle='rgba(255,255,255,.08)';for(let x=-f.w/2+5;x<f.w/2-4;x+=6)g.fillRect(x,-f.h/2+4,2,f.h-8);break}
   case'tilehole':{xr(g,-f.w/2,-f.h/2,f.w,f.h,'#05070a');g.strokeStyle='#6a7280';g.lineWidth=2;g.strokeRect(-f.w/2,-f.h/2,f.w,f.h);g.strokeStyle='#3a5a8a';g.lineWidth=2;g.beginPath();g.moveTo(-f.w/2+4,f.h/4);g.quadraticCurveTo(0,-f.h/3,f.w/2-4,f.h/5);g.stroke();break}
   case'coldaisle':{g.fillStyle='rgba(90,180,255,.13)';g.fillRect(-f.w/2,-f.h/2,f.w,f.h);g.strokeStyle='rgba(120,200,255,.45)';g.lineWidth=3;g.setLineDash([20,12]);g.strokeRect(-f.w/2+3,-f.h/2+3,f.w-6,f.h-6);g.setLineDash([]);
    g.fillStyle='rgba(160,220,255,.35)';for(let y=-f.h/2+24;y<f.h/2-10;y+=40){g.beginPath();g.moveTo(-6,y);g.lineTo(0,y+8);g.lineTo(6,y);g.fill()}break}
   case'hazmark':{g.save();g.beginPath();g.rect(-f.w/2,-f.h/2,f.w,f.h);g.clip();xr(g,-f.w/2,-f.h/2,f.w,f.h,'rgba(20,20,20,.55)');g.fillStyle='rgba(255,200,40,.6)';for(let x=-f.w/2-f.h;x<f.w/2+f.h;x+=f.h*1.2){g.beginPath();g.moveTo(x,-f.h/2);g.lineTo(x+f.h*.6,-f.h/2);g.lineTo(x+f.h*.6-f.h,f.h/2);g.lineTo(x-f.h,f.h/2);g.fill()}g.restore();break}
   case'palletf':{g.fillStyle='rgba(120,88,52,.75)';for(let i=0;i<5;i++)g.fillRect(-f.w/2,-f.h/2+i*f.h/5+1,f.w,f.h/5-3);g.fillStyle='rgba(80,58,34,.8)';for(const x of[-f.w/2,-4,f.w/2-8])g.fillRect(x,-f.h/2,8,f.h);break}
   case'forklane':{g.strokeStyle='rgba(255,210,63,.45)';g.lineWidth=4;g.beginPath();g.moveTo(-f.w/2,-f.h/2);g.lineTo(-f.w/2,f.h/2);g.moveTo(f.w/2,-f.h/2);g.lineTo(f.w/2,f.h/2);g.stroke();g.fillStyle='rgba(255,210,63,.3)';for(let y=-f.h/2+20;y<f.h/2;y+=60)g.fillRect(-f.w/2+6,y,f.w-12,4);break}
   case'spill':{g.fillStyle=['rgba(90,220,120,.3)','rgba(200,90,220,.28)','rgba(90,200,230,.3)'][f.s%3];g.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10,r=Math.min(f.w,f.h)*(.25+hs(i,f.s,1)*.25);g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();break}
   case'biohaz':{const r=Math.min(f.w,f.h)/2;g.globalAlpha=.4;xc(g,0,0,r,'#ffd23f');xc(g,0,0,r-5,'#1a1a1a');g.fillStyle='#ffd23f';for(let i=0;i<3;i++){const a=i*TAU/3-XH;g.beginPath();g.arc(Math.cos(a)*r*.38,Math.sin(a)*r*.38,r*.34,0,TAU);g.fill()}xc(g,0,0,r*.2,'#1a1a1a');break}
   case'pipe':{for(let i=0;i<2;i++){const o=(i-.5)*f.h*.5;g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=f.h*.42;g.beginPath();g.moveTo(-f.w/2,o+3);g.lineTo(f.w/2,o+3);g.stroke();g.strokeStyle=['#7a5a3a','#5a6a7a'][i];g.lineWidth=f.h*.36;g.beginPath();g.moveTo(-f.w/2,o);g.lineTo(f.w/2,o);g.stroke();
     g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=2;g.beginPath();g.moveTo(-f.w/2,o-f.h*.1);g.lineTo(f.w/2,o-f.h*.1);g.stroke();for(let x=-f.w/2+30;x<f.w/2;x+=60)xr(g,x,o-f.h*.22,6,f.h*.44,'#3a3f46')}break}
   case'oil':{g.fillStyle='rgba(10,10,14,.5)';g.beginPath();for(let i=0;i<11;i++){const a=i*TAU/11,r=Math.min(f.w,f.h)*(.22+hs(i,f.s,1)*.28);g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.strokeStyle='rgba(120,90,200,.25)';g.lineWidth=2;g.stroke();break}
   case'path':{for(let i=0;i<Math.round(f.w/26);i++){const x=-f.w/2+13+i*26+(hs(i,f.s,1)-.5)*8,y=(hs(i,f.s,2)-.5)*f.h*.4,r=8+hs(i,f.s,3)*5;xc(g,x+1.5,y+2,r,'rgba(0,0,0,.25)');xc(g,x,y,r,'#a89a80');xc(g,x-2,y-2,r*.4,'rgba(255,255,255,.18)')}break}
   case'leaves':{for(let i=0;i<14;i++){const a=hs(i,f.s,1)*TAU,q=Math.sqrt(hs(i,f.s,2))*Math.min(f.w,f.h)/2,x=Math.cos(a)*q,y=Math.sin(a)*q;g.save();g.translate(x,y);g.rotate(hs(i,f.s,3)*TAU);g.fillStyle=['#5a7a2a','#8a7a2a','#a85a2a','#4a6a3a'][i%4];g.beginPath();g.ellipse(0,0,5,2.5,0,0,TAU);g.fill();g.restore()}break}
   case'soil':{xrr(g,-f.w/2,-f.h/2,f.w,f.h,8,'rgba(70,48,28,.75)');g.strokeStyle='rgba(40,26,14,.6)';g.lineWidth=2;for(let y=-f.h/2+8;y<f.h/2-4;y+=10){g.beginPath();g.moveTo(-f.w/2+6,y);g.lineTo(f.w/2-6,y);g.stroke()}for(let i=0;i<8;i++)xc(g,(hs(i,f.s,1)-.5)*f.w*.85,(hs(i,f.s,2)-.5)*f.h*.8,3,'#5a8a2a');break}
   case'holoring':{const r=Math.min(f.w,f.h)/2;for(const[k,al]of[[1,.4],[.82,.25],[.64,.15]]){g.strokeStyle='rgba(120,230,255,'+al+')';g.lineWidth=4;g.beginPath();g.arc(0,0,r*k,0,TAU);g.stroke()}g.fillStyle='rgba(120,230,255,.08)';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
    g.fillStyle='rgba(160,240,255,.4)';for(let i=0;i<12;i++){const a=i*TAU/12;g.fillRect(Math.cos(a)*r*.9-3,Math.sin(a)*r*.9-3,6,6)}break}
   case'stopline':{xr(g,-f.w/2,-f.h/2,f.w,f.h,'rgba(220,40,40,.55)');g.fillStyle='rgba(255,255,255,.55)';g.font='bold '+(f.h*.8|0)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',0,1);break}
   case'boxesf':{for(let i=0;i<3;i++){g.save();g.translate((i-1)*f.w*.3,(hs(i,f.s,1)-.5)*f.h*.3);g.rotate((hs(i,f.s,2)-.5)*.6);xr(g,-9,-7,18,14,'rgba(170,130,80,.75)');xr(g,-9,-1,18,2,'rgba(220,200,150,.6)');g.restore()}break}
   case'tilesf':{g.fillStyle='rgba(255,255,255,.12)';g.fillRect(-f.w/2,-f.h/2,f.w,f.h);g.strokeStyle='rgba(60,90,110,.3)';g.lineWidth=1.5;g.beginPath();for(let x=-f.w/2;x<=f.w/2;x+=18){g.moveTo(x,-f.h/2);g.lineTo(x,f.h/2)}for(let y=-f.h/2;y<=f.h/2;y+=18){g.moveTo(-f.w/2,y);g.lineTo(f.w/2,y)}g.stroke();break}
   case'wetsign':{const r=Math.min(f.w,f.h)/2;g.fillStyle='#e0b42a';g.beginPath();g.moveTo(0,-r);g.lineTo(r*.9,r*.7);g.lineTo(-r*.9,r*.7);g.closePath();g.fill();g.fillStyle='#1a1a1a';g.fillRect(-1.5,-r*.4,3,r*.6);g.fillRect(-1.5,r*.32,3,3);break}
   case'radiation':{const r=Math.min(f.w,f.h)/2;g.globalAlpha=.42;xc(g,0,0,r,'#ffd23f');g.fillStyle='#1a1a1a';for(let i=0;i<3;i++){const a=i*TAU/3-XH;g.beginPath();g.moveTo(0,0);g.arc(0,0,r*.8,a-.5,a+.5);g.closePath();g.fill()}xc(g,0,0,r*.2,'#ffd23f');xc(g,0,0,r*.13,'#1a1a1a');break}
   case'mapfloor':{xrr(g,-f.w/2,-f.h/2,f.w,f.h,6,'rgba(10,30,50,.6)');g.strokeStyle='rgba(90,200,255,.45)';g.lineWidth=1.5;g.beginPath();for(let x=-f.w/2+20;x<f.w/2;x+=20){g.moveTo(x,-f.h/2);g.lineTo(x,f.h/2)}for(let y=-f.h/2+20;y<f.h/2;y+=20){g.moveTo(-f.w/2,y);g.lineTo(f.w/2,y)}g.stroke();
    g.strokeStyle='rgba(120,240,160,.6)';g.lineWidth=3;g.beginPath();for(let i=0;i<7;i++){const x=-f.w/2+10+i*(f.w-20)/6,y=(hs(i,f.s,1)-.5)*f.h*.7;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();xc(g,f.w*.2,-f.h*.1,5,'rgba(255,90,90,.8)');break}
   case'tires':{g.strokeStyle='rgba(10,10,10,.28)';g.lineWidth=10;for(const o of[-f.h/4,f.h/4]){g.beginPath();g.moveTo(-f.w/2,o);g.quadraticCurveTo(0,o+(hs(1,f.s,1)-.5)*f.h,f.w/2,o);g.stroke()}break}
   case'pad':{const r=f.w/2;g.strokeStyle='rgba(255,210,63,.55)';g.lineWidth=10;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.setLineDash([30,20]);g.lineWidth=4;g.beginPath();g.arc(0,0,r*.8,0,TAU);g.stroke();g.setLineDash([]);
    g.fillStyle='rgba(255,255,255,.28)';g.font='bold '+(r*.7|0)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('H',0,0);break}
   case'lane':{g.strokeStyle='rgba(255,210,63,.22)';g.lineWidth=4;g.setLineDash([40,30]);g.beginPath();if(f.v){g.moveTo(0,-f.h/2+40);g.lineTo(0,f.h/2-40)}else{g.moveTo(-f.w/2+40,0);g.lineTo(f.w/2-40,0)}g.stroke();g.setLineDash([]);
    g.strokeStyle=xmix(P.glow,'#000000',.2);g.globalAlpha=.25;g.lineWidth=3;const o=(f.v?f.w:f.h)/2-30;g.beginPath();if(f.v){g.moveTo(-o,-f.h/2);g.lineTo(-o,f.h/2);g.moveTo(o,-f.h/2);g.lineTo(o,f.h/2)}else{g.moveTo(-f.w/2,-o);g.lineTo(f.w/2,-o);g.moveTo(-f.w/2,o);g.lineTo(f.w/2,o)}g.stroke();break}
   case'pipes':{const n=3,hor=f.w>=f.h;for(let i=0;i<n;i++){const o=(i-1)*18,c=['#7a5a3a','#5a6a7a','#3a6a5a'][i];g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=12;g.beginPath();if(hor){g.moveTo(-f.w/2+60,o+f.h*.3);g.lineTo(f.w/2-60,o+f.h*.3)}else{g.moveTo(o+f.w*.3,-f.h/2+60);g.lineTo(o+f.w*.3,f.h/2-60)}g.stroke();g.strokeStyle=c;g.lineWidth=8;g.stroke()}break}
   case'deck':{const w=f.w,h=f.h;g.fillStyle='rgba(255,255,255,.08)';g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=2;g.beginPath();
    for(let x=-w/2+60;x<w/2;x+=60){g.moveTo(x,-h/2);g.lineTo(x,h/2)}for(let y=-h/2+60;y<h/2;y+=60){g.moveTo(-w/2,y);g.lineTo(w/2,y)}g.stroke();
    const gr=g.createLinearGradient(0,h/2,0,h/2+50);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(-w/2,h/2,w,50);   // ombra sul piano di sotto
    g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-w/2,h/2-6,w,6);g.setLineDash([16,12]);g.strokeStyle='rgba(255,210,63,.5)';g.lineWidth=5;g.beginPath();g.moveTo(-w/2,h/2-14);g.lineTo(w/2,h/2-14);g.stroke();g.setLineDash([]);break}
   case'pit':{const w=f.w,h=f.h;g.fillStyle='rgba(0,0,0,.32)';g.fillRect(-w/2,-h/2,w,h);for(const[d,al]of[[0,.4],[14,.2],[28,.09]]){g.strokeStyle='rgba(0,0,0,'+al+')';g.lineWidth=14;g.strokeRect(-w/2+d+7,-h/2+d+7,w-2*d-14,h-2*d-14)}
    g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=2;g.beginPath();for(let x=-w/2+50;x<w/2;x+=50){g.moveTo(x,-h/2);g.lineTo(x,h/2)}g.stroke();break}
   case'dais':{const r=f.w/2,gr=g.createRadialGradient(0,0,r,0,0,r+44);gr.addColorStop(0,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,r+44,0,TAU);g.fill();
    g.fillStyle='rgba(255,255,255,.1)';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=6;g.stroke();g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=2;for(let k=1;k<4;k++){g.beginPath();g.arc(0,0,r*k/4,0,TAU);g.stroke()}break}
   case'stairs':{const w=f.w,h=f.h,n=Math.max(4,Math.round(h/13));for(let i=0;i<n;i++){const y=-h/2+i*h/n,t=i/n;g.fillStyle=i%2?'rgba(0,0,0,'+(.1+.3*t)+')':'rgba(255,255,255,'+(.2*(1-t))+')';g.fillRect(-w/2,y,w,h/n+.5)}
    g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.5;g.beginPath();for(let i=1;i<n;i++){const y=-h/2+i*h/n;g.moveTo(-w/2,y);g.lineTo(w/2,y)}g.stroke();xr(g,-w/2-5,-h/2,5,h,'#59616c');xr(g,w/2,-h/2,5,h,'#59616c');break}
   case'pond':{const l=M.lakes.find(q=>Math.abs(q.x-f.x)<2&&Math.abs(q.y-f.y)<2);g.rotate(-(f.a||0));g.translate(-f.x,-f.y);if(l){g.beginPath();bpath(g,l,1.22);g.fillStyle='rgba(60,90,40,.55)';g.fill();
    g.beginPath();bpath(g,l,1.1);g.fillStyle='#8a7c58';g.fill();g.beginPath();bpath(g,l,1);const gr=g.createRadialGradient(l.x,l.y,l.r*.1,l.x,l.y,l.r);gr.addColorStop(0,'#1f5a6e');gr.addColorStop(1,'#2f7a7a');g.fillStyle=gr;g.fill();
    g.strokeStyle='rgba(200,240,255,.3)';g.lineWidth=2;for(let i=0;i<4;i++){g.beginPath();g.arc(l.x+(hs(i,f.s,1)-.5)*l.r,l.y+(hs(i,f.s,2)-.5)*l.r,6+hs(i,f.s,3)*14,0,TAU);g.stroke()}
    for(let i=0;i<5;i++){const a=hs(i,f.s,4)*TAU,q=l.r*(.5+hs(i,f.s,5)*.35),x=l.x+Math.cos(a)*q,y=l.y+Math.sin(a)*q;xc(g,x,y,8,'#3e7a32');g.fillStyle='#2a5a22';g.beginPath();g.moveTo(x,y);g.arc(x,y,8,a,a+.6);g.fill();if(i%2)xc(g,x+3,y-2,2.5,'#f0b0d0')}}break}
   case'flowers':{const w=f.w,h=f.h;g.fillStyle='rgba(50,80,30,.6)';g.beginPath();g.ellipse(0,0,w/2,h/2,0,0,TAU);g.fill();const C=['#e04a6a','#f0d040','#f0f0f0','#b060e0','#ff8a3a'];
    for(let i=0;i<Math.round(w*h/180);i++){const a=hs(i,f.s,1)*TAU,q=Math.sqrt(hs(i,f.s,2)),x=Math.cos(a)*q*w/2*.9,y=Math.sin(a)*q*h/2*.9;xc(g,x,y,2+hs(i,f.s,3)*2,C[(i+f.s)%5])}break}
   case'rug':{const c=P.cloth[f.s%4];xrr(g,-f.w/2,-f.h/2,f.w,f.h,6,xmix(c,'#000000',.2));g.strokeStyle=xmix(c,'#ffffff',.35);g.lineWidth=3;g.strokeRect(-f.w/2+8,-f.h/2+8,f.w-16,f.h-16);g.strokeStyle='rgba(255,230,170,.25)';g.lineWidth=2;g.beginPath();g.moveTo(-f.w/2+16,0);g.lineTo(0,-f.h/2+16);g.lineTo(f.w/2-16,0);g.lineTo(0,f.h/2-16);g.closePath();g.stroke();break}
   case'logo':{const r=Math.min(f.w,f.h)*.5;g.globalAlpha=.3;g.strokeStyle=P.glow;g.lineWidth=5;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.beginPath();for(let i=0;i<3;i++){const a=i*TAU/3-Math.PI/2;g.moveTo(0,0);g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.stroke();xc(g,0,0,r*.22,P.acc);break}
   case'mosaic':{const r=Math.min(f.w,f.h)*.55;for(let k=0;k<4;k++){g.fillStyle=['#a86a3a','#3a6a8a','#d2cdc2','#7a3a4a'][(k+f.s)%4];g.beginPath();g.arc(0,0,r*(1-k*.22),0,TAU);g.fill()}g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;for(let i=0;i<16;i++){const a=i*TAU/16;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*r,Math.sin(a)*r);g.stroke()}break}
   case'skylight':{g.beginPath();g.rect(-f.w/2,-f.h/2,f.w,f.h);g.save();g.clip();xr(g,-f.w/2,-f.h/2,f.w,f.h,'#05070d');for(let i=0;i<30;i++)xc(g,(hs(i,f.s,1)-.5)*f.w,(hs(i,f.s,2)-.5)*f.h,1+hs(i,f.s,3)*1.6,['#ffb347','#7fd8ff','#ffd27a','#ffffff'][i%4]);g.restore();
    g.strokeStyle='#8a929c';g.lineWidth=6;g.strokeRect(-f.w/2,-f.h/2,f.w,f.h);g.lineWidth=2;g.beginPath();g.moveTo(0,-f.h/2);g.lineTo(0,f.h/2);g.moveTo(-f.w/2,0);g.lineTo(f.w/2,0);g.stroke();g.fillStyle='rgba(180,230,255,.12)';g.fillRect(-f.w/2,-f.h/2,f.w*.4,f.h);break}
   case'glassfloor':{g.beginPath();g.rect(-f.w/2,-f.h/2,f.w,f.h);g.save();g.clip();g.rotate(-(f.a||0));g.translate(-f.x,-f.y);xOceanPaint(g,f.x-f.w,f.y-f.w,f.x+f.w,f.y+f.w,1);g.restore();
    g.strokeStyle='#5a7a80';g.lineWidth=6;g.strokeRect(-f.w/2,-f.h/2,f.w,f.h);g.lineWidth=2;g.beginPath();g.moveTo(0,-f.h/2);g.lineTo(0,f.h/2);g.stroke();g.fillStyle='rgba(180,240,255,.1)';g.fillRect(-f.w/2,-f.h/2,f.w*.35,f.h);break}
   case'stain':{g.fillStyle=f.s%3?'rgba(20,18,14,.22)':'rgba(60,40,20,.2)';g.beginPath();for(let i=0;i<9;i++){const a=i*TAU/9,r=Math.min(f.w,f.h)*(.25+hs(i,f.s,1)*.25);g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();break}
   case'puddle':{g.fillStyle='rgba(90,170,200,.22)';g.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10,r=Math.min(f.w,f.h)*(.25+hs(i,f.s,1)*.25);g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.strokeStyle='rgba(200,240,255,.3)';g.lineWidth=2;g.beginPath();g.arc(-5,-5,Math.min(f.w,f.h)*.15,3.4,4.6);g.stroke();break}
   case'rust':{for(let i=0;i<7;i++)xc(g,(hs(i,f.s,1)-.5)*f.w,(hs(i,f.s,2)-.5)*f.h,6+hs(i,f.s,3)*18,'rgba(140,70,30,.22)');break}
   case'scorch':{const gr=g.createRadialGradient(0,0,4,0,0,Math.min(f.w,f.h)*.5);gr.addColorStop(0,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,Math.min(f.w,f.h)*.5,0,TAU);g.fill();break}
   case'vent':{const w=Math.min(f.w,70),h=Math.min(f.h,50);xr(g,-w/2,-h/2,w,h,'#2a2e34');g.fillStyle='#0d0f12';for(let y=-h/2+5;y<h/2-4;y+=7)g.fillRect(-w/2+5,y,w-10,3);g.strokeStyle='#5a626e';g.lineWidth=2;g.strokeRect(-w/2,-h/2,w,h);break}
   case'drain':{xc(g,0,0,24,'#3a4248');xc(g,0,0,20,'#101418');g.strokeStyle='#5a666e';g.lineWidth=2;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(i*7,-18);g.lineTo(i*7,18);g.stroke()}break}
   case'hatch':{xc(g,0,0,30,'#2e343c');xc(g,0,0,25,'#454d58');g.strokeStyle='#1a1e24';g.lineWidth=2;g.beginPath();g.arc(0,0,18,0,TAU);g.stroke();xr(g,-12,-3,24,6,P.acc);for(let i=0;i<8;i++){const a=i*TAU/8;xc(g,Math.cos(a)*27,Math.sin(a)*27,1.6,'#8a929c')}break}
   case'cable':{g.strokeStyle='rgba(10,10,12,.7)';g.lineWidth=5;for(let k=0;k<2;k++){g.beginPath();g.moveTo(-f.w/2,k*8);g.bezierCurveTo(-f.w*.15,-30+k*8+hs(k,f.s,1)*60,f.w*.15,30+k*8-hs(k,f.s,2)*60,f.w/2,k*8);g.stroke()}g.strokeStyle=['#c0392b','#2e86c1'][f.s%2];g.lineWidth=2;g.stroke();break}
   case'arrows':{g.fillStyle='rgba(255,255,255,.18)';for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(i*30+12,0);g.lineTo(i*30-6,-12);g.lineTo(i*30-6,12);g.closePath();g.fill()}break}
   case'numbers':{g.font='bold 54px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(255,138,30,.22)';g.fillText(String.fromCharCode(65+f.s%6)+(f.s%90+10),0,0);break}
   case'grid':{g.strokeStyle='rgba(255,210,63,.2)';g.lineWidth=3;g.strokeRect(-f.w/2,-f.h/2,f.w,f.h);g.setLineDash([12,10]);g.beginPath();g.moveTo(-f.w/2,0);g.lineTo(f.w/2,0);g.moveTo(0,-f.h/2);g.lineTo(0,f.h/2);g.stroke();g.setLineDash([]);break}
   case'conduit':{g.strokeStyle='#1a1e24';g.lineWidth=12;g.beginPath();g.moveTo(-f.w*.8,0);g.lineTo(f.w*.8,0);g.stroke();g.strokeStyle=P.glow;g.globalAlpha=.6;g.lineWidth=3;g.stroke();g.globalAlpha=1;xc(g,-f.w*.8,0,8,'#3a424e');xc(g,f.w*.8,0,8,'#3a424e');break}
   case'haz':{g.strokeStyle='rgba(255,210,63,.5)';g.lineWidth=16;g.setLineDash([24,24]);g.beginPath();g.arc(0,0,f.w/2,0,TAU);g.stroke();g.setLineDash([]);break}
   case'pool':{const l=M.lakes.find(q=>Math.abs(q.x-f.x)<2&&Math.abs(q.y-f.y)<2);g.rotate(-(f.a||0));g.translate(-f.x,-f.y);if(l){g.beginPath();bpath(g,l,1.12);g.fillStyle='#8a9aa0';g.fill();g.beginPath();bpath(g,l,1);
     const gr=g.createRadialGradient(l.x,l.y,l.r*.1,l.x,l.y,l.r);gr.addColorStop(0,'#0a5a74');gr.addColorStop(1,'#04212c');g.fillStyle=gr;g.fill();g.strokeStyle='rgba(160,240,255,.35)';g.lineWidth=3;g.stroke()}break}}
  g.restore()}}
// pannelli solari della base lunare (file di pannelli blu con struttura argentata)
function xSolar(g,f){g.save();g.translate(f.x,f.y);g.rotate(f.a||0);const n=Math.max(2,Math.floor(f.h/46));g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-f.w/2+4,-f.h/2+5,f.w,f.h);
 for(let i=0;i<n;i++){const y=-f.h/2+i*f.h/n+3,h=f.h/n-8;g.fillStyle='#9aa2ac';g.fillRect(-f.w/2,y-2,f.w,h+4);g.fillStyle='#1a3a6a';g.fillRect(-f.w/2+2,y,f.w-4,h);g.strokeStyle='rgba(150,200,255,.35)';g.lineWidth=1;g.beginPath();for(let x=-f.w/2+16;x<f.w/2;x+=16){g.moveTo(x,y);g.lineTo(x,y+h)}g.moveTo(-f.w/2+2,y+h/2);g.lineTo(f.w/2-2,y+h/2);g.stroke()}g.restore()}
// il vuoto: abisso con le luci della città lontanissime (megastruttura), spazio stellato (astronave), fondale marino (base sottomarina)
function xVoidPaint(g,x0,y0){const x1=x0+CH,y1=y0+CH,th=M.th,vk=M.vk||(th==4?'ocean':th==3?'space':'abyss');
 if(vk=='ocean'){xOceanPaint(g,x0,y0,x1,y1,0);return}
 if(vk=='space'){xSpacePaint(g,x0,y0,x1,y1);return}
 if(vk=='mount'||vk=='rock'){xRockVoid(g,x0,y0,x1,y1,vk=='rock'?1:0);return}
 if(vk=='sea'){xSeaPaint(g,x0,y0,x1,y1);return}
 if(vk=='deep'){xDeepPaint(g,x0,y0,x1,y1);return}
 if(vk=='orbs'){xOrbSpacePaint(g,x0,y0,x1,y1);return}
 // megastruttura: sfondo scelto dal seed (metropoli, grotte/cave, pianeta selvaggio, deserto)
 xMegaVoid(g,x0,y0)}
function xMegaVoid(g,x0,y0){const x1=x0+CH,y1=y0+CH,sd=M.seed+50,bg=M.vbg||'city';g.save();
 if(bg=='city'&&M.vcity)xCityPaint(g,x0,y0,x1,y1);   // quartieri vari (dati da xCityGen in AGgenIn.js)
 else if(bg=='city'){   // vecchia griglia regolare: solo se la mappa non ha i dati dei quartieri
  xr(g,x0,y0,CH,CH,'#060913');ovl(g,2,5,.22,'overlay',x0,y0);
  for(const d of M.vdec||[])if(d.k=='cglow'&&d.x+d.r>x0&&d.x-d.r<x1&&d.y+d.r>y0&&d.y-d.r<y1)xGlow(g,d.x,d.y,d.r,d.c,d.a);
  const S=240,cx0=Math.floor((x0-40)/S),cx1=Math.ceil((x1+40)/S),cy0=Math.floor((y0-40)/S),cy1=Math.ceil((y1+40)/S);
  for(let cx=cx0;cx<=cx1;cx++){const x=cx*S,av=cx%3===0,rw=av?38:20;xr(g,x-rw/2,y0,rw,CH,'#0c121e');
   if(av){g.strokeStyle='rgba(255,205,90,.28)';g.lineWidth=1.5;g.setLineDash([18,16]);g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.stroke();g.setLineDash([])}
   for(let y=Math.floor(y0/45)*45;y<y1;y+=45)if(hs(cx,y|0,sd+1)<(av?.45:.2))xr(g,x+(hs(cx,y|0,sd+2)<.5?-rw*.24:rw*.24)-1,y,2,6,hs(cx,y|0,sd+3)<.5?'#ffe6a0':'#ff4a4a')}
  for(let cy=cy0;cy<=cy1;cy++){const y=cy*S,av=cy%3===0,rw=av?38:20;xr(g,x0,y-rw/2,CH,rw,'#0c121e');
   if(av){g.strokeStyle='rgba(255,205,90,.28)';g.lineWidth=1.5;g.setLineDash([18,16]);g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();g.setLineDash([])}
   for(let x=Math.floor(x0/45)*45;x<x1;x+=45)if(hs(x|0,cy,sd+4)<(av?.45:.2))xr(g,x,y+(hs(x|0,cy,sd+5)<.5?-rw*.24:rw*.24)-1,6,2,hs(x|0,cy,sd+6)<.5?'#ffe6a0':'#ff4a4a')}
  for(let cy=cy0;cy<cy1;cy++)for(let cx=cx0;cx<cx1;cx++){const H=k=>hs(cx,cy,sd+10+k),mx0=cx*S+(cx%3===0?22:13),my0=cy*S+(cy%3===0?22:13),
    bw=(cx+1)*S-((cx+1)%3===0?22:13)-mx0,bh=(cy+1)*S-((cy+1)%3===0?22:13)-my0;if(H(0)<.12)continue;
   xr(g,mx0,my0,bw,bh,'#0b101b');const nb=1+(H(1)*3|0);
   for(let i=0;i<nb;i++){const w=bw*(.34+H(i+10)*.48),h=bh*(.34+H(i+20)*.48),bx=mx0+(bw-w)*H(i+30),by=my0+(bh-h)*H(i+40),
     tone=['#121928','#172033','#0e1522','#1b2538'][i%4],acc=['#5cf2ff','#ff5a9a','#ffd23f','#7dff8a'][(i+(cx+cy&3))%4];
    xr(g,bx+6,by+8,w,h,'rgba(0,0,0,.45)');xr(g,bx,by,w,h,tone);g.strokeStyle='rgba(140,180,220,.16)';g.lineWidth=1.2;g.strokeRect(bx+.5,by+.5,w-1,h-1);
    if(H(i+50)<.45){g.strokeStyle=acc;g.globalAlpha=.45;g.lineWidth=2;g.strokeRect(bx+3,by+3,w-6,h-6);g.globalAlpha=1}
    if(H(i+60)<.3&&Math.min(w,h)>54){g.strokeStyle='rgba(255,210,63,.3)';g.lineWidth=1.5;g.beginPath();g.arc(bx+w/2,by+h/2,Math.min(w,h)*.24,0,TAU);g.stroke()}
    for(let k=0;k<8;k++){const wx=bx+5+H(i*17+k+70)*(w-12),wy=by+5+H(i*17+k+80)*(h-12);xr(g,wx,wy,2.5,2.5,k%3?'#ffd27a':'#7fd8ff')}}}}
 else if(bg=='cave'){
  xr(g,x0,y0,CH,CH,'#14110f');ovl(g,2,5,.32,'overlay',x0,y0);ovl(g,1,1.4,.14,'overlay',x0,y0);
  const S=260;for(let cy=Math.floor((y0-150)/S);cy<=Math.ceil((y1+150)/S);cy++)for(let cx=Math.floor((x0-150)/S);cx<=Math.ceil((x1+150)/S);cx++){
   const H=k=>hs(cx,cy,sd+100+k);if(H(0)>.68)continue;const px=(cx+H(1))*S,py=(cy+H(2))*S,r=60+H(3)*85,nv=6+(H(4)*4|0);
   const poly=sc=>{g.beginPath();for(let i=0;i<nv;i++){const a=i*TAU/nv+H(5)*2,d=r*sc*(.65+H(10+i)*.45);i?g.lineTo(px+Math.cos(a)*d,py+Math.sin(a)*d):g.moveTo(px+Math.cos(a)*d,py+Math.sin(a)*d)}g.closePath()};
   g.save();g.translate(8,10);poly(1);g.fillStyle='rgba(0,0,0,.45)';g.fill();g.restore();
   poly(1);g.fillStyle='#24201c';g.fill();poly(.7);g.fillStyle='#312b25';g.fill();g.strokeStyle='rgba(210,195,175,.12)';g.lineWidth=1.5;g.stroke()}
  for(const d of M.vdec||[]){if(d.x+d.r*1.3<x0||d.x-d.r*1.3>x1||d.y+d.r*1.3<y0||d.y-d.r*1.3>y1)continue;
   if(d.k=='cpool'){bpath(g,d.b,1.12);g.fillStyle='#2a2520';g.fill();bpath(g,d.b,1);g.fillStyle='#0b3340';g.fill();bpath(g,d.b,.65);g.fillStyle='#051d26';g.fill();
    g.strokeStyle='rgba(140,220,245,.22)';g.lineWidth=1.4;for(let i=0;i<3;i++){g.beginPath();g.arc(d.x+(hs(i,d.s,1)-.5)*d.r*.6,d.y+(hs(i,d.s,2)-.5)*d.r*.6,12+hs(i,d.s,3)*24,0,TAU);g.stroke()}}
   else if(d.k=='crys'){xGlow(g,d.x,d.y,d.r,d.c,.24);
    for(let i=0;i<5;i++){const a=i*TAU/5+hs(i,d.s,1),l=18+hs(i,d.s,2)*28,w=7+hs(i,d.s,3)*6;g.save();g.translate(d.x,d.y);g.rotate(a);
     g.fillStyle=d.c;g.beginPath();g.moveTo(0,-w/2);g.lineTo(l,0);g.lineTo(0,w/2);g.closePath();g.fill();
     g.fillStyle=xmix(d.c,'#ffffff',.5);g.beginPath();g.moveTo(0,-w/2);g.lineTo(l,0);g.lineTo(0,0);g.closePath();g.fill();g.restore()}}}}
 else if(bg=='wild'){
  const ex=!!M.vwild;xr(g,x0,y0,CH,CH,ex?'#16332c':'#223a1e');ovl(g,2,6,.26,'overlay',x0,y0);ovl(g,1,1.5,.12,'overlay',x0,y0);
  for(const d of M.vdec||[])if(d.k=='wglade'&&d.x+d.r>x0&&d.x-d.r<x1&&d.y+d.r>y0&&d.y-d.r<y1){
   bpath(g,d.b,1);g.fillStyle=ex?'#224c3e':'#335927';g.fill();
   for(let i=0;i<16;i++)xc(g,d.x+(hs(i,d.s,1)-.5)*d.r,d.y+(hs(i,d.s,2)-.5)*d.r,1.8,ex?'#7dffda':'#e8d87a')}
  const RVs=(M.vdec||[]).filter(d=>d.k=='wriv');
  for(const d of RVs){g.lineCap='round';g.lineJoin='round';pline(g,d.pts);
   g.strokeStyle=ex?'#384e48':'#685a3e';g.lineWidth=d.w+22;g.stroke();g.strokeStyle=ex?'#155966':'#1d556f';g.lineWidth=d.w;g.stroke();
   g.strokeStyle=ex?'#0d3b46':'#123b52';g.lineWidth=d.w*.55;g.stroke()}
  const S=72;for(let cy=Math.floor((y0-50)/S);cy<=Math.ceil((y1+50)/S);cy++)for(let cx=Math.floor((x0-50)/S);cx<=Math.ceil((x1+50)/S);cx++){
   const H=k=>hs(cx,cy,sd+200+k);if(H(0)>.78)continue;const px=(cx+H(1))*S,py=(cy+H(2))*S;
   if(RVs.some(rv=>segNear(rv.pts,px,py)[0]<rv.w*.65+18))continue;
   if(H(0)>.68){const r=10+H(3)*14;xc(g,px+3,py+4,r,'rgba(0,0,0,.28)');xc(g,px,py,r,'#5a5850');xc(g,px-r*.25,py-r*.25,r*.45,'#78756a');continue}
   const r=16+H(3)*16,c0=ex?'#102822':'#142a14',c1=ex?'#1b453a':'#24491f',c2=ex?'#2b6856':'#386b2d';
   xc(g,px+5,py+7,r,'rgba(0,0,0,.26)');xc(g,px,py,r,c0);xc(g,px-2,py-2,r*.78,c1);xc(g,px-r*.25,py-r*.25,r*.42,c2)}}
 else{
  xr(g,x0,y0,CH,CH,'#6e502f');ovl(g,2,6,.26,'overlay',x0,y0);ovl(g,0,.8,.1,'overlay',x0,y0);
  const S=180;for(let cy=Math.floor((y0-130)/S);cy<=Math.ceil((y1+130)/S);cy++)for(let cx=Math.floor((x0-130)/S);cx<=Math.ceil((x1+130)/S);cx++){
   const H=k=>hs(cx,cy,sd+300+k);if(H(0)>.75)continue;const px=(cx+H(1))*S,py=(cy+H(2))*S,L=90+H(3)*90,a=-.5+(H(4)-.5)*.6;
   g.save();g.translate(px,py);g.rotate(a);g.lineCap='round';
   g.strokeStyle='rgba(35,20,8,.25)';g.lineWidth=24;g.beginPath();g.moveTo(-L/2,5);g.quadraticCurveTo(0,-14,L/2,5);g.stroke();
   g.strokeStyle='rgba(235,198,140,.22)';g.lineWidth=9;g.beginPath();g.moveTo(-L/2,0);g.quadraticCurveTo(0,-18,L/2,0);g.stroke();g.restore()}
  for(const d of M.vdec||[])if(d.k=='mesa'&&d.x+d.r*1.2>x0&&d.x-d.r*1.2<x1&&d.y+d.r*1.2>y0&&d.y-d.r*1.2<y1){
   if(d.cr){bpath(g,d.b,1.1);g.fillStyle='#8c683e';g.fill();bpath(g,d.b,.88);g.fillStyle='#4a341c';g.fill()}
   else{bpath(g,d.b,1.06);g.fillStyle='rgba(0,0,0,.3)';g.fill();bpath(g,d.b,1);g.fillStyle='#583d22';g.fill();bpath(g,d.b,.76);g.fillStyle='#7c5a36';g.fill();bpath(g,d.b,.52);g.fillStyle='#9c754a';g.fill()}}
  const SR=96;for(let cy=Math.floor((y0-30)/SR);cy<=Math.ceil((y1+30)/SR);cy++)for(let cx=Math.floor((x0-30)/SR);cx<=Math.ceil((x1+30)/SR);cx++){
   const H=k=>hs(cx,cy,sd+350+k);if(H(0)<.25){const px=(cx+H(1))*SR,py=(cy+H(2))*SR,r=7+H(3)*13;xc(g,px+3,py+4,r,'rgba(0,0,0,.25)');xc(g,px,py,r,'#5a4228');xc(g,px-2,py-2,r*.45,'#8c6b45')}}}
 for(const d of M.vdec||[]){if(d.k!='cloud'||d.x+d.r<x0||d.x-d.r>x1||d.y+d.r<y0||d.y-d.r>y1)continue;xGlow(g,d.x,d.y,d.r,d.c||'#8aa0c0',d.a)}
 g.restore()}
// ===================================================================================================
// SPAZIO dell'astronave: tinta di fondo, via lattea, nebulose a strati con polvere scura, stelle a due livelli, galassie, ammassi,
// stelle brillanti, cinture di asteroidi, lune, comete, flotte lontane, pianeti con l'anello che passa DIETRO e DAVANTI.
// Tutto in coordinate del mondo (hs e dati del seed): i blocchi da CH px combaciano senza cuciture.
// ===================================================================================================
const SPC_TINT=['#1a1240','#0a2038','#2a0e2a','#0e2420','#141a3a','#22142e'];
function xSpacePaint(g,x0,y0,x1,y1){const sd=M.seed+3,S=M.vsp,hit=(x,y,r)=>x+r>x0&&x-r<x1&&y+r>y0&&y-r<y1;
 xr(g,x0,y0,CH,CH,'#03040b');
 // 1) tinta di fondo: grandi aloni tenui su una griglia del mondo (niente nero piatto)
 const TG=760;for(let cy=Math.floor((y0-1000)/TG);cy<=Math.floor((y1+1000)/TG);cy++)for(let cx=Math.floor((x0-1000)/TG);cx<=Math.floor((x1+1000)/TG);cx++){
  const h=hs(cx,cy,sd+40),x=(cx+hs(cx,cy,sd+41))*TG,y=(cy+hs(cx,cy,sd+42))*TG,r=480+h*520;if(hit(x,y,r))xGlow(g,x,y,r,SPC_TINT[(h*97|0)%SPC_TINT.length],.55)}
 // 2) via lattea: velo luminoso lungo la fascia
 const B=S&&S.band,bF=(x,y)=>{if(!B)return 0;const d=-(x-B.x)*Math.sin(B.a)+(y-B.y)*Math.cos(B.a);return Math.exp(-(d*d)/(B.w*B.w))};
 g.save();g.globalCompositeOperation='lighter';
 if(B){const ca=Math.cos(B.a),sa=Math.sin(B.a);for(let t=-9000;t<=9000;t+=240){const k=Math.round(t/240),o=(hs(k,1,sd+43)-.5)*B.w*.5,x=B.x+ca*t-sa*o,y=B.y+sa*t+ca*o,r=B.w*(.7+hs(k,2,sd+43)*.6);
   if(hit(x,y,r))xGlow(g,x,y,r,B.c,.09)}}
 // 3) nebulose: sbuffi colorati sommati (si fondono uno nell'altro)
 if(S)for(const d of S.neb)if(hit(d.x,d.y,d.r))xGlow(g,d.x,d.y,d.r,d.c,d.a);
 g.restore();
 for(const d of M.vdec){if(d.k!='neb'||!hit(d.x,d.y,d.r))continue;xGlow(g,d.x,d.y,d.r,d.c,d.a)}   // nebulose di serie
 // polvere scura: corsie che tagliano nebulose e via lattea
 if(S)for(const d of S.dust)if(hit(d.x,d.y,d.r))xGlow(g,d.x,d.y,d.r,'#020308',d.a);
 if(B){const ca=Math.cos(B.a),sa=Math.sin(B.a);for(let t=-9000;t<=9000;t+=420){const k=Math.round(t/420);if(hs(k,3,sd+44)>.45)continue;const o=(hs(k,4,sd+44)-.5)*B.w*.6,x=B.x+ca*t-sa*o,y=B.y+sa*t+ca*o,r=B.w*(.2+hs(k,5,sd+44)*.3);
   if(hit(x,y,r))xGlow(g,x,y,r,'#020308',.45)}}
 // 4) stelle deboli e fitte (più fitte nella via lattea e nelle nebulose)
 for(let cy=Math.floor(y0/22);cy<y1/22;cy++)for(let cx=Math.floor(x0/22);cx<x1/22;cx++){const h=hs(cx,cy,sd+60),x=(cx+hs(cx,cy,sd+61))*22,y=(cy+hs(cx,cy,sd+62))*22;
  if(h>.18+.5*bF(x,y))continue;const b=hs(cx,cy,sd+63);g.globalAlpha=.25+b*.55;g.fillStyle=b<.08?'#9fc8ff':b<.16?'#ffd8a0':b<.2?'#ffb0b0':'#ffffff';const z=b>.85?1.8:1.1;g.fillRect(x,y,z,z)}
 g.globalAlpha=1;
 // stelle brillanti (come prima)
 for(let cy=Math.floor(y0/48);cy<y1/48;cy++)for(let cx=Math.floor(x0/48);cx<x1/48;cx++){const h=hs(cx,cy,sd);if(h>.42)continue;const x=(cx+hs(cx,cy,sd+1))*48,y=(cy+hs(cx,cy,sd+2))*48,s=.5+h*h*9,
  c=h<.05?'#9fc8ff':h<.1?'#ffe0a0':'#ffffff';xc(g,x,y,s,c);if(h<.03){g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;g.beginPath();g.moveTo(x-8,y);g.lineTo(x+8,y);g.moveTo(x,y-8);g.lineTo(x,y+8);g.stroke()}}
 // 5) dettagli lontani
 if(S)for(const d of S.it){const e=d.k=='ast'?d.r+d.w:d.k=='comet'?d.L+60:d.k=='fleet'?d.sz*12:d.k=='planet'?d.r*2.3:d.k=='bstar'?d.r*3.2:d.r*1.3;if(!hit(d.x,d.y,e))continue;
  if(d.k=='gal')xGalaxy(g,d);else if(d.k=='clu')xCluster(g,d);else if(d.k=='bstar')xBrightStar(g,d);else if(d.k=='ast')xAsteroids(g,d,x0,y0,x1,y1);
  else if(d.k=='moon')xMoon(g,d);else if(d.k=='comet')xComet(g,d);else if(d.k=='fleet')xFleet(g,d);else if(d.k=='planet')xPlanet(g,d)}
 // 6) pianeta grande (dove il vuoto è ampio)
 for(const d of M.vdec){if(d.k!='planet'||!hit(d.x,d.y,d.r*2.3))continue;xPlanet(g,d)}
 // 7) scie dei motori
 for(const p of M.plumes||[]){if(p.x<x0-900||p.x>x1+900||p.y<y0-900||p.y>y1+900)continue;g.save();g.translate(p.x,p.y);g.rotate(p.a);const gr=g.createLinearGradient(0,0,700,0);gr.addColorStop(0,'rgba(140,230,255,.75)');gr.addColorStop(.25,'rgba(80,160,255,.35)');gr.addColorStop(1,'rgba(40,80,255,0)');
  g.fillStyle=gr;g.beginPath();g.moveTo(0,-p.w/2);g.lineTo(700,-p.w*.15);g.lineTo(700,p.w*.15);g.lineTo(0,p.w/2);g.closePath();g.fill();xGlow(g,0,0,p.w*.9,'#bff4ff',.6);g.restore()}}
// anello di un pianeta: metà posteriore (back=true, angoli π..2π: sta dietro il disco) o anteriore · fasce con la divisione scura in mezzo
function xRing(g,d,back){const r=d.r,tl=d.tl!=null?d.tl:-.35,a0=back?Math.PI:0,a1=back?TAU:Math.PI,k=back?.75:1,
  bands=[[1.95,.05,'rgba(200,185,150,'+(.30*k)+')'],[1.78,.13,'rgba(235,218,180,'+(.55*k)+')'],[1.58,.08,'rgba(210,190,150,'+(.42*k)+')'],[1.42,.05,'rgba(180,165,140,'+(.25*k)+')']];
 g.save();for(const[rx,w,c]of bands){g.strokeStyle=c;g.lineWidth=r*w;g.beginPath();g.ellipse(d.x,d.y,r*rx,r*rx*.24,tl,a0,a1);g.stroke()}g.restore()}
// pianeta: atmosfera, metà posteriore dell'anello, disco a fasce con tempesta, terminatore, bordo illuminato, ombra dell'anello, metà anteriore
function xPlanet(g,d){const r=d.r,x=d.x,y=d.y,s=d.s||((x*7+y*13)|0),tl=d.tl!=null?d.tl:-.35;
 xGlow(g,x,y,r*1.35,d.c,.28);
 if(d.ring)xRing(g,d,true);
 const gr=g.createRadialGradient(x-r*.4,y-r*.4,r*.1,x,y,r);gr.addColorStop(0,xmix(d.c,'#ffffff',.4));gr.addColorStop(.6,d.c);gr.addColorStop(1,xmix(d.c,'#000000',.85));
 g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
 g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();
 g.translate(x,y);g.rotate(tl*.6);
 for(let k=-5;k<=5;k++){const h=hs(k,s,5);g.fillStyle=h<.5?'rgba(0,0,0,'+(.06+h*.14)+')':'rgba(255,255,255,'+(.03+(h-.5)*.12)+')';g.beginPath();g.ellipse((hs(k,s,6)-.5)*r*.2,k*r*.19,r*1.2,r*(.04+hs(k,s,7)*.06),0,0,TAU);g.fill()}   // fasce
 if(hs(1,s,8)<.6){const sx=(hs(2,s,8)-.5)*r*.9,sy=(hs(3,s,8)-.5)*r*.8;g.fillStyle=xmix(d.c,'#ffffff',.3);g.globalAlpha=.55;g.beginPath();g.ellipse(sx,sy,r*.16,r*.08,0,0,TAU);g.fill();
  g.globalAlpha=.4;g.fillStyle=xmix(d.c,'#000000',.4);g.beginPath();g.ellipse(sx,sy,r*.09,r*.04,0,0,TAU);g.fill();g.globalAlpha=1}   // tempesta
 g.rotate(-tl*.6);
 const sh=g.createRadialGradient(-r*.45,-r*.45,r*.2,-r*.2,-r*.2,r*1.55);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(.55,'rgba(0,0,0,.15)');sh.addColorStop(1,'rgba(0,0,0,.82)');g.fillStyle=sh;g.fillRect(-r,-r,2*r,2*r);   // terminatore
 if(d.ring){g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=r*.07;g.beginPath();g.ellipse(r*.05,r*.12,r*1.7,r*1.7*.24,tl,0,Math.PI);g.stroke()}   // ombra dell'anello sul disco
 g.restore();
 g.save();g.strokeStyle=xmix(d.c,'#ffffff',.6);g.globalAlpha=.18;g.lineWidth=Math.max(1,r*.018);g.beginPath();g.arc(x,y,r-r*.012,Math.PI*1.05,Math.PI*1.65);g.stroke();g.restore();   // bordo illuminato
 if(d.ring)xRing(g,d,false)}
// galassia a spirale lontana, vista di sbieco
function xGalaxy(g,d){g.save();g.translate(d.x,d.y);g.rotate(d.a);g.scale(1,d.tl);
 xGlow(g,0,0,d.r,d.c,.28);g.globalCompositeOperation='lighter';
 for(let arm=0;arm<d.arms;arm++)for(let i=0;i<110;i++){const t=i/110,an=arm*TAU/d.arms+t*4.3,rd=d.r*(.1+t*.9),j=(hs(i,arm,d.s)-.5)*d.r*.14,
   px=Math.cos(an)*rd+Math.cos(an+1.57)*j,py=Math.sin(an)*rd+Math.sin(an+1.57)*j;g.globalAlpha=.4*(1-t*.75);g.fillStyle=hs(i,arm,d.s+1)<.2?'#ffd0e8':d.c;g.beginPath();g.arc(px,py,.8+(1-t)*2.6*hs(i,arm,d.s+2),0,TAU);g.fill();
   if(i%8==0){g.globalAlpha=.035*(1-t);g.beginPath();g.arc(px,py,d.r*.22*(1-t*.4),0,TAU);g.fill()}}   // braccia: stelle e velo
 g.globalAlpha=1;xGlow(g,0,0,d.r*.32,'#fff2d0',.75);xGlow(g,0,0,d.r*.1,'#ffffff',.9);g.restore()}
// ammasso globulare: alone e tante stelle fitte al centro
function xCluster(g,d){xGlow(g,d.x,d.y,d.r,d.c,.22);g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<90;i++){const a=hs(i,1,d.s)*TAU,q=Math.pow(hs(i,2,d.s),1.9)*d.r,b=hs(i,3,d.s);g.globalAlpha=.4+b*.6;g.fillStyle=b<.15?'#ffd8a0':b<.3?'#a8d0ff':'#ffffff';g.fillRect(d.x+Math.cos(a)*q,d.y+Math.sin(a)*q,b>.9?2.4:1.4,b>.9?2.4:1.4)}
 g.restore();xGlow(g,d.x,d.y,d.r*.25,'#ffffff',.35)}
// stella brillante vicina: alone, nucleo e raggi di diffrazione
function xBrightStar(g,d){const r=d.r;xGlow(g,d.x,d.y,r*1.6,d.c,.35);xGlow(g,d.x,d.y,r*.45,'#ffffff',.85);
 g.save();g.translate(d.x,d.y);g.rotate(hs(1,d.s,3)*.6);g.globalCompositeOperation='lighter';
 for(let k=0;k<4;k++){const L=r*(k%2?2.4:3.1),gr=g.createLinearGradient(0,0,L,0);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.save();g.rotate(k*Math.PI/2);g.fillStyle=gr;g.beginPath();g.moveTo(0,-2.2);g.lineTo(L,0);g.lineTo(0,2.2);g.closePath();g.fill();g.restore()}
 g.globalAlpha=.4;for(let k=0;k<4;k++){const L=r*1.1,gr=g.createLinearGradient(0,0,L,0);gr.addColorStop(0,d.c);gr.addColorStop(1,'rgba(0,0,0,0)');g.save();g.rotate(Math.PI/4+k*Math.PI/2);g.fillStyle=gr;g.fillRect(0,-1,L,2);g.restore()}
 g.restore();xc(g,d.x,d.y,3,'#ffffff')}
// cintura di asteroidi: rocce irregolari lungo un arco, lato illuminato in alto a sinistra
function xAsteroids(g,d,x0,y0,x1,y1){
 for(let i=0;i<d.n;i++){const a=d.a0+hs(i,1,d.s)*d.sp,q=d.r+(hs(i,2,d.s)-.5)*d.w,x=d.x+Math.cos(a)*q,y=d.y+Math.sin(a)*q,z=4+Math.pow(hs(i,3,d.s),2.2)*22;
  if(x+z<x0||x-z>x1||y+z<y0||y-z>y1)continue;const nv=7,rot=hs(i,4,d.s)*TAU;
  const poly=(dx,dy,k)=>{g.beginPath();for(let v=0;v<nv;v++){const t=rot+v*TAU/nv,e=z*k*(.7+hs(i,10+v,d.s)*.45);v?g.lineTo(x+dx+Math.cos(t)*e,y+dy+Math.sin(t)*e):g.moveTo(x+dx+Math.cos(t)*e,y+dy+Math.sin(t)*e)}g.closePath()};
  poly(0,0,1);g.fillStyle=hs(i,5,d.s)<.3?'#3a332c':'#2c2e33';g.fill();poly(-z*.18,-z*.18,.62);g.fillStyle='rgba(190,185,170,.28)';g.fill();
  if(z>12){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(x+z*.2,y+z*.15,z*.2,0,TAU);g.fill()}}
 for(let i=0;i<d.n*3;i++){const a=d.a0+hs(i,6,d.s)*d.sp,q=d.r+(hs(i,7,d.s)-.5)*d.w*1.3,x=d.x+Math.cos(a)*q,y=d.y+Math.sin(a)*q;if(x<x0||x>x1||y<y0||y>y1)continue;g.fillStyle='rgba(150,145,135,.5)';g.fillRect(x,y,1.6,1.6)}}   // polvere e sassolini
// luna rocciosa con crateri e terminatore
function xMoon(g,d){const r=d.r,x=d.x,y=d.y;xGlow(g,x,y,r*1.15,'#ffffff',.06);
 const gr=g.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);gr.addColorStop(0,xmix(d.c,'#ffffff',.35));gr.addColorStop(1,xmix(d.c,'#000000',.5));g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
 g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();
 for(let i=0;i<14;i++){const a=hs(i,1,d.s)*TAU,q=Math.sqrt(hs(i,2,d.s))*r*.9,cx=x+Math.cos(a)*q,cy=y+Math.sin(a)*q,cr=r*(.05+Math.pow(hs(i,3,d.s),2)*.22);
  g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.arc(cx,cy,cr,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=Math.max(1,cr*.18);g.beginPath();g.arc(cx,cy,cr,Math.PI*.9,Math.PI*1.8);g.stroke()}
 const sh=g.createRadialGradient(x-r*.5,y-r*.5,r*.3,x-r*.2,y-r*.2,r*1.6);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(.6,'rgba(0,0,0,.2)');sh.addColorStop(1,'rgba(0,0,0,.85)');g.fillStyle=sh;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
// cometa: chioma, coda di polvere curva e coda di ioni dritta e azzurra
function xComet(g,d){g.save();g.translate(d.x,d.y);g.rotate(d.a);g.globalCompositeOperation='lighter';
 let gr=g.createLinearGradient(0,0,d.L,0);gr.addColorStop(0,'rgba(255,245,220,.55)');gr.addColorStop(1,'rgba(255,245,220,0)');g.fillStyle=gr;
 g.beginPath();g.moveTo(0,-d.r);g.quadraticCurveTo(d.L*.5,-d.r*1.5,d.L,-d.L*.18);g.lineTo(d.L,d.L*.06);g.quadraticCurveTo(d.L*.5,d.r*2,0,d.r);g.closePath();g.fill();
 gr=g.createLinearGradient(0,0,d.L*.9,0);gr.addColorStop(0,'rgba(120,200,255,.6)');gr.addColorStop(1,'rgba(120,200,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-d.r*.4);g.lineTo(d.L*.9,-d.r*.8);g.lineTo(d.L*.9,d.r*.8);g.lineTo(0,d.r*.4);g.closePath();g.fill();
 g.restore();xGlow(g,d.x,d.y,d.r*4,d.c,.5);xc(g,d.x,d.y,d.r*.45,'#ffffff')}
// flotta lontana: piccole navi in formazione con le scie dei motori
function xFleet(g,d){g.save();g.translate(d.x,d.y);g.rotate(d.a);
 for(let i=0;i<d.n;i++){const row=Math.ceil(i/2),side=i%2?1:-1,px=-row*d.sz*2.2+(hs(i,1,d.s)-.5)*d.sz*.6,py=(i?side*row*d.sz*1.6:0)+(hs(i,2,d.s)-.5)*d.sz*.4,z=d.sz*(i?.7+hs(i,3,d.s)*.3:1.1);
  const gr=g.createLinearGradient(px-z*.5,0,px-z*5,0);gr.addColorStop(0,d.c);gr.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=.55;g.fillStyle=gr;g.fillRect(px-z*5,py-z*.12,z*4.5,z*.24);g.globalAlpha=1;   // scia
  g.fillStyle='#5a6270';g.beginPath();g.moveTo(px+z,py);g.lineTo(px-z*.6,py-z*.45);g.lineTo(px-z*.4,py);g.lineTo(px-z*.6,py+z*.45);g.closePath();g.fill();
  g.fillStyle='rgba(200,215,230,.45)';g.beginPath();g.moveTo(px+z,py);g.lineTo(px-z*.6,py-z*.45);g.lineTo(px-z*.3,py);g.closePath();g.fill();xc(g,px-z*.45,py,z*.16,d.c)}
 g.restore()}

// ===================================================================================================
// CITTÀ sotto la megastruttura: quartieri con griglie ruotate e isolati di misura diversa, confini di Voronoi (strade storte e piazzette),
// stili diversi (grattacieli, case, capannoni, parchi, città vecchia), canale, piazze tonde, superstrade sopraelevate con il traffico.
// L'asfalto è lo sfondo: le strade sono gli spazi fra gli isolati. Tutto dai dati di M.vcity e da hs: blocchi senza cuciture.
// ===================================================================================================
const CTY_NEON=['#5cf2ff','#ff5a9a','#ffd23f','#7dff8a','#b07aff','#ff8a3a'];
// segnaletica luminosa bianca (come le strade degli esterni, pRoads in AGbake.js): alone tenue + linea + anima, sul percorso già tracciato
function xRoadGlow(g,w,dash){if(dash)g.setLineDash(dash);
 g.strokeStyle='rgba(225,235,255,.06)';g.lineWidth=w*5;g.stroke();g.strokeStyle='rgba(225,235,255,.12)';g.lineWidth=w*2.6;g.stroke();
 g.strokeStyle='#dfe4ea';g.lineWidth=w;g.stroke();g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=Math.max(.6,w*.4);g.stroke();if(dash)g.setLineDash([])}
function xCityPaint(g,x0,y0,x1,y1){const C=M.vcity,D=C.ds,sd=M.seed+50;g.save();
 xr(g,x0,y0,CH,CH,'#1a202b');ovl(g,2,5,.2,'overlay',x0,y0);   // asfalto: più chiaro degli isolati, così le strade si vedono
 for(const d of M.vdec||[])if(d.k=='cglow'&&d.x+d.r>x0&&d.x-d.r<x1&&d.y+d.r>y0&&d.y-d.r<y1)xGlow(g,d.x,d.y,d.r,d.c,d.a*.8);
 // margine dal confine del quartiere: distanza dal bisettore più vicino (-1 se il punto appartiene a un altro quartiere)
 const own=(px,py,i)=>{const a=D[i],da=(px-a.x)**2+(py-a.y)**2;let m=1e9;for(let j=0;j<D.length;j++){if(j===i)continue;const b=D[j],db=(px-b.x)**2+(py-b.y)**2;if(db<da)return -1;const c=(db-da)/(2*Math.hypot(b.x-a.x,b.y-a.y));if(c<m)m=c}return m};
 const M2=420;
 for(let i=0;i<D.length;i++){const d=D[i],ca=d.c,sa=d.sn;
  // il riquadro del blocco (con margine) nelle coordinate del quartiere
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[px,py]of[[x0-M2,y0-M2],[x1+M2,y0-M2],[x1+M2,y1+M2],[x0-M2,y1+M2]]){const u=(px-d.x)*ca+(py-d.y)*sa,v=-(px-d.x)*sa+(py-d.y)*ca;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
  const i0=Math.floor((u0+d.ox)/d.Su),i1=Math.floor((u1+d.ox)/d.Su),j0=Math.floor((v0+d.oy)/d.Sv),j1=Math.floor((v1+d.oy)/d.Sv);
  for(let bj=j0;bj<=j1;bj++)for(let bi=i0;bi<=i1;bi++){const H=k=>hs(bi,bj,d.s*31+k);
   // isolati uniti o divisi da un vicolo: misure diverse anche nello stesso quartiere
   let uc=(bi+.5)*d.Su-d.ox,vc=(bj+.5)*d.Sv-d.oy,bw=d.Su-d.rw,bh=d.Sv-d.rw;
   if(d.st=='old'){const l=H(90)*14,r=H(91)*14,t=H(92)*14,b=H(93)*14;bw-=l+r;bh-=t+b;uc+=(l-r)/2;vc+=(t-b)/2}   // città vecchia: vie di larghezza irregolare
   const wx=d.x+uc*ca-vc*sa,wy=d.y+uc*sa+vc*ca;if(wx<x0-M2||wx>x1+M2||wy<y0-M2||wy>y1+M2)continue;
   const cl=own(wx,wy,i);if(cl<0)continue;
   const hd=Math.hypot(bw,bh)/2;let k=1;if(cl<hd+14){k=(cl-14)/hd;if(k<.25)continue}   // vicino al confine: isolato più piccolo (o niente: strada storta, piazzetta)
   bw*=k;bh*=k;if(bw<20||bh<20)continue;const hk=hd*k;
   if(C.pz.some(p=>Math.hypot(wx-p.x,wy-p.y)<p.r+34+hk*.7))continue;   // piazza tonda: niente isolati sotto
   if(C.cn.some(q=>wx>q.bb[0]-q.w-hk&&wx<q.bb[2]+q.w+hk&&wy>q.bb[1]-q.w-hk&&wy<q.bb[3]+q.w+hk&&segNear(q.pts,wx,wy)[0]<q.w/2+16+hk*.7))continue;   // canale: lungo gli argini resta la banchina
   if(wx+hd+50<x0||wx-hd-50>x1||wy+hd+50<y0||wy-hd-50>y1)continue;
   g.save();g.translate(wx,wy);g.rotate(d.a+(d.st=='old'?(H(94)-.5)*.12:0));
   {const w2=bw/2,h2=bh/2,rw=d.rw;
    xr(g,-w2-4,-h2-4,bw+8,bh+8,'#2a3242');   // marciapiede che sporge sulla strada: bordo della carreggiata ben visibile
    if(rw>=20&&k>.95&&typeof xRoadGlow==='function'){const e=rw/2;g.lineCap='butt';   // mezzeria della strada a destra e in basso (le altre due le disegnano gli isolati vicini)
     g.beginPath();g.moveTo(-w2-e,h2+e);g.lineTo(w2+e,h2+e);g.moveTo(w2+e,-h2-e);g.lineTo(w2+e,h2+e);xRoadGlow(g,1.4,[14,14])}}
   const sx=7*ca+9*sa,sy=-7*sa+9*ca;   // ombra verso il basso a destra del mondo, nelle coordinate del quartiere
   xCityBlock(g,d.st,bw,bh,H,sx,sy,d.st=='down'||d.st=='ind'||d.st=='old'||d.st=='res'?k>.8:false);
   g.restore()}}
 // canale: acqua scura con argini, riflessi delle luci e qualche ponte
 for(const q of C.cn){if(q.bb[0]-q.w>x1||q.bb[2]+q.w<x0||q.bb[1]-q.w>y1||q.bb[3]+q.w<y0)continue;g.lineCap='round';g.lineJoin='round';pline(g,q.pts);
  g.strokeStyle='#1a2130';g.lineWidth=q.w+26;g.stroke();g.strokeStyle='#05141e';g.lineWidth=q.w;g.stroke();g.strokeStyle='#071c2a';g.lineWidth=q.w*.5;g.stroke();   // niente tratteggio al centro del canale
  for(let n=2;n<q.pts.length-2;n+=4){const a=q.pts[n],b=q.pts[n+1],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(x<x0-200||x>x1+200||y<y0-200||y>y1+200)continue;
   if(hs(n,q.s,1)<.45){const an=Math.atan2(b[1]-a[1],b[0]-a[0]);g.save();g.translate(x,y);g.rotate(an);xr(g,-12,-q.w/2-16,24,q.w+32,'#232c3c');xr(g,-12,-q.w/2-16,2,q.w+32,'rgba(255,220,140,.35)');xr(g,10,-q.w/2-16,2,q.w+32,'rgba(255,220,140,.35)');g.restore()}   // ponte
   else for(let k=0;k<3;k++){const c=CTY_NEON[(n+k)%CTY_NEON.length];g.globalAlpha=.25;xr(g,x+(hs(n,k,q.s)-.5)*q.w*.6,y+(hs(k,n,q.s)-.5)*q.w*.6,2,10,c);g.globalAlpha=1}}}   // riflessi
 // piazze tonde: anello stradale, raggi, prato o selciato, edificio rotondo al centro
 for(const p of C.pz){if(p.x+p.r*1.4<x0||p.x-p.r*1.4>x1||p.y+p.r*1.4<y0||p.y-p.r*1.4>y1)continue;const r=p.r;
  xc(g,p.x,p.y,r+30,'#1a202b');g.strokeStyle='#1a202b';g.lineWidth=34;for(let k=0;k<p.n;k++){const a=k*TAU/p.n+hs(k,p.s,1)*.2;g.beginPath();g.moveTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r);g.lineTo(p.x+Math.cos(a)*(r+110),p.y+Math.sin(a)*(r+110));g.stroke()}
  g.beginPath();g.arc(p.x,p.y,r+14,0,TAU);xRoadGlow(g,1.6,[16,14]);   // anello: tratteggio bianco luminoso
  xc(g,p.x,p.y,r,hs(1,p.s,2)<.5?'#14301e':'#1a2232');g.strokeStyle='rgba(160,190,220,.18)';g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,r,0,TAU);g.stroke();
  for(let k=0;k<p.n;k++){const a=k*TAU/p.n;g.strokeStyle='rgba(200,210,220,.12)';g.lineWidth=8;g.beginPath();g.moveTo(p.x+Math.cos(a)*r*.35,p.y+Math.sin(a)*r*.35);g.lineTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r);g.stroke()}
  for(let k=0;k<18;k++){const a=hs(k,p.s,3)*TAU,q=r*(.45+hs(k,p.s,4)*.45);xc(g,p.x+Math.cos(a)*q,p.y+Math.sin(a)*q,5+hs(k,p.s,5)*5,'#1d3d24')}
  xc(g,p.x+8,p.y+10,r*.3,'rgba(0,0,0,.45)');xc(g,p.x,p.y,r*.3,'#1b2538');xc(g,p.x,p.y,r*.22,'#22304a');const nc=CTY_NEON[p.s%CTY_NEON.length];
  g.strokeStyle=nc;g.globalAlpha=.6;g.lineWidth=2.5;g.beginPath();g.arc(p.x,p.y,r*.26,0,TAU);g.stroke();g.globalAlpha=1;xGlow(g,p.x,p.y,r*.5,nc,.18);xc(g,p.x,p.y,3,'#ff4a4a')}
 // superstrade sopraelevate: ombra, impalcato, bordi, mezzeria e fiumi di fari
 for(const q of C.hw){if(q.bb[0]-q.w-40>x1||q.bb[2]+q.w+40<x0||q.bb[1]-q.w-40>y1||q.bb[3]+q.w+40<y0)continue;g.lineCap='butt';g.lineJoin='round';
  g.save();g.translate(14,18);pline(g,q.pts);g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=q.w+8;g.stroke();g.restore();
  pline(g,q.pts);g.strokeStyle='#2a3242';g.lineWidth=q.w+8;g.stroke();g.strokeStyle='#141a26';g.lineWidth=q.w;g.stroke();
  xRoadGlow(g,1.8,[20,18]);   // mezzeria: tratteggio bianco luminoso (il percorso è quello appena tracciato per l'impalcato)
  for(let n=0;n<q.pts.length-1;n++){const a=q.pts[n],b=q.pts[n+1];if(Math.max(a[0],b[0])<x0-60||Math.min(a[0],b[0])>x1+60||Math.max(a[1],b[1])<y0-60||Math.min(a[1],b[1])>y1+60)continue;
   const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L,nx=-uy,ny=ux,nc=Math.max(2,L/26|0);
   for(let k=0;k<nc;k++){if(hs(n,k,q.s)>.55)continue;const t=(k+hs(k,n,q.s))/nc,lane=(hs(n,k,q.s+1)<.5?-1:1),off=lane*q.w*(.18+hs(k,n,q.s+2)*.18),x=a[0]+(b[0]-a[0])*t+nx*off,y=a[1]+(b[1]-a[1])*t+ny*off;
    g.fillStyle=lane<0?'#fff1c4':'#ff4040';g.globalAlpha=.85;g.fillRect(x-1.5,y-1.5,3,3);g.globalAlpha=.25;g.fillRect(x-ux*lane*7-1,y-uy*lane*7-1,2,2)}}   // fari bianchi da una parte, luci rosse dall'altra
  g.globalAlpha=1}
 for(const d of M.vdec||[]){if(d.k!='cloud'||d.x+d.r<x0||d.x-d.r>x1||d.y+d.r<y0||d.y-d.r>y1)continue;xGlow(g,d.x,d.y,d.r,d.c||'#8aa0c0',d.a)}
 g.restore()}
// un isolato (disegnato attorno a 0,0 nelle coordinate del quartiere): st = stile, H = hash dell'isolato, (sx,sy) = direzione dell'ombra, cars = fari nelle strade attorno
function xCityBlock(g,st,bw,bh,H,sx,sy,cars){const w2=bw/2,h2=bh/2,wins=(x,y,w,h,n,b)=>{for(let k=0;k<n;k++){const wx=x+3+H(b+k)*(w-6),wy=y+3+H(b+k+40)*(h-6);xr(g,wx,wy,2.4,2.4,H(b+k+80)<.6?'#ffd27a':H(b+k+80)<.85?'#7fd8ff':'#ff9ac8')}};
 if(cars){for(let s=0;s<4;s++){const n=1+(H(200+s)*3|0);for(let k=0;k<n;k++){const t=H(210+s*5+k)-.5,c=H(230+s*5+k)<.5?'#fff1c4':'#ff4040';g.globalAlpha=.7;
   if(s<2)xr(g,t*bw,(s?h2+7:-h2-9),2.5,2.5,c);else xr(g,(s==3?w2+7:-w2-9),t*bh,2.5,2.5,c)}}g.globalAlpha=1}   // traffico nelle strade attorno
 if(st=='park'){xr(g,-w2,-h2,bw,bh,'#11261a');g.strokeStyle='rgba(200,190,150,.18)';g.lineWidth=5;g.beginPath();g.moveTo(-w2,(H(1)-.5)*bh);g.quadraticCurveTo((H(2)-.5)*bw,(H(3)-.5)*bh,w2,(H(4)-.5)*bh);g.stroke();
  if(H(5)<.5){g.fillStyle='#062030';g.beginPath();g.ellipse((H(6)-.5)*bw*.4,(H(7)-.5)*bh*.4,bw*.18,bh*.13,H(8)*3,0,TAU);g.fill();g.strokeStyle='rgba(120,200,255,.2)';g.lineWidth=1.5;g.stroke()}
  for(let k=0;k<26;k++){const x=(H(20+k)-.5)*bw*.9,y=(H(60+k)-.5)*bh*.9,r=6+H(100+k)*9;xc(g,x+3,y+4,r,'rgba(0,0,0,.3)');xc(g,x,y,r,'#17361f');xc(g,x-r*.25,y-r*.25,r*.5,'#24502c')}
  for(let k=0;k<4;k++)xc(g,(H(140+k)-.5)*bw*.8,(H(150+k)-.5)*bh*.8,2,'#ffe6a0');return}
 xr(g,-w2,-h2,bw,bh,st=='ind'?'#12161e':'#121a28');g.strokeStyle='rgba(140,170,210,.1)';g.lineWidth=1;g.strokeRect(-w2+.5,-h2+.5,bw-1,bh-1);   // marciapiede
 const bld=(x,y,w,h,tone,lift,acc)=>{xr(g,x+sx*lift,y+sy*lift,w,h,'rgba(0,0,0,.42)');xr(g,x,y,w,h,tone);g.strokeStyle='rgba(150,185,225,.16)';g.lineWidth=1.2;g.strokeRect(x+.5,y+.5,w-1,h-1);if(acc){g.strokeStyle=acc;g.globalAlpha=.5;g.lineWidth=2;g.strokeRect(x+3,y+3,w-6,h-6);g.globalAlpha=1}};
 if(st=='down'){const n=1+(H(1)*3|0);
  for(let i=0;i<n;i++){const w=bw*(.32+H(10+i)*.5),h=bh*(.32+H(20+i)*.5),x=-w2+4+(bw-w-8)*H(30+i),y=-h2+4+(bh-h-8)*H(40+i),tp=H(50+i),tone=['#162036','#1b2740','#121b2e','#20304a'][i%4],acc=H(55+i)<.5?CTY_NEON[(H(57+i)*6|0)]:null,lift=1.6+H(58+i)*1.4;
   if(tp<.22&&Math.min(w,h)>50){const r=Math.min(w,h)/2;xc(g,x+r+sx*lift,y+r+sy*lift,r,'rgba(0,0,0,.42)');xc(g,x+r,y+r,r,tone);xc(g,x+r,y+r,r*.72,xmix(tone,'#ffffff',.06));if(acc){g.strokeStyle=acc;g.globalAlpha=.55;g.lineWidth=2;g.beginPath();g.arc(x+r,y+r,r*.86,0,TAU);g.stroke();g.globalAlpha=1}
    for(let k=0;k<10;k++){const a=H(300+i*10+k)*TAU,q=r*(.3+H(320+i*10+k)*.6);xr(g,x+r+Math.cos(a)*q,y+r+Math.sin(a)*q,2.4,2.4,'#ffd27a')}xc(g,x+r,y+r,2.5,'#ff4a4a')}   // torre rotonda
   else if(tp<.5){bld(x,y,w,h,tone,lift,acc);bld(x+w*.15,y+h*.15,w*.7,h*.7,xmix(tone,'#ffffff',.06),.5,null);bld(x+w*.3,y+h*.3,w*.4,h*.4,xmix(tone,'#ffffff',.12),.4,null);wins(x,y,w,h,10,400+i*20)}   // a gradoni
   else if(tp<.68){bld(x,y,w,h*.45,tone,lift,acc);bld(x,y,w*.45,h,tone,lift,null);wins(x,y,w,h*.45,6,500+i*20);wins(x,y,w*.45,h,6,520+i*20)}   // a L
   else{bld(x,y,w,h,tone,lift,acc);wins(x,y,w,h,12,600+i*20);
    if(Math.min(w,h)>60&&H(70+i)<.35){const cx=x+w/2,cy=y+h/2,r=Math.min(w,h)*.22;g.strokeStyle='rgba(255,210,63,.45)';g.lineWidth=1.8;g.beginPath();g.arc(cx,cy,r,0,TAU);g.stroke();g.fillStyle='rgba(255,210,63,.45)';g.font='bold '+(r*1.1|0)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('H',cx,cy)}   // eliporto
    else if(H(75+i)<.5){xr(g,x+w*.6,y+h*.15,w*.25,h*.2,'#2a3550');xr(g,x+w*.12,y+h*.6,w*.2,h*.25,'#2a3550')}}   // macchinari sul tetto
   if(H(80+i)<.35)xc(g,x+w*.85,y+h*.15,2,'#ff3030')}}   // luce dell'antenna
 else if(st=='res'){const nx=2+(H(1)*3|0),ny=2+(H(2)*2|0),lw=bw/nx,lh=bh/ny,court=H(3)<.5;
  for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){if(court&&a>0&&a<nx-1&&b>0&&b<ny-1){xr(g,-w2+a*lw+3,-h2+b*lh+3,lw-6,lh-6,'#14281c');continue}   // cortile interno
   const q=a*7+b,x=-w2+a*lw+3,y=-h2+b*lh+3,w=lw-6-H(10+q)*lw*.25,h=lh-6-H(20+q)*lh*.25;
   if(H(30+q)<.14){xc(g,x+w/2,y+h/2,Math.min(w,h)*.35,'#1a3a22');continue}   // giardino
   const tone=['#2a2230','#22283a','#2e2a26','#1e2a2e'][(H(40+q)*4|0)];bld(x,y,w,h,tone,.9,null);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.beginPath();if(w>h){g.moveTo(x,y+h/2);g.lineTo(x+w,y+h/2)}else{g.moveTo(x+w/2,y);g.lineTo(x+w/2,y+h)}g.stroke();   // colmo del tetto
   if(H(50+q)<.55)xr(g,x+H(60+q)*(w-4),y+H(70+q)*(h-4),2.2,2.2,'#ffcf7a')}}
 else if(st=='ind'){const w=bw*(.55+H(1)*.35),h=bh*(.5+H(2)*.4),x=-w2+5+(bw-w-10)*H(3),y=-h2+5+(bh-h-10)*H(4);
  bld(x,y,w,h,'#1e242e',1.2,null);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.5;for(let k=1;k<6;k++){g.beginPath();if(w>h){g.moveTo(x+k*w/6,y);g.lineTo(x+k*w/6,y+h)}else{g.moveTo(x,y+k*h/6);g.lineTo(x+w,y+k*h/6)}g.stroke()}   // nervature del tetto
  g.strokeStyle='rgba(255,210,63,.3)';g.lineWidth=3;g.setLineDash([8,8]);g.strokeRect(x-4,y-4,w+8,h+8);g.setLineDash([]);
  const nt=H(5)*4|0;for(let k=0;k<nt;k++){const r=10+H(10+k)*16,tx=-w2+r+4+H(20+k)*(bw-2*r-8),ty=-h2+r+4+H(30+k)*(bh-2*r-8);if(tx+r>x&&tx-r<x+w&&ty+r>y&&ty-r<y+h)continue;
   xc(g,tx+sx,ty+sy,r,'rgba(0,0,0,.4)');xc(g,tx,ty,r,'#3a4250');g.strokeStyle='rgba(255,255,255,.15)';g.lineWidth=1.2;g.beginPath();g.arc(tx,ty,r*.65,0,TAU);g.stroke()}   // cisterne
  if(H(6)<.5){g.strokeStyle='#3a3020';g.lineWidth=4;g.beginPath();g.moveTo(-w2+4,h2-10);g.lineTo(w2-4,h2-10);g.stroke()}   // tubazione
  for(let k=0;k<3;k++)xc(g,-w2+H(40+k)*bw,-h2+H(50+k)*bh,2,'#ff9a3a')}
 else{const n=4+(H(1)*6|0);   // città vecchia: tanti edifici piccoli, un po' storti, tetti caldi
  for(let i=0;i<n;i++){const w=bw*(.22+H(10+i)*.32),h=bh*(.22+H(20+i)*.32),x=-w2+2+(bw-w-4)*H(30+i),y=-h2+2+(bh-h-4)*H(40+i);
   g.save();g.translate(x+w/2,y+h/2);g.rotate((H(50+i)-.5)*.18);bld(-w/2,-h/2,w,h,['#3a2a24','#2e2a2a','#3a3026','#2a2630'][i%4],.8,null);g.restore();
   if(H(60+i)<.6)xr(g,x+H(70+i)*w,y+H(80+i)*h,2.2,2.2,'#ffc46a')}}}

// ===================================================================================================
// INTERNI A TEMA (GTH 9..13): muri di roccia, portale, finestra sul mare e i vuoti attorno (montagna, roccia di miniera, mare, abissi, orbita)
// Tutto dalle coordinate del mondo (hs) e dai dati del seed: i blocchi da CH px combaciano senza cuciture.
// ===================================================================================================
// muro interno della miniera: un setto di roccia dal profilo irregolare (abbattibile come gli altri)
function xDrawRockWall(o,f,lod,C){const c=ctx,hw=o.w/2,hh=o.h/2,sd=o.sd|0,n=Math.max(3,Math.round(o.w/22)),P=[];c.save();c.translate(o.x,o.y);c.rotate(o.a);
 for(let i=0;i<=n;i++){const x=-hw+i*o.w/n;P.push([x,-hh-2-hs(i,sd,1)*9])}
 for(let i=n;i>=0;i--){const x=-hw+i*o.w/n;P.push([x,hh+2+hs(i,sd,2)*9])}
 const poly=(dx,dy,k)=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0]*1+dx,p[1]*k+dy):c.moveTo(p[0]+dx,p[1]*k+dy));c.closePath()};
 poly(3,6,1);c.fillStyle='rgba(0,0,0,.32)';c.fill();poly(0,0,1);c.fillStyle=C[0];c.fill();poly(0,0,.72);c.fillStyle=C[1];c.fill();
 if(lod){c.fillStyle=C[2];for(let i=0;i<n;i++){const x=-hw+(i+.5)*o.w/n,y=(hs(i,sd,3)-.6)*hh;c.beginPath();c.ellipse(x,y,4+hs(i,sd,4)*6,2.5+hs(i,sd,5)*3,hs(i,sd,6)*3,0,TAU);c.fill()}
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1.2;c.beginPath();for(let i=1;i<n;i+=2){const x=-hw+i*o.w/n;c.moveTo(x,-hh);c.lineTo(x+(hs(i,sd,7)-.5)*10,hh)}c.stroke()}
 if(f<.95)crack(o,f,hw*.7,hh);c.restore()}
// finestra della plancia (nave in mare): stessa cornice della finestra sullo spazio, fuori il mare con le onde
function xSeaWin(g,f,P){const w=f.w,h=f.h,r=Math.min(w,h)*.16,s=f.s|0;
 xrr(g,-w/2-12,-h/2-12,w+24,h+24,r+10,'#0a0d12');xrr(g,-w/2-8,-h/2-8,w+16,h+16,r+7,P.metal[1]);xrr(g,-w/2-5,-h/2-5,w+10,h+10,r+5,P.metal[0]);xrr(g,-w/2-2,-h/2-2,w+4,h+4,r+2,'#05070b');
 g.save();g.beginPath();g.roundRect(-w/2,-h/2,w,h,r);g.clip();
 const deep=M.vk=='deep',bg=g.createLinearGradient(0,-h/2,0,h/2);bg.addColorStop(0,deep?'#062a3a':'#2a7aa8');bg.addColorStop(1,deep?'#010a10':'#0c3a5c');g.fillStyle=bg;g.fillRect(-w/2,-h/2,w,h);
 g.strokeStyle=deep?'rgba(150,220,255,.12)':'rgba(230,248,255,.35)';g.lineWidth=2;
 for(let i=0;i<26;i++){const x=(hs(i,s,1)-.5)*w,y=(hs(i,s,2)-.5)*h,l=10+hs(i,s,3)*26;g.beginPath();g.moveTo(x-l/2,y);g.quadraticCurveTo(x,y-5,x+l/2,y);g.stroke()}
 if(deep)for(let i=0;i<5;i++)xGlow(g,(hs(i,s,4)-.5)*w,(hs(i,s,5)-.5)*h,10+hs(i,s,6)*14,'#7ae8ff',.4);
 g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.moveTo(-w/2,-h/2);g.lineTo(-w/2+w*.3,-h/2);g.lineTo(-w/2+w*.1,h/2);g.lineTo(-w/2-w*.2,h/2);g.fill();   // riflesso del vetro
 g.restore()}
// sala del portale (base militare): anello con i chevron, orizzonte degli eventi azzurro, rampa di grigliato
XDS.sgate=function(g,f,P){const R=f.w/2,s=f.s|0,t=R*.2;
 g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-R*.36+6,R*.8+8,R*.72,R*1.15);   // rampa
 g.fillStyle='#3a3e44';g.fillRect(-R*.36,R*.8,R*.72,R*1.15);g.fillStyle=xPat(g,'grate','#5a5e64','#2a2e32');g.fillRect(-R*.32,R*.84,R*.64,R*1.08);
 g.fillStyle='#ffb000';for(const sx of[-1,1])for(let y=R*.84;y<R*1.92;y+=22){g.fillRect(sx*R*.36-(sx>0?8:0),y,8,11)}
 g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(6,8,R,0,TAU);g.fill();
 const ev=g.createRadialGradient(-R*.2,-R*.2,R*.05,0,0,R-t);ev.addColorStop(0,'#d8f4ff');ev.addColorStop(.35,'#7ac8ff');ev.addColorStop(.8,'#2a68c8');ev.addColorStop(1,'#123a8a');
 g.fillStyle=ev;g.beginPath();g.arc(0,0,R-t*.5,0,TAU);g.fill();
 g.strokeStyle='rgba(230,250,255,.35)';g.lineWidth=2;for(let k=1;k<5;k++){g.beginPath();g.arc((hs(k,s,1)-.5)*R*.2,(hs(k,s,2)-.5)*R*.2,(R-t)*k/5,0,TAU);g.stroke()}   // increspature
 g.strokeStyle='#1e2226';g.lineWidth=t+6;g.beginPath();g.arc(0,0,R-t/2,0,TAU);g.stroke();g.strokeStyle='#4e545c';g.lineWidth=t;g.stroke();
 g.strokeStyle='#6a7078';g.lineWidth=t*.45;g.beginPath();g.arc(0,0,R-t/2,0,TAU);g.stroke();
 g.strokeStyle='rgba(20,22,26,.8)';g.lineWidth=1.5;for(let k=0;k<39;k++){const a=k*TAU/39,r0=R-t*.72,r1=R-t*.28;g.beginPath();g.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);g.stroke()}   // simboli
 for(let k=0;k<9;k++){const a=-Math.PI/2+k*TAU/9,cx=Math.cos(a)*(R-t*.15),cy=Math.sin(a)*(R-t*.15);g.save();g.translate(cx,cy);g.rotate(a+Math.PI/2);
  xGlow(g,0,0,t*.9,'#ff7a2a',.5);g.fillStyle='#2a1a12';g.beginPath();g.moveTo(-t*.5,-t*.2);g.lineTo(t*.5,-t*.2);g.lineTo(0,t*.55);g.closePath();g.fill();
  g.fillStyle='#ff8a2a';g.beginPath();g.moveTo(-t*.36,-t*.12);g.lineTo(t*.36,-t*.12);g.lineTo(0,t*.4);g.closePath();g.fill();g.restore()}   // chevron
 g.strokeStyle='#ffb000';g.lineWidth=5;g.setLineDash([16,16]);g.beginPath();g.arc(0,0,R+22,0,TAU);g.stroke();g.setLineDash([])};
// --- montagna (base militare, k=0: granito grigio, fori di trivella, bulloni, colature d'acqua) e miniera (k=1: roccia bruna, strati, vene di minerale, cristalli)
function xRockVoid(g,x0,y0,x1,y1,k){const sd=M.seed+70+k*13,hit=(x,y,r)=>x+r>x0&&x-r<x1&&y+r>y0&&y-r<y1;
 xr(g,x0,y0,CH,CH,k?'#33271c':'#36383b');ovl(g,2,5,.32,'overlay',x0,y0);ovl(g,1,1.3,.16,'overlay',x0,y0);
 const TG=320;for(let cy=Math.floor((y0-420)/TG);cy<=Math.floor((y1+420)/TG);cy++)for(let cx=Math.floor((x0-420)/TG);cx<=Math.floor((x1+420)/TG);cx++){const h=hs(cx,cy,sd),x=(cx+hs(cx,cy,sd+1))*TG,y=(cy+hs(cx,cy,sd+2))*TG,r=150+h*260;
  if(hit(x,y,r))xGlow(g,x,y,r,h<.5?(k?'#1a120a':'#1c1d20'):(k?'#5a4632':'#56595e'),.45)}
 // strati: bande ondulate che attraversano il mondo
 const SB=k?190:300;for(let row=Math.floor((y0-140)/SB);row<=Math.floor((y1+140)/SB);row++){const ph=hs(row,1,sd+3)*TAU,am=30+hs(row,2,sd+3)*70,wd=k?8+hs(row,3,sd+3)*22:4+hs(row,3,sd+3)*8;
  g.strokeStyle=hs(row,4,sd+3)<.5?'rgba(0,0,0,.22)':(k?'rgba(150,110,70,.18)':'rgba(170,175,180,.12)');g.lineWidth=wd;g.beginPath();
  for(let x=x0-30;x<=x1+30;x+=24){const y=row*SB+Math.sin(x/(260+hs(row,5,sd+3)*200)+ph)*am+Math.sin(x/97+ph*2)*am*.2;x==x0-30?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}
 // crepe
 const CG=230;for(let cy=Math.floor((y0-200)/CG);cy<=Math.floor((y1+200)/CG);cy++)for(let cx=Math.floor((x0-200)/CG);cx<=Math.floor((x1+200)/CG);cx++){const H=q=>hs(cx,cy,sd+20+q);if(H(0)>.55)continue;
  let x=(cx+H(1))*CG,y=(cy+H(2))*CG,a=H(3)*TAU;g.strokeStyle='rgba(0,0,0,.42)';g.lineWidth=1.5+H(4)*2;g.beginPath();g.moveTo(x,y);
  for(let q=0;q<6;q++){a+=(H(10+q)-.5)*1.2;x+=Math.cos(a)*(20+H(20+q)*30);y+=Math.sin(a)*(20+H(20+q)*30);g.lineTo(x,y)}g.stroke()}
 // massi e scaglie
 const BG=110;for(let cy=Math.floor((y0-60)/BG);cy<=Math.floor((y1+60)/BG);cy++)for(let cx=Math.floor((x0-60)/BG);cx<=Math.floor((x1+60)/BG);cx++){const H=q=>hs(cx,cy,sd+40+q);if(H(0)>.3)continue;
  const x=(cx+H(1))*BG,y=(cy+H(2))*BG,r=8+H(3)*20,nv=6,pts=[];for(let v=0;v<nv;v++){const a=v*TAU/nv+H(4),d=r*(.6+H(10+v)*.4);pts.push([x+Math.cos(a)*d,y+Math.sin(a)*d])}
  g.fillStyle='rgba(0,0,0,.3)';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0]+3,p[1]+4):g.moveTo(p[0]+3,p[1]+4));g.fill();
  g.fillStyle=k?(H(5)<.5?'#4a3a2a':'#5a4834'):(H(5)<.5?'#4a4c50':'#5c5f64');g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.fill();
  g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.arc(x-r*.25,y-r*.25,r*.35,0,TAU);g.fill()}
 if(!k){// fori di trivella in file, bulloni con piastra, colature d'acqua
  const DG=260;for(let cy=Math.floor((y0-140)/DG);cy<=Math.floor((y1+140)/DG);cy++)for(let cx=Math.floor((x0-140)/DG);cx<=Math.floor((x1+140)/DG);cx++){const H=q=>hs(cx,cy,sd+60+q),x=(cx+H(1))*DG,y=(cy+H(2))*DG;
   if(H(0)<.22){const a=H(3)*Math.PI;for(let q=0;q<5;q++){const px=x+Math.cos(a)*q*22,py=y+Math.sin(a)*q*22;xc(g,px,py,4,'#141516');xc(g,px-1,py-1,1.5,'rgba(255,255,255,.12)')}}
   else if(H(0)<.4){xr(g,x-9,y-9,18,18,'#5e646c');xr(g,x-9,y-9,18,3,'#7a808a');xc(g,x,y,3.5,'#2a2c30');g.strokeStyle='rgba(120,60,30,.35)';g.lineWidth=3;g.beginPath();g.moveTo(x,y+9);g.lineTo(x+2,y+40);g.stroke()}
   else if(H(0)<.5){const gr=g.createLinearGradient(x,y,x,y+140);gr.addColorStop(0,'rgba(20,40,50,.35)');gr.addColorStop(1,'rgba(20,40,50,0)');g.fillStyle=gr;g.fillRect(x-8,y,16+H(4)*14,140)}}}
 else{// vene di minerale (oro, rame, quarzo) e cristalli luminosi
  const VG=340;for(let cy=Math.floor((y0-260)/VG);cy<=Math.floor((y1+260)/VG);cy++)for(let cx=Math.floor((x0-260)/VG);cx<=Math.floor((x1+260)/VG);cx++){const H=q=>hs(cx,cy,sd+80+q);if(H(0)>.45)continue;
   const col=['#d8b040','#c86a3a','#a8d8e8','#7ad070'][(H(1)*4)|0];let x=(cx+H(2))*VG,y=(cy+H(3))*VG,a=H(4)*TAU;const pts=[[x,y]];for(let q=0;q<7;q++){a+=(H(10+q)-.5)*.9;x+=Math.cos(a)*30;y+=Math.sin(a)*30;pts.push([x,y])}
   g.lineCap='round';g.lineJoin='round';g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=9;pline(g,pts);g.stroke();g.strokeStyle=col;g.lineWidth=4;g.globalAlpha=.7;g.stroke();g.globalAlpha=1;
   for(let q=0;q<pts.length;q+=2)xc(g,pts[q][0]+(H(30+q)-.5)*8,pts[q][1]+(H(40+q)-.5)*8,2+H(50+q)*2.5,xmix(col,'#ffffff',.35));
   if(H(5)<.35){const p=pts[4],cc=['#5cf2ff','#b06aff','#ff9a3a','#6effa0'][(H(6)*4)|0];xGlow(g,p[0],p[1],70,cc,.3);
    for(let q=0;q<5;q++){const aa=q*TAU/5+H(60+q),l=14+H(70+q)*22,w=6+H(80+q)*5;g.save();g.translate(p[0],p[1]);g.rotate(aa);g.fillStyle=cc;g.beginPath();g.moveTo(0,-w/2);g.lineTo(l,0);g.lineTo(0,w/2);g.closePath();g.fill();
     g.fillStyle=xmix(cc,'#ffffff',.5);g.beginPath();g.moveTo(0,-w/2);g.lineTo(l,0);g.lineTo(0,0);g.closePath();g.fill();g.restore()}}}}}
// --- mare aperto (nave): onde, creste bianche, riflessi, schiuma lungo lo scafo, scia di Kelvin dalla poppa, barche lontane
function xSeaPaint(g,x0,y0,x1,y1){const sd=M.seed+80,D=M.vsea||{},hit=(x,y,r)=>x+r>x0&&x-r<x1&&y+r>y0&&y-r<y1,wa=hs(1,2,sd)*TAU;
 xr(g,x0,y0,CH,CH,'#0e3e60');
 const TG=640;for(let cy=Math.floor((y0-800)/TG);cy<=Math.floor((y1+800)/TG);cy++)for(let cx=Math.floor((x0-800)/TG);cx<=Math.floor((x1+800)/TG);cx++){const h=hs(cx,cy,sd),x=(cx+hs(cx,cy,sd+1))*TG,y=(cy+hs(cx,cy,sd+2))*TG,r=380+h*420;
  if(hit(x,y,r))xGlow(g,x,y,r,h<.5?'#082a46':'#17608c',.5)}
 ovl(g,2,6,.18,'overlay',x0,y0);
 // onde: creste corte tutte orientate col vento
 const ca=Math.cos(wa),sa=Math.sin(wa);g.lineCap='round';
 for(const[al,lo,hi]of[['rgba(220,245,255,.12)',0,.35],['rgba(235,250,255,.24)',.35,.5]]){g.strokeStyle=al;g.lineWidth=al.includes('.24')?2.2:1.6;g.beginPath();
  for(let cy=Math.floor(y0/40)-1;cy<=y1/40;cy++)for(let cx=Math.floor(x0/40)-1;cx<=x1/40;cx++){const h=hs(cx,cy,sd+5);if(h<lo||h>=hi)continue;const x=(cx+hs(cx,cy,sd+6))*40,y=(cy+hs(cx,cy,sd+7))*40,l=8+hs(cx,cy,sd+8)*20;
   g.moveTo(x-sa*l/2,y+ca*l/2);g.quadraticCurveTo(x-ca*4,y-sa*4,x+sa*l/2,y-ca*l/2)}g.stroke()}
 for(let cy=Math.floor(y0/90)-1;cy<=y1/90;cy++)for(let cx=Math.floor(x0/90)-1;cx<=x1/90;cx++){const h=hs(cx,cy,sd+9);if(h>.05)continue;const x=(cx+hs(cx,cy,sd+10))*90,y=(cy+hs(cx,cy,sd+11))*90;   // cavalloni
  for(let q=0;q<5;q++)xc(g,x+(hs(q,cx,sd+12)-.5)*18,y+(hs(cy,q,sd+13)-.5)*10,2+hs(q,q+cx,sd+14)*4,'rgba(245,252,255,.55)')}
 for(let cy=Math.floor(y0/30);cy<y1/30;cy++)for(let cx=Math.floor(x0/30);cx<x1/30;cx++)if(hs(cx,cy,sd+15)>.992){g.fillStyle='rgba(255,255,240,.8)';g.fillRect((cx+hs(cx,cy,sd+16))*30,(cy+hs(cx,cy,sd+17))*30,2.4,2.4)}   // riflessi del sole
 // schiuma lungo lo scafo: celle di vuoto accanto al pavimento
 if(M.VD){const V=M.VD;for(let j=Math.max(0,Math.floor(y0/TC)-2);j<=Math.min(GH-1,Math.floor(y1/TC)+2);j++)for(let i=Math.max(0,Math.floor(x0/TC)-2);i<=Math.min(GW-1,Math.floor(x1/TC)+2);i++){if(!V[j*GW+i])continue;
  let nb=0;for(let dj=-2;dj<=2&&!nb;dj++)for(let di=-2;di<=2;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<GW&&b<GH&&!V[b*GW+a]){nb=1;break}}if(!nb)continue;
  for(let q=0;q<3;q++)xc(g,i*TC+hs(i,j*3+q,sd+18)*TC,j*TC+hs(j,i*3+q,sd+19)*TC,5+hs(i+q,j,sd+20)*9,'rgba(235,250,255,'+(.18+hs(q,i+j,sd+21)*.25).toFixed(2)+')');
  if(D.dx!=null&&hs(i,j,sd+26)<.55){const x=i*TC+hs(i,j,sd+27)*TC,y=j*TC+hs(j,i,sd+27)*TC,L=50+hs(i,j,sd+28)*170;   // l'acqua scorre lungo lo scafo verso poppa: la nave naviga
   g.strokeStyle='rgba(235,250,255,'+(.12+hs(i,j,sd+29)*.18).toFixed(2)+')';g.lineWidth=1.5+hs(j,i,sd+29)*2.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+D.dx*L,y+D.dy*L);g.stroke()}}}
 // scia: due bracci divergenti (circa 20°) e il solco turbolento in mezzo
 if(D.sx!=null){const px=-D.dy,py=D.dx,Lw=3400;
  for(let t=0;t<Lw;t+=26){const k=1-t/Lw,bx=D.sx+D.dx*t,by=D.sy+D.dy*t;if(!hit(bx,by,D.w+t*.4+60))continue;const q=Math.round(t/26);
   for(const s of[-1,1]){const o=s*(D.w*.6+t*.36)+(hs(q,s+2,sd+22)-.5)*16;xc(g,bx+px*o,by+py*o,4+hs(q,s+5,sd+23)*7,'rgba(235,250,255,'+(.45*k).toFixed(3)+')')}
   if(t<2200){const kk=1-t/2200;for(let r=0;r<3;r++){const o=(hs(q,r,sd+24)-.5)*(D.w*.9+t*.1);xc(g,bx+px*o,by+py*o,6+hs(q,r+4,sd+25)*12,'rgba(190,235,245,'+(.28*kk).toFixed(3)+')')}}}}
 for(const b of D.boats||[]){if(!hit(b.x,b.y,b.L*3))continue;g.save();g.translate(b.x,b.y);g.rotate(b.a);const L=b.L,W=L*.34;
  for(let t=0;t<L*3;t+=10){const k=1-t/(L*3);for(const s of[-1,1])xc(g,-L/2-t,s*(W*.4+t*.33),2.5+k*3,'rgba(235,250,255,'+(.4*k).toFixed(3)+')')}
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(4,6,L/2,W/2,0,0,TAU);g.fill();
  g.fillStyle='#e8ecee';g.beginPath();g.moveTo(L/2,0);g.quadraticCurveTo(L*.2,-W/2,-L/2,-W/2);g.lineTo(-L/2,W/2);g.quadraticCurveTo(L*.2,W/2,L/2,0);g.fill();
  g.fillStyle=['#2a6aa8','#b83a2a','#3a7a4a'][b.s%3];g.fillRect(-L*.3,-W*.28,L*.35,W*.56);g.fillStyle='rgba(180,220,255,.7)';g.fillRect(-L*.02,-W*.22,L*.06,W*.44);g.restore()}}
// --- abissi (sottomarino): buio blu, neve marina, fondale lontano, meduse luminose, banchi di pesci, grandi sagome, bolle dell'elica
function xDeepPaint(g,x0,y0,x1,y1){const sd=M.seed+90,D=M.vdeep||{},hit=(x,y,r)=>x+r>x0&&x-r<x1&&y+r>y0&&y-r<y1;
 xr(g,x0,y0,CH,CH,'#03131e');
 const TG=700;for(let cy=Math.floor((y0-900)/TG);cy<=Math.floor((y1+900)/TG);cy++)for(let cx=Math.floor((x0-900)/TG);cx<=Math.floor((x1+900)/TG);cx++){const h=hs(cx,cy,sd),x=(cx+hs(cx,cy,sd+1))*TG,y=(cy+hs(cx,cy,sd+2))*TG,r=420+h*480;
  if(hit(x,y,r))xGlow(g,x,y,r,['#010a10','#06283a','#041a2a'][(h*3)|0],.6)}
 const FG=520;for(let cy=Math.floor((y0-400)/FG);cy<=Math.floor((y1+400)/FG);cy++)for(let cx=Math.floor((x0-400)/FG);cx<=Math.floor((x1+400)/FG);cx++){const H=q=>hs(cx,cy,sd+10+q);if(H(0)>.4)continue;   // dorsali del fondale, lontanissime
  const x=(cx+H(1))*FG,y=(cy+H(2))*FG,r=160+H(3)*220;g.fillStyle='rgba(1,6,10,.55)';g.beginPath();for(let v=0;v<9;v++){const a=v*TAU/9,d=r*(.6+H(10+v)*.4);v?g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d*.6):g.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d*.6)}g.closePath();g.fill()}
 for(let cy=Math.floor(y0/26);cy<y1/26;cy++)for(let cx=Math.floor(x0/26);cx<x1/26;cx++){const h=hs(cx,cy,sd+20);if(h>.28)continue;g.fillStyle='rgba(190,225,235,'+(.12+hs(cx,cy,sd+21)*.3).toFixed(2)+')';g.fillRect((cx+hs(cx,cy,sd+22))*26,(cy+hs(cx,cy,sd+23))*26,1.6,1.6)}   // neve marina
 for(const b of D.big||[]){if(!hit(b.x,b.y,b.L))continue;g.save();g.translate(b.x,b.y);g.rotate(b.a);const L=b.L;   // grande sagoma (balena) appena visibile
  xGlow(g,0,0,L*.7,'#0a3a50',.25);g.fillStyle='rgba(2,10,16,.85)';g.beginPath();g.ellipse(0,0,L*.5,L*.13,0,0,TAU);g.fill();
  g.beginPath();g.moveTo(-L*.45,0);g.lineTo(-L*.68,-L*.14);g.quadraticCurveTo(-L*.6,0,-L*.68,L*.14);g.closePath();g.fill();
  g.beginPath();g.ellipse(L*.05,L*.14,L*.16,L*.035,.5,0,TAU);g.ellipse(L*.05,-L*.14,L*.16,L*.035,-.5,0,TAU);g.fill();
  g.strokeStyle='rgba(120,200,230,.12)';g.lineWidth=2;g.beginPath();g.ellipse(0,0,L*.5,L*.13,0,0,TAU);g.stroke();g.restore()}
 for(const f of D.fish||[]){if(!hit(f.x,f.y,f.r+20))continue;const ca=Math.cos(f.a),sa=Math.sin(f.a);g.fillStyle='rgba(130,180,200,.35)';   // banco di pesci
  for(let i=0;i<f.n;i++){const a=hs(i,1,f.s)*TAU,q=Math.sqrt(hs(i,2,f.s))*f.r,x=f.x+Math.cos(a)*q,y=f.y+Math.sin(a)*q*.55,z=5+hs(i,3,f.s)*5;
   g.beginPath();g.ellipse(x,y,z,z*.32,f.a,0,TAU);g.fill();g.beginPath();g.moveTo(x-ca*z,y-sa*z);g.lineTo(x-ca*z*1.6-sa*z*.4,y-sa*z*1.6+ca*z*.4);g.lineTo(x-ca*z*1.6+sa*z*.4,y-sa*z*1.6-ca*z*.4);g.fill()}}
 for(const j of D.jel||[]){if(!hit(j.x,j.y,j.r*3))continue;const r=j.r;   // medusa luminosa
  xGlow(g,j.x,j.y,r*2.4,j.c,.3);g.strokeStyle=j.c;g.globalAlpha=.45;g.lineWidth=1.4;
  for(let k=0;k<6;k++){const ox=(k-2.5)*r*.28;g.beginPath();g.moveTo(j.x+ox,j.y);for(let t=1;t<=6;t++)g.lineTo(j.x+ox+Math.sin(t*1.3+k+j.s)*r*.18,j.y+t*r*.35);g.stroke()}
  g.globalAlpha=.6;g.fillStyle=j.c;g.beginPath();g.arc(j.x,j.y,r,Math.PI,TAU);g.closePath();g.fill();g.globalAlpha=.8;g.fillStyle='#ffffff';g.beginPath();g.arc(j.x,j.y-r*.35,r*.25,0,TAU);g.fill();g.globalAlpha=1}
 if(D.sx!=null){const px=-D.dy,py=D.dx;for(let t=0;t<1800;t+=18){const k=1-t/1800,bx=D.sx+D.dx*t,by=D.sy+D.dy*t;if(!hit(bx,by,D.w+80))continue;const q=Math.round(t/18);   // bolle dell'elica
  for(let r=0;r<3;r++){const o=(hs(q,r,sd+30)-.5)*(D.w*.5+t*.08);g.strokeStyle='rgba(200,240,255,'+(.5*k).toFixed(3)+')';g.lineWidth=1.2;g.beginPath();g.arc(bx+px*o,by+py*o,1.5+hs(q,r+3,sd+31)*4,0,TAU);g.stroke()}}}}
// --- orbita (stazione spaziale): lo sfondo della stazione orbitale (pianeta, stelle, cantieri, satelliti) in un'area qualsiasi (anche sotto i pavimenti di vetro)
function xOrbSpacePaint(g,ax,ay,bx,by){const sd=M.seed+91,O=M.orb;if(!O){xr(g,ax,ay,bx-ax,by-ay,'#02030a');return}const[px,py,pr]=xOrbPlanet();
 xr(g,ax,ay,bx-ax,by-ay,'#02030a');
 g.save();g.beginPath();g.rect(ax,ay,bx-ax,by-ay);g.clip();
 if(ORB_IMG.im){g.translate(WW/2,WH/2);g.rotate((O.rot|0)*XH);g.drawImage(ORB_IMG.im,-WW/2,-WH/2,WW,WH)}
 else if(XPL.cv){g.imageSmoothingEnabled=true;g.drawImage(XPL.cv,0,0,WW,WH)}
 g.restore();
 for(let cy=Math.floor(ay/48);cy<by/48;cy++)for(let cx=Math.floor(ax/48);cx<bx/48;cx++){const h=hs(cx,cy,sd+3);if(h>.4)continue;const x=(cx+hs(cx,cy,sd+4))*48,y=(cy+hs(cx,cy,sd+5))*48;if(x<ax||x>bx||y<ay||y>by||Math.hypot(x-px,y-py)<pr*1.03)continue;
  const s=.5+h*h*8;xc(g,x,y,s,h<.04?'#9fc8ff':h<.09?'#ffe0a0':'#ffffff');if(h<.025){g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1;g.beginPath();g.moveTo(x-9,y);g.lineTo(x+9,y);g.moveTo(x,y-9);g.lineTo(x,y+9);g.stroke()}}
 const inA=(x,y,r)=>x+r>ax&&x-r<bx&&y+r>ay&&y-r<by;
 g.save();g.beginPath();g.rect(ax,ay,bx-ax,by-ay);g.clip();
 for(const q of O.sats||[])if(inA(q.x,q.y,160))xOrbSat(g,q);
 for(const q of O.ships||[])if(inA(q.x,q.y,q.L*.75))xOrbShip(g,q);
 g.restore()}
// fondale marino (anche sotto i pavimenti di vetro): sabbia e roccia, alghe, coralli, bolle, raggi di luce
function xOceanPaint(g,x0,y0,x1,y1,under){const sd=M.seed+21;xr(g,x0,y0,x1-x0,y1-y0,'#063443');
 for(let cy=Math.floor(y0/420)-1;cy<=y1/420+1;cy++)for(let cx=Math.floor(x0/420)-1;cx<=x1/420+1;cx++){const h=hs(cx,cy,sd+30);xGlow(g,(cx+hs(cx,cy,sd+31))*420,(cy+hs(cx,cy,sd+32))*420,260+h*320,h<.5?'#021c26':'#0e4c5c',.55)}   // fondali più chiari e più scuri (coordinate del mondo: nessuna cucitura)
 ovl(g,2,5,.35,'overlay',x0,y0);
 for(let cy=Math.floor(y0/64);cy<y1/64;cy++)for(let cx=Math.floor(x0/64);cx<x1/64;cx++){const h=hs(cx,cy,sd),x=(cx+hs(cx,cy,sd+1))*64,y=(cy+hs(cx,cy,sd+2))*64,big=hs(cx>>3,cy>>3,sd+3);
  if(big<.3&&h<.5){g.fillStyle='rgba(170,150,100,.10)';g.beginPath();g.ellipse(x,y,40,22,h*6,0,TAU);g.fill()}   // chiazze di sabbia
  if(h<.06){xc(g,x+3,y+4,10+h*200,'rgba(0,0,0,.3)');xc(g,x,y,10+h*200,'#1e3a40');xc(g,x-3,y-3,(10+h*200)*.5,'rgba(120,170,170,.18)')}   // rocce
  else if(h<.16&&big>.4){g.strokeStyle=h<.11?'rgba(60,140,70,.65)':'rgba(90,160,60,.55)';g.lineWidth=3;for(let k=0;k<4;k++){g.beginPath();g.moveTo(x+k*5,y);g.bezierCurveTo(x+k*5+8,y-14,x+k*5-8,y-28,x+k*5+4,y-44-h*120);g.stroke()}}   // alghe
  else if(h<.2&&big>.62){const c=['#ff6a8a','#ff9a3a','#c25fff','#ffd23f'][(h*100|0)%4];for(let k=0;k<5;k++)xc(g,x+hs(cx,k,sd+5)*20-10,y+hs(k,cy,sd+6)*20-10,3+hs(cx+k,cy,sd+7)*5,c)}   // coralli
  else if(h>.97)xc(g,x,y,2.5,'rgba(200,250,255,.5)')}   // bolle
 if(!under)for(const d of M.vdec||[]){if(d.x+d.r<x0||d.x-d.r>x1||d.y+d.r<y0||d.y-d.r>y1)continue;
  if(d.k=='kelp'){for(let k=0;k<24;k++){const a=hs(k,d.s,1)*TAU,r=hs(k,d.s,2)*d.r,x=d.x+Math.cos(a)*r,y=d.y+Math.sin(a)*r;g.strokeStyle='rgba(50,130,60,.7)';g.lineWidth=4;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+12,y-20,x-12,y-40,x+6,y-70);g.stroke()}}
  if(d.k=='wreck'){g.save();g.translate(d.x,d.y);g.rotate(d.a);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-d.r*.5+6,-d.r*.14+8,d.r,d.r*.28);g.fillStyle='#3a3a32';g.beginPath();g.moveTo(d.r*.55,0);g.lineTo(d.r*.3,-d.r*.14);g.lineTo(-d.r*.5,-d.r*.12);g.lineTo(-d.r*.5,d.r*.12);g.lineTo(d.r*.3,d.r*.14);g.closePath();g.fill();
   g.strokeStyle='#5a4a32';g.lineWidth=3;for(let x=-d.r*.4;x<d.r*.3;x+=18){g.beginPath();g.moveTo(x,-d.r*.12);g.lineTo(x,d.r*.12);g.stroke()}g.fillStyle='rgba(90,150,80,.35)';g.fillRect(-d.r*.2,-d.r*.05,d.r*.3,d.r*.1);g.restore()}}
 g.save();g.globalCompositeOperation='screen';g.fillStyle='rgba(120,220,255,.045)';for(let k=-3;k<WW/700;k++){const x=k*700+hs(k,1,sd+9)*700,w=50+hs(k,2,sd+9)*90;g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w+WH*.3,WH);g.lineTo(x+WH*.3,WH);g.closePath();g.fill()}g.restore()}   // raggi di luce dall'alto

// --- base lunare: crateri, mari di basalto, piste dei rover (dopo il terreno) e regolite grigia (alla fine del blocco)
function moonGround(g,x0,y0){const x1=x0+CH,y1=y0+CH,sd=M.seed+41;
 for(let cy=Math.floor(y0/700)-2;cy<=y1/700+1;cy++)for(let cx=Math.floor(x0/700)-2;cx<=x1/700+1;cx++){const h=hs(cx,cy,sd);if(h>.35)continue;const x=(cx+hs(cx,cy,sd+1))*700,y=(cy+hs(cx,cy,sd+2))*700,r=300+h*1200;
  const gr=g.createRadialGradient(x,y,r*.2,x,y,r);gr.addColorStop(0,'rgba(30,30,34,.28)');gr.addColorStop(1,'rgba(30,30,34,0)');g.fillStyle=gr;g.fillRect(x0,y0,CH,CH)}   // mari di basalto
 for(const c of M.crat||[]){if(c.x+c.r*1.6<x0||c.x-c.r*1.6>x1||c.y+c.r*1.6<y0||c.y-c.r*1.6>y1)continue;const r=c.r;
  if(r>150){g.strokeStyle='rgba(230,230,230,.06)';g.lineWidth=r*.05;for(let k=0;k<14;k++){const a=hs(k,c.s,1)*TAU,l=r*(1.2+hs(k,c.s,2)*1.2);g.beginPath();g.moveTo(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r);g.lineTo(c.x+Math.cos(a)*l,c.y+Math.sin(a)*l);g.stroke()}}   // raggi di materiale espulso
  const ej=g.createRadialGradient(c.x,c.y,r*.9,c.x,c.y,r*1.45);ej.addColorStop(0,'rgba(220,220,220,.16)');ej.addColorStop(1,'rgba(220,220,220,0)');g.fillStyle=ej;g.beginPath();g.arc(c.x,c.y,r*1.45,0,TAU);g.fill();
  g.save();g.beginPath();g.arc(c.x,c.y,r,0,TAU);g.clip();g.fillStyle='rgba(0,0,0,.32)';g.fillRect(c.x-r,c.y-r,2*r,2*r);
  g.fillStyle='rgba(225,225,225,.20)';g.beginPath();g.arc(c.x+r*.22,c.y+r*.22,r*.92,0,TAU);g.fill();   // parete interna illuminata (sole in alto a sinistra)
  g.fillStyle='rgba(0,0,0,.12)';g.beginPath();g.arc(c.x+r*.1,c.y+r*.1,r*.55,0,TAU);g.fill();g.restore();
  g.strokeStyle='rgba(240,240,240,.30)';g.lineWidth=Math.max(2,r*.09);g.beginPath();g.arc(c.x,c.y,r,Math.PI*.75,Math.PI*1.75,true);g.stroke();   // bordo: lato al sole
  g.strokeStyle='rgba(0,0,0,.30)';g.beginPath();g.arc(c.x,c.y,r,Math.PI*1.75,Math.PI*.75,true);g.stroke()}
 // piste dei rover: doppie linee leggere che girano attorno ai siti
 for(let cy=Math.floor(y0/900);cy<y1/900;cy++)for(let cx=Math.floor(x0/900);cx<x1/900;cx++){if(hs(cx,cy,sd+7)>.4)continue;const ax=(cx+hs(cx,cy,sd+8))*900,ay=(cy+hs(cx,cy,sd+9))*900,a=hs(cx,cy,sd+10)*TAU;
  g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=3;for(const o of[-7,7]){g.beginPath();g.moveTo(ax+Math.cos(a+1.57)*o,ay+Math.sin(a+1.57)*o);g.quadraticCurveTo(ax+Math.cos(a)*450+Math.cos(a+2.4)*200+Math.cos(a+1.57)*o,ay+Math.sin(a)*450+Math.sin(a+2.4)*200+Math.sin(a+1.57)*o,ax+Math.cos(a+.6)*900+Math.cos(a+1.57)*o,ay+Math.sin(a+.6)*900+Math.sin(a+1.57)*o);g.stroke()}}}
// tinte di Luna e Marte in due passate come Tritone (nepGrade): p 1 forte sul terreno, prima di piazzali, veicoli e decorazioni · p 2 leggera alla fine · p 0 passata unica di prima
const MOON_GR={0:[.9,.35],1:[.83,.25],2:[.4,.14]},MARS_GR={0:[.66,.2,.3],1:[.51,.13,.2],2:[.3,.08,.12]};
function moonGrade(g,x0,y0,p){const K=MOON_GR[p|0];g.save();g.globalCompositeOperation='saturation';g.fillStyle='#808080';g.globalAlpha=K[0];g.fillRect(x0,y0,CH+2,CH+2);
 g.globalCompositeOperation='soft-light';g.globalAlpha=K[1];g.fillStyle='#c8d0dc';g.fillRect(x0,y0,CH+2,CH+2);g.restore();if(p===1)return;
 for(const f of M.flat)if(f.k=='xsol'&&f.x>x0-300&&f.x<x0+CH+300&&f.y>y0-300&&f.y<y0+CH+300)xSolar(g,f)}   // i pannelli restano blu

/* ═══ PARTE 2 ═══ ESTERNI ALIENI (base lunare, base marziana, miniera su Tritone, fondale marino, stazione orbitale): pittura dello sfondo e disegni,
   e il ponte della stazione orbitale durante la partita (xOrbVoid, xOrbNear). La generazione sta nel generatore: tabelle in AGgenCat.js,
   paesaggio e vuoto in AGgenCat.js (GFEAT, GLVOID). Usa XA e la pittura comune della PARTE 1. */

// ===== temi esterni: lo sfondo passa da thGround (dopo il terreno) e thGrade (alla fine del blocco), sezione 8b. Tutto dal seed: in rete viaggia solo G.th =====
const thExt=th=>{const T=THEMES[th!=null?th:M?M.th|0:0];return T&&T.ext||''};
const TH_BG={moon:'#6e6e70',mars:'#8a4c30',nep:'#1c2a44',sea:'#174a52',orb:'#03040b'};   // colore di riserva di un blocco di sfondo non ancora pronto (AGrender.js)
const thBg=()=>TH_BG[thExt()]||LVL_COL[1];
// STAZIONE ORBITALE: il muro invisibile segue il disegno. Le forme del ponte (le stesse di orbGround) si mettono in secchi da 256 px (le strade
// spezzate in segmenti); il punto è sul ponte se sta entro il bordo esterno della fascia gialla e nera (ORB_E px oltre la forma, meno il raggio di chi
// si muove). Gli scafi delle navi in costruzione contano fino allo scafo. La griglia a celle (M.VD) resta per percorsi, acqua e generazione
const ORB_E=30,ORB_B=256;
function xOrbIx(m){const ix=new Map(),add=(e,b)=>{const g=ORB_E+8;for(let j=Math.floor((b[1]-g)/ORB_B);j<=Math.floor((b[3]+g)/ORB_B);j++)for(let i=Math.floor((b[0]-g)/ORB_B);i<=Math.floor((b[2]+g)/ORB_B);i++){const k=j*4096+i;let a=ix.get(k);if(!a)ix.set(k,a=[]);a.push(e)}};
 for(const s of m.orb.plat){
  if(s.k=='c')add({k:0,x:s.x,y:s.y,r:s.r},[s.x-s.r,s.y-s.r,s.x+s.r,s.y+s.r]);
  else if(s.k=='r'){const R0=Math.hypot(s.w,s.h)/2;add({k:1,x:s.x,y:s.y,c:Math.cos(s.a),n:Math.sin(s.a),hw:s.w/2,hh:s.h/2},[s.x-R0,s.y-R0,s.x+R0,s.y+R0])}
  else if(s.k=='l'){const h=s.w/2;for(let i=1;i<s.pts.length;i++){const a=s.pts[i-1],b=s.pts[i],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1;
   add({k:2,ax:a[0],ay:a[1],dx,dy,L2,h},[Math.min(a[0],b[0])-h,Math.min(a[1],b[1])-h,Math.max(a[0],b[0])+h,Math.max(a[1],b[1])+h])}}
  else if(s.k=='p')add({k:3,pts:s.pts,pl:s.pl},s.bb||xShapeBB(s))}
 m.orb.ix=ix}
// distanza (con segno: <0 dentro) dal bordo di una forma; per gli scafi conta lo scafo, per il resto la forma (il margine si aggiunge dopo)
function xOrbSd(e,x,y){
 if(e.k==0)return Math.hypot(x-e.x,y-e.y)-e.r;
 if(e.k==1){const dx=x-e.x,dy=y-e.y,cr=Math.min(e.hw,e.hh,34),u=Math.abs(dx*e.c+dy*e.n)-(e.hw-cr),v=Math.abs(-dx*e.n+dy*e.c)-(e.hh-cr),ax=Math.max(u,0),ay=Math.max(v,0);return Math.hypot(ax,ay)+Math.min(Math.max(u,v),0)-cr}
 if(e.k==2){let t=((x-e.ax)*e.dx+(y-e.ay)*e.dy)/e.L2;t=t<0?0:t>1?1:t;return Math.hypot(x-e.ax-e.dx*t,y-e.ay-e.dy*t)-e.h}
 const Q=e.pts;let ins=false,bd=1e18;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const a=Q[i],c=Q[j];if((a[1]>y)!==(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])ins=!ins;
  const dx=c[0]-a[0],dy=c[1]-a[1],L2=dx*dx+dy*dy||1;let t=((x-a[0])*dx+(y-a[1])*dy)/L2;t=t<0?0:t>1?1:t;const d=Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);if(d<bd)bd=d}
 return ins?-bd:bd}
const xOrbMg=e=>e.k==3&&!e.pl?ORB_E-18:ORB_E;   // margine oltre la forma: fascia del ponte; scafi: solo un filo oltre la lamiera
// vero se il punto è nel vuoto per un corpo di raggio r (il corpo deve stare entro il bordo esterno della fascia)
function xOrbVoid(x,y,r){const ci=x/TC|0,cj=y/TC|0;if(ci>=0&&cj>=0&&ci<GW&&cj<GH){const c=cj*GW+ci;if(!M.VD[c]&&!M.WN[c])return false}   // lontano dal vuoto: risposta immediata
 const a=M.orb.ix.get(Math.floor(y/ORB_B)*4096+Math.floor(x/ORB_B));if(!a)return true;for(const e of a)if(xOrbSd(e,x,y)<xOrbMg(e)-r)return false;return true}
// punto del ponte più vicino a (x,y) per un corpo di raggio r (null se non c'è nessuna forma vicina)
function xOrbNear(x,y,r){let b=null,bd=1e18;const i0=Math.floor(x/ORB_B),j0=Math.floor(y/ORB_B),seen=new Set();
 for(let j=j0-1;j<=j0+1;j++)for(let i=i0-1;i<=i0+1;i++){const a=M.orb.ix.get(j*4096+i);if(!a)continue;for(const e of a){if(seen.has(e))continue;seen.add(e);const m=xOrbMg(e)-r-.5;let q=null;
  if(e.k==0){const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy)||1,R=Math.max(1,e.r+m);q=[e.x+dx/d*R,e.y+dy/d*R]}
  else if(e.k==1){const cr=Math.min(e.hw,e.hh,34),totR=cr+m,dx=x-e.x,dy=y-e.y,hw=Math.max(1,e.hw-cr),hh=Math.max(1,e.hh-cr),u=dx*e.c+dy*e.n,v=-dx*e.n+dy*e.c,cu=clamp(u,-hw,hw),cv=clamp(v,-hh,hh),du=u-cu,dv=v-cv,dl=Math.hypot(du,dv)||1;let qu=cu+du/dl*totR,qv=cv+dv/dl*totR;if(Math.abs(u)<=hw&&Math.abs(v)<=hh){qu=clamp(u,-(e.hw+m),e.hw+m);qv=clamp(v,-(e.hh+m),e.hh+m)}q=[e.x+qu*e.c-qv*e.n,e.y+qu*e.n+qv*e.c]}
  else if(e.k==2){let t=((x-e.ax)*e.dx+(y-e.ay)*e.dy)/e.L2;t=t<0?0:t>1?1:t;const px=e.ax+e.dx*t,py=e.ay+e.dy*t,dx=x-px,dy=y-py,d=Math.hypot(dx,dy)||1,R=Math.max(1,e.h+m);q=d<=R?[x,y]:[px+dx/d*R,py+dy/d*R]}
  else{const Q=e.pts;let bq=null,bdd=1e18;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const a=Q[i],c=Q[j],dx=c[0]-a[0],dy=c[1]-a[1],L2=dx*dx+dy*dy||1;let t=((x-a[0])*dx+(y-a[1])*dy)/L2;t=t<0?0:t>1?1:t;
    const px=a[0]+dx*t,py=a[1]+dy*t,d=Math.hypot(x-px,y-py);if(d<bdd){bdd=d;const k=d>m?m/(d||1):1;bq=[px+(x-px)*k,py+(y-py)*k]}}q=bq}
  const d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;b=q}}}
 return b}
const xShapeBB=s=>{if(s.k=='p'){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of s.pts){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}return[a,b,c,d]}
 if(s.k=='c')return[s.x-s.r,s.y-s.r,s.x+s.r,s.y+s.r];if(s.k=='r'){const R0=Math.hypot(s.w,s.h)/2;return[s.x-R0,s.y-R0,s.x+R0,s.y+R0]}
 let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of s.pts){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}return[a-s.w/2,b-s.w/2,c+s.w/2,d+s.w/2]};
// disegno dello sfondo di ogni tema esterno: ground (dopo il terreno) e grade (tinta di tutto il blocco), sezione 8b
const XEXT={
 mars:{ground:marsGround,grade:marsGrade},   // BASE MARZIANA: canyon profondi e altopiani, massi enormi e campi di rocce, crateri, cupole e moduli color ocra
 nep:{ground:nepGround,grade:nepGrade},      // MINIERA SU TRITONE: ghiaccio, laghi di metano, foreste di cristalli, poltiglia d'azoto, geyser
 sea:{ground:seaGround,grade:seaGrade},      // FONDALE MARINO: boschi di alghe e coralli, barriere coralline, sorgenti di bolle; cupole di vetro
 orb:{ground:orbGround}};                    // STAZIONE ORBITALE: piattaforme nel vuoto, sotto si vede il pianeta (img/AGorbit.jpg)

// ===== 8b) varianti esterne: pittura dello sfondo e disegni (Marte, Tritone, fondale marino, stazione orbitale) =====
// thGround: dopo terreno, quote e dettagli sparsi (paintTile in AGbake.js) · thGrade: alla fine del blocco (tinta di tutto lo sfondo)
async function thGround(g,x0,y0){const e=thExt();if(e=='moon')moonGround(g,x0,y0);else if(XEXT[e]&&XEXT[e].ground)await XEXT[e].ground(g,x0,y0);xPitPaint(g,x0,y0)}
// cava del mega escavatore: gradoni ellittici sempre più scuri verso il fondo, solchi dei cingoli
function xPitPaint(g,x0,y0){for(const f of M.flat){if(f.k!='xpit'||!xInT(f.x,f.y,Math.max(f.w,f.h)*.6,x0,y0))continue;g.save();g.translate(f.x,f.y);g.rotate(f.a);
 for(let i=0;i<5;i++){const k=1-i*.17;g.fillStyle='rgba(0,0,0,'+(.1+i*.04)+')';g.beginPath();g.ellipse(0,0,f.w/2*k,f.h/2*k,0,0,TAU);g.fill();
  g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=3;g.beginPath();g.ellipse(-3,-4,f.w/2*k,f.h/2*k,0,Math.PI*.9,Math.PI*1.9);g.stroke()}
 g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=7;for(const sd of[-1,1]){g.beginPath();g.moveTo(-f.w*.5,sd*f.h*.08);g.quadraticCurveTo(-f.w*.15,sd*f.h*.12+(hs(1,f.s,2)-.5)*40,f.w*.05,sd*f.h*.1);g.stroke()}
 g.restore()}}
function thGrade(g,x0,y0,pre){const e=thExt();if(e=='nep'){nepGrade(g,x0,y0,pre?2:0);return}if(e=='moon'){moonGrade(g,x0,y0,pre?2:0);return}if(e=='mars'){marsGrade(g,x0,y0,pre?2:0);return}else if(XEXT[e]&&XEXT[e].grade)XEXT[e].grade(g,x0,y0)}
const xInT=(x,y,r,x0,y0)=>x+r>x0&&x-r<x0+CH&&y+r>y0&&y-r<y0+CH;   // il cerchio (x,y,r) tocca il blocco?
// cratere (stesso disegno della Luna) con la luce del tema lc = 'r,g,b'
function xCraterPaint(g,c,lc){const r=c.r,L=a=>'rgba('+lc+','+a+')';
 if(r>150){g.strokeStyle=L(.06);g.lineWidth=r*.05;for(let k=0;k<14;k++){const a=hs(k,c.s,1)*TAU,l=r*(1.2+hs(k,c.s,2)*1.2);g.beginPath();g.moveTo(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r);g.lineTo(c.x+Math.cos(a)*l,c.y+Math.sin(a)*l);g.stroke()}}
 const ej=g.createRadialGradient(c.x,c.y,r*.9,c.x,c.y,r*1.45);ej.addColorStop(0,L(.16));ej.addColorStop(1,L(0));g.fillStyle=ej;g.beginPath();g.arc(c.x,c.y,r*1.45,0,TAU);g.fill();
 g.save();g.beginPath();g.arc(c.x,c.y,r,0,TAU);g.clip();g.fillStyle='rgba(0,0,0,.32)';g.fillRect(c.x-r,c.y-r,2*r,2*r);
 g.fillStyle=L(.2);g.beginPath();g.arc(c.x+r*.22,c.y+r*.22,r*.92,0,TAU);g.fill();g.fillStyle='rgba(0,0,0,.12)';g.beginPath();g.arc(c.x+r*.1,c.y+r*.1,r*.55,0,TAU);g.fill();g.restore();
 g.strokeStyle=L(.3);g.lineWidth=Math.max(2,r*.09);g.beginPath();g.arc(c.x,c.y,r,Math.PI*.75,Math.PI*1.75,true);g.stroke();
 g.strokeStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(c.x,c.y,r,Math.PI*1.75,Math.PI*.75,true);g.stroke()}
const xTint=(g,x0,y0,mode,al,c)=>{g.globalCompositeOperation=mode;g.globalAlpha=al;g.fillStyle=c;g.fillRect(x0,y0,CH+2,CH+2)};

// --- MARTE: chiazze di basalto e di polvere, dune sul fondo dei canyon, crateri con la scia di polvere sottovento, tracce dei diavoli di polvere
function marsGround(g,x0,y0){const x1=x0+CH,y1=y0+CH,sd=M.seed+61,wa=hs(1,2,sd)*TAU;   // wa: direzione del vento dominante
 for(let cy=Math.floor(y0/800)-2;cy<=y1/800+1;cy++)for(let cx=Math.floor(x0/800)-2;cx<=x1/800+1;cx++){const h=hs(cx,cy,sd);if(h>.5)continue;const x=(cx+hs(cx,cy,sd+1))*800,y=(cy+hs(cx,cy,sd+2))*800,r=350+h*1100,dk=h<.28;
  if(!xInT(x,y,r,x0,y0))continue;const gr=g.createRadialGradient(x,y,r*.15,x,y,r);gr.addColorStop(0,dk?'rgba(40,24,18,.32)':'rgba(255,225,190,.14)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x0,y0,CH,CH)}
 g.lineCap='round';g.lineJoin='round';
 for(const c of M.cany||[]){if(!c.pts.some(p=>xInT(p[0],p[1],c.w,x0,y0)))continue;
  pline(g,c.pts);g.strokeStyle='rgba(30,16,10,.036)';for(let k=0;k<6;k++){g.lineWidth=c.w*(1.02-k*.09);g.stroke()}g.strokeStyle='rgba(255,215,175,.07)';g.lineWidth=c.w*.45;g.stroke();   // fondo più scuro, sabbia al centro
  }   // le dune le fa il rilievo (terRelief in AGbake.js), tutte secondo il vento: prima erano trattini che si incrociavano
 for(const c of M.crat||[]){if(!xInT(c.x,c.y,c.r*3.2,x0,y0))continue;g.save();g.translate(c.x,c.y);g.rotate(wa);const gr=g.createLinearGradient(c.r*.5,0,c.r*3,0);gr.addColorStop(0,'rgba(255,222,186,.15)');gr.addColorStop(1,'rgba(255,222,186,0)');g.fillStyle=gr;
  g.beginPath();g.moveTo(c.r*.4,-c.r*.85);g.quadraticCurveTo(c.r*3,-c.r*.3,c.r*3.1,0);g.quadraticCurveTo(c.r*3,c.r*.3,c.r*.4,c.r*.85);g.closePath();g.fill();g.restore();xCraterPaint(g,c,'245,218,190')}
 for(let cy=Math.floor(y0/600)-2;cy<=y1/600+1;cy++)for(let cx=Math.floor(x0/600)-2;cx<=x1/600+1;cx++){if(hs(cx,cy,sd+8)>.4)continue;let x=(cx+hs(cx,cy,sd+9))*600,y=(cy+hs(cx,cy,sd+10))*600;
  if(!xInT(x,y,800,x0,y0))continue;const ph=hs(cx,cy,sd+11)*TAU,rr0=9+hs(cx,cy,sd+12)*8;g.strokeStyle='rgba(28,14,8,.17)';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);
  for(let k=0;k<80;k++){const t=k*.42+ph;x+=Math.cos(wa)*8+Math.cos(t)*rr0;y+=Math.sin(wa)*8+Math.sin(t)*rr0;g.lineTo(x,y)}g.stroke()}}
function marsGrade(g,x0,y0,p){const K=MARS_GR[p|0];g.save();xTint(g,x0,y0,'color',K[0],'#b4542a');xTint(g,x0,y0,'multiply',K[1],'#e0a070');xTint(g,x0,y0,'soft-light',K[2],'#ffc890');g.restore();if(p===1)return;
 for(const f of M.flat)if(f.k=='xsol'&&xInT(f.x,f.y,300,x0,y0))xSolar(g,f)}   // i pannelli restano blu

// --- TRITONE: lastre di ghiaccio crepate, brina e chiazze scure, poltiglia d'azoto, crateri, geyser con la striscia scura sottovento; tinta blu e laghi di metano viola
function nepGround(g,x0,y0){const x1=x0+CH,y1=y0+CH,sd=M.seed+71,wa=hs(3,4,sd)*TAU,S=150;g.lineCap='round';
 for(let cy=Math.floor(y0/500)-2;cy<=y1/500+1;cy++)for(let cx=Math.floor(x0/500)-2;cx<=x1/500+1;cx++){const h=hs(cx,cy,sd+7);if(h>.55)continue;const x=(cx+hs(cx,cy,sd+8))*500,y=(cy+hs(cx,cy,sd+9))*500,r=200+h*700;
  if(!xInT(x,y,r,x0,y0))continue;const gr=g.createRadialGradient(x,y,r*.1,x,y,r);gr.addColorStop(0,h<.25?'rgba(240,248,255,.3)':'rgba(8,10,24,.3)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x0,y0,CH,CH)}
 const PT=(i,j)=>[(i+.2+hs(i,j,sd)*.6)*S,(j+.2+hs(i,j,sd+1)*.6)*S];
 for(let cy=Math.floor(y0/S)-1;cy<=y1/S;cy++)for(let cx=Math.floor(x0/S)-1;cx<=x1/S;cx++){const a=PT(cx,cy);
  for(const[di,dj]of[[1,0],[0,1]]){if(hs(cx*2+di,cy*2+dj,sd+2)<.22)continue;const b=PT(cx+di,cy+dj),mx=(a[0]+b[0])/2+(hs(cx,cy,sd+3+di)-.5)*36,my=(a[1]+b[1])/2+(hs(cx,cy,sd+5+dj)-.5)*36;
   g.strokeStyle='rgba(6,10,22,.42)';g.lineWidth=2.6;g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(mx,my,b[0],b[1]);g.stroke();
   g.strokeStyle='rgba(235,248,255,.24)';g.lineWidth=1;g.beginPath();g.moveTo(a[0]+1.6,a[1]+1.6);g.quadraticCurveTo(mx+1.6,my+1.6,b[0]+1.6,b[1]+1.6);g.stroke()}}
 for(const b of M.nslush||[]){if(!xInT(b.x,b.y,b.r*1.3,x0,y0))continue;bpath(g,b.b,1.1);g.fillStyle='rgba(225,240,255,.3)';g.fill();bpath(g,b.b,1);g.fillStyle='#5e6e82';g.fill();bpath(g,b.b,.78);g.fillStyle='#7a8ca2';g.fill();
  g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=2;for(let i=0;i<7;i++){g.beginPath();g.arc(b.x+(hs(i,b.s,1)-.5)*b.r,b.y+(hs(i,b.s,2)-.5)*b.r,8+hs(i,b.s,3)*22,0,TAU);g.stroke()}}
 for(const c of M.crat||[])if(xInT(c.x,c.y,c.r*2.5,x0,y0))xCraterPaint(g,c,'235,245,255');
 for(const q of M.gey||[]){if(!xInT(q.x,q.y,q.L+40,x0,y0))continue;g.save();g.translate(q.x,q.y);g.rotate(wa+(hs(1,q.s,1)-.5)*.5);const gr=g.createLinearGradient(0,0,q.L,0);gr.addColorStop(0,'rgba(6,6,14,.6)');gr.addColorStop(1,'rgba(6,6,14,0)');g.fillStyle=gr;
  g.beginPath();g.moveTo(0,-10);g.quadraticCurveTo(q.L*.5,-q.L*.16,q.L,-q.L*.1);g.lineTo(q.L,q.L*.1);g.quadraticCurveTo(q.L*.5,q.L*.16,0,10);g.closePath();g.fill();g.restore();
  xc(g,q.x,q.y,18,'#c8d8e8');xc(g,q.x,q.y,13,'#1a2230');xc(g,q.x,q.y,8,'#06080e')}}
// tinta di Tritone in due passate: la prima (p 1) prima di veicoli e decorazioni dei piazzali, forte; la seconda (p 2) alla fine, leggera.
// Il terreno riceve entrambe (stesso colore di prima), veicoli e decorazioni solo la seconda: restano più leggibili · p 0 = passata unica di prima
const NEP_GR={0:[.75,.45,.35,1],1:[.62,.32,.24,1],2:[.32,.18,.14,0]};   // [color, multiply, soft-light, zone e laghi]
function nepGrade(g,x0,y0,p){const sd=M.seed+71,K=NEP_GR[p|0];g.save();xTint(g,x0,y0,'color',K[0],'#2c5cb0');
 if(K[3]){g.globalAlpha=1;for(let cy=Math.floor(y0/900)-2;cy<=(y0+CH)/900+1;cy++)for(let cx=Math.floor(x0/900)-2;cx<=(x0+CH)/900+1;cx++){const h=hs(cx,cy,sd+30);if(h>.55)continue;   // grandi zone di tinta diversa: ghiaccio turchese o viola
  const x=(cx+hs(cx,cy,sd+31))*900,y=(cy+hs(cx,cy,sd+32))*900,r=500+h*900;if(!xInT(x,y,r,x0,y0))continue;const gr=g.createRadialGradient(x,y,r*.1,x,y,r),c=h<.28?'40,190,200':'110,60,190';
  gr.addColorStop(0,'rgba('+c+',.55)');gr.addColorStop(1,'rgba('+c+',0)');g.fillStyle=gr;g.fillRect(x0,y0,CH+2,CH+2)}}
 xTint(g,x0,y0,'multiply',K[1],'#7f98d0');xTint(g,x0,y0,'soft-light',K[2],'#c8f4ff');
 if(K[3]){g.globalCompositeOperation='color';g.globalAlpha=.6;g.fillStyle='#4a2a9a';for(const l of M.lakes)if(xInT(l.x,l.y,l.r*1.4,x0,y0)){bpath(g,l,1);g.fill()}}   // laghi di metano
 if(p!==1){g.globalCompositeOperation='screen';g.globalAlpha=1;for(const q of M.gey||[])if(xInT(q.x,q.y,90,x0,y0))xGlow(g,q.x,q.y,70,'#7fe8ff',.5)}   // bocche dei geyser accese
 g.restore()}
// prima passata della tinta, prima di veicoli e decorazioni (solo i temi che la dividono in due: Tritone) · true se fatta
function thGradePre(g,x0,y0){const e=thExt();if(e=='nep')nepGrade(g,x0,y0,1);else if(e=='moon')moonGrade(g,x0,y0,1);else if(e=='mars')marsGrade(g,x0,y0,1);else return false;return true}   // Tritone, Luna, Marte

// --- FONDALE: increspature della sabbia, conchiglie e stelle marine, praterie scure; tinta d'acqua, barriere coralline, caustiche e raggi di luce, bolle
function seaGround(g,x0,y0){const x1=x0+CH,y1=y0+CH,sd=M.seed+81,S=36;g.lineCap='round';
 for(let cy=Math.floor(y0/600)-2;cy<=y1/600+1;cy++)for(let cx=Math.floor(x0/600)-2;cx<=x1/600+1;cx++){const h=hs(cx,cy,sd+6);if(h>.42)continue;const x=(cx+hs(cx,cy,sd+7))*600,y=(cy+hs(cx,cy,sd+8))*600,r=250+h*700;
  if(!xInT(x,y,r,x0,y0))continue;const gr=g.createRadialGradient(x,y,r*.2,x,y,r);gr.addColorStop(0,'rgba(18,56,28,.34)');gr.addColorStop(1,'rgba(18,56,28,0)');g.fillStyle=gr;g.fillRect(x0,y0,CH,CH)}
 for(let cy=Math.floor(y0/S)-1;cy<=y1/S;cy++)for(let cx=Math.floor(x0/S)-1;cx<=x1/S;cx++){const h=hs(cx,cy,sd);if(h>.7)continue;const x=(cx+hs(cx,cy,sd+1))*S,y=(cy+hs(cx,cy,sd+2))*S,L=10+h*22;
  g.strokeStyle='rgba(255,240,205,.16)';g.lineWidth=2;g.beginPath();g.moveTo(x-L,y);g.quadraticCurveTo(x,y-5,x+L,y);g.stroke();g.strokeStyle='rgba(0,0,0,.12)';g.beginPath();g.moveTo(x-L,y+3);g.quadraticCurveTo(x,y-2,x+L,y+3);g.stroke()}
 const S2=70;for(let cy=Math.floor(y0/S2);cy<y1/S2;cy++)for(let cx=Math.floor(x0/S2);cx<x1/S2;cx++){const h=hs(cx,cy,sd+3);if(h>.2)continue;const x=(cx+hs(cx,cy,sd+4))*S2,y=(cy+hs(cx,cy,sd+5))*S2;
  if(h<.05){g.fillStyle='rgba(240,110,70,.85)';g.beginPath();for(let k=0;k<10;k++){const a=k*TAU/10+h*40,r=k%2?2.2:6.5;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill()}   // stella marina
  else if(h<.11){xc(g,x,y,3.4,'rgba(250,240,220,.8)');g.strokeStyle='rgba(120,100,80,.6)';g.lineWidth=.8;g.beginPath();g.arc(x,y,3.4,0,Math.PI);g.stroke()}   // conchiglia
  else{const r=4+h*16;xc(g,x+1,y+1.5,r,'rgba(0,0,0,.2)');xc(g,x,y,r,'#6a6658');xc(g,x-r*.25,y-r*.25,r*.4,'rgba(255,255,255,.12)')}}}   // sassi
function seaGrade(g,x0,y0){const x1=x0+CH,y1=y0+CH,sd=M.seed+81;g.save();xTint(g,x0,y0,'color',.38,'#1c8a98');xTint(g,x0,y0,'multiply',.35,'#6ab0bc');g.restore();
 for(const b of M.reef||[]){if(!xInT(b.x,b.y,b.r*1.3,x0,y0))continue;bpath(g,b.b,1.12);g.fillStyle='rgba(0,0,0,.24)';g.fill();bpath(g,b.b,1);g.fillStyle='#3e5e58';g.fill();   // barriera corallina (dopo la tinta: colori vivi)
  // letto di roccia mosso e coralli a colonie (gli stessi disegni degli scogli, seaCoral): tipo e colore cambiano a zone dentro la barriera
  g.save();bpath(g,b.b,1);g.clip();for(let i=0;i<b.r*.5;i++){const a=hs(i,b.s,21)*TAU,q=Math.sqrt(hs(i,b.s,22))*b.r*1.2,r=6+hs(i,b.s,23)*b.r*.16;g.fillStyle=i%3?'rgba(14,34,36,.13)':'rgba(150,190,170,.09)';g.beginPath();g.ellipse(b.x+Math.cos(a)*q,b.y+Math.sin(a)*q,r*1.4,r,a*3,0,TAU);g.fill()}g.restore();
  const PL=['#d8566e','#e88a42','#a884e0','#e0c050','#4cb89c','#d862a4','#64a0e0','#e8a890'],n=Math.round(b.r*b.r/190),it=[];
  for(let i=0;i<n;i++){const a=hs(i,b.s,1)*TAU,q=Math.sqrt(hs(i,b.s,2))*.88*rad(b.b,b.x+Math.cos(a),b.y+Math.sin(a)),x=b.x+Math.cos(a)*q,y=b.y+Math.sin(a)*q,r=5+hs(i,b.s,4)*9;if(it.some(t=>Math.hypot(t[0]-x,t[1]-y)<(t[2]+r)*.7))continue;
   const zt=tzN(x/64,y/64,b.s+31),zc=tzN(x/58+7,y/58,b.s+33);it.push([x,y,r,clamp(zt*9-1.5|0,0,5),enSh(PL[clamp(zc*12-2|0,0,7)],(hs(i,b.s,5)-.2)*.42),i])}
  it.sort((p,q)=>p[1]-q[1]);for(const t of it)if(xInT(t[0],t[1],t[2]*1.6,x0,y0))seaCoral(g,t[0],t[1],t[2],t[3],t[4],k=>hs(t[5],k,b.s+41))}
 g.save();g.globalCompositeOperation='screen';g.lineJoin='round';const S=110,PT=(i,j)=>[(i+.15+hs(i,j,sd+20)*.7)*S,(j+.15+hs(i,j,sd+21)*.7)*S];   // caustiche: reticolo di luce ondulato
 for(let cy=Math.floor(y0/S)-1;cy<=y1/S;cy++)for(let cx=Math.floor(x0/S)-1;cx<=x1/S;cx++){const a=PT(cx,cy);for(const[di,dj]of[[1,0],[0,1],[1,1]]){if(hs(cx+di*7,cy+dj*5,sd+22)<.3)continue;const b=PT(cx+di,cy+dj),mx=(a[0]+b[0])/2+(hs(cx,cy,sd+23+di)-.5)*50,my=(a[1]+b[1])/2+(hs(cx,cy,sd+25+dj)-.5)*50;
  g.strokeStyle='rgba(140,230,255,.035)';g.lineWidth=12;g.beginPath();g.moveTo(a[0],a[1]);g.bezierCurveTo(mx+(b[1]-a[1])*.3,my-(b[0]-a[0])*.3,mx-(b[1]-a[1])*.3,my+(b[0]-a[0])*.3,b[0],b[1]);g.stroke();g.strokeStyle='rgba(200,250,255,.055)';g.lineWidth=3;g.stroke()}}
 g.fillStyle='rgba(120,220,255,.05)';for(let k=-4;k<WW/700+1;k++){const x=k*700+hs(k,1,sd+9)*700,w=60+hs(k,2,sd+9)*110;if(x+w+WH*.3<x0||x>x1)continue;g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w+WH*.3,WH);g.lineTo(x+WH*.3,WH);g.closePath();g.fill()}   // raggi di luce dall'alto
 g.restore();
 for(const q of M.vent||[]){if(!xInT(q.x,q.y,80,x0,y0))continue;xc(g,q.x,q.y,20,'#2a3a3a');xc(g,q.x,q.y,13,'#0c1414');for(let i=0;i<9;i++){const a=hs(i,q.s,1)*TAU,d=10+hs(i,q.s,2)*46;xc(g,q.x+Math.cos(a)*d*.5,q.y+Math.sin(a)*d*.5-d*.4,2+hs(i,q.s,3)*4,'rgba(210,250,255,.45)')}}}   // sorgenti di bolle

// --- STAZIONE ORBITALE: il pianeta visto dall'orbita (img/AGorbit.jpg, ruotata dal seed), le stelle, gli scafi del cantiere orbitante e i satelliti nel vuoto;
// sopra, i ponti delle piattaforme (stesse forme della maschera del vuoto, un po' più larghe): ombra, bordo, fascia di pericolo, luci di posizione, lamiere
const ORB_IMG={p:null,im:null,sd:null,fail:0},ORB_PL=[.8,1.32,1.02];   // immagine del pianeta · centro (x, y) e raggio del pianeta nell'immagine, in frazioni del lato
// caricamento robusto: si prova img/AGorbit.jpg (e due varianti del percorso), si aspetta fino a 25 s; un fallimento NON resta in memoria per sempre
// (si riprova alla mappa successiva) e nel frattempo si usa un pianeta procedurale dettagliato (xOrbProc), mai più il disco blu sfumato
const ORB_SRC=['img/AGorbit.jpg','AGorbit.jpg','img/agorbit.jpg'];
function xOrbImg(){if(ORB_IMG.im)return Promise.resolve();if(ORB_IMG.p&&(!ORB_IMG.fail||ORB_IMG.sd===(M?M.seed:null)))return ORB_IMG.p;ORB_IMG.fail=0;ORB_IMG.sd=(M?M.seed:null);
 return ORB_IMG.p=new Promise(res=>{if(typeof Image=='undefined'){res();return}let k=0,done=0;const t0=setTimeout(()=>{if(!done){done=1;ORB_IMG.fail=1;console.warn('AIRGRUNT: img/AGorbit.jpg non caricata in tempo, uso il pianeta procedurale');res()}},25000);
  const next=()=>{if(done)return;if(k>=ORB_SRC.length){done=1;ORB_IMG.fail=1;clearTimeout(t0);console.warn('AIRGRUNT: img/AGorbit.jpg non trovata (mettila nella cartella img accanto ad AGcore.html), uso il pianeta procedurale');res();return}
   const im=new Image(),src=ORB_SRC[k++];im.onload=()=>{if(done)return;if(!im.naturalWidth&&!im.width){next();return}done=1;clearTimeout(t0);ORB_IMG.im=im;res()};im.onerror=next;im.src=src};next()})}
if(typeof document!='undefined'&&typeof Image!='undefined')setTimeout(()=>{if(!ORB_IMG.im&&!ORB_IMG.p)xOrbImg()},50);   // precarica subito: a mappa pronta l'immagine c'è già
// pianeta procedurale (riserva): la parte di pianeta che cade sulla mappa, resa a 1024² in coordinate del mondo come l'immagine:
// oceani profondi e bassi fondali, continenti con rilievo ombreggiato, deserti, foreste, montagne innevate, laghi, macchie urbane
// con le luci delle città sul lato in ombra, nuvole a bande e vortici, crepuscolo e alone d'atmosfera sul bordo
const XPL={cv:null,sd:null,p:null};
function xOrbProc(){if(XPL.cv&&XPL.sd===M.seed)return Promise.resolve(XPL.cv);if(XPL.p&&XPL.sd===M.seed)return XPL.p;XPL.sd=M.seed;XPL.cv=null;
 return XPL.p=(async()=>{const N=640,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),id=g.createImageData(N,N),D=id.data;
  const R=rng(((M.seed|0)^0x51A7)>>>0),PM=new Uint8Array(512),VL=new Float32Array(256);{const p=[];for(let i=0;i<256;i++){p.push(i);VL[i]=R()}for(let i=255;i>0;i--){const j=R()*(i+1)|0,t=p[i];p[i]=p[j];p[j]=t}for(let i=0;i<512;i++)PM[i]=p[i&255]}
  const h3=(a,b,c)=>VL[PM[PM[PM[a&255]+(b&255)]+(c&255)]];
  const n3=(x,y,z)=>{const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf),
    a0=h3(xi,yi,zi),a1=h3(xi+1,yi,zi),a2=h3(xi,yi+1,zi),a3=h3(xi+1,yi+1,zi),b0=h3(xi,yi,zi+1),b1=h3(xi+1,yi,zi+1),b2=h3(xi,yi+1,zi+1),b3=h3(xi+1,yi+1,zi+1),
    c0=a0+(a1-a0)*u,c1=a2+(a3-a2)*u,d0=b0+(b1-b0)*u,d1=b2+(b3-b2)*u,e0=c0+(c1-c0)*v,e1=d0+(d1-d0)*v;return e0+(e1-e0)*w};
  const fb=(x,y,z,o)=>{let s=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){s+=a*n3(x*f,y*f,z*f);t+=a;a*=.5;f*=2.03}return s/t};
  const[px,py,pr]=xOrbPlanet(),S=WW/N,dm=Math.hypot(WW/2-px,WH/2-py)||1,ux=(WW/2-px)/dm,uy=(WH/2-py)/dm,Lx=ux*.75-uy*.4,Ly=uy*.75+ux*.4,Lz=.5,ll=Math.hypot(Lx,Ly,Lz),sx=Lx/ll,sy=Ly/ll,sz=Lz/ll,ox=R()*50,oy=R()*50,oz=R()*50,
   lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],cl=v=>v<0?0:v>1?1:v;
  const C={deep:[6,24,58],sea:[16,62,120],shal:[34,120,160],sand:[196,180,128],grass:[62,112,52],forest:[30,74,38],dry:[150,132,78],des:[202,164,104],rock:[112,98,84],snow:[236,240,246],ice:[220,232,244],city:[120,116,108]};
  for(let j=0;j<N;j++){if((j&63)==63)await new Promise(r=>setTimeout(r,0));const wy=(j+.5)*S;
   for(let i=0;i<N;i++){const wx=(i+.5)*S,dx=(wx-px)/pr,dy=(wy-py)/pr,d2=dx*dx+dy*dy,k=(j*N+i)*4;
    if(d2>=1){const d=Math.sqrt(d2);if(d<1.06){const a=Math.pow(1-(d-1)/.06,2.2)*.85;D[k]=90;D[k+1]=170;D[k+2]=255;D[k+3]=a*255}continue}   // alone esterno
    const z=Math.sqrt(1-d2),X=dx*2.4+ox,Y=dy*2.4+oy,Z=z*2.4+oz,lat=Math.abs(dy*.9+z*.3);
    const lo=(fb(X*.4,Y*.4,Z*.4,2)-.5)*.5;let e=fb(X,Y,Z,6)+lo;const wet=fb(X*1.7+9,Y*1.7,Z*1.7,3),e2=fb(X+.02,Y+.02,Z,4)+lo;
    let c,land=e>.53;
    if(!land){const t=cl((e-.36)/.17);c=t<.7?lerp(C.deep,C.sea,t/.7):lerp(C.sea,C.shal,(t-.7)/.3)}
    else{const h=(e-.53)/.25;if(h<.03)c=C.sand;else if(h>.62)c=lerp(C.rock,C.snow,cl((h-.62)/.2));else if(h>.42)c=lerp(C.forest,C.rock,cl((h-.42)/.2));
     else{const dr=cl((.5-wet)*2.6+(lat<.35?.25:-.25));c=lerp(wet>.55?C.forest:C.grass,dr>.5?C.des:C.dry,dr)}
     const u=fb(X*5+70,Y*5,Z*5,3);if(h>.05&&h<.35&&u<.3)c=lerp(c,C.sea,.85);   // laghi
    if(h>.02&&h<.3&&u>.64)c=lerp(c,C.city,cl((u-.64)*7));   // macchie urbane
     const sh=cl(.5+(e-e2)*55);c=lerp(c,[0,0,0],(1-sh)*.45)}   // rilievo ombreggiato
    let cf=fb(X*1.3+20+Math.sin(Y*3)*.4,Y*2.6,Z*1.3,5);cf=cl((cf-.5)*3.2);const sw=fb(X*.7,Y*.7+5,Z*.7,2);cf=cl(cf+Math.max(0,sw-.62)*3*Math.sin((X+Y)*8));   // nuvole a bande e vortici
    const lt=dx*sx+dy*sy+z*sz,day=cl(lt*2.2+.25);c=lerp(c,[250,252,255],cf*.9);
    let r=c[0]*day,gg=c[1]*day,b=c[2]*day;
    if(land&&day<.35&&cf<.4){const u=fb(X*5+70,Y*5,Z*5,2),ct=n3(X*60,Y*60,Z*60);if(u>.6&&ct>.55){const q=(1-day/.35)*(ct-.55)*4;r+=255*q;gg+=190*q;b+=90*q}}   // luci delle città di notte
    if(lt>-.08&&lt<.12){const q=1-Math.abs(lt-.02)/.1;if(q>0){r+=45*q;gg+=16*q}}   // crepuscolo
    const at=Math.pow(1-z,2.4);r=r*(1-at*.75)+110*at;gg=gg*(1-at*.75)+180*at;b=b*(1-at*.75)+255*at;   // atmosfera verso il bordo
    D[k]=r>255?255:r;D[k+1]=gg>255?255:gg;D[k+2]=b>255?255:b;D[k+3]=255}}
  g.putImageData(id,0,0);XPL.cv=cv;return cv})()}
function xOrbPlanet(){const r=M.orb.rot|0,u=ORB_PL[0]-.5,v=ORB_PL[1]-.5,c=Math.cos(r*XH),s=Math.sin(r*XH);return[WW/2+(u*c-v*s)*WW,WH/2+(u*s+v*c)*WH,ORB_PL[2]*WW]}   // centro e raggio nel mondo
let _xhz=null;   // fascia di pericolo gialla e nera (immagine del motivo, creata una volta)
function xOrbShape(g,s,e){if(s.k=='c'){g.beginPath();g.arc(s.x,s.y,s.r+e,0,TAU);g.fill();return}
 if(s.k=='p'){g.beginPath();s.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();if(e>0){g.lineWidth=2*e;g.lineJoin='round';g.stroke()}return}   // piattaforma a poligono (quartieri del nuovo generatore)
 if(s.k=='r'){const cr=Math.max(0,Math.min(s.w/2,s.h/2,34)+e);g.save();g.translate(s.x,s.y);g.rotate(s.a);g.beginPath();g.roundRect(-s.w/2-e,-s.h/2-e,s.w+2*e,s.h+2*e,cr);g.fill();g.restore();return}
 g.lineWidth=s.w+2*e;g.lineCap='round';g.lineJoin='round';pline(g,s.pts);g.stroke()}
// luci di posizione sul bordo esterno delle piattaforme della stazione orbitale: [x, y, rossa?] · calcolate una volta per piattaforma
function xOrbLightPts(s){if(s._lp)return s._lp;const L=s._lp=[];
 if(s.k=='c'){const n=Math.max(6,Math.round(s.r*TAU/90));for(let i=0;i<n;i++){const a=i*TAU/n;L.push([s.x+Math.cos(a)*(s.r+26),s.y+Math.sin(a)*(s.r+26),i%5?0:1])}}   // una rossa ogni cinque
 else if(s.k=='p'){const Q=s.pts;if(!s.sg){let A=0;Q.forEach((a,i)=>{const b=Q[(i+1)%Q.length];A+=a[0]*b[1]-b[0]*a[1]});s.sg=A>0?1:-1}let acc=0;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l,o=26;for(;acc<l;acc+=90)L.push([a[0]+(b[0]-a[0])*acc/l+nx*o*s.sg,a[1]+(b[1]-a[1])*acc/l+ny*o*s.sg,0]);acc-=l}}
 else if(s.k=='r'){const A=s.w/2+26,B=s.h/2+26,c=Math.cos(s.a||0),n=Math.sin(s.a||0),put=(u,v,k)=>L.push([s.x+u*c-v*n,s.y+u*n+v*c,k]);   // piazzali rettangolari: lungo i quattro lati, uno ogni ~90 px
  const cr=Math.max(0,Math.min(s.w/2,s.h/2,34)),k=(cr+26)/Math.SQRT2;   // angoli arrotondati come il ponte (xOrbShape): luce rossa sulla diagonale dell'angolo, le altre sui tratti dritti
  for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]])put(sx*(s.w/2-cr)+sx*k,sy*(s.h/2-cr)+sy*k,1);
  for(const[L0,u0,v0,du,dv]of[[2*A,-A,-B,1,0],[2*B,A,-B,0,1],[2*A,A,B,-1,0],[2*B,-A,B,0,-1]]){const D=L0-2*(cr+26),m=Math.round(D/90);for(let i=1;i<=m;i++){const t=cr+26+i*D/(m+1);put(u0+du*t,v0+dv*t,0)}}}
 else if(s.k=='l'){const o=s.w/2+26;let acc=45;for(let i=1;i<s.pts.length;i++){const a=s.pts[i-1],b=s.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;   // strade e passerelle: su entrambi i lati, una ogni 90 px
  for(;acc<l;acc+=90){const x=a[0]+(b[0]-a[0])*acc/l,y=a[1]+(b[1]-a[1])*acc/l;for(const sd2 of[-1,1])L.push([x+nx*o*sd2,y+ny*o*sd2,0])}acc-=l}}
 return L}
// zona di estrazione della stazione orbitale: corona di luci sul cerchio d'atterraggio (una ambra ogni quattro) · dipinta con le luci del bordo
function xOrbExtPts(){if(M.orb._ep)return M.orb._ep;const L=M.orb._ep=[],R=EXT_R,n=Math.round(R*TAU/38);for(let i=0;i<n;i++){const a=i*TAU/n;L.push([EXT[0]+Math.cos(a)*R,EXT[1]+Math.sin(a)*R,i%4?0:2,1])}return L}
// 1 se la luce resta scoperta: nessun ponte (forma + 14 px, come lo dipinge orbGround) la copre
function xOrbLitFree(x,y){const a=M.orb.ix&&M.orb.ix.get(Math.floor(y/ORB_B)*4096+Math.floor(x/ORB_B));if(!a)return 1;for(const e of a)if(xOrbSd(e,x,y)<17)return 0;return 1}
// al crepuscolo: le stesse luci ridipinte sopra il buio, con alone (come le luci dei marciapiedi) · nello sfondo: in partita non costano nulla
const ORB_LGT=[[9,.05],[5.5,.12],[2.6,.85]];   // [raggio, opacità]: alone esterno, alone interno, luce · poi l'anima chiara
function xOrbLightsGlow(g,x0,y0){if(!M.orb||!M.orb.plat)return;const x1=x0+CH,y1=y0+CH;g.save();g.globalCompositeOperation='source-over';g.globalAlpha=1;const Q=(M.orb.ships||[]).filter(q=>xInT(q.x,q.y,q.L*.75,x0,y0));
 if(Q.length){const S=DC.S||1,t=mkCanvas(Math.round(CH*S)),h=t.getContext('2d');h.setTransform(S,0,0,S,-x0*S,-y0*S);for(const q of Q)xOrbShipLights(h,q);   // navi in costruzione: le loro luci, tranne dove una piattaforma copre la nave
  h.globalCompositeOperation='destination-out';h.fillStyle=h.strokeStyle='#000';for(const s of M.orb.plat)if(!s.ship&&s.bb[0]<x1+160&&s.bb[2]>x0-160&&s.bb[1]<y1+160&&s.bb[3]>y0-160)xOrbShape(h,s,36);
  g.drawImage(t,x0,y0,CH,CH);t.width=0}
 for(const s of M.orb.plat.concat([{_lp:xOrbExtPts(),bb:[EXT[0]-EXT_R-20,EXT[1]-EXT_R-20,EXT[0]+EXT_R+20,EXT[1]+EXT_R+20]}])){if(s.ship||!(s.bb[0]<x1+60&&s.bb[2]>x0-60&&s.bb[1]<y1+60&&s.bb[3]>y0-60))continue;   // + la corona dell'estrazione
  for(const l of xOrbLightPts(s)){if(l[0]<x0-12||l[0]>x1+12||l[1]<y0-12||l[1]>y1+12)continue;if(l[3]==null)l[3]=xOrbLitFree(l[0],l[1]);if(!l[3])continue;   /* solo quelle rimaste sul bordo: le altre le copre il ponte di una piattaforma vicina */
   const t=s.k?1:l[2],c=['0,230,255','255,90,74','255,170,40'][t],c2=['80,220,245','255,120,100','255,200,90'][t];   // bordi delle piattaforme: tutte rosse · corona dell'estrazione: azzurra e ambra
   for(const[r,a]of ORB_LGT)xc(g,l[0],l[1],r,'rgba('+(r<3?c2:c)+','+a+')');xc(g,l[0],l[1],1.3,t==1?'rgba(255,225,215,.7)':t==2?'rgba(255,240,210,.75)':'rgba(225,255,255,.7)')}}g.restore()}
async function orbGround(g,x0,y0){await xOrbImg();const PC=ORB_IMG.im?null:await xOrbProc();const x1=x0+CH,y1=y0+CH,sd=M.seed+91,[px,py,pr]=xOrbPlanet();
 xr(g,x0,y0,CH,CH,'#02030a');
 if(ORB_IMG.im){g.save();g.beginPath();g.rect(x0,y0,CH,CH);g.clip();g.translate(WW/2,WH/2);g.rotate((M.orb.rot|0)*XH);g.drawImage(ORB_IMG.im,-WW/2,-WH/2,WW,WH);g.restore()}
 else if(PC){g.save();g.beginPath();g.rect(x0,y0,CH,CH);g.clip();g.imageSmoothingEnabled=true;g.drawImage(PC,0,0,WW,WH);g.restore()}   // riserva: pianeta procedurale
 for(let cy=Math.floor(y0/48);cy<y1/48;cy++)for(let cx=Math.floor(x0/48);cx<x1/48;cx++){const h=hs(cx,cy,sd+3);if(h>.4)continue;const x=(cx+hs(cx,cy,sd+4))*48,y=(cy+hs(cx,cy,sd+5))*48;if(Math.hypot(x-px,y-py)<pr*1.03)continue;   // stelle (non davanti al pianeta)
  const s=.5+h*h*8;xc(g,x,y,s,h<.04?'#9fc8ff':h<.09?'#ffe0a0':'#ffffff');if(h<.025){g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1;g.beginPath();g.moveTo(x-9,y);g.lineTo(x+9,y);g.moveTo(x,y-9);g.lineTo(x,y+9);g.stroke()}}
 for(const q of M.orb.sats||[])if(xInT(q.x,q.y,160,x0,y0))xOrbSat(g,q);
 for(const q of M.orb.ships||[])if(xInT(q.x,q.y,q.L*.75,x0,y0)){xOrbShipBody(g,q);if(!duskOn())xOrbShipLights(g,q)}   // al crepuscolo le luci si dipingono alla fine, sopra il buio (xOrbLightsGlow)
 const P=(M.orb.plat||[]).filter(s=>!s.ship&&s.bb[0]<x1+160&&s.bb[2]>x0-160&&s.bb[1]<y1+160&&s.bb[3]>y0-160);if(!P.length)return;
 const L=(e,fs)=>{g.fillStyle=fs;g.strokeStyle=fs;for(const s of P)xOrbShape(g,s,e)};
 if(!_xhz){_xhz=document.createElement('canvas');_xhz.width=_xhz.height=32;const h=_xhz.getContext('2d');h.fillStyle='#1a1c20';h.fillRect(0,0,32,32);h.fillStyle='#d8b02a';for(const o of[-32,0,32]){h.beginPath();h.moveTo(o,0);h.lineTo(o+16,0);h.lineTo(o+48,32);h.lineTo(o+32,32);h.closePath();h.fill()}}
 L(36,'#14181e');L(30,g.createPattern(_xhz,'repeat'));L(22,'#2a313b');
 for(const s of P)for(const l of xOrbLightPts(s))xc(g,l[0],l[1],2.6,'#ff5a4a');   // luci di posizione sul bordo, tutte rosse (al crepuscolo ridipinte luminose da xOrbLightsGlow)
 L(14,xPat(g,'deck','#5a626e','#3a414c'));
 g.save();g.globalAlpha=.16;L(14,'#000000');g.restore();   // ponte un po' più scuro: le strade e i piazzali risaltano
 for(const s of P)if(s.cw){const a=s.pts[0],b=s.pts[1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,nx=-uy,ny=ux,hw=s.w/2+6;   // passerelle: corrimano e traversine
  g.strokeStyle='#8a929e';g.lineWidth=5;g.beginPath();for(const sd2 of[-1,1]){g.moveTo(a[0]+nx*hw*sd2,a[1]+ny*hw*sd2);g.lineTo(b[0]+nx*hw*sd2,b[1]+ny*hw*sd2)}g.stroke();
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;g.beginPath();for(let t=20;t<l;t+=40){const x=a[0]+ux*t,y=a[1]+uy*t;g.moveTo(x-nx*hw,y-ny*hw);g.lineTo(x+nx*hw,y+ny*hw)}g.stroke()}
 xOrbPads(g,x0,y0);
 g.fillStyle=g.strokeStyle='#000';g.lineWidth=1;g.lineCap=g.lineJoin='round'}   // niente motivi lasciati attivi per gli strati successivi
// pista di partenza: piazzole numerate delle navette (cerchio giallo, croce, segni di allineamento), cerchio d'atterraggio, frecce, scritta del settore
function xOrbPads(g,x0,y0){const O=M.orb;if(!O.pads&&!O.marks)return;
 for(const q of O.pads||[]){if(!xInT(q.x,q.y,q.r+40,x0,y0))continue;g.save();g.translate(q.x,q.y);g.rotate(q.a);
  g.fillStyle='rgba(20,24,30,.55)';g.beginPath();g.arc(0,0,q.r,0,TAU);g.fill();
  g.strokeStyle='#d8b02a';g.lineWidth=8;g.setLineDash([34,18]);g.beginPath();g.arc(0,0,q.r-8,0,TAU);g.stroke();g.setLineDash([]);
  g.strokeStyle='rgba(216,176,42,.55)';g.lineWidth=4;g.beginPath();g.arc(0,0,q.r*.55,0,TAU);g.moveTo(-q.r+20,0);g.lineTo(q.r-20,0);g.moveTo(0,-q.r+20);g.lineTo(0,q.r-20);g.stroke();
  for(const s of[-1,1]){g.fillStyle='#d8b02a';g.beginPath();g.moveTo(s*(q.r+6),0);g.lineTo(s*(q.r+26),-12);g.lineTo(s*(q.r+26),12);g.closePath();g.fill()}   // segni di allineamento
  g.save();g.translate(0,q.r*.78);g.rotate(baseAng(0)-q.a);g.fillStyle='rgba(235,240,245,.8)';g.font='bold 40px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(q.n).padStart(2,'0'),0,0);g.restore();
  for(let i=0;i<8;i++){const a=i*TAU/8+TAU/16;xc(g,Math.cos(a)*(q.r+14),Math.sin(a)*(q.r+14),3.4,i%2?'#ff5a4a':'#7fe8ff')}g.restore()}
 for(const k of O.marks||[]){
  if(k.k=='ring'){if(!xInT(k.x,k.y,k.r+30,x0,y0))continue;g.strokeStyle='rgba(127,232,255,.5)';g.lineWidth=10;g.beginPath();g.arc(k.x,k.y,k.r,0,TAU);g.stroke();
   g.strokeStyle='rgba(216,176,42,.7)';g.lineWidth=5;g.setLineDash([22,22]);g.beginPath();g.arc(k.x,k.y,k.r+18,0,TAU);g.stroke();g.setLineDash([]);
   g.fillStyle='rgba(216,176,42,.75)';for(let i=0;i<4;i++){const a=i*XH+XH/2;g.save();g.translate(k.x+Math.cos(a)*(k.r-26),k.y+Math.sin(a)*(k.r-26));g.rotate(a+Math.PI);g.beginPath();g.moveTo(-12,-14);g.lineTo(12,0);g.lineTo(-12,14);g.closePath();g.fill();g.restore()}}   // frecce verso il centro
  else if(k.k=='arr'){if(!xInT(k.p[0],k.p[1],90,x0,y0))continue;g.save();g.translate(k.p[0],k.p[1]);g.rotate(k.a);g.fillStyle='rgba(235,240,245,.55)';
   for(const d of[-34,10]){g.beginPath();g.moveTo(d,-26);g.lineTo(d+30,0);g.lineTo(d,26);g.lineTo(d+12,0);g.closePath();g.fill()}g.restore()}   // doppia freccia verso l'uscita
  else if(k.k=='txt'){if(!xInT(k.p[0],k.p[1],200,x0,y0))continue;g.save();g.translate(k.p[0],k.p[1]);g.rotate(k.a);g.fillStyle='rgba(216,176,42,.7)';g.font='bold 36px sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText(k.t,0,0);g.restore()}}}
// scafo in costruzione: lamiere da poppa fino a q.done, il resto a costole e longheroni; impalcatura gialla, saldature accese, motori a poppa
// NAVI IN COSTRUZIONE nel vuoto: corpo (xOrbShipBody: va al crepuscolo come le piattaforme, è anche la maschera di duskVoidPut) e luci (xOrbShipLights: ridipinte sopra il buio)
// lampade che le illuminano (mappa di luce del crepuscolo): xOrbShipLamps, registrate da duskExtra (AGbake.js) · tutto nello sfondo, dal seed della nave: in partita non costa nulla
const ORB_LIV=[['#c8402e','#e8d8c8'],['#2f7fd0','#dfe8f2'],['#d89a22','#2a2e36'],['#2fa07a','#e2efe8'],['#7a56c8','#e6def6']];   // livree: colore, contrasto
// mezza larghezza dello scafo alla distanza x dal centro
const xOrbHw=(L,W,x)=>{if(x<=L*.12)return W*(.42+.08*clamp((x+L/2)/(L*.62),0,1));let a=0,b=1;for(let i=0;i<14;i++){const t=(a+b)/2,u=1-t,X=u*u*L*.12+2*u*t*L*.36+t*t*L/2;if(X<x)a=t;else b=t}const u=1-a;return u*u*W*.5+2*u*a*W*.5};
function xOrbHull(g,L,W){g.beginPath();g.moveTo(L/2,0);g.quadraticCurveTo(L*.36,-W*.5,L*.12,-W/2);g.lineTo(-L/2,-W*.42);g.lineTo(-L/2,W*.42);g.lineTo(L*.12,W/2);g.quadraticCurveTo(L*.36,W*.5,L/2,0);g.closePath()}
const xOrbGan=q=>{const xd=-q.L/2+q.L*q.done;return[xd+q.L*.06,Math.min(q.L*.4,xd+q.L*.3)]};   // gru a portale: una sul fronte dei lavori, una più avanti
function xOrbShipBody(g,q){const L=q.L,W=q.W,H=(i,k)=>hs(i,q.s,k),xd=-L/2+L*q.done,hw=x=>xOrbHw(L,W,x),lv=ORB_LIV[q.s%ORB_LIV.length],sy=W*.75,sx=-L*.55,ex=L*.55;
 g.save();g.translate(q.x,q.y);g.rotate(q.a);g.lineCap='butt';g.lineJoin='round';
 // bacino: due travi a traliccio ai lati, bracci d'attracco, passerelle con ringhiera
 const np=Math.max(5,Math.round((ex-sx)/80)),pw=(ex-sx)/np;
 for(const sd of[-1,1]){const y=sy*sd;xr(g,sx,y-9,ex-sx,18,'#171b22');g.strokeStyle='#8f7a34';g.lineWidth=2;g.beginPath();for(let i=0;i<np*2;i++){const x=sx+i*pw/2;g.moveTo(x,y-(i%2?-6:6));g.lineTo(x+pw/2,y-(i%2?6:-6))}g.stroke();
  xr(g,sx,y-9,ex-sx,3,'#c79f33');xr(g,sx,y+6,ex-sx,3,'#c79f33');
  for(let i=0;i<=np;i++){const x=sx+i*pw;xr(g,x-5,y-10,10,20,'#3c434e');xr(g,x-3,y-8,6,16,'#5b6472');
   if(x>L*.47||x<-L*.5||i%2)continue;const h=hw(x),y1=(h-3)*sd,y0=y-9*sd,a=Math.min(y0,y1),l=Math.abs(y0-y1);   // braccio fino allo scafo
   xr(g,x-7,a,14,l,'#20252d');xr(g,x-5,a,10,l,'#4c5563');g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;g.beginPath();for(let v=6;v<l;v+=8){g.moveTo(x-5,a+v);g.lineTo(x+5,a+v)}g.stroke();xr(g,x-9,y1-4,18,8,'#d2a42e')}
  for(let i=0;i<np;i++)if(H(i,30+sd)<.3){const x=sx+(i+.5)*pw,c=CONT_COL[(H(i,33+sd)*CONT_COL.length)|0];xr(g,x-17,y-7,34,14,'#0c0e12');xr(g,x-16,y-6,32,12,c);g.fillStyle='rgba(0,0,0,.28)';for(let v=-12;v<16;v+=5)g.fillRect(x+v,y-6,1.4,12)}}   // container in attesa sulle travi
 for(const x of[sx,ex-6]){xr(g,x,-sy,6,sy*2,'#2b313a');xr(g,x+1.5,-sy,3,sy*2,'#8f7a34')}
 // ugelli dei motori
 const ne=W>230?4:3;for(let i=0;i<ne;i++){const y=(i-(ne-1)/2)*W*.8/ne,r=W*.3/ne+3;g.fillStyle='#191d24';g.beginPath();g.moveTo(-L/2+4,y-r*.75);g.lineTo(-L/2-r*1.25,y-r);g.lineTo(-L/2-r*1.25,y+r);g.lineTo(-L/2+4,y+r*.75);g.closePath();g.fill();
  g.fillStyle='#565f6d';g.beginPath();g.moveTo(-L/2+4,y-r*.6);g.lineTo(-L/2-r*1.1,y-r*.82);g.lineTo(-L/2-r*1.1,y+r*.82);g.lineTo(-L/2+4,y+r*.6);g.closePath();g.fill();
  g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1.6;g.beginPath();for(const k of[.25,.55,.85]){g.moveTo(-L/2-r*k,y-r*.8);g.lineTo(-L/2-r*k,y+r*.8)}g.stroke();xr(g,-L/2-r*1.25,y-r,3,r*2,'#a08a5a')}
 // scafo aperto: interno buio, ponti, paratie, costole curve, tubi, reattore
 xOrbHull(g,L,W);g.fillStyle='#0b0f16';g.fill();g.save();xOrbHull(g,L,W);g.clip();
 for(let i=0,x=xd;x<L/2;i++,x+=66){xr(g,x+4,-W/2,58,W,i%2?'#121822':'#161d28');if(H(i,41)<.6)xr(g,x+10,-W*.12+(H(i,42)-.5)*W*.3,34,W*.16,['#3a2c22','#233447','#2c3a2e'][(H(i,43)*3)|0])}   // locali interni
 const xr0=Math.min(L*.3,xd+L*.13);xc(g,xr0,0,W*.13,'#262e3a');xc(g,xr0,0,W*.1,'#46525f');xc(g,xr0,0,W*.06,'#1d5668');   // nocciolo del reattore
 for(const[y,c]of[[-W*.33,'#7a4a2a'],[-W*.3,'#3f5f74'],[W*.31,'#7a4a2a'],[W*.345,'#4f6a3c']])xr(g,xd,y,L/2-xd,3.5,c);   // condotte
 g.strokeStyle='#5e6876';g.lineWidth=5;g.beginPath();for(const y of[-W*.22,W*.22]){g.moveTo(xd,y);g.lineTo(L/2,y*.2)}g.moveTo(xd,0);g.lineTo(L/2,0);g.stroke();
 for(let x=xd+18;x<L/2-8;x+=34){const h=hw(x);g.strokeStyle='#10141a';g.lineWidth=8;g.beginPath();g.moveTo(x-6,-h);g.quadraticCurveTo(x+9,0,x-6,h);g.stroke();g.strokeStyle='#6d7887';g.lineWidth=4.5;g.stroke();g.strokeStyle='rgba(200,215,235,.35)';g.lineWidth=1.2;g.stroke()}   // costole
 for(let i=0;i<16;i++){const x=xd+Math.pow(H(i,50),1.7)*(L*.46-xd),h=hw(x),w=26+H(i,51)*34,e=14+H(i,52)*W*.12,y=(H(i,53)*2-1)*(h-e*.6);   // lamiere già montate, col fondo antiruggine
  xr(g,x-1,y-e/2-1,w+2,e+2,'#0d1015');xr(g,x,y-e/2,w,e,['#8a4a32','#7d8a4a','#707987','#8d95a2'][(H(i,54)*4)|0]);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;g.strokeRect(x+3,y-e/2+3,w-6,e-6)}
 // parte finita: lamiere di toni diversi, volume (chiara al centro, scura ai bordi), corazze, livrea
 const nx=Math.max(3,Math.round((xd+L/2)/44)),cw=(xd+L/2)/nx,ny=8,ch=W/ny;
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const t=H(i*9+j,60);xr(g,-L/2+i*cw,-W/2+j*ch,cw+.6,ch+.6,t<.12?'#66707e':t<.5?'#7f8896':t<.88?'#88919f':'#99a2af')}
 const gr=g.createLinearGradient(0,-W/2,0,W/2);for(const[k,c]of[[0,'rgba(8,12,22,.6)'],[.2,'rgba(8,12,22,.16)'],[.42,'rgba(255,255,255,.16)'],[.58,'rgba(255,255,255,.06)'],[.8,'rgba(8,12,22,.24)'],[1,'rgba(8,12,22,.68)']])gr.addColorStop(k,c);g.fillStyle=gr;g.fillRect(-L/2,-W/2,xd+L/2,W);
 g.strokeStyle='rgba(10,13,20,.5)';g.lineWidth=1.4;g.beginPath();for(let i=1;i<nx;i++){const x=-L/2+i*cw;g.moveTo(x,-W/2);g.lineTo(x,W/2)}for(let j=1;j<ny;j++){g.moveTo(-L/2,-W/2+j*ch);g.lineTo(xd,-W/2+j*ch)}g.stroke();
 g.fillStyle='rgba(225,235,250,.35)';for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=-L/2+i*cw,y=-W/2+j*ch;g.fillRect(x+4,y+4,1.6,1.6);g.fillRect(x+cw-6,y+ch-6,1.6,1.6)}   // rivetti
 for(const sd of[-1,1]){const y=sd*W*.27;xr(g,-L/2,y-W*.035,xd+L/2,W*.07,lv[0]);xr(g,-L/2,y+sd*W*.048-1.5,xd+L/2,3,lv[1]);g.fillStyle='rgba(0,0,0,.22)';for(let i=1;i<nx;i++)g.fillRect(-L/2+i*cw-1,y-W*.035,2,W*.07)}   // fasce della livrea
 xr(g,-L/2,-W*.075,xd+L/2-10,W*.15,'#4a5361');xr(g,-L/2,-W*.06,xd+L/2-14,W*.12,'#6f7988');xr(g,-L/2,-W*.06,xd+L/2-14,3,'rgba(235,242,255,.35)');   // dorsale
 for(let i=0,x=-L/2+18;x<xd-34;x+=52,i++){const t=H(i,70);   // sulla dorsale: prese d'aria, portelli, sensori
  if(t<.4){xr(g,x,-W*.045,30,W*.09,'#1c2129');g.fillStyle='#4f5967';for(let v=3;v<28;v+=5)g.fillRect(x+v,-W*.045,2,W*.09)}
  else if(t<.7){xc(g,x+14,0,W*.04+2,'#2a313b');xc(g,x+14,0,W*.032+1,'#a3acb9');g.strokeStyle='#2a313b';g.lineWidth=1.5;g.beginPath();g.moveTo(x+8,0);g.lineTo(x+20,0);g.stroke()}
  else{xr(g,x+2,-W*.035,24,W*.07,lv[0]);xr(g,x+6,-W*.02,16,W*.04,'#20262f')}}
 for(let i=0;i<Math.round(L*q.done/70);i++){const x=-L/2+26+H(i,75)*(xd+L/2-70),sd=i%2?1:-1,y=sd*W*(.15+H(i,76)*.05);xr(g,x+2,y-6+2,26,12,'rgba(0,0,0,.35)');xr(g,x,y-6,26,12,'#565f6d');xr(g,x+2,y-4,22,3,'#a8b1be')}   // casse di servizio
 // stiva aperta con i container
 if(q.done>.42){const bx=-L*.3,bw=L*.1,bh=W*.2,y=W*.4>60?0:0;xr(g,bx-4,y-bh/2-4,bw+8,bh+8,'#d2a42e');xr(g,bx-2,y-bh/2-2,bw+4,bh+4,'#14181f');const k=Math.max(2,bw/24|0);for(let i=0;i<k;i++)for(let j=0;j<2;j++)if(H(i*2+j,80)<.85)xr(g,bx+2+i*bw/k,y-bh/2+2+j*bh/2,bw/k-3,bh/2-4,CONT_COL[(H(i*2+j,81)*CONT_COL.length)|0])}
 // torrette binate
 for(let i=0;i<2;i++){const x=-L*.42+i*L*.26;if(x>xd-40)continue;for(const sd of[-1,1]){const y=sd*W*.36,r=Math.min(13,W*.05);xc(g,x+2,y+3,r+2,'rgba(0,0,0,.4)');xc(g,x,y,r+2,'#262d37');xc(g,x,y,r,'#939daa');xr(g,x+2,y-r*.5,r*2.1,3,'#2b323c');xr(g,x+2,y+r*.5-3,r*2.1,3,'#2b323c');xc(g,x,y,r*.4,lv[0])}}
 // plancia (se la costruzione c'è arrivata)
 if(q.done>.5){const x=Math.min(xd-46,-L*.03),r=W*.13;xr(g,x-r*1.4+4,-r+6,r*2.6,r*2,'rgba(0,0,0,.35)');g.fillStyle='#2b323c';g.beginPath();g.moveTo(x-r*1.4,-r);g.lineTo(x+r*.7,-r);g.lineTo(x+r*1.4,-r*.4);g.lineTo(x+r*1.4,r*.4);g.lineTo(x+r*.7,r);g.lineTo(x-r*1.4,r);g.closePath();g.fill();
  g.fillStyle='#a9b2bf';g.beginPath();g.moveTo(x-r*1.3,-r*.86);g.lineTo(x+r*.62,-r*.86);g.lineTo(x+r*1.1,-r*.34);g.lineTo(x+r*1.1,r*.34);g.lineTo(x+r*.62,r*.86);g.lineTo(x-r*1.3,r*.86);g.closePath();g.fill();xr(g,x-r*1.1,-r*.5,r*1.2,r,lv[0]);xr(g,x-r*.95,-r*.36,r*.9,r*.72,'#5c6675');
  g.strokeStyle='#d5dce6';g.lineWidth=1.6;g.beginPath();g.moveTo(x-r*.5,0);g.lineTo(x-r*1.9,-r*.6);g.moveTo(x-r*.5,0);g.lineTo(x-r*1.9,r*.6);g.stroke();xc(g,x-r*.5,0,r*.22,'#e4e9f0')}
 // sigla sulla fiancata
 {const t='NX-'+(100+q.s%900),fs=Math.max(12,W*.085);g.font='bold '+fs+'px monospace';g.textAlign='left';g.textBaseline='middle';g.fillStyle='rgba(20,25,34,.75)';g.fillText(t,-L/2+22,-W*.185);g.save();g.translate(-L/2+22+g.measureText(t).width,W*.185);g.rotate(Math.PI);g.fillText(t,0,0);g.restore()}
 // fronte dei lavori: bordo tagliato a zig-zag, fascia di pericolo
 g.save();g.beginPath();g.rect(xd-13,-W/2,9,W);g.clip();xr(g,xd-13,-W/2,9,W,'#191b1f');g.fillStyle='#d8b02a';for(let y=-W/2-12;y<W/2+12;y+=16){g.beginPath();g.moveTo(xd-13,y);g.lineTo(xd-4,y+8);g.lineTo(xd-4,y+16);g.lineTo(xd-13,y+8);g.fill()}g.restore();
 for(let i=0;i<14;i++){const y=-W/2+i*W/14;xr(g,xd-4,y,4+H(i,90)*20,W/14+.5,i%3?'#7f8896':'#8a4a32')}
 g.restore();
 xOrbHull(g,L,W);g.strokeStyle='#12161d';g.lineWidth=5;g.stroke();g.save();g.beginPath();g.rect(-L/2-4,-W,xd+L/2+4,W*2);g.clip();xOrbHull(g,L,W);g.strokeStyle='#aab4c2';g.lineWidth=1.8;g.stroke();g.restore();
 // gru a portale sopra lo scafo, col carrello e una lamiera appesa
 xOrbGan(q).forEach((x,i)=>{xr(g,x+5,-sy,16,sy*2,'rgba(0,0,0,.35)');xr(g,x-9,-sy-12,18,sy*2+24,'#1b1f26');xr(g,x-7,-sy-10,14,sy*2+20,'#d09a2a');g.strokeStyle='#5a4212';g.lineWidth=2;g.beginPath();for(let y=-sy;y<sy-8;y+=20){g.moveTo(x-6,y);g.lineTo(x+6,y+10);g.lineTo(x-6,y+20)}g.stroke();
  for(const sd of[-1,1])xr(g,x-15,sy*sd-11,30,22,'#2b313a');const y=(H(i,95)-.5)*W*.7;xr(g,x-13,y-12,26,24,'#20252d');xr(g,x-10,y-9,20,18,'#8b95a3');
  if(i==0){xr(g,x+16,y-16,46,34,'rgba(0,0,0,.35)');xr(g,x+12,y-20,46,34,'#9aa3b0');g.strokeStyle='#3a424e';g.lineWidth=1.5;g.strokeRect(x+15,y-17,40,28);g.strokeStyle='#d5dce6';g.lineWidth=1.2;g.beginPath();g.moveTo(x+10,y);g.lineTo(x+20,y-14);g.moveTo(x+10,y);g.lineTo(x+20,y+8);g.stroke()}});
 // droni e navette da lavoro attorno allo scafo
 for(const d of xOrbShipDrones(q)){g.save();g.translate(d[0],d[1]);g.rotate(d[2]);xr(g,-9,-5,18,10,'#14181e');xr(g,-8,-4,15,8,d[3]?'#d09a2a':'#c4ccd6');xr(g,2,-3,5,6,'#1f4a5c');g.strokeStyle='#8b95a3';g.lineWidth=1.6;g.beginPath();g.moveTo(7,-4);g.lineTo(14,-7);g.moveTo(7,4);g.lineTo(14,7);g.stroke();g.restore()}
 g.restore()}
const xOrbShipDrones=q=>{const D=[];for(let i=0;i<5;i++){const u=hs(i,q.s,100),sd=i%2?1:-1,x=-q.L*.45+u*q.L*.88;D.push([x,sd*(xOrbHw(q.L,q.W,Math.min(x,q.L*.45))+q.W*.75)/2,hs(i,q.s,101)*TAU,i%3==0])}return D};
// saldature sul fronte dei lavori e fra le costole: [x, y, forza]
const xOrbShipWeld=q=>{const xd=-q.L/2+q.L*q.done,A=[];const n=q.L>750?3:2,k=clamp(q.W/240,.55,1);for(let i=0;i<n*2+1;i++){const x=i<n?xd+4+hs(i,q.s,5)*16:xd+hs(i,q.s,5)*(q.L*.4-xd),h=xOrbHw(q.L,q.W,x)*.85;A.push([x,i<n?((i+.2+hs(i,q.s,6)*.6)/n*2-1)*h:(hs(i,q.s,6)*2-1)*h,(.6+hs(i,q.s,7)*.4)*k])}return A};   // ben distanziate: su una nave piccola meno e più deboli
// lampade nel mondo: fari bianchi sulle travi, ambra sui lavori, ciano sul reattore · [x, y, colore di DSK_COL, forza]
function xOrbShipLamps(q){const c=Math.cos(q.a),n=Math.sin(q.a),A=[],xd=-q.L/2+q.L*q.done,add=(u,v,k,w)=>A.push([q.x+u*c-v*n,q.y+u*n+v*c,k,w]);
 const m=Math.max(3,Math.round(q.L/190));for(let i=0;i<=m;i++)for(const sd of[-1,1])add(-q.L*.5+i*q.L/m,sd*q.W*.6,3,.85);   // un po' all'interno delle travi: la luce cade sullo scafo
 for(let u=-q.L*.4;u<xd-30;u+=210)add(u,0,3,.75);
 for(const w of xOrbShipWeld(q).slice(0,q.L>750?3:2))add(w[0],w[1],0,.75*w[2]);
 add(Math.min(q.L*.3,xd+q.L*.13),0,1,.9*clamp(q.W/220,.5,1));return A}
function xOrbShipLights(g,q){const L=q.L,W=q.W,H=(i,k)=>hs(i,q.s,k),xd=-L/2+L*q.done,sy=W*.75,sx=-L*.55,ex=L*.55;g.save();g.translate(q.x,q.y);g.rotate(q.a);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 const gl=(x,y,r,rgb,a)=>{const G0=g.createRadialGradient(x,y,0,x,y,r);G0.addColorStop(0,'rgba('+rgb+','+a+')');G0.addColorStop(.35,'rgba('+rgb+','+a*.35+')');G0.addColorStop(1,'rgba('+rgb+',0)');g.save();g.globalCompositeOperation='lighter';g.fillStyle=G0;g.fillRect(x-r,y-r,2*r,2*r);g.restore()};
 // progetto olografico della parte che manca: contorno e sezioni ciano tratteggiati
 g.save();g.beginPath();g.rect(xd,-W,L,W*2);g.clip();xOrbHull(g,L+10,W+10);g.strokeStyle='rgba(90,225,255,.16)';g.lineWidth=7;g.stroke();g.strokeStyle='rgba(140,240,255,.7)';g.lineWidth=1.5;g.setLineDash([12,7]);g.stroke();g.setLineDash([]);g.restore();
 // oblò lungo le fiancate e finestre della plancia
 for(const sd of[-1,1])for(let i=0,x=-L/2+14;x<xd-20;x+=11,i++){const t=H(i,110+sd);if(t>.62)continue;const y=sd*(xOrbHw(L,W,x)-W*.055);g.fillStyle=t<.42?'#ffd79a':'#9beaff';g.fillRect(x,y-1.6,5,3.2)}
 for(const sd of[-1,1])for(let i=0,x=-L/2+20;x<xd-26;x+=17,i++)if(H(i,114+sd)<.35){g.fillStyle='#ffe2b0';g.fillRect(x,sd*W*.115-1.2,4,2.4)}
 if(q.done>.5){const x=Math.min(xd-46,-L*.03),r=W*.13;g.strokeStyle='#9beaff';g.lineWidth=3;g.setLineDash([6,3]);g.beginPath();g.moveTo(x+r*.66,-r*.74);g.lineTo(x+r*1.02,-r*.32);g.lineTo(x+r*1.02,r*.32);g.lineTo(x+r*.66,r*.74);g.stroke();g.setLineDash([]);gl(x+r,0,r*1.6,'110,220,255',.35);xc(g,x-r*1.9,-r*.6,2,'#ff6a55');xc(g,x-r*1.9,r*.6,2,'#ff6a55')}
 // motori in prova: bagliore azzurro negli ugelli
 const ne=W>230?4:3;for(let i=0;i<ne;i++){const y=(i-(ne-1)/2)*W*.8/ne,r=W*.3/ne+3;if(H(i,120)<.3)continue;gl(-L/2-r*1.3,y,r*2.2,'80,170,255',.55);g.fillStyle='#bfe6ff';g.beginPath();g.ellipse(-L/2-r*1.2,y,2.6,r*.6,0,0,TAU);g.fill()}
 {const x=Math.min(L*.3,xd+L*.13);gl(x,0,W*.24,'70,214,236',.5);xc(g,x,0,W*.035,'#d8fbff')}   // reattore acceso
 // saldature: lampo, raggi, scintille
 xOrbShipWeld(q).forEach(([x,y,f],i)=>{gl(x,y,34*f+10,'255,190,110',.55*f);gl(x,y,5+8*f,'200,225,255',.8);g.strokeStyle='rgba(255,225,170,.85)';g.lineWidth=1;g.beginPath();for(let k=0;k<7;k++){const a=H(i*7+k,130)*TAU,r=5+H(i*7+k,131)*14*f;g.moveTo(x+Math.cos(a)*3,y+Math.sin(a)*3);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.stroke();xc(g,x,y,2.2,'#ffffff')});
 // fari sulle travi, luci d'ingombro (verde a dritta, rosso a sinistra), lampeggianti ambra sulle gru, droni
 const m=Math.max(3,Math.round(L/190));for(let i=0;i<=m;i++)for(const sd of[-1,1]){const x=-L*.5+i*L/m,y=sd*(sy-11);gl(x,y,30,'196,214,236',.45);xr(g,x-4,y-1.5,8,3,'#f4f8ff')}
 for(const sd of[-1,1])for(let i=0;i<=6;i++){const x=sx+i*(ex-sx)/6;gl(x,sy*sd,13,sd>0?'70,255,130':'255,80,70',.5);xc(g,x,sy*sd,2.4,sd>0?'#a8ffc4':'#ffb0a4')}
 for(const x of xOrbGan(q))for(const sd of[-1,1]){gl(x,sy*sd,20,'255,180,60',.6);xc(g,x,sy*sd,3,'#ffe6b0')}
 for(const d of xOrbShipDrones(q)){gl(d[0]+Math.cos(d[2])*10,d[1]+Math.sin(d[2])*10,18,'190,225,255',.5);xc(g,d[0]-Math.cos(d[2])*8,d[1]-Math.sin(d[2])*8,1.8,'#ff7a5a')}
 gl(L/2,0,18,'255,255,255',.5);xc(g,L/2,0,2.6,'#ffffff');g.restore()}
// nave completa (vista dalle finestre e dal vuoto degli interni): lì lo sfondo resta luminoso, quindi il buio si stende solo sullo scafo
function xOrbShip(g,q){xOrbShipBody(g,q);if(duskOn()){g.save();g.translate(q.x,q.y);g.rotate(q.a);xOrbHull(g,q.L,q.W);g.fillStyle='rgba(8,12,28,.5)';g.fill();g.restore()}xOrbShipLights(g,q)}
// satelliti nel vuoto (solo sfondo: dipinti una volta al caricamento, in partita non costano nulla) · 6 modelli scelti dal seme q.s: telecomunicazioni, telescopio, radar, stazione abitata, militare, osservatorio a specchi
// ingombro di ogni modello: entro 90 px dal centro (prima della scala q.sz) · luce da nord-ovest come il resto
// scelta fatta una volta per mappa: niente satelliti sovrapposti (il secondo non si dipinge) e modelli a rotazione, così in ogni mappa si vedono tutti
function xOrbSatSet(){const A=M.orb&&M.orb.sats;if(!A||A.ok)return;A.ok=1;let n=(M.seed|0)%6;const L=[];for(const q of A){if(L.some(z=>Math.hypot(z.x-q.x,z.y-q.y)<230)){q.no=1;continue}q.ty=n++%6;L.push(q)}}
function xOrbSat(g,q){xOrbSatSet();if(q.no)return;const H=k=>hs(q.s|0,k,6101),K='#0a0d12',LG=bLG,S=enSh,ty=q.ty!=null?q.ty:(q.s|0)%6,fo=H(1)<.6?['#7a5a18','#d8a838','#fff0b0','#a87820']:['#5a6068','#b8bec6','#ffffff','#7a828c'],ac=['#e0402e','#2a7ad8','#ff9a2a','#3aa868'][(H(2)*4)|0];
 g.save();g.translate(q.x,q.y);g.rotate(q.a);g.scale(q.sz,q.sz);g.lineJoin='round';g.lineCap='round';
 const ln=(P,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()},
  box=(x,y,w,h,r,C)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=LG(g,x,y,x+w*.3,y+h,C);g.fill();g.strokeStyle=K;g.lineWidth=1;g.stroke()},
  rod=(x0,y0,x1,y1,w)=>{ln([[x0,y0],[x1,y1]],K,w+1.4);ln([[x0,y0],[x1,y1]],'#8a939e',w);ln([[x0-.4,y0-.4],[x1-.4,y1-.4]],'rgba(255,255,255,.45)',w*.3)},
  lamp=(x,y,rgb)=>{const G=g.createRadialGradient(x,y,0,x,y,7);G.addColorStop(0,'rgba('+rgb+',.75)');G.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=G;g.fillRect(x-7,y-7,14,14);xc(g,x,y,1.3,'rgb('+rgb+')');xc(g,x,y,.6,'#ffffff')},
  foil=(x,y,w,h,k)=>{box(x,y,w,h,2,fo);g.save();g.beginPath();g.rect(x+1,y+1,w-2,h-2);g.clip();for(let i=0;i<w*h/22;i++){const u=x+H(k+i)*w,v=y+H(k+i+60)*h,r=1.5+H(k+i+120)*3.5;g.fillStyle=i%2?'rgba(255,250,215,.34)':'rgba(60,36,6,.3)';g.beginPath();g.moveTo(u-r,v);g.lineTo(u+r*.3,v-r);g.lineTo(u+r,v+r*.6);g.closePath();g.fill()}g.restore()},   // pellicola termica spiegazzata
  // pannello solare: cornice, celle con i contatti, sfumatura, riflesso, qualche cella guasta
  sol=(x,y,w,h,cx,cy,k)=>{xr(g,x-1.6,y-1.6,w+3.2,h+3.2,K);g.fillStyle='#aab2bc';g.fillRect(x-1,y-1,w+2,h+2);g.fillStyle=LG(g,x,y,x+w,y+h,['#3a72c4','#1c4388','#122a5c']);g.fillRect(x,y,w,h);const a=w/cx,b=h/cy;
   for(let i=0;i<cx;i++)for(let j=0;j<cy;j++){const v=H(k+i*13+j*7);g.fillStyle=v<.05?'rgba(6,8,14,.75)':v<.5?'rgba(120,180,255,.13)':'rgba(0,6,30,.16)';g.fillRect(x+i*a+.4,y+j*b+.4,a-.8,b-.8)}
   g.strokeStyle='rgba(170,205,255,.22)';g.lineWidth=.35;g.beginPath();for(let i=0;i<cx;i++)for(const f of[.33,.66]){g.moveTo(x+(i+f)*a,y);g.lineTo(x+(i+f)*a,y+h)}g.stroke();
   g.strokeStyle='rgba(205,222,242,.6)';g.lineWidth=.6;g.beginPath();for(let i=1;i<cx;i++){g.moveTo(x+i*a,y);g.lineTo(x+i*a,y+h)}for(let j=1;j<cy;j++){g.moveTo(x,y+j*b);g.lineTo(x+w,y+j*b)}g.stroke();
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const s=x+w*(.15+H(k+5)*.4);g.fillStyle='rgba(225,240,255,.2)';g.beginPath();g.moveTo(s,y);g.lineTo(s+h*.4,y);g.lineTo(s-h*.1,y+h);g.lineTo(s-h*.5,y+h);g.closePath();g.fill();g.restore()},
  // antenna parabolica vista da sopra: conca, spicchi, treppiede e illuminatore
  dish=(x,y,r)=>{xc(g,x+r*.12,y+r*.16,r,'rgba(0,0,0,.4)');xc(g,x,y,r+.8,K);const G=g.createRadialGradient(x+r*.35,y+r*.4,r*.1,x,y,r);G.addColorStop(0,'#ffffff');G.addColorStop(.6,'#c8ced6');G.addColorStop(1,'#7a838e');g.fillStyle=G;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
   g.strokeStyle='rgba(40,50,62,.32)';g.lineWidth=.5;const n=r>16?16:8;for(let i=0;i<n;i++){const a=i/n*TAU;g.beginPath();g.moveTo(x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.stroke()}for(const f of[.45,.72]){g.beginPath();g.arc(x,y,r*f,0,TAU);g.stroke()}
   for(let i=0;i<3;i++){const a=i*TAU/3+.5;ln([[x+Math.cos(a)*r*.85,y+Math.sin(a)*r*.85],[x,y]],'#3a434e',.9)}xc(g,x,y,r*.17+.6,K);xc(g,x,y,r*.17,ac);xc(g,x-r*.05,y-r*.05,r*.07,'#fff')};
 if(ty===0){   // TELECOMUNICAZIONI: corpo dorato, due ali da tre pannelli, tre parabole, propulsori
  for(const s of[-1,1]){rod(s*14,0,s*88,0,1.6);for(let i=0;i<3;i++)sol(s>0?20+i*23:-41-i*23,-17,21,34,4,6,200+i*40+(s>0?0:150));for(let i=0;i<4;i++)xc(g,s*(19+i*23),0,1.5,'#dfe4ea')}
  rod(0,-16,0,-27,1.8);rod(0,16,9,27,1.8);foil(-14,-17,28,34,300);box(-9,-12,18,11,1.5,['#dfe4ea','#aab2bc','#6a737e']);for(let i=0;i<4;i++)xr(g,-7+i*4,-10.5,2.4,8,'#2a323c');box(-9,2,18,11,1.5,['#4a545f','#2a323c','#1a2028']);
  xr(g,-7,4,6,2,ac);for(let i=0;i<5;i++)xc(g,1+i*1.7,10,.6,i%2?'#7dff8a':'#ffd23f');for(const s of[-1,1])box(s*12-2.5,-21,5,5,1,['#7a838e','#3a434e']);
  dish(0,-31,12);dish(11,29,8.5);dish(-13,22,6);lamp(-13,-16,'255,70,60');lamp(13,16,'90,255,140')}
 else if(ty===1){   // TELESCOPIO: tubo con gli anelli, bocca con lo specchio, sportello aperto, ali ai lati, vano strumenti
  for(const s of[-1,1]){rod(-8,s*13,-8,s*30,1.6);sol(-35,s>0?30:-54,54,24,9,4,400+(s>0?0:120))}
  g.save();g.translate(66,-19);g.rotate(-.75);g.fillStyle=LG(g,-4,0,4,0,['#e8edf2','#7a838e']);g.beginPath();g.ellipse(0,0,4.5,15,0,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=1;g.stroke();g.restore();rod(56,-13,61,-14,1.4);   // sportello
  box(-28,-15,86,30,4,['#a8b0ba','#ffffff','#c4cbd3','#69727d']);for(let x=-20;x<52;x+=9){ln([[x,-14],[x,14]],'rgba(30,40,52,.4)',.8);ln([[x+1,-14],[x+1,14]],'rgba(255,255,255,.5)',.5)}
  xr(g,-27,-3,84,1.1,ac);g.fillStyle='rgba(30,40,52,.6)';for(let i=0;i<9;i++)g.fillRect(-16+i*8,6,3.4,2);   // fascia e portelli
  g.fillStyle='#0a0f18';g.beginPath();g.ellipse(58,0,6,15,0,0,TAU);g.fill();g.strokeStyle='#dfe4ea';g.lineWidth=1.6;g.stroke();const G=g.createRadialGradient(57,-3,0,58,0,11);G.addColorStop(0,'#c8f0ff');G.addColorStop(.5,'#3a86b8');G.addColorStop(1,'#0c2238');g.fillStyle=G;g.beginPath();g.ellipse(58,0,4,11,0,0,TAU);g.fill();
  foil(-54,-18,28,36,500);for(const v of[-11,0,11])box(-50,v-3.6,13,7.2,1.2,['#5a646f','#2a323c']);box(-61,-9,8,18,2,['#8a939e','#4a545f']);rod(-40,17,-52,34,1.3);dish(-53,37,7.5);lamp(-60,-8,'255,70,60');lamp(-60,8,'90,255,140')}
 else if(ty===2){   // RADAR: grande riflettore a rete, braccio reticolare, corpo e ala unica
  rod(-12,0,-86,0,1.6);for(let i=0;i<3;i++)sol(-40-i*22,-14,20,28,4,5,600+i*40);
  const R=34,cx=48;for(let i=0;i<12;i++){const a=i/12*TAU,b=(i+1)/12*TAU;g.fillStyle=i%2?'rgba(214,176,84,.34)':'rgba(240,206,120,.42)';g.beginPath();g.moveTo(cx,0);g.lineTo(cx+Math.cos(a)*R,Math.sin(a)*R);g.quadraticCurveTo(cx+Math.cos((a+b)/2)*R*.9,Math.sin((a+b)/2)*R*.9,cx+Math.cos(b)*R,Math.sin(b)*R);g.closePath();g.fill()}
  g.strokeStyle='rgba(255,232,170,.4)';g.lineWidth=.45;for(let k=1;k<7;k++){g.beginPath();for(let i=0;i<=12;i++){const a=i/12*TAU,r=R*k/7;g.lineTo(cx+Math.cos(a)*r,Math.sin(a)*r)}g.stroke()}   // rete dorata
  for(let i=0;i<12;i++){const a=i/12*TAU,x=cx+Math.cos(a)*R,y=Math.sin(a)*R;ln([[cx,0],[x,y]],'#d8dee6',.9);xc(g,x,y,1.4,'#f4f6f8')}
  ln([[12,-4],[cx,-4]],'#9aa4af',1.2);ln([[12,4],[cx,4]],'#9aa4af',1.2);for(let x=12;x<cx-4;x+=6)ln([[x,-4],[x+3,4],[x+6,-4]],'#dfe4ea',.7);xc(g,cx,0,6,K);xc(g,cx,0,5,'#c8ced6');xc(g,cx,0,2.4,ac);
  foil(-14,-14,28,28,700);box(-8,-8,16,16,2,['#e4e8ec','#a8b0ba','#5a646f']);xc(g,0,0,5,'#1a222c');xc(g,0,0,3.6,'#2f6c94');xc(g,-1.2,-1.2,1.2,'#e8f8ff');rod(-6,-14,-13,-34,1);rod(6,14,0,36,1);xc(g,-13,-34,1.6,'#fff');dish(0,37,5.5);lamp(-12,-13,'255,70,60');lamp(-12,13,'90,255,140')}
 else if(ty===3){   // STAZIONE ABITATA: moduli cilindrici in croce, oblò accesi, quattro ali, radiatori, capsula attraccata
  rod(0,-60,0,60,2.4);for(const y of[-48,48])for(const s of[-1,1]){rod(0,y,s*66,y,1.4);sol(s>0?8:-64,y-10,56,20,8,3,800+y+(s>0?0:90))}
  for(const s of[-1,1]){rod(s*14,-19,s*46,-19,1.2);rod(s*19,-19,s*19,-7,1.2)}   // supporti dei radiatori
  for(const s of[-1,1])for(let i=0;i<3;i++){xr(g,s>0?20+i*9:-28-i*9,-25,7.6,12,K);g.fillStyle=LG(g,0,-25,0,-13,['#ffffff','#b8c4d0']);g.fillRect(s>0?20.6+i*9:-27.4-i*9,-24.4,6.4,10.8)}   // radiatori bianchi
  const mod=(x,y,w,h,k)=>{const hz=w>h;g.beginPath();g.roundRect(x,y,w,h,Math.min(w,h)*.28);g.fillStyle=hz?LG(g,0,y,0,y+h,['#9aa4af','#ffffff','#c8ced6','#5e6873']):LG(g,x,0,x+w,0,['#9aa4af','#ffffff','#c8ced6','#5e6873']);g.fill();g.strokeStyle=K;g.lineWidth=1;g.stroke();
   for(let i=1,n=Math.max(2,Math.max(w,h)/11|0);i<n;i++){const u=i/n;ln(hz?[[x+w*u,y+1],[x+w*u,y+h-1]]:[[x+1,y+h*u],[x+w-1,y+h*u]],'rgba(30,40,52,.35)',.8);if(H(k+i)<.7)xc(g,hz?x+w*(u-.5/n):x+w/2,hz?y+h/2:y+h*(u-.5/n),1.5,H(k+i+20)<.75?'#ffe08a':'#8fe4ff')}};
  mod(-8,-36,16,72,900);mod(-58,-8,50,16,920);mod(8,-8,46,16,940);box(-11,-11,22,22,4,['#e4e8ec','#a8b0ba','#5a646f']);xc(g,0,0,6,K);xc(g,0,0,5,'#2f6c94');for(let i=0;i<6;i++){const a=i*TAU/6;ln([[0,0],[Math.cos(a)*5,Math.sin(a)*5]],'#c8ced6',.8)}xc(g,-1.5,-1.5,1.4,'rgba(255,255,255,.8)');   // cupola
  box(54,-5,5,10,1,['#5a646f','#2a323c']);g.beginPath();g.moveTo(59,-6);g.lineTo(70,-8);g.quadraticCurveTo(80,0,70,8);g.lineTo(59,6);g.closePath();g.fillStyle=LG(g,0,-8,0,8,['#f4f6f8','#a8b0ba','#4a545f']);g.fill();g.strokeStyle=K;g.lineWidth=1;g.stroke();xr(g,66,-3,3,6,'#2f6c94');   // capsula
  rod(-20,8,-26,24,1.2);dish(-27,27,6.5);xr(g,-46,-7,3,14,ac);lamp(-58,0,'255,255,255');lamp(0,-60,'255,70,60');lamp(0,60,'90,255,140')}
 else if(ty===4){   // MILITARE: corpo scuro sfaccettato, cannone a rotaia, ali inclinate, sensori, serbatoi, fascia di pericolo
  for(const s of[-1,1]){g.save();g.scale(1,s);rod(-10,12,-24,28,2);g.save();g.translate(-24,28);g.rotate(.32);sol(-26,0,48,19,8,3,1000+(s>0?0:140));sol(-26,22,48,19,8,3,1080+(s>0?0:140));g.restore();g.restore()}
  g.fillStyle=K;g.fillRect(18,-7,66,14);for(const s of[-1,1]){g.fillStyle=LG(g,0,s*4-2.5,0,s*4+2.5,['#8a939e','#4a545f','#262e38']);g.fillRect(18,s*4-2.4,64,4.8)}xr(g,18,-1.4,62,2.8,'#0c2a3a');for(let x=24;x<80;x+=9){xr(g,x,-7.5,3.4,15,'#39434e');xr(g,x+.6,-1,2.2,2,'#6fe8ff')}lamp(83,0,'120,230,255');   // rotaie con le bobine
  const P=[[26,-9],[14,-19],[-22,-19],[-36,-9],[-36,9],[-22,19],[14,19],[26,9]];bPlate(g,P,'#4a545c',1.4,.35);ln([[14,-19],[8,-8],[8,8],[14,19]],'rgba(0,0,0,.5)',1);ln([[-22,-19],[-16,-8],[-16,8],[-22,19]],'rgba(0,0,0,.5)',1);ln([[-16,-8],[8,-8]],'rgba(255,255,255,.18)',.8);ln([[-16,8],[8,8]],'rgba(0,0,0,.45)',.8);
  saHaz(g,10,-7,5,14,3);box(-13,-6,20,12,2,['#2f3943','#1a2028']);xc(g,-3,0,4.6,K);xc(g,-3,0,3.6,'#a82a20');xc(g,-4,-1,1.2,'#ffc8b8');for(const s of[-1,1]){box(-31,s*13-3,13,6,3,['#c8ced6','#7a838e','#3a434e']);for(let i=0;i<3;i++)xr(g,-10+i*6,s*13.5-1.5,4,3,'#14191f')}
  for(const y of[-5,5]){box(-43,y-3.4,8,6.8,1,['#7a838e','#2a323c']);xc(g,-43,y,2.2,'#ff9a4a')}rod(0,-19,4,-34,1);xc(g,4,-34,1.5,'#fff');lamp(-34,-8,'255,60,50');lamp(-34,8,'255,60,50')}
 else{   // OSSERVATORIO: scudo termico a losanga a più strati, specchio di esagoni dorati, specchio secondario su tre bracci
  for(let k=0;k<4;k++){const f=1-k*.09,C=[['#5a4a78','#2c2444'],['#8a6a9a','#4a3a62'],['#c0a0b8','#7a6484'],['#f0dce4','#a892ac']][k];g.fillStyle=LG(g,-60,-40,60,40,C);g.beginPath();g.moveTo(-86*f,k*1.2);g.lineTo(-20*f,-46*f);g.lineTo(62*f,-34*f);g.lineTo(84*f,k*1.2);g.lineTo(62*f,34*f);g.lineTo(-20*f,46*f);g.closePath();g.fill();g.strokeStyle='rgba(10,10,20,.75)';g.lineWidth=.8;g.stroke()}
  ln([[-62,3],[60,3]],'rgba(50,30,60,.3)',.8);for(const[x,y]of[[-20,-34],[-20,34],[45,-25],[45,25]])ln([[0,3],[x,y]],'rgba(50,30,60,.28)',.7);for(let i=0;i<14;i++){const x=-45+H(i+1200)*90,y=(H(i+1220)-.5)*44;ln([[x,y],[x+6,y+(H(i+1240)-.5)*5]],'rgba(255,255,255,.35)',.6)}   // pieghe del telo
  const r=7.2,hx=(x,y,R,c)=>{g.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6;g.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)}g.closePath();g.fillStyle=c;g.fill()};
  for(const pass of[0,1])for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){if(Math.abs(i+j)>2||(!i&&!j))continue;const x=i*r*1.5,y=(j+i/2)*r*1.732;if(!pass){hx(x+1.5,y+2,r+1.2,'rgba(0,0,0,.45)');continue}hx(x,y,r-.2,'#5a3e08');hx(x,y,r-.8,LG(g,x-r,y-r,x+r,y+r,['#fff2b8','#e8b43c','#9a6c14']));hx(x-1.4,y-1.6,r*.38,'rgba(255,255,255,'+(.15+H(i*5+j+1300)*.3).toFixed(2)+')')}
  xc(g,0,0,4,'#14181e');for(let i=0;i<3;i++){const a=i*TAU/3+Math.PI/6;ln([[Math.cos(a)*27,Math.sin(a)*27],[0,0]],K,2);ln([[Math.cos(a)*27,Math.sin(a)*27],[0,0]],'#aab2bc',1)}xc(g,0,0,5,K);xc(g,0,0,4,'#e8c050');xc(g,-1,-1,1.4,'#fff8d8');
  foil(-62,-7,15,14,1400);rod(-55,7,-60,20,1);dish(-61,22,5);lamp(-82,1,'255,70,60');lamp(80,1,'90,255,140')}
 g.restore()}

// --- disegni dei temi: alberi (cristalli di Tritone, alghe e coralli del fondale), pesci, sottomarini
// aloni dei cristalli di Tritone: disegnati tutti PRIMA dei cristalli (drawObstacles), così la luce di uno non sbiadisce il vicino · una piccola immagine per colore, si affievoliscono col danno
const XNEP_K=1.5,XNEP_LUM=.88;   // cristalli di Tritone: grandezza del DISEGNO (× raggio fisico o.r, l'ingombro non cambia) · luminosità del disegno (l'alone non cambia)
const XNEP_GLOW=1.85,XNEP_RGB=['60,205,255','190,80,255','40,255,175'],XNEP_IMG=[];   // raggio (× raggio del cristallo) · colori come in XTREE.nep
function nepGlowImg(t){let s=XNEP_IMG[t];if(s)return s;s=XNEP_IMG[t]=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),G=g.createRadialGradient(32,32,0,32,32,32),C=XNEP_RGB[t];
 for(const[p,a]of[[0,.6],[.3,.42],[.5,.22],[.75,.07],[1,0]])G.addColorStop(p,'rgba('+C+','+a+')');g.fillStyle=G;g.fillRect(0,0,64,64);return s}   // forte vicino al cristallo, sfuma a lungo
function nepGlows(L){const x1=camX+W/zoom,y1=camY+H/zoom;for(const o of L){const R=o.r*XNEP_GLOW;if(o.x+R<camX||o.y+R<camY||o.x-R>x1||o.y-R>y1)continue;
  ctx.globalAlpha=o.va*(.35+.65*o.hp/o.m);ctx.drawImage(nepGlowImg(XNEP_RGB[o.tn|0]?o.tn|0:0),o.x-R,o.y-R,2*R,2*R)}}
const XTREE={
 nep(c,o,f){const r=o.r*XNEP_K,x=o.x,y=o.y,hu=[192,280,162][o.tn|0],H=k=>hs(o.id|0,k,913),e=(.35+.65*f)*XNEP_LUM;   // cristallo LUMINOSO: emette luce, quindi treeSprite non lo scurisce al crepuscolo · e: luce che cala col danno
  c.fillStyle='hsl('+hu+',70%,'+(16+16*e)+'%)';c.beginPath();c.arc(x,y,r*.46,0,TAU);c.fill();
  const n=Math.max(3,Math.round((5+H(1)*3)*(.45+.55*f)));
  for(let i=0;i<n;i++){const a=i/n*TAU+H(i+2)*.8,Lh=r*(.55+H(i+12)*.5),w=r*(.15+H(i+22)*.1),ca=Math.cos(a),sa=Math.sin(a),nx=-sa*w,ny=ca*w,bx=x+ca*r*.1,by=y+sa*r*.1,mx=x+ca*Lh*.72,my=y+sa*Lh*.72,tx=x+ca*Lh,ty=y+sa*Lh;
   for(const s of[-1,1]){const l=(nx*s+ny*s)<0?1:0,gr=c.createLinearGradient(bx,by,tx,ty);   // due facce per punta: chiara verso la luce, più satura dall'altra parte
    gr.addColorStop(0,'hsl('+hu+',80%,'+(l?34:22)*e+'%)');gr.addColorStop(.7,'hsl('+hu+',85%,'+(l?52:37)*e+'%)');gr.addColorStop(1,'hsl('+hu+',90%,'+(l?68:52)*e+'%)');c.fillStyle=gr;
    c.beginPath();c.moveTo(bx,by);c.lineTo(bx+nx*s,by+ny*s);c.lineTo(mx+nx*.8*s,my+ny*.8*s);c.lineTo(tx,ty);c.closePath();c.fill()}
   c.strokeStyle='rgba(225,245,255,'+.42*e+')';c.lineWidth=1;c.beginPath();c.moveTo(bx,by);c.lineTo(tx,ty);c.stroke()}
  const k=c.createRadialGradient(x,y,0,x,y,r*.42);k.addColorStop(0,'rgba(255,255,255,'+.45*e+')');k.addColorStop(.4,'hsla('+hu+',100%,75%,'+.28*e+')');k.addColorStop(1,'hsla('+hu+',100%,70%,0)');c.fillStyle=k;c.beginPath();c.arc(x,y,r*.42,0,TAU);c.fill()},   // cuore acceso
 sea(c,o,f){const r=o.r,x=o.x,y=o.y,H=k=>hs(o.id|0,k,917),t=o.tn|0;
  c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(x+r*.35,y+r*.45,r*.85,r*.7,0,0,TAU);c.fill();c.lineCap='round';
  if(t==0){const n=6+(H(1)*3|0);for(let i=0;i<n;i++){const a=i/n*TAU+H(i+2),L=r*(.75+H(i+5)*.4),ca=Math.cos(a),sa=Math.sin(a),w=(H(i+9)-.5)*r*.7;   // alghe giganti: fronde dal piede, foglie e vescicole
    c.strokeStyle=f>.5?'#6a5a1e':'#4a3a18';c.lineWidth=2.2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+ca*L*.5-sa*w,y+sa*L*.5+ca*w,x+ca*L,y+sa*L);c.stroke();
    for(let k=1;k<5;k++){const u=k/5,px=x+ca*L*u-sa*w*u*(1-u)*2,py=y+sa*L*u+ca*w*u*(1-u)*2;c.fillStyle=k%2?'#5a7a24':'#6e8a2a';c.beginPath();c.ellipse(px,py,r*.16,r*.07,a+(k%2?.6:-.6),0,TAU);c.fill()}
    c.fillStyle='#c9b23a';c.beginPath();c.arc(x+ca*L,y+sa*L,r*.07,0,TAU);c.fill()}c.fillStyle='#3a3014';c.beginPath();c.arc(x,y,r*.16,0,TAU);c.fill()}
  else if(t==1){const col=['#e0405a','#ff8a3a','#b04ae0'][(o.id|0)%3],a0=H(1)*TAU,N=9,A=1.22,no=Math.round((1-f)*5);   // conchiglia a ventaglio: la cerniera sta sul bordo del cerchio fisico (raggio r) e ogni costola arriva al bordo opposto, così il disegno riempie l'ingombro
   c.save();c.lineJoin='round';c.translate(x,y);c.rotate(a0);c.translate(-r*.98,0);const pt=(a,k)=>{const L=2*r*.98*Math.cos(a)*k;return[Math.cos(a)*L,Math.sin(a)*L]};   // punto alla frazione k della costola di angolo a
   c.fillStyle=shade(col,-.4);for(const s of[-1,1]){c.beginPath();c.moveTo(r*.02,0);c.lineTo(r*.1,s*r*.4);c.lineTo(r*.46,s*r*.36);c.closePath();c.fill()}   // orecchie della cerniera
   const G=c.createRadialGradient(0,0,r*.1,0,0,r*1.96);G.addColorStop(0,shade(col,-.45));G.addColorStop(.45,col);G.addColorStop(.8,shade(col,.3));G.addColorStop(1,shade(col,-.1));
   for(let i=0;i<N;i++){if((i*4+(o.id|0))%N<no)continue;const b=-A+2*A*i/N,d=b+2*A/N,m=(b+d)/2,p=pt(b,.94),q=pt(m,1.06),z=pt(d,.94);   // spicchi dal bordo ondulato: col danno se ne perdono fino a 5
    c.fillStyle=G;c.beginPath();c.moveTo(0,0);c.lineTo(p[0],p[1]);c.quadraticCurveTo(q[0],q[1],z[0],z[1]);c.closePath();c.fill();c.strokeStyle='rgba(30,8,24,.5)';c.lineWidth=1;c.stroke();
    const h=pt(m,.9);c.strokeStyle='rgba(255,240,235,.4)';c.lineWidth=1.3;c.beginPath();c.moveTo(h[0]*.15,h[1]*.15);c.lineTo(h[0],h[1]);c.stroke();   // costola in luce
    c.strokeStyle='rgba(40,10,30,.28)';c.lineWidth=1;for(const k of[.45,.65,.82]){const u=pt(b,k),v=pt(d,k);c.beginPath();c.moveTo(u[0],u[1]);c.lineTo(v[0],v[1]);c.stroke()}}   // anelli di crescita
   c.fillStyle=shade(col,-.5);c.beginPath();c.arc(r*.1,0,r*.12,0,TAU);c.fill();c.restore()}
  else{const col=['#d8b46a','#e07a8a','#7ad0a0'][(o.id|0)%3];c.fillStyle=col;c.beginPath();c.arc(x,y,r*.8,0,TAU);c.fill();   // corallo a cervello
   c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=2;for(let i=0;i<6;i++){c.beginPath();const a=H(i+1)*TAU;c.arc(x+Math.cos(a)*r*.15,y+Math.sin(a)*r*.15,r*(.2+i*.1),a,a+2.4);c.stroke()}
   c.fillStyle='rgba(255,255,255,'+(.25*f)+')';c.beginPath();c.arc(x-r*.3,y-r*.3,r*.22,0,TAU);c.fill()}}};
// pesce visto dall'alto (prua verso +x), stessi colori degli omini: b corpo, h coda e strisce, fr fotogramma della coda
function xFish(b,h,fr){civSpr();const F=CIVS.f||(CIVS.f={}),k=(b*64+h)*2+fr;return F[k]||(F[k]=CIVS.mk(22,14,g=>{const c=CPAL[b],c2=CPAL[h],t=fr?2.5:-2.5;
 g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(2,2.5,6.5,3,0,0,TAU);g.fill();
 g.fillStyle=c2;g.beginPath();g.moveTo(-4.5,0);g.lineTo(-10,-4+t);g.lineTo(-8.5,t*.4);g.lineTo(-10,4+t);g.closePath();g.fill();   // coda
 g.beginPath();g.moveTo(-1.5,-2.5);g.lineTo(1.5,-5.5);g.lineTo(3,-2.3);g.closePath();g.fill();g.beginPath();g.moveTo(-1.5,2.5);g.lineTo(1.5,5.5);g.lineTo(3,2.3);g.closePath();g.fill();   // pinne
 g.fillStyle=c;g.strokeStyle='#111';g.lineWidth=.7;g.beginPath();g.ellipse(0,0,6.8,3.1,0,0,TAU);g.fill();g.stroke();
 g.strokeStyle=c2;g.lineWidth=1.1;g.beginPath();g.moveTo(-1.2,-2.8);g.lineTo(-1.2,2.8);g.moveTo(1.8,-2.9);g.lineTo(1.8,2.9);g.stroke();   // strisce
 g.fillStyle='#fff';g.beginPath();g.arc(4.3,-1.2,1,0,TAU);g.arc(4.3,1.2,1,0,TAU);g.fill();g.fillStyle='#000';g.beginPath();g.arc(4.6,-1.2,.5,0,TAU);g.arc(4.6,1.2,.5,0,TAU);g.fill()},CIV_SP,PED_Q))}
// sottomarini civili (fondale marino) al posto dei veicoli civili: [lunghezza, larghezza, stile] per tipo di CIV_VEH
const XSUB={berlina:[36,16,0],sportiva:[40,13,1],pickup:[42,18,2],furgone:[44,18,2],autobus:[68,22,3],camion:[62,22,2],jeep:[34,16,0],blindato:[50,22,4],polizia:[36,16,1],pompieri:[66,22,3],ambulanza:[44,18,2],militare:[60,22,4]};   // anche i mezzi di servizio
// (chi sceglie il disegno: xCivArt, più sotto con gli altri mezzi a tema)
function xSub(g,col,n){const[l,w,k]=XSUB[n]||[40,18,0],hl=l/2,hw=w/2,dk=xmix(col,'#000000',.4);
 g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(2,3,hl,hw,0,0,TAU);g.fill();
 g.fillStyle=dk;for(const s of[-1,1]){g.beginPath();g.moveTo(-hl+6,s*hw*.3);g.lineTo(-hl-2,s*(hw+3));g.lineTo(-hl+10,s*hw*.7);g.closePath();g.fill();g.beginPath();g.moveTo(hl*.15,s*hw*.8);g.lineTo(-hl*.05,s*(hw+3));g.lineTo(-hl*.25,s*hw*.8);g.closePath();g.fill()}   // pinne di coda e laterali
 xr(g,-hl-4,-hw*.55,5,hw*1.1,'#2a2e34');g.strokeStyle='rgba(210,230,240,.7)';g.lineWidth=1.3;g.beginPath();g.moveTo(-hl-2,-hw*.48);g.lineTo(-hl-2,hw*.48);g.stroke();   // elica intubata
 g.fillStyle=col;g.strokeStyle='#111';g.lineWidth=1.2;g.beginPath();g.ellipse(0,0,hl,hw,0,0,TAU);g.fill();g.stroke();
 g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.ellipse(-hl*.1,-hw*.38,hl*.7,hw*.22,0,0,TAU);g.fill();
 if(k==1){g.fillStyle='rgba(255,255,255,.55)';g.fillRect(-hl+4,-1,l-8,2)}
 if(k==2){xrr(g,-hl*.75,-hw*.62,hl*.9,hw*1.24,3,xmix(col,'#ffffff',.25));g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;g.strokeRect(-hl*.75,-hw*.62,hl*.9,hw*1.24)}   // capsula di carico
 if(k==3){for(let x=-hl*.6;x<hl*.4;x+=9){xc(g,x,-hw*.45,2,'#9fe8ff');xc(g,x,hw*.45,2,'#9fe8ff')}}   // oblò del sottomarino da trasporto
 if(k==4){g.fillStyle='#1a1d22';for(const s of[-1,1])g.fillRect(hl*.35,s*hw*.55-1.5,hl*.6,3);xc(g,-hl*.15,0,hw*.5,dk);g.strokeStyle='#111';g.lineWidth=1;g.stroke()}   // tubi lanciasiluri e torretta
 const gx=k==3?hl*.62:hl*.38;g.fillStyle='#8fdcff';g.strokeStyle='#111';g.lineWidth=1;g.beginPath();g.ellipse(gx,0,hw*.7,hw*.58,0,0,TAU);g.fill();g.stroke();xc(g,gx-hw*.18,-hw*.2,hw*.17,'rgba(255,255,255,.75)');   // cupola
 xc(g,hl-1,-hw*.42,1.6,'#fff6c0');xc(g,hl-1,hw*.42,1.6,'#fff6c0')}   // fari
// ===== CIVILI A TEMA: omini in tuta e mezzi civili degli ambienti alieni (campi ped, pa e veh di THEMES in AGmap.js) =====
// Tutto si disegna UNA volta su immagini pronte (CIVS.x per gli omini, CIVS.v e VEHS per i mezzi: si rifanno solo quando cambia il tema),
// quindi in partita il costo è identico a prima: un drawImage per omino o per mezzo. Stesse misure delle immagini normali: urti e colpi non cambiano.
// omini: in pianta, testa verso +x (come civPed) · b colore del vestito, h colore della testa (indici di CPAL) · fr passo · nra senza braccio destro (infiltrato armato)
const XPED_I={eva:1,evam:2,dive:3,crew:4,crewW:5},XPED_N=['','eva','evam','dive','crew','crewW'];
// disegno dell'omino i nel tema attuale: 0 normale, -1 pesce, altrimenti l'indice di XPED_I (i assente: unità omino, sempre il disegno principale)
function xPedK(i){const T=M&&THEMES[M.th|0];if(!T||!T.ped)return 0;const a=T.pa,s=a&&i!=null&&i%a[1]==a[1]-1?a[0]:T.ped;return s=='fish'?-1:XPED_I[s]|0}
function xPedArt(st,b,h,fr,nra){const s=XPED_N[st];
 if(s=='dive')return CIVS.mk(28,16,g=>xPedDive(g,b,h,fr,nra),CIV_SP,PED_Q);
 if(s=='crew'||s=='crewW')return CIVS.mk(15,15,g=>xPedCrew(g,b,h,fr,nra,s=='crewW'),CIV_SP,PED_Q);
 return CIVS.mk(17,16,g=>xPedEva(g,b,h,fr,nra,s=='evam'),CIV_SP,PED_Q)}
// tuta spaziale (Luna, stazione orbitale, uscite dalle astronavi) · mars: tuta color sabbia impolverata, visiera ramata, led arancio
// varietà: zaini, visiere, bombole, tute e lucine scelti dai due colori dell'omino (b, h) · sempre la stessa scelta per la stessa coppia: immagini pronte come prima
const xPk=(A,k)=>A[((k%A.length)+A.length)%A.length];
const XPK={pack:['#c4c9d0','#eceef0','#f2a03a','#3a6ad8','#d84a3a','#5ab04a','#2e3238','#e8c840','#8a5ad8'],packM:['#b09474','#8a6a4a','#c86a3a','#6a7a52','#d8c8a8','#4a4a52','#a83a2a','#3a5a7a'],
 vis:['#d9a520','#c87a2a','#3a8ad8','#2ac8b0','#8a4ad8','#22282e','#c8ccd2','#e04a6a'],visM:['#a8602e','#d9a520','#5a3a22','#3a6aa8','#8a2a1a','#22282e'],
 led:['#5cf2ff','#7dff8a','#ff5a7a','#ffd23f','#ff9a1a','#b07dff'],base:['#f0f2f4','#e2e6ea','#f4ead8','#dfe8f2','#ece2ee'],baseM:['#dcc6a4','#cdb28a','#e2d2b8','#c9a882'],
 tank:['#f2c230','#e8e8e8','#d84a3a','#3a8ad8','#2e3238','#5ab04a','#ff8a1e','#c8ccd2'],wet:['#1c2026','#1a2a4a','#2a1a2a','#1e3a2e','#3a2216','#24242a'],
 crew:['#3a4252','#5a5e64','#2a3a5a','#5a4a32','#2e4a3a','#4a2e3a','#d8dce2'],crewW:['#29404a','#1e3a46','#3a4a3e','#2a2e3a','#4a3a2a','#d0d8dc']};
function xPedEva(g,b,h,fr,nra,mars){const acc=CPAL[b],K=b*3+h*5,suit=xmix(acc,xPk(mars?XPK.baseM:XPK.base,b+h),.62+(h%3)*.08),pack=xPk(mars?XPK.packM:XPK.pack,K),hel=xmix(CPAL[h],mars?'#e8d8bc':'#ffffff',.45+(b%4)*.1),vis=xPk(mars?XPK.visM:XPK.vis,b*5+h*2),led=xPk(XPK.led,K+1);
 g.lineJoin='round';g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(.6,1,4.6,6.4,0,0,TAU);g.fill();
 const arm=(x,y)=>{g.fillStyle=suit;g.strokeStyle='#111';g.lineWidth=.7;g.beginPath();g.ellipse(x,y,2.2,1.6,0,0,TAU);g.fill();g.stroke();g.fillStyle='#3a3d42';g.beginPath();g.arc(x+1.6,y,.95,0,TAU);g.fill()};   // braccio imbottito e guanto
 arm(fr?2.2:-1.8,-5.7);if(!nra)arm(fr?-1.8:2.2,5.7);
 g.fillStyle=suit;g.strokeStyle='#111';g.lineWidth=.8;g.beginPath();g.ellipse(0,0,3.4,5.7,0,0,TAU);g.fill();g.stroke();   // corpo
 g.strokeStyle=acc;g.lineWidth=1.2;g.beginPath();g.moveTo(.4,-5);g.lineTo(.4,5);g.stroke();                              // fascia colorata sulle spalle
 g.fillStyle=pack;g.strokeStyle='#111';g.lineWidth=.7;g.beginPath();g.roundRect(-6.6,-3.9,4.2,7.8,1.2);g.fill();g.stroke();   // zaino di sopravvivenza
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.5;g.beginPath();g.moveTo(-6.2,-1.3);g.lineTo(-2.8,-1.3);g.moveTo(-6.2,1.3);g.lineTo(-2.8,1.3);g.stroke();
 g.fillStyle=led;g.fillRect(-6,-3.3,1.1,1.1);g.fillStyle=xPk(XPK.led,K+3);g.fillRect(-6,2.2,1.1,1.1);
 if(K%3==0){g.fillStyle=xPk(XPK.pack,K+4);g.fillRect(-5.6,-.6,2.4,1.2)}                                                  // cinghia colorata
 if(h%2){g.strokeStyle=acc;g.lineWidth=.9;g.beginPath();g.moveTo(2.4,-5.7);g.lineTo(3,-5.7);g.moveTo(2.4,5.7);g.lineTo(3,5.7);g.stroke()}   // polsini del colore       // led
 g.strokeStyle='#2a2d32';g.lineWidth=.6;g.beginPath();g.moveTo(-4.4,-3.9);g.lineTo(-5.4,-5.6);g.stroke();                 // antennina
 if(mars){g.fillStyle='rgba(150,80,40,.35)';for(const[x,y,r]of[[-1.5,3.2,1.1],[1.4,-3.4,.9],[-4.5,1.8,1],[-.6,-1.6,.7]]){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}}   // polvere rossa
 g.fillStyle=hel;g.strokeStyle='#111';g.lineWidth=.8;g.beginPath();g.arc(1,0,3.2,0,TAU);g.fill();g.stroke();               // casco
 g.fillStyle=vis;g.beginPath();g.ellipse(2.5,0,1.6,2.4,0,0,TAU);g.fill();                                                    // visiera
 g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.ellipse(2.8,-1,.5,.8,0,0,TAU);g.fill();
 if(b%2==0){g.fillStyle='#fff6c0';g.beginPath();g.arc(1.4,-2.7,.55,0,TAU);g.arc(1.4,2.7,.55,0,TAU);g.fill()}             // lampade sul casco
 else{g.strokeStyle=acc;g.lineWidth=.7;g.beginPath();g.arc(1,0,3.2,Math.PI*.6,Math.PI*1.4);g.stroke()}}                    // fascia colorata sul casco
// sub con la muta: nuota disteso (testa verso +x), due bombole gialle sulla schiena, pinne che battono (fr), maschera e bolle
function xPedDive(g,b,h,fr,nra){const acc=CPAL[b],mk=CPAL[h],suit=xPk(XPK.wet,b+h*2),tk=xPk(XPK.tank,b*2+h*3),t=fr?1.4:-1.4;g.lineJoin='round';g.lineCap='round';
 g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(1,2.4,10,3.2,0,0,TAU);g.fill();
 for(const s of[-1,1]){const o=s*t;   // gambe e pinne (battito alternato)
  g.strokeStyle=suit;g.lineWidth=1.9;g.beginPath();g.moveTo(-4,s*1.3);g.lineTo(-8.2,s*1.7+o*.35);g.stroke();
  g.fillStyle=acc;g.strokeStyle='#111';g.lineWidth=.6;g.beginPath();g.moveTo(-8,s*1.1+o*.35);g.lineTo(-12.6,s*.5+o);g.lineTo(-12.8,s*3.1+o);g.lineTo(-8.2,s*2.4+o*.35);g.closePath();g.fill();g.stroke()}
 g.strokeStyle=suit;g.lineWidth=1.6;g.beginPath();g.moveTo(2.5,-2.2);g.lineTo(5.2,-3.3);if(!nra){g.moveTo(2.5,2.2);g.lineTo(5.2,3.3)}g.stroke();   // braccia in avanti
 g.fillStyle='#3a3d42';g.beginPath();g.arc(5.5,-3.4,.8,0,TAU);if(!nra)g.arc(5.5,3.4,.8,0,TAU);g.fill();
 g.fillStyle=suit;g.strokeStyle='#111';g.lineWidth=.7;g.beginPath();g.ellipse(0,0,5.4,2.9,0,0,TAU);g.fill();g.stroke();   // muta
 g.strokeStyle=acc;g.lineWidth=.8;g.beginPath();g.moveTo(-3.6,-2.2);g.lineTo(3.4,-2.2);g.moveTo(-3.6,2.2);g.lineTo(3.4,2.2);g.stroke();   // strisce sui fianchi
 g.fillStyle=tk;g.strokeStyle=xmix(tk,'#000000',.6);g.lineWidth=.5;for(const y of[-1.75,.15]){g.beginPath();g.roundRect(-4.4,y,6.4,1.6,.8);g.fill();g.stroke()}   // bombole (colore dalla coppia b, h)
 if((b+h)%2){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-1.5,-1.9,.7,3.7)}                                                  // fascia delle bombole
 g.fillStyle='#9aa0a8';g.fillRect(2,-1.3,1,2.6);                                                                       // rubinetteria
 g.strokeStyle='#2a2d32';g.lineWidth=.6;g.beginPath();g.moveTo(2.8,-.8);g.quadraticCurveTo(5,-2.4,7.2,-.6);g.stroke();     // erogatore
 g.fillStyle=suit;g.strokeStyle='#111';g.lineWidth=.7;g.beginPath();g.arc(6.4,0,2.3,0,TAU);g.fill();g.stroke();          // cappuccio
 g.fillStyle=xPk(['#8fdcff','#ffd88a','#a8ffcf','#d8b8ff','#ff9a8a'],b+h);g.strokeStyle=mk;g.lineWidth=.8;g.beginPath();g.ellipse(7.6,0,1,1.7,0,0,TAU);g.fill();g.stroke(); // maschera (lente colorata)
 if(h%3==0){g.fillStyle='#fff6c0';g.beginPath();g.arc(6.6,-2.3,.6,0,TAU);g.fill()}                                          // torcia sul cappuccio
 g.fillStyle='rgba(210,250,255,.7)';for(const[x,y,r]of[[5.4,-4.6,.7],[3.6,-5.6,.55],[6.6,-6.4,.45]]){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}}   // bolle
// equipaggio (interni di astronavi e basi): tuta da lavoro con toppe sulle spalle e cuffia · wet: basi sottomarine, respiratore e bombola d'emergenza
function xPedCrew(g,b,h,fr,nra,wet){const acc=CPAL[b],K=b*3+h,suit=xmix(acc,xPk(wet?XPK.crewW:XPK.crew,K),.4+(h%3)*.1),dk=xmix(suit,'#000000',.35);
 g.fillStyle=dk;g.beginPath();g.ellipse(fr?2:-2,-5.5,1.8,1.2,0,0,TAU);if(!nra)g.ellipse(fr?-2:2,5.5,1.8,1.2,0,0,TAU);g.fill();   // braccia (come l'omino normale)
 if(wet){g.fillStyle='#e0a020';g.strokeStyle='#111';g.lineWidth=.5;g.beginPath();g.roundRect(-5.2,-1.4,2.6,2.8,1);g.fill();g.stroke()}   // bombola d'emergenza
 g.fillStyle=suit;g.strokeStyle='#111';g.lineWidth=.8;g.beginPath();g.ellipse(0,0,3,5.5,0,0,TAU);g.fill();g.stroke();
 g.fillStyle=xPk(['#ffd23f','#e04a4a','#3a8ad8','#7dff8a','#ffffff','#ff9a1a'],K);g.fillRect(-1.2,-4.9,2.2,1.4);g.fillRect(-1.2,3.5,2.2,1.4);   // toppe del reparto
 if(K%2){g.strokeStyle=xPk(['#d8dce2','#2a2d32','#c8a030'],b);g.lineWidth=.7;g.beginPath();g.moveTo(-2.6,-3.2);g.lineTo(2.2,3.2);g.stroke()}   // tracolla
 g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=.5;g.beginPath();g.moveTo(-2.4,0);g.lineTo(2.4,0);g.stroke();          // cerniera
 g.fillStyle=CPAL[h];g.strokeStyle='#111';g.lineWidth=.8;g.beginPath();g.arc(1,0,2.6,0,TAU);g.fill();g.stroke();          // testa
 g.strokeStyle='#22262c';g.lineWidth=.8;g.beginPath();g.arc(1,0,2.6,Math.PI*.55,Math.PI*1.45);g.stroke();                // cuffia
 if(wet){g.fillStyle='#4a5058';g.fillRect(3,-1,1.4,2);g.strokeStyle='#4a5058';g.lineWidth=.5;g.beginPath();g.moveTo(3.4,1);g.quadraticCurveTo(0,3.2,-3.6,1);g.stroke()}   // respiratore e tubo
 else{g.fillStyle='#22262c';g.fillRect(2.6,1.6,1.6,.7);g.fillStyle=xPk(XPK.led,K);g.fillRect(-.6,-2.9,.9,.9)}}                 // microfono e lucina della cuffia

// mezzi civili a tema: stessa sagoma di ingombro dei mezzi normali (l lunghezza, w larghezza dello scafo, ax assi delle ruote / centro dei pattini)
const XCV={berlina:{l:36,w:16,ax:[-10,12]},sportiva:{l:38,w:14,ax:[-13,13]},pickup:{l:42,w:18,ax:[-14,13]},furgone:{l:44,w:18,ax:[-14,14]},autobus:{l:68,w:20,ax:[-24,-10,12,26]},camion:{l:60,w:20,ax:[-22,-8,22]}};
const XVEH={sub:xSub,rover:(g,c,n)=>xRover(g,c,n,0),rovm:(g,c,n)=>xRover(g,c,n,1),hover:xHover,crawl:xCrawl};
const thVeh=()=>{const T=M&&THEMES[M.th|0];return T&&T.veh||''};
// disegno del mezzo civile n nel tema attuale (null = quello normale): i sottomarini sostituiscono tutto, gli altri solo i mezzi civili (jeep e blindato restano militari)
const xCivArt=n=>{const v=thVeh(),f=XVEH[v];if(!f||(v!='sub'&&!XCV[n]))return null;return(g,col)=>f(g,col,n)};
const xVBox=(g,x,y,w,h,r,c,lw)=>{g.fillStyle=c;g.strokeStyle='#111';g.lineWidth=lw||1.1;g.beginPath();g.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)));g.fill();g.stroke()};
const xGlass=(g,x,y,rx,ry)=>{g.fillStyle='#8fd3ff';g.strokeStyle='#111';g.lineWidth=.9;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();g.stroke();g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.ellipse(x+rx*.25,y-ry*.35,rx*.3,ry*.22,0,0,TAU);g.fill()};
const xSolarP=(g,x,y,w,h)=>{g.fillStyle='#22406e';g.strokeStyle='#0c1424';g.lineWidth=.7;g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h);g.strokeStyle='rgba(160,200,255,.45)';g.lineWidth=.4;g.beginPath();for(let k=x+3;k<x+w;k+=3){g.moveTo(k,y);g.lineTo(k,y+h)}g.moveTo(x,y+h/2);g.lineTo(x+w,y+h/2);g.stroke()};
// ROVER (Luna, Marte): ruote grandi a rete, telaio a vista, moduli pressurizzati con oblò, antenne · mars: 6 ruote tassellate, pannelli solari, polvere rossa
function xRover(g,col,n,mars){const D=XCV[n],l=D.l,w=D.w,hl=l/2,hw=w/2,c=mars?xmix(col,'#c08860',.3):col,dk=xmix(c,'#000000',.35),fr=mars?'#8a7a68':'#c9ccd2',ax=mars&&D.ax.length<3?[D.ax[0],(D.ax[0]+D.ax[1])/2,D.ax[1]]:D.ax;
 g.lineJoin='round';g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-hl+1,-hw+1,l+2,w+2);
 for(const x of ax)for(const s of[-1,1]){const y=s*(hw+1.5);xVBox(g,x-4.5,y-2.5,9,5,1.5,mars?'#2a2522':'#3a3d42',.8);   // ruote
  g.strokeStyle=mars?'#5a4c40':'#9aa0a8';g.lineWidth=.6;g.beginPath();for(let k=-3;k<=3;k+=2){g.moveTo(x+k-.8,y-2);g.lineTo(x+k+.8,y+2)}g.stroke()}   // rete o tasselli
 g.strokeStyle=fr;g.lineWidth=1.6;g.beginPath();g.moveTo(-hl+2,-hw+1);g.lineTo(hl-2,-hw+1);g.moveTo(-hl+2,hw-1);g.lineTo(hl-2,hw-1);g.stroke();   // longheroni del telaio
 if(n=='sportiva'){   // buggy aperto (LRV): telaio, due sedili, consolle, antenna a ombrello
  g.strokeStyle='#111';g.lineWidth=2.6;g.strokeRect(-hl+3,-hw+1.5,l-6,w-3);g.strokeStyle=fr;g.lineWidth=1.4;g.strokeRect(-hl+3,-hw+1.5,l-6,w-3);
  for(const s of[-1,1])xVBox(g,-7,s*3.6-2.6,8,5.2,2,c,.8);                     // sedili
  xVBox(g,3,-4,4,8,1,dk,.8);g.fillStyle='#ffd23f';g.fillRect(4,-2.6,1.2,1.2);g.fillStyle='#5cf2ff';g.fillRect(4,1.2,1.2,1.2);   // consolle
  g.fillStyle='rgba(255,255,255,.08)';g.strokeStyle='#d9a520';g.lineWidth=.6;g.beginPath();g.arc(12,0,5,0,TAU);g.fill();g.stroke();g.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;g.moveTo(12,0);g.lineTo(12+Math.cos(a)*5,Math.sin(a)*5)}g.stroke();   // antenna a ombrello
  xVBox(g,-hl+3,-3,5,6,1,mars?'#7a6a58':'#d4a52a',.7)}                          // batterie rivestite
 else if(n=='berlina'){   // rover pressurizzato piccolo: cupola davanti, radiatori dietro
  xVBox(g,-hl+2,-hw+1,l-4,w-2,6,c);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(-hl+6,-hw+3,l-14,3);
  xGlass(g,hl-8,0,5.5,hw-2.5);
  g.strokeStyle=dk;g.lineWidth=.8;g.beginPath();for(let x=-hl+5;x<-4;x+=2.4){g.moveTo(x,-hw+3);g.lineTo(x,hw-3)}g.stroke();   // radiatori
  if(mars)xSolarP(g,-4,-hw+2.5,8,w-5);else{g.fillStyle='#d4a52a';g.fillRect(-3,-hw+2.5,7,w-5)}   // pannello solare o lamina dorata
  g.strokeStyle='#2a2d32';g.lineWidth=.7;g.beginPath();g.moveTo(-hl+5,-hw+2);g.lineTo(-hl+3,-hw-2);g.stroke();xc(g,-hl+3,-hw-2,1.1,'#d9dde3')}   // antenna
 else if(n=='pickup'){   // cabina pressurizzata e pianale con casse
  xVBox(g,-hl+2,-hw+1,l*.5,w-2,2,mars?'#6a5a4a':'#8a8e94');g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.6;g.beginPath();for(let x=-hl+5;x<-hl+l*.5;x+=3){g.moveTo(x,-hw+2);g.lineTo(x,hw-2)}g.stroke();   // pianale a griglia
  xVBox(g,-hl+5,-hw+3,7,6,1,'#d8b04a',.7);xVBox(g,-hl+6,1,8,5.5,1,'#c8ccd2',.7);   // casse
  xVBox(g,-hl+l*.52,-hw+1,l*.46,w-2,5,c);xGlass(g,hl-6,0,3.6,hw-3);g.fillStyle='#1d2a36';g.fillRect(-hl+l*.56,-2.5,2.5,5)}   // cabina e portello
 else if(n=='furgone'){   // modulo abitativo su ruote: cilindro con costole, oblò, portello d'attracco
  xVBox(g,-hl+2,-hw+1,l-4,w-2,hw-1,c);g.strokeStyle=dk;g.lineWidth=.8;g.beginPath();for(let x=-hl+8;x<hl-8;x+=6){g.moveTo(x,-hw+1.5);g.lineTo(x,hw-1.5)}g.stroke();
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(-hl+6,-hw+2.5,l-14,2.5);
  for(let x=-hl+11;x<hl-12;x+=6)xc(g,x,0,1.4,'#9fe8ff');
  if(mars)xSolarP(g,-hl+9,-3,l-22,6);   // pannelli solari sul tetto
  xGlass(g,hl-6,0,3.6,hw-3);g.fillStyle=fr;g.strokeStyle='#111';g.lineWidth=.8;g.beginPath();g.arc(-hl+3,0,3.4,0,TAU);g.fill();g.stroke();xc(g,-hl+3,0,1.6,dk)}   // portello d'attracco
 else if(n=='autobus'){   // trasporto equipaggio: due moduli e soffietto
  const m=(x0,x1)=>{xVBox(g,x0,-hw+1,x1-x0,w-2,hw-2,c);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x0+3,-hw+2.5,x1-x0-6,2.5);for(let x=x0+5;x<x1-3;x+=5){xc(g,x,-hw+4.2,1.1,'#9fe8ff');xc(g,x,hw-4.2,1.1,'#9fe8ff')}};
  m(-hl+2,-3);m(2,hl-2);g.fillStyle='#2a2d32';g.fillRect(-4,-hw+3,7,w-6);g.strokeStyle='#5a5e64';g.lineWidth=.7;g.beginPath();for(let x=-3;x<3;x+=1.6){g.moveTo(x,-hw+3);g.lineTo(x,hw-3)}g.stroke();   // soffietto
  xGlass(g,hl-6,0,3.4,hw-4);if(mars)xSolarP(g,-hl+6,-3,l*.32,6);else{g.fillStyle='#d4a52a';g.fillRect(-hl+6,-2.5,10,5)}}
 else{   // camion: trasportatore di regolite con tramoggia piena e cabina
  xVBox(g,-hl+2,-hw+1,l*.66,w-2,2,mars?'#6e5a4a':'#7c7e80');g.fillStyle=mars?'#a8542e':'#8e8c88';g.beginPath();g.ellipse(-hl+2+l*.33,0,l*.29,hw-3,0,0,TAU);g.fill();   // tramoggia e carico
  g.fillStyle=mars?'rgba(120,48,20,.6)':'rgba(60,60,58,.55)';for(const[x,y,r]of[[-12,-3,2],[-4,2,2.4],[-20,2,1.8],[-8,-4,1.5]]){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
  xVBox(g,-hl+4+l*.66,-hw+1,l*.3,w-2,4,c);xGlass(g,hl-5.5,0,3,hw-3.5);g.fillStyle='#ffb000';g.fillRect(hl-12,-1,2,2)}   // cabina e lampeggiante
 if(mars){g.fillStyle='rgba(176,96,52,.28)';g.beginPath();g.ellipse(-hl+5,0,4,hw,0,0,TAU);g.fill()}   // polvere sul retro
 g.fillStyle='#fff6c0';g.fillRect(hl-1.6,-hw+2,1.6,2);g.fillRect(hl-1.6,hw-4,1.6,2)}   // fari
// HOVER (stazione orbitale): niente ruote, pattini a levitazione con alone azzurro, carrozzerie lisce a capsula
function xHover(g,col,n){const D=XCV[n],l=D.l,w=D.w,hl=l/2,hw=w/2,dk=xmix(col,'#000000',.35),lt=xmix(col,'#ffffff',.35);g.lineJoin='round';
 g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(2,3,hl,hw+1,0,0,TAU);g.fill();
 const xs=[D.ax[0],D.ax[D.ax.length-1]];
 for(const x of xs)for(const s of[-1,1]){const y=s*(hw+.5),gr=g.createRadialGradient(x,y,0,x,y,5);gr.addColorStop(0,'rgba(120,230,255,.85)');gr.addColorStop(1,'rgba(120,230,255,0)');g.fillStyle=gr;g.fillRect(x-5,y-5,10,10);   // alone
  xVBox(g,x-3.5,y-2,7,4,2,'#2a3038',.7);g.fillStyle='#8ff0ff';g.fillRect(x-2.2,y-.6,4.4,1.2)}   // pattino
 if(n=='sportiva'){g.fillStyle=col;g.strokeStyle='#111';g.lineWidth=1.1;g.beginPath();g.moveTo(hl,0);g.lineTo(hl-10,-hw+1);g.lineTo(-hl+2,-hw);g.lineTo(-hl,0);g.lineTo(-hl+2,hw);g.lineTo(hl-10,hw-1);g.closePath();g.fill();g.stroke();   // cuneo
  g.fillStyle=lt;g.fillRect(-hl+4,-1,l-14,2);xGlass(g,2,0,6,hw-3.5);g.fillStyle='rgba(255,170,60,.85)';g.fillRect(-hl-1,-3,2,2);g.fillRect(-hl-1,1,2,2)}
 else if(n=='berlina'){xVBox(g,-hl+1,-hw+1,l-2,w-2,hw-1,col);g.fillStyle=lt;g.fillRect(-hl+5,-hw+2.5,l-12,2);xGlass(g,4,0,8,hw-3);g.fillStyle=dk;g.fillRect(-hl+2,-2,3,4)}
 else if(n=='pickup'){xVBox(g,-hl+1,-hw+1,l*.5,w-2,2,'#5a626e');g.strokeStyle='#8ff0ff';g.lineWidth=.6;g.strokeRect(-hl+4,-hw+3.5,l*.5-6,w-7);   // pianale magnetico
  xVBox(g,-hl+6,-3,6,6,1,'#d8b04a',.7);xVBox(g,-hl+l*.52,-hw+1,l*.47,w-2,hw-2,col);xGlass(g,hl-7,0,4.5,hw-3)}
 else if(n=='furgone'){xVBox(g,-hl+1,-hw+1,l-2,w-2,4,col);g.fillStyle=dk;g.fillRect(-hl+4,-hw+3,l-16,w-6);g.fillStyle=lt;g.fillRect(-hl+4,-.8,l-16,1.6);xGlass(g,hl-6,0,4,hw-3)}
 else if(n=='autobus'){xVBox(g,-hl+1,-hw+1,l-2,w-2,hw-1,col);g.fillStyle=lt;g.fillRect(-hl+6,-hw+2.5,l-14,2);for(let x=-hl+8;x<hl-10;x+=5){xc(g,x,-hw+4.5,1.2,'#9fe8ff');xc(g,x,hw-4.5,1.2,'#9fe8ff')}xGlass(g,hl-6,0,4,hw-4)}
 else{xVBox(g,-hl+1,-hw+1,l*.68,w-2,2,'#d8dce2');g.fillStyle=col;g.fillRect(-hl+3,-hw+3,l*.68-4,3);g.fillRect(-hl+3,hw-6,l*.68-4,3);   // capsula di carico con le strisce del colore
  g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.6;g.beginPath();for(let x=-hl+8;x<-hl+l*.68;x+=7){g.moveTo(x,-hw+1);g.lineTo(x,hw-1)}g.stroke();
  xVBox(g,-hl+3+l*.68,-hw+2,l*.3,w-4,hw-2,col);xGlass(g,hl-5,0,3.5,hw-4)}
 g.fillStyle='#d6f6ff';g.fillRect(hl-1.4,-hw+2.5,1.4,1.6);g.fillRect(hl-1.4,hw-4.1,1.4,1.6)}
// CINGOLATO DEL GHIACCIO (Tritone): cingoli larghi, cabine coibentate a trapunta, fari potenti, brina sui bordi
function xCrawl(g,col,n){const D=XCV[n],l=D.l,w=D.w,hl=l/2,hw=w/2,dk=xmix(col,'#000000',.35),ins='#dfe6ee';g.lineJoin='round';
 g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-hl+1,-hw-1,l+2,w+6);
 for(const s of[-1,1]){const y=s*(hw+1.5);xVBox(g,-hl+1,y-2.8,l-2,5.6,2.5,'#24282e',.9);g.strokeStyle='#4a5058';g.lineWidth=.8;g.beginPath();for(let x=-hl+3;x<hl-2;x+=2.6){g.moveTo(x,y-2.4);g.lineTo(x,y+2.4)}g.stroke()}   // cingoli
 const quilt=(x,y,ww,hh)=>{xVBox(g,x,y,ww,hh,2,ins);g.strokeStyle='rgba(120,140,160,.6)';g.lineWidth=.5;g.beginPath();for(let k=x+3;k<x+ww;k+=3.5){g.moveTo(k,y+1);g.lineTo(k,y+hh-1)}for(let k=y+3;k<y+hh;k+=3.5){g.moveTo(x+1,k);g.lineTo(x+ww-1,k)}g.stroke()};   // coibentazione a trapunta
 if(n=='camion'){xVBox(g,-hl+2,-hw+1,l*.64,w-2,2,'#5a6068');g.fillStyle='#b8e4ff';g.beginPath();g.ellipse(-hl+2+l*.32,0,l*.28,hw-3,0,0,TAU);g.fill();   // cassone di ghiaccio di metano
  g.fillStyle='rgba(255,255,255,.6)';for(const[x,y]of[[-14,-3],[-6,2],[-20,2],[-10,-1]])g.fillRect(x,y,3,2);
  quilt(-hl+4+l*.64,-hw+1,l*.32,w-2);g.fillStyle=col;g.fillRect(-hl+4+l*.64,-hw+1,l*.32,2.5)}
 else if(n=='pickup'||n=='sportiva'){quilt(-hl+2,-hw+1,l*.45,w-2);g.fillStyle=col;g.fillRect(-hl+2,-hw+1,l*.45,2.5);
  xVBox(g,-hl+4+l*.45,-hw+1,l*.5,w-2,4,col);g.fillStyle='#1d2a36';g.fillRect(hl-9,-hw+3,3,w-6);g.fillStyle='#ff8a1e';g.fillRect(-hl+l*.6,-1,2,2)}   // trivella sul pianale o cabina corta
 else{quilt(-hl+2,-hw+1,l-4,w-2);g.fillStyle=col;g.fillRect(-hl+2,-hw+1,l-4,2.8);g.fillRect(-hl+2,hw-3.8,l-4,2.8);   // cabina lunga coibentata (berlina, furgone, autobus)
  xVBox(g,hl-10,-hw+2,8,w-4,3,dk);g.fillStyle='#1d2a36';g.fillRect(hl-5,-hw+3.5,2.5,w-7);if(n=='autobus')for(let x=-hl+8;x<hl-12;x+=6)xc(g,x,0,1.3,'#ffcf7a')}
 g.fillStyle='rgba(230,245,255,.55)';g.fillRect(-hl+2,-hw-1,l-4,1);g.fillRect(-hl+2,hw,l-4,1);   // brina
 g.fillStyle='#fff3b0';g.strokeStyle='#111';g.lineWidth=.6;for(const y of[-hw+2.5,hw-4.5]){g.beginPath();g.roundRect(hl-2,y,2.6,2,.6);g.fill();g.stroke()}   // fari
 g.fillStyle='#ff3a2a';g.fillRect(-hl+1,-1,1.4,2)}
// macchine volanti del fondale (in fondo ad AGveh.js): k 0 manta, 1 drone a quattro eliche, 2 sottomarino da carico, 3 siluro veloce; c0 carrozzeria, c1 dettagli
function xSkySub(g,k,c0,c1){g.lineJoin='round';g.lineWidth=1.2;g.strokeStyle='#111';const glass='#9fe8ff';
 g.fillStyle='rgba(210,250,255,.5)';for(let i=0;i<4;i++){g.beginPath();g.arc(-24-i*3.5,(i%2?2:-2),1.4+i*.3,0,TAU);g.fill()}   // scia di bolle
 if(k===0){g.fillStyle=c0;g.beginPath();g.moveTo(20,0);g.quadraticCurveTo(8,-6,-4,-17);g.lineTo(-12,-15);g.quadraticCurveTo(-10,-4,-16,0);g.quadraticCurveTo(-10,4,-12,15);g.lineTo(-4,17);g.quadraticCurveTo(8,6,20,0);g.closePath();g.fill();g.stroke();
  g.strokeStyle=c1;g.lineWidth=2;g.beginPath();g.moveTo(-4,-15);g.quadraticCurveTo(4,-6,14,-2);g.moveTo(-4,15);g.quadraticCurveTo(4,6,14,2);g.stroke();g.strokeStyle='#111';g.lineWidth=1.2;g.beginPath();g.moveTo(-16,0);g.lineTo(-25,0);g.stroke();
  g.fillStyle=glass;g.beginPath();g.ellipse(8,0,5,3.4,0,0,TAU);g.fill();g.stroke()}
 else if(k===1){for(const[x,y]of[[12,-10],[12,10],[-12,-10],[-12,10]]){g.fillStyle='#22282e';g.beginPath();g.arc(x,y,6.5,0,TAU);g.fill();g.stroke();g.strokeStyle='rgba(200,240,255,.6)';g.lineWidth=1;g.beginPath();g.moveTo(x-4,y);g.lineTo(x+4,y);g.stroke();g.strokeStyle='#111';g.lineWidth=1.2}
  g.fillStyle=c0;g.beginPath();g.ellipse(0,0,12,8,0,0,TAU);g.fill();g.stroke();g.fillStyle=glass;g.beginPath();g.ellipse(4,0,5,4.4,0,0,TAU);g.fill();g.fillStyle=c1;g.fillRect(-8,-2,5,4)}
 else if(k===2){g.fillStyle=c0;g.beginPath();g.ellipse(0,0,21,10,0,0,TAU);g.fill();g.stroke();g.fillStyle=c1;g.beginPath();g.roundRect(-14,-6.5,18,13,3);g.fill();g.stroke();
  g.fillStyle='#2a2e34';g.fillRect(-25,-5,5,10);g.fillStyle=glass;g.beginPath();g.ellipse(12,0,5,4.5,0,0,TAU);g.fill();g.stroke()}
 else{g.fillStyle=c0;g.beginPath();g.ellipse(0,0,22,5.5,0,0,TAU);g.fill();g.stroke();g.fillStyle=c1;for(const s of[-1,1]){g.beginPath();g.moveTo(-12,s*4);g.lineTo(-20,s*11);g.lineTo(-17,s*3);g.closePath();g.fill();g.stroke()}
  g.fillStyle=glass;g.beginPath();g.ellipse(9,0,5,3,0,0,TAU);g.fill();g.stroke();g.fillStyle='#ffd27a';g.beginPath();g.arc(-22,0,2.2,0,TAU);g.fill()}}

// mega escavatore a ruota di tazze, visto dall'alto (+x = verso la ruota): cingoli, sovrastruttura con cabina, contrappeso, braccio a traliccio con nastro, ruota con tazze
const xexcCol=v=>{const C=({moon:['#d8d4c4','#a8a294'],mars:['#d8961a','#a86a10'],nep:['#c9a227','#8a6c12'],sea:['#ff8a1e','#e8641a']}[thExt()]||['#d8a21a','#a8760c']);return v%2?[C[1],C[0]]:C};   // [colore principale, secondario]
XA.xexc=function(g,w,h,P,v,o){const[c0,c1]=xexcCol(v),
 hw=w/2,hh=h/2,bx=-w*.2,r=h*.38,wx=hw-r-2,K='#0c0e11',S=enSh,LG=bLG,ln=(x0,y0,x1,y1,c,lw)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()},
 rail=(x0,y0,x1,y1)=>{ln(x0,y0,x1,y1,'rgba(0,0,0,.55)',2.2);ln(x0,y0,x1,y1,'#e8c020',1.1);const n=Math.max(1,Math.hypot(x1-x0,y1-y0)/14|0);for(let i=0;i<=n;i++){const t=i/n;xc(g,x0+(x1-x0)*t,y0+(y1-y0)*t,1.3,'#3a3e44')}};   // parapetto giallo con i montanti
 // stesse misure di prima (la sagoma fisica è in xexcShapes): cingoli, contrappeso, braccio della ruota, sovrastruttura, ruota
 g.lineJoin='round';g.lineCap='round';
 g.save();g.translate(7,9);g.fillStyle='rgba(0,0,0,.38)';g.fillRect(bx-w*.2,-hh*.62-h*.11,w*.4,hh*1.24+h*.22);g.fillRect(-hw,-h*.16,bx+hw,h*.32);g.fillRect(bx,-h*.09,wx-bx,h*.18);g.beginPath();g.arc(wx,0,r+5,0,TAU);g.fill();g.restore();   // ombra della sagoma
 // CINGOLI: nastro di piastre con le nervature, rulli sotto, ruote motrici dentate alle estremità, telaio del carro
 const tx0=bx-w*.2,tw=w*.4,th=h*.22;
 for(const sd of[-1,1]){const ty=sd*hh*.62-th/2;
  xrr(g,tx0-1,ty-1,tw+2,th+2,th*.5,K);g.fillStyle=LG(g,0,ty,0,ty+th,['#2a2d32','#3c4047','#2e3136','#17191c']);g.beginPath();g.roundRect(tx0,ty,tw,th,th*.48);g.fill();
  g.save();g.beginPath();g.roundRect(tx0,ty,tw,th,th*.48);g.clip();
  for(let x=tx0+3;x<tx0+tw;x+=8){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(x,ty,2,th);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x+2,ty,1.2,th);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x+3.5,ty+th*.15,2.5,th*.7)}   // piastre
  g.restore();
  g.save();g.beginPath();g.roundRect(tx0,ty,tw,th,th*.48);g.clip();for(const[e0,e1]of[[tx0,tx0+th*.7],[tx0+tw,tx0+tw-th*.7]]){g.fillStyle=LG(g,e0,0,e1,0,['rgba(0,0,0,.55)','rgba(0,0,0,0)']);g.fillRect(Math.min(e0,e1),ty,th*.7,th)}g.restore();   // estremità del nastro in ombra (le ruote motrici stanno sotto)
  const fy=sd<0?ty+th:ty-th*.18;g.fillStyle=LG(g,0,fy,0,fy+th*.18,[S(c1,-.1),S(c1,-.4)]);g.fillRect(tx0+th*.4,fy,tw-th*.8,th*.18);ln(tx0+th*.4,fy,tx0+tw-th*.4,fy,'rgba(255,255,255,.25)',1)}   // telaio verso l'interno
 // CONTRAPPESO: braccio a traliccio (due correnti e diagonali) e blocco corazzato a strisce
 const ax0=-hw+4,ax1=bx-w*.18+4,ay=h*.07;
 g.fillStyle='rgba(0,0,0,.35)';g.fillRect(ax0,-ay,ax1-ax0,2*ay);
 for(const yy of[-ay,ay]){g.fillStyle=LG(g,0,yy-3,0,yy+3,[S(c0,.15),c0,S(c0,-.35)]);g.fillRect(ax0,yy-3,ax1-ax0,6);ln(ax0,yy-3,ax1,yy-3,'rgba(255,255,255,.3)',1)}
 g.strokeStyle=S(c1,-.15);g.lineWidth=2.4;g.beginPath();for(let x=ax0+4,u=0;x<ax1-6;x+=ay*1.6,u^=1){g.moveTo(x,u?-ay+2:ay-2);g.lineTo(x+ay*1.6,u?ay-2:-ay+2)}g.stroke();
 const kx=-hw,kw=w*.1,kh=h*.32;g.fillStyle=K;g.beginPath();g.roundRect(kx-1,-kh/2-1,kw+2,kh+2,5);g.fill();g.fillStyle=LG(g,0,-kh/2,0,kh/2,['#4a4f57','#3a3e44','#2a2d32','#1c1e22']);g.beginPath();g.roundRect(kx,-kh/2,kw,kh,4);g.fill();
 saHaz(g,kx+3,-kh/2+3,kw*.32,kh-6,7);for(let i=0;i<4;i++){const yy=-kh/2+kh*(i+.5)/4;ln(kx+kw*.4,yy,kx+kw-3,yy,'rgba(0,0,0,.5)',1.2);xc(g,kx+kw-6,yy,1.5,'#7a8088')}   // blocchi impilati con i bulloni
 // BRACCIO DELLA RUOTA: trave a cassone rastremata, nastro trasportatore con i rulli, passerelle con il parapetto, traliccio sui fianchi
 const b0=bx+w*.05,by0=h*.09,by1=h*.06;
 g.fillStyle=K;g.beginPath();g.moveTo(b0,-by0-1.5);g.lineTo(wx,-by1-1.5);g.lineTo(wx,by1+1.5);g.lineTo(b0,by0+1.5);g.closePath();g.fill();
 g.fillStyle=LG(g,0,-by0,0,by0,[S(c0,.2),c0,S(c0,-.15),S(c0,-.45)]);g.beginPath();g.moveTo(b0,-by0);g.lineTo(wx,-by1);g.lineTo(wx,by1);g.lineTo(b0,by0);g.closePath();g.fill();
 g.strokeStyle=S(c1,-.2);g.lineWidth=1.8;g.beginPath();for(let x=b0+3,u=0;x<wx-10;x+=15,u^=1){const t0=(x-b0)/(wx-b0),t1=(x+15-b0)/(wx-b0),e0=by0+(by1-by0)*t0,e1=by0+(by1-by0)*t1;for(const sg of[-1,1]){g.moveTo(x,sg*e0);g.lineTo(x+15,sg*e1*(.55))}}g.stroke();   // traliccio
 const cw=Math.min(by1*.7,9);g.fillStyle='#1b1d21';g.fillRect(b0,-cw,wx-b0,2*cw);g.fillStyle='#3a3e44';for(let x=b0+4;x<wx;x+=7)g.fillRect(x,-cw,1.6,2*cw);   // nastro con i rulli
 g.fillStyle='rgba(120,100,80,.55)';for(let x=b0+8;x<wx-6;x+=11){const q=hs(x|0,o&&o.id|0,77);g.beginPath();g.ellipse(x+q*4,(q-.5)*cw,2.6+q*2,1.8+q,q*3,0,TAU);g.fill()}   // materiale sul nastro
 rail(b0+2,-by0+2,wx-4,-by1+2);rail(b0+2,by0-2,wx-4,by1-2);
 // SOVRASTRUTTURA: corpo a piastre con volume, sala macchine con le griglie, argano e albero con i tiranti, cabina vetrata verso la ruota, passerelle
 const sx=bx-w*.17,sw=w*.34,sy=-hh*.5,sh=h*.5;
 bPlate(g,[[sx+6,sy],[sx+sw-6,sy],[sx+sw,sy+6],[sx+sw,sy+sh-6],[sx+sw-6,sy+sh],[sx+6,sy+sh],[sx,sy+sh-6],[sx,sy+6]],c0,2.2,.32);
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.beginPath();for(let i=1;i<4;i++){const x=sx+sw*i/4;g.moveTo(x,sy+4);g.lineTo(x,sy+sh-4)}g.moveTo(sx+4,sy+sh*.52);g.lineTo(sx+sw-4,sy+sh*.52);g.stroke();
 g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1;g.beginPath();for(let i=1;i<4;i++){const x=sx+sw*i/4+1.2;g.moveTo(x,sy+4);g.lineTo(x,sy+sh-4)}g.stroke();   // giunzioni delle piastre
 for(const[gx,gy]of[[sx+sw*.06,sy+sh*.1],[sx+sw*.3,sy+sh*.1]]){const gw=sw*.21,gh=sh*.34;xrr(g,gx-1,gy-1,gw+2,gh+2,3,K);g.fillStyle=LG(g,0,gy,0,gy+gh,['#2a2e34','#1a1d21']);g.fillRect(gx,gy,gw,gh);g.fillStyle='rgba(0,0,0,.8)';for(let y=gy+3;y<gy+gh-1;y+=3.5)g.fillRect(gx+2,y,gw-4,1.6);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(gx,gy,gw,1.2)}   // griglie della sala macchine
 {const dx=sx+sw*.18,dy=sy+sh*.68,dr=sh*.15;xc(g,dx+2,dy+2,dr,'rgba(0,0,0,.4)');const R=g.createRadialGradient(dx-dr*.3,dy-dr*.3,dr*.1,dx,dy,dr);R.addColorStop(0,'#8a9098');R.addColorStop(.7,'#4a4f57');R.addColorStop(1,'#2a2d32');g.fillStyle=R;g.beginPath();g.arc(dx,dy,dr,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=1.2;g.stroke();
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.8;for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(dx+k*dr*.3,dy-dr*.9);g.lineTo(dx+k*dr*.3,dy+dr*.9);g.stroke()}}   // tamburo dell'argano
 const mx=sx+sw*.6,my=sy+sh*.42;ln(mx,my,wx-r*.4,0,'rgba(0,0,0,.45)',2.4);ln(mx,my,wx-r*.4,0,'#9aa1a9',1);ln(mx,my,ax0+10,-ay*.2,'rgba(0,0,0,.45)',2.4);ln(mx,my,ax0+10,-ay*.2,'#9aa1a9',1);   // tiranti verso ruota e contrappeso
 xrr(g,mx-8,my-8,16,16,3,K);g.fillStyle=LG(g,mx-7,my-7,mx+7,my+7,[S(c1,.25),S(c1,-.3)]);g.fillRect(mx-7,my-7,14,14);xc(g,mx,my,3,'#6a7078');   // testa dell'albero
 {const cx=sx+sw*.66,cy=sy+sh*.06,cww=sw*.31,chh=sh*.3;xrr(g,cx-1.5,cy-1.5,cww+3,chh+3,4,K);g.fillStyle='#262a30';g.beginPath();g.roundRect(cx,cy,cww,chh,3);g.fill();
  g.fillStyle=LG(g,cx,cy,cx+cww,cy+chh,['#a8e4ff','#5ea8d4','#2f6c94']);g.fillRect(cx+3,cy+3,cww-6,chh-6);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(cx+5,cy+5,cww*.45,2);g.fillStyle='#262a30';g.fillRect(cx+cww*.5,cy+3,1.6,chh-6);   // cabina vetrata
  xr(g,cx+cww-3,cy+chh*.2,3,chh*.6,'#8fd3ff')}
 {const px=sx+sw*.56,py=sy+sh*.66;for(let i=0;i<3;i++){const x=px+i*sw*.13;xrr(g,x,py,sw*.1,sh*.22,2,S(c0,-.3));g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x+1,py+1,sw*.1-2,1.2);xc(g,x+sw*.05,py+sh*.11,sh*.05,'#1a1d21')}}   // ventole dei trasformatori
 g.save();g.beginPath();g.rect(sx+2,sy+sh-9,sw-4,6);g.clip();saHaz(g,sx+2,sy+sh-9,sw-4,6,6);g.restore();   // fascia di pericolo
 rail(sx+3,sy+3,sx+sw-3,sy+3);rail(sx+3,sy+3,sx+3,sy+sh-12);
 // RUOTA A TAZZE: corona con la luce, razze a doppio profilo, mozzo bullonato, scivolo verso il nastro, tazze con i denti
 xc(g,wx,0,r+4,K);const RG=g.createRadialGradient(wx-r*.35,-r*.35,r*.2,wx,0,r+2);RG.addColorStop(0,S(c1,.35));RG.addColorStop(.75,c1);RG.addColorStop(1,S(c1,-.45));g.fillStyle=RG;g.beginPath();g.arc(wx,0,r+1,0,TAU);g.fill();
 xc(g,wx,0,r*.74,K);const IG=g.createRadialGradient(wx,0,r*.1,wx,0,r*.72);IG.addColorStop(0,'#2e3238');IG.addColorStop(1,'#141619');g.fillStyle=IG;g.beginPath();g.arc(wx,0,r*.71,0,TAU);g.fill();
 g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1.2;g.beginPath();g.arc(wx,0,r*.86,Math.PI*.95,Math.PI*1.75);g.stroke();
 g.fillStyle='rgba(30,32,36,.9)';g.beginPath();g.moveTo(wx-r*.1,-r*.13);g.lineTo(wx-r*.7,-cw);g.lineTo(wx-r*.7,cw);g.lineTo(wx-r*.1,r*.13);g.closePath();g.fill();   // scivolo verso il nastro (fermo, sotto le razze)
   // razze, mozzo e tazze: immagine a parte che ruota (xexcWheel)
 for(const[lx,ly,la]of xexcLamps(w,h)){const ex=lx+Math.cos(la)*9,ey=ly+Math.sin(la)*9;   // lampioni: palo, braccio verso l'esterno, testa
  ln(lx,ly,ex,ey,'rgba(0,0,0,.6)',3.4);ln(lx,ly,ex,ey,'#5a6068',1.8);xc(g,lx,ly,3.4,K);xc(g,lx,ly,2.5,'#6a7078');xc(g,lx-.7,ly-.7,.9,'rgba(255,255,255,.5)');
  g.save();g.translate(ex,ey);g.rotate(la);xrr(g,-2.5,-3.5,7,7,2,K);xr(g,-1.5,-2.5,5,5,'#3a3e44');xr(g,2,-2.5,1.6,5,'#fff1c8');g.restore()}
 for(const L of xexcSL(w,h)){xc(g,L[0],L[1],4.6,K);xc(g,L[0],L[1],3.6,'#4a4f57');xc(g,L[0],L[1],2,'#dfe8f0')}   // basi dei fari di ricerca
};
// ruota a tazze che gira (razze, mozzo, tazze): immagine pronta una volta per misura, colore e crepuscolo, disegnata ruotata sopra l'escavatore (corona e scivolo restano fermi)
const XEXC_W=new Map();
function xexcWheel(o){const w=o.w,h=o.h,v=o.v|0,dk=duskOn()?1:0,key=Math.round(w)+'|'+Math.round(h)+'|'+v+'|'+M.th+'|'+dk;let s=XEXC_W.get(key);if(s)return s;
 if(XEXC_W.size>12)XEXC_W.clear();const r=h*.38,R=r+12;s=document.createElement('canvas');s.width=s.height=Math.ceil(2*R*XS);s.R=R;
 const g=s.getContext('2d');g.setTransform(XS,0,0,XS,R*XS,R*XS);g.lineJoin='round';g.lineCap='round';const[c0,c1]=xexcCol(v),K='#0c0e11',S=enSh,LG=bLG,wx=0,
  ln=(x0,y0,x1,y1,c,lw)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};
 for(let i=0;i<8;i++){const a=i*TAU/8+.2,ca=Math.cos(a),sa=Math.sin(a),nx=-sa*3.4,ny=ca*3.4;g.fillStyle=S(c0,-.15);g.beginPath();g.moveTo(wx+ca*r*.16+nx,sa*r*.16+ny);g.lineTo(wx+ca*r*.72+nx*.6,sa*r*.72+ny*.6);g.lineTo(wx+ca*r*.72-nx*.6,sa*r*.72-ny*.6);g.lineTo(wx+ca*r*.16-nx,sa*r*.16-ny);g.closePath();g.fill();
  ln(wx+ca*r*.18+nx*.7,sa*r*.18+ny*.7,wx+ca*r*.7+nx*.4,sa*r*.7+ny*.4,'rgba(255,255,255,.28)',1)}   // razze
 xc(g,wx,0,r*.2,K);const HG=g.createRadialGradient(wx-r*.06,-r*.06,1,wx,0,r*.18);HG.addColorStop(0,S(c0,.35));HG.addColorStop(1,S(c0,-.35));g.fillStyle=HG;g.beginPath();g.arc(wx,0,r*.18,0,TAU);g.fill();hdBolts(g,wx,0,r*.12,8,1.1);xc(g,wx,0,r*.05,'#2a2d32');   // mozzo
 for(let i=0;i<12;i++){const a=i*TAU/12+.1;g.save();g.translate(wx+Math.cos(a)*r,Math.sin(a)*r);g.rotate(a+Math.PI/2);
  g.fillStyle=K;g.beginPath();g.roundRect(-8,-6,16,13,3);g.fill();g.fillStyle=LG(g,-7,0,7,0,['#7a8088','#5a5e64','#3a3e44']);g.beginPath();g.roundRect(-7,-5,14,11,2.5);g.fill();
  g.fillStyle='#1a1c20';g.beginPath();g.roundRect(-5,-3,10,7,2);g.fill();g.fillStyle='rgba(120,100,80,.7)';g.fillRect(-4,0,8,3);   // interno con il materiale
  g.fillStyle='#c9ced4';for(const x of[-5,0,5]){g.beginPath();g.moveTo(x-1.6,-5);g.lineTo(x,-8.5);g.lineTo(x+1.6,-5);g.closePath();g.fill()}g.restore()}   // denti
 if(dk)duskShade(g,s,thExt()==='sea'?.2:0);   // poi le luci, che restano accese
 for(let i=0;i<4;i++){const a=i*TAU/4+.2+TAU/16,x=Math.cos(a)*r*.62,y=Math.sin(a)*r*.62;xGlow(g,x,y,7,'rgba(255,170,60,.85)',dk?.9:.5);xc(g,x,y,1.8,'#ffb03a');xc(g,x-.5,y-.5,.7,'#fff')}   // spie ambra sulle razze
 for(let i=0;i<3;i++){const a=i*TAU/3+.9,x=Math.cos(a)*r*.27,y=Math.sin(a)*r*.27;xGlow(g,x,y,5,'rgba(200,240,255,.8)',dk?.8:.4);xc(g,x,y,1.3,'#e8f8ff')}   // luci bianche sul mozzo
 XEXC_W.set(key,s);return s}
const XEXC_SPIN=TAU/18;   // un giro ogni 18 s
// posizioni dei lampioni [x, y, verso] e dei fari di ricerca [x, y, verso di riposo] (coordinate dell'escavatore: +x verso la ruota)
function xexcLamps(w,h){const hw=w/2,hh=h/2,bx=-w*.2,sx=bx-w*.17,sw=w*.34,sy=-hh*.5,sh=h*.5;
 return[[sx+10,sy+sh-14,Math.PI*.75],[sx+sw-10,sy+sh-14,Math.PI*.25],[sx+sw*.45,sy+8,-Math.PI/2],[bx+w*.17,-h*.085,-Math.PI/2],[bx+w*.33,h*.075,Math.PI/2],[-hw+w*.05,-h*.13,-Math.PI*.6],[-hw+w*.05,h*.13,Math.PI*.6],
  [sx+sw*.5,sy+sh-12,Math.PI/2],[bx+w*.37,-h*.072,-Math.PI/2],[bx+w*.13,h*.08,Math.PI/2]]}   // 10 lampioni
function xexcSL(w,h){const hw=w/2,hh=h/2,bx=-w*.2,r=h*.38,wx=hw-r-2,sx=bx-w*.17,sw=w*.34,sy=-hh*.5,sh=h*.5;
 return[[sx+sw*.86,sy+sh*.42,0],[wx-r-10,h*.03,Math.PI*.5],[-hw+w*.08,0,Math.PI],[sx+sw*.25,sy+6,-Math.PI/2]]}
// dal vivo, al crepuscolo: pozze di luce dei lampioni e fari di ricerca che spazzano il terreno (stessi disegni dei dirigibili: blmSlSpr in AGveh.js)
const XEXC_SLC=['255,244,210','255,214,150','255,244,210','160,220,255'];
// lampioni a terra attorno all'escavatore (o.lmp: posizioni locali, decise da duskExtra in AGbake.js, che ne mette la luce nello sfondo): qui solo palo e testa
function xexcPoles(o){if(!o.lmp)return;const c=ctx;for(const[x,y]of o.lmp){const a=Math.atan2(-y,-x),ex=x+Math.cos(a)*10,ey=y+Math.sin(a)*10;
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.arc(x+3,y+4,4,0,TAU);c.fill();
  c.strokeStyle='#0c0e11';c.lineWidth=3.6;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();c.strokeStyle='#5a6068';c.lineWidth=2;c.stroke();
  xc(c,x,y,4,'#0c0e11');xc(c,x,y,3,'#6a7078');xc(c,ex,ey,3.4,'#0c0e11');xc(c,ex,ey,2.4,'#fff1c8');if(duskDraw())duskGlow(ex,ey,12,'255,230,170',.9)}}
function xexcLive(o){xexcPoles(o);if(o.dead||!duskDraw())return;const c=ctx,w=o.w,h=o.h,now=performance.now()/1000,id=o.id|0,k=c.globalAlpha;
 for(const[lx,ly,la]of xexcLamps(w,h))duskGlow(lx+Math.cos(la)*34,ly+Math.sin(la)*34,50,'255,214,150',.55);   // pozze dei lampioni
 if(typeof blmSlSpr!=='function')return;c.save();c.globalCompositeOperation='lighter';
 xexcSL(w,h).forEach((L,i)=>{const H=j=>hs(id*7+i,j,481),col=XEXC_SLC[i%4],S=blmSlSpr(col),an=L[2]+Math.sin(now*(.12+H(1)*.1)+H(2)*TAU)*1.25,d=130+H(3)*70,r=34+H(4)*12,
   px=L[0]+Math.cos(an)*d,py=L[1]+Math.sin(an)*d;
  c.globalAlpha=k*.42;c.save();c.translate(L[0],L[1]);c.rotate(an);c.drawImage(S.b,0,-r,d,r*2);c.restore();   // fascio
  c.globalAlpha=k*.7;c.drawImage(S.p,px-r,py-r,r*2,r*2)});   // macchia di luce
 c.restore();c.globalAlpha=k}
XL.xexc=function(g,w,h,P,v,o){const hw=w/2,hh=h/2,bx=-w*.2,r=h*.38,wx=hw-r-2,sx=bx-w*.17,sw=w*.34,sy=-hh*.5,sh=h*.5;   // luci, disegnate dopo l'ombra della notte: restano accese
 {const cx=sx+sw*.66,cy=sy+sh*.06,cww=sw*.31,chh=sh*.3;g.fillStyle='rgba(150,220,255,.45)';g.fillRect(cx+3,cy+3,cww-6,chh-6);xGlow(g,cx+cww/2,cy+chh/2,cww*.9,'rgba(150,220,255,.5)',.7)}   // cabina accesa
 for(const[x,y]of[[sx+4,sy+4],[sx+sw-4,sy+4],[wx-r-12,-h*.055],[-hw+5,0],[sx+sw-4,sy+sh-4]]){xGlow(g,x,y,10,'rgba(255,80,60,.9)',.8);xc(g,x,y,2.4,'#ff5a4a');xc(g,x-.7,y-.7,.9,'#fff')}   // lampeggianti
 for(const y of[-h*.08,h*.08]){const x=wx-r-6;xGlow(g,x+14,y,26,'rgba(255,240,200,.55)',.8);xc(g,x,y,2,'#fff6d8')}   // fari sulla ruota
 for(const x of[bx+w*.12,bx+w*.27,bx+w*.42]){xGlow(g,x,0,9,'rgba(255,200,110,.6)',.7);xc(g,x,-h*.075,1.3,'#ffd890');xc(g,x,h*.075,1.3,'#ffd890')}   // lampade lungo il braccio
 for(const[lx,ly,la]of xexcLamps(w,h)){const ex=lx+Math.cos(la)*11,ey=ly+Math.sin(la)*11;xGlow(g,ex,ey,12,'rgba(255,230,170,.9)',.9);xc(g,ex,ey,2,'#fffbe8')}   // teste dei lampioni accese
 for(const L of xexcSL(w,h)){xGlow(g,L[0],L[1],9,'rgba(230,245,255,.9)',.8);xc(g,L[0],L[1],2,'#ffffff')}};

/* ═══ PARTE 3 ═══ SUPERARMA (missione 18, regole in AGmis.js): forte, cannone a rotaia energetico, generatori, condensatori, bunker, relitto (immagini in cache),
   basamenti dipinti nello sfondo, e le parti animate: bobine che si caricano, cupola dello scudo, fasci di energia, sparo finale */
for(const k of['saGun','saGen','saRel','saBunk'])XA_OMBRA.add(k);   // si disegnano l'ombra da soli
Object.assign(XK,{saCap:{hp:500,c:1},saGen:{hp:1800,c:1},saBunk:{hp:900,c:1},saGun:{hp:5000},saWall:{hp:520}});
// strisce gialle e nere dentro un rettangolo
function saHaz(g,x,y,w,h,st){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='#17191d';g.fillRect(x,y,w,h);g.fillStyle='#e0a81e';st=st||14;for(let i=-h;i<w+h;i+=st*2){g.beginPath();g.moveTo(x+i,y+h);g.lineTo(x+i+st,y+h);g.lineTo(x+i+st+h,y);g.lineTo(x+i+h,y);g.fill()}g.restore()}
const saPoly=(g,P,c)=>{g.fillStyle=c;g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};
const saBolt=(g,L)=>{for(const[x,y]of L){xc(g,x,y,2.6,'#0c0e12');xc(g,x-.4,y-.5,1.6,'#8d97a5')}};
Object.assign(XA,{
 // muro del forte: lastra corazzata a due facce, fascia di pericolo e spia
 saWall(g,w,h,P,v){xr(g,-w/2,-h/2,w,h,'#0b0d11');xr(g,-w/2+1.5,-h/2+1.5,w-3,h-3,'#39414d');xr(g,-w/2+1.5,-h/2+1.5,w-3,(h-3)*.42,'#57616f');xr(g,-w/2+1.5,-h/2+1.5,w-3,1.6,'#8793a3');
  if(v%2)saHaz(g,-w*.22,-h/2+h*.3,w*.44,h*.4,6);else{xr(g,-w*.3,-1.6,w*.6,3.2,'#14181e');xr(g,-w*.3,-.8,w*.6,1.6,'#4fd4ee')}
  xr(g,-w/2,-h/2,4,h,'#22272f');xr(g,w/2-4,-h/2,4,h,'#22272f');saBolt(g,[[-w/2+8,-h/2+5],[w/2-8,-h/2+5],[-w/2+8,h/2-5],[w/2-8,h/2-5]])},
 // bunker agli spigoli: casamatta ottagonale con feritoie e portello
 saBunk(g,w,h){const r=w/2,oc=(R,k)=>Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4+(k||0))*R,Math.sin(i*Math.PI/4+(k||0))*R]);g.save();g.translate(4,6);saPoly(g,oc(r),'rgba(0,0,0,.38)');g.restore();saPoly(g,oc(r),'#0b0d11');saPoly(g,oc(r-2),'#3a424e');saPoly(g,oc(r*.8),'#566070');saPoly(g,oc(r*.62),'#434c59');
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;g.save();g.rotate(a);xr(g,r*.72,-6,r*.17,12,'#08090c');xr(g,r*.76,-4,2,8,'#ff6a3a');g.restore()}
  xc(g,0,0,r*.36,'#14181e');xc(g,0,0,r*.3,'#6b7688');xst(g,'#1c2129',2);g.beginPath();g.moveTo(-r*.3,0);g.lineTo(r*.3,0);g.stroke();xc(g,0,0,3,'#ffb02e')},
 // condensatore: colonna con anelli isolanti e nucleo azzurro
 saCap(g,w){const r=w/2;xc(g,0,0,r,'#0b0d11');xc(g,0,0,r-2,'#4a5462');xc(g,0,0,r-5,'#232a33');for(let i=0;i<12;i++){g.save();g.rotate(i*TAU/12);xr(g,r-7,-2,5,4,'#8d97a5');g.restore()}xc(g,0,0,r*.58,'#b7793a');xc(g,0,0,r*.5,'#5a3517');xc(g,0,0,r*.4,'#0e2a35');xGlow(g,0,0,r*.5,'rgba(120,235,255,.95)');xc(g,0,0,r*.17,'#e9fdff')},
 // generatore: piattaforma ottagonale, sei turbine radiali e nucleo di plasma in un anello magnetico
 saGen(g,w){const r=w/2,oc=(R,k)=>Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4+(k||0))*R,Math.sin(i*Math.PI/4+(k||0))*R]);g.save();g.translate(6,8);saPoly(g,oc(r),'rgba(0,0,0,.4)');g.restore();
  saPoly(g,oc(r),'#0a0c10');saPoly(g,oc(r-2.5),'#3b4450');saPoly(g,oc(r*.9),'#505b6a');xst(g,'rgba(0,0,0,.4)',1.6);g.beginPath();for(const p of oc(r*.9)){g.moveTo(0,0);g.lineTo(p[0],p[1])}g.stroke();
  for(let i=0;i<8;i++){g.save();g.rotate((i+.5)*Math.PI/4);if(i%2)saHaz(g,r*.72,-13,r*.13,26,5);else{xr(g,r*.7,-15,r*.17,30,'#14181e');for(let k=-2;k<=2;k++)xr(g,r*.72,k*6-1.6,r*.13,3.2,'#76828f')}g.restore()}
  for(let i=0;i<6;i++){g.save();g.rotate(i*Math.PI/3+Math.PI/6);xrr(g,r*.3,-11,r*.4,22,6,'#0b0d11');xrr(g,r*.31,-9.5,r*.38,19,5,'#6f7b8b');xr(g,r*.34,-9.5,r*.3,5,'#98a4b3');for(let k=0;k<4;k++)xr(g,r*.36+k*r*.075,-9.5,3.4,19,k%2?'#b7793a':'#d9a05a');g.restore()}   // turbine e bobine di rame
  xc(g,0,0,r*.37,'#0a0c10');xc(g,0,0,r*.34,'#7d8998');xc(g,0,0,r*.29,'#2a313b');xc(g,0,0,r*.25,'#062a36');xGlow(g,0,0,r*.27,'rgba(110,235,255,1)');xc(g,0,0,r*.1,'#f0feff');
  xst(g,'#aeb9c7',2);for(let i=0;i<6;i++){const a=i*Math.PI/3;g.beginPath();g.moveTo(Math.cos(a)*r*.25,Math.sin(a)*r*.25);g.lineTo(Math.cos(a)*r*.33,Math.sin(a)*r*.33);g.stroke()}
  saBolt(g,oc(r*.84,Math.PI/8))},
 // SUPERARMA: cannone a rotaia energetico, canna verso +x. Affusto rotante, culatta corazzata col nucleo, quattro bracci di rinculo, doppia rotaia con otto coppie di bobine, bocca a tre denti
 saGun(g,w,h,P,v,o){const S=(x,y)=>{g.save();g.translate(x,y);g.fillStyle='rgba(0,0,0,.42)';g.beginPath();g.arc(-120,0,102,0,TAU);g.rect(-180,-74,240,148);g.rect(40,-46,216,92);g.fill();g.restore()};S(9,13);S(4,6);
  // affusto: ralla dentata
  xc(g,-120,0,101,'#090b0e');xc(g,-120,0,98,'#3a434f');for(let i=0;i<36;i++){g.save();g.translate(-120,0);g.rotate(i*TAU/36);xr(g,90,-3.4,9,6.8,i%2?'#566171':'#20262e');g.restore()}xc(g,-120,0,89,'#0f1216');xc(g,-120,0,86,'#46505e');xst(g,'rgba(0,0,0,.35)',1.5);for(let i=0;i<12;i++){const a=i*TAU/12;g.beginPath();g.moveTo(-120+Math.cos(a)*62,Math.sin(a)*62);g.lineTo(-120+Math.cos(a)*86,Math.sin(a)*86);g.stroke()}
  for(const s of[-1,1])for(const[x,rt]of[[-168,.0],[-72,0]]){g.save();g.translate(x,s*77);saHaz(g,-22,-7,44,14,6);xst(g,'#0b0d11',1.5);g.strokeRect(-22,-7,44,14);g.restore()}
  // bracci di rinculo laterali: pistoni idraulici
  for(const s of[-1,1]){xrr(g,-150,s*55-13,232,26,9,'#090b0e');xrr(g,-148,s*55-11,228,22,8,'#616d7d');xr(g,-140,s*55-11,212,6,'#8b97a8');xr(g,-20,s*55-7,86,14,'#c7d0db');xr(g,-20,s*55-7,86,4,'#f0f4f8');for(const x of[-132,-96,-60,-26])xr(g,x,s*55-12.5,8,25,'#1b2027');xrr(g,62,s*55-15,22,30,5,'#0b0d11');xrr(g,64,s*55-13,18,26,4,'#495464');xc(g,73,s*55,5,'#ffb02e')}
  // doppia rotaia
  const x0=30,x1=246;for(const s of[-1,1]){xr(g,x0,s*25-15,x1-x0,30,'#08090c');const gr=g.createLinearGradient(0,s*25-13,0,s*25+13);gr.addColorStop(0,'#a9b5c4');gr.addColorStop(.35,'#6a7687');gr.addColorStop(1,'#29303a');g.fillStyle=gr;g.fillRect(x0+1.5,s*25-13,x1-x0-3,26);xr(g,x0,s*11-2.2,x1-x0,4.4,'#d8a25a')}
  xr(g,x0,-9,x1-x0,18,'#04161d');const cg=g.createLinearGradient(x0,0,x1,0);cg.addColorStop(0,'rgba(80,220,255,.75)');cg.addColorStop(1,'rgba(80,220,255,.12)');g.fillStyle=cg;g.fillRect(x0,-6,x1-x0,12);
  for(let i=0;i<8;i++){const x=52+i*24.5;xrr(g,x-7,-45,14,90,4,'#08090c');xrr(g,x-5.5,-43.5,11,87,3,'#39424e');for(const s of[-1,1]){xr(g,x-5.5,s*33-8,11,16,'#c98a45');for(let k=-2;k<=2;k++)xr(g,x-5.5,s*33+k*3.2-.7,11,1.4,'#5a3517');xr(g,x-5.5,s*42-1.4,11,2.8,'#7f8b9a')}xr(g,x-3,-8,6,16,'#0f1318')}   // bobine
  // bocca: tre denti e anello
  xrr(g,236,-49,20,98,4,'#08090c');xrr(g,238,-47,16,94,3,'#586473');xr(g,238,-47,16,5,'#93a0b0');for(const s of[-1,1]){saPoly(g,[[250,s*47],[262,s*40],[262,s*18],[250,s*12]],'#0b0d11');saPoly(g,[[251,s*44],[259.5,s*38],[259.5,s*20],[251,s*15]],'#e0a81e')}xr(g,240,-10,18,20,'#0a2a35');xr(g,242,-6,16,12,'#8ff0ff');
  // culatta corazzata: lastre a cuneo, aletta di raffreddamento, nucleo
  saPoly(g,[[-206,-40],[-176,-70],[-30,-70],[44,-38],[44,38],[-30,70],[-176,70],[-206,40]],'#07090c');saPoly(g,[[-203,-38],[-175,-67],[-31,-67],[41,-36],[41,36],[-31,67],[-175,67],[-203,38]],'#4d5868');saPoly(g,[[-203,-38],[-175,-67],[-31,-67],[41,-36],[38,-28],[-34,-56],[-172,-56],[-194,-34]],'#8c99aa');saPoly(g,[[-203,38],[-175,67],[-31,67],[41,36],[38,28],[-34,56],[-172,56],[-194,34]],'#2b333d');
  xst(g,'rgba(0,0,0,.5)',2);g.beginPath();g.moveTo(-34,-67);g.lineTo(-34,67);g.moveTo(-172,-67);g.lineTo(-172,67);g.stroke();
  for(let i=0;i<7;i++){xr(g,-198+i*4,-26,2.2,52,'#12161b');xr(g,-196+i*4,-26,1.4,52,'#9aa6b6')}   // radiatore
  for(const s of[-1,1]){xr(g,-24,s*30-9,52,18,'#0d1116');for(let k=0;k<6;k++)xr(g,-21+k*8,s*30-6.5,5,13,k%2?'#b23a2a':'#d8d2c4');xst(g,'#14181e',5);g.beginPath();g.moveTo(-166,s*48);g.quadraticCurveTo(-120,s*82,-40,s*60);g.stroke();xst(g,'#c98a45',2.6);g.stroke()}   // cavi e pannelli
  xc(g,-108,0,51,'#07090c');xc(g,-108,0,48,'#9aa7b8');xc(g,-108,0,43,'#262d36');for(let i=0;i<12;i++){g.save();g.translate(-108,0);g.rotate(i*TAU/12);xr(g,33,-4,9,8,i%3?'#55606f':'#e0a81e');g.restore()}xc(g,-108,0,32,'#0a0d11');xc(g,-108,0,29,'#05303e');xGlow(g,-108,0,31,'rgba(110,235,255,.95)');xc(g,-108,0,10,'#effeff');
  xst(g,'#0b0d11',3);for(let i=0;i<3;i++){const a=i*TAU/3+.5;g.beginPath();g.moveTo(-108+Math.cos(a)*10,Math.sin(a)*10);g.lineTo(-108+Math.cos(a)*32,Math.sin(a)*32);g.stroke()}
  g.save();g.fillStyle='rgba(240,244,250,.8)';g.font='bold 15px monospace';g.textAlign='center';g.fillText('XR-9',3,5);g.restore();saBolt(g,[[-164,-60],[-120,-61],[-80,-61],[-164,60],[-120,61],[-80,61],[26,-26],[26,26]])},
 // relitto: affusto sventrato, canna spezzata e pezzi bruciati
 saRel(g,w,h){xGlow(g,-60,0,230,'rgba(0,0,0,.75)');xc(g,-120,0,98,'#15171a');xc(g,-120,0,88,'#23262b');for(let i=0;i<36;i++){if(i%7==3)continue;g.save();g.translate(-120,0);g.rotate(i*TAU/36);xr(g,89,-3,9,6,'#2f343b');g.restore()}
  saPoly(g,[[-200,-30],[-170,-66],[-110,-60],[-84,-34],[-104,-8],[-72,20],[-96,52],[-150,64],[-196,36],[-176,4]],'#0c0d0f');saPoly(g,[[-192,-28],[-166,-58],[-118,-54],[-98,-34],[-124,-18],[-150,-26]],'#3a3f47');saPoly(g,[[-188,32],[-148,56],[-104,46],[-92,24],[-130,14]],'#31363d');
  g.save();g.translate(70,14);g.rotate(.16);for(const s of[-1,1]){xr(g,-66,s*22-12,132,24,'#0b0c0e');xr(g,-64,s*22-10,128-s*20,20,'#3d434b')}for(let i=0;i<5;i++){xr(g,-52+i*26,-38,10,76,'#1a1d21');xr(g,-50+i*26,-34,6,14,'#7a4e26')}g.restore();
  g.save();g.translate(206,-44);g.rotate(-.75);xr(g,-40,-24,80,48,'#0b0c0e');xr(g,-38,-22,76,18,'#444a53');xr(g,-38,4,60,18,'#353a42');xr(g,28,-30,12,60,'#22262b');g.restore();
  for(let i=0;i<26;i++){const a=xh(i,1)*TAU,d=60+xh(i,2)*170,s=5+xh(i,3)*15;g.save();g.translate(-20+Math.cos(a)*d,Math.sin(a)*d*.5);g.rotate(xh(i,4)*6);saPoly(g,[[-s,-s*.4],[s*.6,-s*.6],[s,s*.3],[-s*.4,s*.6]],['#3d434b','#22262b','#6a4a2a','#4f5863'][i%4]);g.restore()}
  for(const[x,y,r]of[[-118,-4,34],[-60,30,16],[90,6,14]]){xGlow(g,x,y,r,'rgba(255,120,40,.75)');xGlow(g,x,y,r*.45,'rgba(255,220,140,.9)')}}
});
// luci che al crepuscolo restano accese
Object.assign(XL,{
 saGun(g){xGlow(g,-108,0,46,'rgba(110,235,255,.8)');xc(g,-108,0,9,'#effeff');xGlow(g,250,0,26,'rgba(110,235,255,.6)');for(const s of[-1,1])xGlow(g,73,s*55,12,'rgba(255,176,46,.8)')},
 saGen(g,w){xGlow(g,0,0,w*.24,'rgba(110,235,255,.9)');xc(g,0,0,w*.05,'#f0feff')},
 saCap(g,w){xGlow(g,0,0,w*.34,'rgba(120,235,255,.85)')},
 saWall(g,w,h,P,v){if(!(v%2)){xr(g,-w*.3,-.8,w*.6,1.6,'#6fe6fb')}},
 saBunk(g,w){for(let i=0;i<8;i++){g.save();g.rotate((i+.5)*Math.PI/4);xr(g,w*.38,-4,2,8,'#ff7a45');g.restore()}xGlow(g,0,0,9,'rgba(255,176,46,.8)')}
});
// basamenti (sfondo): ponte del forte e piazzole dei generatori · f.a = verso della canna, f.af = giro degli anelli rispetto ad essa
Object.assign(PF,{
 saBase(g,f){const r=f.r,oc=(R,k)=>{g.beginPath();for(let i=0;i<8;i++){const a=f.af+Math.PI/8+i*Math.PI/4+(k||0);g.lineTo(Math.cos(a)*R,Math.sin(a)*R)}g.closePath()};
  xc(g,3,5,r+3,'rgba(0,0,0,.3)');xc(g,0,0,r,'#2b3037');xc(g,0,0,r-5,'#474e58');
  g.save();g.beginPath();g.arc(0,0,r-5,0,TAU);g.clip();for(let i=-13;i<13;i++)for(let j=-13;j<13;j++){const q=xh(i+40,j+40,911);if(q<.5)xr(g,i*40+1,j*40+1,38,38,q<.25?'rgba(255,255,255,.035)':'rgba(0,0,0,.07)')}g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1.4;g.beginPath();for(let i=-13;i<14;i++){g.moveTo(i*40,-r);g.lineTo(i*40,r);g.moveTo(-r,i*40);g.lineTo(r,i*40)}g.stroke();g.restore();
  const HR=(R,w)=>{oc(R/Math.cos(Math.PI/8));g.lineWidth=w;g.strokeStyle='#17191d';g.stroke();g.setLineDash([15,15]);g.strokeStyle='rgba(224,168,30,.8)';g.stroke();g.setLineDash([])};HR(400,9);oc(323/Math.cos(Math.PI/8));g.strokeStyle='rgba(90,220,245,.28)';g.lineWidth=3;g.stroke();
  xc(g,0,0,258,'rgba(8,10,14,.42)');g.strokeStyle='rgba(224,168,30,.75)';g.lineWidth=6;g.setLineDash([26,18]);g.beginPath();g.arc(0,0,252,0,TAU);g.stroke();g.setLineDash([]);
  for(let i=0;i<24;i++){g.save();g.rotate(i*TAU/24);xr(g,232,-1.5,14,3,'rgba(230,236,244,.45)');g.restore()}
  for(const s of[-1,1])for(const u of[-150,20]){g.strokeStyle='#101318';g.lineWidth=17;g.beginPath();g.moveTo(u,s*172);g.lineTo(u*.7-20,s*66);g.stroke();for(const k of[-4.5,0,4.5]){g.strokeStyle=k?'#b7793a':'#4fd4ee';g.lineWidth=2.6;g.beginPath();g.moveTo(u+k,s*172);g.lineTo(u*.7-20+k,s*66);g.stroke()}}   // cavi dai condensatori
  const sg=g.createLinearGradient(262,0,470,0);sg.addColorStop(0,'rgba(5,6,8,.6)');sg.addColorStop(1,'rgba(5,6,8,0)');saPoly(g,[[262,-34],[470,-78],[470,78],[262,34]],sg);   // bruciatura davanti alla bocca
  g.fillStyle='rgba(235,240,248,.4)';g.font='bold 30px monospace';g.textAlign='center';g.save();g.translate(-216,0);g.rotate(-Math.PI/2);g.fillText('ZONA DI TIRO',0,0);g.restore();
  xc(g,0,0,r,'rgba(0,0,0,0)');g.strokeStyle='#11141a';g.lineWidth=10;g.beginPath();g.arc(0,0,r-6,0,TAU);g.stroke();g.strokeStyle='rgba(96,225,250,.75)';g.lineWidth=3;g.beginPath();g.arc(0,0,r-8,0,TAU);g.stroke();
  for(let i=0;i<16;i++){g.save();g.rotate(i*TAU/16);xrr(g,r-22,-15,26,30,5,'#0c0f13');xrr(g,r-20,-13,22,26,4,'#5d6878');xr(g,r-10,-8,6,16,'#8ff0ff');g.restore()}},   // proiettori dello scudo
 saGenBase(g,f){const r=f.r;xc(g,3,5,r+2,'rgba(0,0,0,.28)');xc(g,0,0,r,'#2b3037');xc(g,0,0,r-4,'#4a515b');g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1.4;g.beginPath();for(let i=0;i<16;i++){const a=i*TAU/16;g.moveTo(Math.cos(a)*90,Math.sin(a)*90);g.lineTo(Math.cos(a)*(r-4),Math.sin(a)*(r-4))}for(const R of[112,140,170]){g.moveTo(R,0);g.arc(0,0,R,0,TAU)}g.stroke();
  g.strokeStyle='rgba(224,168,30,.8)';g.lineWidth=7;g.setLineDash([18,14]);g.beginPath();g.arc(0,0,r-14,0,TAU);g.stroke();g.setLineDash([]);
  g.strokeStyle='#101318';g.lineWidth=20;g.beginPath();g.moveTo(78,0);g.lineTo(r-2,0);g.stroke();for(const k of[-5.5,0,5.5]){g.strokeStyle=k?'#b7793a':'#4fd4ee';g.lineWidth=3;g.beginPath();g.moveTo(78,k);g.lineTo(r-2,k);g.stroke()}   // cavo verso la superarma
  xrr(g,r-26,-16,28,32,5,'#0c0f13');xr(g,r-20,-9,16,18,'#8ff0ff')}
});
// ----- parti animate -----
const SAC={};   // immagini pronte: cupola (azzurra e arancione), relitto, luce tonda
function saCv(k,w,h,f){let c=SAC[k];if(c)return c;c=SAC[k]=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),c);return c}
const saDome=k=>saCv('d'+k,800,800,g=>{const R=398,C=k?'255,150,70':'110,228,255';g.translate(400,400);g.beginPath();g.arc(0,0,R,0,TAU);g.clip();
 const gr=g.createRadialGradient(0,0,R*.25,0,0,R);gr.addColorStop(0,'rgba('+C+',.05)');gr.addColorStop(.7,'rgba('+C+',.13)');gr.addColorStop(.93,'rgba('+C+',.34)');gr.addColorStop(1,'rgba('+C+',.85)');g.fillStyle=gr;g.fillRect(-R,-R,2*R,2*R);
 // esagoni schiacciati verso il bordo: danno la curvatura della cupola
 const B=(x,y)=>{const d=Math.hypot(x,y);if(d<1)return[x,y];const m=Math.sin(Math.min(1.54,d/R))*R/.9995;return[x/d*m,y/d*m]},a=34;g.lineWidth=1.6;
 for(let j=-13;j<=13;j++)for(let i=-13;i<=13;i++){const x=(i+(j&1)/2)*a*1.732,y=j*a*1.5;if(Math.hypot(x,y)>R*1.62)continue;const q=xh(i+30,j+30,515);g.beginPath();for(let v=0;v<6;v++){const t=Math.PI/6+v*Math.PI/3,p=B(x+Math.cos(t)*a,y+Math.sin(t)*a);v?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.closePath();if(q>.82){g.fillStyle='rgba('+C+','+(.05+q*.07)+')';g.fill()}g.strokeStyle='rgba('+C+',.34)';g.stroke()}
 const hl=g.createRadialGradient(-R*.4,-R*.45,0,-R*.4,-R*.45,R*.6);hl.addColorStop(0,'rgba(255,255,255,.2)');hl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hl;g.fillRect(-R,-R,2*R,2*R)});
// ===== cupola delle ARENE: la stessa della superarma (esagoni, velo più denso sul bordo), molto più trasparente e con la sagoma dello stadio =====
// Solo grafica: non è un ostacolo, non ferma mech, colpi o AI e non copre la vista. Si disegna sopra chi sta a terra e sotto chi vola (draw in AGrender.js). Un'immagine per arena, pronta dopo il primo disegno.
const AR_DOME_A=.25;   // opacità della cupola: 0 = invisibile · la superarma è a circa .82
const AR_DOME_C='110,228,255';   // colore (r,g,b): l'azzurro della superarma
const ARD={m:null,L:[]};   // arene della mappa: {f, c immagine, p contorno, r raggio}
// immagine di una cupola: semiassi A, B · n = forma (2 ellisse, di più = squadrata) · a = lato degli esagoni · z = pixel per unità · lw = spessore delle linee · col = colore 'r,g,b' (se manca, AR_DOME_C). La usano le arene e tutti gli scudi (shieldDome in AGart.js)
function domeImg(A,B,n,a,z,lw,col){const c=document.createElement('canvas'),C=col||AR_DOME_C;c.width=Math.ceil(2*A*z);c.height=Math.ceil(2*B*z);const g=c.getContext('2d');g.setTransform(z,0,0,z,A*z,B*z);
 const rel=(x,y)=>Math.pow(Math.pow(Math.abs(x/A),n)+Math.pow(Math.abs(y/B),n),1/n);   // 0 al centro, 1 sul bordo
 g.save();g.beginPath();sePath(g,A,B,n);g.clip();
 {const w=240,h=Math.max(2,Math.round(w*B/A)),t=document.createElement('canvas');t.width=w;t.height=h;const q=t.getContext('2d'),I=q.createImageData(w,h),D=I.data,K=C.split(',').map(Number),S=[[0,.05],[.25,.05],[.7,.13],[.93,.34],[1,.85],[9,.85]];   // velo: stessi gradini della superarma
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const d=rel(((i+.5)/w*2-1)*A,((j+.5)/h*2-1)*B),o=(j*w+i)*4;let k=0;while(d>S[k+1][0])k++;D[o]=K[0];D[o+1]=K[1];D[o+2]=K[2];D[o+3]=255*lerp(S[k][1],S[k+1][1],(d-S[k][0])/(S[k+1][0]-S[k][0]))}
  q.putImageData(I,0,0);g.drawImage(t,-A,-B,2*A,2*B)}
 // esagoni schiacciati verso il bordo: danno la curvatura
 const P=(x,y)=>{const d=rel(x,y);if(d<.003)return[x,y];const m=Math.sin(Math.min(1.54,d))/d;return[x*m,y*m]},ni=Math.ceil(A*1.62/(a*1.732))+1,nj=Math.ceil(B*1.62/(a*1.5))+1;g.lineWidth=lw;g.strokeStyle='rgba('+C+',.34)';
 for(let j=-nj;j<=nj;j++)for(let i=-ni;i<=ni;i++){const x=(i+(j&1)/2)*a*1.732,y=j*a*1.5;if(rel(x,y)>1.62)continue;const q=xh(i+30,j+30,517);g.beginPath();for(let v=0;v<6;v++){const t=Math.PI/6+v*Math.PI/3,p=P(x+Math.cos(t)*a,y+Math.sin(t)*a);v?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.closePath();if(q>.82){g.fillStyle='rgba('+C+','+(.05+q*.07)+')';g.fill()}g.stroke()}
 const hl=g.createRadialGradient(-A*.4,-B*.45,0,-A*.4,-B*.45,A*.6);hl.addColorStop(0,'rgba(255,255,255,.2)');hl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hl;g.fillRect(-A,-B,2*A,2*B);g.restore();return c}
const arDomeImg=f=>domeImg(f.A,f.B,f.n,26,Math.min(2,1800/(2*f.A)),1.4);
function arDomeDraw(){if(ARD.m!==M){ARD.m=M;for(const q of ARD.L)if(q.c)q.c.width=0;ARD.L=(M.flat||[]).filter(f=>f.k=='arena').map(f=>({f,c:null,p:null,r:Math.hypot(f.A,f.B)}))}
 for(const q of ARD.L){const f=q.f,{A,B,n}=f;if(!saVis(f.x,f.y,q.r+20))continue;if(!q.c){q.c=arDomeImg(f);q.p=new Path2D();sePath(q.p,A-1,B-1,n)}
  const t=performance.now()/1000,al=AR_DOME_A*(1+.12*Math.sin(t*1.7)),L=q.len||(q.len=(()=>{let s=0,o=sePt(A,B,n,0);for(let i=1;i<=128;i++){const p=sePt(A,B,n,i/128*TAU);s+=Math.hypot(p[0]-o[0],p[1]-o[1]);o=p}return s})());
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.a||0);ctx.globalAlpha=al;ctx.drawImage(q.c,-A,-B,2*A,2*B);
  ctx.strokeStyle='rgba(190,247,255,.95)';ctx.lineWidth=2;ctx.stroke(q.p);
  ctx.globalAlpha=al*.6;ctx.lineWidth=6;ctx.setLineDash([L*.12,L*.38]);ctx.lineDashOffset=-t*L*.05;ctx.stroke(q.p);ctx.restore()}}   // due riflessi che girano lungo il bordo
const saDot=()=>saCv('l',128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(150,240,255,.75)');r.addColorStop(1,'rgba(60,190,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const saDotR=()=>saCv('r',128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,250,230,1)');r.addColorStop(.25,'rgba(255,150,70,.8)');r.addColorStop(1,'rgba(255,50,20,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const saGl=(x,y,r,a,red)=>{if(a<=.01)return;ctx.globalAlpha=Math.min(1,a);ctx.drawImage(red?saDotR():saDot(),x-r,y-r,2*r,2*r)};
function saDrawGround(){const S=MD.sa;if(!S||!S.gun.dead||!saVis(S.x,S.y,320))return;const c=saCv('rel'+(duskOn()?1:0),680,360,(g,s)=>{g.translate(340,180);XA.saRel(g,520,232);if(duskOn())duskShade(g,s)});ctx.save();ctx.translate(S.x,S.y);ctx.rotate(S.a);ctx.globalAlpha=clamp(S.gd*1.4,0,1);ctx.drawImage(c,-340,-180);ctx.restore()}
// cannone e generatori: nuclei che pulsano, bobine che si accendono una dopo l'altra col conto alla rovescia, scariche nell'ultimo minuto
function saDrawWorld(){const S=MD.sa;if(!S)return;const n=performance.now()/1000,m=MS,o=S.gun;ctx.save();ctx.globalCompositeOperation='lighter';
 for(const g of S.gens)if(!g.dead&&(g.va||0)>.03&&saVis(g.x,g.y,130)){const p=.5+.5*Math.sin(n*3.2+g.sg);saGl(g.x,g.y,34+10*p,(.5+.35*p)*g.va);for(let i=0;i<6;i++){const a=g.a+Math.PI/6+i*Math.PI/3,k=(n*1.4+i/6)%1;saGl(g.x+Math.cos(a)*(56-34*k),g.y+Math.sin(a)*(56-34*k),7,.75*g.va*Math.sin(k*Math.PI))}}
 const va=SAF.on?1:o.va||0;if(!o.dead&&va>.03&&saVis(S.x,S.y,330)){const ch=m.sfi>0?1:m.sat?1-clamp(m.stm/SA_T,0,1):0,fr=SAF.on?clamp(SAF.t/SA_F_T[0],0,1):0,hot=m.sat&&(m.stm<60||SAF.on);ctx.translate(S.x,S.y);ctx.rotate(S.a);
  const p=.5+.5*Math.sin(n*(m.sat?3+ch*9:1.6));saGl(-108,0,40+16*p+30*fr,(.45+.4*p+.4*ch)*va,hot);
  for(let i=0;i<8;i++){const x=52+i*24.5,on=clamp(ch*8.4-i,0,1),bl=on>0&&on<1?.6+.4*Math.sin(n*14):1,a=m.sat?on*bl:.18*Math.max(0,Math.sin(n*2-i*.6));for(const s of[-1,1])saGl(x,s*33,15+5*on,(a*.85+fr*.3)*va,hot);if(on>=1)saGl(x,0,13,.5*va,hot)}   // bobine: l'ultima si accende allo sparo
  if(m.sat){const k=(n*(1.2+ch*2.4))%1;for(let i=0;i<3;i++){const q=(k+i/3)%1;saGl(-80+q*330,0,16+10*ch,.7*Math.sin(q*Math.PI)*va,hot)}}   // impulsi lungo l'anima
  saGl(256,0,20+46*ch*ch+130*fr*fr,(.3+.5*ch+fr)*va,hot&&fr<.6);
  if(hot||ch>.8){ctx.strokeStyle='rgba(190,245,255,'+(.8*va)+')';ctx.lineWidth=1.8;const N=SAF.on?9:3;for(let i=0;i<N;i++){if(Math.random()<.35)continue;const s=Math.random()<.5?-1:1;let x=40+Math.random()*190,y=s*40;ctx.globalAlpha=va;ctx.beginPath();ctx.moveTo(x,y);for(let k=0;k<5;k++){x+=rnd(-6,26);y+=s*rnd(-6,14);ctx.lineTo(x,y)}ctx.stroke()}}}
 ctx.restore();ctx.globalAlpha=1}
// fasci dai generatori alla cupola, cupola, increspature dei colpi, caduta dello scudo, raggio finale
function saDrawAir(){const S=MD.sa;if(!S)return;const n=performance.now()/1000,R=SA_R;ctx.save();
 if(SCP){const dn=saLeft()<2;ctx.globalCompositeOperation='lighter';
  for(const g of S.gens){if(g.dead)continue;const a=Math.atan2(S.y-g.y,S.x-g.x),D=Math.hypot(S.x-g.x,S.y-g.y)-R,c=Math.cos(a),s=Math.sin(a),x0=g.x+c*30,y0=g.y+s*30,x1=g.x+c*D,y1=g.y+s*D;
   ctx.strokeStyle='#4fd4ee';ctx.globalAlpha=.16+.06*Math.sin(n*5);ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.strokeStyle='#d8fbff';ctx.globalAlpha=.5;ctx.lineWidth=2.2;ctx.stroke();
   for(let d=30+(n*420)%150;d<D;d+=150){const x=g.x+c*d,y=g.y+s*d;if(saVis(x,y,20))saGl(x,y,13,.85)}saGl(x1,y1,46,.6+.25*Math.sin(n*7))}
  if(saVis(S.x,S.y,R+30)){ctx.globalCompositeOperation='source-over';const fk=dn?(.62+.22*Math.sin(n*23)*Math.sin(n*7.1)+(Math.random()<.05?-.35:0)):1,k=S.fk||0,al=clamp((.82+.1*Math.sin(n*1.7))*fk*(1-.5*k*(Math.random())),.12,1);
   ctx.translate(S.x,S.y);ctx.save();ctx.rotate(n*.03);ctx.globalAlpha=al;ctx.drawImage(saDome(dn?1:0),-R,-R,2*R,2*R);ctx.restore();
   ctx.globalAlpha=al;ctx.strokeStyle=dn?'rgba(255,180,110,.95)':'rgba(190,247,255,.95)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,R-1,0,TAU);ctx.stroke();
   ctx.globalAlpha=al*.5;ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,0,R-5,n*.7,n*.7+.9);ctx.stroke();ctx.beginPath();ctx.arc(0,0,R-5,n*.7+Math.PI,n*.7+Math.PI+.9);ctx.stroke();ctx.translate(-S.x,-S.y)}}
 else if(S.fall>=0&&S.fall<1.3&&saVis(S.x,S.y,R*1.4)){const t=S.fall/1.3,e=1-(1-t)*(1-t);ctx.translate(S.x,S.y);ctx.globalAlpha=(1-t)*(Math.random()<.3?.45:1);ctx.drawImage(saDome(1),-R*(1+e*.12),-R*(1+e*.12),2*R*(1+e*.12),2*R*(1+e*.12));ctx.globalCompositeOperation='lighter';ctx.strokeStyle='#bff6ff';
  for(let i=0;i<54;i++){const a=i*TAU/54+xh(i,3),d=R*(.35+xh(i,5)*.65)*(1+e*.35),w=9+xh(i,7)*18,b=a+e*3*(xh(i,9)-.5);ctx.globalAlpha=(1-t)*.9;ctx.lineWidth=2;ctx.save();ctx.translate(Math.cos(a)*d,Math.sin(a)*d);ctx.rotate(b*2);ctx.beginPath();ctx.moveTo(-w*.5,-w*.3);ctx.lineTo(w*.5,-w*.2);ctx.lineTo(w*.1,w*.45);ctx.closePath();ctx.stroke();ctx.restore()}ctx.translate(-S.x,-S.y)}   // la cupola va in frantumi
 if(SAH.length&&SCP){ctx.globalCompositeOperation='lighter';for(const h of SAH){if(!saVis(h.x,h.y,90))continue;const t=h.t/.7,a=Math.atan2(h.y-S.y,h.x-S.x),w=(.05+t*.2)*h.k;saGl(h.x,h.y,30*h.k*(1+t),(1-t)*.9);ctx.strokeStyle='#d6faff';ctx.globalAlpha=(1-t)*.9;ctx.lineWidth=4*(1-t)+1;for(const q of[0,14,28]){ctx.beginPath();ctx.arc(S.x,S.y,R-2-q*(1+t),a-w*(1-q/60),a+w*(1-q/60));ctx.stroke()}}}
 if(SAF.bm)saDrawBeam(S,n);ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
// il raggio: alone largo, corpo, nucleo bianco, eliche di energia, anelli che corrono, fronte incandescente; poi l'impatto sulla base
function saDrawBeam(S,n){const t=SAF.t-SA_F_T[0],end=SA_F_T[1]-SA_F_T[0],up=clamp(t/.12,0,1),dn=clamp((end+.6-t)/.9,0,1),w=(64+26*Math.exp(-t*5)+6*Math.sin(n*70))*up*dn,L=SAF.fd,x0=258;ctx.save();ctx.translate(S.x,S.y);ctx.rotate(S.a);ctx.globalCompositeOperation='lighter';
 if(w>1&&L>x0){const bar=(h,st,a)=>{const g=ctx.createLinearGradient(0,-h,0,h);for(const[p,c]of st)g.addColorStop(p,c);ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(x0,-h,L-x0,2*h)};
  bar(w*3.4,[[0,'rgba(20,90,255,0)'],[.5,'rgba(60,170,255,.55)'],[1,'rgba(20,90,255,0)']],.9);bar(w*1.5,[[0,'rgba(60,200,255,0)'],[.3,'rgba(90,220,255,.7)'],[.5,'rgba(210,250,255,1)'],[.7,'rgba(90,220,255,.7)'],[1,'rgba(60,200,255,0)']],1);
  ctx.globalAlpha=1;ctx.fillStyle='#ffffff';ctx.fillRect(x0,-w*.42,L-x0,w*.84);
  // solo il tratto visibile per eliche e anelli
  const c=Math.cos(S.a),s=Math.sin(S.a),cx=camX+W/zoom/2-S.x,cy=camY+H/zoom/2-S.y,um=cx*c+cy*s,hv=Math.hypot(W,H)/zoom/2+60,a0=Math.max(x0,um-hv),a1=Math.min(L,um+hv);
  for(let k=0;k<4;k++){ctx.strokeStyle=k%2?'rgba(255,120,220,.9)':'rgba(150,245,255,.95)';ctx.lineWidth=4;ctx.globalAlpha=.85;ctx.beginPath();for(let x=a0;x<=a1;x+=16){const y=Math.sin(x*.021-n*26+k*Math.PI/2)*w*(1.05+.12*k);x==a0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()}
  ctx.strokeStyle='#e8fdff';for(let x=x0+(n*1900)%230;x<a1;x+=230)if(x>a0){ctx.globalAlpha=.7;ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,0,w*.28,w*1.9,0,0,TAU);ctx.stroke()}
  for(let i=0;i<26;i++){const x=lerp(a0,a1,Math.random()),y=(Math.random()<.5?-1:1)*w*rnd(.7,2.6);ctx.globalAlpha=Math.random();ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rnd(20,90),y);ctx.stroke()}
  saGl(x0,0,w*4.2,.95);saGl(x0,0,w*1.8,1);}
 ctx.restore();
 if(SAF.hit){const q=SAF.t-SAF.ht,x=START[0],y=START[1];ctx.save();ctx.globalCompositeOperation='lighter';const e=1-Math.exp(-q*2.2),f=Math.exp(-q*.55);saGl(x,y,260+980*e,f);saGl(x,y,160+620*e,f*.95,1);saGl(x,y,90+300*e,f);
  for(let i=0;i<4;i++){const k=q-i*.28;if(k<0)continue;const r=k*620,a=Math.max(0,1-k/2.2);ctx.globalAlpha=a;ctx.strokeStyle=i%2?'#ffb070':'#c9f8ff';ctx.lineWidth=(34-i*5)*a+2;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke()}
  ctx.globalAlpha=f*.8;for(let i=0;i<18;i++){const a=i*TAU/18+xh(i,2)*.3,r=(240+xh(i,4)*760)*e;ctx.strokeStyle=i%3?'#8feaff':'#ffd0a0';ctx.lineWidth=7*(1-e*.7);ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.35,y+Math.sin(a)*r*.35);ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.stroke()}ctx.restore()}}
// schermo: bande da cinema, buio che cresce durante la carica, lampi allo sparo e all'impatto
function saDrawScreen(){if(!SAF.on||!MD.sa)return;const t=SAF.t,E=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};ctx.save();
 if(t<SA_F_T[0]){ctx.globalAlpha=.55*E(t/SA_F_T[0]);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.18,W/2,H/2,Math.max(W,H)*.62);g.addColorStop(0,'rgba(0,4,12,0)');g.addColorStop(1,'rgba(0,4,12,1)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 const fl=(a,c)=>{if(a>.01){ctx.globalAlpha=Math.min(1,a);ctx.fillStyle=c;ctx.fillRect(0,0,W,H)}};
 if(t>=SA_F_T[0])fl(.95*Math.exp(-(t-SA_F_T[0])*4.5),'#f2feff');if(SAF.hit)fl(1.05*Math.exp(-(t-SAF.ht)*1.7),'#fffaf0');if(t>SA_F_T[1]-.8)fl(.55*E((t-SA_F_T[1]+.8)/1.2),'#1a1210');
 const b=H*.085*E(t/.7);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,W,b);ctx.fillRect(0,H-b,W,b);ctx.restore()}

// ===================== FONDALE MARINO: sfondo, barriera corallina, relitti =====================
// 1) mezzi e arredi di città dipinti sullo sfondo → mini-sottomarini, banchi di pesci, granchi, alghe, conchiglie giganti, anfore, forzieri (seaSwap, chiamata da veh in AGart.js)
const SEA_SUBN={bus:'autobus',hauler:'camion',tanker:'camion',dumper:'camion',mixer:'camion',trailer:'camion',mcrane:'camion',combine:'camion',mbt:'camion',heavy:'camion',spg:'camion',
 sam:'furgone',apc:'furgone',army:'furgone',van:'furgone',shuttle:'furgone',gunship:'furgone',pickup:'pickup',excav:'pickup',dozer:'pickup',lander:'pickup',
 jeep:'berlina',taxi:'berlina',tug:'berlina',roller:'berlina',tractor:'berlina',plow:'berlina',scout:'sportiva',quad:'sportiva',hover:'sportiva',forklift:'sportiva',fighter:'sportiva',drop:'autobus'};
const SEA_COLS=['#e8c040','#e06a2a','#3ab0c0','#d0d4d8','#7a5ac0','#40a060'];
function seaSwap(k,x,y){if(thExt()!=='sea')return null;const h=hs(x|0,y|0,4001);
 if(SEA_SUBN[k]){const n=SEA_SUBN[k];return(g,col)=>xSub(g,SEA_COLS[(h*6)|0],n)}   // mini-sottomarino della stessa misura
 if(k==='carwreck')return(g)=>{g.globalAlpha=.9;xSub(g,'#5a3a26','pickup');g.globalAlpha=1;seaCrust(g,20,8,h)};   // sottomarino affondato
 if(k==='cow'||k==='horse'||k==='sheep')return(g)=>seaFish(g,h);
 if(k==='pig'||k==='hen')return(g)=>seaCrab(g,h);
 if(k==='haybale'||k==='haysq'||k==='log'||k==='logs'||k==='trough')return(g)=>seaKelpC(g,h);
 if(k==='table'||k==='bench'||k==='sunbed'||k==='parasol'||k==='stall'||k==='shelter'||k==='tent'||k==='booth')return(g)=>[seaClam,seaAmphora,seaChest][(h*3)|0](g,h);
 return null}
function seaCrust(g,L,W,h){const C=['#e07a8a','#d8b46a','#7ad0a0','#c25fff'];for(let i=0;i<7;i++){const a=hs(i,(h*999)|0,61)*TAU;g.fillStyle=C[i%4];g.beginPath();g.arc(Math.cos(a)*L*.5*hs(i,3,63),Math.sin(a)*W*.6*hs(i,4,65),1.4+hs(i,5,67)*2,0,TAU);g.fill()}}
function seaFish(g,h){const C=[['#ffb030','#fff0c0'],['#3ac0e8','#e8fbff'],['#ff6a8a','#ffe0e8']][(h*3)|0],n=5+((h*97)|0)%4;   // piccolo banco di pesci
 for(let i=0;i<n;i++){const x=(hs(i,(h*1e4)|0,71)-.5)*26,y=(hs(i,(h*1e4)|0,73)-.5)*16,a=(hs(i,1,75)-.5)*.5;g.save();g.translate(x,y);g.rotate(a);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(1.5,2,4,1.8,0,0,TAU);g.fill();
  g.fillStyle=C[0];g.beginPath();g.ellipse(0,0,4,1.8,0,0,TAU);g.fill();g.beginPath();g.moveTo(-3.4,0);g.lineTo(-6.4,-2);g.lineTo(-6.4,2);g.closePath();g.fill();g.fillStyle=C[1];g.fillRect(-.6,-1.6,1,3.2);xc(g,2.6,-.4,.5,'#111');g.restore()}}
function seaCrab(g,h){g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(1.5,2,7,5,0,0,TAU);g.fill();g.strokeStyle='#a8301c';g.lineWidth=1.3;g.lineCap='round';   // granchio
 for(const s of[-1,1])for(let i=0;i<3;i++){g.beginPath();g.moveTo(-2+i*2,s*3);g.lineTo(-4+i*3,s*7);g.lineTo(-6+i*3,s*8.5);g.stroke()}
 for(const s of[-1,1]){g.beginPath();g.moveTo(4,s*2.5);g.lineTo(8,s*5);g.stroke();xc(g,9,s*5.4,2,'#e0502a')}
 const G=g.createRadialGradient(-1,-1,1,0,0,6);G.addColorStop(0,'#ff8a5a');G.addColorStop(1,'#b8361e');g.fillStyle=G;g.beginPath();g.ellipse(0,0,6,4.4,0,0,TAU);g.fill();xc(g,4.6,-1.4,.8,'#111');xc(g,4.6,1.4,.8,'#111')}
function seaKelpC(g,h){const C=['#3a8a3a','#5aa048','#7ab040','#2f7a5a'];g.lineCap='round';for(let i=0;i<5;i++){const a=(i/5)*TAU+h*3,L=9+hs(i,(h*1e3)|0,81)*8,w=(hs(i,2,83)-.5)*6;   // ciuffo d'alghe
  g.strokeStyle=C[i%4];g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(Math.cos(a)*L*.5-Math.sin(a)*w,Math.sin(a)*L*.5+Math.cos(a)*w,Math.cos(a)*L,Math.sin(a)*L);g.stroke();xc(g,Math.cos(a)*L,Math.sin(a)*L,1.3,'#c9d23a')}xc(g,0,0,2.4,'#2a3a1a')}
function seaClam(g){g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(2,3,11,8,0,0,TAU);g.fill();const G=g.createLinearGradient(0,-8,0,8);G.addColorStop(0,'#e8dcc0');G.addColorStop(1,'#9a8a70');g.fillStyle=G;   // conchiglia gigante socchiusa con la perla
 g.beginPath();for(let i=0;i<=10;i++){const t=i/10,x=-10+t*20;g.lineTo(x,-6-(i%2?2:0)*Math.sin(t*Math.PI))}for(let i=10;i>=0;i--){const t=i/10;g.lineTo(-10+t*20,6+(i%2?2:0)*Math.sin(t*Math.PI))}g.closePath();g.fill();
 g.fillStyle='#4a2a5a';g.beginPath();g.ellipse(0,0,8,2,0,0,TAU);g.fill();xc(g,0,0,1.8,'#f4f0ff');xc(g,-.5,-.5,.6,'#ffffff');xst(g,'rgba(80,60,40,.5)',.6);for(let x=-8;x<=8;x+=4){g.beginPath();g.moveTo(x*.6,-6);g.lineTo(x,-1.5);g.moveTo(x*.6,6);g.lineTo(x,1.5);g.stroke()}}
function seaAmphora(g,h){g.save();g.rotate(h*TAU);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(2,2.5,10,4.6,0,0,TAU);g.fill();const G=g.createLinearGradient(0,-4,0,4);G.addColorStop(0,'#d88a52');G.addColorStop(1,'#8a4a26');g.fillStyle=G;   // anfora coricata
 g.beginPath();g.ellipse(-1,0,7,4,0,0,TAU);g.fill();g.fillRect(5,-1.6,4,3.2);xr(g,9,-2.2,1.4,4.4,'#7a3e20');xst(g,'#8a4a26',1);g.beginPath();g.arc(5,-3,1.6,0,Math.PI);g.arc(5,3,1.6,Math.PI,TAU);g.stroke();xc(g,-4,-1,1.4,'rgba(120,200,140,.6)');g.restore()}
function seaChest(g,h){g.save();g.rotate((h-.5)*.8);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-7,-4,16,11);xr(g,-8,-5,16,10,'#5a3a1e');xr(g,-8,-5,16,3.4,'#7a5028');xr(g,-8.4,-5.4,1.6,10.8,'#c9a227');xr(g,6.8,-5.4,1.6,10.8,'#c9a227');xr(g,-1,-2,2,3,'#e8c040');   // forziere socchiuso con l'oro
 for(let i=0;i<5;i++)xc(g,-5+i*2.4,-5.6,1.1,'#ffd23f');g.restore()}

// 2) barriera corallina al posto dei grandi massi del fondale: stessa sagoma fisica (il poligono del masso), dentro coralli ramificati, a cervello, a tavola, ventagli, spugne, anemoni
const seaReefOn=o=>thExt()==='sea'&&!o.nd&&(o.scog||(o.r||0)>=45)&&o.pr&&o.pr[0]&&o.pr[0].vs;
const SEA_REEF_DK=.3,SEA_RF=[];   // ombra della notte sulla barriera corallina: più alto = più scura
function seaReef(o){if(!o._rf){const S=[1.25,1.5,2][clamp(G.q,0,2)],m=Math.ceil(o.r*1.05+14),cv=document.createElement('canvas');cv.width=cv.height=Math.ceil(m*2*S);const g=cv.getContext('2d');g.setTransform(S,0,0,S,m*S,m*S);   // stessa risoluzione delle altre rocce (rockMake)
 seaReefPaint(g,o);if(duskOn()){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(6,14,22,'+SEA_REEF_DK+')';g.fillRect(0,0,cv.width,cv.height)}o._rf=cv;o._rm=m;SEA_RF.push(o);if(SEA_RF.length>6){const v=SEA_RF.shift();v._rf.width=0;v._rf=null}}   // al massimo 6 barriere in memoria (tablet)   // disegnata una volta sola come immagine pronta
 ctx.drawImage(o._rf,o.x-o._rm,o.y-o._rm,o._rm*2,o._rm*2)}
// scoglio corallino visto dall'alto: massa di roccia a terrazze (4 livelli irregolari, luce da nord-ovest), crepe, incrostazioni, e colonie di corallo raggruppate che sporgono dai gradini senza essere mai tagliate dal bordo
function seaReefPaint(c,o){const V=o.pr[0].vs,R=o.r,Rn=k=>hs(o.id|0,k,4211),M0=84,PAL=['#d8566e','#e88a42','#a884e0','#e0c050','#4cb89c','#d862a4','#64a0e0','#e8a890'],p0=(Rn(1)*8)|0,C=[0,1,3,4].map(k=>PAL[(p0+k*(Rn(2)<.5?1:3))%8]);   // 4 tinte per scoglio: ogni barriera ha la sua armonia
 const edge=[];for(let i=0;i<M0;i++){const a=i/M0*TAU,x=Math.cos(a),y=Math.sin(a);let d=0;for(let k=0;k<V.length;k++){const A=V[k],B=V[(k+1)%V.length],ex=B[0]-A[0],ey=B[1]-A[1],den=x*ey-y*ex;if(Math.abs(den)<1e-9)continue;const t=(A[0]*ey-A[1]*ex)/den,u=(A[0]*y-A[1]*x)/den;if(t>0&&u>=-1e-6&&u<=1+1e-6)d=Math.max(d,t)}edge.push(d||R*.6)}   // raggio della sagoma fisica in ogni direzione
 const at=(a)=>{const t=((a/TAU%1)+1)%1*M0,i=t|0,f=t-i;return edge[i%M0]*(1-f)+edge[(i+1)%M0]*f},
  LV=[[1,.018,0],[.87,.045,1],[.68,.085,2],[.46,.13,3]],   // [quota della terrazza sul raggio, irregolarità, livello]
  rad=(l,a)=>{const[k,n,s]=LV[l];return at(a)*k*(1+n*(Math.sin(a*3+Rn(10+s)*TAU)*.9+Math.sin(a*5+Rn(20+s)*TAU)*.7+Math.sin(a*11+Rn(30+s)*TAU)*.45))-(l?0:R*.012)},
  off=l=>[-l*R*.012,-l*R*.022],path=(l,g)=>{const[ox,oy]=off(l);c.beginPath();for(let i=0;i<M0*2;i++){const a=i/M0/2*TAU,d=rad(l,a)+(g||0);c.lineTo(ox+Math.cos(a)*d,oy+Math.sin(a)*d)}c.closePath()};
 c.save();c.lineJoin='round';c.lineCap='round';
 for(const[d,al]of[[4,.16],[0,.3]]){c.save();c.translate(8,10);path(0,d);c.fillStyle='rgba(0,0,0,'+al+')';c.fill();c.restore()}   // ombra sul fondale, dal bordo morbido
 const TOP=['#3c5a5e','#4a6e6e','#5c847e','#74998a'];
 for(let l=0;l<4;l++){const[ox,oy]=off(l),h=2.5+R*.022;
  if(l){c.save();path(l-1,-1);c.clip();c.translate(h*.9,h*1.15);path(l,1.5);c.fillStyle='rgba(4,14,18,.42)';c.fill();c.restore()}   // ombra del gradino sulla terrazza sotto
  path(l);c.fillStyle=enSh(TOP[l],-.52);c.fill();   // parete del gradino
  c.save();path(l);c.clip();
  c.save();c.translate(-h*.35,-h*.6);path(l,-h*.45);const G=c.createLinearGradient(-R*.7,-R*.8,R*.7,R*.8);G.addColorStop(0,enSh(TOP[l],.2));G.addColorStop(.5,TOP[l]);G.addColorStop(1,enSh(TOP[l],-.3));c.fillStyle=G;c.fill();c.clip();   // piano della terrazza
   for(let i=0;i<R*.9;i++){const k=i+l*400+3000,a=Rn(k)*TAU,d=Math.sqrt(Rn(k+7000))*at(a)*LV[l][0],r=1+Rn(k+9000)*R*.05;c.fillStyle=['rgba(12,30,34,.13)','rgba(190,225,205,.08)','rgba(214,120,140,.13)','rgba(150,170,90,.13)'][i%4];c.beginPath();c.ellipse(Math.cos(a)*d,Math.sin(a)*d,r*1.5,r,Rn(k+50)*3,0,TAU);c.fill()}   // pietra porosa, alghe calcaree rosa, muschi
   c.restore();
  c.strokeStyle='rgba(6,18,22,.42)';for(let i=0,n=9+(R/9|0);i<n;i++){const a=(i+Rn(i+l*40+500))/n*TAU,d0=rad(l,a)+1,L=R*(.03+Rn(i+l*40+700)*.07),x=ox+Math.cos(a)*d0,y=oy+Math.sin(a)*d0,b=a+Math.PI+(Rn(i+l*40+900)-.5)*.9;c.lineWidth=1.1+Rn(i+800)*1.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(b)*L*.5+1,y+Math.sin(b)*L*.5);c.lineTo(x+Math.cos(b+.3)*L,y+Math.sin(b+.3)*L);c.stroke()}   // fenditure sul bordo
  c.restore();
  c.strokeStyle='rgba(205,240,225,.34)';c.lineWidth=1.3;c.beginPath();for(let i=0;i<=40;i++){const a=Math.PI*(.86+i/40*.86),d=rad(l,a)-1.2;c.lineTo(ox+Math.cos(a)*d,oy+Math.sin(a)*d)}c.stroke();   // filo di luce a nord-ovest
  path(l);c.strokeStyle='rgba(5,14,18,.55)';c.lineWidth=l?1:1.6;c.stroke()}
 // colonie: gruppi dello stesso corallo e colore, più fitti sui bordi delle terrazze; i pezzi si disegnano da nord a sud
 const items=[],nC=Math.round(5+R/8);
 for(let q=0;q<nC;q++){const l=[0,1,1,2,2,3][q%6],a=(q*2.39996+Rn(q+60)*.7),d=rad(l,a)*(l==3?.55*Rn(q+80):.9),ty=(Rn(q+100)*6)|0,col=C[(Rn(q+120)*4)|0],n=3+(Rn(q+140)*4|0),big=clamp(R*.1,6,12);
  for(let i=0;i<n;i++){const s=big*(i?.45+Rn(q*9+i+200)*.5:1.15),b=Rn(q*9+i+400)*TAU,e=i?big*(.9+Rn(q*9+i+600)*1.3):0;let x=Math.cos(a)*d+Math.cos(b)*e,y=Math.sin(a)*d+Math.sin(b)*e;
   const D=Math.hypot(x,y),mx=at(Math.atan2(y,x))-s*.8;if(D>mx){if(mx<s)continue;x*=mx/D;y*=mx/D}   // mai oltre la sagoma
   if(items.some(t=>Math.hypot(t.x-x,t.y-y)<(t.s+s)*.62))continue;items.push({x,y,s,ty,col:enSh(col,(Rn(q*9+i+800)-.5)*.24),k:q*97+i*13+1000})}}
 for(let i=0;i<R*.55;i++){const a=Rn(i+2000)*TAU,d=Math.sqrt(Rn(i+2200))*at(a)*.93,x=Math.cos(a)*d,y=Math.sin(a)*d;if(items.some(t=>Math.hypot(t.x-x,t.y-y)<t.s))continue;   // ciuffi d'alga e piccoli polipi fra una colonia e l'altra
  if(i%3){c.strokeStyle=i%2?'#6f9a4a':'#4f8450';c.lineWidth=1.1;for(let k=-1;k<2;k++){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+k*1.5,y-2.5,x+k*3,y-4-Rn(i+k+2400)*2);c.stroke()}}else{xc(c,x,y,1.7,enSh(C[i%4],-.3));xc(c,x-.3,y-.4,1,enSh(C[i%4],.25))}}
 items.sort((a,b)=>a.y-b.y);for(const t of items)seaCoral(c,t.x,t.y,t.s,t.ty,t.col,j=>Rn(t.k+j));c.restore()}
// un corallo di raggio s: 0 ramificato · 1 a cervello · 2 a tavola · 3 ventaglio · 4 spugne a tubo · 5 anemone · H(j) = numeri fissi
function seaCoral(c,x,y,s,t,col,H){const dk=enSh(col,-.45),lt=enSh(col,.35);c.fillStyle='rgba(3,12,16,.34)';c.beginPath();c.ellipse(x+s*.22,y+s*.3,s,s*.86,0,0,TAU);c.fill();
 if(t==0){const n=6+(H(1)*3|0),B=[];for(let i=0;i<n;i++){const a=(i+H(i+2)*.5)/n*TAU,L=s*(.8+H(i+12)*.25),p=[x+Math.cos(a)*L*.52,y+Math.sin(a)*L*.52];B.push([x,y,p[0],p[1],.24]);for(const d of[-.42,.38]){const q=[x+Math.cos(a+d)*L,y+Math.sin(a+d)*L];B.push([p[0],p[1],q[0],q[1],.17])}}
  for(const[w,co,o]of[[.13,dk,0],[0,col,0],[-.11,lt,-.05]])for(const b of B){c.strokeStyle=co;c.lineWidth=Math.max(.6,s*(b[4]+w));c.beginPath();c.moveTo(b[0]+o*s,b[1]+o*s);c.lineTo(b[2]+o*s,b[3]+o*s);c.stroke()}
  for(const b of B)if(b[4]<.2)xc(c,b[2],b[3],s*.085,'#fff0e0')}   // punte chiare
 else if(t==1){xc(c,x,y,s,dk);const g=c.createRadialGradient(x-s*.35,y-s*.4,s*.1,x,y,s);g.addColorStop(0,lt);g.addColorStop(.55,col);g.addColorStop(1,enSh(col,-.35));c.fillStyle=g;c.beginPath();c.arc(x,y,s*.94,0,TAU);c.fill();
  c.save();c.beginPath();c.arc(x,y,s*.88,0,TAU);c.clip();c.strokeStyle=enSh(col,-.38);c.lineWidth=Math.max(.8,s*.09);const r0=H(3)*TAU;for(let k=-3;k<4;k++){c.beginPath();for(let i=0;i<=14;i++){const u=(i/7-1)*s,v=k*s*.27+Math.sin(i*1.5+k*2.1+H(4)*6)*s*.085;c.lineTo(x+u*Math.cos(r0)-v*Math.sin(r0),y+u*Math.sin(r0)+v*Math.cos(r0))}c.stroke()}c.restore()}   // solchi a meandro
 else if(t==2){const a=H(1)*3,rim=(k,f,dx,dy)=>{c.fillStyle=f;c.beginPath();for(let i=0;i<22;i++){const u=i/22*TAU,r=s*k*(1+.07*Math.sin(u*5+H(5)*6)+.04*Math.sin(u*9));c.lineTo(x+dx+Math.cos(u+a)*r,y+dy+Math.sin(u+a)*r*.88)}c.closePath();c.fill()};
  rim(1,dk,.6,1.2);rim(.98,col,0,0);c.strokeStyle='rgba(20,10,24,.22)';c.lineWidth=.7;for(let i=0;i<14;i++){const u=i/14*TAU;c.beginPath();c.moveTo(x+Math.cos(u)*s*.25,y+Math.sin(u)*s*.22);c.lineTo(x+Math.cos(u)*s*.86,y+Math.sin(u)*s*.76);c.stroke()}
  rim(.62,dk,s*.03+.5,s*.05+.9);rim(.6,enSh(col,.16),-s*.04,-s*.05);rim(.3,lt,-s*.07,-s*.09)}   // piatti sovrapposti
 else if(t==3){const a=-Math.PI/2+(H(1)-.5)*1.6,bx=x-Math.cos(a)*s*.85,by=y-Math.sin(a)*s*.85,A=1.05,P=(u,k)=>{const L=1.75*s*(1-.22*u*u)*k;return[bx+Math.cos(a+u*A)*L,by+Math.sin(a+u*A)*L]};
  c.fillStyle=dk;c.globalAlpha*=.8;c.beginPath();c.moveTo(bx,by);for(let i=-8;i<9;i++){const p=P(i/8,1+(i&1?.04:-.03));c.lineTo(p[0],p[1])}c.closePath();c.fill();c.globalAlpha/=.8;
  c.strokeStyle=col;c.lineWidth=Math.max(.8,s*.09);for(let i=-4;i<5;i++){const p=P(i/4.3,.5),q=P(i/4.1,.97);c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(p[0],p[1],q[0],q[1]);c.stroke()}
  c.strokeStyle=lt;c.lineWidth=.7;for(const k of[.4,.6,.8]){c.beginPath();for(let i=-6;i<7;i++){const p=P(i/6.2,k);c.lineTo(p[0],p[1])}c.stroke()}}   // trama del ventaglio
 else if(t==4){const n=4+(H(1)*3|0),T=[];for(let i=0;i<n;i++){const a=i/n*TAU+H(2)*6,d=i?s*.55:0;T.push([x+Math.cos(a)*d,y+Math.sin(a)*d,s*(.3+H(i+5)*.14)])}T.sort((p,q)=>p[1]-q[1]);
  for(const[u,v,r]of T){xc(c,u+.6,v+1.4,r*1.06,dk);const g=c.createRadialGradient(u-r*.4,v-r*.5,r*.1,u,v,r);g.addColorStop(0,lt);g.addColorStop(1,col);c.fillStyle=g;c.beginPath();c.arc(u,v,r,0,TAU);c.fill();xc(c,u,v,r*.56,enSh(col,-.72));c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=.7;c.beginPath();c.arc(u,v,r*.62,2.6,5);c.stroke()}}   // bocche delle spugne
 else{xc(c,x,y,s*.5,dk);for(const[w,co]of[[.2,dk],[.12,col]])for(let k=0;k<13;k++){const a=k*TAU/13+H(1),L=s*(.78+H(k+3)*.2);c.strokeStyle=co;c.lineWidth=Math.max(.7,s*w);c.beginPath();c.moveTo(x+Math.cos(a)*s*.2,y+Math.sin(a)*s*.2);c.quadraticCurveTo(x+Math.cos(a+.35)*L*.6,y+Math.sin(a+.35)*L*.6,x+Math.cos(a+.12)*L,y+Math.sin(a+.12)*L);c.stroke();if(co===col)xc(c,x+Math.cos(a+.12)*L,y+Math.sin(a+.12)*L,s*.075,lt)}
  xc(c,x,y,s*.27,enSh(col,-.2));xc(c,x-s*.05,y-s*.06,s*.15,'#fff0cc')}}
// coralli cresciuti sui relitti (nave e sottomarino): gli stessi disegni degli scogli (seaCoral), a colonie dello stesso tipo e colore, più fitte lungo i fianchi
// H(k) = numeri fissi del relitto · lim(x) = [centro, mezza larghezza] dello scafo in x, o null dove lo scafo manca
function seaWreckCorals(c,w,h,H,lim){const PAL=['#d8566e','#e88a42','#a884e0','#e0c050','#4cb89c','#d862a4','#64a0e0','#e8a890'],p0=(H(1)*8)|0,big=clamp(h*.13,5.5,11),nC=Math.round(4+w/38),it=[];c.save();c.lineJoin='round';c.lineCap='round';
 for(let q=0;q<nC;q++){const cx=((q+.2+H(q+10)*.6)/nC-.5)*w*.94,sd=q%5==4?H(q+40)-.5:(q&1?1:-1)*(.68+H(q+40)*.24),ty=(H(q+70)*6)|0,col=PAL[(p0+[0,1,3,4][(H(q+100)*4)|0])%8],n=2+(H(q+130)*4|0);
  for(let i=0;i<n;i++){const s=big*(i?.45+H(q*7+i+200)*.4:1),x=cx+(i?(H(q*7+i+400)-.5)*big*4.4:0),l=lim(x);if(!l||l[1]<s*1.3)continue;
   const m=l[1]-s*.75,y=l[0]+clamp(sd*l[1]+(i?(H(q*7+i+600)-.5)*big*2.4:0),-m,m);if(it.some(t=>Math.hypot(t.x-x,t.y-y)<(t.s+s)*.65))continue;it.push({x,y,s,ty,col:enSh(col,(H(q*7+i+800)-.5)*.24),k:q*31+i*7+1000})}}
 it.sort((a,b)=>a.y-b.y);for(const t of it)seaCoral(c,t.x,t.y,t.s,t.ty,t.col,j=>H(t.k+j));c.restore()}
// geometria dei grandi scogli del fondale: gli spigoli vivi del masso si arrotondano (due tagli d'angolo, la sagoma resta convessa e dentro quella di prima) · vale per collisioni, colpi e vista · chiamata da genMap
function seaReefShapes(){for(const o of M.obs){if(o.ty!=='rock'||!seaReefOn(o))continue;let v=o.pr[0].vs,f=o.fc;
 for(let k=0;k<2;k++){const n=[],m=[];for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];n.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);if(f)m.push(f[i%f.length],f[i%f.length])}v=n;if(f)f=m}
 const g=rockGeom(v);o.pr=g.pr;o.an=g.an;o.r=g.r;o.scog=1;if(f)o.fc=f}}

// 3) relitti: nave (XA.relitto, AGcity.js) e sottomarino spezzato (XA.relsub), sparsi per il fondale (GFEAT.wrecks in AGgenCat.js)
XA_OMBRA.add('relsub');
XA.relsub=function(g,w,h,P,v){const L=w/2,S=h/2,gap=w*.06,cut=-w*.05,Rn=k=>xh(v*31+k,7,4301);
 for(const[x0,x1,rot]of[[-L,cut-gap/2,-.06],[cut+gap/2,L,.09]]){g.save();g.rotate(rot);const cx=(x0+x1)/2,hl=(x1-x0)/2;
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(cx+5,7,hl,S,0,0,TAU);g.fill();
  g.save();g.beginPath();if(x0===-L){g.moveTo(x1,-S);g.lineTo(x0+S,-S);g.arc(x0+S,0,S,-Math.PI/2,Math.PI/2,true);g.lineTo(x1,S)}else{g.moveTo(x0,-S);g.lineTo(x1-S,-S);g.arc(x1-S,0,S,-Math.PI/2,Math.PI/2);g.lineTo(x0,S)}
  for(let k=0;k<=6;k++){const t=k/6;g.lineTo((x0===-L?x1:x0)+(Rn(k+(x0===-L?0:20))-.5)*6,S-t*2*S)}g.closePath();   // bordo strappato
  const G=g.createLinearGradient(0,-S,0,S);G.addColorStop(0,'#5a4a3e');G.addColorStop(.35,'#7a5a42');G.addColorStop(1,'#2a201a');g.fillStyle=G;g.fill();g.clip();
  for(let i=0;i<30;i++){g.fillStyle=['rgba(140,70,30,.5)','rgba(30,20,14,.45)','rgba(90,120,100,.35)'][i%3];g.beginPath();g.arc(x0+Rn(i+40)*(x1-x0),(Rn(i+80)-.5)*h,2+Rn(i+120)*6,0,TAU);g.fill()}   // ruggine e incrostazioni
  xst(g,'rgba(20,12,8,.5)',1);for(let x=x0+8;x<x1;x+=14){g.beginPath();g.moveTo(x,-S);g.lineTo(x,S);g.stroke()}
  g.fillStyle='#0c0806';g.beginPath();g.ellipse(x0+(x1-x0)*(.3+Rn(9)*.4),(Rn(10)-.5)*S,S*.35,S*.2,Rn(11),0,TAU);g.fill();g.restore();   // squarcio nello scafo
  if(x0!==-L){const tx=x0+hl*.6;g.save();g.translate(tx,0);g.rotate(.35);xrr(g,-S*1.1+3,-S*.55+4,S*2.2,S*1.1,S*.5,'rgba(0,0,0,.4)');xrr(g,-S*1.1,-S*.55,S*2.2,S*1.1,S*.5,'#4a3a30');xr(g,-S*.9,-S*.15,S*1.8,S*.3,'#2a1e18');g.restore()}   // torretta inclinata
  else{for(const s of[-1,1]){g.fillStyle='#3a2e26';g.beginPath();g.moveTo(x0+S*.6,s*S*.3);g.lineTo(x0-4,s*S*1.2);g.lineTo(x0+S*1.4,s*S*.5);g.closePath();g.fill()}}   // timoni di coda
  g.restore()}
 seaWreckCorals(g,w,h,k=>Rn(k+400),x=>{const e=L-Math.abs(x);return Math.abs(x-cut)<gap*1.3?null:[x*(x<cut?-.06:.09),S*(e<S?Math.sqrt(Math.max(0,1-((S-e)/S)**2)):1)]});   // colonie di corallo come sugli scogli, sui due tronconi
 g.strokeStyle='#4a8a3a';g.lineWidth=1.6;g.lineCap='round';for(let i=0;i<4;i++){const x=(Rn(i+300)-.5)*w*.8;g.beginPath();g.moveTo(x,-S*.8);g.quadraticCurveTo(x+6,-S*1.4,x+2,-S*2);g.stroke()}};   // alghe

