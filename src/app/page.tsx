import { renderLandingHero } from '@docs-sdk-dev/site/landing';
import '@docs-sdk-dev/site/landing.css';
import './landing.css';
import { readShowcaseProjections } from '../lib/showcase-projections';
import { resources } from '../lib/resource-content';
import { resourceShowcase } from '../lib/resource-showcase';
import { LandingShaders } from '../components/landing-shaders';

const legacyCatalogue = `(()=>{const u=new URL(location.href), m=/^#resource-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(u.hash); if(m){location.replace('/resources/'+m[1]);return}if(u.hash==='#directory'||['q','category','framework'].some(k=>u.searchParams.has(k)))location.replace('/resources'+u.search)})()`;
const hero = renderLandingHero({
  layout: 'mark',
  title: 'Awesome UI SDK',
  description: 'A curated directory of libraries, adapters, tools, and examples built with Vercel’s UI SDK.',
  logo: { src: '/awesome-mark.svg' },
  visual: { src: '/awesome-mark.svg', alt: '' },
  actions: [
    { label: 'Browse resources', href: '/resources', icon: 'arrow' },
    { label: 'UI SDK docs', href: 'https://ui-sdk.dev/' },
    { label: 'GitHub', href: 'https://github.com/LioRael/awesome-ui-sdk', icon: 'github' },
  ],
});

export default async function HomePage() {
  const projections = await readShowcaseProjections();
  return (
    <main data-docs-islands-landing="">
      <script dangerouslySetInnerHTML={{ __html: legacyCatalogue }} />
      <div className="landing-hero-slot" dangerouslySetInnerHTML={{ __html: resourceShowcase(hero, resources) }} />
      <LandingShaders projections={projections} />
    </main>
  );
}
