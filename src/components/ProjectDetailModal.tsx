import React, { useState, useEffect } from 'react';
import { X, Users, Sparkles, Clock, CheckCircle2, AlertCircle, Loader2, Send, ShieldCheck, ArrowRight, Trash2 } from 'lucide-react';
import { ApplicationModal } from './ApplicationModal.js';

interface ProjectDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string | null;
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  onNavigateDashboard?: () => void;
  onViewUserProfile?: (username: string) => void;
  onOpenWorkspace?: (projectId: string) => void;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  isOpen,
  onClose,
  projectId,
  isAuthenticated,
  onOpenAuth,
  onNavigateDashboard,
  onViewUserProfile,
  onOpenWorkspace
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const fetchProjectDetail = async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('veyra_token');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/projects/${projectId}`, { headers });
      if (!res.ok) throw new Error('Project not found');

      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || 'Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && projectId) {
      fetchProjectDetail();
    } else {
      setData(null);
    }
  }, [isOpen, projectId]);

  const handleWithdrawApplication = async () => {
    if (!projectId || !data?.project) return;
    setWithdrawing(true);

    try {
      const token = localStorage.getItem('veyra_token');
      // Find my application
      const appsRes = await fetch('/api/projects/my/applications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (appsRes.ok) {
        const apps = await appsRes.json();
        const myApp = apps.find((a: any) => a.projectId === projectId);
        if (myApp) {
          await fetch(`/api/projects/applications/${myApp.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          });
          fetchProjectDetail();
        }
      }
    } catch (err) {
      console.error('Withdraw error:', err);
    } finally {
      setWithdrawing(false);
    }
  };

  if (!isOpen) return null;

  const project = data?.project;
  const members = data?.members || [];
  const isOwner = data?.isOwner || false;
  const userApplicationStatus = data?.userApplicationStatus;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
        <div className="relative w-full max-w-3xl bg-zinc-950 border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          {/* Top Header Bar */}
          <div className="flex justify-between items-start gap-4 pb-4 border-b border-zinc-900">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                <span>{project?.category || 'Project Detail'}</span>
                {project?.status && (
                  <span className="text-emerald-400 font-sans font-medium px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-900/60">
                    {project.status}
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                {project?.title || 'Loading Project...'}
              </h2>
            </div>

            <button
              onClick={onClose}
              aria-label="Close project details modal"
              className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X size={18} />
            </button>
          </div>

          {loading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 size={24} className="animate-spin text-white mx-auto" />
              <p className="text-xs font-mono text-zinc-500">Retrieving project record...</p>
            </div>
          ) : error ? (
            <div className="py-12 text-center space-y-3">
              <AlertCircle size={24} className="text-red-400 mx-auto" />
              <p className="text-xs text-red-200">{error}</p>
            </div>
          ) : (
            <div className="space-y-6 text-xs text-zinc-300">
              {/* Owner Info & Key Metadata */}
              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      if (onViewUserProfile && project.ownerUsername) {
                        onClose();
                        onViewUserProfile(project.ownerUsername);
                      }
                    }}
                    className="group flex items-center gap-3 text-left focus:outline-none"
                  >
                    <img
                      src={project.ownerAvatar}
                      alt={project.ownerName}
                      className="w-10 h-10 rounded-full bg-zinc-800 object-cover border border-zinc-700 group-hover:border-white transition-colors"
                    />
                    <div>
                      <p className="font-bold text-white text-sm group-hover:underline">{project.ownerName}</p>
                      <p className="text-[11px] text-zinc-400 font-mono">@{project.ownerUsername} • Project Founder</p>
                    </div>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-zinc-400 font-mono text-[11px]">
                  <span>Team Size: <strong className="text-white font-sans">{members.length} / {project.teamSize}</strong></span>
                  <span>Commitment: <strong className="text-white font-sans">{project.commitment}</strong></span>
                </div>
              </div>

              {/* Problem Statement */}
              {project.problem && (
                <div className="space-y-1.5">
                  <h4 className="font-bold text-white uppercase tracking-wider text-[11px] text-zinc-400 font-mono">
                    Problem Statement
                  </h4>
                  <div className="p-3.5 rounded-lg bg-zinc-900/40 border border-zinc-900 text-zinc-300 leading-relaxed">
                    {project.problem}
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="space-y-1.5">
                <h4 className="font-bold text-white uppercase tracking-wider text-[11px] text-zinc-400 font-mono">
                  Project Concept & Objectives
                </h4>
                <div className="p-3.5 rounded-lg bg-zinc-900/40 border border-zinc-900 text-zinc-300 leading-relaxed whitespace-pre-line">
                  {project.description}
                </div>
              </div>

              {/* Required Skills */}
              {project.requiredSkills && project.requiredSkills.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-white uppercase tracking-wider text-[11px] text-zinc-400 font-mono">
                    Required Competencies
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {project.requiredSkills.map((sk: string) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-medium"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Team Roster */}
              <div className="space-y-3 pt-4 border-t border-zinc-900">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-white uppercase tracking-wider text-[11px] text-zinc-400 font-mono flex items-center gap-1.5">
                    <Users size={14} />
                    <span>Current Team ({members.length})</span>
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {members.map((m: any) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        if (onViewUserProfile && m.username) {
                          onClose();
                          onViewUserProfile(m.username);
                        }
                      }}
                      className="p-3 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 flex items-center gap-3 transition-colors text-left group"
                    >
                      <img
                        src={m.avatarUrl}
                        alt={m.fullName}
                        className="w-8 h-8 rounded-full bg-zinc-800 object-cover flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-white truncate text-xs group-hover:underline">{m.fullName}</p>
                        <p className="text-[10px] text-zinc-400 flex items-center justify-between mt-0.5">
                          <span className="text-zinc-300 font-medium">{m.role}</span>
                          <span className="font-mono text-zinc-500">@{m.username}</span>
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions & Applications Status */}
              <div className="pt-6 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-zinc-500 text-[11px] font-mono">
                  Posted on {new Date(project.createdAt).toLocaleDateString()}
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  {isOwner ? (
                    <div className="flex items-center gap-2">
                      {onOpenWorkspace && projectId && (
                        <button
                          onClick={() => {
                            onClose();
                            onOpenWorkspace(projectId);
                          }}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-md"
                        >
                          <span>Open Workspace</span>
                          <ArrowRight size={14} />
                        </button>
                      )}
                      {onNavigateDashboard && (
                        <button
                          onClick={() => {
                            onClose();
                            onNavigateDashboard();
                          }}
                          className="px-4 py-2 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all flex items-center gap-1.5"
                        >
                          <span>Manage in Dashboard</span>
                        </button>
                      )}
                    </div>
                  ) : userApplicationStatus === 'pending' ? (
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1.5 rounded-lg bg-amber-950/80 border border-amber-800/80 text-amber-200 text-xs font-semibold flex items-center gap-1.5">
                        <Clock size={14} />
                        <span>Application Pending Review</span>
                      </span>
                      <button
                        onClick={handleWithdrawApplication}
                        disabled={withdrawing}
                        className="px-3 py-1.5 bg-zinc-900 hover:bg-red-950/80 border border-zinc-800 hover:border-red-800 text-zinc-400 hover:text-red-200 rounded-lg text-xs font-medium transition-colors"
                      >
                        {withdrawing ? 'Withdrawing...' : 'Withdraw'}
                      </button>
                    </div>
                  ) : userApplicationStatus === 'accepted' ? (
                    <div className="flex items-center gap-2">
                      <span className="px-3.5 py-2 rounded-lg bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs font-semibold flex items-center gap-1.5">
                        <CheckCircle2 size={14} />
                        <span>Accepted Team Member</span>
                      </span>
                      {onOpenWorkspace && projectId && (
                        <button
                          onClick={() => {
                            onClose();
                            onOpenWorkspace(projectId);
                          }}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-md"
                        >
                          <span>Open Workspace</span>
                          <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                  ) : userApplicationStatus === 'rejected' ? (
                    <span className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs">
                      Application Declined
                    </span>
                  ) : isAuthenticated ? (
                    <button
                      onClick={() => setApplyModalOpen(true)}
                      className="px-6 py-2.5 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all flex items-center gap-2 shadow-md"
                    >
                      <Send size={14} />
                      <span>Apply to Collaborate</span>
                    </button>
                  ) : (
                    <button
                      onClick={onOpenAuth}
                      className="px-6 py-2.5 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all flex items-center gap-2"
                    >
                      <span>Sign In to Apply</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ApplicationModal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        projectId={projectId || ''}
        projectTitle={project?.title || ''}
        onApplicationSubmitted={() => {
          setApplyModalOpen(false);
          fetchProjectDetail();
        }}
      />
    </>
  );
};
