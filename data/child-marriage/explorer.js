/* Reveal a requested panel before following an in-page link. Keep deep links and history native. */
(()=>{'use strict';const tabs=[...document.querySelectorAll('[data-cm-tab]')],panels=[...document.querySelectorAll('.cm-panel')];const ids=new Set(panels.map(p=>p.id));
function panelFor(hash){return hash.startsWith('cm-source-')?'sources':ids.has(hash)?hash:null}
function show(id){if(!ids.has(id))return;panels.forEach(p=>p.hidden=p.id!==id);tabs.forEach(t=>{if(t.dataset.cmTab===id)t.setAttribute('aria-current','location');else t.removeAttribute('aria-current')})}
function sync(initial=false){const hash=location.hash.slice(1);const id=panelFor(hash);if(id)show(id);else if(initial||!hash)show('overview');if(id&&hash.startsWith('cm-source-'))requestAnimationFrame(()=>document.getElementById(hash)?.scrollIntoView({block:'start'}))}
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const link=e.target.closest?.('a[href^="#"]');if(!link)return;const hash=link.getAttribute('href').slice(1),id=panelFor(hash);if(id)show(id)});
window.addEventListener('hashchange',()=>sync());sync(true);})();
