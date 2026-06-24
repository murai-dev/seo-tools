#!/usr/bin/env node
import { inspectPage, loadSitemapTree, summarizeUrlList } from './lib/http-seo.mjs';

const sitemapUrl = process.argv[2];
const sampleSize = Number(process.env.SEO_TOOLS_SAMPLE_SIZE || process.argv.find((arg) => arg.startsWith('--sample='))?.split('=')[1] || 20);

if (!sitemapUrl) {
  console.error('Usage: npm run check:sitemap -- https://example.com/sitemap.xml [--sample=20]');
  process.exit(1);
}

const sitemapTree = await loadSitemapTree(sitemapUrl).catch((error) => ({
  root: { url: sitemapUrl, error: error.message, ok: false },
  sitemaps: [{ url: sitemapUrl, error: error.message, type: 'error' }],
  locs: [],
  entries: [],
}));
const urlSummary = summarizeUrlList(sitemapTree.locs);
const sampledPages = [];

for (const url of sitemapTree.locs.slice(0, sampleSize)) {
  try {
    sampledPages.push(await inspectPage(url));
  } catch (error) {
    sampledPages.push({ url, error: error.message, issueCodes: ['fetch_error'] });
  }
}

const report = {
  sitemapUrl,
  status: sitemapTree.root.status,
  contentType: sitemapTree.root.contentType,
  sitemapType: sitemapTree.sitemaps[0]?.type || 'unknown',
  discoveredSitemaps: sitemapTree.sitemaps,
  urlCount: urlSummary.count,
  duplicateCount: urlSummary.duplicateCount,
  duplicates: urlSummary.duplicates.slice(0, 20),
  nonHttpsCount: urlSummary.nonHttpsCount,
  nonHttps: urlSummary.nonHttps.slice(0, 20),
  invalidCount: urlSummary.invalidCount,
  invalid: urlSummary.invalid.slice(0, 20),
  sampledCount: sampledPages.length,
  sampledIssues: sampledPages.filter((page) => page.error || page.issueCodes?.length),
  sampledPages,
};

console.log(JSON.stringify(report, null, 2));

if (
  !sitemapTree.root.ok ||
  sitemapTree.locs.length === 0 ||
  urlSummary.duplicateCount > 0 ||
  urlSummary.nonHttpsCount > 0 ||
  urlSummary.invalidCount > 0 ||
  report.sampledIssues.length > 0
) {
  process.exitCode = 1;
}
