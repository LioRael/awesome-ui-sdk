import 'server-only';
import { resourceDocs } from './resource-docs';
import { parseProjection, type ShowcaseProjections } from './showcase-reader';

export async function readShowcaseProjections(): Promise<ShowcaseProjections> {
  const [react, solid] = await Promise.all([
    resourceDocs.getMarkdown(['showcase', 'counter'], { framework: 'react' }),
    resourceDocs.getMarkdown(['showcase', 'counter'], { framework: 'solid' }),
  ]);
  if (!react || !solid || !react.includes('useState') || react.includes('createSignal') ||
      !solid.includes('createSignal') || solid.includes('useState')) {
    throw new Error('Docs SDK did not produce independent React and Solid projections.');
  }
  return { react: parseProjection(react), solid: parseProjection(solid) };
}
