'use client';

import { ShieldCheck, KeyRound, Sparkles, BookOpen, FileQuestion, Users, Shield, Check, Lock } from 'lucide-react';
import { getRolePermissions } from '@/lib/rolePermissions';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface RoleCapabilitiesCardProps {
  role: string;
}

export function RoleCapabilitiesCard({ role }: RoleCapabilitiesCardProps) {
  const { t } = useLanguage();
  const rolePermissions = getRolePermissions(role);

  const getCapabilityIcon = (id: string) => {
    switch (id) {
      case 'taking_quests':
        return <Sparkles className="w-4 h-4 text-indigo-600" />;
      case 'creating_publishing_tests':
        return <BookOpen className="w-4 h-4 text-amber-600" />;
      case 'question_bank_management':
        return <FileQuestion className="w-4 h-4 text-purple-600" />;
      case 'user_management':
        return <Users className="w-4 h-4 text-blue-600" />;
      default:
        return <Shield className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm" id="access-permissions-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900" id="access-permissions-heading">
              {t('profile.accessHeading')}
            </h2>
            <p className="text-xs text-slate-500">{rolePermissions.description}</p>
          </div>
        </div>
        <div className="self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg border border-slate-200" id="access-permissions-badge">
            <KeyRound className="w-3.5 h-3.5 text-slate-500" />
            {rolePermissions.badgeLabel}
          </span>
        </div>
      </div>

      {/* Permissions List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5" id="permissions-grid">
        {rolePermissions.capabilities.map((cap) => (
          <div
            key={cap.id}
            id={`permission-item-${cap.id}`}
            className={`p-4 rounded-2xl border transition-colors flex flex-col justify-between gap-3 ${
              cap.allowed
                ? 'bg-emerald-50/40 border-emerald-200/80'
                : 'bg-slate-50/70 border-slate-200/70 opacity-75'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    cap.allowed ? 'bg-white shadow-2xs' : 'bg-slate-200/60'
                  }`}
                >
                  {getCapabilityIcon(cap.id)}
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    {cap.title}
                  </h3>
                  <p className="text-xs text-slate-600 font-normal mt-0.5 leading-relaxed">
                    {cap.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-black/5 text-[11px]">
              <span className="text-slate-500 font-medium">{t('profile.accessStatus')}</span>
              {cap.allowed ? (
                <span
                  id={`permission-status-${cap.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-100/80 text-emerald-800 font-bold border border-emerald-200"
                >
                  <Check className="w-3 h-3 text-emerald-700 stroke-[3]" />
                  {t('profile.granted')}
                </span>
              ) : (
                <span
                  id={`permission-status-${cap.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-200/80 text-slate-600 font-semibold border border-slate-300/80"
                >
                  <Lock className="w-3 h-3 text-slate-400" />
                  {t('profile.restricted')}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
