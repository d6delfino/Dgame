'use strict';
/* AIRGRUNT · AGsim.js — simulazione (nessun disegno).
   1) armi: un solo codice per giocatori e AI (proiettili, esplosioni, mischia, lanciafiamme, bruciature)
   2) AI dei nemici: percezione, allarme, reazione, caccia di gruppo, percorsi A*, tiro
   3) missioni: obiettivi, alleati, ondate, civili e regole di vittoria
   4) campagna: regista narrativo, salvataggio, briefing e debriefing */
const plist=()=>{const a=[];if(P&&P.hp>0)a.push(P);for(const k in others)if(others[k].hp>0)a.push(others[k]);return a};
let allyList=()=>[];                                   // la missione sostituisce questa funzione (convoglio, VIP)
// ===== MISSIONI (VERSUS): lati. 0 = attacco (giocatori e alleati della cooperativa), 1 = difesa (AI nemica), -1 = di nessuno (polizia, navi militari, alieni) =====
// in cooperativa e deathmatch G.vs = 0: tutti i giocatori stanno nel lato 0 e nulla cambia · unità: sec = lato 0 (torrette e wingman di un giocatore: sec come la sua squadra), altrimenti lato 1
const plById=id=>id===NET.id?P:others[id];
const pSide=q=>G.vs&&q?q.tm|0:0;
const uSide=u=>u.sec?0:u.pol||u.nav||u.aln||u.k===UK_AST?-1:1;
const eSide=e=>e.pl?pSide(e):e.k!=null?uSide(e):e.al||e.bld?0:-1;   // bld: edificio da difendere (MD.bt)
function idSide(o){if(o==null||o<0)return -1;if(o<1000)return pSide(plById(o));const u=units.find(z=>z.id===o);return u?uSide(u):-1}   // lato di chi ha sparato (id)
const pFoe=q=>!!q&&q!==P&&(G.mode==1||(G.vs&&pSide(q)!==pSide(P)));   // q è un giocatore nemico del Grunt locale (deathmatch: tutti · versus: l'altra squadra)
const vsSec=owner=>G.vs&&pSide(plById(owner))===1?0:1;                // torretta o wingman di un giocatore: sec come la sua squadra
const vsName=t=>Mi().defend?(t?'ATTACCO':'DIFESA'):(t?'DIFESA':'ATTACCO');   // nome della squadra del lato t (Difesa della base: il lato 0 difende)
const vsFired=o=>{if(o!=null&&o>=0&&o<1000){const q=plById(o);if(q&&q.inv)q.inv=0}};   // chi spara perde subito l'invulnerabilità della rinascita
const VS={l:[0,0],sp:[[],[]],capA:0,capD:0,wt:VS_WAVE,ob:[],rr:[0,0,0]};   // capD: bot della difesa a inizio partita · wt: s alla prossima ondata (anche sui client, dallo snapshot) · ob: obiettivi · rr: turni per assegnare i bot ai giocatori   // l: rinascite rimaste per squadra · sp: punti di rinascita delle due squadre · capA: unità AI dell'attacco (rinforzi fino a questo numero)
const plR=q=>q.vid>=0?VEH_T[q.vk].r:q.z?PR_AIR:PR_GRUNT;   // raggio d'impatto di un giocatore: mech a terra, in Air o a bordo di un veicolo
const eRad=(e,x,y)=>e.pl?plR(e):e.k===UK_BLIMP?blmEnR(e,x,y):e.k!=null?UT[e.k].r:e.rr||20;   // (x,y): punto da cui si guarda (il dirigibile nemico è un'ellisse grande quanto il suo modello)
const dirtyObs=new Set();                              // ostacoli danneggiati da comunicare ai client
const BURN_OBS=new Set();                              // ostacoli che stanno bruciando (evita di iterare tutti M.obs)
const BURN_DUR=4, BURN_DPS=20, BURN_TICK=.5, BURN_TICK_DMG=Math.round(BURN_DPS*BURN_TICK);   // bruciatura residua: BURN_DPS danni al secondo (20), a colpi da 10 ogni 0,5 s, per 4 s
// resti in fiamme: chi muore mentre brucia (o ucciso dalla fiamma: civili) continua a bruciare per BURN_DUR s · solo grafica e suono, nessun danno, nessun dato in rete
const BURN_REM=[],BURN_REM_MAX=40;
function burnRem(x,y,s,rate){if(BURN_REM.length>=BURN_REM_MAX)BURN_REM.shift();BURN_REM.push({x,y,s,rate,burn:BURN_DUR})}
// incendio al centro della granata nucleare: stesse fiamme, ma molto grandi e lente · solo grafica locale, nessun danno, niente rete
const NK_FIRE_T=8,NK_FIRE_RATE=14;   // durata (s; i primi 2 sono coperti dal lampo bianco) · fiamme al secondo
function nukeFire(x,y,R){BURN_REM.push({x,y,s:R,rate:NK_FIRE_RATE,burn:NK_FIRE_T,nk:1})}
function nukeFlame(r,dt){if(fxP.length>=fxCap(true)||Math.random()>=dt*r.rate)return;
 const q=Math.min(1,r.burn/3),an=Math.random()*TAU,d=Math.sqrt(Math.random())*r.s*.3*q,v=r.s/225;   // q: negli ultimi 3 s l'incendio si restringe
 fxP.push({x:r.x+Math.cos(an)*d,y:r.y+Math.sin(an)*d,vx:(Math.random()-.5)*v,vy:-Math.random()*v,
  life:1,decay:.02+Math.random()*.01,color:FL_COLS[1+(Math.random()*3|0)],size:r.s*(.2+Math.random()*.25)*(.5+.5*q),
  rise:(.8+Math.random()*1.2)*v,grow:.3*v,tg:2})}
// ===== stato di un'arma: caricatore, ricarica, cadenza =====
const newWS=(w,n)=>{const m=WEAPONS[w].mag*Math.max(1,n|0);return{a:m,cd:0,rl:0,m}};   // n = copie dell'arma nelle caselle: caricatore × copie (AI e bot: 1)
function tickWS(ws,w,dt){ws.cd-=dt;if(ws.rl>0){ws.rl-=dt;if(ws.rl<=0){ws.rl=0;ws.a=ws.m||WEAPONS[w].mag}}}   // la ricarica riempie tutto il caricatore (con le copie)
const readyWS=ws=>ws.cd<=0&&ws.rl<=0&&ws.a>0;
function spendWS(ws,w,cdMul,rlMul){const W=WEAPONS[w];ws.cd=W.cd/(cdMul||1);if(--ws.a<=0){ws.rl=Math.max(.05,W.reload*(rlMul||1));return true}return false}   // la ricarica dura sempre almeno 0,05 s: con tempo 0 il caricatore non si riempirebbe mai
// ===== danni =====
// scudo: ogni scudo carico assorbe un colpo e poi si ricarica in SHIELD_T s; il colpo dopo usa il successivo scudo carico
function absorbShield(e){if(e.sg>0)return true;     // stesso "colpo" (pallini, fiamma): già assorbito
 const i=e.shs.findIndex(t=>t<=0);if(i<0)return false;
 e.shs[i]=SHIELD_T;e.sg=SHIELD_GRACE;fxSpawn(e.x,e.y,e.k===UK_AST?'#b05cff':'#8fe3ff',14,true,40);sfxAt(SFX_LIST.hit,.7,e.x,e.y,60);return true}
let SHIP_FW=0;                                         // 1 mentre un colpo allo scafo viene girato all'unità della nave (shipObsHit)
function damage(e,d,o){
 if(e.shd&&SCP)return 0;                       // dentro lo scudo della Superarma
 if(ownWing(e,o))return 0;                     // i colpi di un giocatore non feriscono i suoi wingman
 if(e.dmgOk&&!e.dmgOk(o))return 0;             // l'entità sceglie chi può ferirla (camion della missione 12: prima del furto solo i giocatori, mai torrette e wingman)
 if(o!=null&&G.mode!=1&&Mi().aiShot&&eSide(e)===0&&idSide(o)===1)Mi().aiShot(o>=1000?units.find(z=>z.id===o):null);   // allarme (Infiltrazione): la difesa colpisce l'attacco (giocatori, alleati, torrette, wingman), anche se il colpo finisce sugli scudi · nel versus anche i giocatori della difesa
 if(G.vs&&e.pl&&e.inv>G.t)return 0;            // versus: appena rinato è invulnerabile per VS_INV s (finché non spara)
 if(e.sob&&!SHIP_FW)return 0;                 // nave da guerra: si danneggia solo colpendo lo scafo (ostacolo)
 if(G.ext&&e.pl)return 0;                      // durante l'estrazione i giocatori sono invulnerabili
 if(o!=null&&o>=1000){const a=units.find(z=>z.id===o);if(aiStat(a))d*=diffAiDmg(G.diff)}   // danno dei nemici AI ridotto dalla difficoltà (alleati, wingman e torrette dei giocatori: pieno) · prima della corazza e dei veicoli
 const isVictimAlly = !!(e.pl || e.al || e.sec || e.plWingman || e.plTurret);
 const isSelf = o != null && e.id != null && (e.id === o || (o >= 1000 && units.some(z => z.id === o && z.owner === e.id)));
 const isAllyTeam = G.vs ? o!=null&&eSide(e)>=0&&eSide(e)===idSide(o) : G.mode != 1 && isVictimAlly && o != null && (o < 1000 || units.some(z => z.id === o && (z.sec || z.owner != null)));
 if(isSelf || isAllyTeam) d *= diffFriendlyFire(G.diff);
 if(e.pl&&e.vid>=0)return vehGhost(e)?0:vehHit(e,d,o);   // a bordo di un veicolo: il colpo lo prende il mezzo, una volta sola (vedi vehRep in AGveh.js)
 if(e.shs&&e.shs.length&&absorbShield(e))return 0;           // scudo (giocatori e bot): il colpo non fa alcun danno
 const red=e.pl?(e.z?e.drA:e.drG)||0:e.ar||e.drG||0;d=Math.max(atkMin(o),d-red);e.hp-=d;e.lh=o;   // minimo 1, o 2 con Proiettili perforanti
// RIANIMAZIONE (upgrade): se l'entità morirebbe ed ha una carica, torna al 50% di vita
 if((e.pl||e.k!=null)&&e.hp<=0&&Array.isArray(e.revive)&&e.revive.length){
  const i=e.revive.findIndex(t=>t<=0);
  if(i>=0){
   e.revive[i]=REVIVE_CD;
   e.hp=Math.ceil((e.hpMax||e.mhp||100)*.5);
   fxSpawn(e.x,e.y,'#ffc400',20,true,50);sfxAt(SFX_LIST.toGrunt,.8,e.x,e.y,80);
   if(e===P)say('Rianimazione!');else if(e.k===UK_ELITE)announce('Il bersaglio d\u2019\u00e9lite si \u00e8 rianimato!');else if(e.ace==2)announce('L\u2019asso si \u00e8 rianimato!');
  }
 }
 if(e.hp<=0&&!e.pl&&!e.al&&!e.dead){e.dead=1;e.kb=o}
 else if(e.hp>0&&e.k!=null&&!e.pl&&!e.al&&(G.vs?uSide(e)!==idSide(o):!e.sec)&&o<1000)hurtReact(e,o);   // unità colpita da un giocatore
 return d}
function damageObs(o,d,by){if(o.ind||o.dead||o.shd&&(SCP||MS.sfi))return;   // shd: dentro lo scudo della Superarma (o mentre sta sparando): nessun danno
 if(o.aiS&&o.suU&&!o.suU.dead){shipObsHit(o,d,by);return}   // nave nemica: il danno va all'unità (corazza 12)
 o.hp-=d;dirtyObs.add(o.id);
 if(o.mil&&!o.suU&&by!=null&&o.hp>0&&authority())navWake(o,by);   // nave militare colpita: risponde al fuoco
 if(o.ctur&&!o.suU&&by!=null&&o.hp>0&&authority())towWake(o,by);   // torre d'angolo del castello colpita: la sua torretta si sveglia (come le navi militari)
 if(o.sb=='pol'&&authority())polWave(o);   // centrale di polizia colpita (da chiunque): ondata di poliziotti
 if(o.bar&&o.hp>0&&by!=null&&by>=0&&by<1000&&G.mode!=1&&pSide(plById(by))!==1&&authority())barWave(o);   // caserma nemica colpita da un giocatore: escono i militari dell'AI a difenderla
 if(o.hp<=0){o.dead=1;wreckFx(o);navRefresh(o);if(o.bxb)boxAdd(o.x,o.y,'bld');   // edificio con la cassa nascosta (AGgame.js)
if(o.t!=='t')civPanic(o.x,o.y,(o.r||60)+PZ_R_OBS*US,0);   // crollo (non gli alberi): panico fra i civili attorno
 if(o.sb=='pri'&&authority()&&by!=null&&by>=0&&by<1000)priBreak(o,by);   // prigione distrutta da un giocatore: prigionieri liberati
 // edificio neutro distrutto da un giocatore: -10 kill (esclusi caserme, missione, muri, speciali, edifici speciali facoltativi, alberi)
 if(by!=null&&by>=0&&by<1000&&o.t=='b'&&o.ty=='house'&&!o.bar&&!o.vipB&&!o.tg&&!o.rb&&!o.sp&&!o.sb){
  const q=by===NET.id?P:others[by];
  if(q){q.kills=(q.kills|0)-BLD_PEN;if(q===P)say('Edificio distrutto: -'+BLD_PEN+' kill')}}}}
const hurtFx=(x,y)=>{fxSpawn(x,y,'#ff5a4a',8);sfxAt(SFX_LIST.hurt,.8,x,y,60)};
// ===== proiettili =====
const dmxB=(x,W)=>x&&W.mag?Math.max(1,x/(W.mag*Math.max(1,W.pellets))):0;   // bonus "+danni per caricatore" (Proiettili perforanti) spalmato su colpi e pallini: almeno +1 a colpo o a tick
// danno minimo a colpo di chi attacca: 1 + numero di copie di Proiettili perforanti (prc). Le unità si cercano solo in deathmatch (i bot sono gli unici con upgrade)
function atkMin(o){if(o==null||o<0)return 1;const a=o===NET.id?P:o<1000?others[o]:G.mode==1?units.find(u=>u.id===o):null;return 1+((a&&a.prc)|0)}
const secId=id=>{const u=units.find(z=>z.id===id);return !!(u&&u.sec)};   // missione 8: l'unità con questo id è una guardia alleata?
// l'unità u è un wingman del giocatore con id o? I colpi di un giocatore (armi, esplosioni, fiamme, melee) ignorano sempre i suoi wingman · owner manca solo sui client, per gli alleati arrivati con uno snapshot: lì vale il colore
const ownWing=(u,o)=>!!u&&o!=null&&(u.k===UK_TUR?turIn(u,o):!!u.plWingman&&(u.owner!=null?u.owner===o:o>=0&&o<1000&&u.ci===wingCi(o)));   // torretta: la ignorano i colpi di chi è dentro (AGveh.js)

function mkBullet(w,x,y,a,life,o,fly,tz,sm,sq){const W=WEAPONS[w],s=W.speed*(sm||1),su=o>=1000?(sq&&sq.id===o?sq:units.find(z=>z.id===o)):null,dmo=G.mode==1&&su&&su.owner!=null;   // dmo: torretta o wingman di un giocatore in deathmatch · sq: tiratore già noto (fireWeapon): niente ricerca nella lista delle unità a ogni pallino
 return{x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,l0:life,w,o,fly:fly?1:0,tz,sm:sm||1,dmg:W.dmg,ex:W.ex||0,pierce:W.pierce||0,sec:su&&su.sec&&!dmo?1:0,ow:dmo?su.owner:-1,bd:su&&su.bdf||0,s1:G.vs&&su&&uSide(su)===1?1:0,nw:1}}   // ow: proprietario (deathmatch) · i suoi colpi non toccano lui né le sue unità   // sec: i colpi delle guardie non fanno danno a giocatori, VIP e altre guardie
// distanza dal centro del giocatore a cui nasce il colpo: la fine della canna disegnata;
// se un ostacolo sta fra il centro e la canna (mech appoggiato al muro), il colpo nasce sulla superficie dell'ostacolo
function muzzleOff(e,a){const off=gruntMuzzle(e);if(e.z&&!M.hi)return off;   // in Air i colpi volano sopra gli ostacoli
 const cx=Math.cos(a),cy=Math.sin(a),o=losBlocker(e.x,e.y,e.x+cx*off,e.y+cy*off);
 return o?Math.min(off,rayO(o,e.x,e.y,cx,cy)+.5):off}
function addBullet(b,emit){bullets.push(b);if(G.vs)vsFired(b.o);if(emit&&NET.on)NET.sq.push(b);if(b.o>=0&&b.o<1000&&authority())aiHear(b.o,b.w,b.x,b.y)}   // colpo di un giocatore: i nemici vicini lo sentono (aiHear, solo host)
// spara un colpo (tutti i pallini) da un tiratore: stessa funzione per giocatori e AI
// (l'allarme dell'Infiltrazione non parte più dallo sparo ma dal colpo che arriva: vedi damage)
// DISLIVELLI: il terreno ferma i colpi al bordo, dove finisce la visuale. Si calcola una volta sola, quando il colpo nasce: la sua corsa finisce lì (la durata viaggia già in rete).
// Passano: perforanti, missili guidati, colpi sparati in volo o contro chi vola, granate ed Esplosivo (non nascono qui: arrivano dall'alto). I razzi esplodono sul bordo.
// Colpo di un giocatore a terra (tz -1: colpisce terra e aria) con un bersaglio volante in mira oltre il bordo: prosegue, ma dal bordo in poi (b.tl) colpisce solo chi vola
function flyAhead(e,c,s,g,L){const f=(x,y,r)=>{const dx=x-e.x,dy=y-e.y,p=dx*c+dy*s;return p>g&&p<L+120&&Math.abs(dx*s-dy*c)<r+30+p*.12};   // vicino alla linea di tiro (con il margine per l'anticipo)
 for(const u of units)if(u.z&&!u.dead&&!u.sec&&!ownWing(u,e.id)&&f(u.x,u.y,u.k===UK_BLIMP?80:UT[u.k].r))return true;
 if(G.mode==1||G.vs)for(const q of plist())if(q.z&&q.id!==e.id&&f(q.x,q.y,plR(q)))return true;
 return false}
function lvlStop(b,e,s,dEnd,off,thru){if(b.fly||b.tz===1||b.pierce||WEAPONS[b.w].hom||thru)return;
 const c=Math.cos(s),n=Math.sin(s),g=lvlCut(e.x,e.y,c,n,dEnd);if(g>=dEnd)return;
 const v=Math.hypot(b.vx,b.vy)||1;
 if(b.tz===-1&&b.o<1000&&flyAhead(e,c,n,g,dEnd)){b.tl=b.life-Math.max(0,g-off)/v;return}
 if(g<off){b.x=e.x+c*g;b.y=e.y+n*g}   // canna lunga oltre il bordo (carro): il colpo si ferma sul bordo, non nasce al di là
 b.life=b.l0=Math.max(.005,(g-off)/v)}
function fireWeapon(e,w,aim,dEnd,tz,off,sm,thru){const W=WEAPONS[w],out=[],life=Math.max(.02,(dEnd-off)/(W.speed*(sm||1))),fly=e.z?1:0,cx=Math.cos(aim),cy=Math.sin(aim),bx=dmxB(e.dmx,W),spr=W.spread*(e.id>=1000&&(!e.sec||aiStat(e))?diffAiSpread(G.diff):1);   // nemici AI: spread più largo alle difficoltà basse
 for(let i=0;i<W.pellets;i++){const s=aim+(Math.random()-.5)*spr;
  const b=mkBullet(w,e.x+cx*off,e.y+cy*off,s,life,e.id,fly,tz,sm,e);b.dmg+=bx;
  if(e.prc&&e.prc>b.pierce)b.pierce=e.prc;   // "proiettili perforanti" del giocatore e dei bot del deathmatch
  lvlStop(b,e,s,dEnd,off,thru);
  out.push(b)}
 return out}
function slashBlocks(x,y,o,tz,ext){   // ext: raggio extra = lama di chi attacca (per parare un altro fendente)
 for(const sl of slashes){if(sl.id===o)continue;const q=sl.q||(sl.q=sl.id===NET.id?P:others[sl.id]||(sl.id>=1000?units.find(v=>v.id===sl.id):null));if(!q||(tz>=0&&tz!==(q.z?1:0)))continue;   // sl.q: proprietario in cache (giocatore o unità)
  const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);if(d>MELEE_R*(sl.sc||1)+(ext||0))continue;if(d>10&&Math.abs(ad(Math.atan2(dy,dx),sl.a))>slArc(sl))continue;
  if(o>=1000&&sl.id<1000&&ownWing(units.find(v=>v.id===o),sl.id))continue;   // il melee di un giocatore non ferma i colpi dei suoi wingman
  return sl}
 return null}
// arco del fendente: ridotto con la Plasmablade (sl.pb)
const slArc=sl=>sl&&sl.pb?MELEE_ARC*PLASMA_ARC:MELEE_ARC;
// Plasmablade: il fendente che para un colpo restituisce l'energia consumata (una volta per fendente)
// net = l'host avvisa il client proprietario (parate di fendenti, decise solo dall'host)
function plasmaRefund(sl,net){if(!sl||!sl.pb||sl.rf)return;
 if(sl.id===NET.id){sl.rf=1;P.dc=Math.max(0,P.dc-DASH_CD*MELEE_COST);fxSpawn(P.x,P.y,COLS[P.ci||0][0],6,false,20)}
 else if(net&&NET.host&&sl.id<1000&&NET.conns[sl.id]){sl.rf=1;send(NET.conns[sl.id],{t:'prf'})}}
// Missili guidati: bersaglio dall'id (unità ≥1000, altrimenti giocatore)
const homFind=id=>id==null||id<0?null:id>=1000?units.find(u=>u.id===id)||null:id===NET.id?P:others[id]||null;
// curva il missile verso il bersaglio (virata limitata); bersaglio morto o sparito: prosegue dritto. Vicino al bersaglio: spoletta di prossimità
function homSteer(b,dt){let t=b.tq;if(t===undefined)t=b.tq=homFind(b.tg);
 if(!t||t.dead||!(t.hp>0)){b.tg=-1;b.tq=null;return}
 if(b.f0===undefined)b.f0=b.fly;b.fly=t.z?1:b.f0;   // bersaglio in volo: il missile sale e passa sopra gli ostacoli (anche se sparato da terra); torna come partito se il bersaglio atterra
 const W=WEAPONS[b.w],dx=t.x-b.x,dy=t.y-b.y;
 if(Math.hypot(dx,dy)<eRad(t,b.x,b.y)+6){b.life=0;return}   // esplode al passo successivo (vedi life<=0)
 const sp=Math.hypot(b.vx,b.vy),h=Math.atan2(b.vy,b.vx),nh=h+clamp(ad(Math.atan2(dy,dx),h),-W.turn*dt,W.turn*dt);
 b.vx=Math.cos(nh)*sp;b.vy=Math.sin(nh)*sp}
// ===== missili guidati abbattibili: un colpo nemico che li tocca li distrugge in volo (senza esplosione né danni) =====
// Nessun dato in rete: ogni client simula già tutti i proiettili e decide da sé, come per i colpi fermati da ostacoli e unità; i danni restano dell'host.
// Costo: solo se in volo c'è almeno un missile guidato (lista HM, di solito vuota), un controllo di distanza per colpo e per missile.
// gittata in più delle armi di un giocatore (upgrade Radar eyes): p.radar = secondi di Radar sommati (rad per copia), quindi copie = p.radar/rad · vale per il giocatore locale e, sull'host, per i client (q.radar arriva con hello/ldt)
const UP_RAD=UPGRADES.find(u=>u.id=='radar'),plRng=p=>1+(UP_RAD.rng-1)*((p&&p.radar)||0)/UP_RAD.rad;
const MSL_R=8,MSL_R2=MSL_R*MSL_R,HM=[];
const mslSide=b=>G.mode==1?(b.ow>=0?b.ow:b.o):G.vs?(b.o<1000?pSide(plById(b.o)):b.sec?0:1):(b.o<1000||b.sec?0:1);   // versus: la squadra di chi ha sparato   // cooperativa: giocatori e alleati contro AI · deathmatch: ognuno per sé (torrette e wingman col loro proprietario)
const mslFoe=(a,b)=>a.o!==b.o&&mslSide(a)!==mslSide(b);
function mslPop(m){m.dead=1;m.ex=0;m.bx=1;fxBoom(m.x,m.y,'unit',16);fxSpawn(m.x,m.y,'#ffd23f',6,false,20);sfxAt(SFX_LIST.hit,.9,m.x,m.y,40)}   // ex=0: non esplode più, nessun danno ad area
// distanza minima fra il missile e il TRATTO percorso dal colpo in questo passo (moto relativo: si muove anche il missile): niente colpi "saltati" anche con un raggio piccolo
function mslShot(b,sd){for(const m of HM){if(m===b||m.dead||!mslFoe(b,m))continue;
  const px=b.x-m.x,py=b.y-m.y,dx=(b.vx-m.vx)*sd,dy=(b.vy-m.vy)*sd,ax=px-dx,ay=py-dy,dd=dx*dx+dy*dy,t=dd>0?clamp(-(ax*dx+ay*dy)/dd,0,1):1,qx=ax+dx*t,qy=ay+dy*t;
  if(qx*qx+qy*qy<MSL_R2)return m}return null}
// ===== griglia delle unità (celle da UGC px): ricostruita una volta per fotogramma, niente allocazioni =====
// serve ai colpi (prima: ogni colpo, a ogni passo, provava tutte le unità) e alla separazione fra unità (prima: ogni unità contro tutte)
const UGC=128,UGW=Math.ceil(WW/UGC),UGH=Math.ceil(WH/UGC),UG={h:new Int32Array(UGW*UGH),n:new Int32Array(512),a:null},UG_R=Math.max(...UT.map(t=>t.r));   // UG_R: raggio d'impatto più grande fra le unità
function ugBuild(){const L=units,n=L.length,H=UG.h;if(UG.n.length<n)UG.n=new Int32Array(n*2);const N=UG.n;H.fill(-1);UG.a=L;
 UGB.length=0;for(let i=0;i<n;i++){const u=L[i],c=clamp(u.y/UGC|0,0,UGH-1)*UGW+clamp(u.x/UGC|0,0,UGW-1);N[i]=H[c];H[c]=i;if(u.k===UK_BLIMP)UGB.push(u)}}
const UGB=[];   // dirigibili nemici: grandi quanto il loro modello, si controllano a parte (pochi) invece di allargare la griglia per tutti
// colpo contro le unità vicine (stesse regole di prima): true = il proiettile si ferma
function bHitUnits(b,A){const L=UG.a,H=UG.h,N=UG.n,
 x0=clamp((b.x-UG_R)/UGC|0,0,UGW-1),x1=clamp((b.x+UG_R)/UGC|0,0,UGW-1),y0=clamp((b.y-UG_R)/UGC|0,0,UGH-1),y1=clamp((b.y+UG_R)/UGC|0,0,UGH-1);
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let i=H[cy*UGW+cx];i>=0;i=N[i]){const u=L[i];
  if(u.k===UK_BLIMP||u.id===b.o||(b.sec&&u.sec)||(b.s1&&uSide(u)===1)||(b.bd&&u.bdf===b.bd)||(b.ow>=0&&u.owner===b.ow)||(b.tz>=0&&b.tz!==u.z)||u.sob||ownWing(u,b.o))continue;
  const r=UT[u.k].r,dx=b.x-u.x,dy=b.y-u.y;if(dx>=r||dx<=-r||dy>=r||dy<=-r||dx*dx+dy*dy>=r*r)continue;
  if(hitE(b,u,A,'u'))return true}
 for(const u of UGB){if(u.dead||u.id===b.o||(b.sec&&u.sec)||(b.s1&&uSide(u)===1)||(b.ow>=0&&u.owner===b.ow)||(b.tz>=0&&b.tz!==u.z))continue;   // dirigibili nemici: ellisse del modello
  const dx=b.x-u.x,dy=b.y-u.y;if(dx>140||dx<-140||dy>140||dy<-140)continue;const r=blmEnR(u,b.x,b.y);if(dx*dx+dy*dy>=r*r)continue;
  if(hitE(b,u,A,'u'))return true}
 return false}
function bulletsStep(dt,A){
 const pl=plist(),al=allyList(),bd=dt*(SLOW.t>0?SLOW_W:1);                         // slow motion: tutti i proiettili in volo al 25%, anche quelli di chi l'ha attivato
 ugBuild();
 HM.length=0;for(const b of bullets)if(WEAPONS[b.w].hom&&!b.dead)HM.push(b);   // missili guidati in volo in questo fotogramma
 for(const b of bullets){
  if(b.tg>=0)homSteer(b,bd);   // missili guidati: una correzione di rotta per fotogramma
  const ns=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)*bd/14)),sd=bd/ns;           // colpi veloci: più passi per fotogramma
  for(let sp=0;sp<ns&&!b.dead;sp++){
   if(b.nw){b.nw=0;if(A&&CIV.n)civShot(b.x,b.y)}else{const q=b.ex?sd:Math.min(sd,Math.max(b.life,0));b.x+=b.vx*q;b.y+=b.vy*q;b.life-=sd}   // q: l'ultimo passo finisce esattamente a fine corsa (esplosivi: come prima) · appena nato: il primo controllo collisioni avviene nel punto di partenza, prima di muoversi
   if(b.tl!=null&&b.life<=b.tl)b.tz=1;   // oltre il bordo di un dislivello: da qui colpisce solo chi vola (lvlStop)
   if(SCP&&shIn(b.x,b.y,0)){b.dead=1;saHit(b.x,b.y,b.dmg);break}   // scudo della Superarma: ferma ogni colpo (razzi e granate esplodono sulla sua superficie)
   if(b.ex&&b.o!==ART_O)smokeFx(b.x,b.y,b.vx,b.vy);   // i colpi fermi del bombardamento (campagna) non fumano

   // ===== ESPLOSIVO a innesco (fuse>0): vola fino al punto target, si ferma, poi esplode =====
   // Condizioni di esplosione:
   //   • fuse <= 0                      (scaduti gli EXPL_FUSE secondi di sicurezza)
   //   • detect >= EXPL_DET             (un nemico è rimasto nel raggio per EXPL_DET s continui)
   //   • uscita dalla mappa             (fuori WW/WH)
   // Non fa danno al contatto: tutto il danno arriva dall'esplosione finale.
   if(b.fuse){
    if(b.life<=0){b.life=0;b.vx=0;b.vy=0}   // arrivato: si ferma in attesa
    b.fuse-=sd;
    // "nemico nel raggio": esclude il tiratore. Raggio = ex + raggio dell'unità.
    let near=false;
    for(const u of units){if(u.dead||u.id===b.o||ownWing(u,b.o))continue;const r=eRad(u,b.x,b.y)+b.ex;if((u.x-b.x)**2+(u.y-b.y)**2<r*r){near=true;break}}
    if(!near)for(const q of pl){if(q.id===b.o)continue;const r=plR(q)+b.ex;if((q.x-b.x)**2+(q.y-b.y)**2<r*r){near=true;break}}
    if(near)b.detect=(b.detect||0)+sd;else b.detect=0;
    if((b.detect>=EXPL_DET&&b.o<1000)||b.fuse<=0||b.x<0||b.y<0||b.x>WW||b.y>WH){b.dead=1;break}
    continue;                                // salta collisioni e resto del ciclo
   }

   const end=b.life<=0;   // fine corsa: un colpo diretto controlla ancora che cosa c'è nel punto d'arrivo e si spegne in fondo al ciclo · esplosivi e colpi fuori mappa: subito
   if(b.x<0||b.y<0||b.x>WW||b.y>WH){b.dead=1;break}
   if(end&&b.ex){b.dead=1;groundFx(b);break}
   {const bs=slashBlocks(b.x,b.y,b.o,b.tz);if(bs){plasmaRefund(bs,false);b.dead=1;impact(b.x,b.y,'#e6f6ff');if(G.tut)tutParry(bs,b);break}}   // tutorial: conta le parate (AGtut.js)   // i proiettili sono simulati da tutti: rimborso solo locale
   if(HM.length){const m=mslShot(b,sd);if(m){mslPop(m);if(WEAPONS[b.w].hom)mslPop(b);else if(!b.pierce){b.dead=1;break}}if(b.dead)break}   // colpo su un missile guidato nemico: il missile salta in aria (il cannone perforante prosegue, il razzo esplode dove si trova)
   const lo=!b.fly&&b.tz!==1;   // colpo basso: lo ferma ogni ostacolo; colpo in volo: solo quelli alti degli interni
   if(lo||M.hi)for(const o of qobs(b.x,b.y,8,_bq)){if(!lo&&!o.hi)continue;if(o.su===b.o||!bHit(o,b.x,b.y))continue;   // i colpi di una nave non urtano il suo scafo
    if(b.pierce){b.hz=b.hz||new Set();if(b.hz.has(o.id))continue;b.hz.add(o.id)}
    if(A&&!b.ex)damageObs(o,b.dmg,b.o);impact(b.x,b.y);if(!b.pierce){b.dead=1;break}}
   if(b.dead)break;
   bHitUnits(b,A);   // solo le unità delle celle vicine (griglia UG)
   if(b.dead)break;
   for(const q of pl)if(!(b.sec&&!pSide(q))&&!(b.s1&&pSide(q)===1)&&q.id!==b.o&&q.id!==b.ow&&(b.tz<0||b.tz===(q.z?1:0))&&Math.hypot(b.x-q.x,b.y-q.y)<plR(q)&&!(q.vid>=0&&(vehGhost(q)||vehSame(b.o,q)))&&hitE(b,q,A,'p'))break;   // a bordo: un solo bersaglio per mezzo, e chi è a bordo non colpisce il proprio mezzo
   if(b.dead)break;
   if(!b.sec)for(const q of al)if(q.hp>0&&(b.tz<0||b.tz===0)&&(Math.hypot(b.x-q.x,b.y-q.y)<q.rr||(A&&q.boss&&b.o>0&&b.o<1000&&bossLag(b,q)))&&hitE(b,q,A,'a'))break;   // bossLag: colpi dei client contro il capo delle talpe in movimento
   if(b.dead)break;
   if(A&&SC.L.length&&b.o>=0&&b.o<1000&&scHitB(b)&&!b.pierce){b.dead=1;break}   // attori delle scenette (AGveh.js): i colpi dei giocatori li eliminano
   if(lo&&DEC.n&&!b.ex)decHitB(b,A);   // decorazioni dello sfondo (AGbake.js): si danneggiano ma non fermano il colpo
   if(A&&CIV.n&&(b.tz<0||b.tz===0)&&!WEAPONS[b.w].hom&&civHitB(b)){if(!b.pierce)b.dead=1}   // i missili guidati passano sopra i civili   // il cannone (pierce) li attraversa e ne uccide più d'uno
   if(b.dead)break;
   if(BLM.n&&(b.tz<0||b.tz===1)&&blmHitB(b,A)){if(!b.pierce)b.dead=1;if(b.dead)break}   // dirigibili civili: fermano i colpi su tutti i client, il danno lo conta l'host
   if(A&&SKY.n&&(b.tz<0||b.tz===1)&&!WEAPONS[b.w].hom&&skyHitB(b)){if(!b.pierce)b.dead=1}   // macchine civili volanti: strato aereo (in fondo ad AGveh.js)
   if(end&&!b.dead){b.dead=1;groundFx(b);if(A&&b.fly&&b.o<1000)landHit(b)}}}   // fine corsa senza aver colpito nessuno: cade a terra
 for(const b of bullets)if(b.dead&&b.ex&&!b.bx){b.bx=1;const art=b.o===ART_O;explode(b.x,b.y,b.ex,b.dmg,art?-1:b.tz,b.o,A,!art&&(b.fly||b.tl!=null)&&b.tz===1&&b.life>0,b.w)}   // a mezz'aria (niente cratere) solo il razzo contro lo strato aereo che non è caduto a terra: i razzi di dirigibili, navi, jet e giocatori in volo contro bersagli a terra lasciano il cratere   // il razzo finito esplode dove si ferma · bombardamento (campagna): colpisce tutti gli strati e lascia il cratere
 bullets=bullets.filter(b=>!b.dead)}
const _bq=[];
// il client vede il capo delle talpe dov'era circa BOSS_LAG s fa: per i suoi colpi l'host accetta tutto il tratto percorso in quel tempo (altrimenti sul client il colpo va a segno e sull'host no)
const BOSS_LAG=.3;
function bossLag(b,q){const dx=-(q.vx||0)*BOSS_LAG,dy=-(q.vy||0)*BOSS_LAG,l=dx*dx+dy*dy;if(l<1||l>900)return false;
 const u=clamp(((b.x-q.x)*dx+(b.y-q.y)*dy)/l,0,1);return Math.hypot(b.x-q.x-dx*u,b.y-q.y-dy*u)<q.rr}
// colpo sparato in Air che non ha colpito nessuno: a fine corsa cade a terra e danneggia l'ostacolo che si trova in quel punto
function landHit(b){if(DEC.n)decHitB(b,true);for(const o of qobs(b.x,b.y,8,_bq))if(bHit(o,b.x,b.y)){damageObs(o,b.dmg,b.o);impact(b.x,b.y,'#ffe14d');break}}
function hitE(b,e,A,kind){ // colpo diretto su un'entità; restituisce true se il proiettile si ferma
 if(b.pierce){b.hz=b.hz||new Set();const k=kind+e.id;if(b.hz.has(k))return false;b.hz.add(k)}
 if(A&&!b.ex)damage(e,b.dmg,b.o);
 if(kind=='u')impact(b.x,b.y);else hurtFx(b.x,b.y);
 if(!b.pierce){b.dead=1;return true}return false}
function groundFx(b){const n=2+Math.round(b.dmg/8),hv=b.dmg>=20;fxImpact(b.x,b.y,n,hv);fxImpact(b.x,b.y,Math.ceil(n/2),hv,FXS*.7)}
// ===== esplosione ad area: danno al centro dmg, scende fino a EX_MIN*dmg al bordo; colpisce chiunque, anche chi l'ha sparata =====
function explode(x,y,r,dmg,tz,o,A,fly,weapon){
 fxBoom(x,y,'unit',r*.9);fxSparks(x,y,40,8);ringAdd(x,y,r,'boom');   // palla di fuoco grande quasi quanto il raggio reale (prima r×0,6)
   // anello d'urto fino al raggio reale dell'esplosione
 if(HM.length&&o!=null){const fo={o,ow:-1,sec:o>=1000&&secId(o)?1:0};for(const m of HM)if(!m.dead&&mslFoe(fo,m)&&(m.x-x)**2+(m.y-y)**2<r*r)mslPop(m)}   // esplosioni nemiche: abbattono i missili guidati nel raggio (non quelli della stessa salva)
 sfxAt((weapon!=null&&WEAPONS[weapon]&&WEAPONS[weapon].exSfx)||SFX_LIST.boom,.8,x,y,50);   // suono dell'esplosione: proprio dell'arma (Lanciarazzi, Esplosivo), altrimenti sfx-explosion.mp3
 // armi con area di esplosione (lanciarazzi): cratere bruciato permanente a terra
 // - !fly  → esclude i razzi sparati in Air (esplosione a mezz'aria)
 // - weapon!=null && WEAPONS[weapon].ex>0 → esclude il kamikaze e altre esplosioni non-arma
 // - in acqua: niente cratere scuro, ma schiuma bianca che sfuma in 2 s (vedi FOAM più sotto)
 if(!fly&&weapon!=null&&WEAPONS[weapon].ex>0){if(inWater(x,y,0))foamAdd(x,y,r);else craterAdd(x,y,r);}
 if(!A)return;
 if(SC.L.length&&o!=null&&o>=0&&o<1000)scArea(x,y,r);   // scenette: l'esplosione di un giocatore elimina gli attori nel raggio
 const WX=weapon!=null?WEAPONS[weapon]:null,em=WX&&WX.exMin!=null?WX.exMin:EX_MIN,ei=WX&&WX.exIn,   // em: frazione del danno nella fascia esterna (o al bordo) · ei: raggio del danno pieno (armi a fasce)
  lo=Math.round(dmg*em),
  val=ei?d=>d<=ei?dmg:lo:d=>Math.round(dmg*(1-(1-em)*clamp(d/r,0,1)));   // a fasce: due valori fissi · altrimenti: calo lineare fino al bordo
 const sb=Mi().defend&&o>=1000&&secId(o);   // esplosione di una guardia alleata: non colpisce giocatori, VIP né altre guardie
 const hit=e=>{if(weapon!=null&&o>=1000&&e.id===o)return;if(sb&&(e.pl||e.al||e.sec))return;   // le unità AI (id ≥ 1000) non si feriscono con le proprie esplosioni (razzi, missili anche guidati, granate del carro); il giocatore sì
  if(e.pl&&e.vid>=0&&(e.id===o||vehSame(o,e)||vehGhost(e)))return;              // anche i veicoli dei giocatori (granate del carro, missili del jet e del Colosso, colpi dei passeggeri) · un danno sola per mezzo
  const d=Math.hypot(e.x-x,e.y-y)-eRad(e,x,y);if(d<r){damage(e,val(Math.max(0,d)),o);if(e.pl||e.al)hurtFx(e.x,e.y)}};
 for(const u of units)if(tz<0||tz===u.z)hit(u);
 for(const q of plist())if(tz<0||tz===(q.z?1:0))hit(q);
 for(const q of allyList())if(q.hp>0)hit(q);
 if(tz<=0){civPanic(x,y,r+PZ_R_EX*US,0);civArea(x,y,r,o)}   // prima il panico (raggio grande), poi i civili uccisi
 if(tz<=0&&!fly)decArea(x,y,r,dmg);   // decorazioni dello sfondo (AGbake.js)
 if(tz!==0)skyArea(x,y,r,o);
 if(tz!==0&&A)blmArea(x,y,r,o,dmg);   // dirigibili civili   // macchine civili volanti (strato aereo)
 if(fly&&!M.hi)return;
 for(const ob of qobs(x,y,r+150,_bq)){if(ob.su===o||fly&&!ob.hi)continue;const l=toLocal(ob,x,y),d=ob.t=='t'?Math.hypot(x-ob.x,y-ob.y)-ob.r:bsd(ob,l[0],l[1]);if(d<r)damageObs(ob,val(Math.max(0,d)),o)}}
// ===== mischia: fendente nell'arco davanti; danneggia unità, giocatori e (a terra) ostacoli =====
function meleeHit(x,y,a,z,o,dry,H,sc,arc){if(!dry&&G.vs)vsFired(o);   // H: oggetti già colpiti; sc: scala del fendente (1=Air, MECH_SCALE=Grunt); arc: semi-arco (Plasmablade più stretto)
 if(sc==null)sc=1;if(arc==null)arc=MELEE_ARC;
 {const bs=slashBlocks(x,y,o,-1,MELEE_R*sc);if(bs){if(!dry)plasmaRefund(bs,true);impact(x,y,'#e6f6ff');return}}   // parato: chi attacca è davanti a un altro fendente in corso
 const q0=o===NET.id?P:others[o],VT=q0&&q0.vid>=0&&!q0.pas?VEH_T[q0.vk]:null,mm=VT&&VT.mel?MELEE_DMG*VT.mel:MELEE_DMG*((q0&&q0.mlm)||1);   // danno INVARIATO (non scala col mech) · pala dell'escavatore: triplo, senza Plasmablade
 const R0=MELEE_R*sc;                                                // raggio scala col mech Grunt ridotto
 const once=k=>!H||(!H.has(k)&&(H.add(k),true));
 const inArc=(tx,ty,er)=>{const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);return d<=R0+er&&(d<=er+6||Math.abs(ad(Math.atan2(dy,dx),a))<=arc)};
 for(const u of units)if(u.id!==o&&!ownWing(u,o)&&inArc(u.x,u.y,eRad(u,x,y))&&once('u'+u.id)){if(!dry)damage(u,mm,o);impact(u.x,u.y,'#e6f6ff')}
 for(const q of plist())if(q.id!==o&&!vehGhost(q)&&!vehSame(o,q)&&inArc(q.x,q.y,plR(q))&&once('p'+q.id)){if(!dry)damage(q,mm,o);hurtFx(q.x,q.y)}   // vehSame: la lama non colpisce chi è sulla stessa moto
 for(const q of allyList())if(q.hp>0&&inArc(q.x,q.y,q.rr)&&once('a'+q.id)){if(!dry)damage(q,mm,o)}
 if(!dry)civCone(inArc,o);
 if(!dry&&o!=null&&o>=0&&o<1000&&SC.L.length)scHitAt(inArc);   // scenette
 if(z)return;
 if(!dry)decCone(inArc,x,y,R0,mm,once);   // decorazioni dello sfondo (AGbake.js)
 for(const ob of qobs(x,y,R0+100,_bq)){const n=nearestPt(ob,x,y),d=Math.hypot(n[0]-x,n[1]-y);if(d>R0)continue;if(d>8&&Math.abs(ad(Math.atan2(n[1]-y,n[0]-x),a))>arc)continue;
  if(!once('o'+ob.id))continue;if(!dry)damageObs(ob,mm,o);impact(n[0],n[1],'#e6f6ff')}}
// ===== lanciafiamme: ogni tick danneggia ciò che sta nel cono; a terra gli ostacoli fermano il fuoco =====
function flameBlocked(x,y,tx,ty,d){const ux=(tx-x)/d,uy=(ty-y)/d;for(const o of qobs((x+tx)/2,(y+ty)/2,d/2+130,_bq))if(rayO(o,x,y,ux,uy)<d-10)return true;return false}
function flameHit(x,y,a,z,w,o,dry){if(!dry&&G.vs)vsFired(o);if(!dry&&o>=0&&o<1000&&authority())aiHear(o,W_FLM,x,y);const Rg=w.range,C=w.arc,coned=(tx,ty,er,air)=>{const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);return d<=Rg+er&&(d<=er+4||Math.abs(ad(Math.atan2(dy,dx),a))<=C+Math.asin(Math.min(1,er/d)))&&(z||air||!lvlBlocker(x,y,tx,ty))};   // air: bersaglio in volo · a terra il dislivello ferma la fiamma
 for(const u of units){if(u.id===o||ownWing(u,o))continue;const er=eRad(u,x,y);if(!coned(u.x,u.y,er,u.z))continue;if(!z&&!u.z?flameBlocked(x,y,u.x,u.y,Math.hypot(u.x-x,u.y-y)||1):M.hi&&xHiBlock(x,y,u.x,u.y))continue;if(!dry)damage(u,w.dmg,o);if(!u.burn||u.burn<=0)igniteFx(u.x,u.y,er);u.burn=BURN_DUR;u.burnBy=o;fxFire(u.x,u.y,16,2)}
 for(const q of plist())if(q.id!==o&&!(q.vid>=0&&(vehGhost(q)||vehSame(o,q)))&&coned(q.x,q.y,plR(q),q.z)){if(!dry)damage(q,w.dmg,o);if(!q.burn||q.burn<=0)igniteFx(q.x,q.y,plR(q));q.burn=BURN_DUR;q.burnBy=o;fxFire(q.x,q.y,16,2)}
 for(const q of allyList())if(q.hp>0&&coned(q.x,q.y,q.rr)){if(!dry)damage(q,w.dmg,o);if(!q.burn||q.burn<=0)igniteFx(q.x,q.y,q.rr);q.burn=BURN_DUR;q.burnBy=o}
 if(!dry){civShot(x,y);civCone(coned,o,1);if(o!=null&&o>=0&&o<1000&&SC.L.length)scHitAt(coned)}   // 1 = fiamma: i civili uccisi restano in fiamme · solo chi simula (come la mischia): il client li riceve con 'cv'
 if(z)return;
 if(!dry)decCone(coned,x,y,Rg,w.dmg);   // decorazioni dello sfondo (AGbake.js)
 for(const ob of qobs(x,y,Rg+120,_bq)){const n=nearestPt(ob,x,y),d=Math.hypot(n[0]-x,n[1]-y);if(d>Rg)continue;if(d>8&&Math.abs(ad(Math.atan2(n[1]-y,n[0]-x),a))>C)continue;if(lvlBlocker(x,y,n[0],n[1]))continue;if(!dry)damageObs(ob,w.dmg,o);if(!ob.dead){if(!ob.burn)igniteFx(n[0],n[1],Math.min(ob.r,40));ob.burn=BURN_DUR;ob.burnBy=o;BURN_OBS.add(ob)};fxFire(n[0],n[1],16,1)}}

// ===== bruciatura: chi è stato colpito dal lanciafiamme emette fiamme residue per 2 s =====
// - le entità sono già state marcate in flameHit(); qui si decrementa e si spawnano particelle piccole e rade
// - fxP.length < fxCap(false) evita di saturare il cap quando molte entità bruciano insieme
// ===== bruciatura: chi è colpito dal lanciafiamme emette fiamme residue per 2 s e subisce danno residuo =====
// - il danno (BURN_DPS) è applicato SOLO dall'host (authority()), accumulato ogni BURN_TICK secondi
//   per non tritare damage() con sub-1 (Math.max(1, d-red) renderebbe 1 danno per frame = 60 dmg/s!)
// - l'effetto visivo gira su ogni client, indipendente dall'autorità

// burst iniziale: emette subito alcune particelle di fiamma quando un bersaglio prende fuoco
// (elimina il "ritardo" dell'emissione probabilistica del burnTick)
function igniteFx(x,y,size){if(fxP.length>=fxCap(true))return;
 const n=4+((Math.random()*3)|0);
 for(let i=0;i<n;i++){
  const an=Math.random()*TAU,sp=1.8+Math.random()*2.4;
  fxP.push({x:x+(Math.random()-.5)*size*.4,y:y+(Math.random()-.5)*size*.4,
   vx:Math.cos(an)*sp,vy:Math.sin(an)*sp-1.5,
   life:1,decay:.05+Math.random()*.03,
   color:FL_COLS[1+(Math.random()*3|0)],size:95*(Math.random()*.25+.15),
   rise:.3+Math.random()*.6,grow:.2+Math.random()*.3,tg:2})}}

const FLB={k:1};   // quota di emissione delle fiamme (burnTick)
// ===== URLA (sfx/AGscream.mp3) ===== solo suono, deciso da ogni dispositivo: niente rete · k: 0 folla in fuga, 1 chi brucia (attese separate) · true = si è sentito
const SCRM=[0,0];
function screamAt(x,y,k){const n=performance.now();if(n<SCRM[k]||Math.hypot(x-ear.x,y-ear.y)>SFX_R)return false;
 const g=SCREAM_GAP[k];SCRM[k]=n+(g[0]+Math.random()*(g[1]-g[0]))*1000;sfxAt(SFX_LIST.scream,SCREAM_VOL[k],x,y,0);return true}
const screams=u=>u.k>=UK_HUM||VEH_HUM.has(u.k)&&!u.sec;   // unità che urlano se bruciano: omini (di chiunque) e mech umanoidi nemici
const civScream=i=>!CIV.k[i]&&!(typeof xPedK==='function'&&xPedK(i)<0);   // civili che urlano: a piedi, non i mezzi né i pesci
function burnTick(dt){
 const A=authority();
 // applica danno accumulato; ritorna true se l'entità è ancora bruciante
 const hurt=(e,ob)=>{if(e.burn<=0)return false;e.burnAcc=(e.burnAcc||0)+dt;
  if(e.burnAcc>=BURN_TICK){e.burnAcc-=BURN_TICK;if(e.burnBy!=null&&e.burnBy>=0&&e.burnBy<1000){if(ob)damageObs(e,BURN_TICK_DMG,e.burnBy);else damage(e,BURN_TICK_DMG,e.burnBy)}}
  return true};
 // visual: particelle ravvicinate, dimensione grande (9–24 px); velocità 4× e bias verso l'alto per farle "sfiammare"
 // le fiamme hanno un tetto TUTTO LORO (p.bf): prima dividevano quello generale, e il fumo dei crolli (fino a 10 s) lo riempiva: resti in fiamme col suono ma senza fiamme
 // FLB.k: con tanti incendi a schermo ognuno ne emette un po' meno, così nessuno resta senza · fuori schermo: niente fiamme (il suono resta)
 const cap=fxCap(false);let nF=0,want=0;for(const p of fxP)if(p.bf)nF++;
 const emit=(e,size,rate)=>{if(e.x<camX-120||e.y<camY-120||e.x>camX+W/zoom+120||e.y>camY+H/zoom+120)return;rate*=2;want+=rate*1.35;if(nF>=cap||Math.random()>=dt*rate*FLB.k)return;nF++;   // ×2: fiamme più fitte e più lente, restano sul bersaglio (disegnate come fiammelle, tg:2)
  const an=Math.random()*TAU,d=Math.random()*size*.25,sp=.5+Math.random()*1;
  fxP.push({x:e.x+Math.cos(an)*d,y:e.y+Math.sin(an)*d,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp-.5,
   life:1,decay:.04+Math.random()*.02,color:FL_COLS[1+(Math.random()*3|0)],size:Math.max(24,size*1.2)*(Math.random()*.4+.6),
   rise:.1+Math.random()*.25,grow:.08+Math.random()*.12,tg:2,bf:1})};
 // unità AI
 for(const u of units){if(!u.burn)continue;u.burn-=dt;if(u.burn<=0){u.burn=0;u.burnAcc=0;u.scr=0;continue}
  if(u.scr>0)u.scr-=dt;else if(!u.dead&&screams(u)&&screamAt(u.x,u.y,1))u.scr=SCREAM_REP;   // urla appena prende fuoco
  if(A)hurt(u,false);emit(u,UT[u.k].r*.8,10)}
 // giocatori (host + client remoti)
 for(const q of plist()){if(!q.burn)continue;q.burn-=dt;if(q.burn<=0){q.burn=0;q.burnAcc=0;continue}if(A)hurt(q,false);emit(q,plR(q)*.8,10)}
 // alleati (VIP, convoglio)
 for(const v of allyList()){if(!v.burn)continue;v.burn-=dt;if(v.burn<=0){v.burn=0;v.burnAcc=0;continue}if(A)hurt(v,false);emit(v,v.rr*.8,8)}
 // ostacoli (case, alberi, ecc.): danno via damageObs → dirtyObs → sync automatico ai client
 if(BURN_OBS.size)for(const o of BURN_OBS){
  if(o.dead||!o.burn||o.burn<=0){o.burn=0;o.burnAcc=0;BURN_OBS.delete(o);continue}
  o.burn-=dt;if(o.burn<=0){o.burn=0;o.burnAcc=0;BURN_OBS.delete(o);continue}
  if(A)hurt(o,true);emit(o,Math.min(o.r,60),5)}   // ostacoli: rate più basso (5/s) perché possono essere tanti
 // resti in fiamme (unità, civili, edifici e alberi distrutti): solo fiamme, su ogni client
 for(let i=BURN_REM.length-1;i>=0;i--){const r=BURN_REM[i];r.burn-=dt;if(r.burn<=0){BURN_REM.splice(i,1);continue}if(r.nk)nukeFlame(r,dt);else emit(r,r.s,r.rate)}
 FLB.k=want>cap*.9?cap*.9/want:1}

let UID=1000,GID=0,TG=[],TGE=[],TGP=[],TGA=[],TGX=[],ANY_ALN=false,PQ=[];   // TGA: bersagli degli alieni · TGX: bersagli degli altri nemici quando ci sono alieni (gli alieni nemici di tutti)   // TGE: bersagli delle guardie alleate (missione 8) · TGP: bersagli dei poliziotti (tutti)
const rnd=(a,b)=>a+Math.random()*(b-a);
// Rotazione AI: UN solo valore per tutti (rad/s). Lo scafo del carro in movimento ruota a 2/3.
const AI_ROT=4, AI_ROT_HULL=AI_ROT*2/3;
const aiTurn=(h,a,rs,dt)=>h+clamp(ad(a,h),-rs*dt,rs*dt);   // ruota h verso a, al massimo rs*dt
// ===== AI "da giocatore": tiro in movimento, scatti, mischia dei mech, aggiramenti, personalità · e prestazioni =====
// Tutte le decisioni nuove si prendono quando l'unità pensa (think, ogni 0,2–0,3 s) o su un evento (colpo subito): a ogni fotogramma solo pochi conti.
const AI_STRAFE=new Set([UK_MECH,UK_ELITE,UK_SNIP,UK_INF,UK_GRD,UK_POL]);   // unità che combattono muovendosi (corse laterali e scatti) invece di piantarsi a sparare
const AI_BAND=.55;                                   // fascia di combattimento: sotto hold×AI_BAND arretra, oltre hold avanza, in mezzo corre di lato
const AI_LEG=[.5,1.7],AI_LEG_STOP=.15,AI_LEG_FLIP=.6,AI_LEG_SP=[.55,1];   // corsa laterale: durata di un tratto (s) · probabilità di un tratto da fermo · probabilità di cambiare verso a fine tratto · velocità (frazione della sua)
const AI_WEAVE=.45;                                  // mentre si avvicina vedendo il bersaglio: ondeggiamento laterale (frazione della corsa laterale)
const AI_DASH_D=[50,72],AI_DASH_V=480,AI_DASH_ANG=40*Math.PI/180,AI_DASH_CD=[1.5,3.5];   // scatto: distanza [min,max] px (max 72 = 60% dei 120 precedenti) · velocità px/s · scarto casuale dalla perpendicolare (±40°) · attesa fra due scatti [min,max] s
const AI_DASH_HURT=.45,AI_DASH_AIM=.15,AI_DASH_AIM_P=.2,AI_DASH_RND=.03;   // probabilità di scatto: quando è colpito · semi-cono (rad) in cui "sente" la mira del giocatore · probabilità per pensiero se lo miri (doppia se stai sparando) · probabilità per pensiero comunque
const AI_MEL_DMG=SWD_DMG,AI_MEL_CD=[2,3];            // mischia dei mech: frazione del danno di mischia dei giocatori (come lo swordman) · secondi fra due fendenti [min,max]
const AI_FLANK_P=.75,AI_FLANK_SOLO=.5,AI_ROLE_T=8;   // probabilità di aggirare: membro di una squadra · unità sola · secondi minimi prima di ridare il ruolo alla stessa unità
const AI_BURST_VAR=.9,AI_BURST_MUL=1.6,AI_PAUSE_MUL=.6;   // raffiche: colpi minimi (primo valore di burst) ×AI_BURST_MUL, + da 0% a +90% · pause fra le raffiche ×AI_PAUSE_MUL · i wingman restano con i loro valori (WING)
const LOD_R=2600,LOD_STEP=.1,ALERT_GAP=.6;           // prestazioni: in pattuglia e oltre LOD_R da tutti i giocatori l'unità si aggiorna ogni LOD_STEP s · intervallo minimo fra due avvisi alla squadra mentre vede il bersaglio
const aiFoe=u=>u&&!u.plWingman&&!u.sec&&!u.plTurret;   // nemico (anche bot del deathmatch): raffiche e pause decise dalla difficoltà
const aiStat=u=>!!u&&(aiFoe(u)||(G.vs&&u.sec&&u.owner==null&&!u.plWingman&&!u.plTurret));   // AI con i valori "da nemico" (raffiche, pause, mira, danno della difficoltà): nel versus anche l'AI dell'attacco, così le due parti si equivalgono
const burstN=(bs,u)=>aiStat(u)&&u.ws?Math.max(1,Math.round((u.ws.m||WEAPONS[u.bw!=null?u.bw:UT[u.k].w].mag)*diffBurstP(G.diff))):Math.max(1,Math.round(bs[0]*(u&&u.plWingman?1:AI_BURST_MUL)*(1+Math.random()*AI_BURST_VAR)));   // colpi della prossima raffica: nemici in % del caricatore · alleati come prima
const AI_PAUSE_VAR=.2;   // variazione casuale delle pause dei nemici: ±20% attorno al valore della difficoltà
const pauseN=(ps,u)=>aiStat(u)?diffPause(G.diff)*rnd(1-AI_PAUSE_VAR,1+AI_PAUSE_VAR):rnd(ps[0],ps[1])*(u&&u.plWingman?1:AI_PAUSE_MUL);   // durata della prossima pausa fra due raffiche · l'AI gira solo sull'host (o in singolo): i client vedono i colpi che l'host manda, quindi le pause sono uguali per tutti
function mkUnit(k,x,y,g,opt){const T=UT[k],hp=T.hp,ar=T.arF!=null?T.arF:T.arm>=1?ARM_MIN+Math.floor(Math.random()*(ARM_MAX-ARM_MIN+1)):T.arm>0&&Math.random()<diffArmP(G.diff)?ARM_MIN+Math.floor(Math.random()*(ARM_MAX-ARM_MIN+1)):0;
 const u={id:UID++,k,x,y,h:rnd(0,TAU),hp,mhp:hp,ar,g,z:T.fly?1:0,st:0,rt:0,th:rnd(0,.3),thT:.25,lkx:x,lky:y,lkt:0,path:null,pi:0,gx:x,gy:y,pt:0,pq:0,role:0,fk:0,side:Math.random()<.5?1:-1,
 bl:0,bp:rnd(0,1),fl:0,dis:0,slp:0,vx:0,vy:0,hx:x,hy:y,wt:rnd(0,3),px:x,py:y,od:Math.random()<.5?-1:1,dn:rnd(.5,2),dk:rnd(0,1),dg:0,dd:1,stk:0,rp:0,bo:null,sq:0,shout:0,bt:3,vis:false,vd:1e9,T:null,fast:k==UK_MECH&&Math.random()<.5,aimT:0,lvx:0,lvy:0,sw:0,sa:0,
 // personalità (solo numeri, nessun costo): pAg distanza di combattimento · pNv nervosismo (corse laterali e scatti) · pFl profondità dell'aggiramento
 pAg:rnd(.7,1.05),pNv:rnd(.7,1.4),pFl:rnd(.6,1.4),
 // corsa laterale (sd verso, sT tempo del tratto, ssp velocità) · scatto (dsT durata rimasta, dsx/dsy velocità, dsN istante del prossimo) · mischia (mlc attesa) · LOD (lod, la)
 sd:Math.random()<.5?1:-1,sT:0,ssp:1,dsT:0,dsx:0,dsy:0,dsN:0,mlc:rnd(.5,1.5),lod:0,la:0};
 if(!T.fixed&&!T.fly&&Math.random()<AI_FLANK_SOLO)u.role=Math.random()<.5?1:-1;        // unità sole: metà aggirano (le squadre ricevono il ruolo in alertFrom)
 if(opt&&opt.du){   // Arena Duel: arma e variante fisse (nessuna estrazione casuale)
  const D=opt.du;
  if(k==UK_TANK){u.tv=D.tv|0;if(u.tv==0)u.bw=W_CAN;u.thr=u.h}
  else if(D.w>=0&&D.w!==T.w){u.bw=D.w;u.hold=Math.min(T.hold||HOLD_DEF,Math.max(HOLD_MIN,WEAPONS[D.w].range*.6))}
 }else{
  // Tank: variante deterministica (0 = cannone del player, 1 = lanciarazzi)
  // L'id è progressivo e identico sull'host e sui client, quindi u.tv coincide ovunque.
  if(k==UK_TANK){u.tv=hs(u.id,7,M.seed)<.5?0:1;if(u.tv==0)u.bw=W_CAN;u.thr=u.h}   // thr = rotazione torretta (indipendente dallo scafo h)
  let wi0=u.bw!=null?u.bw:T.w;
  // Arma casuale per i nemici AI a terra (mech, torretta, cecchino, bersaglio):
  // 4% lanciafiamme, 4% shotgun (8% totali), 1% cannone (per k=6: 80% cannone, 20% mitraglia). Il tank (k=5) ha già la sua variante,
  // gli infiltrati/guardie (k>=UK_HUM) restano con la mitraglia e i jet (fly:1) con la loro arma.
  if(u.bw==null&&wi0>=0&&!T.fly&&k<UK_HUM&&k!==UK_TANK&&k!==UK_APC&&k!==UK_SHIP&&!T.alr){const r=Math.random();
   if(k===UK_ELITE){if(r<.8)wi0=W_CAN}
   else{if(r<.04)wi0=W_FLM;else if(r<.08)wi0=W_SHG;else if(r<.09)wi0=W_CAN}
   if(wi0!==T.w){u.bw=wi0;   // memorizza l'override: aiShoot e draw usano u.bw
    // il nemico regola la distanza di ingaggio sulla nuova arma: 60% della gittata, fra HOLD_MIN e la sua distanza di serie
    u.hold=Math.min(T.hold||HOLD_DEF,Math.max(HOLD_MIN,WEAPONS[wi0].range*.6))}}
  if(u.bw==null&&(k===UK_JET||k===UK_APC)&&Math.random()<.5)u.bw=W_HOM;   // jet e APC: 50% missili guidati
 }
 const wi=u.bw!=null?u.bw:T.w;
 if(wi>=0)u.ws=newWS(wi);if(T.w2!=null)u.ws2=newWS(T.w2);
 if(T.w3!=null){u.ws3=newWS(T.w3);u.bt3=1.5}   // terza arma (Dirigibile: lanciarazzi)
 if(has3(k)){u.thr=u.h;u.thr2=u.h;u.thr3=u.h;}   // 3 torrette indipendenti (dirigibile e nave da guerra)
 else if(k===UK_APC)u.thr=u.h;                   // APC: torretta separata dallo scafo
 if(k===UK_ELITE){u.ar=14;u.shs=Array(ELITE_SH).fill(0);u.sg=0;u.rg=REGEN*3;u.revive=[0]}
 if(k===UK_BLIMP&&BLIMP_SH>0){u.shs=Array(BLIMP_SH).fill(0);u.sg=0}   // dirigibile armato: sempre con lo scudo (disegno: blimpShield in AGart.js)
 if(T.shd){u.shs=[0,0,0,0];u.sg=0}   // asteroide alieno: scudi come il bersaglio d'élite (la corazza 14 è arF in UT)
 if(T.aln||T.alr){u.aln=1;u.role=0}   // alieno (missione Arma biologica): niente aggiramenti, AI propria (alnAI)
 if(T.burst)u.bl=burstN(T.burst,u);                                                     // la prima raffica è già una raffica intera (dopo l'arma: serve il caricatore)
 units.push(u);return u}
// ===== popolazione iniziale: ~50 nemici, il numero NON dipende dalla difficoltà =====
// campagna: campN (AGmis.js) applica gli effetti attivi al numero (±30%) e alle famiglie (torrette, volanti, cecchini, swordman, blindati, omini armati) · carri pesanti e dirigibile restano alla difficoltà
function populate(){if(!M.hi)nfBuild();units.length=0;PQ.length=0;UID=1000;GID=0;ROAM.length=0;for(const k in HR)delete HR[k];
 if(G.mode!=1&&Mi().noEnemy){G.cap=0;return}   // zona alleata (Le talpe): nessun nemico, la missione mette le sue AI alleate
 const nTur=campN(N_TUR,'tur'),nSq=campN(N_SQUAD),nFly=campN(N_FLY,'fly'),nRush=campN(N_RUSH,M.hi?'swd':'fly'),nSnp=campN(N_SNIP,'snp'),nSwd=campN(N_SWD,'swd'),nApc=campN(N_APC,'apc');
 const dS=(x,y)=>Math.hypot(x-START[0],y-START[1]),okE=(x,y,r)=>clearAt(x,y,r)&&dS(x,y)>SAFE_R,rxy=()=>landXY(Math.random,300,150,150);
 let n0=0;   // prima le torrette agli angoli dei complessi, ai varchi e nei porti (punti decisi dalla mappa)
 for(const sp of shuf2(M.tspots||[])){if(n0>=Math.round(nTur*.6))break;if(okE(sp[0],sp[1],30)&&!units.some(t=>Math.hypot(sp[0]-t.x,sp[1]-t.y)<220)){mkUnit(UK_TUR,sp[0],sp[1],-1);n0++}}
 for(let n=n0,tr=0;n<nTur&&tr<5000;tr++){const[x,y]=rxy();if(okE(x,y,30)&&!units.some(t=>Math.hypot(x-t.x,y-t.y)<350)){mkUnit(UK_TUR,x,y,-1);n++}}
 for(let n=0,tr=0;n<nSq&&tr<5000;tr++){const[x,y]=rxy();if(!okE(x,y,40))continue;const r0=Math.random(),sz=r0<.1?1:r0<.25?2:r0<.5?3:4,g=GID;let c=0;   // squadre: 10% da 1, 15% da 2, 25% da 3, 50% da 4
  const us=[];for(let k=0;k<sz;k++){const a=Math.random()*TAU,d=k?rnd(45,80):0,ex=x+Math.cos(a)*d,ey=y+Math.sin(a)*d;if(clearAt(ex,ey,20)){us.push(mkUnit(UK_MECH,ex,ey,g));c++}}
  if(c){GID++;n++;if(c>=2&&Math.random()<ROAM_P)ROAM.push({us,t:rnd(ROAM_T0[0],ROAM_T0[1]),ok:0})}}   // squadra itinerante: ogni tanto si sposta in un'altra zona (roamStep)
 for(let n=0,tr=0;n<(M.hi?0:nFly)&&tr<5000;tr++){const[x,y]=landXY(Math.random,400,300,300);if(dS(x,y)>2800&&!units.some(t=>t.k==UK_JET&&Math.hypot(x-t.x,y-t.y)<1500)){mkUnit(UK_JET,x,y,GID++);n++}}
 const spawn=(k,cnt)=>{for(let c=0,tr=0;c<cnt&&tr<5000;tr++){const[x,y]=rxy();
  if((k==UK_KAMI?dS(x,y)>SAFE_R:okE(x,y,k==UK_TANK?40:30))&&!units.some(t=>t.k==k&&Math.hypot(x-t.x,y-t.y)<(k==UK_SNIP?600:300))){mkUnit(k,x,y,-1);c++}}};
 spawn(M.hi?UK_SWD:UK_KAMI,nRush);spawn(UK_SNIP,nSnp);spawn(UK_TANK,Math.floor(Math.random()*(diffTanks(G.diff)+1)));spawn(UK_SWD,nSwd);spawn(UK_APC,nApc);
 for(const o of SHIPS)if(o.aiS&&!o.dead&&!o.fleet){const u=mkUnit(UK_SHIP,o.x,o.y,-1);u.h=u.thr=u.thr2=u.thr3=o.a;shipLink(u)}   // nave nemica (scelta in shipInit)
 if(!M.hi&&Math.random()<blimpProb(G.diff))for(let c=0,tr=0;c<diffBlimps(G.diff)&&tr<5000;tr++){const[x,y]=landXY(Math.random,400,300,300);if(dS(x,y)>2800&&!units.some(t=>t.k==UK_BLIMP&&Math.hypot(x-t.x,y-t.y)<1500)){mkUnit(UK_BLIMP,x,y,-1);c++}}   // dirigibile: probabilità legata alla difficoltà (25%→100%), uno solo, lontano dalla partenza
 G.cap=units.length;
 humanSpawn(UK_HUM,campN(N_INF,'hum'),0);humanSpawn(UK_GRD,campN(N_GRD,'hum'),1)}    // dopo G.cap: non contano per le caserme
// ===== navi: nemica (al posto di una nave della mappa, probabilità del dirigibile) e militari che rispondono al fuoco =====
// shipInit gira su host E client (scelta dal seed): così tutti sanno quale scafo va disegnato col colore dell'AI
const SHIPS=[];
function shipInit(){SHIPS.length=0;
 for(const o of M.obs)if((o.shape=='ship'||o.shape=='carrier')&&!o.dead&&!o.ind){o.aiS=0;o.su=null;o.suU=null;o.mil=o.shape=='carrier'||(o.v|0)==2?1:0;SHIPS.push(o)}   // la portaerei è sempre militare: colpita, risponde al fuoco come le navi da guerra
 if(G.mode==1||Mi().defend||Mi().noEnemy)return;              // deathmatch, missioni di difesa (senza popolazione iniziale) e zone alleate: niente nave nemica
 if(Mi().ships){Mi().ships();return}                             // la missione sceglie le sue navi nemiche (Affonda la flotta)
 const R=rng(((M.seed^0x5A1F)+G.diff*977)>>>0);
 if(R()>=blimpProb(G.diff))return;
 const far=SHIPS.filter(o=>o.shape=='ship'&&(o.v|0)!=3&&Math.hypot(o.x-START[0],o.y-START[1])>2800);if(!far.length)return;   // la nave nemica è sempre una nave, mai la portaerei
 const o=far[R()*far.length|0];o.aiS=1;o.mil=0;o.v=2}           // prende il posto di una nave normale (aspetto militare, colore dell'AI)
// collega un'unità nave al suo scafo (host alla nascita, client quando arriva lo snapshot)
function shipLink(u){let b=null,bd=12;for(const o of SHIPS){const d=Math.abs(o.x-u.x)+Math.abs(o.y-u.y);if(d<bd){bd=d;b=o}}
 if(b){u.ob=b;u.sob=1;b.su=u.id;b.suU=u}return b}
// colpo allo scafo della nave nemica: il danno passa all'unità (con la sua corazza), lo scafo ne copia la vita
function shipObsHit(o,d,by){const u=o.suU;SHIP_FW=1;damage(u,d,by);SHIP_FW=0;
 o.hp=Math.max(0,o.m*u.hp/u.mhp);dirtyObs.add(o.id);
 if(u.dead||o.hp<=0){o.hp=0;o.dead=1;wreckFx(o);navRefresh(o)}}
// nave militare colpita (da chiunque): nasce l'unità che ne muove le torrette e attacca tutti quelli che vede
function navWake(o,by){const u=mkUnit(UK_SHIP,o.x,o.y,-1);u.nav=1;u.ms=1;u.ar=0;u.h=u.thr=u.thr2=u.thr3=o.a;u.hp=o.hp;u.mhp=o.m;shipLink(u);
 const q=by<1000?(by===NET.id?P:others[by]):units.find(v=>v.id===by);
 u.st=2;if(q){u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T}
 if(o.shape=='carrier')carrierJets(o,q)}
// ===== torretta delle torri d'angolo del castello (o.ctur, schema castello in AGcity.js): si comporta come la torretta di una nave militare =====
// nasce quando la torre viene colpita (da chiunque), attacca tutti quelli che vede (giocatori, alleati, nemici), la sua vita è quella della torre, muore quando la torre crolla
function towWake(o,by){const u=mkUnit(UK_TUR,o.x,o.y,-1);
 if(u.bw!=null){u.bw=null;u.hold=undefined;u.ws=newWS(UT[UK_TUR].w)}   // arma di serie della torretta (niente estrazioni casuali)
 u.nav=1;u.ms=1;u.ar=0;u.hp=o.hp;u.mhp=o.m;towLink(u,o);
 const q=by<1000?(by===NET.id?P:others[by]):units.find(v=>v.id===by);
 u.st=2;if(q){u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T}
 fxSpawn(o.x,o.y,'#ffd23f',8,true,30);sfxAt(SFX_LIST.toGrunt,.7,o.x,o.y,80)}
// collega la torretta alla sua torre (host alla nascita, client quando arriva lo snapshot): i colpi della torretta non urtano la torre, i colpi alla torre non toccano la torretta
function towLink(u,o){if(!o){let bd=14;for(const t of qobs(u.x,u.y,20,[])){if(!t.ctur||t.dead)continue;const d=Math.abs(t.x-u.x)+Math.abs(t.y-u.y);if(d<bd){bd=d;o=t}}}
 if(o){u.ob=o;u.sob=1;o.su=u.id;o.suU=u}return o}
// portaerei svegliata: decollano i jet parcheggiati sul ponte (stesse posizioni delle mini-dropship disegnate in drawSpecial)
// nav=1 → attaccano tutti, giocatori e AI, come la nave che li lancia · cj=1 → jet della portaerei (colore proprio, vedi nvCi in AGgame.js)
const CARR_JETS=6;
function carrierJets(o,q){const a=o.w/2*.9,b=o.h/2*.9,y=b*.38,x0=-a*.92,x1=a*.02;
 for(let i=0;i<CARR_JETS;i++){const p=toWorld(o,x0+(x1-x0)*i/(CARR_JETS-1),y),u=mkUnit(UK_JET,p[0],p[1],-1);
  u.nav=1;u.cj=1;u.ms=1;u.st=2;u.h=o.a-Math.PI*.85;u.hx=o.x;u.hy=o.y;u.px=Math.random()*TAU;   // hx,hy: senza bersagli girano attorno alla portaerei
  if(q){u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T}
  fxSpawn(p[0],p[1],'#ffd23f',8,true,30)}
 sfxAt(SFX_LIST.toAir,.7,o.x,o.y,80)}
// Arena Duel: sceglie un punto di rinascita a media distanza dai giocatori (700–1500 px) per iniziare subito il duello
function duelPoint(){const pl=plist();if(!pl.length||!M.dm.length)return dmPoint();
 let best=null,bd=1e9;
 for(const q of shuf2(M.dm)){const d=pl.reduce((m,a)=>Math.min(m,Math.hypot(a.x-q[0],a.y-q[1])),1e9);
  if(d>=700&&d<=1500)return q;if(d>=600&&Math.abs(d-1000)<bd){bd=Math.abs(d-1000);best=q}}
 return best||dmPoint()}
// deathmatch: bot che combattono contro tutti, sparsi sui punti di rinascita (in Arena Duel: 1 sola unità scelta)
function populateDM(){if(!M.hi)nfBuild();units.length=0;PQ.length=0;UID=1000;GID=0;
 if(G.duel>=0){const du=DUEL_UNITS[G.duel]||DUEL_UNITS[0],p=duelPoint(),u=mkUnit(du.k,p[0],p[1],-1,{du});
  u.name=du.n;u.bi=1;u.kills=0;u.deaths=0;u.dm=1;if(u.k===UK_POL)u.st=2;return}
 const sp=shuf2(M.dm);
 for(let i=0;i<DM_BOTS&&i<sp.length;i++){const u=mkUnit(UK_MECH,sp[i][0],sp[i][1],-1);u.name='BOT '+(i+1);u.ci=(Math.random()*COLS.length)|0;u.kills=0;u.deaths=0;u.dm=1;botLoadout(u)}}
const shuf2=a=>a.map(o=>[Math.random(),o]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
// ===== infiltrati (k=7) e guardie (k=8): partono travestiti da omini sui percorsi dei civili =====
// posizione e direzione a distanza m lungo il percorso r (avanti e indietro, stessa formula di civTick), off = scostamento laterale
function civPathAt(r,m,off){const L=r.L,mm=m%(2*L),fw=mm<L,s=fw?mm:2*L-mm,cl=r.cl;
 let lo=0,hi=cl.length-2;while(lo<hi){const q=(lo+hi+1)>>1;if(cl[q]<=s)lo=q;else hi=q-1}
 const a=r.p[lo],b=r.p[lo+1],u=(s-cl[lo])/((cl[lo+1]-cl[lo])||1),tx=b[0]-a[0],ty=b[1]-a[1],tl=Math.hypot(tx,ty)||1;
 return[a[0]+tx*u-ty/tl*off,a[1]+ty*u+tx/tl*off,Math.atan2(ty,tx)+(fw?0:Math.PI)]}
// c = classe del percorso: 0 civili, 1 militari (le guardie compaiono solo dove ci sono percorsi militari)
function humanSpawn(k,n,c){let made=0;
 for(let t=0;t<600&&made<n&&CIV.rd.length;t++){const j=Math.random()*CIV.rd.length|0,r=CIV.rd[j];if(!r.ped||r.hw||r.pc!==c)continue;
  const ps=Math.random()*2*r.L,po=r.off?0:(Math.random()<.5?1:-1)*(r.w/2+7),q=civPathAt(r,ps,po);
  if(Math.hypot(q[0]-START[0],q[1]-START[1])<SAFE_R||!clearAt(q[0],q[1],14))continue;
  const u=mkUnit(k,q[0],q[1],-1);u.h=q[2];u.rj=j;u.ps=ps;u.po=po;u.pv=rnd(22,42);u.rb=0;u.ms=1;made++}}
// ===== bot del deathmatch: 1 arma a caso e n upgrade a caso (3 di serie; doppioni ammessi, come nelle caselle del giocatore) · li usa anche la missione Asso =====
const BOT_UP=['ubercore','pierce','shield','gspd','grlm','gdr'];   // upgrade che hanno effetto su un mech a terra (grlm = ricarica rapida + cadenza di fuoco)
const BOT_W=[W_MG,W_CAN,W_FLM,W_RKT,W_SHG,W_HOM];   // armi fra cui scelgono i bot
const BOT_BURST=[[[3,5],[1,1.8]],[[1,1],[.3,.8]],[[25,50],[1,2]],[[1,2],[1.5,2.5]],[[1,2],[.7,1.3]],[[2,4],[1,1.8]]];   // per arma (stesso ordine di BOT_W): [colpi per raffica, pausa in s]
function botLoadout(u,n){
 const bi=Math.random()*BOT_W.length|0,wi=BOT_W[bi],W=WEAPONS[wi],ups=Array.from({length:n||3},()=>{const id=BOT_UP[Math.random()*BOT_UP.length|0];return UPGRADES.find(x=>x.id==id)});   // prima si sceglie l'id, poi lo si cerca
 const mul=k=>ups.reduce((m,x)=>x[k]?m+(x[k]-1):m,1),sum=k=>ups.reduce((m,x)=>x[k]?m+x[k]:m,0);
 u.bw=wi;u.ws=newWS(wi);u.burst=BOT_BURST[bi][0];u.pause=BOT_BURST[bi][1];u.bl=burstN(u.burst,u);
 u.hold=Math.min(UT[UK_MECH].hold,Math.max(HOLD_MIN,W.range*.6));                 // distanza di tiro adatta all'arma (lanciafiamme da vicino, ecc.)
 u.spm=mul('spd');u.frm=mul('frm');u.rlm=ups.reduce((m,x)=>x.rlm?m*x.rlm:m,1);u.dmx=sum('dmx');u.prc=sum('prc');u.ar=(u.ar||0)+sum('drG');   // dmx e prc arrivano entrambi da Proiettili perforanti
 u.rg=ups.some(x=>x.rgA)?REGEN*mul('rgG'):0;                            // rigenerazione
 u.shs=Array(sum('sh')).fill(0);u.sg=0}                                  // scudi
// ===== percezione, allarme, reazione =====
function startReact(u,T){u.st=2;u.path=null;u.pt=0;u.lkx=T.x;u.lky=T.y;u.lkt=LOST_T;u.fk=0;u.sa=0;u.sw=0;u.lvx=T.vx||0;u.lvy=T.vy||0}
// avvisa la squadra e le unità vicine (con un po' di ritardo proporzionale alla distanza); full=false aggiorna solo chi è già allarmato
function alertFrom(u,T,full){if(G.mode==1||u.pol||u.nav)return;   // i poliziotti e le navi militari non avvisano nessuno
 const members=[];
 for(const v of units){if(v===u||v.dead||v.slp||v.nav||v.k>=UK_HUM||!!v.sec!==!!u.sec)continue;const d=Math.hypot(v.x-u.x,v.y-u.y),same=u.g>=0&&v.g===u.g;
  if(!same&&d>ALERT_R)continue;
  if(v.st==0){if(!full)continue;startReact(v,T)}
  else if(v.st>=1){v.lkx=T.x;v.lky=T.y;v.lkt=LOST_T;v.lvx=T.vx||0;v.lvy=T.vy||0;v.sa=0;v.sw=0}
  if(same)members.push(v)}
 if(full&&u.g>=0){members.push(u);   // ruoli: la maggior parte aggira (lati alterni), qualcuno attacca di fronte · ogni unità tiene il suo ruolo per almeno AI_ROLE_T s
  let s=Math.random()<.5?1:-1;
  for(const v of members){if(UT[v.k].fixed){v.role=0;continue}if(G.t-(v.rT==null?-1e9:v.rT)<AI_ROLE_T)continue;v.rT=G.t;
   if(Math.random()<AI_FLANK_P){v.role=s;s=-s}else v.role=0}}}
// ===== scatto dell'AI: distanza casuale fra AI_DASH_D, direzione perpendicolare al bersaglio ±AI_DASH_ANG =====
const aiCanDash=u=>AI_STRAFE.has(u.k)&&!u.plWingman&&!u.frz&&!(u.dis>0)&&!u.z&&u.dsT<=0&&G.t>=(u.dsN||0);
function aiDash(u,tx,ty){const s=Math.random()<.6?(u.sd||1):-(u.sd||1),   // di solito dalla parte in cui stava già correndo
  a=Math.atan2(ty-u.y,tx-u.x)+s*Math.PI/2+(Math.random()*2-1)*AI_DASH_ANG,d=rnd(AI_DASH_D[0],AI_DASH_D[1]);
 u.sd=s;u.dsT=d/AI_DASH_V;u.dsx=Math.cos(a)*AI_DASH_V;u.dsy=Math.sin(a)*AI_DASH_V;
 u.dsN=G.t+u.dsT+rnd(AI_DASH_CD[0],AI_DASH_CD[1])/(u.pNv||1)}
// colpita da un giocatore: se non ne vede nessuno si attiva subito (senza tempo di reazione) e corre verso l'origine del colpo
function hurtReact(u,o){const q=o===P.id?P:others[o];if(!q||q.hp<=0||u.dead)return;
 u.slp=0;
 if(aiCanDash(u)&&Math.random()<AI_DASH_HURT)aiDash(u,q.x,q.y);   // colpito: a volte scatta di lato
 if(u.st==2&&u.vis)return;
 u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T;u.sa=0;u.sw=0;u.lvx=q.vx||0;u.lvy=q.vy||0;
 if(u.st<2){u.st=2;u.fk=0;u.path=null;u.pt=0}
 if(u.shout<=0){u.shout=1.5;alertFrom(u,q,true)}}   // anche squadra e unità vicine corrono verso l'origine del colpo
function think(u){
 // LOD: in pattuglia e lontana da tutti i giocatori l'unità si aggiorna solo ogni LOD_STEP s (vedi aiUpdate)
 if((u.st==0||u.aln)&&!u.dm&&!u.plWingman&&!u.plTurret){let far=1;for(const q of AI_PL)if((q.x-u.x)**2+(q.y-u.y)**2<LOD_R*LOD_R){far=0;break}u.lod=far}else u.lod=0;   // alieni: LOD anche in caccia (marciano lontano da tutti)
 // bersaglio = il più vicino tra quelli che vede; se non ne vede nessuno, il più vicino in assoluto
 let T=null,bd=1e18,vis=false,blk=null;
 const Ty=UT[u.k],wi=u.bw!=null?u.bw:Ty.w;                       // arma effettivamente usata
 const sight=Math.max(AI_SIGHT_MIN,has3(u.k)   // vista minima 500 px anche all'aperto (non scala con US)
  ? Math.max(WEAPONS[Ty.w].range,Ty.w2!=null?WEAPONS[Ty.w2].range*(UT[UK_TUR].rm||1):0,WEAPONS[Ty.w3].range*2)*AI_SIGHT_K   // dirigibile: max 1944 · nave (senza torretta 2): 1440
  : wi>=0?WEAPONS[wi].range*((u.bw==null&&Ty.rm)||1)*AI_SIGHT_K:SIGHT_NOW);   // gittata +50%, minimo AI_SIGHT_MIN (AGconf.js) · rm SOLO con l'arma di default
 u.sgt=sight;   // raggio di vista: lo usa anche humanSee
 const dmo=G.mode==1&&u.owner!=null;   // torretta o wingman di un giocatore in deathmatch: nemici sono tutti, tranne il proprietario e le sue unità
 for(const q of(u.pol||u.nav?TGP:dmo||G.vs?TG:u.sec?TGE:ANY_ALN?(u.aln?TGA:TGX):TG)){if(q===u||q.hp<=0)continue;if(dmo&&(q.id===u.owner||q.owner===u.owner))continue;if(G.vs&&eSide(q)===uSide(u))continue;if(u.pol&&Math.hypot(q.x-u.hx,q.y-u.hy)>POL_LEASH)continue;if(u.bdf&&Math.hypot(q.x-u.hx,q.y-u.hy)>(u.bdf===-2?ALN_GUARD_LEASH:BAR_DEF_LEASH))continue;if(u.sec&&!u.plWingman&&MD.bt&&Math.hypot(q.x-MD.bt.x,q.y-MD.bt.y)>SEC_LEASH)continue;const d2=(q.x-u.x)**2+(q.y-u.y)**2,w2=u.aln&&!q.pl&&!q.plWingman?d2*ALN_PRI:d2;   // alieni: giocatori e wingman sempre prima di tutti gli altri (w2 = distanza pesata)
  if(vis&&w2>=bd)continue;   // ha già un bersaglio visibile più vicino: questo non può vincere, si risparmia il controllo della vista (la parte costosa)
  let v=false,b=null;
  if(d2<=sight*sight){
   // Bersaglio VOLANTE: sempre visibile (il fumo non nasconde le unità volanti)
   if(q.z){v=!M.hi||!xHiBlock(u.x,u.y,q.x,q.y)}
   else{
    // Bersaglio A TERRA: LOS dipende da chi guarda.
    // - osservatore in volo: LOS libera (vola sopra gli edifici)
    // - osservatore a terra: raycast contro gli ostacoli
    if(u.z)v=!M.hi||!xHiBlock(u.x,u.y,q.x,q.y);
    else{const ob=u.sob&&u.ob&&!u.ob.dead?u.ob:null;if(ob)ob.dead=1;b=losBlocker(u.x,u.y,q.x,q.y,eRad(q));if(ob)ob.dead=0;v=!b;if(v&&typeof lvlBlocker==='function'&&lvlBlocker(u.x,u.y,q.x,q.y))v=false}   // la torretta di una torre del castello guarda da sopra la sua torre (ob)
    // ERBA ALTA (AGnature.js): chi sta a terra nell'erba alta non si vede oltre GRASS_SEE px (× scala delle unità), come per il giocatore (vedi drawUnit)
    if(v&&typeof natHide==='function'&&d2>(GRASS_SEE*US)**2&&natHide(q.x,q.y))v=false;
    // FUMOGENI: nascondono SEMPRE i bersagli a terra dentro il fumo (o quando l'osservatore
    // è nel fumo, perché il fumo sale). Vale per qualsiasi osservatore, anche volante.
    // La distanza limite è SMK_HIDE (40 px negli interni, 20 all'aperto).
    if(v&&typeof smokes!=='undefined'&&smokes.length){
     const lim=SMK_HIDE;
     for(const s of smokes){
      if(s.t>=s.life)continue;
      if(Math.hypot(q.x-s.x,q.y-s.y)<s.r||Math.hypot(u.x-s.x,u.y-s.y)<s.r){if(Math.sqrt(d2)>lim){v=false}break}
     }
    }
   }
  }
  if(!v&&(q.pol||q.nav||((u.pol||u.nav)&&!q.pl)))continue;   // poliziotti: i nemici li attaccano solo se li vedono; loro inseguono alla cieca solo i giocatori
  if((v&&!vis)||(v===vis&&w2<bd)){T=q;bd=w2;vis=v;blk=b}}
 u.T=T;if(!T){u.vis=false;u.vd=1e9;if(u.pol||u.bdf){u.lkx=u.hx;u.lky=u.hy;u.lkt=LOST_T}return}   // poliziotto senza bersagli: torna alla centrale · militare della caserma: torna alla caserma
 const d=u.aln?Math.hypot(T.x-u.x,T.y-u.y):Math.sqrt(bd);   // alieni: bd è pesato, la distanza vera si ricalcola
 const pv=u.vis;u.vis=vis;u.vd=d;u.blk=blk;
 if(pv&&!vis&&u.st==2&&u.k<UK_HUM)lostSight(u);
 if(u.gnP){if(vis)u.gnP=0;else aiGren(u)}   // granata in canna: la lancia appena arriva a gittata del punto dove l'ha perso · se lo rivede la annulla   // l'ha appena perso di vista: spara dove l'ha visto, granata dietro la copertura, radio
 // scatto: se il giocatore lo sta mirando (più probabile se sta sparando) o, di rado, comunque
 if(vis&&u.st==2&&T.pl&&aiCanDash(u)){const p=Math.random();
  if(p<AI_DASH_RND*u.pNv||(p<AI_DASH_AIM_P*u.pNv*(T.fl>0?2:1)&&T.fa!=null&&Math.abs(ad(T.fa,Math.atan2(u.y-T.y,u.x-T.x)))<AI_DASH_AIM))aiDash(u,T.x,T.y)}
 if(u.k>=UK_HUM){humanSee(u,T,d);return}          // infiltrati e guardie: logica propria (niente reazione né stealth)
 if(vis){
    u.lkx=T.x;u.lky=T.y;u.lkt=LOST_T;u.lvx=T.vx||0;u.lvy=T.vy||0;u.sa=0;u.sw=0;   // ultima posizione e velocità; azzera la ricerca
    if(u.st==0){startReact(u,T);if(!T.pol){alertFrom(u,T,true);radioAt(u.x,u.y,1)}u.shout=1.5}   // un poliziotto non mette in allarme la squadra
    else if(!T.pol&&G.t>=(u.alN||0)){u.alN=G.t+ALERT_GAP;alertFrom(u,T,false)}}   // aggiorna la squadra al massimo ogni ALERT_GAP s (prima: a ogni pensiero, scorrendo tutte le unità)
   else if(u.st>=1){
    const distToTarget = Math.hypot(u.lkx - u.x, u.lky - u.y);
    if(u.st === 2 && distToTarget > 100){if(u.stk>2)u.lkt-=u.thT}   // in viaggio verso l'ultimo punto visto: nessun limite di tempo (il timer scende solo se è bloccato)
    else u.lkt-=u.thT;                                               // arrivato: ricerca nelle zone vicine per al massimo LOST_T s (o SEARCH_N punti)
    if(u.lkt<=0){u.st=0;u.path=null;u.fk=0;u.sa=0;u.sw=0}
  }
 if(u.aw&&!vis&&u.awx!=null){if(u.st<2){u.st=2;u.path=null;u.pt=0}u.lkt=LOST_T;u.lkx=u.awx;u.lky=u.awy}   // ondata di un obiettivo: se non vede nessuno marcia sull'obiettivo che l'ha generata (waveUnit)
}
// ===== infiltrati e guardie =====
// smascherati (st=2) quando un bersaglio visibile è a gittata della loro arma; poi lo inseguono finché lo vedono, infine rinfoderano
function humanSee(u,T,d){
 if(u.pol||u.bdf||(u.dm&&u.k===UK_POL)){u.st=2;u.lkx=T.x;u.lky=T.y;u.lkt=LOST_T;u.lvx=T.vx||0;u.lvy=T.vy||0;return}   // poliziotto: sempre armato, va verso il bersaglio più vicino
 const wr=WEAPONS[u.bw!=null?u.bw:UT[u.k].w];
 if(u.vis&&(u.st==2||d<(wr?wr.range:WEAPONS[W_MG].range))){   // si smaschera solo quando il bersaglio visibile è a gittata della sua arma
  u.lkx=T.x;u.lky=T.y;u.lkt=LOST_T;u.lvx=T.vx||0;u.lvy=T.vy||0;u.sa=0;u.sw=0;
  if(u.st==0){u.st=2;u.fk=0;u.path=null;u.pt=0;u.bp=.4;alertFrom(u,T,true);u.shout=1.5}}   // estrae l'arma (bp = ~0,4 s per estrarla); alertFrom(…,false) per NON allarmare i vicini
 else if(u.st==2&&!u.vis){u.lkt-=u.thT;if(u.lkt<=0){u.st=0;u.path=null;u.fk=0;u.sa=0;u.sw=0;u.rb=0}}}   // bersaglio perso: rinfodera
function humanAI(u,dt){
 if(u.st==2){groundAI(u,dt);if(u.T)aiShoot(u,dt);return}   // armato: stessa AI dei nemici di terra
 const r=CIV.rd[u.rj];if(!r){if(u.dm||u.bdf)groundAI(u,dt);return}   // militari di una caserma: niente percorso civile, pattugliano attorno alla caserma   // in Arena Duel senza percorso civile: pattuglia normalmente
 const q=civPathAt(r,u.ps,u.po),dx=q[0]-u.x,dy=q[1]-u.y,d=Math.hypot(dx,dy);
 if(d>16){stepTo(u,q[0],q[1],70,dt);push(u,UT[u.k].pr);u.h=Math.atan2(dy,dx);if((u.rb+=dt)>15){u.x=q[0];u.y=q[1];u.rb=0}}   // dopo uno scontro torna sul percorso
 else{u.rb=0;u.ps+=u.pv*TEST_SPD*dt;const n=civPathAt(r,u.ps,u.po);u.x=n[0];u.y=n[1];u.h=n[2];u.vx=u.vy=0}}
const stlAim=T=>T&&T.stl?STL_AIM:1;   // stealth attivo sul bersaglio: tempo di mira ×4
function aiShoot(u,dt){
 // ===== Dirigibile e nave da guerra: torrette indipendenti, ognuna mira e spara al proprio massimo raggio =====
 if(u.bp>0)u.bp=Math.max(0,u.bp-dt);   // la pausa fra le raffiche scorre sempre (prima avanzava solo con la canna allineata: a difficoltà bassa durava molte volte di più)
 if(has3(u.k)){aiBlimpShoot(u,dt);return}
 const Ty=UT[u.k],wi=u.bw!=null?u.bw:Ty.w;if(wi<0||!u.ws)return;const T=u.T,W=WEAPONS[wi],R=W.range*((u.bw==null&&Ty.rm)||1);
 let tx,ty,tz,vis=u.vis,ob=false,thru=0;
 if(u.stk>2&&u.bo&&!u.bo.dead){tx=u.bo.x;ty=u.bo.y;tz=0;ob=true;thru=1}   // thru: l'ostacolo è lì davanti, il dislivello non conta (altrimenti resterebbe bloccato) · bloccato da più di 2 s: spara all'ostacolo (ha la precedenza sul bersaglio)
 else if(vis){
  if((u.aimT||0) < diffAimTime(G.diff,u)*stlAim(T)) return; // Richiede tempo di vista ininterrotta in base alla difficoltà (e allo stealth del bersaglio)
  tx=T.x;ty=T.y;tz=T.z?1:0;
 }
 else if(u.np&&u.blk&&!u.blk.ind&&u.vd<R&&!lvlBlocker(u.x,u.y,...nearestPt(u.blk,u.x,u.y))){tx=u.blk.x;ty=u.blk.y;tz=0;vis=true}      // percorso bloccato: spara all'ostacolo
 else if(u.sup>0&&u.st==2){u.sup-=dt;tx=u.lkx;ty=u.lky;tz=0;ob=true}               // appena perso di vista: 1-2 s di fuoco di soppressione dove l'ha visto (lostSight)
 else return;
 const d=Math.hypot(tx-u.x,ty-u.y);if(d>=R)return;
 
 // Calcola PRIMA il punto di lead e l'errore casuale: ang è l'angolo di sparo REALE (incluso il lead)
 const ld=u.lead!=null?u.lead:Ty.lead,er=(u.err!=null?u.err:Ty.err)*(!aiStat(u)?1:diffAiErr(G.diff));   // il wingman ha valori propri
 if(u.lr==null)u.lr=Math.random()<ld?(!aiStat(u)?1:diffLeadMul(G.diff)):0;   // il lead si decide UNA volta per colpo (si rilancia dopo lo sparo), non a ogni fotogramma
 if(u.vis&&!ob&&u.lr){const sp=W.speed*(Ty.bsp||1),vx=(T.vx||0)*u.lr*(T.pl?TEST_SPD:1),vy=(T.vy||0)*u.lr*(T.pl?TEST_SPD:1);let t=d/sp;tx=T.x+vx*t;ty=T.y+vy*t;t=Math.hypot(tx-u.x,ty-u.y)/sp;tx=T.x+vx*t;ty=T.y+vy*t}
 if(u.ea==null)u.ea=(Math.random()*2-1)*er*Math.PI/180;   // errore di mira: uno per colpo (come l'anticipo), non a ogni fotogramma · si rilancia dopo lo sparo
 let ang=Math.atan2(ty-u.y,tx-u.x)+u.ea;
 
// Rotazione graduale: il tank ruota SOLO la torretta (thr), le altre unità ruotano h (che è anche la torretta). Stessa velocità per tutti.
 const curA = hasTur(u.k) ? (u.thr!=null?u.thr:u.h) : u.h;
 const newA = aiTurn(curA, ang, AI_ROT, dt);
 if(hasTur(u.k)) u.thr = newA; else u.h = newA;
 
 // L'unità non spara finché la canna non è allineata all'angolo di sparo finale (entro ~1 grado / 0.0175 rad)
 if(Math.abs(ad(ang, newA)) > 0.0175) return;
 if(u.ws2){u.bt-=dt;if(u.bt<=0&&readyWS(u.ws2)&&u.vis){u.bt=4;const b=fireWeapon(u,Ty.w2,ang,Math.min(WEAPONS[Ty.w2].range,d+200),tz,30);b.forEach(x=>addBullet(x,true));spendWS(u.ws2,Ty.w2);sfxAt(WEAPONS[Ty.w2].sfx,.5,u.x,u.y,60)}}
 if(u.ws3){u.bt3-=dt;if(u.bt3<=0&&readyWS(u.ws3)&&u.vis){u.bt3=3;const b=fireWeapon(u,Ty.w3,ang,Math.min(WEAPONS[Ty.w3].range,d+12),tz,30);b.forEach(x=>addBullet(x,true));spendWS(u.ws3,Ty.w3);sfxAt(WEAPONS[Ty.w3].sfx,.5,u.x,u.y,60)}}   // terza arma (Dirigibile): lanciarazzi ogni 3 s
 if(u.bp>0)return;
 if(!readyWS(u.ws))return;
 const tg=W.hom&&u.vis&&!ob&&T?(T.pl?T.id:T.id>=1000?T.id:-1):-1;   // missili guidati: bersaglio agganciato (giocatore o unità; ostacoli e VIP no: il missile va dritto)
 const dEnd=W.hom?R:Math.min(R,Math.hypot(tx-u.x,ty-u.y)+12),off=Ty.r+4;   // il missile guidato vola fino a gittata piena (come quello del giocatore)
 if(W.flame){flameHit(u.x,u.y,ang,u.z,{...W,dmg:W.dmg+dmxB(u.dmx,W)},u.id);flameFx(u.x,u.y,ang,W,Ty.r+4,u.z);if(NET.on)bcast({t:'fl',id:u.id,p:flPack(u.x,u.y,ang)})}   // lanciafiamme del bot
 else for(const b of fireWeapon(u,wi,ang,dEnd,tz,off,Ty.bsp,thru)){
  if(tg>=0)b.tg=tg;
  if(Ty.dmg!=null)b.dmg=Ty.dmg+dmxB(u.dmx,W);   // override del danno per-tipo (es. Cecchino 50 invece di 80)
  addBullet(b,true)}
 const def=u.bw==null,rtMul=(def&&Ty.rate)||1,rlMul=(def&&Ty.rlm)||1;
spendWS(u.ws,wi,rtMul*(u.frm||1),rlMul*(u.rlm||1));if(def&&Ty.inf){u.ws.a=W.mag;u.ws.rl=0}   // inf/rate/rlm SOLO con l'arma di default
 u.fl=.04;u.lr=null;u.ea=null;sfxAt(wi==W_MG?SFX_LIST.enemy:W.sfx,.35,u.x,u.y,40);   // u.lr=null: al colpo successivo si rilancia il lead
 if(!Ty.inf&&--u.bl<=0){const ps=u.pause||Ty.pause,bs=u.burst||Ty.burst;u.bp=pauseN(ps,u);u.bl=burstN(bs,u)}}
// ===== AI più attiva: udito, ricerca furba, squadre itineranti, radio criptata =====
// Non dipende dalla difficoltà. Tutto gira sull'host (authority), tranne il suono della radio che arriva ai client con un piccolo messaggio 'rc'.
// UDITO: gli spari dei giocatori si sentono (il melee no: è silenzioso). Raggio per arma (px); chi sente va verso il punto, con un errore
// che si riduce se il giocatore continua a sparare. Al massimo un controllo ogni HEAR_GAP s per giocatore (poche unità da scorrere, nessun costo in rete).
const HEAR_R={[W_MG]:700,[W_SHG]:700,[W_CAN]:1000,[W_RKT]:1000,[W_HOM]:850,[W_FLM]:300,[W_GRN]:1000,[W_NUK]:1600,[W_VMG]:750,[W_VCAN]:1000,[W_VJMG]:750,[W_VJMS]:1000,[W_VROT]:800,[W_VSWM]:1000,[W_VDS]:900,[W_ACID]:500,[W_PLSM]:700},HEAR_DEF=750,HEAR_GAP=.5,HEAR_ERR=[160,320];
const HEAR_K=new Set([UK_MECH,UK_SNIP,UK_TANK,UK_ELITE,UK_SWD,UK_APC]);   // chi può sentire: le unità di terra che pattugliano
const HR={};   // per giocatore: t = prossimo controllo · n = spari ravvicinati di fila (l'errore cala) · l = ultimo sparo
function aiHear(pid,w,x,y){if(G.mode==1||G.over||!units.length)return;const t=G.t,h=HR[pid]||(HR[pid]={t:0,n:0,l:-9});if(t<h.t)return;h.t=t+HEAR_GAP;
 h.n=t-h.l<3?Math.min(h.n+1,4):0;h.l=t;
 const R=(HEAR_R[w]||HEAR_DEF)*(M.hi?.8:1),R2=R*R;let any=0;   // interni: i muri attutiscono
 for(const u of units){if(u.dead||u.slp||u.frz||(G.vs?uSide(u)===idSide(pid):u.sec)||u.pol||u.nav||u.dm||u.aln||u.bdf||u.aw||u.plWingman||u.plTurret||u.owner!=null||!HEAR_K.has(u.k))continue;
  if(u.st==2&&u.vis)continue;const dx=u.x-x,dy=u.y-y;if(dx*dx+dy*dy>R2)continue;
  const e=rnd(HEAR_ERR[0],HEAR_ERR[1])/(1+h.n),a=Math.random()*TAU,px=clamp(x+Math.cos(a)*e,100,WW-100),py=clamp(y+Math.sin(a)*e,100,WH-100);
  if(u.st!=2){u.st=2;u.fk=0;u.path=null;u.pt=0;any=1}
  u.lkx=nav[ncell(px,py)]?x:px;u.lky=nav[ncell(px,py)]?y:py;u.lvx=u.lvy=0;u.lkt=LOST_T;u.sa=0;u.sw=0;u.rh=0}
 if(any)radioAt(x,y,1)}
// PERSO DI VISTA (chiamata da think): fuoco di soppressione 1-2 s dove l'ha visto, a volte una granata oltre la copertura (fanteria), radio
const GREN_K=new Set([UK_MECH,UK_ELITE,UK_SWD]),GREN_FUSE=3,GREN_MIN=.33,GREN_WAIT=8,GREN_CD=[12,18],GREN_P=.5,GREN_DMG=.8,GREN_SPD=420;
function lostSight(u){if((u.sec&&!aiStat(u))||u.pol||u.nav||u.dm||u.aln||u.plWingman||u.plTurret||u.owner!=null||u.k==UK_TUR||u.k==UK_SHIP||has3(u.k))return;
 u.sup=rnd(1,2);radioAt(u.x,u.y,1);
 if(GREN_K.has(u.k)&&G.t>=(u.gnT||0)&&Math.random()<GREN_P){u.gnP=G.t+GREN_WAIT;u.gnX=u.lkx;u.gnY=u.lky}}   // granata "in canna": la lancia sul punto dove l'ha perso appena è a gittata (aiGren), per al massimo GREN_WAIT s
// granata dell'AI: chiamata da think finché è in canna e il bersaglio resta nascosto · stessa gittata della granata del giocatore (segue la scala interni/esterni)
function aiGren(u){if(G.t>u.gnP||u.st!=2){u.gnP=0;return}
 const tx=u.gnX,ty=u.gnY,d=Math.hypot(tx-u.x,ty-u.y),gr=WEAPONS[W_GRN].range;if(d<gr*GREN_MIN||d>gr)return;   // fuori gittata o troppo vicino: aspetta (si sta avvicinando)
 u.gnP=0;u.gnT=G.t+rnd(GREN_CD[0],GREN_CD[1]);u.sw=GREN_FUSE+.3;   // dopo il lancio si ferma e aspetta l'esplosione (non ci cammina dentro)
 const MW=WEAPONS[W_RKT],fl=d/GREN_SPD,b=mkBullet(W_RKT,u.x,u.y,Math.atan2(ty-u.y,tx-u.x),fl,u.id,0,-1,GREN_SPD/MW.speed,u);
 b.dmg=MW.dmg*GREN_DMG;b.fuse=GREN_FUSE;b.detect=0;addBullet(b,true);sfxAt(SND_PLASMA,GREN_VOL,u.x,u.y,40)}   // vola sopra i ripari, si ferma ed esplode sempre GREN_FUSE s dopo il lancio (niente innesco di prossimità: vedi bulletsStep)
// SQUADRE ITINERANTI: circa 1 squadra generica su 3 ogni tanto sposta la sua "casa" in un'altra zona e ci va camminando (il rientro lo fa groundAI).
// Le squadre vicine agli obiettivi di missione restano sempre fisse, come le guardie messe dalla missione (ms): attorno agli obiettivi c'è sempre chi pattuglia.
const ROAM=[],ROAM_P=.33,ROAM_T0=[25,60],ROAM_T=[50,95],ROAM_OBJ=1100,HOME_FAR=480,HOME_NEAR=160;
function roamObjNear(x,y){const r2=ROAM_OBJ*ROAM_OBJ,n=(p,q)=>(p-x)**2+(q-y)**2<r2;
 for(const u of units)if(u.ms&&!u.dead&&n(u.x,u.y))return true;
 if(typeof MD!=='undefined'&&MD){for(const o of MD.tg||[])if(n(o.x,o.y))return true;for(const z of MD.z||[])if(n(z.x,z.y))return true;if(MD.vb&&n(MD.vb.x,MD.vb.y))return true}
 return false}
function roamStep(dt){for(let i=ROAM.length-1;i>=0;i--){const R=ROAM[i];if((R.t-=dt)>0)continue;
 const us=R.us.filter(u=>!u.dead);if(!us.length){ROAM.splice(i,1);continue}R.us=us;
 const L=us[0];if(!R.ok){R.ok=1;if(roamObjNear(L.hx,L.hy)){ROAM.splice(i,1);continue}}   // vicina a un obiettivo: resta fissa per sempre
 if(us.some(u=>u.st!=0||u.rh)){R.t=10;continue}   // in allarme o ancora in viaggio: riprova fra poco
 R.t=rnd(ROAM_T[0],ROAM_T[1]);const d0=M.hi?500:900,d1=M.hi?1600:2600;
 for(let tr=0;tr<40;tr++){const[x,y]=landXY(Math.random,300,150,150),d=Math.hypot(x-L.hx,y-L.hy);
  if(d<d0||d>d1||!clearAt(x,y,40)||nav[ncell(x,y)]||Math.hypot(x-START[0],y-START[1])<SAFE_R*.7||roamObjNear(x,y))continue;
  const dx=x-L.hx,dy=y-L.hy;for(const u of us){u.hx+=dx;u.hy+=dy;u.path=null;u.pt=0}break}}}   // la formazione resta la stessa
// RADIO CRIPTATA: pochi bip rapidi e incomprensibili (sintetizzati, niente file), solo suono. L'host la manda ai client con {t:'rc',x,y} al massimo ogni RADIO_GAP s
const RADIO_GAP=.9,RADIO_VOL=.13;let radioT=0,radioN=null;
const RADIO_BIP={v:RADIO_VOL,n:[3,7],f:[800,2400],l:[.025,.045]};   // v volume · n quanti bip [min, max] · f frequenze (Hz) · l durata di un bip (s)
const NUKE_BIP={v:.2,n:[9,12],f:[450,1500],l:[.04,.07],end:[950,.16]};   // lancio della Granata nucleare: stessa radio, più lunga e più grave · end: due toni finali uguali (Hz, durata in s)
// suono del lancio nucleare (su ogni dispositivo): quello di prima + il codice via radio
function nukeSnd(x,y){sfxAt(SFX_LIST.toAir,.5,x,y,80);radioBip(x,y,NUKE_BIP)}
function radioAt(x,y,net){const n=performance.now();if(n<radioT)return;radioT=n+RADIO_GAP*1000;
 if(net&&NET.on&&NET.host)bcast({t:'rc',x:Math.round(x),y:Math.round(y)});
 radioBip(x,y,RADIO_BIP)}
// i bip veri e propri (B = RADIO_BIP o NUKE_BIP)
function radioBip(x,y,B){
 const d=Math.hypot(x-ear.x,y-ear.y);if(d>SFX_R)return;const c=audioCtx();if(!c||c.state!=='running'||SFX_VOL<=0)return;
 if(typeof svAct!=='undefined'&&svAct>=SV_MAX)return;
 try{const t0=c.currentTime+.01,v=B.v*SFX_VOL*(1-d/SFX_R*.8);
  if(!radioN){const L=Math.round(c.sampleRate*.03),b=c.createBuffer(1,L,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<L;i++)a[i]=(Math.random()*2-1)*(1-i/L);radioN=b}   // fruscio dello squelch: creato una volta sola
  const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter(),ns=c.createBufferSource(),gn=c.createGain();
  o.type='square';f.type='bandpass';f.frequency.value=1800;f.Q.value=1.2;g.gain.value=0;ns.buffer=radioN;gn.gain.value=v*.7;
  let out=c.destination;const P=c.createStereoPanner?c.createStereoPanner():null;if(P){P.pan.value=clamp((x-ear.x)/SFX_R*1.6,-1,1);P.connect(out);out=P}
  o.connect(f);f.connect(g);g.connect(out);ns.connect(gn);gn.connect(out);
  let t=t0+.03;const k=B.n[0]+(Math.random()*(B.n[1]-B.n[0]+1)|0);   // bip a frequenze casuali, a salti
  for(let i=0;i<k;i++){const l=rnd(B.l[0],B.l[1]);o.frequency.setValueAtTime(rnd(B.f[0],B.f[1]),t);g.gain.setTargetAtTime(v,t,.003);g.gain.setTargetAtTime(0,t+l,.004);t+=l+rnd(.008,.022)}
  if(B.end)for(let i=0;i<2;i++){t+=.06;o.frequency.setValueAtTime(B.end[0],t);g.gain.setTargetAtTime(v,t,.003);g.gain.setTargetAtTime(0,t+B.end[1],.004);t+=B.end[1]}
  ns.start(t0);o.start(t0);o.stop(t+.03);
  const ns2=c.createBufferSource();ns2.buffer=radioN;ns2.connect(gn);ns2.start(t);   // clic di chiusura
  if(typeof svAct!=='undefined')svAct++;
  o.onended=()=>{if(typeof svAct!=='undefined')svAct--;for(const q of[o,f,g,ns,ns2,gn,P])if(q)try{q.disconnect()}catch(_){}}}catch(_){}}
// ===== movimento =====
// schivata casuale (come jetgrunt-MP-22): ogni 0,8–1,4 s, nel 70% dei casi uno scatto laterale di 0,3–0,6 s.
// Restituisce true mentre schiva e mette in DG la velocità laterale (perpendicolare alla direzione verso tx,ty)
const DG={x:0,y:0};

// Dirigibile: 3 torrette indipendenti (thr=mitraglia, thr2=cannone, thr3=lanciarazzi).
// Ognuna ha il proprio angolo e il proprio range (540 / 1620 / 600); mirano tutte al bersaglio u.T.
function aiBlimpShoot(u,dt){
 const Ty=UT[u.k],T=u.T;
 if(!T)return;
 // bersaglio e visibilità (come le altre AI: se è bloccato da >2 s spara all'ostacolo)
 let tx,ty,tz,ob=false;
 if(u.stk>2&&u.bo&&!u.bo.dead){tx=u.bo.x;ty=u.bo.y;tz=0;ob=true}
 else{
  if(!u.vis)return;
  if((u.aimT||0)<diffAimTime(G.diff,u)*stlAim(T))return;   // tempo di vista ininterrotta in base alla difficoltà (e allo stealth del bersaglio)
  tx=T.x;ty=T.y;tz=T.z?1:0;
 }
 const d=Math.hypot(tx-u.x,ty-u.y);
 const T0=UT[UK_TUR];   // la torretta centrale replica in tutto la torretta di terra
 // tre torrette: [key angolo, ws, arma, timer, intervallo, flag lead, gittata, cadenza, infinite, raffiche]
 const TUR=[
  {key:'thr',  ws:u.ws,  w:Ty.w,  bt:null,  gap:0, lk:'l1', rm:1,        rate:1,       inf:0,      lead:Ty.lead, err:Ty.err, burst:1},
  {key:'thr2', ws:u.ws2, w:Ty.w2, bt:null,  gap:0, lk:'l2', rm:T0.rm||1, rate:T0.rate, inf:T0.inf, lead:T0.lead, err:T0.err, burst:0},
  {key:'thr3', ws:u.ws3, w:Ty.w3, bt:'bt3', gap:3, lk:'l3', rm:2,        rate:1,       inf:0,      lead:Ty.lead, err:Ty.err, burst:0},
 ];
 for(const tt of TUR){
  if(tt.w<0||!tt.ws)continue;
  const WT=WEAPONS[tt.w],R=WT.range*tt.rm;
  if(u[tt.lk]==null)u[tt.lk]=Math.random()<tt.lead?(!aiStat(u)?1:diffLeadMul(G.diff)):0;
  // lead specifico per questa arma (mitraglia 760, lanciarazzi 400)
  let lx=tx,ly=ty;
  if(!ob&&u[tt.lk]){
   const sp=WT.speed;
   let tf=Math.hypot(lx-u.x,ly-u.y)/sp;
   const vx=(T.vx||0)*u[tt.lk]*(T.pl?TEST_SPD:1),vy=(T.vy||0)*u[tt.lk]*(T.pl?TEST_SPD:1);   // u[tt.lk] = moltiplicatore dell'anticipo (errore della difficoltà)
   lx=T.x+vx*tf; ly=T.y+vy*tf;
   tf=Math.hypot(lx-u.x,ly-u.y)/sp;
   lx=T.x+vx*tf; ly=T.y+vy*tf;
  }
  const ang=Math.atan2(ly-u.y,lx-u.x);
  // ruota solo questa torretta verso il bersaglio
  const cur=u[tt.key]!=null?u[tt.key]:u.h;
  const newA=aiTurn(cur,ang,AI_ROT,dt);
  u[tt.key]=newA;
  // spara solo se il bersaglio è entro il range di QUESTA torretta e la canna è allineata
  if(d>=R)continue;
  if(Math.abs(ad(ang,newA))>0.0175)continue;
  // timer per lanciarazzi; mitraglia anteriore a raffiche; centrale continua come torretta di terra
  if(tt.bt){u[tt.bt]-=dt;if(u[tt.bt]>0)continue}
  if(tt.burst&&u.bp>0)continue;   // la pausa scorre in aiShoot
  if(!readyWS(tt.ws))continue;
  const dLead=Math.hypot(lx-u.x,ly-u.y),dEnd=Math.min(R,dLead+12),off=Ty.r+4;
  const shotA=newA+(Math.random()*2-1)*tt.err*(!aiStat(u)?1:diffAiErr(G.diff))*Math.PI/180;
  for(const b of fireWeapon(u,tt.w,shotA,dEnd,tz,off))addBullet(b,true);
  spendWS(tt.ws,tt.w,tt.rate);
  if(tt.inf){tt.ws.a=WT.mag;tt.ws.rl=0}
  u[tt.lk]=Math.random()<tt.lead?(!aiStat(u)?1:diffLeadMul(G.diff)):0;   // lead rilanciato a ogni colpo, come in aiShoot
  if(tt.bt)u[tt.bt]=tt.gap;
  else if(tt.burst&&--u.bl<=0){const ps=Ty.pause,bs=Ty.burst;u.bp=pauseN(ps,u);u.bl=burstN(bs,u)}
  u.fl=.04;
  sfxAt(tt.w==W_MG?SFX_LIST.enemy:WT.sfx,tt.w==W_MG?.35:.5,u.x,u.y,40);
 }
}

function dodgeStep(u,dt,s,tx,ty){u.dk-=dt;
 if(u.dg>0){u.dg-=dt;const dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy)||1;DG.x=-dy/d*u.dd*s;DG.y=dx/d*u.dd*s;return true}
 if(u.dk<=0){u.dk=rnd(.8,2.4);if(Math.random()<.7){u.dg=rnd(.3,.6);u.dd=Math.random()<.5?-1:1}}
 return false}
function stepTo(u,tx,ty,sp,dt){sp*=TEST_SPD;const dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy)||1,s=Math.min(sp,d/dt);u.vx=dx/d*s;u.vy=dy/d*s;u.x+=u.vx*dt;u.y+=u.vy*dt}
// separazione fra unità di terra: solo le unità delle celle vicine (griglia UG, ricostruita all'inizio di aiUpdate)
function separate(u,dt){const L=UG.a;if(!L)return;const R=44*US,H=UG.h,N=UG.n,
 x0=clamp((u.x-R)/UGC|0,0,UGW-1),x1=clamp((u.x+R)/UGC|0,0,UGW-1),y0=clamp((u.y-R)/UGC|0,0,UGH-1),y1=clamp((u.y+R)/UGC|0,0,UGH-1);
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let i=H[cy*UGW+cx];i>=0;i=N[i]){const v=L[i];if(v===u||v.z||UT[v.k].fixed)continue;
  const dx=u.x-v.x,dy=u.y-v.y;if(dx>=R||dx<=-R||dy>=R||dy<=-R)continue;const d=Math.hypot(dx,dy);if(d<R&&d>.1){const k=(R-d)/d*4*dt;u.x+=dx*k;u.y+=dy*k}}}
function wantPath(u,gx,gy){ // pianifica a coda: massimo 2 percorsi per fotogramma
 const moved=Math.hypot(gx-u.gx,gy-u.gy)>160;
 if((!u.path||u.pt<=0||moved)&&!u.pq){u.gx=gx;u.gy=gy;u.pq=1;PQ.push(u);u.pt=rnd(1.6,2.6)}}
// esterni: linea retta se è davvero libera per il raggio dell'unità (controllata ogni 0,2-0,3 s, non a ogni fotogramma), altrimenti percorso sul campo dello spazio libero (nfPath in AGworld.js).
// Il percorso si ricalcola solo se la meta si è spostata, se l'unità è bloccata (u.pt=0) o dopo 6-9 s
const nfR=u=>UT[u.k].pr+(u.rp?7:.5);   // raggio che deve passare · se è rimasta bloccata (rp) il nuovo percorso sta più largo dagli ostacoli
function followOut(u,gx,gy,sp,dt){const r=nfR(u),p=u.path;
 if((u.lsT=(u.lsT||0)-dt)<=0){u.lsT=rnd(.2,.3);const d=Math.hypot(gx-u.x,gy-u.y);u.lsO=d<900&&nfLine(u.x,u.y,gx,gy,r);
  if(!u.lsO&&p&&u.pi+1<p.length&&nfLine(u.x,u.y,p[u.pi+1][0],p[u.pi+1][1],r))u.pi++}   // il punto dopo è già raggiungibile: si taglia la curva
 if(u.lsO){u.path=null;stepTo(u,gx,gy,sp,dt);return}
 const mv=Math.hypot(gx-u.gx,gy-u.gy);
 if(!u.pq&&(u.pt<=0||mv>Math.max(60,.2*Math.hypot(gx-u.x,gy-u.y)))){u.gx=gx;u.gy=gy;u.pq=1;PQ.push(u);u.pt=rnd(6,9)}
 if(p&&u.pi<p.length){const q=p[u.pi];if(Math.hypot(q[0]-u.x,q[1]-u.y)>10){stepTo(u,q[0],q[1],sp,dt);return}
  if(++u.pi<p.length){stepTo(u,p[u.pi][0],p[u.pi][1],sp,dt);return}
  u.path=null;u.pt=Math.min(u.pt,rnd(.8,1.4))}   // percorso finito ma la meta non è in vista: si riprova fra un attimo
 stepTo(u,gx,gy,sp,dt)}
function followPath(u,gx,gy,sp,dt){
 if(nfOn()){followOut(u,gx,gy,sp,dt);return}
 if(u.vis&&u.vd<500&&navLos(u.x,u.y,gx,gy)){u.path=null;stepTo(u,gx,gy,sp,dt);return}   // via libera: linea retta
 wantPath(u,gx,gy);
 if(u.path&&u.pi<u.path.length){const p=u.path[u.pi];if(Math.hypot(p[0]-u.x,p[1]-u.y)<30){u.pi++;if(u.pi>=u.path.length){u.path=null;u.pt=0;return}}
  else{stepTo(u,p[0],p[1],sp,dt);return}}
 stepTo(u,gx,gy,sp,dt)}
// ostacolo distruggibile davanti all'unità, nella direzione (dx,dy), entro L px (null se non ce n'è)
function blockerAhead(u,dx,dy,L){const d=Math.hypot(dx,dy);if(d<1)return null;
 const o=losBlocker(u.x,u.y,u.x+dx/d*L,u.y+dy/d*L,0);return o&&!o.ind?o:null}
// ricerca: all'ultimo punto noto si ferma e si guarda attorno, poi ispeziona fino a SEARCH_N punti; solo dopo rinuncia
function searchNext(u){
 if(u.sw>0)return;                                              // sta ancora guardandosi attorno
 if(u.sa>=SEARCH_N){u.st=0;u.path=null;u.fk=0;u.sa=0;return}   // ricerca finita: torna in pattuglia
 let px,py;
 if(u.sa==0){u.sx=u.lkx;u.sy=u.lky;   // centro della ricerca: l'ultimo punto in cui l'ha visto (es. il bordo dell'erba alta) · resta fisso per tutta la ricerca
  const sp=Math.hypot(u.lvx,u.lvy),L=sp>1?Math.min(130,sp*SEARCH_LEAD):0;px=u.lkx+(L?u.lvx/sp*L:0);py=u.lky+(L?u.lvy/sp*L:0);   // un breve tratto nella direzione in cui andava: dentro l'erba, non oltre
  const o=(u.id%3-1)*SEARCH_SPREAD;if(o){const dx=px-u.x,dy=py-u.y,dl=Math.hypot(dx,dy)||1,qx=px-dy/dl*o,qy=py+dx/dl*o;if(!nav[ncell(clamp(qx,100,WW-100),clamp(qy,100,WH-100))]){px=qx;py=qy}}}   // squadra: i compagni non vanno tutti nello stesso punto, si allargano a ventaglio
 else{const a=Math.random()*TAU,d=rnd(SEARCH_D[0],SEARCH_D[1]);px=u.sx+Math.cos(a)*d;py=u.sy+Math.sin(a)*d}                                       // attorno all'ultimo punto visto, non attorno al punto previsto
 px=clamp(px,100,WW-100);py=clamp(py,100,WH-100);
 u.sa++;u.sw=1.2;
 if(!nav[ncell(px,py)]){u.lkx=px;u.lky=py;u.path=null;u.pt=0}   // punto raggiungibile: ci va dopo la pausa
}
// rallentamento del terreno per l'AI a terra (come il Grunt del giocatore): colline, fango/palude, neve/pozzanghere; ricalcolato solo dopo 24 px di spostamento
function gSlow(u){if(u.z)return 1;if(u._gx!=null&&Math.abs(u.x-u._gx)+Math.abs(u.y-u._gy)<24)return u._gs;u._gx=u.x;u._gy=u.y;
 return u._gs=(inHill(u.x,u.y)?HILL_SLOW:1)*(typeof natSlow==='function'?natSlow(u.x,u.y):1)*(wxAt(u.x,u.y)?WX_SLOW:1)}
// ===== combattimento in movimento (unità di AI_STRAFE): corse laterali a tratti, fascia di distanza, ondeggiamento, scatti =====
// velocità di corsa dell'unità (come quando insegue), con il rallentamento del terreno
const aiSpd=(u,Ty)=>(u.k==UK_MECH?(u.fast?Ty.fast:Ty.spd):Ty.spd)*(u.spm||1)*gSlow(u);
// nuovo tratto di corsa laterale: durata, verso (a volte lo stesso), velocità (a volte fermo a prendere la mira)
function strafeLeg(u,dt){if((u.sT-=dt)>0)return;const nv=u.pNv||1;
 u.sT=rnd(AI_LEG[0],AI_LEG[1])/nv;if(Math.random()<AI_LEG_FLIP)u.sd=-u.sd;
 u.ssp=Math.random()<AI_LEG_STOP/nv?0:rnd(AI_LEG_SP[0],AI_LEG_SP[1])}
// dentro la fascia: corre di lato rispetto al bersaglio e corregge la distanza (arretra se è troppo vicino, avanza se è al bordo). Risultato in DG
function combatMove(u,T,Ty,hd,dt){const dx=T.x-u.x,dy=T.y-u.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,lo=hd*AI_BAND,S=aiSpd(u,Ty),
  r=clamp((d-(lo+hd)*.5)/((hd-lo)*.5||1),-1,1)*.8,t=u.sd*u.ssp*(1-Math.abs(r)*.4);   // r: + avanza, − arretra · t: corsa laterale
 let vx=ux*r-uy*t,vy=uy*r+ux*t;const m=Math.hypot(vx,vy);if(m>1){vx/=m;vy/=m}
 DG.x=vx*S;DG.y=vy*S;
 if((u.aimT||0)<diffAimTime(G.diff,u)*stlAim(T))u.h=aiTurn(u.h,Math.atan2(dy,dx),AI_ROT,dt)}   // guarda il bersaglio mentre prende la mira (poi lo gira aiShoot, con l'anticipo)
// ===== mezzi a cingoli e a ruote dell'AI (carro armato, APC): niente traslazioni di lato =====
// il passo voluto (percorso, inseguimento, pattuglia) diventa una rotazione dello scafo verso quella direzione più un avanzamento lungo lo scafo,
// tanto più lento quanto più la direzione voluta è storta (oltre AI_TRACK_ANG ruota sul posto) · la torretta resta indipendente (u.thr)
const AI_TRACK=new Set([UK_TANK,UK_APC]),AI_TRACK_ANG=1.1;
function aiTrack(u,x0,y0,dt){const dx=u.x-x0,dy=u.y-y0,d=Math.hypot(dx,dy);u.x=x0;u.y=y0;if(d<.01){u.vx=u.vy=0;return}
 const a0=Math.atan2(dy,dx),rv=u.bk&&Math.abs(ad(a0,u.h))>Math.PI/2,a=rv?a0+Math.PI:a0;u.h=aiTurn(u.h,a,AI_ROT_HULL*(u.k===UK_APC?1.3:1),dt);   // rv: retromarcia (carro che arretra dal bersaglio: non gli volta le spalle)
 const e=Math.abs(ad(a,u.h)),f=e>=AI_TRACK_ANG?0:Math.cos(e*Math.PI/2/AI_TRACK_ANG),s=d*f*(rv?-1:1);   // f: 1 dritto · 0 oltre AI_TRACK_ANG
 if(f<.5)u._rot=1;
 u.x+=Math.cos(u.h)*s;u.y+=Math.sin(u.h)*s;u.vx=Math.cos(u.h)*s/dt;u.vy=Math.sin(u.h)*s/dt}
// carro troppo vicino al bersaglio: decide se arretrare (e in che direzione) solo circa 1 volta al secondo (u.bkT), non a ogni fotogramma
// arretra sotto 0,8×hold e smette a 0,95×hold · la direzione di fuga resta quella decisa fino alla decisione successiva
function tankBack(u,T,hd,dt){if((u.bkT=(u.bkT||0)-dt)<=0){u.bkT=.9+Math.random()*.3;u.bk=u.vd<hd*(u.bk?.95:.8);if(u.bk){const d=u.vd||1;u.bkx=-(T.x-u.x)/d;u.bky=-(T.y-u.y)/d}}return !!u.bk}
function groundAI(u,dt){const Ty=UT[u.k],T=u.T,x0=u.x,y0=u.y,hd=(u.hold||Ty.hold)*(u.pAg||1),sk=AI_STRAFE.has(u.k);let moving=false,sp=0,dgx=0,dgy=0,lat=false;
 if(u.st==2){
  let gx=u.vis?T.x:u.lkx,gy=u.vis?T.y:u.lky;
  if(sk&&u.dsT>0){u.dsT-=dt;u.vx=u.vy=0;dgx=u.dsx;dgy=u.dsy;moving=true;lat=true}   // scatto in corso: ha la precedenza su tutto
  else{
   if(sk){if(u.vis)strafeLeg(u,dt)}
   else if(!AI_TRACK.has(u.k)&&dodgeStep(u,dt,(u.fast?170:140)*GND_SPD,gx,gy)){dgx=DG.x;dgy=DG.y;moving=true}   // schivata: si somma al movimento, non lo sostituisce (il tank non schiva)
   if(u.vis&&u.vd<hd){
    if(sk){u.vx=u.vy=0;combatMove(u,T,Ty,hd,dt);dgx=DG.x;dgy=DG.y;moving=true;lat=true}   // nella fascia: spara correndo di lato
    else if(u.k===UK_TANK&&tankBack(u,T,hd,dt)){const S=Ty.spd*.9*(u.spm||1)*gSlow(u);u.vx=u.vy=0;dgx=u.bkx*S;dgy=u.bky*S;moving=true}   // carro troppo vicino: arretra in retromarcia sotto 0,8×hold, fino a 0,95×hold (come il mech che arretra sotto la sua fascia), la torretta continua a sparare
    else u.vx=u.vy=0}   // in posizione: si ferma e spara (si muove solo per schivare)
   else{
    if(u.role&&!u.fk&&u.vis&&u.vd>hd*1.3){ // fianco: punta a un lato del bersaglio, poi attacca da lì
     const ux=(T.x-u.x)/u.vd,uy=(T.y-u.y)/u.vd,F=hd+FLANK_OFF*(u.pFl||1);gx=T.x-uy*u.role*F;gy=T.y+ux*u.role*F;
     if(Math.hypot(gx-u.x,gy-u.y)<FLANK_OK)u.fk=1}
    else if(!u.vis&&Math.hypot(u.lkx-u.x,u.lky-u.y)<50)searchNext(u);
    if(u.sw>0&&!u.vis){u.sw-=dt;u.h+=Math.sin(G.t*2.5+u.id)*2*dt;u.vx=u.vy=0}   // ricerca: si ferma e si guarda attorno
    else{
     sp=(u.k==UK_MECH?(u.fast?Ty.fast:Ty.spd):Ty.spd)*(u.spm||1)*gSlow(u);
     followPath(u,gx,gy,sp,dt);moving=true;
     if(sk&&u.vis&&u.ssp>0){const d=u.vd||1,s=sp*u.ssp*AI_WEAVE*u.sd;dgx=-(T.y-u.y)/d*s;dgy=(T.x-u.x)/d*s}}}}   // si avvicina ondeggiando di lato
 }else if(u.st==0){ // pattuglia
  if(u.k==UK_ELITE&&MD&&MD.wp&&MD.wp.length){const w=MD.wp[(u.wi||0)%MD.wp.length];
   if(Math.hypot(w[0]-u.x,w[1]-u.y)<160)u.wi=((u.wi||0)+1)%MD.wp.length;followPath(u,w[0],w[1],110*GND_SPD*gSlow(u),dt);moving=true}
  else if(u.pat){followPath(u,u.pat[0],u.pat[1],(u.k==UK_MECH?62:45)*GND_SPD*gSlow(u),dt);moving=true}   // giro di pattuglia deciso dalla missione (Superarma: saPatrol)
  else if(u.rh||(u.hx-u.x)**2+(u.hy-u.y)**2>HOME_FAR*HOME_FAR){u.rh=(u.hx-u.x)**2+(u.hy-u.y)**2>HOME_NEAR*HOME_NEAR?1:0;   // lontano da casa (dopo una ricerca, o la squadra ha cambiato zona): ci torna seguendo il percorso
   if(u.rh){followPath(u,u.hx,u.hy,u.lshR?Ty.spd*VS_LEASH_RUN*(u.spm||1)*gSlow(u):(u.k==UK_MECH?50:u.k==UK_SNIP?40:35)*GND_SPD*gSlow(u),dt);moving=true}else{u.px=u.x;u.py=u.y;u.wt=0;u.lshR=0}}   // versus: il bot richiamato dal guinzaglio (lshR) torna a passo di marcia, non di pattuglia
  else{u.wt-=dt;if(u.wt<=0||Math.hypot(u.px-u.x,u.py-u.y)<30){u.wt=rnd(3,8);const a=Math.random()*TAU,d=rnd(100,350),px=clamp(u.hx+Math.cos(a)*d,100,WW-100),py=clamp(u.hy+Math.sin(a)*d,100,WH-100);if(!nav[ncell(px,py)]&&(!nfOn()||nfLine(u.x,u.y,px,py,nfR(u)))){u.px=px;u.py=py}}   // pattuglia: solo punti raggiungibili in linea retta
   stepTo(u,u.px,u.py,(u.k==UK_MECH?50:u.k==UK_SNIP?40:35)*GND_SPD*gSlow(u),dt);moving=true}}
 if(moving){
  dgx*=TEST_SPD;dgy*=TEST_SPD;u.x+=dgx*dt;u.y+=dgy*dt;u.vx+=dgx;u.vy+=dgy;   // la schivata (o la corsa laterale, o lo scatto) si somma al passo già fatto
  u._rot=0;separate(u,dt);if(AI_TRACK.has(u.k))aiTrack(u,x0,y0,dt);   // carro e APC: solo avanti lungo lo scafo, che prima ruota verso dove vuole andare (anche le spinte delle altre unità)
  push(u,Ty.pr);
  if(!(u.st==2&&u.vis)&&Math.hypot(u.vx,u.vy)>5){
   const tgtH=Math.atan2(u.vy,u.vx);
   u.h=aiTurn(u.h,tgtH,u.k===UK_TANK?AI_ROT_HULL:AI_ROT,dt)}}   // tank: scafo a 2/3, tutti gli altri a velocità piena
 // corsa laterale o scatto contro un muro (o la riva): cambia verso / lo scatto finisce
 if(lat){const want=Math.hypot(dgx,dgy)*dt;if(want>.5&&Math.hypot(u.x-x0,u.y-y0)<want*.35){if(u.dsT>0)u.dsT=0;else{u.sd=-u.sd;u.sT=rnd(.3,.8)}}}
 // bloccato: l'avanzamento reale (senza la schivata) è meno del 30% di quello voluto
 if(moving&&u.st==2&&sp>0&&!u._rot&&Math.hypot(u.x-x0-dgx*dt,u.y-y0-dgy*dt)<sp*TEST_SPD*dt*.3){   // sp è prima della scala: stepTo lo moltiplica per TEST_SPD
  u.stk+=dt;
  if(u.stk>1.2&&!u.rp){u.rp=1;u.path=null;u.pt=0}                                    // dopo 1,2 s: riplanifica (una volta)
  if(u.stk>2)u.bo=blockerAhead(u,u.vx-dgx,u.vy-dgy,Ty.pr+70)||u.blk}                 // dopo 2 s: individua l'ostacolo da distruggere
 else{u.stk=Math.max(0,u.stk-dt*2);if(u.stk<=0){u.rp=0;u.bo=null}}}
const k6=u=>u.k==UK_ELITE;
function flyerAI(u,dt){const T=u.T;let vx,vy;
 if(u.st==2&&T){const dx=T.x-u.x,dy=T.y-u.y,d=Math.hypot(dx,dy)||1;u.dn-=dt;if(u.dn<=0){u.dn=rnd(1.5,4);u.od=-u.od}
  const rd=clamp((d-(u.hold||UT[u.k].hold))*1.2,-200,260),tg=170*u.od;vx=dx/d*rd-dy/d*tg;vy=dy/d*rd+dx/d*tg;
  if(dodgeStep(u,dt,230,T.x,T.y)){vx+=DG.x;vy+=DG.y}}      // lo scatto si somma all'orbita
 else{u.px+=dt*.35;const hx=u.hx+Math.cos(u.px)*220-u.x,hy=u.hy+Math.sin(u.px)*220-u.y,hd=Math.hypot(hx,hy)||1;vx=hx/hd*110;vy=hy/hd*110}
 vx*=TEST_SPD;vy*=TEST_SPD;const k=Math.min(1,3*dt);u.vx+=(vx-u.vx)*k;u.vy+=(vy-u.vy)*k;u.x=clamp(u.x+u.vx*dt,20,WW-20);u.y=clamp(u.y+u.vy*dt,20,WH-20);
 if(Math.hypot(u.vx,u.vy)>15&&!(u.st==2&&u.vis))u.h=aiTurn(u.h,Math.atan2(u.vy,u.vx),AI_ROT,dt)}

function kamiAI(u,dt){const T=u.T,B=UT[UK_KAMI].boom;let gx=u.x,gy=u.y,sp=0;
 if(u.st==2){gx=u.vis?T.x:u.lkx;gy=u.vis?T.y:u.lky;sp=UT[UK_KAMI].spd;if(!u.vis&&Math.hypot(gx-u.x,gy-u.y)<50){sp=0;u.st=0}}
 else{u.wt-=dt;if(u.wt<=0||Math.hypot(u.px-u.x,u.py-u.y)<30){u.wt=rnd(3,8);const a=Math.random()*TAU,d=rnd(100,350);u.px=clamp(u.x+Math.cos(a)*d,100,WW-100);u.py=clamp(u.y+Math.sin(a)*d,100,WH-100)}gx=u.px;gy=u.py;sp=80}
 if(sp>0){const dx=gx-u.x,dy=gy-u.y,d=Math.hypot(dx,dy)||1;u.vx=dx/d*sp;u.vy=dy/d*sp;
  if(u.st==2&&dodgeStep(u,dt,160,gx,gy)){u.vx+=DG.x;u.vy+=DG.y}   // avanza verso il bersaglio e schiva insieme
  u.vx*=TEST_SPD;u.vy*=TEST_SPD;u.x=clamp(u.x+u.vx*dt,20,WW-20);u.y=clamp(u.y+u.vy*dt,20,WH-20);u.h=aiTurn(u.h,Math.atan2(dy,dx),AI_ROT,dt)}
 if(u.vis&&u.vd<B.trig){explode(u.x,u.y,B.r,B.dmg,T.z?1:0,u.id,true,1);u.dead=1;u.kb=-1}}// Swordman fuori portata della spada: un colpo singolo di mitraglia ogni SWD_GUN_CD s (stessa arma, danno e proiettile della mitraglia di tutti)
function swordGun(u,T){if(u.sgc>0||!u.vis)return;
 if((u.aimT||0)<diffAimTime(G.diff,u)*stlAim(T))return;   // stesso tempo di mira degli altri nemici (e stesso effetto dello stealth)
 const W=WEAPONS[W_MG],d=Math.hypot(T.x-u.x,T.y-u.y);if(d>=W.range)return;
 if(u.sge==null)u.sge=(Math.random()*2-1)*ENEMY_AIM_ERR*diffAiErr(G.diff)*Math.PI/180;   // errore: uno per colpo
 const ang=Math.atan2(T.y-u.y,T.x-u.x)+u.sge;
 if(Math.abs(ad(Math.atan2(T.y-u.y,T.x-u.x),u.h))>.15)return;   // spara solo quando è già girato verso il bersaglio (l'errore non conta per decidere se è girato)
 u.sgc=SWD_GUN_CD;u.sge=null;
 for(const b of fireWeapon(u,W_MG,ang,Math.min(W.range,d+12),T.z?1:0,UT[UK_SWD].r+4))addBullet(b,true);
 u.fl=.04;sfxAt(SFX_LIST.enemy,.35,u.x,u.y,40)}
// fendente di un'unità AI (swordman e mech): colpisce chi è a portata e nell'arco davanti, MAI gli altri nemici · true se il fendente è partito
const _sh=[];   // colpiti (riusato: niente array nuovi)
function aiSlash(u,dm){const R0=MELEE_R*MECH_SCALE,hits=_sh;hits.length=0;
 for(const q of TG){if(q===u||q.hp<=0||(G.vs?eSide(q)===uSide(u):q.k!=null&&!q.sec&&!q.plWingman&&!q.plTurret))continue;   // mai gli altri nemici (versus: mai il proprio lato)
  const er=eRad(q),dx=q.x-u.x,dy=q.y-u.y,d=Math.hypot(dx,dy);
  if(d<=R0+er&&(d<=er+6||Math.abs(ad(Math.atan2(dy,dx),u.h))<=MELEE_ARC)&&(d<=er+6||!losBlocker(u.x,u.y,q.x,q.y,er)))hits.push(q)}
 if(!hits.length)return false;
 slashes.push({id:u.id,a:u.h,t:0,life:.22,sc:MECH_SCALE});sfxAt(SFX_LIST.melee,.8,u.x,u.y,100);
 if(NET.on)bcast({t:'sl',id:u.id,a:u.h,sc:MECH_SCALE});
 const bs=slashBlocks(u.x,u.y,u.id,-1,R0);
 if(bs){plasmaRefund(bs,true);impact(u.x,u.y,'#e6f6ff')}   // parato da un fendente in corso: il fendente parte lo stesso ma non fa danno
 else for(const q of hits){if(q===MD.bt){if(MD.mb&&!MD.mb.dead)damageObs(MD.mb,dm,u.id)}else damage(q,dm,u.id)}
 hits.length=0;return true}
// Swordman: corre addosso al bersaglio e, ogni SWD_CD s, colpisce con la spada chi è a portata (giocatori, alleati, wingman, torrette, edificio da difendere)
function swordAI(u,dt){const T=u.T;u.swc=Math.max(0,(u.swc||0)-dt);u.sgc=Math.max(0,(u.sgc||0)-dt);
 if(T&&u.vis)u.h=aiTurn(u.h,Math.atan2(T.y-u.y,T.x-u.x),AI_ROT*1.5,dt);   // si gira verso il bersaglio (un po' più in fretta degli altri)
 if(T&&Math.hypot(T.x-u.x,T.y-u.y)>MELEE_R*MECH_SCALE+eRad(T)){swordGun(u,T);return}   // bersaglio fuori portata della spada: pistola
 if(u.swc>0)return;
 if(aiSlash(u,MELEE_DMG*SWD_DMG))u.swc=SWD_CD}
// Mech nemico: se il bersaglio è a portata di lama, SOLO mentre non spara (pausa fra due raffiche o ricarica) e ogni AI_MEL_CD s (tempi variabili) tira un fendente
function mechMelee(u,dt){if((u.mlc-=dt)>0)return;const T=u.T;
 if(!u.vis||!T||T.hp<=0||!(u.bp>0||(u.ws&&u.ws.rl>0)))return;
 const dx=T.x-u.x,dy=T.y-u.y,R=MELEE_R*MECH_SCALE+eRad(T);if(dx*dx+dy*dy>R*R)return;
 u.h=Math.atan2(dy,dx);   // il fendente parte verso il bersaglio
 if(aiSlash(u,MELEE_DMG*AI_MEL_DMG))u.mlc=rnd(AI_MEL_CD[0],AI_MEL_CD[1])}
// ===== ALIENI (missione Arma biologica): stessa AI di terra dei nemici (percorsi, inseguimento), poi mischia o colpo a distanza =====
// mischia: stesso sistema del fendente dei nemici (aiSlash), con danno, attesa e portata del tipo (UT[k].aln) e un disegno proprio (drawSlash: sl.al)
function alnAI(u,dt){const Ty=UT[u.k],M0=Ty.aln;groundAI(u,dt);alnOut(u);
 if(M0&&Math.hypot(u.vx,u.vy)>5)u.h=aiTurn(u.h,Math.atan2(u.vy,u.vx),AI_ROT*1.5,dt);   // mostri da mischia: guardano dove vanno anche quando inseguono un bersaglio visibile (non hanno la mira di aiShoot che li gira)
 if(!M0){if(u.st==2&&u.T)aiShoot(u,dt);return}                      // sputacido e bolla: colpo a distanza (W_ACID, W_PLSM)
 if((u.mlc-=dt)>0)return;
 const R0=Ty.ra+M0.rch*ALN_US,T=u.T;   // Ty.ra: portata del morso, indipendente dal raggio d'impatto (scaleSet in AGconf.js)
 if(u.st==2&&T&&u.vis&&T.hp>0){const dx=T.x-u.x,dy=T.y-u.y,R=R0+eRad(T);
  if(dx*dx+dy*dy<=R*R){u.h=Math.atan2(dy,dx);if(alnSlash(u,M0.dmg,R0)){u.mlc=M0.cd*rnd(.85,1.15);return}}}
 if(u.stk>2&&u.bo&&!u.bo.dead&&!u.bo.ind&&Math.hypot(u.bo.x-u.x,u.bo.y-u.y)<R0+u.bo.r+20){alnFx(u,Math.atan2(u.bo.y-u.y,u.bo.x-u.x),R0);damageObs(u.bo,M0.dmg,u.id);u.mlc=M0.cd;return}   // bloccato: azzanna l'ostacolo
 if(civBite(u,R0)){u.mlc=M0.cd;return}                                 // passanti a portata: li attacca (gli alieni attaccano tutti)
 u.mlc=.3}                                                              // niente a portata: si riprova fra 0,3 s (niente controlli a ogni fotogramma)
function alnFx(u,a,R0){slashes.push({id:u.id,a,t:0,life:.26,sc:R0/MELEE_R,al:u.k});if(NET.on)bcast({t:'sl',id:u.id,a,sc:R0/MELEE_R,al:u.k});sfxAt(SFX_LIST.melee,.55,u.x,u.y,90)}
function alnSlash(u,dm,R0){const hits=_sh;hits.length=0;
 for(const q of(ANY_ALN?TGA:TG)){if(q===u||q.hp<=0||q.aln||q.k===UK_AST||(!ANY_ALN&&q.k!=null&&!q.sec&&!q.plWingman&&!q.plTurret&&!q.pol&&!q.nav))continue;   // mai gli altri alieni; sì giocatori, alleati, wingman, torrette, poliziotti e (TGA) ogni altra unità: guardie, dirigibili armati, nemici
  const er=eRad(q),dx=q.x-u.x,dy=q.y-u.y,d=Math.hypot(dx,dy);
  if(d<=R0+er&&(d<=er+6||Math.abs(ad(Math.atan2(dy,dx),u.h))<=MELEE_ARC)&&(d<=er+6||!losBlocker(u.x,u.y,q.x,q.y,er)))hits.push(q)}
 if(!hits.length)return false;
 alnFx(u,u.h,R0);
 const bs=slashBlocks(u.x,u.y,u.id,-1,R0);
 if(bs){plasmaRefund(bs,true);impact(u.x,u.y,'#e6f6ff')}               // parato da un fendente del giocatore, come per i nemici
 else for(const q of hits){if(q===MD.bt){if(MD.mb&&!MD.mb.dead)damageObs(MD.mb,dm,u.id)}else damage(q,dm,u.id)}
 hits.length=0;return true}
// passante (omino a piedi) a portata del morso: lo uccide (griglia dei civili: poche celle)
function civBite(u,R){if(!CIV.n)return false;civGrid();const x0=clamp((u.x-R)/CVG|0,0,CVGW-1),x1=clamp((u.x+R)/CVG|0,0,CVGW-1),y0=clamp((u.y-R)/CVG|0,0,CVGH-1),y1=clamp((u.y+R)/CVG|0,0,CVGH-1);
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let i=CIV.gh[cy*CVGW+cx];i>=0;i=CIV.gn[i]){if(CIV.d[i]||CIV.k[i])continue;
  const dx=CIV.X[i]-u.x,dy=CIV.Y[i]-u.y;if(dx*dx+dy*dy>(R+CIV_RP)*(R+CIV_RP))continue;u.h=Math.atan2(dy,dx);alnFx(u,u.h,R);civKill(i,u.id);return true}
 return false}
// nessuno attraversa l'asteroide: chi ci finisce dentro viene spinto fuori (alieni qui, giocatore locale in anim della missione)
function alnOut(u){const a=MS.au;if(!a||a.dead)return;const dx=u.x-a.x,dy=u.y-a.y,R=UT[UK_AST].r*.82+UT[u.k].pr;if(dx>R||dx<-R||dy>R||dy<-R)return;const d=Math.hypot(dx,dy)||1;if(d<R){u.x=a.x+dx/d*R;u.y=a.y+dy/d*R}}
// Dirigibile: lento, vola dritto sopra tutto (niente percorsi né collisioni); la torretta ruota per conto suo (u.thr, vedi aiShoot)
function blimpAI(u,dt){const Ty=UT[u.k],T=u.T;let gx=u.px,gy=u.py,sp=0;
 if(u.cjs)for(const j of u.cjs)if(!j.dead){j.hx=u.x;j.hy=u.y}   // portaerei volante: i suoi caccia le girano attorno anche mentre si sposta
 if(u.st==2){
  const tg=u.vis?T:{x:u.lkx,y:u.lky};gx=tg.x;gy=tg.y;
  if(u.vis&&u.vd<(u.hold||Ty.hold))sp=0;                        // in posizione: resta fermo e spara
  else if(!u.vis&&Math.hypot(gx-u.x,gy-u.y)<50)sp=0;            // all'ultimo punto noto: aspetta (think() lo riporta in pattuglia quando lkt scade)
  else sp=Ty.spd*(u.spm||1)}
 else{u.wt-=dt;if(u.wt<=0||Math.hypot(u.px-u.x,u.py-u.y)<30){u.wt=rnd(3,8);const a=Math.random()*TAU,d=rnd(100,350);u.px=clamp(u.hx+Math.cos(a)*d,100,WW-100);u.py=clamp(u.hy+Math.sin(a)*d,100,WH-100)}gx=u.px;gy=u.py;sp=35}   // pattuglia attorno al punto di partenza
 if(sp>0){const a=Math.atan2(gy-u.y,gx-u.x);sp*=Math.max(.2,Math.cos(ad(a,u.h)));stepTo(u,gx,gy,sp,dt);u.x=clamp(u.x,40,WW-40);u.y=clamp(u.y,40,WH-40);u.h=aiTurn(u.h,a,BLM_ROT,dt)}   // lo scafo gira piano verso la meta (BLM_ROT) e intanto rallenta: riprende velocità man mano che il muso si allinea
 else u.vx=u.vy=0}
// ===== Wingman: segue il proprietario in formazione, in volo e a terra (stessi cerchi, wingRing) =====
// A terra niente percorsi: linea retta verso il proprio posto, gli ostacoli lo fanno scivolare (push); se resta indietro oltre WING_LEASH
// fa uno SCATTO verso il giocatore che attraversa tutto (edifici, alberi, rocce), con le scie del giocatore (dashFx in AGrender.js), e atterra su un punto libero.
// Si ferma a combattere solo se il giocatore è entro WING_LEASH. Separazione minima fra wingman dello stesso proprietario.
// Formazione: cerchi attorno al giocatore. Il primo posto è dietro (opposto alla direzione di marcia), poi alternati a destra e a sinistra
// fino a chiudere il cerchio davanti; finito lo spazio si passa a un cerchio più grande (raggi WING_R0 + WING_RD per cerchio, posti distanti WING_SP)
const WING_R0=90,WING_RD=70,WING_SP=70;
const WING_LEASH=300,WING_V=1.15,WING_DASH_V=1050,WING_DASH_T=.7,WING_CHK=1,WING_GIVE=68;   // distanze e velocità ×US (all'aperto la metà: guinzaglio 150 px, interni 300) · WING_V = velocità a terra rispetto al Grunt · scatto: velocità (px/s), durata massima · WING_CHK = ogni quanti secondi si controlla se scattare · WING_GIVE = distanza a cui il wingman si fa da parte davanti a un giocatore
// punto libero vicino a (x,y) per atterrare dopo uno scatto (spirale breve); null = nessuno
function wingLand(x,y,r){const ok=(a,b)=>a>40&&b>40&&a<WW-40&&b<WH-40&&clearAt(a,b,r)&&!(M.VD&&!M.hi&&typeof xVoid==='function'&&xVoid(a,b,r));
 if(ok(x,y))return[x,y];for(let d=12*US;d<=150*US;d+=12*US)for(let k=0;k<10;k++){const a=k*TAU/10+d,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(ok(px,py))return[px,py]}return null}
// INSEGUITORE SEMPLICE (wingman a terra, VIP delle missioni 2 e 10) · niente percorsi: due funzioni
// followDash: ogni WING_CHK s controlla se v è oltre WING_LEASH dal giocatore T: se sì scatta verso (tx,ty) attraversando tutto, poi atterra su un punto libero (raggio r)
//             true = sta scattando (il chiamante non muove altro in questo fotogramma)
function followDash(v,tx,ty,T,dt,r){
 if(!(v.wds>0)){if(v.wdc==null)v.wdc=Math.random()*WING_CHK;v.wdc-=dt;if(v.wdc>0)return false;v.wdc=WING_CHK;   // distanza controllata una volta ogni WING_CHK s (sfasata fra un inseguitore e l'altro)
  if(Math.hypot(T.x-v.x,T.y-v.y)<=WING_LEASH*US)return false;v.wds=WING_DASH_T}
 v.wds-=dt;const dx=tx-v.x,dy=ty-v.y,d=Math.hypot(dx,dy),sp=WING_DASH_V*US,st=Math.min(d,sp*dt);
 if(d>1){v.vx=dx/d*sp;v.vy=dy/d*sp;v.x+=dx/d*st;v.y+=dy/d*st;if(!(v.vis&&v.T))v.h=Math.atan2(dy,dx)}
 if(d<=8*US||v.wds<=0){v.wds=0;v.vx=v.vy=0;const L=wingLand(v.x,v.y,r)||wingLand(T.x,T.y,r);if(L){v.x=L[0];v.y=L[1]}}
 v.x=clamp(v.x,20,WW-20);v.y=clamp(v.y,20,WH-20);return true}
// followStep: linea retta verso (tx,ty) a velocità sp (in acqua rallenta come il Grunt); gli ostacoli lo fanno scivolare (push di raggio r) · true = si è mosso
function followStep(v,tx,ty,sp,r,dt){const dx=tx-v.x,dy=ty-v.y,d=Math.hypot(dx,dy);if(d<=4*US){v.vx=v.vy=0;return false}
 sp*=inWater(v.x,v.y,0)&&!onBridge(v.x,v.y)?WATER_SLOW:1;const st=Math.min(d,sp*dt);
 v.vx=dx/d*sp;v.vy=dy/d*sp;v.x+=dx/d*st;v.y+=dy/d*st;if(!(v.vis&&v.T))v.h=aiTurn(v.h||0,Math.atan2(dy,dx),AI_ROT,dt);
 push(v,r,1);return true}
function wingRing(x,y,h,idx){let k=0,j=idx,cap;
 for(;;){cap=Math.max(1,Math.floor(TAU*(WING_R0+k*WING_RD)/WING_SP));if(j<cap)break;j-=cap;k++}   // anello k e posto j nell'anello
 const R=(WING_R0+k*WING_RD)*US,m=Math.ceil(j/2),a=h+Math.PI+(j%2?m:-m)*TAU/cap;           // j: 0 dietro, 1 e 2 ai lati, … l'ultimo davanti
 return[x+Math.cos(a)*R,y+Math.sin(a)*R]}
function wingmanAI(u,dt){
 const owner=(u.owner==null||u.owner===NET.id)?P:others[u.owner];
 if(!owner){if(!u.dead){u.hp=0;u.dead=1;u.kb=-1}return}   // proprietario uscito dalla partita: il wingman sparisce
 if(owner.hp<=0){   // leader a terra o morto: resta dov'è e combatte da solo (aiShoot spara se vede un nemico); quando il leader si rialza torna in formazione
  if(u.z){u.z=0;u.path=null;u.pt=0;push(u,16*US,1)}   // se volava col leader, atterra fuori dagli ostacoli
  u.vx=u.vy=0;return}
 const Ty=UT[u.k];
 // Player in Air: anche il wingman vola (strato aereo, z=1) e lo segue in linea retta, senza percorso A* né collisioni
 if(owner.air){
  if(!u.z){u.z=1;u.path=null;u.pt=0;u.stk=0;u.gh=0;u.wds=0}
  let n=0,idx=0;for(const v of units)if(v.plWingman&&v.owner===u.owner&&!v.dead){if(v===u)idx=n;n++}
  const[tx,ty]=wingRing(owner.x,owner.y,owner.h||0,idx);const oh=owner.h||0;   // posto in cerchio attorno al giocatore, a partire da dietro
  const dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy);
  if(d>4){const sp=Math.min(d*4,AIR_V*1.2*TEST_SPD),st=Math.min(d,sp*dt);u.vx=dx/d*sp;u.vy=dy/d*sp;u.x+=dx/d*st;u.y+=dy/d*st;if(!(u.vis&&u.T))u.h=aiTurn(u.h,d>40?Math.atan2(dy,dx):oh,AI_ROT,dt)}
  else{u.vx=u.vy=0}
  u.x=clamp(u.x,20,WW-20);u.y=clamp(u.y,20,WH-20);return}
 if(u.z){u.z=0;u.wds=0;push(u,16*US,1)}   // il proprietario è atterrato: anche il wingman torna a terra, fuori dagli ostacoli
 const lim=WING_LEASH*US,dO=Math.hypot(owner.x-u.x,owner.y-u.y);
 let n=0,idx=0;for(const v of units)if(v.plWingman&&v.owner===u.owner&&!v.dead){if(v===u)idx=n;n++}
 const mh=owner.vid>=0?(owner.h||0):(owner.mh!=null?owner.mh:(owner.h||0)),[tx,ty]=wingRing(owner.x,owner.y,mh,idx);   // a terra "dietro" = opposto alla direzione di marcia
 if(followDash(u,tx,ty,owner,dt,(Ty.pr||18)*US))return;   // rimasto oltre il guinzaglio: scatto attraverso tutto (o scatto in corso)
 // in combattimento: fermo a sparare solo con il giocatore entro il guinzaglio (altrimenti lo segue sparando: aiShoot gira anche in movimento)
 if(u.vis&&u.T&&u.vd<(u.hold||Ty.hold||320)*1.2&&dO<lim)u.vx=u.vy=0;
 else if(!followStep(u,tx,ty,GRUNT_V*WING_V*TEST_SPD,16*US,dt)&&!(u.vis&&u.T))u.h=aiTurn(u.h,owner.fa!=null?owner.fa:mh,AI_ROT*.5,dt);   // al suo posto: guarda dove guarda il giocatore
 // separazione: due wingman dello stesso proprietario non si sovrappongono
 for(const v of units){if(v===u||!v.plWingman||v.owner!==u.owner||v.dead||v.z)continue;
  const ex=u.x-v.x,ey=u.y-v.y,dd=Math.hypot(ex,ey)||1,min=55*US;
  if(dd<min){const k=(min-dd)/dd*.5;u.x+=ex*k;u.y+=ey*k;v.x-=ex*k;v.y-=ey*k}}
 // giocatori a terra che gli vengono addosso: il wingman si fa da parte (il giocatore non viene più fermato dai wingman, AGgame.js)
 for(const q of AI_PL){if(q.z||q.vid>=0)continue;const ex=u.x-q.x,ey=u.y-q.y,dd=Math.hypot(ex,ey),g=WING_GIVE*US;if(dd<g&&dd>.1){u.x+=ex/dd*(g-dd);u.y+=ey/dd*(g-dd)}}
 push(u,16*US,1);   // fuori da muri, edifici, alberi e rocce
}
// ===== ciclo principale dell'AI (solo singolo/host) =====
let AI_PL=[];   // giocatori vivi del fotogramma (per il LOD in think)
function aiUpdate(fdt){
 const pl=plist();AI_PL=pl;if(ROAM.length)roamStep(fdt);if(!M.hi&&!nfOn())nfBuild();   // esterni: campo dello spazio libero (di solito è già pronto dal caricamento)
 // liste dei bersagli: si riempiono sempre gli stessi array (niente array nuovi a ogni fotogramma)
 TG.length=0;for(const q of pl)if(!(q.vid>=1000))TG.push(q);   // chi è dentro una torretta: i nemici mirano alla torretta

 if(G.mode==1){for(const u of units)TG.push(u)}else{for(const a of allyList())if(!a.noTg)TG.push(a);if(G.vs)for(const u of units)if(!u.dead&&u.hp>0&&!u.pol&&!u.nav&&(u.k<UK_HUM||u.st==2))TG.push(u)}   // versus: tutte le unità (il lato lo sceglie think)   // noTg: alleato che i nemici non prendono di mira (camion della missione 12 prima del furto)
 // Wingman: alleato del giocatore in ogni modalità, i nemici lo devono poter attaccare
 if(!G.vs)for(const u of units)if(u.plWingman&&!u.dead&&u.hp>0)TG.push(u);
 // TGE = nemici: SEMPRE popolato (servono alle torrette del giocatore, oltre che alle guardie della missione 8)
 TGE.length=0;for(const u of units)if(!u.dead&&!u.sec&&(!u.nav||u.cj)&&(u.k<UK_HUM||u.st==2))TGE.push(u);   // anche i jet della portaerei: le guardie e le torrette dei giocatori li abbattono   // omini nemici (infiltrati/guardie) solo se hanno estratto l'arma
 if(Mi().defend&&G.mode!=1){
  const B8=MD.bt;if(B8&&MD.mb&&!MD.mb.dead){B8.hp=MD.mb.hp;TG.push(B8)}
  if(!G.vs)for(const u of units)if(u.sec&&!u.dead&&u.hp>0&&!u.plTurret)TG.push(u)
 }
 // Torrette del giocatore: sempre attaccabili dai nemici, in qualsiasi modalità
 if(!G.vs)for(const u of units)if(u.plTurret&&!u.dead)TG.push(u);
 // Poliziotti: i nemici li attaccano; loro attaccano tutti (giocatori, alleati, nemici, wingman, torrette) tranne gli altri poliziotti
 TGP.length=0;let anyP=false;for(const u of units)if((u.pol||u.nav)&&!u.dead){anyP=true;break}
 if(anyP){for(const q of pl)if(!(q.vid>=1000))TGP.push(q);for(const a of allyList())TGP.push(a);for(const u of units)if(!u.dead&&!u.pol&&!u.nav&&(u.k<UK_HUM||u.st==2))TGP.push(u)}   // anche le navi militari sveglie attaccano tutti
 if(G.mode!=1&&anyP)for(const u of units)if((u.pol||u.nav)&&!u.dead)TG.push(u);
 // Alieni (Arma biologica): sono nemici di tutti. Attaccano anche guardie delle caserme, dirigibili armati e ogni altra unità; queste attaccano loro
 TGA.length=0;TGX.length=0;ANY_ALN=false;if(G.mode!=1)for(const u of units)if(u.aln&&!u.dead){ANY_ALN=true;break}
 if(ANY_ALN){for(const q of TG)TGA.push(q);for(const u of units)if(!u.dead&&u.hp>0&&!u.aln&&u.k!==UK_AST&&!u.sec&&!u.pol&&!u.nav&&!u.plWingman&&!u.plTurret&&(u.k<UK_HUM||u.st==2))TGA.push(u);   // (giocatori, alleati, poliziotti, wingman e torrette sono già in TG)
  for(const q of TG)TGX.push(q);for(const u of units)if(u.aln&&!u.dead&&u.hp>0)TGX.push(u)}
 ugBuild();   // griglia delle unità per la separazione
 for(const u of units){if(u.dead)continue;
 if(u.sob&&(!u.ob||u.ob.dead)){u.dead=1;if(u.kb==null)u.kb=-1;continue}   // scafo affondato: l'unità della nave sparisce
 let dt=fdt;
 if(u.lod&&(u.st==0||(u.aln&&!u.vis))){u.la+=fdt;if(u.la<LOD_STEP)continue;dt=u.la;u.la=0}   // LOD: in pattuglia lontano da tutti i giocatori, un aggiornamento ogni LOD_STEP s con il tempo accumulato
 u.fl=Math.max(0,u.fl-dt);u.pt-=dt;u.shout-=dt;if(u.dis>0){u.dis-=dt;continue}
 if(u.shd){if(SCP)continue;u.shd=0}                                       // dentro lo scudo acceso (Superarma): in attesa
 if(u.frz)continue;                                                       // congelata dalla missione (accerchiamento dell'Evasione): ferma, non spara, non pensa
 if(u.ws)tickWS(u.ws,u.bw!=null?u.bw:UT[u.k].w,dt);if(u.ws2)tickWS(u.ws2,UT[u.k].w2,dt);if(u.ws3)tickWS(u.ws3,UT[u.k].w3,dt);
 if(u.rg&&u.hp<u.mhp)u.hp=Math.min(u.mhp,u.hp+u.rg*dt);                 // rigenerazione del bot
 if(u.shs){u.sg=Math.max(0,(u.sg||0)-dt);for(let i=0;i<u.shs.length;i++)if(u.shs[i]>0)u.shs[i]=Math.max(0,u.shs[i]-dt)}   // ricarica degli scudi
 if(u.revive)for(let i=0;i<u.revive.length;i++)if(u.revive[i]>0)u.revive[i]=Math.max(0,u.revive[i]-dt);   // ricarica della rianimazione
 if(UT[u.k].inert)continue;   // asteroide alieno: niente movimento, pensieri né colpi (solo la ricarica degli scudi qui sopra)
 if(u.slp){const q=pl.length?pl.reduce((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)<Math.hypot(b.x-u.x,b.y-u.y)?a:b):null;if(q&&Math.hypot(q.x-u.x,q.y-u.y)<650)u.slp=0;else continue}
 
 // Se l'unità vede il bersaglio in stato di caccia, accumula tempo di mira; altrimenti si azzera
 if(u.vis&&u.T&&u.st==2){const cap=diffAimTime(G.diff,u)*stlAim(u.T)+AIM_CAP;if((u.aimT||0)<cap)u.aimT=Math.min(cap,(u.aimT||0)+dt)}   // sale mentre vede il bersaglio, fino a soglia + AIM_CAP (gli alleati partono da 999: restano pronti)
 else u.aimT=Math.max(0,(u.aimT||0)-dt*diffAimDecay(G.diff));   // non ti vede: il contatore cala (più in fretta alle difficoltà basse)

 if(u.aw&&!u.z&&u.stk>25)waveUnstick(u);   // nemico d'ondata incastrato da più di 25 s: riappare più vicino al suo obiettivo
 u.th-=dt;if(u.th<=0){u.th=.2+Math.random()*.1;u.thT=u.th>0?.25:.25;think(u)}
   if(u.plWingman){
   if(u.vis&&u.st<2){u.st=2;u.fk=0;u.path=null;u.pt=0}   // niente attesa di reazione per un alleato
   wingmanAI(u,dt);
   if(u.T&&u.vis)aiShoot(u,dt);
   continue;
  }
  if(u.k>=UK_HUM){humanAI(u,dt);continue}
  if(u.aln){alnAI(u,dt);continue}
  if(u.k===UK_SHIP){if(u.nav){u.hp=u.ob.hp;u.mhp=u.ob.m}if(u.st==2&&u.T)aiShoot(u,dt);continue}   // nave militare: la vita è quella dello scafo
  if(u.k==UK_TUR){if(u.nav&&u.ob){u.hp=u.ob.hp;u.mhp=u.ob.m}if(u.st==2&&u.T)aiShoot(u,dt);continue}   // torretta di una torre del castello: la vita è quella della torre
  if(u.k==UK_JET)flyerAI(u,dt);else if(u.k==UK_KAMI){kamiAI(u,dt);continue}else if(u.k===UK_BLIMP)blimpAI(u,dt);else groundAI(u,dt);
  if(u.st==2&&u.T){if(u.k===UK_SWD)swordAI(u,dt);else{if(u.k===UK_MECH&&(!u.sec||aiStat(u)))mechMelee(u,dt);aiShoot(u,dt)}}}   // mech nemici: mischia nelle pause fra le raffiche
 if(SCP)for(const u of units)if(!u.shd&&!u.dead&&u.k!==UK_SHIP)shPush(u,UT[u.k].pr||UT[u.k].r||14);   // scudo della Superarma: nessuno lo attraversa, nemmeno in volo
 for(let n=0;n<2&&PQ.length;n++){const u=PQ.shift();u.pq=0;if(u.dead)continue;const p=nfOn()?nfPath(u.x,u.y,u.gx,u.gy,nfR(u)):navPath(u.x,u.y,u.gx,u.gy);
  u.path=p;u.pi=0;const l=p[p.length-1];u.np=Math.hypot(l[0]-u.gx,l[1]-u.gy)>200}}

// ===== missioni: tutte in AGmis.js (registro, parti comuni, un blocco per missione) =====
const DM={sc:{},rq:[]};
// file di partenza attorno a START (seguono la rotazione della base); la zona non è sgombrata: ogni posto finito in un ostacolo o in acqua scala al punto libero più vicino
const spawnAt=id=>{const a=baseXY(200,200),b=baseXY(200+(id%5)*48,200+((id/5)|0)*48);return freeNear(START[0]+b[0]-a[0],START[1]+b[1]-a[1],26)};
const dSt=o=>Math.hypot(o.x-START[0],o.y-START[1]);
const isTown=s=>s.k=='g'||s.k=='r'||s.k=='l';
function finish(v,txt){if(G.over)return;if(G.vs)txt=vsName(v==2?0:1)+' VINCE · '+txt;G.over=v;G.overMsg=txt;MS.st=v==2?1:2;rainLoopStop();windLoopStop();campFinish(v);if(NET.on&&NET.host)bcast({t:'over',v,m:txt,c:campPack()})}
function announce(t){say(t);if(NET.on&&NET.host)bcast({t:'say',m:t})}

// ===== deathmatch =====
const dmKey=id=>{if(id==null||id<0)return null;if(id<1000)return'p'+id;const u=units.find(v=>v.id===id);return u&&u.dm?'b'+u.bi:u&&u.owner!=null?'p'+u.owner:null};   // torretta o wingman: l'uccisione va al giocatore proprietario
function dmEnsure(key,name){return DM.sc[key]||(DM.sc[key]={n:name,k:0,d:0})}
function dmCredit(killer,vkey,vname){if(G.mode!=1)return;const v=dmEnsure(vkey,vname);v.d++;const kk=dmKey(killer);
 if(kk&&kk!==vkey){const s=DM.sc[kk]||dmEnsure(kk,kk[0]=='p'?(killer==NET.id?P.name:(others[killer]&&others[killer].name)||'Pilota'):'BOT');s.k++;
  if(s.k>=DM_LIMIT&&!G.over){const me=dmKey(NET.id);finish(kk===me?2:1,s.n+' vince il deathmatch ('+s.k+' uccisioni)')}}}
function dmPoint(){ // punto di rinascita più lontano da tutti, tra alcuni a caso
 const all=plist().concat(units);let best=M.dm[0],bd=-1;
 for(let i=0;i<6;i++){const p=M.dm[Math.random()*M.dm.length|0],d=all.reduce((m,q)=>Math.min(m,Math.hypot(q.x-p[0],q.y-p[1])),1e9);if(d>bd){bd=d;best=p}}
 return best}
function dmInit(){DM.sc={};DM.rq=[];dmEnsure('p'+NET.id,P.name);populateDM();units.forEach(u=>{if(u.bi==null)u.bi=+u.name.slice(4);dmEnsure('b'+u.bi,u.name)})}
function dmTick(dt){for(let i=DM.rq.length-1;i>=0;i--){const r=DM.rq[i];r.t-=dt;if(r.t>0)continue;DM.rq.splice(i,1);
 if(G.duel>=0){const du=DUEL_UNITS[G.duel]||DUEL_UNITS[0],p=duelPoint(),u=mkUnit(du.k,p[0],p[1],-1,{du});u.name=r.name;u.bi=r.bi;u.dm=1;if(u.k===UK_POL)u.st=2;fxSpawn(p[0],p[1],'#ff9a3a',10,true);continue}
 const p=dmPoint(),u=mkUnit(UK_MECH,p[0],p[1],-1);u.name=r.name;u.bi=r.bi;u.ci=(Math.random()*COLS.length)|0;u.dm=1;botLoadout(u);fxSpawn(p[0],p[1],'#ff9a3a',10,true)}}
const dmPack=()=>Object.entries(DM.sc).map(([k,v])=>[k,v.n,v.k,v.d]);
const dmUnpack=a=>{for(const[k,n,kk,d]of a)DM.sc[k]={n,k:kk,d}};

// ===== vita dei giocatori e delle unità (host/singolo) =====
// macchia lasciata da un'unità morta: la usano l'host/singolo (onUnitDead) e i client (Handlers.snap in AGnet.js), così tutti la vedono uguale
const OIL_K=new Set([UK_TUR,UK_JET,UK_KAMI,UK_TANK,UK_BLIMP,UK_APC]);   // tipi che lasciano olio + sangue: torretta, jet, kamikaze, carro pesante, dirigibile, APC (il cecchino resta col sangue)
function deathMark(u){if(isAln(u.k)||u.k===UK_AST){alnGoo(u);return}   // alieni: macchia di liquido alieno (niente pezzi né carcassa) · asteroide: le macerie le disegna la missione
 if(dthStart(u)){if(u.burn>0)burnRem(u.x,u.y,UT[u.k].r*.8,10);return}   // animazione di morte (AGart.js): la macchia la lascia lei, dove il corpo si ferma
 if(u.k===UK_BLIMP){if(blfUnit(u))return;sfxAt(SFX_LIST.crash,.8,u.x,u.y,80)}   // dirigibile: precipita (blfDraw in AGveh.js), crollo e relitto arrivano quando tocca terra · altrimenti subito il suono del crollo
 pcsUnit(u);const k=u.k;if(!u.sob&&!(k===UK_BLIMP&&blmWreckU(u))){   // pcsUnit: l'unità va in pezzi (AGart.js)
 const hum=k>=UK_HUM,oil=OIL_K.has(k),veh=oil&&k!==UK_BLIMP;   // carcassa: umanoidi, mezzi (non il dirigibile: troppo grande) e mech
  makeBlood(u.x,u.y,hum?CIV_SP:veh?Math.max(2,UT[k].r/(12*US)):2.5,oil,hum?1:veh?2:oil?0:3,u.h)}   // mezzi: carcassa lunga quanto il mezzo (60% della macchia)
 if(u.burn>0)burnRem(u.x,u.y,UT[u.k].r*.8,10)}   // omini: stessa macchia dei civili; mech: 2.5 · mezzi di OIL_K: olio + sangue · nave: niente · morta mentre bruciava: il resto continua a bruciare
function onUnitDead(u){blastFx(u); deathMark(u);turEject(u);
 if(u.vc!=null&&CIV_VT[u.vc]&&CIV_VT[u.vc].one)boxAdd(u.x,u.y,'van');   // portavalori distrutto: sul relitto resta la cassa (AGgame.js)
 if(G.mode!=1&&u.kb>=0&&u.kb<1000){const k=u.kb===NET.id?P:others[u.kb];if(k)k.kills=(k.kills|0)+1}   // uccisione di un nemico
 if(u.dm&&G.mode==1){const key='b'+u.bi;dmCredit(u.kb,key,u.name);DM.rq.push({t:DM_RESPAWN,bi:u.bi,name:u.name})}}
// ===== cooperativa in rete: mech incapacitato =====
// un alleato vivo che gli sta accanto REVIVE_T secondi lo rimette in piedi con metà vita; se si allontana la barra scende al doppio della velocità
const REVIVE_R=90,REVIVE_T=3;
function reviveTick(q,dt){
 const near=plist().some(a=>a!==q&&Math.hypot(a.x-q.x,a.y-q.y)<REVIVE_R);
 q.rv=clamp((q.rv||0)+(near?dt/REVIVE_T:-dt/REVIVE_T*2),0,1);
 if(q.rv>=1){q.rv=0;q.hp=(q.hpMax||100)*.5;q.dd=0;q.shs=(q.shs||[]).map(()=>0);
  fxSpawn(q.x,q.y,'#ffc400',16,true,40*US);sfxAt(SFX_LIST.toGrunt,.7,q.x,q.y,80);announce(q.name+' è di nuovo in piedi!')}}
function lifeTick(dt){
 for(const q of[P,...Object.values(others)]){
  if(q.hp>0){q.rs=null;q.rv=0;if(q.dd)q.dd=0;continue}
  const coopNet=NET.on&&G.mode!=1&&!G.vs;                                      // cooperativa in rete: non si rinasce, si resta incapacitati
  if(!q.dd){q.dd=1; makeBlood(q.x, q.y, 2.5); if(coopNet){q.air=false;q.z=0;q.vx=q.vy=0;q.rv=0;fxSpawn(q.x,q.y,'#ff5a4a',16,true,40*US);sfxAt(SFX_LIST.crash,.8,q.x,q.y,80)}else{fxBoom(q.x,q.y,'unit',FXS);if(G.mode==1)dmCredit(q.lh,'p'+q.id,q.name);if(G.vs)vsDeath(q)}}
  if(!NET.on&&G.mode!=1&&!G.vs){continue}                                      // singolo: la morte finisce la partita (vedi gameTick)
  if(coopNet){reviveTick(q,dt);continue}
  if(G.vs&&q.out)continue;                                             // versus: rinascite di squadra finite, resta fuori
  q.rs=(q.rs==null?(G.mode==1?DM_RESPAWN:G.vs?VS_RESPAWN:5):q.rs)-dt;
  if(q.rs<=0){q.rs=null;q.hp=q.hpMax||100;q.dd=0;q.shs=(q.shs||[]).map(()=>0);q.sg=0;const[x,y]=G.mode==1?dmPoint():G.vs?vsPoint(q):spawnAt(q.id);if(G.vs)q.inv=G.t+VS_INV;
   if(q===P){P.x=x;P.y=y;P.vx=P.vy=0}else{q.x=q.tx=x;q.y=q.ty=y;send(NET.conns[q.id],{t:'rs',x,y})}}}
 // (rimosso) la sconfitta "tutti i giocatori incapacitati" è gestita in update() con ritardo di 3 secondi.
 // Le rianimazioni in cooperativa restano attive in reviveTick() durante quei 3 s: se un compagno arriva,
 // plist() torna >0 e il timer in update() si azzera senza far terminare la partita.
}
// ===== MISSIONI (VERSUS): rinascite di squadra (solo host o singolo) =====
// morte: se la squadra ha ancora rinascite ne consuma una, altrimenti il giocatore resta fuori
function vsDeath(q){const t=pSide(q);if(VS.l[t]>0){VS.l[t]--;q.out=0}else{q.out=1;announce(q.name+' è fuori: '+vsName(t)+' senza rinascite')}}
// punto di rinascita della squadra di q: quello più lontano dal giocatore avversario più vicino (contro lo spawn-kill)
function vsPoint(q){const t=pSide(q),S=VS.sp[t];if(!S||!S.length)return spawnAt(q.id);
 const foes=plist().filter(a=>pSide(a)!==t);let best=S[Math.random()*S.length|0],bd=-1;
 if(foes.length)for(const s of S){const d=foes.reduce((m,a)=>Math.min(m,Math.hypot(a.x-s[0],a.y-s[1])),1e9);if(d>bd){bd=d;best=s}}
 return freeNear(best[0]+rnd(-50,50),best[1]+rnd(-50,50),26)}
// fine partita: una squadra con almeno un giocatore perde quando sono tutti fuori (morti e senza rinascite)
function vsTick(){if(G.over)return;for(let t=0;t<2;t++){const L=[P,...Object.values(others)].filter(q=>q&&pSide(q)===t);
 if(L.length&&L.every(q=>q.out&&q.hp<=0)){finish(t?2:1,vsName(t)+' eliminata, rinascite finite');return}}}
  // ===== civili (omini e veicoli) =====
// Scenografia DETERMINISTICA: ogni civile percorre una strada (avanti e indietro); la posizione dipende solo da seed e orologio CIV.t,
// quindi in rete NON viaggiano posizioni: passano solo l'orologio (nello snapshot) e gli id dei civili uccisi (evento 'cv').
// Qualsiasi colpo li uccide subito (decide solo l'host); ogni civile ucciso toglie CIV_PEN kill a chi l'ha colpito.
const CIV={t:0,n:0,rd:[],k:null,r:null,c:null,h:null,d:null,s0:null,v:null,o:null,X:null,Y:null,H:null,spl:[]};   // d: 0 vivo, 1 ucciso, 3 spazzato via dal nucleare
const CIV_SP=1.5,CIV_SV=.8;                                                                                // scala: omini ×2, veicoli −20%
const CIV_RP=9*CIV_SP,SPL_MAX=80;   // SPL_MAX: macchie e carcasse a terra, al massimo (le più vecchie spariscono)
const CVG=128,CVGW=Math.ceil(WW/CVG),CVGH=Math.ceil(WH/CVG);   // griglia a celle per i colpi sui civili                                                                     // raggio d'impatto omino / veicolo, macchie al massimo
// Nuova funzione per generare sangue universale
// oil = true: macchia mista olio + sangue · c = carcassa (0 nessuna, 1 umanoide, 2 veicolo, 3 mech: la macchia sotto la sceglie la carcassa) · h = direzione del morto
// si salva solo la casella dell'atlante (riga row, rotazione r: splAtlas in AGart.js) · solo grafica locale, niente rete
function makeBlood(x,y,scale,oil,c,h){c=c|0;const v=Math.random()*3|0,a=c&&h!=null?h+(Math.random()-.5)*.5:Math.random()*TAU;
 CIV.spl.push({x,y,sc:scale,row:c?splRow(v,c):(oil?3:0)+v,r:Math.round(((a%TAU)+TAU)%TAU/TAU*SPL_ROT)%SPL_ROT});
 if(CIV.spl.length>SPL_MAX)CIV.spl.shift()}
// ===== crateri da esplosione (lanciarazzi, ecc.): macchie permanenti, FIFO come il sangue =====
const CRAT=[],CRAT_MAX=30,CRAT_S=[];
function craterAdd(x,y,r,sc,al){CRAT.push({x,y,r:r*.92*(sc||1),v:Math.random()*3|0,a:Math.random()*TAU,al:al!=null?al:.85});if(CRAT.length>CRAT_MAX)CRAT.shift()}

// ===== schiuma da esplosione in acqua: stessa sagoma del cratere ma bianca, sfuma in 2 s e svanisce =====
const FOAM=[],FOAM_T=3,FOAM_S=[];
const FOAM_K=['#ffffff','#56633a','#6e5232','#a8987a'];   // colore degli sbuffi: 0 acqua (bianco), 1 palude, 2 fango, 3 collina (polvere)
function foamAdd(x,y,r,k,life){FOAM.push({x,y,r:r*.92,v:(Math.random()*3|0)+3*(k|0),a:Math.random()*TAU,t:0,life:life||FOAM_T});}   // life opzionale (default FOAM_T)
function foamTick(dt){for(let i=FOAM.length-1;i>=0;i--){FOAM[i].t+=dt;if(FOAM[i].t>=(FOAM[i].life||FOAM_T))FOAM.splice(i,1)}}
// sbuffi: un Grunt (giocatore, anche remoto) dove è rallentato lascia una piccola schiuma, la stessa dell'esplosione in acqua ma più piccola,
// del colore del terreno: bianca in acqua, verde scuro in palude, marrone nel fango, polvere sulle colline. Sulla terra solo se si muove.
const SPLASH_R=26;
// ===== scie nel meteo: impronte nella neve e spruzzi nelle pozzanghere (giocatori e unità a terra NELLO SCHERMO; solo grafica, locale, niente rete) =====
const PRINTS=[],PRINT_MAX=140,PRINT_T=25;   // impronte: quante al massimo, durata (s)
// ===== tracce dei veicoli (ruote e cingoli) sul terreno naturale: come le impronte nella neve, ma svaniscono in pochi secondi · solo grafica locale, niente rete =====
// Niente tracce su strade, piazzali, superfici costruite, città, acqua, negli interni e nella stazione orbitale. Per saperlo in fretta, una volta per mappa
// si prepara una griglia (celle di TRK_C px): 1 = pavimentato. In partita il controllo è una lettura nella griglia (più l'acqua).
// Lasciano tracce tutti i mezzi di terra che si muovono: guidati dai giocatori o dall'AI (camion della missione, mezzi spinti negli urti), carri e APC dell'AI,
// convoglio della missione, furgoni dei VIP, auto del traffico civile (non volanti, non la dropship, non il Colosso, non i sottomarini del fondale).
const TRK=[],TRK_MAX=900,TRK_T=6,TRK_C=20,TRK_A=.4;   // segni al massimo · durata (s) · cella della griglia (px) · opacità iniziale
const TRK_IGN=new Set(['lamp','car','truck','veh','boat','scn','tractor','fence','field','hvline','pipe','rail','lane','market','solarArray','pasture']);   // oggetti e campi: non pavimentano
let TRKM=null,TRK_COL='#2e2316';
function trkMask(){const nx=Math.ceil(WW/TRK_C),ny=Math.ceil(WH/TRK_C),A=new Uint8Array(nx*ny),C=TRK_C;
 const set=(i,j)=>{if(i>=0&&j>=0&&i<nx&&j<ny)A[j*nx+i]=1};
 if(M.bio)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(M.bio[clamp((j*C+C/2)/TC|0,0,GH-1)*GW+clamp((i*C+C/2)/TC|0,0,GW-1)]===BIO.urban)A[j*nx+i]=1;   // città e siti
 const area=(x0,y0,x1,y1,inside)=>{for(let j=Math.max(0,Math.floor(y0/C));j<=Math.min(ny-1,Math.floor(y1/C));j++)for(let i=Math.max(0,Math.floor(x0/C));i<=Math.min(nx-1,Math.floor(x1/C));i++)if(inside(i*C+C/2,j*C+C/2))A[j*nx+i]=1};
 for(const f of M.flat){if(TRK_IGN.has(f.k))continue;
  if(f.pts){if(f.k!=='pslab')continue;let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of f.pts){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}const P=f.pts;
   area(a,b,c,d,(x,y)=>{let k=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const u=P[i],v=P[j];if((u[1]>y)!=(v[1]>y)&&x<(v[0]-u[0])*(y-u[1])/(v[1]-u[1])+u[0])k=!k}return k})}
  else if(f.w&&f.h&&f.x!=null){const R=Math.hypot(f.w,f.h)/2+C,co=Math.cos(f.a||0),si=Math.sin(f.a||0),hw=f.w/2+C*.35,hh=f.h/2+C*.35;
   area(f.x-R,f.y-R,f.x+R,f.y+R,(x,y)=>{const dx=x-f.x,dy=y-f.y;return Math.abs(dx*co+dy*si)<hw&&Math.abs(-dx*si+dy*co)<hh})}
  else if(f.r&&f.x!=null){const R=f.r+C*.35;area(f.x-R,f.y-R,f.x+R,f.y+R,(x,y)=>(x-f.x)**2+(y-f.y)**2<R*R)}}
 for(const rd of M.roads){const P=rd.pts,R=rd.w/2+C*.5;for(let k=0;k<P.length-1;k++){const ax=P[k][0],ay=P[k][1],bx=P[k+1][0],by=P[k+1][1],L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/(C*.5)));   // strade (anche sterrate)
  for(let t=0;t<=n;t++){const x=ax+(bx-ax)*t/n,y=ay+(by-ay)*t/n;for(let j=Math.floor((y-R)/C);j<=Math.floor((y+R)/C);j++)for(let i=Math.floor((x-R)/C);i<=Math.floor((x+R)/C);i++)if(((i+.5)*C-x)**2+((j+.5)*C-y)**2<R*R)set(i,j)}}}
 return{A,nx,ny,t:0,m:M}}
const trkNat=(x,y)=>{const i=x/TRK_C|0,j=y/TRK_C|0;if(i<0||j<0||i>=TRKM.nx||j>=TRKM.ny||(TRKM.A[j*TRKM.nx+i]&&wxAt(x,y)!==2))return false;return!(nearWater(x,y)&&inWater(x,y,0))};
// colore delle tracce: terra scura, neve azzurrata, polvere grigia della Luna, sabbia rossa di Marte, ghiaccio di Tritone, sabbia del fondale
function trkCol(){const e=typeof thExt==='function'?thExt():'';return{moon:'#2a2a2c',mars:'#4a1e10',nep:'#3c5a82',sea:'#24322a'}[e]||(WX.snow?'#566a88':'#2e2316')}
// geometria delle tracce di un tipo di veicolo: [distanza dal centro di ogni traccia, larghezza, cingolo 1/0] in px del mondo (in scala col disegno)
const TRKG=new Map();
function trkGeo(T){const s=vehDrawScale(T),key=T.n+'|'+s+'|'+(typeof thVeh==='function'?thVeh():'');let g=TRKG.get(key);if(g)return g;
 if(T.art==='civ'&&typeof VEH_FOOT!=='undefined'&&VEH_FOOT[T.civ]){const f=VEH_FOOT[T.civ],cr=typeof thVeh==='function'&&thVeh()=='crawl';g=[(f[1]/2-2.5)*CIV_SV*s,(cr?5.6:4)*CIV_SV*s,cr?1:0]}   // ruote (cingoli sui mezzi di Tritone)
 else if(T.art==='transpallet'||T.mis==='trk')g=[TPAL_IH*US*.3,3*US,0];
 else if(T.art==='tank'||T.art==='excav')g=[19.5*.875*s,11*.875*s,1];
 else if(T.art==='apc')g=[13*.79*s,4*.79*s,0];
 else if(T.bike)g=[.4*s,2.6*s,0];   // moto: una sola traccia (le due righe si sovrappongono)
 else g=[T.r*.55,T.r*.2,0];
 TRKG.set(key,g);return g}
function trkStep(dt){if(!M||M.hi||G.q<1||!G.started||(typeof thExt==='function'&&thExt()=='orb')){TRK.length=0;return}   // interni, stazione orbitale (solo ponti costruiti), qualità bassa: niente tracce
 if(!TRKM||TRKM.m!==M){TRK.length=0;TRKM=trkMask();TRK_COL=trkCol();TRKG.clear()}
 TRKM.t+=dt;let n=0;while(n<TRK.length&&TRKM.t-TRK[n].b>=TRK_T)n++;if(n)TRK.splice(0,n);   // i più vecchi stanno in testa
 const VW=W/zoom,VH=H/zoom,x0=camX-80,y0=camY-80,x1=camX+VW+80,y1=camY+VH+80,STP=Math.max(3,6*US*VK);
 const at=(e,g)=>{if(e._tkx==null||Math.abs(e.x-e._tkx)>80||Math.abs(e.y-e._tky)>80){e._tkx=e.x;e._tky=e.y;return}   // primo passo o salto (teletrasporto, uscita): si riparte da qui
  if(seg(e._tkx,e._tky,e.x,e.y,g)){e._tkx=e.x;e._tky=e.y}};
 // segno fra la posizione precedente (ax,ay) e quella attuale (bx,by) · true = posizione da ricordare (passo fatto)
 const seg=(ax,ay,bx,by,g)=>{const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy;if(d2<STP*STP)return false;
  const mx=(bx+ax)/2,my=(by+ay)/2;if(mx<x0||mx>x1||my<y0||my>y1)return true;   // solo vicino allo schermo
  const a=Math.atan2(dy,dx),c=Math.cos(a),s=Math.sin(a),l=Math.sqrt(d2)+.6;
  for(const sd of[-1,1]){const px=mx-s*g[0]*sd,py=my+c*g[0]*sd;if(trkNat(px,py))TRK.push({x:px,y:py,c,s,l,w:g[1],tr:g[2],b:TRKM.t})}   // ogni traccia per conto suo: una ruota sulla strada, l'altra nell'erba
  return true};
 const sub=typeof thVeh==='function'&&thVeh()=='sub';
 // mezzi guidabili: con un giocatore a bordo, mossi dall'AI senza pilota (camion della missione) o spinti negli urti
 for(const v of VHC.list){if(v.dead)continue;const T=VEH_T[v.k];if(T.fly||T.hov||T.walk||(T.art==='civ'&&sub))continue;
  if(T.bike&&(sub||(typeof thVeh==='function'&&thVeh()=='hover')))continue;   // scooter subacqueo e jetbike della stazione orbitale: niente tracce
  if(v.drv>=0){const q=v.drv===NET.id?P:others[v.drv];if(!q||q.air){v._tkx=null;continue}}at(v,trkGeo(T))}
 // carri e APC dell'AI (nemici e alleati)
 for(const u of units){if(u.dead||u.z||(u.k!==UK_TANK&&u.k!==UK_APC))continue;const us=uSc(u.k);at(u,u.k===UK_TANK?[17*us,10*us,1]:[12*.85*us,4*.85*us,0])}   // misure del disegno (unitBody in AGart.js): cingoli del carro a ±17, larghi 10 · ruote dell'APC a ±12, larghe 4, scafo ×0,85 · tutto ×uSc
 // missioni: convoglio (o il mezzo col motore che la missione dichiara) e furgoni dei VIP
 if(typeof MS!=='undefined'&&MS){const en=typeof Mi==='function'&&Mi().engine?Mi().engine():null;
  if(en&&!VHC.list.includes(en)&&en.hp>0){const r=en.rr||20;at(en,[r*.4,r*.16,0])}   // i mezzi guidabili (camion della missione) sono già nel giro qui sopra
  if(MS.vans)for(const v of MS.vans)if(v.hp>0){const r=v.rr||20;at(v,[r*.35,r*.19,0])}}
 // auto del traffico civile (di solito sulle strade, dove non lasciano segni: solo quando passano sul terreno naturale)
 if(CIV.n&&!sub){if(!TRKM.cx||TRKM.cx.length!==CIV.n){TRKM.cx=new Float32Array(CIV.n).fill(NaN);TRKM.cy=new Float32Array(CIV.n)}const cx=TRKM.cx,cy=TRKM.cy,s0=US*VK;
  for(let i=0;i<CIV.n;i++){if(!CIV.k[i]||CIV.d[i]){cx[i]=NaN;continue}const x=CIV.X[i],y=CIV.Y[i];
   if(x<x0||x>x1||y<y0||y>y1||!(Math.abs(x-cx[i])<80&&Math.abs(y-cy[i])<80)){cx[i]=x;cy[i]=y;continue}   // fuori schermo, primo passo o salto: si riparte da qui
   const t=CIV_VT[CIV.c[i]];if(!t){cx[i]=x;cy[i]=y;continue}const f=typeof VEH_FOOT!=='undefined'&&VEH_FOOT[t.n],hw=f?f[1]/2-2.5:t.h/2-3,cr=typeof thVeh==='function'&&thVeh()=='crawl';   // jeep e blindato: misura dall'immagine
   if(seg(cx[i],cy[i],x,y,[hw*CIV_SV*s0,(cr?5.6:4)*CIV_SV*s0,cr?1:0])){cx[i]=x;cy[i]=y}}}
 if(TRK.length>TRK_MAX)TRK.splice(0,TRK.length-TRK_MAX)}
// spiaggia: la riva di sabbia di mare, laghi e fiumi (stesse misure delle rive dipinte in pWater, AGbake.js); le rive di cemento delle città no
function beachAt(x,y){if(!M||M.hi||!M.WN||urbAt(x,y)>.38||inWater(x,y,0))return false;
 if(!M.noSea){const d=coastV(seaV(x,y))-seaU(x,y);if(d>-2&&d<29*coastF(x,y))return true}
 if(!nearWater(x,y))return false;
 for(const l of M.lakes)if(inBlob(l,x,y,11*bankF(x,y)))return true;
 for(const rv of M.rivers){const q=segNear(rv.pts,x,y);if(q[0]<rvW(rv,q)/2+2+5.5*bankF(x,y))return true}
 return false}
function wxStep(dt){trkStep(dt);if(!M||M.hi)return;
 for(let i=PRINTS.length-1;i>=0;i--)if((PRINTS[i].t+=dt)>=PRINT_T)PRINTS.splice(i,1);
 const VW=W/zoom,VH=H/zoom,x0=camX-60,y0=camY-60,x1=camX+VW+60,y1=camY+VH+60;
 const step=(e,big,veh)=>{if(e.x<x0||e.x>x1||e.y<y0||e.y>y1)return;   // veh: veicolo, sulla neve lascia le strisce (trkStep) e non le impronte
  if(e._wpx==null){e._wpx=e.x;e._wpy=e.y;return}
  const dx=e.x-e._wpx,dy=e.y-e._wpy;if(dx*dx+dy*dy<12*12)return;   // un passo ogni 12 px, uguale per tutti (mech e omini)
  const a=Math.atan2(dy,dx);e._wpx=e.x;e._wpy=e.y;const k=wxAt(e.x,e.y)||(veh?0:beachAt(e.x,e.y)?3:0);if(!k)return;   // 3: sabbia della spiaggia
  if(k>=2){if(veh)return;e._wps=-(e._wps||1);const s=e._wps*3;PRINTS.push({x:e.x-Math.sin(a)*s,y:e.y+Math.cos(a)*s,a,t:0,s:k==3});if(PRINTS.length>PRINT_MAX)PRINTS.shift()}   // piede sinistro / destro alternati: stessa orma per tutti
  else if(Math.random()<(big?.5:.25))foamAdd(e.x+(Math.random()-.5)*10*US,e.y+(Math.random()-.5)*10*US,SPLASH_R*MECH_SCALE*US*.55*(M.hi?1:2)*(big?.55:.7),0)};   // pozzanghera: spruzzo in scala col Grunt · ×2 all'aperto (camera più lontana)
 for(const q of plist())if(!q.air&&!q.z&&!q.pas)step(q,1,q.vid>=0&&!VEH_T[q.vk].walk);   // a bordo: niente impronte (tranne il Colosso, che cammina)
 for(const u of units)if(!u.z&&!UT[u.k].fixed)step(u,u.k<UK_HUM?1:0,AI_TRACK.has(u.k))}   // carri e APC dell'AI: strisce, non impronte
function gruntSplash(dt){for(const q of plist()){if(q.air||q.z||q.pas)continue;const mv=q._spX!=null&&Math.hypot(q.x-q._spX,q.y-q._spY)>dt*20;q._spX=q.x;q._spY=q.y;q._spT=(q._spT||0)-dt;if(q._spT>0)continue;
 let k=-1;
 if((nearWater(q.x,q.y)&&!onBridge(q.x,q.y)&&inWater(q.x,q.y,0))||(typeof slabWet==='function'&&slabWet(q.x,q.y)))k=0;   // acqua (anche canali, vasche e fontane dei piazzali: slabWet in AGbake.js)
 else if(mv){const s=typeof natSlowK==='function'?natSlowK(q.x,q.y):0;k=s?s:inHill(q.x,q.y)?3:-1}   // palude, fango, collina
 if(k<0){q._spT=.1;continue}
 foamAdd(q.x+(Math.random()-.5)*12*US,q.y+(Math.random()-.5)*12*US,SPLASH_R*MECH_SCALE*US*.55*(M.hi?1:2)*(k==3?.8:mv?1:.7),k);q._spT=k==3?.7:.55}}   // sbuffi in scala col Grunt · ×2 all'aperto (camera più lontana)

// palette degli omini: i colori di COLS più verde militare, giallo e blu operaio (indici 7, 8, 9 = COLS.length, +1, +2)
const CPAL=COLS.map(c=>c[0]).concat(['#4b5a2a','#ffd23f','#2a5db0']);
// classi di omini: 0 civili (colori a caso), 1 militari (corpo verde militare, testa rossa), 2 operai (corpo blu, testa gialla); [corpo, testa] = indici di CPAL
const CIV_CLS=[null,[COLS.length,3],[COLS.length+2,COLS.length+1]];
// veicoli civili sulle strade: N_CIV_V × moltiplicatore della densità (CIV_V_MUL in AGconf.js, stesso ordine di PROFILES: Metropoli … Selvaggia)
function civNV(){const i=PROFILES.findIndex(q=>q.n==M.profile);return Math.round(N_CIV_V*(i>=0&&CIV_V_MUL[i]!=null?CIV_V_MUL[i]:1))}
function civInit(){
 CIV.t=0;CIV.n=0;CIV.rd=[];CIV.spl.length=0;PCS.L[0].length=0;PCS.L[1].length=0;dthReset();CIV.mq=null;   // mq: comportamenti strani (li assegna la missione, campo civ)
 //if(G.mode==1)return;                                      // if(G.mode==1)return;  niente civili nel deathmatch
 const R=rng(M.seed+4243),rr=(a,b)=>a+R()*(b-a),ri=(a,b)=>a+(R()*(b-a+1)|0),CP=CIV_RP,NC=COLS.length;
 // classe di un punto: 0 fuori dai siti speciali, 1 dentro un sito militare, 2 dentro un sito industriale
 const cls=(x,y)=>{for(const s of M.sites){const c=CIV_SITE[s.k];if(c&&Math.hypot(x-s.x,y-s.y)<s.r)return c}return 0};
 // punto dove un omino può camminare: non in acqua, non contro un ostacolo (margine 10 px per l'offset dei gruppi), non nella base di partenza
 const _cq=[],ok=(x,y)=>{if(x<150||y<150||x>WW-150||y>WH-150||inWater(x,y,CP+10))return false;
  for(const o of qobs(x,y,CP+70,_cq)){if(o.t=='t'){if(Math.hypot(x-o.x,y-o.y)<o.r+CP*.5+10)return false}else{const l=toLocal(o,x,y);if(bsd(o,l[0],l[1])<CP+10)return false}}return true};
 // percorso: p punti, w larghezza strada, pc classe degli omini che lo usano, ped/car = chi può usarlo, off = non è una strada
 const path=(p,w,hw,dirt,pc,ped,car)=>{const cl=[0];for(let i=1;i<p.length;i++)cl.push(cl[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return{p,w,cl,L:cl[cl.length-1],hw,dirt,pc,ped,car,off:0}};
 // spezza una polilinea in tratti di punti consecutivi validi (chk) e della stessa classe
 const split=(pts,chk)=>{const out=[];let cur=null;for(const q of pts){if(chk&&!chk(q[0],q[1])){cur=null;continue}const c=cls(q[0],q[1]);if(!cur||cur.c!==c){cur={c,p:[]};out.push(cur)}cur.p.push(q)}return out};
 // un punto ogni ~28 px lungo una polilinea (chiusa: ritorna al primo punto)
 const dense=(poly,closed)=>{const out=[],n=poly.length;for(let i=0;i<(closed?n:n-1);i++){const a=poly[i],b=poly[(i+1)%n],m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/28));for(let k=0;k<m;k++)out.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m])}out.push(poly[closed?0:n-1].slice());return out};
 // percorso fuori strada: il tratto libero più lungo (almeno minL px) lungo la polilinea, tutto nella stessa classe di zona
 const walk=(pts,minL)=>{let best=null;for(const r of split(pts,ok)){if(r.p.length<2)continue;const e=path(r.p,0,0,0,r.c,1,0);e.off=1;if(e.L>=minL&&(!best||e.L>best.L))best=e}return best};
 // 1) strade: ogni strada serve alle auto; gli omini ne usano i tratti per classe di zona (una strada che non entra in siti speciali resta intera, come prima)
 let mx=0;
 for(const rd of M.roads){if(rd.pts.length<8)continue;
  const full=path(rd.pts,rd.w,rd.cls=='hw',rd.cls=='dirt',0,0,1);if(full.L<500)continue;
  const runs=split(rd.pts,null);
  if(runs.length==1){full.pc=runs[0].c;full.ped=1}
  CIV.rd.push(full);mx=Math.max(mx,full.L);
  if(runs.length>1)for(const r of runs){const e=path(r.p,rd.w,full.hw,full.dirt,r.c,1,0);if(r.p.length>=3&&e.L>=(r.c?140:400)){CIV.rd.push(e);mx=Math.max(mx,e.L)}}}
 let nsp=0;for(const s of M.sites)if(CIV_SITE[s.k])nsp+=CIV_SITE_N[CIV_SITE[s.k]][1];
 const nV=civNV();CIV.nv=nV;   // veicoli civili in base alla densità della mappa (civNV)
 const cap=N_CIV_P+nV+N_CIV_B+N_CIV_W+nsp+8;
 CIV.k=new Uint8Array(cap);CIV.r=new Uint16Array(cap);CIV.c=new Uint8Array(cap);CIV.h=new Uint8Array(cap);CIV.d=new Uint8Array(cap);
 CIV.s0=new Float32Array(cap);CIV.v=new Float32Array(cap);CIV.o=new Float32Array(cap);CIV.X=new Float32Array(cap);CIV.Y=new Float32Array(cap);CIV.H=new Float32Array(cap);
 CIV.gh=new Int16Array(CVGW*CVGH);CIV.gn=new Int16Array(cap);CIV.gd=1;   // testa di ogni cella, "prossimo" di ogni civile, griglia da ricostruire
 civPzAlloc(cap);   // panico della folla: stato per civile e celle dei tempi d'attesa (vedi in fondo alla sezione civili)
 let n=0;
 const TT=THEMES[M.th]||{},noPed=!!TT.noPed,CV=[];if(TT.civV){let q=0;for(const t of CIV_VEH)for(const c of t.cols){if(TT.civV.includes(t.n))CV.push(q);q++}}   // temi (THEMES in AGmap.js): niente omini (Tritone), solo alcuni tipi di mezzi
 const add=(j,car,c,h,s0,v,o)=>{if(n>=cap||(!car&&noPed))return;CIV.k[n]=car;CIV.r[n]=j;CIV.c[n]=c;CIV.h[n]=h;CIV.s0[n]=s0;CIV.v[n]=v;CIV.o[n]=o;n++};
 const pickP=f=>{if(!CIV.rd.length)return -1;for(let t=0;t<40;t++){const j=R()*CIV.rd.length|0,r=CIV.rd[j];if(f(r)&&R()*mx<r.L)return j}return -1};   // più probabile sulle strade lunghe
 // gruppo di k omini della classe c che camminano insieme sul percorso j (c=0: colori a caso)
 const group=(j,k,c)=>{const r=CIV.rd[j],v=rr(22,38),s0=R()*2*r.L;
  for(let q=0;q<k;q++){const pal=c?CIV_CLS[c]:[ri(0,NC-1),ri(0,NC-1)];add(j,0,pal[0],pal[1],s0+q*rr(14,26),v+rr(-1.5,1.5),(q%2?1:-1)*rr(3,9))}};
 // 2) omini e auto sulle strade (come prima; gli omini non vanno sulle autostrade, le auto non sui sentieri)
 for(let i=0;i<N_CIV_P;i++){const j=pickP(r=>r.ped&&!r.pc&&!r.hw&&!r.off);if(j<0)continue;const r=CIV.rd[j];add(j,0,ri(0,NC-1),ri(0,NC-1),R()*2*r.L,rr(22,42),(R()<.5?1:-1)*(r.w/2+7))}
 for(let i=0;i<nV;i++){const j=pickP(r=>r.car&&!r.dirt);if(j<0)continue;const r=CIV.rd[j],c=CV.length?CV[ri(0,CV.length-1)]:ri(0,CIV_VN0-1);add(j,1,c,ri(0,NC-1),R()*2*r.L,rr(90,150)*CIV_VS[c],0)}
 // furgone portavalori: uno solo, in città, scelto dal seed fra le auto che non vanno in autostrada (uguale su tutti i dispositivi)
 CIV.bxi=-1;
 if(M.th===0&&!M.hi&&G.mode!=1&&!G.tut){const vi=CIV_VT.findIndex(t=>t.n==='portavalori'),Rv=rng((M.seed^0xB0C5)>>>0),cs=[];for(let i=0;i<n;i++)if(CIV.k[i]&&!CIV.rd[CIV.r[i]].hw)cs.push(i);
  if(vi>=0&&cs.length){const i=cs[Rv()*cs.length|0];CIV.v[i]*=CIV_VS[vi]/CIV_VS[CIV.c[i]];CIV.c[i]=vi;CIV.bxi=i}}
 // 3) intorno agli edifici: giro lungo il perimetro, si usa il tratto libero più lungo (isolati stretti: tratti corti o niente)
 const pool=M.blds.filter(o=>o.ty=='house'&&!o.sp&&!o.dead&&o.w>=90&&o.h>=90).map(o=>[R(),o]).sort((a,b)=>a[0]-b[0]);
 let nb=0;
 for(const[,o]of pool){if(nb>=N_CIV_B)break;
  const hw=o.w/2+CP+12,hh=o.h/2+CP+12,T=(u,v)=>[o.x+u*o.c-v*o.s,o.y+u*o.s+v*o.c],e=walk(dense([T(-hw,-hh),T(hw,-hh),T(hw,hh),T(-hw,hh)],true),140);
  if(!e)continue;CIV.rd.push(e);const k=R()<.6?1:2;group(CIV.rd.length-1,k,e.pc);nb+=k}
 // 4) sparsi ovunque sulla mappa, a gruppetti (nei siti speciali diventano militari/operai da soli: la classe dipende dal punto)
 for(let t=0,nw=0;t<500&&nw<N_CIV_W;t++){const[x,y]=landXY(R,250,250,250),a=R()*TAU,L=rr(120,320),e=walk(dense([[x,y],[x+Math.cos(a)*L,y+Math.sin(a)*L]],false),100);
  if(!e)continue;CIV.rd.push(e);const k=ri(CIV_GRP[0],CIV_GRP[1]);group(CIV.rd.length-1,k,e.pc);nw+=k}
 // 5) siti speciali: prima i tratti di strada che ci passano dentro, poi gruppetti che camminano nel sito
 for(const s of M.sites){const c=CIV_SITE[s.k];if(!c)continue;const N=ri(CIV_SITE_N[c][0],CIV_SITE_N[c][1]);let m=0;
  for(let j=0,nj=CIV.rd.length;j<nj&&m<N/2;j++){const r=CIV.rd[j];if(r.off||!r.ped||r.pc!==c)continue;const q=r.p[r.p.length>>1];if(Math.hypot(q[0]-s.x,q[1]-s.y)<s.r&&R()<.7){const k=ri(1,2);group(j,k,c);m+=k}}
  for(let t=0;t<80&&m<N;t++){const a=R()*TAU,d=Math.sqrt(R())*s.r*.8,x=s.x+Math.cos(a)*d,y=s.y+Math.sin(a)*d,b=R()*TAU,L=rr(100,260),e=walk(dense([[x,y],[x+Math.cos(b)*L,y+Math.sin(b)*L]],false),90);
   if(!e||e.pc!==c)continue;CIV.rd.push(e);const k=Math.min(N-m,ri(1,3));group(CIV.rd.length-1,k,c);m+=k}}
 CIV.n=n;
 {const D=G.mode!=1&&Mi();if(D&&D.civ)D.civ()}   // la missione può dare comportamenti strani ad alcuni omini (Le talpe): dal seed, uguali su tutti i dispositivi
 civTick(0)}
// ===== comportamenti strani (CIV.mq, bit CQ_*): pochi omini scelti dalla missione camminano in modo leggermente diverso =====
// Quelli che spostano l'omino (si ferma, va e viene, fretta, zig-zag) dipendono solo dall'orologio dei civili: host e client li vedono nello stesso punto.
// Quelli che cambiano solo dove guarda (ti fissa, si guarda attorno) sono disegno locale. CIV.mp = fase propria (0..1) · CIV.ps = fermo adesso (gambe immobili).
const CQ_STOP=1,CQ_PACE=2,CQ_FAST=4,CQ_ZIG=8,CQ_LOOK=16,CQ_NERV=32,CQ_ALL=[CQ_STOP,CQ_PACE,CQ_FAST,CQ_ZIG,CQ_LOOK,CQ_NERV];
const CQ_DROP=64,CQ_SPY=128;   // talpe: consegna (va avanti e indietro sul suo percorso e si ferma ogni volta nello stesso punto, CIV.md) · spia le truppe alleate e i giocatori (solo dove guarda)
function civQuirkS(i,q,t,L){const ph=CIV.mp[i];let te=t,v=CIV.v[i];CIV.ps[i]=0;
 if(q&CQ_DROP){const Lw=Math.min(L,TLP_DROP_L),o=clamp(CIV.md[i]-Lw/2,0,L-Lw),sd=CIV.md[i]-o,Ws=TLP_DROP_W*US,a=sd/v,b=Lw/v,c=(Lw-sd)/v,P=2*b+2*Ws;let u=((CIV.s0[i]/v+t)%P+P)%P;   // t è già × US, come la camminata: la sosta dura TLP_DROP_W s veri · cammina solo nel tratto di TLP_DROP_L px attorno al punto di consegna
  if(u<a)return[o+v*u,true];u-=a;if(u<Ws){CIV.ps[i]=1;return[o+sd,true]}u-=Ws;if(u<b-a)return[o+sd+v*u,true];u-=b-a;   // andata: fino al punto di consegna, sosta, poi fino in fondo al tratto
  if(u<c)return[o+Lw-v*u,false];u-=c;if(u<Ws){CIV.ps[i]=1;return[o+sd,false]}u-=Ws;return[o+Math.max(0,sd-v*u),false]}   // ritorno: di nuovo sosta nello stesso punto
 if(q&CQ_FAST)v*=TLP_FAST;                                                                     // fretta: più veloce del suo gruppo, se ne stacca
 if(q&CQ_STOP){const W=TLP_STOP[0],c=W+TLP_STOP[1],tt=t+ph*c,n=Math.floor(tt/c),u=tt-n*c;te=n*W+Math.min(u,W);if(u>W)CIV.ps[i]=1}   // si ferma ogni tanto
 const d=CIV.s0[i]+v*te;
 if(q&CQ_PACE){const Ls=Math.min(L,TLP_PACE[0]+ph*(TLP_PACE[1]-TLP_PACE[0])),a0=Math.min(L-Ls,((CIV.s0[i]%L)+L)%L),m=((d%(2*Ls))+2*Ls)%(2*Ls),fw=m<Ls;return[a0+(fw?m:2*Ls-m),fw]}   // va e viene sempre nello stesso tratto
 const m=((d%(2*L))+2*L)%(2*L),fw=m<L;return[fw?m:2*L-m,fw]}
function civQuirkH(i,q,t){const ph=CIV.mp[i];
 if(q&CQ_SPY){const x=CIV.X[i],y=CIV.Y[i],R2=(TLP_SPY_R*US)**2;let bd=R2,tx=0,ty=0;   // spia: guarda il giocatore o il mech alleato più vicino (solo disegno locale)
  for(const p of plist()){const d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;tx=p.x;ty=p.y}}
  for(const u of units){if(!u.sec||u.dead)continue;const d=(u.x-x)**2+(u.y-y)**2;if(d<bd){bd=d;tx=u.x;ty=u.y}}
  if(bd<R2){CIV.H[i]=Math.atan2(ty-y,tx-x);return}}
 if(q&CQ_DROP&&CIV.ps[i]){CIV.H[i]+=(ph<.5?1:-1)*Math.PI/2;return}   // alla consegna: girato di lato, verso il muro o il cassonetto
 if(q&CQ_NERV&&Math.sin(t*.9+ph*7)>.35)CIV.H[i]+=Math.sin(t*5.3+ph*11)*1.1;                   // si guarda attorno a scatti
 if(q&CQ_LOOK&&P){const dx=P.x-CIV.X[i],dy=P.y-CIV.Y[i];if(dx*dx+dy*dy<TLP_LOOK*TLP_LOOK)CIV.H[i]=Math.atan2(dy,dx)}}   // quando gli passi vicino, ti fissa
// posizione lungo un percorso: punto alla distanza s (_RL[0], _RL[1]) e direzione del tratto normalizzata (_RL[2], _RL[3]) · un solo array riusato, niente allocazioni
const _RL=new Float64Array(4);
function civRail(r,s){const cl=r.cl;let lo=0,hi=cl.length-2;while(lo<hi){const q=(lo+hi+1)>>1;if(cl[q]<=s)lo=q;else hi=q-1}
 const a=r.p[lo],b=r.p[lo+1],u=(s-cl[lo])/((cl[lo+1]-cl[lo])||1),tx=b[0]-a[0],ty=b[1]-a[1],tl=Math.hypot(tx,ty)||1;
 _RL[0]=a[0]+tx*u;_RL[1]=a[1]+ty*u;_RL[2]=tx/tl;_RL[3]=ty/tl}
// distanza lungo il percorso all'istante t con la camminata normale (dal seed e dall'orologio: uguale su tutti i dispositivi) · _BF = verso di marcia (true = avanti)
let _BF=true;
function civBase(i,t,L){const qk=CIV.mq?CIV.mq[i]:0;if(qk){const w=civQuirkS(i,qk,t*US,L);_BF=w[1];return w[0]}
 const m=(CIV.s0[i]+CIV.v[i]*t*US)%(2*L);_BF=m<L;return _BF?m:2*L-m}
// posizione di tutti i civili vivi (poche centinaia di operazioni: nessun costo reale) · chi è nel panico segue la sua formula (civPzStep), anch'essa funzione del solo orologio
// il ramo normale è identico a prima (scritto per intero, senza chiamate): il panico costa solo un confronto in più per civile
function civTick(dt){if(!CIV.n)return;CIV.t+=dt;const t=CIV.xt=CIV.t,MQ=CIV.mq,D=CIV.d,PH=CIV.ph,P0=CIV.p0;CIV.gd=1;
 for(let i=0;i<CIV.n;i++){const d=D[i];if(d&&d!==4)continue;   // 4 = al riparo dopo il panico (lo decide l'orologio, qui sotto)
  const r=CIV.rd[CIV.r[i]],L=r.L;
  if(PH[i]>t&&t>=P0[i]){civPzStep(i,r,L,t);continue}   // nel panico o al riparo
  if(d)D[i]=0;   // fine del riparo: torna a camminare dove lo mette la sua formula (in dissolvenza, civDraw)
  const qk=MQ?MQ[i]:0;let m,fw,s;
  if(qk){const w=civQuirkS(i,qk,t*US,L);s=w[0];fw=w[1]}else{m=(CIV.s0[i]+CIV.v[i]*t*US)%(2*L);fw=m<L;s=fw?m:2*L-m}
  const cl=r.cl;
  let lo=0,hi=cl.length-2;while(lo<hi){const q=(lo+hi+1)>>1;if(cl[q]<=s)lo=q;else hi=q-1}
  const a=r.p[lo],b=r.p[lo+1],u=(s-cl[lo])/((cl[lo+1]-cl[lo])||1),tx=b[0]-a[0],ty=b[1]-a[1],tl=Math.hypot(tx,ty)||1,
   off=CIV.k[i]?(fw?1:-1)*r.w*.22:CIV.o[i]+(qk&CQ_ZIG?Math.sin(t*1.7+CIV.mp[i]*6)*TLP_ZIG:0);   // auto: corsia di destra nel verso di marcia · zig-zag: ondeggia di lato
  CIV.X[i]=a[0]+tx*u-ty/tl*off;CIV.Y[i]=a[1]+ty*u+tx/tl*off;CIV.H[i]=Math.atan2(ty,tx)+(fw?0:Math.PI);if(qk)civQuirkH(i,qk,t)}}
// il client allinea piano piano l'orologio a quello dell'host
function civSync(ct){const d=ct-CIV.t;if(d>.5||d<-.5)CIV.t=ct;else CIV.t+=d*.25}
// morte di un civile. rem: 0 = decisione dell'host, 1 = evento ricevuto dall'host, 2 = come 1 ma senza suoni (chi entra a partita in corso)
function civKill(i,o,rem,x,y){if(i<0||i>=CIV.n||(CIV.d[i]&&!(rem&&CIV.d[i]===4)))return;
 if(!rem&&CIV.k[i]&&CIV_ARM[CIV_VT[CIV.c[i]].n]&&civWake(i,o))return;   // polizia e militari: invece di esplodere si attivano (solo chi simula)
 CIV.d[i]=1;
 if(rem){CIV.X[i]=x;CIV.Y[i]=y}
 const px=CIV.X[i],py=CIV.Y[i];civSplat(px,py,CIV.k[i],rem==2,i);
 if(!rem&&i===CIV.bxi)boxAdd(px,py,'van');   // portavalori distrutto senza attivarsi (esplosione nucleare): la cassa resta lo stesso
 if(rem)return;                                             // le kill dei giocatori arrivano ai client con lo snapshot
 if(NET.on)NET.cv.push([i,Math.round(px),Math.round(py)]);
 civPanic(px,py,PZ_R_KILL*US,0);   // la folla attorno reagisce (prima del controllo della missione: vale anche per le talpe)
 {const D=G.mode!=1&&Mi();if(D&&D.civKill&&D.civKill(i,o))return}   // la missione conta i civili uccisi (Le talpe); true = niente kill tolte (era una talpa)
 if(o!=null&&o>=0&&o<1000){const q=o===NET.id?P:others[o];if(q){q.kills=(q.kills|0)-CIV_PEN;if(q===P)say('Civile ucciso: -'+CIV_PEN+' kill')}}}
// ===== mezzo della polizia o militare colpito: si "attiva" (come i dirigibili militari e le navi da guerra) =====
// il mezzo civile sparisce senza esplodere (CIV.d = 2) e al suo posto nasce un APC con nav=1 (attacca giocatori, alleati e AI; lo attaccano tutti, anche torrette e guardie dei giocatori: cj)
// con il disegno del mezzo (u.vc = immagine del traffico: unitBody in AGart.js la disegna con una torretta) · ms: non conta per la missione · niente penalità: nessuno è morto
// Solo chi simula (singolo o host): i client lo sanno con 'cw' (AGveh.js), l'unità con lo snapshot (vc nei flag), chi entra dopo con il 'welcome' (civDeadPack, e[4])
// false = sotto un attacco nucleare che sta esplodendo: niente attivazione, il mezzo salta come gli altri
function civWake(i,o){if(!authority()||!G.started)return false;const x=CIV.X[i],y=CIV.Y[i],t=CIV_VT[CIV.c[i]],A=CIV_ARM[t.n];
 if(NUKES.some(n=>n.flash===0&&Math.hypot(n.x-x,n.y-y)<NUKE_RADIUS))return false;
 CIV.d[i]=2;const u=mkUnit(UK_APC,x,y,-1);u.nav=1;u.cj=1;u.ms=1;u.st=2;u.vc=CIV.c[i];u.h=u.th=u.thr=CIV.H[i];u.hp=u.mhp=A.hp;u.ar=0;
 if(A.mg&&u.bw!=null){u.bw=null;u.ws=newWS(W_MG);u.hold=null}   // polizia e ambulanza: solo mitraglia (niente missili)
 if(A.fl){u.bw=W_FLM;u.ws=newWS(W_FLM);u.hold=Math.max(HOLD_MIN,WEAPONS[W_FLM].range*.6)}   // vigili del fuoco: lanciafiamme, si avvicinano quanto serve
 const q=o!=null&&o>=0&&o<1000?(o===NET.id?P:others[o]):units.find(v=>v.id===o);if(q){u.lkx=q.x;u.lky=q.y;u.lkt=LOST_T}
 civWakeFx(x,y,t.n);if(NET.on&&NET.host)bcast({t:'cw',i,x:Math.round(x),y:Math.round(y)});return true}
const CIV_WAKE_TX={polizia:['#3b82f6','Volante della polizia colpita: spara a chiunque!'],ambulanza:['#ffffff','Ambulanza colpita: spara a chiunque!'],portavalori:['#ffb02e','Furgone portavalori colpito: spara a chiunque!'],pompieri:['#ff7a1a','Vigili del fuoco colpiti: lanciafiamme contro chiunque!']};
function civWakeFx(x,y,n){const W=CIV_WAKE_TX[n]||['#ff3b3b','Mezzo militare colpito: attacca tutti!'];fxSpawn(x,y,W[0],12,true,40*US*VK);sfxAt(SFX_LIST.toGrunt,.8,x,y,80);
 if(Math.hypot(x-P.x,y-P.y)<1400)say(W[1])}
function civSplat(x,y,car,quiet,i){const sea=typeof thExt==='function'&&thExt()=='sea',h=i!=null?CIV.H[i]:null;   // fondale marino: pesci e sottomarini, niente carcasse
 if(!quiet&&!sea&&i!=null)pcsCiv(i);   // il civile va in pezzi (AGart.js) · quiet: chi entra a partita in corso
 if(car&&!sea&&i!=null)makeBlood(x,y,CIV_VL[CIV.c[i]]*VK/24,true,2,h);else makeBlood(x,y,car?1.5*CIV_SV:CIV_SP,false,sea?0:1,h);   // auto: olio e carcassa lunga quanto l'auto · omino: sangue e carcassa
 if(quiet)return;fxSpawn(x,y,'#c01818',car?16:10,true,45*US*(car?VK:1));if(car)fxSpawn(x,y,'#777777',8,true,40*US*VK);sfxAt(SFX_LIST.boom,.6,x,y,60)}
// impronte dei dati che host e client generano da soli dal seed: calcolate UNA volta a fine startGame (G.mh, G.ch), prima che il gioco li cambi · controllo in netCheck (AGnet.js)
const fpH=(h,v)=>(Math.imul(h,31)+(v|0))|0;
function mapHash(){let h=M.obs.length;for(const o of M.obs)h=fpH(fpH(fpH(h,Math.round(o.x*4)),Math.round(o.y*4)),Math.round(o.r*4));   // tutti gli ostacoli, anche distrutti: posizione e misura non cambiano
 h=fpH(h,VHC.list.length);for(const v of VHC.list)h=fpH(fpH(fpH(h,v.k),Math.round(v.x*4)),Math.round(v.y*4));return h}
function civHash(){let h=CIV.n;for(let i=0;i<CIV.n;i++){h=fpH(fpH(fpH(h,CIV.r[i]),CIV.c[i]*4+CIV.k[i]),Math.round(CIV.s0[i]*100));h=fpH(h,Math.round(CIV.rd[CIV.r[i]].L*10))}
 if(CIV.mq)for(let i=0;i<CIV.n;i++)h=fpH(h,CIV.mq[i]);return h}
const civDeadPack=()=>{const a=[];for(let i=0;i<CIV.n;i++){if(CIV.d[i]==1)a.push([i,Math.round(CIV.X[i]),Math.round(CIV.Y[i])]);else if(CIV.d[i]==2)a.push([i,Math.round(CIV.X[i]),Math.round(CIV.Y[i]),0,1])}return a};   // e[4]=1: mezzo attivato (sparito senza esplodere: l'unità arriva con lo snapshot)
// colpo contro i civili: true = il proiettile si ferma (il razzo non uccide da sé: ci pensa la sua esplosione)
// la griglia si ricostruisce al primo colpo dopo ogni spostamento dei civili (nessuna allocazione)
function civGrid(){if(!CIV.gd)return;CIV.gd=0;CIV.gh.fill(-1);
 for(let i=0;i<CIV.n;i++){if(CIV.d[i])continue;const c=clamp(CIV.Y[i]/CVG|0,0,CVGH-1)*CVGW+clamp(CIV.X[i]/CVG|0,0,CVGW-1);CIV.gn[i]=CIV.gh[c];CIV.gh[c]=i}}
function civHitB(b){civGrid();
 const rm=Math.max(CIV_RP,CIV_RV),x0=clamp((b.x-rm)/CVG|0,0,CVGW-1),x1=clamp((b.x+rm)/CVG|0,0,CVGW-1),y0=clamp((b.y-rm)/CVG|0,0,CVGH-1),y1=clamp((b.y+rm)/CVG|0,0,CVGH-1);
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)for(let i=CIV.gh[cy*CVGW+cx];i>=0;i=CIV.gn[i]){if(CIV.d[i])continue;
  const r=CIV.k[i]?CIV_VR[CIV.c[i]]:CIV_RP,dx=b.x-CIV.X[i],dy=b.y-CIV.Y[i];
  if(dx>r||dx<-r||dy>r||dy<-r||dx*dx+dy*dy>=r*r)continue;if(!b.ex)civKill(i,b.o);return true}
 return false}
function civArea(x,y,r,o){for(let i=0;i<CIV.n;i++){if(CIV.d[i])continue;if(Math.hypot(CIV.X[i]-x,CIV.Y[i]-y)<r+(CIV.k[i]?CIV_VR[CIV.c[i]]:CIV_RP))civKill(i,o)}}
function civCone(f,o,fire){for(let i=0;i<CIV.n;i++){if(CIV.d[i])continue;const r=CIV.k[i]?CIV_VR[CIV.c[i]]:CIV_RP;if(!f(CIV.X[i],CIV.Y[i],r))continue;
 civKill(i,o);if(fire&&CIV.d[i]===1){if(civScream(i))screamAt(CIV.X[i],CIV.Y[i],1);burnRem(CIV.X[i],CIV.Y[i],r*.8,CIV.k[i]?8:6);if(NET.on&&NET.host){const e=NET.cv[NET.cv.length-1];if(e&&e[0]===i)e[3]=1}}}}   // e[3]=1: ucciso dal fuoco, anche i client accendono i resti   // f = test di cono o di arco (fiamma, mischia) · fire: ucciso dalla fiamma → resto in fiamme
// ====================================================================================================
// PANICO DELLA FOLLA: i civili reagiscono a spari, esplosioni, morti e crolli (fuggono, si buttano a terra, si bloccano, guardano, si armano)
/* REGOLE (le stesse dei civili: posizione = funzione del seed e dell'orologio CIV.t):
   - chi decide (singolo o host) crea un EVENTO: punto, raggio, istante (sull'orologio dei civili); in rete viaggia solo l'evento ('pz'), mai posizioni;
   - ogni dispositivo applica lo stesso evento con la stessa formula: trova i civili nel raggio guardando dove si trovavano in QUELL'istante
     (non dove li vede adesso), sceglie la reazione con un numero fisso (seed, indice, istante) e da lì la posizione resta una funzione del tempo;
   - il civile corre per PZ_RUN s (o fino in fondo alla sua strada) svanendo negli ultimi secondi, poi è al riparo (CIV.d = 4: non si disegna, non si colpisce) e dopo PZ_HIDE s torna sul suo percorso,
     nel punto previsto dalla camminata normale, in dissolvenza; per chi entra a partita in corso basta lo stato dei civili ancora nel panico (civPzPack);
   - civili armati: solo chi decide li crea (unità come gli infiltrati, nav = attaccano tutti e tutti li attaccano), al massimo PZ_ARM_N per evento
     e PZ_ARM_MAX vivi; l'evento porta l'elenco, gli altri dispositivi tolgono quei civili e ricevono le unità con lo snapshot;
   - costo: un confronto in più per civile a ogni fotogramma; un evento scorre i civili una volta (filtrati prima con la posizione attuale);
     gli spari generano al massimo un evento ogni PZ_CD_SHOT s per cella di PZ_CELL px, morti/esplosioni/crolli uno ogni PZ_CD s; niente evento se nessuno reagisce.
   - le talpe (missione Le talpe, CIV.mq) non vanno nel panico: si allontanano calme o vanno a vedere (PZ_CALM, PZ_WATCH); nessuno si arma in quella missione e nel tutorial. */
const PZ_R_KILL=420,PZ_R_SHOT=260,PZ_R_EX=300,PZ_R_OBS=380;   // raggi del panico (×US: in scala con le unità): civile ucciso · sparo · oltre il raggio dell'esplosione · oltre l'edificio crollato
const PZ_CELL=500,PZ_CD_SHOT=1.5,PZ_CD=.35;                    // celle dei tempi d'attesa (px) · attesa fra due eventi da spari nella stessa cella · fra due eventi forti (morti, esplosioni, crolli)
const PZ_ARM_P=[.06,.3,.12],PZ_ARM_N=2,PZ_ARM_MAX=8;          // probabilità di armarsi per classe (civili, militari, operai) · armati al massimo per evento · armati vivi al massimo
const PZ_V=[1.4,1.7],PZ_CAR_V=2,PZ_HIDE=[55,115];           // corsa a piedi: velocità della sua camminata ×1,4–1,7 · auto: velocità ×2 · secondi al riparo prima di tornare
const PZ_RUN=[14,20],PZ_RUN_CAR=[6,9],PZ_FADE=4,PZ_FADE_MIN=.8,PZ_ROOM=250;   // durata della corsa (s) a piedi e in auto · svanisce negli ultimi PZ_FADE s (almeno PZ_FADE_MIN) · strada che resta sotto PZ_ROOM px (×US): può scappare dall'altra parte
const PZ_FLEE=1,PZ_DROP=2,PZ_FREEZE=3,PZ_CUR=4,PZ_BRAKE=5,PZ_CALM=6,PZ_WATCH=7,PZ_BOLT=8;   // talpe: si allontana calma · va a guardare il pericolo · scappa di corsa (scoperta)   // reazioni: fugge · a terra, poi fugge · mani alzate, poi fugge · guarda, poi fugge · auto: inchioda, poi scappa
function civPzAlloc(cap){const F=()=>new Float64Array(cap),f=()=>new Float32Array(cap);
 CIV.p0=F();CIV.pa=F();CIV.pf=F();CIV.pr=F();CIV.ph=F();   // istanti: inizio del panico · inizio della corsa · inizio della dissolvenza · fine della corsa (sparito al riparo) · ritorno sul percorso (0 = mai stato nel panico)
 CIV.pb=f();CIV.pv=f();CIV.ox=f();CIV.oy=f();   // distanza lungo il percorso all'inizio · velocità della corsa · origine del pericolo
 CIV.pm=new Uint8Array(cap);CIV.pd=new Int8Array(cap);CIV.pq=new Uint8Array(cap);   // reazione · verso della corsa · stato da disegnare (0 cammina, 1 fermo, 2 corre, 3 a terra)
 CIV.pzw=Math.ceil(WW/PZ_CELL);CIV.pzh=Math.ceil(WH/PZ_CELL);CIV.pzS=new Float32Array(CIV.pzw*CIV.pzh);CIV.pzK=new Float32Array(CIV.pzw*CIV.pzh);
 if(typeof NET!=='undefined')NET.pz=[]}
// numero fisso 0..1 da due interi e dal seed (uguale su tutti i dispositivi)
function pzH(a,b){let h=Math.imul((a|0)^0x632be5ab,0x9e3779b1)^Math.imul(b|0,0x85ebca77)^(M.seed|0);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return(h>>>0)/4294967296}
const pzCell=(x,y)=>clamp(y/PZ_CELL|0,0,CIV.pzh-1)*CIV.pzw+clamp(x/PZ_CELL|0,0,CIV.pzw-1);
// sparo (colpo appena nato, lanciafiamme): evento piccolo, al massimo uno ogni PZ_CD_SHOT s per cella · prima il controllo più economico
function civShot(x,y){if(!CIV.n||!CIV.pzS||!authority())return;const c=pzCell(x,y);if(CIV.t<CIV.pzS[c])return;CIV.pzS[c]=CIV.t+PZ_CD_SHOT;civPanic(x,y,PZ_R_SHOT*US,1)}
// crea l'evento (solo chi decide), lo applica qui e lo mette in coda per la rete se qualcuno ha reagito
function civPanic(x,y,R,weak){if(!CIV.n||!CIV.pzK||!G.started||!authority())return;
 if(!weak){const c=pzCell(x,y);if(CIV.t<CIV.pzK[c])return;CIV.pzK[c]=CIV.t+PZ_CD}
 x=Math.round(x);y=Math.round(y);R=Math.round(R);const t=Math.round(CIV.t*100)/100,arm=[];   // valori arrotondati: gli stessi che viaggiano in rete
 if(civPzApply(x,y,R,t,arm,true)&&NET.on&&NET.host)NET.pz.push(arm.length?[x,y,R,t,arm]:[x,y,R,t])}
// applica un evento (host e client): restituisce quanti civili reagiscono · arm = civili armati (l'host lo riempie, il client lo legge)
function civPzApply(x,y,R,t,arm,host,only,mf){const D=CIV.d,MQ=CIV.mq,PH=CIV.ph,k=Math.round(t*100),R2=R*R,Rf=R+300,noArm=!!MQ||!!G.tut,one=only!=null&&only>=0,fast=!one&&Math.abs(t-CIV.xt)<1;let n=0,na=-1,ne=0,sx=0,sy=0,sd=SFX_R;   // only: solo quel civile (interrogatorio), mf: reazione decisa
 if(!host&&arm)for(const j of arm)if(j>=0&&j<CIV.n&&(!D[j]||D[j]===4)){D[j]=2;CIV.gd=1}   // armati dall'host: il civile sparisce, l'unità arriva con lo snapshot
 for(let i=one?only:0,i1=one?Math.min(only+1,CIV.n):CIV.n;i<i1;i++){const d=D[i];if((d&&d!==4)||PH[i]>t||i===CIV.bxi)continue;   // morto, attivato, già nel panico · il portavalori non scappa e non si ripara
  if(fast&&!d&&(PH[i]===0||PH[i]<t-1)){const ex=CIV.X[i]-x,ey=CIV.Y[i]-y;if(ex>Rf||ex<-Rf||ey>Rf||ey<-Rf)continue}   // filtro veloce con la posizione attuale (gli orologi differiscono al massimo di 0,5 s: il margine lo copre) · fast: solo se le posizioni sono di adesso (CIV.xt, istante dell'ultimo civTick); mentre il client carica sono ferme e scartava civili che sull'host scappavano
  const r=CIV.rd[CIV.r[i]],L=r.L,s=civBase(i,t,L),fw=_BF;civRail(r,s);
  const car=CIV.k[i],tx=_RL[2],ty=_RL[3],off=car?(fw?1:-1)*r.w*.22:CIV.o[i],px=_RL[0]-ty*off,py=_RL[1]+tx*off,dx=px-x,dy=py-y;
  if(!one&&dx*dx+dy*dy>R2)continue;   // la posizione in quell'istante, uguale ovunque
  const h1=pzH(i*8+1,k),h4=pzH(i*8+4,k),h5=pzH(i*8+5,k);let m;
  if(mf)m=mf;
  else if(MQ&&MQ[i])m=h1<.55?PZ_CALM:PZ_WATCH;   // talpa: niente panico, si allontana calma o va a vedere (per riferire)
  else if(car)m=h1<.65?PZ_FLEE:PZ_BRAKE;
  else{if(!noArm&&pzH(i*8+2,k)<PZ_ARM_P[r.pc|0]){   // si arma (deciso solo da chi simula: tetto per evento e in tutta la mappa)
    if(host){if(na<0){na=0;for(const u of units)if(u.pzc&&!u.dead)na++}
     if(ne<PZ_ARM_N&&na<PZ_ARM_MAX){civArm(i,px,py,x,y);arm.push(i);ne++;na++;n++;continue}}
    m=PZ_FLEE}   // tetto raggiunto (o client: non era nell'elenco): fugge
   else{const q=pzH(i*8+3,k)<.35?h1:pzH(CIV.r[i]*8+6,k);m=q<.62?PZ_FLEE:q<.76?PZ_DROP:q<.9?PZ_FREEZE:PZ_CUR}}   // 65% fa come gli altri sullo stesso percorso (i gruppi reagiscono insieme), 35% di testa sua
  const w=m===PZ_FLEE?(car?.1+.3*h4:.05+.4*h4):m===PZ_DROP?1+1*h4:m===PZ_FREEZE?(mf?2.8+1.8*h4:1.2+1*h4):m===PZ_CUR?1.8+1.2*h4:m===PZ_CALM?.2+.4*h4:m===PZ_WATCH?.3+.4*h4:m===PZ_BOLT?.05:.6+.8*h4,   // attese brevi: la reazione si vede, poi si corre · mani alzate dell'interrogatorio: più a lungo
   dd=Math.hypot(dx,dy)||1,dot=dx*tx+dy*ty,room=v=>v>0?L-s:s;   // strada che resta davanti in quel verso
  let dir=car?(fw?1:-1):dot>0?1:dot<0?-1:(fw?1:-1);   // a piedi: verso che allontana dal pericolo · auto: tirano dritto
  if(m===PZ_WATCH)dir=-dir;   // la talpa va verso il pericolo
  else if(!car&&room(dir)<PZ_ROOM*US&&room(-dir)>2*room(dir)&&Math.abs(dot)<.5*dd)dir=-dir;   // poca strada da quella parte e pericolo di lato: scappa dall'altra
  const pv=CIV.v[i]*(car?PZ_CAR_V:m===PZ_CALM||m===PZ_WATCH?1:m===PZ_BOLT?2.6:PZ_V[0]+(PZ_V[1]-PZ_V[0])*h5),rT=car?PZ_RUN_CAR[0]+(PZ_RUN_CAR[1]-PZ_RUN_CAR[0])*h5:m===PZ_CALM?4+2*h5:m===PZ_WATCH?2.5+1.5*h5:PZ_RUN[0]+(PZ_RUN[1]-PZ_RUN[0])*h5,   // talpe: al passo, poi spariscono in un edificio
   run=Math.min(rT,room(dir)/(pv*US)+.15),pr=t+w+run;   // corre finché ha tempo o finché finisce la strada (lì sparisce: niente civili fermi in fondo)
  CIV.pm[i]=m;CIV.pd[i]=dir;CIV.p0[i]=t;CIV.pa[i]=t+w;CIV.pr[i]=pr;CIV.pf[i]=pr-Math.max(PZ_FADE_MIN,Math.min(PZ_FADE,run));CIV.ph[i]=pr+PZ_HIDE[0]+(PZ_HIDE[1]-PZ_HIDE[0])*pzH(i*8+7,k);   // svanisce correndo negli ultimi secondi
  CIV.pb[i]=s;CIV.pv[i]=pv;CIV.ox[i]=x;CIV.oy[i]=y;n++;
  if(!one&&m<=PZ_CUR&&civScream(i)){const e=Math.hypot(px-ear.x,py-ear.y);if(e<sd){sd=e;sx=px;sy=py}}}   // urla il più vicino a chi ascolta
 if(sd<SFX_R)screamAt(sx,sy,0);return n}
// reazione di un solo civile decisa da chi simula (interrogatorio della missione Le talpe): la applica qui e la manda in rete come un evento del panico
// mf = reazione · arm = [i] se il civile è già stato tolto (diventato un'unità): gli altri dispositivi lo tolgono e basta
function civPzOne(i,x,y,mf,arm){if(!CIV.ph||!authority())return;x=Math.round(x);y=Math.round(y);const t=Math.round(CIV.t*100)/100;
 if(!arm)civPzApply(x,y,0,t,null,true,i,mf);if(NET.on&&NET.host)NET.pz.push([x,y,0,t,arm||0,i,mf|0])}
// posizione di un civile nel panico all'istante t (civTick) · dopo la corsa: rifugiato (d = 4) fino a CIV.ph
function civPzStep(i,r,L,t){if(t>=CIV.pr[i]){CIV.d[i]=4;return}CIV.d[i]=0;
 const dir=CIV.pd[i],pa=CIV.pa[i],m=CIV.pm[i],car=CIV.k[i];let s=CIV.pb[i];
 if(t>pa){s+=dir*CIV.pv[i]*(t-pa)*US;if(s<0)s=0;else if(s>L)s=L}   // in fondo al percorso si ferma (e poi si rifugia)
 civRail(r,s);const tx=_RL[2],ty=_RL[3],off=car?(dir>0?1:-1)*r.w*.22:CIV.o[i],x=_RL[0]-ty*off,y=_RL[1]+tx*off;CIV.X[i]=x;CIV.Y[i]=y;
 if(t<pa&&!car&&m!==PZ_DROP){CIV.H[i]=Math.atan2(CIV.oy[i]-y,CIV.ox[i]-x);CIV.pq[i]=1}   // fermo: guarda il pericolo
 else{CIV.H[i]=Math.atan2(ty,tx)+(dir>0?0:Math.PI);CIV.pq[i]=t<pa?(m===PZ_DROP?3:1):(s<=0||s>=L?1:2)}}
// civile che si arma (solo chi decide): sparisce come i mezzi attivati e al suo posto nasce un omino armato che attacca tutti (nav, cj) e difende la sua zona (bdf: guinzaglio attorno a hx,hy)
function civArm(i,x,y,ox,oy){CIV.d[i]=2;CIV.gd=1;const mil=CIV.rd[CIV.r[i]].pc===1,u=mkUnit(mil?UK_GRD:UK_HUM,x,y,-1);
 u.nav=1;u.cj=1;u.ms=1;u.st=2;u.bdf=-1;u.pzc=1;u.hx=x;u.hy=y;u.lkx=ox;u.lky=oy;u.lkt=LOST_T;u.h=Math.atan2(oy-y,ox-x);u.bp=.4;fxSpawn(x,y,'#ffd23f',5,true)}
// rete: stato per chi entra a partita in corso (solo i civili ancora nel panico o al riparo) · l'evento 'pz' lo riceve Handlers.pz in AGnet.js
function civPzPack(){const a=[],t=CIV.t;if(!CIV.ph)return a;
 for(let i=0;i<CIV.n;i++){const d=CIV.d[i];if(CIV.ph[i]>t&&(!d||d===4))a.push([i,CIV.pm[i],CIV.pd[i],CIV.p0[i],CIV.pa[i],CIV.pr[i],CIV.ph[i],CIV.pb[i],CIV.pv[i],CIV.ox[i],CIV.oy[i],CIV.pf[i]])}return a}
function civPzUnpack(a){if(!Array.isArray(a)||!CIV.ph)return;
 for(const e of a){const i=e[0]|0;if(i<0||i>=CIV.n)continue;CIV.pm[i]=e[1];CIV.pd[i]=e[2];CIV.p0[i]=+e[3];CIV.pa[i]=+e[4];CIV.pr[i]=+e[5];CIV.ph[i]=+e[6];CIV.pb[i]=+e[7];CIV.pv[i]=+e[8];CIV.ox[i]=+e[9];CIV.oy[i]=+e[10];CIV.pf[i]=e[11]!=null?+e[11]:+e[5]}}
// ----- disegno: immagini pronte (create una volta sola) -----
// tipi di veicolo civile · w,h = dimensione dell'immagine · cols = colori possibili (un'immagine per colore)
// r = raggio d'impatto prima della scala · v = fattore di velocità
const CIV_VEH=[
 {n:'berlina', w:44,h:26,r:15,v:1,   cols:['#c8ccd4','#c83c3c','#3c6ac8','#d8b840','#141416']},   // #141416: nero dell'Interceptor
 {n:'sportiva',w:46,h:24,r:15,v:1.15,cols:['#d62828','#f77f00','#7b2cbf']},
 {n:'pickup',  w:50,h:28,r:17,v:.95, cols:['#c0392b','#2c6e9b','#e8e8e8','#e0a030','#3a8a5a','#6a7078','#d0d040']},
 {n:'furgone', w:52,h:28,r:18,v:.9,  cols:['#f2f2f2','#e0a030','#4f7fbf','#16181c','#c0392b','#2a9a9a','#8a5ac0']},   // #16181c: nero del furgone dell'A-Team
 {n:'autobus', w:76,h:30,r:24,v:.7,  cols:['#e67e22','#2e86c1']},
 {n:'camion',  w:68,h:30,r:21,v:.75, cols:['#2e86c1','#c0392b','#1e8449','#f1c40f','#e67e22','#d8d8d0','#5a4a8a']},
 {n:'jeep',    w:48,h:26,r:14,v:1,   cols:['#4b5a2a','#6b7a3a']},      // sempre verde militare
 {n:'blindato',w:58,h:30,r:19,v:.8,  cols:['#3f4d24']},
 // mezzi di servizio (in coda: gli indici delle immagini di prima non cambiano) · arm = colpito si "attiva": diventa un'unità AI che attacca tutti (civWake)
 {n:'polizia', w:44,h:26,r:15,v:1.1, cols:['#f2f4f6','#1c2a4a']},
 {n:'pompieri',w:76,h:30,r:23,v:.75, cols:['#c8201a']},
 {n:'ambulanza',w:52,h:28,r:18,v:.95,cols:['#f4f4f2']},
 {n:'militare',w:68,h:30,r:21,v:.75, cols:['#4b5a2a']},
 {n:'portavalori',w:56,h:30,r:19,v:.85,cols:['#8d969e'],one:1}];   // one: mai estratto a caso, uno solo per mappa (civInit, solo in città)
// mezzi armati del traffico: colpiti non esplodono, si attivano (civWake) · hp vita dell'unità · pv perno della torretta (unità del disegno, lungo la prua) · mg sempre mitraglia
const CIV_ARM={portavalori:{hp:VAN_HP,pv:-6,mg:1},polizia:{hp:150,pv:-2,mg:1},pompieri:{hp:240,pv:4,fl:1},ambulanza:{hp:140,pv:0,mg:1},jeep:{hp:180,pv:-4},blindato:{hp:300,pv:6},militare:{hp:260,pv:-10}};   // fl: lanciafiamme (vigili del fuoco)
const CIV_SIR=new Set(['polizia','pompieri','ambulanza']);   // mezzi di soccorso: attivati suonano la sirena (sirPol)
// tabelle per immagine (stesso indice di CIVS.v e di CIV.c): quante sono, raggio d'impatto, fattore di velocità
const CIV_VN=CIV_VEH.reduce((s,t)=>s+t.cols.length,0),CIV_VN0=CIV_VEH.reduce((s,t)=>s+(t.one?0:t.cols.length),0),CIV_VR=[],CIV_VS=[];
for(const t of CIV_VEH)for(let k=0;k<t.cols.length;k++){CIV_VR.push(t.r*CIV_SV);CIV_VS.push(t.v)}
const CIV_VL=[];for(const t of CIV_VEH)for(let k=0;k<t.cols.length;k++)CIV_VL.push(t.w*CIV_SV);   // lunghezza dell'immagine di ogni auto (per la carcassa)
const CIV_VT=[];for(const t of CIV_VEH)for(let k=0;k<t.cols.length;k++)CIV_VT.push(t);              // tipo di ogni immagine (CIV.c è l'indice dell'immagine, non del tipo)
const CIV_VR0=CIV_VR.slice();let CIV_RV=Math.max(...CIV_VR);
function civScale(){const k=US*VK*CIV_COL;for(let i=0;i<CIV_VR0.length;i++)CIV_VR[i]=CIV_VR0[i]*k;CIV_RV=Math.max(...CIV_VR)}   // raggio delle auto in strada: in scala col disegno (US × VK negli esterni) e un po' dentro la sagoma · la chiama scaleSetLate a ogni partita                                         // raggio massimo (serve alla griglia dei colpi)

// ===== armerie: alcuni edifici scelti dal seed (uguali su tutti i client, niente rete) =====
const ARM={list:[],near:null};                                  // near = armeria a portata del giocatore locale
function armInit(){ARM.list=[];ARM.near=null;
 // Megastruttura: le armerie sono solo quelle della stanza armeria e le casse-armeria dell'hangar (o.armB);
 // gli edifici speciali vanno solo in stanze di tipo coerente (o.rt), altrimenti quel tipo non c'è.
 if(xMG(M.th)&&M.blds.some(o=>o.armB&&!o.dead)){for(const o of M.blds)if(o.armB&&!o.dead){o.arm=1;ARM.list.push(o)}
  SPB.list=[];SPB.near=null;const RT={pol:['sicurezza','armeria'],pri:['sicurezza','magazzino','stiva'],hos:['lab','infermeria'],off:['macchine','hangar','motori','pompe','dock','moonpool'],rad:['server','server2','comando','ponte','osservatorio'],gen:['reattore','macchine','motori','pompe']};   // astronave: armeria, stiva, infermeria, motori, ponte
  const S=rng(M.seed+7919),tys=Object.keys(SB_TYPES).map(k=>[S(),k]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]).slice(0,S()*(SB_MAX+1)|0);
  const pool=M.blds.filter(o=>o.ty=='house'&&!o.bar&&!o.vipB&&!o.tg&&!o.rb&&!o.sp&&!o.dead&&!o.arm).map(o=>[S(),o]).sort((a,b)=>a[0]-b[0]);
  for(const ty of tys)for(const[,o]of pool){if(o.sb||!(RT[ty]||[]).includes(o.rt))continue;
   if(ARM.list.concat(SPB.list).every(b=>Math.hypot(o.x-b.x,o.y-b.y)>600)){o.sb=ty;SPB.list.push(o);break}}
  return}
 // In cooperativa/single l'armeria-obbligatoria è l'edificio idoneo più vicino allo spawn:
 // qualunque cosa ci sia vicino (città, griglia, ville, edifici singoli), si prende il primo
 // "house" senza ruoli speciali e lo si trasforma in armeria.
 // Se non c'è nessun edificio idoneo vicino, ci si accontenta delle sole N_ARM armerie casuali.
 let spawnArm=null;
 if(G.mode!=1){
  let best=null,bd=1e9;
  for(const o of M.blds){
   if(o.dead||o.ty!=='house'||o.bar||o.vipB||o.tg||o.rb||o.sp)continue;
   if(o.w<100||o.h<100)continue;
   const d=Math.hypot(o.x-START[0],o.y-START[1]);
   if(d<bd){bd=d;best=o}
  }
  if(best){best.arm=1;ARM.list.push(best);spawnArm=best}
 }
 // Le N_ARM armerie casuali (escluse quelle già scelte; spawnArm è già in ARM.list).
 const R=rng(M.seed+5107),pool=M.blds.filter(o=>o.ty=='house'&&!o.bar&&!o.vipB&&!o.tg&&!o.rb&&!o.sp&&!o.dead&&!o.arm&&o.w>=100&&o.h>=100).map(o=>[R(),o]).sort((a,b)=>a[0]-b[0]);
 const nArm=Math.max(0,N_ARM+campArmD());   // campagna: Rifornimenti (armerie in più) o Nessun rifornimento (solo quella della base)
 for(const[,o]of pool){if(ARM.list.length>=nArm+(spawnArm?1:0))break;
  if(ARM.list.every(b=>Math.hypot(o.x-b.x,o.y-b.y)>1100)){o.arm=1;ARM.list.push(o)}}
 // Edifici speciali facoltativi: da 0 a SB_MAX tipi diversi (scelti dal seed), ognuno su un edificio idoneo lontano dagli altri
 SPB.list=[];SPB.near=null;
 const S=rng(M.seed+7919),tys=Object.keys(SB_TYPES).map(k=>[S(),k]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]).slice(0,S()*(SB_MAX+1)|0);
 for(const ty of tys)for(const[,o]of pool){if(o.arm||o.sb)continue;
  if(ARM.list.concat(SPB.list).every(b=>Math.hypot(o.x-b.x,o.y-b.y)>900)){o.sb=ty;SPB.list.push(o);break}}}
function armTick(){let best=null,bd=ARM_R,sb=null,sd=ARM_R;
 if(G.menu===1){if(G.over||P.hp<=0)saveConfig();else $('cfg').classList.add('arm')}else if(G.menu===2&&G.over)boxHide()   // menu 2: finestra di una cassa bonus   // chiuso da solo se la partita finisce o il mech muore; se era aperto dal caricamento diventa trasparente
 if(P.hp>0&&!P.air&&!(P.vid>=0)&&!G.over&&!G.ext&&!G.menu){for(const o of ARM.list){if(o.dead)continue;const l=toLocal(o,P.x,P.y),d=bsd(o,l[0],l[1]);if(d<bd){bd=d;best=o}}
  for(const o of SPB.list){if(o.dead||!SB_TYPES[o.sb].t)continue;const l=toLocal(o,P.x,P.y),d=bsd(o,l[0],l[1]);if(d<sd){sd=d;sb=o}}}   // solo quelli che si usano col tasto R
 ARM.near=best;SPB.near=sb;boxTick()}
// ===== edifici speciali facoltativi (uguali su tutti i client, scelti in armInit) =====
const SPB={list:[],near:null};                                   // near = ospedale/officina/radar/generatore a portata del giocatore locale
// centrale di polizia colpita (da chiunque): ondata di poliziotti che attaccano tutti (solo singolo/host; i client li ricevono dallo snapshot)
function polWave(o){if(G.t<(o.pw==null?-1e9:o.pw)+POL_CD)return;o.pw=G.t;
 const n=Math.min(POL_N,POL_MAX-units.filter(u=>u.pol&&!u.dead).length);let c=0;
 for(let tr=0;tr<80&&c<n;tr++){const a=Math.random()*TAU,d=o.r+30+Math.random()*60,x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d;
  if(!clearAt(x,y,14))continue;
  const u=mkUnit(UK_POL,x,y,-1);u.pol=1;u.ms=1;u.st=2;u.hx=o.x;u.hy=o.y;u.lkx=o.x;u.lky=o.y;u.lkt=LOST_T;u.h=a;c++}
 if(c){announce('Centrale di polizia attaccata: la polizia spara a chiunque!');sfxAt(SFX_LIST.toGrunt,.8,o.x,o.y,0)}}
// ===== SIRENA DELLA POLIZIA (sfx/AGsirena.mp3) =====
// sirTick: finché c'è un'unità della polizia attiva (poliziotti usciti dalla centrale, volanti e auto della polizia attivate) la sirena suona in loop,
// UNA sola voce per tutte: quella più vicina decide volume, lato (destra/sinistra) e quanto è ovattata · niente dati in rete (anche i client vedono le unità nello snapshot)
// contro l'affaticamento: a ogni attivazione tono e volume di base nuovi (sfxVar, mai uguali alla volta prima), poi il tono ondeggia piano (due onde lente) e il timbro segue la distanza
// polSirenAmb: in città, ogni tanto una sirena lontana come sottofondo (solo in locale), mai mentre suona quella vera
SFX_VAR[SFX_LIST.siren]={r:.08,g:.25,t:.6};   // variazione della sirena: tono ±8%, volume fino a −25%, timbro (solo sottofondo: nel loop il timbro lo decide la distanza)
const SIR={on:0,s:null,g:null,f:null,p:null,au:null,v:null,t:0,q:0,u:null,d:1e9};
const sirPol=u=>!u.dead&&u.hp>0&&(u.k===UK_POL||(u.vs>=4&&u.vs<=6)||(u.vc!=null&&CIV_VT[u.vc]&&CIV_SIR.has(CIV_VT[u.vc].n)));   // polizia, ambulanze e vigili del fuoco (a terra e volanti)
function sirStop(){const c=AC;if(SIR.g&&c){const t=c.currentTime,g=SIR.g,s=SIR.s;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.6);try{s.stop(t+.65)}catch(_){}
  s.onended=()=>{for(const x of[s,g,SIR.f2,SIR.p2])try{x&&x.disconnect()}catch(_){}}}
 if(SIR.au)try{SIR.au.pause()}catch(_){}
 SIR.on=0;SIR.s=SIR.g=SIR.f=SIR.p=SIR.au=null}
function sirStart(){const src=SFX_LIST.siren,b=sfxLoad(src);if(b===0)return;SIR.v=sfxVar(src);SIR.t=Math.random()*100;SIR.on=1;
 if(b===-1){try{const a=new Audio(src);a.loop=true;a.volume=0;a.preservesPitch=false;a.playbackRate=SIR.v.rate;const r=a.play();if(r&&r.catch)r.catch(()=>{});SIR.au=a}catch(_){}return}   // ripiego <audio>
 try{const c=AC;if(c.state=='suspended')c.resume();const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=b;s.loop=true;s.playbackRate.value=SIR.v.rate;g.gain.value=0;f.type='lowpass';f.frequency.value=12000;
  s.connect(f);f.connect(g);let o=g;if(c.createStereoPanner){SIR.p=c.createStereoPanner();g.connect(SIR.p);o=SIR.p}o.connect(c.destination);s.start();SIR.s=s;SIR.g=g;SIR.f=f;SIR.f2=f;SIR.p2=SIR.p}catch(_){SIR.on=0}}
function sirTick(dt){if(!M||!G.started||G.baking||G.over||G.mode==1){if(SIR.on)sirStop();return}
 {const D=Mi();if(D.siren&&D.siren()){if(!SIR.on)sirStart();if(!SIR.on)return;SIR.t+=dt;   // allarme di missione (Infiltrazione): sirena in loop ovunque, non legata a un'unità
  const vol=clamp(SIREN_ALARM_VOL*SIR.v.gain*SFX_VOL,0,1),rate=SIR.v.rate*(1+.035*Math.sin(SIR.t*.23)+.015*Math.sin(SIR.t*.71));
  if(SIR.au){SIR.au.volume=vol;SIR.au.playbackRate=rate;return}const c=AC,t=c.currentTime;SIR.g.gain.setTargetAtTime(vol,t,.12);SIR.s.playbackRate.setTargetAtTime(rate,t,.3);SIR.f.frequency.setTargetAtTime(9000,t,.2);if(SIR.p)SIR.p.pan.setTargetAtTime(0,t,.1);return}}
 SIR.q-=dt;if(SIR.q<=0){SIR.q=.25;let b=null,bd=1e9;for(const u of units){if(!sirPol(u))continue;const d=Math.hypot(u.x-ear.x,u.y-ear.y);if(d<bd){bd=d;b=u}}SIR.u=b;SIR.d=bd}   // 4 volte al secondo: chi è la sirena più vicina
 const u=SIR.u;if(!u||u.dead||SIR.d>SFX_R*1.25){if(SIR.on)sirStop();return}
 if(!SIR.on)sirStart();if(!SIR.on)return;
 SIR.t+=dt;const d=Math.hypot(u.x-ear.x,u.y-ear.y),k=clamp(1-d/(SFX_R*1.25),0,1),vol=clamp(SIREN_VOL*SIR.v.gain*SFX_VOL*k*k*(.35+.65*k),0,1),
  rate=SIR.v.rate*(1+.035*Math.sin(SIR.t*.23)+.015*Math.sin(SIR.t*.71)),pan=clamp((u.x-ear.x)/SFX_R*1.6,-1,1);
 if(SIR.au){SIR.au.volume=vol;SIR.au.playbackRate=rate;return}
 const c=AC,t=c.currentTime;SIR.g.gain.setTargetAtTime(vol,t,.12);SIR.s.playbackRate.setTargetAtTime(rate,t,.3);SIR.f.frequency.setTargetAtTime(1200+10800*k,t,.2);if(SIR.p)SIR.p.pan.setTargetAtTime(pan,t,.1)}
let sirAmbT=-1;
function polSirenAmb(dt){sirTick(dt);if(!M||M.hi||(M.th|0)!==0||!G.started||G.baking||G.over)return;   // sottofondo solo in Città (all'aperto)
 if(sirAmbT<0){sirAmbT=SIREN_AMB[0]*.5+Math.random()*(SIREN_AMB[1]-SIREN_AMB[0]);return}
 sirAmbT-=dt;if(sirAmbT>0)return;sirAmbT=SIREN_AMB[0]+Math.random()*(SIREN_AMB[1]-SIREN_AMB[0]);
 if(SIR.on)return;const n=performance.now(),k=SFX_LIST.siren;if(sfxT[k]>n)return;sfxT[k]=n+SIREN_GAP;
 sfx(k,SIREN_AMB_VOL[0]+Math.random()*(SIREN_AMB_VOL[1]-SIREN_AMB_VOL[0]),(Math.random()*2-1)*.8)}
// caserma nemica colpita da un giocatore: escono militari (guardie già armate) alleati dell'AI, che difendono la caserma entro BAR_DEF_LEASH (solo singolo/host; i client li ricevono dallo snapshot)
// quanti dipende dalla difficoltà (diffBarDef: 12 a difficoltà 10) · al massimo una uscita ogni BAR_DEF_CD s per caserma, mai più di quelli di un'uscita vivi insieme · non contano per le caserme (ms)
function barWave(o){if(G.t<(o.bdw==null?-1e9:o.bdw)+BAR_DEF_CD)return;
 const N=diffBarDef(G.diff),n=N-units.filter(u=>u.bdf===o.id&&!u.dead).length;if(n<=0)return;o.bdw=G.t;let c=0;
 for(let tr=0;tr<100&&c<n;tr++){const a=Math.random()*TAU,d=o.r+30+Math.random()*70,x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d;
  if(inWater(x,y,16)||!clearAt(x,y,14))continue;
  const u=mkUnit(UK_GRD,x,y,-1);u.bdf=o.id;u.ms=1;u.st=2;u.hx=o.x;u.hy=o.y;u.lkx=o.x;u.lky=o.y;u.lkt=LOST_T;u.h=a;u.bp=.4;fxSpawn(x,y,'#ff9a3a',6,true);c++}
 if(c){announce('Caserma attaccata: escono '+c+' militari a difenderla!');sfxAt(SFX_LIST.toGrunt,.8,o.x,o.y,0)}}
// prigione distrutta da un giocatore: PRI_N prigionieri liberati diventano suoi wingman (solo singolo/host)
function priBreak(o,by){const q=by===NET.id?P:others[by];if(!q)return;let c=0;
 for(let tr=0;tr<60&&c<PRI_N;tr++){const a=Math.random()*TAU,d=o.r+20+Math.random()*50,x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d;
  if(inWater(x,y,20)||!clearAt(x,y,20))continue;
  const w=spawnWingman(by,x,y,a);w.pri=1;c++;   // pri: non occupano i posti dell'upgrade Wingman
  if(NET.on)bcast({t:'pwmg',id:by,uid:w.id,x,y,a,pr:1})}
 if(c)announce(q.name+' ha liberato '+c+' prigionieri: diventano i suoi wingman!')}
