'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ClipboardList,
  Activity,
  FlaskConical,
  Lock,
  LogOut,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { db } from '../lib/db';
import { ensureSeeded } from '../lib/seed';
import type { LabDivision, LabOrder } from '../lib/types';

const DIVISIONS: { id: 'ALL' | LabDivision; label: string }[] = [
  { id: 'ALL', label: 'All Divisions' },
  { id: 'BIOCHEMISTRY', label: 'Biochemistry' },
  { id: 'HEMATOLOGY', label: 'Hematology' },
  { id: 'PATHOLOGY', label: 'Pathology' },
  { id: 'MICROBIOLOGY', label: 'Microbiology' },
];

export default function LabQueuePage() {
  const [divisionFilter, setDivisionFilter] = useState<'ALL' | LabDivision>('ALL');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [resultValue, setResultValue] = useState('');
  const [rejectReason, setRejectReason] = useState<'Hemolyzed' | 'Clotted' | 'QNS' | 'Unlabeled'>('Hemolyzed');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    ensureSeeded().catch(console.error);
  }, []);

  const orders = useLiveQuery(
    () => db.labOrders.toArray(),
    [],
    [] as LabOrder[]
  );

  const filtered = orders.filter((o) =>
    divisionFilter === 'ALL' ? true : o.division === divisionFilter
  );

  const selectedOrder =
    filtered.find((o) => o.id === selectedOrderId) ?? filtered[0] ?? null;

  async function handleRelease() {
    if (!selectedOrder) return;
    await db.labOrders.update(selectedOrder.id, {
      status: 'RELEASED',
      syncStatus: 'PENDING',
    });
    setStatusMessage(`Released ${selectedOrder.testName} (${selectedOrder.accessionId})`);
    setResultValue('');
    setTimeout(() => setStatusMessage(''), 3000);
  }

  async function handleReject() {
    if (!selectedOrder) return;
    await db.labOrders.update(selectedOrder.id, {
      status: 'REJECTED',
      rejectionReason: rejectReason,
      syncStatus: 'PENDING',
    });
    setStatusMessage(`Rejected ${selectedOrder.testName} — Reason: ${rejectReason}`);
    setTimeout(() => setStatusMessage(''), 3000);
  }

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
              className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center justify-between"
            >
              <span className="flex items-center gap-2.5">
                <FlaskConical className="w-4 h-4" />
                Lab Queue
              </span>
              <span className="px-2 py-0.5 rounded-full bg-primary text-white text-xs tabular-nums">
                {orders.length}
              </span>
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
                JM
              </div>
              <div>
                <p className="text-xs font-semibold">J. Mukamana</p>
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
          {statusMessage && (
            <div className="p-3 rounded-lg bg-success-tint border border-success text-on-success-tint text-sm font-semibold">
              {statusMessage}
            </div>
          )}

          {/* 4-Division Filter Bar */}
          <div className="flex flex-wrap gap-2">
            {DIVISIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDivisionFilter(d.id)}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold border transition-colors ${
                  divisionFilter === d.id
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface text-on-surface-subtle border-outline hover:bg-surface-subtle'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Order Worklist */}
            <div className="lg:col-span-5 bg-surface border border-outline rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-surface-subtle border-b border-outline text-xs font-bold">
                Specimen Queue ({filtered.length})
              </div>
              <div className="divide-y divide-outline">
                {filtered.map((o) => {
                  const active = selectedOrder?.id === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setSelectedOrderId(o.id)}
                      className={`w-full p-4 text-left transition-colors ${
                        active ? 'bg-primary-tint border-l-4 border-primary' : 'hover:bg-surface-subtle'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-primary font-semibold tabular-nums">
                          {o.accessionId}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            o.status === 'RELEASED'
                              ? 'bg-success-tint text-on-success-tint'
                              : o.status === 'REJECTED'
                              ? 'bg-critical-tint text-on-critical-tint'
                              : 'bg-warning-tint text-on-warning-tint'
                          }`}
                        >
                          {o.status}
                        </span>
                      </div>
                      <p className="text-sm font-bold mt-1">{o.testName}</p>
                      <p className="text-xs text-on-surface-subtle mt-0.5">
                        {o.division} · {o.specimenTube} · {o.priority}
                      </p>
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <p className="p-6 text-xs text-on-surface-muted text-center">
                    No lab orders in this division yet.
                  </p>
                )}
              </div>
            </div>

            {/* Right: Result Entry & Verification */}
            <div className="lg:col-span-7 bg-surface border border-outline rounded-xl p-6 space-y-5">
              {!selectedOrder ? (
                <p className="text-sm text-on-surface-muted">Select an order from the queue.</p>
              ) : (
                <>
                  <div className="border-b border-outline pb-4 space-y-1">
                    <span className="font-mono text-xs text-primary font-semibold">
                      {selectedOrder.accessionId} · {selectedOrder.division}
                    </span>
                    <h2 className="font-heading text-xl font-bold">{selectedOrder.testName}</h2>
                    <p className="text-xs text-on-surface-subtle">
                      Tube: <strong>{selectedOrder.specimenTube}</strong> · Indication: {selectedOrder.clinicalIndication}
                    </p>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold">Result Value / Interpretation</span>
                    <input
                      type="text"
                      value={resultValue}
                      onChange={(e) => setResultValue(e.target.value)}
                      placeholder="e.g., 4.8 mmol/L (Panic High)"
                      className="w-full h-11 px-3 rounded-lg border border-outline-strong font-mono text-sm"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleRelease}
                    className="w-full h-11 rounded-lg bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary-deep transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Verify & Release Result
                  </button>

                  <div className="pt-4 border-t border-outline flex flex-wrap items-center gap-3">
                    <select
                      value={rejectReason}
                      onChange={(e) =>
                        setRejectReason(e.target.value as 'Hemolyzed' | 'Clotted' | 'QNS' | 'Unlabeled')
                      }
                      className="h-9 px-3 rounded-lg border border-outline-strong bg-surface text-xs"
                    >
                      <option value="Hemolyzed">Hemolyzed</option>
                      <option value="Clotted">Clotted</option>
                      <option value="QNS">QNS (Insufficient)</option>
                      <option value="Unlabeled">Unlabeled</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleReject}
                      className="h-9 px-4 rounded-lg bg-critical-tint border border-critical text-on-critical-tint text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-critical hover:text-white transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject Sample
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}