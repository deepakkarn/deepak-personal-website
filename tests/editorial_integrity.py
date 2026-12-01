#!/usr/bin/env python3
"""Verify a formatting-only editorial update against an explicitly chosen base."""
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
CLASSES = r"last-message|story-emphasis|editorial-pullquote|editorial-insight|editorial-research-note|editorial-closing-statement"

def normalize(source):
    # Precisely the allowed markup changes for this presentation-only migration.
    # Do not ignore attribute-bearing strong tags (e.g. existing KPI data).
    source = re.sub(r'<p class="(?:' + CLASSES + r')">', '<p>', source)
    source = re.sub(r'<strong>|</strong>', '', source)
    return re.sub(r'(article-standard\.css\?v=)[^"]+', r'\1VERSION', source)

def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 tests/editorial_integrity.py BASE_COMMIT")
    base = sys.argv[1]
    registry = (ROOT / "blog/posts.js").read_text(encoding="utf-8")
    paths = re.findall(r"""["']?(?:url)["']?\s*:\s*["'](posts/[^"']+\.html)["']""", registry)
    # The commented registry example is not a published entry.
    paths = [p for p in paths if (ROOT / "blog" / p).is_file()]
    if not paths or len(paths) != len(set(paths)):
        raise SystemExit("Registry is empty or duplicated")
    original_registry = subprocess.check_output(["git","show",base+":blog/posts.js"], cwd=ROOT).decode()
    if original_registry != registry:
        raise SystemExit("Published registry changed")
    for path in paths:
        path = "blog/" + path
        before = subprocess.check_output(["git","show",base+":"+path], cwd=ROOT).decode()
        after = (ROOT / path).read_text(encoding="utf-8")
        if normalize(before) != normalize(after):
            raise SystemExit("Unexpected content or structure difference: "+path)
        print("PASS original wording, order, links, metadata, images:",path)
    print("PASS formatting-only integrity:",len(paths),"articles")

if __name__ == "__main__":
    main()
