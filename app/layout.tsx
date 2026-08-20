import type {Metadata} from 'next';
import './globals.css'; // Global styles
import { Sidebar } from '@/components/Sidebar';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'My Google AI Studio App',
  description: 'An application built with Google AI Studio.',
  openGraph: {
    title: 'My Google AI Studio App',
    description: 'An application built with Google AI Studio.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'My Google AI Studio App',
    description: 'An application built with Google AI Studio.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className="h-full">
      <body suppressHydrationWarning className="h-full m-0 flex overflow-hidden font-sans bg-[#F9FAFB]">
        <Providers>
          <Sidebar />
          <main className="flex-1 flex flex-col p-8 overflow-y-auto">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
