'use client';

import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  FlaskConical,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { db } from '../lib/db';
import { DEPARTMENTS, type LabDivision, type LabOrder, type Patient } from '../lib/types';
import RoleGuard, { getActiveUser } from '../components/RoleGuard';
import AppShell from '../components/AppShell';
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
      <AppShell
        title="4-Division Worklist"
        navLabel="Lab Queue"
        navHref="/lab"
        navIcon={<FlaskConical className="w-4 h-4" />}
        initials="LT"
        roleLabel="Lab Tech"
        badgeCount={orders.length}
      >
        <div className="space-y-5">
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
        </div>
      </AppShell>
    </RoleGuard>
  );
}