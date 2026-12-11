import React, { useState } from 'react';
import { ArrowLeft, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { getStorefrontHref } from '../../lib/tenantContext';
import { adminApi, type AdminUser } from '../adminApi';

interface AuthGateProps {
  needsSetup: boolean;
  initialError?: string | null;
  onAuthenticated: (user: AdminUser) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  needsSetup,
  initialError,
  onAuthenticated,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (needsSetup) {
        const res = await adminApi.setupOwner({ name, email, password });
        onAuthenticated(res.user);
      } else {
        const res = await adminApi.login({ email, password });
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F4F4F5] flex flex-col items-center justify-center p-4 font-sans antialiased">
      <div className="w-full max-w-[400px] bg-white rounded-2xl border border-[#E4E4E7] shadow-[0_12px_40px_rgba(24,28,25,0.06)] p-6 sm:p-7">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="font-display text-[20px] font-extrabold tracking-tight text-[#18181B]">
              Blee<span className="text-[#059669]">.my</span>
            </span>
            <span className="ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#18181B]">
              Dashboard
            </span>
          </div>
          <a
            href={getStorefrontHref()}
            className="text-[12px] font-medium text-[#52525B] hover:text-[#18181B] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Store
          </a>
        </div>

        <div className="mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#18181B] flex items-center justify-center mb-3">
            {needsSetup ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <h1 className="font-display text-[20px] font-bold text-[#18181B] tracking-tight">
            {needsSetup ? 'Set up Store Owner' : 'Sign in to Dashboard'}
          </h1>
          <p className="text-[12.5px] text-[#52525B] mt-1 leading-relaxed">
            {needsSetup
              ? 'Create the initial owner account for this store. You can add staff accounts afterwards.'
              : 'Sign in with your owner, manager, or staff email and password.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {needsSetup && (
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aiman Hakimi"
                className="w-full h-[42px] px-3 rounded-xl border border-[#D4D4D8] text-[13px] text-[#18181B] focus:outline-none focus:border-[#18181B]"
              />
            </div>
          )}

          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@store.my"
              className="w-full h-[42px] px-3 rounded-xl border border-[#D4D4D8] text-[13px] text-[#18181B] focus:outline-none focus:border-[#18181B]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={needsSetup ? 8 : 1}
              autoComplete={needsSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={needsSetup ? 'At least 8 characters' : '••••••••'}
              className="w-full h-[42px] px-3 rounded-xl border border-[#D4D4D8] text-[13px] text-[#18181B] focus:outline-none focus:border-[#18181B]"
            />
          </div>

          {error && (
            <p className="text-[12px] text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[44px] rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{needsSetup ? 'Create Owner Account' : 'Sign In'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
