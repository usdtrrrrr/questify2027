'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
  className?: string;
  bodyClassName?: string;
  headerClassName?: string;
  footerClassName?: string;
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  zIndex?: string;
}

const MAX_WIDTH_CLASSES: Record<NonNullable<ModalShellProps['maxWidth']>, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
  '2xl': 'sm:max-w-2xl',
  '3xl': 'sm:max-w-3xl',
  '4xl': 'sm:max-w-4xl',
  '5xl': 'sm:max-w-5xl',
};

export function ModalShell({
  isOpen,
  onClose,
  title,
  description,
  icon,
  children,
  footer,
  maxWidth = 'lg',
  className = '',
  bodyClassName = '',
  headerClassName = '',
  footerClassName = '',
  showCloseButton = true,
  closeOnBackdropClick = true,
  zIndex = 'z-[100]'
}: ModalShellProps) {
  // Lock background scrolling and handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    // Prevent layout shift from scrollbar on desktop
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthClass = MAX_WIDTH_CLASSES[maxWidth] || MAX_WIDTH_CLASSES.lg;

  return (
    <div 
      className={`fixed inset-0 ${zIndex} flex flex-col justify-end sm:justify-center sm:items-center p-0 sm:p-4`}
      role="presentation"
    >
      {/* Backdrop: Touch or click to close */}
      <div 
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 cursor-pointer"
        onClick={closeOnBackdropClick ? onClose : undefined}
        aria-hidden="true"
      />

      {/* Dialog container: Bottom-sheet on mobile (<640px), centered modal on desktop */}
      <div
        role="dialog"
        aria-modal="true"
        className={`relative z-10 w-full bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden max-h-[90dvh] rounded-t-3xl sm:rounded-2xl border-t sm:border border-slate-200/90 dark:border-slate-800 animate-in slide-in-from-bottom-6 sm:slide-in-from-bottom-2 sm:zoom-in-95 duration-200 ${maxWidthClass} ${className}`}
      >
        {/* Mobile bottom-sheet grab handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full" />
        </div>

        {/* Fixed Header */}
        {(title || showCloseButton) && (
          <header className={`shrink-0 px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 ${headerClassName}`}>
            <div className="min-w-0 flex-1">
              {title && (
                <div className="flex items-center gap-2.5">
                  {icon && <span className="shrink-0">{icon}</span>}
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                    {title}
                  </h2>
                </div>
              )}
              {description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="p-1.5 -mr-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </header>
        )}

        {/* Scrollable Body */}
        <div className={`flex-1 overflow-y-auto px-5 sm:px-6 py-4 overscroll-contain ${bodyClassName}`}>
          {children}
        </div>

        {/* Fixed Action Footer with safe-area-inset-bottom */}
        {footer && (
          <footer className={`shrink-0 px-5 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90 backdrop-blur-xs pb-[max(1rem,env(safe-area-inset-bottom,1rem))] ${footerClassName}`}>
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

export default ModalShell;
