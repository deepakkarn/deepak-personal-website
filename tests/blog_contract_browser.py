#!/usr/bin/env python3
"""Full Blog article shell regression: real Chromium, simulated engagement APIs."""
from pathlib import Path
import os
import re
import subprocess
import sys
import time
from urllib.request import urlopen
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BASE = "http://127.0.0.1:8768"
WIDTHS = (320, 375, 390, 430, 768, 1024, 1440)
SELECTORS = (".article-share", ".blog-engagement", ".discovery-related", ".after-article")
def main():
    registry = (ROOT / "blog/posts.js").read_text()
    routes = ["/blog/" + p for p in re.findall(r"""["']?url["']?\s*:\s*["'](posts/[^"']+\.html)["']""", registry) if (ROOT / "blog" / p).is_file()]
    assert routes
    server = subprocess.Popen([sys.executable, "-m", "http.server", "8768", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try:
                with urlopen(BASE, timeout=1): break
            except OSError: time.sleep(.1)
        with sync_playwright() as p:
            executable = os.environ.get("CHROMIUM_EXECUTABLE")
            browser = p.chromium.launch(**({"executable_path": executable} if executable else {}))
            ctx = browser.new_context(reduced_motion="reduce")
            requested = []
            def mock_engagement(route):
                requested.append(route.request.url)
                route.fulfill(json={"likes": 2, "liked": False, "comments": [], "commentsEnabled": True})
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
            ctx.route("**/api/engagement?*", mock_engagement)
            def mock_like(route):
                data = route.request.post_data_json
                assert data["post"].endswith(".html"), data
                liked = data["action"] == "like"
                route.fulfill(json={"likes": 3 if liked else 2, "liked": liked})
            ctx.route("**/api/likes", mock_like)
            page = ctx.new_page()
            page.add_init_script("window.print=()=>{window.__printCalled=true}")
            for route in routes:
                # Clean URL is equivalent to legacy .html for the existing D1 key.
                clean = route.removesuffix(".html")
                ctx.route(BASE + clean, lambda r: r.fulfill(path=ROOT / route.lstrip("/"), content_type="text/html"))
                for width in WIDTHS:
                    page.set_viewport_size({"width":width, "height":900})
                    page.goto(BASE + (clean if width % 2 == 0 else route), wait_until="domcontentloaded")
                    page.wait_for_selector(".engagement-like:enabled")
                    assert requested and parse_qs(urlparse(requested[-1]).query).get("post") == [route], (route, requested[-1:])
                    for mode in ("light", "dark"):
                        page.evaluate("(mode)=>document.documentElement.dataset.theme=mode", mode)
                        for selector in (*SELECTORS, ".article-pdf-button", ".share-toggle", ".engagement-like", ".engagement-view-comments", ".engagement-comment-toggle", ".blog-floating-actions"):
                            assert page.locator(selector).count() == 1, (route,width,mode,selector)
                        boxes = page.evaluate("""selectors=>selectors.map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,overflow:e.scrollWidth-e.clientWidth}})""", list(SELECTORS))
                        assert all(b["h"]>0 and b["overflow"]<=2 for b in boxes), (route,width,mode,boxes)
                        assert all(abs(b["x"]-boxes[0]["x"])<=2 and abs(b["w"]-boxes[0]["w"])<=2 for b in boxes), (route,width,mode,boxes)
                        assert all(a["y"]+a["h"]<=b["y"]+2 for a,b in zip(boxes,boxes[1:])), (route,width,mode,boxes)
                        assert page.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+2"), (route,width,mode,"page overflow")
                        assert page.locator(".discovery-related a").count()==2
                        assert page.locator(".desktop-nav a").count()==8 and page.locator("#mobile-nav a").count()==8
                    if width in (390,1440):
                        page.locator(".share-toggle").click()
                        assert page.locator(".share-menu").is_visible()
                        page.keyboard.press("Escape")
                        assert not page.locator(".share-menu").is_visible()
                        page.locator(".article-pdf-button").click()
                        assert page.evaluate("window.__printCalled")
                        page.locator(".engagement-like").click()
                        page.wait_for_selector(".engagement-like[aria-pressed=true]")
                        page.locator(".engagement-like").click()
                        page.wait_for_selector(".engagement-like[aria-pressed=false]")
                        page.locator(".engagement-view-comments").click()
                        assert page.locator(".engagement-discussion").is_visible()
                        page.locator(".engagement-comment-toggle").click()
                        assert page.locator(".engagement-form").is_visible()
                        assert page.locator(".engagement-submit").is_disabled()
                    print("PASS",route,width,"light/dark",flush=True)
                ctx.unroute(BASE+clean)
            browser.close()
        print(f"PASS: {len(routes)*len(WIDTHS)*2} article viewport/theme cases; interactions tested with mocked API.")
    finally:
        server.terminate()
        server.wait(timeout=5)
if __name__ == "__main__":
    main()
