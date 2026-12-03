'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Bus,
  Building2,
  ShieldCheck,
  Smartphone,
  Lock,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import type { UserRole } from '@/lib/auth';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '';

  const [role, setRole] = useState<UserRole>('SCHOOL_ADMIN');
  const [schoolId, setSchoolId] = useState('juja-prep-academy');
  const [password, setPassword] = useState('admin123');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectRolePreset = (newRole: UserRole) => {
    setRole(newRole);
    setError(null);
    if (newRole === 'SUPERADMIN') setPassword('superadmin123');
    if (newRole === 'SCHOOL_ADMIN') setPassword('admin123');
    if (newRole === 'BUS_ASSISTANT') setPassword('conductor123');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          schoolId: role === 'SUPERADMIN' ? undefined : schoolId,
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Sign in failed.');
        setIsLoading(false);
        return;
      }

      if (redirectTo) {
        router.push(redirectTo);
      } else if (role === 'SUPERADMIN') {
        router.push('/superadmin');
      } else if (role === 'BUS_ASSISTANT') {
        router.push('/scanner');
      } else {
        router.push('/admin/dashboard');
      }
      router.refresh();
    } catch {
      setError('Network error while signing in.');
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-slate-100">
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </Link>
          <span className="text-[11px] font-mono text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full border border-amber-400/30">
            HMAC Auth
          </span>
        </div>

        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shadow-lg">
            <Bus className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h1 className="text-2xl font-black text-white">
            Sign in to <span className="text-amber-400">ShuleRide</span>
          </h1>
          <p className="text-xs text-slate-400">
            Select your role to access your tenant-isolated workspace
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => selectRolePreset('SCHOOL_ADMIN')}
            className={`p-3 rounded-2xl border text-center transition space-y-1 ${
              role === 'SCHOOL_ADMIN'
                ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-5 h-5 mx-auto" />
            <span className="block text-[11px] font-bold">School Admin</span>
          </button>

          <button
            type="button"
            onClick={() => selectRolePreset('BUS_ASSISTANT')}
            className={`p-3 rounded-2xl border text-center transition space-y-1 ${
              role === 'BUS_ASSISTANT'
                ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-5 h-5 mx-auto" />
            <span className="block text-[11px] font-bold">Conductor</span>
          </button>

          <button
            type="button"
            onClick={() => selectRolePreset('SUPERADMIN')}
            className={`p-3 rounded-2xl border text-center transition space-y-1 ${
              role === 'SUPERADMIN'
                ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="w-5 h-5 mx-auto" />
            <span className="block text-[11px] font-bold">SuperAdmin</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {role !== 'SUPERADMIN' && (
            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                School Tenant ID
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-amber-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                  placeholder="juja-prep-academy"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono text-white outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
              Passcode
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-emerald-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono text-white outline-none"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1.5 font-mono">
              Demo passcodes: admin123 / conductor123 / superadmin123
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 active:scale-95 transition disabled:opacity-60"
          >
            <span>{isLoading ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <LoginForm />
    </Suspense>
  );
}
