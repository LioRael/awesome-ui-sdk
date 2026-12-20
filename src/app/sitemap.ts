import type { MetadataRoute } from 'next';
import { siteUrl } from '../lib/site';
import { resources } from '../lib/resource-content';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl },
    { url: new URL('/resources', siteUrl).href },
    ...resources.map(({ id }) => ({ url: new URL(`/resources/${id}`, siteUrl).href })),
  ];
}
