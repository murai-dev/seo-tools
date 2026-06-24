export function normalizeBaseUrl(input) {
  return String(input || '').replace(/\/$/, '');
}

export async function fetchText(url, options = {}) {
  const startedAt = Date.now();
  const res = await fetch(url, {
    redirect: options.redirect || 'follow',
    method: options.method || 'GET',
    headers: {
      'user-agent': 'seo-tools/0.1 (+https://github.com/murai-dev/seo-tools)',
      ...(options.headers || {}),
    },
  });
  const text = options.method === 'HEAD' ? '' : await res.text();
  return {
    url,
    finalUrl: res.url,
    status: res.status,
    ok: res.ok,
    redirected: res.redirected,
    contentType: res.headers.get('content-type'),
    durationMs: Date.now() - startedAt,
    text,
  };
}

export async function fetchJson(url, options = {}) {
  const response = await fetchText(url, options);
  return {
    ...response,
    json: JSON.parse(response.text),
  };
}

export function getSitemapUrlsFromRobots(text) {
  return [...String(text || '').matchAll(/^Sitemap:\s*(.+)$/gim)].map((match) => match[1].trim());
}

export function parseSitemapXml(xml) {
  const text = String(xml || '');
  const isIndex = /<sitemapindex[\s>]/i.test(text);
  const entries = [...text.matchAll(/<(url|sitemap)\b[\s\S]*?<\/\1>/gi)].map((match) => {
    const block = match[0];
    return {
      type: match[1].toLowerCase(),
      loc: extractTag(block, 'loc'),
      lastmod: extractTag(block, 'lastmod'),
      changefreq: extractTag(block, 'changefreq'),
      priority: extractTag(block, 'priority'),
      alternates: [...block.matchAll(/<xhtml:link\b[^>]*rel=["']alternate["'][^>]*>/gi)]
        .map((linkMatch) => ({
          hreflang: extractAttr(linkMatch[0], 'hreflang'),
          href: extractAttr(linkMatch[0], 'href'),
        }))
        .filter((alternate) => alternate.hreflang || alternate.href),
    };
  });
  return {
    type: isIndex ? 'sitemapindex' : 'urlset',
    entries,
    locs: entries.map((entry) => entry.loc).filter(Boolean),
  };
}

export async function loadSitemapTree(sitemapUrl, options = {}) {
  const root = await fetchText(sitemapUrl);
  const parsedRoot = parseSitemapXml(root.text);
  const sitemaps = [{ url: sitemapUrl, status: root.status, contentType: root.contentType, type: parsedRoot.type }];
  const entries = [];

  if (parsedRoot.type !== 'sitemapindex') {
    return { root, sitemaps, entries: parsedRoot.entries, locs: parsedRoot.locs };
  }

  const limit = options.limit || 50;
  for (const childUrl of parsedRoot.locs.slice(0, limit)) {
    try {
      const child = await fetchText(childUrl);
      const parsedChild = parseSitemapXml(child.text);
      sitemaps.push({ url: childUrl, status: child.status, contentType: child.contentType, type: parsedChild.type });
      entries.push(...parsedChild.entries.filter((entry) => entry.type === 'url'));
    } catch (error) {
      sitemaps.push({ url: childUrl, error: error.message, type: 'error' });
    }
  }

  return { root, sitemaps, entries, locs: entries.map((entry) => entry.loc).filter(Boolean) };
}

export function summarizeUrlList(urls) {
  const seen = new Set();
  const duplicates = [];
  const nonHttps = [];
  const invalid = [];

  for (const url of urls) {
    if (seen.has(url)) duplicates.push(url);
    seen.add(url);
    if (!url.startsWith('https://')) nonHttps.push(url);
    try {
      new URL(url);
    } catch {
      invalid.push(url);
    }
  }

  return {
    count: urls.length,
    duplicateCount: duplicates.length,
    duplicates: [...new Set(duplicates)],
    nonHttpsCount: nonHttps.length,
    nonHttps,
    invalidCount: invalid.length,
    invalid,
  };
}

export async function inspectPage(url, options = {}) {
  const response = await fetchText(url, { redirect: options.redirect || 'follow' });
  const html = response.text || '';
  const robotsMeta = getMetaContent(html, 'robots');
  const googlebotMeta = getMetaContent(html, 'googlebot');
  const canonical = resolveMaybeRelativeUrl(extractLinkHref(html, 'canonical'), response.finalUrl);

  return {
    url,
    finalUrl: response.finalUrl,
    status: response.status,
    ok: response.ok,
    redirected: response.redirected,
    contentType: response.contentType,
    durationMs: response.durationMs,
    title: cleanText(extractTag(html, 'title')),
    metaDescription: getMetaContent(html, 'description'),
    canonical,
    robotsMeta,
    googlebotMeta,
    h1: cleanText(extractTag(html, 'h1')),
    h2: extractTags(html, 'h2').slice(0, 12).map(cleanText).filter(Boolean),
    wordCount: countWords(stripHtml(html)),
    issueCodes: classifyPageIssues({
      url,
      finalUrl: response.finalUrl,
      status: response.status,
      contentType: response.contentType,
      title: cleanText(extractTag(html, 'title')),
      metaDescription: getMetaContent(html, 'description'),
      canonical,
      robotsMeta,
      googlebotMeta,
      h1: cleanText(extractTag(html, 'h1')),
      wordCount: countWords(stripHtml(html)),
    }),
  };
}

export function extractMetaSummary(html) {
  return {
    title: cleanText(extractTag(html, 'title')),
    metaDescription: getMetaContent(html, 'description'),
    canonical: extractLinkHref(html, 'canonical'),
    h1: cleanText(extractTag(html, 'h1')),
    h2: extractTags(html, 'h2').slice(0, 12).map(cleanText).filter(Boolean),
    wordCount: countWords(stripHtml(html)),
  };
}

function resolveMaybeRelativeUrl(value, baseUrl) {
  if (!value) return '';
  try {
    return new URL(value, baseUrl).toString();
  } catch {
    return value;
  }
}

export function classifyPageIssues(page) {
  const issues = [];
  const contentType = page.contentType || '';
  const robots = `${page.robotsMeta || ''},${page.googlebotMeta || ''}`.toLowerCase();

  if (page.status >= 300 && page.status < 400) issues.push('redirect');
  if (page.status >= 400) issues.push('http_error');
  if (!contentType.includes('text/html')) issues.push('non_html');
  if (!page.title) issues.push('missing_title');
  if (!page.metaDescription) issues.push('missing_meta_description');
  if (!page.h1) issues.push('missing_h1');
  if (!page.canonical) issues.push('missing_canonical');
  if (page.canonical && page.finalUrl && normalizeUrl(page.canonical) !== normalizeUrl(page.finalUrl)) {
    issues.push('canonical_mismatch');
  }
  if (robots.includes('noindex')) issues.push('noindex');
  if (page.wordCount > 0 && page.wordCount < 120) issues.push('thin_content');

  return issues;
}

export function groupIssueCounts(pages) {
  const counts = {};
  for (const page of pages) {
    for (const issueCode of page.issueCodes || []) {
      counts[issueCode] = (counts[issueCode] || 0) + 1;
    }
  }
  return counts;
}

export function extractTag(text, tagName) {
  const pattern = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  return decodeHtml(text.match(pattern)?.[1] || '');
}

export function extractTags(text, tagName) {
  const pattern = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  return [...String(text || '').matchAll(pattern)].map((match) => decodeHtml(match[1] || ''));
}

export function getHostname(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function tokenizeText(text) {
  const stopwords = new Set([
    'a',
    'an',
    'and',
    'are',
    'as',
    'at',
    'be',
    'by',
    'for',
    'from',
    'how',
    'in',
    'is',
    'it',
    'of',
    'on',
    'or',
    'that',
    'the',
    'this',
    'to',
    'with',
    'your',
    'you',
  ]);
  return String(text || '')
    .toLowerCase()
    .match(/[a-z0-9][a-z0-9-]{2,}|[\u3040-\u30ff\u3400-\u9fff]{2,}/g)
    ?.filter((token) => !stopwords.has(token)) || [];
}

export function topTerms(items, limit = 20) {
  const counts = new Map();
  for (const item of items) {
    for (const token of tokenizeText(item)) {
      counts.set(token, (counts.get(token) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term, count]) => ({ term, count }));
}

function extractAttr(text, attrName) {
  const pattern = new RegExp(`${attrName}=["']([^"']+)["']`, 'i');
  return decodeHtml(text.match(pattern)?.[1] || '');
}

function extractLinkHref(html, rel) {
  const links = [...String(html || '').matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]);
  const link = links.find((value) => {
    const relValue = extractAttr(value, 'rel').toLowerCase().split(/\s+/);
    return relValue.includes(rel);
  });
  return link ? extractAttr(link, 'href') : '';
}

function getMetaContent(html, name) {
  const metas = [...String(html || '').matchAll(/<meta\b[^>]*>/gi)].map((match) => match[0]);
  const meta = metas.find((value) => extractAttr(value, 'name').toLowerCase() === name.toLowerCase());
  return meta ? cleanText(extractAttr(meta, 'content')) : '';
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
}

function cleanText(text) {
  return decodeHtml(text).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function countWords(text) {
  const normalized = cleanText(text);
  if (!normalized) return 0;
  const latinWords = normalized.match(/[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)?/g) || [];
  const cjkChars = normalized.match(/[\u3040-\u30ff\u3400-\u9fff]/g) || [];
  return latinWords.length + cjkChars.length;
}

function decodeHtml(text) {
  return String(text || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, value) => String.fromCodePoint(Number.parseInt(value, 10)));
}

function normalizeUrl(value) {
  try {
    const url = new URL(value);
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return String(value || '').replace(/\/$/, '');
  }
}
