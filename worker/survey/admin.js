import { aggregate } from './aggregate.mjs';
// Authenticated, no-store aggregate endpoint; never returns raw answers.
export async function surveySummary(env,json){
 if(!env.SURVEY_DB)return json({error:'Survey database unavailable'},503);
 const db=env.SURVEY_DB;
 const survey=await db.prepare('SELECT id,title,status FROM surveys WHERE slug=?').bind('bhangaha').first();
 if(!survey)return json({error:'Survey not found'},404);
 const versions=(await db.prepare('SELECT id,version_number,schema_json,published_at FROM survey_versions WHERE survey_id=? ORDER BY version_number DESC').bind(survey.id).all()).results||[];
 const summaries=[];
 for(const v of versions){
  const schema=JSON.parse(v.schema_json);
  const rows=(await db.prepare('SELECT answers_json,submitted_at FROM survey_responses WHERE survey_version_id=? AND is_test=0').bind(v.id).all()).results||[];
  const tests=await db.prepare('SELECT COUNT(*) AS count FROM survey_responses WHERE survey_version_id=? AND is_test=1').bind(v.id).first();
  summaries.push({version:v.version_number,published:Boolean(v.published_at),excludedTests:Number(tests.count),...aggregate(schema,rows)});
 }
 return json({analyticsVersion:2,title:survey.title,status:survey.status,versions:summaries,note:'Voluntary responses are not necessarily representative. Percentages use valid answers to each question. Conditional eligibility follows the published schema. Multiple selections may exceed 100%. Free text is counted but never disclosed. Dates are Nepal Standard Time.'});
}
