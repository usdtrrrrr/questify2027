/**
 * StatCard Component
 *
 * Displays a single administrative metric or KPI card within the dashboard grid.
 *
 * Props:
 * - label: Category or descriptor label for the metric.
 * - value: Quantitative value or statistic to display in monospace font.
 * - icon: Lucide icon element for visual classification.
 * - subText: Optional contextual text or secondary indicator.
 * - subIcon: Optional icon preceding the subText.
 * - href: Optional link destination for clickable drill-down cards.
 * - delayClass: Tailwind animation delay utility class (e.g. 'delay-100', 'delay-200').
 * - isHighlighted: Flags strategic gold accent styling with glow drop-shadow.
 *
 * Render Logic:
 * - Employs High-Contrast Monolith structure: bg-neutral-900 transitioning to bg-neutral-800 on hover.
 * - Strictly zero borders on cards.
 * - Mandatory font-mono formatting for the primary numerical metric.
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  subText?: string;
  subIcon?: React.ReactNode;
  href?: string;
  delayClass?: string;
  isHighlighted?: boolean;
}

export function StatCard({
  label,
  value,
  icon,
  subText,
  subIcon,
  href,
  delayClass = 'delay-100',
  isHighlighted = false,
}: StatCardProps) {
  const content = (
    <div
      className={`bg-neutral-900 hover:bg-neutral-800 p-5 rounded-2xl transition-colors duration-300 flex flex-col justify-between h-full group animate-[fade-in-up_0.4s_ease-out_forwards] ${delayClass}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider font-sans">
          {label}
        </span>
        <div
          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${
            isHighlighted
              ? 'bg-neutral-800 text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]'
              : 'bg-neutral-800 text-neutral-300'
          }`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4">
        <p
          className={`text-2xl font-black font-mono tracking-tight ${
            isHighlighted
              ? 'text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]'
              : 'text-white'
          }`}
        >
          {value}
        </p>

        <div className="flex items-center justify-between mt-2 pt-1">
          {subText && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-neutral-400">
              {subIcon}
              {subText}
            </span>
          )}
          {href && (
            <ArrowUpRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-yellow-500 transition-colors ml-auto" />
          )}
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
}
