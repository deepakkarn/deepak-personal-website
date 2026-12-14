// Private aggregate civic research. No individual-level export.
export async function surveySummary(env,json){
  if(!env.SURVEY_DB)return json({error:'Survey database unavailable'},503);
  const db=env.SURVEY_DB;
  const survey=await db.prepare('SELECT id,title,status FROM surveys WHERE slug=?').bind('bhangaha').first();
  if(!survey)return json({error:'Survey not found'},404);
  const versions=(await db.prepare('SELECT id,version_number,schema_json,published_at FROM survey_versions WHERE survey_id=? ORDER BY version_number DESC').bind(survey.id).all()).results||[];
  const summaries=[];
  for(const v of versions){
    const schema=JSON.parse(v.schema_json);
    const total=await db.prepare('SELECT COUNT(*) AS total FROM survey_responses WHERE survey_version_id=? AND is_test=0').bind(v.id).first();
    const counts=(await db.prepare("SELECT j.value AS id,COUNT(*) AS count FROM survey_responses r,json_each(r.answers_json,'$.C01') j WHERE r.survey_version_id=? AND r.is_test=0 GROUP BY j.value ORDER BY count DESC").bind(v.id).all()).results||[];
    const denom=await db.prepare("SELECT COUNT(*) AS count FROM survey_responses WHERE survey_version_id=? AND is_test=0 AND json_array_length(answers_json,'$.C01')>0").bind(v.id).first();
    const options=schema.questions.find(q=>q.id==='C01')?.options||[];
    const map=new Map(counts.map(c=>[c.id,Number(c.count)]));
    summaries.push({version:v.version_number,published:Boolean(v.published_at),total:Number(total.total),priorityRespondents:Number(denom.count),priorities:options.map(o=>({id:o.id,label:o.label,count:map.get(o.id)||0})).sort((a,b)=>b.count-a.count)});
  }
  return json({title:survey.title,status:survey.status,versions:summaries,note:'Voluntary responses are not necessarily representative of all residents. Percentages use respondents answering the priority question. Multiple answers are permitted.'});
}
