import { notFound } from 'next/navigation';
import { DocsSitePage } from '../../../components/docs-page';
import { resourceDocs } from '../../../lib/resource-docs';
import { resources } from '../../../lib/resource-content';
import { frameworks } from '../../../lib/resources';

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
  const names = frameworks.filter(({ id }) => entry.frameworks.includes(id)).map(({ label }) => label);
  return <DocsSitePage page={{
    ...page,
    document: {
      ...page.document,
      meta: {
        ...page.document.meta,
        links: [
          { label: 'Project website', href: entry.url },
          ...entry.links.map(({ label, url }) => ({ label, href: url })),
        ],
        ...(names.length ? { frameworks: names.join(' · ') } : {}),
      },
      showMetadata: names.length ? ['frameworks'] : [],
    },
  }} />;
}
