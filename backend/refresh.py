"""Build the public opportunity feed from GitHub's search API."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

def search(expression, limit=50):
    query = urlencode({"q": expression, "sort": "updated", "per_page": limit})
    headers = {"User-Agent": "Build4Real-discovery"}
    if token := os.getenv("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + token
    with urlopen(Request("https://api.github.com/search/issues?" + query, headers=headers), timeout=30) as response:
        return json.load(response)["items"]

def refresh():
    discovery = 'is:public is:open is:issue archived:false label:"good first issue"'
    issues = search(discovery)
    items = [{"title": i["title"], "url": i["html_url"], "updated": i["updated_at"],
              "repo": "/".join(i["repository_url"].split("/")[-2:])} for i in issues]
    tracks = {}
    for language in ("Python", "TypeScript", "Rust"):
        candidates = search(discovery + " language:" + language, 12)
        tracks[language] = [{"title": issue["title"], "url": issue["html_url"],
                             "repo": issue["repository_url"].split("/repos/")[-1],
                             "updated": issue["updated_at"], "comments": issue["comments"],
                             "assigned": bool(issue.get("assignees"))} for issue in candidates]
    target = Path(__file__).resolve().parents[1] / "feed.json"
    temporary = target.with_suffix(".tmp")
    temporary.write_text(json.dumps({"generated": datetime.now(timezone.utc).isoformat(), "items": items, "tracks": tracks}, indent=2), encoding="utf-8")
    temporary.replace(target)

if __name__ == "__main__":
    refresh()
