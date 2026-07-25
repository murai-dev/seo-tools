import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
];
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const DEFAULT_REDIRECT_URI = 'http://127.0.0.1:53682/oauth2callback';
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function loadGoogleEnv(options = {}) {
  const paths = [
    options.envFile,
    process.env.SEO_TOOLS_ENV,
    process.env.INIT_CWD ? join(process.env.INIT_CWD, '.env') : '',
    join(process.cwd(), '.env'),
    join(repoRoot, '.env'),
  ].filter(Boolean);

  for (const filePath of paths) {
    loadEnvFile(filePath);
  }
}

export function getCallingProjectDir(options = {}) {
  if (options.projectDir) return resolve(options.projectDir);

  const initCwd = process.env.INIT_CWD ? resolve(process.env.INIT_CWD) : '';
  if (initCwd && initCwd !== repoRoot) return initCwd;

  const cwd = resolve(process.cwd());
  if (cwd !== repoRoot) return cwd;

  return '';
}

export function getProjectEnvValue(names, options = {}) {
  const envNames = names.filter(Boolean);
  for (const name of envNames) {
    if (process.env[name]) return process.env[name];
  }

  for (const filePath of getProjectEnvFiles(options)) {
    const values = readEnvFile(filePath);
    for (const name of envNames) {
      if (values[name]) return values[name];
    }
  }

  return '';
}

export async function getGoogleAccessToken(options = {}) {
  loadGoogleEnv(options);

  const clientId = firstEnv([options.clientIdEnv, 'GOOGLE_CLIENT_ID', 'GSC_CLIENT_ID']);
  const clientSecret = firstEnv([options.clientSecretEnv, 'GOOGLE_CLIENT_SECRET', 'GSC_CLIENT_SECRET']);
  const refreshToken = firstEnv([options.refreshTokenEnv, 'GOOGLE_REFRESH_TOKEN', 'GSC_REFRESH_TOKEN']);

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error([
      'Google API credentials are missing.',
      'Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN.',
      'Search Console migration also accepts the legacy GSC_CLIENT_ID, GSC_CLIENT_SECRET, and GSC_REFRESH_TOKEN variable names.',
    ].join(' '));
  }

  return refreshAccessToken({ clientId, clientSecret, refreshToken });
}

export async function refreshAccessToken({ clientId, clientSecret, refreshToken }) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  const payload = await readJsonResponse(res);
  if (!res.ok) {
    throw new Error(`Google OAuth token refresh failed (${res.status}): ${formatGoogleError(payload)}`);
  }
  if (!payload.access_token) {
    throw new Error('Google OAuth token refresh did not return an access_token.');
  }
  return payload.access_token;
}

export async function exchangeAuthorizationCode({
  clientId,
  clientSecret,
  code,
  redirectUri = DEFAULT_REDIRECT_URI,
}) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
  });

  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  const payload = await readJsonResponse(res);
  if (!res.ok) {
    throw new Error(`Google OAuth code exchange failed (${res.status}): ${formatGoogleError(payload)}`);
  }
  return payload;
}

export function buildGoogleOAuthUrl(options = {}) {
  loadGoogleEnv(options);
  const clientId = options.clientId || firstEnv(['GOOGLE_CLIENT_ID', 'GSC_CLIENT_ID']);
  if (!clientId) throw new Error('GOOGLE_CLIENT_ID is required to build an OAuth URL.');

  const url = new URL(AUTH_ENDPOINT);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', options.redirectUri || DEFAULT_REDIRECT_URI);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('scope', normalizeScopes(options.scopes || process.env.GOOGLE_OAUTH_SCOPES || DEFAULT_SCOPES).join(' '));
  if (options.state) url.searchParams.set('state', options.state);
  return url.toString();
}

export async function googleJsonRequest(url, options = {}) {
  const accessToken = await getGoogleAccessToken(options);
  const headers = {
    authorization: `Bearer ${accessToken}`,
    accept: 'application/json',
    ...(options.body ? { 'content-type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  }).catch((error) => {
    throw new Error(`Google API request failed before receiving a response: ${error.message}`);
  });
  const body = await readJsonResponse(res);
  return { res, body };
}

export function installGoogleCliErrorHandler() {
  const handle = (error) => {
    console.error(error?.message || String(error));
    process.exit(1);
  };
  process.on('uncaughtException', handle);
  process.on('unhandledRejection', handle);
}

export function normalizeScopes(value) {
  if (Array.isArray(value)) return value.flatMap((item) => normalizeScopes(item));
  return String(value || '')
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function formatGoogleError(payload) {
  if (!payload || typeof payload !== 'object') return String(payload || '');
  if (payload.error_description) return payload.error_description;
  if (payload.error?.message) return payload.error.message;
  if (payload.error) return typeof payload.error === 'string' ? payload.error : JSON.stringify(payload.error);
  return JSON.stringify(payload);
}

async function readJsonResponse(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function firstEnv(names) {
  for (const name of names.filter(Boolean)) {
    if (process.env[name]) return process.env[name];
  }
  return '';
}

function loadEnvFile(filePath) {
  for (const [name, value] of Object.entries(readEnvFile(filePath))) {
    if (process.env[name] === undefined) process.env[name] = value;
  }
}

function getProjectEnvFiles(options = {}) {
  const files = [];
  if (options.projectEnvFile) files.push(options.projectEnvFile);
  if (process.env.SEO_TOOLS_PROJECT_ENV) files.push(process.env.SEO_TOOLS_PROJECT_ENV);

  const projectDir = getCallingProjectDir(options);
  if (projectDir) files.push(join(projectDir, '.env'));
  else if (resolve(process.cwd()) === repoRoot) files.push(join(repoRoot, '.env'));

  return [...new Set(files.filter(Boolean).map((filePath) => resolve(filePath)))];
}

function readEnvFile(filePath) {
  let text = '';
  try {
    text = readFileSync(filePath, 'utf8');
  } catch {
    return {};
  }

  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match) values[match[1]] = unquoteEnvValue(match[2]);
  }
  return values;
}

function unquoteEnvValue(value) {
  const trimmed = String(value || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}
