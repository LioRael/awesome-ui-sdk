import type { MetadataRoute } from 'next';
import { siteUrl } from '../lib/site';
import { pilotIds } from '../lib/pilot';

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: siteUrl }, ...[...pilotIds].map((id) => ({ url: new URL(`/resources/${id}`, siteUrl).href }))];
}
