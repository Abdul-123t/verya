import React, { useState, useEffect } from 'react';
import { useAuth } from '../lib/AuthContext.js';
import { UserSkill } from '../types/index.js';
import { 
  User as UserIcon, Settings, Plus, Sparkles, CheckCircle2, ArrowRight, 
  ShieldCheck, Compass, Briefcase, Layers, Clock, Users, XCircle, Check, Loader2, Send, Trash2
} from 'lucide-react';
import { CreateProjectModal } from '../components/CreateProjectModal.js';
import { ProjectDetailModal } from '../components/ProjectDetailModal.js';

interface DashboardPageProps {
  setActiveTab: (tab: string) => void;
  onViewUserProfile?: (username: string) => void;
  onOpenWorkspace?: (projectId: string) => void;
  initialOpenProjectId?: string | null;
  onClearInitialOpenProjectId?: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  setActiveTab,
  onViewUserProfile,
  onOpenWorkspace,
  initialOpenProjectId,
  onClearInitialOpenProjectId
}) => {
  const { user, profile } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'my-projects' | 'my-applications'>('overview');
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [loading, setLoading] = useState(true);

  // Projects data
  const [myProjects, setMyProjects] = useState<any[]>([]);
  const [myApplications, setMyApplications] = useState<any[]>([]);
  const [selectedProjectApplications, setSelectedProjectApplications] = useState<{ projectId: string; apps: any[] } | null>(null);
  const [loadingApps, setLoadingApps] = useState(false);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [viewProjectId, setViewProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (initialOpenProjectId) {
      setActiveSubTab('my-projects');
      fetchProjectApplications(initialOpenProjectId);
      if (onClearInitialOpenProjectId) {
        onClearInitialOpenProjectId();
      }
    }
  }, [initialOpenProjectId]);

  const fetchUserDataAndProjects = async () => {
    try {
      const token = localStorage.getItem('veyra_token');
      if (!token || !user) return;

      // User details
      const meRes = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (meRes.ok) {
        const data = await meRes.json();
        setSkills(data.skills || []);
      }

      // Fetch projects
      const projRes = await fetch('/api/projects');
      if (projRes.ok) {
        const allProj = await projRes.json();
        const userProjs = allProj.filter((p: any) => p.ownerId === user.id);
        setMyProjects(userProjs);
      }

      // Fetch submitted applications
      const appsRes = await fetch('/api/projects/my/applications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (appsRes.ok) {
        const apps = await appsRes.json();
        setMyApplications(apps);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserDataAndProjects();
  }, [user]);

  const fetchProjectApplications = async (projectId: string) => {
    setLoadingApps(true);
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/${projectId}/applications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const apps = await res.json();
        setSelectedProjectApplications({ projectId, apps });
      }
    } catch (err) {
      console.error('Fetch applications error:', err);
    } finally {
      setLoadingApps(false);
    }
  };

  const handleUpdateApplicationStatus = async (applicationId: string, status: 'accepted' | 'rejected') => {
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/applications/${applicationId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      if (res.ok) {
        if (selectedProjectApplications) {
          fetchProjectApplications(selectedProjectApplications.projectId);
        }
        fetchUserDataAndProjects();
      }
    } catch (err) {
      console.error('Update app status error:', err);
    }
  };

  const handleWithdrawApplication = async (applicationId: string) => {
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/applications/${applicationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchUserDataAndProjects();
      }
    } catch (err) {
      console.error('Withdraw error:', err);
    }
  };

  if (!user) return null;

  const profileCompletionScore = () => {
    let score = 20;
    if (profile?.bio) score += 20;
    if (profile?.location) score += 10;
    if (skills.length > 0) score += 30;
    if (profile?.portfolioUrl || profile?.githubUrl) score += 20;
    return Math.min(score, 100);
  };

  const score = profileCompletionScore();

  return (
    <div className="bg-black text-white min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-zinc-950 border border-zinc-800/80 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-white"></span>
            <span>Early Builder Workspace</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Welcome back, {user.fullName}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            @{user.username} • {user.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-all flex items-center gap-2 shadow-md"
          >
            <Plus size={15} />
            <span>Post Project</span>
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className="px-4 py-2.5 rounded-xl bg-zinc-900 text-zinc-200 hover:text-white border border-zinc-800 hover:border-zinc-700 font-medium text-xs transition-all flex items-center gap-2"
          >
            <UserIcon size={15} />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-900 pb-2 text-xs">
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            activeSubTab === 'overview'
              ? 'bg-zinc-900 text-white'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          Overview
        </button>

        <button
          onClick={() => setActiveSubTab('my-projects')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
            activeSubTab === 'my-projects'
              ? 'bg-zinc-900 text-white'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <span>My Projects</span>
          <span className="px-1.5 py-0.5 rounded-full bg-zinc-800 text-[10px] text-zinc-300">
            {myProjects.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('my-applications')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
            activeSubTab === 'my-applications'
              ? 'bg-zinc-900 text-white'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <span>Submitted Applications</span>
          <span className="px-1.5 py-0.5 rounded-full bg-zinc-800 text-[10px] text-zinc-300">
            {myApplications.length}
          </span>
        </button>
      </div>

      {/* Overview SubTab */}
      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Col: Profile Status & Skills */}
          <div className="space-y-6 lg:col-span-1">
            {/* Completion Progress Card */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800/80 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-white">Profile Readiness</h3>
                <span className="text-xs font-mono font-bold text-zinc-400">{score}%</span>
              </div>

              <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-white h-full transition-all duration-500"
                  style={{ width: `${score}%` }}
                ></div>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">
                {score < 100
                  ? 'Add your skills, bio, and portfolio links so collaborators can evaluate your fit.'
                  : 'Your profile is fully ready for project discovery and team matching.'}
              </p>

              {score < 100 && (
                <button
                  onClick={() => setActiveTab('profile')}
                  className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white rounded-lg border border-zinc-800 transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Complete Profile</span>
                  <ArrowRight size={14} />
                </button>
              )}
            </div>

            {/* User Skills Quick View */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800/80 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-white">Your Skills ({skills.length})</h3>
                <button
                  onClick={() => setActiveTab('profile')}
                  className="text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  Manage
                </button>
              </div>

              {skills.length === 0 ? (
                <div className="text-center py-6 border border-dashed border-zinc-800 rounded-xl space-y-2">
                  <p className="text-xs text-zinc-500">No skills added yet.</p>
                  <button
                    onClick={() => setActiveTab('profile')}
                    className="text-xs font-semibold text-white underline hover:opacity-80"
                  >
                    Add skills to your profile
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <span
                      key={s.id}
                      className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-200"
                    >
                      {s.skillName}{' '}
                      <span className="text-[10px] text-zinc-500">({s.proficiency})</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Col: Quick Actions & Status */}
          <div className="space-y-6 lg:col-span-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => setActiveTab('discover')}
                className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-zinc-700 transition-all cursor-pointer space-y-3 group"
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-white group-hover:scale-105 transition-transform">
                  <Compass size={20} />
                </div>
                <h4 className="font-bold text-white text-sm">Discover Project Briefs</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Browse project concepts, required technical competencies, and connect with other founders.
                </p>
              </div>

              <div
                onClick={() => setCreateModalOpen(true)}
                className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-zinc-700 transition-all cursor-pointer space-y-3 group"
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center text-white group-hover:scale-105 transition-transform">
                  <Plus size={20} />
                </div>
                <h4 className="font-bold text-white text-sm">Post a New Project Brief</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Define your project goals, required developer or designer roles, and invite early collaborators.
                </p>
              </div>
            </div>

            {/* Recent Activity summary */}
            <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800/80 space-y-4 text-xs">
              <h3 className="font-bold text-white text-sm">Collaboration Summary</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/60 space-y-1">
                  <span className="text-zinc-500 block">Projects Created</span>
                  <span className="text-xl font-bold text-white">{myProjects.length}</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/60 space-y-1">
                  <span className="text-zinc-500 block">Submitted Applications</span>
                  <span className="text-xl font-bold text-white">{myApplications.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* My Projects SubTab */}
      {activeSubTab === 'my-projects' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-white">Projects You Founded</h2>
            <button
              onClick={() => setCreateModalOpen(true)}
              className="px-4 py-2 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>Post New Project</span>
            </button>
          </div>

          {myProjects.length === 0 ? (
            <div className="p-10 rounded-2xl bg-zinc-950 border border-zinc-800 text-center space-y-4">
              <Layers size={24} className="text-zinc-500 mx-auto" />
              <div>
                <p className="font-bold text-white text-sm">You haven't created any projects yet.</p>
                <p className="text-xs text-zinc-400 mt-1">Post a project brief to start assembling your founding team.</p>
              </div>
              <button
                onClick={() => setCreateModalOpen(true)}
                className="px-5 py-2 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200"
              >
                Create Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {myProjects.map((p) => (
                <div key={p.id} className="p-6 rounded-xl bg-zinc-950 border border-zinc-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-900 pb-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                        <span>{p.category}</span>
                        <span className="text-emerald-400 font-sans font-medium px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-900/60">
                          {p.status}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white mt-1">{p.title}</h3>
                    </div>

                    <div className="flex items-center gap-2">
                      {onOpenWorkspace && (
                        <button
                          onClick={() => onOpenWorkspace(p.id)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
                        >
                          Open Workspace
                        </button>
                      )}
                      <button
                        onClick={() => setViewProjectId(p.id)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium"
                      >
                        View Public Page
                      </button>
                      <button
                        onClick={() => fetchProjectApplications(p.id)}
                        className="px-3 py-1.5 rounded-lg bg-white text-black font-semibold text-xs hover:bg-zinc-200"
                      >
                        Manage Applicants
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-300 leading-relaxed">{p.description}</p>

                  {/* Applicants Drawer if selected */}
                  {selectedProjectApplications?.projectId === p.id && (
                    <div className="mt-4 p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-4 animate-fade-in">
                      <div className="flex justify-between items-center pb-2 border-b border-zinc-800">
                        <h4 className="font-bold text-white text-xs flex items-center gap-2">
                          <Users size={14} />
                          <span>Received Applications ({selectedProjectApplications.apps.length})</span>
                        </h4>
                        <button
                          onClick={() => setSelectedProjectApplications(null)}
                          className="text-xs text-zinc-500 hover:text-white"
                        >
                          Close
                        </button>
                      </div>

                      {loadingApps ? (
                        <div className="py-4 text-center">
                          <Loader2 size={18} className="animate-spin text-white mx-auto" />
                        </div>
                      ) : selectedProjectApplications.apps.length === 0 ? (
                        <p className="text-xs text-zinc-500 text-center py-4">
                          No applications received for this project yet.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {selectedProjectApplications.apps.map((app) => (
                            <div
                              key={app.id}
                              className="p-4 rounded-lg bg-zinc-950 border border-zinc-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs"
                            >
                              <div className="space-y-1">
                                <button
                                  onClick={() => onViewUserProfile && onViewUserProfile(app.username)}
                                  className="flex items-center gap-2 hover:underline text-left group"
                                >
                                  <img
                                    src={app.avatarUrl}
                                    alt={app.fullName}
                                    className="w-6 h-6 rounded-full bg-zinc-800 object-cover flex-shrink-0"
                                  />
                                  <span className="font-bold text-white group-hover:text-zinc-200">{app.fullName}</span>
                                  <span className="text-zinc-500 font-mono">@{app.username}</span>
                                  <span className="text-[10px] text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                                    {app.experienceLevel}
                                  </span>
                                </button>
                                <p className="text-zinc-300 italic pt-1">"{app.message}"</p>
                                <p className="text-[11px] text-zinc-400 pt-0.5">
                                  Role Applied: <strong className="text-white">{app.roleApplied}</strong>
                                  {app.contactInfo && ` • Contact: ${app.contactInfo}`}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {app.status === 'accepted' ? (
                                  <span className="px-2.5 py-1 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs font-semibold">
                                    Accepted Member
                                  </span>
                                ) : app.status === 'rejected' ? (
                                  <span className="px-2.5 py-1 rounded bg-zinc-900 text-zinc-500 text-xs">
                                    Declined
                                  </span>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => handleUpdateApplicationStatus(app.id, 'accepted')}
                                      className="px-3 py-1.5 bg-white text-black font-semibold rounded hover:bg-zinc-200 text-xs flex items-center gap-1"
                                    >
                                      <Check size={13} />
                                      <span>Accept</span>
                                    </button>
                                    <button
                                      onClick={() => handleUpdateApplicationStatus(app.id, 'rejected')}
                                      className="px-3 py-1.5 bg-zinc-900 hover:bg-red-950/80 border border-zinc-800 text-zinc-400 hover:text-red-200 rounded text-xs"
                                    >
                                      Decline
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Submitted Applications SubTab */}
      {activeSubTab === 'my-applications' && (
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-white">Your Applications</h2>

          {myApplications.length === 0 ? (
            <div className="p-10 rounded-2xl bg-zinc-950 border border-zinc-800 text-center space-y-4">
              <Send size={24} className="text-zinc-500 mx-auto" />
              <div>
                <p className="font-bold text-white text-sm">No applications submitted yet.</p>
                <p className="text-xs text-zinc-400 mt-1">Explore project briefs and apply to collaborate with founders.</p>
              </div>
              <button
                onClick={() => setActiveTab('discover')}
                className="px-5 py-2 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200"
              >
                Browse Projects
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {myApplications.map((app) => (
                <div key={app.id} className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{app.projectTitle}</span>
                      <span className="text-[10px] text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800 font-mono">
                        {app.projectCategory}
                      </span>
                    </div>
                    <p className="text-zinc-400">
                      Founder:{' '}
                      <button
                        onClick={() => onViewUserProfile && onViewUserProfile(app.ownerUsername)}
                        className="text-zinc-300 hover:text-white underline font-mono"
                      >
                        @{app.ownerUsername}
                      </button>
                    </p>
                    <p className="text-zinc-300 italic">"{app.message}"</p>
                    <p className="text-[11px] text-zinc-500">
                      Applied for: <strong className="text-zinc-200">{app.roleApplied}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {app.status === 'pending' ? (
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded bg-amber-950/80 border border-amber-800/80 text-amber-200 font-semibold text-[11px]">
                          Pending Review
                        </span>
                        <button
                          onClick={() => handleWithdrawApplication(app.id)}
                          className="px-2.5 py-1 bg-zinc-900 hover:bg-red-950/80 border border-zinc-800 hover:border-red-800 text-zinc-400 hover:text-red-200 rounded text-xs"
                        >
                          Withdraw
                        </button>
                      </div>
                    ) : app.status === 'accepted' ? (
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-200 font-semibold text-[11px]">
                          Accepted Team Member
                        </span>
                        {onOpenWorkspace && (
                          <button
                            onClick={() => onOpenWorkspace(app.projectId)}
                            className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition-colors"
                          >
                            Open Workspace
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="px-3 py-1 rounded bg-zinc-900 text-zinc-500 text-[11px]">
                        Declined
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateProjectModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onProjectCreated={() => {
          fetchUserDataAndProjects();
        }}
      />

      <ProjectDetailModal
        isOpen={!!viewProjectId}
        onClose={() => setViewProjectId(null)}
        projectId={viewProjectId}
        isAuthenticated={true}
        onOpenAuth={() => {}}
        onViewUserProfile={onViewUserProfile}
        onOpenWorkspace={onOpenWorkspace}
      />
    </div>
  );
};
