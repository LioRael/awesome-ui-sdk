import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { generateReadme, generateRegistryIndex, readCatalogue } from '../src/lib/catalogue.ts';

const entries = readCatalogue();

if (!process.argv.includes('--publication-only')) {
  const readme = readFileSync('README.md', 'utf8');
  const next = generateReadme(readme, entries);
  if (process.argv.includes('--check')) {
    if (next !== readme) throw new Error('README catalogue is out of date. Run bun run catalogue:generate.');
  } else if (next !== readme) {
    writeFileSync('README.md', next);
  }
}
if (!process.argv.includes('--readme-only')) {
  writeFileSync('content/pages/resources/index.mdx', generateRegistryIndex(entries));
  mkdirSync('.docs-sdk', { recursive: true });
  writeFileSync('.docs-sdk/registry.json', JSON.stringify(entries));
  const { buildPublication } = await import('@docs-sdk-dev/next/build');
  await buildPublication(process.cwd());
}
