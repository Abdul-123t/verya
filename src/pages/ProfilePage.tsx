import React, { useState, useEffect } from 'react';
import { useAuth } from '../lib/AuthContext.js';
import { Skill, UserSkill } from '../types/index.js';
import { User as UserIcon, Edit3, Plus, Trash2, Globe, Github, MapPin, Clock, Briefcase, Check, Loader2, Award, ShieldCheck, FileText, CheckCircle2 } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, profile, updateProfileState } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form states
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [experienceLevel, setExperienceLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'>(
    profile?.experienceLevel || 'Intermediate'
  );
  const [availability, setAvailability] = useState<'Full-time' | 'Part-time' | 'Flexible' | 'Advisory'>(
    profile?.availability || 'Flexible'
  );
  const [location, setLocation] = useState(profile?.location || '');
  const [timezone, setTimezone] = useState(profile?.timezone || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [githubUrl, setGithubUrl] = useState(profile?.githubUrl || '');
  const [interestsInput, setInterestsInput] = useState('');
  const [interests, setInterests] = useState<string[]>([]);

  // System skills
  const [masterSkills, setMasterSkills] = useState<Skill[]>([]);
  const [userSkills, setUserSkills] = useState<UserSkill[]>([]);
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [selectedProficiency, setSelectedProficiency] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'>('Intermediate');

  const fetchProfileDetails = async () => {
    try {
      const token = localStorage.getItem('veyra_token');
      if (!token || !user) return;

      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setFullName(data.user.fullName);
        setAvatarUrl(data.profile?.avatarUrl || '');
        setBio(data.profile?.bio || '');
        setExperienceLevel(data.profile?.experienceLevel || 'Intermediate');
        setAvailability(data.profile?.availability || 'Flexible');
        setLocation(data.profile?.location || '');
        setTimezone(data.profile?.timezone || '');
        setPortfolioUrl(data.profile?.portfolioUrl || '');
        setGithubUrl(data.profile?.githubUrl || '');
        setInterests(data.interests || []);
        setUserSkills(data.skills || []);
      }

      // Fetch master skills
      const skillRes = await fetch('/api/skills');
      if (skillRes.ok) {
        const skillsData = await skillRes.json();
        setMasterSkills(skillsData);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileDetails();
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch('/api/profile/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          fullName,
          avatarUrl,
          bio,
          experienceLevel,
          availability,
          location,
          timezone,
          portfolioUrl,
          githubUrl,
          interests
        })
      });

      if (!res.ok) {
        throw new Error('Failed to save profile modifications');
      }

      updateProfileState(
        {
          userId: user!.id,
          avatarUrl,
          bio,
          experienceLevel,
          availability,
          location,
          timezone,
          portfolioUrl,
          githubUrl,
          createdAt: profile?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        fullName
      );

      setMessage({ type: 'success', text: 'Profile updated successfully.' });
      setIsEditing(false);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Error saving profile' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async () => {
    if (!selectedSkillId) return;

    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch('/api/profile/skills', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          skillId: selectedSkillId,
          proficiency: selectedProficiency
        })
      });

      if (res.ok) {
        setSelectedSkillId('');
        fetchProfileDetails();
      }
    } catch (err) {
      console.error('Add skill failed:', err);
    }
  };

  const handleRemoveSkill = async (skillId: string) => {
    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/profile/skills/${skillId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        fetchProfileDetails();
      }
    } catch (err) {
      console.error('Remove skill failed:', err);
    }
  };

  const addInterest = () => {
    if (!interestsInput.trim()) return;
    if (!interests.includes(interestsInput.trim())) {
      setInterests([...interests, interestsInput.trim()]);
    }
    setInterestsInput('');
  };

  const removeInterest = (item: string) => {
    setInterests(interests.filter((i) => i !== item));
  };

  if (!user) return null;

  return (
    <div className="bg-black text-white min-h-[calc(100vh-4rem)] px-4 sm:px-6 lg:px-8 py-10 max-w-6xl mx-auto space-y-10 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-zinc-900">
        <div>
          <span className="text-xs font-mono font-semibold text-zinc-500 uppercase tracking-widest block">
            Professional Profile Record
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            {fullName}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Verified identity, technical competencies, and project contribution history.
          </p>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
            isEditing
              ? 'bg-zinc-800 text-zinc-300 hover:text-white'
              : 'bg-white text-black hover:bg-zinc-200 shadow-md'
          }`}
        >
          <Edit3 size={14} />
          <span>{isEditing ? 'Cancel Editing' : 'Edit Profile'}</span>
        </button>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-lg text-xs ${
            message.type === 'success'
              ? 'bg-emerald-950/80 border border-emerald-800 text-emerald-200'
              : 'bg-red-950/80 border border-red-800 text-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Main Profile View / Edit Form */}
      {isEditing ? (
        <form onSubmit={handleSaveProfile} className="p-6 sm:p-8 rounded-xl bg-zinc-950 border border-zinc-800 space-y-6">
          <h3 className="text-base font-bold text-white pb-3 border-b border-zinc-900">
            Edit Profile & Credentials
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Avatar Image URL</label>
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-300 mb-1">Professional Overview / Statement</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Summary of your expertise, research interests, and project objectives..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white"
              >
                <option value="Beginner">Beginner / Student</option>
                <option value="Intermediate">Intermediate Practitioner</option>
                <option value="Advanced">Advanced Professional</option>
                <option value="Expert">Senior Specialist / Executive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Availability</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white"
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Flexible">Flexible / Project-based</option>
                <option value="Advisory">Advisory / Consultation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Location / Institution</label>
              <input
                type="text"
                placeholder="e.g. San Francisco, CA / Stanford University"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Timezone</label>
              <input
                type="text"
                placeholder="e.g. UTC-7 (PST) or UTC+0 (GMT)"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Portfolio or Website URL</label>
              <input
                type="url"
                placeholder="https://yourdomain.com"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">GitHub / Code Repository URL</label>
              <input
                type="url"
                placeholder="https://github.com/username"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-zinc-500 focus:outline-none text-sm text-white"
              />
            </div>
          </div>

          {/* Focus Areas section */}
          <div className="pt-4 border-t border-zinc-900">
            <label className="block text-xs font-medium text-zinc-300 mb-2">Primary Domains / Research Focus</label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                placeholder="e.g. Distributed Systems, Health Informatics, Renewable Energy"
                value={interestsInput}
                onChange={(e) => setInterestsInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addInterest())}
                className="flex-1 px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={addInterest}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-semibold"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {interests.map((item) => (
                <span
                  key={item}
                  className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 flex items-center gap-1.5"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => removeInterest(item)}
                    className="text-zinc-500 hover:text-red-400 font-bold"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-900">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all flex items-center gap-2"
            >
              {saving ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
              <span>Save Record</span>
            </button>
          </div>
        </form>
      ) : (
        /* Read-Only Professional Portfolio View */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Personal & Credentials Card */}
          <div className="p-7 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-6 lg:col-span-1">
            <div className="text-center space-y-3">
              <img
                src={avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`}
                alt={fullName}
                className="w-20 h-20 rounded-full mx-auto bg-zinc-900 object-cover border border-zinc-800"
              />

              <div>
                <h2 className="text-xl font-bold text-white">{fullName}</h2>
                <p className="text-xs text-zinc-500 font-mono mt-0.5">@{user.username}</p>
              </div>

              {location && (
                <p className="text-xs text-zinc-400 flex items-center justify-center gap-1">
                  <MapPin size={13} className="text-zinc-500" />
                  <span>{location}</span>
                </p>
              )}
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed text-center italic">
              "{bio || 'No executive summary provided.'}"
            </p>

            {/* Credential Metrics */}
            <div className="pt-4 border-t border-zinc-900 text-xs text-zinc-400 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <Award size={14} /> Seniority Level:
                </span>
                <span className="font-semibold text-white">{experienceLevel}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <Clock size={14} /> Availability:
                </span>
                <span className="font-semibold text-white">{availability}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <ShieldCheck size={14} /> Account Status:
                </span>
                <span className="font-semibold text-zinc-300 font-mono text-[11px]">Registered Member</span>
              </div>
            </div>

            {/* Links */}
            <div className="pt-4 border-t border-zinc-900 flex flex-col gap-2.5 text-xs text-zinc-300">
              {portfolioUrl && (
                <a
                  href={portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Globe size={14} className="text-zinc-400" />
                    <span>Portfolio Website</span>
                  </span>
                  <span className="text-zinc-500 text-[10px]">→</span>
                </a>
              )}
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Github size={14} className="text-zinc-400" />
                    <span>Code Repositories</span>
                  </span>
                  <span className="text-zinc-500 text-[10px]">→</span>
                </a>
              )}
            </div>
          </div>

          {/* Right Column: Skills, Verified Contributions, Focus Areas */}
          <div className="space-y-6 lg:col-span-2">
            {/* Skills & Verified Competencies */}
            <div className="p-7 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-6">
              <div className="flex justify-between items-center pb-3 border-b border-zinc-900">
                <h3 className="text-base font-bold text-white">Competencies & Technical Expertise</h3>
                <span className="text-xs text-zinc-500 font-mono">{userSkills.length} Recorded Skills</span>
              </div>

              {/* Add Skill Control */}
              <div className="p-4 rounded-lg bg-zinc-900/60 border border-zinc-800/80 space-y-3">
                <label className="block text-xs font-semibold text-zinc-300">Add Skill to Competency Matrix</label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <select
                    value={selectedSkillId}
                    onChange={(e) => setSelectedSkillId(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none"
                  >
                    <option value="">-- Select Master Skill --</option>
                    {masterSkills.map((sk) => (
                      <option key={sk.id} value={sk.id}>
                        {sk.name} ({sk.category})
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedProficiency}
                    onChange={(e) => setSelectedProficiency(e.target.value as any)}
                    className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Expert">Expert</option>
                  </select>

                  <button
                    onClick={handleAddSkill}
                    disabled={!selectedSkillId}
                    className="px-4 py-2 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all disabled:opacity-40 flex items-center justify-center gap-1"
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* User Skills Matrix */}
              {userSkills.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  No competency entries listed. Add relevant skills to complete your profile record.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {userSkills.map((sk) => (
                    <div
                      key={sk.id}
                      className="p-3.5 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-white">{sk.skillName}</p>
                        <p className="text-[10px] text-zinc-400 mt-0.5">
                          {sk.category} • <span className="text-zinc-200 font-semibold">{sk.proficiency}</span>
                        </p>
                      </div>

                      <button
                        onClick={() => handleRemoveSkill(sk.skillId)}
                        className="text-zinc-600 hover:text-red-400 p-1 rounded hover:bg-zinc-800 transition-colors"
                        title="Remove Skill"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Project & Contribution History Foundation */}
            <div className="p-7 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-900">
                <h3 className="text-base font-bold text-white">Project & Contribution History</h3>
                <span className="text-xs text-zinc-500 font-mono">Proof of Work Record</span>
              </div>

              <div className="p-4 rounded-lg bg-zinc-900/40 border border-zinc-900 space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <FileText size={16} className="text-zinc-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Verified Builder Ledger</p>
                    <p className="text-zinc-400 text-xs leading-relaxed mt-1">
                      As you complete milestones and contribute to projects on Veyra, verified proof-of-work records and role achievements will automatically anchor to your profile.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Primary Domains */}
            <div className="p-7 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-4">
              <h3 className="text-base font-bold text-white">Primary Domains & Research Focus</h3>
              {interests.length === 0 ? (
                <p className="text-xs text-zinc-500">No domains listed. Select "Edit Profile" to specify areas of concentration.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {interests.map((i) => (
                    <span
                      key={i}
                      className="px-3 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-300"
                    >
                      {i}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

