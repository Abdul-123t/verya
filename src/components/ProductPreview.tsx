import React, { useState } from 'react';
import { Layers, Users, Code, ArrowRight, CheckCircle2, ShieldCheck, Clock, Tag } from 'lucide-react';

interface ProductPreviewProps {
  onStartBuilding: () => void;
}

export const ProductPreview: React.FC<ProductPreviewProps> = ({ onStartBuilding }) => {
  const [activeTab, setActiveTab] = useState<'brief' | 'roles' | 'workflow'>('brief');

  return (
    <div className="relative w-full max-w-4xl mx-auto my-12 text-left">
      {/* Ambient background glow behind product window */}
      <div className="absolute -inset-1 bg-gradient-to-r from-zinc-800/20 via-zinc-500/10 to-zinc-800/20 rounded-2xl blur-xl opacity-60 -z-10" />

      {/* Main elevated interface frame */}
      <div className="rounded-xl bg-zinc-950/95 border border-zinc-800/90 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden transition-all">
        {/* Interface Top Bar */}
        <div className="flex flex-wrap items-center justify-between px-4 py-3.5 bg-zinc-900/70 border-b border-zinc-800/80 gap-3">
          {/* Window control dots + title */}
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-700/80"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-800"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-800"></div>
            <span className="text-[11px] font-mono text-zinc-400 font-medium ml-2 border-l border-zinc-800 pl-3">
              Veyra Workspace
            </span>
          </div>

          {/* Interactive view tabs */}
          <div className="flex items-center bg-zinc-950 p-0.5 rounded-lg border border-zinc-800/90 text-[11px] font-mono">
            <button
              onClick={() => setActiveTab('brief')}
              className={`px-3 py-1 rounded-md transition-all ${
                activeTab === 'brief'
                  ? 'bg-zinc-800 text-white font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              01. Concept Brief
            </button>
            <button
              onClick={() => setActiveTab('roles')}
              className={`px-3 py-1 rounded-md transition-all ${
                activeTab === 'roles'
                  ? 'bg-zinc-800 text-white font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              02. Roles & Skills
            </button>
            <button
              onClick={() => setActiveTab('workflow')}
              className={`px-3 py-1 rounded-md transition-all ${
                activeTab === 'workflow'
                  ? 'bg-zinc-800 text-white font-semibold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              03. Team Workflow
            </button>
          </div>

          {/* Demonstration Notice */}
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider hidden sm:inline-block">
            [Interface Demonstration]
          </span>
        </div>

        {/* Tab Content Panel */}
        <div className="p-6 sm:p-8 space-y-6 bg-gradient-to-b from-zinc-950 to-zinc-950/80">
          {activeTab === 'brief' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-900 pb-4">
                <div>
                  <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">
                    Project Category: AI & Distributed Infrastructure
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold text-white mt-1">
                    Neural Graph Memory: Academic Citation Engine
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-xs font-mono text-emerald-400 font-medium px-2.5 py-1 rounded bg-emerald-950/40 border border-emerald-900/60">
                    Status: Recruiting Collaborators
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
                Developing an open-source graph memory engine designed to map semantic relationships between academic research papers, citation networks, and localized vector embeddings.
              </p>

              {/* Grid metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 space-y-1">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Project Lead</span>
                  <p className="font-semibold text-zinc-200">Elena Rostova</p>
                  <p className="text-[11px] text-zinc-400">Computer Science Researcher</p>
                </div>

                <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 space-y-1">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Team Target</span>
                  <p className="font-semibold text-zinc-200">4 Collaborators</p>
                  <p className="text-[11px] text-zinc-400">Systems, UX, Graph Theory</p>
                </div>

                <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 space-y-1">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block">Expected Pace</span>
                  <p className="font-semibold text-zinc-200">8–12 hrs / week</p>
                  <p className="text-[11px] text-zinc-400">Structured Milestones</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'roles' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-zinc-900 pb-4">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">
                  Collaborator Matching Matrix
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white mt-1">
                  Required Competencies & Open Positions
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Frontend Architect</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                      Open Position
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Build interactive vector graph visualizers and research navigation components in React and TypeScript.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-zinc-300 border border-zinc-800">React</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-zinc-300 border border-zinc-800">TypeScript</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-zinc-300 border border-zinc-800">D3.js / Canvas</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Graph Algorithm Specialist</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                      Open Position
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Optimize high-throughput citation indexing pipelines and vector similarity search models.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-zinc-300 border border-zinc-800">Python</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-zinc-300 border border-zinc-800">Vector DBs</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-zinc-300 border border-zinc-800">Graph Theory</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'workflow' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-zinc-900 pb-4">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">
                  Execution Tracking
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white mt-1">
                  Structured Milestones & Deliverables
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={16} className="text-emerald-400" />
                    <div>
                      <p className="font-semibold text-white">Milestone 1: Core Graph Schema & Vector Index</p>
                      <p className="text-[11px] text-zinc-400">Database architecture & citation parser defined</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900/60">
                    Completed
                  </span>
                </div>

                <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Clock size={16} className="text-amber-400" />
                    <div>
                      <p className="font-semibold text-white">Milestone 2: Interactive Web Visualizer</p>
                      <p className="text-[11px] text-zinc-400">Canvas node renderer & citation search</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-900/60">
                    In Progress
                  </span>
                </div>

                <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full border border-zinc-700 flex items-center justify-center text-[9px] text-zinc-500 font-mono">3</div>
                    <div>
                      <p className="font-semibold text-zinc-300">Milestone 3: Academic API Integration & Case Study</p>
                      <p className="text-[11px] text-zinc-500">Public record deployment & team proof-of-work</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                    Upcoming
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Action Footer inside interface preview */}
          <div className="pt-4 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-[11px] font-mono text-zinc-400">
              Ready to post your own concept or apply as a builder?
            </span>
            <button
              onClick={onStartBuilding}
              className="w-full sm:w-auto px-5 py-2.5 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all shadow-md flex items-center justify-center gap-2 group"
            >
              <span>Start Building on Veyra</span>
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
