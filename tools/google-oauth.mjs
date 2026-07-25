#!/usr/bin/env node
import {
  buildGoogleOAuthUrl,
  exchangeAuthorizationCode,
  installGoogleCliErrorHandler,
  loadGoogleEnv,
  normalizeScopes,
} from './lib/google-auth.mjs';

installGoogleCliErrorHandler();
loadGoogleEnv();

const command = process.argv[2] || 'url';
const scopes = normalizeScopes(getArg('--scopes') || process.env.GOOGLE_OAUTH_SCOPES || 'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly');
const redirectUri = getArg('--redirect-uri') || 'http://127.0.0.1:53682/oauth2callback';

if (command === 'url') {
  console.log(buildGoogleOAuthUrl({ scopes, redirectUri }));
} else if (command === 'exchange') {
  const code = getArg('--code');
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.GSC_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.GSC_CLIENT_SECRET;
  if (!clientId || !clientSecret || !code) {
    console.error('Usage: GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... npm run google:oauth -- exchange --code=AUTH_CODE [--redirect-uri=http://127.0.0.1:53682/oauth2callback]');
    process.exit(1);
  }
  const token = await exchangeAuthorizationCode({ clientId, clientSecret, code, redirectUri });
  console.log(JSON.stringify({
    accessToken: token.access_token || '',
    refreshToken: token.refresh_token || '',
    expiresIn: token.expires_in || 0,
    scope: token.scope || scopes.join(' '),
    tokenType: token.token_type || '',
  }, null, 2));
} else {
  console.error('Usage: npm run google:oauth -- [url|exchange] [--scopes=...] [--code=...]');
  process.exit(1);
}

function getArg(name) {
  return process.argv.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}
