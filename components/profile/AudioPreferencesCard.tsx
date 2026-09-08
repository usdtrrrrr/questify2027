// components/profile/AudioPreferencesCard.tsx — Profile sound effects and feedback toggle card
'use client';

import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function AudioPreferencesCard() {
  const { soundEnabled, toggleSound, testSound } = useSoundEffects();
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm" id="profile-audio-preferences-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <span>{t('gamification.soundSettingsTitle')}</span>
              <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                soundEnabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
              }`}>
                {soundEnabled ? t('gamification.soundActive') : t('gamification.soundMuted')}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-md">
              {t('gamification.soundSettingsDesc')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          {soundEnabled && (
            <button
              type="button"
              onClick={testSound}
              id="test-sound-fx-btn"
              className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('gamification.testSoundBtn')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleSound}
            id="toggle-profile-sound-btn"
            className={`px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer shadow-xs ${
              soundEnabled
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
            }`}
          >
            {soundEnabled ? t('gamification.muteBtn') : t('gamification.enableBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
