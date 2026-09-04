'use client';

import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <h2 className="text-3xl font-black text-[#1E1B4B] mb-2">404 - Page Not Found</h2>
      <p className="text-gray-500 mb-6 max-w-md">
        The page or quest you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="px-5 py-2.5 bg-[#4F46E5] text-white text-sm font-bold rounded-xl shadow-sm hover:bg-[#4338CA] transition-colors"
      >
        Return Home
      </Link>
    </div>
  );
}
