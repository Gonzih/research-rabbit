export interface Paper {
    id: string;
    source: 'arxiv' | 'semantic_scholar' | 'openalex' | 'pubmed' | 'crossref';
    title: string;
    authors: string[];
    year: number;
    abstract: string;
    citationCount?: number;
    doi?: string;
    url: string;
    openAccessPdfUrl?: string;
}
export interface PaperSummary {
    paperId: string;
    title: string;
    mainClaim: string;
    methodology: string;
    keyEvidence: string[];
    limitations: string[];
    relevanceToTopic: string;
}
export interface LiteratureMap {
    consensus: string[];
    debates: string[];
    methodologicalTensions: string[];
    temporalTrends: string[];
}
export interface Gap {
    description: string;
    type: 'population' | 'temporal' | 'methodological' | 'geographic' | 'theoretical' | 'other';
    confidence: 'high' | 'medium' | 'low';
    rationale: string;
}
export interface ArgumentScaffold {
    thesisStatement: string;
    supportingArguments: Array<{
        claim: string;
        evidence: string[];
        paperIds: string[];
    }>;
    counterarguments: Array<{
        claim: string;
        rebuttal: string;
        paperIds: string[];
    }>;
    suggestedStructure: string[];
}
export type CitationStyle = 'apa' | 'mla' | 'chicago';
export type SearchSource = 'arxiv' | 'semantic_scholar' | 'openalex' | 'pubmed';
export type SearchDepth = 'quick' | 'thorough';
//# sourceMappingURL=types.d.ts.map