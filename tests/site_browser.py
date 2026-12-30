#!/usr/bin/env python3
"""Chromium smoke checks against a local checkout. No third-party tracking requests."""
from pathlib import Path
import subprocess
import json
import sys
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BASE = "http://127.0.0.1:8765"
WIDTHS = (320, 375, 390, 430, 768, 1024, 1440)
CORE = ("/", "/blog/", "/data/", "/expressions/", "/engagement/")
SLUGS = ("remote-work-from-nepal", "bhangaha-lgpas-2081-82", "nepal-infrastructure-summit-2026", "nagarik-sashaktikaran", "shiksha-bikas-ko-baliyo-aadhar", "balbibah-maile-dekheko-wastawikata", "bhangaha-population-analysis", "vidyalaya-chha-tara-sikne-batawaran-kasto-chha", "eutai-palika-dui-nirwachan-kshetra", "shreenagar-tin-mudha-ek-khola", "rsp-naya-netritwa")
EXPLORERS = ("/data/population/", "/data/elections/", "/data/child-marriage/")
errors = []

def check(ok, label):
    if not ok:
        errors.append(label)
        print("FAIL:", label, flush=True)

def visit(page, route):
    response = page.goto(BASE + route, wait_until="domcontentloaded", timeout=15000)
    check(response is not None and response.ok, route + " HTTP response")
    page.wait_for_selector(".site-header", state="attached")
    count = 8 # nav-current.js also supplies the eighth link on legacy Explorer HTML
    page.wait_for_function("count=>document.querySelectorAll('.desktop-nav a').length === count", arg=count)
    return page

def check_cover_frames(page, selector, expected, label):
    # Test computed geometry, not just whether the image URL loads.
    page.evaluate("selector => document.querySelectorAll(selector).forEach(img => img.loading = 'eager')", selector)
    page.wait_for_function("selector => Array.from(document.querySelectorAll(selector)).every(img => img.complete)", arg=selector)
    frames = page.evaluate("""selector => Array.from(document.querySelectorAll(selector)).map(img => {
        const rect = img.getBoundingClientRect(), css = getComputedStyle(img);
        return {width:rect.width,height:rect.height,fit:css.objectFit,loaded:img.naturalWidth>0};
    })""", selector)
    check(len(frames) == expected and all(frame["loaded"] and frame["fit"] == "contain" and frame["width"] > 0 and abs(frame["height"] - frame["width"]*9/16) <= 2 for frame in frames),
          label + f" full uncropped 16:9 cover frames: {frames}")

def layout(page, route, width, theme):
    visit(page, route)
    if route == "/":
        page.wait_for_selector(".home-writing-card", state="attached")
        check(page.evaluate("document.querySelector('#latest-writing').compareDocumentPosition(document.querySelector('#about')) & Node.DOCUMENT_POSITION_FOLLOWING") != 0, "writing before About")
        check(page.locator(".home-writing-card .blog-original-language").count() == 3, "home article language labels")
    if route == "/blog/":
        page.wait_for_selector(".blog-card", state="attached")
    page.evaluate("document.documentElement.dataset.theme = " + repr(theme))
    if route == "/":
        check_cover_frames(page, ".home-writing-card img", 3, f"Home {width}px {theme}")
    if route in ("/", "/blog/"):
        links = page.locator(".home-writing-card, .blog-card")
        check(links.evaluate_all("els=>els.length>0 && els.every(a=>a.pathname.startsWith('/blog/posts/') && !a.pathname.endsWith('.html'))"), route+" clean article links")
    if route in CORE + EXPLORERS:
        check(page.locator(".site-header .wordmark").evaluate("e=>e.getAttribute('aria-label').includes('DK.')"), route+" wordmark name")
        check(page.locator("#language-toggle").evaluate("e=>e.getAttribute('aria-label').includes(document.getElementById('language-label').textContent.trim())"), route+" visible language label")
    if route == "/engagement/":
        for _ in range(2):
            page.locator("#language-toggle").click()
            check(page.locator("#language-toggle").evaluate("e=>e.getAttribute('aria-label').includes(document.getElementById('language-label').textContent.trim())"), "Engagement language label after switch")
    if route == "/blog/":
        # Compare actual text positions, not just container alignment.
        for lang in ("ne", "en"):
            if page.locator("html").get_attribute("lang") != lang:
                page.locator("#language-toggle").click()
            expected = "मूल लेख नेपालीमा" if lang == "ne" else "Original in Nepali"
            card_count = page.locator(".blog-card").count()
            check(card_count > 0 and page.locator(".blog-card .blog-original-language").all_text_contents() == [expected] * card_count, "original article language on every card")
            check_cover_frames(page, ".blog-card-cover", len(SLUGS), f"Blog {width}px {theme} {lang}")
            rows = page.evaluate("""() => Array.from(document.querySelectorAll('.blog-card')).map(card => {
                const meta = card.querySelector('.blog-card-meta');
                const first = meta.firstElementChild;
                const title = card.querySelector('h3');
                return {
                    offset: Math.abs(first.getBoundingClientRect().left - title.getBoundingClientRect().left),
                    overflow: meta.scrollWidth - meta.clientWidth,
                    featured: card.classList.contains('blog-card--featured')
                };
            })""")
            check(bool(rows) and all(row["offset"] <= 2 and row["overflow"] <= 2 for row in rows),
                  f"Blog metadata alignment {width}px {theme} {lang}: {rows}")
        if page.locator("html").get_attribute("lang") != "ne":
            page.locator("#language-toggle").click()
    dims = page.evaluate("({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})")
    check(dims["scroll"] <= dims["client"] + 2, f"{route} {width}px {theme} overflow {dims}")
    count = 8 # nav-current.js also supplies the eighth link on legacy Explorer HTML
    check(page.locator(".desktop-nav a").count() == count and page.locator("#mobile-nav a").count() == count, route + " expected links in both menus")
    key = "navHome" if route == "/" else "navData" if route.startswith("/data/") else "navExpressions" if route.startswith("/expressions/") else "navEngagement" if route.startswith("/engagement/") else "navBlog"
    page.wait_for_function("(key) => document.querySelector('.desktop-nav a[data-i18n='+key+']')?.hasAttribute('aria-current')", arg=key)
    print("Checked", route, width, theme, flush=True)

def main():
    server = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            try:
                with urlopen(BASE, timeout=1): break
            except Exception: time.sleep(.1)
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width":1440,"height":900}, reduced_motion="reduce")
            context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
            context.add_init_script("try { localStorage.setItem('dk-language','ne'); } catch(e) {}")
            page = context.new_page()
            for width in WIDTHS:
                page.set_viewport_size({"width":width,"height":900})
                for route in CORE:
                    for theme in ("light","dark"):
                        layout(page, route, width, theme)
            # Verify actual layout geometry across all three data explorers, not merely lack of overflow.
            for width in (320,390,768,1440):
                page.set_viewport_size({"width":width,"height":900})
                bounds = []
                for route, selectors in zip(EXPLORERS, (
                    (".data-hero", ".data-explorer-wrap", ".dx-tab-controls", ".dx-panel[data-active='true']"),
                    ("main.wrap", "main.wrap", "#tabs", ".panel:not([hidden])"),
                    (".data-hero", ".cm-explorer", ".cm-tabs", ".cm-panel:not([hidden])"),
                )):
                    for theme in ("light","dark"):
                        layout(page,route,width,theme)
                        boxes = [page.locator(s).first.bounding_box() for s in selectors]
                        check(all(b is not None for b in boxes), route+" visible explorer layout")
                        if any(b is None for b in boxes):
                            continue
                        x, w = boxes[0]["x"], boxes[0]["width"]
                        check(all(abs(b["x"]-x)<=2 and abs(b["width"]-w)<=2 for b in boxes[1:]),
                              route+f" {width}px aligned hero, workspace, tabs and panel: {boxes}")
                        check(abs(w-min(1100,width-2*max(17,min(width*.04,44))))<=2,
                              route+f" {width}px canonical width {w}")
                        if theme=="light":
                            bounds.append((x,w))
                        # The overview table must share the same inset as the panel contents.
                        table_selector = {EXPLORERS[0]: ".dx-panel[data-active='true'] .dx-table-scroll",
                                          EXPLORERS[1]: "#overview #municipalTable .tablewrap",
                                          EXPLORERS[2]: "#overview .cm-table-scroll"}[route]
                        table = page.locator(table_selector).first
                        if table.count():
                            table_box = table.bounding_box()
                            panel = page.locator(selectors[3]).first
                            inset = panel.evaluate("el => parseFloat(getComputedStyle(el).paddingLeft) + parseFloat(getComputedStyle(el).borderLeftWidth)")
                            check(table_box is not None and abs(table_box["x"]-boxes[3]["x"]-inset)<=2 and abs(table_box["width"]-(boxes[3]["width"]-2*inset))<=2,
                                  route+f" {width}px overview table aligned with panel")
                        else:
                            check(False,route+" overview table missing")
                        tab = page.locator(selectors[2]).first
                        check(tab.evaluate("el => el.scrollWidth >= el.clientWidth"),route+" scrollable tab rail")
                check(len(bounds)==3 and all(abs(x-bounds[0][0])<=2 and abs(w-bounds[0][1])<=2 for x,w in bounds),
                      f"All explorer widths align at {width}px: {bounds}")
            for width in (390,1440):
                page.set_viewport_size({"width":width,"height":900})
                for route in EXPLORERS + tuple("/blog/posts/"+slug+".html" for slug in SLUGS):
                    layout(page,route,width,"light")
                    if route.startswith("/blog/posts/"):
                        check(page.locator(".article-reading-time").count()==1, route+" reading time")
                        if route.endswith("/bhangaha-lgpas-2081-82.html"):
                            cover = page.locator(".longform-cover img")
                            check(cover.count()==1, "LGPAS article cover exists")
                            page.wait_for_function("document.querySelector('.longform-cover img')?.naturalWidth===1536")
                            check(cover.get_attribute("src")=="/blog/assets/bhangaha-lgpas-cover.webp", "LGPAS article cover asset")
                        if route.endswith("/nagarik-sashaktikaran.html"):
                            page.wait_for_function("document.querySelector('.longform-cover img').naturalWidth===1536")
                            check(page.locator(".civic-model-figure .node").count()==7, "all conceptual diagram nodes")
                            page.wait_for_function("Boolean(document.querySelector('#loop-left').getAttribute('d') && document.querySelector('#loop-right').getAttribute('d'))")
                            check(page.locator(".references .editorial-reference").count()==7, "seven source entries")
                            citations = page.locator("a.editorial-citation")
                            check(citations.all_text_contents()==[f"S{n:02d}" for n in range(1,8)], "consistent S01–S07 inline citations")
                            check(citations.evaluate_all("els=>els.every(a=>document.getElementById(a.hash.slice(1)) && getComputedStyle(a).textDecorationLine.includes('underline') && getComputedStyle(a).fontSize==='11px')"), "citation targets and shared visual styling")
                            citations.first.click()
                            check(page.evaluate("location.hash")== "#ref1", "source link navigates to reference")
                            check(page.locator(".civic-model-figure").evaluate("e=>e.scrollWidth<=e.clientWidth+2"), "diagram fits reading column")
                        check(page.locator(".discovery-related a").count()==2, route+" related links")
                        check(page.locator(".site-header .desktop-nav a[data-i18n='navBlog'][aria-current]").count()==1,route+" active Blog")
                    else:
                        check(page.locator("#research-record").count()==1,route+" research record")
            page.set_viewport_size({"width":390,"height":844})
            visit(page,"/expressions/")
            # The evergreen page preview follows the Engagement sharing contract.
            preview_url = "https://deepakkarn.com/expressions/social-preview.png"
            expected_meta = {
                "og:type": "website", "og:site_name": "Deepak Karn",
                "og:url": "https://deepakkarn.com/expressions/",
                "og:title": "अभिव्यक्ति | Expressions",
                "og:description": "Thoughts, reflections and poetry. मनमा आएका केही विचार, अनुभूति र कविताहरू।",
                "og:image": preview_url, "og:image:secure_url": preview_url,
                "og:image:type": "image/png", "og:image:width": "1200",
                "og:image:height": "630",
                "twitter:card": "summary_large_image",
                "twitter:title": "अभिव्यक्ति | Expressions",
                "twitter:image": preview_url,
                "twitter:description": "Thoughts, reflections and poetry. मनमा आएका केही विचार, अनुभूति र कविताहरू।",
            }
            for key, value in expected_meta.items():
                attr = "property" if key.startswith("og:") else "name"
                meta = page.locator(f'meta[{attr}="{key}"]')
                check(meta.count() == 1 and meta.get_attribute("content") == value, "Expressions preview " + key)
            for attr, key in (("property", "og:image:alt"), ("name", "twitter:image:alt")):
                meta = page.locator(f'meta[{attr}="{key}"]')
                check(meta.count() == 1 and bool(meta.get_attribute("content")), "Expressions preview " + key)
            check(page.locator('link[rel="canonical"]').get_attribute("href") == "https://deepakkarn.com/expressions/", "Expressions preview canonical")
            preview_response = page.request.get(BASE + "/expressions/social-preview.png")
            preview_bytes = preview_response.body()
            check(preview_response.ok and preview_response.headers.get("content-type", "").startswith("image/png") and preview_bytes[:8] == bytes.fromhex("89504e470d0a1a0a") and int.from_bytes(preview_bytes[16:20], "big") == 1200 and int.from_bytes(preview_bytes[20:24], "big") == 630, "Expressions preview serves 1200x630 PNG")
            page.wait_for_function("document.querySelector(\'.expressions-intro-portrait\').naturalWidth > 0")
            check(page.locator(".expressions-intro .expressions-intro-portrait").count()==1,"one portrait in Expressions intro")
            check(page.locator(".expressions-library .expressions-intro-portrait").count()==0,"no portrait in collection")
            inventory = json.loads((ROOT / "expressions/entries.js").read_text(encoding="utf-8").split("window.DK_EXPRESSIONS = ", 1)[1].strip().removesuffix(";"))
            page.wait_for_function("(n) => document.querySelectorAll('.expression-card').length === n", arg=len(inventory))
            check(page.locator(".expression-text").all_text_contents()==[e["text"] for e in inventory],"published writings preserve original text and order")
            check(page.locator("#expression-empty").is_visible()==(len(inventory)==0),"collection empty state")
            check(page.locator("#expression-languages button").count()==5,"four languages plus All")
            check(page.locator("#expression-categories button").count()==3,"two categories plus All")
            page.locator('[data-language="hi"]').click()
            page.locator('[data-category="poetry"]').click()
            check(page.locator('[data-language="hi"]').get_attribute("aria-pressed")=="true","language selected")
            check(page.locator('[data-category="poetry"]').get_attribute("aria-pressed")=="true","category selected")
            check(page.locator(".expression-card").count()==sum(e["language"]=="hi" and e["category"]=="poetry" for e in inventory),"published Hindi poetry filter")
            page.locator("#expression-reset").click()
            check(page.locator('[data-language="all"]').get_attribute("aria-pressed")=="true","reset language")
            check(page.locator('[data-category="all"]').get_attribute("aria-pressed")=="true","reset category")
            check(page.locator(".expression-card").count()==len(inventory),"reset published collection")
            # Mock the shared persistent API without touching production data.
            liked_keys = set()
            def expression_like_api(route):
                if route.request.method == "POST":
                    payload = route.request.post_data_json
                    key = payload["post"]
                    if payload["action"] == "like":
                        liked_keys.add(key)
                    else:
                        liked_keys.discard(key)
                    route.fulfill(json={"liked": key in liked_keys, "likes": int(key in liked_keys)})
                else:
                    route.fulfill(json={"entries": {key: {"liked": True, "likes": 1} for key in liked_keys}})
            context.route("**/api/expression-likes", expression_like_api)
            visit(page,"/expressions/")
            if inventory:
                heart = page.locator(".expression-like").first
                key = "/expressions/" + inventory[0]["id"]
                check(page.locator(".expression-like").count()==len(inventory),"one heart per expression")
                page.wait_for_function("document.querySelector('.expression-like-count').textContent==='0 likes'")
                check(heart.inner_text()=="Like","Blog-style Like label")
                check(page.locator(".expression-card-foot .expression-copy").count()==len(inventory),"Copy remains on every card")
                check(page.locator(".expression-like-count").count()==len(inventory),"one visible count per expression")
                heart.click()
                page.wait_for_function("document.querySelector('.expression-like').getAttribute('aria-pressed')==='true'")
                check(key in liked_keys,"like uses stable expression key")
                check(heart.inner_text()=="Liked","liked label")
                check(page.locator(".expression-like-count").first.inner_text()=="1 likes","count updates on like")
                visit(page,"/expressions/")
                page.wait_for_function("document.querySelector('.expression-like').getAttribute('aria-pressed')==='true'")
                check(page.locator(".expression-like-count").first.inner_text()=="1 likes","count restored on reload")
                if len(inventory)>1:
                    check(page.locator(".expression-like").nth(1).get_attribute("aria-pressed")=="false","likes independent per card")
                    check(page.locator(".expression-like-count").nth(1).inner_text()=="0 likes","counts independent per card")
                page.locator(".expression-like").first.click()
                page.wait_for_function("document.querySelector('.expression-like').getAttribute('aria-pressed')==='false'")
                check(key not in liked_keys,"unlike persisted")
                check(page.locator(".expression-like-count").first.inner_text()=="0 likes","count updates on unlike")
            context.unroute("**/api/expression-likes")
            # Exercise real card rendering with synthetic test-only entries (not published).
            fixture = 'window.DK_EXPRESSIONS = [{id:"test-a",language:"hi",category:"poetry",text:"Line one\\nLine two"},{id:"test-b",language:"ne",category:"thoughts",text:"Test reflection"}];'
            context.route("**/expressions/entries.js?*", lambda route: route.fulfill(status=200, content_type="application/javascript", body=fixture))
            visit(page,"/expressions/")
            page.wait_for_selector(".expression-card")
            check(page.locator(".expression-card").count()==2,"two test cards")
            page.locator('[data-language="hi"]').click()
            page.locator('[data-category="poetry"]').click()
            check(page.locator(".expression-card").count()==1,"combined expression filters")
            check(page.locator(".expression-text").text_content()=="Line one\nLine two","original line breaks")
            page.locator('[data-category="thoughts"]').click()
            check(page.locator("#expression-empty").is_visible(),"no matches state")
            page.locator("#expression-reset").click()
            check(page.locator(".expression-card").count()==2,"reset test collection")
            context.unroute("**/expressions/entries.js?*")

            visit(page,"/blog/")
            for kind,count in (("all",len(SLUGS)),("community",1),("opinion",4),("research",2),("analysis",3),("conference",1)):
                page.locator("#blog-filters [data-kind='"+kind+"']").click()
                check(page.locator(".blog-card").count()==count,"Blog filter "+kind)
                check(page.locator("#blog-filters [data-kind='"+kind+"']").get_attribute("aria-pressed")=="true","Blog active filter "+kind)
            page.locator("#blog-filters [data-kind='all']").click()
            page.evaluate("document.querySelectorAll('.blog-card-cover').forEach(i=>i.loading='eager')")
            page.wait_for_function("Array.from(document.querySelectorAll('.blog-card-cover')).every(i=>i.complete)")
            check(page.locator(".blog-card-cover").count()==len(SLUGS),"all article covers")
            check(page.locator('.blog-card-cover[src="assets/bhangaha-lgpas-cover.webp"]').count()==1, "LGPAS listing cover")
            check(page.evaluate("Array.from(document.querySelectorAll('.blog-card-cover')).every(i=>i.naturalWidth>0)"),"all listing covers load")
            page.locator("#language-toggle").click()
            check("All articles" in page.locator("#blog-filters").inner_text(),"English filter labels")
            visit(page,"/")
            lgpas_cover = page.locator('#latest-posts img[src="/blog/assets/bhangaha-lgpas-cover.webp"]')
            check(lgpas_cover.count()==1, "LGPAS homepage cover")
            lgpas_cover.scroll_into_view_if_needed()
            page.wait_for_function("document.querySelector('#latest-posts img[src=\\\"/blog/assets/bhangaha-lgpas-cover.webp\\\"]')?.naturalWidth===1536")
            page.locator("#about > summary").click()
            portrait = page.locator("#about .home-bio figure img")
            portrait.scroll_into_view_if_needed()
            page.wait_for_function("document.querySelector('#about .home-bio figure img').naturalWidth === 400")
            check(portrait.get_attribute("src") == "assets/about-story-portrait.webp", "About portrait asset")
            check(abs(portrait.bounding_box()["width"]-220)<=2, "Mobile About portrait width")
            page.locator("#gallery > summary").click()
            page.locator("#gallery-pause").click()
            check(page.locator("#gallery-pause").get_attribute("aria-pressed")=="true","gallery pause")
            check(page.locator("#gallery .band-photo:not([aria-hidden])").count()==8,"eight original gallery photographs")
            page.locator("#menu-toggle").click()
            check(page.locator("#mobile-nav").is_visible(),"mobile navigation opens")
            page.keyboard.press("Escape")
            check(not page.locator("#mobile-nav").is_visible(),"mobile navigation closes")
            visit(page,"/data/")
            page.locator("#language-toggle").click()
            page.wait_for_function("document.querySelector('[data-portal-en]').textContent.includes('Understanding Bhangaha')")
            check(page.locator(".data-library-metric").count()==3,"three dataset summaries")
            visit(page,"/data/child-marriage/")
            page.locator('[data-cm-tab="limitations"]').click()
            page.locator("#limitations").wait_for(state="visible", timeout=5000)
            check(page.locator('[data-cm-tab="limitations"]').get_attribute("aria-current")=="location","child-marriage limitations tab")
            page.locator("#research-record a[href='#sources']").click()
            page.locator("#sources").wait_for(state="visible", timeout=5000)
            check(page.locator('[data-cm-tab="sources"]').get_attribute("aria-current")=="location","child-marriage source link")
            visit(page,"/data/population/")
            page.locator("#research-record a[href='#sources']").click()
            check(page.locator("#sources").is_visible(),"population original source section")
            visit(page,"/data/elections/")
            table = page.locator("#municipalTable .tablewrap")
            check(table.get_attribute("tabindex")=="0" and bool(table.get_attribute("aria-label")), "Election table named and focusable")
            table.focus()
            check(table.evaluate("e=>document.activeElement===e"), "Election table keyboard focus")
            page.locator('[data-tab="wards"]').click()
            page.locator("#research-record a[href='#sources']").click()
            page.wait_for_function("document.getElementById('sources').open")
            check(page.locator("#sources").is_visible(),"election original source section")
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
    if errors:
        print("\n".join(errors),file=sys.stderr)
        return 1
    print("PASS: local Chromium layout and discovery smoke checks.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
