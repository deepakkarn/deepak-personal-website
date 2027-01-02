import { SCHEMA, NAMES } from './schema.js';

const SITE = 'https://deepakkarn.com';
const FROM = 'Deepak Karn Blog <updates@notify.deepakkarn.com>';
const VERSION = 'blog-email-v1';
const BASE = '/api/portal/newsletter';
const TOKEN = /^[a-f0-9]{64}$/;
const POST = /^posts\/[a-z0-9][a-z0-9-]{0,90}\.html$/;
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const now = () => Math.floor(Date.now() / 1000);
const q = (db, sql, ...args) => db.prepare(sql).bind(...args);
const rows = async (db, sql, ...args) => (await q(db, sql, ...args).all()).results || [];
const one = (db, sql, ...args) => q(db, sql, ...args).first();
const run = (db, sql, ...args) => q(db, sql, ...args).run();
const cleanEmail = value => typeof value === 'string' && value.length <= 254 && EMAIL.test(value.trim()) ? value.trim().toLowerCase() : '';
const token = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2,'0')).join('');
async function hash(s) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validId = x => Number.isSafeInteger(x) && x > 0;
const listIds = x => Array.isArray(x) && x.length <= 1000 && x.every(validId) ? [...new Set(x)].sort((a,b)=>a-b) : null;
const failedStatus = e => e?.status === 429 || [400,401,403,404,422].includes(e?.status);
const providerMessage = e => e?.status ? 'Resend HTTP '+e.status : 'Resend response not confirmed';
const safeError = (json,error) => json({error},400);

async function settings(env) {
  try {
    const row=await one(env.BLOG_DB,'SELECT enabled FROM newsletter_settings WHERE id=1');
    return {initialized:Boolean(row),enabled:row?.enabled===1,configured:Boolean(env.RESEND_API_KEY && env.TURNSTILE_SECRET_KEY),testConfigured:Boolean(cleanEmail(env.BLOG_NOTIFY_TO))};
  } catch {
    return {initialized:false,enabled:false,configured:Boolean(env.RESEND_API_KEY && env.TURNSTILE_SECRET_KEY),testConfigured:Boolean(cleanEmail(env.BLOG_NOTIFY_TO))};
  }
}
const ready = s => s.initialized && s.enabled && s.configured;
async function resend(env,path,payload,key) {
  const response=await fetch('https://api.resend.com'+path,{
    method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},
    body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)
  });
  if(!response.ok){const e=new Error('Resend request failed');e.status=response.status;throw e;}
  return response.json();
}
const generic = 'If this address can be subscribed, a confirmation email will arrive. Check your inbox and spam folder.';
async function subscribe(request,env,helpers) {
  const {json,allowMutation,verifyTurnstile,bodyJson}=helpers;
  if(!allowMutation(request))return json({error:'Invalid request origin'},403);
  if(!ready(await settings(env)))return json({error:'Subscriptions are not available yet.'},503);
  const data=await bodyJson(request), email=cleanEmail(data?.email), lang=data?.language;
  const name=typeof data?.name==='string'?data.name.trim():'';
  if((data?.name!==undefined&&typeof data.name!=='string')||name.length>100||/[\x00-\x1f\x7f]/.test(name))
    return safeError(json,'Invalid name.');
  if(!email || data?.consent!==true || !['ne','en'].includes(lang) || typeof data.turnstileToken!=='string' || !data.turnstileToken || data.turnstileToken.length>2048)
    return safeError(json,'Valid email, consent and verification are required.');
  const verified=await verifyTurnstile(env,data.turnstileToken,request);
  if(!verified.success)return safeError(json,'Verification failed. Please try again.');
  const db=env.BLOG_DB,t=now();
  const existing=await one(db,'SELECT status FROM newsletter_subscribers WHERE email=?',email);
  if(existing?.status==='active'||existing?.status==='suppressed')return json({ok:true,message:generic});
  // Reserve a send atomically; cap confirmations to protect the shared transactional quota.
  const attempt=await run(db,`INSERT INTO newsletter_signup_attempts(email,created_at)
    SELECT ?,? WHERE (SELECT COUNT(*) FROM newsletter_signup_attempts WHERE email=? AND created_at>?)=0
    AND (SELECT COUNT(*) FROM newsletter_signup_attempts WHERE created_at>?)<30`,email,t,email,t-900,t-86400);
  if(!attempt.meta.changes)return json({ok:true,message:generic});
  // Delete only expired anti-abuse records, not subscriptions or delivery history.
  await run(db,'DELETE FROM newsletter_signup_attempts WHERE created_at<?',t-172800);
  const code=token(),digest=await hash(code);
  const signup=db.prepare(`INSERT INTO newsletter_subscribers(email,status,language,created_at,verify_hash,verify_expires,unsubscribe_token,consent_version)
    VALUES(?,'pending',?,?,?,?,?,?)
    ON CONFLICT(email) DO UPDATE SET status='pending',language=excluded.language,verify_hash=excluded.verify_hash,
    verify_expires=excluded.verify_expires,consent_version=excluded.consent_version
    WHERE newsletter_subscribers.status IN ('pending','unsubscribed')`).bind(email,lang,t,digest,t+86400,token(),VERSION);
  // Upgrade existing installations atomically. Only this pending token may change a name.
  const [,result]=await db.batch([
    db.prepare(NAMES),signup,
    db.prepare(`DELETE FROM newsletter_names WHERE subscriber_id IN
      (SELECT id FROM newsletter_subscribers WHERE verify_hash=?)`).bind(digest),
    db.prepare(`INSERT INTO newsletter_names(subscriber_id,name)
      SELECT id,? FROM newsletter_subscribers WHERE verify_hash=? AND ?<>''`).bind(name,digest,name)
  ]);
  if(!result.meta.changes)return json({ok:true,message:generic});
  const link=SITE+'/blog/subscription/#confirm='+code;
  const subject=lang==='ne'?'इमेल सदस्यता पुष्टि गर्नुहोस्':'Confirm your DeepakKarn.com subscription';
  const text=lang==='ne'?'नयाँ लेखहरू इमेलमा प्राप्त गर्न सदस्यता पुष्टि गर्नुहोस्। यो लिङ्क २४ घण्टासम्म मान्य छ। अनुरोध गर्नुभएको होइन भने यो इमेल बेवास्ता गर्नुहोस्।':'Confirm that you want to receive new article emails. This link expires in 24 hours. If you did not request this, ignore this email.';
  try { await resend(env,'/emails',{from:FROM,to:[email],subject,text:text+'\n\n'+link,html:'<p>'+esc(text)+'</p><p><a href="'+link+'">'+esc(subject)+'</a></p>'},'newsletter-confirm/'+digest); }
  catch(e){return json({error:'Confirmation could not be sent. Please try again later.'},503);}
  return json({ok:true,message:generic},202);
}
async function confirm(request,env,{json,allowMutation,bodyJson}) {
  if(!allowMutation(request))return json({error:'Invalid request origin'},403);
  if(!ready(await settings(env)))return json({error:'Subscriptions are not available yet.'},503);
  const data=await bodyJson(request);
  if(typeof data?.token!=='string'||!TOKEN.test(data.token))return safeError(json,'Invalid or expired confirmation link.');
  const result=await run(env.BLOG_DB,`UPDATE newsletter_subscribers SET status='active',confirmed_at=?,opted_out_at=NULL,verify_hash=NULL,verify_expires=NULL
    WHERE verify_hash=? AND verify_expires>=? AND status='pending'`,now(),await hash(data.token),now());
  return result.meta.changes?json({ok:true}):safeError(json,'Invalid, expired or already used confirmation link.');
}
async function unsubscribe(request,env,url,{json,allowMutation,bodyJson}) {
  // RFC 8058 one-click POST from a mail provider OR explicit same-origin browser interaction.
  // GET does not mutate, so email security/link scanners cannot unsubscribe inadvertently.
  const query=url.searchParams.get('token');
  if(request.method==='GET'&&query&&TOKEN.test(query))
    return new Response(null,{status:303,headers:{Location:SITE+'/blog/subscription/#unsubscribe='+query,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  let code;
  if(allowMutation(request)){code=(await bodyJson(request))?.token;}
  else if((request.headers.get('Content-Type')||'').startsWith('application/x-www-form-urlencoded')){
    const raw=await request.text();
    if(raw.length>128||new URLSearchParams(raw).get('List-Unsubscribe')!=='One-Click')return json({error:'Invalid unsubscribe request'},403);
    code=query;
  }
  if(typeof code!=='string'||!TOKEN.test(code))return safeError(json,'Invalid unsubscribe link.');
  await run(env.BLOG_DB,`UPDATE newsletter_subscribers SET status='unsubscribed',opted_out_at=?,verify_hash=NULL,verify_expires=NULL
    WHERE unsubscribe_token=? AND status IN ('active','pending')`,now(),code);
  return json({ok:true});
}

export async function publicNewsletter(request,env,url,helpers) {
  const {json}=helpers;
  try{
    if(url.pathname==='/api/newsletter/status'&&request.method==='GET')return json({enabled:ready(await settings(env))});
    if(url.pathname==='/api/newsletter/subscribe'&&request.method==='POST')return await subscribe(request,env,helpers);
    if(url.pathname==='/api/newsletter/confirm'&&request.method==='POST')return await confirm(request,env,helpers);
    if(url.pathname==='/api/newsletter/unsubscribe')return await unsubscribe(request,env,url,helpers);
    return json({error:'Not found'},404);
  }catch{return json({error:'Newsletter temporarily unavailable.'},503);}
}

// The registry is author-maintained and parsed as JSON, never evaluated as JS.
export async function publishedPosts(request,env) {
  const response=await env.ASSETS.fetch(new Request(new URL('/blog/posts.js',request.url)));
  if(!response.ok)throw Error('Blog registry unavailable');
  const source=await response.text(),marker='window.DK_BLOG_POSTS = ',at=source.lastIndexOf(marker);
  if(at<0)throw Error('Blog registry unavailable');
  const entries=JSON.parse(source.slice(at+marker.length).trim().replace(/;$/,''));
  return entries.filter(p=>POST.test(p.url)&&typeof p.title?.ne==='string'&&typeof p.title?.en==='string')
    .map(p=>({url:p.url,image:typeof p.image==='string'&&/^assets\/[a-zA-Z0-9/_-]+\.(?:png|jpe?g|webp|avif)$/.test(p.image)&&!p.image.includes('..')?p.image:null,
      title:p.title,excerpt:p.excerpt||{},date:p.date}));
}
function compose(input,posts) {
  const article=posts.find(p=>p.url===input?.post),language=input?.language;
  const subject=typeof input?.subject==='string'?input.subject.trim():'';
  const message=typeof input?.message==='string'?input.message.trim():'';
  if(!article||!['ne','en'].includes(language)||!subject||subject.length>250||/[\r\n]/.test(subject)||message.length>2000)return null;
  return {article,subject,message,language};
}
export function emailContent(draft,subscriber=null,test=false) {
  const {article,subject,message,language}=draft,ne=language==='ne';
  const title=article.title[language],excerpt=String(article.excerpt?.[language]||'');
  const articleURL=SITE+'/blog/'+article.url.replace(/\.html$/,'');
  const unsubscribeURL=subscriber?SITE+'/blog/subscription/#unsubscribe='+subscriber.unsubscribe_token:null;
  const unsubscribeHeader=subscriber?SITE+'/api/newsletter/unsubscribe?token='+subscriber.unsubscribe_token:null;
  const unsubscribeLabel=ne?'सदस्यता रद्द गर्नुहोस्':'Unsubscribe';
  const read=ne?'पूरा लेख पढ्नुहोस्':'Read the full article';
  const footer=ne?'तपाईंले नयाँ लेख इमेलमा प्राप्त गर्न सहमति दिनुभएको हुनाले यो इमेल प्राप्त गर्नुभएको हो।':'You are receiving this because you confirmed your subscription to new articles.';
  const html='<div style="max-width:620px;margin:auto;font-family:Arial,sans-serif;color:#17334a;line-height:1.65;padding:20px;background:#fbf7f0"><div style="font-weight:bold;font-size:28px">DK<span style="color:#b78c38">.</span></div><hr style="border:0;border-top:1px solid #d8cdbb">'+
    (article.image?'<img src="'+SITE+'/blog/'+esc(article.image)+'" width="580" alt="" style="width:100%;height:auto;border-radius:6px">':'')+
    '<h1 style="font-size:24px">'+esc(title)+'</h1><p>'+esc(excerpt)+'</p>'+
    (message?'<p>'+esc(message).replace(/\n/g,'<br>')+'</p>':'')+
    '<p><a href="'+esc(articleURL)+'" style="display:inline-block;padding:12px 20px;background:#17334a;color:white;border-radius:5px;text-decoration:none">'+read+'</a></p>'+
    '<hr style="border:0;border-top:1px solid #d8cdbb"><p>Deepak Kumar Karn · <a href="'+SITE+'">DeepakKarn.com</a></p>'+
    '<p style="font-size:12px">'+(test?'TEST EMAIL — no subscribers were contacted.':esc(footer)+' · '+(unsubscribeURL?'<a href="'+unsubscribeURL+'">'+unsubscribeLabel+'</a>':unsubscribeLabel))+'</p></div>';
  const text=[title,excerpt,message,read+': '+articleURL,'Deepak Kumar Karn',test?'TEST EMAIL — no subscribers were contacted.':footer,unsubscribeURL?unsubscribeLabel+': '+unsubscribeURL:''].filter(Boolean).join('\n\n');
  return {subject:test?'[TEST] '+subject:subject,html,text,...(subscriber?{headers:{'List-Unsubscribe':'<'+unsubscribeHeader+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}}:{})};
}
async function availableRecipients(db,post,ids) {
  return rows(db,`SELECT s.id,s.email,s.unsubscribe_token FROM newsletter_subscribers s
    WHERE s.status='active' AND s.id IN (SELECT value FROM json_each(?))
    AND NOT EXISTS (SELECT 1 FROM newsletter_deliveries d WHERE d.subscriber_id=s.id AND d.post=? AND d.status NOT IN ('failed','skipped'))
    ORDER BY s.id`,JSON.stringify(ids),post);
}
async function portalState(request,env) {
  const s=await settings(env);
  if(!s.initialized)return {...s,subscribers:[],groups:[],campaigns:[],posts:[]};
  const db=env.BLOG_DB;
  // Existing installations gain the approval log only on first admin use.
  const hasNames=await one(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='newsletter_names'");
  const nameColumn=hasNames?'(SELECT name FROM newsletter_names WHERE subscriber_id=s.id)':'NULL';
  const hasApprovals=await one(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='newsletter_admin_approvals'");
  const approval=hasApprovals
    ? "(SELECT a.approved_at FROM newsletter_admin_approvals a WHERE a.subscriber_id=s.id)"
    : 'NULL';
  const [subscribers,groups,members,campaigns,posts]=await Promise.all([
    rows(db,`SELECT s.id,s.email,${nameColumn} AS name,s.status,s.language,s.created_at,s.confirmed_at,s.opted_out_at,
      CASE WHEN s.status='pending' AND s.opted_out_at IS NULL AND s.verify_hash IS NOT NULL
        AND s.consent_version='${VERSION}' THEN s.verify_expires END AS pending_request,
      CASE WHEN s.confirmed_at IS NULL AND s.status!='pending' THEN ${approval} END AS admin_approved_at,
      (SELECT COUNT(*) FROM newsletter_deliveries d WHERE d.subscriber_id=s.id AND status IN ('accepted','delivered','delayed','bounced','complained')) AS sent
      FROM newsletter_subscribers s ORDER BY s.created_at DESC,s.id DESC LIMIT 5001`),
    rows(db,'SELECT id,name FROM newsletter_groups ORDER BY name'),
    rows(db,'SELECT group_id,subscriber_id FROM newsletter_group_members'),
    rows(db,`SELECT c.id,c.post,c.subject,c.created_at,c.status,c.requested,
      SUM(CASE WHEN d.status IN ('accepted','delivered','delayed','bounced','complained') THEN 1 ELSE 0 END) accepted,
      SUM(CASE WHEN d.status='delivered' THEN 1 ELSE 0 END) delivered,
      SUM(CASE WHEN d.status IN ('failed','bounced','complained') THEN 1 ELSE 0 END) failed,
      SUM(CASE WHEN d.status IN ('reserved','uncertain') THEN 1 ELSE 0 END) uncertain,
      SUM(CASE WHEN d.status='skipped' THEN 1 ELSE 0 END) skipped
      FROM newsletter_campaigns c LEFT JOIN newsletter_deliveries d ON d.campaign_id=c.id GROUP BY c.id ORDER BY c.created_at DESC LIMIT 100`),
    publishedPosts(request,env)
  ]);
  if(subscribers.length>5000)throw Error('Subscriber capacity exceeded');
  return {...s,subscribers,groups,members,campaigns,posts};
}
async function sendCampaign(env,draft,ids) {
  const db=env.BLOG_DB,post=draft.article.url,id=crypto.randomUUID(),t=now();
  // Atomic database reservation; a unique partial index blocks overlapping sends and uncertain retries.
  await db.batch([
    q(db,'INSERT INTO newsletter_campaigns(id,post,subject,message,language,created_at,status,requested) VALUES(?,?,?,?,?,?,\'preparing\',?)',id,post,draft.subject,draft.message,draft.language,t,ids.length),
    q(db,`INSERT OR IGNORE INTO newsletter_deliveries(campaign_id,post,subscriber_id,status,updated_at)
      SELECT ?,?,id,'reserved',? FROM newsletter_subscribers WHERE status='active' AND id IN (SELECT value FROM json_each(?))`,id,post,t,JSON.stringify(ids))
  ]);
  const reserved=await rows(db,'SELECT subscriber_id FROM newsletter_deliveries WHERE campaign_id=? ORDER BY subscriber_id',id);
  if(reserved.length!==ids.length){
    await run(db,"UPDATE newsletter_deliveries SET status='skipped',detail='Recipient set changed before sending' WHERE campaign_id=? AND status='reserved'",id);
    await run(db,"UPDATE newsletter_campaigns SET status='failed' WHERE id=?",id);
    return {conflict:true,id};
  }
  let accepted=0,failed=0,uncertain=0,skipped=0;
  for(let i=0;i<ids.length;i+=100){
    const batchIds=ids.slice(i,i+100);
    // Re-read active state directly before making a provider call.
    const active=await rows(db,`SELECT id,email,unsubscribe_token FROM newsletter_subscribers WHERE status='active'
      AND id IN (SELECT value FROM json_each(?)) ORDER BY id`,JSON.stringify(batchIds));
    const activeIds=new Set(active.map(s=>s.id));
    const inactive=batchIds.filter(subscriberId=>!activeIds.has(subscriberId));
    if(inactive.length){await run(db,"UPDATE newsletter_deliveries SET status='skipped',detail='No longer active',updated_at=? WHERE campaign_id=? AND status='reserved' AND subscriber_id IN (SELECT value FROM json_each(?))",now(),id,JSON.stringify(inactive));skipped+=inactive.length;}
    if(!active.length)continue;
    const batch=active.map(s=>({from:FROM,to:[s.email],...emailContent(draft,s)}));
    try {
      const response=await resend(env,'/emails/batch',batch,'newsletter/'+id+'/'+i);
      if(!Array.isArray(response.data)||response.data.length!==active.length||response.data.some(x=>typeof x.id!=='string'||!x.id))throw Error('Unexpected provider response');
      // The provider response is indexed in the same order as the strict batch request.
      await run(db,`UPDATE newsletter_deliveries SET status='accepted',provider_id=(SELECT json_extract(value,'$.provider') FROM json_each(?) WHERE json_extract(value,'$.subscriber')=subscriber_id),updated_at=? WHERE campaign_id=? AND status='reserved' AND subscriber_id IN (SELECT value FROM json_each(?))`,JSON.stringify(active.map((s,j)=>({subscriber:s.id,provider:response.data[j].id}))),now(),id,JSON.stringify(active.map(s=>s.id)));
      accepted+=active.length;
    } catch(e) {
      const result=failedStatus(e)?'failed':'uncertain';
      await run(db,"UPDATE newsletter_deliveries SET status=?,detail=?,updated_at=? WHERE campaign_id=? AND status='reserved' AND subscriber_id IN (SELECT value FROM json_each(?))",result,providerMessage(e),now(),id,JSON.stringify(active.map(s=>s.id)));
      if(result==='failed')failed+=active.length;else uncertain+=active.length;
      // Do not continue sending if a quota or provider failure occurred.
      const rest=ids.slice(i+100);
      if(rest.length){await run(db,"UPDATE newsletter_deliveries SET status='skipped',detail='Stopped after earlier batch error' WHERE campaign_id=? AND status='reserved' AND subscriber_id IN (SELECT value FROM json_each(?))",id,JSON.stringify(rest));skipped+=rest.length;}
      break;
    }
  }
  const status=uncertain?'uncertain':accepted===ids.length?'complete':accepted?'partial':'failed';
  await run(db,'UPDATE newsletter_campaigns SET status=? WHERE id=?',status,id);
  return {id,status,accepted,failed,uncertain,skipped};
}

// This handler is reachable ONLY after portal session authentication in worker/index.js.
// All portal mutations require same-origin JSON.
export async function portalNewsletter(request,env,url,helpers) {
  const {json,allowMutation,bodyJson}=helpers,db=env.BLOG_DB,path=url.pathname.slice(BASE.length);
  try{
    if(request.method==='GET'&&path==='/state')return json(await portalState(request,env));
    if(request.method!=='POST'||!allowMutation(request))return json({error:'Invalid request'},403);
    const data=await bodyJson(request);
    if(!data)return safeError(json,'Invalid request body.');
    if(path==='/setup'){
      if(data.confirm!==true)return safeError(json,'Setup confirmation required.');
      await db.batch(SCHEMA.map(sql=>db.prepare(sql)));
      return json(await settings(env));
    }
    const config=await settings(env);
    if(!config.initialized)return json({error:'Initialize the newsletter database first.'},503);
    if(path==='/enable'){
      if(typeof data.enabled!=='boolean'||data.enabled&&!config.configured)return safeError(json,'Resend and Turnstile must be configured first.');
      await run(db,'UPDATE newsletter_settings SET enabled=? WHERE id=1',data.enabled?1:0);
      return json(await settings(env));
    }
    if(path==='/verify'){
      if(!config.enabled)return json({error:'Enable the newsletter first.'},409);
      const {id,email,pendingRequest,consentConfirmed}=data;
      if(!validId(id)||!validId(pendingRequest)||!cleanEmail(email)||consentConfirmed!==true)
        return safeError(json,'Confirm the reader’s direct permission for this subscription.');
      // Bind approval to this request, including after link expiry. A newer signup,
      // opt-out, suppression or email confirmation invalidates the displayed row.
      const eligible=`id=? AND email=? AND status='pending' AND opted_out_at IS NULL
        AND verify_hash IS NOT NULL AND verify_expires=? AND consent_version=?`;
      const args=[id,email,pendingRequest,VERSION];
      await db.prepare(`CREATE TABLE IF NOT EXISTS newsletter_admin_approvals (
          subscriber_id INTEGER PRIMARY KEY REFERENCES newsletter_subscribers(id),
          approved_at INTEGER NOT NULL, request_expires INTEGER NOT NULL)`).run();
      const results=await db.batch([
        q(db,`INSERT INTO newsletter_admin_approvals(subscriber_id,approved_at,request_expires)
          SELECT id,?,verify_expires FROM newsletter_subscribers WHERE ${eligible}
          ON CONFLICT(subscriber_id) DO UPDATE SET approved_at=excluded.approved_at,
            request_expires=excluded.request_expires`,now(),...args),
        q(db,`UPDATE newsletter_subscribers SET status='active',confirmed_at=NULL,
          verify_hash=NULL,verify_expires=NULL WHERE ${eligible}`,...args)
      ]);
      if(!results[1].meta.changes)return json({error:'This request is no longer eligible. Refresh the subscriber list.'},409);
      return json({ok:true});
    }
    if(path==='/groups'){
      const name=typeof data.name==='string'?data.name.trim():'';
      if(!name||name.length>64)return safeError(json,'Group name must be 1–64 characters.');
      await run(db,'INSERT OR IGNORE INTO newsletter_groups(name) VALUES(?)',name);
      return json({ok:true});
    }
    if(path==='/members'){
      const ids=listIds(data.ids);
      if(!validId(data.groupId)||!ids||!ids.length||typeof data.add!=='boolean'||!await one(db,'SELECT id FROM newsletter_groups WHERE id=?',data.groupId))return safeError(json,'Invalid group or selection.');
      if(data.add)await run(db,'INSERT OR IGNORE INTO newsletter_group_members(group_id,subscriber_id) SELECT ?,id FROM newsletter_subscribers WHERE id IN (SELECT value FROM json_each(?))',data.groupId,JSON.stringify(ids));
      else await run(db,'DELETE FROM newsletter_group_members WHERE group_id=? AND subscriber_id IN (SELECT value FROM json_each(?))',data.groupId,JSON.stringify(ids));
      return json({ok:true});
    }
    const draft=compose(data,await publishedPosts(request,env));
    if(!draft)return safeError(json,'Choose a published article, language and valid email subject/message.');
    if(path==='/preview'){
      const ids=listIds(data.ids);if(!ids)return safeError(json,'Invalid recipient selection.');
      const eligible=await availableRecipients(db,draft.article.url,ids);
      return json({preview:emailContent(draft),ids:eligible.map(s=>s.id),excluded:ids.length-eligible.length});
    }
    if(path==='/test'){
      if(!config.configured||!config.testConfigured)return json({error:'The existing Resend key and BLOG_NOTIFY_TO are required.'},503);
      if(data.confirm!==true)return safeError(json,'Confirm the test email.');
      try{await resend(env,'/emails',{from:FROM,to:[cleanEmail(env.BLOG_NOTIFY_TO)],...emailContent(draft,null,true)},'newsletter-test/'+crypto.randomUUID());}
      catch(e){return json({error:providerMessage(e)},503);}
      return json({ok:true,message:'Resend accepted the test email to your configured notification address.'});
    }
    if(path==='/send'){
      if(!ready(config))return json({error:'Newsletter sending is disabled.'},503);
      const ids=listIds(data.ids);
      if(data.confirm!==true||!ids||!ids.length||data.confirmedCount!==ids.length)return safeError(json,'Review and confirm the exact recipient count.');
      const eligible=await availableRecipients(db,draft.article.url,ids);
      if(eligible.length!==ids.length)return json({error:'The recipient list changed. Preview it again before sending.'},409);
      const result=await sendCampaign(env,draft,ids);
      return result.conflict?json({error:'Recipients changed or another send is in progress. Preview again.'},409):json(result);
    }
    return json({error:'Not found'},404);
  }catch{return json({error:'Newsletter temporarily unavailable. If sending was in progress, review history before retrying.'},503);}
}
