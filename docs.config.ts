import { siteTitle, siteUrl } from './src/lib/site.ts';
import { catalogueDimensions } from './src/lib/dimensions.ts';

export default {
  scopes: {
    resources: { dimensions: catalogueDimensions },
  },
  site: { title: siteTitle, url: siteUrl },
};
