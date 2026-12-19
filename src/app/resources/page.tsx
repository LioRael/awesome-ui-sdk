import { notFound } from 'next/navigation';
import { Cards } from '@docs-sdk-dev/react/content';
import './catalogue.css';
import { CatalogueDimensions } from '../../components/catalogue-dimensions';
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
  const filtered = Boolean(query || category !== 'all' || framework !== 'all');
  const matching = filtered ? filterResources(resources, query, category, framework) : resources;
  return <DocsSitePage page={{
    ...page,
    outline: filtered ? [] : page.outline,
    document: {
      ...page.document,
      ...(filtered && {
        description: `${matching.length} matching ${matching.length === 1 ? 'resource' : 'resources'}`,
      }),
      nativeView: { module: 'registry-dimensions', layout: 'docs', bodyOnly: true, semantic: !filtered },
    },
    native: {
      default: ({ children }) => <>
        <CatalogueDimensions current={{ category, framework }} />
        {!filtered ? children : matching.length > 0
          ? <Cards.Root>
            {matching.map((entry) => <Cards.Item key={entry.id}>
              <Cards.Link href={`/resources/${entry.id}`}>{entry.name}</Cards.Link>
            </Cards.Item>)}
          </Cards.Root>
          : <p>No resources match these dimensions.</p>}
      </>,
    },
  }} />;
}
