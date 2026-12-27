'use strict';
/* AIRGRUNT · AGgenCat.js — TABELLE DEL GENERATORE DI MAPPE (esterni): solo dati e voci di catalogo, nessun ramo per tema.
     PARTE 1  TEMI: un tema è una riga di valori in GTH (più GTH_DEF / GTH_IN per i valori comuni)
     PARTE 2  CATALOGHI DEGLI ESTERNI: forme, schemi, edifici composti, riempimenti, zone, distretti, siti, paesaggio e vuoto
   Il motore (AGgen.js) legge la PARTE 1 e sceglie voci dalla PARTE 2. */

/* ═══ PARTE 1 ═══ TEMI DEL GENERATORE DI MAPPE: solo valori, nessun codice.
   Un tema è una tabella: il motore (AGgen.js) la legge e non sa nulla del tema in sé.
   Per un tema nuovo basta una riga in GTH con i valori che cambiano rispetto a GTH_DEF; per un'altra zona, forma o schema si va nella PARTE 2 di questo file.
   space dice che tipo di spazio è la mappa: 'land' terreno all'aperto (quartieri, strade, natura: AGgen.js) · 'rooms' interni (stanze, corridoi, vuoto attorno: AGgenIn.js).
   Per gli interni i valori stanno in "in" (base: GTH_IN), con i cataloghi in AGgenIn.js.
   Valore per profilo di densità: {p:[Metropoli, Urbana, Media, Rurale, Selvaggia]} al posto del numero (gKit sceglie quello della mappa). */

// VALORI DI BASE: ogni tema li eredita e cambia solo quelli che gli servono.
// Le quantità "per profilo" seguono il profilo di densità della lobby (Metropoli … Selvaggia, PROFILES in AGconf.js): qui ci sono solo i moltiplicatori.
const GTH_DEF={
 space:'land',              // terreno all'aperto ('rooms': interni, vedi GTH_IN)
 // --- natura ---
 nature:1,                  // animali, erba alta e specie degli alberi (natGen, AGnature.js); costa, quote, acqua, boschi e rocce ci sono sempre (genNature)
 nat:null,                  // valori della natura al posto di quelli del profilo (PROFILES): numero o lista così com'è, {k,a,min,max} = valore del profilo × k + a fra min e max
                            //  lakes, rivers [min,max] · forest, rock quota di mappa · nat rocce sparse e ciuffi d'alberi · hill, esc, et quote · cany canyon · flat tutto in piano
                            //  noSea niente mare · noHills niente colline · biomes 0/1 sotto-tipi dei boschi · dec densità della decorazione
 trees:null,                // 0: niente alberi (natura e costruzioni) · treeHp: vita degli alberi (cristalli)
 rocks:null,                // 0: niente rocce · rockTint: colore delle rocce [[×, +] per rosso, verde, blu]
 // --- distretti (i "siti": città, basi, industrie, porti, fattorie...) ---
 sites:1,                   // moltiplicatore del numero di distretti del profilo
 sitesMin:1,                // distretti almeno
 city:1,                    // moltiplicatore della quota di città
 cityMin:0,cityMax:1,       // quota di città: almeno, al massimo
 cd:1,                      // moltiplicatore della grandezza delle città (PROFILES[].cd)
 mixDrop:null,mixAdd:null,  // pesi dei distretti derivati da quelli del profilo: codici tolti (stringa), pesi sommati ({codice: peso})
 gap:[80,170,300,420],      // spazio minimo fra due distretti (px): mappe con città ≥ .6, ≥ .45, ≥ .3, altrimenti
 mix:null,                  // pesi dei tipi di distretto (null = quelli del profilo: PROFILES[].mix)
 // --- città: quartieri ---
 firstZone:'com',           // carattere del primo quartiere di ogni città (il centro: piazza con fontana)
 zonesN:[2,4],              // quartieri attorno al primo (× grandezza delle città del profilo, PROFILES[].cd)
 zoneTypes:{res:5,com:2,ind:3,mil:1.5,old:1.5,campus:1,green:.7},   // pesi del carattere dei quartieri aggiunti (il primo è sempre 'com')
 sparseK:1.2,               // quartieri radi (parchi, campus): peso × (1 − quota di città × sparseK), mai sotto il 15%
 zoneTurn:[.45,.25],        // probabilità che un quartiere ruoti di 45° rispetto al vicino · che resti allineato (il resto: angolo a caso)
 zoneGap:[25,80],           // spazio fra due quartieri della stessa città (ci passa il viale che li collega)
 // --- quote ---
 lvlZone:.35,               // una terrazza (rialzata o ribassata) dentro un quartiere: griglia intera, rione del centro storico, piazza della raggiera,
                            // balconata della via lineare, belvedere di campus e parchi, ala di un recinto (× lvl del tipo di zona, PARTE 2)
 lvlPlot:.16,               // un singolo lotto su una terrazza (griglia e centro storico)
 // --- muri ---
 wallPlot:{def:.35,ind:.55,mil:.55,old:.2,campus:.15,green:.1},   // muretto attorno a un isolato, per carattere del quartiere
 wallZone:1,                // moltiplicatore delle mura di quartiere (mura del centro storico, recinzioni di parchi e campus: wz, PARTE 2)
 // --- riempimento attorno ai distretti ---
 sats:1,                    // satelliti (piccoli siti attorno ai distretti) × densità del profilo
 minor:1,                   // piccoli siti lungo le strade
 fabric:1,                  // tessuto urbano attorno alle città (× quota di riempimento del profilo, PROFILES[].fill)
 fillMin:0,                 // quota di riempimento almeno
 single:1,                  // edifici singoli affacciati alle strade
 // --- colori ---
 tones:null,                // famiglie di colore per carattere (null = TONES, PARTE 2)
 toneWild:.12,              // quartieri variopinti (probabilità)
 tonesSite:null,            // famiglie di colore per tipo di distretto (null = SITE_TONE di AGconf.js; una lista sola = la stessa per tutti)
 pals:null,                 // palette [scuro, chiaro] che ridipingono quelle fisse degli edifici (PAL_ALL) per questa mappa
 dome:0,                    // edifici quasi quadrati che diventano tondi (probabilità) · domeTh: gli edifici tondi si disegnano a cupola
 domeTh:0,
 // --- paesaggio del tema e vuoto ---
 feat:[],                   // caratteristiche del paesaggio, in ordine: [voce di GFEAT (PARTE 2), valori]
 scenes:null,               // scene in campo aperto per tipo di terreno al posto di quelle di sempre (GSCN in AGgen.js): {tipo: {scena: peso}}
 void:null};                // vuoto attorno (GLVOID, PARTE 2): 'orb' = il piano calpestabile è ciò che è costruito

// VALORI DI BASE DEGLI INTERNI (space:'rooms'): pianta, collegamenti, stanze, arredo, vuoto. Ogni tema interno cambia solo quelli che gli servono, in "in".
// Le quantità per profilo (quanto la pianta è scavata) seguono il profilo di densità della lobby: X_CUT in AGgenIn.js, × voidK.
const GTH_IN={
 // --- pianta ---
 lay:{bsp:1},               // layout (GLAYIN in AGgenIn.js) e pesi: bsp divisione con corridoi · grid viali a griglia · ring anelli e raggi · spine chiglia con pettini · hub salone con ammassi · pods moduli e tubi
 sil:{none:1},              // sagoma dell'intera pianta (GSIL): restano solo gli spazi dentro · none tutta la mappa · ship scafo · cross croce · diamond rombo · donut ciambella · H acca
 room:[300,400,1000],       // lato minimo di una stanza, lato massimo [da, a] di una stanza prima di dividerla ancora
 whole:0,                   // probabilità che un blocco di misura media (lato corto da sito, lato lungo fino a 1,6× il massimo) resti una stanza sola
 hold:.22,                  // chiglia con pettini: probabilità che una cella sia una stiva (una sala per tutta la profondità)
 depth:4,                   // livelli di divisione che lasciano un corridoio (i primi: viali larghi)
 corW:[[270,380],[220,320],[200,260]],   // larghezza dei corridoi per livello (l'ultima vale anche per i livelli più profondi)
 corP:.65,                  // dal 4° livello: probabilità che una divisione lasci un corridoio
 cut:{diag:.22,arc:.2,comp:.3},          // tagli a 45°, tagli ad arco, foglie grandi e quasi quadrate che diventano un complesso
 shapes:{rect:2,cham:4,diag:.7,oct:.7,L:1,T:1,E:.6,semi:.6,apse:.8,stadium:.6,hex:.8,octw:.6,U:.6,cross:.5,free:3,comp:4.5},   // forme delle stanze (GRSHAPE)
 soften:1,                  // angoli a 45° agli incroci e atri lungo i corridoi
 carve:1,                   // pianta scavata (voidK) e corridoi accorciati fino all'ultimo spazio che servono (0: la pianta resta com'è)
 plaza:[.16,8],             // stanze che diventano piazze aperte sul corridoio: probabilità per stanza, massimo
 plazaRt:'atrio',           // tipo della stanza-piazza
 voidK:1,                   // stanze tolte (vuoto) al bordo e all'interno: × X_CUT del profilo
 join:.18,                  // due stanze vicine diventano una sala sola (a L, a T, a gradini)
 // --- collegamenti: un albero che collega tutto + anelli ---
 opW:[90,150],opMin:84,     // larghezza dei varchi, minima
 nav:1,                     // varchi centrati su una cella della griglia dell'AI
 loops:.32,                 // varchi in più oltre all'albero
 long2:.3,                  // pareti lunghe (oltre 1100 px): un secondo varco
 blind:.4,                  // stanze cieche: una porta da abbattere
 doorP:.75,                 // porta nei varchi verso le stanze
 blast:['reattore','comando','baia','armeria','sicurezza','ponte'],   // stanze con porte blindate (4× punti vita)
 // --- stanze ---
 cat:2,                     // riga dei cataloghi per tema in AGmap.js e AGgenIn.js: tipi di stanza (XRT), stanze piccole (XRS), colori (XP), pavimenti (xFloorOf), corridoi (XCOV, XISL, XCOR, XDEC_C)
 startRt:'hangar',          // tipo della stanza di partenza
 atrioBig:.4,               // stanze enormi (oltre 1,9 milioni di px²) che diventano atrio
 hubRt:['atrio','olo','lab','mensa','serra'],   // sale centrali dei complessi
 armory:1,                  // c'è sempre un'armeria
 roles:[],                  // stanze messe per posizione (GROLE): es. motori a poppa, ponte a prua
 plumes:null,               // scie nello spazio dietro le stanze di questo tipo
 corFl:[['tile2','#7c8290','#5a606c'],['tile2','#8a7c6c','#62584c'],['marble','#9a9488','#6e6860'],['plate','#5e6670','#40464e'],['tile','#6c7a86','#4c5862'],['hex','#5a6470','#3c444e'],
  ['lino','#9aa4a8','#727c80'],['conc','#7a7468','#58544c'],['tile2','#6c7c74','#4c5a52'],['tile','#7a6a72','#56484e']],   // pavimenti dei corridoi, uno per zona della mappa (3×3)
 siteMin:560,               // lato utile minimo di una stanza "sito" (missioni, civili)
 // --- arredo ---
 kit:'XM',                  // kit di arredo per tipo di stanza: gruppi, oggetti lungo i muri, riempimento (XM, XM3, XM4 in AGgenIn.js)
 cols:1,                    // corridoi a colonne-lampione, ascensori in fondo, luci a tema
 pillar:.5,                 // pilastri tondi invece di colonne quadrate
 balc:.32,                  // balconata nelle sale grandi
 cabin:.88,                 // edificio basso (missioni, armerie, civili) nelle stanze libere
 cabinK:{cabin:1},          // tipi di edificio basso e pesi (XK in AGgenIn.js)
 cabinTw:[.5,.8],           // probabilità che l'edificio basso sia una torretta (sabotaggio, VIP): vicino alla partenza, oltre 3000 px
 groups:80000,              // gruppi d'arredo: uno ogni tanti px² di stanza
 isle:.35,                  // stanze libere grandi: un'isola disegnata da uno schema (GSCHEME, tradotto in oggetti da GXLATE)
 // --- vuoto ---
 sub:0,                     // probabilità di mini-stanze in ogni sala (muri interni a U e a L con dentro gli oggetti della stanza: x4Sub in AGgenIn.js)
 groupsN:[1,1,10],          // gruppi d'arredo per stanza: area / groups + [0], fra [1] e [2]
 fill:1,                    // quanto si riempiono le stanze dopo i gruppi (× X_FILL di AGgenIn.js)
 hpK:2,                     // punti vita degli oggetti d'arredo × hpK
 doorClear:0,               // niente porta dove la parete in comune è coperta da un terzo spazio (tubi che si incrociano)
 ribs:0,                    // corridoi: telai stagni (due costole dai muri) ogni tre colonne
 glass:0,                   // corridoi: probabilità di un vetro nel pavimento ogni 650-1000 px
 // --- moduli e tubi (layout pods) ---
 pods:{n:{p:[30,24,21,19,17]},   // moduli voluti (quanti ne stanno: dipende da taglie e spazio fra l'uno e l'altro)
  size:[[.25,680,900],[.7,500,680],[1,400,500]],   // taglie [probabilità cumulata, raggio min, max]
  scale:1,                  // × raggio dei moduli
  gap:210,tube:300,   // spazio minimo fra due moduli (lunghezza dei tubi) · larghezza dei tubi
  dock:[960,880],           // modulo d'attracco (partenza) in un angolo
  box:[.5,.2],              // moduli grandi: probabilità di un modulo squadrato, di cui quadrato · gli altri tondi:
  round:{circ:.4,oct:.3,hex:.3},
  sub:[520,900,1300],       // sale dei moduli squadrati: lato minimo, lato massimo [da, a]
  shapes:{rect:2,cham:3,oct:.6},   // forme delle sale dei moduli
  loop:[.3,2100],           // tubi in più oltre all'albero: probabilità per modulo, distanza massima
  door:.9},                 // porta stagna a metà del tubo
 // --- vuoto ---
 void:'abyss'};             // cosa c'è nel vuoto attorno (GVOID in AGgenIn.js)

// TEMI (indice = G.th, vedi THEMES in AGmap.js): ogni tema ha la sua riga
const GTH={
 0:{n:'Città'},
 // ESTERNI ALIENI: stessa pipeline della città, con natura, distretti, colori e paesaggio propri. Disegno del suolo: THEMES[th].ext (AGmapX.js)
 // BASE LUNARE: basi sparse e basse fra crateri e massi; moduli bianchi, cupole, niente acqua né alberi
 1:{n:'Base lunare',nature:0,trees:0,
  nat:{lakes:[0,0],rivers:[0,0],forest:0,rock:{k:1.5,a:.06,max:.32},nat:{k:.9,min:.5},noSea:1,biomes:0,dec:{k:.6}},
  mixDrop:'fvp',mixAdd:{y:1,a:1,q:1},sites:.85,city:.75,
  zonesN:[1,3],zoneGap:[60,140],zoneTypes:{com:2,ind:3,mil:2,campus:2,res:1.5},lvlZone:.2,lvlPlot:.08,
  wallPlot:{def:.15,ind:.3,mil:.5,campus:.1},wallZone:.6,sats:.8,fabric:.4,single:.35,
  tones:{res:[[200,220,4,10,60,74],[38,48,30,44,50,60]],com:[[205,225,6,14,58,72],[0,360,0,4,66,80]],ind:[[200,220,4,10,46,58],[38,46,30,42,44,52]],mil:[[205,222,8,14,42,52],[0,360,0,4,48,58]]},
  tonesSite:[205,222,6,12,48,62],toneWild:0,
  pals:[['#8a8e94','#c8ccd2'],['#6e7278','#a6aab0'],['#7a6a3a','#c9a74a'],['#5a626e','#8e98a6'],['#9a9ea4','#dde0e4']],dome:.4,domeTh:1,
  feat:[['craters',{n:260,r0:30,r1:520,rocks:1}],['solar',{p:.5}],['diggers']],
  scenes:{nature:{wreckShip:.5,solar:.5},rural:{wreckShip:.5,solar:.5}}},
 // BASE MARZIANA: canyon e altopiani, massi enormi e frane; colonie fortificate su più quote, ocra e terracotta
 5:{n:'Base marziana',nature:0,trees:0,rockTint:[[1.2,14],[.66,4],[.46,0]],
  nat:{lakes:[0,0],rivers:[0,0],forest:0,rock:{k:1.6,a:.08,max:.34},nat:{k:1,min:.6},hill:1,esc:1300,et:-.03,cany:1,noSea:1,biomes:0,dec:{k:.6}},
  mixDrop:'fvp',mixAdd:{c:1,n:1,a:1,y:1,q:2,k:1},city:.8,
  zonesN:[2,4],zoneTypes:{com:2,ind:3,mil:3,res:2,old:1},lvlZone:.55,lvlPlot:.25,
  wallPlot:{def:.5,ind:.65,mil:.8,old:.4,campus:.3,green:.2},wallZone:1.6,
  tones:{res:[[14,26,38,52,52,62],[30,40,22,34,56,66]],com:[[16,28,30,44,54,64],[0,360,0,5,70,82],[205,220,6,12,52,62]],ind:[[10,22,34,48,40,52],[30,40,16,28,44,54]],mil:[[8,18,40,54,38,48],[205,220,6,12,40,50]]},
  tonesSite:[12,26,30,44,40,52],toneWild:.03,
  pals:[['#8a5a44','#c98e6a'],['#6e4a3c','#a8765c'],['#9a9ea4','#dde0e4'],['#7a6a5a','#b8a48a'],['#8a3a2a','#c8664a'],['#5a5e66','#8e949e']],dome:.35,domeTh:1,
  feat:[['craters',{n:110,r0:24,r1:380,rocks:1}],['boulders',{n:60}],['screes'],['solar',{p:.5}],['diggers']],
  scenes:{nature:{wreckShip:.5,solar:.5},rural:{wreckShip:.5,solar:.5}}},
 // MINIERA SU TRITONE: ghiaccio, laghi di metano, foreste di cristalli, poltiglia e geyser; campi minerari sparsi, quasi niente città
 6:{n:'Miniera su Tritone',nature:0,treeHp:120,rockTint:[[.6,6],[.74,14],[.95,40]],
  nat:{lakes:[2,4],rivers:[0,0],forest:.16,rock:{k:1.8,a:.1,max:.36},nat:{k:1,min:.7},hill:1,esc:1200,noSea:1,biomes:0,dec:{k:.5}},
  mixDrop:'fvpts',mixAdd:{q:4,i:2,k:1,n:1,c:1},cityMax:.12,
  zonesN:[0,2],zoneTypes:{ind:4,mil:1.5,res:1,com:1},sats:1.3,minor:1.3,fabric:.25,single:.2,
  wallPlot:{def:.4,ind:.6,mil:.7},
  tones:{res:[[205,225,10,18,40,52],[260,280,10,18,40,50]],com:[[200,220,12,22,44,56],[45,52,60,72,44,52]],ind:[[205,225,8,16,32,44],[45,52,60,72,40,48]],mil:[[210,225,10,18,30,40]]},
  tonesSite:[205,225,10,18,34,46],toneWild:.03,
  pals:[['#3a4250','#5c687a'],['#2e3a48','#4a5c70'],['#4a4a3a','#c9a227'],['#404a5a','#7a8aa0'],['#2a3038','#48525f'],['#3a3446','#665a7a']],dome:.3,domeTh:1,
  feat:[['craters',{n:70,r0:22,r1:300,rocks:1}],['slush',{n:[10,8],r:[140,340],f:.6}],['geysers',{n:36,r:30}],['diggers']],
  scenes:{nature:{wreckShip:.5,solar:.5},rural:{wreckShip:.5,solar:.5}}},
 // FONDALE MARINO: base sottomarina all'aperto; cupole di vetro, quartieri organici, boschi di alghe e coralli, barriere coralline, bolle
 7:{n:'Fondale marino',nature:0,rockTint:[[.42,8],[.7,18],[.72,24]],
  nat:{lakes:[0,0],rivers:[0,0],forest:.22,rock:{k:1.2,a:.04,max:.24},hill:1,noSea:1,biomes:0,dec:{k:.8}},
  mixDrop:'fvp',mixAdd:{i:1,k:1},
  zoneTypes:{res:4,com:2,campus:2,green:1.5,ind:1.5,mil:1},zoneTurn:[.2,.1],zoneGap:[40,120],wallPlot:{def:.1,ind:.25,mil:.4},wallZone:.4,
  tones:{res:[[180,195,26,38,46,58],[195,210,18,30,54,66]],com:[[180,200,24,36,50,62],[40,48,60,70,50,58],[15,25,60,72,54,62]],ind:[[185,200,14,24,38,50],[40,48,50,62,42,50]],mil:[[190,205,14,22,34,44]]},
  tonesSite:[182,200,18,30,40,52],toneWild:.06,
  pals:[['#2f5a64','#5aa0aa'],['#3a4a56','#8ab0be'],['#6a5a2a','#d8b44a'],['#2a4a5a','#4f8fa8'],['#5a6a70','#c8dce0'],['#2e3e4e','#e07a4a']],dome:.45,domeTh:1,
  feat:[['reef',{n:[14,10],r:[90,240]}],['vents',{n:30,r:24}],['diggers'],['wrecks',{n:[2,4]}]],
  scenes:{nature:{wreckShip:1},rural:{wreckShip:1}}},
 // STAZIONE ORBITALE: tutto artificiale e in piano; fuori dalle piattaforme il vuoto. Meno distretti, stessa densità su ogni piattaforma:
 // i valori per profilo (Metropoli … Selvaggia) danno circa 21%, 30%, 43%, 52%, 65% di vuoto
 8:{n:'Stazione orbitale',nature:0,trees:0,rocks:0,
  nat:{lakes:[0,0],rivers:[0,0],forest:0,rock:0,nat:0,flat:1,hill:1,noSea:1,noHills:1,biomes:0,dec:{k:.7}},
  mixDrop:'fvpq',mixAdd:{y:2,a:2,i:1,k:1,c:1},
  sites:{p:[.12,.2,.3,.42,.5]},sitesMin:2,cityMin:{p:[.35,.27,.24,.28,.2]},cd:{p:[.5,.48,.42,.36,.28]},fillMin:{p:[.35,.16,.08,.1,0]},fabric:{p:[.12,.2,.3,.42,.5]},minor:{p:[.12,.2,.3,.42,.5]},
  zoneTypes:{com:3,ind:2,mil:2,res:1,campus:1},lvlZone:0,lvlPlot:0,wallPlot:{def:.15,ind:.3,mil:.45},
  tones:{res:[[210,222,8,14,70,84],[215,228,14,24,52,62]],com:[[210,222,8,14,72,86],[218,230,24,36,48,58],[45,52,60,72,46,54]],ind:[[210,222,8,14,50,60],[45,52,60,72,42,50]],mil:[[212,225,10,18,40,50]]},
  tonesSite:[210,224,8,16,52,64],toneWild:.04,
  pals:[['#8a929e','#d6dce4'],['#5a6474','#9aa6b8'],['#3a4a6a','#6a86b0'],['#9a9ea4','#eef0f4'],['#4a525e','#c9a227'],['#2e3644','#5a6a80']],dome:.35,domeTh:1,
  void:'orb'},
 2:{n:'Megastruttura',space:'rooms',nature:0,in:{
  lay:{bsp:5,grid:2.5,ring:1.2,spine:1,hub:.6},
  sil:{none:6,cross:1,diamond:.7,donut:.8,H:.7}}},
 3:{n:'Astronave',space:'rooms',nature:0,in:{
  lay:{spine:5,bsp:2,ring:.6},
  sil:{ship:6,none:1},
  room:[320,600,1200],whole:.45,hold:.35,cabinK:{cabin:.7,bridge:.3},cat:3,kit:'XM3',plazaRt:'belvedere',atrioBig:0,hubRt:['olo','mensa','serra','lab','infermeria'],
  roles:['motori','ponte'],plumes:'motori',pillar:.7,voidK:.7,
  corFl:[['deck','#3a4048','#22262c'],['grate','#3e444c','#1e2228'],['deck','#4a4436','#2e2a20'],['plate','#3c4652','#242a32'],['deck','#2e3a46','#1a222a'],['grate','#4a3e3e','#2a2222'],['plate','#46484a','#2a2c2e']],
  void:'space'}},
 4:{n:'Base sottomarina',space:'rooms',nature:0,in:{
  lay:{pods:1},sil:{none:1},soften:0,plaza:[0,0],carve:0,
  cat:4,kit:'XM4',startRt:'dock',atrioBig:0,hubRt:['serra','osservatorio','lab','mensa'],
  sub:1,groups:70000,groupsN:[3,4,12],fill:1.4,doorClear:1,ribs:1,glass:.55,
  corFl:[['rivet','#44646a','#25393d'],['grate','#3a5a60','#1c3034'],['wet','#3e5a5e','#23373a'],['tile','#4a6a70','#2c4448'],['rivet','#4e5a52','#2c342e'],['wave','#3a6670','#20404a'],['plate','#46606a','#28383e'],['rivet','#3a4e5e','#1e2a34']],
  void:'ocean'}}};

// INTERNI A TEMA: stessi generatori di megastruttura (2) e base sottomarina (4), con cataloghi grafici propri (cat = indice del tema: XP, XRT, XRS, xFloorOf in AGmap.js;
// kit, ripari e decorazioni dei corridoi in AGgenIn.js) e un vuoto proprio (GVOID in AGgenIn.js, disegnato da xVoidPaint in AGmapX.js)
{const B4=GTH[4].in,B2=GTH[2].in,PODS=GTH_IN.pods;
 // BASE MILITARE (sotterranea, stile comando nella montagna): moduli squadrati di cemento, sala del portale, sala controllo; attorno la roccia della montagna
 GTH[9]={n:'Base militare',space:'rooms',nature:0,in:Object.assign({},B4,{
  cat:9,kit:'XM9',startRt:'hangar',glass:0,ribs:1,sub:.8,roles:['portale'],
  hubRt:['comando','briefing','mensa','lab'],blast:['reattore','comando','baia','armeria','sicurezza','portale'],
  pods:Object.assign({},PODS,{box:[.85,.35],round:{oct:.6,hex:.4},tube:280}),
  corFl:[['lino','#7a7e78','#5a5e58'],['conc','#6a6c68','#4e504c'],['tile','#6e726c','#50544e'],['lino','#6e7478','#50565a'],['conc','#62645e','#484a44']],
  void:'mount'})};
 // STAZIONE SPAZIALE: moduli tondi e tubi come la base sottomarina, ma bianchi e azzurri; dai vetri e attorno si vede l'orbita della stazione orbitale
 GTH[10]={n:'Stazione spaziale',space:'rooms',nature:0,in:Object.assign({},B4,{
  cat:10,kit:'XM10',startRt:'dock',glass:.35,ribs:1,
  hubRt:['osservatorio','olo','mensa','lab','serra'],
  pods:Object.assign({},PODS,{box:[.35,.3],round:{circ:.6,oct:.2,hex:.2}}),
  corFl:[['tile2','#9aa2ae','#747c88'],['deck','#848c98','#646c78'],['plate','#8a929e','#6a727e'],['tile','#a8aeb8','#848a94'],['deck','#7a8494','#5a6474']],
  void:'orbs'})};
 // NAVE IN MARE: pianta della megastruttura dentro uno scafo; stive, cabine, sala macchine a poppa e plancia a prua; attorno il mare con la scia
 GTH[11]={n:'Nave in mare',space:'rooms',nature:0,in:Object.assign({},B2,{
  cat:11,kit:'XM11',lay:{spine:5,bsp:2,grid:1},sil:{ship:6},
  room:[320,600,1200],whole:.45,hold:.4,plazaRt:'stiva',atrioBig:0,hubRt:['mensa','stiva','infermeria'],
  roles:['motori','ponte'],pillar:.3,voidK:.7,
  corFl:[['plate','#6a6e5e','#4a4e40'],['plate','#5e6a6a','#404a4a'],['grate','#5a5e56','#34382e'],['plate','#6e5e4e','#4e4236'],['plate','#5a6a5a','#3e4a3e']],
  void:'sea'})};
 // SOTTOMARINO: scafo lungo e stretto, corridoi più stretti, sala siluri, sonar e centrale operativa; attorno gli abissi
 GTH[12]={n:'Sottomarino',space:'rooms',nature:0,in:Object.assign({},B2,{
  cat:12,kit:'XM12',lay:{spine:6,bsp:1.5},sil:{ship:6},
  room:[300,480,900],whole:.3,hold:.25,corW:[[230,300],[210,270],[200,240]],plazaRt:'mensa',atrioBig:0,hubRt:['comando','mensa','sonar'],
  roles:['motori'],pillar:.6,voidK:.75,blast:['reattore','comando','baia','armeria','sicurezza','siluri'],
  corFl:[['grate','#3e4240','#1e2220'],['plate','#3a3e3e','#222626'],['grate','#424a46','#222a26'],['rivet','#3e4444','#222828'],['plate','#404440','#262a26']],
  void:'deep'})};
 // MINIERA: gallerie e caverne scavate nella roccia (moduli tondi, tubi), pareti sempre irregolari (speroni di roccia lungo tutti i muri: rockW), pochi portoni
 GTH[13]={n:'Miniera',space:'rooms',nature:0,in:Object.assign({},B4,{
  cat:13,kit:'XM13',startRt:'dock',glass:0,ribs:0,doorP:.35,rockW:1,
  hubRt:['mensa','lab','magazzino'],
  pods:Object.assign({},PODS,{box:[.2,0],round:{circ:.5,hex:.25,oct:.25},tube:290,door:.35}),
  corFl:[['rock','#544432','#33281c'],['dirt','#5a4834','#3c2e20'],['rock','#4a3e30','#2c241a'],['dirt','#625038','#443424'],['rock','#5a4a38','#382c20']],
  void:'rock'})}}

// tabella completa del tema th (valori di base + quelli del tema, interni compresi); un tema sconosciuto vale come la città
const gTheme=th=>{const R=GTH[th]||GTH[0],T=Object.assign({},GTH_DEF,R);if(T.space=='rooms')T.in=Object.assign({},GTH_IN,R.in||{});return T};

/* ═══ PARTE 2 ═══ CATALOGHI DEL GENERATORE DI MAPPE (esterni).
   Il motore (AGgen.js) non sa costruire nulla da sé: sceglie voci da questi cataloghi e le esegue.
   Ogni voce è indipendente: per aggiungere una forma, uno schema, un edificio composto, un riempimento, un tipo di zona o di distretto
   basta una voce nuova nel catalogo giusto (e il suo nome nelle liste/pesi dove deve comparire). Nessun'altra parte del codice cambia.

   GERARCHIA: distretto (sito con codice k) → zone (quartieri / recinti) → lotti (isolati / celle) → oggetti (edifici, muri, alberi, superfici)
   1) GSHAPE  forme dei quartieri: maschere dentro il riquadro della zona (rettangolo, L, T, U, croce, cerchio, mezzaluna, smussi a 45°, ottagono…)
   2) GFORM   forme dei recinti: corpo principale più ali che sporgono (basi, industrie, centrali…)
   3) GBLD    edifici composti: più sagome unite in un solo complesso (torre su basamento, rotonda, corte, pettine…)
   4) GSCHEME schemi: come si dispongono più edifici in un lotto (file, corti, spirali, raggi, sottodivisioni, quasi casuali…)
   5) GFILL   riempimenti di un lotto di città (piazza, parco, formazione, fabbrica, caserma recintata, edificio composto…)
   6) GSUB    suddivisioni di una zona in lotti e strade (griglia, raggiera, via lineare, sottodivisione irregolare, sparsa, celle di recinto)
   7) GZONE   tipi di zona: carattere, forme, suddivisioni, riempimenti, schemi, colori, muri, quote
   8) GSMALL  piccoli siti (satelliti e riempitivi lungo le strade)
   9) GDIST   tipi di distretto per codice k (quelli che leggono missioni, civili, veicoli e sfondo: g c i k y n a t p f v q s)
  10) GSLT GSLD GDECK  arredo: temi dei piazzali, arredi sparsi, kit di decorazione per zona / distretto / piccolo sito (li usa AGgen.js)
  11) GFEAT   paesaggio dei temi: crateri, massi enormi, frane, poltiglia, geyser, barriere coralline, sorgenti di bolle, pannelli solari, escavatori
  12) GLVOID  vuoto attorno alle costruzioni (stazione orbitale: il piano calpestabile è ciò che è costruito)
  13) FILL    celle dei recinti (caserma, fabbrica, magazzino, centrale, radar, pista…) con miniSite
  14) GSITE   distretti speciali: porto, fattoria, villa, cava, arena
   Fra le sezioni 3 e 4: schemi di base PATS e mezzo isolato triangolare (triBlock); prima della 7: stili di griglia (GST) e tinte (TONES);
   dopo la 12: attrezzi del paesaggio e del vuoto (crateri, macchie, canyon, piattaforme orbitali).
   Coordinate locali di zona e lotto: u lungo l'asse, v di traverso; T(u,v) porta nel mondo.
   Si appoggiano al kit di piazzamento e alle strade della base (AGmap.js: mapKit, PLAN.runs, PLAN.road, platMake). */

// ===== attrezzi comuni dei cataloghi =====
const gSide=c=>c.R()<.5?1:-1;
// contorno della forma di una zona (n+1 punti nel mondo, chiuso), spostato in fuori di off px: per gli anelli di strada attorno a forme curve
const gOutline=(Z,n,off)=>{const pts=[];for(let i=0;i<=n;i++){const t=i/n*TAU,c=Math.cos(t)*Z.W/2,s=Math.sin(t)*Z.H/2;let lo=0,hi=1.2;
  for(let k=0;k<14;k++){const md=(lo+hi)/2;if(md<=1.001&&Z.in(c*md,s*md))lo=md;else hi=md}
  const d=Math.hypot(c,s)||1,r=d*lo+off;pts.push(Z.T(c/d*r,s/d*r))}return pts};
const gW=(c,o)=>{let t=0;for(const k in o)t+=o[k];let x=c.R()*t;for(const k in o){x-=o[k];if(x<0)return k}return Object.keys(o)[0]};   // scelta pesata: {nome: peso}

// ====================================================================================================
// 1) FORME DEI QUARTIERI — maschere dentro il riquadro W×H (centro 0,0). min = isolati minimi per lato perché la forma si legga
//    mk(c,W,H) → {in(u,v): il punto è dentro · cut: smussi a 45° [[angolo, frazione del lato]] (angoli: 0 alto-sx, 1 alto-dx, 2 basso-dx, 3 basso-sx)
//    · force(u,v): riempimento obbligato del lotto in quel punto (es. corte centrale a parco)}
// ====================================================================================================
const GSHAPE={
 rect:{min:2,mk:()=>({in:()=>true})},
 chamfer:{min:3,mk:c=>({in:()=>true,cut:c.shuf([0,1,2,3]).slice(0,c.R()<.35?2:1).map(k=>[k,c.rr(.4,.7)])})},          // uno o due angoli tagliati a 45°
 oct:{min:4,mk:()=>({in:()=>true,cut:[0,1,2,3].map(k=>[k,.5])})},                                                           // quattro angoli tagliati: ottagono
 L:{min:3,mk:(c,W,H)=>{const su=gSide(c),sv=gSide(c),fu=c.rr(.38,.55),fv=c.rr(.38,.55);return{in:(u,v)=>!(u*su>W/2-W*fu&&v*sv>H/2-H*fv)}}},
 T:{min:3,mk:(c,W,H)=>{const sv=gSide(c),fu=c.rr(.25,.36),fv=c.rr(.4,.56);return{in:(u,v)=>!(Math.abs(u)>W/2-W*fu&&v*sv>H/2-H*fv)}}},
 U:{min:3,mk:(c,W,H)=>{const sv=gSide(c),fu=c.rr(.16,.3),fv=c.rr(.35,.5);return{in:(u,v)=>!(Math.abs(u)<W*fu&&v*sv>H/2-H*fv)}}},
 cross:{min:3,mk:(c,W,H)=>{const fu=c.rr(.22,.32),fv=c.rr(.22,.32);return{in:(u,v)=>!(Math.abs(u)>W/2-W*fu&&Math.abs(v)>H/2-H*fv)}}},
 circle:{min:4,mk:(c,W,H)=>({in:(u,v)=>(u/(W/2))**2+(v/(H/2))**2<=1.05})},
 semi:{min:3,mk:(c,W,H)=>{const sv=gSide(c);return{in:(u,v)=>(u/(W/2))**2+((v*sv-H/2)/H)**2<=1.05}}},                    // mezzaluna: il lato dritto su un fianco
 steps:{min:3,mk:(c,W,H)=>{const su=gSide(c),sv=gSide(c),n=c.ri(3,4);return{in:(u,v)=>Math.floor((u*su/W+.5)*n)+Math.floor((v*sv/H+.5)*n)<=n}}},   // angolo a gradini
 court:{min:3,mk:(c,W,H)=>{const f=c.R()<.6?'park':'plaza';return{in:()=>true,force:(u,v)=>Math.abs(u)<W*.17&&Math.abs(v)<H*.17?f:null}}},   // corte centrale: parco o piazza
 zig:{min:3,mk:(c,W,H)=>{const fu=c.rr(.3,.45),fv=c.rr(.3,.45),s=gSide(c);return{in:(u,v)=>!((u>W/2-W*fu&&v*s>H/2-H*fv)||(u<-W/2+W*fu&&v*s<-H/2+H*fv))}}},   // due angoli opposti tolti: a S
 hourglass:{min:3,mk:(c,W,H)=>{const fu=c.rr(.14,.24),fv=c.rr(.22,.34);return{in:(u,v)=>!(Math.abs(u)<W*fu&&Math.abs(v)>H/2-H*fv)}}},   // strozzata al centro sui due lati lunghi
 diamond:{min:4,mk:(c,W,H)=>({in:(u,v)=>Math.abs(u)/(W/2)+Math.abs(v)/(H/2)<=1.2})},                                                  // rombo (bordi a gradini)
 quarter:{min:3,mk:(c,W,H)=>{const su=gSide(c),sv=gSide(c);return{in:(u,v)=>((u*su+W/2)/W)**2+((v*sv+H/2)/H)**2<=1.04}}},         // quarto di cerchio: due lati dritti e una curva
 fork:{min:4,mk:(c,W,H)=>{const sv=gSide(c),fu=c.rr(.1,.15),fv=c.rr(.3,.45);return{in:(u,v)=>!(v*sv>H/2-H*fv&&(Math.abs(u-W*.25)<W*fu||Math.abs(u+W*.25)<W*fu))}}}};   // a E: due cortili aperti su un lato

// ====================================================================================================
// 2) FORME DEI RECINTI — corpo principale w×h centrato in 0,0 più corpi che sporgono dai lati (ognuno rientra di 30 px nel corpo: lì il muro si apre)
//    mk(c,w,h,sc,an) → parti [{u,v,w,h,sd}] (la prima è il corpo principale · sd = lato da cui sporge: 0 sopra, 1 sotto, 2 sinistra, 3 destra)
// ====================================================================================================
function gPartAdd(parts,B,sd,len,dp,off){const hor=sd<2,sg=sd%2?1:-1,p=hor?{u:B.u+off,v:B.v+sg*(B.h/2+dp/2-15),w:len,h:dp+30,sd}:{u:B.u+sg*(B.w/2+dp/2-15),v:B.v+off,w:dp+30,h:len,sd};parts.push(p);return p}
const gFormKit=(c,w,h)=>{const parts=[{u:0,v:0,w,h}],sides=c.shuf([0,1,2,3]),L=sd=>sd<2?w:h,end=(sd,len,f)=>(f<0?-1:1)*(L(sd)-len)/2;return{parts,sides,L,end,add:(B,sd,len,dp,off)=>gPartAdd(parts,B,sd,len,dp,off)}};
const GFORM={
 wings(c,w,h,sc,an){const F=gFormKit(c,w,h);for(let i=0,n=c.ri(an[0],an[1]);i<n;i++){const sd=F.sides[i],len=F.L(sd)*c.rr(.4,.75);F.add(F.parts[0],sd,len,c.rr(210,340)*sc,c.rr(-.5,.5)*(F.L(sd)-len))}return F.parts},   // ali qua e là
 L(c,w,h,sc){const F=gFormKit(c,w,h),sd=F.sides[0],len=F.L(sd)*c.rr(.42,.62);F.add(F.parts[0],sd,len,c.rr(300,460)*sc,F.end(sd,len,c.R()-.5));
  if(c.R()<.6){const s2=F.sides[1],l2=F.L(s2)*c.rr(.3,.5);F.add(F.parts[0],s2,l2,c.rr(180,260)*sc,c.rr(-.4,.4)*(F.L(s2)-l2))}return F.parts},
 step(c,w,h,sc){const F=gFormKit(c,w,h),sd=F.sides[0],f=c.R()-.5,len=F.L(sd)*c.rr(.5,.68),A2=F.add(F.parts[0],sd,len,c.rr(240,340)*sc,F.end(sd,len,f)),l3=len*c.rr(.55,.75);
  F.add(A2,sd,l3,c.rr(180,260)*sc,(f<0?-1:1)*(len-l3)/2);return F.parts},                                                   // gradoni: ogni corpo più piccolo, verso lo stesso estremo
 U(c,w,h,sc){const F=gFormKit(c,w,h),sd=F.sides[0],len=F.L(sd)*c.rr(.22,.3),dp=c.rr(260,400)*sc;F.add(F.parts[0],sd,len,dp,F.end(sd,len,-1));F.add(F.parts[0],sd,len*c.rr(.85,1.15),dp*c.rr(.7,1.1),F.end(sd,len,1));return F.parts},
 T(c,w,h,sc){const F=gFormKit(c,w,h),sd=F.sides[0],len=F.L(sd)*c.rr(.3,.45);F.add(F.parts[0],sd,len,c.rr(300,440)*sc,c.rr(-.15,.15)*F.L(sd));
  if(c.R()<.5){const o=sd^1,l2=F.L(o)*c.rr(.3,.5);F.add(F.parts[0],o,l2,c.rr(160,240)*sc,c.rr(-.4,.4)*(F.L(o)-l2))}return F.parts},
 comb(c,w,h,sc){const F=gFormKit(c,w,h),sd=F.sides[0],n=c.ri(3,4),len=F.L(sd)/(n*2-1);for(let i=0;i<n;i++)F.add(F.parts[0],sd,len,c.rr(200,320)*sc,-F.L(sd)/2+len/2+i*len*2);return F.parts},   // pettine: denti separati da cortili
 plus(c,w,h,sc){const F=gFormKit(c,w,h);for(const sd of F.sides.slice(0,c.ri(3,4))){const len=F.L(sd)*c.rr(.3,.42);F.add(F.parts[0],sd,len,c.rr(180,280)*sc,0)}return F.parts},   // ali centrate su 3-4 lati: croce
 z(c,w,h,sc){const F=gFormKit(c,w,h),sd=F.sides[0],len=F.L(sd)*c.rr(.4,.55),dp=c.rr(240,360)*sc;F.add(F.parts[0],sd,len,dp,F.end(sd,len,-1));F.add(F.parts[0],sd^1,len*c.rr(.85,1.1),dp*c.rr(.8,1.1),F.end(sd^1,len,1));return F.parts},   // ali su lati opposti, agli estremi opposti
 H(c,w,h,sc){const F=gFormKit(c,w,h),sd=F.sides[0],len=F.L(sd)*c.rr(.2,.28),dp=c.rr(220,320)*sc;for(const s of[sd,sd^1])for(const f of[-1,1])F.add(F.parts[0],s,len*c.rr(.9,1.1),dp*c.rr(.85,1.1),F.end(s,len,f));return F.parts},   // quattro ali agli angoli di due lati opposti: H
 double(c,w,h,sc){const F=gFormKit(c,w,h),sd=F.sides[0],len=F.L(sd)*c.rr(.7,.92);F.add(F.parts[0],sd,len,(sd<2?h:w)*c.rr(.5,.72),c.rr(-.1,.1)*F.L(sd));return F.parts},   // due corpi grandi affiancati
 arms(c,w,h,sc){const F=gFormKit(c,w,h);for(const sd of F.sides.slice(0,c.ri(2,4))){const len=F.L(sd)*c.rr(.17,.24);F.add(F.parts[0],sd,Math.max(150,len),c.rr(300,420)*sc,c.rr(-.3,.3)*F.L(sd))}return F.parts}};   // bracci lunghi e stretti

// ====================================================================================================
// 3) EDIFICI COMPOSTI — più sagome unite in un solo complesso dentro un lotto L×S (L lato lungo lungo a, S di traverso lungo b)
//    mk(c,L,S) → parti [{a,b,l,d,sh}] (l lungo a, d lungo b) · min = S minimo (px) · [] = non ci sta
// ====================================================================================================
const GBLD={
 hcore:{min:BLD_MIN*1.6,mk(c,L,S){const d0=clamp(S*c.rr(.34,.46),BLD_MIN,S),lw=Math.max(BLD_MIN,L*c.rr(.1,.16));return[{a:0,b:0,l:L-2*lw+8,d:d0},...[-1,1].map(sd=>({a:sd*(L/2-lw/2),b:0,l:lw,d:S*c.rr(.75,1)}))]}},   // corpo e due testate (a H)
 comb:{min:BLD_MIN*1.6,mk(c,L,S){const d0=clamp(S*c.rr(.34,.46),BLD_MIN,S),o=[{a:0,b:-S/2+d0/2,l:L,d:d0}],[n,tw,Pt]=strip(L,c.rr(70,100),5),tl=S*c.rr(.6,.9)-d0+6;if(tw>=BLD_MIN)for(let i=0;i<n;i++)o.push({a:Pt(i),b:-S/2+d0-3+tl/2,l:tw,d:tl});return o}},   // pettine
 podium:{min:BLD_MIN*1.8,mk(c,L,S){const o=[{a:0,b:S*.12,l:L,d:S*.7}],n=c.ri(1,3);for(let i=0;i<n;i++){const t=Math.min(S*c.rr(.5,.7),L/n*.7);o.push({a:-L/2+L/n*(i+.5),b:-S/2+t/2,l:t,d:t,sh:c.pick(['tower','oct','square','quad'])})}return o}},   // basamento con torri
 terraces:{min:BLD_MIN*2.4,mk(c,L,S){const o=[];let y=-S/2;for(const f of[.42,.32,.26]){const d=S*f;o.push({a:0,b:y+d/2,l:L*(1-(.42-f)*1.6),d:d+4});y+=d}return o}},   // a gradoni
 court:{min:BLD_MIN*2.4,mk(c,L,S){const d=clamp(S*c.rr(.24,.3),BLD_MIN,S*.4);return[{a:0,b:-S/2+d/2,l:L,d},{a:0,b:S/2-d/2,l:L,d},...[-1,1].map(sd=>({a:sd*(L/2-d/2),b:0,l:d,d:S-2*d+8}))]},tree:1},   // corte chiusa (con un albero dentro)
 spine:{min:BLD_MIN*2,mk(c,L,S){const sp=Math.max(BLD_MIN,S*.22),o=[{a:0,b:0,l:L,d:sp}],n=c.ri(2,4);for(let i=0;i<n;i++){const sd=i%2?1:-1,l=L/n*c.rr(.6,.8),d=(S-sp)/2*c.rr(.75,.95);o.push({a:-L/2+L/n*(i+.5),b:sd*(sp/2+d/2-3),l,d})}return o}},   // spina con blocchi alternati
 barTower:{min:180,mk(c,L,S){const ht=Math.min(S*.44,c.rr(120,170)),wt=Math.min(L*.6,c.rr(150,200)),z=Math.min(L*.6,wt*1.1);return[{a:0,b:S/2-ht/2-6,l:L-12,d:ht},{a:0,b:S/2-ht-8-Math.min(L,S)*.22,l:z,d:z,sh:c.pick(['square','oct','hex','circle','tower'])}]}},   // stecca con torre dietro
 ell3:{min:180,mk(c,L,S){const w1=L*.62,h1=S*.46,w2=L*.3;return[{a:-L/2+w1/2+3,b:-S/2+h1/2+3,l:w1,d:h1},{a:L/2-w2/2-3,b:0,l:w2,d:S*.9},{a:-L/2+w1/2+3,b:S/2-S*.22-3,l:w1,d:S*.4,sh:c.pick(['rect','fact','U'])}]}},   // tre corpi a C
 triple:{min:180,mk(c,L,S){const wb=(L-12)/3;return[-1,0,1].map(q=>({a:q*(wb+2),b:0,l:wb,d:S-14,sh:q==0?c.pick(['rect','H']):'rect'}))}},   // tre stecche affiancate
 rotunda:{min:150,mk(c,L,S){const r=Math.min(S*.9,L*.42),bl=L-r*.62;return[{a:-L/2+bl/2,b:0,l:bl,d:Math.max(BLD_MIN,S*c.rr(.45,.6))},{a:L/2-r/2,b:0,l:r,d:r,sh:c.pick(['circle','oct'])}]}},   // salone con rotonda in testa
 hub:{min:200,mk(c,L,S){const z=Math.min(S,L)*c.rr(.42,.5),aw=Math.max(BLD_MIN,z*.5),o=[{a:0,b:0,l:z,d:z,sh:c.pick(['oct','circle','hex'])}];
  const la=(L-z)/2+12,lb=(S-z)/2+12;if(la>=BLD_MIN*.8)for(const sd of[-1,1])o.push({a:sd*(z/2+la/2-12),b:0,l:la,d:aw});if(lb>=BLD_MIN*.8)for(const sd of[-1,1])o.push({a:0,b:sd*(z/2+lb/2-12),l:aw,d:lb});return o}},   // fulcro con bracci
 saw:{min:130,mk(c,L,S){const n=clamp(Math.floor(L/c.rr(80,110)),3,6),w=L/n;return Array.from({length:n},(_,i)=>({a:-L/2+w*(i+.5),b:0,l:w+2,d:S*c.rr(.75,.95),sh:'fact'}))}},   // capannoni a shed uniti
 twinT:{min:140,mk(c,L,S){const t=Math.min(S*.9,L*.36),l=L-2*t+8,sh=c.pick(['tower','square','oct','quad']);return l<BLD_MIN?[]:[{a:-L/2+t/2,b:0,l:t,d:t,sh},{a:L/2-t/2,b:0,l:t,d:t,sh},{a:0,b:0,l,d:Math.max(BLD_MIN,t*.42)}]}},   // due torri unite da un corpo basso
 stairs:{min:170,mk(c,L,S){const n=c.ri(3,4),z=Math.min(S*.6,L/n*1.25),o=[];for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;o.push({a:-L/2+z/2+(L-z)*t,b:-S/2+z/2+(S-z)*t,l:z,d:z,sh:i%2?'square':'rect'})}return o}},   // blocchi a scala in diagonale
 fork:{min:BLD_MIN*2,mk(c,L,S){const d0=Math.max(BLD_MIN,S*c.rr(.3,.38)),tw=Math.max(BLD_MIN,L*c.rr(.14,.2)),tl=S-d0+4,o=[{a:0,b:-S/2+d0/2,l:L,d:d0}];for(let i=0;i<3;i++)o.push({a:-L/2+tw/2+(L-tw)*i/2,b:-S/2+d0-2+tl/2,l:tw,d:tl});return L-3*tw<2*AL?[]:o}},   // a E: corpo e tre denti
 crossbar:{min:150,mk(c,L,S){const d1=Math.max(BLD_MIN,S*c.rr(.3,.4)),d2=Math.max(BLD_MIN,L*c.rr(.16,.24));return[{a:0,b:c.rr(-.15,.15)*S,l:L,d:d1},{a:c.rr(-.25,.25)*L,b:0,l:d2,d:S}]}},   // due stecche incrociate
 uTower:{min:200,mk(c,L,S){const d=Math.max(BLD_MIN,S*c.rr(.24,.3)),o=[{a:0,b:S/2-d/2,l:L,d},{a:-L/2+d/2,b:-d/2+2,l:d,d:S-d+4},{a:L/2-d/2,b:-d/2+2,l:d,d:S-d+4}],z=Math.min(L-2*d-2*AL,S-d-AL)*.8;
  if(z>=BLD_MIN)o.push({a:0,b:S/2-d-z/2+2,l:z,d:z,sh:c.pick(['circle','oct','tower'])});return o}},   // a U con una torre nella corte, attaccata al corpo
 chain:{min:120,mk(c,L,S){const n=c.ri(3,5),z=Math.min(S*.85,L/n*1.15),o=[],off=Math.min((S-z)/2,z*.35);for(let i=0;i<n;i++)o.push({a:-L/2+z/2+(L-z)*i/(n-1),b:(i%2?1:-1)*off*c.rr(.4,1),l:z,d:z,sh:i%2?'oct':'square'});return o}}};   // padiglioni concatenati a zig-zag

// ====================================================================================================
// 3b) SCHEMI DI BASE (PATS: li riusa GSCHEME) e mezzo isolato triangolare (triBlock, griglie con le diagonali)
// ====================================================================================================
// mezzo isolato triangolare: un edificio a L lungo i due cateti (due corpi uniti nell'angolo retto, dentro l'ipotenusa) e un albero verso l'ipotenusa;
// se non c'è posto, un edificio solo nell'angolo retto
function triBlock(K,D,b,h,pals){const{R,rr,pick}=K,A=D.a,Lu=b.u1-b.u0,Lv=b.v1-b.v0,cu=h[1]=='r'?b.u1:b.u0,cv=h[0]=='u'?b.v0:b.v1,su=h[1]=='r'?-1:1,sv=h[0]=='u'?1:-1,
  P=(fu,fv)=>b.here(cu+su*Lu*fu-(b.u0+b.u1)/2,cv+sv*Lv*fv-(b.v0+b.v1)/2);
 if(Lu<150||Lv<150)return;
 const fu=clamp(Math.max(rr(.2,.28),(BLD_MIN+6)/Lv),0,.34),fv=clamp(Math.max(rr(.2,.28),(BLD_MIN+6)/Lu),0,.34),la=.9-fu,lb=.9-fv;   // spessori (frazioni del cateto): ogni spigolo resta entro .9 dell'ipotenusa
 const p1=P(la/2,fu/2),p2=P(fv/2,(fu+lb)/2);
 if(!K.addGroup([{x:p1[0],y:p1[1],w:la*Lu,h:fu*Lv,a:A,sh:'rect'},{x:p2[0],y:p2[1],w:fv*Lu,h:(lb-fu)*Lv+4,a:A,sh:'rect'}],{tight:true,pal:pick(pals),fz:1,riv:D.riv,gap:6,noSlab:1})){
  const p0=P(.25,.25);K.fitB(p0[0],p0[1],Lu*.46,Lv*.46,A,A,pick(['rect','L','rect','fact','cross','square']),'house',pals,1,D.riv)}
 const t=P(.45,.42);K.tree(t[0],t[1],rr(12,16))}
// Un pattern dispone edifici in un'area w×h centrata in (0,0) e restituisce le parti {u,v,w,h,a,sh} (a e sh facoltativi). Le parti che si toccano formano un unico complesso.
// Per aggiungerne uno basta una funzione qui e il suo nome nelle liste di PAT_BY.
const M0=BLD_MIN+4,AL=ALLEY;   // lato minimo usato dai pattern (un filo sopra BLD_MIN) · vicolo fra due edifici separati della stessa formazione
// n edifici larghi circa t lungo un lato w, separati da vicoli AL: [n, larghezza vera, posizione (centro) del k-esimo]
const strip=(w,t,mx)=>{const n=clamp(Math.floor((w+AL)/(t+AL)),1,mx||6),b=(w-(n-1)*AL)/n;return[n,b,k=>-w/2+b/2+k*(b+AL)]};
const PATS={
 row:(K,w,h)=>{const{rr}=K,d=Math.min(h,rr(90,150)),[n,b,P]=strip(w,rr(100,170));if(d<M0||b<M0)return[];return Array.from({length:n},(_,i)=>({u:P(i),v:0,w:b,h:d}))},   // in fila
 rows2:(K,w,h)=>{const{rr}=K,d=Math.min((h-AL)/2,rr(80,130)),[n,b,P]=strip(w,rr(100,150),5),o=[];if(d<M0||b<M0)return o;
  for(let i=0;i<n;i++)for(const sd of[-1,1])o.push({u:P(i),v:sd*(h/2-d/2),w:b,h:d,a:sd>0?0:Math.PI});return o},                                                         // due file affacciate
 arc:(K,w,h)=>{const{rr}=K,sz=rr(M0+10,110),rx=w/2-sz/2,ry=h-sz,o=[];if(ry<sz*.6||rx<sz)return o;const n=clamp(Math.floor(Math.PI*(Math.min(rx,ry)-sz/2)/(sz+AL+10)),3,9);
  for(let i=0;i<n;i++){const t=Math.PI*(i+.5)/n;o.push({u:Math.cos(t)*rx,v:h/2-sz/2-Math.sin(t)*ry,w:sz,h:sz*rr(.85,1),a:t-Math.PI/2})}return o},                             // semicerchio
 L:(K,w,h)=>{const{rr}=K,d=Math.min(rr(90,130),w*.45,(h-AL)*.5),o=[];if(d<M0)return o;const[nx,bx,Px]=strip(w,rr(110,160),5),Lc=h-d-AL,[ny,by,Py]=strip(Lc,rr(110,160),4);if(bx<M0)return o;
  for(let i=0;i<nx;i++)o.push({u:Px(i),v:h/2-d/2,w:bx,h:d});if(by>=M0)for(let j=0;j<ny;j++)o.push({u:-w/2+d/2,v:-h/2+Lc/2+Py(j),w:d,h:by});return o},                      // a L
 T:(K,w,h)=>{const{rr}=K,d=Math.min(rr(90,130),h*.42,w*.4),Lc=h-d-AL,o=[];if(d<M0||Lc<M0)return o;const[nx,bx,Px]=strip(w,rr(110,160),5),[ny,by,Py]=strip(Lc,rr(110,150),4);if(bx<M0||by<M0)return o;
  for(let i=0;i<nx;i++)o.push({u:Px(i),v:-h/2+d/2,w:bx,h:d});for(let j=0;j<ny;j++)o.push({u:0,v:h/2-Lc/2+Py(j),w:d,h:by});return o},                                       // a T
 quinc:(K,w,h)=>{const{rr,pick}=K,m=Math.min(w,h),k=Math.max(M0,m*rr(.24,.3)),c=Math.min(m*rr(.3,.38),m-2*k-2*AL);if(c<M0)return[];const o=[{u:0,v:0,w:c,h:c,sh:pick(['oct','square','circle','cross','tower','hex'])}];
  for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])o.push({u:a*(w/2-k/2),v:b*(h/2-k/2),w:k,h:k});return o},                                                                  // uno al centro e quattro agli angoli
 court:(K,w,h)=>{const{R,rr}=K,d=Math.max(M0,Math.min(rr(72,110),w*.3,h*.3));if(h-2*d<AL||w-2*d<AL)return[];const o=[{u:0,v:-h/2+d/2,w,h:d},{u:-w/2+d/2,v:0,w:d,h:h-2*d+6}];
  if(R()<.65)o.push({u:0,v:h/2-d/2,w,h:d});o.push({u:w/2-d/2,v:0,w:d,h:h-2*d+6});return o},                                                                                  // corte (chiusa o a U): corpi uniti
 pinwheel:(K,w,h)=>{const{rr}=K,m=Math.min(w,h),d=Math.max(M0,m*rr(.26,.3)),l=m-d-AL,hm=m/2;if(l<d+10)return[];
  return[{u:-hm+l/2,v:-hm+d/2,w:l,h:d},{u:hm-d/2,v:-hm+l/2,w:d,h:l},{u:hm-l/2,v:hm-d/2,w:l,h:d},{u:-hm+d/2,v:hm-l/2,w:d,h:l}]},                                              // girandola (vicoli fra i bracci)
 stagger:(K,w,h)=>{const{rr}=K,[nx,bx,Px]=strip(w,rr(M0+8,115),5),[ny,by,Py]=strip(h,rr(M0+4,100),4),o=[];if(nx<2||ny<2||bx<M0||by<M0)return o;
  for(let j=0;j<ny;j++){const odd=j%2;for(let i=0;i<nx-odd;i++)o.push({u:Px(i)+(odd?(bx+AL)/2:0),v:Py(j),w:bx,h:by})}return o},                                          // a scacchiera sfalsata (come i mattoni)
 comb:(K,w,h)=>{const{rr}=K,d=Math.max(M0,Math.min(rr(80,110),h*.4)),[n,tw,P]=strip(w,rr(70,100),5),tl=h*rr(.6,.95)-d;if(tl<M0||n<2||tw<M0)return[];
  const o=[{u:0,v:-h/2+d/2,w,h:d}];for(let i=0;i<n;i++)o.push({u:P(i),v:-h/2+d-4+tl/2,w:tw,h:tl+4});return o},                                                            // pettine: denti uniti alla spina, vicoli fra i denti
 twin:(K,w,h)=>{const{pick}=K,t=Math.min(h*.9,w*.38),l=w-2*t+8,sh=pick(['tower','square','oct','quad']);if(t<M0||l<M0)return[];
  return[{u:-w/2+t/2,v:0,w:t,h:t,sh},{u:w/2-t/2,v:0,w:t,h:t,sh},{u:0,v:0,w:l,h:Math.max(M0,t*.42),sh:'rect'}]},                                                             // due torri e un ponte coperto (uniti)
 terrace:(K,w,h)=>{const{rr}=K,n=clamp(Math.floor(w/Math.max(rr(100,140),M0+4)),2,6),s=w/n,d=Math.min(h*.55,rr(90,130)),o=[];if(d<M0||s<M0)return o;
  for(let i=0;i<n;i++)o.push({u:-w/2+s*(i+.5),v:-h/2+d/2+(h-d)*i/(n-1),w:s+2,h:d});return o},                                                                              // a gradini (uniti)
 ring:(K,w,h)=>{const{rr,pick}=K,m=Math.min(w,h),sz=clamp(m*.22,M0+2,110),r=m/2-sz/2,c=Math.min(m*.3,2*(r-sz/2-AL)),o=[];if(r<sz*1.4||c<M0)return o;
  const n=clamp(Math.floor(TAU*(r-sz/2)/(sz*.9+AL)),4,10);o.push({u:0,v:0,w:c,h:c,sh:pick(['circle','oct','hex'])});
  for(let i=0;i<n;i++){const t=i/n*TAU;o.push({u:Math.cos(t)*r,v:Math.sin(t)*r,w:sz,h:sz*rr(.85,1),a:t+Math.PI/2})}return o},                                             // corona attorno a un edificio tondo
 cross:(K,w,h)=>{const{rr}=K,m=Math.min(w,h),d=Math.max(M0,m*rr(.22,.28)),pz=Math.max(m*rr(.13,.18),d/2+AL*.75),l=m/2-pz;if(l<M0)return[];
  return[{u:0,v:-pz-l/2,w:d,h:l},{u:0,v:pz+l/2,w:d,h:l},{u:-pz-l/2,v:0,w:l,h:d},{u:pz+l/2,v:0,w:l,h:d}]},                                                                  // quattro bracci attorno a una piazzetta
 fan:(K,w,h)=>{const{rr}=K,R0=h*rr(.9,1.2),cy=h/2+R0*.25,sp=Math.min(1.1,w/R0),r=R0*.8,bw=Math.min(h*.55,140),ri=r-bw/2,n=clamp(Math.floor(ri*sp/(M0+AL)),3,7),bt=Math.min(120,ri*sp/n-AL),o=[];
  if(bw<M0||bt<M0)return o;for(let i=0;i<n;i++){const t=-Math.PI/2+(i-(n-1)/2)*sp/n;o.push({u:Math.cos(t)*r,v:cy+Math.sin(t)*r,w:bw,h:bt,a:t})}return o},                // a ventaglio verso un fuoco
 grid2:(K,w,h)=>{const nx=w>h*1.4?3:2,bx=(w-(nx-1)*AL)/nx,by=(h-AL)/2,o=[];if(bx<M0||by<M0)return o;
  for(let j=0;j<2;j++)for(let i=0;i<nx;i++)o.push({u:-w/2+bx/2+i*(bx+AL),v:-h/2+by/2+j*(by+AL),w:bx,h:by});return o},                                                      // griglia regolare di edifici uguali
 bar:(K,w,h)=>{const{rr,pick}=K,L=w*rr(.75,.9),d=Math.min(h*.55,rr(100,150)),a=Math.min(h-d-14,rr(80,120)),aw=Math.min(L*.35,rr(90,130));if(d<M0||L<M0)return[];
  const o=[{u:0,v:-h/2+d/2,w:L,h:d,sh:pick(['rect','fact','H'])}];if(a>=M0&&aw>=M0)o.push({u:rr(-.3,.3)*L,v:-h/2+d-4+a/2,w:aw,h:a+4,sh:'rect'});return o}};   // stecca, a volte con un'ala (unita)
// quali pattern per ogni stile di quartiere (res = quartieri residenziali a griglia normale)
const PAT_BY={dense:['row','rows2','L','T','stagger','terrace','court','comb','grid2'],std:['rows2','L','T','quinc','court','pinwheel','stagger','arc','comb','twin','grid2','bar'],
 big:['court','comb','twin','ring','cross','pinwheel','quinc','fan','arc','bar','T','grid2'],long:['row','rows2','terrace','comb','stagger','bar','L'],res:['arc','quinc','rows2','L','pinwheel','ring','stagger','T','fan','court','cross']};
const PAT_SH={dense:['rect','rect','square','L'],big:['rect','fact','U','H','rect'],long:['rect','rect','L'],std:['rect','square','L','rect','oct']};

// ====================================================================================================
// 4) SCHEMI — come si dispongono più edifici in un lotto w×h centrato in (0,0). (K,w,h) → parti [{u,v,w,h,a?,sh?}]
//    Le parti che si toccano diventano un unico complesso; quelle separate devono lasciare almeno un vicolo AL. [] = lo schema non ci sta.
//    I primi sono gli schemi di base (PATS, sezione 3b); gli altri si aggiungono qui.
// ====================================================================================================
const GSCHEME=Object.assign({},PATS,{
 // ---- geometrici ----
 checker:(K,w,h)=>{const{rr}=K,[nx,bx,Px]=strip(w,rr(M0+6,110),5),[ny,by,Py]=strip(h,rr(M0+6,110),4),o=[];if(nx<2||ny<2||bx<M0||by<M0)return o;
  const par=K.R()<.5?0:1;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if((i+j)%2===par)o.push({u:Px(i),v:Py(j),w:bx,h:by});return o},   // a scacchiera (i vuoti diventano cortili)
 radial:(K,w,h)=>{const{rr,ri,pick}=K,m=Math.min(w,h),c=m*rr(.28,.34),n=ri(4,7),ri0=c/2+AL+6,L=m/2-ri0,o=[];if(L<M0||c<M0)return o;
  const bw=Math.min(rr(M0,90),2*ri0*Math.sin(Math.PI/n)-AL);if(bw<M0)return o;o.push({u:0,v:0,w:c,h:c,sh:pick(['circle','oct','hex'])});
  for(let i=0;i<n;i++){const t=i/n*TAU,d=ri0+L/2;o.push({u:Math.cos(t)*d*(w/m),v:Math.sin(t)*d*(h/m),w:L,h:bw,a:t})}return o},     // raggi attorno a un edificio centrale
 mirror:(K,w,h)=>{const{rr,pick}=K,o=[],hw=w/2-AL/2;let v=-h/2;
  while(v<h/2-M0){const d=Math.min(h/2-v,rr(M0,130)),l=rr(M0,hw),u=-w/2+l/2+rr(0,hw-l);if(d>=M0&&l>=M0){const sh=pick(['rect','rect','L','square']);o.push({u,v:v+d/2,w:l,h:d,sh},{u:-u,v:v+d/2,w:l,h:d,sh,a:Math.PI})}v+=d+AL}return o},   // composizione casuale specchiata (simmetria)
 diamond:(K,w,h)=>{const{rr}=K,m=Math.min(w,h),s=Math.min(rr(M0,110),(m*.7)/2.4),r=m/2-s*.75,o=[];if(s<M0||r<s+AL*.75)return o;
  for(let i=0;i<4;i++){const t=i*Math.PI/2;o.push({u:Math.cos(t)*r,v:Math.sin(t)*r,w:s,h:s,a:Math.PI/4})}return o},           // quattro padiglioni ruotati di 45°
 spiral:(K,w,h)=>{const{rr}=K,o=[],m=Math.min(w,h)/2,s0=Math.min(rr(M0+10,100),m*.5);let t=rr(0,TAU),r=m-s0*.6,s=s0;
  for(let k=0;k<14&&r>s*.45&&s>=M0;k++){const p={u:Math.cos(t)*r*(w/2)/m,v:Math.sin(t)*r*(h/2)/m,w:s,h:s*rr(.8,1),a:t+Math.PI/2};
   if(o.every(q=>Math.hypot(q.u-p.u,q.v-p.v)>(Math.max(q.w,q.h)+Math.max(p.w,p.h))/2*1.12+AL))o.push(p);t+=(s+AL+14)/Math.max(r,1);r-=s*.055;s*=.97}return o},   // spirale che si stringe
 herring:(K,w,h)=>{const{rr}=K,th=Math.PI/5,d=Math.min((h-AL)/2,rr(80,110)),l=d*rr(1.2,1.5),st=(d*.8+AL)/Math.sin(th)+4,n=clamp(Math.floor((w-l*.8)/st)+1,1,6),o=[];if(d<M0||d*.8<BLD_MIN)return o;
  for(let i=0;i<n;i++)for(const sd of[-1,1]){const u=-((n-1)*st)/2+i*st,a=sd*th;o.push({u,v:sd*(h/2-d/2-8),w:l,h:d*.8,a})}return o},   // a spina di pesce
 // ---- quasi casuali ----
 subdiv:(K,w,h)=>{const{R,rr}=K,o=[];const sp=(u0,v0,u1,v1,dp)=>{const W=u1-u0,H=v1-v0;   // sottodivisione: tagli successivi con vicoli, alcuni pezzi restano cortile
   if((W<220&&H<220)||dp>3){if(W>=M0&&H>=M0&&R()<.88)o.push({u:(u0+u1)/2,v:(v0+v1)/2,w:W,h:H});return}
   if(W>=H){const c=u0+W*rr(.35,.65);sp(u0,v0,c-AL/2,v1,dp+1);sp(c+AL/2,v0,u1,v1,dp+1)}else{const c=v0+H*rr(.35,.65);sp(u0,v0,u1,c-AL/2,dp+1);sp(u0,c+AL/2,u1,v1,dp+1)}};
  sp(-w/2,-h/2,w/2,h/2,0);return o},
 poisson:(K,w,h)=>{const{rr,pick}=K,o=[];for(let t=0;t<120&&o.length<9;t++){const bw=rr(M0,Math.min(130,w*.45)),bh=rr(M0,Math.min(120,h*.45)),u=rr(-w/2+bw/2,w/2-bw/2),v=rr(-h/2+bh/2,h/2-bh/2);
   if(o.every(q=>Math.abs(q.u-u)>(q.w+bw)/2+AL||Math.abs(q.v-v)>(q.h+bh)/2+AL))o.push({u,v,w:bw,h:bh,sh:pick(['rect','square','L','rect'])})}return o.length>=2?o:[]},   // sparsi, mai a contatto
 clusters:(K,w,h)=>{const{rr,ri}=K,o=[],n=ri(2,3);for(let k=0,t=0;k<n&&t<40;t++){const cw=rr(150,Math.min(260,w*.6)),ch=rr(130,Math.min(220,h*.6)),cu=rr(-w/2+cw/2,w/2-cw/2),cv=rr(-h/2+ch/2,h/2-ch/2);
   if(cw<2*M0||ch<M0||o.some(q=>Math.abs(q.cu-cu)<(q.cw+cw)/2+AL&&Math.abs(q.cv-cv)<(q.ch+ch)/2+AL))continue;k++;const a=rr(.45,.6)*cw;
   o.push({u:cu-cw/2+a/2,v:cv,w:a,h:ch,cu,cv,cw,ch},{u:cu+a/2+2,v:cv+rr(-.2,.2)*ch,w:cw-a+2,h:ch*rr(.55,.8),cu,cv,cw,ch})}return o},   // grumi di due corpi uniti
 snake:(K,w,h)=>{const{rr}=K,s=rr(M0+6,96),o=[];let u=-w/2+s/2,v=rr(-h/2+s/2,h/2-s/2),dv=K.R()<.5?1:-1;
  while(u<w/2-s/2&&o.length<12){o.push({u,v,w:s+4,h:s*rr(.8,1)});if(K.R()<.4){const nv=v+dv*(s-2);if(Math.abs(nv)<h/2-s/2){v=nv;continue}dv=-dv}u+=s-2}return o.length>=3?o:[]},   // filamento: blocchi uniti che serpeggiano
 bricks:(K,w,h)=>{const{rr}=K,[ny,by,Py]=strip(h,rr(M0+6,100),4),b=rr(110,150),o=[];if(by<M0||b>w)return o;   // file sfalsate a mattoni
  for(let j=0;j<ny;j++){const off=j%2?(b+AL)/2:0;for(let u=-w/2+b/2+off;u<=w/2-b/2+.5;u+=b+AL)o.push({u,v:Py(j),w:b,h:by})}return o.length>=3?o:[]},
 diag:(K,w,h)=>{const{rr}=K,s=rr(M0+6,100),n=clamp(Math.floor((Math.max(w,h)-s)/(s+AL))+1,2,6),su=n>1?(w-s)/(n-1):0,sv=n>1?(h-s)/(n-1):0,o=[];if(s>Math.min(w,h)||Math.max(su,sv)<s+AL)return o;   // in diagonale
  const f=K.R()<.5?1:-1;for(let i=0;i<n;i++)o.push({u:-w/2+s/2+su*i,v:f*(-h/2+s/2+sv*i),w:s,h:s});return o},
 pods:(K,w,h)=>{const{rr,pick}=K,m=Math.min(w,h),c=m*rr(.28,.34),s=rr(M0,84),R=c/2+AL+s/2,n=clamp(Math.floor(TAU*R/(s+AL)),3,8),o=[];if(c<M0||R+s/2>m/2)return o;   // capsule attorno a un nucleo
  o.push({u:0,v:0,w:c,h:c,sh:pick(['oct','square','hex'])});for(let i=0;i<n;i++){const t=i/n*TAU;o.push({u:Math.cos(t)*R,v:Math.sin(t)*R,w:s,h:s,sh:'circle'})}return o},
 twinCourt:(K,w,h)=>{const hw=(w-AL)/2,o=[];if(hw<220)return o;for(const sd of[-1,1])for(const p of PATS.court(K,hw,h))o.push(Object.assign({},p,{u:p.u+sd*(hw/2+AL/2)}));return o},   // due corti affiancate
 comb2:(K,w,h)=>{const{rr}=K,d=Math.max(M0,Math.min(rr(70,100),h*.3)),[n,tw,P]=strip(w,rr(70,100),5),tl=(h-d)/2*rr(.6,.9),o=[{u:0,v:0,w,h:d}];if(tw<M0||tl<M0||n<2)return[];   // spina con denti sui due lati
  for(let i=0;i<n;i++)for(const sd of[-1,1])o.push({u:P(i),v:sd*(d/2-3+tl/2),w:tw,h:tl+6});return o},
 stagger2:(K,w,h)=>{const{rr}=K,d=Math.min(h*.45,rr(M0+10,120)),[n,b,P]=strip(w,rr(110,160),5),o=[];if(b<M0||d<M0)return o;
  for(let i=0;i<n;i++){const sd=i%2?1:-1;o.push({u:P(i),v:sd*(h/2-d/2)*rr(.2,.9),w:b,h:d})}return o}});   // fila a zig-zag

// ====================================================================================================
// 5) RIEMPIMENTI DEI LOTTI DI CITTÀ — P = lotto {p centro, bw, bh, here(u,v), gate, cx (isolati uniti), ctr (centro della città)}
//    ok(Z,P): il riempimento si può usare · run(K,Z,P): costruisce, false = non riuscito (il motore prova il successivo)
// ====================================================================================================
const gCorners=(K,P,k,r0,r1)=>{for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=P.here(a*P.bw*k,c*P.bh*k);K.tree(q[0],q[1],K.rr(r0,r1))}};
const gBig=P=>Math.min(P.bw,P.bh)>=180;
const GFILL={
 center:{run(K,Z,P){K.m.flat.push({k:'circ',t:2,x:P.p[0],y:P.p[1],r:Math.min(P.bw,P.bh)*.46,pool:1});gCorners(K,P,.46,11,14);if(K.R()<.5)K.plazaRocks(P.p[0],P.p[1],Math.min(P.bw,P.bh)*.46,Z.a);return true}},   // piazza centrale con fontana
 park:{ok:(Z,P)=>P.bw>=90&&P.bh>=90,run(K,Z,P){const ps=K.ri(0,1e6);K.m.flat.push({k:'park',x:P.p[0],y:P.p[1],w:P.bw,h:P.bh,a:Z.a,s:ps});K.parkRocks(P.here,P.bw,P.bh,ps);
  for(let t=0,n=K.ri(6,12);t<n;t++){const q=P.here(K.rr(-.45,.45)*P.bw,K.rr(-.45,.45)*P.bh);K.tree(q[0],q[1],K.rr(11,17))}return true}},
 plaza:{ok:(Z,P)=>P.bw>=90&&P.bh>=90,run(K,Z,P){K.m.flat.push({k:'circ',t:2,x:P.p[0],y:P.p[1],r:Math.min(P.bw,P.bh)*.46});gCorners(K,P,.36,12,16);if(K.R()<.7)K.plazaRocks(P.p[0],P.p[1],Math.min(P.bw,P.bh)*.46,Z.a);return true}},   // piazza (mercato)
 lot:{ok:(Z,P)=>!P.ctr,run(K,Z,P){if(K.R()<.4)K.m.flat.push({k:'construction',x:P.p[0],y:P.p[1],w:P.bw-20,h:P.bh-20,a:Z.a});else K.m.flat.push({k:'lot',x:P.p[0],y:P.p[1],w:P.bw-8,h:P.bh-8,a:Z.a,s:K.ri(0,1e6),mil:Z.ch=='mil'?1:0});return true}},   // parcheggio o cantiere
 formation:{run:(K,Z,P)=>Math.max(P.bw,P.bh)>=2*M0+AL&&gFormation(K,P.p[0],P.p[1],P.bw-6,P.bh-6,Z.a,{pals:Z.tone,list:Z.type.schemes,shapes:Z.type.bsh,riv:Z.riv})},   // formazione di edifici secondo uno schema
 compose:{run(K,Z,P){return gCompose(K,Z,P,Z.type.blds)}},                                                                    // edificio composto
 factory:{ok:(Z,P)=>gBig(P),run(K,Z,P){const{rr,ri,pick}=K,bw=P.bw,bh=P.bh,A=Z.a,o=K.fitB(...P.here(-bw*.18,0),bw*.6,bh-10,A,A,pick(['fact','U','rect','fact']),'house',Z.tone,2,Z.riv);
  const k=ri(0,2);for(let i=0,n=ri(1,3);i<n;i++){const q=P.here(bw*.33,(i-(n-1)/2)*bh*.3),s2=Math.min(bw*.28,rr(58,86));
   if(k==0)K.addX(q[0],q[1],s2,s2,0,'tank',0,{gap:4,o:{v:ri(0,1)}});else if(k==1)K.addX(q[0],q[1],s2*.8,s2*.8,0,i?'stack':'tank',0,{gap:4,o:{v:0}});else K.addX(q[0],q[1],56*ri(1,2),24*ri(1,2),A+Math.PI/2,'cont',0,{gap:4})}
  return !!o}},                                                                                                                    // fabbrica con serbatoi, ciminiere o container
 barracks:{ok:(Z,P)=>gBig(P),run(K,Z,P){const bw=P.bw,bh=P.bh,A=Z.a;K.wallRect(P.p[0],P.p[1],A,bw+10,bh+10,14,[P.gate]);
  const o=K.fitB(...P.here(-bw*.14,0),bw*.56,bh*.7,A,A,K.pick(['H','U','fact','rect']),'house',Z.tone,2,Z.riv),q=P.here(bw*.3,0);
  K.m.flat.push({k:'lot',x:q[0],y:q[1],w:Math.min(120,bw*.3),h:bh*.7,a:A+Math.PI/2,s:K.ri(0,1e6),mil:1});return !!o}},          // isolato recintato: caserma e parcheggio dei mezzi
 twin:{ok:(Z,P)=>!P.ctr&&P.bw>=2*M0+AL+20&&P.bh>=150,run(K,Z,P){const w2=P.bw/2-AL/2;let n=0;
  for(const sd of[-1,1]){const q=P.here(sd*(P.bw/4),0);if(K.fitB(q[0],q[1],w2,Math.min(P.bh-4,K.rr(150,P.bh)),Z.a+(K.R()<.5?K.rr(-.5,.5):0),Z.a,K.pick(['rect','rect','L','U','fact']),'house',Z.tone,null,Z.riv))n++}return n>0}},   // due edifici affiancati
 garden:{ok:(Z,P)=>Math.min(P.bw,P.bh)>=240,run(K,Z,P){const ps=K.ri(0,1e6),iw=P.bw*.42,ih=P.bh*.42;K.m.flat.push({k:'park',x:P.p[0],y:P.p[1],w:iw,h:ih,a:Z.a,s:ps});
  const ok=gFormation(K,P.p[0],P.p[1],P.bw-6,P.bh-6,Z.a,{pals:Z.tone,list:['court','ring','quinc','cross'],shapes:Z.type.bsh,riv:Z.riv,keep:[0,0,iw/2+AL,ih/2+AL]});
  for(let i=0;i<4;i++){const q=P.here(K.rr(-.15,.15)*P.bw,K.rr(-.15,.15)*P.bh);K.tree(q[0],q[1],K.rr(11,16))}return ok}},             // edifici attorno a un giardino interno
 small:{run(K,Z,P){if(Math.min(P.bw,P.bh)>=BLD_MIN+4&&K.fitB(P.p[0],P.p[1],P.bw-6,P.bh-6,Z.a,Z.a,K.pick(['rect','rect','square','L']),'house',Z.tone,null,Z.riv))return true;   // lotto piccolo: un edificio solo o un ciuffo d'alberi
  for(let i=0,n=K.ri(1,3);i<n;i++){const q=P.here(K.rr(-.3,.3)*P.bw,K.rr(-.3,.3)*P.bh);K.tree(q[0],q[1],K.rr(10,15))}return true}},
 single:{run(K,Z,P){const{R,rr,pick}=K,bw=P.bw,bh=P.bh,A=Z.a,w=Math.min(bw,Math.max(120,rr(.7,.95)*bw)),h=Math.min(bh,Math.max(120,rr(.7,.95)*bh)),ba=A+(R()<.55?rr(-.55,.55):(R()<.15?1.5708:0));
  let o=K.fitB(P.p[0],P.p[1],w,h,ba,A,P.ctr||Z.ch=='com'?pick(['tower','quad','cross','fact','oct']):pick(Z.type.bsh2||BTOWN),'house',Z.tone,null,Z.riv);
  if(!o)o=K.fitB(P.p[0],P.p[1],w*.72,h*.72,ba,A,'rect','house',Z.tone,null,Z.riv);
  if(!o&&bw>=210&&bh>=210)for(const[sa,sb]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=P.here(sa*bw*.25,sb*bh*.25);if(K.fitB(q[0],q[1],bw/2-10,bh/2-10,A,A,'rect','house',Z.tone,null,Z.riv))o=true}   // il fiume taglia il lotto: un edificio per quarto
  if(o&&R()>.93&&bw>=230&&bh>=230)K.wallRect(P.p[0],P.p[1],A,bw+14,bh+14,12,[P.gate]);return !!o}}};                              // edificio singolo (ripiego di tutti)

// ====================================================================================================
// 6) SUDDIVISIONI — una zona diventa strade, lotti e superfici. (K,Z) → spinge le strade in K.ts, i lotti li costruisce in K.later; imposta Z.ends (capi delle vie verso l'esterno)
// ====================================================================================================
const GSUB={};
// GRIGLIA: vie e viali che seguono la maschera della forma; smussi a 45° con isolati triangolari, via diagonale interna, isolati uniti, rotatorie,
// terrazza dell'intero quartiere, file di edifici fuori dal perimetro. Opzioni della zona: Z.type.grid = {diag, merge, round, outer}
GSUB.grid=(K,Z)=>{const{R,rr,ri,pick,shuf,m}=K,T=Z.T,nx=Z.nx,ny=Z.ny,xs=[-Z.W/2],ys=[-Z.H/2],mu=nx>>1,mv=ny>>1,S=Z.site,O=Z.type.grid||{};Z.ends=[];
 for(let i=0;i<nx;i++)xs.push(xs[i]+Z.cw[i]);for(let j=0;j<ny;j++)ys.push(ys[j]+Z.chh[j]);
 const id=(i,j)=>j*nx+i,on=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&Z.mask[id(i,j)]===1,wU=[],wV=[],nk=(i,j)=>i*1000+j,
  CUT=new Array(nx*ny).fill(null),cut=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny?CUT[id(i,j)]:null,diags=[],DN=new Set();
 const g=Z.g;for(let i=0;i<=nx;i++)wU.push(i==mu?rr(g.wa[0],g.wa[1]):rr(g.ws[0],g.ws[1]));for(let j=0;j<=ny;j++)wV.push(j==mv?rr(g.wa[0],g.wa[1]):rr(g.ws[0],g.ws[1]));
 const isC=(i,j)=>Z.first&&i==Z.ci&&j==Z.cj;
 // 1) smussi a 45° chiesti dalla forma: k isolati per lato; con isolati piccoli (stili fitti) diventano gradini
 for(const[cr,f]of Z.cut||[]){const lim=Math.min(nx,ny);if(lim<3)continue;const k=clamp(Math.round(f*lim),2,Math.min(3,lim-1)),fi=cr==1||cr==2,fj=cr>=2,
   bI=ii=>fi?nx-1-ii:ii,bJ=jj=>fj?ny-1-jj:jj,nI=ii=>fi?nx-ii:ii,nJ=jj=>fj?ny-jj:jj,keep=['lr','ll','ul','ur'][cr],dg=fi!==fj?'d':'a';
  let ok=true;for(let ii=0;ii<k;ii++)for(let jj=0;jj<k-ii;jj++)if(!on(bI(ii),bJ(jj))||cut(bI(ii),bJ(jj))||isC(bI(ii),bJ(jj)))ok=false;if(!ok)continue;
  if(!Z.tri){for(let ii=0;ii<k;ii++)for(let jj=0;jj<k-ii;jj++)if(ii+jj<k-1)Z.mask[id(bI(ii),bJ(jj))]=0;continue}
  for(let ii=0;ii<k;ii++)for(let jj=0;jj<k-ii;jj++){const i=bI(ii),j=bJ(jj);if(ii+jj<k-1)Z.mask[id(i,j)]=0;else CUT[id(i,j)]={d:dg,keep}}
  diags.push(Array.from({length:k+1},(_,t)=>[nI(k-t),nJ(t)]))}
 // isolati uniti: toglie tutte le vie interne del rettangolo [i0..i1]×[j0..j1]; due unioni non condividono incroci del bordo
 const MH=new Set(),MV=new Set(),usedN=new Set(),mrg=new Map(),
  merge=(i0,j0,i1,j1)=>{if(i0<0||j0<0||i1>=nx||j1>=ny||i0==i1&&j0==j1)return null;
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)if(!on(i,j)||cut(i,j)||mrg.has(id(i,j))||isC(i,j))return null;
   const bn=[];for(let i=i0+1;i<=i1;i++)bn.push(nk(i,j0),nk(i,j1+1));for(let j=j0+1;j<=j1;j++)bn.push(nk(i0,j),nk(i1+1,j));if(bn.some(n=>usedN.has(n)))return null;
   for(const n of bn)usedN.add(n);
   for(let i=i0+1;i<=i1;i++)for(let j=j0;j<=j1;j++)MH.add(nk(i,j));for(let j=j0+1;j<=j1;j++)for(let i=i0;i<=i1;i++)MV.add(nk(i,j));
   const B={i0,j0,i1,j1};for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)mrg.set(id(i,j),B);return B};
 // 2) via diagonale interna: prende il posto delle vie di un blocco 2×2 o 3×3 (due grandi isolati triangolari)
 if(Z.tri&&nx>=2&&ny>=2&&R()<(O.diag||0))for(let t=0;t<16;t++){const k=ri(2,Math.min(3,nx,ny)),i0=ri(0,nx-k),j0=ri(0,ny-k);let W0=0,H0=0;for(let q=0;q<k;q++){W0+=Z.cw[i0+q];H0+=Z.chh[j0+q]}
  if(W0/H0<.7||W0/H0>1.45)continue;const B=merge(i0,j0,i0+k-1,j0+k-1);if(!B)continue;
  const dg=R()<.5?'d':'a',q={d:dg,keep:'both'};for(let i=i0;i<i0+k;i++)for(let j=j0;j<j0+k;j++)CUT[id(i,j)]=q;
  diags.push(dg=='d'?[[i0,j0],[i0+k,j0+k]]:[[i0,j0+k],[i0+k,j0]]);break}
 for(const dl of diags)for(const[i,j]of dl)DN.add(nk(i,j));
 // 3) isolati uniti (2×1, 3×1, 2×2): al posto della via un edificio composto
 if(R()<(O.merge||0))for(let t=0,nm=ri(1,3),dn=0;t<40&&dn<nm;t++){const sz=pick([[2,1],[1,2],[2,1],[1,2],[3,1],[1,3],[2,2]]);if(sz[0]>nx||sz[1]>ny)continue;
  const i0=ri(0,nx-sz[0]),j0=ri(0,ny-sz[1]),B=merge(i0,j0,i0+sz[0]-1,j0+sz[1]-1);if(B){B.cx=1;dn++}}
 const edge=(i,j,sd)=>{if(!on(i,j))return false;const q=cut(i,j);if(!q||q.keep=='both')return true;return sd=='t'?q.keep[0]=='u':sd=='b'?q.keep[0]=='l':sd=='l'?q.keep[1]=='l':q.keep[1]=='r'};
 const sV=(i,j)=>j>=0&&j<ny&&(edge(i-1,j,'r')||edge(i,j,'l'))&&!MH.has(nk(i,j)),sH=(i,j)=>i>=0&&i<nx&&(edge(i,j-1,'b')||edge(i,j,'t'))&&!MV.has(nk(i,j));
 // 4) rotatorie negli incroci interni a quattro vie
 const RB=new Map();
 if(R()<(O.round||0))for(let t=0,nr=ri(1,2);t<24&&RB.size<nr;t++){const i=ri(1,Math.max(1,nx-1)),j=ri(1,Math.max(1,ny-1));if(i>=nx||j>=ny||DN.has(nk(i,j))||RB.has(nk(i,j)))continue;
  if(!(sV(i,j-1)&&sV(i,j)&&sH(i-1,j)&&sH(i,j)))continue;if([...RB.keys()].some(q=>Math.abs((q/1000|0)-i)+Math.abs(q%1000-j)<2))continue;
  RB.set(nk(i,j),Math.max(wU[i],wV[j])/2+rr(46,64))}
 // 5) vie: tratti consecutivi; verso l'esterno si allungano di 45 px; alle rotatorie la via si interrompe sull'anello
 const W=q=>T(q[0],q[1]),emit=(nodes,keys,w,cls)=>{let cur=[];const flush=()=>{if(cur.length>=2){const pts=[];for(let k=0;k<cur.length-1;k++){const p=K.st(W(cur[k]),W(cur[k+1]),w,cls,1).pts;pts.push(...(k?p.slice(1):p))}PLAN.runs(K,pts,w,cls,1)}cur=[]};
  nodes.forEach((p,k)=>{const r=keys[k]!=null&&RB.get(keys[k]);if(r&&k>0&&k<nodes.length-1){const a=nodes[k-1],b=nodes[k+1],la=Math.hypot(p[0]-a[0],p[1]-a[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]);
   cur.push([p[0]-(p[0]-a[0])/la*r,p[1]-(p[1]-a[1])/la*r]);flush();cur.push([p[0]+(b[0]-p[0])/lb*r,p[1]+(b[1]-p[1])/lb*r])}else cur.push(p)});flush()};
 for(let i=0;i<=nx;i++){let j0=-1;for(let j=0;j<=ny;j++){const a=j<ny&&sV(i,j);if(a&&j0<0)j0=j;if(!a&&j0>=0){
   const e0=!(on(i-1,j0-1)||on(i,j0-1)),e1=!(on(i-1,j)||on(i,j)),nodes=[],keys=[];if(e0){nodes.push([xs[i],ys[j0]-45]);keys.push(null)}
   for(let q=j0;q<=j;q++){nodes.push([xs[i],ys[q]]);keys.push(nk(i,q))}if(e1){nodes.push([xs[i],ys[j]+45]);keys.push(null)}
   emit(nodes,keys,wU[i],i==mu?'av':'st');if(i==mu)Z.ends.push(W(nodes[0]),W(nodes[nodes.length-1]));j0=-1}}}
 for(let j=0;j<=ny;j++){let i0=-1;for(let i=0;i<=nx;i++){const a=i<nx&&sH(i,j);if(a&&i0<0)i0=i;if(!a&&i0>=0){
   const e0=!(on(i0-1,j-1)||on(i0-1,j)),e1=!(on(i,j-1)||on(i,j)),nodes=[],keys=[];if(e0){nodes.push([xs[i0]-45,ys[j]]);keys.push(null)}
   for(let q=i0;q<=i;q++){nodes.push([xs[q],ys[j]]);keys.push(nk(q,j))}if(e1){nodes.push([xs[i]+45,ys[j]]);keys.push(null)}
   emit(nodes,keys,wV[j],j==mv?'av':'st');if(j==mv)Z.ends.push(W(nodes[0]),W(nodes[nodes.length-1]));i0=-1}}}
 for(const dl of diags)emit(dl.map(([i,j])=>[xs[i],ys[j]]),dl.map(()=>null),rr(30,38),'st');
 for(const[key,r]of RB){const p=W([xs[key/1000|0],ys[key%1000]]),pts=[];for(let k=0;k<=28;k++){const t=k/28*TAU;pts.push([p[0]+Math.cos(t)*r,p[1]+Math.sin(t)*r])}
  PLAN.runs(K,pts,rr(26,32),'st',1);m.flat.push({k:'circ',t:2,x:p[0],y:p[1],r:r-17,pool:1})}
 if(!Z.ends.length)Z.ends.push(W([xs[0]-45,ys[mv]]),W([xs[nx]+45,ys[mv]]),W([xs[mu],ys[0]-45]),W([xs[mu],ys[ny]+45]));   // le unioni hanno tolto i viali centrali: capi sul perimetro
 for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){if(RB.has(nk(i,j)))continue;const n=(sV(i,j-1)?1:0)+(sV(i,j)?1:0)+(sH(i-1,j)?1:0)+(sH(i,j)?1:0);if(n<2)continue;const p=W([xs[i],ys[j]]);if(!wetCell(p[0],p[1]))m.junc.push({x:p[0],y:p[1],w:Math.max(wU[i],wV[j]),a:Z.a})}
 // 6) terrazza dell'intero quartiere: muri lungo le vie perimetrali (mai con gli smussi a 45°)
 let terr=null;
 if(nx*ny>=4&&R()<gLvl(K,Z)&&!CUT.some(q=>q&&q.keep!='both')){const iL=i=>wU[i]/2+PLAT_IN,iT=j=>wV[j]/2+PLAT_IN,rects=[],walls=[],bands=[];
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(!on(i,j))continue;rects.push([xs[i],ys[j],xs[i+1],ys[j+1]]);
   const L=!on(i-1,j),Rt=!on(i+1,j),Tp=!on(i,j-1),Bt=!on(i,j+1);
   if(Tp){const v=ys[j]+iT(j),a=xs[i]+(L?iL(i):on(i-1,j-1)?-iL(i):0),b=xs[i+1]+(Rt?-iL(i+1):on(i+1,j-1)?iL(i+1):0);walls.push([a,v,b,v,0,-1]);bands.push([xs[i]-iL(i),ys[j]-300,xs[i+1]+iL(i+1),v])}
   if(Bt){const v=ys[j+1]-iT(j+1),a=xs[i]+(L?iL(i):on(i-1,j+1)?-iL(i):0),b=xs[i+1]+(Rt?-iL(i+1):on(i+1,j+1)?iL(i+1):0);walls.push([a,v,b,v,0,1]);bands.push([xs[i]-iL(i),v,xs[i+1]+iL(i+1),ys[j+1]+300])}
   if(L){const u=xs[i]+iL(i),a=ys[j]+(Tp?iT(j):on(i-1,j-1)?-iT(j):0),b=ys[j+1]+(Bt?-iT(j+1):on(i-1,j+1)?iT(j+1):0);walls.push([u,a,u,b,-1,0]);bands.push([xs[i]-300,ys[j]-iT(j),u,ys[j+1]+iT(j+1)])}
   if(Rt){const u=xs[i+1]-iL(i+1),a=ys[j]+(Tp?iT(j):on(i+1,j-1)?-iT(j):0),b=ys[j+1]+(Bt?-iT(j+1):on(i+1,j+1)?iT(j+1):0);walls.push([u,a,u,b,1,0]);bands.push([u,ys[j]-iT(j),xs[i+1]+300,ys[j+1]+iT(j+1)])}}
  const inR=(r,u,v)=>u>r[0]&&u<r[2]&&v>r[1]&&v<r[3];
  terr=platMake(K,Z.x,Z.y,Z.a,rects,walls,(u,v)=>rects.some(r=>inR(r,u,v))&&!bands.some(r=>inR(r,u,v)),ri(1,3))}
 // 7) lotti (dopo le vie: gli edifici le evitano)
 K.later.push(()=>{const done=new Set(),sl=Z.type.slab;
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(!on(i,j)||done.has(id(i,j)))continue;const B=mrg.get(id(i,j))||{i0:i,j0:j,i1:i,j1:j};for(let a=B.i0;a<=B.i1;a++)for(let b=B.j0;b<=B.j1;b++)done.add(id(a,b));
   const u0=xs[B.i0]+wU[B.i0]/2+14,u1=xs[B.i1+1]-wU[B.i1+1]/2-14,v0=ys[B.j0]+wV[B.j0]/2+14,v1=ys[B.j1+1]-wV[B.j1+1]/2-14,q=cut(i,j);
   const P=gPlotRect(Z,u0,v0,u1,v1);P.cx=B.cx;P.ctr=isC(i,j);
   if(q){const halves=q.keep!='both'?[q.keep]:q.d=='d'?['ur','ll']:['ul','lr'];
    if(q.keep=='both')m.flat.push({k:'slab',t:sl,x:P.p[0],y:P.p[1],w:P.bw+36,h:P.bh+36,a:Z.a,dt:1,ch:Z.ch});
    else{const U0=u0-18,U1=u1+18,V0=v0-18,V1=v1+18,cs={ul:[U0,V0],ur:[U1,V0],lr:[U1,V1],ll:[U0,V1]},opp={ul:'lr',lr:'ul',ur:'ll',ll:'ur'}[q.keep];
     m.flat.push({k:'pslab',t:sl,ch:Z.ch,a:Z.a,pts:['ul','ur','lr','ll'].filter(k=>k!=opp).map(k=>T(cs[k][0],cs[k][1]))})}
    for(const h of halves)triBlock(K,Z,P,h,Z.tone);continue}
   P.lvlOk=!terr&&!B.cx;gPlot(K,Z,P,true)}
  // fuori dalla griglia: file di edifici sul lato esterno delle vie perimetrali, rivolte verso la via
  if(R()<(O.outer||0))for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(!on(i,j)||cut(i,j))continue;
   for(const sdI of[0,1,2,3]){const nb=sdI==0?on(i,j-1):sdI==1?on(i,j+1):sdI==2?on(i-1,j):on(i+1,j);if(nb||R()<.2)continue;
    const hor=sdI<2,L=hor?xs[i+1]-xs[i]:ys[j+1]-ys[j],rw=hor?wV[sdI==0?j:j+1]:wU[sdI==2?i:i+1],base=hor?ys[sdI==0?j:j+1]:xs[sdI==2?i:i+1],sg=sdI%2?1:-1,c0=hor?(xs[i]+xs[i+1])/2:(ys[j]+ys[j+1])/2,a0=Z.a+(hor?0:Math.PI/2);
    {const dep=rr(140,200),off=base+sg*(rw/2+14+dep/2),p=hor?T(c0,off):T(off,c0),sl2=L-rr(20,50);
     if(!wetCell(p[0],p[1])&&R()<.85&&gFormation(K,p[0],p[1],sl2,dep,a0,{pals:Z.tone,list:Z.type.schemesL||Z.type.schemes,shapes:Z.type.bsh,riv:Z.riv,slab:1})){K.stampR(p[0],p[1],sl2+24,dep+24,a0,8,ZTI.urban,BIO.urban,S.id);continue}}
    for(let u=-L/2+rr(4,30);u<L/2-70;){const bw=rr(110,190),dep=rr(100,175);if(u+bw>L/2+30)break;
     if(R()<.78){const al=c0+u+bw/2,off=base+sg*(rw/2+14+dep/2),p=hor?T(al,off):T(off,al),a=a0+(R()<.2?rr(-.3,.3):0);
      if(!wetCell(p[0],p[1])&&K.fitB(p[0],p[1],bw,dep,a,a0,pick(Z.type.bsh2||BTOWN),'house',Z.tone,1,Z.riv,1))K.stampR(p[0],p[1],bw+24,dep+24,a0,8,ZTI.urban,BIO.urban,S.id)}
     u+=bw+rr(AL,AL+30)}}}})};
// RAGGIERA: anello principale (tondo, ottagonale o esagonale, a volte doppio), anello interno attorno a una piazza o a un edificio centrale, raggi, anelli di edifici
GSUB.radial=(K,Z)=>{const{R,rr,ri,pick,m}=K,Rr=Z.Rr,riv=Z.riv,pals=Z.tone;Z.ends=[];
 const poly=(r,n,ph)=>{const pts=[];for(let i=0;i<=n;i++){const t=ph+i/n*TAU;pts.push([Z.x+Math.cos(t)*r,Z.y+Math.sin(t)*r])}return pts};
 const on=pick([36,36,8,6]),sq=R()<.4,r0=clamp(Rr*rr(.36,.44),112,160),rIn=sq?r0*.88:r0;
 PLAN.runs(K,poly(on<36?Rr/Math.cos(Math.PI/on):Rr,on,Z.a+(on<36?Math.PI/on:0)),44,'st',1);
 if(Z.two)PLAN.runs(K,poly(Rr+250,pick([36,36,8]),Z.a),34,'st',1);
 PLAN.runs(K,sq?poly(r0*1.245,4,Z.a+Math.PI/4):poly(r0,36,0),30,'st',1);
 const sp=Math.max(3,Math.min(ri(3,5),Math.floor(TAU*Rr/320))),ext=Rr+(Z.two?370:120),ph=Z.a+rr(-.2,.2);let full=0;
 for(let i=0;i<sp;i++){const t=ph+i/sp*TAU+rr(-.12,.12),st=full<2||R()<.7?rIn:Rr,e=[Z.x+Math.cos(t)*ext,Z.y+Math.sin(t)*ext];if(st==rIn)full++;
  Z.ends.push(e);PLAN.road(K,[Z.x+Math.cos(t)*st,Z.y+Math.sin(t)*st],e,i%2?34:42,'st',1)}
 const plaza=R()<.5;if(plaza)m.flat.push({k:'circ',t:2,x:Z.x,y:Z.y,r:rIn-17,pool:1});
 if(R()<gLvl(K,Z))gTerracePoly(K,Z,gPolyN(0,0,rIn-26,8,Math.PI/8),ri(2,4));   // piazza centrale su una terrazza, con scalinate
 const tang=R()<.5,wide=R()<.4;
 K.later.push(()=>{
  if(!plaza){const z=(rIn-30)*(sq?1.6:1.35);if(!gCompose(K,Z,{p:[Z.x,Z.y],bw:z,bh:z,here:(u,v)=>Z.T(u,v),a:0},['hub','rotunda','twinT']))K.fitB(Z.x,Z.y,z,z,Z.a,Z.a,pick(['oct','circle','cross','quad','hex','tower']),'house',pals,null,riv)}   // edificio centrale
  else{for(let i=0;i<4;i++){const t=Z.a+Math.PI/4+i*Math.PI/2;K.tree(Z.x+Math.cos(t)*(rIn-40),Z.y+Math.sin(t)*(rIn-40),rr(11,14))}if(R()<.6)K.plazaRocks(Z.x,Z.y,rIn-17,Z.a+Math.PI/4)}
  const mid=(rIn+15+Rr-22)/2,dep=Rr-22-(rIn+15)-30;
  const rings=[[Rr+125,rr(140,175)]];if(dep>=85)rings.push([mid,Math.min(dep,165)]);if(Z.two)rings.push([Rr+375,rr(140,175)]);
  for(const[rd,dp]of rings){const n=Math.max(4,Math.round(TAU*rd/(wide?rr(230,270):rr(170,200))));for(let i=0;i<n;i++){const t=Z.a+(i+.5)/n*TAU,len=TAU*rd/n*rr(.62,.8),a=t+Math.PI/2;
    K.fitB(Z.x+Math.cos(t)*rd,Z.y+Math.sin(t)*rd,len,dp,tang?a:a+rr(-.25,.25),a,wide?'rect':pick(Z.type.bsh2||BTOWN),'house',pals,null,riv)}}
  if(R()<.4){const rt=Rr-34,n=Math.round(TAU*rt/62);for(let i=0;i<n;i++){const t=i/n*TAU;K.tree(Z.x+Math.cos(t)*rt,Z.y+Math.sin(t)*rt,rr(10,13),1)}}
  if(!Z.two&&R()<.4)K.wallCirc(Z.x,Z.y,Rr+250,Z.ends)})};
// VIA LINEARE: un viale, traverse, formazioni sui due lati
GSUB.strip=(K,Z)=>{const{R,rr,ri,m}=K,T=Z.T,pals=Z.tone;Z.ends=[T(-Z.L/2,0),T(Z.L/2,0)];
 PLAN.road(K,Z.ends[0],Z.ends[1],46,'av',1);
 const cr=[];for(let u=-Z.L/2+260;u<Z.L/2-200;u+=rr(300,420)){cr.push(u);PLAN.road(K,T(u,-190),T(u,190),30,'st',1);m.junc.push({x:T(u,0)[0],y:T(u,0)[1],w:46,a:Z.a})}
 if(R()<gLvl(K,Z)){const sd=R()<.5?1:-1,a=23+PLAT_IN,b=255;gTerraceRect(K,Z,-Z.L/2+60,sd>0?a:-b,Z.L/2-60,sd>0?b:-a,ri(2,3))}   // balconata: un lato del viale su un'altra quota
 K.later.push(()=>{const ed=[-Z.L/2+70,...cr,Z.L/2-70];
  for(let i=0;i<ed.length-1;i++){const a0=ed[i]+(i?31:0),a1=ed[i+1]-(i<ed.length-2?31:0),sl=a1-a0;if(sl<M0)continue;
   for(const sd of[-1,1]){const dep=rr(150,210),p=T((a0+a1)/2,sd*(23+16+dep/2));
    if(sl>=2*M0+AL&&R()<.85&&gFormation(K,p[0],p[1],sl,dep,Z.a,{pals,list:Z.type.schemesL||Z.type.schemes,shapes:Z.type.bsh,riv:0,slab:1}))continue;
    const[n,b,Pp]=strip(sl,rr(130,170),4);if(b<M0)continue;for(let k=0;k<n;k++)if(R()<.85){const h=rr(150,210),q=T((a0+a1)/2+Pp(k),sd*(23+h/2+30));K.addB(q[0],q[1],b,h,Z.a,null,true,false,'house',pals)}}}})};
// SOTTODIVISIONE IRREGOLARE: il rettangolo della zona si taglia più volte (vie strette); le foglie sono i lotti. Opzioni: Z.type.bsp = {P lato dei lotti [min,max], ws vie interne, wp vie perimetrali}
GSUB.bsp=(K,Z)=>{const{R,rr,ri,m}=K,T=Z.T,W=Z.W,H=Z.H,o=Z.type.bsp,wp=rr(o.wp[0],o.wp[1]),leaves=[],segs=[],nodes=[];
 // ogni rettangolo sa quanto sono larghe le vie sui suoi quattro lati (wl, wr sinistra/destra · wt, wb sopra/sotto)
 const split=(u0,v0,u1,v1,dp,wl,wr,wt,wb)=>{const w=u1-u0,h=v1-v0,mx=rr(o.P[0],o.P[1]),q={u0,v0,u1,v1,wl,wr,wt,wb,dp};
  if(Math.max(w,h)<mx*1.3||dp>6){leaves.push(q);return}
  const hz=w>=h,L=hz?w:h,t=rr(.36,.64),c=(hz?u0:v0)+L*t,ws=rr(o.ws[0],o.ws[1]);
  if(L*Math.min(t,1-t)<o.P[0]*.7){leaves.push(q);return}
  nodes.push(q);segs.push(hz?[c,v0,c,v1,ws]:[u0,c,u1,c,ws]);
  if(hz){split(u0,v0,c,v1,dp+1,wl,ws,wt,wb);split(c,v0,u1,v1,dp+1,ws,wr,wt,wb)}else{split(u0,v0,u1,c,dp+1,wl,wr,wt,ws);split(u0,c,u1,v1,dp+1,wl,wr,ws,wb)}};
 split(-W/2,-H/2,W/2,H/2,0,wp,wp,wp,wp);
 // un rione (un gruppo di lotti fra quattro vie) su una terrazza: i muri corrono lungo le vie, a PLAT_IN dal loro bordo
 let ter=null;const cand=nodes.filter(q=>q.dp>=1&&q.dp<=3&&(q.u1-q.u0)*(q.v1-q.v0)<W*H*.55);
 if(cand.length&&R()<gLvl(K,Z)){const q=K.pick(cand),u0=q.u0+q.wl/2+PLAT_IN,v0=q.v0+q.wt/2+PLAT_IN,u1=q.u1-q.wr/2-PLAT_IN,v1=q.v1-q.wb/2-PLAT_IN;if(gTerraceRect(K,Z,u0,v0,u1,v1,ri(1,3)))ter=q}
 const inTer=l=>ter&&l.u0>=ter.u0-1&&l.u1<=ter.u1+1&&l.v0>=ter.v0-1&&l.v1<=ter.v1+1;
 const E=45,cs=[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2]];
 for(let i=0;i<4;i++){const a=cs[i],b=cs[(i+1)%4],dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);PLAN.road(K,T(a[0]-dx*E,a[1]-dy*E),T(b[0]+dx*E,b[1]+dy*E),wp,'st',1);const q=T(a[0],a[1]);m.junc.push({x:q[0],y:q[1],w:wp,a:Z.a})}
 for(const s of segs){PLAN.road(K,T(s[0],s[1]),T(s[2],s[3]),s[4],'st',1);for(const q of[T(s[0],s[1]),T(s[2],s[3])])if(!wetCell(q[0],q[1]))m.junc.push({x:q[0],y:q[1],w:s[4],a:Z.a})}
 Z.ends=[T(0,-H/2-E),T(0,H/2+E),T(-W/2-E,0),T(W/2+E,0)];
 K.later.push(()=>{for(const l of leaves){const u0=l.u0+l.wl/2+14,v0=l.v0+l.wt/2+14,u1=l.u1-l.wr/2-14,v1=l.v1-l.wb/2-14;
   if(u1-u0<M0||v1-v0<M0)continue;const P=gPlotRect(Z,u0,v0,u1,v1);P.open=!Z.in(P.cu,P.cv);P.lvlOk=!inTer(l);gPlot(K,Z,P,true)}   // lotti fuori dalla forma: piazze, giardini, parcheggi
  gZoneWall(K,Z)})};
// SPARSA: edifici e padiglioni sparsi su un prato o un parco (campus, quartiere-giardino), con un anello di strada attorno e vialetti fra gli edifici.
// Opzioni: Z.type.scat = {s lato dei lotti [min,max], n quanti [min,max], park: superficie a parco sotto tutto, trees: un albero ogni tot px², noSlab: niente piazzale sotto gli edifici}
GSUB.scatter=(K,Z)=>{const{R,rr,ri,m}=K,T=Z.T,W=Z.W,H=Z.H,o=Z.type.scat,ring=Z.shapeK=='circle'||Z.shapeK=='semi',pts=[];
 if(ring){PLAN.runs(K,gOutline(Z,48,24),rr(26,32),'st',1);const E=gOutline(Z,4,70);Z.ends=E.slice(0,4)}   // anello che segue il bordo della forma
 else{const E=45,wp=rr(26,32),cs=[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2]];for(let i=0;i<4;i++){const a=cs[i],b=cs[(i+1)%4],dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);PLAN.road(K,T(a[0]-dx*E,a[1]-dy*E),T(b[0]+dx*E,b[1]+dy*E),wp,'st',1)}
  Z.ends=[T(0,-H/2-E),T(0,H/2+E),T(-W/2-E,0),T(W/2+E,0)]}
 if(o.park){const ps=ri(0,1e6);m.flat.push({k:'park',x:Z.x,y:Z.y,w:W-40,h:H-40,a:Z.a,s:ps})}
 // belvedere: una terrazza (rettangolare, o ottagonale nelle forme tonde) dentro la zona; gli edifici stanno tutti sopra o tutti sotto, mai a cavallo del muro
 let inB=null;if(R()<gLvl(K,Z))for(let t=0;t<8&&!inB;t++){const cu=rr(-.2,.2)*W,cv=rr(-.2,.2)*H;
  if(ring){const r=Math.min(W,H)*rr(.2,.28),P=gPolyN(cu,cv,r,8,Math.PI/8);if(P.every(q=>Z.in(q[0]*1.15,q[1]*1.15))&&gTerracePoly(K,Z,P,ri(2,3)))inB=(u,v)=>Math.hypot(u-cu,v-cv)<r+12}
  else{const hw=W*rr(.18,.28),hh=H*rr(.18,.28);if(gTerraceRect(K,Z,cu-hw,cv-hh,cu+hw,cv+hh,ri(2,3)))inB=(u,v)=>Math.abs(u-cu)<hw+12&&Math.abs(v-cv)<hh+12}}
 const mg=40,nmax=ri(o.n[0],o.n[1]);
 for(let t=0;t<500&&pts.length<nmax;t++){const s=rr(o.s[0],o.s[1]),u=rr(-W/2+s/2+mg,W/2-s/2-mg),v=rr(-H/2+s/2+mg,H/2-s/2-mg);
  if(!Z.in(u,v)||!Z.in(u+s/2,v+s/2)||!Z.in(u-s/2,v-s/2))continue;
  if(inB){const k=[[1,1],[1,-1],[-1,1],[-1,-1]].filter(([a,b])=>inB(u+a*s*.72,v+b*s*.72)).length;if(k&&k<4)continue}if(pts.every(q=>Math.hypot(q.u-u,q.v-v)>(q.s+s)/2*1.1+AL+12))pts.push({u,v,s})}
 for(const p of pts){let b=null,bd=1e9;for(const q of pts)if(q!==p){const d=Math.hypot(q.u-p.u,q.v-p.v);if(d<bd){bd=d;b=q}}if(b&&p.u<b.u)m.flat.push({k:'lane',pts:[T(p.u,p.v),T(b.u,b.v)],w:14})}   // vialetti
 K.later.push(()=>{K.K0.noSlab=o.noSlab?1:0;for(const p of pts){const P=gPlotRect(Z,p.u-p.s/2,p.v-p.s/2,p.u+p.s/2,p.v+p.s/2);P.a=Z.a+(R()<.35?rr(-.6,.6):0);gPlot(K,Z,P,false)}K.K0.noSlab=0;
  if(o.trees)for(let t=0,n=Math.round(W*H/o.trees);t<n;t++){const u=rr(-W/2+30,W/2-30),v=rr(-H/2+30,H/2-30);if(!Z.in(u,v))continue;const q=T(u,v);K.tree(q[0],q[1],rr(12,22))}
  gZoneWall(K,Z)})};
// CELLE DI RECINTO: ogni parte del recinto si taglia in 1-6 celle (tagli asimmetrici) con corsie di servizio; le celle hanno una funzione (FILL, sezione 13).
// Varianti dal distretto: one = il corpo principale è una cella sola (la nave del cantiere) · air = hangar, torre e pista (aeroporto)
GSUB.lanes=(K,Z)=>{const{R,rr,ri,pick,m}=K,S=Z.site,D=Z.dist,T=Z.T,P=Z.parts,A=Z.a,w=P[0].w,h=P[0].h;
 const inP=(p,u,v,mg)=>Math.abs(u-p.u)<p.w/2-mg&&Math.abs(v-p.v)<p.h/2-mg;
 const used=new Set(P.slice(1).map(p=>p.sd)),gs=K.shuf([[0,-h/2,0],[0,h/2,1],[-w/2,0,2],[w/2,0,3]].filter(g=>!used.has(g[2]))).slice(0,2);   // varchi: sui lati senza ali
 Z.ends=gs.map(g=>T(g[0]+Math.sign(g[0])*55,g[1]+Math.sign(g[1])*55));
 const tn=ri(0,5),st=ri(0,4);for(const p of P){const q=T(p.u,p.v);m.flat.push({k:'slab',t:Z.type.slab,x:q[0],y:q[1],w:p.w,h:p.h,a:A,soft:1,tn,st,big:1})}
 if(D.comp)m.comp.push(S);
 if(P.length>1&&R()<K.T.lvlZone*(D.lvl==null?.5:D.lvl)){const p=P.slice(1).sort((a,b)=>b.w*b.h-a.w*a.h)[0],I=24;gTerraceRect(K,Z,p.u-p.w/2+I,p.v-p.h/2+I,p.u+p.w/2-I,p.v+p.h/2-I,ri(1,2))}   // un'ala rialzata o ribassata
 for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])m.tspots.push(T(a*(w/2-55),b*(h/2-55)));
 for(const g of gs)for(const d of[-1,1])m.tspots.push(T(g[0]?g[0]-Math.sign(g[0])*60:d*110,g[1]?g[1]-Math.sign(g[1])*60:d*110));
 const cells=[],cut=(p,main)=>{const nx=main&&D.one?1:p.w>700?3:p.w>380?2:1,ny=main&&D.one?1:p.h>520?2:1,xs=[-p.w/2],ys=[-p.h/2];
  for(let i=1;i<nx;i++)xs.push(-p.w/2+p.w*(i/nx+rr(-.07,.07)));xs.push(p.w/2);for(let j=1;j<ny;j++)ys.push(-p.h/2+p.h*(j/ny+rr(-.1,.1)));ys.push(p.h/2);
  for(let i=1;i<nx;i++)m.flat.push({k:'lane',pts:[T(p.u+xs[i],p.v-p.h/2+26),T(p.u+xs[i],p.v+p.h/2-26)],w:18});
  for(let j=1;j<ny;j++)m.flat.push({k:'lane',pts:[T(p.u-p.w/2+26,p.v+ys[j]),T(p.u+p.w/2-26,p.v+ys[j])],w:18});
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)cells.push({u:p.u+(xs[i]+xs[i+1])/2,v:p.v+(ys[j]+ys[j+1])/2,w:xs[i+1]-xs[i]-56,h:ys[j+1]-ys[j]-56,main})};
 K.later.push(()=>{const sp=S.sp;
  if(D.wall)for(const p of P){const q=T(p.u,p.v);K.wallRect(q[0],q[1],A,p.w,p.h,D.wall,Z.ends,(x,y)=>{const dx=x-S.x,dy=y-S.y,u=dx*Math.cos(A)+dy*Math.sin(A),v=-dx*Math.sin(A)+dy*Math.cos(A);return P.some(o=>o!==p&&inP(o,u,v,6))})}
  else for(const p of P)for(let k=0,n=Math.round((p.w+p.h)/45);k<n;k++){const t=k/n,e=t<.5?[(t*4-1)*p.w/2,(k%2?1:-1)*p.h/2]:[(k%2?1:-1)*p.w/2,((t-.5)*4-1)*p.h/2],q=T(p.u+e[0],p.v+e[1]);K.tree(q[0],q[1],rr(13,19))}   // senza muro: siepe di alberi
  if(D.air){const tw=w/3-50,th=h*.5-70;cells.push({u:-w/3,v:-h*.22,w:tw,h:th,f:'hangars'},{u:0,v:-h*.22,w:tw,h:th,f:'hangars'},{u:w/3,v:-h*.22,w:tw,h:th,f:'tower'},{u:0,v:h*.22,w:w*.86,h:h*.38,f:'runway'});for(const p of P.slice(1))cut(p,0)}
  else P.forEach((p,i)=>cut(p,i==0));
  const todo=cells.filter(c=>!c.f).sort((a,b)=>b.w*b.h-a.w*a.h),req=(D.one?[D.one]:[]).concat(D.req);let last='';
  for(const c of todo){c.f=req.length?req.shift():pick(D.pool.filter(f=>f!=last));last=c.f}
  for(const c of cells)if(c.w>=60&&c.h>=60)FILL[c.f](K,S,c);
  if(S.trf){const line=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/110)),pts=[];for(let i=0;i<=n;i++)pts.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);m.flat.push({k:'hvline',pts})};   // alta tensione: tralicci ogni ~110 px
   if(S.rct)line(S.trf,S.rct);const dx=S.trf[0]-S.x,dy=S.trf[1]-S.y,d=Math.hypot(dx,dy)||1;line(S.trf,[S.x+dx/d*(S.r+240),S.y+dy/d*(S.r+240)])}
  if(D.wall)for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=T(a*(w/2-32),b*(h/2-32));K.addX(q[0],q[1],36,36,0,'stack',0,{gap:2,o:{v:0}})}})};   // torri d'angolo

// ----- stili di griglia (GST: passo e numero di isolati) e famiglie di tinte per carattere (TONES: [tinta min, max, saturazione min, max, luce min, max]) -----
// ----- stili dei quartieri a griglia: P = lato medio degli isolati, nx/ny = quanti, ws/wa = larghezza di vie e viali, ax/ay = allungamento degli isolati -----
const GST={
 dense:{P:[205,245],nx:[4,6],ny:[3,5],ws:[22,28],wa:[36,42]},                              // centro storico: isolati piccoli, vie strette
 std:{P:[280,350],nx:[3,5],ny:[2,4],ws:[28,38],wa:[46,54]},
 big:{P:[390,470],nx:[2,3],ny:[2,3],ws:[34,42],wa:[50,58]},                                // super-isolati riempiti da mini-siti
 long:{P:[220,270],nx:[2,3],ny:[3,5],ws:[26,34],wa:[46,54],ax:[1.7,2.2],ay:[.62,.78]}};    // isolati lunghi e stretti (a schiera)
// ----- tonalità dei quartieri: 2-4 palette vicine (una "famiglia" di colore scelta in base al carattere), aggiunte in coda a BPAL -----
// ogni famiglia: [tinta min, max, saturazione min, max, luminosità del tetto min, max]; il bordo è la stessa tinta, più scura
const TONES={res:[[8,26,30,44,38,52],[34,48,28,40,42,56],[40,55,14,24,52,64],[345,365,22,34,40,52],[90,130,14,24,38,50]],
 com:[[200,228,16,30,36,50],[0,360,0,6,34,56],[170,192,16,28,34,46],[250,278,14,26,36,48]],
 ind:[[200,222,8,16,32,46],[0,360,0,4,30,48],[135,165,8,16,32,44],[14,26,22,34,30,40]],
 mil:[[62,86,16,28,30,42],[36,48,18,28,40,52],[100,135,12,22,28,38]]};

// ====================================================================================================
// 7) TIPI DI ZONA (quartieri di città) — ogni voce descrive un carattere: tutto ciò che il motore deve sapere per costruirlo
//    ch carattere (decide le tinte: TONES) · zt tipo di zona per civili e natura · slab tipo di piazzale (0 città, 1 industria, 4 militare)
//    subs suddivisioni {nome: peso} · styles stili di griglia {nome: peso} (GST, sopra) · shapes forme {nome: peso} · grid opzioni della griglia
//    fills riempimenti dei lotti {nome: peso} · schemes schemi per le formazioni · schemesL schemi per le strisce lungo le vie · blds edifici composti
//    bsh sagome degli edifici nelle formazioni · bsh2 sagome degli edifici singoli · lvl moltiplicatore delle terrazze · bsp sottodivisione {P, ws, wp} · scat zona sparsa
//    sparse: zona rada (parco, campus): più rara nelle mappe dense (GTH.sparseK) · wz: probabilità delle mura del quartiere (sottodivisione e zone sparse)
// ====================================================================================================
const GZ_SHAPES={rect:5,chamfer:2.5,oct:1,L:1.2,T:1,U:.8,cross:.6,circle:1,semi:.8,steps:.8,court:1,zig:.8,hourglass:.6,diamond:.5,quarter:.6,fork:.5};
const GZONE={
 com:{ch:'com',zt:'urban',slab:0,wz:.08,subs:{grid:6,radial:2,bsp:.8},styles:{std:2,dense:1,big:2,long:.6},shapes:GZ_SHAPES,grid:{diag:.5,merge:.6,round:.45,outer:.8},
  fills:{park:.6,plaza:.5,lot:.4,formation:4,compose:2.5,twin:1.5,garden:.6,single:1},schemes:['rows2','L','T','quinc','court','pinwheel','stagger','comb','twin','grid2','bar','mirror','radial','checker','subdiv','bricks','twinCourt','comb2','pods'],
  schemesL:['row','rows2','terrace','comb','stagger','bar','stagger2','herring'],blds:['barTower','ell3','triple','podium','hcore','rotunda','twinT','hub','court','spine','crossbar','uTower','chain'],bsh:['rect','square','L','rect','oct'],bsh2:['tower','quad','cross','fact','oct','rect','L','U'],bsp:{P:[200,300],ws:[24,30],wp:[30,38]}},
 res:{ch:'res',zt:'urban',slab:0,wz:.1,subs:{grid:5,radial:2,strip:1.5,bsp:1},styles:{std:2,dense:1.5,big:1,long:1.5},shapes:GZ_SHAPES,grid:{diag:.4,merge:.5,round:.4,outer:.8},
  fills:{park:.7,plaza:.3,lot:.3,formation:6,compose:1,twin:1.5,garden:1,single:.8},schemes:['arc','quinc','rows2','L','pinwheel','ring','stagger','T','fan','court','cross','spiral','diamond','poisson','clusters','snake','checker','mirror','bricks','diag','pods','twinCourt'],
  schemesL:['row','rows2','terrace','stagger','stagger2','herring','snake'],blds:['court','ell3','terraces','stairs','hcore','comb','uTower','chain','fork'],bsh:['rect','rect','square','L','oct'],bsh2:BTOWN,bsp:{P:[180,280],ws:[22,28],wp:[28,34]}},
 ind:{ch:'ind',zt:'indus',slab:1,wz:.25,subs:{grid:5,strip:1,bsp:2},styles:{big:3,std:2,long:1},shapes:{rect:5,chamfer:2,L:1.5,T:1,U:1,steps:.6},grid:{diag:.3,merge:.7,round:.2,outer:.6},
  fills:{lot:.6,factory:5,formation:3,compose:2,twin:1,single:1},schemes:['row','rows2','comb','grid2','bar','subdiv','herring','checker','twin','comb2','bricks','diag'],schemesL:['row','comb','bar','stagger'],
  blds:['saw','comb','spine','triple','hcore','podium','fork','crossbar'],bsh:['rect','fact','U','H','rect'],bsh2:['fact','rect','U','H','L'],bsp:{P:[220,320],ws:[24,32],wp:[30,38]}},
 mil:{ch:'mil',zt:'mil',slab:4,wz:.45,subs:{grid:5,bsp:1},styles:{big:2,std:2},shapes:{rect:5,chamfer:1.5,oct:1,L:1,U:1,cross:.6},grid:{diag:.2,merge:.5,round:.1,outer:.5},
  fills:{lot:.5,barracks:6,formation:3,compose:1.5,single:1},schemes:['rows2','row','grid2','arc','court','comb','checker','diamond','radial','pods','comb2','twinCourt'],schemesL:['row','rows2','bar'],
  blds:['hcore','comb','court','hub','triple','fork','uTower'],bsh:['rect','square','oct','hex'],bsh2:['H','U','fact','rect','oct'],bsp:{P:[230,320],ws:[26,34],wp:[32,40]}},
 old:{ch:'res',zt:'urban',slab:0,lvl:1.2,wz:.5,subs:{bsp:5,grid:1},styles:{dense:3,std:1},shapes:{rect:4,chamfer:1.5,L:1,steps:1},grid:{diag:.3,merge:.3,round:.3,outer:.5},   // centro storico: vie strette e lotti irregolari
  fills:{plaza:.6,park:.3,formation:6,compose:1.2,single:1},schemes:['subdiv','row','rows2','L','court','stagger','snake','clusters','mirror','terrace','bricks','twinCourt'],schemesL:['row','terrace','snake','stagger'],
  blds:['court','ell3','stairs','terraces','uTower','chain'],bsh:['rect','rect','L','square'],bsh2:['rect','L','T','U','square'],bsp:{P:[160,240],ws:[18,24],wp:[24,30]}},
 campus:{ch:'com',zt:'urban',slab:0,lvl:1,wz:.35,sparse:1,subs:{scatter:1},styles:{std:1},shapes:{rect:3,circle:2,semi:1,oct:1},scat:{s:[150,230],n:[6,10],trees:9000},   // campus: grandi edifici composti sparsi sul prato
  fills:{compose:5,formation:1.5,single:1},schemes:['court','quinc','cross','radial','diamond','pinwheel','pods','twinCourt'],blds:['hub','rotunda','court','podium','twinT','hcore','barTower','crossbar','uTower','chain'],bsh:['rect','square','oct'],bsh2:['oct','cross','quad','tower','circle']},
 green:{ch:'res',zt:'urban',slab:0,lvl:.7,wz:.55,sparse:1,subs:{scatter:1},styles:{std:1},shapes:{circle:2,rect:2,semi:1,oct:1},scat:{s:[110,170],n:[2,5],park:1,trees:5200,noSlab:1},   // parco urbano con padiglioni
  fills:{compose:2,single:3,formation:.5},schemes:['quinc','ring','diamond','arc','pods'],blds:['rotunda','hub','twinT','chain'],bsh:['oct','circle','square'],bsh2:['oct','circle','hex','square']}};

// ====================================================================================================
// 8) PICCOLI SITI — satelliti attorno ai distretti e riempitivi lungo le strade 
//    w,h piazzale · sz lato degli edifici piccoli · pat disposizioni di ripiego · pal palette · main edificio principale [lato min, max, forme] · zt tipo di zona
//    x oggetti a terra · silo/tank/cont/lot/tur/wall/field: dotazioni · tight: edifici "di città" · schemes: schemi per la formazione
// ====================================================================================================
const GSMALL={
 hamlet:{w:[300,430],h:[240,330],sz:[80,104],pat:['square','rows2','arc','L'],pal:PAL_RES,main:[150,180,['L','rect','U','T']],zt:'urban',x:['crates','barrels'],schemes:['arc','quinc','rows2','L','court','clusters','poisson']},
 farmstead:{w:[320,420],h:[250,320],sz:[84,100],pat:['L','row'],pal:[0,1,3,17,20],main:[150,190,['L','rect','combo']],zt:'rural',x:['haybale','haysq','tractor','trough'],silo:1,field:1,schemes:['L','row','rows2','clusters']},
 roadside:{w:[260,340],h:[190,240],sz:[76,92],pat:['row'],pal:PAL_COM,main:[150,170,['rect','fact']],zt:'urban',x:['van','pickup','barrels'],lot:1,schemes:['row','stagger2','rows2']},
 depot:{w:[340,440],h:[240,300],sz:[90,110],pat:['rows2','row','grid'],pal:PAL_IND,main:[160,200,['fact','rect']],zt:'indus',x:['crates','pallet','forklift','hauler'],tank:1,cont:1,schemes:['rows2','row','comb','grid2','herring']},
 outpost:{w:[280,360],h:[230,290],sz:[86,100],pat:['arc','L','row'],pal:PAL_MIL,main:[130,150,['oct','hex','square']],zt:'mil',x:['sandbags','jeep','crates','tent'],tur:1,wall:1,schemes:['arc','L','diamond','row']},
 lumber:{w:[260,330],h:[210,260],sz:[78,92],pat:['row','L'],pal:[1,3,17],main:[120,140,['rect','L']],zt:'rural',x:['logs','logs','log','dozer','trailer'],schemes:['row','L','snake']},
 mine:{w:[280,350],h:[220,270],sz:[80,96],pat:['row','L'],pal:PAL_IND,main:[130,150,['fact','rect']],zt:'indus',x:['dumper','excav','debris','barrels'],tank:1,schemes:['row','L','comb']},
 block:{w:[250,300],h:[240,290],sz:[84,100],pat:['square','rows2','L','grid'],pal:PAL_CITY,main:[150,200,BTOWN],zt:'urban',x:[],tight:1,schemes:['square','rows2','L','quinc','court','stagger','pinwheel','checker','mirror','subdiv','clusters']}};
const GSMALL_SAT={mil:['outpost','block','outpost','block'],indus:['depot','block','mine','depot'],urban:['block','block','block','hamlet','roadside'],rural:['farmstead','hamlet','lumber','farmstead']};   // satelliti per tipo di zona del distretto

// ====================================================================================================
// 9) TIPI DI DISTRETTO (codice k: lo leggono missioni, civili, veicoli e sfondo)
//    zt tipo di zona · rk rango (larghezza delle strade che lo collegano: 3 viale, 2 strada, 1 stradina) · ord ordine di costruzione (prima i grandi)
//    bio terreno preferito · kind: city (quartieri) | comp (recinto a celle) | special (costruttore proprio)
//    comp: forms forme del recinto {nome: peso} · w,h corpo principale [min,max] · wall spessore del muro (0 = siepe) · comp 1 = recinto con caserma possibile
//          req celle obbligatorie · pool celle facoltative · one cella unica del corpo principale · air aeroporto · ann ali [min,max] · sc scala minima · slab tipo di piazzale
//          lvl: un'ala del recinto su un'altra quota (× GTH.lvlZone; senza valore .5)
// ====================================================================================================
const GDIST={
 g:{zt:'urban',rk:3,kind:'city',bio:'plain'},
 c:{zt:'mil',rk:2,kind:'comp',slab:4,w:[620,860],h:[480,680],wall:24,pal:PAL_MIL,comp:1,req:['barracks','motorpool','range'],pool:['drill','houses','pad','motorpool','bunkers','radar','drill','lotMil'],forms:{wings:2,L:1,step:1,U:1,T:1,comb:1,plus:.8,z:.8,H:1,double:.7,arms:.8}},
 i:{zt:'indus',rk:3,kind:'comp',slab:1,w:[760,1000],h:[560,780],wall:18,pal:PAL_IND,req:['factory','stockpile'],pool:['piperack','tanks','silos','stacks','warehouse','stockpile','conts','factory','yard'],forms:{wings:2,L:1,step:1,U:1,T:1,comb:1.2,z:1,H:1,double:.7,arms:.8}},
 k:{zt:'indus',rk:2,kind:'comp',slab:1,w:[720,880],h:[520,640],wall:18,pal:PAL_IND,req:['cooling','reactor','transformer','basins'],pool:['basins','tanks','stacks','warehouse','solar','transformer'],forms:{wings:2,L:1,step:1,U:1,T:1,plus:.6,H:1,double:.7,arms:.8}},
 y:{zt:'mil',rk:3,kind:'comp',slab:1,w:[760,860],h:[540,620],wall:20,pal:PAL_IND,comp:1,one:'ship',ann:[1,2],sc:.92,req:['launchpad'],pool:['launchpad','conts','tanks','warehouse','pad','stacks'],forms:{wings:1}},
 n:{zt:'mil',rk:2,kind:'comp',slab:4,w:[720,860],h:[540,660],wall:20,pal:PAL_MIL,comp:1,req:['hatches','hq','radar','motorpool'],pool:['range','drill','pad','bunkers','motorpool','tanks'],forms:{wings:2,L:1,step:1,U:1,T:1,comb:1,plus:.8,H:1,double:.7,arms:.8}},
 a:{zt:'mil',rk:3,kind:'comp',slab:4,w:[980,1180],h:[560,680],wall:20,pal:PAL_MIL,comp:1,air:1,sc:.85,req:[],pool:['pad','tanks','lotMil','radar','houses'],forms:{wings:1}},
 t:{zt:'urban',rk:2,kind:'comp',slab:0,w:[600,820],h:[460,640],wall:0,pal:PAL_COM,req:['tower','green'],pool:['lot','solar','houses','plaza','green','vents'],forms:{wings:2,L:1,step:1,U:1,T:1,comb:1,plus:1,z:1,H:1,double:.7,arms:.8}},
 p:{zt:'indus',rk:3,kind:'special'},                                       // porto: nasce con la natura (moli: GSITE.mkPort), costruito da GSITE.p
 f:{zt:'rural',rk:1,kind:'special',bio:'plain',make:(K,x,y)=>({x,y,a:K.R()*3.14,r:330})},
 v:{zt:'rural',rk:1,kind:'special',bio:'plain',make:(K,x,y)=>villaAt(K,x,y)},
 q:{zt:'indus',rk:1,kind:'special',bio:'rock',make:(K,x,y,sc)=>{const rp=K.rr(190,260)*sc;return{x,y,a:K.R()*TAU,rp,r:rp+250}},ok:(K,S)=>!inWater(S.x,S.y,S.rp+140)&&K.lvlFlat(S.x,S.y,S.rp+60)},
 s:{zt:'urban',rk:2,kind:'special',make:(K,x,y)=>arenaAt(K,x,y),ok:(K,S)=>arenaDry(S)}};
const GDIST_ORD='gaynkicstqfv';   // ordine di costruzione (dal più grande): ogni tipo trova posto anche nelle mappe piene di città
const GDIST_ONE='kynas';          // al massimo uno per mappa

// ====================================================================================================
// 10) ARREDO — temi dei piazzali, arredi sparsi e kit di decorazione (li usa AGgen.js; i disegni sono in AGbake.js, per nome)
// ====================================================================================================
// colonne dei pesi per carattere: [res residenziale, com commerciale, ind industriale, mil militare, rur rurale]
const GCH_I={res:0,com:1,ind:2,mil:3,rur:4};
// temi dei piazzali: w pesi per carattere · m lato minimo dell'area del tema · veh corsie per i mezzi · wet ama l'acqua (canali e vasche più probabili)
const GSLT={
 parco:{w:[6,3,.4,.3,3],m:110,wet:1},       deposito:{w:[.4,2,6,3,2],m:90,veh:1},   statue:{w:[2,5,.2,1,.5],m:100,wet:1},
 ambulanti:{w:[3,6,.4,.1,1],m:110,wet:1},   officina:{w:[1,2,5,4,2],m:100,veh:1},   viali:{w:[5,4,.4,.4,1],m:120,wet:1},
 fontana:{w:[3,4,.2,.2,.5],m:110,wet:1},    parcheggio:{w:[3,5,3,1,1],m:90,veh:1},  cantiere:{w:[1.5,2,3,1,1],m:100,veh:1},
 container:{w:[.2,1,5,2,.4],m:100,veh:1},   antenne:{w:[.4,2,2,4,.5],m:90},         cisterne:{w:[.1,.3,5,1.5,1],m:90},
 sport:{w:[3,2,.4,2,1],m:120},              checkpoint:{w:[.1,.3,.5,6,.4],m:90},    eliporto:{w:[.2,1.5,1,4,.3],m:110},
 dehors:{w:[3,5,.2,.1,.5],m:80,wet:1},      orti:{w:[2,.3,.2,.2,5],m:100,wet:1},    rottami:{w:[.3,.3,3,1,2],m:90},
 solare:{w:[.5,1,3,1,2],m:90},              banchine:{w:[.1,1,4,1,.3],m:120,veh:1}};
// arredi sparsi dei piazzali: w pesi per carattere · wat acqua che rallenta (r rettangolo w×h, e ellisse rx×ry)
const GSLD={
 vasca:{w:[2,2.5,0,0,.6],wat:['r',34,18]},  bacino:{w:[0,0,2,.6,0],wat:['r',32,20]}, laghetto:{w:[1,.3,0,0,2],wat:['e',16,9.5]},
 fioriera:{w:[3,3,.3,0,1]},  tombino:{w:[1,1,1.2,1,.5]},  griglie:{w:[0,1,2,1.2,0]},  panchine:{w:[2,2,0,.2,.5]},  ricarica:{w:[.6,1.5,1,.3,.2]},
 bici:{w:[1.5,1.5,.2,0,.4]}, quadro:{w:[.2,.5,2,1,.4]},   paletti:{w:[.6,1.2,1,1,.2]}, bidoni:{w:[.2,.3,1.5,1,1.2]}, lampioni:{w:[1,1,.6,.6,.4]},
 aiuola:{w:[2,1.5,.2,.2,1.5]}};
// KIT DI ARREDO di base, per carattere. Un kit dice come si decora tutto ciò che appartiene a una zona:
//  tex    texture dei piazzali (nomi di SLX_P in AGbake.js), una per il pavimento e a volte una per la cornice
//  edge   filare lungo il bordo dei piazzali grandi: k sequenza di pezzi (tree, lamp, planter, bollard), sp passo
//  side   bordi dei piazzali "morbidi": soglie [fino a qui niente, fino a qui paletti, oltre siepe]
//  ln     probabilità delle stradine (moltiplicatore) · bd, dd densità dei dettagli del tema e degli arredi (moltiplicatori)
//  fc     cortili attorno agli edifici: front = lato verso la strada (park posti auto, lamps lampioni ai lati dell'ingresso, trucks camion alle baie, none),
//         side = file lungo gli altri muri, corner = angoli, sideP probabilità di una fila per muro, n = [minimo, massimo] oggetti oltre al fronte
//  (th temi e det arredi: dai pesi di GSLT e GSLD per il carattere)
const GDECK_CH={
 res:{tex:{weave:3,terr:3,cobble:3,hex:2,checker:2,conc:2},edge:{k:['tree'],sp:64},side:[.45,.75],
  fc:{front:{park:2,lamps:1.5,none:1},side:{bush:3,box:.5,lamp:.6},corner:{bush:1.5,manhole:1},sideP:.55,n:[2,6]}},
 com:{tex:{checker:3,terr:2,tech:3,circuit:2,hex:2,conc:2},edge:{k:['planter','lamp'],sp:82},side:[.45,.75],
  fc:{front:{park:3,lamps:2,none:.4},side:{lamp:1,sign:1,bush:1.5,box:1},corner:{manhole:1,sign:.6,bush:1},sideP:.6,n:[3,8]}},
 ind:{tex:{plate:3,grate:2,conc:3,asph:3,ribbed:2,tech:1},edge:{k:['lamp','bollard','bollard'],sp:82},side:[.45,.75],
  fc:{front:{park:1,trucks:2,none:.6},side:{crate:3,box:2,bins:1},corner:{crate:1,manhole:1,bins:.6},sideP:.6,n:[3,8]}},
 mil:{tex:{camo:4,conc:3,plate:2,grate:1,asph:2,ribbed:1},edge:{k:['lamp','bollard','bollard'],sp:82},side:[.45,.75],
  fc:{front:{trucks:1,park:.5,none:1.5},side:{crate:2,box:2,sign:.5},corner:{box:1,crate:1},sideP:.5,n:[2,6]}},
 rur:{tex:{asph:2,cobble:3,conc:2,weave:1},edge:{k:['tree'],sp:64},side:[.45,.75],
  fc:{front:{park:1,none:2},side:{bush:2,crate:2},corner:{bush:1,crate:1},sideP:.45,n:[1,5]}}};
// KIT per tipo di zona, di distretto o di piccolo sito: base = kit di carattere da cui parte; i campi presenti lo sostituiscono,
// mul moltiplica i pesi (th temi, det arredi, tex texture). Chi non è in elenco usa il kit del proprio carattere.
const GDECK={
 // quartieri (GZONE; com res ind mil usano direttamente la base)
 old:{base:'res',tex:{cobble:5,terr:2,weave:2,hex:1},edge:{k:['lamp','planter'],sp:70},
  mul:{th:{statue:3,ambulanti:2,fontana:2.5,dehors:2,parcheggio:.3,container:0,cisterne:0,officina:.3},det:{fioriera:2,panchine:2,lampioni:1.5,ricarica:0,griglie:.3}},
  fc:{front:{lamps:2,park:.6,none:1},side:{bush:2,lamp:1,sign:.6},corner:{bush:1,manhole:1},sideP:.6,n:[2,6]}},
 campus:{base:'com',tex:{tech:4,circuit:3,checker:2,hex:2},edge:{k:['tree','lamp'],sp:70},ln:1.2,
  mul:{th:{viali:2.5,fontana:2,statue:1.5,antenne:3,solare:3,sport:2,ambulanti:.3,dehors:.5,rottami:0},det:{ricarica:3,bici:3,panchine:2}},
  fc:{front:{lamps:2,park:2},side:{bush:2,lamp:1},corner:{bush:1,sign:1},sideP:.5,n:[3,7]}},
 green:{base:'res',tex:{weave:2,cobble:2,terr:2},th:{parco:6,orti:4,fontana:2,viali:3,sport:2,statue:1,dehors:1},side:[.25,.4],ln:1.4,
  mul:{det:{aiuola:3,laghetto:3,fioriera:2,panchine:2,ricarica:0,griglie:0,quadro:0,bidoni:.3}},
  fc:{front:{lamps:1,none:2},side:{bush:4},corner:{bush:1},sideP:.75,n:[3,8]}},
 // distretti (GDIST)
 c:{base:'mil',mul:{th:{checkpoint:2,eliporto:2,officina:1.5,antenne:1.5}}},
 n:{base:'mil',mul:{th:{antenne:3,cisterne:2,checkpoint:1.5}}},
 a:{base:'mil',mul:{th:{eliporto:4,parcheggio:2,deposito:2,officina:2},det:{paletti:2,lampioni:2}}},
 i:{base:'ind',mul:{th:{cisterne:2,container:1.5,deposito:1.5}}},
 k:{base:'ind',mul:{th:{solare:4,antenne:2,cisterne:2,rottami:.3},det:{quadro:3,griglie:2}}},
 y:{base:'ind',mul:{th:{banchine:3,container:2,cantiere:2,officina:1.5}}},
 t:{base:'com',tex:{tech:4,circuit:4,hex:2,checker:1},mul:{th:{solare:3,antenne:3,viali:2,fontana:1.5,deposito:.3,rottami:0},det:{ricarica:3,quadro:1.5}}},
 p:{base:'ind',mul:{th:{banchine:4,container:3,cisterne:1.5}}},
 f:{base:'rur',mul:{th:{orti:3,deposito:1}}},
 v:{base:'res',th:{parco:4,fontana:3,viali:2,sport:2,dehors:1}},
 q:{base:'ind',mul:{th:{rottami:3,deposito:2,cantiere:2,parco:0,fontana:0}}},
 s:{base:'com',mul:{th:{parcheggio:3,ambulanti:2,statue:1.5}}},
 // piccoli siti (GSMALL)
 hamlet:{base:'res'},block:{base:'com'},depot:{base:'ind'},outpost:{base:'mil'},
 farmstead:{base:'rur',mul:{th:{orti:3}}},
 roadside:{base:'com',mul:{th:{parcheggio:3,officina:2,dehors:2}},fc:{front:{park:3,trucks:1},side:{sign:1,box:1,bins:1},corner:{bins:1,manhole:1},sideP:.5,n:[2,6]}},
 lumber:{base:'rur',mul:{th:{deposito:3,rottami:1.5}}},
 mine:{base:'ind',mul:{th:{rottami:2,deposito:2,cisterne:1}}}};

// ====================================================================================================
// 11) PAESAGGIO DEI TEMI — (K, o) dopo le costruzioni, dove resta posto (fuori da siti, strade, piazzali, acqua e partenza). o: valori della voce in GTH[th].feat
//     Le misure che dipendono dalla natura usano K.PROF.nat (rocce sparse del profilo, già col valore del tema). Disegni: AGmapX.js
// ====================================================================================================
const GFEAT={
 // crateri {n al massimo, r0 raggio piccolo, r1 grande, rocks: massi sul bordo dei grandi} → m.crat
 craters(K,o){K.m.crat=(K.m.crat||[]).concat(xCraters(K,o.n,o.r0,o.r1,o.rocks))},
 // massi enormi col loro ghiaione {n × rocce sparse}
 boulders(K,o){const{m,R,rr,ri}=K;for(let t=0,n=0,nn=Math.round(o.n*K.PROF.nat);t<3000&&n<nn;t++){const x=rr(300,WW-300),y=rr(300,WH-300),sz=R()<.3?rr(120,220):rr(55,120);
   if(K.dS(x,y)<800||m.own[K.cell(x,y)]||xOnFlat(m,x,y,sz))continue;
   if(K.rock(x,y,sz)){n++;for(let k=0,nk=ri(2,6);k<nk;k++){const a=R()*TAU,d=sz*rr(1.1,2.2),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(!xOnFlat(m,px,py,40))K.rock(px,py,rr(16,46))}}}},
 // frane lungo le pareti dei canyon (m.cany, dalla natura con cany)
 screes(K){const{m,R,rr,ri}=K;for(const c of m.cany||[])for(let i=2;i<c.pts.length-2;i+=ri(2,5)){const p=c.pts[i],q=c.pts[i+1],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,sd=R()<.5?1:-1,d=c.w/2+rr(-50,40),
   rx=p[0]-(q[1]-p[1])/L*d*sd,ry=p[1]+(q[0]-p[0])/L*d*sd,rs=rr(24,70);if(!m.own[K.cell(rx,ry)]&&!xOnFlat(m,rx,ry,rs))K.rock(rx,ry,rs)}},
 // poltiglia che rallenta {n: [base, × rocce sparse], r: [min, max], f: fattore di velocità} → m.nslush, m.slow (come il fango: natSlow in AGnature.js)
 slush(K,o){const m=K.m;m.nslush=xBlobs(K,Math.round(o.n[0]+o.n[1]*K.PROF.nat),o.r[0],o.r[1]);m.slow=(m.slow||[]).concat(m.nslush.map(b=>({x:b.x,y:b.y,r:b.r,b:b.b,f:o.f,k:2})))},
 // bocche dei geyser {n, r} → m.gey
 geysers(K,o){K.m.gey=xSpots(K,o.n,o.r)},
 // barriere coralline {n: [base, × rocce sparse], r: [min, max]} → m.reef
 reef(K,o){K.m.reef=xBlobs(K,Math.round(o.n[0]+o.n[1]*K.PROF.nat),o.r[0],o.r[1])},
 // sorgenti di bolle {n, r} → m.vent
 vents(K,o){K.m.vent=xSpots(K,o.n,o.r)},
 // pannelli solari attorno ai siti {p: probabilità per sito} → piazzole xsol
 solar(K,o){xSolarNear(K,o.p)},
 // mega escavatori nelle loro cave (preferiscono cave e zone industriali)
 diggers(K){xDiggers(K)},
 wrecks(K,o){xWrecks(K,o)}};

// ====================================================================================================
// 12) VUOTO ATTORNO ALLE COSTRUZIONI — (K) prima delle rifiniture. M.VD come negli interni: nel vuoto non si cammina, l'Air ci vola sopra
// ====================================================================================================
const GLVOID={
 // stazione orbitale: piattaforme = siti, strade, piazzali con edifici, edifici, base, estrazione e radure delle missioni; parti staccate unite da passerelle;
 // fuori c'è il vuoto (sotto si vede il pianeta). Navette sulla pista della base, scafi in costruzione e satelliti nel vuoto (AGmapX.js)
 orb(K){K.m.orb={rot:K.ri(0,3)};xOrbPlat(K);xOrbIx(K.m);xOrbPad(K);xOrbAmpDress(K);xOrbRip(K)}};

// ====================================================================================================
// ATTREZZI DEL PAESAGGIO E DEL VUOTO DEI TEMI (usati da GFEAT, GLVOID e dalla natura: canyon)
// ====================================================================================================
// MEGA ESCAVATORI (Luna, Marte, Tritone, fondale): ruota a tazze su braccio, sovrastruttura e cingoli; ostacolo tipo edificio (ty 'xexc', disegno XA.xexc nella sezione 8b)
// ognuno sta in una cava terrazzata (flat 'xpit', dipinta da xPitPaint); preferiscono le cave e le zone industriali, altrimenti campo aperto
function xDiggers(K){const{m,R,rr,ri}=K,n=ri(2,4),near=m.sites.filter(s=>s.k=='q'||s.k=='i');let k=0;
 for(let t=0;t<1500&&k<n;t++){const S=near.length&&t<500?near[ri(0,near.length-1)]:null,a0=R()*TAU,
   x=S?S.x+Math.cos(a0)*(S.r+rr(150,500)):rr(500,WW-500),y=S?S.y+Math.sin(a0)*(S.r+rr(150,500)):rr(500,WH-500),w=rr(380,470),h=w*rr(.42,.5),a=R()*TAU;
  if(x<400||y<400||x>WW-400||y>WH-400||K.dS(x,y)<900||m.own[K.cell(x,y)]||xOnFlat(m,x,y,h*.45)||onRoad(x,y,w*.6)||wetCell(x,y))continue;
  const r=K.addGroup([{x,y,w,h,a,sh:'rect',ty:'xexc'}],{noSlab:1,gap:40});if(!r)continue;const o=r[0];
  o.th='xexc';o.v=ri(0,3);o.nfz=1;o.nrb=1;o.hp=1600;m.flat.push({k:'xpit',x,y,w:w*1.35,h:h*2.1,a,s:ri(1,9999)});if(m._fm)m._fm=null;k++}}   // nrb: niente macerie dipinte sotto (si vedrebbero fra il braccio e i cingoli)
// relitti del fondale: navi (th relitto) e sottomarini spezzati (th relsub, AGmapX.js) sparsi lontano da città e strade
function xWrecks(K,o){const{m,R,rr,ri}=K,n=ri(o.n[0],o.n[1]);let k=0;
 for(let t=0;t<1500&&k<n;t++){const sub=k%2==(o.sub?0:1),x=rr(500,WW-500),y=rr(500,WH-500),w=sub?rr(200,270):rr(260,350),h=sub?w*rr(.16,.19):w*rr(.28,.34),a=R()*TAU;
  if(K.dS(x,y)<700||m.own[K.cell(x,y)]||xOnFlat(m,x,y,h*.6)||onRoad(x,y,w*.6)||wetCell(x,y))continue;
  const r=K.addGroup([{x,y,w,h,a,sh:'rect',ty:sub?'relsub':'relitto'}],{noSlab:1,gap:40});if(!r)continue;const ob=r[0];ob.th=sub?'relsub':'relitto';ob.v=ri(0,7);ob.nrb=1;ob.hp=ob.m=900;k++}}
// sagoma fisica dei mega escavatori = sagoma del disegno (XA.xexc in AGmapX.js), non il rettangolo d'ingombro: contrappeso, cingoli, sovrastruttura, braccio e ruota
// vale per collisioni, colpi, vista e ombre delle luci · stesse misure del disegno (w, h dell'ostacolo; +x = verso la ruota) · per entrambi i generatori (chiamata da genMap)
function xexcShapes(){for(const o of M.obs){if(o.th!=='xexc'||!o.w||!o.h)continue;const w=o.w,h=o.h,hw=w/2,hh=h/2,bx=-w*.2,r=h*.38,wx=hw-r-2,ax0=-hw+4,ax1=bx-w*.18+4,b0=bx+w*.05;
 o.pr=[prim('r',-hw+w*.05,0,w*.05,h*.16),                 // blocco del contrappeso
  prim('r',(ax0+ax1)/2,0,(ax1-ax0)/2,h*.07),               // braccio del contrappeso
  prim('r',bx,-hh*.62,w*.2,h*.11),prim('r',bx,hh*.62,w*.2,h*.11),   // cingoli
  prim('r',bx,0,w*.17,hh*.5),                              // sovrastruttura con cabina
  prim('r',(b0+wx)/2,0,(wx-b0)/2,h*.09),                   // braccio della ruota
  prim('c',wx,0,r+6)];                                     // ruota con le tazze
 o.r=geom(o.pr,o.an||[]).r}}
// celle coperte da piazzali, parcheggi, piazzole... (m.flat con w,h o r): lì non vanno massi, crateri e macchie · xOnFlat: il cerchio (x,y,r) ne tocca una?
function xFlatMask(m){if(m._fm)return m._fm;const A=m._fm=new Uint8Array(GW*GH);
 for(const f of m.flat){if(f.x==null)continue;const R0=f.w&&f.h?Math.hypot(f.w,f.h)/2+20:f.r?f.r+20:0;if(!R0)continue;const c=Math.cos(f.a||0),n=Math.sin(f.a||0);
  for(let j=Math.max(0,(f.y-R0)/TC|0);j<=Math.min(GH-1,(f.y+R0)/TC|0);j++)for(let i=Math.max(0,(f.x-R0)/TC|0);i<=Math.min(GW-1,(f.x+R0)/TC|0);i++){const dx=i*TC+20-f.x,dy=j*TC+20-f.y;
   if(f.w&&f.h?Math.abs(dx*c+dy*n)<f.w/2+20&&Math.abs(-dx*n+dy*c)<f.h/2+20:Math.hypot(dx,dy)<f.r+20)A[j*GW+i]=1}}return A}
function xOnFlat(m,x,y,r){const A=xFlatMask(m),t=(px,py)=>{const i=px/TC|0,j=py/TC|0;return i>=0&&j>=0&&i<GW&&j<GH&&A[j*GW+i]};if(t(x,y))return true;for(let k=0;k<8;k++){const a=k*TAU/8;if(t(x+Math.cos(a)*r,y+Math.sin(a)*r))return true}return false}
// crateri (come sulla Luna): al massimo n, raggio da r0 a r1; con rocks i grandi hanno massi sul bordo
function xCraters(K,n,r0,r1,rocks){const{m,R,rr,ri}=K,out=[],free=(x,y,r)=>{for(let a=0;a<8;a++){const px=x+Math.cos(a*.785)*r,py=y+Math.sin(a*.785)*r;if(m.own[K.cell(px,py)]||onRoad(px,py,20)||wetCell(px,py))return false}return !m.own[K.cell(x,y)]&&!onRoad(x,y,r*.5)&&!xOnFlat(m,x,y,r)&&K.dS(x,y)>r+500};
 for(let t=0;t<n*5&&out.length<n;t++){const r=R()<.75?rr(r0,r0*3):rr(r0*3,r1),x=rr(r,WW-r),y=rr(r,WH-r);if(!free(x,y,r)||out.some(c=>Math.hypot(c.x-x,c.y-y)<(c.r+r)*.75))continue;
  out.push({x,y,r,s:ri(1,9999)});if(rocks&&r>150)for(let k=0,nk=ri(3,7);k<nk;k++){const a=R()*TAU,d=r*rr(.95,1.15);K.rock(x+Math.cos(a)*d,y+Math.sin(a)*d,rr(14,34))}}
 return out}
// macchie dalla forma libera fuori da siti, strade e acqua (zone lente, barriere coralline...): {x, y, r, b (blob), s}
function xBlobs(K,n,r0,r1){const{m,R,rr}=K,out=[];
 for(let t=0;t<n*8&&out.length<n;t++){const r=rr(r0,r1),x=rr(r+200,WW-r-200),y=rr(r+200,WH-r-200);if(K.dS(x,y)<r+600||Math.hypot(x-EXT[0],y-EXT[1])<r+250||m.own[K.cell(x,y)])continue;
  let ok=true;for(let k=0;k<12&&ok;k++){const a=k*TAU/12,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(m.own[K.cell(px,py)]||onRoad(px,py,30)||wetCell(px,py))ok=false}
  if(!ok||xOnFlat(m,x,y,r)||out.some(q=>Math.hypot(q.x-x,q.y-y)<q.r+r+80))continue;out.push({x,y,r,b:blob(R,x,y,r),s:(R()*9999)|0})}
 return out}
// pannelli solari attorno ai siti (prob = probabilità per sito), come sulla Luna
function xSolarNear(K,prob){const{m,R,rr}=K,free=(x,y,r)=>!m.own[K.cell(x,y)]&&!onRoad(x,y,r)&&clearAt(x,y,r*.6)&&K.dS(x,y)>r+500;
 for(const s of m.sites){if(R()>prob)continue;for(let t=0;t<20;t++){const a=R()*TAU,d=s.r+rr(80,260),x=s.x+Math.cos(a)*d,y=s.y+Math.sin(a)*d,w=rr(180,320),h=rr(110,180);if(free(x,y,Math.max(w,h)/2)){m.flat.push({k:'xsol',x,y,w,h,a:s.a||0});break}}}}
// punti sparsi lontani da siti, strade, acqua e partenza (bocche dei geyser, sorgenti di bolle)
function xSpots(K,n,r){const{m,rr}=K,out=[];for(let t=0;t<n*15&&out.length<n;t++){const x=rr(300,WW-300),y=rr(300,WH-300);
 if(m.own[K.cell(x,y)]||onRoad(x,y,r+30)||wetCell(x,y)||xOnFlat(m,x,y,r+20)||K.dS(x,y)<700||!clearAt(x,y,r)||out.some(q=>Math.hypot(q.x-x,q.y-y)<300))continue;out.push({x,y,s:K.ri(1,9999),L:rr(260,620)})}return out}
// CANYON di Marte: chiamata da genNature (AGmap.js) sulla griglia delle classi di quota (cl: 0 bassa, 1 media, 2 alta), prima che diventi M.E.
// Pochi canyon larghi da bordo a bordo con anse, più rami laterali ciechi: fondo a quota 0, una terrazza a quota 1, altopiano a quota 2 lungo i bordi.
// Mai sulla base di partenza né sull'estrazione. m.cany serve anche allo sfondo (dune sul fondo, marsGround).
function xCanyons(K,cl){const{m,R,rr,ri}=K,D=new Float32Array(GW*GH).fill(1e9);m.cany=[];
 const line=(a,b,w,mk)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=Math.max(8,Math.round(L/40)),nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L,p1=rr(0,TAU),p2=rr(0,TAU),pts=[];
   for(let i=0;i<=n;i++){const t=i/n,o=(Math.sin(t*7+p1)*260+Math.sin(t*19+p2)*70)*mk*Math.min(1,t*6,(1-t)*6);pts.push([a[0]+(b[0]-a[0])*t+nx*o,a[1]+(b[1]-a[1])*t+ny*o])}return{pts,w}},
  edge=()=>{const s=ri(0,3),u=rr(500,WW-500);return s==0?[u,-60]:s==1?[WW+60,u]:s==2?[u,WH+60]:[-60,u]},
  ok=c=>c.pts.every(q=>K.dS(q[0],q[1])>c.w/2+800&&!inBase(q[0],q[1],c.w/2+560)&&Math.hypot(q[0]-EXT[0],q[1]-EXT[1])>c.w/2+560);
 for(let i=0,n=0,N=ri(2,4);i<80&&n<N;i++){const a=edge(),b=edge();if(Math.hypot(a[0]-b[0],a[1]-b[1])<WW*.6)continue;const c=line(a,b,rr(260,440),1);if(ok(c)){m.cany.push(c);n++}}
 for(const c of m.cany.slice())for(let k=0,nb=ri(1,3);k<nb;k++){const p=c.pts[ri(4,c.pts.length-5)],an=R()*TAU,L=rr(800,1700),s=line(p,[p[0]+Math.cos(an)*L,p[1]+Math.sin(an)*L],rr(140,230),.45);if(ok(s))m.cany.push(s)}
 for(const c of m.cany){const R0=c.w/2+500;for(const p of c.pts){const i0=Math.max(0,(p[0]-R0)/TC|0),i1=Math.min(GW-1,(p[0]+R0)/TC|0),j0=Math.max(0,(p[1]-R0)/TC|0),j1=Math.min(GH-1,(p[1]+R0)/TC|0);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(i*TC+20-p[0],j*TC+20-p[1])-c.w/2,k=j*GW+i;if(d<D[k])D[k]=d}}}
 for(let k=0;k<GW*GH;k++){const d=D[k];if(d<0)cl[k]=0;else if(d<150)cl[k]=Math.min(cl[k],1);else if(d<480)cl[k]=2}}
// STAZIONE ORBITALE: il piano calpestabile è l'unione di siti, strade, piazzali, edifici, base di partenza, estrazione e zone di missione;
// tutto il resto è VUOTO (M.VD, come negli interni: conta come acqua profonda, nessuno ci cammina, l'Air ci vola sopra).
// Le parti staccate si collegano alla piattaforma della base con passerelle dritte. Le stesse forme servono alla maschera e alla pittura del ponte (orbGround).
// forme: {k:'c',x,y,r} cerchio · {k:'r',x,y,w,h,a} rettangolo ruotato · {k:'l',pts,w,cw} striscia lungo una polilinea (cw: passerella)
// misure del piano calpestabile della stazione orbitale. Valori singoli: per tutti i profili · liste: un valore per profilo (Metropoli, Urbana, Media, Rurale, Selvaggia),
// tarati per avere circa il 25% di vuoto in più rispetto alla prima versione (vuoto medio: 21%, 30%, 43%, 52%, 65% della mappa)
// sr: frazione del raggio dei siti · sm: margine dei siti · rw / rs: larghezza in più delle strade principali / interne ai siti · bm: margine attorno agli edifici · fm: margine dei piazzali
// cf, ff: minimi di city e fill del profilo · cd: scala della grandezza delle città · ke: quota di piazzali senza edifici che restano piattaforma
const XORB={sr:[.72,.6,.5,.45,.4],sm:30,rw:45,rs:40,bm:34,fm:40,ke:[1,.66,.35,.3,.15]};
// valore del parametro per il profilo della mappa (un valore per ogni voce di PROFILES: Metropoli, Urbana, Media, Rurale, Selvaggia)
// stazione orbitale: frazione di piattaforme (siti ed edifici sparsi) rispetto alla città normale, per densità (Metropoli … Selvaggia)
const xOrbK=(k,P)=>{const v=XORB[k],i=PROFILES.findIndex(q=>q.n==P.n);return v[clamp(i<0?2:i,0,v.length-1)]};
const XORB_FL=new Set(['slab','pslab','lot','park','vpark','field','yard','motorpool','range','basins','stockpile','launchpad','drydock','court','pool']);
function xOrbStamp(V,s){const cells=(x0,y0,x1,y1,f)=>{for(let j=Math.max(0,Math.floor(y0/TC));j<=Math.min(GH-1,Math.floor(y1/TC));j++)for(let i=Math.max(0,Math.floor(x0/TC));i<=Math.min(GW-1,Math.floor(x1/TC));i++)if(f(i*TC+TC/2,j*TC+TC/2))V[j*GW+i]=0};
 if(s.k=='c')cells(s.x-s.r,s.y-s.r,s.x+s.r,s.y+s.r,(x,y)=>Math.hypot(x-s.x,y-s.y)<s.r);
 else if(s.k=='r'){const c=Math.cos(s.a),n=Math.sin(s.a),R0=Math.hypot(s.w,s.h)/2,cr=Math.min(s.w/2,s.h/2,34),hw=s.w/2-cr,hh=s.h/2-cr;cells(s.x-R0,s.y-R0,s.x+R0,s.y+R0,(x,y)=>{const dx=x-s.x,dy=y-s.y,u=Math.abs(dx*c+dy*n)-hw,v=Math.abs(-dx*n+dy*c)-hh;if(u<=0||v<=0)return u<=cr&&v<=cr;return u*u+v*v<=cr*cr})}
 else if(s.k=='p'){const b=xShapeBB(s),Q=s.pts;cells(b[0],b[1],b[2],b[3],(x,y)=>{let ins=false;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const a=Q[i],c=Q[j];if((a[1]>y)!==(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])ins=!ins}return ins})}   // poligono (scafi delle navi in costruzione)
 else{const h=s.w/2,P=s.pts;for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1],vx=b[0]-a[0],vy=b[1]-a[1],L2=vx*vx+vy*vy||1;
  cells(Math.min(a[0],b[0])-h,Math.min(a[1],b[1])-h,Math.max(a[0],b[0])+h,Math.max(a[1],b[1])+h,(x,y)=>{const t=clamp(((x-a[0])*vx+(y-a[1])*vy)/L2,0,1);return Math.hypot(x-a[0]-vx*t,y-a[1]-vy*t)<h})}}}
// STAZIONE ORBITALE: PIATTAFORME AFFIANCATE. Dove il bordo esterno (la fascia gialla e nera) corre libero per più di XAMP.len px, senza altre piattaforme davanti,
// può nascere una piattaforma più piccola attaccata a quel tratto: le due forme si fondono, quindi in mezzo il bordo sparisce e si passa a piedi.
// Il contorno si ricava dalla distanza dalle forme del ponte (xOrbSd) su una griglia, a tratti concatenati. Generatore proprio (dal seed): host e client uguali
// Quello che decide quante ne nascono è la probabilità p: lo spazio non basta quasi mai a impedirle, perché la misura si adatta (si parte da quella estratta e si riduce finché ci sta)
// len: lunghezza minima del tratto e passo dei tentativi · max: tentativi al massimo per tratto · p: probabilità di ogni tentativo, per densità (Metropoli … Selvaggia)
// vuoto: spazio libero minimo davanti al bordo · w: larghezza lungo il bordo [min,max] · quota: parte del tratto che può occupare · h: sporgenza [min,max] · gap: distanza minima dalle altre piattaforme
const XAMP={len:300,max:9,p:[.8,.6,.4,.24,.2],vuoto:320,w:[280,1700],quota:.95,h:[200,480],gap:100,mini:[150,110]};
// mini: misure minime [lungo il bordo, sporgenza] delle piattaforme piccole, quando lo spazio non basta per le altre: nascono anche negli spazi stretti fra un quartiere e l'altro (vuoto vale solo per quelle grandi)
function xOrbAmp(K,P){const m=K.m,R=rng((m.seed^0x0A3F17C5)>>>0),rr=(a,b)=>a+R()*(b-a),X=XAMP,A=m.orb.amp=[],G=40,di=clamp(PROFILES.findIndex(q=>q.n==K.PROF.n),0,X.p.length-1),pk=X.p[di],vu=X.vuoto,av=X.gap;
 for(const s of P)s.bb=xShapeBB(s);const T={orb:{plat:P}};xOrbIx(T);const ix=T.orb.ix;
 // distanza dalla piattaforma più vicina (negativa = sopra una piattaforma), al massimo d
 const sd=(x,y,d)=>{let b=d;const i1=Math.floor((x+d)/ORB_B),j1=Math.floor((y+d)/ORB_B);for(let j=Math.floor((y-d)/ORB_B);j<=j1;j++)for(let i=Math.floor((x-d)/ORB_B);i<=i1;i++){const L=ix.get(j*4096+i);if(L)for(const e of L){const v=xOrbSd(e,x,y);if(v<b)b=v}}return b};
 // 1) contorno dell'unione delle forme: linea di distanza 0 sulla griglia (marching squares), segmenti concatenati in anelli
 const nx=Math.ceil(WW/G)+1,ny=Math.ceil(WH/G)+1,F=new Float32Array(nx*ny);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let b=38;const L=ix.get(Math.floor(j*G/ORB_B)*4096+Math.floor(i*G/ORB_B));if(L)for(const e of L){const v=xOrbSd(e,i*G,j*G);if(v<b)b=v}F[j*nx+i]=b||.01}
 const E=new Map(),nxt=new Map(),pt=(i,j,i2,j2)=>{const a=F[j*nx+i],b=F[j2*nx+i2],k=i2>i?(j*nx+i)*2:(j*nx+i)*2+1;if(!E.has(k)){const t=a/(a-b);E.set(k,[(i+(i2-i)*t)*G,(j+(j2-j)*t)*G])}return k};
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=F[j*nx+i]<0,b=F[j*nx+i+1]<0,c=F[(j+1)*nx+i+1]<0,d=F[(j+1)*nx+i]<0,n=(a?1:0)|(b?2:0)|(c?4:0)|(d?8:0);if(!n||n==15)continue;
  const N=()=>pt(i,j,i+1,j),O=()=>pt(i+1,j,i+1,j+1),S=()=>pt(i,j+1,i+1,j+1),W=()=>pt(i,j,i,j+1),go=(p,q)=>nxt.set(p,q);   // verso: ponte a destra, vuoto a sinistra
  if(n==1)go(N(),W());else if(n==2)go(O(),N());else if(n==3)go(O(),W());else if(n==4)go(S(),O());else if(n==6)go(S(),N());else if(n==7)go(S(),W());else if(n==8)go(W(),S());
  else if(n==9)go(N(),S());else if(n==11)go(O(),S());else if(n==12)go(W(),O());else if(n==13)go(N(),O());else if(n==14)go(W(),N());else if(n==5){go(N(),O());go(S(),W())}else{go(O(),S());go(W(),N())}}
 const used=new Set(),loops=[];for(const k0 of nxt.keys()){if(used.has(k0))continue;const L=[];let k=k0;while(k!=null&&!used.has(k)){used.add(k);L.push(E.get(k));k=nxt.get(k)}if(L.length>20)loops.push({L,cl:k===k0})}
 // 2) tratti liberi: ogni punto guarda in fuori fino a vu · piccole interruzioni (3 punti) non spezzano il tratto
 const cand=[];
 for(const{L,cl}of loops){const n=L.length,at=i=>cl?L[((i%n)+n)%n]:L[clamp(i,0,n-1)],fr=L.map((p,i)=>{const a=at(i-3),b=at(i+3),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l;let ox=uy,oy=-ux;if(sd(p[0]+ox*30,p[1]+oy*30,40)<sd(p[0]-ox*30,p[1]-oy*30,40)){ox=-ox;oy=-oy}
   for(const[d,q]of[[Math.min(120,X.mini[1]+30),Math.min(70,X.mini[1]*.45)],[X.mini[1]+av*.6,av*.6]]){const x=p[0]+ox*d,y=p[1]+oy*d;if(x<50||y<50||x>WW-50||y>WH-50||sd(x,y,q+1)<q)return 0}return 1});
  for(let i=0;i<n;i++)if(!fr[i]){let k=1;while(k<=3&&!(cl?fr[(i+k)%n]:fr[i+k]))k++;if(k<=3&&(cl?fr[(i-1+n)%n]:fr[i-1]))fr[i]=1}
  let s0=0;if(cl){s0=fr.indexOf(0);if(s0<0)s0=0}
  for(let i=0;i<n;){const a=at(s0+i);if(!fr[cl?(s0+i)%n:i]){i++;continue}const Q=[a];let l=0,k=i+1;for(;k<n&&fr[cl?(s0+k)%n:k];k++){const p=at(s0*(cl?1:0)+k),q=Q[Q.length-1];l+=Math.hypot(p[0]-q[0],p[1]-q[1]);Q.push(p)}if(l>X.len)cand.push({Q,l});i=k}}
 // 3) per ogni tratto (uno ogni len px): si tira a sorte, poi si cerca un pezzo abbastanza dritto dove la piattaforma ci sta
 m.orb.ampN=[0,0,0];   // tentativi, sorteggi riusciti, piattaforme nate (per i controlli)
 for(const{Q,l}of cand)for(let z=0,nz=Math.min(X.max,Math.floor(l/X.len));z<nz;z++){m.orb.ampN[0]++;if(R()>pk)continue;m.orb.ampN[1]++;
  const S=[0];for(let i=1;i<Q.length;i++)S.push(S[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]));
  const NT=90,W0=Math.min(X.w[0],X.mini[0]),wM=Math.max(W0,Math.min(X.w[1],l*X.quota)),e0=R(),wx=e0<.4?rr(Math.min(X.w[0],wM),Math.min(520,wM)):e0<.75?rr(Math.min(420,wM),Math.min(900,wM)):rr(wM*.8,wM),hx=rr(X.h[0],X.h[1])*(wx<420?.8:1);   // 40% piccole · 35% medie · 25% lunghe quasi quanto il tratto
  for(let t=0;t<NT;t++){const f0=1-.8*t/NT,w=Math.max(t<NT/2?X.w[0]:W0,wx*f0),h0=Math.max(X.h[0],hx*(1-.6*t/NT)),mg=w/2+l*(1-X.quota)/2;if(mg*2>l+1)continue;const sc=t<NT/3?clamp(l*(z+R())/nz,mg,l-mg):mg+R()*(l-2*mg);   // prima nella sua parte del tratto, poi ovunque
   let i0=0,i1=Q.length-1;while(S[i0+1]<sc-w/2)i0++;while(S[i1-1]>sc+w/2)i1--;const a=Q[i0],b=Q[i1],cl2=Math.hypot(b[0]-a[0],b[1]-a[1]);if(cl2<w*.84)continue;
   const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2,ux=(b[0]-a[0])/cl2,uy=(b[1]-a[1])/cl2;let ox=uy,oy=-ux;if(sd(cx+ox*140,cy+oy*140,150)<sd(cx-ox*140,cy-oy*140,150)){ox=-ox;oy=-oy}
   let lo=1e9,hi=-1e9;for(let i=i0;i<=i1;i++){const v=(Q[i][0]-cx)*ox+(Q[i][1]-cy)*oy;lo=Math.min(lo,v);hi=Math.max(hi,v)}if(hi-lo>70+w*.07)continue;   // bordo troppo curvo per questa larghezza
   const W=(u,v)=>[cx+ux*u+ox*v,cy+uy*u+oy*v],hw=w/2,big=w>=X.w[0]&&t<NT/2;let fr=hi+60;   // fr: fin dove davanti è libero (con la distanza gap dalle altre piattaforme)
   scan:for(let v=hi+60;v<hi+h0+av+1;v+=30){for(let u=-hw-av;u<=hw+av;u+=35){const p=W(u,v);if(p[0]<50||p[1]<50||p[0]>WW-50||p[1]>WH-50||sd(p[0],p[1],30)<(Math.abs(u)<hw?25:5))break scan}fr=v}
   const h=Math.min(h0,fr-av-hi),ok=h>=(big?Math.min(X.h[0],vu-av):X.mini[1]);const v0=lo-44,v1=hi+h;
   if(!ok)continue;const vic=(x,y,d)=>{const dx=x-cx,dy=y-cy,u=Math.max(0,Math.abs(dx*ux+dy*uy)-hw),q=dx*ox+dy*oy,v=Math.max(0,v0-q,q-v1);return Math.hypot(u,v)<d};
   if(m.obs.some(o=>o.vuoto&&!o.dead&&vic(o.x,o.y,o.r+50))||(K.scafi||[]).some(q=>[-.5,-.25,0,.25,.5].some(k=>vic(q.x+Math.cos(q.a)*q.L*k,q.y+Math.sin(q.a)*q.L*k,q.W*.6+70))))continue;   // ali solari, navette attraccate e scafi nel bacino
   // sagoma: rettangolo smussato, a semicerchio, a trapezio, a gradino (le piccole sempre smussate: gli edifici ci stanno meglio)
   const f=w<420?R()*.4:R(),k=Math.min(110,h*.3,w*.18),fl=R()<.5?1:-1,q=f<.4?[[-hw,v0],[hw,v0],[hw,v1-k],[hw-k,v1],[k-hw,v1],[-hw,v1-k]]:f<.62?[[-hw,v0],...Array.from({length:11},(_,i)=>{const e=Math.PI*(1-i/10);return[Math.cos(e)*hw,hi+20+Math.sin(e)*(h-20)]}),[hw,v0]]
    :f<.82?[[-hw,v0],[hw,v0],[hw*.94,hi+h*.3],[hw*.64,v1],[-hw*.64,v1],[-hw*.94,hi+h*.3]]:[[-hw,v0],[hw,v0],[hw,hi+h*.52],[hw*.12,hi+h*.52],[hw*.12-50,hi+h*.52+50],[hw*.12-50,v1],[-hw,v1]].map(p=>[p[0]*fl,p[1]]);
   const s={k:'p',pl:1,amp:1,pts:q.map(p=>W(p[0],p[1]))};s.bb=xShapeBB(s);P.push(s);T.orb.plat=P;const e={k:3,pts:s.pts,pl:1};
   for(let j=Math.floor((s.bb[1]-38)/ORB_B);j<=Math.floor((s.bb[3]+38)/ORB_B);j++)for(let i=Math.floor((s.bb[0]-38)/ORB_B);i<=Math.floor((s.bb[2]+38)/ORB_B);i++){const kk=j*4096+i;let L=ix.get(kk);if(!L)ix.set(kk,L=[]);L.push(e)}   // le prossime la vedono
   m.orb.ampN[2]++;A.push({cx,cy,ux,uy,ox,oy,w,v0:hi,v1,a:Math.atan2(uy,ux),s});break}}}
// ARREDO delle piattaforme affiancate, dopo la pista della base: ognuna ha un tema, quelle lunghe si dividono in settori con temi diversi · fra il ponte grande e gli oggetti resta sempre una fascia libera
function xOrbAmpDress(K){const{m}=K,R=rng((m.seed^0x51D2B7E9)>>>0),rr=(a,b)=>a+R()*(b-a),ri=(a,b)=>a+(R()*(b-a+1)|0),pick=a=>a[R()*a.length|0];let last='';
 const TH=['citta','citta','citta','merci','scalo','energia','cisterne','serre','antenne','moduli'],TP=['citta','citta','citta','merci','serre','cisterne','moduli'];   // TH: temi · TP: temi delle piattaforme piccole (chi è ripetuto esce più spesso)
 for(const q of m.orb.amp||[]){
  // recinzione del quartiere lungo l'attacco: via, altrimenti dalla piattaforma grande non si entrerebbe
  for(const o of qobs(q.cx,q.cy,q.w/2+160,[]))if(o.ty=='wall'&&o.pal!==PAL_CWALL){const dx=o.x-q.cx,dy=o.y-q.cy;if(Math.abs(dx*q.ux+dy*q.uy)<q.w/2-24&&Math.abs(dx*q.ox+dy*q.oy)<130)o.dead=1}
  q.t=[];for(let z=0,nz=Math.max(1,Math.round(q.w/600));z<nz;z++){
  const qw=q.w/nz,uc=(z-(nz-1)/2)*qw,W=(u,v)=>[q.cx+q.ux*(u+uc)+q.ox*v,q.cy+q.uy*(u+uc)+q.oy*v],h=q.v1-q.v0,b0=q.v0+Math.min(78,h*.3),b1=q.v1-26,hw=qw/2,mid=(b0+b1)/2,L0=qw<420||h<270?TP:TH;let t=pick(L0);if(t==last)t=pick(L0);last=t;q.t.push(t);
  const inP=(x,y,r)=>{const e={k:3,pts:q.s.pts};return xOrbSd(e,x,y)<-r},
   free=(x,y,r,g)=>inP(x,y,r+4)&&!onRoad(x,y,r+30)&&!qobs(x,y,r+g+120,[]).some(o=>!o.dead&&Math.hypot(o.x-x,o.y-y)<o.r+r+g),
   put=(k,u,v,w,hh,g,a)=>{const D=XK[k]||{},sh=D.c?'circle':'rect';if(D.c)w=hh=Math.max(w,hh);const G=bgeom(sh,w,hh),p=W(u,v),an=q.a+(a||0);if(!free(p[0],p[1],D.c?w/2:Math.min(G.r,Math.max(w,hh)*.5),g==null?30:g))return null;
    return K.addO({t:'b',ty:'prop',shape:sh,th:k,x:p[0],y:p[1],w,h:hh,a:an,c:Math.cos(an),s:Math.sin(an),r:G.r,pr:G.pr,an:G.an,hp:D.hp||200,m:D.hp||200,v:ri(0,3),sd:ri(1,99999),pal:0,nfz:1})},
   grid=(du,dv,f)=>{const nu=Math.max(1,Math.floor((qw-60)/du)),nv=Math.max(1,Math.floor((b1-b0)/dv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)f((i-(nu-1)/2)*du,b0+dv/2+j*((b1-b0)/nv),i,j)},
   sparsi=(L,n)=>{for(let k=0,z=0;k<60&&z<n;k++){const e=pick(L);if(put(e[0],rr(-hw+40,hw-40),rr(b0,b1),e[1],e[2],26,rr(-.5,.5)))z++}},pav=(u,v,w,hh,ty)=>{const p=W(u,v),in4=()=>[[-1,-1],[1,-1],[1,1],[-1,1]].every(([i,j])=>{const z=W(u+i*w/2,v+j*hh/2);return inP(z[0],z[1],6)});for(let k=0;k<9&&!in4();k++){w*=.9;hh*=.94}if(!in4())return;m.flat.push({k:'slab',t:ty||0,x:p[0],y:p[1],w,h:hh,a:q.a,soft:1,tn:ri(0,5),st:ri(0,4)})};
  if(t=='citta'){pav(0,mid,qw*.86,(b1-b0)*.94);const pl=[pick(PAL_CITY),pick(PAL_CITY)],kz=K.K0||K,ns=kz.noSlab,D=b1-b0,nv=D>=300?2:1,nu0=clamp(Math.floor(qw/rr(140,190)),2,4);kz.noSlab=1;let n=0;   // piccolo isolato: da due a otto edifici come in città, col loro piazzale
   for(let k=0;k<4&&!n;k++)for(let j=0,nu=k<3?nu0:1;j<nv;j++)for(let i=0;i<nu;i++){if(n>1&&R()<.12)continue;const du=qw*.88/nu,dv=D/nv,w=Math.max(70,clamp(du*rr(.66,.8),84,190)*(1-k*.1)),z=Math.max(70,clamp(dv*rr(.72,.92),76,170)*(1-k*.1)),p=W((i-(nu-1)/2)*du,b0+dv*(j+.5));
     if([[-1,-1],[1,-1],[1,1],[-1,1]].every(([a,b])=>{const c=W((i-(nu-1)/2)*du+a*w/2,b0+dv*(j+.5)+b*z/2);return inP(c[0],c[1],-8)})&&K.addB(p[0],p[1],w,z,q.a,pick(['rect','rect','L','U','square','oct','H']),true,false,'house',pl,1,0,1))n++}
   kz.noSlab=ns;sparsi([['crate',38,38],['toolcart',42,28],['barrels',48,48],['drone',40,40]],ri(0,3))}
  else if(t=='merci'){pav(0,mid,qw*.72,(b1-b0)*.74);grid(178,104,(u,v)=>{if(R()<.8)R()<.7?put('cont',u,v,130,52,24):put('crates',u,v,66,66,24)});sparsi([['crate',40,40],['barrels',48,48],['maglock',72,50],['drone',40,40]],ri(3,6))}
  else if(t=='scalo'){const n=qw>620?2:1;for(let i=0;i<n;i++){const w=Math.min(200,h*.62),u=(i-(n-1)/2)*Math.max(280,qw*.4),o=put('shuttle',u,mid,w,w*.6,40,XH*ri(0,3));if(o&&m.orb.pads)m.orb.pads.push({x:o.x,y:o.y,r:w*.56,a:o.a,n:m.orb.pads.length+1})}sparsi([['fuelc',96,42],['toolcart',42,28],['crates',64,64],['gen',104,66],['barrels',48,48]],ri(4,7))}
  else if(t=='energia'){grid(150,96,(u,v)=>{if(Math.abs(u)>70||h<330)put('pannello',u,v,112,52,20)});put('collettore',0,mid,96,96,24);put('gen',-hw*.5,b0+14,104,60,20);put('gen',hw*.5,b0+14,104,60,20)}
  else if(t=='cisterne'){const L=[];pav(0,mid,qw*.66,(b1-b0)*.7);grid(128,122,(u,v)=>{const p=W(u,v),z=rr(72,92);if(R()<.85&&free(p[0],p[1],z/2,26)){const o=K.addX(p[0],p[1],z,z,0,'tank',2,{gap:10,o:{v:ri(0,1)}});if(o)L.push(p)}});for(let i=1;i<L.length;i++)if(Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1])<150)m.flat.push({k:'pipe',pts:[L[i-1],L[i]],w:8});sparsi([['barrels',48,48],['fuelc',96,42],['toolcart',42,28]],ri(2,5))}
  else if(t=='serre'){grid(170,88,(u,v)=>put('serra',u,v,132,46,28));sparsi([['crate',38,38],['toolcart',42,28]],ri(2,4))}
  else if(t=='antenne'){pav(0,mid,qw*.5,(b1-b0)*.7);const n=qw>600?3:2;for(let i=0;i<n;i++)put('parabola',(i-(n-1)/2)*qw*.3,mid+(i%2?-1:1)*h*.06,rr(96,124),0,34);sparsi([['gen',104,66],['drone',40,40],['crates',64,64],['maglock',72,50]],ri(3,6))}
  else{pav(0,mid,qw*.78,(b1-b0)*.8);const pl=pick(PAL_IND),kz=K.K0||K,ns=kz.noSlab;kz.noSlab=1;grid(176,150,(u,v)=>{const p=W(u,v),w=rr(112,146),z=rr(96,118);if(R()<.85&&inP(p[0],p[1],Math.hypot(w,z)/2-14))K.addB(p[0],p[1],w,z,q.a,pick(['rect','oct','rect','hex','square']),true,false,'house',[pl],1,0,0)});kz.noSlab=ns;sparsi([['crates',64,64],['gen',104,66],['barrels',48,48],['drone',40,40]],ri(3,5))}}}}
// STAZIONE ORBITALE: RIPARI. Merci e attrezzature lungo i marciapiedi delle strade di collegamento e delle passerelle, e nei piazzali rimasti vuoti,
// perché chi si sposta a terra trovi sempre qualcosa dietro cui nascondersi. Carreggiata e passaggi restano liberi. Generatore proprio (dal seed): host e client uguali
// via: ogni quanti px un gruppo lungo le strade [min,max] · viaP: probabilità di ogni gruppo · vuoto: nei piazzali si riempie dove il riparo più vicino dista più di così [min,max], estratto per quartiere · bordo: distanza minima dal vuoto · max: tetto degli ostacoli aggiunti
// lontano: ultimo passaggio, dove il riparo più vicino dista ancora più di così ne nasce un altro (più basso = più ostacoli) · corsia: spazio libero minimo fra un ostacolo nuovo e gli altri oggetti
// passa: raggi dei corpi che devono poter passare accanto a ogni ostacolo nuovo (18 = mech · 26 = carri e Colosso · 32 = il nemico di terra più grosso, il Behemoth) · passaR: lo stesso per le stazioni a ruota (più indulgente, così i ripari ci stanno: in qualche punto un carro deve girare dall'altra parte o sparare all'ostacolo)
// casa / muro: negli spiazzi, probabilità che il riparo sia un piccolo edificio o un muro ad angolo invece delle merci · piu: tetto degli ostacoli aggiunti da ruote e ultimo passaggio
// ruota: stazioni a ruota (schema orbRuota in AGcity.js), probabilità di ogni riparo su [raggi, fascia esterna dell'anello, fascia interna, mozzo]
const XRIP={via:[95,165],viaP:.85,vuoto:[78,112],bordo:78,max:900,lontano:88,corsia:44,passa:[18,26,32],passaR:[18],casa:.3,muro:.3,piu:420,ruota:[1,.9,.75,.8]};
function xOrbRip(K){const{m}=K,LT=K.lotti||[];const R=rng((m.seed^0x2B7E1516)>>>0),rr=(a,b)=>a+R()*(b-a),ri=(a,b)=>a+(R()*(b-a+1)|0),pick=a=>a[R()*a.length|0],_q=[];let tot=0;
 const O=baseXY(0,0),U=baseXY(1,0),Z=baseXY(0,1),base=(x,y)=>{const dx=x-O[0],dy=y-O[1],u=dx*(U[0]-O[0])+dy*(U[1]-O[1]),v=dx*(Z[0]-O[0])+dy*(Z[1]-O[1]);return u<780&&v<780||u<1640&&v<400||v<1640&&u<400};   // base e piste: le arreda già xOrbPad
 const NO=new Set(['pad','lot','motorpool','vpark','launchpad','drydock','court','pool','solarArray','ventBunker','park','veh','range','basins','stockpile','arena','transformer']),fl=m.flat.filter(f=>f.x!=null&&(NO.has(f.k)||f.k=='slab'&&f.t==4&&Math.max(f.w,f.h)>3.2*Math.min(f.w,f.h))),pads=m.orb.pads||[];
 // disegni a terra da non coprire: parcheggi, piazzole, bacini, cumuli, mezzi dipinti e pista dell'aeroporto
 const suFlat=(x,y,r)=>fl.some(f=>{const dx=x-f.x,dy=y-f.y;if(f.w&&f.h){const c=Math.cos(f.a||0),s=Math.sin(f.a||0);return Math.abs(dx*c+dy*s)<f.w/2+r&&Math.abs(-dx*s+dy*c)<f.h/2+r}return Math.hypot(dx,dy)<(f.k=='veh'?(f.r||16)*.8:f.r||40)+r})||pads.some(q=>Math.hypot(q.x-x,q.y-y)<q.r+r);
 const zona=(x,y,r)=>base(x,y)||Math.hypot(x-START[0],y-START[1])<330+r||Math.hypot(x-EXT[0],y-EXT[1])<EXT_R+70+r||(m.keep||[]).some(k=>Math.hypot(k.x-x,k.y-y)<k.r+r+10);   // partenza, estrazione e radure delle missioni: libere
 const dist=(x,y,d)=>{let b=d;for(const o of qobs(x,y,d+20,_q)){if(o.dead||o.vuoto||o.t!='b')continue;if(Math.hypot(o.x-x,o.y-y)-o.r>b)continue;const l=toLocal(o,x,y);b=Math.min(b,bsd(o,l[0],l[1]))}return b};   // distanza dal riparo più vicino (al massimo d)
 // un pezzo: gap = distanza minima dagli altri oggetti (ex: quelli dello stesso gruppo, che possono stare attaccati) · dv = quanto può sporgere verso il bordo
 const put=(k,x,y,w,h,a,gap,ex,dv,st,ok)=>{const D=XK[k]||{},sh=D.c?'circle':'rect';if(D.c)w=h=Math.max(w,h);const c=Math.cos(a),s=Math.sin(a),P=[[0,0],[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1],[-1,0],[1,0]].map(([i,j])=>[x+i*w/2*c-j*h/2*s,y+i*w/2*s+j*h/2*c]);
  if(tot>=XRIP.max||zona(x,y,Math.max(w,h)/2))return null;for(const p of P)if(xVoid(p[0],p[1],dv)||onRoad(p[0],p[1],st)||suFlat(p[0],p[1],4))return null;
  const G=bgeom(sh,w,h);for(const p of P)if(qobs(p[0],p[1],gap+20,_q).some(o=>{if(o.dead||o.t!='b'||ex&&ex.includes(o))return false;const l=toLocal(o,p[0],p[1]);return bsd(o,l[0],l[1])<gap}))return null;
  if(ex)for(const o of ex)if(P.some(p=>{const l=toLocal(o,p[0],p[1]);return bsd(o,l[0],l[1])<3})||Math.hypot(o.x-x,o.y-y)<(Math.min(o.w,o.h)+Math.min(w,h))/2)return null;
  if(ok&&!ok(x,y,w,h,a))return null;   // ok: ultimo controllo (seconda parte: non chiudere passaggi)
  const o={t:'b',ty:'prop',shape:sh,th:k,x,y,w,h,a,c,s,r:G.r,pr:G.pr,an:G.an,hp:D.hp||100,m:D.hp||100,v:ri(0,3),sd:ri(1,99999),pal:0,rip:1};K.addO(o);tot++;if(ex)ex.push(o);return o};
 // 1) STRADE E PASSERELLE: gruppi bassi e lunghi appoggiati al parapetto, un lato alla volta (dall'altra parte si passa sempre) · fra la carreggiata e gli oggetti resta la striscia dei pedoni
 const FILA=[[['cont',88,28]],[['crates',30,28],['crate',26,26],['crates',30,28]],[['barrier',62,18],['barrier',62,18]],[['gen',48,28],['barrels',28,28]],[['cargo',30,28],['cargo',30,28],['crate',24,24]],[['fuelc',56,26],['barrels',28,28]],[['maglock',46,28],['crate',26,26]],[['cont',66,28],['crates',30,28]],[['barrels',28,28],['barrier',62,18],['crate',26,26]]];
 const lungo=(pts,hw,bd,m0)=>{const S=[0];for(let i=1;i<pts.length;i++)S.push(S[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const L=S[S.length-1],at=d=>{let i=0;while(i<S.length-2&&S[i+1]<d)i++;const f=(d-S[i])/(S[i+1]-S[i]||1),a=pts[i],b=pts[i+1];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[1]-a[1],b[0]-a[0])]};
  let sd=R()<.5?1:-1,last=null;for(let d=m0+rr(0,40);d<L-m0;){let F=pick(FILA);if(F===last)F=pick(FILA);last=F;const len=F.reduce((t,e)=>t+e[1]+5,0);
   if(R()<XRIP.viaP&&d+len<L-m0){const p=at(d+len/2),p0=at(d),p1=at(d+len);let g=null;
    if(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])>len*.97)for(const lato of[sd,-sd]){g=[];let u=-len/2;for(const[k,w,h]of F){const uu=u+w/2,vv=lato*(hw+13+h/2),c=Math.cos(p[2]),s=Math.sin(p[2]);u+=w+5;put(k,p[0]+c*uu-s*vv,p[1]+s*uu+c*vv,w,h,p[2]+(lato>0?0:Math.PI)+rr(-.03,.03),42,g,bd,8)}if(g.length){sd=-lato;break}}}
   d+=len+rr(XRIP.via[0],XRIP.via[1])}};
 for(const rd of m.roads)if(rd.pts.length>1)lungo(rd.pts,rd.w/2,-4,60);
 for(const s of m.orb.plat)if(s.cw)lungo(s.pts,24,-4,50);
 // 2) PIAZZALI: si cercano i punti più lontani da ogni riparo e ci nasce un gruppo; poi si ricontrolla, finché non restano spiazzi scoperti
 const GR=[a=>[['cont',0,0,130,52,0],['crates',-34,54,58,48,0],['crate',24,48,38,36,.2],['barrels',86,16,40,40,0]],a=>[['cont',0,0,130,52,0],['cont',92,40,130,52,Math.PI/2],['crate',30,52,38,38,.1]],
  a=>[['crates',0,0,64,64,0],['crate',55,-8,40,40,.15],['crate',8,56,38,38,-.2],['barrels',-56,10,42,42,0]],a=>[['gen',0,0,104,66,0],['barrels',78,-10,44,44,0],['fuelc',-6,58,86,38,0]],
  a=>[['barrier',0,-34,96,24,0],['barrier',62,22,96,24,Math.PI/2],['ammo',4,8,50,34,0]],a=>[['cargo',0,0,66,66,0],['cargo',72,6,60,60,.08],['maglock',4,60,66,44,0]],
  a=>[['mechbay',0,0,88,88,0],['toolcart',68,20,44,30,.3],['crates',-6,74,56,46,0]],a=>[['crates',0,0,64,60,0],['barrier',-70,0,90,24,Math.PI/2],['barrels',50,30,40,40,0]]];
 const lot=(x,y)=>{let b=null,bd=1e9;for(const L of LT){const d=Math.hypot(L.x-x,L.y-y);if(d<bd){bd=d;b=L}}return b},soglia=new Map(),PT=[],G=34;
 for(let y=100;y<WH-100;y+=G)for(let x=100;x<WW-100;x+=G)if(!xVoid(x,y,0)&&!zona(x,y,40)&&!xVoid(x,y,XRIP.bordo)&&!onRoad(x,y,52)&&!m.orb.plat.some(s=>s.ship&&cPtIn(s.pts,x,y)))PT.push([x+rr(-9,9),y+rr(-9,9),R()]);
 PT.sort((a,b)=>a[2]-b[2]);let lg=null;
 for(const p of PT){if(tot>=XRIP.max)break;const L=lot(p[0],p[1]);let t=soglia.get(L);if(t==null)soglia.set(L,t=rr(XRIP.vuoto[0],XRIP.vuoto[1]));if(dist(p[0],p[1],t+1)<=t)continue;
  let F=pick(GR);if(F===lg)F=pick(GR);lg=F;const a=(L?L.a:0)+ri(0,3)*XH,c=Math.cos(a),s=Math.sin(a),g=[];for(const[k,u,v,w,h,da]of F(a))if(g.length||k===F(a)[0][0])put(k,p[0]+u*c-v*s,p[1]+u*s+v*c,w,h,a+da+rr(-.03,.03),44,g,34,30)}
 const n12=tot;tot=0;xOrbRip2(K,{put,dist,zona,suFlat,GR,lot,piu:()=>tot<XRIP.piu});m.orb.rip=n12+tot;m.orb.rip2=tot}
// RIPARI, seconda parte (generatore proprio: quello che c'era già non si sposta): 3) stazioni a ruota · 4) ovunque il riparo più vicino sia ancora lontano.
// Gli oggetti stanno appoggiati al bordo della piattaforma, così accanto resta sempre una corsia larga per grunt, mech e veicoli
function xOrbRip2(K,F){const{m}=K,{dist,zona,suFlat,GR,lot,piu}=F,X=XRIP,R=rng((m.seed^0x5E1D93A7)>>>0),rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0],_q=[],BD=-3;   // BD: di quanto l'oggetto resta dentro il bordo esterno
 // un oggetto nuovo non deve chiudere passaggi: attorno a lui, dove prima un corpo di raggio X.passa (ognuno dei valori) andava da una parte all'altra deve riuscirci ancora
 const PM=Math.max(...X.passa),D1=new Float32Array(2500),D2=new Float32Array(2500),L1=new Int16Array(2500),L2=new Int16Array(2500),SK=[],_ob=[];
 const zone=(D,Q,n,r)=>{const sz=[0];Q.fill(0,0,n*n);for(let k0=0;k0<n*n;k0++){if(D[k0]<r||Q[k0])continue;const id=sz.length;let t=0;SK.length=0;SK.push(k0);Q[k0]=id;
  while(SK.length){const k=SK.pop(),i=k%n;t++;if(i&&D[k-1]>=r&&!Q[k-1]){Q[k-1]=id;SK.push(k-1)}if(i<n-1&&D[k+1]>=r&&!Q[k+1]){Q[k+1]=id;SK.push(k+1)}if(k>=n&&D[k-n]>=r&&!Q[k-n]){Q[k-n]=id;SK.push(k-n)}if(k<n*n-n&&D[k+n]>=r&&!Q[k+n]){Q[k+n]=id;SK.push(k+n)}}sz.push(t)}return sz};
 const V32=new Uint8Array(FN*FN),vuoto32=(x,y)=>{if(x<0||y<0||x>=WW||y>=WH)return true;const k=(y/32|0)*FN+(x/32|0);if(!V32[k])V32[k]=xVoid(x,y,12)?1:2;return V32[k]==1};   // vuoto nelle celle da 32 px: si calcola una volta sola
 let RP=X.passa;const passa=(x,y,w,h,a)=>pasG(x,y,w,h,a,32)&&pasG(x,y,w,h,a,16);   // griglia da 32 px (la stessa dei percorsi dei nemici: NF in AGworld.js), poi una più fitta
 const pasG=(x,y,w,h,a,ST)=>{const RL=ST==32?RP:[RP===X.passaR?19:24],H=Math.max(w,h)/2+(ST==32?150:88),n=Math.min(49,Math.ceil(H/ST)*2+1),ox=ST==32?Math.floor(x/32)*32+16:x,oy=ST==32?Math.floor(y/32)*32+16:y,c=Math.cos(a),s=Math.sin(a);_ob.length=0;for(const o of qobs(x,y,H*1.42+PM,_q))if(!o.dead&&o.t=='b'&&!o.vuoto)_ob.push(o);
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){const px=ox+(i-(n-1)/2)*ST,py=oy+(j-(n-1)/2)*ST;D1[k]=D2[k]=-1;if(ST==32?vuoto32(px,py):xVoid(px,py,12))continue;let d=PM+1;for(const o of _ob){if(Math.hypot(o.x-px,o.y-py)-o.r>d)continue;const l=toLocal(o,px,py),e=bsd(o,l[0],l[1]);if(e<d){d=e;if(d<0)break}}
   const dx=px-x,dy=py-y,u=Math.max(0,Math.abs(dx*c+dy*s)-w/2),v=Math.max(0,Math.abs(-dx*s+dy*c)-h/2);D1[k]=d;D2[k]=Math.min(d,Math.hypot(u,v))}   // D1: spazio libero prima · D2: dopo
  for(const r of RL){zone(D1,L1,n,r);const sz=zone(D2,L2,n,r),vis=new Map();for(let k=0;k<n*n;k++)if(L2[k]&&sz[L2[k]]>(ST==32?1:4)){const q=vis.get(L1[k]);if(q==null)vis.set(L1[k],L2[k]);else if(q!=L2[k])return false}}return true};
 const put=(k,x,y,w,h,a,gap,ex,dv,st)=>F.put(k,x,y,w,h,a,gap,ex,dv,st,passa);
 // 3) RUOTE: due ripari sfalsati lungo ogni raggio, muretti e merci sulle due fasce dell'anello (nei varchi fra i moduli), muretti attorno al mozzo
 const RAG=[['barrier',18,50],['crates',34,36],['gen',40,34],['cargo',34,34],['barrier',18,50],['maglock',46,32],['crates',44,34]],   // [tipo, lungo il raggio, di traverso]
  ANE=[['barrier',46,16],['crates',44,26],['barrier',46,16],['gen',42,26],['cargo',30,28],['maglock',40,24],['crate',28,28]];           // [tipo, lungo l'anello, profondità]
 RP=X.passaR;
 for(const L of K.lotti||[]){if(L.schema!='orbRuota'||!L.plat)continue;const H=L.plat.find(s=>s.k=='c'),SP=L.plat.filter(s=>s.k=='l'&&s.pts.length==2),AN=L.plat.find(s=>s.k=='l'&&s.pts.length>2);if(!H||!AN||!SP.length)continue;
  const cx=H.x,cy=H.y,q=Math.hypot(AN.pts[0][0]-cx,AN.pts[0][1]-cy),re=q+AN.w/2+ORB_E,ri=q-AN.w/2-ORB_E,rh=H.r+ORB_E,n=SP.length;   // re / ri: bordi esterno e interno dell'anello · rh: bordo del mozzo
  const an=SP.map(s=>Math.atan2(s.pts[1][1]-cy,s.pts[1][0]-cx)),arco=(t,rg,ext,E)=>{for(const[k,w,h]of E?[E]:[pick(ANE),pick(ANE),pick(ANE),ANE[0]])for(const g of[0,.05,-.05]){const d=rg+(ext?-1:1)*(h/2+4+w*w/8/rg);if(put(k,cx+Math.cos(t+g)*d,cy+Math.sin(t+g)*d,w,h,t+g+XH+(ext?0:Math.PI),X.corsia-8,null,BD,8))return}};
  an.forEach((t,i)=>{const s=SP[i],c=Math.cos(t),z=Math.sin(t),l=ri-rh,hw=s.w/2+ORB_E;let sd=R()<.5?1:-1;
   for(const f of l>95?[.12,.88]:l>10?[.5]:[])if(R()<X.ruota[0]){for(let e=0;e<5;e++){const[k,w,h]=e<4?pick(RAG):RAG[0],d=rh+l*f,lt=e%2?-sd:sd,v=lt*(hw-h/2-4);if(put(k,cx+c*d-z*v,cy+z*d+c*v,w,h,t,X.corsia-8,null,BD,8)){sd=lt;break}}sd=-sd}   // uno per lato: si avanza a zig-zag da un riparo all'altro
   if(R()<X.ruota[1])arco(t,re,1);                                                       // in fondo al raggio, contro il bordo esterno
   const t2=t+Math.PI/n;if(R()<X.ruota[1])arco(t2,re,1);if(R()<X.ruota[2])arco(t2,ri,0);   // a metà fra due raggi: fuori e dentro
   if(R()<X.ruota[3])arco(t2,rh,1,['barrier',56,18])})}
 RP=X.passa;
 // 4) DAPPERTUTTO: punti della piattaforma ancora lontani da ogni riparo, in ordine casuale (dal seed)
 const PT=[],scafo=(x,y)=>m.orb.plat.some(s=>s.ship&&x>s.bb[0]&&x<s.bb[2]&&y>s.bb[1]&&y<s.bb[3]&&cPtIn(s.pts,x,y));
 for(let y=80;y<WH-80;y+=36)for(let x=80;x<WW-80;x+=36)if(!xVoid(x,y,14)&&!zona(x,y,20)&&!scafo(x,y))PT.push([x+rr(-10,10),y+rr(-10,10),R()]);
 PT.sort((a,b)=>a[2]-b[2]);
 const BOR=[['barrier',62,18],['crates',52,30],['cont',80,28],['gen',52,28],['cargo',34,30],['fuelc',58,26],['barrier',62,18],['maglock',50,28],['barrels',30,30]],D8=Array.from({length:16},(_,i)=>[Math.cos(i*TAU/16),Math.sin(i*TAU/16)]);
 // bordo più vicino al punto: [distanza, direzione], entro 130 px
 const bordo=(x,y)=>{let b=130,u=null;for(const e of D8)for(let d=14;d<b;d+=8)if(xVoid(x+e[0]*d,y+e[1]*d,0)){b=d;u=e;break}return u&&[b,u]};
 const libero=(x,y,r)=>!zona(x,y,r)&&!suFlat(x,y,r)&&!onRoad(x,y,r+14)&&!xVoid(x,y,r+30)&&!qobs(x,y,r+X.corsia+60,_q).some(o=>!o.dead&&o.t=='b'&&(()=>{const l=toLocal(o,x,y);return bsd(o,l[0],l[1])<r+X.corsia})());
 let lg=null;const no=new Map();   // no: posti dove si è già provato senza riuscirci (dopo due volte si lascia stare: il caricamento resta breve)
 for(const p of PT){if(!piu())break;const nk=(p[1]/70|0)*1024+(p[0]/70|0),nv=no.get(nk)||0;if(nv>1)continue;const d0=dist(p[0],p[1],X.lontano+1);if(d0<=X.lontano)continue;const L=lot(p[0],p[1]),a0=(L?L.a:0)+(R()*4|0)*XH;let ok=null;
  // a) spiazzo: piccolo edificio, muro ad angolo o gruppo di merci
  for(let t=0;t<5&&!ok;t++){const r=t?rr(20,64):0,b=R()*TAU,x=p[0]+Math.cos(b)*r,y=p[1]+Math.sin(b)*r,g=R();
   if(g<X.casa){const w=rr(74,90),h=rr(64,68);if(libero(x,y,Math.hypot(w,h)/2)&&passa(x,y,w,h,a0)){const kz=K.K0||K,ns=kz.noSlab;kz.noSlab=1;ok=K.addB(x,y,w,h,a0,pick(['rect','oct','rect','square']),true,false,'house',PAL_IND,1,0,0);kz.noSlab=ns}}
   else if(g<X.casa+X.muro){const l=rr(60,80);if(libero(x,y,l*.72)&&passa(x,y,l,l,a0)){const c=Math.cos(a0),s=Math.sin(a0),n0=m.obs.length;K.wallSeg(x+s*l/2,y-c*l/2,l,16,a0);K.wallSeg(x-c*(l/2-8),y-s*(l/2-8),l-16,16,a0+XH);for(let i=n0;i<m.obs.length;i++)(ok=m.obs[i]).rip=1}}
   else{let f=pick(GR);if(f===lg)f=pick(GR);const c=Math.cos(a0),s=Math.sin(a0),gr=[];for(const[k,u,v,w,h,da]of f(a0))if(gr.length||!u&&!v||k=='barrier')put(k,x+u*c-v*s,y+u*s+v*c,w,h,a0+da+rr(-.03,.03),X.corsia,gr,30,16);if(gr.length){ok=gr[0];lg=f}}}
  if(ok)continue;no.set(nk,nv+1);
  // b) passaggio stretto: un oggetto basso contro il parapetto, scorrendo un po' lungo il bordo se lì non ci sta
  const B=bordo(p[0],p[1]);if(!B)continue;const[bd,u]=B,ta=Math.atan2(u[1],u[0])-XH;
  for(const sl of[0,26,-26,52,-52,78,-78]){const x0=p[0]-u[1]*sl,y0=p[1]+u[0]*sl;let d=Math.max(0,bd-50);while(d<bd+50&&!xVoid(x0+u[0]*d,y0+u[1]*d,0))d+=3;if(d>=bd+50)continue;
   for(let z=0;z<3&&!ok;z++){const[k,w,h]=z<2?pick(BOR):['barrier',46,16];for(const e of[5,9,14])if(ok=put(k,x0+u[0]*(d-h/2-e),y0+u[1]*(d-h/2-e),w,h,ta+Math.PI,X.corsia-4,null,BD,6))break}
   if(ok){no.set(nk,0);break}}}}
function xOrbPlat(K){const{m,R,rr,ri}=K,P=[];
 const X=XORB,sr=xOrbK('sr',K.PROF),ke=K.lotti?1:xOrbK('ke',K.PROF),LT=K.lotti;   // LT: quartieri del nuovo generatore (AGcity.js): ogni quartiere è una piattaforma con la sua sagoma (L.plat, altrimenti il suo contorno)
 if(LT)for(const L of LT){if(L.plat)P.push(...L.plat);else P.push({k:'p',pl:1,pts:ctInset(L.wp,-14)})}
 else for(const s of m.sites){if(s.ds)for(const d of s.ds)P.push({k:'c',x:d.x,y:d.y,r:d.rad*sr+X.sm});else P.push({k:'c',x:s.x,y:s.y,r:s.r*sr+X.sm})}
 for(const rd of m.roads)P.push({k:'l',pts:rd.pts,w:rd.w+(rd.site?X.rs:X.rw)});
 const hasB=f=>{const c=Math.cos(f.a||0),n=Math.sin(f.a||0);for(const o of qobs(f.x,f.y,Math.hypot(f.w,f.h)/2,[])){if(o.t!='b'||o.ty=='rock'||o.dead)continue;const dx=o.x-f.x,dy=o.y-f.y;if(Math.abs(dx*c+dy*n)<f.w/2&&Math.abs(-dx*n+dy*c)<f.h/2)return true}return false};
 for(const f of m.flat){if(f.x==null)continue;if(f.w&&f.h&&XORB_FL.has(f.k)){if(f.k=='slab'&&!hasB(f)&&R()>ke){f.orbX=1;continue}P.push({k:'r',x:f.x,y:f.y,w:f.w+X.fm,h:f.h+X.fm,a:f.a||0})}else if(f.k=='circ'&&f.r)P.push({k:'c',x:f.x,y:f.y,r:f.r+X.fm*.75})}   // piazzali vuoti (senza edifici): solo una parte (ke) resta piattaforma
 for(const o of m.obs)if(!o.dead&&o.t=='b'&&o.ty!='rock'&&!o.vuoto&&!(LT&&LT.some(L=>cPtIn(L.wp,o.x,o.y))))P.push({k:'c',x:o.x,y:o.y,r:o.r+X.bm});
 {const c=baseXY((BASE_W+20)/2,(BASE_H+20)/2);P.push({k:'r',x:c[0],y:c[1],w:BASE_W+180,h:BASE_H+180,a:baseAng(0)})}
 {const a=baseAng(0),c1=baseXY(1100,190),c2=baseXY(190,1100);P.push({k:'r',x:c1[0],y:c1[1],w:1000,h:380,a},{k:'r',x:c2[0],y:c2[1],w:380,h:1000,a})}   // due piste lungo i bordi della mappa, ai lati della base (navette parcheggiate e merci: xOrbPad)
 P.push({k:'c',x:START[0],y:START[1],r:320},{k:'c',x:EXT[0],y:EXT[1],r:EXT_R+90});
 for(const q of m.keep||[])P.push({k:'c',x:q.x,y:q.y,r:q.r+70});
 const V=new Uint8Array(GW*GH).fill(1),N=GW*GH;for(const s of P)xOrbStamp(V,s);
 // parti staccate: si etichettano le zone calpestabili (4-vicini) e si collega la più grande delle staccate alla parte della base, finché ne resta una sola
 const lab=new Int32Array(N),Q=new Int32Array(N),st=(START[1]/TC|0)*GW+(START[0]/TC|0);
 for(let it=0;it<400;it++){lab.fill(0);let nc=0;const sz=[0];
  for(let s0=0;s0<N;s0++){if(V[s0]||lab[s0])continue;nc++;let h=0,t=0,n=0;Q[t++]=s0;lab[s0]=nc;
   while(h<t){const c=Q[h++],i=c%GW,j=c/GW|0;n++;if(i>0&&!V[c-1]&&!lab[c-1]){lab[c-1]=nc;Q[t++]=c-1}if(i<GW-1&&!V[c+1]&&!lab[c+1]){lab[c+1]=nc;Q[t++]=c+1}
    if(j>0&&!V[c-GW]&&!lab[c-GW]){lab[c-GW]=nc;Q[t++]=c-GW}if(j<GH-1&&!V[c+GW]&&!lab[c+GW]){lab[c+GW]=nc;Q[t++]=c+GW}}sz.push(n)}
  const main=lab[st];if(nc<=1||!main)break;
  let best=0;for(let c=1;c<=nc;c++)if(c!==main&&(!best||sz[c]>sz[best]))best=c;
  const A=[],B=[];for(let k=0;k<N;k++){if(lab[k]===best)A.push(k);else if(lab[k]===main){const i=k%GW,j=k/GW|0;if((i>0&&V[k-1])||(i<GW-1&&V[k+1])||(j>0&&V[k-GW])||(j<GH-1&&V[k+GW]))B.push(k)}}
  let bd=1e18,ba=A[0],bb=B[0];for(const a of A){const ax=a%GW,ay=a/GW|0;for(const b of B){const dx=ax-b%GW,dy=ay-(b/GW|0),d=dx*dx+dy*dy;if(d<bd){bd=d;ba=a;bb=b}}}
  const cw={k:'l',pts:[[(ba%GW)*TC+TC/2,(ba/GW|0)*TC+TC/2],[(bb%GW)*TC+TC/2,(bb/GW|0)*TC+TC/2]],w:130,cw:1};P.push(cw);xOrbStamp(V,cw)}
 {const n0=P.length;xOrbAmp(K,P);for(let i=n0;i<P.length;i++)xOrbStamp(V,P[i])}   // piattaforme affiancate ai tratti di bordo lunghi e liberi
 m.VD=V;m.orb.plat=P;for(const s of P)s.bb=xShapeBB(s);
 for(let k=0;k<N;k++)if(V[k]){m.WM[k]=1;const i=k%GW,j=k/GW|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=i+dx,y=j+dy;if(x>=0&&y>=0&&x<GW&&y<GH)m.WN[y*GW+x]=1}}
 // nel vuoto non resta nulla: oggetti, decorazioni a terra e linee (elettrodotti, binari, recinti) fuori dal piano
 for(const o of m.obs)if(!o.dead&&!o.vuoto&&xVoid(o.x,o.y,0))o.dead=1;   // vuoto: ali solari e navette attraccate stanno apposta fuori dal ponte
 m.flat=m.flat.filter(f=>{if(f.orbX)return false;if(f.pts){let n=0;for(const p of f.pts)if(xVoid(p[0],p[1],0))n++;return n<=f.pts.length*.2}return f.x==null||!xVoid(f.x,f.y,0)});
 // cantiere orbitante: scafi in costruzione nel vuoto (solo sfondo), preferibilmente accanto al cantiere navale; qualche satellite
 const ys=m.sites.find(s=>s.k=='y'),inV=(x,y,mg)=>{for(const[dx,dy]of[[0,0],[mg,0],[-mg,0],[0,mg],[0,-mg],[mg,mg],[-mg,-mg],[mg,-mg],[-mg,mg]])if(!xVoid(x+dx,y+dy,0))return false;return true};
 m.orb.ships=(K.scafi||[]).slice();const nS=m.orb.ships.length+ri(LT?2:3,LT?4:6);
 for(let t=0;t<600&&m.orb.ships.length<nS;t++){const L=rr(520,1250),W=L*rr(.22,.3),a=R()*TAU,c0=ys&&t<300?[ys.x+rr(-1,1)*(ys.r+1400),ys.y+rr(-1,1)*(ys.r+1400)]:[rr(0,WW),rr(0,WH)],ca=Math.cos(a),sa=Math.sin(a);
  let ok=K.dS(c0[0],c0[1])>900&&!m.obs.some(o=>o.vuoto&&!o.dead&&Math.hypot(o.x-c0[0],o.y-c0[1])<o.r+L*.6)&&m.orb.ships.every(q=>Math.hypot(q.x-c0[0],q.y-c0[1])>(q.L+L)*.6);for(let u=-.5;u<=.5&&ok;u+=.25)ok=inV(c0[0]+ca*u*L,c0[1]+sa*u*L,W*.7+60);
  if(ok)m.orb.ships.push({x:c0[0],y:c0[1],L,W,a,s:ri(1,9999),done:rr(.3,.8)})}
 m.orb.sats=[];for(let t=0;t<300&&m.orb.sats.length<14;t++){const x=rr(0,WW),y=rr(0,WH);if(inV(x,y,130)&&m.orb.ships.every(q=>Math.hypot(q.x-x,q.y-y)>q.L*.6+100))m.orb.sats.push({x,y,a:R()*TAU,s:ri(1,9999),sz:rr(.7,1.4)})}
 // gli scafi in costruzione sono calpestabili (ci si arriva in Air): la loro sagoma esce dal vuoto; poi si rifanno le maschere d'acqua (in orbita c'è solo il vuoto)
 for(const q of m.orb.ships){const c=Math.cos(q.a),n=Math.sin(q.a),L=q.L,W=q.W,sh={k:'p',ship:1,pts:[[L/2,0],[L*.3,-W*.45],[L*.12,-W/2],[-L/2,-W*.42],[-L/2,W*.42],[L*.12,W/2],[L*.3,W*.45]].map(([u,v])=>[q.x+u*c-v*n,q.y+u*n+v*c])};sh.bb=xShapeBB(sh);P.push(sh);xOrbStamp(V,sh)}
 m.WN.fill(0);for(let k=0;k<N;k++){m.WM[k]=V[k];if(V[k]){const i=k%GW,j=k/GW|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=i+dx,y=j+dy;if(x>=0&&y>=0&&x<GW&&y<GH)m.WN[y*GW+x]=1}}}}
// STAZIONE ORBITALE: la pista di partenza (piazzale della base) non è più vuota. Navette parcheggiate (come quelle dell'hangar dell'astronave) sulle
// loro piazzole dipinte, cataste di casse, container, fusti, taniche, generatori, carrelli e droni lungo i bordi. Restano liberi: le file di partenza,
// il cerchio di estrazione, le due uscite stradali della base e un passaggio fra un oggetto e l'altro. Le piazzole e i segni sul ponte li dipinge orbGround
function xOrbPad(K){const{m,R,rr,ri,pick}=K,A0=baseAng(0),pads=m.orb.pads=[],marks=m.orb.marks=[],put=[];
 const inR=(u,v,r,a,b,c,d)=>u>a+r&&u<b-r&&v>c+r&&v<d-r,okL=(u,v,r)=>(inR(u,v,r,40,715,40,715)||inR(u,v,r,600,1570,30,345)||inR(u,v,r,30,345,600,1570))&&Math.hypot(u-260,v-260)>EXT_R+30+r&&!(u>420-r&&u<720&&Math.abs(v-330)<125+r)&&!(v>420-r&&v<720&&Math.abs(u-330)<125+r);   // base e piste laterali, fuori da partenza, estrazione e uscite
 const RG=[[40,715,40,715],[600,1570,30,345],[30,345,600,1570]],rp=()=>{const q=RG[R()<.4?0:R()<.5?1:2];return[rr(q[0],q[1]),rr(q[2],q[3])]};   // punto a caso nella base o in una delle piste
 const free=(x,y,r,gap)=>{if(xVoid(x,y,r+30)||onRoad(x,y,r+30))return false;for(const q of pads)if(Math.hypot(q.x-x,q.y-y)<q.r+r+6)return false;for(const o of qobs(x,y,r+gap+120,[]))if(!o.dead&&o.t=='b'&&Math.hypot(o.x-x,o.y-y)<o.r+r+gap)return false;return true};
 const add=(kind,u,v,w,h,a,gap)=>{const D=XK[kind]||{},sh=D.c?'circle':'rect';if(D.c)w=h=Math.max(w,h);const g=bgeom(sh,w,h),r=g.r;if(!okL(u,v,r))return null;const[x,y]=baseXY(u,v);if(!free(x,y,r,gap==null?34:gap))return null;
  const o={t:'b',ty:'prop',shape:sh,th:kind,x,y,w,h,a,c:Math.cos(a),s:Math.sin(a),r,pr:g.pr,an:g.an,hp:D.hp||100,v:ri(0,3),sd:ri(1,99999),pal:0};K.addO(o);put.push(o);return o};
 // navette parcheggiate sulle piazzole (prima le posizioni migliori, poi a caso nella fascia libera)
 const SL=[[600,110,0],[110,600,Math.PI/2],[800,180,0],[180,800,Math.PI/2],[1340,180,0],[180,1340,Math.PI/2],[1070,180,0],[180,1070,Math.PI/2]].map(q=>[q[0]+rr(-14,14),q[1]+rr(-14,14),q[2]+(R()<.5?Math.PI:0)]);
 let nS=ri(3,4);for(const[u,v,a]of SL){if(nS<=0)break;const w=rr(190,230),h=w*.6,o=add('shuttle',u,v,w,h,A0+a,60);if(o){nS--;pads.push({x:o.x,y:o.y,r:w*.56,a:o.a,n:pads.length+1})}}
 for(let t=0;t<200&&nS>0;t++){const[u,v]=rp(),w=rr(190,230),h=w*.6,a=A0+pick([0,Math.PI/2,Math.PI,-Math.PI/2]),o=add('shuttle',u,v,w,h,a,60);if(o){nS--;pads.push({x:o.x,y:o.y,r:w*.56,a,n:pads.length+1})}}
 for(let t=0;t<900&&pads.length<2;t++){const b=R()*TAU,d=rr(420,2000),x=START[0]+Math.cos(b)*d,y=START[1]+Math.sin(b)*d,w=rr(150,190),h=w*.6,a=A0+pick([0,Math.PI/2,Math.PI,-Math.PI/2]),r=Math.hypot(w,h)/2;   // mappe fitte: almeno due navette nei paraggi, più piccole
  if(x<r+60||y<r+60||x>WW-r-60||y>WH-r-60||Math.hypot(x-EXT[0],y-EXT[1])<EXT_R+30+r||!free(x,y,r,40))continue;const o={t:'b',ty:'prop',shape:'rect',th:'shuttle',x,y,w,h,a,c:Math.cos(a),s:Math.sin(a),r,pr:bgeom('rect',w,h).pr,an:bgeom('rect',w,h).an,hp:XK.shuttle.hp,v:ri(0,3),sd:ri(1,99999),pal:0};
  K.addO(o);put.push(o);pads.push({x,y,r:w*.56,a,n:pads.length+1})}
 // cataste: un pezzo grande e qualche pezzo piccolo attorno
 const BIG=[['cont',130,52],['crates',64,64],['cargo',66,66],['gen',104,66],['fuelc',96,42],['mechbay',92,92]],SM=[['crate',38,38],['crate',44,44],['barrels',48,48],['toolcart',42,28],['drone',40,40],['maglock',72,50]];
 let nP=ri(8,12);for(let t=0;t<600&&nP>0;t++){const[u,v]=rp(),[k,w,h]=pick(BIG),a=A0+(R()<.5?0:Math.PI/2)+rr(-.06,.06),o=add(k,u,v,w,h,a,30);if(!o)continue;nP--;
  for(let i=0,n=ri(1,4);i<n;i++){const b=R()*TAU,d=o.r+rr(24,44),[k2,w2,h2]=pick(SM);add(k2,u+Math.cos(b)*d,v+Math.sin(b)*d,w2,h2,A0+rr(-.5,.5),6)}}
 for(let t=0;t<300&&put.length<40;t++){const[k,w,h]=pick(SM),[u,v]=rp();add(k,u,v,w,h,A0+rr(-.6,.6),26)}   // pezzi sparsi
 // segni dipinti sul ponte della pista: grande cerchio d'atterraggio alla partenza, frecce verso le due uscite, numeri di settore
 marks.push({k:'ring',x:START[0],y:START[1],r:150},{k:'arr',p:baseXY(470,330),a:A0},{k:'arr',p:baseXY(330,470),a:A0+Math.PI/2},{k:'arr',p:baseXY(560,330),a:A0},{k:'arr',p:baseXY(330,560),a:A0+Math.PI/2},
  {k:'txt',p:baseXY(120,40+22),a:A0,t:'PISTA '+String.fromCharCode(65+ri(0,5))+'-'+ri(1,9)})}

// ====================================================================================================
// 13) CELLE DEI RECINTI — (K,S,c): S recinto (S.T locale→mondo, S.a), c cella {u,v,w,h,f}; FILL[c.f] la riempie (GSUB.lanes). miniSite: casette ordinate in un riquadro
// ====================================================================================================
// MINI-SITO: un solo slab coerente diviso in 1-3 riquadri lungo il lato lungo (separati da un vicolo); in ognuno un pattern con rotazione casuale (0/90/180/270°, a volte 45°),
// stessa palette per tutto il riquadro. Gli edifici non hanno piazzali propri: c'è quello dell'isolato/sito, oppure (o.slab) quello del mini-sito.
// o: {pals, st (stile), ch (carattere), riv, slab (disegna anche lo slab), t (tipo di slab), shapes}
function miniSite(K,x,y,W,H,A,o){const{R,rr,pick}=K,c=Math.cos(A),s=Math.sin(A),lg=W>=H,L=lg?W:H,S2=lg?H:W;
 let n=clamp(Math.floor(L/Math.max(S2*rr(1,1.3),230)),1,3);if(n==1&&S2>=380&&R()<.5)n=2;   // si divide solo se ogni riquadro resta largo almeno ~230 px
 const fr=[];let acc=0;for(let i=0;i<n;i++){const f=rr(.8,1.2);fr.push(f);acc+=f}
 const list=PAT_BY[o.st=='big'||o.st=='dense'||o.st=='long'?o.st:o.ch=='res'?'res':'std'],shs=o.shapes||PAT_SH[o.st]||PAT_SH.std,pal=pick(o.pals);let any=0,a0=-L/2;
 for(let i=0;i<n;i++){const len=L*fr[i]/acc,mid=a0+len/2;a0+=len;const sw=lg?len-(n>1?AL:0):S2,sh=lg?S2:len-(n>1?AL:0),cu=lg?mid:0,cv=lg?0:mid;
  const ks=K.shuf(list),nt=Math.min(7,ks.length);let solo=null;   // solo: un pattern riuscito con un edificio solo, tenuto da parte (meglio una formazione vera)
  for(let t=0;t<=nt;t++){let kind,diag,rot,P;
   if(t<nt){kind=ks[t];diag=R()<.12&&'quinc pinwheel ring cross court'.includes(kind);rot=diag?pick([1,3,5,7])*Math.PI/4:pick([0,1,2,3])*Math.PI/2;
    const odd=Math.round(rot/(Math.PI/2))%2,q=Math.min(sw,sh)*.72,sc=t<4?1:.86,aw=(diag?q:odd?sh:sw)*sc,ah=(diag?q:odd?sw:sh)*sc;P=PATS[kind](K,aw,ah);if(!P.length)continue;
    if(P.length==1&&!solo){solo={kind,diag,rot,P};continue}}
   else{if(!solo)break;({kind,diag,rot,P}=solo)}
   const cr=Math.cos(rot),sr=Math.sin(rot),sh0=pick(shs),ps=P.map(p=>{const u=cu+p.u*cr-p.v*sr,v=cv+p.u*sr+p.v*cr;let sh=p.sh||sh0,w=p.w;
     if('oct hex circle square'.includes(sh)&&Math.max(p.w,p.h)>Math.min(p.w,p.h)*1.15)sh='rect';else if(sh=='fact')w*=.92;   // ottagono, esagono e cerchio usano il lato maggiore: su parti rettangolari sborderebbero nei vicoli
     return{x:x+u*c-v*s,y:y+u*s+v*c,w,h:p.h,a:A+rot+(p.a||0),sh}});
   if(K.addGroup(ps,{tight:true,pal:R()<.8?pal:pick(o.pals),fz:1,riv:o.riv,gap:14,noSlab:1})){any++;if('court pinwheel cross'.includes(kind)){const q2=[x+cu*c-cv*s,y+cu*s+cv*c];K.tree(q2[0],q2[1],rr(13,19))}break}}}
 if(any&&o.slab)K.m.flat.push({k:'slab',t:o.t||0,x,y,w:W+30,h:H+30,a:A,soft:1,tn:K.ri(0,5),st:K.ri(0,4),box:1});
 return any>0}
// funzioni delle celle: c = {u,v,w,h} nel sistema del sito (S.T lo porta nel mondo)
const FILL={
 hall(K,S,c,o){o=o||{};const{rr,pick}=K,p=S.T(c.u,c.v),W=o.w||[170,250],H=o.h||[140,210];return K.fitB(p[0],p[1],Math.min(c.w,rr(W[0],W[1])),Math.min(c.h,rr(H[0],H[1])),S.a,S.a,pick(o.sh||['fact','rect','U']),'house',o.pal||S.sp.pal,o.fz||2,0,0)},
 barracks(K,S,c){const b=FILL.hall(K,S,c,{sh:['U','fact','H','rect'],w:[190,250],h:[170,230]});if(b&&!S.bar)S.bar=b},
 factory(K,S,c){FILL.hall(K,S,{u:c.u-c.w*.12,v:c.v,w:c.w*.74,h:c.h},{sh:['fact','U','fact','H'],w:[220,300],h:[150,210]});const p=S.T(c.u+c.w*.4,c.v-c.h*.3);K.addX(p[0],p[1],K.rr(52,68),60,0,'stack',0,{gap:4,o:{v:0}})},
 warehouse(K,S,c){const{rr}=K,lg=c.w>=c.h,sp=lg?c.h:c.w,n=clamp(Math.floor((sp+ALLEY)/(110+ALLEY)),1,3),bt=Math.min(120,(sp-(n-1)*ALLEY)/n);   // capannoni paralleli separati da vicoli
  for(let i=0;i<n;i++){const d=-sp/2+bt/2+i*(bt+ALLEY),p=lg?S.T(c.u,c.v+d):S.T(c.u+d,c.v);K.addB(p[0],p[1],lg?Math.min(c.w,rr(220,300)):bt,lg?bt:Math.min(c.h,rr(220,300)),S.a,'rect',true,false,'house',S.sp.pal,2,0,0)}},
 hq(K,S,c){FILL.hall(K,S,c,{sh:['pyramid'],w:[140,160],h:[140,160]})},
 reactor(K,S,c){S.rct=S.T(c.u,c.v);FILL.hall(K,S,{u:c.u-c.w*.15,v:c.v,w:c.w*.7,h:c.h},{sh:['oct','circle','hex'],w:[170,210],h:[170,210]});FILL.hall(K,S,{u:c.u+c.w*.34,v:c.v,w:c.w*.3,h:c.h},{sh:['rect'],w:[90,120],h:[130,180]})},
 houses(K,S,c){const{rr,pick}=K,sz=rr(84,108),p0=S.T(c.u,c.v);if(Math.max(c.w,c.h)>=2*M0+ALLEY&&miniSite(K,p0[0],p0[1],c.w,c.h,S.a,{pals:S.sp.pal,st:'std',ch:'res'}))return;   // prima una formazione
  for(const q of K.pattern(pick(['rows2','square','arc','row','L','grid']),c.w,c.h,sz,rr(14,30))){const p=S.T(c.u+q[0],c.v+q[1]);K.addB(p[0],p[1],sz*rr(.9,1.1),sz*rr(.78,1),S.a+q[2]+rr(-.12,.12),pick(['rect','rect','square','oct','L']),true,false,'house',S.sp.pal,2,0,0)}},
 bunkers(K,S,c){const{rr,pick}=K,sz=rr(96,116);for(const q of K.pattern(pick(['arc','row','L']),c.w,c.h,sz,rr(24,44))){const p=S.T(c.u+q[0],c.v+q[1]);K.addB(p[0],p[1],sz,sz,S.a+q[2],pick(['oct','hex','oct','square']),true,false,'house',PAL_MIL,2,0,0)}},
 tanks(K,S,c){const{rr,ri,m}=K,sz=rr(64,98),P=K.pattern('grid',c.w,c.h,sz,rr(14,26)),v=ri(0,1);for(const q of P){const p=S.T(c.u+q[0],c.v+q[1]);K.addX(p[0],p[1],sz,sz,0,'tank',0,{gap:4,o:{v}})}
  if(P.length>1)m.flat.push({k:'pipe',pts:[S.T(c.u+P[0][0],c.v+P[0][1]),S.T(c.u+P[P.length-1][0],c.v+P[0][1]),S.T(c.u+P[P.length-1][0],c.v+P[P.length-1][1])],w:8})},
 silos(K,S,c){const{rr,ri}=K,sd=rr(70,96),n=Math.max(1,Math.min(3,Math.floor(c.w/sd))),rows=c.h>sd*2.4?2:1;for(let j=0;j<rows;j++){const p=S.T(c.u,c.v+(j-(rows-1)/2)*sd*1.25);K.addX(p[0],p[1],sd*n,sd,S.a,'silo',0,{gap:4,o:{v:ri(0,2)}})}},
 stacks(K,S,c){const{rr}=K;for(const d of[-.25,.25]){const p=S.T(c.u+c.w*d,c.v-c.h*.2);K.addX(p[0],p[1],rr(52,70),60,0,'stack',0,{gap:4,o:{v:0}})}FILL.hall(K,S,{u:c.u,v:c.v+c.h*.22,w:c.w,h:c.h*.5},{sh:['rect','fact'],w:[130,190],h:[90,120]})},
 conts(K,S,c){const{R,rr,ri}=K;let vv=-c.h/2+16;while(vv<c.h/2-24){const ny=ri(1,2),ch=ny*24;let uu=-c.w/2+4;while(uu<c.w/2-110){const nx=ri(2,3),cw=nx*56;if(R()<.85){const p=S.T(c.u+uu+cw/2,c.v+vv+ch/2);K.addX(p[0],p[1],cw,ch,S.a,'cont',0,{gap:4})}uu+=cw+rr(40,70)}vv+=ch+rr(50,70)}
  if(c.w>300){const p=S.T(c.u,c.v);K.addX(p[0],p[1],c.w*.9,26,S.a,'crane',0,{gap:2,o:{v:0}})}},
 lot(K,S,c){const p=S.T(c.u,c.v);K.m.flat.push({k:'lot',x:p[0],y:p[1],w:Math.min(c.w,220),h:Math.min(c.h,150),a:S.a,s:K.ri(0,1e6)})},
 lotMil(K,S,c){const p=S.T(c.u,c.v);K.m.flat.push({k:'lot',x:p[0],y:p[1],w:Math.min(c.w,240),h:Math.min(c.h,150),a:S.a,s:K.ri(0,1e6),mil:1})},
 pad(K,S,c){const p=S.T(c.u,c.v);K.m.flat.push({k:'pad',x:p[0],y:p[1],r:Math.min(54,Math.min(c.w,c.h)/2-4)})},
 solar(K,S,c){for(const q of K.pattern('grid',c.w,c.h,56,36)){const p=S.T(c.u+q[0],c.v+q[1]);K.m.flat.push({k:'solarArray',x:p[0],y:p[1],w:85,h:50,a:S.a,r:56})}},
 vents(K,S,c){for(const q of K.pattern('row',c.w,c.h,48,40)){const p=S.T(c.u+q[0],c.v+q[1]);K.m.flat.push({k:'ventBunker',x:p[0],y:p[1],a:0,r:30})}},
 radar(K,S,c){const p=S.T(c.u-c.w*.15,c.v),sz=Math.min(86,Math.min(c.w,c.h)-10);K.addX(p[0],p[1],sz,sz,S.a,'radar',0,{gap:6});FILL.hall(K,S,{u:c.u+c.w*.3,v:c.v,w:c.w*.36,h:c.h},{sh:['square','oct'],w:[90,110],h:[90,110]})},
 hatches(K,S,c){const P=K.pattern('grid',c.w,c.h,68,34);for(const q of P){const p=S.T(c.u+q[0],c.v+q[1]);K.addX(p[0],p[1],68,68,S.a,'hatch',0,{gap:6})}
  if(P.length>1)K.m.flat.push({k:'pipe',pts:[S.T(c.u-c.w/2+10,c.v),S.T(c.u+c.w/2-10,c.v)],w:8})},
 cooling(K,S,c){const{rr}=K,tw=Math.min(rr(115,140),c.h-10),n=Math.max(2,Math.min(4,Math.floor(c.w/(tw*1.12))));for(let i=0;i<n;i++){const p=S.T(c.u+(i-(n-1)/2)*tw*1.14,c.v);K.addX(p[0],p[1],tw,tw,0,'tank',0,{gap:8,o:{v:0,ct:1}})}},   // ct = torre di raffreddamento
 green(K,S,c){const{rr,ri}=K,p=S.T(c.u,c.v),ps=ri(0,1e6);K.m.flat.push({k:'park',x:p[0],y:p[1],w:c.w,h:c.h,a:S.a,s:ps});K.parkRocks((u,v)=>S.T(c.u+u,c.v+v),c.w,c.h,ps);for(let t=0,n=ri(5,10);t<n;t++){const q=S.T(c.u+rr(-.45,.45)*c.w,c.v+rr(-.45,.45)*c.h);K.tree(q[0],q[1],rr(11,17))}},
 plaza(K,S,c){const p=S.T(c.u,c.v);K.m.flat.push({k:'circ',t:2,x:p[0],y:p[1],r:Math.min(c.w,c.h)*.46});if(K.R()<.6)K.plazaRocks(p[0],p[1],Math.min(c.w,c.h)*.46,S.a)},
 yard(K,S,c){const{rr,ri,pick}=K,p=S.T(c.u,c.v);K.m.flat.push({k:'yard',x:p[0],y:p[1],w:c.w,h:c.h,a:S.a,s:ri(0,1e6)});
  for(let i=0,n=ri(2,5);i<n;i++){const q=S.T(c.u+rr(-.35,.35)*c.w,c.v+rr(-.35,.35)*c.h);K.m.flat.push({k:'veh',v:pick(['crates','pallet','barrels','crate','gen','forklift']),x:q[0],y:q[1],a:S.a+rr(-.3,.3),col:pick(['#8a6a3a','#c0392b','#e67e22','#cfc8b8']),r:16,s:ri(0,1e6)})}},
 // ----- decorazioni proprie del tipo di sito (le disegna AGbake: PF.motorpool, PF.range...). Le celle lunghe e strette si ruotano: w è sempre il lato lungo -----
 // militari: parcheggio dei mezzi (carri e navicelle negli stalli), poligono di tiro col terrapieno dietro i bersagli, campo di addestramento
 motorpool(K,S,c){const p=S.T(c.u,c.v),lg=c.w>=c.h;K.m.flat.push({k:'motorpool',x:p[0],y:p[1],w:(lg?c.w:c.h)-6,h:(lg?c.h:c.w)-6,a:S.a+(lg?0:Math.PI/2),s:K.ri(0,1e6)})},
 range(K,S,c){const{R,ri}=K,p=S.T(c.u,c.v),lg=c.w>=c.h,W=(lg?c.w:c.h)-6,H=(lg?c.h:c.w)-6,a=S.a+(lg?0:Math.PI/2)+(R()<.5?0:Math.PI),ca=Math.cos(a),sa=Math.sin(a),P=(u,v)=>[p[0]+u*ca-v*sa,p[1]+u*sa+v*ca];
  K.m.flat.push({k:'range',x:p[0],y:p[1],w:W,h:H,a,s:ri(0,1e6)});if(W>=160)K.wallLine(...P(W/2-11,-H/2+8),...P(W/2-11,H/2-8),20,null)},   // il terrapieno è un muro vero
 drill(K,S,c){const p=S.T(c.u,c.v),lg=c.w>=c.h;K.m.flat.push({k:'drill',x:p[0],y:p[1],w:(lg?c.w:c.h)-6,h:(lg?c.h:c.w)-6,a:S.a+(lg?0:Math.PI/2),s:K.ri(0,1e6)})},
 // centrale nucleare: vasche di raffreddamento con un canale di scolo verso l'esterno, piazzale dei trasformatori (S.trf: da lì partono le linee di alta tensione)
 basins(K,S,c){const m=K.m,p=S.T(c.u,c.v),lg=c.w>=c.h;m.flat.push({k:'basins',x:p[0],y:p[1],w:(lg?c.w:c.h)-10,h:(lg?c.h:c.w)-10,a:S.a+(lg?0:Math.PI/2)});
  const hz=Math.abs(c.u)/S.w>Math.abs(c.v)/S.h,sg=(hz?Math.sign(c.u):Math.sign(c.v))||1,b=hz?[c.u+sg*c.w/2,c.v]:[c.u,c.v+sg*c.h/2],e=hz?[sg*(S.w/2+90),c.v]:[c.u,sg*(S.h/2+90)];
  m.flat.push({k:'canal',pts:[S.T(b[0],b[1]),S.T(e[0],e[1])],w:14})},
 transformer(K,S,c){const p=S.T(c.u,c.v),lg=c.w>=c.h;if(!S.trf)S.trf=p;K.m.flat.push({k:'transformer',x:p[0],y:p[1],w:(lg?c.w:c.h)-10,h:(lg?c.h:c.w)-10,a:S.a+(lg?0:Math.PI/2)})},
 // industria: cumuli di materiale col nastro trasportatore, fascio di tubi con la casetta delle pompe
 stockpile(K,S,c){const p=S.T(c.u,c.v),lg=c.w>=c.h;K.m.flat.push({k:'stockpile',x:p[0],y:p[1],w:(lg?c.w:c.h)-8,h:(lg?c.h:c.w)-8,a:S.a+(lg?0:Math.PI/2),s:K.ri(0,1e6)})},
 piperack(K,S,c){const lg=c.w>=c.h,L=(lg?c.w:c.h)/2-10;for(const o of[-18,0,18]){const A=lg?S.T(c.u-L,c.v+o):S.T(c.u+o,c.v-L),B=lg?S.T(c.u+L,c.v+o):S.T(c.u+o,c.v+L);K.m.flat.push({k:'pipe',pts:[A,B],w:o?7:10})}
  const sd=(lg?c.h:c.w)/2-45;if(sd>=50)FILL.hall(K,S,lg?{u:c.u,v:c.v+sd,w:c.w*.4,h:80}:{u:c.u+sd,v:c.v,w:80,h:c.h*.4},{sh:['rect'],w:[90,120],h:[70,80]})},
 // cantiere spaziale: rampa di lancio
 launchpad(K,S,c){const p=S.T(c.u,c.v);K.m.flat.push({k:'launchpad',x:p[0],y:p[1],r:Math.min(c.w,c.h)/2-8,a:S.a})},
 // cantiere stellare: la nave al centro, gru a portale su binari, tubazioni
 ship(K,S,c){const m=K.m,T=S.T,w=S.w,h=S.h,A=S.a;if(K.addX(S.x,S.y,480,280,A,'cruiser',2,{gap:10,force:true,o:{v:0}}))m.flat.push({k:'drydock',x:S.x,y:S.y,w:480,h:280,a:A});   // il bacino è disegnato a terra
  for(const sd of[-1,1]){m.flat.push({k:'rail',pts:[T(-w/2+70,sd*(h/2-35)),T(w/2-70,sd*(h/2-35))],w:8});K.addX(...T(0,sd*(h/2-35)),w*.6,24,A,'crane',0,{gap:6,o:{v:1}})}
  m.flat.push({k:'pipe',pts:[T(-w/2+90,h/2-80),T(-w/2+90,h*.16),T(-140,h*.16)],w:9})},
 // aeroporto: pista con piazzole (le navicelle le mette la scenografia), hangar, torre con radar
 runway(K,S,c){const m=K.m,p=S.T(c.u,c.v);m.flat.push({k:'slab',t:4,x:p[0],y:p[1],w:c.w,h:c.h,a:S.a});for(const sd of[-1,1]){const q=S.T(c.u+sd*S.w*.38,c.v);m.flat.push({k:'pad',x:q[0],y:q[1],r:48});if(K.R()<.5)m.flat.push(sd<0?{k:'refuelScene',x:q[0],y:q[1],a:S.a+Math.PI/2}:{k:'smallShip',x:q[0],y:q[1],a:S.a-Math.PI/2,col:'#7f8c8d'})}},
 hangars(K,S,c){FILL.hall(K,S,c,{sh:['fact'],w:[190,210],h:[125,140]})},
 tower(K,S,c){if(S.sp.air){const p=S.T(c.u-c.w*.2,c.v),q=S.T(c.u+c.w*.25,c.v);K.addB(p[0],p[1],110,110,S.a,'tower',true,false,'house',PAL_MIL,2,0,0);K.addX(q[0],q[1],74,74,S.a,'radar',0,{gap:6})}else FILL.hall(K,S,c,{sh:['tower','quad','cross','oct'],w:[180,240],h:[180,240],fz:1})}};

// ====================================================================================================
// 14) DISTRETTI SPECIALI — GSITE[k](K,S) costruisce il distretto k già piazzato (GDIST k con kind 'special'): p porto (nasce con la natura: GSITE.mkPort),
//     f fattoria, v villa (villaAt), q cava, s arena (arenaAt, arenaDry). Le strade interne vanno in K.ts (diventano strade di sito)
// ====================================================================================================
const GSITE={};
// villa: un rettangolo libero orientato a caso; il cancello (lato +v) lo raggiungerà una strada (genRoads)
function villaAt(K,x,y){const{m,R,rr}=K,W=rr(460,580),H=rr(400,500),a=R()*TAU;
 for(const[u,v]of[[0,0],[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2],[0,H/2+90]]){const px=x+u*Math.cos(a)-v*Math.sin(a),py=y+u*Math.sin(a)+v*Math.cos(a),c=K.cell(px,py);if(!K.inMap(px,py,40)||m.own[c]||wetCell(px,py))return null}
 return{x,y,a,W,H,r:Math.hypot(W,H)/2+90}}
// ----- porto: moli (terra in più), gru a portale, navi ormeggiate, banchina con container, magazzini e serbatoi. Q(du,dv) parte dal punto di costa (cu,cv) -----
// PIER_LAND: i moli entrano verso terra di questa frazione della loro lunghezza sul mare (L0); u1 resta l'inizio sul mare (gru e navi si piazzano da lì)
const PIER_LAND=.2;
GSITE.mkPort=(K,v)=>{const{rr,ri}=K,cu=coastV(v),np=ri(2,3),piers=[],gap=rr(300,340),A=SIDE*Math.PI/2;
 for(let i=0;i<np;i++){const pv=v+(i-(np-1)/2)*gap,u1=coastV(pv)-40,L0=rr(420,600),W=rr(104,124),L=L0*(1+PIER_LAND),q=fromUV(u1+L0-L/2,pv);piers.push({x:q[0],y:q[1],a:A,c:Math.cos(A),s:Math.sin(A),L,L0,W,u1,pv})}
 const q=fromUV(cu-300,v);return{k:'p',x:q[0],y:q[1],r:640,piers,cu,cv:v,a:A}};
GSITE.p=(K,S)=>{const{R,rr,ri,m}=K,Q=(du,dv)=>fromUV(S.cu+du,S.cv+dv),A=S.a,np=S.piers.length,hy=np*140;S.ends=[Q(-640,0)];
 m.flat.push({k:'slab',t:3,x:Q(-270,0)[0],y:Q(-270,0)[1],w:560,h:np*340+240,a:A,soft:1,tn:3,st:0,big:1});
 for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])m.tspots.push(Q(-300+a*210,b*(np*150+60)));
 K.later.push(()=>{
  S.piers.forEach((p,i)=>{const pu=p.u1-S.cu,pv=p.pv-S.cv;
   for(let k=0,n=ri(1,2);k<n;k++)K.addX(...Q(pu+90+k*180+rr(0,60),pv),p.W+30,24,A+Math.PI/2,'crane',2,{gap:2,o:{v:1}});                 // le zampe stanno ai bordi del molo: in mezzo si passa
   const side=i%2?1:-1,ln=rr(290,Math.min(440,p.L0-70)),bm=rr(64,88),su=pu+p.L0*.5+rr(-30,30);
   K.addX(...Q(su,pv+side*(p.W/2+bm/2+28)),ln,bm,A,'ship',3,{gap:6,o:{v:ri(0,2)}});
   if(i==np-1&&R()<.7)K.addX(...Q(su,pv-side*(p.W/2+bm/2+28)),rr(260,330),rr(60,80),A,'ship',3,{gap:6,o:{v:ri(0,2)}})});
  let vv=-hy+30;while(vv<hy-20){const ny=ri(1,3),ch=ny*24;let xx=-280;for(let i=0;i<3;i++){const nx=ri(2,3),cw=nx*56;const onPier=(q,mg)=>S.piers.some(p=>{const dx=q[0]-p.x,dy=q[1]-p.y;return Math.abs(dx*p.c+dy*p.s)<p.L/2+mg&&Math.abs(-dx*p.s+dy*p.c)<p.W/2+mg});   // la parte del molo a terra resta sgombra
   if(R()<.85&&!onPier(Q(xx+cw/2,vv+ch/2),Math.hypot(cw,ch)/2+12)){const q=Q(xx+cw/2,vv+ch/2),rot=R()<.3?(R()<.5?Math.PI/4:Math.PI/2):0;K.addX(...q,cw,ch,A+rot,'cont',0,{gap:4})||rot&&K.addX(...q,cw,ch,A,'cont',0,{gap:4})}/* alcune pile ruotate di 45° o 90° (se non c'è posto, dritte) */xx+=cw+rr(58,80)}vv+=ch+rr(62,78)}
  for(const sd of[-1,1])K.addB(...Q(-450,sd*170),rr(250,280),rr(130,150),A,'rect',true,false,'house',PAL_IND,2,0,0);
  for(let i=0,n=ri(2,3);i<n;i++)K.addX(...Q(-420+i*120,-hy-75),rr(80,100),rr(80,100),0,'tank',0,{o:{v:ri(0,1)}});
  K.addB(...Q(-330,hy+55),rr(140,170),rr(110,130),A,'rect',true,false,'house',PAL_COM,1,0,0);
  m.flat.push({k:'rail',pts:[Q(-600,-np*150),Q(-600,np*150)],w:8})})};
// ----- fattoria: aia, cascina e fienili, silos, campi di vario tipo, recinti degli animali -----
GSITE.f=(K,S)=>{const{R,rr,ri,m}=K;S.ends=[[S.x,S.y]];
 K.later.push(()=>{const cR=rr(250,300);if(!circOnRoad(S.x,S.y,cR,10))m.flat.push({k:'circ',t:3,x:S.x,y:S.y,r:cR});
  for(let i=0,nf=ri(3,6);i<nf;i++){const t=S.a+(i+.5)/nf*TAU+rr(-.3,.3),d=rr(400,520),w=rr(230,340),h=rr(170,260),fa=t+1.5708,fx=S.x+Math.cos(t)*d,fy=S.y+Math.sin(t)*d;
   const ow=m.own[K.cell(fx,fy)];if(!rectOnRoad(fx,fy,w,h,fa,10)&&!wetCell(fx,fy)&&(!ow||ow==S.id)){K.clearRect(fx,fy,w,h,fa,6);K.stampR(fx,fy,w,h,fa,10,ZTI.rural,BIO.farm,S.id);
    m.flat.push({k:'field',x:fx,y:fy,w,h,a:fa,v:ri(0,5),s:ri(0,1e6),hedge:R()<.6});if(R()<.3)m.flat.push({k:'tractor',x:fx,y:fy,a:R()*TAU,fa,fw:w,fh:h,col:['#27ae60','#c0392b','#2980b9'][ri(0,2)]})}
   if(R()<.3){const ax=S.x+Math.cos(t)*(d-180),ay=S.y+Math.sin(t)*(d-180);if(!rectOnRoad(ax,ay,80,80,t,10))m.flat.push({k:'animalPen',x:ax,y:ay,w:80,h:80,a:t,s:ri(0,1e6)})}}
  for(let i=0,n=ri(3,5);i<n;i++){const t=S.a+i/n*TAU+rr(-.3,.3),d=rr(190,250);K.addB(S.x+Math.cos(t)*d,S.y+Math.sin(t)*d,rr(130,210),rr(120,180),t,i==0?'L':i==1?'rect':null,false,false,'house',[0,1,2,3],3)}
  for(let i=0,k=ri(1,2);i<k;i++){const t=R()*TAU,d=rr(300,360),sd=rr(60,80);K.addX(S.x+Math.cos(t)*d,S.y+Math.sin(t)*d,sd*ri(1,3),sd,t,'silo',0,{o:{v:ri(0,2)}})}
  if(R()<.6){const t=R()*TAU;K.addX(S.x+Math.cos(t)*rr(120,170),S.y+Math.sin(t)*rr(120,170),64,64,0,'tank',0,{o:{v:1}})}
  if(R()<.7){const h=rr(190,230),c=Math.cos(S.a),s=Math.sin(S.a),T=(u,v)=>[S.x+u*c-v*s,S.y+u*s+v*c],q=[T(-h,-h),T(h,-h),T(h,h),T(-h,h)];for(let i=0;i<4;i++)K.wallLine(q[i][0],q[i][1],q[(i+1)%4][0],q[(i+1)%4][1],14,[q[(i+2)%4]])}})};
// ----- villa: casa padronale col garage, piscina, campo da tennis e un parco (prato, viale alberato col cancello sulla strada, fontana con aiuole,
// laghetto, boschetti, siepi, vialetti). Il lato +v guarda la strada; sx sceglie a caso da che parte stanno piscina, tennis e laghetto -----
GSITE.v=(K,S)=>{const{R,rr,ri,pick,m}=K,c=Math.cos(S.a),s=Math.sin(S.a),W=S.W,H=S.H,T=(u,v)=>[S.x+u*c-v*s,S.y+u*s+v*c],sx=R()<.5?1:-1;S.T=T;S.ends=[T(0,H/2+70)];
 const pool=[sx*W*.26,H*.2],court=[-sx*W*.27,H*.21],fon=[0,H*.04],pond=[-sx*W*.32,-H*.3,rr(44,58)],grove=[sx*W*.34,-H*.39],garage=[sx*W*.36,-H*.13];
 const free=(u,v,r)=>(Math.abs(u-pool[0])>65+r+8||Math.abs(v-pool[1])>35+r+8)&&(Math.abs(u-court[0])>70+r+8||Math.abs(v-court[1])>38+r+8)&&Math.hypot(u-pond[0],v-pond[1])>pond[2]+r+12&&Math.hypot(u-fon[0],v-fon[1])>66+r&&Math.abs(u)>24+r;
 const tr=(u,v,r,sw)=>{if(free(u,v,r)){const q=T(u,v);K.tree(q[0],q[1],r,sw)}};
 K.later.push(()=>{const pp=T(pool[0],pool[1]),cc=T(court[0],court[1]);
  m.flat.push({k:'vpark',x:S.x,y:S.y,w:W,h:H,a:S.a,s:ri(0,1e6),sx,fon,pond,pool,court},{k:'pool',x:pp[0],y:pp[1],w:130,h:70,a:S.a},{k:'court',x:cc[0],y:cc[1],w:140,h:75,a:S.a});
  K.addB(...T(0,-H*.22),rr(190,240),rr(150,190),S.a,pick(['combo','L','U','H','cross']),true,false,'house',[0,1,2,5],4,true,0);
  K.addB(...T(garage[0],garage[1]),rr(90,100),rr(100,110),S.a,'rect',true,false,'house',[0,1,2,5],4,true,0);
  for(let v2=H*.44;v2>H*.13;v2-=36)for(const sd of[-1,1]){const q=T(sd*32,v2);K.tree(q[0],q[1],rr(11,14),1)}                                    // viale alberato dal cancello alla fontana
  for(let i=0,n=ri(7,11);i<n;i++){const t=R()*TAU,d=Math.sqrt(R())*72;tr(grove[0]+Math.cos(t)*d,grove[1]+Math.sin(t)*d*.6,rr(13,20))}     // boschetto
  for(let i=0,n=ri(4,7);i<n;i++){const t=R()*TAU;tr(pond[0]+Math.cos(t)*(pond[2]+30),pond[1]+Math.sin(t)*(pond[2]+24),rr(11,17))}            // alberi attorno al laghetto
  for(const sd of[-1,1])for(let i=0,n=ri(2,4);i<n;i++)tr(sd*W*.42+rr(-22,22),H*.41+rr(-16,10),rr(12,17));                                     // angoli verso la strada
  for(const sd of[-1,1])for(let v2=-H*.42;v2<H*.06;v2+=rr(55,80))if(R()<.7)tr(sd*(W/2-28),v2,rr(11,16));                                        // filari lungo i muri laterali
  if(R()<.85)K.wallRect(S.x,S.y,S.a,W,H,14,[T(0,H/2)])})};
// ----- cava: fossa a gradoni, frantoio, silos, nastro trasportatore, cumuli di massi -----
GSITE.q=(K,S)=>{const{R,rr,ri,m}=K,c=Math.cos(S.a),s=Math.sin(S.a),T=(u,v)=>[S.x+u*c-v*s,S.y+u*s+v*c],rp=S.rp;S.T=T;S.ends=[T(rp+210,0)];
 m.flat.push({k:'pit',x:S.x,y:S.y,r:rp,a:S.a,cv:1,s:ri(0,1e6)});   // la fossa (col nastro verso il frantoio) è disegnata sopra tutto il terreno: niente la copre
 K.later.push(()=>{const p=T(rp+110,-40);K.fitB(p[0],p[1],rr(170,210),rr(120,150),S.a,S.a,'fact','house',PAL_IND,2,0,0);
  K.addX(...T(rp+90,130),rr(70,84)*ri(1,2),76,S.a+1.5708,'silo',0,{o:{v:1}});K.addX(...T(rp+190,90),60,60,0,'tank',0,{o:{v:1}});
  m.flat.push({k:'lot',x:T(rp+150,-150)[0],y:T(rp+150,-150)[1],w:150,h:80,a:S.a,s:ri(0,1e6),mil:1});
  for(let i=0,n=ri(10,18);i<n;i++){const t=rr(1.1,5.2),d=rp+rr(25,150);   // massi attorno alla fossa, non dal lato del frantoio
  K.rock(S.x+Math.cos(S.a+t)*d,S.y+Math.sin(S.a+t)*d,rr(18,60))}})};
// ----- arena (sito 's'): stadio con tribune ad anello, piazzale pedonale tutto attorno, parcheggi sui fianchi. Il campo cambia a ogni arena:
// 0 gladiatori · 1 calcio · 2 basket · 3 atletica · 4 tennis · 5 football americano · 6 baseball · 7 motocross / monster truck.
// Oggetti veri: la facciata esterna e il parapetto del campo (muri con 3-4 varchi allineati), a volte una tribuna coperta (edificio), gli alberi del piazzale.
// Tutto il resto (pubblico, campo, luci, tabelloni, chioschi...) è disegno: PF.arena in AGbake.js -----
// A: semiasse maggiore esterno [min,max] · q: rapporto B/A · n: esponente della superellisse (2 = ellisse, 4 = rettangolo arrotondato) · D: profondità delle tribune
const ARENA_V=[
 {A:[300,360],q:[.78,.84],n:2,D:[85,110]},     // 0 gladiatori (anfiteatro ellittico)
 {A:[320,380],q:[.66,.72],n:4,D:[80,105]},     // 1 calcio
 {A:[230,280],q:[.68,.74],n:3.2,D:[60,80]},    // 2 basket (palazzetto)
 {A:[330,380],q:[.62,.70],n:2.6,D:[75,95]},    // 3 atletica
 {A:[220,270],q:[.70,.78],n:3.2,D:[60,80]},    // 4 tennis (campo centrale)
 {A:[320,380],q:[.62,.70],n:4,D:[80,100]},     // 5 football americano
 {A:[300,350],q:[.86,.94],n:2.4,D:[75,95]},    // 6 baseball
 {A:[310,370],q:[.66,.76],n:2,D:[70,90]}];     // 7 motocross / monster truck
const ARENA_P=70;                                // larghezza del piazzale pedonale attorno alla facciata
const ARENA_GW=40;                               // metà larghezza dei varchi (tunnel d'ingresso) nella facciata e nel parapetto
// punto della superellisse di semiassi a,b ed esponente n all'angolo di parametro t
const sePt=(a,b,n,t)=>{const c=Math.cos(t),s=Math.sin(t);return[a*Math.sign(c)*Math.pow(Math.abs(c),2/n),b*Math.sign(s)*Math.pow(Math.abs(s),2/n)]};
// punti della superellisse equidistanti lungo il bordo (passo step px): servono per muri, file di posti, alberi e lampioni
function seEven(a,b,n,step){const N=480,Q=[];let L=0;
 for(let i=0;i<=N;i++){const p=sePt(a,b,n,i/N*TAU);if(i)L+=Math.hypot(p[0]-Q[i-1][0],p[1]-Q[i-1][1]);p.L=L;Q.push(p)}
 const k=Math.max(12,Math.round(L/step)),ds=L/k,P=[];let j=0;
 for(let i=0;i<k;i++){const d=i*ds;while(j<N-1&&Q[j+1].L<d)j++;const u=(d-Q[j].L)/((Q[j+1].L-Q[j].L)||1);P.push([lerp(Q[j][0],Q[j+1][0],u),lerp(Q[j][1],Q[j+1][1],u)])}
 return P}
// tutta l'impronta dell'arena (superellisse del piazzale più la fascia dei parcheggi) è asciutta?
function arenaDry(S){const R0=S.A+S.P+40;for(let u=-R0;u<=R0;u+=30)for(let w=-R0;w<=R0;w+=30){if(Math.pow(Math.abs(u/(S.A+S.P+10)),S.n)+Math.pow(Math.abs(w/(S.B+S.P+120)),S.n)>1)continue;const q=S.T(u,w);if(wetCell(q[0],q[1]))return false}return true}
function arenaAt(K,x,y){const{R,rr,ri}=K,v=ri(0,ARENA_V.length-1),T0=ARENA_V[v],A=rr(T0.A[0],T0.A[1]),B=A*rr(T0.q[0],T0.q[1]),D=rr(T0.D[0],T0.D[1]),a=R()*Math.PI,c=Math.cos(a),s=Math.sin(a);
 return{x,y,a,A,B,D,P:ARENA_P,n:T0.n,v,r:A+ARENA_P+40,T:(u,w)=>[x+u*c-w*s,y+u*s+w*c]}}
GSITE.s=(K,S)=>{const{R,rr,ri,m}=K,{A,B,D,P,n,T}=S,a=A-D,b=B-D;
 S.ends=[T(A+P+60,0),T(-A-P-60,0)];   // le strade arrivano alle due testate
 const f={k:'arena',x:S.x,y:S.y,a:S.a,A,B,D,P,n,v:S.v,s:ri(0,1e6),r:A+P,gr:0,gt:[[A,0],[-A,0],[0,B],[0,-B]]};m.flat.push(f);
 // parcheggi sui due fianchi, oltre il piazzale (dentro l'area del sito)
 const lh=Math.min(100,A-B+10),lw=Math.min(2*A*.55,300);
 if(lh>=56)for(const sd of[-1,1]){const q=T(0,sd*(B+P+lh/2+4));m.flat.push({k:'lot',x:q[0],y:q[1],w:lw,h:lh,a:S.a,s:ri(0,1e6)})}
 K.later.push(()=>{
  // tribuna coperta (solo negli stadi "squadrati"): un edificio vero sopra le gradinate di un lato lungo; lì la facciata non ha varco
  if(n>=3&&R()<.75){const o=K.addB(...T(0,-(B-D/2)),2*a*.6,D-8,S.a,'rect',true,false,'house',[0,1,2,5],2,0,0);if(o){o.nfz=1;f.gr=1;f.gt=f.gt.slice(0,3)}}
  // anello di muri lungo una superellisse, con i varchi dove servono
  // varco: niente muro dove il pezzo invaderebbe la fascia larga 2×ARENA_GW lungo l'asse del varco (stessa fascia dei tunnel disegnati da AGbake)
  const inG=(u,w,h)=>f.gt.some(q=>q[0]?Math.sign(u)===Math.sign(q[0])&&Math.abs(w)<ARENA_GW+h:Math.sign(w)===Math.sign(q[1])&&Math.abs(u)<ARENA_GW+h);
  const ring=(ra,rb,th,step)=>{const Pt=seEven(ra,rb,n,step);
   for(let i=0;i<Pt.length;i++){const p=Pt[i],q=Pt[(i+1)%Pt.length],mu=(p[0]+q[0])/2,mv=(p[1]+q[1])/2,L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(inG(mu,mv,L/2))continue;
    const c=T(mu,mv);K.wallSeg(c[0],c[1],L+2,th,S.a+Math.atan2(q[1]-p[1],q[0]-p[0]),[],'arena'+S.id)}};
  ring(A-8,B-8,22,62);   // facciata esterna
  ring(a+4,b+4,10,48);   // parapetto del campo (i varchi sono allineati a quelli della facciata)
  // alberi in aiuola sul piazzale, lontano dai varchi
  const gp=f.gt.map(q=>[q[0]?Math.sign(q[0])*(A+P/2):0,q[1]?Math.sign(q[1])*(B+P/2):0]);
  for(const p of seEven(A+P*.58,B+P*.58,n,78))if(gp.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>130)&&R()<.8){const q=T(p[0],p[1]);K.tree(q[0],q[1],rr(11,15))}})};
