import React from 'react';

export default function AdminTestsLoading() {
  return (
    <div className="space-y-6 pb-12 animate-pulse" id="admin-tests-loading-skeleton">
      {/* 1. Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-56 bg-slate-200 rounded-xl" />
          <div className="h-4 w-72 bg-slate-100 rounded-lg" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 w-28 bg-slate-200 rounded-xl" />
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        </div>
      </div>

      {/* 2. Key Stats Bar Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-20 bg-slate-100 border border-slate-200/60 rounded-2xl p-3.5 space-y-2">
            <div className="h-3 w-16 bg-slate-200 rounded" />
            <div className="h-6 w-12 bg-slate-200 rounded-lg" />
          </div>
        ))}
      </div>

      {/* 3. Filter Bar Skeleton */}
      <div className="h-14 bg-slate-100 border border-slate-200/60 rounded-2xl p-2.5 flex items-center gap-3">
        <div className="h-9 flex-1 bg-slate-200 rounded-xl" />
        <div className="h-9 w-28 bg-slate-200 rounded-xl hidden sm:block" />
        <div className="h-9 w-28 bg-slate-200 rounded-xl hidden sm:block" />
        <div className="h-9 w-24 bg-slate-200 rounded-xl hidden md:block" />
      </div>

      {/* 4. Tests Cards Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-2xs">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-20 bg-slate-200 rounded-md" />
                <div className="h-5 w-4/5 bg-slate-200 rounded-lg" />
              </div>
              <div className="h-8 w-8 bg-slate-100 rounded-xl shrink-0" />
            </div>

            <div className="space-y-2">
              <div className="h-3 w-full bg-slate-100 rounded" />
              <div className="h-3 w-3/4 bg-slate-100 rounded" />
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <div className="h-4 w-24 bg-slate-100 rounded" />
              <div className="h-8 w-20 bg-slate-200 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
