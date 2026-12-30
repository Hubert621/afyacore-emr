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
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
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

  // Sidebar states: drawer on mobile, retractable on desktop
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
      <div className="min-h-screen flex bg-surface-canvas text-on-surface overflow-x-hidden">
        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Sidebar (Slide-over on mobile, retractable on desktop) */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 bg-surface border-r border-outline flex flex-col justify-between transition-all duration-200 lg:static lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0 w-[240px]' : '-translate-x-full w-[240px]'
          } ${sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[240px]'}`}
        >
          <div>
            <div className="h-[60px] px-4 border-b border-outline flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded bg-primary flex items-center justify-center text-white font-bold shrink-0">
                  +
                </div>
                {!sidebarCollapsed && (
                  <span className="font-heading font-bold text-base truncate">AfyaCore</span>
                )}
              </div>

              {/* Close button on mobile */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden p-1 rounded hover:bg-surface-subtle text-on-surface-muted"
                aria-label="Close sidebar"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Retract/Expand button on desktop */}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((v) => !v)}
                className="hidden lg:inline-flex p-1 rounded hover:bg-surface-subtle text-on-surface-muted"
                aria-label="Toggle sidebar"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>

            <nav className="py-3 flex flex-col gap-1 px-3">
              <Link
                href="/doctor"
                onClick={() => setMobileMenuOpen(false)}
                className={`h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5 ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                }`}
                title="Ward Board"
              >
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Ward Board</span>
              </Link>
            </nav>
          </div>

          <div className="border-t border-outline p-3">
            <div
              className={`p-2.5 rounded-lg bg-surface-canvas border border-outline flex items-center ${
                sidebarCollapsed ? 'lg:justify-center' : 'justify-between'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                  DR
                </div>
                <div className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                  <p className="text-xs font-semibold truncate">{user?.fullName || 'Doctor'}</p>
                  <p className="text-[11px] font-semibold text-primary">
                    {user?.department || 'Doctor'}
                  </p>
                </div>
              </div>
              <Link
                href="/"
                onClick={() => localStorage.removeItem('afyacore_active_user')}
                className={`text-on-surface-muted hover:text-on-surface shrink-0 ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0 w-full">
          <header className="h-[60px] bg-surface border-b border-outline px-4 sm:px-6 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 text-sm">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 -ml-1.5 rounded-lg hover:bg-surface-subtle text-on-surface"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="hidden sm:inline text-on-surface-muted truncate">
                {user?.hospital || 'AfyaCore'}
              </span>
              <span className="hidden sm:inline text-on-surface-muted">/</span>
              <span className="font-semibold truncate">Doctor Ward Board</span>
            </div>

            <div className="h-8 px-2.5 sm:px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Offline Cache Ready</span>
              <span className="sm:hidden">Offline</span>
            </div>
          </header>

          <main className="p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-4">
            {/* Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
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

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <div className="flex items-center gap-1.5 bg-surface border border-outline rounded-lg px-2.5 h-9 flex-1 sm:flex-none min-w-[160px]">
                  <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="bg-transparent text-xs font-semibold outline-none w-full"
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
                  className="h-9 px-3 rounded-lg border border-outline bg-surface text-xs w-full sm:w-48"
                />
              </div>
            </div>

            {/* Responsive Patient Table */}
            <div className="bg-surface border border-outline rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-surface-subtle border-b border-outline text-[11px] font-bold uppercase tracking-wide text-on-surface-muted">
                      <th className="py-3 px-4">MRN</th>
                      <th className="py-3 px-4">Patient</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Chief Complaint</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">NEWS2</th>
                      <th className="py-3 px-4">Registered</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline text-xs">
                    {visiblePatients.map((p) => {
                      const highAllergy = p.allergies?.some((a) => a.severity === 'HIGH');
                      const commentsOpen = openCommentsId === p.id;
                      return (
                        <>
                          <tr
                            key={p.id}
                            className="hover:bg-surface-subtle/50 transition-colors"
                          >
                            <td className="py-3 px-4 font-mono font-semibold text-primary whitespace-nowrap">
                              {p.mrn}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-sm text-on-surface whitespace-nowrap">
                                {p.fullName}{' '}
                                <span className="text-xs font-normal text-on-surface-muted">
                                  · {p.age}
                                  {p.sex}
                                </span>
                              </div>
                              {p.allergies && p.allergies.length > 0 && (
                                <span
                                  className={`mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded inline-flex items-center gap-1 ${
                                    highAllergy
                                      ? 'bg-critical-tint text-critical'
                                      : 'bg-warning-tint text-warning'
                                  }`}
                                >
                                  <AlertTriangle className="w-3 h-3" />
                                  {p.allergies.map((a) => a.substance).join(', ')}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-on-surface-subtle">
                              {p.department}
                            </td>
                            <td className="py-3 px-4 max-w-[220px] truncate text-on-surface">
                              {p.chiefComplaint}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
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
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`font-mono font-bold px-2 py-0.5 rounded ${
                                  p.latestNews2 >= 7
                                    ? 'bg-critical-tint text-critical'
                                    : p.latestNews2 >= 5
                                      ? 'bg-warning-tint text-warning'
                                      : 'bg-surface-subtle text-on-surface-subtle'
                                }`}
                              >
                                {p.latestNews2}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-on-surface-muted whitespace-nowrap">
                              {p.registeredAt.slice(0, 10)}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                {p.status === 'WAITING' && (
                                  <button
                                    type="button"
                                    onClick={() => handleReceivePatient(p)}
                                    className="h-8 px-2.5 rounded-lg bg-primary text-white text-[11px] font-semibold hover:opacity-95"
                                  >
                                    Receive
                                  </button>
                                )}
                                <Link
                                  href={`/doctor/patients/${p.id}`}
                                  className="h-8 px-2.5 rounded-lg border border-outline bg-surface text-[11px] font-semibold inline-flex items-center hover:bg-surface-subtle"
                                >
                                  Chart
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setOpenCommentsId(commentsOpen ? null : p.id)}
                                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                                    commentsOpen
                                      ? 'bg-primary-tint border-primary text-primary'
                                      : 'border-outline bg-surface hover:bg-surface-subtle'
                                  }`}
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  Notes
                                </button>
                              </div>
                            </td>
                          </tr>

                          {commentsOpen && (
                            <tr key={`${p.id}-comments`} className="bg-surface-canvas/60">
                              <td colSpan={8} className="p-4">
                                <CommentsPanel
                                  patientId={p.id}
                                  role="DOCTOR"
                                  authorName={user?.fullName || 'Doctor'}
                                  title={`Doctor Comments — ${p.fullName}`}
                                />
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}

                    {visiblePatients.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          className="p-10 text-center text-xs text-on-surface-subtle"
                        >
                          No patients match your filters. Try clearing the department or date filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}