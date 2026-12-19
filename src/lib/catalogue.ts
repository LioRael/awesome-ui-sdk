import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { categories, frameworks, type Resource } from './resources.ts';

export type CatalogueEntry = Resource & { id: string };
const categoryOrder = ['official', ...categories.map(({ id }) => id).filter((id) => id !== 'official')];
const officialOrder = ['ui-sdk', 'sink', 'add-dark-mode', 'build-a-component', 'built-for-agents', 'ui-sdk-skill', 'llm-documentation-index'];
const titles = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const officialRank = (id: string) => {
  const i = officialOrder.indexOf(id);
  return i < 0 ? officialOrder.length : i;
};
function compareEntries(a: CatalogueEntry, b: CatalogueEntry) {
  return categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category)
    || (a.category === 'official' ? officialRank(a.id) - officialRank(b.id) : 0)
    || titles.compare(a.name, b.name)
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const label = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && !/[\r\n\[\]]/.test(value);
function secureUrl(value: unknown): value is string {
  if (typeof value !== 'string' || /[\s<>()[\]]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function readCatalogue(directory = join(process.cwd(), 'content/pages/resources')): CatalogueEntry[] {
  const entries = readdirSync(directory).filter((file) => file.endsWith('.md')).map((file) => {
    const raw = readFileSync(join(directory, file), 'utf8');
    const frontmatter = /^---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/.exec(raw);
    if (!frontmatter) throw new Error(`Missing frontmatter: ${file}`);
    const fields = parse(frontmatter[1]);
    const { id, title: name, description, website: url, category, frameworks: runtimes, links } = fields ?? {};
    if (typeof id !== 'string' || !idPattern.test(id) || file !== `${id}.md` ||
        !label(name) || typeof description !== 'string' || !description.trim() || /[\r\n]/.test(description) ||
        !secureUrl(url) || !categories.some((item) => item.id === category) ||
        !Array.isArray(runtimes) || new Set(runtimes).size !== runtimes.length ||
        !runtimes.every((value) => frameworks.some((item) => item.id === value)) ||
        !Array.isArray(links) || !links.every((link) => link && label(link.label) && secureUrl(link.url))) {
      throw new Error(`Invalid catalogue metadata: ${file}`);
    }
    return { id, name, description, url, category, frameworks: runtimes, links } as CatalogueEntry;
  });
  for (const key of ['id', 'url'] as const) {
    if (new Set(entries.map((entry) => entry[key])).size !== entries.length) {
      throw new Error(`Duplicate catalogue ${key}`);
    }
  }
  return entries.sort(compareEntries);
}

export function generateReadme(readme: string, entries: CatalogueEntry[]) {
  const begin = '<!-- catalogue:start -->';
  const end = '<!-- catalogue:end -->';
  const a = readme.indexOf(begin);
  const b = readme.indexOf(end);
  if (a < 0 || b < a || readme.lastIndexOf(begin) !== a || readme.lastIndexOf(end) !== b) {
    throw new Error('Expected exactly one marked README catalogue block');
  }
  const sections: string[] = [];
  for (const kind of new Set(entries.map((entry) => entry.category))) {
    const heading = categories.find(({ id }) => id === kind)!.heading;
    const rows = entries.filter(({ category }) => category === kind).map((entry) => {
      const links = entry.links.map(({ label, url }) => `[${label}](${url})`).join(' · ');
      const runtimes = entry.frameworks.length ? ` <!-- frameworks: ${entry.frameworks.join(' ')} -->` : '';
      return `- [${entry.name}](${entry.url}) - ${entry.description}${links ? ` ${links}.` : ''}${runtimes}`;
    });
    sections.push(`## ${heading}\n\n${rows.join('\n')}`);
  }
  return readme.slice(0, a + begin.length) + '\n\n' + sections.join('\n\n') + '\n\n' + readme.slice(b);
}

function markdownText(value: string) {
  return value.replace(/&/g, '&amp;').replace(/[<>]/g, (char) => char === '<' ? '&lt;' : '&gt;')
    .replace(/[\\`*_\[\]{}]/g, (char) => '\\' + char);
}

/** Publish the same one-file-per-resource catalogue as a native editorial index. */
export function generateRegistryIndex(entries: CatalogueEntry[]) {
  const sections = [...new Set(entries.map(({ category }) => category))].map((kind) => {
    const group = categories.find(({ id }) => id === kind)!;
    const rows = entries.filter(({ category }) => category === kind).map((entry) => {
      const names = frameworks.filter(({ id }) => entry.frameworks.includes(id)).map(({ label }) => label);
      const suffix = names.length ? ` · ${names.map(markdownText).join(' / ')}` : '';
      return `- [${markdownText(entry.name)}](/resources/${entry.id})${suffix}. ${markdownText(entry.description)}`;
    });
    return `## ${group.heading} [#${group.id}]\n\n${rows.join('\n')}`;
  });
  return [
    '---',
    'title: Resource registry',
    'description: Libraries, adapters, tools, documentation, and showcases built with UI SDK.',
    '---',
    '',
    `Browse all ${entries.length} resources. Open a project to see its website, source links, and supported frameworks.`,
    '',
    ...sections.flatMap((section) => [section, '']),
  ].join('\n');
}
