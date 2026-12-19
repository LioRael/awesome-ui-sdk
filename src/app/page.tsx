import { notFound } from 'next/navigation';
import { RegistryShell } from '../components/registry-shell';
import { resourceDocs } from '../lib/resource-docs';
import { ResourceDirectory } from '../components/resource-directory';
import { resources } from '../lib/resource-content';
import { categories } from '../lib/resources';
import { siteDescription, siteUrl } from '../lib/site';

export default async function HomePage() {
  const page = await resourceDocs.getPage([]);
  if (!page) notFound();
  const collection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Awesome UI SDK',
    url: siteUrl,
    description: siteDescription,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: resources.length,
      itemListElement: categories.flatMap((category) => resources.filter((resource) => resource.category === category.id)).map((resource, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: { '@type': 'WebPage', name: resource.name, url: resource.url, description: resource.description },
      })),
    },
  };

  return (
    <>
      <RegistryShell page={page} home>
        <ResourceDirectory resources={resources} />
      </RegistryShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collection).replace(/</g, '\\u003c') }} />
    </>
  );
}
