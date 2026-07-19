#!/usr/bin/env node

const token = process.env.GSC_ACCESS_TOKEN;
const siteUrl = process.env.GSC_SITE_URL;
const args = process.argv.slice(2);
const options = parseArgs(args);

if (!token || !siteUrl) {
  console.error('Usage: GSC_ACCESS_TOKEN=... GSC_SITE_URL=https://example.com/ npm run gsc:performance -- [--days=90] [--dimension=page] [--limit=100] [--raw]');
  console.error('Note: GSC_SITE_URL must exactly match a Search Console property. Domain properties use sc-domain:example.com.');
  process.exit(1);
}

const endDate = options.endDate || formatDate(new Date(Date.now() - 3 * 86400000));
const startDate = options.startDate || formatDate(new Date(`${endDate}T00:00:00Z`).getTime() - (options.days - 1) * 86400000);
const dimensions = options.dimension.split(',').map(value => value.trim()).filter(Boolean);
const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;

const res = await fetch(endpoint, {
  method: 'POST',
  headers: {
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    startDate,
    endDate,
    dimensions,
    type: 'web',
    aggregationType: dimensions.includes('page') ? 'byPage' : 'auto',
    rowLimit: options.limit,
    dataState: 'final',
  }),
});

const body = await res.json().catch(async () => ({ raw: await res.text() }));
if (!res.ok) {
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
  };

  for (const value of values) {
    if (value === '--raw') result.raw = true;
    else if (value.startsWith('--days=')) result.days = clampNumber(value.slice(7), 1, 480, result.days);
    else if (value.startsWith('--dimension=')) result.dimension = value.slice(12) || result.dimension;
    else if (value.startsWith('--limit=')) result.limit = clampNumber(value.slice(8), 1, 25000, result.limit);
    else if (value.startsWith('--start=')) result.startDate = value.slice(8);
    else if (value.startsWith('--end=')) result.endDate = value.slice(6);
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
