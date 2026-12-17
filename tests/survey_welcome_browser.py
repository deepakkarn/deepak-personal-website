#!/usr/bin/env python3
"""Responsive survey welcome and consent regression, using a local mock API."""
from pathlib import Path
from urllib.request import urlopen
import json
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BASE = "http://127.0.0.1:8767"
SURVEY = "/survey/bhangaha/"
API = BASE + "/api/survey/bhangaha"
schema = json.loads((ROOT / "survey/bhangaha/questions.json").read_text(encoding="utf-8"))


def main():
    server = subprocess.Popen([sys.executable, "-m", "http.server", "8767", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    mutations = []
    try:
        for _ in range(50):
            try:
                with urlopen(BASE, timeout=1):
                    break
            except Exception:
                time.sleep(.1)
        else:
            raise RuntimeError("Local server did not start")
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(reduced_motion="reduce")
            def route_request(route):
                req = route.request
                if req.method not in ("GET", "HEAD"):
                    mutations.append(req.url)
                    return route.abort()
                if req.url == API:
                    return route.fulfill(json={"available": True, "status": "active", "versionId": "test-v1", "consentVersion": "v1", "schema": schema})
                if req.url.startswith(BASE):
                    return route.continue_()
                return route.abort()
            context.route("**/*", route_request)
            page = context.new_page()
            for width, height in ((320, 568), (375, 667), (390, 650), (430, 760), (768, 900), (1024, 900), (1440, 900)):
                page.set_viewport_size({"width": width, "height": height})
                page.goto(BASE + SURVEY, wait_until="domcontentloaded")
                start = page.locator(".start-button")
                start.wait_for()
                details = page.locator("details.survey-disclosure")
                summary = details.locator("summary")
                info = details.locator(".survey-transparency")
                assert details.get_attribute("open") is None and not info.is_visible(), width
                assert info.locator("p").count() == 5, "Full privacy disclosure must remain intact"
                assert page.locator(".welcome-operator").is_visible()
                assert start.is_disabled() and page.locator(".consent-box input:checked").count() == 0
                box = start.bounding_box()
                assert box is not None
                bottom = box["y"] + box["height"]
                # Aim for a first-screen CTA on common phones; allow a short scroll on 320px.
                assert bottom <= height + (120 if width == 320 else 0), (width, height, bottom)
                assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2"), width
                summary.focus()
                summary.press("Enter")
                assert details.get_attribute("open") is not None and info.is_visible(), width
                assert start.bounding_box()["y"] > box["y"] + 120, "Opening disclosure must reveal rather than overlay consent"
                summary.press("Enter")
                assert not info.is_visible() and abs(start.bounding_box()["y"] - box["y"]) < 2, width
                checks = page.locator(".consent-box input")
                checks.nth(0).check()
                assert start.is_disabled()
                checks.nth(1).check()
                assert start.is_enabled()
                checks.nth(0).uncheck()
                assert start.is_disabled()
                checks.nth(0).check()
                start.click()
                page.locator("h2").wait_for()
                assert page.locator("h2").inner_text() == schema["questions"][0]["label"]
                assert page.locator(".survey-disclosure").count() == 0 and page.locator("main.survey-welcome").count() == 0
                next_button = page.get_by_role("button", name="अगाडि", exact=True)
                assert next_button.is_disabled()
                page.locator("input[type=radio]").first.check()
                assert next_button.is_enabled()
                page.get_by_role("button", name="पछाडि", exact=True).click()
                assert page.locator(".start-button").is_enabled()
                print(f"PASS {width}x{height}: collapsed Start bottom {bottom:.0f}px, disclosure toggle and consent checks", flush=True)
            # Unavailable API must not allow response collection.
            context.route(API, lambda route: route.fulfill(json={"available": False, "status": "draft"}))
            page.goto(BASE + SURVEY, wait_until="domcontentloaded")
            page.get_by_role("button", name="पुनः प्रयास गर्नुहोस्").wait_for()
            assert page.locator(".consent-box").count() == 0
            assert page.get_by_role("button", name="सर्वेक्षण सुरु गर्नुहोस् →").count() == 0
            assert page.locator("details.survey-disclosure").count() == 1
            assert not mutations, mutations
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=5)


if __name__ == "__main__":
    main()
