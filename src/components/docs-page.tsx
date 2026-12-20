import Link from 'next/link';
import { SearchDialog, ThemeSwitcher } from '@docs-sdk-dev/react/client';
import { pageActionsTheme } from '@docs-sdk-dev/react/page-actions';
import '@docs-sdk-dev/react/page-actions.css';
import { DocsPage, type PresentedPage } from '@docs-sdk-dev/react/server';
import { composeThemes, defineTheme } from '@docs-sdk-dev/react/theme';
import { CatalogueDimensions } from './catalogue-dimensions';
import './docs-page.css';

const readerActions = pageActionsTheme({
  markdown: (route) => route.startsWith('/resources') ? '/api/markdown' + route.replace(/\/$/, '') : undefined,
  targets: ['copy', 'markdown'],
  placement: 'outline',
});

type Selection = Parameters<typeof CatalogueDimensions>[0]['current'];

export function DocsSitePage({ page, dimensions }: { page: PresentedPage; dimensions?: Selection }) {
  const theme = composeThemes(readerActions, defineTheme({
    slots: {
      'outline.after': () => (
        <div className="appearance awesome-outline-appearance" data-docs-react-appearance="">
          <ThemeSwitcher />
        </div>
      ),
      'navigation.filters': () => <CatalogueDimensions current={dimensions} />,
      'navigation.drawer': () => (
        <div className="docs-navigation-filters" data-docs-nav="drawer-filters">
          <CatalogueDimensions current={dimensions} />
        </div>
      ),
    },
  }));
  return (
    <DocsPage
      page={page}
      theme={theme}
      siteTitle="Awesome UI SDK"
      link={(props) => <Link {...props} />}
      search={<SearchDialog endpoint="/api/search" />}
    />
  );
}
