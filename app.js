{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
/* anonymous usage analytics: live site only; off when the browser sends Do Not Track / Global Privacy Control */
const TRK=(()=>{const live=/github\.io$/.test(location.hostname)||!!window.__fztrack,off=navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.globalPrivacyControl===true||ls.get('fz_notrack')==='1';
  if(!live||off||!window.FZ_SUPA)return()=>{};
  const rid=n=>{let s='';const a=crypto.getRandomValues(new Uint8Array(n));for(const x of a)s+='abcdefghijklmnopqrstuvwxyz0123456789'[x%36];return s};
  let vid=ls.get('fz_vid');if(!vid){vid=rid(12);ls.set('fz_vid',vid)}
  let sid;try{sid=sessionStorage.getItem('fz_sid');if(!sid){sid=rid(10);sessionStorage.setItem('fz_sid',sid)}}catch(e){sid=rid(10)}
  const mobile=matchMedia('(pointer:coarse)').matches;
  return(name,o={})=>{try{fetch(FZ_SUPA.url+'/rest/v1/events',{method:'POST',keepalive:true,headers:{apikey:FZ_SUPA.key,'Content-Type':'application/json',Prefer:'return=minimal'},
    body:JSON.stringify({vid,sid,name,lang:window.FZ_LANG||'en',plat:o.plat||null,ref:o.ref||null,mobile,props:o.props||null})}).catch(()=>{})}catch(e){}}})();
try{if(!sessionStorage.getItem('fz_v')){sessionStorage.setItem('fz_v','1');let r='';try{const h=document.referrer?new URL(document.referrer).hostname:'';r=h&&h!==location.hostname?h.slice(0,80):''}catch(e){}TRK('visit',{ref:r,props:{installed:matchMedia('(display-mode: standalone)').matches}})}}catch(e){}
if(window.FZ_GC&&/github\.io$/.test(location.hostname)&&navigator.doNotTrack!=='1'){const g=document.createElement('script');g.async=true;g.src='https://gc.zgo.at/count.js';g.dataset.goatcounter='https://'+FZ_GC+'.goatcounter.com/count';document.head.appendChild(g)}
const GLY={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const CL={book:['Book','#a88865','≡'],brilliant:['Brilliant','#1baaa6','!!'],great:['Great','#5c8bb0','!'],best:['Best','#81b64c','★'],excellent:['Excellent','#96bc4b','✓'],good:['Good','#95af8a','✓'],inaccuracy:['Inaccuracy','#e0a800','?!'],mistake:['Mistake','#e58f2a','?'],miss:['Miss','#ee6b55','✕'],blunder:['Blunder','#ca3431','??']};
const ERR=['inaccuracy','mistake','miss','blunder'],BIG=['mistake','miss','blunder'];
const PL={book:'Book',brilliant:'Brilliant',great:'Great',best:'Best',excellent:'Excellent',good:'Good',inaccuracy:'Inaccuracies',mistake:'Mistakes',miss:'Misses',blunder:'Blunders'};
const DESC={book:'A known opening move.',brilliant:'A sacrifice the engine agrees with.',great:'The only good move here: every alternative was clearly worse.',best:"The engine's top move.",excellent:'Almost as good as the best move.',good:'Playable, a bit weaker than the best move.'};
const CATS={pin:'Walked into a pin',skewer:'Walked into a skewer',discovered:'Allowed a discovered attack','king-safety':'Weakened the king',development:'Slow development',pawns:'Pawn weaknesses',activity:'Passive pieces',mate:'Allowed a forced mate','missed-mate':'Missed a forced mate',hanging:'Left material hanging',fork:'Walked into a fork','missed-fork':'Missed a fork','missed-win':'Missed winning material',positional:'Positional or long-term'};
const PRE={q:[12,300],s:[16,900],d:[20,2500]},ENG='sf19';
const VAL={p:1,n:3,b:3,r:5,q:9,k:0},NAME={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const STARS=[['Magnus Carlsen','MagnusCarlsen'],['Hikaru Nakamura','Hikaru'],['Alireza Firouzja','Firouzja2003'],['Jan-Krzysztof Duda','Polish_fighter3000'],['Fabiano Caruana','FabianoCaruana'],['Levy Rozman','GothamChess']];
const SAMPLE=`[Event "Paris"]
[White "Morphy"]
[Black "Duke Karl"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`;

/* ---------- state ---------- */
let ME=(ls.get('cr_me')||'').toLowerCase();
function who(name){const n=String(name||'Player'),own=!!ME&&n.toLowerCase()===ME;return{own,S:own?'You':n,s:own?'you':n,P:own?'Your':n+'’s',p:own?'your':n+'’s',is:own?'you’re':n+' is',v:own?'':'s'}}
const whoU=()=>who(ls.get('cr_user')||UN);
const nameIn=(gm,c)=>(c==='w'?gm.h.White:gm.h.Black)||(c==='w'?'White':'Black');
let ONB=false,ONBK=0,ONBT='',G=null,cur=0,flip=false,V=null,R=null,PZ=null,SEL=null,sample=null,UN=(ls.get('cr_user')||'').toLowerCase();
let TOK={dead:true},BT=null;
const X=new Map();

/* ---------- engine (queued worker) ---------- */
let W=null,Q=[],busy=null,info={};
function engine(){
  if(W)return;
  W=new Worker('stockfish-19-lite-single.js');
  W.onmessage=e=>{const l=String(e.data);
    if(l.startsWith('info')&&l.includes(' score ')&&l.includes(' pv ')){const mp=/ multipv (\d+)/.exec(l);info[mp?mp[1]:'1']=l}
    else if(l.startsWith('bestmove')&&busy){const j=busy;busy=null;j.res({info:info['1'],info2:info['2'],best:l.split(' ')[1]});next()}};
  W.onerror=()=>{$('ptxt').textContent='The engine failed to load on this device. Try reloading the page.'};
  W.postMessage('uci');W.postMessage('setoption name Hash value 32');W.postMessage('ucinewgame');
}
function next(){if(busy||!Q.length)return;busy=Q.shift();info={};W.postMessage('setoption name MultiPV value '+busy.mp);W.postMessage('position fen '+busy.fen);W.postMessage(`go depth ${busy.d} movetime ${busy.ms}`)}
function think(fen,[d,ms],mp=2){engine();return new Promise(res=>{Q.push({fen,d,ms,mp,res});next()})}
function stopEngine(){const q=Q;Q=[];q.forEach(j=>j.res(null));if(busy&&W)W.postMessage('stop')}

const score=(l,stm)=>{const m=/score (cp|mate) (-?\d+)/.exec(l||'');if(!m)return null;return m[1]==='cp'?{cp:+m[2]*stm}:+m[2]===0?{mate:stm>0?-0.5:0.5}:{mate:+m[2]*stm}};
const win=e=>{const cp=e.mate!=null?(e.mate>0?1:-1)*(10000-Math.abs(e.mate)*10):e.cp;return 50+50*(2/(1+Math.exp(-0.00368208*Math.max(-4000,Math.min(4000,cp))))-1)};
const fmt=e=>!e?'…':e.mate!=null&&Math.abs(e.mate)<1?'#':e.mate!=null?(e.mate>0?'M':'-M')+Math.abs(e.mate):(e.cp>0?'+':'')+(e.cp/100).toFixed(1);
const accOf=l=>Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*l)-3.1669));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
/* lichess-style game accuracy: (volatility-weighted mean + harmonic mean) / 2 */
function gameAcc(gm,col){
  const N=gm.fens.length-1;if(N<1)return null;
  const wp=[];for(let i=0;i<=N;i++){if(!gm.ev[i])return null;wp.push(win(gm.ev[i]))}
  const ws=Math.max(2,Math.min(8,Math.floor(N/10))),wins=[];
  for(let k=0;k<ws-2;k++)wins.push(wp.slice(0,ws));
  for(let k=0;k+ws<=wp.length;k++)wins.push(wp.slice(k,k+ws));
  const sd=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length)};
  const W=wins.map(a=>Math.max(.5,Math.min(12,sd(a))));
  const acc=[],wt=[];
  for(let i=1;i<=N;i++){const m=gm.mv[i-1];if(m.color!==col)continue;
    const a=col==='w'?wp[i-1]:100-wp[i-1],b=col==='w'?wp[i]:100-wp[i],d=Math.max(0,a-b);
    acc.push(Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*d)-3.1669+1)));wt.push(W[i-1]??1)}
  if(!acc.length)return null;
  const wm=acc.reduce((s,a,k)=>s+a*wt[k],0)/wt.reduce((s,x)=>s+x,0),hm=acc.length/acc.reduce((s,a)=>s+1/Math.max(a,1),0);
  return (wm+hm)/2;
}
/* game rating: anchored on the player's rating, moved by accuracy vs what is typical at that rating */
const GRT=[[30,150],[40,300],[50,500],[60,750],[70,1050],[75,1300],[80,1600],[85,2000],[90,2450],[95,2850],[100,3100]];
const lerp=(x,T,a,b)=>{if(x<=T[0][a])return T[0][b];for(let k=1;k<T.length;k++)if(x<=T[k][a]){const[p,q]=[T[k-1],T[k]];return p[b]+(x-p[a])/(q[a]-p[a])*(q[b]-p[b])}return T[T.length-1][b]};
const accToR=a=>lerp(a,GRT,0,1),expAcc=r=>lerp(r,GRT,1,0);
function gameRating(acc,n,elo){
  if(acc==null||!n)return null;const ra=accToR(acc);
  if(!(elo>0))return Math.round(ra/10)*10;
  const w=n/(n+18),d=Math.max(-900,Math.min(900,ra-elo));
  return Math.max(100,Math.round((elo+w*d)/10)*10)}
const stmOf=fen=>fen.split(' ')[1]==='w'?1:-1;
const uciOf=m=>m.from+m.to+(m.promotion||'');
const tStr=s=>{if(s==null)return'';s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}`};
const secs=s=>s<60?Math.round(s)+'s':tStr(s);
function linkKey(l){l=String(l||'');if(/chess\.com\/game\//.test(l))return'L'+hash(l);const m=/^https?:\/\/lichess\.org\/([A-Za-z0-9]{8})/.exec(l);return m?'L'+hash('https://lichess.org/'+m[1]):''}
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)+s.length.toString(36)}

/* ---------- storage (IndexedDB) ---------- */
const DB={p:null,
  open(){return this.p||(this.p=new Promise(res=>{try{const r=indexedDB.open('blundr',1);r.onupgradeneeded=()=>r.result.createObjectStore('g',{keyPath:'k'});r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}}))},
  async tx(mode,fn){const d=await this.open();if(!d)return null;return new Promise(res=>{try{const q=fn(d.transaction('g',mode).objectStore('g'));q.onsuccess=()=>res(q.result??null);q.onerror=()=>res(null)}catch(e){res(null)}})},
  get(k){return this.tx('readonly',s=>s.get(k))},put(v){return this.tx('readwrite',s=>s.put(v))},all(){return this.tx('readonly',s=>s.getAll()).then(a=>a||[])}};

/* ---------- openings ---------- */
let OPEN=null;
const openP=fetch('openings.json').then(r=>r.json()).then(j=>OPEN=j).catch(()=>OPEN={});
const slugName=u=>{const s=decodeURIComponent(String(u||'').split('/openings/')[1]||'');return s.split(/-\d/)[0].replace(/-/g,' ').replace(/\s+/g,' ').trim()};
const famOf=g=>g._fam!==undefined?g._fam:(g._fam=family(gOpen(g)));
function family(n){if(!n)return'';const w=n.replace(/:.*/,'').split(' ');const i=w.findIndex(x=>/^(Defense|Defence|Opening|Game|Gambit|Attack|System|Countergambit)$/.test(x));return(i>=0?w.slice(0,i+1):w.slice(0,3)).join(' ')}
function bookify(gm){
  let name=null,inB=true;
  for(let i=1;i<gm.fens.length&&inB;i++){const v=OPEN&&OPEN[gm.fens[i].split(' ').slice(0,4).join(' ')];if(v!==undefined){gm.book[i]=true;if(v)name=v}else inB=false}
  if(name){const[eco,n]=name.split('|');gm.eco=eco;gm.opening=n}else if(gm.h.ECOUrl){gm.opening=slugName(gm.h.ECOUrl);gm.eco=gm.h.ECO||''}
}

/* ---------- parsing ---------- */
function parse(txt){
  const raw=String(txt).replace(/\r/g,'');
  const clk=[...raw.matchAll(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map(m=>+m[1]*3600+ +m[2]*60+ +m[3]);
  const c=new Chess();
  if(!c.load_pgn(raw.replace(/\{[^}]*\}/g,' ').replace(/\$\d+/g,' '),{sloppy:true}))return null;
  const h=c.header(),mv=c.history({verbose:true});if(!mv.length)return null;
  const start=h.FEN||START,r=new Chess(start),fens=[start];
  for(const m of mv){r.move(m.san,{sloppy:true});fens.push(r.fen())}
  const gm={h,mv,fens,pgn:raw,ev:[],bm:[],cl:[],loss:[],book:[],clk:[],spent:[],ex:[]};
  const tc=/^(\d+)(?:\+(\d+(?:\.\d+)?))?$/.exec(h.TimeControl||'');
  if(clk.length===mv.length&&tc){gm.base=+tc[1];gm.inc=tc[2]?+tc[2]:0;
    for(let i=1;i<=mv.length;i++){gm.clk[i]=clk[i-1];const prev=i>2?clk[i-3]:gm.base;gm.spent[i]=Math.max(0,prev-clk[i-1]+gm.inc)}}
  gm.key=linkKey(h.Link||h.Site)||hash((h.Date||'')+'|'+mv.map(m=>m.san).join(' '));
  return gm;
}
function meOf(gm,u){u=(u||'').toLowerCase();return u&&(gm.h.Black||'').toLowerCase()===u?'b':'w'}
const before=(gm,i)=>gm.clk[i]!=null?gm.clk[i]+gm.spent[i]-gm.inc:null;
const press=(gm,i)=>{const b=before(gm,i);return b!=null&&b<=Math.max(20,gm.base*.1)};

/* ---------- board helpers ---------- */
function boardOf(fen){return fen.split(' ')[0].split('/').map(row=>{const r=[];for(const ch of row){if(/\d/.test(ch))for(let i=0;i<+ch;i++)r.push(null);else r.push(ch)}return r})}
const pos=s=>{const f=s.charCodeAt(0)-97,r=+s[1]-1;return flip?[7-f,r]:[f,7-r]};
function pieceOn(fen,sq){return boardOf(fen)[8-+sq[1]][sq.charCodeAt(0)-97]}
function mat(fen){let s=0;for(const ch of fen.split(' ')[0]){const v=VAL[ch.toLowerCase()];if(v)s+=ch===ch.toUpperCase()?v:-v}return s}
function nonPawn(fen){let s=0;for(const ch of fen.split(' ')[0]){const l=ch.toLowerCase();if('nbrq'.includes(l)&&l!==ch.toUpperCase())s+=VAL[l]}return s}
function lineOf(fen,pv){const c=new Chess(fen),o={sans:[],fens:[],ucis:[]};for(const u of(pv||[]).slice(0,10)){const mv=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});if(!mv)break;o.sans.push(mv.san);o.fens.push(c.fen());o.ucis.push(u)}return o}
function expand(b,fen){const L=lineOf(fen,b.pv&&b.pv.length?b.pv:[b.uci]);b.san=L.sans[0]||b.uci;b.line=L.sans;b.fens=L.fens;b.ucis=L.ucis;return b}

/* ---------- classification ---------- */
function sac(gm,i){
  const m=gm.mv[i-1];if(m.piece==='p'||m.piece==='k')return false;
  const val=VAL[m.piece],cap=m.captured?VAL[m.captured]:0;if(val-cap<2)return false;
  for(const x of new Chess(gm.fens[i]).moves({verbose:true}).filter(x=>x.to===m.to)){
    if(VAL[x.piece]<val)return true;
    const d=new Chess(gm.fens[i]);d.move(x);if(!d.moves({verbose:true}).some(y=>y.to===m.to))return true}
  return false;
}
function classify(gm,i){
  const m=gm.mv[i-1],a=gm.ev[i-1],b=gm.ev[i];if(!a||!b)return;
  const s=m.color==='w'?1:-1,pw=e=>s>0?win(e):100-win(e),wa=pw(a),wb=pw(b),l=Math.max(0,wa-wb);
  gm.loss[i]=l;
  const bst=gm.bm[i-1],isB=bst&&bst.uci===uciOf(m);
  let c=isB?'best':l<2?'excellent':l<5?'good':l<10?'inaccuracy':l<20?'mistake':'blunder';
  if((isB||l<1)&&wa<97&&wb>=45&&sac(gm,i))c='brilliant';
  else if(isB&&bst.e2&&wa-pw(bst.e2)>=12&&pw(bst.e2)<80)c='great';
  const pc=gm.cl[i-1];if(i>1&&(pc==='mistake'||pc==='blunder')&&(c==='inaccuracy'||c==='mistake'))c='miss';
  if(gm.book[i]&&l<10)c='book';
  gm.cl[i]=c;
}
const phase=(gm,i)=>nonPawn(gm.fens[i-1])<=14?'e':i<=24?'o':'m';

/* ---------- built-in explanations ---------- */
function targets(fen,sq){
  const p=fen.split(' '),pc=pieceOn(fen,sq);if(!pc)return[];
  p[1]=pc===pc.toUpperCase()?'w':'b';p[3]='-';
  let c;try{c=new Chess(p.join(' '))}catch(e){return[]}
  return c.moves({square:sq,verbose:true}).filter(m=>m.captured).map(m=>({sq:m.to,p:m.captured}));
}
function forkOf(fen,sq){
  const pc=pieceOn(fen,sq);if(!pc)return null;const v=VAL[pc.toLowerCase()]||0;
  const c=new Chess(fen),chk=c.in_check();
  const t=targets(fen,sq).filter(x=>x.p==='k'||VAL[x.p]>=Math.max(3,v)||VAL[x.p]>v);
  const names=t.map(x=>x.p==='k'?'king':`${NAME[x.p]} on ${x.sq}`);
  if(chk&&!names.includes('king'))names.unshift('king');
  return names.length>=2?{piece:NAME[pc.toLowerCase()],names:[...new Set(names)].slice(0,3)}:null;
}
function firstCap(fen,ucis,parity){const c=new Chess(fen);for(let j=0;j<Math.min(4,ucis.length);j++){const mv=c.move({from:ucis[j].slice(0,2),to:ucis[j].slice(2,4),promotion:ucis[j][4]});if(!mv)break;if(j%2===parity&&mv.captured)return mv}return null}
const amount=x=>x>=9?'a queen or more':x>=5?`${x} points (a rook or more)`:x>=3?`${x} points (a piece)`:x===2?'two pawns':'a pawn';
/* ---- motif detection helpers ---- */
const sqOf=(f,r)=>'abcdefgh'[f]+(r+1);
const pAt=(b,f,r)=>f<0||f>7||r<0||r>7?undefined:b[7-r][f];
const isWp=p=>p&&p===p.toUpperCase();
const andList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const DIRS={b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]]};DIRS.q=[...DIRS.b,...DIRS.r];
function pinsFrom(fen,sq){
  const b=boardOf(fen),f0=sq.charCodeAt(0)-97,r0=+sq[1]-1,me=pAt(b,f0,r0);if(!me)return[];
  const t=me.toLowerCase();if(!DIRS[t])return[];const out=[];
  for(const[df,dr]of DIRS[t]){let f=f0+df,r=r0+dr,X=null,xs=null;
    while(pAt(b,f,r)!==undefined){const p=pAt(b,f,r);if(p){if(isWp(p)===isWp(me))break;if(!X){X=p;xs=sqOf(f,r)}else{const Y=p,ys=sqOf(f,r),xv=X.toLowerCase(),yv=Y.toLowerCase();
          if((yv==='k'||VAL[yv]>VAL[xv])&&xv!=='k'&&VAL[xv]>=3)out.push({kind:'pin',x:xv,xs,y:yv,ys});
          else if((xv==='k'||VAL[xv]>VAL[yv])&&VAL[yv]>=3)out.push({kind:'skewer',x:xv,xs,y:yv,ys});
          break}}f+=df;r+=dr}}
  return out;
}
function discFrom(before,after,mover,movedTo){
  const b=boardOf(after),out=[];
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=pAt(b,f,r);if(!p||isWp(p)!==(mover==='w')||!DIRS[p.toLowerCase()])continue;const s=sqOf(f,r);if(s===movedTo)continue;
    const was=new Set(targets(before,s).map(x=>x.sq));for(const x of targets(after,s))if(!was.has(x.sq)&&(x.p==='k'||VAL[x.p]>=3))out.push({by:p.toLowerCase(),on:x.p,sq:x.sq})}
  return out;
}
function motifs(fenBefore,uci,tp='the'){
  const c=new Chess(fenBefore),mv=c.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]});if(!mv)return{ph:[],kinds:[]};
  const after=c.fen(),ph=[],kinds=[];
  if(c.in_checkmate()){ph.push('delivers checkmate');kinds.push('mate');return{ph,kinds,mv}}
  const fk=forkOf(after,mv.to);if(fk){ph.push(`forks ${tp} ${andList(fk.names)}`);kinds.push('fork')}
  for(const p of pinsFrom(after,mv.to).slice(0,1)){if(p.kind==='pin'){ph.push(`pins ${tp} ${NAME[p.x]} on ${p.xs} to ${tp==='the'?'the':tp} ${NAME[p.y]}`);kinds.push('pin')}else{ph.push(`skewers ${tp} ${NAME[p.x]}, winning ${tp} ${NAME[p.y]} behind it`);kinds.push('skewer')}}
  const d=discFrom(fenBefore,after,mv.color,mv.to);if(d.length){ph.push(`opens a discovered attack by the ${NAME[d[0].by]} on ${tp} ${d[0].on==='k'?'king':NAME[d[0].on]}`);kinds.push('discovered')}
  if(!ph.length){const mvv=VAL[mv.piece]||0,hit=targets(after,mv.to).filter(x=>x.p!=='k'&&VAL[x.p]>mvv&&VAL[x.p]>=3).sort((a,b)=>VAL[b.p]-VAL[a.p])[0];if(hit){ph.push(`attacks ${tp} ${NAME[hit.p]} on ${hit.sq}`);kinds.push('threat')}}
  if(!ph.length&&mv.san.includes('+'))ph.push('gives check');
  if(mv.captured&&!ph.length)ph.push(`takes ${tp} ${NAME[mv.captured]}`);
  return{ph,kinds,mv};
}
function pawnFaults(fen,col){
  const b=boardOf(fen),files=Array(8).fill(0);for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=pAt(b,f,r);if(p&&p.toLowerCase()==='p'&&isWp(p)===(col==='w'))files[f]++}
  let doubled=0,iso=0;for(let f=0;f<8;f++){if(files[f]>1)doubled+=files[f]-1;if(files[f]&&!(files[f-1]||0)&&!(files[f+1]||0))iso+=files[f]}return{doubled,iso};
}
function mobility(fen,col){const p=fen.split(' ');p[1]=col;p[3]='-';try{return new Chess(p.join(' ')).moves().length}catch(e){return 0}}
function positional(gm,i,w){
  const m=gm.mv[i-1],col=m.color,before=gm.fens[i-1],after=gm.fens[i],b=gm.bm[i-1],out=[];let cat='';
  const cr=before.split(' ')[2],had=col==='w'?/[KQ]/.test(cr):/[kq]/.test(cr),has=col==='w'?/[KQ]/.test(after.split(' ')[2]):/[kq]/.test(after.split(' ')[2]);
  if(m.piece==='k'&&!m.flags.includes('k')&&!m.flags.includes('q')&&had&&!has&&nonPawn(before)>20){out.push(`Moving the king gives up the right to castle and leaves it stuck in the centre.`);cat='king-safety'}
  if(!cat&&m.piece==='p'){const bb=boardOf(before),kr=col==='w'?0:7;let kf=-1;for(let f=0;f<8;f++){const p=pAt(bb,f,kr);if(p&&p.toLowerCase()==='k'&&isWp(p)===(col==='w'))kf=f}
    const mf=m.from.charCodeAt(0)-97;if(kf>=0&&(kf>=6||kf<=2)&&Math.abs(mf-kf)<=1&&nonPawn(before)>20){out.push(`Pushing this pawn weakens the shield in front of ${w.p} king.`);cat='king-safety'}}
  if(!cat&&i<=18&&m.piece==='q'&&(col==='w'?+m.to[1]>=3:+m.to[1]<=6)){const bb=boardOf(before),r0=col==='w'?0:7;let home=0;for(const f of[1,2,5,6]){const p=pAt(bb,f,r0);if(p&&'nb'.includes(p.toLowerCase())&&isWp(p)===(col==='w'))home++}if(home>=2){out.push(`It brings the queen out early while ${home} minor pieces are still at home.`);cat='development'}}
  if(!cat&&i<=18&&i>2){const prev=gm.mv[i-3];if(prev&&prev.to===m.from&&m.piece!=='p'&&!m.captured){out.push(`It moves the same piece twice in the opening instead of developing another one.`);cat='development'}}
  if(!cat&&m.piece==='n'&&/^[ah]/.test(m.to)&&!m.captured){out.push(`A knight on the edge of the board controls few squares.`);cat='activity'}
  if(!cat){const pa=pawnFaults(before,col),pb=pawnFaults(after,col);if(pb.doubled>pa.doubled){out.push(`It leaves ${w.p} pawns doubled, a long-term weakness.`);cat='pawns'}else if(pb.iso>pa.iso){out.push(`It leaves an isolated pawn that will be hard to defend.`);cat='pawns'}}
  if(!cat&&b&&b.fens&&b.fens.length){const ma=mobility(after,col),mb=mobility(b.fens[0],col);if(mb-ma>=6){out.push(`${b.san} keeps ${w.p} pieces more active: about ${mb-ma} more moves available afterwards.`);cat='activity'}}
  return{out,cat};
}
function explainMove(gm,i){
  if(gm.ex[i])return gm.ex[i];
  const m=gm.mv[i-1],s=m.color==='w'?1:-1,b=gm.bm[i-1],r=gm.bm[i],evA=gm.ev[i],evB=gm.ev[i-1],w=who(nameIn(gm,m.color)),opp=who(nameIn(gm,m.color==='w'?'b':'w'));let cat='positional',what='',why='',fix='';
  const mateFor=e=>e&&e.mate!=null&&Math.abs(e.mate)>=1?e.mate*s:null,wp=e=>e?Math.round(s>0?win(e):100-win(e)):null;
  const chance=()=>{const a=wp(evB),z=wp(evA);return a!=null&&z!=null&&a-z>=3?`${w.P} winning chances dropped from ${a}% to ${z}%.`:`The evaluation went from ${fmt(evB)} to ${fmt(evA)}.`};
  const better=()=>{if(!b)return'';const mo=motifs(gm.fens[i-1],b.ucis[0]);return`<b>${b.san}</b>${mo.ph.length?`, which ${andList(mo.ph.slice(0,2))}`:''}. It keeps ${fmt(evB)}${b.line.length>1?`; the plan: ${b.line.slice(0,4).join(' ')}`:''}.`};
  if(mateFor(evA)!=null&&mateFor(evA)<0&&r){
    const L=r.line.slice(0,5),last=r.fens[Math.min(r.fens.length,9)-1],mateUci=r.ucis[Math.min(r.ucis.length,9)-1]||'',mp=last&&mateUci?pieceOn(last,mateUci.slice(2,4)):null,back=mp&&'rq'.includes(mp.toLowerCase())&&/[18]$/.test(mateUci.slice(2,4));
    what=`This allows a forced mate in ${Math.abs(evA.mate)}${back&&Math.abs(evA.mate)<=3?', a back-rank mate':''}.`;why=`${opp.S} can force checkmate: ${L.join(' ')}. Every defence fails.`;cat='mate'}
  else if(mateFor(evB)>0&&!(mateFor(evA)>0)&&b){what=`${w.S} had a forced mate in ${Math.abs(evB.mate)} and missed it.`;why=`The game should have ended here; after ${m.san} ${opp.s} ${opp.own?'are':'is'} back in it (${fmt(evA)}).`;fix=`<b>${b.san}</b> starts the mate: ${b.line.slice(0,5).join(' ')}.`;cat='missed-mate'}
  else{
    if(r&&r.fens&&r.fens.length){
      let k=Math.min(r.fens.length,4),lost=s*(mat(gm.fens[i])-mat(r.fens[k-1]));
      if(lost<2&&r.fens.length>4&&(gm.loss[i]||0)>=10){const k2=Math.min(r.fens.length,8),l2=s*(mat(gm.fens[i])-mat(r.fens[k2-1]));if(l2>=2){k=k2;lost=l2}}
      if(lost>=2){
        const mo=motifs(gm.fens[i],r.ucis[0],w.p),cap=firstCap(gm.fens[i],r.ucis,0),seq=r.line.slice(0,k).join(' ');cat='hanging';
        if(cap&&cap.to===m.to){what=`${w.S} moved ${w.own?'your':'their'} ${NAME[m.piece]} to ${m.to}, where it isn’t safe.`;why=`${opp.S} can take it without giving anything back: after ${seq} ${w.is} down ${amount(lost)}.`}
        else if(mo.kinds.length&&mo.kinds[0]!=='mate'){what=`This allows ${r.line[0]}, which ${mo.ph[0]}.`;why=`There is no good defence: after ${seq} ${w.is} down ${amount(lost)}.`;if(mo.kinds[0]!=='threat')cat=mo.kinds[0]}
        else if(cap){const pv={p:1,n:3,b:3,r:5,q:9}[cap.captured]||1;what=lost-pv>=2?`This leaves ${w.p} ${NAME[cap.captured]} on ${cap.to} undefended, and taking it opens up ${w.p} position.`:`This leaves ${w.p} ${NAME[cap.captured]} on ${cap.to} undefended.`;why=`${opp.S} can win it for free: ${seq}, and ${w.is} down ${amount(lost)}.`}
        else{what=`This move loses material.`;why=`After ${seq} ${w.s} lose${w.v} ${amount(lost)} with no compensation.`}
      }
    }
    if(!what&&b&&b.fens&&b.fens.length){
      let k=Math.min(b.fens.length,4),gain=s*(mat(b.fens[k-1])-mat(gm.fens[i-1]));
      if(gain<2&&b.fens.length>4&&(gm.loss[i]||0)>=10){const k2=Math.min(b.fens.length,8),g2=s*(mat(b.fens[k2-1])-mat(gm.fens[i-1]));if(g2>=2){k=k2;gain=g2}}
      if(gain>=2){const mo=motifs(gm.fens[i-1],b.ucis[0]);
        what=`${w.S} missed a chance to win ${amount(gain)}.`;why=`${opp.P} position had a weakness, and ${m.san} let it go. ${chance()}`;
        fix=`<b>${b.san}</b>${mo.ph.length?`, which ${andList(mo.ph.slice(0,2))}`:''}. It wins ${amount(gain)}: ${b.line.slice(0,k).join(' ')}.`;cat=mo.kinds.length&&mo.kinds[0]==='fork'?'missed-fork':'missed-win'}
    }
    if(!what&&r&&r.ucis&&r.ucis.length&&(gm.loss[i]||0)>=10){const mo=motifs(gm.fens[i],r.ucis[0],w.p);if(mo.kinds.length&&mo.kinds[0]!=='mate'){what=`This allows ${r.line[0]}, which ${mo.ph[0]}.`;why=chance();cat=mo.kinds[0]==='threat'?'hanging':mo.kinds[0]}}
    if(!what){const pz=positional(gm,i,w);if(pz.out.length){what=pz.out.join(' ');cat=pz.cat}else{const adv=wp(evB)>=55;what=`${m.san} loses no material, but it ${adv?`gives away part of ${w.p} advantage`:`makes ${w.p} position harder to hold`}${r&&r.line[0]?`: ${opp.p} strongest reply is ${r.line[0]}`:''}.`}why=chance()}
  }
  if(!fix)fix=better();
  if(gm.cl[i]==='miss')why+=` ${opp.S} had just gone wrong, and this move let ${opp.own?'you':'them'} off the hook.`;
  const note=press(gm,i)?`${w.S} had only ${tStr(before(gm,i))} on the clock.`:'';
  const strip=x=>x.replace(/<[^>]+>/g,'');
  return gm.ex[i]={text:[what,why,fix?'Better was '+strip(fix):'',note].filter(Boolean).join(' '),cat,what,why,fix,note};
}

/* ---------- analysis core ---------- */
async function analyzeGm(gm,pre,tok,onStep){
  const n=gm.fens.length;
  for(let i=0;i<n;i++){
    if(tok.dead)return false;
    if(!gm.ev[i]){
      const fen=gm.fens[i],c=new Chess(fen),stm=stmOf(fen);
      if(c.in_checkmate())gm.ev[i]={mate:stm>0?-0.5:0.5};
      else if(c.game_over())gm.ev[i]={cp:0};
      else{const r=await think(fen,pre);if(!r||tok.dead)return false;
        gm.ev[i]=score(r.info,stm)||{cp:0};const pv=/ pv (.+)$/.exec(r.info||'');
        gm.bm[i]=expand({uci:r.best,pv:pv?pv[1].trim().split(' '):[r.best],e2:score(r.info2,stm)},fen)}
    }
    if(i>0)classify(gm,i);
    onStep&&onStep(i,n);
  }
  gm.done=true;return true;
}
function meta(gm){
  const me=gm.me,accs={w:[],b:[]},cnt={},ph={o:0,m:0,e:0},pa={o:[0,0],m:[0,0],e:[0,0]},cats={},pz=[];let tp=0,errs=0;
  Object.keys(CL).forEach(k=>cnt[k]=0);
  for(let i=1;i<=gm.mv.length;i++){
    const l=gm.loss[i],col=gm.mv[i-1].color;if(l!=null&&!gm.book[i]){accs[col].push(accOf(l));if(col===me){const q=pa[phase(gm,i)];q[0]+=accOf(l);q[1]++}}
    if(col!==me||!gm.cl[i])continue;cnt[gm.cl[i]]++;
    if(BIG.includes(gm.cl[i])&&gm.bm[i-1]){errs++;const P=phase(gm,i);ph[P]++;const tpx=press(gm,i);if(tpx)tp++;const x=explainMove(gm,i);cats[x.cat]=(cats[x.cat]||0)+1;
      pz.push({fen:gm.fens[i-1],best:gm.bm[i-1].uci,bs:gm.bm[i-1].san,pv:(gm.bm[i-1].ucis||[]).slice(0,8),pl:gm.mv[i-1].san,ev:gm.ev[i-1],loss:Math.round(l),cl:gm.cl[i],cat:x.cat,ph:P,tp:tpx?1:0,n:Math.ceil(i/2)+(col==='w'?'.':'...'),vs:me==='w'?gm.h.Black:gm.h.White})}
  }
  const r=gm.h.Result,res=r==='1/2-1/2'?'draw':r==='1-0'?(me==='w'?'won':'lost'):r==='0-1'?(me==='b'?'won':'lost'):'?';
  const d=(gm.h.UTCDate||gm.h.Date||'').replace(/\./g,'-'),t=Date.parse(d+'T'+(gm.h.UTCTime||'12:00:00')+'Z');
  const myElo=+(me==='w'?gm.h.WhiteElo:gm.h.BlackElo)||0,myN=accs[me].length,ga=gameAcc(gm,me)??avg(accs[me]),go=gameAcc(gm,me==='w'?'b':'w')??avg(accs[me==='w'?'b':'w']);
  return{gr:gameRating(ga,myN,myElo),elo:myElo,me,user:((me==='w'?gm.h.White:gm.h.Black)||'').toLowerCase(),vs:me==='w'?gm.h.Black:gm.h.White,date:isNaN(t)?Date.now():t,opening:gm.opening||'',acc:ga,oacc:go,cnt,ph,pa,tp,errs,cats,pz,res,plies:gm.mv.length};
}
async function save(gm,pre){gm.meta=meta(gm);await DB.put({k:gm.key,v:ENG,pre,ev:gm.ev,bm:gm.bm.map(b=>b?{u:b.uci,p:b.ucis,e2:b.e2}:null),meta:gm.meta,t:Date.now()})}
function loadInto(gm,rec){
  gm.ev=rec.ev;gm.bm=rec.bm.map((b,i)=>b?expand({uci:b.u,pv:b.p,e2:b.e2},gm.fens[i]):undefined);
  for(let i=1;i<gm.fens.length;i++)classify(gm,i);gm.done=true;gm.cached=rec.pre;
}

/* ---------- board rendering ---------- */
let pcs=[],sqFlip=null;
function squares(){
  if(sqFlip===flip)return;sqFlip=flip;pcs=[];$('pcl').innerHTML='';let h='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){const f=flip?7-x:x,r=flip?y:7-y;let t='';
    if(y===7)t+=`<span class="co f">${'abcdefgh'[f]}</span>`;if(x===0)t+=`<span class="co r">${r+1}</span>`;
    h+=`<div class="sq ${(f+r)%2?'l':'d'}">${t}</div>`}
  $('sqs').innerHTML=h;
}
function place(o){o.el.style.transform=`translate(${o.x*100}%,${o.y*100}%)`}
function pieces(fen){
  const b=boardOf(fen),want=[];
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=b[7-r][f];if(p){const[x,y]=pos('abcdefgh'[f]+(r+1));want.push({p,x,y})}}
  const left=pcs.slice(),nxt=[],rest=[];
  for(const w of want){const i=left.findIndex(o=>o.p===w.p&&o.x===w.x&&o.y===w.y);if(i>=0)nxt.push(left.splice(i,1)[0]);else rest.push(w)}
  for(const w of rest){
    let bi=-1,bd=1e9;left.forEach((o,i)=>{if(o.p!==w.p)return;const d=Math.hypot(o.x-w.x,o.y-w.y);if(d<bd){bd=d;bi=i}});
    let o;
    if(bi>=0){o=left.splice(bi,1)[0];o.x=w.x;o.y=w.y;place(o)}
    else{const el=document.createElement('div'),wc=w.p===w.p.toUpperCase();el.className='pc '+(wc?'pw w':'pb b')+w.p.toLowerCase();el.innerHTML='<span class="g">'+GLY[w.p.toLowerCase()]+'\uFE0E</span>';
      o={p:w.p,el,x:w.x,y:w.y};el.style.transition='none';place(o);$('pcl').appendChild(el);el.offsetWidth;el.style.transition=''}
    nxt.push(o)}
  left.forEach(o=>o.el.remove());pcs=nxt;
}
function curFen(){return R?(R.after||R.fen):V?(V.k?V.fens[V.k-1]:V.base):G?G.fens[cur]:START}
function view(){
  if(R){const a=R.show?[{u:R.best,g:1}]:[];return{last:R.mv||R.reply||null,badge:R.mv&&!R.checking&&R.ok!=null?{sq:R.mv.to,c:R.ok?'best':'miss'}:null,arrows:a,ev:null,hint:R.hint&&!R.mv?R.best.slice(0,2):null}}
  if(V){const u=V.ucis[V.k-1],x=V.own?X.get(curFen()):null;
    return{last:u?{from:u.slice(0,2),to:u.slice(2,4)}:null,arrows:V.own?(x&&x.best?[{u:x.best}]:[]):V.ucis[V.k]?[{u:V.ucis[V.k]}]:[],ev:V.own?(x&&x.ev)||null:G.ev[cur]}}
  const m=cur?G.mv[cur-1]:null,c=G.cl[cur];
  return{last:m,badge:m&&c?{sq:m.to,c}:null,arrows:cur&&ERR.includes(c)&&G.bm[cur-1]?[{u:G.bm[cur-1].uci,g:1}]:G.done&&G.bm[cur]?[{u:G.bm[cur].uci}]:[],ev:G.ev[cur]};
}
const arrowSvg=(u,g)=>{if(!u||u.length<4)return'';const[a,b]=pos(u.slice(0,2)),[c,d]=pos(u.slice(2,4));const ax=a+.5,ay=b+.5,bx=c+.5,by=d+.5,L=Math.hypot(bx-ax,by-ay),ex=bx-(bx-ax)/L*.32,ey=by-(by-ay)/L*.32;return`<line x1="${ax}" y1="${ay}" x2="${ex}" y2="${ey}" stroke="${g?'#3ccf7e':'#4d8df0'}" stroke-width=".17" stroke-linecap="round" marker-end="url(#h${g?'g':'b'})" opacity=".9"/>`};
function overlay(){
  const v=view(),fen=curFen();let ov='';
  const box=(sq,cls)=>{const[x,y]=pos(sq);return`<div class="${cls}" style="left:${x*12.5}%;top:${y*12.5}%"></div>`};
  if(v.last)for(const q of[v.last.from,v.last.to])ov+=box(q,'hq');
  if(v.hint)ov+=box(v.hint,'hint');
  if(SEL){ov+=box(SEL,'sel');for(const t of new Chess(fen).moves({square:SEL,verbose:true}))ov+=box(t.to,pieceOn(fen,t.to)?'dot cap':'dot')}
  if(v.badge&&CL[v.badge.c]){const[x,y]=pos(v.badge.sq);ov+=`<span class="bad" style="left:${(x+1)*12.5}%;top:${y*12.5}%;background:${CL[v.badge.c][1]}">${CL[v.badge.c][2]}</span>`}
  $('ov').innerHTML=ov;
  $('arw').innerHTML=`<defs><marker id="hg" markerWidth="3" markerHeight="3" refX="1.2" refY="1.5" orient="auto"><path d="M0,0 L3,1.5 L0,3z" fill="#3ccf7e"/></marker><marker id="hb" markerWidth="3" markerHeight="3" refX="1.2" refY="1.5" orient="auto"><path d="M0,0 L3,1.5 L0,3z" fill="#4d8df0"/></marker></defs>${v.arrows.map(a=>arrowSvg(a.u,a.g)).join('')}`;
  const e=v.ev,w=e?win(e):50;
  $('evw').style.height=(flip?100-w:w)+'%';$('evw').style.top=flip?'0':'auto';$('evw').style.bottom=flip?'auto':'0';
  $('evt').textContent=R?'?':fmt(e);$('evt').style.cssText=w>=50!==flip?'bottom:4px;color:#222':'top:4px;color:#eee';
}
function drawBoard(){squares();pieces(curFen());overlay()}

/* ---------- interaction: tap / drag ---------- */
function sqAt(e){const r=$('bd').getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8);if(x<0||x>7||y<0||y>7)return null;return'abcdefgh'[flip?7-x:x]+((flip?y:7-y)+1)}
const live=()=>(G||R)&&!(R&&(R.mv||R.checking||R.cont||R.ready===false||R.done));
function movable(sq){const fen=curFen(),p=sq&&pieceOn(fen,sq);return !!p&&(p===p.toUpperCase())===(stmOf(fen)>0)}
let DR=null;
$('bd').addEventListener('pointerdown',e=>{
  const sq=sqAt(e);DR={x:e.clientX,y:e.clientY,sq,moved:false};
  if(live()&&movable(sq)){const[x,y]=pos(sq);DR.o=pcs.find(o=>o.x===x&&o.y===y);try{$('bd').setPointerCapture(e.pointerId)}catch(_){}}
});
$('bd').addEventListener('pointermove',e=>{
  if(!DR)return;if(!DR.moved&&Math.hypot(e.clientX-DR.x,e.clientY-DR.y)>6)DR.moved=true;
  if(DR.moved&&DR.o){const r=$('bd').getBoundingClientRect(),px=(e.clientX-r.left)/r.width*8-.5,py=(e.clientY-r.top)/r.height*8-.5;
    DR.o.el.style.transition='none';DR.o.el.style.zIndex=6;DR.o.el.style.transform=`translate(${px*100}%,${py*100}%) scale(1.15)`;if(SEL!==DR.sq){SEL=DR.sq;overlay()}}
});
function endDrag(e,cancel){
  const d=DR;DR=null;if(!d)return;const sq=cancel?null:sqAt(e);
  if(d.o){d.o.el.style.transition='';d.o.el.style.zIndex=''}
  if(d.moved&&d.o){if(sq&&sq!==d.sq&&tryMove(d.sq,sq))return;place(d.o);SEL=null;overlay();return}
  if(cancel)return;
  if(d.moved){const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))step(dx<0?1:-1);return}
  if(!live())return;
  if(SEL&&sq&&sq!==SEL&&tryMove(SEL,sq))return;
  SEL=movable(sq)&&sq!==SEL?sq:null;overlay();
}
$('bd').addEventListener('pointerup',e=>endDrag(e,false));
$('bd').addEventListener('pointercancel',e=>endDrag(e,true));

function tryMove(from,to,promo){
  const fen=curFen(),lm=new Chess(fen).moves({square:from,verbose:true}).filter(m=>m.to===to);if(!lm.length)return false;
  if(lm[0].flags.includes('p')&&!promo){askPromo(from,to,stmOf(fen)>0?'w':'b');return true}
  const c=new Chess(fen),mv=c.move({from,to,promotion:promo||'q'});if(!mv)return false;
  SEL=null;if(!R)moveSnd(mv.san);
  if(R){R.after=c.fen();R.mv=mv;R.checking=true;drawBoard();moveCard();checkRetry(R,mv);return true}
  if(!V||!V.own){
    if(V){V={base:V.base,sans:V.sans.slice(0,V.k),fens:V.fens.slice(0,V.k),ucis:V.ucis.slice(0,V.k),k:V.k,own:true,label:'Your line'}}
    else V={base:G.fens[cur],sans:[],fens:[],ucis:[],k:0,own:true,label:'Your line'};
  }
  V.sans.length=V.fens.length=V.ucis.length=V.k;
  V.sans.push(mv.san);V.fens.push(c.fen());V.ucis.push(uciOf(mv));V.k=V.sans.length;
  drawBoard();moveCard();return true;
}
function evalX(fen){
  if(X.has(fen))return;const c=new Chess(fen),stm=stmOf(fen);
  if(c.in_checkmate()){X.set(fen,{ev:{mate:stm>0?-0.5:0.5}});return}if(c.game_over()){X.set(fen,{ev:{cp:0}});return}
  X.set(fen,null);
  think(fen,[14,700],1).then(r=>{if(!r){X.delete(fen);return}const b=lineOf(fen,[r.best]);X.set(fen,{ev:score(r.info,stm)||{cp:0},best:r.best,san:b.sans[0]});if(curFen()===fen){overlay();moveCard()}});
}

/* ---------- retry / puzzles ---------- */
const solvedKey=r=>r.k0||hash(r.fen+r.best);
function solvedSet(){try{return new Set(JSON.parse(ls.get('bz_solved')||'[]'))}catch(e){return new Set()}}
function markSolved(r){const s=solvedSet();if(!s.has(solvedKey(r)))TRK('puzzle_solved',{props:{cl:r.cl||null}});if(!s.has(solvedKey(r)))try{const L=JSON.parse(ls.get('fz_pzlog')||'[]');L.push(Date.now());ls.set('fz_pzlog',JSON.stringify(L.slice(-500)))}catch(e){}s.add(solvedKey(r));ls.set('bz_solved',JSON.stringify([...s].slice(-2000)))}
function buildLine(fen,pv){
  const c=new Chess(fen),out=[];if(!pv||!pv.length)return out;
  const mv0=c.move({from:pv[0].slice(0,2),to:pv[0].slice(2,4),promotion:pv[0][4]});if(!mv0)return out;out.push(pv[0]);let users=1;
  for(let j=1;j+1<pv.length&&users<3;j+=2){
    if(c.game_over())break;
    const rep=c.move({from:pv[j].slice(0,2),to:pv[j].slice(2,4),promotion:pv[j][4]});if(!rep)break;
    const t=new Chess(c.fen()),nx=t.move({from:pv[j+1].slice(0,2),to:pv[j+1].slice(2,4),promotion:pv[j+1][4]});if(!nx)break;
    const forcing=nx.captured||nx.san.includes('+')||nx.san.includes('#')||nx.promotion||rep.captured||rep.san.includes('+');
    if(!forcing)break;
    c.move(nx);out.push(pv[j],pv[j+1]);users++;
  }
  return out;
}
const pzUsers=r=>Math.ceil(r.line.length/2),pzStep=r=>r.step/2+1;
function setupLine(r,pv){r.line=buildLine(r.fen0,pv);if(!r.line.length)r.line=[r.best];r.best=r.line[0];r.bs=lineOf(r.fen0,[r.best]).sans[0]||r.bs;r.ready=true;if(R===r){drawBoard();moveCard()}}
async function prepPuzzle(r){
  r.fen0=r.fen;r.step=0;r.k0=hash(r.fen+r.best);r.wrong=0;
  if(r.pv&&r.pv.length){setupLine(r,r.pv);return}
  r.ready=false;const res=await think(r.fen,[16,1200],1);if(R!==r)return;
  const m=/ pv (.+)$/.exec(res&&res.info||'');setupLine(r,m?m[1].trim().split(' '):[r.best]);
}
function advancePz(r){
  if(R!==r)return;
  const c=new Chess(r.after),u=r.line[r.step+1],rep=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
  r.fen=c.fen();r.reply=rep;r.mv=null;r.after=null;r.ok=null;r.hint=false;r.show=false;r.ev=null;r.step+=2;
  r.best=r.line[r.step];r.bs=lineOf(r.fen,[r.best]).sans[0]||r.best;moveSnd(rep&&rep.san);drawBoard();moveCard();
}
async function checkRetry(r,mv){
  const s=stmOf(r.fen),pw=x=>s>0?win(x):100-win(x);
  if(uciOf(mv)===r.best){r.ok=true;r.msg="That's the engine's top move."}
  else{
    const c=new Chess(r.after);let e;
    if(c.in_checkmate())e={mate:s>0?0.5:-0.5};else if(c.game_over())e={cp:0};
    else{const res=await think(r.after,[14,800],1);if(!res){r.checking=false;r.mv=null;r.after=null;if(R===r){drawBoard();moveCard()}return}e=score(res.info,stmOf(r.after))||{cp:0}}
    if(!r.ev){const res=await think(r.fen,[14,800],1);r.ev=res?score(res.info,s)||{cp:0}:e}
    const l=pw(r.ev)-pw(e);r.ok=l<3;
    r.msg=r.ok?`Also strong: the engine rates it about the same as ${r.bs}.`:`That gives away ${Math.round(l)}% winning chance compared with the best move.`;
  }
  r.checking=false;r.tries++;if(!r.ok)r.wrong=(r.wrong||0)+1;if(r.show||r.hint)r.helped=true;
  if(r.ok&&uciOf(mv)===r.best&&r.line&&r.step+2<r.line.length){r.cont=true;if(R===r){snd('good');drawBoard();moveCard()}setTimeout(()=>{r.cont=false;advancePz(r)},750);return}
  if(R===r)snd(r.ok?'good':'bad');if(r.ok){r.done=true;if(!r.wrong&&!r.helped)markSolved(r)}
  if(R===r){drawBoard();moveCard()}
}
function retryAt(i){const b=G.bm[i-1];R={player:nameIn(G,G.mv[i-1].color),fen:G.fens[i-1],best:b.uci,bs:b.san,pv:b.ucis,pl:G.mv[i-1].san,cl:G.cl[i],ev:G.ev[i-1],tries:0,src:'game',i};V=null;SEL=null;prepPuzzle(R);drawBoard();moveCard()}
async function startPuzzles(wk,max){
  const recs=(await DB.all()).filter(r=>r.meta&&r.meta.user===UN).sort((a,b)=>b.meta.date-a.meta.date),done=solvedSet();let list=[];
  for(const r of recs)for(const p of r.meta.pz)if(!done.has(solvedKey(p)))list.push({...p,player:ls.get('cr_user')||r.meta.user});
  if(wk&&WK[wk]){const f=list.filter(WK[wk].pz);if(f.length)list=f}
  if(!list.length){$('insMsg').textContent='No unsolved mistakes yet. Analyze more games first.';return}
  list.sort((a,b)=>b.loss-a.loss);
  PZ={list:list.slice(0,max||60),k:0,wk};TRK('practice_start',{props:{wk:wk||null,n:PZ.list.length}});G=null;V=null;showScreen('rev');loadPuzzle();
}
async function planStart(){const b=document.querySelector('#insBody [data-wk]');startPuzzles(b?b.dataset.wk:null,15)}
function loadPuzzle(){
  const p=PZ.list[PZ.k];R={...p,tries:0,src:'pz'};flip=stmOf(p.fen)<0;sqFlip=null;SEL=null;prepPuzzle(R);
  $('plTop').innerHTML=`<span>Practice · ${PZ.k+1} of ${PZ.list.length}</span><small>${esc(CL[p.cl][0])}</small>`;
  $('plBot').innerHTML=`<span>${esc(who(p.player).P)} game vs ${esc(p.vs||'opponent')}</span><small>move ${esc(p.n)}</small>`;
  drawBoard();moveCard();
}

/* ---------- side cards ---------- */
function vb(idx,label,btn){return G.bm[idx]&&G.bm[idx].fens&&G.bm[idx].fens.length?`<button data-v="${idx}" data-l="${esc(label)}">▶ ${btn}</button>`:''}
function lineBtns(L){const base=L.base.split(' '),wt=base[1]==='w';let n=+base[5]||1,h='';
  L.sans.forEach((sn,j)=>{const w=(j%2===0)===wt,num=w?n+'. ':j===0?n+'... ':'';if(!w)n++;h+=`<button data-k="${j+1}" class="${L.k===j+1?'on':''}">${esc(num+sn)}</button>`});return h}
function moveCard(){
  const el=$('mv');
  if(R){
    const side=stmOf(R.fen)>0?'White':'Black',tot=R.line?pzUsers(R):1,stp=R.line?pzStep(R):1;
    let s=R.done&&R.ok&&R.step?`<h2>Solved!</h2><p>${esc(who(R.player).S)} played <b>${esc(R.pl)}</b> in the game. You found all ${tot} moves.</p>`:R.step?`<h2>Keep going</h2><p>${esc(R.reply?R.reply.san:'')} was the reply. Find the next move. <b>Move ${stp} of ${tot}</b></p>`:`<h2>Find the better move</h2><p>${esc(who(R.player).S)} played <b>${esc(R.pl)}</b> here <span class="tag" style="background:${CL[R.cl][1]}">${CL[R.cl][2]} ${CL[R.cl][0]}</span>. ${side} to move: drag or tap a piece.${R.line&&tot>1?` <b>${tot} moves</b> to find.`:''}</p>`;
    if(R.ready===false)s+=`<p class="how">Preparing the puzzle…</p>`;
    else if(R.checking)s+=`<p class="how">Checking ${esc(R.mv.san)}…</p>`;
    else if(R.cont)s+=`<p class="ok">✓ <b>${esc(R.mv.san)}</b>. Correct! Now watch the reply…</p>`;
    else if(R.mv&&R.ok){const full=R.line&&R.line.length>1?lineOf(R.fen0,R.line).sans:null;
      s+=`<p class="ok">✓ <b>${esc(R.mv.san)}</b>. ${R.done&&tot>1&&R.step?'Puzzle solved!':esc(R.msg)}</p>${full&&R.done&&R.step?`<p class="how">Full solution: ${esc(full.join(' '))}</p>`:''}<div class="acts">${R.src==='pz'?`<button class="go" id="pzNext">Next puzzle</button>`:`<button class="go" id="rBack">Back to game</button>`}${R.mv.san!==R.bs?`<button id="rShow">Show ${esc(R.bs)}</button>`:''}</div>`}
    else if(R.mv)s+=`<p class="no">✕ <b>${esc(R.mv.san)}</b> isn't it. ${esc(R.msg)}</p><div class="acts"><button class="go" id="rAgain">Try again</button><button id="rShow">Show solution</button></div>`;
    else s+=`<div class="acts">${R.hint?'':`<button id="rHint">Hint</button>`}<button id="rShow">${R.show?'Solution: '+esc(R.bs):'Show solution'}</button>${R.src==='pz'?`<button id="pzSkip">Skip</button><button id="pzEnd">End practice</button>`:`<button id="rBack">Back to game</button>`}</div>`;
    el.innerHTML=s;return;
  }
  if(V){
    let s=`<h2>${esc(V.label)}</h2><div class="line">${lineBtns(V)}</div>`;
    if(V.own){const x=X.get(curFen());evalX(curFen());s+=`<p>${x?`Eval: <b>${fmt(x.ev)}</b>${x.san?` · engine's best reply: <b style="color:var(--blue)">${esc(x.san)}</b>`:''}`:'Evaluating…'}</p><p class="how">Keep moving pieces to explore. ◀ ▶ steps through your line.</p>`}
    else s+=`<p class="how">Engine line. Step through it with ◀ ▶, swipe the board, or move a piece to try your own idea.</p>`;
    el.innerHTML=s+`<div class="acts"><button id="vBack">Back to game</button></div>`;return;
  }
  if(!cur&&ONB){el.innerHTML=`<h2>Reviewing ${esc(who(nameIn(G,G.me)).own?'your':who(nameIn(G,G.me)).P)} latest game</h2><p>Ferzly is checking every move. When it’s done, it jumps straight to the move that cost the most and explains what went wrong.</p><p class="how">This first review uses quick analysis so it finishes fast. You can change the depth under Options.</p>`;return}
  if(!cur){el.innerHTML=`<h2>Start position</h2>${G.opening?`<p>Opening: <b>${esc(G.opening)}</b>${G.eco?' ('+esc(G.eco)+')':''}</p>`:''}<p>${G.done&&G.bm[0]?'Engine best: <b>'+esc(G.bm[0].san)+'</b>':'Use the arrows, swipe the board, tap a move, or move a piece to explore.'}</p><div class="acts">${vb(0,'Engine line from the start','Show engine line')}</div>`;return}
  const m=G.mv[cur-1],c=G.cl[cur],n=Math.ceil(cur/2)+(m.color==='w'?'. ':'... '),mine=m.color===G.me,b=G.bm[cur-1];
  let s=(ONBK===cur?`<p class="tip" style="margin-top:0">${(()=>{const y=who(nameIn(G,G.me));return ONBT==='opp'?`<b>No mistakes from ${y.own?'you':esc(y.S)} this game. Well played.</b> This is where ${y.own?'your':'the'} opponent went wrong.`:ONBT==='small'?`<b>No serious mistakes this game.</b> This was ${y.own?'your':esc(y.p)} least accurate move.`:`<b>${y.own?'Your':'The'} costliest move this game.</b> Here’s what went wrong and what to play instead.`})()}</p>`:'')+`<h2>${esc(n+m.san)}${c&&CL[c]?`<span class="tag" style="background:${CL[c][1]}">${CL[c][2]} ${CL[c][0]}</span>`:''}</h2>`;
  s+=`<p>Eval after move: <b>${fmt(G.ev[cur])}</b>${G.loss[cur]!=null&&G.loss[cur]>=1?` · ${esc(who(nameIn(G,m.color)).S)} lost ${G.loss[cur].toFixed(0)}% winning chance`:''}</p>`;
  if(G.spent[cur]!=null)s+=`<p class="clk${press(G,cur)?' hot':''}">⏱ Took ${secs(G.spent[cur])} · ${tStr(G.clk[cur])} left${press(G,cur)?' · under time pressure':''}</p>`;
  if(c&&DESC[c])s+=`<p>${DESC[c]}</p>`;
  if(c==='book'&&G.opening&&cur<=G.book.length)s+=`<p class="how">${esc(G.opening)}</p>`;
  let a='';
  if(b&&c&&!['best','brilliant','great','book'].includes(c)){if(!(ERR.includes(c)&&G.bm[cur]))s+=`<p>Best was <b style="color:var(--go)">${esc(b.san)}</b> (${fmt(G.ev[cur-1])})</p>`;a+=vb(cur-1,`Best line instead of ${m.san}`,ERR.includes(c)?`Play out ${b.san}`:`Why ${b.san} is best`)}
  if(c&&ERR.includes(c)){
    if(b&&G.bm[cur]){const x=explainMove(G,cur);s+=`<div class="coach"><div><h4>What happened</h4><p>${esc(x.what)}</p></div><div><h4>Why it’s a mistake</h4><p>${esc(x.why)}</p></div>${x.fix?`<div class="fx"><h4>Better was</h4><p>${x.fix.replace(/<b>([^<]*)<\/b>/g,(_,t)=>`<b style="color:var(--go)">${esc(t)}</b>`).replace(/^([^<]*)$/,t=>esc(t))}</p></div>`:''}${x.note?`<p class="clk hot">⏱ ${esc(x.note)}</p>`:''}</div>`}
    a+=vb(cur,`What ${m.san} allows`,'See how it’s punished');
    if(mine&&b)a+=`<button id="rTry">↻ Retry this move</button>`;
  }else if(c)a+=vb(cur,`Follow-up after ${m.san}`,'Show the follow-up');
  if(sample&&c&&ERR.includes(c))a+=`<button id="exBtn">Ask Claude to explain</button>`;
  el.innerHTML=s+`<div class="acts">${a}</div><div id="ai" hidden></div>`;
}
$('mv').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const id=b.id;
  if(id==='vBack'||id==='rBack'){V=null;R=null;SEL=null;show();return}
  if(id==='rTry'){retryAt(cur);return}
  if(id==='rHint'){R.hint=true;overlay();moveCard();return}
  if(id==='rShow'){R.show=true;if(R.mv&&!R.ok){R.mv=null;R.after=null}drawBoard();moveCard();return}
  if(id==='rAgain'){R.mv=null;R.after=null;R.ok=null;drawBoard();moveCard();return}
  if(id==='pzNext'||id==='pzSkip'){PZ.k++;if(PZ.k>=PZ.list.length){endPractice('Practice done. Analyze more games for new puzzles.');return}loadPuzzle();return}
  if(id==='pzEnd'){endPractice('');return}
  if(id==='exBtn'){explainAI(cur);return}
  if(b.dataset.k&&V){V.k=+b.dataset.k;drawBoard();moveCard();return}
  if(b.dataset.v!=null&&G){const bm=G.bm[+b.dataset.v];if(bm&&bm.fens.length){V={base:G.fens[+b.dataset.v],sans:bm.line,fens:bm.fens,ucis:bm.ucis,k:1,label:b.dataset.l};SEL=null;drawBoard();moveCard()}}
};
function endPractice(msg){goHome();$('insMsg').textContent=msg}

function players(){
  const h=G.h,wn=`<span>♔ ${esc(h.White||'White')} <small>${esc(h.WhiteElo||'')}</small></span>`,bn=`<span>♚ ${esc(h.Black||'Black')} <small>${esc(h.BlackElo||'')}</small></span>`;
  $('plTop').innerHTML=(flip?wn:bn)+`<small>${esc(h.Result||'')}</small>`;$('plBot').innerHTML=flip?bn:wn;
}
function moveList(){
  let h='';
  for(let i=0;i<G.mv.length;i+=2){h+=`<span class="n">${i/2+1}.</span>`;
    for(const j of[i,i+1]){if(j>=G.mv.length){h+='<span></span>';continue}const c=G.cl[j+1],t=c&&(ERR.includes(c)||c==='brilliant'||c==='great')?`<span style="color:${CL[c][1]}"> ${CL[c][2]}</span>`:'';
      h+=`<button data-i="${j+1}" class="${cur===j+1&&!V&&!R?'on':''}${G.book[j+1]?' bkm':''}">${esc(G.mv[j].san)}${t}</button>`}}
  const ml=$('ml');ml.innerHTML=h;
  const on=ml.querySelector('.on');if(on){const t=on.offsetTop-ml.offsetTop;if(t<ml.scrollTop||t>ml.scrollTop+ml.clientHeight-on.offsetHeight)ml.scrollTop=t-ml.clientHeight/2}
}
function graph(){
  const svg=$('gr'),w=svg.clientWidth||300,H=120,n=G.fens.length,xs=i=>n<2?0:i/(n-1)*w,ys=i=>H-(G.ev[i]?win(G.ev[i]):50)/100*H;
  let d=`M0,${H}`,k=0;for(let i=0;i<n;i++)if(G.ev[i]){d+=` L${xs(i).toFixed(1)},${ys(i).toFixed(1)}`;k=i}
  d+=` L${xs(k).toFixed(1)},${H} Z`;
  let dots='';for(let i=1;i<n;i++){const c=G.cl[i];if(['blunder','mistake','miss','brilliant','great'].includes(c))dots+=`<circle cx="${xs(i)}" cy="${ys(i)}" r="4" fill="${CL[c][1]}" stroke="#fff"/>`}
  let bk=0;while(G.book[bk+1])bk++;
  svg.setAttribute('viewBox',`0 0 ${w} ${H}`);
  svg.innerHTML=`<rect width="${w}" height="${H}" fill="#1d1d1d"/>${bk?`<rect width="${xs(bk)}" height="${H}" fill="#a88865" opacity=".18"/>`:''}<path d="${d}" fill="#f4f2ec"/><line x1="0" x2="${w}" y1="${H/2}" y2="${H/2}" stroke="#888" stroke-dasharray="3 3"/><line x1="${xs(cur)}" x2="${xs(cur)}" y1="0" y2="${H}" stroke="#ff5a5f" stroke-width="2"/>${dots}`;
}
function summary(){
  const K=Object.keys(CL),st={w:{a:[]},b:{a:[]}};K.forEach(k=>{st.w[k]=0;st.b[k]=0});
  for(let i=1;i<=G.mv.length;i++){const l=G.loss[i];if(l==null)continue;const s=st[G.mv[i-1].color];if(!G.book[i])s.a.push(accOf(l));if(s[G.cl[i]]!=null)s[G.cl[i]]++}
  const A={w:G.done?gameAcc(G,'w'):null,b:G.done?gameAcc(G,'b'):null};const acc=x=>{const c=x===st.w?'w':'b';return A[c]!=null?A[c]:x.a.length?avg(x.a):null};
  $('opn').innerHTML=(G.opening?`<b>${esc(G.opening)}</b>${G.eco?' · '+esc(G.eco):''}`:'')+(G.cached?`<span class="how"> · analyzed earlier (${{q:'Quick',s:'Standard',d:'Deep'}[G.cached]||''}) <button id="reBtn" class="mini">Re-analyze</button></span>`:'');
  const ring=c=>{const a=acc(st[c]),col=a==null?'#3b4a43':a>=85?'#3ccf7e':a>=70?'#9bd34a':a>=55?'#f5c518':'#ff5a5f',C=263.9,off=a==null?C:C*(1-a/100),h=G.h,name=h[c==='w'?'White':'Black']||(c==='w'?'White':'Black'),el=h[c==='w'?'WhiteElo':'BlackElo'];const gr=gameRating(a,st[c].a.length,+el||0);
    return`<div class="p2${c===G.me?' me':''}"><div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="trk"/><circle cx="50" cy="50" r="42" class="arc" stroke="${col}" stroke-dasharray="${C}" stroke-dashoffset="${G.done?C:off}" data-off="${off}"/></svg><b data-n="${a==null?'':a.toFixed(1)}" style="color:${col}">${a==null?'–':a.toFixed(1)}</b></div><div class="nm"><span class="pcI">${c==='w'?'♔':'♚'}</span> ${esc(name)}${who(name).own?'<span class="you">You</span>':''}</div><small>${el?'rated '+esc(el):''}</small><div class="grt"><b>${gr&&G.done?gr:'–'}</b><span>game rating</span></div></div>`};
  let h=`<div class="acc2">${ring('w')}<span class="vs">vs</span>${ring('b')}</div><div class="rt">`;
  for(const k of K){const a=st.w[k],b=st.b[k];h+=`<span class="n${a?'':' z'}">${a}</span><span class="m${a||b?'':' z'}"><i style="background:${CL[k][1]}">${CL[k][2]}</i>${CL[k][0]}</span><span class="n${b?'':' z'}">${b}</span>`}
  $('sum').innerHTML=h+'</div><p class="how fn">Game rating starts from each player’s rating and moves up or down depending on how their accuracy compares with what’s typical at that rating; short games move it less. It’s Ferzly’s estimate: chess.com doesn’t publish its formula.</p>';if(G.done)requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll('#sum .arc').forEach(a=>a.style.strokeDashoffset=a.dataset.off)));
  const km=[];for(let i=1;i<=G.mv.length;i++)if(G.mv[i-1].color===G.me&&['blunder','mistake','miss','brilliant','great'].includes(G.cl[i]))km.push(i);
  const bad=km.filter(i=>ERR.includes(G.cl[i])).sort((a,b)=>G.loss[b]-G.loss[a]).slice(0,6),good=km.filter(i=>!ERR.includes(G.cl[i]));
  const list=[...bad,...good].sort((a,b)=>a-b);
  $('km').innerHTML=list.length?list.map(i=>{const m=G.mv[i-1],c=CL[G.cl[i]],e=ERR.includes(G.cl[i]);return`<button data-i="${i}"><span>${Math.ceil(i/2)}${m.color==='w'?'.':'...'} <b>${esc(m.san)}</b>${e?' · best '+esc(G.bm[i-1]?.san||''):''}${press(G,i)&&e?' · ⏱':''}</span><span style="color:${c[1]};font-weight:800">${c[2]} ${c[0]}${e?' −'+G.loss[i].toFixed(0)+'%':''}</span></button>`}).join(''):`<p class="how">${G.done?'No big mistakes or standout moves from '+esc(who(nameIn(G,G.me)).s)+' in this game.':'Appear as the engine works.'}</p>`;
  const wg=who(nameIn(G,G.me));$('kmH').textContent=wg.P+' key moments';$('clkH').textContent=wg.P+' clock';
  clockCard();
}
function clockCard(){
  const has=G.spent.some(x=>x!=null);$('clkCard').hidden=!has;if(!has)return;const w=who(nameIn(G,G.me));
  const mine=[],theirs=[];for(let i=1;i<=G.mv.length;i++)if(G.spent[i]!=null)(G.mv[i-1].color===G.me?mine:theirs).push(i);
  const mx=Math.max(1,...mine.map(i=>G.spent[i]));
  const tp=mine.filter(i=>press(G,i)),tpErr=tp.filter(i=>BIG.includes(G.cl[i]));
  const longest=mine.slice().sort((a,b)=>G.spent[b]-G.spent[a])[0];
  $('clk').innerHTML=`<p>${esc(w.P)} average move: <b>${secs(avg(mine.map(i=>G.spent[i]))||0)}</b> · opponent: <b>${secs(avg(theirs.map(i=>G.spent[i]))||0)}</b>${longest?` · longest think: <b>${secs(G.spent[longest])}</b> on ${Math.ceil(longest/2)}. ${esc(G.mv[longest-1].san)}`:''}</p>`+
    `<div class="tbars">${mine.map(i=>`<i data-i="${i}" title="${esc(G.mv[i-1].san)}" style="height:${Math.max(4,G.spent[i]/mx*100)}%;background:${BIG.includes(G.cl[i])?CL[G.cl[i]][1]:press(G,i)?'#ff9f3a':'#4f7a63'}"></i>`).join('')}</div>`+
    `<p class="how">${tp.length?`${tp.length} moves under time pressure, ${tpErr.length} of them mistakes or worse.`:`${esc(w.S)} never got into time trouble.`} Bars are ${esc(w.p)} moves; red ones are mistakes.</p>`;
}
let raf=0,pi=-1;
function paint(i){pi=Math.max(pi,i);if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!G)return;summary();moveList();graph();if(pi>=cur-1&&!V&&!R){drawBoard();moveCard()}pi=-1})}
function countUp(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;document.querySelectorAll('#sum b[data-n]').forEach(el=>{const t=parseFloat(el.dataset.n);if(isNaN(t))return;const t0=performance.now(),f=n=>{const k=Math.min(1,(n-t0)/900);el.textContent=(t*(1-Math.pow(1-k,3))).toFixed(1);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}
function show(){if(!G)return;drawBoard();moveCard();moveList();graph()}
function step(d){if(R)return;if(V){const k=Math.max(0,Math.min(V.fens.length,V.k+d));if(k===V.k+1)moveSnd(V.sans[k-1]);V.k=k;SEL=null;drawBoard();moveCard()}else go(cur+d)}
function go(i){if(!G)return;V=null;R=null;SEL=null;const n=Math.max(0,Math.min(G.mv.length,i));if(n===cur+1)moveSnd(G.mv[n-1].san);cur=n;show()}

/* ---------- screens ---------- */
let homeY=0;
function showScreen(s){
  const rev=s==='rev',stt=s==='stats',away=rev||stt,was=!$('rev').hidden||!$('stats').hidden;
  if(away&&!was)homeY=scrollY;
  $('hero').hidden=away;$('inp').hidden=away;$('ins').hidden=away||!$('ins').dataset.on;$('feat').hidden=away;$('rev').hidden=!rev;$('stats').hidden=!stt;$('newBtn').hidden=!rev||!!PZ;if($('comm'))$('comm').hidden=away||!SB;$('backBtn').hidden=!away;
  $('rev').classList.toggle('pzm',!!PZ);
  if(away){scrollTo(0,0);if(!was&&!/^#(review|stats)$/.test(location.hash))try{history.pushState(null,'','#'+(rev?'review':'stats'))}catch(e){}}
  else{const y=homeY;requestAnimationFrame(()=>scrollTo(0,y));setTimeout(()=>scrollTo(0,y),80)}
}

function goHome(fromPop){
  if($('rev').hidden&&$('stats').hidden)return;
  TOK.dead=true;stopEngine();G=null;V=null;R=null;PZ=null;showScreen('home');renderIns();
  if(!fromPop&&/^#(review|stats)$/.test(location.hash))try{history.back()}catch(e){}
}
try{history.scrollRestoration='manual'}catch(e){}
addEventListener('popstate',()=>{if(!/^#(review|stats)$/.test(location.hash))goHome(true)});
if(/^#(review|stats)$/.test(location.hash))try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
async function start(txt,demo,user,ply){
  $('err').textContent='';
  if(parseLink(txt)&&!/\d\.\s*[a-hNBRQKO]/.test(txt)){await openLink(txt,user||ls.get('cr_user')||'',ply);return}
  const gm=parse(txt);
  if(!gm){$('err').textContent="Couldn't read that PGN. Make sure you copied the whole thing, including the moves.";return}
  if(BT){BT.dead=true;BT=null;stopEngine();$('batchBtn').textContent=`Analyze ${whoU().p} next 20 games`}
  TOK.dead=true;stopEngine();
  if(!demo)ls.set('cr_pgn',txt);ls.set('cr_depth',$('depth').value);
  await openP;bookify(gm);
  gm.me=meOf(gm,user!=null?user:UN);
  G=gm;cur=0;ONBK=0;sqFlip=null;V=null;R=null;PZ=null;SEL=null;flip=G.me==='b';
  showScreen('rev');$('coachCard').hidden=true;$('coach').textContent='';
  const rec=await DB.get(gm.key);
  if(rec&&rec.v===ENG){TRK('analyze',{props:{cached:true}});loadInto(G,rec);G.meta=rec.meta;players();summary();show();$('prog').hidden=true;if(sample)$('coachCard').hidden=false;countUp();if(ply)go(+ply);return}
  players();summary();show();if(ply)go(+ply);analyze();
}
async function analyze(){
  const tok=TOK={dead:false},pk=ONB?'q':$('depth').value,pre=PRE[pk]||PRE.s,gm=G,t0=Date.now();let did=0;
  $('prog').hidden=false;$('stopBtn').disabled=false;$('ptxt').textContent='Loading engine…';$('pfill').style.width='0';
  const ok=await analyzeGm(gm,pre,tok,(i,n)=>{did++;const el=(Date.now()-t0)/did*(n-i-1)/1000;
    $('pfill').style.width=((i+1)/n*100)+'%';$('ptxt').textContent=`Analyzing position ${i+1} of ${n}`+(i+1<n?` · about ${el<60?Math.ceil(el)+' s':Math.ceil(el/60)+' min'} left`:'');if(G===gm)paint(i)});
  if(!ok||G!==gm)return;
  $('prog').hidden=true;summary();show();countUp();if(sample)$('coachCard').hidden=false;
  if(ONB){ONB=false;const worst=(mine,set)=>{let k=0,mx=0;for(let i=1;i<=gm.mv.length;i++)if((gm.mv[i-1].color===gm.me)===mine&&set.includes(gm.cl[i])&&(gm.loss[i]||0)>mx){mx=gm.loss[i];k=i}return k};
    let k=worst(true,BIG),kind='mine';if(!k){k=worst(true,ERR);kind='small'}if(!k){k=worst(false,ERR);kind='opp'}
    if(k){ONBK=k;ONBT=kind;go(k)}}
  if(gm.mv.length>=6)save(gm,pk).then(()=>{if(UN)renderIns()});
  TRK('analyze',{props:{depth:pk,first:!!ONBK||undefined,plies:gm.mv.length}});
}

/* ---------- chess.com games ---------- */
let ARCH=[],GAMES=[];
const DRAW=['agreed','repetition','stalemate','insufficient','50move','timevsinsufficient'];
const isW=g=>g.white.username.toLowerCase()===UN;
function gres(g){const me=isW(g)?g.white:g.black;return me.result==='win'?'won':DRAW.includes(me.result)?'draw':'lost'}
const gOpen=g=>g._open!==undefined?g._open:(g._open=slugName(g.eco||(/\[ECOUrl "([^"]+)"/.exec(g.pgn)||[])[1]));
let ALLV=false;
const F={q:'',exact:'',tc:'',res:'',col:'',open:'',end:'',rated:'',elo:'',an:'',sort:'new'};let SHOW=40;
const oppOf=g=>isW(g)?g.black:g.white,meIn=g=>isW(g)?g.white:g.black;
function endOf(g){const me=meIn(g),op=oppOf(g),c=me.result==='win'?op.result:me.result;return c==='checkmated'?'mate':c==='resigned'?'resign':c==='timeout'?'time':c==='abandoned'?'abandon':DRAW.includes(c)?'draw':'other'}
const ENDS={mate:'Checkmate',resign:'Resignation',time:'Time',abandon:'Abandoned',draw:'Draw',other:'Other'};
const upset=g=>gres(g)==='won'?oppOf(g).rating-meIn(g).rating:-9999;
function filtered(keys){
  const f=F;return GAMES.map((g,i)=>[g,i]).filter(([g])=>{const o=oppOf(g),me=meIn(g),on=o.username.toLowerCase();
    if(f.exact?o.username!==f.exact:f.q&&!on.includes(f.q))return false;
    if(f.tc&&g.time_class!==f.tc)return false;if(f.res&&gres(g)!==f.res)return false;if(f.col&&(f.col==='w')!==isW(g))return false;
    if(f.open&&famOf(g)!==f.open)return false;if(f.end&&endOf(g)!==f.end)return false;if(f.rated&&String(!!g.rated)!==f.rated)return false;
    if(f.elo==='hi'&&!(o.rating>me.rating+50))return false;if(f.elo==='lo'&&!(o.rating<me.rating-50))return false;if(f.elo==='eq'&&Math.abs(o.rating-me.rating)>50)return false;
    if(f.an&&(f.an==='y')!==keys.has(g._k||(g._k=keyOf(g))))return false;
    return true}).sort(([a],[b])=>f.sort==='old'?a.end_time-b.end_time:f.sort==='opp'?oppOf(b).rating-oppOf(a).rating:f.sort==='upset'?upset(b)-upset(a):b.end_time-a.end_time);
}
const active=()=>['q','tc','res','col','open','end','rated','elo','an'].filter(k=>F[k]).length+(F.sort!=='new'?1:0);
function fillOpenings(){
  const m=new Map();for(const g of GAMES){const f=famOf(g);if(f)m.set(f,(m.get(f)||0)+1)}
  const sel=$('fOpen'),v=F.open;sel.innerHTML='<option value="">Any opening</option>'+[...m].sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<option value="${esc(k)}">${esc(k)} (${n})</option>`).join('');sel.value=m.has(v)?v:'';F.open=sel.value;
}
async function renderGames(){
  const col={won:'var(--go)',lost:'var(--acc)',draw:'var(--mut)'},lab={won:'Won',lost:'Lost',draw:'Draw'};
  const keys=new Set((await DB.all()).map(r=>r.k)),list=filtered(keys);
  const lim=ALLV?SHOW:5;$('flt').hidden=!GAMES.length||!ALLV;$('gHead').hidden=!GAMES.length;
  $('gTitle').textContent=ALLV?'All games':'Recent games';$('allToggle').textContent=ALLV?'Show less':`See all ${GAMES.length}${ARCH.length?'+':''} games`;
  const shown=ALLV?list:GAMES.map((g,i)=>[g,i]);
  $('games').innerHTML=shown.slice(0,lim).map(([g,i],k)=>{const w=isW(g),me=meIn(g),op=oppOf(g),r=gres(g),d=new Date(g.end_time*1000),gk=g._k||(g._k=keyOf(g));
    return`<button class="gm" data-g="${i}" style="--c:${col[r]};animation-delay:${Math.min(k,12)*35}ms"><span>vs <b>${esc(op.username)}</b> (${esc(op.rating)}) · ${w?'White':'Black'}${keys.has(gk)?' <em class="an">analyzed</em>':''}</span><span class="res" style="color:${col[r]}">${lab[r]}</span><small>${esc(g.time_class)}${g.rated?'':' · casual'} · ${d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})} · ${ENDS[endOf(g)]}${gOpen(g)?' · '+esc(gOpen(g)):''}</small></button>`}).join('')||(GAMES.length?'<p class="how">No games match these filters.</p>':'');
  const a=active();
  if(!ALLV){$('gstat').textContent='';$('showMore').hidden=true;$('moreBtn').hidden=$('allBtn').hidden=true;renderDash();return}
  $('gstat').textContent=GAMES.length?`${list.length} of ${GAMES.length} loaded games${a?' match':''}`+(ARCH.length?` · ${ARCH.length} older month${ARCH.length>1?'s':''} not loaded yet`:' · full history loaded'):'';
  $('fcount').textContent=a?`${a} filter${a>1?'s':''} on`:'No filters';$('fClear').hidden=!a;
  $('showMore').hidden=list.length<=SHOW;$('showMore').textContent=`Show more (${list.length-SHOW} left)`;
  $('moreBtn').hidden=$('allBtn').hidden=!ARCH.length;
  document.querySelectorAll('.seg[data-f]').forEach(sg=>sg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===F[sg.dataset.f])));
}
async function renderDash(){
  const d=$('dash');if(!GAMES.length){d.hidden=true;return}
  const recs=(await DB.all()).filter(r=>r.meta&&r.meta.user===UN),solved=solvedSet();
  const open=recs.reduce((s,r)=>s+r.meta.pz.filter(p=>!solved.has(solvedKey(p))).length,0);
  const keys=new Set(recs.map(r=>r.k)),recent=GAMES.slice(0,20),todo=recent.filter(g=>!keys.has(g._k||(g._k=keyOf(g)))).length;
  const u=whoU(),g=GAMES[0],r=gres(g),lab={won:u.S+' won',lost:u.S+' lost',draw:'Draw'}[r];
  let leak='';const cats={};let errs=0;recs.forEach(x=>{errs+=x.meta.errs;Object.entries(x.meta.cats).forEach(([k,v])=>cats[k]=(cats[k]||0)+v)});
  const top=Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];
  if(top&&errs)leak=`<div class="dc hot"><small>${esc(u.P)} biggest leak</small><b>${esc(CATS[top[0]]||top[0])}</b><p>${Math.round(top[1]/errs*100)}% of ${esc(u.p)} mistakes, across ${recs.length} analyzed game${recs.length>1?'s':''}.</p></div>`;
  else{const sc=a=>a.length?Math.round(a.reduce((s,x)=>s+(gres(x)==='won'?1:gres(x)==='draw'?.5:0),0)/a.length*100):0;const w=GAMES.filter(isW),b=GAMES.filter(x=>!isW(x));leak=`<div class="dc"><small>${esc(u.P)} form</small><b>${sc(w)}% as White · ${sc(b)}% as Black</b><p>Score across ${GAMES.length} loaded games.</p></div>`}
  d.innerHTML=`<div class="dc${r==='lost'?' hot':''}"><small>Last game · ${esc(g.time_class)}</small><b>${esc(lab)} vs ${esc(oppOf(g).username)}</b><p>${keys.has(g._k)?'Already analyzed.':'Not analyzed yet.'}</p><button class="go" data-a="last">Review it</button></div>`+
    `<div class="dc"><small>Practice</small><b>${open?open+' mistake'+(open>1?'s':'')+' to fix':'No puzzles yet'}</b><p>${open?(u.own?'Puzzles built from your own errors.':'Puzzles built from '+esc(u.p)+' errors.'):'Analyze games and '+esc(u.p)+' mistakes turn into puzzles.'}</p>${open?'<button class="go" data-a="pz">Start practising</button>':''}</div>`+
    `<div class="dc"><small>Statistics</small><b>${GAMES.length} games${ARCH.length?' so far':''}</b><p>Rating, results and trends over time, with date filters.</p><button data-a="stats">Open statistics</button></div>`+
    `<div class="dc"><small>Recent games</small><b>${todo?todo+' of '+esc(u.p)+' last '+recent.length+' not analyzed':'Last '+recent.length+' all analyzed'}</b><p>${todo?'Analyze them to see '+esc(u.p)+' patterns. Takes a few minutes.':esc(u.P)+' patterns are up to date.'}</p>${todo?'<button data-a="batch">Analyze them</button>':'<button data-a="ins">See patterns</button>'}</div>`+leak;
  d.hidden=false;
}
/* opponent autocomplete */
let SG=[],SGi=-1;
function hideSug(){$('sugg').hidden=true;$('oppQ').setAttribute('aria-expanded','false')}
function suggest(){
  const raw=$('oppQ').value.trim(),q=raw.toLowerCase();F.q=q;F.exact='';SHOW=40;renderGames();
  if(!q){hideSug();return}
  const m=new Map();for(const g of GAMES){const o=oppOf(g),k=o.username;if(k.toLowerCase().includes(q)){const e=m.get(k)||{n:0,w:0,r:o.rating};e.n++;if(gres(g)==='won')e.w++;m.set(k,e)}}
  SG=[...m].sort((a,b)=>(b[0].toLowerCase().startsWith(q)-a[0].toLowerCase().startsWith(q))||b[1].n-a[1].n).slice(0,8);SGi=SG.length?0:-1;
  $('sugg').innerHTML=SG.length?SG.map(([k,e],j)=>{const x=k.toLowerCase().indexOf(q);return`<li role="option" data-u="${esc(k)}" class="${j===SGi?'on':''}"><span>${esc(k.slice(0,x))}<mark>${esc(k.slice(x,x+q.length))}</mark>${esc(k.slice(x+q.length))} <small>${esc(e.r)}</small></span><small>${e.n} game${e.n>1?'s':''} · ${e.w} won</small></li>`}).join(''):`<li class="none">No opponent containing “${esc(raw)}” in the loaded games${ARCH.length?'. Load more history to search further.':'.'}</li>`;
  $('sugg').hidden=false;$('oppQ').setAttribute('aria-expanded','true');
}
function pickSug(u){$('oppQ').value=u;F.exact=u;F.q=u.toLowerCase();hideSug();SHOW=40;renderGames()}
function keyOf(g){const m=/\[Link "([^"]+)"\]/.exec(g.pgn);return linkKey(m?m[1]:g.url)}
async function loadMore(){
  const btn=$('moreBtn');btn.disabled=true;let added=0,months=0;
  try{while(ARCH.length&&added<(GAMES.length?20:50)&&months<3){months++;const gs=(await fetchNext()).sort((a,b)=>b.end_time-a.end_time);GAMES.push(...gs);added+=gs.length}}
  catch(e){$('gstat').textContent="Couldn't load games from chess.com. Check your connection and try again."}
  btn.disabled=false;fillOpenings();await renderGames();renderIns();histMsg();
}
let LA=null;const CAP=5000;
function bgMsg(t){$('bgStat').textContent=t;$('bgStat').hidden=!t}
function histMsg(){const el=$('bgStat');if(LA){el.hidden=false;el.className='ldr';el.innerHTML=`<span class="spin" aria-hidden="true">♛</span><div><b>Loading all games…</b><small>${GAMES.length} games so far${PLAT==='cc'&&ARCH.length?` · ${ARCH.length} month${ARCH.length>1?'s':''} to go`:''}. You can keep using Ferzly.</small></div><button class="mini" data-h="stop">Stop</button>`;return}
  el.className='hmsg';if(!GAMES.length){el.hidden=true;return}el.hidden=false;
  el.innerHTML=ARCH.length?`<span>Showing the latest <b>${GAMES.length}</b> games.</span><button class="mini" data-h="all">Load all games</button>`:`<span>All <b>${GAMES.length}</b> games loaded.</span>`;
  if($('stLoad'))$('stLoad').innerHTML=ARCH.length||LA?el.innerHTML.replace(/class="mini"/,'class="mini"'):''}
$('bgStat').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;if(b.dataset.h==='all')loadAll(false);else if(LA)LA.dead=true});
async function loadAll(auto){if(!auto&&!LA)TRK('load_all',{props:{loaded:GAMES.length}});
  const b=$('allBtn');if(LA){if(!auto){LA.dead=true}return}
  const tok=LA={dead:false,un:UN};b.textContent='Stop loading';let n=0;histMsg();
  while(ARCH.length&&!tok.dead&&UN===tok.un){
    if(GAMES.length>=CAP)break;
    try{const gs=await fetchNext();if(UN!==tok.un)return;GAMES.push(...gs)}catch(e){break}
    n++;histMsg();if(!$('stats').hidden){$('stLoad').innerHTML=$('bgStat').innerHTML;$('stLoad').className=$('bgStat').className}await new Promise(r=>(window.requestIdleCallback||setTimeout)(()=>setTimeout(r,120)));
  }
  if(UN!==tok.un)return;
  GAMES.sort((a,c)=>c.end_time-a.end_time);LA=null;b.textContent='Load entire history';histMsg();
  if(tok.dead)toast(`Stopped: ${GAMES.length} games loaded`);else toast(`All ${GAMES.length} games loaded`);
  fillOpenings();await renderGames();renderIns();if(!$('stats').hidden)renderStats();
}
async function findGames(){
  const u=$('user').value.trim();if(!u){$('err').textContent=PLAT==='cc'?'Type a chess.com username, or tap a player below.':'Type a lichess username.';return}
  if(parseLink(u)){$('user').value=ls.get('cr_user')||'';await openLink(u,ls.get('cr_user')||'');return}
  $('err').textContent='';ls.set('cr_user',u);UN=u.toLowerCase();if($('isMe').checked&&!parseLink(u)){ME=UN;ls.set('cr_me',ME)}const firstRun=!ls.get('fz_onb');GAMES=[];ARCH=[];ALLV=false;if(LA){LA.dead=true;LA=null}bgMsg('');Object.assign(F,{q:'',exact:'',tc:'',res:'',col:'',open:'',end:'',rated:'',elo:'',an:'',sort:'new'});$('oppQ').value='';['fEnd','fRated','fElo','fAn'].forEach(id=>$(id).value='');$('fSort').value='new';SHOW=40;$('games').innerHTML='';$('gstat').textContent='Looking up '+u+'…';$('findBtn').disabled=true;
  try{
    if(PLAT==='li'){const r=await fetch('https://lichess.org/api/user/'+encodeURIComponent(UN));if(r.status===404){$('gstat').textContent='No lichess player called '+u+'.';$('findBtn').disabled=false;return}if(!r.ok)throw new Error(r.status);ARCH=[{until:0}]}
    else{const r=await fetch('https://api.chess.com/pub/player/'+encodeURIComponent(UN)+'/games/archives');
    if(r.status===404){$('gstat').textContent='No chess.com player called '+u+'.';$('findBtn').disabled=false;return}
    if(!r.ok)throw new Error(r.status);
    ARCH=((await r.json()).archives||[]).slice().reverse()}
    if(!ARCH.length){$('gstat').textContent=u+' has no games yet.';$('findBtn').disabled=false;return}
    await loadMore();
    histMsg();TRK('search',{plat:PLAT,props:{games:GAMES.length,me:UN===ME,star:!!STARV}});
    if(firstRun&&GAMES.length){ls.set('fz_onb','1');const g=GAMES.slice().sort((a,b)=>b.end_time-a.end_time)[0];$('findBtn').disabled=false;updStar();ONB=true;start(g.pgn);return}
    updStar();
  }catch(e){$('gstat').textContent="Couldn't reach '+(PLAT==='cc'?'chess.com':'lichess')+' from here. Inside Claude, username search is blocked: open hesamrezaeii.github.io/chess-review, or paste a PGN below."}
  $('findBtn').disabled=false;
}

/* ---------- insights ---------- */
const bar=(parts)=>`<div class="bar">${parts.map(([v,c])=>`<i style="width:${v}%;background:${c}"></i>`).join('')}</div>`;
const WK={
  hang:{t:'Hanging pieces',d:'Pieces left where they can be taken for free.',cats:['hanging'],train:'Before every move, check: can anything of mine be taken?',pz:p=>p.cat==='hanging'},
  walk:{t:'Walking into tactics',d:'Forks, pins, skewers and mating attacks that could have been seen coming.',cats:['fork','pin','skewer','discovered','mate'],train:'Ask what your opponent’s most forcing reply is: checks, captures, threats.',pz:p=>['fork','pin','skewer','discovered','mate'].includes(p.cat)},
  miss:{t:'Missed tactical chances',d:'Moments where a winning move was on the board.',cats:['missed-win','missed-fork','missed-mate'],train:'When the opponent just moved, look for checks, captures and forks first.',pz:p=>/^missed/.test(p.cat)},
  time:{t:'Time pressure mistakes',d:'Errors made with little time on the clock.',train:'Spend less time in the opening; save time for the critical moments.',pz:p=>p.tp},
  pos:{t:'Positional drift',d:'No material lost, but the position slowly got worse: passive pieces, a weak king, poor pawns.',cats:['positional','activity','development','pawns','king-safety'],train:'Each move, ask which piece is worst placed and improve it.',pz:p=>['positional','activity','development','pawns','king-safety'].includes(p.cat)},
  end:{t:'Endgames',d:'Accuracy drops once most pieces are traded.',train:'Practise your endgame mistakes and basic king-and-pawn endings.',pz:p=>p.ph==='e'}};
async function upgradeMeta(recs){
  if(!GAMES.length)return 0;const by=new Map(GAMES.map(g=>[keyOf(g),g]));let n=0;
  for(const r of recs){if(r.meta.pa||n>=40)continue;const g=by.get(r.k);if(!g)continue;
    try{const gm=parse(g.pgn);if(!gm)continue;gm.me=r.meta.me;bookify(gm);loadInto(gm,r);r.meta={...meta(gm),date:r.meta.date};await DB.put(r);n++}catch(e){}}
  return n;
}
async function renderIns(){
  const el=$('ins');if(!GAMES.length&&!UN){el.hidden=true;return}
  let recs=(await DB.all()).filter(r=>r.meta&&r.meta.user===UN);
  if(!GAMES.length&&!recs.length){el.hidden=true;return}
  el.dataset.on='1';if(!$('rev').hidden||!$('stats').hidden)return;el.hidden=false;
  if(!el._up&&recs.some(r=>!r.meta.pa)){el._up=1;if(await upgradeMeta(recs))recs=(await DB.all()).filter(r=>r.meta&&r.meta.user===UN)}
  $('insWho').textContent=ls.get('cr_user')||UN;
  const u=whoU();$('batchBtn').textContent=BT?'Stop':recs.length?`Analyze ${u.p} next 20 games`:`Build ${u.own?'my':esc(u.p)} chess profile`;$('batchBtn').className=recs.length?'':'go';
  let h='';
  if(recs.length){
    const M=recs.map(r=>r.meta).sort((a,b)=>a.date-b.date),n=M.length,sum=f=>M.reduce((s,m)=>s+f(m),0);
    const errs=sum(m=>m.errs),tp=sum(m=>m.tp),cats={};M.forEach(m=>Object.entries(m.cats).forEach(([k,v])=>cats[k]=(cats[k]||0)+v));
    const accs=M.map(m=>m.acc).filter(x=>x!=null),solved=solvedSet(),allPz=M.flatMap(m=>m.pz),open=allPz.filter(p=>!solved.has(solvedKey(p)));
    const PA={o:[0,0],m:[0,0],e:[0,0]};M.forEach(m=>m.pa&&['o','m','e'].forEach(k=>{PA[k][0]+=m.pa[k][0];PA[k][1]+=m.pa[k][1]}));
    const pac=k=>PA[k][1]>=8?PA[k][0]/PA[k][1]:null,phs=[['Opening','o'],['Middlegame','m'],['Endgame','e']];
    // weaknesses ranked by share of errors
    const cnt={};for(const[k,w]of Object.entries(WK))if(w.cats)cnt[k]=w.cats.reduce((s,c)=>s+(cats[c]||0),0);
    cnt.time=tp;
    const pv=phs.map(([,k])=>pac(k)).filter(x=>x!=null),eA=pac('e');
    if(eA!=null&&pv.length>1&&eA<=Math.min(...pv)&&Math.max(...pv)-eA>=4)cnt.end=Math.max(1,Math.round(errs*.2));
    const top=Object.entries(cnt).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,3);
    const rel=n<5?`Based on ${n} game${n>1?'s':''}: analyze more for a reliable profile (20+ is best).`:`Based on ${n} analyzed games.`;
    h+=`<div class="prof"><p class="how">${rel}</p>
    <div class="tiles">${phs.map(([l,k])=>{const v=pac(k);return`<div class="tile"><b style="color:${v==null?'var(--mut)':v>=85?'var(--go)':v>=75?'#e0a800':'var(--acc)'}">${v==null?'–':Math.round(v)+'%'}</b><span>${l} accuracy${v==null?' · not enough moves yet':''}</span></div>`}).join('')}<div class="tile"><b>${accs.length?avg(accs).toFixed(1):'–'}</b><span>overall accuracy</span></div><div class="tile"><b>${(errs/n).toFixed(1)}</b><span>mistakes per game</span></div></div>`;
    if(top.length){
      h+=`<h3>${esc(u.P)} ${top.length===1?'biggest weakness':top.length+' biggest weaknesses'}</h3><ol class="wk">${top.map(([k,v],x)=>{const w=WK[k],np=open.filter(w.pz).length;return`<li><div><b>${esc(w.t)}</b><small>${k==='end'?'lowest accuracy of all phases':`${v} of ${errs} mistakes · ${Math.round(v/errs*100)}%`}</small><p>${esc(w.d)}</p><p class="how">💡 ${esc(w.train)}</p></div>${np?`<button class="${x===0?'go':''}" data-wk="${k}">Train (${np})</button>`:''}</li>`}).join('')}</ol>`;
      const t0=top[0][0],t1=top[1]&&top[1][0],n0=Math.min(10,open.filter(WK[t0].pz).length),n1=t1?Math.min(5,open.filter(WK[t1].pz).length):0;
      const done7=(()=>{try{return JSON.parse(ls.get('fz_pzlog')||'[]').filter(t=>t>Date.now()-7*864e5).length}catch(e){return 0}})();
      h+=`<div class="plan"><h3>${esc(u.own?'Your':u.P)} training plan · 15 minutes a day</h3><ol>${n0?`<li>${n0} puzzle${n0>1?'s':''} from ${esc(u.p)} own <b>${esc(WK[t0].t.toLowerCase())}</b></li>`:''}${n1?`<li>${n1} puzzle${n1>1?'s':''} on <b>${esc(WK[t1].t.toLowerCase())}</b></li>`:''}<li>Review ${esc(u.p)} latest loss with the move-by-move coach</li></ol>
      <div class="acts"><button class="go" id="planBtn"${n0?'':' disabled'}>Start today’s training</button></div><p class="how">${done7} puzzle${done7===1?'':'s'} solved in the last 7 days · ${open.length} of ${allPz.length} mistakes still to fix</p></div>`;
    }else h+=`<p class="tip">No serious mistakes found in these games. Analyze more games to find what to work on.</p>`;
    if(accs.length>1){const w=300,H=60,mn=Math.min(...accs)-5,mx=Math.max(...accs)+5,p=accs.map((a,i)=>`${(i/(accs.length-1)*w).toFixed(1)},${(H-(a-mn)/(mx-mn)*H).toFixed(1)}`).join(' ');
      h+=`<p class="how">Accuracy, oldest to newest analyzed game</p><svg class="spark" viewBox="0 0 ${w} ${H}" preserveAspectRatio="none"><polyline points="${p}" fill="none" stroke="#3ccf7e" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`}
    h+=`<div class="acts"><button id="pzBtn"${open.length?'':' disabled'}>Practise all ${u.own?'my':esc(u.p)} mistakes (${open.length})</button></div></div>`;
  }else h+=`<div class="prof cta"><p><b>Find out what’s really costing ${esc(u.own?'you':u.S)} games.</b> Ferzly analyzes ${esc(u.p)} last 20 games and builds a profile: accuracy in the opening, middlegame and endgame, the 3 biggest weaknesses, and a daily training plan from ${esc(u.p)} own mistakes.</p><p class="how">Takes about 10 minutes. Keep the page open.</p></div>`;
  if(GAMES.length){
    const rs=GAMES.map(g=>({r:gres(g),w:isW(g),op:famOf(g)})),pct=(a,f)=>a.length?Math.round(a.filter(f).length/a.length*100):0;
    const sc=a=>a.length?Math.round(a.reduce((s,x)=>s+(x.r==='won'?1:x.r==='draw'?.5:0),0)/a.length*100):0;
    const by={};rs.forEach(x=>{if(!x.op)return;(by[x.op]=by[x.op]||[]).push(x)});
    const top=Object.entries(by).sort((a,b)=>b[1].length-a[1].length).slice(0,5);
    h+=`<details class="more2"><summary>Results and openings</summary><div class="tiles"><div class="tile"><b>${rs.length}</b><span>games loaded</span></div><div class="tile"><b>${pct(rs,x=>x.r==='won')}%</b><span>won</span></div><div class="tile"><b>${sc(rs.filter(x=>x.w))}%</b><span>score as White</span></div><div class="tile"><b>${sc(rs.filter(x=>!x.w))}%</b><span>score as Black</span></div></div>`;
    if(top.length)h+=`<div class="rows" style="margin-top:12px">${top.map(([k,a])=>{const w=pct(a,x=>x.r==='won'),d=pct(a,x=>x.r==='draw');return`<div class="br"><span>${esc(k)} <small>${a.length} game${a.length>1?'s':''} · ${sc(a)}% score</small></span>${bar([[w,'#338ced'],[d,'#56625c'],[100-w-d,'#eb6263']])}</div>`}).join('')}</div><p class="how">Blue won, grey drawn, red lost.</p>`;
    h+=`<div class="acts"><button id="stOpen">Open full statistics</button></div></details>`;
  }
  $('insBody').innerHTML=h;if(!ALLV&&GAMES.length)renderDash();
}
async function batch(){
  const btn=$('batchBtn');
  if(BT){BT.dead=true;BT=null;stopEngine();btn.textContent=`Analyze ${whoU().p} next 20 games`;$('insMsg').textContent='Stopped. The games analyzed so far are in the profile.';renderIns();return}
  if(!GAMES.length){$('insMsg').textContent='Find games first.';return}
  const keys=new Set((await DB.all()).map(r=>r.k)),todo=[];
  await openP;
  for(const g of GAMES){if(todo.length>=20)break;const gm=parse(g.pgn);if(!gm||gm.mv.length<6||keys.has(gm.key))continue;gm.me=meOf(gm,UN);bookify(gm);todo.push(gm)}
  if(!todo.length){$('insMsg').textContent='The latest games are already analyzed.';return}
  const tok=BT={dead:false};btn.textContent='Stop';TOK.dead=true;
  let done=0,pos=0;const t0=Date.now(),total=todo.reduce((s,g)=>s+g.fens.length,0);
  for(const gm of todo){
    const ok=await analyzeGm(gm,PRE.q,tok,()=>{pos++;const el=(Date.now()-t0)/pos*(total-pos)/60000;$('insMsg').textContent=`Analyzing game ${done+1} of ${todo.length} · about ${el<1?'<1':Math.ceil(el)} min left. Keep this page open.`});
    if(!ok)return;await save(gm,'q');done++;renderIns();renderGames();
  }
  BT=null;renderIns();TRK('profile_built',{props:{games:done}});$('insMsg').textContent=`Done: ${done} games analyzed. Your profile is updated.`;
}

/* ---------- Claude-only AI ---------- */
const ctx=()=>{const h=G.h;return`Game: ${h.White||'White'} (${h.WhiteElo||'?'}) vs ${h.Black||'Black'} (${h.BlackElo||'?'}), result ${h.Result||'?'}, opening ${G.opening||'?'}. The player being reviewed is ${nameIn(G,G.me)} (${G.me==='w'?'White':'Black'})${who(nameIn(G,G.me)).own?', and that is the user':''}.`};
async function explainAI(i){
  const box=$('ai'),btn=$('exBtn');if(!box||!sample)return;box.hidden=false;btn.disabled=true;box.textContent='Thinking…';
  const m=G.mv[i-1],b=G.bm[i-1],nb=G.bm[i],moves=G.mv.slice(0,i).map((x,k)=>(k%2===0?(k/2+1)+'. ':'')+x.san).join(' ');
  const prompt=`You are a friendly chess coach. Explain one move to a club player in plain language, 3 to 5 short sentences, no headings or lists. Only use the engine facts below; do not invent other variations or evaluations.
${ctx()}
Moves so far: ${moves}
Position before the move (FEN): ${G.fens[i-1]}
Move played: ${m.san} by ${m.color==='w'?'White':'Black'}, rated ${CL[G.cl[i]][0]}; eval went from ${fmt(G.ev[i-1])} to ${fmt(G.ev[i])} (White's view).
Engine's best move instead: ${b?.san}, line ${b?.line.join(' ')}.
Engine's best reply to the move played: ${nb?.line?.join(' ')||'n/a'}.
Automatic analysis: ${explainMove(G,i).text}`;
  try{const r=await sample(prompt,{modelTier:'default',onText:({text})=>{box.textContent=text}});box.textContent=r.text}
  catch(e){box.textContent=e&&e.code==='rate_limited'?'Too many requests right now. Try again in a minute.':'Could not get an explanation.'}
  btn.disabled=false;
}
async function coach(){
  if(!sample)return;const btn=$('coachBtn'),box=$('coach');btn.disabled=true;box.textContent='Thinking…';
  const rows=G.mv.map((m,k)=>`${Math.ceil((k+1)/2)}${m.color==='w'?'.':'...'} ${m.san} [${m.color==='w'?'W':'B'}] eval ${fmt(G.ev[k+1])} ${G.cl[k+1]||''}${ERR.includes(G.cl[k+1])?' (best '+(G.bm[k]?.san||'')+')':''}${G.spent[k+1]!=null?' '+Math.round(G.spent[k+1])+'s':''}`).join('\n');
  const prompt=`You are a direct, honest chess coach. Using only the engine-annotated game below, give the player being reviewed (${G.me==='w'?'White':'Black'}) a short review, addressing them as "you" only if they are the user: one line on how the game went, then the 2–3 most important lessons tied to specific move numbers, then one concrete thing to practise. Plain text, under 180 words, no markdown headings. Don't invent variations beyond the best moves given.
${ctx()}
Evals are from White's point of view; seconds are time spent.
${rows}`;
  try{const r=await sample(prompt,{modelTier:'default',onText:({text})=>{box.textContent=text}});box.textContent=r.text}
  catch(e){box.textContent=e&&e.code==='rate_limited'?'Too many requests right now. Try again in a minute.':'Could not get a summary.'}
  btn.disabled=false;
}


/* ---------- settings: board, pieces, sound ---------- */
const SET={board:ls.get('fz_board')||'green',pieces:ls.get('fz_pieces')||'cb',snd:ls.get('fz_snd')!=='0'};
function applySet(){document.documentElement.dataset.board=SET.board;document.body.classList.toggle('ps-cb',SET.pieces==='cb');document.body.classList.toggle('ps-txt',SET.pieces!=='cb');
  document.querySelectorAll('#setDlg [data-board]').forEach(b=>b.classList.toggle('on',b.dataset.board===SET.board));
  document.querySelectorAll('#setDlg [data-pieces]').forEach(b=>b.classList.toggle('on',b.dataset.pieces===SET.pieces));
  $('sndT').checked=SET.snd}
function saveSet(){ls.set('fz_board',SET.board);ls.set('fz_pieces',SET.pieces);ls.set('fz_snd',SET.snd?'1':'0');applySet()}

/* ---------- sounds (synthesized) ---------- */
let AC=null;
function snd(kind){if(!SET.snd)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime;
  const tone=(f,d,v,type='sine',w=0)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t+w);g.gain.exponentialRampToValueAtTime(.001,t+w+d);o.connect(g).connect(AC.destination);o.start(t+w);o.stop(t+w+d+.02)};
  const knock=(d,v,fq)=>{const b=AC.createBuffer(1,Math.floor(AC.sampleRate*d),AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,5);const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();f.type='bandpass';f.frequency.value=fq;f.Q.value=.9;g.gain.value=v;s.buffer=b;s.connect(f).connect(g).connect(AC.destination);s.start()};
  if(kind==='move')knock(.07,1.6,1500);
  else if(kind==='capture'){knock(.1,2.2,800);tone(150,.09,.25,'triangle')}
  else if(kind==='check'){knock(.07,1.6,1500);tone(880,.14,.07,'sine',.03)}
  else if(kind==='good'){tone(660,.12,.12);tone(990,.2,.12,'sine',.1)}
  else if(kind==='bad'){tone(320,.16,.12,'triangle');tone(230,.24,.12,'triangle',.12)}}catch(e){}}
const moveSnd=san=>snd(/[+#]/.test(san||'')?'check':(san||'').includes('x')?'capture':'move');

/* ---------- promotion picker ---------- */
function askPromo(from,to,col){
  const[x,y]=pos(to),down=y>3,pr=$('promo');
  pr.innerHTML=['q','r','b','n'].map((p,k)=>`<button data-p="${p}" class="pc ${col==='w'?'pw':'pb'} ${col}${p}" style="left:${x*12.5}%;top:${(down?y-k:y+k)*12.5}%" aria-label="Promote to ${NAME[p]}"><span class="g">${GLY[p]}\uFE0E</span></button>`).join('');
  pr.hidden=false;pr.dataset.from=from;pr.dataset.to=to;
}
$('promo').addEventListener('pointerdown',e=>e.stopPropagation());
$('promo').addEventListener('pointerup',e=>e.stopPropagation());
$('promo').onclick=e=>{const b=e.target.closest('button');const pr=$('promo');pr.hidden=true;if(b)tryMove(pr.dataset.from,pr.dataset.to,b.dataset.p);else drawBoard()};

/* ---------- sharing ---------- */
const SITE=/github\.io$|^localhost$/.test(location.hostname)?location.origin+location.pathname:'https://hesamrezaeii.github.io/chess-review/';
const b64u=u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const ub64=t=>{const s=atob(t.replace(/-/g,'+').replace(/_/g,'/'));const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
async function packPgn(t){try{const b=await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();return'z'+b64u(new Uint8Array(b))}catch(e){return'p'+b64u(new TextEncoder().encode(t))}}
async function unpackPgn(t){const u=ub64(t.slice(1));if(t[0]==='p')return new TextDecoder().decode(u);return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()}
async function shareLink(){
  if(!G)return'';const link=G.h.Link||(/lichess\.org\/\w{8}/.test(G.h.Site||'')?G.h.Site:'');
  const q=new URLSearchParams();if(link){q.set('g',link);q.set('u',nameIn(G,G.me))}else q.set('p',await packPgn(G.pgn));if(cur)q.set('m',cur);
  return SITE+'?'+q.toString();
}
function pieceImg(code){const d=document.createElement('div');d.className='pc '+code;d.style.cssText='position:absolute;left:-999px;width:10px;height:10px';document.body.classList.contains('ps-cb')||d.classList.add('force-cb');const wrap=document.createElement('div');wrap.className='ps-cb';wrap.appendChild(d);document.body.appendChild(wrap);const bg=getComputedStyle(d).backgroundImage;wrap.remove();const m=/url\("?(.+?)"?\)$/.exec(bg);return m?m[1]:''}
async function shareImage(){
  const fen=curFen(),S=100,c=document.createElement('canvas');c.width=S*8;c.height=S*8+90;const x=c.getContext('2d');
  const cs=getComputedStyle(document.documentElement),lt=cs.getPropertyValue('--lt').trim()||'#dfe6d6',dk=cs.getPropertyValue('--dk').trim()||'#4f7a63';
  x.fillStyle='#0b1210';x.fillRect(0,0,c.width,c.height);
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){const[X,Y]=pos('abcdefgh'[f]+(r+1));x.fillStyle=(f+r)%2?lt:dk;x.fillRect(X*S,Y*S,S,S)}
  const v=view();if(v.last)for(const q of[v.last.from,v.last.to]){const[X,Y]=pos(q);x.fillStyle='rgba(245,215,60,.45)';x.fillRect(X*S,Y*S,S,S)}
  const b=boardOf(fen),imgs={};
  await Promise.all(['wp','wn','wb','wr','wq','wk','bp','bn','bb','br','bq','bk'].map(k=>new Promise(res=>{const im=new Image();im.onload=()=>{imgs[k]=im;res()};im.onerror=res;im.src=pieceImg(k)})));
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=b[7-r][f];if(!p)continue;const k=(p===p.toUpperCase()?'w':'b')+p.toLowerCase(),[X,Y]=pos('abcdefgh'[f]+(r+1));if(imgs[k])x.drawImage(imgs[k],X*S+4,Y*S+4,S-8,S-8)}
  for(const a of v.arrows){const[p1,q1]=pos(a.u.slice(0,2)),[p2,q2]=pos(a.u.slice(2,4));const ax=(p1+.5)*S,ay=(q1+.5)*S,bx=(p2+.5)*S,by=(q2+.5)*S,an=Math.atan2(by-ay,bx-ax);
    x.strokeStyle=x.fillStyle=a.g?'#3ccf7e':'#4d8df0';x.lineWidth=16;x.lineCap='round';x.globalAlpha=.9;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx-Math.cos(an)*30,by-Math.sin(an)*30);x.stroke();
    x.beginPath();x.moveTo(bx,by);x.lineTo(bx-Math.cos(an-.5)*42,by-Math.sin(an-.5)*42);x.lineTo(bx-Math.cos(an+.5)*42,by-Math.sin(an+.5)*42);x.fill();x.globalAlpha=1}
  if(v.badge&&CL[v.badge.c]){const[X,Y]=pos(v.badge.sq);x.fillStyle=CL[v.badge.c][1];x.beginPath();x.arc(X*S+S-12,Y*S+14,24,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=4;x.stroke();x.fillStyle='#fff';x.font='800 22px Figtree,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(CL[v.badge.c][2],X*S+S-12,Y*S+15)}
  const m=cur&&G?G.mv[cur-1]:null,cl=G&&G.cl[cur],label=m?`${Math.ceil(cur/2)}${m.color==='w'?'.':'...'} ${m.san}${cl&&CL[cl]?'  '+CL[cl][2]+' '+CL[cl][0]:''}`:'Ferzly';
  x.fillStyle='#eef3ee';x.font='800 34px Sora,Figtree,sans-serif';x.textAlign='left';x.textBaseline='middle';x.fillText(label,24,S*8+46);
  x.fillStyle='#ff5a5f';x.font='800 26px Sora,Figtree,sans-serif';x.textAlign='right';x.fillText('Ferzly ♛',S*8-24,S*8+46);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));const file=new File([blob],'ferzly-position.png',{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Ferzly'});return 'Shared.'}}catch(e){if(e&&e.name==='AbortError')return''}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ferzly-position.png';document.body.appendChild(a);a.click();a.remove();return 'Image downloaded.'}catch(e){return 'Your browser blocked the download.'}
}
async function doShare(kind){TRK('share',{props:{kind}});
  const msg=$('shMsg');msg.textContent='';
  if(kind==='img'){msg.textContent=await shareImage();return}
  const url=await shareLink();
  try{if(navigator.share&&/Mobi|Android|iPhone|iPad/.test(navigator.userAgent)){await navigator.share({url,title:'Ferzly review'});msg.textContent='Shared.';return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);msg.textContent='Link copied.'}catch(e){msg.innerHTML='Copy this link: <input readonly value="'+esc(url)+'" onclick="this.select()">'}
}

/* ---------- platforms: chess.com + lichess, and game links ---------- */
let PLAT=ls.get('fz_plat')||'cc';
function setPlat(p){PLAT=p;ls.set('fz_plat',p);document.querySelectorAll('#plat button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
  $('starsWrap').hidden=p!=='cc';$('userL').textContent=p==='cc'?'Your chess.com username':'Your lichess username';$('user').placeholder=p==='cc'?'e.g. Hikaru':'e.g. DrNykterstein'}
const LI_DRAW={stalemate:'stalemate'};
function liMap(j){
  const P=j.players||{},nm=x=>x&&x.user&&x.user.name||(x&&x.aiLevel?'Stockfish level '+x.aiLevel:'Anonymous');
  const lose=j.status==='mate'?'checkmated':j.status==='outoftime'?'timeout':j.status==='timeout'?'abandoned':'resigned',dr=LI_DRAW[j.status]||'agreed';
  const res=c=>!j.winner?dr:j.winner===c?'win':lose;
  return{url:'https://lichess.org/'+j.id,pgn:j.pgn,time_class:{classical:'rapid',correspondence:'daily',ultraBullet:'bullet'}[j.speed]||j.speed,rated:!!j.rated,rules:j.variant==='standard'?'chess':j.variant,
    end_time:Math.round((j.lastMoveAt||j.createdAt)/1000),created:j.createdAt,white:{username:nm(P.white),rating:P.white&&P.white.rating||0,result:res('white')},black:{username:nm(P.black),rating:P.black&&P.black.rating||0,result:res('black')},_open:j.opening&&j.opening.name}}
async function fetchNext(){
  if(PLAT==='cc'){const url=ARCH.shift();const r=await fetch(url);if(!r.ok){ARCH.unshift(url);throw 0}const j=await r.json();return(j.games||[]).filter(g=>g.rules==='chess'&&g.pgn)}
  const c=ARCH.shift(),r=await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(UN)}?max=100&pgnInJson=true&clocks=true&opening=true${c.until?'&until='+c.until:''}`,{headers:{Accept:'application/x-ndjson'}});
  if(!r.ok){ARCH.unshift(c);throw 0}
  const js=(await r.text()).split('\n').filter(Boolean).map(l=>JSON.parse(l));
  if(js.length===100)ARCH.push({until:Math.min(...js.map(j=>j.createdAt))-1});
  return js.filter(j=>j.variant==='standard'&&j.pgn&&!['aborted','noStart','created','started'].includes(j.status)).map(liMap);
}
function parseLink(t){t=String(t||'').trim();let m=/chess\.com\/(?:analysis\/)?game\/(live|daily)\/(\d+)/.exec(t);if(m)return{site:'cc',kind:m[1],id:m[2],url:`https://www.chess.com/game/${m[1]}/${m[2]}`};
  m=/lichess\.org\/([A-Za-z0-9]{8})(?:[A-Za-z0-9]{4})?\b/.exec(t);if(m&&!/lichess\.org\/(api|study|tv|@|training|analysis)/.test(t))return{site:'li',id:m[1]};return null}
async function openLink(t,hint,ply){
  const L=parseLink(t);if(!L)return false;const st=msg=>{$('err').textContent=msg};
  st('Opening that game…');
  try{
    if(L.site==='li'){const r=await fetch(`https://lichess.org/game/export/${L.id}?clocks=true&opening=true`,{headers:{Accept:'application/x-chess-pgn'}});if(!r.ok)throw new Error('nf');const pgn=await r.text();st('');await start(pgn,false,hint||'',ply);return true}
    const hit=GAMES.find(g=>/\/(\d+)$/.exec(g.url||'')?.[1]===L.id);if(hit){st('');await start(hit.pgn,false,UN,ply);return true}
    const cands=[...new Set([hint,UN].filter(Boolean).map(x=>x.toLowerCase()))];
    try{const r=await fetch(`https://www.chess.com/callback/${L.kind}/game/${L.id}`);if(r.ok){const j=await r.json();const p=j.players||{};[p.top,p.bottom].forEach(x=>x&&x.username&&cands.push(x.username.toLowerCase()))}}catch(e){}
    if(!cands.length){st('To open a chess.com link, type the username of one of the players above first, then paste the link again.');return true}
    for(const u of cands){
      const ar=await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(u)}/games/archives`);if(!ar.ok)continue;
      const months=((await ar.json()).archives||[]).reverse().slice(0,48);
      for(let k=0;k<months.length;k++){st(`Looking for the game in ${u}'s history… (${k+1}/${months.length} months)`);
        const r=await fetch(months[k]);if(!r.ok)continue;const g=((await r.json()).games||[]).find(x=>(x.url||'').endsWith('/'+L.id));
        if(g){st('');await start(g.pgn,false,u,ply);return true}}
    }
    st("Couldn't find that game. Check that one of the players' usernames is typed above, and that the game is finished.");
  }catch(e){st("Couldn't open that link. Check your connection, or paste the game's PGN instead.")}
  return true;
}


/* ---------- accounts (Supabase): sign-in, profiles, follows, favourite players ---------- */
let SB=null,SESSION=null,MEP=null;
const ACC_OK=/github\.io$|^localhost$/.test(location.hostname)&&window.FZ_SUPA&&FZ_SUPA.url&&FZ_SUPA.key;
const ago=t=>{const s=(Date.now()-t)/1000;return s<3600?Math.max(1,Math.round(s/60))+' min ago':s<86400?Math.round(s/3600)+' h ago':Math.round(s/86400)+' d ago'};
async function acctInit(){
  if(!ACC_OK){$('acctBtn').hidden=true;$('comm').hidden=true;$('starBtn').hidden=true;return}
  try{await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='supabase.js?v=1';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}catch(e){return}
  SB=supabase.createClient(FZ_SUPA.url,FZ_SUPA.key,{auth:{persistSession:true,detectSessionInUrl:true,flowType:'implicit'}});
  $('acctBtn').hidden=false;$('comm').hidden=false;
  SB.auth.onAuthStateChange((ev,s)=>{const was=!!SESSION;SESSION=s;if(ev==='PASSWORD_RECOVERY'){AMODE='newpw';setTimeout(openAcct,0);return}if(ev==='SIGNED_IN'&&!$('acctDlg').hidden&&AS.step==='code'&&!was){AS.step='email';clearInterval(AS.tick)}if(!!s!==was||ev==='USER_UPDATED')loadMe()});
  const{data}=await SB.auth.getSession();SESSION=data.session;await loadMe();
  if(/error_code=otp_expired|error=access_denied/.test(location.hash)){try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}openAcct();$('acctMsg').textContent='That link has expired or was already used. Send a new one.'}
}
let ADMIN=false;
async function loadMe(){
  MEP=null;
  ADMIN=false;if(SESSION){const{data}=await SB.from('profiles').select('*').eq('id',SESSION.user.id).maybeSingle();MEP=data;
    try{const a=await SB.from('admins').select('user_id').eq('user_id',SESSION.user.id).maybeSingle();ADMIN=!!(a&&a.data)}catch(e){}
    if(MEP&&MEP.chesscom){ME=MEP.chesscom.toLowerCase();ls.set('cr_me',ME);syncMe()}}
  acctBtnUI();renderComm();updStar();
  if(SESSION&&!MEP&&AMODE!=='newpw')openAcct();
}
function acctBtnUI(){const b=$('acctBtn');if(!SESSION){b.textContent='Sign in';b.className='';return}
  const n=(MEP&&(MEP.display_name||MEP.handle))||SESSION.user.email||'?';b.textContent=n.slice(0,1).toUpperCase();b.className='av';b.setAttribute('aria-label','Your account')}
const AS={step:ls.get('fz_haspw')?'pw':'email',email:ls.get('fz_email')||'',why:'login',sent:0,busy:false};let AMODE='';
function openAcct(){if(!SESSION&&AS.step!=='code')AS.step=AS.email&&ls.get('fz_haspw')?'pw':'email';renderAcct();$('acctDlg').hidden=false;document.documentElement.classList.add('dlgOpen');fitDlg();
  setTimeout(()=>{const f=$('acctBody').querySelector('input:not([hidden]):not([readonly])');if(f&&!SESSION&&matchMedia('(hover:hover)').matches)f.focus()},60)}
function closeAcct(){$('acctDlg').hidden=true;document.documentElement.classList.remove('dlgOpen');clearInterval(AS.tick)}
function fitDlg(){const v=window.visualViewport;const h=v?v.height:innerHeight,t=v?v.offsetTop:0;document.documentElement.style.setProperty('--vvh',h+'px');document.documentElement.style.setProperty('--vvt',t+'px')}
if(window.visualViewport){visualViewport.addEventListener('resize',fitDlg);visualViewport.addEventListener('scroll',fitDlg)}
$('acctBody').addEventListener('focusin',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))setTimeout(()=>e.target.scrollIntoView({block:'center',behavior:'smooth'}),280)});
const PWF=(id,auto,lbl)=>`<label class="fld">${lbl}<span class="pw"><input type="password" id="${id}" name="${auto==='current-password'?'password':'new-password'}" required minlength="8" autocomplete="${auto}" enterkeyhint="done"><button type="button" class="pwT" aria-label="Show password">Show</button></span></label>`;
const emailChip=()=>`<div class="who"><span>${esc(AS.email)}</span><button type="button" class="lnk" data-st="email">Change</button></div><input type="email" name="username" autocomplete="username" value="${esc(AS.email)}" hidden>`;
const errTxt=m=>/invalid login/i.test(m)?'That password isn’t right. Try again, or sign in with a code.':/token|otp|expired|invalid/i.test(m)?'That code isn’t right or has expired. Check the latest email, or send a new code.':/not confirmed/i.test(m)?'Your email isn’t confirmed yet. Sign in with a code first.':/rate|security purposes|seconds/i.test(m)?'Too many tries. Wait a minute, then try again.':/fetch|network/i.test(m)?'No connection. Check your internet and try again.':m;
function setMsg(t,bad){const m=$('acctMsg');if(m){m.textContent=t||'';m.className='amsg'+(bad?' bad':'')}}
function abusy(on,label){AS.busy=on;const b=$('acctBody').querySelector('form .go');if(b){b.disabled=on;if(on){b.dataset.l=b.textContent;b.textContent=label||'One moment…'}else if(b.dataset.l)b.textContent=b.dataset.l}}
function tickResend(){clearInterval(AS.tick);const upd=()=>{const b=$('resendB');if(!b){clearInterval(AS.tick);return}const left=Math.max(0,60-Math.round((Date.now()-AS.sent)/1000));b.disabled=left>0;b.textContent=left?`Send a new code in ${left}s`:'Send a new code';if(!left)clearInterval(AS.tick)};upd();AS.tick=setInterval(upd,1000)}
async function sendCode(why){
  AS.why=why;abusy(true,'Sending…');
  const{error}=await SB.auth.signInWithOtp({email:AS.email,options:{emailRedirectTo:SITE,shouldCreateUser:why!=='reset'}});
  abusy(false);if(error&&!/signups not allowed|not found/i.test(error.message)){setMsg(errTxt(error.message),true);return false}
  AS.sent=Date.now();AS.step='code';renderAcct();return true}
function renderAcct(){
  const d=$('acctBody');
  if(AMODE==='newpw'&&SESSION){d.innerHTML=`<div class="ahd"><h2>Choose a new password</h2><p class="how">At least 8 characters. Your browser can save it for next time.</p></div><form id="newpwF" class="af"><input type="email" name="username" autocomplete="username" value="${esc(SESSION.user.email||'')}" hidden>${PWF('npw','new-password','New password')}<button class="go big" type="submit">Save password</button></form><p id="acctMsg" class="amsg" role="status"></p>`;return}
  if(!SESSION){
    const st=AS.step;
    if(st==='email'){d.innerHTML=`<div class="ahd"><span class="alogo">♛</span><h2>Sign in or create an account</h2><p class="how">Save your chess profile, link chess.com and lichess, and follow other players.</p></div>
      <form id="emailF" class="af" novalidate><label class="fld">Email<input type="email" id="loginE" name="username" required autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" enterkeyhint="next" value="${esc(AS.email)}" placeholder="you@example.com"></label>
      <button class="go big" type="submit">Continue</button></form><p id="acctMsg" class="amsg" role="status"></p><p class="fine">New here? We’ll email you a code to confirm it’s you. Your email is never shown to other players.</p>`;return}
    if(st==='pw'){d.innerHTML=`<div class="ahd"><h2>Welcome back</h2></div><form id="pwF" class="af">${emailChip()}${PWF('loginP','current-password','Password')}<button class="go big" type="submit">Sign in</button></form><p id="acctMsg" class="amsg" role="status"></p>
      <div class="alt"><button type="button" class="ghost" data-act="code">Email me a code instead</button><button type="button" class="lnk" data-act="forgot">Forgot password?</button></div>`;return}
    if(st==='code'){d.innerHTML=`<div class="ahd"><span class="alogo">✉</span><h2>${AS.why==='reset'?'Reset your password':'Check your email'}</h2><p class="how">We sent a 6-digit code to <b>${esc(AS.email)}</b>. Enter it below${AS.why==='reset'?', then choose a new password.':'. You can also tap the link in the email.'}</p></div>
      <form id="codeF" class="af"><input type="email" name="username" autocomplete="username" value="${esc(AS.email)}" hidden><label class="fld">Code<input id="codeI" class="code" required inputmode="numeric" pattern="[0-9]{6,10}" maxlength="10" autocomplete="one-time-code" enterkeyhint="done" placeholder="••••••"></label><button class="go big" type="submit">${AS.why==='reset'?'Continue':'Sign in'}</button></form><p id="acctMsg" class="amsg" role="status"></p>
      <div class="alt"><button type="button" class="ghost" id="resendB" data-act="resend" disabled>Send a new code</button><button type="button" class="lnk" data-st="email">Use a different email</button>${ls.get('fz_haspw')&&AS.why!=='reset'?'<button type="button" class="lnk" data-st="pw">Use my password</button>':''}</div><p class="fine">Can’t find it? Check spam or promotions. It can take a minute.</p>`;tickResend();return}
  }
  const p=MEP||{};
  const hasPw=!!(SESSION.user.user_metadata&&SESSION.user.user_metadata.has_pw);
  d.innerHTML=(!hasPw&&!ls.get('fz_nopw_'+SESSION.user.id)?`<div class="pwc"><h3>Add a password <small>optional</small></h3><p class="how">Your email is confirmed. Add a password so next time you can sign in without waiting for an email.</p><form id="newpwF"><input type="email" name="username" autocomplete="username" value="${esc(SESSION.user.email||'')}" hidden>${PWF('npw','new-password','Password <small>at least 8 characters</small>')}<div class="acts"><button class="go" type="submit">Save password</button><button type="button" id="noPw">Not now</button></div></form><p id="pwMsg" class="how" role="status"></p></div>`:'')+`<h2>${MEP?'Your profile':'Finish your profile'}</h2><p class="how">Signed in as ${esc(SESSION.user.email||'')}. Your handle, name, bio and linked usernames are public; your email is not.</p>
    <form id="profF" class="pf">
      <label>Handle<input id="pfH" required pattern="[a-z0-9_]{3,20}" maxlength="20" value="${esc(p.handle||'')}" placeholder="e.g. hesam" autocapitalize="off" spellcheck="false"><small>3–20 characters: a–z, 0–9 and _</small></label>
      <label>Display name<input id="pfN" maxlength="40" value="${esc(p.display_name||'')}"></label>
      <label>chess.com username<input id="pfC" maxlength="40" value="${esc(p.chesscom||'')}" autocapitalize="off" spellcheck="false"></label>
      <label>lichess username<input id="pfL" maxlength="40" value="${esc(p.lichess||'')}" autocapitalize="off" spellcheck="false"></label>
      <label>Bio<textarea id="pfB" maxlength="160" rows="2">${esc(p.bio||'')}</textarea></label>
      <div class="acts"><button class="go" type="submit">Save profile</button>${hasPw||ls.get('fz_nopw_'+SESSION.user.id)?`<button type="button" id="chPw">${hasPw?'Change password':'Add a password'}</button>`:''}${p.chesscom||p.lichess?'<button type="button" id="myGames">Open my games</button>':''}${ADMIN?'<a class="btn" href="admin.html">Ferzly statistics</a>':''}<button type="button" id="signOut">Sign out</button></div>
    </form><p id="acctMsg" class="how" role="status"></p>`;
}
$('acctBody').addEventListener('submit',async e=>{
  e.preventDefault();if(AS.busy)return;const msg=$('acctMsg');setMsg('');
  const remember=(pw)=>{ls.set('fz_haspw','1');try{if(window.PasswordCredential&&navigator.credentials)navigator.credentials.store(new PasswordCredential({id:AS.email||SESSION.user.email,password:pw,name:'Ferzly'}))}catch(_){}};
  const done=t=>{toast(t);if(MEP)closeAcct();else renderAcct()};
  if(e.target.id==='emailF'){const v=$('loginE').value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){setMsg('Enter a valid email address.',true);$('loginE').focus();return}
    AS.email=v;ls.set('fz_email',v);
    if(ls.get('fz_haspw')&&ls.get('fz_pwfor')===v){AS.step='pw';renderAcct();setTimeout(()=>$('loginP').focus(),50);return}
    await sendCode('login');setTimeout(()=>$('codeI')&&$('codeI').focus(),50);return}
  if(e.target.id==='pwF'){const pw=$('loginP').value;if(!pw){setMsg('Enter your password.',true);return}abusy(true,'Signing in…');
    const{error}=await SB.auth.signInWithPassword({email:AS.email,password:pw});abusy(false);
    if(error){setMsg(errTxt(error.message),true);$('loginP').select();return}TRK('signin',{props:{via:'password'}});remember(pw);ls.set('fz_pwfor',AS.email);done('Signed in');return}
  if(e.target.id==='codeF'){const c=$('codeI').value.replace(/\D/g,'');if(c.length<6){setMsg('Enter the 6-digit code from the email.',true);return}
    if(AS.why==='reset')AMODE='newpw';abusy(true,'Checking…');
    const{error}=await SB.auth.verifyOtp({email:AS.email,token:c,type:'email'});abusy(false);
    if(error){AMODE='';setMsg(errTxt(error.message),true);$('codeI').select();return}
    SESSION=(await SB.auth.getSession()).data.session||SESSION;AS.step='email';clearInterval(AS.tick);TRK(AS.why==='reset'?'signin':(SESSION&&SESSION.user&&Date.now()-Date.parse(SESSION.user.created_at)<600000?'signup':'signin'),{props:{via:'code'}});
    if(AS.why==='reset'){renderAcct();setTimeout(()=>$('npw')&&$('npw').focus(),50);return}
    await loadMe();done('Signed in');return}
  if(e.target.id==='newpwF'){const pw=$('npw').value,m=$('pwMsg')?'pwMsg':'acctMsg';if(pw.length<8){$(m).textContent='Use at least 8 characters.';return}$(m).textContent='Saving…';const{error}=await SB.auth.updateUser({password:pw,data:{has_pw:true}});
    if(error){$(m).textContent=errTxt(error.message);return}remember(pw);ls.set('fz_pwfor',(SESSION.user.email||'').toLowerCase());AMODE='';
    try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}
    SESSION=(await SB.auth.getSession()).data.session||SESSION;await loadMe();toast('Password saved');if(MEP)closeAcct();else renderAcct();return}
  if(e.target.id==='profF'){
    const h=$('pfH').value.trim().toLowerCase();if(!/^[a-z0-9_]{3,20}$/.test(h)){msg.textContent='Handle: 3–20 characters, a–z, 0–9 and _ only.';return}
    const row={id:SESSION.user.id,handle:h,display_name:$('pfN').value.trim()||null,chesscom:$('pfC').value.trim()||null,lichess:$('pfL').value.trim()||null,bio:$('pfB').value.trim()||null};
    msg.textContent='Saving…';const{error}=await SB.from('profiles').upsert(row);
    if(error){msg.textContent=/duplicate|unique/i.test(error.message)?'That handle is taken. Try another.':'Could not save: '+error.message;return}
    await loadMe();renderAcct();$('acctMsg').textContent='Saved.'}
});
$('acctBody').addEventListener('input',e=>{if(e.target.id==='codeI'){const v=e.target.value.replace(/\D/g,'');if(v!==e.target.value)e.target.value=v;if(v.length===6&&!AS.busy)$('codeF').requestSubmit()}});
$('acctBody').addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.st){AS.step=t.dataset.st;setMsg('');renderAcct();const f=$('acctBody').querySelector('input:not([hidden])');f&&f.focus();return}
  if(t.dataset.act==='code'){await sendCode('login');setTimeout(()=>$('codeI')&&$('codeI').focus(),50);return}
  if(t.dataset.act==='forgot'){await sendCode('reset');setTimeout(()=>$('codeI')&&$('codeI').focus(),50);return}
  if(t.dataset.act==='resend'){t.disabled=true;const ok=await sendCode(AS.why);if(ok)setMsg('New code sent. Use the newest email.');return}
  if(t.classList.contains('pwT')){const i=t.previousElementSibling,sh=i.type==='password';i.type=sh?'text':'password';t.textContent=sh?'Hide':'Show';t.setAttribute('aria-label',sh?'Hide password':'Show password');i.focus();return}
  if(t.id==='chPw'){AMODE='newpw';renderAcct();return}
  if(t.id==='noPw'){ls.set('fz_nopw_'+SESSION.user.id,'1');renderAcct();return}
  if(t.id==='signOut'){await SB.auth.signOut();SESSION=null;await loadMe();closeAcct();toast('Signed out')}
  if(t.id==='myGames'){closeAcct();openPlayer(MEP.chesscom?'cc':'li',MEP.chesscom||MEP.lichess)}
});
$('acctBtn').onclick=()=>{if(!SB)return;if(AMODE==='newpw'&&!SESSION)AMODE='';openAcct()};
$('acctDlg').addEventListener('click',e=>{if(e.target.id==='acctDlg'||e.target.id==='acctClose')closeAcct()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('acctDlg').hidden)closeAcct()});
function toast(t){let el=$('toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;el.className='on';clearTimeout(toast._t);toast._t=setTimeout(()=>el.className='',2600)}
function openPlayer(plat,u){if(!u)return;goHome();setPlat(plat);$('user').value=u;syncMe();findGames();$('inp').scrollIntoView({behavior:'smooth'})}

/* community: search users, follows, feed, favourite players */
let FOL=[],WATCH=[];
async function renderComm(){
  const c=$('commBody');if(!SB)return;
  if(!SESSION){c.innerHTML=`<div class="dc"><b>Follow your friends</b><p>Sign in to create a profile, link your chess.com account, follow other players and see their latest games.</p><button class="go" id="commIn">Sign in</button></div>`;return}
  if(!MEP){c.innerHTML=`<p class="how">Finish your profile to start following players.</p>`;return}
  const[{data:f},{data:w},{count:fc}]=await Promise.all([
    SB.from('follows').select('followee, profiles!follows_followee_fkey(id,handle,display_name,chesscom,lichess,bio)').eq('follower',MEP.id),
    SB.from('watched').select('*').eq('user_id',MEP.id).order('created_at',{ascending:false}),
    SB.from('follows').select('*',{count:'exact',head:true}).eq('followee',MEP.id)]);
  FOL=(f||[]).map(x=>x.profiles).filter(Boolean);WATCH=w||[];
  c.innerHTML=`<div class="me-card"><div class="avb">${esc((MEP.display_name||MEP.handle).slice(0,1).toUpperCase())}</div><div><b>${esc(MEP.display_name||MEP.handle)}</b> <small>@${esc(MEP.handle)}</small><br><small>${FOL.length} following · ${fc||0} follower${fc===1?'':'s'}</small></div><button class="mini" id="editP">Edit</button></div>
    <div class="srch"><input id="pq" type="search" placeholder="Find Ferzly players by handle…" autocomplete="off" aria-label="Find players"></div><div id="pres" class="plist"></div>
    <h3>Following</h3><div class="plist">${FOL.length?FOL.map(pRow).join(''):'<p class="how">You don’t follow anyone yet. Search above.</p>'}</div>
    <h3>Favourite players</h3><div class="chips">${WATCH.length?WATCH.map(x=>`<button class="chip" data-wp="${esc(x.platform)}" data-wu="${esc(x.username)}">${esc(x.username)} <small>${x.platform==='cc'?'chess.com':'lichess'}</small></button>`).join(''):'<p class="how" style="margin:0">Look up any player and tap ☆ to add them here.</p>'}</div>
    <h3>Latest games from people you follow</h3><div id="feed" class="plist"><p class="how">${FOL.some(x=>x.chesscom||x.lichess)?'Loading…':'Their games appear here once they link a chess account.'}</p></div>`;
  loadFeed();
}
const pRow=p=>{const f=FOL.some(x=>x.id===p.id),me=MEP&&p.id===MEP.id;return`<div class="prow"><div class="avb">${esc((p.display_name||p.handle).slice(0,1).toUpperCase())}</div><div class="pi"><b>${esc(p.display_name||p.handle)}</b> <small>@${esc(p.handle)}</small><br><small>${[p.chesscom&&'chess.com: '+esc(p.chesscom),p.lichess&&'lichess: '+esc(p.lichess)].filter(Boolean).join(' · ')||'No chess account linked'}</small></div>${p.chesscom||p.lichess?`<button class="mini" data-games="${esc(p.id)}">Games</button>`:''}${me?'':`<button class="mini${f?'':' go'}" data-fol="${esc(p.id)}">${f?'Following':'Follow'}</button>`}</div>`};
let PRES=[];
async function searchProfiles(q){
  if(!q||q.length<2){$('pres').innerHTML='';PRES=[];return}
  const{data}=await SB.from('profiles').select('id,handle,display_name,chesscom,lichess').or(`handle.ilike.%${q.replace(/[^a-z0-9_]/gi,'')}%,display_name.ilike.%${q.replace(/[%,()]/g,'')}%`).limit(8);
  PRES=data||[];$('pres').innerHTML=PRES.length?PRES.map(pRow).join(''):'<p class="how">No Ferzly players match.</p>';
}
async function loadFeed(){
  const el=$('feed');if(!el)return;const items=[];
  await Promise.all(FOL.slice(0,12).map(async p=>{try{
    if(p.chesscom){const a=await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(p.chesscom.toLowerCase())}/games/archives`);if(!a.ok)return;const ar=(await a.json()).archives||[];if(!ar.length)return;
      const r=await fetch(ar[ar.length-1]);if(!r.ok)return;const gs=((await r.json()).games||[]).filter(g=>g.rules==='chess').sort((x,y)=>y.end_time-x.end_time).slice(0,2);
      gs.forEach(g=>{const w=g.white.username.toLowerCase()===p.chesscom.toLowerCase(),me=w?g.white:g.black,op=w?g.black:g.white;items.push({p,t:g.end_time*1000,res:me.result==='win'?'won':DRAW.includes(me.result)?'drew':'lost',op:op.username,tc:g.time_class,pgn:g.pgn,u:p.chesscom})})}
    else if(p.lichess){const r=await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(p.lichess)}?max=2&pgnInJson=true&clocks=true&opening=true`,{headers:{Accept:'application/x-ndjson'}});if(!r.ok)return;
      (await r.text()).split('\n').filter(Boolean).map(l=>liMap(JSON.parse(l))).forEach(g=>{const w=g.white.username.toLowerCase()===p.lichess.toLowerCase(),me=w?g.white:g.black,op=w?g.black:g.white;items.push({p,t:g.end_time*1000,res:me.result==='win'?'won':DRAW.includes(me.result)?'drew':'lost',op:op.username,tc:g.time_class,pgn:g.pgn,u:p.lichess})})}
  }catch(e){}}));
  items.sort((a,b)=>b.t-a.t);FEED=items.slice(0,12);
  el.innerHTML=FEED.length?FEED.map((x,k)=>`<button class="gm" data-feed="${k}" style="--c:${x.res==='won'?'var(--go)':x.res==='lost'?'var(--acc)':'var(--mut)'}"><span><b>${esc(x.p.display_name||x.p.handle)}</b> ${x.res} vs ${esc(x.op)}</span><span class="res">Review</span><small>${esc(x.tc)} · ${ago(x.t)}</small></button>`).join(''):'<p class="how">No recent games from people you follow.</p>';
}
let FEED=[];
$('commBody').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='commIn'||b.id==='editP'){openAcct();return}
  if(b.dataset.fol){const id=b.dataset.fol,f=FOL.some(x=>x.id===id);b.disabled=true;
    const r=f?await SB.from('follows').delete().eq('follower',MEP.id).eq('followee',id):await SB.from('follows').insert({follower:MEP.id,followee:id});
    if(!r.error)await renderComm();else b.disabled=false;return}
  if(b.dataset.games){const p=[...FOL,...PRES].find(x=>x.id===b.dataset.games);if(p)openPlayer(p.chesscom?'cc':'li',p.chesscom||p.lichess);return}
  if(b.dataset.wu){openPlayer(b.dataset.wp,b.dataset.wu);return}
  if(b.dataset.feed!=null){const x=FEED[+b.dataset.feed];if(x)start(x.pgn,false,x.u)}
});
$('commBody').addEventListener('input',e=>{if(e.target.id==='pq'){clearTimeout(window._pq);window._pq=setTimeout(()=>searchProfiles(e.target.value.trim()),250)}});
function updStar(){const b=$('starBtn');if(!SB||!SESSION||!MEP||!UN){b.hidden=true;return}b.hidden=false;const on=WATCH.some(x=>x.platform===PLAT&&x.username.toLowerCase()===UN);b.textContent=on?'★ Favourite':'☆ Favourite';b.classList.toggle('on',on)}
$('starBtn').onclick=async()=>{if(!SB||!MEP||!UN)return;const name=ls.get('cr_user')||UN,on=WATCH.some(x=>x.platform===PLAT&&x.username.toLowerCase()===UN);
  if(on)await SB.from('watched').delete().eq('user_id',MEP.id).eq('platform',PLAT).ilike('username',UN);else await SB.from('watched').insert({user_id:MEP.id,platform:PLAT,username:name});
  await renderComm();updStar()};


/* ---------- statistics panel ---------- */
const TCC={bullet:'#338ced',blitz:'#e76624',rapid:'#00a888',daily:'#d28e05'},WDL={won:'#338ced',draw:'#56625c',lost:'#eb6263'};
const ST={per:'90',from:'',to:'',tc:'',col:'',rated:''};
const DAY=86400000,MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtD=t=>{const d=new Date(t);return`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`};
const isoDay=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function stRange(){
  const now=Date.now(),first=GAMES.length?Math.min(...GAMES.map(g=>g.end_time*1000)):now;
  let a,b=now;
  if(ST.per==='all')a=first;
  else if(ST.per==='ytd'){const d=new Date();a=new Date(d.getFullYear(),0,1).getTime()}
  else if(ST.per==='custom'){a=ST.from?new Date(ST.from+'T00:00:00').getTime():first;b=ST.to?new Date(ST.to+'T23:59:59').getTime():now}
  else a=now-(+ST.per)*DAY;
  return[Math.max(a,first-DAY),b];
}
function stGames(a,b){return GAMES.filter(g=>{const t=g.end_time*1000;if(t<a||t>b)return false;if(ST.tc&&g.time_class!==ST.tc)return false;if(ST.col&&(ST.col==='w')!==isW(g))return false;if(ST.rated&&!g.rated)return false;return true}).sort((x,y)=>x.end_time-y.end_time)}
function buckets(a,b){
  const span=b-a,unit=span<=45*DAY?'day':span<=200*DAY?'week':'month',out=[];
  const start=new Date(a);start.setHours(0,0,0,0);
  if(unit==='month')start.setDate(1);if(unit==='week'){const wd=(start.getDay()+6)%7;start.setDate(start.getDate()-wd)}
  for(let d=new Date(start);d.getTime()<=b;){const s=d.getTime();if(unit==='day')d.setDate(d.getDate()+1);else if(unit==='week')d.setDate(d.getDate()+7);else d.setMonth(d.getMonth()+1);
    const e=d.getTime(),ds=new Date(s);out.push({s,e,label:unit==='month'?`${MON[ds.getMonth()]} ${String(ds.getFullYear()).slice(2)}`:`${ds.getDate()} ${MON[ds.getMonth()]}`,games:[]})}
  return{unit,list:out};
}
const sc=a=>a.length?a.reduce((s,g)=>s+(gres(g)==='won'?1:gres(g)==='draw'?.5:0),0)/a.length*100:null;
const pctOf=(a,r)=>a.length?a.filter(g=>gres(g)===r).length/a.length*100:0;
async function renderStats(){
  if(!GAMES.length){$('stBody').innerHTML='<p class="how">Find a player’s games first.</p>';return}
  const u=whoU();$('stWho').textContent=ls.get('cr_user')||UN;
  document.querySelectorAll('#stF .seg button').forEach(b=>b.classList.toggle('on',b.dataset.v===ST[b.parentElement.dataset.k]));
  $('stCustom').hidden=ST.per!=='custom';
  const[a,b]=stRange(),gs=stGames(a,b),len=b-a,prev=ST.per==='all'?[]:stGames(a-len,a-1);
  const recs=new Map((await DB.all()).filter(r=>r.meta&&r.meta.user===UN).map(r=>[r.k,r.meta]));
  const metaOf=g=>recs.get(g._k||(g._k=keyOf(g)));
  $('stRangeL').textContent=`${fmtD(a)} – ${fmtD(b)} · ${gs.length} game${gs.length===1?'':'s'}${ARCH.length?' · older games not loaded':''}`;
  if(ARCH.length||LA){$('stLoad').hidden=false;$('stLoad').innerHTML=$('bgStat').innerHTML}else $('stLoad').hidden=true;
  if(!gs.length){$('stBody').innerHTML=`<p class="how">No games in this period with these filters.</p>`;return}
  const delta=(x,y,suf='',dp=0)=>y==null||x==null||!prev.length?'':`<em class="${x-y>=0?'up':'dn'}">${x-y>=0?'▲':'▼'} ${Math.abs(x-y).toFixed(dp)}${suf} vs previous period</em>`;
  // rating per time class
  const tcs=['bullet','blitz','rapid','daily'].filter(t=>gs.some(g=>g.time_class===t));
  const mainTc=ST.tc||tcs.slice().sort((x,y)=>gs.filter(g=>g.time_class===y).length-gs.filter(g=>g.time_class===x).length)[0];
  const rg=gs.filter(g=>g.time_class===mainTc),r0=rg.length?meIn(rg[0]).rating:null,r1=rg.length?meIn(rg[rg.length-1]).rating:null,peak=rg.length?Math.max(...rg.map(g=>meIn(g).rating)):null;
  let streak=0,cur=0;for(const g of gs){if(gres(g)==='won'){cur++;streak=Math.max(streak,cur)}else cur=0}
  const accs=gs.map(metaOf).filter(m=>m&&m.acc!=null),acc=accs.length?avg(accs.map(m=>m.acc)):null,grs=accs.map(m=>m.gr).filter(Boolean);
  const oppAvg=avg(gs.map(g=>oppOf(g).rating)),days=Math.max(1,Math.round(len/DAY));
  const S=sc(gs),SP=sc(prev);
  let h=`<div class="tiles st-t">
    <div class="tile"><b>${gs.length}</b><span>games ${delta(gs.length,prev.length?prev.length:null)}</span></div>
    <div class="tile"><b>${S.toFixed(0)}%</b><span>score ${delta(S,SP,' pts')}</span></div>
    <div class="tile"><b class="wdl"><i style="color:${WDL.won}">${pctOf(gs,'won').toFixed(0)}</i>/<i>${pctOf(gs,'draw').toFixed(0)}</i>/<i style="color:${WDL.lost}">${pctOf(gs,'lost').toFixed(0)}</i></b><span>% won / drawn / lost</span></div>
    <div class="tile"><b>${r1??'–'}</b><span>${esc(mainTc||'')} rating ${r0!=null&&r1!=null?`<em class="${r1-r0>=0?'up':'dn'}">${r1-r0>=0?'▲':'▼'} ${Math.abs(r1-r0)} this period</em>`:''}</span></div>
    <div class="tile"><b>${peak??'–'}</b><span>peak ${esc(mainTc||'')} rating</span></div>
    <div class="tile"><b>${Math.round(oppAvg)}</b><span>average opponent</span></div>
    <div class="tile"><b>${streak}</b><span>longest win streak</span></div>
    <div class="tile"><b>${(gs.length/days).toFixed(1)}</b><span>games per day</span></div>
    <div class="tile"><b>${acc!=null?acc.toFixed(1):'–'}</b><span>accuracy${accs.length?` (${accs.length} analyzed)`:' · analyze games to see'}</span></div>
    <div class="tile"><b>${grs.length?Math.round(avg(grs)):'–'}</b><span>average game rating</span></div>
  </div>`;
  const B=buckets(a,b);for(const g of gs){const t=g.end_time*1000;const k=B.list.find(x=>t>=x.s&&t<x.e);if(k)k.games.push(g)}
  const unitL={day:'daily',week:'weekly',month:'monthly'}[B.unit];
  h+=`<div class="card st-c"><h3>Rating, ${unitL}</h3><div class="lg">${tcs.map(t=>`<span><i style="background:${TCC[t]}"></i>${t}</span>`).join('')}</div><div class="cw" id="cRating"></div></div>
    <div class="card st-c"><h3>Games and results, ${unitL}</h3><div class="lg"><span><i style="background:${WDL.won}"></i>won</span><span><i style="background:${WDL.draw}"></i>drawn</span><span><i style="background:${WDL.lost}"></i>lost</span></div><div class="cw" id="cGames"></div></div>
    <div class="card st-c"><h3>Score, ${unitL}</h3><p class="how">Points per game: a win is 1, a draw ½. The dashed line is 50%.</p><div class="cw" id="cScore"></div></div>
    ${accs.length?`<div class="card st-c"><h3>Accuracy of analyzed games, ${unitL}</h3><div class="cw" id="cAcc"></div></div>`:''}`;
  // breakdowns
  const row=(label,arr,extra='')=>{const w=pctOf(arr,'won'),d=pctOf(arr,'draw');return`<div class="br"><span>${label} <small>${arr.length} game${arr.length===1?'':'s'} · ${sc(arr).toFixed(0)}% score${extra}</small></span>${bar([[w,WDL.won],[d,WDL.draw],[100-w-d,WDL.lost]])}</div>`};
  const by=(f)=>{const m=new Map();for(const g of gs){const k=f(g);if(k==null||k==='')continue;if(!m.has(k))m.set(k,[]);m.get(k).push(g)}return m};
  h+=`<div class="st-g">`;
  h+=`<div class="card"><h3>By time control</h3><div class="rows">${tcs.map(t=>row(`<i class="dotc" style="background:${TCC[t]}"></i>${t}`,gs.filter(g=>g.time_class===t))).join('')}</div></div>`;
  h+=`<div class="card"><h3>By colour</h3><div class="rows">${row('White',gs.filter(isW))}${row('Black',gs.filter(g=>!isW(g)))}</div></div>`;
  const bands=[['Much weaker (−200 or more)',d=>d<=-200],['Weaker (−50 to −200)',d=>d>-200&&d<-50],['Similar (±50)',d=>Math.abs(d)<=50],['Stronger (+50 to +200)',d=>d>50&&d<200],['Much stronger (+200 or more)',d=>d>=200]];
  h+=`<div class="card"><h3>Against opponent strength</h3><div class="rows">${bands.map(([l,f])=>{const arr=gs.filter(g=>f(oppOf(g).rating-meIn(g).rating));return arr.length?row(l,arr):''}).join('')}</div></div>`;
  const op=[...by(g=>famOf(g))].sort((x,y)=>y[1].length-x[1].length).slice(0,8);
  if(op.length)h+=`<div class="card"><h3>Openings</h3><div class="rows">${op.map(([k,arr])=>row(esc(k),arr)).join('')}</div></div>`;
  const ends=(r)=>{const arr=gs.filter(g=>gres(g)===r),m=by(g=>gres(g)===r?ENDS[endOf(g)]:null);return[...m].sort((x,y)=>y[1].length-x[1].length).map(([k,v])=>`<div class="br"><span>${esc(k)} <small>${v.length} · ${(v.length/arr.length*100).toFixed(0)}%</small></span>${bar([[v.length/arr.length*100,WDL[r]]])}</div>`).join('')};
  h+=`<div class="card"><h3>How ${esc(u.s)} win${u.v}</h3><div class="rows">${ends('won')||'<p class="how">No wins in this period.</p>'}</div><h3 style="margin-top:14px">How ${esc(u.s)} lose${u.v}</h3><div class="rows">${ends('lost')||'<p class="how">No losses in this period.</p>'}</div></div>`;
  // when you play best: weekday x time block heatmap (diverging around 50%)
  const blocks=['Night 0–6','Morning 6–12','Afternoon 12–18','Evening 18–24'],wds=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],cell=[...Array(7)].map(()=>[...Array(4)].map(()=>[]));
  for(const g of gs){const d=new Date(g.end_time*1000);cell[(d.getDay()+6)%7][Math.floor(d.getHours()/6)].push(g)}
  const heat=v=>{if(v==null)return'transparent';const t=Math.max(-1,Math.min(1,(v-50)/30));const mid=[86,98,92],hi=[51,140,237],lo=[235,98,99],c=t>=0?hi:lo,k=Math.abs(t);return`rgb(${Math.round(mid[0]+(c[0]-mid[0])*k)},${Math.round(mid[1]+(c[1]-mid[1])*k)},${Math.round(mid[2]+(c[2]-mid[2])*k)})`};
  h+=`<div class="card"><h3>When ${esc(u.s)} play${u.v} best</h3><p class="how">Score by day and time of day (your device’s time zone). Blue is above 50%, red below; empty cells have no games.</p>
    <div class="hm"><span></span>${blocks.map(x=>`<span class="hh">${x.split(' ')[0]}<br><small>${x.split(' ')[1]}</small></span>`).join('')}${wds.map((w,i)=>`<span class="hd">${w}</span>${cell[i].map(arr=>{const v=sc(arr);return`<span class="hc" style="background:${heat(v)}" title="${w}: ${arr.length} games${v!=null?', '+v.toFixed(0)+'% score':''}">${arr.length?`<b>${v.toFixed(0)}%</b><small>${arr.length}</small>`:''}</span>`}).join('')}`).join('')}</div></div>`;
  const opp=[...by(g=>oppOf(g).username)].sort((x,y)=>y[1].length-x[1].length).slice(0,6);
  h+=`<div class="card"><h3>Most played opponents</h3><div class="rows">${opp.map(([k,arr])=>row(esc(k),arr)).join('')}</div></div>`;
  h+=`</div>`;
  // table view
  h+=`<details class="card"><summary>Show the ${unitL} numbers as a table</summary><div class="scroll"><table class="stt"><thead><tr><th>Period</th><th>Games</th><th>Won</th><th>Drawn</th><th>Lost</th><th>Score</th>${tcs.map(t=>`<th>${t} rating</th>`).join('')}</tr></thead><tbody>${B.list.filter(x=>x.games.length).map(x=>`<tr><td>${x.label}</td><td>${x.games.length}</td><td>${x.games.filter(g=>gres(g)==='won').length}</td><td>${x.games.filter(g=>gres(g)==='draw').length}</td><td>${x.games.filter(g=>gres(g)==='lost').length}</td><td>${sc(x.games).toFixed(0)}%</td>${tcs.map(t=>{const r=x.games.filter(g=>g.time_class===t);return`<td>${r.length?meIn(r[r.length-1]).rating:''}</td>`}).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  $('stBody').innerHTML=h;
  STD={B,tcs,metaOf};drawStats();
}
let STD=null;
/* charts: SVG at container width, one y-axis each, crosshair + tooltip */
function chartBox(id,H){const el=$(id);if(!el)return null;const W=Math.max(260,el.clientWidth);return{el,W,H,pl:42,pr:12,pt:10,pb:26}}
function axis(c,min,max,ticks,fmtY,labels){
  const{W,H,pl,pr,pt,pb}=c,iw=W-pl-pr,ih=H-pt-pb,y=v=>pt+ih-(v-min)/(max-min||1)*ih;let s='';
  for(let k=0;k<=ticks;k++){const v=min+(max-min)*k/ticks,yy=y(v);s+=`<line x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" stroke="#22332b"/><text x="${pl-6}" y="${yy+4}" text-anchor="end" class="ax">${fmtY(v)}</text>`}
  const n=labels.length,step=Math.max(1,Math.ceil(n/Math.floor(iw/64)));
  labels.forEach((l,i)=>{if(i%step)return;const x=pl+(n===1?iw/2:(i+.5)*iw/n);s+=`<text x="${x}" y="${H-8}" text-anchor="middle" class="ax">${l}</text>`});
  return{s,y,iw,ih,x:i=>pl+(n===1?iw/2:(i+.5)*iw/n)};
}
function hover(c,n,tip){
  const svg=c.el.querySelector('svg'),tt=c.el.querySelector('.tt'),cross=c.el.querySelector('.xh');
  const at=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*(c.W/r.width),i=Math.max(0,Math.min(n-1,Math.floor((x-c.pl)/((c.W-c.pl-c.pr)/n))));return i};
  const show=e=>{const i=at(e),html=tip(i);if(!html){tt.hidden=true;cross.setAttribute('opacity',0);return}const cx=c.pl+(i+.5)*(c.W-c.pl-c.pr)/n;cross.setAttribute('x1',cx);cross.setAttribute('x2',cx);cross.setAttribute('opacity',1);
    tt.innerHTML=html;tt.hidden=false;const r=svg.getBoundingClientRect(),px=cx*r.width/c.W;tt.style.left=Math.min(Math.max(0,px-tt.offsetWidth/2),r.width-tt.offsetWidth)+'px'};
  svg.addEventListener('pointermove',show);svg.addEventListener('pointerdown',show);svg.addEventListener('pointerleave',()=>{tt.hidden=true;cross.setAttribute('opacity',0)});
}
const frame=(c,inner)=>`<svg viewBox="0 0 ${c.W} ${c.H}" width="100%" height="${c.H}" role="img">${inner}<line class="xh" y1="${c.pt}" y2="${c.H-c.pb}" stroke="#97a89f" stroke-dasharray="3 3" opacity="0"/></svg><div class="tt" hidden></div>`;
function lineChart(id,series,labels,fmtY,opts={}){
  const c=chartBox(id,opts.h||200);if(!c)return;const vals=series.flatMap(s=>s.v.filter(v=>v!=null));if(!vals.length){c.el.innerHTML='<p class="how">No data in this period.</p>';return}
  let mn=opts.min??Math.min(...vals),mx=opts.max??Math.max(...vals);if(opts.min==null){const raw=((mx-mn)||40)*1.2/4,p10=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(k=>k*p10).find(k=>k>=raw);mn=Math.floor((mn-st*.3)/st)*st;mx=mn+st*Math.ceil((mx+st*.3-mn)/st)}
  const A=axis(c,mn,mx,4,fmtY,labels);let g=A.s;
  if(opts.ref!=null)g+=`<line x1="${c.pl}" x2="${c.W-c.pr}" y1="${A.y(opts.ref)}" y2="${A.y(opts.ref)}" stroke="#97a89f" stroke-dasharray="4 4"/>`;
  for(const s of series){let d='',pts='';s.v.forEach((v,i)=>{if(v==null)return;const x=A.x(i),y=A.y(v);d+=(d&&s.v[i-1]!=null?'L':'M')+x.toFixed(1)+','+y.toFixed(1);pts+=`<circle cx="${x}" cy="${y}" r="${s.v.length>40?0:4}" fill="${s.c}" stroke="#121d19" stroke-width="2"/>`});
    g+=`<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${pts}`}
  c.el.innerHTML=frame(c,g);hover(c,labels.length,i=>{const rows=series.filter(s=>s.v[i]!=null).map(s=>`<div><i style="background:${s.c}"></i>${esc(s.n)}: <b>${fmtY(s.v[i])}</b></div>`);return rows.length?`<b>${labels[i]}</b>${rows.join('')}${opts.extra?opts.extra(i):''}`:''});
}
function drawStats(){
  if(!STD||$('stats').hidden)return;const{B,tcs,metaOf}=STD,L=B.list.map(x=>x.label);
  lineChart('cRating',tcs.map(t=>({n:t,c:TCC[t],v:B.list.map(x=>{const r=x.games.filter(g=>g.time_class===t);return r.length?meIn(r[r.length-1]).rating:null})})),L,v=>Math.round(v));
  // stacked W/D/L bars
  const c=chartBox('cGames',200);if(c){const mx=Math.max(1,...B.list.map(x=>x.games.length)),A=axis(c,0,Math.ceil(mx*1.1),4,v=>Math.round(v),L);let g=A.s;const bw=Math.max(2,Math.min(28,A.iw/B.list.length-4));
    B.list.forEach((x,i)=>{let y0=A.y(0);for(const r of['won','draw','lost']){const n=x.games.filter(q=>gres(q)===r).length;if(!n)continue;const y1=A.y(x.games.filter(q=>['won','draw','lost'].indexOf(gres(q))<=['won','draw','lost'].indexOf(r)).length);g+=`<rect x="${A.x(i)-bw/2}" y="${y1}" width="${bw}" height="${Math.max(0,y0-y1-1.5)}" rx="${r==='lost'||y1===A.y(x.games.length)?Math.min(4,bw/3):0}" fill="${WDL[r]}"/>`;y0=y1}});
    c.el.innerHTML=frame(c,g);hover(c,L.length,i=>{const x=B.list[i];return x.games.length?`<b>${L[i]}</b><div>${x.games.length} games</div><div><i style="background:${WDL.won}"></i>won ${x.games.filter(q=>gres(q)==='won').length}</div><div><i style="background:${WDL.draw}"></i>drawn ${x.games.filter(q=>gres(q)==='draw').length}</div><div><i style="background:${WDL.lost}"></i>lost ${x.games.filter(q=>gres(q)==='lost').length}</div>`:`<b>${L[i]}</b><div>No games</div>`})}
  lineChart('cScore',[{n:'Score',c:'#338ced',v:B.list.map(x=>x.games.length?sc(x.games):null)}],L,v=>Math.round(v)+'%',{min:0,max:100,ref:50,extra:i=>`<div>${B.list[i].games.length} games</div>`});
  if($('cAcc'))lineChart('cAcc',[{n:'Accuracy',c:'#00a888',v:B.list.map(x=>{const m=x.games.map(metaOf).filter(q=>q&&q.acc!=null);return m.length?avg(m.map(q=>q.acc)):null})}],L,v=>v.toFixed(0),{extra:i=>{const m=B.list[i].games.map(metaOf).filter(q=>q&&q.acc!=null);return`<div>${m.length} analyzed</div>`}});
}
function openStats(){showScreen('stats');renderStats();TRK('stats_open')}
$('stLoad').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;if(b.dataset.h==='all')loadAll(false);else if(LA)LA.dead=true});
$('stF').addEventListener('click',e=>{const b=e.target.closest('.seg button');if(!b)return;ST[b.parentElement.dataset.k]=b.dataset.v;renderStats()});
$('stFrom').onchange=$('stTo').onchange=()=>{ST.from=$('stFrom').value;ST.to=$('stTo').value;renderStats()};
{const ro2=new ResizeObserver(()=>{clearTimeout(window._stR);window._stR=setTimeout(drawStats,120)});ro2.observe($('stBody'))}

/* ---------- wiring ---------- */
$('user').value=ls.get('cr_user')||'';
$('depth').value=ls.get('cr_depth')||'s';
$('isMe').checked=!!$('user').value&&$('user').value.toLowerCase()===ME;
$('pgn').value=ls.get('cr_pgn')||'';
$('stars').innerHTML=STARS.map(([n,u])=>`<button class="chip" data-u="${esc(u)}">${esc(n)}</button>`).join('');
$('stars').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('user').value=b.dataset.u;STARV=true;syncMe();STARV=false;findGames()};
$('findBtn').onclick=findGames;
const syncMe=()=>{const v=$('user').value.trim().toLowerCase();$('isMe').checked=!!v&&(v===ME||(!ME&&!STARV))};let STARV=false;
$('user').addEventListener('input',syncMe);
$('isMe').onchange=()=>{const v=$('user').value.trim().toLowerCase();if($('isMe').checked&&v)ME=v;else if(v===ME)ME='';ls.set('cr_me',ME);
  if(G){G.ex=[];summary();moveCard()}if(GAMES.length){renderGames();renderIns()}};
$('user').addEventListener('keydown',e=>{if(e.key==='Enter')findGames()});
$('moreBtn').onclick=loadMore;
$('oppQ').addEventListener('input',suggest);
$('oppQ').addEventListener('focus',()=>{if($('oppQ').value.trim())suggest()});
$('oppQ').addEventListener('blur',()=>setTimeout(hideSug,150));
$('oppQ').addEventListener('keydown',e=>{
  if($('sugg').hidden||!SG.length){if(e.key==='Escape'){$('oppQ').value='';suggest()}return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();SGi=(SGi+(e.key==='ArrowDown'?1:-1)+SG.length)%SG.length;[...$('sugg').children].forEach((li,j)=>li.classList.toggle('on',j===SGi))}
  else if(e.key==='Enter'){e.preventDefault();pickSug(SG[Math.max(0,SGi)][0])}else if(e.key==='Escape')hideSug()});
$('sugg').addEventListener('mousedown',e=>{const li=e.target.closest('li[data-u]');if(li){e.preventDefault();pickSug(li.dataset.u)}});
document.querySelectorAll('.seg[data-f]').forEach(sg=>sg.onclick=e=>{const b=e.target.closest('button');if(!b)return;F[sg.dataset.f]=b.dataset.v;SHOW=40;renderGames()});
[['fOpen','open'],['fEnd','end'],['fRated','rated'],['fElo','elo'],['fAn','an'],['fSort','sort']].forEach(([id,k])=>$(id).onchange=()=>{F[k]=$(id).value;SHOW=40;renderGames()});
$('fClear').onclick=()=>{Object.assign(F,{q:'',exact:'',tc:'',res:'',col:'',open:'',end:'',rated:'',elo:'',an:'',sort:'new'});$('oppQ').value='';['fOpen','fEnd','fRated','fElo','fAn'].forEach(id=>$(id).value='');$('fSort').value='new';SHOW=40;renderGames()};
$('showMore').onclick=()=>{SHOW+=40;renderGames()};
$('allBtn').onclick=()=>loadAll(false);
$('allToggle').onclick=()=>{ALLV=!ALLV;SHOW=40;renderGames();if(ALLV)$('gHead').scrollIntoView({behavior:'smooth',block:'start'})};
$('dash').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(a==='last'){const g=GAMES[0];$('pgn').value=g.pgn;start(g.pgn)}
  else if(a==='pz')startPuzzles();
  else if(a==='batch'){$('ins').scrollIntoView({behavior:'smooth'});if(!BT)batch()}
  else if(a==='ins')$('ins').scrollIntoView({behavior:'smooth'});
  else if(a==='stats')openStats()};
{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.2});document.querySelectorAll('.fc').forEach(el=>io.observe(el))}
$('games').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=GAMES[+b.dataset.g];$('pgn').value=g.pgn;start(g.pgn)};
$('goBtn').onclick=()=>start($('pgn').value,false,$('user').value.trim());
$('sampleBtn').onclick=()=>start(SAMPLE,true,'Morphy');
$('newBtn').onclick=()=>{goHome();homeY=0;requestAnimationFrame(()=>scrollTo(0,0))};
$('backBtn').onclick=()=>goHome();
$('logo').onclick=e=>{e.preventDefault();goHome()};
$('stopBtn').onclick=()=>{TOK.dead=true;stopEngine();$('ptxt').textContent='Stopped. Results so far are shown.';$('stopBtn').disabled=true;if(G){G.done=true;show()}};
$('b0').onclick=()=>{if(R)return;if(V){V.k=0;drawBoard();moveCard()}else go(0)};$('bp').onclick=()=>step(-1);$('bn').onclick=()=>step(1);
$('be').onclick=()=>{if(R)return;if(V){V.k=V.fens.length;drawBoard();moveCard()}else go(G?G.mv.length:0)};
$('ml').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)};
$('km').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)};
$('clk').onclick=e=>{const b=e.target.closest('i[data-i]');if(b)go(+b.dataset.i)};
$('gr').onclick=e=>{if(!G)return;const r=$('gr').getBoundingClientRect();go(Math.round((e.clientX-r.left)/r.width*(G.fens.length-1)))};
$('opn').onclick=e=>{if(e.target.id==='reBtn'&&G){G.ev=[];G.bm=[];G.cl=[];G.loss=[];G.ex=[];G.done=false;G.cached=null;summary();show();analyze()}};
$('coachBtn').onclick=coach;
$('setBtn').onclick=()=>{$('setDlg').hidden=false};
$('langs').innerHTML=Object.entries(FZ_LANGS).map(([k,v])=>`<button data-lang="${k}" translate="no" class="${k===FZ_LANG?'on':''}" lang="${k}">${v}</button>`).join('');$('langCur').textContent=FZ_LANGS[FZ_LANG];
$('langFoot').onclick=()=>{$('setDlg').hidden=false;applySet&&0};
$('setDlg').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.lang){if(b.dataset.lang!==FZ_LANG){TRK('lang',{props:{from:FZ_LANG,to:b.dataset.lang}});setTimeout(()=>setLang(b.dataset.lang),150)}return}if(e.target.id==='setDlg'||e.target.id==='setClose'){$('setDlg').hidden=true;return}if(!b)return;if(b.dataset.board)SET.board=b.dataset.board;if(b.dataset.pieces)SET.pieces=b.dataset.pieces;saveSet();if(G||R)drawBoard()};
$('sndT').onchange=()=>{SET.snd=$('sndT').checked;saveSet();if(SET.snd)snd('move')};
$('shBtn').onclick=e=>{e.stopPropagation();$('shMenu').hidden=!$('shMenu').hidden;$('shMsg').textContent=''};
$('shMenu').onclick=e=>{const b=e.target.closest('button');if(b)doShare(b.dataset.s)};
document.addEventListener('click',e=>{if(!$('shMenu').hidden&&!e.target.closest('#shMenu,#shBtn'))$('shMenu').hidden=true});
$('plat').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.p===PLAT)return;setPlat(b.dataset.p);$('user').value='';$('isMe').checked=false;GAMES=[];ARCH=[];UN='';renderGames();$('dash').hidden=true;$('ins').hidden=true;$('gstat').textContent=''};
$('pgn').addEventListener('paste',e=>{const t=(e.clipboardData||window.clipboardData)?.getData('text')||'';if(parseLink(t)&&!/\d\.\s*[a-hNBRQKO]/.test(t)){e.preventDefault();$('pgn').value=t;openLink(t,ls.get('cr_user')||'')}});
function flipBoard(){
  if($('rev').hidden)return;flip=!flip;sqFlip=null;SEL=null;
  if(G&&!PZ)players();else{const t=$('plTop').innerHTML;$('plTop').innerHTML=$('plBot').innerHTML;$('plBot').innerHTML=t}
  drawBoard();const b=$('fl');b.classList.remove('spin');b.offsetWidth;b.classList.add('spin');
}
$('fl').onclick=flipBoard;
$('batchBtn').onclick=batch;
$('insBody').onclick=e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.wk)startPuzzles(t.dataset.wk,15);if(t.id==='planBtn')planStart();if(t.id==='pzBtn')startPuzzles();if(t.id==='stOpen')openStats()};
document.addEventListener('keydown',e=>{if($('rev').hidden||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowLeft'){step(-1);e.preventDefault()}if(e.key==='ArrowRight'){step(1);e.preventDefault()}if(e.key==='f'||e.key==='F')flipBoard();});
const ro=new ResizeObserver(()=>{if(G&&!$('rev').hidden)graph()});ro.observe($('gr'));
if(window.claude&&claude.use)claude.use('sample').then(s=>{sample=s;if(G&&!R&&!V){moveCard();if(G.done)$('coachCard').hidden=false}}).catch(()=>{});
applySet();setPlat(PLAT);acctInit();
if(location.hostname==='localhost')window.__fz={R:()=>R,G:()=>G,ex:i=>explainMove(G,i)};
{const q=new URLSearchParams(location.search),g=q.get('g'),pk=q.get('p'),m=q.get('m');
 if(g||pk){try{history.replaceState(null,'',location.pathname)}catch(e){}
   if(g)setTimeout(()=>openLink(g,q.get('u')||'',m),0);else unpackPgn(pk).then(t=>start(t,true,'',m)).catch(()=>{$('err').textContent='That shared link looks broken.'})}
 else if(UN&&location.protocol==='https:'&&!/claude/.test(location.hostname))setTimeout(findGames,0);else renderIns()}

/* ---------- install (PWA) ---------- */
let deferred=null;
if('serviceWorker' in navigator&&/github\.io$|^localhost$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('instBtn').hidden=false});
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(!standalone&&/iphone|ipad/i.test(navigator.userAgent)&&/github\.io$/.test(location.hostname))$('iosTip').hidden=false;
$('instBtn').onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('instBtn').hidden=true};
}
