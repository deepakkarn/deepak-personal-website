import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const schema=JSON.parse(readFileSync(new URL('../../survey/bhangaha/questions.json',import.meta.url)));
const source=readFileSync(new URL('./routes.js',import.meta.url),'utf8');
const {validateAnswers,surveyApi}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('question IDs unique',()=>assert.equal(new Set(schema.questions.map(q=>q.id)).size,schema.questions.length));
test('valid conditional answers',()=>assert.ok(validateAnswers(schema,{A01:'6',C01:['education','health'],C02:'education',C03:'health',D01:['o1'],D03:['o1']})));
test('unknown question rejected',()=>assert.equal(validateAnswers(schema,{unknown:'x'}),null));
test('hidden answer rejected',()=>assert.equal(validateAnswers(schema,{D01:['o1']}),null));
test('invalid priority rejected',()=>assert.equal(validateAnswers(schema,{C01:['education'],C02:'health'}),null));
test('duplicate ranked priority rejected',()=>assert.equal(validateAnswers(schema,{C01:['education','health'],C02:'education',C03:'education'}),null));
test('too many selections rejected',()=>assert.equal(validateAnswers(schema,{C01:['education','health','roads','water','jobs','digital']}),null));
test('exclusive option rejected in combination',()=>assert.equal(validateAnswers(schema,{C01:['education','unknown']}),null));
test('duplicate choices rejected',()=>assert.equal(validateAnswers(schema,{C01:['education','education']}),null));
test('oversized text rejected',()=>assert.equal(validateAnswers(schema,{J02:'x'.repeat(501)}),null));
test('empty response rejected',()=>assert.equal(validateAnswers(schema,{}),null));
test('draft API refuses writes',async()=>{const env={SURVEY_DB:{prepare:()=>({bind:()=>({first:async()=>({status:'draft',version_id:null})})})}};const req=new Request('https://example.test/api/survey/bhangaha/submit',{method:'POST'});const res=await surveyApi(req,env,new URL(req.url),{json:(body,status=200)=>new Response(JSON.stringify(body),{status})});assert.equal(res.status,409)});
test('missing database fails closed',async()=>{const req=new Request('https://example.test/api/survey/bhangaha');const res=await surveyApi(req,{},new URL(req.url),{json:(body,status=200)=>new Response(JSON.stringify(body),{status})});assert.equal(res.status,503)});

test('valid budget allocation',()=>assert.ok(validateAnswers(schema,{G01:{b1:100,b2:0,b3:0,b4:0,b5:0,b6:0,b7:0,b8:0}})));
test('incomplete budget rejected',()=>assert.equal(validateAnswers(schema,{G01:{b1:95,b2:0,b3:0,b4:0,b5:0,b6:0,b7:0,b8:0}}),null));
test('service not used accepted',()=>assert.ok(validateAnswers(schema,{B04_1:'na'})));

const v2=JSON.parse(readFileSync(new URL('../../survey/bhangaha/questions-v2.json',import.meta.url)));
function fullResponse(priorities=['education','health']){
 const a={};
 for(const q of v2.questions){
  const opts=(q.options||[]).filter(o=>(!q.optionsFrom||(Array.isArray(a[q.optionsFrom])&&a[q.optionsFrom].includes(o.id)))&&(!q.excludeFrom||a[q.excludeFrom]!==o.id));
  if(!q.required||(q.whenPriority&&![a.C02,a.C03].includes(q.whenPriority))||(q.whenAnswered&&!a[q.whenAnswered])||(q.optionsFrom&&!opts.length))continue;
  a[q.id]=q.id==='C01'?priorities:q.type==='single'?opts[0].id:q.type==='multi'?[opts[0].id]:Object.fromEntries(opts.map((o,i)=>[o.id,i===0?100:0]));
 }
 return a;
}
test('v2 only changes required flags and version',()=>{assert.equal(v2.questions.filter(q=>q.required).length,58);assert.deepEqual({...v2,version:1,questions:v2.questions.map(q=>({...q,required:false}))},schema)});
test('v2 accepts complete applicable answers without text',()=>assert.ok(validateAnswers(v2,fullResponse())));
test('v2 rejects each omitted applicable mandatory answer',()=>{const a=fullResponse();for(const id of Object.keys(a)){const b={...a};delete b[id];assert.equal(validateAnswers(v2,b),null,id)}});
test('v2 rejects empty required multi',()=>assert.equal(validateAnswers(v2,{...fullResponse(),C01:[]}),null));
test('v2 rejects incomplete allocation',()=>{const a=fullResponse();assert.equal(validateAnswers(v2,{...a,G01:{...a.G01,b1:95}}),null)});
test('v2 skips inapplicable rankings and sectors',()=>{for(const p of [['education'],['unknown'],['other']])assert.ok(validateAnswers(v2,fullResponse(p)))});
test('v2 migration matches schema',()=>{const sql=readFileSync(new URL('../../migrations/survey/0003_questionnaire_v2.sql',import.meta.url),'utf8');assert.deepEqual(JSON.parse(sql.match(/,2,'(.*)',CURRENT_TIMESTAMP\)/s)[1].replaceAll("''","'")),v2)});
