'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Wrench, ShieldAlert, Mail, Clock, Lock, LogIn } from 'lucide-react';
import Link from 'next/link';

interface SiteConfigData {
  maintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  maintenanceAllowedRoles: string[];
  maintenanceEstimatedEndTime?: string;
  supportEmail: string;
  siteName: string;
}

export function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const { data: session, status: authStatus } = useSession();
  const [config, setConfig] = useState<SiteConfigData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/site-config')
      .then((res) => res.json())
      .then((data) => {
        setConfig(data);
      })
      .catch((e) => {
        console.error('Failed to check maintenance mode status', e);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading || authStatus === 'loading') {
    return <>{children}</>;
  }

  const isMaintenance = Boolean(config?.maintenanceMode);
  const userRole = (session?.user as any)?.role || 'guest';
  const allowedRoles = config?.maintenanceAllowedRoles || ['admin'];
  const hasBypass = allowedRoles.includes(userRole);

  // If maintenance is NOT active, render normal children
  if (!isMaintenance) {
    return <>{children}</>;
  }

  // If user has bypass access (e.g. Admin or Allowed Role), show children with a top warning pill
  if (hasBypass) {
    return (
      <div className="relative flex-1 flex flex-col">
        {/* Admin Maintenance Bypass Notice Banner */}
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-between border-b border-amber-600 shadow-xs">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-950 shrink-0" />
              <span>
                <strong>Maintenance Mode Active:</strong> Public access is blocked. You have administrative bypass access.
              </span>
            </div>
            <Link
              href="/admin/settings"
              className="bg-slate-950 text-white hover:bg-slate-800 px-2.5 py-1 rounded text-[11px] uppercase tracking-wider font-extrabold transition-colors cursor-pointer shrink-0"
            >
              Manage Settings
            </Link>
          </div>
        </div>
        {children}
      </div>
    );
  }

  // Otherwise, lock the screen and display the Maintenance Portal
  return (
    <div className="min-h-[75vh] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-xl w-full bg-white rounded-3xl border border-gray-200 shadow-xl p-8 sm:p-10 text-center relative overflow-hidden">
        {/* Decorative Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-500 via-indigo-600 to-rose-500"></div>

        {/* Icon & Status */}
        <div className="w-16 h-16 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xs">
          <Wrench className="w-8 h-8 text-amber-600 animate-pulse" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-4">
          <span className="w-2 h-2 rounded-full bg-amber-600 animate-ping"></span>
          Scheduled Maintenance
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] mb-3 tracking-tight">
          {config?.maintenanceTitle || 'System Under Maintenance'}
        </h1>

        <p className="text-sm text-gray-600 leading-relaxed mb-6">
          {config?.maintenanceMessage ||
            'We are currently upgrading server systems and database performance. Quest tests and submissions will resume shortly.'}
        </p>

        {config?.maintenanceEstimatedEndTime && (
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 mb-6 text-left flex items-center gap-3">
            <Clock className="w-5 h-5 text-indigo-600 shrink-0" />
            <div>
              <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Estimated Return</div>
              <div className="text-xs sm:text-sm font-bold text-gray-800">
                {new Date(config.maintenanceEstimatedEndTime).toLocaleString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZoneName: 'short'
                })}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {config?.supportEmail && (
            <a
              href={`mailto:${config.supportEmail}?subject=Maintenance%20Inquiry`}
              className="w-full sm:w-auto px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Mail className="w-4 h-4 text-gray-500" />
              <span>Contact Support ({config.supportEmail})</span>
            </a>
          )}

          {!session && (
            <Link
              href="/auth/signin"
              className="w-full sm:w-auto px-5 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-2xs"
            >
              <LogIn className="w-4 h-4" />
              <span>Admin / Staff Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
