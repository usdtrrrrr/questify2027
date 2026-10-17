'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { HotspotZone } from '@/lib/types';
import { Paintbrush, Loader2 } from 'lucide-react';
import { getCanvasPixelCoordinates } from '@/hooks/useCanvasCoordinates';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { renderColoredImageData, identifyZoneAtPixel } from '@/lib/utils/flood-fill';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';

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
  const { t, locale } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseImgDataRef = useRef<ImageData | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Effective zones fallback if empty
  const effectiveZones: HotspotZone[] = useMemo(() => {
    return zones && zones.length > 0
      ? zones
      : [
          { id: 'zone_sec_1', label: 'Section 1', seedX: 25, seedY: 30 },
          { id: 'zone_sec_2', label: 'Section 2', seedX: 75, seedY: 30 },
          { id: 'zone_sec_3', label: 'Section 3', seedX: 25, seedY: 70 },
          { id: 'zone_sec_4', label: 'Section 4', seedX: 75, seedY: 70 },
        ];
  }, [zones]);

  // Load image onto offscreen element and canvas
  useEffect(() => {
    let isMounted = true;

    const resolvedUrl = resolveImageSrc(imageUrl);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = resolvedUrl;

    img.onload = () => {
      if (!isMounted) return;
      imgRef.current = img;

      const canvas = canvasRef.current;
      if (!canvas) return;

      canvas.width = img.naturalWidth || 800;
      canvas.height = img.naturalHeight || 600;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        setError('Canvas context non-initializable');
        setLoading(false);
        return;
      }

      ctx.drawImage(img, 0, 0);

      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        baseImgDataRef.current = imgData;
        setLoading(false);
      } catch (err) {
        console.error('Canvas getImageData failed (CORS issue):', err);
        setError('Image CORS restricted. Re-render fallback enabled.');
        setLoading(false);
      }
    };

    img.onerror = () => {
      if (!isMounted) return;
      setError(locale === 'vi' ? 'Không tải được ảnh' : 'Failed to load image');
      setLoading(false);
    };

    return () => {
      isMounted = false;
    };
  }, [imageUrl, locale]);

  // Re-draw canvas with flood fills whenever pathColors, zones, or image changes
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const baseImgData = baseImgDataRef.current;
    const img = imgRef.current;

    if (!canvas || !baseImgData || !img) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const newImgData = renderColoredImageData(
      baseImgData,
      effectiveZones,
      pathColors,
      canvas.width,
      canvas.height
    );

    ctx.putImageData(newImgData, 0, 0);
  }, [effectiveZones, pathColors]);

  useEffect(() => {
    if (!loading && !error) {
      renderCanvas();
    }
  }, [loading, error, renderCanvas]);

  // Click handler on canvas: run flood-fill from click point, match zone, call onZoneClick
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (disabled || loading || error || !canvasRef.current || !baseImgDataRef.current) return;

    const coords = getCanvasPixelCoordinates(e, canvasRef);
    if (!coords) return;
    const { pixelX: clickX, pixelY: clickY } = coords;

    if (clickX < 0 || clickX >= canvasRef.current.width || clickY < 0 || clickY >= canvasRef.current.height) return;

    const matchedZone = identifyZoneAtPixel(
      baseImgDataRef.current.data,
      canvasRef.current.width,
      canvasRef.current.height,
      clickX,
      clickY,
      effectiveZones
    );

    if (matchedZone) {
      onZoneClick(matchedZone.id);
    }
  };

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-50 shadow-sm select-none p-2 sm:p-4">
      <div 
        className="relative w-full overflow-hidden rounded-xl bg-white border border-gray-200 flex items-center justify-center min-h-[280px]"
        style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
      >
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 z-20 gap-2 text-primary">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-xs font-bold">{t('questions.loadingCanvas')}</span>
          </div>
        )}

        {error && (
          <QuestionImageFallback className="my-6" message={error} />
        )}

        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className={`w-full h-auto block max-h-[560px] object-contain mx-auto select-none ${
            disabled ? 'cursor-default' : 'cursor-crosshair hover:opacity-98'
          } ${loading || error ? 'hidden' : 'block'}`}
          title={t('questions.floodFillTooltip')}
        />

        {/* Floating helper tag */}
        {!loading && !error && (
          <div className="absolute top-3 left-3 pointer-events-none bg-ink/80 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1.5 backdrop-blur-xs">
            <Paintbrush className="w-3 h-3 text-primary/60" />
            <span>{t('questions.clickToFloodFill')}</span>
          </div>
        )}
      </div>
    </div>
  );
}
