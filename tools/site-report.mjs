#!/usr/bin/env node
const baseUrl = (process.argv[2] || '').replace(/\/$/, '');
if (!baseUrl) {
  console.error('Usage: npm run report:site -- https://example.com');
  process.exit(1);
}

async function read(url) {
  const res = await fetch(url, { redirect: 'follow' });
  return { url, status: res.status, contentType: res.headers.get('content-type'), text: await res.text() };
}

const robots = await read(baseUrl + '/robots.txt').catch((error) => ({ error: error.message }));
const sitemapUrl = robots.text?.match(/^Sitemap:\s*(.+)$/im)?.[1]?.trim() || baseUrl + '/sitemap.xml';
const sitemap = await read(sitemapUrl).catch((error) => ({ url: sitemapUrl, error: error.message }));
const locs = sitemap.text ? [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]) : [];

console.log('# Site Report\n');
console.log(`Base URL: ${baseUrl}`);
console.log(`Generated: ${new Date().toISOString()}\n`);
console.log('## Robots\n');
console.log(`- Status: ${robots.status ?? 'error'}`);
console.log(`- Sitemap: ${sitemapUrl}\n`);
console.log('## Sitemap\n');
console.log(`- Status: ${sitemap.status ?? 'error'}`);
console.log(`- Content-Type: ${sitemap.contentType ?? 'unknown'}`);
console.log(`- URL count: ${locs.length}\n`);
console.log('## First URLs\n');
for (const loc of locs.slice(0, 10)) console.log(`- ${loc}`);
if (robots.error || sitemap.error) process.exitCode = 1;
