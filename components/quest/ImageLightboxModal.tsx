// components/quest/ImageLightboxModal.tsx — Full-screen responsive Image Lightbox with zoom, pan, wheel, and touch pinch controls
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';

interface ImageLightboxModalProps {
  isOpen: boolean;
  imageUrl: string;
  altText?: string;
  onClose: () => void;
}

export function ImageLightboxModal({
  isOpen,
  imageUrl,
  altText = 'Question Reference Image',
  onClose
}: ImageLightboxModalProps) {
  const { t } = useLanguage();
  const [scale, setScale] = useState<number>(1);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialTouchDistRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [hasError, setHasError] = useState<boolean>(false);

  // Reset zoom & pan when opening
  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setScale(1);
      setPosition({ x: 0, y: 0 });
      setHasError(false);
    }
  }, [isOpen, imageUrl]);

  // Handle ESC key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.5, 4));
  };

  const handleZoomOut = () => {
    setScale((prev) => {
      const next = Math.max(prev - 0.5, 1);
      if (next === 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setScale((prev) => Math.min(prev + 0.25, 4));
    } else {
      setScale((prev) => {
        const next = Math.max(prev - 0.25, 1);
        if (next === 1) setPosition({ x: 0, y: 0 });
        return next;
      });
    }
  };

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || scale <= 1) return;
    setPosition({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Mobile Touch handlers (Pinch to zoom + pan)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialTouchDistRef.current = dist;
    } else if (e.touches.length === 1 && scale > 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && initialTouchDistRef.current !== null) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / initialTouchDistRef.current;
      setScale((prev) => Math.max(1, Math.min(prev * factor, 4)));
      initialTouchDistRef.current = dist;
    } else if (e.touches.length === 1 && isDragging && scale > 1) {
      setPosition({
        x: e.touches[0].clientX - dragStartRef.current.x,
        y: e.touches[0].clientY - dragStartRef.current.y
      });
    }
  };

  const handleTouchEnd = () => {
    initialTouchDistRef.current = null;
    setIsDragging(false);
  };

  if (!isOpen) return null;

  return (
    <div
      id="image-lightbox-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Top action toolbar */}
      <div
        className="absolute top-4 right-4 z-50 flex items-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1 bg-slate-900/90 text-white rounded-2xl p-1.5 border border-slate-700 shadow-xl backdrop-blur-sm">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={scale <= 1}
            className="p-2 rounded-xl hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent text-slate-200 transition-colors cursor-pointer"
            title={t('quests.zoomOut') || 'Zoom Out'}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="px-2 font-mono text-xs font-bold text-slate-300 min-w-[48px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={scale >= 4}
            className="p-2 rounded-xl hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent text-slate-200 transition-colors cursor-pointer"
            title={t('quests.zoomIn') || 'Zoom In'}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {scale > 1 && (
            <button
              type="button"
              onClick={handleResetZoom}
              className="p-2 rounded-xl hover:bg-slate-800 text-amber-400 transition-colors cursor-pointer"
              title={t('quests.resetZoom') || 'Reset'}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          id="close-lightbox-btn"
          className="p-3 rounded-2xl bg-slate-900/90 text-slate-200 hover:bg-rose-600 hover:text-white border border-slate-700 shadow-xl backdrop-blur-sm transition-colors cursor-pointer"
          title={t('quests.closeLightbox') || 'Close'}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Image display container */}
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center p-4 sm:p-8 overflow-hidden select-none"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={(e) => {
          if (scale > 1) {
            e.stopPropagation();
          }
        }}
      >
        <div
          className="relative transition-transform duration-75 ease-out max-w-full max-h-full flex items-center justify-center"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in'
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (scale === 1) {
              setScale(2);
            }
          }}
        >
          {hasError ? (
            <QuestionImageFallback className="bg-slate-900/90 border-slate-700 text-slate-300" />
          ) : (
            <img
              src={resolveImageSrc(imageUrl)}
              alt={altText}
              onError={() => setHasError(true)}
              className="max-w-[90vw] max-h-[85vh] object-contain rounded-2xl shadow-2xl pointer-events-auto"
              draggable={false}
            />
          )}
        </div>
      </div>

      {/* Bottom Hint */}
      <div className="absolute bottom-4 inset-x-0 flex justify-center pointer-events-none">
        <span className="px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/80 text-slate-300 text-xs font-semibold backdrop-blur-sm shadow-lg">
          {scale > 1 ? 'Kéo để di chuyển • Cuộn để phóng to/thu nhỏ' : 'Click vào ảnh hoặc cuộn chuột để phóng to'}
        </span>
      </div>
    </div>
  );
}
