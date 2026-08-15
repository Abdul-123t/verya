import React, { useState } from 'react';
import { useAuth } from '../lib/AuthContext.js';
import { KeyRound, ShieldCheck, Database, Server, CheckCircle2, XCircle, Loader2, Lock, UserCheck, Mail } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Resend email
  const [resendingEmail, setResendingEmail] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'New password must be at least 6 characters long.' });
      return;
    }

    setSaving(true);

    try {
      const token = localStorage.getItem('veyra_token');
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update password');
      }

      setMessage({ type: 'success', text: 'Password successfully changed.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Error updating password' });
    } finally {
      setSaving(false);
    }
  };

  const handleResendEmailVerification = async () => {
    if (!user) return;
    setResendingEmail(true);
    setMessage(null);
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email })
      });
      const data = await res.json();
      setMessage({ type: 'success', text: data.message || 'Verification link sent to your email.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Failed to send verification email.' });
    } finally {
      setResendingEmail(false);
    }
  };

  if (!user) return null;

  return (
    <div className="bg-black text-white min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Settings & Security</h1>
        <p className="text-xs text-zinc-400">Manage your password, email/phone verification status, and credentials.</p>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl text-xs ${
            message.type === 'success'
              ? 'bg-emerald-950/80 border border-emerald-800 text-emerald-200'
              : 'bg-red-950/80 border border-red-800 text-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Verification Status Cards */}
      <div className="max-w-md">
        {/* Email Verification */}
        <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail size={18} className="text-zinc-400" />
              <h3 className="text-sm font-bold text-white">Email Address</h3>
            </div>
            {user.emailVerified ? (
              <span className="px-2.5 py-1 bg-emerald-950 border border-emerald-800 text-emerald-400 text-[10px] font-semibold rounded-full flex items-center gap-1">
                <CheckCircle2 size={12} /> Verified
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-amber-950 border border-amber-800 text-amber-400 text-[10px] font-semibold rounded-full flex items-center gap-1">
                <XCircle size={12} /> Unverified
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-zinc-300">{user.email}</p>
          {!user.emailVerified && (
            <button
              onClick={handleResendEmailVerification}
              disabled={resendingEmail}
              className="mt-2 w-full py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {resendingEmail ? <Loader2 className="animate-spin" size={14} /> : <Mail size={14} />}
              <span>Send Verification Link</span>
            </button>
          )}
        </div>
      </div>

      {/* Account Info */}
      <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-zinc-900 text-white">
            <UserCheck size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Account Identifier</h3>
            <p className="text-xs text-zinc-400">Primary user profile registration parameters.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-3 border-t border-zinc-900">
          <div>
            <span className="text-zinc-500 block mb-1">Email Address</span>
            <span className="font-mono text-white font-semibold">{user.email}</span>
          </div>
          <div>
            <span className="text-zinc-500 block mb-1">Username</span>
            <span className="font-mono text-white font-semibold">@{user.username}</span>
          </div>
          <div>
            <span className="text-zinc-500 block mb-1">Account UUID</span>
            <span className="font-mono text-zinc-400 text-[11px] truncate block">{user.id}</span>
          </div>
          <div>
            <span className="text-zinc-500 block mb-1">Joined Date</span>
            <span className="text-zinc-300">{new Date(user.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {/* Change Password Form */}
      <form onSubmit={handlePasswordChange} className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-zinc-900 text-white">
            <KeyRound size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Update Password</h3>
            <p className="text-xs text-zinc-400">Ensure your account is using a strong password.</p>
          </div>
        </div>

        <div className="space-y-4 pt-3 border-t border-zinc-900 max-w-md">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-white focus:outline-none text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">New Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-white focus:outline-none text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-white focus:outline-none text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-white text-black font-semibold rounded-xl text-xs hover:bg-zinc-200 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? <Loader2 className="animate-spin" size={16} /> : <Lock size={16} />}
            <span>Update Password</span>
          </button>
        </div>
      </form>

      {/* System Diagnostics */}
      <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-zinc-900 text-white">
            <Server size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">System Architecture Diagnostics</h3>
            <p className="text-xs text-zinc-400">Phase 1 release status and runtime health.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-3 border-t border-zinc-900">
          <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800">
            <span className="text-zinc-500 block mb-1">API Backend</span>
            <span className="text-emerald-400 font-mono font-bold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Express / Node.js
            </span>
          </div>

          <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800">
            <span className="text-zinc-500 block mb-1">Database Engine</span>
            <span className="text-emerald-400 font-mono font-bold flex items-center gap-1">
              <Database size={12} /> SQLite Relational
            </span>
          </div>

          <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800">
            <span className="text-zinc-500 block mb-1">Release Phase</span>
            <span className="text-zinc-200 font-mono font-bold">Phase 1 Foundation</span>
          </div>
        </div>
      </div>
    </div>
  );
};
