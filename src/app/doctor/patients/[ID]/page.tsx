'use client';

import { useState, useEffect, Suspense } from 'react';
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
  FileText,
  Printer,
} from 'lucide-react';
import { db } from '../../../lib/db';
import LabOrderEntryModal from '../../../components/LabOrderEntryModal';
import RoleGuard, { getActiveUser } from '../../../components/RoleGuard';
import CommentsPanel from '../../../components/CommentsPanel';
import type { LabOrder, VitalObservation } from '../../../lib/types';

function PatientChartInner() {
  const user = getActiveUser();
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

  const existingNote = useLiveQuery(
    () =>
      patientId
        ? db.clinicalNotes.where('patientId').equals(patientId).first()
        : undefined,
    [patientId]
  );

  const [history, setHistory] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [familyHistory, setFamilyHistory] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [finalDiagnosis, setFinalDiagnosis] = useState('');
  const [managementPlan, setManagementPlan] = useState('');
  const [medications, setMedications] = useState('');
  const [noteSaved, setNoteSaved] = useState('');

  useEffect(() => {
    if (existingNote) {
      setHistory(existingNote.history || '');
      setMedicalHistory(existingNote.medicalHistory || '');
      setFamilyHistory(existingNote.familyHistory || '');
      setDiagnosis(existingNote.diagnosis || '');
      setFinalDiagnosis(existingNote.finalDiagnosis || '');
      setManagementPlan(existingNote.managementPlan || '');
      setMedications(existingNote.medications || '');
    }
  }, [existingNote]);

  async function handleSaveClinicalNote(e: React.FormEvent) {
    e.preventDefault();
    if (!patient) return;
    const now = new Date().toISOString();
    const author = user?.fullName || patient.attendingDoctor || 'Doctor';

    if (existingNote) {
      await db.clinicalNotes.update(existingNote.id, {
        history,
        medicalHistory,
        familyHistory,
        diagnosis,
        finalDiagnosis,
        managementPlan,
        medications,
        updatedBy: author,
        updatedAt: now,
      });
    } else {
      await db.clinicalNotes.add({
        id: `note-${Date.now()}`,
        patientId: patient.id,
        history,
        medicalHistory,
        familyHistory,
        diagnosis,
        finalDiagnosis,
        managementPlan,
        medications,
        updatedBy: author,
        updatedAt: now,
      });
    }
    setNoteSaved('Clinical note saved offline.');
    setTimeout(() => setNoteSaved(''), 3000);
  }

  async function handleDischarge() {
    if (!patient) return;
    await db.patients.update(patient.id, { status: 'DISCHARGED' });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: user?.fullName || patient.attendingDoctor || 'Doctor',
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
 <header className="h-[60px] bg-surface border-b border-outline px-6 flex items-center justify-between print:hidden">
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
<div className="hidden print:flex items-center justify-between border-b-2 border-primary pb-3 mb-4">
  <div>
    <h1 className="font-heading text-xl font-bold text-primary">
      AfyaCore EMR — Patient {patient.fullName}
    </h1>
    <p className="text-xs text-on-surface-subtle">
      {user?.hospital || 'Clinical Facility'} · Printed{' '}
      {new Date().toLocaleString()}
    </p>
  </div>
  <div className="text-right text-xs font-mono">
    <p className="font-bold">{patient.mrn}</p>
    <p>{patient.department}</p>
  </div>
</div>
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

          <div className="flex flex-wrap items-center gap-2 print:hidden">
  <button
    type="button"
    onClick={() => window.print()}
    className="h-9 px-3.5 rounded-lg border border-outline bg-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface-subtle"
  >
    <Printer className="w-3.5 h-3.5 text-primary" />
    Print / PDF
  </button>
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

        {/* Doctor Clinical Documentation */}
        <section className="bg-surface border border-outline rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-surface-subtle border-b border-outline flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Clinical Documentation (History, Diagnosis & Plan)
            </span>
            {noteSaved && (
              <span className="text-on-success-tint font-semibold">{noteSaved}</span>
            )}
          </div>

          <form
            onSubmit={handleSaveClinicalNote}
            className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs"
          >
            <div className="md:col-span-2">
              <label className="block font-semibold mb-1">History of Presenting Illness</label>
              <textarea
                rows={3}
                value={history}
                onChange={(e) => setHistory(e.target.value)}
                placeholder="Onset, duration, progression, associated symptoms..."
                className="w-full p-2.5 rounded-lg border border-outline bg-surface-canvas"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Past Medical History</label>
              <textarea
                rows={2}
                value={medicalHistory}
                onChange={(e) => setMedicalHistory(e.target.value)}
                placeholder="Chronic conditions, surgeries, hospitalizations..."
                className="w-full p-2.5 rounded-lg border border-outline bg-surface-canvas"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Family History</label>
              <textarea
                rows={2}
                value={familyHistory}
                onChange={(e) => setFamilyHistory(e.target.value)}
                placeholder="Hereditary conditions, malignancies, diabetes, HTN..."
                className="w-full p-2.5 rounded-lg border border-outline bg-surface-canvas"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Working Diagnosis</label>
              <input
                type="text"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Preliminary / differential diagnosis"
                className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Final Diagnosis</label>
              <input
                type="text"
                value={finalDiagnosis}
                onChange={(e) => setFinalDiagnosis(e.target.value)}
                placeholder="Confirmed diagnosis"
                className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Management Plan</label>
              <textarea
                rows={3}
                value={managementPlan}
                onChange={(e) => setManagementPlan(e.target.value)}
                placeholder="Monitoring, fluids, referrals, follow-up plan..."
                className="w-full p-2.5 rounded-lg border border-outline bg-surface-canvas"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Medications</label>
              <textarea
                rows={3}
                value={medications}
                onChange={(e) => setMedications(e.target.value)}
                placeholder="Drug name, dose, route, frequency, duration..."
                className="w-full p-2.5 rounded-lg border border-outline bg-surface-canvas"
              />
            </div>

          <div className="md:col-span-2 flex justify-end print:hidden">
  <button
    type="submit"
    className="h-9 px-5 rounded-lg bg-primary text-white font-semibold hover:opacity-95"
  >
    Save Clinical Note
  </button>
</div>  
        
          </form>
        </section>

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

        {/* Doctor Comments Panel */}
        <CommentsPanel
          patientId={patient.id}
          role="DOCTOR"
          authorName={user?.fullName || patient.attendingDoctor || 'Doctor'}
          title="Doctor Comments / Additional Notes"
        />
      </main>

      {showLabModal && (
        <LabOrderEntryModal
          patient={patient}
          onClose={() => setShowLabModal(false)}
          orderedBy={user?.fullName || patient.attendingDoctor || 'Doctor'}
        />
      )}
    </div>
  );
}

export default function PatientChartPage() {
  return (
    <RoleGuard allowed={['DOCTOR']}>
      <Suspense
        fallback={
          <div className="p-6 text-sm text-on-surface-subtle">
            Loading patient chart...
          </div>
        }
      >
        <PatientChartInner />
      </Suspense>
    </RoleGuard>
  );
}