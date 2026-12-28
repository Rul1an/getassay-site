"""Check the Filesystem watch page and its discovery paths offline."""
from contextlib import redirect_stdout
from io import StringIO
from unittest.mock import patch

import hashlib
import html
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

# These are excerpts of two recorded runs. Keep each decision with its own outcome.
home = (root / "index.html").read_text()
assert 'href="#playground"' in home and 'id="playground"' in home, "Missing playground entry"
for choice, policy, decision, outcome in (
    ("list", "[list_directory]", "deny", "new.txt was not created"),
    ("write", "[list_directory, write_file]", "allow", "new.txt was created"),
):
    assert f'type="radio" name="policy" id="{choice}"' in home
    assert f'for="{choice}"' in home
    # Each selection must hide the opposite recording.
    other = "write" if choice == "list" else "list"
    assert f"#playground:has(#{choice}:checked) #{other}-run" in home, choice
    match = re.search(rf'<article id="{choice}-run".*?</article>', home, re.S)
    assert match, choice
    run = " ".join(re.sub("<[^>]+>", " ", match[0]).split())
    assert f"allow: {policy}" in run and outcome in run, choice
    assert re.findall(r"(list_directory|write_file) (allow|deny)", run) == [
        ("list_directory", "allow"), ("write_file", decision), ("list_directory", "allow")
    ], choice
    assert ("P_TOOL_NOT_ALLOWED" in run) == (decision == "deny")
assert 'href="/demo/#repeat"' in home
print("Recorded Filesystem runs: pass")

# A visitor arriving from either policy lands below the video and its log.
assert '<section id="repeat"' in page
repeat = page.split('<section id="repeat"')[-1].split('</section>')[0]
assert 'href="/#playground"' in repeat, "No return to the comparison"
# Setup adapted with fail-fast shell chaining from assay@33bbfa88c79aa898d81bfe939dc7ca8634836513
# docs/guides/editor-mcp-recipe.md, Try the Filesystem server with Claude Code.
markup = re.findall(r'<pre data-action="set up Filesystem"><code>(.*?)</code>', repeat, re.S)[0]
# The CDN interprets raw package@version strings as addresses and masks them.
assert not re.search(r"[\w-]@\d+\.", markup), "Separate version pins from package names for Cloudflare"
setup = html.unescape(re.sub(r"</?span>", "", markup))
assert hashlib.sha256(setup.encode()).hexdigest() == "65a447da4e25bae46c469a1b4104e65421e805831fcade4ccea06b3446432109"
assert "Replay script saved" in repeat
assert repeat.index("fresh") < repeat.index("curl -fsSL https://raw.githubusercontent.com/Rul1an/assay/v9.3.0/docs/guides/filesystem-replay.py") < repeat.index("(cd .. &amp;&amp;\n python3 filesystem-replay.py)")
assert "pwd -P" in repeat and "ls ../files-mcp.json ../filesystem-replay.py" in repeat
assert """list_directory allow
write_file deny P_TOOL_NOT_ALLOWED
list_directory allow
Parent listing: Assay allowed the call; Filesystem refused the path.""" in repeat
print("Local replay handoff: pass")

# These are the original assay_check_args responses, not live Filesystem outcomes.
source = (root / "assets/playground.js").read_text()
cases = re.search(r"^const cases = (.+);$", source, re.M)[1]
assert hashlib.sha256(cases.encode()).hexdigest() == "25d0adede4a16e5fc0d67f7b0f555ce87626664d339ab4f9d1448e9120536151"
policies = json.loads(re.search(r"^const policies = (.+);$", source, re.M)[1])
matrix = json.loads(cases)
assert matrix["server"] == "9.3.0"
expected = {"list": [True, False, False], "wide": [True]*3,
            "scope": [True, True, False], "none": [False]*3}
actions = re.findall(r'name="action" value="([^"]+)" data-tool="([^"]+)"', home)
assert len(matrix["rows"]) == 12
for key, decisions in expected.items():
    assert f'name="rule" value="{key}"' in home
    name = key + ".yaml"
    rows = [r for r in matrix["rows"] if r["input"]["policy"] == name]
    assert actions == [(r["input"]["arguments"]["path"], r["input"]["tool"]) for r in rows], name
    assert [r["preflight"]["allowed"] for r in rows] == decisions
    assert all(r["sha256"] == hashlib.sha256(policies[name].encode()).hexdigest() for r in rows)
print("Precomputed playground matrix: pass")

# The homepage and standalone view must offer the same verified inputs.
play = (root / "playground/index.html").read_text()
play_url = site + "/playground/"
assert [loc.text for loc in locations].count(play_url) == 1 and play_url in (root / "llms.txt").read_text()
assert f'<link rel="canonical" href="{play_url}">' in play
assert 'href="/playground/"' in home
assert re.findall(r'<div class="bench">.*?</fieldset>.*?</fieldset>', play, re.S) == \
       re.findall(r'<div class="bench">.*?</fieldset>.*?</fieldset>', home, re.S)
assert set(re.findall(r'href="\?example=([^"]+)"', play)) == {"list-new", "scope-note", "wide-note"}
assert "assay_check_args" in play and "E_ARG_SCHEMA" in play
print("Standalone playground entry and scenarios: pass")

# Exercise the download template with both MCP envelopes, without a server in CI.
template = re.search(r'<textarea id="template"[^>]*>(.*?)</textarea>', play, re.S)[1]
assert template.count("__CASE__") == 1


def replay(row, is_error, answer):
    case = dict(row, server=matrix["server"], yaml=policies[row["input"]["policy"]])
    script = template.replace("__CASE__", json.dumps(json.dumps(case)))
    info = {"name": "assay-mcp-server", "version": matrix["server"]}
    hello = {"id": 1, "result": {"serverInfo": info}}
    result = {"isError": is_error, "content": [{"type": "text", "text": json.dumps(answer)}]}
    with patch("subprocess.run") as run, redirect_stdout(StringIO()) as output:
        run.return_value.stdout = json.dumps(hello) + "\n" + json.dumps({"id": 2, "result": result})
        exec(compile(script, "download.py", "exec"), {})
        request = json.loads(run.call_args.kwargs["input"].splitlines()[-1])
        assert request["params"] == {"name": "assay_check_args", "arguments": row["input"]}
        assert "Match:" in output.getvalue()


for row in matrix["rows"]:
    answer = row["preflight"]
    replay(row, not answer["allowed"], answer)
allowed = matrix["rows"][0]
answer = allowed["preflight"]
for flag, body in [(True, answer), (False, dict(answer, allowed=False))]:
    try:
        replay(allowed, flag, body)
    except SystemExit as error:
        assert error.code
    else:
        raise AssertionError("Unexpected replay match")
print("Local replay template: pass")
