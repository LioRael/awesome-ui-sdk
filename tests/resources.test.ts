import { expect, test } from 'vitest';
import { categories, filterResources, parseResources } from '../src/lib/resources';
import { readCatalogue } from '../src/lib/catalogue';

const resources = readCatalogue();

test('the collection includes the supplied ecosystem projects once, with valid links', () => {
  expect(resources.length).toBeGreaterThan(0);
  expect(new Set(resources.map((resource) => resource.url)).size).toBe(resources.length);
  for (const name of ['Lenso UI', 'SPEC-01 Hardware', 'UI SDK Agent Inspector', 'ui-chords', 'UI SDK Demo', 'ouuo Mechanical Keyboard']) {
    expect(resources.some((resource) => resource.name === name)).toBe(true);
  }
  for (const resource of resources) {
    expect(new URL(resource.url).protocol).toBe('https:');
    expect(resource.description).not.toContain('](');
    expect(resource.description.endsWith('.')).toBe(true);
  }
});

test('only curated category entries become resources; supporting links stay with their entry', () => {
  expect(parseResources(`## Tools\n- [Inspector](https://example.com/) - Inspect the bridge. [Source](https://github.com/example/tool).\n## Contributing\n- [Not a resource](https://example.com/contribute) - Contribute here.`)).toEqual([
    { name: 'Inspector', url: 'https://example.com/', description: 'Inspect the bridge.', category: 'tools', frameworks: [], links: [{ label: 'Source', url: 'https://github.com/example/tool' }] },
  ]);
});

test('framework metadata supports multiple runtimes without changing descriptions or links', () => {
  const input = `## Tools\n- [Inspector](https://example.com/) - Inspect the bridge. <!-- frameworks: react vue react unknown -->\n- [Second tool](https://example.org/) - Second tool. [Source](https://github.com/example/tool). <!-- frameworks: web-components -->`;
  const [first, second] = parseResources(input);
  expect(first).toMatchObject({ description: 'Inspect the bridge.', frameworks: ['react', 'vue'], links: [] });
  expect(second).toMatchObject({ description: 'Second tool.', frameworks: ['web-components'], links: [{ label: 'Source', url: 'https://github.com/example/tool' }] });
});

// Keep filtering expectations independent of mutable catalogue data. The
// catalogue integration test above still checks the real resource collection.
const filterFixture = parseResources(`## Component libraries
- [Lenso UI](https://example.com/lenso) - React components using StyleX. <!-- frameworks: react -->
- [audio/ui](https://example.com/audio) - Audio controls. <!-- frameworks: react vue svelte web-components -->
- [Other audio](https://example.com/other-audio) - Audio controls. <!-- frameworks: react -->
## Framework adapters
- [ember-ui-sdk](https://example.com/ember) - Ember framework adapter. <!-- frameworks: ember -->
- [foldkit-ui-sdk](https://example.com/foldkit) - Foldkit framework adapter. <!-- frameworks: web-components -->
- [ngx-ui-sdk](https://example.com/angular) - Angular framework adapter. <!-- frameworks: angular -->
- [ui-sdk-octane](https://example.com/octane) - Octane framework adapter. <!-- frameworks: octane -->
## Tools
- [UI Lab](https://example.com/lab) - Agent playground. <!-- frameworks: react -->
- [UI SDK Agent Inspector](https://example.com/inspector) - Inspect agent calls. <!-- frameworks: react -->
- [Unrelated tool](https://example.com/tool) - Inspect layouts.
## Examples and showcases
- [Perpetual](https://example.com/perpetual) - Web Components showcase. <!-- frameworks: web-components -->
- [Other showcase](https://example.com/showcase) - Agent web application. <!-- frameworks: react -->
## Official resources
- [Official documentation](https://example.com/docs) - Component reference. <!-- frameworks: react -->
`);

test('framework filtering intersects with search and category, including cross-framework resources', () => {
  expect(filterResources(filterFixture, 'audio', 'libraries', 'vue').map(({ name }) => name)).toEqual(['audio/ui']);
  expect(filterResources(filterFixture, 'audio', 'libraries', 'solid')).toEqual([]);
  expect(filterResources(filterFixture, '', 'adapters', 'octane').map(({ name }) => name)).toEqual(['ui-sdk-octane']);
  expect(filterResources(filterFixture, 'web', 'showcases', 'web-components').map(({ name }) => name)).toContain('Perpetual');
});

test('search combines words, ignores case and whitespace, and intersects with the category', () => {
  expect(filterResources(filterFixture, '  REACT   stylex ', 'all').map((resource) => resource.name)).toEqual(['Lenso UI']);
  expect(filterResources(filterFixture, 'agent', 'tools').map((resource) => resource.name)).toEqual(['UI Lab', 'UI SDK Agent Inspector']);
  expect(filterResources(filterFixture, 'lenso', 'tools')).toEqual([]);
  for (const category of categories) {
    const matches = filterResources(filterFixture, '   ', category.id);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((resource) => resource.category === category.id)).toBe(true);
    expect(filterResources(resources, '   ', category.id).every((resource) => resource.category === category.id)).toBe(true);
  }
});

test('framework adapters are parsed into their own category and excluded from libraries', () => {
  const adapters = filterResources(filterFixture, '', 'adapters');
  expect(adapters.map((resource) => resource.name)).toEqual(['ember-ui-sdk', 'foldkit-ui-sdk', 'ngx-ui-sdk', 'ui-sdk-octane']);
  expect(filterResources(filterFixture, 'framework angular', 'adapters').map((resource) => resource.name)).toEqual(['ngx-ui-sdk']);
  for (const adapter of adapters) {
    expect(filterResources(filterFixture, adapter.name, 'libraries')).toEqual([]);
  }
});
