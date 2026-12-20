import { notFound } from 'next/navigation';
import { ResourceCatalogue } from '../../components/resource-catalogue';
import { DocsSitePage } from '../../components/docs-page';
import { resourceDocs } from '../../lib/resource-docs';
import { resources } from '../../lib/resource-content';
import { categories, filterResources, frameworkFilters, groupResources } from '../../lib/resources';

type Query = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Query> };

export async function generateMetadata() {
  const metadata = await resourceDocs.getMetadata(['resources']);
  const canonical = `/resources`;
  return { ...metadata, alternates: { ...metadata.alternates, canonical },
    ...(process.env.VERCEL_ENV === 'preview' && { robots: { index: false, follow: false } }) };
}

export default async function ResourcesPage({ searchParams }: Props) {
  const page = await resourceDocs.getPage(['resources']);
  if (!page) notFound();
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.slice(0, 200) : '';
  const category = categories.find(({ id }) => id === params.category)?.id ?? 'all';
  const framework = frameworkFilters.find(({ id }) => id === params.framework)?.id ?? 'all';
  const filtered = Boolean(query || category !== 'all' || framework !== 'all');
  const matching = filtered ? filterResources(resources, query, category, framework) : resources;
  return <DocsSitePage dimensions={{ category, framework }} page={{
    ...page,
    outline: groupResources(matching).map(({ category }) => ({
      anchor: category.id, text: category.heading, level: 2,
    })),
    document: {
      ...page.document,
      ...(filtered && {
        description: `${matching.length} matching ${matching.length === 1 ? 'resource' : 'resources'}`,
      }),
      nativeView: { module: 'registry-dimensions', layout: 'docs', bodyOnly: true, semantic: true },
    },
    native: {
      default: () => <ResourceCatalogue entries={matching} filtered={filtered} />,
    },
  }} />;
}
