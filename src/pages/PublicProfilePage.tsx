import React, { useState, useEffect } from 'react';
import { useAuth } from '../lib/AuthContext.js';
import {
  User as UserIcon,
  Globe,
  Github,
  MapPin,
  Clock,
  Briefcase,
  Layers,
  ArrowLeft,
  Edit3,
  ExternalLink,
  Code2,
  CheckCircle2
} from 'lucide-react';

interface PublicProfilePageProps {
  username: string;
  onBack?: () => void;
  onNavigateProfile?: () => void;
  onSelectProject?: (projectId: string) => void;
}

export const PublicProfilePage: React.FC<PublicProfilePageProps> = ({
  username,
  onBack,
  onNavigateProfile,
  onSelectProject
}) => {
  const { user: currentUser } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    fetch(`/api/profile/${encodeURIComponent(username)}`)
      .then((res) => {
        if (!res.ok) {
          if (res.status === 404) throw new Error('Collaborator profile not found.');
          throw new Error('Failed to load profile.');
        }
        return res.json();
      })
      .then((json) => {
        if (isMounted) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [username]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-zinc-400 text-sm font-mono">Loading builder profile @{username}...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="p-8 rounded-2xl bg-zinc-900/60 border border-zinc-800">
          <UserIcon className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Profile Not Found</h2>
          <p className="text-zinc-400 text-sm mb-6">{error || 'No builder profile exists for this username.'}</p>
          {onBack && (
            <button
              onClick={onBack}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-white hover:bg-zinc-700 text-sm font-medium transition-colors inline-flex items-center gap-2"
            >
              <ArrowLeft size={16} />
              <span>Go Back</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const { user, profile, skills, interests, foundedProjects, collaborations, completedProjects } = data;
  const isOwnProfile = currentUser && currentUser.username.toLowerCase() === user.username.toLowerCase();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Back Button */}
      {onBack && (
        <button
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
      )}

      {/* Main Profile Header Card */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-6 md:p-8 mb-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <img
              src={profile?.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`}
              alt={user.fullName}
              className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-zinc-800 border border-zinc-700 object-cover flex-shrink-0"
            />
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">{user.fullName}</h1>
                <span className="text-sm font-mono text-zinc-500">@{user.username}</span>
              </div>

              {/* Bio */}
              <p className="mt-2 text-zinc-300 text-sm leading-relaxed max-w-2xl">
                {profile?.bio || <span className="text-zinc-500 italic">No bio provided yet.</span>}
              </p>

              {/* Meta details */}
              <div className="mt-4 flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-zinc-400">
                {profile?.experienceLevel && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-800/80 border border-zinc-700/60 text-zinc-300">
                    <Briefcase size={13} className="text-zinc-400" />
                    <span>{profile.experienceLevel} Level</span>
                  </span>
                )}

                {profile?.availability && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-800/80 border border-zinc-700/60 text-zinc-300">
                    <Clock size={13} className="text-zinc-400" />
                    <span>{profile.availability}</span>
                  </span>
                )}

                {profile?.location && (
                  <span className="inline-flex items-center gap-1.5 text-zinc-400">
                    <MapPin size={13} />
                    <span>{profile.location}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action Links & Edit Profile if Own */}
          <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2">
            {isOwnProfile && onNavigateProfile && (
              <button
                onClick={onNavigateProfile}
                className="px-4 py-2 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2"
              >
                <Edit3 size={14} />
                <span>Edit Profile</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              {profile?.portfolioUrl && (
                <a
                  href={profile.portfolioUrl.startsWith('http') ? profile.portfolioUrl : `https://${profile.portfolioUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 border border-zinc-700"
                >
                  <Globe size={14} />
                  <span>Portfolio</span>
                  <ExternalLink size={12} className="text-zinc-400" />
                </a>
              )}

              {profile?.githubUrl && (
                <a
                  href={profile.githubUrl.startsWith('http') ? profile.githubUrl : `https://${profile.githubUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 border border-zinc-700"
                >
                  <Github size={14} />
                  <span>GitHub</span>
                  <ExternalLink size={12} className="text-zinc-400" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grid Layout for Skills & Project Portfolios */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Skills & Interests */}
        <div className="space-y-6">
          {/* Skills Card */}
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-6">
            <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <Code2 size={18} className="text-zinc-400" />
              <span>Skills & Competencies</span>
            </h2>

            {skills && skills.length > 0 ? (
              <div className="space-y-2.5">
                {skills.map((s: any) => (
                  <div
                    key={s.id || s.skillName}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-950/60 border border-zinc-800/80 text-xs"
                  >
                    <span className="font-medium text-zinc-200">{s.skillName}</span>
                    <span className="text-zinc-500 font-mono">{s.proficiency || 'Intermediate'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-zinc-500 text-xs italic">No skills added yet.</p>
            )}
          </div>

          {/* Interests Card */}
          {interests && interests.length > 0 && (
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-6">
              <h2 className="text-base font-semibold text-white mb-3">Focus Areas & Interests</h2>
              <div className="flex flex-wrap gap-2">
                {interests.map((interest: string, i: number) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-md bg-zinc-800/60 border border-zinc-700/50 text-xs text-zinc-300 font-medium"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Projects Portfolio */}
        <div className="lg:col-span-2 space-y-8">
          {/* Founded Projects */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Layers size={18} className="text-zinc-400" />
                <span>Founded Projects</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono">
                  {foundedProjects?.length || 0}
                </span>
              </h2>
            </div>

            {foundedProjects && foundedProjects.length > 0 ? (
              <div className="space-y-4">
                {foundedProjects.map((p: any) => (
                  <div
                    key={p.id}
                    className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all text-left group"
                  >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <button
                        onClick={() => onSelectProject && onSelectProject(p.id)}
                        className="text-base font-semibold text-white hover:text-zinc-200 group-hover:underline text-left"
                      >
                        {p.title}
                      </button>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 font-medium whitespace-nowrap">
                        {p.status}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-400 line-clamp-2 mb-3 leading-relaxed">{p.description}</p>

                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                      <span className="px-2 py-0.5 rounded bg-zinc-950 text-zinc-400 border border-zinc-800">
                        {p.category}
                      </span>
                      {onSelectProject && (
                        <button
                          onClick={() => onSelectProject(p.id)}
                          className="text-xs text-zinc-400 hover:text-white font-medium transition-colors"
                        >
                          View Details &rarr;
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-zinc-900/40 border border-zinc-800/60 text-center">
                <p className="text-zinc-500 text-xs italic">Has not initiated any public project briefs yet.</p>
              </div>
            )}
          </div>

          {/* Collaborations / Joined Teams */}
          {collaborations && collaborations.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Briefcase size={18} className="text-zinc-400" />
                  <span>Team Collaborations</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono">
                    {collaborations.length}
                  </span>
                </h2>
              </div>

              <div className="space-y-4">
                {collaborations.map((c: any) => (
                  <div key={c.id} className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 text-left">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <button
                          onClick={() => onSelectProject && onSelectProject(c.id)}
                          className="text-base font-semibold text-white hover:underline text-left"
                        >
                          {c.title}
                        </button>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Role: <span className="text-zinc-300 font-medium">{c.role}</span>
                        </p>
                      </div>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 font-medium">
                        {c.status}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-400 line-clamp-2 mb-3 leading-relaxed">{c.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Completed Projects */}
          {completedProjects && completedProjects.length > 0 && (
            <div>
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-400" />
                <span>Completed Builds</span>
              </h2>
              <div className="space-y-3">
                {completedProjects.map((p: any) => (
                  <div key={p.id} className="p-4 rounded-xl bg-zinc-900/90 border border-emerald-900/40 text-left">
                    <h3 className="text-sm font-semibold text-white mb-1">{p.title}</h3>
                    <p className="text-xs text-zinc-400 line-clamp-1">{p.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
