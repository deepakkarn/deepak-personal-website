"""Generate the public sitemap with --write, or check it and social metadata."""
from pathlib import Path
import json
import sys
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://deepakkarn.com"
class Metadata(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = {}
        self.feed((ROOT / path).read_text().split("</head>")[0])
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and attrs.get("rel") == "canonical":
            self.tags.setdefault("canonical", []).append(attrs["href"])
        if tag == "meta":
            key = attrs.get("property", attrs.get("name"))
            self.tags.setdefault(key, []).append(attrs.get("content"))

registry = (ROOT / "blog/posts.js").read_text().split("window.DK_BLOG_POSTS =",1)[1]
posts = json.loads(registry.strip().removesuffix(";"))
urls = ["/", "/blog/", "/expressions/", "/engagement/", "/data/", "/data/population/", "/data/child-marriage/"]
for post in posts:
    filename = "blog/" + post["url"]
    url = "/" + filename.removesuffix(".html")
    tags = Metadata(filename).tags
    assert tags["canonical"] == tags["og:url"] == [BASE + url], filename
    urls.append(url)
for url in ["/", "/data/elections/", "/data/population/", "/data/child-marriage/"]:
    tags = Metadata(url.lstrip("/") + "index.html").tags
    assert tags["canonical"] == tags["og:url"] == [BASE + url], url
    assert tags["og:image"] == tags["twitter:image"]
    image = tags["og:image"][0]
    assert image.startswith(BASE + "/assets/previews/")
    assert (ROOT / image[len(BASE)+1:]).read_bytes().startswith(bytes.fromhex("ffd8"))
assert len(set(urls)) == len(urls)
xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
xml += "".join(f"  <url><loc>{BASE}{url}</loc></url>\n" for url in urls) + "</urlset>\n"
target = ROOT / "sitemap.xml"
if "--write" in sys.argv:
    target.write_text(xml)
assert target.read_text() == xml, "Run python3 tests/discovery_audit.py --write"
print(f"Verified {len(posts)} public articles, four social cards and {len(urls)} sitemap entries.")
