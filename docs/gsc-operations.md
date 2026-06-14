# Google Search Console Operations

## What Can Be Automated

- Submitted sitemap status.
- Search performance by page, query, country, and device.
- URL Inspection API checks for selected URLs.
- Classification of common indexation states.
- Weekly Markdown or CSV reports.

## What Stays Manual

- Initial Search Console property verification.
- Indexing request button in the GSC interface.
- AdSense review submission.
- Google crawl and index decisions.

## Recommended Monitoring Set

Track a small set first:

- Home for the primary locale.
- Top 5 tool pages.
- About, privacy, contact, and ads pages.
- One page from each non-primary locale.

## URL Inspection Notes

Use canonical URLs such as `/ja/`, not redirecting URLs such as `/`. A redirecting root being excluded as `Page with redirect` is normal when it points users to the default language.

## Credentials

Short-term manual runs can use `GSC_ACCESS_TOKEN`. Long-term use should use an OAuth refresh token or a local credential store that is never committed.
