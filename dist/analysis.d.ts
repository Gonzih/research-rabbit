import type { Paper, PaperSummary, LiteratureMap, Gap, ArgumentScaffold } from './types.js';
export declare function summarizePaper(paperId: string, title: string, abstract: string, topic: string): Promise<PaperSummary>;
export declare function mapLiterature(papers: Paper[], topic: string): Promise<LiteratureMap>;
export declare function findGaps(papers: Paper[], topic: string): Promise<{
    gaps: Gap[];
    originalContributionAngles: string[];
}>;
export declare function buildArgument(topic: string, thesis: string, papers: Paper[]): Promise<{
    argumentScaffold: ArgumentScaffold;
    missingEvidence: string[];
}>;
//# sourceMappingURL=analysis.d.ts.map