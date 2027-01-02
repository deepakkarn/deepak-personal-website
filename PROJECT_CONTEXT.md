# PROJECT_CONTEXT.md

> Living project handoff for deepakkarn.com. Read this file and inspect the current repository before making changes.
>
> Last reviewed: 2026-12-17  
> Repository: https://github.com/deepakkarn/deepak-personal-website  
> Default branch: `main`  
> Latest revision: follow the current `main` branch (do not rely on a stale pinned SHA)

## Project documentation policy: ONE canonical context file

**`PROJECT_CONTEXT.md` is the sole project-wide record of development rules, architecture, decisions, issues, verification, and maintenance history.** On 24 November 2026, the former short `context.md` was consolidated here and retired. Do not recreate it or introduce a parallel `CONTEXT.md`, handoff, or rules tracker. The repository's `README.md` may link here, but must not become another project history.

**Before any future development:** read this file, inspect the latest `main` branch and relevant implementation, then follow the applicable technical references. **After substantial changes:** update this same file with what changed, why, how it was checked, and what remains unverified. Keep decisions current without deleting useful historical context or rewriting facts as production verification.

The former `context.md`'s mandatory requirements are preserved in this file: one shared design across all published Blog posts; the 1100px hero/790px Blog reading-column contract (standalone Data Explorers use the full 1100px frame); equal mobile gutters without page-wide overflow; a shared, accessible and high-contrast floating Back-to-top/Reactions stack; no one-off article language switch; shared article template and regression checks; and truthful separation of static tests from live Cloudflare/device validation. Full specifications are in section 0 and the dated implementation records below. `blog/README.md`, `blog/article-standard.css`, `blog/posts/_template.html` and `blog/check_article_design.py` remain **implementation resources**, not competing project-wide context documents.

## Brand, editorial and research governance (mandatory, 2026-12-17)

- Refine the established personal brand, not a new design. Preserve DK identity, warm paper and restrained accents, original photography, six milestones, Expressions cards, all three explorers and the technical LifeOfQA/civic-writing distinction. Never imply electoral candidacy or official municipal affiliation. Use shared 1100px outer and 790px reading measures where appropriate, consistent responsive gutters, navigation, footer, semantic headings and interactive states. Avoid ornamental numbering, gratuitous badges, repeated biography/vision text and custom per-article controls.
- Every Blog card and homepage writing card identifies the original article language in the selected UI language. Currently all article bodies are Nepali; English registry titles/excerpts are summaries, not full translations. Selected research summaries may be improved with verified sources and caveats; do not present them as translated articles. Shared Blog ending and interaction layout in section 0A are non-negotiable.
- Approved covers are retained. For new covers use 16:9 landscape, optimized WebP (target 100–250 KB where quality permits), authentic or clearly illustrative subject, limited legible text, consistent typography and muted brand palette, meaningful alt text when informative, verify all card widths preserve the complete cover: responsive 16:9 frame, explicit height:auto and object-fit:contain (including featured cards); never crop poster typography or portraits to fit. Article and social covers retain their existing contracts. Reuse the approved asset in registry and social metadata; check 1200×630 preview crop and canonical URL. No mass replacement or fabrication of field imagery.
- For factual research, link directly to original dataset/report and specify publisher, title, exact publication/reference year, geography, unit, denominator, page/table or dataset field, access date, and limitations. Publish reproducible calculation inputs/formula, handling of missing values, ranking ties and rounding where meaningful. Distinguish official fact, field observation, analysis, inference and opinion. If original material is inaccessible, explicitly mark as unverified; do not turn secondary reporting into primary evidence. Maintain dated corrections with old/new value, evidence, reason and downstream impact. Never silently harmonize conflicts (election 148 published versus 161 reported master rows; male child-marriage 6.3% versus 12.8%; school exclusion 1,254 versus 1,255; ward figures; LGPAS original report). Keep them open pending primary evidence. Research pages must never imply survey responses represent the municipality.
- Citizen survey: show purpose, operator, voluntary adult participation, collected fields, data use/access, anti-spam verification, retention policy or explicit absence of an agreed period, privacy warning for free-text fields and nonrepresentative sample before consent. Do not state a completion time without observed evidence; no new tracking, identifying fields, schema changes or deletion without explicit user direction. Maintain mandatory front-end choice validation and optional text; preserve existing consent version and stored responses unless specifically authorized.
- Accessibility and performance targets: WCAG 2.2 AA, no page-level overflow at 320px, keyboard access and visible focus, semantic labels, reduced motion, readable contrast (4.5:1 normal text; 3:1 large text and relevant controls), meaningful alt text, adequate targets (prefer 44px), 200% zoom and portrait/landscape tests. Core Web Vitals targets at 75th percentile: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1. These are targets, not certified achievements. Test light/dark, actual language switching, menus, interactions and mobile widths; record CI, physical device, assistive technology and field measurements separately. Do not claim verified without evidence.
- Release gate: static Blog/Data checks, actual ESM Worker tests for Expression likes and survey validation, full Chromium responsive/discovery and article contract/print tests, followed by live deployment smoke. If a check cannot run or fails, document cause and remaining risk. Never bypass test assertions to make a green result. Do not perform real comment/like/survey mutations in verification.

## 0. MANDATORY BLOG DESIGN RULE (read before any article change)

**User confirmed on 24 November 2026 that every published blog article must have the same layout, theme, typography, header, footers and mobile reading margins. This is a hard requirement, not a styling suggestion.**

- The **single source of truth** is `/blog/article-standard.css`, with the current query version taken from the template and regression guard. It MUST be the **last stylesheet loaded** on every published post (after any per-page CSS).
- Every published article uses `<body class="blog-article">` (or `class="blog-article bhangaha-article"` when specialized data components exist).
- New posts **MUST** start from the rewritten `/blog/posts/_template.html`, NOT fresh ad-hoc HTML. Read `/blog/README.md` for the complete publishing contract/checklist.
- Unified design: warm paper `#fbf7f0`, deep green-black typography, subtle warm brown accents, Noto Sans Devanagari / DM Sans, 1100px shared outer frame across homepage, Blog, mastheads and covers, **790px maximum prose measure; preserve article-specific alignment**, consistent section heading rhythm; shared side gutter `clamp(17px,4vw,44px)` on every viewport.
- Shared article anatomy: consistent eight-link DK navigation (Home, About, Blog, Expressions, Data, Citizen Engagement, Gallery, Connect) and theme/language controls, `← सबै लेखहरू`, neutral category, large heading, optional subtitle, author/date/type, optional real cover, reading-column text, shared expandable Share menu, shared Like/Comments, `← अरू लेखहरू` / `मुख्य पृष्ठ`, standard footer.
- Specialized content (Bhangaha demographics data tables/charts, Shreenagar photographs/split layouts) may keep distinct visualizations, **but cannot change the overall layout or theme**. Bhangaha chart cards should align to the 790px reading width, not extend to 990px next to narrower paragraphs. Prevent page-wide overflow; keep table overflow inside scrollable containers.
- Shreenagar uses independently centered 790px narrative and 1100px photo frames, with paired rows stacking at 800px. Bhangaha retains its protected left-aligned 790px research column. Never apply universal nested left-edge reflow. Preserve unified mobile gutters, typography, section headings and navigation.
- All published articles are attached to the same design sheet. The current public article inventory is maintained in `blog/posts.js` and regression guard `POST_NAMES`. The obsolete `_template.html` was replaced; do not revert it.
- **Any future design change:** fix the shared CSS once, update its cache version in ALL affected articles and the template, then regression-check **every post**, not just the one requested.
- Do not add a unique per-post English/Nepali toggle; published body text is Nepali-only until an actual site-wide full translation system is designed. Homepage/Blog listing language switch is separate.
- Every published article must provide the shared **PDF / प्रिन्ट** action using `/blog/share.js` and `/blog/share.css`; A4 print styles live in the last-loaded `/blog/article-standard.css`. PDFs must include complete article text, figures and sources. Population article PDF links to the standalone nine-tab explorer instead of embedding its tables. Do not create separate page-level print handlers or a homepage-only PDF button.
- Automated static regression guard: run `python3 blog/check_article_design.py` from the repository root whenever changing any published post or its stylesheet. This command is documented in `blog/README.md`; it is a source validation aid, not a substitute for real responsive/browser screenshots.
- QA viewport matrix: **320, 375, 390, 430, 768, 1024, 1440px**, check full-page horizontal overflow, equal horizontal gutters, centered content, legible headings and chart labels, image cropping, share/comments, links, table scrolling, contrast and keyboard navigation. Preserve content and references.
- Current regression status is maintained in section 12. All published posts and shared template are covered by the static design guard. **Live Cloudflare and real-device screenshot verification remain outstanding; never infer them from local Chromium or a GitHub commit.**

**Canonical instructions:** `blog/README.md` + `blog/article-standard.css` + `blog/posts/_template.html`. Read these and inspect existing posts BEFORE editing, even for small fixes. No standalone reinvention of the article format.

## 0A. STRICT BLOG BRAND AND INTERACTION CONTRACT (2026-12-17)

This is mandatory for every published article and supersedes earlier conflicting ordering and seven-link navigation notes. The author explicitly requires a visually uniform article experience, regardless of topic or age.

- All articles start from the current /blog/posts/_template.html. The shared /blog/article-standard.css is last, including after any inline per-post style; article-specific styles affect only legitimate content-specific data and figures, never the shared shell or interactions.
- The common ending is mandatory and identical: full article and references → divider → Share this article + PDF / प्रिन्ट → divider → Like/count and Comments/count with Comment लेख्नुहोस् → exactly two related published article cards (category/full title/arrow) → अरू लेखहरू / मुख्य पृष्ठ → standard footer. No duplicate, missing, reordered or custom controls. Reactions show controls even when the backend is unavailable; the form and discussion open on demand; spam verification and existing privacy/moderation remain in force.
- All interaction sections, separators and related/navigation rows share the same centered 790px measure and responsive gutter; hero/cover remain in the 1100px frame. Maintain coherent light/dark styles, keyboard focus, mobile touch targets and print layout. Keep individual content and protected research/photo layouts intact.
- Both desktop and mobile article headers match the current eight-link Blog navigation: Home, About, Blog, Expressions, Data, Citizen Engagement, Gallery, Connect. Preserve shared language/theme controls. Every article uses the same author/date/type/reading-time hierarchy.
- Clean canonical URL and .html URL must resolve to the same existing .html database reaction key. Never fork likes/comments or migrate stored data for a display fix. Keep public API, moderation, spam verification, and privacy unchanged.
- Publication is not complete until registry-driven static and browser checks cover every published article (all seven viewport widths, both themes), identical section order/width, one Share/PDF and reactions UI, two valid related links and the canonical key. Mock mutations in tests; never submit test comments to production. Verify live after deployment and report actual checks, failures and unverified items separately.

## 1. Project purpose

**deepakkarn.com** is Deepak Kumar Karn's personal website: an approachable, credible, bilingual home for his background, software-testing career, writing, ideas, and connection with the community in Bhangaha, Mahottari, Nepal.

It is a **personal website, not an election campaign website**. Civic subjects can be covered thoughtfully and independently, using observation, questions, sources, and respect for people.

Editorial scope: LinkedIn covers professional experience; LifeOfQA covers technical thinking; deepakkarn.com covers personal and public life, observations, civic writing and independent research. Do not present the site as a campaign or official service portal.

Primary goals:
- Introduce Deepak as an engineer, software-testing professional, writer, and engaged community member.
- Make his work and writing easy to discover.
- Share grounded personal perspectives on education, local governance, public services, and civic life.
- Provide a friendly way to connect.
- Remain simple, fast, readable, and maintainable.

## 2. Source of truth and architecture

- **GitHub:** `deepakkarn/deepak-personal-website`, branch `main`.
- **Website:** https://deepakkarn.com
- **DNS/domain:** domain managed through Namecheap; deployment uses Cloudflare.
- **Technology confirmed:** HTML, CSS, and JavaScript (see `README.md`, `index.html`). Do not assume React, Next.js, or a `package.json`-based build.
- **Verified root files:** `README.md`, `index.html`.
- **Homepage:** `index.html`, `styles.css`, `home-editorial.css`, `script.js`, `home-writing.js`, `blog/posts.js`, `analytics.js`, `assets/`. Shared theme and active navigation: `theme.js`, `theme.css`, `nav-current.js`; Blog/Data headers use `blog/article-header.js` or `blog/blog.js` as applicable.
- **Data:** `/data/` library and three standalone Explorers; `data/explorer-standard.css` is the final shared Explorer stylesheet. See section 11.
- **Regression:** `.github/workflows/site-regression.yml`, `blog/check_article_design.py`, `data/check_data_pages.py`, `tests/site_browser.py`.
- **Blog:** available at `/blog/`, with individual article routes under `/blog/posts/`.
- **Expressions:** `/expressions/` is a separate personal/creative collection, not a Blog category. See section 6A.
- **Cloudflare Workers/Wrangler:** indicated by recent GitHub commit messages. Inspect deployment configuration and worker code before changing this part.
- **Private portal:** recent commits mention separate Comment Management and Web Analytics tabs. Verify its routes, access controls, storage, and configuration in actual source before editing.

This file provides project intent and handoff notes, **not** a substitute for reading code or testing the deployed website.

## 3. Design direction

**Visual identity:** minimal editorial design, warm, contemporary, community-oriented, polished but natural.

Keep:
- Established palette, font choices, and overall design language unless change is expressly requested.
- Clean hierarchy, readable sections, measured whitespace, and a comfortable mobile layout.
- A personal, sincere tone. Avoid generic corporate phrases, exaggerated hero claims, and campaign-style presentation.
- Authentic, natural photography. Do not edit people's appearance in ways that look fabricated.
- Functional navigation, gallery/lightbox, blog, language switch, portal, and responsive behavior.

Improve:
- Avoid large unused gaps and disproportionately tall sections when content is short.
- Give the homepage more visual rhythm and compactness without overcrowding it.
- Use legible text, especially Nepali/Devanagari on mobile.
- Prioritize real content over decoration.

**Fonts confirmed in `index.html`:** DM Sans, Noto Sans Devanagari, and Playfair Display. Bootstrap Icons are referenced. Treat these as existing dependencies, not suggestions to replace them.

## 4. Languages and writing

- Site supports **English and Nepali**.
- **Preferred default:** English, with easy switching to Nepali. Check the current implementation to ensure this remains true.
- Use **भंगहा** throughout Nepali text and **Team** in place of the former Nepali equivalent. Retain English Bhangaha, URL slugs, original source links and numeric values. Text embedded in existing raster images was not changed.
- About Me is a concise bilingual personal narrative about roots, professional experience, habits of inquiry and present interests; retain its six-milestone timeline rather than duplicating a CV.
- Homepage introduction uses Engineer and Writer / इन्जिनियर तथा लेखक and states over a decade in technology. Do not assert a current employer without confirmation. Technical career detail belongs on LinkedIn and LifeOfQA.
- For civic writing: clear observations, fair questions, verified facts when making factual claims, and no unsupported accusations or personal attacks.
- Do not conflate software testing with automated checking. Focus on learning, exploring, questioning, observation, risk, and judgment when relevant.

## 5. Homepage content and photography

Current homepage has seven core sections and one existing citizen engagement invitation. Keep semantic labels without decorative section numbering. Order:
1. Introduction: Engineer and Writer; Blog as primary action, About and Data as secondary actions; approved hero portrait.
2. Existing citizen engagement invitation (#home-engagement).
3. Writing (#latest-writing): three recent articles from the registry, approved covers, language labels and Blog/Expressions links.
4. About (#about): concise biography, six existing professional milestones, platform cards.
5. Perspective (#journey): From technology to society; retain “बनेको देखिनु र काम लाग्नु फरक हो।” Six areas of inquiry at #focus.
6. Data & Research (#home-data): three existing explorers, source qualifications intact.
7. Gallery (#gallery): eight existing community photographs, two-row animation, bilingual captions, pause and enlarged view.
8. Connect (#connect): personal correspondence, not an official complaint channel. Floating shortcut appears only after leaving initial viewport.

Desktop/mobile navigation: Home, About, Blog, Expressions, Data, Citizen Engagement, Gallery, Connect. Preserve legacy `#journey` and `#focus` anchors, active-section highlighting, text-only emphasis for inactive Blog, and working DK top/home link. Maintain visually clear separation between the core sections.

**Professional timeline:** 2014 completion of Computer Engineering (Pokhara University); 2014 beginning professional journey; 2018 Cyber Security and Team leadership (LogPoint); 2021 international engineering experience (ReaQta and IBM Security, complex Cyber Security Products); Beginning 2025 sharing experiences and thoughts through LifeOfQA (software testing, critical thinking, engineering and Team leadership); Early 2026 stepping into society and public life. These are user-supplied milestones, not independently verified employment history.

**Platform cards:** LinkedIn = career and professional connections; LifeOfQA = technical thinking/writing; deepakkarn.com = personal/public life. Use the locally hosted user-supplied `assets/lifeofqa-spiral.webp` (176×176) as a 32px icon on the same line as LifeOfQA text, with aligned title rows and dark-mode contrast. Do not revert to the external wordmark.

**Approved photography (2026-11-21):** Photo 3 hero (`assets/outdoor.webp`), About portrait superseded on 2026-12-01 by the user-supplied dark-shirt portrait (`assets/about-story-portrait.webp`); Photo 1 (`assets/about-thumb.avif`) is historical, Photo 12 community (`assets/comm-4.webp`). Preserve current assets and gallery mapping; inspect visual contents before replacement. The current About portrait is a 400×384 web-optimized copy of the supplied 903×867 image, displayed at up to 260px on desktop and 220px on small screens. Photo numbers refer to the selection conversation, not filenames. Do not invent dates or events for captions.

Homepage-specific layout belongs in `home-editorial.css`; bilingual content and controls in `script.js`; recent writing in `home-writing.js`. Preserve shared palette and responsive gutters.

## 6. Blog and editorial features

- Public Blog at `/blog/`; canonical inventory in `blog/posts.js`. Eleven published articles currently: Remote work from Nepal (personal essay), Bhangaha LGPAS 2081/82 (research), Nepal Infrastructure Summit 2026 (conference recap), citizen empowerment (research-informed opinion), education opinion, child marriage, population, school learning environment, two constituencies, Shreenagar field story, RSP opinion. Do not treat drafts as published or publish without explicit authorization.
- Each listing entry includes URL, date, bilingual title/category/excerpt, actual cover image, `kind`, and `readingMinutes` (approximately 180 words/minute). Filters: All, Community Notes, Opinion, Research, Social analysis, Conference Recap; URL parameter `category` retains selection. Current counts are derived from the inventory, not a hard-coded rule.
- Every published article has a reading-time label and two relevant related-reading links. Preserve Nepali article text, source links, figures and author-approved thumbnails. No invented data, references or translation of article bodies.
- Research articles use numbered headings, appropriate contents navigation, source rows, citations and responsive tables/charts. Short opinions remain concise; Shreenagar keeps its photo-story layout and clearly historical Community Note. Detailed interactive datasets belong in standalone Explorers, linked from relevant articles.
- Shared design: `blog/article-standard.css` (last stylesheet), `blog/editorial-components.css`, `blog/discovery.css`, existing research-specific styles where needed. Publishing contract and template in `blog/README.md` and `blog/posts/_template.html`. Keep changes scoped and run the regression checks.
- Cover images must work in the Blog listing, article cover and Open Graph/Twitter preview. Verify repository image bytes and metadata; test live deployment and social scrape separately. Do not substitute images or ask for re-upload without first checking available transfer methods.
- Preserve shared Share/PDF, likes, comments, moderation, analytics, clean article URLs and portal behavior; inspect relevant implementation before changing it.

## 6B. Editorial Reading Design System (merged into main, 2026-12-02)

Purpose: improve scanning and reading hierarchy without changing the author's
words, meaning, facts, references, publication dates, titles, URLs, original
figures or overall site design. Preserve the 790px reading measure, 1100px
outer frame, mobile gutters, navigation and article functionality.

The existing last-loaded `blog/article-standard.css` contains the scoped
shared component rules; `blog/editorial-components.css` retains contents,
references and source notes. Use original paragraph markup and existing
`strong` elements; optional classes are `editorial-pullquote`,
`editorial-insight`, `editorial-research-note`, `editorial-data-highlight`
(with `editorial-data-value`, `editorial-data-label`, `editorial-data-source`),
and `editorial-closing-statement`. Existing sourced KPI cards are supported
without duplicating data. Example: `<p class="editorial-pullquote">Existing
author statement</p>`. Reserve blockquote for genuine external quotations.
Keep most paragraphs normal; select highlights individually and do not
manufacture statements, add unnecessary headings or duplicate text.

Light theme: ivory/navy/gold; dark: muted elevated surfaces and light text;
print: white surfaces, dark readable text, restrained borders and short
callouts kept together where possible. Existing heading hierarchy, responsive
figures and captions remain. Scope changes to Blog article content, not
Expressions, homepage, Gallery or Data Explorers. No new frontend dependency
or automatic sentence-highlighting JavaScript.

The canonical component examples and publishing checklist are in
`blog/README.md`; the template includes an optional-component comment, not
sample published content. Future articles inherit the shared stylesheet and
choose their own appropriate editorial highlights. For presentation-only
changes run `python3 tests/editorial_integrity.py BASE_COMMIT` as well as
the standard regression checks and `python3 tests/editorial_browser.py`.
Review mobile/desktop, both themes, zoom/keyboard/accessibility as available,
and actual print/PDF output. Do not equate smoke tests with accessibility
certification or verified live deployment.

Editorial review PR #3 was approved and merged into main on 2026-12-02 (a772f5c). Future changes must follow the author's applicable authorization. Education pilot commit b09a24f passed the existing
GitHub Actions regression suite (46661946464). Subsequent article edits were
verified by exact reversal of permitted presentation changes. Dedicated
browser/print checks and screenshots are included in the branch; their
results must be checked before reporting them as passed.

## 6A. Expressions / अभिव्यक्ति (approved concept, 2026-12-01)

Standalone `/expressions/` page linked in every public desktop/mobile menu immediately after Blog and from the homepage Writing section. Preserve the seven homepage sections; do not add a new literary platform or force creative pieces into the Blog templates. Blog remains articles, analysis, research and observations.

- Bilingual heading: अभिव्यक्ति / Expressions; “Thoughts, reflections and poetry.” and “मनमा आएका केही विचार, अनुभूति र कविताहरू।”
- Exactly two categories: Thoughts & Reflections / विचार तथा अनुभूति (`thoughts`), Poetry / कविता (`poetry`).
- Four original content languages: नेपाली (`ne`), हिन्दी (`hi`), मैथिली (`mai`), English (`en`). Language and category filters combine; All and clear filters are available. Site interface language is independent of original text language.
- Design: warm ivory, deep navy, restrained gold, DK. mark, readable original text, preserved line breaks, optional author-provided title/date, Blog-style rounded outlined heart + Like/Liked button and adjacent real total (e.g. 1 likes) on the left, Copy on the right; no domain label or comments. Cards stay ivory in dark mode; page shell follows shared theme.
- Content inventory `expressions/entries.js`: array of entries with unique stable slug `id`, `language`, `category`, exact `text`, optional verified `title` and `date`. Use textContent, not HTML injection. Keep publication order in the array. No invented dates, translations, placeholder poems, sample quotes or unauthorized publishing. Collection contains twenty-two author-approved writings as of 2026-12-17 (sixteen Nepali, three Hindi, three English; twelve Thoughts & Reflections, ten Poetry). No original composition dates supplied; do not invent them.
- Page sharing: dedicated evergreen 1200×630 PNG at `/expressions/social-preview.png`, matching the Engagement preview's dark navy, white Nepali title and gold English title/DK branding, with an open-book illustration. Full static Open Graph and Twitter large-image tags use the same canonical URL and asset. Do not reuse an individual expression or modify the visible intro for this preview.
- Intro design: author-supplied monochrome sketch at the right of the bilingual heading on desktop, centered and smaller below the text on narrow screens. Transparent background, softly faded lower edge, no frame or caption. Portrait appears only in the intro; all collection cards retain the existing design.
- Implementation: `expressions/index.html`, `expressions/expressions.css`, `expressions/expressions.js`, `expressions/entries.js`; shared header/language/theme and active nav. No complex taxonomy, account system or advanced filters. Maintain basic keyboard/accessibility and responsive design.
- Tests: existing static guards cover navigation, Chromium covers published entries, no-match state, filters, reset, themes and responsive layout; synthetic fixture exists only in the test runner. Verify actual copy and live deployment separately. Expressions likes use GET/POST `/api/expression-likes`, the existing D1 `blog_likes` table and `dk_blog_reader` cookie, with isolated `/expressions/<id>` keys. POST validates the published inventory and same-origin request; Blog comments and endpoints remain unchanged. No database migration required.

## 7. Revision and asset policy

Use current `main` and actual HTML asset references, not historical commit IDs or cache keys in prose. Change cache keys only when asset bytes change; update all consumers and corresponding regression expectations together. Git history retains earlier implementation records.

## 8. Known preferences and issues to check

**Preferred improvements / historical issues:**
- Homepage had too much empty space; a compactness refinement was committed. Visually review desktop and mobile results.
- Keep the selected hero/About/community images and make cropping work at varied viewport sizes.
- Gallery should support automatic sliding, a two-row photo presentation, and opening photos larger.
- Header brand mark (“DK”) should navigate or scroll reliably to the top, including when the user is at Connect.
- Use recognizable icons for Facebook, LinkedIn, WhatsApp, and email.
- Make hero imagery bright enough without looking overprocessed.
- Blog links and clean URL routes should work.
- Check `www.deepakkarn.com` redirect/DNS behavior; it was an earlier unresolved point, **not a newly verified defect**.
- Verify Cloudflare production deployment after commits; a GitHub commit does not prove live deployment.

**Do not silently reintroduce** over-spaced sections, generic biography language, broken anchors, incorrect local spellings, or intrusive political branding.

## 9. Working rules for future coding assistants

1. **Read this file, `README.md`, recent commits, and the relevant source files first.**
2. Inspect the existing implementation before proposing a rewrite. Prefer targeted, maintainable changes.
3. Preserve visual identity and existing behavior unless the request explicitly authorizes a change.
4. Keep the English/Nepali experience intact; check both languages after content/layout edits.
5. Test desktop and mobile layouts, image cropping, accessibility basics, and navigation paths.
6. For blog or portal changes, also inspect routing, data storage, authentication, security, moderation, and analytics edge cases.
7. Avoid leaking tokens, passwords, API keys, environment secrets, or private user information into the repository or chat summaries.
8. Avoid speculative claims: distinguish **implemented in code**, **confirmed in production**, **requested**, and **unverified**.
9. For meaningful changes, summarize files changed, rationale, verification performed, potential risks, and anything needing deployment checks.
10. Update **this file** after substantial decisions, architecture changes, or completed work. Keep it useful and concise rather than turning it into a full chat transcript.

## 10. Next-session checklist

When returning to the project:
- Inspect latest `main` commit and relevant recent changes; historical SHAs are not baseline requirements.
- Confirm the latest Cloudflare deployment and open the live site.
- Compare current desktop/mobile homepage to desired tighter layout.
- Verify three approved photo placements and mobile crops.
- Smoke-test English/Nepali toggle, navigation, gallery/lightbox, blog index and articles, social links, and private portal access.
- Review comment moderation and analytics after any relevant code change.
- Choose a single next improvement based on observed behavior, not assumptions.

## 11. Current data architecture and integrity

**Canonical Data Explorer design:** all three standalone Explorers use `/data/explorer-standard.css`, loaded last and scoped by `explorer-unified`. The shared outer width is 1100px with `clamp(17px,4vw,44px)` gutters; the 790px article reading width is for Blog prose, not standalone Explorer content. Hero, workspace, topic rail, active panel and research records align. Shared panel padding, rounded sticky tab rail, teal active state, filter controls, KPI cards, table typography, sticky table headings and internal scrolling (480px maximum table viewport) apply across pages. Full-width election table groups must not introduce a second inset. Preserve mobile usability, light/dark modes, print behavior and existing dataset-specific interactions. Do not modify Blog reading widths to fix an Explorer.

- `/data/`: independent bilingual library with three dataset cards, original reference years/definitions, neutral decorative artwork and research/corrections policy; not an official government portal. No empty future dashboards.
- `/data/population/`: nine interactive topics, ten source entries, census and poverty-estimate distinctions; 2026 projections are illustrative, not official. The Population article retains its prose, figures, KPI summary and references, with a new-tab link to the standalone Explorer; do not duplicate its tab shell.
- `/data/elections/`: eight topics, 148 published candidate records, 15 reported 2074 polling places, 28 repeat-candidate records. Master audit reportedly has 161 rows; reconciliation remains unresolved. Preserve JSON integrity fingerprint (guard permits precisely the authorized spelling change to one polling-place label), noindex and partial archive notice. Never infer missing turnout or convert unknowns to zero.
- `/data/child-marriage/`: nine topics, 15 local-government rows, seven provinces, five wealth groups, education/programme evidence, limitations and 14 sources. Historical cohort measure is not current incidence. Conflicting male estimates (6.3%/12.8%) and out-of-school counts (1,254/1,255) remain unresolved; original report verification is not implied. Tab activation reveals the target panel before native anchor navigation and preserves hash/history behavior.
- Every Explorer has an explicit research record (reference years, definitions, method, limitations, original source links, corrections log beginning 2026-12-01). Preserve original data and source URLs; log any substantiated correction with date, reason and impact. No numerical corrections were made by the design changes.

`data/data.css` covers the landing/library and original data theme; `data/research-notes.css` covers records; existing Explorer-specific CSS and JS provide specialized functionality. Shared Explorer geometry and components belong in `data/explorer-standard.css`. Update its cache key in all three pages and matching regression guard together.

## 12. Verification and unresolved work

**Latest verified implementation baseline:** commit `c6090f4312d8c32b8ac6f80ea013e0774293dac5` (Explorer table alignment). [GitHub Actions run 46578994763](https://github.com/deepakkarn/deepak-personal-website/actions/runs/46578994763) completed successfully on 2026-12-01; both static and browser jobs passed. This is historical evidence, not a pinned development baseline: always inspect current main.

- PASS: `python3 blog/check_article_design.py`, `python3 data/check_data_pages.py`, and `python3 tests/site_browser.py` (Chromium against local checkout).
- Browser checks: core pages at 320/375/390/430/768/1024/1440px, light and dark; articles and Explorers at 390/1440px; all three Explorer widths, hero/tab/panel/table alignment at 320/390/768/1440px in both themes; Blog filtering, covers, related reading, gallery, language controls and source navigation. These are targeted smoke/regression checks, not an exhaustive accessibility or functional audit.
- **Still open:** live Cloudflare rendering and real-device verification, deployed social previews, actual PDF output, comprehensive accessibility, CSV/interaction edge cases and external source link validity. GitHub Actions success does not establish production behavior.
- **Data quality:** reconcile election master records against the published subset and original sources; resolve the disclosed child marriage discrepancies only with evidence. Population ward-level direct reconciliation and original report verification remain outstanding. Preserve all caveats.
- Keep regression commands and tests current; update this section with confirmed results, and distinguish source checks, local browser checks and live production checks.

## 13. Maintenance summary

- 2026-11-21: approved hero/About/community photos, compact homepage and Blog, analytics and portal improvements. See Git history for implementation details.
- 2026-11-24: standardized article template, navigation, reactions, print/PDF and population research; retired duplicate context file. Extra homepage photo placements were reverted at user request.
- 2026-11-25: population evidence-led article and sharper thumbnail.
- 2026-11-26: site-wide theme and six-link navigation, shared outer grid, Shreenagar scoped restoration after universal reflow regression, standalone Data library and explorers, decorative dataset cards. Latest scoped Shreenagar rules supersede older global left-edge instructions.
- 2026-11-27: consolidated active project rules and historical notes. Full prior history remains in Git at [pre-consolidation revision](https://github.com/deepakkarn/deepak-personal-website/blob/88c0fa184bb602bac3876b0050dadd6528a28cf7/PROJECT_CONTEXT.md). No production behavior or dataset changed by this documentation edit. Local checkout was blocked by DNS resolution; verification remains open.

- 2026-11-27: Added Data landing social preview PNG (1200×630), Open Graph image metadata and Twitter large-card metadata. Descriptions explicitly refer to available election records. No page body or research data changed. Live Facebook scrape not verified.

- 2026-11-27: Replaced permanent Blog/Data emphasis with shared active navigation via aria-current. Blog/Data landing and nested pages retain static current-section markup; homepage tracks current scroll section and marks DK at the top. Shared stylesheet and navigation controller versioned across all public pages and template. No article body or data changed. Live browser verification remains outstanding.

- 2026-11-27: Added text-only editorial emphasis to inactive Blog navigation (stronger weight and warm accent, theme-aware, desktop/mobile, both languages). Active navigation retains its distinct background/underline; Data and other links are unchanged. Updated shared CSS cache key across all public pages and template. No live visual verification yet.

- 2026-11-27: At user request removed the embedded Population Explorer from the blog and added a compact new-tab link to /data/population/#overview. Legacy explorer hashes reveal the link card; article #people and other narrative anchors remain. Standalone data shell preserved exactly, article prose/figures/references preserved apart from the introductory link wording. Article PDF now contains narrative, figures and references plus explorer URL, not nine duplicated tables. Updated regression guards and shared publishing contract. Live browser/PDF verification remains outstanding.

- 2026-11-27: Added a separate Child Marriage Explorer from user-supplied child-marriage-publication-full(1).html. Nine topics, 15 local-government rows, seven province rows, five wealth groups, educational indicators, programme evidence, limitations and 14 source entries. Figures and conflicts retained; historical prevalence is not current incidence. Shared Data header/theme and third decorative card; no blog post published. Original references not independently verified, and live rendering/regression execution not confirmed.

- 2026-11-27: Published blog/posts/balbibah-maile-dekheko-wastawikata.html from latest supplied HTML (3). Preserved narrative paragraphs, headings, methodological notes and 14 references; three inline statistical figures converted to concise sourced prose, detailed appendix resides in the standalone Child Marriage Explorer. Added listing metadata and regression coverage; prior article files unchanged. Supplied cover image was subsequently uploaded by the owner; see next maintenance entry. Live deployment not verified.

- 2026-11-27: Connected owner-uploaded blog/assets/child-marriage-cover.jpg to the child marriage article cover, Blog listing and Open Graph/Twitter preview. Verified JPEG signature and dimensions from repository bytes. Bumped listing posts.js cache key. Existing article narrative and other articles unchanged. Live deployment/social scrape not verified.

- 2026-11-27: Restyled Child Marriage article using the Population research article components (shared existing research CSS, numbered sections, KPI summary, contents, three selected figures, formatted 14 source rows, responsive action table, early Explorer card). Child-only refinements scoped to .child-marriage-article. Kept narrative and source URLs; no other published article or shared CSS changed. Static ID/anchor/reference/figure checks passed; live browser/PDF verification pending.

- 2026-11-27: Standardized the four earlier articles with common editorial-components.css: numbered education/governance headings, consistent contents and source rows/cross-links where original sources exist, Shreenagar contents and captions without changing its centered photographic layout, common article anchors. Opinion remains prose-only (no invented references or data). Preserved original external resource URLs and images. Shared article-standard.css and other article files unchanged. Static anchor/resource comparisons completed; live browser/PDF and full suite verification outstanding.

- 2026-11-29: Published blog/posts/shiksha-bikas-ko-baliyo-aadhar.html with the author's original 13 paragraphs verbatim, using the standard opinion layout, shared navigation/theme, social title/description, print and engagement. Added listing metadata and bumped listing cache key; added article to both static guards. Original attached 1536×864 JPEG was subsequently transferred and connected; see the next maintenance entry. No existing article changed. Live deployment and full regression execution not verified.

- 2026-11-29: Completed education opinion thumbnail, article cover and Open Graph/Twitter large-image metadata using the original supplied 1536×864 JPEG. Repository blob SHA matched the original byte-for-byte (397,704 bytes). Updated blog/posts.js and listing cache version; original article body and previous posts unchanged. Live browser deployment remains unverified.

- 2026-12-01: Refocused bilingual homepage on factual biography, six supplied career milestones (no current employer assertion), three platform roles, technology-to-society perspective, six interests, recent writing and independent research, existing gallery captions and pause, simplified contact. Preserved old #focus and #journey anchors and assets. Navigation change follows separately. Static translation and anchor checks passed; browser verification outstanding.

- 2026-12-01: Unified desktop and mobile navigation on homepage, Blog, seven articles, template and four Data pages. Home/About/Blog/Data/Gallery/Connect; existing Focus/Journey anchors still work. Homepage scrolling highlights the corresponding navigation section. Updated header controllers and regression expectations together.

- 2026-12-01: Introduced bilingual Blog filters (all/community/opinion/research/social analysis), category counts, URL-persistent category selection, estimated reading time at 180 words/minute, and related article links on all seven existing articles. English listing translations completed where missing; original article bodies remain Nepali and byte-for-byte unchanged. Shreenagar receives a clearly dated field-note summary, not a new status verification. No new blog post published. Shared discovery.css handles new components. Browser testing pending.

- 2026-12-01: Strengthened independent Data library with bilingual landing content, three compact dataset cards with explicitly defined summary measures, and research/correction policy. Each existing explorer now has a structured reference-year, definition, method, limits, original-source link and dated correction-log baseline. No numeric values or data payloads changed; no claim that historical discrepancies are resolved. Original explorer interfaces remain primarily Nepali. Election noindex preserved. Source comparisons checked; live verification pending.

- 2026-12-01: GitHub Actions identified static regression checks that required bare translation-key syntax. Updated them to support JSON-quoted keys and verify all six navigation labels, without weakening data integrity checks. Added a local-checkout Chromium smoke job for viewport matrix, theme overflow, navigation, filtering, thumbnails, gallery, article related links and explorer source navigation. This is not a live Cloudflare browser check.

- 2026-12-01: GitHub Actions static job passed both the full Blog design and Data integrity suites (run 46573080990, commit d156fce). Fixed final English Data card state label and corrected the browser test's expected English heading after language switch. Live deployment remains unverified.

- 2026-12-01: Chromium run 46573250713 completed all 62 route/viewport/theme layout checks with no reported page overflow; the static jobs passed. Two immediate visibility checks for Child Marriage hash links failed. Made tab activation synchronous before native anchor navigation, retained history and deep links, bumped child-only JS cache key, and added waits plus source navigation checks for Population and Elections. No child marriage panel markup or data changed.

- 2026-12-01: User-directed terminology and biography correction. Use **भंगहा** throughout Nepali text and **Team** instead of the former Nepali equivalent. Preserve English Bhangaha, URLs, paths, dataset numbers and article layouts. Timeline now uses 2014 (engineering completion), 2014 (professional journey), 2018, 2021, Beginning 2025 and Early 2026. Added the official LifeOfQA spiral wordmark via its publication CDN with text fallback and an Introduction/About border. Election integrity check permits precisely the requested spelling normalization in one polling-place label while retaining the original fingerprint for all other bytes. No draft is published by this change. Raster images are not edited.

- 2026-12-01: Replaced external LifeOfQA wordmark with the user's exact 176×176 transparent spiral WebP, stored at assets/lifeofqa-spiral.webp (original Git blob verified). Icon and LifeOfQA text share one flex row; platform title rows have equal minimum height and dark mode inverts the black icon for contrast. Updated homepage CSS cache key. No article or other section changed. Live browser rendering unverified.

- 2026-12-01: Unified all three standalone Data Explorers with /data/explorer-standard.css, loaded last and scoped to explorer-unified. Population no longer inherits the 790px article reading width; all explorer heroes, workspaces, tab rails, panels and research records share the 1100px wide layout and common responsive gutters. Standardized sticky topic rails, active states, filter controls, card typography/spacing and table styling, preserving original table contents, election JSON and topic/ward/search/export logic. Election hero moved ahead of its existing warnings for consistent hierarchy; no information removed. Blog article CSS unchanged. Added static checks and actual cross-explorer geometry checks in Chromium at 320/390/768/1440px, both themes; live verification pending.

- 2026-12-01: Removed extra inset from full-width election table groups so the overview tables align with the same panel padding as Population and Child Marriage. Common table scroll height and sticky headings. Added explicit overview table bounding-box assertions and bumped shared stylesheet cache key.

- 2026-12-01: Confirmed successful static and Chromium regression jobs for Explorer alignment (run 46578994763). Synchronized active project rules, homepage/timeline/branding, Blog inventory and discovery, all three Explorer designs and research records, and outstanding verification. Retained dated history; earlier notes describe their own historical state, not current instructions. Documentation-only change.

- 2026-12-01: Replaced the My story / मेरो कथा portrait with the supplied dark-shirt photograph, resized and WebP-compressed to 400×384 without cropping or retouching. Uploaded Git blob matched the locally prepared asset byte-for-byte. Increased desktop maximum width from 190px to 260px and mobile maximum from 145px to 220px, preserved aspect ratio, updated bilingual alt text and cache keys. Hero and other sections unchanged. Live rendering not yet verified.

- 2026-12-01: Added standalone Expressions / अभिव्यक्ति per approved concept. Empty original-content inventory; no writings published. Seven-link public navigation with bilingual active section, homepage Writing link, shared theme, responsive ivory/navy/gold cards, language/category filters, copy action and regression coverage. Existing Blog article bodies and data payloads untouched. New CI and production rendering not yet verified.

- 2026-12-01: Published the first nine author-supplied Expressions in supplied order, with original wording, paragraph and line breaks, and original mixed-language wording retained. Removed only the enclosing quotation delimiters used to separate entries; no composition dates or new titles invented. Editorial classification: six Thoughts & Reflections and three Poetry; eight Nepali, one Hindi. Updated content cache key and browser checks to verify real inventory rather than assume an empty collection. Existing Blog, Data, homepage and design unchanged. CI/live verification pending.

- 2026-12-01: Added two author-supplied Hindi poems to Expressions, newest entries first in supplied order. Preserved all original wording, punctuation, spacing and line breaks, removing only enclosing quotation delimiters. No invented titles or dates. Collection now contains eleven entries; existing nine entries unchanged. Bumped content cache key; existing inventory-driven browser checks require no modification. CI and live deployment verification pending.

- 2026-12-01: Replaced repeated domain labels on all Expression card footers with an icon-only blue heart. Filled on confirmed Like, outline when unliked; toggle uses shared persistent reader identity and namespaced D1 likes, no visible count or comments. Copy and all eleven original writings unchanged. Added browser checks using mock API responses and cache versions. Live D1/Cloudflare verification pending.

- 2026-12-01: Prior browser regression (46624404314) exposed a reset button hidden by its empty-state parent whenever filtered results existed. Moved it into the filter area, keeping it hidden by default. Added Worker route regression using a D1 stand-in for like/unlike, reload state, duplicate prevention, origin and published-ID validation, Blog isolation. No production data mutated by tests.

- 2026-12-01: Superseded icon-only Expressions likes with the author-requested Blog-style rounded heart + Like/Liked text and visible count, using Blog light/dark control colors. Counts are obtained from existing API GET/POST responses, independently per expression; unknown initial count is shown as a dash until loaded. Card palette, Copy, all eleven writings and database/API unchanged. Updated cache keys and browser assertions for count, reload and unlike. Production verification outstanding.

- 2026-12-01 (review branch): Introduced shared editorial components and individually reviewed all seven published articles. Education pilot: requested emphasis, pull quote and close. Child marriage: survey caveat, outcome insight as pull quote, final question. Population: people-versus-count distinction, projection caveat, close. School: functional sanitation, opportunity, language limitation and learning-outcomes insight; reduced legacy boxes. Governance: roles, fair allocation and final statement. Shreenagar: safety note, community agency, outcome insight; retained final question as selective emphasis, reduced legacy boxes. Leadership opinion: central leadership criteria and original close. Original text/markup recoverable exactly by reversing the documented presentation changes. No drafts published; no edits to registry, research sources, shared navigation, engagement/print JS or other sections. Branch review only; dedicated browser results and production deployment not yet verified.

- 2026-12-01 (review branch): Existing static content-integrity, Blog, Data and Expression API checks passed in run 46662649016; previous complete standard regression passed for all seven article updates (46662135139). Neutralized legacy automatic strong-only background rules on plain paragraphs so inline emphasis never creates an unintended card; browser checks no longer require future articles to contain highlights. Final branch regression and live production verification remain separate.

- 2026-12-01 (review branch verification): Final implementation commit `874dcdce321584f0cc102addd78b217c3139564c` passed both static and browser jobs in [GitHub Actions run 46662917991](https://github.com/deepakkarn/deepak-personal-website/actions/runs/46662917991). All 84 editorial article/viewport/theme checks passed (seven articles × six viewport widths × two themes), along with the existing site smoke suite, exact formatting-only integrity comparison, actual theme switching/reload persistence, selected block contrast and overflow checks, mock Like/Unlike, Share menu, back-to-top and PDF control. Chromium produced both education and population PDFs without background graphics; print DOM text was preserved and selected blocks remained visible with dark print text. Before/after education screenshots at 390/1440px in both themes and two PDFs are in the `editorial-browser-evidence` artifact (https://github.com/deepakkarn/deepak-personal-website/actions/runs/46662917991/artifacts/15496011638). No manual real-device/assistive-technology audit, external link audit, 200% browser text zoom audit, manual visual PDF pagination review, or live production verification is claimed. External requests were blocked during tests; likes were mocked, not written to production. Draft PR #3 awaits author review. This verification record is documentation-only and does not modify the tested implementation.

- 2026-12-02: Published the author-supplied article “नागरिक सशक्तीकरण : सुशासन र विकासको एक महत्त्वपूर्ण आधार” as a research-informed Opinion / Governance post at /blog/posts/nagarik-sashaktikaran.html (clean Cloudflare URL /blog/posts/nagarik-sashaktikaran). Source wording, ordering, all seven reference entries and their URLs, conceptual model and qualifications preserved, except 5 instances of the previously authorized भंगाहा → भंगहा spelling normalization. Adapted supplied emphasis to the shared semantic components and added a contents list and two related reading links. Original 1536×864 cover composition preserved and JPEG optimized to 240,798 bytes (verified Git blob 2b087b206f7c3fd676169e6dba912499da7aec06); the same image is used for article, listing, homepage and social metadata. Newest-first registry, cache versions, comment notification title and regression coverage updated. No existing article body or dataset changed. Source preservation checked before commit; CI, production rendering and external sources not independently verified in this publishing task.

- 2026-12-02: First citizen-empowerment publication regression (46882615975) reported a theme stylesheet ordering violation; Data integrity and Expression API passed. Moved theme CSS immediately before canonical article-standard.css, leaving article text, image and diagram unchanged. New run required for final status.

- 2026-12-02: Standardized the citizen empowerment article's seven inline references to S01–S07, matching the child-marriage article's compact underlined baseline style. Reusable `.editorial-citation` in `blog/editorial-components.css` (cache 20261202-citations1); accessible source labels and unchanged #ref1–#ref7 destinations, source entries and external URLs. Existing articles using this CSS received only cache-key updates; their content and original citation markup are unchanged. Static and browser regression assertions added. Future research citations follow the documented shared pattern. Live verification pending.

- 2026-12-04: Added the author-approved Nepali reflection beginning “हरेक यात्रा पूर्ण नक्साबाट सुरु हुँदैन।” at the top of Expressions, under Thoughts & Reflections. Preserved both paragraphs and exact original wording; removed only outer quotation delimiters. No title or composition date invented. Existing eleven entries, stable IDs, likes, design and other sections unchanged. Updated entries cache key and inventory count; production verification pending.

- 2026-12-05: Added a dedicated, evergreen 1200×630 PNG social preview for the Blog landing page at `/blog/social-preview.png`. Ivory/navy/gold DK identity, Nepali heading “लेख तथा विचार”, short English subtitle and book illustration; independent of individual article covers. Added complete static Open Graph and Twitter large-image metadata, Nepali title/description and canonical URL in `blog/index.html`, with regression assertions. The repository image blob matches the prepared PNG byte-for-byte. No changes to visible page content, registry, individual posts, other sections or existing covers. Facebook cache refresh and production verification are separate and remain unverified.

- 2026-12-10: Added the author-approved Nepal Infrastructure Summit 2026 recap using the shared article template, original reviewed text, source caveats, 12 session headings, nine-section TOC, 22 reference entries and scoped editorial visuals. Added approved AI-assisted 1439×810 JPEG cover (blob verified against prepared JPEG), canonical/OG/Twitter metadata, Conference Recap filter, home/blog registry, and regression inventory. Pre-commit structural checks passed; full CI, live deployment, external source availability and device-level verification remain separate. No existing article content or shared design stylesheet changed.

- 2026-12-10: Published the author-approved thematic Conference Recap revision (Version 5.0) at the existing Nepal Infrastructure Summit 2026 article URL. Replaced only the summit article body with the approved review content, removed the specifically requested Facebook video paragraph and closing coverage note, retained the introductory scope and other claim-specific qualifications, 23 source references and internal citations, existing cover, canonical URL, shared template and interaction controls. Updated summit-only outcomes grid selector, article description and registry reading estimate. Static ID, reference-anchor, cover-path and shared-shell checks passed before commit. External source availability, full livestream coverage, CI, browser rendering and live deployment are separate and not independently verified here.

- 2026-12-11: At the author's request, removed the remaining Deep Research process note above the summit references, replaced the cover with the supplied original conference portrait (web-optimized JPEG, uncropped, 1200×1470, verified Git blob `5249e91a144d40a246f0e15fd9dd1df40614ee35`), and changed the publication date to 2026-12-11 (Nepal time). Updated the article, listing/home registry, social preview metadata and registry cache keys. Kept the canonical article URL, all 23 references, conference dates, claim-specific qualifications and shared design. The old cover asset remains available for older cached links. Static checks passed; live deployment and browser rendering not yet verified.

- 2026-12-11: Replaced the summit article's portrait cover with the exact author-supplied landscape editorial poster (1536×864 WebP; Git blob `793055e5f5c62a65fb6c3a14a7374a224b734286`). Updated hero, listing/home thumbnail registry, social image metadata and registry cache keys. No regeneration, cropping or changes to embedded poster text (which reads 10 December); article publication date remains 11 December 2026. Article body, references, URL and shared styling unchanged. Static checks passed; live rendering and social-platform cache refresh not verified.

- 2026-12-11: Fixed mobile Blog index metadata alignment for the featured card. Its desktop grid `align-self:end` became right alignment when the card switched to a column flex layout at 700px and below. Mobile now stretches the metadata row; shared card metadata explicitly aligns left and wraps. Preserved existing card gutters, cover images, article content and desktop featured layout. Updated listing CSS cache key and added static and browser regression checks (all card metadata starts at its title's left edge, both languages and themes). Source-level checks passed; browser/CI and production verification pending.

- 2026-12-11: Replaced the summit editorial poster with the approved corrected-date version showing 11 December 2026 (web-optimized 1535×864 WebP; verified blob `a51e3a3a308ae2dec49c987a00b203179d885e60`). Updated article hero, OG/Twitter image metadata, shared post registry thumbnail and home/listing registry cache keys. Article text, publication date, references, canonical URL, and shared design remain unchanged. Source-level checks passed; live deployment and social cache refresh not independently verified.


- 2026-12-15: Citizen Research & Analytics V2 expands the authenticated, no-store aggregate endpoint to the published questionnaire schema (62 questions). Reports conditional eligibility, valid/missing/invalid answers, option counts, priority ranks, service satisfaction, Nepal-date participation, ward affiliation coverage, hypothetical budget mean/median/distributions and exploratory keyword themes (minimum five matches, no verbatim text or individual export). Dashboard supports version/sector/priority selectors, nine-sheet native XLSX, per-dataset CSV, JSON and print of current view. Existing public survey, database schema, responses and portal authentication unchanged. Ward preference cross-tabs intentionally not included; coverage is participation only. Synthetic checks passed; real browser, Excel application, production D1 and deployment verification pending. Whole-version query suitable for current small dataset; production scale/load limits not yet tested.


- 2026-12-15: Questionnaire v2 preserves all 62 IDs, wording and options; requires 37 single-choice, 20 multiple-choice and one complete budget allocation when applicable, leaves four text items optional. Browser blocks Next and review until complete; API rejects omitted required answers and empty required multi arrays. Version 1 and stored responses remain unchanged. Publish via migrations/survey/0003_questionnaire_v2.sql in SURVEY_DB after code deployment; latest published version automatically selected. Sessions started under v1 may require reopening after activation. Synthetic validation checks passed; real-browser and production migration verification pending.


- 2026-12-15: Supersedes the questionnaire v2 rollout above. At author's request, retain existing v1 questionnaire and D1 database, enforce completion only in browser according to question type (all applicable non-text items, including allocation; four optional text items). Restored original API and backend tests; removed unused v2 migration and schema from repository. Do not apply v2 migration. Existing records and analytics unchanged; direct API submissions can still bypass the new UI-only required rules. Synthetic browser-logic checks passed; production browser/deployment unverified.
- 2026-12-15: Added five author-approved Thoughts & Reflections in supplied order (three English, two Nepali) in commit 2630e69; refreshed entries cache key with the intro update. Added the original sketch as a compact transparent 178×180 WebP (3,328 bytes; matching Git blob `0a3deffbc9fb8f2125b05c39a3ca2a8de7e2991f`), scoped responsive intro layout, and portrait browser assertions. Existing expression inventory and individual cards, filters, likes, shared shell and database untouched by the portrait change. Source-level scope and image blob identity checked; full CI and production rendering remain unverified.

- 2026-12-15: Published author-approved Bhangaha LGPAS 2081/82 research article at /blog/posts/bhangaha-lgpas-2081-82 using the shared template, responsive SVG bars and donut, KPI cards, comparison table, source caveats and improvement benchmarks. Registry, homepage/listing cache keys and static guard inventory updated. No approved cover supplied; omitted rather than inventing one. Article prose condensed for web, spelling normalized to भंगहा. Government score verification, direct news links, full regression, browser and production verification remain outstanding.

- 2026-12-15: Expanded LISA, FRA and LED in the LGPAS article and restored national category percentages. Existing charts and scores retained. Exact earlier chat visualization and full original prose not recovered; visual parity and live deployment unverified.

- 2026-12-15: LGPAS visual revision based on author screenshot: rounded theme-adaptive chart cards, prominent right-aligned scores, proportional rounded HTML progress tracks, red Bhangaha emphasis and two ratio cards with mini bars. All existing chart values retained. Browser and deployment verification outstanding.

- 2026-12-15: Mobile screenshot follow-up: enforce two-column KPI grid, compact spacing, rounded chart tracks and card styling using article-scoped CSS after shared stylesheets. Desktop three-column KPI grid; comparison ratios remain two columns. Live browser verification pending.

- LGPAS mobile spacing fix: article-scoped final stylesheet overrides shared prose margins, forces compact two-column KPI grids with 10px gaps and compact chart spacing; acronym panels remain single-column. Live mobile verification pending.

- 2026-12-17: Added four Nepali poetic Expressions in supplied order, using the latest conversationally refined versions and preserving line breaks; fourth entry is exactly the author's two-line text. No titles, composition dates or translations added. Existing seventeen entries, stable IDs, card styling and engagement logic unchanged. Updated entries cache key and inventory count. Source syntax, unique IDs, unchanged prior entries and isolated likes regression (unrelated survey imports stubbed locally) passed. Unmodified likes test fails at module loading because of relative survey imports from a data URL; full CI and live deployment remain unverified.

- 2026-12-17: Added the author-approved Nepali poem beginning “म अल्फा हुँ कि सिग्मा हुँ,” at the top of Expressions, preserving the wording and stanza break. No title, date or translation added. Existing twenty-one entries, stable IDs, styling and engagement logic untouched. Updated inventory count and cache key. Source checks passed; live deployment verification pending.

- 2026-12-17: Connected the author's exact manually uploaded LGPAS cover at `blog/assets/bhangaha-lgpas-cover.webp` (1536×864 WebP, 108,896 bytes; verified Git blob `ecd3eb73a159e5212d4276eb5dd3c64223e1d10a`) to the standard article cover, Blog listing, homepage latest-writing card and article Open Graph/Twitter large-image metadata. Updated both post-registry cache keys, added cover-source/preview assertions and synchronized stale home/listing cache-version expectations and browser article/filter counts with the existing current inventory. Article body, data, references, publication date, canonical URL, shared styles and all other covers are unchanged. Local image decoding, exact article body preservation, JavaScript/Python syntax and full static Blog design guard passed (10 articles plus template). Local Chromium launch failed because the executable was missing; GitHub browser CI, live Cloudflare rendering and social-platform cache refresh remain outstanding.

- 2026-12-17: Verified live Cloudflare deployment of LGPAS cover commit `d677a3e8bc533d474b0ded27415b51867a59a3f3` in a desktop browser: article cover visibly rendered and decoded at 1536×864; Blog listing and homepage latest-writing thumbnail both loaded the same image; deployed article Open Graph image points to that asset. GitHub Actions run 49979188860 confirmed Blog design regression passed. Expression Likes and Data integrity failed, as they also did on the immediately preceding upload-only commit (run 49978666849); no unrelated fixes attempted. Browser suite concluded failure at time of this note; mobile-device and social-platform cache verification remain outstanding.

- 2026-12-17: Audited the live Blog index and all ten published articles. Confirmed LGPAS clean canonical URL caused engagement.js to return before rendering; older posts used .html canonical metadata. All had a 760px reactions panel alongside 790px Share/Related panels; LGPAS related reading followed feedback, while nine others placed it before sharing. Standardized all ten article endings and template, added latest Citizen Engagement navigation, restored shared geometry and consistent related cards, and normalized canonical URL only for the existing .html database key. Original article prose, figures, source links, dates, covers, canonical metadata and production database unchanged. Static Blog design guard passed for all ten posts and starter template against fetched source; JS syntax and exact #full-article preservation passed. Local Chromium could not launch because the executable is missing; added dedicated 140-case browser regression with mocked APIs and updated CI, pending results. Live verification pending deployment. No production mutations performed.

- 2026-12-17: Verified Cloudflare deployment of Blog contract commit `55151bb1663e929c7a7e0b32d8a21bafb237459d` in a live desktop browser (1363px viewport) across all ten published articles. Every article displayed the same Share → reactions → two related cards → bottom navigation order, each at 790px with identical left edge; no full-page horizontal overflow. All Like and Comment actions enabled after the live API loaded, the PDF control present, and eight navigation links rendered. Opened and closed LGPAS sharing menu/comment form successfully without posting or changing counts. GitHub Actions run 49980567235 passed Blog design regression; previously existing Expression Likes and Data integrity failures remain. Browser CI and real mobile/print/submit verification outstanding. Corrected smoke test expected runtime navigation count to eight for legacy Explorer HTML too, since nav-current.js inserts the eighth link. No changes to Explorer data or UI.

- 2026-12-17: First GitHub run 49980567235 passed existing editorial browser/print regression (all ten posts at six widths in light/dark). The newly added shell test failed before page loading due to a Playwright route-handler callback signature, not an observed layout defect. Corrected the test fixture and made API-key assertion parse the query instead of matching encoded text; rerun required. The earlier smoke timeout was due to the already corrected legacy Explorer runtime navigation count.

- 2026-12-17: Corrected test rerun [49980938033](https://github.com/deepakkarn/deepak-personal-website/actions/runs/49980938033) passed the Blog design static guard, the general Chromium responsive/discovery job and the dedicated all-article interaction shell regression (140 cases: ten articles × seven viewport widths × two themes; mocked like/unlike, comment form, share menu and PDF-button activation at 390/1440px; no production mutations). Previous run 49980567235 passed editorial browser and print regression. Latest run's Expression Likes API and Data integrity checks still failed, pre-existing issues outside Blog shell scope. Real production comment submission, social sharing destinations, print dialog/download on every device and physical mobile-device verification were not performed. No changes made to those systems or stored records.

- 2026-12-17 (overall brand review): Reordered homepage writing ahead of About, made writing the primary CTA and Data accessible from hero, shortened repetitive biography and normalized English job terminology, removed decorative section numbering, reduced floating Connect prominence, added bilingual original-language labels to article cards. Added open research questions and direct LGPAS report portal link (retrieved page did not expose local original results); no existing numeric values or cover assets changed. Clarified engagement survey purpose, stored fields, access, voluntary/nonrepresentative nature and absence of confirmed retention period. No DB migration, response deletion or new collection. Standardized active navigation cache keys and repaired Worker regression import using explicit ESM package scope; included existing survey tests in CI. Local 17 Node tests and protected Data guard passed; local Blog static guard lacks three actual binary cover files in this source-only checkout; CI on complete tree and live deployment are separate checks. Expanded browser regression for engagement, homepage ordering and article language labels. Primary source reconciliation, retention decision, actual device/accessibility review and field CWV remain outstanding.

- 2026-12-17 (brand refinement verification): [GitHub Actions run 49985466841](https://github.com/deepakkarn/deepak-personal-website/actions/runs/49985466841) passed Blog static design, protected Data integrity, Expression likes and survey validation, Chromium responsive/discovery, all-article interaction shell, and editorial reading/print steps. Follow-up removal of the final decorative intro number passed all static checks in [run 49985561342](https://github.com/deepakkarn/deepak-personal-website/actions/runs/49985561342); its full browser rerun was still in progress when recorded. Live Cloudflare desktop smoke confirmed reordered homepage sections and three bilingual language labels, all ten Blog cards with original-language labels, no page-level horizontal overflow at observed 1348px, survey transparency notice before unchecked consent and disabled Start, latest LGPAS direct report link and visible Share/PDF/Like/Comments/Comment buttons. No real response, comment, or reaction was submitted. No physical-device, assistive-tech, source reconciliation, retention policy or measured CWV certification claimed.

- 2026-12-17 (thumbnail clipping fix): The homepage card image height attribute was not overridden by responsive CSS, producing tall cropped cards at smaller column widths; Blog listing normal/featured cover rules shared the crop risk. Applied explicit responsive 16:9/height:auto and contain fit to all homepage and Blog index cover images, retained original images and existing grid/card links, and anchored home language labels at the bottom of each equal-height card. Updated both CSS version keys. Added Chromium regression assertions for real image decoding, 16:9 computed geometry and contain fit at all seven widths and both themes, including the featured Blog card. CI and live rendering verification pending.

- 2026-12-17 (cover clipping verification): Live Cloudflare desktop check at 1348px confirmed all three homepage images fully decoded, each 355×200px with contain fit (previously 355×450px); visual checks in Nepali and English showed complete titles/portraits with aligned language labels. All ten Blog list frames computed at 16:9 with contain fit, including the featured card. Chromium responsive/discovery regression (including new cover-frame checks) and all-article shell tests passed in [run 49988526834](https://github.com/deepakkarn/deepak-personal-website/actions/runs/49988526834); its static guard failed only because the expected Blog CSS cache key was stale. The follow-up cache-key assertion update passed the entire static job in [run 49988669031](https://github.com/deepakkarn/deepak-personal-website/actions/runs/49988669031); browser dependency installation failed in that follow-up run, unrelated to the unchanged CSS. No cover art or article content changed. Physical-device testing not performed.

- 2026-12-17 (survey welcome): At the author's request, reduced the mobile welcome page's vertical footprint to keep the Start action near the first screen. Kept the title, a concise independent-study purpose/non-official notice, operator, voluntary participation and no-name/phone/email/data-use summary visible. Placed all five existing study/privacy/transparency paragraphs unchanged inside a closed-by-default, keyboard-accessible native details/summary control before consent; no disclosure removed. Both existing unchecked adult and voluntary-consent checkboxes remain mandatory, and the Start handler also verifies both flags. Added welcome-only responsive spacing and cache-key updates; question/review/submission behavior, 62-question schema, consent version, databases, analytics and stored responses unchanged. Added a mock-API Chromium welcome/consent regression at 320, 375, 390, 430, 768, 1024 and 1440px. Local JS/Python syntax and all 16 existing Survey Worker validation tests passed; full browser CI, mobile Messenger/physical-device layout and live deployment verification pending. No real survey response submitted.
- 2026-12-17: Created the Expressions landing-page social preview at the author's request using the existing Engagement preview as the design reference (1200×630 PNG, 110,190 bytes, Git blob `dae72f6ebe1d1abe6422f7ec3d3caaf28ec29865`). Added full Open Graph/Twitter tags, image alt, dimensions and secure URL, and regression assertions for metadata and served PNG. Preserved canonical URL, visible page, intro portrait, all writings, navigation, filters, likes and database. Local image decoding/visual review and exact Git blob identity verified; CI, live deployment and social-platform cache refresh checked separately.


- 2026-12-20 (manual Blog newsletter): Added opt-in email subscriptions to the Blog list and all article pages/template, with double confirmation, Turnstile, explicit consent, signed-random confirmation/opt-out links, bilingual UI and no open/click tracking. The private Editor Portal now has Subscribers (search, status, CSV, named groups including Regular Readers), Blog Publishing (select a published article, language/subject/note, all/selected/group recipients, exact eligible-recipient preview, owner-only test and explicit send confirmation), and Email History (provider acceptance, failure, skipped and uncertain outcomes rather than claimed inbox delivery). Reuses BLOG_DB, RESEND_API_KEY, TURNSTILE_SECRET_KEY and BLOG_NOTIFY_TO; sender is updates@notify.deepakkarn.com. The authenticated Subscribers tab initializes the additive schema idempotently (migration 0004 is also supplied), then the owner explicitly enables it. Existing comments, survey and analytics tables/routes are unchanged. No past commenter is subscribed automatically. Subscriptions are invisible publicly until enabled; no email is sent solely because an article is published. The provider's transactional quotas apply to both comment notifications and newsletter emails. Confirmation requests are capped at 30/day and one per address/15 minutes to protect shared quota. Sending uses batches of 100, up to 1,000 selected recipients per confirmed operation, and a unique per-article/subscriber reservation to prevent duplicate sends, including uncertain provider outcomes; explicit rejections are retryable. No delivery/bounce webhook or open tracking in this version. Unsubscribe GET never mutates; explicit link action or RFC8058 POST does. Keep posts.js strict JSON inside its existing assignment so the Worker can validate published article IDs without evaluating JS; registry entries were preserved semantically unchanged. New API tests use in-memory SQLite and mocked Resend/Turnstile (no real emails); browser regression in CI. Owner should initialize, enable and send an owner-only test before announcing to readers.

- 2026-12-20 (newsletter discovery and sharing): At the author's request, placed the existing consent-based subscription form immediately below the latest article cards inside the homepage's Articles & Reflections section (no popup, sticky prompt, or additional nav tab). The shareable public URL is `https://deepakkarn.com/blog/subscription/`: visitors without a token see the existing opt-in form directly, with both English and Nepali language choices, a disabled/unavailable state, and Cloudflare Turnstile loaded only after consent. Confirmation/unsubscribe fragment links still remove the token from the address bar and make no mutation until explicit reader action; management mode never mounts the signup form. This page also gives a concise single-language success state, retaining site language preference and an explicit language switch. Added a branded 1200×630 PNG preview at `blog/subscription/social-preview.png` and canonical/Open Graph/Twitter metadata, matching the Engagement preview's navy, ivory and gold language. No subscriber data, email quota, manual-send workflow or Worker routes changed. Updated shared newsletter asset cache keys wherever consumed and extended mocked browser tests for homepage/direct signup, consent, language, disabled flag, metadata/image dimensions, and the explicit confirmation/unsubscribe actions.

### Homepage Editorial Split (review branch, 2026-12-20)
- Homepage-only visual redesign: profile portrait and identity on the left; directory cards for About, Blog, Expressions, Data & Research, Citizen Engagement, Gallery, and Connect on the right. Responsive stacked layout on smaller screens. Latest three articles and the existing newsletter block remain immediately below.
- Existing About, journey, research highlights, gallery, and Connect content is preserved in accessible native expandable sections, including legacy hash links and gallery controls. Existing English/Nepali language and light/dark theme controls remain.
- No change to newsletter, portal, Worker, database, API, or individual destination pages. The site regression workflow captures real Chromium screenshots across both themes/languages for review. Main is not merged pending visual approval.

### 2026-12-30 · Remote work from Nepal
- Author-approved Nepali personal essay at /blog/posts/remote-work-from-nepal. Uses the shared template, Opinion filter, bilingual listing, clean canonical URL, sitemap, approved cover and three captioned photos. The home-office screen is obscured. Photo links open full-size WebP files. No other articles, shared layout, Worker or subscriber settings changed.
- Updated the inventory, expected filter counts and registry version. Local checks passed for discovery, Blog design, Data, Worker tests, homepage, survey welcome, newsletter, print and 154 article viewport/theme cases with mock interactions. Check production separately after deployment. No subscriber email requested.

### 2027-01-01 · Author profile
- Keep /author/deepak-kumar-karn/ out of site menus. Use the template's linked byline and its author URL in BlogPosting while retaining the homepage Person @id. The discovery audit checks profile identity, bylines and sitemap.
- The profile uses the shared language preference, theme, newsletter and posts.js registry. Update its registry query version alongside the blog when publishing. LifeOfQA 30+ and 12+ years are maintained manually.
- Local checks covered discovery, article design, Data, Worker tests, 154 article viewport/theme cases, profile navigation, two languages, responsive layouts and sharing fallback. No live subscription or engagement writes.
- The author portrait and its Person image use /assets/deepak-kumar-karn-author.jpg. The home portrait and social card remain separate.
- Author link previews use /assets/previews/deepak-kumar-karn-author.jpg (1200 × 630 JPEG) for Open Graph and X. Keep the homepage preview independent.

### 2027-01-02 | Blog subscription invitation
- Shared bilingual signup forms accept an optional private name (100 characters). A separate newsletter_names table is created at setup or automatically in the signup batch for existing installations. The private subscriber view supports name search and CSV. Active addresses cannot be renamed by public submissions. Consent, verification and sending caps are unchanged.
- On article pages the invitation appears when the viewport midpoint reaches 30% of the article. Dismissals pause prompts for three days, then 30 days from dismissal three onward. Signup pauses for 30 days. Confirmation or Already subscribed hides prompts in this browser until unsubscribe or storage reset. No address or name is stored in browser preferences.
- Local simulated Worker newsletter regression passed, including optional names, existing installations and duplicate protection. Browser coverage added for three widths. Local Chromium executable unavailable. Verify CI and production separately. No live signup or mail sent.

### 2027-01-02 | Timed invitations
- Reuse the newsletter dialog on the homepage (25 seconds), About, author profile, Gallery and Expressions (30), blog listing (20) and Data pages (40). Count focused, visible time only. The third distinct eligible page in one tab uses 10 seconds. Articles always use reading depth. Connect, survey, engagement and subscription management have no timed prompt.
- One prompt per browser session using a session cookie with no identity and a sessionStorage fallback. Preserve existing longer dismissal preferences. Suppress during form entry and modal interactions. No API, email or database changes.
- Added browser regression cases for the shared UI, home disclosures, form protection, timing and session rules. Verify CI and deployment separately.
