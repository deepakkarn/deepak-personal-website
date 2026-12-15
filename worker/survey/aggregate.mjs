// Pure aggregate civic-service research. Never return individual answers or verbatim text.
const pct=(n,d)=>d?Math.round(n/d*10000)/100:null;
const median=values=>{const a=[...values].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length?(a.length%2?a[i]:(a[i-1]+a[i])/2):null};
const sections={A:'भंगाहासँगको सम्बन्ध',B:'वर्तमान अवस्था र सेवा सन्तुष्टि',C:'सुधारका प्राथमिकता',D:'क्षेत्रगत सुधार र पहल',E:'दैनिक जीवनमा प्रभाव',F:'स्थानीय प्रशासन तथा सूचना',G:'काल्पनिक बजेट विनियोजन',H:'आगामी पाँच वर्ष',J:'स्थानीय समस्या तथा सुझाव'};
function optionsFor(q,a){return(q.options||[]).filter(o=>(!q.optionsFrom||(Array.isArray(a[q.optionsFrom])&&a[q.optionsFrom].includes(o.id)))&&(!q.excludeFrom||a[q.excludeFrom]!==o.id))}
function visible(q,a,options){return(!q.whenPriority||[a.C02,a.C03].includes(q.whenPriority))&&(!q.whenAnswered||Boolean(a[q.whenAnswered]))&&(!q.optionsFrom||options.length>0)}
function valid(q,v,options){const allowed=new Set(options.map(o=>o.id));if(q.type==='single')return typeof v==='string'&&allowed.has(v);if(q.type==='multi')return Array.isArray(v)&&v.length>0&&v.length<=q.max&&new Set(v).size===v.length&&v.every(x=>allowed.has(x))&&!((q.exclusive||[]).some(x=>v.includes(x))&&v.length>1);if(q.type==='text')return typeof v==='string'&&v.trim().length>0&&v.length<=(q.maxLength||500);if(q.type==='allocation')return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===allowed.size&&Object.entries(v).every(([k,n])=>allowed.has(k)&&Number.isInteger(n)&&n>=0&&n<=q.total&&n%q.step===0)&&Object.values(v).reduce((a,b)=>a+b,0)===q.total;return false}
export function aggregate(schema,rows){
 const questions=schema.questions.map(q=>({...q,section:sections[q.id[0]]||q.id[0],eligible:0,answered:0,invalid:0,hiddenAnswers:0,options:(q.options||[]).map(o=>({...o,count:0,eligible:0,values:[]}))}));
 const days=new Map();let invalidRows=0;
 const themeRules=[['शिक्षा',/विद्यालय|स्कुल|शिक्षक|शिक्षा|school/iu],['स्वास्थ्य',/स्वास्थ्य|औषधि|अस्पताल|डाक्टर|health/iu],['सडक तथा पुल',/सडक|बाटो|पुल|कल्भर्ट|road/iu],['कृषि तथा पशुपालन',/कृषि|सिँचाइ|सिंचाइ|मल|बीउ|किसान/iu],['खानेपानी तथा सरसफाइ',/खानेपानी|पानी|शौचालय|सरसफाइ|फोहोर|नाला/iu],['रोजगारी',/रोजगार|रोजगारी|बेरोजगार|उद्यम|कामको अवसर/iu],['प्रशासन तथा सेवा',/प्रशासन|कार्यालय|गुनासो|कर्मचारी|पारदर्शिता/iu],['विद्युत्',/बिजुली|विद्युत|बत्ती/iu]];
 const themes=new Map(questions.filter(q=>q.type==='text').map(q=>[q.id,themeRules.map(([label])=>({label,count:0}))]));
 for(const row of rows){let a;try{a=JSON.parse(row.answers_json);if(!a||typeof a!=='object'||Array.isArray(a))throw Error()}catch{invalidRows++;continue}
 const utc=Date.parse(String(row.submitted_at||'').replace(' ','T')+'Z');if(Number.isFinite(utc)){const day=new Date(utc+345*60000).toISOString().slice(0,10);days.set(day,(days.get(day)||0)+1);}
 const accepted=Object.create(null);
 for(const q of questions){const options=optionsFor(q,accepted),v=a[q.id];if(!visible(q,accepted,options)){if(v!==undefined)q.hiddenAnswers++;continue}q.eligible++;for(const o of options)o.eligible++;
 if(v===undefined)continue;if(!valid(q,v,options)){q.invalid++;continue}q.answered++;accepted[q.id]=v;
 if(q.type==='allocation'){for(const o of options)o.values.push(v[o.id]);continue}
 if(q.type==='text'){themeRules.forEach(([,re],i)=>{if(re.test(v))themes.get(q.id)[i].count++});continue}
 const selected=q.type==='multi'?v:[v];for(const o of options)if(selected.includes(o.id))o.count++;
 }
 }
 const result=questions.map(q=>({...q,unanswered:q.eligible-q.answered,notApplicable:rows.length-invalidRows-q.eligible,options:q.options.map(({values,...o})=>q.type==='allocation'?{...o,count:values.length,average:values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length*100)/100:null,median:median(values),distribution:Array.from({length:q.total/q.step+1},(_,i)=>({amount:i*q.step,count:values.filter(v=>v===i*q.step).length}))}:{...o,percent:pct(o.count,q.answered),eligiblePercent:pct(o.count,o.eligible)})}));
 const lookup=id=>result.find(q=>q.id===id),p=lookup('C01');
 const service=result.filter(q=>q.id.startsWith('B04_')).map(q=>{const count=id=>q.options.find(o=>o.id===id)?.count||0;const rated=['o1','o2','o3','o4','o5'].reduce((n,id)=>n+count(id),0);return{id:q.id,label:q.label,rated,notUsed:count('na'),unknown:count('unknown'),satisfied:count('o1')+count('o2'),neutral:count('o3'),dissatisfied:count('o4')+count('o5'),satisfactionPercent:pct(count('o1')+count('o2'),rated)}});
 const wards=(lookup('A01')?.options||[]).map(o=>({id:o.id,label:o.label,count:o.count}));
 // Coverage only; do not cross-tab small geographic groups or expose text.
 const qualitative=[...themes].map(([id,items])=>({id,answered:lookup(id).answered,themes:items.filter(x=>x.count>=5),method:'Fixed keyword matches; overlapping and incomplete; counts below 5 withheld.'}));
 return{total:rows.length,invalidRows,priorityRespondents:p?.answered||0,priorities:[...(p?.options||[])].sort((a,b)=>b.count-a.count),questions:result,service,wards,qualitative,unspecifiedWard:(lookup('A01')?.unanswered||0)+invalidRows,days:[...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,count])=>({date,count})),answered:result.reduce((n,q)=>n+q.answered,0),eligible:result.reduce((n,q)=>n+q.eligible,0)};
}
