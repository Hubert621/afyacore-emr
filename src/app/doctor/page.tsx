'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ClipboardList,
  Activity,
  FlaskConical,
  BarChart3,
  Cpu,
  UserPlus,
  Lock,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Building2,
} from 'lucide-react';
import { db } from '../lib/db';
import { DEPARTMENTS, type Department, type Patient } from '../lib/types';

export default function DoctorWardBoardPage() {
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'WAITING' | 'ADMITTED' | 'ALL'>('ALL');
  const [search, setSearch] = useState('');

  const patients = useLiveQuery(
    () => db.patients.orderBy('id').reverse().toArray(),
    [],
    [] as Patient[]
  );

  const visiblePatients = patients.filter((p) => {
    const matchDept = selectedDept === 'ALL' || p.department === selectedDept;
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.fullName.toLowerCase().includes(q) ||
      p.mrn.toLowerCase().includes(q) ||
      p.chiefComplaint.toLowerCase().includes(q);
    return matchDept && matchStatus && matchSearch;
  });

  const waitingCount = patients.filter((p) => p.status === 'WAITING').length;
  const admittedCount = patients.filter((p) => p.status === 'ADMITTED').length;

  async function handleReceivePatient(p: Patient) {
    await db.patients.update(p.id, {
      status: 'ADMITTED',
      attendingDoctor: 'Dr. H. Nziza',
      wardBed: `${p.department} · Active`,
    });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: 'Dr. H. Nziza',
      actionType: 'PATIENT_ADMITTED',
      patientMrn: p.mrn,
      reason: `Received by doctor in ${p.department}`,
    });
  }

  return (
    <div className="min-h-screen flex bg-surface-canvas text-on-surface">
      {/* Sidebar */}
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
              href="/reception"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <UserPlus className="w-4 h-4" />
              Reception Desk
            </Link>
            <Link
              href="/doctor"
              className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
            >
              <ClipboardList className="w-4 h-4" />
              Ward Board
            </Link>
            <Link
              href="/nurse"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <Activity className="w-4 h-4" />
              Nurse Triage
            </Link>
            <Link
              href="/lab"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <FlaskConical className="w-4 h-4" />
              Lab Queue
            </Link>
            <Link
              href="/admin"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <BarChart3 className="w-4 h-4" />
              Hospital Admin
            </Link>
            <Link
              href="/tech-admin"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <Cpu className="w-4 h-4" />
              Tech Admin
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
        <header className="h-[60px] bg-surface border-b border-outline px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-on-surface-muted">Doctor Workspace</span>
            <span className="text-on-surface-muted">/</span>
            <span className="font-semibold">Department Ward Board</span>
          </div>
          <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Offline Cache Ready</span>
          </div>
        </header>

        <main className="p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'WAITING', 'ADMITTED'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`h-9 px-3.5 rounded-full text-xs font-semibold border ${
                    statusFilter === s
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface border-outline text-on-surface-subtle hover:bg-surface-subtle'
                  }`}
                >
                  {s === 'ALL'
                    ? `All (${patients.length})`
                    : s === 'WAITING'
                      ? `Waiting (${waitingCount})`
                      : `Admitted (${admittedCount})`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-surface border border-outline rounded-lg px-2.5 h-9">
                <Building2 className="w-3.5 h-3.5 text-primary" />
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="bg-transparent text-xs font-semibold outline-none"
                >
                  <option value="ALL">All Departments</option>
                  {DEPARTMENTS.map((dept: Department) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Search name, MRN, complaint..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 px-3 rounded-lg border border-outline bg-surface text-xs w-56"
              />
            </div>
          </div>

          {/* Patient Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visiblePatients.map((p) => {
              const highAllergy = p.allergies?.some((a) => a.severity === 'HIGH');
              return (
                <div
                  key={p.id}
                  className="bg-surface border border-outline rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {p.mrn}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            p.status === 'WAITING'
                              ? 'bg-warning-tint text-warning'
                              : p.status === 'ADMITTED'
                                ? 'bg-success-tint text-on-success-tint'
                                : 'bg-surface-subtle text-on-surface-muted'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded-lg ${
                          p.latestNews2 >= 7
                            ? 'bg-critical-tint text-critical'
                            : p.latestNews2 >= 5
                              ? 'bg-warning-tint text-warning'
                              : 'bg-surface-subtle text-on-surface-subtle'
                        }`}
                      >
                        NEWS2: {p.latestNews2}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-heading text-base font-bold">
                        {p.fullName} · {p.age}
                        {p.sex}
                      </h2>
                      <p className="text-xs text-on-surface-subtle">
                        {p.department} · {p.wardBed || p.bed}
                      </p>
                    </div>

                    <p className="text-xs text-on-surface">{p.chiefComplaint}</p>

                    {p.allergies && p.allergies.length > 0 && (
                      <div
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5 ${
                          highAllergy
                            ? 'bg-critical-tint text-critical'
                            : 'bg-warning-tint text-warning'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Allergies: {p.allergies.map((a) => a.substance).join(', ')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-outline">
                    {p.status === 'WAITING' && (
                      <button
                        type="button"
                        onClick={() => handleReceivePatient(p)}
                        className="h-9 px-3.5 rounded-lg bg-primary text-white text-xs font-semibold hover:opacity-95"
                      >
                        Receive / Admit Patient
                      </button>
                    )}
                    <Link
                      href={`/doctor/patients/${p.id}`}
                      className="h-9 px-3.5 rounded-lg border border-outline text-xs font-semibold inline-flex items-center hover:bg-surface-subtle"
                    >
                      Open Chart
                    </Link>
                  </div>
                </div>
              );
            })}

            {visiblePatients.length === 0 && (
              <div className="col-span-full bg-surface border border-outline rounded-xl p-10 text-center space-y-2">
                <p className="text-sm font-semibold">No patients in this queue yet.</p>
                <p className="text-xs text-on-surface-subtle">
                  Register a patient at the Reception Desk to route them into a department.
                </p>
                <Link
                  href="/reception"
                  className="inline-flex h-9 px-4 rounded-lg bg-primary text-white text-xs font-semibold items-center mt-2"
                >
                  Go to Reception Desk
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
const [filterDept, setFilterDept] = useState('ALL');
  const [filterDate, setFilterDate] = useState(''); // YYYY-MM-DD

  const filtered = patients.filter((p) => {
    const matchDept = filterDept === 'ALL' || p.department === filterDept;
    const matchDate = !filterDate || p.registeredAt.slice(0, 10) === filterDate;
    return matchDept && matchDate;
  });
  <div className="flex flex-wrap items-center gap-2">
  <select
    value={filterDept}
    onChange={(e) => setFilterDept(e.target.value)}
    className="h-9 px-3 rounded-lg border border-outline bg-surface text-xs"
  >
    <option value="ALL">All Departments</option>
    {DEPARTMENTS.map((d) => (
      <option key={d} value={d}>{d}</option>
    ))}
  </select>

  <input
    type="date"
    value={filterDate}
    onChange={(e) => setFilterDate(e.target.value)}
    className="h-9 px-3 rounded-lg border border-outline bg-surface text-xs"
  />

  {filterDate && (
    <button
      type="button"
      onClick={() => setFilterDate('')}
      className="h-9 px-2.5 rounded-lg border border-outline text-xs text-on-surface-subtle"
    >
      Clear Date
    </button>
  )}
</div>