function formatAuthorsApa(authors) {
    if (authors.length === 0)
        return 'Unknown Author';
    if (authors.length === 1)
        return formatNameApa(authors[0]);
    if (authors.length <= 20)
        return authors.map(formatNameApa).join(', ');
    return authors.slice(0, 19).map(formatNameApa).join(', ') + ', ... ' + formatNameApa(authors[authors.length - 1]);
}
function formatNameApa(name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1)
        return parts[0];
    const last = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map(p => p[0] + '.').join(' ');
    return `${last}, ${initials}`;
}
function formatNameMla(name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1)
        return parts[0];
    const last = parts[parts.length - 1];
    const first = parts.slice(0, -1).join(' ');
    return `${last}, ${first}`;
}
export function formatCitation(paper, style) {
    const authors = paper.authors.length > 0 ? paper.authors : ['Unknown Author'];
    const year = paper.year > 0 ? paper.year.toString() : 'n.d.';
    const title = paper.title;
    const url = paper.doi ? `https://doi.org/${paper.doi}` : paper.url;
    const source = paper.source.replace('_', ' ').split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
    switch (style) {
        case 'apa': {
            const formattedAuthors = formatAuthorsApa(authors);
            return `${formattedAuthors} (${year}). ${title}. ${source}. ${url}`;
        }
        case 'mla': {
            const firstAuthor = formatNameMla(authors[0]);
            const otherAuthors = authors.length > 1
                ? (authors.length === 2 ? ` and ${authors[1]}` : ', et al.')
                : '';
            return `${firstAuthor}${otherAuthors}. "${title}." ${source}, ${year}. ${url}`;
        }
        case 'chicago': {
            const formattedAuthors = authors.length <= 3
                ? authors.join(', ')
                : authors.slice(0, 3).join(', ') + ', et al.';
            return `${formattedAuthors}. "${title}." ${source} (${year}). ${url}.`;
        }
    }
}
//# sourceMappingURL=citations.js.map