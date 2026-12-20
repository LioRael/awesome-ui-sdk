import { defineNavigation, nav } from '@docs-sdk-dev/core';
import { readCatalogue } from '../../../src/lib/catalogue.ts';
import { groupResources } from '../../../src/lib/resources.ts';

export default defineNavigation([
  nav.document('resources/index'),
  ...groupResources(readCatalogue()).map(({ category, entries }) => nav.group(
    category.heading,
    entries.map(({ id }) => nav.document(`resources/${id}`)),
    { id: category.id, defaultOpen: false },
  )),
]);
