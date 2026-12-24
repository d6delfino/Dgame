'use strict';
/* AIRGRUNT · agserver.js — server di gioco sul PC dell'host (Node.js, nessun pacchetto da installare).
   Avvio:   node agserver.js            (porta di agserver-config.json, altrimenti 8080)
            node agserver.js 9000       (altra porta) · aggiungere --apri per aprire anche il gioco nel browser
   - Serve i file del gioco della sua cartella: l'host apre http://localhost:8080, gli amici http://IP-DEL-PC:8080
     (sul router va aperta/inoltrata la porta TCP scelta verso questo PC).
   - Fa da tramite per la partita con un WebSocket su /agws: l'host (il browser di questo PC) si registra con role=host,
     i client con role=join e il codice della partita. Nessun server esterno: niente PeerJS, STUN o TURN.
   Protocollo (testo):
     host → server   "id\n<json>"      messaggio per il client id
     server → host   "id\n<json>"      messaggio dal client id · "id\n\"_o\"" client entrato · "id\n\"_c\"" client uscito · "\n\"_ok\"" host registrato
     client ↔ server "<json>"          messaggi da e per l'host · "\"_ok\"" appena collegato all'host
   Un solo host alla volta: un nuovo host sostituisce il precedente. */
const http=require('http'),https=require('https'),fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os');
const ROOT=__dirname,CFG_FILE='agserver-config.json';
// configurazione facoltativa (agserver-config.json nella cartella del gioco): {"porta":8080,"duckdns_dominio":"airgrunt","duckdns_token":"..."}
let CFG={};try{CFG=JSON.parse(fs.readFileSync(path.join(ROOT,CFG_FILE),'utf8'))}catch(e){if(e.code!=='ENOENT')console.log('Attenzione: '+CFG_FILE+' non leggibile ('+e.message+')')}
const ARGN=process.argv.slice(2).find(a=>/^\d+$/.test(a)),APRI=process.argv.includes('--apri');   // porta da riga di comando (facoltativa) · --apri: apre il gioco nel browser
const PORT=+(ARGN||CFG.porta||process.env.PORT||8080),WS_PATH='/agws',MAX_MSG=16*1024*1024;
const DD=String(CFG.duckdns_dominio||'').replace(/\.duckdns\.org$/i,'').trim(),DT=String(CFG.duckdns_token||'').trim(),DD_ON=!!(DD&&DT&&!/^INCOLLA/i.test(DT));
const LINK=DD?'http://'+DD+'.duckdns.org'+(PORT===80?'':':'+PORT)+'/?entra':'';   // link d'invito: entra direttamente nella partita aperta
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
 '.gif':'image/gif','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.m4a':'audio/mp4','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};

// ===== file del gioco =====
const srv=http.createServer((req,res)=>{
 let u;try{u=decodeURIComponent(new URL(req.url,'http://x').pathname)}catch(_){res.writeHead(400);res.end();return}
 if(u==='/')u='/AGcore.html';
 const f=path.normalize(path.join(ROOT,u));
 if(u==='/agstate'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({host:!!host,code:host?host._code:'',link:LINK}));return}   // c'è una partita aperta? (ingresso con un clic)
 const bn=path.basename(f).toLowerCase();
 if(!f.startsWith(ROOT+path.sep)||bn==='agserver.js'||bn===CFG_FILE){res.writeHead(403);res.end();return}   // niente file fuori dalla cartella del gioco, né il server o la sua configurazione (contiene il token)
 fs.stat(f,(e,st)=>{if(e||!st.isFile()){res.writeHead(404);res.end('404');return}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream','Content-Length':st.size,'Cache-Control':'no-cache'});
  fs.createReadStream(f).pipe(res)})});

// ===== WebSocket minimo (RFC 6455): solo testo, frammenti, ping/pong, chiusura =====
function wsSend(s,str,op){if(s.destroyed||s._closing&&op!==8)return;const p=Buffer.from(str,'utf8'),n=p.length;let h;
 if(n<126){h=Buffer.alloc(2);h[1]=n}else if(n<65536){h=Buffer.alloc(4);h[1]=126;h.writeUInt16BE(n,2)}else{h=Buffer.alloc(10);h[1]=127;h.writeUInt32BE(Math.floor(n/4294967296),2);h.writeUInt32BE(n>>>0,6)}
 h[0]=0x80|(op||1);s.write(Buffer.concat([h,p]))}
function wsClose(s,code,why){if(s._closing||s.destroyed)return;const b=Buffer.alloc(2);b.writeUInt16BE(code||1000,0);const r=Buffer.concat([b,Buffer.from(why||'','utf8')]);
 s._closing=1;const h=Buffer.from([0x88,r.length]);try{s.write(Buffer.concat([h,r]))}catch(_){}setTimeout(()=>s.destroy(),300)}
function wsHandshake(req,sock){const key=req.headers['sec-websocket-key'];if(!key){sock.destroy();return false}
 const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
 sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');
 sock.setNoDelay(true);sock.setKeepAlive(true,15000);return true}
function wsRead(sock,onMsg,onEnd){let buf=Buffer.alloc(0),frag=[],fragN=0,ended=false;const end=()=>{if(ended)return;ended=true;onEnd()};
 sock.on('data',d=>{buf=buf.length?Buffer.concat([buf,d]):d;
  for(;;){if(buf.length<2)return;const fin=buf[0]&0x80,op=buf[0]&15,msk=buf[1]&0x80;let n=buf[1]&127,o=2;
   if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);o=4}else if(n===127){if(buf.length<10)return;n=buf.readUInt32BE(2)*4294967296+buf.readUInt32BE(6);o=10}
   if(n>MAX_MSG){wsClose(sock,1009,'messaggio troppo grande');end();return}
   const mo=o;if(msk)o+=4;if(buf.length<o+n)return;
   const p=Buffer.from(buf.subarray(o,o+n));if(msk)for(let i=0;i<n;i++)p[i]^=buf[mo+(i&3)];buf=buf.subarray(o+n);
   if(op===8){wsClose(sock,1000);end();return}
   if(op===9){if(!sock.destroyed)sock.write(Buffer.concat([Buffer.from([0x8A,Math.min(p.length,125)]),p.subarray(0,125)]));continue}   // ping → pong
   if(op===10)continue;
   if(op===1||op===2||op===0){frag.push(p);fragN+=p.length;if(fragN>MAX_MSG){wsClose(sock,1009);end();return}
    if(fin){const m=Buffer.concat(frag).toString('utf8');frag=[];fragN=0;try{onMsg(m)}catch(e){console.error(e)}}}}});
 sock.on('close',end);sock.on('error',end);sock.on('end',end)}

// ===== partita: un host, tanti client =====
let host=null,nextId=1;const clients=new Map();
const toHost=(id,s)=>{if(host)wsSend(host,id+'\n'+s)};
srv.on('upgrade',(req,sock)=>{
 let u;try{u=new URL(req.url,'http://x')}catch(_){sock.destroy();return}
 if(u.pathname!==WS_PATH||!wsHandshake(req,sock)){sock.destroy();return}
 const role=u.searchParams.get('role'),code=(u.searchParams.get('code')||'').toUpperCase(),who=sock.remoteAddress;
 if(role==='host'){
  if(host)wsClose(host,4000,'sostituito da un nuovo host');   // la vecchia partita lascia il posto
  const me=sock;me._code=code;host=me;
  wsRead(me,m=>{if(host!==me)return;const i=m.indexOf('\n');if(i<0)return;const c=clients.get(+m.slice(0,i));if(c)wsSend(c,m.slice(i+1))},
   ()=>{if(host!==me)return;host=null;console.log('Host uscito: chiudo i client');for(const c of clients.values())wsClose(c,4003,'host uscito');clients.clear()});
  wsSend(me,'\n"_ok"');console.log('Host collegato ('+who+'), codice '+code);return}
 if(role==='join'){
  if(!host){wsClose(sock,4001,'nessun host');return}
  if(code&&host._code&&code!==host._code){wsClose(sock,4002,'codice diverso');return}
  const id=nextId++,me=sock;clients.set(id,me);
  wsRead(me,m=>{if(clients.get(id)===me)toHost(id,m)},()=>{if(clients.get(id)!==me)return;clients.delete(id);toHost(id,'"_c"');console.log('Client '+id+' uscito')});
  toHost(id,'"_o"');wsSend(me,'"_ok"');console.log('Client '+id+' collegato ('+who+')');return}
 wsClose(sock,1008,'ruolo sconosciuto')});
// battito: un ping ogni 20 s tiene aperte le connessioni attraverso i router
setInterval(()=>{for(const s of[host,...clients.values()])if(s&&!s.destroyed)try{s.write(Buffer.from([0x89,0]))}catch(_){}},20000);

function apri(){if(!APRI)return;const u='http://localhost:'+PORT,cmd=process.platform==='win32'?'start "" "'+u+'"':process.platform==='darwin'?'open '+u:'xdg-open '+u;require('child_process').exec(cmd,()=>{})}
const ready=()=>{apri();
 console.log('AIRGRUNT · server di gioco sulla porta '+PORT);
 console.log('  tu (host):   http://localhost:'+PORT);
 for(const [n,l] of Object.entries(os.networkInterfaces()))for(const a of l||[])if(!a.internal&&a.family==='IPv4')console.log('  rete locale: http://'+a.address+':'+PORT+'   ('+n+')');
 console.log(LINK?'  link per gli amici: '+LINK:'  da Internet: http://IL-TUO-IP-PUBBLICO:'+PORT+'   (porta TCP '+PORT+' aperta sul router verso questo PC)')};
let v6=true;srv.on('error',e=>{if(v6&&(e.code==='EAFNOSUPPORT'||e.code==='EADDRNOTAVAIL')){v6=false;srv.listen(PORT,'0.0.0.0',ready);return}if(e.code==='EADDRINUSE'){console.log('Porta '+PORT+' già in uso: il server di gioco è probabilmente già acceso.');apri();setTimeout(()=>process.exit(0),500);return}console.error('Errore del server:',e.message);process.exit(1)});
srv.listen(PORT,'::',ready);   // IPv6 e IPv4 insieme; senza IPv6 solo IPv4


// ===== DuckDNS: il nome resta lo stesso anche se l'IP pubblico cambia (aggiornato all'avvio e ogni 5 minuti; l'IP lo rileva DuckDNS da sé) =====
let ddLast='';
function ddUpdate(){if(!DD_ON)return;
 https.get('https://www.duckdns.org/update?domains='+encodeURIComponent(DD)+'&token='+encodeURIComponent(DT)+'&ip=&verbose=true',{timeout:15000},r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>{
  const L=b.trim().split(/\r?\n/),ok=L[0]==='OK',ip=L[1]||'',st=ok?'OK '+ip+(L[3]==='UPDATED'?' (aggiornato)':''):'ERRORE: risposta "'+b.trim()+'" (dominio o token sbagliati?)';
  if(st!==ddLast){ddLast=st;console.log('DuckDNS '+DD+'.duckdns.org: '+st)}})}).on('error',e=>console.log('DuckDNS non raggiungibile: '+e.message)).on('timeout',function(){this.destroy()})}
if(DD_ON){ddUpdate();setInterval(ddUpdate,5*60*1000)}
else if(DD)console.log('DuckDNS: manca il token in '+CFG_FILE+' (il nome '+DD+'.duckdns.org non viene aggiornato)');
