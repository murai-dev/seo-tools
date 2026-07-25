import { fetchJson, fetchText, getHostname } from './http-seo.mjs';

export async function getKeywordSuggestions(seed, options = {}) {
  const language = options.language || 'ja';
  const country = options.country || 'jp';
  const modifiers = options.modifiers || ['', 'とは', '方法', 'おすすめ', '比較', '無料', 'ツール', '使い方', '料金', '代替'];
  const suggestions = new Set();
  const errors = [];

  for (const modifier of modifiers) {
    const query = [seed, modifier].filter(Boolean).join(' ');
    const url = new URL('https://suggestqueries.google.com/complete/search');
    url.searchParams.set('client', 'firefox');
    url.searchParams.set('q', query);
    url.searchParams.set('hl', language);
    url.searchParams.set('gl', country);

    try {
      const response = await fetchJson(url.toString());
      for (const suggestion of response.json?.[1] || []) suggestions.add(String(suggestion));
    } catch (error) {
      errors.push({ query, error: error.message });
    }
  }

  return {
    seed,
    suggestions: [...suggestions],
    errors,
  };
}

export async function searchWeb(query, options = {}) {
  const provider = options.provider || process.env.SEO_TOOLS_SEARCH_PROVIDER || 'duckduckgo';
  if (provider !== 'duckduckgo') {
    throw new Error(`Unsupported search provider: ${provider}`);
  }
  return searchDuckDuckGo(query, options);
}

async function searchDuckDuckGo(query, options = {}) {
  const url = new URL('https://duckduckgo.com/html/');
  url.searchParams.set('q', query);
  if (options.language) url.searchParams.set('kl', options.language);

  const response = await fetchText(url.toString(), {
    headers: {
      accept: 'text/html,application/xhtml+xml',
    },
  });
  return {
    query,
    provider: 'duckduckgo',
    status: response.status,
    results: parseDuckDuckGoResults(response.text).slice(0, options.limit || 10),
  };
}

function parseDuckDuckGoResults(html) {
  const results = [];
  const resultBlocks = [...String(html || '').matchAll(/<div class="result results_links[\s\S]*?<\/div>\s*<\/div>/gi)];

  for (const blockMatch of resultBlocks) {
    const block = blockMatch[0];
    const linkMatch = block.match(/<a rel="nofollow" class="result__a" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!linkMatch) continue;
    const rawUrl = decodeHtml(linkMatch[1]);
    const url = unwrapDuckDuckGoUrl(rawUrl);
    const title = cleanHtml(linkMatch[2]);
    const snippet = cleanHtml(block.match(/<a class="result__snippet"[\s\S]*?>([\s\S]*?)<\/a>/i)?.[1] || '');
    results.push({
      title,
      url,
      hostname: getHostname(url),
      snippet,
    });
  }

  return dedupeResults(results);
}

function unwrapDuckDuckGoUrl(value) {
  try {
    const url = new URL(value, 'https://duckduckgo.com');
    const uddg = url.searchParams.get('uddg');
    return uddg ? decodeURIComponent(uddg) : url.toString();
  } catch {
    return value;
  }
}

function dedupeResults(results) {
  const seen = new Set();
  return results.filter((result) => {
    if (!result.url || seen.has(result.url)) return false;
    seen.add(result.url);
    return true;
  });
}

function cleanHtml(value) {
  return decodeHtml(String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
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
