# PROJECT_CONTEXT.md

> Living project handoff for deepakkarn.com. Read this file and inspect the current repository before making changes.
>
> Last reviewed: 2026-12-01  
> Repository: https://github.com/deepakkarn/deepak-personal-website  
> Default branch: `main`  
> Latest revision: follow the current `main` branch (do not rely on a stale pinned SHA)

## Project documentation policy: ONE canonical context file

**`PROJECT_CONTEXT.md` is the sole project-wide record of development rules, architecture, decisions, issues, verification, and maintenance history.** On 24 November 2026, the former short `context.md` was consolidated here and retired. Do not recreate it or introduce a parallel `CONTEXT.md`, handoff, or rules tracker. The repository's `README.md` may link here, but must not become another project history.

**Before any future development:** read this file, inspect the latest `main` branch and relevant implementation, then follow the applicable technical references. **After substantial changes:** update this same file with what changed, why, how it was checked, and what remains unverified. Keep decisions current without deleting useful historical context or rewriting facts as production verification.

The former `context.md`'s mandatory requirements are preserved in this file: one shared design across all published Blog posts; the 1100px hero/790px reading-column contract; equal mobile gutters without page-wide overflow; a shared, accessible and high-contrast floating Back-to-top/Reactions stack; no one-off article language switch; shared article template and regression checks; and truthful separation of static tests from live Cloudflare/device validation. Full specifications are in section 0 and the dated implementation records below. `blog/README.md`, `blog/article-standard.css`, `blog/posts/_template.html` and `blog/check_article_design.py` remain **implementation resources**, not competing project-wide context documents.

## 0. MANDATORY BLOG DESIGN RULE (read before any article change)

**User confirmed on 24 November 2026 that every published blog article must have the same layout, theme, typography, header, footers and mobile reading margins. This is a hard requirement, not a styling suggestion.**

- The **single source of truth** is `/blog/article-standard.css`, with the current query version taken from the template and regression guard. It MUST be the **last stylesheet loaded** on every published post (after any per-page CSS).
- Every published article uses `<body class="blog-article">` (or `class="blog-article bhangaha-article"` when specialized data components exist).
- New posts **MUST** start from the rewritten `/blog/posts/_template.html`, NOT fresh ad-hoc HTML. Read `/blog/README.md` for the complete publishing contract/checklist.
- Unified design: warm paper `#fbf7f0`, deep green-black typography, subtle warm brown accents, Noto Sans Devanagari / DM Sans, 1100px shared outer frame across homepage, Blog, mastheads and covers, **790px maximum prose measure; preserve article-specific alignment**, consistent section heading rhythm; shared side gutter `clamp(17px,4vw,44px)` on every viewport.
- Shared article anatomy: consistent six-link DK navigation (Home, About, Blog, Data, Gallery, Connect) and theme/language controls, `← सबै लेखहरू`, neutral category, large heading, optional subtitle, author/date/type, optional real cover, reading-column text, shared expandable Share menu, shared Like/Comments, `← अरू लेखहरू` / `मुख्य पृष्ठ`, standard footer.
- Specialized content (Bhangaha demographics data tables/charts, Shreenagar photographs/split layouts) may keep distinct visualizations, **but cannot change the overall layout or theme**. Bhangaha chart cards should align to the 790px reading width, not extend to 990px next to narrower paragraphs. Prevent page-wide overflow; keep table overflow inside scrollable containers.
- Shreenagar uses independently centered 790px narrative and 1100px photo frames, with paired rows stacking at 800px. Bhangaha retains its protected left-aligned 790px research column. Never apply universal nested left-edge reflow. Preserve unified mobile gutters, typography, section headings and navigation.
- All published articles are attached to the same design sheet. The current public article inventory is maintained in `blog/posts.js` and regression guard `POST_NAMES`. The obsolete `_template.html` was replaced; do not revert it.
- **Any future design change:** fix the shared CSS once, update its cache version in ALL affected articles and the template, then regression-check **every post**, not just the one requested.
- Do not add a unique per-post English/Nepali toggle; published body text is Nepali-only until an actual site-wide full translation system is designed. Homepage/Blog listing language switch is separate.
- Every published article must provide the shared **PDF / प्रिन्ट** action using `/blog/share.js` and `/blog/share.css`; A4 print styles live in the last-loaded `/blog/article-standard.css`. PDFs must include complete article text, figures and sources. Population article PDF links to the standalone nine-tab explorer instead of embedding its tables. Do not create separate page-level print handlers or a homepage-only PDF button.
- Automated static regression guard: run `python3 blog/check_article_design.py` from the repository root whenever changing any published post or its stylesheet. This command is documented in `blog/README.md`; it is a source validation aid, not a substitute for real responsive/browser screenshots.
- QA viewport matrix: **320, 375, 390, 430, 768, 1024, 1440px**, check full-page horizontal overflow, equal horizontal gutters, centered content, legible headings and chart labels, image cropping, share/comments, links, table scrolling, contrast and keyboard navigation. Preserve content and references.
- GitHub source/static tests were run on 24 November 2026: five posts + template each import shared style last; duplicate IDs 0, broken internal anchors 0, structural tag imbalance 0, sharing/comments/navigation present. Shared CSS braces matched; Bhangaha nine tabs and ten references intact. **Live Cloudflare page and real-device screenshot verification could not be completed from the available tools. Never claim it has been completed.**

**Canonical instructions:** `blog/README.md` + `blog/article-standard.css` + `blog/posts/_template.html`. Read these and inspect existing posts BEFORE editing, even for small fixes. No standalone reinvention of the article format.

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
- **Homepage assets/scripts referenced from `index.html`:** `styles.css`, `script.js`, `home-writing.js`, `blog/posts.js`, `analytics.js`, and `assets/`.
- **Blog:** available at `/blog/`, with individual article routes under `/blog/posts/`.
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
- Use correct spelling and typography for **भंगहा** in new content, and check existing content for inconsistent variants or accidental nonbreaking spaces.
- About Me text should be concise, personal, and scan-friendly, preferably with bullets.
- Profile includes **12+ years of professional experience** in software testing/engineering, and writing at **LifeOfQA**.
- For civic writing: clear observations, fair questions, verified facts when making factual claims, and no unsupported accusations or personal attacks.
- Do not conflate software testing with automated checking. Focus on learning, exploring, questioning, observation, risk, and judgment when relevant.

## 5. Homepage content and photography

Current homepage sections visible in `index.html` include:
- Header/navigation, hero, introduction or memory strip, About, Focus/Ideas, Journey, and Connect (plus other elements to confirm from the remainder of the file).
- Links into `/blog/`.
- Social/contact links and gallery elements should be preserved where implemented.

**Photo selections approved on 2026-11-21:**
1. **Photo 3:** main hero photo.
2. **Photo 1:** About Me photo.
3. **Photo 12:** Journey/Community photo featuring interaction with locals.

The historical photo-selection commit `8eda453` is titled **“Use selected hero, about, and community photos on homepage.”**

The homepage code examined points to:
- Hero image: `assets/outdoor.webp`
- About thumbnail: `assets/about-thumb.avif`
- Journey/community image: `assets/comm-4.webp`

Before replacing these assets, confirm their actual visual contents and mappings, not just filenames. Photo numbering belongs to the selection conversation and might not match asset filenames.

## 6. Blog and editorial features

- There is a separate blog index at `/blog/`, with article pages at `/blog/posts/...`.
- The latest development history includes a more compact blog index, featured writing above the fold, article-view analytics, comments management, and analytics UI work.
- Recent articles/topics include:
  - “विद्यालय छ, तर सिक्ने वातावरण कस्तो छ?”
  - “म राजनीतितिर किन आएँ?”
  - “एउटै पालिका, दुई निर्वाचन क्षेत्र”
- Blog content should be thoughtful, readable, evidence-based when factual, and natural in Nepali.
- Articles may have thumbnails or social-sharing images. Ensure the actual thumbnail and social preview work rather than assuming a commit means a successful deployment.
- Confirm the current comment moderation, public visibility, analytics counting, and clean article URL behavior by inspecting the relevant code and performing tests.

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

- /data/ is the public dataset library; /data/population/ and /data/elections/ are separate explorers. Blog remains the narrative area. Data cards use neutral decorative SVG artwork, not quantitative graphs or the author's portrait.
- Population: the standalone /data/population/ page owns all nine interactive tabs and ten source references. The article retains its narrative, figures, KPI summary and references, with a compact new-tab link instead of duplicated explorer markup.
- Elections: 148 published candidate records, 15 reported polling places in 2074, 28 matched repeated-candidate records, eight tabs. Master audit reportedly has 161 rows; the difference is unresolved until the actual master records are compared. Preserve original JSON hash, noindex, and partial archive notice. Never infer missing turnout or convert unknowns to zero.

## 12. Verification and unresolved work

- Run both `python3 blog/check_article_design.py` and `python3 data/check_data_pages.py` on a checkout. Static source parity and isolated Chromium checks were previously reported; neither proves production rendering.
- Verify live Cloudflare routes in both themes at 320, 375, 390, 430, 768, 1024 and 1440px; check navigation, layout, tabs, filtering, CSV, PDF and interactions. No completed live browser pass is recorded.
- Reconcile election records with the master audit and original sources before changing counts or indexing policy.
- Verify the standalone Population Explorer and article link in a real browser; do not reintroduce duplicated explorer markup.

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
