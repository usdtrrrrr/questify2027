'use client';

import React from 'react';
import Link from 'next/link';
import {
  Compass,
  MousePointerClick,
  Cpu,
  Trophy,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { ScrollAnimation, StaggerContainer, StaggerItem } from './ScrollAnimation';

interface Step {
  stepNumber: string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  bgLight: string;
}

const STEPS: Step[] = [
  {
    stepNumber: '01',
    title: 'Select a Quest',
    subtitle: 'Assigned or Open-Access',
    description: 'Browse the catalog of digital challenges or enter your instructor-assigned test directly with your user email or username.',
    icon: Compass,
    accentColor: 'text-indigo-600',
    bgLight: 'bg-indigo-50 border-indigo-200'
  },
  {
    stepNumber: '02',
    title: 'Solve Visually',
    subtitle: 'Interactive Modalities',
    description: 'Interact with SVG vector color palettes, click interface hotspots, reorder procedural sequences, and connect matching pairs.',
    icon: MousePointerClick,
    accentColor: 'text-amber-600',
    bgLight: 'bg-amber-50 border-amber-200'
  },
  {
    stepNumber: '03',
    title: 'Instant Evaluation',
    subtitle: 'Zero Wait Automated Grading',
    description: 'Algorithmic checks grade your responses instantaneously with zero human lag. Training mode provides granular step-by-step reasoning.',
    icon: Cpu,
    accentColor: 'text-emerald-600',
    bgLight: 'bg-emerald-50 border-emerald-200'
  },
  {
    stepNumber: '04',
    title: 'Track Growth',
    subtitle: 'Competency Radar & Badges',
    description: 'Review your personal performance dashboard, track categorical strengths and weaknesses, and unlock verified completion records.',
    icon: Trophy,
    accentColor: 'text-purple-600',
    bgLight: 'bg-purple-50 border-purple-200'
  }
];

export function WorkflowStepsSection() {
  return (
    <section className="w-full mb-16 sm:mb-20" id="workflow-steps-section">
      <div className="text-center max-w-3xl mx-auto mb-12">
        <ScrollAnimation animation="fade-down">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-full text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Seamless Learner Experience
          </div>
        </ScrollAnimation>

        <ScrollAnimation animation="fade-up" delay={0.1}>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
            How The Questify Assessment Engine Works
          </h2>
        </ScrollAnimation>

        <ScrollAnimation animation="fade-up" delay={0.2}>
          <p className="text-slate-600 text-sm sm:text-base mt-2">
            A friction-free learning and testing cycle designed to turn passive quiz-takers into confident, capable digital problem-solvers.
          </p>
        </ScrollAnimation>
      </div>

      <StaggerContainer
        staggerDelay={0.1}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <StaggerItem key={step.stepNumber} animation="fade-up">
              <div className="relative h-full bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between group hover:border-indigo-300 hover:shadow-md transition-all">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-black text-slate-300 group-hover:text-indigo-500 transition-colors">
                      {step.stepNumber}
                    </span>
                    <div className={`w-11 h-11 rounded-xl ${step.bgLight} ${step.accentColor} border flex items-center justify-center`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1">
                    {step.title}
                  </h3>

                  <p className="text-xs font-semibold text-slate-400 mb-3">
                    {step.subtitle}
                  </p>

                  <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-indigo-600 group-hover:text-indigo-700">
                  <span>Phase {idx + 1}</span>
                </div>
              </div>
            </StaggerItem>
          );
        })}
      </StaggerContainer>
    </section>
  );
}
