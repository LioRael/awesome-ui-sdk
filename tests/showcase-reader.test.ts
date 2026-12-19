import { it, expect } from 'vitest';
import { parseProjection } from '../src/lib/showcase-reader';

it('presents code and Markdown from one Docs SDK projection', () => {
  const markdown = '# Counter\n\nA button that increments a local value.\n\n```tsx\nconst [count, setCount] = createSignal(0)\n```';
  const output = parseProjection(markdown);
  expect(output.title).toBe('Counter');
  expect(output.code).toContain('createSignal');
  expect(output.markdown).toBe(markdown);
});
