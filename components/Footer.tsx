// components/Footer.tsx — Global Application Footer reading siteName and footerText from system settings
'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useSiteConfig } from '@/hooks/useSiteConfig';

export function Footer() {
  const pathname = usePathname();
  const { locale } = useLanguage();
  const { config } = useSiteConfig();
  const isVi = locale === 'vi';

  // Do not show on active quiz runner screen to avoid distraction
  if (pathname?.startsWith('/quest/') && !pathname.includes('/results')) {
    return null;
  }

  const brandName = config?.siteName?.trim() || 'Questify';
  const brandInitial = brandName.charAt(0).toUpperCase() || 'Q';
  const copyrightText =
    config?.footerText?.trim() ||
    `© ${new Date().getFullYear()} ${brandName}. All rights reserved.`;

  return (
    <footer className="w-full bg-white border-t border-slate-200/80 mt-auto" id="app-global-footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-100">
          {/* Brand & Mission Statement */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left gap-2 max-w-md">
            <Link href="/" className="flex items-center gap-2 text-lg font-black tracking-tight text-slate-900">
              <div className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center font-black text-sm">
                {brandInitial}
              </div>
              <span id="footer-brand-name">{brandName}</span>
            </Link>
            <p className="text-xs text-slate-500 leading-relaxed">
              {config?.siteTagline?.trim() ||
                (isVi
                  ? 'Nền tảng kiểm tra và rèn luyện kỹ năng số, chứng chỉ tin học chuẩn quốc tế với hệ thống tương tác đa dạng và phân tích thời gian thực.'
                  : 'Next-generation digital literacy assessment and certification training platform with rich interactive question engines.')}
            </p>
          </div>

          {/* Nav Links to About, Privacy, Terms, Contact */}
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
            <Link href="/about" className="hover:text-primary transition-colors">
              {isVi ? 'Giới thiệu' : 'About Us'}
            </Link>
            <Link href="/quests" className="hover:text-primary transition-colors">
              {isVi ? 'Đề thi' : 'Assessments'}
            </Link>
            <Link href="/privacy" className="hover:text-primary transition-colors">
              {isVi ? 'Chính sách bảo mật' : 'Privacy Policy'}
            </Link>
            <Link href="/terms" className="hover:text-primary transition-colors">
              {isVi ? 'Điều khoản sử dụng' : 'Terms of Service'}
            </Link>
            <Link href="/contact" className="hover:text-primary transition-colors">
              {isVi ? 'Liên hệ' : 'Contact Support'}
            </Link>
          </nav>
        </div>

        {/* Sub-footer Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <div id="footer-copyright-text" suppressHydrationWarning>
            {copyrightText}
          </div>
          <div className="flex items-center gap-1">
            <span>
              {isVi
                ? 'Thiết kế cho đào tạo kỹ năng số & đánh giá chứng chỉ chuẩn quốc tế'
                : 'Designed for digital literacy & certification excellence'}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
