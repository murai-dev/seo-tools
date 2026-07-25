# Google Analytics Operations

## Operating Model

Use GA4 API tools only when the user asks for traffic, page performance, acquisition, engagement, conversions/key events, or Google Analytics data.

For normal use, pass the GA4 property directly:

```bash
npm run ga:properties
GA4_PROPERTY=properties/123456789 npm run ga:report -- --days=28 --dimension=date
GA4_PROPERTY=properties/123456789 npm run ga:pages -- --days=28 --limit=100
```

From another project:

```bash
npm --prefix /Users/murai/develop/seo-tools run ga:properties
npm --prefix /Users/murai/develop/seo-tools run ga:report -- --property=properties/123456789 --days=28 --dimension=sessionDefaultChannelGroup
npm --prefix /Users/murai/develop/seo-tools run ga:pages -- --property=properties/123456789 --days=28
```

## What Can Be Automated

- List accessible GA accounts and GA4 properties.
- Query GA4 Data API reports by date, channel, source/medium, landing page, or page path.
- Summarize page views, active users, sessions, engagement, and key events.
- Combine GA page data with GSC impressions/clicks manually in a report when requested.

## Useful Dimensions And Metrics

Common SEO dimensions:

- `date`
- `sessionDefaultChannelGroup`
- `sessionSourceMedium`
- `landingPagePlusQueryString`
- `pagePathPlusQueryString`
- `pageTitle`

Common metrics:

- `activeUsers`
- `sessions`
- `screenPageViews`
- `engagedSessions`
- `engagementRate`
- `averageSessionDuration`
- `keyEvents`
- `totalRevenue`

## Credentials

GA4 tools use the shared Google OAuth setup.

The required read-only scope is:

```text
https://www.googleapis.com/auth/analytics.readonly
```

If a previous refresh token was created only for Search Console, generate a new OAuth URL after setting both scopes:

```text
https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly
```

Never commit `.env`, OAuth tokens, service account keys, browser cookies, or downloaded credential JSON files.
