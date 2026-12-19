import type { CatalogueEntry } from './catalogue';

const studies = [
  { id: 'clickwheel', motif: 'wheel', detail: 'Drag the wheel · browse tracks' },
  { id: 'perpetual', motif: 'watch', detail: 'Timepiece and crown' },
  { id: 'audio-ui', motif: 'audio', detail: 'Drag the faders · remix the levels' },
  { id: 'vice-city-ui', motif: 'city', detail: 'Arcade-inspired UI' },
] as const;

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function resourceShowcase(hero: string, resources: readonly CatalogueEntry[]) {
  const visual = '<div class="landing-art landing-island"><picture><img src="/awesome-mark.svg" alt=""></picture></div>';
  if (!hero.includes(visual)) throw new Error('The Docs SDK Mark landing art slot changed.');
  const tiles = studies.map(({ id, motif, detail }) => {
    const entry = resources.find((resource) => resource.id === id);
    if (!entry) throw new Error(`Missing featured catalogue resource: ${id}`);
    const art = `<canvas aria-hidden="true"></canvas>`;
    const caption = `<span class="showcase-caption"><strong>${escape(entry.name)}</strong><small>${detail}</small></span>`;
    const arrow = '<span class="showcase-arrow" aria-hidden="true">↗</span>';
    if (motif === 'wheel' || motif === 'audio') {
      return `<div class="showcase-tile showcase-interactive" data-motif="${motif}">${art}${caption}<a class="showcase-detail-link" aria-label="View ${escape(entry.name)} details" href="/resources/${id}">${arrow}</a><div class="showcase-interaction-slot"></div></div>`;
    }
    return `<a class="showcase-tile" href="/resources/${id}" data-motif="${motif}">${art}${caption}${arrow}</a>`;
  }).join('');
  return hero.replace(visual, `<div class="landing-art landing-island resource-showcase" aria-label="Featured resources">${tiles}</div>`);
}
