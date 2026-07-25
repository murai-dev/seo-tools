#!/usr/bin/env node
import { installGoogleCliErrorHandler } from './lib/google-auth.mjs';
import { listAnalyticsAccountSummaries } from './lib/analytics-api.mjs';

installGoogleCliErrorHandler();

const raw = process.argv.includes('--raw');
const result = await listAnalyticsAccountSummaries({ throwOnError: false });

if (raw) {
  console.log(JSON.stringify(result.body, null, 2));
} else {
  const accounts = (result.body.accountSummaries || []).map((account) => ({
    account: account.account || '',
    displayName: account.displayName || '',
    propertyCount: (account.propertySummaries || []).length,
    properties: (account.propertySummaries || []).map((property) => ({
      property: property.property || '',
      displayName: property.displayName || '',
      propertyType: property.propertyType || '',
      parent: property.parent || '',
    })),
  }));
  console.log(JSON.stringify({
    accountCount: accounts.length,
    propertyCount: accounts.reduce((sum, account) => sum + account.propertyCount, 0),
    accounts,
  }, null, 2));
}
if (!result.ok) process.exitCode = 1;
