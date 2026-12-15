// Neutral civic research: no political preference or individual profiling.
const SLUG='bhangaha';
const CONSENT='v1';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function validateAnswers(schema,input){
  if(!object(input)||!Array.isArray(schema.questions))return null;
  const known=new Set(schema.questions.map(q=>q.id));
  if(Object.keys(input).some(k=>!known.has(k)))return null;
  const result=Object.create(null);
  for(const q of schema.questions){
    const options=(q.options||[]).filter(o=>(!q.optionsFrom||(Array.isArray(result[q.optionsFrom])&&result[q.optionsFrom].includes(o.id)))&&(!q.excludeFrom||result[q.excludeFrom]!==o.id));
    const visible=(!q.whenPriority||[result.C02,result.C03].includes(q.whenPriority))&&(!q.whenAnswered||Boolean(result[q.whenAnswered]))&&(!q.optionsFrom||options.length>0);
    if(!Object.hasOwn(input,q.id)){if(visible&&q.required)return null;continue}
    if(!visible)return null;
    const v=input[q.id];
    const allowed=new Set(options.map(o=>o.id));
    if(q.type==='single'){if(typeof v!=='string'||!allowed.has(v))return null;result[q.id]=v}
    else if(q.type==='multi'){
      if(!Array.isArray(v)||(q.required&&v.length===0)||v.length>q.max||new Set(v).size!==v.length||v.some(x=>typeof x!=='string'||!allowed.has(x))||((q.exclusive||[]).some(x=>v.includes(x))&&v.length>1))return null;
      if(v.length)result[q.id]=v;
    }else if(q.type==='allocation'){
      if(!object(v)||Object.keys(v).length!==allowed.size||Object.keys(v).some(k=>!allowed.has(k))||Object.values(v).some(n=>!Number.isInteger(n)||n<0||n>q.total||n%q.step!==0)||Object.values(v).reduce((a,b)=>a+b,0)!==q.total)return null;
      result[q.id]=Object.fromEntries(options.map(o=>[o.id,v[o.id]]));
    }else if(q.type==='text'){
      if(typeof v!=='string'||v.length>(q.maxLength||500))return null;
      if(v.trim())result[q.id]=v.trim();
    }else return null;
  }
  return Object.keys(result).length?result:null;
}
async function published(db){
  return db.prepare("SELECT s.status, v.id AS version_id, v.version_number, v.schema_json FROM surveys s LEFT JOIN survey_versions v ON v.id=(SELECT id FROM survey_versions WHERE survey_id=s.id AND published_at IS NOT NULL ORDER BY version_number DESC LIMIT 1) WHERE s.slug=?").bind(SLUG).first();
}
async function limitedBody(request){
  const reader=request.body?.getReader();if(!reader)return null;
  let size=0;const parts=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>24000){await reader.cancel();return null}parts.push(value)}
    const bytes=new Uint8Array(size);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.byteLength}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  }catch{return null}
}
export async function surveyApi(request,env,url,{json,allowMutation,verifyTurnstile}){
  if(!env.SURVEY_DB)return json({error:'Survey unavailable'},503);
  const db=env.SURVEY_DB;
  const isRead=url.pathname==='/api/survey/bhangaha'&&request.method==='GET';
  const isWrite=url.pathname==='/api/survey/bhangaha/submit'&&request.method==='POST';
  if(!isRead&&!isWrite)return json({error:'Not found'},404);
  const row=await published(db);
  if(!row||row.status!=='active'||!row.version_id)return isRead?json({status:row?.status||'draft',available:false}):json({error:'Survey is not accepting responses'},409);
  const schema=JSON.parse(row.schema_json);
  if(isRead)return json({status:'active',available:Boolean(env.TURNSTILE_SECRET_KEY),versionId:row.version_id,consentVersion:CONSENT,schema});
  if(!allowMutation(request))return json({error:'Invalid request origin'},403);
  const body=await limitedBody(request);
  if(object(body)&&typeof body.versionId==='string'&&body.versionId!==row.version_id)return json({error:'Questionnaire version changed',code:'VERSION_CHANGED'},409);
  if(!object(body)||body.versionId!==row.version_id||body.language!=='ne'||body.adult!==true||body.consent!==true||body.consentVersion!==CONSENT||typeof body.id!=='string'||!UUID.test(body.id)||typeof body.turnstileToken!=='string'||!body.turnstileToken||body.turnstileToken.length>2048)return json({error:'Invalid submission'},400);
  const answers=validateAnswers(schema,body.answers);
  if(!answers)return json({error:'Invalid answers'},400);
  const id=body.id.toLowerCase(), data=JSON.stringify(answers), ward=/^[1-9]$/.test(answers.A01||'')?Number(answers.A01):null;
  const existing=await db.prepare('SELECT survey_version_id,answers_json FROM survey_responses WHERE id=?').bind(id).first();
  if(existing)return existing.survey_version_id===row.version_id&&existing.answers_json===data?json({ok:true,duplicate:true}):json({error:'Submission ID conflict'},409);
  const verified=await verifyTurnstile(env,body.turnstileToken,request);
  if(!verified.success)return json({error:'Verification failed'},verified.ready?400:503);
  const write=await db.prepare("INSERT INTO survey_responses(id,survey_version_id,language,ward,answers_json,consent_version,is_test) SELECT ?,?,?,?,?,?,0 WHERE EXISTS (SELECT 1 FROM surveys s JOIN survey_versions v ON v.survey_id=s.id WHERE s.slug=? AND s.status='active' AND v.id=? AND v.published_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM survey_versions n WHERE n.survey_id=s.id AND n.published_at IS NOT NULL AND n.version_number>v.version_number)) ON CONFLICT(id) DO NOTHING").bind(id,row.version_id,'ne',ward,data,CONSENT,SLUG,row.version_id).run();
  if(write.meta.changes===1)return json({ok:true},201);
  const retry=await db.prepare('SELECT survey_version_id,answers_json FROM survey_responses WHERE id=?').bind(id).first();
  return retry?.survey_version_id===row.version_id&&retry.answers_json===data?json({ok:true,duplicate:true}):json({error:'Survey changed or submission ID conflict'},409);
}
