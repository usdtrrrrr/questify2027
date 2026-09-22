import React from 'react';

export default function AdminGroupsLoading() {
  return (
    <div className="space-y-6 pb-12 animate-pulse" id="admin-groups-loading-skeleton">
      {/* 1. Header Toolbar Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-slate-200 rounded-xl" />
          <div className="h-4 w-64 bg-slate-100 rounded-lg" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 w-24 bg-slate-100 rounded-xl" />
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        </div>
      </div>

      {/* 2. Filter & Search Bar Skeleton */}
      <div className="bg-slate-100 border border-slate-200/60 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="h-10 flex-1 min-w-[220px] bg-slate-200 rounded-xl" />
        <div className="flex items-center gap-2">
          <div className="h-10 w-10 bg-slate-200 rounded-xl" />
          <div className="h-10 w-10 bg-slate-200 rounded-xl" />
        </div>
      </div>

      {/* 3. Groups Grid Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-2xs">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 flex-1">
                <div className="h-5 w-3/4 bg-slate-200 rounded-lg" />
                <div className="h-3.5 w-1/2 bg-slate-100 rounded" />
              </div>
              <div className="h-8 w-8 bg-slate-100 rounded-xl shrink-0" />
            </div>

            <div className="space-y-2">
              <div className="h-3 w-full bg-slate-100 rounded" />
              <div className="h-3 w-4/5 bg-slate-100 rounded" />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="h-6 w-28 bg-slate-100 rounded-full" />
              <div className="flex gap-1.5">
                <div className="h-8 w-8 bg-slate-100 rounded-lg" />
                <div className="h-8 w-8 bg-slate-100 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
