#!/usr/bin/env python3
"""Targeted editorial browser checks; mock engagement, never write live data."""
from pathlib import Path
import argparse
import re
import subprocess
import sys
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "artifacts" / "editorial"
BASE = "http://127.0.0.1:8766"
WIDTHS = (320,375,390,768,1024,1440)
SELECTOR = "#full-article :is(.editorial-pullquote,.editorial-insight,.editorial-research-note,.editorial-closing-statement)"
PILOT = "/blog/posts/shiksha-bikas-ko-baliyo-aadhar.html"

def require(ok, message):
    if not ok:
        raise AssertionError(message)

def visit(page, route):
    response = page.goto(BASE+route, wait_until="load", timeout=20000)
    require(response and response.ok, "HTTP "+route)
    page.wait_for_selector("#full-article")
    page.wait_for_selector(".theme-toggle")
    page.evaluate("document.fonts.ready")

def theme(page, target):
    if page.locator("html").get_attribute("data-theme") != target:
        page.locator(".theme-toggle").click()
    require(page.locator("html").get_attribute("data-theme")==target,"Theme "+target)
    require(page.evaluate("localStorage.getItem('dk-theme')")==target,"Persisted theme "+target)

def geometry(page, route, width, mode):
    result = page.evaluate("""sel=>{
      const colors=s=>s.match(/[\\d.]+/g).slice(0,3).map(Number);
      const lum=rgb=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
      const root=document.documentElement;
      return {page:root.scrollWidth-root.clientWidth,components:[...document.querySelectorAll(sel)].map(el=>{
        const r=el.getBoundingClientRect(),s=getComputedStyle(el),l=[lum(colors(s.color)),lum(colors(s.backgroundColor))].sort((a,b)=>b-a);
        return {type:el.className,overflow:el.scrollWidth-el.clientWidth,left:r.left,right:r.right,contrast:(l[0]+.05)/(l[1]+.05),visible:r.width>0&&r.height>0};
      })};
    }""", SELECTOR)
    require(result["page"]<=2,f"{route} {width} {mode} page overflow {result}")
    # Future articles may legitimately contain no callouts.
    if route == PILOT:
        require(len(result["components"]) == 2,"Pilot must contain exactly its two approved boxes")
    for c in result["components"]:
        require(c["visible"] and c["overflow"]<=2 and c["left"]>=-2 and c["right"]<=width+2,f"{route} {width} {mode}: {c}")
        require(c["contrast"]>=4.5,f"{route} {mode}: contrast {c}")
    print("PASS",route,width,mode,len(result["components"]),"editorial blocks",flush=True)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--baseline")
    args=parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True)
    registry=(ROOT/"blog/posts.js").read_text(encoding="utf-8")
    routes=["/blog/"+p for p in re.findall(r"""["']?url["']?\s*:\s*["'](posts/[^"']+\.html)["']""",registry) if (ROOT/"blog"/p).is_file()]
    server=subprocess.Popen([sys.executable,"-m","http.server","8766","--bind","127.0.0.1"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try:
                with urlopen(BASE,timeout=1): break
            except Exception: time.sleep(.1)
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce")
            context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
            context.route("**/api/engagement?*",lambda r:r.fulfill(json={"likes":0,"liked":False,"comments":[],"commentsEnabled":False}))
            context.route("**/api/likes",lambda r:r.fulfill(json={"likes":int(r.request.post_data_json["action"]=="like"),"liked":r.request.post_data_json["action"]=="like"}))
            page=context.new_page()
            # Persist a preference by exercising the actual controller (not direct dataset edits).
            visit(page,PILOT)
            page.locator(".theme-toggle").click()
            page.locator(".theme-toggle").click()
            for width in WIDTHS:
                page.set_viewport_size({"width":width,"height":900})
                for route in routes:
                    visit(page,route)
                    for mode in ("light","dark"):
                        theme(page,mode)
                        geometry(page,route,width,mode)
                    page.reload(wait_until="load")
                    require(page.locator("html").get_attribute("data-theme")=="dark","Theme restored after reload "+route)
            # Inline strong must not trigger legacy automatic callout styling.
            visit(page,PILOT)
            for mode in ("light","dark"):
                theme(page,mode)
                require(page.locator("#full-article p").nth(2).evaluate("e=>getComputedStyle(e).backgroundColor")== "rgba(0, 0, 0, 0)","Selective emphasis has no background "+mode)
            # Pilot screenshots of actual article DOM at representative sizes.
            for width in (390,1440):
                page.set_viewport_size({"width":width,"height":900})
                visit(page,PILOT)
                for mode in ("light","dark"):
                    theme(page,mode)
                    page.locator("#full-article").screenshot(path=str(OUT/f"after-{width}-{mode}.png"))
            if args.baseline:
                old_html=subprocess.check_output(["git","show",args.baseline+":"+PILOT.lstrip("/")],cwd=ROOT).decode()
                old_css=subprocess.check_output(["git","show",args.baseline+":blog/article-standard.css"],cwd=ROOT).decode()
                context.route("**"+PILOT,lambda r:r.fulfill(content_type="text/html; charset=utf-8",body=old_html))
                context.route("**/article-standard.css?*",lambda r:r.fulfill(content_type="text/css; charset=utf-8",body=old_css))
                for width in (390,1440):
                    page.set_viewport_size({"width":width,"height":900})
                    visit(page,PILOT)
                    for mode in ("light","dark"):
                        theme(page,mode)
                        page.locator("#full-article").screenshot(path=str(OUT/f"before-{width}-{mode}.png"))
                context.unroute("**"+PILOT)
                context.unroute("**/article-standard.css?*")
            page.set_viewport_size({"width":390,"height":844})
            visit(page,PILOT)
            # Existing article actions; intercept only the API, not UI behavior.
            page.locator(".share-toggle").click()
            require(page.locator(".share-menu").is_visible(),"Share menu opens")
            page.locator(".share-toggle").click()
            require(not page.locator(".share-menu").is_visible(),"Share menu closes")
            like=page.locator(".engagement-like")
            like.click()
            page.wait_for_function("document.querySelector('.engagement-like').getAttribute('aria-pressed')==='true'")
            like.click()
            page.wait_for_function("document.querySelector('.engagement-like').getAttribute('aria-pressed')==='false'")
            page.evaluate("window.scrollTo(0,700)")
            page.locator(".blog-back-to-top").click()
            page.wait_for_function("window.scrollY < 3")
            page.evaluate("window.print=()=>{window.__printCalled=true}")
            page.locator(".article-pdf-button").click()
            require(page.evaluate("window.__printCalled===true"),"PDF control calls native print")
            # Real Chromium-generated PDFs without background graphics, in dark preference.
            page.set_viewport_size({"width":1440,"height":900})
            for route in (PILOT,"/blog/posts/bhangaha-population-analysis.html","/blog/posts/nagarik-sashaktikaran.html"):
                visit(page,route)
                theme(page,"dark")
                page.evaluate("document.querySelectorAll('main img').forEach(i=>i.loading='eager')")
                page.wait_for_function("Array.from(document.querySelectorAll('main img')).every(i=>i.complete)")
                original=page.locator("#full-article").text_content()
                page.emulate_media(media="print")
                require(page.locator("#full-article").text_content()==original,"Print DOM text preserved")
                for block in page.locator(SELECTOR).all():
                    require(block.is_visible(),"Print block visible")
                    require(block.evaluate("e=>getComputedStyle(e).color")=="rgb(34, 34, 34)","Print readable dark text")
                filename=OUT/(route.rsplit("/",1)[-1].replace(".html",".pdf"))
                pdf=page.pdf(path=str(filename),print_background=False,prefer_css_page_size=True)
                require(pdf.startswith(b"%PDF") and len(pdf)>10000,"PDF generated")
                page.emulate_media(media="screen")
                print("PASS Chromium PDF",filename.name,len(pdf),"bytes",flush=True)
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)

if __name__=="__main__":
    main()
