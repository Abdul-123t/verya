import React from 'react';

export const AbstractHeroVisual: React.FC = () => {
  return (
    <div className="relative w-full max-w-4xl mx-auto my-8 pointer-events-none select-none">
      {/* Background radial glow specifically tailored for the diagram */}
      <div className="absolute inset-0 bg-radial-hero opacity-80 blur-2xl -z-10" />

      <div className="relative w-full h-[180px] sm:h-[220px] rounded-2xl border border-zinc-800/60 bg-zinc-950/40 backdrop-blur-md overflow-hidden p-4 sm:p-6 shadow-2xl flex flex-col justify-between">
        {/* Fine grid overlay inside diagram container */}
        <div className="absolute inset-0 bg-grid-pattern opacity-10 bg-grid-mask" />
        <div className="absolute top-0 right-0 p-3 flex items-center gap-1.5 text-[10px] font-mono text-zinc-500 uppercase tracking-widest border-b border-l border-zinc-800/60 rounded-bl-lg bg-zinc-950/80">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse"></span>
          <span>Abstract Collaboration Matrix</span>
        </div>

        {/* SVG Node Path Network */}
        <svg
          className="absolute inset-0 w-full h-full stroke-zinc-800"
          preserveAspectRatio="none"
          viewBox="0 0 800 200"
          fill="none"
        >
          {/* Subtle grid guidelines */}
          <line x1="0" y1="100" x2="800" y2="100" stroke="rgba(255,255,255,0.04)" strokeDasharray="4 4" />
          <line x1="200" y1="0" x2="200" y2="200" stroke="rgba(255,255,255,0.04)" strokeDasharray="4 4" />
          <line x1="400" y1="0" x2="400" y2="200" stroke="rgba(255,255,255,0.04)" strokeDasharray="4 4" />
          <line x1="600" y1="0" x2="600" y2="200" stroke="rgba(255,255,255,0.04)" strokeDasharray="4 4" />

          {/* Primary geometric connecting lines */}
          <path
            d="M 120 100 Q 260 40, 360 100 T 680 100"
            stroke="rgba(255, 255, 255, 0.25)"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <path
            d="M 120 100 Q 260 160, 360 100 T 680 100"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="1"
          />

          {/* Subtle glow paths */}
          <path
            d="M 120 100 L 360 100 L 680 100"
            stroke="rgba(255, 255, 255, 0.15)"
            strokeWidth="1"
          />

          {/* Animated node pulses along vector line */}
          <circle cx="120" cy="100" r="28" fill="rgba(255, 255, 255, 0.02)" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1" />
          <circle cx="360" cy="100" r="32" fill="rgba(255, 255, 255, 0.02)" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1" />
          <circle cx="680" cy="100" r="28" fill="rgba(255, 255, 255, 0.02)" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1" />

          {/* Glowing node centers */}
          <circle cx="120" cy="100" r="4" fill="#ffffff" />
          <circle cx="360" cy="100" r="5" fill="#ffffff" />
          <circle cx="680" cy="100" r="4" fill="#ffffff" />
        </svg>

        {/* Labels Overlay */}
        <div className="relative z-10 grid grid-cols-3 h-full items-center text-center px-4 sm:px-12">
          {/* Step 1: Idea */}
          <div className="flex flex-col items-center justify-center space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">01 / Concept</span>
            <span className="text-xs sm:text-sm font-semibold text-white tracking-wide">IDEA</span>
            <span className="text-[10px] text-zinc-400 font-mono hidden sm:inline">Vision & Scope</span>
          </div>

          {/* Step 2: Collaboration */}
          <div className="flex flex-col items-center justify-center space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">02 / Synergy</span>
            <span className="text-xs sm:text-sm font-semibold text-white tracking-wide">PEOPLE & TEAM</span>
            <span className="text-[10px] text-zinc-300 font-mono hidden sm:inline">Skills & Alignment</span>
          </div>

          {/* Step 3: Project */}
          <div className="flex flex-col items-center justify-center space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">03 / Execution</span>
            <span className="text-xs sm:text-sm font-semibold text-white tracking-wide">PROJECT</span>
            <span className="text-[10px] text-zinc-400 font-mono hidden sm:inline">Proof of Work</span>
          </div>
        </div>

        {/* Bottom coordinate ticks */}
        <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-zinc-600 border-t border-zinc-900 pt-2">
          <span>VECTOR INDEX: 0x8F9A</span>
          <span className="hidden sm:inline">NODES: ACTIVE</span>
          <span>VEYRA PROTOCOL v1.0</span>
        </div>
      </div>
    </div>
  );
};
