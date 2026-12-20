export type Framework = 'react' | 'solid';
export type ReaderProjection = { title: string; description: string; code: string; markdown: string };
export type ShowcaseProjections = Record<Framework, ReaderProjection>;

export function parseProjection(input: string): ReaderProjection {
  const markdown = input.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim();
  const title = markdown.match(/^#\s+([^\n]+)/m)?.[1];
  const code = markdown.match(/```tsx[\t ]*\r?\n([\s\S]*?)\r?\n```/)?.[1];
  const description = markdown.split('\n').find((line) => /^A button\b/.test(line));
  if (!title || !code || !description) throw new Error('Invalid Docs SDK counter projection.');
  return { title, description, code, markdown };
}
