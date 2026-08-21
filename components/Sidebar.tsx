'use client';

import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';

export function Sidebar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  
  if (pathname?.startsWith('/quest/')) {
    return null;
  }

  return (
    <div className="w-72 bg-[#4F46E5] text-white flex flex-col border-r border-[#4338CA] shrink-0">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <div className="w-6 h-6 bg-[#4F46E5] rounded-md rotate-45"></div>
          </div>
          <h1 className="text-2xl font-black tracking-tight italic">questify</h1>
        </div>

        <nav className="space-y-1">
          <Link href="/" className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${pathname === '/' ? 'bg-[#ffffff20] cursor-default' : 'hover:bg-[#ffffff10]'}`}>
            <span className={`w-2 h-2 rounded-full ${pathname === '/' ? 'bg-[#A5B4FC]' : 'bg-transparent'}`}></span>
            <span className="font-semibold text-sm">Dashboard</span>
          </Link>
          {(session?.user as any)?.role === 'admin' && (
            <Link href="/admin" className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${pathname?.startsWith('/admin') ? 'bg-[#ffffff20] cursor-default' : 'hover:bg-[#ffffff10]'}`}>
              <span className={`w-2 h-2 rounded-full ${pathname?.startsWith('/admin') ? 'bg-[#A5B4FC]' : 'bg-transparent'}`}></span>
              <span className="font-semibold text-sm">Admin Panel</span>
            </Link>
          )}
          {((session?.user as any)?.role === 'admin' || (session?.user as any)?.role === 'educator') && (
            <Link href="/educator" className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${pathname?.startsWith('/educator') ? 'bg-[#ffffff20] cursor-default' : 'hover:bg-[#ffffff10]'}`}>
              <span className={`w-2 h-2 rounded-full ${pathname?.startsWith('/educator') ? 'bg-[#A5B4FC]' : 'bg-transparent'}`}></span>
              <span className="font-semibold text-sm">Educator Dashboard</span>
            </Link>
          )}
        </nav>
      </div>

      <div className="mt-auto p-6 border-t border-[#4338CA]">
        {status === 'loading' ? (
          <div className="text-sm text-[#A5B4FC] animate-pulse">Loading...</div>
        ) : session?.user ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col">
              <span className="text-sm font-bold truncate" title={session.user.email || ''}>
                {session.user.email}
              </span>
              <div className="mt-2 flex items-center">
                <span className="px-2 py-0.5 bg-[#FCD34D] text-[#1E1B4B] text-[10px] font-black uppercase tracking-wider rounded-md">
                  {(session.user as any).role || 'User'}
                </span>
              </div>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/' })}
              className="text-left text-sm font-semibold text-[#A5B4FC] hover:text-white transition-colors"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Link 
              href="/signin" 
              className="px-4 py-2 bg-white text-[#4F46E5] text-sm font-black text-center rounded-xl hover:bg-opacity-90 transition-colors"
            >
              Sign In
            </Link>
            <Link 
              href="/signup" 
              className="px-4 py-2 bg-transparent text-white border border-[#A5B4FC] text-sm font-black text-center rounded-xl hover:bg-[#ffffff10] transition-colors"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
