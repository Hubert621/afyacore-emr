'use client';

import type {
  ClinicalNote,
  CommentEntry,
  LabOrder,
  Patient,
  VitalObservation,
} from '../lib/types';

export default function PatientPrintReport({
  patient,
  hospital,
  note,
  vitals,
  labOrders,
  comments,
  printedBy,
}: {
  patient: Patient;
  hospital: string;
  note?: ClinicalNote | null;
  vitals: VitalObservation[];
  labOrders: LabOrder[];
  comments: CommentEntry[];
  printedBy: string;
}) {
  return (
    <div className="hidden print:block bg-white text-black font-sans text-[12px] leading-relaxed p-6 max-w-[800px] mx-auto">
      {/* Letterhead */}
      <header className="flex items-start justify-between border-b-2 border-black pb-3 mb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight">AfyaCore EMR</h1>
          <p className="text-xs text-neutral-700">
            {hospital || 'Clinical Facility'} · Clinical Summary &amp; Medical Report
          </p>
        </div>
        <div className="text-right text-[11px] font-mono">
          <p className="font-bold text-sm">{patient.mrn}</p>
          <p>{patient.department}</p>
          <p className="text-neutral-600">
            Generated: {new Date().toLocaleString()}
          </p>
        </div>
      </header>

      {/* Patient Demographics */}
      <section className="mb-5">
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 border border-neutral-400 p-3 rounded">
          <p>
            <strong>Patient Name:</strong> {patient.fullName}
          </p>
          <p>
            <strong>Age / Sex:</strong> {patient.age}
            {patient.sex}
          </p>
          <p>
            <strong>Status:</strong> {patient.status}
          </p>
          <p>
            <strong>Department:</strong> {patient.department}
          </p>
          <p>
            <strong>Attending Doctor:</strong>{' '}
            {patient.attendingDoctor || printedBy || '—'}
          </p>
          <p>
            <strong>Registered:</strong> {patient.registeredAt.slice(0, 10)}
          </p>
          <p className="col-span-2">
            <strong>Chief Complaint:</strong> {patient.chiefComplaint}
          </p>
        </div>

        {/* Allergies */}
        {patient.allergies && patient.allergies.length > 0 && (
          <div className="mt-2 border border-black bg-neutral-100 px-3 py-1.5 text-[11px]">
            <strong>KNOWN ALLERGIES: </strong>
            {patient.allergies
              .map((a) => `${a.substance}${a.reaction ? ` (${a.reaction})` : ''}`)
              .join(' · ')}
          </div>
        )}
      </section>

      {/* Clinical Documentation (plain flowing text, never cut off) */}
      <section className="mb-5 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider border-b border-neutral-400 pb-1">
          1. Clinical Assessment &amp; Documentation
        </h2>

        <div className="space-y-2.5">
          <div>
            <p className="font-bold text-[11px] uppercase text-neutral-700">
              History of Presenting Illness
            </p>
            <p className="whitespace-pre-wrap">
              {note?.history || 'Not documented.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="font-bold text-[11px] uppercase text-neutral-700">
                Past Medical History
              </p>
              <p className="whitespace-pre-wrap">
                {note?.medicalHistory || 'None documented.'}
              </p>
            </div>
            <div>
              <p className="font-bold text-[11px] uppercase text-neutral-700">
                Family History
              </p>
              <p className="whitespace-pre-wrap">
                {note?.familyHistory || 'None documented.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <p className="font-bold text-[11px] uppercase text-neutral-700">
                Working Diagnosis
              </p>
              <p className="whitespace-pre-wrap">
                {note?.diagnosis || '—'}
              </p>
            </div>
            <div>
              <p className="font-bold text-[11px] uppercase text-neutral-700">
                Final Diagnosis
              </p>
              <p className="font-semibold whitespace-pre-wrap">
                {note?.finalDiagnosis || '—'}
              </p>
            </div>
          </div>

          <div>
            <p className="font-bold text-[11px] uppercase text-neutral-700">
              Management Plan
            </p>
            <p className="whitespace-pre-wrap">
              {note?.managementPlan || 'Not documented.'}
            </p>
          </div>

          <div>
            <p className="font-bold text-[11px] uppercase text-neutral-700">
              Medications &amp; Prescriptions
            </p>
            <p className="whitespace-pre-wrap">
              {note?.medications || 'None documented.'}
            </p>
          </div>
        </div>
      </section>

      {/* Vitals & NEWS2 Table */}
      <section className="mb-5">
        <h2 className="text-xs font-bold uppercase tracking-wider border-b border-neutral-400 pb-1 mb-2">
          2. Vitals &amp; NEWS2 History ({vitals.length})
        </h2>
        {vitals.length > 0 ? (
          <table className="w-full border-collapse border border-neutral-400 text-[11px]">
            <thead>
              <tr className="bg-neutral-100 text-left">
                <th className="border border-neutral-400 px-2 py-1">Date / Time</th>
                <th className="border border-neutral-400 px-2 py-1">RR</th>
                <th className="border border-neutral-400 px-2 py-1">SpO2</th>
                <th className="border border-neutral-400 px-2 py-1">BP</th>
                <th className="border border-neutral-400 px-2 py-1">HR</th>
                <th className="border border-neutral-400 px-2 py-1">Temp</th>
                <th className="border border-neutral-400 px-2 py-1">AVPU</th>
                <th className="border border-neutral-400 px-2 py-1">NEWS2</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {vitals.map((v) => (
                <tr key={v.id}>
                  <td className="border border-neutral-400 px-2 py-1">
                    {new Date(v.recordedAt).toLocaleString()}
                  </td>
                  <td className="border border-neutral-400 px-2 py-1">{v.rr}</td>
                  <td className="border border-neutral-400 px-2 py-1">{v.spo2}%</td>
                  <td className="border border-neutral-400 px-2 py-1">{v.sbp}</td>
                  <td className="border border-neutral-400 px-2 py-1">{v.hr}</td>
                  <td className="border border-neutral-400 px-2 py-1">{v.temp}°C</td>
                  <td className="border border-neutral-400 px-2 py-1">{v.avpu}</td>
                  <td className="border border-neutral-400 px-2 py-1 font-bold">
                    {v.news2}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-[11px] text-neutral-600 italic">No vitals recorded.</p>
        )}
      </section>

      {/* Lab Orders & Results Table */}
      <section className="mb-5">
        <h2 className="text-xs font-bold uppercase tracking-wider border-b border-neutral-400 pb-1 mb-2">
          3. Laboratory Investigations &amp; Results ({labOrders.length})
        </h2>
        {labOrders.length > 0 ? (
          <table className="w-full border-collapse border border-neutral-400 text-[11px]">
            <thead>
              <tr className="bg-neutral-100 text-left">
                <th className="border border-neutral-400 px-2 py-1">Accession</th>
                <th className="border border-neutral-400 px-2 py-1">Test Name</th>
                <th className="border border-neutral-400 px-2 py-1">Division</th>
                <th className="border border-neutral-400 px-2 py-1">Status</th>
                <th className="border border-neutral-400 px-2 py-1">Result</th>
              </tr>
            </thead>
            <tbody>
              {labOrders.map((o) => (
                <tr key={o.id}>
                  <td className="border border-neutral-400 px-2 py-1 font-mono">
                    {o.accession}
                  </td>
                  <td className="border border-neutral-400 px-2 py-1 font-semibold">
                    {o.testName}
                  </td>
                  <td className="border border-neutral-400 px-2 py-1">{o.division}</td>
                  <td className="border border-neutral-400 px-2 py-1">{o.status}</td>
                  <td className="border border-neutral-400 px-2 py-1">
                    {o.resultValue || o.rejectReason || 'Pending'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-[11px] text-neutral-600 italic">No laboratory orders recorded.</p>
        )}
      </section>

      {/* Additional Notes / Comments */}
      {comments.length > 0 && (
        <section className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-wider border-b border-neutral-400 pb-1 mb-2">
            4. Additional Clinical Comments &amp; Handover Notes
          </h2>
          <div className="space-y-1.5 text-[11px]">
            {comments.map((c) => (
              <p key={c.id} className="whitespace-pre-wrap">
                <strong>
                  [{new Date(c.createdAt).toLocaleString()}] {c.authorName} ({c.role}):
                </strong>{' '}
                {c.text}
              </p>
            ))}
          </div>
        </section>
      )}

      {/* Footer Signature Line */}
      <footer className="mt-8 pt-4 border-t border-neutral-400 flex items-end justify-between text-[11px]">
        <div>
          <p className="text-neutral-600">Prepared by:</p>
          <p className="font-semibold">{printedBy}</p>
        </div>
        <div className="text-right">
          <p className="border-b border-black w-48 mb-1">&nbsp;</p>
          <p className="text-neutral-600">Clinician Signature &amp; Stamp</p>
        </div>
      </footer>
    </div>
  );
}