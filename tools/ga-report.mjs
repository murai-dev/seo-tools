#!/usr/bin/env node
import { installGoogleCliErrorHandler } from './lib/google-auth.mjs';
import {
  buildRunReportRequest,
  getAnalyticsProperty,
  normalizeAnalyticsReport,
  runAnalyticsReport,
} from './lib/analytics-api.mjs';

installGoogleCliErrorHandler();

const options = parseArgs(process.argv.slice(2));
const property = options.property ? options.property : safeGetProperty();

if (!property) {
  console.error('Usage: GA4_PROPERTY=properties/123456789 npm run ga:report -- [--property=properties/123456789] [--days=28] [--dimension=date] [--metric=activeUsers,sessions] [--limit=1000] [--raw]');
  console.error('Auth: set GOOGLE_ACCESS_TOKEN for one-off runs, or GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN for reusable runs with analytics.readonly scope.');
  process.exit(1);
}

const request = buildRunReportRequest(options);
const result = await runAnalyticsReport(property, request, { throwOnError: false });
if (!result.ok) {
  console.error(JSON.stringify(result.body, null, 2));
  process.exit(1);
}

if (options.raw) {
  console.log(JSON.stringify(result.body, null, 2));
} else {
  console.log(JSON.stringify(normalizeAnalyticsReport(result.body, {
    property,
    dateRange: request.dateRanges[0],
  }), null, 2));
}

function parseArgs(values) {
  const result = {
    property: '',
    days: 28,
    startDate: '',
    endDate: '',
    dimension: 'date',
    metric: 'activeUsers,sessions,screenPageViews,engagedSessions,engagementRate,keyEvents',
    limit: 1000,
    offset: 0,
    raw: false,
  };

  for (const value of values) {
    if (value === '--raw') result.raw = true;
    else if (value.startsWith('--property=')) result.property = value.slice(11);
    else if (value.startsWith('--days=')) result.days = value.slice(7);
    else if (value.startsWith('--start=')) result.startDate = value.slice(8);
    else if (value.startsWith('--end=')) result.endDate = value.slice(6);
    else if (value.startsWith('--dimension=')) result.dimension = value.slice(12) || result.dimension;
    else if (value.startsWith('--dimensions=')) result.dimension = value.slice(13) || result.dimension;
    else if (value.startsWith('--metric=')) result.metric = value.slice(9) || result.metric;
    else if (value.startsWith('--metrics=')) result.metric = value.slice(10) || result.metric;
    else if (value.startsWith('--limit=')) result.limit = value.slice(8);
    else if (value.startsWith('--offset=')) result.offset = value.slice(9);
  }

  return result;
}

function safeGetProperty() {
  try {
    return getAnalyticsProperty();
  } catch {
    return '';
  }
}
