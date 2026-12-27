'use strict';
/* AIRGRUNT · AGrender.js — canvas, disegno di mech, nemici, bersagli di missione, HUD e contatore FPS.
   Tutta la grafica nasce da dati locali (posizioni, vita, eventi): in rete non viaggia nulla di grafico. */
const cv=document.getElementById('c');let ctx=cv.getContext('2d');   // let: pcsUnit (AGart.js) lo punta per un attimo sulla tela della "foto" di un'unità che va in pezzi
let W=0,H=0,zoom=1,camX=0,camY=0,mx=0,my=0;
let zoomUserMul=1;   // moltiplicatore di zoom manuale (rotella). 1 = zoom automatico per arma/modalità
function resize(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,G.q>=2?2:1.25);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize);
// ===== visuale del Grunt: raycasting dal mech contro gli ostacoli e i dislivelli (raggio dell'arma + 10%) =====
const MAXA=8000,AN=new Float32Array(MAXA),VD=new Float32Array(MAXA);let fr=0,visList=[],visSegs=[];
const CS=new Float32Array(MAXA),SN=new Float32Array(MAXA),HO=new Array(MAXA).fill(null);   // coseno, seno e ostacolo colpito per ogni raggio
const LVL_CONF_R=28,LVG=256,LVGW=Math.ceil(WW/LVG),LVGH=Math.ceil(WH/LVG);
const raySeg=(px,py,dx,dy,s)=>{const vx=s[2]-s[0],vy=s[3]-s[1],den=dx*vy-dy*vx;if(Math.abs(den)<1e-9)return 1e9;const ox=s[0]-px,oy=s[1]-py,u=(ox*dy-oy*dx)/den;if(u<-1e-4||u>1+1e-4)return 1e9;const t=(ox*vy-oy*vx)/den;return t>=0?t:1e9};
const segD2=(px,py,s)=>{const dx=s[2]-s[0],dy=s[3]-s[1],dd=dx*dx+dy*dy,t=dd>0?clamp(((px-s[0])*dx+(py-s[1])*dy)/dd,0,1):0,qx=s[0]+dx*t-px,qy=s[1]+dy*t-py;return qx*qx+qy*qy};
function lvlInit(){if(!M||M._lv)return;let n=0;const mk=t=>{const g=Array.from({length:LVGW*LVGH},()=>[]);for(const s of levelSegs(t,0,0,WW,WH)){n++;g[clamp(((s[1]+s[3])*.5/LVG)|0,0,LVGH-1)*LVGW+clamp(((s[0]+s[2])*.5/LVG)|0,0,LVGW-1)].push(s)}return g};M._lv={s0:mk(.5),s1:mk(1.5),empty:!n}}
const lvlNear=(g,px,py,r)=>{const r2=r*r,x0=clamp(((px-r-40)/LVG)|0,0,LVGW-1),x1=clamp(((px+r+40)/LVG)|0,0,LVGW-1),y0=clamp(((py-r-40)/LVG)|0,0,LVGH-1),y1=clamp(((py+r+40)/LVG)|0,0,LVGH-1);for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(const s of g[cy*LVGW+cx])if(segD2(px,py,s)<=r2)return true;return false};
function lvlBlocker(ax,ay,bx,by){if(!M)return false;lvlInit();const lv=M._lv;if(!lv||lv.empty)return false;
 const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);if(d<1)return false;
 const ux=dx/d,uy=dy/d,x0=clamp(((Math.min(ax,bx)-40)/LVG)|0,0,LVGW-1),x1=clamp(((Math.max(ax,bx)+40)/LVG)|0,0,LVGW-1),y0=clamp(((Math.min(ay,by)-40)/LVG)|0,0,LVGH-1),y1=clamp(((Math.max(ay,by)+40)/LVG)|0,0,LVGH-1);
 const hit=g=>{for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(const s of g[cy*LVGW+cx]){const mx=(s[0]+s[2])*.5-ax,my=(s[1]+s[3])*.5-ay,pr=mx*ux+my*uy;if(pr<-40||pr>d+40||Math.abs(mx*uy-my*ux)>40)continue;if(raySeg(ax,ay,ux,uy,s)<d-10)return true}return false};
 return(!lvlNear(lv.s0,ax,ay,LVL_CONF_R)&&hit(lv.s0))||(!lvlNear(lv.s1,ax,ay,LVL_CONF_R)&&hit(lv.s1))}
// COLPI E DISLIVELLI: distanza da (x, y) lungo la direzione (ux, uy) a cui il terreno ferma un colpo, entro L (1e9 = niente). Stessa regola della visuale:
// chi è a meno di LVL_CONF_R px dal bordo spara oltre; si arriva LVL_STOP px dopo la linea, cioè fino all'ultimo punto che si vede (seen, lvlBlocker)
const LVL_STOP=10;
function lvlCut(x,y,ux,uy,L){if(!M)return 1e9;lvlInit();const lv=M._lv;if(!lv||lv.empty)return 1e9;
 const bx=x+ux*L,by=y+uy*L,x0=clamp(((Math.min(x,bx)-40)/LVG)|0,0,LVGW-1),x1=clamp(((Math.max(x,bx)+40)/LVG)|0,0,LVGW-1),y0=clamp(((Math.min(y,by)-40)/LVG)|0,0,LVGH-1),y1=clamp(((Math.max(y,by)+40)/LVG)|0,0,LVGH-1);let m=1e9;
 for(const g of[lv.s0,lv.s1]){let e=1e9;for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(const s of g[cy*LVGW+cx]){const mx=(s[0]+s[2])*.5-x,my=(s[1]+s[3])*.5-y,pr=mx*ux+my*uy;if(pr<-40||pr>L+40||Math.abs(mx*uy-my*ux)>40)continue;const t=raySeg(x,y,ux,uy,s);if(t<e)e=t}
  if(e<L&&e<m&&!lvlNear(g,x,y,LVL_CONF_R))m=e}
 return m<1e9?m+LVL_STOP:1e9}
const VIEW_MARGIN=1.10,VIEW_MIN_K=1.5,viewRange=p=>Math.max(WEAPONS[p.w].range*plRng(p),WEAPONS[W_MG].range*VIEW_MIN_K/VIEW_MARGIN)*(p.air&&M&&M.hi?1.5:1);   // plRng: la vista segue la gittata allungata dal Radar eyes · VIEW_MIN_K: visuale minima = gittata della Mitraglia × VIEW_MIN_K
function visCalc(p,VW,VH){fr++;
 // oltre l'angolo più lontano dello schermo i raggi non servono: raggio limitato al riquadro visibile
 const fx=Math.max(Math.abs(camX-p.x),Math.abs(camX+VW-p.x)),fy=Math.max(Math.abs(camY-p.y),Math.abs(camY+VH-p.y)),
  visR=Math.min(viewRange(p)*VIEW_MARGIN,Math.hypot(fx,fy)+80),near=qobs(p.x,p.y,visR+60,visList);
 let n=0;const E=1e-4,add=a=>{if(n<MAXA){while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;AN[n++]=a}};
 const nb=G.q>=2?64:G.q==1?48:36;for(let i=0;i<nb;i++)add(i/nb*TAU-Math.PI);
 const tg=(cx,cy,r)=>{const dx=cx-p.x,dy=cy-p.y,d=Math.hypot(dx,dy);if(d<=r+1)return;const a=Math.atan2(dy,dx),w=Math.asin(r/d);add(a);for(let k=-1;k<=1;k+=2){add(a+k*w-E);add(a+k*w+E)}};
 const live=[],AH=p.air&&M.hi,WIN=xMG(M.th),low=[];   // AH: Air negli interni (casse e macchinari non coprono la vista: ci vola sopra) · WIN: muri esterni come finestre (non bloccano la nebbia)
 for(const o of near){if(Math.hypot(o.x-p.x,o.y-p.y)>visR+o.r)continue;if(WIN&&o.th=='wall'&&!o.wk)continue;if(AH&&!o.hi){low.push(o);continue}live.push(o);
  if(o.t=='t'){tg(o.x,o.y,o.r);continue}
  for(const q of o.pr){if(q.k=='c'){tg(o.x+q.x*o.c-q.y*o.s,o.y+q.x*o.s+q.y*o.c,q.a);continue}
   for(const v of q.vs){const a=Math.atan2(o.y+v[0]*o.s+v[1]*o.c-p.y,o.x+v[0]*o.c-v[1]*o.s-p.x);add(a-E);add(a+E)}}}
 const segs=[],gather=g=>{const x0=clamp(((p.x-visR-40)/LVG)|0,0,LVGW-1),x1=clamp(((p.x+visR+40)/LVG)|0,0,LVGW-1),y0=clamp(((p.y-visR-40)/LVG)|0,0,LVGH-1),y1=clamp(((p.y+visR+40)/LVG)|0,0,LVGH-1);
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(const s of g[cy*LVGW+cx]){if(Math.hypot((s[0]+s[2])*.5-p.x,(s[1]+s[3])*.5-p.y)>visR+40)continue;segs.push(s);
   const a0=Math.atan2(s[1]-p.y,s[0]-p.x),a1=Math.atan2(s[3]-p.y,s[2]-p.x);add(a0-E);add(a0+E);add(a1-E);add(a1+E)}};
 if(M){lvlInit();const lv=M._lv;if(lv){if(!lvlNear(lv.s0,p.x,p.y,LVL_CONF_R))gather(lv.s0);if(!lvlNear(lv.s1,p.x,p.y,LVL_CONF_R))gather(lv.s1)}}
 AN.subarray(0,n).sort();
 for(let i=0;i<n;i++){CS[i]=Math.cos(AN[i]);SN[i]=Math.sin(AN[i]);VD[i]=visR;HO[i]=null}
 const lb=a=>{let lo=0,hi=n;while(lo<hi){const m=(lo+hi)>>1;if(AN[m]<a)lo=m+1;else hi=m}return lo};   // primo raggio con angolo >= a
 const run=(o,i0,i1)=>{for(let i=i0;i<i1;i++){const e=rayO(o,p.x,p.y,CS[i],SN[i]);if(e<VD[i]){VD[i]=e;HO[i]=o}}};
 for(const o of live){const ox=o.x-p.x,oy=o.y-p.y,d=Math.hypot(ox,oy),R=o.r+1;
  if(d<=R){run(o,0,n);continue}                                   // il mech è dentro il cerchio dell'ostacolo: tutti i raggi
  const c=Math.atan2(oy,ox),w=Math.asin(R/d)+1e-3,a0=c-w,a1=c+w;   // solo i raggi nell'intervallo angolare dell'ostacolo
  if(a0<-Math.PI){run(o,lb(a0+TAU),n);run(o,0,lb(a1))}
  else if(a1>Math.PI){run(o,lb(a0),n);run(o,0,lb(a1-TAU))}
  else run(o,lb(a0),lb(a1))}
 const runS=(s,i0,i1)=>{for(let i=i0;i<i1;i++){const e=raySeg(p.x,p.y,CS[i],SN[i],s);if(e<VD[i]){VD[i]=e;HO[i]=null}}};
 for(const s of segs){const a0=Math.atan2(s[1]-p.y,s[0]-p.x),a1=Math.atan2(s[3]-p.y,s[2]-p.x);let d=a1-a0;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;
  const lo=(d>=0?a0:a1)-1e-3,hi=(d>=0?a0+d:a1-d)+1e-3;
  if(lo<-Math.PI){runS(s,lb(lo+TAU),n);runS(s,0,lb(hi))}
  else if(hi>Math.PI){runS(s,lb(lo),n);runS(s,0,lb(hi-TAU))}
  else runS(s,lb(lo),lb(hi))}
 for(let i=0;i<n;i++)if(HO[i])HO[i].seen=fr;
 if(low.length&&n)for(const o of low){const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy)-o.r*.7,i=lb(Math.atan2(dy,dx))%n;if(VD[i]>=d||VD[(i+n-1)%n]>=d)o.seen=fr}
 visLive=live;visSegs=segs;return n}
let visLive=[];
// il punto è visibile dal Grunt locale? (gli oggetti volanti si vedono sempre entro il raggio)
function seen(x,y,fly){
 const dx=x-P.x,dy=y-P.y,d=Math.hypot(dx,dy);
 // FUMOGENI: nascondono SOLO le unità a terra (fly=false). Le volanti sono sempre visibili.
 // Il controllo è indipendente da G.fog: in modalità Air G.fog=0, quindi va fatto PRIMA
 // del bypass della nebbia, altrimenti il fumo non avrebbe effetto in volo.
 // - tInSmoke: il bersaglio è dentro il fumogeno
 // - pInSmoke: il giocatore è dentro il fumogeno (fumo "sale": anche in volo sopra, sei accecato)
 // - entro SMK_HIDE px il bersaglio è comunque visibile (vedi da vicino)
 if(!fly && d>SMK_HIDE && typeof smokes!=='undefined' && smokes.length){
  for(const s of smokes){
   if(s.t>=s.life)continue;
   if(Math.hypot(x-s.x,y-s.y)<s.r||Math.hypot(P.x-s.x,P.y-s.y)<s.r)return false;
  }
 }
 if(G.fog<.02)return true;
 const visR=viewRange(P)*VIEW_MARGIN;
 if(d<1)return true;
 if(d>visR)return false;
 if(fly)return true;
 const ux=dx/d,uy=dy/d;
 for(const o of visLive){const ox=o.x-P.x,oy=o.y-P.y,pr=ox*ux+oy*uy;
  if(pr<-o.r||pr>d+o.r||Math.abs(ox*uy-oy*ux)>o.r+1)continue;   // dietro, oltre il bersaglio o fuori dal raggio
  const e=rayO(o,P.x,P.y,ux,uy);if(e<d-14)return false}
 for(const s of visSegs){const mx=(s[0]+s[2])*.5-P.x,my=(s[1]+s[3])*.5-P.y,pr=mx*ux+my*uy;
  if(pr<-40||pr>d+40||Math.abs(mx*uy-my*ux)>40)continue;
  const e=raySeg(P.x,P.y,ux,uy,s);if(e<d-10)return false}
 return true}
const _vo=[];
function drawObstacles(VW,VH,zoom,ldt){DSB.fr++;DSB.n=0;
 const list=qrect(camX-150,camY-150,camX+VW+150,camY+VH+150,_vo),lod=G.q>=2?(zoom>.55?1:0):G.q==1?(zoom>.8?1:0):0,tr=[],ow=M&&xMG(M.th);   // ow: megastruttura e astronave, i muri esterni sono già dipinti nello sfondo (xOuterPaint in AGmapX.js)
 list.sort((a,b)=>(b.ty==='wall')-(a.ty==='wall'));   // muri per primi: sotto gli edifici
 for(const o of list){const tg=(G.fog<.02||o.seen===fr)?1:0;o.va=(o.va||0)+(tg-(o.va||0))*Math.min(1,10*ldt);if(o.va<.03)continue;
  if(o.t=='t'){tr.push(o);continue}
  if(ow&&o.th=='wall'&&!o.wk)continue
  ctx.globalAlpha=o.va;const f=o.hp/o.m;obsDraw(o,f,lod)}
 if(tr.length&&duskDraw()&&thExt()==='nep')nepGlows(tr);   // Tritone: i cristalli fanno luce (AGmapX.js)
 for(const o of tr){ctx.globalAlpha=o.va;drawTree(o,o.hp/o.m,lod)}
 if(duskDraw())duskAhead(VW,VH);   // prepara in anticipo gli edifici appena fuori schermo (AGart.js)
 ctx.globalAlpha=1}
// nuvolette di fumo e fiammate già pronte: una per colore e variante (3), 48×48 · bordo sfumato e irregolare (3-4 sbuffi), luce in alto a sinistra,
// i colori caldi (fuoco) hanno il centro chiaro · a ogni fotogramma un drawImage per particella, come prima il cerchio
const FX_PUFF=new Map();
function fxPuff(col,v){const k=col+'|'+v;let c=FX_PUFF.get(k);if(c)return c;if(FX_PUFF.size>240)FX_PUFF.clear();
 c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d'),B=[[[0,0,1]],[[-.2,-.1,.78],[.25,.05,.72],[0,.25,.6]],[[-.18,.18,.7],[.2,-.18,.7],[.12,.22,.55],[-.2,-.22,.5]]][v]||[[0,0,1]];
 for(const[bx,by,br]of B){const x=24+bx*20,y=24+by*20,R=20*br,G=g.createRadialGradient(x,y,0,x,y,R);G.addColorStop(0,'rgba(255,255,255,1)');G.addColorStop(.55,'rgba(255,255,255,.75)');G.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=G;g.fillRect(0,0,48,48)}
 g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,48,48);g.globalCompositeOperation='source-atop';
 const L=g.createLinearGradient(8,8,40,40);L.addColorStop(0,'rgba(255,255,255,.22)');L.addColorStop(.5,'rgba(255,255,255,0)');L.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=L;g.fillRect(0,0,48,48);   // volume
 let q=null;if(col[0]==='#'&&col.length===7)q=[1,3,5].map(i=>parseInt(col.substr(i,2),16));
 if(q&&q[0]>170&&q[0]>q[2]+60){const H=g.createRadialGradient(24,24,0,24,24,13);H.addColorStop(0,'rgba(255,250,215,.85)');H.addColorStop(1,'rgba(255,240,180,0)');g.fillStyle=H;g.fillRect(0,0,48,48)}   // fuoco: centro chiaro
 FX_PUFF.set(k,c);return c}
// lingua di fuoco del lanciafiamme: fiammella allungata e sfumata, già ruotata in 32 direzioni (nessuna rotazione al disegno: solo drawImage scalato, come i fumi)
const FX_TG=new Map();
function fxTongue(col,d){const k=col+'|'+d;let c=FX_TG.get(k);if(c)return c;if(FX_TG.size>700)FX_TG.clear();
 const a=d/32*TAU,ca=Math.abs(Math.cos(a)),sa=Math.abs(Math.sin(a)),hw=Math.ceil(Math.hypot(24*ca,10*sa))+1,hh=Math.ceil(Math.hypot(24*sa,10*ca))+1;   // immagine ritagliata sul rettangolo che contiene la fiammella ruotata: si disegna solo l'area utile
 c=document.createElement('canvas');c.width=hw*2;c.height=hh*2;c.hw=hw/48;c.hh=hh/48;const g=c.getContext('2d');g.translate(hw,hh);g.rotate(a);
 g.scale(1,.42);let G=g.createRadialGradient(4,0,0,0,0,23);const q=col[0]==='#'&&col.length===7?[1,3,5].map(i=>parseInt(col.substr(i,2),16)).join(','):col.startsWith('rgb')?col.replace(/rgba?\(|\)/g,'').split(',').slice(0,3).join(','):'255,150,50';G.addColorStop(0,col);G.addColorStop(.45,'rgba('+q+',.85)');G.addColorStop(1,'rgba('+q+',0)');   // q: anche da 'rgb(…)' (colori del crepuscolo: prima diventavano arancio)
 g.fillStyle=G;g.globalAlpha=.9;g.beginPath();g.arc(0,0,23,0,TAU);g.fill();   // corpo (la coda resta sfumata)
 g.globalAlpha=.75;G=g.createRadialGradient(8,0,0,6,0,12);G.addColorStop(0,'rgba(255,248,210,1)');G.addColorStop(1,'rgba(255,240,180,0)');g.fillStyle=G;g.beginPath();g.arc(6,0,12,0,TAU);g.fill();   // anima chiara verso la punta
 FX_TG.set(k,c);return c}
function fxDraw(ctx){
 // Difensivo: se una draw precedente ha lasciato 'lighter'/'screen', il fumo si somma
 // in modo additivo e flickera. Forziamo source-over.
 ctx.globalCompositeOperation='source-over';
 ctx.lineCap='round';
 let last='';const dk=duskDraw();   // al crepuscolo il fumo chiaro diventa scuro (duskFx: colore scelto una volta per particella)
 // NIENTE sort: l'ordine dell'array è stabile grazie alla compaction in fxStep.
 for(const p of fxP){
  if(p.soft){
   const lf=p.life;
   let a = lf*lf*0.75;                 // opacità −25% come richiesto + fade quadratico
   if(a < 0.008) a = 0;                // 0.008 ≈ 2/255: fuori dalla zona di arrotondamento 0↔1
   if(a <= 0) continue;                 // non disegnare affatto (niente no-op, niente flicker)
   ctx.globalAlpha = a;
   const pc=dk?p._dc||duskFx(p):p.color,pv=p._pv!=null?p._pv:(p._pv=Math.random()*3|0),pr=p.size*.68;   // nuvoletta morbida già pronta (fxPuff), un po' più grande del cerchio di prima perché ha il bordo sfumato
   ctx.drawImage(fxPuff(pc,pv),p.x-pr,p.y-pr,pr*2,pr*2);
  }else{
   // lingue di fuoco, scintille, impatti: tratto arrotondato come prima · il fuoco cambia colore mentre si consuma (giallo → arancio → rosso → rosso scuro): stessa quantità di disegno
   let co=dk?p._dc||duskFx(p):p.color;const wm=fxWarm(co);if(wm)co=wm.r[p.life>.72?0:p.life>.45?1:p.life>.22?2:3];
   if(p.tg){const vy=p.tg>1?p.vy-1.5:p.vy,v=Math.hypot(p.vx,vy)||1,an=Math.atan2(vy,p.vx),d=(Math.round(an/TAU*32)+32)%32;ctx.globalAlpha=Math.min(1,p.life*1.6);
    if(p.tg>1){const L=p.size*1.1,b=L*.25,T=fxTongue(co,d),w=T.hw*L,h=T.hh*L;ctx.drawImage(T,p.x+p.vx/v*b-w,p.y+vy/v*b-h,w*2,h*2);continue}   // fiamme di chi brucia: fiammelle che salgono
    if(p.life<.16)continue;const L=Math.max(p.size*2.8,v*1.8+p.size*1.3),b=p.size*.5-L*.46,T=fxTongue(co,d),w=T.hw*L,h=T.hh*L;ctx.drawImage(T,p.x+p.vx/v*b-w,p.y+vy/v*b-h,w*2,h*2);continue}   // lingua del lanciafiamme: la punta resta dov'era la punta del tratto di prima (gittata invariata)   // lingua del lanciafiamme (prima: tratto arrotondato)
   if(p.fb){ctx.globalAlpha=Math.min(1,p.life*1.4);const pv=p._pv!=null?p._pv:(p._pv=Math.random()*3|0),pr=p.size*.75;ctx.drawImage(fxPuff(co,pv),p.x-pr,p.y-pr,pr*2,pr*2);continue}   // palla di fuoco delle esplosioni (fxFire): nuvole di fuoco morbide già pronte (fxPuff, centro chiaro) invece dei pallini
   if(co!==last){ctx.strokeStyle=last=co}
   ctx.globalAlpha = p.life;
   ctx.lineWidth = p.size;
   ctx.beginPath();ctx.moveTo(p.x-p.vx,p.y-p.vy);ctx.lineTo(p.x,p.y);ctx.stroke();
  }
 }
 ctx.globalAlpha=1;
}
const FXB=new Map(),FX_W=new Map();
// colore "caldo" (fuoco): restituisce l'alone (più rosso e scuro) e l'anima (quasi bianca) · null per gli altri colori
function fxWarm(c){if(FX_W.has(c))return FX_W.get(c);let v=null;if(c[0]==='#'&&c.length===7){const r=parseInt(c.substr(1,2),16),g=parseInt(c.substr(3,2),16),b=parseInt(c.substr(5,2),16);
  if(r>180&&r>b+70&&g<240){const h=x=>'#'+x.map(v=>(v<16?'0':'')+Math.round(Math.max(0,Math.min(255,v))).toString(16)).join('');v={r:[h([255,Math.min(225,g+90),Math.min(120,b+50)]),c,h([r*.9,g*.5,b*.35]),h([r*.62,g*.26,b*.16])]}}}   // rampa del fuoco: giallo caldo, il colore della lingua, più rosso, rosso scuro
 FX_W.set(c,v);return v}
const FOG_MEGA_OPACA=true;   // TEST: false = nella megastruttura la nebbia di guerra è semi opaca come nelle altre mappe · true = nera e opaca al 100%
const ENEMY_HP_BAR=false;   // TEST: false = niente barra della vita sui nemici (il danno si legge da sangue e bruciature) · true = come prima
// Radar eyes: chiamata ogni volta che un nemico viene disegnato. Se non era disegnato da più di SPOT_GAP ms (fuori schermo, fuori gittata, nella nebbia)
// parte un cerchio rosso che dura quanto la visibilità di Radar eyes (P.radar s: si somma con le copie) e svanisce. o._sd = ultimo disegno · o._sp = inizio del cerchio · r = raggio · a = opacità del nemico. Solo grafica locale.
function spotRing(o,r,a,now){
 const fresh=!o._sd||now-o._sd>SPOT_GAP;o._sd=now;
 const rt=P.radar||(campRecOn()?4:0);       // campagna: la Ricognizione accende i cerchi anche senza l'upgrade, nei primi secondi della missione
 if(!rt)return;                             // senza l'upgrade si aggiorna solo il tempo (niente cerchi "arretrati" quando lo si equipaggia)
 if(fresh)o._sp=now;
 const k=(now-(o._sp||0))/(rt*1000);if(!(k<1))return;   // stessa durata della visibilità data da Radar eyes
 ctx.save();ctx.globalAlpha=a*(1-k*k);ctx.strokeStyle='#ff2a2a';ctx.lineWidth=2.25;
 ctx.beginPath();ctx.arc(o.x,o.y,(r+10+6*(1-k))*0.75,0,TAU);ctx.stroke();ctx.restore()}
// ===== visibilità di un nemico per il Grunt locale: UNA sola regola per unità AI e giocatori nemici (deathmatch) =====
// nebbia di guerra e fumogeni (seen) · erba alta (AGnature.js): da lontano non si vede chi c'è dentro · Radar (edificio speciale): tutti visibili
// Radar eyes (upgrade): chi è appena sparito resta visibile per P.radar secondi entro 1,5 × la visuale · o._lastSeen = ultimo istante in vista
function foeVisible(o,fly,now){
 let vis=seen(o.x,o.y,fly);
 if(vis&&!fly&&typeof natHide==='function'&&natHide(o.x,o.y)&&Math.hypot(o.x-P.x,o.y-P.y)>GRASS_SEE*US)vis=false;
 if(!vis&&P.bf&&P.bf.rad>0)vis=true;
 if(vis)o._lastSeen=now;
 else if(P.radar&&o._lastSeen&&now-o._lastSeen<P.radar*1000&&Math.hypot(o.x-P.x,o.y-P.y)<viewRange(P)*1.5)vis=true;
 return vis}
// opacità che sale o scende in fretta verso 1 (visibile) o 0 (nascosto): o.va
function fadeVa(o,vis,ldt){const tg=vis?1:0;o.va=o.va==null?tg:o.va+(tg-o.va)*Math.min(1,10*ldt);return o.va}
function drawUnit(t,ldt){
 if(t.k===UK_SHIP){shipBar(t);return}
 if(t.plWingman&&dsHides(t.owner==null?NET.id:t.owner))return;   // estrazione: i wingman salgono sulla dropship con il loro giocatore   // nave da guerra: lo scafo (con le torrette) lo disegna drawSpecial
 const fly=!!t.z;
 const now=performance.now();
 const tw=t.k===UK_TUR&&t.ob&&t.ob.ctur;   // torretta di una torre del castello: si vede quando si vede la torre (la torre stessa coprirebbe la vista)
 if(fadeVa(t,tw?!!(t.ob.va>.03&&!t.ob.dead):foeVisible(t,fly,now),ldt)<.03)return;ctx.globalAlpha=t.va*grassA(t);   // nell'erba alta: 50%
 if(t.k<UK_HUM&&t.vc==null&&t.vs==null&&t.k!==UK_BLIMP&&!t.stl&&duskDraw())duskUnit(t.x,t.y,(t.k===UK_MECH||t.k===UK_SWD?17:UT[t.k].r*.85)*uSc(t.k),t.k===UK_MECH||t.k===UK_SWD||t.k===UK_TANK||t.k===UK_APC||t.mi!=null&&gmPic(t.mi)?null:COLS[t.ci!=null?t.ci:t.sec?(G.alCi!=null?G.alCi:1):G.mode!=1&&G.aiCi!=null?G.aiCi:3][0],t.fl,t.thr!=null?t.thr:t.h||0);   // alone del colore di squadra e vampa · mech: l'alone è già nell'immagine · carri e blindati: grandi, si vedono da soli
 if(fly&&t.plWingman){ctx.save();ctx.translate(t.x,t.y);ctx.scale(US,US);ctx.translate(-t.x,-t.y);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(t.x+16,t.y+21,14,18,t.h||0,0,TAU);ctx.fill();unitBody(t);ctx.restore();unitShield(t,US)}   // wingman in volo: mech con ombra lontana (non il jet)
 else if(t.k===UK_BLIMP){blimpBody(t);blimpShield(t,blmEnemyD(t))}   // dirigibile (nemico o civile diventato ostile): a scala del mondo come i dirigibili civili e le navi, e grande quanto la sua sagoma di collisione (blmEnR)
 else{const us=uSc(t.k);ctx.save();ctx.translate(t.x,t.y);ctx.scale(us,us);ctx.translate(-t.x,-t.y);if(fly)flyBody(t);else if(t.k>=UK_HUM)humanBody(t);else unitBody(t);ctx.restore();if(!fly&&t.k<UK_HUM&&t.k!==UK_AST)unitShield(t,us)}/* prova di scala */
 if((G.vs?uSide(t)!==pSide(P):!t.sec&&!t.plWingman)&&(t.k<UK_HUM||t.wp||t.st==2))spotRing(t,UT[t.k].r,t.va,now);   // Radar eyes: solo nemici (non alleati né infiltrati ancora travestiti)
 const ast=t.k===UK_AST,bw=ast?150:t.k==UK_ELITE?40:t.k==UK_BLIMP?72:t.k==UK_TUR||t.k==UK_TANK?52:40,by=ast?-UT[UK_AST].r*1.05-14:isAln(t.k)?-UT[t.k].r-8:t.k==UK_ELITE?-36:t.k==UK_BLIMP?-Math.max(60,blmEnemyD(t).Wd+16):-36;   // asteroide alieno: barra larga sopra la roccia   // dirigibile: barra sopra la sagoma del suo modello
 if(ENEMY_HP_BAR&&(t.k<UK_HUM||t.wp||t.st==2)){ctx.fillStyle='#222';ctx.fillRect(t.x-bw/2,t.y+by,bw,4);ctx.fillStyle='#e04b4b';ctx.fillRect(t.x-bw/2,t.y+by,bw*clamp(t.hp/(t.mhp||120),0,1),4)}
 ctx.textAlign='center';
 if(t.k==UK_ELITE){ctx.fillStyle='#ff5a5a';ctx.font='bold 13px '+UI.F;ctx.fillText('BERSAGLIO D’ÉLITE',t.x,t.y+by-6)}
 if(ast){ctx.fillStyle='#d89bff';ctx.font='bold 14px '+UI.F;ctx.fillText('ASTEROIDE ALIENO',t.x,t.y+by-6)}
 if(t.name){ctx.fillStyle=t.ace==2?'#ffd23f':'#ffd2d2';ctx.font=(t.ace==2?'bold 13px':'bold 12px')+' '+UI.F;ctx.fillText(t.name,t.x,t.y+by-6)}   // l'asso (missione Asso): nome in oro
 if(t.dis>0){ctx.fillStyle='#5dd6ff';ctx.font='bold 12px '+UI.F;ctx.fillText('SPENTA',t.x,t.y+by-6)}
 ctx.globalAlpha=1}

// erba alta (AGnature.js): chi sta a terra dentro l'erba alta si disegna semitrasparente (50%) · solo grafica
const grassA=o=>!o.z&&!o.air&&typeof natHide==='function'&&natHide(o.x,o.y)?.5:1;
// altro giocatore: in deathmatch è un nemico → stesse regole di drawUnit (foeVisible); in cooperativa è un alleato e si vede sempre
// restituisce l'opacità con cui disegnarlo (0 = nascosto); q.va serve anche a nascondere i suoi fendenti
function foeAlpha(q,ldt){
 if(G.mode!=1&&!pFoe(q)){q.va=1;return 1}   // versus: la squadra avversaria si vede solo come i nemici
 const fly=!!q.air,now=performance.now();
 if(fadeVa(q,foeVisible(q,fly,now),ldt)<.03)return 0;   // stesse regole dei nemici AI (foeVisible)
 if(!q.stl&&!q.pas)spotRing(q,q.vid>=0&&VEH_T[q.vk]?VEH_T[q.vk].r:q.air?PR_AIR:PR_GRUNT,q.va,now);   // Radar eyes (non su chi è in stealth né sui passeggeri)
 return q.va}

// nave da guerra: si vede quando si vede il suo scafo; qui solo barra della vita e "!" di reazione
function shipBar(t){const o=t.ob;if(!o||o.dead||!(o.va>.03))return;ctx.globalAlpha=o.va;const bw=72,by=-60;
 ctx.fillStyle='#222';ctx.fillRect(t.x-bw/2,t.y+by,bw,4);ctx.fillStyle='#e04b4b';ctx.fillRect(t.x-bw/2,t.y+by,bw*clamp(t.hp/(t.mhp||1),0,1),4);
 ctx.globalAlpha=1}
// ===== edificio con la cassa nascosta: piccolo triangolo dorato con una moneta dentro, fermo e senza alone (lo nota solo chi guarda bene); si vede quando si vede l'edificio =====
function boxBldDraw(){const o=BOX.bo;if(!o||o.dead||!(o.va>.03))return;const s=US*(M.hi?1:1.3);
 ctx.save();ctx.globalAlpha=o.va;ctx.translate(o.x,o.y);ctx.scale(s,s);ctx.lineJoin='round';
 ctx.fillStyle='#b8860b';ctx.strokeStyle='#5a4108';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(9,7);ctx.lineTo(-9,7);ctx.closePath();ctx.fill();ctx.stroke();   // triangolo dorato
 ctx.fillStyle='#ffd23f';ctx.strokeStyle='#8a6410';ctx.lineWidth=.9;ctx.beginPath();ctx.arc(0,2.4,3.4,0,TAU);ctx.fill();ctx.stroke();   // moneta
 ctx.beginPath();ctx.arc(0,2.4,2,0,TAU);ctx.stroke();
 ctx.restore()}
// ===== casse bonus a terra (AGgame.js): cassa blindata con la serratura dorata e un alone fisso · si vede solo dove arriva la vista =====
function boxDraw(){if(!BOX.l.length)return;const s=US*1.6;
 for(const b of BOX.l){if(!seen(b.x,b.y,false))continue;ctx.save();ctx.translate(b.x,b.y);
  ctx.fillStyle='rgba(255,210,63,.16)';ctx.beginPath();ctx.arc(0,0,24*s,0,TAU);ctx.fill();   // alone fisso, niente pulsazione
  ctx.rotate(.3);ctx.scale(s,s);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-9,-6,22,16);   // ombra
  ctx.fillStyle='#5b6570';ctx.strokeStyle='#111';ctx.lineWidth=1.2;ctx.fillRect(-11,-8,22,16);ctx.strokeRect(-11,-8,22,16);
  ctx.fillStyle='#3d454e';ctx.fillRect(-11,-1.5,22,3);ctx.fillRect(-1.5,-8,3,16);   // fasce di rinforzo
  ctx.fillStyle='#ffd23f';ctx.fillRect(-3,-3,6,6);ctx.strokeRect(-3,-3,6,6);   // serratura dorata
  ctx.fillStyle='#c9d0d6';for(const[x,y]of[[-9,-6],[9,-6],[-9,6],[9,6]]){ctx.beginPath();ctx.arc(x,y,1,0,TAU);ctx.fill()}
  ctx.restore()}}
// ===== missione sul terreno: la missione disegna le sue cose (drawUnder / drawWorld, nel file della missione); qui solo zone ed estrazione, comuni a tutte =====
function drawMissionWorld(){const pu=.5+.5*Math.sin(performance.now()/300),D=Mi();
 if(D.drawUnder)D.drawUnder(pu);
 if(D.extShow||MS.ex==1){ctx.save();ctx.strokeStyle='rgba(94,224,192,'+(.5+.4*pu)+')';ctx.lineWidth=5;ctx.beginPath();ctx.arc(EXT[0],EXT[1],extR(),0,TAU);ctx.stroke();ctx.fillStyle='rgba(94,224,192,.9)';ctx.font='bold 16px '+UI.F;ctx.textAlign='center';ctx.fillText(misExt().label,EXT[0],EXT[1]+6);ctx.restore()}
 if(D.zones)MD.z.forEach((z,i)=>{ctx.save();const done=z.p>=1,act=i==MS.cz,col=done?'63,174,74':act?'255,210,63':'200,200,200';
  ctx.fillStyle='rgba('+col+','+(act?.12:.06)+')';ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,TAU);ctx.fill();ctx.strokeStyle='rgba('+col+',.7)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,TAU);ctx.stroke();
  if(z.p>0){ctx.strokeStyle='rgb('+col+')';ctx.lineWidth=10;ctx.beginPath();ctx.arc(z.x,z.y,z.r-8,-Math.PI/2,-Math.PI/2+TAU*z.p);ctx.stroke()}
  ctx.fillStyle='rgba('+col+',.9)';ctx.font='bold 22px '+UI.F;ctx.textAlign='center';ctx.fillText(done?'✓':String(i+1),z.x,z.y+8);ctx.restore()});
 if(D.drawWorld)D.drawWorld(pu)}
function drawMissionHud(p){ctx.save();ctx.textAlign='center';
 if(HUD_OPEN){const inf=missionInfo(),w=Math.min(W-24,520),x=W/2-w/2,bar=inf.f>=0,hb=inf.h!=null;   // riquadro della missione: solo con il pannello Info aperto (frecce e triangoli verso gli obiettivi restano sempre)
 uiPanel(x,10,w,bar?(hb?80:68):52,10,UI.am);
 ctx.fillStyle=UI.am;ctx.font=uiF(13,1);ctx.fillText((CAMP.on?campTag():'MISSIONE · ')+Mi().name.toUpperCase()+(Mi().defend?'':'  ·  Caserme '+BAR.filter(o=>!o.dead).length+'/'+BAR.length),W/2,28);
 ctx.fillStyle=UI.tx;ctx.font=uiF(12);ctx.fillText(G.vs&&pSide(P)&&inf.t?'Impedisci: '+inf.t.charAt(0).toLowerCase()+inf.t.slice(1):inf.t,W/2,46);   // versus: la difesa legge l'obiettivo dell'attacco
 if(bar)uiBar(x+12,54,w-24,8,inf.f,inf.c||UI.ok,40);
 if(hb)uiBar(x+12,66,w-24,5,inf.h,UI.ok,40);
 if(CAMP.on)campHud(10+(bar?(hb?80:68):52)+4)}   // campagna: effetti attivi e supporto orbitale sotto il riquadro (AGmis.js)
 if(G.vs){const t=pSide(P),y=HUD_OPEN?(i=>10+(i.f>=0?(i.h!=null?80:68):52)+18)(missionInfo()):22;ctx.font=uiF(13,1);const wt=Math.max(0,Math.ceil(VS.wt));uiText('Sei in '+vsName(t)+'   ·   rinascite: '+vsName(0)+' '+VS.l[0]+'  ·  '+vsName(1)+' '+VS.l[1]+'   ·   rinforzi tra '+(wt/60|0)+':'+String(wt%60).padStart(2,'0'),W/2,y,t?'#ffb35a':'#7dd3ff')}   // versus: squadra e rinascite rimaste
 for(const m of missionMarks()){const sx=(m.x-camX)*zoom,sy=(m.y-camY)*zoom,d=Math.hypot(m.x-p.x,m.y-p.y);ctx.fillStyle=m.c;ctx.strokeStyle='#000';ctx.lineWidth=2;
  if(sx>40&&sx<W-40&&sy>120&&sy<H-60){ctx.beginPath();ctx.moveTo(sx,sy-34);ctx.lineTo(sx-9,sy-52);ctx.lineTo(sx+9,sy-52);ctx.closePath();ctx.fill();ctx.stroke()}
  else{const cx=W/2,cy=H/2,dx=sx-cx,dy=sy-cy,k=Math.min((W/2-40)/Math.abs(dx||1e-6),(H/2-90)/Math.abs(dy||1e-6)),ex=cx+dx*k,ey=Math.max(110,cy+dy*k),a=Math.atan2(dy,dx);
    ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-10,-11);ctx.lineTo(-10,11);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    ctx.font=uiF(11,1);uiText(hudNum(d)+' m',ex-Math.cos(a)*32,ey-Math.sin(a)*32+4)}}
 ctx.restore()}
function drawDmHud(){const rows=Object.values(DM.sc).sort((a,b)=>b.k-a.k||a.d-b.d).slice(0,6),w=Math.min(W-24,380),x=W/2-w/2;
 const title=G.duel>=0?'ARENA DUEL · primo a '+DM_LIMIT+' KILLS':'DEATHMATCH · primo a '+DM_LIMIT+' KILLS';
 ctx.save();ctx.textAlign='left';uiPanel(x,10,w,34+rows.length*18,10,UI.am);
 ctx.fillStyle=UI.am;ctx.font=uiF(13,1);ctx.textAlign='center';ctx.fillText(title,W/2,28);ctx.textAlign='left';ctx.font=uiF(12);
 rows.forEach((r,i)=>{const col=r.n==P.name?UI.ok:UI.tx,y=48+i*18,dt=' / '+r.d;
  ctx.fillStyle=col;ctx.fillText((i+1)+'. '+r.n,x+14,y);
  ctx.textAlign='right';ctx.fillText(dt,x+w-14,y);
  ctx.fillStyle=UI.ko;ctx.fillText(String(r.k),x+w-14-ctx.measureText(dt).width,y);
  ctx.textAlign='left'});
 if(G.duel>=0&&P&&!G.over){const u=units.find(v=>!v.dead&&!v.sec&&!v.plWingman&&!v.plTurret);
  if(u){const sx=(u.x-camX)*zoom,sy=(u.y-camY)*zoom;
   if(!(sx>40&&sx<W-40&&sy>120&&sy<H-60)){const cx=W/2,cy=H/2,dx=sx-cx,dy=sy-cy,k=Math.min((W/2-40)/Math.abs(dx||1e-6),(H/2-90)/Math.abs(dy||1e-6)),ex=cx+dx*k,ey=Math.max(110,cy+dy*k),a=Math.atan2(dy,dx);
    ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle='#ff5a4a';ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-10,-11);ctx.lineTo(-10,11);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    ctx.font=uiF(11,1);ctx.textAlign='center';uiText(hudNum(Math.hypot(u.x-P.x,u.y-P.y))+' m',ex-Math.cos(a)*32,ey-Math.sin(a)*32+4)}}}
 ctx.restore()}
// cerchietto di fine partita: si riempie mentre il tasto "indietro" è tenuto premuto (stesso stile delle zone da catturare)
function menuHoldRing(x,y){const f=clamp((G.mh||0)/MENU_HOLD,0,1);ctx.save();ctx.lineWidth=4;ctx.strokeStyle='rgba(200,200,200,.35)';ctx.beginPath();ctx.arc(x,y,10,0,TAU);ctx.stroke();
 if(f>0){ctx.strokeStyle='#ffd23f';ctx.beginPath();ctx.arc(x,y,10,-Math.PI/2,-Math.PI/2+TAU*f);ctx.stroke()}ctx.restore()}
// ===== stile dell'interfaccia: terminale tattico (pannelli scuri ad angoli tagliati, linee ciano, accenti ambra, caratteri a spaziatura fissa) =====
// colori e caratteri di tutta l'interfaccia disegnata nel canvas stanno qui · niente ombre né sfocature: costa come prima
const UI={bg:'rgba(5,10,20,.74)',bg2:'rgba(8,16,30,.92)',ln:'#36d6ff',lnD:'rgba(54,214,255,.32)',am:'#ffb43c',tx:'#d6ecff',txD:'#86a2bd',ok:'#4fe08a',ko:'#ff4d5e',
 F:'"Consolas","Menlo","DejaVu Sans Mono","Roboto Mono","Droid Sans Mono",monospace'};
const uiF=(s,b)=>(b?'bold ':'')+s+'px '+UI.F;
// sagoma con gli angoli in alto a sinistra e in basso a destra tagliati a 45°
function uiPath(x,y,w,h,c){ctx.beginPath();ctx.moveTo(x+c,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h-c);ctx.lineTo(x+w-c,y+h);ctx.lineTo(x,y+h);ctx.lineTo(x,y+c);ctx.closePath()}
// pannello: fondo scuro, bordo ciano tenue e due "staffe" luminose sugli angoli tagliati (acc = colore delle staffe)
function uiPanel(x,y,w,h,c,acc,bg){c=c==null?10:c;uiPath(x,y,w,h,c);ctx.fillStyle=bg||UI.bg;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=UI.lnD;ctx.stroke();
 const L=Math.min(26,w*.3),l2=Math.min(L*.5,h-c);ctx.lineWidth=2;ctx.strokeStyle=acc||UI.ln;ctx.beginPath();ctx.moveTo(x,y+c+l2);ctx.lineTo(x,y+c);ctx.lineTo(x+c,y);ctx.lineTo(x+c+L,y);
 ctx.moveTo(x+w,y+h-c-l2);ctx.lineTo(x+w,y+h-c);ctx.lineTo(x+w-c,y+h);ctx.lineTo(x+w-c-L,y+h);ctx.stroke()}
// barra a tacche: fondo scuro, riempimento diviso in n segmenti, bordo d'avanzamento chiaro
function uiBar(x,y,w,h,f,col,n){f=clamp(f,0,1);ctx.fillStyle='rgba(255,255,255,.07)';ctx.fillRect(x,y,w,h);ctx.fillStyle=col;ctx.fillRect(x,y,w*f,h);
 if(f>0&&f<1){ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(x+w*f-1.5,y,1.5,h)}
 n=n||20;ctx.fillStyle='rgba(4,8,16,.8)';const s=w/n;for(let i=1;i<n;i++)ctx.fillRect(Math.round(x+i*s),y,1,h)}
// testo con contorno scuro: si legge sopra qualsiasi sfondo
function uiText(t,x,y,col,lw){ctx.lineJoin='round';ctx.lineWidth=lw||3;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(t,x,y);ctx.fillStyle=col||UI.tx;ctx.fillText(t,x,y)}
// ===== HUD =====
const INFO_TXT=13;   // dimensione delle scritte del pannello INFO (il riquadro resta misurato a 11 px)
let HUD_OPEN=true,HUD_BTN=null,HUD_BTN2=null,NET_OPEN=false,HUD_BTN3=null;   // NET_OPEN / HUD_BTN3: sotto-menu Rete dentro Info (solo in multiplayer) e area del suo pulsante
   // HUD_BTN2 = area del pulsante Briefing   // pannello informazioni dell'HUD: aperto di default · HUD_BTN = area della freccina in pixel dello schermo [x0,y0,x1,y1]
// numeri di gittata e distanza mostrati a schermo: sempre nella scala degli esterni (negli interni le misure vere sono SCALE_T volte più grandi) · solo testo, niente calcoli di gioco
const hudNum=v=>Math.round(v/(SCALE_T*US));
const HB=150;                       // larghezza delle barre dell'HUD

const HUD_TXT=14,HUD_LAB=14;          // caratteri delle barre: valori e nome (le barre restano alte 16)
function bar(y,f,col,lab,val){uiBar(22,y,HB,16,f,col,1);ctx.textBaseline='middle';ctx.textAlign='left';ctx.font=uiF(HUD_LAB,1);const lw=lab?ctx.measureText(lab).width:0;if(lab)uiText(lab,26,y+8.5,UI.tx,4);
 if(val){let fs=HUD_TXT;ctx.font=uiF(fs,1);const vw=ctx.measureText(val).width,room=HB-lw-12;if(vw>room){fs=Math.max(12,Math.floor(fs*room/vw));ctx.font=uiF(fs,1)}   // valore troppo lungo: rimpicciolisce quanto basta
  ctx.textAlign='right';uiText(val,22+HB-3,y+9,UI.tx,4);ctx.textAlign='left'}
 ctx.textBaseline='alphabetic'}   // lab a sinistra, val (es. 63/100) a destra, centrati sulla barra
// clic o tocco sulla freccina: apre/chiude il pannello (true = il clic è stato usato dall'HUD)
// caselle dell'HUD in pixel dello schermo (solo touch): indice della casella attivabile toccata, -1 se nessuna
let HUD_SLOTS=[];
function hudSlotHit(x,y){if(!MOBILE||!G.started||G.baking)return -1;for(let i=0;i<HUD_SLOTS.length;i++){const r=HUD_SLOTS[i];if(r&&x>=r[0]-4&&x<=r[2]+4&&y>=r[1]-6&&y<=r[3]+4)return slotActive(i)?i:-1}return -1}
function hudBtnHit(x,y){if(!G.started||G.baking)return false;const hit=b=>b&&x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3];
 if(hit(HUD_BTN2)){briefToggle();return true}   // pulsante Briefing (AGmis.js)
 if(HUD_OPEN&&hit(HUD_BTN3)){NET_OPEN=!NET_OPEN;return true}   // pulsante Rete dentro Info
 if(hit(HUD_BTN)){HUD_OPEN=!HUD_OPEN;return true}return false}
// segno nell'angolo della casella di wingman e torretta: V verde = schierato in mappa, X rossa = non schierato
// f = campo che riconosce l'unità (unit nella tabella ABIL, AGconf.js) · j = numero della copia: con 2 copie e 1 sola unità in campo, la prima casella ha la V e la seconda la X
function deployMark(p,f,j,cx,cy){let n=0;for(const u of units)if(u[f]&&u.owner===p.id&&!u.dead&&!u.pri)n++;   // pri: prigionieri liberati e alleati della campagna non occupano i posti dell'upgrade
 const on=n>j;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
 if(on){ctx.moveTo(cx-4,cy);ctx.lineTo(cx-1,cy+3.5);ctx.lineTo(cx+4,cy-4)}
 else{ctx.moveTo(cx-3.5,cy-3.5);ctx.lineTo(cx+3.5,cy+3.5);ctx.moveTo(cx+3.5,cy-3.5);ctx.lineTo(cx-3.5,cy+3.5)}
 ctx.strokeStyle='#000';ctx.lineWidth=5.5;ctx.stroke();ctx.strokeStyle=on?'#3dff5a':'#ff2a2a';ctx.lineWidth=2.6;ctx.stroke();ctx.restore()}   // contorno nero: si legge sopra qualsiasi icona
function drawHud(p){
 ctx.save();ctx.translate(12,12);ctx.scale(HUD_SCALE,HUD_SCALE);ctx.translate(-12,-12);
 // testo dell'arma e righe del pannello: servono subito per dimensionare lo sfondo
 const W0=WEAPONS[p.w],ws=p.ws[p.w],mg=ws.m||W0.mag,rl=ws.rl>0,dm=Math.round(W0.dmg+dmxB(p.dmx,W0));   // mg: caricatore con le copie · dm: danno con Proiettili perforanti
 const armT='S'+ws.a+' R'+hudNum(W0.range*plRng(p))+' D'+dm+(W0.pellets>1?'×'+W0.pellets:'');   // gittata con Radar eyes (×pallini per lo shotgun)
 const vv=p.vid>=0?vehOf(p.vid):null;
 const PL=[p,...Object.values(others)].sort((a,b)=>(b.kills|0)-(a.kills|0));
 const info=HUD_OPEN?[
  'Modalità: '+(vv?VEH_T[vv.k].n.toUpperCase()+(vv.tur?' · armi del Grunt':p.pas?' · passeggero · armi del Grunt':!VEH_T[vv.k].w.length?' · armi del Grunt':p.eq.length>1?' · '+p.eq.map((w,i)=>(i+1)+' '+WEAPONS[w].n.trim()).join(' · '):''):p.air?'AIR':'GRUNT'),
  (G.mode==1?'Bot: ':'Nemici: ')+units.length+'  ·  diff '+G.diff,
  (THEMES[G.th]||THEMES[0]).n+(M.profile?' - '+M.profile:''),
  'Seed: '+G.seed+'  ·  '+(WX.rain?'pioggia':WX.snow?'neve':WX.sand?'sabbia':WX.day?'giorno':duskOn()?'notte':'sereno'),   // meteo in una parola accanto al seed (sereno in città = notte)   // numero della mappa: scritto nella casella del codice in lobby, rigenera la stessa mappa
  ]:[];   // niente riga col totale dei giocatori: l'elenco sotto è già numerato
 const NB=HUD_OPEN&&NET.on,NL=NB&&NET_OPEN?netInfo():[];   // sotto-menu Rete: pulsante in fondo a Info (solo in multiplayer), righe solo se aperto
 const plT=(q,i)=>(i+1)+'. '+(q.name||'Pilota').slice(0,12);
 ctx.font=uiF(11);let pw=HB+20;   // sfondo almeno largo quanto le barre (+ margini)
 for(const s of info)pw=Math.max(pw,ctx.measureText(s).width+20);
 if(HUD_OPEN)PL.forEach((q,i)=>{pw=Math.max(pw,ctx.measureText(plT(q,i)+'    KILLS: '+(q.kills|0)).width+20)});
 for(const s of NL)pw=Math.max(pw,ctx.measureText(s).width+20);
 ctx.font=uiF(HUD_TXT,1);pw=Math.max(pw,ctx.measureText(armT).width+26);
 const ph=114+(HUD_OPEN?(info.length+PL.length)*17+8:0)+(NB?24+NL.length*17:0);
 uiPanel(12,12,pw,ph,10);

 // Barra vita (a bordo: vita del veicolo)
 if(vv)bar(22,vv.hp/vv.mhp,'#ff9a3a',VEH_T[vv.k].n.toUpperCase().slice(0,8),Math.max(0,Math.ceil(vv.hp))+'/'+vv.mhp);
 else bar(22,p.hp/p.hpMax,p.hp/p.hpMax<.3?UI.ko:UI.ok,'VITA',Math.max(0,Math.ceil(p.hp))+'/'+p.hpMax);   // sotto il 30%: rossa

 // 6 quadratini slot (a destra della vita)
 const slotY=18,slotS=28,slotGap=5,slotX0=245,SLOT_K=4/3;   // SLOT_K: ingrandimento delle caselle (riquadri, icone, numeri e anelli insieme)
 ctx.save();ctx.translate(slotX0,slotY);ctx.scale(SLOT_K,SLOT_K);ctx.translate(-slotX0,-slotY);   // ingrandisce attorno all'angolo della prima casella
 const abIdx={};let slwIdx=0;   // abIdx[id]: quante caselle di quell'abilità sono già state disegnate (una ricarica per copia)
 const drawCooldown=(t,maxT,cx,cy,R,col)=>{
  if(!t||t<=0){ // carico
   ctx.fillStyle=col+'55';ctx.beginPath();ctx.arc(cx,cy,R-3,0,TAU);ctx.fill();
   return;
  }
  ctx.lineWidth=6.5;
  ctx.strokeStyle='#223140';
  ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.stroke();
  ctx.strokeStyle=col;
  ctx.beginPath();ctx.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+clamp(1-t/maxT,0,1)*TAU);ctx.stroke();
 };
 const ns0=campSlots();for(let i=0,ns=ns0+BONUS.length;i<ns;i++){   // 6 caselle (7 in campagna), poi i bonus extra (casse) con il bordo dorato e senza tasto
  const bx=i>=ns0,id=bx?BONUS[i-ns0]:loadout[i],x=slotX0+i*(slotS+slotGap)+(bx?8:0),sel=id&&id[0]=='w'&&+id.slice(1)===p.w;
  if(MOBILE&&!bx){const sx=v=>12+(slotX0+(v-slotX0)*SLOT_K-12)*HUD_SCALE,sy=v=>12+(slotY+(v-slotY)*SLOT_K-12)*HUD_SCALE;HUD_SLOTS[i]=[sx(x),sy(slotY),sx(x+slotS),sy(slotY+slotS)];if(i===0)HUD_SLOTS.length=ns0}   // touch: area della casella sullo schermo
  // sfondo
  uiPath(x+.5,slotY+.5,slotS-1,slotS-1,5);ctx.fillStyle=sel?'rgba(255,180,60,.24)':UI.bg2;ctx.fill();   // casella ad angoli tagliati · selezionata: fondo ambra tenue, bordo e tacca ambra
  ctx.strokeStyle=bx?'#ffd23f':sel?UI.am:UI.lnD;
  ctx.lineWidth=sel||bx?2:1;
  ctx.stroke();
  if(sel){ctx.fillStyle=UI.am;ctx.fillRect(x+5,slotY+slotS-4,slotS-10,2)}
  if(MOBILE&&!sel&&!bx&&slotActive(i)){ctx.strokeStyle='rgba(54,214,255,.75)';ctx.lineWidth=1;uiPath(x+3,slotY+3,slotS-6,slotS-6,3);ctx.stroke()}   // touch: casella che si può toccare

  // numero del tasto corrispondente (1-6) sopra la casella (posizione invariata)
  ctx.save();
  ctx.font=uiF(9,1);
  ctx.textAlign='center';
  ctx.textBaseline='bottom';
  uiText(bx?'+':String(i+1), x+slotS/2, slotY-1, bx?'#ffd23f':sel?UI.am:UI.txD);
  ctx.restore();

  // ==========================================
  // ICONA STILIZZATA
  // ==========================================
  ctx.save();
  ctx.translate(x+slotS/2, slotY+slotS/2);
  
  // Colore dinamico: rosso per armi, blu per Air, bianco per entrambi (6,7), giallo per Grunt
  let iconCol = '#ff3b3b';
  if(id && id[0] === 'u'){
   iconCol = itemOf(id).col;   // giallo Grunt, blu Air, bianco per tutti (stessa fonte di ITEMS)
  }
  ctx.fillStyle = iconCol;
  ctx.strokeStyle = iconCol;
  ctx.lineWidth = 1.5;

  if(!id){
   // Slot vuoto: trattino neutro
   ctx.fillStyle = '#888';
   ctx.strokeStyle = '#888';
   ctx.beginPath(); ctx.moveTo(-4,0); ctx.lineTo(4,0); ctx.stroke();
  }else if(id[0]==='w'){
   const it=itemOf(id);   // tutte le armi: la stessa icona del menu di configurazione (campo ic, AGconf.js)
   if(it&&it.ic){const im=upImg(it);if(im.complete&&im.naturalWidth)ctx.drawImage(im,-10,-10,20,20)}
  }else if(id[0]==='u'){
   if(id==='u:shield'){}   // scudo: lo disegna l'indicatore qui sotto (bianco che si riempie d'azzurro dal basso)
   else{
    const im = upImg(itemOf(id));   // lo stesso disegno (campo ic) della schermata di selezione
    if(im.complete && im.naturalWidth) ctx.drawImage(im, -10, -10, 20, 20);
   }
  }
  ctx.restore();

 // indicatore di ricarica delle abilità a copie: durate, colori e campi vengono dalla tabella ABIL (AGconf.js)
 const cx=x+slotS/2, cy=slotY+slotS/2, R=10;
 const A=id&&id[0]==='u'?ABIL.find(a=>'u:'+a.id===id):null,L=A&&p[A.a],j=A?(abIdx[A.id]|0):0;
 if(A&&L&&j<L.length){abIdx[A.id]=j+1;const t=L[j];
  if(A.hud==='shield'){   // scudo: icona bianca che si riempie d'azzurro dal basso (tutta azzurra = carico), niente anello
   const it=itemOf(id),f=t>0?clamp(1-Math.min(t,A.cd)/A.cd,0,1):1,   // f = quota di ricarica (1 = carico)
    wI=upImg({id:'shield:w',ic:it.ic,col:'#ffffff'}),
    cI=f<1?upImg({id:'shield:r',ic:it.ic,col:A.col}):upImg({id:'shield:c',ic:it.ic,col:'#8fe3ff'});   // in ricarica: colore del vecchio anello (A.col) · carico: azzurro dello scudo in gioco
   if(f<1&&wI.complete&&wI.naturalWidth)ctx.drawImage(wI,cx-10,cy-10,20,20);
   if(f>0&&cI.complete&&cI.naturalWidth){const sw=cI.naturalWidth,sh=cI.naturalHeight,hp=20*f;ctx.drawImage(cI,0,sh*(1-f),sw,sh*f,cx-10,cy+10-hp,20,hp)}}   // solo la parte bassa dell'icona azzurra
  else if(A.hud==='stealth'&&j===0&&p.stlT>0){ctx.lineWidth=3;ctx.strokeStyle='#223140';ctx.beginPath();ctx.arc(cx,cy,11,0,TAU);ctx.stroke();   // stealth attivo: il cerchio si SVUOTA col tempo che resta
   ctx.strokeStyle=A.col;ctx.beginPath();ctx.arc(cx,cy,11,-Math.PI/2,-Math.PI/2+clamp(p.stlT/STL_T,0,1)*TAU);ctx.stroke()}
  else drawCooldown(Math.min(t,A.cd),A.cd,cx,cy,R,A.col);   // in ricarica: anello che si riempie (lo stealth conta anche la durata dell'effetto: tetto alla ricarica piena)
  if(A.unit)deployMark(p,A.unit,j,x+slotS-6,slotY+slotS-6)}   // wingman e torretta: V verde se schierati, X rossa se no
 else if(id==='u:slowmo'&&slwIdx<SLOW.cds.length)drawCooldown(SLOW.cds[slwIdx++],SLOW_CD,cx,cy,R,'#b27dff');
}
 // potenziamenti a tempo degli edifici speciali: una casella in più per ognuno attivo; il cerchio si SVUOTA col tempo che resta
 {let j=campSlots()+BONUS.length;for(const ty of SB_BUFF){const t=p.bf&&p.bf[ty];if(!(t>0))continue;const S=SB_TYPES[ty],x=slotX0+j*(slotS+slotGap)+8+(BONUS.length?8:0),cx=x+slotS/2,cy=slotY+slotS/2;j++;
  uiPath(x+.5,slotY+.5,slotS-1,slotS-1,5);ctx.fillStyle=UI.bg2;ctx.fill();ctx.strokeStyle=S.c;ctx.lineWidth=2;ctx.stroke();
  const im=upImg(S.ic?{id:'sb:hud:'+ty,ic:S.ic,col:'#ffffff'}:itemOf('u:'+S.up));if(im.complete&&im.naturalWidth)ctx.drawImage(im,cx-8,cy-8,16,16);
  ctx.lineWidth=3;ctx.strokeStyle='#223140';ctx.beginPath();ctx.arc(cx,cy,11,0,TAU);ctx.stroke();
  ctx.strokeStyle=S.c;ctx.beginPath();ctx.arc(cx,cy,11,-Math.PI/2,-Math.PI/2+clamp(t/S.t,0,1)*TAU);ctx.stroke()}}
 ctx.restore();   // fine dell'ingrandimento delle caselle

 

  // Barra munizioni
 {bar(48,rl?1:ws.a/mg,rl?(Math.floor(performance.now()/150)%2?'#7d8ea0':'#3a4656'):UI.ko,'');
  ctx.font=uiF(HUD_TXT,1);ctx.textAlign='left';ctx.textBaseline='middle';uiText(armT,26,57,UI.tx,4);ctx.textBaseline='alphabetic';   // es. "S50 R405 D12": colpi, gittata, danno
  if(W0.cd>=1&&ws.cd>0){ctx.fillStyle=UI.am;ctx.fillRect(22,61,HB*clamp(1-ws.cd/W0.cd,0,1),3)}}

 // Barra energia (a bordo lo scatto diventa il turbo) · 100 punti = uno scatto
 bar(68,1-p.dc/(DASH_CD*p.dcm),'#9b6bff','ENERGIA',Math.max(0,Math.floor((DASH_CD*p.dcm-p.dc)/DASH_CD*100))+'/'+Math.round(p.dcm*100));

 // freccina del pannello informazioni (aperto di default)
 uiPath(23,89,30,30,7);ctx.fillStyle=UI.bg2;ctx.fill();ctx.strokeStyle=HUD_OPEN?UI.am:UI.ln;ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle=UI.am;ctx.beginPath();if(HUD_OPEN){ctx.moveTo(29,99);ctx.lineTo(47,99);ctx.lineTo(38,111)}else{ctx.moveTo(33,95);ctx.lineTo(45,104);ctx.lineTo(33,113)}ctx.closePath();ctx.fill();
 ctx.fillStyle=HUD_OPEN?UI.am:UI.tx;ctx.font=uiF(19,1);ctx.textAlign='left';ctx.fillText('INFO',58,111);ctx.font=uiF(10,1);ctx.lineWidth=1;
 {const sc=v=>12+(v-12)*HUD_SCALE;HUD_BTN=[sc(20),sc(86),sc(106),sc(122)]}   // area cliccabile (freccina + scritta) in pixel dello schermo
 // pulsante Briefing, a destra di Info: riapre il briefing (campagna: quello d'inizio capitolo · altre modalità: la trama del caricamento) · nel tutorial no (ha il suo pannello)
 if(!G.tut){const bx=110,bw=62,on=briefOpen();uiPath(bx+.5,96.5,bw-1,15,4);ctx.fillStyle=on?'rgba(255,180,60,.22)':UI.bg2;ctx.fill();ctx.strokeStyle=on?UI.am:UI.lnD;ctx.stroke();
  ctx.fillStyle=on?UI.am:UI.tx;ctx.textAlign='center';ctx.fillText('BRIEFING',bx+bw/2,108);ctx.textAlign='left';const sc=v=>12+(v-12)*HUD_SCALE;HUD_BTN2=[sc(bx-2),sc(94),sc(bx+bw+2),sc(114)]}
 else HUD_BTN2=null;
 // pannello aperto: modalità, nemici e difficoltà, ambiente e densità, giocatori con le kill
 if(HUD_OPEN){ctx.fillStyle=UI.lnD;ctx.fillRect(22,127,pw-20,1);ctx.fillStyle=UI.tx;ctx.font=uiF(INFO_TXT);   // riga di separazione sotto i pulsanti · scritte più grandi (13 px), riquadro invariato (misurato a 11 px)
  const mw=pw-20;info.forEach((s,i)=>ctx.fillText(s,22,142+i*17,mw));   // mw: se una riga non ci sta si stringe un poco invece di uscire dal riquadro
  const y0=142+info.length*17;
  PL.forEach((q,i)=>{const kt='KILLS: '+(q.kills|0),kw=ctx.measureText(kt).width;ctx.fillStyle=q===p?UI.ok:UI.tx;ctx.textAlign='left';ctx.fillText(plT(q,i),22,y0+i*17,Math.max(20,mw-kw-10));ctx.textAlign='right';ctx.fillText(kt,12+pw-10,y0+i*17)});
  ctx.textAlign='left';
  if(NB){const by=y0+PL.length*17-6,bw=62;ctx.font=uiF(10,1);uiPath(22.5,by+.5,bw-1,15,4);ctx.fillStyle=NET_OPEN?'rgba(255,180,60,.22)':UI.bg2;ctx.fill();ctx.strokeStyle=NET_OPEN?UI.am:UI.lnD;ctx.lineWidth=1;ctx.stroke();   // pulsante Rete (come Briefing)
   ctx.fillStyle=NET_OPEN?UI.am:UI.tx;ctx.textAlign='center';ctx.fillText('RETE',22+bw/2,by+11.5);ctx.textAlign='left';const sc=v=>12+(v-12)*HUD_SCALE;HUD_BTN3=[sc(20),sc(by-2),sc(22+bw+2),sc(by+17)];
   ctx.font=uiF(INFO_TXT);NL.forEach((s,i)=>{ctx.fillStyle=i?UI.tx:UI.am;ctx.fillText(s,22,by+32+i*17,mw)})}
  else HUD_BTN3=null}
 else HUD_BTN3=null;
 ctx.restore();
 // contatore FPS: verde ≥ 28, giallo ≥ 20, rosso sotto
 ctx.font=uiF(12,1);ctx.textAlign='right';ctx.fillStyle=G.fps>=28?UI.ok:G.fps>=20?UI.am:UI.ko;ctx.fillText(Math.round(G.fps)+' FPS',W-15,20);ctx.textAlign='center';ctx.font=uiF(13)}

// ===== DISEGNO JOYSTICK E PULSANTI TOUCH =====
function drawTouchControls(){
  if(typeof TOUCH === 'undefined' || !TOUCH.active || G.over || !G.started) return;
  ctx.save();

  // 1. Joystick Sinistro (Movimento)
  if(TOUCH.left.active){
    const jx = TOUCH.left.x0, jy = TOUCH.left.y0;
    const kx = TOUCH.left.x, ky = TOUCH.left.y;
    const dx = kx - jx, dy = ky - jy, d = Math.hypot(dx, dy), maxR = 55;
    const knobX = jx + (d > maxR ? (dx / d) * maxR : dx);
    const knobY = jy + (d > maxR ? (dy / d) * maxR : dy);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(4, 10, 22, 0.3)';
    ctx.beginPath(); ctx.arc(jx, jy, maxR, 0, TAU); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(54, 214, 255, 0.55)';
    ctx.beginPath(); ctx.arc(knobX, knobY, 24, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  }

  // 2. Tap-to-aim: feedback sul punto toccato (cerchietto + linea tratteggiata dal mech)
  if((TOUCH.aim.active || TOUCH.lock) && !G.ext){   // estrazione: niente linea di mira
    const ax = TOUCH.lock ? TOUCH.lock.x : TOUCH.aim.x, ay = TOUCH.lock ? TOUCH.lock.y : TOUCH.aim.y;   // bersaglio agganciato (assist/AUTO) o punto toccato
    const psx = (P.x - camX) * zoom, psy = (P.y - camY) * zoom;
    // linea tratteggiata dal mech al puntatore
    ctx.strokeStyle = 'rgba(255, 60, 60, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(psx, psy); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.setLineDash([]);
    // cerchietto bersaglio SOLO quando si mira col dito: con l'autoaim agganciato
    // (TOUCH.lock attivo) il cerchietto da 18 px coprirebbe il nemico → viene omesso.
    if(!TOUCH.lock){
      ctx.strokeStyle = 'rgba(255, 60, 60, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ax, ay, 18, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(ax, ay, 6, 0, TAU); ctx.stroke();
    }
    // puntino centrale sempre (piccolo, non copre il bersaglio)
    ctx.fillStyle = 'rgba(255, 60, 60, 0.9)';
    ctx.beginPath(); ctx.arc(ax, ay, 2.5, 0, TAU); ctx.fill();
  }

  // 3. Pulsanti Tattici semi-trasparenti
  if(typeof updateTouchButtons === 'function') updateTouchButtons();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for(const b of TOUCH.btns){
    ctx.fillStyle = 'rgba(6, 12, 24, 0.6)';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
    if(b.on){ ctx.fillStyle = b.col; ctx.globalAlpha = .28; ctx.fill(); ctx.globalAlpha = 1; }   // pulsante attivo (AUTO, camera bloccata)
    ctx.strokeStyle = b.col;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = 'bold ' + Math.round(Math.min(13, b.r*.42)) + 'px '+UI.F;   // testo proporzionato al pulsante
    ctx.fillStyle = b.col;
    ctx.fillText(b.label, b.x, b.y);
  }

  ctx.restore();
}
function drawCrosshair(){const p=P,w=WEAPONS[p.w],inR=Math.hypot(mx/zoom+camX-p.x,my/zoom+camY-p.y)<=w.range*plRng(p)&&(!airArc(p)||Math.abs(ad(p.aim,p.h))<=p.qa),rlT=w.reload*(p.air||w.abil?1:p.rlm),ws=p.ws[p.w],rlOn=ws.rl>0&&rlT>0;
 // missili guidati: quattro angoli rossi sul bersaglio che verrebbe agganciato
 if(w.hom){const t=homFind(homPick(p,p.fa,w));if(t){const sx=(t.x-camX)*zoom,sy=(t.y-camY)*zoom,r=(eRad(t)+10)*zoom,k=r*.45;
  ctx.lineWidth=2.5;ctx.strokeStyle='#ff3b3b';ctx.beginPath();
  for(const[ux,uy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){ctx.moveTo(sx+ux*r,sy+uy*(r-k));ctx.lineTo(sx+ux*r,sy+uy*r);ctx.lineTo(sx+ux*(r-k),sy+uy*r)}ctx.stroke()}}
 // autoaim agganciato (mobile): mirino minimale — solo puntino, niente cerchi che coprirebbero il bersaglio
 const lock=typeof TOUCH!=='undefined'&&!!TOUCH.lock;
// lanciarazzi (w.ex>0): anello sottile al raggio reale dell'esplosione — rosso se in gittata, bianco se fuori (come il cerchietto)
 if(w.ex>0){ctx.lineWidth=1.5;ctx.strokeStyle=inR?'rgba(255,59,59,.55)':'rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(mx,my,w.ex*zoom,0,TAU);ctx.stroke()}
 if(!lock){
  ctx.lineWidth=6;ctx.strokeStyle='#000';ctx.beginPath();ctx.arc(mx,my,9,0,TAU);ctx.stroke();
  if(rlOn){ctx.lineWidth=4;ctx.strokeStyle='#5a5a5a';ctx.beginPath();ctx.arc(mx,my,9,0,TAU);ctx.stroke();ctx.strokeStyle='#ffc400';ctx.beginPath();ctx.arc(mx,my,9,-Math.PI/2,-Math.PI/2+clamp(1-ws.rl/rlT,0,1)*TAU);ctx.stroke()}
  else{ctx.lineWidth=4;ctx.strokeStyle=inR?'#ff3b3b':'#fff';ctx.beginPath();ctx.arc(mx,my,9,0,TAU);ctx.stroke()}
 }
 ctx.beginPath();ctx.arc(mx,my,2.5,0,TAU);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#000';ctx.stroke()}
// ===== Fumogeno: 3 nuvolette con le stesse forme della schermata di caricamento =====
// Le forme (type 0..3) sono IDENTICHE a quelle di bakeDraw() in AGbake.js:
//   0 = 3 cerchi, 1 = 2 ellissi + 1 cerchio, 2 = 5 cerchi, 3 = 4 cerchi.
// Ogni fumogeno usa ESATTAMENTE 3 nuvolette (grigio chiaro / medio / scuro)
// disposte a 120° tra loro su un cerchio di raggio ~0.50·s.r: coprono tutta l'area
// dell'effetto sbordando leggermente all'esterno, senza accavallarsi troppo al centro.

// traccia la sagoma di un puff (senza fill): chiamare ctx.fill() dopo
function smokeCloudPath(g,cx,cy,type,scale){
 g.beginPath();
 const ac=(x,y,r)=>{g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)};
 const ae=(x,y,rx,ry,rot)=>{g.moveTo(x+rx,y);g.ellipse(x,y,rx,ry,rot,0,TAU)};
 if(type===0){
  ac(cx,cy,45*scale);
  ac(cx+35*scale,cy-12*scale,38*scale);
  ac(cx-30*scale,cy+8*scale,32*scale);
 }else if(type===1){
  ae(cx,cy,70*scale,22*scale,0.15);
  ae(cx+45*scale,cy-4*scale,50*scale,18*scale,0);
  ac(cx+20*scale,cy-2*scale,28*scale);
 }else if(type===2){
  ac(cx,cy,50*scale);
  ac(cx-25*scale,cy-22*scale,35*scale);
  ac(cx+30*scale,cy-18*scale,40*scale);
  ac(cx+5*scale,cy-38*scale,25*scale);
  ac(cx,cy-15*scale,30*scale);
 }else{
  ac(cx-35*scale,cy,32*scale);
  ac(cx,cy+6*scale,42*scale);
  ac(cx+38*scale,cy-4*scale,28*scale);
  ac(cx+65*scale,cy+4*scale,22*scale);
 }
 g.closePath();
}

// Estensione massima dal centro di ciascuna forma (unità di scale × 1):
const SHAPE_EXTENT=[78,95,78,90];

// 3 nuvolette fisse: ognuna con la sua forma e il suo grigio ben distinto.
// 225 = chiaro, 145 = medio, 80 = scuro.
const SMOKE_3=[
 {type:0, tone:225},   // chiaro  (3 cerchi)
 {type:2, tone:145},   // medio   (5 cerchi)
 {type:3, tone:80}     // scuro   (4 cerchi)
];

function drawSmokes(){
 if(!smokes.length)return;const dk=duskDraw()?.78:1;   // fumogeni un po' più scuri al crepuscolo
 for(const s of smokes){
  const d=Math.hypot(s.x-P.x,s.y-P.y);
  if(d>viewRange(P)*VIEW_MARGIN+s.r)continue;
  const fade=Math.min(1,s.t<1?s.t:(s.life-s.t<1?(s.life-s.t):1));
  const k=clamp(fade,0,1);
  if(k<=0)continue;

  ctx.save();

  // 0. cerchio di copertura: delinea ESATTAMENTE l'area dell'effetto (raggio = s.r)
  //    con un grigio neutro a opacità 20%.
  ctx.fillStyle=`rgba(150,150,150,${0.20*k})`;
  ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();

  // 1. 3 nuvolette animate, opacità 20%
  //    • angoli fissi a 120° (0°, 120°, 240°) + rotazione collettiva lenta
  //      → restano sempre equidistanti, nessuna direzione "scoperta".
  //    • distanza dal centro oscilla 0.45..0.55·s.r (per nuvoletta, sfasata)
  //      → non sembrano un unico corpo rigido, ma restano ben distribuite.
  //    • raggio cloud fisso a 0.60·s.r → bordo esterno raggiunto: d+R ≈ 1.05..1.15·s.r.
  //    • ampiezza oscillazione piccola (±0.10·s.r) per non uscire dall'area.
  const A=0.20*k;                            // opacità uniforme al 20%
  const rot=s.t*0.35;                        // rotazione collettiva (rad/s)
  const CLOUD_MUL=1.30;                      // nuvolette +30%
  for(let i=0;i<3;i++){
   const p=SMOKE_3[i];
   const angle=rot+i*(TAU/3);                // 120° fissi + rotazione
   // distanza: 0.45..0.55·s.r, sfasata nel tempo per ogni nuvoletta
   const distMul=0.50+0.05*Math.sin(s.t*0.7+i*2.1);
   const r=distMul*s.r;
   const cx=s.x+Math.cos(angle)*r;
   const cy=s.y+Math.sin(angle)*r;
   const scale=(0.60*CLOUD_MUL*s.r)/SHAPE_EXTENT[p.type];
   // 1a. contorno: stessa forma leggermente più grande (6%) e di tono più scuro (-45)
   const tn=(p.tone*dk)|0,tD=Math.max(0,tn-45*dk|0);
   ctx.fillStyle=`rgba(${tD},${tD},${tD},${A})`;
   smokeCloudPath(ctx,cx,cy,p.type,scale*1.06);
   ctx.fill();
   // 1b. corpo: forma a scala nominale e tono principale
   ctx.fillStyle=`rgba(${tn},${tn},${tn},${A})`;
   smokeCloudPath(ctx,cx,cy,p.type,scale);
   ctx.fill();
  }

  ctx.restore();
 }
}
// ===== marker degli attacchi nucleari in arrivo (world space) =====
function drawNukeMarkers(){
 if(!NUKES.length)return;
 const now=performance.now();
 for(const n of NUKES){
  if(n.flash>=0)continue;
  const pul=0.5+0.5*Math.sin(now/150);
  ctx.save();
  ctx.translate(n.x,n.y);
  // cerchio bersaglio — raggio REALE della distruzione
  ctx.strokeStyle=`rgba(255,${Math.round(60+60*pul)},60,${0.55+0.4*pul})`;
  ctx.lineWidth=3;
  ctx.setLineDash([16,12]);ctx.beginPath();ctx.arc(0,0,NUKE_RADIUS,0,TAU);ctx.stroke();ctx.setLineDash([]);
  // croce
  ctx.strokeStyle=`rgba(255,60,60,${0.7+0.3*pul})`;
  ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(22,0);ctx.moveTo(0,-22);ctx.lineTo(0,22);ctx.stroke();
  // timer
  ctx.fillStyle='#ff3333';ctx.font='bold 22px '+UI.F;ctx.textAlign='center';
  ctx.fillText(Math.ceil(NUKE_DELAY-n.t),0,-34);
  ctx.restore();
 }
}
// ===== flash dei nuke che esplodono (screen space, stile NK) =====
function drawNukeFlashes(){
 if(!NUKES.length)return;
 for(const n of NUKES){
  if(n.flash<0)continue;
  const u=clamp(n.flash/2.5,0,1),fade=Math.min(1,n.flash<0.5?n.flash/0.5:(n.flash<1.0?1:1-(n.flash-1)/1.5));
  if(fade>0){
   const sx=(n.x-camX)*zoom,sy=(n.y-camY)*zoom,R=Math.max(1,Math.hypot(W,H)*1.2*u*u);
   const g=ctx.createRadialGradient(sx,sy,0,sx,sy,R);
   g.addColorStop(0,`rgba(75,75,75,${fade*0.92})`);
   g.addColorStop(0.55,`rgba(115,75,45,${fade*0.85})`);
   g.addColorStop(0.8,`rgba(235,120,25,${fade*0.95})`);
   g.addColorStop(1,'rgba(255,150,40,0)');
   ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  }
  if(n.flash<2){
   const k=1-n.flash/2;
   ctx.fillStyle=`rgba(255,255,255,${0.99*k})`;
   ctx.fillRect(0,0,W,H);
  }
 }
}
// ===== scia dello scatto: lineette del colore del giocatore lasciate dietro il mech mentre scatta =====
// solo grafica locale, niente rete: lo scatto si riconosce dalla velocità vista a schermo (vale anche per gli altri giocatori, che arrivano interpolati)
const DSH=[],DSH_V=330,DSH_LIFE=.28,DSH_MAX=60;   // velocità minima (px/s) · durata di una lineetta (s) · lineette al massimo
function dashFx(q,ldt){if(q._dsx==null||ldt<=0){q._dsx=q.x;q._dsy=q.y;return}
 const dx=q.x-q._dsx,dy=q.y-q._dsy;q._dsx=q.x;q._dsy=q.y;
 if(q.air||q.z||q.vid>=0||q.hp<=0||dsHides(q.id)){q._dsOn=0;return}const d=Math.hypot(dx,dy);if(d<1||d>200||d/ldt<DSH_V*US){q._dsOn=0;return}   // oltre 200 px in un fotogramma: è una rinascita, non uno scatto
 if(!q._dsOn&&q!==P)sfxAt(SFX_LIST.toAir,.5,q.x,q.y,80);q._dsOn=1;   // inizio dello scatto di un altro giocatore: lo stesso suono, nello spazio (il nostro parte in dash, AGgame.js)
 const ux=dx/d,uy=dy/d,px=-uy,py=ux,c=COLS[q.ci||0][0],n=1+((d/26)|0);   // poche lineette, spesse
 for(let i=0;i<n;i++){const t=Math.random(),o=(Math.random()-.5)*26*US;DSH.push({x:q.x-dx*t-ux*12*US+px*o,y:q.y-dy*t-uy*12*US+py*o,ux,uy,L:(16+Math.random()*18)*US,c,t:0,w:(3.2+Math.random()*2)*US})}
 if(DSH.length>DSH_MAX)DSH.splice(0,DSH.length-DSH_MAX)}
// disegno: ogni lineetta parte dal punto in cui è nata e si allunga all'indietro, si accorcia e svanisce in DSH_LIFE s
function dashDraw(ldt){if(!DSH.length)return;ctx.save();ctx.lineCap='round';
 for(let i=DSH.length-1;i>=0;i--){const s=DSH[i];s.t+=ldt;const k=1-s.t/DSH_LIFE;if(k<=0){DSH.splice(i,1);continue}
  const L=s.L*(.4+.6*k),x2=s.x-s.ux*L,y2=s.y-s.uy*L;
  ctx.globalAlpha=k*.85;ctx.strokeStyle=s.c;ctx.lineWidth=s.w;ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.globalAlpha=k*.55;ctx.strokeStyle='#ffffff';ctx.lineWidth=s.w*.35;ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x-s.ux*L*.5,s.y-s.uy*L*.5);ctx.stroke()}
 ctx.restore()}
// ===== colpi in volo: una linea per colpo =====
// La punta è la posizione vera del colpo (quella delle collisioni), la coda sta dietro. Solo grafica locale: danni, collisioni e rete non cambiano.
// Ogni colpo ha il suo stroke(): misurato, un unico tracciato con tanti segmenti è più lento di tante linee singole.
// BL_LW: [lunghezza, spessore] per arma, stesso ordine di WEAPONS (px, prima della scala delle unità)
const BL_LW=[[34,3],[100,5],[0,0],[28,7],[22,3],[0,0],[38,4],[64,7],[38,3.5],[32,6],[38,4.5],[26,5],[28,7],[0,0],[26,5],[100,5]];
const BL_T=WEAPONS.map((w,i)=>w.speed>0&&BL_LW[i]?BL_LW[i][0]/w.speed:0),BL_EN=1.3;   // BL_T: coda in secondi di volo (coda = velocità × BL_T: niente radici né angoli) · BL_EN: i colpi nemici sono più spessi
function bulletsDraw(VW,VH,top){if(!bullets.length)return;   // top: 0 = colpi normali · 1 = esplosivi (razzi, missili, granate), disegnati dopo le particelle così il fumo non li copre
 const s=Math.max(US,.6),m=110*s,x0=camX-m,y0=camY-m,x1=camX+VW+m,y1=camY+VH+m;let M0=null;   // M0: trasformazione della camera (i colpi si disegnano girati: una matrice a colpo)
 for(const b of bullets){if(!b)continue;if(M0)ctx.setTransform(M0);
  if(b.o===ART_O){if(!top)campArtDraw(b);continue}   // bombardamento (campagna): il colpo fermo si vede come un cerchio rosso di preavviso, sempre
  if((b.ex>0)!==!!top)continue;   // ogni colpo si disegna in uno solo dei due passaggi
  if(!(b.x>x0&&b.x<x1&&b.y>y0&&b.y<y1))continue;   // fuori schermo (o posizione non valida): niente disegno e niente controllo della vista
  const en=b.o>=1000;if((en||(b.o!==NET.id&&(G.mode==1||pFoe(plById(b.o)))))&&!seen(b.x,b.y,b.fly))continue;   // deathmatch: i colpi degli altri giocatori sono nemici
  const c=b.sec?'#7fd0ff':en?'#ff5a4a':b.dmg>=20?'#ffa21a':'#ffe14d';   // b.sec = 1: guardia alleata della missione 8 (impostato in mkBullet)
  if(top&&!b.fuse&&duskDraw()&&!(b.vx||b.vy))duskGlow(b.x,b.y,60*s,'255,150,70',.55);   // (granate ferme) · per razzi e missili il bagliore si disegna più sotto, dietro all'ugello
  if(b.fuse){if(M0){ctx.setTransform(M0);M0=null}ctx.fillStyle=c;circle(b.x,b.y,6*s);continue}
  if(WEAPONS[b.w].blob){if(M0){ctx.setTransform(M0);M0=null}blobDraw(b,s);continue}   // alieni: sputo acido e bolla di plasma (AGart.js)   // Esplosivo a innesco: resta un pallino (da fermo non ha direzione)
  const k=Math.min(BL_T[b.w]*s,b.l0-b.life),w=BL_LW[b.w][1]*s*(en&&!b.sec?BL_EN:1),sp=Math.hypot(b.vx,b.vy)||1,L=sp*k;if(!(L>0))continue;
  if(top){const cs=b.vx/sp,sn=b.vy/sp,rl=Math.max(9,w*3.4)*1.2,im=blRot(c,Math.atan2(sn,cs));if(duskDraw())duskGlow(b.x-cs*rl*.8,b.y-sn*rl*.8,34*s,'255,150,70',.6);RKQ.push(im,b.x-cs*rl*.48-rl*.62,b.y-sn*rl*.48-rl*.62,rl*1.24);   /* bagliore dietro l'ugello · il razzo si disegna alla fine, sopra scie, bagliori e fumo */    /* razzi e missili: immagine già girata (32 direzioni), niente rotazione a ogni colpo */ const kk='#ffb04a|'+w*.6;let q=BLB.get(kk);if(!q){q={c:'#ffb04a',w:w*.6,a:[]};BLB.set(kk,q)}q.a.push(b.x-b.vx*k,b.y-b.vy*k,b.x-b.vx/sp*rl*.8,b.y-b.vy/sp*rl*.8);continue}   // razzo con le alette (immagine) e scia di fiamma (con i traccianti)
  const kk=c+'|'+w;let q=BLB.get(kk);if(!q){q={c,w,a:[]};BLB.set(kk,q)}q.a.push(b.x-b.vx*k,b.y-b.vy*k,b.x,b.y)}   // traccianti: raccolti per colore e spessore
 if(M0)ctx.setTransform(M0);
 // traccianti: tre passate per gruppo (non per colpo): alone largo e tenue, scia piena, punta quasi bianca sull'ultimo terzo
 for(const q of BLB.values()){const A=q.a;if(!A.length)continue;
  for(const[col,lw,al,f0]of[[q.c,q.w*2,.3,.3],[q.c,q.w,1,0],['#fffbe0',q.w*.55,.95,.66]]){ctx.globalAlpha=al;ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();
   for(let i=0;i<A.length;i+=4){const x0=A[i]+(A[i+2]-A[i])*f0,y0=A[i+1]+(A[i+3]-A[i+1])*f0;ctx.moveTo(x0,y0);ctx.lineTo(A[i+2],A[i+3])}ctx.stroke()}A.length=0}
 ctx.globalAlpha=1;
 for(let i=0;i<RKQ.length;i+=4)ctx.drawImage(RKQ[i],RKQ[i+1],RKQ[i+2],RKQ[i+3],RKQ[i+3]);RKQ.length=0}   // razzi e missili: per ultimi
const BLB=new Map(),BL_R=new Map(),RKQ=[];
function blRot(c,a){const n=((Math.round(a/(TAU/32))%32)+32)%32,k=c+'|'+n;let s=BL_R.get(k);if(s)return s;const src=blSpr('r',c),Z=128;s=document.createElement('canvas');s.width=s.height=Z;const g=s.getContext('2d');
 g.translate(Z/2,Z/2);g.rotate(n*TAU/32);const L=Z*.82;g.drawImage(src,-L/2,-L*.21,L,L*.42);BL_R.set(k,s);return s}
// immagini dei colpi, una per colore: 't' tracciante (scia che si accende verso la punta, alone, punta quasi bianca) · 'r' razzo (corpo, ogiva rossa, alette, ugello acceso)
const BL_S=new Map();
function blSpr(t,c){const k=t+c;let s=BL_S.get(k);if(s)return s;s=document.createElement('canvas');const g=s.getContext('2d');
 if(t==='t'){s.width=64;s.height=12;const L=g.createLinearGradient(0,0,64,0);L.addColorStop(0,'rgba(255,255,255,0)');L.addColorStop(.6,c);L.addColorStop(1,c);g.globalAlpha=.35;g.fillStyle=L;g.fillRect(0,1,64,10);g.globalAlpha=1;   // alone
  g.fillStyle=L;g.fillRect(0,4,62,4);const H=g.createRadialGradient(60,6,0,60,6,5);H.addColorStop(0,'rgba(255,255,240,1)');H.addColorStop(1,'rgba(255,255,240,0)');g.fillStyle=H;g.fillRect(52,0,12,12)}   // scia e punta
 else{s.width=144;s.height=60;g.scale(3,3);g.translate(0,10);const F=g.createLinearGradient(0,0,12,0);F.addColorStop(0,'rgba(255,140,40,0)');F.addColorStop(1,'rgba(255,230,150,.95)');g.fillStyle=F;g.beginPath();g.moveTo(0,0);g.lineTo(12,-3);g.lineTo(12,3);g.closePath();g.fill();   // fiamma dell'ugello
  g.fillStyle='#55595f';g.beginPath();g.moveTo(12,-6.5);g.lineTo(18,-2.6);g.lineTo(18,2.6);g.lineTo(12,6.5);g.closePath();g.fill();   // alette
  g.fillStyle='#c9ced3';g.fillRect(14,-2.6,24,5.2);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(14,-2,24,1);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(14,1.4,24,1.2);   // corpo con il riflesso
  g.fillStyle=c;g.fillRect(24,-2.6,2.4,5.2);g.fillStyle='#d32f2f';g.beginPath();g.moveTo(38,-2.6);g.quadraticCurveTo(46,-1,47,0);g.quadraticCurveTo(46,1,38,2.6);g.closePath();g.fill()}   // fascia del colore del tiratore e ogiva
 BL_S.set(k,s);return s}
// ===== ciclo di disegno =====
// ===== slow motion: vignettatura viola + velo leggero (un solo fillRect, gradiente in cache) =====
let _slwG=null,_slwW=0,_slwH=0;
function drawSlow(){
 const f=SLOW.f;if(f<.01)return;
 if(!_slwG||_slwW!==W||_slwH!==H){_slwW=W;_slwH=H;const R=Math.hypot(W,H)/2;
  _slwG=ctx.createRadialGradient(W/2,H/2,R*.4,W/2,H/2,R);
  _slwG.addColorStop(0,'rgba(178,125,255,.06)');   // centro: velo appena visibile
  _slwG.addColorStop(1,'rgba(150,100,255,.55)')}   // bordi: vignettatura
 ctx.save();
 ctx.globalAlpha=f*(.85+.15*Math.sin(performance.now()*.0025));   // dissolvenza + lieve "respiro"
 ctx.fillStyle=_slwG;ctx.fillRect(0,0,W,H);
 ctx.restore()}
// ===== stealth: vignettatura blu + velo leggero (stessa resa di drawSlow) =====
let _stlG=null,_stlW=0,_stlH=0,_stlF=0;
function drawStealth(ldt){
 _stlF=(P&&P.stl&&P.hp>0)?Math.min(1,_stlF+ldt*5):Math.max(0,_stlF-ldt*3);
 if(_stlF<.01)return;
 if(!_stlG||_stlW!==W||_stlH!==H){_stlW=W;_stlH=H;const R=Math.hypot(W,H)/2;
  _stlG=ctx.createRadialGradient(W/2,H/2,R*.4,W/2,H/2,R);
  _stlG.addColorStop(0,'rgba(80,175,255,.06)');   // centro: velo blu leggero
  _stlG.addColorStop(1,'rgba(40,130,255,.55)')}   // bordi: vignettatura blu
 ctx.save();
 ctx.globalAlpha=_stlF*(.85+.15*Math.sin(performance.now()*.0025));
 ctx.fillStyle=_stlG;ctx.fillRect(0,0,W,H);
 ctx.restore()}
function draw(ldt){
 const p=P;
 if(!p || W<2 || H<2 || !isFinite(zoom) || zoom<0.05 || !isFinite(camX) || !isFinite(camY)){
   zoom=1; camX=p ? p.x : 0; camY=p ? p.y : 0;
   return;
 }
 const VW=W/zoom, VH=H/zoom; bakePrefetch(camX,camY,camX+VW,camY+VH);
 ctx.fillStyle=G.noBg===2?'#14052e':'#0b0f0b'; ctx.fillRect(0,0,W,H);
 ctx.save();
 
 try {
   ctx.scale(zoom, zoom);
   ctx.translate(-camX, -camY);

   // 1. Disegno Terrain Chunks
   if(G.noBg!==2){
     for(let cx=Math.max(0,Math.floor(camX/CH)),ex=Math.min(Math.ceil(WW/CH)-1,Math.floor((camX+VW)/CH));cx<=ex;cx++) {
       for(let cy=Math.max(0,Math.floor(camY/CH)),ey=Math.min(Math.ceil(WH/CH)-1,Math.floor((camY+VH)/CH));cy<=ey;cy++){
         const c=chunkGet(cx,cy);
         if(c) ctx.drawImage(c, cx*CH, cy*CH, CH+1, CH+1);   // +1 px: nessuna cucitura tra i blocchi
         else { ctx.fillStyle=M.hi?'#05070b':M.th?thBg():duskOn()?'#1b202a':LVL_COL[1]; ctx.fillRect(cx*CH, cy*CH, CH, CH); }   // thBg: colore di riserva del tema (AGmapX.js)
       }
     }
   }

   // 1b. Crateri (sotto il sangue), schiuma in acqua, poi civili e macchie di sangue (sotto il velo di nebbia)
   craterDraw();
   {const D=Mi();if(D.drawGround)D.drawGround()}   // missione: segni a terra sotto tutto il resto (cratere dell'asteroide, liquido alieno)
   decDraw(VW, VH);   // resti di auto, casse e altri oggetti dello sfondo distrutti (AGbake.js)
   trkDraw();     // tracce di ruote e cingoli (AGsim.js)
   printDraw();   // impronte nella neve e sulla spiaggia
   foamDraw();
   blmRkDraw(VW, VH);   // relitti dei dirigibili (AGveh.js): sopra i crateri, sotto civili, edifici e unità
   civDraw();
   dthDraw(ldt,0);   // animazioni di morte a terra (AGart.js)
   pcsDraw(ldt);   // unità e civili che vanno in pezzi (sotto la nebbia, sopra le carcasse)
   if(typeof natDrawGround==='function')natDrawGround();   // animali e pesci (AGnature.js): sotto la nebbia di guerra

   // Filtro intermedio: velo grigio chiaro che attenua lo sfondo prima di ostacoli ed edifici
   if(G.noBg===1){ctx.fillStyle='rgba(190,195,200,.75)';ctx.fillRect(camX-50,camY-50,VW+100,VH+100)}

   // 2. Nebbia di guerra
   if(G.fog > .02 && p.x != null && p.y != null){
     try {
       const n = visCalc(p, VW, VH);
       ctx.fillStyle = typeof fanFog === 'function' && fanFog(G.fog) || (M && xMG(M.th) && FOG_MEGA_OPACA ? 'rgba(0,0,0,' + (.99 * G.fog) + ')' : duskOn() ? 'rgba(5,8,17,' + (.84 * G.fog) + ')' : 'rgba(8,12,8,' + (.85 * G.fog) + ')');   // fanFog: colore della grafica fantasy (AGfantasy.js) · megastruttura e astronave: nebbia nera opaca al 99% (se FOG_MEGA_OPACA)
       ctx.beginPath();
       ctx.rect(camX - 50, camY - 50, VW + 100, VH + 100);
       for(let i = 0; i < n; i++){
         const a = AN[i], d = VD[i], x = p.x + Math.cos(a)*d, y = p.y + Math.sin(a)*d;
         if(isFinite(x) && isFinite(y)) { i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
       }
       ctx.closePath();
       ctx.fill('evenodd');
     } catch(err) { visLive = []; visSegs = []; }
   } else {
     visLive = []; visSegs = [];
   }

   // 3. Ostacoli, Alberi, Edifici
   drawObstacles(VW, VH, zoom, ldt);
   boxBldDraw();   // emblema dorato dell'edificio con la cassa nascosta
   litDraw(ldt);   // lampi delle esplosioni (crepuscolo): illuminano terreno e tetti, sotto le unità
   pcsDraw(ldt,1);   // edifici che vanno in pezzi (sopra gli edifici rimasti, sotto le unità)
   drawMissionWorld();
   boxDraw();   // casse bonus a terra
   scDraw(ldt);   // scenette (AGveh.js)

   // 4. Unità e Nemici a terra
   const inView = o => o && o.x > camX-90 && o.x < camX+VW+90 && o.y > camY-90 && o.y < camY+VH+90;
   for(const t of units) { if(t && !t.z && (inView(t) || t.k===UK_AST && t.x>camX-300 && t.x<camX+VW+300 && t.y>camY-300 && t.y<camY+VH+300)) drawUnit(t, ldt); }   // l'asteroide alieno è più grande del margine degli altri
   vehDrawParked(ldt, VW, VH);   // veicoli parcheggiati (quelli guidati li disegna mech(), al posto del Grunt)

   // 5. Giocatore e altri player (Grunt) · prima la scia dello scatto (sotto i mech)
   dashFx(p, ldt);
   for(const q of Object.values(others)){ if(q && (!pFoe(q) || (q.va || 0) > .03)) dashFx(q, ldt); else if(q){ q._dsx = q.x; q._dsy = q.y; } }   // deathmatch: niente scia per chi è nascosto
   for(const u of units) if(u.plWingman) dashFx(u, ldt);   // scatto dei wingman: stesse scie (anche sui client: si accorgono dalla velocità, niente dati in più in rete)
   if(MS.al && MS.al.on) dashFx(MS.al, ldt); for(const v of MS.vips || []) if(v.on) dashFx(v, ldt);   // scatto dei VIP che seguono il giocatore (missioni 2 e 10)
   dashDraw(ldt);
   if(p.hp > 0 && !p.air && !dsHides(p.id)){ ctx.globalAlpha = grassA(p); mech(p, 0, false); ctx.globalAlpha = 1; }   // nell'erba alta: 50%
   for(const q of Object.values(others)){ if(q && q.hp > 0 && !q.air && !dsHides(q.id)) { const a = foeAlpha(q, ldt); if(a > 0){ ctx.globalAlpha = a*grassA(q); mech(q, 0, false); ctx.globalAlpha = a; nameTag(q); ctx.globalAlpha = 1; } } }   // il nome resta pieno

   turOccDraw();   // chi è dentro le torrette e anello della demolizione (AGveh.js)
   // Mech incapacitati (cooperativa in rete)
   if(NET.on&&G.mode!=1&&!G.vs)for(const q of[p,...Object.values(others)]){if(q&&q.hp<=0&&inView(q))downedFx(q)}

   // Dropship intro: già sullo spawn, gira e se ne va (disegnata SOPRA i player)
   // Passiamo 0.5 come ultimo parametro per ridurla al 50% in mappa
   if(typeof DS!=='undefined'&&DS.on){
     for(const s of DS.ships){
       if(s.done||s.t<0)continue;
       if(s.x>camX-200&&s.x<camX+VW+200&&s.y>camY-200&&s.y<camY+VH+200)
         drawDropship(s.x,s.y,s.h,s.ci, 0.75*US);
     }
   }

   arDomeDraw();   // cupola trasparente sopra le arene (AGmapX.js): solo grafica
   {const D=Mi();if(D.drawAir)D.drawAir()}   // la missione disegna sopra i giocatori a terra (decollo della nave spaziale)

   // 6. Proiettili: linee (bulletsDraw) — ALLEATI (missione 8) in blu chiaro, NEMICI in rosso, giocatori in giallo/arancio
   ctx.globalAlpha = 1;
   bulletsDraw(VW, VH, 0);   // gli esplosivi si disegnano al punto 10, sopra il fumo

   // 7. Altri player (Air)
   for(const q of Object.values(others)){ if(q && q.hp > 0 && q.air && !dsHides(q.id)) { const a = foeAlpha(q, ldt); if(a > 0){ ctx.globalAlpha = a; mech(q, 12, true); mech(q, 0, false); nameTag(q); ctx.globalAlpha = 1; } } }

   // 8. Giocatore (Air)
   if(p.hp > 0 && p.air && !dsHides(p.id)){   // salito sulla dropship: sparisce anche in Air, col suo ventaglio di tiro
     if(!p.pas&&airArc(p)){   // angolo di tiro dell'Air (la dropship in quota spara in ogni direzione: niente arco) (il passeggero di un jet spara in ogni direzione)
     ctx.fillStyle = 'rgba(255,230,120,.12)';
     ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, 320*US, p.h - p.qa, p.h + p.qa); ctx.closePath(); ctx.fill();}
     mech(p, 12, true); mech(p, 0, false);
   }

   // 9. Unità volanti
   for(const t of units) { if(t && t.z && inView(t)) drawUnit(t, ldt); }
   dthDraw(ldt,1);   // jet e kamikaze che precipitano
   skyDraw(ldt);   // macchine civili volanti (in fondo ad AGveh.js)
   blmDraw(ldt);   // dirigibili civili (in fondo ad AGveh.js)
   blfDraw(ldt);   // dirigibili abbattuti che precipitano (AGveh.js)
   holoDraw(ldt);   // ologrammi sopra i proiettori (AGart.js)

   if(typeof natDrawAir==='function')natDrawAir();   // uccelli in volo, insetti, foglie, nebbia, vapore, fumo (AGnature.js)

   // 9b. Fumogeni e marker nucleari (sopra le unità, sotto gli effetti)
   drawSmokes();
   drawNukeMarkers();

   // 10. Effetti mischia e particelle
   for(const sl of slashes){ const so = sl.id !== NET.id && others[sl.id]; if(so && pFoe(so) && !(so.va > .03)) continue; drawSlash(sl); }   // deathmatch: il fendente di un giocatore nascosto non si vede
   fxDraw(ctx);
   ctx.save(); bulletsDraw(VW, VH, 1); ctx.restore();   // razzi, missili e granate: sempre sopra fumo e particelle
   ringDraw(ldt,camX,camY,camX+VW,camY+VH);   // anelli d'urto delle esplosioni (sopra le particelle)

   // 11. Laser mira e pallino gittata massima
   if(G.laser && p.hp > 0 && !G.ext && !dsHides(p.id) && !(airArc(p) && Math.abs(ad(p.aim, p.h)) > p.qa)){   // estrazione: niente laser
     const cx = Math.cos(p.fa), cy = Math.sin(p.fa);
     const maxR = WEAPONS[p.w].range*plRng(p);   // con il Radar eyes
     
     // Distanza del puntatore del mouse dal mech
     const tx = mx/zoom + camX, ty = my/zoom + camY;
     const dist = Math.hypot(tx - p.x, ty - p.y);
     
     // Calcoliamo i punti proiettandoli perfettamente dritti lungo la mira (p.fa)
     const targetX = p.x + cx * dist, targetY = p.y + cy * dist;
     const maxX = p.x + cx * maxR, maxY = p.y + cy * maxR;

     ctx.lineWidth = 0.75;
     
     if (dist > maxR) {
       // 1a. Dal mech alla gittata max: rosso continuo
       ctx.strokeStyle = 'rgba(255,0,0,.65)';
       ctx.beginPath(); ctx.moveTo(p.x + cx*28, p.y + cy*28); ctx.lineTo(maxX, maxY); ctx.stroke();
       
       // 1b. Dalla gittata max al mouse: bianco tratteggiato
       ctx.strokeStyle = 'rgba(255,255,255,.5)';
       ctx.setLineDash([5, 5]);
       ctx.beginPath(); ctx.moveTo(maxX, maxY); ctx.lineTo(targetX, targetY); ctx.stroke();
       ctx.setLineDash([]); // Resetta il tratteggio
     } else {
       // 2a. Dal mech al mouse (che è vicino): rosso continuo
       ctx.strokeStyle = 'rgba(255,0,0,.65)';
       ctx.beginPath(); ctx.moveTo(p.x + cx*28, p.y + cy*28); ctx.lineTo(targetX, targetY); ctx.stroke();
       
       // 2b. Dal mouse alla gittata max: bianco tratteggiato
       ctx.strokeStyle = 'rgba(255,255,255,.5)';
       ctx.setLineDash([5, 5]);
       ctx.beginPath(); ctx.moveTo(targetX, targetY); ctx.lineTo(maxX, maxY); ctx.stroke();
       ctx.setLineDash([]); // Resetta il tratteggio
     }

     // 3. Pallino rosso alla gittata massima
     ctx.fillStyle = 'rgba(255,40,40,0.9)';
     ctx.beginPath(); ctx.arc(maxX, maxY, 3.5*US, 0, TAU); ctx.fill();   // US: metà negli esterni
   }

// 12. Bordo mappa: rettangolo rosso tratteggiato sul perimetro del mondo (sempre visibile, anche sopra la nebbia)
   if(!M.hi){   // anche la stazione orbitale (che ha il vuoto, M.VD) mostra il bordo
     const dashOn = 18/zoom, dashOff = 14/zoom, lw = 4/zoom, halo = 3/zoom;
     ctx.save();
     ctx.setLineDash([dashOn, dashOff]);
     // alone scuro per contrasto (sotto)
     ctx.strokeStyle = 'rgba(0,0,0,.6)';
     ctx.lineWidth = lw + halo*2;
     ctx.strokeRect(0, 0, WW, WH);
     // linea rossa tratteggiata (sopra)
     ctx.strokeStyle = 'rgba(230,40,40,.92)';
     ctx.lineWidth = lw;
     ctx.strokeRect(0, 0, WW, WH);
     ctx.restore();
   }

 } catch(e){
   console.warn('Recovered from non-fatal render exception:', e);
 } finally {
   ctx.restore();
 }
 if(G.noBg!==2){rainDraw();ltnDraw();snowDraw();sandstormDrawOverlay()}   // pioggia/neve (screen-space) + velo sabbia uniforme; nascoste in visuale termica
 if(G.noBg===2){ctx.save();ctx.globalCompositeOperation='overlay';ctx.fillStyle='rgba(255,80,0,.55)';ctx.fillRect(0,0,W,H);ctx.restore()}
 {const D=Mi();if(D.drawScreen)D.drawScreen()}drawNukeFlashes();   // la missione disegna sullo schermo intero (esplosioni nucleari)
 drawSlow();
 drawStealth(ldt);
 drawHud(p);
 ctx.save();
 ctx.font=uiF(11); // carattere dell'HUD
 const txt=G.tut||!HUD_OPEN?'':MOBILE?'Sx: muovi · Dx: tocca/trascina per mirare e sparare · AUTO: mira da sola · ZOOM: ingrandisce':(P.vid>=0&&P.pas?(P.vid>=1000?'Torretta':'Passeggero')+' · Sx spara · R ricarica · 1-6 armi e abilità del Grunt · '+kbLabel(KEYBIND.veh)+' scendi · F centra camera':P.vid>=0?(VEH_T[P.vk].hov?'WASD muovi · '+kbLabel(KEYBIND.mode)+(P.air?' atterra':' vola')+' · Shift turbo':'W gas · A/D ruota · S freno · Shift turbo'+(VEH_T[P.vk].hvb?' · '+kbLabel(KEYBIND.mode)+(P.air?' atterra':' vola'):''))+' · Sx spara · R ricarica · '+(VEH_T[P.vk].w.length?'1-2 arma del mezzo':'1-6 slot del Grunt')+' · '+kbLabel(KEYBIND.veh)+' scendi · F centra camera':'WASD muovi · Shift scatto · Sx spara · Dx fendente · R ricarica · 1-6 slot · Spazio Grunt/Air · '+kbLabel(KEYBIND.veh)+' veicolo · B radar termico · F centra camera · O schermo intero');
 const tw=ctx.measureText(txt).width+24, th=24;
 if(txt)uiPanel(W/2-tw/2, H-32, tw, th, 6);   // stesso pannello dell'HUD
 ctx.fillStyle=UI.tx;
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 if(txt)ctx.fillText(txt, W/2, H-20);
 ctx.restore();
 if(G.mode==1)drawDmHud();else if(G.tut)tutHud(p);else drawMissionHud(p);   // tutorial: pannello dei passi al posto del riquadro della missione (AGtut.js)
 ctx.fillStyle='#fff';
 if(G.msgT>0){ctx.font=uiF(16,1);uiText(G.msg,W/2,116,UI.tx,4)}
 if(SPB.near&&!G.menu){const S=SB_TYPES[SPB.near.sb],t=S.n.toUpperCase()+(MOBILE?': tocca USA':': premi R')+' → '+S.e+' per '+S.t+' s';ctx.font='bold 17px '+UI.F;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(t,W/2,H-86);ctx.fillStyle=S.c;ctx.fillText(t,W/2,H-86)}
 if(NAT.near&&!VHC.near&&!G.menu&&!(P.vid>=0)&&!P.mnt){const t=(MOBILE?'Tocca SALI':'Premi '+kbLabel(KEYBIND.veh))+' → '+(NAT.near.k==1?'CAVALCA IL CAVALLO':'CAVALCA IL CERVO');ctx.font='bold 17px '+UI.F;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(t,W/2,H-110);ctx.fillStyle='#ffb35a';ctx.fillText(t,W/2,H-110)}   // animale selvatico a portata (AGnature.js)
 if(VHC.near&&!G.menu&&!(P.vid>=0)){const T=VEH_T[VHC.near.k],t=(MOBILE?'Tocca SALI':'Premi '+kbLabel(KEYBIND.veh))+' → '+(T.tur?'ENTRA NELLA TORRETTA ('+vehPasN(VHC.near)+'/'+T.seats+')':T.n.toUpperCase())+(T.tur?'':VHC.ns==='p'?' (passeggero)':T.w.length?' (armato)':T.bike?' (armi del Grunt)':' (disarmato)');ctx.font='bold 17px '+UI.F;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(t,W/2,H-110);ctx.fillStyle='#ffb35a';ctx.fillText(t,W/2,H-110)}
 if(VHC.dem&&!G.menu){const t=VHC.dp>0?'Demolizione: '+Math.ceil(TUR_DEM_T-VHC.dp)+' s':(MOBILE?'Tieni DEM':'Tieni premuto '+kbLabel(KEYBIND.dem))+' '+TUR_DEM_T+' s → DEMOLISCI LA TORRETTA';ctx.font='bold 14px '+UI.F;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(t,W/2,H-90);ctx.fillStyle='#ff7a6a';ctx.fillText(t,W/2,H-90)}   // torretta demolibile (AGveh.js)
 if(BOX.near&&!G.menu){const t=MOBILE?'CASSA: tocca APRI e scegli un bonus':'CASSA: premi R per aprirla e scegliere un bonus';ctx.font='bold 17px '+UI.F;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(t,W/2,H-134);ctx.fillStyle='#ffd23f';ctx.fillText(t,W/2,H-134)}
 if(ARM.near&&!G.menu){const t=MOBILE?'ARMERIA: tocca ARM':'ARMERIA: premi R per cambiare armi e upgrade';ctx.font='bold 17px '+UI.F;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(t,W/2,H-62);ctx.fillStyle='#7dff8a';ctx.fillText(t,W/2,H-62)}
 if(p.hp<=0&&!G.over){ctx.font=uiF(18,1);uiText(G.vs?(p.out?'Rinascite della squadra finite: sei fuori':'Mech distrutto, rientro in corso…'):G.mode==1?'Mech distrutto, rientro in corso…':NET.on?'Mech incapacitato: un alleato deve restarti accanto per rialzarti':'',W/2,H/2)}
 if(G.over){ctx.fillStyle='rgba(2,6,14,.68)';ctx.fillRect(0,0,W,H);
  if(!CAMP.on){if(G.vs){const w=(G.over==2)===!pSide(P);ctx.fillStyle=w?UI.ok:UI.am;ctx.font=uiF(30,1);ctx.fillText(w?'VITTORIA!':'SCONFITTA',W/2,H/2-44);ctx.font=uiF(20,1);ctx.fillText(G.overMsg||'',W/2,H/2-10)}   // versus: vittoria o sconfitta della propria squadra
   else{ctx.fillStyle=G.over==2?UI.ok:UI.am;ctx.font=uiF(28,1);ctx.fillText(G.over==2?(G.overMsg||'Vittoria!'):(G.overMsg||'Mech distrutto'),W/2,H/2-8)}
  ctx.fillStyle=UI.tx;ctx.font=uiF(13);ctx.fillText(NET.on&&!NET.host?'In attesa dell’host…':(MOBILE?'Tocca lo schermo per ricominciare':'Premi '+kbLabel(KEYBIND.reload)+' per ricominciare'),W/2,H/2+24);
  if(!MOBILE){const t='Tieni premuto '+kbLabel({k:menuKey()})+' per '+MENU_HOLD+' s per tornare al menu principale',tw=ctx.measureText(t).width;ctx.fillText(t,W/2+14,H/2+48);menuHoldRing(W/2-tw/2-8,H/2+43)}}
  else if(!MOBILE&&G.mh>0)menuHoldRing(W/2,H/2+48);   // campagna: solo il cerchietto (il testo lo mostra il debriefing)
  if(MOBILE){const b=menuBtn(),on=G.ot>1;uiPath(b.x-b.w/2,b.y-b.h/2,b.w,b.h,8);ctx.fillStyle=on?UI.bg2:'rgba(8,16,30,.5)';ctx.fill();ctx.strokeStyle=on?UI.ln:UI.lnD;ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle=on?UI.tx:UI.txD;ctx.font='bold 17px '+UI.F;ctx.textAlign='center';ctx.fillText('MENU PRINCIPALE',b.x+12,b.y+6);if(on)menuHoldRing(b.x-b.w/2+26,b.y);
   if(on){ctx.font='13px '+UI.F;ctx.fillStyle=UI.txD;ctx.fillText('tieni premuto '+MENU_HOLD+' s',b.x,b.y-b.h/2-8)}}}   // touch: il pulsante va tenuto premuto (cerchietto che si carica)   // touch: pulsante per tornare alla lobby
 drawTouchControls();
 if(p.hp>0&&!G.ext&&(!MOBILE||TOUCH.aim.active||TOUCH.lock))drawCrosshair()}   // touch: solo con dito sulla mira o bersaglio agganciato   // estrazione in corso (o conclusa): niente mirino, in tutte le missioni
// ===== pioggia: gocce screen-space (indipendenti dal mondo, un solo stroke() per tutte) =====
function rainInit(){WX.drops.length=0;const n=(typeof MOBILE!=='undefined'&&MOBILE)?110:200;
 for(let i=0;i<n;i++)WX.drops.push({x:Math.random()*W,y:Math.random()*H,len:10+Math.random()*14,spd:600+Math.random()*500})}
function rainUpdate(dt){if(!WX.rain)return;if(!WX.drops.length)rainInit();
 const tilt=WX.wind*.35;
 for(const d of WX.drops){d.y+=d.spd*dt;d.x+=d.spd*dt*tilt;
  if(d.y>H+20){d.y=-20;d.x=Math.random()*W}else if(d.x>W+20)d.x-=W+40;else if(d.x<-20)d.x+=W+40}}
function rainDraw(){if(!WX.rain||!WX.drops.length)return;
 ctx.save();ctx.strokeStyle='rgba(190,215,235,.42)';ctx.lineWidth=1.3;ctx.lineCap='round';ctx.beginPath();
 const tilt=WX.wind*.35;
 for(const d of WX.drops){ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-d.len*tilt,d.y-d.len)}
 ctx.stroke();ctx.restore()}
// ===== fulmini durante la pioggia (solo all'aperto): lampo che illumina la visuale, saetta per un istante, tuono qualche momento dopo =====
// solo estetica e solo locale (ogni giocatore vede i suoi, niente rete) · fra un fulmine e l'altro costa un confronto per fotogramma
const LTN={n:0,t0:-1,P:null,B:null},LTN_GAP=[12,35],LTN_K=.4;   // LTN_GAP: secondi fra due fulmini · LTN_K: forza del lampo
let LTN_NZ=null;
function ltnBolt(x,y,x1,y1,n,j){const P=[[x,y]];for(let i=1;i<=n;i++){const k=i/n;P.push([x+(x1-x)*k+(i<n?(Math.random()-.5)*j:0),y+(y1-y)*k+(i<n?(Math.random()-.5)*j*.4:0)])}return P}
function ltnThunder(d,v){const c=audioCtx();if(!c||c.state!=='running'||SFX_VOL<=0)return;
 try{if(!LTN_NZ){const L=c.sampleRate*3|0,b=c.createBuffer(1,L,c.sampleRate),a=b.getChannelData(0);let o=0;for(let i=0;i<L;i++){o=o*.97+(Math.random()*2-1)*.03;a[i]=o*6}LTN_NZ=b}   // rumore "marrone": cupo, creato una volta sola
  const t=c.currentTime+d,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=LTN_NZ;s.playbackRate.value=.7+Math.random()*.4;f.type='lowpass';f.frequency.value=260;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*SFX_VOL,t+.08);g.gain.setTargetAtTime(v*SFX_VOL*.45,t+.3,.25);g.gain.setTargetAtTime(0,t+1,.6);
  s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+3);s.onended=()=>{try{s.disconnect();f.disconnect();g.disconnect()}catch(_){}}}catch(_){}}
function ltnDraw(){if(!WX.rain||M.hi){LTN.n=0;return}const now=performance.now()/1000;
 if(!LTN.n){LTN.n=now+5+Math.random()*12;return}
 if(LTN.t0<0){if(now<LTN.n)return;LTN.t0=now;   // nuovo fulmine: saetta dall'alto dello schermo verso un punto a caso, con un ramo
  const x=W*(.1+.8*Math.random()),x1=Math.min(W*.95,Math.max(W*.05,x+(Math.random()-.5)*W*.35)),y1=H*(.35+.45*Math.random());LTN.P=ltnBolt(x,-10,x1,y1,14,W*.05);
  const m=LTN.P[4+(Math.random()*6|0)],s=Math.random()<.5?-1:1;LTN.B=ltnBolt(m[0],m[1],m[0]+s*W*(.06+.08*Math.random()),m[1]+H*(.08+.1*Math.random()),6,W*.03);
  ltnThunder(.4+Math.random()*2,.5+Math.random()*.4)}
 const t=now-LTN.t0;if(t>.8){LTN.t0=-1;LTN.n=now+LTN_GAP[0]+Math.random()*(LTN_GAP[1]-LTN_GAP[0]);return}
 const I=t<.07?1:t<.14?.25:t<.22?.85:Math.max(0,1-(t-.22)/.5)*.6;   // due lampi ravvicinati, poi si spegne
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=I*LTN_K;ctx.fillStyle='#aab9e6';ctx.fillRect(0,0,W,H);   // tutta la visuale si schiarisce
 if(t<.3&&I>.2){ctx.globalCompositeOperation='lighter';ctx.lineJoin='round';ctx.lineCap='round';
  for(const[w,c,a]of[[7,'#6f8cff',.35],[2.2,'#f4f7ff',1]]){ctx.globalAlpha=a*I;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();for(const B of[LTN.P,LTN.B])B.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()}}   // saetta: alone azzurro e anima bianca
 ctx.restore()}
// ===== neve: fiocchi screen-space (caduta lenta, oscillazione laterale, dimensione correlata alla velocità) =====
function snowInit(){WX.flakes.length=0;const n=(typeof MOBILE!=='undefined'&&MOBILE)?90:160;
 for(let i=0;i<n;i++){const r=1.1+Math.random()*2.4;WX.flakes.push({x:Math.random()*W,y:Math.random()*H,r,spd:45+r*28,ph:Math.random()*TAU,sw:.6+Math.random()*1.4})}}
function snowUpdate(dt){if(!WX.snow)return;if(!WX.flakes.length)snowInit();WX.t+=dt;
 for(const f of WX.flakes){f.y+=f.spd*dt;f.x+=(Math.sin(WX.t*f.sw+f.ph)*55+WX.wind*40)*dt;
  if(f.y>H+20){f.y=-20;f.x=Math.random()*W}else if(f.x>W+20)f.x-=W+40;else if(f.x<-20)f.x+=W+40}}
function snowDraw(){if(!WX.snow||!WX.flakes.length)return;
 ctx.save();ctx.fillStyle='rgba(240,248,255,.82)';ctx.beginPath();
 for(const f of WX.flakes){ctx.moveTo(f.x+f.r,f.y);ctx.arc(f.x,f.y,f.r,0,TAU)}
 ctx.fill();ctx.restore()}

// ===== tempesta di sabbia: effetto interamente SCREEN-SPACE =====
// Non dipende da camera né da zoom: rimane fisso sullo schermo.
// Componenti: (1) velo sabbia uniforme, (2) macchie informi sfumate marroncino sabbia che scorrono lentamente.
// Ogni macchia è un poligono irregolare (vertici a raggio variabile, bordi morbidi con curve quadratiche)
// riempito da un gradiente radiale: il bordo irregolare sfuma nel trasparente, senza contorni netti.
const SAND_BLOBS=[];
function sandInit(){
 SAND_BLOBS.length=0;
 const isMobile=(typeof MOBILE!=='undefined'&&MOBILE);
 const n=isMobile?8:13;
 for(let i=0;i<n;i++){
  // forma: 10–14 vertici con raggi variabili (0.65..1.15 del raggio base) → bordo irregolare
  const nv=10+((Math.random()*5)|0),verts=[];
  for(let k=0;k<nv;k++)verts.push(0.65+Math.random()*0.5);
  SAND_BLOBS.push({
   x:Math.random(),                       // posizione (frazioni di W,H)
   y:Math.random(),
   r:0.10+Math.random()*0.14,             // raggio base (frazione di max(W,H))
   vx:-0.03-Math.random()*0.05,           // drift verso sinistra (frazioni W/s)
   vy:0.005+Math.random()*0.02,           // lieve caduta
   //a:0.14+Math.random()*0.16,             // alpha al centro (0.14–0.30) (OLD)
   a:0.22+Math.random()*0.20,             // alpha al centro (0.22–0.42)
   ph:Math.random()*TAU,                  // fase
   rot:0.05+Math.random()*0.10,           // velocità di rotazione della forma
   pulse:0.08+Math.random()*0.08,         // ampiezza pulsazione del raggio
   ps:0.6+Math.random()*0.6,              // velocità pulsazione
   verts
  });
 }
}
function sandstormUpdate(dt){
 if(!WX.sand)return;
 if(!SAND_BLOBS.length)sandInit();
 WX.t+=dt;                                // solo il tempo: nessuna dipendenza da camera o zoom
 for(const b of SAND_BLOBS){
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.x<-.3)b.x+=1.6;                    // wrap orizzontale
  if(b.y>1.3)b.y-=1.6;                    // wrap verticale (ricompaiono in alto)
 }
}
// colori della tempesta: sabbia gialla in città, polvere rossa sulla base marziana (tema 5)
const SAND_COL={v:['190,148,80','230,200,130'],b:['210,168,96','200,158,88','180,140,70']},SAND_DUSK={v:['92,66,38','120,88,52'],b:['112,82,46','100,72,42','84,60,36']},SAND_MARS={v:['170,82,44','220,130,80'],b:['196,104,60','182,92,52','160,76,40']};
function sandstormDrawOverlay(){
 if(!WX.sand)return;
 const SC=G.th===5?SAND_MARS:duskOn()?SAND_DUSK:SAND_COL;   // al crepuscolo la sabbia è bruna e scura
 ctx.save();
 // 1. velo sabbia uniforme (due strati, come la nebbia corposa)
 ctx.fillStyle='rgba('+SC.v[0]+',.34)';
 ctx.fillRect(0,0,W,H);
 ctx.fillStyle='rgba('+SC.v[1]+',.13)';
 ctx.fillRect(0,0,W,H);
 // 2. macchie informi sfumate, in movimento
 if(SAND_BLOBS.length){
  const M=Math.max(W,H);
  for(const b of SAND_BLOBS){
   const cx=b.x*W, cy=b.y*H;
   const puls=1+b.pulse*Math.sin(WX.t*b.ps+b.ph);
   const R=b.r*M*puls;
   const rot=WX.t*b.rot+b.ph;
   // path a poligono irregolare con bordi morbidi (curve quadratiche sui punti medi)
   const nv=b.verts.length,pts=[];
   for(let k=0;k<nv;k++){
    const ang=(k/nv)*TAU+rot,rad=R*b.verts[k];
    pts.push([cx+Math.cos(ang)*rad,cy+Math.sin(ang)*rad]);
   }
   ctx.beginPath();
   const last=pts[nv-1];
   ctx.moveTo((last[0]+pts[0][0])/2,(last[1]+pts[0][1])/2);
   for(let k=0;k<nv;k++){
    const p=pts[k],q=pts[(k+1)%nv];
    ctx.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);
   }
   ctx.closePath();
   // gradiente radiale marroncino sabbia: pieno al centro, trasparente a R
   const g=ctx.createRadialGradient(cx,cy,0,cx,cy,R);
   g.addColorStop(0,   `rgba(${SC.b[0]},${b.a.toFixed(3)})`);
   g.addColorStop(0.55,`rgba(${SC.b[1]},${(b.a*0.55).toFixed(3)})`);
   g.addColorStop(1,   `rgba(${SC.b[2]},0)`);
   ctx.fillStyle=g;
   ctx.fill();
  }
 }
 ctx.restore();
}
// tracce dei veicoli: un fillRect per segno, già orientato (coseno e seno salvati alla creazione) · opacità a 8 gradini, così cambia di rado · cingoli a tratti (le maglie)
function trkDraw(){if(!TRK.length||!TRKM)return;const VW=W/zoom,VH=H/zoom,x0=camX-30,y0=camY-30,x1=camX+VW+30,y1=camY+VH+30,m=ctx.getTransform(),k=m.a,e=m.e,f=m.f,now=TRKM.t;let al=-1;ctx.fillStyle=TRK_COL;
 for(const p of TRK){if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;const a=Math.ceil((1-(now-p.b)/TRK_T)*8)/8*TRK_A;if(a<=0)continue;if(a!==al)ctx.globalAlpha=al=a;
  ctx.setTransform(p.c*k,p.s*k,-p.s*k,p.c*k,k*p.x+e,k*p.y+f);ctx.fillRect(-p.l/2,-p.w/2,p.tr?p.l*.62:p.l,p.w)}
 ctx.setTransform(m);ctx.globalAlpha=1}
function printDraw(){if(!PRINTS.length)return;const VW=W/zoom,VH=H/zoom,x0=camX-30,y0=camY-30,x1=camX+VW+30,y1=camY+VH+30;const cs=duskOn()?'rgb(34,27,18)':'rgb(78,58,32)';   // neve: grigio azzurro scuro · sabbia: marrone scuro (più scure di prima: si vedevano poco)
 for(const p of PRINTS){if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;ctx.fillStyle=p.s?cs:'rgb(66,84,112)';ctx.globalAlpha=(p.s?.8:.75)*(1-p.t/PRINT_T);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.beginPath();
  ctx.ellipse(0,0,2.2,1.4,0,0,TAU);ctx.fill();ctx.restore()}   // stessa piccola orma per tutti (omini, mech e altre unità)
 ctx.globalAlpha=1}
function craterDraw(){
 if(!CRAT.length)return;
 cratSpr();
 const VW=W/zoom,VH=H/zoom,vr=G.fog>.02?viewRange(P)*VIEW_MARGIN:1e9;
 let lim=G.q>=2?40:G.q==1?25:15;   // tetto di crateri disegnati per qualità (come civDraw)
 for(let i=CRAT.length-1;i>=0&&lim>0;i--){const s=CRAT[i],z=s.r*2.6,hz=z/2;   // il fattore 2.6 include l'alone bruciato oltre il raggio nominale
  if(s.x+hz<camX||s.x-hz>camX+VW||s.y+hz<camY||s.y-hz>camY+VH)continue;
  const dx=s.x-P.x,dy=s.y-P.y,vrp=vr+hz;if(dx*dx+dy*dy>vrp*vrp)continue;
  lim--;
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a);ctx.globalAlpha=Math.min(1,s.al!=null?s.al:.85);ctx.drawImage(CRAT_S[s.v],-hz,-hz,z,z);ctx.restore()}}
function foamDraw(){
 if(!FOAM.length)return;
 foamSpr();
 const VW=W/zoom,VH=H/zoom,x0=camX-50,y0=camY-50,x1=camX+VW+50,y1=camY+VH+50,vr=G.fog>.02?viewRange(P)*VIEW_MARGIN:1e9,vr2=vr*vr;
 let lim=G.q>=2?20:G.q==1?14:8;
 for(let i=FOAM.length-1;i>=0&&lim>0;i--){const s=FOAM[i];
  if(s.x<x0||s.x>x1||s.y<y0||s.y>y1)continue;
  const dx=s.x-P.x,dy=s.y-P.y;if(dx*dx+dy*dy>vr2)continue;
  lim--;
  const z=s.r*2.6,al=1-s.t/(s.life||FOAM_T);
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a);ctx.globalAlpha=al;ctx.drawImage(FOAM_S[s.v],-z/2,-z/2,z,z);ctx.restore()}}
// chiamata PRIMA del velo di nebbia: dove la nebbia copre, i civili non si vedono (niente calcoli di visibilità)
function civDraw(){
 if(!CIV.n&&!CIV.spl.length)return;civSpr();
 const VW=W/zoom,VH=H/zoom,x0=camX-50,y0=camY-50,x1=camX+VW+50,y1=camY+VH+50,vr=G.fog>.02?viewRange(P)*VIEW_MARGIN:1e9,vr2=vr*vr;
 {const A=CIVS.atl,C=SPL_CELL,now=performance.now();for(const s of CIV.spl){if(s.x<x0||s.x>x1||s.y<y0||s.y>y1)continue;const z=40*s.sc*US,al=s.b?(now-s.b)/DTH_FADE/1000:1;if(al<1)ctx.globalAlpha=al;else s.b=0;ctx.drawImage(A,s.r*C,s.row*C,C,C,s.x-z/2,s.y-z/2,z,z);if(al<1)ctx.globalAlpha=1}}   // macchie e carcasse: casella già ruotata dell'atlante (splAtlas in AGart.js), un solo drawImage
 let lim=(G.q>=2?90:G.q==1?55:30)+Math.round(((CIV.nv||N_CIV_V)-N_CIV_V)*.5);   // tetto di civili disegnati, in base alla qualità (più alto dove ci sono più veicoli: civNV in AGsim.js)
 const t=CIV.t,PQ=CIV.pq,P0=CIV.p0,PF=CIV.pf,PR=CIV.pr,PH=CIV.ph,bang=pzBang();   // panico della folla (AGsim.js): stato da disegnare, inizio del panico, ritorno dal riparo
 for(let i=0;i<CIV.n&&lim>0;i++){if(CIV.d[i])continue;const x=CIV.X[i],y=CIV.Y[i];
  if(x<x0||x>x1||y<y0||y>y1)continue;const car=CIV.k[i];if(!car&&zoom<.45)continue;   // con la visuale lontana gli omini spariscono
  const dx=x-P.x,dy=y-P.y;if(dx*dx+dy*dy>vr2)continue;
  lim--;const pq=PH[i]>t?PQ[i]:0,fr=pq===1||pq===3||(CIV.mq&&CIV.ps[i])?0:((t*(pq===2?8:5)+i)|0)&1,im=car?CIVS.v[CIV.c[i]]:civPed(CIV.c[i],CIV.h[i],fr,false,i,civLook(i));   // omini a tema (tute spaziali, sub, pesci: civPed in AGart.js) · omino fermo (talpe, panico): gambe immobili · in fuga: gambe veloci
  const hb=PH[i],al=hb>t?(t>PF[i]?Math.max(0,(PR[i]-t)/((PR[i]-PF[i])||1)):1):hb>0&&t-hb<1?t-hb:1;   // panico: svanisce correndo (da CIV.pf a CIV.pr) · appena uscito dal riparo: ricompare in 1 s
  ctx.save();ctx.translate(x,y);ctx.rotate(CIV.H[i]);const cs=US*(car?VK:1)*(pq===3?.8:1);ctx.scale(cs,cs);if(al<1)ctx.globalAlpha=al;civVI(ctx,im);ctx.restore();   // a terra: un po' più piccolo
  if(pq&&!car&&t-P0[i]<1.6){const bw=7*US*CIV_SP,bh=12*US*CIV_SP;ctx.drawImage(bang,x-bw/2,y-CIV_RP*US-bh,bw,bh)}}}   // "!" sopra la testa nei primi istanti del panico (non ruota)
// punto esclamativo del panico: immagine pronta creata una volta sola
let PZ_BANG=null;
function pzBang(){if(PZ_BANG)return PZ_BANG;const c=document.createElement('canvas');c.width=14;c.height=24;const g=c.getContext('2d');
 g.fillStyle='#111';g.fillRect(3,0,8,17);g.fillRect(3,18,8,6);g.fillStyle='#ffd23f';g.fillRect(5,2,4,13);g.fillRect(5,20,4,3);return PZ_BANG=c}
