"""Check the Filesystem watch page and its discovery paths offline."""
import json
import re
from datetime import datetime
from pathlib import Path
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1]
site = "https://getassay.dev"
url = site + "/demo/"
assert 'href="/demo/"' in (root / "index.html").read_text(), "Missing homepage link"
assert url in (root / "llms.txt").read_text(), "Missing agent link"
locations = ElementTree.parse(root / "sitemap.xml").findall("{*}url/{*}loc")
assert [loc.text for loc in locations].count(url) == 1, "Missing or duplicate demo URL"

page = (root / "demo/index.html").read_text()
assert f'<link rel="canonical" href="{url}">' in page
assert ElementTree.parse(root / "assets/assay.svg").getroot().tag == "{http://www.w3.org/2000/svg}svg"
assert "noindex" not in page.lower()
metadata = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)[1])
assert metadata["@type"] == "VideoObject" and metadata["url"] == url
assert metadata["name"] and metadata["description"]
datetime.strptime(metadata["uploadDate"], "%Y-%m-%dT%H:%M:%S%z")
assert metadata["duration"] == "PT16S"
for field, attr in (("contentUrl", "src"), ("thumbnailUrl", "poster")):
    assert metadata[field].startswith(site + "/assets/"), field
    path = metadata[field].removeprefix(site)
    assert (root / path[1:]).is_file(), field
    assert f'{attr}="{path}"' in page, field
    assert f'{attr}="{path[1:]}"' in (root / "index.html").read_text(), field
assert "P_TOOL_NOT_ALLOWED" in page and "filesystem-replay.py" in page
print("Filesystem demo discovery: pass")
