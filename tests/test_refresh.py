"""Test the discovery job without credentials or network requests."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from backend import refresh


class DiscoveryTests(unittest.TestCase):
    def test_queries_explicitly_limit_results_to_public_issues(self):
        calls = []

        def synthetic_search(expression, limit=50):
            calls.append((expression, limit))
            self.assertIn("is:public", expression)
            self.assertIn("is:issue", expression)
            self.assertIn("archived:false", expression)
            return [{
                "title": "Synthetic public issue",
                "html_url": "https://github.com/example/demo/issues/1",
                "updated_at": "2027-01-01T00:00:00Z",
                "repository_url": "https://api.github.com/repos/example/demo",
                "comments": 0,
                "assignees": [],
            }]

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with patch.object(refresh, "__file__", str(root / "backend" / "refresh.py")), patch.object(refresh, "search", synthetic_search):
                refresh.refresh()
            data = json.loads((root / "feed.json").read_text())
            self.assertEqual(len(calls), 4)
            self.assertEqual(set(data["tracks"]), {"Python", "TypeScript", "Rust"})
            self.assertEqual(len(data["items"]), 1)
            self.assertEqual(data["items"][0]["repo"], "example/demo")


if __name__ == "__main__":
    unittest.main()
