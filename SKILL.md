# research-rabbit Skill Guide

A guide to using research-rabbit effectively as an AI-assisted research workflow.

## What This Skill Does

research-rabbit turns your AI assistant into a real academic research partner. It connects to live academic databases (ArXiv, Semantic Scholar, OpenAlex, PubMed) and uses Claude to intelligently analyze the literature — no hallucinated citations, no made-up papers.

## Core Workflow Patterns

### Pattern 1: Quick Topic Exploration

Use `search_and_summarize` with `depth: "quick"` when you want a fast overview of a topic. This runs all steps in sequence and returns papers, summaries, a literature map, and gap analysis in one shot.

```
search_and_summarize(query="CRISPR gene editing ethics", depth="quick")
```

### Pattern 2: Deep Literature Review

For a thorough literature review, chain the tools:

1. `search_papers` — retrieve papers from multiple sources
2. `summarize_paper` — summarize each paper individually (good for diving deep into specific papers)
3. `map_literature` — get the big picture of consensus and debates
4. `find_gaps` — identify where your contribution can live
5. `build_argument` — scaffold your thesis with real evidence
6. `format_citation` — generate properly formatted citations

### Pattern 3: Targeted Database Search

When you know which database is most relevant to your field:

- **STEM / Computer Science / Math**: use `sources: ["arxiv", "semantic_scholar"]`
- **Life Sciences / Medicine**: use `sources: ["pubmed", "openalex"]`
- **Social Sciences / Humanities**: use `sources: ["openalex", "semantic_scholar"]`
- **Everything**: omit `sources` to search all four simultaneously

### Pattern 4: Citation Management

After running `search_papers`, pass individual paper objects to `format_citation` with your preferred style. This guarantees citations are grounded in real metadata.

## Tips for Better Results

**Query construction**: Be specific. "social media mental health teenagers depression" will outperform "social media effects". Include key terms, populations, and outcomes you care about.

**Year filtering**: Use `yearFrom` to focus on recent literature (e.g., `yearFrom: 2020` for the last 5 years). Crucial for fast-moving fields.

**Limit tuning**: Start with `limit: 10` (default). Increase to 20-25 when you need broad coverage. Decrease to 5 for speed.

**Gap confidence**: When reading gap analysis output, prioritize `confidence: "high"` gaps — these are directly evidenced by the paper abstracts. Treat `confidence: "low"` gaps as hypotheses to investigate further.

**Iterative refinement**: Run `search_papers` with different query phrasings and merge the results before running `map_literature`. This gives a richer picture than a single search.

## Understanding the Output

### Paper object
Every paper returned includes:
- `id`: unique identifier with source prefix (`arxiv:`, `ss:`, `openalex:`, `pubmed:`)
- `source`: which database it came from
- `url`: always a real, verifiable URL
- `openAccessPdfUrl`: when available, a direct link to the full PDF

### Literature Map
- `consensus`: findings most papers agree on — your background facts
- `debates`: active disagreements — your opportunity to take a side
- `methodologicalTensions`: how different research methods produce different results — useful for methodology sections
- `temporalTrends`: how the field has evolved — useful for introductions

### Gap Analysis
- `gaps`: what the literature is missing, categorized by type (population, temporal, methodological, geographic, theoretical)
- `originalContributionAngles`: specific suggestions for where your work can add value

### Argument Scaffold
- `thesisStatement`: a refined version of your thesis
- `supportingArguments`: each argument linked to specific papers and evidence
- `counterarguments`: anticipated objections with paper-backed rebuttals
- `suggestedStructure`: a proposed outline for your paper
- `missingEvidence`: what you still need to find — your next search queries

## Responsible Use

- All sources are real papers from real APIs. Verify important claims by clicking the `url` links.
- Abstracts are sometimes incomplete or misleading. For important arguments, read the full paper.
- Gap analysis is Claude's interpretation of the literature, not ground truth. Use it as a starting point, not a conclusion.
- Citation formatting is best-effort. Always verify against official style guides for final submissions.
- PubMed and OpenAlex have usage policies. This tool respects their rate limits and terms of service.

## Field-Specific Guidance

### STEM / Engineering
- ArXiv has preprints that may not be peer-reviewed. Check publication status.
- Citation counts from Semantic Scholar are reliable for assessing paper impact.
- Use `yearFrom` aggressively — 2-3 years is often sufficient for fast-moving fields.

### Social Sciences
- OpenAlex covers more social science journals than ArXiv.
- Look for methodological debates (quantitative vs. qualitative) in the literature map.
- Geographic gaps are common — consider whether findings from one country generalize.

### Medicine / Life Sciences
- PubMed is the authoritative source — include it always.
- Abstract structure is often standardized (Background/Methods/Results/Conclusions) — the summarizer handles this well.
- Clinical trial papers will have strong methodology sections worth examining.

### Humanities
- Coverage is thinner than in STEM. Supplement with manual library searches.
- Use gap analysis for theoretical angles rather than empirical gaps.
- Chicago citation style is standard in most humanities disciplines.
