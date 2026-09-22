import React from 'react';

export default function AdminUsersLoading() {
  return (
    <div className="space-y-6 pb-12 animate-pulse" id="admin-users-loading-skeleton">
      {/* 1. Overview Metric Bar Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-slate-100 border border-slate-200/60 rounded-2xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 bg-slate-200 rounded" />
              <div className="h-7 w-7 bg-slate-200 rounded-lg" />
            </div>
            <div className="h-6 w-14 bg-slate-200 rounded-lg" />
          </div>
        ))}
      </div>

      {/* 2. Search & Filter Bar Skeleton */}
      <div className="bg-slate-100 border border-slate-200/60 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="h-10 flex-1 min-w-[220px] bg-slate-200 rounded-xl" />
        <div className="flex items-center gap-3">
          <div className="h-10 w-32 bg-slate-200 rounded-xl hidden sm:block" />
          <div className="h-10 w-32 bg-slate-200 rounded-xl" />
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        </div>
      </div>

      {/* 3. User Table Skeleton */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
        {/* Table Header */}
        <div className="h-12 bg-slate-50 border-b border-slate-200/80 px-6 flex items-center justify-between gap-4">
          <div className="h-4 w-32 bg-slate-200 rounded" />
          <div className="h-4 w-24 bg-slate-200 rounded hidden sm:block" />
          <div className="h-4 w-20 bg-slate-200 rounded hidden md:block" />
          <div className="h-4 w-24 bg-slate-200 rounded" />
          <div className="h-4 w-20 bg-slate-200 rounded text-right" />
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-slate-100 p-2 space-y-1">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-16 px-4 flex items-center justify-between gap-4 rounded-xl hover:bg-slate-50/50">
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                <div className="h-10 w-10 bg-slate-200 rounded-full shrink-0" />
                <div className="space-y-1.5 flex-1 max-w-sm">
                  <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  <div className="h-3 w-1/2 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="h-6 w-24 bg-slate-100 rounded-full hidden sm:block" />
              <div className="h-6 w-20 bg-slate-100 rounded-full hidden md:block" />
              <div className="h-4 w-28 bg-slate-100 rounded" />
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 bg-slate-100 rounded-lg" />
                <div className="h-8 w-8 bg-slate-100 rounded-lg" />
              </div>
            </div>
          ))}
        </div>

        {/* Pagination Footer */}
        <div className="h-14 border-t border-slate-100 px-6 flex items-center justify-between bg-slate-50/50">
          <div className="h-4 w-32 bg-slate-200 rounded" />
          <div className="flex gap-2">
            <div className="h-8 w-20 bg-slate-200 rounded-lg" />
            <div className="h-8 w-20 bg-slate-200 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
