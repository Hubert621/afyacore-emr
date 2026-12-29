'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Lock, User, ArrowRight, WifiOff } from 'lucide-react';
import { ensureSeeded } from './lib/seed';

type UserRole = 'DOCTOR' | 'NURSE' | 'LAB_TECH' | 'HOSPITAL_ADMIN' | 'TECH_ADMIN';

const ROLES: { id: UserRole; label: string; route: string }[] = [
  { id: 'DOCTOR', label: 'Doctor', route: '/doctor' },
  { id: 'NURSE', label: 'Nurse', route: '/nurse' },
  { id: 'LAB_TECH', label: 'Lab Tech', route: '/lab' },
  { id: 'HOSPITAL_ADMIN', label: 'Hospital Admin', route: '/admin' },
  { id: 'TECH_ADMIN', label: 'Tech Admin', route: '/tech-admin' },
];

export default function LoginPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<UserRole>('DOCTOR');
  const [mode, setMode] = useState<'PASSWORD' | 'PIN'>('PASSWORD');
  const [staffId, setStaffId] = useState('dr.nziza@kibagabaga.rw');
  const [credential, setCredential] = useState('');

  useEffect(() => {
    ensureSeeded().catch(console.error);
  }, []);

  function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    const role = ROLES.find((r) => r.id === selectedRole);
    router.push(role ? role.route : '/doctor');
  }

  return (
    <div className="min-h-screen flex bg-surface-canvas">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-[44%] bg-primary-deep text-on-primary-deep p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-on-primary font-heading font-bold text-xl">+</span>
          </div>
          <span className="font-heading text-2xl font-bold text-white tracking-tight">
            AfyaCore EMR
          </span>
        </div>

        <div className="max-w-md space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/40 border border-teal-500/40 text-xs font-semibold tracking-wide">
            <ShieldCheck className="w-4 h-4" />
            Kibagabaga District Hospital
          </span>
          <h1 className="font-heading text-4xl font-bold text-white leading-tight">
            Offline-first clinical care, built for speed.
          </h1>
          <p className="text-sm text-teal-100/90 leading-relaxed">
            Seamless charting, live NEWS2 scoring, and 4-division lab workflows
            that stay online even when the network drops.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-teal-100/80">
          <WifiOff className="w-4 h-4" />
          <span>Local IndexedDB ready · Data seeded on first launch</span>
        </div>
      </div>

      {/* Right Sign-In Card */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-surface border border-outline rounded-xl p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold text-on-surface">
              Staff Sign In
            </h2>
            <p className="text-sm text-on-surface-subtle">
              Select your workspace role and sign in to continue.
            </p>
          </div>

          {/* 5 Role Switcher Pills */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-on-surface-subtle">
              Workspace Role
            </label>
            <div className="flex flex-wrap gap-2">
              {ROLES.map((role) => {
                const active = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRole(role.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-canvas text-on-surface-subtle border-outline hover:bg-surface-subtle'
                    }`}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Password / Quick PIN Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-lg bg-surface-subtle border border-outline">
            <button
              type="button"
              onClick={() => setMode('PASSWORD')}
              className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mode === 'PASSWORD'
                  ? 'bg-surface text-on-surface shadow-sm'
                  : 'text-on-surface-subtle'
              }`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => setMode('PIN')}
              className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mode === 'PIN'
                  ? 'bg-surface text-on-surface shadow-sm'
                  : 'text-on-surface-subtle'
              }`}
            >
              Quick PIN
            </button>
          </div>

          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-on-surface">
                Staff ID / Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-on-surface-muted absolute left-3 top-3" />
                <input
                  type="text"
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-outline-strong bg-surface text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-on-surface">
                {mode === 'PASSWORD' ? 'Password' : '4-Digit Clinical PIN'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-on-surface-muted absolute left-3 top-3" />
                <input
                  type="password"
                  placeholder={mode === 'PASSWORD' ? '••••••••' : '••••'}
                  maxLength={mode === 'PIN' ? 4 : undefined}
                  value={credential}
                  onChange={(e) => setCredential(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-outline-strong bg-surface text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-primary text-on-primary font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary-deep transition-colors"
            >
              <span>Enter {ROLES.find((r) => r.id === selectedRole)?.label} Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}