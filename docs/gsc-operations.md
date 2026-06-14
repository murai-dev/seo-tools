# Google Search Console Operations

## Operating Model

Use these tools only when the user asks for a check. Do not assume a scheduled monitoring workflow.

For normal use, pass URLs directly on the command line:

```bash
npm run report:site -- https://example.com
npm run check:sitemap -- https://example.com/sitemap.xml
GSC_ACCESS_TOKEN=... GSC_SITE_URL=https://example.com/ npm run gsc:inspect -- https://example.com/page/
```

Do not create or depend on `sites/registry.json` unless the user explicitly asks for batch monitoring across many sites.

## What Can Be Automated

- Submitted sitemap status.
- Search performance by page, query, country, and device.
- URL Inspection API checks for selected URLs.
- Classification of common indexation states.
- Markdown or CSV reports when requested.

## What Stays Manual

- Initial Search Console property verification.
- Indexing request button in the GSC interface.
- AdSense review submission.
- Google crawl and index decisions.

## Recommended On-Demand Inspection Set

When the user asks for an indexation check and does not provide a URL list, inspect a small set first:

- Home for the primary locale.
- Top 5 tool pages.
- About, privacy, contact, and ads pages.
- One page from each non-primary locale.

## URL Inspection Notes

Use canonical URLs such as `/ja/`, not redirecting URLs such as `/`. A redirecting root being excluded as `Page with redirect` is normal when it points users to the default language.

For multilingual sites, prefer:

- The primary locale home page.
- A few high-value primary locale pages.
- One or two non-primary locale pages.
- Trust pages such as about, privacy, contact, and ads pages when AdSense or policy review is involved.

Report redirecting entry URLs separately from canonical content URLs. A redirecting root can be healthy, while a redirect on a canonical locale URL usually needs investigation.

## Credentials

Short-term manual runs can use `GSC_ACCESS_TOKEN`. Long-term use should use an OAuth refresh token or a local credential store that is never committed.

Never commit `.env`, OAuth tokens, service account keys, browser cookies, or downloaded credential JSON files.
