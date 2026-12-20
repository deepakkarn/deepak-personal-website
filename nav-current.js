/* Shared navigation location indicator. Subpage semantics are also in HTML. */
(() => {
  'use strict';
  // Supply the shared link on older article and data templates too.
  for(const nav of document.querySelectorAll('.desktop-nav, #mobile-nav')){
    if(nav.querySelector('a[href="/engagement/"]'))continue;
    const after=nav.querySelector('a[data-i18n="navData"]');if(!after)continue;
    const link=document.createElement('a');link.href='/engagement/';link.dataset.i18n='navEngagement';after.after(link);
  }
  function translateEngagement(){let lang='en';try{if(localStorage.getItem('dk-language')==='ne')lang='ne'}catch{}document.querySelectorAll('a[data-i18n="navEngagement"]').forEach(a=>a.textContent=lang==='ne'?'नागरिक सहभागिता':'Citizen Engagement')}
  translateEngagement();document.getElementById('language-toggle')?.addEventListener('click',translateEngagement);document.addEventListener('dk:languagechange',translateEngagement);
  const links = [...document.querySelectorAll('.desktop-nav a[data-i18n], #mobile-nav a[data-i18n]')];
  const logo = document.querySelector('.site-header .wordmark');
  // Run after each page's own translator, including the navigation-only explorers.
  const languageButton = document.getElementById('language-toggle');
  function syncLabels() {
    const label = document.getElementById('language-label')?.textContent.trim();
    if (!label || !languageButton) return;
    const nepali = label === 'EN';
    const navigationOnly = /^\/(?:blog\/posts|data\/[^/]+)\//.test(location.pathname);
    const action = nepali
      ? (navigationOnly ? 'Switch navigation to English' : 'Switch to English')
      : (navigationOnly ? 'नेभिगेसन नेपालीमा बदल्नुहोस्' : 'नेपालीमा बदल्नुहोस्');
    languageButton.setAttribute('aria-label', label + ' · ' + action);
    languageButton.title = action;
    logo?.setAttribute('aria-label', nepali ? 'DK. मुख्य पृष्ठ, दीपक कुमार कर्ण' : 'DK. Home, Deepak Kumar Karn');
    document.querySelectorAll('.site-footer [data-i18n="navConnect"]').forEach(link => {
      link.textContent = nepali ? 'सम्पर्क' : 'Connect';
      link.lang = nepali ? 'ne' : 'en';
    });
  }
  document.addEventListener('DOMContentLoaded', syncLabels);
  document.addEventListener('click', event => {
    if (languageButton?.contains(event.target)) syncLabels();
  });
  syncLabels();
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const set = (key, kind) => {
    links.forEach(link => {
      if (link.dataset.i18n === key) link.setAttribute('aria-current', kind);
      else link.removeAttribute('aria-current');
    });
    if (logo) {
      if (path === '/' && key === 'navHome') logo.setAttribute('aria-current', 'page');
      else logo.removeAttribute('aria-current');
    }
  };
  if (/^\/blog(?:\/|$)/.test(path)) { set('navBlog', /^\/blog\/?$/.test(path) ? 'page' : 'location'); return; }
  if (/^\/data(?:\/|$)/.test(path)) { set('navData', /^\/data\/?$/.test(path) ? 'page' : 'location'); return; }
  if (/^\/expressions(?:\/|$)/.test(path)) { set('navExpressions', 'page'); return; }
  if (/^\/engagement(?:\/|$)/.test(path)) { set('navEngagement', 'page'); return; }
  if (path !== '/') return;
  const sections = [['home-engagement','navEngagement'], ['latest-writing','navBlog'], ['about','navAbout'], ['journey','navAbout'], ['home-data','navData'], ['gallery','navGallery'], ['connect','navConnect']].map(([id,key])=>({el:document.getElementById(id),key})).filter(s=>s.el);
  let pending = false;
  function sync() {
    pending = false;
    const header = document.querySelector('.site-header');
    const marker = (header?.getBoundingClientRect().bottom || 0) + Math.min(120, window.innerHeight * .2);
    let key = 'navHome';
    for (const section of sections) if (section.el.getBoundingClientRect().top <= marker) key = section.key;
    if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4 && sections.length) key = sections[sections.length-1].key;
    set(key,key==='navHome'?'page':'location');
  }
  const queue = () => { if (!pending) { pending = true; requestAnimationFrame(sync); } };
  window.addEventListener('scroll', queue, {passive:true});
  window.addEventListener('resize', queue);
  window.addEventListener('hashchange', queue);
  window.addEventListener('pageshow', queue);
  window.addEventListener('load', queue);
  sync();
})();
