import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Plus, Loader2, Users, ArrowRight } from 'lucide-react';
import { ProjectDetailModal } from '../components/ProjectDetailModal.js';
import { CreateProjectModal } from '../components/CreateProjectModal.js';
import { useAuth } from '../lib/AuthContext.js';

interface DiscoverPageProps {
  onStartBuilding: () => void;
  onNavigateDashboard?: () => void;
  onViewUserProfile?: (username: string) => void;
}

export interface RealProject {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerUsername: string;
  ownerAvatar: string;
  title: string;
  description: string;
  problem: string;
  aims: string;
  category: string;
  status: 'Idea' | 'Recruiting' | 'Building' | 'Completed';
  teamSize: number;
  commitment: string;
  requiredSkills: string[];
  memberCount: number;
  createdAt: string;
}

export const DiscoverPage: React.FC<DiscoverPageProps> = ({ onStartBuilding, onNavigateDashboard, onViewUserProfile }) => {
  const { isAuthenticated } = useAuth();
  const [projects, setProjects] = useState<RealProject[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  // Modals
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      let url = `/api/projects?category=${encodeURIComponent(selectedCategory)}`;
      if (searchTerm.trim()) {
        url += `&search=${encodeURIComponent(searchTerm.trim())}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (e) {
      console.error('Failed to fetch projects from database:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [selectedCategory]);

  const categories = [
    'All',
    'AI & Data Science',
    'Enterprise & Infrastructure',
    'Clean Energy & Sustainability',
    'Healthcare & Research',
    'Design & Media',
    'Financial Technology'
  ];

  const handleCreateProjectClick = () => {
    if (isAuthenticated) {
      setCreateModalOpen(true);
    } else {
      onStartBuilding();
    }
  };

  return (
    <div className="bg-[#030304] text-white min-h-[calc(100vh-4rem)] px-4 sm:px-6 lg:px-8 py-10 max-w-6xl mx-auto space-y-10 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-900 pb-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
            <span>Project Directory</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Discover Early Project Briefs
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
            Find active project concepts, inspect required technical competencies, and connect directly with founding creators.
          </p>
        </div>

        <button
          onClick={handleCreateProjectClick}
          className="px-5 py-2.5 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all flex items-center gap-1.5 shadow-md shrink-0"
        >
          <Plus size={15} />
          <span>Post a Project</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-3 text-zinc-400" size={15} />
            <input
              id="discover-search"
              type="text"
              aria-label="Search projects or required skills"
              placeholder="Search projects or required skills..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchProjects()}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-2 md:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-white text-black font-semibold'
                    : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Projects Grid or Honest Empty State */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <Loader2 size={24} className="animate-spin text-white mx-auto" />
          <p className="text-xs font-mono text-zinc-500">Querying project repository...</p>
        </div>
      ) : projects.length === 0 ? (
        /* Honest Early Stage Empty State */
        <div className="p-8 sm:p-12 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 shadow-2xl space-y-8 max-w-3xl mx-auto text-center backdrop-blur-md">
          <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto text-white shadow-inner">
            <Sparkles size={22} className="text-zinc-300" />
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Projects are just getting started.
            </h2>
            <p className="text-sm text-zinc-400 max-w-xl mx-auto leading-relaxed">
              Be one of the first people to bring an idea to Veyra. We are currently inviting founders, engineers, researchers, and creators to post the first wave of project concepts and form founding teams.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={handleCreateProjectClick}
              className="px-8 py-3.5 bg-white text-black font-semibold rounded-lg text-sm hover:bg-zinc-200 transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)] inline-flex items-center gap-2 group"
            >
              <Plus size={16} />
              <span>Create a Project</span>
            </button>
          </div>

          {/* Value pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-zinc-900/80 text-left">
            <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/60 space-y-1.5">
              <span className="text-xs font-mono font-bold text-white block">01 / Concept</span>
              <p className="text-xs font-semibold text-zinc-200">Share your vision</p>
              <p className="text-[11px] text-zinc-400 leading-normal">
                Define the problem, objectives, and scope of your idea.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/60 space-y-1.5">
              <span className="text-xs font-mono font-bold text-white block">02 / Roles</span>
              <p className="text-xs font-semibold text-zinc-200">Specify needed skills</p>
              <p className="text-[11px] text-zinc-400 leading-normal">
                Detail developer, designer, or domain roles required.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/60 space-y-1.5">
              <span className="text-xs font-mono font-bold text-white block">03 / Synergy</span>
              <p className="text-xs font-semibold text-zinc-200">Build your team</p>
              <p className="text-[11px] text-zinc-400 leading-normal">
                Connect with early collaborators and build together.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Real Projects Directory */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((p) => (
            <div
              key={p.id}
              onClick={() => setSelectedProjectId(p.id)}
              className="p-6 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 transition-all flex flex-col justify-between space-y-5 cursor-pointer group"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs font-mono text-zinc-400">
                  <span>{p.category}</span>
                  <span className="text-emerald-400 font-sans font-medium px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-900/60">
                    {p.status}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white group-hover:text-zinc-200 transition-colors">
                  {p.title}
                </h3>
                <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
                  {p.description}
                </p>

                {p.requiredSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {p.requiredSkills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-400"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-zinc-900 flex items-center justify-between text-xs text-zinc-400">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onViewUserProfile && p.ownerUsername) {
                      onViewUserProfile(p.ownerUsername);
                    }
                  }}
                  className="flex items-center gap-2 hover:text-white transition-colors"
                >
                  <img
                    src={p.ownerAvatar}
                    alt={p.ownerName}
                    className="w-5 h-5 rounded-full bg-zinc-800 object-cover"
                  />
                  <span>By {p.ownerName}</span>
                </button>

                <div className="flex items-center gap-1.5 text-white font-medium group-hover:translate-x-0.5 transition-transform">
                  <span>View Details</span>
                  <ArrowRight size={13} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Detail Modal */}
      <ProjectDetailModal
        isOpen={!!selectedProjectId}
        onClose={() => setSelectedProjectId(null)}
        projectId={selectedProjectId}
        isAuthenticated={isAuthenticated}
        onOpenAuth={onStartBuilding}
        onNavigateDashboard={onNavigateDashboard}
        onViewUserProfile={onViewUserProfile}
      />

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onProjectCreated={() => {
          fetchProjects();
        }}
      />
    </div>
  );
};
