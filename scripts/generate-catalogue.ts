import { readFileSync, writeFileSync } from 'node:fs';
import { generateReadme, readCatalogue } from '../src/lib/catalogue.ts';

if (!process.argv.includes('--publication-only')) {
  const readme = readFileSync('README.md', 'utf8');
  const next = generateReadme(readme, readCatalogue());
  if (process.argv.includes('--check')) {
    if (next !== readme) throw new Error('README catalogue is out of date. Run bun run catalogue:generate.');
  } else if (next !== readme) {
    writeFileSync('README.md', next);
  }
}
if (!process.argv.includes('--readme-only')) {
  const { buildPublication } = await import('@docs-sdk-dev/next/build');
  await buildPublication(process.cwd());
}
