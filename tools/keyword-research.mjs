#!/usr/bin/env node
import { getHostname, topTerms } from './lib/http-seo.mjs';
import { getKeywordSuggestions, searchWeb } from './lib/search-providers.mjs';

const seed = process.argv[2];
const limit = Number(getArg('--limit') || 10);
const language = getArg('--language') || 'ja';
const country = getArg('--country') || 'jp';
const includeSerp = !process.argv.includes('--no-serp');

if (!seed) {
  console.error('Usage: npm run research:keywords -- "keyword" [--limit=10] [--language=ja] [--country=jp] [--no-serp]');
  process.exit(1);
}

const suggestionResult = await getKeywordSuggestions(seed, { language, country });
const suggestions = suggestionResult.suggestions;
const clusters = clusterSuggestions(seed, suggestions);
const serp = includeSerp ? await collectSerp(seed, suggestions.slice(0, Math.min(limit, 5))) : [];

const report = {
  seed,
  generatedAt: new Date().toISOString(),
  language,
  country,
  suggestionCount: suggestions.length,
  clusters,
  serpSummary: summarizeSerp(serp),
  serp,
  errors: suggestionResult.errors,
};

console.log(JSON.stringify(report, null, 2));
if (suggestionResult.errors.length && !suggestions.length) process.exitCode = 1;

function clusterSuggestions(seedKeyword, items) {
  const buckets = {
    questions: [],
    comparisons: [],
    commercial: [],
    howTo: [],
    tools: [],
    alternatives: [],
    other: [],
  };

  for (const item of items) {
    const lower = item.toLowerCase();
    if (/(とは|何|なぜ|いつ|どこ|who|what|why|when|where)/i.test(item)) buckets.questions.push(item);
    else if (/(比較|vs|違い|compare|comparison)/i.test(item)) buckets.comparisons.push(item);
    else if (/(料金|価格|費用|おすすめ|ランキング|best|price|pricing|review)/i.test(item)) buckets.commercial.push(item);
    else if (/(方法|やり方|使い方|how to|guide)/i.test(item)) buckets.howTo.push(item);
    else if (/(ツール|tool|checker|generator)/i.test(item)) buckets.tools.push(item);
    else if (/(代替|alternative|competitor)/i.test(item)) buckets.alternatives.push(item);
    else if (lower !== seedKeyword.toLowerCase()) buckets.other.push(item);
  }

  return Object.fromEntries(
    Object.entries(buckets).map(([name, values]) => [name, values.slice(0, 30)]),
  );
}

async function collectSerp(seedKeyword, queries) {
  const allQueries = [seedKeyword, ...queries].filter(Boolean);
  const results = [];
  for (const query of allQueries) {
    try {
      results.push(await searchWeb(query, { limit }));
    } catch (error) {
      results.push({ query, error: error.message, results: [] });
    }
  }
  return results;
}

function summarizeSerp(serpResults) {
  const hosts = new Map();
  const titles = [];
  const snippets = [];
  for (const serpResult of serpResults) {
    for (const result of serpResult.results || []) {
      const host = result.hostname || getHostname(result.url);
      if (host) hosts.set(host, (hosts.get(host) || 0) + 1);
      titles.push(result.title || '');
      snippets.push(result.snippet || '');
    }
  }

  return {
    topHosts: [...hosts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 20)
      .map(([hostname, count]) => ({ hostname, count })),
    commonTerms: topTerms([...titles, ...snippets], 30),
  };
}

function getArg(name) {
  return process.argv.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
}
