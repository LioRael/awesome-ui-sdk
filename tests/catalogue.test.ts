import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, test } from 'vitest';
import { generateReadme, generateRegistryIndex, readCatalogue } from '../src/lib/catalogue';
import { appendResourceDetails } from '../src/lib/resource-markdown';
import { parseResources } from '../src/lib/resources';

test('frontmatter drives the catalogue and the bounded README listing without dropping links', () => {
  const readme = readFileSync('README.md', 'utf8');
  const catalogue = readCatalogue();
  const listing = generateReadme(readme, catalogue);
  expect(generateReadme(listing, catalogue)).toBe(listing);
  expect(parseResources(listing)).toEqual(catalogue.map(({ id, ...entry }) => entry));

  const scratch = mkdtempSync(join(tmpdir(), 'awesome-catalogue-'));
  try {
    cpSync('content/pages/resources', scratch, { recursive: true });
    const file = join(scratch, 'clickwheel.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('title: Clickwheel', 'title: Clickwheel Pilot'));
    const renamed = readCatalogue(scratch);
    const entry = renamed.find(({ id }) => id === 'clickwheel')!;
    expect(entry.name).toBe('Clickwheel Pilot');
    expect(generateRegistryIndex(renamed)).toContain('[Clickwheel Pilot](/resources/clickwheel)');
    expect(generateReadme(readme, renamed)).toContain('[Clickwheel Pilot](');
    writeFileSync(join(scratch, 'alpha-no-order.md'), [
      '---', 'id: alpha-no-order', 'title: AAA Example', 'website: https://example.com/aaa',
      'category: libraries', 'description: A valid catalogue entry.', 'frameworks: []', 'links: []', '---', '',
    ].join('\n'));
    const extended = readCatalogue(scratch);
    expect(extended.find(({ category }) => category === 'libraries')?.id).toBe('alpha-no-order');
    expect(extended.filter(({ id }) => id !== 'alpha-no-order').map(({ id }) => id))
      .toEqual(renamed.map(({ id }) => id));
    expect(generateReadme(readme, extended)).toContain('[AAA Example](');

    expect(generateReadme(readme, renamed).split('<!-- catalogue:end -->')[1]).toBe(readme.split('<!-- catalogue:end -->')[1]);
    writeFileSync(file, readFileSync(file, 'utf8').replace('https://ipod-ui-sdk.vercel.app/', 'http://ipod-ui-sdk.vercel.app/'));
    expect(() => readCatalogue(scratch)).toThrow('Invalid catalogue metadata');
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
});

test('every curated project links to a native detail route exactly once', () => {
  const resources = readCatalogue();
  const index = generateRegistryIndex(resources);
  expect(index).toContain(`Browse all ${resources.length} resources`);
  for (const { id } of resources) expect(index.split(`](/resources/${id})`)).toHaveLength(2);
  for (const { category } of resources) expect(index).toContain(`[#${category}]`);
  expect(index).toContain('## Framework adapters');
});


test('detail Markdown retains authored notes, real framework names and project links', () => {
  const entry = readCatalogue().find(({ id }) => id === 'acme-board')!;
  const result = appendResourceDetails('# Acme Board\n\nA project note.\n', entry);
  expect(result).toContain(entry.description);
  expect(result).toContain('A project note.');
  expect(result).toContain('**Frameworks:** Ember');
  expect(result).toContain(`[Project website](${entry.url})`);
  expect(result).toContain('[UI SDK integration]');
  expect(result).toContain('/resources?category=showcases');
  const listed = appendResourceDetails('# Acme Board\n\n' + entry.description, { ...entry, frameworks: [] });
  expect(listed.split(entry.description)).toHaveLength(2);
  expect(listed).not.toContain('**Frameworks:**');
});


test('the one-file contribution example works without optional arrays', () => {
  const guide = readFileSync('CONTRIBUTING.md', 'utf8');
  const example = /```markdown\n([\s\S]*?)```/.exec(guide)?.[1];
  expect(example).toBeDefined();
  const scratch = mkdtempSync(join(tmpdir(), 'awesome-contribution-'));
  try {
    const file = join(scratch, 'example-project.md');
    writeFileSync(file, example! + '\nOptional project notes.\n');
    const [entry] = readCatalogue(scratch);
    expect(entry).toMatchObject({ id: 'example-project', category: 'libraries', frameworks: [], links: [] });
    expect(generateRegistryIndex([entry])).toContain('](/resources/example-project)');
    writeFileSync(file, example!.replace('category: libraries', 'category: libraries\nframeworks: null'));
    expect(() => readCatalogue(scratch)).toThrow('Invalid catalogue metadata');
    writeFileSync(file, example!.replace('category: libraries', 'category: libraries\nlinks: [unknown]'));
    expect(() => readCatalogue(scratch)).toThrow('Invalid catalogue metadata');
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
});
