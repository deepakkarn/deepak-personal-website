(() => {
  const match=location.hash.match(/^#(confirm|unsubscribe)=([a-f0-9]{64})$/);
  // Remove the token from the address bar; do not transmit it until the reader clicks.
  history.replaceState(null,'',location.pathname);
  const button=document.querySelector('#action'),status=document.querySelector('#status'),explain=document.querySelector('#explain');
  if(!match){explain.textContent='सही इमेल लिङ्क प्रयोग गर्नुहोस्। Please use the link in your email.';return}
  const [,kind,token]=match,confirm=kind==='confirm';
  explain.textContent=confirm?'नयाँ लेखहरू इमेलमा प्राप्त गर्न सदस्यता पुष्टि गर्नुहोस्। Confirm that you want to receive new article emails.':'नयाँ लेखका इमेलहरू बन्द गर्न सदस्यता रद्द गर्नुहोस्। Stop receiving new article emails.';
  button.hidden=false;button.textContent=confirm?'पुष्टि गर्नुहोस् / Confirm subscription':'सदस्यता रद्द गर्नुहोस् / Unsubscribe';
  button.addEventListener('click',async ()=>{
    button.disabled=true;status.textContent='कृपया पर्खनुहोस् / Please wait…';
    try{
      const r=await fetch('/api/newsletter/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
      if(!r.ok)throw Error();
      status.textContent=confirm?'सदस्यता पुष्टि भयो। Subscription confirmed.':'सदस्यता रद्द गर्ने अनुरोध पूरा भयो। Unsubscribe request completed.';button.hidden=true;
    }catch{status.textContent='प्रक्रिया पूरा भएन। लिङ्कको म्याद सकिएको हुन सक्छ। Request failed; the link may have expired.';button.disabled=false}
  });
})();
