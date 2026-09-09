'use client';

import { useState } from 'react';
import { HotspotQuestion } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface HotspotInputProps {
  question: HotspotQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
}

export function HotspotInput({ question, value, onChange }: HotspotInputProps) {
  const { t } = useLanguage();
  const selectedZones = Array.isArray(value) ? (value as string[]) : [];

  const handleZoneClick = (zoneId: string) => {
    if (selectedZones.includes(zoneId)) {
      onChange(selectedZones.filter(id => id !== zoneId));
    } else {
      onChange([...selectedZones, zoneId]);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full select-none" style={{ WebkitUserSelect: 'none', userSelect: 'none' }}>
      <div className="text-sm font-bold text-primary uppercase tracking-wider select-none">
        {t('questions.hotspotHelp')}
      </div>
      
      <div className="relative w-full overflow-hidden rounded-2xl border-2 border-slate-200 shadow-sm select-none">
        {question.image_url && (
          <img 
            src={question.image_url} 
            alt="Hotspot image"
            className="w-full h-auto block bg-slate-50 pointer-events-none select-none"
            draggable={false}
          />
        )}
        
        {/* Overlay clickable zones */}
        {(question.zones || []).map((zone) => {
          const isSelected = selectedZones.includes(zone.id);
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => handleZoneClick(zone.id)}
              className={`absolute transition-all ${
                isSelected 
                  ? 'border-4 border-success bg-success/30 z-10' 
                  : 'border-2 border-dashed border-primary/50 bg-primary/10 hover:border-primary hover:bg-primary/20 z-0'
              }`}
              style={{
                left: `${zone.x}%`,
                top: `${zone.y}%`,
                width: `${zone.width}%`,
                height: `${zone.height}%`
              }}
              aria-label={zone.label}
              title={zone.label}
            />
          );
        })}
      </div>
    </div>
  );
}
