import { describe, expect, it } from 'vitest';
import { renderLandingHero } from '@docs-sdk-dev/site/landing';
import { resourceShowcase } from '../src/lib/resource-showcase';
import { readCatalogue } from '../src/lib/catalogue';
import { catalogueChoices, catalogueDimensions } from '../src/lib/dimensions';
import { filterResources } from '../src/lib/resources';

const entries = readCatalogue();

describe('Islands landing and catalogue dimensions', () => {
  it('keeps the stock Mark introduction and opens all four original studies from the art panel', () => {
    const stock = renderLandingHero({
      title: 'Awesome UI SDK', layout: 'mark',
      visual: { src: '/awesome-mark.svg', alt: '' },
    });
    const home = resourceShowcase(stock, entries);
    expect(home).toContain(stock.slice(0, stock.indexOf('<div class="landing-art')));
    expect(home).toContain('resource-showcase');
    expect(home.match(/<canvas /g)).toHaveLength(4);
    // Playable tiles reserve a sibling control slot; their details links never wrap the controls.
    expect(home.match(/class="showcase-interaction-slot"/g)).toHaveLength(3);
    expect(home).toContain('aria-label="View Clickwheel details"');
    expect(home).toContain('aria-label="View Liquid Glass UI details"');
    expect(home.match(/class="showcase-detail-link"/g)).toHaveLength(4);
    expect(home.match(/<svg class="showcase-arrow"/g)).toHaveLength(4);
    expect(home).toContain('aria-label="View D20 Adventures details"');
    expect(home).not.toContain('href="/resources/vice-city-ui"');
    for (const id of ['clickwheel', 'perpetual', 'liquid-glass-ui', 'd20-adventures']) {
      expect(home).toContain(`href="/resources/${id}"`);
    }
  });

  it('uses independent Category and Framework preferences derived from the catalogue schema', () => {
    expect(catalogueDimensions.framework.values).toEqual(catalogueChoices.framework.map(({ id }) => id));
    expect(catalogueDimensions.category.values).toEqual(catalogueChoices.category.map(({ id }) => id));
    const matching = filterResources(entries, '', 'libraries', 'react');
    expect(matching.length).toBeGreaterThan(0);
    expect(matching.length).toBeLessThan(entries.length);
    expect(matching.every(({ category, frameworks }) => category === 'libraries' && frameworks.includes('react'))).toBe(true);
  });
});
