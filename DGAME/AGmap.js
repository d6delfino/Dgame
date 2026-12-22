'use strict';
/* AIRGRUNT · AGmap.js — BASE DELLA MAPPA (solo dati, nessun disegno), comune ai due motori del generatore e alla partita.
   Il generatore vero e proprio sta nei file AGgen*: tabelle dei temi (AGgenCat.js), cataloghi (AGgenCat.js, AGgenIn.js), motori (AGgen.js per gli esterni,
   AGgenIn.js per gli interni), arredo (AGgen.js). Qui ci sono i pezzi su cui poggiano:
   1) temi per la partita (THEMES), colori e tipi di stanza degli interni (XP, XRT, XNAME, xFloorOf) · 2) geometria dei poligoni convessi degli interni (xPg, xDep…)
   6) regole di gioco del vuoto, dell'Air e della visuale (xVoid, xAirPush, xHiBlock) · missione del tema (thResolve, thMission)
   palette, sagome speciali, tipi di zona e di terreno (BPAL, PAL_*, bgeomEx, ZT, BIO) · rumore della natura (mapNoise)
   kit di piazzamento (mapKit: edifici, muri, strade, alberi, rocce, controlli) · natura (genNature: costa, quote, laghi, fiumi, isole, boschi, rocce)
   strade (PLAN.runs/road, genRoads, connectRoads), terrazze (platMake), radure delle missioni (missionKeep), dettagli (genDetail), rifiniture (finishMap)
   Tutto deriva dal seed: host e client ottengono la stessa mappa. Gli oggetti "veri" (edifici, muri, alberi, rocce) vanno in M.obs; ciò che è solo
   disegnato a terra va in M.flat (lo dipinge AGbake.js). Coordinate (u,v): u cresce verso il mare, v corre lungo la costa (toUV/fromUV in AGworld.js).
   INTERNI: la mappa è l'unione di SPAZI convessi (stanze, corridoi, moduli, tubi); fuori c'è il VUOTO (M.VD): conta come acqua profonda, nessuno ci passa.
     Muri e porte sono ALTI (fermano Grunt, Air, colpi in volo e visuale; le porte si abbattono); casse, macchinari e cabine sono BASSI (l'Air ci vola sopra).
   Disegno: AGmapX.js (oggetti e sfondo degli interni), AGmapX.js (sfondo e disegni degli esterni alieni). */

// ====================================================================================================
// ===== 1) temi =====
// dati dei temi per la partita (la generazione legge le tabelle di AGgenCat.js): in = interno (niente notte) · ext = pittura dello sfondo degli esterni alieni (AGmapX.js)
// noPed: niente omini · civV: mezzi civili ammessi
// ped: disegno degli omini (eva tuta spaziale, evam tuta marziana, dive sub con bombole, crew tuta da equipaggio, crewW equipaggio sottomarino)
// pa: [disegno, N] = un omino ogni N usa un altro disegno · veh: disegno dei mezzi civili (rover lunare, rovm rover marziano, hover a levitazione, crawl cingolato del ghiaccio, sub sottomarino)
// (disegni in AGmapX.js: xPedArt, XVEH · jeep, blindato e mezzi militari restano quelli di sempre, tranne i sottomarini del fondale)
const THEMES=[
 {n:'Città'},
 {n:'Base lunare',ext:'moon',ped:'eva',veh:'rover'},
 {n:'Megastruttura',in:1},
 {n:'Astronave',in:1,ped:'crew',pa:['eva',4]},
 {n:'Base sottomarina',in:1,ped:'crewW'},
 {n:'Base marziana',ext:'mars',ped:'evam',veh:'rovm'},                                         // canyon e altopiani, massi enormi, polvere rossa
 {n:'Miniera su Nettuno',ext:'nep',noPed:1,civV:['camion','pickup','furgone','blindato'],veh:'crawl'},   // ghiaccio, laghi di metano, cristalli: niente omini, solo mezzi da lavoro
 {n:'Fondale marino',ext:'sea',ped:'dive',pa:['fish',3],veh:'sub'},                                         // base sottomarina all'aperto: sub con bombole (e un pesce ogni 3), sottomarini al posto delle auto
 {n:'Stazione orbitale',ext:'orb',ped:'eva',veh:'hover'},                                      // solo piattaforme: fuori c'è il vuoto (M.VD) e sotto si vede il pianeta
 {n:'Base militare',in:1},                                               // interni a tema (generatori di 2 e 4, grafica propria: GTH 9..13 in AGgenCat.js)
 {n:'Stazione spaziale',in:1,ped:'crew',pa:['eva',4]},
 {n:'Nave in mare',in:1},
 {n:'Sottomarino',in:1,ped:'crewW'},
 {n:'Miniera',in:1}];
// temi al chiuso (stanze e corridoi: colonne-lampione, porte, muri esterni a vetrata, armerie): quelli con space 'rooms' nella tabella (AGgenCat.js)
const xMG=th=>!!(GTH[th]&&GTH[th].space=='rooms');
// colori di ogni tema interno: muri interni [bordo, faccia, spigolo], muri esterni, accento, luce, porte, pilastri, scafo attorno, casse, metallo, led, tessuti
const XP={
 2:{wall:['#1e232c','#3f4655','#5d6678'],wallO:['#141a24','#2a3446','#41506a'],acc:'#ffc83a',glow:'#6fd8ff',door:['#2c323e','#ffc83a'],pil:['#d6d1c4','#9a9488'],rim:'#0f1622',
  crate:[['#9a7448','#6e5232'],['#5d6b78','#3c4651'],['#b0803a','#7a5624'],['#6b3a3a','#4a2626']],metal:['#6b7484','#454c58'],led:['#5cf2ff','#7dff8a','#ff5a7a'],cloth:['#3d5a80','#8a3d4a','#4a6b4a','#6a5a8a'],roof:['#3a4252','#5a6478','#2a303c']},
 3:{wall:['#1a1e24','#373e48','#56606c'],wallO:['#101318','#262c34','#3e4652'],acc:'#ff8a1e',glow:'#7fe3ff',door:['#2a3038','#ff8a1e'],pil:['#5a636e','#2e343c'],rim:'#232931',
  crate:[['#5e6b3a','#3e4826'],['#a05a1e','#6e3c12'],['#4a5866','#2e3842'],['#7a7a2a','#50501a']],metal:['#5a636e','#363c44'],led:['#7fe3ff','#ffb040','#ff4a4a'],cloth:['#2e4a6b','#4a4a4a','#6b2e2e','#2e5a4a'],roof:['#2e343c','#4a525e','#20252b']},
 4:{wall:['#16292e','#2f5058','#4a747c'],wallO:['#0c1c22','#1f3d45','#386068'],acc:'#ffd23f',glow:'#6ff0ff',door:['#1f3c44','#ffd23f'],pil:['#5a868e','#2a4a52'],rim:'#12303a',
  crate:[['#c9a227','#8a6d14'],['#2a8a8a','#1a5a5a'],['#b85a2a','#7a3a18'],['#7a8a8a','#4a5a5a']],metal:['#4f6e74','#2f474c'],led:['#6ff0ff','#7dff8a','#ffd23f'],cloth:['#2a5a6b','#6b4a2a','#3a6b4a','#5a3a6b'],roof:['#2a4a52','#41666f','#1c343a']},
 // interni a tema (wst = stile di muri esterni, scafo e muri interni: xOuterDeco / xDrawBWall in AGmapX.js)
 9:{wall:['#22252a','#4a4e54','#6a6f76'],wallO:['#16181c','#33373d','#4c5158'],acc:'#ffb000',glow:'#ffe6b0',door:['#3a3f46','#d8a020'],pil:['#8a8e94','#5a5e64'],rim:'#2c2c2e',wst:'bunker',
  crate:[['#5a6a3a','#3a4626'],['#4a5058','#2e3238'],['#7a6a42','#544830'],['#3a4a2e','#26301e']],metal:['#6a7078','#44484e'],led:['#ff3a3a','#7dff8a','#ffb000'],cloth:['#3a4a3a','#2e3a4e','#4a3a2e','#5a5a4a'],roof:['#4a4e54','#62676e','#33363b']},
 10:{wall:['#2a3038','#a8b0bc','#d8dee6'],wallO:['#1a1f26','#7a8494','#b4bcc8'],acc:'#3aa8ff',glow:'#cfe8ff',door:['#5a6474','#3aa8ff'],pil:['#e0e4ea','#a8b0bc'],rim:'#2a3240',wst:'station',
  crate:[['#d8dce2','#a0a6ae'],['#3a6aa8','#24487a'],['#c86a2a','#8a4418'],['#5a6474','#3a424e']],metal:['#a8b0bc','#6a7280'],led:['#5cc8ff','#7dff8a','#ff5a7a'],cloth:['#3a5a8a','#5a6a7a','#2e6a6a','#6a5a8a'],roof:['#8a94a4','#b0b8c4','#5a6474']},
 11:{wall:['#2a2a28','#7a7e78','#a0a49c'],wallO:['#1a1a1a','#3e4446','#5a6062'],acc:'#ff6a1a',glow:'#fff0c8',door:['#4a504a','#ff6a1a'],pil:['#c8c8c0','#8a8a82'],rim:'#2e3436',wst:'ship',
  crate:[['#2a6aa8','#1a4a7a'],['#b83a2a','#7a2418'],['#d8a020','#9a7010'],['#3a7a4a','#24502e']],metal:['#8a8e88','#5a5e58'],led:['#7dff8a','#ff4a4a','#ffd23f'],cloth:['#2e4a6a','#6a2e2e','#4a5a3a','#5a4a3a'],roof:['#6a6e68','#8a8e88','#4a4e48']},
 12:{wall:['#141616','#3a3e3c','#565c58'],wallO:['#0a0b0b','#1e2120','#303432'],acc:'#ff3a2a',glow:'#ff8a6a',door:['#2a2e2c','#c8a020'],pil:['#5a605c','#2e3230'],rim:'#0e1012',wst:'sub',
  crate:[['#4a5a4a','#2e3a2e'],['#5a5a5a','#3a3a3a'],['#7a6a3a','#544826'],['#3a4a5a','#24303c']],metal:['#5a605c','#363a38'],led:['#ff4a3a','#7dff8a','#ffb000'],cloth:['#2e3a4a','#3a3a3a','#4a3a2e','#2e4a3a'],roof:['#2e3230','#464c48','#1e2220']},
 13:{wall:['#2a2016','#5a4632','#7a6448'],wallO:['#1a140e','#3e3022','#5a4a36'],acc:'#ffc83a',glow:'#ffcf7a',door:['#3a3226','#d8a020'],pil:['#7a6a52','#4a3e2e'],rim:'#241a12',wst:'rock',
  crate:[['#8a6a3a','#5a4424'],['#6a4a2a','#463018'],['#c89a3a','#8a6a22'],['#5a5a52','#3a3a34']],metal:['#6a645a','#44403a'],led:['#ffb000','#7dff8a','#ff5a3a'],cloth:['#5a4a3a','#3a4a5a','#6a5a3a','#4a3a2e'],roof:['#4a3e30','#6a5a46','#2e261c']}};
// tipi di stanza per tema [tipo, peso] · nomi scritti sul pavimento
const XRT={
 2:[['atrio',2],['uffici',3],['server',2],['magazzino',2],['lab',2],['macchine',2],['serra',1],['mensa',1],['olo',1],['sicurezza',1]],
 3:[['stiva',3],['alloggi',2],['mensa',1],['infermeria',1],['armeria',1],['serra',1],['lab',2],['macchine',1],['olo',1],['belvedere',1]],
 4:[['acquario',1],['serra',2],['lab',2],['pompe',2],['alloggi',2],['magazzino',2],['osservatorio',1],['mensa',1],['moonpool',1]],
 9:[['portale',1],['comando',1],['briefing',2],['alloggi',2],['mensa',1],['infermeria',1],['lab',2],['magazzino',2],['armeria',1],['sicurezza',1],['server',1]],
 10:[['alloggi',2],['mensa',1],['lab',2],['serra',2],['osservatorio',2],['olo',1],['infermeria',1],['pompe',1],['magazzino',1],['stiva',1]],
 11:[['stiva',4],['alloggi',2],['mensa',1],['macchine',2],['infermeria',1],['magazzino',1],['armeria',1]],
 12:[['alloggi',2],['mensa',1],['macchine',2],['siluri',1],['sonar',1],['magazzino',1],['infermeria',1],['server',1]],
 13:[['scavo',3],['magazzino',2],['pompe',2],['alloggi',1],['mensa',1],['lab',1],['deposito',1],['macchine',1]]};
// nomi delle stanze diversi per tema (scritti sul pavimento): xRtName
const XNAME_T={9:{hangar:'INGRESSO DI SUPERFICIE',comando:'SALA CONTROLLO',alloggi:'ALLOGGI DEL PERSONALE',magazzino:'DEPOSITO',server:'CENTRO DATI'},
 10:{dock:'MODULO DI ATTRACCO',osservatorio:'CUPOLA DI OSSERVAZIONE',serra:'SERRA IDROPONICA',pompe:'SUPPORTO VITALE',stiva:'MAGAZZINO MERCI'},
 11:{hangar:'PONTE DI CARICO',alloggi:'CABINE EQUIPAGGIO',cabina:'CABINA',macchine:'SALA MACCHINE',motori:'SALA MOTORI',ponte:'PLANCIA',mensa:'CAMBUSA',capsule:'SCIALUPPE'},
 12:{hangar:'CAMERA STAGNA',comando:'CENTRALE OPERATIVA',macchine:'SALA MOTORI',motori:'PROPULSIONE',alloggi:'CUCCETTE',cabina:'CUCCETTA'},
 13:{dock:'POZZO DI ACCESSO',magazzino:'DEPOSITO',pompe:'POMPE DI DRENAGGIO',alloggi:'DORMITORIO',lab:'ANALISI CAMPIONI',macchine:'OFFICINA'}};
const xRtName=rt=>(XNAME_T[M?M.th|0:0]||{})[rt]||XNAME[rt];
const XNAME={hangar:'BAIA DI ATTRACCO',atrio:'ATRIO',uffici:'UFFICI',server:'DATA CENTER',magazzino:'MAGAZZINO',lab:'LABORATORIO',macchine:'SALA MACCHINE',serra:'SERRA',mensa:'MENSA',
 olo:'SALA OLOGRAMMI',sicurezza:'SICUREZZA',reattore:'REATTORE',ponte:'PONTE DI COMANDO',motori:'MOTORI',stiva:'STIVA',alloggi:'ALLOGGI',infermeria:'INFERMERIA',armeria:'ARMERIA',
 acquario:'ACQUARIO',comando:'CENTRO OPERATIVO',baia:'BAIA DI CARICO',ripostiglio:'RIPOSTIGLIO',ufficio:'UFFICIO',bagni:'SERVIZI',server2:'SALA SERVER',cabina:'CABINA',capsule:'CAPSULE DI SALVATAGGIO',pompe:'SALA POMPE',osservatorio:'OSSERVATORIO',moonpool:'MOON POOL',dock:'ATTRACCO',belvedere:'PONTE PANORAMICO',portale:'SALA DEL PORTALE',briefing:'SALA BRIEFING',cella:'CELLA',siluri:'SALA SILURI',sonar:'SALA SONAR',scavo:'FRONTE DI SCAVO',deposito:'DEPOSITO ESPLOSIVI',cor:''};
// pavimento per tema e tipo di stanza: [stile, colore 1, colore 2]
function xFloorOf(th,rt,R){const p=a=>a[R()*a.length|0];
 const F={
  2:{hangar:['conc','#5c5f64','#45484d'],armeria:['plate','#4e545c','#32363c'],atrio:['marble','#d2cdc2','#8f897d'],uffici:['carpet',p(['#3b4a5e','#4a3b4e','#3e4f45','#55504a']),'#2a3240'],server:['raised','#5a6272','#3a404c'],
   magazzino:['conc','#6a6a62','#4e4e48'],lab:['lino','#dfe4e6','#b8c0c4'],macchine:['plate','#5a6068','#3a3e44'],serra:['soil','#4a3a26','#2e5a2a'],mensa:['wood','#8a6a48','#6a4e34'],
   olo:['marble','#2a2f3e','#151924'],ripostiglio:['conc','#5a5a54','#42423e'],ufficio:['carpet',p(['#3b4a5e','#5a3b3b','#3e4f45']),'#2a3240'],bagni:['lino','#e8eef0','#9fb4bc'],server2:['raised','#4e5666','#343a46'],sicurezza:['plate','#4e545c','#32363c'],reattore:['hex','#3a4450','#22282e'],cor:['tile2','#7c8290','#5a606c']},
  3:{hangar:['deck','#4a5058','#30353c'],ponte:['deck','#24324a','#141c2a'],motori:['grate','#3a4048','#1c2026'],stiva:['deck','#55584a','#3a3c32'],alloggi:['carpet',p(['#3a3a4e','#2e4048','#4a3a3a']),'#22222c'],
   mensa:['tile','#8a8e94','#62666c'],infermeria:['lino','#e6eaec','#c0c8cc'],armeria:['plate','#4a5058','#2e3238'],serra:['soil','#3a2e20','#2a5a2e'],lab:['lino','#d8dee2','#aab4ba'],
   macchine:['grate','#40464e','#20242a'],olo:['deck','#1e2436','#0e121c'],cabina:['carpet',p(['#3a3a4e','#2e4048','#4a3a3a']),'#22222c'],ripostiglio:['deck','#4a4c44','#34362e'],capsule:['plate','#4a5058','#2e3238'],reattore:['hex','#30363e','#1a1e24'],belvedere:['deck','#2a3442','#18202a'],cor:['grate','#4a5058','#262a30']},
  4:{server2:['raised','#3e5a62','#24383e'],dock:['wet','#3a5a62','#22383e'],acquario:['wave','#2f6f7c','#1d4a54'],serra:['soil','#33301e','#2a5a34'],lab:['lino','#d6e2e4','#a8bcc0'],pompe:['grate','#36545a','#1a2e32'],
   reattore:['hex','#2a4048','#162428'],alloggi:['carpet',p(['#2e4a5a','#4a3a2e','#3a4a3a']),'#1e2a30'],magazzino:['rivet','#4a5856','#2a3634'],osservatorio:['glass','#0a3a4a','#4fa0b0'],
   mensa:['wave','#3a7480','#1f4650'],cabina:['carpet',p(['#2e4a5a','#4a3a2e']),'#1e2a30'],ripostiglio:['rivet','#465452','#283432'],moonpool:['wet','#3e5e64','#243a40'],cor:['rivet','#3e5a60','#1e3236'],
   comando:['rivet','#34505a','#1a2e34'],baia:['wet','#3a5a62','#22383e'],armeria:['rivet','#3e4a4e','#20282a'],sicurezza:['rivet','#3e4a4e','#20282a']},
  9:{hangar:['conc','#5a5c5e','#424446'],portale:['grate','#4a4e54','#2a2e32'],comando:['raised','#4a5058','#30343a'],sicurezza:['plate','#4a4e52','#2e3236'],briefing:['carpet','#3a4048','#262a30'],
   alloggi:['lino','#8a8e86','#6a6e66'],mensa:['tile','#8a8a84','#5e5e58'],infermeria:['lino','#dfe4e2','#b8c0bc'],lab:['lino','#cfd6d6','#a8b2b2'],magazzino:['conc','#5e605c','#464844'],
   armeria:['plate','#4a5048','#2e3430'],server:['raised','#4a5262','#30364a'],server2:['raised','#4a5262','#30364a'],ripostiglio:['conc','#585a56','#40423e'],ufficio:['carpet','#3e463e','#2a302a'],
   cella:['conc','#4e5050','#363838'],bagni:['tile','#c8ccc8','#9aa09a'],reattore:['hex','#3a4248','#22282c'],cor:['lino','#7a7e78','#5a5e58']},
  10:{dock:['deck','#7a828e','#5a626e'],hangar:['deck','#7a828e','#5a626e'],alloggi:['carpet','#3a4a6a','#262e44'],mensa:['tile','#c8ccd2','#9aa0a8'],lab:['lino','#e2e8ee','#b8c2cc'],serra:['soil','#3a2e20','#2a5a2e'],
   osservatorio:['glass','#06101e','#6aa0d0'],olo:['deck','#1e2436','#0e121c'],infermeria:['lino','#eef2f4','#c4ccd2'],pompe:['grate','#5a6270','#3a404c'],magazzino:['deck','#6a7078','#4a5058'],
   stiva:['deck','#5a606a','#3c424a'],cabina:['carpet','#3a4a6a','#262e44'],ripostiglio:['deck','#5a6068','#3e444c'],capsule:['plate','#6a7280','#4a5260'],server2:['raised','#5a6474','#3a4252'],
   sicurezza:['plate','#5a6270','#3a404c'],reattore:['hex','#4a5464','#2a3240'],cor:['tile2','#9aa2ae','#747c88']},
  11:{hangar:['plate','#5a6a5a','#3e4a3e'],stiva:['plate','#4e5a4e','#344034'],alloggi:['carpet','#3a4a5e','#262e3a'],cabina:['carpet','#4a3a3a','#2e2424'],mensa:['tile','#a8a49a','#7a766c'],
   macchine:['grate','#4a4e4a','#2a2e2a'],motori:['grate','#4a4e4a','#2a2e2a'],infermeria:['lino','#e2e6e2','#b8c0b8'],magazzino:['plate','#5a5e56','#3e423a'],armeria:['plate','#4a4e52','#2e3236'],
   ponte:['wood','#7a5a3a','#5a402a'],capsule:['plate','#6a3a2a','#4a281e'],ripostiglio:['plate','#585c54','#3c4038'],bagni:['tile','#c8ccc8','#9aa09a'],sicurezza:['plate','#4a4e52','#2e3236'],
   reattore:['hex','#3e4440','#262a28'],cor:['plate','#6a6e5e','#4a4e40']},
  12:{hangar:['grate','#3a3e3c','#1e2220'],comando:['raised','#2e3434','#1a1e1e'],sicurezza:['raised','#2e3434','#1a1e1e'],alloggi:['carpet','#2e3a44','#1e262c'],cabina:['carpet','#2e3a44','#1e262c'],
   mensa:['tile','#6a6e6a','#4a4e4a'],macchine:['grate','#3a3e3c','#1c201e'],motori:['grate','#3a3e3c','#1c201e'],siluri:['plate','#3e4442','#262a28'],sonar:['raised','#24302e','#141c1a'],
   magazzino:['plate','#424644','#2a2e2c'],infermeria:['lino','#c8d0cc','#a0aaa6'],server:['raised','#2e3a3a','#1c2424'],server2:['raised','#2e3a3a','#1c2424'],ripostiglio:['plate','#3e4240','#262a28'],
   armeria:['plate','#3e4442','#262a28'],reattore:['hex','#2a3232','#161c1c'],cor:['grate','#3e4240','#1e2220']},
  13:{dock:['dirt','#5a4630','#3e3020'],hangar:['dirt','#5a4630','#3e3020'],scavo:['rock','#4e3e2c','#2e2418'],magazzino:['dirt','#5e4a34','#423224'],pompe:['wet','#3e3a30','#24221c'],
   alloggi:['wood','#6a5038','#4a3826'],mensa:['wood','#7a5c40','#56402c'],lab:['conc','#6a665e','#4e4a44'],deposito:['dirt','#5a4430','#3a2c1e'],macchine:['grate','#4a443a','#2a2620'],
   cabina:['wood','#6a5038','#4a3826'],ripostiglio:['dirt','#5a4630','#3e3020'],infermeria:['lino','#cfcabe','#a8a296'],armeria:['plate','#4a4640','#2e2a26'],sicurezza:['plate','#4a4640','#2e2a26'],
   reattore:['hex','#3e3830','#24201a'],cor:['rock','#544432','#33281c']}};
 const T=F[th]||F[2];return T[rt]||T.cor}

// ===== 2) geometria: poligoni convessi =====
// n = normali verso l'esterno [nx, ny, c] (n·p = c sul lato) · bb = riquadro
function xPg(pts){pts=pts.filter((p,i)=>{const q=pts[(i+1)%pts.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1.5});let cx=0,cy=0;for(const p of pts){cx+=p[0];cy+=p[1]}cx/=pts.length;cy/=pts.length;const n=[];
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];let nx=b[1]-a[1],ny=a[0]-b[0];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
  if(nx*((a[0]+b[0])/2-cx)+ny*((a[1]+b[1])/2-cy)<0){nx=-nx;ny=-ny}n.push([nx,ny,nx*a[0]+ny*a[1]])}
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
 return{p:pts,n,cx,cy,bb:[x0,y0,x1,y1]}}
const xDep=(g,x,y)=>{let m=1e9;for(const e of g.n){const d=e[2]-(e[0]*x+e[1]*y);if(d<m)m=d}return m};   // profondità: >0 dentro, <0 fuori
const xRect=(x0,y0,x1,y1)=>xPg([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);
const xOct=(cx,cy,R)=>{const p=[];for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;p.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R])}return xPg(p)};   // lati piatti in alto, in basso e ai fianchi
const xCirc=(cx,cy,R,n,a0)=>{const p=[];for(let i=0;i<n;i++){const a=(a0||0)+i*TAU/n;p.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R])}return xPg(p)};   // cerchio (poligono regolare)
// inviluppo convesso (per le sale irregolari)
function xHull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const p of P){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
 for(let i=P.length-1;i>=0;i--){const p=P[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
 up.pop();lo.pop();return lo.concat(up)}
// tratto di corridoio a qualunque angolo: rettangolo ruotato, allungato di mezza larghezza alle estremità (i tratti si sovrappongono nei gomiti)
const xSeg=(x0,y0,x1,y1,w)=>{const L=Math.hypot(x1-x0,y1-y0)||1,ux=(x1-x0)/L,uy=(y1-y0)/L,h=w/2,nx=-uy*h,ny=ux*h,ax=x0-ux*h,ay=y0-uy*h,bx=x1+ux*h,by=y1+uy*h;
 return xPg([[ax+nx,ay+ny],[bx+nx,by+ny],[bx-nx,by-ny],[ax-nx,ay-ny]])};
// taglio di un poligono convesso: resta la parte con nx*x+ny*y <= c (stesse rette → stessi punti: le pareti in comune combaciano)
function xClip(P,nx,ny,c){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=a[0]*nx+a[1]*ny-c,db=b[0]*nx+b[1]*ny-c;if(da<=0)o.push(a);
 if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o}
// asse di un corridoio {a, b, w larghezza}: i tratti diagonali lo hanno già, quelli dritti lo ricavano dal riquadro
const xAxis=c=>{if(c.axis)return c.axis;const b=c.g.bb,v=c.vert;return v?{a:[(b[0]+b[2])/2,b[1]],b:[(b[0]+b[2])/2,b[3]],w:b[2]-b[0]}:{a:[b[0],(b[1]+b[3])/2],b:[b[2],(b[1]+b[3])/2],w:b[3]-b[1]}};
const xBbHit=(a,b,m)=>a[0]<b[2]+m&&a[2]>b[0]-m&&a[1]<b[3]+m&&a[3]>b[1]-m;
// compenetrazione di due poligoni convessi (assi separatori): >0 si sovrappongono di tanti px
function xPen(a,b){let m=1e9;for(const g of[a,b])for(const e of g.n){let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
 for(const p of a.p){const d=e[0]*p[0]+e[1]*p[1];if(d<a0)a0=d;if(d>a1)a1=d}for(const p of b.p){const d=e[0]*p[0]+e[1]*p[1];if(d<b0)b0=d;if(d>b1)b1=d}
 const o=Math.min(a1,b1)-Math.max(a0,b0);if(o<m)m=o}return m}
// tratti di lato in comune (stessa retta, versi opposti): parete condivisa fra due spazi
function xShared(a,b){const out=[];for(let i=0;i<a.p.length;i++){const e=a.n[i];for(let j=0;j<b.p.length;j++){const f=b.n[j];
 if(e[0]*f[0]+e[1]*f[1]>-.999||Math.abs(e[2]+f[2])>2)continue;
 const A=a.p[i],B=a.p[(i+1)%a.p.length],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,C=b.p[j],D=b.p[(j+1)%b.p.length],
  t1=(C[0]-A[0])*ux+(C[1]-A[1])*uy,t2=(D[0]-A[0])*ux+(D[1]-A[1])*uy,s=Math.max(0,Math.min(t1,t2)),t=Math.min(L,Math.max(t1,t2));
 if(t-s>2)out.push({ax:A[0]+ux*s,ay:A[1]+uy*s,bx:A[0]+ux*t,by:A[1]+uy*t,L:t-s,ux,uy,nx:e[0],ny:e[1],ei:i})}}return out}
const xPath=(g,p)=>{g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath()};

// ===== 6) regole di gioco =====
// il punto (con raggio r) tocca il vuoto?
function xVoid(x,y,r){if(M.orb&&M.orb.ix)return xOrbVoid(x,y,r||0);const V=M.VD,c=(px,py)=>{const i=px/TC|0,j=py/TC|0;return i<0||j<0||i>=GW||j>=GH||V[j*GW+i]===1};
 if(c(x,y))return true;if(r>0)return c(x+r,y)||c(x-r,y)||c(x,y+r)||c(x,y-r);return false}
// chi è finito nel vuoto (spinte, scatti) torna sulla cella di pavimento più vicina
function xVoidOut(p){if(!M.VD)return;if(M.orb&&M.orb.ix){if(!xOrbVoid(p.x,p.y,PR_PUSH))return;const q=xOrbNear(p.x,p.y,PR_PUSH);if(q){p.x=q[0];p.y=q[1];return}}   // stazione orbitale: forme esatte
 if(!xVoid(p.x,p.y,0))return;const ci=clamp(p.x/TC|0,0,GW-1),cj=clamp(p.y/TC|0,0,GH-1);let b=null,bd=1e9;
 // punto più vicino DENTRO la cella di pavimento più vicina (non il suo centro): ci si ferma sul bordo e si scivola lungo il muro, senza rimbalzi
 for(let r=1;r<=6;r++){if(b&&(r-1)*TC>bd)break;for(let j=cj-r;j<=cj+r;j++)for(let i=ci-r;i<=ci+r;i++){if(i<0||j<0||i>=GW||j>=GH||M.VD[j*GW+i])continue;
  const x=clamp(p.x,i*TC+.5,i*TC+TC-.5),y=clamp(p.y,j*TC+.5,j*TC+TC-.5),d=Math.hypot(x-p.x,y-p.y);if(d<bd){bd=d;b=[x,y]}}}
 if(b){p.x=b[0];p.y=b[1];if(M.orb&&M.orb.ix&&xOrbVoid(p.x,p.y,PR_PUSH)){const q=xOrbNear(p.x,p.y,PR_PUSH);if(q){p.x=q[0];p.y=q[1]}}}}
// Air negli interni: la fermano solo gli ostacoli alti (muri, porte, pilastri) e il vuoto; contro un muro rallenta
const _xa=[];
function xAirPush(p,r,dt){const x0=p.x,y0=p.y;
 for(const o of qobs(p.x,p.y,r+60,_xa)){if(!o.hi)continue;for(let it=0;it<4;it++){const l=toLocal(o,p.x,p.y),d=bsd(o,l[0],l[1]);if(d>=r)break;const g=bgr(o,l[0],l[1]),k=r-d,w=toWorld(o,l[0]+g[0]*k,l[1]+g[1]*k);p.x=w[0];p.y=w[1]}}
 xVoidOut(p);const c=Math.hypot(p.x-x0,p.y-y0);if(c>.3){const mv=Math.abs(p.sp||0)*dt+1;p.sp*=Math.max(.25,1-c/mv)}}
// linea di vista bloccata da un ostacolo alto (muri e porte): vale per chi vola e per chi spara a chi vola
function xHiBlock(ax,ay,bx,by){const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);if(d<1)return false;const ux=dx/d,uy=dy/d,st=GCELL*.5,n=Math.ceil(d/st);QST++;
 for(let i=0;i<=n;i++){const s=Math.min(d,i*st),a=GRID.get(gk(Math.floor((ax+ux*s)/GCELL),Math.floor((ay+uy*s)/GCELL)));if(!a)continue;
  for(const o of a){if(!o.hi||o.dead||o.qs===QST)continue;o.qs=QST;if(rayO(o,ax,ay,ux,uy)<d-8)return true}}return false}
// tema della partita: scelto nella lobby (G.theme: 0 esterno, 1..4 speciali, -1 speciale a caso) e risolto dal seed (uguale per tutti)
function thResolve(seed){const t=G.theme==null?0:G.theme;if(t>=0)return t;
 const u=rng((seed^0x7E4A)>>>0)();return u<TH_CITY_P||THEMES.length<2?0:1+((u-TH_CITY_P)/(1-TH_CITY_P)*(THEMES.length-1)|0)}   // a caso: Città con probabilità TH_CITY_P, il resto diviso in parti uguali fra gli altri ambienti
// missione voluta compatibile col tema: se quella scelta non si può fare in questo ambiente se ne estrae una adatta (sempre dal seed)
function thMission(seed,want){const L=misTh(G.th);if(!L||want<=0||L.includes(want))return want;return L[rng((seed^0x3A11)>>>0)()*L.length|0]}

// ====================================================================================================
// GENERAZIONE DELLA MAPPA
// ====================================================================================================
const PAL_ALL=[0,1,2,3,4,5,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28];
const PAL_CITY=[0,1,2,3,4,5,13,14,15,16,13,14,15,17,18,19,20,21,22,23,24,25,26,27,28],PAL_IND=[0,2,3,4,13,22,23,25],PAL_MIL=[3,4],PAL_RES=[1,5,17,20,24,27,21],PAL_COM=[2,13,14,15,18,26,28,22];
const BTOWN=['rect','square','rect','L','T','cross','oct','hex','circle','U','H','Z','tower','quad','fact','U','rect'];
const BPAL_N=BPAL.length;   // palette fisse di AGconf.js: quelle dopo le aggiunge la mappa (tonalità dei quartieri) e si azzerano a ogni mappa nuova
const SPEC={cont:300,silo:650,tank:520,crane:420,ship:1400,carrier:3200,plat:1800,stack:380,cruiser:2800,hatch:900,radar:1100,ctower:900,ctowerq:900,cpylon:420};   // vita di base degli edifici speciali
const ZT=['nature','rural','urban','indus','mil'],ZTI={nature:0,rural:1,urban:2,indus:3,mil:4};                                  // tipo di zona di ogni cella (M.zt)
const BIO={plain:0,forest:1,rock:2,sand:3,urban:4,farm:5};                                                                       // natura del terreno di ogni cella (M.bio)
const rtype=(x,y)=>ZT[M.zt[clamp(y/TC|0,0,GH-1)*GW+clamp(x/TC|0,0,GW-1)]];
// geometria delle forme speciali (le altre le gestisce bgeom di AGworld.js)
function bgeomEx(sh,w,h){const P=prim;let pr;
 switch(sh){
  case'cont':case'plat':case'hatch':case'ctowerq':pr=[P('r',0,0,w/2,h/2)];break;   // ctowerq: torre quadrata del castello
  case'silo':{const n=Math.max(1,Math.round(w/h)),r=h/2;pr=[];for(let i=0;i<n;i++)pr.push(P('c',(i-(n-1)/2)*h,0,r));break}
  case'tank':case'stack':case'ctower':case'cpylon':pr=[P('c',0,0,Math.min(w,h)/2)];break;   // ctower, cpylon: torre e pilone del castello
  case'crane':{const a=w/2,b=h/2;pr=[P('r',-(a-b),0,b,b),P('r',a-b,0,b,b)];break}      // due zampe: in mezzo si passa, la trave è sopra
  case'ship':{const a=w/2,b=h/2,k=Math.min(a*.5,b*2.2);pr=[P('g',0,0,0,0,0,[[-a,-b],[a-k,-b],[a,0],[a-k,b],[-a,b]])];break}
  case'carrier':{const a=w/2,b=h/2;pr=[P('g',0,0,0,0,0,[[-a,-b],[a*.55,-b],[a*.78,-b*.75],[a*.96,-b*.35],[a*.96,b*.35],[a*.78,b*.75],[a*.55,b],[-a,b]])];break}
  case'cruiser':{const a=w/2,b=h/2;pr=[P('r',a*.65,0,a*.25,b*.7),P('r',0,0,a*.5,b*.35),P('r',-a*.15,0,a*.25,b*.95),P('r',-a*.7,0,a*.22,b*.6)];break}
  case'radar':{const r=Math.min(w,h)/2;pr=[P('c',0,0,r),P('r',0,r*.55,r*.18,r*.55)];break}
  default:return bgeom(sh,w,h)}
 return geom(pr)}
// rumore continuo ripetibile (0..1): due ottave di valori interpolati su una griglia di passo sc
// (i quattro valori agli angoli della cella si tengono finché i punti chiesti restano nella stessa cella: le griglie la scorrono riga per riga)
function mapNoise(s,sc){const n=(s2,c)=>{let li=NaN,lj=NaN,h00=0,h10=0,h01=0,h11=0;return(x,y)=>{const fx=x/c,fy=y/c,i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  if(i!==li||j!==lj){li=i;lj=j;h00=hs(i,j,s2);h10=hs(i+1,j,s2);h01=hs(i,j+1,s2);h11=hs(i+1,j+1,s2)}
  return(h00*(1-a)+h10*a)*(1-b)+(h01*(1-a)+h11*a)*b}},n1=n(s,sc),n2=n(s+1,sc/2.3);
 return(x,y)=>n1(x,y)*.68+n2(x+977,y+311)*.32}

// ===== attrezzi comuni a tutte le fasi (K = "kit") =====
function mapKit(seed){
 const R=rng(seed),rr=(a,b)=>a+R()*(b-a),ri=(a,b)=>a+(R()*(b-a+1)|0),pick=a=>a[R()*a.length|0],shuf=a=>a.map(o=>[R(),o]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
 // profilo di densità: 0 = casuale (scelto dal seed: uguale su host e client), 1..N = PROFILES[n-1]
 const PROF=G.profile===0?PROFILES[(rng((seed^0x9E3779B9)>>>0)()*PROFILES.length)|0]:PROFILES[clamp(G.profile-1,0,PROFILES.length-1)];
 const m=M={seed,profile:PROF.n,side:0,E:new Float32Array((GW+1)*(GH+1)),bio:new Uint8Array(GW*GH),zt:new Uint8Array(GW*GH),own:new Int16Array(GW*GH),
  dec:PROF.dec,lakes:[],isles:[],hills:[],rivers:[],bridges:[],roads:[],links:[],roadCells:new Map(),ramps:[],falls:[],obs:[],blds:[],sites:[],comp:[],
  WM:new Uint8Array(GW*GH),RV:new Uint8Array(GW*GH),WN:new Uint8Array(GW*GH),dm:[],flat:[],junc:[],piers:[],tspots:[],cb:null,ports:[],plats:[]};   // plats: terrazze artificiali dei quartieri (platMake)
 gClear();BPAL.length=BPAL_N;
 const K={m,R,rr,ri,pick,shuf,PROF,seed,ts:[],later:[],grp:0};
 const cell=K.cell=(x,y)=>clamp(y/TC|0,0,GH-1)*GW+clamp(x/TC|0,0,GW-1);
 const dS=K.dS=(x,y)=>Math.hypot(x-START[0],y-START[1]);
 K.bioAt=(x,y)=>m.bio[cell(x,y)];
 const inMap=K.inMap=(x,y,mg)=>x>mg&&y>mg&&x<WW-mg&&y<WH-mg;
 const lvlFlat=K.lvlFlat=(x,y,r)=>{const l=levelAt(x,y);for(let k=0;k<12;k++){const a=k*.5236,c=Math.cos(a),s=Math.sin(a);if(levelAt(x+c*r,y+s*r)!==l||levelAt(x+c*r*.5,y+s*r*.5)!==l)return false}return true};
 // ----- ostacoli -----
 const addO=K.addO=o=>{o.pal=o.pal||0;m.obs.push(o);gAdd(o);return o};
 // via alberi e rocce da un cerchio / da un rettangolo ruotato (le strade e i siti puliscono così la propria sede)
 const clearNat=K.clearNat=(x,y,r)=>{for(const o of qobs(x,y,r+240,[])){if(o.t=='t'){if(Math.hypot(o.x-x,o.y-y)<r+o.r)o.dead=1}else if(o.ty=='rock'&&bsd(o,x-o.x,y-o.y)<r)o.dead=1}};
 const clearRect=K.clearRect=(x,y,w,h,a,mg)=>{const c=Math.cos(a),s=Math.sin(a);for(const o of qobs(x,y,Math.hypot(w,h)/2+mg+240,[])){if(o.t!='t'&&o.ty!='rock')continue;
   const dx=o.x-x,dy=o.y-y,k=o.r*(o.t=='t'?.7:.9);if(Math.abs(dx*c+dy*s)<w/2+mg+k&&Math.abs(-dx*s+dy*c)<h/2+mg+k)o.dead=1}};
 // scrive tipo di zona, natura del terreno e proprietario (sito) nelle celle di un cerchio / rettangolo
 const put=(i,zt,bio,own)=>{if(m.WM[i])return;if(zt!=null)m.zt[i]=zt;if(bio!=null)m.bio[i]=bio;if(own!=null)m.own[i]=own};
 K.stampC=(x,y,r,zt,bio,own)=>{for(let j=Math.max(0,(y-r)/TC|0);j<=Math.min(GH-1,(y+r)/TC|0);j++)for(let i=Math.max(0,(x-r)/TC|0);i<=Math.min(GW-1,(x+r)/TC|0);i++)if(Math.hypot(i*TC+20-x,j*TC+20-y)<r)put(j*GW+i,zt,bio,own)};
 K.stampR=(x,y,w,h,a,mg,zt,bio,own)=>{const c=Math.cos(a),s=Math.sin(a),r=Math.hypot(w,h)/2+mg;
  for(let j=Math.max(0,(y-r)/TC|0);j<=Math.min(GH-1,(y+r)/TC|0);j++)for(let i=Math.max(0,(x-r)/TC|0);i<=Math.min(GW-1,(x+r)/TC|0);i++){const dx=i*TC+20-x,dy=j*TC+20-y;if(Math.abs(dx*c+dy*s)<w/2+mg&&Math.abs(-dx*s+dy*c)<h/2+mg)put(j*GW+i,zt,bio,own)}};
 const free=K.free=(x,y,r,rm)=>!(nearWater(x,y)&&inWater(x,y,Math.max(0,r-4)))&&!m.bridges.some(b=>Math.hypot(x-b.x,y-b.y)<b.L/2+60)&&!onRoad(x,y,rm==null?r+8:rm);
 const mkB=(x,y,w,h,a,shape,ty)=>{const g=bgeomEx(shape,w,h),sp=SPEC[shape]||0;return{t:'b',ty:ty||(sp?shape:'house'),shape,x,y,w,h,a,c:Math.cos(a),s:Math.sin(a),r:g.r,pr:g.pr,an:g.an,hp:sp?Math.round(sp*Math.max(.7,Math.sqrt(w*h)/110)):Math.round(w*h/25),sp:sp?1:0}};
 // l'edificio o può stare lì? mode 0 terra, 1 isola, 2 senza controlli sull'acqua, 3 solo acqua (navi, piattaforme); riv: il fiume non conta (ci si costruisce sopra)
 const bOK=K.bOK=(o,gap,mode,riv)=>{
  if(!inMap(o.x,o.y,o.r*.7))return false;
  let SW=null;const smp=()=>{if(!SW){SW=[];for(let u=-o.r;u<=o.r;u+=20)for(let v=-o.r;v<=o.r;v+=20)if(bsd(o,u,v)<=4)SW.push(toWorld(o,u,v))}return SW};   // punti dell'ingombro (una volta sola per edificio)
  for(const b of qobs(o.x,o.y,o.r+gap+170,[])){if(b.t=='t'||b.ty=='rock')continue;const d=Math.hypot(o.x-b.x,o.y-b.y),rs=o.r+b.r+gap;if(d>=rs)continue;if(d<rs*.3)return false;
   const cr=bsdCR(b),lim=b.r+gap+.001;for(const w of smp()){if(cr&&Math.hypot(w[0]-b.x,w[1]-b.y)>lim)continue;const l=toLocal(b,w[0],w[1]);if(bsd(b,l[0],l[1])<gap)return false}}
  if(mode!=1)for(const b of m.bridges){if(Math.hypot(o.x-b.x,o.y-b.y)>=b.L/2+b.bw/2+o.r+60)continue;
   for(let u=-o.r;u<=o.r;u+=20)for(let v=-o.r;v<=o.r;v+=20){if(bsd(o,u,v)>6)continue;const w=toWorld(o,u,v),dx=w[0]-b.x,dy=w[1]-b.y;
    if(Math.abs(dx*b.c+dy*b.s)<b.L/2+60&&Math.abs(-dx*b.s+dy*b.c)<b.bw/2+14)return false}}
  let wetN=0,sampN=0;
  for(let u=-o.r;u<=o.r;u+=40)for(let v=-o.r;v<=o.r;v+=40)if(bsd(o,u,v)<12){const w=toWorld(o,u,v);sampN++;
   if(mode==0){if(wetCell(w[0],w[1])&&!(riv&&riverCell(w[0],w[1])))wetN++}
   else if(mode==1&&isleM(w[0],w[1])<14)return false;
   else if(mode==3&&!inWater(w[0],w[1],0))return false}
  if(mode==0&&sampN&&wetN/sampN>.30)return false;                       // a terra: al massimo il 30% dell'ingombro può sporgere sull'acqua
  if(mode==0||mode==1){const n=Math.ceil((o.r+60)/100),cx=o.x/100|0,cy=o.y/100|0,seen=new Set();
   for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const a=m.roadCells.get((cx+i)*1024+cy+j);if(a)for(const d of a)if(!seen.has(d)){seen.add(d);
    for(let k=0;k<d.pts.length-1;k++){const A=d.pts[k],B=d.pts[k+1],segL=Math.hypot(B[0]-A[0],B[1]-A[1]),steps=Math.max(1,Math.ceil(segL/20));
     for(let t=0;t<=steps;t++){const u=t/steps,dx=A[0]+(B[0]-A[0])*u-o.x,dy=A[1]+(B[1]-A[1])*u-o.y;
      if(dx*dx+dy*dy<(o.r+d.w/2+8)**2&&bsd(o,dx*o.c+dy*o.s,-dx*o.s+dy*o.c)<d.w/2+2+(d.sw?8:0))return false}}}}}
  return true};
 // riquadro dell'ingombro reale di un ostacolo, in coordinate locali [u0,v0,u1,v1] (alcune sagome non sono centrate: torre, fabbrica, combo...)
 const footBox=K.footBox=o=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of o.pr){if(q.k=='g'){for(const v of q.vs){a=Math.min(a,v[0]);b=Math.min(b,v[1]);c=Math.max(c,v[0]);d=Math.max(d,v[1])}continue}
  const ex=q.a,ey=q.k=='r'?q.b:q.a;a=Math.min(a,q.x-ex);b=Math.min(b,q.y-ey);c=Math.max(c,q.x+ex);d=Math.max(d,q.y+ey)}return[a,b,c,d]};
 const killNat=o=>{for(const t of qobs(o.x,o.y,o.r+240,[])){if(t.t!='t'&&t.ty!='rock')continue;const l=toLocal(o,t.x,t.y);if(bsd(o,l[0],l[1])<t.r*(t.t=='t'?1:.9)+4)t.dead=1}};
 // gruppo di edifici (ognuno resta un edificio a sé, ma insieme formano una struttura): o tutti o nessuno.
 // opt: tight (città: distanze strette), iso (isola), pal/pals (palette), fz (tipo di pavimentazione attorno), riv, force, gap, tw (conta come edificio "di città"),
 // loose (n: le parti che non ci stanno si saltano, purché ne restino almeno n)
 const addGroup=K.addGroup=(parts,opt)=>{opt=opt||{};const gap=opt.gap!=null?opt.gap:opt.tight?8:28,os=[];
  for(const p of parts){const sh=p.sh||pick(opt.tight?BTOWN:BSHAPES),o=mkB(p.x,p.y,p.w,p.h,p.a,K.bShape?K.bShape(sh,p.w,p.h,p.ty):sh,p.ty);   // bShape: regola del tema sulla sagoma (gKit in AGgen.js)
   if(!opt.force&&o.ty=='house'&&!o.sp&&Math.min(p.w,p.h)<BLD_MIN){if(opt.loose)continue;return null}   // troppo piccolo: meglio niente (loose: si salta solo questa parte)
   if(!opt.force&&(!bOK(o,gap,opt.iso?1:0,opt.riv)||(!opt.tight&&!opt.iso&&!lvlFlat(o.x,o.y,o.r)))){if(opt.loose)continue;return null}os.push(o)}
  if(opt.loose&&os.length<opt.loose)return null;   // loose = numero minimo di parti che devono starci (formazioni fitte, gFormation in AGgen.js)
  const g=parts.length>1?++K.grp:0,pal=opt.pal!=null?opt.pal:pick(opt.pals||PAL_ALL);
  for(const o of os){let d1=ri(0,10),d2=ri(0,9);if(d2>=d1)d2++;o.dec=[d1,d2];o.pal=opt.pals&&(os.length==1||R()<.4)?pick(opt.pals):pal;o.tw=opt.tw!=null?opt.tw:opt.tight?1:0;o.is=opt.iso?1:0;
   o.rf=o.w>=150&&o.h>=150&&(o.shape=='rect'||o.shape=='square')?ri(0,3):0;o.grp=g;o.fz=opt.fz!=null?opt.fz:opt.iso?4:opt.tight?1:3;killNat(o);m.blds.push(o);addO(o);if(K.bDone)K.bDone(o)}   // bDone: disegno del tema (cupole)
  // piazzale: UNO per tutto il gruppo, centrato sull'ingombro REALE delle sagome (nel verso del primo edificio). Edificio solo: da 1,5 a 3 volte il suo lato maggiore;
  // gruppo: il riquadro che li contiene tutti più un margine. own = i suoi edifici (fitSlabs lo adatta a fine mappa). Le strade e gli altri edifici ci vengono disegnati sopra.
  if(!K.noSlab&&!opt.noSlab&&!opt.iso){const o=os[0],ca=o.c,sa=o.s;let a=1e9,b=1e9,c=-1e9,d=-1e9;
   for(const q of os){const bb=footBox(q);for(const[u,v]of[[bb[0],bb[1]],[bb[2],bb[1]],[bb[2],bb[3]],[bb[0],bb[3]]]){const wx=q.x+u*q.c-v*q.s-o.x,wy=q.y+u*q.s+v*q.c-o.y,lu=wx*ca+wy*sa,lv=-wx*sa+wy*ca;a=Math.min(a,lu);b=Math.min(b,lv);c=Math.max(c,lu);d=Math.max(d,lv)}}
   const L=Math.max(c-a,d-b),cu=(a+c)/2,cv=(b+d)/2,one=os.length==1,mg=rr(40,80),k=rr(1.5,3),sw=one?L*k:c-a+2*mg,sh=one?Math.max(L*1.5,L*k*rr(.8,1.2)):d-b+2*mg,
    sx=o.x+cu*ca-cv*sa,sy=o.y+cu*sa+cv*ca;m.flat.push({k:'slab',t:0,x:sx,y:sy,w:sw,h:sh,a:o.a,soft:1,tn:ri(0,5),st:ri(0,4),own:os});
   // muro perimetrale (edifici isolati, non in città): dentro il piazzale, con un varco verso la strada più vicina e a volte uno opposto
   if(!opt.tight&&one&&R()<.34){const ww=Math.max(L+110,sw*rr(.72,.88)),wh=Math.max(L+110,sh*rr(.72,.88)),T=(u,v)=>[sx+u*o.c-v*o.s,sy+u*o.s+v*o.c],
     sides=[T(0,-wh/2),T(0,wh/2),T(-ww/2,0),T(ww/2,0)],dr=q=>{let d=1e9;for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const a=m.roadCells.get(((q[0]/100|0)+i)*1024+(q[1]/100|0)+j);if(a)for(const r of a)d=Math.min(d,segNear(r.pts,q[0],q[1])[0])}return d},
     bi=[0,1,2,3].sort((p,q)=>dr(sides[p])-dr(sides[q]))[0],gates=[sides[bi]];if(R()<.5)gates.push(sides[bi^1]);K.wallRect(sx,sy,o.a,ww,wh,rr(12,18),gates)}}
  return os};
 K.addB=(x,y,w,h,a,sh,tight,iso,ty,pals,fz,force,tw)=>{const r=addGroup([{x,y,w,h,a,sh,ty}],{tight,iso,pals,fz,force,tw});return r?r[0]:null};
 // edificio "che si adatta": prima come richiesto (anche ruotato), poi senza rotazione e via via più piccolo; infine piccolo e spostato verso un lato
 K.fitB=(x,y,w,h,a,a0,sh,ty,pals,fz,riv,tw)=>{for(const k of[1,.92,.84,.74,.64,.55]){for(const aa of(a===a0?[a0]:[a,a0])){const r=addGroup([{x,y,w:w*k,h:h*k,a:aa,sh,ty}],{tight:true,pals,fz,riv,tw,gap:k<1?4:8});if(r)return r[0]}}
  const c=Math.cos(a0),s=Math.sin(a0);
  for(const[du,dv]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]]){const u=du*w*.28,v=dv*h*.28,r=addGroup([{x:x+u*c-v*s,y:y+u*s+v*c,w:w*.5,h:h*.5,a:a0,sh,ty}],{tight:true,pals,fz,riv,tw,gap:4});if(r)return r[0]}
  return null};
 // edificio speciale (container, silos, serbatoi, gru, navi...): ex = {gap, force, o:{campi in più}}
 K.addX=(x,y,w,h,a,shape,mode,ex)=>{ex=ex||{};const o=mkB(x,y,w,h,a,shape);if(!ex.force&&!bOK(o,ex.gap!=null?ex.gap:12,mode||0))return null;
  Object.assign(o,ex.o||{});if(shape=='cont'&&!o.cc)o.cc=Array.from({length:Math.max(1,Math.round(w/56))*Math.max(1,Math.round(h/24))},()=>ri(0,9));killNat(o);return addO(o)};
 // muri: sempre a pezzetti allineati; dove passa una strada, c'è un varco (gates) o c'è acqua restano vuoti
 const wallSeg=(x,y,len,th,a,gates,tag)=>{   // tag: i pezzi con la stessa etichetta non si escludono a vicenda (anelli curvi dell'arena)
  for(const g of gates||[])if(Math.hypot(x-g[0],y-g[1])<len/2+70)return;
  if(!inMap(x,y,20)||wetCell(x,y)||m.bridges.some(b=>Math.hypot(x-b.x,y-b.y)<b.L/2+40)||onRoad(x,y,th/2+2))return;
  const o=mkB(x,y,len,th+4,a,'rect','wall');o.hp=o.m=520;o.pal=PAL_WALL;
  for(const b of qobs(x,y,o.r+55,[])){if(b.t=='t'||b.ty==='rock'||(tag&&b.tag===tag)||Math.hypot(x-b.x,y-b.y)>o.r+b.r+18)continue;const l=toLocal(b,x,y);if(bsd(b,l[0],l[1])<(b.ty==='wall'?22:th/2+2))return}
  if(tag)o.tag=tag;killNat(o);addO(o)};
 K.wallSeg=wallSeg;   // un pezzo di muro singolo (l'arena costruisce così i suoi anelli, senza i buchi casuali di wallLine)
 const wallLine=K.wallLine=(ax,ay,bx,by,th,gates,skip)=>{const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.round(L/70)),a=Math.atan2(by-ay,bx-ax),sl=L/n;
  for(let i=0;i<n;i++){const x=ax+(bx-ax)*((i+.5)/n),y=ay+(by-ay)*((i+.5)/n);if(R()<.1||(skip&&skip(x,y)))continue;wallSeg(x,y,sl+2,th,a,gates)}};
 K.wallRect=(x,y,a,w,h,th,gates,skip)=>{const C=Math.cos(a),Sn=Math.sin(a),T=(u,v)=>[x+u*C-v*Sn,y+u*Sn+v*C],hw=w/2,hh=h/2,cs=[T(-hw,-hh),T(hw,-hh),T(hw,hh),T(-hw,hh)];
  for(let i=0;i<4;i++)wallLine(cs[i][0],cs[i][1],cs[(i+1)%4][0],cs[(i+1)%4][1],th,gates,skip)};
 K.wallCirc=(x,y,r,gates)=>{const n=40;for(let i=0;i<n;i++){const t0=i/n*TAU,t1=(i+1)/n*TAU;wallLine(x+Math.cos(t0)*r,y+Math.sin(t0)*r,x+Math.cos(t1)*r,y+Math.sin(t1)*r,20,gates)}};
 // alberi e rocce
 const onSlab=(x,y)=>{for(const f of m.flat){if(f.k!='slab'&&f.k!='lot')continue;if(f.k=='slab'&&(f.t==0||f.t==2||f.t==5))continue;const c=Math.cos(f.a||0),s=Math.sin(f.a||0),dx=x-f.x,dy=y-f.y;if(Math.abs(dx*c+dy*s)<f.w/2&&Math.abs(-dx*s+dy*c)<f.h/2)return true}return false};   // piazzali industriali, portuali, militari e parcheggi: niente alberi
 K.tree=(x,y,r,sw)=>{if(!inMap(x,y,r)||!free(x,y,r,sw?-2:null)||onSlab(x,y))return;
  for(const o of qobs(x,y,r+30,[])){if(o.t=='t'){if(Math.hypot(o.x-x,o.y-y)<(o.r+r)*.55)return;continue}const l=toLocal(o,x,y);if(bsd(o,l[0],l[1])<r+6)return}
  addO({t:'t',x,y,r,hp:50,m:50,tn:ri(0,2)})};
 K.rock=(x,y,sz,allowWater)=>{
  if(!inMap(x,y,sz*.6))return;
  if(!allowWater&&(!free(x,y,sz*.8)||wetCell(x,y)))return;
  if(allowWater&&!inWater(x,y,0)&&!free(x,y,sz*.8))return;
  const n=ri(5,9),sx=rr(.7,1.3),sy=rr(.7,1.3),pts=[],a0=R()*TAU;
  for(let i=0;i<n;i++){const a=a0+(i+rr(-.3,.3))/n*TAU,d=sz*rr(.55,1);pts.push([Math.cos(a)*d*sx,Math.sin(a)*d*sy])}
  const g=rockGeom(pts),o={t:'b',ty:'rock',shape:'rock',x,y,w:sz*2,h:sz*2,a:0,c:1,s:0,r:g.r,pr:g.pr,an:g.an,hp:1,m:1,ind:1,pal:0};
  for(const b of qobs(x,y,o.r+30,[])){if(b.t=='t'){if(Math.hypot(b.x-x,b.y-y)<o.r+b.r)b.dead=1;continue}if(Math.hypot(b.x-x,b.y-y)<o.r+b.r+10)return}
  const tone=ri(70,150),v=g.pr[0].vs;o.fc=v.map((_,i)=>{const k=tone+((i*37+ri(0,4))%5-2)*9+ri(-6,6);return`rgb(${k},${k+ri(-2,3)},${k+ri(-4,2)})`});o.tone=tone;
  addO(o);return true};
 // qualche roccia decorativa in un parco (rettangolo w×h, T porta (u,v) nel mondo; evita il laghetto disegnato da PF.park con lo stesso seme s) o in una piazza tonda
 K.parkRocks=(T,w,h,s)=>{const pond=hs(1,1,s)<.7?[(hs(2,2,s)-.5)*w*.4,(hs(3,3,s)-.5)*h*.4]:null;
  for(let i=0,n=ri(1,4);i<n;i++){const u=rr(-.42,.42)*w,v=rr(-.42,.42)*h;if(pond&&Math.hypot(u-pond[0],v-pond[1])<70)continue;const q=T(u,v);K.rock(q[0],q[1],rr(12,26))}};
 K.plazaRocks=(x,y,r,a)=>{for(let i=0,n=ri(1,3);i<n;i++){const t=(a||0)+R()*TAU,d=rr(Math.min(r*.55,r-40),r*.85);K.rock(x+Math.cos(t)*d,y+Math.sin(t)*d,rr(10,20))}};
 K.rockSz=()=>{const u=R();return u<.55?rr(18,40):u<.85?rr(40,90):rr(100,200)};
 // ----- strade -----
 // tratto dritto a passi di 50 px (le vie dei siti)
 K.st=(A,B,w,cls,sw)=>{const L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.round(L/50)),pts=[];for(let i=0;i<=n;i++)pts.push([A[0]+(B[0]-A[0])*i/n,A[1]+(B[1]-A[1])*i/n]);return{pts,w,ty:0,cls,sw}};
 // tiene i punti di una strada fuori dai laghi e dentro la terraferma
 const fix=K.fix=(p,mg)=>{for(const l of m.lakes){const dx=p[0]-l.x,dy=p[1]-l.y,d=Math.hypot(dx,dy),mm=rad(l,p[0],p[1])+mg;if(d<mm){const k=mm/(d||1);p[0]=l.x+dx*k;p[1]=l.y+dy*k}}
  const q=toUV(p[0],p[1]),w=fromUV(clamp(q[0],40,coastV(q[1])-90),clamp(q[1],40,WH-40));p[0]=w[0];p[1]=w[1]};
 // strada sinuosa per alcuni punti di passaggio
 K.makeRoad=(pts,w)=>{const out=[];
  for(let i=0;i<pts.length-1;i++){const[ax,ay]=pts[i],[bx,by]=pts[i+1],L=Math.hypot(bx-ax,by-ay)||1,n=Math.max(1,Math.round(L/50)),nx=-(by-ay)/L,ny=(bx-ax)/L,ph=rr(0,6.28),am=rr(15,40);
   for(let k=0;k<n;k++){const t=k/n,o=Math.sin(t*TAU+ph)*am*Math.sin(t*Math.PI);out.push([ax+(bx-ax)*t+nx*o,ay+(by-ay)*t+ny*o])}}
  out.push(pts[pts.length-1].slice());for(const p of out)fix(p,100);
  for(let it=0;it<6;it++){for(let i=1;i<out.length-1;i++){out[i][0]=(out[i-1][0]+out[i][0]*2+out[i+1][0])/4;out[i][1]=(out[i-1][1]+out[i][1]*2+out[i+1][1])/4}for(const p of out)fix(p,90)}
  return{pts:out,w}};
 // registra una strada: celle per le ricerche, riquadro, e via alberi e rocce dalla sede (niente ponti: la strada passa sopra il fiume e fa da passaggio, vedi onBridge in AGworld.js)
 K.addRoad=rd=>{if(!rd||rd.pts.length<2)return null;rd.ty=rd.ty||0;rd.sw=rd.sw||0;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const q of rd.pts){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);const cx=Math.floor(q[0]/100),cy=Math.floor(q[1]/100);
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const k=(cx+i)*1024+cy+j;let a=m.roadCells.get(k);if(!a)m.roadCells.set(k,a=[]);if(a[a.length-1]!==rd)a.push(rd)}
   clearNat(q[0],q[1],rd.w/2+(rd.sw?16:8))}
  rd.bb=[x0-110,y0-110,x1+110,y1+110];m.roads.push(rd);return rd};
 // ----- controlli per piazzare i siti -----
 const dry=K.dry=(x,y,r)=>{if(!inMap(x,y,r*.75)||seaU(x,y)>SEA-r*.4)return false;
  let wet=0;for(let k=0;k<8;k++){const a=k*.7853;if(inWater(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,0))wet++}
  if(wet>3||inWater(x,y,0))return false;
  return m.sites.every(s=>s.ds?s.ds.every(q=>Math.hypot(x-q.x,y-q.y)>q.rad+r+60):Math.hypot(x-s.x,y-s.y)>(r+s.r)*.8+70)};
 K.dryD=(D,ds)=>dry(D.x,D.y,D.rad)&&lvlFlat(D.x,D.y,D.rad*.5)&&ds.every(q=>Math.hypot(D.x-q.x,D.y-q.y)>q.rad+D.rad+20);
 // posizioni [u, v, angolo] di n oggetti di lato sz in un rettangolo w×h: fila, doppia fila, quadrato, semicerchio, L, griglia (fra un oggetto e l'altro almeno un vicolo ALLEY)
 K.pattern=(kind,w,h,sz,gap)=>{gap=Math.max(gap,ALLEY);const out=[],st=sz+gap,nx=Math.max(1,Math.floor(w/st)),ny=Math.max(1,Math.floor(h/st));
  if(kind=='row')for(let i=0;i<nx;i++)out.push([(i-(nx-1)/2)*st,0,0]);
  else if(kind=='rows2')for(let i=0;i<nx;i++)for(const sd of[-1,1])out.push([(i-(nx-1)/2)*st,sd*Math.max(sz*.6,h/2-sz/2),sd>0?0:Math.PI]);
  else if(kind=='square'){for(let i=0;i<nx;i++)for(const sd of[-1,1])out.push([(i-(nx-1)/2)*st,sd*(h/2-sz/2),sd>0?0:Math.PI]);
   for(let j=0,n=Math.floor((h-2*st)/st);j<n;j++)for(const sd of[-1,1])out.push([sd*(w/2-sz/2),(j-(n-1)/2)*st,Math.PI/2*sd])}
  else if(kind=='arc'&&h>=sz*1.6){const rx=w/2-sz/2,ry=h-sz,n=Math.max(3,Math.floor(Math.PI*Math.min(rx,ry)/st));for(let i=0;i<n;i++){const t=Math.PI*(i+.5)/n;out.push([Math.cos(t)*rx,h/2-sz/2-Math.sin(t)*ry,t-Math.PI/2])}}
  else if(kind=='L'){for(let i=0;i<nx;i++)out.push([(i-(nx-1)/2)*st,h/2-sz/2,0]);for(let j=0;j<ny-1;j++)out.push([-w/2+sz/2,h/2-sz/2-(j+1)*st,Math.PI/2])}
  else for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)out.push([(i-(nx-1)/2)*st,(j-(ny-1)/2)*st,0]);
  return out};
 return K}

// ===== FASE 0: quali siti costruire =====

// ===== FASE 1: natura =====
function genNature(K){const{m,R,rr,ri,pick,PROF,seed}=K;
 // 1. lato del mare; la partenza è uno dei due angoli lontani dal mare
 SIDE=m.side=R()*4|0;BASE.k=R()<.5?SIDE:(SIDE+3)%4;BASE.xr=WW;BASE.ox=BASE.oy=0;
 const s0=baseXY(200,200),e0=baseXY(260,260);START[0]=s0[0];START[1]=s0[1];EXT[0]=e0[0];EXT[1]=e0[1];
 // 2. costa: baie (anche profonde) e promontori che si sommano alla costa di base
 {const cbs=[];for(let i=0,n=8+(R()*4|0);i<n;i++)cbs.push([rr(250,WH-250),R()<.72?-rr(150,380):rr(40,90),rr(90,300)]);
  m.cb=v=>{let s=0;for(const b of cbs){const t=(v-b[0])/b[2];s+=b[1]*Math.exp(-t*t)}return s};if(PROF.noSea){m.cb=()=>6000;m.noSea=1}}   // noSea: la costa esce dalla mappa (temi senza mare, AGmapX.js)
 // 3. dislivelli: altopiani dal rumore (più alti lontano dal mare), poi quote ai vertici e due passate di ammorbidimento
 {const nE=mapNoise(seed+11,PROF.esc||1700),cl=new Float32Array(GW*GH),W1=GW+1,E=m.E,t1=.53+(1-PROF.hill)*.08+(PROF.et||0),t2=t1+.1;   // esc, et: scala e soglia delle quote dei temi (AGmapX.js)
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=i*TC+20,y=j*TC+20,u=seaU(x,y),e=nE(x,y)+.1*(1-u/SEA);cl[j*GW+i]=PROF.flat||u>SEA-430?0:e<t1?0:e<t2?1:2}
  if(PROF.cany)xCanyons(K,cl);   // Marte: canyon scavati negli altopiani (xCanyons in AGmapX.js)
  for(let j=0;j<=GH;j++)for(let i=0;i<=GW;i++){let s=0;for(const[dx,dy]of[[-1,-1],[0,-1],[-1,0],[0,0]])s+=cl[clamp(j+dy,0,GH-1)*GW+clamp(i+dx,0,GW-1)];E[j*W1+i]=s/4}
  for(let p=0;p<2;p++){const T2=E.slice();for(let j=0;j<=GH;j++)for(let i=0;i<=GW;i++){let s=0,n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=i+dx,y=j+dy;if(x<0||y<0||x>GW||y>GH)continue;s+=T2[y*W1+x];n++}E[j*W1+i]=s/n}}}
 // 4. porti: si decide subito dove (tratto di costa dritto e in piano): i moli sono terra in più, laghi e fiumi li evitano
 for(let t=0;t<300&&m.ports.length<K.nPort;t++){const v=rr(1000,WH-1000),c0=coastV(v),q=fromUV(c0-300,v);
  if(m.ports.some(p=>Math.abs(p.cv-v)<1700))continue;
  let ok=K.lvlFlat(q[0],q[1],260);for(let dv=-440;dv<=440&&ok;dv+=55)if(coastV(v+dv)<c0-150)ok=false;if(!ok)continue;
  const P0=GSITE.mkPort(K,v);m.ports.push(P0);m.piers.push(...P0.piers)}
 // 5. laghi
 const lakeOK=(x,y,r)=>K.inMap(x,y,r+80)&&seaU(x,y)+r<SEA-250&&m.ports.every(p=>Math.hypot(x-p.x,y-p.y)>r+800)&&K.lvlFlat(x,y,r*1.25)&&m.lakes.every(l=>Math.hypot(x-l.x,y-l.y)>l.r*1.3+r*1.4+250);
 for(let i=0,n=0,nl=ri(PROF.lakes[0],PROF.lakes[1]);n<nl&&i<300;i++){const big=n<nl/2,r0=big?rr(230,520):rr(80,150),p=fromUV(rr(400,SEA-500),rr(350,WH-350));if(lakeOK(p[0],p[1],r0)){m.lakes.push(blob(R,p[0],p[1],r0));n++}}
 // 6. fiumi: dall'interno (o da un lago) fino al mare, con anse; larghi, medi, ruscelli
 const river=(ax,ay,bx,by,w,mk)=>{const n=120,pts=[],L=Math.hypot(bx-ax,by-ay),nx=-(by-ay)/L,ny=(bx-ax)/L,p1=rr(0,6.28),p2=rr(0,6.28);
  for(let i=0;i<=n;i++){const t=i/n,o=(Math.sin(t*9+p1)*170+Math.sin(t*23+p2)*50)*mk*Math.min(1,t*8,(1-t)*8);pts.push([ax+(bx-ax)*t+nx*o,ay+(by-ay)*t+ny*o])}
  // larghezza variabile lungo il corso: da w (base) fino a 2w, con continuità (onde lente; fasi dal punto di partenza/arrivo, senza consumare R)
  const s0=hs(ax|0,ay|0,7)*TAU,s1=hs(bx|0,by|0,11)*TAU,wp=pts.map((q,i)=>{const t=i/n;return w*(1+clamp(.5+.35*Math.sin(t*7.3+s0)+.25*Math.sin(t*17.1+s1),0,1))});
  return{pts,w,wp,wm:Math.max(...wp)}};   // w = larghezza minima (base) · wp = larghezza in ogni punto · wm = larghezza massima
 const RT=[[92,124,1.1],[54,72,1],[34,44,.8],[54,72,1],[34,44,.8]];
 for(let i=0,n=0,nr=ri(PROF.rivers[0],PROF.rivers[1]);n<nr&&i<200;i++){const[w0,w1,mk]=RT[n%RT.length],L0=m.lakes.length?pick(m.lakes):null,fl=L0&&R()<.5,a=fl?[L0.x,L0.y]:fromUV(rr(600,SEA-1600),rr(250,WH-250)),bv=rr(300,WH-300),b=fromUV(coastV(bv)+40,bv),rv=river(a[0],a[1],b[0],b[1],rr(w0,w1),mk);rv.bv=bv;
  if(m.rivers.every(o=>Math.abs(o.bv-bv)>420)&&m.ports.every(p=>Math.abs(p.cv-bv)>700)&&(R()<.35||rv.pts.every((q,i)=>i>112||m.rivers.every(o=>segNear(o.pts,q[0],q[1])[0]>o.wm/2+rv.wm/2+140)))){m.rivers.push(rv);n++}/* di solito i fiumi non si incrociano, a volte sì */}
 // 7. isole: nei laghi grandi e in mare
 const isl=(x,y,R0)=>{const s=blob(R,x,y,R0),sx=rr(.65,1.45),sy=rr(.65,1.45),stretch=R()<.4?rr(1.2,1.9):1,mx=Math.max(...s.a),k=ri(2,5),ph=R()*6;
  s.a=s.a.map((v,i)=>{const ang=i/s.a.length*TAU,def=R0*(.75+.25*v/mx)*(1+.25*Math.sin(ang*k+ph));return def*(Math.abs(Math.cos(ang))*sx+Math.abs(Math.sin(ang))*sy)*stretch*.7});s.R=Math.max(...s.a);return s};
 const free0=(x,y,R0)=>m.rivers.every(rv=>{const q=segNear(rv.pts,x,y);return q[0]>R0*1.2+rvW(rv,q)/2+40})&&m.isles.every(s=>Math.hypot(x-s.x,y-s.y)>s.R+R0+40)&&m.piers.every(p=>Math.hypot(x-p.x,y-p.y)>R0+p.L/2+160);
 for(const l of m.lakes.slice()){const mr=Math.min(...l.a);if(mr<250)continue;const two=mr>380,R0=two?mr*.3:clamp(mr*.42,115,230);
  for(let k=0;k<(two?2:1);k++){const t=R()*6.28,d=two?mr*.38:rr(0,mr*.2),x=l.x+Math.cos(t+k*3.1416)*d,y=l.y+Math.sin(t+k*3.1416)*d;
   if(!free0(x,y,R0))continue;const s=isl(x,y,R0);s.q=t;m.isles.push(s)}}
 for(let i=0,n=0;n<4&&i<60;i++){const v=rr(300,WH-300),W2=(WW-coastV(v))/2,R0=Math.min(rr(110,135),W2-30),p=fromUV(coastV(v)+W2,v);if(R0>=105&&free0(p[0],p[1],R0)){m.isles.push(isl(p[0],p[1],R0));n++}}
 // 8. maschere dell'acqua (WM bagnato, RV solo fiume, WN vicino all'acqua): inWater si controlla solo nelle celle candidate
 {const cand=new Uint8Array(GW*GH),mk=(x,y,r)=>{const i0=Math.max(0,Math.floor((x-r)/TC)),i1=Math.min(GW-1,Math.floor((x+r)/TC)),j0=Math.max(0,Math.floor((y-r)/TC)),j1=Math.min(GH-1,Math.floor((y+r)/TC));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)cand[j*GW+i]=1};
  for(const rv of m.rivers)rv.pts.forEach((q,i)=>mk(q[0],q[1],rv.wp[i]/2+10));
  for(const l of m.lakes)mk(l.x,l.y,l.r*1.4+10);
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(seaU(i*TC+20,j*TC+20)>SEA-760)cand[j*GW+i]=1;
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(cand[j*GW+i]&&inWater(i*TC+20,j*TC+20,26))m.WM[j*GW+i]=1;
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(m.WM[j*GW+i]){const x=i*TC+20,y=j*TC+20;let w=seaU(x,y)+26>coastV(seaV(x,y));for(const l of m.lakes)if(!w&&inBlob(l,x,y,26))w=true;if(!w)m.RV[j*GW+i]=1}
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(m.WM[j*GW+i])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=i+dx,y=j+dy;if(x>=0&&y>=0&&x<GW&&y<GH)m.WN[y*GW+x]=1}
  m.wnReady=1}
 // 9. zone naturali: bosco e roccia occupano una frazione precisa della mappa (soglia = quantile del rumore); le scarpate sono rocciose; sabbia lungo il mare e in qualche duna
 {const nF=mapNoise(seed+21,1150),nR=mapNoise(seed+31,950),nS=mapNoise(seed+41,700),N=GW*GH,vF=new Float32Array(N),vR=new Float32Array(N),vS=new Float32Array(N),W1=GW+1,E=m.E;
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const c=j*GW+i,x=i*TC+20,y=j*TC+20,e=[E[j*W1+i],E[j*W1+i+1],E[(j+1)*W1+i],E[(j+1)*W1+i+1]];
   vF[c]=nF(x,y);vR[c]=nR(x,y)+(Math.max(...e)-Math.min(...e))*.55;vS[c]=nS(x,y)}
  const qt=(a,f)=>{const s=Float32Array.from(a).sort();return s[clamp((N*(1-f))|0,0,N-1)]},tF=qt(vF,PROF.forest),tR=qt(vR,PROF.rock),tS=qt(vS,.035);
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const c=j*GW+i,x=i*TC+20,y=j*TC+20;if(m.WM[c])continue;
   const dF=vF[c]-tF,dR=vR[c]-tR;
   m.bio[c]=coastV(seaV(x,y))-seaU(x,y)<60+90*vS[c]?BIO.sand:dR>0&&dR>=dF?BIO.rock:dF>0?BIO.forest:vS[c]>tS?BIO.sand:BIO.plain}}
 for(let i=0,n=0,nh=PROF.noHills?0:ri(3,7);n<nh&&i<200;i++){const p=fromUV(rr(400,SEA-500),rr(350,WH-350)),b=K.bioAt(p[0],p[1]);if((b==BIO.rock||b==BIO.plain&&R()<.3)&&!wetCell(p[0],p[1])){m.hills.push(blob(R,p[0],p[1],rr(220,420)));n++}}
 if(PROF.biomes!==0)natBiomes(K);   // sotto-tipi delle zone naturali (AGnature.js): servono alle specie degli alberi (biomes 0 nella tabella del tema: niente)
 // 10. alberi: fitti dentro i boschi (un reticolo deformato, più rado ai margini), a ciuffi nelle pianure
 {let fc=0;for(let i=0;i<GW*GH;i++)if(m.bio[i]==BIO.forest)fc++;
  const S=clamp(Math.sqrt(fc*TC*TC/5200),60,100),F=(x,y)=>K.inMap(x,y,1)&&K.bioAt(x,y)==BIO.forest,T0=(x,y,r)=>{if(PROF.trees!==0&&K.inMap(x,y,r)&&!wetCell(x,y))K.addO({t:'t',x,y,r,hp:PROF.treeHp||50,m:PROF.treeHp||50,tn:ri(0,2),kd:natKind(K,x,y)})};   // trees, treeHp: dalla tabella del tema
  for(let y=S/2;y<WH;y+=S)for(let x=S/2;x<WW;x+=S){const px=x+rr(-.42,.42)*S,py=y+rr(-.42,.42)*S,b=K.bioAt(px,py);
   if(b==BIO.forest){const deep=F(px+S,py)&&F(px-S,py)&&F(px,py+S)&&F(px,py-S);if(R()<(deep?.94:.6))T0(px,py,R()<.14?rr(28,40):rr(14,24))}
   else if(b==BIO.plain&&R()<.011*PROF.nat)for(let k=0,n=ri(3,8);k<n;k++){const a=R()*TAU,d=Math.sqrt(R())*110;T0(px+Math.cos(a)*d,py+Math.sin(a)*d,rr(15,34))}}}
 // 11. rocce: campi di massi nelle zone rocciose, creste lungo le scarpate, scogliere in mare e qualche scoglio nei laghi
 {const S=88;for(let y=S/2;y<WH;y+=S)for(let x=S/2;x<WW;x+=S){const px=x+rr(-.4,.4)*S,py=y+rr(-.4,.4)*S;if(K.bioAt(px,py)!=BIO.rock||R()>.72)continue;
   const sz=K.rockSz();K.rock(px,py,sz);if(sz>70)for(let k=0,n=ri(2,5);k<n;k++){const a=R()*TAU;K.rock(px+Math.cos(a)*sz*rr(1.2,2.1),py+Math.sin(a)*sz*rr(1.2,2.1),rr(18,46))}}
  for(let i=0,n=0;i<6000&&n<Math.round(170*PROF.nat);i++){const p=fromUV(rr(150,SEA-150),rr(150,WH-150)),e=elev(p[0],p[1]);if((Math.abs(e-.5)<.1||Math.abs(e-1.5)<.1)){K.rock(p[0],p[1],rr(18,70));n++}}
  for(let g=0,ng=ri(3,5);g<ng;g++){const v0=rr(300,WH-300);for(let k=0,n=ri(6,12);k<n;k++){const v=v0+rr(-260,260),p=fromUV(coastV(v)+rr(30,240),v);K.rock(p[0],p[1],rr(20,70),true)}}
  for(const l of m.lakes)if(R()<.7)for(let k=0,n=ri(1,3);k<n;k++){const t=R()*TAU,d=rr(20,Math.min(...l.a)*.6);K.rock(l.x+Math.cos(t)*d,l.y+Math.sin(t)*d,rr(18,55),true)}}}

// ===== strade dei distretti: PLAN.runs (tratti asciutti di una polilinea) e PLAN.road (strada A* fra due punti); i rami restano in K.ts =====
const PLAN={};
// Via spezzata solo dove serve: i FIUMI si attraversano (addRoad ci mette il ponte), laghi e mare no (la via si ferma a riva).
// Un tratto che corre DENTRO il fiume per più di ~400 px viene scartato: sarebbe un ponte lungo parallelo all'acqua.
PLAN.runs=(K,pts,w,cls,sw)=>{let run=[],pend=[],bad=false;
 const flush=()=>{if(run.length>=2)K.ts.push({pts:run,w,ty:0,cls,sw});run=[];pend=[]};
 for(const p of pts){
  if(!wetCell(p[0],p[1])){if(run.length)run.push(...pend);pend=[];bad=false;run.push(p);continue}
  if(bad)continue;
  if(!riverCell(p[0],p[1])||pend.length>=8){flush();bad=true;continue}
  pend.push(p)}
 flush()};
PLAN.road=(K,A,B,w,cls,sw)=>PLAN.runs(K,K.st(A,B,w,cls,sw).pts,w,cls,sw);

const hsl=(h,s,l)=>`hsl(${((h%360)+360)%360|0},${clamp(s,0,100)|0}%,${clamp(l,8,92)|0}%)`;
// ===== TERRAZZE ARTIFICIALI: quartieri o isolati a un'altra quota =====
// Le quote della mappa (M.E) cambiano DENTRO la terrazza (un livello in più o in meno): valgono per tutto ciò che usa le quote (linea di vista, rampe delle strade, piazzamento).
// Lo sfondo disegna un muro di contenimento dritto lungo il bordo (pCityLevels in AGbake.js) al posto della scarpata naturale.
const PLAT_IN=20;   // probabilità: un intero quartiere a griglia · un singolo isolato · distanza del muro dal bordo della via (px): appena oltre il marciapiede
// x,y,a = centro e angolo del quartiere · rects = celle [u0,v0,u1,v1] in coordinate del quartiere (servono ai controlli) · walls = tratti di muro [u0,v0,u1,v1,nu,nv] con n verso l'esterno
// inside(u,v) = il punto è sulla terrazza · nSt = scalinate. Restituisce la terrazza, o null se l'area non è tutta alla stessa quota, è bagnata o è vicina alla partenza
function platMake(K,x,y,a,rects,walls,inside,nSt){const{m,R,rr}=K,c=Math.cos(a),s=Math.sin(a),T=(u,v)=>[x+u*c-v*s,y+u*s+v*c];
 let L0=-1,R0=0;
 for(const r of rects){for(let u=r[0]-20;u<=r[2]+20;u+=30)for(let v=r[1]-20;v<=r[3]+20;v+=30){const q=T(u,v);if(!K.inMap(q[0],q[1],60))return null;const l=levelAt(q[0],q[1]);
   if(L0<0)L0=l;else if(l!==L0)return null;if(u>=r[0]&&u<=r[2]&&v>=r[1]&&v<=r[3]&&wetCell(q[0],q[1]))return null}
  for(const[u,v]of[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]])R0=Math.max(R0,Math.hypot(u,v))}
 if(L0<0)return null;
 const L1=L0==1?(R()<.6?2:0):1,d=L1>L0?1:-1;   // dal livello di mezzo si sale o si scende, dagli estremi si va verso il mezzo
 // quote: prendono il nuovo livello i vertici della griglia ben dentro la terrazza (12 px), così la linea di quota corre vicino al muro
 const W1=GW+1,E=m.E,i0=clamp(Math.floor((x-R0)/TC),0,GW),i1=clamp(Math.ceil((x+R0)/TC),0,GW),j0=clamp(Math.floor((y-R0)/TC),0,GH),j1=clamp(Math.ceil((y+R0)/TC),0,GH);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=i*TC-x,dy=j*TC-y,u=dx*c+dy*s,v=-dx*s+dy*c;if(inside(u,v)&&inside(u+12,v)&&inside(u-12,v)&&inside(u,v+12)&&inside(u,v-12))E[j*W1+i]=L1}
 const P={x,y,a,c,s,R:R0+20,rects,d,lvl:L1,walls:[],stairs:[]},N=(nu,nv)=>[nu*c-nv*s,nu*s+nv*c];
 for(const w of walls){const A=T(w[0],w[1]),B=T(w[2],w[3]);P.walls.push([A[0],A[1],B[0],B[1],...N(w[4],w[5])])}
 // scalinate: sui tratti di muro lunghi, più o meno a metà
 const long=walls.filter(w=>Math.hypot(w[2]-w[0],w[3]-w[1])>=90);
 for(let k=0;k<nSt&&long.length;k++){const w=long.splice(R()*long.length|0,1)[0],t=rr(.3,.7),l=Math.hypot(w[2]-w[0],w[3]-w[1]),q=T(w[0]+(w[2]-w[0])*t,w[1]+(w[3]-w[1])*t);
  P.stairs.push([q[0],q[1],...N((w[2]-w[0])/l,(w[3]-w[1])/l),...N(w[4],w[5]),rr(26,40)])}
 m.plats.push(P);return P}
// ===== PATTERN DI EDIFICI =====




// ===== FASE 3: mini-siti satelliti =====

// ===== FASE 4: strade (dopo i siti) =====
// Ogni strada è un percorso su una griglia da 80 px: evita laghi, mare, i siti e i mini-siti (celle con un proprietario: chiuse), costa un po' di più accanto a loro
// (resta un margine), attraversa i fiumi solo se serve e costa meno dove una strada esiste già: così le strade confluiscono.
// 1) autostrade: entrano da un bordo, toccano i varchi di uno o due siti maggiori lungo il cammino ed escono da un altro bordo
// 2) collegamenti: albero minimo fra la base e tutti i siti (più qualche anello), larghezza secondo il rango dei siti; il percorso intero resta in M.links (missione "scorta convoglio")
// 3) raccordi: dal varco di ogni satellite alla strada più vicina
// Solo i tratti NUOVI diventano strade.
function genRoads(K){const{m,R,rr,ri,pick,PROF}=K,RC=80,RW=WW/RC,RH=WH/RC,N=RW*RH,base=new Float32Array(N),own=new Int16Array(N),adj=new Uint8Array(N),tight=new Uint8Array(N);
 for(let j=0;j<RH;j++)for(let i=0;i<RW;i++){const x=i*RC+40,y=j*RC+40,c=j*RW+i;let k=1,wet=0,riv=0,o=0;
  for(const[dx,dy]of[[-20,-20],[20,-20],[-20,20],[20,20]]){const t=K.cell(x+dx,y+dy);if(m.WM[t]){if(m.RV[t])riv=1;else wet=1}if(m.own[t])tight[c]=1}o=m.own[K.cell(x,y)];   // la cella è di un sito se lo è il suo centro; se lo è solo un quarto è "stretta" (si passa solo se serve)
  const b=K.bioAt(x,y),l=levelAt(x,y);if(b==BIO.forest)k+=.6;else if(b==BIO.rock)k+=1.3;if(levelAt(x+RC,y)!=l||levelAt(x,y+RC)!=l)k+=1.5;
  base[c]=wet?1e9:riv?k+6:k;own[c]=o}
 for(let j=1;j<RH-1;j++)for(let i=1;i<RW-1;i++){const c=j*RW+i;if(own[c])continue;for(let dy=-1;dy<=1&&!adj[c];dy++)for(let dx=-1;dx<=1;dx++)if(own[c+dy*RW+dx]){adj[c]=1;break}}
 const dist=new Float64Array(N),par=new Int32Array(N),net=new Uint8Array(N),rc=(x,y)=>clamp(y/RC|0,0,RH-1)*RW+clamp(x/RC|0,0,RW-1),mark=rd=>{for(const q of rd.pts)net[rc(q[0],q[1])]=1};
 for(const rd of m.roads)mark(rd);
 const HK=new Float64Array(N*9),HV=new Int32Array(N*9);let hn=0;   // coda a priorità (heap binario): chiave = distanza, valore = cella
 const hpush=(k,v)=>{let i=hn++;while(i>0){const p=(i-1)>>1;if(HK[p]<=k)break;HK[i]=HK[p];HV[i]=HV[p];i=p}HK[i]=k;HV[i]=v};
 const hpop=()=>{const k0=HK[0],v0=HV[0],k=HK[--hn],v=HV[hn];let i=0;for(;;){let c=i*2+1;if(c>=hn)break;if(c+1<hn&&HK[c+1]<HK[c])c++;if(HK[c]>=k)break;HK[i]=HK[c];HV[i]=HV[c];i=c}HK[i]=k;HV[i]=v;return[k0,v0]};
 // hw: autostrada (non entra nelle città; soft: ripiego che le attraversa lungo le loro vie, vedi lay)
 const route=(a,b,ia,ib,hw,soft)=>{const s=rc(a[0],a[1]),g=rc(b[0],b[1]);hn=0;hpush(0,s);dist.fill(1e12);par.fill(-1);dist[s]=0;
  // dentro il proprio sito si passa solo lungo le sue vie (o pagando caro); una città altrui si attraversa lungo le sue vie; gli altri siti e i satelliti sono chiusi
  const sx=s%RW,sy=s/RW|0,gx=g%RW,gy=g/RW|0,near=(c,r)=>{const x=c%RW,y=c/RW|0;return Math.max(Math.abs(x-sx),Math.abs(y-sy))<=r||Math.max(Math.abs(x-gx),Math.abs(y-gy))<=r};
  // le città (anche la propria) sono chiuse: si entra e si esce solo dai capi delle loro vie, sul perimetro (lungo la via); i complessi solo dal varco; gli altri siti propri (fattoria, cava...) si attraversano pagando caro
  const cost=c=>{if(c==s||c==g)return 1;const o=own[c];if(o>0&&m.sites[o-1].k=='v')return 1e9;if(soft&&o>0&&m.sites[o-1].ds)return net[c]?1.3:1e9;if(o>0&&(o==ia||o==ib)){const S=m.sites[o-1];return S.ds?(near(c,1)||near(c,2)&&net[c]?3:1e9):S.parts?(near(c,2)?3:1e9):25}if(o)return 1e9;return base[c]*(net[c]?.35:1)+(tight[c]?8:adj[c]?2.5:0)};
  while(hn){const[d,c]=hpop();if(d>dist[c])continue;if(c==g)break;
   const cx=c%RW,cy=c/RW|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=cx+dx,y=cy+dy;if(x<1||y<1||x>=RW-1||y>=RH-1)continue;const n=y*RW+x,k=cost(n);if(k>=1e8)continue;
    if(dx&&dy&&(cost(cy*RW+x)>=1e8||cost(y*RW+cx)>=1e8))continue;   // niente diagonali che tagliano lo spigolo di un'area chiusa
    const nd=d+k*(dx&&dy?1.414:1);if(nd<dist[n]){dist[n]=nd;par[n]=c;hpush(nd,n)}}}
  if(par[g]<0)return null;const cs=[];for(let c=g;c>=0;c=par[c])cs.push(c);cs.reverse();
  let p=[a.slice(),...cs.slice(1,-1).map(c=>[(c%RW)*RC+40,(c/RW|0)*RC+40]),b.slice()];
  for(let it=0;it<2;it++){const q=[p[0]];for(let i=0;i<p.length-1;i++){const A=p[i],B=p[i+1];q.push([A[0]*.75+B[0]*.25,A[1]*.75+B[1]*.25],[A[0]*.25+B[0]*.75,A[1]*.25+B[1]*.75])}q.push(p[p.length-1]);p=q}   // smussa gli angoli
  const out=[p[0]];for(const q of p){const l=out[out.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>=42)out.push(q)}out.push(p[p.length-1]);return out};
 // solo i tratti che non ricalcano una strada esistente diventano strade
 // soft: percorso di ripiego che passa per le vie di una città (lì non si disegna nulla: le vie ci sono già)
 const lay=(pts,w,cls,ty,main,soft)=>{const on=pts.map(q=>{if(onRoad(q[0],q[1],2))return true;if(!soft)return false;const o=own[rc(q[0],q[1])];return o>0&&!!m.sites[o-1].ds});let run=[];
  const flush=()=>{if(run.length>=3){const rd=K.addRoad({pts:run,w,ty,cls,sw:0});if(main)rd.main=1;mark(rd)}run=[]};
  pts.forEach((q,i)=>{if(!on[i]){if(!run.length&&i>0)run.push(pts[i-1]);run.push(q)}else if(run.length){run.push(q);flush()}});flush()};
 const bc=baseXY(330,330),nodes=[{x:bc[0],y:bc[1],k:'c',id:0,ends:[baseXY(560,330),baseXY(330,560)]},...m.sites],dn=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),lk=new Set();
 // capo raggiungibile: a non più di 2 celle da terreno libero (i capi delle vie interne a una città fatta di più quartieri non lo sono)
 const open=e=>{const ex=clamp(e[0]/RC|0,1,RW-2),ey=clamp(e[1]/RC|0,1,RH-2);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=ex+dx,y=ey+dy;if(x<1||y<1||x>=RW-1||y>=RH-1)continue;const c=y*RW+x;if(!own[c]&&base[c]<1e8)return true}return false};
 const nearEnd=(A,P)=>{let b=[A.x,A.y],bd=1e9;const E=(A.ends||[]).filter(open),L=E.length?E:A.ends||[];for(const e of L){const d=Math.hypot(e[0]-P[0],e[1]-P[1]);if(d<bd){bd=d;b=e}}return b};
 // 1) autostrade
 const big=m.sites.filter(S=>S.ds||GDIST[S.k].rk==3),used=new Map(),nH=Math.max(1,Math.round(ri(PROF.roads[0],PROF.roads[1])*.6));
 const edge=e=>{for(let t=0;t<40;t++){const p=e==0?fromUV(40,rr(500,WH-500)):fromUV(rr(500,SEA-900),e==1?40:WH-40),c=rc(p[0],p[1]);if(!own[c]&&!adj[c]&&base[c]<20)return p}return null};
 for(let h=0;h<nH;h++){const e1=ri(0,2),e2=(e1+ri(1,2))%3,A=edge(e1),B=edge(e2);if(!A||!B)continue;
  const vx=B[0]-A[0],vy=B[1]-A[1],L2=vx*vx+vy*vy,on=[];
  for(const S of big){const t=clamp(((S.x-A[0])*vx+(S.y-A[1])*vy)/L2,.08,.92),d=Math.hypot(S.x-A[0]-vx*t,S.y-A[1]-vy*t);if(d<1700)on.push([d+(used.get(S)||0)*1200+rr(0,500),t,S])}
  on.sort((a,b)=>a[0]-b[0]);const via=on.slice(0,R()<.5?1:2).sort((a,b)=>a[1]-b[1]).map(q=>q[2]);
  const w=rr(74,90);let P=A,pS=null;
  for(const S of[...via,null]){const Q=S?nearEnd(S,P):B;let soft=0,pts=route(P,Q,pS?pS.id:0,S?S.id:0,1);if(!pts){soft=1;pts=route(P,Q,pS?pS.id:0,S?S.id:0,1,1)}
   if(pts){lay(pts,w,'hw',0,1,soft);if(pS&&S&&pS.k!='c'&&S.k!='c'){m.links.push({lk:[pS,S],pts,w})}}
   if(S){used.set(S,(used.get(S)||0)+1);P=Q;pS=S}}}
 // 1b) lungomare (mappe urbane): una strada che segue la costa da un capo all'altro, a tappe; ogni tappa aggira i siti come le altre
 if(PROF.city>=.45||PROF.city>=.3&&R()<.6){const off=rr(230,330),wp=[];
  for(let v=rr(120,300);v<WH-120;v+=rr(420,620)){const p=fromUV(coastV(v)-off-(m.ports.some(q=>Math.abs(v-q.cv)<650)?700:0),v),c=rc(p[0],p[1]);if(!own[c]&&base[c]<1e8&&K.inMap(p[0],p[1],60))wp.push(p)}
  const w=rr(44,52);for(let i=0;i<wp.length-1;i++){if(Math.hypot(wp[i+1][0]-wp[i][0],wp[i+1][1]-wp[i][1])>1500)continue;const pts=route(wp[i],wp[i+1],0,0,0);if(pts)lay(pts,w,'av',0,0)}}
 // 2) collegamenti fra i siti
 const link=(A0,B0)=>{const ea=nearEnd(A0,[B0.x,B0.y]),eb=nearEnd(B0,ea),k=Math.min(GDIST[A0.k].rk||1,GDIST[B0.k].rk||1),w=k==3?rr(52,62):k==2?rr(38,46):rr(28,36),dirt=k==1&&R()<.35;
  let soft=0,pts=route(ea,eb,A0.id,B0.id,0);if(!pts){soft=1;pts=route(ea,eb,A0.id,B0.id,0,1)}if(!pts)return false;   // se le città sbarrano il passo: lungo le loro vie
  m.links.push({lk:[A0,B0],pts,w});lay(pts,w,k==3?'av':dirt?'dirt':'st',dirt?1:0,0,soft);return true};
 const inT=[0],bad=new Set();
 while(inT.length<nodes.length){let bi=-1,bj=-1,bd=1e9;for(const i of inT)for(let j=0;j<nodes.length;j++)if(!inT.includes(j)&&!bad.has(i+','+j)&&dn(nodes[i],nodes[j])<bd){bd=dn(nodes[i],nodes[j]);bi=i;bj=j}
  if(bi<0)break;if(link(nodes[bi],nodes[bj])){inT.push(bj);lk.add(bi+','+bj)}else bad.add(bi+','+bj)}
 for(let i=1;i<nodes.length;i++)if(R()<.35){let bj=-1,bd=1e9;for(let j=1;j<nodes.length;j++)if(j!=i&&!lk.has(i+','+j)&&!lk.has(j+','+i)&&dn(nodes[i],nodes[j])<bd){bd=dn(nodes[i],nodes[j]);bj=j}if(bj>=0&&bd<3200){lk.add(i+','+bj);link(nodes[i],nodes[bj])}}
 // 3) raccordi dei satelliti: dal varco al punto di strada più vicino (non le vie interne dei complessi), sterrato in campagna
 for(const T0 of m.sats){const g=T0.ends[0];let best=null,bd=1700;
  for(const rd of m.roads){if(rd.site||g[0]<rd.bb[0]-bd||g[0]>rd.bb[2]+bd||g[1]<rd.bb[1]-bd||g[1]>rd.bb[3]+bd)continue;   // strade fuori dai siti...
   for(const q of rd.pts){const d=Math.hypot(q[0]-g[0],q[1]-g[1]);if(d<bd){bd=d;best=q}}}
  for(const S of m.sites)for(const q of S.ends||[]){const d=Math.hypot(q[0]-g[0],q[1]-g[1]);if(d<bd){bd=d;best=q}}   // ...o i varchi dei siti
  if(!best)best=nearEnd(T0.par,g);
  const dirt='farmstead lumber mine'.includes(T0.kind)&&R()<.6,ob=own[rc(best[0],best[1])],pts=route(g,best,0,ob>0?ob:0,0);if(pts&&pts.length>=2)lay(pts,rr(22,30),dirt?'dirt':'st',dirt?1:0,0)}
 // sicurezza: ciò che una strada nuova tocca comunque (lo spigolo di un edificio di fattoria, un tratto di muro) sparisce
 for(const rd of m.roads){if(rd.site)continue;for(const q of rd.pts)for(const b of qobs(q[0],q[1],rd.w/2+160,[])){if(b.t!='b'||b.dead||b.ty=='rock')continue;const l=toLocal(b,q[0],q[1]);if(bsd(b,l[0],l[1])<rd.w/2-4){b.dead=1;m.cut=(m.cut||0)+1}}}}

// ===== strade che finiscono vicino a un'altra dello stesso tipo: si collegano =====
// Per ogni capo di strada non già innestato su un'altra via si cerca, entro 320 px e in avanti, la via più vicina dello stesso fondo
// (asfalto o sterrato) e di larghezza simile; il raccordo si fa se il tracciato è libero (niente edifici, muri, lago o mare, stessa quota; i fiumi si passano con un ponte).
function connectRoads(K){const{m}=K,grp=rd=>rd.ty==1?1:0,ends=[];
 for(const rd of m.roads)if(rd.pts.length>=2)ends.push([rd,0],[rd,rd.pts.length-1]);
 for(const[rd,ie]of ends){const E=rd.pts[ie],P2=rd.pts[ie?ie-1:1],dl=Math.hypot(E[0]-P2[0],E[1]-P2[1])||1,ux=(E[0]-P2[0])/dl,uy=(E[1]-P2[1])/dl,seen=new Set();
  let best=null,bs=1e9,conn=false;
  for(let i=-4;i<=4&&!conn;i++)for(let j=-4;j<=4&&!conn;j++){const a=m.roadCells.get(((E[0]/100|0)+i)*1024+(E[1]/100|0)+j);if(!a)continue;
   for(const o of a){if(conn)break;if(seen.has(o))continue;seen.add(o);
    for(let k=0;k<o.pts.length-1;k++){if(o===rd&&Math.abs(k-ie)<9)continue;const A=o.pts[k],B=o.pts[k+1],vx=B[0]-A[0],vy=B[1]-A[1],t=clamp(((E[0]-A[0])*vx+(E[1]-A[1])*vy)/(vx*vx+vy*vy||1),0,1),qx=A[0]+vx*t,qy=A[1]+vy*t,d=Math.hypot(E[0]-qx,E[1]-qy);
     if(d<o.w/2+3){conn=true;break}
     if(grp(o)!=grp(rd)||Math.min(o.w,rd.w)/Math.max(o.w,rd.w)<.38||d-o.w/2>320)continue;
     const dot=((qx-E[0])*ux+(qy-E[1])*uy)/(d||1);if(dot<-.15)continue;   // mai all'indietro
     const sc=(d-o.w/2)*(1.7-dot*.7);if(sc<bs){bs=sc;best=[qx,qy,o]}}}}
  if(conn||!best)continue;
  const[qx,qy,o]=best,L=Math.hypot(qx-E[0],qy-E[1]),n=Math.max(2,Math.ceil(L/20)),w=Math.min(rd.w,o.w),l0=levelAt(E[0],E[1]);let ok=levelAt(qx,qy)===l0,nRiv=0;
  for(let k=1;k<n&&ok;k++){const x=E[0]+(qx-E[0])*k/n,y=E[1]+(qy-E[1])*k/n;
   const ow=m.own[K.cell(x,y)];if(!K.inMap(x,y,30)||(wetCell(x,y)&&!riverCell(x,y))||levelAt(x,y)!==l0||(riverCell(x,y)&&++nRiv>8)||ow>0&&m.sites[ow-1].k=='v'){ok=false;break}   // un fiume si attraversa, non si percorre
   for(const b of qobs(x,y,w/2+60,[])){if(b.t=='t'||b.ty=='rock'||b.dead)continue;const lc=toLocal(b,x,y);if(bsd(b,lc[0],lc[1])<w/2+4){ok=false;break}}}
  if(!ok)continue;
  const nr=K.st(E,[qx,qy],w,rd.cls,rd.sw);nr.ty=rd.ty;if(rd.site)nr.site=1;nr.join=1;K.addRoad(nr)}}

// ===== radure per le missioni =====
// Le missioni con il campo keep (es. Conquista avamposto, Ricerca e recupero) cercano uno spazio libero vicino a un sito lontano dalla partenza:
// la mappa lo tiene libero PRIMA del riempimento (M.keep), così la missione lo trova subito e non serve rigenerare la mappa.
// keep: n radure · ds 1 = siti con ds (siti con più cerchi), altrimenti kinds = tipi di sito ammessi · cl raggio libero · d0, rd distanza dal centro del sito · wet margine dall'acqua · road margine dalle strade (0 = indifferente)
// RADURE DI MISURE DIVERSE, lontane fra loro (campo keep.list della missione: raggi in ordine, keep.dist distanza minima): ok(x,y,r) = lì il terreno va bene
function misKeepL(R,P,ok){let best=[];for(let g=0;g<40;g++){const L=[];
  for(const cl of P.list){let q=null;for(let t=0;t<260&&!q;t++){const x=cl+70+R()*(WW-2*cl-140),y=cl+70+R()*(WH-2*cl-140);
    if(Math.hypot(x-START[0],y-START[1])<OBJ_MIN+60||L.some(k=>Math.hypot(k.x-x,k.y-y)<P.dist))continue;if(ok(x,y,cl))q={x,y,cl}}
   if(!q)break;L.push(q)}
  if(L.length>best.length)best=L;if(best.length==P.list.length)return best}
 return null}
// terreno asciutto in tutto il cerchio (punti ogni ~70 px)
function dryDisc(x,y,r){for(let d=0;d<=r+30;d+=65){const n=d?Math.ceil(TAU*d/70):1;for(let i=0;i<n;i++){const a=i*TAU/n;if(inWater(x+Math.cos(a)*d,y+Math.sin(a)*d,8))return false}}return true}
function missionKeep(K){const{m,R,rr}=K,sel=G.mode==1?-1:G.want,D=sel>0&&MIS[sel],P=D&&D.keep;m.keep=[];if(!P)return;
 if(P.list){const Q=misKeepL(R,P,(x,y,r)=>dryDisc(x,y,r)&&!qobs(x,y,r+20,[]).some(o=>o.t!='t'&&o.ty!='rock'&&!o.dead&&Math.hypot(x-o.x,y-o.y)<o.r+r)&&![0,.35,.7,1].some(f=>{for(let i=0;i<20;i++)if(onRoad(x+Math.cos(i*TAU/20)*r*f,y+Math.sin(i*TAU/20)*r*f,20))return true;return false})&&!m.bridges.some(b=>Math.hypot(x-b.x,y-b.y)<b.L/2+r));
  if(Q)for(const q of Q){K.clearNat(q.x,q.y,q.cl);K.stampC(q.x,q.y,q.cl+20,null,null,-1);m.keep.push({x:q.x,y:q.y,r:q.cl,s:0})}return}
 const far=s=>K.dS(s.x,s.y)>OBJ_MIN+150,sites=m.sites.filter(s=>far(s)&&(P.ds?s.ds:P.kinds.includes(s.k))),cl=P.cl,rd=P.rd,want=P.n;
 for(const s of K.shuf(sites)){if(m.keep.length>=want)break;if(m.keep.some(k=>Math.hypot(k.x-s.x,k.y-s.y)<1300))continue;
  for(let t=0;t<300;t++){const a=R()*TAU,d=t<20?rr(0,120):rr(P.d0,rd),x=s.x+Math.cos(a)*d,y=s.y+Math.sin(a)*d;
   if(!K.inMap(x,y,260)||K.dS(x,y)<OBJ_MIN+60||inWater(x,y,P.wet)||P.road&&onRoad(x,y,P.road)||m.bridges.some(b=>Math.hypot(x-b.x,y-b.y)<b.L/2+KOTH_R+60))continue;
   if(qobs(x,y,cl+400,[]).some(o=>o.t!='t'&&o.ty!='rock'&&!o.dead&&Math.hypot(x-o.x,y-o.y)<o.r+cl+10))continue;
   K.clearNat(x,y,cl+40);K.stampC(x,y,cl+60,null,null,-1);m.keep.push({x,y,r:cl+40,s:s.id});break}}}

// ===== FASE 5: il resto: siti minori lungo le strade e tessuto urbano attorno alle città =====

// ===== FASE 6: dettagli sul terreno libero =====
function genDetail(K){const{m,R,rr,ri,PROF}=K,dec=PROF.dec,land=()=>fromUV(rr(250,SEA-250),rr(250,WH-250)),freeLand=p=>!wetCell(p[0],p[1])&&!m.own[K.cell(p[0],p[1])];
 // isole: una o due case con giardino (collegate o no da un ponte)
 if(dec>0)for(const s of m.isles){const big=s.R>=150,n=big?1+(R()*2|0):1;
  for(let k=0;k<n;k++)for(let tr=0;tr<8;tr++){const mx=Math.max(130,s.R*.95),o=k?(k%2?1:-1)*s.R*.5:-s.R*.2,t=s.dir==null?(s.q||0):s.dir+3.1416;if(K.addB(s.x+Math.cos(t)*o,s.y+Math.sin(t)*o,rr(120,mx),rr(120,mx),R()*Math.PI,null,false,true,'house',null,4))break}}
 // isole: alberi (a ciuffi) e rocce, come sulla terraferma (dopo le case: si mettono solo dove c'è posto)
 for(const s of m.isles){const nT=Math.round(s.R*s.R/1700),nR=ri(2,5)+Math.round(s.R/80),pt=k=>{const t=R()*TAU,d=Math.sqrt(R())*rad(s,s.x+Math.cos(t),s.y+Math.sin(t))*k;return[s.x+Math.cos(t)*d,s.y+Math.sin(t)*d]};
  for(let i=0;i<nT;i++){const p=pt(.8);K.tree(p[0],p[1],R()<.15?rr(26,36):rr(14,24))}
  for(let i=0;i<nR;i++){const p=pt(.85);K.rock(p[0],p[1],R()<.2?rr(40,70):rr(16,38))}}
 // ruderi (muri a L o a C) e container abbandonati
 for(let i=0,n=Math.round(26*dec);i<n;i++){const p=land();if(!freeLand(p)||onRoad(p[0],p[1],40))continue;const len=rr(180,420),a=R()*TAU,th=rr(14,22),bx=p[0]+Math.cos(a)*len/2,by=p[1]+Math.sin(a)*len/2;
  K.wallLine(p[0]-Math.cos(a)*len/2,p[1]-Math.sin(a)*len/2,bx,by,th,null);if(R()<.45){const l2=rr(120,280),a2=a+1.5708*(R()<.5?1:-1);K.wallLine(bx,by,bx+Math.cos(a2)*l2,by+Math.sin(a2)*l2,th,null)}}
 for(let i=0,n=Math.round(30*dec);i<n;i++){const p=land();if(!freeLand(p)||onRoad(p[0],p[1],50))continue;K.addX(p[0],p[1],56*ri(1,3),24*ri(1,2),R()*TAU,'cont',0,{gap:6})}
 // viali alberati lungo le strade (dentro i siti: sui marciapiedi)
 for(const rd of m.roads)if(rd.w>=30&&rd.ty!=1&&R()<(rd.main?.5:.8))for(let i=2;i<rd.pts.length-2;i+=2){const q=rd.pts[i],q2=rd.pts[i+1],a=Math.atan2(q2[1]-q[1],q2[0]-q[0])+1.5708;
  for(const sd of[-1,1]){const r=rd.main?rr(18,26):rr(16,22),o=rd.w/2+r+(rd.main?22:6);K.tree(q[0]+Math.cos(a)*o*sd,q[1]+Math.sin(a)*o*sd,r,rd.main?0:1)}}
 for(const f of m.flat)if(f.k=='field'&&f.hedge){const c=Math.cos(f.a),s=Math.sin(f.a);for(let u=-f.w/2;u<=f.w/2;u+=60)K.tree(f.x+c*u-s*(f.h/2+16),f.y+s*u+c*(f.h/2+16),rr(16,24))}
 // gruppetti di scogli e alberi qua e là sulle rive: costa del mare, laghi e fiumi (mai dentro siti, mini-siti o sulle strade)
 const shoreOK=(x,y)=>K.inMap(x,y,60)&&!m.own[K.cell(x,y)]&&!onRoad(x,y,40)&&!m.ports.some(q=>Math.hypot(x-q.x,y-q.y)<q.r+150);
 const clump=(x,y,nx,ny,inR)=>{   // (nx,ny) = verso la terra; scogli a cavallo della riva, alberi un po' più in là
  if(!shoreOK(x,y))return;const nR=ri(2,6),nT=R()<.75?ri(2,6):0;
  for(let i=0;i<nR;i++){const t=R()*TAU,d=Math.sqrt(R())*inR;K.rock(x+Math.cos(t)*d-nx*rr(0,30),y+Math.sin(t)*d-ny*rr(0,30),R()<.25?rr(26,46):rr(10,24),true)}
  for(let i=0;i<nT;i++){const t=R()*TAU,d=Math.sqrt(R())*inR*.9,o=rr(45,110),px=x+nx*o+Math.cos(t)*d,py=y+ny*o+Math.sin(t)*d;if(shoreOK(px,py)&&!wetCell(px,py))K.tree(px,py,rr(13,24))}};
 for(let v=rr(100,400);v<WH-100;v+=rr(260,700))if(R()<.55){const p=fromUV(coastV(v)+rr(-10,15),v);   // costa del mare
  clump(p[0],p[1],-Math.cos(SIDE*Math.PI/2),-Math.sin(SIDE*Math.PI/2),rr(50,95))}
 for(const l of m.lakes)for(let k=0,n=ri(1,3);k<n;k++){const t=R()*TAU,c=Math.cos(t),sn=Math.sin(t),r=rad(l,l.x+c,l.y+sn);clump(l.x+c*r,l.y+sn*r,c,sn,rr(40,80))}   // laghi
 for(const rv of m.rivers){const P=rv.pts;for(let i=6;i<P.length-6;i+=ri(14,34))if(R()<.5){const a=P[i-1],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,sd=R()<.5?1:-1,nx=-(b[1]-a[1])/L*sd,ny=(b[0]-a[0])/L*sd,o=rv.wp[i]/2+rr(0,12);   // fiumi: su una sponda
  clump(P[i][0]+nx*o,P[i][1]+ny*o,nx,ny,rr(35,65))}}
 // rive dei laghi: alberi e massi
 for(const l of m.lakes){const mr=Math.min(...l.a);for(let i=0,n=ri(8,16);i<n;i++){const t=R()*TAU,d=mr*rr(.9,1.25)+rr(30,70),p=[l.x+Math.cos(t)*d,l.y+Math.sin(t)*d];if(!m.own[K.cell(p[0],p[1])])K.tree(p[0],p[1],rr(18,38))}
  for(let i=0,n=ri(3,7);i<n;i++){const t=R()*TAU,d=mr*rr(.95,1.35)+rr(20,50),p=[l.x+Math.cos(t)*d,l.y+Math.sin(t)*d];if(!m.own[K.cell(p[0],p[1])])K.rock(p[0],p[1],K.rockSz()*.6)}}
 if(dec>0)mapSea(K)}
// vita sul mare e sui laghi: navi, una portaerei, piattaforme (tutto in coordinate u,v: funziona con il mare su ogni lato)
function mapSea(K){const{m,R,rr,ri}=K,A=SIDE*Math.PI/2,sea=(v,L)=>{const u0=coastV(v)+L/2+30,u1=WW-L/2-30;return u0>u1?null:fromUV(rr(u0,Math.min(u1,u0+600)),v)};
 // portaerei: tutto il rettangolo ruotato deve stare in acqua libera e nessun ostacolo entro 30 px dai bordi
 const clear=(xc,yc,L,B,ang)=>{const ca=Math.cos(ang),sa=Math.sin(ang),hw=L/2,hh=B/2;
  for(let u=-hw;u<=hw;u+=Math.max(18,L/14))for(let v=-hh;v<=hh;v+=Math.max(18,B/6)){const wx=xc+u*ca-v*sa,wy=yc+u*sa+v*ca;if(!K.inMap(wx,wy,30)||!inWater(wx,wy,0))return false}
  for(const o of qobs(xc,yc,Math.max(L,B)/2+100,[])){if(o.t=='t'||o.dead)continue;
   for(let u=-hw;u<=hw;u+=20)for(let v=-hh;v<=hh;v+=20){const wx=xc+u*ca-v*sa,wy=yc+u*sa+v*ca,l=toLocal(o,wx,wy);if(bsd(o,l[0],l[1])<30)return false}}
  return true};
 for(let i=0;i<900;i++){const L=i<600?rr(520,620):560,B=i<600?rr(140,170):150,ang=A-Math.PI/2+rr(-.78,.78),v=rr(450,WH-450),p=fromUV(rr(coastV(v)+B,WW-B/2-60),v);
  if(clear(p[0],p[1],L,B,ang)&&K.addX(p[0],p[1],L,B,ang,'carrier',3,{gap:60,force:true,o:{v:ri(0,2)}}))break}
 for(let i=0,n=0;i<400&&n<6;i++){const sb=R()<SHIP_SUB,L=sb?rr(230,310):rr(280,400),p=sea(rr(300,WH-300),L);if(p&&K.addX(p[0],p[1],L,sb?rr(30,37):rr(66,92),A+rr(-.35,.35),'ship',3,{gap:90,o:{v:sb?3:ri(0,2)}}))n++}   // sb: sottomarino emerso   // navi dopo la portaerei: così la portaerei trova sempre posto
 for(let i=0,n=0;i<400&&n<2;i++){const s2=rr(95,125),p=sea(rr(300,WH-300),s2);if(p&&K.addX(p[0],p[1],s2,s2*rr(.8,1),A,'plat',3,{gap:80}))n++}
 for(const l of m.lakes){const mr=Math.min(...l.a);if(mr<190)continue;
  if(R()<.7)for(let t=0;t<8;t++){const a=R()*TAU,d=R()*mr*.4,s2=rr(55,75);if(K.addX(l.x+Math.cos(a)*d,l.y+Math.sin(a)*d,s2,s2*.8,0,'plat',3,{gap:60}))break}
  for(let k=0,nb=ri(1,3);k<nb;k++)for(let t=0;t<8;t++){const a=R()*TAU,d=R()*mr*.55;if(K.addX(l.x+Math.cos(a)*d,l.y+Math.sin(a)*d,rr(120,170),rr(34,46),R()*TAU,'ship',3,{gap:40,o:{v:2}}))break}}}

// ===== FASE 7: rifiniture =====
// ogni piazzale contiene per intero i propri edifici, con un margine: quelli creati insieme a lui (f.own, un gruppo) oppure, per i piazzali "contenitore"
// (isolati di città, siti, aree minori, mini-siti: f.dt/f.big/f.box), quelli col centro dentro. Il piazzale si allarga dal lato che serve e resta centrato su ciò che contiene.
// muri sui bordi dei piazzali: ogni tanto, a caso, uno o due lati hanno un tratto di muro (mai su strade, acqua, ponti o addosso agli edifici: wallSeg)
// rientrato di poco dal bordo, mai lungo tutto il lato (resta sempre un passaggio) e con i varchi casuali di wallLine
const SLAB_WALL_P=.2;
function slabWalls(K){const{m,R,rr}=K;
 for(const f of m.flat.slice()){if(f.k!='slab'||f.t==4||f.t==5||Math.min(f.w,f.h)<120||R()>SLAB_WALL_P)continue;
  const c=Math.cos(f.a||0),s=Math.sin(f.a||0),T=(u,v)=>[f.x+u*c-v*s,f.y+u*s+v*c],hw=f.w/2-9,hh=f.h/2-9,th=rr(10,14),
   sides=[[-hw,-hh,hw,-hh],[hw,-hh,hw,hh],[hw,hh,-hw,hh],[-hw,hh,-hw,-hh]],n=R()<.7?1:2,i0=R()*4|0;
  for(let k=0;k<n;k++){const[a0,b0,a1,b1]=sides[(i0+k*(R()<.5?1:2))%4],t0=rr(.04,.35),t1=rr(.65,.96),
    p=T(a0+(a1-a0)*t0,b0+(b1-b0)*t0),q=T(a0+(a1-a0)*t1,b0+(b1-b0)*t1);K.wallLine(p[0],p[1],q[0],q[1],th,null)}}}
// ===== EDIFICI FRA LORO: o uniti o con un vicolo dove passa un Grunt =====
// Regola: due edifici (case, container, silos, serbatoi...) o si toccano (spazio ≤ BLD_TOUCH) o lasciano almeno ALLEY (2×PR_PUSH). Gira alla fine, a mappa completa.
// Per ogni coppia troppo vicina: 1) si rimpicciolisce (attorno al centro, fino al 50%) una casa che non è unita a nessun altro edificio: i suoi vicoli possono solo allargarsi;
// 2) se non basta, si toglie l'edificio meno importante (prima quelli non uniti ad altri, poi il più piccolo). Mai le caserme dei recinti, le tribune, navi e piattaforme.
// Distanze ESATTE fra le sagome vere (anche tonde e poligonali): bDist e bGap. Niente numeri casuali: host e client ottengono la stessa mappa.
const BLD_TOUCH=2;
// distanza con segno dal bordo (negativa dentro), esatta anche per i poligoni (bsd per i poligoni la stima per difetto vicino agli spigoli)
function bDist(o,x,y){let m=1e9;for(const q of o.pr){let d;
  if(q.k=='c')d=Math.hypot(x-q.x,y-q.y)-q.a;
  else if(q.k=='r'){const bx=Math.abs(x-q.x)-q.a,by=Math.abs(y-q.y)-q.b;d=Math.hypot(Math.max(bx,0),Math.max(by,0))+Math.min(Math.max(bx,by),0)}
  else{let pin=-1e9;for(const p of q.pl){const v=p[0]*x+p[1]*y-p[2];if(v>pin)pin=v}
   if(pin<=0)d=pin;else{d=1e9;const V=q.vs;for(let i=0;i<V.length;i++){const a=V[i],b=V[(i+1)%V.length],vx=b[0]-a[0],vy=b[1]-a[1],t=clamp(((x-a[0])*vx+(y-a[1])*vy)/(vx*vx+vy*vy||1),0,1);d=Math.min(d,Math.hypot(x-a[0]-vx*t,y-a[1]-vy*t))}}}
  if(d<m)m=d}
 return m}
// punti del contorno (mondo), ogni 5 px e su tutti gli spigoli; tenuti in o._be finché la sagoma non cambia
function bEdge(o){if(o._be)return o._be;const P=[],seg=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5));for(let i=0;i<n;i++)P.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])};
 for(const q of o.pr){if(q.k=='c'){const n=Math.max(16,Math.ceil(TAU*q.a/5));for(let i=0;i<n;i++){const t=i/n*TAU;P.push([q.x+Math.cos(t)*q.a,q.y+Math.sin(t)*q.a])}}else{const V=q.vs;for(let i=0;i<V.length;i++)seg(V[i],V[(i+1)%V.length])}}
 return o._be=P.map(p=>toWorld(o,p[0],p[1]))}
// spazio fra due edifici (≤0 = si toccano o si sovrappongono): contorno di ognuno contro la sagoma dell'altro
function bGap(A,B){let g=1e9;for(const[X,Y]of[[A,B],[B,A]])for(const p of bEdge(X)){const l=toLocal(Y,p[0],p[1]),d=bDist(Y,l[0],l[1]);if(d<g){g=d;if(g<-4)return g}}return g}
function bldFix(K){const{m}=K;if(m.hi)return;
 const isB=o=>o.t=='b'&&!o.dead&&o.ty!='wall'&&o.ty!='rock'&&!o.hi,bars=new Set((m.comp||[]).map(c=>c.bar).filter(Boolean)),
  prot=o=>!!(o.nfz||bars.has(o)||o.ty=='cruiser'||o.ty=='carrier'||o.ty=='ship'||o.ty=='plat'),
  near=o=>qobs(o.x,o.y,o.r+ALLEY+4,[]).filter(b=>b!==o&&isB(b)&&Math.hypot(b.x-o.x,b.y-o.y)<o.r+b.r+ALLEY+2),
  narrow=g=>g>BLD_TOUCH&&g<ALLEY,linked=o=>near(o).some(b=>bGap(o,b)<=BLD_TOUCH),area=o=>o.w*o.h;
 // rimpicciolisce o attorno al centro finché il vicolo verso b è abbastanza largo (le case non scendono sotto BLD_MIN)
 const shrink=(o,b)=>{const w0=o.w,h0=o.h,g0=[o.r,o.pr,o.an];
  for(let k=.96;k>=.5;k-=.04){const w=w0*k,h=h0*k;if(Math.min(w,h)<BLD_MIN)break;const g=bgeomEx(o.shape,w,h);o.w=w;o.h=h;o.r=g.r;o.pr=g.pr;o.an=g.an;delete o._be;if(bGap(o,b)>=ALLEY)return true}
  o.w=w0;o.h=h0;[o.r,o.pr,o.an]=g0;delete o._be;return false};
 for(const A of m.obs){if(!isB(A))continue;
  for(let it=0;it<10&&!A.dead;it++){let B=null;for(const b of near(A))if(narrow(bGap(A,b))){B=b;break}if(!B)break;
   if([A,B].filter(o=>o.ty=='house'&&!prot(o)&&!linked(o)).sort((p,q)=>area(p)-area(q)).some(o=>shrink(o,o===A?B:A)))continue;
   const L=[A,B].filter(o=>!prot(o)).sort((p,q)=>(linked(p)-linked(q))||(area(p)-area(q)));if(!L.length)break;L[0].dead=1}}
 for(const o of m.obs)delete o._be}

// ===== MURI E EDIFICI: niente fessure dove un Grunt non passa =====
// Fra un pezzo di muro e un edificio (case, container, silos, serbatoi...) lo spazio deve essere 0 (muro attaccato all'edificio) oppure almeno WALL_GAP
// (larghezza del Grunt, 2×PR_PUSH, più un margine). Gira alla fine, quando muri ed edifici sono tutti al loro posto (molti edifici nascono dopo i muri).
// Per ogni pezzo che lascia una fessura: 1) si prova ad ALLUNGARLO dal capo verso l'edificio finché lo tocca (al più WALL_GAP+8 px, mai su strade, acqua o ponti);
// 2) altrimenti si ACCORCIA dal capo che conviene finché la fessura diventa abbastanza larga; 3) se non basta (muro parallelo e troppo vicino) il pezzo sparisce.
// Nessun numero casuale: host e client ottengono gli stessi muri. Solo esterni (gli interni hanno muri alti e regole proprie).
const WALL_GAP=PR_PUSH*2+4,WALL_TOUCH=2,WALL_EXT=WALL_GAP+8;
// spazio fra il muro o (con centro cx,cy e lunghezza len, stesso angolo e spessore) e l'edificio b: minimo sul contorno del muro (≤0 = si toccano o si sovrappongono)
function wallGapTo(o,b,cx,cy,len){const hl=len/2,hh=o.h/2,n=Math.max(2,Math.ceil(len/3)),k=Math.max(2,Math.ceil(o.h/3));let g=1e9;
 const at=(u,v)=>{const x=cx+u*o.c-v*o.s,y=cy+u*o.s+v*o.c,l=toLocal(b,x,y),d=bsd(b,l[0],l[1]);if(d<g)g=d};
 for(let i=0;i<=n;i++){const u=-hl+len*i/n;at(u,-hh);at(u,hh)}
 for(let j=1;j<k;j++){const v=-hh+o.h*j/k;at(-hl,v);at(hl,v)}
 return g}
// primo edificio della lista L con cui il muro (nella forma data) lascia una fessura troppo stretta (null = nessuno)
function wallBad(o,L,cx,cy,len){for(const b of L){const g=wallGapTo(o,b,cx,cy,len);if(g>WALL_TOUCH&&g<WALL_GAP)return b}return null}
function wallSet(o,cx,cy,len){const g=bgeomEx('rect',len,o.h);o.x=cx;o.y=cy;o.w=len;o.r=g.r;o.pr=g.pr;o.an=g.an}
function wallFix(K){const{m}=K;if(m.hi)return;
 const canWall=(x,y,th)=>K.inMap(x,y,20)&&!wetCell(x,y)&&!m.bridges.some(q=>Math.hypot(x-q.x,y-q.y)<q.L/2+40)&&!onRoad(x,y,th/2+2);
 // allunga il capo sgn (-1 / +1) verso b finché lo tocca, senza aprire fessure con gli altri edifici
 const join=(o,b,L)=>{const th=o.h-4,ends=[-1,1].map(sg=>{const x=o.x+o.c*sg*o.w/2,y=o.y+o.s*sg*o.w/2,l=toLocal(b,x,y);return[bsd(b,l[0],l[1]),sg]}).sort((p,q)=>p[0]-q[0]);
  for(const[,sg]of ends){const g0=wallGapTo(o,b,o.x,o.y,o.w);
   for(let e=2;e<=WALL_EXT;e+=2){const len=o.w+e,cx=o.x+o.c*sg*e/2,cy=o.y+o.s*sg*e/2,ex=cx+o.c*sg*len/2,ey=cy+o.s*sg*len/2;
    if(!canWall(ex,ey,th))break;
    const g=wallGapTo(o,b,cx,cy,len);
    if(g<=WALL_TOUCH){if(!wallBad(o,L,cx,cy,len)){wallSet(o,cx,cy,len);return true}break}
    if(e>=8&&g>g0-e*.5)break}}   // allungandolo l'edificio non si avvicina: è di fianco, non davanti al capo
  return false};
 // accorcia da un capo (l'altro resta fermo) finché nessun edificio resta a distanza da fessura; vince il capo che lascia il muro più lungo
 const trim=(o,L)=>{let best=null;
  for(const sg of[-1,1])for(let t=3;o.w-t>=16;t+=3){const len=o.w-t,cx=o.x-o.c*sg*t/2,cy=o.y-o.s*sg*t/2;if(!wallBad(o,L,cx,cy,len)){if(!best||len>best[2])best=[cx,cy,len];break}}
  if(!best)return false;wallSet(o,best[0],best[1],best[2]);return true};
 for(const o of m.obs){if(o.dead||o.t!='b'||o.ty!='wall'||o.hi)continue;
  const L=qobs(o.x,o.y,o.r+WALL_GAP+WALL_EXT,[]).filter(b=>b!==o&&b.t=='b'&&b.ty!='wall'&&b.ty!='rock'&&!b.dead&&!b.hi&&Math.hypot(b.x-o.x,b.y-o.y)<o.r+b.r+WALL_GAP+WALL_EXT);
  if(!L.length)continue;
  let ok=false;
  for(let it=0;it<4;it++){const b=wallBad(o,L,o.x,o.y,o.w);if(!b){ok=true;break}if(join(o,b,L))continue;if(!trim(o,L))break}
  if(!ok&&wallBad(o,L,o.x,o.y,o.w))o.dead=1}}
function fitSlabs(K){const{m}=K,MG=18;
 for(const f of m.flat){if(f.k!='slab'||f.t==5){delete f.own;continue}const ca=Math.cos(f.a||0),sa=Math.sin(f.a||0),
   inS=o=>{const dx=o.x-f.x,dy=o.y-f.y;return Math.abs(dx*ca+dy*sa)<f.w/2&&Math.abs(-dx*sa+dy*ca)<f.h/2},
   L=f.own?f.own.filter(o=>!o.dead):f.dt||f.big||f.box?qobs(f.x,f.y,Math.hypot(f.w,f.h)/2,[]).filter(o=>o.t=='b'&&o.ty!='rock'&&o.ty!='wall'&&inS(o)):null;
  delete f.own;if(!L||!L.length)continue;let a=-f.w/2,b=-f.h/2,c=f.w/2,d=f.h/2;
  for(const o of L){const bb=K.footBox(o);for(const[u,v]of[[bb[0],bb[1]],[bb[2],bb[1]],[bb[2],bb[3]],[bb[0],bb[3]]]){const wx=o.x+u*o.c-v*o.s-f.x,wy=o.y+u*o.s+v*o.c-f.y,lu=wx*ca+wy*sa,lv=-wx*sa+wy*ca;
   a=Math.min(a,lu-MG);b=Math.min(b,lv-MG);c=Math.max(c,lu+MG);d=Math.max(d,lv+MG)}}
  const cu=(a+c)/2,cv=(b+d)/2;f.x+=cu*ca-cv*sa;f.y+=cu*sa+cv*ca;f.w=c-a;f.h=d-b}}
function finishMap(K){const{m,rr}=K;
 // rampe dove una strada cambia quota, cascate dove un fiume scende
 for(const rd of m.roads){if(rd.pts.length<8)continue;let pl=levelAt(rd.pts[0][0],rd.pts[0][1]);
  for(let i=1;i<rd.pts.length;i++){const q=rd.pts[i],l=levelAt(q[0],q[1]);if(l===pl)continue;const p0=rd.pts[i-1],a=Math.atan2(q[1]-p0[1],q[0]-p0[0]),up=l>pl;
   if(!m.ramps.some(r=>Math.hypot(r.x-q[0],r.y-q[1])<160))m.ramps.push({x:(q[0]+p0[0])/2,y:(q[1]+p0[1])/2,a:up?a:a+Math.PI,w:rd.w,d:Math.abs(l-pl)});pl=l}}
 for(const rv of m.rivers){let pl=levelAt(rv.pts[0][0],rv.pts[0][1]);
  for(let i=1;i<rv.pts.length;i++){const q=rv.pts[i],l=levelAt(q[0],q[1]);if(l===pl)continue;const p0=rv.pts[i-1];
   // una cascata a OGNI salto di quota (anche dove il tracciato risale: l'acqua cade comunque verso il livello più basso)
   const x=(q[0]+p0[0])/2,y=(q[1]+p0[1])/2,dn=l<pl,a=Math.atan2(q[1]-p0[1],q[0]-p0[0])+(dn?0:Math.PI);
   const fw=(rv.wp[i]+rv.wp[i-1])/2;   // larghezza del fiume nel punto della cascata
   if(!m.falls.some(f=>Math.hypot(f.x-x,f.y-y)<fw*.8+20))m.falls.push({x,y,a,w:fw,d:Math.abs(pl-l)});pl=l}}
 for(const k of m.keep||[])K.clearNat(k.x,k.y,k.r);   // la partenza NON viene più sgombrata: è una zona come le altre (vedi freeNear più sotto)
 m.obs=m.obs.filter(o=>!o.dead);m.obs.forEach((o,i)=>{o.id=i;if(o.m==null)o.m=o.hp});m.blds=m.blds.filter(o=>!o.dead);
 gClear();m.obs.forEach(gAdd);fitSlabs(K);slabWalls(K);
 bldFix(K);                                                                  // edifici fra loro: o uniti o con un vicolo per il Grunt (case rimpicciolite o tolte)
 wallFix(K);m.obs=m.obs.filter(o=>!o.dead);m.blds=m.blds.filter(o=>!o.dead);gClear();m.obs.forEach(gAdd);   // muri contro edifici: o attaccati o con lo spazio per un Grunt (pezzi accorciati, allungati o tolti: griglia rifatta)
 m.obs.forEach((o,i)=>{o.id=i;if(o.m==null)o.m=o.hp});
 for(let t=0;t<4000&&m.dm.length<24;t++){const p=fromUV(rr(300,SEA-300),rr(300,WH-300));if(clearAt(p[0],p[1],34)&&!inWater(p[0],p[1],60)&&m.dm.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>(t<2500?600:300)))m.dm.push(p)}
 // partenza ed estrazione: se il punto è finito dentro un ostacolo o in acqua si sposta al punto libero più vicino (niente sgombero attorno)
 for(const P of[START,EXT]){const q=freeNear(P[0],P[1],40);P[0]=q[0];P[1]=q[1]}
 if(!m.dm.length)m.dm.push(START.slice());
 for(const rd of m.roads)rd.path=null;
 navBuild()}
