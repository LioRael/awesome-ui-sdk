import { createDocs, publicPublication } from '@docs-sdk-dev/next/server';

export const resourceDocs = createDocs({
  publicPublication: publicPublication('.docs-sdk/next-publication.json'),
});
