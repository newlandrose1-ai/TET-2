import type { Metadata, Viewport } from 'next';
import './globals.css';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'GREY FILTER | Tank Eat Tank',
  description: 'Stage 1: The Bite Foundation — No Bark, All Bite',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
  },
  openGraph: {
    title: 'GREY FILTER | Tank Eat Tank',
    description: 'Stage 1: The Bite Foundation — No Bark, All Bite',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script src="https://apps.abacus.ai/chatllm/appllm-lib.js" />
      </head>
      <body className="bg-[#1a1a2e] overflow-hidden">
        {children}
      </body>
    </html>
  );
}
