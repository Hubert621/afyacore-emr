'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ClipboardList,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Building2,
  MessageSquare,
} from 'lucide-react';
import { db } from '../lib/db';
import { DEPARTMENTS, type Department, type Patient } from '../lib/types';
import RoleGuard, { getActiveUser } from '../components/RoleGuard';
import CommentsPanel from '../components/CommentsPanel';

export default function DoctorWardBoardPage() {
  const user = getActiveUser();
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [filterDate, setFilterDate] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'WAITING' | 'ADMITTED' | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);

  const patients = useLiveQuery(
    () => db.patients.orderBy('id').reverse().toArray(),
    [],
    [] as Patient[]
  );

  const visiblePatients = patients.filter((p) => {
    const matchDept = selectedDept === 'ALL' || p.department === selectedDept;
    const matchDate = !filterDate || p.registeredAt.slice(0, 10) === filterDate;
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.fullName.toLowerCase().includes(q) ||
      p.mrn.toLowerCase().includes(q) ||
      p.chiefComplaint.toLowerCase().includes(q);
    return matchDept && matchDate && matchStatus && matchSearch;
  });

  const waitingCount = patients.filter((p) => p.status === 'WAITING').length;
  const admittedCount = patients.filter((p) => p.status === 'ADMITTED').length;

  async function handleReceivePatient(p: Patient) {
    const doctorName = user?.fullName || 'Doctor';
    await db.patients.update(p.id, {
      status: 'ADMITTED',
      attendingDoctor: doctorName,
      wardBed: `${p.department} · Active`,
    });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: doctorName,
      actionType: 'PATIENT_ADMITTED',
      patientMrn: p.mrn,
      reason: `Received by ${doctorName} in ${p.department}`,
    });
  }

  return (
    <RoleGuard allowed={['DOCTOR']}>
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
                href="/doctor"
                className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
              >
                <ClipboardList className="w-4 h-4" />
                Ward Board
              </Link>
            </nav>
          </div>

          <div className="border-t border-outline p-3 space-y-2">
            <div className="p-2.5 rounded-lg bg-surface-canvas border border-outline flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                  DR
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold truncate">{user?.fullName || 'Doctor'}</p>
                  <p className="text-[11px] font-semibold text-primary">
                    {user?.department || 'Doctor'}
                  </p>
                </div>
              </div>
              <Link
                href="/"
                onClick={() => localStorage.removeItem('afyacore_active_user')}
                className="text-on-surface-muted hover:text-on-surface"
              >
                <LogOut className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-[60px] bg-surface border-b border-outline px-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-on-surface-muted">{user?.hospital || 'AfyaCore'}</span>
              <span className="text-on-surface-muted">/</span>
              <span className="font-semibold">Doctor Ward Board</span>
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
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-outline bg-surface text-xs"
                />
                {filterDate && (
                  <button
                    type="button"
                    onClick={() => setFilterDate('')}
                    className="h-9 px-2.5 rounded-lg border border-outline bg-surface text-xs text-on-surface-subtle"
                  >
                    Clear
                  </button>
                )}
                <input
                  type="text"
                  placeholder="Search name, MRN..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-outline bg-surface text-xs w-48"
                />
              </div>
            </div>

            {/* Patient Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visiblePatients.map((p) => {
                const highAllergy = p.allergies?.some((a) => a.severity === 'HIGH');
                const commentsOpen = openCommentsId === p.id;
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
                          <span className="text-[10px] font-mono text-on-surface-muted">
                            {p.registeredAt.slice(0, 10)}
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

                    <div className="space-y-3 pt-2 border-t border-outline">
                      <div className="flex flex-wrap items-center gap-2">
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
                        <button
                          type="button"
                          onClick={() => setOpenCommentsId(commentsOpen ? null : p.id)}
                          className={`h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                            commentsOpen
                              ? 'bg-primary-tint border-primary text-primary'
                              : 'border-outline hover:bg-surface-subtle'
                          }`}
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Comments
                        </button>
                      </div>

                      {commentsOpen && (
                        <CommentsPanel
                          patientId={p.id}
                          role="DOCTOR"
                          authorName={user?.fullName || 'Doctor'}
                          title="Doctor Comments"
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {visiblePatients.length === 0 && (
                <div className="col-span-full bg-surface border border-outline rounded-xl p-10 text-center space-y-1">
                  <p className="text-sm font-semibold">No patients match your filters.</p>
                  <p className="text-xs text-on-surface-subtle">
                    Try clearing the department or date filter.
                  </p>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}