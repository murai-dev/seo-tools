#!/usr/bin/env node
const sitemapUrl = process.argv[2];
if (!sitemapUrl) {
  console.error('Usage: npm run check:sitemap -- https://example.com/sitemap.xml');
  process.exit(1);
}

const res = await fetch(sitemapUrl, { redirect: 'follow' });
const text = await res.text();
const locs = [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const duplicates = locs.filter((url, index) => locs.indexOf(url) !== index);
const nonHttps = locs.filter((url) => !url.startsWith('https://'));
const sampledRedirects = [];

for (const url of locs.slice(0, 20)) {
  try {
    const head = await fetch(url, { method: 'HEAD', redirect: 'manual' });
    if (head.status >= 300 && head.status < 400) {
      sampledRedirects.push({ url, status: head.status, location: head.headers.get('location') });
    }
  } catch (error) {
    sampledRedirects.push({ url, error: error.message });
  }
}

const report = {
  sitemapUrl,
  status: res.status,
  contentType: res.headers.get('content-type'),
  urlCount: locs.length,
  duplicateCount: duplicates.length,
  nonHttpsCount: nonHttps.length,
  sampledRedirects,
};

console.log(JSON.stringify(report, null, 2));

if (!res.ok || locs.length === 0 || duplicates.length > 0 || nonHttps.length > 0 || sampledRedirects.length > 0) {
  process.exitCode = 1;
}
