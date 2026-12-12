import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { categories, frameworks, type Resource } from './resources.ts';

export type CatalogueEntry = Resource & { id: string; order: number };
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
    const { id, title: name, description, website: url, category, frameworks: runtimes, links, order } = fields ?? {};
    if (typeof id !== 'string' || !idPattern.test(id) || file !== `${id}.md` ||
        !label(name) || typeof description !== 'string' || !description.trim() || /[\r\n]/.test(description) ||
        !secureUrl(url) || !categories.some((item) => item.id === category) ||
        !Array.isArray(runtimes) || new Set(runtimes).size !== runtimes.length ||
        !runtimes.every((value) => frameworks.some((item) => item.id === value)) ||
        !Array.isArray(links) || !links.every((link) => link && label(link.label) && secureUrl(link.url)) ||
        !Number.isSafeInteger(order) || order < 0) {
      throw new Error(`Invalid catalogue metadata: ${file}`);
    }
    return { id, name, description, url, category, frameworks: runtimes, links, order } as CatalogueEntry;
  });
  for (const key of ['id', 'url', 'order'] as const) {
    if (new Set(entries.map((entry) => entry[key])).size !== entries.length) {
      throw new Error(`Duplicate catalogue ${key}`);
    }
  }
  return entries.sort((a, b) => a.order - b.order);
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
