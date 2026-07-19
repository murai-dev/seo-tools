# seo-tools

SEO operations hub for small multilingual utility sites.

This repository stores reusable SEO knowledge, checklists, reporting templates, and local tools. It is designed to stay separate from individual site repositories and to be used on demand by passing URLs as command arguments.

## What Goes Here

- SEO charts, decision trees, and operating notes
- Reusable TODO and audit templates
- CLI tools for sitemap, robots, canonical, and GSC checks
- Optional site registry examples for future batch workflows

## Directory Layout

```text
docs/        SEO knowledge and operating playbooks
templates/   Copyable TODO, audit, and report templates
tools/       Local CLI tools
sites/       Site registry examples and local site configs
reports/     Generated reports, ignored by git except .gitkeep
```

## Operating Model

This repository is an on-demand SEO toolbelt, not a scheduled monitoring system.

When the user asks Codex to check a site, Codex should:

1. Ask for or infer the target public URL.
2. Run the relevant CLI tool with the URL as an argument.
3. Use the docs in `docs/` as the decision criteria.
4. Write any requested report output to `reports/`.
5. Avoid creating persistent site registry entries unless the user explicitly asks for batch monitoring.

`sites/registry.example.json` is only a reference for a possible future batch workflow. Normal use should not require `sites/registry.json`.

## Quick Start

```bash
npm install
npm run check:sitemap -- https://handy-tools-hub.pages.dev/sitemap.xml
npm run report:site -- https://handy-tools-hub.pages.dev
```

## Common Commands

Check a sitemap:

```bash
npm run check:sitemap -- https://example.com/sitemap.xml
npm run check:sitemap -- https://example.com/sitemap.xml --sample=50
```

Generate a basic site report from robots.txt and sitemap.xml:

```bash
npm run report:site -- https://example.com
npm run report:site -- https://example.com --sample=25
```

Inspect one URL with the Google Search Console URL Inspection API after credentials are available:

```bash
GSC_ACCESS_TOKEN=... GSC_SITE_URL=https://example.com/ npm run gsc:inspect -- https://example.com/page/
GSC_ACCESS_TOKEN=... GSC_SITE_URL=https://example.com/ npm run gsc:inspect -- https://example.com/page/ --raw
```

Query Search Console performance data by page or query:

```bash
GSC_ACCESS_TOKEN=... GSC_SITE_URL=sc-domain:example.com npm run gsc:performance -- --days=90 --dimension=page
GSC_ACCESS_TOKEN=... GSC_SITE_URL=sc-domain:example.com npm run gsc:performance -- --days=90 --dimension=page,query --limit=25000
```

Research keyword suggestions and SERP patterns:

```bash
npm run research:keywords -- "seo tools"
npm run research:keywords -- "seo tools" --limit=20 --language=en --country=us
```

Compare a target site with competitors:

```bash
npm run analyze:competitors -- https://example.com https://competitor.example --sample=20
```

Explore content ranking for a topic:

```bash
npm run explore:content -- "seo checklist" --limit=10 --inspect=10
```

## Current Tool Coverage

### `check:sitemap`

Checks sitemap fetchability, detects sitemap indexes, expands child sitemaps, counts URLs, flags duplicate, invalid, and non-HTTPS URLs, then samples sitemap URLs for page-level SEO issues.

Sampled page checks include:

- HTTP status and redirects
- Content-Type
- Title
- Meta description
- Canonical
- Robots and Googlebot `noindex`
- H1
- Thin-content signal

Use `--sample=N` or `SEO_TOOLS_SAMPLE_SIZE=N` to control the number of sitemap URLs inspected.

### `report:site`

Generates a Markdown report from `robots.txt`, discovered sitemap URLs, sitemap URL coverage, and sampled page-level audit results. This is the closest local equivalent to a lightweight, on-demand Site Audit.

### `gsc:inspect`

Calls the Google Search Console URL Inspection API and prints both:

- `summary`: normalized indexability, crawl, canonical, mobile usability, and rich result signals
- `raw`: the original API response

Pass `--raw` to print only the original API response.

### `gsc:performance`

Calls the Search Console Search Analytics API and returns clicks, impressions, CTR, and average position grouped by page, query, country, device, or date. Use comma-separated dimensions for combinations such as `page,query`.

### `research:keywords`

Expands a seed topic with Google Suggest-compatible autocomplete data, clusters suggestions by rough search intent, and optionally checks SERP results through the configured search provider.

Output includes:

- Suggestion count
- Question, comparison, commercial, how-to, tool, and alternative clusters
- Top domains appearing in sampled SERPs
- Common SERP title and snippet terms

This does not provide paid-tool metrics such as search volume, keyword difficulty, CPC, or traffic potential.

### `analyze:competitors`

Fetches a target site and competitor sites, then compares publicly observable SEO signals.

Output includes:

- Robots and sitemap discovery
- Sitemap URL scale
- Duplicate, non-HTTPS, and invalid sitemap URL counts
- Sampled page audit issue counts
- Title, description, canonical, and H1 coverage
- Average sampled word count
- Common heading and title terms
- Target gaps versus competitors

This does not estimate competitor traffic, backlink authority, or paid search spend.

### `explore:content`

Runs a lightweight content exploration workflow from a search query. It collects search result URLs, inspects the pages, and summarizes content patterns.

Output includes:

- Ranking domains found in search results
- Page title, description, canonical, H1, H2, word count, and issue codes
- Common title and heading terms
- Pages missing descriptions or canonicals
- Thin-page candidates

This is a small on-demand alternative to Content Explorer. It depends on public search result HTML and may fail if the search provider blocks automated requests.

## GSC Integration

GSC API access requires Google OAuth credentials. The initial helper is in `tools/gsc-inspect.mjs`; see `docs/gsc-operations.md` before using it. URL inspection is also on-demand: pass the exact canonical URL to inspect rather than relying on a site registry.

## Local Rule

New GitHub-oriented site projects should be created under:

```text
/Users/murai/develop/<project-name>
```
