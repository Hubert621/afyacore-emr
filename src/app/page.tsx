'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { ShieldCheck, User, Lock, ArrowRight, WifiOff, UserPlus } from 'lucide-react';
import { db } from './lib/db';
import type { Role } from './lib/types';

const ROLE_OPTIONS: { role: Role; label: string; path: string }[] = [
  { role: 'RECEPTIONIST', label: 'Receptionist', path: '/reception' },
  { role: 'DOCTOR', label: 'Doctor', path: '/doctor' },
  { role: 'NURSE', label: 'Nurse', path: '/nurse' },
  { role: 'LAB_TECH', label: 'Lab Tech', path: '/lab' },
  { role: 'HOSPITAL_ADMIN', label: 'Hospital Admin', path: '/admin' },
  { role: 'TECH_ADMIN', label: 'Tech Admin', path: '/tech-admin' },
];

export default function LoginPage() {
  const router = useRouter();
  const hospitals = useLiveQuery(() => db.hospitals.orderBy('name').toArray(), [], []);

  const [selectedRole, setSelectedRole] = useState<Role>('DOCTOR');
  const [authMode, setAuthMode] = useState<'PASSWORD' | 'PIN'>('PASSWORD');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [activeHospital, setActiveHospital] = useState('');
  const [customHospital, setCustomHospital] = useState('');
  const [editingHospital, setEditingHospital] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('afyacore_active_hospital');
    if (saved) setActiveHospital(saved);
  }, []);

  const activeRoleMeta =
    ROLE_OPTIONS.find((r) => r.role === selectedRole) ?? ROLE_OPTIONS[0];

  async function handleSaveHospital() {
    const next = customHospital.trim();
    if (!next) return;
    const existing = await db.hospitals.where('name').equalsIgnoreCase(next).first();
    if (!existing) {
      await db.hospitals.add({
        id: `hosp-${Date.now()}`,
        name: next,
        createdAt: new Date().toISOString(),
      });
    }
    setActiveHospital(next);
    localStorage.setItem('afyacore_active_hospital', next);
    setCustomHospital('');
    setEditingHospital(false);
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const staffCount = await db.staff.count();
    if (staffCount === 0) {
      setError('No staff accounts registered yet. Click "Create Staff Account" below first.');
      return;
    }

    const user = await db.staff.where('email').equalsIgnoreCase(email.trim()).first();
    if (!user) {
      setError('No account found with that email.');
      return;
    }

    if (authMode === 'PASSWORD' && user.password !== password) {
      setError('Incorrect password.');
      return;
    }
    if (authMode === 'PIN' && user.pin !== pin) {
      setError('Incorrect 4-digit PIN.');
      return;
    }

    // Save logged-in staff info & active hospital for workspaces to read
    localStorage.setItem('afyacore_active_user', JSON.stringify({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      department: user.department,
      hospital: user.hospital,
    }));
    localStorage.setItem('afyacore_active_hospital', user.hospital);

    const target = ROLE_OPTIONS.find((r) => r.role === selectedRole) ?? activeRoleMeta;
    router.push(target.path);
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Branding Panel */}
      <div className="lg:col-span-5 bg-primary text-white p-8 lg:p-12 flex flex-col justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center font-bold text-lg">
            +
          </div>
          <span className="font-heading text-xl font-bold tracking-tight">
            AfyaCore EMR
          </span>
        </div>

        <div className="space-y-5 my-10">
          {/* Dynamic Hospital Badge / Switcher */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setEditingHospital((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{activeHospital || 'Select / Set Hospital'}</span>
            </button>

            {editingHospital && (
              <div className="bg-white/10 border border-white/20 rounded-xl p-3 space-y-2 max-w-xs">
                {hospitals.length > 0 && (
                  <select
                    value={activeHospital}
                    onChange={(e) => {
                      const val = e.target.value;
                      setActiveHospital(val);
                      localStorage.setItem('afyacore_active_hospital', val);
                      setEditingHospital(false);
                    }}
                    className="w-full h-9 px-2.5 rounded-lg bg-white text-on-surface text-xs"
                  >
                    <option value="">Choose saved hospital...</option>
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.name}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type hospital name..."
                    value={customHospital}
                    onChange={(e) => setCustomHospital(e.target.value)}
                    className="flex-1 h-9 px-2.5 rounded-lg bg-white text-on-surface text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleSaveHospital}
                    className="h-9 px-3 rounded-lg bg-white text-primary text-xs font-bold"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}
          </div>

          <h1 className="font-heading text-3xl lg:text-4xl font-bold leading-tight">
            Offline-first clinical care, built for speed.
          </h1>
          <p className="text-white/80 text-sm leading-relaxed max-w-md">
            Seamless charting, live NEWS2 scoring, department-based routing, and
            4-division lab workflows that stay online even when the network drops.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-white/75">
          <WifiOff className="w-4 h-4" />
          <span>Local IndexedDB ready · Live accounts & real patient entry</span>
        </div>
      </div>

      {/* Right Sign In Form */}
      <div className="lg:col-span-7 bg-surface-canvas flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-surface border border-outline rounded-2xl p-6 lg:p-8 space-y-5 shadow-sm">
          <div>
            <h2 className="font-heading text-2xl font-bold text-on-surface">
              Staff Sign In
            </h2>
            <p className="text-xs text-on-surface-subtle mt-1">
              Select your workspace role and sign in to continue.
            </p>
          </div>

          {/* Role Pills */}
          <div>
            <p className="text-xs font-semibold mb-2">Workspace Role</p>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((r) => (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => setSelectedRole(r.role)}
                  className={`h-8 px-3 rounded-full text-xs font-semibold border transition ${
                    selectedRole === r.role
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface border-outline text-on-surface-subtle hover:bg-surface-subtle'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Password / Quick PIN Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-lg bg-surface-subtle border border-outline">
            <button
              type="button"
              onClick={() => setAuthMode('PASSWORD')}
              className={`h-8 rounded-md text-xs font-semibold transition ${
                authMode === 'PASSWORD'
                  ? 'bg-surface text-on-surface shadow-sm'
                  : 'text-on-surface-subtle'
              }`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('PIN')}
              className={`h-8 rounded-md text-xs font-semibold transition ${
                authMode === 'PIN'
                  ? 'bg-surface text-on-surface shadow-sm'
                  : 'text-on-surface-subtle'
              }`}
            >
              Quick PIN
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-critical-tint border border-critical text-on-critical-tint text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSignIn} className="space-y-3.5 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Staff ID / Email</label>
              <div className="relative">
                <User className="w-4 h-4 text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="name@hospital.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-outline bg-surface-canvas text-sm"
                />
              </div>
            </div>

            {authMode === 'PASSWORD' ? (
              <div>
                <label className="block text-xs font-semibold mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-outline bg-surface-canvas text-sm"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold mb-1">4-Digit Quick PIN</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    maxLength={4}
                    inputMode="numeric"
                    placeholder="1234"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-outline bg-surface-canvas font-mono text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-primary text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <span>Enter {activeRoleMeta.label} Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-3 border-t border-outline flex items-center justify-between text-xs">
            <span className="text-on-surface-subtle">New staff member?</span>
            <Link
              href="/register"
              className="font-semibold text-primary inline-flex items-center gap-1 hover:underline"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Create Staff Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}