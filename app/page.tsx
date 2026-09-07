import React from 'react';
import { HomeHeroSection } from '@/components/home/HomeHeroSection';
import { QuestionTypesShowcase } from '@/components/home/QuestionTypesShowcase';
import { LearningModesSection } from '@/components/home/LearningModesSection';
import { CompetencyFrameworkSection } from '@/components/home/CompetencyFrameworkSection';
import { WorkflowStepsSection } from '@/components/home/WorkflowStepsSection';
import { EducatorShowcaseSection } from '@/components/home/EducatorShowcaseSection';
import { TestimonialsSection } from '@/components/home/TestimonialsSection';
import { HomeCtaBanner } from '@/components/home/HomeCtaBanner';

export const metadata = {
  title: 'Digital Skills Assessment Quests | Questify',
  description:
    'Sharpen and evaluate your digital competencies through interactive challenges, vector coloring, image hotspots, and practice tests.'
};

export default function HomePage() {
  return (
    <div className="w-full flex flex-col items-center" id="homepage-root">
      {/* 1. Hero Section with Background Imagery, Headline, Subheading & CTAs */}
      <HomeHeroSection />

      {/* 2. Interactive Question Types Showcase (SVG coloring, hotspots, matching, etc.) */}
      <QuestionTypesShowcase />

      {/* 3. Dual Learning Modes (Practice vs Official Timed Assessment) */}
      <LearningModesSection />

      {/* 4. Canonical Competency Domains & Skills Matrix */}
      <CompetencyFrameworkSection />

      {/* 5. 4-Step Learner Quest Journey */}
      <WorkflowStepsSection />

      {/* 6. Educator Studio & Test Builder Showcase */}
      <EducatorShowcaseSection />

      {/* 7. Learner & Educator Testimonials */}
      <TestimonialsSection />

      {/* 8. Full-Width Final Call to Action Banner */}
      <HomeCtaBanner />
    </div>
  );
}
