import React from 'react';
import { ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

interface HowItWorksPageProps {
  onStartBuilding: () => void;
}

export const HowItWorksPage: React.FC<HowItWorksPageProps> = ({ onStartBuilding }) => {
  const steps = [
    {
      step: '01',
      title: 'Publish Your Idea',
      description:
        'Specify your project concept, target outcome, category, and required skills. Veyra gives your idea a structured home.',
      details: [
        'Define exact roles needed (e.g. Frontend Engineer, UX Designer, AI Specialist)',
        'Set expected time commitment (Full-time, Part-time, Flexible)',
        'Categorize by domain (Technology, Research, Creative, Social Impact)'
      ]
    },
    {
      step: '02',
      title: 'Find Your People',
      description:
        'Collaborators discover your project through skill filtering and category search, submitting applications detailing their relevant experience.',
      details: [
        'Review applicant profiles, verified skill lists, and portfolio repositories',
        'Directly accept or reject applicants with a transparent status flow',
        'Automatically add accepted applicants into your project team roster'
      ]
    },
    {
      step: '03',
      title: 'Build Together in Workspace',
      description:
        'Organize execution in a clean project workspace with structured tasks, milestones, and progress tracking.',
      details: [
        'Set phased milestones (Research -> Design -> Development -> Testing -> Launch)',
        'Assign tasks to specific team members with due dates and priority tags',
        'Maintain momentum through transparent milestone accountability'
      ]
    },
    {
      step: '04',
      title: 'Show What You Built (Proof of Work)',
      description:
        'When a project completes, Veyra generates a public proof-of-work record verifying what each team member contributed.',
      details: [
        'Showcase real executed outcomes rather than self-reported claims',
        'Provide verifiable links to live builds, code repositories, or media',
        'Build long-term collaboration credentials for future opportunities'
      ]
    }
  ];

  return (
    <div className="bg-black text-white min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-12 animate-fade-in">
      <div className="text-center max-w-2xl mx-auto space-y-4 pt-4">
        <span className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-500">
          The Veyra Framework
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">How Veyra Works</h1>
        <p className="text-sm sm:text-base text-zinc-400">
          A structured product lifecycle designed to turn raw concepts into functional teams, real execution, and verifiable proof of work.
        </p>
      </div>

      <div className="space-y-8">
        {steps.map((item) => (
          <div
            key={item.step}
            className="p-6 sm:p-8 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-4 relative"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-900 pb-4">
              <span className="text-3xl font-mono font-bold text-zinc-600">{item.step}</span>
              <h3 className="text-xl font-bold text-white sm:text-right">{item.title}</h3>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">{item.description}</p>

            <ul className="space-y-2 pt-2">
              {item.details.map((detail, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-zinc-400">
                  <CheckCircle2 size={16} className="text-zinc-300 shrink-0 mt-0.5" />
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="p-8 rounded-2xl bg-zinc-950 border border-zinc-800 text-center space-y-4">
        <h3 className="text-2xl font-bold text-white">Ready to turn your idea into reality?</h3>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
          Start building today on Veyra and find the collaborators capable of bringing your vision to life.
        </p>
        <button
          onClick={onStartBuilding}
          className="px-8 py-3.5 bg-white text-black font-semibold rounded-xl text-sm hover:bg-zinc-200 transition-all shadow-lg inline-flex items-center gap-2"
        >
          <span>Start Building</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};
