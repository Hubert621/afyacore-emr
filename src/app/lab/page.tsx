'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  FlaskConical,
  LogOut,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { db } from '../lib/db';
import { DEPARTMENTS, type LabDivision, type LabOrder, type Patient } from '../lib/types';
import RoleGuard, { getActiveUser } from '../components/RoleGuard';
import CommentsPanel from '../components/CommentsPanel';

export default function LabQueuePage() {
  const user = getActiveUser();
  const [divisionFilter, setDivisionFilter] = useState<'ALL' | LabDivision>('ALL');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterDate, setFilterDate] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [resultValue, setResultValue] = useState('');
  const [rejectReason, setRejectReason] = useState('Hemolyzed');

  const patients = useLiveQuery(() => db.patients.toArray(), [], [] as Patient[]);
  const orders = useLiveQuery(
    () => db.labOrders.orderBy('id').reverse().toArray(),
    [],
    [] as LabOrder[]
  );

  const patientMap = new Map(patients.map((p) => [p.id, p]));

  const visibleOrders = orders.filter((o) => {
    const matchDiv = divisionFilter === 'ALL' || o.division === divisionFilter;
    const matchDate = !filterDate || o.orderedAt.slice(0, 10) === filterDate;
    const pat = patientMap.get(o.patientId);
    const matchDept = filterDept === 'ALL' || pat?.department === filterDept;
    return matchDiv && matchDate && matchDept;
  });

  const activeOrder = visibleOrders.find((o) => o.id === selectedId) ?? visibleOrders[0];

  async function handleRelease() {
    if (!activeOrder || !resultValue.trim()) return;
    const techName = user?.fullName || 'Lab Tech';
    await db.labOrders.update(activeOrder.id, {
      status: 'RELEASED',
      resultValue: resultValue.trim(),
      verifiedBy: techName,
      verifiedAt: new Date().toISOString(),
    });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: techName,
      actionType: 'LAB_RELEASED',
      reason: `Released ${activeOrder.testName}: ${resultValue.trim()}`,
    });
    setResultValue('');
  }

  async function handleReject() {
    if (!activeOrder) return;
    await db.labOrders.update(activeOrder.id, {
      status: 'REJECTED',
      rejectReason,
    });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: user?.fullName || 'Lab Tech',
      actionType: 'LAB_REJECTED',
      reason: `Rejected ${activeOrder.testName}: ${rejectReason}`,
    });
  }

  return (
    <RoleGuard allowed={['LAB_TECH']}>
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
                href="/lab"
                className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
              >
                <FlaskConical className="w-4 h-4" />
                Lab Queue
                <span className="ml-auto text-[11px] bg-primary text-white px-2 py-0.5 rounded-full">
                  {orders.length}
                </span>
              </Link>
            </nav>
          </div>

          <div className="border-t border-outline p-3 space-y-2">
            <div className="p-2.5 rounded-lg bg-surface-canvas border border-outline flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                  LT
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold truncate">{user?.fullName || 'Lab Tech'}</p>
                  <p className="text-[11px] font-semibold text-primary">Lab Tech</p>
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
              <span className="font-semibold">4-Division Worklist & Verification</span>
            </div>
            <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Offline Cache Ready</span>
            </div>
          </header>

          <main className="p-6 max-w-[1440px] w-full mx-auto space-y-5">
            {/* Division + Dept + Date Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(['ALL', 'BIOCHEMISTRY', 'HEMATOLOGY', 'PATHOLOGY', 'MICROBIOLOGY'] as const).map(
                  (div) => (
                    <button
                      key={div}
                      type="button"
                      onClick={() => setDivisionFilter(div)}
                      className={`h-9 px-4 rounded-full text-xs font-semibold border ${
                        divisionFilter === div
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface border-outline text-on-surface-subtle hover:bg-surface-subtle'
                      }`}
                    >
                      {div === 'ALL' ? 'All Divisions' : div}
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterDept}
                  onChange={(e) => setFilterDept(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-outline bg-surface text-xs"
                >
                  <option value="ALL">All Departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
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
                    className="h-9 px-2.5 rounded-lg border border-outline bg-surface text-xs text-on-surface-subtle"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Specimen Queue */}
              <section className="lg:col-span-6 bg-surface border border-outline rounded-xl overflow-hidden h-fit">
                <div className="px-4 py-3 bg-surface-subtle border-b border-outline text-xs font-bold">
                  Specimen Queue ({visibleOrders.length})
                </div>
                <div className="divide-y divide-outline">
                  {visibleOrders.map((o) => {
                    const pat = patientMap.get(o.patientId);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setSelectedId(o.id)}
                        className={`w-full text-left p-4 transition ${
                          activeOrder?.id === o.id ? 'bg-primary-tint/50' : 'hover:bg-surface-subtle'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-primary">
                            {o.accession}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-subtle">
                            {o.status}
                          </span>
                        </div>
                        <p className="text-sm font-semibold mt-0.5">{o.testName}</p>
                        <p className="text-xs text-on-surface-subtle">
                          {o.division} · {pat?.department || 'Unknown Dept'} · {o.orderedAt.slice(0, 10)}
                        </p>
                      </button>
                    );
                  })}
                  {visibleOrders.length === 0 && (
                    <p className="p-8 text-xs text-on-surface-muted text-center">
                      No lab orders match the selected filters.
                    </p>
                  )}
                </div>
              </section>

              {/* Result Entry + Comments */}
              <div className="lg:col-span-6 space-y-5">
                <section className="bg-surface border border-outline rounded-xl p-6 space-y-4 h-fit">
                  {activeOrder ? (
                    <>
                      <div>
                        <p className="font-mono text-xs font-semibold text-primary">
                          {activeOrder.accession} · {activeOrder.division}
                        </p>
                        <h2 className="font-heading text-lg font-bold mt-1">
                          {activeOrder.testName}
                        </h2>
                        <p className="text-xs text-on-surface-subtle">
                          Tube: {activeOrder.tubeType} · Indication: {activeOrder.indication}
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Result Value / Interpretation
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., 4.8 mmol/L (Panic High)"
                          value={resultValue}
                          onChange={(e) => setResultValue(e.target.value)}
                          className="w-full h-11 px-3 rounded-lg border border-outline bg-surface-canvas text-sm"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleRelease}
                        className="w-full h-11 rounded-lg bg-primary text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Verify & Release Result
                      </button>

                      <div className="flex items-center gap-2 pt-2 border-t border-outline">
                        <select
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          className="h-9 px-3 rounded-lg border border-outline bg-surface-canvas text-xs"
                        >
                          <option value="Hemolyzed">Hemolyzed</option>
                          <option value="Clotted">Clotted</option>
                          <option value="Insufficient Volume">Insufficient Volume</option>
                          <option value="Mislabeled">Mislabeled</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleReject}
                          className="h-9 px-4 rounded-lg border border-critical text-critical text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject Sample
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-on-surface-muted text-center py-8">
                      Select a specimen from the queue to enter results.
                    </p>
                  )}
                </section>

                {activeOrder && (
                  <CommentsPanel
                    patientId={activeOrder.patientId}
                    role="LAB_TECH"
                    authorName={user?.fullName || 'Lab Tech'}
                    title="Lab Technician Comments / Notes"
                  />
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}