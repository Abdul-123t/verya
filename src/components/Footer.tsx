import React from 'react';
import { VeyraLogo } from './VeyraLogo.js';
import { Instagram } from 'lucide-react';

export const Footer: React.FC<{ setActiveTab: (tab: string) => void }> = ({ setActiveTab }) => {
  return (
    <footer className="bg-zinc-950 text-zinc-400 border-t border-zinc-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
        {/* COLUMN 1 — VEYRA */}
        <div className="space-y-4">
          <VeyraLogo size="md" theme="dark" />
          <p className="text-xs text-zinc-400 leading-relaxed max-w-sm">
            Turn ideas into reality. Find the right collaborators, build together, and show what you create.
          </p>
        </div>

        {/* COLUMN 2 — PRODUCT */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">Product</h4>
          <ul className="space-y-2.5 text-xs">
            <li>
              <button
                onClick={() => setActiveTab('discover')}
                className="text-zinc-400 hover:text-white transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded py-0.5"
              >
                Discover Projects
              </button>
            </li>
            <li>
              <button
                onClick={() => setActiveTab('how-it-works')}
                className="text-zinc-400 hover:text-white transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded py-0.5"
              >
                How It Works
              </button>
            </li>
            <li>
              <button
                onClick={() => setActiveTab('about')}
                className="text-zinc-400 hover:text-white transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded py-0.5"
              >
                Founder Vision
              </button>
            </li>
            <li>
              <button
                onClick={() => setActiveTab('discover')}
                className="text-zinc-400 hover:text-white transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded py-0.5"
              >
                Start Building
              </button>
            </li>
          </ul>
        </div>

        {/* COLUMN 3 — SOCIAL */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">Social</h4>
          <div className="pt-0.5">
            <a
              href="https://www.instagram.com/verya.hq/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow Veyra on Instagram"
              className="inline-flex items-center gap-2 text-xs text-zinc-300 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded py-1.5 px-3 bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700"
            >
              <Instagram size={14} className="text-zinc-400" />
              <span>Instagram <span className="text-zinc-500 font-mono">@verya.hq</span></span>
            </a>
          </div>
        </div>
      </div>

      {/* LEGAL / SECONDARY ROW */}
      <div className="max-w-7xl mx-auto mt-12 pt-6 border-t border-zinc-900/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
        <p>© 2026 Veyra. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-6">
          <span className="text-zinc-500 hover:text-zinc-400 transition-colors cursor-default">Privacy Policy</span>
          <span className="text-zinc-500 hover:text-zinc-400 transition-colors cursor-default">Terms of Service</span>
          <span className="text-zinc-500 hover:text-zinc-400 transition-colors cursor-default">Security</span>
        </div>
      </div>
    </footer>
  );
};

