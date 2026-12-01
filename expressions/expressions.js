(()=>{'use strict';
const dictionary={en:{collection:'Collection',language:'Language',category:'Category',all:'All',thoughts:'Thoughts & Reflections',poetry:'Poetry',emptyTitle:'A space for expression.',emptyText:'My thoughts, reflections and poetry will appear here as I share them.',noMatch:'No expressions match these filters.',noMatchText:'Choose another language or category, or clear the filters.',reset:'Clear filters',like:'Like',unlike:'Unlike',likeFailed:'Like unavailable. Please retry.',copy:'Copy',copied:'Copied',copyFailed:'Copy unavailable. Select the original text to copy it manually.',footer:'Personal writing and reflections.',contact:'Connect',count:n=>n+' '+(n===1?'expression':'expressions')},ne:{collection:'सङ्ग्रह',language:'भाषा',category:'विधा',all:'सबै',thoughts:'विचार तथा अनुभूति',poetry:'कविता',emptyTitle:'अभिव्यक्तिका लागि एउटा ठाउँ।',emptyText:'मनमा आएका विचार, अनुभूति र कविताहरू यहाँ क्रमशः साझा गर्नेछु।',noMatch:'यी छनोटमा कुनै अभिव्यक्ति भेटिएन।',noMatchText:'अर्को भाषा वा विधा छान्नुहोस्, वा छनोट हटाउनुहोस्।',reset:'छनोट हटाउनुहोस्',like:'मन पर्‍यो',unlike:'लाइक हटाउनुहोस्',likeFailed:'लाइक गर्न सकिएन। फेरि प्रयास गर्नुहोस्।',copy:'प्रतिलिपि',copied:'प्रतिलिपि भयो',copyFailed:'प्रतिलिपि गर्न सकिएन। मूल पाठ छानेर प्रतिलिपि गर्नुहोस्।',footer:'व्यक्तिगत लेखन तथा अनुभूति।',contact:'सम्पर्क',count:n=>new Intl.NumberFormat('ne-NP').format(n)+' अभिव्यक्ति'}};
const languages={ne:'नेपाली',hi:'हिन्दी',mai:'मैथिली',en:'English'};
const nav=document.querySelector('.desktop-nav'),list=document.getElementById('expression-list'),empty=document.getElementById('expression-empty'),count=document.getElementById('expression-count'),reset=document.getElementById('expression-reset'),status=document.getElementById('expression-copy-status');
const raw=Array.isArray(window.DK_EXPRESSIONS)?window.DK_EXPRESSIONS:[],seen=new Set(),entries=raw.filter(e=>{if(!e||typeof e.id!=='string'||!/^[a-z0-9-]+$/.test(e.id)||seen.has(e.id)||!Object.hasOwn(languages,e.language)||!['thoughts','poetry'].includes(e.category)||typeof e.text!=='string'||!e.text.trim())return false;seen.add(e.id);return true});
let language='all',category='all',ui='en';
const node=(tag,cls,value)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(value!==undefined)el.textContent=value;return el};
// One shared state per page: serializing writes also avoids first-reader cookie races.
const likes=new Map(),likeCounts=new Map();let likesReady=false,likesPending=false,likesLoad=null,likeError=null;
const likeKey=id=>'/expressions/'+id;
function likeCountText(id){
  if(!likesReady&&!likeCounts.has(likeKey(id)))return '— likes';
  const n=likeCounts.get(likeKey(id))||0;
  return n+' likes';
}
function updateLikeButtons(){
  const t=dictionary[ui];
  list.querySelectorAll('.expression-like').forEach(button=>{
    const active=likes.get(likeKey(button.dataset.expressionId))===true;
    button.setAttribute('aria-pressed',String(active));
    button.setAttribute('aria-label',active?t.unlike:t.like);
    button.title=button.dataset.expressionId===likeError?t.likeFailed:active?t.unlike:t.like;
    button.disabled=likesPending;
    button.querySelector('.expression-like-label').textContent=active?'Liked':'Like';
    button.parentElement.querySelector('.expression-like-count').textContent=likeCountText(button.dataset.expressionId);
  });
}
async function loadLikes(){
  if(likesReady)return;
  if(!likesLoad)likesLoad=(async()=>{
    const response=await fetch('/api/expression-likes',{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)throw Error('Likes unavailable');
    const data=await response.json();
    if(!data.entries||typeof data.entries!=='object')throw Error('Invalid likes response');
    likes.clear();likeCounts.clear();
    for(const [key,value] of Object.entries(data.entries)){
      likes.set(key,value.liked===true);
      likeCounts.set(key,Math.max(0,Number(value.likes)||0));
    }
    likesReady=true;
    updateLikeButtons();
  })().finally(()=>{likesLoad=null});
  return likesLoad;
}
async function toggleLike(id){
  if(likesPending)return;
  likeError=null;likesPending=true;updateLikeButtons();
  try{
    await loadLikes();
    const key=likeKey(id),action=likes.get(key)?'unlike':'like';
    const response=await fetch('/api/expression-likes',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({post:key,action})});
    if(!response.ok)throw Error('Like unavailable');
    const data=await response.json();
    if(typeof data.liked!=='boolean')throw Error('Invalid like response');
    likes.set(key,data.liked);
    likeCounts.set(key,Math.max(0,Number(data.likes)||0));
    status.textContent=data.liked?dictionary[ui].like:dictionary[ui].unlike;
  }catch(_){
    likesReady=false;
    status.textContent=dictionary[ui].likeFailed;
    likeError=id;
  }finally{likesPending=false;updateLikeButtons();}
}
function likeButton(entry,t){
  const button=node('button','expression-like');button.type='button';button.dataset.expressionId=entry.id;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d','M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z');
  svg.append(path);button.append(svg);
  const active=likes.get(likeKey(entry.id))===true;
  button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',active?t.unlike:t.like);button.title=entry.id===likeError?t.likeFailed:active?t.unlike:t.like;button.disabled=likesPending;
  const label=node('span','expression-like-label',active?'Liked':'Like');label.lang='en';button.append(label);
  button.addEventListener('click',()=>toggleLike(entry.id));
  const group=node('div','expression-likes');
  const total=node('span','expression-like-count',likeCountText(entry.id));total.lang='en';total.setAttribute('aria-live','polite');
  group.append(button,total);
  return group;
}
function card(entry,t){const article=node('article','expression-card');article.id='expression-'+entry.id;const head=node('header','expression-card-head');const meta=node('span','',languages[entry.language]+' · '+t[entry.category]);if(typeof entry.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(entry.date)){const date=node('time','',entry.date);date.dateTime=entry.date;meta.append(document.createTextNode(' · '),date)}const brand=node('span','expression-brand','DK.');brand.setAttribute('aria-hidden','true');head.append(meta,brand);article.append(head);const quote=node('div','expression-quote','“');quote.setAttribute('aria-hidden','true');article.append(quote);if(typeof entry.title==='string'&&entry.title.trim()){const title=node('h3','',entry.title);title.lang=entry.language;article.append(title)}const body=node('p','expression-text',entry.text);body.lang=entry.language;article.append(body);const foot=node('footer','expression-card-foot');foot.append(likeButton(entry,t));const copy=node('button','expression-copy',t.copy);copy.type='button';copy.addEventListener('click',async()=>{try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(entry.text);copy.textContent=t.copied;status.textContent=t.copied;setTimeout(()=>{if(copy.isConnected)copy.textContent=dictionary[ui].copy},1600)}catch(_){status.textContent=t.copyFailed;const selection=window.getSelection();if(selection){const range=document.createRange();range.selectNodeContents(body);selection.removeAllRanges();selection.addRange(range)}copy.textContent=t.copyFailed}});foot.append(copy);article.append(foot);return article}
function render(){ui=nav.getAttribute('lang')==='ne'?'ne':'en';document.documentElement.lang=ui;const t=dictionary[ui];document.querySelectorAll('[data-ex-label]').forEach(el=>{const key=el.dataset.exLabel;if(typeof t[key]==='string')el.textContent=t[key]});document.querySelectorAll('[data-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===language)));document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));const filtered=entries.filter(e=>(language==='all'||e.language===language)&&(category==='all'||e.category===category));count.textContent=t.count(filtered.length);list.replaceChildren(...filtered.map(e=>card(e,t)));empty.hidden=filtered.length>0;reset.hidden=language==='all'&&category==='all';if(!filtered.length&&entries.length){empty.querySelector('h2').textContent=t.noMatch;empty.querySelector('p').textContent=t.noMatchText}}
document.querySelectorAll('[data-language]').forEach(b=>b.addEventListener('click',()=>{language=b.dataset.language;render()}));document.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;render()}));reset.addEventListener('click',()=>{language=category='all';render();document.querySelector('[data-language="all"]').focus()});
new MutationObserver(render).observe(nav,{attributes:true,attributeFilter:['lang']});document.getElementById('year').textContent=new Date().getFullYear();render();if(entries.length)loadLikes().catch(()=>{status.textContent=dictionary[ui].likeFailed});
})();