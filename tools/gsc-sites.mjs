#!/usr/bin/env node
import { installGoogleCliErrorHandler } from './lib/google-auth.mjs';
import { getSearchConsoleSite, listSearchConsoleSites } from './lib/search-console-api.mjs';

installGoogleCliErrorHandler();

const siteUrl = getArg('--site');
const raw = process.argv.includes('--raw');
const result = siteUrl ? await getSearchConsoleSite(siteUrl, { throwOnError: false }) : await listSearchConsoleSites({ throwOnError: false });

if (raw || siteUrl) {
  console.log(JSON.stringify(result.body, null, 2));
} else {
  const sites = (result.body.siteEntry || []).map((site) => ({
    siteUrl: site.siteUrl,
    permissionLevel: site.permissionLevel,
  }));
  console.log(JSON.stringify({ count: sites.length, sites }, null, 2));
}
if (!result.ok) process.exitCode = 1;

function getArg(name) {
  return process.argv.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}
