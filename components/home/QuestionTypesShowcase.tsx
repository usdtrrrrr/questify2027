'use client';

import React from 'react';
import Link from 'next/link';
import {
  Palette,
  Target,
  ArrowUpDown,
  Link2,
  CheckSquare,
  CheckCircle,
  Table,
  HelpCircle,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { ScrollAnimation, StaggerContainer, StaggerItem } from './ScrollAnimation';

interface QuestionTypeCardData {
  id: string;
  title: string;
  category: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  badge: string;
  previewHint: string;
}

const QUESTION_TYPE_CARDS: QuestionTypeCardData[] = [
  {
    id: 'svg_coloring',
    title: 'SVG Target Coloring',
    category: 'Visual & Conceptual',
    description: 'Learners interact with vector diagrams, coloring specific target components while leaving distractors untouched or filling designated color palettes.',
    icon: Palette,
    colorClass: 'text-rose-600',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    badge: 'Vector Canvas',
    previewHint: 'Vector fill palette with target zones'
  },
  {
    id: 'hotspot',
    title: 'Image Hotspot Zones',
    category: 'Visual Inspection',
    description: 'Interactive coordinates and clickable bounding boxes placed directly on screenshots, software interfaces, or architectural diagrams.',
    icon: Target,
    colorClass: 'text-indigo-600',
    bgClass: 'bg-indigo-50',
    borderClass: 'border-indigo-200',
    badge: 'Interactive Regions',
    previewHint: 'Click to flag security hazards or UI elements'
  },
  {
    id: 'matching',
    title: 'Concept Matching Pairs',
    category: 'Relational Logic',
    description: 'Connect related concepts, software tools, definitions, and protocol standards across interactive side-by-side matching columns.',
    icon: Link2,
    colorClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    badge: 'Two-Column Pairing',
    previewHint: 'Drag or click connector links'
  },
  {
    id: 'ordering',
    title: 'Process & Step Ordering',
    category: 'Procedural Sequence',
    description: 'Arrange troubleshooting steps, algorithmic pipelines, or digital communication protocols into the correct logical sequence.',
    icon: ArrowUpDown,
    colorClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    badge: 'Sequence Builder',
    previewHint: 'Reorder steps to solve the workflow'
  },
  {
    id: 'multiple_choice',
    title: 'Multi-Select Answers',
    category: 'Comprehensive',
    description: 'Evaluate multi-faceted challenges where more than one correct strategy or solution applies simultaneously.',
    icon: CheckSquare,
    colorClass: 'text-purple-600',
    bgClass: 'bg-purple-50',
    borderClass: 'border-purple-200',
    badge: 'Multi-Selection',
    previewHint: 'Select all qualifying solutions'
  },
  {
    id: 'matrix_choice',
    title: 'Matrix & Multiple True/False',
    category: 'Tabular Evaluation',
    description: 'Grid-based true/false or multi-criteria tables that evaluate nuanced statements across a shared domain or scenario.',
    icon: Table,
    colorClass: 'text-cyan-700',
    bgClass: 'bg-cyan-50',
    borderClass: 'border-cyan-200',
    badge: 'Grid Evaluation',
    previewHint: 'Evaluate true/false across statements'
  },
  {
    id: 'single_choice',
    title: 'Single Best Choice',
    category: 'Foundational',
    description: 'Crisp, scenario-driven single-select questions designed to test core comprehension and immediate conceptual recall.',
    icon: CheckCircle,
    colorClass: 'text-blue-600',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    badge: 'Core Concept',
    previewHint: 'Select the optimal outcome'
  },
  {
    id: 'dual_mode',
    title: 'Practice & Exam Evaluation',
    category: 'Dynamic Pipeline',
    description: 'Every question type is supported in both immediate-feedback Training Mode and high-stakes Timed Assessment Mode.',
    icon: Sparkles,
    colorClass: 'text-amber-600',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    badge: 'Dual Execution',
    previewHint: 'Algorithmic grading with feedback'
  }
];

export function QuestionTypesShowcase() {
  return (
    <section className="w-full mb-16 sm:mb-20" id="question-types-section">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <ScrollAnimation animation="fade-right">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
              <HelpCircle className="w-3.5 h-3.5" />
              Dynamic Interaction Mechanics
            </div>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={0.1}>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
              Interactive Question Types That Test True Mastery
            </h2>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={0.2}>
            <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-2xl">
              From vector color-fill identification to real-world interface hotspots, Questify supports engaging cognitive modalities beyond text-only quizzes.
            </p>
          </ScrollAnimation>
        </div>

        <ScrollAnimation animation="fade-left" delay={0.2}>
          <Link
            href="/quests"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors group shrink-0"
          >
            <span>Try interactive questions</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </ScrollAnimation>
      </div>

      {/* Cards Grid */}
      <StaggerContainer
        staggerDelay={0.08}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        {QUESTION_TYPE_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <StaggerItem key={card.id} animation="fade-up">
              <div
                className="h-full bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 p-6 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1"
                id={`card-${card.id}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className={`w-11 h-11 rounded-xl ${card.bgClass} ${card.colorClass} border ${card.borderClass} flex items-center justify-center transition-transform group-hover:scale-105 shadow-2xs`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {card.badge}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-base mb-1 group-hover:text-indigo-600 transition-colors">
                    {card.title}
                  </h3>

                  <p className="text-xs font-semibold text-slate-400 mb-2">
                    {card.category}
                  </p>

                  <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mb-4">
                    {card.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span className="truncate max-w-[190px]">{card.previewHint}</span>
                  <span className="text-indigo-500 group-hover:text-indigo-600 font-bold ml-1">Live</span>
                </div>
              </div>
            </StaggerItem>
          );
        })}
      </StaggerContainer>
    </section>
  );
}
