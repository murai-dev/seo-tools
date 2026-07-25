#!/usr/bin/env node
import { installGoogleCliErrorHandler } from './lib/google-auth.mjs';
import {
  getSearchConsoleSiteUrl,
  getSearchConsoleSitemap,
  listSearchConsoleSitemaps,
  submitSearchConsoleSitemap,
} from './lib/search-console-api.mjs';

installGoogleCliErrorHandler();

const siteUrl = getArg('--site') || safeGetSiteUrl();
const sitemapUrl = getArg('--sitemap');
const submitUrl = getArg('--submit');
const raw = process.argv.includes('--raw');

if (!siteUrl) {
  console.error('Usage: GSC_SITE_URL=https://example.com/ npm run gsc:sitemaps -- [--site=sc-domain:example.com] [--sitemap=https://example.com/sitemap.xml] [--submit=https://example.com/sitemap.xml] [--raw]');
  process.exit(1);
}

const result = submitUrl
  ? await submitSearchConsoleSitemap(siteUrl, submitUrl, { throwOnError: false })
  : sitemapUrl
    ? await getSearchConsoleSitemap(siteUrl, sitemapUrl, { throwOnError: false })
    : await listSearchConsoleSitemaps(siteUrl, { throwOnError: false });

if (raw || sitemapUrl || submitUrl) {
  console.log(JSON.stringify(result.body, null, 2));
} else {
  const sitemaps = (result.body.sitemap || []).map((sitemap) => ({
    path: sitemap.path,
    lastSubmitted: sitemap.lastSubmitted || '',
    isPending: Boolean(sitemap.isPending),
    isSitemapsIndex: Boolean(sitemap.isSitemapsIndex),
    lastDownloaded: sitemap.lastDownloaded || '',
    warnings: sitemap.warnings || '0',
    errors: sitemap.errors || '0',
    contents: sitemap.contents || [],
  }));
  console.log(JSON.stringify({ siteUrl, count: sitemaps.length, sitemaps }, null, 2));
}
if (!result.ok) process.exitCode = 1;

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
