import type { Paper } from '../types.js';

export async function searchPubMed(query: string, limit: number = 10, yearFrom?: number): Promise<Paper[]> {
  const searchTerm = yearFrom ? `${query} AND ${yearFrom}:3000[pdat]` : query;

  // Step 1: Search for IDs
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(searchTerm)}&retmax=${limit}&retmode=json`;

  try {
    const searchResp = await fetch(searchUrl, {
      headers: { 'User-Agent': 'research-rabbit/0.1.0 (academic research tool)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!searchResp.ok) throw new Error(`PubMed search error: ${searchResp.status}`);

    const searchData = await searchResp.json() as { esearchresult: { idlist: string[] } };
    const ids = searchData.esearchresult?.idlist || [];
    if (ids.length === 0) return [];

    // Step 2: Fetch summaries
    const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`;
    const summaryResp = await fetch(summaryUrl, {
      headers: { 'User-Agent': 'research-rabbit/0.1.0 (academic research tool)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!summaryResp.ok) throw new Error(`PubMed summary error: ${summaryResp.status}`);

    const summaryData = await summaryResp.json() as {
      result: Record<string, {
        title: string;
        authors: Array<{ name: string }>;
        pubdate: string;
        elocationid: string;
        articleids: Array<{ idtype: string; value: string }>;
      }>
    };

    // Step 3: Fetch abstracts (efetch)
    const fetchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${ids.join(',')}&retmode=xml&rettype=abstract`;
    const fetchResp = await fetch(fetchUrl, {
      headers: { 'User-Agent': 'research-rabbit/0.1.0 (academic research tool)' },
      signal: AbortSignal.timeout(15000),
    });

    const abstractXml = fetchResp.ok ? await fetchResp.text() : '';

    // Parse abstracts from XML
    const abstracts: Record<string, string> = {};
    const articleMatches = [...abstractXml.matchAll(/<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/g)];
    for (const articleMatch of articleMatches) {
      const articleXml = articleMatch[1];
      const pmidMatch = articleXml.match(/<PMID[^>]*>(\d+)<\/PMID>/);
      const abstractMatch = articleXml.match(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/);
      if (pmidMatch && abstractMatch) {
        abstracts[pmidMatch[1]] = abstractMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      }
    }

    const papers: Paper[] = [];
    for (const id of ids) {
      const summary = summaryData.result?.[id];
      if (!summary || id === 'uids') continue;

      const doi = summary.articleids?.find(a => a.idtype === 'doi')?.value;
      const year = parseInt(summary.pubdate?.split(' ')[0] || '0') || 0;

      papers.push({
        id: `pubmed:${id}`,
        source: 'pubmed',
        title: summary.title || '',
        authors: (summary.authors || []).map(a => a.name),
        year,
        abstract: abstracts[id] || '',
        doi,
        url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
      });
    }

    return papers;
  } catch (error) {
    console.error('PubMed search failed:', error instanceof Error ? error.message : error);
    return [];
  }
}
