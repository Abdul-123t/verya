import React, { useState } from 'react';
import { X, Send, Loader2, User, Check } from 'lucide-react';

interface ApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
  onApplicationSubmitted: () => void;
}

export const ApplicationModal: React.FC<ApplicationModalProps> = ({
  isOpen,
  onClose,
  projectId,
  projectTitle,
  onApplicationSubmitted
}) => {
  const [message, setMessage] = useState('');
  const [roleApplied, setRoleApplied] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please provide a brief introduction statement.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch(`/api/projects/${projectId}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message,
          roleApplied,
          contactInfo
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit application');
      }

      onApplicationSubmitted();
      onClose();
      setMessage('');
      setRoleApplied('');
      setContactInfo('');
    } catch (err: any) {
      setError(err.message || 'Error submitting application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex justify-between items-center pb-4 border-b border-zinc-900">
          <div>
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">
              Collaborator Application
            </span>
            <h2 className="text-lg font-bold text-white truncate max-w-xs sm:max-w-md mt-0.5">
              Apply to {projectTitle}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close application modal"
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

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label htmlFor="roleApplied" className="block font-semibold text-zinc-300 mb-1.5">
              Desired Role / Contribution Area
            </label>
            <input
              id="roleApplied"
              type="text"
              placeholder="e.g. Frontend Engineer, UX Designer, AI Researcher"
              value={roleApplied}
              onChange={(e) => setRoleApplied(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label htmlFor="applicationMessage" className="block font-semibold text-zinc-300 mb-1.5">
              Introduction & Relevant Experience <span className="text-red-400">*</span>
            </label>
            <textarea
              id="applicationMessage"
              required
              rows={4}
              placeholder="Introduce yourself, mention why you want to collaborate on this project, and highlight relevant skills..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white leading-relaxed focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label htmlFor="contactInfo" className="block font-semibold text-zinc-300 mb-1.5">
              Direct Contact Details (Optional)
            </label>
            <input
              id="contactInfo"
              type="text"
              placeholder="e.g. Email address or Discord handle"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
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
              {loading ? <Loader2 className="animate-spin" size={16} /> : <Send size={14} />}
              <span>Submit Application</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
