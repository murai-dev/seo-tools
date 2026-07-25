# Google Search Console Operations

## Operating Model

Use these tools only when the user asks for a check. Do not assume a scheduled monitoring workflow.

For normal use, pass URLs directly on the command line:

```bash
npm run report:site -- https://example.com
npm run check:sitemap -- https://example.com/sitemap.xml
GSC_SITE_URL=https://example.com/ npm run gsc:inspect -- https://example.com/page/
```

Do not create or depend on `sites/registry.json` unless the user explicitly asks for batch monitoring across many sites.

## What Can Be Automated

- Search Console property listing.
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

Use refresh-token based OAuth credentials. Do not use direct `GOOGLE_ACCESS_TOKEN` or `GSC_ACCESS_TOKEN` environment variables for normal CLI runs.

For reusable local credentials:

1. Create an OAuth client in Google Cloud for an app that has access to the Search Console API.
2. Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in an ignored `.env` file.
3. Run `npm run google:oauth -- url`.
4. Approve access with the Search Console account and copy the `code` value from the localhost redirect URL.
5. Run `npm run google:oauth -- exchange --code=...`.
6. Store the returned `refreshToken` as `GOOGLE_REFRESH_TOKEN`.

For Search Console-only use, the read-only scope is:

```text
https://www.googleapis.com/auth/webmasters.readonly
```

The shared OAuth helper now defaults to both Search Console and GA4 read-only scopes:

```text
https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly
```

Use the broader scope only for write actions such as sitemap submission:

```text
https://www.googleapis.com/auth/webmasters
```

From any site project, call the shared tools with `npm --prefix`:

```bash
npm --prefix /Users/murai/develop/seo-tools run gsc:sites
npm --prefix /Users/murai/develop/seo-tools run gsc:performance -- --site=sc-domain:example.com --days=28
```

## Project-Specific Properties

`GSC_SITE_URL` changes by site project. Do not rely on `/Users/murai/develop/seo-tools/.env` for this value when calling the shared tools from another repository.

Preferred options:

- Put `GSC_SITE_URL=https://example.com/` or `GSC_SITE_URL=sc-domain:example.com` in the calling project's ignored `.env`.
- Pass `--site=...` for one command.
- Set `SEO_TOOLS_PROJECT_ENV=/path/to/project/.env` when invoking from automation where `INIT_CWD` is not reliable.

Never commit `.env`, OAuth tokens, service account keys, browser cookies, or downloaded credential JSON files.
