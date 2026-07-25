import { formatGoogleError, googleJsonRequest, loadGoogleEnv } from './google-auth.mjs';

const ANALYTICS_ADMIN_BASE = 'https://analyticsadmin.googleapis.com/v1alpha';
const ANALYTICS_DATA_BASE = 'https://analyticsdata.googleapis.com/v1beta';

export function getAnalyticsProperty(options = {}) {
  loadGoogleEnv(options);
  const property = options.property || process.env.GA4_PROPERTY || process.env.GA_PROPERTY || process.env.GOOGLE_ANALYTICS_PROPERTY;
  if (!property) {
    throw new Error('GA4_PROPERTY, GA_PROPERTY, or GOOGLE_ANALYTICS_PROPERTY is required. Use a numeric property ID or properties/PROPERTY_ID.');
  }
  return normalizeAnalyticsProperty(property);
}

export function normalizeAnalyticsProperty(value) {
  const property = String(value || '').trim();
  if (/^\d+$/.test(property)) return `properties/${property}`;
  if (/^properties\/\d+$/.test(property)) return property;
  throw new Error(`Invalid GA4 property value: ${value}. Use a numeric property ID or properties/PROPERTY_ID.`);
}

export async function listAnalyticsAccountSummaries(options = {}) {
  const pageSize = clampNumber(options.pageSize || 200, 1, 200, 200);
  const summaries = [];
  let pageToken = options.pageToken || '';

  do {
    const url = new URL(`${ANALYTICS_ADMIN_BASE}/accountSummaries`);
    url.searchParams.set('pageSize', String(pageSize));
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const result = await callAnalytics(url.toString(), options);
    if (!result.ok) return result;
    summaries.push(...(result.body.accountSummaries || []));
    pageToken = result.body.nextPageToken || '';
    if (options.pageToken) break;
  } while (pageToken);

  return {
    status: 200,
    ok: true,
    body: { accountSummaries: summaries },
  };
}

export async function runAnalyticsReport(property, requestBody, options = {}) {
  return callAnalytics(`${ANALYTICS_DATA_BASE}/${normalizeAnalyticsProperty(property)}:runReport`, {
    ...options,
    method: 'POST',
    body: requestBody,
  });
}

export async function callAnalytics(url, options = {}) {
  const { res, body } = await googleJsonRequest(url, options);
  if (!res.ok && options.throwOnError !== false) {
    throw new Error(`Google Analytics API request failed (${res.status}): ${formatGoogleError(body)}`);
  }
  return { status: res.status, ok: res.ok, body };
}

export function buildRunReportRequest(options = {}) {
  const dimensions = normalizeApiNames(options.dimensions || options.dimension || 'date');
  const metrics = normalizeApiNames(options.metrics || options.metric || 'activeUsers,sessions,screenPageViews,engagedSessions,engagementRate,keyEvents');
  const limit = clampNumber(options.limit || 1000, 1, 250000, 1000);
  const offset = clampNumber(options.offset || 0, 0, Number.MAX_SAFE_INTEGER, 0);
  const endDate = options.endDate || 'yesterday';
  const startDate = options.startDate || `${clampNumber(options.days || 28, 1, 3650, 28)}daysAgo`;

  return {
    dateRanges: [{ startDate, endDate }],
    dimensions: dimensions.map((name) => ({ name })),
    metrics: metrics.map((name) => ({ name })),
    limit,
    offset,
    ...(options.orderBys ? { orderBys: options.orderBys } : {}),
  };
}

export function normalizeAnalyticsReport(body, context = {}) {
  const dimensionHeaders = (body.dimensionHeaders || []).map((item) => item.name);
  const metricHeaders = (body.metricHeaders || []).map((item) => item.name);
  const rows = (body.rows || []).map((row) => ({
    dimensions: Object.fromEntries(dimensionHeaders.map((name, index) => [name, row.dimensionValues?.[index]?.value || ''])),
    metrics: Object.fromEntries(metricHeaders.map((name, index) => [name, parseMetricValue(row.metricValues?.[index]?.value || '0')])),
  }));

  return {
    property: context.property || '',
    dateRange: context.dateRange || {},
    dimensions: dimensionHeaders,
    metrics: metricHeaders,
    rowCount: body.rowCount || rows.length,
    rows,
  };
}

export function normalizeApiNames(value) {
  if (Array.isArray(value)) return value.flatMap((item) => normalizeApiNames(item));
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseMetricValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : value;
}

function clampNumber(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}
