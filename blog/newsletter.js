(() => {
  'use strict';
  const root=document.querySelector('[data-newsletter]');
  const path=location.pathname.replace(/\/index\.html$|\/$/,'')||'/';
  const isData=['/data','/data/elections','/data/child-marriage','/data/population'].includes(path);
  if(!root&&!isData&&path!=='/expressions')return;
  const copy={
    en:{name:'Name (optional)',skip:'Continue reading',already:'Already subscribed',close:'Close',title:'Get new articles by email',intro:'Receive an email when I share a new article.',email:'Email address',button:'Subscribe',consent:'I agree to receive new article emails from DeepakKarn.com.',note:'Your optional name is kept private. Your email is processed by Resend to deliver messages. Consent and sending records are kept privately for this service, including after unsubscribe to prevent unwanted duplicate sends. Unsubscribe anytime.',busy:'Sending confirmation…',done:'For new subscriptions, look for a confirmation email. Already subscribed? No further action is needed.',error:'Unable to subscribe right now. Please try again later.',verify:'Complete the spam verification to continue.'},
    ne:{name:'नाम (ऐच्छिक)',skip:'पढ्न जारी राख्नुहोस्',already:'मैले सदस्यता लिइसकेको छु',close:'बन्द गर्नुहोस्',title:'नयाँ लेखहरू इमेलमा पाउनुहोस्',intro:'नयाँ लेख प्रकाशित हुँदा इमेलमार्फत जानकारी प्राप्त गर्नुहोस्।',email:'इमेल ठेगाना',button:'सदस्यता लिनुहोस्',consent:'DeepakKarn.com का नयाँ लेखहरू इमेलमार्फत प्राप्त गर्न म सहमत छु।',note:'तपाईंको नाम गोप्य राखिन्छ। इमेल पठाउन Resend प्रयोग हुन्छ। अनावश्यक दोहोरो इमेल रोक्न सहमति र पठाइएको अभिलेख सदस्यता रद्द गरेपछि पनि निजी रूपमा राखिन्छ। जुनसुकै बेला सदस्यता रद्द गर्न सक्नुहुन्छ।',busy:'पुष्टि इमेल पठाउँदैछ…',done:'सदस्यता लिन मिल्ने ठेगाना भए पुष्टि इमेल आइपुग्नेछ। पहिल्यै सदस्यता लिइसक्नुभएको छ भने थप केही गर्नुपर्दैन।',error:'अहिले सदस्यता लिन सकिएन। पछि पुनः प्रयास गर्नुहोस्।',verify:'अगाडि बढ्न सुरक्षा प्रमाणीकरण पूरा गर्नुहोस्।'}
  };
  const lang=()=>document.documentElement.lang==='ne'?'ne':'en';
  const strings=()=>copy[lang()];
  const key='dk-newsletter-prompt',day=86400000;
  function preference(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
  function remember(value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
  function setupForm(root,popup=false){
    const titleId=popup?'nl-dialog-title':'newsletter-title';
    const heading=root.dataset.newsletterHeading==='h1'?'h1':'h2';
    root.innerHTML='<'+heading+' id="'+titleId+'" data-nl="title"></'+heading+'><p data-nl="intro"></p><form><div class="newsletter-row"><input type="text" name="name" maxlength="100" autocomplete="name"><input type="email" name="email" required maxlength="254" autocomplete="email"><button type="submit" disabled data-nl="button"></button></div><label class="newsletter-consent"><input type="checkbox" name="consent" required><span data-nl="consent"></span></label><p class="newsletter-note" data-nl="note"></p><div class="newsletter-spam" aria-label="Spam verification"></div><p class="newsletter-status" role="status" aria-live="polite"></p></form>';
    root.setAttribute('aria-labelledby',titleId);
    const form=root.querySelector('form'),email=form.elements.email,consent=form.elements.consent,button=form.querySelector('button'),host=form.querySelector('.newsletter-spam'),status=form.querySelector('.newsletter-status');
    let widget=null,verification='',busy=false,loading=false,state='';
    function translate(){
      const t=strings();root.querySelectorAll('[data-nl]').forEach(el=>{if(!el.dataset.personal)el.textContent=t[el.dataset.nl]});
      const name=form.elements.namedItem('name');
      name.placeholder=t.name;name.setAttribute('aria-label',t.name);
      email.placeholder=t.email;email.setAttribute('aria-label',t.email);status.textContent=state?t[state]:'';
    }
    function update(){button.disabled=busy||!form.checkValidity()||!verification}
    function setState(value){state=value;translate()}
    function mount(){
      if(!host.isConnected||widget!==null||!window.turnstile)return;
      try{widget=window.turnstile.render(host,{sitekey:'0x4AAAAAAGKEIxTMfCUHTMHe',size:'flexible',theme:'light',callback:t=>{verification=t;setState('');update()},'expired-callback':()=>{verification='';setState('verify');update()},'error-callback':()=>{verification='';setState('verify');update()}})}
      catch{setState('error')}
    }
    function loadVerification(){
      if(loading||widget!==null||!consent.checked)return;
      loading=true;
      if(window.turnstile){mount();return}
      let script=document.querySelector('script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]');
      const needsScript=!script;
      if(needsScript){script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true}
      script.addEventListener('load',mount,{once:true});script.addEventListener('error',()=>{loading=false;setState('error')},{once:true});
      if(needsScript)document.head.append(script);else if(window.turnstile)mount();
    }
    form.addEventListener('input',()=>{loadVerification();update()});
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(busy||!verification||!form.reportValidity())return;
      busy=true;setState('busy');update();
      try{
        const res=await fetch('/api/newsletter/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:form.elements.namedItem('name').value.trim(),email:email.value,consent:consent.checked,language:lang(),turnstileToken:verification})});
        if(!res.ok)throw Error();
        form.reset();setState('done');
        remember({until:Date.now()+30*day});
        if(popup){
          for(const child of form.children)if(child!==status)child.hidden=true;
          status.tabIndex=-1;status.focus();
        }
      }catch{setState('error')}
      finally{busy=false;verification='';if(widget!==null&&host.isConnected)window.turnstile?.reset(widget);update()}
    });
    const observer=new MutationObserver(translate);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    translate();
    return ()=>{
      if(widget!==null)window.turnstile?.remove?.(widget);
      observer.disconnect();host.replaceChildren();
    };
  }
  if(root)setupForm(root);
  const shownKey='dk-nl-shown';
  function suppressed(){
    const pref=preference();
    if(pref.hide||pref.until>Date.now())return true;
    try{if(sessionStorage.getItem(shownKey))return true}catch{}
    try{return document.cookie.split('; ').includes(shownKey+'=1')}catch{return false}
  }
  function markShown(){
    try{sessionStorage.setItem(shownKey,'1')}catch{}
    // A session-only flag coordinates tabs without a reader identifier.
    try{document.cookie=shownKey+'=1; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}catch{}
  }
  function visit(page){
    try{
      const pages=JSON.parse(sessionStorage.getItem('dk-nl-pages')||'[]');
      if(!pages.includes(page)&&pages.length<3){
        pages.push(page);
        sessionStorage.setItem('dk-nl-pages',JSON.stringify(pages));
      }
      return pages.length===3&&pages[2]===page;
    }catch{return false}
  }
  const edited=new Set();
  document.addEventListener('input',e=>{
    if(e.target.closest('form')&&!e.target.closest('.nl-prompt'))edited.add(e.target);
  });
  function available(){
    if(document.hidden||!document.hasFocus()||document.activeElement?.matches('input,textarea,select,[contenteditable],iframe')||
      document.querySelector('dialog[open],#menu-toggle[aria-expanded="true"]')||!getSelection()?.isCollapsed)return false;
    for(const el of document.querySelectorAll('[aria-modal="true"]'))if(el.getClientRects().length)return false;
    for(const el of edited){
      if(el.isConnected&&el.getClientRects().length&&(el.matches('input[type=checkbox],input[type=radio]')?el.checked:el.value))return false;
    }
    return !root||![...root.querySelectorAll('input')].some(el=>el.type==='checkbox'?el.checked:el.value);
  }
  function watch(){
    if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal||suppressed())return;
    const article=path.startsWith('/blog/posts/')&&document.querySelector('.blog-article #full-article');
    if(article){
      visit(path);
      function check(){
        if(suppressed()){window.removeEventListener('scroll',check);return}
        const rect=article.getBoundingClientRect();
        if(!rect.height||rect.top>innerHeight*.5-rect.height*.3||rect.bottom<innerHeight*.5||!available())return;
        window.removeEventListener('scroll',check);
        showPrompt(preference());
      }
      window.addEventListener('scroll',check,{passive:true});
      return;
    }
    const home=path==='/';
    const seconds=home?25:path==='/blog'?20:path==='/expressions'?30:path==='/author/deepak-kumar-karn'?30:isData?40:0;
    if(!seconds)return;
    let timer,remaining,started=null,current;
    function pause(){
      clearTimeout(timer);
      if(started!==null)remaining=Math.max(0,remaining-(performance.now()-started));
      started=null;
    }
    function resume(){
      pause();
      if(!current||document.hidden||!document.hasFocus()||suppressed())return;
      if(!remaining){
        if(available()){
          showPrompt(preference(),home);
          current=null;
          return;
        }
        remaining=1500;
      }
      started=performance.now();
      timer=setTimeout(resume,remaining);
    }
    function select(section){
      const page=section?'/#'+section:path;
      if(page===current)return;
      pause();
      current=page;
      if(section==='connect'){current=null;return}
      const delay=section==='home-data'?40:section?30:seconds;
      remaining=(visit(page)?10:delay)*1000;
      resume();
    }
    if(home){
      const fromHash=()=>document.getElementById(location.hash.slice(1))?.closest('details.split-disclosure')?.id;
      window.addEventListener('hashchange',()=>select(fromHash()));
      for(const panel of document.querySelectorAll('details.split-disclosure')){
        panel.addEventListener('toggle',()=>{
          if(panel.open)select(panel.id);
          else if(current==='/#'+panel.id||(!current&&panel.id==='connect'))select();
        });
      }
      select(fromHash());
    }else select();
    window.addEventListener('blur',pause);
    window.addEventListener('focus',resume);
    document.addEventListener('visibilitychange',resume);
    window.addEventListener('pagehide',pause);
    window.addEventListener('pageshow',resume);
  }
  function showPrompt(pref,home=false){
    const dialog=document.createElement('dialog'),t=strings();
    dialog.className='nl-prompt';
    dialog.setAttribute('aria-labelledby','nl-dialog-title');
    dialog.innerHTML=`<button type="button" class="nl-close" autofocus aria-label="${t.close}">×</button>
      <section class="newsletter-card"></section>
      <footer><button type="button" value="skip">${t.skip}</button>
      <button type="button" value="already">${t.already}</button></footer>`;
    const cleanup=setupForm(dialog.querySelector('section'),true);
    if(home){
      for(const el of dialog.querySelectorAll('[data-nl=title],[data-nl=intro],[data-nl=button]'))el.dataset.personal='1';
      const ne=lang()==='ne';
      dialog.querySelector('[data-nl=title]').textContent=ne?'मेरो लेखनसँग जोडिनुहोस्।':'Stay connected with my writing';
      dialog.querySelector('[data-nl=intro]').textContent=ne?'समाज, प्रविधि, विकास र सार्वजनिक जीवनबारे मेरा विचार, अनुभव र विश्लेषणहरू सिधै इमेलमा पाउनुहोस्।':'Get my essays on society, technology, development and public life in your inbox.';
      dialog.querySelector('[data-nl=button]').textContent=ne?'निःशुल्क सदस्यता लिनुहोस्':'Subscribe for free';
    }
    dialog.addEventListener('click',event=>{
      if(event.target.matches('button[type=button]'))dialog.close(event.target.value);
    });
    dialog.addEventListener('close',()=>{
      if(dialog.returnValue==='already')remember({hide:true});
      else if(!preference().hide&&!(preference().until>Date.now())){
        const count=(pref.count||0)+1;
        remember({count,until:Date.now()+(count>=3?30:3)*day});
      }
      cleanup();dialog.remove();
    },{once:true});
    document.body.append(dialog);
    dialog.showModal();
    markShown();
  }
  const reportAvailability=enabled=>{if(enabled){if(root)root.hidden=false;watch()}root?.dispatchEvent(new CustomEvent('newsletter:availability',{detail:{enabled}}))};
  fetch('/api/newsletter/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>reportAvailability(data?.enabled===true)).catch(()=>reportAvailability(false));
})();
