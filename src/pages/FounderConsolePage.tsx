import React, { useState, useEffect } from 'react';
import {
  Users,
  FolderGit2,
  FileText,
  UserCheck,
  CheckCircle2,
  Clock,
  Search,
  ShieldAlert,
  ArrowLeft,
  X,
  Activity,
  Layers,
  ChevronRight,
  TrendingUp,
  ExternalLink
} from 'lucide-react';
import { VeyraLogo } from '../components/VeyraLogo';

interface Metrics {
  totalUsers: number;
  totalProjects: number;
  totalApplications: number;
  activeProjects: number;
  completedProjects: number;
  totalCollaborators: number;
}

interface Conversion {
  userToFounderRatio: number | null;
  projectToApplicationRatio: number | null;
  applicationAcceptanceRate: number | null;
  projectCompletionRate: number | null;
}

interface ActivationPipeline {
  registered: number;
  createdProject: number;
  submittedApplication: number;
  acceptedCollaboration: number;
  workspaceParticipation: number;
  completedProject: number;
}

interface RecentActivity {
  id: string;
  type: 'user_registered' | 'project_created' | 'application_submitted' | 'application_accepted' | 'project_completed';
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

interface UserItem {
  id: string;
  email: string;
  fullName: string;
  username: string;
  createdAt: string;
  isAdmin: boolean;
  projectsCreatedCount: number;
  applicationsSubmittedCount: number;
  collaborationsCount: number;
}

interface UserDetail {
  user: UserItem;
  profile: {
    avatarUrl?: string;
    bio?: string;
    experienceLevel?: string;
    availability?: string;
    location?: string;
    portfolioUrl?: string;
    githubUrl?: string;
  } | null;
  projectsCreated: Array<{ id: string; title: string; category: string; status: string; createdAt: string }>;
  applicationsSubmitted: Array<{ id: string; projectId: string; projectTitle: string; roleApplied: string; status: string; createdAt: string }>;
  projectsJoined: Array<{ id: string; projectId: string; projectTitle: string; role: string; joinedAt: string }>;
}

interface ProjectItem {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  teamSize: number;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  founderName: string;
  founderEmail: string;
  applicationsCount: number;
  membersCount: number;
  tasksCount: number;
  updatesCount: number;
}

interface ApplicationItem {
  id: string;
  projectId: string;
  projectTitle: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  roleApplied: string;
  message: string;
  contactInfo: string;
  status: string;
  createdAt: string;
  founderName: string;
}

export const FounderConsolePage: React.FC<{ token: string | null; onReturnHome: () => void }> = ({
  token,
  onReturnHome
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'projects' | 'applications'>('overview');
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  // Overview state
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [conversion, setConversion] = useState<Conversion | null>(null);
  const [pipeline, setPipeline] = useState<ActivationPipeline | null>(null);
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  // Users state
  const [users, setUsers] = useState<UserItem[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [loadingUserDetail, setLoadingUserDetail] = useState(false);

  // Projects state
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [projectStatusFilter, setProjectStatusFilter] = useState('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  // Applications state
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [appStatusFilter, setAppStatusFilter] = useState('All');
  const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null);

  // Initial load & authorization check
  useEffect(() => {
    if (!token) {
      setAccessDenied(true);
      setLoading(false);
      return;
    }
    fetchOverview();
  }, [token]);

  // Tab trigger loads
  useEffect(() => {
    if (accessDenied || !token) return;
    if (activeTab === 'users') fetchUsers(userSearch);
    if (activeTab === 'projects') fetchProjects(projectStatusFilter);
    if (activeTab === 'applications') fetchApplications(appStatusFilter);
  }, [activeTab, userSearch, projectStatusFilter, appStatusFilter, accessDenied, token]);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error('Failed to load overview');

      const data = await res.json();
      setMetrics(data.metrics);
      setConversion(data.conversion);
      setPipeline(data.activationPipeline);
      setActivities(data.recentActivity || []);
      setAccessDenied(false);
    } catch (err) {
      console.error('Error loading founder console overview:', err);
      setAccessDenied(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async (searchQuery: string) => {
    try {
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(searchQuery)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      setUsers(data.users || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const fetchUserDetail = async (userId: string) => {
    setLoadingUserDetail(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      setSelectedUser(data);
    } catch (err) {
      console.error('Error fetching user detail:', err);
    } finally {
      setLoadingUserDetail(false);
    }
  };

  const fetchProjects = async (status: string) => {
    try {
      const res = await fetch(`/api/admin/projects?status=${encodeURIComponent(status)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      setProjects(data.projects || []);
    } catch (err) {
      console.error('Error fetching projects:', err);
    }
  };

  const fetchApplications = async (status: string) => {
    try {
      const res = await fetch(`/api/admin/applications?status=${encodeURIComponent(status)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      setApplications(data.applications || []);
    } catch (err) {
      console.error('Error fetching applications:', err);
    }
  };

  const formatRelativeTime = (isoString: string) => {
    if (!isoString) return 'recently';
    const date = new Date(isoString);
    const now = new Date();
    const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffSeconds < 60) return 'Just now';
    if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
    if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
    if (diffSeconds < 172800) return 'Yesterday';
    return `${Math.floor(diffSeconds / 86400)}d ago`;
  };

  // ACCESS DENIED RENDER
  if (accessDenied) {
    return (
      <div className="min-h-screen bg-[#030304] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-zinc-950 border border-zinc-900 rounded-xl p-8 text-center space-y-6 shadow-2xl">
          <div className="w-12 h-12 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center mx-auto text-red-400">
            <ShieldAlert size={24} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight">Access Restricted</h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              You do not have administrator permissions to view the Veyra Founder Console.
            </p>
          </div>
          <button
            onClick={onReturnHome}
            className="w-full py-2.5 bg-white text-black font-semibold rounded-lg text-sm hover:bg-zinc-200 transition-colors inline-flex items-center justify-center gap-2"
          >
            <ArrowLeft size={16} />
            <span>Return to Platform</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030304] text-zinc-100 font-sans selection:bg-zinc-800 selection:text-white">
      {/* Top Header */}
      <header className="border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <VeyraLogo size="sm" theme="dark" />
            <div className="h-4 w-px bg-zinc-800 hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono tracking-wider uppercase text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
                Founder Console
              </span>
              <span className="text-xs text-zinc-500 hidden sm:inline">Internal Observation</span>
            </div>
          </div>

          <button
            onClick={onReturnHome}
            className="text-xs text-zinc-400 hover:text-white transition-colors inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 bg-zinc-900/50"
          >
            <ArrowLeft size={14} />
            <span>Exit Console</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex space-x-6 overflow-x-auto text-xs font-medium border-t border-zinc-900/60">
          {(['overview', 'users', 'projects', 'applications'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 transition-colors border-b-2 capitalize whitespace-nowrap focus-visible:outline-none ${
                activeTab === tab
                  ? 'border-white text-white font-semibold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {loading && activeTab === 'overview' && !metrics ? (
          <div className="py-24 text-center text-zinc-500 text-sm animate-pulse">
            Loading real-time platform metrics from database...
          </div>
        ) : null}

        {/* ================= OVERVIEW TAB ================= */}
        {activeTab === 'overview' && metrics && (
          <div className="space-y-8">
            {/* Core Metrics Grid */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400">Core Platform Metrics</h3>
                <span className="text-xs text-zinc-500">Live Database State</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-1">
                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-xs font-medium">Total Users</span>
                    <Users size={14} />
                  </div>
                  <div className="text-2xl font-bold text-white tracking-tight">{metrics.totalUsers}</div>
                </div>

                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-1">
                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-xs font-medium">Total Projects</span>
                    <FolderGit2 size={14} />
                  </div>
                  <div className="text-2xl font-bold text-white tracking-tight">{metrics.totalProjects}</div>
                </div>

                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-1">
                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-xs font-medium">Applications</span>
                    <FileText size={14} />
                  </div>
                  <div className="text-2xl font-bold text-white tracking-tight">{metrics.totalApplications}</div>
                </div>

                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-1">
                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-xs font-medium">Active Projects</span>
                    <Clock size={14} className="text-amber-400/80" />
                  </div>
                  <div className="text-2xl font-bold text-white tracking-tight">{metrics.activeProjects}</div>
                </div>

                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-1">
                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-xs font-medium">Completed</span>
                    <CheckCircle2 size={14} className="text-emerald-400/80" />
                  </div>
                  <div className="text-2xl font-bold text-white tracking-tight">{metrics.completedProjects}</div>
                </div>

                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-1">
                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-xs font-medium">Collaborators</span>
                    <UserCheck size={14} className="text-blue-400/80" />
                  </div>
                  <div className="text-2xl font-bold text-white tracking-tight">{metrics.totalCollaborators}</div>
                </div>
              </div>
            </section>

            {/* Product Conversion Ratios */}
            {conversion && (
              <section className="space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400">Product Loop Ratios</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-2">
                    <span className="text-xs text-zinc-400 block font-medium">User → Founder Ratio</span>
                    <div className="text-xl font-bold text-white">
                      {conversion.userToFounderRatio !== null ? `${Math.round(conversion.userToFounderRatio * 100)}%` : 'No data yet'}
                    </div>
                    <p className="text-[11px] text-zinc-500">Registered users who created at least 1 project</p>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-2">
                    <span className="text-xs text-zinc-400 block font-medium">Project → Application Ratio</span>
                    <div className="text-xl font-bold text-white">
                      {conversion.projectToApplicationRatio !== null ? `${conversion.projectToApplicationRatio} avg` : 'No data yet'}
                    </div>
                    <p className="text-[11px] text-zinc-500">Applications per posted project</p>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-2">
                    <span className="text-xs text-zinc-400 block font-medium">Application Acceptance Rate</span>
                    <div className="text-xl font-bold text-white">
                      {conversion.applicationAcceptanceRate !== null ? `${Math.round(conversion.applicationAcceptanceRate * 100)}%` : 'No data yet'}
                    </div>
                    <p className="text-[11px] text-zinc-500">Submitted applications accepted by founders</p>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 space-y-2">
                    <span className="text-xs text-zinc-400 block font-medium">Project Completion Rate</span>
                    <div className="text-xl font-bold text-white">
                      {conversion.projectCompletionRate !== null ? `${Math.round(conversion.projectCompletionRate * 100)}%` : 'No data yet'}
                    </div>
                    <p className="text-[11px] text-zinc-500">Projects completed & archived with contributions</p>
                  </div>
                </div>
              </section>
            )}

            {/* Activation Funnel Pipeline */}
            {pipeline && (
              <section className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-300">Activation Funnel Pipeline</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">Real user progression across core lifecycle milestones</p>
                  </div>
                  <TrendingUp size={16} className="text-zinc-500" />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3 space-y-1">
                    <span className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">1. Registered</span>
                    <div className="text-lg font-bold text-white">{pipeline.registered}</div>
                    <span className="text-[10px] text-zinc-500 block">Total Accounts</span>
                  </div>

                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3 space-y-1">
                    <span className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">2. Created Project</span>
                    <div className="text-lg font-bold text-white">{pipeline.createdProject}</div>
                    <span className="text-[10px] text-zinc-500 block">Founders</span>
                  </div>

                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3 space-y-1">
                    <span className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">3. Applied</span>
                    <div className="text-lg font-bold text-white">{pipeline.submittedApplication}</div>
                    <span className="text-[10px] text-zinc-500 block">Applicants</span>
                  </div>

                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3 space-y-1">
                    <span className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">4. Joined Team</span>
                    <div className="text-lg font-bold text-white">{pipeline.acceptedCollaboration}</div>
                    <span className="text-[10px] text-zinc-500 block">Collaborators</span>
                  </div>

                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3 space-y-1">
                    <span className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">5. Workspace</span>
                    <div className="text-lg font-bold text-white">{pipeline.workspaceParticipation}</div>
                    <span className="text-[10px] text-zinc-500 block">Active Tasks/Updates</span>
                  </div>

                  <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3 space-y-1">
                    <span className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">6. Completed</span>
                    <div className="text-lg font-bold text-white">{pipeline.completedProject}</div>
                    <span className="text-[10px] text-zinc-500 block">Finished Initiatives</span>
                  </div>
                </div>
              </section>
            )}

            {/* Recent Platform Activity */}
            <section className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-300">Chronological Platform Activity</h3>
                <Activity size={16} className="text-zinc-500" />
              </div>

              {activities.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-500">
                  No activity recorded yet in database.
                </div>
              ) : (
                <div className="divide-y divide-zinc-900/80">
                  {activities.map((act) => (
                    <div key={act.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                        <span className="font-semibold text-zinc-200 truncate">{act.actor}</span>
                        <span className="text-zinc-400">{act.action}</span>
                        <span className="font-medium text-white truncate">{act.target}</span>
                      </div>
                      <span className="text-[11px] text-zinc-500 font-mono shrink-0">
                        {formatRelativeTime(act.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= USERS TAB ================= */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-sm font-semibold tracking-tight text-white">Registered Users ({users.length})</h2>
              <div className="relative w-full sm:w-72">
                <Search size={14} className="absolute left-3 top-2.5 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search name, username, email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-600"
                />
              </div>
            </div>

            <div className="bg-zinc-950 border border-zinc-900 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900/50 border-b border-zinc-900 text-zinc-400 uppercase font-mono tracking-wider">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Joined</th>
                    <th className="py-3 px-4 text-center">Projects Created</th>
                    <th className="py-3 px-4 text-center">Applications</th>
                    <th className="py-3 px-4 text-center">Collaborations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900 text-zinc-300">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-zinc-500">
                        No users found matching search criteria.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr
                        key={u.id}
                        onClick={() => fetchUserDetail(u.id)}
                        className="hover:bg-zinc-900/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-white">
                          <div>{u.fullName}</div>
                          <div className="text-[11px] text-zinc-500 font-mono">@{u.username}</div>
                        </td>
                        <td className="py-3 px-4 text-zinc-400">{u.email}</td>
                        <td className="py-3 px-4 text-zinc-500">{formatRelativeTime(u.createdAt)}</td>
                        <td className="py-3 px-4 text-center font-mono">{u.projectsCreatedCount}</td>
                        <td className="py-3 px-4 text-center font-mono">{u.applicationsSubmittedCount}</td>
                        <td className="py-3 px-4 text-center font-mono">{u.collaborationsCount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= PROJECTS TAB ================= */}
        {activeTab === 'projects' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-sm font-semibold tracking-tight text-white">Platform Projects ({projects.length})</h2>
              <div className="flex items-center gap-1.5 bg-zinc-900/80 p-1 border border-zinc-800 rounded-lg text-xs">
                {['All', 'Idea', 'In Progress', 'Completed'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setProjectStatusFilter(st)}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      projectStatusFilter === st ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-zinc-950 border border-zinc-900 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900/50 border-b border-zinc-900 text-zinc-400 uppercase font-mono tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Project</th>
                    <th className="py-3 px-4">Founder</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Apps</th>
                    <th className="py-3 px-4 text-center">Team</th>
                    <th className="py-3 px-4">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900 text-zinc-300">
                  {projects.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-zinc-500">
                        No projects found for status filter.
                      </td>
                    </tr>
                  ) : (
                    projects.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedProject(p)}
                        className="hover:bg-zinc-900/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-semibold text-white max-w-xs truncate">{p.title}</td>
                        <td className="py-3 px-4 text-zinc-300">
                          <div>{p.founderName}</div>
                          <div className="text-[10px] text-zinc-500">{p.founderEmail}</div>
                        </td>
                        <td className="py-3 px-4 text-zinc-400">{p.category}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                              p.status === 'Completed'
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                : p.status === 'In Progress'
                                ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono">{p.applicationsCount}</td>
                        <td className="py-3 px-4 text-center font-mono">
                          {p.membersCount}/{p.teamSize}
                        </td>
                        <td className="py-3 px-4 text-zinc-500">{formatRelativeTime(p.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= APPLICATIONS TAB ================= */}
        {activeTab === 'applications' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-sm font-semibold tracking-tight text-white">Project Applications ({applications.length})</h2>
              <div className="flex items-center gap-1.5 bg-zinc-900/80 p-1 border border-zinc-800 rounded-lg text-xs">
                {['All', 'pending', 'accepted', 'rejected'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setAppStatusFilter(st)}
                    className={`px-2.5 py-1 rounded transition-colors capitalize ${
                      appStatusFilter === st ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-zinc-950 border border-zinc-900 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900/50 border-b border-zinc-900 text-zinc-400 uppercase font-mono tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Applicant</th>
                    <th className="py-3 px-4">Role Applied</th>
                    <th className="py-3 px-4">Target Project</th>
                    <th className="py-3 px-4">Founder</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900 text-zinc-300">
                  {applications.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-zinc-500">
                        No applications found.
                      </td>
                    </tr>
                  ) : (
                    applications.map((app) => (
                      <tr
                        key={app.id}
                        onClick={() => setSelectedApp(app)}
                        className="hover:bg-zinc-900/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-white">
                          <div>{app.applicantName}</div>
                          <div className="text-[10px] text-zinc-500">{app.applicantEmail}</div>
                        </td>
                        <td className="py-3 px-4 text-zinc-300">{app.roleApplied || 'Collaborator'}</td>
                        <td className="py-3 px-4 font-semibold text-white max-w-xs truncate">{app.projectTitle}</td>
                        <td className="py-3 px-4 text-zinc-400">{app.founderName}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono border capitalize ${
                              app.status === 'accepted'
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                : app.status === 'rejected'
                                ? 'bg-red-500/10 border-red-500/20 text-red-400'
                                : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                            }`}
                          >
                            {app.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-zinc-500">{formatRelativeTime(app.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* USER DETAIL MODAL */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-zinc-900 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedUser.user.fullName}</h3>
                <p className="text-xs text-zinc-400 font-mono">@{selectedUser.user.username} • {selectedUser.user.email}</p>
                <p className="text-[11px] text-zinc-500 mt-1">Joined {new Date(selectedUser.user.createdAt).toLocaleDateString()}</p>
              </div>
              <button
                onClick={() => setSelectedUser(null)}
                className="text-zinc-500 hover:text-white p-1 rounded-lg border border-zinc-800"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-6 text-xs">
              {/* Projects Created */}
              <div className="space-y-2">
                <h4 className="font-mono uppercase tracking-wider text-zinc-400 text-[11px]">Projects Created ({selectedUser.projectsCreated.length})</h4>
                {selectedUser.projectsCreated.length === 0 ? (
                  <p className="text-zinc-500 italic">No projects created yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedUser.projectsCreated.map((p) => (
                      <div key={p.id} className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white">{p.title}</p>
                          <p className="text-zinc-500 text-[10px]">{p.category}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-300 border border-zinc-700">{p.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Applications Submitted */}
              <div className="space-y-2">
                <h4 className="font-mono uppercase tracking-wider text-zinc-400 text-[11px]">Applications Submitted ({selectedUser.applicationsSubmitted.length})</h4>
                {selectedUser.applicationsSubmitted.length === 0 ? (
                  <p className="text-zinc-500 italic">No applications submitted yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedUser.applicationsSubmitted.map((a) => (
                      <div key={a.id} className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white">{a.projectTitle}</p>
                          <p className="text-zinc-500 text-[10px]">Role: {a.roleApplied}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono capitalize bg-zinc-800 text-zinc-300 border border-zinc-700">{a.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Collaborations Joined */}
              <div className="space-y-2">
                <h4 className="font-mono uppercase tracking-wider text-zinc-400 text-[11px]">Projects Joined ({selectedUser.projectsJoined.length})</h4>
                {selectedUser.projectsJoined.length === 0 ? (
                  <p className="text-zinc-500 italic">No project team memberships recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedUser.projectsJoined.map((j) => (
                      <div key={j.id} className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white">{j.projectTitle}</p>
                          <p className="text-zinc-500 text-[10px]">Role: {j.role}</p>
                        </div>
                        <span className="text-[10px] text-zinc-500 font-mono">Joined {formatRelativeTime(j.joinedAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PROJECT DETAIL MODAL */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-zinc-900 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedProject.title}</h3>
                <p className="text-xs text-zinc-400">Founder: {selectedProject.founderName} ({selectedProject.founderEmail})</p>
                <p className="text-[11px] text-zinc-500 mt-1">Category: {selectedProject.category} • Target Team: {selectedProject.teamSize}</p>
              </div>
              <button
                onClick={() => setSelectedProject(null)}
                className="text-zinc-500 hover:text-white p-1 rounded-lg border border-zinc-800"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <h4 className="font-mono uppercase tracking-wider text-zinc-400 text-[11px] mb-1">Description</h4>
                <p className="text-zinc-300 leading-relaxed bg-zinc-900/50 p-3 rounded-lg border border-zinc-800">{selectedProject.description}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800 text-center">
                  <span className="text-[10px] text-zinc-500 uppercase block">Applications</span>
                  <span className="text-base font-bold text-white">{selectedProject.applicationsCount}</span>
                </div>
                <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800 text-center">
                  <span className="text-[10px] text-zinc-500 uppercase block">Members</span>
                  <span className="text-base font-bold text-white">{selectedProject.membersCount}</span>
                </div>
                <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800 text-center">
                  <span className="text-[10px] text-zinc-500 uppercase block">Workspace Tasks</span>
                  <span className="text-base font-bold text-white">{selectedProject.tasksCount}</span>
                </div>
                <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800 text-center">
                  <span className="text-[10px] text-zinc-500 uppercase block">Updates Posted</span>
                  <span className="text-base font-bold text-white">{selectedProject.updatesCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* APPLICATION DETAIL MODAL */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl max-w-xl w-full p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-zinc-900 pb-4">
              <div>
                <h3 className="text-base font-bold text-white">Application to {selectedApp.projectTitle}</h3>
                <p className="text-xs text-zinc-400">Applicant: {selectedApp.applicantName} ({selectedApp.applicantEmail})</p>
                <p className="text-[11px] text-zinc-500">Founder: {selectedApp.founderName}</p>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-zinc-500 hover:text-white p-1 rounded-lg border border-zinc-800"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="font-mono uppercase tracking-wider text-zinc-400 text-[10px] block mb-1">Role Applied</span>
                <p className="font-medium text-white">{selectedApp.roleApplied || 'Collaborator'}</p>
              </div>

              <div>
                <span className="font-mono uppercase tracking-wider text-zinc-400 text-[10px] block mb-1">Application Message</span>
                <p className="text-zinc-300 bg-zinc-900/50 p-3 rounded-lg border border-zinc-800 leading-relaxed whitespace-pre-wrap">{selectedApp.message}</p>
              </div>

              {selectedApp.contactInfo && (
                <div>
                  <span className="font-mono uppercase tracking-wider text-zinc-400 text-[10px] block mb-1">Contact Info</span>
                  <p className="text-zinc-300 font-mono text-[11px] bg-zinc-900/50 p-2 rounded border border-zinc-800">{selectedApp.contactInfo}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
