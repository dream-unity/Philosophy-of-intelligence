"""Add the native transport to the same two live game documents as the HTML edition."""
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent
assets = root.parent / 'emergent-imagination'
page = (assets / 'Cross-domain-Worlds.html').read_text(encoding='utf8')
live = (assets / 'live-media.js').read_text(encoding='utf8')
bridge = (root / 'bridge.js').read_text(encoding='utf8')
assert '</script' not in bridge.lower()
embedded = re.search(r'<script type="application/json" id="sentience-source">(.*?)</script>', page, re.S)
if not embedded:
    raise ValueError('Missing number trainer')
inner = json.loads(embedded.group(1))
if inner.count(live) != 1 or page.count(live) != 1:
    raise ValueError('Changed player packaging')
def install(html):
    return html.replace(live, live + '\n' + bridge + '\n', 1)
data = json.dumps(install(inner), ensure_ascii=False).replace('<', r'\u003c')
page = install(page[:embedded.start(1)] + data + page[embedded.end(1):])
page = page.replace('>Offline</span>', '>Android</span>')
page = re.sub(r'<a [^>]*href="https://www.philosophyofintelligence.life/emergent-imagination/"[^>]*>[^<]*All worlds online</a>', '', page)
out = Path(sys.argv[1])
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page, encoding='utf8')
