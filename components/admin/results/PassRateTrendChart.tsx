'use client';

import { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp, AlertTriangle, CheckCircle, Calendar, BarChart2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface TrendDayData {
  date: string;
  label: string;
  total: number;
  passed: number;
  passRate: number;
}

interface PassRateTrendChartProps {
  trendData?: TrendDayData[];
}

export function PassRateTrendChart({ trendData = [] }: PassRateTrendChartProps) {
  const { t } = useLanguage();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Analyze performance drop & overall stats over 30 days
  const analysis = useMemo(() => {
    if (!trendData || trendData.length === 0) {
      return { hasData: false, recentDrop: null, avg30d: 0, activeDays: 0 };
    }

    const daysWithAttempts = trendData.filter((d) => d.total > 0);
    const activeDays = daysWithAttempts.length;
    if (activeDays === 0) {
      return { hasData: false, recentDrop: null, avg30d: 0, activeDays: 0 };
    }

    const totalAttempts = daysWithAttempts.reduce((acc, d) => acc + d.total, 0);
    const totalPassed = daysWithAttempts.reduce((acc, d) => acc + d.passed, 0);
    const avg30d = totalAttempts > 0 ? Math.round((totalPassed / totalAttempts) * 100) : 0;

    // Detect sudden drop in recent 3 days vs preceding 7 days
    const recentSlice = trendData.slice(-3);
    const prevSlice = trendData.slice(-10, -3);

    const recentActive = recentSlice.filter((d) => d.total > 0);
    const prevActive = prevSlice.filter((d) => d.total > 0);

    let recentDrop: number | null = null;
    if (recentActive.length > 0 && prevActive.length > 0) {
      const recentPassed = recentActive.reduce((a, b) => a + b.passed, 0);
      const recentTotal = recentActive.reduce((a, b) => a + b.total, 0);
      const recentRate = Math.round((recentPassed / recentTotal) * 100);

      const prevPassed = prevActive.reduce((a, b) => a + b.passed, 0);
      const prevTotal = prevActive.reduce((a, b) => a + b.total, 0);
      const prevRate = Math.round((prevPassed / prevTotal) * 100);

      if (prevRate - recentRate >= 15) {
        recentDrop = prevRate - recentRate;
      }
    }

    return {
      hasData: true,
      recentDrop,
      avg30d,
      activeDays,
      totalAttempts,
      totalPassed
    };
  }, [trendData]);

  // SVG Coordinates setup
  const chartHeight = 120;
  const chartWidth = 600;
  const padding = { top: 12, right: 16, bottom: 24, left: 34 };
  const graphWidth = chartWidth - padding.left - padding.right;
  const graphHeight = chartHeight - padding.top - padding.bottom;

  const points = useMemo(() => {
    if (!trendData || trendData.length === 0) return [];
    const stepX = graphWidth / Math.max(1, trendData.length - 1);

    return trendData.map((d, i) => {
      const x = padding.left + i * stepX;
      // y-axis 0% to 100%
      const y = padding.top + graphHeight - (d.passRate / 100) * graphHeight;
      return { ...d, x, y, index: i };
    });
  }, [trendData, graphWidth, graphHeight, padding.left, padding.top]);

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return points.reduce((path, pt, idx) => {
      if (idx === 0) return `M ${pt.x},${pt.y}`;
      // Smooth cubic bezier curve
      const prev = points[idx - 1];
      const cx = (prev.x + pt.x) / 2;
      return `${path} C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
    }, '');
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const bottomY = padding.top + graphHeight;
    const firstX = points[0].x;
    const lastX = points[points.length - 1].x;
    return `${linePath} L ${lastX},${bottomY} L ${firstX},${bottomY} Z`;
  }, [linePath, points, padding.top, graphHeight]);

  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div
      className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-5 transition-all"
      id="admin-results-trend-chart"
    >
      {/* Header & Performance Alert */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-black text-[#1E1B4B] tracking-tight">
              {t('admin.passRateTrendTitle')}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700">
              <Calendar className="w-3 h-3" />
              {t('admin.days30Window')}
            </span>
          </div>
          <p className="text-xs text-gray-500 font-medium mt-0.5">
            {t('admin.passRateTrendSubtitle')}
          </p>
        </div>

        {/* Drop Alert or Stability Status */}
        {analysis.hasData && (
          <div className="flex items-center gap-2">
            {analysis.recentDrop !== null ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 animate-pulse">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>
                  {t('admin.performanceDropAlert', { drop: analysis.recentDrop })}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{t('admin.healthyPerformance')}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Chart Canvas or Empty State */}
      {!analysis.hasData ? (
        <div className="py-10 px-4 rounded-xl bg-gray-50/60 border border-dashed border-gray-200 text-center flex flex-col items-center justify-center">
          <BarChart2 className="w-8 h-8 text-gray-300 mb-2" />
          <p className="text-xs font-bold text-gray-600">{t('admin.passRateTrendNoData')}</p>
        </div>
      ) : (
        <div className="relative w-full">
          {/* SVG Line / Area Graph */}
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-32 sm:h-36 overflow-visible select-none"
            >
              <defs>
                <linearGradient id="passRateAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="passRateLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#059669" />
                  <stop offset="50%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines */}
              {[0, 25, 50, 75, 100].map((rate) => {
                const y = padding.top + graphHeight - (rate / 100) * graphHeight;
                return (
                  <g key={rate}>
                    <line
                      x1={padding.left}
                      y1={y}
                      x2={chartWidth - padding.right}
                      y2={y}
                      stroke="#F1F5F9"
                      strokeWidth="1"
                      strokeDasharray={rate === 0 || rate === 100 ? '0' : '3 3'}
                    />
                    <text
                      x={padding.left - 6}
                      y={y + 3}
                      textAnchor="end"
                      className="text-[9px] fill-gray-400 font-semibold"
                    >
                      {rate}%
                    </text>
                  </g>
                );
              })}

              {/* Shaded Area */}
              {areaPath && (
                <path
                  d={areaPath}
                  fill="url(#passRateAreaGrad)"
                />
              )}

              {/* Stroke Line */}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="url(#passRateLineGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points & Interactive Hover Hit-areas */}
              {points.map((pt, i) => {
                const isHovered = hoveredIdx === i;
                const hasSubmissions = pt.total > 0;

                return (
                  <g key={pt.date}>
                    {/* Render dots for days with submissions or on hover */}
                    {(hasSubmissions || isHovered) && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 5 : hasSubmissions ? 3 : 2}
                        className={`transition-all duration-150 ${
                          isHovered
                            ? 'fill-emerald-600 stroke-white stroke-2 shadow-md'
                            : pt.passRate < 50
                            ? 'fill-rose-500 stroke-white stroke-1.5'
                            : 'fill-emerald-500 stroke-white stroke-1.5'
                        }`}
                      />
                    )}

                    {/* Invisible vertical slice for easy hover */}
                    <rect
                      x={pt.x - graphWidth / (points.length * 2)}
                      y={padding.top}
                      width={graphWidth / points.length}
                      height={graphHeight}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  </g>
                );
              })}

              {/* Vertical Guide when hovered */}
              {hoveredPoint && (
                <line
                  x1={hoveredPoint.x}
                  y1={padding.top}
                  x2={hoveredPoint.x}
                  y2={padding.top + graphHeight}
                  stroke="#10B981"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  className="pointer-events-none"
                />
              )}
            </svg>
          </div>

          {/* X-axis Date Labels */}
          <div className="flex justify-between items-center px-4 pt-1 text-[10px] font-semibold text-gray-400">
            {points.length > 0 && (
              <>
                <span>{points[0].label}</span>
                <span>{points[Math.floor(points.length / 4)].label}</span>
                <span>{points[Math.floor(points.length / 2)].label}</span>
                <span>{points[Math.floor((points.length * 3) / 4)].label}</span>
                <span>{points[points.length - 1].label}</span>
              </>
            )}
          </div>

          {/* Floating Tooltip */}
          {hoveredPoint && (
            <div
              className="absolute z-20 pointer-events-none bg-slate-900 text-white rounded-xl py-2 px-3 shadow-xl text-xs font-medium space-y-1 transform -translate-x-1/2 -translate-y-full border border-slate-700"
              style={{
                left: `${(hoveredPoint.x / chartWidth) * 100}%`,
                top: `${(hoveredPoint.y / chartHeight) * 100}%`,
                marginTop: '-10px'
              }}
            >
              <div className="text-[11px] font-bold text-slate-300 border-b border-slate-700/80 pb-1">
                {hoveredPoint.date} ({hoveredPoint.label})
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">{t('admin.passRateMetric')}:</span>
                <span className={`font-black ${hoveredPoint.passRate >= 70 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {hoveredPoint.total > 0 ? `${hoveredPoint.passRate}%` : 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-[11px]">
                <span className="text-slate-400">{t('admin.allSubmissions')}:</span>
                <span className="font-bold text-white">
                  {hoveredPoint.passed} / {hoveredPoint.total}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
