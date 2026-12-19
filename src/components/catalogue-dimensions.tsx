'use client';

import { useRouter } from 'next/navigation';
import { DimensionSelect } from '@docs-sdk-dev/react/dimension-picker';
import { catalogueChoices, type CatalogueDimension } from '../lib/dimensions';

const dimensions = ['category', 'framework'] as const;
const labels = { category: 'Category', framework: 'Framework' };

export function CatalogueDimensions({ current }: { current: Record<CatalogueDimension, string> }) {
  const router = useRouter();
  return (
    <div className="catalogue-dimensions" role="group" aria-label="Resource dimensions">
      {dimensions.map((dimension) => (
        <div key={dimension} className="catalogue-dimension">
          <span aria-hidden="true">{labels[dimension]}</span>
          <DimensionSelect
            label={labels[dimension]}
            choices={catalogueChoices[dimension].map(({ id, label }) => ({
              value: id, label, available: true, current: id === current[dimension],
            }))}
            select={(value) => {
              const url = new URL(location.href);
              if (value === 'all') url.searchParams.delete(dimension);
              else url.searchParams.set(dimension, value);
              router.push(url.pathname + url.search, { scroll: false });
            }}
          />
        </div>
      ))}
    </div>
  );
}
