'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  AlertTriangle,
  ShieldAlert,
  Plus,
  ClipboardList,
  Lock,
  LogOut,
  WifiOff,
} from 'lucide-react';
import { db } from '../../../lib/db';
import { ensureSeeded } from '../../../lib/seed';
import type { Patient, VitalObservation, LabOrder } from '../../../lib/types';

type TabKey = 'overview' | 'soap' | 'vitals' | 'labs' | 'meds' | 'timeline';

const TABS: { id: TabKey; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'soap', label: 'SOAP Note' },
  { id: 'vitals', label: 'Vitals & NEWS2' },
  { id: 'labs', label: 'Lab Results (4 Divisions)' },
  { id: 'meds', label: 'Medications & Orders' },
  { id: 'timeline', label: 'Timeline' },
];

function PatientChartInner() {
  const params = useParams<{ id: string }>();
  const patientId = params?.id ?? 'pat-0841';

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [showOverride, setShowOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideSaved, setOverrideSaved] = useState(false);

  useEffect(() => {
    ensureSeeded().catch(console.error);
  }, []);

  const patient = useLiveQuery(
    () => db.patients.get(patientId),
    [patientId],
    undefined as Patient | undefined
  );

  const vitals = useLiveQuery(
    () =>
      db.vitals
        .where('patientId')
        .equals(patientId)
        .reverse()
        .sortBy('recordedAt'),
    [patientId],
    [] as VitalObservation[]
  );

  const labOrders = useLiveQuery(
    () => db.labOrders.where('patientId').equals(patientId).toArray(),
    [patientId],
    [] as LabOrder[]
  );

  const severeAllergy = patient?.allergies.find((a) => a.severity === 'SEVERE');
  const isCritical = (patient?.latestNews2 ?? 0) >= 7;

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
          <div className="flex items-center gap-2 text-sm min-w-0">
            <Link
              href="/doctor"
              className="inline-flex items-center gap-1 text-on-surface-muted hover:text-primary font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Ward Board
            </Link>
            <span className="text-on-surface-muted">/</span>
            <span className="font-semibold truncate">
              {patient ? patient.fullName : 'Loading chart...'}
            </span>
            {patient && (
              <span className="font-mono text-xs text-primary bg-primary-tint px-2 py-0.5 rounded tabular-nums">
                {patient.mrn}
              </span>
            )}
          </div>

          <div className="h-8 px-3 rounded-full bg-warning-tint border border-warning text-on-warning-tint flex items-center gap-2 text-xs font-semibold shrink-0">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Offline · Local Cache Active</span>
          </div>
        </header>

        {/* Sticky Patient Banner */}
        {patient && (
          <section className="bg-surface border-b border-outline px-6 py-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="font-heading text-xl font-bold">{patient.fullName}</h1>
                <span className="text-sm font-semibold text-on-surface-subtle">
                  {patient.age}
                  {patient.sex}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-surface-subtle border border-outline font-mono text-xs text-on-surface-subtle tabular-nums">
                  {patient.mrn}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-primary-tint text-primary text-xs font-semibold">
                  Bed {patient.wardBed}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                    isCritical
                      ? 'bg-critical text-white'
                      : 'bg-warning-tint border border-warning text-on-warning-tint'
                  }`}
                >
                  NEWS2: {patient.latestNews2}
                </span>
              </div>

              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-deep transition-colors"
              >
                <Plus className="w-4 h-4" />
                Order Labs
              </button>
            </div>

            {severeAllergy && (
              <div
                role="alert"
                className="px-3 py-1.5 rounded-lg bg-critical text-white flex items-center gap-2 text-xs font-semibold"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  SEVERE ALLERGY: {severeAllergy.substance} — {severeAllergy.reaction} (Non-dismissible · Verified by {patient.attendingDoctor})
                </span>
              </div>
            )}
          </section>
        )}

        {/* Main Content */}
        <main className="p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {!patient ? (
            <div className="bg-surface border border-outline rounded-xl p-8 text-center">
              <p className="text-sm font-semibold">Patient record not found in local cache.</p>
              <Link href="/doctor" className="text-xs text-primary font-semibold hover:underline mt-2 inline-block">
                ← Back to Ward Board
              </Link>
            </div>
          ) : (
            <>
              {/* Actionable CDS Alert Banner (shown for high NEWS2 patients) */}
              {isCritical && (
                <section className="bg-critical-tint border border-critical rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-on-critical-tint shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h2 className="font-heading text-sm font-bold text-on-critical-tint">
                          CDS Alert: High Clinical Deterioration Risk (NEWS2 {patient.latestNews2})
                        </h2>
                        <p className="text-xs text-on-critical-tint">
                          Review immediate resuscitation bundle for <strong>{patient.workingDiagnosis}</strong>.
                          {severeAllergy ? ` Avoid ${severeAllergy.substance} due to severe allergy.` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowOverride((s) => !s)}
                        className="h-8 px-3 rounded-lg bg-critical text-white text-xs font-semibold hover:opacity-90"
                      >
                        Override with Reason
                      </button>
                    </div>
                  </div>

                  {showOverride && (
                    <div className="pt-2 border-t border-critical/25 flex items-center gap-2">
                      <input
                        type="text"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="Enter clinical justification for override (logged to Audit)..."
                        className="flex-1 h-9 px-3 rounded-lg border border-critical bg-surface text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!overrideReason.trim()) return;
                          setOverrideSaved(true);
                          setShowOverride(false);
                        }}
                        className="h-9 px-3.5 rounded-lg bg-primary text-white text-xs font-semibold"
                      >
                        Log Override
                      </button>
                    </div>
                  )}
                  {overrideSaved && (
                    <p className="text-xs font-semibold text-on-critical-tint">
                      Override logged locally: “{overrideReason}”
                    </p>
                  )}
                </section>
              )}

              {/* 6 Chart Tabs */}
              <section className="bg-surface border border-outline rounded-xl overflow-hidden">
                <div className="px-4 pt-3 border-b border-outline bg-surface-canvas flex items-center gap-1 overflow-x-auto">
                  {TABS.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2.5 rounded-t-lg text-xs font-semibold whitespace-nowrap border-t border-l border-r transition-colors ${
                          active
                            ? 'bg-surface border-outline text-primary -mb-px'
                            : 'bg-transparent border-transparent text-on-surface-subtle hover:text-on-surface'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tab 1: Overview */}
                {activeTab === 'overview' && (
                  <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-7 space-y-4">
                      <div className="p-4 rounded-lg border border-outline bg-surface-canvas space-y-1.5">
                        <h3 className="font-heading text-sm font-bold">Working Diagnosis</h3>
                        <p className="text-sm text-on-surface-subtle">{patient.workingDiagnosis}</p>
                      </div>
                      <div className="p-4 rounded-lg border border-outline space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="font-heading text-sm font-bold">Active Lab Orders</h3>
                          <button
                            type="button"
                            onClick={() => setActiveTab('labs')}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            View 4 divisions →
                          </button>
                        </div>
                        {labOrders.length === 0 ? (
                          <p className="text-xs text-on-surface-muted">No active lab orders recorded locally.</p>
                        ) : (
                          <div className="divide-y divide-outline">
                            {labOrders.map((o) => (
                              <div key={o.id} className="py-2 flex items-center justify-between text-xs">
                                <span className="font-semibold">
                                  {o.testName}{' '}
                                  <span className="font-normal text-on-surface-muted">
                                    ({o.division})
                                  </span>
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-surface-subtle border border-outline font-semibold">
                                  {o.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-5 p-4 rounded-lg border border-outline bg-surface-canvas space-y-2">
                      <h3 className="font-heading text-sm font-bold">Latest Bedside Vitals</h3>
                      {vitals.length === 0 ? (
                        <p className="text-xs text-on-surface-muted">No vitals recorded yet for this patient.</p>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div className="p-2.5 rounded bg-surface border border-outline">
                            <span className="text-on-surface-muted">BP (mmHg)</span>
                            <p className="font-mono text-sm font-bold tabular-nums">
                              {vitals[0].systolicBp}/{vitals[0].diastolicBp}
                            </p>
                          </div>
                          <div className="p-2.5 rounded bg-surface border border-outline">
                            <span className="text-on-surface-muted">Heart Rate</span>
                            <p className="font-mono text-sm font-bold tabular-nums">
                              {vitals[0].heartRate} bpm
                            </p>
                          </div>
                          <div className="p-2.5 rounded bg-surface border border-outline">
                            <span className="text-on-surface-muted">Temp / RR</span>
                            <p className="font-mono text-sm font-bold tabular-nums">
                              {vitals[0].tempC}°C · {vitals[0].respRate}
                            </p>
                          </div>
                          <div className="p-2.5 rounded bg-surface border border-outline">
                            <span className="text-on-surface-muted">SpO₂ / AVPU</span>
                            <p className="font-mono text-sm font-bold tabular-nums">
                              {vitals[0].spo2}% · {vitals[0].avpu}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Tab 2: SOAP Note */}
                {activeTab === 'soap' && (
                  <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {['Subjective (S)', 'Objective (O)', 'Assessment (A)', 'Plan (P)'].map((label) => (
                      <label key={label} className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold">{label}</span>
                        <textarea
                          rows={3}
                          placeholder={`Enter ${label.toLowerCase()}...`}
                          className="rounded-lg border border-outline-strong p-3 text-sm focus:outline-none focus:border-primary"
                        />
                      </label>
                    ))}
                  </div>
                )}

                {/* Tab 3: Vitals & NEWS2 */}
                {activeTab === 'vitals' && (
                  <div className="p-5 text-sm text-on-surface-subtle">
                    {vitals.length === 0 ? (
                      <p>No historical vitals logged yet.</p>
                    ) : (
                      <div className="divide-y divide-outline border border-outline rounded-lg">
                        {vitals.map((v) => (
                          <div key={v.id} className="p-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs tabular-nums">
                            <span>BP {v.systolicBp}/{v.diastolicBp}</span>
                            <span>HR {v.heartRate}</span>
                            <span>Temp {v.tempC}°C</span>
                            <span>RR {v.respRate}</span>
                            <span>SpO₂ {v.spo2}%</span>
                            <span className="px-2 py-0.5 rounded-full bg-critical text-white font-bold">
                              NEWS2 {v.news2Score}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 4: Lab Results (Strictly 4 Divisions — No Imaging) */}
                {activeTab === 'labs' && (
                  <div className="p-5 space-y-4">
                    {(['BIOCHEMISTRY', 'HEMATOLOGY', 'MICROBIOLOGY', 'PATHOLOGY'] as const).map(
                      (division) => {
                        const items = labOrders.filter((o) => o.division === division);
                        return (
                          <div key={division} className="border border-outline rounded-lg overflow-hidden">
                            <div className="px-4 py-2 bg-surface-subtle border-b border-outline flex items-center justify-between">
                              <h3 className="text-xs font-bold">{division}</h3>
                              <span className="text-xs text-on-surface-muted tabular-nums">
                                {items.length} order(s)
                              </span>
                            </div>
                            <div className="p-3 text-xs text-on-surface-subtle">
                              {items.length === 0
                                ? 'No orders in this division.'
                                : items.map((o) => (
                                    <div key={o.id} className="flex items-center justify-between py-1">
                                      <span className="font-semibold text-on-surface">{o.testName}</span>
                                      <span className="font-mono">{o.accessionId} · {o.status}</span>
                                    </div>
                                  ))}
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                )}

                {/* Tab 5 & 6 */}
                {activeTab === 'meds' && (
                  <div className="p-5 text-sm text-on-surface-subtle">
                    Active medications and fluids will appear here once ordered.
                  </div>
                )}
                {activeTab === 'timeline' && (
                  <div className="p-5 text-sm text-on-surface-subtle">
                    Chronological clinical events and audit trail for {patient.mrn}.
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
export default function PatientChartPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-on-surface-subtle">
          Loading patient chart...
        </div>
      }
    >
      <PatientChartInner />
    </Suspense>
  );
}