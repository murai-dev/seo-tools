#!/usr/bin/env node
import { groupIssueCounts, inspectPage, topTerms } from './lib/http-seo.mjs';
import { searchWeb } from './lib/search-providers.mjs';

const query = process.argv[2];
const limit = Number(getArg('--limit') || 10);
const inspectLimit = Number(getArg('--inspect') || limit);
const language = getArg('--language') || 'jp-ja';

if (!query) {
  console.error('Usage: npm run explore:content -- "query" [--limit=10] [--inspect=10] [--language=jp-ja]');
  process.exit(1);
}

const search = await searchWeb(query, { limit, language }).catch((error) => ({
  query,
  error: error.message,
  results: [],
}));

const pages = [];
for (const result of search.results.slice(0, inspectLimit)) {
  try {
    pages.push({ searchResult: result, page: await inspectPage(result.url) });
  } catch (error) {
    pages.push({ searchResult: result, page: { url: result.url, error: error.message, issueCodes: ['fetch_error'] } });
  }
}

const inspectedPages = pages.map((item) => item.page);
const report = {
  query,
  generatedAt: new Date().toISOString(),
  searchProvider: search.provider || 'duckduckgo',
  searchStatus: search.status || 'error',
  resultCount: search.results.length,
  inspectedCount: pages.length,
  summary: {
    domains: summarizeDomains(search.results),
    issueCounts: groupIssueCounts(inspectedPages),
    averageWordCount: average(inspectedPages.map((page) => page.wordCount || 0).filter(Boolean)),
    commonTitleTerms: topTerms(inspectedPages.map((page) => page.title || ''), 30),
    commonHeadingTerms: topTerms(inspectedPages.flatMap((page) => [page.h1, ...(page.h2 || [])]), 30),
  },
  opportunities: buildOpportunities(inspectedPages),
  results: pages,
  error: search.error,
};

console.log(JSON.stringify(report, null, 2));
if (search.error || pages.some((item) => item.page.error)) process.exitCode = 1;

function summarizeDomains(results) {
  const counts = new Map();
  for (const result of results) {
    if (!result.hostname) continue;
    counts.set(result.hostname, (counts.get(result.hostname) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([hostname, count]) => ({ hostname, count }));
}

function buildOpportunities(pages) {
  const allH2 = pages.flatMap((page) => page.h2 || []);
  return {
    pagesMissingDescription: pages.filter((page) => !page.metaDescription).map((page) => page.url),
    pagesWithoutCanonical: pages.filter((page) => !page.canonical).map((page) => page.url),
    thinPages: pages.filter((page) => page.wordCount > 0 && page.wordCount < 120).map((page) => page.url),
    repeatedHeadingTerms: topTerms(allH2, 20),
  };
}

function average(values) {
  if (!values.length) return 0;
  return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1));
}

function getArg(name) {
  return process.argv.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}
