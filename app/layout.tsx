import type {Metadata} from 'next';
import './globals.css'; // Global styles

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
        <div className="w-72 bg-[#4F46E5] text-white flex flex-col border-r border-[#4338CA] shrink-0">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
                <div className="w-6 h-6 bg-[#4F46E5] rounded-md rotate-45"></div>
              </div>
              <h1 className="text-2xl font-black tracking-tight italic">questify</h1>
            </div>
            <nav className="space-y-1">
              <div className="flex items-center gap-3 px-3 py-2 bg-[#ffffff20] rounded-lg cursor-default">
                <span className="w-2 h-2 rounded-full bg-[#A5B4FC]"></span>
                <span className="font-semibold text-sm">Dashboard</span>
              </div>
            </nav>
          </div>
        </div>
        <main className="flex-1 flex flex-col p-8 overflow-y-auto">
          {children}
        </main>
      </body>
    </html>
  );
}
