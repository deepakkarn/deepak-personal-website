(() => {
  const toggle = document.getElementById('language-toggle');
  const feedback = document.getElementById('feedback');
  const share = document.getElementById('share');
  const englishTitle = document.title;
  const copy = document.querySelectorAll('[data-ne]');
  copy.forEach(el => { el.dataset.en = el.textContent; });
  const posts = window.DK_BLOG_POSTS;

  function render() {
    // article-header.js owns navigation, menu state and the saved language.
    const lang = document.querySelector('.desktop-nav').lang || 'en';
    const ne = lang === 'ne';
    document.documentElement.lang = lang;
    document.title = ne ? 'दीपक कुमार कर्ण | इन्जिनियर तथा लेखक' : englishTitle;
    document.querySelector('.skip-link').textContent = ne ? 'मुख्य सामग्रीमा जानुहोस्' : 'Skip to content';
    document.querySelector('.site-footer p').textContent = ne ? 'सुन्ने। बुझ्ने। काम गर्ने।' : 'Listen. Understand. Act.';
    document.querySelector('.blog-footer-contact').textContent = ne ? 'सम्पर्क' : 'Connect';
    toggle.title = ne ? 'Switch to English' : 'नेपालीमा परिवर्तन गर्नुहोस्';
    toggle.setAttribute('aria-label', toggle.title);
    document.getElementById('language-label').textContent = ne ? 'EN' : 'नेपाली';
    copy.forEach(el => { el.textContent = el.dataset[lang]; });
    feedback.textContent = '';
    if (!Array.isArray(posts)) return;
    const locale = ne ? 'ne-NP-u-nu-deva' : 'en-GB';
    document.getElementById('count').textContent = posts.length.toLocaleString(locale);
    const dates = new Intl.DateTimeFormat(locale, {dateStyle:'medium', timeZone:'UTC'});
    document.getElementById('latest').replaceChildren(...posts.slice(0,3).map(post => {
      const link = document.createElement('a');
      link.href = window.dkPostUrl(post.url);
      const date = document.createElement('time');
      date.dateTime = post.date;
      date.textContent = dates.format(new Date(post.date));
      link.append(date, post.title[lang]);
      return link;
    }));
  }

  render();
  toggle.addEventListener('click', render);
  document.getElementById('year').textContent = new Date().getFullYear();
  share.hidden = false;
  share.addEventListener('click', async () => {
    const url = document.querySelector('link[rel=canonical]').href;
    feedback.textContent = '';
    if (navigator.share) {
      try { await navigator.share({ title:document.title, url }); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      feedback.textContent = document.documentElement.lang === 'ne' ? 'लिङ्क कपी भयो।' : 'Profile link copied.';
    } catch {
      feedback.textContent = url;
    }
  });
})();
