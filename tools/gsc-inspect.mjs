#!/usr/bin/env node
const token = process.env.GSC_ACCESS_TOKEN;
const siteUrl = process.env.GSC_SITE_URL;
const inspectionUrl = process.argv[2];

if (!token || !siteUrl || !inspectionUrl) {
  console.error('Usage: GSC_ACCESS_TOKEN=... GSC_SITE_URL=https://example.com/ npm run gsc:inspect -- https://example.com/page/');
  console.error('Note: GSC_SITE_URL must match the Search Console property, including trailing slash for URL-prefix properties.');
  process.exit(1);
}

const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
  method: 'POST',
  headers: {
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
  },
  body: JSON.stringify({ inspectionUrl, siteUrl, languageCode: 'ja-JP' }),
});

const body = await res.json().catch(async () => ({ raw: await res.text() }));
console.log(JSON.stringify(body, null, 2));
if (!res.ok) process.exitCode = 1;
