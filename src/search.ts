import type { Paper, SearchSource } from './types.js';
import { searchArxiv } from './sources/arxiv.js';
import { searchSemanticScholar } from './sources/semantic_scholar.js';
import { searchOpenAlex } from './sources/openalex.js';
import { searchPubMed } from './sources/pubmed.js';

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 50);
}

function deduplicatePapers(papers: Paper[]): Paper[] {
  const seen = new Map<string, Paper>();

  for (const paper of papers) {
    const key = normalizeTitle(paper.title);
    if (!seen.has(key)) {
      seen.set(key, paper);
    } else {
      // Prefer paper with more data (citation count, abstract)
      const existing = seen.get(key)!;
      if ((paper.citationCount ?? 0) > (existing.citationCount ?? 0) ||
          (paper.abstract.length > existing.abstract.length)) {
        seen.set(key, { ...paper, id: existing.id }); // keep original id
      }
    }
  }

  return Array.from(seen.values());
}

function rankPapers(papers: Paper[]): Paper[] {
  return papers.sort((a, b) => {
    // Score: citation count (normalized) + recency bonus
    const currentYear = new Date().getFullYear();
    const scoreA = (a.citationCount ?? 0) * 0.001 + Math.max(0, a.year - (currentYear - 10));
    const scoreB = (b.citationCount ?? 0) * 0.001 + Math.max(0, b.year - (currentYear - 10));
    return scoreB - scoreA;
  });
}

export async function searchPapers(
  query: string,
  sources: SearchSource[] = ['arxiv', 'semantic_scholar', 'openalex', 'pubmed'],
  limit: number = 10,
  yearFrom?: number
): Promise<Paper[]> {
  const perSourceLimit = Math.ceil(limit * 1.5); // fetch extra to account for dedup

  const searchPromises: Promise<Paper[]>[] = [];

  if (sources.includes('arxiv')) {
    searchPromises.push(searchArxiv(query, perSourceLimit, yearFrom));
  }
  if (sources.includes('semantic_scholar')) {
    searchPromises.push(searchSemanticScholar(query, perSourceLimit, yearFrom));
  }
  if (sources.includes('openalex')) {
    searchPromises.push(searchOpenAlex(query, perSourceLimit, yearFrom));
  }
  if (sources.includes('pubmed')) {
    searchPromises.push(searchPubMed(query, perSourceLimit, yearFrom));
  }

  const results = await Promise.allSettled(searchPromises);
  const allPapers: Paper[] = [];

  for (const result of results) {
    if (result.status === 'fulfilled') {
      allPapers.push(...result.value);
    }
  }

  const deduplicated = deduplicatePapers(allPapers);
  const ranked = rankPapers(deduplicated);

  return ranked.slice(0, limit);
}
