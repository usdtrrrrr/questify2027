'use client';

import React from 'react';
import Link from 'next/link';
import {
  Code2,
  FlaskConical,
  Calculator,
  Globe2,
  ShieldCheck,
  Users,
  Palette,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { ScrollAnimation, StaggerContainer, StaggerItem } from './ScrollAnimation';

interface CompetencyDomain {
  name: string;
  tag: string;
  description: string;
  skills: string[];
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  lightBg: string;
  borderColor: string;
}

const DOMAINS: CompetencyDomain[] = [
  {
    name: 'Technology Basics',
    tag: 'Hardware & Systems',
    description: 'Hardware architecture, operating systems, cloud storage, file systems, and peripheral configurations.',
    skills: ['OS Navigation', 'File Management', 'Cloud Sync', 'Peripheral Setup'],
    icon: Code2,
    color: 'text-indigo-600',
    lightBg: 'bg-indigo-50',
    borderColor: 'border-indigo-100 hover:border-indigo-300'
  },
  {
    name: 'Safety & Security',
    tag: 'Cyber Defense',
    description: 'Threat identification, multi-factor authentication, phishing recognition, data privacy, and secure practices.',
    skills: ['Phishing Detection', 'Password Security', '2FA Protocols', 'Privacy Settings'],
    icon: ShieldCheck,
    color: 'text-rose-600',
    lightBg: 'bg-rose-50',
    borderColor: 'border-rose-100 hover:border-rose-300'
  },
  {
    name: 'Collaboration & Communication',
    tag: 'Connected Workflows',
    description: 'Asynchronous tools, virtual workspace etiquette, video conferencing controls, and team documentation.',
    skills: ['Shared Documents', 'Chat Etiquette', 'Meeting Controls', 'Permission Roles'],
    icon: Users,
    color: 'text-sky-600',
    lightBg: 'bg-sky-50',
    borderColor: 'border-sky-100 hover:border-sky-300'
  },
  {
    name: 'Content Creation & Multimedia',
    tag: 'Creative Assets',
    description: 'Vector artwork, digital graphics, document design, audio-visual editing, and intellectual property licensing.',
    skills: ['Vector Design', 'Audio/Video Basics', 'Creative Commons', 'Layout Styling'],
    icon: Palette,
    color: 'text-fuchsia-600',
    lightBg: 'bg-fuchsia-50',
    borderColor: 'border-fuchsia-100 hover:border-fuchsia-300'
  },
  {
    name: 'Digital Citizenship',
    tag: 'Ethics & Society',
    description: 'Digital footprints, algorithmic awareness, copyright compliance, and responsible online participation.',
    skills: ['Digital Footprint', 'Source Verification', 'Cyberbullying Defense', 'Net Neutrality'],
    icon: Globe2,
    color: 'text-amber-700',
    lightBg: 'bg-amber-50',
    borderColor: 'border-amber-100 hover:border-amber-300'
  },
  {
    name: 'Logic & Computation',
    tag: 'Algorithmic Thinking',
    description: 'Algorithmic reasoning, sequencing, conditional logic, variable structures, and debugging mindsets.',
    skills: ['Conditional Flow', 'Pattern Recognition', 'Error Debugging', 'Step Optimization'],
    icon: Calculator,
    color: 'text-violet-600',
    lightBg: 'bg-violet-50',
    borderColor: 'border-violet-100 hover:border-violet-300'
  }
];

export function CompetencyFrameworkSection() {
  return (
    <section className="w-full mb-16 sm:mb-20" id="competency-framework-section">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <ScrollAnimation animation="fade-right">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Standardized Curriculum Matrix
            </div>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={0.1}>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
              Aligned with Recognized Digital Competency Standards
            </h2>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={0.2}>
            <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-2xl">
              Assessment questions are grouped into canonical competency domains, allowing students and educators to pinpoint exact skill gaps and strengths.
            </p>
          </ScrollAnimation>
        </div>

        <ScrollAnimation animation="fade-left" delay={0.2}>
          <Link
            href="/quests"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-700 hover:text-amber-800 transition-colors group shrink-0"
          >
            <span>Explore All Domains</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </ScrollAnimation>
      </div>

      <StaggerContainer
        staggerDelay={0.09}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {DOMAINS.map((domain) => {
          const Icon = domain.icon;
          return (
            <StaggerItem key={domain.name} animation="fade-up">
              <div
                className={`h-full bg-white rounded-2xl border ${domain.borderColor} p-6 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl ${domain.lightBg} ${domain.color} flex items-center justify-center transition-transform group-hover:scale-105 shadow-2xs`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {domain.tag}
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                    {domain.name}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5">
                    {domain.description}
                  </p>
                </div>

                <div>
                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
                    {domain.skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-200/60"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </StaggerItem>
          );
        })}
      </StaggerContainer>
    </section>
  );
}
