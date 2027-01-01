'use client';

import { Suspense, useEffect, useState } from 'react';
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
import { calculateNews2 } from '../../../lib/news2';
import LabOrderEntryModal from '../../../components/LabOrderEntryModal';
import RoleGuard, { getActiveUser } from '../../../components/RoleGuard';
import CommentsPanel from '../../../components/CommentsPanel';
import PatientPrintReport from '../../../components/PatientPrintReport';
import type {
  ClinicalNote,
  CommentEntry,
  LabOrder,
  VitalObservation,
} from '../../../lib/types';

function PatientChartInner() {
  const user = getActiveUser();
  const params = useParams<{ ID?: string; id?: string }>();
  const patientId = params?.ID ?? params?.id ?? '';

  const [showLabModal, setShowLabModal] = useState(false);

  // Doctor inline vitals form state
  const [showVitalsForm, setShowVitalsForm] = useState(false);
  const [vRr, setVRr] = useState('18');
  const [vSpo2, setVSpo2] = useState('98');
  const [vSbp, setVSbp] = useState('120');
  const [vHr, setVHr] = useState('76');
  const [vTemp, setVTemp] = useState('36.8');
  const [vAvpu, setVAvpu] = useState<'A' | 'C' | 'V' | 'P' | 'U'>('A');
  const [vO2, setVO2] = useState(false);

  const patient = useLiveQuery(
    () => (patientId ? db.patients.get(patientId) : undefined),
    [patientId]
  );

  const vitals = useLiveQuery(
    () =>
      patientId
        ? db.vitals
            .where('patientId')
            .equals(patientId)
            .reverse()
            .sortBy('recordedAt')
        : Promise.resolve([] as VitalObservation[]),
    [patientId],
    [] as VitalObservation[]
  );

  const labOrders = useLiveQuery(
    () =>
      patientId
        ? db.labOrders
            .where('patientId')
            .equals(patientId)
            .reverse()
            .sortBy('orderedAt')
        : Promise.resolve([] as LabOrder[]),
    [patientId],
    [] as LabOrder[]
  );

  // Lookup by patientId index (not primary key id) so saved notes always load
  const existingNote = useLiveQuery(
    () =>
      patientId
        ? db.clinicalNotes.where('patientId').equals(patientId).first()
        : undefined,
    [patientId]
  );

  const comments = useLiveQuery(
    () =>
      patientId
        ? db.comments.where('patientId').equals(patientId).sortBy('createdAt')
        : Promise.resolve([] as CommentEntry[]),
    [patientId],
    [] as CommentEntry[]
  );

  // Clinical documentation form state
  const [history, setHistory] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [familyHistory, setFamilyHistory] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [finalDiagnosis, setFinalDiagnosis] = useState('');
  const [managementPlan, setManagementPlan] = useState('');
  const [medications, setMedications] = useState('');
  const [savedNoteMsg, setSavedNoteMsg] = useState('');

  useEffect(() => {
    if (!existingNote) return;
    setHistory(existingNote.history || '');
    setMedicalHistory(existingNote.medicalHistory || '');
    setFamilyHistory(existingNote.familyHistory || '');
    setDiagnosis(existingNote.diagnosis || '');
    setFinalDiagnosis(existingNote.finalDiagnosis || '');
    setManagementPlan(existingNote.managementPlan || '');
    setMedications(existingNote.medications || '');
  }, [existingNote]);

  const liveVitalsNews2 = calculateNews2({
    rr: Number(vRr) || 0,
    spo2: Number(vSpo2) || 0,
    supplementalO2: vO2,
    systolicBp: Number(vSbp) || 0,
    heartRate: Number(vHr) || 0,
    avpu: vAvpu,
    tempC: Number(vTemp) || 0,
  });

  async function handleAddVitals(e: React.FormEvent) {
    e.preventDefault();
    if (!patient) return;

    const author = user?.fullName || patient.attendingDoctor || 'Doctor';
    await db.vitals.add({
      id: `vit-${Date.now()}`,
      patientId: patient.id,
      recordedAt: new Date().toISOString(),
      recordedBy: author,
      rr: Number(vRr),
      spo2: Number(vSpo2),
      onOxygen: vO2,
      sbp: Number(vSbp),
      hr: Number(vHr),
      avpu: vAvpu,
      temp: Number(vTemp),
      news2: liveVitalsNews2,
    });

    await db.patients.update(patient.id, { latestNews2: liveVitalsNews2 });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: author,
      actionType: 'VITALS_RECORDED',
      patientMrn: patient.mrn,
      reason: `Doctor recorded vitals — NEWS2 ${liveVitalsNews2}`,
    });

    setShowVitalsForm(false);
  }

  async function handleSaveClinicalNote(e: React.FormEvent) {
    e.preventDefault();
    if (!patient) return;

    const now = new Date().toISOString();
    const author = user?.fullName || patient.attendingDoctor || 'Doctor';

    // Non-destructive merge so blank fields never overwrite previously saved notes
    await db.clinicalNotes.put({
      id: existingNote?.id || `note-${patient.id}`,
      patientId: patient.id,
      history: history.trim() || existingNote?.history || '',
      medicalHistory:
        medicalHistory.trim() || existingNote?.medicalHistory || '',
      familyHistory: familyHistory.trim() || existingNote?.familyHistory || '',
      diagnosis: diagnosis.trim() || existingNote?.diagnosis || '',
      finalDiagnosis:
        finalDiagnosis.trim() || existingNote?.finalDiagnosis || '',
      managementPlan:
        managementPlan.trim() || existingNote?.managementPlan || '',
      medications: medications.trim() || existingNote?.medications || '',
      updatedAt: now,
      updatedBy: author,
    });

    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: now,
      staffName: author,
      actionType: 'CLINICAL_NOTE_SAVED',
      patientMrn: patient.mrn,
      reason: `Updated clinical documentation for ${patient.fullName}`,
    });

    setSavedNoteMsg('Clinical note saved offline.');
    setTimeout(() => setSavedNoteMsg(''), 3000);
  }

  async function handleDischarge() {
    if (!patient) return;
    const doctorName = user?.fullName || patient.attendingDoctor || 'Doctor';
    await db.patients.update(patient.id, { status: 'DISCHARGED' });
    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: doctorName,
      actionType: 'PATIENT_DISCHARGED',
      patientMrn: patient.mrn,
      reason: `Discharged by ${doctorName}`,
    });
  }

  function handlePrintReport() {
    if (!patient) return;
    const originalTitle = document.title;
    const safeName = patient.fullName.trim().replace(/[^a-zA-Z0-9]+/g, '_');
    const dateStamp = new Date().toISOString().slice(0, 10);

    // Format: PatientName_MRN_YYYY-MM-DD (Chrome uses document.title as PDF filename)
    document.title = `${safeName}_${patient.mrn}_${dateStamp}`;
    window.print();

    // Restore tab title after the print dialog opens
    setTimeout(() => {
      document.title = originalTitle;
    }, 500);
  }

  if (patient === undefined) {
    return (
      <div className="min-h-screen bg-surface-canvas flex items-center justify-center p-6">
        <p className="text-sm text-on-surface-muted">Loading patient chart...</p>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="min-h-screen bg-surface-canvas flex flex-col items-center justify-center p-6 gap-4">
        <div className="p-6 rounded-xl bg-surface border border-outline text-center max-w-md">
          <p className="text-sm font-semibold text-on-surface">
            Patient record not found in local database.
          </p>
          <Link
            href="/doctor"
            className="mt-4 h-9 px-4 rounded-lg bg-primary text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Ward Board
          </Link>
        </div>
      </div>
    );
  }

  const highAllergy = patient.allergies?.some((a) => a.severity === 'HIGH');

  // Combine saved note with live form state so the PDF always reflects entered notes
  const reportNote: ClinicalNote | null =
    existingNote ||
    history ||
    medicalHistory ||
    familyHistory ||
    diagnosis ||
    finalDiagnosis ||
    managementPlan ||
    medications
      ? {
          id: existingNote?.id || `note-${patient.id}`,
          patientId: patient.id,
          history: history || existingNote?.history || '',
          medicalHistory: medicalHistory || existingNote?.medicalHistory || '',
          familyHistory: familyHistory || existingNote?.familyHistory || '',
          diagnosis: diagnosis || existingNote?.diagnosis || '',
          finalDiagnosis: finalDiagnosis || existingNote?.finalDiagnosis || '',
          managementPlan: managementPlan || existingNote?.managementPlan || '',
          medications: medications || existingNote?.medications || '',
          updatedAt: existingNote?.updatedAt || new Date().toISOString(),
          updatedBy:
            existingNote?.updatedBy ||
            user?.fullName ||
            patient.attendingDoctor ||
            'Doctor',
        }
      : null;

  return (
    <>
      {/* Interactive Web UI (hidden when printing) */}
      <div className="min-h-screen bg-surface-canvas text-on-surface print:hidden">
        <header className="h-[60px] bg-surface border-b border-outline px-4 sm:px-6 flex items-center justify-between">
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

        <main className="p-4 sm:p-6 max-w-[1200px] mx-auto space-y-5">
          {/* Patient Header Card */}
          <section className="bg-surface border border-outline rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary">
                    {patient.mrn}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-subtle">
                    {patient.status}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                      patient.latestNews2 >= 7
                        ? 'bg-critical-tint text-critical'
                        : patient.latestNews2 >= 5
                          ? 'bg-warning-tint text-warning'
                          : 'bg-surface-subtle text-on-surface-subtle'
                    }`}
                  >
                    NEWS2: {patient.latestNews2}
                  </span>
                </div>
                <h1 className="font-heading text-xl font-bold mt-1">
                  {patient.fullName} · {patient.age}
                  {patient.sex}
                </h1>
                <p className="text-xs text-on-surface-subtle">
                  Department: <strong>{patient.department}</strong> · Chief
                  Complaint: {patient.chiefComplaint}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="h-9 px-3.5 rounded-lg border border-outline bg-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface-subtle"
                >
                  <Printer className="w-3.5 h-3.5 text-primary" />
                  Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowLabModal(true)}
                  className="h-9 px-4 rounded-lg bg-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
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
            </div>

            {patient.allergies && patient.allergies.length > 0 && (
              <div
                className={`p-3 rounded-lg border flex items-center gap-2 text-xs font-semibold ${
                  highAllergy
                    ? 'bg-critical-tint border-critical text-critical'
                    : 'bg-warning-tint border-warning text-warning'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Allergies:{' '}
                  {patient.allergies
                    .map(
                      (a) =>
                        `${a.substance}${a.reaction ? ` (${a.reaction})` : ''}`
                    )
                    .join(', ')}
                </span>
              </div>
            )}
          </section>

          {/* Clinical Documentation Form */}
          <section className="bg-surface border border-outline rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <h2 className="font-heading text-sm font-bold">
                  Clinical Documentation (History, Diagnosis &amp; Plan)
                </h2>
              </div>
              {savedNoteMsg && (
                <span className="text-xs font-semibold text-on-success-tint bg-success-tint px-2.5 py-1 rounded-full">
                  {savedNoteMsg}
                </span>
              )}
            </div>

            <form
              onSubmit={handleSaveClinicalNote}
              className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs"
            >
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">
                  History of Presenting Illness
                </label>
                <textarea
                  rows={3}
                  value={history}
                  onChange={(e) => setHistory(e.target.value)}
                  placeholder="Onset, duration, progression, associated symptoms..."
                  className="w-full p-2.5 rounded-lg border border-outline bg-surface-canvas"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Past Medical History
                </label>
                <textarea
                  rows={2}
                  value={medicalHistory}
                  onChange={(e) => setMedicalHistory(e.target.value)}
                  placeholder="Chronic illnesses, surgeries, hospitalizations..."
                  className="w-full p-2.5 rounded-lg border border-outline bg-surface-canvas"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Family History
                </label>
                <textarea
                  rows={2}
                  value={familyHistory}
                  onChange={(e) => setFamilyHistory(e.target.value)}
                  placeholder="Relevant hereditary or familial conditions..."
                  className="w-full p-2.5 rounded-lg border border-outline bg-surface-canvas"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Working Diagnosis
                </label>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g., Acute appendicitis"
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Final Diagnosis
                </label>
                <input
                  type="text"
                  value={finalDiagnosis}
                  onChange={(e) => setFinalDiagnosis(e.target.value)}
                  placeholder="Confirmed diagnosis..."
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Management Plan
                </label>
                <textarea
                  rows={3}
                  value={managementPlan}
                  onChange={(e) => setManagementPlan(e.target.value)}
                  placeholder="Investigations, procedures, monitoring, follow-up..."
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

              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="h-9 px-5 rounded-lg bg-primary text-white font-semibold hover:opacity-95"
                >
                  Save Clinical Note
                </button>
              </div>
            </form>
          </section>

          {/* Vitals & NEWS2 History + Doctor Inline Entry */}
          <section className="bg-surface border border-outline rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                <h2 className="font-heading text-sm font-bold">
                  Vitals &amp; NEWS2 History ({vitals.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowVitalsForm((v) => !v)}
                className="h-8 px-3 rounded-lg bg-primary text-white text-xs font-semibold hover:opacity-95"
              >
                {showVitalsForm ? 'Cancel' : '+ Record Vitals'}
              </button>
            </div>

            {showVitalsForm && (
              <form
                onSubmit={handleAddVitals}
                className="p-4 rounded-lg bg-surface-subtle border border-outline grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs"
              >
                <div>
                  <label className="block font-semibold mb-1">RR (/min)</label>
                  <input
                    type="number"
                    value={vRr}
                    onChange={(e) => setVRr(e.target.value)}
                    className="w-full h-9 px-2 rounded border border-outline bg-surface font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">SpO2 (%)</label>
                  <input
                    type="number"
                    value={vSpo2}
                    onChange={(e) => setVSpo2(e.target.value)}
                    className="w-full h-9 px-2 rounded border border-outline bg-surface font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">SBP (mmHg)</label>
                  <input
                    type="number"
                    value={vSbp}
                    onChange={(e) => setVSbp(e.target.value)}
                    className="w-full h-9 px-2 rounded border border-outline bg-surface font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">HR (bpm)</label>
                  <input
                    type="number"
                    value={vHr}
                    onChange={(e) => setVHr(e.target.value)}
                    className="w-full h-9 px-2 rounded border border-outline bg-surface font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Temp (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={vTemp}
                    onChange={(e) => setVTemp(e.target.value)}
                    className="w-full h-9 px-2 rounded border border-outline bg-surface font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">AVPU</label>
                  <select
                    value={vAvpu}
                    onChange={(e) =>
                      setVAvpu(e.target.value as 'A' | 'C' | 'V' | 'P' | 'U')
                    }
                    className="w-full h-9 px-2 rounded border border-outline bg-surface"
                  >
                    <option value="A">A — Alert</option>
                    <option value="C">C — Confusion</option>
                    <option value="V">V — Voice</option>
                    <option value="P">P — Pain</option>
                    <option value="U">U — Unresponsive</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 font-semibold cursor-pointer pt-5">
                  <input
                    type="checkbox"
                    checked={vO2}
                    onChange={(e) => setVO2(e.target.checked)}
                  />
                  On O2 (+2)
                </label>
                <div className="flex items-end justify-end">
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg bg-primary text-white font-semibold"
                  >
                    Save (NEWS2: {liveVitalsNews2})
                  </button>
                </div>
              </form>
            )}

            {vitals.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-surface-subtle border-b border-outline text-[11px] font-bold uppercase text-on-surface-muted">
                      <th className="py-2 px-3">Recorded</th>
                      <th className="py-2 px-3">RR</th>
                      <th className="py-2 px-3">SpO2</th>
                      <th className="py-2 px-3">BP</th>
                      <th className="py-2 px-3">HR</th>
                      <th className="py-2 px-3">Temp</th>
                      <th className="py-2 px-3">AVPU</th>
                      <th className="py-2 px-3">NEWS2</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline font-mono">
                    {vitals.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2 px-3">
                          {new Date(v.recordedAt).toLocaleString()}
                        </td>
                        <td className="py-2 px-3">{v.rr}</td>
                        <td className="py-2 px-3">{v.spo2}%</td>
                        <td className="py-2 px-3">{v.sbp}</td>
                        <td className="py-2 px-3">{v.hr}</td>
                        <td className="py-2 px-3">{v.temp}°C</td>
                        <td className="py-2 px-3">{v.avpu}</td>
                        <td className="py-2 px-3 font-bold">{v.news2}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-on-surface-muted">
                No vitals recorded yet.
              </p>
            )}
          </section>

          {/* Lab Orders */}
          <section className="bg-surface border border-outline rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-primary" />
              <h2 className="font-heading text-sm font-bold">
                Lab Orders ({labOrders.length})
              </h2>
            </div>

            {labOrders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-surface-subtle border-b border-outline text-[11px] font-bold uppercase text-on-surface-muted">
                      <th className="py-2 px-3">Accession</th>
                      <th className="py-2 px-3">Test</th>
                      <th className="py-2 px-3">Division</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {labOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-2 px-3 font-mono text-primary font-semibold">
                          {o.accession}
                        </td>
                        <td className="py-2 px-3 font-semibold">{o.testName}</td>
                        <td className="py-2 px-3">{o.division}</td>
                        <td className="py-2 px-3">{o.status}</td>
                        <td className="py-2 px-3">
                          {o.resultValue || o.rejectReason || 'Pending'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-on-surface-muted">
                No lab orders yet.
              </p>
            )}
          </section>

          {/* Comments Panel */}
          <CommentsPanel
            patientId={patient.id}
            role="DOCTOR"
            authorName={user?.fullName || 'Doctor'}
            title="Clinical Comments & Handover Notes"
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

      {/* Dedicated Clean Print / PDF Report (hidden on screen, shown on print) */}
      <PatientPrintReport
        patient={patient}
        hospital={user?.hospital || 'Clinical Facility'}
        note={reportNote}
        vitals={vitals}
        labOrders={labOrders}
        comments={comments}
        printedBy={user?.fullName || patient.attendingDoctor || 'Doctor'}
      />
    </>
  );
}

export default function PatientChartPage() {
  return (
    <RoleGuard allowed={['DOCTOR', 'NURSE']}>
      <Suspense
        fallback={
          <div className="min-h-screen bg-surface-canvas flex items-center justify-center p-6">
            <p className="text-sm text-on-surface-muted">Loading chart...</p>
          </div>
        }
      >
        <PatientChartInner />
      </Suspense>
    </RoleGuard>
  );
}