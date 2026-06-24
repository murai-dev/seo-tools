#!/usr/bin/env node
const token = process.env.GSC_ACCESS_TOKEN;
const siteUrl = process.env.GSC_SITE_URL;
const inspectionUrl = process.argv[2];
const rawOnly = process.argv.includes('--raw');

if (!token || !siteUrl || !inspectionUrl) {
  console.error('Usage: GSC_ACCESS_TOKEN=... GSC_SITE_URL=https://example.com/ npm run gsc:inspect -- https://example.com/page/ [--raw]');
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
if (rawOnly) {
  console.log(JSON.stringify(body, null, 2));
} else {
  console.log(JSON.stringify({ summary: summarizeInspection(body), raw: body }, null, 2));
}
if (!res.ok) process.exitCode = 1;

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
