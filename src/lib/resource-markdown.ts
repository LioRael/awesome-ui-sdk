import type { CatalogueEntry } from './catalogue.ts';
import { categories, supportedFrameworks } from './resources.ts';

export function markdownText(value: string) {
  return value.replace(/&/g, '&amp;').replace(/[<>]/g, (char) => char === '<' ? '&lt;' : '&gt;')
    .replace(/[\\`*_\[\]{}]/g, (char) => '\\' + char);
}

/** Details added by the catalogue UI are also available through Open as Markdown. */
export function appendResourceDetails(markdown: string, entry: CatalogueEntry): string {
  const category = categories.find(({ id }) => id === entry.category)!;
  const names = supportedFrameworks(entry).map(({ label }) => markdownText(label));
  const links = [{ label: 'Project website', url: entry.url }, ...entry.links];
  // The compiled body may already include the description or contain authored notes.
  const hasDescription = markdown.includes(entry.description);
  const titleEnd = markdown.indexOf('\n');
  const withSummary = hasDescription || titleEnd === -1
    ? markdown
    : [markdown.slice(0, titleEnd), markdownText(entry.description), markdown.slice(titleEnd + 1).trim()].filter(Boolean).join('\n\n');
  return [
    withSummary.trimEnd(),
    ...(names.length ? [`**Frameworks:** ${names.join(', ')}`] : []),
    '## Project links\n\n' + links.map(({ label, url }) => `- [${markdownText(label)}](${url})`).join('\n'),
    `## Related resources\n\n[Browse more ${markdownText(category.heading.toLowerCase())}](/resources?category=${category.id})`,
  ].join('\n\n') + '\n';
}
