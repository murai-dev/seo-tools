#!/usr/bin/env node
import {
  fetchText,
  getSitemapUrlsFromRobots,
  groupIssueCounts,
  inspectPage,
  loadSitemapTree,
  normalizeBaseUrl,
  summarizeUrlList,
} from './lib/http-seo.mjs';

const baseUrl = normalizeBaseUrl(process.argv[2]);
const sampleSize = Number(process.env.SEO_TOOLS_SAMPLE_SIZE || process.argv.find((arg) => arg.startsWith('--sample='))?.split('=')[1] || 10);

if (!baseUrl) {
  console.error('Usage: npm run report:site -- https://example.com [--sample=10]');
  process.exit(1);
}

const robots = await fetchText(baseUrl + '/robots.txt').catch((error) => ({ url: baseUrl + '/robots.txt', error: error.message }));
const sitemapUrls = getSitemapUrlsFromRobots(robots.text);
const sitemapUrl = sitemapUrls[0] || baseUrl + '/sitemap.xml';
const sitemapTree = await loadSitemapTree(sitemapUrl).catch((error) => ({
  root: { url: sitemapUrl, error: error.message },
  sitemaps: [{ url: sitemapUrl, error: error.message, type: 'error' }],
  locs: [],
  entries: [],
}));
const rootSitemap = sitemapTree.root;
const urlSummary = summarizeUrlList(sitemapTree.locs);
const sampledPages = [];

for (const url of sitemapTree.locs.slice(0, sampleSize)) {
  try {
    sampledPages.push(await inspectPage(url));
  } catch (error) {
    sampledPages.push({ url, error: error.message, issueCodes: ['fetch_error'] });
  }
}

const issueCounts = groupIssueCounts(sampledPages);

console.log('# Site Report\n');
console.log(`Base URL: ${baseUrl}`);
console.log(`Generated: ${new Date().toISOString()}\n`);
console.log('## Robots\n');
console.log(`- Status: ${robots.status ?? 'error'}`);
console.log(`- Sitemap entries: ${sitemapUrls.length}`);
for (const url of sitemapUrls) console.log(`  - ${url}`);
if (!sitemapUrls.length) console.log(`- Fallback sitemap: ${sitemapUrl}`);
if (robots.error) console.log(`- Error: ${robots.error}`);
console.log('');
console.log('## Sitemap\n');
console.log(`- Status: ${rootSitemap.status ?? 'error'}`);
console.log(`- Content-Type: ${rootSitemap.contentType ?? 'unknown'}`);
console.log(`- Type: ${sitemapTree.sitemaps[0]?.type || 'unknown'}`);
console.log(`- Discovered sitemaps: ${sitemapTree.sitemaps.length}`);
console.log(`- URL count: ${urlSummary.count}`);
console.log(`- Duplicate URLs: ${urlSummary.duplicateCount}`);
console.log(`- Non-HTTPS URLs: ${urlSummary.nonHttpsCount}`);
console.log(`- Invalid URLs: ${urlSummary.invalidCount}`);
if (rootSitemap.error) console.log(`- Error: ${rootSitemap.error}`);
console.log('');
console.log('## Sampled Page Audit\n');
console.log(`- Sampled URLs: ${sampledPages.length}`);
console.log(`- Issue counts: ${Object.keys(issueCounts).length ? JSON.stringify(issueCounts) : 'none'}`);
console.log('');
if (sampledPages.length) {
  console.log('| URL | Status | Title | Description | Canonical | H1 | Issues |');
  console.log('| --- | ---: | --- | --- | --- | --- | --- |');
  for (const page of sampledPages) {
    console.log([
      page.url,
      page.status ?? 'error',
      yesNo(page.title),
      yesNo(page.metaDescription),
      page.canonical ? shortUrl(page.canonical) : 'missing',
      yesNo(page.h1),
      page.error || page.issueCodes?.join(', ') || 'none',
    ].map(escapeCell).join(' | ').replace(/^/, '| ').replace(/$/, ' |'));
  }
  console.log('');
}
console.log('## First URLs\n');
for (const loc of sitemapTree.locs.slice(0, 10)) console.log(`- ${loc}`);
if (robots.error || rootSitemap.error) process.exitCode = 1;

function yesNo(value) {
  return value ? 'yes' : 'missing';
}

function shortUrl(value) {
  return String(value || '').replace(baseUrl, '');
}

function escapeCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}
