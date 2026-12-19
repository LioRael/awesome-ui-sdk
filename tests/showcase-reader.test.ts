import { it, expect } from 'vitest';
import { readerDocument, readerMarkdown } from '../src/lib/showcase-reader';

it('projects the same title, description and code into the reader Markdown', () => {
  const projection = readerMarkdown();
  expect(projection.startsWith('# ' + readerDocument.title + '\n')).toBe(true);
  expect(projection).toContain(readerDocument.description);
  expect(projection).toContain('```tsx\n' + readerDocument.code + '\n```');
});
