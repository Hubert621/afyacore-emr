'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ClipboardList,
  Lock,
  LogOut,
  CheckCircle2,
  Activity,
  Save,
} from 'lucide-react';
import { db } from '../lib/db';
import { ensureSeeded } from '../lib/seed';
import { calculateNews2, getNews2RiskLevel } from '../lib/news2';
import type { Patient, AvpuScore } from '../lib/types';

export default function NurseTriagePage() {
  const [selectedPatientId, setSelectedPatientId] = useState('pat-0841');
  const [tempC, setTempC] = useState('37.2');
  const [systolicBp, setSystolicBp] = useState('118');
  const [diastolicBp, setDiastolicBp] = useState('76');
  const [heartRate, setHeartRate] = useState('84');
  const [respRate, setRespRate] = useState('18');
  const [spo2, setSpo2] = useState('98');
  const [supplementalO2, setSupplementalO2] = useState(false);
  const [avpu, setAvpu] = useState<AvpuScore>('A');
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    ensureSeeded().catch(console.error);
  }, []);

  const patients = useLiveQuery(
    () => db.patients.orderBy('latestNews2').reverse().toArray(),
    [],
    [] as Patient[]
  );

  const liveNews2 = calculateNews2({
    tempC: parseFloat(tempC) || 37,
    systolicBp: parseInt(systolicBp, 10) || 120,
    heartRate: parseInt(heartRate, 10) || 80,
    respRate: parseInt(respRate, 10) || 16,
    spo2: parseInt(spo2, 10) || 98,
    supplementalO2,
    avpu,
  });

  const riskLevel = getNews2RiskLevel(liveNews2);

  async function handleSaveVitals(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date().toISOString();

    await db.vitals.add({
      id: `vit-${Date.now()}`,
      patientId: selectedPatientId,
      recordedAt: now,
      recordedBy: 'Nurse A. Mukamana',
      tempC: parseFloat(tempC) || 37,
      systolicBp: parseInt(systolicBp, 10) || 120,
      diastolicBp: parseInt(diastolicBp, 10) || 76,
      heartRate: parseInt(heartRate, 10) || 80,
      respRate: parseInt(respRate, 10) || 16,
      spo2: parseInt(spo2, 10) || 98,
      supplementalO2,
      avpu,
      news2Score: liveNews2,
      syncStatus: 'PENDING',
    });

    await db.patients.update(selectedPatientId, {
      latestNews2: liveNews2,
      updatedAt: now,
      syncStatus: 'PENDING',
    });

    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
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
              className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
            >
              <Activity className="w-4 h-4" />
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
                AM
              </div>
              <div>
                <p className="text-xs font-semibold">Nurse A. Mukamana</p>
                <p className="text-[11px] font-semibold text-primary">Nurse</p>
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
            <span className="text-on-surface-muted">Nurse Workspace</span>
            <span className="text-on-surface-muted">/</span>
            <span className="font-semibold">Triage & Bedside Vitals</span>
          </div>
          <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Offline Cache Ready</span>
          </div>
        </header>

        <main className="p-6 max-w-4xl w-full mx-auto space-y-5">
          {savedToast && (
            <div className="p-3 rounded-lg bg-success-tint border border-success text-on-success-tint text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Vitals saved offline! NEWS2 score updated across Ward Board & Patient Chart.
            </div>
          )}

          <div className="bg-surface border border-outline rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
              <div>
                <h1 className="font-heading text-xl font-bold">Record Bedside Vitals</h1>
                <p className="text-xs text-on-surface-subtle">
                  NEWS2 updates automatically as you type.
                </p>
              </div>
              <div
                className={`px-4 py-2 rounded-xl border font-mono text-sm font-bold tabular-nums ${
                  riskLevel === 'HIGH'
                    ? 'bg-critical text-white border-critical'
                    : riskLevel === 'MEDIUM'
                    ? 'bg-warning-tint border-warning text-on-warning-tint'
                    : 'bg-success-tint border-success text-on-success-tint'
                }`}
              >
                LIVE NEWS2: {liveNews2} ({riskLevel})
              </div>
            </div>

            <form onSubmit={handleSaveVitals} className="space-y-5">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold">Select Patient</span>
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-outline-strong bg-surface text-sm"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.wardBed} — {p.fullName} ({p.mrn}) · Current NEWS2: {p.latestNews2}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Temp (°C)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={tempC}
                    onChange={(e) => setTempC(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-outline-strong font-mono text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Systolic BP (mmHg)</span>
                  <input
                    type="number"
                    value={systolicBp}
                    onChange={(e) => setSystolicBp(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-outline-strong font-mono text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Diastolic BP (mmHg)</span>
                  <input
                    type="number"
                    value={diastolicBp}
                    onChange={(e) => setDiastolicBp(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-outline-strong font-mono text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Heart Rate (bpm)</span>
                  <input
                    type="number"
                    value={heartRate}
                    onChange={(e) => setHeartRate(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-outline-strong font-mono text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Resp Rate (/min)</span>
                  <input
                    type="number"
                    value={respRate}
                    onChange={(e) => setRespRate(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-outline-strong font-mono text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold">SpO₂ (%)</span>
                  <input
                    type="number"
                    value={spo2}
                    onChange={(e) => setSpo2(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-outline-strong font-mono text-sm tabular-nums"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={supplementalO2}
                    onChange={(e) => setSupplementalO2(e.target.checked)}
                    className="rounded border-outline-strong text-primary"
                  />
                  Supplemental O₂ (+2 NEWS2)
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold">AVPU:</span>
                  {(['A', 'C', 'V', 'P', 'U'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setAvpu(code)}
                      className={`w-9 h-9 rounded-lg text-xs font-bold border ${
                        avpu === code
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface border-outline text-on-surface-subtle'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-lg bg-primary text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary-deep transition-colors"
              >
                <Save className="w-4 h-4" />
                Save Vitals & Update NEWS2
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}