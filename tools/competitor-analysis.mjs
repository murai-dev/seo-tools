#!/usr/bin/env node
import {
  fetchText,
  getSitemapUrlsFromRobots,
  groupIssueCounts,
  inspectPage,
  loadSitemapTree,
  normalizeBaseUrl,
  summarizeUrlList,
  topTerms,
} from './lib/http-seo.mjs';

const args = process.argv.slice(2);
const target = args[0];
const competitors = args.slice(1).filter((arg) => !arg.startsWith('--'));
const sampleSize = Number(getArg('--sample') || process.env.SEO_TOOLS_SAMPLE_SIZE || 10);

if (!target || competitors.length === 0) {
  console.error('Usage: npm run analyze:competitors -- https://example.com https://competitor.com [https://competitor2.com] [--sample=10]');
  process.exit(1);
}

const sites = await Promise.all([
  analyzeSite(target, 'target'),
  ...competitors.map((url) => analyzeSite(url, 'competitor')),
]);

const targetSite = sites[0];
const competitorSites = sites.slice(1);
const report = {
  generatedAt: new Date().toISOString(),
  sampleSize,
  sites,
  gaps: buildGapSummary(targetSite, competitorSites),
};

console.log(JSON.stringify(report, null, 2));
if (sites.some((site) => site.errors.length)) process.exitCode = 1;

async function analyzeSite(inputUrl, role) {
  const baseUrl = normalizeBaseUrl(inputUrl);
  const errors = [];
  const robots = await fetchText(`${baseUrl}/robots.txt`).catch((error) => {
    errors.push({ step: 'robots', error: error.message });
    return { text: '', status: 'error' };
  });
  const sitemapUrls = getSitemapUrlsFromRobots(robots.text);
  const sitemapUrl = sitemapUrls[0] || `${baseUrl}/sitemap.xml`;
  const sitemapTree = await loadSitemapTree(sitemapUrl).catch((error) => {
    errors.push({ step: 'sitemap', url: sitemapUrl, error: error.message });
    return { root: { url: sitemapUrl, error: error.message }, sitemaps: [], locs: [], entries: [] };
  });
  const urlSummary = summarizeUrlList(sitemapTree.locs);
  const urlsToInspect = [baseUrl, ...sitemapTree.locs.slice(0, sampleSize)].filter(Boolean);
  const pages = [];

  for (const url of dedupe(urlsToInspect)) {
    try {
      pages.push(await inspectPage(url));
    } catch (error) {
      pages.push({ url, error: error.message, issueCodes: ['fetch_error'] });
      errors.push({ step: 'page', url, error: error.message });
    }
  }

  return {
    role,
    baseUrl,
    robots: {
      status: robots.status,
      sitemapUrls,
    },
    sitemap: {
      selected: sitemapUrl,
      discoveredCount: sitemapTree.sitemaps.length,
      urlCount: urlSummary.count,
      duplicateCount: urlSummary.duplicateCount,
      nonHttpsCount: urlSummary.nonHttpsCount,
      invalidCount: urlSummary.invalidCount,
    },
    pageAudit: {
      sampledCount: pages.length,
      issueCounts: groupIssueCounts(pages),
      averageWordCount: average(pages.map((page) => page.wordCount || 0).filter(Boolean)),
      titleCoverage: coverage(pages, 'title'),
      descriptionCoverage: coverage(pages, 'metaDescription'),
      canonicalCoverage: coverage(pages, 'canonical'),
      h1Coverage: coverage(pages, 'h1'),
    },
    contentSignals: {
      topTerms: topTerms(pages.flatMap((page) => [page.title, page.metaDescription, page.h1, ...(page.h2 || [])]), 30),
      commonH2: topTerms(pages.flatMap((page) => page.h2 || []), 20),
    },
    sampledPages: pages,
    errors,
  };
}

function buildGapSummary(targetSite, competitorSites) {
  const competitorMaxUrlCount = Math.max(0, ...competitorSites.map((site) => site.sitemap.urlCount || 0));
  const competitorAvgWords = average(competitorSites.map((site) => site.pageAudit.averageWordCount || 0).filter(Boolean));
  const targetIssues = targetSite.pageAudit.issueCounts || {};
  const competitorTerms = new Set(competitorSites.flatMap((site) => site.contentSignals.topTerms.map((item) => item.term)));
  const targetTerms = new Set(targetSite.contentSignals.topTerms.map((item) => item.term));

  return {
    sitemapScaleGap:
      competitorMaxUrlCount > targetSite.sitemap.urlCount
        ? {
            targetUrlCount: targetSite.sitemap.urlCount,
            competitorMaxUrlCount,
            note: 'Competitors expose more sitemap URLs; check whether they cover more content clusters or utility pages.',
          }
        : null,
    contentDepthGap:
      competitorAvgWords > targetSite.pageAudit.averageWordCount
        ? {
            targetAverageWordCount: targetSite.pageAudit.averageWordCount,
            competitorAverageWordCount: competitorAvgWords,
            note: 'Competitor sampled pages have more text on average; review examples, FAQs, and explanatory sections.',
          }
        : null,
    targetIssueCounts: targetIssues,
    competitorOnlyTerms: [...competitorTerms].filter((term) => !targetTerms.has(term)).slice(0, 30),
  };
}

function coverage(pages, key) {
  if (!pages.length) return 0;
  return Number((pages.filter((page) => page[key]).length / pages.length).toFixed(2));
}

function average(values) {
  if (!values.length) return 0;
  return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1));
}

function dedupe(items) {
  return [...new Set(items)];
}

function getArg(name) {
  return process.argv.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}
