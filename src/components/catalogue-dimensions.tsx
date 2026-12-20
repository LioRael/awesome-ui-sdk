'use client';

import { useRouter } from 'next/navigation';
import type { PointerEvent } from 'react';
import { createDimensionSelectModel, DimensionSelectParts as Select } from '@docs-sdk-dev/react/dimension-picker';
import { catalogueChoices, type CatalogueDimension } from '../lib/dimensions';

const dimensions = ['category', 'framework'] as const;
const labels = { category: 'Category', framework: 'Framework' };
const icons: Readonly<Record<string, string>> = {
  category: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  framework: 'm8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18',
  all: 'M4 6h16M4 12h16M4 18h16',
  libraries: 'M4 5h4v14H4zM9 5h4v14H9zM14 6l4-1 3 13-4 1z',
  adapters: 'm9 15 6-6m-4-2 2-2a4 4 0 0 1 6 6l-2 2m-4 4-2 2a4 4 0 0 1-6-6l2-2',
  tools: 'M5 12h14v8H5zM9 12V8h6v4M5 15h14',
  showcases: 'M4 5h16v14H4zM10 9l5 3-5 3z',
  official: 'M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7zM9 12l2 2 4-4',
  vue: 'm3 5 9 15 9-15M8 5l4 7 4-7',
  svelte: 'M18 6a4 4 0 0 0-5-2L7 8a4 4 0 0 0 4 7l3-2m-8 5a4 4 0 0 0 5 2l6-4a4 4 0 0 0-4-7l-3 2',
  solid: 'm4 8 9-4 7 4-9 4zm0 4 7 4 9-4m-16 4 7 4 9-4',
  'web-components': 'M3 5h18v14H3zM3 9h18m-11 3-2 2 2 2m4-4 2 2-2 2',
  angular: 'm12 3 8 3-1 10-7 5-7-5L4 6zm-4 13 4-9 4 9m-6-3h4',
  ember: 'M18 16c-2 3-8 4-10 1-3-5 3-12 7-11 4 1 1 6-6 7',
  octane: 'm13 3-7 10h5l-1 8 8-11h-5z',
};

function Icon({ name }: { name: string }) {
  return (
    <svg data-catalogue-icon="" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {name === 'react' ? <>
        <ellipse cx="12" cy="12" rx="10" ry="4" />
        <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" />
        <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      </> : <path d={icons[name] ?? icons.framework} />}
    </svg>
  );
}

// The shared Islands slider skips long or scrolling menus. Keep this opt-in
// local to the framework picker and leave the Select's selection logic intact.
function clearFrameworkHover(list: HTMLElement) {
  delete list.dataset.catalogueHover;
}

function moveFrameworkHover(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
  const list = event.currentTarget;
  const row = event.target.closest<HTMLElement>('[data-slot="select-item"]');
  if (!row || row.parentElement !== list || row.getAttribute('aria-disabled') === 'true') {
    clearFrameworkHover(list);
    return;
  }
  const offset = String(row.offsetTop);
  const wasVisible = Boolean(list.dataset.catalogueHover);
  if (wasVisible && list.dataset.catalogueHoverOffset === offset) return;
  list.dataset.catalogueHover = wasVisible ? 'moving' : 'entered';
  list.dataset.catalogueHoverOffset = offset;
  list.style.setProperty('--catalogue-hover-y', offset + 'px');
  list.style.setProperty('--catalogue-hover-height', row.offsetHeight + 'px');
}

export function CatalogueDimensions({ current }: { current?: Record<CatalogueDimension, string> }) {
  const router = useRouter();
  return dimensions.map((dimension) => {
    const label = labels[dimension];
    const model = createDimensionSelectModel(catalogueChoices[dimension].map(({ id, label }) => ({
      value: id, label, available: true, current: id === (current?.[dimension] ?? 'all'),
    })));
    const slides = dimension === 'category';
    return (
      <Select.Root key={dimension} items={model.items} value={model.value}
        onValueChange={(value: string | null) => model.select(value, (selected) => {
          const url = new URL(location.href);
          if (selected === 'all') url.searchParams.delete(dimension);
          else url.searchParams.set(dimension, selected);
          router.push('/resources' + url.search, { scroll: url.pathname !== '/resources' });
        })}>
        <Select.Trigger aria-label={label} data-catalogue-dimension={dimension}
          data-docs-select-trigger={slides ? '' : undefined}>
          <span className="islands-dimension-label" aria-hidden="true"><Icon name={dimension} />{label}</span>
          <Select.Value />
        </Select.Trigger>
        <Select.Content align="start" alignItemWithTrigger={false} sideOffset={4}
          className="docs-control-menu docs-control-menu--dimension"
          data-catalogue-options={dimension} data-docs-select-options={slides ? '' : undefined}>
          <Select.Options
            onPointerMove={slides ? undefined : moveFrameworkHover}
            onPointerLeave={slides ? undefined : (event) => clearFrameworkHover(event.currentTarget)}
            onKeyDownCapture={slides ? undefined : (event) => clearFrameworkHover(event.currentTarget)}
          >
            {model.items.map((item) => (
              <Select.Option key={item.value} value={item.value} label={item.label} disabled={item.disabled}>
                <Icon name={item.value} />
                <span>{item.label}</span>
              </Select.Option>
            ))}
          </Select.Options>
        </Select.Content>
      </Select.Root>
    );
  });
}
