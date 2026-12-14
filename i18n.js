/* Ferzly translations: English is the source; other languages translate rendered text.
   Dictionary format (window.FZ_DICT): { lang: { x: {english: translation}, p: [[regexSource, template], ...] } }
   In templates, $1..$9 insert the regex captures, each translated again if possible. */
(()=>{
  const LANGS={en:'English',nl:'Nederlands',tr:'Türkçe',fa:'فارسی'};
  let L='en';
  try{L=localStorage.getItem('fz_lang')||'';if(!L){const n=(navigator.language||'en').slice(0,2).toLowerCase();L=LANGS[n]?n:'en'}}catch(e){L='en'}
  if(!LANGS[L])L='en';
  const root=document.documentElement;root.lang=L;if(L==='fa')root.dir='rtl';
  window.FZ_LANG=L;window.FZ_LANGS=LANGS;
  window.setLang=l=>{try{localStorage.setItem('fz_lang',l)}catch(e){}location.reload()};
  const MISS=window.__miss=new Set();
  let D=null;
  const compile=()=>{const d=(window.FZ_DICT||{})[L];if(!d)return null;
    const x=d.x||{};VAL=new Set(Object.values(x));return{x,p:(d.p||[]).map(([r,t])=>[new RegExp('^'+r+'$'),t])}};let VAL=new Set();
  const norm=s=>s.replace(/\s+/g,' ').trim();
  function tr(s,depth=0){
    if(!D||!s)return null;
    if(Object.prototype.hasOwnProperty.call(D.x,s))return D.x[s];
    if(depth>4)return null;
    for(const[re,t]of D.p){const m=re.exec(s);if(m)return t.replace(/([$%])(\d)/g,(_,c,k)=>{const g=m[+k]||'';if(c==='%'){const f=D.x['~'+g];if(f!=null)return f}const r=tr(g,depth+1);return r!=null?r:g})}
    return null;
  }
  window.T=s=>{const r=tr(norm(String(s)));return r!=null?r:s};
  const SKIP='script,style,textarea,[translate="no"],.notr,#ml,#pcl,#sqs,code,pre';
  const OUT=new WeakMap();
  function txText(n){
    const p=n.parentElement;if(!p||p.closest(SKIP))return;
    const cur=n.data;if(OUT.get(n)===cur)return;
    const core=norm(cur);if(!core||!/\p{L}{2}/u.test(core))return;
    const r=tr(core);
    if(r==null){if(L!=='en'&&!VAL.has(core))MISS.add(core);return}
    const lead=/^\s/.test(cur)?' ':'',trail=/\s$/.test(cur)?' ':'';
    const out=lead+r+trail;OUT.set(n,out);if(cur!==out)n.data=out;
  }
  const ATTRS=['placeholder','aria-label','title'];
  function txAttrs(el){
    if(el.closest(SKIP))return;
    for(const a of ATTRS){const v=el.getAttribute(a);if(!v||el['_fz_'+a]===v)continue;const r=tr(norm(v));
      if(r==null){if(L!=='en'&&/\p{L}{2}/u.test(v))MISS.add(v);continue}el['_fz_'+a]=r;el.setAttribute(a,r)}
  }
  function walk(node){
    if(node.nodeType===3){txText(node);return}
    if(node.nodeType!==1)return;
    if(node.matches&&node.matches(SKIP))return;
    txAttrs(node);
    const w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:n=>n.nodeType===1&&n.matches(SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    let n;while((n=w.nextNode())){if(n.nodeType===3)txText(n);else txAttrs(n)}
  }
  function start(){
    D=compile();if(L==='en'&&!window.__fzlog)return;
    if(L==='en'){D={x:{},p:[]}}
    walk(document.body);document.title=window.T(document.title);
    new MutationObserver(ms=>{for(const m of ms){
      if(m.type==='characterData')txText(m.target);
      else if(m.type==='attributes')txAttrs(m.target);
      else m.addedNodes.forEach(walk)}}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  }
  window.FZ_i18n_start=start;
})();
