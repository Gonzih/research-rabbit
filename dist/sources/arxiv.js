function parseArxivXml(xml) {
    const papers = [];
    // Extract entries using regex (avoid XML parser dependency)
    const entryMatches = xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g);
    for (const match of entryMatches) {
        const entry = match[1];
        const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
        const abstractMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/);
        const publishedMatch = entry.match(/<published>([\s\S]*?)<\/published>/);
        const idMatch = entry.match(/<id>([\s\S]*?)<\/id>/);
        const authorMatches = [...entry.matchAll(/<name>([\s\S]*?)<\/name>/g)];
        if (!titleMatch || !idMatch)
            continue;
        const arxivId = idMatch[1].trim().replace('http://arxiv.org/abs/', '');
        const year = publishedMatch ? parseInt(publishedMatch[1].substring(0, 4)) : 0;
        // Find PDF link
        const pdfLinkMatch = entry.match(/href="(https?:\/\/arxiv\.org\/pdf\/[^"]+)"/);
        papers.push({
            id: `arxiv:${arxivId}`,
            source: 'arxiv',
            title: titleMatch[1].trim().replace(/\s+/g, ' '),
            authors: authorMatches.map(m => m[1].trim()),
            year,
            abstract: abstractMatch ? abstractMatch[1].trim().replace(/\s+/g, ' ') : '',
            url: `https://arxiv.org/abs/${arxivId}`,
            openAccessPdfUrl: pdfLinkMatch ? pdfLinkMatch[1] : `https://arxiv.org/pdf/${arxivId}`,
        });
    }
    return papers;
}
export async function searchArxiv(query, limit = 10, yearFrom) {
    const searchQuery = yearFrom
        ? `${query} AND submittedDate:[${yearFrom}0101 TO 99991231]`
        : query;
    const url = `http://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(searchQuery)}&max_results=${limit}&sortBy=relevance`;
    try {
        const response = await fetch(url, {
            headers: { 'User-Agent': 'research-rabbit/0.1.0 (academic research tool)' },
            signal: AbortSignal.timeout(15000),
        });
        if (!response.ok)
            throw new Error(`ArXiv API error: ${response.status}`);
        const xml = await response.text();
        return parseArxivXml(xml);
    }
    catch (error) {
        console.error('ArXiv search failed:', error instanceof Error ? error.message : error);
        return [];
    }
}
//# sourceMappingURL=arxiv.js.map