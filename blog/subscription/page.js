(() => {
  'use strict';
  const copy={
    en:{toggle:'नेपाली',back:'← Blog',loading:'Loading subscription form…',unavailable:'Subscriptions are temporarily unavailable. Please check back later.',manage:'Email subscription',confirmTitle:'Confirm subscription',unsubscribeTitle:'Unsubscribe',confirmExplain:'Confirm that you want to receive new article emails.',unsubscribeExplain:'Stop receiving new article emails.',waiting:'Please wait…',confirmed:'Subscription confirmed.',unsubscribed:'Unsubscribe request completed.',confirmedExplain:'Thank you. You are subscribed to new articles from DeepakKarn.com.',unsubscribedExplain:'You can subscribe again at any time.',error:'Request failed. The link may have expired.',badLink:'Please use the complete link in your email.'},
    ne:{toggle:'English',back:'← ब्लग',loading:'सदस्यता फारम खुल्दैछ…',unavailable:'हाल सदस्यता लिन उपलब्ध छैन। कृपया पछि फेरि प्रयास गर्नुहोस्।',manage:'इमेल सदस्यता',confirmTitle:'सदस्यता पुष्टि गर्नुहोस्',unsubscribeTitle:'सदस्यता रद्द गर्नुहोस्',confirmExplain:'नयाँ लेखहरू इमेलमा प्राप्त गर्न सदस्यता पुष्टि गर्नुहोस्।',unsubscribeExplain:'नयाँ लेखका इमेलहरू बन्द गर्न सदस्यता रद्द गर्नुहोस्।',waiting:'कृपया पर्खनुहोस्…',confirmed:'सदस्यता पुष्टि भयो।',unsubscribed:'सदस्यता रद्द गर्ने अनुरोध पूरा भयो।',confirmedExplain:'धन्यवाद। अब तपाईंले DeepakKarn.com का नयाँ लेखहरू इमेलमा प्राप्त गर्नुहुनेछ।',unsubscribedExplain:'तपाईंले जुनसुकै बेला फेरि सदस्यता लिन सक्नुहुन्छ।',error:'प्रक्रिया पूरा भएन। लिङ्कको म्याद सकिएको हुन सक्छ।',badLink:'कृपया इमेलमा आएको पूरा लिङ्क प्रयोग गर्नुहोस्।'}
  };
  const fragment=location.hash,match=fragment.match(/^#(confirm|unsubscribe)=([a-f0-9]{64})$/);
  // Never retain a token in the URL or send it until the reader explicitly clicks.
  if(fragment)history.replaceState(null,'',location.pathname+location.search);
  const byId=id=>document.getElementById(id),button=byId('action'),status=byId('status'),explain=byId('explain'),title=byId('title'),availability=byId('availability'),form=byId('newsletter-form');
  let language='en',state='',availabilityState='loading';
  try{if(localStorage.getItem('dk-language')==='ne')language='ne'}catch{}
  const selected=new URLSearchParams(location.search).get('lang');
  if(selected==='en'||selected==='ne')language=selected;
  const kind=match?.[1],token=match?.[2],isConfirm=kind==='confirm';
  function paint(){
    document.documentElement.lang=language;
    const t=copy[language];
    byId('language').textContent=t.toggle;byId('back-to-blog').textContent=t.back;
    if(!fragment){availability.textContent=availabilityState?t[availabilityState]:'';return}
    if(!match){title.textContent=t.manage;explain.textContent=t.badLink;return}
    title.textContent=state==='success'?(isConfirm?t.confirmed:t.unsubscribed):(isConfirm?t.confirmTitle:t.unsubscribeTitle);
    explain.textContent=state==='success'?(isConfirm?t.confirmedExplain:t.unsubscribedExplain):(isConfirm?t.confirmExplain:t.unsubscribeExplain);
    button.textContent=isConfirm?t.confirmTitle:t.unsubscribeTitle;
    status.textContent=state==='waiting'?t.waiting:state==='error'?t.error:'';
  }
  byId('language').addEventListener('click',()=>{language=language==='ne'?'en':'ne';try{localStorage.setItem('dk-language',language)}catch{}paint()});
  if(!fragment){
    byId('signup').hidden=false;form.setAttribute('data-newsletter','');
    // The reused newsletter component owns the form and checks the API; report its result without a second fetch.
    form.addEventListener('newsletter:availability',event=>{availabilityState=event.detail.enabled?'':'unavailable';paint()});
    paint();return;
  }
  byId('manage').hidden=false;paint();
  if(!match)return;
  byId('language').hidden=false;button.hidden=false;
  button.addEventListener('click',async()=>{
    button.disabled=true;state='waiting';paint();
    try{
      const response=await fetch('/api/newsletter/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
      if(!response.ok)throw Error();
      try{
        if(isConfirm)localStorage.setItem('dk-newsletter-prompt',JSON.stringify({hide:true}));
        else localStorage.removeItem('dk-newsletter-prompt');
      }catch{}
      state='success';button.hidden=true;paint();
    }catch{state='error';button.disabled=false;paint()}
  });
})();
