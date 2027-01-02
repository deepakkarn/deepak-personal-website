(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const api=async(path,data)=>{
    const res=await fetch('/api/portal/newsletter/'+path,{credentials:'same-origin',cache:'no-store',...(data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})});
    const payload=await res.json().catch(()=>({}));if(!res.ok)throw Error(payload.error||'Request failed');return payload;
  };
  const el=(tag,text='',className='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n};
  const date=n=>n?new Date(n*1000).toLocaleString('en-GB',{timeZone:'Asia/Kathmandu',dateStyle:'medium',timeStyle:'short'}):'—';
  const contentIds=['nl-subscriber-content','nl-publish-content','nl-history-content','nl-preview-panel','nl-setup'];
  let data=null,section='',generation=0,revision=0,busy=false,preview=null;
  let selected=new Set(),recipients=new Set();
  const compose=$('nl-compose');
  function message(text,success=false){const id=section==='publishing'?'nl-publish-status':section==='email-history'?'nl-history-status':'nl-subscribers-status';const node=$(id);node.textContent=text;node.classList.toggle('success',success)}
  function clear(){
    generation++;section='';data=null;preview=null;selected.clear();recipients.clear();
    for(const id of contentIds)$(id).hidden=true;
    for(const id of ['nl-summary','nl-subscriber-rows','nl-recipient-list','nl-email-preview','nl-preview-recipients','nl-history-rows','nl-group','nl-filter-group','nl-audience-group'])$(id).replaceChildren();
    compose.reset();compose.elements.post.replaceChildren();
    for(const id of ['nl-publish-status','nl-subscribers-status','nl-history-status','nl-config','nl-selected-count','nl-recipient-count','nl-preview-count'])$(id).textContent='';
    for(const id of ['nl-search','nl-recipient-search'])$(id).value='';
    $('nl-status-filter').value='all';
    document.querySelector('input[name="nl-audience"][value="all"]').checked=true;
  }
  function option(select,value,title){const o=el('option',title);o.value=value;select.append(o)}
  function populateGroup(select,all=false){
    const prev=select.value;select.replaceChildren();
    if(all)option(select,'','All groups');
    for(const group of data.groups)option(select,String(group.id),group.name);
    if([...select.options].some(o=>o.value===prev))select.value=prev;
  }
  const inGroup=(id,group)=>data.members.some(m=>m.subscriber_id===id&&m.group_id===Number(group));
  const subscriberGroups=id=>data.groups.filter(g=>inGroup(id,g.id)).map(g=>g.name).join(', ')||'—';
  function visibleSubscribers(){
    const query=$('nl-search').value.toLowerCase(),status=$('nl-status-filter').value,group=$('nl-filter-group').value;
    return data.subscribers.filter(s=>(s.email.toLowerCase().includes(query)||s.name?.toLowerCase().includes(query))&&(status==='all'||s.status===status)&&(!group||inGroup(s.id,group)));
  }
  function checkbox(id,set,where,label,change){
    const input=el('input');input.type='checkbox';input.checked=set.has(id);input.setAttribute('aria-label',label);
    input.addEventListener('change',()=>{input.checked?set.add(id):set.delete(id);change()});where.append(input);return input;
  }
  function makeRow(values){const tr=el('tr');for(const value of values)tr.append(el('td',String(value??'—')));return tr}
  function renderSubscribers(){
    if(!data)return;
    const counts=$('nl-summary');counts.replaceChildren();
    for(const [name,n] of [['Active',data.subscribers.filter(s=>s.status==='active').length],['Pending',data.subscribers.filter(s=>s.status==='pending').length],['Unsubscribed / suppressed',data.subscribers.filter(s=>['unsubscribed','suppressed'].includes(s.status)).length]]){
      const card=el('div','','summary-card');card.append(el('strong',String(n)),el('span',name));counts.append(card);
    }
    populateGroup($('nl-group'));populateGroup($('nl-filter-group'),true);
    const list=$('nl-subscriber-rows');list.replaceChildren();
    const visible=visibleSubscribers();
    for(const s of visible){
      const method=s.status==='pending'?'—':s.admin_approved_at?'Admin approved · '+date(s.admin_approved_at):s.confirmed_at?'Email confirmed · '+date(s.confirmed_at):'—';
      const tr=makeRow([s.name?s.name+" · "+s.email:s.email,s.status,method,s.sent,subscriberGroups(s.id)]);
      if(s.status==='pending' && s.pending_request){
        const button=el('button','Verify & activate','secondary-button');
        button.type='button';
        button.setAttribute('aria-label','Verify & activate '+s.email);
        button.disabled=!data.enabled;
        button.onclick=async()=>{
          if(busy||!confirm('Verify & activate '+s.email+'?\n\nOnly continue if the reader directly confirmed this address and asked to receive blog emails. This records admin approval, not inbox verification. No email will be sent now.'))return;
          button.disabled=true;
          await mutate('verify',{id:s.id,email:s.email,pendingRequest:s.pending_request,consentConfirmed:true},'Subscriber activated by admin. No email sent.');
          if(button.isConnected)button.disabled=!data?.enabled;
        };
        tr.cells[1].append(el('br'),button);
      }else if(s.status==='pending'){
        tr.cells[2].textContent='Email confirmation required';
      }
      const td=el('td');checkbox(s.id,selected,td,'Select '+s.email,renderSelected);tr.prepend(td);list.append(tr);
    }
    if(!visible.length){const tr=el('tr'),td=el('td','No matching subscribers.');td.colSpan=6;tr.append(td);list.append(tr)}
    renderSelected();
  }
  function renderSelected(){
    $('nl-selected-count').textContent=selected.size+' selected';
    for(const id of ['nl-add-members','nl-remove-members'])$(id).disabled=busy||!selected.size||!$('nl-group').value;
  }
  function resetPreview(){
    revision++;preview=null;$('nl-preview-panel').hidden=true;$('nl-send').disabled=true;$('nl-email-preview').replaceChildren();$('nl-preview-recipients').replaceChildren();
  }
  function draft(){
    const form=compose.elements;
    return {post:form.post.value,language:form.language.value,subject:form.subject.value.trim(),message:form.message.value.trim()};
  }
  function defaultSubject(){
    const d=draft(),article=data?.posts.find(p=>p.url===d.post);
    if(article)compose.elements.subject.value=article.title[d.language];
    resetPreview();
  }
  function active(){return data?.subscribers.filter(s=>s.status==='active')||[]}
  function visibleRecipients(){const query=$('nl-recipient-search').value.toLowerCase();return active().filter(s=>s.email.toLowerCase().includes(query))}
  const mode=()=>document.querySelector('input[name="nl-audience"]:checked')?.value||'all';
  function ids(){
    if(mode()==='selected')return active().filter(s=>recipients.has(s.id)).map(s=>s.id);
    if(mode()==='group')return active().filter(s=>inGroup(s.id,$('nl-audience-group').value)).map(s=>s.id);
    return active().map(s=>s.id);
  }
  function renderRecipientCount(){
    const count=ids().length;$('nl-recipient-count').textContent=count+' active recipients selected. Previously sent or uncertain recipients are removed during preview.';
    $('nl-preview').disabled=busy||count>1000;
  }
  function renderRecipients(){
    if(!data)return;
    $('nl-individual-picker').hidden=mode()!=='selected';$('nl-group-picker').hidden=mode()!=='group';
    const list=$('nl-recipient-list');list.replaceChildren();
    for(const s of visibleRecipients()){
      const label=el('label','','nl-choice');checkbox(s.id,recipients,label,'Select '+s.email,()=>{resetPreview();renderRecipientCount()});label.append(document.createTextNode(s.email));list.append(label);
    }
    if(!list.children.length)list.append(el('p','No active subscribers match.'));
    renderRecipientCount();
  }
  function renderPublishing(){
    const posts=compose.elements.post,previous=posts.value;posts.replaceChildren();
    for(const p of data.posts)option(posts,p.url,p.title.ne);
    if([...posts.options].some(o=>o.value===previous))posts.value=previous;
    populateGroup($('nl-audience-group'));
    if(!compose.elements.subject.value)defaultSubject();
    $('nl-test').disabled=busy||!data.testConfigured||!data.configured;
    renderRecipients();
  }
  function renderHistory(){
    const list=$('nl-history-rows');list.replaceChildren();
    for(const c of data.campaigns)list.append(makeRow([c.subject,date(c.created_at),c.status,c.requested,c.accepted,c.failed,c.uncertain,c.skipped]));
    if(!list.children.length){const tr=el('tr'),td=el('td','No announcements sent yet.');td.colSpan=8;tr.append(td);list.append(tr)}
  }
  function config(){
    $('nl-setup').hidden=false;$('nl-config').textContent=!data.initialized?'Initialize the additive newsletter tables first. Existing comments, likes and survey data are unchanged.':!data.configured?'Email or spam-verification configuration is missing. Set the existing Resend and Turnstile secrets in Cloudflare.':data.enabled?'Subscriptions and manual sending are enabled.':'Newsletter is initialized but disabled. Enable it when ready.';
    $('nl-initialize').hidden=data.initialized;$('nl-enable').hidden=!data.initialized||!data.configured;$('nl-enable').textContent=data.enabled?'Disable newsletter':'Enable newsletter';
    $('nl-enable').disabled=busy;
  }
  async function open(name){
    if(section!==name){clear();section=name}
    const g=++generation;message('Loading…');
    try{
      const response=await api('state');if(g!==generation)return;
      data=response;
      if(name==='subscribers'){config();$('nl-subscriber-content').hidden=!data.initialized;if(data.initialized)renderSubscribers()}
      if(name==='publishing'){$('nl-publish-content').hidden=!data.initialized;if(data.initialized)renderPublishing()}
      if(name==='email-history'){$('nl-history-content').hidden=!data.initialized;if(data.initialized)renderHistory()}
      if(!data.initialized&&name!=='subscribers')message('Initialize the newsletter in the Subscribers tab.');
      else if(name==='publishing'&&!data.enabled)message('Newsletter sending is disabled. Enable it in Subscribers after setup.');
      else message('');
    }catch(e){if(g===generation)message(e.message)}
  }
  async function mutate(path,payload,success){
    if(busy)return;busy=true;const g=generation;message('Saving…');
    try{await api(path,payload);if(g!==generation)return;const name=section;await open(name);if(section===name)message(success,true)}
    catch(e){if(g===generation)message(e.message)}
    finally{busy=false;if(data&&section==='subscribers'){config();renderSelected()}if(data&&section==='publishing'){renderRecipientCount();$('nl-test').disabled=!data.testConfigured||!data.configured}}
  }
  function renderPreview(d,result){
    preview={draft:d,ids:result.ids};const box=$('nl-email-preview');box.replaceChildren();
    const article=data.posts.find(p=>p.url===d.post),ne=d.language==='ne';
    box.append(el('p','Subject: '+d.subject),el('strong','DK.'));if(article.image){const img=el('img');img.src='/blog/'+article.image;img.alt='';box.append(img)}
    box.append(el('h4',article.title[d.language]),el('p',article.excerpt?.[d.language]||''));if(d.message)box.append(el('p',d.message));
    const read=el('a',ne?'पूरा लेख पढ्नुहोस्':'Read the full article','primary-button');read.href='/blog/'+article.url.replace(/\.html$/,'');read.target='_blank';read.rel='noopener';box.append(read,el('p','Deepak Kumar Karn · DeepakKarn.com'),el('p',ne?'सदस्यता रद्द गर्नुहोस्':'Unsubscribe (individual link included in actual email)'));
    const recipientList=$('nl-preview-recipients');recipientList.replaceChildren();
    for(const id of result.ids){const s=data.subscribers.find(r=>r.id===id);if(s)recipientList.append(el('p',s.email))}
    $('nl-preview-count').textContent=result.ids.length+' eligible recipients; '+result.excluded+' excluded (inactive, previously sent or uncertain).';
    $('nl-preview-panel').hidden=false;$('nl-send').disabled=!result.ids.length||!data.enabled||!data.configured||busy;
  }
  function exportCSV(){
    if(!data)return;
    const csv=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,m=>"'"+m).replace(/"/g,'""')+'"';
    const lines=[['Email','Name','Status','Subscribed','Email confirmed','Admin approved','Accepted emails','Groups'],...data.subscribers.map(s=>[s.email,s.name,s.status,date(s.created_at),date(s.confirmed_at),date(s.admin_approved_at),s.sent,subscriberGroups(s.id)])].map(row=>row.map(csv).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff',lines],{type:'text/csv;charset=utf-8'}));const link=el('a');link.href=url;link.download='deepakkarn-subscribers.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('nl-refresh').onclick=()=>open('subscribers');$('nl-history-refresh').onclick=()=>open('email-history');
  $('nl-initialize').onclick=()=>{if(confirm('Initialize new newsletter tables? Existing records will not be modified.'))void mutate('setup',{confirm:true},'Newsletter tables initialized.')};
  $('nl-enable').onclick=()=>{if(!data)return;const enabled=!data.enabled;if(confirm(enabled?'Enable public subscriptions and manual sending? No newsletter will be sent automatically.':'Disable public subscriptions and sending? Existing records are retained.'))void mutate('enable',{enabled},enabled?'Newsletter enabled.':'Newsletter disabled.')};
  $('nl-group-form').onsubmit=e=>{e.preventDefault();const name=e.target.elements.name.value.trim();if(name)void mutate('groups',{name},'Group saved.');e.target.reset()};
  $('nl-add-members').onclick=()=>mutate('members',{groupId:Number($('nl-group').value),ids:[...selected],add:true},'Group membership updated.');
  $('nl-remove-members').onclick=()=>mutate('members',{groupId:Number($('nl-group').value),ids:[...selected],add:false},'Group membership updated.');
  for(const id of ['nl-search','nl-status-filter','nl-filter-group'])$(id).addEventListener('input',renderSubscribers);
  $('nl-group').onchange=renderSelected;
  $('nl-select-visible').onclick=()=>{for(const s of visibleSubscribers())selected.add(s.id);renderSubscribers()};
  $('nl-clear-selection').onclick=()=>{selected.clear();renderSubscribers()};$('nl-export').onclick=exportCSV;
  compose.onsubmit=e=>e.preventDefault();
  compose.elements.post.onchange=defaultSubject;compose.elements.language.onchange=defaultSubject;compose.addEventListener('input',resetPreview);
  for(const radio of document.querySelectorAll('input[name="nl-audience"]'))radio.onchange=()=>{resetPreview();renderRecipients()};
  $('nl-audience-group').onchange=()=>{resetPreview();renderRecipientCount()};
  $('nl-recipient-search').oninput=renderRecipients;
  $('nl-recipient-select-visible').onclick=()=>{for(const s of visibleRecipients())recipients.add(s.id);resetPreview();renderRecipients()};
  $('nl-recipient-clear').onclick=()=>{recipients.clear();resetPreview();renderRecipients()};
  $('nl-preview').onclick=async ()=>{
    if(!data||busy||!compose.reportValidity())return;resetPreview();const d=draft(),chosen=ids(),g=generation,r=revision;
    if(chosen.length>1000){message('Select at most 1,000 recipients.');return}
    busy=true;renderRecipientCount();message('Preparing preview…');
    try{const result=await api('preview',{...d,ids:chosen});if(g!==generation||r!==revision)return;busy=false;renderPreview(d,result);message('Review email and recipient list.',true)}
    catch(e){if(g===generation)message(e.message)}
    finally{busy=false;if(data&&section==='publishing')renderRecipientCount()}
  };
  $('nl-test').onclick=async ()=>{
    if(!data||busy||!compose.reportValidity()||!confirm('Send a test copy to your existing private comment-notification address only?'))return;
    busy=true;const g=generation;$('nl-test').disabled=true;$('nl-send').disabled=true;message('Sending test…');
    try{const response=await api('test',{...draft(),confirm:true});if(g===generation)message(response.message,true)}
    catch(e){if(g===generation)message(e.message)}
    finally{busy=false;if(g===generation){$('nl-test').disabled=!data?.testConfigured||!data?.configured;$('nl-send').disabled=!preview?.ids.length||!data?.enabled||!data?.configured}}
  };
  $('nl-send').onclick=async ()=>{
    if(!data||busy||!preview?.ids.length||!data.enabled)return;const p=preview,count=p.ids.length;
    if(!confirm('Send this article to exactly '+count+' active subscriber'+(count===1?'':'s')+'? This cannot be undone.'))return;
    busy=true;resetPreview();$('nl-test').disabled=true;renderRecipientCount();const g=generation;message('Sending announcement…');
    try{const result=await api('send',{...p.draft,ids:p.ids,confirmedCount:count,confirm:true});if(g===generation){await open('publishing');if(section==='publishing')message('Accepted: '+result.accepted+' · Failed: '+result.failed+' · Uncertain: '+result.uncertain+' · Skipped: '+result.skipped+'. See Email History.',result.status==='complete')}}
    catch(e){if(g===generation)message(e.message+' Review Email History before retrying.')}
    finally{busy=false;if(data&&section==='publishing'){renderRecipientCount();$('nl-test').disabled=!data.testConfigured||!data.configured}}
  };
  window.DKNewsletter={open,clear};
})();
