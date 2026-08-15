import React, { useState } from 'react';
import { X, Sparkles, Loader2, Plus, Check } from 'lucide-react';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated: () => void;
}

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  onProjectCreated
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('AI & Data Science');
  const [description, setDescription] = useState('');
  const [problem, setProblem] = useState('');
  const [aims, setAims] = useState('');
  const [status, setStatus] = useState<'Idea' | 'Recruiting' | 'Building' | 'Completed'>('Recruiting');
  const [teamSize, setTeamSize] = useState(3);
  const [commitment, setCommitment] = useState('Flexible');
  const [skillsInput, setSkillsInput] = useState('');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const categories = [
    'AI & Data Science',
    'Enterprise & Infrastructure',
    'Clean Energy & Sustainability',
    'Healthcare & Research',
    'Design & Media',
    'Financial Technology'
  ];

  const handleAddSkill = () => {
    if (!skillsInput.trim()) return;
    const clean = skillsInput.trim();
    if (!requiredSkills.includes(clean)) {
      setRequiredSkills([...requiredSkills, clean]);
    }
    setSkillsInput('');
  };

  const handleRemoveSkill = (skill: string) => {
    setRequiredSkills(requiredSkills.filter((s) => s !== skill));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          category,
          description,
          problem,
          aims,
          status,
          teamSize,
          commitment,
          requiredSkills
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create project');
      }

      onProjectCreated();
      onClose();
      // Reset form
      setTitle('');
      setDescription('');
      setProblem('');
      setAims('');
      setRequiredSkills([]);
    } catch (err: any) {
      setError(err.message || 'Error creating project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center pb-4 border-b border-zinc-900">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400 mb-1">
              <Sparkles size={14} className="text-white" />
              <span>Project Brief Submission</span>
            </div>
            <h2 className="text-xl font-bold text-white">Post a New Project</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close project creation modal"
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-950/80 border border-red-800 text-red-200 text-xs rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          <div>
            <label htmlFor="create-project-title" className="block font-semibold text-zinc-300 mb-1.5">
              Project Title <span className="text-red-400">*</span>
            </label>
            <input
              id="create-project-title"
              type="text"
              required
              placeholder="e.g. Distributed Neural Cache Engine"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="create-project-category" className="block font-semibold text-zinc-300 mb-1.5">Category</label>
              <select
                id="create-project-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="create-project-status" className="block font-semibold text-zinc-300 mb-1.5">Initial Status</label>
              <select
                id="create-project-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="Idea">Idea / Concept</option>
                <option value="Recruiting">Recruiting Founding Team</option>
                <option value="Building">Building / Active Development</option>
                <option value="Completed">Completed Prototype</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="create-project-problem" className="block font-semibold text-zinc-300 mb-1.5">
              Problem Statement
            </label>
            <input
              id="create-project-problem"
              type="text"
              placeholder="What core problem does this project aim to solve?"
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label htmlFor="create-project-description" className="block font-semibold text-zinc-300 mb-1.5">
              Project Overview & Objectives <span className="text-red-400">*</span>
            </label>
            <textarea
              id="create-project-description"
              required
              rows={4}
              placeholder="Describe what you are building, key technical requirements, and project scope..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white leading-relaxed focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-zinc-300 mb-1.5">Target Team Size</label>
              <input
                type="number"
                min={1}
                max={20}
                value={teamSize}
                onChange={(e) => setTeamSize(parseInt(e.target.value, 10) || 3)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-zinc-300 mb-1.5">Time Commitment</label>
              <input
                type="text"
                placeholder="e.g. 5-10 hrs/week or Flexible"
                value={commitment}
                onChange={(e) => setCommitment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-zinc-300 mb-1.5">
              Required Skills & Competencies
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="e.g. React, Rust, PyTorch, UI Design"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                className="flex-1 px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold rounded-lg text-xs"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {requiredSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300 flex items-center gap-1.5"
                >
                  <span>{sk}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(sk)}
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
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
              <span>Post Project Brief</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
