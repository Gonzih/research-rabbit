#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { searchPapers } from './search.js';
import { summarizePaper, mapLiterature, findGaps, buildArgument } from './analysis.js';
import { formatCitation } from './citations.js';
const server = new McpServer({
    name: 'research-rabbit',
    version: '0.1.0',
});
// ─── Tool: search_papers ─────────────────────────────────────────────────────
server.tool('search_papers', 'Search academic databases (ArXiv, Semantic Scholar, OpenAlex, PubMed) for real papers. Returns verified paper metadata — no hallucinated citations.', {
    query: z.string().describe('Search query (e.g., "mental health effects social media teenagers")'),
    sources: z.array(z.enum(['arxiv', 'semantic_scholar', 'openalex', 'pubmed'])).optional().describe('Which databases to search (default: all)'),
    limit: z.number().min(1).max(25).optional().default(10).describe('Number of papers to return (default: 10, max: 25)'),
    yearFrom: z.number().optional().describe('Earliest publication year to include'),
}, async ({ query, sources, limit, yearFrom }) => {
    const papers = await searchPapers(query, sources ?? ['arxiv', 'semantic_scholar', 'openalex', 'pubmed'], limit ?? 10, yearFrom);
    return {
        content: [{
                type: 'text',
                text: JSON.stringify({
                    count: papers.length,
                    query,
                    sources: sources ?? ['arxiv', 'semantic_scholar', 'openalex', 'pubmed'],
                    papers,
                }, null, 2),
            }],
    };
});
// ─── Tool: summarize_paper ───────────────────────────────────────────────────
server.tool('summarize_paper', 'Generate a structured summary of an academic paper from its abstract. Extracts main claim, methodology, key evidence, limitations, and topic relevance.', {
    paperId: z.string().describe('Paper ID (from search_papers results)'),
    title: z.string().describe('Paper title'),
    abstract: z.string().describe('Paper abstract text'),
    topic: z.string().describe('The research topic the student is working on'),
}, async ({ paperId, title, abstract, topic }) => {
    const summary = await summarizePaper(paperId, title, abstract, topic);
    return {
        content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }],
    };
});
// ─── Tool: map_literature ────────────────────────────────────────────────────
server.tool('map_literature', 'Analyze a set of papers to map the state of the literature: consensus, active debates, methodological tensions, and temporal trends.', {
    papers: z.array(z.object({
        id: z.string(),
        source: z.enum(['arxiv', 'semantic_scholar', 'openalex', 'pubmed', 'crossref']),
        title: z.string(),
        authors: z.array(z.string()),
        year: z.number(),
        abstract: z.string(),
        citationCount: z.number().optional(),
        doi: z.string().optional(),
        url: z.string(),
        openAccessPdfUrl: z.string().optional(),
    })).min(2).max(20).describe('Array of Paper objects (from search_papers)'),
    topic: z.string().describe('The research topic'),
}, async ({ papers, topic }) => {
    const map = await mapLiterature(papers, topic);
    return {
        content: [{ type: 'text', text: JSON.stringify(map, null, 2) }],
    };
});
// ─── Tool: find_gaps ─────────────────────────────────────────────────────────
server.tool('find_gaps', 'Identify research gaps and original contribution angles from a set of papers. This is the KEY tool for helping students find where their work can be novel.', {
    papers: z.array(z.object({
        id: z.string(),
        source: z.enum(['arxiv', 'semantic_scholar', 'openalex', 'pubmed', 'crossref']),
        title: z.string(),
        authors: z.array(z.string()),
        year: z.number(),
        abstract: z.string(),
        citationCount: z.number().optional(),
        doi: z.string().optional(),
        url: z.string(),
        openAccessPdfUrl: z.string().optional(),
    })).min(2).max(20).describe('Array of Paper objects'),
    topic: z.string().describe('The research topic'),
}, async ({ papers, topic }) => {
    const gaps = await findGaps(papers, topic);
    return {
        content: [{ type: 'text', text: JSON.stringify(gaps, null, 2) }],
    };
});
// ─── Tool: build_argument ────────────────────────────────────────────────────
server.tool('build_argument', 'Build a structured argument scaffold for a research paper, with evidence assignments from real papers. Identifies missing evidence the student still needs to find.', {
    topic: z.string().describe('The research topic'),
    thesis: z.string().describe("The student's thesis statement or argument"),
    papers: z.array(z.object({
        id: z.string(),
        source: z.enum(['arxiv', 'semantic_scholar', 'openalex', 'pubmed', 'crossref']),
        title: z.string(),
        authors: z.array(z.string()),
        year: z.number(),
        abstract: z.string(),
        citationCount: z.number().optional(),
        doi: z.string().optional(),
        url: z.string(),
        openAccessPdfUrl: z.string().optional(),
    })).min(1).describe('Available papers to draw from'),
}, async ({ topic, thesis, papers }) => {
    const result = await buildArgument(topic, thesis, papers);
    return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
});
// ─── Tool: format_citation ───────────────────────────────────────────────────
server.tool('format_citation', 'Format a paper citation in APA, MLA, or Chicago style. Only formats papers from real API results — never hallucinated.', {
    paper: z.object({
        id: z.string(),
        source: z.enum(['arxiv', 'semantic_scholar', 'openalex', 'pubmed', 'crossref']),
        title: z.string(),
        authors: z.array(z.string()),
        year: z.number(),
        abstract: z.string(),
        citationCount: z.number().optional(),
        doi: z.string().optional(),
        url: z.string(),
        openAccessPdfUrl: z.string().optional(),
    }).describe('Paper object from search_papers results'),
    style: z.enum(['apa', 'mla', 'chicago']).describe('Citation style'),
}, async ({ paper, style }) => {
    const citation = formatCitation(paper, style);
    return {
        content: [{ type: 'text', text: citation }],
    };
});
// ─── Tool: search_and_summarize ──────────────────────────────────────────────
server.tool('search_and_summarize', 'All-in-one research assistant: searches all databases, summarizes top papers, maps the literature, and finds research gaps. The fastest way to go deep on a topic.', {
    query: z.string().describe('Research topic or question'),
    depth: z.enum(['quick', 'thorough']).optional().default('quick').describe('"quick" returns top 5 papers with fast analysis; "thorough" returns top 10 with full gap analysis'),
}, async ({ query, depth }) => {
    const limit = depth === 'thorough' ? 10 : 5;
    // Search all sources
    const papers = await searchPapers(query, ['arxiv', 'semantic_scholar', 'openalex', 'pubmed'], limit);
    if (papers.length === 0) {
        return {
            content: [{
                    type: 'text',
                    text: JSON.stringify({
                        query,
                        papers: [],
                        message: 'No papers found. Try different keywords or check your internet connection.',
                    }, null, 2),
                }],
        };
    }
    // Summarize all papers (in parallel, with a limit)
    const papersWithAbstracts = papers.filter(p => p.abstract.length > 50);
    const summaries = await Promise.all(papersWithAbstracts.slice(0, depth === 'thorough' ? 8 : 5).map(p => summarizePaper(p.id, p.title, p.abstract, query).catch(e => ({
        paperId: p.id,
        title: p.title,
        mainClaim: `Summarization failed: ${e instanceof Error ? e.message : String(e)}`,
        methodology: 'Unknown',
        keyEvidence: [],
        limitations: [],
        relevanceToTopic: 'Could not assess',
    }))));
    // Map literature
    const literatureMap = papers.length >= 2
        ? await mapLiterature(papers, query).catch(() => ({ consensus: [], debates: [], methodologicalTensions: [], temporalTrends: [] }))
        : { consensus: [], debates: [], methodologicalTensions: [], temporalTrends: [] };
    // Find gaps (thorough mode only or if enough papers)
    const gaps = (depth === 'thorough' || papers.length >= 5)
        ? await findGaps(papers, query).catch(() => ({ gaps: [], originalContributionAngles: [] }))
        : { gaps: [], originalContributionAngles: [] };
    return {
        content: [{
                type: 'text',
                text: JSON.stringify({
                    query,
                    depth,
                    paperCount: papers.length,
                    papers,
                    summaries,
                    literatureMap,
                    gaps,
                }, null, 2),
            }],
    };
});
// ─── Start server ─────────────────────────────────────────────────────────────
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('Research Rabbit MCP server running on stdio');
//# sourceMappingURL=index.js.map