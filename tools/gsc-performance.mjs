#!/usr/bin/env node
import { installGoogleCliErrorHandler } from './lib/google-auth.mjs';
import { getSearchConsoleSiteUrl, querySearchAnalytics } from './lib/search-console-api.mjs';

installGoogleCliErrorHandler();

const args = process.argv.slice(2);
const options = parseArgs(args);
const siteUrl = options.siteUrl || safeGetSiteUrl();

if (!siteUrl) {
  console.error('Usage: GSC_SITE_URL=https://example.com/ npm run gsc:performance -- [--site=sc-domain:example.com] [--days=90] [--dimension=page] [--limit=100] [--raw]');
  console.error('Auth: set GOOGLE_ACCESS_TOKEN for one-off runs, or GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN for reusable runs.');
  console.error('Note: site URL must exactly match a Search Console property. Domain properties use sc-domain:example.com.');
  process.exit(1);
}

const endDate = options.endDate || formatDate(new Date(Date.now() - 3 * 86400000));
const startDate = options.startDate || formatDate(new Date(`${endDate}T00:00:00Z`).getTime() - (options.days - 1) * 86400000);
const dimensions = options.dimension.split(',').map(value => value.trim()).filter(Boolean);
const result = await querySearchAnalytics(siteUrl, {
  startDate,
  endDate,
  dimensions,
  type: options.type,
  aggregationType: dimensions.includes('page') ? 'byPage' : 'auto',
  rowLimit: options.limit,
  dataState: options.dataState,
}, { throwOnError: false });
const body = result.body;
if (!result.ok) {
  console.error(JSON.stringify(body, null, 2));
  process.exit(1);
}

if (options.raw) {
  console.log(JSON.stringify(body, null, 2));
} else {
  const rows = (body.rows || []).map(row => ({
    keys: row.keys || [],
    clicks: row.clicks || 0,
    impressions: row.impressions || 0,
    ctr: row.ctr || 0,
    position: row.position || 0,
  }));

  console.log(JSON.stringify({
    siteUrl,
    startDate,
    endDate,
    dimensions,
    rowCount: rows.length,
    rows,
  }, null, 2));
}

function parseArgs(values) {
  const result = {
    days: 90,
    dimension: 'page',
    limit: 1000,
    startDate: '',
    endDate: '',
    raw: false,
    siteUrl: '',
    type: 'web',
    dataState: 'final',
  };

  for (const value of values) {
    if (value === '--raw') result.raw = true;
    else if (value.startsWith('--days=')) result.days = clampNumber(value.slice(7), 1, 480, result.days);
    else if (value.startsWith('--dimension=')) result.dimension = value.slice(12) || result.dimension;
    else if (value.startsWith('--limit=')) result.limit = clampNumber(value.slice(8), 1, 25000, result.limit);
    else if (value.startsWith('--start=')) result.startDate = value.slice(8);
    else if (value.startsWith('--end=')) result.endDate = value.slice(6);
    else if (value.startsWith('--site=')) result.siteUrl = value.slice(7);
    else if (value.startsWith('--type=')) result.type = value.slice(7) || result.type;
    else if (value.startsWith('--data-state=')) result.dataState = value.slice(13) || result.dataState;
  }

  return result;
}

function clampNumber(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function formatDate(value) {
  return new Date(value).toISOString().slice(0, 10);
}

function safeGetSiteUrl() {
  try {
    return getSearchConsoleSiteUrl();
  } catch {
    return '';
  }
}
