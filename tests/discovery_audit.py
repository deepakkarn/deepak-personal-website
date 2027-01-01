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
        self.entities = []
        self.is_schema = False
        self.feed((ROOT / path).read_text().split("</head>")[0])
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.is_schema = tag == "script" and attrs.get("type") == "application/ld+json"
        if tag == "link" and attrs.get("rel") == "canonical":
            self.tags.setdefault("canonical", []).append(attrs["href"])
        if tag == "meta":
            key = attrs.get("property", attrs.get("name"))
            self.tags.setdefault(key, []).append(attrs.get("content"))

    def handle_data(self, data):
        if self.is_schema and data.strip():
            self.entities.append(json.loads(data))

    def handle_endtag(self, tag):
        self.is_schema = False

graph = Metadata("index.html").entities[0]["@graph"]
person, = [item for item in graph if item["@type"] == "Person"]
assert "Deepak Karn" in person["alternateName"] and "दीपक कुमार कर्ण" in person["alternateName"]
assert any(item.get("founder") == {"@id": person["@id"]} and item["url"] == "https://www.lifeofqa.com/" for item in graph)
registry = (ROOT / "blog/posts.js").read_text().split("window.DK_BLOG_POSTS =",1)[1]
posts = json.loads(registry.strip().removesuffix(";"))
urls = ["/", "/blog/", "/expressions/", "/engagement/", "/data/", "/data/population/", "/data/child-marriage/"]
profile_path = "/author/deepak-kumar-karn/"
profile = Metadata(profile_path.lstrip("/") + "index.html")
assert profile.tags["canonical"] == profile.tags["og:url"] == [BASE + profile_path]
assert profile.tags["og:image"] == profile.tags["twitter:image"] == [BASE + "/assets/previews/deepak-kumar-karn-author.jpg"]
assert profile.tags["og:image:secure_url"] == profile.tags["og:image"]
assert profile.tags["og:image:width"] == ["1200"] and profile.tags["og:image:height"] == ["630"]
assert profile.tags["og:image:alt"] == profile.tags["twitter:image:alt"]
entity, = profile.entities
assert entity["@type"] == "ProfilePage"
author = entity["mainEntity"]
assert author["url"] == BASE + profile_path
for key in ("@id", "@type", "name", "alternateName", "sameAs"):
    assert author[key] == person[key], key
urls.append(profile_path)
for post in posts:
    filename = "blog/" + post["url"]
    url = "/" + filename.removesuffix(".html")
    page = Metadata(filename)
    tags = page.tags
    article, = page.entities
    assert article["url"] == BASE + url and article["headline"] == tags["og:title"][0], filename
    assert tags["author"] == [person["name"]], filename
    for key in ("@id", "name", "url", "alternateName"):
        assert article["author"][key] == author[key], filename
    assert tags["canonical"] == tags["og:url"] == [BASE + url], filename
    assert f'<a rel="author" href="{profile_path}"' in (ROOT / filename).read_text(), filename
    urls.append(url)
for url in ["/", profile_path, "/data/elections/", "/data/population/", "/data/child-marriage/"]:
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
print(f"Verified {len(posts)} public articles, five social cards and {len(urls)} sitemap entries.")
