import type { Metadata } from 'next';
import { Fraunces, Inter, Sora, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

// Premium pairing: Fraunces is a sophisticated editorial display serif for
// headings/wordmarks, Inter is a highly legible modern sans for everything
// else — deliberately not the default system-ui look. Sora is the Vernex
// brand/logo typeface, loaded app-wide so it's available (via the
// `font-brand` Tailwind class) for the CRM board's stage headings. Space
// Grotesk is reserved for the Finance page's gross-profit figure (via
// `font-display`) — a distinct, bolder display face for that one focal
// numeral.
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  weight: ['500', '600', '700', '900'],
  style: ['normal', 'italic'],
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  display: 'swap',
  weight: ['600', '700', '800'],
});

// Reserved for the Finance page's gross-profit figure (see
// GrossProfitScreen.tsx's `font-display` class) — a bold geometric display
// face distinct from the brand/heading/body fonts above.
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
  weight: ['600', '700'],
});

export const metadata: Metadata = {
  title: 'Vernex CRM Board',
  description: 'Internal pipeline board and income statement for the Vernex team.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable} ${sora.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen font-sans">
        {/* Applies the persisted board theme to <html> before first paint so
            there's no flash of the default theme on reload. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('vernex-board-theme');" +
              "if(t==='red'||t==='green'||t==='blue'||t==='batman'){" +
              "document.documentElement.setAttribute('data-theme',t);}}catch(e){}",
          }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
