const app=document.getElementById('app');
const key='dk-survey-draft-v1-complete';
let schema, answers={}, current=null, mode='welcome', persist=false, consent=false, adult=false;
let live=null, submissionId=null, pending=false, submitted=false, widget=null, widgetGeneration=0;
let turnstilePromise;
function loadVerification(){if(window.turnstile)return Promise.resolve(window.turnstile);if(!turnstilePromise)turnstilePromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=()=>window.turnstile?resolve(window.turnstile):reject(Error('verification'));script.onerror=()=>{script.remove();reject(Error('verification'))};document.head.append(script)}).catch(e=>{turnstilePromise=null;throw e});return turnstilePromise}

const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
function add(tag,text,cls,parent=app){const e=el(tag,text,cls);parent.append(e);return e}
function btn(text,fn,parent=app,secondary=false){const b=add('button',text,secondary?'secondary':'',parent);b.type='button';b.addEventListener('click',fn);return b}
function options(q){return (q.options||[]).filter(o=>(!q.optionsFrom||(Array.isArray(answers[q.optionsFrom])&&answers[q.optionsFrom].includes(o.id)))&&(!q.excludeFrom||answers[q.excludeFrom]!==o.id))}
function visible(q){return (!q.whenPriority||[answers.C02,answers.C03].includes(q.whenPriority))&&(!q.whenAnswered||Boolean(answers[q.whenAnswered]))&&(!q.optionsFrom||options(q).length>0)}
function clean(){for(const q of schema.questions){if(!visible(q)){delete answers[q.id];continue}const v=answers[q.id];if(q.type==='single'&&!options(q).some(o=>o.id===v))delete answers[q.id];if(q.type==='multi'&&Array.isArray(v)){let a=[...new Set(v)].filter(id=>options(q).some(o=>o.id===id));const ex=a.find(id=>(q.exclusive||[]).includes(id));answers[q.id]=ex?[ex]:a.slice(0,q.max||a.length)}if(q.type==='text'&&typeof v==='string')answers[q.id]=v.slice(0,q.maxLength||500)}}
function list(){return schema.questions.filter(visible)}
function save(){try{if(persist)localStorage.setItem(key,JSON.stringify({answers,version:live?.versionId||'demo-'+schema.version,submissionId,expires:Date.now()+86400000}));else localStorage.removeItem(key)}catch{}}
function reset(){submissionId=null;submitted=false;answers={};consent=false;adult=false;persist=false;save();mode='welcome';current=null;render()}
function focusHeading(){const h=app.querySelector('h1,h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}window.scrollTo({top:0,behavior:'instant'})}
function move(id){current=id;mode=id?'question':'review';save();render();focusHeading()}
function next(){clean();const qs=list();move(qs[qs.findIndex(q=>q.id===current)+1]?.id||null)}
function back(){const qs=list(),i=qs.findIndex(q=>q.id===current);if(i>0)move(qs[i-1].id);else{mode='welcome';render();focusHeading()}}
function check(text,value,fn){const l=add('label',undefined,'check');const input=el('input');input.type='checkbox';input.checked=value;input.addEventListener('change',()=>fn(input.checked));l.append(input,el('span',text));return input}
function render(){widgetGeneration++;if(widget!==null){try{window.turnstile?.remove(widget)}catch{}widget=null}app.replaceChildren();if(mode==='welcome'){add('p',live?'स्वतन्त्र नागरिक अध्ययन':'परीक्षण संस्करण · वास्तविक प्रतिक्रिया पठाइँदैन','notice');add('h1',schema.title);add('p','तपाईंको अनुभव। तपाईंको आवश्यकता। तपाईंको अपेक्षा।');add('p','स्थानीय आवश्यकता र सार्वजनिक सेवाबारे स्वतन्त्र अध्ययन। सहभागिता स्वैच्छिक हो। नाम, फोन र इमेल आवश्यक छैन। यो नगरपालिकाको आधिकारिक सर्वेक्षण होइन।');add('p','अध्ययन संयोजक: दीपक कुमार कर्ण','muted');check('म १८ वर्ष वा माथिको हुँ।',adult,v=>{adult=v;start.disabled=!(adult&&consent)});check('मैले उद्देश्य बुझेको छु र स्वेच्छाले सहभागी हुन सहमत छु।',consent,v=>{consent=v;start.disabled=!(adult&&consent)});check('यस उपकरणमा २४ घण्टासम्म उत्तरको मस्यौदा राख्न अनुमति दिन्छु। साझा उपकरणमा यो विकल्प नछान्नुहोस्।',persist,v=>{persist=v;save()});const start=btn('सुरु गर्नुहोस्',()=>move(list()[0].id));start.disabled=!(adult&&consent);btn('मस्यौदा मेटाउनुहोस्',reset,app,true);return}
if(mode==='review'){add('h2','उत्तर समीक्षा');add('p',live?'पठाउनुअघि उत्तर जाँच गर्नुहोस्।':'यो परीक्षण संस्करण हो। उत्तर सर्भरमा पठाइने छैन।','notice');for(const q of list()){const r=add('div',undefined,'review');add('p',q.label,'muted',r);const v=answers[q.id],values=Array.isArray(v)?v:[v];add('p',q.type==='allocation'?(v?q.options.map(o=>o.label+': '+v[o.id]).join(', '):'उत्तर दिइएको छैन'):q.type==='text'?(v||'उत्तर दिइएको छैन'):(values.map(id=>options(q).find(o=>o.id===id)?.label).filter(Boolean).join(', ')||'उत्तर दिइएको छैन'),'',r);btn('सच्याउनुहोस्',()=>move(q.id),r,true)}const a=add('div',undefined,'actions');btn('पछाडि',()=>move(list().at(-1).id),a,true);if(live){setupSubmission(a)}else btn('नमुना पूरा गर्नुहोस्',()=>{mode='done';save();render();focusHeading()},a);return}
if(mode==='done'){add('h2','धन्यवाद!');add('p',submitted?'तपाईंको प्रतिक्रिया सफलतापूर्वक सुरक्षित भयो।':'नमुना पूरा भयो। कुनै पनि उत्तर database मा पठाइएको छैन।');btn('उत्तर मेटाएर फेरि सुरु गर्नुहोस्',reset);return}
const qs=list(),q=qs.find(x=>x.id===current);if(!q){move(qs[0]?.id||null);return}const i=qs.indexOf(q);add('p','प्रश्न '+(i+1)+' / '+qs.length,'muted');const p=add('progress');p.max=qs.length;p.value=i+1;p.setAttribute('aria-label','प्रगति');add('h2',q.label);add('p',q.type==='multi'?'बढीमा '+q.max+' विकल्प छान्नुहोस्।':'यो प्रश्न वैकल्पिक हो।','muted');
if(q.type==='allocation'){
const values=answers[q.id]||Object.fromEntries(q.options.map(o=>[o.id,0]));
const status=add('p','', 'muted');const controls=[];
const refresh=()=>{const total=Object.values(values).reduce((a,b)=>a+b,0);status.textContent='बाँडिएको: '+total+' / '+q.total;for(const c of controls){c.minus.disabled=values[c.id]===0;c.plus.disabled=total>=q.total;c.label.textContent=String(values[c.id])}if(total===q.total)answers[q.id]={...values};else delete answers[q.id];submissionId=null;save()};
for(const o of q.options){const row=add('div',undefined,'actions');add('span',o.label,'',row);const minus=btn('−',()=>{values[o.id]-=q.step;refresh()},row,true);minus.setAttribute('aria-label',o.label+' घटाउनुहोस्');const label=add('span',String(values[o.id]),'',row);const plus=btn('+',()=>{values[o.id]+=q.step;refresh()},row,true);plus.setAttribute('aria-label',o.label+' बढाउनुहोस्');controls.push({id:o.id,minus,plus,label})}refresh();add('p','१०० पूरा नगरेमा यो वैकल्पिक उत्तर सुरक्षित हुँदैन।','muted');
}else if(q.type==='text'){add('p','कृपया नाम, फोन नम्बर वा निजी विवरण नलेख्नुहोस्।','muted');const t=add('textarea');t.rows=4;t.maxLength=q.maxLength||500;t.value=answers[q.id]||'';t.setAttribute('aria-label',q.label);t.addEventListener('input',()=>{answers[q.id]=t.value;submissionId=null;save()})}else{const group=add('div',undefined,'options');group.setAttribute('role','group');group.setAttribute('aria-label',q.label);for(const o of options(q)){const l=add('label',undefined,'option',group);const inp=el('input');inp.type=q.type==='multi'?'checkbox':'radio';inp.name=q.id;inp.value=o.id;const selected=Array.isArray(answers[q.id])?answers[q.id]:[];inp.checked=q.type==='multi'?selected.includes(o.id):answers[q.id]===o.id;inp.disabled=q.type==='multi'&&!inp.checked&&selected.length>=q.max&&!(q.exclusive||[]).includes(o.id)&&!selected.some(x=>(q.exclusive||[]).includes(x));l.append(inp,el('span',o.label));inp.addEventListener('change',()=>{if(q.type==='single')answers[q.id]=o.id;else{const a=Array.isArray(answers[q.id])?answers[q.id]:[],ex=q.exclusive||[];answers[q.id]=!inp.checked?a.filter(x=>x!==o.id):ex.includes(o.id)?[o.id]:[...a.filter(x=>!ex.includes(x)),o.id].slice(0,q.max)}submissionId=null;clean();save();render();const focus=Array.from(app.querySelectorAll('input')).find(x=>x.value===o.id);focus?.focus({preventScroll:true})})}}
const a=add('div',undefined,'actions');btn('पछाडि',back,a,true);btn('छोड्नुहोस्',()=>{delete answers[q.id];submissionId=null;next()},a,true);btn(i===qs.length-1?'समीक्षा':'अगाडि',next,a)}
function setupSubmission(actions){
  const generation=widgetGeneration;
  const host=add('div');const status=add('p','प्रमाणीकरण खुल्दैछ…','muted');status.setAttribute('role','status');
  let token='';
  const send=btn('प्रतिक्रिया पठाउनुहोस्',async()=>{
    if(pending||!token||!adult||!consent)return;
    clean();const payload=Object.fromEntries(Object.entries(answers).filter(([k,v])=>Array.isArray(v)?v.length:typeof v==='string'?v.trim():v&&typeof v==='object'));
    if(!Object.keys(payload).length){status.textContent='कम्तीमा एउटा प्रश्नको उत्तर दिनुहोस्।';return}
    pending=true;send.disabled=true;app.querySelectorAll('button').forEach(b=>b.disabled=true);
    submissionId||=crypto.randomUUID();save();status.textContent='प्रतिक्रिया पठाउँदैछ…';
    try{
      const response=await fetch('/api/survey/bhangaha/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:submissionId,versionId:live.versionId,consentVersion:live.consentVersion,language:'ne',adult,consent,answers:payload,turnstileToken:token})});
      const result=await response.json();if(!response.ok||result.ok!==true)throw Error('submission');
      submitted=true;answers={};persist=false;save();mode='done';render();focusHeading();
    }catch{status.textContent='प्रतिक्रिया पठाउन सकिएन वा पुष्टि प्राप्त भएन। फेरि प्रयास गर्नुहोस्।';token='';app.querySelectorAll('button').forEach(b=>b.disabled=false);send.disabled=true;try{window.turnstile.reset(widget)}catch{}}
    finally{pending=false}
  },actions);send.disabled=true;
  loadVerification().then(ts=>{if(generation!==widgetGeneration)return;widget=ts.render(host,{sitekey:'0x4AAAAAAGKEIxTMfCUHTMHe',callback:t=>{if(generation!==widgetGeneration)return;token=t;send.disabled=pending;status.textContent='प्रमाणीकरण पूरा भयो।'},'expired-callback':()=>{token='';send.disabled=true},'error-callback':()=>{token='';send.disabled=true;status.textContent='प्रमाणीकरण असफल भयो। पुनः प्रयास गर्नुहोस्।'}})}).catch(()=>{if(generation===widgetGeneration)status.textContent='प्रमाणीकरण खोल्न सकिएन। पृष्ठ पुनः खोल्नुहोस्।'});
}
try{
  try{const r=await fetch('/api/survey/bhangaha',{cache:'no-store'});if(r.ok){const d=await r.json();if(d.available===true&&d.status==='active'&&Array.isArray(d.schema?.questions)){live=d;schema=d.schema}}}catch{}
  if(!schema){const res=await fetch('./questions.json',{cache:'no-store'});if(!res.ok)throw Error('schema');schema=await res.json()}
  if(!Array.isArray(schema.questions))throw Error('schema');
  try{const d=JSON.parse(localStorage.getItem(key)||'null');if(d?.expires>Date.now()&&d.version===(live?.versionId||'demo-'+schema.version)&&d.answers&&typeof d.answers==='object'&&!Array.isArray(d.answers)){answers=d.answers;persist=true;submissionId=typeof d.submissionId==='string'?d.submissionId:null;clean()}else localStorage.removeItem(key)}catch{}
  render();
}catch{app.replaceChildren();add('p','प्रश्नावली खोल्न सकिएन। पुनः प्रयास गर्नुहोस्।');btn('पुनः प्रयास',()=>location.reload())}
