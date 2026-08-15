import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Github,
  Figma,
  Globe,
  Video,
  Plus,
  Trash2,
  User as UserIcon,
  Send,
  ShieldAlert,
  Edit3,
  CheckSquare,
  Square,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext.js';

interface WorkspacePageProps {
  projectId: string;
  onNavigateBack: () => void;
  onViewUserProfile: (username: string) => void;
  onOpenAuth?: () => void;
  onViewPublicProject?: (projectId: string) => void;
}

interface ProjectData {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  problem: string;
  aims: string;
  category: string;
  status: string;
  teamSize: number;
  commitment: string;
  githubUrl: string;
  figmaUrl: string;
  demoUrl: string;
  videoUrl: string;
  outcomeDescription: string;
  createdAt: string;
}

interface TeamMember {
  id: string;
  userId: string;
  fullName: string;
  username: string;
  avatarUrl: string | null;
  role: string;
  isOwner: boolean;
}

interface TaskItem {
  id: string;
  title: string;
  description: string;
  assigneeId: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  dueDate: string | null;
  createdBy: string;
  createdAt: string;
  assigneeName: string | null;
  assigneeUsername: string | null;
  assigneeAvatar: string | null;
}

interface ProgressUpdate {
  id: string;
  userId: string;
  content: string;
  createdAt: string;
  fullName: string;
  username: string;
  avatarUrl: string | null;
}

export const WorkspacePage: React.FC<WorkspacePageProps> = ({
  projectId,
  onNavigateBack,
  onViewUserProfile,
  onOpenAuth,
  onViewPublicProject
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [project, setProject] = useState<ProjectData | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [updates, setUpdates] = useState<ProgressUpdate[]>([]);

  // Active Tab inside workspace
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'updates' | 'resources'>('tasks');

  // Resource Editing State
  const [isEditingResources, setIsEditingResources] = useState(false);
  const [githubInput, setGithubInput] = useState('');
  const [figmaInput, setFigmaInput] = useState('');
  const [demoInput, setDemoInput] = useState('');
  const [videoInput, setVideoInput] = useState('');
  const [savingResources, setSavingResources] = useState(false);

  // Task Modal / Creation State
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskStatus, setTaskStatus] = useState<'TODO' | 'IN_PROGRESS' | 'DONE'>('TODO');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [submittingTask, setSubmittingTask] = useState(false);

  // Update Posting State
  const [updateContent, setUpdateContent] = useState('');
  const [postingUpdate, setPostingUpdate] = useState(false);

  // Completion Modal State
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [outcomeDesc, setOutcomeDesc] = useState('');
  const [completeGithub, setCompleteGithub] = useState('');
  const [completeDemo, setCompleteDemo] = useState('');
  const [completeVideo, setCompleteVideo] = useState('');
  const [completingProject, setCompletingProject] = useState(false);

  useEffect(() => {
    fetchWorkspaceData();
  }, [projectId]);

  const fetchWorkspaceData = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/${projectId}/workspace`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.status === 403) {
        setError('Access denied: You must be an accepted project member or founder to enter this workspace.');
        setLoading(false);
        return;
      }

      if (!res.ok) {
        throw new Error('Failed to load workspace data');
      }

      const data = await res.json();
      setProject(data.project);
      setIsOwner(data.isOwner);
      setTeam(data.team || []);
      setTasks(data.tasks || []);
      setUpdates(data.updates || []);

      setGithubInput(data.project.githubUrl || '');
      setFigmaInput(data.project.figmaUrl || '');
      setDemoInput(data.project.demoUrl || '');
      setVideoInput(data.project.videoUrl || '');

      setCompleteGithub(data.project.githubUrl || '');
      setCompleteDemo(data.project.demoUrl || '');
      setCompleteVideo(data.project.videoUrl || '');
      setOutcomeDesc(data.project.outcomeDescription || '');
    } catch (err: any) {
      console.error(err);
      setError('An error occurred while connecting to the workspace.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveResources = async () => {
    setSavingResources(true);
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/${projectId}/resources`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          githubUrl: githubInput.trim(),
          figmaUrl: figmaInput.trim(),
          demoUrl: demoInput.trim(),
          videoUrl: videoInput.trim()
        })
      });

      if (res.ok) {
        setIsEditingResources(false);
        fetchWorkspaceData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingResources(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    setSubmittingTask(true);
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/${projectId}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: taskTitle.trim(),
          description: taskDesc.trim(),
          assigneeId: taskAssignee || null,
          status: taskStatus,
          dueDate: taskDueDate || null
        })
      });

      if (res.ok) {
        setTaskTitle('');
        setTaskDesc('');
        setTaskAssignee('');
        setTaskDueDate('');
        setShowTaskModal(false);
        fetchWorkspaceData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingTask(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: 'TODO' | 'IN_PROGRESS' | 'DONE') => {
    try {
      const token = localStorage.getItem('veyra_token');
      await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      fetchWorkspaceData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!isOwner) return;
    try {
      const token = localStorage.getItem('veyra_token');
      await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      fetchWorkspaceData();
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateContent.trim()) return;

    setPostingUpdate(true);
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/${projectId}/updates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: updateContent.trim() })
      });

      if (res.ok) {
        setUpdateContent('');
        fetchWorkspaceData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPostingUpdate(false);
    }
  };

  const handleCompleteProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompletingProject(true);
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/${projectId}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          outcomeDescription: outcomeDesc.trim(),
          githubUrl: completeGithub.trim(),
          demoUrl: completeDemo.trim(),
          videoUrl: completeVideo.trim()
        })
      });

      if (res.ok) {
        setShowCompleteModal(false);
        fetchWorkspaceData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCompletingProject(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-zinc-400 text-sm font-medium">Entering Workspace...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    const isUnauthenticated = !user;
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-8 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert size={24} />
          </div>
          <h2 className="text-xl font-semibold text-white">
            {isUnauthenticated ? 'Authentication Required' : 'Workspace Restricted'}
          </h2>
          <p className="text-zinc-400 max-w-md mx-auto text-sm leading-relaxed">
            {isUnauthenticated
              ? 'Please sign in to access this project workspace.'
              : error || 'This project workspace is private to accepted team members and the founder.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isUnauthenticated && onOpenAuth && (
              <button
                onClick={onOpenAuth}
                className="px-5 py-2.5 rounded-xl bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition-colors"
              >
                Sign In to Access
              </button>
            )}
            {onViewPublicProject && (
              <button
                onClick={() => onViewPublicProject(projectId)}
                className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-sm transition-colors"
              >
                View Public Brief
              </button>
            )}
            <button
              onClick={onNavigateBack}
              className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-sm transition-colors"
            >
              Return to Discovery
            </button>
          </div>
        </div>
      </div>
    );
  }

  const todoTasks = tasks.filter((t) => t.status === 'TODO');
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS');
  const doneTasks = tasks.filter((t) => t.status === 'DONE');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Workspace Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div className="space-y-2">
          <button
            onClick={onNavigateBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to Dashboard</span>
          </button>

          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{project.title}</h1>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                project.status === 'Completed'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : project.status === 'Building'
                  ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}
            >
              {project.status}
            </span>
          </div>

          <p className="text-zinc-400 text-sm max-w-2xl line-clamp-2">{project.description}</p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          {isOwner && project.status !== 'Completed' && (
            <button
              onClick={() => setShowCompleteModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
            >
              <CheckCircle2 size={16} />
              <span>Mark Completed</span>
            </button>
          )}
        </div>
      </div>

      {/* Workspace Secondary Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('tasks')}
          className={`px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap ${
            activeTab === 'tasks'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
        >
          Tasks ({tasks.length})
        </button>
        <button
          onClick={() => setActiveTab('updates')}
          className={`px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap ${
            activeTab === 'updates'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
        >
          Updates ({updates.length})
        </button>
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
        >
          Overview & Team ({team.length})
        </button>
        <button
          onClick={() => setActiveTab('resources')}
          className={`px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap ${
            activeTab === 'resources'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
        >
          Resources
        </button>
      </div>

      {/* TAB 1: TASKS BOARD */}
      {activeTab === 'tasks' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Project Tasks</h2>
              <p className="text-zinc-400 text-xs">Organize deliverables and track individual task status.</p>
            </div>
            <button
              onClick={() => setShowTaskModal(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-all"
            >
              <Plus size={16} />
              <span>New Task</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* COLUMN: TODO */}
            <div className="space-y-4 bg-zinc-900/60 rounded-2xl border border-zinc-800/80 p-4">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">To Do</span>
                <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 text-xs font-semibold">{todoTasks.length}</span>
              </div>
              <div className="space-y-3">
                {todoTasks.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic text-center py-6">No tasks in To Do</p>
                ) : (
                  todoTasks.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      isOwner={isOwner}
                      onUpdateStatus={handleUpdateTaskStatus}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>
            </div>

            {/* COLUMN: IN PROGRESS */}
            <div className="space-y-4 bg-zinc-900/60 rounded-2xl border border-zinc-800/80 p-4">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">In Progress</span>
                <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 text-xs font-semibold">{inProgressTasks.length}</span>
              </div>
              <div className="space-y-3">
                {inProgressTasks.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic text-center py-6">No tasks in progress</p>
                ) : (
                  inProgressTasks.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      isOwner={isOwner}
                      onUpdateStatus={handleUpdateTaskStatus}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>
            </div>

            {/* COLUMN: DONE */}
            <div className="space-y-4 bg-zinc-900/60 rounded-2xl border border-zinc-800/80 p-4">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Done</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 text-xs font-semibold">{doneTasks.length}</span>
              </div>
              <div className="space-y-3">
                {doneTasks.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic text-center py-6">No completed tasks</p>
                ) : (
                  doneTasks.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      isOwner={isOwner}
                      onUpdateStatus={handleUpdateTaskStatus}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROGRESS UPDATES */}
      {activeTab === 'updates' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white">Post Progress Update</h3>
            <form onSubmit={handlePostUpdate} className="space-y-3">
              <textarea
                value={updateContent}
                onChange={(e) => setUpdateContent(e.target.value)}
                placeholder="Share a milestone or milestone progress update with the team..."
                className="w-full h-24 rounded-xl bg-zinc-800 border border-zinc-700/80 p-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingUpdate || !updateContent.trim()}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-xs flex items-center gap-2 shadow-md"
                >
                  <Send size={14} />
                  <span>Post Update</span>
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Team Updates History</h3>
            {updates.length === 0 ? (
              <p className="text-zinc-500 text-xs italic py-8 text-center bg-zinc-900/40 rounded-2xl border border-zinc-800/60">
                No progress updates posted yet.
              </p>
            ) : (
              updates.map((u) => (
                <div key={u.id} className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => onViewUserProfile(u.username)}
                      className="flex items-center gap-2.5 text-left group"
                    >
                      {u.avatarUrl ? (
                        <img src={u.avatarUrl} alt={u.fullName} className="w-7 h-7 rounded-full object-cover" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-bold">
                          {u.fullName[0]}
                        </div>
                      )}
                      <div>
                        <span className="text-xs font-semibold text-white group-hover:text-indigo-400 transition-colors">
                          {u.fullName}
                        </span>
                        <span className="text-[11px] text-zinc-500 ml-2">@{u.username}</span>
                      </div>
                    </button>
                    <span className="text-[11px] text-zinc-500">{new Date(u.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed pl-9">{u.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: OVERVIEW & TEAM */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-4">
              <h3 className="text-base font-semibold text-white">Project Specs</h3>
              {project.problem && (
                <div className="space-y-1">
                  <span className="text-xs font-medium text-zinc-400">Problem Statement</span>
                  <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-950/60 p-3 rounded-xl border border-zinc-800/80">
                    {project.problem}
                  </p>
                </div>
              )}
              {project.aims && (
                <div className="space-y-1">
                  <span className="text-xs font-medium text-zinc-400">Objectives & Deliverables</span>
                  <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-950/60 p-3 rounded-xl border border-zinc-800/80">
                    {project.aims}
                  </p>
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 text-xs">
                <div>
                  <span className="text-zinc-500 block">Category</span>
                  <span className="text-zinc-200 font-medium">{project.category}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Commitment</span>
                  <span className="text-zinc-200 font-medium">{project.commitment || 'Flexible'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Target Team Size</span>
                  <span className="text-zinc-200 font-medium">{project.teamSize} Members</span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-4">
              <h3 className="text-base font-semibold text-white">Team Roster</h3>
              <div className="space-y-3">
                {team.map((m) => (
                  <div key={m.id} className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
                    <button
                      onClick={() => onViewUserProfile(m.username)}
                      className="flex items-center gap-3 text-left group"
                    >
                      {m.avatarUrl ? (
                        <img src={m.avatarUrl} alt={m.fullName} className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-bold">
                          {m.fullName[0]}
                        </div>
                      )}
                      <div>
                        <span className="text-xs font-semibold text-white group-hover:text-indigo-400 transition-colors block">
                          {m.fullName}
                        </span>
                        <span className="text-[11px] text-zinc-500 block">@{m.username}</span>
                      </div>
                    </button>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${m.isOwner ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-zinc-800 text-zinc-300'}`}>
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: RESOURCES */}
      {activeTab === 'resources' && (
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">Project Resources & Links</h3>
                <p className="text-zinc-400 text-xs">Repository, Figma, Live Prototype, and Video URLs.</p>
              </div>
              {!isEditingResources && (
                <button
                  onClick={() => setIsEditingResources(true)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium flex items-center gap-1.5"
                >
                  <Edit3 size={14} />
                  <span>Edit Links</span>
                </button>
              )}
            </div>

            {isEditingResources ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                    <Github size={14} /> GitHub Repository URL
                  </label>
                  <input
                    type="url"
                    value={githubInput}
                    onChange={(e) => setGithubInput(e.target.value)}
                    placeholder="https://github.com/user/repo"
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                    <Figma size={14} /> Figma Design URL
                  </label>
                  <input
                    type="url"
                    value={figmaInput}
                    onChange={(e) => setFigmaInput(e.target.value)}
                    placeholder="https://figma.com/file/..."
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                    <Globe size={14} /> Live Prototype / Demo URL
                  </label>
                  <input
                    type="url"
                    value={demoInput}
                    onChange={(e) => setDemoInput(e.target.value)}
                    placeholder="https://my-app.vercel.app"
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                    <Video size={14} /> Demo Video URL
                  </label>
                  <input
                    type="url"
                    value={videoInput}
                    onChange={(e) => setVideoInput(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setIsEditingResources(false)}
                    className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveResources}
                    disabled={savingResources}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                  >
                    Save Links
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <ResourceLinkItem label="GitHub Repository" url={project.githubUrl} icon={<Github size={16} />} />
                <ResourceLinkItem label="Figma Workspace" url={project.figmaUrl} icon={<Figma size={16} />} />
                <ResourceLinkItem label="Live Prototype" url={project.demoUrl} icon={<Globe size={16} />} />
                <ResourceLinkItem label="Demo Video" url={project.videoUrl} icon={<Video size={16} />} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* NEW TASK MODAL */}
      {showTaskModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-4">
            <h3 className="text-base font-semibold text-white">Create New Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Implement auth route handler"
                  className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Description</label>
                <textarea
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Task details or specific instructions..."
                  className="w-full h-20 rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1">Assignee</label>
                <select
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Unassigned</option>
                  {team.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.fullName} (@{m.username})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">Status</label>
                  <select
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value as any)}
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingTask || !taskTitle.trim()}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-md"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROJECT COMPLETION MODAL */}
      {showCompleteModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">Complete Project</h3>
                <p className="text-zinc-400 text-xs">Publish outcomes to all team members' public profiles.</p>
              </div>
            </div>

            <form onSubmit={handleCompleteProject} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1">
                  What was built? (Outcome Summary)
                </label>
                <textarea
                  required
                  value={outcomeDesc}
                  onChange={(e) => setOutcomeDesc(e.target.value)}
                  placeholder="Describe the completed build, key features, or milestone achieved..."
                  className="w-full h-24 rounded-xl bg-zinc-800 border border-zinc-700 p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">GitHub Repository URL</label>
                  <input
                    type="url"
                    value={completeGithub}
                    onChange={(e) => setCompleteGithub(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">Live Demo / Prototype URL</label>
                  <input
                    type="url"
                    value={completeDemo}
                    onChange={(e) => setCompleteDemo(e.target.value)}
                    placeholder="https://my-app.com"
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1">Demo Video URL</label>
                  <input
                    type="url"
                    value={completeVideo}
                    onChange={(e) => setCompleteVideo(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="w-full rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCompleteModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={completingProject || !outcomeDesc.trim()}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow-md"
                >
                  Confirm Completion
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// HELPER: TASK CARD
const TaskCard: React.FC<{
  task: TaskItem;
  isOwner: boolean;
  onUpdateStatus: (id: string, status: 'TODO' | 'IN_PROGRESS' | 'DONE') => void;
  onDelete: (id: string) => void;
}> = ({ task, isOwner, onUpdateStatus, onDelete }) => {
  return (
    <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 space-y-2 group hover:border-zinc-700 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-xs font-medium text-white leading-snug">{task.title}</h4>
        {isOwner && (
          <button
            onClick={() => onDelete(task.id)}
            aria-label={`Delete task: ${task.title}`}
            className="text-zinc-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity p-1 focus-visible:opacity-100"
            title="Delete Task"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      {task.description && <p className="text-[11px] text-zinc-400 line-clamp-2">{task.description}</p>}

      <div className="flex items-center justify-between pt-1 text-[11px] text-zinc-500">
        <div className="flex items-center gap-1.5">
          {task.assigneeAvatar ? (
            <img src={task.assigneeAvatar} alt={task.assigneeName || ''} className="w-4 h-4 rounded-full object-cover" />
          ) : (
            <div className="w-4 h-4 rounded-full bg-zinc-800 flex items-center justify-center text-[9px] text-zinc-400">
              {task.assigneeName ? task.assigneeName[0] : '?'}
            </div>
          )}
          <span>{task.assigneeName || 'Unassigned'}</span>
        </div>

        <select
          value={task.status}
          onChange={(e) => onUpdateStatus(task.id, e.target.value as any)}
          aria-label={`Update status for task: ${task.title}`}
          className="bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-300 rounded px-1.5 py-0.5 focus:outline-none"
        >
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="DONE">Done</option>
        </select>
      </div>
    </div>
  );
};

// HELPER: RESOURCE LINK ITEM
const ResourceLinkItem: React.FC<{ label: string; url: string; icon: React.ReactNode }> = ({ label, url, icon }) => {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
      <div className="flex items-center gap-2.5 text-zinc-300 text-xs font-medium">
        {icon}
        <span>{label}</span>
      </div>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium"
        >
          <span>Open Link</span>
          <ExternalLink size={12} />
        </a>
      ) : (
        <span className="text-xs text-zinc-500 italic">Not provided</span>
      )}
    </div>
  );
};
