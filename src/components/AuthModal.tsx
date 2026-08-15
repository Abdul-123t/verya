import React, { useState, useEffect } from 'react';
import { useAuth } from '../lib/AuthContext.js';
import { supabase } from '../lib/supabase.js';
import { VeyraLogo } from './VeyraLogo.js';
import { X, ArrowRight, Loader2, KeyRound, Check, AlertCircle, Mail } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'signup';
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onSuccess
}) => {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');

  // Username checking states
  const [usernameChecking, setUsernameChecking] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{ available: boolean; message?: string; suggestions?: string[] } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);

  // Reset states when opening
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setInfoMessage(null);
      setUnverifiedEmail(null);
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setFullName('');
      setUsername('');
      setUsernameStatus(null);
    }
  }, [isOpen, initialMode]);

  // Debounced username availability check
  useEffect(() => {
    if (mode !== 'signup' || !username.trim() || username.trim().length < 3) {
      setUsernameStatus(null);
      return;
    }

    const timer = setTimeout(async () => {
      setUsernameChecking(true);
      try {
        const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(username.trim())}`);
        const data = await res.json();
        if (res.ok) {
          setUsernameStatus({ available: true, message: 'Username available' });
        } else {
          setUsernameStatus({
            available: false,
            message: data.error || data.message || 'Username taken',
            suggestions: data.suggestions
          });
        }
      } catch {
        setUsernameStatus(null);
      } finally {
        setUsernameChecking(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [username, mode]);

  if (!isOpen) return null;

  const handleResendVerification = async () => {
    const targetEmail = unverifiedEmail || email;
    if (!targetEmail) return;

    setResendingVerification(true);
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail })
      });
      const data = await res.json();
      setInfoMessage(data.message || 'Verification link sent!');
      setError(null);
    } catch {
      setError('Failed to resend verification email.');
    } finally {
      setResendingVerification(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    if (!supabase) {
      setError('Supabase authentication is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }
    setIsSubmitting(true);
    try {
      const { error: sbError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (sbError) throw sbError;
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate with Google.');
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setUnverifiedEmail(null);

    if (mode === 'forgot') {
      if (!email || !email.includes('@')) {
        setError('Please enter a valid email address.');
        return;
      }
      setIsSubmitting(true);
      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        setInfoMessage(data.message || 'Password reset request processed.');
      } catch {
        setError('Network error processing password reset.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        onClose();
        if (onSuccess) onSuccess();
      } else {
        const data = await signup(email, password, fullName, username);
        if (data && data.requiresVerification) {
          setMode('login');
          setInfoMessage('Check your email. We sent a verification link to your email address.');
        } else {
          onClose();
          if (onSuccess) onSuccess();
        }
      }
    } catch (err: any) {
      if (err.message && err.message.toLowerCase().includes('not verified')) {
        setUnverifiedEmail(email);
        setError(err.message);
      } else {
        setError(err.message || 'An unexpected authentication error occurred.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in" id="auth-modal-overlay">
      <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800/80 rounded-2xl shadow-2xl p-6 sm:p-8 text-white" id="auth-modal-container">
        {/* Close button */}
        <button
          onClick={onClose}
          id="auth-modal-close-btn"
          aria-label="Close authentication dialog"
          className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="text-center space-y-2.5 mb-6" id="auth-modal-header">
          <div className="flex justify-center mb-1">
            <VeyraLogo size="md" theme="dark" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-100" id="auth-modal-title">
            {mode === 'login' && 'Welcome back to Veyra'}
            {mode === 'signup' && 'Create your account'}
            {mode === 'forgot' && 'Reset your password'}
          </h2>
          <p className="text-xs text-zinc-400 max-w-[280px] mx-auto" id="auth-modal-description">
            {mode === 'login' && 'Sign in to access your projects and collaborate.'}
            {mode === 'signup' && 'Join builders, developers, designers, and innovators.'}
            {mode === 'forgot' && 'Enter your email to receive password reset instructions.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-950/40 border border-red-900/60 rounded-xl text-xs text-red-200 space-y-2" id="auth-error-banner">
            <p className="flex items-start gap-1.5 leading-relaxed">
              <AlertCircle size={14} className="shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </p>
            {unverifiedEmail && (
              <button
                onClick={handleResendVerification}
                disabled={resendingVerification}
                className="px-3 py-1.5 bg-red-900/40 hover:bg-red-900/60 border border-red-800/50 text-white rounded-lg font-medium text-[11px] flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Mail size={12} />
                <span>Resend Verification Email</span>
              </button>
            )}
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 p-3 bg-emerald-950/40 border border-emerald-900/60 rounded-xl text-xs text-emerald-200 flex items-start gap-1.5 leading-relaxed" id="auth-info-banner">
            <Check size={14} className="shrink-0 mt-0.5 text-emerald-400" />
            <span>{infoMessage}</span>
          </div>
        )}

        <div>
          {mode !== 'forgot' && (
            <div className="mb-6">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting}
                className="w-full h-11 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-white font-medium rounded-xl text-sm transition-all flex items-center justify-center gap-3 disabled:opacity-50 cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-zinc-900" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-zinc-950 px-2 text-zinc-500 font-mono tracking-wider">or email</span>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" id="auth-main-form">
            {mode === 'signup' && (
              <>
                <div>
                  <label htmlFor="auth-fullName" className="block text-xs font-medium text-zinc-400 mb-1.5">Full Name</label>
                  <input
                    id="auth-fullName"
                    type="text"
                    required
                    placeholder="e.g. Alex Rivera"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-700 focus:outline-none text-sm text-white placeholder-zinc-500 transition-colors"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="auth-username" className="block text-xs font-medium text-zinc-400">Username</label>
                    {usernameChecking && <span className="text-[10px] text-zinc-500 flex items-center gap-1"><Loader2 size={10} className="animate-spin" /> Checking...</span>}
                  </div>
                  <input
                    id="auth-username"
                    type="text"
                    required
                    placeholder="e.g. alexrivera"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-700 focus:outline-none text-sm text-white placeholder-zinc-500 transition-colors"
                  />

                  {usernameStatus && (
                    <div className="mt-1.5 text-[11px]">
                      {usernameStatus.available ? (
                        <p className="text-emerald-400 flex items-center gap-1"><Check size={12} /> {usernameStatus.message}</p>
                      ) : (
                        <div className="space-y-1 text-red-400">
                          <p className="flex items-center gap-1"><AlertCircle size={12} /> {usernameStatus.message}</p>
                          {usernameStatus.suggestions && usernameStatus.suggestions.length > 0 && (
                            <div className="pt-1 text-zinc-500">
                              <span>Suggestions: </span>
                              {usernameStatus.suggestions.map((sug, i) => (
                                <button
                                  type="button"
                                  key={sug}
                                  onClick={() => setUsername(sug)}
                                  className="text-zinc-300 hover:text-white hover:underline font-mono text-[10px] mr-1.5"
                                >
                                  @{sug}{i < usernameStatus.suggestions!.length - 1 ? ',' : ''}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-400 mb-1.5">Email Address</label>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-700 focus:outline-none text-sm text-white placeholder-zinc-500 transition-colors"
              />
            </div>

            {mode !== 'forgot' && (
              <>
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-400">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError(null);
                          setInfoMessage(null);
                        }}
                        className="text-xs text-zinc-400 hover:text-white transition-colors"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-700 focus:outline-none text-sm text-white placeholder-zinc-500 transition-colors"
                  />
                </div>

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-confirmPassword" className="block text-xs font-medium text-zinc-400 mb-1.5">Confirm Password</label>
                    <input
                      id="auth-confirmPassword"
                      type="password"
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-700 focus:outline-none text-sm text-white placeholder-zinc-500 transition-colors"
                    />
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-zinc-100 hover:bg-white text-black font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <>
                  <span>
                    {mode === 'login' && 'Sign In'}
                    {mode === 'signup' && 'Create account'}
                    {mode === 'forgot' && 'Send Reset Instructions'}
                  </span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-6 pt-4 border-t border-zinc-900 text-center text-xs text-zinc-400">
          {mode === 'login' ? (
            <p>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="text-white font-semibold hover:underline"
              >
                Create account
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="text-white font-semibold hover:underline"
              >
                Sign in
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
