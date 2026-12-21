#!/usr/bin/env python3
"""Regression checks for the public Bhangaha data library.

Run from repository root:
    python3 data/check_data_pages.py

Checks source consistency and explicit incompleteness labels.
Not a substitute for actual browser, Cloudflare, or source fact-checking.
"""
from pathlib import Path
import hashlib
import json
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
FAILURES = []
PUBLIC = (
    "blog/posts/nagarik-sashaktikaran.html",
    "blog/posts/shiksha-bikas-ko-baliyo-aadhar.html",
    "blog/posts/balbibah-maile-dekheko-wastawikata.html",
    "index.html", "blog/index.html", "expressions/index.html",
    "blog/posts/bhangaha-population-analysis.html",
    "blog/posts/vidyalaya-chha-tara-sikne-batawaran-kasto-chha.html",
    "blog/posts/eutai-palika-dui-nirwachan-kshetra.html",
    "blog/posts/shreenagar-tin-mudha-ek-khola.html",
    "blog/posts/rsp-naya-netritwa.html",
    "blog/posts/_template.html",
    "blog/posts/bhangaha-lgpas-2081-82.html", "blog/posts/nepal-infrastructure-summit-2026.html",
    "data/index.html", "data/population/index.html", "data/elections/index.html", "data/child-marriage/index.html",
)
ELECTION_DATA_SHA256 = "07645271cc3a017165ccba17271e5fad840ecce4711b371460d9af6e9e7702b7"


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def check(ok, message):
    if not ok:
        FAILURES.append(message)


def fragment(html, start, end, include_end=False):
    a = html.find(start)
    if a < 0:
        return None
    b = html.find(end, a)
    if b < 0:
        return None
    return html[a:b + (len(end) if include_end else 0)]


def main():
    home = read("data/index.html")
    population = read("data/population/index.html")
    election = read("data/elections/index.html")
    original = read("blog/posts/bhangaha-population-analysis.html")

    for path in PUBLIC:
        html = read(path)
        nav_version = "20261221-about" if path == "index.html" else "20261220-audit1"
        check(f"nav-current.js?v={nav_version}" in html,
              path + ": missing shared active navigation script")
        if path != "index.html":
            key = "navData" if path.startswith("data/") else "navExpressions" if path.startswith("expressions/") else "navBlog"
            kind = "page" if path in ("data/index.html", "blog/index.html", "expressions/index.html") else "location"
            check(html.count(f'aria-current="{kind}" data-i18n="{key}"') == 2,
                  path + ": incorrect desktop/mobile current section")
        check(html.count('data-i18n="navData"') == 2,
              path + ": Data link must appear once in desktop and mobile nav")
        check(html.count('href="/expressions/" data-i18n="navExpressions"') == 2 or html.count('aria-current="page" data-i18n="navExpressions"') == 2, path + ": Expressions link missing")
        check('href="/data/"' in html, path + ": Data landing link missing")
        ids = re.findall(r'\bid="([^"]+)"', html)
        check(len(ids) == len(set(ids)), path + ": duplicate DOM id")
        check("theme.js?v=20261126-theme1" in html,
              path + ": theme controller not found")

    for label, text in (("home", read("script.js")),
                        ("blog", read("blog/blog.js")),
                        ("article", read("blog/article-header.js"))):
        for key in ("navHome", "navAbout", "navBlog", "navExpressions", "navData", "navGallery", "navConnect"):
            check(bool(re.search(r'["\']?' + key + r'["\']?\s*:', text)),
                  label + ": missing bilingual navigation key " + key)

    check('href="/data/population/"' in home and
          'href="/data/elections/"' in home,
          "Landing page links to both datasets")
    # The Data portal presents subjects with CSS/SVG icons, not a personal
    # portrait. Bars are illustrative and must not be mistaken for real data.
    check('bhangaha-population-story-hq.jpg' not in home,
          "Population card must not display the author's photograph")
    check(home.count('class="data-card-bars" aria-hidden="true"') == 3,
          "All three dataset cards need accessible decorative bars")
    check(home.count('class="data-card-icon"') == 3,
          "Dataset card SVG icons missing")
    check('data-card-art--population' in home and
          'data-card-art--elections' in home,
          "Population and election illustrations are not paired")
    check("वास्तविक तथ्याङ्कको चार्ट होइन" in home and
          "वास्तविक मत परिणामको चार्ट होइन" in home,
          "Decorative graphics need accurate accessible descriptions")
    check("data.css?v=20261127-child-marriage1" in home and
          "data.css?v=20261127-child-marriage1" in population,
          "New Data illustration styles must use the refreshed cache key")
    check("आंशिक अभिलेख" in home and "उपलब्ध · Available" in home,
          "Landing must distinguish complete-looking and partial datasets")

    for path in ("data/population/index.html", "data/elections/index.html", "data/child-marriage/index.html"):
        explorer = read(path)
        check('id="research-record"' in explorer and "सुधार तथा परिवर्तन अभिलेख" in explorer,
              path + ": research record or correction history missing")
    check(home.count('class="data-library-metric"') == 3, "Data library summary metrics missing")
    child = read("data/child-marriage/index.html")
    check('href="/data/child-marriage/"' in home, "Child marriage landing card missing")
    check(child.count('data-cm-tab=') == 9, "Expected nine child marriage topics")
    check(len(re.findall(r'<li id="cm-source-\d+"', child)) == 14, "Expected fourteen research references")
    check(all(v in child for v in ("35.5%", "7.4%", "38.8%", "1,254", "1,255", "६.३%", "१२.८%")), "Key data or discrepancies missing")
    # The standalone explorer owns the only nine-tab data shell.
    check('class="dx-shell"' not in original, "Duplicate Population Explorer in article")
    check('href="/data/population/#overview" target="_blank" rel="noopener noreferrer"' in original,
          "Article must open standalone explorer in a new tab")
    check(bool(fragment(population, '<div class="dx-shell">', '<div class="dx-bottom">')), "Standalone explorer shell missing")
    a = fragment(original, '<ol class="reference-list">', '</ol>', True)
    b = fragment(population, '<ol class="reference-list">', '</ol>', True)
    check(bool(a and b and a == b), "Population original ten source links drifted")
    a = fragment(original, '<div class="kpi-grid">', '</p>', True)
    b = fragment(population, '<div class="kpi-grid">', '</p>', True)
    check(bool(a and b and a == b), "Population KPI block diverged from blog")

    check(population.count('data-dx-tab="') == 9,
          "Population: expected nine topic buttons")
    check(population.count('data-dx-panel="') == 9,
          "Population: expected nine topic panels")
    check(len(re.findall(r'<li id="source-S\d+"', population)) == 10,
          "Population: expected ten numbered research sources")
    check("/blog/posts/bhangaha-population-analysis.js?" in population,
          "Population must reuse original interaction logic")
    check("आधिकारिक प्रक्षेपण होइनन्" in population and
          "प्रत्यक्ष पुनःमिलान गर्न बाँकी" in population,
          "Population caveats must remain visible")
    pop_ids = set(re.findall(r'\bid="([^"]+)"', population))
    missing = set(re.findall(r'href="#([^"]+)"', population)) - pop_ids
    check(not missing, "Population broken internal links: " + str(sorted(missing)))

    # Election source is a research subset, NOT a final official ECI/ECN roll.
    # Hash protects the exact historical records supplied in the user's v4 file.
    raw = re.search(r'<script id="data" type="application/json">([\s\S]*?)</script>', election)
    check(bool(raw), "Election embedded data missing")
    if raw:
        payload = raw.group(1)
        check(hashlib.sha256(payload.replace("उमावि भंगहा सितापुर", "उमावि भंग\u093eहा सितापुर", 1).encode("utf-8")).hexdigest() == ELECTION_DATA_SHA256,
              "Election source candidate data changed: review and re-audit first")
        try:
            data = json.loads(payload)
            check(len(data.get("candidates", [])) == 148,
                  "Election candidate row count changed")
            check(len(data.get("poll", [])) == 15,
                  "Election 2074 polling-site rows changed")
            check(len(data.get("repeat", [])) == 28,
                  "Election repeat-candidate rows changed")
        except json.JSONDecodeError:
            check(False, "Election source JSON is invalid")
    check(election.count('data-tab="') == 8,
          "Election: expected eight research tabs")
    check("अपूर्ण ऐतिहासिक अभिलेख" in election and
          "आधिकारिक डेटाबेस होइन" in election,
          "Election incompleteness notice missing")
    check('content="noindex,follow"' in election,
          "Partial election archive should remain noindex until reviewed")
    check("bhangaha-theme" not in election and
          'theme.js?v=20261126-theme1' in election,
          "Election Explorer must use shared theme controller")
    check("/blog/article-header.js?v=20261201-expressions1" in election,
          "Election Explorer must use shared header controls")
    check("data/elections/explorer.css" in election,
          "Election Explorer dedicated color overrides missing")
    check("document.getElementById('data')" in election,
          "Election candidate table app script missing")
    check("data/elections/explorer.css" not in population,
          "Election styles must not leak into population article")

    for label, explorer in (("population", population), ("elections", election), ("child marriage", child)):
        check('explorer-unified' in explorer and '/data/explorer-standard.css?v=20261201-layout2' in explorer,
              label + ": missing shared explorer layout")
    shared_explorer = read("data/explorer-standard.css")
    check("--explorer-width:var(--editorial-wide,1100px)" in shared_explorer,
          "Explorer width must use shared wide layout, not blog reading width")

    css = read("data/data.css")
    election_css = read("data/elections/explorer.css")
    for label, value in (("data", css), ("election", election_css)):
        check(value.count("{") == value.count("}"),
              label + " stylesheet braces mismatch")
        check("@media" in value, label + " responsive styles missing")
    check('html[data-theme="dark"]' in election_css and
          'html[data-theme="dark"]' in css,
          "Both data views must support dark mode")
    check('html[data-theme="dark"] body.blog-article.data-page .data-card-art' in css,
          "Decorative card art missing dark-mode colors")
    check('body.blog-article.data-page .data-card-art--population .data-card-bars' in css and
          'body.blog-article.data-page .data-card-art--elections .data-card-bars' in css,
          "Decorative dataset bars missing themed CSS")

    if FAILURES:
        print("DATA PAGES FAILED:", file=sys.stderr)
        for problem in FAILURES:
            print(" -", problem, file=sys.stderr)
        return 1
    print("PASS: Data landing, 9-tab population archive and partial election explorer match protected sources.")
    print("Live browser, deployment and real-world election-source validation remain necessary.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
