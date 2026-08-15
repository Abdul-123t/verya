import React from 'react';

export const AboutPage: React.FC = () => {
  return (
    <div className="bg-black text-white min-h-[calc(100vh-4rem)] px-4 sm:px-6 lg:px-8 py-12 max-w-3xl mx-auto space-y-12 animate-fade-in">
      {/* Header */}
      <div className="space-y-3 border-b border-zinc-900 pb-8">
        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block">
          About Veyra
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
          Veyra
        </h1>
        <p className="text-base sm:text-lg text-zinc-300 leading-relaxed pt-2">
          Veyra is an early-stage technology company building a better way for people to find collaborators and turn ideas into real projects.
        </p>
      </div>

      {/* Mission */}
      <div className="p-6 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block">
          Our Mission
        </span>
        <p className="text-lg font-semibold text-white">
          Help more people turn ideas into reality.
        </p>
      </div>

      {/* Founder Story */}
      <div className="p-8 sm:p-10 rounded-xl bg-zinc-950 border border-zinc-800 space-y-6">
        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block">
          Founder
        </span>

        <div className="space-y-1">
          <h2 className="text-xl font-bold text-white">Hassan Abdulsatar</h2>
          <p className="text-xs text-zinc-500">Founder, Veyra</p>
        </div>

        <blockquote className="text-base sm:text-lg text-zinc-200 leading-relaxed border-l-2 border-zinc-700 pl-4 space-y-3 font-normal italic">
          <p>
            "Great ideas shouldn't die because you couldn't find the right people to build them with."
          </p>
          <p>
            "I saw talented people with ideas, skills, and ambition struggling to find the right collaborators and turn those ideas into real projects."
          </p>
          <p>
            "That's the problem I want Veyra to solve."
          </p>
        </blockquote>
      </div>

      {/* Early Stage Note */}
      <div className="p-6 rounded-xl bg-zinc-950/60 border border-zinc-900 space-y-2 text-xs text-zinc-400 leading-relaxed">
        <p className="font-semibold text-zinc-300">Building carefully</p>
        <p>
          Veyra is in its earliest stages. We are focused on building a clean, reliable experience for early creators, developers, designers, and researchers to connect and execute on shared projects.
        </p>
      </div>
    </div>
  );
};

