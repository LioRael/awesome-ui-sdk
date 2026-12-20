import { notFound } from 'next/navigation';
import { ResourceDetails } from '../../../components/resource-catalogue';
import { DocsSitePage } from '../../../components/docs-page';
import { resourceDocs } from '../../../lib/resource-docs';
import { resources } from '../../../lib/resource-content';
import { supportedFrameworks } from '../../../lib/resources';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return resources.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const metadata = await resourceDocs.getMetadata(['resources', id]);
  const canonical = `/resources/${id}`;
  return { ...metadata, alternates: { ...metadata.alternates, canonical },
    ...(process.env.VERCEL_ENV === 'preview' && { robots: { index: false, follow: false } }) };
}

export default async function ResourcePage({ params }: Props) {
  const { id } = await params;
  const entry = resources.find((resource) => resource.id === id);
  const page = entry && await resourceDocs.getPage(['resources', id]);
  if (!entry || !page) notFound();
  const names = supportedFrameworks(entry).map(({ label }) => label);
  return <DocsSitePage page={{
    ...page,
    outline: [
      ...page.outline,
      ...(entry.links.length ? [{ anchor: 'project-links', text: 'Project links', level: 2 }] : []),
      { anchor: 'related-resources', text: 'Related resources', level: 2 },
    ],
    document: {
      ...page.document,
      meta: {
        ...page.document.meta,
        links: [{ label: 'Project website', href: entry.url }],
        frameworks: names,
      },
      presentation: {
        ...page.document.presentation,
        items: {
          ...page.document.presentation?.items,
          frameworks: { region: 'outline.after', variant: 'tags', label: 'Frameworks' },
        },
      },
      nativeView: { module: 'resource-details', layout: 'docs', bodyOnly: true, semantic: true },
    },
    native: {
      default: ({ children }) => <>{children}<ResourceDetails entry={entry} /></>,
    },
  }} />;
}
