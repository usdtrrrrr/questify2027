'use client';

import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  
  if (pathname.startsWith('/quest/')) {
    return null;
  }

  return (
    <div className="w-72 bg-[#4F46E5] text-white flex flex-col border-r border-[#4338CA] shrink-0 justify-between">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <div className="w-6 h-6 bg-[#4F46E5] rounded-md rotate-45"></div>
          </div>
          <h1 className="text-2xl font-black tracking-tight italic">questify</h1>
        </div>
        <nav className="space-y-1">
          <Link href="/" className="flex items-center gap-3 px-3 py-2 bg-[#ffffff20] rounded-lg cursor-pointer hover:bg-[#ffffff30] transition-colors">
            <span className="w-2 h-2 rounded-full bg-[#A5B4FC]"></span>
            <span className="font-semibold text-sm">Dashboard</span>
          </Link>
        </nav>
      </div>

      <div className="p-6 border-t border-[#4338CA]">
        {session ? (
          <div className="flex flex-col gap-2 text-sm">
            <div className="font-bold truncate">{session.user?.email}</div>
            <div className="flex items-center justify-between">
              <span className="bg-[#A5B4FC] text-[#1E1B4B] text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">
                Role: {String(session.user?.role)}
              </span>
              <button onClick={() => signOut()} className="text-xs hover:underline font-semibold text-[#A5B4FC]">
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 text-sm">
            <p className="text-[#A5B4FC]">Not signed in.</p>
            <div className="flex gap-3">
              <Link href="/signin" className="hover:underline font-bold">Sign in</Link>
              <Link href="/signup" className="hover:underline font-bold text-[#A5B4FC]">Sign up</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
