'use client';

import { usePathname } from 'next/navigation';

export function Sidebar() {
  const pathname = usePathname();
  
  if (pathname.startsWith('/quest/')) {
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
          <div className="flex items-center gap-3 px-3 py-2 bg-[#ffffff20] rounded-lg cursor-default">
            <span className="w-2 h-2 rounded-full bg-[#A5B4FC]"></span>
            <span className="font-semibold text-sm">Dashboard</span>
          </div>
        </nav>
      </div>
    </div>
  );
}
