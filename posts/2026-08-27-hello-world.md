---
title: Hello world
date: 2026-08-27
description: A first post, and a short tour of how this site turns markdown files into real, indexable HTML pages.
tags: [meta, notes]
draft: false
---

This is the first post. It exists mostly to prove the pipeline works, so it uses
a bit of everything.

## How posts work

Drop a markdown file in `posts/`, name it `YYYY-MM-DD-some-slug.md`, and it
becomes a page at `/blog/some-slug/`. The frontmatter at the top drives the
page title, the meta description and the RSS entry:

```yaml
---
title: Hello world
date: 2026-08-27
description: One sentence, roughly 120-160 characters.
tags: [meta, notes]
draft: false
---
```

Set `draft: true` and the post disappears from the site, the sitemap and the
feed until you flip it back.

## Why it is prerendered

Rendering markdown in the browser would mean every post URL serves the same
near-empty shell. Crawlers, link previews and readers with JavaScript off would
all see nothing. So the same library — [marked](https://marked.js.org) — runs at
build time instead, and each post ships as a complete HTML document.

> The best part is the part you do not have to ship: this page loads no
> JavaScript at all.

Things that come for free:

1. A real `<title>` and meta description per post
2. Open Graph tags, so links unfurl properly
3. `BlogPosting` structured data
4. Entries in `sitemap.xml` and `rss.xml`

That is the whole system. Now go write something.
