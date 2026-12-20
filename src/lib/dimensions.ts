import { defineDimensions } from '@docs-sdk-dev/core';
import { categories, frameworkFilters } from './resources.ts';

export const catalogueChoices = {
  category: [{ id: 'all', label: 'All categories' }, ...categories],
  framework: frameworkFilters,
} as const;

export type CatalogueDimension = keyof typeof catalogueChoices;

export const catalogueDimensions = defineDimensions({
  category: {
    kind: 'preference', default: 'all', label: 'Category',
    values: catalogueChoices.category.map(({ id }) => id),
    presentation: { valueLabels: Object.fromEntries(catalogueChoices.category.map(({ id, label }) => [id, label])) },
  },
  framework: {
    kind: 'preference', default: 'all', label: 'Framework',
    values: catalogueChoices.framework.map(({ id }) => id),
    presentation: { valueLabels: Object.fromEntries(catalogueChoices.framework.map(({ id, label }) => [id, label])) },
  },
});
