import { notFound } from 'next/navigation';
import { Cards } from '@docs-sdk-dev/react/content';
import { DocsSitePage } from '../../components/docs-page';
import { resourceDocs } from '../../lib/resource-docs';
import { resources } from '../../lib/resource-content';
import { categories, filterResources, frameworkFilters } from '../../lib/resources';

type Query = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Query> };

export async function generateMetadata() {
  const metadata = await resourceDocs.getMetadata(['resources']);
  const canonical = `/resources`;
  return { ...metadata, alternates: { ...metadata.alternates, canonical },
    ...(process.env.VERCEL_ENV === 'preview' && { robots: { index: false, follow: false } }) };
}

export default async function RegistryPage({ searchParams }: Props) {
  const page = await resourceDocs.getPage(['resources']);
  if (!page) notFound();
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.slice(0, 200) : '';
  const category = categories.find(({ id }) => id === params.category)?.id ?? 'all';
  const framework = frameworkFilters.find(({ id }) => id === params.framework)?.id ?? 'all';
  if (!query && category === 'all' && framework === 'all') return <DocsSitePage page={page} />;

  // Preserve bookmarks made with the old registry controls without carrying their bespoke UI forward.
  const matching = filterResources(resources, query, category, framework);
  return <DocsSitePage page={{
    ...page,
    document: {
      ...page.document,
      description: `${matching.length} matching ${matching.length === 1 ? 'resource' : 'resources'}`,
      nativeView: { module: 'registry-query', layout: 'docs', bodyOnly: true },
    },
    native: {
      default: () => <>
        <p><a href="/resources">Clear filters</a></p>
        {matching.length > 0
          ? <Cards.Root>
            {matching.map((entry) => <Cards.Item key={entry.id}>
              <Cards.Link href={`/resources/${entry.id}`}>{entry.name}</Cards.Link>
            </Cards.Item>)}
          </Cards.Root>
          : <p>No resources match this link.</p>}
      </>,
    },
  }} />;
}
