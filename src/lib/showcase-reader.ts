export const readerDocument = {
  title: 'Button',
  description: 'A pressable control for an action.',
  code: '<Button>Save</Button>',
} as const;

export function readerMarkdown(document = readerDocument) {
  return ['# ' + document.title, '', document.description, '', '```tsx', document.code, '```'].join('\n');
}
