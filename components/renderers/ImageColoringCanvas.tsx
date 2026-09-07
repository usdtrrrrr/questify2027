'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { HotspotZone } from '@/lib/types';
import { Paintbrush, Loader2 } from 'lucide-react';
import { getCanvasPixelCoordinates } from '@/hooks/useCanvasCoordinates';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ImageColoringCanvasProps {
  imageUrl: string;
  zones: HotspotZone[];
  pathColors: Record<string, string>;
  onZoneClick: (zoneId: string) => void;
  disabled?: boolean;
}

function getZoneSeed(z: HotspotZone): { seedX: number; seedY: number } {
  const seedX = typeof z.seedX === 'number'
    ? z.seedX
    : (typeof z.x === 'number' ? z.x + (z.width || 0) / 2 : 50);
  const seedY = typeof z.seedY === 'number'
    ? z.seedY
    : (typeof z.y === 'number' ? z.y + (z.height || 0) / 2 : 50);
  return { seedX, seedY };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  if (!hex) return null;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16)
    };
  }
  if (clean.length === 6) {
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16)
    };
  }
  return null;
}

function floodFillFromPixel(
  baseData: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  tolerance = 45
): Uint8Array {
  const visited = new Uint8Array(width * height);
  if (startX < 0 || startX >= width || startY < 0 || startY >= height) {
    return visited;
  }

  const startIdx = (startY * width + startX) * 4;
  const sR = baseData[startIdx];
  const sG = baseData[startIdx + 1];
  const sB = baseData[startIdx + 2];

  // Luminance check: if starting on a dark outline pixel, return empty
  const startLuma = 0.299 * sR + 0.587 * sG + 0.114 * sB;
  if (startLuma < 100) {
    return visited;
  }

  const queueX = new Int32Array(width * height);
  const queueY = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  queueX[tail] = startX;
  queueY[tail] = startY;
  tail++;
  visited[startY * width + startX] = 1;

  while (head < tail) {
    const cx = queueX[head];
    const cy = queueY[head];
    head++;

    const neighbors = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1]
    ];

    for (let i = 0; i < 4; i++) {
      const nx = neighbors[i][0];
      const ny = neighbors[i][1];

      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const nPos = ny * width + nx;
        if (visited[nPos] === 0) {
          const idx = nPos * 4;
          const r = baseData[idx];
          const g = baseData[idx + 1];
          const b = baseData[idx + 2];
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;

          // Bounded by dark outline (luma < 90) and within tolerance of start color
          if (luma >= 90) {
            const diffR = Math.abs(r - sR);
            const diffG = Math.abs(g - sG);
            const diffB = Math.abs(b - sB);
            if (diffR + diffG + diffB <= tolerance * 3) {
              visited[nPos] = 1;
              queueX[tail] = nx;
              queueY[tail] = ny;
              tail++;
            }
          }
        }
      }
    }
  }

  return visited;
}

export function ImageColoringCanvas({
  imageUrl,
  zones,
  pathColors,
  onZoneClick,
  disabled = false
}: ImageColoringCanvasProps) {
  const { t } = useLanguage();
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

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;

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
      setError('Failed to load image');
      setLoading(false);
    };

    return () => {
      isMounted = false;
    };
  }, [imageUrl]);

  // Re-draw canvas with flood fills whenever pathColors, zones, or image changes
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const baseImgData = baseImgDataRef.current;
    const img = imgRef.current;

    if (!canvas || !baseImgData || !img) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Create a copy of the base pixel data
    const renderedData = new Uint8ClampedArray(baseImgData.data);

    // Apply color flood fill for each colored zone
    effectiveZones.forEach((z) => {
      const rawColor = pathColors[z.id];
      if (
        !rawColor ||
        rawColor.toLowerCase() === '#ffffff' ||
        rawColor.toLowerCase() === 'white' ||
        rawColor === 'transparent'
      ) {
        return;
      }

      const colorRgb = hexToRgb(rawColor);
      if (!colorRgb) return;

      const { seedX, seedY } = getZoneSeed(z);
      const seedPx = Math.max(0, Math.min(width - 1, Math.round((seedX / 100) * width)));
      const seedPy = Math.max(0, Math.min(height - 1, Math.round((seedY / 100) * height)));

      const visited = floodFillFromPixel(baseImgData.data, width, height, seedPx, seedPy);

      // Blend flood-filled region so dark line art outlines remain visible
      for (let i = 0; i < visited.length; i++) {
        if (visited[i] === 1) {
          const idx = i * 4;
          // Multiply blend
          renderedData[idx] = Math.round((renderedData[idx] * colorRgb.r) / 255);
          renderedData[idx + 1] = Math.round((renderedData[idx + 1] * colorRgb.g) / 255);
          renderedData[idx + 2] = Math.round((renderedData[idx + 2] * colorRgb.b) / 255);
        }
      }
    });

    const newImgData = new ImageData(renderedData, width, height);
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

    const width = canvasRef.current.width;
    const height = canvasRef.current.height;
    const baseData = baseImgDataRef.current.data;

    // Run flood-fill from click pixel
    const filledRegion = floodFillFromPixel(baseData, width, height, clickX, clickY);

    // Count filled pixels
    let filledCount = 0;
    for (let i = 0; i < filledRegion.length; i++) {
      if (filledRegion[i] === 1) filledCount++;
    }

    if (filledCount < 5) {
      // Clicked on a line art boundary or outside
      return;
    }

    // Match filled pixel set to zone
    let matchedZone: HotspotZone | null = null;

    // 1. Check if any zone's seed point falls directly inside the filled region
    for (const z of effectiveZones) {
      const { seedX, seedY } = getZoneSeed(z);
      const seedPx = Math.max(0, Math.min(width - 1, Math.round((seedX / 100) * width)));
      const seedPy = Math.max(0, Math.min(height - 1, Math.round((seedY / 100) * height)));

      // Direct point check
      if (filledRegion[seedPy * width + seedPx] === 1) {
        matchedZone = z;
        break;
      }

      // Check small surrounding radius (dx, dy in [-15..15])
      let foundInRadius = false;
      for (let dy = -15; dy <= 15; dy += 5) {
        for (let dx = -15; dx <= 15; dx += 5) {
          const px = Math.max(0, Math.min(width - 1, seedPx + dx));
          const py = Math.max(0, Math.min(height - 1, seedPy + dy));
          if (filledRegion[py * width + px] === 1) {
            matchedZone = z;
            foundInRadius = true;
            break;
          }
        }
        if (foundInRadius) break;
      }
      if (matchedZone) break;
    }

    // 2. If no zone seed fell inside filled region, find closest zone seed point to click
    if (!matchedZone) {
      let minDist = Infinity;
      for (const z of effectiveZones) {
        const { seedX, seedY } = getZoneSeed(z);
        const seedPx = (seedX / 100) * width;
        const seedPy = (seedY / 100) * height;

        const dist = Math.hypot(clickX - seedPx, clickY - seedPy);
        if (dist < minDist) {
          minDist = dist;
          matchedZone = z;
        }
      }
    }

    if (matchedZone) {
      onZoneClick(matchedZone.id);
    }
  };

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-2 border-[#E2E8F0] bg-[#FAFBFD] shadow-sm select-none p-2 sm:p-4">
      <div 
        className="relative w-full overflow-hidden rounded-xl bg-white border border-gray-200 flex items-center justify-center min-h-[280px]"
        style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
      >
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 z-20 gap-2 text-indigo-600">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-xs font-bold">{t('questions.loadingCanvas')}</span>
          </div>
        )}

        {error && (
          <div className="p-6 text-center text-red-600 space-y-2">
            <p className="font-bold text-sm">{error}</p>
            <p className="text-xs text-gray-500">{t('questions.imageFallback')}</p>
            <img src={imageUrl} alt="Fallback" className="max-h-[400px] mx-auto rounded-lg" />
          </div>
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
          <div className="absolute top-3 left-3 pointer-events-none bg-indigo-900/80 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1.5 backdrop-blur-xs">
            <Paintbrush className="w-3 h-3 text-indigo-300" />
            <span>{t('questions.clickToFloodFill')}</span>
          </div>
        )}
      </div>
    </div>
  );
}
