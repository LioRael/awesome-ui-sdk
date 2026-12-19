import { notFound } from 'next/navigation';
import { renderLandingHero } from '@docs-sdk-dev/site/landing';
import '@docs-sdk-dev/site/landing.css';
import './landing.css';
import { DocsSitePage } from '../components/docs-page';
import { resourceDocs } from '../lib/resource-docs';

const legacyCatalogue = `(()=>{const u=new URL(location.href), m=/^#resource-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(u.hash); if(m){location.replace('/resources/'+m[1]);return}if(u.hash==='#directory'||['q','category','framework'].some(k=>u.searchParams.has(k)))location.replace('/resources'+u.search)})()`;
const hero = renderLandingHero({
  layout: 'index',
  title: 'Awesome UI SDK',
  description: 'A curated directory of libraries, adapters, tools, and examples built with Vercel’s UI SDK.',
  actions: [
    { label: 'Browse the registry', description: 'Explore every resource and open its documentation page.', href: '/resources', icon: 'book' },
    { label: 'UI SDK documentation', description: 'Learn about the primitives behind these projects.', href: 'https://ui-sdk.dev/', icon: 'cube', indicator: 'external' },
    { label: 'Contribute a resource', description: 'Add a project to the community catalogue.', href: 'https://github.com/LioRael/awesome-ui-sdk/blob/main/CONTRIBUTING.md', icon: 'github' },
  ],
});

export default async function HomePage() {
  const page = await resourceDocs.getPage([]);
  if (!page) notFound();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: legacyCatalogue }} />
      <DocsSitePage page={page} landing={<div data-docs-islands-landing="" dangerouslySetInnerHTML={{ __html: hero }} />} />
    </>
  );
}
