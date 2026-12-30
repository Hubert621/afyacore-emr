'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  LogOut,
  CheckCircle2,
} from 'lucide-react';
import { db } from '../lib/db';
import { calculateNews2, getNews2RiskLevel } from '../lib/news2';
import { DEPARTMENTS, type Patient } from '../lib/types';
import RoleGuard, { getActiveUser } from '../components/RoleGuard';
import CommentsPanel from '../components/CommentsPanel';

export default function NurseTriagePage() {
  const user = getActiveUser();
  const patients = useLiveQuery(
    () => db.patients.orderBy('id').reverse().toArray(),
    [],
    [] as Patient[]
  );

  const [filterDept, setFilterDept] = useState('ALL');
  const [filterDate, setFilterDate] = useState('');

  const filteredPatients = patients.filter((p) => {
    const matchDept = filterDept === 'ALL' || p.department === filterDept;
    const matchDate = !filterDate || p.registeredAt.slice(0, 10) === filterDate;
    return matchDept && matchDate;
  });

  const [selectedId, setSelectedId] = useState<string>('');
  const activePatient =
    filteredPatients.find((p) => p.id === selectedId) ?? filteredPatients[0];

  const [rr, setRr] = useState('18');
  const [spo2, setSpo2] = useState('97');
  const [onOxygen, setOnOxygen] = useState(false);
  const [sbp, setSbp] = useState('120');
  const [hr, setHr] = useState('78');
  const [avpu, setAvpu] = useState<'A' | 'C' | 'V' | 'P' | 'U'>('A');
  const [temp, setTemp] = useState('36.8');
  const [savedMsg, setSavedMsg] = useState('');

  const liveNews2 = calculateNews2({
    rr: Number(rr) || 0,
    spo2: Number(spo2) || 0,
    supplementalO2: onOxygen,
    systolicBp: Number(sbp) || 0,
    heartRate: Number(hr) || 0,
    avpu,
    tempC: Number(temp) || 0,
  });
  const risk = getNews2RiskLevel(liveNews2);

  async function handleSaveVitals(e: React.FormEvent) {
    e.preventDefault();
    if (!activePatient) return;

    const nurseName = user?.fullName || 'Nurse Triage';
    await db.vitals.add({
      id: `vit-${Date.now()}`,
      patientId: activePatient.id,
      recordedAt: new Date().toISOString(),
      recordedBy: nurseName,
      rr: Number(rr),
      spo2: Number(spo2),
      onOxygen,
      sbp: Number(sbp),
      hr: Number(hr),
      avpu,
      temp: Number(temp),
      news2: liveNews2,
    });

    await db.patients.update(activePatient.id, {
      latestNews2: liveNews2,
    });

    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: nurseName,
      actionType: 'VITALS_RECORDED',
      patientMrn: activePatient.mrn,
      reason: `Recorded vitals — NEWS2 ${liveNews2} (${risk.label})`,
    });

    setSavedMsg(`Saved vitals for ${activePatient.fullName} — NEWS2 ${liveNews2}`);
    setTimeout(() => setSavedMsg(''), 3000);
  }

  return (
    <RoleGuard allowed={['NURSE']}>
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
                href="/nurse"
                className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
              >
                <Activity className="w-4 h-4" />
                Nurse Triage
              </Link>
            </nav>
          </div>

          <div className="border-t border-outline p-3 space-y-2">
            <div className="p-2.5 rounded-lg bg-surface-canvas border border-outline flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                  NT
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold truncate">{user?.fullName || 'Nurse'}</p>
                  <p className="text-[11px] font-semibold text-primary">
                    {user?.department || 'Nurse'}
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
              <span className="font-semibold">Triage & Live NEWS2 Entry</span>
            </div>
            <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Offline Cache Ready</span>
            </div>
          </header>

          <main className="p-6 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Patient Selector with Dept + Date Filters */}
            <section className="lg:col-span-4 bg-surface border border-outline rounded-xl overflow-hidden h-fit">
              <div className="px-4 py-3 bg-surface-subtle border-b border-outline space-y-2">
                <p className="text-xs font-bold">
                  Select Patient ({filteredPatients.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={filterDept}
                    onChange={(e) => setFilterDept(e.target.value)}
                    className="flex-1 h-8 px-2 rounded-lg border border-outline bg-surface text-xs"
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
                    className="h-8 px-2 rounded-lg border border-outline bg-surface text-xs"
                  />
                </div>
              </div>
              <div className="divide-y divide-outline">
                {filteredPatients.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`w-full text-left p-4 transition ${
                      activePatient?.id === p.id ? 'bg-primary-tint/50' : 'hover:bg-surface-subtle'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-primary">{p.mrn}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-subtle">
                        NEWS2: {p.latestNews2}
                      </span>
                    </div>
                    <p className="text-sm font-semibold mt-0.5">{p.fullName}</p>
                    <p className="text-xs text-on-surface-subtle">
                      {p.department} · {p.status} · {p.registeredAt.slice(0, 10)}
                    </p>
                  </button>
                ))}
                {filteredPatients.length === 0 && (
                  <p className="p-6 text-xs text-on-surface-muted text-center">
                    No patients match the selected filters.
                  </p>
                )}
              </div>
            </section>

            {/* Vitals Grid + Comments */}
            <div className="lg:col-span-8 space-y-5">
              <section className="bg-surface border border-outline rounded-xl p-6 space-y-5">
                {savedMsg && (
                  <div className="p-3 rounded-lg bg-success-tint border border-success text-on-success-tint text-xs font-semibold">
                    {savedMsg}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-heading text-lg font-bold">
                      {activePatient ? activePatient.fullName : 'Select a patient'}
                    </h1>
                    <p className="text-xs text-on-surface-subtle">
                      {activePatient
                        ? `${activePatient.mrn} · ${activePatient.department}`
                        : 'Select a patient from the left to record triage vitals.'}
                    </p>
                  </div>
                  <div
                    className={`px-4 py-2 rounded-xl text-right ${
                      risk.color === 'critical'
                        ? 'bg-critical-tint text-critical'
                        : risk.color === 'warning'
                          ? 'bg-warning-tint text-warning'
                          : 'bg-success-tint text-on-success-tint'
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase">Live NEWS2</p>
                    <p className="font-mono text-2xl font-bold leading-none">{liveNews2}</p>
                  </div>
                </div>

                <form onSubmit={handleSaveVitals} className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Resp Rate (/min)</label>
                    <input
                      type="number"
                      value={rr}
                      onChange={(e) => setRr(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-outline bg-surface-canvas font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">SpO2 (%)</label>
                    <input
                      type="number"
                      value={spo2}
                      onChange={(e) => setSpo2(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-outline bg-surface-canvas font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Systolic BP (mmHg)</label>
                    <input
                      type="number"
                      value={sbp}
                      onChange={(e) => setSbp(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-outline bg-surface-canvas font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Heart Rate (bpm)</label>
                    <input
                      type="number"
                      value={hr}
                      onChange={(e) => setHr(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-outline bg-surface-canvas font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Temp (°C)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={temp}
                      onChange={(e) => setTemp(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-outline bg-surface-canvas font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">AVPU</label>
                    <select
                      value={avpu}
                      onChange={(e) => setAvpu(e.target.value as 'A' | 'C' | 'V' | 'P' | 'U')}
                      className="w-full h-11 px-3 rounded-lg border border-outline bg-surface-canvas font-semibold"
                    >
                      <option value="A">A — Alert</option>
                      <option value="C">C — Confusion</option>
                      <option value="V">V — Voice</option>
                      <option value="P">P — Pain</option>
                      <option value="U">U — Unresponsive</option>
                    </select>
                  </div>

                  <label className="col-span-full flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onOxygen}
                      onChange={(e) => setOnOxygen(e.target.checked)}
                    />
                    Patient on supplemental Oxygen (+2 NEWS2)
                  </label>

                  <button
                    type="submit"
                    disabled={!activePatient}
                    className="col-span-full h-11 rounded-lg bg-primary text-white font-semibold disabled:opacity-50"
                  >
                    Save Vitals to Chart
                  </button>
                </form>
              </section>

              {activePatient && (
                <CommentsPanel
                  patientId={activePatient.id}
                  role="NURSE"
                  authorName={user?.fullName || 'Nurse'}
                  title="Nursing Comments / Handover Notes"
                />
              )}
            </div>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}