import { formatGoogleError, getProjectEnvValue, googleJsonRequest } from './google-auth.mjs';

const WEBMASTERS_BASE = 'https://www.googleapis.com/webmasters/v3';
const INSPECTION_ENDPOINT = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';

export function getSearchConsoleSiteUrl(options = {}) {
  const siteUrl = options.siteUrl || getProjectEnvValue(['GSC_SITE_URL', 'SEARCH_CONSOLE_SITE_URL'], options);
  if (!siteUrl) {
    throw new Error('Project GSC_SITE_URL or SEARCH_CONSOLE_SITE_URL is required. Set it in the calling project .env, pass --site=..., or set SEO_TOOLS_PROJECT_ENV=/path/to/project/.env. Domain properties use sc-domain:example.com; URL-prefix properties include the trailing slash.');
  }
  return siteUrl;
}

export async function listSearchConsoleSites(options = {}) {
  return callSearchConsole(`${WEBMASTERS_BASE}/sites`, options);
}

export async function getSearchConsoleSite(siteUrl, options = {}) {
  return callSearchConsole(`${WEBMASTERS_BASE}/sites/${encodeURIComponent(siteUrl)}`, options);
}

export async function listSearchConsoleSitemaps(siteUrl, options = {}) {
  return callSearchConsole(`${WEBMASTERS_BASE}/sites/${encodeURIComponent(siteUrl)}/sitemaps`, options);
}

export async function getSearchConsoleSitemap(siteUrl, sitemapUrl, options = {}) {
  return callSearchConsole(`${WEBMASTERS_BASE}/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(sitemapUrl)}`, options);
}

export async function submitSearchConsoleSitemap(siteUrl, sitemapUrl, options = {}) {
  return callSearchConsole(`${WEBMASTERS_BASE}/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(sitemapUrl)}`, {
    ...options,
    method: 'PUT',
  });
}

export async function querySearchAnalytics(siteUrl, requestBody, options = {}) {
  return callSearchConsole(`${WEBMASTERS_BASE}/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`, {
    ...options,
    method: 'POST',
    body: requestBody,
  });
}

export async function inspectSearchConsoleUrl({ inspectionUrl, siteUrl, languageCode = 'ja-JP' }, options = {}) {
  return callSearchConsole(INSPECTION_ENDPOINT, {
    ...options,
    method: 'POST',
    body: { inspectionUrl, siteUrl, languageCode },
  });
}

export async function callSearchConsole(url, options = {}) {
  const { res, body } = await googleJsonRequest(url, options);
  if (!res.ok && options.throwOnError !== false) {
    throw new Error(`Search Console API request failed (${res.status}): ${formatGoogleError(body)}`);
  }
  return { status: res.status, ok: res.ok, body };
}
