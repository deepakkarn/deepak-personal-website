#!/usr/bin/env python3
"""Responsive newsletter tests. All API and Turnstile requests are mocked."""
import json, os, subprocess, sys, time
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
        dict(id=3,email="pending@example.test",status="pending",created_at=1,confirmed_at=None,sent=0)])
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
        browser.close()
        print("Newsletter browser: mobile/desktop selection, preview, send, logout and public consent passed.")
finally:
    server.terminate();server.wait()
