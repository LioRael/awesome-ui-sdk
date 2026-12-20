'use client';

import { useRouter } from 'next/navigation';
import { DimensionSelect } from '@docs-sdk-dev/react/dimension-picker';
import { catalogueChoices, type CatalogueDimension } from '../lib/dimensions';

const dimensions = ['category', 'framework'] as const;
const labels = { category: 'Category', framework: 'Framework' };

export function CatalogueDimensions({ current }: { current?: Record<CatalogueDimension, string> }) {
  const router = useRouter();
  return dimensions.map((dimension) => (
    <DimensionSelect
      key={dimension}
      label={labels[dimension]}
      sidebarDimension={dimension}
      choices={catalogueChoices[dimension].map(({ id, label }) => ({
        value: id, label, available: true, current: id === (current?.[dimension] ?? 'all'),
      }))}
      select={(value) => {
        const url = new URL(location.href);
        if (value === 'all') url.searchParams.delete(dimension);
        else url.searchParams.set(dimension, value);
        router.push('/resources' + url.search, { scroll: url.pathname !== '/resources' });
      }}
    />
  ));
}
