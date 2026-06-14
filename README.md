# seo-tools

SEO operations hub for small multilingual utility sites.

This repository stores reusable SEO knowledge, checklists, reporting templates, and local tools. It is designed to stay separate from individual site repositories so one workflow can monitor many projects.

## What Goes Here

- SEO charts, decision trees, and operating notes
- Reusable TODO and audit templates
- CLI tools for sitemap, robots, canonical, and GSC checks
- Site registry files for projects under /Users/murai/develop/<project-name>

## Directory Layout

```text
docs/        SEO knowledge and operating playbooks
templates/   Copyable TODO, audit, and report templates
tools/       Local CLI tools
sites/       Site registry examples and local site configs
reports/     Generated reports, ignored by git except .gitkeep
```

## Quick Start

```bash
npm install
npm run check:sitemap -- https://handy-tools-hub.pages.dev/sitemap.xml
npm run report:site -- https://handy-tools-hub.pages.dev
```

## GSC Integration

GSC API access requires Google OAuth credentials. The initial helper is in `tools/gsc-inspect.mjs`; see `docs/gsc-operations.md` before using it.

## Local Rule

New GitHub-oriented site projects should be created under:

```text
/Users/murai/develop/<project-name>
```
