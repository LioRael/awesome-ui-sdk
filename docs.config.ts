import { defineDimensions } from '@docs-sdk-dev/core';
import { siteTitle, siteUrl } from './src/lib/site.ts';
import { catalogueDimensions } from './src/lib/dimensions.ts';

export default {
  scopes: {
    resources: { dimensions: catalogueDimensions },
    showcase: {
      dimensions: defineDimensions({
        framework: { kind: 'preference', values: ['react','solid'], default: 'react' },
      }),
    },
  },
  site: { title: siteTitle, url: siteUrl },
};
