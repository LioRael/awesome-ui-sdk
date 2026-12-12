import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, test } from 'vitest';
import { generateReadme, readCatalogue } from '../src/lib/catalogue';
import { featuredStudies, studyResourceId } from '../src/lib/featured';
import { parseResources } from '../src/lib/resources';

test('frontmatter drives the catalogue and the bounded README listing without dropping links', () => {
  const readme = readFileSync('README.md', 'utf8');
  const catalogue = readCatalogue();
  const listing = generateReadme(readme, catalogue);
  expect(listing).toBe(readme);
  expect(parseResources(listing)).toEqual(catalogue.map(({ id, order, ...entry }) => entry));

  const scratch = mkdtempSync(join(tmpdir(), 'awesome-catalogue-'));
  try {
    cpSync('content/pages/resources', scratch, { recursive: true });
    const file = join(scratch, 'clickwheel.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('title: Clickwheel', 'title: Clickwheel Pilot'));
    const renamed = readCatalogue(scratch);
    const entry = renamed.find(({ id }) => id === 'clickwheel')!;
    expect(entry.name).toBe('Clickwheel Pilot');
    expect(studyResourceId(entry)).toBe('resource-clickwheel');
    expect(featuredStudies(renamed).find(({ id }) => id === 'clickwheel')?.resource).toEqual(entry);
    expect(generateReadme(readme, renamed)).toContain('[Clickwheel Pilot](');
    expect(generateReadme(readme, renamed).split('<!-- catalogue:end -->')[1]).toBe(readme.split('<!-- catalogue:end -->')[1]);
    writeFileSync(file, readFileSync(file, 'utf8').replace('https://ipod-ui-sdk.vercel.app/', 'http://ipod-ui-sdk.vercel.app/'));
    expect(() => readCatalogue(scratch)).toThrow('Invalid catalogue metadata');
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
});
