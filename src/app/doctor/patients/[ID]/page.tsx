'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  AlertTriangle,
  FlaskConical,
  Activity,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { db } from '../../../lib/db';
import LabOrderEntryModal from '../../../components/LabOrderEntryModal';
import type { LabOrder, VitalObservation } from '../../../lib/types';

function PatientChartInner() {
  const params = useParams<{ ID?: string; id?: string }>();
  const patientId = params?.ID ?? params?.id ?? '';

  const [showLabModal, setShowLabModal] = useState(false);

  const patient = useLiveQuery(
    () => (patientId ? db.patients.get(patientId) : undefined),
    [patientId]
  );

  const vitals = useLiveQuery(
    () =>
      patientId
        ? db.vitals.where('patientId').equals(patientId).reverse().sortBy('recordedAt')
        : Promise.resolve([] as VitalObservation[]),
    [patientId],
    [] as VitalObservation[]
  );

  const labOrders = useLiveQuery(
    () =>
      patientId
        ? db.labOrders.where('patientId').equals(patientId).reverse().sortBy('orderedAt')
        : Promise.resolve([] as LabOrder[]),
    [patientId],
    [] as LabOrder[]
  );

  async function handleDischarge() {
    if (!patient) return;
    await db.patients.update(patient.id, { status: 'DISCHARGED' });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: patient.attendingDoctor || 'Attending Clinician',
      actionType: 'PATIENT_DISCHARGED',
      patientMrn: patient.mrn,
      reason: `Discharged from ${patient.department}`,
    });
  }

  if (!patient) {
    return (
      <div className="min-h-screen bg-surface-canvas p-8 max-w-4xl mx-auto space-y-4">
        <Link
          href="/doctor"
          className="text-xs font-semibold text-primary inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Ward Board
        </Link>
        <div className="bg-surface border border-outline rounded-xl p-8 text-center text-sm text-on-surface-subtle">
          Patient record not found in local database.
        </div>
      </div>
    );
  }

  const highAllergy = patient.allergies?.some((a) => a.severity === 'HIGH');

  return (
    <div className="min-h-screen bg-surface-canvas text-on-surface">
      <header className="h-[60px] bg-surface border-b border-outline px-6 flex items-center justify-between">
        <Link
          href="/doctor"
          className="text-sm font-semibold text-on-surface-subtle hover:text-primary inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Ward Board
        </Link>
        <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Offline Cache Ready</span>
        </div>
      </header>

      <main className="p-6 max-w-5xl mx-auto space-y-5">
        {/* Patient Header */}
        <section className="bg-surface border border-outline rounded-xl p-5 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-primary">
                {patient.mrn}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface-subtle">
                {patient.status}
              </span>
            </div>
            <h1 className="font-heading text-2xl font-bold">
              {patient.fullName} · {patient.age}
              {patient.sex}
            </h1>
            <p className="text-xs text-on-surface-subtle">
              Department: <strong>{patient.department}</strong> · Chief Complaint:{' '}
              {patient.chiefComplaint}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLabModal(true)}
              className="h-9 px-4 rounded-lg bg-primary text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Order Lab Test
            </button>
            {patient.status !== 'DISCHARGED' && (
              <button
                type="button"
                onClick={handleDischarge}
                className="h-9 px-4 rounded-lg border border-outline bg-surface text-xs font-semibold hover:bg-surface-subtle"
              >
                Discharge Patient
              </button>
            )}
          </div>
        </section>

        {/* Allergy Banner */}
        {patient.allergies && patient.allergies.length > 0 && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              highAllergy
                ? 'bg-critical-tint border-critical text-critical'
                : 'bg-warning-tint border-warning text-warning'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              ALLERGIES:{' '}
              {patient.allergies
                .map((a) => `${a.substance}${a.reaction ? ` (${a.reaction})` : ''}`)
                .join(' · ')}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Vitals History */}
          <section className="bg-surface border border-outline rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-surface-subtle border-b border-outline flex items-center gap-2 text-xs font-bold">
              <Activity className="w-4 h-4 text-primary" />
              Vitals & NEWS2 History ({vitals.length})
            </div>
            <div className="divide-y divide-outline">
              {vitals.map((v) => (
                <div key={v.id} className="p-4 text-xs flex items-center justify-between">
                  <div>
                    <p className="font-mono font-semibold">
                      RR {v.rr} · SpO2 {v.spo2}% · BP {v.sbp} · HR {v.hr} · T {v.temp}°C
                    </p>
                    <p className="text-on-surface-muted mt-0.5">
                      {new Date(v.recordedAt).toLocaleString()} · {v.recordedBy}
                    </p>
                  </div>
                  <span className="font-mono font-bold px-2.5 py-1 rounded-lg bg-surface-subtle">
                    NEWS2: {v.news2}
                  </span>
                </div>
              ))}
              {vitals.length === 0 && (
                <p className="p-6 text-xs text-on-surface-muted text-center">
                  No vitals recorded yet.
                </p>
              )}
            </div>
          </section>

          {/* Lab Orders */}
          <section className="bg-surface border border-outline rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-surface-subtle border-b border-outline flex items-center gap-2 text-xs font-bold">
              <ClipboardList className="w-4 h-4 text-primary" />
              Lab Orders ({labOrders.length})
            </div>
            <div className="divide-y divide-outline">
              {labOrders.map((o) => (
                <div key={o.id} className="p-4 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-primary">
                      {o.accession}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-subtle">
                      {o.status}
                    </span>
                  </div>
                  <p className="font-semibold text-sm">{o.testName}</p>
                  <p className="text-on-surface-subtle">
                    {o.division} · {o.tubeType}
                    {o.resultValue ? ` · Result: ${o.resultValue}` : ''}
                  </p>
                </div>
              ))}
              {labOrders.length === 0 && (
                <p className="p-6 text-xs text-on-surface-muted text-center">
                  No lab orders yet.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>

      {showLabModal && (
        <LabOrderEntryModal
          patient={patient}
          onClose={() => setShowLabModal(false)}
          orderedBy={patient.attendingDoctor || 'Attending Clinician'}
        />
      )}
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