#!/usr/bin/env python3
"""Responsive newsletter tests. All API and Turnstile requests are mocked."""
import json, re, os, subprocess, sys, time
from pathlib import Path
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
BASE = "http://127.0.0.1:8779"
posts = json.loads((ROOT / "blog/posts.js").read_text().split("window.DK_BLOG_POSTS = ")[1].strip().rstrip(";"))
state = dict(initialized=True, enabled=True, configured=True, testConfigured=True,
    posts=posts, campaigns=[], groups=[dict(id=1,name="Regular Readers")],
    members=[dict(group_id=1,subscriber_id=1)], subscribers=[
        dict(id=1,email="one@example.test",status="active",created_at=1,confirmed_at=2,sent=0),
        dict(id=2,email="two@example.test",status="active",created_at=1,confirmed_at=2,sent=0),
        dict(id=3,email="pending@example.test",status="pending",pending_request=1234,created_at=1,confirmed_at=None,sent=0)])
server = subprocess.Popen([sys.executable,"-m","http.server","8779","--bind","127.0.0.1"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:
            with urlopen(BASE,timeout=1): break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        executable = os.environ.get("CHROMIUM_EXECUTABLE")
        browser = p.chromium.launch(**({"executable_path":executable} if executable else {}))
        page = browser.new_page(viewport={"width":390,"height":844})
        calls = []
        page.route("**/*",lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        page.route("**/api/portal/session",lambda r:r.fulfill(json={"configured":True,"loggedIn":True}))
        page.route("**/api/portal/comments",lambda r:r.fulfill(json={"comments":[]}))
        page.route("**/api/portal/logout",lambda r:r.fulfill(json={"ok":True}))
        page.route("**/api/portal/newsletter/state",lambda r:r.fulfill(json=state))
        def preview(route):
            body=route.request.post_data_json
            calls.append(("preview",body))
            ids=[i for i in body["ids"] if i in (1,2)]
            route.fulfill(json={"ids":ids,"excluded":len(body["ids"])-len(ids)})
        def send(route):
            body=route.request.post_data_json
            calls.append(("send",body))
            assert body["confirm"] is True and body["confirmedCount"]==len(body["ids"])
            route.fulfill(json={"status":"complete","accepted":len(body["ids"]),"failed":0,"uncertain":0,"skipped":0})
        page.route("**/api/portal/newsletter/preview",preview)
        page.route("**/api/portal/newsletter/send",send)
        page.on("dialog",lambda d:d.accept())
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(BASE+"/portal/")
        page.locator("#tab-subscribers").click()
        expect(page.locator("#nl-subscriber-rows")).to_contain_text("pending@example.test")
        page.locator("#tab-publishing").click()
        expect(page.locator("#nl-recipient-count")).to_contain_text("2 active")
        page.locator('input[name="nl-audience"][value="selected"]').check()
        page.locator('#nl-recipient-list input[aria-label="Select one@example.test"]').check()
        expect(page.locator("#nl-recipient-count")).to_contain_text("1 active")
        page.locator("#nl-preview").click()
        expect(page.locator("#nl-preview-count")).to_contain_text("1 eligible")
        page.locator('#nl-compose [name="subject"]').fill("Updated subject")
        expect(page.locator("#nl-preview-panel")).to_be_hidden()
        page.locator("#nl-preview").click()
        expect(page.locator("#nl-send")).to_be_enabled()
        page.locator("#nl-send").click()
        expect(page.locator("#nl-publish-status")).to_contain_text("Accepted: 1")
        assert calls[-1][1]["ids"]==[1] and calls[-1][1]["subject"]=="Updated subject"
        page.locator('input[name="nl-audience"][value="group"]').check()
        expect(page.locator("#nl-recipient-count")).to_contain_text("1 active")
        for width in (390,1280):
            page.set_viewport_size({"width":width,"height":844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        def verify(route):
            assert route.request.post_data_json == dict(id=3,email="pending@example.test",pendingRequest=1234,consentConfirmed=True)
            state["subscribers"][2].update(status="active",pending_request=None,admin_approved_at=1235)
            route.fulfill(json={"ok":True})
        page.route("**/api/portal/newsletter/verify",verify)
        page.set_viewport_size({"width":390,"height":844})
        page.locator("#tab-subscribers").click()
        action=page.get_by_role("button",name="Verify & activate pending@example.test")
        expect(action).to_have_count(1)
        action.click()
        expect(page.locator("#nl-subscriber-rows")).to_contain_text("Admin approved")
        expect(action).to_have_count(0)
        expect(page.locator("#nl-subscribers-status")).to_contain_text("Subscriber activated")
        page.locator("#logout-button").click()
        expect(page.locator("#login-panel")).to_be_visible()
        assert "one@example.test" not in page.locator("#nl-recipient-list").inner_text()
        assert not errors,errors
        page.route("**/api/newsletter/status",lambda r:r.fulfill(json={"enabled":True}))
        page.route("https://challenges.cloudflare.com/turnstile/v0/api.js?*",lambda r:r.fulfill(content_type="application/javascript",body="window.turnstile={render:(host,opts)=>{opts.callback('mock-token');return 'mock'},reset:()=>{}}"))
        def subscribe(route):
            body=route.request.post_data_json;calls.append(("subscribe",body));assert body["consent"] is True
            route.fulfill(json={"ok":True},status=202)
        page.route("**/api/newsletter/subscribe",subscribe)
        page.set_viewport_size({"width":390,"height":844})
        page.goto(BASE+"/blog/")
        box=page.locator("[data-newsletter]")
        expect(box).to_be_visible()
        box.locator('input[name="email"]').fill("reader@example.test")
        expect(box.locator("button")).to_be_disabled()
        box.locator('input[name="consent"]').check()
        expect(box.locator("button")).to_be_enabled()
        box.locator("button").click()
        expect(box.locator(".newsletter-status")).not_to_be_empty()
        assert calls[-1][0]=="subscribe"
        # Homepage signup sits immediately after the latest articles and remains responsive.
        page.evaluate("localStorage.setItem('dk-language','en')")
        page.goto(BASE+"/")
        home=page.locator("#latest-writing > [data-newsletter]")
        expect(home).to_be_visible()
        assert page.evaluate("document.querySelector('#latest-posts').nextElementSibling.matches('[data-newsletter]')")
        for width in (390,1280):
            page.set_viewport_size({"width":width,"height":844})
            assert home.evaluate("(el)=>el.scrollWidth <= el.clientWidth")
        home.locator('input[name="email"]').fill("home@example.test")
        expect(home.locator("button")).to_be_disabled()
        home.locator('input[name="consent"]').check()
        expect(home.locator("button")).to_be_enabled()
        home.locator("button").click()
        expect(home.locator(".newsletter-status")).to_contain_text("confirmation email",ignore_case=True)
        assert calls[-1][1]["email"]=="home@example.test"

        # Direct share URL is a crawlable bilingual signup form with valid metadata.
        page.goto(BASE+"/blog/subscription/?lang=en")
        standalone=page.locator("#newsletter-form")
        expect(standalone).to_be_visible()
        expect(standalone.locator("h1")).to_have_text("Get new articles by email")
        assert page.locator('meta[property="og:image"]').get_attribute("content")=="https://deepakkarn.com/blog/subscription/social-preview.png"
        assert page.locator('meta[property="og:image:width"]').get_attribute("content")=="1200"
        assert page.locator('meta[property="og:image:height"]').get_attribute("content")=="630"
        assert page.locator('meta[name="twitter:card"]').get_attribute("content")=="summary_large_image"
        preview_path=ROOT/"blog/subscription/social-preview.png"
        import struct
        assert preview_path.read_bytes()[:8]==b"\x89PNG\r\n\x1a\n"
        assert struct.unpack(">II", preview_path.read_bytes()[16:24])==(1200,630)
        page.locator("#language").click()
        expect(standalone.locator("h1")).to_have_text("नयाँ लेखहरू इमेलमा पाउनुहोस्")
        standalone.locator('input[name="email"]').fill("direct@example.test")
        expect(standalone.locator("button")).to_be_disabled()
        standalone.locator('input[name="consent"]').check()
        expect(standalone.locator("button")).to_be_enabled()
        standalone.locator("button").click()
        expect(standalone.locator(".newsletter-status")).to_contain_text("पुष्टि इमेल आइपुग्नेछ")
        assert calls[-1][1]["language"]=="ne"
        for width in (320,390,1280):
            page.set_viewport_size({"width":width,"height":844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

        # Email links never submit on initial GET; each requires the explicit action.
        for kind,success in (("confirm","Subscription confirmed."),("unsubscribe","Unsubscribe request completed.")):
            token="a"*64
            def manage(route):
                calls.append(("manage",route.request.post_data_json));route.fulfill(json={"ok":True})
            page.route("**/api/newsletter/"+kind,manage)
            before=len(calls)
            page.goto(BASE+"/blog/subscription/?lang=en&test="+kind+"#"+kind+"="+token)
            expect(page.locator("#action")).to_be_visible()
            expect(standalone).to_be_hidden()
            assert len(calls)==before and "#" not in page.url
            page.locator("#action").click()
            expect(page.locator("#title")).to_have_text(success)
            expect(page.locator("#action")).to_be_hidden()
            assert calls[-1]==("manage",{"token":token})

        # Exercise the actual article shell, with email and verification mocked.
        for width in (320,390,1280):
            page.set_viewport_size({"width":width,"height":844})
            page.context.clear_cookies(name="dk-nl-shown")
            page.evaluate("localStorage.removeItem('dk-newsletter-prompt');sessionStorage.clear()")
            page.goto(BASE+"/blog/posts/remote-work-from-nepal.html")
            expect(page.locator("[data-newsletter]")).to_be_visible()
            dialog=page.locator(".nl-prompt")
            def scroll_article(fraction):
                page.evaluate("""f=>{
                    const r=document.querySelector('#full-article').getBoundingClientRect();
                    scrollBy({top:r.top+r.height*f-innerHeight/2,behavior:'instant'});
                }""",fraction)
                page.wait_for_timeout(150)
            scroll_article(.15)
            expect(dialog).to_have_count(0)
            scroll_article(.35)
            expect(dialog).to_be_visible()
            assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth")
            if width==320:
                page.keyboard.press("Escape")
            elif width==390:
                dialog.locator("[value=already]").click()
            else:
                dialog.locator("[name=name]").fill("दीपक कर्ण")
                dialog.locator("[name=email]").fill("reader@example.test")
                dialog.locator("[name=consent]").check()
                dialog.locator("button[type=submit]").click()
                expect(dialog.locator("[role=status]")).not_to_be_empty()
                assert calls[-1][1]["name"]=="दीपक कर्ण"
                dialog.locator("[value=skip]").click()
            expect(dialog).to_have_count(0)
            pref=page.evaluate("JSON.parse(localStorage.getItem('dk-newsletter-prompt'))")
            assert pref.get("hide") if width==390 else pref.get("until")
            page.reload()
            expect(page.locator("[data-newsletter]")).to_be_visible()
            scroll_article(.42)
            expect(dialog).to_have_count(0)

        page.unroute("**/api/newsletter/status")
        page.route("**/api/newsletter/status",lambda r:r.fulfill(json={"enabled":False}))
        page.goto(BASE+"/blog/subscription/?lang=en")
        expect(page.locator("#availability")).to_contain_text("temporarily unavailable")
        expect(standalone).to_be_hidden()
        page.goto(BASE+"/")
        expect(page.locator("#latest-writing > [data-newsletter]")).to_be_hidden()
        assert not errors,errors
        # Advance browser time without waiting in real time for each invitation.
        def timed(path,delay,third=False):
            context=browser.new_context(viewport={"width":390,"height":844})
            context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
            context.route("**/api/newsletter/status",lambda r:r.fulfill(json={"enabled":True}))
            tab=context.new_page()
            tab.clock.install()
            def visit(path):
                with tab.expect_response("**/api/newsletter/status"):
                    tab.goto(BASE+path)
                tab.wait_for_load_state('networkidle')
            if third:
                visit("/")
                visit("/blog/")
            visit(path)
            popup=tab.locator(".nl-prompt")
            if path=="/#connect":
                tab.clock.fast_forward(60000)
                expect(popup).to_have_count(0)
            else:
                tab.clock.fast_forward((delay-3)*1000)
                expect(popup).to_have_count(0)
                if path=="/":
                    tab.locator("[data-newsletter] [name=name]").fill("Reader")
                    tab.clock.fast_forward(5000)
                    expect(popup).to_have_count(0)
                    tab.locator("[data-newsletter] [name=name]").fill("")
                    tab.locator("[data-newsletter] [name=name]").blur()
                tab.clock.fast_forward(4200)
                expect(popup).to_be_visible()
                assert popup.evaluate("el=>el.scrollWidth<=el.clientWidth")
                if path=="/":
                    expect(popup.locator('h2')).to_have_text(re.compile("Stay connected|मेरो लेखन"))
                    # Leaving without dismissing still counts for this session.
                    visit("/blog/")
                    tab.clock.fast_forward(30000)
                    expect(popup).to_have_count(0)
            context.close()
        for url,delay in [("/",25),("/#connect",0),("/#about",30),("/#gallery",30),
                          ("/blog/",20),("/expressions/",30),("/data/",40),
                          ("/data/population/",40),("/data/child-marriage/",40),("/data/elections/",40)]:
            timed(url,delay)
        timed("/expressions/",10,third=True)
        browser.close()
        print("Newsletter browser: portal, blog, homepage, share page, confirmation, unsubscribe, bilingual form and disabled state passed.")
finally:
    server.terminate();server.wait()
