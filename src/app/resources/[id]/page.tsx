import { notFound } from 'next/navigation';
import { DocumentContent } from '@docs-sdk-dev/react/server';
import { InkDetail } from '../../../components/atlas/ink-detail';
import { ThemeButton } from '../../../components/theme-button';
import { categories, frameworks } from '../../../lib/resources';
import styles from './entry.module.css';
import { pilotIds } from '../../../lib/pilot';
import { resources } from '../../../lib/resource-content';
import { resourceDocs } from '../../../lib/resource-docs';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [...pilotIds].map((id) => ({ id }));
}
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (!pilotIds.has(id)) return {};
  const metadata = await resourceDocs.getMetadata(['resources', id]);
  return process.env.VERCEL_ENV === 'preview' ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}
export default async function ResourcePage({ params }: Props) {
  const { id } = await params;
  const entry = pilotIds.has(id) ? resources.find((resource) => resource.id === id) : undefined;
  if (!entry) notFound();
  const page = await resourceDocs.getPage(['resources', id]);
  if (!page) notFound();
  const category = categories.find(({ id }) => id === entry.category)!;
  const runtimes = frameworks.filter(({ id }) => entry.frameworks.includes(id));
  const projectHost = new URL(entry.url).hostname.replace(/^www\./, '');
  const categoryIcon = entry.category === 'showcases' ? 'play' : 'shelf';
  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <a href="/" className="wordmark" aria-label="Awesome UI SDK home">awesome <span>/</span> ui sdk</a>
          <nav className="nav" aria-label="Main navigation">
            <a href={`/#resource-${id}`} className={styles.link}>Back to registry</a>
            <ThemeButton />
          </nav>
        </div>
      </header>
      <main id="main" className={`wrap ${styles.entry}`}>
        <article>
          <header className={styles.heading}>
            <p className={`chapter-heading ${styles.category}`}><InkDetail kind={categoryIcon} />{category.heading}</p>
            <h1>{page.document.title}</h1>
            <p className={styles.lead}>{entry.description}</p>
          </header>
          <div className={styles.columns}>
            <section className={styles.reading} aria-labelledby="integration-title">
              <h2 id="integration-title" className="group-title">How it uses UI SDK</h2>
              <div className={styles.prose}><DocumentContent document={page.document} /></div>
            </section>
            <aside aria-label="Project information" className={styles.notes}>
              <h2 className="group-title">Project index</h2>
              <dl>
                {runtimes.length > 0 && (
                  <div><dt>Framework</dt><dd>{runtimes.map(({ label }) => label).join(' · ')}</dd></div>
                )}
                <div><dt>Website</dt><dd><a className={styles.link} href={entry.url}>{projectHost}<ExternalArrow /></a></dd></div>
              </dl>
              {entry.links.length > 0 && (
                <section aria-labelledby="project-links">
                  <h2 id="project-links" className="group-title">Reference links</h2>
                  <ul className={styles.references}>{entry.links.map(({ label, url }) => (
                    <li key={url}><a className={styles.link} href={url}>{label}<ExternalArrow /></a></li>
                  ))}</ul>
                </section>
              )}
            </aside>
          </div>
        </article>
      </main>
      <footer className="wrap site-footer">
        <InkDetail kind="rule" />
        <span>Awesome UI SDK · Independent community registry</span>
        <nav aria-label="Registry links"><a href={`/#resource-${id}`}>Registry</a></nav>
      </footer>
    </>
  );
}

function ExternalArrow() {
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.25"><path d="M4 12 12 4M5 4h7v7" /></svg>;
}
