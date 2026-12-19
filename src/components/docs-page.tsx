import Link from 'next/link';
import { SearchDialog, ThemeSwitcher } from '@docs-sdk-dev/react/client';
import { pageActionsTheme } from '@docs-sdk-dev/react/page-actions';
import '@docs-sdk-dev/react/page-actions.css';
import './docs-page.css';
import { DocsPage, type PresentedPage } from '@docs-sdk-dev/react/server';

const readerActions = pageActionsTheme({
  markdown: (route) => route.startsWith('/resources') ? '/api/markdown' + route.replace(/\/$/, '') : undefined,
  targets: ['copy', 'markdown'],
  placement: 'outline',
});

export function DocsSitePage({ page }: { page: PresentedPage }) {
  return (
    <DocsPage
      page={page}
      theme={readerActions}
      siteTitle="Awesome UI SDK"
      link={(props) => <Link {...props} />}
      search={<SearchDialog endpoint="/api/search" />}
      footerAppearance={
        <div className="appearance footer-appearance" data-docs-react-appearance="">
          <ThemeSwitcher />
        </div>
      }
    />
  );
}
