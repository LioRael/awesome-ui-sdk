import type { CatalogueEntry } from './catalogue';

const studies = [
  { id: 'clickwheel', motif: 'wheel', detail: 'Circular interaction' },
  { id: 'perpetual', motif: 'watch', detail: 'Timepiece and crown' },
  { id: 'audio-ui', motif: 'audio', detail: 'Knobs, faders and pads' },
  { id: 'vice-city-ui', motif: 'city', detail: 'Arcade-inspired UI' },
] as const;

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function resourceShowcase(hero: string, resources: readonly CatalogueEntry[]) {
  const visual = '<div class="landing-art landing-island"><picture><img src="/awesome-mark.svg" alt=""></picture></div>';
  if (!hero.includes(visual)) throw new Error('The Docs SDK Mark landing art slot changed.');
  const tiles = studies.map(({ id, motif, detail }) => {
    const entry = resources.find((resource) => resource.id === id);
    if (!entry) throw new Error(`Missing featured catalogue resource: ${id}`);
    return `<a class="showcase-tile" href="/resources/${id}" data-motif="${motif}"><canvas aria-hidden="true"></canvas><span class="showcase-caption"><strong>${escape(entry.name)}</strong><small>${detail}</small></span><span class="showcase-arrow" aria-hidden="true">↗</span></a>`;
  }).join('');
  return hero.replace(visual, `<div class="landing-art landing-island resource-showcase" aria-label="Featured resources">${tiles}</div>`);
}
