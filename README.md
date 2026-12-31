# Build4Real community workspace

A free-to-use public builder hub, hosted on GitHub Pages. Explore the [Builder Hub](hub.html), [Opportunity Desk](desk.html), and [community dashboard](index.html).

## Get involved

- [Resources](https://github.com/Build4real/resources): source-reviewed free and open tools, hackathons and learning paths.
- [Build Lab](https://github.com/Build4real/build-lab): original project briefs, working examples and public-safe challenge intake.
- [Community governance](https://github.com/Build4real/.github): contribution, security, and review standards.

The personal task board and shortlist use opt-in browser-local storage. See the [privacy notice and deletion controls](privacy.html); no accounts, analytics or personal-data submission backend are provided. Public proposals require a preflight acknowledgement before navigating to GitHub; draft text is entered directly on GitHub. GitHub issues are shared public discussions; submitting a proposal does not imply acceptance or endorsement. Discovered external issues are not vetted assignments: check project policy, overlapping contributions and maintainer guidance before working on them.

## Local development

```sh
python3 -m http.server 8000
node --test tests/*.test.mjs
```

The site uses a static reviewed catalog snapshot at `data/catalog.json`, mirrored from the resources repository. The separate discovery workflow refreshes the GitHub issue feed and publishes the static site. No paid model, cloud database, or credential is required for local use.

Original Build4Real site code and content are [MIT licensed](LICENSE); links to third-party projects, models and services remain subject to their respective rights and terms.

Shared project tracking: [Build4Real Pipeline](https://github.com/orgs/Build4real/projects/1).
