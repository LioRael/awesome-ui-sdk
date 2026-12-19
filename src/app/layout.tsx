import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/geist';
import '@docs-sdk-dev/next/styles.css';
import { appearanceScript } from '@docs-sdk-dev/react/theme';
import { themeTokenStyles } from '@docs-sdk-dev/core/theme/css';
import { resolveTheme } from '@docs-sdk-dev/core/theme';
import './globals.css';
import { AgentBridge } from '../components/agent-bridge';
import { siteDescription, siteTitle, siteUrl } from '../lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  alternates: { canonical: '/' },
  robots: { index: process.env.VERCEL_ENV !== 'preview', follow: process.env.VERCEL_ENV !== 'preview' },
  openGraph: {
    type: 'website',
    siteName: 'Awesome UI SDK',
    title: siteTitle,
    description: siteDescription,
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: siteTitle, description: siteDescription },
  icons: { icon: 'data:,' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f2e8' },
    { media: '(prefers-color-scheme: dark)', color: '#1d1e1c' },
  ],
};

const migrateAppearance = `try{const storage=localStorage,previous=storage.getItem('awesome-ui-sdk-theme');if(!storage.getItem('docs-sdk:appearance')&&(previous==='dark'||previous==='light'))storage.setItem('docs-sdk:appearance',previous)}catch{}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-docs-preset="default" data-docs-renderer="react" data-docs-theme-scope="" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: migrateAppearance + appearanceScript }} />
        <style>{themeTokenStyles(resolveTheme())}</style>
      </head>
      <body>{children}<AgentBridge /></body>
    </html>
  );
}
