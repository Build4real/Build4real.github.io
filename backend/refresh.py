"""Build the public opportunity feed from GitHub's search API."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

def refresh():
    query = urlencode({"q": 'is:open is:issue archived:false label:"good first issue"', "sort": "updated", "per_page": 50})
    headers = {"User-Agent": "Build4Real-discovery"}
    if token := os.getenv("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + token
    with urlopen(Request("https://api.github.com/search/issues?" + query, headers=headers), timeout=30) as response:
        issues = json.load(response)["items"]
    items = [{"title": i["title"], "url": i["html_url"], "updated": i["updated_at"],
              "repo": "/".join(i["repository_url"].split("/")[-2:])} for i in issues]
    target = Path(__file__).resolve().parents[1] / "feed.json"
    temporary = target.with_suffix(".tmp")
    temporary.write_text(json.dumps({"generated": datetime.now(timezone.utc).isoformat(), "items": items}, indent=2), encoding="utf-8")
    temporary.replace(target)

if __name__ == "__main__":
    refresh()
