import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { expect, test } from 'vitest';
import { ResourceDirectory } from '../src/components/resource-directory';
import { resources } from '../src/lib/resource-content';
import { renderToString } from 'react-dom/server';

const agent = createAgent();
const count = (category: string) => resources.filter((resource) => resource.category === category).length;

test('search, category selection, clearing, and empty-state reset change the rendered collection', async () => {
  const user = userEvent.setup();
  render(<ResourceDirectory resources={resources} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(resources.length);
  await user.click(screen.getByRole('radio', { name: /^Tools / }));
  expect(screen.getAllByRole('listitem')).toHaveLength(count('tools'));
  await user.type(screen.getByRole('searchbox'), 'lenso');
  expect(screen.getByRole('heading', { name: 'Lenso Design' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Lenso UI' })).toBeNull();
  expect(location.search).toBe('?category=tools&q=lenso');
  await user.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(count('tools'));
  expect(document.activeElement).toBe(screen.getByRole('searchbox'));
  await user.type(screen.getByRole('searchbox'), 'not-a-resource');
  await user.click(screen.getByRole('button', { name: 'Reset filters' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(resources.length);
  expect(location.search).toBe('');
});

test('a shared URL restores filters and keyboard arrows change category', async () => {
  history.replaceState(null, '', '/?category=adapters&q=angular');
  const user = userEvent.setup();
  render(<ResourceDirectory resources={resources} />);
  expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('angular');
  expect(screen.getByRole('heading', { name: 'Framework adapters' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'ngx-ui-sdk' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'ember-ui-sdk' })).toBeNull();
  const adapters = screen.getByRole('radio', { name: /^Adapters / });
  expect(adapters.getAttribute('aria-checked')).toBe('true');
  adapters.focus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('radio', { name: /^Tools / }).getAttribute('aria-checked')).toBe('true');
  await user.keyboard('{ArrowLeft}');
  expect(adapters.getAttribute('aria-checked')).toBe('true');
  await user.click(screen.getByRole('searchbox'));
  await user.keyboard('{Escape}');
  expect(screen.getAllByRole('listitem')).toHaveLength(count('adapters'));
  expect(location.search).toBe('?category=adapters');
});

test('the framework picker combines with category and search and restores shared URLs', async () => {
  history.replaceState(null, '', '/?category=libraries&framework=vue');
  const user = userEvent.setup();
  render(<ResourceDirectory resources={resources} />);
  const framework = screen.getByRole('combobox', { name: 'Framework' });
  expect(framework.textContent).toBe('Vue');
  expect(screen.getByRole('heading', { name: 'audio/ui' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Lenso UI' })).toBeTruthy();

  await user.type(screen.getByRole('searchbox'), 'lenso');
  expect(screen.queryByRole('heading', { name: 'audio/ui' })).toBeNull();
  expect(screen.getByRole('heading', { name: 'Lenso UI' })).toBeTruthy();
  await user.click(framework);
  await user.click(await screen.findByRole('option', { name: 'React' }));
  expect(framework.textContent).toBe('React');
  expect(screen.getByRole('heading', { name: 'Lenso UI' })).toBeTruthy();
  expect(location.search).toBe('?category=libraries&framework=react&q=lenso');

  await user.click(framework);
  await user.click(await screen.findByRole('option', { name: 'All frameworks' }));
  expect(location.search).toBe('?category=libraries&q=lenso');

  act(() => {
    history.replaceState(null, '', '/?framework=unsupported');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(framework.textContent).toBe('All frameworks');
});

test('theme changes are visible and persist, and the search shortcut focuses the search field', async () => {
  const user = userEvent.setup();
  render(<ResourceDirectory resources={resources} />);
  await user.click(screen.getByRole('button', { name: 'Toggle color theme' }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(localStorage.getItem('awesome-ui-sdk-theme')).toBe('dark');
  await user.click(screen.getByRole('button', { name: 'Toggle color theme' }));
  expect(document.documentElement.dataset.theme).toBe('light');
  await user.keyboard('/');
  expect(document.activeElement).toBe(screen.getByRole('searchbox'));
});

test('the agent can find named controls and search, filter, change the theme, and reset', async () => {
  render(<ResourceDirectory resources={resources} />);
  const snapshot = agent.snapshot().filter((entry) => !entry.offPage && entry.component !== 'more');
  for (const entry of snapshot) expect(entry.label).toBeTruthy();
  expect(snapshot.map((entry) => entry.label)).toEqual(expect.arrayContaining(['Search resources', 'Resource category', 'Framework', 'Toggle color theme']));

  let result;
  await act(async () => {
    result = await agent.act({ steps: [{ ref: 'Search resources', action: 'setValue', args: ['lenso glass'] }] });
  });
  expect(result).toMatchObject({ ok: true });
  expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('lenso glass');
  expect(screen.getAllByRole('listitem')).toHaveLength(1);

  const category = snapshot.find((entry) => entry.label === 'Resource category')!;
  expect(category.items).toBeTruthy();
  const tools = category.items!.find((item) => item.label.startsWith('Tools '))!;
  expect(tools).toBeTruthy();
  await act(async () => {
    result = await agent.act({ steps: [{ ref: 'Resource category', action: 'setValue', args: [tools.value] }, { ref: 'Toggle color theme', action: 'press' }] });
  });
  expect(result).toMatchObject({ ok: true });
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(screen.getByText('No matching resources.')).toBeTruthy();
  await waitFor(() => expect(agent.snapshot().some((entry) => entry.label === 'Reset filters')).toBe(true));
  await act(async () => {
    result = await agent.act({ steps: [{ ref: 'Reset filters', action: 'press' }] });
  });
  expect(result).toMatchObject({ ok: true });
  expect(screen.getAllByRole('listitem')).toHaveLength(resources.length);

  await act(async () => {
    result = await agent.act({ steps: [{ ref: 'Framework', action: 'setValue', args: ['vue'] }] });
  });
  expect(result).toMatchObject({ ok: true });
  expect(screen.getAllByRole('listitem')).toHaveLength(resources.filter((resource) => resource.frameworks.includes('vue')).length);
});

test('server HTML includes every curated resource without browser initialization', () => {
  history.replaceState(null, '', '/?q=missing-resource&category=tools');
  const html = renderToString(<ResourceDirectory resources={resources} />);
  const document = new DOMParser().parseFromString(html, 'text/html');
  expect(document.querySelectorAll('.resource-row')).toHaveLength(resources.length);
  for (const resource of resources) {
    expect([...document.querySelectorAll('.resource-info a')].some((link) => link.getAttribute('href') === resource.url && link.textContent === resource.name)).toBe(true);
    expect(document.body.textContent).toContain(resource.description);
  }
  expect(document.querySelector('input[type="search"]')?.getAttribute('value')).toBe('');
});

test('the hero opens the single Registry search and a featured project can reveal a filtered-out entry', async () => {
  history.replaceState(null, '', '/?framework=react');
  const user = userEvent.setup();
  render(<ResourceDirectory resources={resources} />);
  expect(screen.getAllByRole('searchbox')).toHaveLength(1);
  const search = screen.getByRole('searchbox');
  await user.click(screen.getByRole('link', { name: 'Search the registry' }));
  expect(document.activeElement).toBe(search);

  await user.click(screen.getByRole('radio', { name: /^Tools / }));
  await user.type(search, 'inspector');
  await user.click(screen.getByRole('button', { name: 'Perpetual' }));
  await user.click(screen.getByRole('link', { name: 'Find in registry' }));

  expect(location.hash).toBe('#resource-perpetual');
  expect(location.search).toBe('?category=showcases');
  expect((search as HTMLInputElement).value).toBe('');
  const title = screen.getByRole('heading', { name: 'Perpetual', level: 4 });
  expect(title.closest('.resource')?.hasAttribute('data-located')).toBe(true);
  expect(document.activeElement).toBe(title.querySelector('a'));
});

test('Vice City UI can be featured and located in the component library registry', async () => {
  history.replaceState(null, '', '/?category=tools&framework=vue');
  const user = userEvent.setup();
  render(<ResourceDirectory resources={resources} />);

  const featured = within(screen.getByRole('group', { name: 'Featured projects' }));
  const project = featured.getByRole('button', { name: 'Vice City UI' });
  project.focus();
  await user.keyboard('{Enter}');
  expect(project.getAttribute('aria-pressed')).toBe('true');

  const links = within(screen.getByRole('navigation', { name: 'Featured project links' }));
  expect(links.getByRole('link', { name: 'Open demo' }).getAttribute('href')).toBe('https://vice-city-ui.vercel.app/');
  expect(links.getByRole('link', { name: 'UI SDK source' }).getAttribute('href')).toContain('/src/ui/overlays/dialog.tsx');
  await user.click(links.getByRole('link', { name: 'Find in registry' }));

  expect(location.hash).toBe('#resource-vice-city-ui');
  expect(location.search).toBe('?category=libraries');
  const title = screen.getByRole('heading', { name: 'Vice City UI', level: 4 });
  expect(document.activeElement).toBe(title.querySelector('a'));
});

test('the paper knob shares its value across the keyboard, the UI SDK agent, and the visual readout', async () => {
  const user = userEvent.setup();
  render(<ResourceDirectory resources={resources} />);
  const knob = screen.getByRole('slider', { name: 'Paper knob' });
  knob.focus();
  await user.keyboard('{ArrowRight}');
  expect(knob.getAttribute('aria-valuenow')).toBe('30');
  expect(screen.getByRole('link', { name: 'Find in registry' }).getAttribute('href')).toBe('#resource-audio-ui');
  const entry = agent.snapshot().find((item) => item.label === 'Paper knob');
  expect(entry).toMatchObject({ component: 'paper-knob', value: 30, actions: ['setValue'] });

  await act(async () => {
    expect(await agent.act({ steps: [{ ref: 'Paper knob', action: 'setValue', args: [73] }] })).toMatchObject({ ok: true });
  });
  expect(knob.getAttribute('aria-valuenow')).toBe('73');
  expect(knob.querySelector('.knob-number')?.textContent).toBe('73');

  await user.keyboard('{End}');
  expect(knob.getAttribute('aria-valuenow')).toBe('100');
  await user.keyboard('{Home}');
  expect(knob.getAttribute('aria-valuenow')).toBe('0');
});
