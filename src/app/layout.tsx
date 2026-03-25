import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { RadioProvider } from '@/components/RadioProvider';
import { PlayerBar } from '@/components/player/PlayerBar';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Kora — Live Radio Nigeria',
  description: 'Every station. One beautiful app. Stream Nigerian radio stations live with a premium Spotify-grade experience.',
  keywords: ['Nigeria', 'radio', 'live streaming', 'Afrobeats', 'Lagos', 'music'],
  openGraph: {
    title: 'Kora — Live Radio Nigeria',
    description: 'Every station. One beautiful app.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#121212',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="bg-[var(--kora-bg)] text-[var(--kora-text)] antialiased font-sans min-h-screen">
        <RadioProvider>
          {children}
          <PlayerBar />
        </RadioProvider>
      </body>
    </html>
  );
}
