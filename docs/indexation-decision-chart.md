# Indexation Decision Chart

Use this chart when a page is not indexed or Search Console reports a new exclusion reason.

```mermaid
flowchart TD
  A[Start with the affected URL] --> B{Does the URL redirect?}
  B -->|Yes| C{Is it an intentional entry URL?}
  C -->|Yes| D[Usually OK. Inspect the final canonical URL instead.]
  C -->|No| E[Fix redirect, sitemap, or internal link target.]
  B -->|No| F{Is the URL in sitemap.xml?}
  F -->|No| G[Add only if it is canonical and indexable.]
  F -->|Yes| H{Does the page return 200?}
  H -->|No| I[Fix status code before asking Google to index.]
  H -->|Yes| J{Is there noindex or robots block?}
  J -->|Yes| K[Remove accidental block or keep excluded intentionally.]
  J -->|No| L{Does canonical point to itself?}
  L -->|No| M[Fix canonical unless the duplicate is intentional.]
  L -->|Yes| N{GSC says crawled but not indexed?}
  N -->|Yes| O[Improve content depth, internal links, and uniqueness.]
  N -->|No| P[Wait, monitor, and request indexing for priority pages.]
```

## Normal Cases

- A root URL that redirects to a locale URL can be excluded as `Page with redirect`.
- A canonical locale URL should not be excluded for redirect reasons.
- Sitemap URLs should be final 200 URLs.

## Escalation

Investigate immediately if a high-value canonical URL is reported as:

- Blocked by robots.txt
- Excluded by noindex
- Duplicate without user-selected canonical
- Alternate page with improper canonical
- Soft 404
