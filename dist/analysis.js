import Anthropic from '@anthropic-ai/sdk';
const client = new Anthropic();
function papersToText(papers) {
    return papers.map((p, i) => `[${i + 1}] "${p.title}" (${p.year}) by ${p.authors.slice(0, 3).join(', ')}${p.authors.length > 3 ? ' et al.' : ''}
ID: ${p.id}
Abstract: ${p.abstract.substring(0, 500)}${p.abstract.length > 500 ? '...' : ''}
Citations: ${p.citationCount ?? 'unknown'}`).join('\n\n');
}
export async function summarizePaper(paperId, title, abstract, topic) {
    if (abstract.trim().length < 50) {
        return {
            paperId,
            title,
            mainClaim: 'Abstract too short to summarize',
            methodology: 'Unknown',
            keyEvidence: [],
            limitations: [],
            relevanceToTopic: 'Could not assess relevance — abstract is too brief',
        };
    }
    const response = await client.messages.create({
        model: 'claude-opus-4-6',
        max_tokens: 1024,
        messages: [{
                role: 'user',
                content: `Analyze this academic paper abstract for a student researching: "${topic}"

Title: ${title}
Abstract: ${abstract}

Respond with ONLY a JSON object (no markdown, no explanation) in this exact format:
{
  "mainClaim": "the paper's central finding or argument in one sentence",
  "methodology": "the research method used (e.g., randomized controlled trial, meta-analysis, survey, etc.)",
  "keyEvidence": ["evidence point 1", "evidence point 2"],
  "limitations": ["limitation 1", "limitation 2"],
  "relevanceToTopic": "how this paper relates to the student's topic in 1-2 sentences"
}`,
            }],
    });
    const text = response.content.find(b => b.type === 'text')?.text ?? '';
    try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch)
            throw new Error('No JSON found');
        const parsed = JSON.parse(jsonMatch[0]);
        return { paperId, title, ...parsed };
    }
    catch {
        return {
            paperId,
            title,
            mainClaim: text.substring(0, 200),
            methodology: 'Could not parse',
            keyEvidence: [],
            limitations: [],
            relevanceToTopic: 'Analysis failed — see raw text',
        };
    }
}
export async function mapLiterature(papers, topic) {
    if (papers.length === 0) {
        return { consensus: [], debates: [], methodologicalTensions: [], temporalTrends: [] };
    }
    const papersText = papersToText(papers);
    const response = await client.messages.create({
        model: 'claude-opus-4-6',
        max_tokens: 2048,
        messages: [{
                role: 'user',
                content: `You are helping a student map the academic literature on: "${topic}"

Here are ${papers.length} papers from the literature:

${papersText}

Based ONLY on these papers (do not invent findings not present in the abstracts), identify:
1. Areas of CONSENSUS — what do most papers agree on?
2. Active DEBATES — where do papers disagree or conflict?
3. METHODOLOGICAL TENSIONS — conflicts between research approaches (e.g., experimental vs. observational)?
4. TEMPORAL TRENDS — how has thinking evolved over time?

Respond with ONLY a JSON object:
{
  "consensus": ["finding 1 with paper reference", "finding 2"],
  "debates": ["debate 1 with conflicting evidence", "debate 2"],
  "methodologicalTensions": ["tension 1", "tension 2"],
  "temporalTrends": ["trend 1", "trend 2"]
}

Be specific and cite paper numbers like [1], [2]. If insufficient data, say so briefly.`,
            }],
    });
    const text = response.content.find(b => b.type === 'text')?.text ?? '';
    try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch)
            throw new Error('No JSON found');
        return JSON.parse(jsonMatch[0]);
    }
    catch {
        return { consensus: [text], debates: [], methodologicalTensions: [], temporalTrends: [] };
    }
}
export async function findGaps(papers, topic) {
    if (papers.length === 0) {
        return { gaps: [], originalContributionAngles: [] };
    }
    const papersText = papersToText(papers);
    const response = await client.messages.create({
        model: 'claude-opus-4-6',
        max_tokens: 2048,
        messages: [{
                role: 'user',
                content: `You are helping a student find ORIGINAL RESEARCH ANGLES for a paper on: "${topic}"

Here are ${papers.length} papers from the literature:

${papersText}

Based on what these papers DO and DON'T cover, identify:
1. Genuine GAPS in the literature (populations unstudied, time periods missing, methods not tried, etc.)
2. Angles for ORIGINAL STUDENT CONTRIBUTION (what could a student add that isn't already covered?)

IMPORTANT: Mark speculative gaps with confidence "low". Only mark "high" confidence for gaps clearly evident from the abstracts.

Respond with ONLY a JSON object:
{
  "gaps": [
    {
      "description": "clear description of what's missing",
      "type": "population|temporal|methodological|geographic|theoretical|other",
      "confidence": "high|medium|low",
      "rationale": "why this is a gap based on the papers reviewed"
    }
  ],
  "originalContributionAngles": [
    "specific angle a student could take",
    "another angle"
  ]
}`,
            }],
    });
    const text = response.content.find(b => b.type === 'text')?.text ?? '';
    try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch)
            throw new Error('No JSON found');
        return JSON.parse(jsonMatch[0]);
    }
    catch {
        return { gaps: [{ description: text, type: 'other', confidence: 'low', rationale: 'Parse error' }], originalContributionAngles: [] };
    }
}
export async function buildArgument(topic, thesis, papers) {
    const papersText = papersToText(papers);
    const response = await client.messages.create({
        model: 'claude-opus-4-6',
        max_tokens: 3000,
        messages: [{
                role: 'user',
                content: `You are helping a student build a research argument for their paper.

Topic: "${topic}"
Student's Thesis: "${thesis}"

Available papers:
${papersText}

Create a structured argument scaffold using ONLY the papers provided. Do not invent citations.

Respond with ONLY a JSON object:
{
  "argumentScaffold": {
    "thesisStatement": "refined version of the student's thesis",
    "supportingArguments": [
      {
        "claim": "supporting argument 1",
        "evidence": ["specific evidence from paper X", "evidence from paper Y"],
        "paperIds": ["arxiv:...", "ss:..."]
      }
    ],
    "counterarguments": [
      {
        "claim": "likely counterargument",
        "rebuttal": "how to respond using the literature",
        "paperIds": ["paper id that supports rebuttal"]
      }
    ],
    "suggestedStructure": ["Introduction: ...", "Section 2: ...", "Conclusion: ..."]
  },
  "missingEvidence": [
    "type of evidence still needed that wasn't found in the provided papers"
  ]
}`,
            }],
    });
    const text = response.content.find(b => b.type === 'text')?.text ?? '';
    try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch)
            throw new Error('No JSON found');
        return JSON.parse(jsonMatch[0]);
    }
    catch {
        return {
            argumentScaffold: {
                thesisStatement: thesis,
                supportingArguments: [],
                counterarguments: [],
                suggestedStructure: ['Could not generate structure'],
            },
            missingEvidence: ['Analysis failed'],
        };
    }
}
//# sourceMappingURL=analysis.js.map