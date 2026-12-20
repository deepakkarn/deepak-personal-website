const translations = {
  ne: {
    skip:'मुख्य सामग्रीमा जानुहोस्', navHome:'मुख्य पृष्ठ', navAbout:'मेरो बारेमा', navGallery:'तस्वीरहरू', navBlog:'ब्लग',navExpressions:'अभिव्यक्ति', navData:'तथ्याङ्क', navEngagement: 'नागरिक सहभागिता', navConnect:'सम्पर्क',
    eyebrow:'विचार · अनुभव · लेखन', title:'लेखहरू<span class="blog-accent">.</span>',
    intro:'समाज, स्थानीय जीवन, सार्वजनिक विषय र अनुभवबाट उठेका प्रश्नहरूबारे मेरा लेखहरू।', viewArticles:'नयाँ लेखहरू पढ्नुहोस् <span aria-hidden="true">↓</span>',
    back:'← मुख्य पृष्ठ', sectionLabel:'लेखन', sectionTitle:'लेख तथा विचार', sectionHint:'समाज, स्थानीय अनुभव, अध्ययन र व्यक्तिगत दृष्टिकोण।',
    emptyTitle:'यहाँ लेखहरू आउँदैछन्।', emptyText:'अहिले यो नयाँ ठाउँ तयार गरेको छु। चाँडै आफ्ना लेख, परियोजनाका अनुभव र विचारहरू यहीँ साझा गर्नेछु।',
    noteLabel:'अरू लेखन', noteTitle:'सफ्टवेयर परीक्षणबारे मेरा लेखहरू', noteText:'सफ्टवेयर परीक्षण, इन्जिनियरिङ र सोच्ने तरिकाबारे मेरा प्राविधिक लेख LifeOfQA मा छन्।',
    lifeofqa:'LifeOfQA हेर्नुहोस्', footerNote:'सुन्ने। बुझ्ने। काम गर्ने।', read:'पूरा पढ्नुहोस् ↗'
  },
  en: {
    skip:'Skip to content',navHome:'Home',navAbout:'About',navGallery:'Gallery',navBlog:'Blog',navExpressions:'Expressions',navData:'Data', navEngagement: 'Citizen Engagement',navConnect:'Connect',
    eyebrow:'IDEAS · EXPERIENCES · WRITING',title:'The blog<span class="blog-accent">.</span>',
    intro:'Essays on community, public life and questions shaped by experience.', viewArticles:'Explore latest articles <span aria-hidden="true">↓</span>',
    back:'← Home',sectionLabel:'Writing',sectionTitle:'Articles and perspectives',sectionHint:'Community observations, research and personal reflections.',
    emptyTitle:'Stories are on their way.',emptyText:'This new space is ready. I will be sharing articles, project experiences, and ideas here soon.',
    noteLabel:'Elsewhere',noteTitle:'My writing about software testing',noteText:'I also write about testing, engineering, and the way we think at LifeOfQA.',
    lifeofqa:'Explore LifeOfQA',footerNote:'Listen. Understand. Act.',read:'Read article ↗'
  }
};
const toggle = document.getElementById('language-toggle');
const languageLabel = document.getElementById('language-label');
const menu = document.getElementById('menu-toggle');
const mobile = document.getElementById('mobile-nav');
const list = document.getElementById('blog-list');
const empty = document.getElementById('blog-empty');

const labels={ne:{all:'सबै लेख',community:'स्थानीय अनुभव',opinion:'विचार',research:'अनुसन्धान',analysis:'सामाजिक विश्लेषण',conference:'सम्मेलन विशेष'},en:{all:'All articles',community:'Community Notes',opinion:'Opinion',research:'Research',analysis:'Social analysis',conference:'Conference Recap'}};
const filterOrder=['all','community','opinion','research','analysis','conference'];
let activeKind=new URLSearchParams(location.search).get('category')||'all';if(!filterOrder.includes(activeKind))activeKind='all';
function drawFilters(lang,posts){const root=document.getElementById('blog-filters');if(!root)return;root.setAttribute('aria-label',lang==='ne'?'लेखको प्रकार':'Article category');const focusKey=root.contains(document.activeElement)?document.activeElement.dataset.kind:null;root.replaceChildren();for(const kind of filterOrder){const b=document.createElement('button');b.type='button';b.dataset.kind=kind;b.setAttribute('aria-pressed',String(activeKind===kind));const count=kind==='all'?posts.length:posts.filter(p=>p.kind===kind).length;b.textContent=labels[lang][kind]+' ('+new Intl.NumberFormat(lang==='ne'?'ne-NP':'en-GB').format(count)+')';b.addEventListener('click',()=>{activeKind=kind;const url=new URL(location.href);if(kind==='all')url.searchParams.delete('category');else url.searchParams.set('category',kind);history.replaceState(null,'',url);renderPosts(lang)});root.append(b);if(focusKey===kind)b.focus({preventScroll:true})}}
function renderPosts(lang) {
  list.replaceChildren();
  const posts = Array.isArray(window.DK_BLOG_POSTS) ? window.DK_BLOG_POSTS : [];
  const safePosts = posts.filter(post => post && typeof post.url === 'string' && /^posts\/[a-z0-9_-]+\.html$/.test(post.url) && (activeKind === 'all' || post.kind === activeKind));
  drawFilters(lang, posts);
  document.getElementById('blog-result-count').textContent = lang==='ne' ? new Intl.NumberFormat('ne-NP').format(safePosts.length)+' लेख · मूल लेख नेपालीमा' : safePosts.length+' articles · Original articles in Nepali';
  empty.hidden = safePosts.length > 0; if(!safePosts.length){empty.querySelector('h3').textContent=lang==='ne'?'यस प्रकारका लेख उपलब्ध छैनन्।':'No articles in this category.';empty.querySelector('p').textContent=lang==='ne'?'अरू प्रकार वा सबै लेख छान्नुहोस्।':'Choose another category or All articles.';}
  safePosts.sort((a,b) => (b.date || '').localeCompare(a.date || '')).forEach((post, index) => {
    const card = document.createElement('a'); card.className = index === 0 ? 'blog-card blog-card--featured' : 'blog-card'; card.href = window.dkPostUrl(post.url);
    const meta = document.createElement('div'); meta.className = 'blog-card-meta';
    const category = document.createElement('span'); category.textContent = labels[lang][post.kind] || post.category?.[lang] || '';
    const date = document.createElement('time'); date.dateTime = post.date || ''; 
    const d = new Date((post.date || '2026-01-01') + 'T00:00:00');
    date.textContent = Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat(lang === 'ne' ? 'ne-NP' : 'en-GB',{year:'numeric',month:'short',day:'numeric'}).format(d);
    const duration = document.createElement('span'); duration.className = 'blog-reading-time'; duration.textContent = post.readingMinutes ? (lang==='ne' ? 'करिब '+new Intl.NumberFormat('ne-NP').format(post.readingMinutes)+' मिनेट' : '~'+post.readingMinutes+' min read') : ''; const language=document.createElement("span"); language.className="blog-original-language"; language.textContent=lang==="ne"?"मूल लेख नेपालीमा":"Original in Nepali"; meta.append(category, date); if(duration.textContent)meta.append(duration); meta.append(language);
    const title = document.createElement('h3'); title.textContent = post.title?.[lang] || post.title?.en || '';
    const excerpt = document.createElement('p'); excerpt.textContent = post.excerpt?.[lang] || post.excerpt?.en || '';
    const read = document.createElement('span'); read.className = 'blog-card-link'; read.textContent = translations[lang].read;
    if (post.image && /^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(avif|webp|jpg|jpeg|png)(\?v=[a-z0-9_-]+)?$/.test(post.image)) {
      const cover = document.createElement('img');
      cover.className = 'blog-card-cover';
      cover.src = post.image;
      cover.alt = '';
      cover.loading = 'lazy';
      cover.width = 800;
      cover.height = 450;
      card.append(cover);
    }
    card.append(meta,title,excerpt,read); list.append(card);
  });
}
function setLanguage(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n'); const value = translations[lang][key];
    if (value === undefined) return;
    if (key === 'title' || key === 'viewArticles') el.innerHTML = value; else el.textContent = value;
  });
  languageLabel.textContent = lang === 'ne' ? 'EN' : 'नेपाली';
  toggle.setAttribute('aria-pressed', String(lang === 'en'));
  renderPosts(lang);
  try { localStorage.setItem('dk-language',lang); } catch (_) {}
}
let initial = 'en';
try { if (localStorage.getItem('dk-language') === 'ne') initial = 'ne'; } catch (_) {}
setLanguage(initial);
toggle.addEventListener('click',()=>setLanguage(document.documentElement.lang === 'ne' ? 'en' : 'ne'));
menu.addEventListener('click',()=>{
  const opened = menu.getAttribute('aria-expanded') === 'true';
  menu.setAttribute('aria-expanded', String(!opened));
  menu.setAttribute('aria-label', opened ? 'Open menu' : 'Close menu');
  mobile.hidden = opened;
});
mobile.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
  mobile.hidden = true;
  menu.setAttribute('aria-expanded','false');
  menu.setAttribute('aria-label','Open menu');
}));
document.getElementById('year').textContent = String(new Date().getFullYear());
