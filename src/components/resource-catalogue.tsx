import Link from 'next/link';
import { Cards, Heading } from '@docs-sdk-dev/react/content';
import type { CatalogueEntry } from '../lib/catalogue';
import { groupResources, supportedFrameworks } from '../lib/resources';

export function ResourceCatalogue({
  entries,
  filtered,
}: {
  entries: CatalogueEntry[];
  filtered: boolean;
}) {
  if (entries.length === 0) return (
    <div className="prose">
      <p>No resources match these filters. <Link href="/resources">Clear filters</Link>.</p>
    </div>
  );

  return <div className="prose">
    {!filtered && <p>Browse all {entries.length} resources. Filter by category or framework, or select a project to see its details.</p>}
    {groupResources(entries).map(({ category, entries: resources }) => (
      <section key={category.id} aria-labelledby={category.id}>
        <Heading.Root depth={2} anchor={category.id}>{category.heading}</Heading.Root>
        <Cards.Root>
          {resources.map((entry) => {
            const names = supportedFrameworks(entry).map(({ label }) => label);
            return <Cards.Item key={entry.id}>
              <Cards.Link href={`/resources/${entry.id}`}>{entry.name}</Cards.Link>
              <p>{entry.description}</p>
              {names.length > 0 && <small>{names.join(' · ')}</small>}
            </Cards.Item>;
          })}
        </Cards.Root>
      </section>
    ))}
  </div>;
}

export function ResourceDetails({ entry }: { entry: CatalogueEntry }) {
  const category = groupResources([entry])[0]!.category;
  return <div className="prose">
    {entry.links.length > 0 && <>
      <Heading.Root depth={2} anchor="project-links">Project links</Heading.Root>
      <Cards.Root>
        {entry.links.map(({ label, url }) => (
          <Cards.Item key={`${label}:${url}`}>
            <Cards.Link href={url} target="_blank" rel="noopener noreferrer">{label}</Cards.Link>
            <p>{new URL(url).hostname}</p>
          </Cards.Item>
        ))}
      </Cards.Root>
    </>}
    <Heading.Root depth={2} anchor="related-resources">Related resources</Heading.Root>
    <p><Link href={`/resources?category=${category.id}`}>Browse more {category.heading.toLowerCase()}</Link>.</p>
  </div>;
}
