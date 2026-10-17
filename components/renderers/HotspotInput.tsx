'use client';

import { useState, useEffect } from 'react';
import { HotspotQuestion } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';

interface HotspotInputProps {
  question: HotspotQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
}

export function HotspotInput({ question, value, onChange }: HotspotInputProps) {
  const { t } = useLanguage();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setImgLoaded(false);
    setHasError(false);
  }, [question?.id, question?.image_url]);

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
      
      <div 
        id="hotspot-render-scroll-container"
        className="relative w-full max-h-[70vh] overflow-y-auto overflow-x-hidden rounded-2xl border-2 border-slate-200 shadow-sm select-none bg-slate-50"
      >
        <div 
          id="hotspot-render-image-wrapper"
          className="relative w-fit max-w-full mx-auto min-h-[160px]"
        >
          {hasError ? (
            <QuestionImageFallback className="my-6" />
          ) : (
            <>
              {!imgLoaded && (
                <div className="absolute inset-0 min-h-[160px] bg-slate-100 animate-pulse rounded-xl" />
              )}
              {question.image_url && (
                <img 
                  src={resolveImageSrc(question.image_url)} 
                  alt="Hotspot image"
                  onLoad={() => setImgLoaded(true)}
                  onError={() => {
                    setHasError(true);
                    setImgLoaded(true);
                  }}
                  className={`w-auto max-w-full h-auto object-contain block mx-auto bg-slate-50 pointer-events-none select-none transition-opacity duration-300 ${
                    imgLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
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
                    className={`absolute transition-all cursor-pointer rounded-lg ${
                      isSelected 
                        ? 'border-3 sm:border-4 border-emerald-500 bg-emerald-500/25 ring-2 ring-emerald-400/40 z-10' 
                        : 'border-2 border-transparent bg-transparent hover:border-dashed hover:border-primary/60 hover:bg-primary/15 active:border-primary active:bg-primary/20 z-0'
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
