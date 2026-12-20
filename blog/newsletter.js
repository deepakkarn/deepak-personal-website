(() => {
  'use strict';
  const root=document.querySelector('[data-newsletter]');
  if(!root)return;
  const copy={
    en:{title:'Get new articles by email',intro:'Receive an email when I share a new article.',email:'Email address',button:'Subscribe',consent:'I agree to receive new article emails from DeepakKarn.com.',note:'Free subscription. Your email is processed by Resend to deliver messages. Consent and sending records are kept privately for this service, including after unsubscribe to prevent unwanted duplicate sends. Unsubscribe anytime.',busy:'Sending confirmation…',done:'If this address can be subscribed, a confirmation email will arrive. Please check your inbox and spam folder.',error:'Unable to subscribe right now. Please try again later.',verify:'Complete the spam verification to continue.'},
    ne:{title:'नयाँ लेखहरू इमेलमा पाउनुहोस्',intro:'नयाँ लेख प्रकाशित हुँदा इमेलमार्फत जानकारी प्राप्त गर्नुहोस्।',email:'इमेल ठेगाना',button:'सदस्यता लिनुहोस्',consent:'DeepakKarn.com का नयाँ लेखहरू इमेलमार्फत प्राप्त गर्न म सहमत छु।',note:'निःशुल्क सदस्यता। इमेल पठाउन Resend प्रयोग हुन्छ। अनावश्यक दोहोरो इमेल रोक्न सहमति र पठाइएको अभिलेख सदस्यता रद्द गरेपछि पनि निजी रूपमा राखिन्छ। जुनसुकै बेला सदस्यता रद्द गर्न सक्नुहुन्छ।',busy:'पुष्टि इमेल पठाउँदैछ…',done:'सदस्यता लिन मिल्ने ठेगाना भए पुष्टि इमेल आइपुग्नेछ। इनबक्स र स्पाम फोल्डर हेर्नुहोस्।',error:'अहिले सदस्यता लिन सकिएन। पछि पुनः प्रयास गर्नुहोस्।',verify:'अगाडि बढ्न सुरक्षा प्रमाणीकरण पूरा गर्नुहोस्।'}
  };
  const lang=()=>document.documentElement.lang==='ne'?'ne':'en';
  const strings=()=>copy[lang()];
  const heading=root.dataset.newsletterHeading==='h1'?'h1':'h2';
  root.innerHTML='<'+heading+' id="newsletter-title" data-nl="title"></'+heading+'><p data-nl="intro"></p><form><div class="newsletter-row"><input type="email" name="email" required maxlength="254" autocomplete="email"><button type="submit" disabled data-nl="button"></button></div><label class="newsletter-consent"><input type="checkbox" name="consent" required><span data-nl="consent"></span></label><p class="newsletter-note" data-nl="note"></p><div class="newsletter-spam" aria-label="Spam verification"></div><p class="newsletter-status" role="status" aria-live="polite"></p></form>';
  root.setAttribute('aria-labelledby','newsletter-title');
  const form=root.querySelector('form'),email=form.elements.email,consent=form.elements.consent,button=form.querySelector('button'),host=form.querySelector('.newsletter-spam'),status=form.querySelector('.newsletter-status');
  let widget=null,verification='',busy=false,loading=false,state='';
  function translate(){
    const t=strings();root.querySelectorAll('[data-nl]').forEach(el=>{el.textContent=t[el.dataset.nl]});
    email.placeholder=t.email;email.setAttribute('aria-label',t.email);status.textContent=state?t[state]:'';
  }
  function update(){button.disabled=busy||!form.checkValidity()||!verification}
  function setState(value){state=value;translate()}
  function mount(){
    if(widget!==null||!window.turnstile)return;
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
      const res=await fetch('/api/newsletter/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.value,consent:consent.checked,language:lang(),turnstileToken:verification})});
      if(!res.ok)throw Error();
      form.reset();setState('done');
    }catch{setState('error')}
    finally{busy=false;verification='';if(widget!==null)window.turnstile?.reset(widget);update()}
  });
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  translate();
  const reportAvailability=enabled=>{if(enabled)root.hidden=false;root.dispatchEvent(new CustomEvent('newsletter:availability',{detail:{enabled}}))};
  fetch('/api/newsletter/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>reportAvailability(data?.enabled===true)).catch(()=>reportAvailability(false));
})();
