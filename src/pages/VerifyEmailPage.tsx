import React, { useEffect, useState } from 'react';
import { VeyraLogo } from '../components/VeyraLogo.js';
import { CheckCircle2, XCircle, Loader2, ArrowRight, Mail } from 'lucide-react';

interface VerifyEmailPageProps {
  onContinue: () => void;
}

export const VerifyEmailPage: React.FC<VerifyEmailPageProps> = ({ onContinue }) => {
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your email address...');
  const [resending, setResending] = useState(false);
  const [resendEmail, setResendEmail] = useState('');
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (!token) {
      setStatus('error');
      setMessage('No verification token provided in URL.');
      return;
    }

    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) {
          setStatus('success');
          setMessage(data.message || 'Your email address has been successfully verified.');
        } else {
          setStatus('error');
          setMessage(data.error || 'Verification link is invalid or has expired.');
        }
      })
      .catch(() => {
        setStatus('error');
        setMessage('Network error verifying email token.');
      });
  }, []);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail) return;
    setResending(true);
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resendEmail })
      });
      const data = await res.json();
      setResendSuccess(true);
    } catch {
      // Ignore
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl p-6 sm:p-8 text-center space-y-6 text-white shadow-2xl">
        <div className="flex justify-center">
          <VeyraLogo size="md" theme="dark" />
        </div>

        {status === 'verifying' && (
          <div className="space-y-4 py-6">
            <Loader2 className="w-10 h-10 animate-spin text-white mx-auto" />
            <p className="text-sm text-zinc-300 font-medium">{message}</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4 py-4 animate-fade-in">
            <div className="w-12 h-12 bg-emerald-950/80 border border-emerald-800 rounded-full flex items-center justify-center text-emerald-400 mx-auto">
              <CheckCircle2 size={28} />
            </div>
            <h2 className="text-xl font-bold">Email Verified</h2>
            <p className="text-xs text-zinc-400">{message}</p>
            <button
              onClick={onContinue}
              className="w-full py-3 px-4 bg-white hover:bg-zinc-200 text-black font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2"
            >
              <span>Continue to Veyra</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4 py-4 animate-fade-in">
            <div className="w-12 h-12 bg-red-950/80 border border-red-800 rounded-full flex items-center justify-center text-red-400 mx-auto">
              <XCircle size={28} />
            </div>
            <h2 className="text-xl font-bold">Verification Failed</h2>
            <p className="text-xs text-zinc-400">{message}</p>

            {resendSuccess ? (
              <div className="p-3 bg-emerald-950/60 border border-emerald-800 rounded-xl text-xs text-emerald-200">
                A new verification email has been sent if an account exists.
              </div>
            ) : (
              <form onSubmit={handleResend} className="space-y-3 pt-2 text-left">
                <label className="block text-xs text-zinc-400">Enter your email to request a new link:</label>
                <input
                  type="email"
                  required
                  placeholder="you@domain.com"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-white focus:outline-none text-sm text-white"
                />
                <button
                  type="submit"
                  disabled={resending}
                  className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
                >
                  {resending ? <Loader2 className="animate-spin" size={14} /> : <Mail size={14} />}
                  <span>Resend Verification Email</span>
                </button>
              </form>
            )}

            <button
              onClick={onContinue}
              className="text-xs text-zinc-500 hover:text-white pt-2 block mx-auto transition-colors"
            >
              Return to Home
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
