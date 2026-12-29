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
  XCircle,
} from 'lucide-react';
import { db } from '../lib/db';
import type { LabDivision, LabOrder } from '../lib/types';

export default function LabQueuePage() {
  const [divisionFilter, setDivisionFilter] = useState<'ALL' | LabDivision>('ALL');
  const [selectedId, setSelectedId] = useState<string>('');
  const [resultValue, setResultValue] = useState('');
  const [rejectReason, setRejectReason] = useState('Hemolyzed');

  const orders = useLiveQuery(
    () => db.labOrders.orderBy('id').reverse().toArray(),
    [],
    [] as LabOrder[]
  );

  const visibleOrders =
    divisionFilter === 'ALL' ? orders : orders.filter((o) => o.division === divisionFilter);

  const activeOrder = visibleOrders.find((o) => o.id === selectedId) ?? visibleOrders[0];

  async function handleRelease() {
    if (!activeOrder || !resultValue.trim()) return;
    await db.labOrders.update(activeOrder.id, {
      status: 'RELEASED',
      resultValue: resultValue.trim(),
      verifiedBy: 'Lab Tech',
      verifiedAt: new Date().toISOString(),
    });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: 'Lab Tech',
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
      staffName: 'Lab Tech',
      actionType: 'LAB_REJECTED',
      reason: `Rejected ${activeOrder.testName}: ${rejectReason}`,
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
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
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
              className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
            >
              <FlaskConical className="w-4 h-4" />
              Lab Queue
              <span className="ml-auto text-[11px] bg-primary text-white px-2 py-0.5 rounded-full">
                {orders.length}
              </span>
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
                LT
              </div>
              <div>
                <p className="text-xs font-semibold">Lab Desk</p>
                <p className="text-[11px] font-semibold text-primary">Lab Tech</p>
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
            <span className="text-on-surface-muted">Lab Workspace</span>
            <span className="text-on-surface-muted">/</span>
            <span className="font-semibold">4-Division Worklist & Verification</span>
          </div>
          <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Offline Cache Ready</span>
          </div>
        </header>

        <main className="p-6 max-w-[1440px] w-full mx-auto space-y-5">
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-surface border border-outline rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-surface-subtle border-b border-outline text-xs font-bold">
                Specimen Queue ({visibleOrders.length})
              </div>
              <div className="divide-y divide-outline">
                {visibleOrders.map((o) => (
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
                      {o.division} · {o.tubeType} · {o.priority}
                    </p>
                  </button>
                ))}
                {visibleOrders.length === 0 && (
                  <p className="p-8 text-xs text-on-surface-muted text-center">
                    No lab orders yet. Orders placed from a Patient Chart will appear here.
                  </p>
                )}
              </div>
            </section>

            <section className="lg:col-span-6 bg-surface border border-outline rounded-xl p-6 space-y-4 h-fit">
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
          </div>
        </main>
      </div>
    </div>
  );
}