'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Search,
  Plus,
  ArrowRight,
  AlertTriangle,
  WifiOff,
  CheckCircle2,
  ClipboardList,
  LogOut,
  Lock,
} from 'lucide-react';
import { db } from '../lib/db';
import { ensureSeeded } from '../lib/seed';
import type { Patient } from '../lib/types';

type FilterKey = 'ALL' | 'CRITICAL_NEWS2' | 'MY_PATIENTS';

export default function DoctorWardBoardPage() {
  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    ensureSeeded().catch(console.error);
  }, []);

  // Reads live straight from IndexedDB (works 100% offline)
  const patients = useLiveQuery(
    () => db.patients.orderBy('latestNews2').reverse().toArray(),
    [],
    [] as Patient[]
  );

  const filtered = patients.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.fullName.toLowerCase().includes(search.toLowerCase()) ||
      p.mrn.toLowerCase().includes(search.toLowerCase()) ||
      p.wardBed.toLowerCase().includes(search.toLowerCase()) ||
      p.workingDiagnosis.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (filter === 'CRITICAL_NEWS2') return p.latestNews2 >= 7;
    if (filter === 'MY_PATIENTS') return p.attendingDoctor === 'Dr. H. Nziza';
    return true;
  });

  const criticalCount = patients.filter((p) => p.latestNews2 >= 7).length;
  const myPatientsCount = patients.filter((p) => p.attendingDoctor === 'Dr. H. Nziza').length;

  return (
    <div className="min-h-screen flex bg-surface-canvas text-on-surface">
      {/* Left Sidebar (240px) */}
      <aside className="w-[240px] shrink-0 bg-surface border-r border-outline flex flex-col justify-between min-h-screen">
        <div>
          <div className="h-[60px] px-4 border-b border-outline flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-primary flex items-center justify-center text-white font-bold">
              +
            </div>
            <span className="font-heading font-bold text-base">AfyaCore</span>
          </div>

          <nav className="py-3 flex flex-col gap-1 px-3">
            <Link
              href="/doctor"
              className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center justify-between"
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4" />
                Ward Board
              </span>
              <span className="px-2 py-0.5 rounded-full bg-primary text-white text-xs tabular-nums">
                {patients.length}
              </span>
            </Link>

            <Link
              href="/nurse"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              Nurse Triage
            </Link>

            <Link
              href="/lab"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              Lab Queue
            </Link>
          </nav>
        </div>

        <div className="border-t border-outline p-3 space-y-2">
          <Link
            href="/"
            className="h-9 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
          >
            <Lock className="w-4 h-4" />
            Lock Screen (PIN)
          </Link>

          <div className="p-2.5 rounded-lg bg-surface-canvas border border-outline flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">
                HN
              </div>
              <div>
                <p className="text-xs font-semibold">Dr. H. Nziza</p>
                <p className="text-[11px] font-semibold text-primary">Doctor</p>
              </div>
            </div>
            <Link href="/" className="text-on-surface-muted hover:text-on-surface">
              <LogOut className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (60px) */}
        <header className="h-[60px] bg-surface border-b border-outline px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-on-surface-muted">Ward Board</span>
            <span className="text-on-surface-muted">/</span>
            <span className="font-semibold">Active Patient Queue</span>
          </div>

          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-on-surface-muted absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patients, MRNs, or beds..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-surface-canvas border border-outline text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Offline Cache Ready</span>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 max-w-[1440px] w-full mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl font-bold">Active Patient Queue</h1>
              <p className="text-sm text-on-surface-subtle">
                Sorted by NEWS2 urgency · Kibagabaga District Hospital (ER & Internal Med)
              </p>
            </div>
            <button
              type="button"
              className="h-9 px-4 rounded-lg bg-primary text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-primary-deep transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Lab Order
            </button>
          </div>

          {/* Filter Pills */}
          <div className="bg-surface border border-outline rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold border transition-colors ${
                  filter === 'ALL'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-canvas text-on-surface-subtle border-outline hover:bg-surface-subtle'
                }`}
              >
                All ({patients.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('CRITICAL_NEWS2')}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                  filter === 'CRITICAL_NEWS2'
                    ? 'bg-critical text-white border-critical'
                    : 'bg-surface-canvas text-on-surface-subtle border-outline hover:bg-surface-subtle'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-critical" />
                Critical NEWS2 ≥ 7 ({criticalCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('MY_PATIENTS')}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold border transition-colors ${
                  filter === 'MY_PATIENTS'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-canvas text-on-surface-subtle border-outline hover:bg-surface-subtle'
                }`}
              >
                My Patients ({myPatientsCount})
              </button>
            </div>
            <span className="text-xs text-on-surface-subtle tabular-nums">
              Showing {filtered.length} of {patients.length} active patients
            </span>
          </div>

          {/* Patient Table */}
          <div className="bg-surface border border-outline rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-subtle border-b border-outline">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-subtle">
                    Bed / Patient
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-subtle">
                    Working Diagnosis
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-subtle">
                    Allergy Badge
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-subtle">
                    NEWS2 Score
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-subtle text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filtered.map((p) => {
                  const isCritical = p.latestNews2 >= 7;
                  const severeAllergy = p.allergies.find((a) => a.severity === 'SEVERE');
                  return (
                    <tr
                      key={p.id}
                      className={
                        isCritical
                          ? 'bg-critical-tint/60 hover:bg-critical-tint transition-colors'
                          : 'hover:bg-surface-subtle transition-colors'
                      }
                    >
                      <td
                        className={`px-4 py-3 ${
                          isCritical ? 'border-l-4 border-critical' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-medium text-primary tabular-nums">
                            {p.wardBed}
                          </span>
                          <span className="text-sm font-bold">{p.fullName}</span>
                          <span className="text-xs text-on-surface-subtle">
                            {p.age}
                            {p.sex}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-on-surface-muted tabular-nums">
                          {p.mrn} · {p.attendingDoctor}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-sm">{p.workingDiagnosis}</td>

                      <td className="px-4 py-3">
                        {severeAllergy ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-critical text-white text-xs font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            SEVERE: {severeAllergy.substance}
                          </span>
                        ) : p.allergies.length > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-warning-tint border border-warning text-on-warning-tint text-xs font-semibold">
                            {p.allergies[0].substance}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-subtle border border-outline text-on-surface-subtle text-xs font-semibold">
                            NKDA
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center justify-center min-w-8 h-6 px-2 rounded-full text-xs font-bold tabular-nums ${
                            isCritical
                              ? 'bg-critical text-white'
                              : p.latestNews2 >= 5
                              ? 'bg-warning-tint border border-warning text-on-warning-tint'
                              : 'bg-success-tint text-on-success-tint'
                          }`}
                        >
                          {p.latestNews2}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/doctor/patients/${p.id}`}
                          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
                            isCritical
                              ? 'bg-primary text-white hover:bg-primary-deep'
                              : 'bg-surface border border-outline text-on-surface hover:bg-surface-subtle'
                          }`}
                        >
                          Open Chart
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <WifiOff className="w-7 h-7 text-on-surface-muted mx-auto mb-2" />
                      <p className="text-sm font-semibold">No patients match your filter</p>
                      <p className="text-xs text-on-surface-subtle mt-1">
                        Clear the search or switch back to “All”.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
}