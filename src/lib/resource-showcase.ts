import type { CatalogueEntry } from './catalogue';

const studies = [
  { id: 'clickwheel', motif: 'wheel', detail: 'Drag the wheel · browse tracks' },
  { id: 'perpetual', motif: 'watch', detail: 'Timepiece and crown' },
  { id: 'audio-ui', motif: 'audio', detail: 'Six faders with live level meters' },
  { id: 'docs-sdk-solid-site', motif: 'docs', detail: 'One source, web and Markdown', title: 'Docs SDK' },
] as const;

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function resourceShowcase(hero: string, resources: readonly CatalogueEntry[]) {
  const visual = '<div class="landing-art landing-island"><picture><img src="/awesome-mark.svg" alt=""></picture></div>';
  if (!hero.includes(visual)) throw new Error('The Docs SDK Mark landing art slot changed.');
  const tiles = studies.map((study) => {
    const { id, motif, detail } = study;
    const entry = resources.find((resource) => resource.id === id);
    if (!entry) throw new Error(`Missing featured catalogue resource: ${id}`);
    const name = 'title' in study ? study.title : entry.name;
    const art = `<canvas aria-hidden="true"></canvas>`;
    const caption = `<span class="showcase-caption"><strong>${escape(name)}</strong><small>${detail}</small></span>`;
    const arrow = '<svg class="showcase-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.25 11.75 11.75 4.25m-6.1 0h6.1v6.1" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const details = `<a class="showcase-detail-link" aria-label="View ${escape(name)} details" href="/resources/${id}">${arrow}</a>`;
    const model = motif === 'docs'
      ? '<div class="showcase-doc-model" aria-hidden="true"><span class="doc-node doc-web"><small>Web</small><strong>Button</strong><i class="doc-rule"></i><i class="doc-rule doc-rule-short"></i><span class="doc-preview-chip">Preview</span></span><span class="doc-node doc-markdown"><small>Markdown</small><strong># Button</strong><i class="doc-rule"></i><i class="doc-rule doc-rule-short"></i><code>`Button`</code></span></div>'
      : '';
    const interactive = motif === 'wheel' || motif === 'audio';
    return `<div class="showcase-tile${interactive ? ' showcase-interactive' : ''}" data-motif="${motif}">${art}${model}${caption}${details}${interactive ? '<div class="showcase-interaction-slot"></div>' : ''}</div>`;
  }).join('');
  return hero.replace(visual, `<div class="landing-art landing-island resource-showcase" aria-label="Featured resources">${tiles}</div>`);
}
