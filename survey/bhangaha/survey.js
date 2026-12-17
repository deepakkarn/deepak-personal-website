const app=document.getElementById('app');

let schema, answers={}, current=null, mode='welcome', consent=false, adult=false;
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
function reset(){submissionId=null;submitted=false;answers={};consent=false;adult=false;mode='welcome';current=null;render()}
function focusHeading(){const h=app.querySelector('h1,h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}window.scrollTo({top:0,behavior:'instant'})}
function move(id){current=id;mode=id?'question':'review';render();focusHeading()}
function complete(q){if(q.type==='text')return true;const v=answers[q.id];if(q.type==='single')return options(q).some(o=>o.id===v);if(q.type==='multi')return Array.isArray(v)&&v.length>0&&v.length<=q.max&&new Set(v).size===v.length&&v.every(id=>options(q).some(o=>o.id===id))&&!((q.exclusive||[]).some(id=>v.includes(id))&&v.length>1);if(q.type==='allocation')return !!v&&Object.keys(v).length===q.options.length&&q.options.every(o=>Number.isInteger(v[o.id])&&v[o.id]>=0&&v[o.id]<=q.total&&v[o.id]%q.step===0)&&Object.values(v).reduce((a,b)=>a+b,0)===q.total;return typeof v==='string'&&!!v.trim()}
function firstMissing(){return list().find(q=>!complete(q))}
function next(){clean();const qs=list(),q=qs.find(q=>q.id===current);if(q&&!complete(q))return;const nextQuestion=qs[qs.findIndex(q=>q.id===current)+1];move(nextQuestion?.id||firstMissing()?.id||null)}
function back(){const qs=list(),i=qs.findIndex(q=>q.id===current);if(i>0)move(qs[i-1].id);else{mode='welcome';render();focusHeading()}}
function check(text,value,fn){const l=add('label',undefined,'check');const input=el('input');input.type='checkbox';input.checked=value;input.addEventListener('change',()=>fn(input.checked));l.append(input,el('span',text));return input}
function render(){widgetGeneration++;if(widget!==null){try{window.turnstile?.remove(widget)}catch{}widget=null}app.replaceChildren();app.classList.toggle('survey-welcome',mode==='welcome');if(mode==='welcome'){
add('h1',schema.title);
add('p','स्थानीय सेवा र विकासका प्राथमिकताबारे स्वतन्त्र अध्ययन। यो नगरपालिकाको आधिकारिक सर्वेक्षण होइन।','welcome-purpose');
add('p','अध्ययन संयोजक: दीपक कुमार कर्ण','muted welcome-operator');
add('p','सहभागिता स्वैच्छिक छ। नाम, फोन वा इमेल सोधिँदैन। उत्तर अध्ययनका लागि प्रयोग हुन्छन्।','welcome-privacy');
const disclosure=add('details',undefined,'survey-disclosure');
const summary=add('summary',undefined,undefined,disclosure);
add('span','अध्ययन र गोपनीयताबारे थप जानकारी',undefined,summary);
const info=add('section',undefined,'survey-transparency',disclosure);
add('h2','सहभागी हुनुअघि',undefined,info);
for(const text of [
'उद्देश्य: नागरिकका अनुभव र स्थानीय विकासका प्राथमिकता बुझ्नु। उत्तर दिनु स्वैच्छिक हो; पठाउनुअघि रोक्न सक्नुहुन्छ। प्रश्नको संख्या तपाईंका उत्तरअनुसार फरक हुन सक्छ।',
'सङ्कलित जानकारी: तपाईंका उत्तर, छानिएको वडा (लागू भएमा), प्रतिक्रिया आईडी, पठाएको समय र प्रश्नावली तथा सहमतिको संस्करण। नाम, फोन वा इमेल सोधिँदैन; खुला उत्तरमा आफ्नो वा अरूको पहिचान खुल्ने विवरण नराख्नुहोस्।',
'प्रयोग र पहुँच: अध्ययन संयोजक तथा अधिकृत प्राविधिक व्यवस्थापकले अध्ययनका लागि सुरक्षित अभिलेख प्रयोग गर्न सक्छन्। प्रशासनिक सारांशमा समग्र नतिजा देखाइन्छ। प्रतिक्रिया पठाउँदा स्पाम रोक्न Cloudflare Turnstile प्रयोग हुन्छ।',
'अभिलेख राख्ने निश्चित समयावधि हाल सार्वजनिक रूपमा तय गरिएको छैन।',
'नतिजा: समग्र निष्कर्ष वेबसाइटमा प्रस्तुत गर्ने उद्देश्य छ। स्वैच्छिक सहभागिताबाट प्राप्त उत्तर सम्पूर्ण नगरपालिकाको प्रतिनिधिमूलक नमुना होइनन्।'
])add('p',text,undefined,info);
if(!live){const status=add('p','सर्वेक्षण हाल प्रतिक्रिया सङ्कलनका लागि खुला छैन।','notice');status.setAttribute('role','status');const retry=btn('पुनः प्रयास गर्नुहोस्',()=>location.reload(),app,true);retry.classList.add('start-button');return}
const consentBox=add('div',undefined,'consent-box');
function consentCheck(label,value,fn){const l=el('label',undefined,'check');const input=el('input');input.type='checkbox';input.checked=value;input.addEventListener('change',()=>fn(input.checked));l.append(input,el('span',label));consentBox.append(l)}
consentCheck('म १८ वर्ष वा सोभन्दा माथिको हुँ।',adult,v=>{adult=v;start.disabled=!(adult&&consent)});
consentCheck('मैले माथिको अध्ययन र जानकारी प्रयोगबारे बुझेको छु र स्वेच्छाले सहभागी हुन सहमत छु।',consent,v=>{consent=v;start.disabled=!(adult&&consent)});
const start=btn('सर्वेक्षण सुरु गर्नुहोस् →',()=>{if(adult&&consent)move(list()[0].id)});start.classList.add('start-button');start.disabled=!(adult&&consent);return}

if(mode==='review'){clean();const missing=firstMissing();if(missing){move(missing.id);return}add('h2','उत्तर समीक्षा');add('p','पठाउनुअघि उत्तर जाँच गर्नुहोस्।','notice');for(const q of list()){const r=add('div',undefined,'review');add('p',q.label,'muted',r);const v=answers[q.id],values=Array.isArray(v)?v:[v];add('p',q.type==='allocation'?(v?q.options.map(o=>o.label+': '+v[o.id]).join(', '):'उत्तर दिइएको छैन'):q.type==='text'?(v||'उत्तर दिइएको छैन'):(values.map(id=>options(q).find(o=>o.id===id)?.label).filter(Boolean).join(', ')||'उत्तर दिइएको छैन'),'',r);btn('सच्याउनुहोस्',()=>move(q.id),r,true)}const a=add('div',undefined,'actions');btn('पछाडि',()=>move(list().at(-1).id),a,true);if(live)setupSubmission(a);return}
if(mode==='done'){add('h2','धन्यवाद!');add('p','तपाईंको प्रतिक्रिया सफलतापूर्वक सुरक्षित भयो।');btn('उत्तर मेटाएर फेरि सुरु गर्नुहोस्',reset);return}
const qs=list(),q=qs.find(x=>x.id===current);if(!q){move(qs[0]?.id||null);return}const i=qs.indexOf(q);add('p','प्रश्न '+(i+1)+' / '+qs.length,'muted');const p=add('progress');p.max=qs.length;p.value=i+1;p.setAttribute('aria-label','प्रगति');add('h2',q.label);add('p',q.type==='text'?'यो प्रश्न वैकल्पिक हो।':q.type==='multi'?'कम्तीमा १ र बढीमा '+q.max+' विकल्प छान्नुहोस्।':q.type==='allocation'?'रु. १०० पूरा बाँड्नुहोस्।':'कृपया एउटा विकल्प छान्नुहोस्।','muted');
let nextButton;const updateNext=()=>{if(nextButton)nextButton.disabled=!complete(q)};
if(q.type==='allocation'){
const values=answers[q.id]?{...answers[q.id]}:Object.fromEntries(q.options.map(o=>[o.id,0]));
const summary=add('div',undefined,'budget-summary');
const allocated=add('div',undefined,'budget-stat',summary);add('span','छुट्याइएको रकम','muted',allocated);const used=add('strong','',undefined,allocated);
const remaining=add('div',undefined,'budget-stat',summary);add('span','बाँकी रकम','muted',remaining);const left=add('strong','',undefined,remaining);
const meter=add('progress');meter.max=q.total;meter.setAttribute('aria-label','बजेट बाँडफाँट');
const status=add('p','','muted');status.setAttribute('role','status');
const controls=[];
const refresh=()=>{
 const total=Object.values(values).reduce((a,b)=>a+b,0);
 used.textContent='रु. '+total;left.textContent='रु. '+(q.total-total);meter.value=total;
 status.textContent=total===q.total?'रकम बाँडफाँट पूरा भयो।':'अझै रु. '+(q.total-total)+' बाँड्न बाँकी छ।';
 for(const c of controls){c.input.value=String(values[c.id]);c.label.textContent='रु. '+values[c.id];c.input.setAttribute('aria-valuetext','रु. '+values[c.id])}
 if(total===q.total)answers[q.id]={...values};else delete answers[q.id];
 updateNext();
};
for(const o of q.options){
 const row=add('div',undefined,'budget-row');const top=add('div',undefined,'budget-row-heading',row);
 const title=add('label',o.label,undefined,top);title.htmlFor='budget-'+o.id;
 const label=add('strong','',undefined,top);const input=add('input',undefined,'budget-slider',row);
 input.type='range';input.id='budget-'+o.id;input.min='0';input.max=String(q.total);input.step=String(q.step);
 input.addEventListener('input',()=>{const other=Object.values(values).reduce((a,b)=>a+b,0)-values[o.id];values[o.id]=Math.min(Number(input.value),q.total-other);submissionId=null;refresh()});
 controls.push({id:o.id,input,label});
}
const resetBudget=btn('रकम पुनः बाँड्नुहोस्',()=>{for(const o of q.options)values[o.id]=0;submissionId=null;refresh()},app,true);resetBudget.classList.add('budget-reset');refresh();

}else if(q.type==='text'){add('p','कृपया नाम, फोन नम्बर वा निजी विवरण नलेख्नुहोस्।','muted');const t=add('textarea');t.rows=4;t.maxLength=q.maxLength||500;t.value=answers[q.id]||'';t.setAttribute('aria-label',q.label);t.addEventListener('input',()=>{answers[q.id]=t.value;submissionId=null;})}else{const group=add('div',undefined,'options');group.setAttribute('role','group');group.setAttribute('aria-label',q.label);for(const o of options(q)){const l=add('label',undefined,'option',group);const inp=el('input');inp.type=q.type==='multi'?'checkbox':'radio';inp.name=q.id;inp.value=o.id;const selected=Array.isArray(answers[q.id])?answers[q.id]:[];inp.checked=q.type==='multi'?selected.includes(o.id):answers[q.id]===o.id;inp.disabled=q.type==='multi'&&!inp.checked&&selected.length>=q.max&&!(q.exclusive||[]).includes(o.id)&&!selected.some(x=>(q.exclusive||[]).includes(x));l.append(inp,el('span',o.label));inp.addEventListener('change',()=>{if(q.type==='single')answers[q.id]=o.id;else{const a=Array.isArray(answers[q.id])?answers[q.id]:[],ex=q.exclusive||[];answers[q.id]=!inp.checked?a.filter(x=>x!==o.id):ex.includes(o.id)?[o.id]:[...a.filter(x=>!ex.includes(x)),o.id].slice(0,q.max)}submissionId=null;clean();render();const focus=Array.from(app.querySelectorAll('input')).find(x=>x.value===o.id);focus?.focus({preventScroll:true})})}}
const a=add('div',undefined,'actions');btn('पछाडि',back,a,true);if(q.type==='text')btn('छोड्नुहोस्',()=>{delete answers[q.id];submissionId=null;next()},a,true);nextButton=btn(i===qs.length-1?'समीक्षा':'अगाडि',next,a);updateNext()}
function setupSubmission(actions){
  const generation=widgetGeneration;
  const host=add('div');const status=add('p','प्रमाणीकरण खुल्दैछ…','muted');status.setAttribute('role','status');
  let token='';
  const send=btn('प्रतिक्रिया पठाउनुहोस्',async()=>{
    if(pending||!token||!adult||!consent)return;
    clean();const missing=firstMissing();if(missing){move(missing.id);return}const payload=Object.fromEntries(Object.entries(answers).filter(([k,v])=>Array.isArray(v)?v.length:typeof v==='string'?v.trim():v&&typeof v==='object'));
    if(!Object.keys(payload).length){status.textContent='कम्तीमा एउटा प्रश्नको उत्तर दिनुहोस्।';return}
    pending=true;send.disabled=true;app.querySelectorAll('button').forEach(b=>b.disabled=true);
    submissionId||=crypto.randomUUID();status.textContent='प्रतिक्रिया पठाउँदैछ…';
    try{
      const response=await fetch('/api/survey/bhangaha/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:submissionId,versionId:live.versionId,consentVersion:live.consentVersion,language:'ne',adult,consent,answers:payload,turnstileToken:token})});
      const result=await response.json();if(!response.ok||result.ok!==true)throw Error('submission');
      submitted=true;answers={};mode='done';render();focusHeading();
    }catch{status.textContent='प्रतिक्रिया पठाउन सकिएन वा पुष्टि प्राप्त भएन। फेरि प्रयास गर्नुहोस्।';token='';app.querySelectorAll('button').forEach(b=>b.disabled=false);send.disabled=true;try{window.turnstile.reset(widget)}catch{}}
    finally{pending=false}
  },actions);send.disabled=true;
  loadVerification().then(ts=>{if(generation!==widgetGeneration)return;widget=ts.render(host,{sitekey:'0x4AAAAAAGKEIxTMfCUHTMHe',callback:t=>{if(generation!==widgetGeneration)return;token=t;send.disabled=pending;status.textContent='प्रमाणीकरण पूरा भयो।'},'expired-callback':()=>{token='';send.disabled=true},'error-callback':()=>{token='';send.disabled=true;status.textContent='प्रमाणीकरण असफल भयो। पुनः प्रयास गर्नुहोस्।'}})}).catch(()=>{if(generation===widgetGeneration)status.textContent='प्रमाणीकरण खोल्न सकिएन। पृष्ठ पुनः खोल्नुहोस्।'});
}
try{
  try{const r=await fetch('/api/survey/bhangaha',{cache:'no-store'});if(r.ok){const d=await r.json();if(d.available===true&&d.status==='active'&&Array.isArray(d.schema?.questions)){live=d;schema=d.schema}}}catch{}
  if(!schema){const res=await fetch('./questions.json',{cache:'no-store'});if(!res.ok)throw Error('schema');schema=await res.json()}
  if(!Array.isArray(schema.questions))throw Error('schema');
  try{for(const oldKey of ['dk-survey-draft-v1','dk-survey-draft-v1-complete'])localStorage.removeItem(oldKey)}catch{}
  render();
}catch{app.replaceChildren();add('p','प्रश्नावली खोल्न सकिएन। पुनः प्रयास गर्नुहोस्।');btn('पुनः प्रयास',()=>location.reload())}
