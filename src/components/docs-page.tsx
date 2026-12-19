import Link from 'next/link';
import type { ReactNode } from 'react';
import { SearchDialog, ThemeSwitcher } from '@docs-sdk-dev/react/client';
import { pageActionsTheme } from '@docs-sdk-dev/react/page-actions';
import '@docs-sdk-dev/react/page-actions.css';
import { DocsPage, type PresentedPage } from '@docs-sdk-dev/react/server';

const readerActions = pageActionsTheme({
  markdown: (route) => route.startsWith('/resources') ? '/api/markdown' + route.replace(/\/$/, '') : undefined,
  targets: ['copy', 'markdown'],
  placement: 'outline',
});

export function DocsSitePage({ page, landing }: { page: PresentedPage; landing?: ReactNode }) {
  const doc: PresentedPage = landing ? {
    ...page,
    document: { ...page.document, presentation: { ...page.document.presentation, layout: 'full' as const, sidebar: false } },
    native: { default: () => landing },
  } : page;
  return (
    <DocsPage
      page={doc}
      theme={landing ? undefined : readerActions}
      siteTitle="Awesome UI SDK"
      link={(props) => <Link {...props} />}
      search={<SearchDialog endpoint="/api/search" />}
      footer={
        <footer className="site-footer" data-slot="docs-footer">
          <div className="appearance footer-appearance"><ThemeSwitcher /></div>
        </footer>
      }
    />
  );
}
