import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Compass } from 'lucide-react';

export default function HomePage() {
  return (
    <div
      className="w-full max-w-3xl mx-auto self-center flex flex-col items-center justify-center py-6 sm:py-10"
      id="home-page-container"
    >
      <div
        className="w-full bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-sm flex flex-col items-center text-center gap-6"
        id="home-hero-card"
      >
        {/* Hero Image */}
        <div
          className="relative w-full aspect-video sm:aspect-[16/9] rounded-2xl overflow-hidden shadow-inner border border-slate-100 bg-slate-100"
          id="home-hero-image-wrapper"
        >
          <Image
            src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1200&auto=format&fit=crop"
            alt="Digital Skills & Quests Assessment"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
            referrerPolicy="no-referrer"
            id="home-hero-image"
          />
        </div>

        {/* Headline & Description */}
        <div className="space-y-2 max-w-xl">
          <h1
            className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight"
            id="home-hero-title"
          >
            Digital Skills Assessment Quests
          </h1>
          <p
            className="text-slate-600 text-sm sm:text-base leading-relaxed"
            id="home-hero-subtitle"
          >
            Sharpen and evaluate your digital competencies through interactive challenges and practice tests.
          </p>
        </div>

        {/* Primary CTA Button to Quests Page */}
        <div className="pt-2 w-full sm:w-auto">
          <Link
            href="/quests"
            id="home-go-to-quests-btn"
            className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-8 py-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-black text-base rounded-2xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all cursor-pointer hover:-translate-y-0.5"
          >
            <Compass className="w-5 h-5 text-amber-300" />
            <span>Go to Quests</span>
            <ArrowRight className="w-5 h-5 ml-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

