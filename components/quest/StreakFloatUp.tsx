// components/quest/StreakFloatUp.tsx — Visual float-up animation component reflecting streak intensity without altering points
'use client';

import { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';

export interface StreakFloatUpProps {
  show: boolean;
  streak: number;
  points?: number;
  triggerKey?: string | number;
  onAnimationEnd?: () => void;
}

export function StreakFloatUp({
  show,
  streak,
  points = 10,
  triggerKey,
  onAnimationEnd
}: StreakFloatUpProps) {
  const [visible, setVisible] = useState(false);
  const [animKey, setAnimKey] = useState<string | number>(0);

  useEffect(() => {
    if (show) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
      setAnimKey(triggerKey || Date.now());
      const timer = setTimeout(() => {
        setVisible(false);
        if (onAnimationEnd) onAnimationEnd();
      }, 1600);
      return () => clearTimeout(timer);
    } else {
      setVisible(false);
    }
  }, [show, triggerKey, onAnimationEnd]);

  if (!visible) return null;

  // Visual intensity tier based on consecutive correct answers (streak)
  // Streak only enhances visual feedback: scale, flame glow, and badge.
  // Points are strictly fixed (+10 pts) with 0 bonus.
  const isSuperStreak = streak >= 4;
  const isHighStreak = streak === 3;
  const isMediumStreak = streak === 2;

  return (
    <div
      key={animKey}
      className="pointer-events-none fixed inset-x-0 top-1/3 z-50 flex items-center justify-center select-none"
      id="streak-float-up-container"
    >
      <div
        className={`flex items-center gap-2 px-4 py-2 rounded-2xl border backdrop-blur-md shadow-2xl transition-all duration-300 animate-in fade-in zoom-in-50 slide-out-to-top-12 fill-mode-forwards ${
          isSuperStreak
            ? 'scale-125 sm:scale-135 bg-gradient-to-r from-amber-500 via-orange-600 to-rose-600 text-white border-amber-300/80 shadow-[0_0_35px_rgba(239,68,68,0.5)]'
            : isHighStreak
            ? 'scale-115 sm:scale-120 bg-orange-500 text-white border-orange-400 shadow-[0_0_25px_rgba(249,115,22,0.4)]'
            : isMediumStreak
            ? 'scale-105 sm:scale-110 bg-amber-500 text-white border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)]'
            : 'scale-100 bg-emerald-600 text-white border-emerald-400/80 shadow-lg'
        }`}
      >
        {/* Streak Flame Badge */}
        {streak >= 2 && (
          <div
            className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-black ${
              isSuperStreak
                ? 'bg-black/30 text-amber-200 border border-amber-300/40'
                : 'bg-black/20 text-white'
            }`}
          >
            <Flame className={`w-3.5 h-3.5 fill-current ${isSuperStreak ? 'animate-bounce text-amber-300' : 'text-amber-200'}`} />
            <span>x{streak}</span>
          </div>
        )}

        {/* Fixed Points Awarded (strictly +10 pts, no streak bonus) */}
        <span className="text-base sm:text-lg font-black tracking-tight drop-shadow-xs">
          +{points} pts
        </span>

        {/* Intensity Flair Text */}
        {isSuperStreak && (
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-200 bg-black/40 px-2 py-0.5 rounded-md">
            ON FIRE! 🔥
          </span>
        )}
      </div>
    </div>
  );
}
