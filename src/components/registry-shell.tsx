import type { ReactNode } from 'react';
import { DocsPage, defineTheme, type PresentedPage } from '@docs-sdk-dev/react/server';
import { ThemeSwitcher } from '@docs-sdk-dev/react/client';

const repo = 'https://github.com/LioRael/awesome-ui-sdk';
const theme = defineTheme({
  Sidebar: null,
  Outline: null,
  Pagination: null,
  slots: { 'header.navigation': null },
});

export function RegistryShell({ page, home = false, backHref = '/#directory', children }: {
  page: PresentedPage;
  home?: boolean;
  backHref?: string;
  children: ReactNode;
}) {
  return (
    <DocsPage
      siteTitle="Awesome UI SDK"
      surface="page"
      page={{
        ...page,
        document: {
          ...page.document,
          presentation: {
            ...page.document.presentation,
            layout: home ? 'home' : 'full',
            sidebar: false,
          },
        },
        native: { default: () => children },
      }}
      theme={theme}
      chrome={{ header: 'top' }}
      articleAttributes={{ 'data-awesome-catalogue': '' }}
      headerActions={
        <>
          <nav aria-label="Main navigation" className="awesome-header-links">
            <a href={backHref} aria-label={home ? 'Registry' : 'Back to registry'}>
              <span className="awesome-registry-wide">{home ? 'Registry' : 'Back to registry'}</span>
              <span className="awesome-registry-short">Registry</span>
            </a>
            <a href="https://ui-sdk.dev/" className="awesome-header-secondary">UI SDK</a>
            <a href={repo} className="awesome-header-secondary">GitHub</a>
            <a href={`${repo}/blob/main/CONTRIBUTING.md`} className="awesome-header-secondary">Submit a resource</a>
          </nav>
          <div data-docs-react-appearance=""><ThemeSwitcher /></div>
        </>
      }
    />
  );
}
