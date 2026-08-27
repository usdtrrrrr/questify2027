'use client';

import React from 'react';
import { HotspotZone } from '@/lib/types';
import { Paintbrush } from 'lucide-react';

interface ImageColoringCanvasProps {
  imageUrl: string;
  zones: HotspotZone[];
  pathColors: Record<string, string>;
  onZoneClick: (zoneId: string) => void;
  disabled?: boolean;
}

export function ImageColoringCanvas({
  imageUrl,
  zones,
  pathColors,
  onZoneClick,
  disabled = false
}: ImageColoringCanvasProps) {
  // If no zones were saved on the question, provide default balanced interactive coloring sections
  const effectiveZones: HotspotZone[] = zones && zones.length > 0
    ? zones
    : [
        { id: 'zone_sec_1', label: 'Section 1', x: 8, y: 15, width: 40, height: 70 },
        { id: 'zone_sec_2', label: 'Section 2', x: 52, y: 15, width: 40, height: 70 },
      ];

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-2 border-[#E2E8F0] bg-[#FAFBFD] shadow-sm select-none p-2 sm:p-4">
      <div 
        className="relative w-full overflow-hidden rounded-xl bg-white border border-gray-200"
        style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
      >
        <img
          src={imageUrl}
          alt="Coloring canvas"
          className="w-full h-auto block max-h-[540px] object-contain mx-auto pointer-events-none select-none"
          draggable={false}
        />

        {/* Overlaid interactive coloring zones */}
        {effectiveZones.map((zone, idx) => {
          const rawColor = pathColors[zone.id];
          const isColored = Boolean(
            rawColor && 
            rawColor.toLowerCase() !== '#ffffff' && 
            rawColor.toLowerCase() !== 'white' && 
            rawColor !== 'transparent'
          );

          // Clean neutral label (strip any target/distractor leaked strings just in case)
          const neutralLabel = (zone.label || `Section ${idx + 1}`)
            .replace(/\s*\(target\)/gi, '')
            .replace(/\s*\(distractor\)/gi, '')
            .trim() || `Section ${idx + 1}`;

          return (
            <button
              key={zone.id}
              type="button"
              id={`coloring-zone-${zone.id}`}
              onClick={(e) => {
                e.stopPropagation();
                if (!disabled) {
                  onZoneClick(zone.id);
                }
              }}
              disabled={disabled}
              className={`absolute transition-all duration-150 rounded-xl flex flex-col justify-between p-1.5 sm:p-2.5 text-left group ${
                disabled
                  ? 'cursor-default'
                  : 'cursor-pointer hover:scale-[1.01]'
              } ${
                isColored
                  ? 'ring-2 shadow-sm'
                  : 'border-2 border-dashed border-indigo-400/60 bg-indigo-50/20 hover:border-indigo-600 hover:bg-indigo-100/30'
              }`}
              style={{
                left: `${zone.x}%`,
                top: `${zone.y}%`,
                width: `${zone.width}%`,
                height: `${zone.height}%`,
                backgroundColor: isColored ? `${rawColor}66` : undefined, // 40% hex opacity tint
                borderColor: isColored ? rawColor : undefined,
                boxShadow: isColored ? `0 0 0 2px ${rawColor}` : undefined
              }}
              title={`Click to color ${neutralLabel}`}
              aria-label={`Color section ${neutralLabel}`}
            >
              {/* Neutral Section Badge */}
              <div className="flex items-center justify-between w-full pointer-events-none">
                <span
                  className={`text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-md leading-tight shadow-xs transition-colors flex items-center gap-1 ${
                    isColored
                      ? 'bg-white/95 text-gray-900 border border-black/10'
                      : 'bg-white/90 text-indigo-900 border border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white'
                  }`}
                >
                  <Paintbrush className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                  <span className="truncate max-w-[120px]">{neutralLabel}</span>
                </span>

                {isColored && (
                  <span
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 border-white shadow-xs shrink-0"
                    style={{ backgroundColor: rawColor }}
                    title={`Colored with ${rawColor}`}
                  />
                )}
              </div>

              {/* Hover Prompt inside Zone when uncolored */}
              {!isColored && !disabled && (
                <div className="opacity-0 group-hover:opacity-100 transition-opacity self-center my-auto px-2 py-1 bg-indigo-900/80 text-white text-[11px] font-bold rounded-lg pointer-events-none shadow-sm">
                  Click to Color
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
