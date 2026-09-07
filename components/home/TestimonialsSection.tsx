'use client';

import React from 'react';
import { Star, Quote } from 'lucide-react';
import { UserRoleBadge } from '@/components/UserRoleBadge';
import { ScrollAnimation, StaggerContainer, StaggerItem } from './ScrollAnimation';

interface Testimonial {
  quote: string;
  name: string;
  title: string;
  role: 'student' | 'educator' | 'admin';
  rating: number;
}

const TESTIMONIALS: Testimonial[] = [
  {
    quote: 'The interactive SVG coloring and hotspot questions make testing actual practical knowledge 10x more engaging than standard multiple choice. I actually enjoyed learning the security protocols.',
    name: 'Alex Rivera',
    title: 'Computer Science Undergraduate',
    role: 'student',
    rating: 5
  },
  {
    quote: 'Being able to author customized interactive tests and assign them directly to my students by @username saved our faculty countless hours of manual grading while boosting student participation.',
    name: 'Dr. Sarah Nguyen',
    title: 'Informatics Department Chair',
    role: 'educator',
    rating: 5
  },
  {
    quote: 'The dual mode is brilliant—our cohort trains first in Practice Mode with instantaneous explanations, then completes the timed assessment for formal compliance verification.',
    name: 'Marcus Vance',
    title: 'Enterprise Training Lead',
    role: 'admin',
    rating: 5
  }
];

export function TestimonialsSection() {
  return (
    <section className="w-full mb-16 sm:mb-20" id="testimonials-section">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <ScrollAnimation animation="fade-down">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-3">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            Trusted by Learners &amp; Instructors
          </div>
        </ScrollAnimation>

        <ScrollAnimation animation="fade-up" delay={0.1}>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
            Loved by Students. Built for Teachers.
          </h2>
        </ScrollAnimation>

        <ScrollAnimation animation="fade-up" delay={0.2}>
          <p className="text-slate-600 text-sm sm:text-base mt-2">
            See how interactive quest evaluations are transforming digital skill training in classrooms and modern institutions.
          </p>
        </ScrollAnimation>
      </div>

      <StaggerContainer
        staggerDelay={0.1}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {TESTIMONIALS.map((t) => (
          <StaggerItem key={t.name} animation="fade-up">
            <div className="h-full bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <Quote className="w-6 h-6 text-slate-200" />
                </div>

                <p className="text-slate-700 text-sm sm:text-base leading-relaxed mb-6 font-normal">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{t.name}</h4>
                  <p className="text-xs text-slate-500">{t.title}</p>
                </div>
                <UserRoleBadge role={t.role} />
              </div>
            </div>
          </StaggerItem>
        ))}
      </StaggerContainer>
    </section>
  );
}
