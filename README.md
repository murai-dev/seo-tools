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
```

Generate a basic site report from robots.txt and sitemap.xml:

```bash
npm run report:site -- https://example.com
```

Inspect one URL with the Google Search Console URL Inspection API after credentials are available:

```bash
GSC_ACCESS_TOKEN=... GSC_SITE_URL=https://example.com/ npm run gsc:inspect -- https://example.com/page/
```

## GSC Integration

GSC API access requires Google OAuth credentials. The initial helper is in `tools/gsc-inspect.mjs`; see `docs/gsc-operations.md` before using it. URL inspection is also on-demand: pass the exact canonical URL to inspect rather than relying on a site registry.

## Local Rule

New GitHub-oriented site projects should be created under:

```text
/Users/murai/develop/<project-name>
```
