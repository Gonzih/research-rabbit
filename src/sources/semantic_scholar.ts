import type { Paper } from '../types.js';

interface SemanticScholarPaper {
  paperId: string;
  title: string;
  authors: Array<{ name: string }>;
  year: number | null;
  abstract: string | null;
  citationCount: number | null;
  externalIds: { DOI?: string } | null;
  openAccessPdf: { url: string } | null;
}

export async function searchSemanticScholar(query: string, limit: number = 10, yearFrom?: number): Promise<Paper[]> {
  const fields = 'paperId,title,authors,year,abstract,citationCount,externalIds,openAccessPdf';
  let url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&fields=${fields}&limit=${limit}`;
  if (yearFrom) url += `&year=${yearFrom}-`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'research-rabbit/0.1.0 (academic research tool)',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (response.status === 429) {
      console.error('Semantic Scholar rate limited');
      return [];
    }
    if (!response.ok) throw new Error(`Semantic Scholar API error: ${response.status}`);

    const data = await response.json() as { data: SemanticScholarPaper[] };

    return (data.data || []).map(p => ({
      id: `ss:${p.paperId}`,
      source: 'semantic_scholar' as const,
      title: p.title || '',
      authors: (p.authors || []).map(a => a.name),
      year: p.year || 0,
      abstract: p.abstract || '',
      citationCount: p.citationCount ?? undefined,
      doi: p.externalIds?.DOI,
      url: `https://www.semanticscholar.org/paper/${p.paperId}`,
      openAccessPdfUrl: p.openAccessPdf?.url,
    }));
  } catch (error) {
    console.error('Semantic Scholar search failed:', error instanceof Error ? error.message : error);
    return [];
  }
}
