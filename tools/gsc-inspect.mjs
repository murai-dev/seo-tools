#!/usr/bin/env node
import { installGoogleCliErrorHandler } from './lib/google-auth.mjs';
import { getSearchConsoleSiteUrl, inspectSearchConsoleUrl } from './lib/search-console-api.mjs';

installGoogleCliErrorHandler();

const inspectionUrl = process.argv[2];
const rawOnly = process.argv.includes('--raw');
const languageCode = getArg('--language') || 'ja-JP';
const siteUrl = getArg('--site') || safeGetSiteUrl();

if (!siteUrl || !inspectionUrl) {
  console.error('Usage: GSC_SITE_URL=https://example.com/ npm run gsc:inspect -- https://example.com/page/ [--site=https://example.com/] [--language=ja-JP] [--raw]');
  console.error('Auth: set GOOGLE_ACCESS_TOKEN for one-off runs, or GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN for reusable runs.');
  console.error('Note: site URL must match the Search Console property, including trailing slash for URL-prefix properties. Domain properties use sc-domain:example.com.');
  process.exit(1);
}

const result = await inspectSearchConsoleUrl({ inspectionUrl, siteUrl, languageCode }, { throwOnError: false });
const body = result.body;
if (rawOnly) {
  console.log(JSON.stringify(body, null, 2));
} else {
  console.log(JSON.stringify({ summary: summarizeInspection(body), raw: body }, null, 2));
}
if (!result.ok) process.exitCode = 1;

function summarizeInspection(body) {
  const result = body.inspectionResult || {};
  const index = result.indexStatusResult || {};
  const mobile = result.mobileUsabilityResult || {};
  const rich = result.richResultsResult || {};
  const userCanonical = index.userCanonical || '';
  const googleCanonical = index.googleCanonical || '';

  return {
    inspectionUrl,
    siteUrl,
    verdict: index.verdict || '',
    coverageState: index.coverageState || '',
    indexingState: index.indexingState || '',
    robotsTxtState: index.robotsTxtState || '',
    pageFetchState: index.pageFetchState || '',
    lastCrawlTime: index.lastCrawlTime || '',
    userCanonical,
    googleCanonical,
    canonicalMatches:
      Boolean(userCanonical && googleCanonical) &&
      normalizeUrl(userCanonical) === normalizeUrl(googleCanonical),
    referringUrls: index.referringUrls || [],
    sitemap: index.sitemap || [],
    mobileUsabilityVerdict: mobile.verdict || '',
    richResultsVerdict: rich.verdict || '',
    issueCodes: classifyInspectionIssues(index, mobile, rich),
  };
}

function classifyInspectionIssues(index, mobile, rich) {
  const issues = [];
  const coverageState = String(index.coverageState || '').toLowerCase();
  const verdict = String(index.verdict || '').toLowerCase();
  const userCanonical = index.userCanonical || '';
  const googleCanonical = index.googleCanonical || '';

  if (verdict && verdict !== 'pass') issues.push(`index_verdict_${verdict}`);
  if (coverageState.includes('redirect')) issues.push('page_with_redirect');
  if (coverageState.includes('noindex')) issues.push('noindex');
  if (coverageState.includes('duplicate')) issues.push('duplicate');
  if (coverageState.includes('not indexed')) issues.push('not_indexed');
  if (String(index.robotsTxtState || '').toLowerCase() === 'blocked') issues.push('robots_blocked');
  if (String(index.pageFetchState || '').toLowerCase() !== 'successful') issues.push('fetch_not_successful');
  if (userCanonical && googleCanonical && normalizeUrl(userCanonical) !== normalizeUrl(googleCanonical)) {
    issues.push('canonical_mismatch');
  }
  if (mobile.verdict && String(mobile.verdict).toLowerCase() !== 'pass') issues.push('mobile_usability_issue');
  if (rich.verdict && String(rich.verdict).toLowerCase() !== 'pass') issues.push('rich_results_issue');

  return issues;
}

function normalizeUrl(value) {
  try {
    const url = new URL(value);
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return String(value || '').replace(/\/$/, '');
  }
}

function getArg(name) {
  return process.argv.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}

function safeGetSiteUrl() {
  try {
    return getSearchConsoleSiteUrl();
  } catch {
    return '';
  }
}
