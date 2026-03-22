export async function searchSemanticScholar(query, limit = 10, yearFrom) {
    const fields = 'paperId,title,authors,year,abstract,citationCount,externalIds,openAccessPdf';
    let url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&fields=${fields}&limit=${limit}`;
    if (yearFrom)
        url += `&year=${yearFrom}-`;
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
        if (!response.ok)
            throw new Error(`Semantic Scholar API error: ${response.status}`);
        const data = await response.json();
        return (data.data || []).map(p => ({
            id: `ss:${p.paperId}`,
            source: 'semantic_scholar',
            title: p.title || '',
            authors: (p.authors || []).map(a => a.name),
            year: p.year || 0,
            abstract: p.abstract || '',
            citationCount: p.citationCount ?? undefined,
            doi: p.externalIds?.DOI,
            url: `https://www.semanticscholar.org/paper/${p.paperId}`,
            openAccessPdfUrl: p.openAccessPdf?.url,
        }));
    }
    catch (error) {
        console.error('Semantic Scholar search failed:', error instanceof Error ? error.message : error);
        return [];
    }
}
//# sourceMappingURL=semantic_scholar.js.map