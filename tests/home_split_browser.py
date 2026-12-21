#!/usr/bin/env python3
"""Exercise the compact homepage without contacting the production backend."""
from pathlib import Path
import subprocess
import sys
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
BASE = "http://127.0.0.1:8766"
OUTPUT = ROOT / "artifacts" / "homepage"
OUTPUT.mkdir(parents=True, exist_ok=True)
LINKS = ["#about", "/blog/", "/expressions/", "/data/", "/engagement/", "#gallery", "#connect"]
IDS = ["about", "home-data", "gallery", "connect"]

def main():
    server = subprocess.Popen([sys.executable, "-m", "http.server", "8766", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            try:
                with urlopen(BASE, timeout=1): break
            except OSError: time.sleep(.1)
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width":1440,"height":920}, reduced_motion="reduce")
            context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
            context.route("**/api/newsletter/status", lambda r: r.fulfill(json={"enabled":True}))
            page = context.new_page()
            page.goto(BASE, wait_until="domcontentloaded")
            expect(page.locator("html")).to_have_attribute("lang","en")
            expect(page.locator("#latest-writing .home-writing-card")).to_have_count(3)
            expect(page.locator("#latest-writing > [data-newsletter]")).to_be_visible()
            page.wait_for_function("document.querySelector('.split-portrait-image').naturalWidth === 1170")
            assert page.locator(".split-card .split-icon").count() == 7
            assert page.locator(".split-card").evaluate_all("els => els.map(el => el.getAttribute('href'))") == LINKS
            assert page.locator(".split-disclosure").evaluate_all("els => els.map(el => el.id)") == IDS
            assert page.locator(".split-disclosure[open]").count() == 0
            # Actual desktop and mobile visual evidence, for both language choices and themes.
            for lang in ("en","ne"):
                if page.locator("html").get_attribute("lang") != lang:
                    page.locator("#language-toggle").click()
                title = "Explore my work" if lang == "en" else "मेरा कामहरू हेर्नुहोस्"
                expect(page.locator("#split-directory-title")).to_have_text(title)
                for theme in ("light","dark"):
                    page.evaluate("(theme) => document.documentElement.dataset.theme=theme", theme)
                    for width in (320,390,768,1024,1440):
                        page.set_viewport_size({"width":width,"height":920 if width>800 else 844})
                        page.evaluate("window.scrollTo(0,0)")
                        page.wait_for_function("document.fonts.status === 'loaded'")
                        dimensions=page.evaluate("""() => ({
                          width:document.documentElement.clientWidth,
                          scroll:document.documentElement.scrollWidth,
                          cards:Array.from(document.querySelectorAll('.split-card')).map(c => ({ width:c.clientWidth, scroll:c.scrollWidth })),
                          color:getComputedStyle(document.querySelector('.split-card h3')).color,
                          background:getComputedStyle(document.querySelector('.split-card')).backgroundColor
                        })""")
                        assert dimensions["scroll"] <= dimensions["width"]+2, (width,lang,theme,dimensions)
                        assert all(c["scroll"] <= c["width"]+2 for c in dimensions["cards"]), (width,lang,theme,dimensions)
                        assert dimensions["color"] != dimensions["background"], (lang,theme,dimensions)
                        boxes=[page.locator(s).bounding_box() for s in (".split-profile",".split-directory","#latest-writing")]
                        assert all(boxes), (width,lang,theme)
                        profile,directory,writing=boxes
                        assert writing["y"] >= max(profile["y"]+profile["height"],directory["y"]+directory["height"])-1
                        if width>800:
                            assert profile["x"]+profile["width"] < directory["x"], (width,lang,theme,boxes)
                        else:
                            assert profile["y"]+profile["height"] < directory["y"], (width,lang,theme,boxes)
                        if width in (390,1440):
                            page.screenshot(path=str(OUTPUT/f"{'desktop' if width==1440 else 'mobile'}-{lang}-{theme}.png"),animations="disabled",full_page=True)
                        print("PASS homepage",width,lang,theme,flush=True)
            # Click navigation cards and preserve deep URLs.
            page.set_viewport_size({"width":390,"height":844})
            page.locator(".split-card[href='#about']").click()
            expect(page.locator("#about")).to_have_attribute("open","")
            expect(page.locator("#about .home-bio")).to_be_visible()
            expect(page.locator("#about #journey .perspective-body")).to_be_visible()
            expect(page.locator("#about #focus")).to_be_visible()
            expect(page.locator("#professional-journey ol")).to_be_visible()
            page.locator("#professional-journey > summary").press("Enter")
            expect(page.locator("#professional-journey ol")).to_be_hidden()
            page.locator("#professional-journey > summary").press("Enter")
            expect(page.locator("#professional-journey ol")).to_be_visible()
            page.locator("#about > summary").focus()
            page.keyboard.press("Enter")
            expect(page.locator("#about")).to_have_js_property("open", False)
            # A second click on the same fragment must still open a closed section.
            page.locator(".split-card[href='#about']").click()
            expect(page.locator("#about")).to_have_js_property("open", True)
            page.locator("#about > summary").press("Enter")
            expect(page.locator("#about")).to_have_js_property("open", False)
            page.locator(".split-card[href='#gallery']").click()
            expect(page.locator("#gallery")).to_have_attribute("open","")
            expect(page.locator("#gallery .band-photo:not([aria-hidden])")).to_have_count(8)
            page.locator("#gallery-pause").click()
            expect(page.locator("#gallery-pause")).to_have_attribute("aria-pressed","true")
            page.goto(BASE+"/#journey",wait_until="domcontentloaded")
            expect(page.locator("#journey .perspective-body")).to_be_visible()
            page.goto(BASE+"/#professional-journey",wait_until="domcontentloaded")
            expect(page.locator("#professional-journey ol")).to_be_visible()
            page.goto(BASE+"/#focus",wait_until="domcontentloaded")
            expect(page.locator("#focus")).to_be_visible()
            page.goto(BASE+"/#connect",wait_until="domcontentloaded")
            expect(page.locator("#connect")).to_have_attribute("open","")
            expect(page.locator("#connect .connect-inner")).to_be_visible()
            browser.close()
    finally:
        server.terminate()
        server.wait()

if __name__ == "__main__":
    main()
