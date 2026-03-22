import type { Paper } from '../types.js';

interface OpenAlexWork {
  id: string;
  title: string | null;
  authorships: Array<{ author: { display_name: string } }>;
  publication_year: number | null;
  abstract_inverted_index: Record<string, number[]> | null;
  cited_by_count: number;
  doi: string | null;
  best_oa_location: { pdf_url: string | null } | null;
}

function reconstructAbstract(invertedIndex: Record<string, number[]> | null): string {
  if (!invertedIndex) return '';
  const words: [string, number][] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) words.push([word, pos]);
  }
  words.sort((a, b) => a[1] - b[1]);
  return words.map(w => w[0]).join(' ');
}

export async function searchOpenAlex(query: string, limit: number = 10, yearFrom?: number): Promise<Paper[]> {
  let url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${limit}&select=id,title,authorships,publication_year,abstract_inverted_index,cited_by_count,doi,best_oa_location`;
  if (yearFrom) url += `&filter=publication_year:>${yearFrom - 1}`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'research-rabbit/0.1.0 (academic research tool; mailto:research@example.com)',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) throw new Error(`OpenAlex API error: ${response.status}`);

    const data = await response.json() as { results: OpenAlexWork[] };

    return (data.results || []).map(w => {
      const openAlexId = w.id.replace('https://openalex.org/', '');
      return {
        id: `openalex:${openAlexId}`,
        source: 'openalex' as const,
        title: w.title || '',
        authors: (w.authorships || []).map(a => a.author.display_name),
        year: w.publication_year || 0,
        abstract: reconstructAbstract(w.abstract_inverted_index),
        citationCount: w.cited_by_count,
        doi: w.doi?.replace('https://doi.org/', ''),
        url: w.doi ? `https://doi.org/${w.doi.replace('https://doi.org/', '')}` : `https://openalex.org/${openAlexId}`,
        openAccessPdfUrl: w.best_oa_location?.pdf_url ?? undefined,
      };
    });
  } catch (error) {
    console.error('OpenAlex search failed:', error instanceof Error ? error.message : error);
    return [];
  }
}
