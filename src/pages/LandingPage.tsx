import React from 'react';
import { ArrowRight, Sparkles, ShieldCheck, Quote, Instagram } from 'lucide-react';
import { AbstractHeroVisual } from '../components/AbstractHeroVisual';
import { ProductPreview } from '../components/ProductPreview';

interface LandingPageProps {
  onStartBuilding: () => void;
  onExploreProjects: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartBuilding,
  onExploreProjects
}) => {
  return (
    <div className="bg-[#030304] text-white min-h-screen relative overflow-hidden bg-noise">
      {/* ---------------- HERO SECTION ---------------- */}
      <section className="hero-section relative pt-20 pb-20 md:pt-28 md:pb-28 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto text-center border-b border-zinc-900/80 overflow-hidden">
        {/* Subtle radial atmosphere, low-contrast grid, and texture overlay behind hero */}
        <div className="absolute inset-0 bg-radial-hero opacity-90 pointer-events-none -z-10" />
        <div className="absolute inset-0 bg-grid-pattern bg-grid-mask opacity-15 pointer-events-none -z-10" />
        <div className="absolute inset-0 bg-noise opacity-30 pointer-events-none -z-10" />

        <div className="space-y-6 max-w-4xl mx-auto">
          {/* Subtle status tag */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900/80 border border-zinc-800/80 text-xs font-mono text-zinc-300 backdrop-blur-md shadow-sm animate-fade-in">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
            <span>Collaboration Engine for Early Builders</span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.08] text-white animate-fade-in delay-75">
            You have the idea.<br className="hidden sm:inline" /> Find the people to build it.
          </h1>

          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed font-normal animate-fade-in delay-150">
            Veyra helps people find collaborators, form teams, and turn ideas into real projects.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in delay-200">
            <button
              onClick={onStartBuilding}
              className="w-full sm:w-auto px-8 py-3.5 bg-white text-black font-semibold rounded-lg text-sm hover:bg-zinc-200 transition-all shadow-[0_0_25px_rgba(255,255,255,0.15)] flex items-center justify-center gap-2 group"
            >
              <span>Start Building</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* Abstract Geometry Vision Diagram */}
        <div className="mt-10 animate-fade-in delay-300">
          <AbstractHeroVisual />
        </div>
      </section>

      {/* ---------------- PROBLEM SECTION ---------------- */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto text-center border-b border-zinc-900/80 bg-zinc-950/40">
        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block mb-3">
          The Problem
        </span>
        <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white mb-6 max-w-2xl mx-auto">
          Great ideas are everywhere. The right teams aren't.
        </h2>
        <div className="space-y-4 text-base sm:text-lg text-zinc-400 leading-relaxed max-w-2xl mx-auto">
          <p>
            Having an idea is easy. Finding the right people to build it with is often the hard part.
          </p>
          <p className="text-zinc-300 font-medium">
            Veyra is being built to make that easier.
          </p>
        </div>
      </section>

      {/* ---------------- HOW IT WORKS SECTION ---------------- */}
      <section className="relative py-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto border-b border-zinc-900/80">
        <div className="absolute inset-0 bg-grid-pattern opacity-10 bg-grid-mask pointer-events-none -z-10" />

        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block mb-2">
            Product Workflow
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            How Veyra Works
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-xl bg-zinc-950/80 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-4 shadow-lg backdrop-blur-sm">
            <span className="text-2xl font-mono font-bold text-zinc-600 block">01</span>
            <h3 className="text-base font-bold text-white">Share an idea</h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Describe your project concept, objectives, and the specific roles or skills you need.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-zinc-950/80 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-4 shadow-lg backdrop-blur-sm">
            <span className="text-2xl font-mono font-bold text-zinc-600 block">02</span>
            <h3 className="text-base font-bold text-white">Find collaborators</h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Connect with people who have the skills, ambition, and interest to build it with you.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-zinc-950/80 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-4 shadow-lg backdrop-blur-sm">
            <span className="text-2xl font-mono font-bold text-zinc-600 block">03</span>
            <h3 className="text-base font-bold text-white">Build together</h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Form your team, establish milestones, and execute on your shared vision.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-zinc-950/80 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-4 shadow-lg backdrop-blur-sm">
            <span className="text-2xl font-mono font-bold text-zinc-600 block">04</span>
            <h3 className="text-base font-bold text-white">Show what you built</h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Turn your completed projects into clear proof of work and collaboration history.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- PRODUCT INTERFACE PREVIEW SECTION ---------------- */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto text-center border-b border-zinc-900/80">
        <div className="absolute inset-0 bg-radial-mid pointer-events-none -z-10" />
        <div className="max-w-2xl mx-auto mb-6">
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block mb-2">
            The Veyra Experience
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Designed for clear alignment & execution
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-3 leading-relaxed">
            Explore how project concepts, required competencies, and team milestones are structured inside the platform.
          </p>
        </div>

        <ProductPreview onStartBuilding={onStartBuilding} />
      </section>

      {/* ---------------- PHILOSOPHY SECTION ---------------- */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto text-center border-b border-zinc-900/80">
        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block mb-3">
          Our Philosophy
        </span>
        <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white mb-6">
          Build with people, not alone.
        </h2>
        <p className="text-base sm:text-lg text-zinc-400 leading-relaxed">
          Veyra is being built around the belief that ideas become stronger when the right people can find each other and work together.
        </p>
      </section>

      {/* ---------------- FOUNDER SECTION ---------------- */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto border-b border-zinc-900/80">
        <div className="p-8 sm:p-10 rounded-xl bg-zinc-950/90 border border-zinc-800/90 shadow-2xl space-y-6 relative overflow-hidden backdrop-blur-md">
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block">
            Founder
          </span>

          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Why I started Veyra
          </h2>

          <div className="text-base sm:text-lg text-zinc-200 leading-relaxed border-l-2 border-zinc-700 pl-4 space-y-3 font-normal italic">
            <p>
              "Great ideas shouldn't die because you couldn't find the right people to build them with."
            </p>
            <p>
              "I saw talented people with ideas, skills, and ambition struggling to find the right collaborators and turn those ideas into real projects."
            </p>
            <p>
              "That's the problem I want Veyra to solve."
            </p>
          </div>

          <div className="pt-4 border-t border-zinc-900">
            <p className="font-bold text-white text-sm">Hassan Abdulsatar</p>
            <p className="text-xs text-zinc-500">Founder, Veyra</p>
          </div>
        </div>
      </section>

      {/* ---------------- EARLY STAGE POSITIONING ---------------- */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto text-center border-b border-zinc-900/80">
        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-zinc-500 block mb-3">
          Early Stage
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-4">
          We're building Veyra from the ground up.
        </h2>
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed mb-8 max-w-xl mx-auto">
          We're building the foundation for a platform where ideas can find the people needed to bring them to life. We're early. We're learning. And we're building carefully.
        </p>
        <button
          onClick={onStartBuilding}
          className="px-6 py-3 bg-white text-black font-semibold rounded-lg text-sm hover:bg-zinc-200 transition-all shadow-md inline-flex items-center gap-2"
        >
          <span>Start Building</span>
          <ArrowRight size={16} />
        </button>
      </section>

      {/* ---------------- FINAL CALL TO ACTION ---------------- */}
      <section className="relative py-28 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto text-center space-y-6">
        <div className="absolute inset-0 bg-radial-cta pointer-events-none -z-10" />

        <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          What will you build?
        </h2>
        <p className="text-base sm:text-lg text-zinc-400 max-w-xl mx-auto">
          Have an idea? Find the people to build it with.
        </p>

        <div className="pt-2 flex flex-col items-center gap-4">
          <button
            onClick={onStartBuilding}
            className="px-8 py-3.5 bg-white text-black font-semibold rounded-lg text-base hover:bg-zinc-200 transition-all shadow-[0_0_30px_rgba(255,255,255,0.2)] inline-flex items-center gap-2 group"
          >
            <span>Start Building</span>
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>

          <a
            href="https://www.instagram.com/verya.hq/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Veyra on Instagram"
            className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-zinc-300 transition-colors pt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-2.5 py-1"
          >
            <Instagram size={14} />
            <span>Follow Veyra on Instagram</span>
          </a>
        </div>
      </section>
    </div>
  );
};


