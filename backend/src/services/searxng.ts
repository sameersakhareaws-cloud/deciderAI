import { getConfig } from '../config.js';
import { SearchResult } from '../types.js';

export async function searchSearXNG(query: string, maxResults = 5): Promise<SearchResult[]> {
  const config = getConfig();
  const searxngUrl = config.searxng.url;

  try {
    const body = new URLSearchParams({
      q: query,
      format: 'json',
      language: 'auto',
      safesearch: '0',
      categories: 'general',
    });

    const response = await fetch(`${searxngUrl}/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.error('[searxng] Search failed:', response.status, response.statusText);
      return [];
    }

    const data = await response.json();
    const results: SearchResult[] = (data.results || [])
      .slice(0, maxResults)
      .map((r: any) => ({
        title: r.title || '',
        url: r.url || '',
        content: r.content || r.snippet || '',
      }));

    console.log(`[searxng] Found ${results.length} results for: "${query}"`);
    return results;
  } catch (err) {
    console.error('[searxng] Search error:', err);
    return [];
  }
}

export async function searchForDecisionTopic(
  options: string[],
  domain: string
): Promise<SearchResult[]> {
  const queries = [
    `${options.join(' vs ')} ${domain} comparison differences`,
    `${options[0]} vs ${options[1]} ${domain} which is better`,
    `${options.join(' vs ')} pros cons ${domain}`,
  ];

  const allResults = await Promise.all(
    queries.map(q => searchSearXNG(q, 5))
  );

  const seen = new Set<string>();
  const merged: SearchResult[] = [];
  for (const results of allResults) {
    for (const r of results) {
      if (!seen.has(r.url)) {
        seen.add(r.url);
        merged.push(r);
      }
    }
  }

  return merged.slice(0, 10);
}
